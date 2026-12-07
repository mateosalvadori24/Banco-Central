import {
  computeAnnualInflation,
  formatMandateDate,
  SCENARIOS,
  tnaToTem,
  TOTAL_MANDATE_MONTHS,
} from '../simulation/scenarios';
import type {
  ActiveBlackSwanEvent,
  AgencyCommentary,
  AutopilotComparisonResult,
  BlackSwanEventId,
  CapitalMarketsSnapshot,
  CepoLayers,
  CityLeakChoice,
  CityLeakDenialCommitment,
  CityLeakEvent,
  CityLeakType,
  CityThermometerMetrics,
  CommunicationRequirement,
  CreditRatingAction,
  CreditRatingGrade,
  CreditRatingOutlook,
  CreditRatingState,
  DebtSwapIndexation,
  EconomicShock,
  EconomyMinisterState,
  ElectionOutcome,
  ElectoralCycleState,
  EquityLivePreview,
  EquityQuote,
  EquityTicker,
  ExchangeRegime,
  ExportDollarState,
  FactorContribution,
  GameMode,
  GlobalContextState,
  ImfAuditChoice,
  ImfAuditEvent,
  LegacyScenarioId,
  LiquidityAgreement,
  MacroSnapshot,
  ManagementStyleBadge,
  ManagementStyleId,
  MandateAchievement,
  MandateAssessment,
  MarketEvaluation,
  MaturityWallState,
  Milestone,
  MilestoneCategory,
  MilestoneSnapshotSummary,
  MinisterProfile,
  NominalAnchorRegime,
  NominalAnchorState,
  PolicyDecision,
  PresidentArchetypeId,
  PresidentArchetypeSpec,
  PressRoomQuestion,
  ProceduralScenarioMeta,
  RateCorridorMetrics,
  RofexContract,
  RofexInterventionLevel,
  SandboxShockId,
  SandboxShockPreset,
  ScenarioConfig,
  ScenarioDifficultyId,
  ScenarioId,
  ScenarioProblemFocus,
  ScenarioStartMode,
  SectorMessages,
  SectorRelations,
  SemestralRatingReport,
  SterilizationAuctionStrategy,
  StockTrendStance,
  StressTestParams,
  StressTestResult,
  TreasuryAuctionChoice,
  TreasuryAuctionEvent,
  TurnLogEntry,
  TurnOutcomeBreakdown,
  VictoryTargetsConfig,
} from '../simulation/types';
import { formatFx, formatNumber, formatSignedDelta, formatSignedIntDelta, formatUsdM } from '../utils/formatters';

export const BASE_USD_ENCAJES_USD_M = 8000;
export const ENCAJE_ALERT_THRESHOLD_USD_M = -2000;
export const CRITICAL_NET_RESERVES_LIMIT_USD_M = -8000;
export const MAX_IMF_WAIVERS = 2;
export const DEFAULT_IMF_QUARTERLY_DISBURSEMENT_USD_M = 1500;
export const DEFAULT_IMF_QUARTERLY_RESERVE_GAIN_USD_M = 800;
export const NOMINAL_ANCHOR_SWITCH_PENALTY_PTS = 12;
export const MATURITY_WALL_THRESHOLD_PCT = 40;
export const VOLUNTARY_SWAP_COOLDOWN_MONTHS = 3;
export const EXPORT_DOLLAR_DURATION_TURNS = 2;
export const EXPORT_DOLLAR_COOLDOWN_MONTHS = 6;
export const EXPORT_DOLLAR_FX_PREMIUM_MULTIPLIER = 1.22;
export const CITY_LEAK_INCONSISTENCY_PENALTY_PTS = 15;
export const CITY_LEAK_DENIAL_WINDOW_TURNS = 2;

export const NOMINAL_ANCHOR_META: Record<
  NominalAnchorRegime,
  {
    label: string;
    shortLabel: string;
    ruleSummary: string;
    bonusSummary: string;
    riskSummary: string;
  }
> = {
  'inflation-targeting': {
    label: 'Metas de Inflación',
    shortLabel: 'Metas IPC',
    ruleSummary: 'Sendero decreciente de IPC mensual evaluado por el mercado.',
    bonusSummary: '+3 pts Credibilidad cada trimestre cumplido y menor inercia.',
    riskSummary: '2 meses seguidos arriba de la meta restan -6 pts Credibilidad.',
  },
  'monetary-aggregates': {
    label: 'Agregados Monetarios',
    shortLabel: 'Emisión Cero',
    ruleSummary: 'Tope estricto a la expansión de la Base Monetaria.',
    bonusSummary: 'Ancla rápido expectativas de devaluación y atrae capitales.',
    riskSummary: 'Perforar el tope duplica el castigo sobre la brecha cambiaria.',
  },
  'fx-bands': {
    label: 'Bandas Cambiarias',
    shortLabel: 'Bandas FX',
    ruleSummary: 'Zona de libre flotación con piso y techo móvil mensual.',
    bonusSummary: 'Dentro de la banda evita intervenir y da previsibilidad exportadora.',
    riskSummary: 'Tocar el techo exige vender reservas; quedarse sin divisas dispara corrida.',
  },
};

export interface MaturityWallBucketView {
  monthOffset: number;
  label: string;
  amountTrn: number;
  sharePct: number;
  isWall: boolean;
}

export interface MaturityWallSummary {
  buckets: MaturityWallBucketView[];
  totalSixMonthTrn: number;
  hasWall: boolean;
  peakSharePct: number;
  peakMonthOffset: number;
  wallSurchargeTna: number;
  canSwap: boolean;
  monthsUntilSwap: number;
  nextSwapAvailableMonth: number;
}

export function createInitialNominalAnchorState(
  regime: NominalAnchorRegime,
  snap: Pick<MacroSnapshot, 'monthlyInflation' | 'monetaryBaseTrn' | 'officialFx'>
): NominalAnchorState {
  const safeInf = safeClamp(snap.monthlyInflation, 0.2, 40, 4.0);
  const safeBase = safeClamp(snap.monetaryBaseTrn, 2, 5000, 15);
  const safeFx = safeClamp(snap.officialFx, 0.5, 1_000_000, 950);
  return {
    regime,
    inflationTargetMonthlyPct: round1(Math.max(1.2, safeInf * 0.94)),
    inflationMissStreak: 0,
    inflationHitStreak: 0,
    monetaryBaseCapTrn: round2(safeBase * 1.035),
    bandFloorFx: roundFx(safeFx * 0.92),
    bandCeilingFx: roundFx(safeFx * 1.1),
    bandBroken: false,
    lastAnchorEvent: null,
  };
}

export function normalizeNominalAnchorState(
  raw: NominalAnchorState | undefined,
  fallbackSnap: Pick<MacroSnapshot, 'monthlyInflation' | 'monetaryBaseTrn' | 'officialFx'>
): NominalAnchorState | undefined {
  if (!raw) return undefined;
  const regime: NominalAnchorRegime =
    raw.regime === 'inflation-targeting' ||
    raw.regime === 'monetary-aggregates' ||
    raw.regime === 'fx-bands'
      ? raw.regime
      : 'inflation-targeting';
  const base = createInitialNominalAnchorState(regime, fallbackSnap);
  const floorFx = roundFx(safeClamp(raw.bandFloorFx, 0.4, 1_000_000, base.bandFloorFx));
  const ceilingFx = roundFx(
    safeClamp(raw.bandCeilingFx, floorFx * 1.05, 1_500_000, Math.max(base.bandCeilingFx, floorFx * 1.15))
  );
  return {
    regime,
    inflationTargetMonthlyPct: round1(
      safeClamp(raw.inflationTargetMonthlyPct, 1.0, 40.0, base.inflationTargetMonthlyPct)
    ),
    inflationMissStreak: Math.max(0, Math.round(safeFinite(raw.inflationMissStreak, 0))),
    inflationHitStreak: Math.max(0, Math.round(safeFinite(raw.inflationHitStreak, 0))),
    monetaryBaseCapTrn: round2(safeClamp(raw.monetaryBaseCapTrn, 2.0, 6000.0, base.monetaryBaseCapTrn)),
    bandFloorFx: floorFx,
    bandCeilingFx: ceilingFx,
    bandBroken: Boolean(raw.bandBroken),
    lastAnchorEvent: typeof raw.lastAnchorEvent === 'string' ? raw.lastAnchorEvent : null,
  };
}

export type CurrencyBoardExitMode = 'managed-float' | 'fx-bands';

/**
 * Allows the president in "Salida de Caja de Conversión (1 a 1)" to abandon the rigid 1:1 peg
 * cleanly toward either Managed Float or FX Bands, absorbing a controlled initial jump in FX & inflation
 * while restoring ITCRM competitiveness (>110 pts) to enable real activity recovery.
 */
export function exitCurrencyBoard(
  rawCurrent: MacroSnapshot,
  mode: CurrencyBoardExitMode = 'fx-bands'
): {
  updatedSnapshot: MacroSnapshot;
  notice: string;
  milestone: Milestone;
} {
  const current = sanitizeSnapshot(rawCurrent);
  if (!current.currencyBoardActive) {
    const noopNotice = 'La Caja de Conversión (1 a 1) ya fue abandonada previamente.';
    return {
      updatedSnapshot: current,
      notice: noopNotice,
      milestone: createEventMilestone('exit-convertibility-noop', 'Salida del 1 a 1', noopNotice, 'political', current),
    };
  }

  const devalMultiplier = mode === 'fx-bands' ? 1.75 : 1.65;
  const nextOfficialFx = roundFx(safeClamp(current.officialFx * devalMultiplier, 1.2, 1000, 1.75));
  const nextFxGap = mode === 'fx-bands' ? 12.0 : 8.0;
  const nextFinancialFx = roundFx(nextOfficialFx * (1 + nextFxGap / 100));
  const nextItcrm = mode === 'fx-bands' ? 116.0 : 112.0;
  const infPulse = mode === 'fx-bands' ? 5.2 : 4.6;
  const nextMonthlyInflation = round1(safeClamp(current.monthlyInflation + infPulse, 0.2, 25, 5.0));
  const nextRem3m = round1(safeClamp(current.remInflation3m + infPulse * 0.85, 0.4, 28, 4.5));
  const banksShock = mode === 'fx-bands' ? -10 : -8;
  const credShock = mode === 'fx-bands' ? -4 : -2;

  const modeLabel =
    mode === 'fx-bands' ? 'Bandas Cambiarias Móviles' : 'Flotación Administrada';
  const nextAnchor =
    mode === 'fx-bands'
      ? createInitialNominalAnchorState('fx-bands', {
          monthlyInflation: nextMonthlyInflation,
          monetaryBaseTrn: current.monetaryBaseTrn,
          officialFx: nextOfficialFx,
        })
      : current.nominalAnchor
        ? createInitialNominalAnchorState(current.nominalAnchor.regime, {
            monthlyInflation: nextMonthlyInflation,
            monetaryBaseTrn: current.monetaryBaseTrn,
            officialFx: nextOfficialFx,
          })
        : undefined;

  const notice = `FIN DE LA CAJA DE CONVERSIÓN (1 a 1): salida ordenada hacia ${modeLabel} ($1,00 → $${formatNumber(nextOfficialFx, 2)}). El ITCRM salta a ${formatNumber(nextItcrm, 1)} pts, cesa la fuga estructural y el IPC absorbe un salto inicial a ${formatNumber(nextMonthlyInflation, 1)}%.`;
  if (nextAnchor) {
    nextAnchor.lastAnchorEvent = notice;
  }

  const updatedSnapshot = sanitizeSnapshot({
    ...current,
    currencyBoardActive: false,
    officialFx: nextOfficialFx,
    financialFx: nextFinancialFx,
    fxGap: nextFxGap,
    itcrm: nextItcrm,
    monthlyInflation: nextMonthlyInflation,
    remInflation3m: nextRem3m,
    credibility: Math.max(5, current.credibility + credShock),
    sectors: {
      ...current.sectors,
      banks: Math.max(10, current.sectors.banks + banksShock),
      exporters: Math.min(100, current.sectors.exporters + 22),
      economyMinistry: Math.min(100, current.sectors.economyMinistry + 6),
    },
    nominalAnchor: nextAnchor,
    scenarioSpecialEvent: notice,
  });

  const milestone = createEventMilestone(
    `exit-convertibility-${mode}`,
    `Salida del 1 a 1 (${modeLabel})`,
    notice,
    'political',
    updatedSnapshot
  );

  return { updatedSnapshot, notice, milestone };
}

export function applyNominalAnchorSwitch(
  rawCurrent: MacroSnapshot,
  nextRegime: NominalAnchorRegime
): {
  updatedSnapshot: MacroSnapshot;
  penaltyPts: number;
  notice: string;
  milestone: Milestone;
} {
  const current = sanitizeSnapshot(rawCurrent);
  const prevRegime = current.nominalAnchor?.regime ?? 'inflation-targeting';
  if (prevRegime === nextRegime && current.nominalAnchor) {
    return {
      updatedSnapshot: current,
      penaltyPts: 0,
      notice: `Ancla nominal vigente: ${NOMINAL_ANCHOR_META[nextRegime].label}.`,
      milestone: createEventMilestone(
        `anchor-${nextRegime}`,
        `Ancla Nominal: ${NOMINAL_ANCHOR_META[nextRegime].label}`,
        NOMINAL_ANCHOR_META[nextRegime].ruleSummary,
        'political',
        current
      ),
    };
  }

  const penaltyPts = current.month > 2 ? NOMINAL_ANCHOR_SWITCH_PENALTY_PTS : 0;
  const nextAnchor = createInitialNominalAnchorState(nextRegime, current);
  const notice =
    penaltyPts > 0
      ? `Cambio de Ancla Nominal a ${NOMINAL_ANCHOR_META[nextRegime].label}: penalización inmediata de -${penaltyPts} pts de Credibilidad por inconsistencia de reglas.`
      : `Ancla Nominal configurada en ${NOMINAL_ANCHOR_META[nextRegime].label} durante la transición inicial sin penalización.`;

  nextAnchor.lastAnchorEvent = notice;

  const updatedSnapshot = sanitizeSnapshot({
    ...current,
    credibility: Math.max(0, current.credibility - penaltyPts),
    nominalAnchor: nextAnchor,
  });

  const milestone = createEventMilestone(
    `anchor-switch-${nextRegime}`,
    penaltyPts > 0
      ? `Cambio de Ancla Nominal (-${penaltyPts} Cred.)`
      : `Ancla Nominal: ${NOMINAL_ANCHOR_META[nextRegime].shortLabel}`,
    notice,
    penaltyPts > 0 ? 'critical' : 'political',
    updatedSnapshot
  );

  return { updatedSnapshot, penaltyPts, notice, milestone };
}

export function calculateRateCorridorMetrics(
  passiveTna: number,
  activeTna?: number
): RateCorridorMetrics {
  const safePassive = Math.round(safeClamp(passiveTna, 10, 200, 40));
  const defaultActive = Math.min(230, safePassive + 15);
  const safeActive = Math.round(
    safeClamp(activeTna ?? defaultActive, safePassive, 230, defaultActive)
  );
  const spreadPts = Math.max(0, safeActive - safePassive);
  const callRateTna = round1(safePassive + spreadPts * 0.42);

  if (spreadPts < 10) {
    return {
      passiveTna: safePassive,
      activeTna: safeActive,
      spreadPts,
      callRateTna,
      regime: 'narrow',
      label: 'Corredor Estrecho',
      banksDeltaPts: 3,
      endogenousRateAdjustmentPct: 2.0,
      activityVolatilityDrag: 0,
      remVolatilityPp: -0.15,
    };
  }
  if (spreadPts > 25) {
    return {
      passiveTna: safePassive,
      activeTna: safeActive,
      spreadPts,
      callRateTna,
      regime: 'wide',
      label: 'Corredor Amplio',
      banksDeltaPts: -2,
      endogenousRateAdjustmentPct: -1.5,
      activityVolatilityDrag: -0.35,
      remVolatilityPp: 0.25,
    };
  }
  return {
    passiveTna: safePassive,
    activeTna: safeActive,
    spreadPts,
    callRateTna,
    regime: 'balanced',
    label: 'Corredor Equilibrado',
    banksDeltaPts: 0,
    endogenousRateAdjustmentPct: 0,
    activityVolatilityDrag: 0,
    remVolatilityPp: 0,
  };
}

export function createInitialMaturityWall(remuneratedTrn: number): MaturityWallState {
  const stock = Math.max(1.0, safeFinite(remuneratedTrn, 15.0));
  const weights: [number, number, number, number, number, number] = [0.44, 0.24, 0.14, 0.08, 0.06, 0.04];
  return {
    bucketsTrn: weights.map((w) => round2(stock * w)) as [
      number,
      number,
      number,
      number,
      number,
      number,
    ],
    indexedLongTermDebtTrn: 0,
    indexedType: null,
    lastSwapMonth: null,
  };
}

export function normalizeMaturityWallState(
  raw: MaturityWallState | undefined,
  remuneratedTrn: number
): MaturityWallState | undefined {
  if (!raw) return undefined;
  const fallback = createInitialMaturityWall(remuneratedTrn);
  const rawBuckets = Array.isArray(raw.bucketsTrn) && raw.bucketsTrn.length === 6 ? raw.bucketsTrn : fallback.bucketsTrn;
  const bucketsTrn = rawBuckets.map((val, idx) =>
    round2(safeClamp(val, 0, 10000, fallback.bucketsTrn[idx]))
  ) as [number, number, number, number, number, number];
  const indexedType: DebtSwapIndexation | null =
    raw.indexedType === 'cer' || raw.indexedType === 'dollar-linked' ? raw.indexedType : null;
  return {
    bucketsTrn,
    indexedLongTermDebtTrn: round2(safeClamp(raw.indexedLongTermDebtTrn ?? 0, 0, 10000, 0)),
    indexedType,
    lastSwapMonth:
      typeof raw.lastSwapMonth === 'number' && Number.isFinite(raw.lastSwapMonth)
        ? Math.round(raw.lastSwapMonth)
        : null,
  };
}

export function evaluateMaturityWall(
  wall: MaturityWallState,
  currentMonth: number
): MaturityWallSummary {
  const totalSixMonthTrn = round2(
    Math.max(
      0.1,
      wall.bucketsTrn.reduce((sum, val) => sum + Math.max(0, safeFinite(val, 0)), 0)
    )
  );
  let peakSharePct = 0;
  let peakMonthOffset = 1;
  const buckets: MaturityWallBucketView[] = wall.bucketsTrn.map((amt, idx) => {
    const safeAmt = round2(Math.max(0, safeFinite(amt, 0)));
    const sharePct = round1((safeAmt / totalSixMonthTrn) * 100);
    const isWall = sharePct > MATURITY_WALL_THRESHOLD_PCT;
    if (sharePct > peakSharePct) {
      peakSharePct = sharePct;
      peakMonthOffset = idx + 1;
    }
    return {
      monthOffset: idx + 1,
      label: `Mes +${idx + 1}`,
      amountTrn: safeAmt,
      sharePct,
      isWall,
    };
  });

  const hasWall = buckets.some((b) => b.isWall);
  const nearPeakPct = Math.max(buckets[0].sharePct, buckets[1].sharePct);
  const wallSurchargeTna =
    nearPeakPct > MATURITY_WALL_THRESHOLD_PCT
      ? round1(safeClamp(4 + (nearPeakPct - MATURITY_WALL_THRESHOLD_PCT) * 0.65, 4, 18, 6))
      : 0;

  const nextSwapAvailableMonth =
    wall.lastSwapMonth === null ? currentMonth : wall.lastSwapMonth + VOLUNTARY_SWAP_COOLDOWN_MONTHS;
  const monthsUntilSwap = Math.max(0, nextSwapAvailableMonth - currentMonth);
  const canSwap = monthsUntilSwap === 0;

  return {
    buckets,
    totalSixMonthTrn,
    hasWall,
    peakSharePct,
    peakMonthOffset,
    wallSurchargeTna,
    canSwap,
    monthsUntilSwap,
    nextSwapAvailableMonth,
  };
}

export function advanceMaturityWall(
  prevWall: MaturityWallState,
  sterilizedLetrasTrn: number,
  nextRemuneratedTrn: number,
  monthlyInflation: number,
  officialDevalPct: number
): { nextWall: MaturityWallState; indexedServiceCostTrn: number } {
  const [m1, m2, m3, m4, m5, m6] = prevWall.bucketsTrn;
  // M+1 rolls over predominantly into short maturities (M+1..M+3), plus new sterilization inflows
  const rolledAndNewShort = Math.max(0, m1 * 0.88 + Math.max(0, sterilizedLetrasTrn));
  const rawNext: [number, number, number, number, number, number] = [
    m2 + rolledAndNewShort * 0.56,
    m3 + rolledAndNewShort * 0.29,
    m4 + rolledAndNewShort * 0.15,
    m5 + m1 * 0.06,
    m6 + m1 * 0.04,
    m1 * 0.02,
  ];
  const rawSum = rawNext.reduce((s, v) => s + v, 0);
  const targetShortStock = Math.max(0.5, nextRemuneratedTrn);
  const scale = rawSum > 0 ? targetShortStock / rawSum : 1;
  const scaledBuckets = rawNext.map((v) => round2(Math.max(0.05, v * scale))) as [
    number,
    number,
    number,
    number,
    number,
    number,
  ];

  // Ongoing indexed financial cost on 6-12m swapped debt (CER tracks monthly IPC; Dólar Linked tracks official FX deval)
  const indexedStock = Math.max(0, safeFinite(prevWall.indexedLongTermDebtTrn, 0));
  let indexedServiceCostTrn = 0;
  let nextIndexedStock = indexedStock;
  if (indexedStock > 0.05) {
    const ratePct =
      prevWall.indexedType === 'dollar-linked'
        ? Math.max(0.4, safeFinite(officialDevalPct, 0)) * 0.52
        : Math.max(0.4, safeFinite(monthlyInflation, 0)) * 0.48;
    indexedServiceCostTrn = round2(safeClamp(indexedStock * (ratePct / 100), 0, 120, 0));
    // Gradual 8% monthly amortization of 6-12m stock
    nextIndexedStock = round2(Math.max(0, indexedStock * 0.92));
  }

  return {
    nextWall: {
      bucketsTrn: scaledBuckets,
      indexedLongTermDebtTrn: nextIndexedStock,
      indexedType: nextIndexedStock > 0.05 ? prevWall.indexedType : null,
      lastSwapMonth: prevWall.lastSwapMonth,
    },
    indexedServiceCostTrn,
  };
}

export function executeVoluntaryDebtSwap(
  rawCurrent: MacroSnapshot,
  indexation: DebtSwapIndexation
): {
  updatedSnapshot: MacroSnapshot;
  swappedTrn: number;
  executed: boolean;
  notice: string;
  milestone: Milestone | null;
} {
  const current = sanitizeSnapshot(rawCurrent);
  const wall = current.maturityWall ?? createInitialMaturityWall(current.remuneratedLiabilitiesTrn);
  const summary = evaluateMaturityWall(wall, current.month);

  if (!summary.canSwap) {
    return {
      updatedSnapshot: current,
      swappedTrn: 0,
      executed: false,
      notice: `Canje voluntario en enfriamiento trimestral: disponible nuevamente en el Mes ${summary.nextSwapAvailableMonth}.`,
      milestone: null,
    };
  }

  const [m1, m2, m3, m4, m5, m6] = wall.bucketsTrn;
  const migratedM1 = m1 * 0.72;
  const migratedM2 = m2 * 0.55;
  const totalMigrated = round2(migratedM1 + migratedM2);

  // Move 55% of migrated short maturities into M+4..M+6 and 45% into 6-12m indexed debt
  const toLongBuckets = totalMigrated * 0.55;
  const toIndexedLongTerm = round2(totalMigrated * 0.45);

  const nextBuckets: [number, number, number, number, number, number] = [
    round2(Math.max(0.1, m1 - migratedM1)),
    round2(Math.max(0.1, m2 - migratedM2)),
    round2(m3),
    round2(m4 + toLongBuckets * 0.36),
    round2(m5 + toLongBuckets * 0.34),
    round2(m6 + toLongBuckets * 0.3),
  ];

  const nextWall: MaturityWallState = {
    bucketsTrn: nextBuckets,
    indexedLongTermDebtTrn: round2(wall.indexedLongTermDebtTrn + toIndexedLongTerm),
    indexedType: indexation,
    lastSwapMonth: current.month,
  };

  const indexLabel = indexation === 'cer' ? 'CER (ajustado por IPC)' : 'Dólar Linked (ajustado por FX oficial)';
  const notice = `Canje Voluntario ejecutado (${indexLabel}): se estiraron $${formatNumber(totalMigrated, 2)} B de vencimientos cortos hacia meses +4/+6 y títulos indexados a 6-12m (+4 Bancos, +2 Credibilidad).`;

  const updatedSnapshot = sanitizeSnapshot({
    ...current,
    credibility: Math.min(100, current.credibility + 2),
    sectors: {
      ...current.sectors,
      banks: Math.min(100, current.sectors.banks + 4),
    },
    maturityWall: nextWall,
  });

  const milestone = createEventMilestone(
    `voluntary-swap-${indexation}`,
    `Canje Voluntario (${indexation === 'cer' ? 'CER' : 'Dólar Linked'})`,
    notice,
    'positive',
    updatedSnapshot
  );

  return {
    updatedSnapshot,
    swappedTrn: totalMigrated,
    executed: true,
    notice,
    milestone,
  };
}

export const MINISTER_PROFILES: Record<
  MinisterProfile,
  {
    profileLabel: string;
    mandateSummary: string;
    candidateNames: string[];
  }
> = {
  'orthodox-fiscal': {
    profileLabel: 'Ortodoxo Fiscalista',
    mandateSummary: 'Exige emisión cero y tasa real positiva; si cumplís, reduce el déficit fiscal.',
    candidateNames: ['Dra. Valeria Santoro', 'Dr. Esteban Echeverría', 'Lic. Marcos Bellini'],
  },
  'pro-consumption': {
    profileLabel: 'Desarrollista Pro-Consumo',
    mandateSummary: 'Presiona por tasas bajas, crédito barato y actividad por encima de 95 pts.',
    candidateNames: ['Lic. Santiago Ferraro', 'Lic. Mariana Ceballos', 'Dr. Guillermo Paredes'],
  },
  'pragmatic-emergency': {
    profileLabel: 'Pragmático / Emergencia',
    mandateSummary: 'Tolera medidas duras en crisis, pero exige resultados concretos en 6 meses.',
    candidateNames: ['Dr. Horacio Mendizábal', 'Dra. Claudia Benítez', 'Lic. Rodrigo Salvatierra'],
  },
};

export function normalizeMinisterState(raw?: EconomyMinisterState): EconomyMinisterState {
  const profile: MinisterProfile =
    raw?.profile === 'orthodox-fiscal' ||
    raw?.profile === 'pro-consumption' ||
    raw?.profile === 'pragmatic-emergency'
      ? raw.profile
      : 'pragmatic-emergency';
  const meta = MINISTER_PROFILES[profile];
  return {
    name: typeof raw?.name === 'string' && raw.name.trim() ? raw.name.trim() : meta.candidateNames[0],
    profile,
    profileLabel: meta.profileLabel,
    mandateSummary: meta.mandateSummary,
    lowAlignmentStreak: Math.max(0, Math.round(safeFinite(raw?.lowAlignmentStreak ?? 0, 0))),
    monthsInOffice: Math.max(1, Math.round(safeFinite(raw?.monthsInOffice ?? 1, 1))),
    reshuffleCount: Math.max(0, Math.round(safeFinite(raw?.reshuffleCount ?? 0, 0))),
  };
}

export function selectReplacementMinister(
  current: EconomyMinisterState,
  macro: { monthlyInflation: number; activityIndex: number; fxGap: number }
): EconomyMinisterState {
  const allProfiles: MinisterProfile[] = [
    'orthodox-fiscal',
    'pro-consumption',
    'pragmatic-emergency',
  ];
  const candidates = allProfiles.filter((p) => p !== current.profile);
  // Deterministic contextual selection among the two alternative profiles
  let nextProfile: MinisterProfile;
  if (macro.monthlyInflation >= 9 || macro.fxGap >= 50) {
    nextProfile = candidates.includes('orthodox-fiscal') ? 'orthodox-fiscal' : 'pragmatic-emergency';
  } else if (macro.activityIndex < 94) {
    nextProfile = candidates.includes('pro-consumption') ? 'pro-consumption' : 'pragmatic-emergency';
  } else {
    nextProfile = candidates[current.reshuffleCount % candidates.length];
  }

  const meta = MINISTER_PROFILES[nextProfile];
  const nextReshuffleCount = current.reshuffleCount + 1;
  const namePool = meta.candidateNames.filter((n) => n !== current.name);
  const nextName = namePool[nextReshuffleCount % namePool.length] ?? meta.candidateNames[0];

  return {
    name: nextName,
    profile: nextProfile,
    profileLabel: meta.profileLabel,
    mandateSummary: meta.mandateSummary,
    lowAlignmentStreak: 0,
    monthsInOffice: 1,
    reshuffleCount: nextReshuffleCount,
  };
}

/**
 * Computes the Electoral Calendar status for any mandate month (1..48):
 * - Months 19..24: Legislative pre-electoral window (Election on Month 24)
 * - Months 43..48: Presidential pre-electoral window (Election on Month 48)
 */
export function getElectoralCycleState(month: number): ElectoralCycleState {
  const absMonth = Math.max(1, Math.round(safeFinite(month, 1)));
  const m = ((absMonth - 1) % 48) + 1;
  const cycleBase = Math.floor((absMonth - 1) / 48) * 48;
  const legMonth = cycleBase + 24;
  const presMonth = cycleBase + 48;

  if (m >= 19 && m <= 24) {
    return {
      isPreElectoral: true,
      isElectionMonth: m === 24,
      electionType: 'legislative',
      nextElectionType: 'legislative',
      nextElectionMonth: legMonth,
      monthsUntilElection: 24 - m,
      label:
        m === 24
          ? `Elecciones Legislativas (Mes ${legMonth})`
          : `Clima Preelectoral · Legislativas en ${24 - m} ${24 - m === 1 ? 'mes' : 'meses'}`,
      dollarizationPressurePct: 18,
    };
  }
  if (m >= 43 && m <= 48) {
    return {
      isPreElectoral: true,
      isElectionMonth: m === 48,
      electionType: 'presidential',
      nextElectionType: 'presidential',
      nextElectionMonth: presMonth,
      monthsUntilElection: 48 - m,
      label:
        m === 48
          ? `Elecciones Presidenciales (Mes ${presMonth})`
          : `Clima Preelectoral · Presidenciales en ${48 - m} ${48 - m === 1 ? 'mes' : 'meses'}`,
      dollarizationPressurePct: 24,
    };
  }
  const nextElectionType = m < 24 ? 'legislative' : 'presidential';
  const nextElectionMonth = m < 24 ? legMonth : presMonth;
  const monthsUntilElection = Math.max(0, nextElectionMonth - absMonth);
  return {
    isPreElectoral: false,
    isElectionMonth: false,
    electionType: null,
    nextElectionType,
    nextElectionMonth,
    monthsUntilElection,
    label:
      nextElectionType === 'legislative'
        ? `Legislativas Mes ${legMonth} (en ${monthsUntilElection} m)`
        : `Presidenciales Mes ${presMonth} (en ${monthsUntilElection} m)`,
    dollarizationPressurePct: 0,
  };
}

/**
 * Evaluates the Legislative (Month 24) or Presidential (Month 48) election result
 * from recent macroeconomic performance (Inflation + Activity + FX Stability).
 */
export function evaluateElectionOutcome(
  metrics: {
    month: number;
    dateLabel: string;
    monthlyInflation: number;
    activityIndex: number;
    fxGap: number;
    officialDevalPct: number;
  },
  electionType: 'legislative' | 'presidential'
): ElectionOutcome {
  const infScore =
    metrics.monthlyInflation <= 3.5
      ? 2
      : metrics.monthlyInflation <= 6.5
        ? 1
        : metrics.monthlyInflation >= 10
          ? -2
          : -1;
  const actScore =
    metrics.activityIndex >= 96 ? 2 : metrics.activityIndex >= 93 ? 1 : metrics.activityIndex < 90 ? -2 : -1;
  const fxScore =
    metrics.fxGap <= 25 && metrics.officialDevalPct <= 5.5
      ? 1
      : metrics.fxGap >= 60 || metrics.officialDevalPct >= 11
        ? -2
        : 0;

  const totalScore = infScore + actScore + fxScore;
  const won = totalScore >= 1;
  const raceLabel = electionType === 'legislative' ? 'Elecciones Legislativas' : 'Elecciones Presidenciales';

  if (won) {
    return {
      month: metrics.month,
      dateLabel: metrics.dateLabel,
      electionType,
      won: true,
      credibilityDelta: 10,
      ministryAlignmentDelta: 10,
      headline: `${raceLabel}: triunfo oficialista respaldado por la estabilidad macro (+10 pts credibilidad)`,
      summary: `La combinación de IPC ${formatNumber(metrics.monthlyInflation, 1)}%, actividad en ${formatNumber(metrics.activityIndex, 1)} y brecha en ${formatNumber(metrics.fxGap, 1)}% consolidó el respaldo electoral al rumbo económico (+10 pts Credibilidad, +10% sintonía política).`,
    };
  }

  return {
    month: metrics.month,
    dateLabel: metrics.dateLabel,
    electionType,
    won: false,
    credibilityDelta: -10,
    ministryAlignmentDelta: -12,
    headline: `${raceLabel}: dura derrota oficialista por desgaste económico (-10 pts credibilidad)`,
    summary: `El malestar por precios (${formatNumber(metrics.monthlyInflation, 1)}%), actividad (${formatNumber(metrics.activityIndex, 1)}) o tensión cambiaria (brecha ${formatNumber(metrics.fxGap, 1)}%) golpeó en las urnas (-10 pts Credibilidad y fuerte presión política para girar el rumbo del BCRA).`,
  };
}

/**
 * Applies the player's negotiation decision when an IMF Quarterly Technical Audit fails.
 * - 'request-waiver': Keeps agreement alive (max 2 per mandate), releases 70% of scheduled disbursement,
 *   costs -6 pts Credibility, and doubles next quarter's reserve target + requires positive real rate.
 * - 'suspend-agreement': Cancels agreement & future disbursements, restores full monetary freedom,
 *   costs -18 pts Credibility, and spikes FX gap / country risk.
 */
export function applyImfAuditDecision(
  current: MacroSnapshot,
  agreement: LiquidityAgreement,
  audit: ImfAuditEvent,
  choice: ImfAuditChoice
): {
  updatedSnapshot: MacroSnapshot;
  nextAgreement: LiquidityAgreement | null;
  summaryText: string;
  sectorUpdate: Partial<Record<keyof SectorRelations, string>>;
  waiverGranted: boolean;
} {
  const safe = sanitizeSnapshot(current);

  if (choice === 'request-waiver' && audit.waiversUsed < audit.maxWaivers) {
    const disbursement = audit.waiverDisbursementUsdM;
    const nextNetReserves = Math.round(safe.netReservesUsdM + disbursement);
    const nextWaiversUsed = audit.waiversUsed + 1;
    const hardenedReserveGain = DEFAULT_IMF_QUARTERLY_RESERVE_GAIN_USD_M * 2; // +1600M doubled target
    const nextTargetReserves = nextNetReserves + hardenedReserveGain;
    const nextAuditMonth = audit.month + 3;

    const updatedSnapshot = sanitizeSnapshot({
      ...safe,
      netReservesUsdM: nextNetReserves,
      credibility: safe.credibility - 6,
      sectors: {
        ...safe.sectors,
        economyMinistry: safe.sectors.economyMinistry + 4,
      },
    });

    const nextAgreement: LiquidityAgreement = {
      ...agreement,
      targetMonth: nextAuditMonth,
      quarterStartReservesUsdM: nextNetReserves,
      quarterlyReserveGainTargetUsdM: hardenedReserveGain,
      targetNetReservesUsdM: nextTargetReserves,
      requireZeroTreasuryEmission: true,
      treasuryEmittedThisQuarter: false,
      requirePositiveRealRate: true,
      waiversUsed: nextWaiversUsed,
      targetDescription: `Auditoría Endurecida Mes ${nextAuditMonth} (post-Waiver ${nextWaiversUsed}/${audit.maxWaivers}): acumular +USD ${hardenedReserveGain.toLocaleString('es-AR')}M netos (meta: ${formatUsdM(nextTargetReserves)}), cero emisión y tasa real positiva`,
    };

    return {
      updatedSnapshot,
      nextAgreement,
      summaryText: `Misión FMI (${audit.dateLabel}): Waiver ${nextWaiversUsed}/${audit.maxWaivers} aprobado. Ingresan +${formatUsdM(disbursement)} (70% del giro), -6 pts credibilidad y metas endurecidas (+USD 1.600M netos y tasa real positiva al Mes ${nextAuditMonth}).`,
      sectorUpdate: {
        economyMinistry:
          'El Waiver del FMI evita un quiebre inmediato de reservas, pero exige disciplina estricta en el próximo trimestre.',
      },
      waiverGranted: true,
    };
  }

  // Option B: Reject targets / Suspend IMF Agreement
  const nextFxGap = round1(safeClamp(safe.fxGap + 8.5, 1, 280, safe.fxGap));
  const updatedSnapshot = sanitizeSnapshot({
    ...safe,
    credibility: safe.credibility - 18,
    fxGap: nextFxGap,
    financialFx: round1(safe.officialFx * (1 + nextFxGap / 100)),
    remInflation3m: round1(safe.remInflation3m + 0.9),
    sectors: {
      ...safe.sectors,
      banks: safe.sectors.banks - 8,
    },
  });

  return {
    updatedSnapshot,
    nextAgreement: null,
    summaryText: `Misión FMI (${audit.dateLabel}): acuerdo suspendido por rechazo de metas. Recuperas libertad monetaria total, pero cae -18 pts la credibilidad y salta el riesgo país (brecha +8,5 pp).`,
    sectorUpdate: {
      economyMinistry:
        'La ruptura con el FMI corta los desembolsos externos y eleva la prima de riesgo soberano en los mercados.',
      banks: 'Bonos soberanos en dólares caen con fuerza tras suspenderse el programa con el FMI.',
    },
    waiverGranted: false,
  };
}

export interface EncajeRunMetrics {
  isUsingEncajes: boolean;
  /** Exponential monthly probability (%) of private USD deposit flight */
  depositFlightRiskPct: number;
  /** Direct monthly penalty to Banks (ADEBA/ABA) relation (-8 pts/month when < -2000M) */
  banksPenaltyPts: number;
  /** Financial dollar gap pressure from banking panic (pp) */
  panicFxGapPressurePp: number;
  /** Expected monthly private USD deposit encaje outflow (USD M) */
  depositOutflowUsdM: number;
  /** Additional net reserves drain caused by panic flight (USD M, <= 0) */
  panicReserveDrainUsdM: number;
  /** Distance remaining before hitting the -USD 8.000M systemic limit */
  remainingBufferUsdM: number;
}

export interface DynamicPassThroughInfo {
  /** Decimal rate (0.20 to 0.85) */
  rate: number;
  /** Integer percentage (20 to 85) */
  ratePct: number;
  regimeLabel: string;
  tone: 'low' | 'medium' | 'high';
}

export interface SterilizationAuctionMetrics {
  strategy: SterilizationAuctionStrategy;
  /** % of maturing Letras & sterilization target renewed/absorbed by the market (35..100) */
  rolloverPct: number;
  /** Extra TNA rate premium demanded by market in 'absorb-quantity' (+5..+25% TNA) */
  ratePremiumTna: number;
  /** Effective TNA paid on BCRA Letras */
  effectiveLetrasTna: number;
  /** Effective monthly rate (TEM %) paid on BCRA Letras */
  effectiveLetrasTem: number;
  /** Target Letras issuance from FX purchases (Trillions ARS) */
  targetSterilizedLetrasTrn: number;
  /** Actual Letras absorbed from FX purchases (Trillions ARS) */
  actualSterilizedLetrasTrn: number;
  /** Unrenewed maturing Letras stock released back into Monetary Base (Trillions ARS) */
  unrenewedStockLeakTrn: number;
  /** Total liquid pesos leaked to the street due to rate cap under-subscription (Trillions ARS) */
  auctionLeakedPesosTrn: number;
}

export interface BaseTurnContext {
  trailingMonthlyInflations: number[];
  /** Lagged unsterilized peso injections from the last 1-2 months (Trillions ARS) */
  unsterilizedLagQueueTrn: number[];
  /** Open 3-month ROFEX futures contracts awaiting maturity */
  activeRofexContracts: RofexContract[];
  /** Optional active international Swap / Repo / IMF agreement */
  activeAgreement: LiquidityAgreement | null;
  /** Total IMF Waivers already consumed during the mandate (max 2) */
  imfWaiversUsed?: number;
  /** True when evaluating live slider preview so new random Black Swans do not trigger mid-drag */
  isPreview?: boolean;
  /** Optional deterministic Black Swan trigger override (used in tests/demos) */
  forcedBlackSwanId?: BlackSwanEventId | null;
  /** Optional random generator override for deterministic Black Swan tests */
  blackSwanRandomFn?: () => number;
  /** Disable random Black Swan triggers (e.g., autopilot counterfactual comparison) */
  disableRandomBlackSwans?: boolean;
  /** Recent mandate snapshots (last 6+ turns) used to evaluate Dynamic Management Style badges */
  recentHistory?: MacroSnapshot[];
  /** Optional deterministic City Press Leak trigger override (used in tests/demos) */
  forcedCityLeakType?: CityLeakType | null;
  /** Optional random generator override for deterministic City Press Leak tests */
  cityLeakRandomFn?: () => number;
  /** Disable random City Press Leak triggers (e.g., autopilot counterfactual comparison) */
  disableRandomCityLeaks?: boolean;
}

export interface BaseTurnCalculation {
  nextBaseSnapshot: MacroSnapshot;
  prevMonthlyInflation: number;
  endogenousEmissionTrn: number;
  fiscalEmissionTrn: number;
  sterilizedLetrasTrn: number;
  unsterilizedPesosTrn: number;
  rofexLossEmissionTrn: number;
  maturedRofexCount: number;
  nextRofexContracts: RofexContract[];
  nextUnsterilizedLagQueueTrn: number[];
  nextActiveAgreement: LiquidityAgreement | null;
  agreementEvent: string | null;
  agreementCredibilityDelta: number;
  triggeredImfAudit: ImfAuditEvent | null;
  cabinetChangeHeadline: string | null;
  electionOutcome: ElectionOutcome | null;
  electoralCycle: ElectoralCycleState;
  sterilizationTrn: number;
  realRateDiffPct: number;
  officialDevalPct: number;
  passThroughRatePct: number;
  fxPassThroughPct: number;
  auctionMetrics: SterilizationAuctionMetrics;
  encajeMetrics: EncajeRunMetrics;
  corridorMetrics: RateCorridorMetrics | null;
  nominalAnchorEvent: string | null;
  maturityWallSurchargeTna: number;
  indexedDebtServiceTrn: number;
  currencyRunTriggered: boolean;
  unifiedFloatBonusTriggered: boolean;
  semestralRatingReport: SemestralRatingReport | null;
  updatedTrailingInflations: number[];
  exportDollarInflowUsdM: number;
  exportDollarPesosTrn: number;
  exportDollarEvent: string | null;
  leakInconsistencyPenaltyPts: number;
  leakEvent: string | null;
  prevZeroCredibilityStreak: number;
  prevZeroMinistryStreak: number;
}

export const ROFEX_SPECS: Record<
  RofexInterventionLevel,
  { label: string; notionalUsdM: number; gapReliefPp: number; remReliefPp: number }
> = {
  none: { label: 'Nulo', notionalUsdM: 0, gapReliefPp: 0, remReliefPp: 0 },
  low: { label: 'Bajo', notionalUsdM: 800, gapReliefPp: 2.5, remReliefPp: 0.25 },
  medium: { label: 'Medio', notionalUsdM: 1800, gapReliefPp: 5.5, remReliefPp: 0.55 },
  high: { label: 'Alto', notionalUsdM: 3200, gapReliefPp: 9.0, remReliefPp: 0.9 },
};

export const DEFAULT_GLOBAL_CONTEXT: GlobalContextState = {
  fedRatePct: 4.5,
  commoditiesIndex: 100,
  lastUpdatedMonth: 1,
  fedRateDelta: 0,
  commoditiesDelta: 0,
  summary: 'Contexto externo balanceado sin shocks de liquidez global.',
};

export function deriveCepoLayersFromRegime(regime: ExchangeRegime): CepoLayers {
  if (regime === 'free-float') {
    return {
      importQuotas: false,
      financialDollarIntervention: false,
      retailSavingsRestriction: false,
    };
  }
  if (regime === 'strict-controls') {
    return {
      importQuotas: true,
      financialDollarIntervention: true,
      retailSavingsRestriction: true,
    };
  }
  return {
    importQuotas: true,
    financialDollarIntervention: false,
    retailSavingsRestriction: true,
  };
}

export function countActiveCepoLayers(layers: CepoLayers): number {
  return (
    (layers.importQuotas ? 1 : 0) +
    (layers.financialDollarIntervention ? 1 : 0) +
    (layers.retailSavingsRestriction ? 1 : 0)
  );
}

export function deriveExchangeRegimeFromCepo(layers: CepoLayers): ExchangeRegime {
  const activeCount = countActiveCepoLayers(layers);
  if (activeCount === 0) return 'free-float';
  if (activeCount === 3) return 'strict-controls';
  return 'crawling-peg';
}

export function normalizeCepoLayers(
  layers: Partial<CepoLayers> | undefined,
  fallbackRegime: ExchangeRegime
): CepoLayers {
  if (
    layers &&
    typeof layers.importQuotas === 'boolean' &&
    typeof layers.financialDollarIntervention === 'boolean' &&
    typeof layers.retailSavingsRestriction === 'boolean'
  ) {
    return {
      importQuotas: layers.importQuotas,
      financialDollarIntervention: layers.financialDollarIntervention,
      retailSavingsRestriction: layers.retailSavingsRestriction,
    };
  }
  return deriveCepoLayersFromRegime(fallbackRegime);
}

export function normalizeSterilizationStrategy(
  strategy: SterilizationAuctionStrategy | undefined
): SterilizationAuctionStrategy {
  return strategy === 'absorb-quantity' ? 'absorb-quantity' : 'fix-rate';
}

export function clonePolicyBaseline(
  policy: Omit<PolicyDecision, 'statement'>
): Omit<PolicyDecision, 'statement'> {
  return {
    policyRateTna: policy.policyRateTna,
    activeRepoRateTna: policy.activeRepoRateTna,
    reserveRequirementPct: policy.reserveRequirementPct,
    exchangeRegime: deriveExchangeRegimeFromCepo(policy.cepoLayers),
    cepoLayers: { ...policy.cepoLayers },
    crawlingPegRatePct: policy.crawlingPegRatePct,
    fxInterventionUsdM: policy.fxInterventionUsdM,
    sterilizationPct: policy.sterilizationPct,
    sterilizationStrategy: normalizeSterilizationStrategy(policy.sterilizationStrategy),
    rofexIntervention: policy.rofexIntervention,
    treasuryAssistance: policy.treasuryAssistance,
  };
}

export function areControlsModified(
  current: PolicyDecision,
  baseline: Omit<PolicyDecision, 'statement'>
): boolean {
  return (
    current.policyRateTna !== baseline.policyRateTna ||
    (current.activeRepoRateTna ?? Math.min(230, current.policyRateTna + 15)) !==
      (baseline.activeRepoRateTna ?? Math.min(230, baseline.policyRateTna + 15)) ||
    current.reserveRequirementPct !== baseline.reserveRequirementPct ||
    current.crawlingPegRatePct !== baseline.crawlingPegRatePct ||
    current.fxInterventionUsdM !== baseline.fxInterventionUsdM ||
    current.sterilizationPct !== baseline.sterilizationPct ||
    normalizeSterilizationStrategy(current.sterilizationStrategy) !==
      normalizeSterilizationStrategy(baseline.sterilizationStrategy) ||
    current.rofexIntervention !== baseline.rofexIntervention ||
    current.treasuryAssistance !== baseline.treasuryAssistance ||
    current.cepoLayers.importQuotas !== baseline.cepoLayers.importQuotas ||
    current.cepoLayers.financialDollarIntervention !==
      baseline.cepoLayers.financialDollarIntervention ||
    current.cepoLayers.retailSavingsRestriction !== baseline.cepoLayers.retailSavingsRestriction
  );
}

/**
 * Computes systemic risk metrics when Net Reserves fall below -USD 2.000M (using private USD deposit encajes).
 */
export function calculateEncajeRunMetrics(netReservesUsdM: number): EncajeRunMetrics {
  const safeNet = safeFinite(netReservesUsdM, 0);
  const remainingBufferUsdM = Math.max(0, Math.round(safeNet - CRITICAL_NET_RESERVES_LIMIT_USD_M));

  if (safeNet >= ENCAJE_ALERT_THRESHOLD_USD_M) {
    return {
      isUsingEncajes: false,
      depositFlightRiskPct: 0,
      banksPenaltyPts: 0,
      panicFxGapPressurePp: 0,
      depositOutflowUsdM: 0,
      panicReserveDrainUsdM: 0,
      remainingBufferUsdM,
    };
  }

  // Depth from -2000M down to -8000M (0..1+)
  const depthRatio = safeClamp(
    (ENCAJE_ALERT_THRESHOLD_USD_M - safeNet) /
      (ENCAJE_ALERT_THRESHOLD_USD_M - CRITICAL_NET_RESERVES_LIMIT_USD_M),
    0.02,
    1.25,
    0.1
  );
  // Exponential probability curve: ~11% near -2000M, ~30% at -4000M, ~58% at -6000M, 95% at -8000M
  const expNumerator = Math.exp(2.0 * depthRatio) - 1;
  const expDenominator = Math.exp(2.0) - 1;
  const depositFlightRiskPct = round1(
    safeClamp(10 + 85 * (expNumerator / expDenominator), 10, 95, 15),
    15
  );
  const panicFxGapPressurePp = round1(safeClamp(3.5 + depthRatio * 10.5, 3.5, 16, 4.0), 4.0);
  const depositOutflowUsdM = Math.round(safeClamp(140 + Math.pow(depthRatio, 1.8) * 900, 140, 1300, 200));
  const panicReserveDrainUsdM = -Math.round(safeClamp((depositFlightRiskPct / 100) * 580, 50, 620, 120));

  return {
    isUsingEncajes: true,
    depositFlightRiskPct,
    banksPenaltyPts: -8,
    panicFxGapPressurePp,
    depositOutflowUsdM,
    panicReserveDrainUsdM,
    remainingBufferUsdM,
  };
}

/**
 * Dynamic FX Pass-Through formula based on pre-devaluation FX gap and exchange regime:
 * - High Gap (>60%): low pass-through (~20% to 30%) because prices already discount the parallel dollar.
 * - Low Gap (<15%) or Unified Free Float: high immediate pass-through (~65% to 85%).
 * - Intermediate Gap (15%..60%): smooth linear transition between 65% and 30%.
 */
export function calculateDynamicPassThroughRate(
  prevFxGapPct: number,
  isUnifiedFloat: boolean
): DynamicPassThroughInfo {
  const gap = safeClamp(prevFxGapPct, 0, 300, 20);
  let rate: number;
  let regimeLabel: string;
  let tone: 'low' | 'medium' | 'high';

  if (isUnifiedFloat) {
    rate = round2(safeClamp(0.84 - gap * 0.008, 0.68, 0.85, 0.80), 0.80);
    regimeLabel = 'Flotación unificada · traslado alto';
    tone = 'high';
  } else if (gap > 60) {
    rate = round2(safeClamp(0.30 - ((gap - 60) / 50) * 0.10, 0.20, 0.30, 0.25), 0.25);
    regimeLabel = 'Brecha alta (>60%) · traslado amortiguado';
    tone = 'low';
  } else if (gap < 15) {
    rate = round2(safeClamp(0.80 - (gap / 15) * 0.15, 0.65, 0.80, 0.72), 0.72);
    regimeLabel = 'Brecha baja (<15%) · traslado elevado';
    tone = 'high';
  } else {
    rate = round2(safeClamp(0.65 - ((gap - 15) / 45) * 0.35, 0.30, 0.65, 0.48), 0.48);
    regimeLabel = 'Brecha intermedia · traslado moderado';
    tone = 'medium';
  }

  return {
    rate,
    ratePct: Math.round(rate * 100),
    regimeLabel,
    tone,
  };
}

/**
 * Evaluates the BCRA Letras auction outcome for the current policy settings:
 * - 'fix-rate': Caps interest rate at policyRateTna (0% premium), but low confidence causes <100% rollover
 *   leaving unabsorbed liquid pesos on the street.
 * - 'absorb-quantity': Absorbs 100% of target liquidity (0 leaked pesos today), but market demands +5% to +25% TNA
 *   extra rate premium when credibility is weak or inflation is elevated.
 */
export function calculateSterilizationAuctionMetrics(
  rawCurrent: MacroSnapshot,
  policy: PolicyDecision
): SterilizationAuctionMetrics {
  const current = sanitizeSnapshot(rawCurrent);
  const safeTna = safeClamp(policy.policyRateTna, 10, 200, current.policyRateTna);
  const safeFxInt = safeClamp(policy.fxInterventionUsdM, -2000, 2000, 0);
  const safeSterilPct = safeClamp(policy.sterilizationPct, 0, 100, 50);
  const strategy = normalizeSterilizationStrategy(policy.sterilizationStrategy);

  const baseTem = tnaToTem(safeTna);
  const realRateDiffPct = round2(baseTem - current.monthlyInflation);

  const exportDollarActive = Boolean(current.exportDollar && current.exportDollar.remainingTurns > 0);
  const exportDollarInflowUsdM = exportDollarActive ? estimateExportDollarInflowUsdM(current) : 0;
  const exportDollarBuyPesosTrn = exportDollarActive
    ? round2(
        safeClamp(
          (exportDollarInflowUsdM * current.officialFx * EXPORT_DOLLAR_FX_PREMIUM_MULTIPLIER) /
            1_000_000,
          0,
          120,
          0
        )
      )
    : 0;
  const spotFxBuyPesosTrn =
    safeFxInt > 0 ? round2(safeClamp((safeFxInt * current.officialFx) / 1_000_000, 0, 100, 0)) : 0;
  const fxBuyPesosTrn = round2(spotFxBuyPesosTrn + exportDollarBuyPesosTrn);
  const targetSterilizedLetrasTrn = round2(fxBuyPesosTrn * (safeSterilPct / 100));

  const confidenceDeficit = safeClamp((85 - current.credibility) / 85, 0, 1, 0.4);
  const inflationStress = safeClamp((current.monthlyInflation - 2.0) / 14.0, 0, 1, 0.2);
  const realRateShortfall = realRateDiffPct < 0 ? safeClamp(Math.abs(realRateDiffPct) / 6.0, 0, 1, 0) : 0;
  const marketStress = safeClamp(
    confidenceDeficit * 0.52 + inflationStress * 0.26 + realRateShortfall * 0.22,
    0,
    1,
    0.35
  );

  const isPragmaticDesk = current.presidentArchetype === 'pragmatic-desk';

  if (strategy === 'absorb-quantity') {
    const basePremiumTna = safeClamp(5 + marketStress * 20, 5, 25, 10);
    const ratePremiumTna = round1(
      isPragmaticDesk ? safeClamp(basePremiumTna * 0.65, 3, 20, 6.5) : basePremiumTna,
      10
    );
    const effectiveLetrasTna = round1(safeClamp(safeTna + ratePremiumTna, 10, 225, safeTna), safeTna);
    return {
      strategy,
      rolloverPct: 100,
      ratePremiumTna,
      effectiveLetrasTna,
      effectiveLetrasTem: tnaToTem(effectiveLetrasTna),
      targetSterilizedLetrasTrn,
      actualSterilizedLetrasTrn: targetSterilizedLetrasTrn,
      unrenewedStockLeakTrn: 0,
      auctionLeakedPesosTrn: 0,
    };
  }

  // 'fix-rate': cap yield at policyRateTna; market may under-subscribe if confidence/real rate is weak
  const ratingRolloverAdj = current.creditRating ? current.creditRating.rolloverBonusPp * 0.6 : 0;
  const archetypeRolloverAdj = isPragmaticDesk ? 7 : 0;
  const rawRollover =
    98 -
    confidenceDeficit * 34 -
    inflationStress * 18 +
    safeClamp(realRateDiffPct * 3.5, -18, 10, 0) +
    ratingRolloverAdj +
    archetypeRolloverAdj;
  const rolloverPct = Math.round(safeClamp(rawRollover, 38, 100, 80));
  const rolloverRatio = rolloverPct / 100;

  const actualSterilizedLetrasTrn = round2(targetSterilizedLetrasTrn * rolloverRatio);
  const fxShortfallTrn = round2(Math.max(0, targetSterilizedLetrasTrn - actualSterilizedLetrasTrn));
  // 22% of existing Letras stock matures in the monthly auction window
  const maturingLetrasWindowTrn = current.remuneratedLiabilitiesTrn * 0.22;
  const unrenewedStockLeakTrn = round2(
    safeClamp(maturingLetrasWindowTrn * (1 - rolloverRatio), 0, current.remuneratedLiabilitiesTrn * 0.2, 0)
  );
  const auctionLeakedPesosTrn = round2(fxShortfallTrn + unrenewedStockLeakTrn);

  return {
    strategy,
    rolloverPct,
    ratePremiumTna: 0,
    effectiveLetrasTna: safeTna,
    effectiveLetrasTem: baseTem,
    targetSterilizedLetrasTrn,
    actualSterilizedLetrasTrn,
    unrenewedStockLeakTrn,
    auctionLeakedPesosTrn,
  };
}

export function buildGlobalContextSummary(fedRatePct: number, commoditiesIndex: number): string {
  if (fedRatePct >= 5.25 && commoditiesIndex < 85) {
    return 'Viento en contra externo: Fed contractiva y commodities deprimidos.';
  }
  if (fedRatePct >= 5.25) {
    return 'Fed contractiva presiona tasas emergentes y dólar financiero.';
  }
  if (commoditiesIndex > 115) {
    return 'Viento a favor comercial: commodities altos fortalecen la oferta de divisas.';
  }
  if (commoditiesIndex < 85) {
    return 'Caída de commodities recorta el ingreso de dólares por exportaciones.';
  }
  if (fedRatePct <= 2.75) {
    return 'Liquidez global laxa favorece flujos hacia mercados emergentes.';
  }
  return 'Contexto externo balanceado sin shocks de liquidez global.';
}

const QUARTERLY_FED_STEPS = [0.5, -0.25, 0.5, -0.75, -0.5, 0.75, 0.25, -0.5];
const QUARTERLY_COMM_STEPS = [-12, 14, 10, -15, 13, -11, -10, 14];

// ─────────────────────────────────────────────────────────────────────────────
// BCRA President Archetypes & International Black Swan Shocks
// ─────────────────────────────────────────────────────────────────────────────

export const DEFAULT_PRESIDENT_ARCHETYPE: PresidentArchetypeId = 'monetary-hawk';

export const PRESIDENT_ARCHETYPES: Record<PresidentArchetypeId, PresidentArchetypeSpec> = {
  'monetary-hawk': {
    id: 'monetary-hawk',
    name: 'El Halcón Monetario',
    shortLabel: 'Halcón Monetario',
    subtitle: 'Ortodoxo',
    advantageTitle: '+10 Credibilidad · Desinflación +20% más rápida',
    advantageDetail:
      'Arranca con +10 pts de Credibilidad inicial y cada punto de tasa real positiva baja la inflación un 20% más rápido.',
    disadvantageTitle: 'Actividad cae 25% más rápido con tasas altas',
    disadvantageDetail:
      'La Actividad Económica cae un 25% más rápido cuando mantenés tasas reales altas o subís la tasa de política monetaria.',
    badgeTone: 'cyan',
    initialCredibilityDelta: 10,
    initialBanksDelta: 0,
    initialMinistryDelta: 0,
    initialExportersDelta: 0,
    initialFxGapDelta: 0,
  },
  'pragmatic-desk': {
    id: 'pragmatic-desk',
    name: 'El Pragmático de Mesa de Dinero',
    shortLabel: 'Pragmático de Mesa',
    subtitle: 'Operador Financiero',
    advantageTitle: 'Menor sobretasa en licitaciones · +12 Bancos',
    advantageDetail:
      'Mejor recepción en licitaciones de Letras (-35% sobretasa al esterilizar, +7 pp rollover) y arranca con +12 pts de relación con Bancos.',
    disadvantageTitle: 'FMI y calificadoras más exigentes',
    disadvantageDetail:
      'El FMI exige mayor acumulación trimestral de reservas (+USD 1.050M vs. +USD 800M) y las calificadoras auditan con mayor rigor.',
    badgeTone: 'amber',
    initialCredibilityDelta: 0,
    initialBanksDelta: 12,
    initialMinistryDelta: 0,
    initialExportersDelta: 0,
    initialFxGapDelta: 0,
  },
  developmentalist: {
    id: 'developmentalist',
    name: 'El Desarrollista',
    shortLabel: 'Desarrollista',
    subtitle: 'Productivo',
    advantageTitle: '+15 Ministerio y Exportadores · Actividad resiliente',
    advantageDetail:
      'Arranca con +15 pts de relación con el Ministerio de Economía y Exportadores, y la Actividad resiste 28% mejor las tasas altas.',
    disadvantageTitle: '-10 Credibilidad inicial · Mayor presión en brecha',
    disadvantageDetail:
      'Arranca con -10 pts de Credibilidad en los mercados financieros y +8 pp de presión inicial en la brecha cambiaria.',
    badgeTone: 'emerald',
    initialCredibilityDelta: -10,
    initialBanksDelta: 0,
    initialMinistryDelta: 15,
    initialExportersDelta: 15,
    initialFxGapDelta: 8,
  },
};

export const PRESIDENT_ARCHETYPE_LIST: PresidentArchetypeSpec[] = [
  PRESIDENT_ARCHETYPES['monetary-hawk'],
  PRESIDENT_ARCHETYPES['pragmatic-desk'],
  PRESIDENT_ARCHETYPES.developmentalist,
];

export function normalizePresidentArchetype(
  value: unknown,
  fallback: PresidentArchetypeId = DEFAULT_PRESIDENT_ARCHETYPE
): PresidentArchetypeId {
  if (
    value === 'monetary-hawk' ||
    value === 'pragmatic-desk' ||
    value === 'developmentalist'
  ) {
    return value;
  }
  return fallback;
}

export const MIN_INITIAL_CREDIBILITY = 15;
export const MANDATE_GRACE_PERIOD_TURNS = 3;
export const CONSECUTIVE_ZERO_DISMISSAL_MONTHS = 2;

/**
 * Applies Day-1 starting adjustments of the chosen BCRA President Archetype cleanly onto a base snapshot.
 * Guarantees initial Credibility never drops below 15%, even in Difficulty 4 / Colapso Sistémico.
 */
export function applyPresidentArchetypeToSnapshot(
  rawSnapshot: MacroSnapshot,
  archetypeId: PresidentArchetypeId
): MacroSnapshot {
  const safe = sanitizeSnapshot(rawSnapshot);
  const spec = PRESIDENT_ARCHETYPES[normalizePresidentArchetype(archetypeId)];
  const nextCredibility = Math.round(
    safeClamp(
      safe.credibility + spec.initialCredibilityDelta,
      MIN_INITIAL_CREDIBILITY,
      100,
      Math.max(MIN_INITIAL_CREDIBILITY, safe.credibility)
    )
  );
  const nextFxGap = round1(
    safeClamp(safe.fxGap + spec.initialFxGapDelta, 0.5, 280, safe.fxGap),
    safe.fxGap
  );
  const nextFinancialFx = roundFx(
    safeClamp(safe.officialFx * (1 + nextFxGap / 100), safe.officialFx, 4_000_000, safe.officialFx),
    safe.officialFx
  );
  const nextSectors: SectorRelations = {
    economyMinistry: Math.round(
      safeClamp(safe.sectors.economyMinistry + spec.initialMinistryDelta, 5, 100, safe.sectors.economyMinistry)
    ),
    banks: Math.round(
      safeClamp(safe.sectors.banks + spec.initialBanksDelta, 5, 100, safe.sectors.banks)
    ),
    exporters: Math.round(
      safeClamp(safe.sectors.exporters + spec.initialExportersDelta, 5, 100, safe.sectors.exporters)
    ),
  };

  return sanitizeSnapshot({
    ...safe,
    credibility: nextCredibility,
    fxGap: nextFxGap,
    financialFx: nextFinancialFx,
    sectors: nextSectors,
    politicalTension: Math.round(safeClamp(100 - nextSectors.economyMinistry, 5, 95, safe.politicalTension)),
    presidentArchetype: spec.id,
    mandateStartMonth: safe.mandateStartMonth ?? safe.month,
    consecutiveZeroCredibilityMonths: 0,
    consecutiveZeroMinistryMonths: 0,
  });
}

export interface BlackSwanSpec {
  id: BlackSwanEventId;
  title: string;
  shortLabel: string;
  description: string;
  effectSummary: string;
  tone: 'negative' | 'positive';
  totalTurns: number;
}

export const BLACK_SWAN_CATALOG: Record<BlackSwanEventId, BlackSwanSpec> = {
  'historic-drought': {
    id: 'historic-drought',
    title: 'Sequía Histórica',
    shortLabel: 'Sequía Histórica',
    description:
      'Déficit hídrico extremo en la zona núcleo desploma la cosecha fina y gruesa durante un trimestre.',
    effectSummary: '-40% ingreso comercial de USD del agro',
    tone: 'negative',
    totalTurns: 4,
  },
  'super-dollar-fed': {
    id: 'super-dollar-fed',
    title: 'Súper Dólar / Suba de la Fed',
    shortLabel: 'Súper Dólar · Fed',
    description:
      'Shock monetario en EE.UU.: la Reserva Federal endurece tasas, fortalece al dólar global y golpea monedas emergentes.',
    effectSummary: 'Fed alta · +8% dólar fin. · exige tasa local mayor',
    tone: 'negative',
    totalTurns: 4,
  },
  'brazil-devaluation': {
    id: 'brazil-devaluation',
    title: 'Devaluación en Brasil',
    shortLabel: 'Devaluación Brasil',
    description:
      'El real brasileño sufre un salto cambiario abrupto y erosiona de golpe la competitividad bilateral argentina.',
    effectSummary: 'ITCRM -10 pts · exige recalibrar crawling peg',
    tone: 'negative',
    totalTurns: 3,
  },
  'financial-tailwind': {
    id: 'financial-tailwind',
    title: 'Viento de Cola Financiero',
    shortLabel: 'Viento de Cola',
    description:
      'Fuerte apetito global por riesgo emergente: fondos internacionales rotan hacia bonos soberanos y activos argentinos.',
    effectSummary: 'Sube paridad AL30D · +USD flujos de reservas',
    tone: 'positive',
    totalTurns: 3,
  },
};

export const BLACK_SWAN_LIST: BlackSwanSpec[] = [
  BLACK_SWAN_CATALOG['historic-drought'],
  BLACK_SWAN_CATALOG['super-dollar-fed'],
  BLACK_SWAN_CATALOG['brazil-devaluation'],
  BLACK_SWAN_CATALOG['financial-tailwind'],
];

export function createBlackSwanEvent(
  id: BlackSwanEventId,
  startedMonth: number,
  remainingTurnsOverride?: number
): ActiveBlackSwanEvent {
  const spec = BLACK_SWAN_CATALOG[id];
  const turns = Math.max(1, Math.min(spec.totalTurns, remainingTurnsOverride ?? spec.totalTurns));
  return {
    id: spec.id,
    title: spec.title,
    shortLabel: spec.shortLabel,
    description: spec.description,
    effectSummary: spec.effectSummary,
    tone: spec.tone,
    startedMonth,
    totalTurns: spec.totalTurns,
    remainingTurns: turns,
    justTriggered: true,
  };
}

export interface GlobalContextEvolutionOptions {
  isPreview?: boolean;
  forcedBlackSwanId?: BlackSwanEventId | null;
  blackSwanRandomFn?: () => number;
  disableRandomBlackSwans?: boolean;
}

/**
 * Advances or triggers multi-turn International Black Swan events (1 to 2 events per 48-month mandate, 3–5 turns each).
 */
export function advanceBlackSwanEvent(
  base: GlobalContextState,
  nextMonth: number,
  options?: GlobalContextEvolutionOptions
): {
  activeBlackSwan: ActiveBlackSwanEvent | null;
  blackSwansTriggeredCount: number;
  lastBlackSwanEndMonth?: number;
  triggeredBlackSwanIds: BlackSwanEventId[];
} {
  const count = Math.max(0, Math.round(safeFinite(base.blackSwansTriggeredCount ?? 0, 0)));
  const lastEnd = base.lastBlackSwanEndMonth;
  const triggeredIds: BlackSwanEventId[] = Array.isArray(base.triggeredBlackSwanIds)
    ? [...base.triggeredBlackSwanIds]
    : [];

  // Deterministic override (tests / verification demos)
  if (options?.forcedBlackSwanId) {
    const forced = createBlackSwanEvent(options.forcedBlackSwanId, nextMonth);
    const nextIds = triggeredIds.includes(forced.id) ? triggeredIds : [...triggeredIds, forced.id];
    return {
      activeBlackSwan: forced,
      blackSwansTriggeredCount: Math.max(count + 1, nextIds.length),
      lastBlackSwanEndMonth: lastEnd,
      triggeredBlackSwanIds: nextIds,
    };
  }

  // Advance an already active Black Swan
  if (base.activeBlackSwan) {
    if (options?.isPreview) {
      return {
        activeBlackSwan: { ...base.activeBlackSwan, justTriggered: false },
        blackSwansTriggeredCount: count,
        lastBlackSwanEndMonth: lastEnd,
        triggeredBlackSwanIds: triggeredIds,
      };
    }
    if (base.activeBlackSwan.remainingTurns > 1) {
      return {
        activeBlackSwan: {
          ...base.activeBlackSwan,
          remainingTurns: base.activeBlackSwan.remainingTurns - 1,
          justTriggered: false,
        },
        blackSwansTriggeredCount: count,
        lastBlackSwanEndMonth: lastEnd,
        triggeredBlackSwanIds: triggeredIds,
      };
    }
    // Concluded after final active turn
    return {
      activeBlackSwan: null,
      blackSwansTriggeredCount: count,
      lastBlackSwanEndMonth: nextMonth,
      triggeredBlackSwanIds: triggeredIds,
    };
  }

  // Never trigger during slider preview, autopilot baseline, or outside valid mandate windows
  if (
    options?.isPreview ||
    options?.disableRandomBlackSwans ||
    count >= 2 ||
    nextMonth < 7 ||
    nextMonth > 44
  ) {
    return {
      activeBlackSwan: null,
      blackSwansTriggeredCount: count,
      lastBlackSwanEndMonth: lastEnd,
      triggeredBlackSwanIds: triggeredIds,
    };
  }

  const cooldownPassed = lastEnd === undefined || nextMonth - lastEnd >= 8;
  if (!cooldownPassed) {
    return {
      activeBlackSwan: null,
      blackSwansTriggeredCount: count,
      lastBlackSwanEndMonth: lastEnd,
      triggeredBlackSwanIds: triggeredIds,
    };
  }

  const rng = options?.blackSwanRandomFn ?? Math.random;
  let triggerProb = 0;
  if (count === 0) {
    // Window 1 (Months 8–19): guarantees 1st Black Swan arrives by Month 19 in a standard mandate
    if (nextMonth === 19) {
      triggerProb = 1.0;
    } else if (nextMonth >= 8 && nextMonth < 19) {
      triggerProb = 0.14;
    }
  } else if (count === 1) {
    // Window 2 (Months 28–42): gives ~70–80% chance of a 2nd distinct Black Swan in the second half
    if (nextMonth >= 28 && nextMonth <= 42) {
      triggerProb = 0.13;
    }
  }

  if (triggerProb <= 0 || rng() >= triggerProb) {
    return {
      activeBlackSwan: null,
      blackSwansTriggeredCount: count,
      lastBlackSwanEndMonth: lastEnd,
      triggeredBlackSwanIds: triggeredIds,
    };
  }

  const available = BLACK_SWAN_LIST.filter((spec) => !triggeredIds.includes(spec.id));
  const pool = available.length > 0 ? available : BLACK_SWAN_LIST;
  const pickIdx = Math.min(pool.length - 1, Math.floor(rng() * pool.length));
  const chosen = pool[pickIdx];
  const event = createBlackSwanEvent(chosen.id, nextMonth);

  return {
    activeBlackSwan: event,
    blackSwansTriggeredCount: count + 1,
    lastBlackSwanEndMonth: lastEnd,
    triggeredBlackSwanIds: triggeredIds.includes(event.id)
      ? triggeredIds
      : [...triggeredIds, event.id],
  };
}

/**
 * Evolves the external environment (US Fed Funds Rate, Agro/Energy Commodities Index,
 * and multi-turn International Black Swan shocks).
 */
export function evolveGlobalContext(
  rawCurrent: GlobalContextState | undefined,
  nextMonth: number,
  scenarioId?: ScenarioId,
  options?: GlobalContextEvolutionOptions
): GlobalContextState {
  const base = rawCurrent ?? DEFAULT_GLOBAL_CONTEXT;
  const currentFed = round2(safeClamp(base.fedRatePct, 1.0, 6.5, 4.5), 4.5);
  const currentComm = Math.round(safeClamp(base.commoditiesIndex, 65, 160, 100));

  let nextFed = currentFed;
  let nextComm = currentComm;
  let lastUpdatedMonth = base.lastUpdatedMonth ?? 1;
  let fedRateDelta = round2(safeFinite(base.fedRateDelta, 0));
  let commoditiesDelta = Math.round(safeFinite(base.commoditiesDelta, 0));
  let summary = base.summary || buildGlobalContextSummary(currentFed, currentComm);

  // Special two-phase cycle for "Súper Ciclo de Commodities":
  // Phase 1 (Months 1-20): Historic boom (140-148 pts)
  // Month 21: Abrupt crash down to 78 pts
  // Phase 2 (Months 22-48): Depressed external prices (74-84 pts)
  if (scenarioId === 'super-ciclo-commodities') {
    if (nextMonth === 21) {
      nextFed = round2(safeClamp(currentFed + 0.5, 1.0, 6.5, currentFed), currentFed);
      nextComm = 78;
      lastUpdatedMonth = 21;
      fedRateDelta = round2(nextFed - currentFed);
      commoditiesDelta = 78 - currentComm;
      summary = 'DESPLOME DEL SÚPER CICLO (Mes 21): Commodities caen bruscamente a 78 pts.';
    } else if (nextMonth >= 3 && nextMonth % 3 === 0) {
      const quarterIdx = Math.floor(nextMonth / 3) - 1;
      let fedStep = QUARTERLY_FED_STEPS[quarterIdx % QUARTERLY_FED_STEPS.length];
      if (currentFed >= 5.5 && fedStep > 0) fedStep = -0.25;
      if (currentFed <= 2.5 && fedStep < 0) fedStep = 0.25;
      nextFed = round2(safeClamp(currentFed + fedStep, 1.0, 6.5, currentFed), currentFed);
      lastUpdatedMonth = nextMonth;
      fedRateDelta = round2(nextFed - currentFed);

      if (nextMonth <= 20) {
        const boomTargets = [146, 143, 148, 145, 142, 147];
        nextComm = boomTargets[quarterIdx % boomTargets.length];
        commoditiesDelta = nextComm - currentComm;
        summary = `Fase 1 · Bonanza Externa: Commodities en ${nextComm} pts sostienen ingreso récord de divisas.`;
      } else {
        const bustTargets = [76, 80, 75, 82, 78, 77, 81, 79];
        nextComm = bustTargets[quarterIdx % bustTargets.length];
        commoditiesDelta = nextComm - currentComm;
        summary = `Fase 2 · Ciclo Reverso: Commodities deprimidos en ${nextComm} pts restringen dólares comerciales.`;
      }
    }
  } else if (nextMonth >= 3 && nextMonth % 3 === 0) {
    const quarterIdx = Math.floor(nextMonth / 3) - 1;
    let fedStep = QUARTERLY_FED_STEPS[quarterIdx % QUARTERLY_FED_STEPS.length];
    if (currentFed >= 5.75 && fedStep > 0) fedStep = -0.5;
    if (currentFed <= 1.75 && fedStep < 0) fedStep = 0.5;

    let commStep = QUARTERLY_COMM_STEPS[quarterIdx % QUARTERLY_COMM_STEPS.length];
    if (currentComm >= 128 && commStep > 0) commStep = -12;
    if (currentComm <= 74 && commStep < 0) commStep = 12;

    nextFed = round2(safeClamp(currentFed + fedStep, 1.0, 6.5, currentFed), currentFed);
    nextComm = Math.round(safeClamp(currentComm + commStep, 65, 160, currentComm));
    lastUpdatedMonth = nextMonth;
    fedRateDelta = round2(nextFed - currentFed);
    commoditiesDelta = Math.round(nextComm - currentComm);
    summary = buildGlobalContextSummary(nextFed, nextComm);
  }

  const blackSwanStep = advanceBlackSwanEvent(base, nextMonth, options);
  const activeBs = blackSwanStep.activeBlackSwan;

  if (activeBs?.id === 'super-dollar-fed') {
    if (activeBs.justTriggered) {
      const hikedFed = round2(safeClamp(Math.max(5.5, nextFed + 1.25), 5.5, 6.5, 5.75), 5.75);
      fedRateDelta = round2(hikedFed - currentFed);
      nextFed = hikedFed;
      lastUpdatedMonth = nextMonth;
    } else if (nextFed < 5.5) {
      nextFed = 5.5;
    }
  }

  if (activeBs) {
    summary = `${activeBs.title} (${activeBs.remainingTurns}/${activeBs.totalTurns} turnos): ${activeBs.effectSummary}.`;
  }

  return {
    fedRatePct: nextFed,
    commoditiesIndex: nextComm,
    lastUpdatedMonth,
    fedRateDelta,
    commoditiesDelta,
    summary,
    activeBlackSwan: activeBs,
    blackSwansTriggeredCount: blackSwanStep.blackSwansTriggeredCount,
    lastBlackSwanEndMonth: blackSwanStep.lastBlackSwanEndMonth,
    triggeredBlackSwanIds: blackSwanStep.triggeredBlackSwanIds,
  };
}

/** Mathematical shielding: eliminates NaN / Infinity / -Infinity across all calculations */
export function safeFinite(value: number, fallback = 0): number {
  return Number.isFinite(value) ? value : fallback;
}

export function safeClamp(value: number, min: number, max: number, fallback = min): number {
  const num = safeFinite(value, fallback);
  return Math.max(min, Math.min(max, num));
}

function round1(value: number, fallback = 0): number {
  return Number(safeFinite(value, fallback).toFixed(1));
}

function round2(value: number, fallback = 0): number {
  return Number(safeFinite(value, fallback).toFixed(2));
}

function roundFx(value: number, fallback = 1): number {
  const safe = safeFinite(value, fallback);
  return Math.abs(safe) < 20 ? Number(safe.toFixed(2)) : Number(safe.toFixed(1));
}

/** Enforces strict domain bounds on every numeric field of a MacroSnapshot */
export function sanitizeSnapshot(snapshot: MacroSnapshot): MacroSnapshot {
  const monthlyInflation = round1(safeClamp(snapshot.monthlyInflation, 0.2, 50.0, 2.5), 2.5);
  const remInflation3m = round1(
    safeClamp(snapshot.remInflation3m, 0.3, 55.0, monthlyInflation),
    monthlyInflation
  );
  const annualInflation = round1(safeClamp(snapshot.annualInflation, 0.0, 15000.0, 30.0), 30.0);
  const officialFx = roundFx(safeClamp(snapshot.officialFx, 0.5, 1_000_000.0, 900.0), 900.0);
  const fxGap = round1(safeClamp(snapshot.fxGap, 0.0, 300.0, 15.0), 15.0);
  const financialFx = roundFx(
    safeClamp(
      Number.isFinite(snapshot.financialFx) && snapshot.financialFx >= officialFx
        ? snapshot.financialFx
        : officialFx * (1 + fxGap / 100),
      officialFx,
      4_000_000.0,
      officialFx
    ),
    officialFx
  );
  const itcrm = round1(safeClamp(snapshot.itcrm, 45.0, 190.0, 100.0), 100.0);
  const netReservesUsdM = Math.round(safeClamp(snapshot.netReservesUsdM, -25000, 120000, 0));
  const usdDepositEncajesUsdM = Math.round(
    safeClamp(snapshot.usdDepositEncajesUsdM ?? BASE_USD_ENCAJES_USD_M, 2000, 14000, BASE_USD_ENCAJES_USD_M)
  );
  const activeSwapsUsdM = Math.round(safeClamp(snapshot.activeSwapsUsdM ?? 1500, 0, 25000, 1500));
  const grossReservesUsdM = Math.max(0, Math.round(netReservesUsdM + usdDepositEncajesUsdM + activeSwapsUsdM));
  const usdDepositFlightRiskPct = calculateEncajeRunMetrics(netReservesUsdM).depositFlightRiskPct;
  const monetaryBaseTrn = round2(safeClamp(snapshot.monetaryBaseTrn, 1.0, 5000.0, 15.0), 15.0);
  const remuneratedLiabilitiesTrn = round2(
    safeClamp(snapshot.remuneratedLiabilitiesTrn, 0.1, 10000.0, 15.0),
    15.0
  );
  const totalMonetaryStockTrn = round2(monetaryBaseTrn + remuneratedLiabilitiesTrn, 30.0);
  const activityIndex = round1(safeClamp(snapshot.activityIndex, 60.0, 130.0, 100.0), 100.0);
  const credibility = Math.round(safeClamp(snapshot.credibility, 0, 100, 50));
  const policyRateTna = Math.round(safeClamp(snapshot.policyRateTna, 10, 200, 50));
  const policyRateTem = tnaToTem(policyRateTna);
  const reserveRequirementPct = Math.round(safeClamp(snapshot.reserveRequirementPct, 5, 60, 25));
  const treasuryDeficitTrn = round2(safeClamp(snapshot.treasuryDeficitTrn, 0.1, 20.0, 1.0), 1.0);
  const sectors: SectorRelations = {
    economyMinistry: Math.round(safeClamp(snapshot.sectors?.economyMinistry ?? 50, 0, 100, 50)),
    banks: Math.round(safeClamp(snapshot.sectors?.banks ?? 50, 0, 100, 50)),
    exporters: Math.round(safeClamp(snapshot.sectors?.exporters ?? 50, 0, 100, 50)),
  };
  const politicalTension = Math.round(
    safeClamp(snapshot.politicalTension, 5, 100, 100 - sectors.economyMinistry)
  );

  const fallbackRegime: ExchangeRegime =
    snapshot.exchangeRegime === 'free-float' ||
    snapshot.exchangeRegime === 'crawling-peg' ||
    snapshot.exchangeRegime === 'strict-controls'
      ? snapshot.exchangeRegime
      : 'crawling-peg';
  const cepoLayers = normalizeCepoLayers(snapshot.cepoLayers, fallbackRegime);
  const exchangeRegime = deriveExchangeRegimeFromCepo(cepoLayers);

  const rawGlobal = snapshot.globalContext ?? DEFAULT_GLOBAL_CONTEXT;
  const safeFed = round2(safeClamp(rawGlobal.fedRatePct, 1.0, 6.5, 4.5), 4.5);
  const safeComm = Math.round(safeClamp(rawGlobal.commoditiesIndex, 65, 160, 100));
  const globalContext: GlobalContextState = {
    fedRatePct: safeFed,
    commoditiesIndex: safeComm,
    lastUpdatedMonth: Math.round(safeClamp(rawGlobal.lastUpdatedMonth ?? 1, -12, 999, 1)),
    fedRateDelta: round2(safeFinite(rawGlobal.fedRateDelta, 0)),
    commoditiesDelta: Math.round(safeFinite(rawGlobal.commoditiesDelta, 0)),
    summary: rawGlobal.summary || buildGlobalContextSummary(safeFed, safeComm),
    activeBlackSwan: rawGlobal.activeBlackSwan
      ? {
          ...rawGlobal.activeBlackSwan,
          remainingTurns: Math.max(1, Math.round(safeFinite(rawGlobal.activeBlackSwan.remainingTurns, 1))),
          totalTurns: Math.max(1, Math.round(safeFinite(rawGlobal.activeBlackSwan.totalTurns, 3))),
        }
      : null,
    blackSwansTriggeredCount: Math.max(
      0,
      Math.round(safeFinite(rawGlobal.blackSwansTriggeredCount ?? 0, 0))
    ),
    lastBlackSwanEndMonth: rawGlobal.lastBlackSwanEndMonth,
    triggeredBlackSwanIds: Array.isArray(rawGlobal.triggeredBlackSwanIds)
      ? rawGlobal.triggeredBlackSwanIds
      : [],
  };

  return {
    ...snapshot,
    month: Math.round(safeClamp(snapshot.month, -12, 999, 1)),
    monthlyInflation,
    remInflation3m,
    annualInflation,
    officialFx,
    financialFx,
    fxGap,
    itcrm,
    netReservesUsdM,
    usdDepositEncajesUsdM,
    activeSwapsUsdM,
    grossReservesUsdM,
    usdDepositFlightRiskPct,
    monetaryBaseTrn,
    remuneratedLiabilitiesTrn,
    totalMonetaryStockTrn,
    activityIndex,
    credibility,
    policyRateTna,
    policyRateTem,
    reserveRequirementPct,
    exchangeRegime,
    cepoLayers,
    globalContext,
    unifiedFloatBonusGranted: Boolean(snapshot.unifiedFloatBonusGranted),
    treasuryDeficitTrn,
    politicalTension,
    sectors,
    activeRepoRateTna:
      snapshot.activeRepoRateTna !== undefined
        ? Math.round(
            safeClamp(
              snapshot.activeRepoRateTna,
              policyRateTna,
              230,
              Math.min(230, policyRateTna + 15)
            )
          )
        : undefined,
    nominalAnchor: normalizeNominalAnchorState(snapshot.nominalAnchor, {
      monthlyInflation,
      monetaryBaseTrn,
      officialFx,
    }),
    maturityWall: normalizeMaturityWallState(snapshot.maturityWall, remuneratedLiabilitiesTrn),
    minister: normalizeMinisterState(snapshot.minister),
    lastCabinetEvent: snapshot.lastCabinetEvent ?? null,
    lastElectionOutcome: snapshot.lastElectionOutcome ?? null,
    creditRating: normalizeCreditRatingState(snapshot.creditRating, {
      month: Math.round(safeClamp(snapshot.month, -12, 999, 1)),
      netReservesUsdM,
      fxGap,
      monthlyInflation,
      credibility,
      scenarioId: snapshot.scenarioId,
      isProcedural: Boolean(snapshot.victoryTargets),
    }),
    victoryTargets: snapshot.victoryTargets,
    exportDollar: snapshot.exportDollar ? normalizeExportDollarState(snapshot.exportDollar) : undefined,
    activeCityLeak: snapshot.activeCityLeak ?? null,
    activeDenialCommitments: Array.isArray(snapshot.activeDenialCommitments)
      ? snapshot.activeDenialCommitments.filter((c) => c && c.remainingTurns > 0)
      : undefined,
    lastLeakNotice: snapshot.lastLeakNotice ?? null,
    managementStyle: snapshot.managementStyle ?? null,
    mandateStartMonth:
      snapshot.mandateStartMonth !== undefined
        ? Math.round(safeClamp(snapshot.mandateStartMonth, 1, 999, 1))
        : undefined,
    consecutiveZeroCredibilityMonths:
      credibility <= 0
        ? Math.max(
            0,
            Math.round(safeFinite(snapshot.consecutiveZeroCredibilityMonths ?? 1, 1))
          )
        : 0,
    consecutiveZeroMinistryMonths:
      sectors.economyMinistry <= 0
        ? Math.max(
            0,
            Math.round(safeFinite(snapshot.consecutiveZeroMinistryMonths ?? 1, 1))
          )
        : 0,
    capitalMarkets: normalizeCapitalMarketsState(snapshot.capitalMarkets, {
      netReservesUsdM,
      fxGap,
      credibility,
      monthlyInflation,
      remuneratedLiabilitiesTrn,
      monetaryBaseTrn,
      activityIndex,
      itcrm,
      policyRateTem,
      reserveRequirementPct,
      cepoLayers,
      globalContext,
      usdDepositFlightRiskPct,
    }),
  };
}

export function getItcrmRegimeStatus(itcrm: number): {
  label: 'Atraso Cambiario' | 'Equilibrio' | 'Dólar Competitivo';
  shortLabel: 'Atraso' | 'Equilibrio' | 'Competitivo';
} {
  const safeVal = safeFinite(itcrm, 100);
  if (safeVal < 80) {
    return { label: 'Atraso Cambiario', shortLabel: 'Atraso' };
  }
  if (safeVal > 120) {
    return { label: 'Dólar Competitivo', shortLabel: 'Competitivo' };
  }
  return { label: 'Equilibrio', shortLabel: 'Equilibrio' };
}

/**
 * Generates an interactive Liquidity Crisis / Treasury Debt Auction event every 3 months (Month 3, 6, 9...).
 */
export function createTreasuryAuctionEvent(current: MacroSnapshot): TreasuryAuctionEvent {
  const safe = sanitizeSnapshot(current);
  const maturingDebtTrn = round2(
    safeClamp(safe.treasuryDeficitTrn * 2.1 + safe.monetaryBaseTrn * 0.08, 1.2, 18.0, 2.8),
    2.8
  );
  const rawRollover =
    52 + (safe.credibility - 45) * 0.35 + (safe.sectors.banks - 50) * 0.22 - safe.monthlyInflation * 0.85;
  const privateRolloverPct = Math.round(safeClamp(rawRollover, 38, 84, 62));
  const shortfallTrn = round2(Math.max(0.35, maturingDebtTrn * (1 - privateRolloverPct / 100)), 0.8);

  return {
    month: safe.month,
    dateLabel: safe.dateLabel,
    maturingDebtTrn,
    privateRolloverPct,
    shortfallTrn,
    title: `Mega-Licitación Trimestral del Tesoro (${safe.dateLabel})`,
    description: `El Tesoro enfrenta vencimientos por $${maturingDebtTrn.toFixed(2)} B en pesos, pero los bancos y fondos privados solo ofrecen renovar el ${privateRolloverPct}%, dejando un bache de liquidez de $${shortfallTrn.toFixed(2)} B.`,
  };
}

/**
 * Applies the president's decision during the quarterly Treasury Debt Auction event.
 */
export function applyTreasuryAuctionDecision(
  current: MacroSnapshot,
  auction: TreasuryAuctionEvent,
  choice: TreasuryAuctionChoice
): {
  updatedSnapshot: MacroSnapshot;
  summaryText: string;
  sectorUpdate: Partial<Record<keyof SectorRelations, string>>;
} {
  const safe = sanitizeSnapshot(current);

  if (choice === 'assist-secondary-market') {
    const newBase = round2(safe.monetaryBaseTrn + auction.shortfallTrn, safe.monetaryBaseTrn);
    const fxGapBump = round1(
      safeClamp((auction.shortfallTrn / Math.max(5, safe.monetaryBaseTrn)) * 32, 1.5, 9.5, 3.0),
      3.0
    );
    const nextFxGap = round1(safeClamp(safe.fxGap + fxGapBump, 0.5, 280, safe.fxGap));
    const nextSnapshot = sanitizeSnapshot({
      ...safe,
      monetaryBaseTrn: newBase,
      totalMonetaryStockTrn: round2(newBase + safe.remuneratedLiabilitiesTrn),
      fxGap: nextFxGap,
      financialFx: round1(safe.officialFx * (1 + nextFxGap / 100)),
      remInflation3m: round1(safe.remInflation3m + 0.5),
      credibility: safe.credibility - 6,
      sectors: {
        ...safe.sectors,
        economyMinistry: safe.sectors.economyMinistry + 12,
        banks: safe.sectors.banks + 5,
      },
      politicalTension: Math.max(5, 100 - Math.min(100, safe.sectors.economyMinistry + 12)),
    });

    return {
      updatedSnapshot: nextSnapshot,
      summaryText: `Licitación ${auction.dateLabel}: el BCRA compró bonos en el mercado secundario (+$${auction.shortfallTrn.toFixed(2)} B en Base Monetaria, -6 pts credibilidad, +12% relación Economía).`,
      sectorUpdate: {
        economyMinistry:
          'Celebra el respaldo del BCRA en el mercado secundario para despejar los vencimientos del trimestre.',
        banks: 'Los bancos valoran el piso de liquidez en los precios de los bonos soberanos en pesos.',
      },
    };
  }

  const nextSnapshot = sanitizeSnapshot({
    ...safe,
    credibility: safe.credibility + 6,
    activityIndex: round1(safe.activityIndex - 0.6),
    sectors: {
      ...safe.sectors,
      economyMinistry: safe.sectors.economyMinistry - 14,
      banks: safe.sectors.banks - 6,
    },
    politicalTension: Math.min(100, 100 - Math.max(0, safe.sectors.economyMinistry - 14)),
  });

  return {
    updatedSnapshot: nextSnapshot,
    summaryText: `Licitación ${auction.dateLabel}: el BCRA mantuvo la independencia monetaria sin comprar bonos (+6 pts credibilidad, fuerte tensión con el Ministerio de Economía -14%).`,
    sectorUpdate: {
      economyMinistry:
        'Duro cruce con el BCRA por negarse a sostener la curva de deuda en pesos en plena licitación.',
      banks: 'Cae la cotización de los bonos soberanos en cartera ante la falta de red de contención del BCRA.',
    },
  };
}

/**
 * Pure deterministic macroeconomic engine (Client-side base calculation).
 */
export function calculateBaseTurn(
  rawCurrent: MacroSnapshot,
  policy: PolicyDecision,
  shock: EconomicShock,
  context: BaseTurnContext
): BaseTurnCalculation {
  const current = sanitizeSnapshot(rawCurrent);
  const safeTna = safeClamp(policy.policyRateTna, 10, 200, current.policyRateTna);
  const safeEncajes = safeClamp(policy.reserveRequirementPct, 5, 60, current.reserveRequirementPct);
  const safeFxInt = safeClamp(policy.fxInterventionUsdM, -2000, 2000, 0);
  const safeSterilPct = safeClamp(policy.sterilizationPct, 0, 100, 50);
  const safeCrawlPct = safeClamp(policy.crawlingPegRatePct, 0, 15, 2.0);

  const cepoLayers = normalizeCepoLayers(policy.cepoLayers, policy.exchangeRegime);
  const effectiveRegime = deriveExchangeRegimeFromCepo(cepoLayers);
  const prevCepoLayers = normalizeCepoLayers(current.cepoLayers, current.exchangeRegime);
  const hadCepoBefore = countActiveCepoLayers(prevCepoLayers) > 0;
  const isUnifiedFloatNow = countActiveCepoLayers(cepoLayers) === 0;

  const tem = tnaToTem(safeTna);
  const realRateDiffPct = round2(tem - current.monthlyInflation);
  const nextMonth = current.month + 1;

  // Global Macro Context (fluctuates every 3 months; special 2-phase cycle in Súper Ciclo)
  const scenarioId = current.scenarioId;
  const isCurrencyBoardActive = Boolean(current.currencyBoardActive);
  const isSuperCiclo = scenarioId === 'super-ciclo-commodities';
  const isHotSeat = scenarioId === 'silla-caliente';
  // Under 1:1 Currency Board, fiscal monetary emission to Treasury is legally prohibited
  const effectiveTreasuryAssistance = isCurrencyBoardActive ? false : policy.treasuryAssistance;

  const presidentArchetype = current.presidentArchetype;
  const nextGlobalContext = evolveGlobalContext(current.globalContext, nextMonth, scenarioId, {
    isPreview: context.isPreview,
    forcedBlackSwanId: context.forcedBlackSwanId,
    blackSwanRandomFn: context.blackSwanRandomFn,
    disableRandomBlackSwans: context.disableRandomBlackSwans,
  });
  const activeBlackSwan = nextGlobalContext.activeBlackSwan ?? null;
  const fedPressure = nextGlobalContext.fedRatePct - 3.5;
  const fedGapPressure = round2(fedPressure * 1.4);
  const fedReserveFlowUsdM = Math.round(-fedPressure * 95);

  let commoditiesReserveFlowUsdM = 0;
  let commoditiesGapImpact = 0;
  let commoditiesExporterDelta = 0;
  if (nextGlobalContext.commoditiesIndex > 115) {
    commoditiesReserveFlowUsdM = Math.round((nextGlobalContext.commoditiesIndex - 115) * 32 + 280);
    commoditiesGapImpact = -2.0;
    commoditiesExporterDelta = 5;
  } else if (nextGlobalContext.commoditiesIndex < 85) {
    commoditiesReserveFlowUsdM = -Math.round((85 - nextGlobalContext.commoditiesIndex) * 32 + 260);
    commoditiesGapImpact = 2.2;
    commoditiesExporterDelta = -4;
  } else {
    commoditiesReserveFlowUsdM = Math.round((nextGlobalContext.commoditiesIndex - 100) * 8);
  }
  if (isSuperCiclo && nextMonth <= 20 && nextGlobalContext.commoditiesIndex >= 135) {
    commoditiesReserveFlowUsdM += 450;
  }

  // International Black Swan direct FX / Reserve / ITCRM impulses
  const blackSwanGapPressurePp =
    activeBlackSwan?.id === 'super-dollar-fed'
      ? 8.0
      : activeBlackSwan?.id === 'historic-drought'
        ? 2.0
        : activeBlackSwan?.id === 'financial-tailwind'
          ? -3.0
          : 0;
  const archetypeGapPressurePp =
    presidentArchetype === 'developmentalist' && current.credibility < 65 ? 1.2 : 0;
  const effectiveRealRateForCapital =
    activeBlackSwan?.id === 'super-dollar-fed' ? realRateDiffPct - 1.75 : realRateDiffPct;

  // Layered Cepo direct effects
  const cepoImportReservesUsdM = cepoLayers.importQuotas ? 280 : 0;
  const cepoImportActivityDrag = cepoLayers.importQuotas ? -0.75 : 0;
  const cepoImportInflationPp = cepoLayers.importQuotas ? 0.55 : 0;

  const cepoFinancialGapRelief = cepoLayers.financialDollarIntervention ? -4.5 : 0;
  const cepoFinancialReservesUsdM = cepoLayers.financialDollarIntervention ? -380 : 0;

  const cepoRetailReservesUsdM = cepoLayers.retailSavingsRestriction ? 140 : 0;
  const cepoRetailGapPressure = cepoLayers.retailSavingsRestriction ? 3.2 : 0;
  const cepoRetailCredibilityDelta = cepoLayers.retailSavingsRestriction ? -2 : 0;

  const cepoTotalReservesUsdM =
    cepoImportReservesUsdM + cepoFinancialReservesUsdM + cepoRetailReservesUsdM;
  const cepoTotalGapImpact = cepoFinancialGapRelief + cepoRetailGapPressure;

  // Unified Free Float transition check (lifting all 3 Cepo layers)
  const attemptingUnification = hadCepoBefore && isUnifiedFloatNow;
  const unsafeUnification = current.netReservesUsdM < 0 || realRateDiffPct < 0;
  const currencyRunTriggered = attemptingUnification && unsafeUnification;
  const unifiedFloatBonusTriggered =
    attemptingUnification && !unsafeUnification && !current.unifiedFloatBonusGranted;
  const nextUnifiedFloatBonusGranted =
    Boolean(current.unifiedFloatBonusGranted) || unifiedFloatBonusTriggered;

  const safeShockInf = safeClamp(shock.inflationPressure, -3.0, 5.0, 0);
  const safeShockRes = safeClamp(shock.reservesImpactUsdM, -3000, 3000, 0);
  const safeShockGap = safeClamp(shock.fxGapPressure, -15, 25, 0);
  const safeShockAct = safeClamp(shock.activityImpact, -5, 5, 0);
  const safeShockTreas = safeClamp(shock.treasuryNeedDeltaBn, -1.5, 2.0, 0);

  // 1. Exchange Rate Regime & Official FX evolution
  const rofexSpec = ROFEX_SPECS[policy.rofexIntervention] ?? ROFEX_SPECS.none;
  let officialDevalPct = 0;
  let nextFxGap = current.fxGap;

  const laggedLiquidityTrn = (context.unsterilizedLagQueueTrn ?? []).reduce(
    (sum, v) => sum + safeClamp(v, 0, 50, 0),
    0
  );
  const laggedLiquidityRatio = laggedLiquidityTrn / Math.max(5, current.monetaryBaseTrn);
  const laggedGapPressure = round2(safeClamp(laggedLiquidityRatio * 28, 0, 25, 0));
  const laggedInflationPressure = round2(safeClamp(laggedLiquidityRatio * 7.5, 0, 8, 0));

  // Systemic risk from using private USD deposit encajes (when Net Reserves < -USD 2.000M)
  const encajeMetrics = calculateEncajeRunMetrics(current.netReservesUsdM);
  const passThroughInfo = calculateDynamicPassThroughRate(current.fxGap, isUnifiedFloatNow);

  // Dynamic Management Style active entering this turn (from last 6 turns)
  const activeStyle =
    current.managementStyle ??
    (context.recentHistory && context.recentHistory.length > 0
      ? evaluateManagementStyle(context.recentHistory)
      : null);
  const styleFxAnchorGapPp = activeStyle?.id === 'fx-anchor-voluntarist' ? 3.5 : 0;
  const styleFxAnchorRemPp = activeStyle?.id === 'fx-anchor-voluntarist' ? 0.35 : 0;
  const styleOrthodoxHawkRemReliefPp = activeStyle?.id === 'orthodox-hawk' ? 0.45 : 0;

  // Special Export Dollar (Dólar Agro / Incentivo Exportador) active check
  const prevExportDollar = normalizeExportDollarState(current.exportDollar);
  const isExportDollarActive = prevExportDollar.remainingTurns > 0;
  const exportDollarInflowUsdM = isExportDollarActive ? estimateExportDollarInflowUsdM(current) : 0;
  const exportDollarPesosTrn = isExportDollarActive
    ? round2(
        safeClamp(
          (exportDollarInflowUsdM * current.officialFx * EXPORT_DOLLAR_FX_PREMIUM_MULTIPLIER) /
            1_000_000,
          0,
          120,
          0
        )
      )
    : 0;
  const exportDollarExportersDelta = isExportDollarActive ? 6 : 0;
  let exportDollarEvent: string | null = null;
  let nextExportDollar: ExportDollarState = { ...prevExportDollar };
  if (isExportDollarActive) {
    if (prevExportDollar.remainingTurns > 1) {
      nextExportDollar = {
        ...prevExportDollar,
        remainingTurns: prevExportDollar.remainingTurns - 1,
        lastInflowUsdM: exportDollarInflowUsdM,
      };
      exportDollarEvent = `Dólar Exportador Especial (Turno 1/2): liquidación extra de +${formatUsdM(exportDollarInflowUsdM)} (emisión asociada $${formatNumber(exportDollarPesosTrn, 2)} B).`;
    } else {
      nextExportDollar = {
        ...prevExportDollar,
        remainingTurns: 0,
        cooldownMonthsRemaining: EXPORT_DOLLAR_COOLDOWN_MONTHS,
        lastInflowUsdM: exportDollarInflowUsdM,
      };
      exportDollarEvent = `Dólar Exportador Especial (Turno 2/2 concluido): +${formatUsdM(exportDollarInflowUsdM)} ingresados; entra en enfriamiento de ${EXPORT_DOLLAR_COOLDOWN_MONTHS} meses.`;
    }
  } else if (prevExportDollar.cooldownMonthsRemaining > 0) {
    nextExportDollar = {
      ...prevExportDollar,
      cooldownMonthsRemaining: Math.max(0, prevExportDollar.cooldownMonthsRemaining - 1),
    };
  }

  // City Press Leak: if a leak is still 'pending' when closing the turn, apply its silence cost automatically
  const unresolvedPendingLeak =
    current.activeCityLeak && current.activeCityLeak.status === 'pending'
      ? current.activeCityLeak
      : null;
  const pendingLeakGapPp = unresolvedPendingLeak ? unresolvedPendingLeak.fxGapImpactPp : 0;
  const pendingLeakReservesUsdM = unresolvedPendingLeak ? unresolvedPendingLeak.reservesImpactUsdM : 0;
  const pendingLeakRemPp = unresolvedPendingLeak ? unresolvedPendingLeak.remImpactPp : 0;
  const pendingLeakCredPts = unresolvedPendingLeak ? unresolvedPendingLeak.credibilityImpactPts : 0;
  const pendingLeakBanksPts = unresolvedPendingLeak ? unresolvedPendingLeak.banksImpactPts : 0;

  // Electoral cycle check (Months 19-24 Legislative, Months 43-48 Presidential)
  const electoralCycle = getElectoralCycleState(current.month);
  // Pre-electoral portfolio dollarization: +15% to +25% pressure on FX gap
  const electoralDollarizationGapPp = electoralCycle.isPreElectoral
    ? round1(
        safeClamp(
          Math.max(4.5, current.fxGap * (electoralCycle.dollarizationPressurePct / 100)),
          4.5,
          24,
          5.5
        )
      )
    : 0;
  const electoralRolloverDrag = electoralCycle.isPreElectoral ? 0.12 : 0;
  const electoralReserveOutflowUsdM = electoralCycle.isPreElectoral ? -280 : 0;

  if (isCurrencyBoardActive) {
    // Rigid 1:1 Currency Board peg locks official FX at $1.00 until explicitly abandoned
    officialDevalPct = 0;
    nextFxGap = safeClamp(
      current.fxGap +
        (current.netReservesUsdM < 2000 ? 2.5 : 0.4) +
        safeShockGap * 0.4 -
        realRateDiffPct * 0.5,
      1.0,
      55.0,
      current.fxGap
    );
  } else if (effectiveRegime === 'free-float') {
    const unificationJump = current.fxGap * 0.55 + (currencyRunTriggered ? 18.0 : 0);
    const marketDrift = Math.max(
      -2,
      current.monthlyInflation * 0.85 - realRateDiffPct * 0.45 - (safeFxInt / 1000) * 1.2 + fedPressure * 0.4
    );
    officialDevalPct = safeClamp(unificationJump + marketDrift, -4, 72, 2);
    nextFxGap = safeClamp(
      current.fxGap * 0.2 +
        (currencyRunTriggered ? 14.0 : 0) +
        encajeMetrics.panicFxGapPressurePp * 0.45 +
        electoralDollarizationGapPp * 0.45 +
        Math.max(0, safeShockGap * 0.35) +
        Math.max(0, fedGapPressure * 0.4) +
        blackSwanGapPressurePp * 0.65 +
        archetypeGapPressurePp * 0.5 +
        laggedGapPressure * 0.3 -
        rofexSpec.gapReliefPp * 0.3,
      0.5,
      45,
      5
    );
  } else if (effectiveRegime === 'crawling-peg') {
    officialDevalPct = safeCrawlPct;
    const atrasoPressure = (current.monthlyInflation - officialDevalPct) * 1.35;
    // Devaluing with high gap (>60%) compresses the FX gap rapidly via denominator catch-up
    const highGapCompression =
      current.fxGap > 60 && officialDevalPct > current.monthlyInflation
        ? -(officialDevalPct - current.monthlyInflation) * 1.65
        : 0;
    const interventionEffect = -(safeFxInt < 0 ? Math.abs(safeFxInt) / 280 : -safeFxInt / 500);
    const fiscalGapShock = effectiveTreasuryAssistance ? 6.5 : -1.2;
    const rateEffect = -effectiveRealRateForCapital * 1.6;
    const itcrmGapPressure = current.itcrm < 80 ? (80 - current.itcrm) * 0.22 : 0;
    nextFxGap = safeClamp(
      current.fxGap +
        atrasoPressure +
        highGapCompression +
        interventionEffect +
        fiscalGapShock +
        rateEffect +
        laggedGapPressure +
        itcrmGapPressure +
        cepoTotalGapImpact +
        fedGapPressure +
        commoditiesGapImpact +
        blackSwanGapPressurePp +
        archetypeGapPressurePp +
        encajeMetrics.panicFxGapPressurePp +
        electoralDollarizationGapPp -
        rofexSpec.gapReliefPp +
        safeShockGap,
      2,
      240,
      current.fxGap
    );
  } else {
    officialDevalPct = safeClamp(current.monthlyInflation * 0.45, 0.5, 9, 2);
    const cepoGapPressure = (current.monthlyInflation - officialDevalPct) * 1.85 + 2.0;
    const interventionRelief = safeFxInt < 0 ? safeFxInt / 220 : safeFxInt / 450;
    const fiscalGapShock = effectiveTreasuryAssistance ? 9.0 : -0.8;
    const rateEffect = -effectiveRealRateForCapital * 1.4;
    const itcrmGapPressure = current.itcrm < 80 ? (80 - current.itcrm) * 0.28 : 0;
    nextFxGap = safeClamp(
      current.fxGap +
        cepoGapPressure +
        interventionRelief +
        fiscalGapShock +
        rateEffect +
        laggedGapPressure +
        itcrmGapPressure +
        cepoTotalGapImpact +
        fedGapPressure +
        commoditiesGapImpact +
        blackSwanGapPressurePp +
        archetypeGapPressurePp +
        encajeMetrics.panicFxGapPressurePp +
        electoralDollarizationGapPp -
        rofexSpec.gapReliefPp +
        safeShockGap,
      8,
      280,
      current.fxGap
    );
  }

  // Apply active Management Style FX correction risk & unresolved pending City Press Leak gap impact
  if (styleFxAnchorGapPp !== 0 || pendingLeakGapPp !== 0) {
    nextFxGap = safeClamp(nextFxGap + styleFxAnchorGapPp + pendingLeakGapPp, 0.5, 280, nextFxGap);
  }

  // Verify active 2-turn official denial commitments against this turn's policy decisions
  const denialCheck = checkDenialCommitmentViolations(
    current.activeDenialCommitments ?? [],
    policy,
    {
      officialDevalPct,
      prevCepoCount: countActiveCepoLayers(prevCepoLayers),
      nextCepoCount: countActiveCepoLayers(cepoLayers),
    }
  );
  const leakInconsistencyPenaltyPts = denialCheck.penaltyPts;
  if (leakInconsistencyPenaltyPts < 0) {
    nextFxGap = safeClamp(nextFxGap + 4.5, 0.5, 280, nextFxGap);
  }

  const nextOfficialFx = isCurrencyBoardActive
    ? 1.0
    : roundFx(
        safeClamp(current.officialFx * (1 + officialDevalPct / 100), 0.5, 1_000_000, current.officialFx)
      );

  // 2. ROFEX 3-Month Futures settlement & new contract issuance
  let rofexLossEmissionTrn = 0;
  let maturedRofexCount = 0;
  const survivingContracts: RofexContract[] = [];

  for (const contract of context.activeRofexContracts ?? []) {
    if (contract.maturityMonth <= nextMonth) {
      maturedRofexCount += 1;
      if (nextOfficialFx > contract.strikeFx) {
        const lossTrn = (contract.notionalUsdM * (nextOfficialFx - contract.strikeFx)) / 1_000_000;
        rofexLossEmissionTrn += safeClamp(lossTrn, 0, 250, 0);
      }
    } else {
      survivingContracts.push(contract);
    }
  }
  rofexLossEmissionTrn = round2(rofexLossEmissionTrn);

  if (policy.rofexIntervention !== 'none') {
    const impliedMonthlyCrawl =
      effectiveRegime === 'crawling-peg'
        ? safeCrawlPct
        : effectiveRegime === 'strict-controls'
          ? Math.min(4.5, current.monthlyInflation * 0.48)
          : Math.min(7.5, current.monthlyInflation * 0.72);
    const strikeFx = roundFx(
      safeClamp(
        current.officialFx * Math.pow(1 + impliedMonthlyCrawl / 100, 3),
        0.5,
        2_000_000,
        current.officialFx
      )
    );
    survivingContracts.push({
      id: `rofex-m${current.month}-${policy.rofexIntervention}`,
      issuedMonth: current.month,
      maturityMonth: current.month + 3,
      level: policy.rofexIntervention,
      notionalUsdM: rofexSpec.notionalUsdM,
      strikeFx,
    });
  }

  // 3. Endogenous interest emission, Rate Corridor, Maturity Wall surcharge & Sterilization Auction
  const corridorMetrics =
    policy.activeRepoRateTna !== undefined
      ? calculateRateCorridorMetrics(safeTna, policy.activeRepoRateTna)
      : null;
  const maturityWallSummary = current.maturityWall
    ? evaluateMaturityWall(current.maturityWall, current.month)
    : null;
  const maturityWallSurchargeTna = maturityWallSummary?.wallSurchargeTna ?? 0;

  const auctionMetrics = calculateSterilizationAuctionMetrics(current, {
    ...policy,
    policyRateTna: safeTna,
    fxInterventionUsdM: safeFxInt,
    sterilizationPct: safeSterilPct,
  });

  const effectiveRemuneratedTna = safeClamp(
    auctionMetrics.effectiveLetrasTna +
      maturityWallSurchargeTna +
      (corridorMetrics?.endogenousRateAdjustmentPct ?? 0),
    10,
    245,
    auctionMetrics.effectiveLetrasTna
  );
  const effectiveRemuneratedTem =
    maturityWallSurchargeTna !== 0 || (corridorMetrics?.endogenousRateAdjustmentPct ?? 0) !== 0
      ? tnaToTem(effectiveRemuneratedTna)
      : auctionMetrics.effectiveLetrasTem;

  const prevIndexedDebtTrn = current.maturityWall?.indexedLongTermDebtTrn ?? 0;
  const indexedDebtServiceTrn =
    current.maturityWall && prevIndexedDebtTrn > 0.05
      ? round2(
          safeClamp(
            prevIndexedDebtTrn *
              ((current.maturityWall.indexedType === 'dollar-linked'
                ? Math.max(0.4, officialDevalPct) * 0.52
                : Math.max(0.4, current.monthlyInflation) * 0.48) /
                100),
            0,
            120,
            0
          )
        )
      : 0;

  const endogenousEmissionTrn = round2(
    safeClamp(
      current.remuneratedLiabilitiesTrn * (effectiveRemuneratedTem / 100) + indexedDebtServiceTrn,
      0,
      500,
      0
    )
  );
  const currentDeficitNeed = round2(
    safeClamp(current.treasuryDeficitTrn + safeShockTreas, 0.1, 15.0, 0.8)
  );
  const fiscalEmissionTrn = effectiveTreasuryAssistance ? currentDeficitNeed : 0;

  const fxInterventionPesosTrn = round2(
    safeClamp((safeFxInt * current.officialFx) / 1_000_000, -100, 100, 0)
  );
  const sterilizationRate = safeSterilPct / 100;

  const totalFxPurchasePesosTrn = round2(
    (fxInterventionPesosTrn > 0 ? fxInterventionPesosTrn : 0) + exportDollarPesosTrn
  );
  const sterilizedLetrasTrn = auctionMetrics.actualSterilizedLetrasTrn;
  const directUnsterilizedFxTrn =
    totalFxPurchasePesosTrn > 0 ? round2(totalFxPurchasePesosTrn * (1 - sterilizationRate)) : 0;
  // Total unabsorbed liquid pesos (direct unsterilized FX & Export Dollar purchases + under-subscribed Letras auction leak)
  const unsterilizedPesosTrn = round2(directUnsterilizedFxTrn + auctionMetrics.auctionLeakedPesosTrn);

  const nextUnsterilizedLagQueueTrn = [
    ...(context.unsterilizedLagQueueTrn ?? []).slice(-1),
    unsterilizedPesosTrn,
  ];

  const encajeDelta = safeEncajes - current.reserveRequirementPct;
  const encajeLiquidityFactor = (safeEncajes - 20) * 0.04;
  const sterilizationFromEncajesTrn = round2(
    safeClamp(current.monetaryBaseTrn * (encajeDelta / 100) * 0.35, -30, 30, 0)
  );

  const baseRolloverPropensity = safeClamp(
    0.45 + realRateDiffPct * 0.04 + current.credibility / 250 - electoralRolloverDrag,
    0.12,
    0.92,
    0.55
  );
  const effectiveRolloverPropensity =
    auctionMetrics.strategy === 'absorb-quantity'
      ? safeClamp(Math.max(baseRolloverPropensity, 0.85 - electoralRolloverDrag * 0.5), 0.78, 0.96, 0.85)
      : safeClamp(baseRolloverPropensity * (auctionMetrics.rolloverPct / 100), 0.1, 0.92, 0.5);

  const netLiabilitiesFlowTrn =
    endogenousEmissionTrn * effectiveRolloverPropensity +
    sterilizedLetrasTrn -
    auctionMetrics.unrenewedStockLeakTrn -
    (realRateDiffPct < -2 && auctionMetrics.strategy !== 'absorb-quantity'
      ? current.remuneratedLiabilitiesTrn * 0.06
      : 0);

  const spotFxSaleAbsorptionTrn = fxInterventionPesosTrn < 0 ? fxInterventionPesosTrn * 0.85 : 0;
  const baseFlowTrn =
    endogenousEmissionTrn * (1 - effectiveRolloverPropensity) +
    fiscalEmissionTrn +
    rofexLossEmissionTrn +
    auctionMetrics.unrenewedStockLeakTrn +
    (totalFxPurchasePesosTrn - sterilizedLetrasTrn) +
    spotFxSaleAbsorptionTrn -
    sterilizationFromEncajesTrn;

  const nextMonetaryBaseTrn = round2(
    safeClamp(current.monetaryBaseTrn + baseFlowTrn, 2.0, 5000.0, current.monetaryBaseTrn)
  );
  const nextRemuneratedTrn = round2(
    safeClamp(
      current.remuneratedLiabilitiesTrn + netLiabilitiesFlowTrn,
      0.5,
      10000.0,
      current.remuneratedLiabilitiesTrn
    )
  );
  const nextTotalStockTrn = round2(nextMonetaryBaseTrn + nextRemuneratedTrn);
  const monetaryExpansionPct = safeClamp(
    ((nextTotalStockTrn - current.totalMonetaryStockTrn) / Math.max(1, current.totalMonetaryStockTrn)) *
      100,
    -40,
    120,
    0
  );

  // 4. Sector Crisis Triggers
  const bankRunActive = current.sectors.banks <= 0;
  const exporterStrikeActive = current.sectors.exporters <= 0;
  const ministryCrisisActive = current.sectors.economyMinistry <= 0;

  // 5. Net International Reserves evolution
  const gapLeakageUsdM =
    current.fxGap > 25 ? -Math.round((current.fxGap - 25) * 14) : Math.round((25 - current.fxGap) * 8);
  const realRateCapitalFlowUsdM = Math.round(
    safeClamp(effectiveRealRateForCapital * 55, -1200, 1200, 0)
  );
  const regimeReserveBonusUsdM =
    effectiveRegime === 'free-float' ? 240 : effectiveRegime === 'crawling-peg' ? 40 : -140;
  const unificationCapitalFlowUsdM = unifiedFloatBonusTriggered
    ? 420
    : currencyRunTriggered
      ? -900
      : 0;

  let itcrmReserveFlowUsdM = 0;
  if (current.itcrm < 80) {
    itcrmReserveFlowUsdM = -Math.round((80 - current.itcrm) * 32 + 220);
  } else if (current.itcrm > 120) {
    itcrmReserveFlowUsdM = Math.round((current.itcrm - 120) * 26 + 240);
  }

  // Black Swan reserve impacts:
  // - Sequía Histórica: -40% cut on commercial agro USD inflows (base USD 850M/mo + positive commodities/ITCRM agro flows)
  // - Devaluación Brasil: -USD 180M/mo bilateral trade drag while active
  // - Viento de Cola Financiero: +USD 480M/mo emerging-market capital inflows
  const baseAgroCommercialFlowUsdM =
    850 + Math.max(0, commoditiesReserveFlowUsdM) + Math.max(0, itcrmReserveFlowUsdM);
  const blackSwanReserveFlowUsdM =
    activeBlackSwan?.id === 'historic-drought'
      ? -Math.round(baseAgroCommercialFlowUsdM * 0.4)
      : activeBlackSwan?.id === 'brazil-devaluation'
        ? -180
        : activeBlackSwan?.id === 'financial-tailwind'
          ? 480
          : 0;

  // Scenario-specific reserve dynamics:
  // 1) Caja de Conversión (1:1 active): -USD 600M/month capital flight drain
  // 2) Súper Ciclo Phase 2 crash at Month 21: severe shock if Net Reserves <= USD 18.000M
  const currencyBoardDrainUsdM = isCurrencyBoardActive ? -600 : 0;
  let scenarioReserveShockUsdM = currencyBoardDrainUsdM;
  let scenarioGapShockPp = 0;
  let scenarioActivityShock = isCurrencyBoardActive && current.itcrm < 78 ? -0.45 : 0;
  let scenarioCredibilityDelta = 0;
  let nextCommodityCrashTriggered = Boolean(current.commodityCrashTriggered);
  let scenarioSpecialEvent: string | null = isCurrencyBoardActive
    ? 'Caja de Conversión vigente ($1,00 = USD 1,00): emisión sin respaldo prohibida y fuga estructural de -USD 600M/mes.'
    : null;

  if (isSuperCiclo && nextMonth >= 21 && !nextCommodityCrashTriggered) {
    nextCommodityCrashTriggered = true;
    if (current.netReservesUsdM <= 18000) {
      scenarioReserveShockUsdM -= 750;
      scenarioGapShockPp += 9.0;
      scenarioActivityShock -= 1.4;
      scenarioCredibilityDelta -= 5;
      scenarioSpecialEvent =
        'SHOCK EXTERNO SEVERO (Mes 21): Commodities se desploman a 78 pts con reservas ≤USD 18.000M (-USD 750M, +9 pp brecha, -1,4 pts actividad).';
    } else {
      scenarioCredibilityDelta += 2;
      scenarioSpecialEvent =
        'REVERSIÓN DE COMMODITIES (Mes 21 · 78 pts): tu colchón >USD 18.000M absorbió el derrumbe externo sin crisis cambiaria (+2 Cred.).';
    }
  } else if (isSuperCiclo && nextCommodityCrashTriggered && current.netReservesUsdM < 12000) {
    scenarioReserveShockUsdM -= 200;
  }

  if (scenarioGapShockPp !== 0) {
    nextFxGap = safeClamp(nextFxGap + scenarioGapShockPp, 0.5, 280, nextFxGap);
  }

  const sectorReserveDrainUsdM =
    (bankRunActive ? -750 : 0) +
    (exporterStrikeActive ? -850 : 0) +
    encajeMetrics.panicReserveDrainUsdM +
    electoralReserveOutflowUsdM +
    scenarioReserveShockUsdM;

  let nextNetReservesUsdM = Math.round(
    safeClamp(
      current.netReservesUsdM +
        safeFxInt +
        exportDollarInflowUsdM +
        pendingLeakReservesUsdM +
        safeShockRes +
        gapLeakageUsdM +
        realRateCapitalFlowUsdM +
        regimeReserveBonusUsdM +
        cepoTotalReservesUsdM +
        unificationCapitalFlowUsdM +
        fedReserveFlowUsdM +
        commoditiesReserveFlowUsdM +
        blackSwanReserveFlowUsdM +
        itcrmReserveFlowUsdM +
        sectorReserveDrainUsdM,
      -25000,
      120000,
      current.netReservesUsdM
    )
  );

  // Private USD deposit encajes erode during encaje panic and recover slowly when Net Reserves are positive
  const currentEncajesUsdM = current.usdDepositEncajesUsdM ?? BASE_USD_ENCAJES_USD_M;
  const nextUsdDepositEncajesUsdM = Math.round(
    safeClamp(
      encajeMetrics.isUsingEncajes
        ? currentEncajesUsdM - encajeMetrics.depositOutflowUsdM
        : nextNetReservesUsdM >= 0 && currentEncajesUsdM < BASE_USD_ENCAJES_USD_M
          ? Math.min(BASE_USD_ENCAJES_USD_M, currentEncajesUsdM + 160)
          : currentEncajesUsdM,
      2000,
      14000,
      BASE_USD_ENCAJES_USD_M
    )
  );
  const nextActiveSwapsUsdM = current.activeSwapsUsdM ?? 1500;
  const nextGrossReservesUsdM = Math.max(
    0,
    Math.round(nextNetReservesUsdM + nextUsdDepositEncajesUsdM + nextActiveSwapsUsdM)
  );

  let finalOfficialFx = nextOfficialFx;
  let anchorCredibilityDelta = 0;
  let anchorExportersDelta = 0;
  let anchorActivityDelta = 0;
  let anchorRemDelta = 0;
  let anchorInflationDelta = 0;
  let nominalAnchorEvent: string | null = null;
  let nextNominalAnchor: NominalAnchorState | undefined = current.nominalAnchor
    ? { ...current.nominalAnchor }
    : undefined;

  // Nominal Anchor Pre-Inflation Rules: Monetary Aggregates & FX Bands
  if (nextNominalAnchor) {
    if (nextNominalAnchor.regime === 'monetary-aggregates') {
      const capTrn = nextNominalAnchor.monetaryBaseCapTrn;
      if (nextMonetaryBaseTrn > capTrn) {
        const overshootPct = ((nextMonetaryBaseTrn - capTrn) / Math.max(2, capTrn)) * 100;
        const doubleGapPenalty = round1(safeClamp(Math.max(5.5, overshootPct * 2.2), 5.5, 28, 8));
        nextFxGap = safeClamp(nextFxGap + doubleGapPenalty, 1, 280, nextFxGap);
        anchorCredibilityDelta -= 4;
        anchorRemDelta += 0.45;
        nominalAnchorEvent = `Ancla Emisión Cero violada: Base Monetaria $${formatNumber(nextMonetaryBaseTrn, 2)}B superó tope $${formatNumber(capTrn, 2)}B (castigo 2x brecha +${formatNumber(doubleGapPenalty, 1)} pp, -4 Cred.).`;
      } else {
        nextFxGap = safeClamp(nextFxGap - 2.2, 0.5, 280, nextFxGap);
        nextNetReservesUsdM = Math.round(safeClamp(nextNetReservesUsdM + 160, -25000, 120000, nextNetReservesUsdM));
        anchorCredibilityDelta += 1;
        anchorRemDelta -= 0.35;
        nominalAnchorEvent = `Ancla Emisión Cero cumplida: Base Monetaria contenida en $${formatNumber(nextMonetaryBaseTrn, 2)}B (expectativas ancladas, +USD 160M flujos).`;
      }
      nextNominalAnchor = {
        ...nextNominalAnchor,
        monetaryBaseCapTrn: round2(nextMonetaryBaseTrn * 1.035),
        lastAnchorEvent: nominalAnchorEvent,
      };
    } else if (nextNominalAnchor.regime === 'fx-bands') {
      const bandCrawlPct = safeClamp(
        effectiveRegime === 'crawling-peg'
          ? safeCrawlPct
          : Math.max(1.0, current.monthlyInflation * 0.45),
        1.0,
        12.0,
        2.0
      );
      const nextBandFloor = roundFx(nextNominalAnchor.bandFloorFx * (1 + bandCrawlPct / 100));
      const nextBandCeiling = roundFx(nextNominalAnchor.bandCeilingFx * (1 + bandCrawlPct / 100));
      const impliedSpotStressFx = Math.max(
        finalOfficialFx,
        finalOfficialFx * (1 + Math.max(0, nextFxGap - 30) * 0.004)
      );

      if (!isCurrencyBoardActive && impliedSpotStressFx >= nextBandCeiling) {
        const overshootPct = ((impliedSpotStressFx - nextBandCeiling) / Math.max(0.5, nextBandCeiling)) * 100;
        const forcedDefenseUsdM = Math.round(safeClamp(650 + overshootPct * 180, 650, 2400, 900));
        if (nextNetReservesUsdM - forcedDefenseUsdM < -4500) {
          // Band Broken: Severe currency run!
          nextNetReservesUsdM = Math.round(
            safeClamp(nextNetReservesUsdM - 850, -25000, 120000, nextNetReservesUsdM)
          );
          nextFxGap = safeClamp(nextFxGap + 16.0, 1, 280, nextFxGap);
          anchorInflationDelta += 2.4;
          anchorCredibilityDelta -= 10;
          anchorRemDelta += 1.2;
          finalOfficialFx = roundFx(safeClamp(nextBandCeiling * 1.14, 0.5, 1_000_000, finalOfficialFx));
          nominalAnchorEvent = `RUPTURA DE BANDA CAMBIARIA: sin reservas para defender el techo ($${formatNumber(nextBandCeiling, nextBandCeiling < 20 ? 2 : 0)}), estalla corrida (+16 pp brecha, -10 Cred.).`;
          nextNominalAnchor = {
            ...nextNominalAnchor,
            bandFloorFx: roundFx(finalOfficialFx * 0.92),
            bandCeilingFx: roundFx(finalOfficialFx * 1.12),
            bandBroken: true,
            lastAnchorEvent: nominalAnchorEvent,
          };
        } else {
          // Defend ceiling with forced reserve sale
          nextNetReservesUsdM = Math.round(
            safeClamp(nextNetReservesUsdM - forcedDefenseUsdM, -25000, 120000, nextNetReservesUsdM)
          );
          finalOfficialFx = Math.min(finalOfficialFx, nextBandCeiling);
          nextFxGap = safeClamp(nextFxGap - 1.5, 0.5, 280, nextFxGap);
          nominalAnchorEvent = `Defensa del Techo Cambiario ($${formatNumber(nextBandCeiling, nextBandCeiling < 20 ? 2 : 0)}): el BCRA vendió USD ${forcedDefenseUsdM.toLocaleString('es-AR')}M para sostener la banda.`;
          nextNominalAnchor = {
            ...nextNominalAnchor,
            bandFloorFx: nextBandFloor,
            bandCeilingFx: nextBandCeiling,
            bandBroken: false,
            lastAnchorEvent: nominalAnchorEvent,
          };
        }
      } else {
        // Inside band: no forced intervention + exporter/importer predictability bonus
        anchorExportersDelta += 4;
        anchorActivityDelta += 0.25;
        anchorCredibilityDelta += 1;
        nominalAnchorEvent = `Flotación dentro de Banda ($${formatNumber(nextBandFloor, nextBandFloor < 20 ? 2 : 0)}–$${formatNumber(nextBandCeiling, nextBandCeiling < 20 ? 2 : 0)}): sin intervención forzosa y bono de previsibilidad comercial.`;
        nextNominalAnchor = {
          ...nextNominalAnchor,
          bandFloorFx: nextBandFloor,
          bandCeilingFx: nextBandCeiling,
          bandBroken: false,
          lastAnchorEvent: nominalAnchorEvent,
        };
      }
    } else if (nextNominalAnchor.regime === 'inflation-targeting' && nextNominalAnchor.inflationHitStreak >= 1) {
      // Sustained Inflation Targeting reduces inflation inertia
      anchorInflationDelta -= 0.35;
    }
  }

  if (bankRunActive) {
    nextFxGap = safeClamp(nextFxGap + 9.0, 1, 280, nextFxGap);
  }
  const nextFinancialFx = roundFx(
    safeClamp(finalOfficialFx * (1 + nextFxGap / 100), finalOfficialFx, 4_000_000, finalOfficialFx)
  );
  // Dynamic Pass-Through based on pre-devaluation FX gap (20-30% when gap > 60%, 65-85% when gap < 15% or unified)
  const fxPassThroughPct = round2(
    safeClamp(
      officialDevalPct * passThroughInfo.rate + Math.max(0, nextFxGap - current.fxGap) * 0.08,
      -3,
      30,
      0
    )
  );

  // 6. Monthly Inflation Base Dynamics
  const inertiaComponent = current.monthlyInflation * 0.76;
  const monetaryPressure = Math.max(-1.2, (monetaryExpansionPct - 1.5) * 0.22);
  const fiscalPressure = effectiveTreasuryAssistance
    ? safeClamp((fiscalEmissionTrn / Math.max(5, current.monetaryBaseTrn)) * 18, 0, 12, 1.5)
    : -0.25;
  const rofexEmissionInflation =
    rofexLossEmissionTrn > 0
      ? safeClamp((rofexLossEmissionTrn / Math.max(5, current.monetaryBaseTrn)) * 16, 0, 12, 0)
      : 0;
  const itcrmInflationPressure =
    current.itcrm > 120 ? Math.min(1.0, (current.itcrm - 120) * 0.03 + 0.3) : 0;
  const hawkRateBrakeMultiplier =
    presidentArchetype === 'monetary-hawk' && realRateDiffPct > 0 ? 1.2 : 1.0;
  const rateBrake = realRateDiffPct * 0.26 * hawkRateBrakeMultiplier;
  const encajeBrake = encajeLiquidityFactor * 0.45;
  const credibilityAnchor = (current.credibility - 45) * 0.018;

  const baseMonthlyInflation = safeClamp(
    inertiaComponent +
      monetaryPressure +
      fiscalPressure +
      rofexEmissionInflation +
      laggedInflationPressure +
      itcrmInflationPressure +
      cepoImportInflationPp +
      fxPassThroughPct +
      anchorInflationDelta -
      rateBrake -
      encajeBrake -
      credibilityAnchor +
      safeShockInf,
    0.2,
    45.0,
    current.monthlyInflation
  );

  const roundedMonthlyInflation = round1(baseMonthlyInflation);

  // Nominal Anchor Post-Inflation Evaluation: Inflation Targeting
  if (nextNominalAnchor && nextNominalAnchor.regime === 'inflation-targeting') {
    const targetPct = nextNominalAnchor.inflationTargetMonthlyPct;
    if (roundedMonthlyInflation <= targetPct) {
      const nextHitStreak = nextNominalAnchor.inflationHitStreak + 1;
      if (nextHitStreak % 3 === 0) {
        anchorCredibilityDelta += 3;
        anchorRemDelta -= 0.35;
        nominalAnchorEvent = `Meta de Inflación trimestral cumplida (3 meses ≤ ${formatNumber(targetPct, 1)}%): +3 pts Credibilidad y menor inercia inflacionaria.`;
      } else {
        nominalAnchorEvent = `Meta de Inflación cumplida (IPC ${formatNumber(roundedMonthlyInflation, 1)}% ≤ ${formatNumber(targetPct, 1)}% · racha ${nextHitStreak % 3}/3 para bono trimestral).`;
      }
      nextNominalAnchor = {
        ...nextNominalAnchor,
        inflationHitStreak: nextHitStreak,
        inflationMissStreak: 0,
        inflationTargetMonthlyPct: round1(Math.max(1.2, targetPct - 0.3)),
        lastAnchorEvent: nominalAnchorEvent,
      };
    } else {
      const nextMissStreak = nextNominalAnchor.inflationMissStreak + 1;
      if (nextMissStreak >= 2) {
        anchorCredibilityDelta -= 6;
        anchorRemDelta += 0.4;
        nominalAnchorEvent = `Desvío reiterado en Metas de Inflación (${nextMissStreak} meses arriba de ${formatNumber(targetPct, 1)}%): -6 pts Credibilidad.`;
      } else {
        nominalAnchorEvent = `Alerta en Metas de Inflación: IPC ${formatNumber(roundedMonthlyInflation, 1)}% superó la meta ${formatNumber(targetPct, 1)}% (1er mes de desvío).`;
      }
      nextNominalAnchor = {
        ...nextNominalAnchor,
        inflationHitStreak: 0,
        inflationMissStreak: nextMissStreak,
        inflationTargetMonthlyPct: round1(Math.max(1.2, targetPct - 0.2)),
        lastAnchorEvent: nominalAnchorEvent,
      };
    }
  }

  // Advance 6-month Maturity Wall if active
  const nextMaturityWall: MaturityWallState | undefined = current.maturityWall
    ? advanceMaturityWall(
        current.maturityWall,
        sterilizedLetrasTrn,
        nextRemuneratedTrn,
        roundedMonthlyInflation,
        officialDevalPct
      ).nextWall
    : undefined;

  // Build factor-by-factor outcome breakdown ("¿Por qué cambió?")
  const rawInflationFactors: FactorContribution[] = [
    {
      label: 'Tasa real y encajes',
      value: round2(-rateBrake - encajeBrake),
      unit: 'pp',
    },
    {
      label: 'Emisión monetaria, fiscal y ROFEX',
      value: round2(monetaryPressure + fiscalPressure + rofexEmissionInflation + laggedInflationPressure),
      unit: 'pp',
    },
    {
      label: currencyRunTriggered
        ? `Corrida cambiaria (Pass-Through ${passThroughInfo.ratePct}%)`
        : cepoImportInflationPp > 0
          ? `Pass-Through ${passThroughInfo.ratePct}% y cupos SIRA`
          : `Traslado cambiario (Pass-Through ${passThroughInfo.ratePct}%)`,
      value: round2(fxPassThroughPct + itcrmInflationPressure + cepoImportInflationPp),
      unit: 'pp',
    },
    {
      label: 'Inercia y ancla de credibilidad',
      value: round2(-current.monthlyInflation * 0.24 - credibilityAnchor),
      unit: 'pp',
    },
    {
      label: 'Shock del escenario',
      value: round2(safeShockInf),
      unit: 'pp',
    },
  ];
  const inflationFactors = rawInflationFactors.filter((f) => Math.abs(f.value) >= 0.05);

  const rawReservesFactors: FactorContribution[] = [
    {
      label: 'Intervención en el MULC',
      value: Math.round(safeFxInt),
      unit: 'USD M',
    },
    ...(exportDollarInflowUsdM > 0
      ? [
          {
            label: 'Dólar Exportador Especial',
            value: Math.round(exportDollarInflowUsdM),
            unit: 'USD M' as const,
          },
        ]
      : []),
    ...(pendingLeakReservesUsdM !== 0
      ? [
          {
            label: 'Filtración en la City (silencio)',
            value: Math.round(pendingLeakReservesUsdM),
            unit: 'USD M' as const,
          },
        ]
      : []),
    {
      label: 'Brecha cambiaria e ITCRM',
      value: Math.round(gapLeakageUsdM + itcrmReserveFlowUsdM),
      unit: 'USD M',
    },
    {
      label: currencyRunTriggered
        ? 'Corrida cambiaria (unificación sin respaldo)'
        : unifiedFloatBonusTriggered
          ? 'Flujos por Flotación Libre Unificada'
          : 'Tasa real y régimen cambiario',
      value: Math.round(realRateCapitalFlowUsdM + regimeReserveBonusUsdM + unificationCapitalFlowUsdM),
      unit: 'USD M',
    },
    {
      label: 'Capas del cepo cambiario',
      value: Math.round(cepoTotalReservesUsdM),
      unit: 'USD M',
    },
    {
      label: 'Entorno global (Fed y Commodities)',
      value: Math.round(fedReserveFlowUsdM + commoditiesReserveFlowUsdM),
      unit: 'USD M',
    },
    ...(activeBlackSwan && blackSwanReserveFlowUsdM !== 0
      ? [
          {
            label: `Cisne Negro: ${activeBlackSwan.shortLabel}`,
            value: Math.round(blackSwanReserveFlowUsdM),
            unit: 'USD M' as const,
          },
        ]
      : []),
    {
      label: encajeMetrics.isUsingEncajes
        ? 'Shock externo y fuga por uso de encajes'
        : 'Shock externo / crisis sectorial',
      value: Math.round(safeShockRes + sectorReserveDrainUsdM),
      unit: 'USD M',
    },
  ];
  const reservesFactors = rawReservesFactors.filter((f) => Math.abs(f.value) >= 10);

  const lastTurnBreakdown: TurnOutcomeBreakdown = {
    inflationDeltaPp: round1(roundedMonthlyInflation - current.monthlyInflation),
    inflationFactors:
      inflationFactors.length > 0
        ? inflationFactors
        : [{ label: 'Equilibrio monetario', value: 0, unit: 'pp' }],
    reservesDeltaUsdM: nextNetReservesUsdM - current.netReservesUsdM,
    reservesFactors:
      reservesFactors.length > 0
        ? reservesFactors
        : [{ label: 'Flujo neto equilibrado', value: 0, unit: 'USD M' }],
  };

  // 7. ITCRM update (includes -10 pts immediate shock on Brazil Devaluation onset)
  const brazilItcrmShockPts =
    activeBlackSwan?.id === 'brazil-devaluation'
      ? activeBlackSwan.justTriggered
        ? -10.0
        : -1.2
      : 0;
  const rawNextItcrm =
    current.itcrm *
      (((1 + officialDevalPct / 100) * 1.002) / Math.max(0.5, 1 + roundedMonthlyInflation / 100)) +
    brazilItcrmShockPts;
  const nextItcrm = round1(safeClamp(rawNextItcrm, 45, 190, current.itcrm));

  // Dutch Disease check in "Súper Ciclo de Commodities" (Phase 1, ITCRM < 75)
  const dutchDiseaseActive = isSuperCiclo && nextMonth <= 20 && nextItcrm < 75;
  const dutchDiseaseActivityDrag = dutchDiseaseActive ? -1.2 : 0;
  const dutchDiseaseMinistryPenalty = dutchDiseaseActive ? -8 : 0;
  if (dutchDiseaseActive && !scenarioSpecialEvent) {
    scenarioSpecialEvent = `ENFERMEDAD HOLANDESA (ITCRM ${formatNumber(nextItcrm, 1)} < 75): apreciación cambiaria golpea la industria (-1,2 pts actividad) y enoja al Ministro Desarrollista (-8 pts).`;
  }

  // 8. Economic Activity Index (Base 100)
  const archetypeActivityRateMultiplier =
    presidentArchetype === 'monetary-hawk'
      ? 1.25
      : presidentArchetype === 'developmentalist'
        ? 0.72
        : 1.0;
  const hawkRateHikeExtraDrag =
    presidentArchetype === 'monetary-hawk' && safeTna > current.policyRateTna
      ? -Math.min(0.65, (safeTna - current.policyRateTna) * 0.02)
      : 0;
  const rateActivityDrag =
    (realRateDiffPct > 0
      ? -realRateDiffPct * 0.28 * archetypeActivityRateMultiplier
      : Math.min(0.6, Math.abs(realRateDiffPct) * 0.1)) + hawkRateHikeExtraDrag;
  const encajeActivityDrag = -(safeEncajes - 20) * 0.035;
  const devalActivityDrag = officialDevalPct > 12 ? -(officialDevalPct - 12) * 0.08 : 0;
  const stabilityRecovery =
    roundedMonthlyInflation < 3.0 && nextFxGap < 20 && !isCurrencyBoardActive
      ? 0.55
      : roundedMonthlyInflation > 10
        ? -0.65
        : 0;
  const fiscalStimulusShortTerm = effectiveTreasuryAssistance ? 0.25 : -0.1;
  const bankRunActivityDrag = bankRunActive ? -1.8 : 0;

  const nextActivityIndex = round1(
    safeClamp(
      current.activityIndex +
        rateActivityDrag +
        encajeActivityDrag +
        devalActivityDrag +
        cepoImportActivityDrag +
        stabilityRecovery +
        fiscalStimulusShortTerm +
        bankRunActivityDrag +
        anchorActivityDelta +
        scenarioActivityShock +
        dutchDiseaseActivityDrag +
        (corridorMetrics?.activityVolatilityDrag ?? 0) +
        safeShockAct,
      62.0,
      125.0,
      current.activityIndex
    )
  );

  // 9. Quarterly Liquidity Agreement (IMF Mission & Waiver vs Bank Repo)
  let nextActiveAgreement: LiquidityAgreement | null = context.activeAgreement
    ? { ...context.activeAgreement }
    : null;
  let agreementEvent: string | null = null;
  let agreementCredibilityDelta = 0;
  let triggeredImfAudit: ImfAuditEvent | null = null;
  let nextGrossReservesFinalUsdM = nextGrossReservesUsdM;

  if (nextActiveAgreement) {
    if (nextActiveAgreement.type === 'imf-facility') {
      const emittedThisQuarter =
        Boolean(nextActiveAgreement.treasuryEmittedThisQuarter) || policy.treasuryAssistance;
      nextActiveAgreement.treasuryEmittedThisQuarter = emittedThisQuarter;

      const isAuditMonth = nextMonth >= nextActiveAgreement.targetMonth;
      if (isAuditMonth) {
        const targetReserves =
          nextActiveAgreement.targetNetReservesUsdM ??
          (nextActiveAgreement.quarterStartReservesUsdM ?? current.netReservesUsdM) +
            DEFAULT_IMF_QUARTERLY_RESERVE_GAIN_USD_M;
        const scheduledDisbursement =
          nextActiveAgreement.quarterlyDisbursementUsdM ?? DEFAULT_IMF_QUARTERLY_DISBURSEMENT_USD_M;
        const reservesMet = nextNetReservesUsdM >= targetReserves;
        const zeroEmissionMet = !emittedThisQuarter;
        const realRateTargetRequired = Boolean(nextActiveAgreement.requirePositiveRealRate);
        const realRateMet = !realRateTargetRequired || realRateDiffPct >= 0;

        if (reservesMet && zeroEmissionMet && realRateMet) {
          // Targets Met: Automatic approval + scheduled disbursement enters Gross & Net Reserves + +5 Credibility
          nextNetReservesUsdM = Math.round(
            safeClamp(nextNetReservesUsdM + scheduledDisbursement, -25000, 120000, nextNetReservesUsdM)
          );
          nextGrossReservesFinalUsdM = Math.max(
            0,
            Math.round(nextNetReservesUsdM + nextUsdDepositEncajesUsdM + nextActiveSwapsUsdM)
          );
          agreementCredibilityDelta = 5;
          const nextAuditMonth = nextMonth + 3;
          const nextTargetGain =
            presidentArchetype === 'pragmatic-desk' ? 1050 : DEFAULT_IMF_QUARTERLY_RESERVE_GAIN_USD_M;
          const nextTargetReserves = nextNetReservesUsdM + nextTargetGain;
          const reviewsPassed = (nextActiveAgreement.reviewsPassed ?? 0) + 1;
          nextActiveAgreement = {
            ...nextActiveAgreement,
            targetMonth: nextAuditMonth,
            quarterStartReservesUsdM: nextNetReservesUsdM,
            quarterlyReserveGainTargetUsdM: nextTargetGain,
            targetNetReservesUsdM: nextTargetReserves,
            treasuryEmittedThisQuarter: false,
            requirePositiveRealRate: false,
            reviewsPassed,
            targetDescription: `Auditoría Mes ${nextAuditMonth}: acumular +USD ${nextTargetGain.toLocaleString('es-AR')}M netos${presidentArchetype === 'pragmatic-desk' ? ' (meta exigente FMI)' : ''} (meta: ${formatUsdM(nextTargetReserves)}) y cero emisión al Tesoro`,
          };
          agreementEvent = `Misión FMI aprobada (Revisión #${reviewsPassed}): metas cumplidas. Ingresan +${formatUsdM(scheduledDisbursement)} a reservas y +5 pts de credibilidad.`;
        } else {
          // Targets Missed: Trigger interactive Waiver / Suspension modal (do NOT auto-cancel)
          const missedReasons: string[] = [];
          if (!reservesMet) {
            missedReasons.push(
              `Meta de reservas netas incumplida (${formatUsdM(nextNetReservesUsdM)} vs. meta ${formatUsdM(targetReserves)}).`
            );
          }
          if (!zeroEmissionMet) {
            missedReasons.push('Se registró emisión monetaria al Tesoro durante el trimestre auditado.');
          }
          if (!realRateMet) {
            missedReasons.push(
              `Tasa real mensual negativa (${formatNumber(realRateDiffPct, 2)} pp) bajo condicionalidad endurecida de Waiver.`
            );
          }

          const waiversUsed = Math.max(
            context.imfWaiversUsed ?? 0,
            nextActiveAgreement.waiversUsed ?? 0
          );
          triggeredImfAudit = {
            month: nextMonth,
            dateLabel: formatMandateDate(nextMonth),
            agreementId: nextActiveAgreement.id,
            agreementName: nextActiveAgreement.name,
            scheduledDisbursementUsdM: scheduledDisbursement,
            waiverDisbursementUsdM: Math.round(scheduledDisbursement * 0.7),
            waiversUsed,
            maxWaivers: MAX_IMF_WAIVERS,
            reservesTargetUsdM: targetReserves,
            actualReservesUsdM: nextNetReservesUsdM,
            reservesMet,
            zeroEmissionMet,
            realRateTargetRequired,
            realRateMet,
            missedReasons,
          };
          agreementEvent = `Misión FMI (${formatMandateDate(nextMonth)}): desvío detectado en metas trimestrales — negociación de Waiver abierta.`;
        }
      }
    } else {
      // Bank Repo: original strict immediate rule preserved
      if (nextActiveAgreement.requireZeroTreasuryEmission && policy.treasuryAssistance) {
        agreementCredibilityDelta = -20;
        agreementEvent = `Incumplimiento del ${nextActiveAgreement.name}: se emitió para el Tesoro. Cae el acuerdo (-20 pts credibilidad).`;
        nextActiveAgreement = null;
      } else if (nextMonth >= nextActiveAgreement.targetMonth) {
        if (nextActiveAgreement.targetNetReservesUsdM !== undefined) {
          if (nextNetReservesUsdM >= nextActiveAgreement.targetNetReservesUsdM) {
            agreementCredibilityDelta = 6;
            agreementEvent = `Meta trimestral cumplida (${nextActiveAgreement.name}): el directorio internacional aprueba la revisión (+6 pts credibilidad).`;
          } else {
            agreementCredibilityDelta = -20;
            agreementEvent = `Incumplimiento de meta de reservas (${nextActiveAgreement.name}): se suspende el acuerdo y se desploma la credibilidad (-20 pts).`;
          }
        } else if (nextActiveAgreement.requireZeroTreasuryEmission) {
          agreementCredibilityDelta = 5;
          agreementEvent = `Meta trimestral cumplida (${nextActiveAgreement.name}): disciplina monetaria verificada por los bancos (+5 pts credibilidad).`;
        }
        nextActiveAgreement = null;
      }
    }
  }

  // 10. Dynamic Economy Minister Profile & Sector Pressure Triangle dynamics
  const tnaJump = Math.abs(safeTna - current.policyRateTna);
  const encajeJump = Math.abs(safeEncajes - current.reserveRequirementPct);
  const currentMinister = normalizeMinisterState(current.minister);
  const activityDrop = Math.max(0, current.activityIndex - nextActivityIndex);

  let ministryDelta = 0;
  let activityPenaltyComponent = 0;
  let orthodoxFiscalSupportActive = false;

  if (currentMinister.profile === 'orthodox-fiscal') {
    // Ortodoxo Fiscalista: demands zero Treasury emission and positive real rates
    if (policy.treasuryAssistance) {
      ministryDelta -= 16;
    } else {
      ministryDelta += 7;
    }
    if (realRateDiffPct >= 0) {
      ministryDelta += 5;
    } else {
      ministryDelta -= 8;
    }
    if (safeTna < current.policyRateTna - 5 && current.monthlyInflation > 2.5) {
      ministryDelta -= 5;
    }
    if (nextActivityIndex < 90) {
      activityPenaltyComponent -= 5;
    }
    if (!policy.treasuryAssistance && realRateDiffPct >= 0) {
      orthodoxFiscalSupportActive = true;
    }
  } else if (currentMinister.profile === 'pro-consumption') {
    // Desarrollista Pro-Consumo: prioritizes activity (>95), cheap credit, and public works financing
    if (policy.treasuryAssistance) {
      ministryDelta += 12;
    } else {
      ministryDelta -= 8;
    }
    if (realRateDiffPct > 2.0) ministryDelta -= 6;
    else if (realRateDiffPct <= 0.5) ministryDelta += 4;
    if (safeEncajes > 30) ministryDelta -= 4;
    if (nextActivityIndex < 95) {
      activityPenaltyComponent -= Math.round(11 + (95 - nextActivityIndex) * 1.5);
    } else if (nextActivityIndex >= 98) {
      ministryDelta += 5;
    }
  } else {
    // Pragmático / Emergencia: tolerates tough measures in crisis, demands tangible results within 6 months
    const acuteCrisis = current.monthlyInflation > 8 || current.fxGap > 40;
    if (acuteCrisis) {
      // Tolerates tough stabilization measures during acute crisis
      ministryDelta += !policy.treasuryAssistance && realRateDiffPct >= 0 ? 4 : -4;
    } else {
      ministryDelta += policy.treasuryAssistance ? 6 : -4;
    }
    if (nextFxGap - current.fxGap > 5) {
      ministryDelta -= 7;
    } else if (nextFxGap < current.fxGap - 2) {
      ministryDelta += 4;
    }
    if (nextActivityIndex < 92) {
      activityPenaltyComponent -= 8;
    } else if (nextActivityIndex >= 97) {
      ministryDelta += 3;
    }
    // 6-month results horizon
    if (currentMinister.monthsInOffice >= 6) {
      const resultsDelivered =
        roundedMonthlyInflation < 5.5 && nextFxGap < 35 && nextActivityIndex >= 93;
      if (!resultsDelivered) {
        ministryDelta -= 12;
      } else {
        ministryDelta += 4;
      }
    }
  }

  // Pre-electoral double political pressure: 2x penalty on activity drops + penalty on abrupt FX jumps
  if (electoralCycle.isPreElectoral) {
    if (activityDrop > 0.2) {
      activityPenaltyComponent -= Math.round(activityDrop * 4);
    }
    activityPenaltyComponent = activityPenaltyComponent * 2;
    if (officialDevalPct > 5.0) {
      ministryDelta -= Math.round(8 + (officialDevalPct - 5.0) * 1.2);
    }
  }
  ministryDelta += activityPenaltyComponent + dutchDiseaseMinistryPenalty;

  // Electoral Result (Months 24 Legislative & Month 48 Presidential)
  let electionOutcome: ElectionOutcome | null = null;
  if (electoralCycle.isElectionMonth && electoralCycle.electionType) {
    electionOutcome = evaluateElectionOutcome(
      {
        month: current.month,
        dateLabel: current.dateLabel,
        monthlyInflation: roundedMonthlyInflation,
        activityIndex: nextActivityIndex,
        fxGap: round1(nextFxGap),
        officialDevalPct: round2(officialDevalPct),
      },
      electoralCycle.electionType
    );
    ministryDelta += electionOutcome.ministryAlignmentDelta;
  }

  let banksDelta =
    encajeMetrics.banksPenaltyPts + (corridorMetrics?.banksDeltaPts ?? 0) + pendingLeakBanksPts;
  if (safeEncajes > 40) {
    banksDelta -= Math.round(9 + (safeEncajes - 40) * 0.45);
  } else if (safeEncajes <= 30) {
    banksDelta += 3;
  }
  if (encajeJump >= 10 || tnaJump >= 30) {
    banksDelta -= 9;
  }
  if (realRateDiffPct >= 0 && safeEncajes <= 35) {
    banksDelta += 3;
  }
  if (effectiveRegime === 'strict-controls' && nextFxGap > 90) {
    banksDelta -= 4;
  }

  let exportersDelta =
    commoditiesExporterDelta + anchorExportersDelta + exportDollarExportersDelta;
  if (nextItcrm < 85) {
    exportersDelta -= Math.round(8 + (85 - nextItcrm) * 0.45);
  } else if (nextItcrm >= 105) {
    exportersDelta += 6;
  } else {
    exportersDelta += 2;
  }
  if (nextFxGap > 50) {
    exportersDelta -= Math.round(7 + (nextFxGap - 50) * 0.14);
  } else if (nextFxGap < 20) {
    exportersDelta += 5;
  }
  if (effectiveRegime === 'free-float') {
    exportersDelta += 6;
  }
  if (cepoLayers.importQuotas) {
    exportersDelta -= 2;
  }

  const prevZeroCredibilityStreak =
    current.credibility <= 0
      ? Math.max(1, current.consecutiveZeroCredibilityMonths ?? 1)
      : 0;
  const prevZeroMinistryStreak =
    current.sectors.economyMinistry <= 0
      ? Math.max(1, current.consecutiveZeroMinistryMonths ?? 1)
      : 0;

  let nextMinistryAlignment = Math.round(
    safeClamp(current.sectors.economyMinistry + ministryDelta, 0, 100, 50)
  );
  const rawNextZeroMinistryStreak =
    nextMinistryAlignment <= 0 ? prevZeroMinistryStreak + 1 : 0;

  // Cabinet Replacement check:
  // Triggered when Minister alignment stays < 15% for 2 consecutive months
  // OR acute stagflation (Activity < 88 AND Monthly Inflation > 12%),
  // unless the Economy Ministry relationship has already hit 0% for 2 consecutive months (total rupture).
  const nextLowAlignmentStreak =
    nextMinistryAlignment < 15 ? currentMinister.lowAlignmentStreak + 1 : 0;
  const stagflationTrigger = nextActivityIndex < 88 && roundedMonthlyInflation > 12;
  let nextMinister: EconomyMinisterState = {
    ...currentMinister,
    lowAlignmentStreak: nextLowAlignmentStreak,
    monthsInOffice: currentMinister.monthsInOffice + 1,
  };
  let cabinetChangeHeadline: string | null = null;

  if (
    rawNextZeroMinistryStreak < CONSECUTIVE_ZERO_DISMISSAL_MONTHS &&
    (nextLowAlignmentStreak >= 2 || stagflationTrigger)
  ) {
    const replacement = selectReplacementMinister(currentMinister, {
      monthlyInflation: roundedMonthlyInflation,
      activityIndex: nextActivityIndex,
      fxGap: round1(nextFxGap),
    });
    const reasonLabel = stagflationTrigger
      ? `estanflación aguda (Actividad ${formatNumber(nextActivityIndex, 1)} e IPC ${formatNumber(roundedMonthlyInflation, 1)}%)`
      : 'ruptura de sintonía (<15% por 2 meses seguidos)';
    nextMinister = replacement;
    nextMinistryAlignment = 50;
    cabinetChangeHeadline = `CAMBIO DE GABINETE · Sale ${currentMinister.name} por ${reasonLabel}; asume ${replacement.name} (${replacement.profileLabel}) con sintonía reiniciada en 50%.`;
  }

  const nextSectors: SectorRelations = {
    economyMinistry: nextMinistryAlignment,
    banks: Math.round(safeClamp(current.sectors.banks + banksDelta, 0, 100, 50)),
    exporters: Math.round(safeClamp(current.sectors.exporters + exportersDelta, 0, 100, 50)),
  };
  const nextZeroMinistryStreak =
    nextSectors.economyMinistry <= 0 ? rawNextZeroMinistryStreak : 0;

  // 11. Base Credibility & Political Tension
  let baseCredibilityDelta =
    agreementCredibilityDelta +
    cepoRetailCredibilityDelta +
    anchorCredibilityDelta +
    scenarioCredibilityDelta +
    pendingLeakCredPts +
    leakInconsistencyPenaltyPts +
    (electionOutcome ? electionOutcome.credibilityDelta : 0);
  if (unifiedFloatBonusTriggered) baseCredibilityDelta += 15;
  if (currencyRunTriggered) baseCredibilityDelta -= 10;
  if (effectiveTreasuryAssistance) baseCredibilityDelta -= 6;
  else baseCredibilityDelta += 2;
  if (realRateDiffPct >= 0.5) baseCredibilityDelta += 1;
  if (realRateDiffPct < -3.0) baseCredibilityDelta -= 3;
  if (orthodoxFiscalSupportActive) baseCredibilityDelta += 1;
  if (nextNetReservesUsdM < -6000) baseCredibilityDelta -= 2;
  if (rofexLossEmissionTrn >= 1.0) baseCredibilityDelta -= 4;
  if (ministryCrisisActive || nextSectors.economyMinistry <= 0) {
    baseCredibilityDelta -= 7;
  }
  if (isHotSeat) {
    // Silla Caliente: every decision counts double (2x) on market expectations & credibility
    baseCredibilityDelta = Math.round(safeClamp(baseCredibilityDelta * 2, -24, 24, baseCredibilityDelta));
  }

  const nextCredibility = Math.round(
    safeClamp(current.credibility + baseCredibilityDelta, 0, 100, current.credibility)
  );
  const nextPoliticalTension = Math.round(safeClamp(100 - nextSectors.economyMinistry, 5, 100, 50));

  // 12. REM 3-Month Market Inflation Expectation
  const orthodoxRemRelief = orthodoxFiscalSupportActive ? 0.35 : 0;
  const leakInconsistencyRemShock = leakInconsistencyPenaltyPts < 0 ? 0.6 : 0;
  const baseRem3m = round1(
    safeClamp(
      roundedMonthlyInflation * 0.84 +
        (100 - nextCredibility) * 0.025 +
        (policy.treasuryAssistance ? 1.4 : -0.2) +
        laggedInflationPressure * 0.8 +
        (unsterilizedPesosTrn / Math.max(5, current.monetaryBaseTrn)) * 6.5 -
        realRateDiffPct * 0.18 -
        orthodoxRemRelief -
        styleOrthodoxHawkRemReliefPp +
        styleFxAnchorRemPp +
        pendingLeakRemPp +
        leakInconsistencyRemShock -
        rofexSpec.remReliefPp +
        anchorRemDelta +
        (corridorMetrics?.remVolatilityPp ?? 0),
      0.4,
      46.0,
      roundedMonthlyInflation
    )
  );

  // Orthodox Fiscalist minister reduces primary fiscal deficit when BCRA complies
  const orthodoxDeficitCutTrn = orthodoxFiscalSupportActive ? 0.18 : 0;
  const nextTreasuryDeficitTrn = round2(
    safeClamp(
      current.treasuryDeficitTrn * (1 + roundedMonthlyInflation / 140) -
        (nextActivityIndex > 100 ? 0.08 : -0.06) -
        (policy.treasuryAssistance ? 0 : 0.07) -
        orthodoxDeficitCutTrn,
      0.15,
      5.5,
      current.treasuryDeficitTrn
    )
  );

  const safeTrailing = (context.trailingMonthlyInflations ?? [])
    .map((m) => safeClamp(m, 0.1, 50.0, 2.0))
    .slice(-11);
  const updatedTrailingInflations = [...safeTrailing, roundedMonthlyInflation];
  const nextAnnualInflation = computeAnnualInflation(updatedTrailingInflations);

  // Sync reservesDeltaUsdM in breakdown if IMF approved an automatic disbursement
  if (lastTurnBreakdown.reservesDeltaUsdM !== nextNetReservesUsdM - current.netReservesUsdM) {
    const imfDisb = nextNetReservesUsdM - current.netReservesUsdM - lastTurnBreakdown.reservesDeltaUsdM;
    lastTurnBreakdown.reservesDeltaUsdM = nextNetReservesUsdM - current.netReservesUsdM;
    if (Math.abs(imfDisb) >= 10) {
      lastTurnBreakdown.reservesFactors.push({
        label: 'Desembolso revisión trimestral FMI',
        value: Math.round(imfDisb),
        unit: 'USD M',
      });
    }
  }

  // Ensure Gross Reserves stay synchronized after any Nominal Anchor or IMF reserve changes
  nextGrossReservesFinalUsdM = Math.max(
    0,
    Math.round(nextNetReservesUsdM + nextUsdDepositEncajesUsdM + nextActiveSwapsUsdM)
  );

  // 13. Semestral Sovereign / Monetary Credit Rating Evaluation (Months 6, 12, 18, 24, 30, 36, 42, 48)
  const prevCreditRating = normalizeCreditRatingState(current.creditRating, {
    month: current.month,
    netReservesUsdM: current.netReservesUsdM,
    fxGap: current.fxGap,
    monthlyInflation: current.monthlyInflation,
    credibility: current.credibility,
    scenarioId,
  });
  const anchorBreachThisTurn = Boolean(
    nextNominalAnchor &&
      (nextNominalAnchor.bandBroken ||
        (nextNominalAnchor.regime === 'inflation-targeting' && nextNominalAnchor.inflationMissStreak >= 2) ||
        (nextNominalAnchor.regime === 'monetary-aggregates' &&
          nextMonetaryBaseTrn > nextNominalAnchor.monetaryBaseCapTrn))
  );
  let nextCreditRating: CreditRatingState = {
    ...prevCreditRating,
    semesterTreasuryEmissions:
      prevCreditRating.semesterTreasuryEmissions + (effectiveTreasuryAssistance ? 1 : 0),
    semesterAnchorBreaches: prevCreditRating.semesterAnchorBreaches + (anchorBreachThisTurn ? 1 : 0),
  };
  let semestralRatingReport: SemestralRatingReport | null = null;
  let finalCredibilityPostRating = nextCredibility;
  let finalFxGapPostRating = round1(nextFxGap);
  let finalFinancialFxPostRating = nextFinancialFx;

  if (nextMonth > 0 && nextMonth % 6 === 0) {
    const ratingEval = evaluateSemestralCreditRating(nextCreditRating, {
      month: nextMonth,
      dateLabel: formatMandateDate(nextMonth),
      netReservesUsdM: nextNetReservesUsdM,
      monthlyInflation: roundedMonthlyInflation,
      fxGap: finalFxGapPostRating,
      credibility: nextCredibility,
      nominalAnchor: nextNominalAnchor,
      scenarioId,
      presidentArchetype,
    });
    nextCreditRating = ratingEval.nextRatingState;
    semestralRatingReport = ratingEval.report;

    if (ratingEval.report.credibilityDelta !== 0) {
      finalCredibilityPostRating = Math.round(
        safeClamp(nextCredibility + ratingEval.report.credibilityDelta, 0, 100, nextCredibility)
      );
    }
    if (ratingEval.report.fxGapDelta !== 0) {
      finalFxGapPostRating = round1(
        safeClamp(finalFxGapPostRating + ratingEval.report.fxGapDelta, 0.5, 280, finalFxGapPostRating)
      );
      finalFinancialFxPostRating = roundFx(
        safeClamp(
          finalOfficialFx * (1 + finalFxGapPostRating / 100),
          finalOfficialFx,
          4_000_000,
          finalOfficialFx
        )
      );
    }
  }

  const nextCapitalMarkets = calculateNextCapitalMarkets(
    current,
    {
      netReservesUsdM: nextNetReservesUsdM,
      fxGap: finalFxGapPostRating,
      credibility: finalCredibilityPostRating,
      monthlyInflation: roundedMonthlyInflation,
      remuneratedLiabilitiesTrn: nextRemuneratedTrn,
      monetaryBaseTrn: nextMonetaryBaseTrn,
      activityIndex: nextActivityIndex,
      itcrm: nextItcrm,
      policyRateTna: safeTna,
      policyRateTem: tem,
      reserveRequirementPct: safeEncajes,
      cepoLayers,
      globalContext: nextGlobalContext,
      usdDepositFlightRiskPct: calculateEncajeRunMetrics(nextNetReservesUsdM).depositFlightRiskPct,
    },
    policy,
    {
      currencyRunTriggered,
      anchorBroken: Boolean(nextNominalAnchor?.bandBroken),
      fiscalEmissionTrn,
    }
  );

  // Trigger a short-term "Filtración en la City" press leak for the upcoming turn (if eligible)
  const nextActiveCityLeak = maybeTriggerCityLeak(nextMonth, current, {
    isPreview: context.isPreview,
    forcedCityLeakType: context.forcedCityLeakType,
    cityLeakRandomFn: context.cityLeakRandomFn,
    disableRandomCityLeaks: context.disableRandomCityLeaks,
    hadLeakThisTurn: Boolean(current.activeCityLeak),
  });
  const leakEvent =
    denialCheck.notice ??
    (unresolvedPendingLeak
      ? `Filtración sin desmentida (${unresolvedPendingLeak.headline}): el mercado descontó ${unresolvedPendingLeak.silenceCostSummary}.`
      : null);

  const nextBaseDraft = sanitizeSnapshot({
    month: nextMonth,
    dateLabel: formatMandateDate(nextMonth),
    monthlyInflation: roundedMonthlyInflation,
    remInflation3m: baseRem3m,
    annualInflation: nextAnnualInflation,
    officialFx: finalOfficialFx,
    financialFx: finalFinancialFxPostRating,
    fxGap: finalFxGapPostRating,
    itcrm: nextItcrm,
    netReservesUsdM: nextNetReservesUsdM,
    usdDepositEncajesUsdM: nextUsdDepositEncajesUsdM,
    activeSwapsUsdM: nextActiveSwapsUsdM,
    grossReservesUsdM: nextGrossReservesFinalUsdM,
    usdDepositFlightRiskPct: calculateEncajeRunMetrics(nextNetReservesUsdM).depositFlightRiskPct,
    monetaryBaseTrn: nextMonetaryBaseTrn,
    remuneratedLiabilitiesTrn: nextRemuneratedTrn,
    totalMonetaryStockTrn: nextTotalStockTrn,
    activityIndex: nextActivityIndex,
    credibility: finalCredibilityPostRating,
    policyRateTna: safeTna,
    activeRepoRateTna: corridorMetrics ? corridorMetrics.activeTna : current.activeRepoRateTna,
    policyRateTem: tem,
    reserveRequirementPct: safeEncajes,
    exchangeRegime: effectiveRegime,
    cepoLayers,
    globalContext: nextGlobalContext,
    lastTurnBreakdown,
    unifiedFloatBonusGranted: nextUnifiedFloatBonusGranted,
    treasuryDeficitTrn: nextTreasuryDeficitTrn,
    politicalTension: nextPoliticalTension,
    sectors: nextSectors,
    nominalAnchor: nextNominalAnchor,
    maturityWall: nextMaturityWall,
    minister: nextMinister,
    lastCabinetEvent: cabinetChangeHeadline,
    lastElectionOutcome: electionOutcome,
    scenarioId,
    currencyBoardActive: isCurrencyBoardActive,
    dutchDiseaseActive,
    commodityCrashTriggered: nextCommodityCrashTriggered,
    scenarioSpecialEvent,
    creditRating: nextCreditRating,
    victoryTargets: current.victoryTargets,
    capitalMarkets: nextCapitalMarkets,
    presidentArchetype,
    exportDollar: nextExportDollar,
    activeCityLeak: nextActiveCityLeak,
    activeDenialCommitments: denialCheck.surviving,
    lastLeakNotice: leakEvent,
    managementStyle: activeStyle,
    mandateStartMonth: current.mandateStartMonth ?? (scenarioId === 'silla-caliente' ? 22 : 1),
    consecutiveZeroCredibilityMonths:
      finalCredibilityPostRating <= 0 ? prevZeroCredibilityStreak + 1 : 0,
    consecutiveZeroMinistryMonths: nextZeroMinistryStreak,
  });

  const nextManagementStyle =
    context.recentHistory && context.recentHistory.length > 0
      ? evaluateManagementStyle([...context.recentHistory, nextBaseDraft])
      : activeStyle;
  const nextBaseSnapshot = sanitizeSnapshot({
    ...nextBaseDraft,
    managementStyle: nextManagementStyle,
  });

  return {
    nextBaseSnapshot,
    prevMonthlyInflation: current.monthlyInflation,
    endogenousEmissionTrn,
    fiscalEmissionTrn,
    sterilizedLetrasTrn,
    unsterilizedPesosTrn,
    rofexLossEmissionTrn,
    maturedRofexCount,
    nextRofexContracts: survivingContracts,
    nextUnsterilizedLagQueueTrn,
    nextActiveAgreement,
    agreementEvent,
    agreementCredibilityDelta,
    triggeredImfAudit,
    cabinetChangeHeadline,
    electionOutcome,
    electoralCycle,
    sterilizationTrn: sterilizationFromEncajesTrn,
    realRateDiffPct,
    officialDevalPct: round2(officialDevalPct),
    passThroughRatePct: passThroughInfo.ratePct,
    fxPassThroughPct,
    auctionMetrics,
    encajeMetrics,
    corridorMetrics,
    nominalAnchorEvent,
    maturityWallSurchargeTna,
    indexedDebtServiceTrn,
    currencyRunTriggered,
    unifiedFloatBonusTriggered,
    semestralRatingReport,
    updatedTrailingInflations,
    exportDollarInflowUsdM,
    exportDollarPesosTrn,
    exportDollarEvent,
    leakInconsistencyPenaltyPts,
    leakEvent,
    prevZeroCredibilityStreak,
    prevZeroMinistryStreak,
  };
}

/**
 * Merges Gemini's (or local contingency fallback's) narrative & market expectation evaluation into the base outcome.
 */
export function applyMarketEvaluation(
  baseCalc: BaseTurnCalculation,
  evaluation: MarketEvaluation,
  trailingBeforeTurn: number[]
): { finalSnapshot: MacroSnapshot; finalTrailingInflations: number[] } {
  const isHotSeat = baseCalc.nextBaseSnapshot.scenarioId === 'silla-caliente';
  const expectationMultiplier = isHotSeat ? 2 : 1;
  // "El Cirujano" dynamic management style grants +10% effectiveness on published official statements
  const isSurgeonStatementBoost =
    baseCalc.nextBaseSnapshot.managementStyle?.id === 'surgeon' && !evaluation.fastSilentTurn;
  const rawCredScaled = evaluation.credibilityDelta * expectationMultiplier;
  const surgeonBoostedCred =
    isSurgeonStatementBoost && rawCredScaled > 0
      ? Math.max(rawCredScaled + 1, Math.round(rawCredScaled * 1.1))
      : rawCredScaled;
  const rawInfScaled = evaluation.inflationExpectationModifier * expectationMultiplier;
  const surgeonBoostedInf =
    isSurgeonStatementBoost && rawInfScaled < 0 ? round2(rawInfScaled * 1.1) : rawInfScaled;

  const clampedCredDelta = Math.round(
    safeClamp(
      surgeonBoostedCred,
      isHotSeat ? -24 : -15,
      isHotSeat ? 24 : 15,
      0
    )
  );
  const clampedInfMod = safeClamp(
    surgeonBoostedInf,
    isHotSeat ? -7.5 : -4.5,
    isHotSeat ? 11.0 : 7.5,
    0
  );

  const finalCredibility = Math.round(
    safeClamp(
      baseCalc.nextBaseSnapshot.credibility + clampedCredDelta,
      0,
      100,
      baseCalc.nextBaseSnapshot.credibility
    )
  );
  const finalMonthlyInflation = round1(
    safeClamp(
      baseCalc.nextBaseSnapshot.monthlyInflation + clampedInfMod,
      0.2,
      48.0,
      baseCalc.nextBaseSnapshot.monthlyInflation
    )
  );

  const finalRem3m = round1(
    safeClamp(
      baseCalc.nextBaseSnapshot.remInflation3m + clampedInfMod * 1.15 - clampedCredDelta * 0.08,
      0.3,
      50.0,
      finalMonthlyInflation
    )
  );

  const infAdjustmentRatio =
    (1 + baseCalc.nextBaseSnapshot.monthlyInflation / 100) /
    Math.max(0.5, 1 + finalMonthlyInflation / 100);
  const finalItcrm = round1(
    safeClamp(baseCalc.nextBaseSnapshot.itcrm * infAdjustmentRatio, 45, 190, baseCalc.nextBaseSnapshot.itcrm)
  );

  const gapReaction = -clampedCredDelta * 0.75 + clampedInfMod * 1.9;
  const finalFxGap = round1(
    safeClamp(
      baseCalc.nextBaseSnapshot.fxGap +
        (baseCalc.nextBaseSnapshot.exchangeRegime === 'free-float' ? gapReaction * 0.25 : gapReaction),
      0.5,
      280,
      baseCalc.nextBaseSnapshot.fxGap
    )
  );
  const finalFinancialFx = roundFx(
    safeClamp(
      baseCalc.nextBaseSnapshot.officialFx * (1 + finalFxGap / 100),
      baseCalc.nextBaseSnapshot.officialFx,
      4_000_000,
      baseCalc.nextBaseSnapshot.officialFx
    )
  );

  const safeTrailing = (trailingBeforeTurn ?? [])
    .map((m) => safeClamp(m, 0.1, 50.0, 2.0))
    .slice(-11);
  const finalTrailingInflations = [...safeTrailing, finalMonthlyInflation];
  const finalAnnualInflation = computeAnnualInflation(finalTrailingInflations);

  const baseBreakdown = baseCalc.nextBaseSnapshot.lastTurnBreakdown;
  let finalBreakdown: TurnOutcomeBreakdown | undefined = baseBreakdown;
  if (baseBreakdown) {
    const updatedInfFactors = [...baseBreakdown.inflationFactors];
    if (Math.abs(clampedInfMod) >= 0.05) {
      updatedInfFactors.push({
        label: 'Expectativas y comunicado',
        value: round2(clampedInfMod),
        unit: 'pp',
      });
    }
    finalBreakdown = {
      ...baseBreakdown,
      inflationDeltaPp: round1(finalMonthlyInflation - baseCalc.prevMonthlyInflation),
      inflationFactors: updatedInfFactors,
    };
  }

  const adjustedCapitalMarkets = applyStatementReactionToCapitalMarkets(
    baseCalc.nextBaseSnapshot.capitalMarkets,
    clampedCredDelta,
    clampedInfMod,
    finalFxGap - baseCalc.nextBaseSnapshot.fxGap
  );

  const finalZeroCredibilityMonths =
    finalCredibility <= 0 ? baseCalc.prevZeroCredibilityStreak + 1 : 0;
  const finalZeroMinistryMonths =
    baseCalc.nextBaseSnapshot.sectors.economyMinistry <= 0
      ? baseCalc.prevZeroMinistryStreak + 1
      : 0;

  return {
    finalSnapshot: sanitizeSnapshot({
      ...baseCalc.nextBaseSnapshot,
      monthlyInflation: finalMonthlyInflation,
      remInflation3m: finalRem3m,
      annualInflation: finalAnnualInflation,
      fxGap: finalFxGap,
      financialFx: finalFinancialFx,
      itcrm: finalItcrm,
      credibility: finalCredibility,
      consecutiveZeroCredibilityMonths: finalZeroCredibilityMonths,
      consecutiveZeroMinistryMonths: finalZeroMinistryMonths,
      lastTurnBreakdown: finalBreakdown,
      capitalMarkets: adjustedCapitalMarkets,
    }),
    finalTrailingInflations,
  };
}

/**
 * Returns true while the player is inside the 3-turn Assumption Grace Period
 * (Months 1, 2, 3 of a standard mandate or the first 3 turns after taking office in a relief).
 */
export function isInMandateGracePeriod(
  rawState: MacroSnapshot,
  turnLogs: TurnLogEntry[],
  scenarioId?: ScenarioId
): boolean {
  const state = sanitizeSnapshot(rawState);
  const activeScenarioId = scenarioId ?? state.scenarioId;
  const inferredStartMonth =
    state.mandateStartMonth ?? (activeScenarioId === 'silla-caliente' ? 22 : 1);

  if (turnLogs.length > 0) {
    return turnLogs.length <= MANDATE_GRACE_PERIOD_TURNS;
  }

  return state.month - inferredStartMonth < MANDATE_GRACE_PERIOD_TURNS;
}

/**
 * Evaluates Game Over, Victory, and deterministic Historical Legacy classification.
 */
export function evaluateMandateStatus(
  rawState: MacroSnapshot,
  turnLogs: TurnLogEntry[],
  gameMode: GameMode = 'standard',
  scenarioId?: ScenarioId
): MandateAssessment {
  const state = sanitizeSnapshot(rawState);
  const activeScenarioId = scenarioId ?? state.scenarioId;

  let inflationMet = state.monthlyInflation < 1.5;
  let reservesMet = state.netReservesUsdM > 0;
  let activityMet = state.activityIndex > 95;
  let extraMet: boolean | undefined;
  let inflationLabel = 'Meta Inflación < 1,5%';
  let reservesLabel = 'Meta Reservas > USD 0M';
  let activityLabel = 'Meta Actividad > 95 pts';
  let extraLabel: string | undefined;
  let extraValue: string | undefined;
  let victorySubtitle =
    'Completaste los 48 meses de gestión cumpliendo simultáneamente las metas de inflación (<1.5%), reservas netas positivas y actividad (>95).';

  if (state.victoryTargets) {
    const vt = state.victoryTargets;
    inflationMet = state.monthlyInflation < vt.maxMonthlyInflationPct;
    reservesMet = state.netReservesUsdM >= vt.minNetReservesUsdM;
    activityMet = state.activityIndex > vt.minActivityIndex;
    inflationLabel = `Meta Inflación < ${formatNumber(vt.maxMonthlyInflationPct, 1)}%`;
    reservesLabel = `Meta Reservas ≥ ${formatUsdM(vt.minNetReservesUsdM)}`;
    activityLabel = `Meta Actividad > ${formatNumber(vt.minActivityIndex, 0)} pts`;
    if (vt.minCredibility !== undefined) {
      extraMet = state.credibility >= vt.minCredibility;
      extraLabel = `Meta Credibilidad ≥ ${vt.minCredibility}%`;
      extraValue = `${state.credibility}%`;
    }
    victorySubtitle = `Completaste el mandato hasta el Mes 48 cumpliendo los objetivos dinámicos adaptados a tu herencia: ${vt.summaryText}`;
  } else if (activeScenarioId === 'caja-conversion') {
    inflationMet = state.monthlyInflation < 2.5;
    reservesMet = state.netReservesUsdM > 8000;
    activityMet = state.activityIndex > 102;
    extraMet = !state.currencyBoardActive;
    inflationLabel = 'Meta Inflación < 2,5%';
    reservesLabel = 'Meta Reservas > USD 8.000M';
    activityLabel = 'Meta Actividad > 102 pts';
    extraLabel = 'Salida del 1 a 1 (Flotante)';
    extraValue = !state.currencyBoardActive ? 'Paridad abandonada' : '1 a 1 aún activo';
    victorySubtitle =
      'Lograste abandonar la Caja de Conversión (1 a 1) de forma ordenada y cerrar el Mes 48 con dólar flotante, IPC <2,5%, reservas >USD 8.000M y actividad >102 pts.';
  } else if (activeScenarioId === 'super-ciclo-commodities') {
    inflationMet = state.monthlyInflation < 2.0;
    reservesMet = state.netReservesUsdM >= 12000;
    activityMet = state.activityIndex > 98;
    inflationLabel = 'Meta Inflación < 2,0%';
    reservesLabel = 'Meta Reservas ≥ USD 12.000M';
    activityLabel = 'Meta Actividad > 98 pts';
    victorySubtitle =
      'Sobreviviste a la reversión del Súper Ciclo de Commodities del Mes 21 entregando reservas ≥USD 12.000M, inflación <2,0% y actividad >98 pts.';
  } else if (activeScenarioId === 'silla-caliente') {
    inflationMet = state.monthlyInflation < 2.5;
    reservesMet = state.netReservesUsdM > 1000;
    activityMet = state.credibility > 60;
    inflationLabel = 'Meta Inflación < 2,5%';
    reservesLabel = 'Meta Reservas > USD 1.000M';
    activityLabel = 'Meta Credibilidad > 60%';
    extraValue = `${state.credibility}%`;
    victorySubtitle =
      'Superaste el Relevo de Emergencia desde el Mes 22 evitando default e hiperinflación, cerrando con reservas >USD 1.000M, IPC <2,5% y credibilidad >60%.';
  }

  const allTargetsMet =
    inflationMet && reservesMet && activityMet && (extraMet === undefined ? true : extraMet);
  const targetsObj = {
    inflationMet,
    reservesMet,
    activityMet,
    extraMet,
    inflationLabel,
    reservesLabel,
    activityLabel,
    extraLabel,
    extraValue,
  };

  const totalTurns = Math.max(1, turnLogs.length);
  const avgTna =
    turnLogs.length > 0
      ? turnLogs.reduce((sum, t) => sum + safeFinite(t.policy.policyRateTna, 50), 0) / totalTurns
      : state.policyRateTna;
  const treasuryPrints = turnLogs.filter((t) => t.policy.treasuryAssistance).length;
  const strictControlTurns = turnLogs.filter((t) => t.policy.exchangeRegime === 'strict-controls').length;
  const freeFloatTurns = turnLogs.filter((t) => t.policy.exchangeRegime === 'free-float').length;
  const avgSterilization =
    turnLogs.length > 0
      ? turnLogs.reduce((sum, t) => sum + safeFinite(t.policy.sterilizationPct, 50), 0) / totalTurns
      : 60;
  const printRatio = treasuryPrints / totalTurns;
  const cepoRatio = strictControlTurns / totalTurns;
  const floatRatio = freeFloatTurns / totalTurns;

  let historicalStyle = 'Pragmático Equilibrista';
  let historicalDescription =
    'Alternaste instrumentos ortodoxos y heterodoxos buscando equilibrar la estabilidad de precios con el nivel de actividad y las tensiones sectoriales.';

  if (printRatio >= 0.45) {
    historicalStyle = 'Populista Monetario';
    historicalDescription =
      'Priorizaste el financiamiento monetario del Tesoro y el estímulo de corto plazo por sobre la solvencia del balance del BCRA.';
  } else if (state.remuneratedLiabilitiesTrn > state.monetaryBaseTrn * 2.4 && avgSterilization >= 70) {
    historicalStyle = 'Arquitecto de la Bola de Nieve';
    historicalDescription =
      'Contuviste la liquidez inmediata mediante esterilización agresiva con Letras, acumulando una pesada carga de pasivos remunerados.';
  } else if (printRatio <= 0.1 && avgTna >= 70 && floatRatio >= 0.35) {
    historicalStyle = 'Halcón Ortodoxo';
    historicalDescription =
      'Defendiste la independencia del Banco Central con disciplina monetaria férrea, tasas reales positivas y unificación cambiaria.';
  } else if (cepoRatio >= 0.6) {
    historicalStyle = 'Intervencionista Cambiario';
    historicalDescription =
      'Sostuviste controles estrictos de cambios para contener el dólar oficial, administrando tensiones permanentes sobre la brecha y el ITCRM.';
  } else if (allTargetsMet) {
    historicalStyle = 'Arquitecto de la Estabilización';
    historicalDescription =
      'Lograste anclar expectativas con coherencia discursiva y técnica, reconstruyendo reservas sin quebrar el aparato productivo.';
  } else if (state.credibility <= 20 || state.netReservesUsdM < -5000) {
    historicalStyle = 'Bombero de Emergencia';
    historicalDescription =
      'Navegaste en modo de contención permanente ante crisis de reservas y presiones políticas, apagando focos de corto plazo.';
  }

  // Sandbox / Economic Laboratory disables Game Over and the 48-month constitutional cap
  if (gameMode === 'sandbox') {
    return {
      outcome: 'ongoing',
      title: 'Modo Sandbox Activo',
      subtitle: 'Laboratorio económico sin límite de meses ni destituciones.',
      historicalStyle,
      historicalDescription,
      targets: targetsObj,
    };
  }

  const inGracePeriod = isInMandateGracePeriod(state, turnLogs, activeScenarioId);
  const effectiveGrossReservesUsdM =
    rawState.grossReservesUsdM !== undefined && Number.isFinite(rawState.grossReservesUsdM)
      ? Math.min(state.grossReservesUsdM ?? 0, Math.max(0, Math.round(rawState.grossReservesUsdM)))
      : (state.grossReservesUsdM ?? 0);

  // Gross Reserves hitting USD 0M is always an immediate systemic default, even during the 3-turn grace period
  if (effectiveGrossReservesUsdM <= 0) {
    return {
      outcome: 'gameover-default',
      title: 'Agotamiento Total de Reservas Brutas y Default',
      subtitle:
        'Las Reservas Brutas del BCRA cayeron a USD 0M, agotando encajes privados y líneas externas y detonando un default sistémico inmediato.',
      historicalStyle,
      historicalDescription,
      targets: targetsObj,
    };
  }

  // Assumption Grace Period (first 3 turns: Months 1, 2, 3 or first 3 turns of a relief):
  // Disable automatic dismissal for low credibility, low sector relations, or non-zero-gross-reserves shocks.
  if (!inGracePeriod) {
    if (state.monthlyInflation > 30) {
      return {
        outcome: 'gameover-hyperinflation',
        title: 'Destitución por Hiperinflación',
        subtitle: `La inflación mensual escaló al ${state.monthlyInflation.toFixed(1)}%, superando el umbral crítico del 30% mensual.`,
        historicalStyle,
        historicalDescription,
        targets: targetsObj,
      };
    }

    if (state.netReservesUsdM < CRITICAL_NET_RESERVES_LIMIT_USD_M) {
      return {
        outcome: 'gameover-default',
        title: 'Colapso de Reservas y Default',
        subtitle: `Las reservas netas perforaron el límite crítico de -USD 8.000M (cayeron a USD ${state.netReservesUsdM.toLocaleString('es-AR')}M), agotando los encajes privados y detonando una crisis financiera sistémica.`,
        historicalStyle,
        historicalDescription,
        targets: targetsObj,
      };
    }

    // Standard dismissal (from Turn 4 onward):
    // Dismiss ONLY if Credibility stays at 0% for 2 consecutive months
    // OR Economy Ministry relation stays at 0% for 2 consecutive months.
    const zeroCredStreak =
      state.credibility <= 0
        ? Math.max(1, state.consecutiveZeroCredibilityMonths ?? 1)
        : 0;
    if (zeroCredStreak >= CONSECUTIVE_ZERO_DISMISSAL_MONTHS) {
      return {
        outcome: 'gameover-dismissed',
        title: 'Remoción del Directorio por Falta de Credibilidad',
        subtitle:
          'La credibilidad institucional permaneció en 0% durante 2 meses consecutivos. Los mercados dejaron de responder a las señales del Banco Central.',
        historicalStyle,
        historicalDescription,
        targets: targetsObj,
      };
    }

    const zeroMinistryStreak =
      state.sectors.economyMinistry <= 0
        ? Math.max(1, state.consecutiveZeroMinistryMonths ?? 1)
        : 0;
    if (zeroMinistryStreak >= CONSECUTIVE_ZERO_DISMISSAL_MONTHS) {
      return {
        outcome: 'gameover-dismissed',
        title: 'Destitución por Ruptura con el Ministerio de Economía',
        subtitle:
          'La relación con el Ministerio de Economía permaneció en 0% durante 2 meses consecutivos, provocando la remoción formal del Directorio.',
        historicalStyle,
        historicalDescription,
        targets: targetsObj,
      };
    }
  }

  if (state.month > TOTAL_MANDATE_MONTHS) {
    if (allTargetsMet) {
      return {
        outcome: 'victory',
        title: 'Mandato Histórico Completado',
        subtitle: victorySubtitle,
        historicalStyle,
        historicalDescription,
        targets: targetsObj,
      };
    }

    return {
      outcome: 'term-completed-partial',
      title: 'Mandato Finalizado sin Metas Plenas',
      subtitle:
        'Completaste el mandato hasta el Mes 48 evitando el colapso, aunque quedaron metas pendientes respecto a los objetivos específicos del escenario.',
      historicalStyle,
      historicalDescription,
      targets: targetsObj,
    };
  }

  return {
    outcome: 'ongoing',
    title: 'Mandato en Curso',
    subtitle: '',
    historicalStyle,
    historicalDescription,
    targets: targetsObj,
  };
}

/**
 * Evaluates unlocked final achievement medals based on the entire mandate trajectory.
 */
export function evaluateMandateAchievements(
  history: MacroSnapshot[],
  turnLogs: TurnLogEntry[],
  assessment: MandateAssessment
): MandateAchievement[] {
  const mandatePoints = history.filter((s) => s.month >= 1);
  const start = sanitizeSnapshot(mandatePoints[0] ?? history[0]);
  const end = sanitizeSnapshot(mandatePoints[mandatePoints.length - 1] ?? history[history.length - 1]);
  const isCollapse =
    assessment.outcome === 'gameover-hyperinflation' ||
    assessment.outcome === 'gameover-default' ||
    assessment.outcome === 'gameover-dismissed';

  const inflationCut = start.monthlyInflation - end.monthlyInflation;
  const reservesGain = end.netReservesUsdM - start.netReservesUsdM;
  const zeroFiscalRatio =
    turnLogs.length > 0
      ? turnLogs.filter((t) => !t.policy.treasuryAssistance).length / turnLogs.length
      : 0;
  const reachedUnifiedFloat =
    countActiveCepoLayers(end.cepoLayers) === 0 ||
    mandatePoints.some((s) => countActiveCepoLayers(s.cepoLayers) === 0);

  return [
    {
      id: 'halcon-antiinflacionario',
      title: 'Halcón Antiinflacionario',
      description: 'Cerrar con IPC mensual por debajo del 2,0% o recortar más de 6 pp desde el inicio.',
      unlocked: !isCollapse && (end.monthlyInflation < 2.0 || inflationCut >= 6.0),
    },
    {
      id: 'acumulador-reservas',
      title: 'Acumulador de Reservas',
      description: 'Finalizar con reservas netas positivas y una ganancia acumulada de al menos +USD 4.000M.',
      unlocked: !isCollapse && end.netReservesUsdM > 0 && reservesGain >= 4000,
    },
    {
      id: 'desarmador-cepo',
      title: 'Desarmador de Cepo',
      description: 'Desactivar las 3 capas del cepo hacia Flotación Libre Unificada con reservas positivas.',
      unlocked: !isCollapse && reachedUnifiedFloat && end.netReservesUsdM > 0,
    },
    {
      id: 'equilibrista-politico',
      title: 'Equilibrista Político',
      description: 'Sostener Economía, Bancos y Exportadores por encima del 35% al cierre de la gestión.',
      unlocked:
        !isCollapse &&
        end.sectors.economyMinistry >= 35 &&
        end.sectors.banks >= 35 &&
        end.sectors.exporters >= 35,
    },
    {
      id: 'guardian-carta-organica',
      title: 'Guardián de la Carta Orgánica',
      description: 'Mantener disciplina monetaria sin financiar al Tesoro (>=90% de los turnos) o credibilidad >=75%.',
      unlocked:
        !isCollapse &&
        ((turnLogs.length >= 1 && zeroFiscalRatio >= 0.9) || end.credibility >= 75),
    },
  ];
}

/**
 * Deterministic 0-1000 Mandate Score for local history ranking.
 */
export function calculateMandateScore(
  rawInitial: MacroSnapshot,
  rawFinal: MacroSnapshot,
  durationMonths: number,
  assessment: MandateAssessment
): number {
  const initial = sanitizeSnapshot(rawInitial);
  const final = sanitizeSnapshot(rawFinal);
  const safeDuration = safeClamp(durationMonths, 1, TOTAL_MANDATE_MONTHS, 1);

  const outcomePts =
    assessment.outcome === 'victory'
      ? 260
      : assessment.outcome === 'term-completed-partial'
        ? 135
        : 0;

  // Inflation control (0..240)
  const infLevelPts = safeClamp(200 - final.monthlyInflation * 16, 0, 200, 0);
  const infCutBonus = safeClamp((initial.monthlyInflation - final.monthlyInflation) * 5, 0, 40, 0);
  const inflationPts = infLevelPts + infCutBonus;

  // Net Reserves strength (0..200)
  const reservesLevelPts =
    final.netReservesUsdM >= 0
      ? safeClamp(90 + (final.netReservesUsdM / 15000) * 60, 90, 150, 90)
      : safeClamp(90 + (final.netReservesUsdM / 10000) * 90, 0, 90, 0);
  const reservesGainBonus = safeClamp((final.netReservesUsdM - initial.netReservesUsdM) / 160, 0, 50, 0);
  const reservesPts = reservesLevelPts + reservesGainBonus;

  // Activity & FX stability (0..140)
  const activityPts = safeClamp((final.activityIndex - 75) * 3.2, 0, 90, 0);
  const gapPts = safeClamp(50 - final.fxGap * 0.7, 0, 50, 0);

  // Credibility (0..100)
  const credibilityPts = safeClamp(final.credibility, 0, 100, 0);

  // Duration survived (0..60)
  const durationPts = (safeDuration / TOTAL_MANDATE_MONTHS) * 60;

  const rawTotal =
    outcomePts + inflationPts + reservesPts + activityPts + gapPts + credibilityPts + durationPts;
  return Math.round(safeClamp(rawTotal, 0, 1000, 0));
}

/**
 * Generates a direct, pointed financial journalist question for the "Sala de Prensa"
 * whenever the Official Statement is REQUIRED due to a macroeconomic or institutional crisis.
 * Always targets the single most deteriorated indicator of the month.
 */
export function buildPressRoomQuestion(
  rawCurrent: MacroSnapshot,
  rawPrevious: MacroSnapshot | null,
  rawProjectedNext: MacroSnapshot,
  currentShock: EconomicShock,
  requirement: CommunicationRequirement
): PressRoomQuestion | null {
  if (requirement.level !== 'required') return null;

  const current = sanitizeSnapshot(rawCurrent);
  const previous = rawPrevious ? sanitizeSnapshot(rawPrevious) : null;
  const projected = sanitizeSnapshot(rawProjectedNext);

  const inflationJump = Math.max(
    previous ? current.monthlyInflation - previous.monthlyInflation : 0,
    projected.monthlyInflation - current.monthlyInflation
  );
  const worstInflation = Math.max(current.monthlyInflation, projected.monthlyInflation);

  const reserveLoss = Math.max(
    previous ? previous.netReservesUsdM - current.netReservesUsdM : 0,
    current.netReservesUsdM - projected.netReservesUsdM
  );
  const worstReserves = Math.min(current.netReservesUsdM, projected.netReservesUsdM);

  const worstBanks = Math.min(current.sectors.banks, projected.sectors.banks);
  const worstMinistry = Math.min(current.sectors.economyMinistry, projected.sectors.economyMinistry);
  const worstFxGap = Math.max(current.fxGap, projected.fxGap);

  type Candidate = { score: number; question: PressRoomQuestion };
  const candidates: Candidate[] = [];

  if (worstInflation >= 10 || inflationJump >= 2.5) {
    const score = (worstInflation - 8) * 10 + Math.max(0, inflationJump) * 14;
    const isJump = inflationJump >= 2.5 && current.monthlyInflation < 10;
    candidates.push({
      score,
      question: {
        journalist: 'Sofía Martínez',
        outlet: 'Bloomberg Línea',
        topicLabel: `IPC ${formatNumber(worstInflation, 1)}% mensual`,
        metricKey: 'inflation',
        question: isJump
          ? `Presidente, el salto inflacionario de +${formatNumber(inflationJump, 1)} puntos desancló las expectativas del REM hacia ${formatNumber(projected.remInflation3m, 1)}%. ¿Qué ancla monetaria concreta ofrece hoy para frenar la remarcación de precios?`
          : `Presidente, con una inflación mensual en ${formatNumber(current.monthlyInflation, 1)}% y expectativas REM en ${formatNumber(current.remInflation3m, 1)}%, el peso pierde poder adquisitivo cada semana. ¿Cómo piensa quebrar esta inercia sin desatar una recesión más profunda?`,
      },
    });
  }

  if (worstReserves < 0 || reserveLoss > 1200) {
    const negSeverity = worstReserves < 0 ? Math.abs(worstReserves) / 140 + 25 : 0;
    const drainSeverity = reserveLoss > 1200 ? (reserveLoss - 1000) / 35 + 30 : 0;
    candidates.push({
      score: Math.max(negSeverity, drainSeverity),
      question: {
        journalist: 'Martín Quiroga',
        outlet: 'Ámbito Financiero',
        topicLabel: `Reservas ${formatUsdM(worstReserves)}`,
        metricKey: 'reserves',
        question:
          reserveLoss > 1200
            ? `Presidente, el Banco Central pierde más de USD ${Math.round(reserveLoss).toLocaleString('es-AR')} millones en el frente cambiario y las mesas temen un techo operativo. ¿Con qué divisas garantizará el pago de importaciones y vencimientos sin activar un default?`
            : `Presidente, con reservas netas negativas en ${formatUsdM(current.netReservesUsdM)}, los operadores dudan de su poder de fuego ante una corrida. ¿Qué plan de acumulación de divisas o acuerdo externo respalda al peso en los próximos meses?`,
      },
    });
  }

  if (worstBanks < 25) {
    candidates.push({
      score: (25 - worstBanks) * 4 + 45,
      question: {
        journalist: 'Lucía Pereyra',
        outlet: 'El Cronista',
        topicLabel: `Bancos ${worstBanks}% · Alerta liquidez`,
        metricKey: 'banks',
        question: `Presidente, la relación con ADEBA y ABA cayó al ${worstBanks}% y crece el nerviosismo por el nivel de encajes (${current.reserveRequirementPct}%) y la liquidez en sucursales. ¿Garantiza hoy que no habrá restricciones sobre los depósitos ni quebrantos en el sistema financiero?`,
      },
    });
  }

  if (worstMinistry < 25) {
    candidates.push({
      score: (25 - worstMinistry) * 4 + 42,
      question: {
        journalist: 'Federico Alarcón',
        outlet: 'La Nación Economía',
        topicLabel: `Economía ${worstMinistry}% · Tensión política`,
        metricKey: 'ministry',
        question: `Presidente, desde el Ministerio de Economía cuestionan abiertamente su política monetaria (relación en ${worstMinistry}%) y circulan versiones de reforma de la Carta Orgánica. ¿Ratifica la independencia del Directorio frente a la presión fiscal del Ejecutivo?`,
      },
    });
  }

  if (worstFxGap >= 60) {
    candidates.push({
      score: (worstFxGap - 50) * 1.1,
      question: {
        journalist: 'Julián Rivarola',
        outlet: 'Infobae Económico',
        topicLabel: `Brecha ${formatNumber(worstFxGap, 1)}%`,
        metricKey: 'fxGap',
        question: `Presidente, la brecha cambiaria ya toca el ${formatNumber(worstFxGap, 1)}% y paraliza la liquidación de exportaciones. ¿Piensa corregir el tipo de cambio oficial o endurecer la tasa real para comprimir los dólares financieros?`,
      },
    });
  }

  // Fallback candidate for critical shocks or Congress/IMF institutional demands
  candidates.push({
    score: currentShock.severity === 'critical' ? 40 : 10,
    question: {
      journalist: 'Carolina Méndez',
      outlet: 'Reuters Cono Sur',
      topicLabel: `Urgencia · ${currentShock.category}`,
      metricKey: 'shock',
      question: `Presidente, ante el shock "${currentShock.title}", el Congreso y los inversores internacionales exigen una señal inmediata del Directorio. ¿Qué medidas concretas garantizarán la estabilidad monetaria durante este trimestre?`,
    },
  });

  candidates.sort((a, b) => b.score - a.score);
  return candidates[0].question;
}

/**
 * Layer 3 — Monitor "Termómetro de la City" (Indicadores de Calle)
 * Computes real-time street-level microeconomic indicators reacting immediately to macro state & levers:
 * 1. Tasa de Renovación de Plazos Fijos (%) — drops < 70% under negative real rate or corralito rumors
 * 2. Flujo de Depósitos en Dólares (USD M / mes) — negative (window withdrawals) when Net Reserves < -2000M
 * 3. Índice de Consumo Masivo (Base 100) — eroded by inflation spikes & punitive credit rates
 */
export function calculateCityThermometer(
  rawCurrent: MacroSnapshot,
  policy: PolicyDecision,
  rawProjected: MacroSnapshot
): CityThermometerMetrics {
  const current = sanitizeSnapshot(rawCurrent);
  const projected = sanitizeSnapshot(rawProjected);
  const safeTna = safeClamp(policy.policyRateTna, 10, 200, current.policyRateTna);
  const safeEncajes = safeClamp(policy.reserveRequirementPct, 5, 60, current.reserveRequirementPct);
  const tem = tnaToTem(safeTna);

  // Blended inflation expectation (current + live projected)
  const expectedInflation = (current.monthlyInflation + projected.monthlyInflation) / 2;
  const realSpread = tem - expectedInflation;
  const encajeMetrics = calculateEncajeRunMetrics(projected.netReservesUsdM);
  const electoralCycle = getElectoralCycleState(current.month);

  // 1. Tasa de Renovación de Plazos Fijos (%)
  let rawRollover = 80;
  if (realSpread >= 0) {
    rawRollover += Math.min(16, realSpread * 3.4);
  } else {
    rawRollover += realSpread * 4.8; // Steep drop when real rate is negative
  }
  rawRollover += (projected.credibility - 50) * 0.16;
  if (encajeMetrics.isUsingEncajes) {
    // Corralito rumors when private USD encajes are tapped
    rawRollover -= 10 + (encajeMetrics.depositFlightRiskPct / 100) * 16;
  }
  if (projected.sectors.banks < 30) {
    rawRollover -= (30 - projected.sectors.banks) * 0.65;
  }
  if (electoralCycle.isPreElectoral) {
    rawRollover -= 6.5;
  }
  if (projected.globalContext.activeBlackSwan?.id === 'super-dollar-fed' && realSpread < 2.0) {
    // Super Dollar / Fed hike demands higher local real rates to retain pesos in time deposits
    rawRollover -= Math.min(11, (2.0 - realSpread) * 3.8);
  }
  const plazoFijoRolloverPct = round1(safeClamp(rawRollover, 28, 98, 75), 75);

  // 2. Flujo de Depósitos en Dólares (USD M / mes)
  let rawUsdDepositFlow = 0;
  if (encajeMetrics.isUsingEncajes) {
    // Strictly negative (window withdrawals) once Net Reserves pierce -USD 2.000M
    rawUsdDepositFlow =
      -encajeMetrics.depositOutflowUsdM -
      (projected.sectors.banks < 30 ? Math.round((30 - projected.sectors.banks) * 14) : 0);
  } else {
    const reservesDelta = projected.netReservesUsdM - current.netReservesUsdM;
    const calmBonus =
      projected.netReservesUsdM >= 0 && projected.fxGap < 35 && projected.credibility >= 45
        ? 110 + (projected.credibility - 45) * 3.2
        : 0;
    const trendFlow = safeClamp(reservesDelta * 0.22, -320, 420, 0);
    const gapDrain = projected.fxGap > 50 ? -(projected.fxGap - 50) * 3.8 : 0;
    const bankConfidence = (projected.sectors.banks - 50) * 3.0;
    rawUsdDepositFlow = calmBonus + trendFlow + gapDrain + bankConfidence;
    if (electoralCycle.isPreElectoral) {
      rawUsdDepositFlow -= 140;
    }
  }
  const usdDepositFlowUsdM = Math.round(safeClamp(rawUsdDepositFlow, -1500, 900, 0));

  // 3. Índice de Consumo Masivo (Base 100)
  const inflationAccel = Math.max(0, projected.monthlyInflation - current.monthlyInflation);
  const inflationErosion =
    inflationAccel * 1.45 + Math.max(0, projected.monthlyInflation - 3.5) * 0.55;
  const highRateCreditDrag =
    Math.max(0, safeTna - 80) * 0.065 + Math.max(0, safeEncajes - 35) * 0.14;
  const stabilityBoost =
    projected.monthlyInflation < 2.5
      ? 2.4 + (2.5 - projected.monthlyInflation) * 0.9
      : projected.monthlyInflation < 4.0
        ? 0.6
        : 0;
  const massConsumptionIndex = round1(
    safeClamp(
      projected.activityIndex - inflationErosion - highRateCreditDrag + stabilityBoost,
      60,
      125,
      projected.activityIndex
    ),
    projected.activityIndex
  );

  let streetAlert: string | null = null;
  if (encajeMetrics.isUsingEncajes) {
    streetAlert = `Retiros en ventanilla (${formatUsdM(usdDepositFlowUsdM)}/mes): perforar encajes dispara rumores de corralito.`;
  } else if (plazoFijoRolloverPct < 70) {
    streetAlert = `Renovación en ${formatNumber(plazoFijoRolloverPct, 1)}% (<70%): pesos vencidos de plazos fijos migran al dólar.`;
  } else if (massConsumptionIndex < 88) {
    streetAlert = `Desplome del consumo masivo (${formatNumber(massConsumptionIndex, 1)} pts): caída del poder adquisitivo en la calle.`;
  }

  return {
    plazoFijoRolloverPct,
    usdDepositFlowUsdM,
    massConsumptionIndex,
    streetAlert,
  };
}

/**
 * Layer 3 — Línea de Tiempo de Hitos (Cronología del Mandato)
 */
export function buildMilestoneSnapshotSummary(snap: MacroSnapshot): MilestoneSnapshotSummary {
  const s = sanitizeSnapshot(snap);
  return {
    monthlyInflation: s.monthlyInflation,
    netReservesUsdM: s.netReservesUsdM,
    fxGap: s.fxGap,
    activityIndex: s.activityIndex,
    credibility: s.credibility,
    policyRateTna: s.policyRateTna,
    officialFx: s.officialFx,
    financialFx: s.financialFx,
  };
}

export function createEventMilestone(
  id: string,
  title: string,
  detail: string,
  category: MilestoneCategory,
  snapshot: MacroSnapshot
): Milestone {
  const s = sanitizeSnapshot(snapshot);
  return {
    id,
    month: s.month,
    dateLabel: s.dateLabel,
    title,
    detail,
    category,
    snapshot: buildMilestoneSnapshotSummary(s),
  };
}

export function detectTurnMilestones(params: {
  prev: MacroSnapshot;
  next: MacroSnapshot;
  existingMilestones: Milestone[];
  cabinetChangeHeadline: string | null;
  electionOutcome: ElectionOutcome | null;
  unifiedFloatBonusTriggered: boolean;
  currencyRunTriggered: boolean;
  semestralRatingReport?: SemestralRatingReport | null;
}): Milestone[] {
  const {
    prev,
    next,
    existingMilestones,
    cabinetChangeHeadline,
    electionOutcome,
    unifiedFloatBonusTriggered,
    currencyRunTriggered,
    semestralRatingReport,
  } = params;
  const existingIds = new Set(existingMilestones.map((m) => m.id));
  const added: Milestone[] = [];

  const pushOnce = (
    id: string,
    title: string,
    detail: string,
    category: MilestoneCategory
  ) => {
    if (existingIds.has(id)) return;
    existingIds.add(id);
    added.push(createEventMilestone(id, title, detail, category, next));
  };

  // 1. First month with monthly inflation < 2%
  if (next.monthlyInflation < 2.0) {
    pushOnce(
      'first-low-inflation-2',
      'Primer mes con inflación < 2%',
      `El IPC mensual perforó el 2% al cerrar en ${formatNumber(next.monthlyInflation, 1)}% con expectativas REM en ${formatNumber(next.remInflation3m, 1)}%.`,
      'positive'
    );
  }

  // 2. Net Reserves crossed above USD 0M
  if (prev.netReservesUsdM < 0 && next.netReservesUsdM >= 0) {
    pushOnce(
      'reserves-above-zero',
      'Superación de USD 0 en Reservas Netas',
      `Las reservas netas líquidas pasaron a terreno positivo (${formatUsdM(next.netReservesUsdM)}), dejando atrás el uso de encajes.`,
      'positive'
    );
  }

  // 3. Full Cepo Removal (0/3 active layers)
  const prevCepoCount = countActiveCepoLayers(prev.cepoLayers);
  const nextCepoCount = countActiveCepoLayers(next.cepoLayers);
  if (prevCepoCount > 0 && nextCepoCount === 0) {
    pushOnce(
      `cepo-lifted-m${next.month}`,
      unifiedFloatBonusTriggered
        ? 'Levantamiento total del cepo (Unificación exitosa)'
        : 'Levantamiento total del cepo',
      currencyRunTriggered
        ? `Salida abrupta del cepo sin reservas/tasa real suficiente: corrida cambiaria con brecha en ${formatNumber(next.fxGap, 1)}%.`
        : `Se desactivaron las 3 capas cambiarias hacia Flotación Libre Unificada con credibilidad en ${next.credibility}%.`,
      currencyRunTriggered ? 'critical' : 'positive'
    );
  }

  // 4. Cabinet Reshuffle / Minister change
  if (cabinetChangeHeadline) {
    pushOnce(
      `cabinet-change-m${next.month}`,
      'Cambio de Ministro de Economía',
      cabinetChangeHeadline,
      'political'
    );
  }

  // 5. Legislative / Presidential election outcome
  if (electionOutcome) {
    const label =
      electionOutcome.electionType === 'legislative'
        ? 'Elecciones Legislativas'
        : 'Elecciones Presidenciales';
    pushOnce(
      `election-m${next.month}`,
      `${label}: ${electionOutcome.won ? 'Triunfo' : 'Derrota'}`,
      electionOutcome.headline,
      'political'
    );
  }

  // 6. Critical encaje breach (< -USD 2.000M or deep breach < -USD 5.000M)
  if (prev.netReservesUsdM >= ENCAJE_ALERT_THRESHOLD_USD_M && next.netReservesUsdM < ENCAJE_ALERT_THRESHOLD_USD_M) {
    pushOnce(
      `encaje-breach-m${next.month}`,
      'Perforación crítica de encajes',
      `Las reservas netas cayeron a ${formatUsdM(next.netReservesUsdM)} (debajo de -USD 2.000M), activando riesgo de retiros de depósitos en USD.`,
      'critical'
    );
  } else if (prev.netReservesUsdM >= -5000 && next.netReservesUsdM < -5000) {
    pushOnce(
      `encaje-deep-m${next.month}`,
      'Zona crítica de reservas (< -USD 5.000M)',
      `El balance perforó -USD 5.000M (${formatUsdM(next.netReservesUsdM)}), acercándose al límite sistémico de default.`,
      'critical'
    );
  }

  // 7. Inflation spiral crossing >= 15%
  if (prev.monthlyInflation < 15.0 && next.monthlyInflation >= 15.0) {
    pushOnce(
      'inflation-spiral-15',
      'Espiral inflacionaria (>= 15% mensual)',
      `La inflación mensual saltó a ${formatNumber(next.monthlyInflation, 1)}%, poniendo en alerta el ancla nominal.`,
      'critical'
    );
  }

  // 7. Semestral Credit Rating Action (Upgrade or Downgrade)
  if (semestralRatingReport && semestralRatingReport.action !== 'affirmed') {
    const isUpgrade = semestralRatingReport.action === 'upgrade';
    pushOnce(
      `credit-rating-${semestralRatingReport.action}-m${semestralRatingReport.month}`,
      isUpgrade
        ? `Upgrade Crediticio a ${semestralRatingReport.newRating}`
        : semestralRatingReport.action === 'downgrade'
          ? `Downgrade Crediticio a ${semestralRatingReport.newRating}`
          : `Perspectiva Negativa (${semestralRatingReport.newRating})`,
      semestralRatingReport.headline,
      isUpgrade ? 'positive' : 'critical'
    );
  }

  // 8. International Black Swan onset milestone
  const activeBs = next.globalContext.activeBlackSwan;
  if (activeBs && activeBs.justTriggered) {
    pushOnce(
      `black-swan-${activeBs.id}-m${next.month}`,
      `Cisne Negro: ${activeBs.title} (${activeBs.totalTurns} turnos)`,
      `${activeBs.description} Impacto: ${activeBs.effectSummary}.`,
      activeBs.tone === 'positive' ? 'positive' : 'critical'
    );
  }

  return added;
}

/**
 * Layer 3 — Modo Sandbox / Laboratorio Económico (Inyectar Shock Manual)
 */
export const SANDBOX_SHOCK_PRESETS: SandboxShockPreset[] = [
  {
    id: 'devaluation-30',
    label: 'Devaluación 30%',
    shortTag: '+30% Oficial',
    description: 'Salto discreto del dólar oficial para observar Pass-Through, compresión de brecha e ITCRM en vivo.',
    tone: 'warning',
  },
  {
    id: 'soy-boom',
    label: 'Boom de Soja',
    shortTag: 'Commodities 135',
    description: 'Fuerte suba de precios agroexportadores (+USD 1.400M reservas y alivio cambiario).',
    tone: 'positive',
  },
  {
    id: 'bank-run',
    label: 'Corrida Bancaria',
    shortTag: 'Pánico Depósitos',
    description: 'Retiros masivos en sucursales (-USD 1.200M reservas, caída de bancos y salto de brecha).',
    tone: 'critical',
  },
  {
    id: 'massive-emission',
    label: 'Emisión Masiva',
    shortTag: '+$5,5 B Base',
    description: 'Inyección monetaria directa a la Base (+$5,5 B) para testear rezagos inflacionarios y brecha.',
    tone: 'critical',
  },
];

export function applySandboxManualShock(
  rawCurrent: MacroSnapshot,
  shockId: SandboxShockId,
  currentLagQueueTrn: number[]
): {
  updatedSnapshot: MacroSnapshot;
  injectedShock: EconomicShock;
  updatedLagQueueTrn: number[];
  notice: string;
  milestone: Milestone;
} {
  const current = sanitizeSnapshot(rawCurrent);
  const lagQueue = [...currentLagQueueTrn];

  if (shockId === 'devaluation-30') {
    const isUnified = countActiveCepoLayers(current.cepoLayers) === 0;
    const pt = calculateDynamicPassThroughRate(current.fxGap, isUnified);
    const nextOfficialFx = round1(current.officialFx * 1.3);
    const nextFxGap = round1(safeClamp(current.fxGap * 0.55, 1.5, 250, 10));
    const nextFinancialFx = round1(nextOfficialFx * (1 + nextFxGap / 100));
    const directPassThroughPp = round1(30 * pt.rate * 0.55);
    const nextInflation = round1(safeClamp(current.monthlyInflation + directPassThroughPp, 0.2, 50));
    const nextItcrm = round1(safeClamp(current.itcrm * (1.3 / (1 + directPassThroughPp / 100)), 45, 190));

    const updatedSnapshot = sanitizeSnapshot({
      ...current,
      officialFx: nextOfficialFx,
      financialFx: nextFinancialFx,
      fxGap: nextFxGap,
      monthlyInflation: nextInflation,
      remInflation3m: round1(current.remInflation3m + directPassThroughPp * 0.7),
      itcrm: nextItcrm,
      sectors: {
        ...current.sectors,
        exporters: Math.min(100, current.sectors.exporters + 14),
      },
    });
    const injectedShock: EconomicShock = {
      id: `sandbox-deval30-m${current.month}`,
      title: 'Laboratorio: Devaluación Discreta del 30%',
      description: `Salto cambiario manual (+30% oficial hasta $${Math.round(nextOfficialFx).toLocaleString('es-AR')}) con Pass-Through estimado del ${pt.ratePct}%.`,
      category: 'Financiero',
      severity: 'negative',
      inflationPressure: round1(30 * pt.rate * 0.35),
      reservesImpactUsdM: 450,
      fxGapPressure: -8,
      activityImpact: -1.1,
      treasuryNeedDeltaBn: 0.15,
    };
    const notice = `Shock inyectado: Devaluación del 30% (Oficial $${Math.round(nextOfficialFx).toLocaleString('es-AR')} · Pass-Through ${pt.ratePct}% · ITCRM ${formatNumber(nextItcrm, 1)}).`;
    return {
      updatedSnapshot,
      injectedShock,
      updatedLagQueueTrn: lagQueue,
      notice,
      milestone: createEventMilestone(
        `sandbox-deval30-m${current.month}-${Date.now()}`,
        'Laboratorio: Devaluación del 30%',
        notice,
        'political',
        updatedSnapshot
      ),
    };
  }

  if (shockId === 'soy-boom') {
    const nextComm = 135;
    const updatedSnapshot = sanitizeSnapshot({
      ...current,
      netReservesUsdM: current.netReservesUsdM + 1400,
      fxGap: round1(Math.max(1.0, current.fxGap - 6.0)),
      activityIndex: round1(current.activityIndex + 1.4),
      globalContext: {
        ...current.globalContext,
        commoditiesIndex: nextComm,
        commoditiesDelta: nextComm - current.globalContext.commoditiesIndex,
        lastUpdatedMonth: current.month,
        summary: 'Shock de laboratorio: Boom extraordinario de soja y energía (Commodities en 135 pts).',
      },
      sectors: {
        ...current.sectors,
        exporters: Math.min(100, current.sectors.exporters + 16),
      },
    });
    const injectedShock: EconomicShock = {
      id: `sandbox-soy-m${current.month}`,
      title: 'Laboratorio: Boom Internacional de Soja y Energía',
      description: 'Rally global de commodities (Índice en 135 pts) acelera la liquidación agroexportadora y fortalece las reservas.',
      category: 'Externo',
      severity: 'positive',
      inflationPressure: -0.4,
      reservesImpactUsdM: 950,
      fxGapPressure: -5.5,
      activityImpact: 1.5,
      treasuryNeedDeltaBn: -0.35,
    };
    const notice = 'Shock inyectado: Boom de Soja (+USD 1.400M reservas inmediatas · Commodities en 135 pts).';
    return {
      updatedSnapshot,
      injectedShock,
      updatedLagQueueTrn: lagQueue,
      notice,
      milestone: createEventMilestone(
        `sandbox-soy-m${current.month}-${Date.now()}`,
        'Laboratorio: Boom de Soja',
        notice,
        'positive',
        updatedSnapshot
      ),
    };
  }

  if (shockId === 'bank-run') {
    const nextFxGap = round1(safeClamp(current.fxGap + 12.0, 1, 280));
    const updatedSnapshot = sanitizeSnapshot({
      ...current,
      netReservesUsdM: current.netReservesUsdM - 1200,
      usdDepositEncajesUsdM: Math.max(2000, (current.usdDepositEncajesUsdM ?? BASE_USD_ENCAJES_USD_M) - 650),
      fxGap: nextFxGap,
      financialFx: round1(current.officialFx * (1 + nextFxGap / 100)),
      credibility: Math.max(0, current.credibility - 10),
      sectors: {
        ...current.sectors,
        banks: Math.max(5, current.sectors.banks - 25),
      },
    });
    const injectedShock: EconomicShock = {
      id: `sandbox-bankrun-m${current.month}`,
      title: 'Laboratorio: Corrida Bancaria y Retiro de Depósitos',
      description: 'Pánico en ventanillas financieras drena depósitos en dólares y dispara la demanda de dólares financieros.',
      category: 'Financiero',
      severity: 'critical',
      inflationPressure: 1.4,
      reservesImpactUsdM: -900,
      fxGapPressure: 11.0,
      activityImpact: -2.0,
      treasuryNeedDeltaBn: 0.4,
    };
    const notice = 'Shock inyectado: Corrida Bancaria (-USD 1.200M reservas · Bancos -25 pts · Brecha +12 pp).';
    return {
      updatedSnapshot,
      injectedShock,
      updatedLagQueueTrn: lagQueue,
      notice,
      milestone: createEventMilestone(
        `sandbox-bankrun-m${current.month}-${Date.now()}`,
        'Laboratorio: Corrida Bancaria',
        notice,
        'critical',
        updatedSnapshot
      ),
    };
  }

  // 'massive-emission'
  const injectionTrn = 5.5;
  const nextBase = round2(current.monetaryBaseTrn + injectionTrn);
  const nextFxGap = round1(safeClamp(current.fxGap + 14.0, 1, 280));
  const updatedSnapshot = sanitizeSnapshot({
    ...current,
    monetaryBaseTrn: nextBase,
    totalMonetaryStockTrn: round2(nextBase + current.remuneratedLiabilitiesTrn),
    fxGap: nextFxGap,
    financialFx: round1(current.officialFx * (1 + nextFxGap / 100)),
    remInflation3m: round1(current.remInflation3m + 2.4),
    credibility: Math.max(0, current.credibility - 8),
  });
  const injectedShock: EconomicShock = {
    id: `sandbox-emission-m${current.month}`,
    title: 'Laboratorio: Emisión Monetaria Masiva (+$5,5 B)',
    description: 'Inyección directa de liquidez sin respaldo sobre la Base Monetaria dispara presiones inflacionarias y cambiarias.',
    category: 'Fiscal',
    severity: 'critical',
    inflationPressure: 3.4,
    reservesImpactUsdM: -450,
    fxGapPressure: 12.0,
    activityImpact: 0.4,
    treasuryNeedDeltaBn: 0.9,
  };
  const updatedLagQueueTrn = [injectionTrn, ...lagQueue].slice(0, 2);
  const notice = 'Shock inyectado: Emisión Masiva (+$5,50 B a la Base Monetaria · Brecha +14 pp · Rezagos activados).';
  return {
    updatedSnapshot,
    injectedShock,
    updatedLagQueueTrn,
    notice,
    milestone: createEventMilestone(
      `sandbox-emission-m${current.month}-${Date.now()}`,
      'Laboratorio: Emisión Masiva',
      notice,
      'critical',
      updatedSnapshot
    ),
  };
}

function computeCompoundedInflationPct(snapshots: MacroSnapshot[]): number {
  if (snapshots.length <= 1) return 0;
  // Compound months after initial Month 1 snapshot
  const monthsAfterStart = snapshots.slice(1);
  const factor = monthsAfterStart.reduce(
    (acc, snap) => acc * (1 + safeClamp(snap.monthlyInflation, 0, 60, 0) / 100),
    1
  );
  return round1(safeClamp((factor - 1) * 100, 0, 500000, 0), 0);
}

/**
 * Layer 3 — Comparativa contra "Piloto Automático"
 * Runs a deterministic parallel simulation using the exact same external shocks experienced during
 * the mandate, while keeping the Month 1 initial levers frozen (no policy intervention).
 */
export function simulateBaselineAutopilot(
  scenarioId: ScenarioId,
  playerHistory: MacroSnapshot[],
  shockSequence: EconomicShock[],
  scenarioConfigOverride?: ScenarioConfig
): AutopilotComparisonResult {
  const cfg =
    scenarioConfigOverride ??
    (scenarioId in SCENARIOS
      ? SCENARIOS[scenarioId as LegacyScenarioId]
      : SCENARIOS['herencia-critica']);
  const initialSnap = sanitizeSnapshot(cfg.initialState);
  const playerMandate = playerHistory
    .filter((s) => s.month >= initialSnap.month)
    .map((s) => sanitizeSnapshot(s));

  if (playerMandate.length <= 1) {
    return {
      baselineHistory: [initialSnap],
      playerCumulativeInflationPct: 0,
      baselineCumulativeInflationPct: 0,
      cumulativeInflationDiffPct: 0,
      reservesDiffUsdM: 0,
      activityDiffPts: 0,
      summaryText:
        'Aún no hay suficientes turnos ejecutados para contrastar tu gestión contra el escenario Piloto Automático.',
    };
  }

  const steps = playerMandate.length - 1;
  const frozenPolicy: PolicyDecision = {
    ...clonePolicyBaseline(cfg.initialPolicy),
    cepoLayers: { ...cfg.initialPolicy.cepoLayers },
    statement: '',
  };

  let simCurrent = initialSnap;
  let simTrailing = [...cfg.trailingMonthlyInflations];
  let simLagQueue: number[] = [];
  let simRofex: RofexContract[] = [];
  const baselineHistory: MacroSnapshot[] = [initialSnap];

  for (let i = 0; i < steps; i++) {
    const shockForTurn = shockSequence[i] ?? {
      ...cfg.initialShock,
      id: `baseline-shock-${i + 1}`,
      inflationPressure: round1(cfg.initialShock.inflationPressure * 0.4),
      reservesImpactUsdM: Math.round(cfg.initialShock.reservesImpactUsdM * 0.35),
      fxGapPressure: round1(cfg.initialShock.fxGapPressure * 0.35),
      activityImpact: round1(cfg.initialShock.activityImpact * 0.35),
    };

    const calc = calculateBaseTurn(simCurrent, frozenPolicy, shockForTurn, {
      trailingMonthlyInflations: simTrailing,
      unsterilizedLagQueueTrn: simLagQueue,
      activeRofexContracts: simRofex,
      activeAgreement: null,
      imfWaiversUsed: 0,
      disableRandomBlackSwans: true,
      disableRandomCityLeaks: true,
    });

    // Align dateLabel & month with the corresponding player mandate point
    const targetPoint = playerMandate[i + 1];
    simCurrent = sanitizeSnapshot({
      ...calc.nextBaseSnapshot,
      month: targetPoint.month,
      dateLabel: targetPoint.dateLabel,
    });
    simTrailing = calc.updatedTrailingInflations;
    simLagQueue = calc.nextUnsterilizedLagQueueTrn;
    simRofex = calc.nextRofexContracts;
    baselineHistory.push(simCurrent);
  }

  const playerFinal = playerMandate[playerMandate.length - 1];
  const baselineFinal = baselineHistory[baselineHistory.length - 1];

  const playerCumulativeInflationPct = computeCompoundedInflationPct(playerMandate);
  const baselineCumulativeInflationPct = computeCompoundedInflationPct(baselineHistory);
  // Positive = player avoided inflation vs autopilot
  const cumulativeInflationDiffPct = round1(
    baselineCumulativeInflationPct - playerCumulativeInflationPct
  );
  const reservesDiffUsdM = Math.round(
    playerFinal.netReservesUsdM - baselineFinal.netReservesUsdM
  );
  const activityDiffPts = round1(playerFinal.activityIndex - baselineFinal.activityIndex);

  const infPhrase =
    cumulativeInflationDiffPct >= 0.5
      ? `evitó un +${formatNumber(cumulativeInflationDiffPct, 1)}% de inflación acumulada`
      : cumulativeInflationDiffPct <= -0.5
        ? `acumuló +${formatNumber(Math.abs(cumulativeInflationDiffPct), 1)}% más de inflación`
        : 'mantuvo una inflación acumulada similar';

  const resPhrase =
    reservesDiffUsdM >= 100
      ? `sumó +${formatUsdM(reservesDiffUsdM)} de reservas netas`
      : reservesDiffUsdM <= -100
        ? `perdió ${formatUsdM(reservesDiffUsdM)} adicionales de reservas netas`
        : 'cerró con reservas similares';

  const summaryText = `Tu gestión ${infPhrase} y ${resPhrase} respecto a mantener las palancas iniciales en Piloto Automático.`;

  return {
    baselineHistory,
    playerCumulativeInflationPct,
    baselineCumulativeInflationPct,
    cumulativeInflationDiffPct,
    reservesDiffUsdM,
    activityDiffPts,
    summaryText,
  };
}

// ============================================================================
// BLOQUE 3: TEST DE ESTRÉS BANCARIO (LCR), CALIFICADORAS SEMESTRALES Y BOLETÍN
// ============================================================================

export const CREDIT_RATING_SCALE: CreditRatingGrade[] = [
  'D',
  'CCC',
  'B-',
  'B',
  'B+',
  'BB-',
  'BB+',
];

export const CREDIT_RATING_META: Record<
  CreditRatingGrade,
  {
    label: string;
    baseRepoRatePct: number;
    baseRolloverBonusPp: number;
    scoreThreshold: number;
  }
> = {
  D: {
    label: 'Default / Crisis Terminal',
    baseRepoRatePct: 18.5,
    baseRolloverBonusPp: -8,
    scoreThreshold: 0,
  },
  CCC: {
    label: 'Riesgo Crediticio Muy Alto',
    baseRepoRatePct: 14.5,
    baseRolloverBonusPp: -4,
    scoreThreshold: 22,
  },
  'B-': {
    label: 'Altamente Especulativo',
    baseRepoRatePct: 11.5,
    baseRolloverBonusPp: -2,
    scoreThreshold: 38,
  },
  B: {
    label: 'Especulativo',
    baseRepoRatePct: 9.5,
    baseRolloverBonusPp: 0,
    scoreThreshold: 54,
  },
  'B+': {
    label: 'Especulativo en Mejora',
    baseRepoRatePct: 8.0,
    baseRolloverBonusPp: 3,
    scoreThreshold: 68,
  },
  'BB-': {
    label: 'Grado Especulativo Sólido',
    baseRepoRatePct: 6.8,
    baseRolloverBonusPp: 5,
    scoreThreshold: 80,
  },
  'BB+': {
    label: 'Grado Especulativo Estable',
    baseRepoRatePct: 5.5,
    baseRolloverBonusPp: 8,
    scoreThreshold: 90,
  },
};

export function getCreditRatingIndex(grade: CreditRatingGrade): number {
  const idx = CREDIT_RATING_SCALE.indexOf(grade);
  return idx >= 0 ? idx : 1;
}

export function getCreditRatingEconomics(
  grade: CreditRatingGrade,
  outlook: CreditRatingOutlook
): {
  gradeIndex: number;
  label: string;
  repoAnnualRatePct: number;
  rolloverBonusPp: number;
} {
  const meta = CREDIT_RATING_META[grade] ?? CREDIT_RATING_META.CCC;
  const outlookRepoAdj = outlook === 'Negativa' ? 1.0 : outlook === 'Positiva' ? -0.5 : 0;
  const outlookRolloverAdj = outlook === 'Negativa' ? -2 : outlook === 'Positiva' ? 1 : 0;
  return {
    gradeIndex: getCreditRatingIndex(grade),
    label: meta.label,
    repoAnnualRatePct: round1(meta.baseRepoRatePct + outlookRepoAdj),
    rolloverBonusPp: meta.baseRolloverBonusPp + outlookRolloverAdj,
  };
}

function scoreSnapshotForRating(snap: {
  netReservesUsdM: number;
  fxGap: number;
  monthlyInflation: number;
  credibility: number;
}): number {
  const reservesPts = safeClamp(((snap.netReservesUsdM + 6000) / 22000) * 35, 0, 35, 10);
  const inflationPts = safeClamp(((16 - snap.monthlyInflation) / 15) * 25, 0, 25, 10);
  const gapPts = safeClamp(((110 - snap.fxGap) / 110) * 20, 0, 20, 8);
  const credPts = safeClamp((snap.credibility / 100) * 20, 0, 20, 8);
  return Math.round(safeClamp(reservesPts + inflationPts + gapPts + credPts, 0, 100, 40));
}

function gradeFromScore(score: number): CreditRatingGrade {
  if (score >= 90) return 'BB+';
  if (score >= 80) return 'BB-';
  if (score >= 68) return 'B+';
  if (score >= 54) return 'B';
  if (score >= 38) return 'B-';
  if (score >= 22) return 'CCC';
  return 'D';
}

export function createInitialCreditRating(snap: {
  month: number;
  netReservesUsdM: number;
  fxGap: number;
  monthlyInflation: number;
  credibility: number;
  scenarioId?: ScenarioId;
  isProcedural?: boolean;
}): CreditRatingState {
  const score = scoreSnapshotForRating(snap);
  let grade: CreditRatingGrade = gradeFromScore(score);
  let outlook: CreditRatingOutlook = 'Estable';

  if (snap.isProcedural || snap.scenarioId === 'estabilizacion-ordenada' || snap.scenarioId === 'equilibrio-fragil' || snap.scenarioId === 'colapso-sistemico') {
    outlook = score < 32 ? 'Negativa' : score >= 70 ? 'Positiva' : 'Estable';
  } else if (snap.scenarioId === 'herencia-critica' || snap.scenarioId === 'silla-caliente') {
    grade = 'CCC';
    outlook = 'Negativa';
  } else if (snap.scenarioId === 'atraso-elecciones') {
    grade = 'B-';
    outlook = 'Estable';
  } else if (snap.scenarioId === 'caja-conversion') {
    grade = 'B-';
    outlook = 'Negativa';
  } else if (snap.scenarioId === 'estabilizacion-fragil') {
    grade = 'B';
    outlook = 'Positiva';
  } else if (snap.scenarioId === 'super-ciclo-commodities') {
    grade = 'B+';
    outlook = 'Estable';
  } else {
    outlook = score < 32 ? 'Negativa' : score >= 70 ? 'Positiva' : 'Estable';
  }

  const econ = getCreditRatingEconomics(grade, outlook);
  return {
    grade,
    outlook,
    lastEvaluatedMonth: snap.month,
    repoAnnualRatePct: econ.repoAnnualRatePct,
    rolloverBonusPp: econ.rolloverBonusPp,
    score,
    semesterStartReservesUsdM: snap.netReservesUsdM,
    semesterTreasuryEmissions: 0,
    semesterAnchorBreaches: 0,
    lastReport: null,
  };
}

export function normalizeCreditRatingState(
  raw: CreditRatingState | undefined,
  fallbackSnap: {
    month: number;
    netReservesUsdM: number;
    fxGap: number;
    monthlyInflation: number;
    credibility: number;
    scenarioId?: ScenarioId;
    isProcedural?: boolean;
  }
): CreditRatingState {
  if (!raw || !CREDIT_RATING_SCALE.includes(raw.grade)) {
    return createInitialCreditRating(fallbackSnap);
  }
  const outlook: CreditRatingOutlook =
    raw.outlook === 'Negativa' || raw.outlook === 'Positiva' || raw.outlook === 'Estable'
      ? raw.outlook
      : 'Estable';
  const econ = getCreditRatingEconomics(raw.grade, outlook);
  return {
    grade: raw.grade,
    outlook,
    lastEvaluatedMonth: Math.round(safeClamp(raw.lastEvaluatedMonth ?? fallbackSnap.month, -12, 999, fallbackSnap.month)),
    repoAnnualRatePct: econ.repoAnnualRatePct,
    rolloverBonusPp: econ.rolloverBonusPp,
    score: Math.round(safeClamp(raw.score ?? scoreSnapshotForRating(fallbackSnap), 0, 100, 45)),
    semesterStartReservesUsdM: Math.round(
      safeFinite(raw.semesterStartReservesUsdM, fallbackSnap.netReservesUsdM)
    ),
    semesterTreasuryEmissions: Math.max(0, Math.round(safeFinite(raw.semesterTreasuryEmissions, 0))),
    semesterAnchorBreaches: Math.max(0, Math.round(safeFinite(raw.semesterAnchorBreaches, 0))),
    lastReport: raw.lastReport ?? null,
  };
}

/**
 * Semestral Sovereign & Monetary Credit Rating Review (Months 6, 12, 18, 24, 30, 36, 42, 48).
 * Evaluates Net Reserves trajectory, Nominal Anchor compliance, BCRA Independence, and FX Gap.
 */
export function evaluateSemestralCreditRating(
  prevRating: CreditRatingState,
  current: {
    month: number;
    dateLabel: string;
    netReservesUsdM: number;
    monthlyInflation: number;
    fxGap: number;
    credibility: number;
    nominalAnchor?: NominalAnchorState;
    scenarioId?: ScenarioId;
    presidentArchetype?: PresidentArchetypeId;
  }
): {
  nextRatingState: CreditRatingState;
  report: SemestralRatingReport;
} {
  const reservesChange6m = Math.round(current.netReservesUsdM - prevRating.semesterStartReservesUsdM);
  const isStricterPragmatic = current.presidentArchetype === 'pragmatic-desk';

  // 1. Reserves Trajectory (0..25)
  const reservesLevelPts = safeClamp(((current.netReservesUsdM + 6000) / 20000) * 15, 0, 15, 6);
  const reservesTrendPts = safeClamp(((reservesChange6m + 2000) / 5500) * 10, 0, 10, 4);
  const pragmaticReservesStrictness = isStricterPragmatic && reservesChange6m < 2000 ? -3 : 0;
  const reservesScore = Math.round(
    safeClamp(reservesLevelPts + reservesTrendPts + pragmaticReservesStrictness, 0, 25, 10)
  );
  const reservesDetail =
    reservesChange6m >= 1200
      ? `Fuerte acumulación semestral (${formatSignedIntDelta(reservesChange6m, 'USD ', 'M')}) hasta ${formatUsdM(current.netReservesUsdM)}.`
      : reservesChange6m <= -1200
        ? `Drenaje pronunciado de divisas (${formatSignedIntDelta(reservesChange6m, 'USD ', 'M')}); netas en ${formatUsdM(current.netReservesUsdM)}.`
        : `Reservas netas en ${formatUsdM(current.netReservesUsdM)} (variación semestral: ${formatSignedIntDelta(reservesChange6m, 'USD ', 'M')}).`;

  // 2. Nominal Anchor Compliance (0..25)
  const anchorBreaches = prevRating.semesterAnchorBreaches;
  const hitBonus =
    current.nominalAnchor?.regime === 'inflation-targeting'
      ? Math.min(4, current.nominalAnchor.inflationHitStreak * 1.5)
      : current.nominalAnchor?.regime === 'fx-bands' && !current.nominalAnchor.bandBroken
        ? 3
        : 2;
  const anchorScore = Math.round(
    safeClamp(
      21 + hitBonus - anchorBreaches * 6 - (current.nominalAnchor?.bandBroken ? 7 : 0),
      0,
      25,
      12
    )
  );
  const anchorLabel = current.nominalAnchor
    ? NOMINAL_ANCHOR_META[current.nominalAnchor.regime].label
    : 'Ancla Monetaria';
  const anchorDetail =
    anchorBreaches === 0
      ? `Cumplimiento pleno del régimen de ${anchorLabel} sin desvíos durante el semestre.`
      : `${anchorBreaches} desvío(s) respecto al compromiso de ${anchorLabel} en los últimos 6 meses.`;

  // 3. BCRA Independence (0..25)
  const emissions = prevRating.semesterTreasuryEmissions;
  const emissionPenaltyPerMonth = isStricterPragmatic ? 10 : 8;
  const independenceScore = Math.round(
    safeClamp(25 - emissions * emissionPenaltyPerMonth - (current.credibility < 30 ? 4 : 0), 0, 25, 14)
  );
  const independenceDetail =
    emissions === 0
      ? 'Independencia estricta: cero asistencia monetaria directa al Tesoro en el semestre.'
      : `Asistencia monetaria al Tesoro en ${emissions} de los últimos 6 meses erosiona la autonomía${isStricterPragmatic ? ' (auditoría estricta)' : ''}.`;

  // 4. FX Gap & Disinflation Stability (0..25)
  const gapPts = safeClamp(((95 - current.fxGap) / 95) * 14, 0, 14, 6);
  const infPts = safeClamp(((14 - current.monthlyInflation) / 13) * 11, 0, 11, 5);
  const fxGapScore = Math.round(safeClamp(gapPts + infPts, 0, 25, 10));
  const fxGapDetail =
    current.fxGap < 15 && current.monthlyInflation < 3.5
      ? `Brecha comprimida (${formatNumber(current.fxGap, 1)}%) e IPC controlado (${formatNumber(current.monthlyInflation, 1)}%).`
      : current.fxGap >= 60 || current.monthlyInflation >= 10
        ? `Severas distorsiones cambiarias (brecha ${formatNumber(current.fxGap, 1)}%) e IPC en ${formatNumber(current.monthlyInflation, 1)}%.`
        : `Brecha cambiaria en ${formatNumber(current.fxGap, 1)}% con inflación mensual en ${formatNumber(current.monthlyInflation, 1)}%.`;

  const pragmaticCompositeAuditPenalty = isStricterPragmatic ? -3 : 0;
  const compositeScore = Math.round(
    safeClamp(
      reservesScore + anchorScore + independenceScore + fxGapScore + pragmaticCompositeAuditPenalty,
      0,
      100,
      45
    )
  );

  const prevIdx = getCreditRatingIndex(prevRating.grade);
  const targetGrade = gradeFromScore(compositeScore);
  const targetIdx = getCreditRatingIndex(targetGrade);

  let nextIdx = prevIdx;
  let newOutlook: CreditRatingOutlook = prevRating.outlook;
  let action: CreditRatingAction = 'affirmed';

  if (current.netReservesUsdM <= -6500 || current.monthlyInflation >= 24) {
    // Severe crisis forces immediate downgrade toward D / CCC
    nextIdx = Math.max(0, prevIdx - 1);
    newOutlook = 'Negativa';
    action = nextIdx < prevIdx ? 'downgrade' : 'outlook-negative';
  } else if (targetIdx > prevIdx || compositeScore >= prevRating.score + 10) {
    nextIdx = Math.min(CREDIT_RATING_SCALE.length - 1, prevIdx + 1);
    newOutlook = compositeScore >= 82 ? 'Positiva' : 'Estable';
    action = nextIdx > prevIdx ? 'upgrade' : 'affirmed';
  } else if (targetIdx < prevIdx || compositeScore <= prevRating.score - 12) {
    nextIdx = Math.max(0, prevIdx - 1);
    newOutlook = 'Negativa';
    action = nextIdx < prevIdx ? 'downgrade' : 'outlook-negative';
  } else if (compositeScore <= prevRating.score - 5 || (compositeScore < 45 && current.netReservesUsdM < 0)) {
    if (prevRating.outlook !== 'Negativa') {
      newOutlook = 'Negativa';
      action = 'outlook-negative';
    } else {
      newOutlook = 'Negativa';
      action = 'affirmed';
    }
  } else if (compositeScore >= prevRating.score + 5 && prevRating.outlook !== 'Positiva') {
    newOutlook = prevRating.outlook === 'Negativa' ? 'Estable' : 'Positiva';
    action = 'affirmed';
  }

  const newRating = CREDIT_RATING_SCALE[nextIdx];
  const econ = getCreditRatingEconomics(newRating, newOutlook);

  let credibilityDelta = 0;
  let fxGapDelta = 0;
  let headline = '';

  if (action === 'upgrade') {
    credibilityDelta = 4;
    fxGapDelta = -2.5;
    headline = `UPGRADE SEMESTRAL (${prevRating.grade} → ${newRating}, Perspectiva ${newOutlook}): mejora de reservas y disciplina monetaria abaratan líneas Repo (${formatNumber(econ.repoAnnualRatePct, 1)}% USD) y suman +4 pts de Credibilidad.`;
  } else if (action === 'downgrade') {
    credibilityDelta = -5;
    fxGapDelta = 5.0;
    headline = `DOWNGRADE SEMESTRAL (${prevRating.grade} → ${newRating}, Perspectiva ${newOutlook}): deterioro externo o monetario encarece el crédito (${formatNumber(econ.repoAnnualRatePct, 1)}% USD), presiona la brecha (+5,0 pp) y resta -5 pts de Credibilidad.`;
  } else if (action === 'outlook-negative') {
    credibilityDelta = -5;
    fxGapDelta = 3.5;
    headline = `REVISIÓN A PERSPECTIVA NEGATIVA (${newRating}): advertencia de agencias por fragilidad en balance y brecha (+3,5 pp brecha, -5 pts Credibilidad).`;
  } else {
    headline = `CALIFICACIÓN RATIFICADA (${newRating} · Perspectiva ${newOutlook}): las agencias mantienen la nota vigente con costo Repo en ${formatNumber(econ.repoAnnualRatePct, 1)}% anual en dólares.`;
  }

  const agencyCommentaries: AgencyCommentary[] = [
    {
      agency: "S&P / Moody's",
      role: 'Calificadora Soberana Internacional',
      stance: action === 'upgrade' ? 'positive' : action === 'affirmed' ? 'neutral' : 'negative',
      comment:
        action === 'upgrade'
          ? `Elevamos la nota de largo plazo a ${newRating} (${newOutlook}). La acumulación de reservas (${formatUsdM(current.netReservesUsdM)}) y el respeto al ancla de ${anchorLabel} reducen el riesgo de refinanciación.`
          : action === 'downgrade' || action === 'outlook-negative'
            ? `Revisamos a ${newRating} con perspectiva ${newOutlook}. ${emissions > 0 ? 'La asistencia fiscal al Tesoro debilita la autonomía del BCRA.' : 'La debilidad en reservas netas y la brecha cambiaria elevan el riesgo soberano.'}`
            : `Ratificamos ${newRating} (${newOutlook}) a la espera de mayor evidencia sostenida en acumulación de reservas netas y convergencia inflacionaria.`,
    },
    {
      agency: 'JP Morgan',
      role: 'Banca de Inversión · LatAm Research',
      stance:
        action === 'upgrade' || (action === 'affirmed' && newOutlook === 'Positiva')
          ? 'positive'
          : action === 'affirmed'
            ? 'neutral'
            : 'negative',
      comment:
        action === 'upgrade'
          ? `Overweight en deuda soberana y curvas en pesos. El upgrade a ${newRating} comprime el spread de líneas Repo internacionales hacia ${formatNumber(econ.repoAnnualRatePct, 1)}% TNA USD y fortalece el rollover.`
          : action === 'downgrade' || action === 'outlook-negative'
            ? `Underweight táctico: el recorte crediticio encarece el financiamiento externo a ${formatNumber(econ.repoAnnualRatePct, 1)}% USD y dispara cobertura en dólares financieros (CCL/MEP).`
            : `Neutral / Marketweight: mantenemos exposición selectiva en Letras del BCRA mientras la brecha (${formatNumber(current.fxGap, 1)}%) siga contenida.`,
    },
    {
      agency: 'Consultora Macro Local',
      role: 'Informe Mensual de la City',
      stance:
        current.monthlyInflation < 3.5 && emissions === 0
          ? 'positive'
          : current.monthlyInflation >= 8 || current.fxGap >= 60
            ? 'negative'
            : 'neutral',
      comment:
        emissions === 0 && current.fxGap < 25
          ? `El Directorio consolida consistencia macro: cero emisión fiscal en el semestre y brecha en ${formatNumber(current.fxGap, 1)}% mejoran la renovación de plazos fijos y Letras.`
          : `La City sigue de cerca la sostenibilidad del balance: con IPC en ${formatNumber(current.monthlyInflation, 1)}% y reservas en ${formatUsdM(current.netReservesUsdM)}, el margen de error para el próximo semestre es acotado.`,
    },
  ];

  const report: SemestralRatingReport = {
    month: current.month,
    dateLabel: current.dateLabel,
    previousRating: prevRating.grade,
    newRating,
    previousOutlook: prevRating.outlook,
    newOutlook,
    action,
    compositeScore,
    credibilityDelta,
    fxGapDelta,
    repoAnnualRatePct: econ.repoAnnualRatePct,
    rolloverBonusPp: econ.rolloverBonusPp,
    headline,
    criteriaBreakdown: {
      reservesTrajectory: {
        label: 'Trayectoria de Reservas Netas',
        score: reservesScore,
        detail: reservesDetail,
      },
      nominalAnchorCompliance: {
        label: 'Cumplimiento del Ancla Nominal',
        score: anchorScore,
        detail: anchorDetail,
      },
      bcraIndependence: {
        label: 'Independencia del BCRA',
        score: independenceScore,
        detail: independenceDetail,
      },
      fxGapStability: {
        label: 'Brecha Cambiaria y Precios',
        score: fxGapScore,
        detail: fxGapDetail,
      },
    },
    agencyCommentaries,
  };

  const nextRatingState: CreditRatingState = {
    grade: newRating,
    outlook: newOutlook,
    lastEvaluatedMonth: current.month,
    repoAnnualRatePct: econ.repoAnnualRatePct,
    rolloverBonusPp: econ.rolloverBonusPp,
    score: compositeScore,
    semesterStartReservesUsdM: current.netReservesUsdM,
    semesterTreasuryEmissions: 0,
    semesterAnchorBreaches: 0,
    lastReport: report,
  };

  return { nextRatingState, report };
}

/**
 * Interactive Bank Stress Test Simulator (diagnostic tool, does not consume turns).
 * Evaluates Liquidity Coverage Ratio (LCR %), Post-Shock Net Reserves, and Emergency Rediscount Emission.
 */
export function runBankStressTest(
  rawSnapshot: MacroSnapshot,
  params: StressTestParams
): StressTestResult {
  const snap = sanitizeSnapshot(rawSnapshot);
  const fxJumpPct = safeClamp(params.fxJumpPct, 0, 80, 0);
  const pesoRunPct = safeClamp(params.pesoDepositRunPct, 0, 50, 0);
  const usdRunPct = safeClamp(params.usdDepositRunPct, 0, 60, 0);

  const encajesUsdM = snap.usdDepositEncajesUsdM ?? BASE_USD_ENCAJES_USD_M;
  const grossReservesUsdM =
    snap.grossReservesUsdM ??
    Math.max(0, Math.round(snap.netReservesUsdM + encajesUsdM + (snap.activeSwapsUsdM ?? 1500)));

  // System deposit bases inferred from current BCRA balance sheet
  const privateUsdDepositsUsdM = Math.round(Math.max(6000, encajesUsdM * 1.6));
  const privatePesoDepositsTrn = round2(
    Math.max(8.0, snap.monetaryBaseTrn * 0.85 + snap.remuneratedLiabilitiesTrn * 1.05)
  );

  // 1. USD liquidity shock & Post-Shock Reserves
  const usdOutflowUsdM = Math.round(privateUsdDepositsUsdM * (usdRunPct / 100));
  const fxDefenseDrainUsdM = Math.round(
    fxJumpPct * (snap.fxGap > 50 ? 28 : snap.currencyBoardActive ? 38 : 18)
  );
  const postShockNetReservesUsdM = Math.round(
    snap.netReservesUsdM - usdOutflowUsdM * 0.72 - fxDefenseDrainUsdM
  );
  const postShockGrossReservesUsdM = Math.max(
    0,
    Math.round(grossReservesUsdM - usdOutflowUsdM - fxDefenseDrainUsdM)
  );
  const postShockOfficialFx = roundFx(snap.officialFx * (1 + fxJumpPct / 100));

  // 2. Peso liquidity shock (time-deposit withdrawals + FX panic migration)
  const pesoOutflowTrn = round2(
    privatePesoDepositsTrn * (pesoRunPct / 100) +
      privatePesoDepositsTrn * (fxJumpPct / 100) * 0.14
  );

  // 3. High-Quality Liquid Assets (HQLA) & LCR (%)
  const baseLcrPct =
    118 +
    safeClamp(snap.netReservesUsdM / 420, -24, 24, 0) +
    (snap.reserveRequirementPct - 25) * 0.55 +
    (snap.sectors.banks - 50) * 0.25 +
    (snap.credibility - 50) * 0.18 -
    (snap.fxGap > 60 ? (snap.fxGap - 60) * 0.15 : 0);

  const fxStressHit = fxJumpPct * (snap.fxGap > 50 ? 0.36 : 0.28);
  const pesoRunHit = pesoRunPct * 1.05;
  const usdRunHit =
    usdRunPct * (snap.netReservesUsdM < 0 ? 1.15 : snap.netReservesUsdM < 4000 ? 0.85 : 0.62);
  const maturityWallPenalty =
    snap.maturityWall && evaluateMaturityWall(snap.maturityWall, snap.month).hasWall ? 6.5 : 0;

  const lcrPct = round1(
    safeClamp(
      baseLcrPct - fxStressHit - pesoRunHit - usdRunHit - maturityWallPenalty,
      25.0,
      190.0,
      100.0
    )
  );

  const status: StressTestResult['status'] =
    lcrPct > 110 ? 'healthy' : lcrPct >= 85 ? 'warning' : 'critical';
  const statusLabel =
    status === 'healthy'
      ? 'Resistencia Sólida (> 110%)'
      : status === 'warning'
        ? 'Zona de Alerta (85% – 110%)'
        : 'Riesgo de Corralito (< 85%)';

  // 4. Emergency Rediscount Emission required to keep banks solvent
  const bankLiquidPesoBufferTrn = round2(
    snap.monetaryBaseTrn * (snap.reserveRequirementPct / 100) * 1.1 +
      snap.remuneratedLiabilitiesTrn * 0.16
  );
  const liquidityGapTrn = Math.max(0, pesoOutflowTrn - bankLiquidPesoBufferTrn * 0.82);
  const lcrDeficitTrn = lcrPct < 100 ? ((100 - lcrPct) / 100) * (privatePesoDepositsTrn * 0.26) : 0;
  const emergencyRediscountTrn =
    fxJumpPct === 0 && pesoRunPct === 0 && usdRunPct === 0 && lcrPct >= 100
      ? 0
      : round2(Math.max(0, liquidityGapTrn + lcrDeficitTrn));

  const corralitoRisk = lcrPct < 85 || postShockNetReservesUsdM < CRITICAL_NET_RESERVES_LIMIT_USD_M;

  const vulnerabilities: string[] = [];
  if (postShockNetReservesUsdM < ENCAJE_ALERT_THRESHOLD_USD_M) {
    vulnerabilities.push(
      `Reservas netas caerían a ${formatUsdM(postShockNetReservesUsdM)} (perforando encajes privados USD).`
    );
  }
  if (emergencyRediscountTrn >= 2.0) {
    vulnerabilities.push(
      `Asistencia por redescuentos de $${formatNumber(emergencyRediscountTrn, 2)} B expandiría la Base en +${formatNumber((emergencyRediscountTrn / Math.max(1, snap.monetaryBaseTrn)) * 100, 1)}%.`
    );
  }
  if (maturityWallPenalty > 0) {
    vulnerabilities.push(
      'Muro de vencimientos >40% en Letras BCRA amplifica la presión de liquidez a 30 días.'
    );
  }
  if (snap.sectors.banks < 45) {
    vulnerabilities.push(
      `Relación frágil con bancos (${snap.sectors.banks}%) reduce la liquidez interbancaria privada.`
    );
  }

  let preventiveRecommendation = '';
  if (corralitoRisk) {
    if (postShockNetReservesUsdM < ENCAJE_ALERT_THRESHOLD_USD_M) {
      preventiveRecommendation =
        'Acción preventiva urgente: reforzar Reservas Netas (acuerdo FMI/Repo o compras en el MULC), subir la tasa real para frenar retiros y evitar ventas de divisas con encajes privados.';
    } else {
      preventiveRecommendation =
        'Acción preventiva urgente: ejecutar un Canje Voluntario para despejar el Muro de Vencimientos, elevar la tasa de Pases Pasivos por encima de la inflación y sostener encajes preventivos.';
    }
  } else if (status === 'warning') {
    preventiveRecommendation =
      'Margen de liquidez ajustado: conviene acumular al menos +USD 2.500M de reservas líquidas, acotar la brecha cambiaria y mantener un corredor de tasas estrecho para respaldar al sistema bancario.';
  } else {
    preventiveRecommendation =
      'El sistema financiero absorbe el escenario simulado con holgura (LCR > 110%). Mantener tasas reales positivas y reservas en ascenso preserva este blindaje.';
  }

  return {
    lcrPct,
    status,
    statusLabel,
    postShockNetReservesUsdM,
    postShockGrossReservesUsdM,
    postShockOfficialFx,
    usdOutflowUsdM,
    pesoOutflowTrn,
    emergencyRediscountTrn,
    corralitoRisk,
    preventiveRecommendation,
    vulnerabilities,
  };
}

/**
 * Generates a complete, institutional Official BCRA Technical Bulletin in Markdown (.md)
 * ready for download from any turn or final report screen.
 */
export function buildTechnicalBulletinMarkdown(params: {
  scenarioName: string;
  gameMode: GameMode;
  initialState: MacroSnapshot;
  currentState: MacroSnapshot;
  history: MacroSnapshot[];
  milestones: Milestone[];
  assessment: MandateAssessment;
}): string {
  const { scenarioName, gameMode, initialState, currentState, history, milestones, assessment } = params;
  const init = sanitizeSnapshot(initialState);
  const curr = sanitizeSnapshot(currentState);
  const anchorRegime = curr.nominalAnchor?.regime ?? 'inflation-targeting';
  const anchorLabel = NOMINAL_ANCHOR_META[anchorRegime].label;
  const rating = curr.creditRating ?? createInitialCreditRating(curr);
  const wall = curr.maturityWall ?? createInitialMaturityWall(curr.remuneratedLiabilitiesTrn);
  const wallSummary = evaluateMaturityWall(wall, curr.month);
  const encajesUsdM = curr.usdDepositEncajesUsdM ?? BASE_USD_ENCAJES_USD_M;
  const swapsUsdM = curr.activeSwapsUsdM ?? 1500;
  const grossUsdM = curr.grossReservesUsdM ?? Math.max(0, Math.round(curr.netReservesUsdM + encajesUsdM + swapsUsdM));
  const mandateSeries = history.filter((h) => h.month >= init.month);

  const lines: string[] = [
    '# BANCO CENTRAL DE LA REPÚBLICA ARGENTINA (BCRA)',
    '## BOLETÍN TÉCNICO OFICIAL DE GESTIÓN MONETARIA Y BALANCE',
    '',
    `- **Fecha de Emisión:** ${curr.dateLabel} (Mes ${curr.month}${gameMode === 'sandbox' ? ' · Modo Sandbox' : ` de ${TOTAL_MANDATE_MONTHS}`})`,
    `- **Escenario Macroeconómico:** ${scenarioName}`,
    `- **Régimen de Ancla Nominal:** ${anchorLabel}`,
    `- **Calificación Crediticia Vigente:** ${rating.grade} (Perspectiva ${rating.outlook} · Costo Repo: ${formatNumber(rating.repoAnnualRatePct, 1)}% USD)`,
    `- **Ministro de Economía:** ${curr.minister?.name ?? 'N/D'} (${curr.minister?.profileLabel ?? 'N/D'} · Sintonía ${curr.sectors.economyMinistry}%)`,
    '',
    '---',
    '',
    '### 1. Resumen de Indicadores Macroeconómicos (Inicio vs. Mes Actual)',
    '',
    '| Indicador | Inicio (' + init.dateLabel + ') | Actual (' + curr.dateLabel + ') | Variación |',
    '| :--- | ---: | ---: | ---: |',
    `| Inflación Mensual (IPC) | ${formatNumber(init.monthlyInflation, 1)}% | ${formatNumber(curr.monthlyInflation, 1)}% | ${formatSignedDelta(curr.monthlyInflation - init.monthlyInflation, 1, ' pp')} |`,
    `| Expectativa REM (3M) | ${formatNumber(init.remInflation3m, 1)}% | ${formatNumber(curr.remInflation3m, 1)}% | ${formatSignedDelta(curr.remInflation3m - init.remInflation3m, 1, ' pp')} |`,
    `| Reservas Netas Líquidas | ${formatUsdM(init.netReservesUsdM)} | ${formatUsdM(curr.netReservesUsdM)} | ${formatSignedIntDelta(curr.netReservesUsdM - init.netReservesUsdM, 'USD ', 'M')} |`,
    `| Reservas Brutas Totales | ${formatUsdM(init.grossReservesUsdM ?? 0)} | ${formatUsdM(grossUsdM)} | ${formatSignedIntDelta(grossUsdM - (init.grossReservesUsdM ?? 0), 'USD ', 'M')} |`,
    `| Dólar Oficial / Financiero | $${formatFx(init.officialFx)} / $${formatFx(init.financialFx)} | $${formatFx(curr.officialFx)} / $${formatFx(curr.financialFx)} | Brecha ${formatNumber(curr.fxGap, 1)}% (${formatSignedDelta(curr.fxGap - init.fxGap, 1, ' pp')}) |`,
    `| ITCRM (Base 100) | ${formatNumber(init.itcrm, 1)} | ${formatNumber(curr.itcrm, 1)} | ${formatSignedDelta(curr.itcrm - init.itcrm, 1)} |`,
    `| Actividad Económica (Base 100) | ${formatNumber(init.activityIndex, 1)} | ${formatNumber(curr.activityIndex, 1)} | ${formatSignedDelta(curr.activityIndex - init.activityIndex, 1, ' pts')} |`,
    `| Credibilidad BCRA | ${init.credibility}% | ${curr.credibility}% | ${formatSignedIntDelta(curr.credibility - init.credibility, '', ' pts')} |`,
    '',
    '---',
    '',
    '### 2. Hoja de Balance (Activo vs. Pasivo) y Muro de Vencimientos',
    '',
    '**ACTIVO (Posición en Divisas):**',
    `- Reservas Internacionales Brutas: **${formatUsdM(grossUsdM)}**`,
    `- Reservas Internacionales Netas Líquidas: **${formatUsdM(curr.netReservesUsdM)}**`,
    `- Encajes de Depósitos Privados USD: **${formatUsdM(encajesUsdM)}**`,
    `- Líneas de Swap / Repo Activadas: **${formatUsdM(swapsUsdM)}**`,
    '',
    '**PASIVO (Agregados Monetarios y Deuda Remunerada):**',
    `- Base Monetaria: **$${formatNumber(curr.monetaryBaseTrn, 2)} Billones**`,
    `- Pasivos Remunerados (Letras / Pases): **$${formatNumber(curr.remuneratedLiabilitiesTrn, 2)} Billones**`,
    `- Stock Monetario Amplio Total: **$${formatNumber(curr.totalMonetaryStockTrn, 2)} Billones**`,
    `- Deuda Indexada de Largo Plazo (Canje): **$${formatNumber(wall.indexedLongTermDebtTrn, 2)} B** (${wall.indexedLongTermDebtTrn > 0.05 ? (wall.indexedType === 'dollar-linked' ? 'Dólar Linked' : 'CER') : 'Sin emisión'})`,
    `- Estado del Muro de Vencimientos (6M): **${wallSummary.hasWall ? `ALERTA MURO en Mes +${wallSummary.peakMonthOffset} (${formatNumber(wallSummary.peakSharePct, 1)}% · +${formatNumber(wallSummary.wallSurchargeTna, 1)}% TNA)` : `Curva despejada (pico ${formatNumber(wallSummary.peakSharePct, 1)}%)`}**`,
    '',
    '| Tramo | Monto ($ Billones) | Participación (%) | Alerta |',
    '| :--- | ---: | ---: | :---: |',
    ...wallSummary.buckets.map(
      (b) =>
        `| ${b.label} | $${formatNumber(b.amountTrn, 2)} B | ${formatNumber(b.sharePct, 1)}% | ${b.isWall ? 'MURO (>40%)' : 'Normal'} |`
    ),
    '',
    '---',
    '',
    '### 3. Evolución Histórica del Mandato (Inflación, Reservas y Brecha)',
    '',
    '| Período | IPC M/M | Reservas Netas | Brecha (%) | Tasa TNA | Actividad | Credibilidad |',
    '| :--- | ---: | ---: | ---: | ---: | ---: | ---: |',
    ...mandateSeries.slice(-18).map(
      (s) =>
        `| Mes ${s.month} (${s.dateLabel}) | ${formatNumber(s.monthlyInflation, 1)}% | ${formatUsdM(s.netReservesUsdM)} | ${formatNumber(s.fxGap, 1)}% | ${s.policyRateTna}% | ${formatNumber(s.activityIndex, 1)} | ${s.credibility}% |`
    ),
    '',
    '---',
    '',
    '### 4. Cronología de Hitos y Dictamen Técnico de Situación',
    '',
  ];

  if (milestones.length === 0) {
    lines.push('_Sin hitos extraordinarios registrados hasta la fecha._');
  } else {
    for (const m of milestones) {
      lines.push(`- **Mes ${m.month} (${m.dateLabel}) — ${m.title}:** ${m.detail}`);
    }
  }

  const verdictStatus =
    assessment.outcome === 'victory'
      ? 'ESTABILIZACIÓN CUMPLIDA (VICTORIA)'
      : assessment.outcome === 'ongoing'
        ? curr.netReservesUsdM < ENCAJE_ALERT_THRESHOLD_USD_M || curr.monthlyInflation >= 12
          ? 'EMERGENCIA MONETARIA Y CAMBIARIA'
          : curr.monthlyInflation < 3.0 && curr.netReservesUsdM > 0
            ? 'SENDERO DE CONVERGENCIA ESTABLE'
            : 'TRANSICIÓN MACROECONÓMICA EN CURSO'
        : assessment.title.toUpperCase();

  lines.push(
    '',
    `**Dictamen Técnico Oficial:** ${verdictStatus}`,
    '',
    `> Perfil de gestión observado: **${assessment.historicalStyle}**. ${assessment.historicalDescription}`,
    '',
    '---',
    '_Documento técnico generado por BCRA Simulator · Sala de Situación del Directorio._'
  );

  return lines.join('\n');
}

// ============================================================================
// PROCEDURAL SCENARIO GENERATOR BY DIFFICULTY & PROBLEM FOCUS
// ============================================================================

export interface DifficultyBounds {
  id: ScenarioDifficultyId;
  name: string;
  tierLabel: string;
  shortDescription: string;
  inflationRange: [number, number];
  netReservesRange: [number, number];
  fxGapRange: [number, number];
  credibilityRange: [number, number];
  activityRange: [number, number];
  remuneratedRatioRange: [number, number];
  realRateTemOffsetRange: [number, number];
  treasuryDeficitRange: [number, number];
  reserveReqRange: [number, number];
}

export const DIFFICULTY_PROFILES: Record<ScenarioDifficultyId, DifficultyBounds> = {
  'estabilizacion-ordenada': {
    id: 'estabilizacion-ordenada',
    name: 'Estabilización Ordenada',
    tierLabel: 'Fácil',
    shortDescription: 'Desinflación encaminada, reservas positivas sólidas y margen de maniobra institucional.',
    inflationRange: [1.8, 3.5],
    netReservesRange: [7000, 15000],
    fxGapRange: [5, 22],
    credibilityRange: [60, 80],
    activityRange: [98, 105],
    remuneratedRatioRange: [30, 70],
    realRateTemOffsetRange: [0.15, 0.95],
    treasuryDeficitRange: [0.2, 0.7],
    reserveReqRange: [18, 25],
  },
  'equilibrio-fragil': {
    id: 'equilibrio-fragil',
    name: 'Equilibrio Frágil',
    tierLabel: 'Media',
    shortDescription: 'Inercia moderada, reservas acotadas y tensiones latentes entre brecha, tasa y actividad.',
    inflationRange: [3.8, 7.5],
    netReservesRange: [500, 5500],
    fxGapRange: [25, 55],
    credibilityRange: [40, 60],
    activityRange: [92, 101],
    remuneratedRatioRange: [75, 125],
    realRateTemOffsetRange: [-0.75, 0.35],
    treasuryDeficitRange: [0.8, 1.5],
    reserveReqRange: [22, 28],
  },
  'herencia-critica': {
    id: 'herencia-critica',
    name: 'Herencia Crítica',
    tierLabel: 'Difícil',
    shortDescription: 'Inflación alta, reservas perforando encajes, brecha tensa y atraso monetario heredado.',
    inflationRange: [8.0, 15.5],
    netReservesRange: [-4500, -500],
    fxGapRange: [60, 115],
    credibilityRange: [18, 38],
    activityRange: [86, 95],
    remuneratedRatioRange: [130, 210],
    realRateTemOffsetRange: [-2.8, -0.75],
    treasuryDeficitRange: [1.5, 2.4],
    reserveReqRange: [26, 34],
  },
  'colapso-sistemico': {
    id: 'colapso-sistemico',
    name: 'Colapso Sistémico',
    tierLabel: 'Pesadilla',
    shortDescription: 'Al borde de la espiral inflacionaria y corrida bancaria con encajes agotándose y bola de pasivos.',
    inflationRange: [16.0, 24.0],
    netReservesRange: [-7200, -4800],
    fxGapRange: [120, 190],
    credibilityRange: [8, 20],
    activityRange: [80, 89],
    remuneratedRatioRange: [220, 320],
    realRateTemOffsetRange: [-6.5, -2.2],
    treasuryDeficitRange: [2.3, 3.4],
    reserveReqRange: [30, 40],
  },
};

export const DIFFICULTY_LIST: DifficultyBounds[] = [
  DIFFICULTY_PROFILES['estabilizacion-ordenada'],
  DIFFICULTY_PROFILES['equilibrio-fragil'],
  DIFFICULTY_PROFILES['herencia-critica'],
  DIFFICULTY_PROFILES['colapso-sistemico'],
];

export const PROBLEM_FOCUS_META: Record<
  ScenarioProblemFocus,
  {
    id: ScenarioProblemFocus;
    label: string;
    shortLabel: string;
    description: string;
  }
> = {
  random: {
    id: 'random',
    label: 'Aleatorio',
    shortLabel: 'Aleatorio',
    description: 'Sortea libremente el foco principal de desequilibrio macroeconómico.',
  },
  'inflation-crisis': {
    id: 'inflation-crisis',
    label: 'Crisis Inflacionaria',
    shortLabel: 'Inflación',
    description: 'Sesga la herencia hacia mayor IPC, inercia REM elevada y atraso de tasas reales.',
  },
  'fx-reserves-crisis': {
    id: 'fx-reserves-crisis',
    label: 'Crisis Cambiaria / Reservas',
    shortLabel: 'Cambiaria',
    description: 'Presiona hacia el piso de reservas netas, mayor brecha cambiaria e ITCRM atrasado.',
  },
  'debt-liabilities-bomb': {
    id: 'debt-liabilities-bomb',
    label: 'Bomba de Deuda / Pasivos',
    shortLabel: 'Pasivos',
    description: 'Concentra pasivos remunerados cerca del techo del rango con vencimientos exigentes.',
  },
};

export const START_MODE_META: Record<
  ScenarioStartMode,
  { id: ScenarioStartMode; label: string; shortLabel: string; description: string }
> = {
  'month-1': {
    id: 'month-1',
    label: 'Mandato Completo (Mes 1)',
    shortLabel: 'Mes 1',
    description: 'Asunción constitucional estándar al comienzo del período de 48 meses.',
  },
  random: {
    id: 'random',
    label: 'Aleatorio',
    shortLabel: 'Aleatorio',
    description: 'Puede iniciar en el Mes 1 o como relevo de emergencia a mitad de camino.',
  },
  'emergency-relief': {
    id: 'emergency-relief',
    label: 'Relevo de Emergencia (Mes 10–20)',
    shortLabel: 'Relevo M10–20',
    description: 'Asumes de urgencia tras una crisis en curso entre el Mes 10 y el Mes 20.',
  },
};

function createSeededRng(seed: number): () => number {
  let state = (seed >>> 0) || 1;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function drawBetween(rng: () => number, min: number, max: number): number {
  return min + rng() * (max - min);
}

function drawBiased(
  rng: () => number,
  min: number,
  max: number,
  bias: 'neutral' | 'upper' | 'lower'
): number {
  const span = max - min;
  if (bias === 'upper') {
    return drawBetween(rng, min + span * 0.58, max);
  }
  if (bias === 'lower') {
    return drawBetween(rng, min, min + span * 0.42);
  }
  return drawBetween(rng, min, max);
}

function describeInitialGlobalContext(fedRatePct: number, commoditiesIndex: number): string {
  const fedPart =
    fedRatePct >= 4.75
      ? `Fed restrictiva en ${formatNumber(fedRatePct, 2)}% exige tasa real competitiva`
      : fedRatePct <= 3.0
        ? `Fed laxa en ${formatNumber(fedRatePct, 2)}% favorece el ingreso de capitales`
        : `Fed en zona intermedia (${formatNumber(fedRatePct, 2)}%)`;
  const commPart =
    commoditiesIndex >= 115
      ? `y commodities firmes (${commoditiesIndex} pts) impulsan la liquidación exportadora.`
      : commoditiesIndex <= 88
        ? `y commodities deprimidos (${commoditiesIndex} pts) restringen la oferta de divisas.`
        : `y commodities equilibrados (${commoditiesIndex} pts).`;
  return `${fedPart} ${commPart}`;
}

function buildAdaptiveVictoryTargets(params: {
  difficultyId: ScenarioDifficultyId;
  monthlyInflation: number;
  netReservesUsdM: number;
  activityIndex: number;
  isEmergencyRelief: boolean;
  startMonth: number;
}): VictoryTargetsConfig {
  const { difficultyId, monthlyInflation, netReservesUsdM, isEmergencyRelief, startMonth } = params;
  const remainingMonths = Math.max(24, TOTAL_MANDATE_MONTHS - startMonth + 1);
  const reliefFactor = isEmergencyRelief ? Math.max(0.75, remainingMonths / TOTAL_MANDATE_MONTHS) : 1;

  let maxMonthlyInflationPct = 1.5;
  let minNetReservesUsdM = 0;
  let minActivityIndex = 95;
  let minCredibility: number | undefined;

  if (difficultyId === 'estabilizacion-ordenada') {
    maxMonthlyInflationPct = round1(Math.min(1.5, Math.max(1.0, monthlyInflation - 1.1)));
    minNetReservesUsdM = Math.round((Math.max(12000, netReservesUsdM + 3500 * reliefFactor)) / 500) * 500;
    minActivityIndex = 99;
  } else if (difficultyId === 'equilibrio-fragil') {
    maxMonthlyInflationPct = isEmergencyRelief ? 1.8 : 1.5;
    minNetReservesUsdM = Math.round((Math.max(5500, netReservesUsdM + 4000 * reliefFactor)) / 500) * 500;
    minActivityIndex = 96;
  } else if (difficultyId === 'herencia-critica') {
    maxMonthlyInflationPct = isEmergencyRelief ? 2.4 : 2.0;
    minNetReservesUsdM = Math.round((Math.max(1500, netReservesUsdM + 6000 * reliefFactor)) / 500) * 500;
    minActivityIndex = 93;
    minCredibility = 55;
  } else {
    maxMonthlyInflationPct = isEmergencyRelief ? 3.2 : 2.8;
    minNetReservesUsdM = Math.round((Math.max(500, netReservesUsdM + 7200 * reliefFactor)) / 500) * 500;
    minActivityIndex = 90;
    minCredibility = 50;
  }

  const credClause = minCredibility !== undefined ? ` y Credibilidad ≥ ${minCredibility}%` : '';
  const summaryText = `Mes 48: IPC < ${formatNumber(maxMonthlyInflationPct, 1)}% mensual, Reservas Netas ≥ ${formatUsdM(minNetReservesUsdM)}, Actividad > ${minActivityIndex} pts${credClause}.`;

  return {
    maxMonthlyInflationPct,
    minNetReservesUsdM,
    minActivityIndex,
    minCredibility,
    summaryText,
  };
}

export interface GenerateScenarioOptions {
  focus?: ScenarioProblemFocus;
  startMode?: ScenarioStartMode;
  seed?: number;
  rng?: () => number;
}

/**
 * Generates a unique, mathematically coherent BCRA starting scenario within the exact
 * bounds of the chosen difficulty tier, optional problem focus, and start timing.
 */
export function generateScenarioByDifficulty(
  difficultyId: ScenarioDifficultyId,
  options?: GenerateScenarioOptions
): ScenarioConfig {
  const profile = DIFFICULTY_PROFILES[difficultyId];
  const rng =
    options?.rng ??
    (options?.seed !== undefined ? createSeededRng(options.seed) : () => Math.random());

  const requestedFocus: ScenarioProblemFocus = options?.focus ?? 'random';
  const focusPool: Array<Exclude<ScenarioProblemFocus, 'random'>> = [
    'inflation-crisis',
    'fx-reserves-crisis',
    'debt-liabilities-bomb',
  ];
  const problemFocus: Exclude<ScenarioProblemFocus, 'random'> =
    requestedFocus === 'random'
      ? focusPool[Math.floor(rng() * focusPool.length)]
      : requestedFocus;

  const startMode: ScenarioStartMode = options?.startMode ?? 'month-1';
  const isEmergencyRelief =
    startMode === 'emergency-relief'
      ? true
      : startMode === 'month-1'
        ? false
        : rng() < 0.35;
  const startMonth = isEmergencyRelief ? Math.floor(drawBetween(rng, 10, 21)) : 1;

  // 1. Core 6 difficulty-bounded metrics with focus-aware sub-band weighting
  const monthlyInflation = round1(
    safeClamp(
      drawBiased(
        rng,
        profile.inflationRange[0],
        profile.inflationRange[1],
        problemFocus === 'inflation-crisis' ? 'upper' : 'neutral'
      ),
      profile.inflationRange[0],
      profile.inflationRange[1]
    )
  );

  const netReservesUsdM = Math.round(
    safeClamp(
      drawBiased(
        rng,
        profile.netReservesRange[0],
        profile.netReservesRange[1],
        problemFocus === 'fx-reserves-crisis' ? 'lower' : 'neutral'
      ),
      profile.netReservesRange[0],
      profile.netReservesRange[1]
    )
  );

  const fxGap = round1(
    safeClamp(
      drawBiased(
        rng,
        profile.fxGapRange[0],
        profile.fxGapRange[1],
        problemFocus === 'fx-reserves-crisis' ? 'upper' : 'neutral'
      ),
      profile.fxGapRange[0],
      profile.fxGapRange[1]
    )
  );

  const credibility = Math.round(
    safeClamp(
      drawBetween(rng, profile.credibilityRange[0], profile.credibilityRange[1]),
      profile.credibilityRange[0],
      profile.credibilityRange[1]
    )
  );

  const activityIndex = round1(
    safeClamp(
      drawBetween(rng, profile.activityRange[0], profile.activityRange[1]),
      profile.activityRange[0],
      profile.activityRange[1]
    )
  );

  const remuneratedRatioPct = Math.round(
    safeClamp(
      drawBiased(
        rng,
        profile.remuneratedRatioRange[0],
        profile.remuneratedRatioRange[1],
        problemFocus === 'debt-liabilities-bomb' ? 'upper' : 'neutral'
      ),
      profile.remuneratedRatioRange[0],
      profile.remuneratedRatioRange[1]
    )
  );

  // 2. Coherent derived FX: Official $800..$1.400, Financial = Official * (1 + fxGap / 100)
  const officialFx = Math.round(drawBetween(rng, 80, 140)) * 10; // exact $10 increments in [800, 1400]
  const financialFx = round1(officialFx * (1 + fxGap / 100));

  // 3. Coherent Monetary Base & Remunerated Liabilities (exact ratio within difficulty bounds)
  const monetaryBaseTrn = Math.round(drawBetween(rng, 12, 18));
  const remuneratedLiabilitiesTrn = round2(monetaryBaseTrn * (remuneratedRatioPct / 100));
  const totalMonetaryStockTrn = round2(monetaryBaseTrn + remuneratedLiabilitiesTrn);

  // 4. Coherent Policy Rate TNA derived from rolled monthly inflation + difficulty real-rate offset
  const realTemOffset = drawBetween(
    rng,
    profile.realRateTemOffsetRange[0],
    profile.realRateTemOffsetRange[1]
  );
  const targetTem = Math.max(1.5, monthlyInflation + realTemOffset);
  let policyRateTna = Math.round(safeClamp((targetTem * 365) / 30, 18, 195));
  // Guarantee strictly negative real rate in Difícil / Pesadilla to reflect monetary lag
  if (difficultyId === 'herencia-critica' || difficultyId === 'colapso-sistemico') {
    const maxNegativeTna = Math.max(18, Math.floor((monthlyInflation * 365) / 30) - 4);
    policyRateTna = Math.min(policyRateTna, Math.min(195, maxNegativeTna));
  }
  const policyRateTem = tnaToTem(policyRateTna);
  const initialRealRateDiffPct = round2(policyRateTem - monthlyInflation);
  const activeRepoRateTna = Math.min(230, policyRateTna + 15);

  // 5. Random Global Environment (Fed 2.0%..5.75% in 0.25 steps, Commodities 80..135 pts)
  const fedStepIdx = Math.floor(drawBetween(rng, 0, 16)); // 0..15 -> 2.00..5.75
  const fedRatePct = Number((2.0 + fedStepIdx * 0.25).toFixed(2));
  const commoditiesIndex = Math.round(drawBetween(rng, 80, 135));
  const globalContext: GlobalContextState = {
    fedRatePct,
    commoditiesIndex,
    lastUpdatedMonth: startMonth,
    fedRateDelta: 0,
    commoditiesDelta: 0,
    summary: describeInitialGlobalContext(fedRatePct, commoditiesIndex),
  };

  // 6. Random Economy Minister across all 3 profiles
  const ministerProfiles: MinisterProfile[] = [
    'orthodox-fiscal',
    'pro-consumption',
    'pragmatic-emergency',
  ];
  const pickedMinisterProfile = ministerProfiles[Math.floor(rng() * ministerProfiles.length)];
  const ministerMeta = MINISTER_PROFILES[pickedMinisterProfile];
  const pickedMinisterName =
    ministerMeta.candidateNames[Math.floor(rng() * ministerMeta.candidateNames.length)];
  const minister: EconomyMinisterState = {
    name: pickedMinisterName,
    profile: pickedMinisterProfile,
    profileLabel: ministerMeta.profileLabel,
    mandateSummary: ministerMeta.mandateSummary,
    lowAlignmentStreak: 0,
    monthsInOffice: 1,
    reshuffleCount: 0,
  };

  // 7. Coherent Inherited Cepo Layers
  let cepoLayers: CepoLayers;
  if (difficultyId === 'estabilizacion-ordenada') {
    const roll = rng();
    cepoLayers =
      roll < 0.35
        ? { importQuotas: false, financialDollarIntervention: false, retailSavingsRestriction: false }
        : { importQuotas: false, financialDollarIntervention: false, retailSavingsRestriction: true };
  } else if (difficultyId === 'equilibrio-fragil') {
    cepoLayers = {
      importQuotas: rng() < (problemFocus === 'fx-reserves-crisis' ? 0.8 : 0.55),
      financialDollarIntervention: rng() < 0.35,
      retailSavingsRestriction: true,
    };
  } else if (difficultyId === 'herencia-critica') {
    cepoLayers = {
      importQuotas: true,
      financialDollarIntervention: rng() < 0.72,
      retailSavingsRestriction: true,
    };
  } else {
    cepoLayers = {
      importQuotas: true,
      financialDollarIntervention: rng() < 0.85,
      retailSavingsRestriction: true,
    };
  }
  const exchangeRegime = deriveExchangeRegimeFromCepo(cepoLayers);

  // 8. Derived macro balance variables (ITCRM, REM, Gross Reserves, Sectors, Deficit, Trailing)
  const baseItcrm =
    difficultyId === 'estabilizacion-ordenada'
      ? drawBetween(rng, 95, 114)
      : difficultyId === 'equilibrio-fragil'
        ? drawBetween(rng, 76, 98)
        : difficultyId === 'herencia-critica'
          ? drawBetween(rng, 72, 92)
          : drawBetween(rng, 66, 86);
  const itcrm = round1(
    safeClamp(
      problemFocus === 'fx-reserves-crisis' ? baseItcrm - 6 : baseItcrm,
      64,
      122
    )
  );

  const remSpread =
    difficultyId === 'estabilizacion-ordenada'
      ? drawBetween(rng, -0.1, 0.4)
      : difficultyId === 'equilibrio-fragil'
        ? drawBetween(rng, 0.3, 1.0)
        : difficultyId === 'herencia-critica'
          ? drawBetween(rng, 0.9, 2.2)
          : drawBetween(rng, 1.8, 3.8);
  const remInflation3m = round1(
    monthlyInflation + remSpread + (problemFocus === 'inflation-crisis' ? 0.5 : 0)
  );

  const trailingMonthlyInflations: number[] = [];
  const trailingSlope =
    difficultyId === 'estabilizacion-ordenada'
      ? -0.05
      : difficultyId === 'equilibrio-fragil'
        ? 0.08
        : difficultyId === 'herencia-critica'
          ? 0.25
          : 0.45;
  for (let i = 11; i >= 0; i--) {
    const val = round1(Math.max(0.5, monthlyInflation - i * trailingSlope));
    trailingMonthlyInflations.push(val);
  }
  trailingMonthlyInflations[11] = monthlyInflation;
  const annualInflation = computeAnnualInflation(trailingMonthlyInflations);

  const usdDepositEncajesUsdM = BASE_USD_ENCAJES_USD_M;
  const activeSwapsUsdM =
    difficultyId === 'estabilizacion-ordenada'
      ? 1000
      : difficultyId === 'equilibrio-fragil'
        ? 1500
        : difficultyId === 'herencia-critica'
          ? 2500
          : 3000;
  const grossReservesUsdM = Math.max(0, Math.round(netReservesUsdM + usdDepositEncajesUsdM + activeSwapsUsdM));
  const usdDepositFlightRiskPct = calculateEncajeRunMetrics(netReservesUsdM).depositFlightRiskPct;

  const reserveRequirementPct = Math.round(
    drawBetween(rng, profile.reserveReqRange[0], profile.reserveReqRange[1])
  );
  const treasuryDeficitTrn = round2(
    drawBetween(rng, profile.treasuryDeficitRange[0], profile.treasuryDeficitRange[1]) +
      (problemFocus === 'debt-liabilities-bomb' ? 0.2 : 0)
  );

  const baseSector =
    difficultyId === 'estabilizacion-ordenada'
      ? 72
      : difficultyId === 'equilibrio-fragil'
        ? 54
        : difficultyId === 'herencia-critica'
          ? 38
          : 24;
  const sectors: SectorRelations = {
    economyMinistry: Math.round(safeClamp(baseSector + drawBetween(rng, -8, 10), 18, 86)),
    banks: Math.round(
      safeClamp(
        baseSector + (problemFocus === 'debt-liabilities-bomb' ? -8 : 0) + drawBetween(rng, -8, 8),
        16,
        85
      )
    ),
    exporters: Math.round(
      safeClamp(
        baseSector + (problemFocus === 'fx-reserves-crisis' ? -10 : 0) + drawBetween(rng, -8, 10),
        15,
        88
      )
    ),
  };
  const politicalTension = Math.round(safeClamp(100 - sectors.economyMinistry, 15, 85));

  const victoryTargets = buildAdaptiveVictoryTargets({
    difficultyId,
    monthlyInflation,
    netReservesUsdM,
    activityIndex,
    isEmergencyRelief,
    startMonth,
  });

  const dossierNum = Math.floor(drawBetween(rng, 1000, 9999));
  const dossierCode = `EXP-${2027 + Math.floor((startMonth - 1) / 12)}-${dossierNum}`;

  const proceduralMeta: ProceduralScenarioMeta = {
    difficultyId,
    difficultyName: profile.name,
    difficultyTierLabel: profile.tierLabel,
    problemFocus,
    problemFocusLabel: PROBLEM_FOCUS_META[problemFocus].label,
    requestedFocus,
    isEmergencyRelief,
    startMonth,
    dossierCode,
    remuneratedToBaseRatioPct: remuneratedRatioPct,
    initialRealRateDiffPct,
  };

  const rawInitialState: MacroSnapshot = {
    month: startMonth,
    mandateStartMonth: startMonth,
    consecutiveZeroCredibilityMonths: 0,
    consecutiveZeroMinistryMonths: 0,
    dateLabel: formatMandateDate(startMonth),
    monthlyInflation,
    remInflation3m,
    annualInflation,
    officialFx,
    financialFx,
    fxGap,
    itcrm,
    netReservesUsdM,
    usdDepositEncajesUsdM,
    activeSwapsUsdM,
    grossReservesUsdM,
    usdDepositFlightRiskPct,
    monetaryBaseTrn,
    remuneratedLiabilitiesTrn,
    totalMonetaryStockTrn,
    activityIndex,
    credibility,
    policyRateTna,
    policyRateTem,
    activeRepoRateTna,
    reserveRequirementPct,
    exchangeRegime,
    cepoLayers,
    globalContext,
    unifiedFloatBonusGranted: countActiveCepoLayers(cepoLayers) === 0,
    treasuryDeficitTrn,
    politicalTension,
    sectors,
    minister,
    lastCabinetEvent: null,
    lastElectionOutcome: null,
    scenarioId: difficultyId,
    scenarioSpecialEvent: isEmergencyRelief
      ? `RELEVO DE EMERGENCIA (MES ${startMonth}/48) · Asunción anticipada con foco en ${PROBLEM_FOCUS_META[problemFocus].label}.`
      : null,
    victoryTargets,
  };

  const initialCreditRating = createInitialCreditRating({
    ...rawInitialState,
    isProcedural: true,
  });
  const initialState = sanitizeSnapshot({
    ...rawInitialState,
    creditRating: initialCreditRating,
  });

  // 9. Coherent 3-month pre-mandate baseline history leading smoothly into startMonth
  const preMandateHistory: MacroSnapshot[] = [-3, -2, -1].map((offset) => {
    const stepsBack = Math.abs(offset);
    const m = startMonth + offset;
    const prevInf = round1(Math.max(0.4, monthlyInflation - stepsBack * trailingSlope * 1.4));
    const prevGap = round1(
      Math.max(0, fxGap - stepsBack * (difficultyId === 'estabilizacion-ordenada' ? -1.5 : 4.5))
    );
    const prevOfficialFx = round1(
      Math.max(350, officialFx / Math.pow(1 + Math.max(0.5, prevInf) / 100, stepsBack))
    );
    const prevFinancialFx = round1(prevOfficialFx * (1 + prevGap / 100));
    const resStep =
      difficultyId === 'estabilizacion-ordenada'
        ? -450
        : difficultyId === 'equilibrio-fragil'
          ? 350
          : difficultyId === 'herencia-critica'
            ? 650
            : 900;
    const prevNetRes = Math.round(netReservesUsdM + stepsBack * resStep);
    const prevGrossRes = Math.max(0, prevNetRes + usdDepositEncajesUsdM + activeSwapsUsdM);
    const prevBase = round2(Math.max(4, monetaryBaseTrn * (1 - stepsBack * 0.03)));
    const prevRem = round2(Math.max(1, remuneratedLiabilitiesTrn * (1 - stepsBack * 0.035)));
    return sanitizeSnapshot({
      ...initialState,
      month: m,
      dateLabel: formatMandateDate(m),
      monthlyInflation: prevInf,
      remInflation3m: round1(Math.max(0.5, remInflation3m - stepsBack * trailingSlope * 1.4)),
      officialFx: prevOfficialFx,
      financialFx: prevFinancialFx,
      fxGap: prevGap,
      itcrm: round1(safeClamp(itcrm + stepsBack * 1.4, 62, 130)),
      netReservesUsdM: prevNetRes,
      grossReservesUsdM: prevGrossRes,
      monetaryBaseTrn: prevBase,
      remuneratedLiabilitiesTrn: prevRem,
      totalMonetaryStockTrn: round2(prevBase + prevRem),
      activityIndex: round1(
        safeClamp(
          activityIndex + stepsBack * (difficultyId === 'estabilizacion-ordenada' ? -0.4 : 0.9),
          72,
          115
        )
      ),
      credibility: Math.round(
        safeClamp(
          credibility + stepsBack * (difficultyId === 'estabilizacion-ordenada' ? -2 : 4),
          5,
          95
        )
      ),
    });
  });

  // 10. Focus-tailored initial shock, sector messages, advisor tip & default initial policy
  const isSevere = difficultyId === 'herencia-critica' || difficultyId === 'colapso-sistemico';
  const severity: EconomicShock['severity'] =
    difficultyId === 'colapso-sistemico'
      ? 'critical'
      : difficultyId === 'herencia-critica'
        ? 'critical'
        : difficultyId === 'equilibrio-fragil'
          ? 'negative'
          : 'neutral';

  const initialShock: EconomicShock =
    problemFocus === 'inflation-crisis'
      ? {
          id: `init-${dossierCode}`,
          title: 'Remarcación preventiva y aceleración de la inercia de precios (REM)',
          description: `Las listas mayoristas ajustan por encima del ${formatNumber(monthlyInflation, 1)}% mensual ante expectativas desancladas y tasa real ${initialRealRateDiffPct < 0 ? `negativa (${formatSignedDelta(initialRealRateDiffPct, 1, ' pp')})` : 'ajustada'}.`,
          category: 'Sector Real',
          severity,
          inflationPressure: isSevere ? 0.9 : 0.4,
          reservesImpactUsdM: isSevere ? -300 : -120,
          fxGapPressure: isSevere ? 3.5 : 1.5,
          activityImpact: isSevere ? -0.6 : -0.2,
          treasuryNeedDeltaBn: isSevere ? 0.3 : 0.1,
        }
      : problemFocus === 'fx-reserves-crisis'
        ? {
            id: `init-${dossierCode}`,
            title: 'Retención exportadora y presión dolarizadora sobre el mercado financiero',
            description: `Con brecha del ${formatNumber(fxGap, 1)}% y reservas netas en ${formatUsdM(netReservesUsdM)}, los operadores anticipan corrección cambiaria y frenan liquidaciones.`,
            category: 'Externo',
            severity,
            inflationPressure: isSevere ? 0.6 : 0.25,
            reservesImpactUsdM: isSevere ? -520 : -240,
            fxGapPressure: isSevere ? 5.5 : 2.8,
            activityImpact: isSevere ? -0.7 : -0.2,
            treasuryNeedDeltaBn: isSevere ? 0.25 : 0.1,
          }
        : {
            id: `init-${dossierCode}`,
            title: 'Megavencimiento de Letras del BCRA y tensión en la renovación bancaria',
            description: `Los pasivos remunerados equivalen al ${formatNumber(remuneratedRatioPct, 0)}% de la Base Monetaria ($${formatNumber(remuneratedLiabilitiesTrn, 1)} B), elevando el riesgo de emisión endógena.`,
            category: 'Financiero',
            severity,
            inflationPressure: isSevere ? 0.7 : 0.3,
            reservesImpactUsdM: isSevere ? -350 : -160,
            fxGapPressure: isSevere ? 4.0 : 2.0,
            activityImpact: isSevere ? -0.6 : -0.3,
            treasuryNeedDeltaBn: isSevere ? 0.35 : 0.15,
          };

  const initialSectorMessages: SectorMessages = {
    economyMinistry:
      minister.profile === 'orthodox-fiscal'
        ? `${minister.name} exige sostener cero emisión fiscal y disciplina monetaria para anclar expectativas.`
        : minister.profile === 'pro-consumption'
          ? `${minister.name} presiona por sostener el crédito y evitar que la actividad (${formatNumber(activityIndex, 1)} pts) caiga en recesión.`
          : `${minister.name} acompaña medidas de choque iniciales, pero exigirá resultados visibles en 6 meses.`,
    banks:
      netReservesUsdM < ENCAJE_ALERT_THRESHOLD_USD_M
        ? `Alerta máxima en bancos por perforación de encajes en dólares (${formatUsdM(netReservesUsdM)}) y renovación de $${formatNumber(remuneratedLiabilitiesTrn, 1)} B en Letras.`
        : `Los bancos monitorean la tasa real (${formatSignedDelta(initialRealRateDiffPct, 1, ' pp')}) y el perfil de pasivos remunerados (${formatNumber(remuneratedRatioPct, 0)}% de la Base).`,
    exporters:
      fxGap >= 45 || itcrm < 80
        ? `Retienen divisas ante brecha del ${formatNumber(fxGap, 1)}% e ITCRM en ${formatNumber(itcrm, 1)} pts; reclaman reglas claras.`
        : `Liquidan con fluidez relativa con commodities en ${commoditiesIndex} pts y brecha en ${formatNumber(fxGap, 1)}%.`,
  };

  const initialAdvisorTip =
    problemFocus === 'inflation-crisis'
      ? `Diagnóstico ${dossierCode}: IPC en ${formatNumber(monthlyInflation, 1)}% con tasa real de ${formatSignedDelta(initialRealRateDiffPct, 1, ' pp')}. Necesitás recomponer el ancla monetaria para enfriar el REM (${formatNumber(remInflation3m, 1)}%).`
      : problemFocus === 'fx-reserves-crisis'
        ? `Diagnóstico ${dossierCode}: reservas netas en ${formatUsdM(netReservesUsdM)} y brecha en ${formatNumber(fxGap, 1)}%. Priorizá recomponer divisas antes de desarmar todas las capas del cepo.`
        : `Diagnóstico ${dossierCode}: pasivos remunerados al ${formatNumber(remuneratedRatioPct, 0)}% de la Base ($${formatNumber(remuneratedLiabilitiesTrn, 1)} B). Controlá la estrategia de esterilización y evaluá un Canje Voluntario.`;

  const initialPolicy: Omit<PolicyDecision, 'statement'> = {
    policyRateTna,
    activeRepoRateTna,
    reserveRequirementPct,
    exchangeRegime,
    cepoLayers: { ...cepoLayers },
    crawlingPegRatePct:
      exchangeRegime === 'free-float'
        ? 0
        : round1(safeClamp(monthlyInflation * 0.55, 1.0, 9.0)),
    fxInterventionUsdM:
      difficultyId === 'estabilizacion-ordenada'
        ? 150
        : difficultyId === 'equilibrio-fragil'
          ? 0
          : -200,
    sterilizationPct:
      problemFocus === 'debt-liabilities-bomb'
        ? 75
        : difficultyId === 'estabilizacion-ordenada'
          ? 65
          : 55,
    sterilizationStrategy:
      difficultyId === 'estabilizacion-ordenada' ? 'absorb-quantity' : 'fix-rate',
    rofexIntervention: 'none',
    treasuryAssistance: false,
  };

  const scenarioName = isEmergencyRelief
    ? `${profile.name} · Relevo M${startMonth}`
    : `${profile.name} · ${PROBLEM_FOCUS_META[problemFocus].shortLabel}`;

  return {
    id: difficultyId,
    name: scenarioName,
    difficultyLabel: `${profile.tierLabel} · ${dossierCode}`,
    summary: `${profile.shortDescription} Foco dominante: ${PROBLEM_FOCUS_META[problemFocus].label}.`,
    keyChallenge: initialAdvisorTip,
    victorySummary: victoryTargets.summaryText,
    initialState,
    initialPolicy,
    initialShock,
    initialSectorMessages,
    initialAdvisorTip,
    trailingMonthlyInflations,
    preMandateHistory,
    victoryTargets,
    proceduralMeta,
  };
}

// ============================================================================
// CAPITAL MARKETS ENGINE: S&P MERVAL (USD CCL), RIESGO PAÍS, AL30D & ADRs
// ============================================================================

export const MERVAL_USD_BASE = 1200;
export const AL30D_MIN_USD = 35;
export const AL30D_MAX_USD = 85;

export interface PanelLiderStockSpec {
  ticker: EquityTicker;
  name: string;
  sector: string;
  basePriceUsd: number;
  weight: number;
  sensitivitySummary: string;
}

export const PANEL_LIDER_SPECS: PanelLiderStockSpec[] = [
  {
    ticker: 'GGAL',
    name: 'Grupo Fin. Galicia',
    sector: 'Bancos',
    basePriceUsd: 38.5,
    weight: 0.19,
    sensitivitySummary: 'Crédito, encajes y paridad de bonos soberanos',
  },
  {
    ticker: 'BMA',
    name: 'Banco Macro',
    sector: 'Bancos',
    basePriceUsd: 62.0,
    weight: 0.15,
    sensitivitySummary: 'Estabilidad de depósitos, encajes y tasa real',
  },
  {
    ticker: 'YPFD',
    name: 'YPF',
    sector: 'Energía',
    basePriceUsd: 24.8,
    weight: 0.21,
    sensitivitySummary: 'ITCRM competitivo, desarme de cepo y commodities',
  },
  {
    ticker: 'PAMP',
    name: 'Pampa Energía',
    sector: 'Energía / Utilities',
    basePriceUsd: 54.0,
    weight: 0.15,
    sensitivitySummary: 'Refugio defensivo: credibilidad y estabilidad macro',
  },
  {
    ticker: 'TXAR',
    name: 'Ternium Argentina',
    sector: 'Industria',
    basePriceUsd: 8.6,
    weight: 0.15,
    sensitivitySummary: 'Actividad económica y tasas de interés bajas',
  },
  {
    ticker: 'CRES',
    name: 'Cresud',
    sector: 'Agro',
    basePriceUsd: 10.4,
    weight: 0.15,
    sensitivitySummary: 'ITCRM, commodities y fin de cupos/restricciones',
  },
];

interface CapitalMarketsMacroInputs {
  netReservesUsdM: number;
  fxGap: number;
  credibility: number;
  monthlyInflation: number;
  remuneratedLiabilitiesTrn: number;
  monetaryBaseTrn: number;
  activityIndex: number;
  itcrm: number;
  policyRateTna?: number;
  policyRateTem: number;
  reserveRequirementPct: number;
  cepoLayers: CepoLayers;
  globalContext: GlobalContextState;
  usdDepositFlightRiskPct: number;
}

/**
 * Sovereign Bond Reference Parity (AL30D, USD 35 to USD 85) strictly inversely correlated with Country Risk (pb).
 */
export function computeAl30dParityFromCountryRisk(countryRiskBps: number): number {
  const safeRisk = safeClamp(countryRiskBps, 320, 3600, 1200);
  const t = safeClamp((safeRisk - 400) / 2200, 0, 1, 0.36);
  const parity = AL30D_MAX_USD - Math.pow(t, 0.85) * (AL30D_MAX_USD - AL30D_MIN_USD);
  return round2(safeClamp(parity, AL30D_MIN_USD, AL30D_MAX_USD, 60), 60);
}

/**
 * Computes structural equilibrium Country Risk (pb) from macro fundamentals.
 * Calibrated so Easy scenarios start ~650 pb and Crisis/Nightmare scenarios start ~2.200-2.550 pb.
 */
export function computeEquilibriumCountryRiskBps(inputs: CapitalMarketsMacroInputs): number {
  const reservesTerm =
    inputs.netReservesUsdM >= 0
      ? -Math.min(490, inputs.netReservesUsdM * 0.038)
      : Math.min(580, Math.abs(inputs.netReservesUsdM) * 0.075) +
        (inputs.netReservesUsdM < ENCAJE_ALERT_THRESHOLD_USD_M
          ? Math.min(270, Math.abs(inputs.netReservesUsdM - ENCAJE_ALERT_THRESHOLD_USD_M) * 0.05)
          : 0);

  const fxGapTerm = safeClamp((inputs.fxGap - 15) * 2.1, -40, 360, 0);
  const credibilityTerm = (55 - inputs.credibility) * 5.2;
  const inflationTerm = safeClamp((inputs.monthlyInflation - 2.5) * 10.5, -35, 230, 0);
  const remToBase = inputs.remuneratedLiabilitiesTrn / Math.max(1, inputs.monetaryBaseTrn);
  const debtRatioTerm = safeClamp((remToBase - 1.0) * 65, 0, 155, 0);
  const fedTerm = (inputs.globalContext.fedRatePct - 3.5) * 28;

  const rawRisk =
    1180 + reservesTerm + fxGapTerm + credibilityTerm + inflationTerm + debtRatioTerm + fedTerm;
  return Math.round(safeClamp(rawRisk, 350, 3400, 1200));
}

function buildInitialEquityDriver(
  ticker: EquityTicker,
  inputs: CapitalMarketsMacroInputs,
  al30dParityUsd: number
): string {
  const cepoCount = countActiveCepoLayers(inputs.cepoLayers);
  const realRate = inputs.policyRateTem - inputs.monthlyInflation;
  switch (ticker) {
    case 'GGAL':
      if (inputs.netReservesUsdM < ENCAJE_ALERT_THRESHOLD_USD_M) {
        return 'Tensión en encajes USD y castigo sobre bonos';
      }
      if (inputs.reserveRequirementPct >= 38) {
        return `Encajes elevados (${inputs.reserveRequirementPct}%) frenan crédito`;
      }
      return al30dParityUsd >= 64
        ? `Paridad AL30D firme (USD ${formatNumber(al30dParityUsd, 1)}) impulsa bancos`
        : 'Sensible a paridad de bonos y crédito privado';
    case 'BMA':
      if (inputs.netReservesUsdM < ENCAJE_ALERT_THRESHOLD_USD_M) {
        return 'Riesgo de retiros en depósitos USD';
      }
      if (realRate < -1.2) {
        return `Tasa real negativa (${formatSignedDelta(realRate, 1, ' pp')}) presiona depósitos`;
      }
      return 'Depósitos estables con tasa real positiva';
    case 'YPFD':
      if (inputs.itcrm < 84) {
        return `Atraso cambiario (ITCRM ${formatNumber(inputs.itcrm, 0)}) recorta márgenes`;
      }
      if (cepoCount === 0 && inputs.globalContext.commoditiesIndex >= 105) {
        return 'Sin cepo, ITCRM competitivo y energía firme';
      }
      return cepoCount >= 2
        ? 'Restricciones cambiarias limitan flujo externo'
        : 'Apoyada en ITCRM y ciclo de commodities';
    case 'PAMP':
      return inputs.credibility >= 60
        ? `Refugio defensivo con credibilidad (${inputs.credibility}%)`
        : `Valuación cauta por credibilidad (${inputs.credibility}%)`;
    case 'TXAR':
      if (inputs.activityIndex < 93) {
        return `Recesión industrial (Act. ${formatNumber(inputs.activityIndex, 1)} pts)`;
      }
      if (realRate > 2.0) {
        return 'Tasas reales altas enfrían demanda industrial';
      }
      return `Actividad firme (${formatNumber(inputs.activityIndex, 1)} pts) sostiene demanda`;
    case 'CRES':
      if (inputs.cepoLayers.importQuotas || inputs.fxGap >= 50) {
        return 'Cepo y brecha castigan liquidación agro';
      }
      if (inputs.globalContext.commoditiesIndex >= 112) {
        return `Commodities en ${inputs.globalContext.commoditiesIndex} pts e ITCRM favorable`;
      }
      return 'Sigue de cerca ITCRM y precios agro';
  }
}

/**
 * Generates an internally coherent initial CapitalMarketsSnapshot from macro fundamentals.
 */
export function createInitialCapitalMarkets(
  inputs: CapitalMarketsMacroInputs
): CapitalMarketsSnapshot {
  const countryRiskBps = computeEquilibriumCountryRiskBps(inputs);
  const al30dParityUsd = computeAl30dParityFromCountryRisk(countryRiskBps);
  const cepoCount = countActiveCepoLayers(inputs.cepoLayers);
  const realRate = inputs.policyRateTem - inputs.monthlyInflation;

  // Risk multiplier anchored at 1.0 around countryRiskBps = 1150 (Merval ~1.200 pts)
  const riskFactor = safeClamp(1.0 + (1150 - countryRiskBps) / 2450, 0.45, 1.55, 1.0);
  const activityFactor = safeClamp(1.0 + (inputs.activityIndex - 96) / 70, 0.78, 1.28, 1.0);
  const itcrmFactor = safeClamp(1.0 + (inputs.itcrm - 95) / 140, 0.78, 1.3, 1.0);
  const commFactor = safeClamp(1.0 + (inputs.globalContext.commoditiesIndex - 100) / 160, 0.8, 1.3, 1.0);
  const cepoFactor = 1.0 + (1.5 - cepoCount) * 0.055;
  const credFactor = safeClamp(1.0 + (inputs.credibility - 50) / 160, 0.72, 1.32, 1.0);
  const bankEncajeFactor = safeClamp(1.0 + (26 - inputs.reserveRequirementPct) / 150, 0.8, 1.18, 1.0);
  const bankRunPenalty = inputs.netReservesUsdM < ENCAJE_ALERT_THRESHOLD_USD_M ? 0.84 : 1.0;

  const equities: EquityQuote[] = PANEL_LIDER_SPECS.map((spec) => {
    let mult = riskFactor;
    switch (spec.ticker) {
      case 'GGAL':
        mult = riskFactor * 0.65 + (al30dParityUsd / 64) * 0.35;
        mult *= bankEncajeFactor * bankRunPenalty;
        break;
      case 'BMA':
        mult = riskFactor * 0.6 + (al30dParityUsd / 64) * 0.4;
        mult *= bankRunPenalty * safeClamp(1.0 + realRate * 0.015, 0.86, 1.12, 1.0);
        break;
      case 'YPFD':
        mult = riskFactor * 0.45 + itcrmFactor * 0.25 + commFactor * 0.2 + cepoFactor * 0.1;
        break;
      case 'PAMP':
        mult = 0.55 + riskFactor * 0.25 + credFactor * 0.2;
        break;
      case 'TXAR':
        mult = riskFactor * 0.3 + activityFactor * 0.55 + safeClamp(1 - realRate * 0.025, 0.82, 1.16, 1.0) * 0.15;
        break;
      case 'CRES':
        mult = riskFactor * 0.3 + itcrmFactor * 0.3 + commFactor * 0.25 + cepoFactor * 0.15;
        break;
    }
    const priceUsd = round2(safeClamp(spec.basePriceUsd * mult, spec.basePriceUsd * 0.25, spec.basePriceUsd * 2.8, spec.basePriceUsd), spec.basePriceUsd);
    return {
      ticker: spec.ticker,
      name: spec.name,
      sector: spec.sector,
      priceUsd,
      monthlyChangePct: 0,
      driverLabel: buildInitialEquityDriver(spec.ticker, inputs, al30dParityUsd),
    };
  });

  // Compute weighted Merval index in USD CCL anchored to base 1.200 pts
  const weightedRatio = PANEL_LIDER_SPECS.reduce((acc, spec, idx) => {
    const quote = equities[idx];
    return acc + (quote.priceUsd / spec.basePriceUsd) * spec.weight;
  }, 0);
  const mervalUsd = Math.round(safeClamp(MERVAL_USD_BASE * weightedRatio, 320, 3600, MERVAL_USD_BASE));

  return {
    mervalUsd,
    mervalMonthlyChangePct: 0,
    countryRiskBps,
    countryRiskDeltaBps: 0,
    al30dParityUsd,
    al30dMonthlyChangePct: 0,
    equities,
  };
}

function normalizeCapitalMarketsState(
  raw: CapitalMarketsSnapshot | undefined,
  fallbackInputs: CapitalMarketsMacroInputs
): CapitalMarketsSnapshot {
  if (!raw || !Array.isArray(raw.equities) || raw.equities.length !== PANEL_LIDER_SPECS.length) {
    return createInitialCapitalMarkets(fallbackInputs);
  }
  const countryRiskBps = Math.round(safeClamp(raw.countryRiskBps, 320, 3600, 1200));
  const al30dParityUsd = computeAl30dParityFromCountryRisk(countryRiskBps);
  const equities: EquityQuote[] = PANEL_LIDER_SPECS.map((spec) => {
    const found = raw.equities.find((q) => q.ticker === spec.ticker);
    if (!found) {
      return {
        ticker: spec.ticker,
        name: spec.name,
        sector: spec.sector,
        priceUsd: spec.basePriceUsd,
        monthlyChangePct: 0,
        driverLabel: spec.sensitivitySummary,
      };
    }
    return {
      ticker: spec.ticker,
      name: spec.name,
      sector: spec.sector,
      priceUsd: round2(safeClamp(found.priceUsd, 0.5, 500, spec.basePriceUsd), spec.basePriceUsd),
      monthlyChangePct: round1(safeClamp(found.monthlyChangePct, -35, 35, 0), 0),
      driverLabel: found.driverLabel || spec.sensitivitySummary,
    };
  });
  return {
    mervalUsd: Math.round(safeClamp(raw.mervalUsd, 220, 4800, MERVAL_USD_BASE)),
    mervalMonthlyChangePct: round1(safeClamp(raw.mervalMonthlyChangePct, -35, 35, 0), 0),
    countryRiskBps,
    countryRiskDeltaBps: Math.round(safeClamp(raw.countryRiskDeltaBps, -900, 900, 0)),
    al30dParityUsd,
    al30dMonthlyChangePct: round1(safeClamp(raw.al30dMonthlyChangePct, -35, 35, 0), 0),
    equities,
  };
}

function pickTopDriver(
  drivers: Array<{ impact: number; label: string }>,
  fallbackLabel: string
): string {
  let best = { impact: 0, label: fallbackLabel };
  for (const item of drivers) {
    if (Math.abs(item.impact) > Math.abs(best.impact)) {
      best = item;
    }
  }
  return Math.abs(best.impact) >= 0.35 ? best.label : fallbackLabel;
}

/**
 * Evolves S&P Merval USD CCL, Country Risk (pb), AL30D parity, and the 6 Panel Líder ADRs for a turn.
 */
export function calculateNextCapitalMarkets(
  prevSnapshot: MacroSnapshot,
  nextInputs: CapitalMarketsMacroInputs,
  policy: PolicyDecision,
  context: {
    currencyRunTriggered: boolean;
    anchorBroken: boolean;
    fiscalEmissionTrn: number;
  }
): CapitalMarketsSnapshot {
  const prevMarkets =
    prevSnapshot.capitalMarkets ??
    createInitialCapitalMarkets({
      netReservesUsdM: prevSnapshot.netReservesUsdM,
      fxGap: prevSnapshot.fxGap,
      credibility: prevSnapshot.credibility,
      monthlyInflation: prevSnapshot.monthlyInflation,
      remuneratedLiabilitiesTrn: prevSnapshot.remuneratedLiabilitiesTrn,
      monetaryBaseTrn: prevSnapshot.monetaryBaseTrn,
      activityIndex: prevSnapshot.activityIndex,
      itcrm: prevSnapshot.itcrm,
      policyRateTna: prevSnapshot.policyRateTna,
      policyRateTem: prevSnapshot.policyRateTem,
      reserveRequirementPct: prevSnapshot.reserveRequirementPct,
      cepoLayers: prevSnapshot.cepoLayers,
      globalContext: prevSnapshot.globalContext,
      usdDepositFlightRiskPct: prevSnapshot.usdDepositFlightRiskPct ?? 0,
    });

  const eqRisk = computeEquilibriumCountryRiskBps(nextInputs);
  const reservesDeltaUsdM = nextInputs.netReservesUsdM - prevSnapshot.netReservesUsdM;
  const fxGapDelta = nextInputs.fxGap - prevSnapshot.fxGap;
  const credDelta = nextInputs.credibility - prevSnapshot.credibility;
  const infDelta = nextInputs.monthlyInflation - prevSnapshot.monthlyInflation;
  const activityDelta = nextInputs.activityIndex - prevSnapshot.activityIndex;
  const itcrmDelta = nextInputs.itcrm - prevSnapshot.itcrm;
  const encajesDelta = nextInputs.reserveRequirementPct - prevSnapshot.reserveRequirementPct;
  const tnaDelta = (nextInputs.policyRateTna ?? policy.policyRateTna) - prevSnapshot.policyRateTna;
  const realRate = nextInputs.policyRateTem - nextInputs.monthlyInflation;
  const prevCepoCount = countActiveCepoLayers(prevSnapshot.cepoLayers);
  const nextCepoCount = countActiveCepoLayers(nextInputs.cepoLayers);
  const cepoDelta = nextCepoCount - prevCepoCount;
  const commDelta =
    nextInputs.globalContext.commoditiesIndex - prevSnapshot.globalContext.commoditiesIndex;

  // 1. Country Risk (pb) evolution
  const meanReversion = (eqRisk - prevMarkets.countryRiskBps) * 0.36;
  const reservesFlowBps = safeClamp(-(reservesDeltaUsdM / 1000) * 58, -190, 240, 0);
  const gapFlowBps = safeClamp(fxGapDelta * 4.2, -150, 190, 0);
  const fiscalEmissionBps =
    policy.treasuryAssistance || context.fiscalEmissionTrn > 0.05 ? 145 : 0;
  const encajeBreachBps =
    nextInputs.netReservesUsdM < ENCAJE_ALERT_THRESHOLD_USD_M
      ? reservesDeltaUsdM < 0
        ? 110
        : 55
      : 0;
  const disciplineBonusBps =
    !policy.treasuryAssistance &&
    realRate >= 0 &&
    !context.anchorBroken &&
    !context.currencyRunTriggered &&
    reservesDeltaUsdM >= 0
      ? -48
      : 0;
  const crisisJumpBps = (context.currencyRunTriggered ? 165 : 0) + (context.anchorBroken ? 95 : 0);
  const activeBsId = nextInputs.globalContext.activeBlackSwan?.id;
  const blackSwanRiskBps =
    activeBsId === 'financial-tailwind'
      ? -145
      : activeBsId === 'super-dollar-fed'
        ? 95
        : activeBsId === 'historic-drought'
          ? 45
          : 0;

  const nextCountryRiskBps = Math.round(
    safeClamp(
      prevMarkets.countryRiskBps +
        meanReversion +
        reservesFlowBps +
        gapFlowBps +
        fiscalEmissionBps +
        encajeBreachBps +
        disciplineBonusBps +
        crisisJumpBps +
        blackSwanRiskBps,
      320,
      3600,
      prevMarkets.countryRiskBps
    )
  );
  const countryRiskDeltaBps = nextCountryRiskBps - prevMarkets.countryRiskBps;

  // 2. Sovereign Bond AL30D Parity (USD 35 to USD 85, inverse to Country Risk)
  const nextAl30dParityUsd = computeAl30dParityFromCountryRisk(nextCountryRiskBps);
  const al30dMonthlyChangePct = round1(
    ((nextAl30dParityUsd - prevMarkets.al30dParityUsd) / Math.max(1, prevMarkets.al30dParityUsd)) * 100,
    0
  );

  // 3. Sectoral calculation for the 6 Panel Líder ADRs
  const prevByTicker = new Map(prevMarkets.equities.map((q) => [q.ticker, q]));
  const encajeRunActive = nextInputs.netReservesUsdM < ENCAJE_ALERT_THRESHOLD_USD_M;

  const nextEquities: EquityQuote[] = PANEL_LIDER_SPECS.map((spec) => {
    const prevQuote = prevByTicker.get(spec.ticker);
    const prevPrice = prevQuote?.priceUsd ?? spec.basePriceUsd;

    let rawReturnPct = 0;
    let driverLabel = spec.sensitivitySummary;

    if (spec.ticker === 'GGAL') {
      const bondEffect = al30dMonthlyChangePct * 0.62;
      const encajeEffect =
        -encajesDelta * 0.42 +
        (nextInputs.reserveRequirementPct >= 38
          ? -1.6
          : nextInputs.reserveRequirementPct <= 20
            ? 1.1
            : 0);
      const creditEffect = activityDelta * 0.95;
      const runRiskEffect = encajeRunActive
        ? -2.8 - Math.min(4.5, nextInputs.usdDepositFlightRiskPct * 0.14)
        : reservesDeltaUsdM > 350
          ? 0.9
          : 0;
      const fiscalEffect = policy.treasuryAssistance ? -2.4 : 0;

      rawReturnPct = bondEffect + encajeEffect + creditEffect + runRiskEffect + fiscalEffect;
      driverLabel = pickTopDriver(
        [
          {
            impact: bondEffect,
            label:
              bondEffect >= 0
                ? 'Mejora paridad AL30D y caída de Riesgo País'
                : 'Caída de bonos soberanos golpea cartera',
          },
          {
            impact: encajeEffect,
            label:
              encajeEffect >= 0
                ? 'Baja de encajes libera crédito bancario'
                : 'Encajes altos restringen rentabilidad bancaria',
          },
          {
            impact: runRiskEffect,
            label:
              runRiskEffect < 0
                ? 'Riesgo de corrida por uso de encajes USD'
                : 'Recomposición de liquidez en dólares',
          },
          {
            impact: creditEffect,
            label:
              creditEffect >= 0
                ? 'Expansión de crédito y actividad económica'
                : 'Contracción del crédito privado',
          },
          { impact: fiscalEffect, label: 'Emisión fiscal castiga activos bancarios' },
        ],
        'Lateralidad en bancos privados'
      );
    } else if (spec.ticker === 'BMA') {
      const bondEffect = al30dMonthlyChangePct * 0.5;
      const depositStabilityEffect = encajeRunActive
        ? -3.4 - Math.min(4.8, nextInputs.usdDepositFlightRiskPct * 0.15)
        : safeClamp((reservesDeltaUsdM / 1000) * 1.6, -2.5, 2.8, 0);
      const realRateEffect =
        realRate >= 0.2 && realRate <= 3.2
          ? 1.4
          : realRate < -1.0
            ? Math.max(-4.0, realRate * 0.75)
            : realRate > 4.2
              ? -(realRate - 4.2) * 0.55
              : 0;
      const encajeEffect = -encajesDelta * 0.35;
      const fiscalEffect = policy.treasuryAssistance ? -2.2 : 0;

      rawReturnPct = bondEffect + depositStabilityEffect + realRateEffect + encajeEffect + fiscalEffect;
      driverLabel = pickTopDriver(
        [
          {
            impact: depositStabilityEffect,
            label:
              depositStabilityEffect >= 0
                ? 'Estabilidad de depósitos y mejora de reservas'
                : 'Tensión sobre depósitos en USD y encajes',
          },
          {
            impact: realRateEffect,
            label:
              realRateEffect >= 0
                ? 'Tasa real positiva fortalece plazos fijos'
                : realRate < 0
                  ? 'Tasa real negativa desarma depósitos en pesos'
                  : 'Tasa real extrema eleva morosidad',
          },
          {
            impact: bondEffect,
            label:
              bondEffect >= 0
                ? 'Suba del AL30D revaloriza activos bancarios'
                : 'Retroceso de deuda soberana pesa en balance',
          },
          { impact: encajeEffect, label: encajeEffect >= 0 ? 'Alivio de encajes bancarios' : 'Suba de encajes reduce liquidez' },
          { impact: fiscalEffect, label: 'Emisión al Tesoro presiona spread bancario' },
        ],
        'Equilibrio en depósitos y tasa real'
      );
    } else if (spec.ticker === 'YPFD') {
      const itcrmEffect =
        itcrmDelta * 0.45 +
        (nextInputs.itcrm >= 105 ? 1.5 : nextInputs.itcrm < 84 ? -2.2 : 0);
      const cepoEffect =
        -cepoDelta * 2.6 + (nextCepoCount === 0 ? 1.4 : nextCepoCount === 3 ? -1.1 : 0);
      const commEffect =
        commDelta * 0.22 +
        (nextInputs.globalContext.commoditiesIndex >= 112
          ? 1.5
          : nextInputs.globalContext.commoditiesIndex <= 86
            ? -1.6
            : 0);
      const riskEffect = safeClamp(-countryRiskDeltaBps * 0.011, -3.5, 3.5, 0);

      rawReturnPct = itcrmEffect + cepoEffect + commEffect + riskEffect;
      driverLabel = pickTopDriver(
        [
          {
            impact: itcrmEffect,
            label:
              itcrmEffect >= 0
                ? 'Dólar competitivo (ITCRM) mejora flujo energético'
                : 'Atraso cambiario comprime márgenes en USD',
          },
          {
            impact: cepoEffect,
            label:
              cepoEffect >= 0
                ? 'Desarme de cepo destraba inversión energética'
                : 'Restricciones cambiarias frenan giros y capex',
          },
          {
            impact: commEffect,
            label:
              commEffect >= 0
                ? 'Commodities firmes impulsan ingresos de YPF'
                : 'Caída de commodities presiona precios energéticos',
          },
          {
            impact: riskEffect,
            label:
              riskEffect >= 0
                ? 'Compresión de Riesgo País baja costo de capital'
                : 'Suba de Riesgo País encarece financiamiento',
          },
        ],
        'Seguimiento de ITCRM y energía global'
      );
    } else if (spec.ticker === 'PAMP') {
      const credEffect =
        credDelta * 0.34 + (nextInputs.credibility >= 62 ? 1.0 : nextInputs.credibility < 30 ? -1.2 : 0);
      const macroStabilityEffect =
        safeClamp(-infDelta * 0.65, -2.5, 2.5, 0) +
        safeClamp(-fxGapDelta * 0.08, -2.0, 2.0, 0);
      const riskEffect = safeClamp(-countryRiskDeltaBps * 0.008, -2.5, 2.5, 0);
      const fiscalEffect = policy.treasuryAssistance ? -1.8 : 0;

      // Defensive shelter: slightly dampened volatility
      rawReturnPct = (credEffect + macroStabilityEffect + riskEffect + fiscalEffect) * 0.85;
      driverLabel = pickTopDriver(
        [
          {
            impact: credEffect,
            label:
              credEffect >= 0
                ? 'Credibilidad institucional refuerza refugio defensivo'
                : 'Pérdida de credibilidad afecta valuación defensiva',
          },
          {
            impact: macroStabilityEffect,
            label:
              macroStabilityEffect >= 0
                ? 'Desinflación y calma cambiaria consolidan tarifas'
                : 'Inestabilidad nominal presiona utilities',
          },
          { impact: fiscalEffect, label: 'Emisión fiscal deteriora perfil defensivo' },
          {
            impact: riskEffect,
            label: riskEffect >= 0 ? 'Baja del Riesgo País favorece deuda corporativa' : 'Riesgo País al alza',
          },
        ],
        'Comportamiento defensivo estable'
      );
    } else if (spec.ticker === 'TXAR') {
      const activityEffect =
        activityDelta * 1.55 +
        (nextInputs.activityIndex >= 100 ? 1.2 : nextInputs.activityIndex < 92 ? -2.1 : 0);
      const rateEffect =
        safeClamp(-tnaDelta * 0.14, -3.5, 3.5, 0) +
        (realRate > 2.0 ? -Math.min(3.2, (realRate - 2.0) * 0.8) : realRate <= 0.5 && tnaDelta <= 0 ? 0.9 : 0);
      const importQuotaEffect = nextInputs.cepoLayers.importQuotas ? -1.4 : 0.7;
      const riskEffect = safeClamp(-countryRiskDeltaBps * 0.006, -2.0, 2.0, 0);

      rawReturnPct = activityEffect + rateEffect + importQuotaEffect + riskEffect;
      driverLabel = pickTopDriver(
        [
          {
            impact: activityEffect,
            label:
              activityEffect >= 0
                ? 'Repunte de actividad tracciona acero e industria'
                : 'Recesión enfría despachos industriales',
          },
          {
            impact: rateEffect,
            label:
              rateEffect >= 0
                ? 'Tasas más bajas abaratan capital de trabajo'
                : 'Tasas reales altas frenan inversión industrial',
          },
          {
            impact: importQuotaEffect,
            label:
              importQuotaEffect < 0
                ? 'Cupo a importadores (SIRA) frena insumos'
                : 'Normalización de insumos industriales',
          },
        ],
        'Demanda industrial en zona neutral'
      );
    } else {
      // CRES (Agro)
      const itcrmEffect =
        itcrmDelta * 0.5 +
        (nextInputs.itcrm >= 104 ? 1.6 : nextInputs.itcrm < 84 ? -2.0 : 0);
      const commEffect =
        commDelta * 0.28 +
        (nextInputs.globalContext.commoditiesIndex >= 112
          ? 1.9
          : nextInputs.globalContext.commoditiesIndex <= 86
            ? -2.0
            : 0);
      const cepoExportEffect =
        -cepoDelta * 2.2 +
        (nextInputs.cepoLayers.importQuotas ? -1.0 : 0.9) +
        safeClamp(-fxGapDelta * 0.13, -2.4, 2.4, 0);

      rawReturnPct = itcrmEffect + commEffect + cepoExportEffect;
      driverLabel = pickTopDriver(
        [
          {
            impact: itcrmEffect,
            label:
              itcrmEffect >= 0
                ? 'ITCRM competitivo mejora rentabilidad agro'
                : 'Atraso cambiario golpea márgenes exportadores',
          },
          {
            impact: commEffect,
            label:
              commEffect >= 0
                ? 'Suba de commodities impulsa valuación agro'
                : 'Debilidad de granos y energía frena al agro',
          },
          {
            impact: cepoExportEffect,
            label:
              cepoExportEffect >= 0
                ? 'Menor brecha y quita de cupos liberan agro'
                : 'Cepo y brecha desincentivan liquidación agro',
          },
        ],
        'Agro atento a ITCRM y granos'
      );
    }

    const monthlyChangePct = round1(safeClamp(rawReturnPct, -22, 22, 0), 0);
    const nextPriceUsd = round2(
      safeClamp(prevPrice * (1 + monthlyChangePct / 100), spec.basePriceUsd * 0.18, spec.basePriceUsd * 4.5, prevPrice),
      prevPrice
    );

    return {
      ticker: spec.ticker,
      name: spec.name,
      sector: spec.sector,
      priceUsd: nextPriceUsd,
      monthlyChangePct,
      driverLabel,
    };
  });

  // 4. Composite S&P Merval (USD CCL) return driven by Panel Líder weights + mild sovereign beta
  const weightedEquityReturnPct = PANEL_LIDER_SPECS.reduce((acc, spec, idx) => {
    return acc + nextEquities[idx].monthlyChangePct * spec.weight;
  }, 0);
  const mervalMonthlyChangePct = round1(
    safeClamp(weightedEquityReturnPct + safeClamp(-countryRiskDeltaBps * 0.004, -2.5, 2.5, 0), -24, 24, 0),
    0
  );
  const nextMervalUsd = Math.round(
    safeClamp(prevMarkets.mervalUsd * (1 + mervalMonthlyChangePct / 100), 220, 4800, prevMarkets.mervalUsd)
  );

  return {
    mervalUsd: nextMervalUsd,
    mervalMonthlyChangePct,
    countryRiskBps: nextCountryRiskBps,
    countryRiskDeltaBps,
    al30dParityUsd: nextAl30dParityUsd,
    al30dMonthlyChangePct,
    equities: nextEquities,
  };
}

function applyStatementReactionToCapitalMarkets(
  baseMarkets: CapitalMarketsSnapshot | undefined,
  credibilityDelta: number,
  inflationModifier: number,
  fxGapReaction: number
): CapitalMarketsSnapshot | undefined {
  if (!baseMarkets) return undefined;
  if (credibilityDelta === 0 && Math.abs(inflationModifier) < 0.05 && Math.abs(fxGapReaction) < 0.1) {
    return baseMarkets;
  }

  const riskReactionBps = Math.round(
    safeClamp(-credibilityDelta * 7.5 + inflationModifier * 16 + fxGapReaction * 2.5, -180, 220, 0)
  );
  const nextCountryRiskBps = Math.round(
    safeClamp(baseMarkets.countryRiskBps + riskReactionBps, 320, 3600, baseMarkets.countryRiskBps)
  );
  const nextAl30dParityUsd = computeAl30dParityFromCountryRisk(nextCountryRiskBps);
  const prevAl30dApprox = baseMarkets.al30dParityUsd / Math.max(0.5, 1 + baseMarkets.al30dMonthlyChangePct / 100);
  const nextAl30dChangePct = round1(
    ((nextAl30dParityUsd - prevAl30dApprox) / Math.max(1, prevAl30dApprox)) * 100,
    baseMarkets.al30dMonthlyChangePct
  );

  const equityReactionPct = round1(safeClamp(credibilityDelta * 0.22 - inflationModifier * 0.35, -4.5, 4.5, 0), 0);
  const nextEquities: EquityQuote[] = baseMarkets.equities.map((q) => {
    const beta = q.ticker === 'GGAL' || q.ticker === 'BMA' ? 1.2 : q.ticker === 'PAMP' ? 0.85 : 0.95;
    const adjChange = round1(safeClamp(q.monthlyChangePct + equityReactionPct * beta, -24, 24, q.monthlyChangePct), 0);
    const prevPriceApprox = q.priceUsd / Math.max(0.5, 1 + q.monthlyChangePct / 100);
    return {
      ...q,
      monthlyChangePct: adjChange,
      priceUsd: round2(safeClamp(prevPriceApprox * (1 + adjChange / 100), 0.5, 500, q.priceUsd), q.priceUsd),
    };
  });

  const nextMervalChangePct = round1(
    safeClamp(baseMarkets.mervalMonthlyChangePct + equityReactionPct, -25, 25, baseMarkets.mervalMonthlyChangePct),
    0
  );
  const prevMervalApprox =
    baseMarkets.mervalUsd / Math.max(0.5, 1 + baseMarkets.mervalMonthlyChangePct / 100);
  const nextMervalUsd = Math.round(
    safeClamp(prevMervalApprox * (1 + nextMervalChangePct / 100), 220, 4800, baseMarkets.mervalUsd)
  );

  return {
    mervalUsd: nextMervalUsd,
    mervalMonthlyChangePct: nextMervalChangePct,
    countryRiskBps: nextCountryRiskBps,
    countryRiskDeltaBps: baseMarkets.countryRiskDeltaBps + riskReactionBps,
    al30dParityUsd: nextAl30dParityUsd,
    al30dMonthlyChangePct: nextAl30dChangePct,
    equities: nextEquities,
  };
}

/**
 * Computes real-time projected stance (▲ Alcista, ▼ Bajista, — Neutral) for each ADR as the player moves policy sliders.
 */
export function previewCapitalMarketsImpact(
  current: MacroSnapshot,
  projectedNext: MacroSnapshot
): {
  mervalProjectedUsd: number;
  mervalProjectedChangePct: number;
  countryRiskProjectedBps: number;
  countryRiskDeltaBps: number;
  al30dProjectedUsd: number;
  al30dProjectedChangePct: number;
  equities: Record<EquityTicker, EquityLivePreview>;
} {
  const currMarkets =
    current.capitalMarkets ?? sanitizeSnapshot(current).capitalMarkets!;
  const projMarkets =
    projectedNext.capitalMarkets ?? sanitizeSnapshot(projectedNext).capitalMarkets!;

  const equitiesMap = {} as Record<EquityTicker, EquityLivePreview>;
  for (const projQuote of projMarkets.equities) {
    const changePct = projQuote.monthlyChangePct;
    let stance: StockTrendStance = 'neutral';
    let stanceLabel: '▲ Alcista' | '▼ Bajista' | '— Neutral' = '— Neutral';
    if (changePct >= 0.8) {
      stance = 'bullish';
      stanceLabel = '▲ Alcista';
    } else if (changePct <= -0.8) {
      stance = 'bearish';
      stanceLabel = '▼ Bajista';
    }
    equitiesMap[projQuote.ticker] = {
      ticker: projQuote.ticker,
      stance,
      stanceLabel,
      projectedChangePct: changePct,
      projectedPriceUsd: projQuote.priceUsd,
      reason: projQuote.driverLabel,
    };
  }

  return {
    mervalProjectedUsd: projMarkets.mervalUsd,
    mervalProjectedChangePct: projMarkets.mervalMonthlyChangePct,
    countryRiskProjectedBps: projMarkets.countryRiskBps,
    countryRiskDeltaBps: projMarkets.countryRiskBps - currMarkets.countryRiskBps,
    al30dProjectedUsd: projMarkets.al30dParityUsd,
    al30dProjectedChangePct: projMarkets.al30dMonthlyChangePct,
    equities: equitiesMap,
  };
}

// ============================================================================
// REPUTATION & TACTICAL MANAGEMENT MECHANICS
// 1) Special Export Dollar Regime (Dólar Agro / Incentivo Exportador)
// 2) Off-The-Record Board Press Leaks ("Filtración en la City")
// 3) Dynamic 6-Turn Management Style Badges
// ============================================================================

export function createInitialExportDollarState(): ExportDollarState {
  return {
    remainingTurns: 0,
    cooldownMonthsRemaining: 0,
    usesCount: 0,
    lastActivatedMonth: null,
    lastInflowUsdM: 0,
  };
}

export function normalizeExportDollarState(raw?: ExportDollarState): ExportDollarState {
  if (!raw) return createInitialExportDollarState();
  return {
    remainingTurns: Math.round(safeClamp(raw.remainingTurns, 0, EXPORT_DOLLAR_DURATION_TURNS, 0)),
    cooldownMonthsRemaining: Math.round(
      safeClamp(raw.cooldownMonthsRemaining, 0, EXPORT_DOLLAR_COOLDOWN_MONTHS, 0)
    ),
    usesCount: Math.max(0, Math.round(safeFinite(raw.usesCount, 0))),
    lastActivatedMonth:
      typeof raw.lastActivatedMonth === 'number' && Number.isFinite(raw.lastActivatedMonth)
        ? Math.round(raw.lastActivatedMonth)
        : null,
    lastInflowUsdM: Math.round(safeClamp(raw.lastInflowUsdM ?? 0, 0, 1400, 0)),
  };
}

/**
 * Estimates extraordinary export liquidation per active turn strictly in [800, 1400] USD M
 * based on commodities windfall and exporters sector relation.
 */
export function estimateExportDollarInflowUsdM(
  snap: Pick<MacroSnapshot, 'globalContext' | 'sectors'>
): number {
  const commIndex = safeClamp(snap.globalContext?.commoditiesIndex ?? 100, 65, 160, 100);
  const exportersRel = safeClamp(snap.sectors?.exporters ?? 50, 0, 100, 50);
  const commShare = safeClamp((commIndex - 75) / 85, 0, 1, 0.35);
  const rawUsdM = 800 + commShare * 350 + (exportersRel / 100) * 250;
  return Math.round(safeClamp(rawUsdM, 800, 1400, 1050));
}

/**
 * Activates the temporary 2-turn Special Export Dollar regime (+USD 800M..1.400M/turn)
 * with a 6-month cooldown after completion and a mild IMF penalty on repeated usage.
 */
export function activateExportDollarRegime(
  rawCurrent: MacroSnapshot,
  activeAgreement: LiquidityAgreement | null = null
): {
  updatedSnapshot: MacroSnapshot;
  updatedAgreement: LiquidityAgreement | null;
  activated: boolean;
  imfPenaltyApplied: boolean;
  notice: string;
  milestone: Milestone | null;
} {
  const current = sanitizeSnapshot(rawCurrent);
  const prevState = normalizeExportDollarState(current.exportDollar);

  if (prevState.remainingTurns > 0) {
    return {
      updatedSnapshot: current,
      updatedAgreement: activeAgreement,
      activated: false,
      imfPenaltyApplied: false,
      notice: `El Dólar Exportador Especial ya está activo (restan ${prevState.remainingTurns} turnos).`,
      milestone: null,
    };
  }

  if (prevState.cooldownMonthsRemaining > 0) {
    return {
      updatedSnapshot: current,
      updatedAgreement: activeAgreement,
      activated: false,
      imfPenaltyApplied: false,
      notice: `Dólar Exportador Especial en enfriamiento: disponible en ${prevState.cooldownMonthsRemaining} ${prevState.cooldownMonthsRemaining === 1 ? 'mes' : 'meses'}.`,
      milestone: null,
    };
  }

  const nextUsesCount = prevState.usesCount + 1;
  const estInflowUsdM = estimateExportDollarInflowUsdM(current);
  const estPesosTrn = round2(
    safeClamp(
      (estInflowUsdM * current.officialFx * EXPORT_DOLLAR_FX_PREMIUM_MULTIPLIER) / 1_000_000,
      0,
      120,
      0
    )
  );
  const imfPenaltyApplied = nextUsesCount >= 2;
  const credPenalty = imfPenaltyApplied ? -3 : 0;

  let nextAgreement = activeAgreement ? { ...activeAgreement } : null;
  if (imfPenaltyApplied && nextAgreement && nextAgreement.type === 'imf-facility') {
    const extraTarget = 300;
    const prevTarget =
      nextAgreement.targetNetReservesUsdM ?? current.netReservesUsdM + DEFAULT_IMF_QUARTERLY_RESERVE_GAIN_USD_M;
    nextAgreement = {
      ...nextAgreement,
      targetNetReservesUsdM: prevTarget + extraTarget,
      targetDescription: `${nextAgreement.targetDescription} · +USD ${extraTarget}M penalidad FMI por dólar diferencial reiterado`,
    };
  }

  const nextExportDollar: ExportDollarState = {
    remainingTurns: EXPORT_DOLLAR_DURATION_TURNS,
    cooldownMonthsRemaining: 0,
    usesCount: nextUsesCount,
    lastActivatedMonth: current.month,
    lastInflowUsdM: estInflowUsdM,
  };

  const imfPenaltyText = imfPenaltyApplied
    ? nextAgreement?.type === 'imf-facility'
      ? ' El FMI objeta el uso reiterado de tipos de cambio múltiples (-3 pts Credibilidad y +USD 300M en meta de reservas).'
      : ' El FMI y los mercados penalizan levemente el uso reiterado de dólares diferenciales (-3 pts Credibilidad).'
    : '';

  const notice = `DÓLAR EXPORTADOR ESPECIAL ACTIVO (2 turnos · uso #${nextUsesCount}): liquidación estimada de +${formatUsdM(estInflowUsdM)}/turno (+5 Exportadores), con emisión asociada de ~$${formatNumber(estPesosTrn, 2)} B que deberás esterilizar para no recalentar IPC/brecha.${imfPenaltyText}`;

  const updatedSnapshot = sanitizeSnapshot({
    ...current,
    credibility: Math.max(0, current.credibility + credPenalty),
    sectors: {
      ...current.sectors,
      exporters: Math.min(100, current.sectors.exporters + 5),
    },
    exportDollar: nextExportDollar,
  });

  const milestone = createEventMilestone(
    `export-dollar-m${current.month}-u${nextUsesCount}`,
    `Dólar Exportador Especial (#${nextUsesCount})`,
    notice,
    imfPenaltyApplied ? 'political' : 'positive',
    updatedSnapshot
  );

  return {
    updatedSnapshot,
    updatedAgreement: nextAgreement,
    activated: true,
    imfPenaltyApplied,
    notice,
    milestone,
  };
}

interface CityLeakTemplate {
  type: CityLeakType;
  headline: string;
  rumorQuote: string;
  silenceCostSummary: string;
  denialRuleSummary: string;
  fxGapImpactPp: number;
  reservesImpactUsdM: number;
  remImpactPp: number;
  credibilityImpactPts: number;
  banksImpactPts: number;
}

export const CITY_LEAK_CATALOG: Record<CityLeakType, CityLeakTemplate> = {
  'fx-devaluation': {
    type: 'fx-devaluation',
    headline: 'Salto discreto del tipo de cambio oficial',
    rumorQuote:
      'Fuentes del Directorio deslizan off the record que el BCRA prepara un salto discreto del dólar oficial esta semana.',
    silenceCostSummary: 'Brecha +6,5 pp · Reservas -USD 240M · Credibilidad -2 pts',
    denialRuleSummary:
      'No acelerar el crawling peg ≥7%, no convalidar devaluación ≥7,5% ni levantar todo el cepo por 2 turnos',
    fxGapImpactPp: 6.5,
    reservesImpactUsdM: -240,
    remImpactPp: 0.4,
    credibilityImpactPts: -2,
    banksImpactPts: 0,
  },
  'surprise-rate-cut': {
    type: 'surprise-rate-cut',
    headline: 'Baja sorpresa de tasas de interés',
    rumorQuote:
      'Rumores en las mesas de dinero anticipan una baja sorpresa de la tasa de política monetaria para licuar pasivos.',
    silenceCostSummary: 'Brecha +5,0 pp · Depósitos/Reservas -USD 180M · REM +0,4 pp',
    denialRuleSummary:
      'No recortar la tasa de política monetaria en 5 pts TNA o más durante los próximos 2 turnos',
    fxGapImpactPp: 5.0,
    reservesImpactUsdM: -180,
    remImpactPp: 0.4,
    credibilityImpactPts: -1,
    banksImpactPts: -2,
  },
  'encajes-corralito': {
    type: 'encajes-corralito',
    headline: 'Endurecimiento de encajes y trabas bancarias',
    rumorQuote:
      'Trascendido en la City: directores del BCRA evaluarían subir fuerte los encajes y endurecer restricciones cambiarias.',
    silenceCostSummary: 'Caída depósitos/Reservas -USD 320M · Bancos -4 pts · Brecha +4,5 pp',
    denialRuleSummary:
      'No subir encajes ≥6 pts porcentuales ni sumar nuevas capas de cepo por 2 turnos',
    fxGapImpactPp: 4.5,
    reservesImpactUsdM: -320,
    remImpactPp: 0.2,
    credibilityImpactPts: -1,
    banksImpactPts: -4,
  },
  'treasury-printing': {
    type: 'treasury-printing',
    headline: 'Adelantos transitorios ocultos al Tesoro',
    rumorQuote:
      'Versiones off the record en el Congreso aseguran que el BCRA cederá a emitir pesos para asistir al Tesoro.',
    silenceCostSummary: 'Brecha +5,5 pp · REM +0,5 pp · Credibilidad -2 pts',
    denialRuleSummary:
      'Mantener rechazada la Asistencia Monetaria al Tesoro durante los próximos 2 turnos',
    fxGapImpactPp: 5.5,
    reservesImpactUsdM: -120,
    remImpactPp: 0.5,
    credibilityImpactPts: -2,
    banksImpactPts: 0,
  },
};

export function createCityLeakEvent(type: CityLeakType, month: number): CityLeakEvent {
  const tpl = CITY_LEAK_CATALOG[type];
  return {
    id: `city-leak-${type}-m${month}`,
    type: tpl.type,
    month,
    headline: tpl.headline,
    rumorQuote: tpl.rumorQuote,
    silenceCostSummary: tpl.silenceCostSummary,
    denialRuleSummary: tpl.denialRuleSummary,
    fxGapImpactPp: tpl.fxGapImpactPp,
    reservesImpactUsdM: tpl.reservesImpactUsdM,
    remImpactPp: tpl.remImpactPp,
    credibilityImpactPts: tpl.credibilityImpactPts,
    banksImpactPts: tpl.banksImpactPts,
    status: 'pending',
  };
}

export function maybeTriggerCityLeak(
  nextMonth: number,
  current: MacroSnapshot,
  options?: {
    isPreview?: boolean;
    forcedCityLeakType?: CityLeakType | null;
    cityLeakRandomFn?: () => number;
    disableRandomCityLeaks?: boolean;
    hadLeakThisTurn?: boolean;
  }
): CityLeakEvent | null {
  if (options?.forcedCityLeakType) {
    return createCityLeakEvent(options.forcedCityLeakType, nextMonth);
  }
  if (options?.isPreview || options?.disableRandomCityLeaks) {
    return null;
  }
  // Never spam leaks back-to-back or on Month 1
  if (nextMonth < 3 || options?.hadLeakThisTurn) {
    return null;
  }
  // Do not trigger if the player hasn't explicitly opted in via cityLeakRandomFn and month % 2 === 1?
  // No: natural 24% chance per eligible turn so players encounter ~6-8 press leaks across a 48-month mandate
  const rng = options?.cityLeakRandomFn ?? Math.random;
  const roll = rng();
  if (roll >= 0.24) {
    return null;
  }

  const candidateTypes: CityLeakType[] = [
    'fx-devaluation',
    'surprise-rate-cut',
    'encajes-corralito',
    'treasury-printing',
  ];
  const pickIdx = Math.min(
    candidateTypes.length - 1,
    Math.floor((roll / 0.24) * candidateTypes.length)
  );
  // Context-aware bias when currency board is active (no treasury printing allowed)
  let chosen = candidateTypes[pickIdx] ?? 'fx-devaluation';
  if (current.currencyBoardActive && chosen === 'treasury-printing') {
    chosen = 'fx-devaluation';
  }
  return createCityLeakEvent(chosen, nextMonth);
}

/**
 * Resolves the player's fast response in El Atril to an active "Filtración en la City" rumor:
 * - 'deny': Calms the rumor immediately (0 shock today) but binds a 2-turn commitment (-15 Credibility if contradicted).
 * - 'silence': Absorbs the temporary rumor shock today without restricting future decisions.
 */
export function resolveCityLeakChoice(
  rawCurrent: MacroSnapshot,
  policy: PolicyDecision,
  choice: CityLeakChoice
): {
  updatedSnapshot: MacroSnapshot;
  notice: string;
  milestone: Milestone | null;
} {
  const current = sanitizeSnapshot(rawCurrent);
  const leak = current.activeCityLeak;
  if (!leak || leak.status !== 'pending') {
    return {
      updatedSnapshot: current,
      notice: 'No hay una filtración pendiente para responder este mes.',
      milestone: null,
    };
  }

  if (choice === 'deny') {
    const newCommitment: CityLeakDenialCommitment = {
      id: `denial-${leak.id}`,
      type: leak.type,
      deniedAtMonth: current.month,
      remainingTurns: CITY_LEAK_DENIAL_WINDOW_TURNS,
      ruleSummary: leak.denialRuleSummary,
      baselineRateTna: policy.policyRateTna,
      baselineEncajesPct: policy.reserveRequirementPct,
      baselineCepoLayersCount: countActiveCepoLayers(policy.cepoLayers),
    };
    const nextCommitments = [
      ...(current.activeDenialCommitments ?? []).filter((c) => c.type !== leak.type),
      newCommitment,
    ];
    const notice = `Desmentida oficial ante la City ("${leak.headline}"): calma el ruido hoy, pero quedás comprometido por 2 turnos (${leak.denialRuleSummary}; -${CITY_LEAK_INCONSISTENCY_PENALTY_PTS} Credibilidad si te contradecís).`;
    const updatedSnapshot = sanitizeSnapshot({
      ...current,
      activeCityLeak: { ...leak, status: 'denied' },
      activeDenialCommitments: nextCommitments,
      lastLeakNotice: notice,
    });
    return {
      updatedSnapshot,
      notice,
      milestone: null,
    };
  }

  // choice === 'silence': absorb immediate temporary market hit without committing future policy
  const nextFxGap = round1(safeClamp(current.fxGap + leak.fxGapImpactPp, 0.5, 280, current.fxGap));
  const nextFinancialFx = roundFx(current.officialFx * (1 + nextFxGap / 100));
  const notice = `Silencio oficial frente a la filtración ("${leak.headline}"): asumiste el golpe del rumor hoy (${leak.silenceCostSummary}) sin comprometer tu margen de acción futuro.`;
  const updatedSnapshot = sanitizeSnapshot({
    ...current,
    fxGap: nextFxGap,
    financialFx: nextFinancialFx,
    netReservesUsdM: Math.round(current.netReservesUsdM + leak.reservesImpactUsdM),
    remInflation3m: round1(current.remInflation3m + leak.remImpactPp),
    credibility: Math.max(0, current.credibility + leak.credibilityImpactPts),
    sectors: {
      ...current.sectors,
      banks: Math.max(0, current.sectors.banks + leak.banksImpactPts),
    },
    activeCityLeak: { ...leak, status: 'silenced' },
    lastLeakNotice: notice,
  });

  return {
    updatedSnapshot,
    notice,
    milestone: null,
  };
}

export function checkDenialCommitmentViolations(
  commitments: CityLeakDenialCommitment[],
  policy: PolicyDecision,
  ctx: {
    officialDevalPct: number;
    prevCepoCount: number;
    nextCepoCount: number;
  }
): {
  violated: CityLeakDenialCommitment[];
  surviving: CityLeakDenialCommitment[];
  penaltyPts: number;
  notice: string | null;
} {
  if (!commitments || commitments.length === 0) {
    return { violated: [], surviving: [], penaltyPts: 0, notice: null };
  }

  const violated: CityLeakDenialCommitment[] = [];
  const surviving: CityLeakDenialCommitment[] = [];

  for (const c of commitments) {
    if (c.remainingTurns <= 0) continue;
    let isBroken = false;
    if (c.type === 'fx-devaluation') {
      isBroken =
        ctx.officialDevalPct >= 7.5 ||
        policy.crawlingPegRatePct >= 7.0 ||
        (ctx.prevCepoCount > 0 && ctx.nextCepoCount === 0);
    } else if (c.type === 'surprise-rate-cut') {
      isBroken = policy.policyRateTna <= c.baselineRateTna - 5;
    } else if (c.type === 'encajes-corralito') {
      isBroken =
        policy.reserveRequirementPct >= c.baselineEncajesPct + 6 ||
        ctx.nextCepoCount > c.baselineCepoLayersCount;
    } else if (c.type === 'treasury-printing') {
      isBroken = Boolean(policy.treasuryAssistance);
    }

    if (isBroken) {
      violated.push(c);
    } else if (c.remainingTurns - 1 > 0) {
      surviving.push({ ...c, remainingTurns: c.remainingTurns - 1 });
    }
  }

  if (violated.length === 0) {
    return { violated: [], surviving, penaltyPts: 0, notice: null };
  }

  const penaltyPts = -CITY_LEAK_INCONSISTENCY_PENALTY_PTS * violated.length;
  const labels = violated.map((v) => CITY_LEAK_CATALOG[v.type].headline).join(', ');
  const notice = `INCONSISTENCIA OFICIAL (${penaltyPts} pts Credibilidad): ejecutaste exactamente lo que habías desmentido en la City (${labels}). Las mesas castigan la brecha y el REM.`;
  return { violated, surviving, penaltyPts, notice };
}

export const MANAGEMENT_STYLE_CATALOG: Record<ManagementStyleId, ManagementStyleBadge> = {
  surgeon: {
    id: 'surgeon',
    label: 'El Cirujano',
    shortLabel: 'El Cirujano',
    tone: 'emerald',
    criteriaSummary: 'Bajó la inflación >3 pp en los últimos 6 turnos con Actividad ≥92 pts.',
    effectSummary: '+10% de efectividad en comunicados oficiales del Directorio.',
  },
  'orthodox-hawk': {
    id: 'orthodox-hawk',
    label: 'Halcón Ortodoxo',
    shortLabel: 'Halcón Ortodoxo',
    tone: 'sky',
    criteriaSummary: 'Mantuvo tasa real mensual positiva durante 5 o más turnos seguidos.',
    effectSummary: 'Comprime más rápido las expectativas de inflación REM (-0,45 pp/mes).',
  },
  'fx-anchor-voluntarist': {
    id: 'fx-anchor-voluntarist',
    label: 'Ancla Cambiaria / Voluntarista',
    shortLabel: 'Ancla Cambiaria',
    tone: 'amber',
    criteriaSummary: 'Mantuvo el ITCRM debajo de 82 pts durante 5 turnos seguidos.',
    effectSummary: 'El mercado descuenta riesgo de corrección cambiaria (+3,5 pp brecha · +0,35 pp REM).',
  },
};

/**
 * Evaluates the player's last 6 mandate turns and assigns a dynamic behavioral style badge
 * displayed next to the BCRA President:
 * - "El Cirujano": inflation dropped > 3 pp without Activity falling below 92 pts.
 * - "Ancla Cambiaria / Voluntarista": ITCRM stayed < 82 pts for 5+ consecutive turns.
 * - "Halcón Ortodoxo": positive real monthly rate for 5+ consecutive turns.
 */
export function evaluateManagementStyle(history: MacroSnapshot[]): ManagementStyleBadge | null {
  const mandateSnaps = (history ?? []).filter((s) => s.month >= 1);
  if (mandateSnaps.length < 3) return null;

  const recent6 = mandateSnaps.slice(-6);
  const comparisonWindow = mandateSnaps.slice(-7);
  const startSnap = comparisonWindow[0];
  const latestSnap = comparisonWindow[comparisonWindow.length - 1];

  const inflationDropPp = round2(startSnap.monthlyInflation - latestSnap.monthlyInflation);
  const activityHeldAbove92 = recent6.every((s) => s.activityIndex >= 92);
  if (inflationDropPp > 3.0 && activityHeldAbove92) {
    return MANAGEMENT_STYLE_CATALOG.surgeon;
  }

  let lowItcrmStreak = 0;
  for (let i = recent6.length - 1; i >= 0; i -= 1) {
    if (recent6[i].itcrm < 82) {
      lowItcrmStreak += 1;
    } else {
      break;
    }
  }
  if (lowItcrmStreak >= 5) {
    return MANAGEMENT_STYLE_CATALOG['fx-anchor-voluntarist'];
  }

  let positiveRealRateStreak = 0;
  for (let i = recent6.length - 1; i >= 0; i -= 1) {
    const snap = recent6[i];
    const tem = Number.isFinite(snap.policyRateTem) ? snap.policyRateTem : tnaToTem(snap.policyRateTna);
    if (tem >= snap.monthlyInflation) {
      positiveRealRateStreak += 1;
    } else {
      break;
    }
  }
  if (positiveRealRateStreak >= 5) {
    return MANAGEMENT_STYLE_CATALOG['orthodox-hawk'];
  }

  return null;
}




