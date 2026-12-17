import { advanceMandateDateLabel } from '../simulation/scenarios';
import type {
  BoardMinutesEntry,
  BoardMinutesT3Outcome,
  ConditionalStandingOrderConfig,
  EconomicCalendarEvent,
  EconomicCalendarMonth,
  EconomicShock,
  LiquidityAgreement,
  MacroSnapshot,
  MandateOutcomeType,
  MonetaryLagEntry,
  PolicyDecision,
  ThematicTabAlertsMap,
} from '../simulation/types';

function safeFinite(v: number, fallback: number): number {
  return Number.isFinite(v) ? v : fallback;
}

function safeClamp(v: number, min: number, max: number, fallback: number): number {
  const n = safeFinite(v, fallback);
  return Math.min(max, Math.max(min, n));
}

function round1(v: number): number {
  return Math.round(safeFinite(v, 0) * 10) / 10;
}

function round2(v: number): number {
  return Math.round(safeFinite(v, 0) * 100) / 100;
}

const MONTH_NAMES_ES = [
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
];

export function formatCalendarDateLabel(monthIndex: number): string {
  const safeM = Math.max(1, Math.round(safeFinite(monthIndex, 1)));
  const year = 2027 + Math.floor((safeM - 1) / 12);
  const mIdx = (safeM - 1) % 12;
  return `${MONTH_NAMES_ES[mIdx]} ${year}`;
}

// ============================================================================
// 1. Rezagos Monetarios Realistas (Velocidad de Transmisión Diferenciada 2-4m)
// ============================================================================

export function normalizeMonetaryLagPipeline(raw?: MonetaryLagEntry[]): MonetaryLagEntry[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((entry) => entry && typeof entry.month === 'number')
    .map((entry) => ({
      month: Math.round(safeFinite(entry.month, 1)),
      realRateDiffPct: round2(safeClamp(entry.realRateDiffPct, -25, 45, 0)),
      encajeDeltaPct: round1(safeClamp(entry.encajeDeltaPct, -35, 35, 0)),
      activityIndex: round1(safeClamp(entry.activityIndex, 60, 130, 96)),
    }))
    .slice(-4);
}

export function appendMonetaryLagEntry(
  pipeline: MonetaryLagEntry[] | undefined,
  entry: MonetaryLagEntry
): MonetaryLagEntry[] {
  const normalized = normalizeMonetaryLagPipeline(pipeline);
  return [...normalized, {
    month: Math.round(safeFinite(entry.month, 1)),
    realRateDiffPct: round2(safeClamp(entry.realRateDiffPct, -25, 45, 0)),
    encajeDeltaPct: round1(safeClamp(entry.encajeDeltaPct, -35, 35, 0)),
    activityIndex: round1(safeClamp(entry.activityIndex, 60, 130, 96)),
  }].slice(-4);
}

export interface MonetaryLagEffects {
  /** Lagged (t-2..t-4) real-rate and encaje transmission onto Core CPI (pp) */
  laggedCoreCpiDeltaPp: number;
  /** Lagged (t-2..t-4) real-rate and encaje cooling/reactivation onto Activity (pts) */
  laggedActivityDeltaPts: number;
  /** Lagged (t-2..t-3) Activity transmission onto Treasury tax collection (Trn ARS; >0 improves surplus) */
  laggedFiscalRevenueDeltaTrn: number;
  /** Weighted historical real rate (t-2..t-4) currently maturing */
  maturingRealRatePp: number;
  /** Number of entries in the pipeline */
  pipelineDepth: number;
  summary: string | null;
}

/**
 * Computes realistic 2-to-4 turn monetary transmission lags:
 * - Immediate effects (Turn t): FX gap, cauciones, Plazo Fijo rollover, expectations signal.
 * - Lagged effects (Turns t-2 to t-4): Core CPI disinflation/heating, Activity cooling/reactivation,
 *   and Treasury tax collection response to past Activity.
 *
 * When pipeline has fewer than 2 turns of history (e.g., Turn 1 baseline), lagged effects are 0
 * so starting turns remain cleanly calibrated.
 */
