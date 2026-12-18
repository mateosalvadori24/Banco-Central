import type {
  ActiveNegotiationTable,
  AiBcraProfileId,
  CabinetArbitrationChoice,
  CounterpartDoctrineId,
  CounterpartRivalryState,
  CounterpartWarningItem,
  EconomyMinisterPolicy,
  MacroSnapshot,
  MidMonthMarketPulse,
  NegotiationActorId,
  NegotiationCompensationChip,
  NegotiationHistoryRecord,
  NegotiationPreviewMetrics,
  NegotiationRedLine,
  NegotiationTopicType,
  PendingCabinetArbitrationEvent,
  PlayerRole,
  PolicyDecision,
  TacticalBulletId,
  TacticalBulletSpec,
} from '../simulation/types';
import { enqueueStructuralDelayedEffects, normalizeTemporalCashState } from './temporalCashEngine';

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

// ============================================================================
// 1. TURNO MENSUAL EN 2 FASES (QUINCENA 1 Y QUINCENA 2 — BALA TÁCTICA)
// ============================================================================

export const TACTICAL_BULLET_CATALOG: TacticalBulletSpec[] = [
  {
    id: 'intervene-rofex-futures',
    label: 'Intervenir Futuros ROFEX',
    shortTag: 'ROFEX',
    summary: 'Frena la corrida cambiaria de segunda quincena comprimiendo brecha y expectativas.',
    tradeOff: 'Brecha -3,2 pp · IPC -0,18 pp · +USD 180M defensa spot · +exposición ROFEX',
    tone: 'sky',
  },
  {
    id: 'validate-second-round-rate',
    label: 'Convalidar Tasa en Segunda Vuelta',
    shortTag: '2da VUELTA',
    summary: 'Mejora el rollover de LECAP/BONCER y refuerza la caja líquida en la CUT.',
    tradeOff: 'Caja CUT +$0,45 B · Brecha -1,8 pp · Bancos +3 · Actividad -0,35 pts',
    tone: 'emerald',
  },
  {
    id: 'announce-compensatory-bonus',
    label: 'Anunciar Bono Compensatorio',
    shortTag: 'BONO SOCIAL',
    summary: 'Descomprime paros sindicales y malestar callejero sin reabrir paritarias generales.',
    tradeOff: 'Malestar -10 · Tensión -6 · Actividad +0,45 pts · Caja CUT -$0,38 B',
    tone: 'amber',
  },
  {
    id: 'podium-message',
    label: 'Mensaje en El Atril',
    shortTag: 'EL ATRIL',
    summary: 'Señal institucional de anclaje en conferencia de prensa sin costo fiscal ni de reservas.',
    tradeOff: 'Credibilidad +4 (si ≥35%) · Brecha -1,2 pp · Expectativas REM -0,20 pp',
    tone: 'violet',
  },
  {
    id: 'none',
    label: 'Cerrar Mes Sin Bala Extra',
    shortTag: 'SIN CAMBIOS',
    summary: 'Mantiene el diseño original de la Quincena 1 hasta el cierre del mes.',
    tradeOff: 'Cero costo adicional · Sin ajuste fino de segunda quincena',
    tone: 'slate',
  },
];

export function evaluateMidMonthQuincena1(
  current: MacroSnapshot,
  projectedNext: MacroSnapshot,
  policy: PolicyDecision,
  playerRole: PlayerRole
): MidMonthMarketPulse {
  const gapDeltaPp = round1((projectedNext.fxGap - current.fxGap) * 0.62);
  const projectedGapPct = round1(clamp(current.fxGap + gapDeltaPp, 0, 220, current.fxGap));
  const reservesDeltaUsdM = Math.round((projectedNext.netReservesUsdM - current.netReservesUsdM) * 0.58);
  const depositsDeltaUsdM = Math.round(
    clamp(
      reservesDeltaUsdM * 0.35 - Math.max(0, gapDeltaPp) * 28 + (current.credibility - 50) * 3,
      -950,
      850,
      0
    )
  );

  const prevUnrest = current.ministerModeState?.socialUnrestPct ?? current.politicalTension;
  const projUnrest = projectedNext.ministerModeState?.socialUnrestPct ?? projectedNext.politicalTension;
  const unionConflictDeltaPts = Math.round(
    clamp((projUnrest - prevUnrest) * 0.65 + (projectedNext.monthlyInflation - current.monthlyInflation) * 2.1, -15, 22, 0)
  );
  const streetTensionPct = Math.round(clamp(prevUnrest + unionConflictDeltaPts, 0, 100, prevUnrest));

  const realRateSpread = round1(policy.policyRateTna / 12 - current.monthlyInflation);
  const auctionDemandLabel =
    realRateSpread >= 0.8
      ? 'Licitación Q1 sólida (demanda firme en LECAP/BONCER)'
      : realRateSpread >= -0.4
        ? 'Licitación Q1 equilibrada (bancos piden prima corta)'
        : 'Licitación Q1 pesada (riesgo de renovación parcial en 2da vuelta)';

  let headline = 'Quincena 1 estable: mercado aguarda señal de cierre mensual';
  let summary =
    'La primera mitad del mes cerró sin sobresaltos graves. Podés reservar tu bala táctica o aplicar un ajuste fino antes del cierre.';

  if (gapDeltaPp >= 3.5 || reservesDeltaUsdM <= -450) {
    headline = 'Alerta cambiaria en Semana 3: presión sobre brecha y depósitos';
    summary = `La brecha se amplía ${gapDeltaPp >= 0 ? '+' : ''}${gapDeltaPp.toFixed(1)} pp hacia ${projectedGapPct.toFixed(1)}% y las reservas marcan ${reservesDeltaUsdM >= 0 ? '+' : ''}USD ${reservesDeltaUsdM}M. Evaluá intervenir ROFEX o convalidar tasa en segunda vuelta.`;
  } else if (unionConflictDeltaPts >= 6 || streetTensionPct >= 62) {
    headline = 'Pulso callejero caliente: gremios y consumo presionan en Quincena 2';
    summary = `La conflictividad trepa a ${streetTensionPct}% (${unionConflictDeltaPts >= 0 ? '+' : ''}${unionConflictDeltaPts} pts) tras las medidas de Quincena 1. Un Bono Compensatorio o un Mensaje en El Atril pueden contener la calle.`;
  } else if (playerRole === 'economy-minister' && (current.cajaCUT ?? 2.1) < 1.1) {
    headline = 'Tesorería ajustada en Quincena 2: atención a la licitación de cierre';
    summary = `La Caja CUT ($${(current.cajaCUT ?? 2.1).toFixed(2)} B) requiere cuidar el rollover de segunda vuelta para evitar estrés de pagos.`;
  }

  return {
    month: current.month,
    dateLabel: current.dateLabel,
    headline,
    summary,
    gapDeltaPp,
    projectedGapPct,
    depositsDeltaUsdM,
    reservesDeltaUsdM,
    unionConflictDeltaPts,
    streetTensionPct,
    auctionDemandLabel,
    availableBullets: TACTICAL_BULLET_CATALOG,
    selectedBullet: 'none',
  };
}

