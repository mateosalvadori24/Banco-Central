import type {
  CashCrisisChoice,
  CutCashFlowState,
  CutMaturityMonthEntry,
  DelayedPolicyEffect,
  EconomyMinisterPolicy,
  FloatingDebtExplosionTranche,
  IndecInterventionStatus,
  MacroSnapshot,
  PendingCashCrisisEvent,
  PolicyDecision,
  StatisticalFogState,
  TemporalCashState,
} from '../simulation/types';

function clamp(v: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(v)) return fallback;
  return Math.max(min, Math.min(max, v));
}

function round1(v: number): number {
  return Math.round(v * 10) / 10;
}

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

const MONTH_ABBR_ES = [
  'Ene',
  'Feb',
  'Mar',
  'Abr',
  'May',
  'Jun',
  'Jul',
  'Ago',
  'Sep',
  'Oct',
  'Nov',
  'Dic',
] as const;

export const STATISTICAL_FOG_MARGIN_PCT = 0.7;
export const INDEC_LEAK_COUNTRY_RISK_BPS = 250;
export const INDEC_LEAK_CREDIBILITY_PENALTY = 22;
export const INDEC_LEAK_IMF_FREEZE_TURNS = 6;
export const FLOATING_DEBT_EXPLOSION_DELAY_TURNS = 3;

export function getCalendarMonthNumber(simMonth: number): number {
  return ((Math.max(1, Math.round(simMonth)) - 1) % 12) + 1;
}

export function formatSimMonthDateLabel(simMonth: number, baseYear = 2027): string {
  const m = Math.max(1, Math.round(simMonth));
  const calMonth = getCalendarMonthNumber(m);
  const yearOffset = Math.floor((m - 1) / 12);
  return `${MONTH_ABBR_ES[calMonth - 1]} ${baseYear + yearOffset}`;
}

export function isUsdBondPeakMonth(simMonth: number): boolean {
  const cal = getCalendarMonthNumber(simMonth);
  return cal === 1 || cal === 7;
}

/** Deterministic bounded noise in [-1, +1] so high-frequency estimates never jitter on re-render */
function deterministicFogUnitNoise(seedA: number, seedB: number): number {
  const raw = Math.sin(seedA * 12.9898 + seedB * 78.233) * 43758.5453;
  const frac = raw - Math.floor(raw);
  return frac * 2 - 1;
}

export function buildCutMaturityCalendar6m(
  startMonth: number,
  officialFx: number,
  baseMonthlyPesoMaturityTrn = 2.4
): CutMaturityMonthEntry[] {
  const safeFx = clamp(officialFx, 100, 100000, 1000);
  const safeBasePeso = clamp(baseMonthlyPesoMaturityTrn, 0.8, 12.0, 2.4);
  const entries: CutMaturityMonthEntry[] = [];

  for (let offset = 0; offset < 6; offset += 1) {
    const m = Math.max(1, Math.round(startMonth)) + offset;
    const cal = getCalendarMonthNumber(m);
    const isPeak = cal === 1 || cal === 7;
    const isQuarterEnd = cal === 3 || cal === 6 || cal === 9 || cal === 12;

    // Biweekly peso Treasury auctions (1ra & 2da Quincena LECAP/BONCER)
    const seasonalPesoMult = isQuarterEnd ? 1.18 : isPeak ? 1.08 : 0.96;
    const firstFortnight = round2(safeBasePeso * 0.48 * seasonalPesoMult);
    const secondFortnight = round2(safeBasePeso * 0.52 * seasonalPesoMult);
    const totalPeso = round2(firstFortnight + secondFortnight);

    // Real Argentine Bonares/Globales USD maturity peaks in January & July
    const usdBondMaturityUsdM =
      cal === 1 ? 2150 : cal === 7 ? 2450 : cal === 4 || cal === 10 ? 320 : 160;
    const usdInTrn = round2((usdBondMaturityUsdM * safeFx) / 1_000_000);
    const totalCashNeedTrn = round2(totalPeso + usdInTrn);

    const label =
      cal === 1
        ? 'Pico Bonares/Globales Ene (USD) + 2 licit. ARS'
        : cal === 7
          ? 'Pico Bonares/Globales Jul (USD) + 2 licit. ARS'
          : isQuarterEnd
            ? 'Cierre trimestral LECAP/CER (1ra y 2da Quinc.)'
            : 'Licitaciones quincenales ARS + cupones menores';

    entries.push({
      month: m,
      calendarMonth: cal,
      dateLabel: formatSimMonthDateLabel(m),
      pesoFirstFortnightTrn: firstFortnight,
      pesoSecondFortnightTrn: secondFortnight,
      totalPesoMaturityTrn: totalPeso,
      usdBondMaturityUsdM,
      isUsdPeakMonth: isPeak,
      totalCashNeedTrn,
      label,
    });
  }

  return entries;
}