export function evaluateMonetaryLagEffects(
  rawPipeline: MonetaryLagEntry[] | undefined
): MonetaryLagEffects {
  const pipeline = normalizeMonetaryLagPipeline(rawPipeline);
  if (pipeline.length < 2) {
    return {
      laggedCoreCpiDeltaPp: 0,
      laggedActivityDeltaPts: 0,
      laggedFiscalRevenueDeltaTrn: 0,
      maturingRealRatePp: 0,
      pipelineDepth: pipeline.length,
      summary: null,
    };
  }

  // pipeline is ordered oldest -> newest (last element is t-1).
  // We sample t-2 (index len-2), t-3 (index len-3), t-4 (index len-4) with realistic hump weights.
  const specs: Array<{ idxFromEnd: number; weight: number }> = [
    { idxFromEnd: 2, weight: 0.45 },
    { idxFromEnd: 3, weight: 0.35 },
    { idxFromEnd: 4, weight: 0.20 },
  ];

  let totalWeight = 0;
  let weightedRealRate = 0;
  let weightedEncajeDelta = 0;
  let fiscalWeight = 0;
  let weightedActivity = 0;

  for (const spec of specs) {
    const idx = pipeline.length - spec.idxFromEnd;
    if (idx >= 0 && idx < pipeline.length) {
      const e = pipeline[idx];
      totalWeight += spec.weight;
      weightedRealRate += e.realRateDiffPct * spec.weight;
      weightedEncajeDelta += e.encajeDeltaPct * spec.weight;
      if (spec.idxFromEnd <= 3) {
        fiscalWeight += spec.weight;
        weightedActivity += e.activityIndex * spec.weight;
      }
    }
  }

  if (totalWeight <= 0) {
    return {
      laggedCoreCpiDeltaPp: 0,
      laggedActivityDeltaPts: 0,
      laggedFiscalRevenueDeltaTrn: 0,
      maturingRealRatePp: 0,
      pipelineDepth: pipeline.length,
      summary: null,
    };
  }

  const maturingRealRatePp = round2(weightedRealRate / totalWeight);
  const maturingEncajeDelta = round2(weightedEncajeDelta / totalWeight);
  const maturingActivity = fiscalWeight > 0 ? weightedActivity / fiscalWeight : 92;

  // Positive real rate 2-4 months ago cools core CPI; negative real rate heats core CPI.
  const laggedCoreCpiDeltaPp = round2(
    safeClamp(-(maturingRealRatePp * 0.14 + maturingEncajeDelta * 0.015), -1.5, 1.8, 0)
  );

  // Positive real rate 2-4 months ago cools Activity; negative/low real rate supports Activity.
  const laggedActivityDeltaPts = round2(
    safeClamp(-(maturingRealRatePp * 0.16 + maturingEncajeDelta * 0.012), -1.4, 1.1, 0)
  );

  // Past Activity (2-3 months ago) feeds into current Treasury tax collection (IVA/Ganancias lag).
  const laggedFiscalRevenueDeltaTrn = round2(
    safeClamp((maturingActivity - 92) * 0.018, -0.42, 0.42, 0)
  );

  const summary =
    Math.abs(laggedCoreCpiDeltaPp) >= 0.05 || Math.abs(laggedActivityDeltaPts) >= 0.05
      ? `Rezagos T-2..T-4 (tasa real previa ${maturingRealRatePp >= 0 ? '+' : ''}${maturingRealRatePp.toFixed(1)} pp): IPC núcleo ${laggedCoreCpiDeltaPp >= 0 ? '+' : ''}${laggedCoreCpiDeltaPp.toFixed(2)} pp · Actividad ${laggedActivityDeltaPts >= 0 ? '+' : ''}${laggedActivityDeltaPts.toFixed(2)} pts.`
      : null;

  return {
    laggedCoreCpiDeltaPp,
    laggedActivityDeltaPts,
    laggedFiscalRevenueDeltaTrn,
    maturingRealRatePp,
    pipelineDepth: pipeline.length,
    summary,
  };
}

// ============================================================================
// 2. Órdenes Permanentes / Piloto Automático Condicional
// ============================================================================

export function createDefaultStandingOrderConfig(): ConditionalStandingOrderConfig {
  return {
    enabled: false,
    targetRealSpreadPp: 2.0,
    monthlyFxBuyUsdM: 300,
    maxFxGapToBuyPct: 10,
    pauseOnFxGapAbovePct: 15,
    pauseOnPoliticalOrCriticalShock: true,
    maxAutoMonths: 3,
  };
}

