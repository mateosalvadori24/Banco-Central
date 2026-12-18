import type {
  AiBcraProfileId,
  EconomyMinisterModeState,
  EconomyMinisterPolicy,
  HaciendaBcraNegotiationAction,
  MacroSnapshot,
  MinisterLegislativeProposalId,
  MinisterSpeechTone,
  NormativaComAState,
  PolicyDecision,
} from '../simulation/types';
import {
  DEFAULT_DIFFERENTIATED_RETENTIONS,
  computeWeightedRetentionsPct,
  createDefaultDisaggregatedTaxMatrix,
  createDefaultTariffSegments,
  createInitialMinisterAdvancedState,
  evaluateEtapa10MinisterTurn,
  normalizeDifferentiatedRetentions,
  normalizeDisaggregatedTaxMatrix,
  normalizeDistortiveTaxCutLevel,
  normalizeFgsMarketSupportMode,
  normalizeLegislativeTrackMode,
  normalizeMinisterAdvancedState,
  normalizeTariffSegmentationMode,
  normalizeTariffSegments,
} from './etapa10MinisterEngine';
import { normalizeNormativaComA } from './etapa6Engine';
import {
  normalizeCompetitionPolicyMode,
  normalizePensionMobilityFormula,
  normalizeProductiveCreditLineMode,
  normalizeSmvmUpdateMode,
  normalizeWageBargainingMode,
} from './jurisdictionEngine';

function safeFinite(v: unknown, fallback: number): number {
  return typeof v === 'number' && Number.isFinite(v) ? v : fallback;
}

function clamp(v: number, min: number, max: number): number {
  const n = safeFinite(v, min);
  return Math.max(min, Math.min(max, n));
}

function round1(v: number): number {
  return Math.round(v * 10) / 10;
}

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

export interface AiBcraProfileSpec {
  id: AiBcraProfileId;
  name: string;
  shortLabel: string;
  badgeTone: 'sky' | 'amber' | 'rose';
  doctrineSummary: string;
  rateTargetSpreadRange: [number, number];
  zeroEmissionStrictness: number;
  fxBandDefenseBias: 'strict' | 'pragmatic' | 'loose';
}

export const AI_BCRA_PROFILES: Record<AiBcraProfileId, AiBcraProfileSpec> = {
  'halcon-monetario': {
    id: 'halcon-monetario',
    name: 'Halcón Monetario',
    shortLabel: 'BCRA Halcón',
    badgeTone: 'sky',
    doctrineSummary:
      'Prioriza tasa real fuertemente positiva (+2,5 a +4,5 pp sobre REM), emisión cero estricta y defensa ortodoxa de reservas y bandas cambiarias.',
    rateTargetSpreadRange: [2.5, 4.5],
    zeroEmissionStrictness: 1.0,
    fxBandDefenseBias: 'strict',
  },
  'gradualista-coordinado': {
    id: 'gradualista-coordinado',
    name: 'Gradualista Coordinado',
    shortLabel: 'BCRA Gradualista',
    badgeTone: 'amber',
    doctrineSummary:
      'Mantiene tasa real moderadamente positiva (+0,5 a +1,8 pp), coordina bajas graduales si Hacienda muestra superávit primario y administra el crawling.',
    rateTargetSpreadRange: [0.5, 1.8],
    zeroEmissionStrictness: 0.72,
    fxBandDefenseBias: 'pragmatic',
  },
  heterodoxo: {
    id: 'heterodoxo',
    name: 'Heterodoxo',
    shortLabel: 'BCRA Heterodoxo',
    badgeTone: 'rose',
    doctrineSummary:
      'Prioriza sostener actividad y crédito con tasas reales bajas o neutras (-1,5 a +0,5 pp), recurre a controles cambiarios y tolera asistencia transitoria en emergencias.',
    rateTargetSpreadRange: [-1.5, 0.5],
    zeroEmissionStrictness: 0.3,
    fxBandDefenseBias: 'loose',
  },
};

export const AI_BCRA_PROFILE_LIST: AiBcraProfileSpec[] = [
  AI_BCRA_PROFILES['halcon-monetario'],
  AI_BCRA_PROFILES['gradualista-coordinado'],
  AI_BCRA_PROFILES['heterodoxo'],
];

export interface MinisterSpeechToneSpec {
  id: MinisterSpeechTone;
  label: string;
  shortLabel: string;
  summary: string;
  reactionBias: string;
}

export const MINISTER_SPEECH_TONES: Record<MinisterSpeechTone, MinisterSpeechToneSpec> = {
  'tecnico-tranquilizador': {
    id: 'tecnico-tranquilizador',
    label: 'Técnico / Tranquilizador',
    shortLabel: 'Técnico',
    summary: 'Prioriza previsibilidad fiscal, respeto contractual y señales claras a bonistas e inversores.',
    reactionBias: 'Bonistas +4 · Riesgo País -35 pb · Sindicatos neutro',
  },
  'confrontativo-reformista': {
    id: 'confrontativo-reformista',
    label: 'Confrontativo / Reformista',
    shortLabel: 'Confrontativo',
    summary: 'Discurso firme de ajuste e impulso reformista sin concesiones ante corporaciones ni gobernadores.',
    reactionBias: 'Bonistas +2 · Confianza Pres. +2 · Gremios +4% tensión · Congreso -2%',
  },
  'dialoguista-federal': {
    id: 'dialoguista-federal',
    label: 'Dialoguista Federal',
    shortLabel: 'Dialoguista',
    summary: 'Convoca a gobernadores, Congreso y centrales obreras a consensos graduales y pactos territoriales.',
    reactionBias: 'Congreso +3% · Gremios -4% tensión · Bonistas -1 (cautela fiscal)',
  },
};

export const MINISTER_SPEECH_TONE_LIST: MinisterSpeechToneSpec[] = [
  MINISTER_SPEECH_TONES['tecnico-tranquilizador'],
  MINISTER_SPEECH_TONES['confrontativo-reformista'],
  MINISTER_SPEECH_TONES['dialoguista-federal'],
];

export interface MinisterLegislativeProposalSpec {
  id: MinisterLegislativeProposalId;
  title: string;
  shortLabel: string;
  minCongressSupportPct: number;
  fiscalBonusTrnPerMonth: number;
  activityBonusPts: number;
  reservesBonusUsdMPerMonth: number;
  countryRiskDeltaBps: number;
  description: string;
}

export const MINISTER_LEGISLATIVE_PROPOSALS: Record<
  MinisterLegislativeProposalId,
  MinisterLegislativeProposalSpec
> = {
  'presupuesto-equilibrado': {
    id: 'presupuesto-equilibrado',
    title: 'Ley de Presupuesto con Regla de Equilibrio Fiscal',
    shortLabel: 'Presupuesto',
    minCongressSupportPct: 48,
    fiscalBonusTrnPerMonth: 0.22,
    activityBonusPts: 0.25,
    reservesBonusUsdMPerMonth: 40,
    countryRiskDeltaBps: -140,
    description:
      'Consolida el ancla fiscal plurianual, reduce el Riesgo País (-140 pb) y fortalece el rollover de deuda.',
  },
  'reforma-fiscal-tributaria': {
    id: 'reforma-fiscal-tributaria',
    title: 'Reforma Fiscal y Simplificación Tributaria',
    shortLabel: 'Reforma Fiscal',
    minCongressSupportPct: 52,
    fiscalBonusTrnPerMonth: 0.34,
    activityBonusPts: 0.55,
    reservesBonusUsdMPerMonth: 60,
    countryRiskDeltaBps: -110,
    description:
      'Amplía la base imponible eliminando distorsiones: suma +$0,34 B/mes de recaudación estructural y mejora la actividad.',
  },
  'regimen-incentivos-rigi': {
    id: 'regimen-incentivos-rigi',
    title: 'Régimen de Incentivos a Grandes Inversiones (RIGI)',
    shortLabel: 'Incentivos RIGI',
    minCongressSupportPct: 50,
    fiscalBonusTrnPerMonth: 0.08,
    activityBonusPts: 0.7,
    reservesBonusUsdMPerMonth: 240,
    countryRiskDeltaBps: -160,
    description:
      'Atrae inversiones en energía, minería y agroindustria: suma +USD 240M/mes de divisas y comprime Riesgo País (-160 pb).',
  },
};

export const MINISTER_LEGISLATIVE_PROPOSAL_LIST: MinisterLegislativeProposalSpec[] = [
  MINISTER_LEGISLATIVE_PROPOSALS['presupuesto-equilibrado'],
  MINISTER_LEGISLATIVE_PROPOSALS['reforma-fiscal-tributaria'],
  MINISTER_LEGISLATIVE_PROPOSALS['regimen-incentivos-rigi'],
];

