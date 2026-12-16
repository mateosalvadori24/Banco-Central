import type {
  ArcaFxAuditState,
  CrowdingOutState,
  FciCaucionCapPct,
  GranularDelegationConfig,
  InstitutionalCapitalState,
  MacroSnapshot,
  MicrostructureState,
  Milestone,
  OffTheRecordIntelItem,
  OperationalHorizon,
  PolicyDecision,
  ProvincialQuasiCurrencyChoice,
  ProvincialQuasiCurrencyState,
  RofexCurvePoint,
  RofexLongLegLevel,
} from '../simulation/types';
import { applyExecutiveNormativaComA } from './etapa6Engine';

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

function round1(value: number): number {
  return Number(value.toFixed(1));
}

function round2(value: number): number {
  return Number(value.toFixed(2));
}

// ============================================================================
// 0. INITIALIZERS & NORMALIZERS (ZERO-REGRESSION NEUTRAL DEFAULTS)
// ============================================================================

export function createInitialProvincialQuasiCurrency(): ProvincialQuasiCurrencyState {
  return {
    active: false,
    issuingProvinces: [],
    stockPctBase: 0,
    choice: 'pending',
    triggeredMonth: null,
    lastNotice: null,
  };
}

export function normalizeProvincialQuasiCurrency(
  raw?: Partial<ProvincialQuasiCurrencyState> | null
): ProvincialQuasiCurrencyState {
  const base = createInitialProvincialQuasiCurrency();
  if (!raw) return base;
  const choice: ProvincialQuasiCurrencyChoice =
    raw.choice === 'accept-partial-encaje' || raw.choice === 'reject-demonetize'
      ? raw.choice
      : 'pending';
  return {
    active: Boolean(raw.active),
    issuingProvinces: Array.isArray(raw.issuingProvinces) ? raw.issuingProvinces.slice(0, 5) : [],
    stockPctBase: round1(clamp(raw.stockPctBase ?? 0, 0, 18)),
    choice,
    triggeredMonth: typeof raw.triggeredMonth === 'number' ? raw.triggeredMonth : null,
    lastNotice: raw.lastNotice ?? null,
  };
}

export function createInitialCrowdingOut(): CrowdingOutState {
  return {
    privateCreditPctGdp: 10.5,
    highAbsorptionStreak: 0,
    monthlyCreditDeltaPct: 0,
    activityDragPts: 0,
    statusLabel: 'Sano',
    lastNotice: null,
  };
}

export function normalizeCrowdingOut(raw?: Partial<CrowdingOutState> | null): CrowdingOutState {
  const base = createInitialCrowdingOut();
  if (!raw) return base;
  const privateCreditPctGdp = round1(clamp(raw.privateCreditPctGdp ?? base.privateCreditPctGdp, 3.0, 28.0));
  const highAbsorptionStreak = Math.max(0, Math.round(raw.highAbsorptionStreak ?? 0));
  const statusLabel: CrowdingOutState['statusLabel'] =
    privateCreditPctGdp < 7.0 || highAbsorptionStreak >= 4
      ? 'Desintermediación Severa'
      : privateCreditPctGdp < 9.5 || highAbsorptionStreak >= 2
        ? 'En Tensión'
        : 'Sano';
  return {
    privateCreditPctGdp,
    highAbsorptionStreak,
    monthlyCreditDeltaPct: round2(clamp(raw.monthlyCreditDeltaPct ?? 0, -3.5, 3.5)),
    activityDragPts: round2(clamp(raw.activityDragPts ?? 0, -2.5, 1.5)),
    statusLabel,
    lastNotice: raw.lastNotice ?? null,
  };
}

export function createInitialArcaFxAudit(fxGap = 0): ArcaFxAuditState {
  return {
    active: false,
    eligible: fxGap > 35,
    lastRecoveredUsdM: 0,
    lastNotice: null,
  };
}

export function normalizeArcaFxAudit(
  raw?: Partial<ArcaFxAuditState> | null,
  fxGap = 0
): ArcaFxAuditState {
  const eligible = fxGap > 35;
  if (!raw) return createInitialArcaFxAudit(fxGap);
  return {
    active: Boolean(raw.active) && eligible,
    eligible,
    lastRecoveredUsdM: Math.max(0, Math.round(raw.lastRecoveredUsdM ?? 0)),
    lastNotice: raw.lastNotice ?? null,
  };
}

export function createInitialMicrostructure(): MicrostructureState {
  return {
    marketMakersEnabled: false,
    fciCaucionCapPct: 100,
    rofexLongLegIntervention: 'none',
    lastNotice: null,
  };
}

export function normalizeMicrostructure(
  raw?: Partial<MicrostructureState> | null
): MicrostructureState {
  const base = createInitialMicrostructure();
  if (!raw) return base;
  const fciCaucionCapPct: FciCaucionCapPct =
    raw.fciCaucionCapPct === 60 || raw.fciCaucionCapPct === 35 || raw.fciCaucionCapPct === 15
      ? raw.fciCaucionCapPct
      : 100;
  const rofexLongLegIntervention: RofexLongLegLevel =
    raw.rofexLongLegIntervention === 'moderate' || raw.rofexLongLegIntervention === 'strong'
      ? raw.rofexLongLegIntervention
      : 'none';
  return {
    marketMakersEnabled: Boolean(raw.marketMakersEnabled),
    fciCaucionCapPct,
    rofexLongLegIntervention,
    lastNotice: raw.lastNotice ?? null,
  };
}

export function createInitialInstitutionalCapital(credibility = 55): InstitutionalCapitalState {
  const score = Math.round(clamp(56 + credibility * 0.28, 35, 90));
  return {
    score,
    deltaLastTurn: 0,
    boardSupportLost: false,
    statusLabel: score >= 70 ? 'Sólido' : score >= 45 ? 'Estable' : 'Desgastado',
    lastReason: null,
  };
}