export function applyTacticalBulletToSnapshot(
  snapshot: MacroSnapshot,
  bulletId: TacticalBulletId
): { updatedSnapshot: MacroSnapshot; notice: string; label: string | null } {
  if (bulletId === 'none') {
    return {
      updatedSnapshot: {
        ...snapshot,
        lastTacticalBulletLabel: null,
      },
      notice: 'Quincena 2 cerrada sin bala táctica adicional.',
      label: null,
    };
  }

  const tc = normalizeTemporalCashState(snapshot.temporalCash, snapshot);
  const spec = TACTICAL_BULLET_CATALOG.find((b) => b.id === bulletId);
  const label = spec?.label ?? 'Ajuste Táctico Q2';

  if (bulletId === 'intervene-rofex-futures') {
    const nextGap = round1(Math.max(0, snapshot.fxGap - 3.2));
    const nextInf = round1(Math.max(0.2, snapshot.monthlyInflation - 0.18));
    const nextRes = Math.round(snapshot.netReservesUsdM + 180);
    const credDelta = snapshot.fxGap > 45 ? -1 : 1;
    const notice = `Bala Táctica Q2 · ${label}: comprimió la brecha (-3,2 pp a ${nextGap.toFixed(1)}%), alivió el IPC (-0,18 pp) y defendió USD 180M en el spot.`;
    return {
      label,
      notice,
      updatedSnapshot: {
        ...snapshot,
        fxGap: nextGap,
        financialFx: Math.round(snapshot.officialFx * (1 + nextGap / 100)),
        monthlyInflation: nextInf,
        netReservesUsdM: nextRes,
        credibility: Math.round(clamp(snapshot.credibility + credDelta, 5, 100, snapshot.credibility)),
        lastTacticalBulletLabel: label,
      },
    };
  }

  if (bulletId === 'validate-second-round-rate') {
    const nextCut = round2(tc.cutCashFlow.cajaCUT + 0.45);
    const nextGap = round1(Math.max(0, snapshot.fxGap - 1.8));
    const nextInf = round1(Math.max(0.2, snapshot.monthlyInflation - 0.12));
    const nextAct = round1(clamp(snapshot.activityIndex - 0.35, 55, 135, snapshot.activityIndex));
    const notice = `Bala Táctica Q2 · ${label}: reforzó la Caja CUT (+$0,45 B a $${nextCut.toFixed(2)} B) y calmó la brecha (-1,8 pp) con ligero costo en actividad (-0,35 pts).`;
    return {
      label,
      notice,
      updatedSnapshot: {
        ...snapshot,
        fxGap: nextGap,
        financialFx: Math.round(snapshot.officialFx * (1 + nextGap / 100)),
        monthlyInflation: nextInf,
        activityIndex: nextAct,
        sectors: {
          ...snapshot.sectors,
          banks: Math.min(100, snapshot.sectors.banks + 3),
        },
        cajaCUT: nextCut,
        temporalCash: {
          ...tc,
          cutCashFlow: {
            ...tc.cutCashFlow,
            cajaCUT: nextCut,
          },
        },
        lastTacticalBulletLabel: label,
      },
    };
  }

  if (bulletId === 'announce-compensatory-bonus') {
    const nextCut = round2(Math.max(0, tc.cutCashFlow.cajaCUT - 0.38));
    const nextAct = round1(clamp(snapshot.activityIndex + 0.45, 55, 135, snapshot.activityIndex));
    const nextTension = Math.max(0, snapshot.politicalTension - 6);
    const nextDeficit = round2(snapshot.treasuryDeficitTrn + 0.22);
    const notice = `Bala Táctica Q2 · ${label}: descomprimió la calle (-10 malestar, -6 tensión) y sostuvo consumo (+0,45 pts) por -$0,38 B de Caja CUT.`;
    return {
      label,
      notice,
      updatedSnapshot: {
        ...snapshot,
        activityIndex: nextAct,
        politicalTension: nextTension,
        treasuryDeficitTrn: nextDeficit,
        ministerModeState: snapshot.ministerModeState
          ? {
              ...snapshot.ministerModeState,
              socialUnrestPct: Math.max(0, snapshot.ministerModeState.socialUnrestPct - 10),
            }
          : snapshot.ministerModeState,
        cajaCUT: nextCut,
        temporalCash: {
          ...tc,
          cutCashFlow: {
            ...tc.cutCashFlow,
            cajaCUT: nextCut,
          },
        },
        lastTacticalBulletLabel: label,
      },
    };
  }

  // 'podium-message'
  const coherent = snapshot.credibility >= 35;
  const credDelta = coherent ? 4 : -2;
  const nextGap = round1(Math.max(0, snapshot.fxGap - (coherent ? 1.2 : 0.2)));
  const nextRem = round1(Math.max(0.5, snapshot.remInflation3m - (coherent ? 0.2 : 0)));
  const notice = coherent
    ? `Bala Táctica Q2 · ${label}: mensaje técnico firme en conferencia de prensa (+4 credibilidad, -1,2 pp brecha, -0,20 pp REM) sin costo fiscal.`
    : `Bala Táctica Q2 · ${label}: el mercado desconfió del discurso por baja credibilidad previa (-2 credibilidad).`;

  return {
    label,
    notice,
    updatedSnapshot: {
      ...snapshot,
      credibility: Math.round(clamp(snapshot.credibility + credDelta, 5, 100, snapshot.credibility)),
      fxGap: nextGap,
      financialFx: Math.round(snapshot.officialFx * (1 + nextGap / 100)),
      remInflation3m: nextRem,
      lastTacticalBulletLabel: label,
    },
  };
}

// ============================================================================
// 2. TENSIÓN REAL BCRA ↔ MINISTRO DE ECONOMÍA (DOCTRINA IA & ARBITRAJE)
// ============================================================================