export function normalizeStandingOrderConfig(
  raw?: Partial<ConditionalStandingOrderConfig> | null
): ConditionalStandingOrderConfig {
  const def = createDefaultStandingOrderConfig();
  if (!raw) return def;
  return {
    enabled: Boolean(raw.enabled),
    targetRealSpreadPp: round1(safeClamp(raw.targetRealSpreadPp ?? def.targetRealSpreadPp, -5, 12, def.targetRealSpreadPp)),
    monthlyFxBuyUsdM: Math.round(safeClamp(raw.monthlyFxBuyUsdM ?? def.monthlyFxBuyUsdM, 0, 1500, def.monthlyFxBuyUsdM)),
    maxFxGapToBuyPct: round1(safeClamp(raw.maxFxGapToBuyPct ?? def.maxFxGapToBuyPct, 2, 60, def.maxFxGapToBuyPct)),
    pauseOnFxGapAbovePct: round1(
      safeClamp(raw.pauseOnFxGapAbovePct ?? def.pauseOnFxGapAbovePct, 5, 100, def.pauseOnFxGapAbovePct)
    ),
    pauseOnPoliticalOrCriticalShock:
      raw.pauseOnPoliticalOrCriticalShock !== undefined
        ? Boolean(raw.pauseOnPoliticalOrCriticalShock)
        : def.pauseOnPoliticalOrCriticalShock,
    maxAutoMonths: raw.maxAutoMonths === 6 ? 6 : 3,
  };
}

export function applyStandingOrderToPolicy(
  basePolicy: PolicyDecision,
  current: MacroSnapshot,
  config: ConditionalStandingOrderConfig,
  computeTnaForSpread: (rem3m: number, targetSpreadPp: number) => number
): PolicyDecision {
  const targetTna = computeTnaForSpread(current.remInflation3m, config.targetRealSpreadPp);
  const spreadGap = Math.max(
    10,
    (basePolicy.activeRepoRateTna ?? basePolicy.policyRateTna + 15) - basePolicy.policyRateTna
  );
  const activeRepoRateTna = Math.min(1000, Math.max(targetTna, Math.round(targetTna + spreadGap)));
  const shouldBuyUsd = current.fxGap < config.maxFxGapToBuyPct && config.monthlyFxBuyUsdM > 0;
  return {
    ...basePolicy,
    rateCorridorMode: 'real-rate-target',
    targetRealSpreadPp: config.targetRealSpreadPp,
    policyRateTna: targetTna,
    activeRepoRateTna,
    fxInterventionUsdM: shouldBuyUsd ? config.monthlyFxBuyUsdM : 0,
    rofexIntervention: 'none',
    statement: '',
  };
}

export interface StandingOrderPauseCheck {
  shouldPause: boolean;
  reason: string | null;
  severity: 'info' | 'warning' | 'critical';
}

export function evaluateStandingOrderPause(params: {
  config: ConditionalStandingOrderConfig;
  snapshot: MacroSnapshot;
  nextShock: EconomicShock;
  hasBlockingModal: boolean;
  mandateOutcome: MandateOutcomeType;
  provincialScripPending: boolean;
  stepsCompleted: number;
}): StandingOrderPauseCheck {
  const {
    config,
    snapshot,
    nextShock,
    hasBlockingModal,
    mandateOutcome,
    provincialScripPending,
    stepsCompleted,
  } = params;

  if (mandateOutcome !== 'ongoing') {
    return {
      shouldPause: true,
      reason: `Pausado en ${snapshot.dateLabel}: el mandato alcanzó su cierre operativo.`,
      severity: 'info',
    };
  }

  if (hasBlockingModal) {
    return {
      shouldPause: true,
      reason: `Pausado en ${snapshot.dateLabel}: evento institucional o auditoría requiere tu decisión directa.`,
      severity: 'warning',
    };
  }

  if (provincialScripPending) {
    return {
      shouldPause: true,
      reason: `Pausado en ${snapshot.dateLabel}: emisión de cuasi-monedas provinciales requiere definición del Directorio.`,
      severity: 'warning',
    };
  }

  if (snapshot.fxGap > config.pauseOnFxGapAbovePct) {
    return {
      shouldPause: true,
      reason: `Alerta de regla (${snapshot.dateLabel}): la brecha cambiaria trepó a ${snapshot.fxGap.toFixed(1)}% y superó tu tope de ${config.pauseOnFxGapAbovePct}%.`,
      severity: 'critical',
    };
  }

  if (
    config.pauseOnPoliticalOrCriticalShock &&
    (nextShock.category === 'Político' || nextShock.severity === 'critical')
  ) {
    return {
      shouldPause: true,
      reason: `Alerta de shock (${snapshot.dateLabel}): ${nextShock.category} (${nextShock.title}). Se devuelve el control manual.`,
      severity: nextShock.severity === 'critical' ? 'critical' : 'warning',
    };
  }

  if (stepsCompleted >= config.maxAutoMonths) {
    return {
      shouldPause: true,
      reason: `Piloto automático completado: ${stepsCompleted} ${stepsCompleted === 1 ? 'mes avanzado' : 'meses avanzados'} sin quiebres de regla hasta ${snapshot.dateLabel}.`,
      severity: 'info',
    };
  }

  return {
    shouldPause: false,
    reason: null,
    severity: 'info',
  };
}