export function normalizeInstitutionalCapital(
  raw?: Partial<InstitutionalCapitalState> | null,
  credibility = 55
): InstitutionalCapitalState {
  if (!raw) return createInitialInstitutionalCapital(credibility);
  const score = Math.round(clamp(raw.score ?? 70, 0, 100));
  const boardSupportLost = Boolean(raw.boardSupportLost) && score <= 0;
  const statusLabel: InstitutionalCapitalState['statusLabel'] = boardSupportLost
    ? 'Fractura de Directorio'
    : score >= 70
      ? 'Sólido'
      : score >= 45
        ? 'Estable'
        : 'Desgastado';
  return {
    score,
    deltaLastTurn: Math.round(clamp(raw.deltaLastTurn ?? 0, -40, 25)),
    boardSupportLost,
    statusLabel,
    lastReason: raw.lastReason ?? null,
  };
}

export function createDefaultGranularDelegation(): GranularDelegationConfig {
  return {
    encajes: false,
    blendMulc: false,
    marketMicrostructure: false,
    normativaComA: false,
  };
}

// ============================================================================
// 1. ECONOMÍA REAL, PROVINCIAS Y COMERCIO EXTERIOR
// ============================================================================

export interface ProvincialQuasiCurrencyTurnEffect {
  nextState: ProvincialQuasiCurrencyState;
  inflationDeltaPp: number;
  fxGapDeltaPp: number;
  activityDeltaPts: number;
  ministryDeltaPts: number;
  credibilityDeltaPts: number;
  notice: string | null;
}

const PROVINCIAL_SCRIP_POOL = [
  'La Rioja (Chachos)',
  'Buenos Aires (Patacón II)',
  'Córdoba (Lecor Serie B)',
  'Tucumán (Bocade)',
];

/**
 * Evaluates provincial quasi-currencies trigger & monthly circulation effect.
 * Triggers when fiscal adjustment cuts transfers during severe recession (activity < 92 & tight fiscal balance).
 */
export function evaluateProvincialQuasiCurrencyTurn(
  rawState: ProvincialQuasiCurrencyState | undefined | null,
  params: {
    month: number;
    activityIndex: number;
    treasuryDeficitTrn: number;
    fiscalDisciplineStreak: number;
    isPreview?: boolean;
  }
): ProvincialQuasiCurrencyTurnEffect {
  const prev = normalizeProvincialQuasiCurrency(rawState);

  // If already active, apply monthly circulation effects depending on BCRA resolution
  if (prev.active) {
    if (prev.choice === 'accept-partial-encaje') {
      // Accepted partially in bank encajes: eases provincial recession & tension, weakens monetary quality
      const nextStock = round1(clamp(prev.stockPctBase + 0.6, 1.5, 16.0));
      const faded = params.activityIndex >= 98 && nextStock <= 3.0;
      const nextState: ProvincialQuasiCurrencyState = faded
        ? createInitialProvincialQuasiCurrency()
        : {
            ...prev,
            stockPctBase: nextStock,
            lastNotice: `Cuasi-monedas aceptadas parcialmente en encajes (${nextStock}% Base): alivian tensión provincial (+0,35 Actividad, +2 Hacienda) pero suman +0,25 pp IPC y +1,4 pp brecha.`,
          };
      return {
        nextState,
        inflationDeltaPp: 0.25,
        fxGapDeltaPp: 1.4,
        activityDeltaPts: 0.35,
        ministryDeltaPts: 2,
        credibilityDeltaPts: -1,
        notice: nextState.lastNotice,
      };
    }

    if (prev.choice === 'reject-demonetize') {
      // Rejected: shrinks stock rapidly until demonetized, protecting monetary quality at regional cost
      const nextStock = round1(Math.max(0, prev.stockPctBase - 2.4));
      const cleared = nextStock <= 0.4;
      const nextState: ProvincialQuasiCurrencyState = cleared
        ? {
            ...createInitialProvincialQuasiCurrency(),
            lastNotice:
              'Desmonetización provincial completada: las cuasi-monedas salieron de circulación y el peso recuperó exclusividad legal.',
          }
        : {
            ...prev,
            stockPctBase: nextStock,
            lastNotice: `Proceso de rescate y desmonetización en curso (${nextStock}% Base remanente): preserva credibilidad (+1) con fricción regional (-0,3 Actividad).`,
          };
      return {
        nextState,
        inflationDeltaPp: 0.05,
        fxGapDeltaPp: -0.6,
        activityDeltaPts: cleared ? 0 : -0.3,
        ministryDeltaPts: cleared ? 0 : -1,
        credibilityDeltaPts: 1,
        notice: nextState.lastNotice,
      };
    }

    // Pending (unresolved): velocity jump hurts IPC and brecha while provinces expand issuance
    const nextStock = round1(clamp(prev.stockPctBase + 1.0, 2.5, 18.0));
    const notice = `Cuasi-monedas provinciales sin definición del BCRA (${nextStock}% Base): alteran la velocidad del dinero (+0,4 pp IPC, +1,8 pp brecha).`;
    return {
      nextState: {
        ...prev,
        stockPctBase: nextStock,
        lastNotice: notice,
      },
      inflationDeltaPp: 0.4,
      fxGapDeltaPp: 1.8,
      activityDeltaPts: -0.2,
      ministryDeltaPts: -1,
      credibilityDeltaPts: -1,
      notice,
    };
  }

  // Trigger check: severe recession + tight fiscal transfers (post-month 3 to protect opening grace)
  const severeFiscalRecessionSqueeze =
    !params.isPreview &&
    params.month >= 4 &&
    params.activityIndex < 92 &&
    (params.treasuryDeficitTrn <= 0.15 || params.fiscalDisciplineStreak >= 3);

  if (severeFiscalRecessionSqueeze) {
    const startIdx = params.month % 2;
    const issuingProvinces = PROVINCIAL_SCRIP_POOL.slice(startIdx, startIdx + 2);
    const notice = `Emergencia provincial: el recorte de transferencias en recesión (Actividad ${round1(params.activityIndex)}) disparó la emisión de cuasi-monedas (${issuingProvinces.join(' y ')}). Definí en El Atril si aceptarlas en encajes o exigir su desmonetización.`;
    return {
      nextState: {
        active: true,
        issuingProvinces,
        stockPctBase: 4.2,
        choice: 'pending',
        triggeredMonth: params.month,
        lastNotice: notice,
      },
      inflationDeltaPp: 0.25,
      fxGapDeltaPp: 1.2,
      activityDeltaPts: -0.15,
      ministryDeltaPts: -2,
      credibilityDeltaPts: 0,
      notice,
    };
  }

  return {
    nextState: prev,
    inflationDeltaPp: 0,
    fxGapDeltaPp: 0,
    activityDeltaPts: 0,
    ministryDeltaPts: 0,
    credibilityDeltaPts: 0,
    notice: null,
  };
}

