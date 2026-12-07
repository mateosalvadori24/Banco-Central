import test from 'node:test';
import assert from 'node:assert/strict';
import { createLiquidityAgreement, SCENARIOS } from '../simulation/scenarios';
import { sanitizeSnapshot } from '../engine/macroEngine';
import {
  buildInflationFanChart,
  buildMaturityHeatmap12M,
  buildNewspaperFrontPage,
  buildQuarterlyStaffReport,
  classifySparklineTrend,
  evaluateVisualAtmosphere,
  resolveManagementGrade,
} from './visualEnhancements';
import type { MandateAssessment, TurnLogEntry } from '../simulation/types';

function makeSnapshot(overrides: Partial<typeof SCENARIOS['herencia-critica']['initialState']> = {}) {
  return sanitizeSnapshot({
    ...SCENARIOS['herencia-critica'].initialState,
    ...overrides,
  });
}

test('Inflation Fan Chart produces 4 horizons, narrows on high credibility/low gap, and widens upward in crisis/emission', () => {
  const anchoredCurrent = makeSnapshot({
    month: 10,
    monthlyInflation: 2.2,
    remInflation3m: 2.0,
    credibility: 84,
    fxGap: 5.0,
    netReservesUsdM: 9200,
  });
  const anchoredProjected = makeSnapshot({
    month: 11,
    dateLabel: 'Nov 2027',
    monthlyInflation: 2.0,
    remInflation3m: 1.9,
    credibility: 85,
    fxGap: 4.5,
    netReservesUsdM: 9600,
  });

  const anchoredFan = buildInflationFanChart(anchoredCurrent, anchoredProjected, {
    treasuryAssistance: false,
    unsterilizedPesosTrn: 0,
  });

  assert.equal(anchoredFan.points.length, 4);
  assert.equal(anchoredFan.regime, 'anchored');
  assert.equal(anchoredFan.points[0].central, 2.0);
  for (const pt of anchoredFan.points) {
    assert.ok(pt.outerLower >= 0.1);
    assert.ok(pt.outerLower <= pt.innerLower);
    assert.ok(pt.innerLower <= pt.central);
    assert.ok(pt.central <= pt.innerUpper);
    assert.ok(pt.innerUpper <= pt.outerUpper);
  }

  const crisisCurrent = makeSnapshot({
    month: 10,
    monthlyInflation: 16.5,
    remInflation3m: 18.0,
    credibility: 20,
    fxGap: 92,
    netReservesUsdM: -3400,
  });
  const crisisProjected = makeSnapshot({
    month: 11,
    dateLabel: 'Nov 2027',
    monthlyInflation: 17.8,
    remInflation3m: 19.5,
    credibility: 18,
    fxGap: 96,
    netReservesUsdM: -3900,
  });

  const crisisFan = buildInflationFanChart(crisisCurrent, crisisProjected, {
    treasuryAssistance: true,
    unsterilizedPesosTrn: 2.2,
  });

  assert.equal(crisisFan.regime, 'unanchored');
  assert.ok(
    crisisFan.maxWidthPp > anchoredFan.maxWidthPp * 3,
    `Crisis fan width (${crisisFan.maxWidthPp}pp) should be much wider than anchored (${anchoredFan.maxWidthPp}pp)`
  );
  assert.ok(
    crisisFan.asymmetryRatio > 2.0,
    `Crisis fan should skew strongly upward (asymmetryRatio=${crisisFan.asymmetryRatio})`
  );
});

