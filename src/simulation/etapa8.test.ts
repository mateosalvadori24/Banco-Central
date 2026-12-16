import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyMarketEvaluation,
  calculateBaseTurn,
  computeTnaForRealSpread,
  sanitizeSnapshot,
} from '../engine/macroEngine';
import {
  appendMonetaryLagEntry,
  applyStandingOrderToPolicy,
  backfillBoardMinutesT3,
  buildSixMonthEconomicCalendar,
  computeThematicTabAlerts,
  createBoardMinuteEntry,
  createDefaultStandingOrderConfig,
  evaluateMonetaryLagEffects,
  evaluateStandingOrderPause,
} from '../engine/etapa8Engine';
import { getScenarioConfigById } from './scenarios';
import { generateSilentTurnEvaluation } from './liveAnalysis';
import type { LiquidityAgreement, PolicyDecision } from './types';

function makeBasePolicy(): PolicyDecision {
  const s = getScenarioConfigById('herencia-critica');
  return {
    ...s.initialPolicy,
    cepoLayers: { ...s.initialPolicy.cepoLayers },
    statement: '',
  };
}

test('Etapa 8: calculateBaseTurn populates full 4-KPI causal breakdown (IPC, Reservas, Brecha, Actividad)', () => {
  const s = getScenarioConfigById('herencia-critica');
  const policy = makeBasePolicy();
  const baseCalc = calculateBaseTurn(s.initialState, policy, s.initialShock, {
    trailingMonthlyInflations: s.trailingMonthlyInflations,
    unsterilizedLagQueueTrn: [0, 0],
    activeRofexContracts: [],
    activeAgreement: null,
    disableRandomBlackSwans: true,
    disableRandomCityLeaks: true,
    disableRandomLegislativeBills: true,
    disableRandomBankingStress: true,
    disableRandomCrisisRoom: true,
  });

  const bd = baseCalc.nextBaseSnapshot.lastTurnBreakdown;
  assert.ok(bd, 'lastTurnBreakdown must exist');
  assert.ok(bd.inflationFactors.length > 0, 'inflationFactors must be populated');
  assert.ok(bd.reservesFactors.length > 0, 'reservesFactors must be populated');
  assert.equal(typeof bd.fxGapDeltaPp, 'number', 'fxGapDeltaPp must be numeric');
  assert.ok(Array.isArray(bd.fxGapFactors) && bd.fxGapFactors.length > 0, 'fxGapFactors must be populated');
  assert.equal(typeof bd.activityDeltaPts, 'number', 'activityDeltaPts must be numeric');
  assert.ok(
    Array.isArray(bd.activityFactors) && bd.activityFactors.length > 0,
    'activityFactors must be populated'
  );

  const evalRes = generateSilentTurnEvaluation(s.initialState, policy, baseCalc.nextBaseSnapshot, {
    level: 'optional',
    minChars: 0,
    badgeLabel: 'Opcional',
    primaryReason: '',
    reasons: [],
  });
  const merged = applyMarketEvaluation(baseCalc, evalRes, s.trailingMonthlyInflations);
  assert.ok(
    merged.finalSnapshot.lastTurnBreakdown?.fxGapFactors &&
      merged.finalSnapshot.lastTurnBreakdown.fxGapFactors.length > 0,
    'fxGapFactors must survive applyMarketEvaluation'
  );
});