export function createInitialTemporalCashState(
  snapshot: Partial<MacroSnapshot> = {}
): TemporalCashState {
  const month = Math.max(1, Math.round(snapshot.month ?? 1));
  const officialFx = clamp(snapshot.officialFx ?? 1000, 100, 100000, 1000);
  const monthlyInflation = clamp(snapshot.monthlyInflation ?? 4.2, 0.2, 50, 4.2);
  const emaeMensual = clamp(snapshot.emaeMensual ?? 0.2, -8, 8, 0.2);
  const activityIndex = clamp(snapshot.activityIndex ?? 96, 50, 140, 96);

  // Seed 2 realistic inherited pipeline lags so "Efectos en Curso / Maduración" is informative on Day 1
  const initialQueue: DelayedPolicyEffect[] = [
    {
      id: `init-fx-passthrough-m${month}`,
      category: 'fx-deval',
      label: 'Inercia de Crawling Peg heredado',
      channelLabel: 'Pass-through IPC',
      createdMonth: Math.max(0, month - 1),
      targetMonth: month + 1,
      turnsRemaining: 1,
      inflationDeltaPp: 0.18,
      activityDeltaPts: 0,
      reservesDeltaUsdM: 0,
      potentialGdpDeltaPts: 0,
      investmentDeltaPts: 0,
    },
    {
      id: `init-rate-core-m${month}`,
      category: 'policy-rate',
      label: 'Tasa real previa (transmisión diferida)',
      channelLabel: 'IPC Núcleo T+2',
      createdMonth: Math.max(0, month - 1),
      targetMonth: month + 2,
      turnsRemaining: 2,
      inflationDeltaPp: -0.15,
      activityDeltaPts: 0,
      reservesDeltaUsdM: 0,
      potentialGdpDeltaPts: 0,
      investmentDeltaPts: 0,
    },
  ];

  // High-frequency statistical fog (±0.7%)
  const ipcNoise = round2(
    deterministicFogUnitNoise(month + 3, monthlyInflation * 10) * STATISTICAL_FOG_MARGIN_PCT
  );
  const emaeNoise = round2(
    deterministicFogUnitNoise(month + 11, activityIndex) * STATISTICAL_FOG_MARGIN_PCT
  );
  const estIpc = round1(Math.max(0.2, monthlyInflation + ipcNoise));
  const estEmae = round1(emaeMensual + emaeNoise);

  const statisticalFog: StatisticalFogState = {
    uncertaintyMarginPct: STATISTICAL_FOG_MARGIN_PCT,
    estimatedIpcHighFreq: estIpc,
    estimatedIpcMin: round1(Math.max(0.1, estIpc - STATISTICAL_FOG_MARGIN_PCT)),
    estimatedIpcMax: round1(estIpc + STATISTICAL_FOG_MARGIN_PCT),
    estimatedEmaeHighFreq: estEmae,
    estimatedEmaeMin: round1(estEmae - STATISTICAL_FOG_MARGIN_PCT),
    estimatedEmaeMax: round1(estEmae + STATISTICAL_FOG_MARGIN_PCT),
    dailyArcaRevenueYoyPct: round1((activityIndex - 95) * 0.65 + emaeMensual * 1.4),
    electricityDemandYoyPct: round1((activityIndex - 96) * 0.45 + 0.8),
    lastConfirmedMonth: Math.max(0, month - 1),
    officialConfirmedIpc: round1(monthlyInflation),
    officialConfirmedEmae: round1(emaeMensual),
    lastIpcSurprisePp: 0,
    lastEmaeSurprisePp: 0,
    indecInterventionStatus: 'clean',
    indecMaskTurnsRemaining: 0,
    reportedIpcMonthly: round1(monthlyInflation),
    indecCosmeticDiscountPp: 0,
    imfReviewsFrozenTurns: 0,
    indecAlert: false,
    lastIndecNotice: null,
  };

  // Liquid peso cash in CUT (B ARS) + USD Treasury cash
  const initialCajaCut = round2(
    clamp(
      snapshot.cajaCUT ??
        Math.max(1.85, (snapshot.treasuryAccountBalanceTrn ?? 1.9) + 0.35),
      0,
      25,
      2.1
    )
  );
  const initialCutUsdM = Math.round(
    clamp(snapshot.treasuryFxBufferUsdM ?? 1450, 0, 30000, 1450)
  );
  const cal6m = buildCutMaturityCalendar6m(month, officialFx, 2.35);

  const cutCashFlow: CutCashFlowState = {
    cajaCUT: initialCajaCut,
    cajaCutUsdM: initialCutUsdM,
    maturityCalendar6m: cal6m,
    currentMonthNetCashOutflowTrn: round2(cal6m[0]?.totalPesoMaturityTrn * 0.22 || 0.52),
    deudaFlotanteTrn: 0,
    floatingDebtQueue: [],
    provincesFrozenCount: 0,
    reprofiledCount: 0,
    lastCashCrisisNotice: null,
    cashAlert: initialCajaCut < 0.7,
  };

  return {
    delayedEffectsQueue: initialQueue,
    maturedEffectsLastTurn: [],
    statisticalFog,
    cutCashFlow,
    activeAlertsSummary: [],
  };
}

function normalizeDelayedEffect(raw: Partial<DelayedPolicyEffect>): DelayedPolicyEffect | null {
  if (!raw || !raw.id) return null;
  const cat =
    raw.category === 'policy-rate' ||
    raw.category === 'fx-deval' ||
    raw.category === 'structural-reform'
      ? raw.category
      : 'policy-rate';
  return {
    id: String(raw.id),
    category: cat,
    label: String(raw.label ?? 'Efecto diferido'),
    channelLabel: String(raw.channelLabel ?? 'Transmisión macro'),
    createdMonth: Math.max(0, Math.round(raw.createdMonth ?? 1)),
    targetMonth: Math.max(1, Math.round(raw.targetMonth ?? 2)),
    turnsRemaining: Math.max(0, Math.round(raw.turnsRemaining ?? 1)),
    inflationDeltaPp: round2(clamp(raw.inflationDeltaPp ?? 0, -2.5, 2.5, 0)),
    activityDeltaPts: round2(clamp(raw.activityDeltaPts ?? 0, -3.5, 3.5, 0)),
    reservesDeltaUsdM: Math.round(clamp(raw.reservesDeltaUsdM ?? 0, -1200, 1500, 0)),
    potentialGdpDeltaPts: round2(clamp(raw.potentialGdpDeltaPts ?? 0, -1.0, 2.0, 0)),
    investmentDeltaPts: round2(clamp(raw.investmentDeltaPts ?? 0, -2.0, 3.0, 0)),
  };
}