/**
 * Resolves the BCRA Board decision on circulating provincial quasi-currencies.
 */
export function resolveProvincialQuasiCurrencyChoice(
  snapshot: MacroSnapshot,
  choice: Exclude<ProvincialQuasiCurrencyChoice, 'pending'>
): {
  updatedSnapshot: MacroSnapshot;
  notice: string;
  milestone: Milestone;
} {
  const current = normalizeProvincialQuasiCurrency(snapshot.provincialQuasiCurrency);
  if (!current.active) {
    return {
      updatedSnapshot: snapshot,
      notice: 'No hay cuasi-monedas provinciales activas para resolver.',
      milestone: {
        id: `provincial-scrip-noop-m${snapshot.month}`,
        month: snapshot.month,
        dateLabel: snapshot.dateLabel,
        title: 'Cuasi-monedas Provinciales',
        detail: 'Sin circulación activa.',
        category: 'political',
        snapshot: {
          monthlyInflation: snapshot.monthlyInflation,
          netReservesUsdM: snapshot.netReservesUsdM,
          fxGap: snapshot.fxGap,
          activityIndex: snapshot.activityIndex,
          credibility: snapshot.credibility,
          policyRateTna: snapshot.policyRateTna,
          officialFx: snapshot.officialFx,
          financialFx: snapshot.financialFx,
        },
      },
    };
  }

  let credibilityDelta = 0;
  let ministryDelta = 0;
  let activityDelta = 0;
  let fxGapDelta = 0;
  let tensionDelta = 0;
  let notice = '';

  if (choice === 'accept-partial-encaje') {
    credibilityDelta = -4;
    ministryDelta = 6;
    activityDelta = 0.6;
    fxGapDelta = 2.2;
    tensionDelta = -7;
    notice =
      'BCRA aceptó parcialmente cuasi-monedas provinciales en encajes bancarios: alivia tensión regional (+6 Hacienda, +0,6 Actividad) a costa de calidad monetaria (-4 Credibilidad, +2,2 pp brecha).';
  } else {
    credibilityDelta = 3;
    ministryDelta = -5;
    activityDelta = -0.8;
    fxGapDelta = -1.4;
    tensionDelta = 7;
    notice =
      'BCRA rechazó las cuasi-monedas provinciales y exigió su desmonetización: resguarda el monopolio del peso (+3 Credibilidad, -1,4 pp brecha) con fricción política y recesiva (-5 Hacienda, -0,8 Actividad).';
  }

  const nextFxGap = round1(clamp(snapshot.fxGap + fxGapDelta, 0, 280));
  const nextCredibility = Math.round(clamp(snapshot.credibility + credibilityDelta, 0, 100));
  const nextActivity = round1(clamp(snapshot.activityIndex + activityDelta, 60, 130));
  const nextMinistry = Math.round(clamp(snapshot.sectors.economyMinistry + ministryDelta, 0, 100));
  const nextTension = Math.round(clamp(snapshot.politicalTension + tensionDelta, 5, 100));

  const updatedSnapshot: MacroSnapshot = {
    ...snapshot,
    credibility: nextCredibility,
    activityIndex: nextActivity,
    fxGap: nextFxGap,
    financialFx: round1(snapshot.officialFx * (1 + nextFxGap / 100)),
    politicalTension: nextTension,
    sectors: {
      ...snapshot.sectors,
      economyMinistry: nextMinistry,
    },
    provincialQuasiCurrency: {
      ...current,
      choice,
      stockPctBase:
        choice === 'reject-demonetize'
          ? round1(Math.max(1.2, current.stockPctBase * 0.65))
          : current.stockPctBase,
      lastNotice: notice,
    },
  };

  const milestone: Milestone = {
    id: `provincial-scrip-${choice}-m${snapshot.month}`,
    month: snapshot.month,
    dateLabel: snapshot.dateLabel,
    title:
      choice === 'accept-partial-encaje'
        ? 'Cuasi-monedas: Aceptación Parcial en Encajes'
        : 'Cuasi-monedas: Rechazo y Desmonetización',
    detail: notice,
    category: choice === 'reject-demonetize' ? 'positive' : 'political',
    snapshot: {
      monthlyInflation: updatedSnapshot.monthlyInflation,
      netReservesUsdM: updatedSnapshot.netReservesUsdM,
      fxGap: updatedSnapshot.fxGap,
      activityIndex: updatedSnapshot.activityIndex,
      credibility: updatedSnapshot.credibility,
      policyRateTna: updatedSnapshot.policyRateTna,
      officialFx: updatedSnapshot.officialFx,
      financialFx: updatedSnapshot.financialFx,
    },
  };

  return { updatedSnapshot, notice, milestone };
}

/**
 * Evaluates Financial Disintermediation (Crowding-Out):
 * Sustaining high encajes (>=34%) and heavy remunerated absorption (>=1.4x Base) drains private credit (% PBI)
 * and drags down Activity/investment after consecutive months of crowding-out.
 */