test('Dynamic visual atmosphere triggers Red Alert on encajes breach or inflation > 15%, Stability on < 3.5% + growing reserves', () => {
  const prevNormal = makeSnapshot({
    month: 5,
    monthlyInflation: 3.1,
    netReservesUsdM: 4000,
  });

  // 1. Stability mode: IPC < 3.5% and net reserves growing
  const stableCurrent = makeSnapshot({
    month: 6,
    monthlyInflation: 2.4,
    netReservesUsdM: 4650,
  });
  const stableAtm = evaluateVisualAtmosphere(stableCurrent, prevNormal);
  assert.equal(stableAtm.mode, 'stability');
  assert.equal(stableAtm.reservesGrowing, true);

  // 2. Neutral mode if IPC < 3.5% but net reserves fell
  const fallingReserves = makeSnapshot({
    month: 6,
    monthlyInflation: 2.4,
    netReservesUsdM: 3700,
  });
  assert.equal(evaluateVisualAtmosphere(fallingReserves, prevNormal).mode, 'neutral');

  // 3. Red Alert when encajes are breached (< -2000M) even if inflation is moderate
  const encajesBreached = makeSnapshot({
    month: 6,
    monthlyInflation: 6.5,
    netReservesUsdM: -2500,
  });
  const encajesAtm = evaluateVisualAtmosphere(encajesBreached, prevNormal);
  assert.equal(encajesAtm.mode, 'red-alert');
  assert.equal(encajesAtm.isEncajesBreached, true);
  assert.equal(encajesAtm.isHighInflationAlert, false);

  // 4. Red Alert when inflation > 15% even with positive reserves
  const highInflation = makeSnapshot({
    month: 6,
    monthlyInflation: 16.2,
    netReservesUsdM: 2500,
  });
  const highInfAtm = evaluateVisualAtmosphere(highInflation, prevNormal);
  assert.equal(highInfAtm.mode, 'red-alert');
  assert.equal(highInfAtm.isHighInflationAlert, true);
  assert.equal(highInfAtm.isEncajesBreached, false);
});

test('El Cronista Financiero front page generates dynamic headlines, quantitative lead, and D-AAA management grade', () => {
  const initialState = makeSnapshot({
    month: 1,
    dateLabel: 'Ene 2027',
    monthlyInflation: 11.4,
    netReservesUsdM: -1800,
    officialFx: 1050,
    financialFx: 1650,
    fxGap: 57.1,
    activityIndex: 92,
    credibility: 36,
  });

  // Historic Victory -> AAA
  const victoryFinal = makeSnapshot({
    month: 48,
    dateLabel: 'Dic 2030',
    monthlyInflation: 1.1,
    netReservesUsdM: 8400,
    officialFx: 1420,
    financialFx: 1445,
    fxGap: 1.8,
    activityIndex: 103.5,
    credibility: 88,
    exchangeRegime: 'free-float',
  });
  const victoryAssessment: MandateAssessment = {
    outcome: 'victory',
    title: 'Estabilidad Consolidada',
    subtitle: 'Todas las metas cumplidas',
    historicalStyle: 'Estabilizador Institucional',
    historicalDescription: 'Mandato exitoso.',
    targets: {
      inflationMet: true,
      reservesMet: true,
      activityMet: true,
    },
  };

  const victoryPage = buildNewspaperFrontPage({
    assessment: victoryAssessment,
    scenarioName: 'Herencia Crítica',
    initialState,
    finalState: victoryFinal,
    turnsPlayed: 48,
    totalScore: 920,
  });

  assert.equal(victoryPage.paperName, 'El Cronista Financiero');
  assert.equal(victoryPage.dateLabel, 'Dic 2030');
  assert.equal(victoryPage.grade, 'AAA');
  assert.equal(victoryPage.gradeTone, 'emerald');
  assert.match(victoryPage.headline, /HISTÓRICA|INFLACIÓN|RESERVAS/i);
  assert.match(victoryPage.subheadline, /Dic 2030/);
  assert.match(victoryPage.subheadline, /USD 8\.400M/);

  // Catastrophic Defeat -> D
  const defeatFinal = makeSnapshot({
    month: 14,
    dateLabel: 'Feb 2028',
    monthlyInflation: 27.4,
    netReservesUsdM: -8100,
    officialFx: 1300,
    financialFx: 3480,
    fxGap: 167.7,
    activityIndex: 81.0,
    credibility: 0,
  });
  const defeatAssessment: MandateAssessment = {
    outcome: 'gameover-hyperinflation',
    title: 'Colapso Inflacionario',
    subtitle: 'Destitución',
    historicalStyle: 'Desborde Monetario',
    historicalDescription: 'Crisis.',
    targets: {
      inflationMet: false,
      reservesMet: false,
      activityMet: false,
    },
  };

  const defeatPage = buildNewspaperFrontPage({
    assessment: defeatAssessment,
    scenarioName: 'Herencia Crítica',
    initialState,
    finalState: defeatFinal,
    turnsPlayed: 14,
    totalScore: 140,
  });

  assert.equal(defeatPage.grade, 'D');
  assert.equal(defeatPage.gradeTone, 'red');
  assert.equal(defeatPage.dateLabel, 'Feb 2028');
  assert.match(defeatPage.headline, /DESBORDE INFLACIONARIO/i);

  // Partial Mandate -> BBB / BB scale
  const partialAssessment: MandateAssessment = {
    ...victoryAssessment,
    outcome: 'term-completed-partial',
    targets: { inflationMet: false, reservesMet: true, activityMet: true },
  };
  assert.equal(resolveManagementGrade(partialAssessment, victoryFinal, 640).grade, 'BBB');
  assert.equal(resolveManagementGrade(partialAssessment, victoryFinal, 500).grade, 'BB');
  assert.equal(resolveManagementGrade(partialAssessment, victoryFinal, 360).grade, 'B');
});