export const DOCTRINE_LABELS: Record<CounterpartDoctrineId, string> = {
  'ortodoxo-halcon': 'Ortodoxo / Halcón',
  pragmatico: 'Pragmático',
  desarrollista: 'Desarrollista',
  heterodoxo: 'Heterodoxo',
};

const REPLACEMENT_MINISTERS: Record<
  CounterpartDoctrineId,
  {
    name: string;
    profile: 'orthodox-fiscal' | 'pragmatic-emergency' | 'pro-consumption';
    nextDoctrine: CounterpartDoctrineId;
  }
> = {
  'ortodoxo-halcon': {
    name: 'Guillermo Nielsen',
    profile: 'pragmatic-emergency',
    nextDoctrine: 'pragmatico',
  },
  pragmatico: {
    name: 'Roberto Lavagna',
    profile: 'pragmatic-emergency',
    nextDoctrine: 'desarrollista',
  },
  desarrollista: {
    name: 'Carlos Melconian',
    profile: 'orthodox-fiscal',
    nextDoctrine: 'ortodoxo-halcon',
  },
  heterodoxo: {
    name: 'Hernán Lacunza',
    profile: 'pragmatic-emergency',
    nextDoctrine: 'pragmatico',
  },
};

const REPLACEMENT_BCRA_HEADS: Record<
  CounterpartDoctrineId,
  { name: string; aiProfile: AiBcraProfileId; nextDoctrine: CounterpartDoctrineId }
> = {
  'ortodoxo-halcon': {
    name: 'Martín Redrado (BCRA IA)',
    aiProfile: 'gradualista-coordinado',
    nextDoctrine: 'pragmatico',
  },
  pragmatico: {
    name: 'Santiago Bausili (BCRA IA)',
    aiProfile: 'halcon-monetario',
    nextDoctrine: 'ortodoxo-halcon',
  },
  desarrollista: {
    name: 'Guido Sandleris (BCRA IA)',
    aiProfile: 'halcon-monetario',
    nextDoctrine: 'ortodoxo-halcon',
  },
  heterodoxo: {
    name: 'Miguel Pesce (BCRA IA)',
    aiProfile: 'gradualista-coordinado',
    nextDoctrine: 'pragmatico',
  },
};

export function deriveCounterpartDoctrine(snapshot: Partial<MacroSnapshot>): {
  counterpartRole: PlayerRole;
  counterpartName: string;
  counterpartDoctrine: CounterpartDoctrineId;
  counterpartDoctrineLabel: string;
} {
  const playerRole: PlayerRole = snapshot.playerRole ?? 'bcra-president';

  if (playerRole === 'economy-minister') {
    const aiProfile: AiBcraProfileId =
      snapshot.ministerModeState?.aiBcraProfile ?? 'gradualista-coordinado';
    const doctrine: CounterpartDoctrineId =
      aiProfile === 'halcon-monetario'
        ? 'ortodoxo-halcon'
        : aiProfile === 'heterodoxo'
          ? 'heterodoxo'
          : 'pragmatico';
    const name =
      aiProfile === 'halcon-monetario'
        ? 'Presidente BCRA (Halcón)'
        : aiProfile === 'heterodoxo'
          ? 'Presidente BCRA (Heterodoxo)'
          : 'Presidente BCRA (Pragmático)';
    return {
      counterpartRole: 'bcra-president',
      counterpartName: name,
      counterpartDoctrine: doctrine,
      counterpartDoctrineLabel: DOCTRINE_LABELS[doctrine],
    };
  }

  // Player is BCRA President -> AI counterpart is Economy Minister
  const minister = snapshot.minister;
  const profile = minister?.profile ?? 'pragmatic-emergency';
  const name = minister?.name ?? 'Ministro de Economía';
  const isDevName = /frigerio|lavagna|kulfas|desarroll/i.test(
    `${name} ${minister?.mandateSummary ?? ''}`
  );
  const doctrine: CounterpartDoctrineId =
    profile === 'orthodox-fiscal'
      ? 'ortodoxo-halcon'
      : profile === 'pro-consumption'
        ? 'heterodoxo'
        : isDevName
          ? 'desarrollista'
          : 'pragmatico';

  return {
    counterpartRole: 'economy-minister',
    counterpartName: name,
    counterpartDoctrine: doctrine,
    counterpartDoctrineLabel: DOCTRINE_LABELS[doctrine],
  };
}

export function createInitialCounterpartRivalry(
  snapshot: Partial<MacroSnapshot> = {}
): CounterpartRivalryState {
  const derived = deriveCounterpartDoctrine(snapshot);
  const initialAlignment = clamp(snapshot.sectors?.economyMinistry ?? 62, 20, 95, 62);
  const initialFriction = Math.round(clamp(100 - initialAlignment, 5, 60, 28));
  return {
    ...derived,
    alignmentScore: Math.round(initialAlignment),
    frictionScore: initialFriction,
    coordinationDelayTurns: 0,
    warnings: [],
    resignationsTriggered: 0,
    lastArbitrationNotice: null,
  };
}

export function normalizeCounterpartRivalryState(
  raw: Partial<CounterpartRivalryState> | undefined,
  snapshot: Partial<MacroSnapshot> = {}
): CounterpartRivalryState {
  const base = createInitialCounterpartRivalry(snapshot);
  if (!raw) return base;
  if (raw.counterpartRole && raw.counterpartRole !== base.counterpartRole) {
    return base;
  }
  const validDoctrine: CounterpartDoctrineId =
    raw.counterpartDoctrine === 'ortodoxo-halcon' ||
    raw.counterpartDoctrine === 'pragmatico' ||
    raw.counterpartDoctrine === 'desarrollista' ||
    raw.counterpartDoctrine === 'heterodoxo'
      ? raw.counterpartDoctrine
      : base.counterpartDoctrine;

  return {
    counterpartRole: base.counterpartRole,
    counterpartName: raw.counterpartName ? String(raw.counterpartName) : base.counterpartName,
    counterpartDoctrine: validDoctrine,
    counterpartDoctrineLabel: DOCTRINE_LABELS[validDoctrine],
    alignmentScore: Math.round(clamp(raw.alignmentScore ?? base.alignmentScore, 0, 100, base.alignmentScore)),
    frictionScore: Math.round(clamp(raw.frictionScore ?? base.frictionScore, 0, 100, base.frictionScore)),
    coordinationDelayTurns: Math.max(0, Math.min(4, Math.round(raw.coordinationDelayTurns ?? 0))),
    warnings: Array.isArray(raw.warnings) ? raw.warnings.slice(0, 6) : [],
    resignationsTriggered: Math.max(0, Math.round(raw.resignationsTriggered ?? 0)),
    lastArbitrationNotice: raw.lastArbitrationNotice ?? null,
  };
}