export function createDefaultEconomyMinisterPolicy(): EconomyMinisterPolicy {
  return {
    agroRetentionsPct: 25,
    differentiatedRetentions: { ...DEFAULT_DIFFERENTIATED_RETENTIONS },
    paisTaxCutLevel: 0,
    payrollChequeCutLevel: 0,
    fxTaxAndTariffsPct: 12,
    domesticTaxPressurePct: 100,
    taxMatrix: createDefaultDisaggregatedTaxMatrix(),
    publicWorksPct: 100,
    economicSubsidiesPct: 100,
    tariffSegmentationMode: 'tarifa-social-focalizada',
    tariffSegments: createDefaultTariffSegments(),
    provincialTransfersPct: 100,
    socialAndPensionsPct: 100,
    auctionCutOffSpreadPp: 1.5,
    lecapSharePct: 50,
    boncerSharePct: 30,
    dollarLinkedSharePct: 20,
    fgsMarketSupportMode: 'none',
    atnAllocationBnArs: 120,
    governorWorksCompact: false,
    provincialWorksTransfer: false,
    legislativeTrack: 'ley',
    competitionPolicyMode: 'libre-competencia',
    productiveCreditLineMode: 'inactiva',
    pensionMobilityFormula: 'ipc-mensual',
    smvmUpdateMode: 'indexado-ipc',
    wageBargainingMode: 'pauta-acordada',
    beefPolicyMode: 'mercado-libre',
    provincialPensionTransfersMode: 'en-tiempo-y-forma',
    dollarCardPerceptionPct: 30,
    tariffsInputsCapitalPct: 12,
    tariffsFinalGoodsPct: 20,
    prepagaPricingMode: 'acuerdo-ipc',
    litigationStrategy: 'litigar-dilatar',
  };
}

export function normalizeEconomyMinisterPolicy(
  raw?: Partial<EconomyMinisterPolicy> | null
): EconomyMinisterPolicy {
  const def = createDefaultEconomyMinisterPolicy();
  if (!raw) return def;

  const rawLecap = clamp(raw.lecapSharePct ?? def.lecapSharePct, 0, 100);
  const rawBoncer = clamp(raw.boncerSharePct ?? def.boncerSharePct, 0, 100);
  const rawDl = clamp(raw.dollarLinkedSharePct ?? def.dollarLinkedSharePct, 0, 100);
  const sum = rawLecap + rawBoncer + rawDl;
  let lecapSharePct = def.lecapSharePct;
  let boncerSharePct = def.boncerSharePct;
  let dollarLinkedSharePct = def.dollarLinkedSharePct;
  if (sum > 0) {
    lecapSharePct = Math.round((rawLecap / sum) * 100);
    boncerSharePct = Math.round((rawBoncer / sum) * 100);
    dollarLinkedSharePct = Math.max(0, 100 - lecapSharePct - boncerSharePct);
  }

  const differentiatedRetentions = raw.differentiatedRetentions
    ? normalizeDifferentiatedRetentions(raw.differentiatedRetentions)
    : undefined;
  const derivedAgroPct =
    raw.agroRetentionsPct !== undefined
      ? Math.round(clamp(raw.agroRetentionsPct, 0, 45))
      : differentiatedRetentions
        ? computeWeightedRetentionsPct(differentiatedRetentions)
        : def.agroRetentionsPct;

  return {
    agroRetentionsPct: derivedAgroPct,
    differentiatedRetentions: differentiatedRetentions ?? { ...DEFAULT_DIFFERENTIATED_RETENTIONS },
    paisTaxCutLevel: normalizeDistortiveTaxCutLevel(raw.paisTaxCutLevel),
    payrollChequeCutLevel: normalizeDistortiveTaxCutLevel(raw.payrollChequeCutLevel),
    fxTaxAndTariffsPct: Math.round(clamp(raw.fxTaxAndTariffsPct ?? def.fxTaxAndTariffsPct, 0, 35)),
    domesticTaxPressurePct: Math.round(
      clamp(raw.domesticTaxPressurePct ?? def.domesticTaxPressurePct, 70, 130)
    ),
    taxMatrix: normalizeDisaggregatedTaxMatrix(raw.taxMatrix),
    publicWorksPct: Math.round(clamp(raw.publicWorksPct ?? def.publicWorksPct, 0, 150)),
    economicSubsidiesPct: Math.round(
      clamp(raw.economicSubsidiesPct ?? def.economicSubsidiesPct, 0, 150)
    ),
    tariffSegmentationMode: normalizeTariffSegmentationMode(raw.tariffSegmentationMode),
    tariffSegments: normalizeTariffSegments(raw.tariffSegments),
    provincialTransfersPct: Math.round(
      clamp(raw.provincialTransfersPct ?? def.provincialTransfersPct, 0, 150)
    ),
    socialAndPensionsPct: Math.round(
      clamp(raw.socialAndPensionsPct ?? def.socialAndPensionsPct, 60, 140)
    ),
    auctionCutOffSpreadPp: round1(
      clamp(raw.auctionCutOffSpreadPp ?? def.auctionCutOffSpreadPp, -4, 8)
    ),
    lecapSharePct,
    boncerSharePct,
    dollarLinkedSharePct,
    fgsMarketSupportMode: normalizeFgsMarketSupportMode(raw.fgsMarketSupportMode),
    atnAllocationBnArs: Math.round(clamp(raw.atnAllocationBnArs ?? def.atnAllocationBnArs, 0, 600)),
    governorWorksCompact: Boolean(raw.governorWorksCompact),
    provincialWorksTransfer: Boolean(raw.provincialWorksTransfer),
    legislativeTrack: normalizeLegislativeTrackMode(raw.legislativeTrack),
    competitionPolicyMode: normalizeCompetitionPolicyMode(raw.competitionPolicyMode),
    productiveCreditLineMode: normalizeProductiveCreditLineMode(raw.productiveCreditLineMode),
    pensionMobilityFormula: normalizePensionMobilityFormula(raw.pensionMobilityFormula),
    smvmUpdateMode: normalizeSmvmUpdateMode(raw.smvmUpdateMode),
    wageBargainingMode: normalizeWageBargainingMode(raw.wageBargainingMode),
    beefPolicyMode:
      raw.beefPolicyMode === 'cuotificar-cortes' || raw.beefPolicyMode === 'credito-retencion'
        ? raw.beefPolicyMode
        : 'mercado-libre',
    provincialPensionTransfersMode:
      raw.provincialPensionTransfersMode === 'pisar-giros'
        ? 'pisar-giros'
        : 'en-tiempo-y-forma',
    dollarCardPerceptionPct: Math.round(clamp(raw.dollarCardPerceptionPct ?? def.dollarCardPerceptionPct ?? 30, 0, 60)),
    tariffsInputsCapitalPct: Math.round(
      clamp(raw.tariffsInputsCapitalPct ?? def.tariffsInputsCapitalPct ?? 12, 0, 30)
    ),
    tariffsFinalGoodsPct: Math.round(
      clamp(raw.tariffsFinalGoodsPct ?? def.tariffsFinalGoodsPct ?? 20, 0, 35)
    ),
    prepagaPricingMode:
      raw.prepagaPricingMode === 'libre' || raw.prepagaPricingMode === 'pisadas-decreto'
        ? raw.prepagaPricingMode
        : 'acuerdo-ipc',
    litigationStrategy:
      raw.litigationStrategy === 'negociar-quita' ? 'negociar-quita' : 'litigar-dilatar',
  };
}

export function createInitialMinisterModeState(
  aiBcraProfile: AiBcraProfileId = 'gradualista-coordinado',
  initialSnapshot?: Partial<MacroSnapshot>
): EconomyMinisterModeState {
  const spec = AI_BCRA_PROFILES[aiBcraProfile] ?? AI_BCRA_PROFILES['gradualista-coordinado'];
  const initAct = safeFinite(initialSnapshot?.activityIndex, 95);
  const initInf = safeFinite(initialSnapshot?.monthlyInflation, 5);
  return {
    aiBcraProfile: spec.id,
    aiBcraLastActionSummary: `${spec.name} asumió la conducción monetaria del BCRA con postura inicial consistente con su doctrina.`,
    aiBcraLastStanceLabel: spec.shortLabel,
    aiBcraActionsTaken: [`Doctrina activa: ${spec.name}`],
    bcraCoordinationTrustPct: aiBcraProfile === 'gradualista-coordinado' ? 62 : aiBcraProfile === 'halcon-monetario' ? 54 : 58,
    activeRateCutTurnsRemaining: 0,
    activeEmergencyAdvanceApproved: false,
    lastCoordinationNotice: null,
    lastAuctionRolloverPct: 102,
    rolloverFailureStreak: 0,
    uncontrolledDeficitStreak: 0,
    realWageIndex: round1(clamp(96 + (initAct - 95) * 0.5 - Math.max(0, initInf - 5) * 0.8, 76, 108)),
    socialUnrestPct: Math.round(clamp(28 + Math.max(0, initInf - 4) * 2.2 + Math.max(0, 95 - initAct) * 1.4, 15, 72)),
    criticalSocialUnrestStreak: 0,
    presidentialTrustPct: 68,
    zeroPresidentialTrustStreak: 0,
    legislativeBlockadeStreak: 0,
    passedLaws: [],
    lastLegislativeNotice: null,
    lastFiscalSummary: null,
    totalSovereignBuybacksUsdM: 0,
    totalLetrasRetiredUsdM: 0,
    advanced: createInitialMinisterAdvancedState(),
  };
}