export function normalizeTemporalCashState(
  raw: Partial<TemporalCashState> | undefined,
  snapshot: Partial<MacroSnapshot> = {}
): TemporalCashState {
  const base = createInitialTemporalCashState(snapshot);
  if (!raw) return base;

  const queue = Array.isArray(raw.delayedEffectsQueue)
    ? raw.delayedEffectsQueue
        .map(normalizeDelayedEffect)
        .filter((e): e is DelayedPolicyEffect => Boolean(e))
        .slice(0, 24)
    : base.delayedEffectsQueue;

  const matured = Array.isArray(raw.maturedEffectsLastTurn)
    ? raw.maturedEffectsLastTurn
        .map(normalizeDelayedEffect)
        .filter((e): e is DelayedPolicyEffect => Boolean(e))
        .slice(0, 12)
    : [];

  const rawFog = raw.statisticalFog;
  const indecStatus: IndecInterventionStatus =
    rawFog?.indecInterventionStatus === 'active' || rawFog?.indecInterventionStatus === 'exposed'
      ? rawFog.indecInterventionStatus
      : 'clean';

  const statisticalFog: StatisticalFogState = rawFog
    ? {
        uncertaintyMarginPct: STATISTICAL_FOG_MARGIN_PCT,
        estimatedIpcHighFreq: round1(
          clamp(rawFog.estimatedIpcHighFreq ?? base.statisticalFog.estimatedIpcHighFreq, 0.1, 60, base.statisticalFog.estimatedIpcHighFreq)
        ),
        estimatedIpcMin: round1(
          clamp(rawFog.estimatedIpcMin ?? base.statisticalFog.estimatedIpcMin, 0.1, 60, base.statisticalFog.estimatedIpcMin)
        ),
        estimatedIpcMax: round1(
          clamp(rawFog.estimatedIpcMax ?? base.statisticalFog.estimatedIpcMax, 0.2, 65, base.statisticalFog.estimatedIpcMax)
        ),
        estimatedEmaeHighFreq: round1(
          clamp(rawFog.estimatedEmaeHighFreq ?? base.statisticalFog.estimatedEmaeHighFreq, -10, 10, base.statisticalFog.estimatedEmaeHighFreq)
        ),
        estimatedEmaeMin: round1(
          clamp(rawFog.estimatedEmaeMin ?? base.statisticalFog.estimatedEmaeMin, -12, 10, base.statisticalFog.estimatedEmaeMin)
        ),
        estimatedEmaeMax: round1(
          clamp(rawFog.estimatedEmaeMax ?? base.statisticalFog.estimatedEmaeMax, -10, 12, base.statisticalFog.estimatedEmaeMax)
        ),
        dailyArcaRevenueYoyPct: round1(
          clamp(rawFog.dailyArcaRevenueYoyPct ?? base.statisticalFog.dailyArcaRevenueYoyPct, -35, 35, base.statisticalFog.dailyArcaRevenueYoyPct)
        ),
        electricityDemandYoyPct: round1(
          clamp(rawFog.electricityDemandYoyPct ?? base.statisticalFog.electricityDemandYoyPct, -25, 25, base.statisticalFog.electricityDemandYoyPct)
        ),
        lastConfirmedMonth: Math.max(0, Math.round(rawFog.lastConfirmedMonth ?? base.statisticalFog.lastConfirmedMonth)),
        officialConfirmedIpc: round1(
          clamp(rawFog.officialConfirmedIpc ?? base.statisticalFog.officialConfirmedIpc, 0.1, 60, base.statisticalFog.officialConfirmedIpc)
        ),
        officialConfirmedEmae: round1(
          clamp(rawFog.officialConfirmedEmae ?? base.statisticalFog.officialConfirmedEmae, -10, 10, base.statisticalFog.officialConfirmedEmae)
        ),
        lastIpcSurprisePp: round2(clamp(rawFog.lastIpcSurprisePp ?? 0, -5, 5, 0)),
        lastEmaeSurprisePp: round2(clamp(rawFog.lastEmaeSurprisePp ?? 0, -5, 5, 0)),
        indecInterventionStatus: indecStatus,
        indecMaskTurnsRemaining: Math.max(0, Math.min(3, Math.round(rawFog.indecMaskTurnsRemaining ?? 0))),
        reportedIpcMonthly: round1(
          clamp(rawFog.reportedIpcMonthly ?? base.statisticalFog.reportedIpcMonthly, 0.1, 60, base.statisticalFog.reportedIpcMonthly)
        ),
        indecCosmeticDiscountPp: round2(clamp(rawFog.indecCosmeticDiscountPp ?? 0, 0, 5, 0)),
        imfReviewsFrozenTurns: Math.max(0, Math.min(12, Math.round(rawFog.imfReviewsFrozenTurns ?? 0))),
        indecAlert: Boolean(rawFog.indecAlert),
        lastIndecNotice: rawFog.lastIndecNotice ?? null,
      }
    : base.statisticalFog;

  const rawCut = raw.cutCashFlow;
  const floatingQueue: FloatingDebtExplosionTranche[] = Array.isArray(rawCut?.floatingDebtQueue)
    ? rawCut.floatingDebtQueue
        .filter((f): f is FloatingDebtExplosionTranche => Boolean(f && f.id))
        .map((f) => ({
          id: String(f.id),
          createdMonth: Math.max(1, Math.round(f.createdMonth ?? 1)),
          explosionMonth: Math.max(2, Math.round(f.explosionMonth ?? 4)),
          turnsRemaining: Math.max(0, Math.round(f.turnsRemaining ?? 1)),
          amountTrn: round2(clamp(f.amountTrn ?? 0.5, 0.05, 15, 0.5)),
          sourceLabel: String(f.sourceLabel ?? 'Contratistas / CAMMESA'),
        }))
        .slice(0, 10)
    : [];

  const cajaCUT = round2(
    clamp(
      rawCut?.cajaCUT ?? snapshot.cajaCUT ?? base.cutCashFlow.cajaCUT,
      0,
      30,
      base.cutCashFlow.cajaCUT
    )
  );
  const cutCashFlow: CutCashFlowState = {
    cajaCUT,
    cajaCutUsdM: Math.round(
      clamp(rawCut?.cajaCutUsdM ?? base.cutCashFlow.cajaCutUsdM, 0, 40000, base.cutCashFlow.cajaCutUsdM)
    ),
    maturityCalendar6m:
      Array.isArray(rawCut?.maturityCalendar6m) && rawCut.maturityCalendar6m.length >= 6
        ? rawCut.maturityCalendar6m.slice(0, 6)
        : buildCutMaturityCalendar6m(snapshot.month ?? 1, snapshot.officialFx ?? 1000, 2.35),
    currentMonthNetCashOutflowTrn: round2(
      clamp(rawCut?.currentMonthNetCashOutflowTrn ?? base.cutCashFlow.currentMonthNetCashOutflowTrn, 0, 15, 0.5)
    ),
    deudaFlotanteTrn: round2(
      floatingQueue.reduce((acc, item) => acc + item.amountTrn, 0)
    ),
    floatingDebtQueue: floatingQueue,
    provincesFrozenCount: Math.max(0, Math.round(rawCut?.provincesFrozenCount ?? 0)),
    reprofiledCount: Math.max(0, Math.round(rawCut?.reprofiledCount ?? 0)),
    lastCashCrisisNotice: rawCut?.lastCashCrisisNotice ?? null,
    cashAlert: Boolean(rawCut?.cashAlert ?? (cajaCUT < 0.7 || floatingQueue.length > 0)),
  };

  return {
    delayedEffectsQueue: queue,
    maturedEffectsLastTurn: matured,
    statisticalFog,
    cutCashFlow,
    activeAlertsSummary: Array.isArray(raw.activeAlertsSummary)
      ? raw.activeAlertsSummary.slice(0, 6)
      : [],
  };
}

/** Helper to enqueue a long-term structural / RIGI / public works return (Turns +6 to +10) */
export function enqueueStructuralDelayedEffects(
  snapshot: MacroSnapshot,
  params: {
    idPrefix: string;
    label: string;
    investmentBonusPts?: number;
    potentialGdpBonusPts?: number;
    activityBonusPts?: number;
    reservesBonusUsdM?: number;
  }
): MacroSnapshot {
  const tc = normalizeTemporalCashState(snapshot.temporalCash, snapshot);
  const m = Math.max(1, snapshot.month);
  const inv = params.investmentBonusPts ?? 0.45;
  const pot = params.potentialGdpBonusPts ?? 0.35;
  const act = params.activityBonusPts ?? 0.3;
  const res = params.reservesBonusUsdM ?? 110;

  const newItems: DelayedPolicyEffect[] = [
    {
      id: `${params.idPrefix}-t6-m${m}`,
      category: 'structural-reform',
      label: `${params.label} (Tramo 1)`,
      channelLabel: 'Inversión / PBI Pot. T+6',
      createdMonth: m,
      targetMonth: m + 6,
      turnsRemaining: 6,
      inflationDeltaPp: -0.08,
      activityDeltaPts: round2(act * 0.5),
      reservesDeltaUsdM: Math.round(res * 0.45),
      potentialGdpDeltaPts: round2(pot * 0.45),
      investmentDeltaPts: round2(inv * 0.5),
    },
    {
      id: `${params.idPrefix}-t9-m${m}`,
      category: 'structural-reform',
      label: `${params.label} (Maduración plena)`,
      channelLabel: 'Empleo / PBI Pot. T+9',
      createdMonth: m,
      targetMonth: m + 9,
      turnsRemaining: 9,
      inflationDeltaPp: -0.1,
      activityDeltaPts: round2(act * 0.65),
      reservesDeltaUsdM: Math.round(res * 0.65),
      potentialGdpDeltaPts: round2(pot * 0.65),
      investmentDeltaPts: round2(inv * 0.6),
    },
  ];

  const mergedQueue = [...tc.delayedEffectsQueue, ...newItems].slice(-24);
  return {
    ...snapshot,
    temporalCash: {
      ...tc,
      delayedEffectsQueue: mergedQueue,
    },
    delayedEffectsQueue: mergedQueue,
  };
}