export interface CounterpartRivalryTurnInput {
  prev: CounterpartRivalryState;
  prevSnapshot: MacroSnapshot;
  nextMonth: number;
  nextActivityIndex: number;
  nextMonthlyInflation: number;
  nextTreasuryDeficitTrn: number;
  policy: PolicyDecision;
  ministerPolicy?: EconomyMinisterPolicy;
  isPreview?: boolean;
}

export interface CounterpartRivalryTurnResult {
  nextState: CounterpartRivalryState;
  pendingCabinetArbitration: PendingCabinetArbitrationEvent | null;
  countryRiskDeltaBps: number;
  credibilityDeltaPts: number;
  economyMinistryRelationDelta: number;
}

export function evaluateCounterpartRivalryTurn(
  input: CounterpartRivalryTurnInput
): CounterpartRivalryTurnResult {
  const { prev, prevSnapshot, policy } = input;
  const playerRole: PlayerRole = prevSnapshot.playerRole ?? 'bcra-president';
  const doctrine = prev.counterpartDoctrine;
  const m = Math.max(1, input.nextMonth);

  const realSpreadPp = round1(policy.policyRateTna / 12 - input.nextMonthlyInflation);
  const rateHikePp = policy.policyRateTna - prevSnapshot.policyRateTna;

  let frictionDelta = -3; // natural cooling when policies don't clash
  let clashReason = '';
  let warningSeverity: 'advisory' | 'warning' | 'critical' = 'advisory';

  if (playerRole === 'bcra-president') {
    // Player runs BCRA; AI runs Economy Ministry
    if (doctrine === 'heterodoxo' || doctrine === 'desarrollista') {
      if (rateHikePp >= 6 || realSpreadPp >= 2.2 || input.nextActivityIndex < 92) {
        frictionDelta = rateHikePp >= 10 || input.nextActivityIndex < 90 ? 18 : 11;
        warningSeverity = frictionDelta >= 15 ? 'critical' : 'warning';
        clashReason = `Hacienda (${prev.counterpartDoctrineLabel}) protesta por el apretón de tasas (${policy.policyRateTna}% TNA, real +${realSpreadPp.toFixed(1)} pp) que frena crédito y recaudación.`;
      }
    } else if (doctrine === 'ortodoxo-halcon') {
      if (policy.treasuryAssistance || realSpreadPp < -1.0 || policy.crawlingPegRatePct > 5) {
        frictionDelta = policy.treasuryAssistance ? 20 : 12;
        warningSeverity = frictionDelta >= 15 ? 'critical' : 'warning';
        clashReason = `Hacienda (${prev.counterpartDoctrineLabel}) advierte que la emisión monetaria / tasa real negativa (${realSpreadPp.toFixed(1)} pp) socava el ancla fiscal.`;
      }
    } else {
      // Pragmatic Minister objects to extreme shocks either way
      if (input.nextActivityIndex < 88 || policy.treasuryAssistance) {
        frictionDelta = 11;
        warningSeverity = 'warning';
        clashReason = `Hacienda (Pragmático) alerta por desequilibrio extremo entre actividad (${input.nextActivityIndex.toFixed(1)}) y emisión monetaria.`;
      }
    }
  } else {
    // Player runs Economy Ministry; AI runs BCRA
    const reqEmission =
      policy.treasuryAssistance ||
      (input.ministerPolicy?.auctionCutOffSpreadPp ?? 0) <= -2 ||
      input.nextTreasuryDeficitTrn > 0.65;
    if (doctrine === 'ortodoxo-halcon') {
      if (reqEmission) {
        frictionDelta = policy.treasuryAssistance ? 21 : 13;
        warningSeverity = frictionDelta >= 15 ? 'critical' : 'warning';
        clashReason = `El BCRA (${prev.counterpartDoctrineLabel}) rechaza financiar déficit ($${input.nextTreasuryDeficitTrn.toFixed(2)} B) o forzar recortes prematuros de tasa sin ancla fiscal.`;
      }
    } else if (doctrine === 'heterodoxo' || doctrine === 'desarrollista') {
      if (input.nextActivityIndex < 91 && input.nextTreasuryDeficitTrn < -0.5) {
        frictionDelta = 12;
        warningSeverity = 'warning';
        clashReason = `El BCRA (${prev.counterpartDoctrineLabel}) advierte sobreenfriamiento recesivo (Actividad ${input.nextActivityIndex.toFixed(1)}) por ajuste fiscal excesivo.`;
      }
    } else if (input.nextTreasuryDeficitTrn > 0.9 || policy.treasuryAssistance) {
      frictionDelta = 12;
      warningSeverity = 'warning';
      clashReason = `El BCRA (Pragmático) pide corregir el rojo fiscal ($${input.nextTreasuryDeficitTrn.toFixed(2)} B) antes de acompañar con baja de tasas.`;
    }
  }

  let nextFriction = Math.round(clamp(prev.frictionScore + frictionDelta, 0, 100, prev.frictionScore));
  const nextAlignment = Math.round(clamp(100 - nextFriction, 0, 100, 60));

  const nextWarnings: CounterpartWarningItem[] = [...prev.warnings];
  if (clashReason) {
    nextWarnings.unshift({
      id: `rivalry-warn-m${m}`,
      month: m,
      senderRole: prev.counterpartRole,
      senderName: prev.counterpartName,
      doctrine,
      severity: warningSeverity,
      message: clashReason,
      frictionDelta,
    });
  }

  let nextDelay = Math.max(0, prev.coordinationDelayTurns - 1);
  let countryRiskDeltaBps = 0;
  let credibilityDeltaPts = 0;
  let economyMinistryRelationDelta = 0;

  if (nextFriction >= 48 && clashReason) {
    nextDelay = Math.max(nextDelay, nextFriction >= 62 ? 2 : 1);
    countryRiskDeltaBps += 18;
    economyMinistryRelationDelta -= 4;
  } else if (frictionDelta < 0) {
    economyMinistryRelationDelta += 2;
  }

  let pendingCabinetArbitration: PendingCabinetArbitrationEvent | null = null;
  if (nextFriction >= 72 && !input.isPreview) {
    const roleLabel =
      prev.counterpartRole === 'economy-minister'
        ? 'Ministro de Economía'
        : 'Presidente del BCRA';
    pendingCabinetArbitration = {
      id: `cabinet-arb-m${m}`,
      month: m,
      headline: `Conflicto de Gabinete: Choque Abierto con ${roleLabel}`,
      summary: `La fricción doctrinal en la Mesa Económica llegó a ${nextFriction}/100 con ${prev.counterpartName} (${prev.counterpartDoctrineLabel}). Casa Rosada convocó una cumbre de urgencia para arbitrar el rumbo o definir una renuncia.`,
      counterpartName: prev.counterpartName,
      counterpartRoleLabel: roleLabel,
      counterpartDoctrine: doctrine,
      counterpartDoctrineLabel: prev.counterpartDoctrineLabel,
      frictionScore: nextFriction,
      reason:
        clashReason ||
        `Incompatibilidad sostenida entre tu hoja de ruta y la doctrina ${prev.counterpartDoctrineLabel} de ${prev.counterpartName}.`,
    };
    countryRiskDeltaBps += 35;
    credibilityDeltaPts -= 2;
  }

  return {
    nextState: {
      ...prev,
      alignmentScore: nextAlignment,
      frictionScore: nextFriction,
      coordinationDelayTurns: nextDelay,
      warnings: nextWarnings.slice(0, 5),
    },
    pendingCabinetArbitration,
    countryRiskDeltaBps,
    credibilityDeltaPts,
    economyMinistryRelationDelta,
  };
}