export function normalizeMinisterModeState(
  raw?: Partial<EconomyMinisterModeState> | null,
  fallbackProfile: AiBcraProfileId = 'gradualista-coordinado'
): EconomyMinisterModeState {
  const def = createInitialMinisterModeState(raw?.aiBcraProfile ?? fallbackProfile);
  if (!raw) return def;
  const profile: AiBcraProfileId =
    raw.aiBcraProfile && raw.aiBcraProfile in AI_BCRA_PROFILES
      ? raw.aiBcraProfile
      : fallbackProfile;
  return {
    aiBcraProfile: profile,
    aiBcraLastActionSummary: raw.aiBcraLastActionSummary ?? def.aiBcraLastActionSummary,
    aiBcraLastStanceLabel: raw.aiBcraLastStanceLabel ?? AI_BCRA_PROFILES[profile].shortLabel,
    aiBcraActionsTaken: Array.isArray(raw.aiBcraActionsTaken)
      ? raw.aiBcraActionsTaken.slice(0, 6)
      : def.aiBcraActionsTaken,
    bcraCoordinationTrustPct: Math.round(
      clamp(raw.bcraCoordinationTrustPct ?? def.bcraCoordinationTrustPct, 0, 100)
    ),
    activeRateCutTurnsRemaining: Math.max(
      0,
      Math.round(safeFinite(raw.activeRateCutTurnsRemaining, 0))
    ),
    activeEmergencyAdvanceApproved: Boolean(raw.activeEmergencyAdvanceApproved),
    lastCoordinationNotice: raw.lastCoordinationNotice ?? null,
    lastAuctionRolloverPct: round1(
      clamp(raw.lastAuctionRolloverPct ?? def.lastAuctionRolloverPct, 25, 165)
    ),
    rolloverFailureStreak: Math.max(0, Math.round(safeFinite(raw.rolloverFailureStreak, 0))),
    uncontrolledDeficitStreak: Math.max(
      0,
      Math.round(safeFinite(raw.uncontrolledDeficitStreak, 0))
    ),
    realWageIndex: round1(clamp(raw.realWageIndex ?? def.realWageIndex, 55, 130)),
    socialUnrestPct: Math.round(clamp(raw.socialUnrestPct ?? def.socialUnrestPct, 0, 100)),
    criticalSocialUnrestStreak: Math.max(
      0,
      Math.round(safeFinite(raw.criticalSocialUnrestStreak, 0))
    ),
    presidentialTrustPct: Math.round(
      clamp(raw.presidentialTrustPct ?? def.presidentialTrustPct, 0, 100)
    ),
    zeroPresidentialTrustStreak: Math.max(
      0,
      Math.round(safeFinite(raw.zeroPresidentialTrustStreak, 0))
    ),
    legislativeBlockadeStreak: Math.max(
      0,
      Math.round(safeFinite(raw.legislativeBlockadeStreak, 0))
    ),
    passedLaws: Array.isArray(raw.passedLaws) ? [...raw.passedLaws] : [],
    lastLegislativeNotice: raw.lastLegislativeNotice ?? null,
    lastFiscalSummary: raw.lastFiscalSummary ?? null,
    totalSovereignBuybacksUsdM: Math.max(
      0,
      Math.round(safeFinite(raw.totalSovereignBuybacksUsdM, 0))
    ),
    totalLetrasRetiredUsdM: Math.max(0, Math.round(safeFinite(raw.totalLetrasRetiredUsdM, 0))),
    advanced: normalizeMinisterAdvancedState(raw.advanced),
  };
}

// ============================================================================
// 1. Contraparte BCRA Controlada por IA (cuando el jugador es Ministro de Economía)
// ============================================================================

export interface AiBcraDecisionResult {
  policy: PolicyDecision;
  stanceLabel: string;
  summary: string;
  actionsTaken: string[];
}

/**
 * Computes the AI-controlled BCRA President's monthly monetary policy decisions
 * (Pases rate, encajes, sterilization, FX bands/crawling, Spot FX intervention,
 * and Treasury assistance) strictly according to the AI BCRA profile and current
 * Hacienda–BCRA coordination state.
 */
