import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createDefaultEconomyMinisterPolicy } from '../engine/aiCounterpart';
import { submitMinisterLawWithTrack } from '../engine/etapa10MinisterEngine';
import {
  calculateBaseTurn,
  createInitialStructuralWave2,
  dissolveFiduciaryTrustFund,
  evaluateStructuralWave2Turn,
  sanitizeSnapshot,
} from '../engine/macroEngine';
import { HISTORICAL_CRISIS_CATALOG } from './scenarios';
import type { EconomicShock, PolicyDecision, RofexContract } from './types';

const NEUTRAL_SHOCK: EconomicShock = {
  id: 'wave2-neutral-shock',
  title: 'Jornada sin shocks externos',
  description: 'Entorno estable para validar mecánicas estructurales.',
  category: 'Financiero',
  severity: 'neutral',
  inflationPressure: 0,
  reservesImpactUsdM: 0,
  fxGapPressure: 0,
  activityImpact: 0,
  treasuryNeedDeltaBn: 0,
};

function makeBasePolicy(overrides?: Partial<PolicyDecision>): PolicyDecision {
  return {
    policyRateTna: 55,
    reserveRequirementPct: 24,
    exchangeRegime: 'crawling-peg',
    cepoLayers: {
      importQuotas: false,
      financialDollarIntervention: false,
      retailSavingsRestriction: false,
    },
    crawlingPegRatePct: 2.0,
    fxInterventionUsdM: 0,
    sterilizationPct: 60,
    sterilizationStrategy: 'fix-rate',
    rofexIntervention: 'none',
    treasuryAssistance: false,
    statement: 'Política macroeconómica consistente para pruebas.',
    ...overrides,
  };
}

