/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { Loader2, RotateCcw, Send } from 'lucide-react';
import { BankingStressModal } from './components/BankingStressModal';
import { BankStressTestModal } from './components/BankStressTestModal';
import { CabinetArbitrationModal } from './components/CabinetArbitrationModal';
import { CashCrisisModal } from './components/CashCrisisModal';
import { CrisisRoomModal } from './components/CrisisRoomModal';
import { EconomicCalendarStrip } from './components/EconomicCalendarStrip';
import { EconomyMinisterControlsPanel } from './components/EconomyMinisterControlsPanel';
import { ImfAuditModal } from './components/ImfAuditModal';
import { LiquidityAgreementModal } from './components/LiquidityAgreementModal';
import { LiveNewsTicker } from './components/LiveNewsTicker';
import { MacroChartsPanel } from './components/MacroChartsPanel';
import { MandateOutcomeModal } from './components/MandateOutcomeModal';
import { NegotiationTableModal } from './components/NegotiationTableModal';
import { PodiumPanel } from './components/PodiumPanel';
import { PolicyControlsPanel } from './components/PolicyControlsPanel';
import { ProfitDistributionModal } from './components/ProfitDistributionModal';
import { QuarterlyStaffReportModal } from './components/QuarterlyStaffReportModal';
import { QuincenaTwoDeskModal } from './components/QuincenaTwoDeskModal';
import { ScenarioSelector } from './components/ScenarioSelector';
import { SemestralRatingModal } from './components/SemestralRatingModal';
import { SystemicEventModal } from './components/SystemicEventModal';
import { TechnicalBulletinModal } from './components/TechnicalBulletinModal';
import { TopKpiBar } from './components/TopKpiBar';
import { TreasuryAuctionModal } from './components/TreasuryAuctionModal';
import {
  buildQuarterlyStaffReport,
  type QuarterlyStaffReportData,
  type StaffReportStamp,
} from './utils/visualEnhancements';
import {
  applyEconomyMinisterToSnapshot,
  applyExecutiveTechnicalBoardPolicy,
  applyImfAuditDecision,
  applyMarketEvaluation,
  applyNominalAnchorSwitch,
  applyPresidentArchetypeToSnapshot,
  applyProfitDistributionChoice,
  applySandboxManualShock,
  applyTreasuryAuctionDecision,
  areControlsModified,
  buildPressRoomQuestion,
  calculateAnnualProfitDistribution,
  calculateBaseTurn,
  calculateCityThermometer,
  calculateMandateScore,
  clonePolicyBaseline,
  computeTnaForRealSpread,
  countActiveCepoLayers,
  createBlackSwanEvent,
  createCityLeakEvent,
  createEventMilestone,
  createInitialCreditRating,
  createInitialEventDirectorState,
  createInitialMaturityWall,
  createInitialNominalAnchorState,
  createSeededTurnRng,
  createShortChallengeScenario,
  createTreasuryAuctionEvent,
  type CurrencyBoardExitMode,
  DEFAULT_PRESIDENT_ARCHETYPE,
  deriveExchangeRegimeFromCepo,
  detectTurnMilestones,
  disburseMultilateralLoan,
  evaluateManagementStyle,
  evaluateMandateStatus,
  evaluatePreventiveRiskSemaphore,
  evaluateSemestralCreditRating,
  executeBoprealAuction,
  executeGoldOperation,
  executeInvestorRoadshow,
  executeLelinkAuction,
  executeOpenMarketOperation,
  executeSovereignBondBuyback,
  executeVoluntaryDebtSwap,
  exitCurrencyBoard,
  generateDeterministicCompetitiveShock,
  generateRandomWorldSeed,
  generateScenarioByDifficulty,
  hashSeedToUint32,
  MANAGEMENT_STYLE_CATALOG,
  MAX_IMF_WAIVERS,
  negotiateFiscalMonetaryPact,
  NOMINAL_ANCHOR_META,
  normalizePresidentArchetype,
  PRESIDENT_ARCHETYPES,
  requestProactiveImfAdvance,
  resolveBankingStressEvent,
  resolveCityLeakChoice,
  resolveEffectivePassiveRateTna,
  resolveLegislativeAgendaEvent,
  applyTacticalBulletToSnapshot,
  createNegotiationTable,
  dissolveFiduciaryTrustFund,
  enactObrasSocialesDeregulation,
  enqueueStructuralDelayedEffects,
  evaluateMidMonthQuincena1,
  interveneIndecMethodology,
  launchEnergyPipelineScheme,
  negotiateCiadiSettlementTranche,
  privatizeStateEnterprise,
  resolveCabinetArbitrationChoice,
  resolveCashCrisisChoice,
  resolveNegotiationTable,
  resolveProvincialDebtDilemma,
  resolvePutsExecutionChoice,
  resolveSystemicEventChoice,
  sanitizeSnapshot,
  sanitizeStateEnterprise,
  simulateBaselineAutopilot,
  toggleBilateralSmlBrazil,
  toggleChinaSwapFreeUse,
  toggleSwapTranche,
  updateFxBandConfig,
} from './engine/macroEngine';
import {
  advanceCrisisRoomPhase,
  applyExecutiveNormativaComA,
  executeIrreversibleRegimeSwitch,
  extendMandateForSecondTerm,
  issueBudgetTechnicalOpinion,
  proposeBcraBill,
  toggleStateEntityAgreement,
} from './engine/etapa6Engine';
import {
  applyGranularDelegation,
  computeAutopilotMicrostructure,
  createDefaultGranularDelegation,
  normalizeArcaFxAudit,
  normalizeMicrostructure,
  resolveProvincialQuasiCurrencyChoice,
} from './engine/etapa7Engine';
import {
  applyStandingOrderToPolicy,
  backfillBoardMinutesT3,
  createBoardMinuteEntry,
  createDefaultStandingOrderConfig,
  evaluateStandingOrderPause,
  normalizeStandingOrderConfig,
} from './engine/etapa8Engine';
import {
  resolveCabinetSummitChoice,
  resolvePresidentialPressureChoice,
  resolveSectoralConflictChoice,
} from './engine/finalExpansionEngine';
import {
  AI_BCRA_PROFILES,
  createDefaultEconomyMinisterPolicy,
  createInitialMinisterModeState,
  executeHaciendaBcraNegotiation,
  executeMinisterSovereignBuyback,
  normalizeEconomyMinisterPolicy,
  normalizeMinisterModeState,
} from './engine/aiCounterpart';
import {
  approveRigiSectorProject,
  computeMinisterCrossImpactPreview,
  enactDeregulationPackage,
  executeDualBondVoluntarySwap,
  executeTreasuryFxPurchaseWithSurplus,
  executeVoluntaryCurveExtensionSwap,
  issueNyLawInternationalBond,
  launchAssetRegularizationBlanqueo,
  launchEnergyInfrastructurePlan,
  launchExportIncentiveWindow,
  launchTaxMoratoria,
  proposeQuarterlyJointBcraPact,
  settleCammesaFloatingDebt,
  signBilateralTradeAgreement,
  signRegionalFiscalPact,
  submitMinisterLawWithTrack,
  toggleAntidumpingMeasures,
  toggleBudgetReconduction,
  toggleCustomsAudit,
  toggleSectoralImportQuotas,
} from './engine/etapa10MinisterEngine';
import {
  authorizeNewFinancialEntity,
  issueBcraSustainabilityOpinion,
  runSefycLiquidityInspection,
} from './engine/jurisdictionEngine';
import {
  evaluateCommunicationRequirement,
  generateLocalFinalReport,
  generateLocalMarketEvaluation,
  generateSilentTurnEvaluation,
} from './simulation/liveAnalysis';
import {
  createLiquidityAgreement,
  formatMandateDate,
  getScenarioConfigById,
  isShortChallengeId,
  SCENARIOS,
  tnaToTem,
  TOTAL_MANDATE_MONTHS,
} from './simulation/scenarios';
import {
  clearMandateHistory,
  clearMandateSession,
  loadMandateHistory,
  loadMandateSession,
  saveMandateSession,
  upsertMandateHistoryRecord,
  type SavedMandateSession,
} from './simulation/storage';
import type {
  ActiveNegotiationTable,
  AiBcraProfileId,
  BankingStressChoice,
  BcraBillId,
  BilateralTradeAgreementId,
  BlackSwanEventId,
  BoardComplexityMode,
  BudgetOpinionChoice,
  CabinetArbitrationChoice,
  CityLeakChoice,
  CityLeakType,
  ConditionalStandingOrderConfig,
  CrisisRoomChoiceId,
  DebtSwapIndexation,
  EconomicShock,
  EconomyMinisterPolicy,
  FinalReportData,
  FiscalPactType,
  FxBandDefenseMode,
  FxBandWidthPct,
  GameMode,
  GoldOperationAction,
  GranularDelegationConfig,
  HaciendaBcraNegotiationAction,
  ImfAuditChoice,
  ImfAuditEvent,
  ImfCorrectiveMeasure,
  IrreversibleRegimeType,
  LegacyScenarioId,
  LegislativeDefenseChoice,
  LiquidityAgreement,
  LiquidityAgreementType,
  MidMonthMarketPulse,
  NegotiationActorId,
  NegotiationCompensationChip,
  NegotiationTopicType,
  RedLineStance,
  TacticalBulletId,
  MacroSnapshot,
  ManagementStyleId,
  MandateHistoryRecord,
  MarketEvaluation,
  MicrostructureState,
  Milestone,
  MinisterLegislativeProposalId,
  MultilateralInstitutionId,
  NominalAnchorRegime,
  NormativaComAState,
  PlayerRole,
  PolicyDecision,
  PresidentArchetypeId,
  ProfitDistributionChoice,
  ProfitDistributionEvent,
  ProvincialQuasiCurrencyChoice,
  PutsExecutionChoice,
  RealMinisterId,
  RoadshowSpeechTone,
  RofexContract,
  SandboxShockId,
  ScenarioConfig,
  ScenarioId,
  SectoralConflictChoice,
  SectorMessages,
  SemestralRatingReport,
  SovereignBuybackSource,
  StateEntityAgreementId,
  SwapTrancheId,
  TreasuryAuctionChoice,
  TreasuryAuctionEvent,
  DeregulationPackageId,
  FiscalProgramId,
  LegislativeTrackMode,
  RegionalBlocId,
  RigiProjectId,
  TreasuryFxPurchaseSource,
  TurnLogEntry,
} from './simulation/types';
import { formatNumber, formatUsdM } from './utils/formatters';

interface ActiveSession {
  runId: string;
  scenarioId: ScenarioId;
  scenarioConfig: ScenarioConfig;
  gameMode: GameMode;
  playerRole: PlayerRole;
  aiBcraProfile: AiBcraProfileId;
  competitiveSeed: string | null;
  presidentArchetype: PresidentArchetypeId;
  ministerId?: RealMinisterId | null;
  history: MacroSnapshot[];
  trailingInflations: number[];
  unsterilizedLagQueueTrn: number[];
  activeRofexContracts: RofexContract[];
  activeAgreement: LiquidityAgreement | null;
  pendingImfAudit: ImfAuditEvent | null;
  imfWaiversUsed: number;
  latestImfNotice: string | null;
  pendingAuction: TreasuryAuctionEvent | null;
  pendingProfitDistribution: ProfitDistributionEvent | null;
  pendingRatingReport: SemestralRatingReport | null;
  pendingStaffReport: QuarterlyStaffReportData | null;
  latestStaffReport: QuarterlyStaffReportData | null;
  resolvedAuctionMonths: number[];
  resolvedProfitDistributionMonths: number[];
  latestAuctionNotice: string | null;
  currentShock: EconomicShock;
  sectorMessages: SectorMessages;
  advisorTip: string;
  policy: PolicyDecision;
  turnStartPolicy: Omit<PolicyDecision, 'statement'>;
  turnLogs: TurnLogEntry[];
  milestones: Milestone[];
  turnShocks: EconomicShock[];
  lastSandboxNotice: string | null;
  lastAnchorNotice: string | null;
  lastDebtSwapNotice: string | null;
  lastScenarioNotice: string | null;
  lastLelinkNotice: string | null;
  lastOmaNotice: string | null;
  lastBoprealNotice: string | null;
  lastSwapTrancheNotice: string | null;
  lastFiscalNotice: string | null;
  lastDiplomacyNotice: string | null;
  lastBuybackNotice: string | null;
  lastGoldNotice: string | null;
}

const API_TIMEOUT_MS = 25000;