export function evaluateCrowdingOutTurn(
  rawState: CrowdingOutState | undefined | null,
  params: {
    reserveRequirementPct: number;
    remuneratedLiabilitiesTrn: number;
    monetaryBaseTrn: number;
    productiveCreditQuotaPct: number;
    realRateDiffPct: number;
    monthlyInflation: number;
    currencyCompetitionEnabled?: boolean;
  }
): {
  nextState: CrowdingOutState;
  activityDragPts: number;
} {
  const prev = normalizeCrowdingOut(rawState);
  const remToBaseRatio = params.remuneratedLiabilitiesTrn / Math.max(1, params.monetaryBaseTrn);
  const highEncajes = params.reserveRequirementPct >= 34;
  const heavyAbsorption = remToBaseRatio >= 1.4;
  const severeCrowdingPressure = highEncajes || (heavyAbsorption && params.reserveRequirementPct >= 28);

  const nextStreak = severeCrowdingPressure ? prev.highAbsorptionStreak + 1 : Math.max(0, prev.highAbsorptionStreak - 1);

  let deltaPct = 0;
  if (highEncajes) {
    deltaPct -= 0.25 + (params.reserveRequirementPct - 34) * 0.035;
  } else if (params.reserveRequirementPct <= 24) {
    deltaPct += 0.22;
  }

  if (heavyAbsorption) {
    deltaPct -= Math.min(0.55, (remToBaseRatio - 1.4) * 0.25);
  } else if (remToBaseRatio < 0.9) {
    deltaPct += 0.25;
  }

  if (params.productiveCreditQuotaPct > 0) {
    deltaPct += params.productiveCreditQuotaPct * 0.025;
  }
  if (params.monthlyInflation <= 2.5 && params.realRateDiffPct >= 0 && params.realRateDiffPct <= 2.5) {
    deltaPct += 0.25;
  } else if (params.realRateDiffPct > 4.5) {
    deltaPct -= 0.2;
  }
  if (params.currencyCompetitionEnabled && params.monthlyInflation <= 3.5) {
    deltaPct += 0.15;
  }

  const nextCredit = round1(clamp(prev.privateCreditPctGdp + deltaPct, 3.0, 28.0));
  const actualDelta = round2(nextCredit - prev.privateCreditPctGdp);

  // Sustained crowding-out drag kicks in once streak >= 2 (or credit drops below 7.5% PBI)
  let activityDragPts = 0;
  if (nextStreak >= 2 || nextCredit < 7.5) {
    const streakFactor = Math.max(0, nextStreak - 1) * 0.22;
    const creditGapFactor = nextCredit < 8.5 ? (8.5 - nextCredit) * 0.16 : 0;
    activityDragPts = -round2(clamp(streakFactor + creditGapFactor, 0.15, 1.15));
  } else if (nextCredit >= 14.0 && actualDelta > 0) {
    activityDragPts = round2(Math.min(0.45, (nextCredit - 13.0) * 0.08));
  }

  const statusLabel: CrowdingOutState['statusLabel'] =
    nextCredit < 7.0 || nextStreak >= 4
      ? 'Desintermediación Severa'
      : nextCredit < 9.5 || nextStreak >= 2
        ? 'En Tensión'
        : 'Sano';

  const lastNotice =
    activityDragPts < -0.25
      ? `Crowding-Out activo (${nextCredit}% PBI · ${nextStreak}m absorción elevada): la sequía de crédito privado resta ${Math.abs(activityDragPts).toFixed(2)} pts a la Actividad.`
      : activityDragPts > 0.1
        ? `Profundización crediticia (${nextCredit}% PBI): el crédito productivo impulsa +${activityDragPts.toFixed(2)} pts de Actividad.`
        : null;

  return {
    nextState: {
      privateCreditPctGdp: nextCredit,
      highAbsorptionStreak: nextStreak,
      monthlyCreditDeltaPct: actualDelta,
      activityDragPts,
      statusLabel,
      lastNotice,
    },
    activityDragPts,
  };
}

/**
 * Evaluates Joint BCRA / Aduana / ARCA FX Audits (enabled only when fxGap > 35%).
 * Recovers retained USD from export under-invoicing / import over-invoicing at customs delay & exporter friction cost.
 */
export function evaluateArcaFxAuditTurn(
  rawState: ArcaFxAuditState | undefined | null,
  fxGap: number
): {
  nextState: ArcaFxAuditState;
  reservesDeltaUsdM: number;
  activityDeltaPts: number;
  exportersDeltaPts: number;
  fxGapDeltaPp: number;
  notice: string | null;
} {
  const prev = normalizeArcaFxAudit(rawState, fxGap);
  const eligible = fxGap > 35;

  if (!eligible || !prev.active) {
    return {
      nextState: {
        active: false,
        eligible,
        lastRecoveredUsdM: 0,
        lastNotice:
          rawState?.active && !eligible
            ? 'Brecha por debajo del 35%: los operativos cambiarios BCRA/Aduana/ARCA se desactivaron automáticamente.'
            : prev.lastNotice,
      },
      reservesDeltaUsdM: 0,
      activityDeltaPts: 0,
      exportersDeltaPts: 0,
      fxGapDeltaPp: 0,
      notice: null,
    };
  }

  // Scale USD recovery between 260M and 420M depending on gap width above 35%
  const recoveredUsdM = Math.round(clamp(260 + (fxGap - 35) * 4.5, 260, 420));
  const notice = `Auditoría Cambiaria BCRA/Aduana/ARCA: recuperó +USD ${recoveredUsdM}M retenidos por sub/sobrefacturación (-0,35 Actividad por demoras aduaneras, -4 Exportadores).`;

  return {
    nextState: {
      active: true,
      eligible: true,
      lastRecoveredUsdM: recoveredUsdM,
      lastNotice: notice,
    },
    reservesDeltaUsdM: recoveredUsdM,
    activityDeltaPts: -0.35,
    exportersDeltaPts: -4,
    fxGapDeltaPp: -0.9,
    notice,
  };
}

// ============================================================================
// 2. MICROESTRUCTURA FINANCIERA Y CURVA IMPLÍCITA ROFEX (1M / 3M / 6M)
// ============================================================================

export interface MicrostructureTurnEffect {
  nextState: MicrostructureState;
  countryRiskDeltaBps: number;
  fxGapDeltaPp: number;
  remDeltaPp: number;
  banksDeltaPts: number;
  activityDeltaPts: number;
  contingentBaseEmissionTrn: number;
  /** Share of M+1 Letras wall shifted organically to M+3/M+4 when FCI 1D cauciones are capped */
  maturityWallReliefRatio: number;
  notice: string | null;
}

/**
 * Evaluates monthly macroeconomic effects of Market Makers, FCI/Cauciones Cap, and ROFEX Long-Leg Intervention.
 * At neutral defaults (marketMakersEnabled=false, fciCaucionCapPct=100, rofexLongLegIntervention='none'),
 * returns exact 0 deltas (100% zero regression).
 */
