import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createDefaultEconomyMinisterPolicy } from '../engine/aiCounterpart';
import {
  ARGENTINA_POPULATION_MILLIONS,
  IBIF_POTENTIAL_THRESHOLD_PCT,
  UCII_OVERHEATING_THRESHOLD_PCT,
  calculateBaseTurn,
  classifyGdpTrajectory,
  computeStatisticalCarryoverPct,
  createInitialNationalAccounts,
  evaluateNationalAccountsTurn,
  sanitizeSnapshot,
} from '../engine/macroEngine';
import { HISTORICAL_CRISIS_CATALOG, SCENARIOS } from './scenarios';
import type { EconomicShock, PolicyDecision } from './types';

const NEUTRAL_SHOCK: EconomicShock = {
  id: 'na-neutral-shock',
  title: 'Jornada sin shocks externos',
  description: 'Entorno estable para validar Cuentas Nacionales y PBI.',
  category: 'Financiero',
  severity: 'neutral',
  inflationPressure: 0,
  reservesImpactUsdM: 0,
  fxGapPressure: 0,
  activityImpact: 0,
  treasuryNeedDeltaBn: 0,
};

function makePolicy(overrides?: Partial<PolicyDecision>): PolicyDecision {
  return {
    policyRateTna: 52,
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
    statement: 'Política macroeconómica consistente para pruebas de PBI.',
    ...overrides,
  };
}

