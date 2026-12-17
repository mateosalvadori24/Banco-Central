import {
  calculateEncajeRunMetrics,
  createInitialCreditRating,
  createInitialMaturityWall,
} from '../engine/macroEngine';
import { advanceMandateDateLabel, formatMandateDate } from '../simulation/scenarios';
import type {
  CreditRatingGrade,
  CreditRatingOutlook,
  LiquidityAgreement,
  MacroSnapshot,
  MandateAssessment,
  TurnLogEntry,
} from '../simulation/types';
import { formatFx, formatNumber, formatSignedDelta, formatUsdM } from './formatters';

export type FanChartRegime = 'anchored' | 'moderate' | 'unanchored';

export interface InflationFanPoint {
  horizon: 1 | 2 | 3 | 4;
  month: number;
  dateLabel: string;
  central: number;
  outerLower: number;
  outerUpper: number;
  innerLower: number;
  innerUpper: number;
  outerBand: [number, number];
  innerBand: [number, number];
}

export interface InflationFanChartResult {
  regime: FanChartRegime;
  regimeLabel: string;
  regimeDescription: string;
  asymmetryRatio: number;
  maxWidthPp: number;
  points: InflationFanPoint[];
}

export interface InflationFanOptions {
  treasuryAssistance?: boolean;
  unsterilizedPesosTrn?: number;
}

/**
 * Pure visual/statistical uncertainty cone for the IPC / Tasa 4-month Fan Chart.
 * Does NOT alter any economic simulation formulas: derives purely from Credibility,
 * FX Gap, and active crisis/emission stress signals.
 */
export function buildInflationFanChart(
  current: MacroSnapshot,
  projectedNext: MacroSnapshot,
  options: InflationFanOptions = {}
): InflationFanChartResult {
  const credibility = Math.max(0, Math.min(100, projectedNext.credibility));
  const fxGap = Math.max(0, projectedNext.fxGap);
  const encajes = calculateEncajeRunMetrics(projectedNext.netReservesUsdM);

  const credUncertainty = (100 - credibility) / 100; // 0 (100% cred) -> 1 (0% cred)
  const gapUncertainty = Math.min(1.85, fxGap / 55); // 0 -> 1 at 55% gap -> 1.85 at >=102%

  const emissionStress =
    (options.treasuryAssistance ? 0.65 : 0) +
    Math.min(0.8, Math.max(0, options.unsterilizedPesosTrn ?? 0) * 0.3);

  const crisisStress =
    (projectedNext.monthlyInflation > 15
      ? 0.65
      : projectedNext.monthlyInflation >= 10
        ? 0.25
        : 0) + (encajes.isUsingEncajes ? 0.55 : 0);

  // Base 1-month half-width driven by Credibility and FX Gap
  const baseHalfWidth = 0.18 + credUncertainty * 0.72 + gapUncertainty * 0.62;

  // Asymmetric upward skew when credibility is low, gap is wide, or emission/crisis hits
  const upwardSkew = Math.min(
    3.6,
    1.0 +
      credUncertainty * 0.45 +
      gapUncertainty * 0.55 +
      emissionStress * 0.95 +
      crisisStress * 0.85
  );
  const downwardDamp = Math.max(
    0.38,
    0.92 - emissionStress * 0.24 - crisisStress * 0.22 - gapUncertainty * 0.12
  );

  // Determine anchorage regime for clean UI readout
  const stressIndex = credUncertainty * 0.9 + gapUncertainty * 0.85 + emissionStress + crisisStress;
  let regime: FanChartRegime = 'moderate';
  let regimeLabel = 'Incertidumbre moderada';
  let regimeDescription =
    'Bandas intermedias: consolidar credibilidad y comprimir la brecha angostará el abanico.';

  if (credibility >= 65 && fxGap <= 20 && emissionStress < 0.2 && crisisStress === 0) {
    regime = 'anchored';
    regimeLabel = 'Expectativas ancladas';
    regimeDescription =
      'Alta credibilidad y brecha contenida estrechan el cono de incertidumbre inflacionaria.';
  } else if (
    stressIndex >= 1.55 ||
    credibility < 40 ||
    fxGap >= 50 ||
    emissionStress >= 0.5 ||
    crisisStress > 0
  ) {
    regime = 'unanchored';
    regimeLabel = 'Desanclaje · Sesgo alcista';
    regimeDescription =
      'Baja credibilidad, brecha elevada o emisión monetaria ensanchan el riesgo inflacionario hacia arriba.';
  }

  // Smooth central trajectory from Month +1 projected inflation toward REM + mild stress drift
  const m1Inflation = Math.max(0.1, projectedNext.monthlyInflation);
  const remAnchor = Math.max(0.1, projectedNext.remInflation3m);
  const stressDriftPerMonth =
    regime === 'unanchored'
      ? Math.min(1.4, (emissionStress + crisisStress) * 0.55)
      : regime === 'anchored'
        ? Math.max(-0.18, (remAnchor - m1Inflation) * 0.15)
        : 0;

  // Horizon growth exponents: steeper upper fan when unanchored
  const upperExp = 0.68 + Math.min(0.32, (emissionStress + crisisStress + credUncertainty * 0.5) * 0.16);
  const lowerExp = 0.62;

  const points: InflationFanPoint[] = ([1, 2, 3, 4] as const).map((horizon) => {
    const targetMonth = projectedNext.month + (horizon - 1);
    const dateLabel =
      horizon === 1
        ? `${projectedNext.dateLabel} (Proy.)`
        : `${advanceMandateDateLabel(projectedNext.dateLabel, horizon - 1, targetMonth)} (+${horizon}M)`;

    const remWeight = (horizon - 1) * 0.24;
    const rawCentral =
      horizon === 1
        ? m1Inflation
        : m1Inflation * (1 - remWeight) + remAnchor * remWeight + stressDriftPerMonth * (horizon - 1);
    const central = Number(Math.max(0.1, rawCentral).toFixed(1));

    const upperSpread = baseHalfWidth * upwardSkew * Math.pow(horizon, upperExp);
    const lowerSpread = baseHalfWidth * downwardDamp * Math.pow(horizon, lowerExp);

    const outerUpper = Number((central + upperSpread).toFixed(1));
    const outerLower = Number(Math.max(0.1, central - lowerSpread).toFixed(1));
    const innerUpper = Number((central + upperSpread * 0.46).toFixed(1));
    const innerLower = Number(Math.max(0.1, central - lowerSpread * 0.46).toFixed(1));

    return {
      horizon,
      month: targetMonth,
      dateLabel,
      central,
      outerLower,
      outerUpper,
      innerLower,
      innerUpper,
      outerBand: [outerLower, outerUpper],
      innerBand: [innerLower, innerUpper],
    };
  });

  const lastPoint = points[points.length - 1];
  const upperGap4 = Math.max(0.05, lastPoint.outerUpper - lastPoint.central);
  const lowerGap4 = Math.max(0.05, lastPoint.central - lastPoint.outerLower);
  const asymmetryRatio = Number((upperGap4 / lowerGap4).toFixed(2));
  const maxWidthPp = Number((lastPoint.outerUpper - lastPoint.outerLower).toFixed(1));

  return {
    regime,
    regimeLabel,
    regimeDescription,
    asymmetryRatio,
    maxWidthPp,
    points,
  };
}