export function computeAiBcraPolicy(
  current: MacroSnapshot,
  basePolicy: PolicyDecision,
  computeTnaForRealSpread: (rem3m: number, targetSpreadPp: number) => number
): AiBcraDecisionResult {
  const mState = normalizeMinisterModeState(current.ministerModeState);
  const profile = mState.aiBcraProfile;
  const spec = AI_BCRA_PROFILES[profile];
  const actionsTaken: string[] = [];

  const infStress = current.monthlyInflation >= 8 ? 1.2 : current.monthlyInflation >= 4 ? 0.5 : 0;
  const gapStress = current.fxGap >= 45 ? 1.3 : current.fxGap >= 25 ? 0.5 : 0;
  const fiscalSurplusBonus = current.treasuryDeficitTrn <= 0 ? -0.45 : current.treasuryDeficitTrn > 1.5 ? 0.65 : 0;
  const negotiatedRateCutDiscount = mState.activeRateCutTurnsRemaining > 0 ? -0.85 : 0;

  let targetRealSpreadPp: number;
  if (profile === 'halcon-monetario') {
    targetRealSpreadPp = clamp(
      2.6 + infStress * 0.9 + gapStress * 0.7 + fiscalSurplusBonus * 0.5 + negotiatedRateCutDiscount,
      1.2,
      5.5
    );
  } else if (profile === 'gradualista-coordinado') {
    targetRealSpreadPp = clamp(
      1.0 + infStress * 0.55 + gapStress * 0.45 + fiscalSurplusBonus * 0.65 + negotiatedRateCutDiscount,
      -0.2,
      3.2
    );
  } else {
    // heterodoxo
    targetRealSpreadPp = clamp(
      -0.6 + infStress * 0.35 + gapStress * 0.3 + (current.activityIndex < 92 ? -0.6 : 0) + negotiatedRateCutDiscount,
      -2.2,
      1.0
    );
  }

  let policyRateTna = computeTnaForRealSpread(current.remInflation3m, targetRealSpreadPp);
  if (mState.activeRateCutTurnsRemaining > 0) {
    policyRateTna = Math.max(12, Math.round(policyRateTna - 10));
    actionsTaken.push('Aplicó baja de tasa pactada (-10 pp TNA)');
  }
  const jointPact = mState.advanced?.jointBcraPact;
  if (jointPact?.active) {
    policyRateTna = Math.max(12, Math.round(policyRateTna - jointPact.rateCutBonusTna));
    actionsTaken.push(`Acuerdo Trimestral Inflación–Superávit (-${jointPact.rateCutBonusTna} pp TNA)`);
  } else if (jointPact?.breachedLastTurn) {
    policyRateTna = Math.min(950, Math.round(policyRateTna + 10));
    actionsTaken.push('Represalia BCRA por incumplir meta fiscal (+10 pp TNA)');
  }
  const corridorWidth = profile === 'halcon-monetario' ? 12 : profile === 'gradualista-coordinado' ? 15 : 20;
  const activeRepoRateTna = Math.min(1000, Math.max(policyRateTna + 5, policyRateTna + corridorWidth));
  actionsTaken.push(`Pases Pasivos en ${policyRateTna}% TNA (spread ${targetRealSpreadPp >= 0 ? '+' : ''}${targetRealSpreadPp.toFixed(1)} pp)`);

  // Reserve requirements (Encajes)
  let reserveRequirementPct = basePolicy.reserveRequirementPct;
  if (profile === 'halcon-monetario') {
    reserveRequirementPct = current.monthlyInflation > 6 || current.fxGap > 35 ? 32 : 26;
  } else if (profile === 'gradualista-coordinado') {
    reserveRequirementPct = current.monthlyInflation > 8 ? 28 : current.activityIndex < 92 ? 20 : 23;
  } else {
    reserveRequirementPct = current.activityIndex < 94 ? 16 : 20;
  }
  actionsTaken.push(`Encajes bancarios en ${reserveRequirementPct}%`);

  // Crawling peg / FX band discipline
  let crawlingPegRatePct = basePolicy.crawlingPegRatePct;
  if (profile === 'halcon-monetario') {
    crawlingPegRatePct = round1(clamp(current.monthlyInflation * 0.45, 1.0, 4.0));
  } else if (profile === 'gradualista-coordinado') {
    crawlingPegRatePct = round1(clamp(current.monthlyInflation * 0.65, 1.5, 6.0));
  } else {
    crawlingPegRatePct = round1(clamp(current.monthlyInflation * 0.35, 1.0, 3.0));
  }

  // Spot FX intervention (defend ceiling or accumulate reserves)
  let fxInterventionUsdM = 0;
  if (current.fxGap < 15 && current.netReservesUsdM < 10000) {
    fxInterventionUsdM = profile === 'halcon-monetario' ? 350 : 250;
    actionsTaken.push(`Compró +USD ${fxInterventionUsdM}M en MULC para reforzar reservas`);
  } else if (current.fxGap > 42 && current.netReservesUsdM > -2500) {
    fxInterventionUsdM = profile === 'halcon-monetario' ? -250 : profile === 'gradualista-coordinado' ? -200 : -350;
    actionsTaken.push(`Intervino vendiendo USD ${Math.abs(fxInterventionUsdM)}M para contener brecha`);
  }

  // Sterilization strategy
  const sterilizationPct =
    profile === 'halcon-monetario' ? 95 : profile === 'gradualista-coordinado' ? 80 : 50;
  const sterilizationStrategy =
    profile === 'halcon-monetario' ? 'absorb-quantity' : 'fix-rate';

  // Cepo adjustments by AI BCRA doctrine
  const cepoLayers = { ...basePolicy.cepoLayers };
  if (profile === 'halcon-monetario' && current.fxGap < 12 && current.netReservesUsdM > 3500) {
    cepoLayers.retailSavingsRestriction = false;
    cepoLayers.financialDollarIntervention = false;
  } else if (profile === 'heterodoxo' && current.fxGap > 35) {
    cepoLayers.importQuotas = true;
    cepoLayers.financialDollarIntervention = true;
    cepoLayers.retailSavingsRestriction = true;
  }

  // Treasury monetary assistance: strictly forbidden unless explicitly negotiated & approved
  const treasuryAssistance =
    mState.activeEmergencyAdvanceApproved ||
    (profile === 'heterodoxo' && current.treasuryDeficitTrn > 2.0 && current.treasuryAccountBalanceTrn !== undefined && (current.treasuryAccountBalanceTrn ?? 0) <= 0.1);
  if (treasuryAssistance) {
    actionsTaken.push('Habilitó adelanto transitorio de emergencia al Tesoro');
  } else {
    actionsTaken.push('Sostuvo emisión fiscal cero');
  }

  const exchangeRegime =
    !cepoLayers.importQuotas && !cepoLayers.financialDollarIntervention && !cepoLayers.retailSavingsRestriction
      ? 'free-float'
      : cepoLayers.importQuotas && cepoLayers.financialDollarIntervention && cepoLayers.retailSavingsRestriction
        ? 'strict-controls'
        : 'crawling-peg';

  const nextPolicy: PolicyDecision = {
    ...basePolicy,
    rateCorridorMode: 'manual-tna',
    policyRateTna,
    activeRepoRateTna,
    minPlazoFijoRateTna: Math.max(10, policyRateTna - (profile === 'heterodoxo' ? 4 : 0)),
    reserveRequirementPct,
    encajePesoSightPct: Math.min(70, reserveRequirementPct + 6),
    encajePesoTermPct: Math.max(5, reserveRequirementPct - 4),
    crawlingPegRatePct,
    fxInterventionUsdM,
    sterilizationPct,
    sterilizationStrategy,
    cepoLayers,
    exchangeRegime,
    treasuryAssistance,
    rofexIntervention: current.fxGap > 50 && profile !== 'halcon-monetario' ? 'medium' : 'none',
    statement: '',
  };

  const aiNormativa = computeAiBcraNormativaComA(current, profile);
  actionsTaken.push(
    `Com. "A" (IA): FCI/Billeteras ${aiNormativa.walletEncajePct}% · MULC Expo ${aiNormativa.exporterSettlementDays}d · Impo ${aiNormativa.importerAccessMode}`
  );

  const stanceLabel = `${spec.shortLabel} · ${policyRateTna}% TNA`;
  const summary = `${spec.name} fijó Pases en ${policyRateTna}% TNA, encajes en ${reserveRequirementPct}% y crawling en ${crawlingPegRatePct.toFixed(1)}%/mes${treasuryAssistance ? ' con adelanto transitorio al Tesoro.' : ' con emisión cero.'}`;

  return {
    policy: nextPolicy,
    stanceLabel,
    summary,
    actionsTaken,
  };
}

/**
 * Automatically manages BCRA-only Comunicaciones "A" (wallet/money-market encajes,
 * MULC settlement deadlines, credit card financing caps, corporate debt access)
 * when the player is acting as Economy Minister.
 */
export function computeAiBcraNormativaComA(
  current: MacroSnapshot,
  profile: AiBcraProfileId
): NormativaComAState {
  const prev = normalizeNormativaComA(current.normativaComA);
  const gap = current.fxGap;
  const inf = current.monthlyInflation;
  const reserves = current.netReservesUsdM;

  let walletEncajePct: NormativaComAState['walletEncajePct'] = 10;
  let exporterSettlementDays: NormativaComAState['exporterSettlementDays'] = 30;
  let importerAccessMode: NormativaComAState['importerAccessMode'] = '30-60-90';
  let consumerCreditMode: NormativaComAState['consumerCreditMode'] = 'inactive';
  let corporateDebtAccessPct: NormativaComAState['corporateDebtAccessPct'] = 100;

  if (profile === 'halcon-monetario') {
    walletEncajePct = gap > 30 || inf > 6 ? 20 : 10;
    exporterSettlementDays = reserves < 0 ? 30 : 90;
    importerAccessMode = reserves > 1500 && gap < 15 ? 'spot' : '30-60-90';
    consumerCreditMode = 'inactive';
    corporateDebtAccessPct = reserves > 0 ? 100 : 40;
  } else if (profile === 'gradualista-coordinado') {
    walletEncajePct = gap > 38 ? 20 : 10;
    exporterSettlementDays = reserves < -1000 ? 15 : 30;
    importerAccessMode = gap > 40 ? 'administered' : reserves > 2500 ? 'spot' : '30-60-90';
    consumerCreditMode = inf > 8 ? 'moderate' : 'inactive';
    corporateDebtAccessPct = reserves < -1500 ? 40 : 100;
  } else {
    // heterodoxo
    walletEncajePct = gap > 45 ? 20 : 0;
    exporterSettlementDays = gap > 30 || reserves < 1000 ? 15 : 30;
    importerAccessMode = gap > 28 || reserves < 1500 ? 'administered' : '30-60-90';
    consumerCreditMode = current.activityIndex < 96 ? 'aggressive' : 'moderate';
    corporateDebtAccessPct = reserves < 500 ? 0 : 40;
  }

  return {
    ...prev,
    walletEncajePct,
    exporterSettlementDays,
    importerAccessMode,
    consumerCreditMode,
    corporateDebtAccessPct,
    lastNotice: `Com. "A" administrada por BCRA (${AI_BCRA_PROFILES[profile].shortLabel}): encaje FCI ${walletEncajePct}%, liquidación expo ${exporterSettlementDays}d, acceso impo ${importerAccessMode}.`,
  };
}

// ============================================================================
// 2. Motor Fiscal, Deuda y Política del Ministro de Economía
// ============================================================================

export interface MinisterTurnMacroDelta {
  /** Direct change to monthly Treasury deficit (+ worsens deficit, - improves towards surplus) in Trillions ARS */
  treasuryDeficitDeltaTrn: number;
  /** Change in agro/trade USD inflows (USD Millions) */
  reservesDeltaUsdM: number;
  /** Tariff / FX tax pass-through impact on monthly CPI (pp) */
  inflationDeltaPp: number;
  /** Direct impact on FX gap (pp) */
  fxGapDeltaPp: number;
  /** Direct impact on Economic Activity (pts) */
  activityDeltaPts: number;
  /** Change in Country Risk (bps) */
  countryRiskDeltaBps: number;
  /** Change in Congressional support (%) */
  congressSupportDeltaPct: number;
  /** Change in sector relations */
  sectorDeltas: {
    exporters: number;
    banks: number;
    imf: number;
    economyMinistry: number;
  };
  /** Updated EconomyMinisterModeState for the next snapshot */
  nextMinisterModeState: EconomyMinisterModeState;
  /** Updated Treasury Current Account (Trillions ARS) delta from rollover >100% or cash burn */
  treasuryCashAccountDeltaTrn: number;
  /** Etapa 10: Credibility delta from moratorias, FGS, reconducción, laws, joint BCRA pact */
  credibilityDeltaPts: number;
  /** Etapa 10: Regional fiscal pacts blocking provincial quasi-currency issuance */
  blockProvincialScrip: boolean;
  /** Summary label for causal breakdowns */
  fiscalSummary: string;
}