test('Etapa 8: realistic 2-4 turn monetary lags transmit real rate to core CPI, Activity, and fiscal collection', () => {
  // Empty / 1-turn pipeline -> 0 lag (preserves Turn 1 calibration)
  const emptyLag = evaluateMonetaryLagEffects([]);
  assert.equal(emptyLag.laggedCoreCpiDeltaPp, 0);
  assert.equal(emptyLag.laggedActivityDeltaPts, 0);
  assert.equal(emptyLag.laggedFiscalRevenueDeltaTrn, 0);

  const oneTurnLag = evaluateMonetaryLagEffects([
    { month: 2, realRateDiffPct: 4.5, encajeDeltaPct: 5, activityIndex: 98 },
  ]);
  assert.equal(oneTurnLag.laggedCoreCpiDeltaPp, 0);

  // 4-turn tight real rate pipeline -> cools Core CPI & Activity 2-4 turns later; strong prior activity lifts tax revenue
  let pipeline = appendMonetaryLagEntry([], { month: 2, realRateDiffPct: 5.0, encajeDeltaPct: 4, activityIndex: 99 });
  pipeline = appendMonetaryLagEntry(pipeline, { month: 3, realRateDiffPct: 5.0, encajeDeltaPct: 2, activityIndex: 98 });
  pipeline = appendMonetaryLagEntry(pipeline, { month: 4, realRateDiffPct: 4.0, encajeDeltaPct: 0, activityIndex: 97 });
  pipeline = appendMonetaryLagEntry(pipeline, { month: 5, realRateDiffPct: 0.0, encajeDeltaPct: 0, activityIndex: 95 });

  const tightLag = evaluateMonetaryLagEffects(pipeline);
  assert.ok(tightLag.laggedCoreCpiDeltaPp < -0.4, `Expected negative lagged core CPI delta, got ${tightLag.laggedCoreCpiDeltaPp}`);
  assert.ok(tightLag.laggedActivityDeltaPts < -0.4, `Expected negative lagged activity delta, got ${tightLag.laggedActivityDeltaPts}`);
  assert.ok(tightLag.laggedFiscalRevenueDeltaTrn > 0.05, `Expected positive lagged tax collection from high prior activity, got ${tightLag.laggedFiscalRevenueDeltaTrn}`);

  // Verify end-to-end calculateBaseTurn picks up the lag factor in breakdown
  const s = getScenarioConfigById('herencia-critica');
  const withPipeline = sanitizeSnapshot({
    ...s.initialState,
    month: 5,
    monetaryLagPipeline: pipeline,
  });
  const baseCalc = calculateBaseTurn(withPipeline, makeBasePolicy(), s.initialShock, {
    trailingMonthlyInflations: s.trailingMonthlyInflations,
    unsterilizedLagQueueTrn: [0, 0],
    activeRofexContracts: [],
    activeAgreement: null,
    disableRandomBlackSwans: true,
    disableRandomCityLeaks: true,
    disableRandomLegislativeBills: true,
    disableRandomBankingStress: true,
    disableRandomCrisisRoom: true,
  });

  const infLabels = (baseCalc.nextBaseSnapshot.lastTurnBreakdown?.inflationFactors ?? []).map((f) => f.label);
  const actLabels = (baseCalc.nextBaseSnapshot.lastTurnBreakdown?.activityFactors ?? []).map((f) => f.label);
  assert.ok(
    infLabels.some((l) => l.includes('Rezago')),
    `Expected lag factor in inflationFactors, got ${JSON.stringify(infLabels)}`
  );
  assert.ok(
    actLabels.some((l) => l.includes('Rezago')),
    `Expected lag factor in activityFactors, got ${JSON.stringify(actLabels)}`
  );
  assert.equal(baseCalc.nextBaseSnapshot.monetaryLagPipeline?.length, 4);
});