export type VisualAtmosphereMode = 'red-alert' | 'stability' | 'neutral';

export interface VisualAtmosphereState {
  mode: VisualAtmosphereMode;
  isEncajesBreached: boolean;
  isHighInflationAlert: boolean;
  reservesGrowing: boolean;
  statusLabel: string;
  alertHeadline: string | null;
}

/**
 * Evaluates visual terminal ambiance strictly from existing snapshot metrics:
 * - Red Alert: private USD encajes breached (< -USD 2.000M) OR monthly inflation > 15%
 * - Stability: monthly inflation < 3.5% AND net reserves growing (and not in Red Alert)
 * - Neutral: standard dark terminal styling
 */
export function evaluateVisualAtmosphere(
  current: MacroSnapshot,
  previous: MacroSnapshot | null
): VisualAtmosphereState {
  const encajeMetrics = calculateEncajeRunMetrics(current.netReservesUsdM);
  const isEncajesBreached = encajeMetrics.isUsingEncajes;
  const isHighInflationAlert = current.monthlyInflation > 15;
  const reservesGrowing = previous
    ? current.netReservesUsdM > previous.netReservesUsdM
    : current.netReservesUsdM > 0;

  if (isEncajesBreached || isHighInflationAlert) {
    let alertHeadline = 'Alerta Roja · Inflación Crítica (>15% mensual)';
    if (isEncajesBreached && isHighInflationAlert) {
      alertHeadline = 'Alerta Roja · Uso de Encajes Privados e Inflación >15%';
    } else if (isEncajesBreached) {
      alertHeadline = 'Alerta Roja · Uso de Encajes Privados';
    }
    return {
      mode: 'red-alert',
      isEncajesBreached,
      isHighInflationAlert,
      reservesGrowing,
      statusLabel: 'Alerta Roja',
      alertHeadline,
    };
  }

  if (current.monthlyInflation < 3.5 && reservesGrowing) {
    return {
      mode: 'stability',
      isEncajesBreached: false,
      isHighInflationAlert: false,
      reservesGrowing: true,
      statusLabel: 'Modo Estabilidad',
      alertHeadline: null,
    };
  }

  return {
    mode: 'neutral',
    isEncajesBreached: false,
    isHighInflationAlert: false,
    reservesGrowing,
    statusLabel: 'Régimen Regular',
    alertHeadline: null,
  };
}