export function evaluateEconomyMinisterTurn(
  current: MacroSnapshot,
  rawMinisterPolicy: EconomyMinisterPolicy | undefined,
  effectiveTna: number,
  projectedMonthlyInflation: number,
  projectedFxGap: number,
  projectedActivityIndex: number,
  aiBcraMeta?: { stanceLabel: string; summary: string; actionsTaken: string[] },
  speechMeta?: {
    tone?: MinisterSpeechTone;
    customDeclaration?: string;
    statement?: string;
  }
): MinisterTurnMacroDelta {
  const mp = normalizeEconomyMinisterPolicy(rawMinisterPolicy);
  const prevState = normalizeMinisterModeState(current.ministerModeState);
  const passedLaws = prevState.passedLaws;

  // 1. Tax revenue deltas vs baseline (25% agro retentions, 12% fx tax/tariffs, 100% domestic tax)
  const agroDiff = mp.agroRetentionsPct - 25; // -25..+20
  const fxTaxDiff = mp.fxTaxAndTariffsPct - 12; // -12..+23
  const domesticTaxDiff = mp.domesticTaxPressurePct - 100; // -30..+30

  // Higher taxes raise revenue (reduce deficit => negative deficit delta)
  const agroRevTrn = agroDiff * 0.032; // +10pp retentions ≈ +$0.32B/mes
  const fxTaxRevTrn = fxTaxDiff * 0.028; // +10pp PAIS/aranceles ≈ +$0.28B/mes
  const domesticRevTrn = domesticTaxDiff * 0.022; // +10pts domestic tax ≈ +$0.22B/mes

  // 2. Spending deltas vs baseline (100% each)
  const publicWorksDiff = mp.publicWorksPct - 100; // -100..+50
  const subsidiesDiff = mp.economicSubsidiesPct - 100; // -100..+50
  const transfersDiff = mp.provincialTransfersPct - 100; // -100..+50
  const socialDiff = mp.socialAndPensionsPct - 100; // -40..+40

  // Lower spending reduces deficit (negative deficit delta)
  const worksSpendTrn = publicWorksDiff * 0.011; // cutting to 0% saves $1.10B/mes
  const subsidiesSpendTrn = subsidiesDiff * 0.014; // cutting to 0% saves $1.40B/mes
  const transfersSpendTrn = transfersDiff * 0.008; // cutting to 0% saves $0.80B/mes
  const socialSpendTrn = socialDiff * 0.018; // cutting by 40pts saves $0.72B/mes
  const atnSpendTrn = (mp.atnAllocationBnArs - 120) / 1000 + (mp.governorWorksCompact ? 0.25 : 0);

  // Structural law bonuses
  let lawsFiscalBonusTrn = 0;
  let lawsActivityBonusPts = 0;
  let lawsReservesBonusUsdM = 0;
  for (const lawId of passedLaws) {
    const spec = MINISTER_LEGISLATIVE_PROPOSALS[lawId];
    if (spec) {
      lawsFiscalBonusTrn += spec.fiscalBonusTrnPerMonth;
      lawsActivityBonusPts += spec.activityBonusPts;
      lawsReservesBonusUsdM += spec.reservesBonusUsdMPerMonth;
    }
  }

  // Net deficit delta (+ = deeper deficit, - = move toward surplus)
  const treasuryDeficitDeltaTrn = round2(
    worksSpendTrn +
      subsidiesSpendTrn +
      transfersSpendTrn +
      socialSpendTrn +
      atnSpendTrn -
      agroRevTrn -
      fxTaxRevTrn -
      domesticRevTrn -
      lawsFiscalBonusTrn
  );

  // 3. Real Economy, Agro Liquidation, CPI, FX Gap
  // Lowering agro retentions boosts export USD inflows; raising chokes liquidation
  const agroExportUsdM = Math.round(-agroDiff * 24);
  // Higher FX tax/tariffs curb imports slightly (saves USD) but widen effective gap & add cost-push CPI
  const fxTaxImportSaveUsdM = Math.round(fxTaxDiff * 14);
  const reservesDeltaUsdM = agroExportUsdM + fxTaxImportSaveUsdM + lawsReservesBonusUsdM;

  // Subsidy cuts pass through to utility tariffs (+CPI short-term); FX taxes pass through to import prices
  const subsidyCutCpiPp = subsidiesDiff < 0 ? Math.abs(subsidiesDiff) * 0.018 : -subsidiesDiff * 0.006;
  const fxTaxCpiPp = fxTaxDiff * 0.045;
  const inflationDeltaPp = round2(clamp(subsidyCutCpiPp + fxTaxCpiPp, -1.2, 3.2));

  // FX Gap: FX taxes & retentions pressure parallel gap; fiscal discipline compresses it
  const fxGapDeltaPp = round1(
    clamp(fxTaxDiff * 0.35 + agroDiff * 0.14 + treasuryDeficitDeltaTrn * 2.2, -9, 12)
  );

  // Activity: public works, social spending, lower domestic taxes & lower retentions stimulate real economy
  const activityDeltaPts = round2(
    clamp(
      publicWorksDiff * 0.012 +
        socialDiff * 0.022 +
        transfersDiff * 0.005 -
        domesticTaxDiff * 0.028 -
        agroDiff * 0.014 -
        fxTaxDiff * 0.015 +
        lawsActivityBonusPts,
      -4.2,
      3.5
    )
  );

  // 4. Monthly Treasury Debt Auction & Rollover (LECAPs / BONCER / Dollar-Linked + Cut-off spread)
  const countryRiskBps = current.capitalMarkets?.countryRiskBps ?? 1200;
  const projectedDeficitAfterLevers = current.treasuryDeficitTrn + treasuryDeficitDeltaTrn;

  // Instrument appetite given current macro regime:
  const inflationFear = Math.max(0, projectedMonthlyInflation - 3.5);
  const devalFear = Math.max(0, projectedFxGap - 20) / 10;
  const lecapAppetite = (mp.lecapSharePct / 100) * (100 - inflationFear * 3.8 + mp.auctionCutOffSpreadPp * 4.5);
  const boncerAppetite = (mp.boncerSharePct / 100) * (96 + inflationFear * 2.6 + mp.auctionCutOffSpreadPp * 3.2);
  const dollarLinkedAppetite =
    (mp.dollarLinkedSharePct / 100) * (94 + devalFear * 3.2 + mp.auctionCutOffSpreadPp * 2.8);
  const fiscalCredibilityRolloverBonus =
    projectedDeficitAfterLevers <= 0
      ? 12
      : projectedDeficitAfterLevers <= 0.8
        ? 4
        : -Math.min(28, (projectedDeficitAfterLevers - 0.8) * 9);
  const riskRolloverPenalty = countryRiskBps > 1600 ? -((countryRiskBps - 1600) / 85) : (1600 - countryRiskBps) / 160;
  const bcraRatePenalty = effectiveTna > 150 ? -4 : 0;

  const baseProjectedCongressPct = clamp(
    (current.congress?.governingSupportPct ?? 46) +
      Math.round(
        clamp(
          (mp.atnAllocationBnArs - 120) / 55 +
            (mp.governorWorksCompact ? 4 : 0) +
            transfersDiff * 0.07 +
            publicWorksDiff * 0.04 +
            (projectedDeficitAfterLevers <= 0 ? 1 : 0),
          -8,
          10
        )
      ),
    12,
    85
  );

  // Etapa 10: Evaluate advanced ARCA, Dual Bonds, FGS, RIGI, Deregulation, Tariff Segmentation, Regional Pacts, DNU/Ley, Joint BCRA Pact
  const etapa10 = evaluateEtapa10MinisterTurn(
    current,
    mp,
    projectedDeficitAfterLevers,
    projectedMonthlyInflation + inflationDeltaPp,
    projectedFxGap + fxGapDeltaPp,
    baseProjectedCongressPct
  );

  const combinedInflationDeltaPp = round2(clamp(inflationDeltaPp + etapa10.inflationDeltaPp, -2.5, 4.2));
  const combinedFxGapDeltaPp = round1(clamp(fxGapDeltaPp + etapa10.fxGapDeltaPp, -14, 16));
  const combinedActivityDeltaPts = round2(clamp(activityDeltaPts + etapa10.activityDeltaPts, -5.0, 5.5));
  const combinedReservesDeltaUsdM = reservesDeltaUsdM + etapa10.reservesDeltaUsdM;

  const lastAuctionRolloverPct = round1(
    clamp(
      lecapAppetite +
        boncerAppetite +
        dollarLinkedAppetite +
        fiscalCredibilityRolloverBonus +
        riskRolloverPenalty +
        bcraRatePenalty +
        etapa10.rolloverDeltaPp,
      35,
      148
    )
  );

  // Extra interest cost if cut-off spread is very high or BONCER/DL dominates under stress
  const auctionDebtCostTrn = round2(
    Math.max(0, mp.auctionCutOffSpreadPp) * 0.045 +
      (mp.boncerSharePct / 100) * Math.max(0, projectedMonthlyInflation - 5) * 0.03 +
      (mp.dollarLinkedSharePct / 100) * Math.max(0, projectedFxGap - 35) * 0.008
  );

  const totalDeficitDeltaTrn = round2(
    treasuryDeficitDeltaTrn + auctionDebtCostTrn + etapa10.fiscalDeficitDeltaTrn
  );
  const effectiveDeficitAfterAll = current.treasuryDeficitTrn + totalDeficitDeltaTrn;

  // Treasury Current Account delta from rollover (>100% accumulates cash cushion; <100% burns cash)
  const rolloverCashDeltaTrn = round2(((lastAuctionRolloverPct - 100) / 100) * 1.4);
  const currentCashTrn = safeFinite(current.treasuryAccountBalanceTrn, 0.8);
  const nextCashEstimateTrn = Math.max(
    0,
    round2(currentCashTrn + rolloverCashDeltaTrn - Math.max(0, effectiveDeficitAfterAll) * 0.25)
  );

  const rolloverFailureStreak =
    lastAuctionRolloverPct < 75 && nextCashEstimateTrn <= 0.15
      ? prevState.rolloverFailureStreak + 1
      : lastAuctionRolloverPct < 70
        ? prevState.rolloverFailureStreak + 1
        : 0;

  const uncontrolledDeficitStreak =
    effectiveDeficitAfterAll >= 3.2
      ? prevState.uncontrolledDeficitStreak + 1
      : 0;

  // 5. Real Wages, Social Unrest, Federal Politics & Presidential Trust
  const realWageDelta = round1(
    clamp(
      (projectedActivityIndex + combinedActivityDeltaPts - 94) * 0.18 +
        socialDiff * 0.045 -
        Math.max(0, projectedMonthlyInflation + combinedInflationDeltaPp - 4) * 0.42 -
        (subsidiesDiff < 0 ? Math.abs(subsidiesDiff) * 0.025 : 0) +
        etapa10.realWageDeltaPts,
      -5.5,
      4.5
    )
  );
  const realWageIndex = round1(clamp(prevState.realWageIndex + realWageDelta, 55, 130));

  const unrestDelta = Math.round(
    clamp(
      (projectedMonthlyInflation + combinedInflationDeltaPp > 7 ? 4 : -2) +
        (realWageDelta < -1.5 ? 6 : realWageDelta > 0.5 ? -3 : 0) +
        (socialDiff < -15 ? 5 : socialDiff > 10 ? -2 : 0) +
        (subsidiesDiff < -40 ? 4 : 0) +
        (projectedActivityIndex + combinedActivityDeltaPts < 88 ? 5 : projectedActivityIndex > 96 ? -3 : 0) +
        etapa10.socialUnrestDeltaPct,
      -12,
      16
    )
  );
  const socialUnrestPct = Math.round(clamp(prevState.socialUnrestPct + unrestDelta, 5, 100));
  const criticalSocialUnrestStreak =
    socialUnrestPct >= 90 ? prevState.criticalSocialUnrestStreak + 1 : 0;

  // Congressional & Governor support from ATN, public works, provincial transfers & Etapa 10 deregulation friction
  const congressSupportDeltaPct = Math.round(
    clamp(
      (mp.atnAllocationBnArs - 120) / 55 +
        (mp.governorWorksCompact ? 4 : 0) +
        transfersDiff * 0.07 +
        publicWorksDiff * 0.04 -
        (socialUnrestPct > 75 ? 4 : 0) +
        (effectiveDeficitAfterAll <= 0 ? 1 : 0) +
        etapa10.congressSupportDeltaPct,
      -10,
      12
    )
  );
  const projectedCongressPct = clamp(
    (current.congress?.governingSupportPct ?? 46) + congressSupportDeltaPct,
    12,
    85
  );
  const legislativeBlockadeStreak =
    projectedCongressPct < 28 ? prevState.legislativeBlockadeStreak + 1 : 0;

  // Presidential trust responds to inflation trajectory, fiscal health, rollover, and social stability
  const presidentialTrustDelta = Math.round(
    clamp(
      (effectiveDeficitAfterAll <= 0 ? 3 : effectiveDeficitAfterAll > 2.2 ? -6 : -1) +
        (lastAuctionRolloverPct >= 100 ? 2 : lastAuctionRolloverPct < 75 ? -7 : -1) +
        (projectedMonthlyInflation + combinedInflationDeltaPp < 4 ? 3 : projectedMonthlyInflation > 10 ? -5 : 0) +
        (socialUnrestPct >= 80 ? -6 : socialUnrestPct <= 35 ? 2 : 0) +
        (projectedCongressPct < 28 ? -4 : projectedCongressPct >= 52 ? 2 : 0) +
        (etapa10.newlyPassedLaws.length > 0 ? 5 : 0) -
        (etapa10.overturnedDnuLaws.length > 0 ? 5 : 0),
      -14,
      11
    )
  );
  const presidentialTrustPct = Math.round(
    clamp(prevState.presidentialTrustPct + presidentialTrustDelta, 0, 100)
  );
  const zeroPresidentialTrustStreak =
    presidentialTrustPct <= 0 ? prevState.zeroPresidentialTrustStreak + 1 : 0;

  // BCRA Coordination trust grows when Minister delivers primary surplus / zero deficit
  const bcraTrustDelta =
    (effectiveDeficitAfterAll <= 0
      ? 5
      : effectiveDeficitAfterAll <= 0.8
        ? 1
        : -Math.min(8, Math.round(effectiveDeficitAfterAll * 2.5))) +
    etapa10.coordinationTrustDeltaPct;
  const bcraCoordinationTrustPct = Math.round(
    clamp(prevState.bcraCoordinationTrustPct + bcraTrustDelta, 5, 100)
  );

  // Country risk delta from fiscal balance + rollover + Etapa 10 factors
  const countryRiskDeltaBps = Math.round(
    clamp(
      totalDeficitDeltaTrn * 55 +
        (lastAuctionRolloverPct >= 105 ? -45 : lastAuctionRolloverPct < 80 ? 120 : 0) +
        etapa10.countryRiskDeltaBps,
      -340,
      320
    )
  );

  // Update passedLaws with newly sanctioned bills and remove overturned DNUs
  const nextPassedLaws = Array.from(
    new Set([
      ...prevState.passedLaws.filter((id) => !etapa10.overturnedDnuLaws.includes(id)),
      ...etapa10.newlyPassedLaws,
    ])
  );

  // Speech Tone & Custom Declaration modulation for El Atril · Palacio de Hacienda
  const speechTone = speechMeta?.tone ?? 'tecnico-tranquilizador';
  const combinedSpeechText = `${speechMeta?.statement ?? ''} ${speechMeta?.customDeclaration ?? ''}`.trim().toLowerCase();
  const hasSpeech = combinedSpeechText.length >= 10 || Boolean(speechMeta?.tone);

  let toneBanksDelta = 0;
  let toneRiskDeltaBps = 0;
  let toneUnrestDelta = 0;
  let toneCongressDelta = 0;
  let tonePresidentialDelta = 0;
  let toneCredibilityDelta = 0;

  if (hasSpeech) {
    if (speechTone === 'tecnico-tranquilizador') {
      toneBanksDelta += 3;
      toneRiskDeltaBps -= 35;
      toneCredibilityDelta += effectiveDeficitAfterAll <= 0.6 ? 2 : 0;
    } else if (speechTone === 'confrontativo-reformista') {
      toneBanksDelta += 2;
      toneRiskDeltaBps -= 15;
      toneUnrestDelta += 4;
      toneCongressDelta -= 2;
      tonePresidentialDelta += 2;
      toneCredibilityDelta += 1;
    } else if (speechTone === 'dialoguista-federal') {
      toneBanksDelta -= 1;
      toneRiskDeltaBps += 10;
      toneUnrestDelta -= 4;
      toneCongressDelta += 3;
      toneCredibilityDelta += 1;
    }

    if (combinedSpeechText.includes('superávit') || combinedSpeechText.includes('superavit') || combinedSpeechText.includes('déficit cero') || combinedSpeechText.includes('deficit cero')) {
      toneRiskDeltaBps -= 18;
      toneBanksDelta += 1;
    }
    if (combinedSpeechText.includes('gobernador') || combinedSpeechText.includes('provincia') || combinedSpeechText.includes('federal') || combinedSpeechText.includes('congreso')) {
      toneCongressDelta += 2;
    }
    if (combinedSpeechText.includes('salario') || combinedSpeechText.includes('paritaria') || combinedSpeechText.includes('jubil') || combinedSpeechText.includes('empleo')) {
      toneUnrestDelta -= 2;
    }
  }

  const finalSocialUnrestPct = Math.round(clamp(socialUnrestPct + toneUnrestDelta, 5, 100));
  const finalCongressSupportDeltaPct = Math.round(clamp(congressSupportDeltaPct + toneCongressDelta, -10, 12));
  const finalPresidentialTrustPct = Math.round(clamp(presidentialTrustPct + tonePresidentialDelta, 0, 100));
  const finalCountryRiskDeltaBps = Math.round(clamp(countryRiskDeltaBps + toneRiskDeltaBps, -360, 340));

  const nextMinisterModeState: EconomyMinisterModeState = {
    ...prevState,
    aiBcraLastActionSummary: aiBcraMeta?.summary ?? prevState.aiBcraLastActionSummary,
    aiBcraLastStanceLabel: aiBcraMeta?.stanceLabel ?? prevState.aiBcraLastStanceLabel,
    aiBcraActionsTaken: aiBcraMeta?.actionsTaken ?? prevState.aiBcraActionsTaken,
    bcraCoordinationTrustPct,
    activeRateCutTurnsRemaining: Math.max(0, prevState.activeRateCutTurnsRemaining - 1),
    activeEmergencyAdvanceApproved: false,
    lastAuctionRolloverPct,
    rolloverFailureStreak,
    uncontrolledDeficitStreak,
    realWageIndex,
    socialUnrestPct: finalSocialUnrestPct,
    criticalSocialUnrestStreak:
      finalSocialUnrestPct >= 90 ? prevState.criticalSocialUnrestStreak + 1 : 0,
    presidentialTrustPct: finalPresidentialTrustPct,
    zeroPresidentialTrustStreak:
      finalPresidentialTrustPct <= 0 ? prevState.zeroPresidentialTrustStreak + 1 : 0,
    legislativeBlockadeStreak,
    passedLaws: nextPassedLaws,
    lastLegislativeNotice:
      etapa10.newlyPassedLaws.length > 0 || etapa10.overturnedDnuLaws.length > 0
        ? (etapa10.turnNotice ?? prevState.lastLegislativeNotice)
        : prevState.lastLegislativeNotice,
    lastFiscalSummary: `Rollover ${lastAuctionRolloverPct.toFixed(0)}% (LECAP ${mp.lecapSharePct}% / CER ${mp.boncerSharePct}% / DL ${mp.dollarLinkedSharePct}%) · Salario real ${realWageIndex.toFixed(1)} · Confianza Pres. ${finalPresidentialTrustPct}%`,
    advanced: etapa10.nextAdvancedState,
  };

  return {
    treasuryDeficitDeltaTrn: totalDeficitDeltaTrn,
    reservesDeltaUsdM: combinedReservesDeltaUsdM,
    inflationDeltaPp: combinedInflationDeltaPp,
    fxGapDeltaPp: combinedFxGapDeltaPp,
    activityDeltaPts: combinedActivityDeltaPts,
    countryRiskDeltaBps: finalCountryRiskDeltaBps,
    congressSupportDeltaPct: finalCongressSupportDeltaPct,
    sectorDeltas: {
      exporters: Math.round(clamp(-agroDiff * 0.45, -9, 9)),
      banks: Math.round(
        clamp(
          mp.auctionCutOffSpreadPp * 1.4 + (lastAuctionRolloverPct >= 100 ? 2 : -4) + toneBanksDelta,
          -8,
          10
        )
      ),
      imf: Math.round(clamp(effectiveDeficitAfterAll <= 0 ? 4 : -Math.min(8, effectiveDeficitAfterAll * 2.5), -9, 6)),
      economyMinistry: presidentialTrustDelta + tonePresidentialDelta,
    },
    nextMinisterModeState,
    treasuryCashAccountDeltaTrn: rolloverCashDeltaTrn,
    credibilityDeltaPts: etapa10.credibilityDeltaPts + toneCredibilityDelta,
    blockProvincialScrip: etapa10.blockProvincialScrip,
    fiscalSummary: nextMinisterModeState.lastFiscalSummary ?? '',
  };
}