test('Etapa 8: Conditional Standing Orders adjust policy conditionally and pause on breach or political shock', () => {
  const s = getScenarioConfigById('herencia-critica');
  const cfg = createDefaultStandingOrderConfig();
  const basePolicy = makeBasePolicy();

  const calmSnap = sanitizeSnapshot({ ...s.initialState, fxGap: 7.5, remInflation3m: 3.0 });
  const calmPolicy = applyStandingOrderToPolicy(basePolicy, calmSnap, cfg, computeTnaForRealSpread);
  assert.equal(calmPolicy.rateCorridorMode, 'real-rate-target');
  assert.equal(calmPolicy.targetRealSpreadPp, 2.0);
  assert.equal(calmPolicy.fxInterventionUsdM, 300, 'Should buy USD 300M when fxGap < 10%');

  const wideGapSnap = sanitizeSnapshot({ ...s.initialState, fxGap: 18.0, remInflation3m: 3.0 });
  const widePolicy = applyStandingOrderToPolicy(basePolicy, wideGapSnap, cfg, computeTnaForRealSpread);
  assert.equal(widePolicy.fxInterventionUsdM, 0, 'Should NOT buy USD when fxGap >= 10%');

  const gapBreachPause = evaluateStandingOrderPause({
    config: cfg,
    snapshot: wideGapSnap,
    nextShock: { ...s.initialShock, category: 'Externo', severity: 'neutral' },
    hasBlockingModal: false,
    mandateOutcome: 'ongoing',
    provincialScripPending: false,
    stepsCompleted: 1,
  });
  assert.equal(gapBreachPause.shouldPause, true);
  assert.equal(gapBreachPause.severity, 'critical');
  assert.ok(gapBreachPause.reason?.includes('brecha cambiaria'));

  const politicalShockPause = evaluateStandingOrderPause({
    config: cfg,
    snapshot: calmSnap,
    nextShock: { ...s.initialShock, category: 'Político', severity: 'negative', title: 'Tensión parlamentaria' },
    hasBlockingModal: false,
    mandateOutcome: 'ongoing',
    provincialScripPending: false,
    stepsCompleted: 1,
  });
  assert.equal(politicalShockPause.shouldPause, true);
  assert.ok(politicalShockPause.reason?.includes('Tensión parlamentaria'));

  const continueCheck = evaluateStandingOrderPause({
    config: cfg,
    snapshot: calmSnap,
    nextShock: { ...s.initialShock, category: 'Sector Real', severity: 'neutral' },
    hasBlockingModal: false,
    mandateOutcome: 'ongoing',
    provincialScripPending: false,
    stepsCompleted: 1,
  });
  assert.equal(continueCheck.shouldPause, false);
});

test('Etapa 8: 6-Month Economic Calendar marks Cosecha, Aguinaldo, Vencimientos, FMI, and Elecciones', () => {
  const s = getScenarioConfigById('herencia-critica');
  // Start at Month 2 (Feb) -> window covers M2..M7 (includes Cosecha Mar-Jun and Aguinaldo Jun)
  const snapFeb = sanitizeSnapshot({
    ...s.initialState,
    month: 2,
    dateLabel: 'Feb 2027',
    maturityWall: {
      bucketsTrn: [12, 4, 4, 4, 3, 3],
      indexedLongTermDebtTrn: 0,
      indexedType: null,
      lastSwapMonth: null,
    },
  });
  const imfAgreement: LiquidityAgreement = {
    id: 'imf-1',
    type: 'imf-facility',
    name: 'Acuerdo FMI',
    disbursementUsdM: 1500,
    startMonth: 1,
    targetMonth: 4,
    targetDescription: 'Meta reservas Mes 4',
    targetNetReservesUsdM: 2000,
  };

  const cal = buildSixMonthEconomicCalendar(snapFeb, imfAgreement);
  assert.equal(cal.length, 6);
  assert.ok(cal[0].events.some((e) => e.category === 'debt-maturity'), 'M2 should flag heavy maturity wall');
  assert.ok(cal[1].events.some((e) => e.category === 'harvest'), 'M3 (Mar) should flag Cosecha Gruesa');
  assert.ok(cal[2].events.some((e) => e.category === 'imf'), 'M4 should flag Revisión FMI');
  assert.ok(cal[4].events.some((e) => e.category === 'aguinaldo'), 'M6 (Jun) should flag Aguinaldo');

  // Start at Month 20 -> window covers M20..M25 (includes Legislativas at M24)
  const snapPreElec = sanitizeSnapshot({ ...s.initialState, month: 20, dateLabel: 'Ago 2028' });
  const calElec = buildSixMonthEconomicCalendar(snapPreElec, null);
  assert.ok(
    calElec.find((m) => m.month === 24)?.events.some((e) => e.category === 'election'),
    'Month 24 should display Elecciones Legislativas'
  );
});