describe('Sistema Completo de PBI y Cuentas Nacionales', () => {
  it('1. Calibración inicial: baseline Argentina ~USD 610B, pbiRealIndice 100.0 en Mes 1, fórmulas exactas de Per Cápita, Deuda/PBI, Déficit/PBI y Y=C+I+G+X-M', () => {
    const snap = sanitizeSnapshot(SCENARIOS['estabilizacion-fragil'].initialState);
    const na = snap.nationalAccounts!;

    assert.equal(snap.pbiNominalUSD, 610.0);
    assert.equal(snap.pbiRealIndice, 100.0);
    assert.equal(
      snap.pbiPerCapitaUSD,
      Math.round((na.pbiNominalUSD * 1000) / ARGENTINA_POPULATION_MILLIONS)
    );
    assert.equal(
      snap.deudaPbiRatio,
      Math.round((na.publicDebtTotalUsdB / na.pbiNominalUSD) * 1000) / 10
    );
    assert.ok(typeof snap.deficitFiscalPbi === 'number' && Number.isFinite(snap.deficitFiscalPbi));
    assert.ok(na.uciiPct >= 45 && na.uciiPct <= 85);

    const demandSum =
      na.aggregateDemand.consumptionSharePct +
      na.aggregateDemand.investmentSharePct +
      na.aggregateDemand.publicSpendingSharePct +
      na.aggregateDemand.netExportsSharePct;
    assert.ok(
      Math.abs(demandSum - 100.0) <= 0.15,
      `Aggregate demand shares must sum to 100% (got ${demandSum})`
    );

    const contribSum =
      na.aggregateDemand.consumptionContributionPp +
      na.aggregateDemand.investmentContributionPp +
      na.aggregateDemand.publicSpendingContributionPp +
      na.aggregateDemand.netExportsContributionPp;
    assert.ok(
      Math.abs(contribSum - na.emaeInteranual) <= 0.05,
      `Aggregate demand contributions (${contribSum}) must reconcile with EMAE YoY (${na.emaeInteranual})`
    );
  });

  it('2. Atraso cambiario (inflación > variación TC oficial) sube el PBI en USD y comprime el ratio Deuda / PBI', () => {
    const prevSnap = sanitizeSnapshot({
      ...SCENARIOS['estabilizacion-fragil'].initialState,
      officialFx: 1000,
      monthlyInflation: 4.5,
      activityIndex: 98,
    });
    const prevNa = createInitialNationalAccounts(prevSnap);

    // Next month: domestic CPI 4.8%, official FX only crawled +1.0% (1000 -> 1010)
    const nextSnap = sanitizeSnapshot({
      ...prevSnap,
      month: 2,
      officialFx: 1010,
      monthlyInflation: 4.8,
      activityIndex: 98.4,
      itcrm: 92,
    });

    const nextNa = evaluateNationalAccountsTurn({
      prev: prevNa,
      prevSnapshot: prevSnap,
      nextSnapshot: nextSnap,
      policy: makePolicy({ crawlingPegRatePct: 1.0 }),
      isDroughtShock: false,
      isHarvestSeason: false,
    });

    assert.ok(
      nextNa.pbiNominalUSD > prevNa.pbiNominalUSD + 15,
      `FX appreciation must raise nominal USD GDP (${prevNa.pbiNominalUSD} -> ${nextNa.pbiNominalUSD})`
    );
    assert.ok(
      nextNa.deudaPbiRatio < prevNa.deudaPbiRatio - 1.5,
      `Rising USD GDP must compress Debt/GDP ratio (${prevNa.deudaPbiRatio}% -> ${nextNa.deudaPbiRatio}%)`
    );
    assert.ok(nextNa.pbiPerCapitaUSD > prevNa.pbiPerCapitaUSD);
  });

  it('3. Devaluación brusca (salto cambiario >> inflación) reduce el PBI en USD y eleva el ratio Deuda / PBI', () => {
    const prevSnap = sanitizeSnapshot({
      ...SCENARIOS['estabilizacion-fragil'].initialState,
      officialFx: 1000,
      monthlyInflation: 4.0,
      activityIndex: 97,
    });
    const prevNa = createInitialNationalAccounts(prevSnap);

    // Sharp +40% devaluation (1000 -> 1400) with 12% CPI and initial recessionary shock
    const nextSnap = sanitizeSnapshot({
      ...prevSnap,
      month: 2,
      officialFx: 1400,
      monthlyInflation: 12.0,
      activityIndex: 94.5,
      itcrm: 120,
    });

    const nextNa = evaluateNationalAccountsTurn({
      prev: prevNa,
      prevSnapshot: prevSnap,
      nextSnapshot: nextSnap,
      policy: makePolicy({ exchangeRegime: 'free-float' }),
      isDroughtShock: false,
      isHarvestSeason: false,
    });

    assert.ok(
      nextNa.pbiNominalUSD < prevNa.pbiNominalUSD - 90,
      `Sharp devaluation must sharply lower USD GDP (${prevNa.pbiNominalUSD} -> ${nextNa.pbiNominalUSD})`
    );
    assert.ok(
      nextNa.deudaPbiRatio > prevNa.deudaPbiRatio + 10,
      `Sharp devaluation must spike Debt/GDP ratio (${prevNa.deudaPbiRatio}% -> ${nextNa.deudaPbiRatio}%)`
    );
    assert.ok(nextNa.pbiPerCapitaUSD < prevNa.pbiPerCapitaUSD - 1500);
  });

  it('4. Dinámica real y sectorial: cosecha + tasas moderadas + crowding-in expanden PBI real, Agro e Industria/UCII; sequía + tasas altas enfrían', () => {
    const baseSnap = sanitizeSnapshot({
      ...HISTORICAL_CRISIS_CATALOG['historical-cepo-2016'].initialState,
      officialFx: 1000,
      activityIndex: 96,
    });
    const baseNa = createInitialNationalAccounts(baseSnap);

    const boomNext = sanitizeSnapshot({
      ...baseSnap,
      month: 2,
      officialFx: 1020,
      monthlyInflation: 3.0,
      policyRateTna: 38,
      activityIndex: 98.2,
      itcrm: 105,
      globalContext: { ...baseSnap.globalContext, commoditiesIndex: 122 },
      creditoPrivadoPBI: 12.2,
      structuralWave3: { ...baseSnap.structuralWave3!, crowdingInActive: true, constructionIndex: 103 },
    });
    const bustNext = sanitizeSnapshot({
      ...baseSnap,
      month: 2,
      officialFx: 1020,
      monthlyInflation: 3.0,
      policyRateTna: 95,
      activityIndex: 93.2,
      itcrm: 84,
      globalContext: { ...baseSnap.globalContext, commoditiesIndex: 82 },
      creditoPrivadoPBI: 9.2,
      structuralWave3: { ...baseSnap.structuralWave3!, crowdingInActive: false, constructionIndex: 88 },
    });

    const boomNa = evaluateNationalAccountsTurn({
      prev: baseNa,
      prevSnapshot: baseSnap,
      nextSnapshot: boomNext,
      policy: makePolicy({ policyRateTna: 38 }),
      isDroughtShock: false,
      isHarvestSeason: true,
    });
    const bustNa = evaluateNationalAccountsTurn({
      prev: baseNa,
      prevSnapshot: baseSnap,
      nextSnapshot: bustNext,
      policy: makePolicy({
        policyRateTna: 95,
        cepoLayers: { importQuotas: true, financialDollarIntervention: false, retailSavingsRestriction: false },
      }),
      isDroughtShock: true,
      isHarvestSeason: false,
    });

    assert.ok(boomNa.emaeMensual > 0.5, 'Boom drivers must produce positive monthly EMAE');
    assert.ok(bustNa.emaeMensual < -0.8, 'Drought + high real rates must contract monthly EMAE');
    assert.ok(boomNa.pbiRealIndice > bustNa.pbiRealIndice + 2.0);
    assert.ok(boomNa.sectoralEmae.agroPescaYoyPct > bustNa.sectoralEmae.agroPescaYoyPct + 12);
    assert.ok(boomNa.sectoralEmae.industriaConstruccionYoyPct > bustNa.sectoralEmae.industriaConstruccionYoyPct + 6);
    assert.ok(boomNa.uciiPct > bustNa.uciiPct + 2.0, 'UCII thermometer must be higher during expansion than contraction');
  });

  it('5. Integración completa en calculateBaseTurn para ambos roles (Presidente BCRA y Ministro de Economía)', () => {
    const ctx = {
      trailingMonthlyInflations: [4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4],
      unsterilizedLagQueueTrn: [0, 0],
      activeRofexContracts: [],
      activeAgreement: null,
      disableRandomBlackSwans: true,
      disableRandomCityLeaks: true,
      disableRandomLegislativeBills: true,
      disableRandomBankingStress: true,
      disableRandomCrisisRoom: true,
    };

    const bcraSnap = sanitizeSnapshot({
      ...SCENARIOS['estabilizacion-fragil'].initialState,
      playerRole: 'bcra-president',
    });
    const bcraTurn = calculateBaseTurn(bcraSnap, makePolicy(), NEUTRAL_SHOCK, ctx);
    assert.ok(typeof bcraTurn.nextBaseSnapshot.pbiNominalUSD === 'number');
    assert.ok(typeof bcraTurn.nextBaseSnapshot.pbiRealIndice === 'number');
    assert.ok(typeof bcraTurn.nextBaseSnapshot.emaeMensual === 'number');
    assert.ok(typeof bcraTurn.nextBaseSnapshot.emaeInteranual === 'number');
    assert.ok(typeof bcraTurn.nextBaseSnapshot.pbiPerCapitaUSD === 'number');
    assert.ok(typeof bcraTurn.nextBaseSnapshot.deudaPbiRatio === 'number');
    assert.ok(typeof bcraTurn.nextBaseSnapshot.deficitFiscalPbi === 'number');

    const minSnap = sanitizeSnapshot({
      ...SCENARIOS['estabilizacion-fragil'].initialState,
      playerRole: 'economy-minister',
    });
    const minTurn = calculateBaseTurn(
      minSnap,
      makePolicy({ ministerPolicy: createDefaultEconomyMinisterPolicy() }),
      NEUTRAL_SHOCK,
      ctx
    );
    assert.ok(minTurn.nextBaseSnapshot.nationalAccounts !== undefined);
    assert.equal(
      minTurn.nextBaseSnapshot.pbiNominalUSD,
      minTurn.nextBaseSnapshot.nationalAccounts!.pbiNominalUSD
    );
    assert.equal(
      minTurn.nextBaseSnapshot.deudaPbiRatio,
      minTurn.nextBaseSnapshot.nationalAccounts!.deudaPbiRatio
    );
  });

  it('6. Indicadores INDEC: Arrastre Estadístico exacto y clasificación de curva de trayectoria (en V, en Nike y en L)', () => {
    // Trailing 12m flat at 100 then ending at 104 -> avg12m < 104 -> positive carryover
    const risingSeries = [98, 98, 99, 99, 100, 100, 101, 101, 102, 102, 103, 104];
    const avg = risingSeries.reduce((a, b) => a + b, 0) / risingSeries.length;
    const expectedCarry = Math.round(((104 / avg) - 1) * 1000) / 10;
    assert.equal(computeStatisticalCarryoverPct(risingSeries, 104), expectedCarry);
    assert.ok(expectedCarry > 2.5, 'Rising year-end real GDP must produce positive statistical carryover');

    // Sharp V rebound
    const vSeries = [100, 99.5, 98, 96, 94.5, 93, 94.8, 96.5, 98.2, 99.5];
    assert.equal(classifyGdpTrajectory(vSeries).shape, 'V');

    // Gradual Nike swoosh recovery
    const nikeSeries = [100, 98.5, 96.5, 95, 94.8, 95.1, 95.4, 95.7, 96.0, 96.3];
    assert.equal(classifyGdpTrajectory(nikeSeries).shape, 'Nike');

    // Flat L-shaped stagnation after drop
    const lSeries = [100, 98, 95.5, 94, 94.1, 94.0, 94.2, 94.1, 94.3, 94.2];
    assert.equal(classifyGdpTrajectory(lSeries).shape, 'L');
  });

  it('7. Inversión IBIF > 20% PBI (vía RIGI, crédito UVA y baja de Riesgo País) expande el PBI Potencial', () => {
    const seedSnap = sanitizeSnapshot({
      ...SCENARIOS['estabilizacion-fragil'].initialState,
      playerRole: 'economy-minister',
    });
    const baseSnap = sanitizeSnapshot({
      ...seedSnap,
      capitalMarkets: { ...seedSnap.capitalMarkets!, countryRiskBps: 520 },
      creditoPrivadoPBI: 16.5,
      activityIndex: 101,
      structuralWave3: {
        ...seedSnap.structuralWave3!,
        uvaMortgageStockGdpPct: 3.2,
        crowdingInActive: true,
      },
      ministerModeState: {
        ...seedSnap.ministerModeState!,
        advanced: {
          ...seedSnap.ministerModeState!.advanced!,
          rigiProjects: [
            { id: 'vaca-muerta', status: 'active', turnsRemaining: 0, approvedMonth: 1 },
            { id: 'litio-cobre', status: 'active', turnsRemaining: 0, approvedMonth: 1 },
          ],
        },
      },
    });
    const highIbifNa = createInitialNationalAccounts(baseSnap);
    assert.ok(
      highIbifNa.aggregateDemand.investmentSharePct > IBIF_POTENTIAL_THRESHOLD_PCT,
      `High RIGI + UVA + low country risk must push IBIF above 20% PBI (got ${highIbifNa.aggregateDemand.investmentSharePct}%)`
    );
    assert.equal(highIbifNa.ibifExpandingPotential, true);

    const nextHigh = evaluateNationalAccountsTurn({
      prev: highIbifNa,
      prevSnapshot: baseSnap,
      nextSnapshot: sanitizeSnapshot({ ...baseSnap, month: 2, activityIndex: 102 }),
      policy: makePolicy({ policyRateTna: 36 }),
      isDroughtShock: false,
      isHarvestSeason: false,
    });

    const lowIbifPrev = {
      ...highIbifNa,
      aggregateDemand: { ...highIbifNa.aggregateDemand, investmentSharePct: 13.5 },
    };
    const nextLow = evaluateNationalAccountsTurn({
      prev: lowIbifPrev,
      prevSnapshot: baseSnap,
      nextSnapshot: sanitizeSnapshot({
        ...baseSnap,
        month: 2,
        capitalMarkets: { ...baseSnap.capitalMarkets!, countryRiskBps: 2100 },
        creditoPrivadoPBI: 8.5,
        activityIndex: 98,
      }),
      policy: makePolicy({ policyRateTna: 78 }),
      isDroughtShock: false,
      isHarvestSeason: false,
    });

    assert.ok(
      nextHigh.pbiPotencialIndice > nextLow.pbiPotencialIndice,
      `IBIF > 20% must expand Potential GDP (${nextHigh.pbiPotencialIndice} vs ${nextLow.pbiPotencialIndice})`
    );
    assert.ok(nextHigh.potentialGrowthMonthlyPct > 0.17);
  });

  it('8. Restricción Externa (Stop-and-Go 2,5x–3,0x) y reconciliación mensual/trimestral de Demanda Agregada (Y = C + I + G + X - M)', () => {
    const baseSnap = sanitizeSnapshot({
      ...SCENARIOS['estabilizacion-fragil'].initialState,
      activityIndex: 98,
      itcrm: 92,
    });
    const prevNa = createInitialNationalAccounts(baseSnap);
    const hotSnap = sanitizeSnapshot({
      ...baseSnap,
      month: 2,
      activityIndex: 100.5,
      itcrm: 90,
      monthlyInflation: 2.8,
      policyRateTna: 34,
    });

    const nextNa = evaluateNationalAccountsTurn({
      prev: prevNa,
      prevSnapshot: baseSnap,
      nextSnapshot: hotSnap,
      policy: makePolicy({ policyRateTna: 34 }),
      isDroughtShock: false,
      isHarvestSeason: false,
    });

    assert.ok(
      nextNa.importElasticity >= 2.5 && nextNa.importElasticity <= 3.0,
      `Import elasticity must lie in [2.5, 3.0] (got ${nextNa.importElasticity})`
    );
    assert.ok(nextNa.emaeMensual > 0.5);
    assert.ok(
      nextNa.stopAndGoImportGrowthPct >= nextNa.emaeMensual * 2.45,
      `Stop-and-Go import growth (${nextNa.stopAndGoImportGrowthPct}%) must scale ~2.5x-3.0x with GDP growth (${nextNa.emaeMensual}%)`
    );
    assert.ok(nextNa.stopAndGoMulcDemandUsdM > 80, 'Positive GDP growth must demand MULC USD reserves');

    // Verify monthly and quarterly demand contributions reconcile cleanly
    const ad = nextNa.aggregateDemand;
    const sumM =
      ad.consumptionMonthlyContribPp +
      ad.investmentMonthlyContribPp +
      ad.publicSpendingMonthlyContribPp +
      ad.netExportsMonthlyContribPp;
    const sumQ =
      ad.consumptionQuarterlyContribPp +
      ad.investmentQuarterlyContribPp +
      ad.publicSpendingQuarterlyContribPp +
      ad.netExportsQuarterlyContribPp;
    assert.ok(Math.abs(sumM - nextNa.emaeMensual) <= 0.03, `Monthly contribs (${sumM}) must equal EMAE m/m (${nextNa.emaeMensual})`);
    assert.ok(Math.abs(sumQ - nextNa.emaeTrimestral) <= 0.03, `Quarterly contribs (${sumQ}) must equal EMAE 3M (${nextNa.emaeTrimestral})`);
    assert.ok(Math.abs((ad.exportsSharePct - ad.importsSharePct) - ad.netExportsSharePct) <= 0.15);
  });

  it('9. UCII > 82% sin expansión de IBIF frena el producto real y filtra estímulo a inflación por recalentamiento (Output Gap)', () => {
    const hotBase = sanitizeSnapshot({
      ...SCENARIOS['estabilizacion-fragil'].initialState,
      activityIndex: 108,
      monthlyInflation: 3.0,
      policyRateTna: 30,
    });
    const baseNa = createInitialNationalAccounts(hotBase);
    // Force economy running right at 86% UCII with low IBIF (15.2% < 20%) and positive output gap
    const overheatedPrev = {
      ...baseNa,
      pbiRealIndice: 109.5,
      pbiPotencialIndice: 103.5,
      outputGapPct: 5.8,
      uciiPct: 86.0,
      aggregateDemand: { ...baseNa.aggregateDemand, investmentSharePct: 15.2 },
    };
    const nextSnap = sanitizeSnapshot({
      ...hotBase,
      month: 2,
      activityIndex: 111.5,
    });

    const overheatedRes = evaluateNationalAccountsTurn({
      prev: overheatedPrev,
      prevSnapshot: hotBase,
      nextSnapshot: nextSnap,
      policy: makePolicy({ policyRateTna: 30 }),
      isDroughtShock: false,
      isHarvestSeason: false,
    });

    assert.ok(overheatedRes.uciiPct > UCII_OVERHEATING_THRESHOLD_PCT);
    assert.equal(overheatedRes.overheatingActive, true);
    assert.ok(
      overheatedRes.overheatingInflationPp >= 0.35,
      `UCII > 82% without IBIF > 20% must inject overheating CPI (got +${overheatedRes.overheatingInflationPp} pp)`
    );

    // Compare against same stimulus with high IBIF (> 20%) & slack capacity -> no overheating CPI and stronger real growth
    const slackPrev = {
      ...baseNa,
      pbiRealIndice: 100.0,
      pbiPotencialIndice: 108.0,
      outputGapPct: -7.4,
      uciiPct: 62.0,
      aggregateDemand: { ...baseNa.aggregateDemand, investmentSharePct: 22.0 },
    };
    const slackRes = evaluateNationalAccountsTurn({
      prev: slackPrev,
      prevSnapshot: hotBase,
      nextSnapshot: nextSnap,
      policy: makePolicy({ policyRateTna: 30 }),
      isDroughtShock: false,
      isHarvestSeason: false,
    });

    assert.equal(slackRes.overheatingActive, false);
    assert.equal(slackRes.overheatingInflationPp, 0);
    assert.ok(
      slackRes.emaeMensual > overheatedRes.emaeMensual,
      `Overheated economy must convert less demand into real output (${overheatedRes.emaeMensual}% vs ${slackRes.emaeMensual}%)`
    );

    // Verify feedback loop raises monthlyInflation inside calculateBaseTurn
    const turnWithOverheat = calculateBaseTurn(
      sanitizeSnapshot({
        ...hotBase,
        pbiRealIndice: overheatedPrev.pbiRealIndice,
        nationalAccounts: overheatedPrev,
      }),
      makePolicy({ policyRateTna: 30 }),
      NEUTRAL_SHOCK,
      {
        trailingMonthlyInflations: [3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3],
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
    const turnWithSlack = calculateBaseTurn(
      sanitizeSnapshot({
        ...hotBase,
        pbiRealIndice: slackPrev.pbiRealIndice,
        nationalAccounts: slackPrev,
      }),
      makePolicy({ policyRateTna: 30 }),
      NEUTRAL_SHOCK,
      {
        trailingMonthlyInflations: [3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3],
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
    assert.ok(
      turnWithOverheat.nextBaseSnapshot.monthlyInflation > turnWithSlack.nextBaseSnapshot.monthlyInflation,
      'UCII overheating must feed back directly into higher monthlyInflation in calculateBaseTurn'
    );
  });

  it('10. Consumo privado artificial (emisión monetaria o tarifas pisadas) presiona IPC y drena divisas del MULC', () => {
    const seed = sanitizeSnapshot(SCENARIOS['estabilizacion-fragil'].initialState);
    const baseSnap = sanitizeSnapshot({
      ...seed,
      unionTariff: { ...seed.unionTariff!, tariffCostCoveragePct: 42 },
      activityIndex: 98,
    });
    const prevNa = createInitialNationalAccounts(baseSnap);
    const nextSnap = sanitizeSnapshot({
      ...baseSnap,
      month: 2,
      unionTariff: { ...baseSnap.unionTariff!, tariffCostCoveragePct: 40 },
      activityIndex: 99.6,
    });

    const res = evaluateNationalAccountsTurn({
      prev: prevNa,
      prevSnapshot: baseSnap,
      nextSnapshot: nextSnap,
      policy: makePolicy({ treasuryAssistance: true }),
      isDroughtShock: false,
      isHarvestSeason: false,
      monetaryEmissionTrn: 2.2,
    });

    assert.equal(res.artificialConsumptionBoom, true);
    assert.ok(res.artificialConsumptionIpcPp >= 0.35);
    assert.ok(res.artificialConsumptionImportDrainUsdM >= 100);
  });

  it('11. Sensibilidad de los 4 Motores Sectoriales del EMAE a retenciones, UVA/obra pública, turismo/salario y RIGI/tarifas de equilibrio', () => {
    const baseSnap = sanitizeSnapshot({
      ...SCENARIOS['estabilizacion-fragil'].initialState,
      playerRole: 'economy-minister',
    });
    const prevNa = createInitialNationalAccounts(baseSnap);

    const proGrowthSnap = sanitizeSnapshot({
      ...baseSnap,
      month: 2,
      unionTariff: { ...baseSnap.unionTariff!, tariffCostCoveragePct: 92 },
      structuralWave3: {
        ...baseSnap.structuralWave3!,
        uvaMortgageStockGdpPct: 3.0,
        servicesAndTourismBalanceUsdM: 120,
      },
      ministerModeState: {
        ...baseSnap.ministerModeState!,
        realWageIndex: 105,
        advanced: {
          ...baseSnap.ministerModeState!.advanced!,
          rigiProjects: [{ id: 'vaca-muerta', status: 'active', turnsRemaining: 0, approvedMonth: 1 }],
          energyInfrastructure: { status: 'active', turnsRemaining: 0, launchedMonth: 1 },
          vacaMuertaConfidencePct: 86,
        },
      },
    });
    const proGrowthMinPolicy = {
      ...createDefaultEconomyMinisterPolicy(),
      agroRetentionsPct: 8,
      publicWorksPct: 110,
      fxTaxAndTariffsPct: 14,
    };
    const highSectors = evaluateNationalAccountsTurn({
      prev: prevNa,
      prevSnapshot: baseSnap,
      nextSnapshot: proGrowthSnap,
      policy: makePolicy(),
      ministerPolicy: proGrowthMinPolicy,
      isDroughtShock: false,
      isHarvestSeason: true,
    }).sectoralEmae;

    const squeezeSnap = sanitizeSnapshot({
      ...baseSnap,
      month: 2,
      unionTariff: { ...baseSnap.unionTariff!, tariffCostCoveragePct: 38 },
      structuralWave3: {
        ...baseSnap.structuralWave3!,
        uvaMortgageStockGdpPct: 0.1,
        servicesAndTourismBalanceUsdM: -950,
      },
      ministerModeState: {
        ...baseSnap.ministerModeState!,
        realWageIndex: 84,
        advanced: {
          ...baseSnap.ministerModeState!.advanced!,
          rigiProjects: [],
          energyInfrastructure: { status: 'inactive', turnsRemaining: 0, launchedMonth: null },
          vacaMuertaConfidencePct: 35,
        },
      },
    });
    const squeezeMinPolicy = {
      ...createDefaultEconomyMinisterPolicy(),
      agroRetentionsPct: 38,
      publicWorksPct: 30,
      fxTaxAndTariffsPct: 3,
    };
    const lowSectors = evaluateNationalAccountsTurn({
      prev: prevNa,
      prevSnapshot: baseSnap,
      nextSnapshot: squeezeSnap,
      policy: makePolicy(),
      ministerPolicy: squeezeMinPolicy,
      isDroughtShock: true,
      isHarvestSeason: false,
    }).sectoralEmae;

    assert.ok(highSectors.agroPescaYoyPct > lowSectors.agroPescaYoyPct + 15);
    assert.ok(highSectors.industriaConstruccionYoyPct > lowSectors.industriaConstruccionYoyPct + 8);
    assert.ok(highSectors.comercioServiciosYoyPct > lowSectors.comercioServiciosYoyPct + 7);
    assert.ok(highSectors.energiaMineriaYoyPct > lowSectors.energiaMineriaYoyPct + 9);
  });
});