export function resolveCabinetArbitrationChoice(
  snapshot: MacroSnapshot,
  choice: CabinetArbitrationChoice
): { updatedSnapshot: MacroSnapshot; executed: boolean; notice: string } {
  const pending = snapshot.pendingCabinetArbitration;
  if (!pending) {
    return {
      updatedSnapshot: snapshot,
      executed: false,
      notice: 'No hay un conflicto de gabinete pendiente de arbitraje presidencial.',
    };
  }

  const prevRivalry = normalizeCounterpartRivalryState(snapshot.counterpartRivalry, snapshot);

  if (choice === 'demand-resignation') {
    const isMinisterCounterpart = prevRivalry.counterpartRole === 'economy-minister';
    let nextName = prevRivalry.counterpartName;
    let nextDoctrine: CounterpartDoctrineId = 'pragmatico';
    let nextMinister = snapshot.minister;
    let nextMinisterModeState = snapshot.ministerModeState;

    if (isMinisterCounterpart) {
      const rep = REPLACEMENT_MINISTERS[prevRivalry.counterpartDoctrine];
      nextName = rep.name;
      nextDoctrine = rep.nextDoctrine;
      if (snapshot.minister) {
        nextMinister = {
          ...snapshot.minister,
          name: rep.name,
          profile: rep.profile,
          profileLabel: DOCTRINE_LABELS[rep.nextDoctrine],
          reshuffleCount: (snapshot.minister.reshuffleCount ?? 0) + 1,
        };
      }
    } else {
      const rep = REPLACEMENT_BCRA_HEADS[prevRivalry.counterpartDoctrine];
      nextName = rep.name;
      nextDoctrine = rep.nextDoctrine;
      if (nextMinisterModeState) {
        nextMinisterModeState = {
          ...nextMinisterModeState,
          aiBcraProfile: rep.aiProfile,
        };
      }
    }

    const notice = `Arbitraje Presidencial: renunció ${prevRivalry.counterpartName} y asumió ${nextName} (${DOCTRINE_LABELS[nextDoctrine]}). Mantenés tu plan económico, pero el mercado cobra el ruido político (-7 credibilidad, +65 pb RP, +3 pp brecha).`;
    const nextGap = round1(snapshot.fxGap + 3.0);

    return {
      executed: true,
      notice,
      updatedSnapshot: {
        ...snapshot,
        pendingCabinetArbitration: null,
        credibility: Math.max(5, snapshot.credibility - 7),
        fxGap: nextGap,
        financialFx: Math.round(snapshot.officialFx * (1 + nextGap / 100)),
        minister: nextMinister,
        ministerModeState: nextMinisterModeState,
        capitalMarkets: snapshot.capitalMarkets
          ? {
              ...snapshot.capitalMarkets,
              countryRiskBps: Math.min(4800, snapshot.capitalMarkets.countryRiskBps + 65),
            }
          : snapshot.capitalMarkets,
        counterpartRivalry: {
          ...prevRivalry,
          counterpartName: nextName,
          counterpartDoctrine: nextDoctrine,
          counterpartDoctrineLabel: DOCTRINE_LABELS[nextDoctrine],
          frictionScore: 22,
          alignmentScore: 78,
          coordinationDelayTurns: 0,
          resignationsTriggered: prevRivalry.resignationsTriggered + 1,
          lastArbitrationNotice: notice,
        },
      },
    };
  }

  if (choice === 'concede-economic-table') {
    const nextFriction = Math.max(15, prevRivalry.frictionScore - 32);
    const notice = `Arbitraje Presidencial: cediste en la Mesa Económica frente a ${prevRivalry.counterpartName}. Se calma el mercado (-15 pb RP) y baja la fricción a ${nextFriction}/100, con ligera tensión interna (+3).`;
    return {
      executed: true,
      notice,
      updatedSnapshot: {
        ...snapshot,
        pendingCabinetArbitration: null,
        politicalTension: Math.min(100, snapshot.politicalTension + 3),
        sectors: {
          ...snapshot.sectors,
          economyMinistry: Math.min(100, snapshot.sectors.economyMinistry + 10),
        },
        capitalMarkets: snapshot.capitalMarkets
          ? {
              ...snapshot.capitalMarkets,
              countryRiskBps: Math.max(250, snapshot.capitalMarkets.countryRiskBps - 15),
            }
          : snapshot.capitalMarkets,
        counterpartRivalry: {
          ...prevRivalry,
          frictionScore: nextFriction,
          alignmentScore: 100 - nextFriction,
          coordinationDelayTurns: 0,
          lastArbitrationNotice: notice,
        },
      },
    };
  }

  // 'freeze-coordination'
  const nextFriction = Math.max(45, prevRivalry.frictionScore - 10);
  const notice = `Arbitraje Presidencial: tregua tensa sin renuncias. La coordinación institucional BCRA–Hacienda queda congelada por 2 turnos (+35 pb RP, -3 credibilidad).`;
  return {
    executed: true,
    notice,
    updatedSnapshot: {
      ...snapshot,
      pendingCabinetArbitration: null,
      credibility: Math.max(5, snapshot.credibility - 3),
      capitalMarkets: snapshot.capitalMarkets
        ? {
            ...snapshot.capitalMarkets,
            countryRiskBps: Math.min(4800, snapshot.capitalMarkets.countryRiskBps + 35),
          }
        : snapshot.capitalMarkets,
      counterpartRivalry: {
        ...prevRivalry,
        frictionScore: nextFriction,
        alignmentScore: 100 - nextFriction,
        coordinationDelayTurns: 2,
        lastArbitrationNotice: notice,
      },
    },
  };
}

