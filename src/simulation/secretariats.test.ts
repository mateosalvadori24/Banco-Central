import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createDefaultEconomyMinisterPolicy,
  createInitialMinisterModeState,
} from '../engine/aiCounterpart';
import {
  evaluateEtapa10MinisterTurn,
  executeDualBondVoluntarySwap,
  launchTaxAmnestyBlanqueo,
  REGIONAL_BLOC_LIST,
  settleCammesaFloatingDebt,
  signBilateralTradeAgreement,
  signRegionalFiscalPact,
} from '../engine/etapa10MinisterEngine';
import { BILATERAL_TRADE_AGREEMENT_LIST } from '../engine/jurisdictionEngine';
import { calculateBaseTurn, sanitizeSnapshot } from '../engine/macroEngine';
import {
  build24MonthSovereignMaturityProfile,
  computeMinisterCrossImpactPreview,
  computeRegionalFiscalStatus,
  DEFAULT_TARIFF_SEGMENTS,
  DEFAULT_TAX_MATRIX,
  evaluateEnergyAndCammesaTurn,
  evaluateTaxMatrixAndLaffer,
  evaluateTradeAndLaborSecretariats,
  TARIFF_MODE_SEGMENT_PRESETS,
} from '../engine/secretariatsEngine';
import { SCENARIOS } from './scenarios';
import type { EconomyMinisterPolicy, MacroSnapshot } from './types';

function makeMinisterSnapshot(overrides?: Partial<MacroSnapshot>): MacroSnapshot {
  const scenario = SCENARIOS['herencia-critica'];
  return sanitizeSnapshot({
    ...scenario.initialState,
    playerRole: 'economy-minister',
    treasuryAccountBalanceTrn: 1.8,
    treasuryFxBufferUsdM: 900,
    ministerModeState: createInitialMinisterModeState('ortodoxo-independiente'),
    ...overrides,
  });
}

test('ARCA 8-tax matrix triggers Curva de Laffer erosion when pressure exceeds critical threshold', () => {
  const basePolicy = createDefaultEconomyMinisterPolicy();
  const baseEval = evaluateTaxMatrixAndLaffer(basePolicy, 98, 36);
  assert.equal(baseEval.lafferOverloadActive, false);
  assert.equal(baseEval.lafferRevenueLossTrn, 0);

  const extremeTaxPolicy: EconomyMinisterPolicy = {
    ...basePolicy,
    domesticTaxPressurePct: 128,
    agroRetentionsPct: 38,
    fxTaxAndTariffsPct: 30,
    taxMatrix: {
      ...DEFAULT_TAX_MATRIX,
      ivaGeneralPct: 24,
      ivaBasicBasketPct: 21,
      incomeTaxMniIndex: 75,
      corporateIncomeTaxPct: 40,
      chequeTaxPct: 1.5,
      personalAssetsTaxPct: 2.25,
      fuelTaxIclIndex: 145,
      statisticalFeePct: 3,
      employerPayrollTaxPct: 28,
    },
  };
  const overloadEval = evaluateTaxMatrixAndLaffer(extremeTaxPolicy, 92, 42);
  assert.equal(overloadEval.lafferOverloadActive, true);
  assert.ok(overloadEval.lafferRevenueLossTrn > 0, 'Laffer curve should erode fiscal revenue');
  assert.ok(
    overloadEval.informalityPct > baseEval.informalityPct,
    'Excessive tax pressure should raise informality'
  );
  assert.ok(
    overloadEval.activityDeltaPts < baseEval.activityDeltaPts,
    'Heavy corporate/payroll/cheque taxes should cool activity'
  );
});

test('ARCA cash tools: Blanqueo brings USD & ARS liquidity, VAT refunds ease CPI, Customs Audit saves FX', () => {
  const snap = makeMinisterSnapshot();
  const blanqueo = launchTaxAmnestyBlanqueo(snap);
  assert.equal(blanqueo.executed, true);
  assert.ok(
    (blanqueo.updatedSnapshot.treasuryAccountBalanceTrn ?? 0) >
      (snap.treasuryAccountBalanceTrn ?? 0)
  );
  assert.ok(blanqueo.updatedSnapshot.netReservesUsdM > snap.netReservesUsdM);
  assert.ok(
    (blanqueo.updatedSnapshot.ministerModeState?.advanced?.informalityPct ?? 99) <
      (snap.ministerModeState?.advanced?.informalityPct ?? 36),
    'Blanqueo must reduce structural informality'
  );

  // Second consecutive Blanqueo is blocked by cooldown
  const secondBlanqueo = launchTaxAmnestyBlanqueo(blanqueo.updatedSnapshot);
  assert.equal(secondBlanqueo.executed, false);

  const basePolicy = createDefaultEconomyMinisterPolicy();
  const toolsPolicy: EconomyMinisterPolicy = {
    ...basePolicy,
    vatRefundActive: true,
    customsAuditActive: true,
    taxMatrix: {
      ...DEFAULT_TAX_MATRIX,
      ivaBasicBasketPct: 0,
    },
  };
  const baseEval = evaluateTaxMatrixAndLaffer(basePolicy, 98, 36);
  const toolsEval = evaluateTaxMatrixAndLaffer(toolsPolicy, 98, 36);
  assert.ok(toolsEval.cpiDeltaPp < baseEval.cpiDeltaPp, '0% basic basket + VAT refund lowers CPI');
  assert.ok(
    toolsEval.realWageDeltaPts > baseEval.realWageDeltaPts,
    '0% basic basket + VAT refund boosts real wages'
  );
  assert.ok(
    toolsEval.reservesDeltaUsdM > baseEval.reservesDeltaUsdM,
    'Customs Audit curbs over-invoicing and saves FX'
  );
});