export function evaluateMicrostructureTurn(
  rawState: MicrostructureState | undefined | null,
  params: {
    officialDevalPct: number;
    crawlingPegRatePct: number;
    fxGap: number;
    bankRunActive: boolean;
  }
): MicrostructureTurnEffect {
  const state = normalizeMicrostructure(rawState);
  let countryRiskDeltaBps = 0;
  let fxGapDeltaPp = 0;
  let remDeltaPp = 0;
  let banksDeltaPts = 0;
  let activityDeltaPts = 0;
  let contingentBaseEmissionTrn = 0;
  let maturityWallReliefRatio = 0;
  const notes: string[] = [];

  // a) Creadores de Mercado (Market Makers)
  if (state.marketMakersEnabled) {
    countryRiskDeltaBps -= 35;
    fxGapDeltaPp -= 0.7;
    banksDeltaPts += params.bankRunActive ? -2 : 2;
    if (params.bankRunActive) {
      contingentBaseEmissionTrn += 0.35;
      notes.push('Market Makers activaron línea intradiaria ante corrida (+$0,35 B Base)');
    } else {
      notes.push('Market Makers activos (-35 pb EMBI, +2 Bancos, menor volatilidad secundaria)');
    }
  }

  // b) Regulación de FCI y Cauciones Bursátiles 1D (100% = sin tope)
  if (state.fciCaucionCapPct < 100) {
    if (state.fciCaucionCapPct === 60) {
      maturityWallReliefRatio = 0.08;
      fxGapDeltaPp -= 0.5;
      banksDeltaPts -= 1;
      activityDeltaPts -= 0.1;
      notes.push('Tope FCI Cauciones 60% (estira plazo liquidez, -0,5 pp brecha)');
    } else if (state.fciCaucionCapPct === 35) {
      maturityWallReliefRatio = 0.16;
      fxGapDeltaPp -= 1.1;
      banksDeltaPts -= 2;
      activityDeltaPts -= 0.25;
      notes.push('Tope FCI Cauciones 35% (descomprime muro M+1, -1,1 pp brecha)');
    } else if (state.fciCaucionCapPct === 15) {
      maturityWallReliefRatio = 0.24;
      fxGapDeltaPp -= 1.7;
      banksDeltaPts -= 4;
      activityDeltaPts -= 0.4;
      notes.push('Tope FCI Cauciones 15% (máximo alargue de duration, fricción bancos/fintech)');
    }
  }

  // c) Intervención Quirúrgica en Tramo Largo ROFEX (3M–6M) sin gasto de reservas Spot
  if (state.rofexLongLegIntervention !== 'none') {
    const isStrong = state.rofexLongLegIntervention === 'strong';
    remDeltaPp -= isStrong ? 0.55 : 0.25;
    fxGapDeltaPp -= isStrong ? 1.9 : 0.9;
    // Contingent peso settlement cost only if official devaluation jumps significantly above crawling expectation
    const devalSurprisePp = Math.max(0, params.officialDevalPct - Math.max(2.5, params.crawlingPegRatePct + 1.8));
    if (devalSurprisePp > 0.5) {
      const lossTrn = round2(clamp(devalSurprisePp * (isStrong ? 0.16 : 0.08), 0.15, isStrong ? 1.4 : 0.7));
      contingentBaseEmissionTrn = round2(contingentBaseEmissionTrn + lossTrn);
      notes.push(`ROFEX Tramo Largo (${isStrong ? 'Fuerte' : 'Moderada'}) liquidó quebranto contingente +$${lossTrn.toFixed(2)} B`);
    } else {
      notes.push(`ROFEX 3M–6M (${isStrong ? 'Fuerte' : 'Moderada'}): ancla curva forward sin gastar USD Spot`);
    }
  }

  const notice = notes.length > 0 ? `Microestructura: ${notes.join(' · ')}.` : null;

  return {
    nextState: {
      ...state,
      lastNotice: notice ?? state.lastNotice,
    },
    countryRiskDeltaBps,
    fxGapDeltaPp: round1(fxGapDeltaPp),
    remDeltaPp: round2(remDeltaPp),
    banksDeltaPts,
    activityDeltaPts: round2(activityDeltaPts),
    contingentBaseEmissionTrn: round2(contingentBaseEmissionTrn),
    maturityWallReliefRatio,
    notice,
  };
}

/**
 * Builds the 1M, 3M, and 6M ROFEX implied monthly devaluation curve vs. Official Crawling Peg.
 */
export function buildRofexImpliedCurve(
  snapshot: MacroSnapshot,
  policy: Pick<PolicyDecision, 'crawlingPegRatePct' | 'rofexIntervention'>
): RofexCurvePoint[] {
  const micro = normalizeMicrostructure(snapshot.microstructure);
  const officialCrawl = round1(
    snapshot.irreversibleRegime === 'full-dollarization' || snapshot.currencyBoardActive
      ? 0
      : clamp(
          snapshot.nominalAnchor?.regime === 'fx-bands'
            ? snapshot.nominalAnchor.bandCrawlingPct ?? policy.crawlingPegRatePct
            : policy.crawlingPegRatePct,
          0,
          15
        )
  );

  // Market devaluation stress driven by FX gap, REM expectations, negative reserves, and low credibility
  const gapStress = Math.max(0, snapshot.fxGap - 8) * 0.075;
  const remGapStress = Math.max(0, snapshot.remInflation3m - officialCrawl) * 0.35;
  const reservesStress = snapshot.netReservesUsdM < 0 ? Math.min(2.8, Math.abs(snapshot.netReservesUsdM) / 3500) : 0;
  const credDiscount = Math.max(0, (snapshot.credibility - 55) * 0.03);

  const shortRofexSuppression =
    policy.rofexIntervention === 'high'
      ? 1.15
      : policy.rofexIntervention === 'medium'
        ? 0.65
        : policy.rofexIntervention === 'low'
          ? 0.3
          : 0;

  const longLegSuppression =
    micro.rofexLongLegIntervention === 'strong'
      ? 1.6
      : micro.rofexLongLegIntervention === 'moderate'
        ? 0.85
        : 0;

  const base1M = clamp(
    officialCrawl + gapStress * 0.45 + remGapStress * 0.4 + reservesStress * 0.35 - credDiscount - shortRofexSuppression,
    0.1,
    24
  );
  const base3M = clamp(
    officialCrawl + gapStress * 0.85 + remGapStress * 0.72 + reservesStress * 0.65 - credDiscount * 0.8 - shortRofexSuppression * 0.4 - longLegSuppression * 0.85,
    0.1,
    28
  );
  const base6M = clamp(
    officialCrawl + gapStress * 1.15 + remGapStress * 0.95 + reservesStress * 0.9 - credDiscount * 0.6 - longLegSuppression * 1.15,
    0.1,
    32
  );

  const rawPoints: Array<{ tenorLabel: '1M' | '3M' | '6M'; implied: number }> = [
    { tenorLabel: '1M', implied: round1(base1M) },
    { tenorLabel: '3M', implied: round1(base3M) },
    { tenorLabel: '6M', implied: round1(base6M) },
  ];

  return rawPoints.map((pt) => ({
    tenorLabel: pt.tenorLabel,
    impliedMonthlyDevalPct: pt.implied,
    officialCrawlingPct: officialCrawl,
    spreadPp: round1(pt.implied - officialCrawl),
  }));
}