export type ManagementGrade = 'AAA' | 'AA' | 'A' | 'BBB' | 'BB' | 'B' | 'CCC' | 'D';

export interface NewspaperFrontPageData {
  paperName: string;
  editionLabel: string;
  dateLabel: string;
  issueNumber: string;
  sectionKicker: string;
  headline: string;
  subheadline: string;
  grade: ManagementGrade;
  gradeDescriptor: string;
  gradeTone: 'emerald' | 'amber' | 'red';
  closingMetrics: {
    inflationSummary: string;
    fxSummary: string;
    reservesSummary: string;
  };
}

export interface BuildNewspaperParams {
  assessment: MandateAssessment;
  scenarioName: string;
  initialState: MacroSnapshot;
  finalState: MacroSnapshot;
  turnsPlayed: number;
  totalScore: number;
  isSandboxPreview?: boolean;
}

export function resolveManagementGrade(
  assessment: MandateAssessment,
  finalState: MacroSnapshot,
  totalScore: number
): { grade: ManagementGrade; descriptor: string; tone: 'emerald' | 'amber' | 'red' } {
  if (assessment.outcome === 'victory') {
    if (totalScore >= 880 || (finalState.monthlyInflation <= 1.2 && finalState.netReservesUsdM >= 5000)) {
      return { grade: 'AAA', descriptor: 'Estabilización Histórica', tone: 'emerald' };
    }
    if (totalScore >= 760) {
      return { grade: 'AA', descriptor: 'Gestión Sobresaliente', tone: 'emerald' };
    }
    return { grade: 'A', descriptor: 'Estabilidad Consolidada', tone: 'emerald' };
  }

  if (assessment.outcome === 'term-completed-partial') {
    if (totalScore >= 620) {
      return { grade: 'BBB', descriptor: 'Estabilización Parcial', tone: 'amber' };
    }
    if (totalScore >= 460) {
      return { grade: 'BB', descriptor: 'Equilibrio Frágil', tone: 'amber' };
    }
    if (totalScore >= 320) {
      return { grade: 'B', descriptor: 'Desequilibrios Latentes', tone: 'red' };
    }
    return { grade: 'CCC', descriptor: 'Tensión Macro Severa', tone: 'red' };
  }

  // Defeat / Resignation / Ousting
  if (
    totalScore < 260 ||
    finalState.monthlyInflation >= 25 ||
    finalState.netReservesUsdM <= -8000 ||
    finalState.credibility <= 0
  ) {
    return { grade: 'D', descriptor: 'Colapso de Gestión', tone: 'red' };
  }
  return { grade: 'CCC', descriptor: 'Salida Anticipada en Crisis', tone: 'red' };
}

/**
 * Generates the editorial front page for "El Cronista Financiero" at end of mandate.
 */