// ============================================================================
// 3. MESA DE NEGOCIACIÓN DINÁMICA ("TOMA Y DACA")
// ============================================================================

export const NEGOTIATION_ACTOR_LABELS: Record<NegotiationActorId, string> = {
  'gobernadores-dialoguistas': 'Gobernadores Dialoguistas',
  'bloques-provinciales': 'Bloques Provinciales',
  'staff-fmi': 'Staff del FMI',
  cgt: 'CGT (Central Sindical)',
};

export const COMPENSATION_CHIP_META: Record<
  NegotiationCompensationChip,
  {
    label: string;
    shortLabel: string;
    costHint: string;
    cutCostTrn: number;
    deficitTrn: number;
    reservesTargetUsdM: number;
  }
> = {
  atn: {
    label: 'Aportes del Tesoro Nacional (ATN)',
    shortLabel: 'ATN',
    costHint: '-$0,22 B CUT · respaldo federal rápido',
    cutCostTrn: 0.22,
    deficitTrn: 0.1,
    reservesTargetUsdM: 0,
  },
  'rigi-works': {
    label: 'Obras Estratégicas vía RIGI',
    shortLabel: 'Obras RIGI',
    costHint: 'Bajo costo hoy (-$0,08 B) · retorno inversión T+6',
    cutCostTrn: 0.08,
    deficitTrn: 0.04,
    reservesTargetUsdM: 0,
  },
  'reserve-targets': {
    label: 'Compromiso de Metas de Reservas',
    shortLabel: 'Metas Reservas',
    costHint: 'Cero costo fiscal · exige +USD 450M acumulación',
    cutCostTrn: 0,
    deficitTrn: 0,
    reservesTargetUsdM: 450,
  },
};

function buildActorRedLines(actorId: NegotiationActorId, month: number): NegotiationRedLine[] {
  const actorLabel = NEGOTIATION_ACTOR_LABELS[actorId];

  if (actorId === 'gobernadores-dialoguistas') {
    return [
      {
        id: `rl-gov-1-m${month}`,
        actorId,
        actorLabel,
        title: 'Blindar Coparticipación y Giros Automáticos',
        detail: 'Exigen garantizar transferencias federales sin recortes discrecionales por 6 meses.',
        concessionCostLabel: '-$0,30 B CUT · +$0,14 B déficit',
        concessionCutTrn: 0.3,
        concessionDeficitTrn: 0.14,
        concessionUnrestDelta: -2,
        preferredChip: 'atn',
        stance: 'pending',
      },
      {
        id: `rl-gov-2-m${month}`,
        actorId,
        actorLabel,
        title: 'Reactivación de Rutas y Obra Pública Federal',
        detail: 'Piden cofinanciamiento para corredores logísticos del interior productivo.',
        concessionCostLabel: '-$0,25 B CUT · +$0,12 B déficit',
        concessionCutTrn: 0.25,
        concessionDeficitTrn: 0.12,
        concessionUnrestDelta: -2,
        preferredChip: 'rigi-works',
        stance: 'pending',
      },
      {
        id: `rl-gov-3-m${month}`,
        actorId,
        actorLabel,
        title: 'Tope Regional a Tarifa Eléctrica y Transporte',
        detail: 'Condicionan votos a evitar saltos abruptos en boletos y luz fuera del AMBA.',
        concessionCostLabel: '-$0,20 B CUT · +$0,10 B déficit',
        concessionCutTrn: 0.2,
        concessionDeficitTrn: 0.1,
        concessionUnrestDelta: -3,
        preferredChip: 'atn',
        stance: 'pending',
      },
    ];
  }

  if (actorId === 'bloques-provinciales') {
    return [
      {
        id: `rl-prov-1-m${month}`,
        actorId,
        actorLabel,
        title: 'Cero Suba de Retenciones a Economías Regionales',
        detail: 'Bloques del NOA, Cuyo y Patagonia vetan cualquier incremento impositivo exportador.',
        concessionCostLabel: '-$0,22 B CUT · menor caja export.',
        concessionCutTrn: 0.22,
        concessionDeficitTrn: 0.1,
        concessionUnrestDelta: -2,
        preferredChip: 'rigi-works',
        stance: 'pending',
      },
      {
        id: `rl-prov-2-m${month}`,
        actorId,
        actorLabel,
        title: 'Asistencia a Cajas Previsionales No Transferidas',
        detail: 'Reclaman saldar diferencias mensuales de ANSES con las 13 provincias.',
        concessionCostLabel: '-$0,28 B CUT · +$0,12 B déficit',
        concessionCutTrn: 0.28,
        concessionDeficitTrn: 0.12,
        concessionUnrestDelta: -2,
        preferredChip: 'atn',
        stance: 'pending',
      },
      {
        id: `rl-prov-3-m${month}`,
        actorId,
        actorLabel,
        title: 'Prioridad Minera y Energética en Cuencas Locales',
        detail: 'Exigen regalías claras y proveedores locales en proyectos de litio, cobre y gas.',
        concessionCostLabel: '-$0,14 B CUT · incentivos locales',
        concessionCutTrn: 0.14,
        concessionDeficitTrn: 0.06,
        concessionUnrestDelta: -1,
        preferredChip: 'rigi-works',
        stance: 'pending',
      },
    ];
  }

  if (actorId === 'staff-fmi') {
    return [
      {
        id: `rl-imf-1-m${month}`,
        actorId,
        actorLabel,
        title: 'Emisión Monetaria Cero al Tesoro Nacional',
        detail: 'El Staff exige compromiso escrito de no monetizar déficit fiscal en el trimestre.',
        concessionCostLabel: 'Ancla estricta · sin asistencia BCRA',
        concessionCutTrn: 0,
        concessionDeficitTrn: -0.1,
        concessionUnrestDelta: 3,
        preferredChip: 'reserve-targets',
        stance: 'pending',
      },
      {
        id: `rl-imf-2-m${month}`,
        actorId,
        actorLabel,
        title: 'Piso Estricto de Acumulación de Reservas Netas',
        detail: 'Exigen acelerar compras en el MULC y limitar intervenciones en dólares financieros.',
        concessionCostLabel: 'Tope intervención CCL · +meta USD',
        concessionCutTrn: 0,
        concessionDeficitTrn: 0,
        concessionUnrestDelta: 2,
        preferredChip: 'reserve-targets',
        stance: 'pending',
      },
      {
        id: `rl-imf-3-m${month}`,
        actorId,
        actorLabel,
        title: 'Convergencia Tarifaria y Calidad del Ajuste Fiscal',
        detail: 'Piden reemplazar recortes transitorios por reformas tributarias y tarifarias durables.',
        concessionCostLabel: 'Reducción subsidios · +4 malestar',
        concessionCutTrn: -0.15,
        concessionDeficitTrn: -0.12,
        concessionUnrestDelta: 4,
        preferredChip: 'rigi-works',
        stance: 'pending',
      },
    ];
  }

  // CGT
  return [
    {
      id: `rl-cgt-1-m${month}`,
      actorId,
      actorLabel,
      title: 'Piso Salarial y Homologación Libre de Paritarias',
      detail: 'La central obrera exige no pisar acuerdos paritarios por debajo del IPC proyectado.',
      concessionCostLabel: '-$0,18 B CUT · +inercia salarial',
      concessionCutTrn: 0.18,
      concessionDeficitTrn: 0.08,
      concessionUnrestDelta: -6,
      preferredChip: 'atn',
      stance: 'pending',
    },
    {
      id: `rl-cgt-2-m${month}`,
      actorId,
      actorLabel,
      title: 'Blindaje de Obras Sociales Sindicales',
      detail: 'Rechazan la quita abrupta de aportes y exigen compensación para el sistema solidario.',
      concessionCostLabel: '-$0,22 B CUT · tregua gremial',
      concessionCutTrn: 0.22,
      concessionDeficitTrn: 0.1,
      concessionUnrestDelta: -5,
      preferredChip: 'atn',
      stance: 'pending',
    },
    {
      id: `rl-cgt-3-m${month}`,
      actorId,
      actorLabel,
      title: 'Cláusula de Protección de Empleo Industrial',
      detail: 'Exigen gradualismo en apertura comercial y crédito productivo para PyMEs.',
      concessionCostLabel: '-$0,16 B CUT · alivio productivo',
      concessionCutTrn: 0.16,
      concessionDeficitTrn: 0.07,
      concessionUnrestDelta: -4,
      preferredChip: 'rigi-works',
      stance: 'pending',
    },
  ];
}