// ============================================================================
// 3. Calendario Económico a 6 Meses
// ============================================================================

export function buildSixMonthEconomicCalendar(
  current: MacroSnapshot,
  activeAgreement: LiquidityAgreement | null
): EconomicCalendarMonth[] {
  const startMonth = Math.max(1, Math.round(safeFinite(current.month, 1)));
  const buckets = current.maturityWall?.bucketsTrn ?? [];
  const totalWallTrn = buckets.reduce((acc, v) => acc + Math.max(0, v), 0);

  const months: EconomicCalendarMonth[] = [];

  for (let offset = 0; offset < 6; offset++) {
    const m = startMonth + offset;
    const calMonth = ((m - 1) % 12) + 1; // 1=Ene .. 12=Dic
    const cycleMonth48 = ((m - 1) % 48) + 1;
    const events: EconomicCalendarEvent[] = [];

    // 1. Cosecha Gruesa (Mar–Jun)
    if (calMonth >= 3 && calMonth <= 6) {
      events.push({
        id: `harvest-${m}`,
        label: 'Cosecha Gruesa',
        shortLabel: 'Cosecha',
        category: 'harvest',
        tone: 'emerald',
        detail: 'Liquidación agroexportadora estacional (+oferta de divisas en el MULC).',
      });
    }

    // 2. Aguinaldos (Jun & Dic)
    if (calMonth === 6 || calMonth === 12) {
      events.push({
        id: `aguinaldo-${m}`,
        label: 'Pago de Aguinaldos',
        shortLabel: 'Aguinaldo',
        category: 'aguinaldo',
        tone: 'amber',
        detail: 'Pico estacional de demanda de pesos y presión transitoria sobre consumo/brecha.',
      });
    }

    // 3. Vencimientos Fuertes de Deuda (Muro de Pasivos Remunerados)
    if (offset < buckets.length && totalWallTrn > 0.5) {
      const bVal = buckets[offset] ?? 0;
      const sharePct = (bVal / totalWallTrn) * 100;
      const isHeavy = (offset === 0 && sharePct >= 35) || sharePct >= 22;
      if (isHeavy) {
        events.push({
          id: `debt-${m}`,
          label: `Vencimientos Fuertes ($${bVal.toFixed(1)}B)`,
          shortLabel: `Venc. ${Math.round(sharePct)}%`,
          category: 'debt-maturity',
          tone: sharePct >= 35 ? 'red' : 'amber',
          detail: `Concentración de ${Math.round(sharePct)}% de pasivos remunerados ($${bVal.toFixed(1)} billones).`,
        });
      }
    }

    // 4. Revisiones FMI (meta trimestral activa y siguientes revisiones cada 3m)
    if (activeAgreement && activeAgreement.type === 'imf-facility') {
      const targetM = activeAgreement.targetMonth;
      if (m === targetM || (m > targetM && (m - targetM) % 3 === 0)) {
        events.push({
          id: `imf-${m}`,
          label: 'Revisión FMI',
          shortLabel: 'Rev. FMI',
          category: 'imf',
          tone: m === targetM ? 'sky' : 'sky',
          detail:
            m === targetM
              ? `Auditoría trimestral FMI: ${activeAgreement.targetDescription}`
              : 'Próxima revisión trimestral programada de metas del acuerdo FMI.',
        });
      }
    }

    // 5. Elecciones (Mes 24 Legislativas / Mes 48 Presidenciales)
    if (cycleMonth48 === 24) {
      events.push({
        id: `elec-leg-${m}`,
        label: 'Elecciones Legislativas',
        shortLabel: 'Legislativas',
        category: 'election',
        tone: 'red',
        detail: 'Renovación parlamentaria (Mes 24): define bancas en el Congreso y gobernabilidad.',
      });
    } else if (cycleMonth48 === 48) {
      events.push({
        id: `elec-pres-${m}`,
        label: 'Elecciones Presidenciales',
        shortLabel: 'Presidenciales',
        category: 'election',
        tone: 'red',
        detail: 'Elección general y cierre de mandato (Mes 48): máxima sensibilidad cambiaria.',
      });
    }

    months.push({
      month: m,
      dateLabel:
        offset === 0 && current.dateLabel
          ? current.dateLabel
          : advanceMandateDateLabel(current.dateLabel, offset, m),
      isCurrent: offset === 0,
      events,
    });
  }

  return months;
}