export function buildNewspaperFrontPage({
  assessment,
  scenarioName,
  initialState,
  finalState,
  turnsPlayed,
  totalScore,
  isSandboxPreview = false,
}: BuildNewspaperParams): NewspaperFrontPageData {
  const { grade, descriptor, tone } = resolveManagementGrade(assessment, finalState, totalScore);
  const infInitial = formatNumber(initialState.monthlyInflation, 1);
  const infFinal = formatNumber(finalState.monthlyInflation, 1);
  const gapFinal = formatNumber(finalState.fxGap, 1);
  const officialFx = formatFx(finalState.officialFx);
  const financialFx = formatFx(finalState.financialFx);
  const reservesInitial = formatUsdM(initialState.netReservesUsdM);
  const reservesFinal = formatUsdM(finalState.netReservesUsdM);
  const reservesDelta = finalState.netReservesUsdM - initialState.netReservesUsdM;
  const reservesTrendVerb =
    reservesDelta > 400
      ? 'se fortalecieron hasta'
      : reservesDelta < -400
        ? 'se deterioraron hasta'
        : 'cerraron en';

  const isMinister = finalState.playerRole === 'economy-minister';
  let sectionKicker = isMinister
    ? 'BALANCE DE GESTIÓN · PALACIO DE HACIENDA'
    : 'BALANCE DE GESTIÓN · BANCO CENTRAL';
  let headline = '';

  if (isSandboxPreview) {
    sectionKicker = isMinister
      ? 'EDICIÓN ESPECIAL · LABORATORIO FISCAL'
      : 'EDICIÓN ESPECIAL · LABORATORIO MONETARIO';
    headline = `RADIOGRAFÍA DEL ENSAYO: IPC EN ${infFinal}% Y RESERVAS EN ${reservesFinal}`;
  } else if (assessment.outcome === 'victory') {
    sectionKicker = 'EDICIÓN HISTÓRICA · FIN DE MANDATO';
    if (isMinister) {
      headline = `SUPERÁVIT Y ESTABILIDAD: HACIENDA ORDENA LAS CUENTAS PÚBLICAS Y BAJA LA INFLACIÓN AL ${infFinal}%`;
    } else if (grade === 'AAA') {
      headline = `GESTIÓN HISTÓRICA: EL BCRA DOMA LA INFLACIÓN AL ${infFinal}% Y BLINDA LAS RESERVAS`;
    } else if (finalState.exchangeRegime === 'free-float') {
      headline = `UNIFICACIÓN EXITOSA: CAYÓ EL CEPO, LA INFLACIÓN BAJÓ AL ${infFinal}% Y EL PESO GANA CREDIBILIDAD`;
    } else {
      headline = `MISIÓN CUMPLIDA EN RECONQUISTA 266: ESTABILIDAD DE PRECIOS Y RESERVAS EN TERRA FIRME`;
    }
  } else if (assessment.outcome === 'term-completed-partial') {
    sectionKicker = 'FIN DE CICLO · BALANCE MIXTO';
    if (!assessment.targets.inflationMet && assessment.targets.reservesMet) {
      headline = `MANDATO COMPLETO CON INFLACIÓN PERSISTENTE: RESERVAS EN ALZA, PERO EL IPC CERRÓ EN ${infFinal}%`;
    } else if (assessment.targets.inflationMet && !assessment.targets.activityMet) {
      headline = `DESINFLACIÓN CON COSTO RECESIVO: EL IPC CEDIÓ AL ${infFinal}%, PERO LA ACTIVIDAD QUEDÓ EN ${formatNumber(finalState.activityIndex, 1)} PTS`;
    } else if (!assessment.targets.reservesMet) {
      headline = `SIN COLAPSO PERO CON BALANCE DÉBIL: SE CIERRA EL CICLO CON RESERVAS EN ${reservesFinal}`;
    } else {
      headline = `CIERRE DE MANDATO CON SABOR AGRIDULCE: SE EVITÓ LA CRISIS PERO QUEDAN METAS PENDIENTES`;
    }
  } else if (assessment.outcome === 'gameover-fiscal-collapse') {
    sectionKicker = 'EDICIÓN EXTRAORDINARIA · CRISIS EN HACIENDA';
    headline = `DÉFICIT FISCAL DESCONTROLADO: CAE EL MINISTRO DE ECONOMÍA EN EL MES ${Math.max(1, turnsPlayed)}`;
  } else if (assessment.outcome === 'gameover-social-unrest') {
    sectionKicker = 'EDICIÓN EXTRAORDINARIA · PARO GENERAL';
    headline = `ESTALLIDO SOCIAL Y PARO GENERAL: EL EJECUTIVO RELEVA AL TITULAR DE HACIENDA TRAS ${Math.max(1, turnsPlayed)} MESES`;
  } else if (assessment.outcome === 'gameover-sovereign-default') {
    sectionKicker = 'EDICIÓN EXTRAORDINARIA · DEFAULT SOBERANO';
    headline = `FALLA DE ROLLOVER Y DEFAULT DE DEUDA: COLAPSA LA GESTIÓN EN EL MES ${Math.max(1, turnsPlayed)}`;
  } else {
    sectionKicker = isMinister
      ? 'EDICIÓN EXTRAORDINARIA · RELEVO EN HACIENDA'
      : 'EDICIÓN EXTRAORDINARIA · RELEVO EN EL BCRA';
    if (isMinister) {
      headline = `SIN RESPALDO PRESIDENCIAL NI CONGRESO: RENUNCIA EL MINISTRO DE ECONOMÍA TRAS ${Math.max(1, turnsPlayed)} MESES`;
    } else if (finalState.monthlyInflation >= 25) {
      headline = `DESBORDE INFLACIONARIO: EL IPC SALTA AL ${infFinal}% Y FUERZA LA SALIDA DEL TITULAR DEL BCRA`;
    } else if (finalState.netReservesUsdM <= -8000 || finalState.sectors.banks <= 0) {
      headline = `CORRIDA Y ENCAJES AL LÍMITE: CAE LA CONDUCCIÓN DEL BANCO CENTRAL EN EL MES ${Math.max(1, turnsPlayed)}`;
    } else if (finalState.sectors.economyMinistry <= 0) {
      headline = `RUPTURA CON HACIENDA: EL EJECUTIVO DESPLAZA AL PRESIDENTE DEL BCRA TRAS ${Math.max(1, turnsPlayed)} MESES`;
    } else if (finalState.credibility <= 0) {
      headline = `CRISIS DE CONFIANZA EN LA CITY: LA CREDIBILIDAD SE DESPLOMA Y TERMINA EL MANDATO`;
    } else {
      headline = `RENUNCIA ANTICIPADA EN RECONQUISTA 266 TRAS ${Math.max(1, turnsPlayed)} MESES DE TENSIÓN CAMBIARIA`;
    }
  }

  const fxRegimePhrase =
    finalState.fxGap <= 5
      ? `con el tipo de cambio unificado en $${officialFx} (brecha del ${gapFinal}%)`
      : `con el dólar oficial en $${officialFx}, el financiero en $${financialFx} y una brecha del ${gapFinal}%`;

  const subheadline = `Al cierre de ${finalState.dateLabel}, la inflación mensual pasó del ${infInitial}% inicial al ${infFinal}% ${fxRegimePhrase}. En el frente externo, las reservas internacionales netas ${reservesTrendVerb} ${reservesFinal} (desde ${reservesInitial}), dejando la actividad en ${formatNumber(finalState.activityIndex, 1)} puntos y la credibilidad institucional en ${finalState.credibility}%.`;

  return {
    paperName: 'El Cronista Financiero',
    editionLabel: isSandboxPreview ? 'Edición Especial de Simulación' : 'Edición Cierre de Mandato',
    dateLabel: finalState.dateLabel,
    issueNumber: `N.º ${String(Math.max(1, turnsPlayed)).padStart(2, '0')} · ${scenarioName}`,
    sectionKicker,
    headline,
    subheadline,
    grade,
    gradeDescriptor: descriptor,
    gradeTone: tone,
    closingMetrics: {
      inflationSummary: `${infFinal}% (${formatSignedDelta(finalState.monthlyInflation - initialState.monthlyInflation, 1, ' pp')})`,
      fxSummary: `$${officialFx} / $${financialFx} · Brecha ${gapFinal}%`,
      reservesSummary: `${reservesFinal} (inicio ${reservesInitial})`,
    },
  };
}