// ============================================================================
// 3. INTELIGENCIA "OFF THE RECORD" EN LA CITY Y CAPITAL INSTITUCIONAL
// ============================================================================

/**
 * Generates 2–3 deterministic, contextual confidential intelligence leaks before each month closes
 * so the player can anticipate upcoming pressures (offshore unwinds, Treasury advances, CGT, provinces).
 */
export function generateOffTheRecordIntel(snapshot: MacroSnapshot): OffTheRecordIntelItem[] {
  const items: OffTheRecordIntelItem[] = [];
  const m = snapshot.month;

  // 1. Offshore / Trading Desk FX or Carry Trade leak
  if (snapshot.fxGap >= 30 || snapshot.netReservesUsdM < 0) {
    items.push({
      id: `intel-desk-m${m}`,
      source: 'Mesa Wall Street / Fondos Offshore',
      category: 'mesa-externa',
      headline:
        snapshot.fxGap >= 45
          ? 'Fondos del exterior preparan desarme de carry trade en Bonos CER/LECAP'
          : 'Bancos internacionales testean el techo del CCL ante reservas netas ajustadas',
      hint:
        snapshot.fxGap > 35
          ? 'Considerá activar Auditorías ARCA, tope a FCI en cauciones 1D o intervención quirúrgica ROFEX 3M–6M.'
          : 'Una tasa real positiva y señalización creíble frenan la salida hacia contado con liqui.',
      urgency: snapshot.fxGap >= 45 ? 'critical' : 'warning',
    });
  } else {
    items.push({
      id: `intel-desk-m${m}`,
      source: 'Mesa de Dinero · Microcentro',
      category: 'mesa-externa',
      headline: 'Inversores institucionales observan compresión de brecha y rotación a tramos largos',
      hint:
        snapshot.microstructure?.marketMakersEnabled
          ? 'Los Market Makers consolidan liquidez secundaria; margen para estirar plazos sin subir TNA.'
          : 'Designar Creadores de Mercado puede comprimir el Riesgo País y bajar volatilidad en licitaciones.',
      urgency: 'info',
    });
  }

  // 2. Treasury / Palacio de Hacienda / Provincial Fiscal leak
  if (snapshot.provincialQuasiCurrency?.active) {
    items.push({
      id: `intel-prov-m${m}`,
      source: 'Casa de Gobierno / Gobernadores',
      category: 'provincias',
      headline: `Gobernadores presionan por cupo de encaje para ${snapshot.provincialQuasiCurrency.issuingProvinces.join(' y ')}`,
      hint: 'Definí la postura del Directorio en El Atril para acotar el salto de velocidad monetaria.',
      urgency: 'critical',
    });
  } else if (snapshot.activityIndex < 94 && snapshot.treasuryDeficitTrn <= 0.4) {
    items.push({
      id: `intel-prov-m${m}`,
      source: 'Despacho de Hacienda Provincial',
      category: 'provincias',
      headline: 'Rumores de emisión de bonos provinciales si la recesión perfora 92 pts con ajuste fiscal',
      hint: 'Monitoreá el Crédito Privado (% PBI) y el sesgo de actividad para evitar cuasi-monedas.',
      urgency: 'warning',
    });
  } else if (snapshot.treasuryDeficitTrn > 1.0) {
    items.push({
      id: `intel-hacienda-m${m}`,
      source: 'Pasillos del Palacio de Hacienda',
      category: 'hacienda',
      headline: `El Tesoro evalúa solicitar adelantos transitorios por déficit de $${snapshot.treasuryDeficitTrn.toFixed(2)} B`,
      hint: 'Sostener emisión cero o coordinar integración de encajes con bonos protege el ancla nominal.',
      urgency: snapshot.treasuryDeficitTrn > 2.0 ? 'critical' : 'warning',
    });
  } else {
    items.push({
      id: `intel-hacienda-m${m}`,
      source: 'Secretaría de Finanzas · Off the Record',
      category: 'hacienda',
      headline: 'Hacienda proyecta consolidar colchón en Cuenta del Tesoro si se mantiene la disciplina',
      hint: 'Aprovechá el orden fiscal para recomponer reservas netas y limpiar Letras Intransferibles.',
      urgency: 'info',
    });
  }

  // 3. Union / Banking / Crowding-Out / Agro leak
  const unionTension = snapshot.unionTariff?.unionTension ?? 35;
  const crowding = normalizeCrowdingOut(snapshot.crowdingOut);
  if (unionTension >= 60 || snapshot.monthlyInflation >= 6.0) {
    items.push({
      id: `intel-union-m${m}`,
      source: 'Cúpula CGT / Gremios Industriales',
      category: 'gremios',
      headline: 'Sindicatos negocian cláusulas gatillo más cortas frente a la pérdida de salario real',
      hint: 'Anclar la inflación REM y evitar shocks abruptos de tarifas modera la inercia paritaria.',
      urgency: unionTension >= 75 ? 'critical' : 'warning',
    });
  } else if (crowding.highAbsorptionStreak >= 2 || crowding.privateCreditPctGdp < 9.0) {
    items.push({
      id: `intel-credit-m${m}`,
      source: 'Directorio ADEBA / Cámaras PyME',
      category: 'bancos',
      headline: `Alerta de desintermediación: crédito al sector privado cayó a ${crowding.privateCreditPctGdp.toFixed(1)}% del PBI`,
      hint: 'Reducir encajes o habilitar cupo de crédito PyME evita que el crowding-out frene la actividad.',
      urgency: 'warning',
    });
  } else {
    const calendarMonth = ((m - 1) % 12) + 1;
    const isPreHarvest = calendarMonth >= 2 && calendarMonth <= 5;
    items.push({
      id: `intel-agro-m${m}`,
      source: 'Bolsa de Comercio de Rosario · Exportadores',
      category: 'agro',
      headline: isPreHarvest
        ? 'Cosecha gruesa en puertas: cerealeras definen ritmo de liquidación según brecha y MULC'
        : 'Complejo agroexportador ajusta ventas a la espera de señales sobre ITCRM y retenciones',
      hint: isPreHarvest
        ? 'Un Blend exportador competitivo y baja brecha maximizan la acumulación de reservas netas.'
        : 'Evitar atraso cambiario severo (ITCRM < 80) sostiene el flujo de divisas fuera de temporada.',
      urgency: 'info',
    });
  }

  return items.slice(0, 3);
}