export interface TemporalCashTurnInput {
  prev: TemporalCashState;
  prevSnapshot: MacroSnapshot;
  nextMonth: number;
  nextOfficialFx: number;
  nextMonthlyInflation: number;
  nextActivityIndex: number;
  nextEmaeMensual: number;
  nextTreasuryDeficitTrn: number;
  nextRolloverRatePct: number;
  policy: PolicyDecision;
  ministerPolicy?: EconomyMinisterPolicy;
  isPreview?: boolean;
}

export interface TemporalCashTurnResult {
  nextState: TemporalCashState;
  pendingCashCrisis: PendingCashCrisisEvent | null;
  inflationDeltaPp: number;
  activityDeltaPts: number;
  reservesDeltaUsdM: number;
  potentialGdpDeltaPts: number;
  countryRiskDeltaBps: number;
  credibilityDeltaPts: number;
  socialUnrestDeltaPts: number;
  inflationBreakdownNotes: Array<{ label: string; value: number }>;
  reservesBreakdownNotes: Array<{ label: string; value: number }>;
  activityBreakdownNotes: Array<{ label: string; value: number }>;
}

export function evaluateTemporalCashTurn(
  input: TemporalCashTurnInput
): TemporalCashTurnResult {
  const { prev, prevSnapshot } = input;
  const m = Math.max(1, input.nextMonth);

  let inflationDeltaPp = 0;
  let activityDeltaPts = 0;
  let reservesDeltaUsdM = 0;
  let potentialGdpDeltaPts = 0;
  let countryRiskDeltaBps = 0;
  let credibilityDeltaPts = 0;
  let socialUnrestDeltaPts = 0;

  const inflationBreakdownNotes: Array<{ label: string; value: number }> = [];
  const reservesBreakdownNotes: Array<{ label: string; value: number }> = [];
  const activityBreakdownNotes: Array<{ label: string; value: number }> = [];
  const activeAlertsSummary: string[] = [];

  // ==========================================================================
  // 1. COLA DE REZAGOS REALES ("INERCIA DE GESTIÓN")
  // ==========================================================================
  const maturedEffects: DelayedPolicyEffect[] = [];
  const remainingQueue: DelayedPolicyEffect[] = [];

  for (const eff of prev.delayedEffectsQueue) {
    const nextTurns = eff.turnsRemaining - 1;
    if (nextTurns <= 0) {
      maturedEffects.push({ ...eff, turnsRemaining: 0 });
    } else {
      remainingQueue.push({ ...eff, turnsRemaining: nextTurns });
    }
  }

  const isHardPegAnchor =
    prevSnapshot.irreversibleRegime === 'full-dollarization' ||
    prevSnapshot.irreversibleRegime === 'strict-currency-board';

  // Apply matured effects from past turns
  let lagInfTotal = 0;
  let lagActTotal = 0;
  let lagResTotal = 0;
  let lagPotTotal = 0;
  for (const mat of maturedEffects) {
    if (!(isHardPegAnchor && mat.category === 'fx-deval')) {
      lagInfTotal += mat.inflationDeltaPp;
    }
    lagActTotal += mat.activityDeltaPts;
    lagResTotal += mat.reservesDeltaUsdM;
    lagPotTotal += mat.potentialGdpDeltaPts;
  }

  lagInfTotal = round2(clamp(lagInfTotal, -1.2, 1.4, 0));
  lagActTotal = round2(clamp(lagActTotal, -1.8, 1.8, 0));
  lagResTotal = Math.round(clamp(lagResTotal, -600, 700, 0));
  lagPotTotal = round2(clamp(lagPotTotal, -0.5, 1.2, 0));

  if (Math.abs(lagInfTotal) >= 0.05) {
    inflationDeltaPp += lagInfTotal;
    inflationBreakdownNotes.push({
      label: `Rezagos acumulados (${maturedEffects.length} medida${maturedEffects.length === 1 ? '' : 's'})`,
      value: lagInfTotal,
    });
  }
  if (Math.abs(lagActTotal) >= 0.05) {
    activityDeltaPts += lagActTotal;
    activityBreakdownNotes.push({
      label: `Inercia de gestión / rezagos (${maturedEffects.length})`,
      value: lagActTotal,
    });
  }
  if (Math.abs(lagResTotal) >= 20) {
    reservesDeltaUsdM += lagResTotal;
    reservesBreakdownNotes.push({
      label: `Rezagos balanza comercial / inversión`,
      value: lagResTotal,
    });
  }
  potentialGdpDeltaPts += lagPotTotal;

  // Enqueue NEW delayed effects from current turn policy shifts:
  // (A) Interest Rate: T+1 credit/activity, T+2 & T+3 core CPI
  const rateChangeTna = input.policy.policyRateTna - prevSnapshot.policyRateTna;
  if (Math.abs(rateChangeTna) >= 3) {
    const dir = Math.sign(rateChangeTna); // +1 hike, -1 cut
    const mag = Math.min(25, Math.abs(rateChangeTna));
    const actImpact = round2(-dir * clamp(mag * 0.025, 0.1, 0.55, 0.2));
    const coreInfImpact = round2(-dir * clamp(mag * 0.018, 0.08, 0.42, 0.16));
    const verb = dir > 0 ? `Suba tasa +${Math.round(mag)}pp` : `Baja tasa -${Math.round(mag)}pp`;

    remainingQueue.push(
      {
        id: `rate-act-m${m}`,
        category: 'policy-rate',
        label: `${verb} (crédito y consumo)`,
        channelLabel: 'Actividad T+1',
        createdMonth: m,
        targetMonth: m + 1,
        turnsRemaining: 1,
        inflationDeltaPp: 0,
        activityDeltaPts: actImpact,
        reservesDeltaUsdM: 0,
        potentialGdpDeltaPts: 0,
        investmentDeltaPts: round2(actImpact * 0.5),
      },
      {
        id: `rate-cpi2-m${m}`,
        category: 'policy-rate',
        label: `${verb} (enfriamiento IPC núcleo)`,
        channelLabel: 'IPC Núcleo T+2',
        createdMonth: m,
        targetMonth: m + 2,
        turnsRemaining: 2,
        inflationDeltaPp: coreInfImpact,
        activityDeltaPts: 0,
        reservesDeltaUsdM: 0,
        potentialGdpDeltaPts: 0,
        investmentDeltaPts: 0,
      },
      {
        id: `rate-cpi3-m${m}`,
        category: 'policy-rate',
        label: `${verb} (anclaje pleno IPC)`,
        channelLabel: 'IPC Núcleo T+3',
        createdMonth: m,
        targetMonth: m + 3,
        turnsRemaining: 3,
        inflationDeltaPp: round2(coreInfImpact * 0.75),
        activityDeltaPts: 0,
        reservesDeltaUsdM: 0,
        potentialGdpDeltaPts: 0,
        investmentDeltaPts: 0,
      }
    );
  }

  // (B) Devaluation / Crawling Peg: T+1 & T+2 pass-through to prices; T+3 & T+4 trade balance gain
  const actualFxMovePct =
    prevSnapshot.officialFx > 0
      ? ((input.nextOfficialFx - prevSnapshot.officialFx) / prevSnapshot.officialFx) * 100
      : input.policy.crawlingPegRatePct;
  const devalPct = Math.max(input.policy.crawlingPegRatePct, actualFxMovePct);
  if (devalPct >= 2.6) {
    const excessDeval = Math.min(35, devalPct - 1.5);
    const pt1 = round2(clamp(excessDeval * 0.045, 0.1, 0.75, 0.2));
    const pt2 = round2(clamp(excessDeval * 0.028, 0.06, 0.45, 0.12));
    const trade3 = Math.round(clamp(excessDeval * 16, 45, 320, 90));
    const trade4 = Math.round(clamp(excessDeval * 12, 35, 240, 70));
    const devalLabel =
      devalPct >= 8 ? `Salto FX +${devalPct.toFixed(1)}%` : `Crawling ${devalPct.toFixed(1)}%`;

    remainingQueue.push(
      {
        id: `fx-pt1-m${m}`,
        category: 'fx-deval',
        label: `${devalLabel} (traslado mayorista)`,
        channelLabel: 'Pass-through T+1',
        createdMonth: m,
        targetMonth: m + 1,
        turnsRemaining: 1,
        inflationDeltaPp: pt1,
        activityDeltaPts: 0,
        reservesDeltaUsdM: 0,
        potentialGdpDeltaPts: 0,
        investmentDeltaPts: 0,
      },
      {
        id: `fx-pt2-m${m}`,
        category: 'fx-deval',
        label: `${devalLabel} (cola de remarcación)`,
        channelLabel: 'Pass-through T+2',
        createdMonth: m,
        targetMonth: m + 2,
        turnsRemaining: 2,
        inflationDeltaPp: pt2,
        activityDeltaPts: 0,
        reservesDeltaUsdM: 0,
        potentialGdpDeltaPts: 0,
        investmentDeltaPts: 0,
      },
      {
        id: `fx-trade3-m${m}`,
        category: 'fx-deval',
        label: `${devalLabel} (competitividad exportadora)`,
        channelLabel: 'Balanza Com. T+3',
        createdMonth: m,
        targetMonth: m + 3,
        turnsRemaining: 3,
        inflationDeltaPp: 0,
        activityDeltaPts: 0.12,
        reservesDeltaUsdM: trade3,
        potentialGdpDeltaPts: 0,
        investmentDeltaPts: 0,
      },
      {
        id: `fx-trade4-m${m}`,
        category: 'fx-deval',
        label: `${devalLabel} (superávit comercial pleno)`,
        channelLabel: 'Balanza Com. T+4',
        createdMonth: m,
        targetMonth: m + 4,
        turnsRemaining: 4,
        inflationDeltaPp: 0,
        activityDeltaPts: 0.1,
        reservesDeltaUsdM: trade4,
        potentialGdpDeltaPts: 0,
        investmentDeltaPts: 0,
      }
    );
  }

  // (C) Public Works Expansion (T+7..T+9 maturation if Minister expands infrastructure)
  const pubWorksPct = input.ministerPolicy?.publicWorksPct ?? 100;
  const alreadyHasPubWorks = remainingQueue.some(
    (e) => e.category === 'structural-reform' && e.createdMonth >= m - 2 && e.id.startsWith('pubworks-')
  );
  if (pubWorksPct >= 115 && !alreadyHasPubWorks) {
    remainingQueue.push({
      id: `pubworks-t7-m${m}`,
      category: 'structural-reform',
      label: `Obra Pública estratégica (${pubWorksPct}%)`,
      channelLabel: 'PBI Potencial T+7',
      createdMonth: m,
      targetMonth: m + 7,
      turnsRemaining: 7,
      inflationDeltaPp: -0.05,
      activityDeltaPts: 0.35,
      reservesDeltaUsdM: 60,
      potentialGdpDeltaPts: 0.32,
      investmentDeltaPts: 0.45,
    });
  }

  // Keep queue tidy and sorted by turnsRemaining
  const nextQueue = remainingQueue
    .sort((a, b) => a.turnsRemaining - b.turnsRemaining)
    .slice(0, 20);

  // ==========================================================================
  // 2. NIEBLA DE GUERRA ESTADÍSTICA (ALTA FRECUENCIA vs. DATO OFICIAL INDEC)
  // ==========================================================================
  const prevFog = prev.statisticalFog;
  let nextIndecStatus = prevFog.indecInterventionStatus;
  let nextMaskRemaining = prevFog.indecMaskTurnsRemaining;
  let nextImfFrozenTurns = Math.max(0, prevFog.imfReviewsFrozenTurns - 1);
  let nextIndecNotice = prevFog.lastIndecNotice;
  let cosmeticDiscount = 0;

  if (prevFog.indecInterventionStatus === 'active') {
    if (prevFog.indecMaskTurnsRemaining > 0) {
      // Still within the 2-turn cosmetic masking window
      nextMaskRemaining = prevFog.indecMaskTurnsRemaining - 1;
      cosmeticDiscount = prevFog.indecCosmeticDiscountPp || 2.1;
      socialUnrestDeltaPts -= 2; // temporary cosmetic relief on poverty/CPI headlines
      nextIndecNotice = `Intervención INDEC activa: maquillaje cosmético (-${cosmeticDiscount.toFixed(1)} pp IPC). Queda ${nextMaskRemaining} turno antes de filtración de mercado.`;
    } else {
      // 3rd turn: Market leak scandal!
      nextIndecStatus = 'exposed';
      nextMaskRemaining = 0;
      cosmeticDiscount = 0;
      nextImfFrozenTurns = INDEC_LEAK_IMF_FREEZE_TURNS;
      countryRiskDeltaBps += INDEC_LEAK_COUNTRY_RISK_BPS;
      credibilityDeltaPts -= INDEC_LEAK_CREDIBILITY_PENALTY;
      socialUnrestDeltaPts += 8;
      nextIndecNotice = `ESCÁNDALO INDEC: se filtró al mercado la manipulación metodológica. Riesgo País +${INDEC_LEAK_COUNTRY_RISK_BPS} pb, Credibilidad -${INDEC_LEAK_CREDIBILITY_PENALTY} pts y revisiones del FMI congeladas por ${INDEC_LEAK_IMF_FREEZE_TURNS} meses.`;
    }
  }

  // Confirm previous month's official INDEC data at start of this new month
  const confirmedIpc = round1(prevSnapshot.monthlyInflation);
  const confirmedEmae = round1(prevSnapshot.emaeMensual ?? 0);
  const lastIpcSurprisePp = round2(confirmedIpc - prevFog.estimatedIpcHighFreq);
  const lastEmaeSurprisePp = round2(confirmedEmae - prevFog.estimatedEmaeHighFreq);

  // Generate NEW in-progress high-frequency estimates (±0.7%) for the new current month
  const realNextIpc = round1(
    clamp(input.nextMonthlyInflation + inflationDeltaPp, 0.2, 50, input.nextMonthlyInflation)
  );
  const realNextEmae = round1(
    clamp(input.nextEmaeMensual + activityDeltaPts * 0.25, -8, 8, input.nextEmaeMensual)
  );
  const reportedIpc =
    nextIndecStatus === 'active'
      ? round1(Math.max(0.4, realNextIpc - cosmeticDiscount))
      : realNextIpc;

  const ipcNoise = round2(
    deterministicFogUnitNoise(m * 7 + 5, realNextIpc * 13) * STATISTICAL_FOG_MARGIN_PCT
  );
  const emaeNoise = round2(
    deterministicFogUnitNoise(m * 11 + 17, input.nextActivityIndex) * STATISTICAL_FOG_MARGIN_PCT
  );
  const nextEstIpc = round1(Math.max(0.2, reportedIpc + ipcNoise));
  const nextEstEmae = round1(realNextEmae + emaeNoise);

  const indecAlert = nextIndecStatus === 'exposed' || nextImfFrozenTurns > 0;
  if (indecAlert) {
    activeAlertsSummary.push(
      `Escándalo INDEC filtrado: +${INDEC_LEAK_COUNTRY_RISK_BPS} pb RP y revisiones del FMI congeladas (${nextImfFrozenTurns}m).`
    );
  }

  const nextFog: StatisticalFogState = {
    uncertaintyMarginPct: STATISTICAL_FOG_MARGIN_PCT,
    estimatedIpcHighFreq: nextEstIpc,
    estimatedIpcMin: round1(Math.max(0.1, nextEstIpc - STATISTICAL_FOG_MARGIN_PCT)),
    estimatedIpcMax: round1(nextEstIpc + STATISTICAL_FOG_MARGIN_PCT),
    estimatedEmaeHighFreq: nextEstEmae,
    estimatedEmaeMin: round1(nextEstEmae - STATISTICAL_FOG_MARGIN_PCT),
    estimatedEmaeMax: round1(nextEstEmae + STATISTICAL_FOG_MARGIN_PCT),
    dailyArcaRevenueYoyPct: round1(
      clamp((input.nextActivityIndex - 95) * 0.72 + realNextEmae * 1.5, -28, 28, 0)
    ),
    electricityDemandYoyPct: round1(
      clamp((input.nextActivityIndex - 96) * 0.5 + 0.7, -18, 18, 0.5)
    ),
    lastConfirmedMonth: prevSnapshot.month,
    officialConfirmedIpc: confirmedIpc,
    officialConfirmedEmae: confirmedEmae,
    lastIpcSurprisePp,
    lastEmaeSurprisePp,
    indecInterventionStatus: nextIndecStatus,
    indecMaskTurnsRemaining: nextMaskRemaining,
    reportedIpcMonthly: reportedIpc,
    indecCosmeticDiscountPp: cosmeticDiscount,
    imfReviewsFrozenTurns: nextImfFrozenTurns,
    indecAlert,
    lastIndecNotice: nextIndecNotice,
  };

  // ==========================================================================
  // 3. FLUJO DE CAJA REAL (CUENTA ÚNICA DEL TESORO - CUT Y VENCIMIENTOS)
  // ==========================================================================
  const prevCut = prev.cutCashFlow;
  let nextCajaCut = prevCut.cajaCUT;
  let nextCajaCutUsdM = prevCut.cajaCutUsdM;
  let lastCashCrisisNotice = prevCut.lastCashCrisisNotice;

  // 3A. Check Floating Debt (Contratistas / CAMMESA) 3-turn explosion queue
  const survivingFloating: FloatingDebtExplosionTranche[] = [];
  let explodedFloatingTrn = 0;
  for (const tranche of prevCut.floatingDebtQueue) {
    const rem = tranche.turnsRemaining - 1;
    if (rem <= 0) {
      explodedFloatingTrn = round2(explodedFloatingTrn + tranche.amountTrn);
    } else {
      survivingFloating.push({ ...tranche, turnsRemaining: rem });
    }
  }

  if (explodedFloatingTrn > 0) {
    const forcedCatchupTrn = round2(explodedFloatingTrn * 1.25);
    nextCajaCut = round2(nextCajaCut - forcedCatchupTrn);
    activityDeltaPts -= 2.4;
    inflationDeltaPp += 0.85;
    countryRiskDeltaBps += 55;
    socialUnrestDeltaPts += 7;
    activityBreakdownNotes.push({
      label: `Explosión deuda flotante CAMMESA/Contratistas ($${explodedFloatingTrn.toFixed(2)}B)`,
      value: -2.4,
    });
    inflationBreakdownNotes.push({
      label: `Sobrecosto cortes energía y contratistas (deuda flotante)`,
      value: 0.85,
    });
    lastCashCrisisNotice = `EXPLOSIÓN DE DEUDA FLOTANTE: vencieron $${explodedFloatingTrn.toFixed(2)}B diferidos con contratistas/CAMMESA tras 3 turnos. Pago forzoso de $${forcedCatchupTrn.toFixed(2)}B, caída de actividad (-2,4 pts) y salto de costos (+0,85 pp IPC).`;
    activeAlertsSummary.push(
      `Deuda flotante CAMMESA/Contratistas explotó (-2,4 pts actividad, pago forzoso $${forcedCatchupTrn.toFixed(2)}B).`
    );
  }

  // 3B. Monthly CUT Cash Flow: Fiscal flow + Biweekly ARS auctions + Jan/Jul USD Bond Peaks
  const currentMonthSchedule =
    prevCut.maturityCalendar6m.find((c) => c.month === m) ??
    buildCutMaturityCalendar6m(m, input.nextOfficialFx, 2.35)[0];

  // Fiscal surplus adds to CUT cash; fiscal deficit drains CUT cash (unless financed via BCRA)
  const bcraFiscalCoverTrn = input.policy.treasuryAssistance ? Math.max(0, input.nextTreasuryDeficitTrn * 0.7) : 0;
  const netFiscalCashFlowTrn = round2(-input.nextTreasuryDeficitTrn + bcraFiscalCoverTrn);

  // Net peso cash required after Treasury auction rollover (if rollover > 100%, raises extra peso cash)
  const rolloverRatio = clamp(input.nextRolloverRatePct / 100, 0.35, 1.35, 0.92);
  const netPesoAuctionCashFlowTrn = round2(
    currentMonthSchedule.totalPesoMaturityTrn * (rolloverRatio - 1)
  );

  // USD bond coupons (Jan/Jul peaks!) draw from cajaCutUsdM first; shortfall must be bought in ARS from CUT
  let usdShortfallArsTrn = 0;
  if (currentMonthSchedule.usdBondMaturityUsdM > 0) {
    if (nextCajaCutUsdM >= currentMonthSchedule.usdBondMaturityUsdM) {
      nextCajaCutUsdM -= currentMonthSchedule.usdBondMaturityUsdM;
    } else {
      const missingUsdM = currentMonthSchedule.usdBondMaturityUsdM - nextCajaCutUsdM;
      nextCajaCutUsdM = 0;
      // Treasury buys missing USD with CUT pesos (weighted realistically so normal buffers survive while dry cash triggers crisis)
      const effectiveUsdCashNeedUsdM = currentMonthSchedule.isUsdPeakMonth
        ? missingUsdM * 0.55
        : missingUsdM * 0.25;
      usdShortfallArsTrn = round2((effectiveUsdCashNeedUsdM * input.nextOfficialFx) / 1_000_000);
    }
  }
  // Replenish USD buffer gradually when fiscal surplus exists
  if (input.nextTreasuryDeficitTrn < 0) {
    nextCajaCutUsdM = Math.round(
      Math.min(25000, nextCajaCutUsdM + Math.abs(input.nextTreasuryDeficitTrn) * 380)
    );
  }

  const totalNetCashOutflowTrn = round2(
    Math.max(0, -netFiscalCashFlowTrn - netPesoAuctionCashFlowTrn + usdShortfallArsTrn)
  );
  const rawPostMaturityCut = round2(
    nextCajaCut + netFiscalCashFlowTrn + netPesoAuctionCashFlowTrn - usdShortfallArsTrn
  );

  let pendingCashCrisis: PendingCashCrisisEvent | null = null;
  if (rawPostMaturityCut < -0.15 && !input.isPreview) {
    const shortfallTrn = round2(Math.abs(rawPostMaturityCut));
    pendingCashCrisis = {
      id: `cut-crisis-m${m}`,
      month: m,
      dateLabel: currentMonthSchedule.dateLabel,
      cajaCutAvailableTrn: round2(Math.max(0, prevCut.cajaCUT)),
      cashNeedTrn: round2(Math.max(shortfallTrn, totalNetCashOutflowTrn)),
      shortfallTrn,
      usdPeakMaturityUsdM: currentMonthSchedule.usdBondMaturityUsdM,
      isUsdPeakMonth: currentMonthSchedule.isUsdPeakMonth,
      headline: currentMonthSchedule.isUsdPeakMonth
        ? `Crisis de Caja CUT en Pico de Bonos USD (${currentMonthSchedule.dateLabel})`
        : `Faltante de Caja Líquida en la CUT (${currentMonthSchedule.dateLabel})`,
      summary: currentMonthSchedule.isUsdPeakMonth
        ? `El vencimiento semestral de Bonares/Globales (USD ${currentMonthSchedule.usdBondMaturityUsdM}M) y las licitaciones quincenales superaron la caja líquida de la CUT por $${shortfallTrn.toFixed(2)} B. Debés priorizar pagos de inmediato.`
        : `La Cuenta Única del Tesoro agotó su liquidez frente a los vencimientos quincenales y el resultado fiscal, dejando un faltante exigible de $${shortfallTrn.toFixed(2)} B.`,
    };
    nextCajaCut = 0;
    activeAlertsSummary.push(
      `Caja CUT agotada: faltante de $${shortfallTrn.toFixed(2)} B exige priorización de pagos.`
    );
  } else {
    nextCajaCut = round2(clamp(rawPostMaturityCut, 0, 30, 0));
  }

  const nextCalendar6m = buildCutMaturityCalendar6m(m, input.nextOfficialFx, 2.35);
  const nextDeudaFlotanteTrn = round2(
    survivingFloating.reduce((acc, item) => acc + item.amountTrn, 0)
  );
  const cashAlert =
    Boolean(pendingCashCrisis) || nextCajaCut < 0.7 || nextDeudaFlotanteTrn > 0;

  if (nextDeudaFlotanteTrn > 0 && survivingFloating.length > 0) {
    const soonest = Math.min(...survivingFloating.map((t) => t.turnsRemaining));
    activeAlertsSummary.push(
      `Deuda flotante CAMMESA/Contratistas: $${nextDeudaFlotanteTrn.toFixed(2)} B (explota en ${soonest}t).`
    );
  }

  const nextCut: CutCashFlowState = {
    cajaCUT: nextCajaCut,
    cajaCutUsdM: Math.round(nextCajaCutUsdM),
    maturityCalendar6m: nextCalendar6m,
    currentMonthNetCashOutflowTrn: totalNetCashOutflowTrn,
    deudaFlotanteTrn: nextDeudaFlotanteTrn,
    floatingDebtQueue: survivingFloating,
    provincesFrozenCount: prevCut.provincesFrozenCount,
    reprofiledCount: prevCut.reprofiledCount,
    lastCashCrisisNotice,
    cashAlert,
  };

  return {
    nextState: {
      delayedEffectsQueue: nextQueue,
      maturedEffectsLastTurn: maturedEffects,
      statisticalFog: nextFog,
      cutCashFlow: nextCut,
      activeAlertsSummary,
    },
    pendingCashCrisis,
    inflationDeltaPp: round2(inflationDeltaPp),
    activityDeltaPts: round2(activityDeltaPts),
    reservesDeltaUsdM: Math.round(reservesDeltaUsdM),
    potentialGdpDeltaPts: round2(potentialGdpDeltaPts),
    countryRiskDeltaBps: Math.round(countryRiskDeltaBps),
    credibilityDeltaPts: Math.round(credibilityDeltaPts),
    socialUnrestDeltaPts: Math.round(socialUnrestDeltaPts),
    inflationBreakdownNotes,
    reservesBreakdownNotes,
    activityBreakdownNotes,
  };
}

