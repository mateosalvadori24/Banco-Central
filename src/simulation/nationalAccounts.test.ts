import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createDefaultEconomyMinisterPolicy } from '../engine/aiCounterpart';
import {
  ARGENTINA_POPULATION_MILLIONS,
  calculateBaseTurn,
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
});