/* ============================================================================
 * 1. KPI Sparkline Trend Classification (Emerald / Amber / Red / Slate)
 * ========================================================================== */

export type SparklineTrendStatus = 'improving' | 'warning' | 'deteriorating' | 'flat';

export interface SparklineTrendResult {
  trend: SparklineTrendStatus;
  strokeColor: string;
  delta: number;
  pointsCount: number;
}

/**
 * Pure visual trend classifier for top-bar 6-turn KPI sparklines:
 * - Emerald (#10B981): favorable trend
 * - Amber (#F59E0B): mild deterioration / early caution
 * - Red (#F87171): clear deterioration
 * - Slate (#94A3B8): flat / insufficient variation
 */
export function classifySparklineTrend(
  values: number[],
  lowerIsBetter = false
): SparklineTrendResult {
  const clean = values.filter((v) => Number.isFinite(v)).slice(-6);
  const pointsCount = clean.length;
  if (pointsCount < 2) {
    return {
      trend: 'flat',
      strokeColor: '#94A3B8',
      delta: 0,
      pointsCount,
    };
  }

  const first = clean[0];
  const last = clean[pointsCount - 1];
  const delta = Number((last - first).toFixed(3));

  if (Math.abs(delta) <= 0.05) {
    return {
      trend: 'flat',
      strokeColor: '#94A3B8',
      delta: 0,
      pointsCount,
    };
  }

  const isImproving = lowerIsBetter ? delta < 0 : delta > 0;
  if (isImproving) {
    return {
      trend: 'improving',
      strokeColor: '#10B981',
      delta,
      pointsCount,
    };
  }

  const baselineScale = Math.max(1, Math.abs(first));
  const relativeMove = Math.abs(delta) / baselineScale;
  const isSevere = relativeMove >= 0.08;

  return {
    trend: isSevere ? 'deteriorating' : 'warning',
    strokeColor: isSevere ? '#F87171' : '#F59E0B',
    delta,
    pointsCount,
  };
}

/* ============================================================================
 * 2. 12-Month Maturity Heatmap (% of Monetary Base)
 * ========================================================================== */

export type MaturityHeatmapSeverity = 'light' | 'moderate' | 'critical';

export interface MaturityHeatmapCell {
  monthOffset: number;
  label: string;
  dateLabel: string;
  amountTrn: number;
  pctOfBase: number;
  severity: MaturityHeatmapSeverity;
  source: 'scheduled-6m' | 'projected-tail';
}