// ============================================================================
// 4. Alertas por Color en Pestañas Temáticas (Balance, Normativa, Externas)
// ============================================================================

export function computeThematicTabAlerts(
  snapshot: MacroSnapshot,
  activeAgreement: LiquidityAgreement | null
): ThematicTabAlertsMap {
  // 1. Balance
  const buckets = snapshot.maturityWall?.bucketsTrn ?? [];
  const totalWall = buckets.reduce((s, v) => s + Math.max(0, v), 0);
  const m1SharePct = totalWall > 0 ? ((buckets[0] ?? 0) / totalWall) * 100 : 0;
  const solvencyTone = snapshot.realSolvency?.tone ?? 'warning';
  const crowdingStatus = snapshot.crowdingOut?.statusLabel ?? 'Sano';

  let balanceLevel: 'green' | 'amber' | 'red' = 'green';
  let balanceReason = 'Balance, perfil de vencimientos y liquidez bajo control.';
  if (
    m1SharePct >= 40 ||
    solvencyTone === 'critical' ||
    snapshot.netReservesUsdM < -2000 ||
    crowdingStatus === 'Desintermediación Severa'
  ) {
    balanceLevel = 'red';
    balanceReason =
      m1SharePct >= 40
        ? `Alerta crítica: Muro de vencimientos M+1 en ${Math.round(m1SharePct)}% exige canje o extensión.`
        : snapshot.netReservesUsdM < -2000
          ? 'Alerta crítica: Reservas Netas por debajo de -USD 2.000M (uso de encajes).'
          : crowdingStatus === 'Desintermediación Severa'
            ? 'Alerta crítica: Desintermediación financiera severa secando el crédito privado.'
            : 'Alerta crítica: Solvencia patrimonial real del BCRA en zona de estrés.';
  } else if (
    m1SharePct >= 30 ||
    solvencyTone === 'warning' ||
    snapshot.netReservesUsdM < 1500 ||
    crowdingStatus === 'En Tensión'
  ) {
    balanceLevel = 'amber';
    balanceReason =
      m1SharePct >= 30
        ? `Atención: M+1 concentra ${Math.round(m1SharePct)}% de pasivos remunerados.`
        : crowdingStatus === 'En Tensión'
          ? 'Atención: Crédito privado en tensión por encajes/absorción sostenida.'
          : 'Atención: Solvencia patrimonial o colchón de reservas requiere seguimiento.';
  }

  // 2. Normativa y Estado
  const scripPending =
    Boolean(snapshot.provincialQuasiCurrency?.active) &&
    snapshot.provincialQuasiCurrency?.choice === 'pending';
  const billPending = Boolean(snapshot.activeLegislativeBill);
  const instScore = snapshot.institutionalCapital?.score ?? 70;
  const arcaAvailableNotActive =
    Boolean(snapshot.arcaFxAudit?.eligible) && !snapshot.arcaFxAudit?.active;
  const walletEncaje = snapshot.normativaComA?.walletEncajePct ?? 0;

  let normativaLevel: 'green' | 'amber' | 'red' = 'green';
  let normativaReason = 'Normativa BCRA, relación federal y agenda legislativa sin urgencias.';
  if (scripPending || billPending || instScore < 35) {
    normativaLevel = 'red';
    normativaReason = scripPending
      ? 'Urgente: Cuasi-monedas provinciales activas esperando definición del BCRA.'
      : billPending
        ? 'Urgente: Proyecto de ley en el Congreso impacta la Carta Orgánica del BCRA.'
        : `Alerta: Capital institucional del Directorio en zona crítica (${instScore}/100).`;
  } else if (
    arcaAvailableNotActive ||
    walletEncaje >= 20 ||
    instScore < 55 ||
    (snapshot.month >= 3 && !snapshot.governance?.lastBudgetOpinion)
  ) {
    normativaLevel = 'amber';
    normativaReason = arcaAvailableNotActive
      ? 'Oportunidad: Auditorías ARCA/Aduana disponibles por brecha >35%.'
      : walletEncaje >= 20
        ? `Atención: Encaje a billeteras virtuales elevado (${walletEncaje}%) genera fricción fintech.`
        : instScore < 55
          ? `Atención: Capital institucional desgastado (${instScore}/100).`
          : 'Pendiente: Podés emitir el Dictamen Técnico sobre el Presupuesto Nacional.';
  }

  // 3. Relaciones Externas
  const imfTargetSoon =
    Boolean(activeAgreement) &&
    activeAgreement!.targetMonth <= snapshot.month + 1;
  const imfTargetMissedSoFar =
    Boolean(activeAgreement?.targetNetReservesUsdM) &&
    snapshot.netReservesUsdM < (activeAgreement!.targetNetReservesUsdM ?? 0);
  const negativeBlackSwan = snapshot.globalContext.activeBlackSwan?.tone === 'negative';
  const chinaExpiring =
    Boolean(snapshot.chinaSwapFreeUse?.active) &&
    snapshot.chinaSwapFreeUse?.expiresMonth !== null &&
    (snapshot.chinaSwapFreeUse?.expiresMonth ?? 999) <= snapshot.month + 1;
  const roadshowReady =
    (snapshot.investorRoadshow?.cooldownMonthsRemaining ?? 0) === 0 && snapshot.fxGap > 20;

  let externalLevel: 'green' | 'amber' | 'red' = 'green';
  let externalReason = 'Frente externo, acuerdos bilaterales y metas sin vencimientos críticos.';
  if ((imfTargetSoon && imfTargetMissedSoFar) || negativeBlackSwan || chinaExpiring) {
    externalLevel = 'red';
    externalReason =
      imfTargetSoon && imfTargetMissedSoFar
        ? `Alerta FMI: Revisión en Mes ${activeAgreement!.targetMonth} con reservas aún por debajo de la meta.`
        : chinaExpiring
          ? 'Urgente: Tramo libre del Swap China PBOC vence en el próximo turno.'
          : `Shock externo activo: ${snapshot.globalContext.activeBlackSwan?.shortLabel ?? 'Cisne Negro'}.`;
  } else if (
    (Boolean(activeAgreement) && activeAgreement!.targetMonth <= snapshot.month + 2) ||
    roadshowReady ||
    snapshot.netReservesUsdM < 2500
  ) {
    externalLevel = 'amber';
    externalReason =
      activeAgreement && activeAgreement.targetMonth <= snapshot.month + 2
        ? `Revisión FMI próxima (Mes ${activeAgreement.targetMonth}): verificá metas de reservas.`
        : roadshowReady
          ? 'Oportunidad externa: Roadshow en Wall Street/Londres disponible para comprimir brecha y riesgo.'
          : 'Colchón externo ajustado: evaluá líneas bilaterales o créditos multilaterales.';
  }

  return {
    balance: { level: balanceLevel, reason: balanceReason },
    normativa: { level: normativaLevel, reason: normativaReason },
    external: { level: externalLevel, reason: externalReason },
  };
}