/**
 * Discretionary action: "Intervenir Metodología INDEC"
 * Masks IPC & poverty cosmetically for 2 turns, then leaks on the 3rd turn
 * (+250 bps Country Risk, credibility destruction, IMF reviews frozen).
 */
export function interveneIndecMethodology(
  snapshot: MacroSnapshot
): { updatedSnapshot: MacroSnapshot; executed: boolean; notice: string } {
  const tc = normalizeTemporalCashState(snapshot.temporalCash, snapshot);
  const fog = tc.statisticalFog;

  if (fog.indecInterventionStatus === 'active') {
    return {
      updatedSnapshot: snapshot,
      executed: false,
      notice: `La intervención metodológica del INDEC ya está en curso (quedan ${fog.indecMaskTurnsRemaining} turnos antes de que se filtre al mercado).`,
    };
  }
  if (fog.indecInterventionStatus === 'exposed') {
    return {
      updatedSnapshot: snapshot,
      executed: false,
      notice: `El escándalo metodológico del INDEC ya fue expuesto al mercado (revisiones FMI congeladas: ${fog.imfReviewsFrozenTurns}m).`,
    };
  }

  const cosmeticDiscount = 2.1;
  const maskedIpc = round1(Math.max(0.4, snapshot.monthlyInflation - cosmeticDiscount));
  const notice = `Intervención Metodológica INDEC activada: el IPC reportado cae cosméticamente a ${maskedIpc.toFixed(1)}% (-${cosmeticDiscount.toFixed(1)} pp) por 2 turnos. Advertencia: al 3er turno se filtrará al mercado (+${INDEC_LEAK_COUNTRY_RISK_BPS} pb RP y congelamiento del FMI).`;

  const nextFog: StatisticalFogState = {
    ...fog,
    indecInterventionStatus: 'active',
    indecMaskTurnsRemaining: 2,
    reportedIpcMonthly: maskedIpc,
    indecCosmeticDiscountPp: cosmeticDiscount,
    estimatedIpcHighFreq: round1(Math.max(0.2, maskedIpc)),
    estimatedIpcMin: round1(Math.max(0.1, maskedIpc - STATISTICAL_FOG_MARGIN_PCT)),
    estimatedIpcMax: round1(maskedIpc + STATISTICAL_FOG_MARGIN_PCT),
    indecAlert: true,
    lastIndecNotice: notice,
  };

  return {
    executed: true,
    notice,
    updatedSnapshot: {
      ...snapshot,
      ministerModeState: snapshot.ministerModeState
        ? {
            ...snapshot.ministerModeState,
            socialUnrestPct: Math.max(0, snapshot.ministerModeState.socialUnrestPct - 4),
          }
        : snapshot.ministerModeState,
      temporalCash: {
        ...tc,
        statisticalFog: nextFog,
      },
    },
  };
}