// ============================================================================
// 3. Mesa de Coordinación Hacienda–BCRA (Acciones Inmediatas del Ministro)
// ============================================================================

export interface HaciendaBcraNegotiationOutcome {
  accepted: boolean;
  notice: string;
  updatedSnapshot: MacroSnapshot;
}

export function executeHaciendaBcraNegotiation(
  current: MacroSnapshot,
  action: HaciendaBcraNegotiationAction
): HaciendaBcraNegotiationOutcome {
  const mState = normalizeMinisterModeState(current.ministerModeState);
  const spec = AI_BCRA_PROFILES[mState.aiBcraProfile];
  const hasFiscalSurplus = current.treasuryDeficitTrn <= 0;
  const nearFiscalBalance = current.treasuryDeficitTrn <= 0.5;
  const treasuryCashTrn = safeFinite(current.treasuryAccountBalanceTrn, 0);

  if (action === 'rate-cut') {
    const minTrust = mState.aiBcraProfile === 'halcon-monetario' ? 65 : mState.aiBcraProfile === 'gradualista-coordinado' ? 50 : 30;
    const fiscalOk =
      mState.aiBcraProfile === 'halcon-monetario'
        ? hasFiscalSurplus && current.monthlyInflation < 5.5
        : mState.aiBcraProfile === 'gradualista-coordinado'
          ? nearFiscalBalance
          : true;

    if (fiscalOk && mState.bcraCoordinationTrustPct >= minTrust) {
      const notice = `Acuerdo con ${spec.name}: el BCRA aplicará una baja coordinada de -10 pp TNA en Pases durante los próximos 2 meses gracias al cumplimiento fiscal.`;
      return {
        accepted: true,
        notice,
        updatedSnapshot: {
          ...current,
          ministerModeState: {
            ...mState,
            activeRateCutTurnsRemaining: 2,
            bcraCoordinationTrustPct: Math.min(100, mState.bcraCoordinationTrustPct + 4),
            lastCoordinationNotice: notice,
          },
        },
      };
    }

    const notice = `${spec.name} rechazó la baja de tasas: exige ${
      mState.aiBcraProfile === 'halcon-monetario'
        ? 'superávit fiscal, IPC <5,5% y confianza ≥65%'
        : 'déficit ≤$0,5B y confianza ≥50%'
    } antes de relajar Pases.`;
    return {
      accepted: false,
      notice,
      updatedSnapshot: {
        ...current,
        ministerModeState: {
          ...mState,
          bcraCoordinationTrustPct: Math.max(0, mState.bcraCoordinationTrustPct - 3),
          lastCoordinationNotice: notice,
        },
      },
    };
  }

  if (action === 'treasury-fx-purchase') {
    const availablePesosTrn = treasuryCashTrn + Math.max(0, -current.treasuryDeficitTrn);
    if (availablePesosTrn < 0.45) {
      const notice =
        'Sin saldo suficiente en la Cuenta Corriente del Tesoro ni superávit fiscal (requiere al menos $0,45 B) para comprar divisas al BCRA sin emisión.';
      return {
        accepted: false,
        notice,
        updatedSnapshot: {
          ...current,
          ministerModeState: {
            ...mState,
            lastCoordinationNotice: notice,
          },
        },
      };
    }
    const spentPesosTrn = round2(Math.min(availablePesosTrn, 0.85));
    const usdPurchasedM = Math.max(
      120,
      Math.round((spentPesosTrn * 1_000_000) / Math.max(300, current.officialFx))
    );
    const nextCash = Math.max(0, round2(treasuryCashTrn - spentPesosTrn));
    const nextTreasuryFxBuffer = (current.treasuryFxBufferUsdM ?? 0) + usdPurchasedM;
    const prevRisk = current.capitalMarkets?.countryRiskBps ?? 1200;
    const notice = `Compra de divisas con superávit: el Tesoro giró $${spentPesosTrn.toFixed(2)} B y adquirió USD ${usdPurchasedM}M para blindar vencimientos externos (-55 pb Riesgo País).`;
    return {
      accepted: true,
      notice,
      updatedSnapshot: {
        ...current,
        treasuryAccountBalanceTrn: nextCash,
        treasuryFxBufferUsdM: nextTreasuryFxBuffer,
        monetaryBaseTrn: Math.max(2, round2(current.monetaryBaseTrn - spentPesosTrn * 0.4)),
        capitalMarkets: current.capitalMarkets
          ? {
              ...current.capitalMarkets,
              countryRiskBps: Math.max(250, prevRisk - 55),
            }
          : current.capitalMarkets,
        ministerModeState: {
          ...mState,
          bcraCoordinationTrustPct: Math.min(100, mState.bcraCoordinationTrustPct + 6),
          lastCoordinationNotice: notice,
        },
      },
    };
  }

  if (action === 'buyback-letras-intransferibles') {
    const availablePesosTrn = treasuryCashTrn + Math.max(0, -current.treasuryDeficitTrn);
    const currentLetrasUsdM = safeFinite(current.letrasIntransferiblesUsdM, 0);
    if (currentLetrasUsdM < 250 || availablePesosTrn < 0.5) {
      const notice =
        currentLetrasUsdM < 250
          ? 'El stock de Letras Intransferibles en el balance del BCRA ya está prácticamente cancelado.'
          : 'Requerís al menos $0,50 B de superávit o caja en la Cuenta Corriente del Tesoro para recomprar Letras Intransferibles.';
      return {
        accepted: false,
        notice,
        updatedSnapshot: {
          ...current,
          ministerModeState: {
            ...mState,
            lastCoordinationNotice: notice,
          },
        },
      };
    }
    const spentPesosTrn = round2(Math.min(availablePesosTrn, 0.9));
    const retiredUsdM = Math.min(currentLetrasUsdM, 800);
    const prevRisk = current.capitalMarkets?.countryRiskBps ?? 1200;
    const notice = `Saneamiento de balance BCRA: Hacienda recompró USD ${retiredUsdM}M de Letras Intransferibles (-$${spentPesosTrn.toFixed(2)} B caja), sumando +5 Credibilidad y +10 Confianza BCRA.`;
    return {
      accepted: true,
      notice,
      updatedSnapshot: {
        ...current,
        treasuryAccountBalanceTrn: Math.max(0, round2(treasuryCashTrn - spentPesosTrn)),
        letrasIntransferiblesUsdM: Math.max(0, currentLetrasUsdM - retiredUsdM),
        netReservesUsdM: current.netReservesUsdM + Math.round(retiredUsdM * 0.35),
        grossReservesUsdM: (current.grossReservesUsdM ?? current.netReservesUsdM + 9500) + Math.round(retiredUsdM * 0.35),
        credibility: Math.min(100, current.credibility + 5),
        capitalMarkets: current.capitalMarkets
          ? {
              ...current.capitalMarkets,
              countryRiskBps: Math.max(250, prevRisk - 70),
            }
          : current.capitalMarkets,
        ministerModeState: {
          ...mState,
          bcraCoordinationTrustPct: Math.min(100, mState.bcraCoordinationTrustPct + 10),
          totalLetrasRetiredUsdM: mState.totalLetrasRetiredUsdM + retiredUsdM,
          lastCoordinationNotice: notice,
        },
      },
    };
  }

  // action === 'emergency-advance'
  if (mState.aiBcraProfile === 'halcon-monetario' && current.treasuryDeficitTrn < 2.4) {
    const notice = `${spec.name} rechazó de plano la asistencia transitoria: su Carta Orgánica impide emitir para el Tesoro salvo colapso sistémico extremo.`;
    return {
      accepted: false,
      notice,
      updatedSnapshot: {
        ...current,
        ministerModeState: {
          ...mState,
          bcraCoordinationTrustPct: Math.max(0, mState.bcraCoordinationTrustPct - 10),
          lastCoordinationNotice: notice,
        },
      },
    };
  }
  const notice = `${spec.name} autorizó un Adelanto Transitorio de Emergencia (+$0,80 B a la caja del Tesoro para este turno) con costo reputacional (-6 Credibilidad y -8 Confianza BCRA).`;
  return {
    accepted: true,
    notice,
    updatedSnapshot: {
      ...current,
      treasuryAccountBalanceTrn: round2(treasuryCashTrn + 0.8),
      credibility: Math.max(0, current.credibility - 6),
      ministerModeState: {
        ...mState,
        activeEmergencyAdvanceApproved: true,
        bcraCoordinationTrustPct: Math.max(0, mState.bcraCoordinationTrustPct - 8),
        lastCoordinationNotice: notice,
      },
    },
  };
}