test('classifySparklineTrend distinguishes emerald improving, amber mild deterioration, red sharp deterioration, and flat', () => {
  // Lower is better (Inflation falling -> emerald)
  const infDown = classifySparklineTrend([11.4, 9.8, 8.2, 6.5, 5.1, 4.0], true);
  assert.equal(infDown.trend, 'improving');
  assert.equal(infDown.strokeColor, '#10B981');
  assert.equal(infDown.pointsCount, 6);

  // Higher is better (Credibility rising -> emerald)
  const credUp = classifySparklineTrend([34, 38, 42, 47, 52, 58], false);
  assert.equal(credUp.trend, 'improving');
  assert.equal(credUp.strokeColor, '#10B981');

  // Mild deterioration (<8% relative move -> amber)
  const actMildDrop = classifySparklineTrend([100, 99.5, 99.0, 98.2, 97.5, 96.8], false);
  assert.equal(actMildDrop.trend, 'warning');
  assert.equal(actMildDrop.strokeColor, '#F59E0B');

  // Sharp deterioration (>=8% relative move -> red)
  const gapJump = classifySparklineTrend([20, 24, 29, 36, 44, 52], true);
  assert.equal(gapJump.trend, 'deteriorating');
  assert.equal(gapJump.strokeColor, '#F87171');

  // Flat or single point -> slate
  assert.equal(classifySparklineTrend([50, 50, 50.02], false).trend, 'flat');
  assert.equal(classifySparklineTrend([50], false).strokeColor, '#94A3B8');
});

test('buildMaturityHeatmap12M generates 12 monthly blocks and flags light (<15%), moderate (15-30%), and critical (>30%) walls', () => {
  const stressedSnap = makeSnapshot({
    month: 4,
    monetaryBaseTrn: 10.0,
    remuneratedLiabilitiesTrn: 16.0,
    maturityWall: {
      bucketsTrn: [4.2, 2.4, 1.8, 1.1, 0.9, 0.8], // 42% (critical), 24% (moderate), 18% (moderate), 11% (light)...
      indexedLongTermDebtTrn: 2.0,
      indexedType: 'cer',
      lastSwapMonth: 1,
    },
  });

  const heatmap = buildMaturityHeatmap12M(stressedSnap);
  assert.equal(heatmap.cells.length, 12);
  assert.equal(heatmap.cells[0].label, 'M+1');
  assert.equal(heatmap.cells[11].label, 'M+12');
  assert.equal(heatmap.cells[0].pctOfBase, 42);
  assert.equal(heatmap.cells[0].severity, 'critical');
  assert.equal(heatmap.cells[1].severity, 'moderate');
  assert.equal(heatmap.cells[2].severity, 'moderate');
  assert.equal(heatmap.cells[3].severity, 'light');
  assert.equal(heatmap.needsVoluntarySwap, true);
  assert.equal(heatmap.peakCell.monthOffset, 1);

  // Cleared curve with no critical months
  const clearSnap = makeSnapshot({
    month: 4,
    monetaryBaseTrn: 12.0,
    remuneratedLiabilitiesTrn: 8.0,
    maturityWall: {
      bucketsTrn: [1.5, 1.4, 1.3, 1.2, 1.1, 1.0],
      indexedLongTermDebtTrn: 1.0,
      indexedType: null,
      lastSwapMonth: null,
    },
  });
  const clearHeatmap = buildMaturityHeatmap12M(clearSnap);
  assert.equal(clearHeatmap.criticalCount, 0);
  assert.equal(clearHeatmap.needsVoluntarySwap, false);
});