/**
 * Resolves the Cash Crisis Prioritization Modal when CUT runs out of liquid cash
 * facing biweekly peso auctions or Jan/Jul USD bond peaks.
 */
export function resolveCashCrisisChoice(
  snapshot: MacroSnapshot,
  choice: CashCrisisChoice
): { updatedSnapshot: MacroSnapshot; executed: boolean; notice: string } {
  const crisis = snapshot.pendingCashCrisis;
  if (!crisis) {
    return {
      updatedSnapshot: snapshot,
      executed: false,
      notice: 'No hay una crisis de caja CUT pendiente de resolución.',
    };
  }

  const tc = normalizeTemporalCashState(snapshot.temporalCash, snapshot);
  const cut = tc.cutCashFlow;
  const shortfall = Math.max(0.2, crisis.shortfallTrn);

  if (choice === 'freeze-provinces') {
    const notice = `Priorización CUT: se pisaron giros discrecionales a Provincias por $${shortfall.toFixed(2)} B para cumplir vencimientos. Gobernadores bloquean el Congreso (-8% respaldo) y cae la solvencia provincial.`;
    const nextCut: CutCashFlowState = {
      ...cut,
      cajaCUT: round2(cut.cajaCUT + 0.35),
      provincesFrozenCount: cut.provincesFrozenCount + 1,
      lastCashCrisisNotice: notice,
      cashAlert: true,
    };
    return {
      executed: true,
      notice,
      updatedSnapshot: {
        ...snapshot,
        pendingCashCrisis: null,
        politicalTension: Math.min(100, snapshot.politicalTension + 10),
        congress: snapshot.congress
          ? {
              ...snapshot.congress,
              governingSupportPct: Math.max(15, snapshot.congress.governingSupportPct - 8),
            }
          : snapshot.congress,
        structuralWave3: snapshot.structuralWave3
          ? {
              ...snapshot.structuralWave3,
              provincialSolvencyIndex: Math.max(
                15,
                snapshot.structuralWave3.provincialSolvencyIndex - 14
              ),
              provincialDebtAlert: true,
            }
          : snapshot.structuralWave3,
        temporalCash: {
          ...tc,
          cutCashFlow: nextCut,
        },
        cajaCUT: nextCut.cajaCUT,
      },
    };
  }

  if (choice === 'floating-debt-cammesa') {
    const tranche: FloatingDebtExplosionTranche = {
      id: `floating-m${snapshot.month}-${Date.now()}`,
      createdMonth: snapshot.month,
      explosionMonth: snapshot.month + FLOATING_DEBT_EXPLOSION_DELAY_TURNS,
      turnsRemaining: FLOATING_DEBT_EXPLOSION_DELAY_TURNS,
      amountTrn: round2(shortfall),
      sourceLabel: 'Contratistas / CAMMESA',
    };
    const nextQueue = [...cut.floatingDebtQueue, tranche];
    const nextTotalFloating = round2(nextQueue.reduce((acc, item) => acc + item.amountTrn, 0));
    const notice = `Priorización CUT: se difirieron $${shortfall.toFixed(2)} B como Deuda Flotante con Contratistas y CAMMESA. Alivia la caja hoy sin default, pero explotará en ${FLOATING_DEBT_EXPLOSION_DELAY_TURNS} turnos (Mes ${tranche.explosionMonth}).`;
    const nextCut: CutCashFlowState = {
      ...cut,
      cajaCUT: round2(cut.cajaCUT + 0.25),
      deudaFlotanteTrn: nextTotalFloating,
      floatingDebtQueue: nextQueue,
      lastCashCrisisNotice: notice,
      cashAlert: true,
    };
    return {
      executed: true,
      notice,
      updatedSnapshot: {
        ...snapshot,
        pendingCashCrisis: null,
        capitalMarkets: snapshot.capitalMarkets
          ? {
              ...snapshot.capitalMarkets,
              countryRiskBps: Math.min(4800, snapshot.capitalMarkets.countryRiskBps + 35),
            }
          : snapshot.capitalMarkets,
        temporalCash: {
          ...tc,
          cutCashFlow: nextCut,
        },
        cajaCUT: nextCut.cajaCUT,
      },
    };
  }

  // 'reprofile-maturities': Selective Default (SD) with heavy Country Risk & credibility hit
  const notice = `Priorización CUT: REPERFILAMIENTO DE VENCIMIENTOS (Default Selectivo SD) por $${shortfall.toFixed(2)} B. Alivia la caja inmediata, pero dispara el Riesgo País (+320 pb), hunde la credibilidad (-18 pts) y degrada la nota soberana.`;
  const nextCut: CutCashFlowState = {
    ...cut,
    cajaCUT: round2(cut.cajaCUT + 0.75),
    reprofiledCount: cut.reprofiledCount + 1,
    lastCashCrisisNotice: notice,
    cashAlert: true,
  };

  return {
    executed: true,
    notice,
    updatedSnapshot: {
      ...snapshot,
      pendingCashCrisis: null,
      credibility: Math.max(5, snapshot.credibility - 18),
      capitalMarkets: snapshot.capitalMarkets
        ? {
            ...snapshot.capitalMarkets,
            countryRiskBps: Math.min(4800, snapshot.capitalMarkets.countryRiskBps + 320),
          }
        : snapshot.capitalMarkets,
      geopolitics: snapshot.geopolitics
        ? {
            ...snapshot.geopolitics,
            selectiveDefaultActive: true,
            agencies: {
              moodys: 'Ca',
              sp: 'SD',
              fitch: 'RD',
            },
          }
        : snapshot.geopolitics,
      temporalCash: {
        ...tc,
        cutCashFlow: nextCut,
      },
      cajaCUT: nextCut.cajaCUT,
    },
  };
}