/**
 * Evaluates Presidential Institutional Capital / Temple (0..100).
 * Erodes on abrupt policy swings, broken anchors, or clashes with Economy Ministry / Congress;
 * regenerates on consecutive target hits and consistent execution.
 * If it hits 0 during a currency or bank run, Board support collapses (`boardSupportLost = true`).
 */
export function evaluateInstitutionalCapitalTurn(
  rawState: InstitutionalCapitalState | undefined | null,
  params: {
    credibility: number;
    tnaJump: number;
    encajeJump: number;
    anchorBreach: boolean;
    anchorSwitched: boolean;
    ministryHealth: number;
    congressSupportPct: number;
    inflationTargetHit: boolean;
    consistencyStreak: number;
    fxGap: number;
    bankRunActive: boolean;
    currencyRunTriggered: boolean;
  }
): InstitutionalCapitalState {
  const prev = normalizeInstitutionalCapital(rawState, params.credibility);
  let delta = 0;
  const reasons: string[] = [];

  // Erosion: abrupt policy swings
  if (params.tnaJump >= 20) {
    delta -= 6;
    reasons.push('viraje brusco de TNA');
  } else if (params.tnaJump >= 12) {
    delta -= 3;
    reasons.push('salto táctico de tasa');
  }

  if (params.encajeJump >= 10) {
    delta -= 5;
    reasons.push('cambio abrupto de encajes');
  }

  if (params.anchorBreach) {
    delta -= 7;
    reasons.push('incumplimiento del ancla nominal');
  }

  if (params.anchorSwitched) {
    delta -= 6;
    reasons.push('cambio de régimen nominal');
  }

  // Political & institutional friction
  if (params.ministryHealth < 25) {
    delta -= 5;
    reasons.push('choque abierto con Hacienda');
  } else if (params.ministryHealth < 40) {
    delta -= 2;
    reasons.push('fricción con Hacienda');
  }

  if (params.congressSupportPct < 36) {
    delta -= 3;
    reasons.push('minoría hostil en el Congreso');
  }

  // Regeneration: hitting targets and sustaining consistency
  if (params.inflationTargetHit && !params.anchorBreach) {
    delta += 3;
    reasons.push('cumplimiento de meta IPC');
  }
  if (params.consistencyStreak >= 3 && !params.anchorBreach && params.tnaJump < 10) {
    delta += 3;
    reasons.push('consistencia técnica sostenida');
  }
  if (params.ministryHealth >= 65 && params.congressSupportPct >= 48) {
    delta += 2;
    reasons.push('respaldo político e institucional');
  }

  const nextScore = Math.round(clamp(prev.score + delta, 0, 100));
  const inRun = params.bankRunActive || params.currencyRunTriggered || params.fxGap >= 45;
  const boardSupportLost = nextScore <= 0 && inRun;

  const statusLabel: InstitutionalCapitalState['statusLabel'] = boardSupportLost
    ? 'Fractura de Directorio'
    : nextScore >= 70
      ? 'Sólido'
      : nextScore >= 45
        ? 'Estable'
        : 'Desgastado';

  const lastReason = boardSupportLost
    ? 'El Capital Institucional cayó a 0% en plena corrida: el Directorio retiró su respaldo al Presidente.'
    : reasons.length > 0
      ? `${delta >= 0 ? '+' : ''}${delta} pts (${reasons.slice(0, 2).join(', ')})`
      : 'Respaldo institucional estable.';

  return {
    score: nextScore,
    deltaLastTurn: delta,
    boardSupportLost,
    statusLabel,
    lastReason,
  };
}

// ============================================================================
// 4. ORDENAMIENTO POR HORIZONTES Y DELEGACIÓN GRANULAR (DIRECTORIO TÉCNICO)
// ============================================================================

export interface HorizonAlertSummary {
  horizon: Exclude<OperationalHorizon, 'all'>;
  hasAlert: boolean;
  badgeText: string | null;
  reason: string | null;
}

/**
 * Computes conditional alert badges per operational horizon so visual badges appear
 * ONLY when a deadline expires or a critical opportunity/risk arises.
 */