export interface MaturityHeatmap12MResult {
  cells: MaturityHeatmapCell[];
  monetaryBaseTrn: number;
  total12MTrn: number;
  criticalCount: number;
  moderateCount: number;
  lightCount: number;
  peakCell: MaturityHeatmapCell;
  needsVoluntarySwap: boolean;
}

const TAIL_INDEXED_WEIGHTS = [0.12, 0.15, 0.18, 0.2, 0.18, 0.17] as const;
const TAIL_ROLLOVER_DECAY = [1.15, 1.05, 0.95, 0.88, 0.82, 0.78] as const;

/**
 * Pure visual projection of 12 monthly BCRA remunerated debt maturities (Mes +1 .. Mes +12)
 * measured as % of current Monetary Base:
 * - Light (< 15%): emerald green
 * - Moderate (15% - 30%): amber
 * - Critical (> 30%): pulsing crimson wall recommending Voluntary Debt Swap
 */
export function buildMaturityHeatmap12M(snapshot: MacroSnapshot): MaturityHeatmap12MResult {
  const wall =
    snapshot.maturityWall ?? createInitialMaturityWall(snapshot.remuneratedLiabilitiesTrn);
  const monetaryBaseTrn = Math.max(0.5, Number(snapshot.monetaryBaseTrn.toFixed(2)));
  const indexedLongTrn = Math.max(0, wall.indexedLongTermDebtTrn ?? 0);
  const baseTailUnit = Math.max(0.05, Math.max(0, snapshot.remuneratedLiabilitiesTrn) * 0.042);

  const cells: MaturityHeatmapCell[] = [];

  for (let offset = 1; offset <= 12; offset += 1) {
    let rawAmount = 0;
    let source: MaturityHeatmapCell['source'] = 'scheduled-6m';

    if (offset <= 6) {
      rawAmount = Math.max(0, wall.bucketsTrn[offset - 1] ?? 0);
      source = 'scheduled-6m';
    } else {
      const tailIdx = offset - 7;
      rawAmount =
        indexedLongTrn * TAIL_INDEXED_WEIGHTS[tailIdx] +
        baseTailUnit * TAIL_ROLLOVER_DECAY[tailIdx];
      source = 'projected-tail';
    }

    const amountTrn = Number(Math.max(0, rawAmount).toFixed(2));
    const pctOfBase = Number(((amountTrn / monetaryBaseTrn) * 100).toFixed(1));
    const severity: MaturityHeatmapSeverity =
      pctOfBase > 30 ? 'critical' : pctOfBase >= 15 ? 'moderate' : 'light';

    cells.push({
      monthOffset: offset,
      label: `M+${offset}`,
      dateLabel: formatMandateDate(snapshot.month + offset),
      amountTrn,
      pctOfBase,
      severity,
      source,
    });
  }

  let criticalCount = 0;
  let moderateCount = 0;
  let lightCount = 0;
  let total12MTrn = 0;
  let peakCell = cells[0];

  for (const cell of cells) {
    total12MTrn += cell.amountTrn;
    if (cell.severity === 'critical') criticalCount += 1;
    else if (cell.severity === 'moderate') moderateCount += 1;
    else lightCount += 1;
    if (cell.pctOfBase > peakCell.pctOfBase) {
      peakCell = cell;
    }
  }

  return {
    cells,
    monetaryBaseTrn,
    total12MTrn: Number(total12MTrn.toFixed(2)),
    criticalCount,
    moderateCount,
    lightCount,
    peakCell,
    needsVoluntarySwap: criticalCount > 0,
  };
}

/* ============================================================================
 * 3. Quarterly IMF / Rating Agency Technical Staff Report (Every 3 Turns)
 * ========================================================================== */

export type StaffReportStamp = 'APROBADO' | 'EN OBSERVACIÓN' | 'WAIVER REQUERIDO';

export interface QuarterlyStaffReportData {
  quarterNumber: number;
  month: number;
  dateLabel: string;
  reportCode: string;
  stamp: StaffReportStamp;
  stampSubtitle: string;
  programLabel: string;
  reservesMetric: {
    targetUsdM: number;
    actualUsdM: number;
    quarterStartUsdM: number;
    quarterlyGainUsdM: number;
    deltaVsTargetUsdM: number;
    progressPct: number;
    met: boolean;
  };
  emissionMetric: {
    targetTrn: number;
    actualTrn: number;
    emissionMonths: number;
    compliancePct: number;
    met: boolean;
  };
  countryRiskBps: number;
  countryRiskDeltaBps: number;
  disbursementUsdM: number;
  disbursementStatus: string;
  creditGrade: CreditRatingGrade;
  creditOutlook: CreditRatingOutlook;
  credibility: number;
  monthlyInflation: number;
  executiveSummary: string;
}