describe('5 Mecánicas Estructurales Jurisdiccionales (Ola 2)', () => {
  it('1. Ciclo Ganadero: liquidación de vientres alivia IPC 2-3 turnos y rebota 5-6 turnos después; Ministro puede cuotificar o dar crédito retención', () => {
    const baseSnap = sanitizeSnapshot(HISTORICAL_CRISIS_CATALOG['historical-cepo-2016'].initialState);
    let state = createInitialStructuralWave2(baseSnap);

    // Trigger 2 turns of drought liquidation -> drops stockGanadero & relieves IPC immediately
    const liq1 = evaluateStructuralWave2Turn({
      prev: state,
      nextMonth: 2,
      policy: makeBasePolicy(),
      monthlyInflation: 4.0,
      policyRateTna: 55,
      officialFx: 1000,
      fxGap: 12,
      activityIndex: 96,
      consumptionIndex: 90,
      netReservesUsdM: 2500,
      treasuryDeficitTrn: 0.4,
      isDroughtShock: true,
      survivingRofexContracts: [],
      rofexLastSettlementEmissionTrn: 0,
      rofexNewSoldUsdM: 0,
      sectoralImportQuotasActive: false,
      boprealLiabilityUsdM: 0,
      blanqueoExecutedCount: 0,
      currencyCompetitionEnabled: false,
    });

    assert.equal(liq1.nextState.livestockPhase, 'liquidacion');
    assert.ok(liq1.nextState.stockGanadero < state.stockGanadero, 'Liquidation must reduce stockGanadero');
    assert.ok(liq1.nextState.meatPriceDeltaIpcPp < -0.25, 'Liquidation must relieve IPC in the short term');

    // Advance 5 turns with normal weather so the delayed 5–6 turn rebound hits IPC!
    state = liq1.nextState;
    let sawRebound = false;
    for (let t = 3; t <= 8; t += 1) {
      const step = evaluateStructuralWave2Turn({
        prev: state,
        nextMonth: t,
        policy: makeBasePolicy({ policyRateTna: 40 }),
        monthlyInflation: 3.5,
        policyRateTna: 40,
        officialFx: 1050,
        fxGap: 10,
        activityIndex: 97,
        consumptionIndex: 92,
        netReservesUsdM: 2500,
        treasuryDeficitTrn: 0.3,
        isDroughtShock: false,
        survivingRofexContracts: [],
        rofexLastSettlementEmissionTrn: 0,
        rofexNewSoldUsdM: 0,
        sectoralImportQuotasActive: false,
        boprealLiabilityUsdM: 0,
        blanqueoExecutedCount: 0,
        currencyCompetitionEnabled: false,
      });
      state = step.nextState;
      if (step.nextState.livestockPhase === 'rebote-escasez' && step.nextState.meatPriceDeltaIpcPp > 0.3) {
        sawRebound = true;
      }
    }
    assert.equal(sawRebound, true, 'Delayed meat price rebound must hit IPC 5-6 turns after liquidation');

    // Compare Minister choices on a queued rebound: Cuotificar Cortes vs Crédito de Retención
    const reboundReady = {
      ...state,
      stockGanadero: 86,
      meatReboundQueuePp: [1.2, 0.5, 0, 0, 0, 0],
    };
    const baseMin = createDefaultEconomyMinisterPolicy();
    const quotaRes = evaluateStructuralWave2Turn({
      prev: reboundReady,
      nextMonth: 9,
      policy: makeBasePolicy(),
      ministerPolicy: { ...baseMin, beefPolicyMode: 'cuotificar-cortes' },
      monthlyInflation: 3.5,
      policyRateTna: 40,
      officialFx: 1050,
      fxGap: 10,
      activityIndex: 97,
      consumptionIndex: 92,
      netReservesUsdM: 2500,
      treasuryDeficitTrn: 0.3,
      isDroughtShock: false,
      survivingRofexContracts: [],
      rofexLastSettlementEmissionTrn: 0,
      rofexNewSoldUsdM: 0,
      sectoralImportQuotasActive: false,
      boprealLiabilityUsdM: 0,
      blanqueoExecutedCount: 0,
      currencyCompetitionEnabled: false,
    });
    const creditRes = evaluateStructuralWave2Turn({
      prev: reboundReady,
      nextMonth: 9,
      policy: makeBasePolicy(),
      ministerPolicy: { ...baseMin, beefPolicyMode: 'credito-retencion' },
      monthlyInflation: 3.5,
      policyRateTna: 40,
      officialFx: 1050,
      fxGap: 10,
      activityIndex: 97,
      consumptionIndex: 92,
      netReservesUsdM: 2500,
      treasuryDeficitTrn: 0.3,
      isDroughtShock: false,
      survivingRofexContracts: [],
      rofexLastSettlementEmissionTrn: 0,
      rofexNewSoldUsdM: 0,
      sectoralImportQuotasActive: false,
      boprealLiabilityUsdM: 0,
      blanqueoExecutedCount: 0,
      currencyCompetitionEnabled: false,
    });

    assert.ok(quotaRes.reservesDeltaUsdM < -150, 'Cuotificar cortes must cut exports');
    assert.ok(quotaRes.mesaEnlaceDeltaPts < 0, 'Cuotificar cortes must anger Mesa de Enlace');
    assert.ok(creditRes.nextState.stockGanadero > quotaRes.nextState.stockGanadero, 'Crédito retención must rebuild herd stock');
    assert.ok(creditRes.treasuryDeficitDeltaTrn > 0, 'Crédito retención has low upfront fiscal cost');
    assert.ok(creditRes.mesaEnlaceDeltaPts > 0, 'Crédito retención improves Mesa de Enlace sentiment');
  });

  it('2. Futuros ROFEX / Matba (USD M y 3M/6M): ancla brecha hoy sin gastar reservas y emite pesos al vencer sobre strike', () => {
    const snap = sanitizeSnapshot({
      ...HISTORICAL_CRISIS_CATALOG['historical-deficit-cero-2024'].initialState,
      playerRole: 'bcra-president',
      officialFx: 1000,
    });
    const ctx = {
      trailingMonthlyInflations: [8, 9, 10, 11, 12, 12, 12, 12, 12, 12, 12, 12.8],
      unsterilizedLagQueueTrn: [0, 0],
      activeRofexContracts: [] as RofexContract[],
      activeAgreement: null,
      disableRandomBlackSwans: true,
      disableRandomCityLeaks: true,
      disableRandomLegislativeBills: true,
      disableRandomBankingStress: true,
      disableRandomCrisisRoom: true,
    };

    const noRofex = calculateBaseTurn(
      snap,
      makeBasePolicy({ policyRateTna: 80, crawlingPegRatePct: 2, rofexCustomUsdM: 0 }),
      NEUTRAL_SHOCK,
      ctx
    );
    const sellRofex6M = calculateBaseTurn(
      snap,
      makeBasePolicy({ policyRateTna: 80, crawlingPegRatePct: 2, rofexCustomUsdM: 2000, rofexTenorMonths: 6 }),
      NEUTRAL_SHOCK,
      ctx
    );

    assert.ok(
      sellRofex6M.nextBaseSnapshot.fxGap < noRofex.nextBaseSnapshot.fxGap,
      'Selling ROFEX futures must anchor FX gap expectations today'
    );
    assert.equal(sellRofex6M.nextRofexContracts.length, 1);
    assert.equal(sellRofex6M.nextRofexContracts[0].notionalUsdM, 2000);
    assert.equal(sellRofex6M.nextRofexContracts[0].maturityMonth, snap.month + 6);
    assert.equal(sellRofex6M.nextBaseSnapshot.structuralWave2?.rofexSoldPositionUsdM, 2000);

    // Now test endogenous peso emission at maturity when official FX jumps well above strike
    const maturingContract: RofexContract = {
      id: 'rofex-maturity-shock',
      issuedMonth: snap.month - 3,
      maturityMonth: snap.month + 1,
      level: 'high',
      notionalUsdM: 2500,
      strikeFx: 980,
    };
    const devalSettlement = calculateBaseTurn(
      snap,
      makeBasePolicy({ policyRateTna: 80, exchangeRegime: 'free-float', crawlingPegRatePct: 0 }),
      NEUTRAL_SHOCK,
      { ...ctx, activeRofexContracts: [maturingContract] }
    );
    assert.ok(devalSettlement.rofexLossEmissionTrn > 0.3, 'Devaluation above ROFEX strike must generate endogenous peso emission');
    assert.ok(
      (devalSettlement.nextBaseSnapshot.structuralWave2?.rofexLastSettlementEmissionTrn ?? 0) > 0.3,
      'Wave 2 state must expose settlement emission'
    );
  });

  it('3. Stock de Insumos Importados: 2 turnos de colchón sin caída inmediata, al 3er turno suspensiones y caída del PBI; BOPREAL/normalización alivian', () => {
    const baseSnap = sanitizeSnapshot(HISTORICAL_CRISIS_CATALOG['historical-cepo-2016'].initialState);
    let state = {
      ...createInitialStructuralWave2(baseSnap),
      stockInsumosImportadosPct: 82,
      importSqueezeTurns: 0,
    };
    const quotaPolicy = makeBasePolicy({
      cepoLayers: {
        importQuotas: true,
        financialDollarIntervention: false,
        retailSavingsRestriction: true,
      },
    });

    // Turn 1 of squeeze -> burns stock, 0 immediate activity drag
    const t1 = evaluateStructuralWave2Turn({
      prev: state,
      nextMonth: 2,
      policy: quotaPolicy,
      monthlyInflation: 4.0,
      policyRateTna: 45,
      officialFx: 1000,
      fxGap: 20,
      activityIndex: 96,
      consumptionIndex: 94,
      netReservesUsdM: 2000,
      treasuryDeficitTrn: 0.4,
      isDroughtShock: false,
      survivingRofexContracts: [],
      rofexLastSettlementEmissionTrn: 0,
      rofexNewSoldUsdM: 0,
      importerAccessTerm: '90d',
      sectoralImportQuotasActive: false,
      boprealLiabilityUsdM: 0,
      blanqueoExecutedCount: 0,
      currencyCompetitionEnabled: false,
    });
    assert.ok(t1.nextState.stockInsumosImportadosPct < 82);
    assert.equal(t1.nextState.industrialSuspensionsActive, false);
    assert.equal(t1.nextState.industrialBottleneckActivityDragPts, 0);

    // Turn 2 of squeeze -> still within 2-turn inventory buffer
    const t2 = evaluateStructuralWave2Turn({
      prev: t1.nextState,
      nextMonth: 3,
      policy: quotaPolicy,
      monthlyInflation: 4.0,
      policyRateTna: 45,
      officialFx: 1000,
      fxGap: 20,
      activityIndex: 96,
      consumptionIndex: 94,
      netReservesUsdM: 2000,
      treasuryDeficitTrn: 0.4,
      isDroughtShock: false,
      survivingRofexContracts: [],
      rofexLastSettlementEmissionTrn: 0,
      rofexNewSoldUsdM: 0,
      importerAccessTerm: '90d',
      sectoralImportQuotasActive: false,
      boprealLiabilityUsdM: 0,
      blanqueoExecutedCount: 0,
      currencyCompetitionEnabled: false,
    });
    assert.equal(t2.nextState.industrialSuspensionsActive, false);
    assert.equal(t2.nextState.industrialBottleneckActivityDragPts, 0);

    // Turn 3 of squeeze -> industrial suspensions & GDP drop kick in!
    const t3 = evaluateStructuralWave2Turn({
      prev: t2.nextState,
      nextMonth: 4,
      policy: quotaPolicy,
      monthlyInflation: 4.0,
      policyRateTna: 45,
      officialFx: 1000,
      fxGap: 20,
      activityIndex: 96,
      consumptionIndex: 94,
      netReservesUsdM: 2000,
      treasuryDeficitTrn: 0.4,
      isDroughtShock: false,
      survivingRofexContracts: [],
      rofexLastSettlementEmissionTrn: 0,
      rofexNewSoldUsdM: 0,
      importerAccessTerm: '90d',
      sectoralImportQuotasActive: false,
      boprealLiabilityUsdM: 0,
      blanqueoExecutedCount: 0,
      currencyCompetitionEnabled: false,
    });
    assert.equal(t3.nextState.industrialSuspensionsActive, true);
    assert.ok(t3.nextState.industrialBottleneckActivityDragPts <= -0.8, 'Turn 3 squeeze must trigger industrial GDP contraction');

    // Normalizing MULC + BOPREAL restores stock & clears suspensions
    const recovery = evaluateStructuralWave2Turn({
      prev: t3.nextState,
      nextMonth: 5,
      policy: makeBasePolicy(),
      monthlyInflation: 3.5,
      policyRateTna: 45,
      officialFx: 1000,
      fxGap: 12,
      activityIndex: 95,
      consumptionIndex: 94,
      netReservesUsdM: 2500,
      treasuryDeficitTrn: 0.3,
      isDroughtShock: false,
      survivingRofexContracts: [],
      rofexLastSettlementEmissionTrn: 0,
      rofexNewSoldUsdM: 0,
      importerAccessTerm: 'contado',
      sectoralImportQuotasActive: false,
      boprealLiabilityUsdM: 3000,
      blanqueoExecutedCount: 1,
      currencyCompetitionEnabled: false,
    });
    assert.equal(recovery.nextState.industrialSuspensionsActive, false);
    assert.ok(recovery.nextState.stockInsumosImportadosPct > t3.nextState.stockInsumosImportadosPct + 15);
  });

  it('4. Auditoría de Fondos Fiduciarios (+0,3% PBI, -RP, fricción gobernadores) y Cajas Provinciales (Corte Suprema + bloqueo Senado)', () => {
    let snap = sanitizeSnapshot({
      ...HISTORICAL_CRISIS_CATALOG['historical-cepo-2016'].initialState,
      playerRole: 'economy-minister',
    });
    const startDeficit = snap.treasuryDeficitTrn;
    const startRisk = snap.capitalMarkets?.countryRiskBps ?? 1000;
    const startCongress = snap.congress?.governingSupportPct ?? 50;

    for (const id of ['vial', 'transporte-interior', 'desarrollo-regional'] as const) {
      const res = dissolveFiduciaryTrustFund(snap, id);
      assert.equal(res.dissolved, true);
      snap = sanitizeSnapshot(res.updatedSnapshot);
    }

    assert.equal(snap.structuralWave2?.trustFundsFiscalSavingGdpPct, 0.3);
    assert.ok(snap.treasuryDeficitTrn < startDeficit - 0.4, 'Dissolving all 3 trust funds must deliver clean fiscal savings');
    assert.ok((snap.capitalMarkets?.countryRiskBps ?? 1000) < startRisk - 50, 'Trust fund dissolution must improve market risk rating');
    assert.ok((snap.congress?.governingSupportPct ?? 50) < startCongress - 10, 'Trust fund dissolution must generate governor friction');

    // Pinning 13-province ANSES pension transfers twice triggers Supreme Court claims & Senate legislative blockade
    const baseMin = createDefaultEconomyMinisterPolicy();
    let w2 = snap.structuralWave2!;
    for (let t = 0; t < 2; t += 1) {
      const step = evaluateStructuralWave2Turn({
        prev: w2,
        nextMonth: snap.month + t + 1,
        policy: makeBasePolicy(),
        ministerPolicy: { ...baseMin, provincialPensionTransfersMode: 'pisar-giros' },
        monthlyInflation: 3.5,
        policyRateTna: 45,
        officialFx: 1000,
        fxGap: 10,
        activityIndex: 96,
        consumptionIndex: 94,
        netReservesUsdM: 2500,
        treasuryDeficitTrn: 0.4,
        isDroughtShock: false,
        survivingRofexContracts: [],
        rofexLastSettlementEmissionTrn: 0,
        rofexNewSoldUsdM: 0,
        sectoralImportQuotasActive: false,
        boprealLiabilityUsdM: 0,
        blanqueoExecutedCount: 0,
        currencyCompetitionEnabled: false,
      });
      w2 = step.nextState;
      assert.ok(step.treasuryDeficitDeltaTrn < 0, 'Pinning pension transfers improves national Treasury cash');
    }
    assert.equal(w2.corteSupremaReclamosCount, 2);
    assert.equal(w2.senateFederalBlockadeActive, true);

    // With Senate federal blockade active and 50% Congress support, a congressional bill requiring 50% gets blocked (+10% hurdle)
    const blockedSnap = sanitizeSnapshot({
      ...snap,
      congress: snap.congress ? { ...snap.congress, governingSupportPct: 51 } : snap.congress,
      structuralWave2: w2,
    });
    const billResult = submitMinisterLawWithTrack(blockedSnap, 'reforma-fiscal-tributaria', 'ley');
    assert.equal(billResult.executed, false);
    assert.ok(billResult.notice.includes('Bloqueo federal en el Senado'));
  });

  it('5. Bimonetarismo Transaccional: se habilita tras 3 turnos de IPC < 2,5% + Reservas > 0 y reduce señoreaje ante déficit fiscal', () => {
    const baseSnap = sanitizeSnapshot(HISTORICAL_CRISIS_CATALOG['historical-cepo-2016'].initialState);
    let w2 = {
      ...createInitialStructuralWave2(baseSnap),
      lowInflationPositiveReservesStreak: 0,
      transactionalBimonetarismUnlocked: false,
      transactionalBimonetarismEnabled: false,
      transactionalBimonetarismPct: 0,
    };

    // Turns 1 & 2 with IPC < 2.5% and positive reserves -> still locked (1/3, 2/3)
    for (let i = 1; i <= 2; i += 1) {
      const step = evaluateStructuralWave2Turn({
        prev: w2,
        nextMonth: i + 1,
        policy: makeBasePolicy({ transactionalBimonetarismEnabled: true }),
        monthlyInflation: 2.1,
        policyRateTna: 30,
        officialFx: 1000,
        fxGap: 5,
        activityIndex: 100,
        consumptionIndex: 98,
        netReservesUsdM: 4500,
        treasuryDeficitTrn: 0.0,
        isDroughtShock: false,
        survivingRofexContracts: [],
        rofexLastSettlementEmissionTrn: 0,
        rofexNewSoldUsdM: 0,
        sectoralImportQuotasActive: false,
        boprealLiabilityUsdM: 0,
        blanqueoExecutedCount: 0,
        currencyCompetitionEnabled: true,
      });
      w2 = step.nextState;
      assert.equal(w2.lowInflationPositiveReservesStreak, i);
      assert.equal(w2.transactionalBimonetarismUnlocked, false);
    }

    // Turn 3 -> unlocks!
    const t3 = evaluateStructuralWave2Turn({
      prev: w2,
      nextMonth: 4,
      policy: makeBasePolicy({ transactionalBimonetarismEnabled: true, usdTransactionalEncajePct: 20 }),
      monthlyInflation: 1.9,
      policyRateTna: 28,
      officialFx: 1000,
      fxGap: 4,
      activityIndex: 101,
      consumptionIndex: 99,
      netReservesUsdM: 5200,
      treasuryDeficitTrn: 0.0,
      isDroughtShock: false,
      survivingRofexContracts: [],
      rofexLastSettlementEmissionTrn: 0,
      rofexNewSoldUsdM: 0,
      sectoralImportQuotasActive: false,
      boprealLiabilityUsdM: 0,
      blanqueoExecutedCount: 0,
      currencyCompetitionEnabled: true,
    });
    assert.equal(t3.nextState.transactionalBimonetarismUnlocked, true);
    assert.equal(t3.nextState.transactionalBimonetarismEnabled, true);
    assert.ok(t3.nextState.transactionalBimonetarismPct > 5);
    assert.ok(t3.nextState.seigniorageCapacityPct < 100);

    // Advance bimonetarism to 40% and run a large fiscal deficit -> reduced seigniorage hits Reserves & Country Risk directly!
    const deficitShock = evaluateStructuralWave2Turn({
      prev: { ...t3.nextState, transactionalBimonetarismPct: 40, seigniorageCapacityPct: 63 },
      nextMonth: 8,
      policy: makeBasePolicy({ transactionalBimonetarismEnabled: true, treasuryAssistance: true }),
      monthlyInflation: 2.2,
      policyRateTna: 30,
      officialFx: 1000,
      fxGap: 8,
      activityIndex: 99,
      consumptionIndex: 97,
      netReservesUsdM: 4800,
      treasuryDeficitTrn: 1.8,
      isDroughtShock: false,
      survivingRofexContracts: [],
      rofexLastSettlementEmissionTrn: 0,
      rofexNewSoldUsdM: 0,
      sectoralImportQuotasActive: false,
      boprealLiabilityUsdM: 0,
      blanqueoExecutedCount: 0,
      currencyCompetitionEnabled: true,
    });
    assert.equal(deficitShock.nextState.bimonetarismAlert, true);
    assert.ok(deficitShock.nextState.bimonetarismFiscalReservesHitUsdM <= -250, 'Fiscal deficit under bimonetarism must hit reserves directly');
    assert.ok(deficitShock.nextState.bimonetarismFiscalCountryRiskBps >= 80, 'Fiscal deficit under bimonetarism must spike Country Risk directly');
  });
});