// ============================================================================
// 5. Registro de Actas del Directorio (Evaluación Automática a T+3 Meses)
// ============================================================================

export function getAnchorShortLabel(regime?: string): string {
  switch (regime) {
    case 'inflation-targeting':
      return 'Metas IPC';
    case 'monetary-aggregates':
      return 'Emisión Cero';
    case 'fx-bands':
      return 'Bandas FX';
    case 'regional-basket':
      return 'Canasta Reg.';
    default:
      return 'Estándar';
  }
}

export function createBoardMinuteEntry(params: {
  prevSnapshot: MacroSnapshot;
  policy: PolicyDecision;
  effectiveTna: number;
  hadStatement: boolean;
  cepoActiveCount: number;
}): BoardMinutesEntry {
  const { prevSnapshot, policy, effectiveTna, hadStatement, cepoActiveCount } = params;
  const anchorLabel = getAnchorShortLabel(prevSnapshot.nominalAnchor?.regime);
  const fxTag =
    policy.fxInterventionUsdM > 0
      ? `Compra +USD ${policy.fxInterventionUsdM}M`
      : policy.fxInterventionUsdM < 0
        ? `Venta -USD ${Math.abs(policy.fxInterventionUsdM)}M`
        : 'Spot neutro';
  const cepoTag = cepoActiveCount === 0 ? 'Sin cepo' : `Cepo ${cepoActiveCount}/3`;
  const treasTag = policy.treasuryAssistance ? ' · Asist. Tesoro' : '';
  const decisionSummary = `TNA ${Math.round(effectiveTna)}% · ${anchorLabel} · ${fxTag} · ${cepoTag}${treasTag}`;

  return {
    id: `acta-m${prevSnapshot.month}`,
    month: prevSnapshot.month,
    dateLabel: prevSnapshot.dateLabel,
    decisionSummary,
    policyRateTna: Math.round(effectiveTna),
    anchorLabel,
    fxInterventionUsdM: Math.round(policy.fxInterventionUsdM),
    cepoActiveCount,
    hadStatement,
    baselineInflation: round1(prevSnapshot.monthlyInflation),
    baselineReservesUsdM: Math.round(prevSnapshot.netReservesUsdM),
    baselineFxGap: round1(prevSnapshot.fxGap),
    baselineActivity: round1(prevSnapshot.activityIndex),
    t3Outcome: null,
  };
}