export interface BuildQuarterlyStaffReportParams {
  current: MacroSnapshot;
  quarterStart: MacroSnapshot;
  quarterTurnLogs: TurnLogEntry[];
  activeAgreement: LiquidityAgreement | null;
  hadImfAuditBreach?: boolean;
  scheduledDisbursementUsdM?: number;
  overrideStamp?: StaffReportStamp;
}

/**
 * Pure visual/reporting builder for the Quarterly IMF / Rating Agency Staff Report
 * triggered every 3 turns (Mes 3, 6, 9, ...). Does not mutate simulation state.
 */
export function buildQuarterlyStaffReport({
  current,
  quarterStart,
  quarterTurnLogs,
  activeAgreement,
  hadImfAuditBreach = false,
  scheduledDisbursementUsdM,
  overrideStamp,
}: BuildQuarterlyStaffReportParams): QuarterlyStaffReportData {
  const quarterNumber = Math.max(1, Math.ceil(Math.max(1, current.month) / 3));
  const reportCode = `IMF-AR/SR-Q${String(quarterNumber).padStart(2, '0')}-M${String(current.month).padStart(2, '0')}`;
  const isImfProgram = activeAgreement?.type === 'imf-facility';
  const programLabel = isImfProgram
    ? activeAgreement.name
    : activeAgreement
      ? `Revisión Artículo IV · ${activeAgreement.name}`
      : 'Revisión Trimestral Artículo IV · FMI & Calificadoras';

  // 1. Net Reserves Target vs Actual
  const startReservesUsdM = Math.round(
    (isImfProgram ? activeAgreement?.quarterStartReservesUsdM : undefined) ??
      quarterStart.netReservesUsdM
  );
  const targetReservesUsdM = Math.round(
    activeAgreement?.targetNetReservesUsdM ??
      (isImfProgram && activeAgreement?.quarterlyReserveGainTargetUsdM
        ? startReservesUsdM + activeAgreement.quarterlyReserveGainTargetUsdM
        : startReservesUsdM + 750)
  );
  const actualReservesUsdM = Math.round(current.netReservesUsdM);
  const quarterlyGainUsdM = actualReservesUsdM - startReservesUsdM;
  const deltaVsTargetUsdM = actualReservesUsdM - targetReservesUsdM;
  const reservesMet = actualReservesUsdM >= targetReservesUsdM;

  const requiredGain = Math.max(250, targetReservesUsdM - startReservesUsdM);
  const reservesProgressPct = reservesMet
    ? 100
    : Math.max(0, Math.min(96, Math.round((quarterlyGainUsdM / requiredGain) * 100)));

  // 2. Treasury Fiscal Emission Target ($0.00 B) vs Actual
  const recentQuarterLogs = quarterTurnLogs.slice(0, 3);
  const actualEmissionTrn = Number(
    recentQuarterLogs
      .reduce((acc, entry) => acc + Math.max(0, entry.fiscalEmissionTrn ?? 0), 0)
      .toFixed(2)
  );
  const emissionMonths = recentQuarterLogs.filter(
    (entry) => (entry.fiscalEmissionTrn ?? 0) > 0.01 || entry.policy.treasuryAssistance
  ).length;
  const emissionMet = actualEmissionTrn <= 0.01 && emissionMonths === 0;
  const emissionCompliancePct = emissionMet
    ? 100
    : emissionMonths >= 2
      ? Math.max(8, Math.round(42 - actualEmissionTrn * 14))
      : Math.max(25, Math.round(78 - actualEmissionTrn * 18));

  // 3. Institutional Stamp Evaluation
  const encajeMetrics = calculateEncajeRunMetrics(current.netReservesUsdM);
  let stamp: StaffReportStamp = 'EN OBSERVACIÓN';
  if (overrideStamp) {
    stamp = overrideStamp;
  } else if (
    hadImfAuditBreach ||
    encajeMetrics.isUsingEncajes ||
    (!reservesMet && !emissionMet) ||
    deltaVsTargetUsdM <= -900 ||
    emissionMonths >= 2
  ) {
    stamp = 'WAIVER REQUERIDO';
  } else if (reservesMet && emissionMet && current.monthlyInflation <= 12) {
    stamp = 'APROBADO';
  }

  const stampSubtitle =
    stamp === 'APROBADO'
      ? 'Metas cuantitativas cumplidas · Directorio recomienda aprobación sin condicionamientos'
      : stamp === 'EN OBSERVACIÓN'
        ? 'Cumplimiento parcial · Misión técnica mantiene monitoreo reforzado para el próximo trimestre'
        : 'Desvío cuantitativo relevante · Se requiere dispensa formal (Waiver) y corrección monetaria';

  // 4. Country Risk (EMBI) & Disbursement Impact
  const rating = current.creditRating ?? createInitialCreditRating(current);
  const countryRiskBps = Math.round(
    current.capitalMarkets?.countryRiskBps ?? Math.max(480, 1280 - current.credibility * 7)
  );
  const startCountryRiskBps = Math.round(
    quarterStart.capitalMarkets?.countryRiskBps ?? countryRiskBps
  );
  const countryRiskDeltaBps = countryRiskBps - startCountryRiskBps;

  const baseTrancheUsdM =
    scheduledDisbursementUsdM ??
    (isImfProgram ? activeAgreement?.quarterlyDisbursementUsdM ?? 1500 : 0);

  let disbursementUsdM = 0;
  let disbursementStatus = 'Sin programa FMI activo (monitoreo técnico)';
  if (baseTrancheUsdM > 0) {
    if (stamp === 'APROBADO') {
      disbursementUsdM = Math.round(baseTrancheUsdM);
      disbursementStatus = 'Tramo trimestral habilitado al 100%';
    } else if (stamp === 'EN OBSERVACIÓN') {
      disbursementUsdM = Math.round(baseTrancheUsdM * 0.85);
      disbursementStatus = 'Tramo liberado con revisión intermedia';
    } else {
      disbursementUsdM = Math.round(baseTrancheUsdM * 0.7);
      disbursementStatus = 'Tramo recortado al 70% sujeto a Waiver';
    }
  } else if (stamp === 'APROBADO') {
    disbursementStatus = 'Sin línea FMI · Mejora acceso a crédito privado';
  } else if (stamp === 'WAIVER REQUERIDO') {
    disbursementStatus = 'Sin línea FMI · Ventana de crédito restringida';
  }

  // 5. Concise Bloomberg/IMF Executive Summary
  const reservesPhrase = reservesMet
    ? `superó la meta de reservas netas por ${formatUsdM(deltaVsTargetUsdM)} (cierre en ${formatUsdM(actualReservesUsdM)})`
    : `cerró ${formatUsdM(Math.abs(deltaVsTargetUsdM))} por debajo de la meta de reservas netas (${formatUsdM(actualReservesUsdM)} vs. ${formatUsdM(targetReservesUsdM)})`;
  const emissionPhrase = emissionMet
    ? 'sostuvo emisión monetaria cero al Tesoro durante todo el trimestre'
    : `registró asistencia monetaria al Tesoro por $${formatNumber(actualEmissionTrn, 2)} B en ${emissionMonths} ${emissionMonths === 1 ? 'mes' : 'meses'}`;
  const riskPhrase =
    countryRiskDeltaBps <= -35
      ? `comprimió el Riesgo País en ${Math.abs(countryRiskDeltaBps)} pb hasta ${countryRiskBps.toLocaleString('es-AR')} pb`
      : countryRiskDeltaBps >= 35
        ? `presionó el Riesgo País +${countryRiskDeltaBps} pb hasta ${countryRiskBps.toLocaleString('es-AR')} pb`
        : `mantuvo el Riesgo País en torno a ${countryRiskBps.toLocaleString('es-AR')} pb`;

  const executiveSummary = `En el cierre del Trimestre ${quarterNumber} (${current.dateLabel}), el BCRA ${reservesPhrase} y ${emissionPhrase}. La dinámica macro ${riskPhrase}, dejando la calificación en ${rating.grade} (${rating.outlook}) con inflación mensual de ${formatNumber(current.monthlyInflation, 1)}%.`;

  return {
    quarterNumber,
    month: current.month,
    dateLabel: current.dateLabel,
    reportCode,
    stamp,
    stampSubtitle,
    programLabel,
    reservesMetric: {
      targetUsdM: targetReservesUsdM,
      actualUsdM: actualReservesUsdM,
      quarterStartUsdM: startReservesUsdM,
      quarterlyGainUsdM,
      deltaVsTargetUsdM,
      progressPct: reservesProgressPct,
      met: reservesMet,
    },
    emissionMetric: {
      targetTrn: 0,
      actualTrn: actualEmissionTrn,
      emissionMonths,
      compliancePct: emissionCompliancePct,
      met: emissionMet,
    },
    countryRiskBps,
    countryRiskDeltaBps,
    disbursementUsdM,
    disbursementStatus,
    creditGrade: rating.grade,
    creditOutlook: rating.outlook,
    credibility: current.credibility,
    monthlyInflation: current.monthlyInflation,
    executiveSummary,
  };
}