// ============================================================================
// 4. Negociación Legislativa y Recompra Soberana del Ministro de Economía
// ============================================================================

export function executeMinisterLegislativeVote(
  current: MacroSnapshot,
  proposalId: MinisterLegislativeProposalId
): { passed: boolean; notice: string; updatedSnapshot: MacroSnapshot } {
  const mState = normalizeMinisterModeState(current.ministerModeState);
  const spec = MINISTER_LEGISLATIVE_PROPOSALS[proposalId];
  if (mState.passedLaws.includes(proposalId)) {
    return {
      passed: false,
      notice: `${spec.shortLabel} ya fue sancionada por el Congreso durante tu gestión.`,
      updatedSnapshot: current,
    };
  }

  const supportPct = current.congress?.governingSupportPct ?? 45;
  if (supportPct >= spec.minCongressSupportPct) {
    const prevRisk = current.capitalMarkets?.countryRiskBps ?? 1200;
    const notice = `¡Ley Sancionada! El Congreso aprobó "${spec.title}" con ${supportPct}% de respaldo (${spec.countryRiskDeltaBps} pb Riesgo País).`;
    return {
      passed: true,
      notice,
      updatedSnapshot: {
        ...current,
        credibility: Math.min(100, current.credibility + 5),
        capitalMarkets: current.capitalMarkets
          ? {
              ...current.capitalMarkets,
              countryRiskBps: Math.max(250, prevRisk + spec.countryRiskDeltaBps),
            }
          : current.capitalMarkets,
        ministerModeState: {
          ...mState,
          passedLaws: [...mState.passedLaws, proposalId],
          presidentialTrustPct: Math.min(100, mState.presidentialTrustPct + 8),
          lastLegislativeNotice: notice,
        },
      },
    };
  }

  const missing = spec.minCongressSupportPct - supportPct;
  const notice = `Faltan ${missing}% de votos en el Congreso para aprobar "${spec.shortLabel}" (tenés ${supportPct}%, requiere ≥${spec.minCongressSupportPct}%). Asigná ATN u obras a Gobernadores para sumar bloques dialoguistas.`;
  return {
    passed: false,
    notice,
    updatedSnapshot: {
      ...current,
      ministerModeState: {
        ...mState,
        presidentialTrustPct: Math.max(0, mState.presidentialTrustPct - 2),
        lastLegislativeNotice: notice,
      },
    },
  };
}