export function backfillBoardMinutesT3(
  entries: BoardMinutesEntry[] | undefined,
  currentSnapshot: MacroSnapshot
): BoardMinutesEntry[] {
  if (!Array.isArray(entries) || entries.length === 0) return [];
  return entries.map((entry) => {
    if (entry.t3Outcome !== null) return entry;
    if (currentSnapshot.month < entry.month + 3) return entry;

    const inflationDeltaPp = round1(currentSnapshot.monthlyInflation - entry.baselineInflation);
    const reservesDeltaUsdM = Math.round(currentSnapshot.netReservesUsdM - entry.baselineReservesUsdM);
    const fxGapDeltaPp = round1(currentSnapshot.fxGap - entry.baselineFxGap);
    const activityDeltaPts = round1(currentSnapshot.activityIndex - entry.baselineActivity);

    let verdict: BoardMinutesT3Outcome['verdict'] = 'mixta';
    let verdictLabel = 'Mixta';

    const goodInflation = inflationDeltaPp <= -0.4 || currentSnapshot.monthlyInflation <= 2.5;
    const goodReserves = reservesDeltaUsdM >= -250;
    const goodGap = fxGapDeltaPp <= 3.0;
    const badInflation = inflationDeltaPp >= 1.5;
    const badReserves = reservesDeltaUsdM <= -1200;
    const badActivity = activityDeltaPts <= -3.2;

    if (goodInflation && goodReserves && goodGap && !badActivity) {
      verdict = 'efectiva';
      verdictLabel = 'Efectiva';
    } else if (badInflation || badReserves || (badActivity && inflationDeltaPp > 0)) {
      verdict = 'costosa';
      verdictLabel = 'Costosa';
    }

    return {
      ...entry,
      t3Outcome: {
        evaluatedAtMonth: currentSnapshot.month,
        evaluatedDateLabel: currentSnapshot.dateLabel,
        inflationDeltaPp,
        reservesDeltaUsdM,
        fxGapDeltaPp,
        activityDeltaPts,
        verdict,
        verdictLabel,
      },
    };
  });
}