test('24-month sovereign debt maturity profile builds 24 points and Dual Bond Swap clears near-term walls', () => {
  const snap = makeMinisterSnapshot();
  const policy = createDefaultEconomyMinisterPolicy();
  const before = build24MonthSovereignMaturityProfile(snap, policy);
  assert.equal(before.length, 24);
  assert.ok(before.every((p) => Number.isFinite(p.totalTrn) && p.totalTrn > 0));

  const swapped = executeDualBondVoluntarySwap(snap);
  assert.equal(swapped.executed, true);
  const after = build24MonthSovereignMaturityProfile(swapped.updatedSnapshot, policy);
  assert.equal(after.length, 24);

  const nearBefore = before.slice(0, 6).reduce((s, p) => s + p.totalTrn, 0);
  const nearAfter = after.slice(0, 6).reduce((s, p) => s + p.totalTrn, 0);
  assert.ok(
    nearAfter < nearBefore,
    `Dual Bond Swap should reduce 6M maturities (${nearAfter} < ${nearBefore})`
  );
});

test('Energy Secretariat: underfunded tariffs accumulate CAMMESA debt & blackout risk, settlement clears arrears', () => {
  const snap = makeMinisterSnapshot({ month: 1, dateLabel: 'Ene 2027' }); // Summer peak
  const underfundedPolicy: EconomyMinisterPolicy = {
    ...createDefaultEconomyMinisterPolicy(),
    economicSubsidiesPct: 20,
    tariffSegmentationMode: 'tarifa-social-focalizada',
    tariffSegments: {
      n1HighIncomePct: 55,
      n2LowIncomePct: 95,
      n3MidIncomePct: 75,
      industryCommercePct: 65,
    },
  };
  const energyEval = evaluateEnergyAndCammesaTurn(snap, underfundedPolicy, undefined);
  assert.ok(
    energyEval.nextCammesa.floatingDebtUsdM > 620,
    'Subsidy-tariff mismatch must accrue CAMMESA floating debt'
  );
  assert.ok(
    energyEval.nextCammesa.seasonalOutageRiskPct > 25,
    'Accumulated CAMMESA debt in summer peak should raise blackout risk'
  );

  // Settle CAMMESA arrears using Treasury cash
  const indebtedSnap = makeMinisterSnapshot({
    treasuryAccountBalanceTrn: 2.4,
    ministerModeState: {
      ...createInitialMinisterModeState('ortodoxo-independiente'),
      advanced: {
        ...createInitialMinisterModeState('ortodoxo-independiente').advanced!,
        cammesa: {
          ...energyEval.nextCammesa,
          floatingDebtUsdM: 2100,
          seasonalOutageRiskPct: 68,
        },
      },
    },
  });
  const settled = settleCammesaFloatingDebt(indebtedSnap);
  assert.equal(settled.executed, true);
  assert.ok(
    (settled.updatedSnapshot.ministerModeState?.advanced?.cammesa?.floatingDebtUsdM ?? 9999) < 2100,
    'Settling CAMMESA must cut floating debt'
  );
  assert.ok(
    (settled.updatedSnapshot.ministerModeState?.advanced?.cammesa?.seasonalOutageRiskPct ?? 99) <
      68,
    'Settling CAMMESA must lower blackout risk'
  );

  // Verify tariff mode presets differentiate clearly
  assert.ok(
    TARIFF_MODE_SEGMENT_PRESETS['quita-generalizada-acelerada'].n2LowIncomePct <
      DEFAULT_TARIFF_SEGMENTS.n2LowIncomePct
  );
});