export function executeMinisterSovereignBuyback(
  current: MacroSnapshot
): { executed: boolean; notice: string; updatedSnapshot: MacroSnapshot } {
  const mState = normalizeMinisterModeState(current.ministerModeState);
  const fxBuffer = safeFinite(current.treasuryFxBufferUsdM, 0);
  const cashTrn = safeFinite(current.treasuryAccountBalanceTrn, 0);
  if (fxBuffer < 300 && cashTrn < 0.7) {
    const notice =
      'Sin liquidez suficiente para recompra soberana: acumulá al menos USD 300M en la caja USD del Tesoro o $0,70 B en la Cuenta Corriente.';
    return {
      executed: false,
      notice,
      updatedSnapshot: {
        ...current,
        ministerModeState: {
          ...mState,
          lastCoordinationNotice: notice,
        },
      },
    };
  }

  const useUsdBuffer = fxBuffer >= 300;
  const buybackUsdM = useUsdBuffer ? Math.min(600, Math.round(fxBuffer * 0.6)) : 350;
  const nextFxBuffer = useUsdBuffer ? Math.max(0, fxBuffer - buybackUsdM) : fxBuffer;
  const nextCashTrn = useUsdBuffer ? cashTrn : Math.max(0, round2(cashTrn - 0.65));
  const prevRisk = current.capitalMarkets?.countryRiskBps ?? 1200;
  const riskCutBps = Math.round(buybackUsdM * 0.24);
  const notice = `Recompra Soberana ejecutada por USD ${buybackUsdM}M bajo la par: Riesgo País -${riskCutBps} pb y +4 Credibilidad de mercado.`;

  return {
    executed: true,
    notice,
    updatedSnapshot: {
      ...current,
      treasuryFxBufferUsdM: nextFxBuffer,
      treasuryAccountBalanceTrn: nextCashTrn,
      credibility: Math.min(100, current.credibility + 4),
      capitalMarkets: current.capitalMarkets
        ? {
            ...current.capitalMarkets,
            countryRiskBps: Math.max(250, prevRisk - riskCutBps),
          }
        : current.capitalMarkets,
      ministerModeState: {
        ...mState,
        totalSovereignBuybacksUsdM: mState.totalSovereignBuybacksUsdM + buybackUsdM,
        lastCoordinationNotice: notice,
      },
    },
  };
}