test('buildQuarterlyStaffReport stamps APROBADO, EN OBSERVACIÓN, and WAIVER REQUERIDO accurately with Meta vs Real bars', () => {
  const startSnap = makeSnapshot({
    month: 1,
    dateLabel: 'Ene 2027',
    netReservesUsdM: 1000,
    monthlyInflation: 5.5,
    credibility: 55,
    capitalMarkets: {
      mervalUsd: 1200,
      mervalMonthlyChangePct: 0,
      countryRiskBps: 1200,
      countryRiskDeltaBps: 0,
      al30dParityUsd: 54,
      al30dMonthlyChangePct: 0,
      equities: [],
    },
  });
  const agreement = createLiquidityAgreement('imf-facility', 1, 1000, 0);

  // 1. APROBADO: reserves exceeded target, zero fiscal emission, low inflation
  const approvedSnap = makeSnapshot({
    month: 3,
    dateLabel: 'Mar 2027',
    netReservesUsdM: (agreement.targetNetReservesUsdM ?? 2500) + 350,
    monthlyInflation: 3.1,
    credibility: 72,
    capitalMarkets: {
      mervalUsd: 1380,
      mervalMonthlyChangePct: 6.2,
      countryRiskBps: 980,
      countryRiskDeltaBps: -110,
      al30dParityUsd: 63,
      al30dMonthlyChangePct: 5.0,
      equities: [],
    },
  });
  const approvedReport = buildQuarterlyStaffReport({
    current: approvedSnap,
    quarterStart: startSnap,
    quarterTurnLogs: [],
    activeAgreement: agreement,
    scheduledDisbursementUsdM: 1500,
  });
  assert.equal(approvedReport.stamp, 'APROBADO');
  assert.equal(approvedReport.reservesMetric.met, true);
  assert.equal(approvedReport.reservesMetric.progressPct, 100);
  assert.equal(approvedReport.emissionMetric.met, true);
  assert.equal(approvedReport.emissionMetric.compliancePct, 100);
  const expectedDeltaBps =
    (approvedSnap.capitalMarkets?.countryRiskBps ?? 0) -
    (startSnap.capitalMarkets?.countryRiskBps ?? 0);
  assert.equal(approvedReport.countryRiskDeltaBps, expectedDeltaBps);
  assert.ok(approvedReport.countryRiskDeltaBps < 0);
  assert.equal(approvedReport.disbursementUsdM, 1500);

  // 2. EN OBSERVACIÓN: slight reserves miss (within 900M) while maintaining zero fiscal emission
  const watchSnap = makeSnapshot({
    month: 3,
    dateLabel: 'Mar 2027',
    netReservesUsdM: (agreement.targetNetReservesUsdM ?? 2500) - 350,
    monthlyInflation: 5.8,
    credibility: 54,
  });
  const watchReport = buildQuarterlyStaffReport({
    current: watchSnap,
    quarterStart: startSnap,
    quarterTurnLogs: [],
    activeAgreement: agreement,
    scheduledDisbursementUsdM: 1500,
  });
  assert.equal(watchReport.stamp, 'EN OBSERVACIÓN');
  assert.equal(watchReport.reservesMetric.met, false);
  assert.equal(watchReport.emissionMetric.met, true);

  // 3. WAIVER REQUERIDO: reserves miss + fiscal Treasury emission
  const emissionLog: TurnLogEntry = {
    month: 2,
    dateLabel: 'Feb 2027',
    policy: { ...SCENARIOS['herencia-critica'].initialPolicy, statement: '', treasuryAssistance: true },
    shockTitle: 'Choque fiscal',
    marketReactionHeadline: 'Emisión al Tesoro',
    analystQuote: 'Presión monetaria',
    advisorTip: 'Evitar emisión',
    credibilityDelta: -5,
    inflationExpectationModifier: 0.7,
    endogenousEmissionTrn: 0.2,
    fiscalEmissionTrn: 1.9,
    rofexLossEmissionTrn: 0,
    agreementEvent: null,
    monthlyInflationResult: 9.8,
    netReservesResultUsdM: 400,
    itcrmResult: 92,
  };
  const waiverSnap = makeSnapshot({
    month: 3,
    dateLabel: 'Mar 2027',
    netReservesUsdM: 400,
    monthlyInflation: 10.2,
    credibility: 35,
  });
  const waiverReport = buildQuarterlyStaffReport({
    current: waiverSnap,
    quarterStart: startSnap,
    quarterTurnLogs: [emissionLog],
    activeAgreement: agreement,
    hadImfAuditBreach: true,
    scheduledDisbursementUsdM: 1500,
  });
  assert.equal(waiverReport.stamp, 'WAIVER REQUERIDO');
  assert.equal(waiverReport.reservesMetric.met, false);
  assert.equal(waiverReport.emissionMetric.met, false);
  assert.equal(waiverReport.emissionMetric.actualTrn, 1.9);
  assert.equal(waiverReport.disbursementUsdM, 1050);
});