export function createNegotiationTable(
  snapshot: MacroSnapshot,
  topicType: NegotiationTopicType,
  opts?: {
    actorId?: NegotiationActorId;
    customTitle?: string;
    sourceProposalId?: string;
  }
): ActiveNegotiationTable {
  const m = Math.max(1, snapshot.month);
  const defaultActor: NegotiationActorId =
    opts?.actorId ??
    (topicType === 'imf-review'
      ? 'staff-fmi'
      : topicType === 'national-budget'
        ? 'gobernadores-dialoguistas'
        : 'bloques-provinciales');

  const actorLabel = NEGOTIATION_ACTOR_LABELS[defaultActor];
  const congressSupport = snapshot.congress?.governingSupportPct ?? 48;
  const baseOdds =
    topicType === 'imf-review'
      ? Math.round(clamp(32 + (snapshot.credibility - 45) * 0.65, 22, 62, 42))
      : Math.round(clamp(28 + (congressSupport - 40) * 0.9, 20, 60, 40));

  const title =
    opts?.customTitle ??
    (topicType === 'imf-review'
      ? 'Revisión Trimestral del Staff del FMI (Desembolso USD 1.200M)'
      : topicType === 'national-budget'
        ? 'Ley de Presupuesto Nacional y Ancla Fiscal Plurianual'
        : 'Ley Crítica de Reformas Estructurales y Modernización');

  const subtitle =
    topicType === 'imf-review'
      ? 'Negociá cara a cara las 3 líneas rojas del Staff para destrabar el giro de divisas y comprimir el Riesgo País.'
      : topicType === 'national-budget'
        ? 'Armá mayorías en el Congreso negociando concesiones directas, ATN u obras RIGI antes de bajar al recinto.'
        : 'Acordá el paquete de reformas frente a las 3 líneas rojas del bloque clave o plantate asumiendo riesgo de caída.';

  const rewardSummary =
    topicType === 'imf-review'
      ? 'Aprobado: +USD 1.200M reservas, -95 pb Riesgo País, +6 credibilidad.'
      : topicType === 'national-budget'
        ? 'Aprobado: -80 pb Riesgo País, +8% respaldo Congreso, +5 credibilidad, orden fiscal.'
        : 'Aprobado: -65 pb Riesgo País, +6 credibilidad, +inversión RIGI T+6 y seguridad jurídica.';

  const failureRiskSummary =
    topicType === 'imf-review'
      ? 'Postergado: desembolso frenado, +85 pb Riesgo País y -5 credibilidad.'
      : 'Caída de la ley: +70 pb Riesgo País, -6 credibilidad y parálisis legislativa.';

  return {
    id: `neg-${topicType}-${defaultActor}-m${m}`,
    topicType,
    title,
    subtitle,
    month: m,
    sourceProposalId: opts?.sourceProposalId,
    actorId: defaultActor,
    actorLabel,
    baseApprovalOddsPct: baseOdds,
    redLines: buildActorRedLines(defaultActor, m),
    rewardSummary,
    failureRiskSummary,
  };
}