test('Etapa 8: Thematic Tab Alerts return green/amber/red accurately for Balance, Normativa, Externas', () => {
  const s = getScenarioConfigById('herencia-critica');
  const healthy = sanitizeSnapshot({
    ...s.initialState,
    month: 2,
    grossReservesUsdM: 42000,
    netReservesUsdM: 12000,
    monetaryBaseTrn: 18,
    remuneratedLiabilitiesTrn: 8,
    fxGap: 5,
    credibility: 78,
    maturityWall: {
      bucketsTrn: [4, 4, 4, 4, 4, 4],
      indexedLongTermDebtTrn: 0,
      indexedType: null,
      lastSwapMonth: null,
    },
    crowdingOut: {
      privateCreditPctGdp: 12.5,
      highAbsorptionStreak: 0,
      monthlyCreditDeltaPct: 0.2,
      activityDragPts: 0,
      statusLabel: 'Sano',
      lastNotice: null,
    },
    institutionalCapital: {
      score: 76,
      deltaLastTurn: 2,
      boardSupportLost: false,
      statusLabel: 'Sólido',
      lastReason: null,
    },
  });

  const greenAlerts = computeThematicTabAlerts(healthy, null);
  assert.equal(greenAlerts.balance.level, 'green');
  assert.equal(greenAlerts.normativa.level, 'green');
  assert.equal(greenAlerts.external.level, 'green');

  const stressed = sanitizeSnapshot({
    ...healthy,
    netReservesUsdM: -3200,
    provincialQuasiCurrency: {
      active: true,
      issuingProvinces: ['La Rioja'],
      stockPctBase: 4.5,
      choice: 'pending',
      triggeredMonth: 5,
      lastNotice: 'Cuasi-monedas emitidas',
    },
    globalContext: {
      ...healthy.globalContext,
      activeBlackSwan: {
        id: 'historic-drought',
        title: 'Sequía Histórica',
        shortLabel: 'Sequía',
        description: 'Caída severa de cosecha gruesa.',
        startedMonth: 4,
        tone: 'negative',
        remainingTurns: 2,
        totalTurns: 4,
        effectSummary: '-40% agro',
        justTriggered: true,
      },
    },
  });

  const redAlerts = computeThematicTabAlerts(stressed, null);
  assert.equal(redAlerts.balance.level, 'red');
  assert.equal(redAlerts.normativa.level, 'red');
  assert.equal(redAlerts.external.level, 'red');
});

test('Etapa 8: Board Minutes automatically backfill observed T+3m macroeconomic outcomes', () => {
  const s = getScenarioConfigById('herencia-critica');
  const m1 = sanitizeSnapshot({
    ...s.initialState,
    month: 1,
    dateLabel: 'Ene 2027',
    monthlyInflation: 8.0,
    netReservesUsdM: 1000,
    fxGap: 30,
    activityIndex: 96,
  });
  const entry = createBoardMinuteEntry({
    prevSnapshot: m1,
    policy: makeBasePolicy(),
    effectiveTna: 70,
    hadStatement: true,
    cepoActiveCount: 2,
  });
  assert.equal(entry.t3Outcome, null);

  // At Month 3 (only +2m later) -> still pending
  const m3 = sanitizeSnapshot({ ...m1, month: 3, dateLabel: 'Mar 2027', monthlyInflation: 5.5 });
  const stillPending = backfillBoardMinutesT3([entry], m3);
  assert.equal(stillPending[0].t3Outcome, null);

  // At Month 4 (+3m later) -> automatically evaluated!
  const m4 = sanitizeSnapshot({
    ...m1,
    month: 4,
    dateLabel: 'Abr 2027',
    monthlyInflation: 4.2,
    netReservesUsdM: 2100,
    fxGap: 18,
    activityIndex: 95.5,
  });
  const evaluated = backfillBoardMinutesT3(stillPending, m4);
  assert.ok(evaluated[0].t3Outcome, 'T+3m outcome must be backfilled at month + 3');
  assert.equal(evaluated[0].t3Outcome?.evaluatedAtMonth, 4);
  assert.equal(evaluated[0].t3Outcome?.inflationDeltaPp, -3.8);
  assert.equal(evaluated[0].t3Outcome?.reservesDeltaUsdM, 1100);
  assert.equal(evaluated[0].t3Outcome?.verdict, 'efectiva');
});