test('Trade & Labor Secretariats: Pension mobility formulas, SMVM, Productive Credit, and Competition Agreements', () => {
  const snap = makeMinisterSnapshot({ monthlyInflation: 8.5 });
  const basePolicy = createDefaultEconomyMinisterPolicy();
  const base = evaluateTradeAndLaborSecretariats(snap, basePolicy);

  const bonusCreditPolicy: EconomyMinisterPolicy = {
    ...basePolicy,
    pensionMobilityFormula: 'bonos-discrecionales',
    productiveCreditLineActive: true,
    competitionAgreementsActive: true,
  };
  const alt = evaluateTradeAndLaborSecretariats(snap, bonusCreditPolicy);
  assert.ok(
    alt.activityDeltaPts > base.activityDeltaPts,
    'Productive Credit should boost activity even with discretionary bonuses'
  );
  assert.ok(
    alt.fiscalDeficitDeltaTrn < base.fiscalDeficitDeltaTrn,
    'Discretionary bonuses save fiscal cost compared to full monthly IPC indexation at 8.5% CPI'
  );
  assert.ok(
    alt.cpiDeltaPp < base.cpiDeltaPp,
    'Competition Agreements should ease projected monthly CPI'
  );

  const highSmvmPolicy: EconomyMinisterPolicy = {
    ...basePolicy,
    smvmIndexPct: 120,
  };
  const highSmvm = evaluateTradeAndLaborSecretariats(snap, highSmvmPolicy);
  assert.ok(highSmvm.realWageDeltaPts > base.realWageDeltaPts);
  assert.ok(highSmvm.cpiDeltaPp > base.cpiDeltaPp);

  const recSalPolicy: EconomyMinisterPolicy = {
    ...basePolicy,
    pensionMobilityFormula: 'recaudacion-salarios',
  };
  const recSal = evaluateTradeAndLaborSecretariats(snap, recSalPolicy);
  assert.ok(recSal.fiscalDeficitDeltaTrn < base.fiscalDeficitDeltaTrn);
});

test('Federal Map has 5 regions including Cuyo and Trade Agreements include Asia; Cross-Impact Preview computes % GDP', () => {
  assert.equal(REGIONAL_BLOC_LIST.length, 5);
  assert.ok(REGIONAL_BLOC_LIST.some((b) => b.id === 'cuyo'));

  assert.equal(BILATERAL_TRADE_AGREEMENT_LIST.length, 4);
  assert.ok(BILATERAL_TRADE_AGREEMENT_LIST.some((a) => a.id === 'acuerdo-asia'));

  const snap = makeMinisterSnapshot();
  const cuyoPact = signRegionalFiscalPact(snap, 'cuyo');
  assert.equal(cuyoPact.executed, true);

  const asiaDeal = signBilateralTradeAgreement(cuyoPact.updatedSnapshot, 'acuerdo-asia');
  assert.equal(asiaDeal.executed, true);

  const policy = createDefaultEconomyMinisterPolicy();
  const regionalStatus = computeRegionalFiscalStatus('cuyo', true, policy, snap.activityIndex);
  assert.equal(regionalStatus.id, 'cuyo');
  assert.ok(
    ['Superávit', 'Equilibrio', 'Déficit Moderado', 'Estrés Fiscal'].includes(regionalStatus.status)
  );

  // Verify live cross-impact preview & full turn evaluation work seamlessly
  const scenario = SCENARIOS['herencia-critica'];
  const fullPolicy = {
    ...scenario.initialPolicy,
    ministerPolicy: policy,
  };
  const projection = calculateBaseTurn(
    snap,
    fullPolicy,
    scenario.initialShock,
    {
      trailingMonthlyInflations: [...scenario.trailingMonthlyInflations],
      unsterilizedLagQueueTrn: [0, 0],
      activeRofexContracts: [],
      activeAgreement: null,
      isPreview: true,
      disableRandomBlackSwans: true,
    }
  );
  const preview = computeMinisterCrossImpactPreview(snap, projection.nextBaseSnapshot, policy);
  assert.equal(Number.isFinite(preview.primaryFiscalPctGdp), true);
  assert.equal(Number.isFinite(preview.financialFiscalPctGdp), true);
  assert.equal(Number.isFinite(preview.projectedCpiPct), true);
  assert.equal(Number.isFinite(preview.projectedActivityIndex), true);
  assert.ok(preview.uiaRelationPct >= 0 && preview.uiaRelationPct <= 100);
  assert.ok(preview.mesaEnlaceRelationPct >= 0 && preview.mesaEnlaceRelationPct <= 100);
  assert.ok(preview.cgtCtaRelationPct >= 0 && preview.cgtCtaRelationPct <= 100);

  // Verify Etapa 10 turn engine integrates Laffer & CAMMESA without NaN
  const turnEval = evaluateEtapa10MinisterTurn(
    snap,
    policy,
    projection.nextBaseSnapshot.treasuryDeficitTrn,
    projection.nextBaseSnapshot.monthlyInflation,
    projection.nextBaseSnapshot.fxGap,
    projection.nextBaseSnapshot.congress?.governingSupportPct ?? 45
  );
  assert.equal(Number.isFinite(turnEval.nextAdvancedState.informalityPct ?? 0), true);
  assert.equal(Number.isFinite(turnEval.nextAdvancedState.cammesa?.floatingDebtUsdM ?? 0), true);
});