export function previewNegotiationOutcome(table: ActiveNegotiationTable): NegotiationPreviewMetrics {
  let odds = table.baseApprovalOddsPct;
  let totalCutCostTrn = 0;
  let totalDeficitDeltaTrn = 0;
  let extraReservesTargetUsdM = 0;
  let rigiWorksCount = 0;
  let standFirmCount = 0;
  let resolvedCount = 0;

  for (const rl of table.redLines) {
    if (rl.stance === 'pending') continue;
    resolvedCount += 1;

    if (rl.stance === 'accept-concession') {
      odds += 22;
      totalCutCostTrn += rl.concessionCutTrn;
      totalDeficitDeltaTrn += rl.concessionDeficitTrn;
    } else if (rl.stance === 'offer-compensation') {
      const chip = rl.chosenChip ?? rl.preferredChip;
      const chipSpec = COMPENSATION_CHIP_META[chip];
      const matchesPreferred = chip === rl.preferredChip;
      odds += matchesPreferred ? 19 : 13;
      totalCutCostTrn += chipSpec.cutCostTrn;
      totalDeficitDeltaTrn += chipSpec.deficitTrn;
      extraReservesTargetUsdM += chipSpec.reservesTargetUsdM;
      if (chip === 'rigi-works') rigiWorksCount += 1;
    } else if (rl.stance === 'stand-firm') {
      odds -= 16;
      standFirmCount += 1;
    }
  }

  const approvalOddsPct = Math.round(clamp(odds, 5, 98, 50));
  const riskTier: NegotiationPreviewMetrics['riskTier'] =
    approvalOddsPct >= 72 ? 'Seguro' : approvalOddsPct >= 48 ? 'Disputado' : 'Riesgo de Caída';

  return {
    approvalOddsPct,
    resolvedCount,
    totalCount: table.redLines.length,
    totalCutCostTrn: round2(totalCutCostTrn),
    totalDeficitDeltaTrn: round2(totalDeficitDeltaTrn),
    extraReservesTargetUsdM,
    rigiWorksCount,
    standFirmCount,
    riskTier,
  };
}

export function resolveNegotiationTable(
  snapshot: MacroSnapshot,
  table: ActiveNegotiationTable
): {
  updatedSnapshot: MacroSnapshot;
  approved: boolean;
  approvalOddsPct: number;
  notice: string;
  record: NegotiationHistoryRecord;
} {
  const preview = previewNegotiationOutcome(table);
  // Deterministic fair resolution threshold: >= 55% succeeds, < 55% fails (clear strategic causality!)
  const approved = preview.approvalOddsPct >= 55;
  const tc = normalizeTemporalCashState(snapshot.temporalCash, snapshot);

  let nextSnap: MacroSnapshot = { ...snapshot };

  if (approved) {
    const nextCut = round2(Math.max(0, tc.cutCashFlow.cajaCUT - Math.max(0, preview.totalCutCostTrn)));
    const nextDeficit = round2(snapshot.treasuryDeficitTrn + preview.totalDeficitDeltaTrn);
    const rpDelta =
      table.topicType === 'imf-review' ? -95 : table.topicType === 'national-budget' ? -80 : -65;
    const credDelta = table.topicType === 'imf-review' ? 6 : 5;
    const reservesAdd = table.topicType === 'imf-review' ? 1200 : 0;
    const unrestDelta = table.redLines.reduce(
      (acc, rl) => acc + (rl.stance === 'accept-concession' ? rl.concessionUnrestDelta : 0),
      0
    );

    nextSnap = {
      ...nextSnap,
      netReservesUsdM: Math.round(nextSnap.netReservesUsdM + reservesAdd),
      grossReservesUsdM:
        typeof nextSnap.grossReservesUsdM === 'number'
          ? Math.round(nextSnap.grossReservesUsdM + reservesAdd)
          : nextSnap.grossReservesUsdM,
      credibility: Math.min(100, nextSnap.credibility + credDelta),
      treasuryDeficitTrn: nextDeficit,
      cajaCUT: nextCut,
      temporalCash: {
        ...tc,
        cutCashFlow: {
          ...tc.cutCashFlow,
          cajaCUT: nextCut,
        },
      },
      capitalMarkets: nextSnap.capitalMarkets
        ? {
            ...nextSnap.capitalMarkets,
            countryRiskBps: Math.max(250, nextSnap.capitalMarkets.countryRiskBps + rpDelta),
          }
        : nextSnap.capitalMarkets,
      congress: nextSnap.congress
        ? {
            ...nextSnap.congress,
            governingSupportPct: Math.min(
              82,
              nextSnap.congress.governingSupportPct + (table.topicType === 'national-budget' ? 8 : 5)
            ),
          }
        : nextSnap.congress,
      ministerModeState: nextSnap.ministerModeState
        ? {
            ...nextSnap.ministerModeState,
            socialUnrestPct: Math.round(
              clamp(nextSnap.ministerModeState.socialUnrestPct + unrestDelta, 0, 100, 35)
            ),
          }
        : nextSnap.ministerModeState,
    };

    if (preview.rigiWorksCount > 0 || table.topicType === 'critical-law') {
      nextSnap = enqueueStructuralDelayedEffects(nextSnap, {
        idPrefix: `neg-${table.topicType}`,
        label: `Acuerdo ${table.actorLabel} (Obras/Reformas)`,
        investmentBonusPts: 0.45 + preview.rigiWorksCount * 0.2,
        potentialGdpBonusPts: 0.35 + preview.rigiWorksCount * 0.15,
        activityBonusPts: 0.35,
        reservesBonusUsdM: 120,
      });
    }
  } else {
    const rpPenalty = table.topicType === 'imf-review' ? 85 : 70;
    const credPenalty = table.topicType === 'imf-review' ? 5 : 6;
    nextSnap = {
      ...nextSnap,
      credibility: Math.max(5, nextSnap.credibility - credPenalty),
      politicalTension: Math.min(100, nextSnap.politicalTension + 6),
      capitalMarkets: nextSnap.capitalMarkets
        ? {
            ...nextSnap.capitalMarkets,
            countryRiskBps: Math.min(4800, nextSnap.capitalMarkets.countryRiskBps + rpPenalty),
          }
        : nextSnap.capitalMarkets,
    };
  }

  const summary = approved
    ? `Acuerdo sellado (${preview.approvalOddsPct}% consenso) con ${table.actorLabel}. ${table.rewardSummary}`
    : `Sin acuerdo (${preview.approvalOddsPct}% consenso) con ${table.actorLabel}: ${table.failureRiskSummary}`;

  const record: NegotiationHistoryRecord = {
    id: `${table.id}-${Date.now()}`,
    month: snapshot.month,
    topicType: table.topicType,
    actorLabel: table.actorLabel,
    title: table.title,
    approved,
    approvalOddsPct: preview.approvalOddsPct,
    summary,
  };

  nextSnap = {
    ...nextSnap,
    negotiationHistory: [record, ...(snapshot.negotiationHistory ?? [])].slice(0, 8),
  };

  return {
    updatedSnapshot: nextSnap,
    approved,
    approvalOddsPct: preview.approvalOddsPct,
    notice: `Mesa "Toma y Daca" · ${summary}`,
    record,
  };
}