function generateRunId(scenarioId: ScenarioId): string {
  return `${scenarioId}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function resolveFallbackScenarioConfig(scenarioId: ScenarioId): ScenarioConfig {
  if (isShortChallengeId(scenarioId)) {
    return getScenarioConfigById(scenarioId);
  }
  if (scenarioId in SCENARIOS) {
    return SCENARIOS[scenarioId as LegacyScenarioId];
  }
  if (
    scenarioId === 'estabilizacion-ordenada' ||
    scenarioId === 'equilibrio-fragil' ||
    scenarioId === 'colapso-sistemico'
  ) {
    return generateScenarioByDifficulty(scenarioId);
  }
  return SCENARIOS['herencia-critica'];
}

function createInitialSession(
  cfg: ScenarioConfig,
  gameMode: GameMode = 'standard',
  nominalAnchor: NominalAnchorRegime = 'inflation-targeting',
  presidentArchetype: PresidentArchetypeId = DEFAULT_PRESIDENT_ARCHETYPE,
  competitiveSeed: string | null = null,
  ministerId: RealMinisterId | null = null,
  playerRole: PlayerRole = 'bcra-president',
  aiBcraProfile: AiBcraProfileId = 'gradualista-coordinado',
  launchMeta?: { fiscalProgram?: FiscalProgramId; bcraIdentityName?: string | null }
): ActiveSession {
  const safeArchetype = normalizePresidentArchetype(presidentArchetype);
  const initialActiveRepoTna = Math.min(1000, cfg.initialPolicy.policyRateTna + 15);
  const archetypeSnapshot = applyPresidentArchetypeToSnapshot(
    {
      ...cfg.initialState,
      activeRepoRateTna: initialActiveRepoTna,
      nominalAnchor: createInitialNominalAnchorState(nominalAnchor, cfg.initialState),
      maturityWall: createInitialMaturityWall(cfg.initialState.remuneratedLiabilitiesTrn),
      playerRole,
      fiscalProgram: launchMeta?.fiscalProgram ?? cfg.initialState.fiscalProgram,
      bcraIdentityName: launchMeta?.bcraIdentityName ?? cfg.initialState.bcraIdentityName,
      ministerModeState:
        playerRole === 'economy-minister'
          ? createInitialMinisterModeState(aiBcraProfile, cfg.initialState)
          : undefined,
    },
    safeArchetype
  );
  const baseInitialSnapshot =
    ministerId && archetypeSnapshot.minister?.id !== ministerId
      ? applyEconomyMinisterToSnapshot(archetypeSnapshot, ministerId)
      : archetypeSnapshot;
  const sessionWorldSeed =
    competitiveSeed && competitiveSeed.trim().length > 0
      ? competitiveSeed.trim().toUpperCase()
      : generateRandomWorldSeed();
  const initialSnapshot = sanitizeSnapshot({
    ...baseInitialSnapshot,
    playerRole,
    fiscalProgram: launchMeta?.fiscalProgram ?? baseInitialSnapshot.fiscalProgram,
    bcraIdentityName: launchMeta?.bcraIdentityName ?? baseInitialSnapshot.bcraIdentityName,
    ministerModeState:
      playerRole === 'economy-minister'
        ? createInitialMinisterModeState(aiBcraProfile, baseInitialSnapshot)
        : undefined,
    worldSeed: sessionWorldSeed,
    eventDirector: createInitialEventDirectorState(sessionWorldSeed),
    pendingSystemicEvent: null,
  });
  const defaultMinisterPolicy =
    playerRole === 'economy-minister' ? createDefaultEconomyMinisterPolicy() : undefined;
  const baseline = clonePolicyBaseline({
    ...cfg.initialPolicy,
    activeRepoRateTna: initialActiveRepoTna,
    minPlazoFijoRateTna: cfg.initialPolicy.minPlazoFijoRateTna ?? cfg.initialPolicy.policyRateTna,
    encajePesoSightPct: initialSnapshot.encajePesoSightPct,
    encajePesoTermPct: initialSnapshot.encajePesoTermPct,
    encajeUsdPct: initialSnapshot.encajeUsdPct,
    termEncajeBondIntegrationPct: initialSnapshot.termEncajeBondIntegrationPct ?? 0,
    productiveCreditQuotaPct: initialSnapshot.productiveCreditQuotaPct ?? 0,
    cepoStockDebtRestriction: initialSnapshot.cepoStockDebtRestriction,
    conditionalBuyUnlimited: false,
    fxCircuitBreakerEnabled: false,
    ministerPolicy: defaultMinisterPolicy,
  });
  const anchorLabel = NOMINAL_ANCHOR_META[nominalAnchor].label;
  const archetypeLabel = PRESIDENT_ARCHETYPES[safeArchetype].shortLabel;
  const aiBcraLabel = AI_BCRA_PROFILES[aiBcraProfile].name;
  const startMilestone = createEventMilestone(
    'mandate-start',
    playerRole === 'economy-minister'
      ? gameMode === 'sandbox'
        ? 'Inicio de Laboratorio Fiscal (Hacienda)'
        : 'Asunción en el Palacio de Hacienda'
      : gameMode === 'sandbox'
        ? 'Inicio de Laboratorio Sandbox'
        : 'Asunción del Directorio',
    playerRole === 'economy-minister'
      ? `Inicio de gestión como Ministro de Economía en "${cfg.name}" frente a un BCRA conducido por IA (${aiBcraLabel}). Resultado fiscal inicial: ${initialSnapshot.treasuryDeficitTrn <= 0 ? 'Superávit' : 'Déficit'} $${Math.abs(initialSnapshot.treasuryDeficitTrn).toFixed(2)} B.`
      : gameMode === 'sandbox'
        ? `Apertura del laboratorio económico en "${cfg.name}" (${archetypeLabel}) con ancla "${anchorLabel}" sin límite de meses ni destitución.`
        : `Inicio del mandato en "${cfg.name}" como ${archetypeLabel} bajo "${anchorLabel}" con IPC ${initialSnapshot.monthlyInflation.toFixed(1)}% mensual y reservas netas USD ${initialSnapshot.netReservesUsdM.toLocaleString('es-AR')}M.`,
    'political',
    initialSnapshot
  );
  const effectiveMinister = initialSnapshot.minister;
  const ministerChanged =
    Boolean(effectiveMinister) &&
    (effectiveMinister?.id !== cfg.initialState.minister?.id ||
      effectiveMinister?.id !== archetypeSnapshot.minister?.id);
  const resolvedEconomyMinistryMsg =
    playerRole === 'economy-minister'
      ? `Conducís el Palacio de Hacienda frente a un BCRA IA (${aiBcraLabel}). Coordiná equilibrio fiscal, licitaciones de deuda y apoyos en el Congreso.`
      : ministerChanged && effectiveMinister
        ? effectiveMinister.profile === 'orthodox-fiscal'
          ? `${effectiveMinister.name} exige sostener cero emisión fiscal y disciplina monetaria para consolidar el superávit primario.`
          : effectiveMinister.profile === 'pro-consumption'
            ? `${effectiveMinister.name} presiona por sostener el crédito productivo y evitar que la actividad (${initialSnapshot.activityIndex.toFixed(1)} pts) caiga en recesión.`
            : `${effectiveMinister.name} acompaña el ordenamiento macro inicial, pero exigirá resultados visibles en 6 meses.`
        : cfg.initialSectorMessages.economyMinistry;
  return {
    runId: generateRunId(cfg.id),
    scenarioId: cfg.id,
    scenarioConfig: cfg,
    gameMode,
    playerRole,
    aiBcraProfile,
    competitiveSeed: competitiveSeed && competitiveSeed.trim().length > 0 ? competitiveSeed.trim().toUpperCase() : null,
    presidentArchetype: safeArchetype,
    ministerId: ministerId ?? initialSnapshot.minister?.id ?? null,
    history: [...cfg.preMandateHistory, initialSnapshot],
    trailingInflations: [...cfg.trailingMonthlyInflations],
    unsterilizedLagQueueTrn: [],
    activeRofexContracts: [],
    activeAgreement: null,
    pendingImfAudit: null,
    imfWaiversUsed: 0,
    latestImfNotice: null,
    pendingAuction: null,
    pendingProfitDistribution: null,
    pendingRatingReport: null,
    pendingStaffReport: null,
    latestStaffReport: null,
    resolvedAuctionMonths: [],
    resolvedProfitDistributionMonths: [],
    latestAuctionNotice: null,
    currentShock: cfg.initialShock,
    sectorMessages: {
      ...cfg.initialSectorMessages,
      economyMinistry: resolvedEconomyMinistryMsg,
    },
    advisorTip:
      playerRole === 'economy-minister'
        ? `Prioridad en Hacienda: sostené un rollover >100% en las licitaciones del Tesoro, evitá que el déficit supere $2,2 B y construí votos en el Congreso con ATN u obras federales.`
        : cfg.initialAdvisorTip,
    policy: {
      ...baseline,
      cepoLayers: { ...baseline.cepoLayers },
      ministerPolicy: defaultMinisterPolicy ? { ...defaultMinisterPolicy } : undefined,
      statement: '',
    },
    turnStartPolicy: baseline,
    turnLogs: [],
    milestones: [startMilestone],
    turnShocks: [],
    lastSandboxNotice: null,
    lastAnchorNotice: null,
    lastDebtSwapNotice: null,
    lastScenarioNotice: null,
    lastLelinkNotice: null,
    lastOmaNotice: null,
    lastBoprealNotice: null,
    lastSwapTrancheNotice: null,
    lastFiscalNotice: null,
    lastDiplomacyNotice: null,
    lastBuybackNotice: null,
    lastGoldNotice: null,
  };
}

function hydrateSessionFromSaved(saved: SavedMandateSession): ActiveSession {
  const resolvedScenarioConfig =
    saved.scenarioConfig ?? resolveFallbackScenarioConfig(saved.scenarioId);
  const normalizedActiveRepo = Math.max(
    saved.policy.policyRateTna,
    saved.policy.activeRepoRateTna ?? Math.min(1000, saved.policy.policyRateTna + 15)
  );
  const baseline = clonePolicyBaseline({
    ...saved.policy,
    activeRepoRateTna: normalizedActiveRepo,
  });
  const rawCleanHistory = saved.history.map((snap) => sanitizeSnapshot(snap));
  const lastIdx = rawCleanHistory.length - 1;
  const latest = rawCleanHistory[lastIdx];
  const restoredArchetype = normalizePresidentArchetype(
    saved.presidentArchetype ?? latest.presidentArchetype,
    DEFAULT_PRESIDENT_ARCHETYPE
  );
  const restoredPlayerRole: PlayerRole =
    saved.playerRole ?? latest.playerRole ?? 'bcra-president';
  const restoredAiBcraProfile: AiBcraProfileId =
    saved.aiBcraProfile ?? latest.ministerModeState?.aiBcraProfile ?? 'gradualista-coordinado';
  const hydratedLatest = sanitizeSnapshot({
    ...latest,
    activeRepoRateTna: latest.activeRepoRateTna ?? normalizedActiveRepo,
    nominalAnchor:
      latest.nominalAnchor ?? createInitialNominalAnchorState('inflation-targeting', latest),
    maturityWall:
      latest.maturityWall ?? createInitialMaturityWall(latest.remuneratedLiabilitiesTrn),
    victoryTargets: latest.victoryTargets ?? resolvedScenarioConfig.victoryTargets,
    presidentArchetype: restoredArchetype,
    playerRole: restoredPlayerRole,
    ministerModeState:
      restoredPlayerRole === 'economy-minister'
        ? normalizeMinisterModeState(latest.ministerModeState, restoredAiBcraProfile)
        : latest.ministerModeState,
  });
  const cleanHistory = [...rawCleanHistory.slice(0, -1), hydratedLatest];
  const fallbackStartSnap =
    cleanHistory.find((s) => s.month >= 1) ?? cleanHistory[cleanHistory.length - 1];
  const restoredMilestones =
    saved.milestones && saved.milestones.length > 0
      ? saved.milestones
      : [
          createEventMilestone(
            'mandate-start',
            saved.gameMode === 'sandbox' ? 'Inicio de Laboratorio Sandbox' : 'Asunción del Directorio',
            'Mandato retomado desde sesión guardada en la terminal.',
            'political',
            fallbackStartSnap
          ),
        ];

  return {
    runId: saved.runId ?? generateRunId(saved.scenarioId),
    scenarioId: saved.scenarioId,
    scenarioConfig: resolvedScenarioConfig,
    gameMode: saved.gameMode ?? 'standard',
    playerRole: restoredPlayerRole,
    aiBcraProfile: restoredAiBcraProfile,
    competitiveSeed: saved.competitiveSeed ?? null,
    presidentArchetype: restoredArchetype,
    history: cleanHistory,
    trailingInflations: saved.trailingInflations,
    unsterilizedLagQueueTrn: saved.unsterilizedLagQueueTrn,
    activeRofexContracts: saved.activeRofexContracts,
    activeAgreement: saved.activeAgreement,
    pendingImfAudit: saved.pendingImfAudit ?? null,
    imfWaiversUsed: saved.imfWaiversUsed ?? 0,
    latestImfNotice: saved.latestImfNotice ?? null,
    pendingAuction: saved.pendingAuction,
    pendingProfitDistribution: saved.pendingProfitDistribution ?? null,
    pendingRatingReport: saved.pendingRatingReport ?? null,
    pendingStaffReport: null,
    latestStaffReport: null,
    resolvedAuctionMonths: saved.resolvedAuctionMonths,
    resolvedProfitDistributionMonths: saved.resolvedProfitDistributionMonths ?? [],
    latestAuctionNotice: saved.latestAuctionNotice,
    currentShock: saved.currentShock,
    sectorMessages: saved.sectorMessages,
    advisorTip: saved.advisorTip,
    policy: {
      ...saved.policy,
      activeRepoRateTna: normalizedActiveRepo,
      cepoLayers: { ...baseline.cepoLayers },
      exchangeRegime: baseline.exchangeRegime,
      ministerPolicy:
        restoredPlayerRole === 'economy-minister'
          ? normalizeEconomyMinisterPolicy(saved.policy.ministerPolicy)
          : saved.policy.ministerPolicy,
    },
    turnStartPolicy: baseline,
    turnLogs: saved.turnLogs,
    milestones: restoredMilestones,
    turnShocks: saved.turnShocks ?? [],
    lastSandboxNotice: null,
    lastAnchorNotice: null,
    lastDebtSwapNotice: null,
    lastScenarioNotice: null,
    lastLelinkNotice: null,
    lastOmaNotice: null,
    lastBoprealNotice: null,
    lastSwapTrancheNotice: null,
    lastFiscalNotice: null,
    lastDiplomacyNotice: null,
    lastBuybackNotice: null,
    lastGoldNotice: null,
  };
}

function getAutostartConfig(): {
  scenarioConfig: ScenarioConfig | null;
  sandbox: boolean;
  anchor: NominalAnchorRegime;
  archetype: PresidentArchetypeId;
  competitiveSeed: string | null;
  demoBlackSwan: BlackSwanEventId | null;
  demoAuction: boolean;
  demoOutcome: 'victory' | 'defeat' | null;
  demoAtmosphere: 'red-alert' | 'stability' | null;
  demoImfAudit: boolean;
  demoElection: boolean;
  demoRating: boolean;
  demoLeak: CityLeakType | null;
  demoStyle: ManagementStyleId | null;
  demoStaffReport: 'approved' | 'watch' | 'waiver' | null;
} {
  if (typeof window === 'undefined') {
    return {
      scenarioConfig: null,
      sandbox: false,
      anchor: 'inflation-targeting',
      archetype: DEFAULT_PRESIDENT_ARCHETYPE,
      competitiveSeed: null,
      demoBlackSwan: null,
      demoAuction: false,
      demoOutcome: null,
      demoAtmosphere: null,
      demoImfAudit: false,
      demoElection: false,
      demoRating: false,
      demoLeak: null,
      demoStyle: null,
      demoStaffReport: null,
    };
  }
  const params = new URLSearchParams(window.location.search);
  const auto = params.get('autostart');
  const sandbox = params.get('sandbox') === '1';
  const rawAnchor = params.get('anchor');
  const anchor: NominalAnchorRegime =
    rawAnchor === 'monetary-aggregates' ||
    rawAnchor === 'fx-bands' ||
    rawAnchor === 'regional-basket'
      ? rawAnchor
      : 'inflation-targeting';
  const archetype = normalizePresidentArchetype(
    params.get('archetype'),
    DEFAULT_PRESIDENT_ARCHETYPE
  );
  const rawBs = params.get('demoBlackSwan');
  const demoBlackSwan: BlackSwanEventId | null =
    rawBs === 'historic-drought' ||
    rawBs === 'super-dollar-fed' ||
    rawBs === 'brazil-devaluation' ||
    rawBs === 'financial-tailwind'
      ? rawBs
      : null;
  const demoAuction = params.get('demoAuction') === '1';
  const rawOutcome = params.get('demoOutcome');
  const demoOutcome: 'victory' | 'defeat' | null =
    rawOutcome === '1' || rawOutcome === 'victory'
      ? 'victory'
      : rawOutcome === 'defeat'
        ? 'defeat'
        : null;
  const rawAtmosphere = params.get('demoAtmosphere');
  const demoAtmosphere: 'red-alert' | 'stability' | null =
    rawAtmosphere === 'red-alert' || rawAtmosphere === 'stability' ? rawAtmosphere : null;
  const demoImfAudit = params.get('demoImfAudit') === '1';
  const demoElection = params.get('demoElection') === '1';
  const demoRating = params.get('demoRating') === '1';
  const rawLeak = params.get('demoLeak');
  const demoLeak: CityLeakType | null =
    rawLeak === 'fx-devaluation' ||
    rawLeak === 'surprise-rate-cut' ||
    rawLeak === 'encajes-corralito' ||
    rawLeak === 'treasury-printing'
      ? rawLeak
      : null;
  const rawStyle = params.get('demoStyle');
  const demoStyle: ManagementStyleId | null =
    rawStyle === 'surgeon' ||
    rawStyle === 'orthodox-hawk' ||
    rawStyle === 'fx-anchor-voluntarist'
      ? rawStyle
      : null;
  const rawStaffReport = params.get('demoStaffReport');
  const demoStaffReport: 'approved' | 'watch' | 'waiver' | null =
    rawStaffReport === 'approved' || rawStaffReport === 'watch' || rawStaffReport === 'waiver'
      ? rawStaffReport
      : null;

  const rawSeed = params.get('seed');
  const competitiveSeed =
    rawSeed && rawSeed.trim().length > 0
      ? rawSeed.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 24)
      : null;
  const seededOpts = competitiveSeed
    ? { seed: hashSeedToUint32(`${competitiveSeed}::${auto ?? 'equilibrio-fragil'}::random::month-1`) }
    : undefined;

  let scenarioConfig: ScenarioConfig | null = null;
  if (isShortChallengeId(auto)) {
    scenarioConfig = createShortChallengeScenario(auto, archetype);
  } else if (auto === 'estabilizacion-ordenada') {
    scenarioConfig = generateScenarioByDifficulty('estabilizacion-ordenada', seededOpts);
  } else if (auto === 'equilibrio-fragil') {
    scenarioConfig = generateScenarioByDifficulty('equilibrio-fragil', seededOpts);
  } else if (auto === 'colapso-sistemico') {
    scenarioConfig = generateScenarioByDifficulty('colapso-sistemico', seededOpts);
  } else if (auto === '1') {
    scenarioConfig = generateScenarioByDifficulty('equilibrio-fragil', seededOpts);
  } else if (auto === 'herencia-critica') {
    scenarioConfig = generateScenarioByDifficulty('herencia-critica', seededOpts);
  } else if (auto === '2' || auto === 'atraso-elecciones') {
    scenarioConfig = SCENARIOS['atraso-elecciones'];
  } else if (auto === '3' || auto === 'estabilizacion-fragil') {
    scenarioConfig = SCENARIOS['estabilizacion-fragil'];
  } else if (auto === '4' || auto === 'caja-conversion') {
    scenarioConfig = SCENARIOS['caja-conversion'];
  } else if (auto === '5' || auto === 'super-ciclo-commodities') {
    scenarioConfig = SCENARIOS['super-ciclo-commodities'];
  } else if (auto === '6' || auto === 'silla-caliente') {
    scenarioConfig = SCENARIOS['silla-caliente'];
  }

  return {
    scenarioConfig,
    sandbox,
    anchor,
    archetype,
    competitiveSeed,
    demoBlackSwan,
    demoAuction,
    demoOutcome,
    demoAtmosphere,
    demoImfAudit,
    demoElection,
    demoRating,
    demoLeak,
    demoStyle,
    demoStaffReport,
  };
}

async function fetchJsonWithTimeout(url: string, body: unknown, timeoutMs: number): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    const data = await response.json().catch(() => null);
    if (!response.ok || !data) {
      throw new Error(data?.error || `Error del servidor (${response.status})`);
    }
    return data;
  } finally {
    clearTimeout(timer);
  }
}

export default function App() {
  const [boardMode, setBoardMode] = useState<BoardComplexityMode>(() => {
    try {
      const saved = window.localStorage.getItem('bcra_board_complexity_mode_v1');
      return saved === 'executive' ? 'executive' : 'full';
    } catch {
      return 'full';
    }
  });
  const handleBoardModeChange = (nextMode: BoardComplexityMode) => {
    setBoardMode(nextMode);
    try {
      window.localStorage.setItem('bcra_board_complexity_mode_v1', nextMode);
    } catch {
      // ignore storage errors
    }
  };
  const [delegation, setDelegation] = useState<GranularDelegationConfig>(() =>
    createDefaultGranularDelegation()
  );
  const handleToggleDelegation = (key: keyof GranularDelegationConfig) => {
    setDelegation((prev) => ({ ...prev, [key]: !prev[key] }));
  };
  const [standingOrderConfig, setStandingOrderConfig] = useState<ConditionalStandingOrderConfig>(
    () => createDefaultStandingOrderConfig()
  );
  const [isStandingOrderRunning, setIsStandingOrderRunning] = useState(false);
  const [standingOrderProgress, setStandingOrderProgress] = useState(0);
  const [standingOrderAlert, setStandingOrderAlert] = useState<{
    reason: string;
    severity: 'info' | 'warning' | 'critical';
  } | null>(null);
  const stopStandingOrderRef = useRef(false);

  const handleStandingOrderChange = (patch: Partial<ConditionalStandingOrderConfig>) => {
    setStandingOrderConfig((prev) => normalizeStandingOrderConfig({ ...prev, ...patch }));
  };
  const handleStopStandingOrder = () => {
    stopStandingOrderRef.current = true;
  };
  const [savedSession, setSavedSession] = useState<SavedMandateSession | null>(() => loadMandateSession());
  const [mandateHistory, setMandateHistory] = useState<MandateHistoryRecord[]>(() => loadMandateHistory());
  const [session, setSession] = useState<ActiveSession | null>(() => {
    const {
      scenarioConfig,
      sandbox,
      anchor,
      archetype,
      competitiveSeed,
      demoBlackSwan,
      demoAuction,
      demoOutcome,
      demoAtmosphere,
      demoImfAudit,
      demoElection,
      demoRating,
      demoLeak,
      demoStyle,
      demoStaffReport,
    } = getAutostartConfig();
    if (!scenarioConfig) return null;
    const initial = createInitialSession(
      scenarioConfig,
      sandbox ? 'sandbox' : 'standard',
      anchor,
      archetype,
      competitiveSeed
    );
    if (demoAtmosphere === 'red-alert') {
      const baseSnap = initial.history[initial.history.length - 1];
      const redSnap = sanitizeSnapshot({
        ...baseSnap,
        monthlyInflation: 17.8,
        remInflation3m: 19.2,
        annualInflation: 248.4,
        netReservesUsdM: -3600,
        fxGap: 88.5,
        credibility: 24,
      });
      initial.history = [...initial.history.slice(0, -1), redSnap];
      initial.policy = {
        ...initial.policy,
        treasuryAssistance: true,
      };
    } else if (demoAtmosphere === 'stability') {
      const baseSnap = initial.history[initial.history.length - 1];
      const prevSnap = initial.history[initial.history.length - 2];
      const targetReserves = Math.max(8500, (prevSnap?.netReservesUsdM ?? 6000) + 1250);
      const stableSnap = sanitizeSnapshot({
        ...baseSnap,
        monthlyInflation: 2.1,
        remInflation3m: 1.9,
        annualInflation: 28.4,
        netReservesUsdM: targetReserves,
        fxGap: 4.5,
        credibility: 82,
      });
      initial.history = [...initial.history.slice(0, -1), stableSnap];
      initial.policy = {
        ...initial.policy,
        treasuryAssistance: false,
      };
    }
    if (demoBlackSwan) {
      const baseSnap = initial.history[initial.history.length - 1];
      const activeEvent = createBlackSwanEvent(demoBlackSwan, baseSnap.month);
      const bsSnap = sanitizeSnapshot({
        ...baseSnap,
        globalContext: {
          ...baseSnap.globalContext,
          fedRatePct:
            demoBlackSwan === 'super-dollar-fed'
              ? Math.max(5.75, baseSnap.globalContext.fedRatePct)
              : baseSnap.globalContext.fedRatePct,
          activeBlackSwan: activeEvent,
          blackSwansTriggeredCount: 1,
          triggeredBlackSwanIds: [demoBlackSwan],
          summary: `${activeEvent.title} (${activeEvent.remainingTurns}/${activeEvent.totalTurns} turnos): ${activeEvent.effectSummary}.`,
        },
      });
      initial.history = [...initial.history.slice(0, -1), bsSnap];
    }
    if (demoElection) {
      const baseSnap = initial.history[initial.history.length - 1];
      const electionSnap = sanitizeSnapshot({
        ...baseSnap,
        month: 22,
        dateLabel: formatMandateDate(22),
      });
      initial.history = [...initial.history.slice(0, -1), electionSnap];
    }
    if (demoImfAudit) {
      const baseSnap = initial.history[initial.history.length - 1];
      const agreement = createLiquidityAgreement(
        'imf-facility',
        1,
        baseSnap.netReservesUsdM,
        0,
        archetype
      );
      const auditSnap = sanitizeSnapshot({
        ...baseSnap,
        month: 3,
        dateLabel: formatMandateDate(3),
        netReservesUsdM: baseSnap.netReservesUsdM + 2600,
      });
      initial.history = [...initial.history.slice(0, -1), auditSnap];
      initial.activeAgreement = agreement;
      initial.pendingImfAudit = {
        month: 3,
        dateLabel: formatMandateDate(3),
        agreementId: agreement.id,
        agreementName: agreement.name,
        scheduledDisbursementUsdM: 1500,
        waiverDisbursementUsdM: 1050,
        waiversUsed: 0,
        maxWaivers: MAX_IMF_WAIVERS,
        reservesTargetUsdM: agreement.targetNetReservesUsdM ?? auditSnap.netReservesUsdM + 1200,
        actualReservesUsdM: auditSnap.netReservesUsdM,
        reservesMet: false,
        zeroEmissionMet: true,
        realRateTargetRequired: false,
        realRateMet: true,
        missedReasons: ['Meta de reservas netas incumplida en la auditoría del Mes 3.'],
      };
    }
    if (demoAuction) {
      const baseSnap = initial.history[initial.history.length - 1];
      initial.pendingAuction = createTreasuryAuctionEvent({ ...baseSnap, month: 3, dateLabel: 'Mar 2027' });
    }
    if (demoOutcome === 'victory') {
      const baseSnap = initial.history[initial.history.length - 1];
      const demoSteps = [
        { month: 4, inf: 8.6, res: baseSnap.netReservesUsdM + 1400, gap: 68, act: 93.4, cred: 42 },
        { month: 8, inf: 5.9, res: baseSnap.netReservesUsdM + 3100, gap: 39, act: 95.8, cred: 54 },
        { month: 14, inf: 3.8, res: baseSnap.netReservesUsdM + 4800, gap: 19, act: 98.1, cred: 64 },
        { month: 24, inf: 2.3, res: baseSnap.netReservesUsdM + 6400, gap: 9.5, act: 100.6, cred: 74 },
        { month: 36, inf: 1.6, res: baseSnap.netReservesUsdM + 7900, gap: 4.2, act: 102.2, cred: 80 },
        { month: TOTAL_MANDATE_MONTHS + 1, inf: 1.1, res: baseSnap.netReservesUsdM + 9200, gap: 1.8, act: 103.4, cred: 84 },
      ];
      const syntheticTrajectory = demoSteps.map((step, idx) =>
        sanitizeSnapshot({
          ...baseSnap,
          month: step.month,
          dateLabel: formatMandateDate(step.month),
          monthlyInflation: step.inf,
          remInflation3m: Number((step.inf + 0.1).toFixed(1)),
          annualInflation: Number((step.inf * 12.5).toFixed(1)),
          fxGap: step.gap,
          financialFx: Math.round(baseSnap.officialFx * (1 + step.gap / 100)),
          netReservesUsdM: step.res,
          activityIndex: step.act,
          credibility: step.cred,
          exchangeRegime: idx >= 3 ? 'free-float' : 'crawling-peg',
          cepoLayers:
            idx >= 3
              ? {
                  importQuotas: false,
                  financialDollarIntervention: false,
                  retailSavingsRestriction: false,
                }
              : baseSnap.cepoLayers,
          sectors: { economyMinistry: 64, banks: 74, exporters: 86 },
        })
      );
      initial.history = [...initial.history, ...syntheticTrajectory];
      initial.turnShocks = demoSteps.map((s) => ({
        ...initial.currentShock,
        id: `demo-shock-m${s.month}`,
      }));
      initial.milestones = [
        ...initial.milestones,
        createEventMilestone(
          'reserves-above-zero',
          'Superación de USD 0 en Reservas Netas',
          'Las reservas netas líquidas pasaron a terreno positivo con acumulación genuina en el MULC.',
          'positive',
          syntheticTrajectory[1]
        ),
        createEventMilestone(
          'cepo-lifted-m24',
          'Levantamiento total del cepo (Unificación exitosa)',
          'Se desactivaron las 3 capas cambiarias hacia Flotación Libre Unificada con reservas y tasa real positiva.',
          'positive',
          syntheticTrajectory[3]
        ),
        createEventMilestone(
          'first-low-inflation-2',
          'Primer mes con inflación < 2%',
          'El IPC mensual perforó el 2% con expectativas REM completamente ancladas.',
          'positive',
          syntheticTrajectory[4]
        ),
      ];
    } else if (demoOutcome === 'defeat') {
      const baseSnap = initial.history[initial.history.length - 1];
      const defeatSteps = [
        { month: 4, inf: 14.5, res: -2400, gap: 95, act: 91.2, cred: 26 },
        { month: 9, inf: 21.8, res: -5600, gap: 132, act: 86.5, cred: 11 },
        { month: 14, inf: 27.4, res: -8100, gap: 168, act: 81.0, cred: 0 },
      ];
      const defeatTrajectory = defeatSteps.map((step) =>
        sanitizeSnapshot({
          ...baseSnap,
          month: step.month,
          dateLabel: formatMandateDate(step.month),
          monthlyInflation: step.inf,
          remInflation3m: Number((step.inf + 2.5).toFixed(1)),
          annualInflation: Number((step.inf * 15).toFixed(1)),
          fxGap: step.gap,
          financialFx: Math.round(baseSnap.officialFx * (1 + step.gap / 100)),
          netReservesUsdM: step.res,
          activityIndex: step.act,
          credibility: step.cred,
          sectors: { economyMinistry: 18, banks: 12, exporters: 24 },
        })
      );
      initial.history = [...initial.history, ...defeatTrajectory];
      initial.turnShocks = defeatSteps.map((s) => ({
        ...initial.currentShock,
        id: `demo-defeat-m${s.month}`,
      }));
    }
    if (demoRating) {
      const baseSnap = initial.history[initial.history.length - 1];
      const prevRating = baseSnap.creditRating ?? createInitialCreditRating(baseSnap);
      const improvedSnap = sanitizeSnapshot({
        ...baseSnap,
        month: 6,
        dateLabel: formatMandateDate(6),
        netReservesUsdM: Math.max(4800, baseSnap.netReservesUsdM + 3800),
        monthlyInflation: Math.min(2.1, baseSnap.monthlyInflation),
        fxGap: Math.min(8.5, baseSnap.fxGap),
        credibility: Math.max(76, baseSnap.credibility + 14),
      });
      const { nextRatingState, report } = evaluateSemestralCreditRating(prevRating, {
        month: 6,
        dateLabel: improvedSnap.dateLabel,
        netReservesUsdM: improvedSnap.netReservesUsdM,
        monthlyInflation: improvedSnap.monthlyInflation,
        fxGap: improvedSnap.fxGap,
        credibility: improvedSnap.credibility,
        nominalAnchor: improvedSnap.nominalAnchor,
        scenarioId: scenarioConfig.id,
      });
      const ratingSnap = sanitizeSnapshot({
        ...improvedSnap,
        creditRating: nextRatingState,
      });
      initial.history = [...initial.history.slice(0, -1), ratingSnap];
      initial.pendingRatingReport = report;
    }
    if (demoLeak) {
      const baseSnap = initial.history[initial.history.length - 1];
      const leakSnap = sanitizeSnapshot({
        ...baseSnap,
        activeCityLeak: createCityLeakEvent(demoLeak, baseSnap.month),
      });
      initial.history = [...initial.history.slice(0, -1), leakSnap];
    }
    if (demoStyle) {
      const baseSnap = initial.history[initial.history.length - 1];
      const styledSnap = sanitizeSnapshot({
        ...baseSnap,
        managementStyle: MANAGEMENT_STYLE_CATALOG[demoStyle],
      });
      initial.history = [...initial.history.slice(0, -1), styledSnap];
    }
    if (demoStaffReport) {
      const baseSnap = initial.history[initial.history.length - 1];
      const agreement = createLiquidityAgreement(
        'imf-facility',
        1,
        baseSnap.netReservesUsdM,
        0,
        archetype
      );
      const stampMap: Record<'approved' | 'watch' | 'waiver', StaffReportStamp> = {
        approved: 'APROBADO',
        watch: 'EN OBSERVACIÓN',
        waiver: 'WAIVER REQUERIDO',
      };
      const quarterBaseReserves =
        agreement.quarterStartReservesUsdM ?? baseSnap.netReservesUsdM;
      const targetGain = agreement.quarterlyReserveGainTargetUsdM ?? 1500;
      const demoReserves =
        demoStaffReport === 'approved'
          ? quarterBaseReserves + targetGain + 420
          : demoStaffReport === 'watch'
            ? quarterBaseReserves + Math.round(targetGain * 0.65)
            : quarterBaseReserves - 450;
      const baseRisk = baseSnap.capitalMarkets?.countryRiskBps ?? 1250;
      const nextRisk =
        demoStaffReport === 'approved'
          ? Math.max(420, baseRisk - 165)
          : demoStaffReport === 'watch'
            ? baseRisk + 35
            : baseRisk + 240;
      const quarterEndSnap = sanitizeSnapshot({
        ...baseSnap,
        month: 3,
        dateLabel: formatMandateDate(3),
        netReservesUsdM: demoReserves,
        monthlyInflation:
          demoStaffReport === 'approved' ? 2.8 : demoStaffReport === 'watch' ? 6.4 : 11.2,
        credibility:
          demoStaffReport === 'approved' ? 76 : demoStaffReport === 'watch' ? 52 : 34,
        capitalMarkets: baseSnap.capitalMarkets
          ? { ...baseSnap.capitalMarkets, countryRiskBps: nextRisk }
          : undefined,
      });
      const syntheticLogs: TurnLogEntry[] =
        demoStaffReport === 'waiver'
          ? [
              {
                month: 2,
                dateLabel: formatMandateDate(2),
                policy: { ...initial.policy, treasuryAssistance: true },
                shockTitle: 'Tensión fiscal trimestral',
                marketReactionHeadline: 'Asistencia extraordinaria al Tesoro presiona expectativas',
                analystQuote: 'El mercado descuenta pedido de Waiver ante el staff del FMI.',
                advisorTip: 'Recomponer disciplina fiscal en el próximo trimestre.',
                credibilityDelta: -4,
                inflationExpectationModifier: 0.6,
                endogenousEmissionTrn: 0.4,
                fiscalEmissionTrn: 1.85,
                rofexLossEmissionTrn: 0,
                agreementEvent: null,
                monthlyInflationResult: 11.2,
                netReservesResultUsdM: demoReserves,
                itcrmResult: baseSnap.itcrm,
              },
            ]
          : [];
      const staffReport = buildQuarterlyStaffReport({
        current: quarterEndSnap,
        quarterStart: baseSnap,
        quarterTurnLogs: syntheticLogs,
        activeAgreement: agreement,
        hadImfAuditBreach: demoStaffReport === 'waiver',
        scheduledDisbursementUsdM: 1500,
        overrideStamp: stampMap[demoStaffReport],
      });
      initial.history = [...initial.history, quarterEndSnap];
      initial.activeAgreement = agreement;
      initial.pendingStaffReport = staffReport;
      initial.latestStaffReport = staffReport;
    }
    return initial;
  });

  const [isEvaluating, setIsEvaluating] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSwapModalOpen, setIsSwapModalOpen] = useState(false);
  const [isSandboxReportOpen, setIsSandboxReportOpen] = useState(false);
  const [isStressTestOpen, setIsStressTestOpen] = useState(false);
  const [isBulletinOpen, setIsBulletinOpen] = useState(false);
  const [isRatingInspectorOpen, setIsRatingInspectorOpen] = useState(false);
  const [isStaffReportInspectorOpen, setIsStaffReportInspectorOpen] = useState(false);
  const [pendingQuincenaTwo, setPendingQuincenaTwo] = useState<MidMonthMarketPulse | null>(null);
  const [selectedTacticalBullet, setSelectedTacticalBullet] = useState<TacticalBulletId>('none');
  const [activeNegotiationTable, setActiveNegotiationTable] =
    useState<ActiveNegotiationTable | null>(null);

  const [finalReport, setFinalReport] = useState<FinalReportData | null>(null);
  const [isLoadingReport, setIsLoadingReport] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);
  const [isGhostBarOpen, setIsGhostBarOpen] = useState(false);
  const [requestedChartTab, setRequestedChartTab] = useState<{
    tab: 'balance' | 'normativa' | 'national-accounts';
    nonce: number;
  } | null>(null);
  const reportRequestedForKey = useRef<string | null>(null);
  const lastArchivedSignature = useRef<string | null>(null);

  // Persist active mandate automatically to localStorage
  useEffect(() => {
    if (!session) return;
    saveMandateSession(session);
    setSavedSession(loadMandateSession());
  }, [session]);

  const currentSnapshot = session ? session.history[session.history.length - 1] : null;
  const currentAssessment = useMemo(
    () =>
      session && currentSnapshot
        ? evaluateMandateStatus(currentSnapshot, session.turnLogs, session.gameMode, session.scenarioId)
        : null,
    [session, currentSnapshot]
  );
  const isMandateEnded = Boolean(currentAssessment && currentAssessment.outcome !== 'ongoing');

  const durationMonths = useMemo(() => {
    if (!session || !currentSnapshot) return 1;
    const effectiveMaxMonths = session.scenarioConfig.mandateLengthMonths ?? TOTAL_MANDATE_MONTHS;
    if (session.turnLogs.length > 0) {
      return Math.min(effectiveMaxMonths, session.turnLogs.length);
    }
    const startMonth = session.scenarioConfig.initialState.month;
    return Math.max(1, Math.min(effectiveMaxMonths, currentSnapshot.month - startMonth + 1));
  }, [session, currentSnapshot]);

  const mandateTotalScore = useMemo(() => {
    if (!session || !currentSnapshot || !currentAssessment) return 0;
    return calculateMandateScore(
      session.scenarioConfig.initialState,
      currentSnapshot,
      durationMonths,
      currentAssessment
    );
  }, [session, currentSnapshot, currentAssessment, durationMonths]);

  const effectivePolicy = useMemo(() => {
    if (!session || !currentSnapshot) return null;
    return boardMode === 'executive'
      ? applyExecutiveTechnicalBoardPolicy(session.policy, currentSnapshot)
      : session.policy;
  }, [session, currentSnapshot, boardMode]);

  // Live Ghost Projection recalculated on every slider/policy change
  const liveBaseProjection = useMemo(() => {
    if (!session || !currentSnapshot || !effectivePolicy) return null;
    return calculateBaseTurn(currentSnapshot, effectivePolicy, session.currentShock, {
      trailingMonthlyInflations: session.trailingInflations,
      unsterilizedLagQueueTrn: session.unsterilizedLagQueueTrn,
      activeRofexContracts: session.activeRofexContracts,
      activeAgreement: session.activeAgreement,
      imfWaiversUsed: session.imfWaiversUsed,
      recentHistory: session.history,
      isPreview: true,
    });
  }, [session, currentSnapshot, effectivePolicy]);

  const previousSnapshot =
    session && session.history.length > 1 ? session.history[session.history.length - 2] : null;

  // Dynamic Official Statement requirement recalculated live as sliders move
  const communicationRequirement = useMemo(() => {
    if (!session || !currentSnapshot || !liveBaseProjection) return null;
    return evaluateCommunicationRequirement(
      currentSnapshot,
      previousSnapshot,
      session.policy,
      session.currentShock,
      liveBaseProjection.nextBaseSnapshot
    );
  }, [session, currentSnapshot, previousSnapshot, liveBaseProjection]);

  // Crisis Press Room journalist question when Official Statement is REQUIRED
  const pressQuestion = useMemo(() => {
    if (!session || !currentSnapshot || !liveBaseProjection || !communicationRequirement) return null;
    return buildPressRoomQuestion(
      currentSnapshot,
      previousSnapshot,
      liveBaseProjection.nextBaseSnapshot,
      session.currentShock,
      communicationRequirement
    );
  }, [session, currentSnapshot, previousSnapshot, liveBaseProjection, communicationRequirement]);

  // Live "Termómetro de la City" street-level micro indicators updated as sliders move
  const cityThermometer = useMemo(() => {
    if (!session || !currentSnapshot || !liveBaseProjection) return null;
    return calculateCityThermometer(
      currentSnapshot,
      session.policy,
      liveBaseProjection.nextBaseSnapshot
    );
  }, [session, currentSnapshot, liveBaseProjection]);

  // Counterfactual "Piloto Automático" parallel baseline simulation
  const autopilotComparison = useMemo(() => {
    if (!session) return null;
    return simulateBaselineAutopilot(
      session.scenarioId,
      session.history,
      session.turnShocks,
      session.scenarioConfig
    );
  }, [session]);

  const fetchFinalReport = async (active: ActiveSession, outcomeTitle: string, outcomeType: string) => {
    const scenario = active.scenarioConfig;
    const finalSnap = active.history[active.history.length - 1];
    const assessment = evaluateMandateStatus(finalSnap, active.turnLogs, active.gameMode, active.scenarioId);
    setIsLoadingReport(true);
    setReportError(null);
    try {
      const data = (await fetchJsonWithTimeout(
        '/api/final-report',
        {
          scenarioName: scenario.name,
          outcomeTitle,
          outcomeType,
          initialState: scenario.initialState,
          finalState: finalSnap,
          turnsPlayed: active.turnLogs.length,
          turnLogs: active.turnLogs,
        },
        API_TIMEOUT_MS
      )) as FinalReportData;
      setFinalReport(data);
    } catch (err: unknown) {
      const message =
        err instanceof Error && err.message
          ? err.message
          : 'No se pudo generar la crónica con Gemini en este momento.';
      setReportError(message);
      setFinalReport(generateLocalFinalReport(assessment, active.turnLogs));
    } finally {
      setIsLoadingReport(false);
    }
  };

  useEffect(() => {
    if (!session || !currentSnapshot || !currentAssessment || !isMandateEnded) return;
    const key = `${session.runId}-${currentSnapshot.month}-${currentAssessment.outcome}`;
    if (reportRequestedForKey.current === key) return;
    reportRequestedForKey.current = key;
    void fetchFinalReport(session, currentAssessment.title, currentAssessment.outcome);
  }, [session, currentSnapshot, currentAssessment, isMandateEnded]);

  // Archive finished mandate into local ranking (upserts by runId so Gemini archetype updates cleanly)
  useEffect(() => {
    if (!session || !currentSnapshot || !currentAssessment || currentAssessment.outcome === 'ongoing') {
      return;
    }
    const resolvedArchetype = finalReport?.archetype ?? currentAssessment.historicalStyle;
    const signature = `${session.runId}:${currentAssessment.outcome}:${resolvedArchetype}:${mandateTotalScore}`;
    if (lastArchivedSignature.current === signature) return;
    lastArchivedSignature.current = signature;

    const scenario = session.scenarioConfig;
    const record: MandateHistoryRecord = {
      id: session.runId,
      completedAtIso: new Date().toISOString(),
      scenarioId: session.scenarioId,
      scenarioName: scenario.name,
      competitiveSeed: session.competitiveSeed,
      durationMonths,
      outcome: currentAssessment.outcome,
      finalInflation: currentSnapshot.monthlyInflation,
      finalReservesUsdM: currentSnapshot.netReservesUsdM,
      finalActivityIndex: currentSnapshot.activityIndex,
      archetype: resolvedArchetype,
      totalScore: mandateTotalScore,
    };
    const updated = upsertMandateHistoryRecord(record);
    setMandateHistory(updated);
  }, [
    session,
    currentSnapshot,
    currentAssessment,
    durationMonths,
    mandateTotalScore,
    finalReport?.archetype,
  ]);

  const handleSelectScenario = (
    scenarioConfig: ScenarioConfig,
    mode: GameMode = 'standard',
    anchor: NominalAnchorRegime = 'inflation-targeting',
    archetype: PresidentArchetypeId = DEFAULT_PRESIDENT_ARCHETYPE,
    competitiveSeed: string | null = null,
    ministerId: RealMinisterId | null = null,
    playerRole: PlayerRole = 'bcra-president',
    aiBcraProfile: AiBcraProfileId = 'gradualista-coordinado',
    launchMeta?: { fiscalProgram?: FiscalProgramId; bcraIdentityName?: string | null }
  ) => {
    setErrorMessage(null);
    setIsSwapModalOpen(false);
    setIsSandboxReportOpen(false);
    setIsStressTestOpen(false);
    setIsBulletinOpen(false);
    setIsRatingInspectorOpen(false);
    setIsStaffReportInspectorOpen(false);
    setPendingQuincenaTwo(null);
    setSelectedTacticalBullet('none');
    setActiveNegotiationTable(null);
    setIsGhostBarOpen(false);
    setFinalReport(null);
    setReportError(null);
    reportRequestedForKey.current = null;
    setSession(
      createInitialSession(
        scenarioConfig,
        mode,
        anchor,
        archetype,
        competitiveSeed,
        ministerId,
        playerRole,
        aiBcraProfile,
        launchMeta
      )
    );
  };

  const handleContinueSaved = () => {
    if (!savedSession) return;
    setErrorMessage(null);
    setIsSwapModalOpen(false);
    setIsSandboxReportOpen(false);
    setIsStressTestOpen(false);
    setIsBulletinOpen(false);
    setIsRatingInspectorOpen(false);
    setIsStaffReportInspectorOpen(false);
    setPendingQuincenaTwo(null);
    setSelectedTacticalBullet('none');
    setActiveNegotiationTable(null);
    setFinalReport(null);
    setReportError(null);
    reportRequestedForKey.current = null;
    setSession(hydrateSessionFromSaved(savedSession));
  };

  const handleDiscardSaved = () => {
    clearMandateSession();
    setSavedSession(null);
  };

  const handleClearMandateHistory = () => {
    clearMandateHistory();
    setMandateHistory([]);
  };

  const handleRestartCurrentMandate = () => {
    if (!session) return;
    const latestSnap = session.history[session.history.length - 1];
    const currentAnchor = latestSnap?.nominalAnchor?.regime ?? 'inflation-targeting';
    clearMandateSession();
    setSavedSession(null);
    setErrorMessage(null);
    setIsSwapModalOpen(false);
    setIsSandboxReportOpen(false);
    setIsStressTestOpen(false);
    setIsBulletinOpen(false);
    setIsRatingInspectorOpen(false);
    setIsStaffReportInspectorOpen(false);
    setPendingQuincenaTwo(null);
    setSelectedTacticalBullet('none');
    setActiveNegotiationTable(null);
    setFinalReport(null);
    setReportError(null);
    reportRequestedForKey.current = null;
    setSession(
      createInitialSession(
        session.scenarioConfig,
        session.gameMode,
        currentAnchor,
        session.presidentArchetype,
        session.competitiveSeed,
        session.ministerId ?? null,
        session.playerRole,
        session.aiBcraProfile,
        {
          fiscalProgram: latestSnap?.fiscalProgram,
          bcraIdentityName: latestSnap?.bcraIdentityName ?? null,
        }
      )
    );
  };

  const handleResetToMenu = () => {
    setErrorMessage(null);
    setIsSwapModalOpen(false);
    setIsSandboxReportOpen(false);
    setIsStressTestOpen(false);
    setIsBulletinOpen(false);
    setIsRatingInspectorOpen(false);
    setIsStaffReportInspectorOpen(false);
    setPendingQuincenaTwo(null);
    setSelectedTacticalBullet('none');
    setActiveNegotiationTable(null);
    setFinalReport(null);
    setReportError(null);
    reportRequestedForKey.current = null;
    setSavedSession(loadMandateSession());
    setMandateHistory(loadMandateHistory());
    setSession(null);
  };

  if (
    !session ||
    !currentSnapshot ||
    !currentAssessment ||
    !liveBaseProjection ||
    !communicationRequirement ||
    !cityThermometer ||
    !autopilotComparison
  ) {
    return (
      <ScenarioSelector
        savedSession={savedSession}
        mandateHistory={mandateHistory}
        onContinueSaved={handleContinueSaved}
        onDiscardSaved={handleDiscardSaved}
        onClearMandateHistory={handleClearMandateHistory}
        onSelectScenario={handleSelectScenario}
      />
    );
  }

  const scenario = session.scenarioConfig;
  const current = currentSnapshot;
  const previous = previousSnapshot;

  const handlePolicyChange = (patch: Partial<PolicyDecision>) => {
    setSession((prev) => {
      if (!prev) return prev;
      const nextCepo = patch.cepoLayers ? { ...patch.cepoLayers } : prev.policy.cepoLayers;
      const nextPolicy: PolicyDecision = {
        ...prev.policy,
        ...patch,
        cepoLayers: nextCepo,
        exchangeRegime: patch.cepoLayers
          ? deriveExchangeRegimeFromCepo(nextCepo)
          : patch.exchangeRegime ?? prev.policy.exchangeRegime,
      };
      return {
        ...prev,
        policy: nextPolicy,
      };
    });
  };

  const handleMinisterPolicyChange = (patch: Partial<EconomyMinisterPolicy>) => {
    setSession((prev) => {
      if (!prev) return prev;
      const currentMinisterPolicy = normalizeEconomyMinisterPolicy(prev.policy.ministerPolicy);
      const nextMinisterPolicy = normalizeEconomyMinisterPolicy({
        ...currentMinisterPolicy,
        ...patch,
      });
      return {
        ...prev,
        policy: {
          ...prev.policy,
          ministerPolicy: nextMinisterPolicy,
        },
      };
    });
  };

  const handleHaciendaBcraNegotiation = (action: HaciendaBcraNegotiationAction) => {
    setSession((prev) => {
      if (!prev) return prev;
      const latest = prev.history[prev.history.length - 1];
      const { updatedSnapshot, notice } = executeHaciendaBcraNegotiation(latest, action);
      const clean = sanitizeSnapshot(updatedSnapshot);
      return {
        ...prev,
        history: [...prev.history.slice(0, -1), clean],
        advisorTip: notice,
      };
    });
  };

  const handleMinisterLegislativeVote = (
    proposalId: MinisterLegislativeProposalId,
    track?: LegislativeTrackMode
  ) => {
    setSession((prev) => {
      if (!prev) return prev;
      const latest = prev.history[prev.history.length - 1];
      const chosenTrack: LegislativeTrackMode =
        track ?? prev.policy.ministerPolicy?.legislativeTrack ?? 'ley';
      const { updatedSnapshot, executed, notice } = submitMinisterLawWithTrack(
        latest,
        proposalId,
        chosenTrack
      );
      const clean = sanitizeSnapshot(updatedSnapshot);
      const lawMilestone = executed
        ? createEventMilestone(
            `minister-law-${proposalId}-${chosenTrack}-m${clean.month}`,
            chosenTrack === 'dnu'
              ? `DNU Vigente: ${proposalId}`
              : `Proyecto de Ley al Congreso: ${proposalId}`,
            notice,
            'positive',
            clean
          )
        : null;
      return {
        ...prev,
        history: [...prev.history.slice(0, -1), clean],
        advisorTip: notice,
        milestones: lawMilestone ? [...prev.milestones, lawMilestone] : prev.milestones,
      };
    });
  };

  const handleMinisterSovereignBuyback = () => {
    setSession((prev) => {
      if (!prev) return prev;
      const latest = prev.history[prev.history.length - 1];
      const { updatedSnapshot, executed, notice } = executeMinisterSovereignBuyback(latest);
      const clean = sanitizeSnapshot(updatedSnapshot);
      const buybackMilestone = executed
        ? createEventMilestone(
            `minister-buyback-m${clean.month}-${Date.now()}`,
            'Recompra Soberana de Deuda',
            notice,
            'positive',
            clean
          )
        : null;
      return {
        ...prev,
        history: [...prev.history.slice(0, -1), clean],
        advisorTip: notice,
        milestones: buybackMilestone ? [...prev.milestones, buybackMilestone] : prev.milestones,
      };
    });
  };

  const applyEtapa10Outcome = (
    executor: (latest: MacroSnapshot) => {
      executed: boolean;
      notice: string;
      updatedSnapshot: MacroSnapshot;
    },
    milestonePrefix?: string,
    milestoneTitle?: string
  ) => {
    setSession((prev) => {
      if (!prev) return prev;
      const latest = prev.history[prev.history.length - 1];
      const { updatedSnapshot, executed, notice } = executor(latest);
      const clean = sanitizeSnapshot(updatedSnapshot);
      const milestone =
        executed && milestonePrefix && milestoneTitle
          ? createEventMilestone(
              `${milestonePrefix}-m${clean.month}-${Date.now()}`,
              milestoneTitle,
              notice,
              'positive',
              clean
            )
          : null;
      return {
        ...prev,
        history: [...prev.history.slice(0, -1), clean],
        advisorTip: notice,
        milestones: milestone ? [...prev.milestones, milestone] : prev.milestones,
      };
    });
  };

  const handleLaunchExportWindow = () =>
    applyEtapa10Outcome(
      launchExportIncentiveWindow,
      'export-window',
      'Ventana de Incentivo Exportador (60d)'
    );

  const handleLaunchTaxMoratoria = () =>
    applyEtapa10Outcome(launchTaxMoratoria, 'arca-moratoria', 'Moratoria Impositiva ARCA');

  const handleLaunchBlanqueo = () =>
    applyEtapa10Outcome(
      launchAssetRegularizationBlanqueo,
      'arca-blanqueo',
      'Régimen de Regularización de Activos (Blanqueo)'
    );

  const handleToggleCustomsAudit = () =>
    applyEtapa10Outcome(toggleCustomsAudit);

  const handleDualBondSwap = () =>
    applyEtapa10Outcome(executeDualBondVoluntarySwap, 'dual-swap', 'Canje Voluntario a Bonos Duales');

  const handleCurveExtensionSwap = () =>
    applyEtapa10Outcome(
      executeVoluntaryCurveExtensionSwap,
      'curve-extension-swap',
      'Canje Voluntario de Extensión de Curva 24M'
    );

  const handleSettleCammesaDebt = (method: 'cash' | 'bond') =>
    applyEtapa10Outcome(
      (latest) => settleCammesaFloatingDebt(latest, method),
      `cammesa-settle-${method}`,
      method === 'cash'
        ? 'Regularización CAMMESA en Efectivo'
        : 'Canje de Deuda Flotante CAMMESA con Bonos'
    );

  const handleIssueNyLawBond = () =>
    applyEtapa10Outcome(
      issueNyLawInternationalBond,
      'ny-law-bond',
      'Retorno a Mercados Internacionales (Ley NY)'
    );

  const handleTreasuryFxPurchaseSource = (source: TreasuryFxPurchaseSource) =>
    applyEtapa10Outcome(
      (latest) => executeTreasuryFxPurchaseWithSurplus(latest, source),
      `treasury-fx-${source}`,
      source === 'bcra'
        ? 'Compra de Divisas al BCRA con Superávit'
        : 'Compra de Divisas del Tesoro en el Mercado'
    );

  const handleApproveRigiProject = (projectId: RigiProjectId) =>
    applyEtapa10Outcome(
      (latest) => {
        const res = approveRigiSectorProject(latest, projectId);
        if (!res.executed) return res;
        return {
          ...res,
          updatedSnapshot: enqueueStructuralDelayedEffects(res.updatedSnapshot, {
            idPrefix: `rigi-${projectId}`,
            label: `Proyecto RIGI (${projectId})`,
            investmentBonusPts: 0.65,
            potentialGdpBonusPts: 0.48,
            activityBonusPts: 0.4,
            reservesBonusUsdM: 180,
          }),
        };
      },
      `rigi-${projectId}`,
      `Aprobación Proyecto RIGI (${projectId})`
    );

  const handleEnactDeregulation = (
    packageId: DeregulationPackageId,
    track: LegislativeTrackMode
  ) =>
    applyEtapa10Outcome(
      (latest) => {
        const res = enactDeregulationPackage(latest, packageId, track);
        if (!res.executed) return res;
        return {
          ...res,
          updatedSnapshot: enqueueStructuralDelayedEffects(res.updatedSnapshot, {
            idPrefix: `dereg-${packageId}`,
            label: `Desregulación (${packageId})`,
            investmentBonusPts: 0.45,
            potentialGdpBonusPts: 0.38,
            activityBonusPts: 0.35,
            reservesBonusUsdM: 90,
          }),
        };
      },
      `dereg-${packageId}`,
      `Desregulación Microeconómica (${packageId})`
    );

  const handleSignRegionalPact = (blocId: RegionalBlocId) =>
    applyEtapa10Outcome(
      (latest) => signRegionalFiscalPact(latest, blocId),
      `regional-pact-${blocId}`,
      `Pacto Fiscal Regional (${blocId})`
    );

  const handleToggleBudgetReconduction = () =>
    applyEtapa10Outcome(toggleBudgetReconduction);

  const handleProposeJointBcraPact = () =>
    applyEtapa10Outcome(
      proposeQuarterlyJointBcraPact,
      'joint-bcra-pact',
      'Acuerdo Trimestral Inflación–Superávit con BCRA'
    );

  // Jurisdictional Actions: BCRA SEFyC & Dictámenes de Sostenibilidad
  const handleRunSefycInspection = () =>
    applyEtapa10Outcome(
      runSefycLiquidityInspection,
      'sefyc-inspection',
      'Inspección de Liquidez SEFyC'
    );

  const handleAuthorizeFinancialEntity = () =>
    applyEtapa10Outcome(
      authorizeNewFinancialEntity,
      'sefyc-license',
      'Nueva Licencia Financiera SEFyC'
    );

  const handleIssueSustainabilityOpinion = (
    stance: 'warn-fiscal-inconsistency' | 'validate-fiscal-anchor'
  ) =>
    applyEtapa10Outcome(
      (latest) => issueBcraSustainabilityOpinion(latest, stance),
      `bcra-opinion-${stance}`,
      stance === 'warn-fiscal-inconsistency'
        ? 'Dictamen BCRA: Advertencia Fiscal'
        : 'Dictamen BCRA: Aval al Ancla Fiscal'
    );

  // Jurisdictional Actions: Minister Secretaría de Energía & Comercio Exterior Real
  const handleLaunchEnergyPlan = () =>
    applyEtapa10Outcome(
      (latest) => {
        const res = launchEnergyInfrastructurePlan(latest);
        if (!res.executed) return res;
        return {
          ...res,
          updatedSnapshot: enqueueStructuralDelayedEffects(res.updatedSnapshot, {
            idPrefix: 'plan-gas-energy',
            label: 'Plan Gas / Gasoductos',
            investmentBonusPts: 0.55,
            potentialGdpBonusPts: 0.42,
            activityBonusPts: 0.35,
            reservesBonusUsdM: 160,
          }),
        };
      },
      'plan-gas-energy',
      'Plan Gas / Ampliación de Gasoductos'
    );

  const handleToggleAntidumping = () =>
    applyEtapa10Outcome(toggleAntidumpingMeasures);

  const handleToggleImportQuotas = () =>
    applyEtapa10Outcome(toggleSectoralImportQuotas);

  const handleSignTradeAgreement = (agreementId: BilateralTradeAgreementId) =>
    applyEtapa10Outcome(
      (latest) => signBilateralTradeAgreement(latest, agreementId),
      `trade-agreement-${agreementId}`,
      `Acuerdo Comercial Bilateral (${agreementId})`
    );

  const handleToggleCepoLayer = (layerKey: keyof PolicyDecision['cepoLayers']) => {
    setSession((prev) => {
      if (!prev) return prev;
      const nextCepo = {
        ...prev.policy.cepoLayers,
        [layerKey]: !prev.policy.cepoLayers[layerKey],
      };
      return {
        ...prev,
        policy: {
          ...prev.policy,
          cepoLayers: nextCepo,
          exchangeRegime: deriveExchangeRegimeFromCepo(nextCepo),
        },
      };
    });
  };

  const hasModifiedControls = areControlsModified(session.policy, session.turnStartPolicy);

  const handleResetTurnControls = () => {
    setSession((prev) => {
      if (!prev) return prev;
      const restored = clonePolicyBaseline(prev.turnStartPolicy);
      return {
        ...prev,
        policy: {
          ...restored,
          cepoLayers: { ...restored.cepoLayers },
          statement: prev.policy.statement,
        },
      };
    });
  };

  const handleSwitchNominalAnchor = (nextRegime: NominalAnchorRegime) => {
    setSession((prev) => {
      if (!prev) return prev;
      const latest = prev.history[prev.history.length - 1];
      const { updatedSnapshot, notice, milestone } = applyNominalAnchorSwitch(latest, nextRegime);
      return {
        ...prev,
        history: [...prev.history.slice(0, -1), updatedSnapshot],
        lastAnchorNotice: notice,
        milestones: [...prev.milestones, milestone],
      };
    });
  };

  const handleUpdateFxBandConfig = (patch: {
    bandWidthPct?: FxBandWidthPct;
    bandCrawlingPct?: number;
    bandFloorCrawlingPct?: number;
    bandCeilingCrawlingPct?: number;
    bandDefenseMode?: FxBandDefenseMode;
    bandDefenseCapUsdM?: number;
  }) => {
    setSession((prev) => {
      if (!prev) return prev;
      const latest = prev.history[prev.history.length - 1];
      const updatedSnapshot = updateFxBandConfig(latest, patch);
      return {
        ...prev,
        history: [...prev.history.slice(0, -1), updatedSnapshot],
      };
    });
  };

  const handleExitCurrencyBoard = (mode: CurrencyBoardExitMode) => {
    setSession((prev) => {
      if (!prev) return prev;
      const latest = prev.history[prev.history.length - 1];
      if (!latest.currencyBoardActive) return prev;
      const { updatedSnapshot, notice, milestone } = exitCurrencyBoard(latest, mode);
      return {
        ...prev,
        history: [...prev.history.slice(0, -1), updatedSnapshot],
        lastScenarioNotice: notice,
        advisorTip: notice,
        milestones: [...prev.milestones, milestone],
        policy: {
          ...prev.policy,
          crawlingPegRatePct: mode === 'fx-bands' ? 2.5 : 2.0,
        },
      };
    });
  };

  const handleExecuteVoluntarySwap = (indexation: DebtSwapIndexation) => {
    setSession((prev) => {
      if (!prev) return prev;
      const latest = prev.history[prev.history.length - 1];
      const { updatedSnapshot, executed, notice, milestone } = executeVoluntaryDebtSwap(
        latest,
        indexation
      );
      return {
        ...prev,
        history: executed ? [...prev.history.slice(0, -1), updatedSnapshot] : prev.history,
        milestones: executed && milestone ? [...prev.milestones, milestone] : prev.milestones,
        lastDebtSwapNotice: notice,
      };
    });
  };

  const handleExecuteLelinkAuction = (amountTrn: number) => {
    setSession((prev) => {
      if (!prev) return prev;
      const latest = prev.history[prev.history.length - 1];
      const { updatedSnapshot, executed, notice } = executeLelinkAuction(latest, amountTrn);
      return {
        ...prev,
        history: executed ? [...prev.history.slice(0, -1), updatedSnapshot] : prev.history,
        lastLelinkNotice: notice,
      };
    });
  };

  const handleExecuteOma = (direction: 'buy-bonds' | 'sell-bonds', amountTrn: number) => {
    setSession((prev) => {
      if (!prev) return prev;
      const latest = prev.history[prev.history.length - 1];
      const { updatedSnapshot, executed, notice } = executeOpenMarketOperation(
        latest,
        direction,
        amountTrn
      );
      return {
        ...prev,
        history: executed ? [...prev.history.slice(0, -1), updatedSnapshot] : prev.history,
        lastOmaNotice: notice,
      };
    });
  };

  const handleExecuteBopreal = (notionalUsdM: number, tenorMonths: 24 | 36 = 24) => {
    setSession((prev) => {
      if (!prev) return prev;
      const latest = prev.history[prev.history.length - 1];
      const { updatedSnapshot, executed, notice } = executeBoprealAuction(latest, notionalUsdM, tenorMonths);
      return {
        ...prev,
        history: executed ? [...prev.history.slice(0, -1), updatedSnapshot] : prev.history,
        lastBoprealNotice: notice,
      };
    });
  };

  const handleToggleSwapTranche = (trancheId: SwapTrancheId, action: 'activate' | 'repay') => {
    setSession((prev) => {
      if (!prev) return prev;
      const latest = prev.history[prev.history.length - 1];
      const { updatedSnapshot, executed, notice } = toggleSwapTranche(latest, trancheId, action);
      return {
        ...prev,
        history: executed ? [...prev.history.slice(0, -1), updatedSnapshot] : prev.history,
        lastSwapTrancheNotice: notice,
      };
    });
  };

  const handleResolveCityLeak = (choice: CityLeakChoice) => {
    setSession((prev) => {
      if (!prev) return prev;
      const latest = prev.history[prev.history.length - 1];
      const { updatedSnapshot } = resolveCityLeakChoice(latest, prev.policy, choice);
      return {
        ...prev,
        history: [...prev.history.slice(0, -1), updatedSnapshot],
      };
    });
  };

  const handleResolveLegislativeBill = (choice: LegislativeDefenseChoice) => {
    setSession((prev) => {
      if (!prev) return prev;
      const latest = prev.history[prev.history.length - 1];
      const { updatedSnapshot, milestone } = resolveLegislativeAgendaEvent(latest, choice);
      return {
        ...prev,
        history: [...prev.history.slice(0, -1), updatedSnapshot],
        milestones: milestone ? [...prev.milestones, milestone] : prev.milestones,
      };
    });
  };

  const handleSignLiquidityAgreement = (type: LiquidityAgreementType) => {
    setSession((prev) => {
      if (!prev || prev.activeAgreement) return prev;
      const latest = prev.history[prev.history.length - 1];
      const agreement = createLiquidityAgreement(
        type,
        latest.month,
        latest.netReservesUsdM,
        prev.imfWaiversUsed,
        prev.presidentArchetype
      );
      const updatedLatest = sanitizeSnapshot({
        ...latest,
        netReservesUsdM: latest.netReservesUsdM + agreement.disbursementUsdM,
      });
      const updatedHistory = [...prev.history.slice(0, -1), updatedLatest];
      const agreementMilestone = createEventMilestone(
        `agreement-${type}-m${latest.month}-${Date.now()}`,
        type === 'imf-facility' ? 'Acuerdo firmado con el FMI' : 'Firma de Línea Repo Bancaria',
        `Desembolso inicial de +USD ${agreement.disbursementUsdM.toLocaleString('es-AR')}M acreditado en reservas.`,
        'positive',
        updatedLatest
      );
      return {
        ...prev,
        history: updatedHistory,
        activeAgreement: agreement,
        milestones: [...prev.milestones, agreementMilestone],
        latestImfNotice:
          type === 'imf-facility'
            ? `Programa FMI firmado: +USD ${agreement.disbursementUsdM.toLocaleString('es-AR')}M acreditados. Primera auditoría trimestral en Mes ${agreement.targetMonth}.`
            : null,
        advisorTip:
          type === 'imf-facility'
            ? `Programa FMI vigente: +USD ${agreement.disbursementUsdM.toLocaleString('es-AR')}M acreditados. Cumplir la auditoría del Mes ${agreement.targetMonth} (+USD 800M netos y cero emisión) liberará +USD 1.500M y +5 pts de credibilidad.`
            : `Acuerdo firmado (${agreement.name}): +USD ${agreement.disbursementUsdM.toLocaleString('es-AR')}M acreditados. Vigile el cumplimiento de la meta trimestral para evitar una sanción de -20 pts de credibilidad.`,
      };
    });
    setIsSwapModalOpen(false);
  };

  const handleImfAuditDecision = (
    choice: ImfAuditChoice,
    correctiveMeasure?: ImfCorrectiveMeasure
  ) => {
    setSession((prev) => {
      if (!prev || !prev.pendingImfAudit || !prev.activeAgreement) return prev;
      const latest = prev.history[prev.history.length - 1];
      const result = applyImfAuditDecision(
        latest,
        prev.activeAgreement,
        prev.pendingImfAudit,
        choice,
        correctiveMeasure
      );
      const updatedHistory = [...prev.history.slice(0, -1), result.updatedSnapshot];
      const imfMilestone = createEventMilestone(
        `imf-${result.waiverGranted ? 'waiver' : 'suspend'}-m${latest.month}-${Date.now()}`,
        result.waiverGranted ? 'Pedido de Waiver al FMI' : 'Suspensión del Acuerdo con el FMI',
        result.summaryText,
        result.waiverGranted ? 'political' : 'critical',
        result.updatedSnapshot
      );
      return {
        ...prev,
        history: updatedHistory,
        activeAgreement: result.nextAgreement,
        pendingImfAudit: null,
        imfWaiversUsed: result.waiverGranted ? prev.imfWaiversUsed + 1 : prev.imfWaiversUsed,
        latestImfNotice: result.summaryText,
        milestones: [...prev.milestones, imfMilestone],
        sectorMessages: {
          ...prev.sectorMessages,
          ...result.sectorUpdate,
        },
      };
    });
  };

  const handleInjectSandboxShock = (shockId: SandboxShockId) => {
    setSession((prev) => {
      if (!prev || prev.gameMode !== 'sandbox') return prev;
      const latest = prev.history[prev.history.length - 1];
      const injected = applySandboxManualShock(latest, shockId, prev.unsterilizedLagQueueTrn);
      const updatedHistory = [...prev.history.slice(0, -1), injected.updatedSnapshot];
      return {
        ...prev,
        history: updatedHistory,
        currentShock: injected.injectedShock,
        unsterilizedLagQueueTrn: injected.updatedLagQueueTrn,
        lastSandboxNotice: injected.notice,
        milestones: [...prev.milestones, injected.milestone],
      };
    });
  };

  const handleTreasuryAuctionDecision = (choice: TreasuryAuctionChoice) => {
    setSession((prev) => {
      if (!prev || !prev.pendingAuction) return prev;
      const latest = prev.history[prev.history.length - 1];
      const result = applyTreasuryAuctionDecision(latest, prev.pendingAuction, choice);
      const updatedHistory = [...prev.history.slice(0, -1), result.updatedSnapshot];
      return {
        ...prev,
        history: updatedHistory,
        pendingAuction: null,
        resolvedAuctionMonths: [...prev.resolvedAuctionMonths, prev.pendingAuction.month],
        latestAuctionNotice: result.summaryText,
        sectorMessages: {
          ...prev.sectorMessages,
          ...result.sectorUpdate,
        },
      };
    });
  };

  const handleNegotiateFiscalPact = (pactType: FiscalPactType) => {
    setSession((prev) => {
      if (!prev) return prev;
      const latest = prev.history[prev.history.length - 1];
      const { updatedSnapshot, executed, notice, milestone } = negotiateFiscalMonetaryPact(
        latest,
        pactType
      );
      return {
        ...prev,
        history: [...prev.history.slice(0, -1), updatedSnapshot],
        lastFiscalNotice: notice,
        advisorTip: executed ? notice : prev.advisorTip,
        milestones: milestone ? [...prev.milestones, milestone] : prev.milestones,
      };
    });
  };

  const handleProfitDistributionChoice = (choice: ProfitDistributionChoice) => {
    setSession((prev) => {
      if (!prev || !prev.pendingProfitDistribution) return prev;
      const latest = prev.history[prev.history.length - 1];
      const event = prev.pendingProfitDistribution;
      const { updatedSnapshot, notice, milestone } = applyProfitDistributionChoice(
        latest,
        event,
        choice
      );
      return {
        ...prev,
        history: [...prev.history.slice(0, -1), updatedSnapshot],
        pendingProfitDistribution: null,
        resolvedProfitDistributionMonths: [...prev.resolvedProfitDistributionMonths, event.month],
        lastFiscalNotice: notice,
        advisorTip: notice,
        milestones: [...prev.milestones, milestone],
      };
    });
  };

  const handleToggleChinaSwapFreeUse = (action: 'activate' | 'renew' | 'expand' | 'repay') => {
    setSession((prev) => {
      if (!prev) return prev;
      const latest = prev.history[prev.history.length - 1];
      const { updatedSnapshot, updatedAgreement, executed, notice } = toggleChinaSwapFreeUse(
        latest,
        action,
        prev.activeAgreement
      );
      return {
        ...prev,
        history: [...prev.history.slice(0, -1), updatedSnapshot],
        activeAgreement: updatedAgreement,
        lastDiplomacyNotice: notice,
        advisorTip: executed ? notice : prev.advisorTip,
      };
    });
  };

  const handleToggleSmlBrazil = () => {
    setSession((prev) => {
      if (!prev) return prev;
      const latest = prev.history[prev.history.length - 1];
      const { updatedSnapshot, executed, notice } = toggleBilateralSmlBrazil(
        latest,
        prev.policy.cepoLayers
      );
      return {
        ...prev,
        history: [...prev.history.slice(0, -1), updatedSnapshot],
        lastDiplomacyNotice: notice,
        advisorTip: executed ? notice : prev.advisorTip,
      };
    });
  };

  const handleExecuteInvestorRoadshow = (speechTone: RoadshowSpeechTone = 'pragmatic-anchor') => {
    setSession((prev) => {
      if (!prev) return prev;
      const latest = prev.history[prev.history.length - 1];
      const { updatedSnapshot, executed, notice, milestone } = executeInvestorRoadshow(
        latest,
        prev.policy,
        speechTone
      );
      return {
        ...prev,
        history: [...prev.history.slice(0, -1), updatedSnapshot],
        lastDiplomacyNotice: notice,
        advisorTip: executed ? notice : prev.advisorTip,
        milestones: milestone ? [...prev.milestones, milestone] : prev.milestones,
      };
    });
  };

  const handleDisburseMultilateral = (institutionId: MultilateralInstitutionId) => {
    setSession((prev) => {
      if (!prev) return prev;
      const latest = prev.history[prev.history.length - 1];
      const { updatedSnapshot, executed, notice, milestone } = disburseMultilateralLoan(
        latest,
        prev.policy.cepoLayers,
        institutionId
      );
      return {
        ...prev,
        history: [...prev.history.slice(0, -1), updatedSnapshot],
        lastDiplomacyNotice: notice,
        advisorTip: executed ? notice : prev.advisorTip,
        milestones: milestone ? [...prev.milestones, milestone] : prev.milestones,
      };
    });
  };

  const handleRequestProactiveImfAdvance = () => {
    setSession((prev) => {
      if (!prev) return prev;
      const latest = prev.history[prev.history.length - 1];
      const { updatedSnapshot, updatedAgreement, executed, notice, milestone } =
        requestProactiveImfAdvance(latest, prev.activeAgreement);
      return {
        ...prev,
        history: [...prev.history.slice(0, -1), updatedSnapshot],
        activeAgreement: updatedAgreement,
        lastDiplomacyNotice: notice,
        latestImfNotice: executed ? notice : prev.latestImfNotice,
        advisorTip: executed ? notice : prev.advisorTip,
        milestones: milestone ? [...prev.milestones, milestone] : prev.milestones,
      };
    });
  };

  const handleExecuteSovereignBuyback = (amountUsdM: number, source: SovereignBuybackSource) => {
    setSession((prev) => {
      if (!prev) return prev;
      const latest = prev.history[prev.history.length - 1];
      const { updatedSnapshot, executed, notice, milestone } = executeSovereignBondBuyback(
        latest,
        amountUsdM,
        source
      );
      return {
        ...prev,
        history: executed ? [...prev.history.slice(0, -1), updatedSnapshot] : prev.history,
        lastBuybackNotice: notice,
        advisorTip: executed ? notice : prev.advisorTip,
        milestones: executed && milestone ? [...prev.milestones, milestone] : prev.milestones,
      };
    });
  };

  const handleExecuteGoldOperation = (action: GoldOperationAction) => {
    setSession((prev) => {
      if (!prev) return prev;
      const latest = prev.history[prev.history.length - 1];
      const { updatedSnapshot, executed, notice, milestone } = executeGoldOperation(latest, action);
      return {
        ...prev,
        history: executed ? [...prev.history.slice(0, -1), updatedSnapshot] : prev.history,
        lastGoldNotice: notice,
        advisorTip: executed ? notice : prev.advisorTip,
        milestones: executed && milestone ? [...prev.milestones, milestone] : prev.milestones,
      };
    });
  };

  const handleResolveBankingStress = (choice: BankingStressChoice) => {
    setSession((prev) => {
      if (!prev) return prev;
      const latest = prev.history[prev.history.length - 1];
      if (!latest.pendingBankingStress) return prev;
      const { updatedSnapshot, notice, milestone } = resolveBankingStressEvent(latest, choice);
      return {
        ...prev,
        history: [...prev.history.slice(0, -1), updatedSnapshot],
        advisorTip: notice,
        milestones: milestone ? [...prev.milestones, milestone] : prev.milestones,
      };
    });
  };

  // --- Final Expansion Handlers: Sectoral Conflicts, Mesa Chica & Casa Rosada Pressure ---
  const handleResolveSectoralConflict = (choice: SectoralConflictChoice) => {
    setSession((prev) => {
      if (!prev) return prev;
      const latest = prev.history[prev.history.length - 1];
      const { updatedSnapshot, notice } = resolveSectoralConflictChoice(latest, choice);
      return {
        ...prev,
        history: [...prev.history.slice(0, -1), sanitizeSnapshot(updatedSnapshot)],
        advisorTip: notice,
      };
    });
  };

  const handleResolvePutsExecution = (choice: PutsExecutionChoice) => {
    setSession((prev) => {
      if (!prev) return prev;
      const latest = prev.history[prev.history.length - 1];
      const { updatedSnapshot, notice } = resolvePutsExecutionChoice(latest, choice);
      return {
        ...prev,
        history: [...prev.history.slice(0, -1), sanitizeSnapshot(updatedSnapshot)],
        advisorTip: notice,
      };
    });
  };

  const handleDissolveTrustFund = (fundId: import('./simulation/types').TrustFundId) => {
    setSession((prev) => {
      if (!prev) return prev;
      const latest = prev.history[prev.history.length - 1];
      const { updatedSnapshot, notice } = dissolveFiduciaryTrustFund(latest, fundId);
      return {
        ...prev,
        history: [...prev.history.slice(0, -1), sanitizeSnapshot(updatedSnapshot)],
        advisorTip: notice,
      };
    });
  };

  const handleSanitizeEnterprise = (enterpriseId: import('./simulation/types').StateEnterpriseId) => {
    setSession((prev) => {
      if (!prev) return prev;
      const latest = prev.history[prev.history.length - 1];
      const { updatedSnapshot, notice } = sanitizeStateEnterprise(latest, enterpriseId);
      return {
        ...prev,
        history: [...prev.history.slice(0, -1), sanitizeSnapshot(updatedSnapshot)],
        advisorTip: notice,
      };
    });
  };

  const handlePrivatizeEnterprise = (enterpriseId: import('./simulation/types').StateEnterpriseId) => {
    setSession((prev) => {
      if (!prev) return prev;
      const latest = prev.history[prev.history.length - 1];
      const { updatedSnapshot, notice } = privatizeStateEnterprise(latest, enterpriseId);
      return {
        ...prev,
        history: [...prev.history.slice(0, -1), sanitizeSnapshot(updatedSnapshot)],
        advisorTip: notice,
      };
    });
  };

  const handleResolveProvincialBailout = (choice: import('./simulation/types').ProvincialBailoutChoice) => {
    setSession((prev) => {
      if (!prev) return prev;
      const latest = prev.history[prev.history.length - 1];
      const { updatedSnapshot, notice } = resolveProvincialDebtDilemma(latest, choice);
      return {
        ...prev,
        history: [...prev.history.slice(0, -1), sanitizeSnapshot(updatedSnapshot)],
        advisorTip: notice,
      };
    });
  };

  const handleLaunchEnergyPipeline = (
    scheme: Exclude<import('./simulation/types').EnergyPipelineScheme, 'none'>
  ) => {
    setSession((prev) => {
      if (!prev) return prev;
      const latest = prev.history[prev.history.length - 1];
      const { updatedSnapshot, executed, notice } = launchEnergyPipelineScheme(latest, scheme);
      const withLags = executed
        ? enqueueStructuralDelayedEffects(updatedSnapshot, {
            idPrefix: `pipeline-${scheme}`,
            label: `Ductos Vaca Muerta (${scheme})`,
            investmentBonusPts: 0.6,
            potentialGdpBonusPts: 0.45,
            activityBonusPts: 0.38,
            reservesBonusUsdM: 210,
          })
        : updatedSnapshot;
      return {
        ...prev,
        history: [...prev.history.slice(0, -1), sanitizeSnapshot(withLags)],
        advisorTip: notice,
      };
    });
  };

  const handleEnactObrasSocialesDeregulation = () => {
    setSession((prev) => {
      if (!prev) return prev;
      const latest = prev.history[prev.history.length - 1];
      const { updatedSnapshot, notice } = enactObrasSocialesDeregulation(latest);
      return {
        ...prev,
        history: [...prev.history.slice(0, -1), sanitizeSnapshot(updatedSnapshot)],
        advisorTip: notice,
      };
    });
  };

  const handleNegotiateCiadiSettlement = () => {
    setSession((prev) => {
      if (!prev) return prev;
      const latest = prev.history[prev.history.length - 1];
      const { updatedSnapshot, notice } = negotiateCiadiSettlementTranche(latest);
      return {
        ...prev,
        history: [...prev.history.slice(0, -1), sanitizeSnapshot(updatedSnapshot)],
        advisorTip: notice,
      };
    });
  };

  const handleInterveneIndec = () => {
    setSession((prev) => {
      if (!prev) return prev;
      const latest = prev.history[prev.history.length - 1];
      const { updatedSnapshot, executed, notice } = interveneIndecMethodology(latest);
      const clean = sanitizeSnapshot(updatedSnapshot);
      const nextMilestones = executed
        ? [
            ...prev.milestones,
            createEventMilestone(
              `indec-intervention-m${latest.month}`,
              'Intervención Metodológica INDEC',
              notice,
              'political',
              clean
            ),
          ]
        : prev.milestones;
      return {
        ...prev,
        history: [...prev.history.slice(0, -1), clean],
        milestones: nextMilestones,
        advisorTip: notice,
      };
    });
  };

  const handleResolveCashCrisis = (choice: import('./simulation/types').CashCrisisChoice) => {
    setSession((prev) => {
      if (!prev) return prev;
      const latest = prev.history[prev.history.length - 1];
      const { updatedSnapshot, executed, notice } = resolveCashCrisisChoice(latest, choice);
      const clean = sanitizeSnapshot(updatedSnapshot);
      const nextMilestones = executed
        ? [
            ...prev.milestones,
            createEventMilestone(
              `cut-crisis-m${latest.month}-${choice}`,
              choice === 'freeze-provinces'
                ? 'Crisis CUT: Giros Provinciales Pisados'
                : choice === 'floating-debt-cammesa'
                  ? 'Crisis CUT: Deuda Flotante CAMMESA'
                  : 'Crisis CUT: Reperfilamiento (SD)',
              notice,
              'critical',
              clean
            ),
          ]
        : prev.milestones;
      return {
        ...prev,
        history: [...prev.history.slice(0, -1), clean],
        milestones: nextMilestones,
        advisorTip: notice,
      };
    });
  };

  const handleResolveCabinetSummit = (choice: 'concede' | 'refuse') => {
    setSession((prev) => {
      if (!prev) return prev;
      const latest = prev.history[prev.history.length - 1];
      const { updatedSnapshot, notice } = resolveCabinetSummitChoice(latest, choice);
      return {
        ...prev,
        history: [...prev.history.slice(0, -1), sanitizeSnapshot(updatedSnapshot)],
        advisorTip: notice,
      };
    });
  };

  const handleResolvePresidentialPressure = (choice: 'accept' | 'refuse') => {
    setSession((prev) => {
      if (!prev) return prev;
      const latest = prev.history[prev.history.length - 1];
      const { updatedSnapshot, notice } = resolvePresidentialPressureChoice(latest, choice);
      return {
        ...prev,
        history: [...prev.history.slice(0, -1), sanitizeSnapshot(updatedSnapshot)],
        advisorTip: notice,
      };
    });
  };

  // --- Etapa 6 & 7 Handlers ---
  const handleUpdateMicrostructure = (patch: Partial<MicrostructureState>) => {
    setSession((prev) => {
      if (!prev) return prev;
      const latest = prev.history[prev.history.length - 1];
      const nextMicro = normalizeMicrostructure({
        ...latest.microstructure,
        ...patch,
      });
      const updated = sanitizeSnapshot({ ...latest, microstructure: nextMicro });
      return {
        ...prev,
        history: [...prev.history.slice(0, -1), updated],
      };
    });
  };

  const handleToggleArcaAudit = () => {
    setSession((prev) => {
      if (!prev) return prev;
      const latest = prev.history[prev.history.length - 1];
      const currentArca = normalizeArcaFxAudit(latest.arcaFxAudit, latest.fxGap);
      if (!currentArca.eligible) return prev;
      const nextActive = !currentArca.active;
      const notice = nextActive
        ? 'Operativo BCRA / Aduana / ARCA activado: fiscalizará subfacturación y sobrefacturación al cierre del mes.'
        : 'Operativo cambiario BCRA / Aduana / ARCA desactivado.';
      const updated = sanitizeSnapshot({
        ...latest,
        arcaFxAudit: {
          ...currentArca,
          active: nextActive,
          lastNotice: notice,
        },
      });
      return {
        ...prev,
        history: [...prev.history.slice(0, -1), updated],
        advisorTip: notice,
      };
    });
  };

  const handleResolveProvincialScrip = (
    choice: Exclude<ProvincialQuasiCurrencyChoice, 'pending'>
  ) => {
    setSession((prev) => {
      if (!prev) return prev;
      const latest = prev.history[prev.history.length - 1];
      const { updatedSnapshot, notice, milestone } = resolveProvincialQuasiCurrencyChoice(
        latest,
        choice
      );
      const clean = sanitizeSnapshot(updatedSnapshot);
      return {
        ...prev,
        history: [...prev.history.slice(0, -1), clean],
        advisorTip: notice,
        milestones: [...prev.milestones, milestone],
      };
    });
  };

  const handleUpdateNormativaComA = (nextComA: NormativaComAState) => {
    setSession((prev) => {
      if (!prev) return prev;
      const latest = prev.history[prev.history.length - 1];
      const updated = sanitizeSnapshot({ ...latest, normativaComA: nextComA });
      return {
        ...prev,
        history: [...prev.history.slice(0, -1), updated],
      };
    });
  };

  const handleProposeBill = (billId: BcraBillId) => {
    setSession((prev) => {
      if (!prev) return prev;
      const latest = prev.history[prev.history.length - 1];
      const { updatedSnapshot, notice, milestone } = proposeBcraBill(latest, billId);
      const clean = sanitizeSnapshot(updatedSnapshot);
      return {
        ...prev,
        history: [...prev.history.slice(0, -1), clean],
        advisorTip: notice,
        milestones: [...prev.milestones, milestone],
      };
    });
  };

  const handleIssueBudgetOpinion = (choice: BudgetOpinionChoice) => {
    setSession((prev) => {
      if (!prev) return prev;
      const latest = prev.history[prev.history.length - 1];
      const { updatedSnapshot, notice, milestone } = issueBudgetTechnicalOpinion(latest, choice);
      const clean = sanitizeSnapshot(updatedSnapshot);
      return {
        ...prev,
        history: [...prev.history.slice(0, -1), clean],
        advisorTip: notice,
        milestones: [...prev.milestones, milestone],
      };
    });
  };

  const handleToggleStateEntity = (entityId: StateEntityAgreementId) => {
    setSession((prev) => {
      if (!prev) return prev;
      const latest = prev.history[prev.history.length - 1];
      const { updatedSnapshot, notice } = toggleStateEntityAgreement(latest, entityId);
      const clean = sanitizeSnapshot(updatedSnapshot);
      return {
        ...prev,
        history: [...prev.history.slice(0, -1), clean],
        advisorTip: notice,
      };
    });
  };

  const handleEnactIrreversibleRegime = (regime: Exclude<IrreversibleRegimeType, 'none'>) => {
    setSession((prev) => {
      if (!prev) return prev;
      const latest = prev.history[prev.history.length - 1];
      const { updatedSnapshot, success, notice, milestone } = executeIrreversibleRegimeSwitch(
        latest,
        regime
      );
      const clean = sanitizeSnapshot(updatedSnapshot);
      return {
        ...prev,
        history: [...prev.history.slice(0, -1), clean],
        policy:
          success && (regime === 'strict-currency-board' || regime === 'full-dollarization')
            ? { ...prev.policy, treasuryAssistance: false, crawlingPegRatePct: 0 }
            : prev.policy,
        advisorTip: notice,
        milestones: success && milestone ? [...prev.milestones, milestone] : prev.milestones,
      };
    });
  };

  const handleAdvanceCrisisRoom = (choiceId: CrisisRoomChoiceId) => {
    setSession((prev) => {
      if (!prev) return prev;
      const latest = prev.history[prev.history.length - 1];
      if (!latest.pendingCrisisRoom) return prev;
      const { updatedSnapshot, resolved, notice, milestone } = advanceCrisisRoomPhase(
        latest,
        choiceId
      );
      const clean = sanitizeSnapshot(updatedSnapshot);
      return {
        ...prev,
        history: [...prev.history.slice(0, -1), clean],
        advisorTip: resolved && notice ? notice : prev.advisorTip,
        milestones: resolved && milestone ? [...prev.milestones, milestone] : prev.milestones,
      };
    });
  };

  const handleAcceptReelection = () => {
    setSession((prev) => {
      if (!prev) return prev;
      const latest = prev.history[prev.history.length - 1];
      const { updatedSnapshot, notice, milestone } = extendMandateForSecondTerm(latest);
      const clean = sanitizeSnapshot(updatedSnapshot);
      return {
        ...prev,
        history: [...prev.history.slice(0, -1), clean],
        advisorTip: notice,
        milestones: [...prev.milestones, milestone],
      };
    });
    setFinalReport(null);
    setReportError(null);
  };

  const hasMandatoryEventModal =
    Boolean(session.pendingImfAudit) ||
    Boolean(session.pendingAuction) ||
    Boolean(session.pendingProfitDistribution) ||
    Boolean(session.pendingRatingReport) ||
    Boolean(session.pendingStaffReport) ||
    Boolean(current.pendingBankingStress) ||
    Boolean(current.pendingCrisisRoom) ||
    Boolean(current.pendingCashCrisis) ||
    Boolean(current.pendingCabinetArbitration) ||
    Boolean(current.pendingSystemicEvent);

  const hasBlockingModal =
    hasMandatoryEventModal || Boolean(pendingQuincenaTwo) || Boolean(activeNegotiationTable);

  const handleResolveSystemicEvent = (optionId: string) => {
    setSession((prev) => {
      if (!prev) return prev;
      const latest = prev.history[prev.history.length - 1];
      const activeEvt = latest.pendingSystemicEvent;
      const { updatedSnapshot, executed, notice } = resolveSystemicEventChoice(latest, optionId);
      const clean = sanitizeSnapshot(updatedSnapshot);
      const nextMilestones =
        executed && activeEvt
          ? [
              ...prev.milestones,
              createEventMilestone(
                `systemic-${activeEvt.instanceId}`,
                activeEvt.title,
                notice,
                activeEvt.severity === 'critical'
                  ? 'critical'
                  : activeEvt.severity === 'opportunity'
                    ? 'positive'
                    : 'political',
                clean
              ),
            ]
          : prev.milestones;
      return {
        ...prev,
        history: [...prev.history.slice(0, -1), clean],
        milestones: nextMilestones,
        advisorTip: notice,
      };
    });
  };

  const handleResolveCabinetArbitration = (choice: CabinetArbitrationChoice) => {
    setSession((prev) => {
      if (!prev) return prev;
      const latest = prev.history[prev.history.length - 1];
      const { updatedSnapshot, executed, notice } = resolveCabinetArbitrationChoice(latest, choice);
      const clean = sanitizeSnapshot(updatedSnapshot);
      const nextMilestones = executed
        ? [
            ...prev.milestones,
            createEventMilestone(
              `cabinet-arbitration-m${latest.month}-${choice}`,
              choice === 'demand-resignation'
                ? 'Arbitraje Presidencial: Recambio en Mesa Económica'
                : choice === 'concede-economic-table'
                  ? 'Arbitraje Presidencial: Concesión Doctrinaria'
                  : 'Arbitraje Presidencial: Coordinación Congelada',
              notice,
              choice === 'demand-resignation' ? 'critical' : 'political',
              clean
            ),
          ]
        : prev.milestones;
      return {
        ...prev,
        history: [...prev.history.slice(0, -1), clean],
        milestones: nextMilestones,
        advisorTip: notice,
      };
    });
  };

  const handleOpenNegotiationTable = (
    topic: NegotiationTopicType,
    actorId?: NegotiationActorId
  ) => {
    if (isEvaluating || isMandateEnded || hasBlockingModal) return;
    const table = createNegotiationTable(current, topic, { actorId });
    setActiveNegotiationTable(table);
  };

  const handleUpdateNegotiationRedLine = (
    redLineId: string,
    stance: RedLineStance,
    chip?: NegotiationCompensationChip
  ) => {
    setActiveNegotiationTable((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        redLines: prev.redLines.map((rl) =>
          rl.id === redLineId
            ? {
                ...rl,
                stance,
                chosenChip:
                  stance === 'offer-compensation' ? chip ?? rl.chosenChip ?? 'atn' : undefined,
              }
            : rl
        ),
      };
    });
  };

  const handleSwitchNegotiationActor = (actorId: NegotiationActorId) => {
    setActiveNegotiationTable((prev) => {
      if (!prev || prev.actorId === actorId) return prev;
      return createNegotiationTable(current, prev.topicType, {
        actorId,
        customTitle: prev.title,
        sourceProposalId: prev.sourceProposalId,
      });
    });
  };

  const handleSubmitNegotiation = () => {
    if (!activeNegotiationTable) return;
    const tableToResolve = activeNegotiationTable;
    setActiveNegotiationTable(null);
    setSession((prev) => {
      if (!prev) return prev;
      const latest = prev.history[prev.history.length - 1];
      const { updatedSnapshot, approved, notice } = resolveNegotiationTable(
        latest,
        tableToResolve
      );
      const clean = sanitizeSnapshot(updatedSnapshot);
      const nextMilestones = [
        ...prev.milestones,
        createEventMilestone(
          `toma-y-daca-${tableToResolve.id}`,
          approved
            ? `Mesa Toma y Daca Aprobada: ${tableToResolve.title}`
            : `Mesa Toma y Daca Traba: ${tableToResolve.title}`,
          notice,
          approved ? 'political' : 'critical',
          clean
        ),
      ];
      return {
        ...prev,
        history: [...prev.history.slice(0, -1), clean],
        milestones: nextMilestones,
        advisorTip: notice,
      };
    });
  };

  const handleStartQuincenaOne = () => {
    if (isEvaluating || isMandateEnded || hasBlockingModal) return;
    const trimmedStatement = session.policy.statement.trim();
    if (
      communicationRequirement.level === 'required' &&
      trimmedStatement.length < communicationRequirement.minChars
    ) {
      setErrorMessage(
        `Pronunciamiento obligatorio: ingresa al menos ${communicationRequirement.minChars} caracteres antes de ejecutar la Quincena 1.`
      );
      return;
    }
    setErrorMessage(null);
    const pulse = evaluateMidMonthQuincena1(
      current,
      liveBaseProjection.nextBaseSnapshot,
      session.policy,
      session.playerRole
    );
    setSelectedTacticalBullet('none');
    setPendingQuincenaTwo(pulse);
  };

  const handleExecuteTurn = async (tacticalBulletOverride?: TacticalBulletId) => {
    if (isEvaluating || isMandateEnded || hasMandatoryEventModal || Boolean(activeNegotiationTable)) {
      return;
    }
    const effectiveBullet: TacticalBulletId = tacticalBulletOverride ?? selectedTacticalBullet;
    const trimmedStatement = session.policy.statement.trim();
    if (
      communicationRequirement.level === 'required' &&
      trimmedStatement.length < communicationRequirement.minChars
    ) {
      setErrorMessage(
        `Pronunciamiento obligatorio: ingresa al menos ${communicationRequirement.minChars} caracteres antes de ejecutar el mes.`
      );
      return;
    }

    setErrorMessage(null);
    setIsEvaluating(true);

    try {
      let turnPolicy: PolicyDecision;
      let turnCurrentSnapshot: MacroSnapshot;
      if (boardMode === 'executive') {
        const autoMicro = computeAutopilotMicrostructure(current);
        turnPolicy = applyExecutiveTechnicalBoardPolicy(session.policy, current);
        turnCurrentSnapshot = sanitizeSnapshot({
          ...current,
          normativaComA: applyExecutiveNormativaComA(current),
          microstructure: autoMicro.microstructure,
          arcaFxAudit: autoMicro.arcaFxAudit,
        });
      } else {
        const delegated = applyGranularDelegation(current, session.policy, delegation);
        turnPolicy = delegated.effectivePolicy;
        turnCurrentSnapshot = sanitizeSnapshot(delegated.effectiveSnapshot);
      }
      const baseCalc = calculateBaseTurn(turnCurrentSnapshot, turnPolicy, session.currentShock, {
        trailingMonthlyInflations: session.trailingInflations,
        unsterilizedLagQueueTrn: session.unsterilizedLagQueueTrn,
        activeRofexContracts: session.activeRofexContracts,
        activeAgreement: session.activeAgreement,
        imfWaiversUsed: session.imfWaiversUsed,
        recentHistory: session.history,
        blackSwanRandomFn: session.competitiveSeed
          ? createSeededTurnRng(session.competitiveSeed, 'black-swan', current.month)
          : undefined,
        cityLeakRandomFn: session.competitiveSeed
          ? createSeededTurnRng(session.competitiveSeed, 'city-leak', current.month)
          : undefined,
        legislativeRandomFn: session.competitiveSeed
          ? createSeededTurnRng(session.competitiveSeed, 'legislative', current.month)
          : undefined,
      });

      let evaluation: MarketEvaluation;
      const customDeclTrimmed = (session.policy.ministerCustomDeclaration ?? '').trim();
      if (trimmedStatement.length === 0 && customDeclTrimmed.length === 0) {
        evaluation = generateSilentTurnEvaluation(
          current,
          session.policy,
          baseCalc.nextBaseSnapshot,
          communicationRequirement
        );
      } else {
        try {
          evaluation = (await fetchJsonWithTimeout(
            '/api/evaluate-turn',
            {
              scenarioName: scenario.name,
              currentState: current,
              policy: session.policy,
              currentShock: session.currentShock,
              activeAgreement: session.activeAgreement,
              activeRofexCount: session.activeRofexContracts.length,
              baseProjection: {
                monthlyInflation: baseCalc.nextBaseSnapshot.monthlyInflation,
                netReservesUsdM: baseCalc.nextBaseSnapshot.netReservesUsdM,
                fxGap: baseCalc.nextBaseSnapshot.fxGap,
                itcrm: baseCalc.nextBaseSnapshot.itcrm,
                policyRateTem: baseCalc.nextBaseSnapshot.policyRateTem,
                realRateDiffPct: baseCalc.realRateDiffPct,
                endogenousEmissionTrn: baseCalc.endogenousEmissionTrn,
                fiscalEmissionTrn: baseCalc.fiscalEmissionTrn,
                sterilizedLetrasTrn: baseCalc.sterilizedLetrasTrn,
                unsterilizedPesosTrn: baseCalc.unsterilizedPesosTrn,
                passThroughRatePct: baseCalc.passThroughRatePct,
                rofexLossEmissionTrn: baseCalc.rofexLossEmissionTrn,
                agreementEvent: baseCalc.agreementEvent,
                cabinetChangeHeadline: baseCalc.cabinetChangeHeadline,
                electionOutcome: baseCalc.electionOutcome,
                electoralCycle: baseCalc.electoralCycle,
                sectors: baseCalc.nextBaseSnapshot.sectors,
              },
            },
            API_TIMEOUT_MS
          )) as MarketEvaluation;
        } catch (err: unknown) {
          const message =
            err instanceof Error && err.message
              ? err.message
              : 'No se pudo consultar Gemini; se aplicó evaluación local del mercado.';
          setErrorMessage(message);
          evaluation = generateLocalMarketEvaluation(current, session.policy, baseCalc.nextBaseSnapshot);
        }
      }

      const { finalSnapshot: evaluatedSnapshot, finalTrailingInflations } = applyMarketEvaluation(
        baseCalc,
        evaluation,
        session.trailingInflations
      );
      const minuteEntry = createBoardMinuteEntry({
        prevSnapshot: current,
        policy: turnPolicy,
        effectiveTna: resolveEffectivePassiveRateTna(turnPolicy, current),
        hadStatement: trimmedStatement.length > 0,
        cepoActiveCount: countActiveCepoLayers(turnPolicy.cepoLayers),
      });
      const updatedBoardMinutes = backfillBoardMinutesT3(
        [...(current.boardMinutes ?? []), minuteEntry],
        evaluatedSnapshot
      );
      const baseFinalSnapshot = sanitizeSnapshot({
        ...evaluatedSnapshot,
        managementStyle: evaluateManagementStyle([...session.history, evaluatedSnapshot]),
        boardMinutes: updatedBoardMinutes,
      });
      const bulletResult = applyTacticalBulletToSnapshot(baseFinalSnapshot, effectiveBullet);
      const finalSnapshot = sanitizeSnapshot(bulletResult.updatedSnapshot);
      const effectiveAdvisorTip = bulletResult.notice
        ? `${bulletResult.notice} ${evaluation.advisorTip}`
        : evaluation.advisorTip;

      const newLogEntry: TurnLogEntry = {
        month: current.month,
        dateLabel: current.dateLabel,
        policy: { ...session.policy },
        shockTitle: session.currentShock.title,
        marketReactionHeadline: evaluation.marketReactionHeadline,
        analystQuote: evaluation.analystQuote,
        advisorTip: evaluation.advisorTip,
        usedLocalFallback: evaluation.usedLocalFallback,
        fastSilentTurn: evaluation.fastSilentTurn,
        credibilityDelta:
          evaluation.credibilityDelta +
          baseCalc.agreementCredibilityDelta +
          baseCalc.leakInconsistencyPenaltyPts +
          (baseCalc.electionOutcome?.credibilityDelta ?? 0) +
          (baseCalc.semestralRatingReport?.credibilityDelta ?? 0),
        inflationExpectationModifier: evaluation.inflationExpectationModifier,
        endogenousEmissionTrn: baseCalc.endogenousEmissionTrn,
        fiscalEmissionTrn: baseCalc.fiscalEmissionTrn,
        rofexLossEmissionTrn: baseCalc.rofexLossEmissionTrn,
        agreementEvent: baseCalc.agreementEvent,
        cabinetEvent: baseCalc.cabinetChangeHeadline,
        electionEvent: baseCalc.electionOutcome?.headline ?? null,
        leakEvent: baseCalc.leakEvent,
        legislativeEvent: baseCalc.legislativeEvent ?? null,
        fiscalPactEvent: baseCalc.fiscalPactEvent ?? null,
        diplomacyEvent: baseCalc.diplomacyEvent ?? null,
        exportDollarEvent: baseCalc.exportDollarEvent,
        monthlyInflationResult: finalSnapshot.monthlyInflation,
        netReservesResultUsdM: finalSnapshot.netReservesUsdM,
        itcrmResult: finalSnapshot.itcrm,
      };

      const nextShock: EconomicShock = session.competitiveSeed
        ? generateDeterministicCompetitiveShock(
            session.competitiveSeed,
            finalSnapshot.month,
            session.scenarioId
          )
        : {
            id: `shock-m${finalSnapshot.month}`,
            ...evaluation.nextMonthShock,
          };

      const nextLogs = [newLogEntry, ...session.turnLogs];
      const nextStatus = evaluateMandateStatus(finalSnapshot, nextLogs, session.gameMode, session.scenarioId);

      const effectiveEndMonth = (() => {
        const startM =
          finalSnapshot.mandateStartMonth ?? session.scenarioConfig.initialState.month ?? 1;
        const configuredLen =
          finalSnapshot.mandateLengthMonths ?? session.scenarioConfig.mandateLengthMonths;
        return configuredLen ? startM + configuredLen - 1 : TOTAL_MANDATE_MONTHS;
      })();

      setSession((prev) => {
        if (!prev) return prev;
        const shouldTriggerAuction =
          prev.playerRole !== 'economy-minister' &&
          nextStatus.outcome === 'ongoing' &&
          finalSnapshot.month > 0 &&
          (finalSnapshot.month <= effectiveEndMonth || prev.gameMode === 'sandbox') &&
          finalSnapshot.month % 3 === 0 &&
          !prev.resolvedAuctionMonths.includes(finalSnapshot.month);

        const shouldTriggerProfitDistribution =
          prev.playerRole !== 'economy-minister' &&
          nextStatus.outcome === 'ongoing' &&
          finalSnapshot.month > 0 &&
          (finalSnapshot.month <= effectiveEndMonth || prev.gameMode === 'sandbox') &&
          finalSnapshot.month % 12 === 0 &&
          !prev.resolvedProfitDistributionMonths.includes(finalSnapshot.month);

        const nextTurnBaseline = clonePolicyBaseline({
          ...prev.policy,
          rofexIntervention: 'none',
          ...(prev.playerRole === 'economy-minister'
            ? {
                policyRateTna: finalSnapshot.policyRateTna,
                activeRepoRateTna:
                  finalSnapshot.activeRepoRateTna ?? Math.min(1000, finalSnapshot.policyRateTna + 15),
                crawlingPegRatePct: baseCalc.officialDevalPct,
                encajePesoSightPct: finalSnapshot.encajePesoSightPct,
                ministerPolicy: normalizeEconomyMinisterPolicy(prev.policy.ministerPolicy),
              }
            : {}),
        });

        const bandHikeTna = baseCalc.informativeBandRateHikeTna ?? 0;
        if (prev.playerRole !== 'economy-minister') {
          if (nextTurnBaseline.rateCorridorMode === 'real-rate-target') {
            const syncedAutoTna = computeTnaForRealSpread(
              finalSnapshot.remInflation3m,
              nextTurnBaseline.targetRealSpreadPp ?? 2.0
            );
            nextTurnBaseline.policyRateTna = Math.min(1000, syncedAutoTna + bandHikeTna);
            nextTurnBaseline.activeRepoRateTna = Math.max(
              nextTurnBaseline.policyRateTna,
              nextTurnBaseline.activeRepoRateTna ?? Math.min(1000, nextTurnBaseline.policyRateTna + 15)
            );
          } else if (bandHikeTna > 0) {
            nextTurnBaseline.policyRateTna = Math.min(
              1000,
              nextTurnBaseline.policyRateTna + bandHikeTna
            );
            nextTurnBaseline.activeRepoRateTna = Math.max(
              nextTurnBaseline.policyRateTna,
              nextTurnBaseline.activeRepoRateTna ?? nextTurnBaseline.policyRateTna
            );
          }
        }

        const newMilestones = detectTurnMilestones({
          prev: current,
          next: finalSnapshot,
          existingMilestones: prev.milestones,
          cabinetChangeHeadline: baseCalc.cabinetChangeHeadline,
          electionOutcome: baseCalc.electionOutcome,
          unifiedFloatBonusTriggered: baseCalc.unifiedFloatBonusTriggered,
          currencyRunTriggered: baseCalc.currencyRunTriggered,
          semestralRatingReport: baseCalc.semestralRatingReport,
        });

        const shouldTriggerQuarterlyStaffReport =
          nextStatus.outcome === 'ongoing' &&
          finalSnapshot.month > 0 &&
          (finalSnapshot.month <= effectiveEndMonth || prev.gameMode === 'sandbox') &&
          finalSnapshot.month % 3 === 0;

        const quarterStartSnapshot =
          prev.history.length >= 3
            ? prev.history[prev.history.length - 3]
            : prev.history[0] ?? current;

        const generatedStaffReport = shouldTriggerQuarterlyStaffReport
          ? buildQuarterlyStaffReport({
              current: finalSnapshot,
              quarterStart: quarterStartSnapshot,
              quarterTurnLogs: nextLogs.slice(0, 3),
              activeAgreement: baseCalc.nextActiveAgreement ?? prev.activeAgreement,
              hadImfAuditBreach: Boolean(baseCalc.triggeredImfAudit),
              scheduledDisbursementUsdM:
                baseCalc.triggeredImfAudit?.scheduledDisbursementUsdM ??
                prev.activeAgreement?.quarterlyDisbursementUsdM,
            })
          : null;

        return {
          ...prev,
          history: [...prev.history, finalSnapshot],
          trailingInflations: finalTrailingInflations,
          unsterilizedLagQueueTrn: baseCalc.nextUnsterilizedLagQueueTrn,
          activeRofexContracts: baseCalc.nextRofexContracts,
          activeAgreement: baseCalc.nextActiveAgreement,
          pendingImfAudit:
            nextStatus.outcome === 'ongoing' ? baseCalc.triggeredImfAudit : null,
          latestImfNotice:
            baseCalc.agreementEvent && !baseCalc.triggeredImfAudit ? baseCalc.agreementEvent : null,
          pendingAuction: shouldTriggerAuction ? createTreasuryAuctionEvent(finalSnapshot) : null,
          pendingProfitDistribution: shouldTriggerProfitDistribution
            ? calculateAnnualProfitDistribution(finalSnapshot)
            : null,
          pendingRatingReport:
            nextStatus.outcome === 'ongoing' ? baseCalc.semestralRatingReport : null,
          pendingStaffReport: generatedStaffReport,
          latestStaffReport: generatedStaffReport ?? prev.latestStaffReport,
          latestAuctionNotice: null,
          currentShock: nextShock,
          sectorMessages: evaluation.sectorReactions,
          advisorTip: effectiveAdvisorTip,
          turnLogs: nextLogs,
          milestones: [...prev.milestones, ...newMilestones],
          turnShocks: [...prev.turnShocks, prev.currentShock],
          lastSandboxNotice: null,
          lastAnchorNotice: null,
          lastDebtSwapNotice: null,
          lastScenarioNotice: null,
          lastLelinkNotice: null,
          lastOmaNotice: null,
          lastBoprealNotice: null,
          lastSwapTrancheNotice: null,
          lastFiscalNotice: null,
          lastDiplomacyNotice: null,
          lastBuybackNotice: null,
          lastGoldNotice: null,
          policy: {
            ...nextTurnBaseline,
            cepoLayers: { ...nextTurnBaseline.cepoLayers },
            statement: '',
            ministerCustomDeclaration: '',
          },
          turnStartPolicy: nextTurnBaseline,
        };
      });
      setPendingQuincenaTwo(null);
      setSelectedTacticalBullet('none');
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : 'No se pudo procesar el turno en la terminal del Directorio.';
      setErrorMessage(msg);
    } finally {
      setIsEvaluating(false);
    }
  };

  const handleRunStandingOrder = async () => {
    if (!session || isEvaluating || isStandingOrderRunning || isMandateEnded || hasBlockingModal) {
      return;
    }
    stopStandingOrderRef.current = false;
    setIsStandingOrderRunning(true);
    setStandingOrderProgress(0);
    setStandingOrderAlert(null);
    setErrorMessage(null);

    let working: ActiveSession = session;
    let stepsDone = 0;

    try {
      while (stepsDone < standingOrderConfig.maxAutoMonths) {
        if (stopStandingOrderRef.current) {
          setStandingOrderAlert({
            reason: `Piloto automático pausado manualmente tras ${stepsDone} ${stepsDone === 1 ? 'mes' : 'meses'}.`,
            severity: 'info',
          });
          break;
        }

        const stepCurrent = working.history[working.history.length - 1];
        const stepRulePolicy = applyStandingOrderToPolicy(
          working.policy,
          stepCurrent,
          standingOrderConfig,
          computeTnaForRealSpread
        );

        let effectiveTurnPolicy: PolicyDecision;
        let effectiveTurnSnap: MacroSnapshot;
        if (boardMode === 'executive') {
          const autoMicro = computeAutopilotMicrostructure(stepCurrent);
          effectiveTurnPolicy = applyExecutiveTechnicalBoardPolicy(stepRulePolicy, stepCurrent);
          effectiveTurnSnap = sanitizeSnapshot({
            ...stepCurrent,
            normativaComA: applyExecutiveNormativaComA(stepCurrent),
            microstructure: autoMicro.microstructure,
            arcaFxAudit: autoMicro.arcaFxAudit,
          });
        } else {
          const delegated = applyGranularDelegation(stepCurrent, stepRulePolicy, delegation);
          effectiveTurnPolicy = delegated.effectivePolicy;
          effectiveTurnSnap = sanitizeSnapshot(delegated.effectiveSnapshot);
        }

        const baseCalc = calculateBaseTurn(effectiveTurnSnap, effectiveTurnPolicy, working.currentShock, {
          trailingMonthlyInflations: working.trailingInflations,
          unsterilizedLagQueueTrn: working.unsterilizedLagQueueTrn,
          activeRofexContracts: working.activeRofexContracts,
          activeAgreement: working.activeAgreement,
          imfWaiversUsed: working.imfWaiversUsed,
          recentHistory: working.history,
          blackSwanRandomFn: working.competitiveSeed
            ? createSeededTurnRng(working.competitiveSeed, 'black-swan', stepCurrent.month)
            : undefined,
          cityLeakRandomFn: working.competitiveSeed
            ? createSeededTurnRng(working.competitiveSeed, 'city-leak', stepCurrent.month)
            : undefined,
          legislativeRandomFn: working.competitiveSeed
            ? createSeededTurnRng(working.competitiveSeed, 'legislative', stepCurrent.month)
            : undefined,
        });

        const stepPrev =
          working.history.length >= 2 ? working.history[working.history.length - 2] : null;
        const stepCommReq = evaluateCommunicationRequirement(
          stepCurrent,
          stepPrev,
          effectiveTurnPolicy,
          working.currentShock,
          baseCalc.nextBaseSnapshot
        );
        const evaluation = generateSilentTurnEvaluation(
          stepCurrent,
          effectiveTurnPolicy,
          baseCalc.nextBaseSnapshot,
          stepCommReq
        );

        const { finalSnapshot: evaluatedSnapshot, finalTrailingInflations } = applyMarketEvaluation(
          baseCalc,
          evaluation,
          working.trailingInflations
        );
        const minuteEntry = createBoardMinuteEntry({
          prevSnapshot: stepCurrent,
          policy: effectiveTurnPolicy,
          effectiveTna: resolveEffectivePassiveRateTna(effectiveTurnPolicy, stepCurrent),
          hadStatement: false,
          cepoActiveCount: countActiveCepoLayers(effectiveTurnPolicy.cepoLayers),
        });
        const updatedBoardMinutes = backfillBoardMinutesT3(
          [...(stepCurrent.boardMinutes ?? []), minuteEntry],
          evaluatedSnapshot
        );
        const finalSnapshot = sanitizeSnapshot({
          ...evaluatedSnapshot,
          managementStyle: evaluateManagementStyle([...working.history, evaluatedSnapshot]),
          boardMinutes: updatedBoardMinutes,
        });

        const newLogEntry: TurnLogEntry = {
          month: stepCurrent.month,
          dateLabel: stepCurrent.dateLabel,
          policy: { ...effectiveTurnPolicy },
          shockTitle: working.currentShock.title,
          marketReactionHeadline: evaluation.marketReactionHeadline,
          analystQuote: evaluation.analystQuote,
          advisorTip: evaluation.advisorTip,
          usedLocalFallback: evaluation.usedLocalFallback,
          fastSilentTurn: true,
          credibilityDelta:
            evaluation.credibilityDelta +
            baseCalc.agreementCredibilityDelta +
            baseCalc.leakInconsistencyPenaltyPts +
            (baseCalc.electionOutcome?.credibilityDelta ?? 0) +
            (baseCalc.semestralRatingReport?.credibilityDelta ?? 0),
          inflationExpectationModifier: evaluation.inflationExpectationModifier,
          endogenousEmissionTrn: baseCalc.endogenousEmissionTrn,
          fiscalEmissionTrn: baseCalc.fiscalEmissionTrn,
          rofexLossEmissionTrn: baseCalc.rofexLossEmissionTrn,
          agreementEvent: baseCalc.agreementEvent,
          cabinetEvent: baseCalc.cabinetChangeHeadline,
          electionEvent: baseCalc.electionOutcome?.headline ?? null,
          leakEvent: baseCalc.leakEvent,
          legislativeEvent: baseCalc.legislativeEvent ?? null,
          fiscalPactEvent: baseCalc.fiscalPactEvent ?? null,
          diplomacyEvent: baseCalc.diplomacyEvent ?? null,
          exportDollarEvent: baseCalc.exportDollarEvent,
          monthlyInflationResult: finalSnapshot.monthlyInflation,
          netReservesResultUsdM: finalSnapshot.netReservesUsdM,
          itcrmResult: finalSnapshot.itcrm,
        };

        const nextShock: EconomicShock = working.competitiveSeed
          ? generateDeterministicCompetitiveShock(
              working.competitiveSeed,
              finalSnapshot.month,
              working.scenarioId
            )
          : {
              id: `shock-m${finalSnapshot.month}`,
              ...evaluation.nextMonthShock,
            };

        const nextLogs = [newLogEntry, ...working.turnLogs];
        const nextStatus = evaluateMandateStatus(
          finalSnapshot,
          nextLogs,
          working.gameMode,
          working.scenarioId
        );

        const startM =
          finalSnapshot.mandateStartMonth ?? working.scenarioConfig.initialState.month ?? 1;
        const configuredLen =
          finalSnapshot.mandateLengthMonths ?? working.scenarioConfig.mandateLengthMonths;
        const effEndMonth = configuredLen ? startM + configuredLen - 1 : TOTAL_MANDATE_MONTHS;

        const shouldTriggerAuction =
          nextStatus.outcome === 'ongoing' &&
          finalSnapshot.month > 0 &&
          (finalSnapshot.month <= effEndMonth || working.gameMode === 'sandbox') &&
          finalSnapshot.month % 3 === 0 &&
          !working.resolvedAuctionMonths.includes(finalSnapshot.month);

        const shouldTriggerProfitDistribution =
          nextStatus.outcome === 'ongoing' &&
          finalSnapshot.month > 0 &&
          (finalSnapshot.month <= effEndMonth || working.gameMode === 'sandbox') &&
          finalSnapshot.month % 12 === 0 &&
          !working.resolvedProfitDistributionMonths.includes(finalSnapshot.month);

        const nextTurnBaseline = clonePolicyBaseline({
          ...effectiveTurnPolicy,
          rofexIntervention: 'none',
        });
        const syncedAutoTna = computeTnaForRealSpread(
          finalSnapshot.remInflation3m,
          standingOrderConfig.targetRealSpreadPp
        );
        nextTurnBaseline.policyRateTna = Math.min(1000, syncedAutoTna);
        nextTurnBaseline.activeRepoRateTna = Math.max(
          nextTurnBaseline.policyRateTna,
          nextTurnBaseline.activeRepoRateTna ?? Math.min(1000, nextTurnBaseline.policyRateTna + 15)
        );

        const newMilestones = detectTurnMilestones({
          prev: stepCurrent,
          next: finalSnapshot,
          existingMilestones: working.milestones,
          cabinetChangeHeadline: baseCalc.cabinetChangeHeadline,
          electionOutcome: baseCalc.electionOutcome,
          unifiedFloatBonusTriggered: baseCalc.unifiedFloatBonusTriggered,
          currencyRunTriggered: baseCalc.currencyRunTriggered,
          semestralRatingReport: baseCalc.semestralRatingReport,
        });

        const nextPendingImfAudit =
          nextStatus.outcome === 'ongoing' ? baseCalc.triggeredImfAudit : null;
        const nextPendingAuction = shouldTriggerAuction
          ? createTreasuryAuctionEvent(finalSnapshot)
          : null;
        const nextPendingProfit = shouldTriggerProfitDistribution
          ? calculateAnnualProfitDistribution(finalSnapshot)
          : null;
        const nextPendingRating =
          nextStatus.outcome === 'ongoing' ? baseCalc.semestralRatingReport : null;

        const nextWorking: ActiveSession = {
          ...working,
          history: [...working.history, finalSnapshot],
          trailingInflations: finalTrailingInflations,
          unsterilizedLagQueueTrn: baseCalc.nextUnsterilizedLagQueueTrn,
          activeRofexContracts: baseCalc.nextRofexContracts,
          activeAgreement: baseCalc.nextActiveAgreement,
          pendingImfAudit: nextPendingImfAudit,
          latestImfNotice:
            baseCalc.agreementEvent && !baseCalc.triggeredImfAudit ? baseCalc.agreementEvent : null,
          pendingAuction: nextPendingAuction,
          pendingProfitDistribution: nextPendingProfit,
          pendingRatingReport: nextPendingRating,
          pendingStaffReport: null,
          currentShock: nextShock,
          sectorMessages: evaluation.sectorReactions,
          advisorTip: evaluation.advisorTip,
          turnLogs: nextLogs,
          milestones: [...working.milestones, ...newMilestones],
          turnShocks: [...working.turnShocks, working.currentShock],
          policy: {
            ...nextTurnBaseline,
            cepoLayers: { ...nextTurnBaseline.cepoLayers },
            statement: '',
            ministerCustomDeclaration: '',
          },
          turnStartPolicy: nextTurnBaseline,
        };

        working = nextWorking;
        stepsDone += 1;
        setSession(nextWorking);
        setStandingOrderProgress(stepsDone);

        const stepBlockingModal =
          Boolean(nextPendingImfAudit) ||
          Boolean(nextPendingAuction) ||
          Boolean(nextPendingProfit) ||
          Boolean(nextPendingRating) ||
          Boolean(finalSnapshot.pendingBankingStress) ||
          Boolean(finalSnapshot.pendingCrisisRoom) ||
          Boolean(finalSnapshot.pendingCashCrisis) ||
          Boolean(finalSnapshot.pendingCabinetArbitration) ||
          Boolean(finalSnapshot.pendingSystemicEvent);
        const provincialScripPending =
          Boolean(finalSnapshot.provincialQuasiCurrency?.active) &&
          finalSnapshot.provincialQuasiCurrency?.choice === 'pending';

        const pauseCheck = evaluateStandingOrderPause({
          config: standingOrderConfig,
          snapshot: finalSnapshot,
          nextShock,
          hasBlockingModal: stepBlockingModal,
          mandateOutcome: nextStatus.outcome,
          provincialScripPending,
          stepsCompleted: stepsDone,
        });

        if (pauseCheck.shouldPause) {
          if (pauseCheck.reason) {
            setStandingOrderAlert({
              reason: pauseCheck.reason,
              severity: pauseCheck.severity,
            });
          }
          break;
        }

        await new Promise((resolve) => setTimeout(resolve, 90));
      }
    } finally {
      setIsStandingOrderRunning(false);
    }
  };

  const activeCreditRating = current.creditRating ?? createInitialCreditRating(current);
  const activeRatingModalReport =
    session.pendingRatingReport ?? (isRatingInspectorOpen ? activeCreditRating.lastReport : null);
  const hasHigherPriorityModal =
    Boolean(current.pendingCrisisRoom) ||
    Boolean(current.pendingBankingStress) ||
    Boolean(current.pendingCashCrisis) ||
    Boolean(current.pendingCabinetArbitration) ||
    Boolean(current.pendingSystemicEvent);
  const showRatingModal =
    !isMandateEnded &&
    !hasHigherPriorityModal &&
    !session.pendingImfAudit &&
    !session.pendingAuction &&
    !session.pendingProfitDistribution &&
    (Boolean(session.pendingRatingReport) || isRatingInspectorOpen);

  const activeStaffReport =
    session.pendingStaffReport ?? (isStaffReportInspectorOpen ? session.latestStaffReport : null);
  const showStaffReportModal =
    !isMandateEnded &&
    !hasHigherPriorityModal &&
    !session.pendingImfAudit &&
    !session.pendingAuction &&
    !session.pendingProfitDistribution &&
    !showRatingModal &&
    Boolean(activeStaffReport);

  const activePolicyForPreview = effectivePolicy ?? session.policy;
  const liveEffectiveTna = resolveEffectivePassiveRateTna(activePolicyForPreview, current);
  const liveExAnteRealSpreadPp = Number((tnaToTem(liveEffectiveTna) - current.remInflation3m).toFixed(2));
  const liveRiskSemaphore = evaluatePreventiveRiskSemaphore(
    current,
    liveBaseProjection.nextBaseSnapshot,
    activePolicyForPreview,
    liveEffectiveTna
  );
  const livePreviewData = {
    endogenousEmissionTrn: liveBaseProjection.endogenousEmissionTrn,
    exAnteRealSpreadPp: liveExAnteRealSpreadPp,
    projectedItcrm: liveBaseProjection.nextBaseSnapshot.itcrm,
    expectedFiscalResultTrn: liveBaseProjection.nextBaseSnapshot.treasuryDeficitTrn,
    effectiveTna: liveEffectiveTna,
    fxBandCeilingDefenseUsdM: liveBaseProjection.fxBandCeilingDefenseUsdM,
    riskSemaphore: liveRiskSemaphore,
  };

  const ministerCrossImpact =
    session.playerRole === 'economy-minister'
      ? computeMinisterCrossImpactPreview(
          current,
          liveBaseProjection.nextBaseSnapshot,
          activePolicyForPreview
        )
      : null;

  return (
    <div className="min-h-screen bg-[#0B0E14] text-slate-100 flex flex-col">
      <TopKpiBar
        scenarioName={scenario.name}
        competitiveSeed={session.competitiveSeed}
        gameMode={session.gameMode}
        boardMode={boardMode}
        onBoardModeChange={handleBoardModeChange}
        current={current}
        previous={previous}
        history={session.history}
        activeRofexContracts={session.activeRofexContracts}
        latestStaffReport={session.latestStaffReport}
        onRestartMandate={handleRestartCurrentMandate}
        onResetToMenu={handleResetToMenu}
        onOpenSandboxReport={
          session.gameMode === 'sandbox' ? () => setIsSandboxReportOpen(true) : undefined
        }
        onOpenBulletin={() => setIsBulletinOpen(true)}
        onOpenRatingReport={() => setIsRatingInspectorOpen(true)}
        onOpenStaffReport={() => setIsStaffReportInspectorOpen(true)}
        isGhostBarOpen={isGhostBarOpen}
        onToggleGhostBar={() => setIsGhostBarOpen((v) => !v)}
        onOpenNationalAccounts={() =>
          setRequestedChartTab((prev) => ({
            tab: 'national-accounts',
            nonce: (prev?.nonce ?? 0) + 1,
          }))
        }
      />

      <EconomicCalendarStrip
        current={current}
        activeAgreement={session.activeAgreement}
      />

      <main
        className={`no-print flex-1 p-4 grid grid-cols-1 gap-4 items-start ${
          session.playerRole === 'economy-minister'
            ? 'lg:grid-cols-[348px_minmax(0,1fr)_372px]'
            : 'lg:grid-cols-[324px_minmax(0,1fr)_372px]'
        }`}
      >
        {session.playerRole === 'economy-minister' ? (
          <EconomyMinisterControlsPanel
            current={current}
            projectedNext={liveBaseProjection.nextBaseSnapshot}
            policy={session.policy}
            gameMode={session.gameMode}
            boardMode={boardMode}
            disabled={isEvaluating || isStandingOrderRunning || isMandateEnded || hasBlockingModal}
            onMinisterPolicyChange={handleMinisterPolicyChange}
            onLaunchExportWindow={handleLaunchExportWindow}
            onLaunchTaxMoratoria={handleLaunchTaxMoratoria}
            onLaunchBlanqueo={handleLaunchBlanqueo}
            onApproveRigiProject={handleApproveRigiProject}
            onEnactDeregulation={handleEnactDeregulation}
            onSettleCammesaDebt={handleSettleCammesaDebt}
            onLaunchEnergyPlan={handleLaunchEnergyPlan}
            onOpenAccountsDebtTab={() =>
              setRequestedChartTab({ tab: 'balance', nonce: Date.now() })
            }
            onOpenLegislacionTab={() =>
              setRequestedChartTab({ tab: 'normativa', nonce: Date.now() })
            }
            onDissolveTrustFund={handleDissolveTrustFund}
            onSanitizeEnterprise={handleSanitizeEnterprise}
            onPrivatizeEnterprise={handlePrivatizeEnterprise}
            onLaunchEnergyPipeline={handleLaunchEnergyPipeline}
            onEnactObrasSocialesDeregulation={handleEnactObrasSocialesDeregulation}
            onInjectSandboxShock={handleInjectSandboxShock}
            lastSandboxNotice={session.lastSandboxNotice}
          />
        ) : (
          <PolicyControlsPanel
            current={current}
            policy={session.policy}
            gameMode={session.gameMode}
            boardMode={boardMode}
            liveOfficialDevalPct={liveBaseProjection.officialDevalPct}
            liveCeilingDefenseUsdM={liveBaseProjection.fxBandCeilingDefenseUsdM}
            activeRofexContracts={session.activeRofexContracts}
            activeAgreement={session.activeAgreement}
            disabled={isEvaluating || isStandingOrderRunning || isMandateEnded || hasBlockingModal}
            onChange={handlePolicyChange}
            onToggleCepoLayer={handleToggleCepoLayer}
            onOpenSwapModal={() => setIsSwapModalOpen(true)}
            onSwitchNominalAnchor={handleSwitchNominalAnchor}
            onUpdateFxBandConfig={handleUpdateFxBandConfig}
            lastAnchorNotice={session.lastAnchorNotice}
            onExitCurrencyBoard={handleExitCurrencyBoard}
            lastScenarioNotice={session.lastScenarioNotice}
            onInjectSandboxShock={handleInjectSandboxShock}
            lastSandboxNotice={session.lastSandboxNotice}
            onExecuteLelinkAuction={handleExecuteLelinkAuction}
            lastLelinkNotice={session.lastLelinkNotice}
            onExecuteOma={handleExecuteOma}
            lastOmaNotice={session.lastOmaNotice}
            onExecuteBopreal={handleExecuteBopreal}
            lastBoprealNotice={session.lastBoprealNotice}
            delegation={delegation}
            onToggleDelegation={handleToggleDelegation}
            onUpdateMicrostructure={handleUpdateMicrostructure}
            onToggleArcaAudit={handleToggleArcaAudit}
            standingOrderConfig={standingOrderConfig}
            onStandingOrderChange={handleStandingOrderChange}
            onRunStandingOrder={handleRunStandingOrder}
            onStopStandingOrder={handleStopStandingOrder}
            isStandingOrderRunning={isStandingOrderRunning}
            standingOrderProgress={standingOrderProgress}
            standingOrderAlert={standingOrderAlert}
          />
        )}

        <MacroChartsPanel
          history={session.history}
          projectedNext={liveBaseProjection.nextBaseSnapshot}
          cityThermometer={cityThermometer}
          milestones={session.milestones}
          policy={session.policy}
          boardMode={boardMode}
          competitiveSeed={session.competitiveSeed}
          scenarioName={scenario.name}
          activeRofexContracts={session.activeRofexContracts}
          hasModifiedControls={hasModifiedControls}
          treasuryAssistance={session.policy.treasuryAssistance}
          unsterilizedPesosTrn={liveBaseProjection.unsterilizedPesosTrn}
          onExecuteVoluntarySwap={handleExecuteVoluntarySwap}
          onOpenStressTest={() => setIsStressTestOpen(true)}
          onOpenSwapModal={() => setIsSwapModalOpen(true)}
          lastDebtSwapNotice={session.lastDebtSwapNotice}
          cepoLayers={session.policy.cepoLayers}
          activeAgreement={session.activeAgreement}
          lastFiscalNotice={session.lastFiscalNotice}
          lastDiplomacyNotice={session.lastDiplomacyNotice}
          onNegotiateFiscalPact={handleNegotiateFiscalPact}
          onToggleChinaSwapFreeUse={handleToggleChinaSwapFreeUse}
          onToggleSmlBrazil={handleToggleSmlBrazil}
          onExecuteInvestorRoadshow={handleExecuteInvestorRoadshow}
          onDisburseMultilateral={handleDisburseMultilateral}
          onRequestProactiveImfAdvance={handleRequestProactiveImfAdvance}
          onExecuteSovereignBuyback={handleExecuteSovereignBuyback}
          lastBuybackNotice={session.lastBuybackNotice}
          onExecuteGoldOperation={handleExecuteGoldOperation}
          lastGoldNotice={session.lastGoldNotice}
          onUpdateNormativaComA={handleUpdateNormativaComA}
          onProposeBill={handleProposeBill}
          onIssueBudgetOpinion={handleIssueBudgetOpinion}
          onToggleStateEntity={handleToggleStateEntity}
          onEnactIrreversibleRegime={handleEnactIrreversibleRegime}
          onUpdateMicrostructure={handleUpdateMicrostructure}
          playerRole={session.playerRole}
          onRunSefycInspection={handleRunSefycInspection}
          onAuthorizeEntity={handleAuthorizeFinancialEntity}
          onIssueSustainabilityOpinion={handleIssueSustainabilityOpinion}
          onUpdateMinisterPolicy={handleMinisterPolicyChange}
          onSubmitLawWithTrack={handleMinisterLegislativeVote}
          onToggleBudgetReconduction={handleToggleBudgetReconduction}
          onSignRegionalPact={handleSignRegionalPact}
          onApproveRigiProject={handleApproveRigiProject}
          onEnactDeregulation={(pkgId) =>
            handleEnactDeregulation(
              pkgId,
              session.policy.ministerPolicy?.legislativeTrack ?? 'ley'
            )
          }
          onLaunchEnergyPlan={handleLaunchEnergyPlan}
          onToggleAntidumping={handleToggleAntidumping}
          onToggleImportQuotas={handleToggleImportQuotas}
          onToggleCustomsAudit={handleToggleCustomsAudit}
          onSignTradeAgreement={handleSignTradeAgreement}
          onExecuteDualBondSwap={handleDualBondSwap}
          onExecuteCurveExtensionSwap={handleCurveExtensionSwap}
          onSettleCammesaDebt={handleSettleCammesaDebt}
          onPurchaseTreasuryFx={handleTreasuryFxPurchaseSource}
          onMinisterSovereignBuyback={handleMinisterSovereignBuyback}
          onIssueNyLawBond={handleIssueNyLawBond}
          onNegotiateWithBcra={handleHaciendaBcraNegotiation}
          onProposeJointBcraPact={handleProposeJointBcraPact}
          onSelectStatementTemplate={(text) => handlePolicyChange({ statement: text })}
          onResolveSectoralConflict={handleResolveSectoralConflict}
          onResolvePutsExecution={handleResolvePutsExecution}
          onDissolveTrustFund={handleDissolveTrustFund}
          onSanitizeEnterprise={handleSanitizeEnterprise}
          onPrivatizeEnterprise={handlePrivatizeEnterprise}
          onResolveProvincialBailout={handleResolveProvincialBailout}
          onEnactObrasSocialesDeregulation={handleEnactObrasSocialesDeregulation}
          onNegotiateCiadiSettlement={handleNegotiateCiadiSettlement}
          onInterveneIndec={handleInterveneIndec}
          onOpenNegotiationTable={handleOpenNegotiationTable}
          isGhostBarOpen={isGhostBarOpen}
          speechTone={session.policy.ministerSpeechTone ?? 'tecnico-tranquilizador'}
          onSpeechToneChange={(tone) => handlePolicyChange({ ministerSpeechTone: tone })}
          customDeclaration={session.policy.ministerCustomDeclaration ?? ''}
          onCustomDeclarationChange={(val) =>
            handlePolicyChange({ ministerCustomDeclaration: val })
          }
          requestedTab={requestedChartTab}
          disabled={isEvaluating || isMandateEnded || hasBlockingModal}
        />

        <PodiumPanel
          currentShock={session.currentShock}
          sectors={current.sectors}
          minister={current.minister}
          presidentArchetype={session.presidentArchetype}
          congress={current.congress}
          lastCabinetEvent={current.lastCabinetEvent}
          lastElectionOutcome={current.lastElectionOutcome}
          latestImfNotice={session.latestImfNotice}
          sectorMessages={session.sectorMessages}
          advisorTip={session.advisorTip}
          latestAuctionNotice={session.latestAuctionNotice}
          communicationRequirement={communicationRequirement}
          pressQuestion={pressQuestion}
          statement={session.policy.statement}
          onStatementChange={(statement) => handlePolicyChange({ statement })}
          onExecuteTurn={handleStartQuincenaOne}
          onResetControls={handleResetTurnControls}
          hasModifiedControls={hasModifiedControls}
          isEvaluating={isEvaluating}
          errorMessage={errorMessage}
          latestTurn={session.turnLogs[0] ?? null}
          disabled={isMandateEnded || hasBlockingModal}
          activeCityLeak={current.activeCityLeak}
          activeDenialCommitments={current.activeDenialCommitments}
          lastLeakNotice={current.lastLeakNotice}
          onResolveCityLeak={handleResolveCityLeak}
          activeLegislativeBill={current.activeLegislativeBill}
          lastLegislativeNotice={current.lastLegislativeNotice}
          onResolveLegislativeBill={handleResolveLegislativeBill}
          presidentTraits={current.presidentTraits}
          marketMemory={current.marketMemory}
          unionTariff={current.unionTariff}
          lastBankingStressNotice={current.lastBankingStressNotice}
          livePreview={livePreviewData}
          credibility={current.credibility}
          institutionalCapital={current.institutionalCapital}
          offTheRecordIntel={current.offTheRecordIntel}
          provincialQuasiCurrency={current.provincialQuasiCurrency}
          onResolveProvincialScrip={handleResolveProvincialScrip}
          playerRole={session.playerRole}
          ministerCrossImpact={ministerCrossImpact}
          aiBcraProfile={session.aiBcraProfile}
          ministerModeState={current.ministerModeState}
          speechTone={session.policy.ministerSpeechTone ?? 'tecnico-tranquilizador'}
          onSpeechToneChange={(tone) => handlePolicyChange({ ministerSpeechTone: tone })}
          customDeclaration={session.policy.ministerCustomDeclaration ?? ''}
          onCustomDeclarationChange={(val) =>
            handlePolicyChange({ ministerCustomDeclaration: val })
          }
          currentSnapshot={current}
          onResolveCabinetSummit={handleResolveCabinetSummit}
          onResolvePresidentialPressure={handleResolvePresidentialPressure}
        />
      </main>

      {/* Unified Sticky Global Execution Footer + Live News Ticker */}
      <div className="no-print sticky bottom-0 z-30 flex flex-col">
        {(() => {
          const isStickyBlockedByStmt =
            communicationRequirement.level === 'required' &&
            session.policy.statement.trim().length < communicationRequirement.minChars;
          const isStickyDisabled =
            isEvaluating || isStandingOrderRunning || isMandateEnded || hasBlockingModal;
          const projNext = liveBaseProjection.nextBaseSnapshot;
          return (
            <div
              data-testid="sticky-execution-bar"
              className="border-t border-[#222B3B] bg-[#0B1018]/95 backdrop-blur-md px-4 lg:px-5 py-2 flex flex-wrap items-center justify-between gap-3"
            >
              {session.playerRole === 'economy-minister' && ministerCrossImpact ? (
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] font-mono tabular-nums">
                  <span className="text-slate-400">
                    Resultado Fiscal:{' '}
                    <strong
                      className={
                        ministerCrossImpact.primaryBalancePctGdp >= 0
                          ? 'text-emerald-400'
                          : 'text-red-400'
                      }
                    >
                      {ministerCrossImpact.primaryBalancePctGdp >= 0 ? '+' : ''}
                      {formatNumber(ministerCrossImpact.primaryBalancePctGdp, 2)}% PBI (
                      {projNext.treasuryDeficitTrn <= 0 ? '+' : '-'}$
                      {formatNumber(Math.abs(projNext.treasuryDeficitTrn), 2)} B)
                    </strong>
                  </span>
                  <span className="text-slate-400">
                    IPC Est.:{' '}
                    <strong className="text-amber-300">
                      {formatNumber(ministerCrossImpact.projectedInflationPct, 1)}%
                    </strong>
                  </span>
                  <span className="text-slate-400">
                    Actividad:{' '}
                    <strong className="text-sky-300">
                      {formatNumber(ministerCrossImpact.projectedActivityPts, 1)} pts
                    </strong>
                  </span>
                  <span className="text-slate-400">
                    Gobernabilidad:{' '}
                    <strong
                      className={
                        ministerCrossImpact.governabilityPct >= 55
                          ? 'text-emerald-300'
                          : ministerCrossImpact.governabilityPct <= 35
                            ? 'text-red-400'
                            : 'text-amber-300'
                      }
                    >
                      {ministerCrossImpact.governabilityPct}%
                    </strong>
                  </span>
                  <span className="hidden md:inline text-slate-400">
                    Caja CUT:{' '}
                    <strong
                      className={
                        (current.cajaCUT ?? 2.1) < 0.7 ? 'text-red-400' : 'text-emerald-300'
                      }
                    >
                      ${formatNumber(current.cajaCUT ?? 2.1, 2)} B
                    </strong>
                  </span>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] font-mono tabular-nums">
                  <span className="text-slate-400">
                    Spread Real:{' '}
                    <strong
                      className={
                        livePreviewData.exAnteRealSpreadPp >= 0 ? 'text-emerald-400' : 'text-red-400'
                      }
                    >
                      {livePreviewData.exAnteRealSpreadPp >= 0 ? '+' : ''}
                      {formatNumber(livePreviewData.exAnteRealSpreadPp, 2)} pp
                    </strong>
                  </span>
                  <span className="text-slate-400">
                    IPC Est:{' '}
                    <strong className="text-amber-300">
                      {formatNumber(projNext.monthlyInflation, 1)}%{' '}
                      <span className="text-[10px] font-normal text-slate-400">±0,7%</span>
                    </strong>
                  </span>
                  <span className="text-slate-400">
                    Res. Est:{' '}
                    <strong className="text-sky-300">
                      {formatUsdM(projNext.netReservesUsdM)}
                    </strong>
                  </span>
                  <span className="hidden sm:inline text-slate-400">
                    Act:{' '}
                    <strong className="text-slate-200">
                      {formatNumber(projNext.activityIndex, 1)}
                    </strong>
                  </span>
                  <span className="hidden md:inline text-slate-400">
                    Caja CUT:{' '}
                    <strong
                      className={
                        (current.cajaCUT ?? 2.1) < 0.7 ? 'text-red-400' : 'text-emerald-300'
                      }
                    >
                      ${formatNumber(current.cajaCUT ?? 2.1, 2)} B
                    </strong>
                  </span>
                </div>
              )}

              <div className="flex items-center gap-2 ml-auto">
                <span
                  data-testid="turn-phase-indicator"
                  className={`hidden sm:inline-flex items-center px-2 py-1 border font-mono text-[10px] font-semibold uppercase tracking-wider ${
                    pendingQuincenaTwo
                      ? 'border-amber-500/60 bg-amber-950/50 text-amber-300'
                      : 'border-[#2A3549] bg-[#121926] text-slate-300'
                  }`}
                >
                  {pendingQuincenaTwo ? 'FASE 2 · Q2 BALA TÁCTICA' : 'FASE 1 · Q1 LICITACIÓN'}
                </span>
                <button
                  type="button"
                  disabled={isStickyDisabled || !hasModifiedControls}
                  onClick={handleResetTurnControls}
                  data-testid="sticky-reset-controls-btn"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-[#2A3549] bg-[#171E2C] hover:bg-[#1F293B] disabled:opacity-40 disabled:cursor-not-allowed text-slate-200 text-xs font-medium cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Restaurar</span>
                </button>
                <button
                  type="button"
                  disabled={isStickyDisabled || isStickyBlockedByStmt}
                  onClick={handleStartQuincenaOne}
                  data-testid="sticky-execute-turn-btn"
                  className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded font-semibold text-xs transition-colors cursor-pointer disabled:bg-slate-700 disabled:text-slate-400 disabled:cursor-not-allowed ${
                    session.playerRole === 'economy-minister'
                      ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                      : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                  }`}
                >
                  {isEvaluating ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" aria-hidden="true" />
                      <span>Evaluando...</span>
                    </>
                  ) : isStickyBlockedByStmt ? (
                    <>
                      <Send className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>Comunicado (mín. {communicationRequirement.minChars})</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>Ejecutar Quincena 1</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })()}

        <LiveNewsTicker
          current={current}
          previous={previous}
          policy={session.policy}
          projected={liveBaseProjection.nextBaseSnapshot}
          activeAgreement={session.activeAgreement}
          paused={
            isSwapModalOpen ||
            hasBlockingModal ||
            isMandateEnded ||
            isSandboxReportOpen ||
            isStressTestOpen ||
            isBulletinOpen ||
            isRatingInspectorOpen ||
            isStaffReportInspectorOpen
          }
        />
      </div>

      {isSwapModalOpen && (
        <LiquidityAgreementModal
          currentMonth={current.month}
          currentNetReservesUsdM={current.netReservesUsdM}
          currentCredibility={current.credibility}
          activeSwapTranches={current.activeSwapTranches}
          activeSwapsUsdM={current.activeSwapsUsdM}
          lastSwapTrancheNotice={session.lastSwapTrancheNotice ?? current.lastSwapTrancheNotice}
          activeAgreement={session.activeAgreement}
          imfWaiversUsed={session.imfWaiversUsed}
          creditRating={activeCreditRating}
          onSelectFacility={handleSignLiquidityAgreement}
          onToggleSwapTranche={handleToggleSwapTranche}
          onClose={() => setIsSwapModalOpen(false)}
        />
      )}

      {isStressTestOpen && (
        <BankStressTestModal
          current={current}
          onClose={() => setIsStressTestOpen(false)}
        />
      )}

      {/* Etapa 6: 3-Phase Intraturn Crisis Room Modal takes top crisis priority */}
      {current.pendingCrisisRoom && !isMandateEnded && (
        <CrisisRoomModal
          event={current.pendingCrisisRoom}
          onChoose={handleAdvanceCrisisRoom}
        />
      )}

      {/* Banking Stress & Contagion Modal (Etapa 5) */}
      {!current.pendingCrisisRoom && current.pendingBankingStress && !isMandateEnded && (
        <BankingStressModal
          event={current.pendingBankingStress}
          onResolve={handleResolveBankingStress}
        />
      )}

      {/* CUT Liquid Cash Crisis Prioritization Modal */}
      {!current.pendingCrisisRoom &&
        !current.pendingBankingStress &&
        current.pendingCashCrisis &&
        !isMandateEnded && (
          <CashCrisisModal
            event={current.pendingCashCrisis}
            onResolve={handleResolveCashCrisis}
          />
        )}

      {/* Presidential Arbitration Modal (Mesa Económica BCRA vs Hacienda clash) */}
      {!current.pendingCrisisRoom &&
        !current.pendingBankingStress &&
        !current.pendingCashCrisis &&
        current.pendingCabinetArbitration &&
        !isMandateEnded && (
          <CabinetArbitrationModal
            event={current.pendingCabinetArbitration}
            onResolve={handleResolveCabinetArbitration}
          />
        )}

      {/* Systemic & Random Event Director Modal (role-adapted, branching consequences) */}
      {!current.pendingCrisisRoom &&
        !current.pendingBankingStress &&
        !current.pendingCashCrisis &&
        !current.pendingCabinetArbitration &&
        current.pendingSystemicEvent &&
        !isMandateEnded && (
          <SystemicEventModal
            event={current.pendingSystemicEvent}
            onResolve={handleResolveSystemicEvent}
          />
        )}

      {/* IMF Audit & Waiver Modal takes priority over Treasury Auction and Rating Modals so modals never overlap */}
      {!current.pendingCrisisRoom &&
        !current.pendingBankingStress &&
        !current.pendingCashCrisis &&
        !current.pendingCabinetArbitration &&
        !current.pendingSystemicEvent &&
        session.pendingImfAudit &&
        !isMandateEnded && (
          <ImfAuditModal
            audit={session.pendingImfAudit}
            onDecide={handleImfAuditDecision}
          />
        )}

      {!current.pendingCashCrisis &&
        !current.pendingCabinetArbitration &&
        !current.pendingSystemicEvent &&
        !session.pendingImfAudit &&
        session.pendingAuction &&
        !isMandateEnded && (
          <TreasuryAuctionModal
            auction={session.pendingAuction}
            onDecide={handleTreasuryAuctionDecision}
          />
        )}

      {!current.pendingCashCrisis &&
        !current.pendingCabinetArbitration &&
        !current.pendingSystemicEvent &&
        !session.pendingImfAudit &&
        !session.pendingAuction &&
        session.pendingProfitDistribution &&
        !isMandateEnded && (
          <ProfitDistributionModal
            event={session.pendingProfitDistribution}
            onDecide={handleProfitDistributionChoice}
          />
        )}

      {/* Fase 2 (Quincena 2): Mid-Month Market Pulse & Single Tactical Bullet */}
      {!hasMandatoryEventModal &&
        !activeNegotiationTable &&
        pendingQuincenaTwo &&
        !isMandateEnded && (
          <QuincenaTwoDeskModal
            pulse={pendingQuincenaTwo}
            selectedBullet={selectedTacticalBullet}
            onSelectBullet={setSelectedTacticalBullet}
            onConfirmCloseMonth={() => void handleExecuteTurn(selectedTacticalBullet)}
            isEvaluating={isEvaluating}
          />
        )}

      {/* Dynamic "Toma y Daca" Negotiation Table Modal */}
      {!hasMandatoryEventModal &&
        !pendingQuincenaTwo &&
        activeNegotiationTable &&
        !isMandateEnded && (
          <NegotiationTableModal
            table={activeNegotiationTable}
            onUpdateRedLine={handleUpdateNegotiationRedLine}
            onSwitchActor={handleSwitchNegotiationActor}
            onSubmitNegotiation={handleSubmitNegotiation}
            onCancel={() => setActiveNegotiationTable(null)}
          />
        )}

      {showRatingModal && (
        <SemestralRatingModal
          report={activeRatingModalReport}
          currentRating={activeCreditRating}
          currentMonth={current.month}
          geopolitics={current.geopolitics}
          isNewReview={Boolean(session.pendingRatingReport)}
          onClose={() => {
            if (session.pendingRatingReport) {
              setSession((prev) => (prev ? { ...prev, pendingRatingReport: null } : prev));
            }
            setIsRatingInspectorOpen(false);
          }}
        />
      )}

      {showStaffReportModal && activeStaffReport && (
        <QuarterlyStaffReportModal
          report={activeStaffReport}
          isNewReview={Boolean(session.pendingStaffReport)}
          onClose={() => {
            if (session.pendingStaffReport) {
              setSession((prev) => (prev ? { ...prev, pendingStaffReport: null } : prev));
            }
            setIsStaffReportInspectorOpen(false);
          }}
        />
      )}

      {(isMandateEnded || isSandboxReportOpen) && (
        <MandateOutcomeModal
          assessment={currentAssessment}
          scenarioName={scenario.name}
          competitiveSeed={session.competitiveSeed}
          initialState={scenario.initialState}
          finalState={current}
          mandateHistory={session.history}
          turnLogs={session.turnLogs}
          turnsPlayed={durationMonths}
          totalScore={mandateTotalScore}
          autopilotComparison={autopilotComparison}
          finalReport={finalReport}
          isLoadingReport={isLoadingReport}
          reportError={reportError}
          isSandboxPreview={session.gameMode === 'sandbox' && isSandboxReportOpen && !isMandateEnded}
          onClosePreview={() => setIsSandboxReportOpen(false)}
          onOpenBulletin={() => setIsBulletinOpen(true)}
          onAcceptReelection={handleAcceptReelection}
          onRetryReport={() =>
            void fetchFinalReport(session, currentAssessment.title, currentAssessment.outcome)
          }
          onRestartScenario={handleRestartCurrentMandate}
          onChangeScenario={handleResetToMenu}
        />
      )}

      {isBulletinOpen && (
        <TechnicalBulletinModal
          scenarioName={scenario.name}
          gameMode={session.gameMode}
          initialState={scenario.initialState}
          currentState={current}
          history={session.history}
          milestones={session.milestones}
          assessment={currentAssessment}
          onClose={() => setIsBulletinOpen(false)}
        />
      )}
    </div>
  );
}
