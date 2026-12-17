import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  calculateBaseTurn,
  createInitialStructuralMechanics,
  evaluateStructuralMechanicsTurn,
  resolvePutsExecutionChoice,
  sanitizeSnapshot,
} from '../engine/macroEngine';
import { createDefaultEconomyMinisterPolicy } from '../engine/aiCounterpart';
import { HISTORICAL_CRISIS_CATALOG } from './scenarios';
import type { EconomicShock, PolicyDecision } from './types';

const NEUTRAL_SHOCK: EconomicShock = {
  id: 'struct-test-shock',
  title: 'Jornada financiera sin shocks externos',
  description: 'Entorno estable para validar transmisión estructural.',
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
      importQuotas: true,
      financialDollarIntervention: false,
      retailSavingsRestriction: true,
    },
    crawlingPegRatePct: 2.0,
    fxInterventionUsdM: 0,
    sterilizationPct: 60,
    sterilizationStrategy: 'fix-rate',
    rofexIntervention: 'none',
    treasuryAssistance: false,
    statement: 'Política consistente para pruebas estructurales.',
    ...overrides,
  };
}

describe('6 Mecánicas Estructurales Argentinas', () => {
  it('1. Silobolsas y Arbitraje del Agro: retiene granos cuando TNA pierde contra crawling+brecha y liquida con tasa real alta o ventana cambiaria', () => {
    const baseSnap = sanitizeSnapshot(HISTORICAL_CRISIS_CATALOG['historical-deficit-cero-2024'].initialState);
    const prev = createInitialStructuralMechanics(baseSnap);

    // Low TNA (28% -> ~2.3% TEM) vs high crawl (4%) + wide gap (55% -> +5.2% exp) => hoarding!
    const hoarding = evaluateStructuralMechanicsTurn({
      prev,
      nextMonth: 4,
      policy: makeBasePolicy({ policyRateTna: 28, crawlingPegRatePct: 4.0 }),
      prevPolicyRateTna: 40,
      nextPolicyRateTna: 28,
      officialDevalPct: 4.0,
      monthlyInflation: 6.0,
      fxGap: 55,
      itcrm: 96,
      monetaryBaseTrn: 14,
      remuneratedLiabilitiesTrn: 12,
      prevActivityIndex: 96,
      activityIndex: 96,
      netReservesUsdM: 1200,
      treasuryDeficitTrn: 0.5,
      countryRiskBps: 1100,
      depositFlightRiskPct: 0,
      isHarvestSeason: true,
      specialExportDollarActive: false,
      ministerExportWindowActive: false,
      tariffCoveragePct: 75,
      prevTariffCoveragePct: 75,
      subsidiesIndexPct: 95,
      fuelTaxIndexPct: 100,
      tariffFrozen: false,
      selectiveDefaultActive: false,
      rolloverFailureStreak: 0,
      reprofileRiskActive: false,
    });

    assert.ok(hoarding.nextState.silobolsasStock > prev.silobolsasStock, 'Silobolsas stock must increase when ARS TNA loses vs FX expectation');
    assert.ok(hoarding.nextState.silobolsasFxImpactUsdM < -200, 'Hoarding must drain MULC liquidation');
    assert.equal(hoarding.nextState.agroHoardingAlert, true);

    // Now trigger differential export window -> rapid liquidation & FX inflow
    const unwind = evaluateStructuralMechanicsTurn({
      prev: hoarding.nextState,
      nextMonth: 5,
      policy: makeBasePolicy({ policyRateTna: 95, crawlingPegRatePct: 1.5 }),
      prevPolicyRateTna: 28,
      nextPolicyRateTna: 95,
      officialDevalPct: 1.5,
      monthlyInflation: 4.0,
      fxGap: 18,
      itcrm: 100,
      monetaryBaseTrn: 14,
      remuneratedLiabilitiesTrn: 12,
      prevActivityIndex: 96,
      activityIndex: 96,
      netReservesUsdM: 1200,
      treasuryDeficitTrn: 0.5,
      countryRiskBps: 1100,
      depositFlightRiskPct: 0,
      isHarvestSeason: true,
      specialExportDollarActive: true,
      ministerExportWindowActive: false,
      tariffCoveragePct: 75,
      prevTariffCoveragePct: 75,
      subsidiesIndexPct: 95,
      fuelTaxIndexPct: 100,
      tariffFrozen: false,
      selectiveDefaultActive: false,
      rolloverFailureStreak: 0,
      reprofileRiskActive: false,
    });

    assert.ok(unwind.nextState.silobolsasStock < hoarding.nextState.silobolsasStock, 'Export window / high real rate must unwind silobolsas');
    assert.ok(unwind.nextState.silobolsasFxImpactUsdM > 200, 'Liquidation must inject positive MULC FX reserves');
  });

  it('2. Apretón Monetario y Cadena de Pagos: BM/PBI bajo el umbral dispara Cheques Rechazados y frena actividad PyME hasta remonetizar', () => {
    const baseSnap = sanitizeSnapshot(HISTORICAL_CRISIS_CATALOG['historical-cepo-2016'].initialState);
    const prev = createInitialStructuralMechanics(baseSnap);
    // Force Base/PBI squeeze: monetaryBase drops to ~3.1% of nominal GDP while inflation is low (3.0%)
    const squeezedBaseTrn = Number((prev.nominalGdpAnnualTrn * 0.031).toFixed(2));

    const squeezed = evaluateStructuralMechanicsTurn({
      prev,
      nextMonth: 6,
      policy: makeBasePolicy({ sterilizationPct: 95, reserveRequirementPct: 34 }),
      prevPolicyRateTna: 45,
      nextPolicyRateTna: 45,
      officialDevalPct: 2.0,
      monthlyInflation: 3.0,
      fxGap: 8,
      itcrm: 98,
      monetaryBaseTrn: squeezedBaseTrn,
      remuneratedLiabilitiesTrn: 14,
      prevActivityIndex: 98,
      activityIndex: 98,
      netReservesUsdM: 3500,
      treasuryDeficitTrn: 0.2,
      countryRiskBps: 850,
      depositFlightRiskPct: 0,
      isHarvestSeason: false,
      specialExportDollarActive: false,
      ministerExportWindowActive: false,
      tariffCoveragePct: 80,
      prevTariffCoveragePct: 80,
      subsidiesIndexPct: 90,
      fuelTaxIndexPct: 100,
      tariffFrozen: false,
      selectiveDefaultActive: false,
      rolloverFailureStreak: 0,
      reprofileRiskActive: false,
    });

    assert.ok(squeezed.nextState.baseMoneyToGdpPct < 4.2, 'BM/PBI must fall below 4.2% floor');
    assert.ok(squeezed.nextState.bouncedChecksIndexPct > prev.bouncedChecksIndexPct + 0.5, 'Bounced checks index must spike');
    assert.ok(squeezed.activityDeltaPts < -0.3, 'Payment chain squeeze must drag commercial SME activity');
    assert.equal(squeezed.nextState.paymentChainAlert, true);

    // Remonetize above 5.2% BM/PBI -> bounced checks fall back
    const remonetizedBaseTrn = Number((squeezed.nextState.nominalGdpAnnualTrn * 0.055).toFixed(2));
    const recovered = evaluateStructuralMechanicsTurn({
      prev: squeezed.nextState,
      nextMonth: 7,
      policy: makeBasePolicy({ sterilizationPct: 30, reserveRequirementPct: 18 }),
      prevPolicyRateTna: 45,
      nextPolicyRateTna: 42,
      officialDevalPct: 2.0,
      monthlyInflation: 2.5,
      fxGap: 8,
      itcrm: 98,
      monetaryBaseTrn: remonetizedBaseTrn,
      remuneratedLiabilitiesTrn: 11,
      prevActivityIndex: 97,
      activityIndex: 97.5,
      netReservesUsdM: 4000,
      treasuryDeficitTrn: 0.1,
      countryRiskBps: 820,
      depositFlightRiskPct: 0,
      isHarvestSeason: false,
      specialExportDollarActive: false,
      ministerExportWindowActive: false,
      tariffCoveragePct: 80,
      prevTariffCoveragePct: 80,
      subsidiesIndexPct: 90,
      fuelTaxIndexPct: 100,
      tariffFrozen: false,
      selectiveDefaultActive: false,
      rolloverFailureStreak: 0,
      reprofileRiskActive: false,
    });

    assert.ok(recovered.nextState.bouncedChecksIndexPct < squeezed.nextState.bouncedChecksIndexPct, 'Remonetization must lower bounced checks');
  });

  it('3. Colchón de Inflación Reprimida: acumula al pisar tarifas/dólar y se traslada al IPC al corregir precios relativos o quedarse sin reservas', () => {
    const baseSnap = sanitizeSnapshot(HISTORICAL_CRISIS_CATALOG['historical-cepo-2016'].initialState);
    const prev = { ...createInitialStructuralMechanics(baseSnap), inflacionReprimida: 4.0 };

    // Hold down tariffs (frozen + high subsidies) and crawl (0.5% vs 6% IPC) -> builds repressed cushion
    const accumulating = evaluateStructuralMechanicsTurn({
      prev,
      nextMonth: 3,
      policy: makeBasePolicy({ crawlingPegRatePct: 0.5 }),
      prevPolicyRateTna: 45,
      nextPolicyRateTna: 45,
      officialDevalPct: 0.5,
      monthlyInflation: 6.0,
      fxGap: 22,
      itcrm: 88,
      monetaryBaseTrn: 14,
      remuneratedLiabilitiesTrn: 12,
      prevActivityIndex: 98,
      activityIndex: 98,
      netReservesUsdM: 2500,
      treasuryDeficitTrn: 1.2,
      countryRiskBps: 1000,
      depositFlightRiskPct: 0,
      isHarvestSeason: false,
      specialExportDollarActive: false,
      ministerExportWindowActive: false,
      tariffCoveragePct: 45,
      prevTariffCoveragePct: 45,
      subsidiesIndexPct: 125,
      fuelTaxIndexPct: 60,
      tariffFrozen: true,
      selectiveDefaultActive: false,
      rolloverFailureStreak: 0,
      reprofileRiskActive: false,
    });

    assert.ok(accumulating.nextState.inflacionReprimida > prev.inflacionReprimida + 2.0, 'Repressed inflation cushion must grow');
    assert.ok(accumulating.inflationDeltaPp < 0, 'Suppressing tariffs/FX keeps temporary CPI calmer while building cushion');

    // Now correct official FX + cut subsidies -> proportional release into monthly CPI!
    const releasing = evaluateStructuralMechanicsTurn({
      prev: { ...accumulating.nextState, inflacionReprimida: 14.0 },
      nextMonth: 4,
      policy: makeBasePolicy({ crawlingPegRatePct: 14.0 }),
      prevPolicyRateTna: 45,
      nextPolicyRateTna: 55,
      officialDevalPct: 14.0,
      monthlyInflation: 5.5,
      fxGap: 15,
      itcrm: 102,
      monetaryBaseTrn: 14,
      remuneratedLiabilitiesTrn: 12,
      prevActivityIndex: 98,
      activityIndex: 97,
      netReservesUsdM: 2500,
      treasuryDeficitTrn: 0.8,
      countryRiskBps: 1000,
      depositFlightRiskPct: 0,
      isHarvestSeason: false,
      specialExportDollarActive: false,
      ministerExportWindowActive: false,
      tariffCoveragePct: 75,
      prevTariffCoveragePct: 45,
      subsidiesIndexPct: 75,
      fuelTaxIndexPct: 100,
      tariffFrozen: false,
      selectiveDefaultActive: false,
      rolloverFailureStreak: 0,
      reprofileRiskActive: false,
    });

    assert.ok(releasing.nextState.repressedReleasedThisTurnPp >= 4.0, 'Correction must release a proportional chunk of repressed inflation');
    assert.ok(releasing.nextState.inflacionReprimida < 14.0, 'Cushion must shrink after release');
    assert.ok(releasing.inflationDeltaPp >= 4.0, 'Released repressed inflation must directly raise monthly CPI');
  });

  it('4. Descalce Bancario y Puts: shock de tasas/reperfilamiento dispara dilema de Puts con elección entre emitir liquidez o desplomar bonos/Riesgo País', () => {
    const baseSnap = sanitizeSnapshot(HISTORICAL_CRISIS_CATALOG['historical-fmi-2018'].initialState);
    const prev = {
      ...createInitialStructuralMechanics(baseSnap),
      putsStockTrn: 6.0,
      bankSovereignExposurePct: 54,
      treasuryBondParityPct: 73,
      putsCooldownTurns: 0,
    };

    const stressed = evaluateStructuralMechanicsTurn({
      prev,
      nextMonth: 5,
      policy: makeBasePolicy({ policyRateTna: 88 }),
      prevPolicyRateTna: 60,
      nextPolicyRateTna: 88,
      officialDevalPct: 3.0,
      monthlyInflation: 6.5,
      fxGap: 20,
      itcrm: 92,
      monetaryBaseTrn: 15,
      remuneratedLiabilitiesTrn: 20,
      prevActivityIndex: 96,
      activityIndex: 94.5,
      netReservesUsdM: 1200,
      treasuryDeficitTrn: 1.5,
      countryRiskBps: 2250,
      depositFlightRiskPct: 24,
      isHarvestSeason: false,
      specialExportDollarActive: false,
      ministerExportWindowActive: false,
      tariffCoveragePct: 75,
      prevTariffCoveragePct: 75,
      subsidiesIndexPct: 95,
      fuelTaxIndexPct: 100,
      tariffFrozen: false,
      selectiveDefaultActive: false,
      rolloverFailureStreak: 1,
      reprofileRiskActive: true,
    });

    assert.ok(stressed.nextState.pendingPutsExecution !== null, 'Severe parity/reprofiling stress must trigger pending Puts execution dilemma');
    const snapWithPending = sanitizeSnapshot({ ...baseSnap, structuralMechanics: stressed.nextState });

    // Branch A: Honor Puts -> emits ARS liquidity, stabilizes banks
    const honored = resolvePutsExecutionChoice(snapWithPending, 'honor-puts');
    assert.ok(honored.updatedSnapshot.monetaryBaseTrn > snapWithPending.monetaryBaseTrn, 'Honoring puts must emit emergency ARS liquidity');
    assert.equal(honored.updatedSnapshot.structuralMechanics?.pendingPutsExecution, null);

    // Branch B: Deny Puts -> zero ARS emission, bond parity drops & Country Risk spikes
    const denied = resolvePutsExecutionChoice(snapWithPending, 'deny-puts');
    assert.equal(denied.updatedSnapshot.monetaryBaseTrn, snapWithPending.monetaryBaseTrn, 'Denying puts must avoid ARS emission');
    assert.ok(
      (denied.updatedSnapshot.capitalMarkets?.countryRiskBps ?? 0) >
        (snapWithPending.capitalMarkets?.countryRiskBps ?? 0) + 200,
      'Denying puts must spike Country Risk sharply'
    );
    assert.ok(
      (denied.updatedSnapshot.structuralMechanics?.treasuryBondParityPct ?? 100) <
        (snapWithPending.structuralMechanics?.treasuryBondParityPct ?? 100) - 5,
      'Denying puts must depress bank-held bond parity'
    );
  });

  it('5. Mercado Laboral Dual y ANSES: subir cargas patronales/SMVM sobre productividad aumenta informalidad y erosiona aportes ANSES y resultado fiscal', () => {
    const baseSnap = sanitizeSnapshot(HISTORICAL_CRISIS_CATALOG['historical-cepo-2016'].initialState);
    const prev = createInitialStructuralMechanics(baseSnap);
    const baseMinister = createDefaultEconomyMinisterPolicy();
    const heavyPayrollPolicy = {
      ...baseMinister,
      smvmUpdateMode: 'recuperacion' as const,
      wageBargainingMode: 'paritaria-libre' as const,
      taxMatrix: {
        ivaGeneralPct: 21,
        ivaCanastaBasicaPct: 10.5 as const,
        ivaRebateMode: 'none' as const,
        gananciasSalariosMode: 'cuarta-categoria' as const,
        gananciasSociedadesPct: 30,
        chequeTaxPct: 0.6,
        bienesPersonalesPct: 0.75,
        combustiblesTaxPct: 100,
        impuestoPaisPct: 17.5,
        tasaEstadisticaPct: 3,
        ...(baseMinister.taxMatrix ?? {}),
        patronalesPct: 26,
      },
    };

    const erosion = evaluateStructuralMechanicsTurn({
      prev,
      nextMonth: 4,
      policy: makeBasePolicy(),
      ministerPolicy: heavyPayrollPolicy,
      prevPolicyRateTna: 45,
      nextPolicyRateTna: 45,
      officialDevalPct: 2.0,
      monthlyInflation: 4.0,
      fxGap: 10,
      itcrm: 95,
      monetaryBaseTrn: 14,
      remuneratedLiabilitiesTrn: 11,
      prevActivityIndex: 95,
      activityIndex: 93.5,
      netReservesUsdM: 3000,
      treasuryDeficitTrn: 1.0,
      countryRiskBps: 1000,
      depositFlightRiskPct: 0,
      isHarvestSeason: false,
      specialExportDollarActive: false,
      ministerExportWindowActive: false,
      tariffCoveragePct: 75,
      prevTariffCoveragePct: 75,
      subsidiesIndexPct: 95,
      fuelTaxIndexPct: 100,
      tariffFrozen: false,
      selectiveDefaultActive: false,
      rolloverFailureStreak: 0,
      reprofileRiskActive: false,
    });

    assert.ok(erosion.nextState.informalEmploymentSharePct > prev.informalEmploymentSharePct + 0.8, 'High payroll taxes & SMVM above productivity must push workers into informality');
    assert.ok(erosion.nextState.formalPrivateEmploymentIdx < prev.formalPrivateEmploymentIdx, 'Formal registered employment must drop');
    assert.ok(erosion.nextState.ansesBalanceImpactTrn < -0.1, 'Informality shift must erode ANSES contributions');
    assert.ok(erosion.treasuryDeficitDeltaTrn > 0.1, 'ANSES erosion must worsen primary fiscal deficit');
  });

  it('6. Efecto "Dólar de Reposición": con brecha > 25% acelera el IPC mensual aunque el tipo de cambio oficial esté congelado (0%)', () => {
    const baseSnap = sanitizeSnapshot(HISTORICAL_CRISIS_CATALOG['historical-deficit-cero-2024'].initialState);
    const prev = createInitialStructuralMechanics(baseSnap);

    const lowGap = evaluateStructuralMechanicsTurn({
      prev,
      nextMonth: 3,
      policy: makeBasePolicy({ crawlingPegRatePct: 0 }),
      prevPolicyRateTna: 65,
      nextPolicyRateTna: 65,
      officialDevalPct: 0,
      monthlyInflation: 4.0,
      fxGap: 18,
      itcrm: 98,
      monetaryBaseTrn: 14,
      remuneratedLiabilitiesTrn: 12,
      prevActivityIndex: 96,
      activityIndex: 96,
      netReservesUsdM: 2500,
      treasuryDeficitTrn: 0.4,
      countryRiskBps: 1050,
      depositFlightRiskPct: 0,
      isHarvestSeason: false,
      specialExportDollarActive: false,
      ministerExportWindowActive: false,
      tariffCoveragePct: 80,
      prevTariffCoveragePct: 80,
      subsidiesIndexPct: 95,
      fuelTaxIndexPct: 100,
      tariffFrozen: false,
      selectiveDefaultActive: false,
      rolloverFailureStreak: 0,
      reprofileRiskActive: false,
    });

    const highGap = evaluateStructuralMechanicsTurn({
      prev,
      nextMonth: 3,
      policy: makeBasePolicy({ crawlingPegRatePct: 0 }),
      prevPolicyRateTna: 65,
      nextPolicyRateTna: 65,
      officialDevalPct: 0,
      monthlyInflation: 4.0,
      fxGap: 58,
      itcrm: 98,
      monetaryBaseTrn: 14,
      remuneratedLiabilitiesTrn: 12,
      prevActivityIndex: 96,
      activityIndex: 96,
      netReservesUsdM: 2500,
      treasuryDeficitTrn: 0.4,
      countryRiskBps: 1050,
      depositFlightRiskPct: 0,
      isHarvestSeason: false,
      specialExportDollarActive: false,
      ministerExportWindowActive: false,
      tariffCoveragePct: 80,
      prevTariffCoveragePct: 80,
      subsidiesIndexPct: 95,
      fuelTaxIndexPct: 100,
      tariffFrozen: false,
      selectiveDefaultActive: false,
      rolloverFailureStreak: 0,
      reprofileRiskActive: false,
    });

    assert.equal(lowGap.nextState.replacementDollarActive, false);
    assert.equal(lowGap.nextState.replacementDollarInflationPp, 0);
    assert.equal(highGap.nextState.replacementDollarActive, true);
    assert.ok(highGap.nextState.replacementDollarSharePct >= 50, 'Wide gap >25% shifts majority of pricing lists to MEP/CCL');
    assert.ok(highGap.nextState.replacementDollarInflationPp >= 1.2, 'Replacement dollar must add direct monthly CPI surcharge even at 0% official deval');
    assert.ok(highGap.inflationDeltaPp > lowGap.inflationDeltaPp + 1.0);
  });

  it('Integración completa en calculateBaseTurn para ambos roles (Presidente BCRA y Ministro de Economía)', () => {
    const bcraSnap = sanitizeSnapshot({
      ...HISTORICAL_CRISIS_CATALOG['historical-deficit-cero-2024'].initialState,
      playerRole: 'bcra-president',
    });
    const bcraTurn = calculateBaseTurn(
      bcraSnap,
      makeBasePolicy({ policyRateTna: 85, crawlingPegRatePct: 2.0 }),
      NEUTRAL_SHOCK,
      {
        trailingMonthlyInflations: [8, 9, 10, 11, 12, 12, 12, 12, 12, 12, 12, 12.8],
        unsterilizedLagQueueTrn: [0, 0],
        activeRofexContracts: [],
        activeAgreement: null,
        disableRandomBlackSwans: true,
        disableRandomCityLeaks: true,
        disableRandomLegislativeBills: true,
        disableRandomBankingStress: true,
        disableRandomCrisisRoom: true,
      }
    );
    assert.ok(bcraTurn.nextBaseSnapshot.structuralMechanics, 'BCRA turn must populate structuralMechanics');
    assert.equal(
      bcraTurn.nextBaseSnapshot.silobolsasStock,
      bcraTurn.nextBaseSnapshot.structuralMechanics?.silobolsasStock
    );
    assert.equal(
      bcraTurn.nextBaseSnapshot.inflacionReprimida,
      bcraTurn.nextBaseSnapshot.structuralMechanics?.inflacionReprimida
    );
    assert.equal(bcraTurn.nextBaseSnapshot.structuralMechanics?.replacementDollarActive, true);

    const ministerSnap = sanitizeSnapshot({
      ...HISTORICAL_CRISIS_CATALOG['historical-deficit-cero-2024'].initialState,
      playerRole: 'economy-minister',
    });
    const baseMinPolicy = createDefaultEconomyMinisterPolicy();
    const ministerTurn = calculateBaseTurn(
      ministerSnap,
      makeBasePolicy({
        ministerPolicy: {
          ...baseMinPolicy,
          economicSubsidiesPct: 120,
          smvmUpdateMode: 'recuperacion',
        },
      }),
      NEUTRAL_SHOCK,
      {
        trailingMonthlyInflations: [8, 9, 10, 11, 12, 12, 12, 12, 12, 12, 12, 12.8],
        unsterilizedLagQueueTrn: [0, 0],
        activeRofexContracts: [],
        activeAgreement: null,
        disableRandomBlackSwans: true,
        disableRandomCityLeaks: true,
        disableRandomLegislativeBills: true,
        disableRandomBankingStress: true,
        disableRandomCrisisRoom: true,
      }
    );
    assert.ok(ministerTurn.nextBaseSnapshot.structuralMechanics, 'Minister turn must populate structuralMechanics');
    assert.ok(
      (ministerTurn.nextBaseSnapshot.structuralMechanics?.informalEmploymentSharePct ?? 0) > 38.5,
      'Minister turn with SMVM above IPC must update dual labor informality'
    );
  });
});