export function computeHorizonAlerts(
  snapshot: MacroSnapshot
): Record<Exclude<OperationalHorizon, 'all'>, HorizonAlertSummary> {
  const m1Share =
    snapshot.maturityWall && snapshot.maturityWall.bucketsTrn.reduce((a, b) => a + b, 0) > 0
      ? (snapshot.maturityWall.bucketsTrn[0] /
          snapshot.maturityWall.bucketsTrn.reduce((a, b) => a + b, 0)) *
        100
      : 0;

  // Monthly horizon alerts: FX gap > 35% (ARCA audit unlocked), band broken, or severe rate lag
  const arcaUnlocked = snapshot.fxGap > 35 && !snapshot.arcaFxAudit?.active;
  const bandBroken = Boolean(snapshot.nominalAnchor?.bandBroken);
  const monthlyAlert = arcaUnlocked || bandBroken;
  const monthlyReason = bandBroken
    ? 'Techo de banda FX perforado'
    : arcaUnlocked
      ? 'Brecha > 35%: Auditorías ARCA habilitadas'
      : null;

  // Quarterly horizon alerts: maturity wall > 40%, crowding-out severe, or provincial scrip pending
  const wallAlert = m1Share >= 40;
  const crowdingSevere = (snapshot.crowdingOut?.highAbsorptionStreak ?? 0) >= 3;
  const quarterlyAlert = wallAlert || crowdingSevere;
  const quarterlyReason = wallAlert
    ? `Muro M+1 en ${Math.round(m1Share)}% (estirar plazos / tope FCI)`
    : crowdingSevere
      ? 'Crowding-Out severo en crédito privado'
      : null;

  // Structural horizon alerts: provincial quasi-currencies active, institutional capital low, or cepo exit opportunity
  const scripPending = Boolean(
    snapshot.provincialQuasiCurrency?.active &&
      snapshot.provincialQuasiCurrency.choice === 'pending'
  );
  const lowTemple = (snapshot.institutionalCapital?.score ?? 70) <= 25;
  const cepoCount =
    (snapshot.cepoLayers.importQuotas ? 1 : 0) +
    (snapshot.cepoLayers.financialDollarIntervention ? 1 : 0) +
    (snapshot.cepoLayers.retailSavingsRestriction ? 1 : 0);
  const cleanExitWindow = cepoCount > 0 && snapshot.netReservesUsdM >= 5000 && snapshot.fxGap <= 15;
  const structuralAlert = scripPending || lowTemple || cleanExitWindow;
  const structuralReason = scripPending
    ? 'Cuasi-monedas provinciales pendientes de definición'
    : lowTemple
      ? 'Temple Presidencial crítico (≤25%)'
      : cleanExitWindow
        ? 'Ventana óptima para salida ordenada del cepo'
        : null;

  return {
    monthly: {
      horizon: 'monthly',
      hasAlert: monthlyAlert,
      badgeText: monthlyAlert ? '!' : null,
      reason: monthlyReason,
    },
    quarterly: {
      horizon: 'quarterly',
      hasAlert: quarterlyAlert,
      badgeText: quarterlyAlert ? '!' : null,
      reason: quarterlyReason,
    },
    structural: {
      horizon: 'structural',
      hasAlert: structuralAlert,
      badgeText: structuralAlert ? '!' : null,
      reason: structuralReason,
    },
  };
}

/**
 * Auto-calibrates Etapa 7 microstructure & ARCA audits when playing in Modo Ejecutivo
 * or when the `marketMicrostructure` block is delegated to the Technical Board.
 */
export function computeAutopilotMicrostructure(current: MacroSnapshot): {
  microstructure: MicrostructureState;
  arcaFxAudit: ArcaFxAuditState;
} {
  const marketMakersEnabled = current.credibility >= 40 || (current.capitalMarkets?.countryRiskBps ?? 1200) >= 1100;
  const fciCaucionCapPct: FciCaucionCapPct =
    current.fxGap >= 45 ? 35 : current.fxGap >= 25 ? 60 : 100;
  const rofexLongLegIntervention: RofexLongLegLevel =
    current.fxGap >= 40 ? 'moderate' : 'none';
  const arcaEligible = current.fxGap > 35;

  return {
    microstructure: {
      marketMakersEnabled,
      fciCaucionCapPct,
      rofexLongLegIntervention,
      lastNotice: 'Directorio Técnico calibró Microestructura (Market Makers, FCI y ROFEX largo).',
    },
    arcaFxAudit: {
      active: arcaEligible && current.netReservesUsdM < 2000,
      eligible: arcaEligible,
      lastRecoveredUsdM: current.arcaFxAudit?.lastRecoveredUsdM ?? 0,
      lastNotice:
        arcaEligible && current.netReservesUsdM < 2000
          ? 'Directorio Técnico activó Auditorías ARCA ante brecha > 35%.'
          : current.arcaFxAudit?.lastNotice ?? null,
    },
  };
}

/**
 * Applies per-block Technical Board autopilot delegation in `Modo Técnico Full`
 * while preserving manual player control over all non-delegated levers.
 */
export function applyGranularDelegation(
  current: MacroSnapshot,
  policy: PolicyDecision,
  delegation: GranularDelegationConfig
): {
  effectiveSnapshot: MacroSnapshot;
  effectivePolicy: PolicyDecision;
  delegatedBlocks: string[];
} {
  let effectiveSnapshot = current;
  let effectivePolicy = { ...policy };
  const delegatedBlocks: string[] = [];

  if (delegation.encajes) {
    const autoEncaje =
      current.monthlyInflation >= 8 ? 34 : current.monthlyInflation >= 4.5 ? 28 : 22;
    const autoSight = Math.min(55, Math.round(autoEncaje * 1.15));
    const autoTerm = Math.max(12, Math.round(autoEncaje * 0.72));
    const autoUsd = current.netReservesUsdM < 0 ? 30 : 25;
    effectivePolicy = {
      ...effectivePolicy,
      reserveRequirementPct: autoEncaje,
      encajePesoSightPct: autoSight,
      encajePesoTermPct: autoTerm,
      encajeUsdPct: autoUsd,
      pgnmLimitPct: current.fxGap >= 35 ? 10 : 20,
    };
    delegatedBlocks.push('Encajes y PGNM');
  }

  if (delegation.blendMulc) {
    const autoBlend =
      current.fxGap >= 35
        ? '80-20'
        : current.fxGap >= 20
          ? '80-20'
          : '100-0';
    effectivePolicy = {
      ...effectivePolicy,
      exportBlendScheme: autoBlend,
      fxCircuitBreakerEnabled: current.fxGap >= 25,
    };
    delegatedBlocks.push('Blend Exportador / MULC');
  }

  if (delegation.marketMicrostructure) {
    const autoMicro = computeAutopilotMicrostructure(current);
    effectiveSnapshot = {
      ...effectiveSnapshot,
      microstructure: autoMicro.microstructure,
      arcaFxAudit: autoMicro.arcaFxAudit,
    };
    delegatedBlocks.push('Microestructura (MM/FCI/ROFEX)');
  }

  if (delegation.normativaComA) {
    effectiveSnapshot = {
      ...effectiveSnapshot,
      normativaComA: applyExecutiveNormativaComA(effectiveSnapshot),
    };
    delegatedBlocks.push('Comunicaciones "A"');
  }

  return {
    effectiveSnapshot,
    effectivePolicy,
    delegatedBlocks,
  };
}
