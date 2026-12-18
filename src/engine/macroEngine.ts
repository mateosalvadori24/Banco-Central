import {
  advanceMandateDateLabel,
  computeAnnualInflation,
  formatMandateDate,
  getScenarioConfigById,
  SCENARIOS,
  tnaToTem,
  TOTAL_MANDATE_MONTHS,
} from '../simulation/scenarios';
import {
  computeBaseMoneyFactorEntry,
  createCrisisRoomEvent,
  evaluateGovernanceTurnEffects,
  evaluateNormativaComATurn,
  maybeTriggerCrisisRoomEvent,
  normalizeGovernanceState,
  normalizeNormativaComA,
} from './etapa6Engine';
import {
  evaluateArcaFxAuditTurn,
  evaluateCrowdingOutTurn,
  evaluateInstitutionalCapitalTurn,
  evaluateMicrostructureTurn,
  evaluateProvincialQuasiCurrencyTurn,
  generateOffTheRecordIntel,
  normalizeArcaFxAudit,
  normalizeCrowdingOut,
  normalizeInstitutionalCapital,
  normalizeMicrostructure,
  normalizeProvincialQuasiCurrency,
} from './etapa7Engine';
import {
  appendMonetaryLagEntry,
  evaluateMonetaryLagEffects,
  normalizeMonetaryLagPipeline,
} from './etapa8Engine';
import {
  computeAiBcraNormativaComA,
  computeAiBcraPolicy,
  evaluateEconomyMinisterTurn,
  normalizeMinisterModeState,
} from './aiCounterpart';
import { applyCongressSeatShift } from './etapa10MinisterEngine';
import { advanceSefycCooldowns, normalizeSefycState } from './jurisdictionEngine';
import {
  evaluateCabinetAndPresidencyTurn,
  evaluateGeopoliticsAndCarryTradeTurn,
  evaluateMicroStreetAndSectoralConflictsTurn,
  normalizeCabinetDynamicsState,
  normalizeGeopoliticsState,
  normalizeMicroStreetState,
} from './finalExpansionEngine';
import {
  createInitialStructuralMechanics,
  evaluateStructuralMechanicsTurn,
  normalizeStructuralMechanicsState,
  resolvePutsExecutionChoice,
} from './structuralMechanicsEngine';
import {
  createInitialStructuralWave2,
  dissolveFiduciaryTrustFund,
  evaluateStructuralWave2Turn,
  normalizeStructuralWave2State,
  shiftWave2CongressSupport,
  TRUST_FUND_CATALOG,
  TRUST_FUND_LIST,
} from './structuralWave2Engine';
import {
  createInitialStructuralWave3,
  evaluateStructuralWave3Turn,
  normalizeStructuralWave3State,
  privatizeStateEnterprise,
  resolveProvincialDebtDilemma,
  sanitizeStateEnterprise,
  STATE_ENTERPRISE_CATALOG,
  STATE_ENTERPRISE_LIST,
} from './structuralWave3Engine';
import {
  createInitialStructuralWave4,
  enactObrasSocialesDeregulation,
  ENERGY_PIPELINE_SPECS,
  evaluateStructuralWave4Turn,
  isArgentineWinterMonth,
  launchEnergyPipelineScheme,
  negotiateCiadiSettlementTranche,
  normalizeStructuralWave4State,
} from './structuralWave4Engine';
import {
  ARGENTINA_BASELINE_GDP_USD_B,
  ARGENTINA_POPULATION_MILLIONS,
  IBIF_POTENTIAL_THRESHOLD_PCT,
  UCII_OVERHEATING_THRESHOLD_PCT,
  classifyGdpTrajectory,
  computeConsolidatedPublicDebtUsdB,
  computeFiscalResultGdpPct,
  computeStatisticalCarryoverPct,
  createInitialNationalAccounts,
  evaluateNationalAccountsTurn,
  getInitialBaselinePbiUsdB,
  normalizeNationalAccountsState,
} from './nationalAccountsEngine';
import {
  buildCutMaturityCalendar6m,
  createInitialTemporalCashState,
  enqueueStructuralDelayedEffects,
  evaluateTemporalCashTurn,
  FLOATING_DEBT_EXPLOSION_DELAY_TURNS,
  formatSimMonthDateLabel,
  getCalendarMonthNumber,
  INDEC_LEAK_COUNTRY_RISK_BPS,
  INDEC_LEAK_CREDIBILITY_PENALTY,
  INDEC_LEAK_IMF_FREEZE_TURNS,
  interveneIndecMethodology,
  isUsdBondPeakMonth,
  normalizeTemporalCashState,
  resolveCashCrisisChoice,
  STATISTICAL_FOG_MARGIN_PCT,
} from './temporalCashEngine';
import {
  applyTacticalBulletToSnapshot,
  COMPENSATION_CHIP_META,
  createInitialCounterpartRivalry,
  createNegotiationTable,
  deriveCounterpartDoctrine,
  DOCTRINE_LABELS,
  evaluateCounterpartRivalryTurn,
  evaluateMidMonthQuincena1,
  NEGOTIATION_ACTOR_LABELS,
  normalizeCounterpartRivalryState,
  previewNegotiationOutcome,
  resolveCabinetArbitrationChoice,
  resolveNegotiationTable,
  TACTICAL_BULLET_CATALOG,
} from './institutionalNegotiationEngine';
import {
  computeDynamicEventProbability,
  createInitialEventDirectorState,
  createSeededEventRng,
  evaluateEventDirectorTurn,
  EVENTS_POOL_32,
  EVENTS_POOL_COUNT,
  EVENTS_POOL_FOLLOWUPS,
  EVENTS_POOL_THEMATIC_GROUPS,
  generateRandomWorldSeed,
  getSystemicEventDefinitionById,
  hashEventSeed,
  normalizeEventDirectorState,
  resolveSystemicEventChoice,
  rollHiddenWorldMutators,
  SYSTEMIC_EVENT_CATEGORY_LABELS,
  SYSTEMIC_EVENTS_CATALOG,
} from './events';
export {
  ARGENTINA_BASELINE_GDP_USD_B,
  ARGENTINA_POPULATION_MILLIONS,
  COMPENSATION_CHIP_META,
  DOCTRINE_LABELS,
  ENERGY_PIPELINE_SPECS,
  EVENTS_POOL_32,
  EVENTS_POOL_COUNT,
  EVENTS_POOL_FOLLOWUPS,
  EVENTS_POOL_THEMATIC_GROUPS,
  FLOATING_DEBT_EXPLOSION_DELAY_TURNS,
  IBIF_POTENTIAL_THRESHOLD_PCT,
  INDEC_LEAK_COUNTRY_RISK_BPS,
  INDEC_LEAK_CREDIBILITY_PENALTY,
  INDEC_LEAK_IMF_FREEZE_TURNS,
  NEGOTIATION_ACTOR_LABELS,
  STATISTICAL_FOG_MARGIN_PCT,
  SYSTEMIC_EVENT_CATEGORY_LABELS,
  SYSTEMIC_EVENTS_CATALOG,
  TACTICAL_BULLET_CATALOG,
  UCII_OVERHEATING_THRESHOLD_PCT,
  applyTacticalBulletToSnapshot,
  buildCutMaturityCalendar6m,
  classifyGdpTrajectory,
  computeConsolidatedPublicDebtUsdB,
  computeDynamicEventProbability,
  computeFiscalResultGdpPct,
  computeStatisticalCarryoverPct,
  createInitialCounterpartRivalry,
  createInitialEventDirectorState,
  createInitialNationalAccounts,
  createInitialStructuralMechanics,
  createInitialStructuralWave2,
  createInitialStructuralWave3,
  createInitialStructuralWave4,
  createInitialTemporalCashState,
  createNegotiationTable,
  createSeededEventRng,
  deriveCounterpartDoctrine,
  dissolveFiduciaryTrustFund,
  enactObrasSocialesDeregulation,
  enqueueStructuralDelayedEffects,
  evaluateCounterpartRivalryTurn,
  evaluateEventDirectorTurn,
  evaluateMidMonthQuincena1,
  evaluateNationalAccountsTurn,
  evaluateStructuralMechanicsTurn,
  evaluateStructuralWave2Turn,
  evaluateStructuralWave3Turn,
  evaluateStructuralWave4Turn,
  evaluateTemporalCashTurn,
  formatSimMonthDateLabel,
  generateRandomWorldSeed,
  getCalendarMonthNumber,
  getInitialBaselinePbiUsdB,
  getSystemicEventDefinitionById,
  hashEventSeed,
  interveneIndecMethodology,
  isArgentineWinterMonth,
  isUsdBondPeakMonth,
  launchEnergyPipelineScheme,
  negotiateCiadiSettlementTranche,
  normalizeCounterpartRivalryState,
  normalizeEventDirectorState,
  normalizeNationalAccountsState,
  normalizeStructuralMechanicsState,
  normalizeStructuralWave2State,
  normalizeStructuralWave3State,
  normalizeStructuralWave4State,
  normalizeTemporalCashState,
  previewNegotiationOutcome,
  privatizeStateEnterprise,
  resolveCabinetArbitrationChoice,
  resolveCashCrisisChoice,
  resolveNegotiationTable,
  resolveProvincialDebtDilemma,
  resolvePutsExecutionChoice,
  resolveSystemicEventChoice,
  rollHiddenWorldMutators,
  sanitizeStateEnterprise,
  STATE_ENTERPRISE_CATALOG,
  STATE_ENTERPRISE_LIST,
  TRUST_FUND_CATALOG,
  TRUST_FUND_LIST,
};
import type {
  ActiveBlackSwanEvent,
  ActiveFiscalPact,
  AgencyCommentary,
  AutopilotComparisonResult,
  BankingStressChoice,
  BankingStressEvent,
  BcraIdentityId,
  BilateralSmlBrazilState,
  BimonetarismState,
  BlackSwanEventId,
  CapitalMarketsSnapshot,
  CepoLayers,
  CerIssuanceSharePct,
  ChinaSwapFreeUseState,
  CityLeakChoice,
  CityLeakDenialCommitment,
  CityLeakEvent,
  CityLeakType,
  CityThermometerMetrics,
  CommunicationRequirement,
  CongressionalBalanceState,
  CreditRatingAction,
  CreditRatingGrade,
  CreditRatingOutlook,
  CreditRatingState,
  CrisisRoomScenarioId,
  DebtMicrostructureState,
  DebtSwapIndexation,
  DynamicPresidentTrait,
  DynamicPresidentTraitId,
  EconomicShock,
  EconomyMinisterState,
  ElectionOutcome,
  ElectoralCycleState,
  EquityLivePreview,
  EquityQuote,
  EquityTicker,
  ExchangeRegime,
  ExportBlendScheme,
  ExportDollarState,
  FactorContribution,
  FiscalPactType,
  FiscalProgramId,
  FxBandDefenseMode,
  FxBandWidthPct,
  GameMode,
  GlobalContextState,
  GoldOperationAction,
  GoldOperationsState,
  HistoricalCrisisId,
  ImfAuditChoice,
  ImfAuditEvent,
  ImfCorrectiveMeasure,
  InvestorRoadshowState,
  LegacyScenarioId,
  LegislativeAgendaEvent,
  LegislativeBillType,
  LegislativeDefenseChoice,
  LiquidityAgreement,
  MacroSnapshot,
  ManagementStyleBadge,
  ManagementStyleId,
  MandateAchievement,
  MandateAssessment,
  MarketEvaluation,
  MarketMemoryState,
  MaturityWallState,
  Milestone,
  MilestoneCategory,
  MilestoneSnapshotSummary,
  MinisterPresidentSynergy,
  MinisterProfile,
  MultilateralCreditState,
  MultilateralInstitutionId,
  NominalAnchorRegime,
  NominalAnchorState,
  PgnmLimitPct,
  PlayerRole,
  PolicyDecision,
  PoliticalPartyId,
  PoliticalPartyState,
  WorldSeedMutators,
  PresidentArchetypeId,
  PresidentArchetypeSpec,
  PresidentTraitTreeState,
  PressRoomQuestion,
  PreventiveRiskSemaphore,
  ProceduralScenarioMeta,
  ProfitDistributionChoice,
  ProfitDistributionEvent,
  RateCorridorMetrics,
  RealMinisterId,
  RealSolvencyMetrics,
  RoadshowSpeechTone,
  RofexContract,
  RofexInterventionLevel,
  SandboxShockId,
  SandboxShockPreset,
  ScenarioConfig,
  ScenarioDifficultyId,
  ScenarioId,
  ScenarioProblemFocus,
  ScenarioStartMode,
  SeasonalCycleStatus,
  SectorMessages,
  SectorRelations,
  SemestralRatingReport,
  ShortChallengeId,
  SovereignBuybackSource,
  SterilizationAuctionStrategy,
  StockTrendStance,
  StressTestParams,
  StressTestResult,
  SwapTrancheId,
  SwapTrancheSpec,
  Term90DayBonusPct,
  TermBonusTenorDays,
  TraitLevel,
  TreasuryAuctionChoice,
  TreasuryAuctionEvent,
  TreasurySurplusAllocation,
  TurnLogEntry,
  TurnOutcomeBreakdown,
  UnionTariffState,
  UtilityTariffPace,
  VictoryTargetsConfig,
  WageNegotiationFrequency,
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
export const MAX_POLICY_RATE_TNA = 1000;
export const MIN_TARGET_REAL_SPREAD_PP = -10;
export const MAX_TARGET_REAL_SPREAD_PP = 25;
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
  'regional-basket': {
    label: 'Canasta Regional Ponderada',
    shortLabel: 'Canasta Reg.',
    ruleSummary: 'Referencia ponderada USD / BRL / EUR-CNY para estabilizar competitividad bilateral.',
    bonusSummary: 'Amortigua 45% el golpe de devaluaciones de Brasil sobre el ITCRM y suaviza el atraso cambiario.',
    riskSummary: 'Anclaje más flexible frente al dólar en corridas financieras locales.',
  },
};

export interface FiscalProgramSpec {
  id: FiscalProgramId;
  label: string;
  shortLabel: string;
  ruleSummary: string;
  bonusSummary: string;
  riskSummary: string;
  mappedAnchor: NominalAnchorRegime;
}

export const FISCAL_PROGRAM_META: Record<FiscalProgramId, FiscalProgramSpec> = {
  'deficit-zero': {
    id: 'deficit-zero',
    label: 'Déficit Cero Innegociable',
    shortLabel: 'Déficit Cero',
    ruleSummary: 'Prioriza superávit financiero mensual, emisión cero y desplome del Riesgo País.',
    bonusSummary: '+Rollover, menor sobretasa en LECAPs y sintonía plena con un BCRA ortodoxo.',
    riskSummary: 'Recorte rápido de obra pública y subsidios exige contener tensión social y federal.',
    mappedAnchor: 'monetary-aggregates',
  },
  'gradual-consolidation': {
    id: 'gradual-consolidation',
    label: 'Consolidación Gradual',
    shortLabel: 'Gradualismo',
    ruleSummary: 'Convergencia fiscal escalonada con foco en paritarias ordenadas, rollover CER/LECAP y gobernabilidad.',
    bonusSummary: 'Preserva respaldo legislativo inicial y amortigua caídas bruscas en salario real.',
    riskSummary: 'Mayor exigencia de financiamiento en mercado hasta alcanzar el equilibrio primario.',
    mappedAnchor: 'inflation-targeting',
  },
  'deregulation-openness': {
    id: 'deregulation-openness',
    label: 'Shock Desregulador y Apertura',
    shortLabel: 'Desregulación',
    ruleSummary: 'Reformas estructurales, desburocratización, baja de impuestos distorsivos e incentivos RIGI.',
    bonusSummary: 'Acelera inversión energética/minera, exportaciones y compresión estructural de costos.',
    riskSummary: 'Fuerte fricción inicial con gremios, provincias e industrias protegidas.',
    mappedAnchor: 'fx-bands',
  },
  'productive-reactivation': {
    id: 'productive-reactivation',
    label: 'Reactivación Productiva',
    shortLabel: 'Reactivación',
    ruleSummary: 'Prioriza crédito productivo, alivio impositivo al consumo y obras estratégicas en provincias.',
    bonusSummary: 'Sostiene actividad por encima de 95 pts y fortalece acuerdos con gobernadores.',
    riskSummary: 'Menor margen fiscal ante shocks externos y mayor presión sobre el rollover de deuda.',
    mappedAnchor: 'regional-basket',
  },
};

export const FISCAL_PROGRAM_ORDER: FiscalProgramId[] = [
  'deficit-zero',
  'gradual-consolidation',
  'deregulation-openness',
  'productive-reactivation',
];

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

export function temToTna(tem: number): number {
  return Math.round(safeClamp((safeFinite(tem, 3) * 365) / 30, 10, MAX_POLICY_RATE_TNA, 50));
}

export function computeTnaForRealSpread(
  remInflation3m: number,
  targetRealSpreadPp: number
): number {
  const safeSpread = safeClamp(
    targetRealSpreadPp,
    MIN_TARGET_REAL_SPREAD_PP,
    MAX_TARGET_REAL_SPREAD_PP,
    2
  );
  const targetTem = Math.max(0.85, safeClamp(remInflation3m, 0.2, 85, 3) + safeSpread);
  return temToTna(targetTem);
}

export function resolveEffectivePassiveRateTna(
  policy: Pick<PolicyDecision, 'policyRateTna' | 'rateCorridorMode' | 'targetRealSpreadPp'>,
  snapshot: Pick<MacroSnapshot, 'policyRateTna' | 'remInflation3m'>
): number {
  if (policy.rateCorridorMode === 'real-rate-target' && policy.targetRealSpreadPp !== undefined) {
    return computeTnaForRealSpread(snapshot.remInflation3m, policy.targetRealSpreadPp);
  }
  return Math.round(safeClamp(policy.policyRateTna, 10, MAX_POLICY_RATE_TNA, snapshot.policyRateTna));
}

export const TERM_90_DAY_BONUS_OPTIONS: readonly Term90DayBonusPct[] = [0, 5, 10, 15];

export const TERM_BONUS_TENOR_OPTIONS: readonly TermBonusTenorDays[] = [30, 90, 180];

export const PGNM_LIMIT_OPTIONS: readonly PgnmLimitPct[] = [0, 10, 20, 30];

export interface ExportBlendSpec {
  id: ExportBlendScheme;
  label: string;
  shortLabel: string;
  officialShare: number;
  cclShare: number;
  reserveDeltaUsdM: number;
  officialPurchaseUsdM: number;
  gapReliefPp: number;
  exportersDelta: number;
}

export const EXPORT_BLEND_SPECS: Record<ExportBlendScheme, ExportBlendSpec> = {
  '100-0': {
    id: '100-0',
    label: '100% Oficial',
    shortLabel: '100% Of.',
    officialShare: 1.0,
    cclShare: 0.0,
    reserveDeltaUsdM: 0,
    officialPurchaseUsdM: 0,
    gapReliefPp: 0,
    exportersDelta: 0,
  },
  '80-20': {
    id: '80-20',
    label: '80/20 Oficial/CCL',
    shortLabel: '80 / 20',
    officialShare: 0.8,
    cclShare: 0.2,
    reserveDeltaUsdM: 380,
    officialPurchaseUsdM: 380,
    gapReliefPp: 3.0,
    exportersDelta: 3,
  },
  '70-30': {
    id: '70-30',
    label: '70/30 Oficial/CCL',
    shortLabel: '70 / 30',
    officialShare: 0.7,
    cclShare: 0.3,
    reserveDeltaUsdM: 240,
    officialPurchaseUsdM: 240,
    gapReliefPp: 5.2,
    exportersDelta: 5,
  },
  '50-50': {
    id: '50-50',
    label: '50/50 Oficial/CCL',
    shortLabel: '50 / 50',
    officialShare: 0.5,
    cclShare: 0.5,
    reserveDeltaUsdM: -180,
    officialPurchaseUsdM: 0,
    gapReliefPp: 8.5,
    exportersDelta: 7,
  },
};

export function normalizeTerm90DayBonusPct(value: unknown): Term90DayBonusPct {
  return value === 5 || value === 10 || value === 15 ? value : 0;
}

export function normalizeTermBonusTenorDays(value: unknown): TermBonusTenorDays {
  return value === 30 || value === 180 ? value : 90;
}

export function normalizeExportBlendScheme(value: unknown): ExportBlendScheme {
  return value === '80-20' || value === '70-30' || value === '50-50' ? value : '100-0';
}

export function normalizePgnmLimitPct(value: unknown): PgnmLimitPct {
  return value === 0 || value === 10 || value === 30 ? value : 20;
}

export const PRODUCTIVE_CREDIT_QUOTA_OPTIONS = [0, 5, 10, 15] as const;

export function normalizeProductiveCreditQuotaPct(value: unknown): 0 | 5 | 10 | 15 {
  return value === 5 || value === 10 || value === 15 ? value : 0;
}

export function normalizeFxBandWidthPct(value: unknown): FxBandWidthPct {
  return value === 5 || value === 10 || value === 15 || value === 25 || value === 30 ? value : 10;
}

export function normalizeFxBandDefenseMode(value: unknown): FxBandDefenseMode {
  return value === 'cap-400m' || value === 'informative-band' || value === 'no-spot'
    ? value
    : 'full-defense';
}

export interface DifferentiatedEncajeResolution {
  usingDifferentiated: boolean;
  sightPct: number;
  termPct: number;
  usdPct: number;
  bondIntegrationPct: number;
  productiveCreditQuotaPct: 0 | 5 | 10 | 15;
  compositeEncajePct: number;
  effectiveLiquidityEncajePct: number;
  usdEncajeTargetUsdM: number;
  activityReliefRatio: number;
  productiveCreditBaseBoost: number;
  productiveCreditLeakagePp: number;
  productiveCreditMinistryDelta: number;
  usdEncajeBanksDelta: number;
  bondIntegrationBanksDelta: number;
  bondIntegrationMinistryDelta: number;
}

export function computeCompositeEncajeFromParts(
  sightPct: number,
  termPct: number,
  usdPct: number,
  bondIntegrationPct = 0
): number {
  const safeSight = safeClamp(sightPct, 10, 70, 30);
  const safeTerm = safeClamp(termPct, 5, 50, 18);
  const safeUsd = safeClamp(usdPct, 10, 60, 25);
  const safeBond = safeClamp(bondIntegrationPct, 0, 40, 0);
  const effectiveTermPeso = safeTerm * (1 - (safeBond / 100) * 0.55);
  return Math.round(safeClamp(0.55 * safeSight + 0.35 * effectiveTermPeso + 0.1 * safeUsd, 5, 60, 25));
}

export function resolveDifferentiatedEncajeMetrics(
  policy: Pick<
    PolicyDecision,
    | 'reserveRequirementPct'
    | 'encajePesoSightPct'
    | 'encajePesoTermPct'
    | 'encajeUsdPct'
    | 'termEncajeBondIntegrationPct'
    | 'productiveCreditQuotaPct'
  >,
  current: Pick<
    MacroSnapshot,
    | 'reserveRequirementPct'
    | 'encajePesoSightPct'
    | 'encajePesoTermPct'
    | 'encajeUsdPct'
    | 'termEncajeBondIntegrationPct'
    | 'productiveCreditQuotaPct'
  >
): DifferentiatedEncajeResolution {
  const usingDifferentiated =
    policy.encajePesoSightPct !== undefined ||
    policy.encajePesoTermPct !== undefined ||
    policy.encajeUsdPct !== undefined;

  const bondIntegrationPct = Math.round(
    safeClamp(
      policy.termEncajeBondIntegrationPct ?? current.termEncajeBondIntegrationPct ?? 0,
      0,
      40,
      0
    )
  );
  const productiveCreditQuotaPct = normalizeProductiveCreditQuotaPct(
    policy.productiveCreditQuotaPct ?? current.productiveCreditQuotaPct ?? 0
  );

  const fallbackLegacyComposite = Math.round(
    safeClamp(policy.reserveRequirementPct, 5, 60, current.reserveRequirementPct)
  );
  const sightPct = Math.round(
    safeClamp(
      policy.encajePesoSightPct ??
        current.encajePesoSightPct ??
        Math.round(fallbackLegacyComposite * 1.15),
      10,
      70,
      30
    )
  );
  const termPct = Math.round(
    safeClamp(
      policy.encajePesoTermPct ??
        current.encajePesoTermPct ??
        Math.round(fallbackLegacyComposite * 0.72),
      5,
      50,
      18
    )
  );
  const usdPct = Math.round(
    safeClamp(policy.encajeUsdPct ?? current.encajeUsdPct ?? 25, 10, 60, 25)
  );

  const compositeEncajePct = usingDifferentiated
    ? computeCompositeEncajeFromParts(sightPct, termPct, usdPct, bondIntegrationPct)
    : fallbackLegacyComposite;

  const creditEncajeDeductionPct = productiveCreditQuotaPct * 0.35;
  const effectiveLiquidityEncajePct = round1(
    safeClamp(compositeEncajePct - creditEncajeDeductionPct, 5, 60, compositeEncajePct)
  );
  const usdEncajeTargetUsdM = Math.round(
    safeClamp(BASE_USD_ENCAJES_USD_M * (0.75 + usdPct / 100), 4500, 13000, BASE_USD_ENCAJES_USD_M)
  );

  return {
    usingDifferentiated,
    sightPct,
    termPct,
    usdPct,
    bondIntegrationPct,
    productiveCreditQuotaPct,
    compositeEncajePct,
    effectiveLiquidityEncajePct,
    usdEncajeTargetUsdM,
    activityReliefRatio: round2((productiveCreditQuotaPct / 15) * 0.45),
    productiveCreditBaseBoost: round2(productiveCreditQuotaPct * 0.015),
    productiveCreditLeakagePp: round2((productiveCreditQuotaPct / 100) * 1.8),
    productiveCreditMinistryDelta:
      productiveCreditQuotaPct >= 10 ? 2 : productiveCreditQuotaPct === 5 ? 1 : 0,
    usdEncajeBanksDelta: usdPct >= 32 ? 2 : usdPct <= 14 ? -1 : 0,
    bondIntegrationBanksDelta: bondIntegrationPct >= 30 ? -1 : 0,
    bondIntegrationMinistryDelta: bondIntegrationPct >= 20 ? 1 : 0,
  };
}

export const SWAP_TRANCHE_CATALOG: SwapTrancheSpec[] = [
  {
    id: 'pboc-tranche-1',
    name: 'Tramo Swap China (PBOC)',
    counterparty: 'Banco Popular de China',
    notionalUsdM: 2500,
    monthlyInterestUsdM: 18,
    annualRatePct: 8.6,
    credibilityMin: 0,
    summary: 'Activa liquidez externa en Reservas Brutas (+USD 2.500M) sin condicionalidad fiscal.',
  },
  {
    id: 'bis-repo-line',
    name: 'Línea Repo Basilea (BIS)',
    counterparty: 'Bank for International Settlements',
    notionalUsdM: 1500,
    monthlyInterestUsdM: 10,
    annualRatePct: 8.0,
    credibilityMin: 30,
    summary: 'Facilidad contingente de bancos centrales (+USD 1.500M Brutas); exige Credibilidad ≥ 30%.',
  },
  {
    id: 'caf-bridge',
    name: 'Puente Liquidez CAF',
    counterparty: 'Banco de Desarrollo CAF',
    notionalUsdM: 1000,
    monthlyInterestUsdM: 6,
    annualRatePct: 7.2,
    credibilityMin: 20,
    summary: 'Desembolso puente regional (+USD 1.000M Brutas) para amortiguar tensión de encajes.',
  },
];

export function getDefaultLetrasIntransferiblesUsdM(scenarioId?: ScenarioId): number {
  switch (scenarioId) {
    case 'herencia-critica':
    case 'silla-caliente':
    case 'colapso-sistemico':
      return 38000;
    case 'atraso-elecciones':
      return 28000;
    case 'estabilizacion-fragil':
    case 'super-ciclo-commodities':
      return 20000;
    case 'caja-conversion':
      return 12000;
    case 'estabilizacion-ordenada':
    case 'equilibrio-fragil':
      return 15000;
    default:
      return 24000;
  }
}

export function getDefaultCommercialDebtStockUsdB(
  scenarioId: ScenarioId | undefined,
  activeCepoLayersCount: number
): number {
  switch (scenarioId) {
    case 'herencia-critica':
    case 'silla-caliente':
    case 'colapso-sistemico':
      return 38.0;
    case 'atraso-elecciones':
      return 24.0;
    case 'super-ciclo-commodities':
      return 16.0;
    case 'estabilizacion-fragil':
    case 'estabilizacion-ordenada':
    case 'equilibrio-fragil':
      return 12.0;
    case 'caja-conversion':
      return 8.0;
    default:
      return activeCepoLayersCount === 0 ? 6.0 : 22.0;
  }
}

export function computeBcraRealSolvency(
  snapshot: Pick<
    MacroSnapshot,
    | 'netReservesUsdM'
    | 'usdDepositEncajesUsdM'
    | 'activeSwapsUsdM'
    | 'monetaryBaseTrn'
    | 'remuneratedLiabilitiesTrn'
    | 'officialFx'
    | 'boprealLiabilityUsdM'
    | 'letrasIntransferiblesUsdM'
    | 'scenarioId'
  >,
  activeRofexContracts: RofexContract[] = []
): RealSolvencyMetrics {
  const netReservesUsdM = Math.round(safeFinite(snapshot.netReservesUsdM, 0));
  const usdEncajesUsdM = Math.round(
    safeClamp(snapshot.usdDepositEncajesUsdM ?? BASE_USD_ENCAJES_USD_M, 2000, 14000, BASE_USD_ENCAJES_USD_M)
  );
  const activeSwapsUsdM = Math.round(safeClamp(snapshot.activeSwapsUsdM ?? 1500, 0, 25000, 1500));
  const grossReservesUsdM = Math.max(0, Math.round(netReservesUsdM + usdEncajesUsdM + activeSwapsUsdM));
  const letrasIntransferiblesUsdM = Math.round(
    safeClamp(
      snapshot.letrasIntransferiblesUsdM ?? getDefaultLetrasIntransferiblesUsdM(snapshot.scenarioId),
      0,
      90000,
      24000
    )
  );
  const letrasRecoverableUsdM = Math.round(letrasIntransferiblesUsdM * 0.25);
  const safeFx = Math.max(0.5, safeFinite(snapshot.officialFx, 900));
  const totalPesosTrn =
    safeClamp(snapshot.monetaryBaseTrn, 1, 5000, 15) +
    safeClamp(snapshot.remuneratedLiabilitiesTrn, 0.1, 10000, 15);
  const monetaryLiabilitiesUsdM = Math.round((totalPesosTrn * 1_000_000) / safeFx);
  const openRofexNotionalUsdM = Math.round(
    activeRofexContracts.reduce((sum, c) => sum + Math.max(0, safeFinite(c.notionalUsdM, 0)), 0)
  );
  const futuresExposureUsdM = Math.round(openRofexNotionalUsdM * 0.22);
  const boprealLiabilityUsdM = Math.round(safeClamp(snapshot.boprealLiabilityUsdM ?? 0, 0, 50000, 0));

  const totalRealAssetsUsdM = Math.max(0, netReservesUsdM) + letrasRecoverableUsdM;
  const totalLiabilitiesUsdM =
    monetaryLiabilitiesUsdM +
    Math.max(0, -netReservesUsdM) +
    futuresExposureUsdM +
    boprealLiabilityUsdM +
    activeSwapsUsdM;
  const realNetWorthUsdM = Math.round(totalRealAssetsUsdM - totalLiabilitiesUsdM);
  const solvencyRatioPct = round1(
    safeClamp((totalRealAssetsUsdM / Math.max(500, totalLiabilitiesUsdM)) * 100, 0, 250, 25)
  );

  const gradeLabel: RealSolvencyMetrics['gradeLabel'] =
    solvencyRatioPct >= 75
      ? 'Solvente'
      : solvencyRatioPct >= 45
        ? 'Equilibrado'
        : solvencyRatioPct >= 22
          ? 'Frágil'
          : 'Insolvencia Técnica';
  const tone: RealSolvencyMetrics['tone'] =
    solvencyRatioPct >= 45 ? 'positive' : solvencyRatioPct >= 22 ? 'warning' : 'critical';

  return {
    solvencyRatioPct,
    realNetWorthUsdM,
    grossReservesUsdM,
    netReservesUsdM,
    letrasIntransferiblesUsdM,
    letrasRecoverableUsdM,
    monetaryLiabilitiesUsdM,
    openRofexNotionalUsdM,
    futuresExposureUsdM,
    boprealLiabilityUsdM,
    activeSwapsUsdM,
    gradeLabel,
    tone,
  };
}

export interface ConditionalFxBuyStatus {
  enabled: boolean;
  quotaUsdM: number;
  unlimited: boolean;
  isFxBandsRegime: boolean;
  fxGapOk: boolean;
  inLowerBandThird: boolean;
  lowerThirdCeilingFx: number | null;
  triggered: boolean;
  executedUsdM: number;
  reason: string;
}

export function computeConditionalFxBuyStatus(
  snap: Pick<MacroSnapshot, 'fxGap' | 'officialFx' | 'nominalAnchor'>,
  policy: Pick<PolicyDecision, 'conditionalBuyEnabled' | 'conditionalBuyQuotaUsdM' | 'conditionalBuyUnlimited'>
): ConditionalFxBuyStatus {
  const enabled = Boolean(policy.conditionalBuyEnabled);
  const unlimited = Boolean(policy.conditionalBuyUnlimited);
  const quotaUsdM = Math.round(safeClamp(policy.conditionalBuyQuotaUsdM ?? 500, 0, 2000, 500));
  const anchor = snap.nominalAnchor;
  const isFxBandsRegime = anchor?.regime === 'fx-bands';
  const fxGapOk = snap.fxGap < 15;
  const lowerThirdCeilingFx = isFxBandsRegime
    ? roundFx(anchor.bandFloorFx + (anchor.bandCeilingFx - anchor.bandFloorFx) / 3)
    : null;
  const inLowerBandThird =
    isFxBandsRegime && lowerThirdCeilingFx !== null ? snap.officialFx <= lowerThirdCeilingFx : false;
  const unlimitedMarketSurplusUsdM = Math.round(
    safeClamp(850 + Math.max(0, 15 - snap.fxGap) * 80, 850, 2200, 1200)
  );
  const effectiveQuotaUsdM = unlimited ? unlimitedMarketSurplusUsdM : quotaUsdM;
  const triggered = enabled && effectiveQuotaUsdM > 0 && isFxBandsRegime && fxGapOk && inLowerBandThird;
  const executedUsdM = triggered ? effectiveQuotaUsdM : 0;

  let reason = 'Desactivado';
  if (enabled) {
    if (!isFxBandsRegime) {
      reason = 'Requiere ancla Bandas FX activa';
    } else if (!fxGapOk && !inLowerBandThird) {
      reason = `En espera: brecha ≥15% y dólar sobre tercio inferior ($${formatFx(lowerThirdCeilingFx ?? 0)})`;
    } else if (!fxGapOk) {
      reason = 'En espera: requiere brecha < 15%';
    } else if (!inLowerBandThird) {
      reason = `En espera: dólar debe operar ≤ $${formatFx(lowerThirdCeilingFx ?? 0)} (1/3 inf.)`;
    } else if (!unlimited && quotaUsdM <= 0) {
      reason = 'Cupo en USD 0M';
    } else if (unlimited) {
      reason = `Condición cumplida (Modo Libre): absorberá saldo oferta (~+USD ${executedUsdM.toLocaleString('es-AR')}M)`;
    } else {
      reason = `Condición cumplida: comprará +USD ${quotaUsdM.toLocaleString('es-AR')}M`;
    }
  }

  return {
    enabled,
    quotaUsdM,
    unlimited,
    isFxBandsRegime,
    fxGapOk,
    inLowerBandThird,
    lowerThirdCeilingFx,
    triggered,
    executedUsdM,
    reason,
  };
}

export function createInitialNominalAnchorState(
  regime: NominalAnchorRegime,
  snap: Pick<MacroSnapshot, 'monthlyInflation' | 'monetaryBaseTrn' | 'officialFx'>
): NominalAnchorState {
  const safeInf = safeClamp(snap.monthlyInflation, 0.2, 40, 4.0);
  const safeBase = safeClamp(snap.monetaryBaseTrn, 2, 5000, 15);
  const safeFx = safeClamp(snap.officialFx, 0.5, 1_000_000, 950);
  const bandWidthPct: FxBandWidthPct = 10;
  const bandCrawlingPct = round1(safeClamp(safeInf * 0.45, 1.0, 10.0, 2.0));
  return {
    regime,
    inflationTargetMonthlyPct: round1(Math.max(1.2, safeInf * 0.94)),
    inflationMissStreak: 0,
    inflationHitStreak: 0,
    monetaryBaseCapTrn: round2(safeBase * 1.035),
    bandFloorFx: roundFx(safeFx * (1 - bandWidthPct / 100)),
    bandCeilingFx: roundFx(safeFx * (1 + bandWidthPct / 100)),
    bandBroken: false,
    lastAnchorEvent: null,
    bandWidthPct,
    bandCrawlingPct,
    bandFloorCrawlingPct: bandCrawlingPct,
    bandCeilingCrawlingPct: bandCrawlingPct,
    bandDefenseMode: 'full-defense',
    bandDefenseCapUsdM: 400,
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
    raw.regime === 'fx-bands' ||
    raw.regime === 'regional-basket'
      ? raw.regime
      : 'inflation-targeting';
  const base = createInitialNominalAnchorState(regime, fallbackSnap);
  const bandWidthPct = normalizeFxBandWidthPct(raw.bandWidthPct);
  const legacyCrawl =
    raw.bandCrawlingPct !== undefined
      ? round1(safeClamp(raw.bandCrawlingPct, 0, 15, base.bandCrawlingPct ?? 2.0))
      : base.bandCrawlingPct ?? 2.0;
  const bandFloorCrawlingPct =
    raw.bandFloorCrawlingPct !== undefined
      ? round1(safeClamp(raw.bandFloorCrawlingPct, 0, 15, legacyCrawl))
      : legacyCrawl;
  const bandCeilingCrawlingPct =
    raw.bandCeilingCrawlingPct !== undefined
      ? round1(safeClamp(raw.bandCeilingCrawlingPct, 0, 15, legacyCrawl))
      : legacyCrawl;
  const bandCrawlingPct = round1((bandFloorCrawlingPct + bandCeilingCrawlingPct) / 2);
  const bandDefenseMode = normalizeFxBandDefenseMode(raw.bandDefenseMode);
  const bandDefenseCapUsdM = Math.round(safeClamp(raw.bandDefenseCapUsdM ?? 400, 100, 2000, 400));
  const floorFx = roundFx(safeClamp(raw.bandFloorFx, 0.4, 1_000_000, base.bandFloorFx));
  const ceilingFx = roundFx(
    safeClamp(raw.bandCeilingFx, floorFx * 1.03, 1_500_000, Math.max(base.bandCeilingFx, floorFx * 1.1))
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
    bandWidthPct,
    bandCrawlingPct,
    bandFloorCrawlingPct,
    bandCeilingCrawlingPct,
    bandDefenseMode,
    bandDefenseCapUsdM,
  };
}

export function updateFxBandConfig(
  rawCurrent: MacroSnapshot,
  patch: {
    bandWidthPct?: FxBandWidthPct;
    bandCrawlingPct?: number;
    bandFloorCrawlingPct?: number;
    bandCeilingCrawlingPct?: number;
    bandDefenseMode?: FxBandDefenseMode;
    bandDefenseCapUsdM?: number;
  }
): MacroSnapshot {
  const current = sanitizeSnapshot(rawCurrent);
  const prevAnchor =
    current.nominalAnchor ?? createInitialNominalAnchorState('fx-bands', current);
  const nextWidth =
    patch.bandWidthPct !== undefined
      ? normalizeFxBandWidthPct(patch.bandWidthPct)
      : normalizeFxBandWidthPct(prevAnchor.bandWidthPct);

  const prevAvgCrawl = prevAnchor.bandCrawlingPct ?? 2.0;
  let nextFloorCrawl = prevAnchor.bandFloorCrawlingPct ?? prevAvgCrawl;
  let nextCeilingCrawl = prevAnchor.bandCeilingCrawlingPct ?? prevAvgCrawl;

  if (patch.bandCrawlingPct !== undefined) {
    const uniformCrawl = round1(safeClamp(patch.bandCrawlingPct, 0, 15, prevAvgCrawl));
    nextFloorCrawl = uniformCrawl;
    nextCeilingCrawl = uniformCrawl;
  }
  if (patch.bandFloorCrawlingPct !== undefined) {
    nextFloorCrawl = round1(safeClamp(patch.bandFloorCrawlingPct, 0, 15, nextFloorCrawl));
  }
  if (patch.bandCeilingCrawlingPct !== undefined) {
    nextCeilingCrawl = round1(safeClamp(patch.bandCeilingCrawlingPct, 0, 15, nextCeilingCrawl));
  }
  const nextCrawl = round1((nextFloorCrawl + nextCeilingCrawl) / 2);

  const nextDefense =
    patch.bandDefenseMode !== undefined
      ? normalizeFxBandDefenseMode(patch.bandDefenseMode)
      : normalizeFxBandDefenseMode(prevAnchor.bandDefenseMode);
  const nextDefenseCapUsdM =
    patch.bandDefenseCapUsdM !== undefined
      ? Math.round(safeClamp(patch.bandDefenseCapUsdM, 100, 2000, prevAnchor.bandDefenseCapUsdM ?? 400))
      : Math.round(safeClamp(prevAnchor.bandDefenseCapUsdM ?? 400, 100, 2000, 400));

  const recalcBounds = patch.bandWidthPct !== undefined;
  const safeFx = safeClamp(current.officialFx, 0.5, 1_000_000, 950);
  const nextFloor = recalcBounds
    ? roundFx(safeFx * (1 - nextWidth / 100))
    : prevAnchor.bandFloorFx;
  const nextCeiling = recalcBounds
    ? roundFx(safeFx * (1 + nextWidth / 100))
    : prevAnchor.bandCeilingFx;

  return sanitizeSnapshot({
    ...current,
    nominalAnchor: {
      ...prevAnchor,
      regime: prevAnchor.regime,
      bandWidthPct: nextWidth,
      bandCrawlingPct: nextCrawl,
      bandFloorCrawlingPct: nextFloorCrawl,
      bandCeilingCrawlingPct: nextCeilingCrawl,
      bandDefenseMode: nextDefense,
      bandDefenseCapUsdM: nextDefenseCapUsdM,
      bandFloorFx: nextFloor,
      bandCeilingFx: nextCeiling,
    },
  });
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

  const prevMemory = current.marketMemory;
  const nextDistrustScore =
    penaltyPts > 0
      ? round2(Math.min(5, (prevMemory?.distrustScore ?? 0) + 1.5))
      : prevMemory?.distrustScore ?? 0;
  const nextMemory: MarketMemoryState =
    penaltyPts > 0
      ? buildMarketMemorySnapshot(0, nextDistrustScore, nextRegime)
      : prevMemory
        ? { ...prevMemory, lastAnchorRegime: nextRegime }
        : createInitialMarketMemory(nextRegime);

  const updatedSnapshot = sanitizeSnapshot({
    ...current,
    credibility: Math.max(0, current.credibility - penaltyPts),
    nominalAnchor: nextAnchor,
    marketMemory: nextMemory,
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
  const safePassive = Math.round(safeClamp(passiveTna, 10, MAX_POLICY_RATE_TNA, 40));
  const defaultActive = Math.min(MAX_POLICY_RATE_TNA, safePassive + 15);
  const safeActive = Math.round(
    safeClamp(activeTna ?? defaultActive, safePassive, MAX_POLICY_RATE_TNA, defaultActive)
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

export function getTerm90DayMigrationShare(bonusPct: Term90DayBonusPct): number {
  if (bonusPct === 5) return 0.18;
  if (bonusPct === 10) return 0.34;
  if (bonusPct === 15) return 0.48;
  return 0;
}

export function getTermMigrationShare(
  bonusPct: Term90DayBonusPct,
  tenorDays: TermBonusTenorDays = 90
): number {
  const base = getTerm90DayMigrationShare(bonusPct);
  if (base <= 0) return 0;
  if (tenorDays === 30) return round2(Math.min(0.55, base * 1.15));
  if (tenorDays === 180) return round2(base * 0.85);
  return base;
}

export function advanceMaturityWall(
  prevWall: MaturityWallState,
  sterilizedLetrasTrn: number,
  nextRemuneratedTrn: number,
  monthlyInflation: number,
  officialDevalPct: number,
  term90DayBonusPct: Term90DayBonusPct = 0,
  termBonusTenorDays: TermBonusTenorDays = 90
): { nextWall: MaturityWallState; indexedServiceCostTrn: number } {
  const [m1, m2, m3, m4, m5, m6] = prevWall.bucketsTrn;
  const safeBonus = normalizeTerm90DayBonusPct(term90DayBonusPct);
  const safeTenor = normalizeTermBonusTenorDays(termBonusTenorDays);
  const migrationRatio = getTermMigrationShare(safeBonus, safeTenor);

  const rolledAndNewShort = Math.max(0, m1 * 0.88 + Math.max(0, sterilizedLetrasTrn));
  let rawNext: [number, number, number, number, number, number];

  if (safeTenor === 30) {
    // 30-day Letras term premium organically shifts 1D Pases rollovers into M+2 & M+3
    const w1 = Math.max(0.14, 0.56 - migrationRatio * 0.78);
    const shiftedShare = 0.56 - w1;
    const w2 = 0.29 + shiftedShare * 0.74;
    const w3 = 0.15 + shiftedShare * 0.26;
    rawNext = [
      m2 * (1 - migrationRatio * 0.22) + rolledAndNewShort * w1,
      m3 + m2 * (migrationRatio * 0.22) + rolledAndNewShort * w2,
      m4 + rolledAndNewShort * w3,
      m5 + m1 * 0.06,
      m6 + m1 * 0.04,
      m1 * 0.02,
    ];
  } else if (safeTenor === 180) {
    // 180-day Letras term premium organically migrates short rollovers deep out into M+5 & M+6 (plus M+4)
    const w1 = Math.max(0.14, 0.56 - migrationRatio * 0.75);
    const w2 = Math.max(0.16, 0.29 - migrationRatio * 0.28);
    const shiftedShare = 0.56 - w1 + (0.29 - w2);
    const w3 = 0.15;
    const w4 = shiftedShare * 0.18;
    const w5 = shiftedShare * 0.44;
    const w6 = shiftedShare * 0.38;
    rawNext = [
      m2 * (1 - migrationRatio * 0.26) + rolledAndNewShort * w1,
      m3 + rolledAndNewShort * w2,
      m4 + rolledAndNewShort * w3,
      m5 + m1 * 0.06 + rolledAndNewShort * w4,
      m6 + m1 * 0.04 + m2 * (migrationRatio * 0.16) + rolledAndNewShort * w5,
      m1 * 0.02 + m2 * (migrationRatio * 0.1) + rolledAndNewShort * w6,
    ];
  } else {
    // 90-day Letras term premium organically shifts short rollovers into M+3 & M+4
    const w1 = Math.max(0.14, 0.56 - migrationRatio * 0.75);
    const w2 = Math.max(0.18, 0.29 - migrationRatio * 0.25);
    const shiftedShare = 0.56 - w1 + (0.29 - w2);
    const w3 = 0.15 + shiftedShare * 0.72;
    const w4 = shiftedShare * 0.28;
    rawNext = [
      m2 * (1 - migrationRatio * 0.28) + rolledAndNewShort * w1,
      m3 + rolledAndNewShort * w2,
      m4 + m2 * (migrationRatio * 0.28) + rolledAndNewShort * w3,
      m5 + m1 * 0.06 + rolledAndNewShort * w4,
      m6 + m1 * 0.04,
      m1 * 0.02,
    ];
  }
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

export interface RealMinisterSpec {
  id: RealMinisterId;
  name: string;
  profile: MinisterProfile;
  profileLabel: string;
  partyAffiliation: PoliticalPartyId;
  specialty: string;
  reformist: boolean;
  mandateSummary: string;
  initialCredibilityDelta: number;
  initialMinistryDelta: number;
  fiscalConsolidationBonusTrn: number;
}

export const REAL_MINISTER_CATALOG: Record<RealMinisterId, RealMinisterSpec> = {
  'luis-caputo': {
    id: 'luis-caputo',
    name: 'Luis Caputo',
    profile: 'orthodox-fiscal',
    profileLabel: 'Ortodoxo Fiscalista',
    partyAffiliation: 'lla',
    specialty: 'Finanzas, Ancla Fiscal y Emisión Cero',
    reformist: true,
    mandateSummary:
      'Exige emisión cero y ancla fiscal estricta; con 2+ turnos de disciplina consolida superávit primario.',
    initialCredibilityDelta: 2,
    initialMinistryDelta: 3,
    fiscalConsolidationBonusTrn: 0.12,
  },
  'federico-sturzenegger': {
    id: 'federico-sturzenegger',
    name: 'Federico Sturzenegger',
    profile: 'orthodox-fiscal',
    profileLabel: 'Ortodoxo Fiscalista',
    partyAffiliation: 'lla',
    specialty: 'Desregulación, Eficiencia Fiscal y Competencia',
    reformist: true,
    mandateSummary:
      'Prioriza tasa real positiva, desregulación y competencia cambiaria; acelera el ajuste del gasto público.',
    initialCredibilityDelta: 2,
    initialMinistryDelta: 2,
    fiscalConsolidationBonusTrn: 0.1,
  },
  'hernan-lacunza': {
    id: 'hernan-lacunza',
    name: 'Hernán Lacunza',
    profile: 'pragmatic-emergency',
    profileLabel: 'Pragmático / Emergencia',
    partyAffiliation: 'pro',
    specialty: 'Equilibrio Macro y Programación Cambiaria',
    reformist: true,
    mandateSummary:
      'Tolera medidas duras en crisis y coordina transición cambiaria, pero exige ordenamiento en 6 meses.',
    initialCredibilityDelta: 1,
    initialMinistryDelta: 2,
    fiscalConsolidationBonusTrn: 0.06,
  },
  'alfonso-prat-gay': {
    id: 'alfonso-prat-gay',
    name: 'Alfonso Prat-Gay',
    profile: 'pragmatic-emergency',
    profileLabel: 'Pragmático / Emergencia',
    partyAffiliation: 'ucr-federal',
    specialty: 'Normalización Macro y Salida del Cepo',
    reformist: true,
    mandateSummary:
      'Impulsa normalización financiera, salida ordenada del cepo y convergencia fiscal con metas graduales.',
    initialCredibilityDelta: 1,
    initialMinistryDelta: 2,
    fiscalConsolidationBonusTrn: 0.05,
  },
  'martin-guzman': {
    id: 'martin-guzman',
    name: 'Martín Guzmán',
    profile: 'pragmatic-emergency',
    profileLabel: 'Pragmático / Emergencia',
    partyAffiliation: 'uxp',
    specialty: 'Consistencia Deuda-Fiscal y Gradualismo',
    reformist: false,
    mandateSummary:
      'Busca consistencia gradual entre deuda en pesos y déficit, evitando saltos bruscos de tasa o tarifas.',
    initialCredibilityDelta: 0,
    initialMinistryDelta: 2,
    fiscalConsolidationBonusTrn: 0,
  },
  'sergio-massa': {
    id: 'sergio-massa',
    name: 'Sergio Massa',
    profile: 'pro-consumption',
    profileLabel: 'Desarrollista Pro-Consumo',
    partyAffiliation: 'uxp',
    specialty: 'Producción, Mercado Interno y Parche Exportador',
    reformist: false,
    mandateSummary:
      'Presiona por tasas bajas, crédito productivo, actividad > 95 pts y esquemas exportadores transitorios.',
    initialCredibilityDelta: -1,
    initialMinistryDelta: 4,
    fiscalConsolidationBonusTrn: -0.05,
  },
  'ricardo-lopez-murphy': {
    id: 'ricardo-lopez-murphy',
    name: 'Ricardo López Murphy',
    profile: 'orthodox-fiscal',
    profileLabel: 'Ortodoxo Fiscalista',
    partyAffiliation: 'pro',
    specialty: 'Rigor Ortodoxo Extremo y Recorte Fiscal',
    reformist: true,
    mandateSummary:
      'Defiende equilibrio fiscal inmediato y cero asistencia monetaria; no tolera desvíos ni relajamiento.',
    initialCredibilityDelta: 3,
    initialMinistryDelta: -2,
    fiscalConsolidationBonusTrn: 0.16,
  },
  'domingo-cavallo': {
    id: 'domingo-cavallo',
    name: 'Domingo Cavallo',
    profile: 'orthodox-fiscal',
    profileLabel: 'Ortodoxo Fiscalista',
    partyAffiliation: 'pro',
    specialty: 'Ancla Cambiaria, Convertibilidad y Reformas Estructurales',
    reformist: true,
    mandateSummary:
      'Exige ancla cambiaria creíble, equilibrio fiscal estructural y apertura financiera; acelera consolidación con disciplina.',
    initialCredibilityDelta: 3,
    initialMinistryDelta: 1,
    fiscalConsolidationBonusTrn: 0.14,
  },
};

export const REAL_MINISTER_LIST: RealMinisterSpec[] = [
  REAL_MINISTER_CATALOG['luis-caputo'],
  REAL_MINISTER_CATALOG['federico-sturzenegger'],
  REAL_MINISTER_CATALOG['hernan-lacunza'],
  REAL_MINISTER_CATALOG['alfonso-prat-gay'],
  REAL_MINISTER_CATALOG['martin-guzman'],
  REAL_MINISTER_CATALOG['sergio-massa'],
  REAL_MINISTER_CATALOG['ricardo-lopez-murphy'],
  REAL_MINISTER_CATALOG['domingo-cavallo'],
];

export interface RealBcraGovernorSpec {
  id: BcraIdentityId;
  name: string;
  archetypeId: PresidentArchetypeId;
  specialty: string;
  summary: string;
}

export const REAL_BCRA_GOVERNOR_CATALOG: Record<BcraIdentityId, RealBcraGovernorSpec> = {
  'santiago-bausili': {
    id: 'santiago-bausili',
    name: 'Santiago Bausili',
    archetypeId: 'monetary-hawk',
    specialty: 'Saneamiento de Pasivos y Emisión Cero',
    summary: 'Prioriza licuación ordenada de pasivos remunerados, emisión cero y coordinación con el Tesoro.',
  },
  'guido-sandleris': {
    id: 'guido-sandleris',
    name: 'Guido Sandleris',
    archetypeId: 'monetary-hawk',
    specialty: 'Metas de Base y Bandas Cambiarias',
    summary: 'Firmeza monetaria con bandas cambiarias y tasa real positiva para anclar expectativas.',
  },
  'martin-redrado': {
    id: 'martin-redrado',
    name: 'Martín Redrado',
    archetypeId: 'pragmatic-desk',
    specialty: 'Acumulación de Reservas y Flotación Administrada',
    summary: 'Enfoque pragmático orientado a blindar reservas netas, ITCRM competitivo y estabilidad bancaria.',
  },
  'alfonso-prat-gay': {
    id: 'alfonso-prat-gay',
    name: 'Alfonso Prat-Gay',
    archetypeId: 'developmentalist',
    specialty: 'Normalización Cambiaria y Crédito Productivo',
    summary: 'Busca salida ordenada del cepo con transición gradual y menor costo sobre la actividad real.',
  },
};

export const REAL_BCRA_GOVERNOR_LIST: RealBcraGovernorSpec[] = [
  REAL_BCRA_GOVERNOR_CATALOG['santiago-bausili'],
  REAL_BCRA_GOVERNOR_CATALOG['guido-sandleris'],
  REAL_BCRA_GOVERNOR_CATALOG['martin-redrado'],
  REAL_BCRA_GOVERNOR_CATALOG['alfonso-prat-gay'],
];

export function evaluateMinisterPresidentSynergy(
  minister: Pick<EconomyMinisterState, 'id' | 'name' | 'profile'> | undefined,
  archetypeId: PresidentArchetypeId
): MinisterPresidentSynergy {
  if (!minister) {
    return {
      label: 'Coordinación Estándar',
      tone: 'neutral',
      monthlyMinistryDelta: 0,
      summary: 'Relación técnica sujeta a metas mensuales de inflación, reservas y disciplina fiscal.',
    };
  }

  const mId = minister.id;
  if (archetypeId === 'monetary-hawk') {
    if (minister.profile === 'orthodox-fiscal') {
      return {
        label: 'Sinergia Ortodoxa (+1%/m)',
        tone: 'synergy',
        monthlyMinistryDelta: 1,
        summary: `Sintonía técnica con ${minister.name}: Hacienda y el BCRA comparten ancla fiscal, emisión cero y tasa real positiva.`,
      };
    }
    if (minister.profile === 'pro-consumption') {
      return {
        label: 'Fricción de Gabinete (-1%/m)',
        tone: 'tension',
        monthlyMinistryDelta: -1,
        summary: `Tensión estructural con ${minister.name}: el perfil Halcón Monetario choca con la presión pro-consumo de Hacienda.`,
      };
    }
    return {
      label: 'Coordinación Técnica (0%/m)',
      tone: 'neutral',
      monthlyMinistryDelta: 0,
      summary: `Equilibrio pragmático con ${minister.name}, condicionado a contener brecha e inflación sin parálisis crediticia.`,
    };
  }

  if (archetypeId === 'developmentalist') {
    if (minister.profile === 'pro-consumption' || mId === 'martin-guzman') {
      return {
        label: 'Sinergia Productiva (+1%/m)',
        tone: 'synergy',
        monthlyMinistryDelta: 1,
        summary: `Sintonía productiva con ${minister.name}: alineación en sostener actividad, crédito en pesos y gradualismo cambiario.`,
      };
    }
    if (minister.profile === 'orthodox-fiscal') {
      return {
        label: 'Fricción de Gabinete (-1%/m)',
        tone: 'tension',
        monthlyMinistryDelta: -1,
        summary: `Tensión doctrinaria con ${minister.name}: el Palacio de Hacienda ortodoxo recela del sesgo desarrollista del BCRA.`,
      };
    }
    return {
      label: 'Coordinación Pragmática (0%/m)',
      tone: 'neutral',
      monthlyMinistryDelta: 0,
      summary: `Margen de coordinación con ${minister.name} mientras no se desborde la brecha ni caigan las reservas.`,
    };
  }

  // pragmatic-desk
  if (mId === 'hernan-lacunza' || mId === 'alfonso-prat-gay' || mId === 'domingo-cavallo') {
    return {
      label: 'Sinergia de Mesa (+1%/m)',
      tone: 'synergy',
      monthlyMinistryDelta: 1,
      summary: `Sintonía operativa con ${minister.name}: visión compartida en arquitectura cambiaria y normalización gradual del cepo.`,
    };
  }
  if (mId === 'ricardo-lopez-murphy') {
    return {
      label: 'Tensión Doctrinaria (-1%/m)',
      tone: 'tension',
      monthlyMinistryDelta: -1,
      summary: `Fricción técnica con ${minister.name}: Hacienda exige rigor ortodoxo inmediato sin gradualismo en el mercado cambiario.`,
    };
  }
  return {
    label: 'Equilibrio Institucional (0%/m)',
    tone: 'neutral',
    monthlyMinistryDelta: 0,
    summary: `Relación funcional con ${minister.name}, respaldada mientras se cumplan los compromisos de liquidez y brecha.`,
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
    mandateSummary: 'Exige emisión cero y tasa real positiva; si cumplís, consolida el superávit fiscal.',
    candidateNames: ['Luis Caputo', 'Federico Sturzenegger', 'Ricardo López Murphy', 'Domingo Cavallo'],
  },
  'pro-consumption': {
    profileLabel: 'Desarrollista Pro-Consumo',
    mandateSummary: 'Presiona por tasas bajas, crédito barato y actividad por encima de 95 pts.',
    candidateNames: ['Sergio Massa', 'Martín Guzmán', 'Alfonso Prat-Gay'],
  },
  'pragmatic-emergency': {
    profileLabel: 'Pragmático / Emergencia',
    mandateSummary: 'Tolera medidas duras en crisis, pero exige resultados concretos en 6 meses.',
    candidateNames: ['Hernán Lacunza', 'Alfonso Prat-Gay', 'Martín Guzmán'],
  },
};

export interface PoliticalPartySpec {
  id: PoliticalPartyId;
  name: string;
  shortName: string;
  economicStance: string;
}

export const POLITICAL_PARTY_CATALOG: Record<PoliticalPartyId, PoliticalPartySpec> = {
  lla: {
    id: 'lla',
    name: 'La Libertad Avanza',
    shortName: 'LLA',
    economicStance: 'Superávit fiscal, emisión cero y competencia de monedas.',
  },
  pro: {
    id: 'pro',
    name: 'PRO',
    shortName: 'PRO',
    economicStance: 'Ancla fiscal, normalización cambiaria y apertura financiera.',
  },
  uxp: {
    id: 'uxp',
    name: 'Unión por la Patria',
    shortName: 'UxP',
    economicStance: 'Defensa de ingresos reales, crédito productivo y mercado interno.',
  },
  'ucr-federal': {
    id: 'ucr-federal',
    name: 'UCR / Bloque Federal',
    shortName: 'UCR/Fed',
    economicStance: 'Gradualismo fiscal, equilibrio federal y salida negociada del cepo.',
  },
};

export function resolveRealMinisterSpec(raw?: Partial<EconomyMinisterState> | RealMinisterId | string | null): RealMinisterSpec | null {
  if (!raw) return null;
  if (typeof raw === 'string') {
    if (raw in REAL_MINISTER_CATALOG) {
      return REAL_MINISTER_CATALOG[raw as RealMinisterId];
    }
    const lower = raw.trim().toLowerCase();
    return REAL_MINISTER_LIST.find((m) => m.name.toLowerCase() === lower) ?? null;
  }
  if (raw.id && raw.id in REAL_MINISTER_CATALOG) {
    return REAL_MINISTER_CATALOG[raw.id];
  }
  if (typeof raw.name === 'string' && raw.name.trim()) {
    const lower = raw.name.trim().toLowerCase();
    const byName = REAL_MINISTER_LIST.find((m) => m.name.toLowerCase() === lower);
    if (byName) return byName;
  }
  return null;
}

export function createInitialCongressState(
  partyAffiliation: PoliticalPartyId = 'lla',
  month = 1
): CongressionalBalanceState {
  let seatShares: Record<PoliticalPartyId, number>;
  let roles: Record<PoliticalPartyId, PoliticalPartyState['role']>;
  let rulingCoalitionIds: PoliticalPartyId[];

  if (partyAffiliation === 'uxp') {
    seatShares = { lla: 18, pro: 16, uxp: 45, 'ucr-federal': 21 };
    roles = {
      lla: 'oposicion',
      pro: 'oposicion',
      uxp: 'oficialismo',
      'ucr-federal': 'dialoguista',
    };
    rulingCoalitionIds = ['uxp'];
  } else if (partyAffiliation === 'ucr-federal') {
    seatShares = { lla: 22, pro: 22, uxp: 33, 'ucr-federal': 23 };
    roles = {
      lla: 'dialoguista',
      pro: 'aliado',
      uxp: 'oposicion',
      'ucr-federal': 'oficialismo',
    };
    rulingCoalitionIds = ['ucr-federal', 'pro'];
  } else if (partyAffiliation === 'pro') {
    seatShares = { lla: 24, pro: 27, uxp: 31, 'ucr-federal': 18 };
    roles = {
      lla: 'aliado',
      pro: 'oficialismo',
      uxp: 'oposicion',
      'ucr-federal': 'dialoguista',
    };
    rulingCoalitionIds = ['pro', 'lla'];
  } else {
    seatShares = { lla: 29, pro: 21, uxp: 32, 'ucr-federal': 18 };
    roles = {
      lla: 'oficialismo',
      pro: 'aliado',
      uxp: 'oposicion',
      'ucr-federal': 'dialoguista',
    };
    rulingCoalitionIds = ['lla', 'pro'];
  }

  const order: PoliticalPartyId[] = ['lla', 'pro', 'uxp', 'ucr-federal'];
  const parties: PoliticalPartyState[] = order.map((id) => {
    const spec = POLITICAL_PARTY_CATALOG[id];
    const role = roles[id];
    const reactionSummary =
      role === 'oficialismo'
        ? 'Acompaña el programa oficial y defiende el rumbo económico en comisión.'
        : role === 'aliado'
          ? 'Respalda la consolidación fiscal y exige señales de previsibilidad cambiaria.'
          : role === 'dialoguista'
            ? 'Condiciona votos clave a la evolución de la actividad y alivio al cepo.'
            : 'Cuestiona el costo social del ajuste y monitorea tasas y salarios.';
    return {
      id,
      name: spec.name,
      shortName: spec.shortName,
      seatSharePct: seatShares[id],
      role,
      economicStance: spec.economicStance,
      reactionSummary,
    };
  });

  const governingSupportPct = parties
    .filter((p) => rulingCoalitionIds.includes(p.id))
    .reduce((acc, p) => acc + p.seatSharePct, 0);

  return {
    parties,
    rulingCoalitionIds,
    governingSupportPct,
    summary: `Coalición oficialista reúne ${governingSupportPct}% de bancas operativas en el Congreso.`,
    lastUpdatedMonth: month,
  };
}

export function normalizeCongressState(
  raw: CongressionalBalanceState | undefined,
  partyAffiliation: PoliticalPartyId = 'lla',
  month = 1
): CongressionalBalanceState {
  if (!raw || !Array.isArray(raw.parties) || raw.parties.length !== 4) {
    return createInitialCongressState(partyAffiliation, month);
  }
  const validIds: PoliticalPartyId[] = ['lla', 'pro', 'uxp', 'ucr-federal'];
  const mapped = validIds.map((id) => {
    const found = raw.parties.find((p) => p.id === id);
    const spec = POLITICAL_PARTY_CATALOG[id];
    const fallback = createInitialCongressState(partyAffiliation, month).parties.find((p) => p.id === id)!;
    return {
      id,
      name: spec.name,
      shortName: spec.shortName,
      seatSharePct: Math.round(safeClamp(found?.seatSharePct ?? fallback.seatSharePct, 5, 70, fallback.seatSharePct)),
      role: found?.role ?? fallback.role,
      economicStance: spec.economicStance,
      reactionSummary: found?.reactionSummary || fallback.reactionSummary,
    };
  });
  const total = mapped.reduce((s, p) => s + p.seatSharePct, 0);
  if (total !== 100 && total > 0) {
    let acc = 0;
    for (let i = 0; i < mapped.length - 1; i++) {
      mapped[i].seatSharePct = Math.max(5, Math.round((mapped[i].seatSharePct / total) * 100));
      acc += mapped[i].seatSharePct;
    }
    mapped[mapped.length - 1].seatSharePct = Math.max(5, 100 - acc);
  }
  const coalitionIds: PoliticalPartyId[] =
    Array.isArray(raw.rulingCoalitionIds) && raw.rulingCoalitionIds.length > 0
      ? raw.rulingCoalitionIds.filter((id): id is PoliticalPartyId => validIds.includes(id))
      : createInitialCongressState(partyAffiliation, month).rulingCoalitionIds;
  const governingSupportPct = mapped
    .filter((p) => coalitionIds.includes(p.id))
    .reduce((acc, p) => acc + p.seatSharePct, 0);

  return {
    parties: mapped,
    rulingCoalitionIds: coalitionIds,
    governingSupportPct,
    summary:
      raw.summary ||
      `Coalición oficialista reúne ${governingSupportPct}% de bancas operativas en el Congreso.`,
    lastUpdatedMonth: Math.round(safeFinite(raw.lastUpdatedMonth ?? month, month)),
  };
}

export function evolveCongressSupportAndReactions(
  rawCongress: CongressionalBalanceState | undefined,
  params: {
    month: number;
    partyAffiliation: PoliticalPartyId;
    monthlyInflation: number;
    activityIndex: number;
    realRateDiffPct: number;
    cepoCount: number;
    treasuryDeficitTrn: number;
    electionOutcome: ElectionOutcome | null;
  }
): CongressionalBalanceState {
  const current = normalizeCongressState(rawCongress, params.partyAffiliation, params.month);
  const nextShares: Record<PoliticalPartyId, number> = {
    lla: current.parties.find((p) => p.id === 'lla')?.seatSharePct ?? 29,
    pro: current.parties.find((p) => p.id === 'pro')?.seatSharePct ?? 21,
    uxp: current.parties.find((p) => p.id === 'uxp')?.seatSharePct ?? 32,
    'ucr-federal': current.parties.find((p) => p.id === 'ucr-federal')?.seatSharePct ?? 18,
  };

  if (params.electionOutcome) {
    const swing = params.electionOutcome.won ? 8 : -8;
    const rulingMain = current.rulingCoalitionIds[0] ?? 'lla';
    const oppositionMain: PoliticalPartyId = rulingMain === 'uxp' ? 'lla' : 'uxp';
    nextShares[rulingMain] = Math.round(safeClamp(nextShares[rulingMain] + swing, 10, 58, nextShares[rulingMain]));
    nextShares[oppositionMain] = Math.round(
      safeClamp(nextShares[oppositionMain] - swing, 10, 58, nextShares[oppositionMain])
    );
    const total = nextShares.lla + nextShares.pro + nextShares.uxp + nextShares['ucr-federal'];
    if (total !== 100) {
      nextShares['ucr-federal'] = Math.max(8, nextShares['ucr-federal'] + (100 - total));
    }
  }

  const inSurplus = params.treasuryDeficitTrn < 0;
  const parties: PoliticalPartyState[] = current.parties.map((p) => {
    let reactionSummary = p.reactionSummary;
    if (p.id === 'lla') {
      reactionSummary = inSurplus
        ? 'Celebra el superávit primario y presiona por acelerar el desarme del cepo.'
        : params.monthlyInflation >= 6
          ? 'Exige mayor contracción monetaria y recorte inmediato del gasto público.'
          : 'Respalda la emisión cero mientras reclama consolidar el equilibrio fiscal.';
    } else if (p.id === 'pro') {
      reactionSummary =
        params.cepoCount === 0 && params.realRateDiffPct >= 0
          ? 'Acompaña la unificación cambiaria y pide garantías institucionales para inversiones.'
          : inSurplus
            ? 'Valora el orden fiscal aunque demanda reglas previsibles para el crédito privado.'
            : 'Reclama convergencia fiscal y reducción de la brecha para dar gobernabilidad.';
    } else if (p.id === 'uxp') {
      reactionSummary =
        params.activityIndex < 92
          ? 'Cuestiona la caída de actividad (${formatNumber(params.activityIndex, 1)} pts) y promueve tope de tasas en comisiones.'
          : params.monthlyInflation >= 7
            ? 'Critica la pérdida de poder adquisitivo y exige alivio de ingresos.'
            : 'Monitorea el crédito productivo y el nivel de actividad industrial.';
    } else {
      reactionSummary =
        params.monthlyInflation <= 3.5 && params.activityIndex >= 94
          ? 'Bloque dialoguista habilita gobernabilidad ante la baja gradual de precios.'
          : 'Exige consenso federal y amortiguación del impacto recesivo en pymes y provincias.';
    }
    return {
      ...p,
      seatSharePct: nextShares[p.id],
      reactionSummary: reactionSummary.replace('${formatNumber(params.activityIndex, 1)}', formatNumber(params.activityIndex, 1)),
    };
  });

  const governingSupportPct = parties
    .filter((p) => current.rulingCoalitionIds.includes(p.id))
    .reduce((acc, p) => acc + p.seatSharePct, 0);

  const summary = params.electionOutcome
    ? `Tras las ${params.electionOutcome.electionType === 'legislative' ? 'Legislativas' : 'Presidenciales'}, el bloque oficialista quedó con ${governingSupportPct}% de bancas.`
    : governingSupportPct >= 50
      ? `Respaldo parlamentario sólido (${governingSupportPct}% oficialista + aliados).`
      : governingSupportPct >= 38
        ? `Mayoría ajustada (${governingSupportPct}%): requiere acuerdos con el bloque dialoguista.`
        : `Minoría parlamentaria (${governingSupportPct}%): alta vulnerabilidad a dictámenes opositores.`;

  return {
    parties,
    rulingCoalitionIds: current.rulingCoalitionIds,
    governingSupportPct,
    summary,
    lastUpdatedMonth: params.month,
  };
}

export function normalizeMinisterState(raw?: EconomyMinisterState): EconomyMinisterState {
  const matchedSpec = resolveRealMinisterSpec(raw);
  const fallbackProfile: MinisterProfile =
    raw?.profile === 'orthodox-fiscal' ||
    raw?.profile === 'pro-consumption' ||
    raw?.profile === 'pragmatic-emergency'
      ? raw.profile
      : matchedSpec?.profile ?? 'pragmatic-emergency';
  const profile = matchedSpec?.profile ?? fallbackProfile;
  const meta = MINISTER_PROFILES[profile];
  const defaultSpec =
    matchedSpec ??
    REAL_MINISTER_LIST.find((m) => m.profile === profile) ??
    REAL_MINISTER_CATALOG['luis-caputo'];

  return {
    id: defaultSpec.id,
    name: defaultSpec.name,
    profile,
    profileLabel: defaultSpec.profileLabel,
    partyAffiliation: raw?.partyAffiliation ?? defaultSpec.partyAffiliation,
    specialty: raw?.specialty ?? defaultSpec.specialty,
    mandateSummary:
      typeof raw?.mandateSummary === 'string' && raw.mandateSummary.trim()
        ? raw.mandateSummary
        : defaultSpec.mandateSummary || meta.mandateSummary,
    lowAlignmentStreak: Math.max(0, Math.round(safeFinite(raw?.lowAlignmentStreak ?? 0, 0))),
    monthsInOffice: Math.max(1, Math.round(safeFinite(raw?.monthsInOffice ?? 1, 1))),
    reshuffleCount: Math.max(0, Math.round(safeFinite(raw?.reshuffleCount ?? 0, 0))),
  };
}

export function applyEconomyMinisterToSnapshot(
  rawSnapshot: MacroSnapshot,
  ministerId: RealMinisterId
): MacroSnapshot {
  const safe = sanitizeSnapshot(rawSnapshot);
  const spec = REAL_MINISTER_CATALOG[ministerId] ?? REAL_MINISTER_CATALOG['luis-caputo'];
  const nextMinistry = Math.round(
    safeClamp(safe.sectors.economyMinistry + spec.initialMinistryDelta, 5, 100, safe.sectors.economyMinistry)
  );
  const nextCredibility = Math.round(
    safeClamp(safe.credibility + spec.initialCredibilityDelta, MIN_INITIAL_CREDIBILITY, 100, safe.credibility)
  );
  const minister: EconomyMinisterState = {
    id: spec.id,
    name: spec.name,
    profile: spec.profile,
    profileLabel: spec.profileLabel,
    partyAffiliation: spec.partyAffiliation,
    specialty: spec.specialty,
    mandateSummary: spec.mandateSummary,
    lowAlignmentStreak: 0,
    monthsInOffice: 1,
    reshuffleCount: 0,
  };
  return sanitizeSnapshot({
    ...safe,
    credibility: nextCredibility,
    sectors: {
      ...safe.sectors,
      economyMinistry: nextMinistry,
    },
    politicalTension: Math.round(safeClamp(100 - nextMinistry, 5, 95, safe.politicalTension)),
    minister,
    congress: createInitialCongressState(spec.partyAffiliation, safe.month),
  });
}

export function selectReplacementMinister(
  current: EconomyMinisterState,
  macro: { monthlyInflation: number; activityIndex: number; fxGap: number }
): EconomyMinisterState {
  const others = REAL_MINISTER_LIST.filter((m) => m.name !== current.name);
  let targetProfile: MinisterProfile;
  if (macro.monthlyInflation >= 9 || macro.fxGap >= 50) {
    targetProfile = current.profile === 'orthodox-fiscal' ? 'pragmatic-emergency' : 'orthodox-fiscal';
  } else if (macro.activityIndex < 94) {
    targetProfile = current.profile === 'pro-consumption' ? 'pragmatic-emergency' : 'pro-consumption';
  } else {
    const allProfiles: MinisterProfile[] = [
      'orthodox-fiscal',
      'pro-consumption',
      'pragmatic-emergency',
    ];
    const altProfiles = allProfiles.filter((p) => p !== current.profile);
    targetProfile = altProfiles[current.reshuffleCount % altProfiles.length];
  }

  const profilePool = others.filter((m) => m.profile === targetProfile);
  const pool = profilePool.length > 0 ? profilePool : others;
  const nextReshuffleCount = current.reshuffleCount + 1;
  const picked = pool[nextReshuffleCount % pool.length] ?? REAL_MINISTER_CATALOG['luis-caputo'];

  return {
    id: picked.id,
    name: picked.name,
    profile: picked.profile,
    profileLabel: picked.profileLabel,
    partyAffiliation: picked.partyAffiliation,
    specialty: picked.specialty,
    mandateSummary: picked.mandateSummary,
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
  electionType: 'legislative' | 'presidential',
  context?: {
    minister?: EconomyMinisterState;
    congress?: CongressionalBalanceState;
  }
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
  const partyId: PoliticalPartyId = context?.minister?.partyAffiliation ?? 'lla';
  const rulingPartyName = POLITICAL_PARTY_CATALOG[partyId].name;
  const oppositionLabel =
    partyId === 'uxp' ? 'La Libertad Avanza y el PRO' : 'Unión por la Patria';
  const ministerLabel = context?.minister?.name
    ? ` con ${context.minister.name} en Hacienda`
    : '';

  if (won) {
    return {
      month: metrics.month,
      dateLabel: metrics.dateLabel,
      electionType,
      won: true,
      credibilityDelta: 10,
      ministryAlignmentDelta: 10,
      headline: `${raceLabel}: triunfo de ${rulingPartyName} respaldado por la estabilidad macro (+10 pts credibilidad)`,
      summary: `El oficialismo (${rulingPartyName}${ministerLabel}) se impone ante ${oppositionLabel} y suma bancas junto a los bloques dialoguistas (UCR / Bloque Federal): IPC ${formatNumber(metrics.monthlyInflation, 1)}%, actividad en ${formatNumber(metrics.activityIndex, 1)} y brecha en ${formatNumber(metrics.fxGap, 1)}% (+10 pts Credibilidad, +10% sintonía política).`,
    };
  }

  return {
    month: metrics.month,
    dateLabel: metrics.dateLabel,
    electionType,
    won: false,
    credibilityDelta: -10,
    ministryAlignmentDelta: -12,
    headline: `${raceLabel}: dura derrota de ${rulingPartyName} ante ${oppositionLabel} (-10 pts credibilidad)`,
    summary: `El desgaste por precios (${formatNumber(metrics.monthlyInflation, 1)}%), actividad (${formatNumber(metrics.activityIndex, 1)}) o brecha (${formatNumber(metrics.fxGap, 1)}%) golpeó a ${rulingPartyName}${ministerLabel} en las urnas frente a ${oppositionLabel} y tensó la negociación con UCR / Bloque Federal (-10 pts Credibilidad y fuerte presión de recambio en Hacienda).`,
  };
}

export const IMF_CORRECTIVE_MEASURE_SPECS: Record<
  ImfCorrectiveMeasure,
  {
    id: ImfCorrectiveMeasure;
    label: string;
    shortRule: string;
    targetSummary: string;
  }
> = {
  'accelerate-crawling': {
    id: 'accelerate-crawling',
    label: 'Acelerar Crawling (≥ 3,5%/m)',
    shortRule: 'crawling ≥ 3,5%/mes',
    targetSummary:
      'Plan correctivo 2 turnos: acelerar crawling ≥ 3,5%/mes, cero emisión al Tesoro y tasa real positiva.',
  },
  'raise-encajes': {
    id: 'raise-encajes',
    label: 'Subir Encajes (≥ 35%)',
    shortRule: 'encajes ≥ 35%',
    targetSummary:
      'Plan correctivo 2 turnos: sostener encajes bancarios ≥ 35%, cero emisión al Tesoro y tasa real positiva.',
  },
  'cap-futures': {
    id: 'cap-futures',
    label: 'Acotar ROFEX (Ninguno/Bajo)',
    shortRule: 'futuros ROFEX en Ninguno o Bajo',
    targetSummary:
      'Plan correctivo 2 turnos: acotar intervención en futuros ROFEX (Ninguno/Bajo), cero emisión y tasa real positiva.',
  },
};

/**
 * Applies the player's negotiation decision when an IMF Quarterly Technical Audit fails.
 * - 'request-waiver': Keeps agreement alive (max 2 per mandate), releases 70% of scheduled disbursement,
 *   costs -6 pts Credibility, and doubles next quarter's reserve target + requires positive real rate
 *   + optional specific 2-turn corrective measure (accelerate-crawling, raise-encajes, cap-futures).
 * - 'advance-disbursement': Front-loads 125% of scheduled disbursement under strict +USD 2.200M target.
 * - 'suspend-agreement': Cancels agreement & future disbursements, restores full monetary freedom,
 *   costs -18 pts Credibility, and spikes FX gap / country risk.
 */
export function applyImfAuditDecision(
  current: MacroSnapshot,
  agreement: LiquidityAgreement,
  audit: ImfAuditEvent,
  choice: ImfAuditChoice,
  correctiveMeasure?: ImfCorrectiveMeasure
): {
  updatedSnapshot: MacroSnapshot;
  nextAgreement: LiquidityAgreement | null;
  summaryText: string;
  sectorUpdate: Partial<Record<keyof SectorRelations, string>>;
  waiverGranted: boolean;
  advanceGranted?: boolean;
} {
  const safe = sanitizeSnapshot(current);

  if (choice === 'request-waiver' && audit.waiversUsed < audit.maxWaivers) {
    const disbursement = audit.waiverDisbursementUsdM;
    const nextNetReserves = Math.round(safe.netReservesUsdM + disbursement);
    const nextWaiversUsed = audit.waiversUsed + 1;
    const hardenedReserveGain = DEFAULT_IMF_QUARTERLY_RESERVE_GAIN_USD_M * 2; // +1600M doubled target
    const nextTargetReserves = nextNetReserves + hardenedReserveGain;
    const nextAuditMonth = audit.month + 3;
    const measureSpec = correctiveMeasure ? IMF_CORRECTIVE_MEASURE_SPECS[correctiveMeasure] : null;
    const correctiveSummary =
      measureSpec?.targetSummary ??
      'Plan correctivo 2 turnos: cero emisión al Tesoro y tasa real mensual positiva.';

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
      correctivePlanTurnsRemaining: audit.correctiveHorizonMonths ?? 2,
      correctiveTargetSummary: correctiveSummary,
      correctiveMeasure,
      targetDescription: `Auditoría Endurecida Mes ${nextAuditMonth} (post-Waiver ${nextWaiversUsed}/${audit.maxWaivers}): acumular +USD ${hardenedReserveGain.toLocaleString('es-AR')}M netos (meta: ${formatUsdM(nextTargetReserves)}), cero emisión, tasa real positiva${measureSpec ? ` y ${measureSpec.shortRule}` : ''} (plan correctivo 2 turnos)`,
    };

    return {
      updatedSnapshot,
      nextAgreement,
      summaryText: `Misión FMI (${audit.dateLabel}): Waiver ${nextWaiversUsed}/${audit.maxWaivers} aprobado con plan correctivo a 2 turnos${measureSpec ? ` (${measureSpec.label})` : ''}. Ingresan +${formatUsdM(disbursement)} (70% del giro), -6 pts credibilidad y metas endurecidas (+USD 1.600M netos al Mes ${nextAuditMonth}).`,
      sectorUpdate: {
        economyMinistry:
          `El Waiver del FMI evita un quiebre inmediato de reservas, pero exige cumplir ${measureSpec ? measureSpec.shortRule + ' y ' : ''}metas correctivas durante los próximos 2 turnos.`,
      },
      waiverGranted: true,
      advanceGranted: false,
    };
  }

  if (
    choice === 'advance-disbursement' &&
    (agreement.advanceDisbursementsUsed ?? 0) < 1 &&
    audit.waiversUsed < audit.maxWaivers
  ) {
    const advanceUsdM =
      audit.advanceDisbursementUsdM ?? Math.round(audit.scheduledDisbursementUsdM * 1.25);
    const nextNetReserves = Math.round(safe.netReservesUsdM + advanceUsdM);
    const hardenedReserveGain = DEFAULT_IMF_QUARTERLY_RESERVE_GAIN_USD_M * 2 + 600; // +2200M tight target
    const nextTargetReserves = nextNetReserves + hardenedReserveGain;
    const nextAuditMonth = audit.month + 3;
    const nextWaiversUsed = audit.waiversUsed + 1;
    const nextAdvancesUsed = (agreement.advanceDisbursementsUsed ?? 0) + 1;

    const updatedSnapshot = sanitizeSnapshot({
      ...safe,
      netReservesUsdM: nextNetReserves,
      credibility: safe.credibility - 4,
      sectors: {
        ...safe.sectors,
        economyMinistry: safe.sectors.economyMinistry + 6,
        banks: safe.sectors.banks + 3,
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
      advanceDisbursementsUsed: nextAdvancesUsed,
      correctivePlanTurnsRemaining: 2,
      correctiveTargetSummary:
        'Condicionalidad por Adelantamiento (2 turnos): cero emisión fiscal y tasa real positiva estricta.',
      targetDescription: `Adelantamiento FMI Mes ${nextAuditMonth}: acumular +USD ${hardenedReserveGain.toLocaleString('es-AR')}M netos (meta: ${formatUsdM(nextTargetReserves)}), tasa real positiva y cero emisión.`,
    };

    return {
      updatedSnapshot,
      nextAgreement,
      summaryText: `Mesa FMI (${audit.dateLabel}): Adelantamiento de Desembolsos aprobado (+${formatUsdM(advanceUsdM)}, 125% anticipado). Exige plan correctivo de 2 turnos y meta exigente de +USD ${hardenedReserveGain.toLocaleString('es-AR')}M netos al Mes ${nextAuditMonth}.`,
      sectorUpdate: {
        economyMinistry:
          'El adelantamiento de desembolsos del FMI refuerza la liquidez del Tesoro y reduce tensión cambiaria de corto plazo.',
        banks: 'Los bancos valoran el refuerzo inmediato en reservas netas para contener expectativas.',
      },
      waiverGranted: true,
      advanceGranted: true,
    };
  }

  // Option B / Fallback: Reject targets / Suspend IMF Agreement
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
    advanceGranted: false,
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
  /** Optional deterministic Congress legislative bill trigger override (used in tests/demos) */
  forcedLegislativeBillType?: LegislativeBillType | null;
  /** Optional random generator override for deterministic Legislative Agenda tests */
  legislativeRandomFn?: () => number;
  /** Disable random Legislative Agenda triggers (e.g., autopilot counterfactual comparison) */
  disableRandomLegislativeBills?: boolean;
  /** Etapa 5: Optional deterministic Banking Stress trigger override (used in tests/demos) */
  forcedBankingStress?: boolean;
  /** Etapa 5: Disable random Banking Stress triggers */
  disableRandomBankingStress?: boolean;
  /** Etapa 5: Optional random generator override for Banking Stress triggers */
  bankingStressRandomFn?: () => number;
  /** Etapa 6: Optional deterministic Crisis Room scenario trigger override */
  forcedCrisisScenario?: CrisisRoomScenarioId | null;
  /** Etapa 6: Disable random Crisis Room triggers */
  disableRandomCrisisRoom?: boolean;
  /** Etapa 6: Optional random generator override for Crisis Room triggers */
  crisisRoomRandomFn?: () => number;
  /** Systemic Event Director: optional RNG override for deterministic tests */
  eventRandomFn?: () => number;
  /** Systemic Event Director: disable random systemic events (e.g., autopilot counterfactual) */
  disableEventDirector?: boolean;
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
  seasonalCycle?: SeasonalCycleStatus;
  legislativeEvent?: string | null;
  fxBandCeilingDefenseUsdM?: number;
  informativeBandRateHikeTna?: number;
  conditionalBuyTriggered?: boolean;
  conditionalBuyExecutedUsdM?: number;
  pgnmLiquidationUsdM?: number;
  blendReserveDeltaUsdM?: number;
  circuitBreakerTriggered?: boolean;
  circuitBreakerEvent?: string | null;
  productiveCreditReliefPts?: number;
  bondIntegrationRemuneratedReliefTrn?: number;
  stockCepoReservesDrainUsdM?: number;
  stockCepoGapShockPp?: number;
  swapTranchesMonthlyCostUsdM?: number;
  treasuryAccountFlowTrn?: number;
  fiscalPactEvent?: string | null;
  diplomacyEvent?: string | null;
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
    rateCorridorMode:
      policy.rateCorridorMode === 'real-rate-target' ? 'real-rate-target' : 'manual-tna',
    targetRealSpreadPp: policy.targetRealSpreadPp ?? 2.0,
    minPlazoFijoRateTna: policy.minPlazoFijoRateTna ?? policy.policyRateTna,
    term90DayBonusPct: normalizeTerm90DayBonusPct(policy.term90DayBonusPct),
    termBonusTenorDays: normalizeTermBonusTenorDays(policy.termBonusTenorDays),
    reserveRequirementPct: policy.reserveRequirementPct,
    encajePesoSightPct: policy.encajePesoSightPct,
    encajePesoTermPct: policy.encajePesoTermPct,
    encajeUsdPct: policy.encajeUsdPct,
    termEncajeBondIntegrationPct: policy.termEncajeBondIntegrationPct ?? 0,
    productiveCreditQuotaPct: normalizeProductiveCreditQuotaPct(policy.productiveCreditQuotaPct),
    pgnmLimitPct: normalizePgnmLimitPct(policy.pgnmLimitPct),
    exchangeRegime: deriveExchangeRegimeFromCepo(policy.cepoLayers),
    cepoLayers: { ...policy.cepoLayers },
    cepoStockDebtRestriction: policy.cepoStockDebtRestriction,
    crawlingPegRatePct: policy.crawlingPegRatePct,
    fxInterventionUsdM: policy.fxInterventionUsdM,
    conditionalBuyEnabled: Boolean(policy.conditionalBuyEnabled),
    conditionalBuyQuotaUsdM: Math.round(safeClamp(policy.conditionalBuyQuotaUsdM ?? 500, 0, 2000, 500)),
    conditionalBuyUnlimited: Boolean(policy.conditionalBuyUnlimited),
    fxCircuitBreakerEnabled: Boolean(policy.fxCircuitBreakerEnabled),
    exportBlendScheme: normalizeExportBlendScheme(policy.exportBlendScheme),
    sterilizationPct: policy.sterilizationPct,
    sterilizationStrategy: normalizeSterilizationStrategy(policy.sterilizationStrategy),
    rofexIntervention: policy.rofexIntervention,
    treasuryAssistance: policy.treasuryAssistance,
    currencyCompetitionEnabled: Boolean(policy.currencyCompetitionEnabled),
    usdCreditNonExportersEnabled: Boolean(policy.usdCreditNonExportersEnabled),
    cerIssuanceSharePct: normalizeCerIssuanceSharePct(policy.cerIssuanceSharePct),
    utilityTariffPace: normalizeUtilityTariffPace(policy.utilityTariffPace),
    ...(policy.ministerPolicy
      ? {
          ministerPolicy: {
            ...policy.ministerPolicy,
            ...(policy.ministerPolicy.differentiatedRetentions
              ? { differentiatedRetentions: { ...policy.ministerPolicy.differentiatedRetentions } }
              : {}),
            ...(policy.ministerPolicy.taxMatrix
              ? { taxMatrix: { ...policy.ministerPolicy.taxMatrix } }
              : {}),
            ...(policy.ministerPolicy.tariffSegments
              ? { tariffSegments: { ...policy.ministerPolicy.tariffSegments } }
              : {}),
          },
        }
      : {}),
  };
}

export function areControlsModified(
  current: PolicyDecision,
  baseline: Omit<PolicyDecision, 'statement'>
): boolean {
  const currentMode = current.rateCorridorMode === 'real-rate-target' ? 'real-rate-target' : 'manual-tna';
  const baselineMode = baseline.rateCorridorMode === 'real-rate-target' ? 'real-rate-target' : 'manual-tna';
  return (
    current.policyRateTna !== baseline.policyRateTna ||
    (current.activeRepoRateTna ?? Math.min(MAX_POLICY_RATE_TNA, current.policyRateTna + 15)) !==
      (baseline.activeRepoRateTna ?? Math.min(MAX_POLICY_RATE_TNA, baseline.policyRateTna + 15)) ||
    currentMode !== baselineMode ||
    (currentMode === 'real-rate-target' &&
      (current.targetRealSpreadPp ?? 2.0) !== (baseline.targetRealSpreadPp ?? 2.0)) ||
    (current.minPlazoFijoRateTna ?? current.policyRateTna) !==
      (baseline.minPlazoFijoRateTna ?? baseline.policyRateTna) ||
    normalizeTerm90DayBonusPct(current.term90DayBonusPct) !==
      normalizeTerm90DayBonusPct(baseline.term90DayBonusPct) ||
    normalizeTermBonusTenorDays(current.termBonusTenorDays) !==
      normalizeTermBonusTenorDays(baseline.termBonusTenorDays) ||
    current.reserveRequirementPct !== baseline.reserveRequirementPct ||
    (current.encajePesoSightPct ?? Math.round(current.reserveRequirementPct * 1.15)) !==
      (baseline.encajePesoSightPct ?? Math.round(baseline.reserveRequirementPct * 1.15)) ||
    (current.encajePesoTermPct ?? Math.round(current.reserveRequirementPct * 0.72)) !==
      (baseline.encajePesoTermPct ?? Math.round(baseline.reserveRequirementPct * 0.72)) ||
    (current.encajeUsdPct ?? 25) !== (baseline.encajeUsdPct ?? 25) ||
    (current.termEncajeBondIntegrationPct ?? 0) !== (baseline.termEncajeBondIntegrationPct ?? 0) ||
    normalizeProductiveCreditQuotaPct(current.productiveCreditQuotaPct) !==
      normalizeProductiveCreditQuotaPct(baseline.productiveCreditQuotaPct) ||
    normalizePgnmLimitPct(current.pgnmLimitPct) !== normalizePgnmLimitPct(baseline.pgnmLimitPct) ||
    current.crawlingPegRatePct !== baseline.crawlingPegRatePct ||
    current.fxInterventionUsdM !== baseline.fxInterventionUsdM ||
    Boolean(current.conditionalBuyEnabled) !== Boolean(baseline.conditionalBuyEnabled) ||
    (Boolean(current.conditionalBuyEnabled) &&
      (Boolean(current.conditionalBuyUnlimited) !== Boolean(baseline.conditionalBuyUnlimited) ||
        (!current.conditionalBuyUnlimited &&
          (current.conditionalBuyQuotaUsdM ?? 500) !== (baseline.conditionalBuyQuotaUsdM ?? 500)))) ||
    Boolean(current.fxCircuitBreakerEnabled) !== Boolean(baseline.fxCircuitBreakerEnabled) ||
    normalizeExportBlendScheme(current.exportBlendScheme) !==
      normalizeExportBlendScheme(baseline.exportBlendScheme) ||
    current.sterilizationPct !== baseline.sterilizationPct ||
    normalizeSterilizationStrategy(current.sterilizationStrategy) !==
      normalizeSterilizationStrategy(baseline.sterilizationStrategy) ||
    current.rofexIntervention !== baseline.rofexIntervention ||
    current.treasuryAssistance !== baseline.treasuryAssistance ||
    current.cepoLayers.importQuotas !== baseline.cepoLayers.importQuotas ||
    current.cepoLayers.financialDollarIntervention !==
      baseline.cepoLayers.financialDollarIntervention ||
    current.cepoLayers.retailSavingsRestriction !== baseline.cepoLayers.retailSavingsRestriction ||
    Boolean(current.cepoStockDebtRestriction) !== Boolean(baseline.cepoStockDebtRestriction) ||
    Boolean(current.currencyCompetitionEnabled) !== Boolean(baseline.currencyCompetitionEnabled) ||
    Boolean(current.usdCreditNonExportersEnabled) !==
      Boolean(baseline.usdCreditNonExportersEnabled) ||
    normalizeCerIssuanceSharePct(current.cerIssuanceSharePct) !==
      normalizeCerIssuanceSharePct(baseline.cerIssuanceSharePct) ||
    normalizeUtilityTariffPace(current.utilityTariffPace) !==
      normalizeUtilityTariffPace(baseline.utilityTariffPace) ||
    JSON.stringify(current.ministerPolicy ?? null) !== JSON.stringify(baseline.ministerPolicy ?? null)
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
  const safeTna = resolveEffectivePassiveRateTna(policy, current);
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
  const blendScheme = normalizeExportBlendScheme(policy.exportBlendScheme);
  const blendPurchaseUsdM = EXPORT_BLEND_SPECS[blendScheme].officialPurchaseUsdM;
  const blendBuyPesosTrn =
    blendPurchaseUsdM > 0
      ? round2(safeClamp((blendPurchaseUsdM * current.officialFx) / 1_000_000, 0, 80, 0))
      : 0;

  const conditionalStatus = computeConditionalFxBuyStatus(current, policy);
  const conditionalBuyPesosTrn =
    conditionalStatus.executedUsdM > 0
      ? round2(safeClamp((conditionalStatus.executedUsdM * current.officialFx) / 1_000_000, 0, 80, 0))
      : 0;

  const prevPgnm = normalizePgnmLimitPct(current.pgnmLimitPct);
  const nextPgnm = normalizePgnmLimitPct(policy.pgnmLimitPct);
  const pgnmLiquidationUsdM = nextPgnm < prevPgnm ? ((prevPgnm - nextPgnm) / 10) * 350 : 0;
  const pgnmBuyPesosTrn =
    pgnmLiquidationUsdM > 0
      ? round2(safeClamp((pgnmLiquidationUsdM * current.officialFx) / 1_000_000, 0, 80, 0))
      : 0;

  const spotFxBuyPesosTrn =
    safeFxInt > 0 ? round2(safeClamp((safeFxInt * current.officialFx) / 1_000_000, 0, 100, 0)) : 0;
  const fxBuyPesosTrn = round2(
    spotFxBuyPesosTrn +
      exportDollarBuyPesosTrn +
      blendBuyPesosTrn +
      conditionalBuyPesosTrn +
      pgnmBuyPesosTrn
  );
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
  const distrustPremiumTna = current.marketMemory?.distrustPremiumTna ?? 0;
  const distrustScore = current.marketMemory?.distrustScore ?? 0;
  const traitMods = getActiveTraitModifiers(current.presidentTraits);

  if (strategy === 'absorb-quantity') {
    const basePremiumTna = safeClamp(5 + marketStress * 20, 5, 25, 10);
    const archetypeAdj = isPragmaticDesk ? basePremiumTna * 0.65 : basePremiumTna;
    const hawkDiscounted = archetypeAdj * (1 - traitMods.auctionPremiumDiscountPct);
    const ratePremiumTna = round1(
      safeClamp(hawkDiscounted + distrustPremiumTna, 3, 42, 10),
      10
    );
    const effectiveLetrasTna = round1(
      safeClamp(safeTna + ratePremiumTna, 10, MAX_POLICY_RATE_TNA + 100, safeTna),
      safeTna
    );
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
  const distrustRolloverPenalty = Math.min(12, distrustScore * 2.5);
  const rawRollover =
    98 -
    confidenceDeficit * 34 -
    inflationStress * 18 +
    safeClamp(realRateDiffPct * 3.5, -18, 10, 0) +
    ratingRolloverAdj +
    archetypeRolloverAdj -
    distrustRolloverPenalty;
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
  worldMutators?: WorldSeedMutators;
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
  const mutatorBoost =
    options?.worldMutators?.contextoGlobal === 'SHOCK_EXTERNO_FED'
      ? 1.25
      : options?.worldMutators?.climaCiclo === 'LA_NINA_SEVERA'
        ? 1.15
        : options?.worldMutators?.contextoGlobal === 'VIENTO_DE_COLA'
          ? 0.85
          : 1.0;

  let triggerProb = 0;
  if (count === 0) {
    // Dynamic cumulative hazard (no fixed calendar month trigger)
    if (nextMonth >= 6) {
      triggerProb = Math.min(0.45, (0.06 + (nextMonth - 6) * 0.018) * mutatorBoost);
    }
  } else if (count === 1) {
    // Secondary dynamic hazard after cooldown window
    if (nextMonth >= 20) {
      triggerProb = Math.min(0.3, (0.06 + Math.max(0, nextMonth - 20) * 0.011) * mutatorBoost);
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
  const policyRateTna = Math.round(safeClamp(snapshot.policyRateTna, 10, MAX_POLICY_RATE_TNA, 50));
  const policyRateTem = tnaToTem(policyRateTna);
  const reserveRequirementPct = Math.round(safeClamp(snapshot.reserveRequirementPct, 5, 60, 25));
  const treasuryDeficitTrn = round2(safeFinite(snapshot.treasuryDeficitTrn, 1.0), 1.0);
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

  const encajePesoSightPct = Math.round(
    safeClamp(
      snapshot.encajePesoSightPct ?? Math.round(reserveRequirementPct * 1.15),
      10,
      70,
      30
    )
  );
  const encajePesoTermPct = Math.round(
    safeClamp(
      snapshot.encajePesoTermPct ?? Math.round(reserveRequirementPct * 0.72),
      5,
      50,
      18
    )
  );
  const encajeUsdPct = Math.round(safeClamp(snapshot.encajeUsdPct ?? 25, 10, 60, 25));
  const termEncajeBondIntegrationPct = Math.round(
    safeClamp(snapshot.termEncajeBondIntegrationPct ?? 0, 0, 40, 0)
  );
  const productiveCreditQuotaPct = normalizeProductiveCreditQuotaPct(
    snapshot.productiveCreditQuotaPct
  );
  const commercialDebtStockUsdB = round1(
    safeClamp(
      snapshot.commercialDebtStockUsdB ??
        getDefaultCommercialDebtStockUsdB(snapshot.scenarioId, countActiveCepoLayers(cepoLayers)),
      0,
      60,
      18
    )
  );
  const cepoStockDebtRestriction =
    snapshot.cepoStockDebtRestriction !== undefined
      ? Boolean(snapshot.cepoStockDebtRestriction)
      : countActiveCepoLayers(cepoLayers) > 0 && commercialDebtStockUsdB > 8;
  const boprealLiabilityUsdM = Math.round(
    safeClamp(snapshot.boprealLiabilityUsdM ?? 0, 0, 50000, 0)
  );
  const activeSwapTranches: SwapTrancheId[] = Array.isArray(snapshot.activeSwapTranches)
    ? snapshot.activeSwapTranches.filter(
        (id): id is SwapTrancheId =>
          id === 'pboc-tranche-1' || id === 'bis-repo-line' || id === 'caf-bridge'
      )
    : [];
  const letrasIntransferiblesUsdM = Math.round(
    safeClamp(
      snapshot.letrasIntransferiblesUsdM ?? getDefaultLetrasIntransferiblesUsdM(snapshot.scenarioId),
      0,
      90000,
      24000
    )
  );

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

  const realSolvency = computeBcraRealSolvency(
    {
      netReservesUsdM,
      usdDepositEncajesUsdM,
      activeSwapsUsdM,
      monetaryBaseTrn,
      remuneratedLiabilitiesTrn,
      officialFx,
      boprealLiabilityUsdM,
      letrasIntransferiblesUsdM,
      scenarioId: snapshot.scenarioId,
    },
    snapshot.realSolvency && snapshot.realSolvency.openRofexNotionalUsdM > 0
      ? [
          {
            id: 'rofex-carry',
            issuedMonth: 1,
            maturityMonth: 4,
            level: 'low',
            notionalUsdM: snapshot.realSolvency.openRofexNotionalUsdM,
            strikeFx: officialFx,
          },
        ]
      : []
  );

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
    encajePesoSightPct,
    encajePesoTermPct,
    encajeUsdPct,
    termEncajeBondIntegrationPct,
    productiveCreditQuotaPct,
    cepoStockDebtRestriction,
    commercialDebtStockUsdB,
    boprealLiabilityUsdM,
    lastBoprealNotice: snapshot.lastBoprealNotice ?? null,
    activeSwapTranches,
    lastSwapTrancheNotice: snapshot.lastSwapTrancheNotice ?? null,
    letrasIntransferiblesUsdM,
    realSolvency,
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
              MAX_POLICY_RATE_TNA,
              Math.min(MAX_POLICY_RATE_TNA, policyRateTna + 15)
            )
          )
        : undefined,
    minPlazoFijoRateTna:
      snapshot.minPlazoFijoRateTna !== undefined
        ? Math.round(safeClamp(snapshot.minPlazoFijoRateTna, 10, MAX_POLICY_RATE_TNA, policyRateTna))
        : undefined,
    term90DayBonusPct:
      snapshot.term90DayBonusPct !== undefined
        ? normalizeTerm90DayBonusPct(snapshot.term90DayBonusPct)
        : undefined,
    termBonusTenorDays:
      snapshot.termBonusTenorDays !== undefined
        ? normalizeTermBonusTenorDays(snapshot.termBonusTenorDays)
        : undefined,
    pgnmLimitPct:
      snapshot.pgnmLimitPct !== undefined
        ? normalizePgnmLimitPct(snapshot.pgnmLimitPct)
        : undefined,
    exportBlendScheme:
      snapshot.exportBlendScheme !== undefined
        ? normalizeExportBlendScheme(snapshot.exportBlendScheme)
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
    fiscalDisciplineStreak: Math.max(0, Math.round(safeFinite(snapshot.fiscalDisciplineStreak ?? 0, 0))),
    treasuryInterestCostTrn:
      snapshot.treasuryInterestCostTrn !== undefined
        ? round2(Math.max(0, safeFinite(snapshot.treasuryInterestCostTrn, 0)), 0)
        : undefined,
    treasuryFinancialBalanceTrn:
      snapshot.treasuryFinancialBalanceTrn !== undefined
        ? round2(safeFinite(snapshot.treasuryFinancialBalanceTrn, treasuryDeficitTrn), treasuryDeficitTrn)
        : undefined,
    lastTreasurySurplusAllocation: snapshot.lastTreasurySurplusAllocation ?? null,
    treasuryFxBufferUsdM: Math.max(0, Math.round(safeFinite(snapshot.treasuryFxBufferUsdM ?? 0, 0))),
    congress: normalizeCongressState(
      snapshot.congress,
      normalizeMinisterState(snapshot.minister).partyAffiliation ?? 'lla',
      Math.round(safeClamp(snapshot.month, -12, 999, 1))
    ),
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
    mandateLengthMonths:
      snapshot.mandateLengthMonths !== undefined
        ? Math.round(safeClamp(snapshot.mandateLengthMonths, 12, 96, TOTAL_MANDATE_MONTHS))
        : undefined,
    marketMemory: snapshot.marketMemory
      ? normalizeMarketMemoryState(snapshot.marketMemory, snapshot.nominalAnchor?.regime)
      : createInitialMarketMemory(snapshot.nominalAnchor?.regime),
    activeLegislativeBill: snapshot.activeLegislativeBill ?? null,
    lastLegislativeNotice: snapshot.lastLegislativeNotice ?? null,
    presidentTraits: snapshot.presidentTraits
      ? normalizePresidentTraitTree(snapshot.presidentTraits, snapshot.playerRole)
      : createInitialPresidentTraitTree(snapshot.playerRole),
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
    treasuryAccountBalanceTrn: round2(
      Math.max(0.05, safeFinite(snapshot.treasuryAccountBalanceTrn ?? 1.4, 1.4)),
      1.4
    ),
    lastTreasuryAccountFlowTrn: round2(safeFinite(snapshot.lastTreasuryAccountFlowTrn ?? 0, 0), 0),
    activeFiscalPact: snapshot.activeFiscalPact ? { ...snapshot.activeFiscalPact } : null,
    lastFiscalCoordinationNotice: snapshot.lastFiscalCoordinationNotice ?? null,
    lastProfitDistributionNotice: snapshot.lastProfitDistributionNotice ?? null,
    chinaSwapFreeUse: normalizeChinaSwapFreeUseState(snapshot.chinaSwapFreeUse),
    smlBrazil: normalizeSmlBrazilState(snapshot.smlBrazil),
    investorRoadshow: normalizeInvestorRoadshowState(snapshot.investorRoadshow),
    multilateralCredits: normalizeMultilateralCreditsState(snapshot.multilateralCredits),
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
      roadshowCountryRiskBonusBps: snapshot.investorRoadshow?.countryRiskBonusBps ?? 0,
      multilateralRiskReliefBps: (snapshot.multilateralCredits?.disbursedIds?.length ?? 0) * 30,
    }),
    bimonetarism: normalizeBimonetarismState(snapshot.bimonetarism),
    debtMicrostructure: normalizeDebtMicrostructureState(snapshot.debtMicrostructure),
    unionTariff: normalizeUnionTariffState(snapshot.unionTariff, monthlyInflation),
    pendingBankingStress: snapshot.pendingBankingStress ?? null,
    lastBankingStressNotice: snapshot.lastBankingStressNotice ?? null,
    goldOperations: normalizeGoldOperationsState(snapshot.goldOperations),
    normativaComA: normalizeNormativaComA(snapshot.normativaComA),
    governance: normalizeGovernanceState(snapshot.governance),
    baseMoneyFactorsHistory: Array.isArray(snapshot.baseMoneyFactorsHistory)
      ? snapshot.baseMoneyFactorsHistory.slice(-96)
      : [],
    irreversibleRegime:
      snapshot.irreversibleRegime === 'strict-currency-board' ||
      snapshot.irreversibleRegime === 'full-dollarization'
        ? snapshot.irreversibleRegime
        : 'none',
    secondMandateActive: Boolean(snapshot.secondMandateActive),
    pendingCrisisRoom: snapshot.pendingCrisisRoom ?? null,
    lastCrisisRoomNotice: snapshot.lastCrisisRoomNotice ?? null,
    crisisRoomCount: Math.max(0, Math.round(safeFinite(snapshot.crisisRoomCount ?? 0, 0))),
    provincialQuasiCurrency: normalizeProvincialQuasiCurrency(snapshot.provincialQuasiCurrency),
    crowdingOut: normalizeCrowdingOut(snapshot.crowdingOut),
    arcaFxAudit: normalizeArcaFxAudit(snapshot.arcaFxAudit, fxGap),
    microstructure: normalizeMicrostructure(snapshot.microstructure),
    institutionalCapital: normalizeInstitutionalCapital(snapshot.institutionalCapital, credibility),
    offTheRecordIntel:
      Array.isArray(snapshot.offTheRecordIntel) && snapshot.offTheRecordIntel.length >= 2
        ? snapshot.offTheRecordIntel.slice(0, 3)
        : generateOffTheRecordIntel({
            ...snapshot,
            fxGap,
            netReservesUsdM,
            activityIndex,
            treasuryDeficitTrn,
            monthlyInflation,
            provincialQuasiCurrency: normalizeProvincialQuasiCurrency(snapshot.provincialQuasiCurrency),
            crowdingOut: normalizeCrowdingOut(snapshot.crowdingOut),
            microstructure: normalizeMicrostructure(snapshot.microstructure),
          }),
    monetaryLagPipeline: normalizeMonetaryLagPipeline(snapshot.monetaryLagPipeline),
    boardMinutes: Array.isArray(snapshot.boardMinutes)
      ? snapshot.boardMinutes.slice(-48)
      : undefined,
    playerRole: snapshot.playerRole === 'economy-minister' ? 'economy-minister' : 'bcra-president',
    ministerModeState:
      snapshot.playerRole === 'economy-minister' || snapshot.ministerModeState
        ? normalizeMinisterModeState(snapshot.ministerModeState)
        : undefined,
    sefycSupervision: normalizeSefycState(snapshot.sefycSupervision),
    fiscalProgram: snapshot.fiscalProgram,
    bcraIdentityName: snapshot.bcraIdentityName,
    geopolitics: normalizeGeopoliticsState(snapshot.geopolitics, {
      ...snapshot,
      netReservesUsdM,
      fxGap,
      monthlyInflation,
      chinaSwapFreeUse: normalizeChinaSwapFreeUseState(snapshot.chinaSwapFreeUse),
    }),
    microStreet: normalizeMicroStreetState(snapshot.microStreet, {
      ...snapshot,
      itcrm,
    }),
    cabinetDynamics: normalizeCabinetDynamicsState(snapshot.cabinetDynamics, snapshot),
    ...(() => {
      const normalizedStruct = normalizeStructuralMechanicsState(
        snapshot.structuralMechanics
          ? {
              ...snapshot.structuralMechanics,
              ...(typeof snapshot.silobolsasStock === 'number' && Number.isFinite(snapshot.silobolsasStock)
                ? { silobolsasStock: snapshot.silobolsasStock }
                : {}),
              ...(typeof snapshot.inflacionReprimida === 'number' && Number.isFinite(snapshot.inflacionReprimida)
                ? { inflacionReprimida: snapshot.inflacionReprimida }
                : {}),
            }
          : snapshot.silobolsasStock !== undefined || snapshot.inflacionReprimida !== undefined
            ? {
                ...(typeof snapshot.silobolsasStock === 'number' ? { silobolsasStock: snapshot.silobolsasStock } : {}),
                ...(typeof snapshot.inflacionReprimida === 'number' ? { inflacionReprimida: snapshot.inflacionReprimida } : {}),
              }
            : undefined,
        {
          ...snapshot,
          monetaryBaseTrn,
          remuneratedLiabilitiesTrn,
          fxGap,
          monthlyInflation,
          policyRateTna,
          itcrm,
          netReservesUsdM,
          activityIndex,
        }
      );
      const normalizedWave2 = normalizeStructuralWave2State(
        snapshot.structuralWave2
          ? {
              ...snapshot.structuralWave2,
              ...(typeof snapshot.stockGanadero === 'number' && Number.isFinite(snapshot.stockGanadero)
                ? { stockGanadero: snapshot.stockGanadero }
                : {}),
              ...(typeof snapshot.stockInsumosImportados === 'number' && Number.isFinite(snapshot.stockInsumosImportados)
                ? { stockInsumosImportadosPct: snapshot.stockInsumosImportados }
                : {}),
            }
          : undefined,
        {
          ...snapshot,
          monthlyInflation,
          netReservesUsdM,
          activityIndex,
          officialFx,
        }
      );
      const normalizedWave3 = normalizeStructuralWave3State(
        snapshot.structuralWave3
          ? {
              ...snapshot.structuralWave3,
              ...(typeof snapshot.creditoPrivadoPBI === 'number' && Number.isFinite(snapshot.creditoPrivadoPBI)
                ? { creditoPrivadoPBI: snapshot.creditoPrivadoPBI }
                : {}),
              ...(typeof snapshot.deudaComercialImportadores === 'number' && Number.isFinite(snapshot.deudaComercialImportadores)
                ? { deudaComercialImportadores: snapshot.deudaComercialImportadores }
                : {}),
            }
          : undefined,
        {
          ...snapshot,
          monthlyInflation,
          netReservesUsdM,
          activityIndex,
          officialFx,
          fxGap,
          itcrm,
          commercialDebtStockUsdB,
          boprealLiabilityUsdM,
        }
      );
      const normalizedNationalAccounts = normalizeNationalAccountsState(
        snapshot.nationalAccounts
          ? {
              ...snapshot.nationalAccounts,
              ...(typeof snapshot.pbiNominalUSD === 'number' && Number.isFinite(snapshot.pbiNominalUSD)
                ? { pbiNominalUSD: snapshot.pbiNominalUSD }
                : {}),
              ...(typeof snapshot.pbiRealIndice === 'number' && Number.isFinite(snapshot.pbiRealIndice)
                ? { pbiRealIndice: snapshot.pbiRealIndice }
                : {}),
              ...(typeof snapshot.emaeMensual === 'number' && Number.isFinite(snapshot.emaeMensual)
                ? { emaeMensual: snapshot.emaeMensual }
                : {}),
              ...(typeof snapshot.emaeInteranual === 'number' && Number.isFinite(snapshot.emaeInteranual)
                ? { emaeInteranual: snapshot.emaeInteranual }
                : {}),
            }
          : undefined,
        {
          ...snapshot,
          monthlyInflation,
          policyRateTem,
          netReservesUsdM,
          activityIndex,
          officialFx,
          fxGap,
          itcrm,
          treasuryDeficitTrn,
          activeSwapsUsdM,
          boprealLiabilityUsdM,
          globalContext,
          structuralWave2: normalizedWave2,
          structuralWave3: normalizedWave3,
          creditoPrivadoPBI: normalizedWave3.creditoPrivadoPBI,
        }
      );
      const normalizedWave4 = normalizeStructuralWave4State(
        snapshot.structuralWave4
          ? {
              ...snapshot.structuralWave4,
              ...(typeof snapshot.balanzaEnergeticaAnual === 'number' && Number.isFinite(snapshot.balanzaEnergeticaAnual)
                ? { balanzaEnergeticaAnual: snapshot.balanzaEnergeticaAnual }
                : {}),
              ...(typeof snapshot.capacidadEvacuacionDuctos === 'number' && Number.isFinite(snapshot.capacidadEvacuacionDuctos)
                ? { capacidadEvacuacionDuctos: snapshot.capacidadEvacuacionDuctos }
                : {}),
              ...(typeof snapshot.seguridadJuridica === 'number' && Number.isFinite(snapshot.seguridadJuridica)
                ? { seguridadJuridica: snapshot.seguridadJuridica }
                : {}),
            }
          : undefined,
        {
          ...snapshot,
          officialFx,
          financialFx,
          fxGap,
          credibility,
          politicalTension,
        }
      );
      const normalizedTemporalCash = normalizeTemporalCashState(
        snapshot.temporalCash
          ? {
              ...snapshot.temporalCash,
              ...(Array.isArray(snapshot.delayedEffectsQueue)
                ? { delayedEffectsQueue: snapshot.delayedEffectsQueue }
                : {}),
              ...(typeof snapshot.cajaCUT === 'number' && Number.isFinite(snapshot.cajaCUT)
                ? {
                    cutCashFlow: {
                      ...snapshot.temporalCash.cutCashFlow,
                      cajaCUT: snapshot.cajaCUT,
                    },
                  }
                : {}),
            }
          : undefined,
        {
          ...snapshot,
          officialFx,
          monthlyInflation,
          activityIndex,
          emaeMensual: normalizedNationalAccounts.emaeMensual,
          treasuryAccountBalanceTrn: snapshot.treasuryAccountBalanceTrn,
          treasuryFxBufferUsdM: snapshot.treasuryFxBufferUsdM,
        }
      );
      const normalizedRivalry = normalizeCounterpartRivalryState(
        snapshot.counterpartRivalry,
        snapshot
      );
      const normalizedEventDirector = normalizeEventDirectorState(
        snapshot.eventDirector,
        snapshot.worldSeed
      );
      return {
        structuralMechanics: normalizedStruct,
        silobolsasStock: normalizedStruct.silobolsasStock,
        inflacionReprimida: normalizedStruct.inflacionReprimida,
        structuralWave2: normalizedWave2,
        stockGanadero: normalizedWave2.stockGanadero,
        stockInsumosImportados: normalizedWave2.stockInsumosImportadosPct,
        structuralWave3: normalizedWave3,
        deficitEmpresasPublicas: normalizedWave3.deficitEmpresasPublicas,
        creditoPrivadoPBI: normalizedWave3.creditoPrivadoPBI,
        deudaComercialImportadores: commercialDebtStockUsdB,
        nationalAccounts: normalizedNationalAccounts,
        pbiNominalUSD: normalizedNationalAccounts.pbiNominalUSD,
        pbiRealIndice: normalizedNationalAccounts.pbiRealIndice,
        emaeMensual: normalizedNationalAccounts.emaeMensual,
        emaeInteranual: normalizedNationalAccounts.emaeInteranual,
        pbiPerCapitaUSD: normalizedNationalAccounts.pbiPerCapitaUSD,
        deudaPbiRatio: normalizedNationalAccounts.deudaPbiRatio,
        deficitFiscalPbi: normalizedNationalAccounts.deficitFiscalPbi,
        structuralWave4: normalizedWave4,
        balanzaEnergeticaAnual: normalizedWave4.balanzaEnergeticaAnual,
        capacidadEvacuacionDuctos: normalizedWave4.capacidadEvacuacionDuctos,
        dolarCriptoUsdtFx: normalizedWave4.dolarCriptoUsdtFx,
        seguridadJuridica: normalizedWave4.seguridadJuridica,
        temporalCash: normalizedTemporalCash,
        delayedEffectsQueue: normalizedTemporalCash.delayedEffectsQueue,
        cajaCUT: normalizedTemporalCash.cutCashFlow.cajaCUT,
        pendingCashCrisis: snapshot.pendingCashCrisis ?? null,
        counterpartRivalry: normalizedRivalry,
        pendingCabinetArbitration: snapshot.pendingCabinetArbitration ?? null,
        lastTacticalBulletLabel: snapshot.lastTacticalBulletLabel ?? null,
        negotiationHistory: Array.isArray(snapshot.negotiationHistory)
          ? snapshot.negotiationHistory.slice(0, 8)
          : [],
        worldSeed: normalizedEventDirector.worldSeed,
        eventDirector: normalizedEventDirector,
        pendingSystemicEvent: snapshot.pendingSystemicEvent ?? null,
      };
    })(),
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
    safeClamp(Math.max(0.15, safe.treasuryDeficitTrn) * 2.1 + safe.monetaryBaseTrn * 0.08, 1.2, 18.0, 2.8),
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
    const nextTreasuryAcc = round2(
      Math.max(0.05, safeFinite((safe.treasuryAccountBalanceTrn ?? 1.4) + 0.25, 1.4)),
      1.4
    );
    const fxGapBump = round1(
      safeClamp((auction.shortfallTrn / Math.max(5, safe.monetaryBaseTrn)) * 32, 1.5, 9.5, 3.0),
      3.0
    );
    const nextFxGap = round1(safeClamp(safe.fxGap + fxGapBump, 0.5, 280, safe.fxGap));
    const nextSnapshot = sanitizeSnapshot({
      ...safe,
      monetaryBaseTrn: newBase,
      totalMonetaryStockTrn: round2(newBase + safe.remuneratedLiabilitiesTrn),
      treasuryAccountBalanceTrn: nextTreasuryAcc,
      lastTreasuryAccountFlowTrn: 0.25,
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

  const prevTreasuryAcc = safe.treasuryAccountBalanceTrn ?? 1.4;
  const accountDrawdown = round2(
    Math.min(Math.max(0, prevTreasuryAcc - 0.05), auction.shortfallTrn * 0.45),
    0
  );
  const nextTreasuryAcc = round2(Math.max(0.05, prevTreasuryAcc - accountDrawdown), 0.05);
  const nextSnapshot = sanitizeSnapshot({
    ...safe,
    treasuryAccountBalanceTrn: nextTreasuryAcc,
    lastTreasuryAccountFlowTrn: accountDrawdown > 0 ? -accountDrawdown : 0,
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
    summaryText: `Licitación ${auction.dateLabel}: el BCRA mantuvo la independencia monetaria sin comprar bonos (+6 pts credibilidad, Hacienda usó $${accountDrawdown.toFixed(2)} B de su Cuenta Corriente en BCRA, tensión con Economía -14%).`,
    sectorUpdate: {
      economyMinistry:
        'Duro cruce con el BCRA por negarse a sostener la curva de deuda en pesos y obligar a usar depósitos propios.',
      banks: 'Cae la cotización de los bonos soberanos en cartera ante la falta de red de contención del BCRA.',
    },
  };
}

/**
 * Pure deterministic macroeconomic engine (Client-side base calculation).
 */
export function calculateBaseTurn(
  rawCurrent: MacroSnapshot,
  rawPolicy: PolicyDecision,
  shock: EconomicShock,
  context: BaseTurnContext
): BaseTurnCalculation {
  const current = sanitizeSnapshot(rawCurrent);
  const isMinisterRole = current.playerRole === 'economy-minister';
  const aiBcraDecision = isMinisterRole
    ? computeAiBcraPolicy(current, rawPolicy, computeTnaForRealSpread)
    : null;
  const policy: PolicyDecision = aiBcraDecision
    ? { ...aiBcraDecision.policy, ministerPolicy: rawPolicy.ministerPolicy, statement: rawPolicy.statement }
    : rawPolicy;
  const safeTna = resolveEffectivePassiveRateTna(policy, current);
  const depositTna =
    policy.minPlazoFijoRateTna !== undefined
      ? Math.round(safeClamp(policy.minPlazoFijoRateTna, 10, MAX_POLICY_RATE_TNA, safeTna))
      : safeTna;
  const encajeInfo = resolveDifferentiatedEncajeMetrics(policy, current);
  const safeEncajes = encajeInfo.compositeEncajePct;
  const safeFxInt = safeClamp(policy.fxInterventionUsdM, -2000, 2000, 0);
  const safeSterilPct = safeClamp(policy.sterilizationPct, 0, 100, 50);
  const safeCrawlPct = safeClamp(policy.crawlingPegRatePct, 0, 15, 2.0);

  const cepoLayers = normalizeCepoLayers(policy.cepoLayers, policy.exchangeRegime);
  const effectiveRegime = deriveExchangeRegimeFromCepo(cepoLayers);
  const prevCepoLayers = normalizeCepoLayers(current.cepoLayers, current.exchangeRegime);
  const hadCepoBefore = countActiveCepoLayers(prevCepoLayers) > 0;
  const isUnifiedFloatNow = countActiveCepoLayers(cepoLayers) === 0;

  const prevStockRestriction = Boolean(current.cepoStockDebtRestriction);
  const nextStockRestriction =
    policy.cepoStockDebtRestriction !== undefined
      ? Boolean(policy.cepoStockDebtRestriction)
      : prevStockRestriction;
  const currentDebtStockUsdB = current.commercialDebtStockUsdB ?? 0;
  const liftingStockWithBacklog =
    prevStockRestriction && !nextStockRestriction && currentDebtStockUsdB > 8.0;
  const cleanStockRelease =
    prevStockRestriction && !nextStockRestriction && currentDebtStockUsdB <= 8.0;
  const stockCepoReservesDrainUsdM = liftingStockWithBacklog
    ? -Math.min(1200, Math.round((currentDebtStockUsdB - 8.0) * 35))
    : 0;
  const stockCepoGapShockPp = liftingStockWithBacklog
    ? round1(Math.min(11.0, (currentDebtStockUsdB - 8.0) * 0.36))
    : cleanStockRelease
      ? -1.5
      : 0;
  const stockCepoCredDelta = liftingStockWithBacklog ? -3 : cleanStockRelease ? 2 : 0;
  const stockCepoExportersDelta = cleanStockRelease ? 3 : 0;
  const nextCommercialDebtStockUsdB = round1(
    safeClamp(
      liftingStockWithBacklog
        ? currentDebtStockUsdB - Math.min(6.0, currentDebtStockUsdB * 0.25)
        : cleanStockRelease
          ? Math.max(0, currentDebtStockUsdB - Math.min(2.5, currentDebtStockUsdB * 0.4))
          : nextStockRestriction && cepoLayers.importQuotas
            ? currentDebtStockUsdB + 0.3
            : !cepoLayers.importQuotas && current.netReservesUsdM > 0
              ? Math.max(0, currentDebtStockUsdB - 0.2)
              : currentDebtStockUsdB,
      0,
      60,
      currentDebtStockUsdB
    )
  );

  const tem = tnaToTem(safeTna);
  const depositTem = tnaToTem(depositTna);
  const realRateDiffPct = round2(tem - current.monthlyInflation);
  const depositSpreadOverPolicyTem = depositTem - tem;
  const depositGapAdjustmentPp =
    policy.minPlazoFijoRateTna !== undefined && depositTna !== safeTna
      ? depositTna > safeTna
        ? -round2(safeClamp(depositSpreadOverPolicyTem * 1.1, 0, 5.5, 0))
        : round2(safeClamp(-depositSpreadOverPolicyTem * 0.7, 0, 3.0, 0))
      : 0;
  const depositReserveBonusUsdM =
    policy.minPlazoFijoRateTna !== undefined && depositTna > safeTna
      ? Math.round(safeClamp(depositSpreadOverPolicyTem * 28, 0, 180, 0))
      : 0;
  const depositBanksMarginDelta =
    policy.minPlazoFijoRateTna !== undefined && depositTna !== safeTna
      ? depositTna - safeTna > 25
        ? -Math.round(safeClamp((depositTna - safeTna - 20) / 35, 1, 4, 1))
        : safeTna - depositTna > 15
          ? 1
          : 0
      : 0;
  const term90DayBonusPct = normalizeTerm90DayBonusPct(policy.term90DayBonusPct);
  const termBonusTenorDays = normalizeTermBonusTenorDays(policy.termBonusTenorDays);
  const term90DayMigrationShare = getTermMigrationShare(term90DayBonusPct, termBonusTenorDays);
  const termTenorCostMultiplier =
    termBonusTenorDays === 180 ? 1.12 : termBonusTenorDays === 30 ? 0.85 : 1.0;
  const term90DayBonusTnaCost = round2(
    term90DayBonusPct * term90DayMigrationShare * termTenorCostMultiplier
  );
  const term90DayBanksBonus = term90DayBonusPct >= 10 ? 2 : term90DayBonusPct === 5 ? 1 : 0;

  const blendScheme = normalizeExportBlendScheme(policy.exportBlendScheme);
  const blendSpec = EXPORT_BLEND_SPECS[blendScheme];
  const blendReserveDeltaUsdM = blendSpec.reserveDeltaUsdM;
  const blendOfficialPurchaseUsdM = blendSpec.officialPurchaseUsdM;
  const blendGapReliefPp = -blendSpec.gapReliefPp;
  const blendExportersDelta = blendSpec.exportersDelta;
  const blendPesosTrn =
    blendOfficialPurchaseUsdM > 0
      ? round2(safeClamp((blendOfficialPurchaseUsdM * current.officialFx) / 1_000_000, 0, 80, 0))
      : 0;

  const conditionalStatus = computeConditionalFxBuyStatus(current, policy);
  const conditionalBuyTriggered = conditionalStatus.triggered;
  const conditionalBuyExecutedUsdM = conditionalStatus.executedUsdM;
  const conditionalBuyPesosTrn =
    conditionalBuyExecutedUsdM > 0
      ? round2(safeClamp((conditionalBuyExecutedUsdM * current.officialFx) / 1_000_000, 0, 80, 0))
      : 0;

  const prevPgnm = normalizePgnmLimitPct(current.pgnmLimitPct);
  const nextPgnm = normalizePgnmLimitPct(policy.pgnmLimitPct);
  const pgnmReductionSteps = nextPgnm < prevPgnm ? (prevPgnm - nextPgnm) / 10 : 0;
  const pgnmLiquidationUsdM = pgnmReductionSteps * 350;
  const pgnmPesosTrn =
    pgnmLiquidationUsdM > 0
      ? round2(safeClamp((pgnmLiquidationUsdM * current.officialFx) / 1_000_000, 0, 80, 0))
      : 0;
  const pgnmOngoingGapPp =
    nextPgnm === 0 ? -2.2 : nextPgnm === 10 ? -1.0 : nextPgnm === 30 ? 1.2 : 0;
  const pgnmBanksDelta =
    pgnmReductionSteps > 0
      ? -4 * pgnmReductionSteps
      : nextPgnm === 0
        ? -2
        : nextPgnm === 10
          ? -1
          : nextPgnm === 30
            ? 2
            : 0;

  const nextMonth = current.month + 1;

  // Global Macro Context (fluctuates every 3 months; special 2-phase cycle in Súper Ciclo)
  const scenarioId = current.scenarioId;
  const isCurrencyBoardActive =
    Boolean(current.currencyBoardActive) || current.irreversibleRegime === 'strict-currency-board';
  const isFullDollarizationActive = current.irreversibleRegime === 'full-dollarization';
  const isSuperCiclo = scenarioId === 'super-ciclo-commodities';
  const isHotSeat = scenarioId === 'silla-caliente';
  // Etapa 6 + Jurisdicción: Normativa Com. "A" (en modo Ministro delegada automáticamente al BCRA IA)
  const effectiveNormativaComA = isMinisterRole
    ? computeAiBcraNormativaComA(
        current,
        current.ministerModeState?.aiBcraProfile ?? 'gradualista-coordinado'
      )
    : normalizeNormativaComA(current.normativaComA);
  const normativaComAEval = evaluateNormativaComATurn(effectiveNormativaComA);
  const governanceEval = evaluateGovernanceTurnEffects(
    current.governance,
    nextMonth,
    current.treasuryDeficitTrn
  );
  // Under 1:1 Currency Board, Full Dollarization, or enacted Treasury Advances Ban, fiscal emission is prohibited
  const effectiveTreasuryAssistance =
    isCurrencyBoardActive || isFullDollarizationActive || governanceEval.treasuryPrintingBanned
      ? false
      : policy.treasuryAssistance;

  const presidentArchetype = current.presidentArchetype;
  const nextGlobalContext = evolveGlobalContext(current.globalContext, nextMonth, scenarioId, {
    isPreview: context.isPreview,
    forcedBlackSwanId: context.forcedBlackSwanId,
    blackSwanRandomFn: context.blackSwanRandomFn,
    disableRandomBlackSwans: context.disableRandomBlackSwans,
    worldMutators: current.eventDirector?.mutators,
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
  const baseRofexSpec = ROFEX_SPECS[policy.rofexIntervention] ?? ROFEX_SPECS.none;
  const customRofexUsdM =
    typeof policy.rofexCustomUsdM === 'number' && Number.isFinite(policy.rofexCustomUsdM)
      ? Math.round(safeClamp(policy.rofexCustomUsdM, 0, 3000, 0))
      : null;
  const rofexTenorMonths: 3 | 6 = policy.rofexTenorMonths === 6 ? 6 : 3;
  const rofexSpec =
    customRofexUsdM !== null
      ? {
          ...baseRofexSpec,
          notionalUsdM: customRofexUsdM,
          gapReliefPp: round2((customRofexUsdM / 1000) * (rofexTenorMonths === 6 ? 2.15 : 1.75)),
          remReliefPp: round2((customRofexUsdM / 1000) * (rofexTenorMonths === 6 ? 0.35 : 0.25)),
        }
      : baseRofexSpec;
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

  // Phase 2: Market Memory (Consistencia Acumulada vs Prima de Desconfianza), Argentine Seasonality & Dynamic Traits
  const activeMemory = current.marketMemory ?? createInitialMarketMemory(current.nominalAnchor?.regime);
  const anchoringDiscount = activeMemory.anchoringDiscountFactor;
  const distrustGapPp = activeMemory.distrustGapPressurePp;
  const seasonalCycle = getArgentineSeasonalCycle(current.month);
  const traitMods = getActiveTraitModifiers(current.presidentTraits);

  // Phase 3: Fiscal-Monetary Coordination, Treasury Current Account, China Swap Free-Use, Brazil SML, Roadshow & Multilaterals
  const phase3FiscalEval = evaluateTurnFiscalCoordination(current, {
    treasuryAssistance: effectiveTreasuryAssistance,
    realRateDiffPct,
    sterilizationPct: safeSterilPct,
    nextMonth,
  });
  let nextTreasuryAccountBalanceTrn = phase3FiscalEval.nextTreasuryAccountBalanceTrn;
  let treasuryAccountFlowTrn = phase3FiscalEval.treasuryAccountFlowTrn;
  const nextActiveFiscalPact = phase3FiscalEval.nextActiveFiscalPact;
  const fiscalPactEvent = phase3FiscalEval.fiscalPactEvent;

  const currentChinaSwap = normalizeChinaSwapFreeUseState(current.chinaSwapFreeUse);
  const chinaSwapExpiredThisTurn =
    currentChinaSwap.active &&
    currentChinaSwap.expiresMonth !== null &&
    nextMonth > currentChinaSwap.expiresMonth;
  const chinaSwapActiveThisTurn = currentChinaSwap.active && !chinaSwapExpiredThisTurn;
  const chinaSwapImportShieldUsdM = chinaSwapActiveThisTurn
    ? currentChinaSwap.monthlyImportShieldUsdM
    : 0;
  const chinaSwapMonthlyCostUsdM = chinaSwapActiveThisTurn
    ? 55 + (currentChinaSwap.expandedTranches ?? 0) * 30
    : 0;
  const nextChinaSwapFreeUse: ChinaSwapFreeUseState = chinaSwapExpiredThisTurn
    ? {
        ...currentChinaSwap,
        active: false,
        expiresMonth: null,
        notionalUsdM: 3500,
        monthlyImportShieldUsdM: 420,
        expandedTranches: 0,
        lastNotice: `Tramo Libre Disponibilidad PBOC China venció al cierre del Mes ${currentChinaSwap.expiresMonth} (-${formatUsdM(currentChinaSwap.notionalUsdM)} en Reservas Brutas).`,
      }
    : currentChinaSwap;

  const currentSmlBrazil = normalizeSmlBrazilState(current.smlBrazil);
  const smlBrazilSavingsUsdM = currentSmlBrazil.active ? currentSmlBrazil.monthlyUsdSavingsUsdM : 0;
  const smlBrazilGapReliefPp = currentSmlBrazil.active ? -currentSmlBrazil.fxGapReliefPp : 0;
  const smlBrazilExportersDelta = currentSmlBrazil.active ? 2 : 0;

  const currentMultilaterals = normalizeMultilateralCreditsState(current.multilateralCredits);
  const multilateralDebtServiceUsdM = currentMultilaterals.monthlyDebtServiceUsdM;
  const nextMultilateralCooldowns: Partial<Record<MultilateralInstitutionId, number>> = {};
  for (const [k, v] of Object.entries(currentMultilaterals.lastCooldownByInstitution ?? {})) {
    if (typeof v === 'number' && v > 1) {
      nextMultilateralCooldowns[k as MultilateralInstitutionId] = v - 1;
    }
  }
  const nextMultilateralCredits: MultilateralCreditState = {
    ...currentMultilaterals,
    lastCooldownByInstitution: nextMultilateralCooldowns,
  };

  const currentRoadshow = normalizeInvestorRoadshowState(current.investorRoadshow);
  const roadshowCountryRiskBonusBps = currentRoadshow.countryRiskBonusBps;
  const roadshowRatingBonusPts = currentRoadshow.ratingScoreBonusPts;
  const diplomacyNoticeParts: string[] = [];
  if (chinaSwapExpiredThisTurn && nextChinaSwapFreeUse.lastNotice) {
    diplomacyNoticeParts.push(nextChinaSwapFreeUse.lastNotice);
  }
  if (chinaSwapActiveThisTurn) {
    diplomacyNoticeParts.push(
      `Swap China PBOC cubre importaciones (+USD ${chinaSwapImportShieldUsdM}M netos / -$${chinaSwapMonthlyCostUsdM}M interés).`
    );
  }
  if (currentSmlBrazil.active) {
    diplomacyNoticeParts.push(
      `SML Brasil activo (+USD ${smlBrazilSavingsUsdM}M comercio en ARS/BRL, -${currentSmlBrazil.fxGapReliefPp.toFixed(1)} pp brecha).`
    );
  }
  const diplomacyEvent =
    diplomacyNoticeParts.length > 0 ? diplomacyNoticeParts.join(' · ') : null;

  // Unresolved pending Legislative Agenda bill automatically gets enacted unfavorably on turn execution
  const unresolvedPendingBill =
    current.activeLegislativeBill && current.activeLegislativeBill.status === 'pending'
      ? current.activeLegislativeBill
      : null;
  const enactedBillCredDelta = unresolvedPendingBill ? -7 : 0;
  const enactedBillGapPp = unresolvedPendingBill ? 4.8 : 0;
  const enactedBillBanksDelta = unresolvedPendingBill ? -7 : 0;
  const enactedBillDeficitDeltaTrn = unresolvedPendingBill ? 0.35 : 0;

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

  // Apply active Management Style FX correction risk, retail Plazo Fijo gap relief, Export Blend, PGNM, Stock Cepo, Productive Credit, Seasonality, Market Memory, Traits, Legislative & City Leak
  const productiveCreditGapPp =
    encajeInfo.productiveCreditQuotaPct > 0
      ? round1((encajeInfo.productiveCreditQuotaPct / 15) * 0.4)
      : 0;
  const totalPhase2GapDeltaPp =
    seasonalCycle.fxGapImpactPp +
    distrustGapPp +
    traitMods.fxGapDeltaPp +
    enactedBillGapPp +
    phase3FiscalEval.pactGapDeltaPp +
    smlBrazilGapReliefPp;
  if (
    styleFxAnchorGapPp !== 0 ||
    pendingLeakGapPp !== 0 ||
    depositGapAdjustmentPp !== 0 ||
    blendGapReliefPp !== 0 ||
    pgnmOngoingGapPp !== 0 ||
    stockCepoGapShockPp !== 0 ||
    productiveCreditGapPp !== 0 ||
    totalPhase2GapDeltaPp !== 0
  ) {
    nextFxGap = safeClamp(
      nextFxGap +
        styleFxAnchorGapPp +
        pendingLeakGapPp +
        depositGapAdjustmentPp +
        blendGapReliefPp +
        pgnmOngoingGapPp +
        stockCepoGapShockPp +
        productiveCreditGapPp +
        totalPhase2GapDeltaPp,
      0.5,
      280,
      nextFxGap
    );
  }

  // FX Volatility Circuit Breaker (±2.5% threshold flash ROFEX auction / bounded tactical smoothing)
  let circuitBreakerTriggered = false;
  let circuitBreakerReserveCostUsdM = 0;
  let circuitBreakerFlashRofexUsdM = 0;
  let circuitBreakerEvent: string | null = null;
  if (policy.fxCircuitBreakerEnabled && !isCurrencyBoardActive) {
    const gapSpikePp = Math.max(0, nextFxGap - current.fxGap);
    if (officialDevalPct >= 3.5 || safeShockGap >= 4.0 || gapSpikePp >= 4.0 || currencyRunTriggered) {
      circuitBreakerTriggered = true;
      circuitBreakerReserveCostUsdM = Math.min(250, Math.round(90 + gapSpikePp * 18));
      circuitBreakerFlashRofexUsdM = Math.min(350, Math.round(140 + gapSpikePp * 24));
      const trimmedGapPp = round1(safeClamp(Math.max(1.2, gapSpikePp * 0.42), 1.2, 8.5, 2.0));
      nextFxGap = safeClamp(nextFxGap - trimmedGapPp, 0.5, 280, nextFxGap);
      if (effectiveRegime === 'free-float' && officialDevalPct > 6) {
        officialDevalPct = round2(officialDevalPct - Math.min(2.5, (officialDevalPct - 6) * 0.25));
      }
      circuitBreakerEvent = `Circuit Breaker Cambiario (±2,5%) activado: subasta relámpago ROFEX (USD ${circuitBreakerFlashRofexUsdM}M futuros · margen -USD ${circuitBreakerReserveCostUsdM}M) amortiguó -${formatNumber(trimmedGapPp, 1)} pp de salto cambiario.`;
    }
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

  if (rofexSpec.notionalUsdM > 0) {
    const impliedMonthlyCrawl =
      effectiveRegime === 'crawling-peg'
        ? safeCrawlPct
        : effectiveRegime === 'strict-controls'
          ? Math.min(4.5, current.monthlyInflation * 0.48)
          : Math.min(7.5, current.monthlyInflation * 0.72);
    const strikeFx = roundFx(
      safeClamp(
        current.officialFx * Math.pow(1 + impliedMonthlyCrawl / 100, rofexTenorMonths),
        0.5,
        2_000_000,
        current.officialFx
      )
    );
    const derivedLevel =
      policy.rofexIntervention !== 'none'
        ? policy.rofexIntervention
        : rofexSpec.notionalUsdM >= 1500
          ? 'high'
          : rofexSpec.notionalUsdM >= 750
            ? 'medium'
            : 'low';
    survivingContracts.push({
      id: `rofex-m${current.month}-${rofexTenorMonths}m-${rofexSpec.notionalUsdM}`,
      issuedMonth: current.month,
      maturityMonth: current.month + rofexTenorMonths,
      level: derivedLevel,
      notionalUsdM: rofexSpec.notionalUsdM,
      strikeFx,
    });
  }
  if (circuitBreakerTriggered && circuitBreakerFlashRofexUsdM > 0) {
    survivingContracts.push({
      id: `rofex-cb-m${current.month}`,
      issuedMonth: current.month,
      maturityMonth: current.month + 2,
      level: 'low',
      notionalUsdM: circuitBreakerFlashRofexUsdM,
      strikeFx: roundFx(safeClamp(nextOfficialFx * 1.04, 0.5, 2_000_000, nextOfficialFx)),
    });
  }

  // 3. Endogenous interest emission, Rate Corridor, Maturity Wall surcharge & Sterilization Auction
  const corridorMetrics =
    policy.activeRepoRateTna !== undefined
      ? calculateRateCorridorMetrics(safeTna, Math.max(safeTna, policy.activeRepoRateTna))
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
      term90DayBonusTnaCost +
      (corridorMetrics?.endogenousRateAdjustmentPct ?? 0),
    10,
    MAX_POLICY_RATE_TNA + 150,
    auctionMetrics.effectiveLetrasTna
  );
  const effectiveRemuneratedTem =
    maturityWallSurchargeTna !== 0 ||
    term90DayBonusTnaCost !== 0 ||
    (corridorMetrics?.endogenousRateAdjustmentPct ?? 0) !== 0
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

  const bondIntegrationRemuneratedReliefTrn =
    encajeInfo.bondIntegrationPct > 0
      ? round2(
          safeClamp(
            current.remuneratedLiabilitiesTrn *
              (encajeInfo.bondIntegrationPct / 100) *
              (encajeInfo.termPct / 100) *
              0.48,
            0,
            18,
            0
          )
        )
      : 0;
  const effectiveInterestBaseTrn = Math.max(
    0.1,
    current.remuneratedLiabilitiesTrn - bondIntegrationRemuneratedReliefTrn * 0.65
  );

  let endogenousEmissionTrn = round2(
    safeClamp(
      effectiveInterestBaseTrn * (effectiveRemuneratedTem / 100) + indexedDebtServiceTrn,
      0,
      500,
      0
    )
  );
  const rawDeficitNeed = current.treasuryDeficitTrn + safeShockTreas + enactedBillDeficitDeltaTrn;
  const currentDeficitNeed = rawDeficitNeed > 0 ? round2(safeFinite(rawDeficitNeed, 0.8)) : 0;
  const fiscalEmissionTrn =
    effectiveTreasuryAssistance && currentDeficitNeed > 0 ? currentDeficitNeed : 0;

  const fxInterventionPesosTrn = round2(
    safeClamp((safeFxInt * current.officialFx) / 1_000_000, -100, 100, 0)
  );
  const sterilizationRate = safeSterilPct / 100;

  const totalFxPurchasePesosTrn = round2(
    (fxInterventionPesosTrn > 0 ? fxInterventionPesosTrn : 0) +
      exportDollarPesosTrn +
      blendPesosTrn +
      conditionalBuyPesosTrn +
      pgnmPesosTrn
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

  const encajeDelta = encajeInfo.effectiveLiquidityEncajePct - current.reserveRequirementPct;
  const encajeLiquidityFactor = (encajeInfo.effectiveLiquidityEncajePct - 20) * 0.04;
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
    bondIntegrationRemuneratedReliefTrn -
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
    sterilizationFromEncajesTrn -
    treasuryAccountFlowTrn;

  let nextMonetaryBaseTrn = round2(
    safeClamp(current.monetaryBaseTrn + baseFlowTrn, 2.0, 5000.0, current.monetaryBaseTrn)
  );
  let nextRemuneratedTrn = round2(
    safeClamp(
      current.remuneratedLiabilitiesTrn + netLiabilitiesFlowTrn,
      0.5,
      10000.0,
      current.remuneratedLiabilitiesTrn
    )
  );
  let nextTotalStockTrn = round2(nextMonetaryBaseTrn + nextRemuneratedTrn);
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

  const activeSwapTranches = current.activeSwapTranches ?? [];
  const swapTranchesMonthlyCostUsdM = activeSwapTranches.reduce((sum, id) => {
    const spec = SWAP_TRANCHE_CATALOG.find((s) => s.id === id);
    return sum + (spec ? spec.monthlyInterestUsdM : 0);
  }, 0);
  const nextActiveSwapsUsdM = chinaSwapExpiredThisTurn
    ? Math.max(0, Math.round((current.activeSwapsUsdM ?? 1500) - currentChinaSwap.notionalUsdM))
    : current.activeSwapsUsdM ?? 1500;
  const grossBufferDrainReliefMultiplier = nextActiveSwapsUsdM >= 3000 ? 0.8 : 1.0;

  const phase3ReserveFlowUsdM =
    chinaSwapImportShieldUsdM -
    chinaSwapMonthlyCostUsdM +
    smlBrazilSavingsUsdM -
    multilateralDebtServiceUsdM;

  const sectorReserveDrainUsdM =
    (bankRunActive ? -750 : 0) +
    (exporterStrikeActive ? -850 : 0) +
    Math.round(encajeMetrics.panicReserveDrainUsdM * grossBufferDrainReliefMultiplier) +
    electoralReserveOutflowUsdM +
    scenarioReserveShockUsdM +
    stockCepoReservesDrainUsdM -
    circuitBreakerReserveCostUsdM -
    swapTranchesMonthlyCostUsdM;

  let nextNetReservesUsdM = Math.round(
    safeClamp(
      current.netReservesUsdM +
        safeFxInt +
        exportDollarInflowUsdM +
        blendReserveDeltaUsdM +
        conditionalBuyExecutedUsdM +
        pgnmLiquidationUsdM +
        depositReserveBonusUsdM +
        pendingLeakReservesUsdM +
        seasonalCycle.reservesImpactUsdM +
        traitMods.reservesBonusUsdM +
        phase3ReserveFlowUsdM +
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

  // Private USD deposit encajes erode during encaje panic and adjust gradually toward USD encaje target
  const currentEncajesUsdM = current.usdDepositEncajesUsdM ?? BASE_USD_ENCAJES_USD_M;
  const encajeDriftUsdM = Math.round(
    safeClamp((encajeInfo.usdEncajeTargetUsdM - currentEncajesUsdM) * 0.25, -450, 450, 0)
  );
  let nextUsdDepositEncajesUsdM = Math.round(
    safeClamp(
      encajeMetrics.isUsingEncajes
        ? currentEncajesUsdM - Math.round(encajeMetrics.depositOutflowUsdM * grossBufferDrainReliefMultiplier)
        : nextNetReservesUsdM >= 0 && currentEncajesUsdM < encajeInfo.usdEncajeTargetUsdM
          ? Math.min(encajeInfo.usdEncajeTargetUsdM, currentEncajesUsdM + Math.max(160, encajeDriftUsdM))
          : currentEncajesUsdM + encajeDriftUsdM,
      2000,
      14000,
      BASE_USD_ENCAJES_USD_M
    )
  );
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
  let fxBandCeilingDefenseUsdM = 0;
  let informativeBandRateHikeTna = 0;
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
      const bandWidthPct = normalizeFxBandWidthPct(nextNominalAnchor.bandWidthPct);
      const bandDefenseMode = normalizeFxBandDefenseMode(nextNominalAnchor.bandDefenseMode);
      const bandDefenseCapUsdM = Math.round(
        safeClamp(nextNominalAnchor.bandDefenseCapUsdM ?? 400, 100, 2000, 400)
      );
      const defaultBandCrawl =
        nextNominalAnchor.bandCrawlingPct !== undefined
          ? safeClamp(nextNominalAnchor.bandCrawlingPct, 0, 15, 2.0)
          : safeClamp(
              effectiveRegime === 'crawling-peg'
                ? safeCrawlPct
                : Math.max(1.0, current.monthlyInflation * 0.45),
              1.0,
              12.0,
              2.0
            );
      const floorCrawlPct = round1(
        nextNominalAnchor.bandFloorCrawlingPct !== undefined
          ? safeClamp(nextNominalAnchor.bandFloorCrawlingPct, 0, 15, defaultBandCrawl)
          : defaultBandCrawl
      );
      const ceilingCrawlPct = round1(
        nextNominalAnchor.bandCeilingCrawlingPct !== undefined
          ? safeClamp(nextNominalAnchor.bandCeilingCrawlingPct, 0, 15, defaultBandCrawl)
          : defaultBandCrawl
      );
      const avgBandCrawlPct = round1((floorCrawlPct + ceilingCrawlPct) / 2);
      const nextBandFloor = roundFx(nextNominalAnchor.bandFloorFx * (1 + floorCrawlPct / 100));
      const nextBandCeiling = roundFx(
        Math.max(nextBandFloor * 1.03, nextNominalAnchor.bandCeilingFx * (1 + ceilingCrawlPct / 100))
      );
      const impliedSpotStressFx = Math.max(
        finalOfficialFx,
        finalOfficialFx * (1 + Math.max(0, nextFxGap - 30) * 0.004)
      );

      if (!isCurrencyBoardActive && impliedSpotStressFx >= nextBandCeiling) {
        const overshootPct = ((impliedSpotStressFx - nextBandCeiling) / Math.max(0.5, nextBandCeiling)) * 100;
        const rawDefenseUsdM = Math.round(safeClamp(650 + overshootPct * 180, 650, 2400, 900));

        if (bandDefenseMode === 'informative-band') {
          fxBandCeilingDefenseUsdM = 0;
          informativeBandRateHikeTna = 15;
          const slideRatio = Math.min(0.11, Math.max(0.015, overshootPct * 0.006));
          finalOfficialFx = roundFx(
            safeClamp(
              Math.max(finalOfficialFx, nextBandCeiling) * (1 + slideRatio),
              0.5,
              1_000_000,
              finalOfficialFx
            )
          );
          const slidFloor = roundFx(finalOfficialFx * (1 - bandWidthPct / 100));
          const slidCeiling = roundFx(finalOfficialFx * (1 + bandWidthPct / 100));
          nextFxGap = safeClamp(nextFxGap + 1.2, 0.5, 280, nextFxGap);
          anchorCredibilityDelta -= 1;
          anchorRemDelta -= 0.25;
          nominalAnchorEvent = `Banda Informativa perforada ($${formatNumber(nextBandCeiling, nextBandCeiling < 20 ? 2 : 0)}): venta spot USD 0M, deslizamiento hacia $${formatNumber(slidFloor, slidFloor < 20 ? 2 : 0)}–$${formatNumber(slidCeiling, slidCeiling < 20 ? 2 : 0)} y suba automática de +15 pp TNA.`;
          nextNominalAnchor = {
            ...nextNominalAnchor,
            bandWidthPct,
            bandCrawlingPct: avgBandCrawlPct,
            bandFloorCrawlingPct: floorCrawlPct,
            bandCeilingCrawlingPct: ceilingCrawlPct,
            bandDefenseMode,
            bandDefenseCapUsdM,
            bandFloorFx: slidFloor,
            bandCeilingFx: slidCeiling,
            bandBroken: false,
            lastAnchorEvent: nominalAnchorEvent,
          };
        } else if (bandDefenseMode === 'no-spot') {
          fxBandCeilingDefenseUsdM = 0;
          const slideRatio = Math.min(0.11, Math.max(0.015, overshootPct * 0.006));
          finalOfficialFx = roundFx(
            safeClamp(
              Math.max(finalOfficialFx, nextBandCeiling) * (1 + slideRatio),
              0.5,
              1_000_000,
              finalOfficialFx
            )
          );
          const slidFloor = roundFx(finalOfficialFx * (1 - bandWidthPct / 100));
          const slidCeiling = roundFx(finalOfficialFx * (1 + bandWidthPct / 100));
          nextFxGap = safeClamp(nextFxGap + 2.2, 0.5, 280, nextFxGap);
          anchorCredibilityDelta -= 2;
          nominalAnchorEvent = `Techo Cambiario Sin Venta Spot ($${formatNumber(nextBandCeiling, nextBandCeiling < 20 ? 2 : 0)}): el BCRA no vendió reservas (USD 0M) y permitió deslizar la banda hacia $${formatNumber(slidFloor, slidFloor < 20 ? 2 : 0)}–$${formatNumber(slidCeiling, slidCeiling < 20 ? 2 : 0)}.`;
          nextNominalAnchor = {
            ...nextNominalAnchor,
            bandWidthPct,
            bandCrawlingPct: avgBandCrawlPct,
            bandFloorCrawlingPct: floorCrawlPct,
            bandCeilingCrawlingPct: ceilingCrawlPct,
            bandDefenseMode,
            bandDefenseCapUsdM,
            bandFloorFx: slidFloor,
            bandCeilingFx: slidCeiling,
            bandBroken: false,
            lastAnchorEvent: nominalAnchorEvent,
          };
        } else if (bandDefenseMode === 'cap-400m') {
          const cappedDefenseUsdM = Math.min(bandDefenseCapUsdM, rawDefenseUsdM);
          fxBandCeilingDefenseUsdM = cappedDefenseUsdM;
          nextNetReservesUsdM = Math.round(
            safeClamp(nextNetReservesUsdM - cappedDefenseUsdM, -25000, 120000, nextNetReservesUsdM)
          );
          if (rawDefenseUsdM > cappedDefenseUsdM) {
            const unabsorbedRatio = safeClamp(
              (rawDefenseUsdM - cappedDefenseUsdM) / Math.max(1, rawDefenseUsdM),
              0.05,
              1,
              0.4
            );
            const slideRatio = unabsorbedRatio * Math.min(0.08, Math.max(0.015, overshootPct * 0.004));
            finalOfficialFx = roundFx(
              safeClamp(
                Math.max(finalOfficialFx, nextBandCeiling) * (1 + slideRatio),
                0.5,
                1_000_000,
                finalOfficialFx
              )
            );
            const slidFloor = roundFx(finalOfficialFx * (1 - bandWidthPct / 100));
            const slidCeiling = roundFx(finalOfficialFx * (1 + bandWidthPct / 100));
            nextFxGap = safeClamp(nextFxGap + round1(unabsorbedRatio * 2.0), 0.5, 280, nextFxGap);
            if (unabsorbedRatio > 0.3) {
              anchorCredibilityDelta -= 1;
            }
            nominalAnchorEvent = `Intervención Acotada (tope USD ${bandDefenseCapUsdM.toLocaleString('es-AR')}M): el BCRA vendió USD ${cappedDefenseUsdM.toLocaleString('es-AR')}M en el techo y dejó deslizar el excedente hacia $${formatNumber(finalOfficialFx, finalOfficialFx < 20 ? 2 : 0)}.`;
            nextNominalAnchor = {
              ...nextNominalAnchor,
              bandWidthPct,
              bandCrawlingPct: avgBandCrawlPct,
              bandFloorCrawlingPct: floorCrawlPct,
              bandCeilingCrawlingPct: ceilingCrawlPct,
              bandDefenseMode,
              bandDefenseCapUsdM,
              bandFloorFx: slidFloor,
              bandCeilingFx: slidCeiling,
              bandBroken: false,
              lastAnchorEvent: nominalAnchorEvent,
            };
          } else {
            finalOfficialFx = Math.min(finalOfficialFx, nextBandCeiling);
            nextFxGap = safeClamp(nextFxGap - 1.5, 0.5, 280, nextFxGap);
            nominalAnchorEvent = `Intervención Acotada en el Techo ($${formatNumber(nextBandCeiling, nextBandCeiling < 20 ? 2 : 0)}): venta de USD ${cappedDefenseUsdM.toLocaleString('es-AR')}M dentro del tope USD ${bandDefenseCapUsdM.toLocaleString('es-AR')}M/turno.`;
            nextNominalAnchor = {
              ...nextNominalAnchor,
              bandWidthPct,
              bandCrawlingPct: avgBandCrawlPct,
              bandFloorCrawlingPct: floorCrawlPct,
              bandCeilingCrawlingPct: ceilingCrawlPct,
              bandDefenseMode,
              bandDefenseCapUsdM,
              bandFloorFx: nextBandFloor,
              bandCeilingFx: nextBandCeiling,
              bandBroken: false,
              lastAnchorEvent: nominalAnchorEvent,
            };
          }
        } else if (nextNetReservesUsdM - rawDefenseUsdM < -4500) {
          // Band Broken: Severe currency run!
          fxBandCeilingDefenseUsdM = 850;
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
            bandWidthPct,
            bandCrawlingPct: avgBandCrawlPct,
            bandFloorCrawlingPct: floorCrawlPct,
            bandCeilingCrawlingPct: ceilingCrawlPct,
            bandDefenseMode,
            bandDefenseCapUsdM,
            bandFloorFx: roundFx(finalOfficialFx * (1 - bandWidthPct / 100)),
            bandCeilingFx: roundFx(finalOfficialFx * (1 + bandWidthPct / 100)),
            bandBroken: true,
            lastAnchorEvent: nominalAnchorEvent,
          };
        } else {
          // Defend ceiling with forced reserve sale (Defensa Total)
          fxBandCeilingDefenseUsdM = rawDefenseUsdM;
          nextNetReservesUsdM = Math.round(
            safeClamp(nextNetReservesUsdM - rawDefenseUsdM, -25000, 120000, nextNetReservesUsdM)
          );
          finalOfficialFx = Math.min(finalOfficialFx, nextBandCeiling);
          nextFxGap = safeClamp(nextFxGap - 1.5, 0.5, 280, nextFxGap);
          nominalAnchorEvent = `Defensa Total del Techo Cambiario ($${formatNumber(nextBandCeiling, nextBandCeiling < 20 ? 2 : 0)}): el BCRA vendió USD ${rawDefenseUsdM.toLocaleString('es-AR')}M para sostener la banda.`;
          nextNominalAnchor = {
            ...nextNominalAnchor,
            bandWidthPct,
            bandCrawlingPct: avgBandCrawlPct,
            bandFloorCrawlingPct: floorCrawlPct,
            bandCeilingCrawlingPct: ceilingCrawlPct,
            bandDefenseMode,
            bandDefenseCapUsdM,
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
          bandWidthPct,
          bandCrawlingPct: avgBandCrawlPct,
          bandFloorCrawlingPct: floorCrawlPct,
          bandCeilingCrawlingPct: ceilingCrawlPct,
          bandDefenseMode,
          bandDefenseCapUsdM,
          bandFloorFx: nextBandFloor,
          bandCeilingFx: nextBandCeiling,
          bandBroken: false,
          lastAnchorEvent: nominalAnchorEvent,
        };
      }
    } else if (nextNominalAnchor.regime === 'regional-basket') {
      anchorExportersDelta += 3;
      anchorCredibilityDelta += 1;
      anchorInflationDelta -= 0.15;
      nominalAnchorEvent =
        activeBlackSwan?.id === 'brazil-devaluation'
          ? 'Canasta Regional Ponderada (USD/BRL/EUR-CNY): amortiguó 45% el impacto de la devaluación de Brasil sobre el ITCRM.'
          : 'Canasta Regional Ponderada (USD/BRL/EUR-CNY): referencia comercial activa suavizando la volatilidad del tipo de cambio real.';
      nextNominalAnchor = {
        ...nextNominalAnchor,
        lastAnchorEvent: nominalAnchorEvent,
      };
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
  // Market Memory anchoring + FX Architect trait dampens pass-through further
  const passThroughDampening = (1 - anchoringDiscount * 0.65) * (1 - traitMods.passThroughDiscountPct);
  const fxPassThroughPct = round2(
    safeClamp(
      (officialDevalPct * passThroughInfo.rate + Math.max(0, nextFxGap - current.fxGap) * 0.08) *
        passThroughDampening,
      -3,
      30,
      0
    )
  );

  // 6. Monthly Inflation Base Dynamics (Etapa 8: realistic 2-4 turn monetary lag transmission)
  const lagEffects = evaluateMonetaryLagEffects(current.monetaryLagPipeline);
  const baseInertiaComponent = current.monthlyInflation * 0.76;
  const anchoredInertiaSavingsPp = round2(baseInertiaComponent * anchoringDiscount);
  const inertiaComponent = baseInertiaComponent - anchoredInertiaSavingsPp;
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

  // Etapa 5: Frente Sindical (Paritarias) y Tarifas Públicas
  const currentUnionTariff = normalizeUnionTariffState(current.unionTariff, current.monthlyInflation);
  const effectiveTariffPace = normalizeUtilityTariffPace(
    policy.utilityTariffPace ?? currentUnionTariff.utilityTariffPace
  );
  const preTariffBaseInf = safeClamp(
    inertiaComponent +
      monetaryPressure +
      fiscalPressure +
      rofexEmissionInflation +
      laggedInflationPressure +
      itcrmInflationPressure +
      cepoImportInflationPp +
      fxPassThroughPct +
      encajeInfo.productiveCreditLeakagePp +
      traitMods.inflationBiasPp +
      anchorInflationDelta -
      rateBrake -
      encajeBrake -
      credibilityAnchor +
      safeShockInf,
    0.2,
    45.0,
    current.monthlyInflation
  );
  const unionTariffEval = evaluateUnionAndTariffsTurn(currentUnionTariff, {
    utilityTariffPace: effectiveTariffPace,
    currentMonthlyInf: current.monthlyInflation,
    projectedMonthlyInf: preTariffBaseInf,
    activityIndex: current.activityIndex,
  });

  // Etapa 7: Auditorías ARCA (>35% brecha), Cuasi-monedas Provinciales y Microestructura Financiera
  const arcaAuditEval = evaluateArcaFxAuditTurn(current.arcaFxAudit, current.fxGap);
  const provincialScripEval = evaluateProvincialQuasiCurrencyTurn(current.provincialQuasiCurrency, {
    month: nextMonth,
    activityIndex: current.activityIndex,
    treasuryDeficitTrn: current.treasuryDeficitTrn,
    fiscalDisciplineStreak: current.fiscalDisciplineStreak ?? 0,
    isPreview: context.isPreview,
  });
  const microEval = evaluateMicrostructureTurn(current.microstructure, {
    officialDevalPct,
    crawlingPegRatePct: policy.crawlingPegRatePct,
    fxGap: current.fxGap,
    bankRunActive,
  });

  const rawMonthlyInfWithEtapa6 =
    preTariffBaseInf +
    lagEffects.laggedCoreCpiDeltaPp +
    unionTariffEval.tariffCpiDeltaPp +
    unionTariffEval.wageInertiaPp +
    normativaComAEval.inflationDeltaPp +
    governanceEval.inflationDeltaPp +
    provincialScripEval.inflationDeltaPp;
  const baseMonthlyInflation = isFullDollarizationActive
    ? safeClamp(Math.min(rawMonthlyInfWithEtapa6, 0.9), 0.2, 3.0, 0.5)
    : safeClamp(rawMonthlyInfWithEtapa6, 0.2, 45.0, current.monthlyInflation);

  const roundedMonthlyInflation = round1(baseMonthlyInflation);

  // Etapa 5: Microestructura de Deuda (Curva CER vs. Tasa Fija LECAPs)
  const currentDebtMicro = normalizeDebtMicrostructureState(current.debtMicrostructure);
  const effectiveCerSharePct = normalizeCerIssuanceSharePct(
    policy.cerIssuanceSharePct ?? currentDebtMicro.cerIssuanceSharePct
  );
  const cerEval = evaluateCerVsFixedTurn(
    effectiveCerSharePct,
    current.remuneratedLiabilitiesTrn,
    current.monthlyInflation,
    roundedMonthlyInflation,
    tem
  );
  if (cerEval.interestDeltaTrn !== 0 || cerEval.cerIndexationTrn !== 0) {
    endogenousEmissionTrn = round2(
      safeClamp(endogenousEmissionTrn + cerEval.interestDeltaTrn, 0, 500, endogenousEmissionTrn)
    );
    nextRemuneratedTrn = round2(
      safeClamp(
        nextRemuneratedTrn + cerEval.interestDeltaTrn * 0.65 + cerEval.cerIndexationTrn,
        0.5,
        10000.0,
        nextRemuneratedTrn
      )
    );
    nextTotalStockTrn = round2(nextMonetaryBaseTrn + nextRemuneratedTrn);
  }
  const nextDebtMicrostructure: DebtMicrostructureState = {
    ...currentDebtMicro,
    cerIssuanceSharePct: effectiveCerSharePct,
    fixedIssuanceSharePct: 100 - effectiveCerSharePct,
    lastMonthInterestDeltaTrn: cerEval.interestDeltaTrn,
    lastMonthCerIndexationTrn: cerEval.cerIndexationTrn,
  };

  // Etapa 5: Régimen Bimonetario (Competencia de Monedas & Crédito USD a No Exportadores)
  const currentBimonetarism = normalizeBimonetarismState(current.bimonetarism);
  const effectiveCurrencyCompetition = Boolean(
    policy.currencyCompetitionEnabled ?? currentBimonetarism.currencyCompetitionEnabled
  );
  const effectiveUsdCreditNonExporters =
    effectiveCurrencyCompetition &&
    Boolean(policy.usdCreditNonExportersEnabled ?? currentBimonetarism.usdCreditNonExportersEnabled);
  const bimonetarismEval = evaluateBimonetarismTurn(currentBimonetarism, {
    currencyCompetitionEnabled: effectiveCurrencyCompetition,
    usdCreditNonExportersEnabled: effectiveUsdCreditNonExporters,
    monthlyInflation: roundedMonthlyInflation,
    credibility: current.credibility,
    netReservesDeltaUsdM: nextNetReservesUsdM - current.netReservesUsdM,
    fxGap: nextFxGap,
    activeBlackSwanId: activeBlackSwan?.id ?? null,
    bankRunActive,
  });
  if (bimonetarismEval.usdEncajeFlowUsdM !== 0) {
    nextUsdDepositEncajesUsdM = Math.round(
      safeClamp(
        nextUsdDepositEncajesUsdM + bimonetarismEval.usdEncajeFlowUsdM,
        1500,
        22000,
        nextUsdDepositEncajesUsdM
      )
    );
  }
  if (bimonetarismEval.netReservesFlowUsdM !== 0) {
    nextNetReservesUsdM = Math.round(
      safeClamp(
        nextNetReservesUsdM + bimonetarismEval.netReservesFlowUsdM,
        -25000,
        120000,
        nextNetReservesUsdM
      )
    );
  }
  if (bimonetarismEval.fxGapDeltaPp !== 0) {
    nextFxGap = safeClamp(nextFxGap + bimonetarismEval.fxGapDeltaPp, 0.5, 280, nextFxGap);
  }

  // Etapa 5: Rendimiento / Costo mensual de Operaciones con Oro (BIS / Repo)
  const currentGoldOps = normalizeGoldOperationsState(current.goldOperations);
  const goldMonthlyNetFlowUsdM = Math.round(
    currentGoldOps.monthlyYieldUsdM - currentGoldOps.activeGoldRepoLoanUsdM * 0.008
  );
  if (goldMonthlyNetFlowUsdM !== 0) {
    nextNetReservesUsdM = Math.round(
      safeClamp(nextNetReservesUsdM + goldMonthlyNetFlowUsdM, -25000, 120000, nextNetReservesUsdM)
    );
  }

  // Etapa 6 & 7: Comunicaciones "A", Gobernanza Estatal, ARCA, Cuasi-monedas, Microestructura y Dolarización Plena
  const etapa6ReservesFlowUsdM =
    normativaComAEval.reservesDeltaUsdM +
    governanceEval.reservesDeltaUsdM +
    arcaAuditEval.reservesDeltaUsdM +
    (isFullDollarizationActive && safeShockRes < 0 ? Math.round(safeShockRes * 0.35) : 0);
  if (etapa6ReservesFlowUsdM !== 0) {
    nextNetReservesUsdM = Math.round(
      safeClamp(nextNetReservesUsdM + etapa6ReservesFlowUsdM, -25000, 120000, nextNetReservesUsdM)
    );
  }
  const etapa6FxGapDeltaPp =
    normativaComAEval.fxGapDeltaPp +
    governanceEval.fxGapDeltaPp +
    arcaAuditEval.fxGapDeltaPp +
    provincialScripEval.fxGapDeltaPp +
    microEval.fxGapDeltaPp;
  if (isFullDollarizationActive) {
    nextFxGap = 0;
  } else if (etapa6FxGapDeltaPp !== 0) {
    nextFxGap = safeClamp(nextFxGap + etapa6FxGapDeltaPp, 0.5, 280, nextFxGap);
  }
  const etapa67BaseDeltaTrn = round2(
    normativaComAEval.baseMoneyDeltaTrn + microEval.contingentBaseEmissionTrn
  );
  if (etapa67BaseDeltaTrn !== 0 && !isFullDollarizationActive) {
    nextMonetaryBaseTrn = round2(
      safeClamp(nextMonetaryBaseTrn + etapa67BaseDeltaTrn, 1.0, 5000.0, nextMonetaryBaseTrn)
    );
    nextTotalStockTrn = round2(nextMonetaryBaseTrn + nextRemuneratedTrn);
  }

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

  // Advance 6-month Maturity Wall if active (and apply FCI 1D cauciones duration relief when capped)
  const rawNextMaturityWall: MaturityWallState | undefined = current.maturityWall
    ? advanceMaturityWall(
        current.maturityWall,
        sterilizedLetrasTrn,
        nextRemuneratedTrn,
        roundedMonthlyInflation,
        officialDevalPct,
        term90DayBonusPct,
        termBonusTenorDays
      ).nextWall
    : undefined;
  const nextMaturityWall: MaturityWallState | undefined =
    rawNextMaturityWall && microEval.maturityWallReliefRatio > 0
      ? (() => {
          const [b0, b1, b2, b3, b4, b5] = rawNextMaturityWall.bucketsTrn;
          const shifted = round2(b0 * microEval.maturityWallReliefRatio);
          return {
            ...rawNextMaturityWall,
            bucketsTrn: [
              round2(Math.max(0.05, b0 - shifted)),
              b1,
              round2(b2 + shifted * 0.55),
              round2(b3 + shifted * 0.45),
              b4,
              b5,
            ],
          };
        })()
      : rawNextMaturityWall;

  // Build factor-by-factor outcome breakdown ("¿Por qué cambió?")
  const rawInflationFactors: FactorContribution[] = [
    {
      label: 'Tasa real y encajes',
      value: round2(-rateBrake - encajeBrake),
      unit: 'pp',
    },
    ...(Math.abs(lagEffects.laggedCoreCpiDeltaPp) >= 0.05
      ? [
          {
            label: 'Rezago tasa real (2-4 turnos)',
            value: round2(lagEffects.laggedCoreCpiDeltaPp),
            unit: 'pp' as const,
          },
        ]
      : []),
    {
      label: 'Emisión monetaria, fiscal y ROFEX',
      value: round2(monetaryPressure + fiscalPressure + rofexEmissionInflation + laggedInflationPressure),
      unit: 'pp',
    },
    {
      label: currencyRunTriggered
        ? `Corrida cambiaria (Pass-Through ${passThroughInfo.ratePct}%)`
        : cepoImportInflationPp > 0
          ? `Crawling / Pass-Through ${passThroughInfo.ratePct}% y SIRA`
          : `Crawling / Pass-Through ${passThroughInfo.ratePct}%`,
      value: round2(fxPassThroughPct + itcrmInflationPressure + cepoImportInflationPp),
      unit: 'pp',
    },
    {
      label: 'Inercia y ancla de credibilidad',
      value: round2(-current.monthlyInflation * 0.24 - credibilityAnchor - anchoredInertiaSavingsPp),
      unit: 'pp',
    },
    ...(anchoredInertiaSavingsPp >= 0.05
      ? [
          {
            label: 'Memoria de mercado (expectativas ancladas)',
            value: round2(-anchoredInertiaSavingsPp),
            unit: 'pp' as const,
          },
        ]
      : []),
    ...(Math.abs(unionTariffEval.tariffCpiDeltaPp + unionTariffEval.wageInertiaPp) >= 0.05
      ? [
          {
            label: 'Tarifas públicas y paritarias',
            value: round2(unionTariffEval.tariffCpiDeltaPp + unionTariffEval.wageInertiaPp),
            unit: 'pp' as const,
          },
        ]
      : []),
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
    ...(seasonalCycle.reservesImpactUsdM !== 0
      ? [
          {
            label: `Estacionalidad: ${seasonalCycle.label}`,
            value: Math.round(seasonalCycle.reservesImpactUsdM),
            unit: 'USD M' as const,
          },
        ]
      : []),
    ...(fxBandCeilingDefenseUsdM > 0
      ? [
          {
            label: 'Defensa Techo Banda FX',
            value: -Math.round(fxBandCeilingDefenseUsdM),
            unit: 'USD M' as const,
          },
        ]
      : []),
    ...(depositReserveBonusUsdM > 0
      ? [
          {
            label: 'Retención depósitos Plazo Fijo',
            value: Math.round(depositReserveBonusUsdM),
            unit: 'USD M' as const,
          },
        ]
      : []),
    ...(exportDollarInflowUsdM > 0
      ? [
          {
            label: 'Dólar Exportador Especial',
            value: Math.round(exportDollarInflowUsdM),
            unit: 'USD M' as const,
          },
        ]
      : []),
    ...(blendReserveDeltaUsdM !== 0
      ? [
          {
            label: `Esquema Dólar Blend (${blendSpec.shortLabel})`,
            value: Math.round(blendReserveDeltaUsdM),
            unit: 'USD M' as const,
          },
        ]
      : []),
    ...(conditionalBuyExecutedUsdM > 0
      ? [
          {
            label: 'Compra programada condicionada',
            value: Math.round(conditionalBuyExecutedUsdM),
            unit: 'USD M' as const,
          },
        ]
      : []),
    ...(pgnmLiquidationUsdM > 0
      ? [
          {
            label: 'Liquidación PGNM Bancos',
            value: Math.round(pgnmLiquidationUsdM),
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
    ...(circuitBreakerReserveCostUsdM > 0
      ? [
          {
            label: 'Circuit Breaker Cambiario (±2,5%)',
            value: -Math.round(circuitBreakerReserveCostUsdM),
            unit: 'USD M' as const,
          },
        ]
      : []),
    ...(stockCepoReservesDrainUsdM !== 0
      ? [
          {
            label: 'Salida Stock Deuda Comercial',
            value: Math.round(stockCepoReservesDrainUsdM),
            unit: 'USD M' as const,
          },
        ]
      : []),
    ...(swapTranchesMonthlyCostUsdM >= 10
      ? [
          {
            label: 'Interés Tramos Swap / Repo',
            value: -Math.round(swapTranchesMonthlyCostUsdM),
            unit: 'USD M' as const,
          },
        ]
      : []),
    ...(chinaSwapImportShieldUsdM - chinaSwapMonthlyCostUsdM !== 0
      ? [
          {
            label: 'Blindaje Importaciones Swap China RMB',
            value: Math.round(chinaSwapImportShieldUsdM - chinaSwapMonthlyCostUsdM),
            unit: 'USD M' as const,
          },
        ]
      : []),
    ...(smlBrazilSavingsUsdM > 0
      ? [
          {
            label: 'Ahorro Comercio Bilateral SML Brasil',
            value: Math.round(smlBrazilSavingsUsdM),
            unit: 'USD M' as const,
          },
        ]
      : []),
    ...(multilateralDebtServiceUsdM > 0
      ? [
          {
            label: 'Servicio Créditos BID / BM / CAF',
            value: -Math.round(multilateralDebtServiceUsdM),
            unit: 'USD M' as const,
          },
        ]
      : []),
    ...(bimonetarismEval.netReservesFlowUsdM !== 0
      ? [
          {
            label:
              bimonetarismEval.netReservesFlowUsdM > 0
                ? 'Bimonetarismo: remonetización USD'
                : 'Bimonetarismo: tensión depósitos USD',
            value: Math.round(bimonetarismEval.netReservesFlowUsdM),
            unit: 'USD M' as const,
          },
        ]
      : []),
    ...(goldMonthlyNetFlowUsdM !== 0
      ? [
          {
            label:
              goldMonthlyNetFlowUsdM > 0
                ? 'Rendimiento Oro colocado en BIS'
                : 'Costo mensual Repo de Oro',
            value: Math.round(goldMonthlyNetFlowUsdM),
            unit: 'USD M' as const,
          },
        ]
      : []),
    {
      label: encajeMetrics.isUsingEncajes
        ? 'Shock externo y fuga por uso de encajes'
        : 'Shock externo / crisis sectorial',
      value: Math.round(safeShockRes + sectorReserveDrainUsdM - stockCepoReservesDrainUsdM + circuitBreakerReserveCostUsdM + swapTranchesMonthlyCostUsdM),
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

  // 7. ITCRM update (includes -10 pts immediate shock on Brazil Devaluation onset; cushioned 45% by Regional Basket)
  const rawBrazilItcrmShockPts =
    activeBlackSwan?.id === 'brazil-devaluation'
      ? activeBlackSwan.justTriggered
        ? -10.0
        : -1.2
      : 0;
  const isRegionalBasket = nextNominalAnchor?.regime === 'regional-basket';
  const brazilItcrmShockPts = isRegionalBasket
    ? round1(rawBrazilItcrmShockPts * 0.55)
    : rawBrazilItcrmShockPts;
  const regionalBasketStabilizerPts = isRegionalBasket
    ? round1((100 - current.itcrm) * 0.045)
    : 0;
  const rawNextItcrm =
    current.itcrm *
      (((1 + officialDevalPct / 100) * 1.002) / Math.max(0.5, 1 + roundedMonthlyInflation / 100)) +
    brazilItcrmShockPts +
    regionalBasketStabilizerPts;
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
  const rawRateActivityDrag =
    (realRateDiffPct > 0
      ? -realRateDiffPct * 0.28 * archetypeActivityRateMultiplier
      : Math.min(0.6, Math.abs(realRateDiffPct) * 0.1)) + hawkRateHikeExtraDrag;
  const effectiveReliefRatio = Math.min(
    0.72,
    encajeInfo.activityReliefRatio + traitMods.activityReliefRatio
  );
  const productiveCreditReliefPts =
    rawRateActivityDrag < 0 && effectiveReliefRatio > 0
      ? round2(Math.abs(rawRateActivityDrag) * effectiveReliefRatio)
      : 0;
  const traitHawkExtraDrag =
    traitMods.highRateActivityDragPp !== 0 && safeTna > 90 ? traitMods.highRateActivityDragPp : 0;
  const rateActivityDrag =
    rawRateActivityDrag +
    productiveCreditReliefPts +
    encajeInfo.productiveCreditBaseBoost +
    traitHawkExtraDrag;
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

  const crowdingOutEval = evaluateCrowdingOutTurn(current.crowdingOut, {
    reserveRequirementPct: safeEncajes,
    remuneratedLiabilitiesTrn: nextRemuneratedTrn,
    monetaryBaseTrn: nextMonetaryBaseTrn,
    productiveCreditQuotaPct: encajeInfo.productiveCreditQuotaPct,
    realRateDiffPct,
    monthlyInflation: roundedMonthlyInflation,
    currencyCompetitionEnabled: effectiveCurrencyCompetition,
  });

  const nextActivityIndex = round1(
    safeClamp(
      current.activityIndex +
        rateActivityDrag +
        lagEffects.laggedActivityDeltaPts +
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
        bimonetarismEval.activityDeltaPts +
        unionTariffEval.activityDeltaPts +
        normativaComAEval.activityDeltaPts +
        governanceEval.activityDeltaPts +
        crowdingOutEval.activityDragPts +
        arcaAuditEval.activityDeltaPts +
        provincialScripEval.activityDeltaPts +
        microEval.activityDeltaPts +
        (isFullDollarizationActive && safeShockAct < 0 ? round2(safeShockAct * 0.45) : 0) +
        safeShockAct,
      62.0,
      125.0,
      current.activityIndex
    )
  );

  // Etapa 8: Activity causal breakdown ("¿Por qué cambió la Actividad?")
  const rawActivityFactors: FactorContribution[] = [
    {
      label: 'Tasa real y crédito productivo',
      value: round2(rateActivityDrag),
      unit: 'pts',
    },
    ...(Math.abs(lagEffects.laggedActivityDeltaPts) >= 0.05
      ? [
          {
            label: 'Rezago monetario (2-4 turnos)',
            value: round2(lagEffects.laggedActivityDeltaPts),
            unit: 'pts' as const,
          },
        ]
      : []),
    {
      label: 'Encajes y Crowding-Out bancario',
      value: round2(encajeActivityDrag + crowdingOutEval.activityDragPts),
      unit: 'pts',
    },
    {
      label: 'Estabilidad / Desinflación',
      value: round2(stabilityRecovery + fiscalStimulusShortTerm + anchorActivityDelta),
      unit: 'pts',
    },
    {
      label: 'Cepo, Tarifas y Normativa BCRA',
      value: round2(
        cepoImportActivityDrag +
          unionTariffEval.activityDeltaPts +
          normativaComAEval.activityDeltaPts +
          governanceEval.activityDeltaPts +
          bimonetarismEval.activityDeltaPts +
          arcaAuditEval.activityDeltaPts +
          provincialScripEval.activityDeltaPts +
          microEval.activityDeltaPts
      ),
      unit: 'pts',
    },
    {
      label: 'Devaluación y shocks sectoriales',
      value: round2(
        devalActivityDrag +
          safeShockAct +
          bankRunActivityDrag +
          scenarioActivityShock +
          dutchDiseaseActivityDrag +
          (corridorMetrics?.activityVolatilityDrag ?? 0)
      ),
      unit: 'pts',
    },
  ];
  const activityFactors = rawActivityFactors.filter((f) => Math.abs(f.value) >= 0.05);
  lastTurnBreakdown.activityDeltaPts = round1(nextActivityIndex - current.activityIndex);
  lastTurnBreakdown.activityFactors =
    activityFactors.length > 0
      ? activityFactors
      : [{ label: 'Actividad sin variaciones relevantes', value: 0, unit: 'pts' }];

  // 8b. Unbounded Dynamic Treasury Fiscal Balance (Primary & Financial) & 3-Channel Surplus Allocation
  const currentMinister = normalizeMinisterState(current.minister);
  const realMinisterSpec = resolveRealMinisterSpec(currentMinister);
  const isOrthodoxOrReformist =
    currentMinister.profile === 'orthodox-fiscal' || Boolean(realMinisterSpec?.reformist);
  const hasMonetaryCoordination =
    !effectiveTreasuryAssistance && (Boolean(current.activeFiscalPact) || realRateDiffPct >= 0);
  const nextFiscalDisciplineStreak = effectiveTreasuryAssistance
    ? 0
    : hasMonetaryCoordination
      ? (current.fiscalDisciplineStreak ?? 0) + 1
      : Math.max(0, (current.fiscalDisciplineStreak ?? 0) - 1);

  const ministerConsolidationBonus = realMinisterSpec?.fiscalConsolidationBonusTrn ?? 0;
  let disciplineAdjustmentTrn = 0;
  if (isOrthodoxOrReformist && nextFiscalDisciplineStreak >= 2) {
    // Sustained orthodox/reformist discipline consolidates freely into growing primary & financial surplus
    const sustainedMomentum = Math.max(0, nextFiscalDisciplineStreak - 2) * 0.04;
    disciplineAdjustmentTrn =
      (currentMinister.profile === 'orthodox-fiscal' ? 0.28 : 0.22) +
      Math.max(0, ministerConsolidationBonus) +
      sustainedMomentum;
  } else if (!effectiveTreasuryAssistance && currentMinister.profile === 'orthodox-fiscal') {
    disciplineAdjustmentTrn = 0.2 + Math.max(0, ministerConsolidationBonus * 0.5);
  } else if (!effectiveTreasuryAssistance && hasMonetaryCoordination) {
    disciplineAdjustmentTrn = 0.14;
  } else if (effectiveTreasuryAssistance) {
    disciplineAdjustmentTrn = currentMinister.profile === 'pro-consumption' ? -0.32 : -0.14;
  } else {
    disciplineAdjustmentTrn = currentMinister.profile === 'pro-consumption' ? -0.05 : 0.04;
  }
  if (currentMinister.profile === 'pro-consumption' && nextFiscalDisciplineStreak < 2) {
    disciplineAdjustmentTrn = Math.min(disciplineAdjustmentTrn, 0.04);
  }

  // Proportional Tax Collection Cycle (no artificial cap or floor + Etapa 8 2-3 turn lagged activity revenue):
  // Strong economic activity expands tax revenues proportionally; recession erodes collection proportionally.
  const activityRevenueEffectTrn = round2(
    (nextActivityIndex >= 92
      ? (nextActivityIndex - 92) * 0.042
      : -(92 - nextActivityIndex) * 0.058) + lagEffects.laggedFiscalRevenueDeltaTrn
  );

  // Debt Interest Service & Financial Burden (scales freely with active rates & accumulated fiscal stress)
  const debtServiceBaseTrn = Math.max(
    0.55,
    1.8 + Math.max(0, current.treasuryDeficitTrn) * 1.45 - Math.max(0, -current.treasuryDeficitTrn) * 0.12
  );
  const treasuryInterestCostTrn = round2(Math.max(0.03, (tem / 100) * debtServiceBaseTrn));
  // Extreme debt interest spikes (> $0.90 B/mes) compound fiscal strain into rollover & financing needs
  const excessInterestDragTrn =
    treasuryInterestCostTrn > 0.9 ? round2((treasuryInterestCostTrn - 0.9) * 0.35) : 0;

  // Fiscal carry-forward: deficits compound with inflation & structural spending shocks; surpluses carry forward freely without artificial decay
  const fiscalSpendingShockTrn =
    (safeShockTreas > 0.5 ? (safeShockTreas - 0.5) * 0.65 : safeShockTreas < 0 ? safeShockTreas * 0.35 : 0) +
    enactedBillDeficitDeltaTrn;
  const baseFiscalCarried =
    current.treasuryDeficitTrn > 0
      ? current.treasuryDeficitTrn * (1 + roundedMonthlyInflation / 150)
      : current.treasuryDeficitTrn;
  const zeroEmissionBonusTrn = effectiveTreasuryAssistance ? 0 : 0.06;

  // Unbounded primary fiscal result (< 0 = Primary Surplus, > 0 = Primary Deficit)
  const nextTreasuryDeficitTrn = round2(
    safeFinite(
      baseFiscalCarried -
        disciplineAdjustmentTrn -
        activityRevenueEffectTrn -
        phase3FiscalEval.deficitCutTrn -
        zeroEmissionBonusTrn +
        fiscalSpendingShockTrn +
        unionTariffEval.fiscalSubsidyDeltaTrn +
        excessInterestDragTrn,
      current.treasuryDeficitTrn
    ),
    current.treasuryDeficitTrn
  );

  // Unbounded financial fiscal result = Primary result + Debt Interest Service (< 0 = Financial Surplus, > 0 = Financial Deficit)
  const nextTreasuryFinancialBalanceTrn = round2(
    safeFinite(nextTreasuryDeficitTrn + treasuryInterestCostTrn, nextTreasuryDeficitTrn),
    nextTreasuryDeficitTrn
  );

  let nextLetrasIntransferiblesUsdM = current.letrasIntransferiblesUsdM ?? 24000;
  let nextTreasuryFxBufferUsdM = current.treasuryFxBufferUsdM ?? 0;
  let lastTreasurySurplusAllocation: TreasurySurplusAllocation | null = null;
  let fxShieldReservesUsdM = 0;

  if (nextTreasuryDeficitTrn < 0) {
    const surplusTrn = round2(Math.abs(nextTreasuryDeficitTrn));
    // Channel 1: Accumulate balance in Treasury Current Account at BCRA (absorbs Base Money)
    const treasuryAccountDepositTrn = round2(surplusTrn * 0.35);
    if (treasuryAccountDepositTrn > 0) {
      nextTreasuryAccountBalanceTrn = round2(
        nextTreasuryAccountBalanceTrn + treasuryAccountDepositTrn,
        nextTreasuryAccountBalanceTrn
      );
      treasuryAccountFlowTrn = round2(treasuryAccountFlowTrn + treasuryAccountDepositTrn, 0);
      nextMonetaryBaseTrn = round2(
        Math.max(2.0, nextMonetaryBaseTrn - treasuryAccountDepositTrn),
        nextMonetaryBaseTrn
      );
      nextTotalStockTrn = round2(nextMonetaryBaseTrn + nextRemuneratedTrn);
    }

    // Channels 2 & 3: Remaining 65% of surplus converted at official FX without artificial USD caps
    const fxAllocatableTrn = Math.max(0, surplusTrn - treasuryAccountDepositTrn);
    const fxAllocatableUsdM = Math.max(
      1,
      Math.round((fxAllocatableTrn * 1_000_000) / Math.max(100, finalOfficialFx))
    );
    const letrasBuybackUsdM =
      nextLetrasIntransferiblesUsdM > 0
        ? Math.min(nextLetrasIntransferiblesUsdM, Math.max(1, Math.round(fxAllocatableUsdM * 0.55)))
        : 0;
    const fxBufferUsdM = Math.max(1, fxAllocatableUsdM - letrasBuybackUsdM);

    nextLetrasIntransferiblesUsdM = Math.max(0, nextLetrasIntransferiblesUsdM - letrasBuybackUsdM);
    nextTreasuryFxBufferUsdM = Math.round(nextTreasuryFxBufferUsdM + fxBufferUsdM);
    fxShieldReservesUsdM = Math.round(fxBufferUsdM * 0.75);
    if (fxShieldReservesUsdM > 0) {
      nextNetReservesUsdM = Math.round(
        safeClamp(nextNetReservesUsdM + fxShieldReservesUsdM, -25000, 120000, nextNetReservesUsdM)
      );
      lastTurnBreakdown.reservesDeltaUsdM = nextNetReservesUsdM - current.netReservesUsdM;
      lastTurnBreakdown.reservesFactors.push({
        label: 'Superávit Tesoro: compra USD vencimientos',
        value: fxShieldReservesUsdM,
        unit: 'USD M',
      });
    }
    const financialTag =
      nextTreasuryFinancialBalanceTrn <= 0
        ? `y financiero (+$${formatNumber(Math.abs(nextTreasuryFinancialBalanceTrn), 2)} B)`
        : `(financiero -$${formatNumber(nextTreasuryFinancialBalanceTrn, 2)} B tras intereses)`;
    lastTreasurySurplusAllocation = {
      surplusTrn,
      treasuryAccountDepositTrn,
      letrasBuybackUsdM,
      fxBufferUsdM,
      summary:
        letrasBuybackUsdM > 0
          ? `Superávit primario (+$${formatNumber(surplusTrn, 2)} B) ${financialTag}: +$${formatNumber(treasuryAccountDepositTrn, 2)} B a Cuenta Corriente BCRA, recompra de USD ${letrasBuybackUsdM.toLocaleString('es-AR')}M en Letras Intransferibles y compra de USD ${fxBufferUsdM.toLocaleString('es-AR')}M para vencimientos.`
          : `Superávit primario (+$${formatNumber(surplusTrn, 2)} B) ${financialTag}: +$${formatNumber(treasuryAccountDepositTrn, 2)} B a Cuenta Corriente BCRA y compra de USD ${fxBufferUsdM.toLocaleString('es-AR')}M para servicio de deuda externa.`,
    };
  }

  // 9. Quarterly Liquidity Agreement (IMF Mission & Waiver vs Bank Repo)
  let nextActiveAgreement: LiquidityAgreement | null = context.activeAgreement
    ? { ...context.activeAgreement }
    : null;
  let agreementEvent: string | null = null;
  let agreementCredibilityDelta = 0;
  let triggeredImfAudit: ImfAuditEvent | null = null;
  let nextGrossReservesFinalUsdM = Math.max(
    0,
    Math.round(nextNetReservesUsdM + nextUsdDepositEncajesUsdM + nextActiveSwapsUsdM)
  );

  if (nextActiveAgreement) {
    if (nextActiveAgreement.type === 'imf-facility') {
      const emittedThisQuarter =
        Boolean(nextActiveAgreement.treasuryEmittedThisQuarter) || policy.treasuryAssistance;
      nextActiveAgreement.treasuryEmittedThisQuarter = emittedThisQuarter;

      // Evaluate 2-turn Waiver/Advance corrective plan between quarterly audits
      const prevCorrectiveTurns = nextActiveAgreement.correctivePlanTurnsRemaining ?? 0;
      if (prevCorrectiveTurns > 0) {
        const activeMeasure = nextActiveAgreement.correctiveMeasure;
        const specificMeasureMet =
          !activeMeasure
            ? true
            : activeMeasure === 'accelerate-crawling'
              ? officialDevalPct >= 3.5 || policy.crawlingPegRatePct >= 3.5
              : activeMeasure === 'raise-encajes'
                ? policy.reserveRequirementPct >= 35
                : policy.rofexIntervention === 'none' || policy.rofexIntervention === 'low';
        const correctiveCompliant =
          !policy.treasuryAssistance && realRateDiffPct >= 0 && specificMeasureMet;
        if (!correctiveCompliant) {
          agreementCredibilityDelta -= 4;
          const measureHint = activeMeasure
            ? ` y ${IMF_CORRECTIVE_MEASURE_SPECS[activeMeasure].shortRule}`
            : '';
          agreementEvent = `Plan correctivo FMI incumplido (${prevCorrectiveTurns} turno(s) restantes): exigía cero emisión, tasa real positiva${measureHint} (-4 Cred.).`;
          nextActiveAgreement.correctivePlanTurnsRemaining = prevCorrectiveTurns;
        } else {
          const remaining = prevCorrectiveTurns - 1;
          nextActiveAgreement.correctivePlanTurnsRemaining = remaining;
          if (remaining === 0) {
            agreementCredibilityDelta += 1;
            agreementEvent =
              'Plan correctivo FMI de 2 turnos completado satisfactoriamente (+1 Cred.).';
            nextActiveAgreement.correctiveTargetSummary = undefined;
            nextActiveAgreement.correctiveMeasure = undefined;
          }
        }
      }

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
          agreementCredibilityDelta += 5;
          const nextAuditMonth = nextMonth + 3;
          const baseTargetGain =
            presidentArchetype === 'pragmatic-desk' ? 1050 : DEFAULT_IMF_QUARTERLY_RESERVE_GAIN_USD_M;
          const chinaSwapImfExtraGain = chinaSwapActiveThisTurn
            ? 250 + (currentChinaSwap.expandedTranches ?? 0) * 150
            : 0;
          const nextTargetGain = baseTargetGain + chinaSwapImfExtraGain;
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
            correctivePlanTurnsRemaining: 0,
            correctiveTargetSummary: undefined,
            correctiveMeasure: undefined,
            reviewsPassed,
            targetDescription: `Auditoría Mes ${nextAuditMonth}: acumular +USD ${nextTargetGain.toLocaleString('es-AR')}M netos${presidentArchetype === 'pragmatic-desk' ? ' (meta exigente FMI)' : ''}${chinaSwapActiveThisTurn ? ` (incl. +USD ${chinaSwapImfExtraGain}M escrutinio Swap China)` : ''} (meta: ${formatUsdM(nextTargetReserves)}) y cero emisión al Tesoro`,
          };
          agreementEvent = `Misión FMI aprobada (Revisión #${reviewsPassed}): metas cumplidas. Ingresan +${formatUsdM(scheduledDisbursement)} a reservas y +5 pts de credibilidad.`;
        } else {
          // Targets Missed: Trigger interactive Mesa de Negociación FMI modal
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
          const auditNextDateLabel = advanceMandateDateLabel(current.dateLabel, 1, nextMonth);
          triggeredImfAudit = {
            month: nextMonth,
            dateLabel: auditNextDateLabel,
            agreementId: nextActiveAgreement.id,
            agreementName: nextActiveAgreement.name,
            scheduledDisbursementUsdM: scheduledDisbursement,
            waiverDisbursementUsdM: Math.round(scheduledDisbursement * 0.7),
            advanceDisbursementUsdM: Math.round(scheduledDisbursement * 1.25),
            correctiveHorizonMonths: 2,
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
          agreementEvent = `Misión FMI (${auditNextDateLabel}): desvío detectado en metas trimestrales — Mesa de Negociación abierta.`;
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
  const traitMinistryFxPenalty =
    nextItcrm > 118 ? traitMods.highItcrmMinistryDelta : 0;
  const ministerPresidentSynergy = evaluateMinisterPresidentSynergy(
    currentMinister,
    normalizePresidentArchetype(presidentArchetype)
  );
  ministryDelta +=
    activityPenaltyComponent +
    dutchDiseaseMinistryPenalty +
    encajeInfo.productiveCreditMinistryDelta +
    encajeInfo.bondIntegrationMinistryDelta +
    traitMods.ministryBonusPts +
    traitMinistryFxPenalty +
    phase3FiscalEval.pactMinistryDelta +
    unionTariffEval.ministryDelta +
    normativaComAEval.ministryDeltaPts +
    governanceEval.ministryDeltaPts +
    provincialScripEval.ministryDeltaPts +
    ministerPresidentSynergy.monthlyMinistryDelta;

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
      electoralCycle.electionType,
      {
        minister: currentMinister,
        congress: current.congress,
      }
    );
    ministryDelta += electionOutcome.ministryAlignmentDelta;
  }

  const nextCongress = evolveCongressSupportAndReactions(current.congress, {
    month: nextMonth,
    partyAffiliation: currentMinister.partyAffiliation ?? 'lla',
    monthlyInflation: roundedMonthlyInflation,
    activityIndex: nextActivityIndex,
    realRateDiffPct,
    cepoCount: countActiveCepoLayers(cepoLayers),
    treasuryDeficitTrn: nextTreasuryDeficitTrn,
    electionOutcome,
  });
  if (nextCongress.governingSupportPct >= 52) {
    ministryDelta += 1;
  } else if (nextCongress.governingSupportPct < 36) {
    ministryDelta -= 1;
  }

  let banksDelta =
    encajeMetrics.banksPenaltyPts +
    (corridorMetrics?.banksDeltaPts ?? 0) +
    depositBanksMarginDelta +
    term90DayBanksBonus +
    pgnmBanksDelta +
    encajeInfo.usdEncajeBanksDelta +
    encajeInfo.bondIntegrationBanksDelta +
    pendingLeakBanksPts +
    enactedBillBanksDelta +
    bimonetarismEval.banksDeltaPts +
    normativaComAEval.banksDeltaPts +
    governanceEval.banksDeltaPts +
    microEval.banksDeltaPts;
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
    commoditiesExporterDelta +
    anchorExportersDelta +
    exportDollarExportersDelta +
    blendExportersDelta +
    stockCepoExportersDelta +
    seasonalCycle.exportersDeltaPts +
    traitMods.exportersBonusPts +
    smlBrazilExportersDelta +
    normativaComAEval.exportersDeltaPts +
    arcaAuditEval.exportersDeltaPts -
    (circuitBreakerTriggered ? 1 : 0);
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

  const nextRealSolvency = computeBcraRealSolvency(
    {
      netReservesUsdM: nextNetReservesUsdM,
      usdDepositEncajesUsdM: nextUsdDepositEncajesUsdM,
      activeSwapsUsdM: nextActiveSwapsUsdM,
      monetaryBaseTrn: nextMonetaryBaseTrn,
      remuneratedLiabilitiesTrn: nextRemuneratedTrn,
      officialFx: finalOfficialFx,
      boprealLiabilityUsdM: current.boprealLiabilityUsdM ?? 0,
      letrasIntransferiblesUsdM: nextLetrasIntransferiblesUsdM,
      scenarioId,
    },
    survivingContracts
  );
  const prevSolvencyRatio =
    current.realSolvency?.solvencyRatioPct ??
    computeBcraRealSolvency(current, context.activeRofexContracts ?? []).solvencyRatioPct;
  const realSolvencyCredDelta =
    nextRealSolvency.solvencyRatioPct >= 65 ||
    nextRealSolvency.solvencyRatioPct - prevSolvencyRatio >= 6
      ? 1
      : nextRealSolvency.solvencyRatioPct < 15 ||
          (nextRealSolvency.solvencyRatioPct < 18 &&
            nextRealSolvency.solvencyRatioPct < prevSolvencyRatio)
        ? -1
        : 0;

  // 11. Base Credibility & Political Tension
  let baseCredibilityDelta =
    agreementCredibilityDelta +
    cepoRetailCredibilityDelta +
    anchorCredibilityDelta +
    scenarioCredibilityDelta +
    stockCepoCredDelta +
    realSolvencyCredDelta +
    pendingLeakCredPts +
    leakInconsistencyPenaltyPts +
    enactedBillCredDelta +
    traitMods.credibilityBonusPts +
    phase3FiscalEval.pactCredibilityDelta +
    bimonetarismEval.credibilityDeltaPts +
    governanceEval.credibilityDeltaPts +
    provincialScripEval.credibilityDeltaPts +
    (electionOutcome ? electionOutcome.credibilityDelta : 0);
  if (unifiedFloatBonusTriggered) baseCredibilityDelta += 15;
  if (currencyRunTriggered) baseCredibilityDelta -= 10;
  if (effectiveTreasuryAssistance) baseCredibilityDelta -= 6;
  else baseCredibilityDelta += 2;
  if (realRateDiffPct >= 0.5) baseCredibilityDelta += 1;
  if (realRateDiffPct < -3.0) baseCredibilityDelta -= 3;
  if (orthodoxFiscalSupportActive) baseCredibilityDelta += 1;
  if (nextTreasuryDeficitTrn <= -0.1 && !effectiveTreasuryAssistance) baseCredibilityDelta += 1;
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
  const nextPoliticalTension = Math.round(
    safeClamp(
      100 - nextSectors.economyMinistry + unionTariffEval.politicalTensionDelta,
      5,
      100,
      50
    )
  );

  // 12. REM 3-Month Market Inflation Expectation
  const orthodoxRemRelief = orthodoxFiscalSupportActive ? 0.35 : 0;
  const leakInconsistencyRemShock = leakInconsistencyPenaltyPts < 0 ? 0.6 : 0;
  const memoryRemReliefPp = round2(anchoringDiscount * 1.4);
  const memoryRemDistrustPp = round2(activeMemory.distrustScore * 0.18);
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
        anchorRemDelta -
        memoryRemReliefPp +
        memoryRemDistrustPp -
        traitMods.remReliefPp +
        microEval.remDeltaPp +
        (corridorMetrics?.remVolatilityPp ?? 0),
      0.4,
      46.0,
      roundedMonthlyInflation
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

  let nextInvestorRoadshow: InvestorRoadshowState = {
    ...currentRoadshow,
    cooldownMonthsRemaining: Math.max(0, currentRoadshow.cooldownMonthsRemaining - 1),
  };

  const nextTurnDateLabel = advanceMandateDateLabel(current.dateLabel, 1, nextMonth);

  if (nextMonth > 0 && nextMonth % 6 === 0) {
    const ratingEval = evaluateSemestralCreditRating(nextCreditRating, {
      month: nextMonth,
      dateLabel: nextTurnDateLabel,
      netReservesUsdM: nextNetReservesUsdM,
      monthlyInflation: roundedMonthlyInflation,
      fxGap: finalFxGapPostRating,
      credibility: nextCredibility,
      nominalAnchor: nextNominalAnchor,
      scenarioId,
      presidentArchetype,
      realSolvencyRatioPct: nextRealSolvency.solvencyRatioPct,
      roadshowScoreBonusPts: roadshowRatingBonusPts,
    });
    nextCreditRating = ratingEval.nextRatingState;
    semestralRatingReport = ratingEval.report;
    // Consume semester roadshow bonus after rating evaluation
    nextInvestorRoadshow = {
      ...nextInvestorRoadshow,
      ratingScoreBonusPts: 0,
      countryRiskBonusBps: Math.round(nextInvestorRoadshow.countryRiskBonusBps * 0.5),
    };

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

  const rawNextCapitalMarkets = calculateNextCapitalMarkets(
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
      roadshowCountryRiskBonusBps,
      multilateralRiskReliefBps: nextMultilateralCredits.disbursedIds.length * 30,
    },
    policy,
    {
      currencyRunTriggered,
      anchorBroken: Boolean(nextNominalAnchor?.bandBroken),
      fiscalEmissionTrn,
    }
  );
  const etapa6RiskBpsDelta =
    normativaComAEval.countryRiskDeltaBps +
    governanceEval.countryRiskDeltaBps +
    microEval.countryRiskDeltaBps;
  const nextCapitalMarkets =
    etapa6RiskBpsDelta !== 0
      ? {
          ...rawNextCapitalMarkets,
          countryRiskBps: Math.max(
            180,
            Math.round(rawNextCapitalMarkets.countryRiskBps + etapa6RiskBpsDelta)
          ),
        }
      : rawNextCapitalMarkets;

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

  // Evaluate Phase 2 Market Memory, Dynamic President Traits & Legislative Agenda
  const nextMarketMemory = evaluateNextMarketMemory(current.marketMemory, {
    realRatePositive: realRateDiffPct > 0,
    anchorCompliant: !anchorBreachThisTurn,
    anchorSwitched:
      Boolean(current.marketMemory?.lastAnchorRegime) &&
      Boolean(nextNominalAnchor?.regime) &&
      current.marketMemory?.lastAnchorRegime !== nextNominalAnchor?.regime,
    treasuryPrinted: effectiveTreasuryAssistance,
    leakInconsistent: leakInconsistencyPenaltyPts < 0,
    nextAnchorRegime: nextNominalAnchor?.regime,
  });

  const prevRealSolvencyPct = current.realSolvency
    ? current.realSolvency.solvencyRatioPct
    : computeBcraRealSolvency(current).solvencyRatioPct;
  const nextPresidentTraits = evolvePresidentTraitTree(current.presidentTraits, {
    realRatePositive: realRateDiffPct > 0,
    treasuryAssistance: effectiveTreasuryAssistance,
    activityIndex: nextActivityIndex,
    productiveCreditQuotaPct: encajeInfo.productiveCreditQuotaPct,
    isUnifiedFloat: isUnifiedFloatNow,
    fxGap: finalFxGapPostRating,
    reservesDeltaUsdM: nextNetReservesUsdM - current.netReservesUsdM,
    realSolvencyRatioPct: nextRealSolvency.solvencyRatioPct,
    balanceImproved:
      nextRealSolvency.solvencyRatioPct > prevRealSolvencyPct + 0.5 ||
      nextRemuneratedTrn < current.remuneratedLiabilitiesTrn - 0.1 ||
      nextLetrasIntransferiblesUsdM < (current.letrasIntransferiblesUsdM ?? 65000),
  });

  const nextActiveLegislativeBill = maybeTriggerLegislativeAgenda(nextMonth, current, {
    isPreview: context.isPreview,
    forcedLegislativeBillType: context.forcedLegislativeBillType,
    legislativeRandomFn: context.legislativeRandomFn,
    disableRandomLegislativeBills: context.disableRandomLegislativeBills,
  });

  const legislativeEvent = unresolvedPendingBill
    ? `Sanción por omisión ("${unresolvedPendingBill.title}"): el proyecto fue promulgado al cerrar el mes sin defensa parlamentaria (-7 Cred., +4,8 pp brecha).`
    : current.lastLegislativeNotice && current.activeLegislativeBill?.month === current.month
      ? current.lastLegislativeNotice
      : null;

  // Etapa 5: Cisne Negro Financiero (Estrés Bancario y Efecto Contagio)
  const nextPendingBankingStress: BankingStressEvent | null =
    current.pendingBankingStress ??
    maybeTriggerBankingStressEvent(
      nextMonth,
      {
        realRateDiffPct,
        policyRateTna: safeTna,
        banksHealth: nextSectors.banks,
        al30dParityUsd: nextCapitalMarkets.al30dParityUsd,
        netReservesUsdM: nextNetReservesUsdM,
      },
      {
        isPreview: context.isPreview,
        forcedBankingStress: context.forcedBankingStress,
        disableRandomBankingStress: context.disableRandomBankingStress,
        bankingStressRandomFn: context.bankingStressRandomFn,
      }
    );

  // Etapa 6: Factores de Variación de Base Monetaria & Sala de Crisis en Tiempo Real
  const baseMoneyFactorEntry = computeBaseMoneyFactorEntry({
    month: nextMonth,
    dateLabel: nextTurnDateLabel,
    fxInterventionUsdM: safeFxInt + conditionalBuyExecutedUsdM - fxBandCeilingDefenseUsdM,
    officialFx: finalOfficialFx,
    fiscalEmissionTrn,
    treasuryAccountFlowTrn,
    endogenousEmissionTrn,
    sterilizedLetrasTrn,
    rofexLossEmissionTrn,
    normativaBaseDeltaTrn: normativaComAEval.baseMoneyDeltaTrn,
  });
  const nextBaseMoneyFactorsHistory = [
    ...(current.baseMoneyFactorsHistory ?? []),
    baseMoneyFactorEntry,
  ].slice(-96);
  const nextPendingCrisisRoom =
    current.pendingCrisisRoom ??
    maybeTriggerCrisisRoomEvent(nextMonth, current, {
      isPreview: context.isPreview,
      forcedCrisisScenario: context.forcedCrisisScenario,
      disableRandomCrisisRoom: context.disableRandomCrisisRoom,
      randomFn: context.crisisRoomRandomFn,
    });
  const finalCommercialDebtStockUsdB = round1(
    safeClamp(
      nextCommercialDebtStockUsdB +
        normativaComAEval.commercialDebtDeltaUsdB +
        governanceEval.commercialDebtDeltaUsdB,
      0,
      60,
      nextCommercialDebtStockUsdB
    )
  );

  const effectiveTurnEndTna = Math.min(MAX_POLICY_RATE_TNA, safeTna + informativeBandRateHikeTna);

  // Etapa 8: FX Gap causal breakdown ("¿Por qué cambió la Brecha?") & Lag Pipeline update
  const resolvedEndFxGap = isFullDollarizationActive ? 0 : finalFxGapPostRating;
  const fxGapDeltaPp = round1(resolvedEndFxGap - current.fxGap);
  const rawFxGapFactors: FactorContribution[] = [
    {
      label: 'Tasa real inmediata y Plazo Fijo',
      value: round1(
        (effectiveRegime === 'free-float' ? 0 : -effectiveRealRateForCapital * 1.5) +
          depositGapAdjustmentPp
      ),
      unit: 'pp',
    },
    {
      label:
        effectiveRegime === 'free-float'
          ? 'Unificación / Flotación cambiaria'
          : 'Crawling y atraso cambiario',
      value: round1(
        effectiveRegime === 'free-float'
          ? -current.fxGap * 0.8 + (currencyRunTriggered ? 14 : 0)
          : (current.monthlyInflation - officialDevalPct) * 1.45
      ),
      unit: 'pp',
    },
    {
      label: 'Intervención Spot, ROFEX y Blend',
      value: round1(
        (safeFxInt < 0 ? safeFxInt / 260 : safeFxInt / 480) -
          rofexSpec.gapReliefPp +
          blendGapReliefPp +
          pgnmOngoingGapPp
      ),
      unit: 'pp',
    },
    {
      label: 'Asistencia fiscal y emisión rezagada',
      value: round1(
        (effectiveTreasuryAssistance ? 7.0 : -1.0) + laggedGapPressure
      ),
      unit: 'pp',
    },
    {
      label: 'Capas del cepo, normativa y microestructura',
      value: round1(
        cepoTotalGapImpact +
          stockCepoGapShockPp +
          etapa6FxGapDeltaPp +
          bimonetarismEval.fxGapDeltaPp
      ),
      unit: 'pp',
    },
    {
      label: 'Entorno global, estacionalidad y shocks',
      value: round1(
        fedGapPressure +
          commoditiesGapImpact +
          seasonalCycle.fxGapImpactPp +
          electoralDollarizationGapPp +
          blackSwanGapPressurePp +
          encajeMetrics.panicFxGapPressurePp +
          safeShockGap
      ),
      unit: 'pp',
    },
  ];
  const fxGapFactors = rawFxGapFactors.filter((f) => Math.abs(f.value) >= 0.1);
  lastTurnBreakdown.fxGapDeltaPp = fxGapDeltaPp;
  lastTurnBreakdown.fxGapFactors =
    fxGapFactors.length > 0
      ? fxGapFactors
      : [{ label: 'Equilibrio cambiario', value: 0, unit: 'pp' }];

  const nextMonetaryLagPipeline = appendMonetaryLagEntry(current.monetaryLagPipeline, {
    month: nextMonth,
    realRateDiffPct,
    encajeDeltaPct: round1(safeEncajes - current.reserveRequirementPct),
    activityIndex: nextActivityIndex,
  });

  const nextBaseDraft = sanitizeSnapshot({
    month: nextMonth,
    dateLabel: nextTurnDateLabel,
    monthlyInflation: roundedMonthlyInflation,
    remInflation3m: baseRem3m,
    annualInflation: nextAnnualInflation,
    officialFx: finalOfficialFx,
    financialFx: isFullDollarizationActive ? finalOfficialFx : finalFinancialFxPostRating,
    fxGap: isFullDollarizationActive ? 0 : finalFxGapPostRating,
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
    policyRateTna: effectiveTurnEndTna,
    activeRepoRateTna: Math.max(
      effectiveTurnEndTna,
      corridorMetrics ? corridorMetrics.activeTna : current.activeRepoRateTna ?? effectiveTurnEndTna
    ),
    minPlazoFijoRateTna: depositTna,
    term90DayBonusPct,
    termBonusTenorDays,
    pgnmLimitPct: nextPgnm,
    exportBlendScheme: blendScheme,
    policyRateTem: tnaToTem(effectiveTurnEndTna),
    reserveRequirementPct: safeEncajes,
    encajePesoSightPct: encajeInfo.sightPct,
    encajePesoTermPct: encajeInfo.termPct,
    encajeUsdPct: encajeInfo.usdPct,
    termEncajeBondIntegrationPct: encajeInfo.bondIntegrationPct,
    productiveCreditQuotaPct: encajeInfo.productiveCreditQuotaPct,
    cepoStockDebtRestriction: nextStockRestriction,
    commercialDebtStockUsdB: finalCommercialDebtStockUsdB,
    boprealLiabilityUsdM: current.boprealLiabilityUsdM ?? 0,
    activeSwapTranches,
    letrasIntransferiblesUsdM: nextLetrasIntransferiblesUsdM,
    realSolvency: nextRealSolvency,
    exchangeRegime: effectiveRegime,
    cepoLayers,
    globalContext: nextGlobalContext,
    lastTurnBreakdown,
    unifiedFloatBonusGranted: nextUnifiedFloatBonusGranted,
    treasuryDeficitTrn: nextTreasuryDeficitTrn,
    treasuryInterestCostTrn,
    treasuryFinancialBalanceTrn: nextTreasuryFinancialBalanceTrn,
    fiscalDisciplineStreak: nextFiscalDisciplineStreak,
    lastTreasurySurplusAllocation,
    treasuryFxBufferUsdM: nextTreasuryFxBufferUsdM,
    congress: nextCongress,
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
    mandateLengthMonths: current.mandateLengthMonths,
    marketMemory: nextMarketMemory,
    activeLegislativeBill: nextActiveLegislativeBill,
    lastLegislativeNotice: unresolvedPendingBill ? legislativeEvent : null,
    presidentTraits: nextPresidentTraits,
    treasuryAccountBalanceTrn: nextTreasuryAccountBalanceTrn,
    lastTreasuryAccountFlowTrn: treasuryAccountFlowTrn,
    activeFiscalPact: nextActiveFiscalPact,
    lastFiscalCoordinationNotice: fiscalPactEvent ?? current.lastFiscalCoordinationNotice ?? null,
    lastProfitDistributionNotice: current.lastProfitDistributionNotice ?? null,
    chinaSwapFreeUse: nextChinaSwapFreeUse,
    smlBrazil: currentSmlBrazil,
    investorRoadshow: nextInvestorRoadshow,
    multilateralCredits: nextMultilateralCredits,
    bimonetarism: bimonetarismEval.nextState,
    debtMicrostructure: nextDebtMicrostructure,
    unionTariff: unionTariffEval.nextState,
    pendingBankingStress: nextPendingBankingStress,
    lastBankingStressNotice: current.lastBankingStressNotice ?? null,
    goldOperations: currentGoldOps,
    normativaComA: {
      ...effectiveNormativaComA,
      lastNotice: normativaComAEval.summary ?? effectiveNormativaComA.lastNotice ?? null,
    },
    governance: normalizeGovernanceState(current.governance),
    baseMoneyFactorsHistory: nextBaseMoneyFactorsHistory,
    irreversibleRegime: current.irreversibleRegime ?? 'none',
    secondMandateActive: Boolean(current.secondMandateActive),
    pendingCrisisRoom: nextPendingCrisisRoom,
    lastCrisisRoomNotice: current.lastCrisisRoomNotice ?? null,
    crisisRoomCount: current.crisisRoomCount ?? 0,
    provincialQuasiCurrency: provincialScripEval.nextState,
    crowdingOut: crowdingOutEval.nextState,
    arcaFxAudit: {
      ...arcaAuditEval.nextState,
      eligible: finalFxGapPostRating > 35,
      active: arcaAuditEval.nextState.active && finalFxGapPostRating > 35,
    },
    microstructure: microEval.nextState,
    institutionalCapital: evaluateInstitutionalCapitalTurn(current.institutionalCapital, {
      credibility: finalCredibilityPostRating,
      tnaJump,
      encajeJump,
      anchorBreach: anchorBreachThisTurn,
      anchorSwitched:
        Boolean(current.marketMemory?.lastAnchorRegime) &&
        Boolean(nextNominalAnchor?.regime) &&
        current.marketMemory?.lastAnchorRegime !== nextNominalAnchor?.regime,
      ministryHealth: nextSectors.economyMinistry,
      congressSupportPct: nextCongress.governingSupportPct,
      inflationTargetHit:
        nextNominalAnchor?.regime === 'inflation-targeting'
          ? roundedMonthlyInflation <= nextNominalAnchor.inflationTargetMonthlyPct
          : roundedMonthlyInflation <= current.monthlyInflation,
      consistencyStreak: nextMarketMemory.consistencyStreak,
      fxGap: isFullDollarizationActive ? 0 : finalFxGapPostRating,
      bankRunActive,
      currencyRunTriggered,
    }),
    consecutiveZeroCredibilityMonths:
      finalCredibilityPostRating <= 0 ? prevZeroCredibilityStreak + 1 : 0,
    consecutiveZeroMinistryMonths: nextZeroMinistryStreak,
    monetaryLagPipeline: nextMonetaryLagPipeline,
    boardMinutes: current.boardMinutes,
    playerRole: current.playerRole,
    ministerModeState: current.ministerModeState,
    sefycSupervision: advanceSefycCooldowns(current.sefycSupervision),
  });

  // Etapa 9: Apply Economy Minister fiscal, debt auction rollover, agro/trade, and federal political deltas
  let roleAdjustedDraft = nextBaseDraft;
  if (isMinisterRole) {
    const ministerEval = evaluateEconomyMinisterTurn(
      current,
      policy.ministerPolicy,
      safeTna,
      nextBaseDraft.monthlyInflation,
      nextBaseDraft.fxGap,
      nextBaseDraft.activityIndex,
      aiBcraDecision
        ? {
            stanceLabel: aiBcraDecision.stanceLabel,
            summary: aiBcraDecision.summary,
            actionsTaken: aiBcraDecision.actionsTaken,
          }
        : undefined,
      {
        tone: policy.ministerSpeechTone,
        customDeclaration: policy.ministerCustomDeclaration,
        statement: policy.statement,
      }
    );

    const adjInflation = round1(
      safeClamp(
        nextBaseDraft.monthlyInflation + ministerEval.inflationDeltaPp,
        0.1,
        85,
        nextBaseDraft.monthlyInflation
      )
    );
    const adjFxGap = round1(
      safeClamp(nextBaseDraft.fxGap + ministerEval.fxGapDeltaPp, 0, 260, nextBaseDraft.fxGap)
    );
    const adjFinancialFx = Math.round(nextBaseDraft.officialFx * (1 + adjFxGap / 100));
    const adjActivity = round1(
      safeClamp(
        nextBaseDraft.activityIndex + ministerEval.activityDeltaPts,
        60,
        126,
        nextBaseDraft.activityIndex
      )
    );
    const adjNetReserves = Math.round(
      safeClamp(
        nextBaseDraft.netReservesUsdM + ministerEval.reservesDeltaUsdM,
        -25000,
        120000,
        nextBaseDraft.netReservesUsdM
      )
    );
    const adjGrossReserves = Math.max(
      0,
      Math.round(
        (nextBaseDraft.grossReservesUsdM ?? adjNetReserves + 9500) + ministerEval.reservesDeltaUsdM
      )
    );
    const adjDeficitTrn = round2(
      safeFinite(
        nextBaseDraft.treasuryDeficitTrn + ministerEval.treasuryDeficitDeltaTrn,
        nextBaseDraft.treasuryDeficitTrn
      ),
      nextBaseDraft.treasuryDeficitTrn
    );
    const adjFinancialBalanceTrn = round2(
      safeFinite(
        (nextBaseDraft.treasuryFinancialBalanceTrn ?? adjDeficitTrn) +
          ministerEval.treasuryDeficitDeltaTrn,
        adjDeficitTrn
      ),
      adjDeficitTrn
    );
    const adjTreasuryCashTrn = round2(
      Math.max(
        0,
        safeFinite(
          (nextBaseDraft.treasuryAccountBalanceTrn ?? 1.0) +
            ministerEval.treasuryCashAccountDeltaTrn +
            (adjDeficitTrn < 0 ? Math.abs(adjDeficitTrn) * 0.25 : -Math.max(0, adjDeficitTrn) * 0.15),
          0.8
        )
      )
    );
    const adjCongress = applyCongressSeatShift(
      nextBaseDraft.congress,
      ministerEval.congressSupportDeltaPct
    );
    const adjCapitalMarkets = nextBaseDraft.capitalMarkets
      ? {
          ...nextBaseDraft.capitalMarkets,
          countryRiskBps: Math.round(
            safeClamp(
              nextBaseDraft.capitalMarkets.countryRiskBps + ministerEval.countryRiskDeltaBps,
              250,
              4500,
              nextBaseDraft.capitalMarkets.countryRiskBps
            )
          ),
        }
      : nextBaseDraft.capitalMarkets;

    const adjBreakdown = nextBaseDraft.lastTurnBreakdown
      ? {
          ...nextBaseDraft.lastTurnBreakdown,
          inflationDeltaPp: round1(adjInflation - current.monthlyInflation),
          inflationFactors:
            Math.abs(ministerEval.inflationDeltaPp) >= 0.05
              ? [
                  ...nextBaseDraft.lastTurnBreakdown.inflationFactors,
                  {
                    label: 'Subsidios, tarifas e impuestos (Hacienda)',
                    value: round2(ministerEval.inflationDeltaPp),
                    unit: 'pp' as const,
                  },
                ]
              : nextBaseDraft.lastTurnBreakdown.inflationFactors,
          reservesDeltaUsdM: adjNetReserves - current.netReservesUsdM,
          reservesFactors:
            Math.abs(ministerEval.reservesDeltaUsdM) >= 15
              ? [
                  ...nextBaseDraft.lastTurnBreakdown.reservesFactors,
                  {
                    label: 'Retenciones agro, comercio y RIGI (Hacienda)',
                    value: Math.round(ministerEval.reservesDeltaUsdM),
                    unit: 'USD M' as const,
                  },
                ]
              : nextBaseDraft.lastTurnBreakdown.reservesFactors,
          fxGapDeltaPp: round1(adjFxGap - current.fxGap),
          fxGapFactors:
            Math.abs(ministerEval.fxGapDeltaPp) >= 0.1
              ? [
                  ...(nextBaseDraft.lastTurnBreakdown.fxGapFactors ?? []),
                  {
                    label: 'Impuestos cambiarios y resultado fiscal (Hacienda)',
                    value: round1(ministerEval.fxGapDeltaPp),
                    unit: 'pp' as const,
                  },
                ]
              : nextBaseDraft.lastTurnBreakdown.fxGapFactors,
          activityDeltaPts: round1(adjActivity - current.activityIndex),
          activityFactors:
            Math.abs(ministerEval.activityDeltaPts) >= 0.05
              ? [
                  ...(nextBaseDraft.lastTurnBreakdown.activityFactors ?? []),
                  {
                    label: 'Política fiscal, gasto y presión tributaria',
                    value: round2(ministerEval.activityDeltaPts),
                    unit: 'pts' as const,
                  },
                ]
              : nextBaseDraft.lastTurnBreakdown.activityFactors,
        }
      : nextBaseDraft.lastTurnBreakdown;

    const adjProvincialScrip =
      ministerEval.blockProvincialScrip && nextBaseDraft.provincialQuasiCurrency
        ? {
            ...nextBaseDraft.provincialQuasiCurrency,
            active: false,
            stockPctBase: 0,
            issuingProvinces: [],
            lastNotice:
              'Pactos Fiscales Regionales vigentes bloquean la emisión de cuasi-monedas provinciales.',
          }
        : nextBaseDraft.provincialQuasiCurrency;

    const prevPassedLawsCount = current.ministerModeState?.passedLaws?.length ?? 0;
    const prevDeregCount = (current.ministerModeState?.advanced?.deregulationPackages ?? []).filter(
      (d) => d.status !== 'inactive'
    ).length;
    const nextPassedLawsCount = ministerEval.nextMinisterModeState.passedLaws.length;
    const nextDeregCount = (
      ministerEval.nextMinisterModeState.advanced?.deregulationPackages ?? []
    ).filter((d) => d.status !== 'inactive').length;
    const prevRegionalPactsCount = (current.ministerModeState?.advanced?.regionalPacts ?? []).filter(
      (p) => p.active
    ).length;
    const nextRegionalPactsCount = (
      ministerEval.nextMinisterModeState.advanced?.regionalPacts ?? []
    ).filter((p) => p.active).length;

    const nextMinisterTraits = evolveMinisterTraitTree(current.presidentTraits, {
      treasuryDeficitTrn: adjDeficitTrn,
      rolloverPct: ministerEval.nextMinisterModeState.lastAuctionRolloverPct,
      congressSupportPct: adjCongress?.governingSupportPct ?? 45,
      regionalPactSigned: nextRegionalPactsCount > 0 || nextRegionalPactsCount > prevRegionalPactsCount,
      governorCompactActive: Boolean(policy.ministerPolicy?.governorWorksCompact),
      reformsCount: nextPassedLawsCount + nextDeregCount,
      newReformThisTurn: nextPassedLawsCount > prevPassedLawsCount || nextDeregCount > prevDeregCount,
    });

    roleAdjustedDraft = sanitizeSnapshot({
      ...nextBaseDraft,
      credibility: Math.round(
        safeClamp(
          nextBaseDraft.credibility + ministerEval.credibilityDeltaPts,
          0,
          100,
          nextBaseDraft.credibility
        )
      ),
      monthlyInflation: adjInflation,
      annualInflation: computeAnnualInflation([
        ...updatedTrailingInflations.slice(0, -1),
        adjInflation,
      ]),
      fxGap: adjFxGap,
      financialFx: adjFinancialFx,
      activityIndex: adjActivity,
      netReservesUsdM: adjNetReserves,
      grossReservesUsdM: adjGrossReserves,
      treasuryDeficitTrn: adjDeficitTrn,
      treasuryFinancialBalanceTrn: adjFinancialBalanceTrn,
      treasuryAccountBalanceTrn: adjTreasuryCashTrn,
      congress: adjCongress,
      capitalMarkets: adjCapitalMarkets,
      provincialQuasiCurrency: adjProvincialScrip,
      sectors: {
        ...nextBaseDraft.sectors,
        exporters: Math.round(
          safeClamp(nextBaseDraft.sectors.exporters + ministerEval.sectorDeltas.exporters, 0, 100, 50)
        ),
        banks: Math.round(
          safeClamp(nextBaseDraft.sectors.banks + ministerEval.sectorDeltas.banks, 0, 100, 50)
        ),
        economyMinistry: Math.round(
          safeClamp(
            nextBaseDraft.sectors.economyMinistry + ministerEval.sectorDeltas.economyMinistry,
            0,
            100,
            50
          )
        ),
      },
      lastTurnBreakdown: adjBreakdown,
      playerRole: 'economy-minister',
      ministerModeState: ministerEval.nextMinisterModeState,
      presidentTraits: nextMinisterTraits,
    });
  }

  // Expansión Final: Geopolítica (Moody's/S&P/Fitch, MSCI, Washington-Beijing, Carry Trade),
  // Microeconomía de la Calle (Canuto/Argendólares, Costo Argentino ITCRM, Conflictividad Sectorial),
  // y Dinámica de Gabinete / Imagen Presidencial (compatible con ambos roles)
  const prevGeo = normalizeGeopoliticsState(current.geopolitics, current);
  const prevMicro = normalizeMicroStreetState(current.microStreet, current);
  const prevCabinet = normalizeCabinetDynamicsState(current.cabinetDynamics, current);

  const activeCepoLayersCount = countActiveCepoLayers(roleAdjustedDraft.cepoLayers);
  const chinaTradeSigned = Boolean(
    roleAdjustedDraft.ministerModeState?.advanced?.tradePolicy?.signedAgreements?.includes(
      'acuerdo-asia'
    )
  );
  const geoEval = evaluateGeopoliticsAndCarryTradeTurn({
    prev: prevGeo,
    nextMonth: roleAdjustedDraft.month,
    creditGrade: roleAdjustedDraft.creditRating?.grade ?? 'CCC',
    ratingAction: semestralRatingReport?.action ?? null,
    netReservesUsdM: roleAdjustedDraft.netReservesUsdM,
    treasuryDeficitTrn: roleAdjustedDraft.treasuryDeficitTrn,
    fxGap: roleAdjustedDraft.fxGap,
    monthlyInflation: roleAdjustedDraft.monthlyInflation,
    realRateDiffPct,
    crawlingPegRatePct: policy.crawlingPegRatePct,
    activeCepoLayersCount,
    cepoStockDebtRestriction: Boolean(roleAdjustedDraft.cepoStockDebtRestriction),
    chinaSwapActive: Boolean(roleAdjustedDraft.chinaSwapFreeUse?.active),
    chinaSwapExpandedTranches: roleAdjustedDraft.chinaSwapFreeUse?.expandedTranches ?? 0,
    pbocTrancheActive: Boolean(roleAdjustedDraft.activeSwapTranches?.includes('pboc-tranche-1')),
    chinaTradeDealSigned: chinaTradeSigned,
    electoralCycle,
    politicalTension: roleAdjustedDraft.politicalTension,
    fedRatePct: roleAdjustedDraft.globalContext.fedRatePct,
    blackSwanId: roleAdjustedDraft.globalContext.activeBlackSwan?.id ?? null,
    shockSeverity: shock.severity,
    shockCategory: shock.category,
    rolloverFailureStreak: roleAdjustedDraft.ministerModeState?.rolloverFailureStreak ?? 0,
  });

  // Washington vs Beijing tension hardens active IMF reserve targets
  if (
    nextActiveAgreement &&
    nextActiveAgreement.type === 'imf-facility' &&
    geoEval.nextGeopolitics.imfTargetHardeningActive &&
    !prevGeo.imfTargetHardeningActive
  ) {
    const extraTarget = geoEval.nextGeopolitics.imfExtraReserveTargetUsdM;
    nextActiveAgreement = {
      ...nextActiveAgreement,
      quarterlyReserveGainTargetUsdM:
        (nextActiveAgreement.quarterlyReserveGainTargetUsdM ?? 800) + extraTarget,
      targetNetReservesUsdM:
        (nextActiveAgreement.targetNetReservesUsdM ?? 0) + extraTarget,
      targetMonth:
        nextActiveAgreement.targetMonth + geoEval.nextGeopolitics.imfReviewDelayTurns,
      targetDescription: `${nextActiveAgreement.targetDescription} [Tensión EE.UU.-China: +USD ${extraTarget}M meta]`,
    };
  }

  const freightDeregInTransition = Boolean(
    roleAdjustedDraft.ministerModeState?.advanced?.deregulationPackages?.some(
      (p) => p.id === 'transporte-cargas' && p.status === 'transition'
    )
  );
  const streetMicroEval = evaluateMicroStreetAndSectoralConflictsTurn({
    prev: prevMicro,
    nextMonth: roleAdjustedDraft.month,
    itcrm: roleAdjustedDraft.itcrm,
    monthlyInflation: roleAdjustedDraft.monthlyInflation,
    fxGap: roleAdjustedDraft.fxGap,
    credibility: roleAdjustedDraft.credibility,
    policy,
    prevEncajePct: current.reserveRequirementPct,
    prevRetentionsPct: current.ministerModeState ? 25 : 25,
    blanqueoExecutedCount:
      roleAdjustedDraft.ministerModeState?.advanced?.blanqueoExecutedCount ?? 0,
    currencyCompetitionEnabled: Boolean(roleAdjustedDraft.bimonetarism?.currencyCompetitionEnabled),
    isHarvestSeason: seasonalCycle.id === 'cosecha-gruesa',
    freightDeregulationInTransition: freightDeregInTransition,
    banksRelation: roleAdjustedDraft.sectors.banks,
    walletEncajePct: roleAdjustedDraft.normativaComA?.walletEncajePct ?? 0,
  });

  const combinedReservesDelta = geoEval.reservesDeltaUsdM + streetMicroEval.reservesDeltaUsdM;
  const combinedFxGapDelta = round1(geoEval.fxGapDeltaPp + streetMicroEval.fxGapDeltaPp);
  const combinedInfDelta = streetMicroEval.inflationDeltaPp;
  const combinedActDelta = streetMicroEval.activityDeltaPts;

  const finalGeoNetReserves = Math.round(
    safeClamp(
      roleAdjustedDraft.netReservesUsdM + combinedReservesDelta,
      -25000,
      120000,
      roleAdjustedDraft.netReservesUsdM
    )
  );
  const finalGeoFxGap = round1(
    safeClamp(roleAdjustedDraft.fxGap + combinedFxGapDelta, 0, 280, roleAdjustedDraft.fxGap)
  );
  const finalGeoInf = round1(
    safeClamp(
      roleAdjustedDraft.monthlyInflation + combinedInfDelta,
      0.2,
      50,
      roleAdjustedDraft.monthlyInflation
    )
  );
  const finalGeoAct = round1(
    safeClamp(
      roleAdjustedDraft.activityIndex + combinedActDelta,
      60,
      130,
      roleAdjustedDraft.activityIndex
    )
  );
  const finalGeoCred = Math.round(
    safeClamp(
      roleAdjustedDraft.credibility + geoEval.credibilityDeltaPts,
      0,
      100,
      roleAdjustedDraft.credibility
    )
  );

  const cabinetEval = evaluateCabinetAndPresidencyTurn({
    prev: prevCabinet,
    nextMonth: roleAdjustedDraft.month,
    monthlyInflation: finalGeoInf,
    prevMonthlyInflation: current.monthlyInflation,
    activityIndex: finalGeoAct,
    realWageIndex:
      roleAdjustedDraft.ministerModeState?.realWageIndex ??
      roleAdjustedDraft.unionTariff?.realWageIndex ??
      96,
    fxGap: finalGeoFxGap,
    electoralCycle,
    playerRole: isMinisterRole ? 'economy-minister' : 'bcra-president',
  });

  const expCapitalMarkets = roleAdjustedDraft.capitalMarkets
    ? {
        ...roleAdjustedDraft.capitalMarkets,
        countryRiskBps: Math.round(
          safeClamp(
            roleAdjustedDraft.capitalMarkets.countryRiskBps + geoEval.countryRiskDeltaBps,
            220,
            4800,
            roleAdjustedDraft.capitalMarkets.countryRiskBps
          )
        ),
      }
    : roleAdjustedDraft.capitalMarkets;

  // --- 6 Mecánicas Estructurales y Sistémicas de la Economía Argentina ---
  const prevStructural = normalizeStructuralMechanicsState(current.structuralMechanics, current);
  const currentMinisterPolicy = policy.ministerPolicy;
  const activeTariffCoverage =
    currentMinisterPolicy?.tariffSegments
      ? (currentMinisterPolicy.tariffSegments.n1Pct +
          currentMinisterPolicy.tariffSegments.n2Pct +
          currentMinisterPolicy.tariffSegments.n3Pct +
          currentMinisterPolicy.tariffSegments.industryPct) /
        4
      : roleAdjustedDraft.unionTariff?.tariffCostCoveragePct ?? 62;
  const prevTariffCoverage = current.unionTariff?.tariffCostCoveragePct ?? activeTariffCoverage;
  const activeTariffPace = roleAdjustedDraft.unionTariff?.utilityTariffPace ?? 'gradual';
  const activeSubsidiesPct =
    currentMinisterPolicy?.economicSubsidiesPct ??
    (activeTariffPace === 'freeze'
      ? 118
      : activeTariffPace === 'sinceramiento'
        ? 76
        : 100);
  const activeFuelTaxPct = currentMinisterPolicy?.taxMatrix?.combustiblesTaxPct ?? 100;
  const structuralEval = evaluateStructuralMechanicsTurn({
    prev: prevStructural,
    nextMonth: roleAdjustedDraft.month,
    policy,
    ministerPolicy: currentMinisterPolicy,
    prevPolicyRateTna: current.policyRateTna,
    nextPolicyRateTna: roleAdjustedDraft.policyRateTna,
    officialDevalPct,
    monthlyInflation: finalGeoInf,
    fxGap: finalGeoFxGap,
    itcrm: roleAdjustedDraft.itcrm,
    monetaryBaseTrn: roleAdjustedDraft.monetaryBaseTrn,
    remuneratedLiabilitiesTrn: roleAdjustedDraft.remuneratedLiabilitiesTrn,
    prevActivityIndex: current.activityIndex,
    activityIndex: finalGeoAct,
    netReservesUsdM: finalGeoNetReserves,
    treasuryDeficitTrn: roleAdjustedDraft.treasuryDeficitTrn,
    countryRiskBps: expCapitalMarkets?.countryRiskBps ?? 1200,
    depositFlightRiskPct: roleAdjustedDraft.usdDepositFlightRiskPct ?? 0,
    isHarvestSeason: seasonalCycle.id === 'cosecha-gruesa',
    specialExportDollarActive: Boolean(exportDollarInflowUsdM > 0),
    ministerExportWindowActive: Boolean(
      (roleAdjustedDraft.ministerModeState?.advanced?.exportWindowActiveTurns ?? 0) > 0
    ),
    tariffCoveragePct: activeTariffCoverage,
    prevTariffCoveragePct: prevTariffCoverage,
    subsidiesIndexPct: activeSubsidiesPct,
    fuelTaxIndexPct: activeFuelTaxPct,
    tariffFrozen: activeTariffPace === 'freeze',
    selectiveDefaultActive: geoEval.nextGeopolitics.selectiveDefaultActive,
    rolloverFailureStreak: roleAdjustedDraft.ministerModeState?.rolloverFailureStreak ?? 0,
    reprofileRiskActive:
      (roleAdjustedDraft.ministerModeState?.rolloverFailureStreak ?? 0) >= 1 ||
      (expCapitalMarkets?.countryRiskBps ?? 1200) >= 2150,
    isPreview: context.isPreview,
  });

  const finalStructNetReserves = Math.round(
    safeClamp(
      finalGeoNetReserves + structuralEval.reservesDeltaUsdM,
      -25000,
      120000,
      finalGeoNetReserves
    )
  );
  const isFullDollarization = roleAdjustedDraft.irreversibleRegime === 'full-dollarization';
  const finalStructFxGap = isFullDollarization
    ? 0
    : round1(safeClamp(finalGeoFxGap + structuralEval.fxGapDeltaPp, 0, 280, finalGeoFxGap));
  const finalStructInf = round1(
    safeClamp(
      finalGeoInf + (isFullDollarization ? Math.min(0.15, structuralEval.inflationDeltaPp * 0.1) : structuralEval.inflationDeltaPp),
      0.2,
      isFullDollarization ? 1.0 : 50,
      finalGeoInf
    )
  );
  const finalStructAct = round1(
    safeClamp(finalGeoAct + structuralEval.activityDeltaPts, 60, 130, finalGeoAct)
  );
  const finalStructCred = Math.round(
    safeClamp(finalGeoCred + structuralEval.credibilityDeltaPts, 0, 100, finalGeoCred)
  );
  const finalStructBaseTrn = isFullDollarization
    ? roleAdjustedDraft.monetaryBaseTrn
    : round2(Math.max(1.5, roleAdjustedDraft.monetaryBaseTrn + structuralEval.monetaryBaseDeltaTrn));
  const finalStructDeficitTrn = round2(
    safeClamp(
      roleAdjustedDraft.treasuryDeficitTrn + structuralEval.treasuryDeficitDeltaTrn,
      -8,
      15,
      roleAdjustedDraft.treasuryDeficitTrn
    )
  );

  // Enrich causal breakdown tooltips ("¿Por qué pasó esto?") with active structural mechanics
  const enrichedBreakdown = roleAdjustedDraft.lastTurnBreakdown
    ? {
        ...roleAdjustedDraft.lastTurnBreakdown,
        inflationDeltaPp: round1(finalStructInf - current.monthlyInflation),
        inflationFactors: [
          ...roleAdjustedDraft.lastTurnBreakdown.inflationFactors,
          ...structuralEval.inflationBreakdownNotes.map((n) => ({
            label: n.label,
            value: n.value,
            unit: 'pp' as const,
          })),
        ],
        reservesDeltaUsdM: Math.round(finalStructNetReserves - current.netReservesUsdM),
        reservesFactors: [
          ...roleAdjustedDraft.lastTurnBreakdown.reservesFactors,
          ...structuralEval.reservesBreakdownNotes.map((n) => ({
            label: n.label,
            value: n.value,
            unit: 'USD M' as const,
          })),
        ],
        activityDeltaPts: round1(finalStructAct - current.activityIndex),
        activityFactors: [
          ...(roleAdjustedDraft.lastTurnBreakdown.activityFactors ?? []),
          ...structuralEval.activityBreakdownNotes.map((n) => ({
            label: n.label,
            value: n.value,
            unit: 'pts' as const,
          })),
        ],
      }
    : roleAdjustedDraft.lastTurnBreakdown;

  const finalStructCapitalMarkets = expCapitalMarkets
    ? {
        ...expCapitalMarkets,
        countryRiskBps: Math.round(
          safeClamp(
            expCapitalMarkets.countryRiskBps + structuralEval.countryRiskDeltaBps,
            220,
            4800,
            expCapitalMarkets.countryRiskBps
          )
        ),
      }
    : expCapitalMarkets;

  const syncedMinisterModeState =
    roleAdjustedDraft.ministerModeState?.advanced
      ? {
          ...roleAdjustedDraft.ministerModeState,
          advanced: {
            ...roleAdjustedDraft.ministerModeState.advanced,
            informalityPct: structuralEval.nextState.informalEmploymentSharePct,
          },
        }
      : roleAdjustedDraft.ministerModeState;

  // --- Segunda Ola: 5 Mecánicas Estructurales Jurisdiccionales ---
  const prevWave2 = normalizeStructuralWave2State(
    current.structuralWave2,
    current,
    context.activeRofexContracts ?? []
  );
  const isDroughtShock =
    shock.id.toLowerCase().includes('sequia') ||
    shock.title.toLowerCase().includes('sequía') ||
    shock.title.toLowerCase().includes('sequia') ||
    shock.reservesImpactUsdM <= -850;
  const wave2Eval = evaluateStructuralWave2Turn({
    prev: prevWave2,
    nextMonth: roleAdjustedDraft.month,
    policy,
    ministerPolicy: currentMinisterPolicy,
    monthlyInflation: finalStructInf,
    policyRateTna: roleAdjustedDraft.policyRateTna,
    officialFx: roleAdjustedDraft.officialFx,
    fxGap: finalStructFxGap,
    activityIndex: finalStructAct,
    consumptionIndex: calculateCityThermometer(current, policy, roleAdjustedDraft).massConsumptionIndex,
    netReservesUsdM: finalStructNetReserves,
    treasuryDeficitTrn: finalStructDeficitTrn,
    isDroughtShock,
    survivingRofexContracts: survivingContracts,
    rofexLastSettlementEmissionTrn: rofexLossEmissionTrn,
    rofexNewSoldUsdM: rofexSpec.notionalUsdM,
    importerAccessTerm: roleAdjustedDraft.normativaComA?.importerAccessMode,
    sectoralImportQuotasActive: Boolean(
      roleAdjustedDraft.ministerModeState?.advanced?.tradePolicy?.sectoralImportQuotas
    ),
    boprealLiabilityUsdM: roleAdjustedDraft.boprealLiabilityUsdM ?? 0,
    blanqueoExecutedCount: roleAdjustedDraft.ministerModeState?.advanced?.blanqueoExecutedCount ?? 0,
    currencyCompetitionEnabled: Boolean(
      policy.currencyCompetitionEnabled ?? roleAdjustedDraft.bimonetarism?.currencyCompetitionEnabled
    ),
  });

  const finalWave2NetReserves = Math.round(
    safeClamp(
      finalStructNetReserves + wave2Eval.reservesDeltaUsdM,
      -25000,
      120000,
      finalStructNetReserves
    )
  );
  const finalWave2Inf = round1(
    safeClamp(
      finalStructInf + (isFullDollarization ? Math.min(0.1, wave2Eval.inflationDeltaPp * 0.1) : wave2Eval.inflationDeltaPp),
      0.2,
      isFullDollarization ? 1.0 : 50,
      finalStructInf
    )
  );
  const finalWave2Act = round1(
    safeClamp(finalStructAct + wave2Eval.activityDeltaPts, 60, 130, finalStructAct)
  );
  const finalWave2Cred = Math.round(
    safeClamp(finalStructCred + wave2Eval.credibilityDeltaPts, 0, 100, finalStructCred)
  );
  const finalWave2DeficitTrn = round2(
    safeClamp(
      finalStructDeficitTrn + wave2Eval.treasuryDeficitDeltaTrn,
      -8,
      15,
      finalStructDeficitTrn
    )
  );
  const finalWave2CapitalMarkets = finalStructCapitalMarkets
    ? {
        ...finalStructCapitalMarkets,
        countryRiskBps: Math.round(
          safeClamp(
            finalStructCapitalMarkets.countryRiskBps + wave2Eval.countryRiskDeltaBps,
            220,
            4800,
            finalStructCapitalMarkets.countryRiskBps
          )
        ),
      }
    : finalStructCapitalMarkets;

  const finalWave2Congress = shiftWave2CongressSupport(
    roleAdjustedDraft.congress,
    wave2Eval.congressSupportDeltaPct
  );

  const finalWave2Breakdown = enrichedBreakdown
    ? {
        ...enrichedBreakdown,
        inflationDeltaPp: round1(finalWave2Inf - current.monthlyInflation),
        inflationFactors: [
          ...enrichedBreakdown.inflationFactors,
          ...wave2Eval.inflationBreakdownNotes.map((n) => ({
            label: n.label,
            value: n.value,
            unit: 'pp' as const,
          })),
        ],
        reservesDeltaUsdM: Math.round(finalWave2NetReserves - current.netReservesUsdM),
        reservesFactors: [
          ...enrichedBreakdown.reservesFactors,
          ...wave2Eval.reservesBreakdownNotes.map((n) => ({
            label: n.label,
            value: n.value,
            unit: 'USD M' as const,
          })),
        ],
        activityDeltaPts: round1(finalWave2Act - current.activityIndex),
        activityFactors: [
          ...(enrichedBreakdown.activityFactors ?? []),
          ...wave2Eval.activityBreakdownNotes.map((n) => ({
            label: n.label,
            value: n.value,
            unit: 'pts' as const,
          })),
        ],
      }
    : enrichedBreakdown;

  const finalWave2MinisterState =
    syncedMinisterModeState?.advanced?.sectorStakeholders
      ? {
          ...syncedMinisterModeState,
          advanced: {
            ...syncedMinisterModeState.advanced,
            sectorStakeholders: {
              ...syncedMinisterModeState.advanced.sectorStakeholders,
              uiaPct: Math.round(
                safeClamp(
                  syncedMinisterModeState.advanced.sectorStakeholders.uiaPct + wave2Eval.uiaDeltaPts,
                  0,
                  100,
                  50
                )
              ),
              mesaEnlacePct: Math.round(
                safeClamp(
                  syncedMinisterModeState.advanced.sectorStakeholders.mesaEnlacePct +
                    wave2Eval.mesaEnlaceDeltaPts,
                  0,
                  100,
                  50
                )
              ),
            },
          },
        }
      : syncedMinisterModeState;

  // --- Tercera Ola: 5 Mecánicas Estructurales Jurisdiccionales ---
  const prevWave3 = normalizeStructuralWave3State(current.structuralWave3, current);
  const wave3Eval = evaluateStructuralWave3Turn({
    prev: prevWave3,
    nextMonth: roleAdjustedDraft.month,
    policy,
    ministerPolicy: currentMinisterPolicy,
    monthlyInflation: finalWave2Inf,
    prevMonthlyInflation: current.monthlyInflation,
    policyRateTna: roleAdjustedDraft.policyRateTna,
    reserveRequirementPct: roleAdjustedDraft.reserveRequirementPct,
    officialFx: roleAdjustedDraft.officialFx,
    fxGap: finalStructFxGap,
    itcrm: roleAdjustedDraft.itcrm,
    activityIndex: finalWave2Act,
    realWageIndex: finalWave2MinisterState?.realWageIndex ?? 96,
    countryRiskBps: finalWave2CapitalMarkets?.countryRiskBps ?? 1200,
    crowdingOutPrivateCreditPctGdp: roleAdjustedDraft.crowdingOut?.privateCreditPctGdp,
    commercialDebtStockUsdB: roleAdjustedDraft.commercialDebtStockUsdB ?? 0,
    boprealLiabilityUsdM: roleAdjustedDraft.boprealLiabilityUsdM ?? 0,
    provincialPensionMode: wave2Eval.nextState.provincialPensionTransfersMode,
    congressSupportPct: finalWave2Congress?.governingSupportPct ?? 45,
  });

  const finalWave3NetReserves = Math.round(
    safeClamp(
      finalWave2NetReserves + wave3Eval.reservesDeltaUsdM,
      -25000,
      120000,
      finalWave2NetReserves
    )
  );
  const finalWave3Inf = round1(
    safeClamp(
      finalWave2Inf + (isFullDollarization ? Math.min(0.1, wave3Eval.inflationDeltaPp * 0.1) : wave3Eval.inflationDeltaPp),
      0.2,
      isFullDollarization ? 1.0 : 50,
      finalWave2Inf
    )
  );
  const finalWave3Act = round1(
    safeClamp(finalWave2Act + wave3Eval.activityDeltaPts, 60, 130, finalWave2Act)
  );
  const finalWave3FxGap = round1(
    safeClamp(
      finalStructFxGap + (isFullDollarization ? 0 : wave3Eval.fxGapDeltaPp),
      isFullDollarization ? 0 : 0.5,
      280,
      finalStructFxGap
    )
  );
  const finalWave3Cred = Math.round(
    safeClamp(finalWave2Cred + wave3Eval.credibilityDeltaPts, 0, 100, finalWave2Cred)
  );
  const finalWave3DeficitTrn = round2(
    safeClamp(
      finalWave2DeficitTrn + wave3Eval.treasuryDeficitDeltaTrn,
      -8,
      15,
      finalWave2DeficitTrn
    )
  );
  const finalWave3CapitalMarkets = finalWave2CapitalMarkets
    ? {
        ...finalWave2CapitalMarkets,
        countryRiskBps: Math.round(
          safeClamp(
            finalWave2CapitalMarkets.countryRiskBps + wave3Eval.countryRiskDeltaBps,
            220,
            4800,
            finalWave2CapitalMarkets.countryRiskBps
          )
        ),
      }
    : finalWave2CapitalMarkets;
  const finalWave3Congress = shiftWave2CongressSupport(
    finalWave2Congress,
    wave3Eval.congressSupportDeltaPct
  );
  const finalWave3Cabinet = cabinetEval.nextCabinet
    ? {
        ...cabinetEval.nextCabinet,
        presidentialApprovalPct: Math.round(
          safeClamp(
            cabinetEval.nextCabinet.presidentialApprovalPct + wave3Eval.presidentialApprovalDeltaPts,
            10,
            95,
            cabinetEval.nextCabinet.presidentialApprovalPct
          )
        ),
      }
    : cabinetEval.nextCabinet;
  const finalWave3MinisterState = finalWave2MinisterState
    ? {
        ...finalWave2MinisterState,
        socialUnrestPct: Math.round(
          safeClamp(
            finalWave2MinisterState.socialUnrestPct + wave3Eval.socialUnrestDeltaPts,
            0,
            100,
            finalWave2MinisterState.socialUnrestPct
          )
        ),
      }
    : finalWave2MinisterState;
  const finalWave3CrowdingOut = roleAdjustedDraft.crowdingOut
    ? {
        ...roleAdjustedDraft.crowdingOut,
        privateCreditPctGdp: wave3Eval.nextState.creditoPrivadoPBI,
      }
    : roleAdjustedDraft.crowdingOut;
  const finalWave3BoprealLiabilityUsdM = Math.max(
    0,
    Math.round((roleAdjustedDraft.boprealLiabilityUsdM ?? 0) - wave3Eval.boprealMaturedUsdM)
  );
  const finalWave3Breakdown = finalWave2Breakdown
    ? {
        ...finalWave2Breakdown,
        inflationDeltaPp: round1(finalWave3Inf - current.monthlyInflation),
        inflationFactors: [
          ...finalWave2Breakdown.inflationFactors,
          ...wave3Eval.inflationBreakdownNotes.map((n) => ({
            label: n.label,
            value: n.value,
            unit: 'pp' as const,
          })),
        ],
        reservesDeltaUsdM: Math.round(finalWave3NetReserves - current.netReservesUsdM),
        reservesFactors: [
          ...finalWave2Breakdown.reservesFactors,
          ...wave3Eval.reservesBreakdownNotes.map((n) => ({
            label: n.label,
            value: n.value,
            unit: 'USD M' as const,
          })),
        ],
        activityDeltaPts: round1(finalWave3Act - current.activityIndex),
        activityFactors: [
          ...(finalWave2Breakdown.activityFactors ?? []),
          ...wave3Eval.activityBreakdownNotes.map((n) => ({
            label: n.label,
            value: n.value,
            unit: 'pts' as const,
          })),
        ],
      }
    : finalWave2Breakdown;

  // --- Cuarta Ola: 5 Mecánicas de Realismo Estructural Argentino ---
  const prevWave4 = normalizeStructuralWave4State(current.structuralWave4, current);
  const rigiProjectsNow = finalWave3MinisterState?.advanced?.rigiProjects ?? [];
  const activeRigiCountNow = rigiProjectsNow.filter((p) => p.status === 'active').length;
  const hasRigiVacaMuertaActive = rigiProjectsNow.some(
    (p) => p.id === 'vaca-muerta' && (p.status === 'active' || p.status === 'maturing')
  );
  const preWave4FinFx = roundFx(
    roleAdjustedDraft.officialFx * (1 + finalWave3FxGap / 100),
    roleAdjustedDraft.officialFx
  );
  const wave4Eval = evaluateStructuralWave4Turn({
    prev: prevWave4,
    nextMonth: roleAdjustedDraft.month,
    policy,
    ministerPolicy: currentMinisterPolicy,
    officialFx: roleAdjustedDraft.officialFx,
    financialFx: preWave4FinFx,
    fxGap: finalWave3FxGap,
    itcrm: roleAdjustedDraft.itcrm,
    monthlyInflation: finalWave3Inf,
    politicalTension: roleAdjustedDraft.politicalTension,
    credibility: finalWave3Cred,
    countryRiskBps: finalWave3CapitalMarkets?.countryRiskBps ?? 1200,
    cabinetCrisisActive: Boolean(
      finalWave3Cabinet?.presidentialPressureActive ||
        finalWave3Cabinet?.activeSummit ||
        (finalWave3Cabinet?.lastCabinetNotice &&
          /renuncia|crisis|tensión|choque/i.test(finalWave3Cabinet.lastCabinetNotice))
    ),
    corteSupremaReclamosCount: wave2Eval.nextState.corteSupremaReclamosCount,
    activeRigiProjectsCount: activeRigiCountNow,
    hasRigiVacaMuertaActive,
    isEconomyMinisterRole: current.playerRole === 'economy-minister',
  });

  const finalWave4NetReserves = Math.round(
    safeClamp(
      finalWave3NetReserves + wave4Eval.reservesDeltaUsdM,
      -25000,
      120000,
      finalWave3NetReserves
    )
  );
  const finalWave4Inf = round1(
    safeClamp(
      finalWave3Inf + (isFullDollarization ? Math.min(0.1, wave4Eval.inflationDeltaPp * 0.1) : wave4Eval.inflationDeltaPp),
      0.2,
      isFullDollarization ? 1.0 : 50,
      finalWave3Inf
    )
  );
  const finalWave4Act = round1(
    safeClamp(finalWave3Act + wave4Eval.activityDeltaPts, 60, 130, finalWave3Act)
  );
  const finalWave4FxGap = round1(
    safeClamp(
      finalWave3FxGap + (isFullDollarization ? 0 : wave4Eval.fxGapDeltaPp),
      isFullDollarization ? 0 : 0.5,
      280,
      finalWave3FxGap
    )
  );
  const finalWave4Cred = Math.round(
    safeClamp(finalWave3Cred + wave4Eval.credibilityDeltaPts, 0, 100, finalWave3Cred)
  );
  const finalWave4DeficitTrn = round2(
    safeClamp(
      finalWave3DeficitTrn + wave4Eval.treasuryDeficitDeltaTrn,
      -8,
      15,
      finalWave3DeficitTrn
    )
  );
  const finalWave4CapitalMarkets = finalWave3CapitalMarkets
    ? {
        ...finalWave3CapitalMarkets,
        countryRiskBps: Math.round(
          safeClamp(
            finalWave3CapitalMarkets.countryRiskBps + wave4Eval.countryRiskDeltaBps,
            220,
            4800,
            finalWave3CapitalMarkets.countryRiskBps
          )
        ),
      }
    : finalWave3CapitalMarkets;
  const finalWave4Cabinet = finalWave3Cabinet
    ? {
        ...finalWave3Cabinet,
        presidentialApprovalPct: Math.round(
          safeClamp(
            finalWave3Cabinet.presidentialApprovalPct + wave4Eval.presidentialApprovalDeltaPts,
            10,
            95,
            finalWave3Cabinet.presidentialApprovalPct
          )
        ),
      }
    : finalWave3Cabinet;
  const finalWave4MinisterState = finalWave3MinisterState
    ? {
        ...finalWave3MinisterState,
        socialUnrestPct: Math.round(
          safeClamp(
            finalWave3MinisterState.socialUnrestPct + wave4Eval.socialUnrestDeltaPts,
            0,
            100,
            finalWave3MinisterState.socialUnrestPct
          )
        ),
        advanced: finalWave3MinisterState.advanced
          ? {
              ...finalWave3MinisterState.advanced,
              sectorStakeholders: finalWave3MinisterState.advanced.sectorStakeholders
                ? {
                    ...finalWave3MinisterState.advanced.sectorStakeholders,
                    uiaPct: Math.round(
                      safeClamp(
                        finalWave3MinisterState.advanced.sectorStakeholders.uiaPct +
                          wave4Eval.uiaDeltaPts,
                        5,
                        100,
                        finalWave3MinisterState.advanced.sectorStakeholders.uiaPct
                      )
                    ),
                  }
                : finalWave3MinisterState.advanced.sectorStakeholders,
            }
          : finalWave3MinisterState.advanced,
      }
    : finalWave3MinisterState;
  const finalWave4Breakdown = finalWave3Breakdown
    ? {
        ...finalWave3Breakdown,
        inflationDeltaPp: round1(finalWave4Inf - current.monthlyInflation),
        inflationFactors: [
          ...finalWave3Breakdown.inflationFactors,
          ...wave4Eval.inflationBreakdownNotes.map((n) => ({
            label: n.label,
            value: n.value,
            unit: 'pp' as const,
          })),
        ],
        reservesDeltaUsdM: Math.round(finalWave4NetReserves - current.netReservesUsdM),
        reservesFactors: [
          ...finalWave3Breakdown.reservesFactors,
          ...wave4Eval.reservesBreakdownNotes.map((n) => ({
            label: n.label,
            value: n.value,
            unit: 'USD M' as const,
          })),
        ],
        activityDeltaPts: round1(finalWave4Act - current.activityIndex),
        activityFactors: [
          ...(finalWave3Breakdown.activityFactors ?? []),
          ...wave4Eval.activityBreakdownNotes.map((n) => ({
            label: n.label,
            value: n.value,
            unit: 'pts' as const,
          })),
        ],
      }
    : finalWave3Breakdown;

  const expandedDraft = sanitizeSnapshot({
    ...roleAdjustedDraft,
    netReservesUsdM: finalWave4NetReserves,
    monetaryBaseTrn: finalStructBaseTrn,
    totalMonetaryStockTrn: round2(finalStructBaseTrn + roleAdjustedDraft.remuneratedLiabilitiesTrn),
    treasuryDeficitTrn: finalWave4DeficitTrn,
    fxGap: finalWave4FxGap,
    financialFx: roundFx(roleAdjustedDraft.officialFx * (1 + finalWave4FxGap / 100), roleAdjustedDraft.officialFx),
    monthlyInflation: finalWave4Inf,
    annualInflation: computeAnnualInflation([
      ...updatedTrailingInflations.slice(0, -1),
      finalWave4Inf,
    ]),
    activityIndex: finalWave4Act,
    credibility: finalWave4Cred,
    capitalMarkets: finalWave4CapitalMarkets,
    congress: finalWave3Congress,
    ministerModeState: finalWave4MinisterState,
    crowdingOut: finalWave3CrowdingOut,
    boprealLiabilityUsdM: finalWave3BoprealLiabilityUsdM,
    lastTurnBreakdown: finalWave4Breakdown,
    politicalTension: Math.round(
      safeClamp(
        roleAdjustedDraft.politicalTension +
          Math.max(0, -wave3Eval.workersDeltaPts) +
          Math.max(0, -wave4Eval.workersDeltaPts),
        0,
        100,
        roleAdjustedDraft.politicalTension
      )
    ),
    sectors: {
      ...roleAdjustedDraft.sectors,
      banks: Math.round(
        safeClamp(
          roleAdjustedDraft.sectors.banks +
            streetMicroEval.banksDeltaPts +
            structuralEval.banksDeltaPts +
            wave3Eval.banksDeltaPts,
          0,
          100,
          50
        )
      ),
      exporters: Math.round(
        safeClamp(
          roleAdjustedDraft.sectors.exporters +
            streetMicroEval.exportersDeltaPts +
            structuralEval.exportersDeltaPts +
            wave2Eval.exportersDeltaPts,
          0,
          100,
          50
        )
      ),
    },
    geopolitics: geoEval.nextGeopolitics,
    microStreet: streetMicroEval.nextMicroStreet,
    cabinetDynamics: finalWave4Cabinet,
    structuralMechanics: structuralEval.nextState,
    silobolsasStock: structuralEval.nextState.silobolsasStock,
    inflacionReprimida: structuralEval.nextState.inflacionReprimida,
    structuralWave2: wave2Eval.nextState,
    stockGanadero: wave2Eval.nextState.stockGanadero,
    stockInsumosImportados: wave2Eval.nextState.stockInsumosImportadosPct,
    structuralWave3: wave3Eval.nextState,
    deficitEmpresasPublicas: wave3Eval.nextState.deficitEmpresasPublicas,
    creditoPrivadoPBI: wave3Eval.nextState.creditoPrivadoPBI,
    deudaComercialImportadores: wave3Eval.nextState.deudaComercialImportadores,
    structuralWave4: wave4Eval.nextState,
    balanzaEnergeticaAnual: wave4Eval.nextState.balanzaEnergeticaAnual,
    capacidadEvacuacionDuctos: wave4Eval.nextState.capacidadEvacuacionDuctos,
    dolarCriptoUsdtFx: wave4Eval.nextState.dolarCriptoUsdtFx,
    seguridadJuridica: wave4Eval.nextState.seguridadJuridica,
  });

  const prevNationalAccounts = normalizeNationalAccountsState(current.nationalAccounts, current);
  const totalTurnEmissionTrn = fiscalEmissionTrn + endogenousEmissionTrn + rofexLossEmissionTrn;
  const nextNationalAccounts = evaluateNationalAccountsTurn({
    prev: prevNationalAccounts,
    prevSnapshot: current,
    nextSnapshot: expandedDraft,
    policy,
    ministerPolicy: currentMinisterPolicy,
    isDroughtShock,
    isHarvestSeason: seasonalCycle.tone === 'positive',
    monetaryEmissionTrn: totalTurnEmissionTrn,
  });

  // Macroeconomic feedback loops from National Accounts:
  // 1) UCII > 82% Overheating & Artificial Consumption Boom -> extra monthly CPI pressure
  const naExtraInflationPp = round2(
    nextNationalAccounts.overheatingInflationPp + nextNationalAccounts.artificialConsumptionIpcPp
  );
  const finalNaMonthlyInflation =
    naExtraInflationPp > 0
      ? round1(safeClamp(expandedDraft.monthlyInflation + naExtraInflationPp, 0.2, 45, expandedDraft.monthlyInflation))
      : expandedDraft.monthlyInflation;
  const finalNaAnnualInflation =
    naExtraInflationPp > 0
      ? computeAnnualInflation([
          ...updatedTrailingInflations.slice(0, -1),
          finalNaMonthlyInflation,
        ])
      : expandedDraft.annualInflation;

  // 2) External Constraint (Stop-and-Go 2.5x-3.0x import elasticity) + Artificial Consumption -> MULC reserve drain
  const stopAndGoSurgeUsdM =
    nextNationalAccounts.stopAndGoImportGrowthPct > 1.0
      ? Math.max(0, nextNationalAccounts.stopAndGoMulcDemandUsdM - 55) * 0.4
      : 0;
  const stopAndGoNetReserveDrainUsdM = Math.round(
    stopAndGoSurgeUsdM + nextNationalAccounts.artificialConsumptionImportDrainUsdM * 0.5
  );
  const finalNaNetReservesUsdM =
    stopAndGoNetReserveDrainUsdM > 0
      ? Math.round(expandedDraft.netReservesUsdM - stopAndGoNetReserveDrainUsdM)
      : expandedDraft.netReservesUsdM;
  const baseGrossReserves = expandedDraft.grossReservesUsdM ?? expandedDraft.netReservesUsdM + 9500;
  const finalNaGrossReservesUsdM =
    stopAndGoNetReserveDrainUsdM > 0
      ? Math.max(0, Math.round(baseGrossReserves - stopAndGoNetReserveDrainUsdM))
      : expandedDraft.grossReservesUsdM;

  const finalNaBreakdown = expandedDraft.lastTurnBreakdown
    ? {
        ...expandedDraft.lastTurnBreakdown,
        inflationDeltaPp: round1(finalNaMonthlyInflation - current.monthlyInflation),
        inflationFactors: [
          ...expandedDraft.lastTurnBreakdown.inflationFactors,
          ...(nextNationalAccounts.overheatingInflationPp > 0
            ? [
                {
                  label: `Recalentamiento UCII (${nextNationalAccounts.uciiPct.toFixed(1)}% > 82%)`,
                  value: nextNationalAccounts.overheatingInflationPp,
                  unit: 'pp' as const,
                },
              ]
            : []),
          ...(nextNationalAccounts.artificialConsumptionIpcPp > 0
            ? [
                {
                  label: 'Consumo artificial (emisión / tarifas pisadas)',
                  value: nextNationalAccounts.artificialConsumptionIpcPp,
                  unit: 'pp' as const,
                },
              ]
            : []),
        ],
        reservesDeltaUsdM: Math.round(finalNaNetReservesUsdM - current.netReservesUsdM),
        reservesFactors: [
          ...expandedDraft.lastTurnBreakdown.reservesFactors,
          ...(stopAndGoNetReserveDrainUsdM > 0
            ? [
                {
                  label: `Restricción Externa Stop-and-Go (${nextNationalAccounts.importElasticity.toFixed(2)}x)`,
                  value: -stopAndGoNetReserveDrainUsdM,
                  unit: 'USD M' as const,
                },
              ]
            : []),
        ],
        activityFactors: [
          ...(expandedDraft.lastTurnBreakdown.activityFactors ?? []),
          ...(nextNationalAccounts.ibifExpandingPotential
            ? [
                {
                  label: `IBIF > 20% PBI (expande PBI Potencial +${nextNationalAccounts.potentialGrowthMonthlyPct.toFixed(2)}%)`,
                  value: round1(nextNationalAccounts.potentialGrowthMonthlyPct),
                  unit: 'pts' as const,
                },
              ]
            : []),
          ...(nextNationalAccounts.overheatingActive
            ? [
                {
                  label: `Techo de capacidad UCII (${nextNationalAccounts.uciiPct.toFixed(1)}%)`,
                  value: -0.4,
                  unit: 'pts' as const,
                },
              ]
            : []),
        ],
      }
    : expandedDraft.lastTurnBreakdown;

  const prevTemporalCash = normalizeTemporalCashState(current.temporalCash, current);
  const temporalCashEval = evaluateTemporalCashTurn({
    prev: prevTemporalCash,
    prevSnapshot: current,
    nextMonth: expandedDraft.month,
    nextOfficialFx: expandedDraft.officialFx,
    nextMonthlyInflation: finalNaMonthlyInflation,
    nextActivityIndex: expandedDraft.activityIndex,
    nextEmaeMensual: nextNationalAccounts.emaeMensual,
    nextTreasuryDeficitTrn: expandedDraft.treasuryDeficitTrn,
    nextRolloverRatePct: auctionMetrics.rolloverPct,
    policy,
    ministerPolicy: currentMinisterPolicy,
    isPreview: Boolean(context.isPreview),
  });

  const finalTcMonthlyInflation =
    temporalCashEval.inflationDeltaPp !== 0
      ? round1(
          safeClamp(
            finalNaMonthlyInflation + temporalCashEval.inflationDeltaPp,
            0.2,
            45,
            finalNaMonthlyInflation
          )
        )
      : finalNaMonthlyInflation;
  const finalTcAnnualInflation =
    temporalCashEval.inflationDeltaPp !== 0
      ? computeAnnualInflation([
          ...updatedTrailingInflations.slice(0, -1),
          finalTcMonthlyInflation,
        ])
      : finalNaAnnualInflation;
  const finalTcActivity =
    temporalCashEval.activityDeltaPts !== 0
      ? round1(
          safeClamp(
            expandedDraft.activityIndex + temporalCashEval.activityDeltaPts,
            55,
            135,
            expandedDraft.activityIndex
          )
        )
      : expandedDraft.activityIndex;
  const finalTcNetReservesUsdM =
    temporalCashEval.reservesDeltaUsdM !== 0
      ? Math.round(finalNaNetReservesUsdM + temporalCashEval.reservesDeltaUsdM)
      : finalNaNetReservesUsdM;
  const finalTcGrossReservesUsdM =
    temporalCashEval.reservesDeltaUsdM !== 0
      ? Math.max(
          0,
          Math.round(
            (finalNaGrossReservesUsdM ?? finalNaNetReservesUsdM + 9500) +
              temporalCashEval.reservesDeltaUsdM
          )
        )
      : finalNaGrossReservesUsdM;
  const finalTcCredibility =
    temporalCashEval.credibilityDeltaPts !== 0
      ? Math.round(
          safeClamp(
            expandedDraft.credibility + temporalCashEval.credibilityDeltaPts,
            5,
            100,
            expandedDraft.credibility
          )
        )
      : expandedDraft.credibility;
  const finalTcCapitalMarkets =
    expandedDraft.capitalMarkets && temporalCashEval.countryRiskDeltaBps !== 0
      ? {
          ...expandedDraft.capitalMarkets,
          countryRiskBps: Math.round(
            safeClamp(
              expandedDraft.capitalMarkets.countryRiskBps + temporalCashEval.countryRiskDeltaBps,
              200,
              4800,
              expandedDraft.capitalMarkets.countryRiskBps
            )
          ),
        }
      : expandedDraft.capitalMarkets;
  const finalTcMinisterState =
    expandedDraft.ministerModeState && temporalCashEval.socialUnrestDeltaPts !== 0
      ? {
          ...expandedDraft.ministerModeState,
          socialUnrestPct: Math.round(
            safeClamp(
              expandedDraft.ministerModeState.socialUnrestPct +
                temporalCashEval.socialUnrestDeltaPts,
              0,
              100,
              expandedDraft.ministerModeState.socialUnrestPct
            )
          ),
        }
      : expandedDraft.ministerModeState;
  const finalTcNationalAccounts =
    temporalCashEval.potentialGdpDeltaPts !== 0
      ? {
          ...nextNationalAccounts,
          pbiPotencialIndice: round2(
            safeClamp(
              nextNationalAccounts.pbiPotencialIndice + temporalCashEval.potentialGdpDeltaPts,
              80,
              180,
              nextNationalAccounts.pbiPotencialIndice
            )
          ),
        }
      : nextNationalAccounts;

  const finalTcBreakdown = finalNaBreakdown
    ? {
        ...finalNaBreakdown,
        inflationDeltaPp: round1(finalTcMonthlyInflation - current.monthlyInflation),
        inflationFactors: [
          ...finalNaBreakdown.inflationFactors,
          ...temporalCashEval.inflationBreakdownNotes.map((n) => ({
            label: n.label,
            value: n.value,
            unit: 'pp' as const,
          })),
        ],
        reservesDeltaUsdM: Math.round(finalTcNetReservesUsdM - current.netReservesUsdM),
        reservesFactors: [
          ...finalNaBreakdown.reservesFactors,
          ...temporalCashEval.reservesBreakdownNotes.map((n) => ({
            label: n.label,
            value: n.value,
            unit: 'USD M' as const,
          })),
        ],
        activityFactors: [
          ...(finalNaBreakdown.activityFactors ?? []),
          ...temporalCashEval.activityBreakdownNotes.map((n) => ({
            label: n.label,
            value: n.value,
            unit: 'pts' as const,
          })),
        ],
      }
    : finalNaBreakdown;

  const prevRivalry = normalizeCounterpartRivalryState(current.counterpartRivalry, current);
  const rivalryEval = evaluateCounterpartRivalryTurn({
    prev: prevRivalry,
    prevSnapshot: current,
    nextMonth: expandedDraft.month,
    nextActivityIndex: finalTcActivity,
    nextMonthlyInflation: finalTcMonthlyInflation,
    nextTreasuryDeficitTrn: expandedDraft.treasuryDeficitTrn,
    policy,
    ministerPolicy: currentMinisterPolicy,
    isPreview: Boolean(context.isPreview),
  });

  const finalRivCredibility =
    rivalryEval.credibilityDeltaPts !== 0
      ? Math.round(safeClamp(finalTcCredibility + rivalryEval.credibilityDeltaPts, 5, 100, finalTcCredibility))
      : finalTcCredibility;
  const finalRivCapitalMarkets =
    finalTcCapitalMarkets && rivalryEval.countryRiskDeltaBps !== 0
      ? {
          ...finalTcCapitalMarkets,
          countryRiskBps: Math.round(
            safeClamp(
              finalTcCapitalMarkets.countryRiskBps + rivalryEval.countryRiskDeltaBps,
              200,
              4800,
              finalTcCapitalMarkets.countryRiskBps
            )
          ),
        }
      : finalTcCapitalMarkets;
  const finalRivSectors =
    rivalryEval.economyMinistryRelationDelta !== 0 && !cabinetChangeHeadline
      ? {
          ...expandedDraft.sectors,
          economyMinistry: Math.round(
            safeClamp(
              expandedDraft.sectors.economyMinistry + rivalryEval.economyMinistryRelationDelta,
              0,
              100,
              50
            )
          ),
        }
      : expandedDraft.sectors;

  const postNaDraft = sanitizeSnapshot({
    ...expandedDraft,
    monthlyInflation: finalTcMonthlyInflation,
    annualInflation: finalTcAnnualInflation,
    activityIndex: finalTcActivity,
    netReservesUsdM: finalTcNetReservesUsdM,
    grossReservesUsdM: finalTcGrossReservesUsdM,
    credibility: finalRivCredibility,
    capitalMarkets: finalRivCapitalMarkets,
    sectors: finalRivSectors,
    ministerModeState: finalTcMinisterState,
    lastTurnBreakdown: finalTcBreakdown,
    nationalAccounts: finalTcNationalAccounts,
    pbiNominalUSD: finalTcNationalAccounts.pbiNominalUSD,
    pbiRealIndice: finalTcNationalAccounts.pbiRealIndice,
    emaeMensual: finalTcNationalAccounts.emaeMensual,
    emaeInteranual: finalTcNationalAccounts.emaeInteranual,
    pbiPerCapitaUSD: finalTcNationalAccounts.pbiPerCapitaUSD,
    deudaPbiRatio: finalTcNationalAccounts.deudaPbiRatio,
    deficitFiscalPbi: finalTcNationalAccounts.deficitFiscalPbi,
    temporalCash: temporalCashEval.nextState,
    delayedEffectsQueue: temporalCashEval.nextState.delayedEffectsQueue,
    cajaCUT: temporalCashEval.nextState.cutCashFlow.cajaCUT,
    pendingCashCrisis: temporalCashEval.pendingCashCrisis,
    counterpartRivalry: rivalryEval.nextState,
    pendingCabinetArbitration: rivalryEval.pendingCabinetArbitration,
    worldSeed: current.worldSeed,
    eventDirector: current.eventDirector,
    pendingSystemicEvent: current.pendingSystemicEvent ?? null,
  });

  const nextManagementStyle =
    context.recentHistory && context.recentHistory.length > 0
      ? evaluateManagementStyle([...context.recentHistory, postNaDraft])
      : activeStyle;
  const directorEval = evaluateEventDirectorTurn(postNaDraft, {
    isPreview: Boolean(context.isPreview),
    disableEventDirector: Boolean(context.disableEventDirector),
    eventRandomFn: context.eventRandomFn,
  });
  const nextBaseSnapshot = sanitizeSnapshot({
    ...postNaDraft,
    realSolvency: computeBcraRealSolvency(postNaDraft, survivingContracts),
    managementStyle: nextManagementStyle,
    offTheRecordIntel: generateOffTheRecordIntel(postNaDraft),
    worldSeed: directorEval.nextDirectorState.worldSeed,
    eventDirector: directorEval.nextDirectorState,
    pendingSystemicEvent: directorEval.triggeredEvent,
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
    seasonalCycle,
    legislativeEvent,
    fxBandCeilingDefenseUsdM,
    informativeBandRateHikeTna,
    conditionalBuyTriggered,
    conditionalBuyExecutedUsdM,
    pgnmLiquidationUsdM,
    blendReserveDeltaUsdM,
    circuitBreakerTriggered,
    circuitBreakerEvent,
    productiveCreditReliefPts,
    bondIntegrationRemuneratedReliefTrn,
    stockCepoReservesDrainUsdM,
    stockCepoGapShockPp,
    swapTranchesMonthlyCostUsdM,
    treasuryAccountFlowTrn,
    fiscalPactEvent,
    diplomacyEvent,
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
    const gapCommDelta = round1(finalFxGap - baseCalc.nextBaseSnapshot.fxGap);
    const updatedFxGapFactors = [...(baseBreakdown.fxGapFactors ?? [])];
    if (Math.abs(gapCommDelta) >= 0.1) {
      updatedFxGapFactors.push({
        label: 'Reacción de la City / comunicado',
        value: gapCommDelta,
        unit: 'pp',
      });
    }
    finalBreakdown = {
      ...baseBreakdown,
      inflationDeltaPp: round1(finalMonthlyInflation - baseCalc.prevMonthlyInflation),
      inflationFactors: updatedInfFactors,
      fxGapDeltaPp: round1((baseBreakdown.fxGapDeltaPp ?? 0) + gapCommDelta),
      fxGapFactors: updatedFxGapFactors,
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

  const startMonth = state.mandateStartMonth ?? (activeScenarioId === 'silla-caliente' ? 22 : 1);
  const configuredDuration = state.mandateLengthMonths;
  const endMonth = configuredDuration ? startMonth + configuredDuration - 1 : TOTAL_MANDATE_MONTHS;

  if (state.victoryTargets) {
    const vt = state.victoryTargets;
    inflationMet = state.monthlyInflation < vt.maxMonthlyInflationPct;
    reservesMet = state.netReservesUsdM >= vt.minNetReservesUsdM;
    activityMet = state.activityIndex > vt.minActivityIndex;
    inflationLabel = `Meta Inflación < ${formatNumber(vt.maxMonthlyInflationPct, 1)}%`;
    reservesLabel = `Meta Reservas ≥ ${formatUsdM(vt.minNetReservesUsdM)}`;
    activityLabel = `Meta Actividad > ${formatNumber(vt.minActivityIndex, 0)} pts`;
    if (activeScenarioId === 'short-unify-no-reserves') {
      const cepoCount = countActiveCepoLayers(state.cepoLayers);
      extraMet = cepoCount === 0;
      extraLabel = 'Salida Total del Cepo (0/3)';
      extraValue = cepoCount === 0 ? 'Unificado (0/3)' : `${cepoCount}/3 capas activas`;
    } else if (vt.minCredibility !== undefined) {
      extraMet = state.credibility >= vt.minCredibility;
      extraLabel = `Meta Credibilidad ≥ ${vt.minCredibility}%`;
      extraValue = `${state.credibility}%`;
    }
    victorySubtitle = configuredDuration
      ? `Completaste el desafío táctico de ${configuredDuration} turnos (hasta el Mes ${endMonth}) cumpliendo todas las metas: ${vt.summaryText}`
      : `Completaste el mandato hasta el Mes ${endMonth} cumpliendo los objetivos dinámicos adaptados a tu herencia: ${vt.summaryText}`;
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

  // Etapa 9: Economy Minister role victory targets & ministerial dismissal conditions
  const isMinisterRole = state.playerRole === 'economy-minister';
  if (isMinisterRole) {
    const mState = normalizeMinisterModeState(state.ministerModeState);
    const fiscalMet = state.treasuryDeficitTrn <= 0.1;
    const isRigiChallenge = activeScenarioId === 'short-minister-federal-rigi';
    const hasRigiLaw =
      mState.passedLaws.includes('regimen-incentivos-rigi') ||
      (mState.advanced?.rigiProjects ?? []).some((p) => p.status !== 'available');
    const rolloverOrReservesMet = isRigiChallenge
      ? hasRigiLaw && mState.lastAuctionRolloverPct >= 90
      : mState.lastAuctionRolloverPct >= 95 && state.netReservesUsdM >= -2000;
    const ministerTargetsObj = {
      ...targetsObj,
      reservesMet: fiscalMet,
      reservesLabel: 'Meta Equilibrio Fiscal (≤ $0,1 B)',
      extraMet: rolloverOrReservesMet,
      extraLabel: isRigiChallenge ? 'Ley RIGI / Pacto Federal' : 'Rollover Deuda ≥ 95%',
      extraValue: isRigiChallenge
        ? hasRigiLaw
          ? 'RIGI Activo'
          : 'RIGI Pendiente'
        : `${mState.lastAuctionRolloverPct.toFixed(0)}%`,
    };
    const ministerAllTargetsMet =
      inflationMet && fiscalMet && activityMet && rolloverOrReservesMet;

    let ministerStyle = 'Ministro Equilibrista';
    let ministerDesc =
      'Gestionaste el Palacio de Hacienda balanceando recaudación, licitaciones de deuda y consensos en el Congreso.';
    if (state.treasuryDeficitTrn <= -0.3 && mState.lastAuctionRolloverPct >= 102) {
      ministerStyle = 'Arquitecto del Superávit Fiscal';
      ministerDesc =
        'Consolidaste superávit primario sostenido, blindaste el rollover del Tesoro y recuperaste el acceso al crédito.';
    } else if (mState.passedLaws.length >= 2) {
      ministerStyle = 'Reformista Consensuado';
      ministerDesc =
        'Construiste mayorías federales y parlamentarias para sancionar reformas estructurales clave en el Congreso.';
    } else if (state.treasuryDeficitTrn > 2.0) {
      ministerStyle = 'Hacienda Expansiva';
      ministerDesc =
        'Priorizaste sostener gasto y actividad económica aun a costa de un fuerte desequilibrio fiscal y presión sobre la deuda.';
    }

    if (!inGracePeriod) {
      const countryRiskBps = state.capitalMarkets?.countryRiskBps ?? 1200;
      // 1. Default Soberano / Falla de Rollover
      if (
        mState.rolloverFailureStreak >= 2 ||
        (mState.lastAuctionRolloverPct < 65 &&
          (state.treasuryAccountBalanceTrn ?? 0) <= 0.15 &&
          countryRiskBps >= 2200)
      ) {
        return {
          outcome: 'gameover-sovereign-default',
          title: 'Default Soberano por Falla de Rollover',
          subtitle: `Las licitaciones del Tesoro colapsaron (${mState.lastAuctionRolloverPct.toFixed(0)}% rollover) sin saldo suficiente en la Cuenta Corriente ni acceso al mercado, detonando una cesación de pagos soberana.`,
          historicalStyle: ministerStyle,
          historicalDescription: ministerDesc,
          targets: ministerTargetsObj,
        };
      }

      // 2. Déficit Fiscal Descontrolado
      if (mState.uncontrolledDeficitStreak >= 3 || state.treasuryDeficitTrn >= 5.0) {
        return {
          outcome: 'gameover-fiscal-collapse',
          title: 'Renuncia Forzada por Déficit Fiscal Descontrolado',
          subtitle: `El desequilibrio fiscal escaló a -$${state.treasuryDeficitTrn.toFixed(2)} B/mes sin ancla presupuestaria ni financiamiento genuino, forzando tu salida del Palacio de Hacienda.`,
          historicalStyle: ministerStyle,
          historicalDescription: ministerDesc,
          targets: ministerTargetsObj,
        };
      }

      // 3. Estallido Social / Paro General
      if (
        mState.criticalSocialUnrestStreak >= 2 ||
        (state.activityIndex < 74 && mState.realWageIndex < 70)
      ) {
        return {
          outcome: 'gameover-social-unrest',
          title: 'Crisis de Gabinete por Estallido Social y Paro General',
          subtitle: `La caída severa de la Actividad (${state.activityIndex.toFixed(1)} pts) y del salario real (${mState.realWageIndex.toFixed(1)}) disparó la conflictividad al ${mState.socialUnrestPct}% con paro general y recambio ministerial.`,
          historicalStyle: ministerStyle,
          historicalDescription: ministerDesc,
          targets: ministerTargetsObj,
        };
      }

      // 4. Pérdida de Confianza Presidencial / Bloqueo Legislativo
      if (
        mState.zeroPresidentialTrustStreak >= 2 ||
        (mState.legislativeBlockadeStreak >= 3 && mState.presidentialTrustPct < 25)
      ) {
        return {
          outcome: 'gameover-dismissed',
          title: 'Destitución por Pérdida de Confianza Presidencial y Bloqueo Legislativo',
          subtitle: `Casa Rosada retiró su respaldo (${mState.presidentialTrustPct}% confianza) tras un bloqueo sostenido en el Congreso (${state.congress?.governingSupportPct ?? 0}% apoyo parlamentario).`,
          historicalStyle: ministerStyle,
          historicalDescription: ministerDesc,
          targets: ministerTargetsObj,
        };
      }

      if (state.monthlyInflation > 35) {
        return {
          outcome: 'gameover-hyperinflation',
          title: 'Colapso Ministerial por Espiral Hiperinflacionaria',
          subtitle: `La inflación mensual superó el ${state.monthlyInflation.toFixed(1)}% mensual desbordando el programa fiscal y nominal.`,
          historicalStyle: ministerStyle,
          historicalDescription: ministerDesc,
          targets: ministerTargetsObj,
        };
      }
    }

    if (state.month > endMonth) {
      if (ministerAllTargetsMet) {
        return {
          outcome: 'victory',
          title: configuredDuration
            ? `Desafío Ministerial ${configuredDuration}M Completado`
            : 'Mandato Histórico en Hacienda Completado',
          subtitle:
            'Completaste la gestión como Ministro de Economía consolidando equilibrio fiscal, rollover sostenido, desinflación y actividad económica.',
          historicalStyle: ministerStyle,
          historicalDescription: ministerDesc,
          targets: ministerTargetsObj,
        };
      }
      return {
        outcome: 'term-completed-partial',
        title: 'Mandato en Hacienda Completado (Metas Parciales)',
        subtitle:
          'Llegaste al final del mandato evitando default, estallido social y destitución, pero quedaron metas fiscales o macroeconómicas pendientes.',
        historicalStyle: ministerStyle,
        historicalDescription: ministerDesc,
        targets: ministerTargetsObj,
      };
    }

    return {
      outcome: 'ongoing',
      title: 'Gestión Ministerial en Curso',
      subtitle: 'Palacio de Hacienda en funciones.',
      historicalStyle: ministerStyle,
      historicalDescription: ministerDesc,
      targets: ministerTargetsObj,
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

    // Etapa 7: Pérdida de Respaldo del Directorio (Capital Institucional en 0% durante corrida)
    if (state.institutionalCapital?.boardSupportLost) {
      return {
        outcome: 'gameover-dismissed',
        title: 'Pérdida de Respaldo del Directorio (Capital Institucional en 0%)',
        subtitle:
          'El Temple Presidencial cayó a 0% en medio de una corrida cambiaria o bancaria: el Directorio retiró su respaldo y forzó el relevo en la presidencia del BCRA.',
        historicalStyle,
        historicalDescription,
        targets: targetsObj,
      };
    }

    // Etapa 6: Régimen de Default / Reestructuración Soberana (distinto de la destitución política)
    const countryRiskBps = state.capitalMarkets?.countryRiskBps ?? 1200;
    const sovereignDistressTrigger =
      state.netReservesUsdM < -5000 &&
      countryRiskBps >= 2400 &&
      state.treasuryDeficitTrn >= 2.2 &&
      state.credibility <= 15;
    if (sovereignDistressTrigger) {
      return {
        outcome: 'gameover-sovereign-default',
        title: 'Régimen de Default y Reestructuración Soberana',
        subtitle: `El desplome simultáneo de reservas netas (USD ${state.netReservesUsdM.toLocaleString('es-AR')}M), Riesgo País (${countryRiskBps} pb) y agotamiento de financiamiento del Tesoro forzó una cesación de pagos soberana.`,
        historicalStyle,
        historicalDescription,
        targets: targetsObj,
      };
    }
  }

  if (state.month > endMonth) {
    if (allTargetsMet) {
      const congressSupportPct = state.congress?.governingSupportPct ?? 50;
      const reelectionEligible =
        !state.secondMandateActive &&
        !configuredDuration &&
        state.credibility >= 65 &&
        state.sectors.economyMinistry >= 55 &&
        congressSupportPct >= 45;
      return {
        outcome: 'victory',
        title: state.secondMandateActive
          ? 'Segundo Mandato Histórico Completado (Mes 96)'
          : configuredDuration
            ? `Desafío ${configuredDuration}M Completado`
            : 'Mandato Histórico Completado',
        subtitle: state.secondMandateActive
          ? 'Completaste dos mandatos consecutivos (96 meses) consolidando estabilidad monetaria y prestigio institucional.'
          : victorySubtitle,
        historicalStyle,
        historicalDescription,
        reelectionEligible,
        targets: targetsObj,
      };
    }

    return {
      outcome: 'term-completed-partial',
      title: configuredDuration ? `Desafío ${configuredDuration}M Finalizado` : 'Mandato Finalizado sin Metas Plenas',
      subtitle: configuredDuration
        ? `Completaste los ${configuredDuration} turnos evitando el colapso, aunque quedaron metas pendientes respecto a los objetivos del desafío.`
        : `Completaste el mandato hasta el Mes ${endMonth} evitando el colapso, aunque quedaron metas pendientes respecto a los objetivos específicos del escenario.`,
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
  const targetDuration = final.mandateLengthMonths ?? TOTAL_MANDATE_MONTHS;
  const safeDuration = safeClamp(durationMonths, 1, targetDuration, 1);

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
  const durationPts = (safeDuration / targetDuration) * 60;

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
  const safeTna = resolveEffectivePassiveRateTna(policy, current);
  const depositTna =
    policy.minPlazoFijoRateTna !== undefined
      ? Math.round(safeClamp(policy.minPlazoFijoRateTna, 10, MAX_POLICY_RATE_TNA, safeTna))
      : safeTna;
  const safeEncajes = safeClamp(policy.reserveRequirementPct, 5, 60, current.reserveRequirementPct);
  const depositTem = tnaToTem(depositTna);

  // Blended inflation expectation (current + live projected)
  const expectedInflation = (current.monthlyInflation + projected.monthlyInflation) / 2;
  const realSpread = depositTem - expectedInflation;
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
  {
    id: 'banking-stress',
    label: 'Estrés Bancario',
    shortTag: 'Contagio Bancario',
    description: 'Dispara una crisis de liquidez en un banco mediano para elegir entre Redescuentos, Rescate ADEBA/ABA o Intervención.',
    tone: 'critical',
  },
  {
    id: 'crisis-room',
    label: 'Sala de Crisis 3F',
    shortTag: 'Intraturno 3 Fases',
    description: 'Abre la Sala de Crisis en Tiempo Real (Apertura, Mediodía y Cierre) ante una corrida cambiaria y bancaria simultánea.',
    tone: 'critical',
  },
  {
    id: 'provincial-scrip',
    label: 'Cuasi-monedas Prov.',
    shortTag: 'Patacones / Bocade',
    description: 'Provincias emiten bonos de cancelación propios durante recesión fiscal: definí si aceptarlas en encajes o exigir su desmonetización.',
    tone: 'warning',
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

  if (shockId === 'banking-stress') {
    const stressEvent = createBankingStressEvent(current.month, {
      realRateDiffPct: round2(current.policyRateTem - current.remInflation3m),
      al30dParityUsd: current.capitalMarkets?.al30dParityUsd ?? 48,
      banksHealth: current.sectors.banks,
    });
    const updatedSnapshot = sanitizeSnapshot({
      ...current,
      pendingBankingStress: stressEvent,
      sectors: {
        ...current.sectors,
        banks: Math.max(8, current.sectors.banks - 10),
      },
    });
    const injectedShock: EconomicShock = {
      id: `sandbox-banking-stress-m${current.month}`,
      title: `Laboratorio: ${stressEvent.title}`,
      description: stressEvent.description,
      category: 'Financiero',
      severity: 'critical',
      inflationPressure: 0.4,
      reservesImpactUsdM: -250,
      fxGapPressure: 4.5,
      activityImpact: -0.8,
      treasuryNeedDeltaBn: 0.2,
    };
    const notice = `Shock inyectado: ${stressEvent.title} (${stressEvent.bankName} · bache $${formatNumber(stressEvent.liquidityShortfallTrn, 2)} B).`;
    return {
      updatedSnapshot,
      injectedShock,
      updatedLagQueueTrn: lagQueue,
      notice,
      milestone: createEventMilestone(
        `sandbox-banking-stress-m${current.month}-${Date.now()}`,
        'Laboratorio: Estrés Bancario',
        notice,
        'critical',
        updatedSnapshot
      ),
    };
  }

  if (shockId === 'crisis-room') {
    const crisisEvent = createCrisisRoomEvent(current.month, 'simultaneous-fx-bank-run');
    const updatedSnapshot = sanitizeSnapshot({
      ...current,
      pendingCrisisRoom: crisisEvent,
    });
    const injectedShock: EconomicShock = {
      id: `sandbox-crisis-room-m${current.month}`,
      title: `Laboratorio: ${crisisEvent.title}`,
      description: crisisEvent.subtitle,
      category: 'Financiero',
      severity: 'critical',
      inflationPressure: 0.6,
      reservesImpactUsdM: -300,
      fxGapPressure: 6.0,
      activityImpact: -0.7,
      treasuryNeedDeltaBn: 0.15,
    };
    const notice = `Sala de Crisis activada: ${crisisEvent.title} (3 fases intraturno).`;
    return {
      updatedSnapshot,
      injectedShock,
      updatedLagQueueTrn: lagQueue,
      notice,
      milestone: createEventMilestone(
        `sandbox-crisis-room-m${current.month}-${Date.now()}`,
        'Laboratorio: Sala de Crisis 3 Fases',
        notice,
        'critical',
        updatedSnapshot
      ),
    };
  }

  if (shockId === 'provincial-scrip') {
    const issuingProvinces = ['La Rioja (Chachos)', 'Buenos Aires (Patacón II)'];
    const notice = `Cuasi-monedas provinciales activadas (${issuingProvinces.join(' y ')} · 4,8% Base): definí en El Atril si aceptarlas en encajes o rechazarlas.`;
    const updatedSnapshot = sanitizeSnapshot({
      ...current,
      provincialQuasiCurrency: {
        active: true,
        issuingProvinces,
        stockPctBase: 4.8,
        choice: 'pending',
        triggeredMonth: current.month,
        lastNotice: notice,
      },
    });
    const injectedShock: EconomicShock = {
      id: `sandbox-provincial-scrip-m${current.month}`,
      title: 'Laboratorio: Emisión de Cuasi-monedas Provinciales',
      description:
        'Ante el recorte de transferencias en recesión, dos provincias emiten bonos propios de cancelación de deudas, alterando la velocidad del dinero.',
      category: 'Fiscal',
      severity: 'negative',
      inflationPressure: 0.4,
      reservesImpactUsdM: 0,
      fxGapPressure: 1.8,
      activityImpact: -0.3,
      treasuryNeedDeltaBn: 0.1,
    };
    return {
      updatedSnapshot,
      injectedShock,
      updatedLagQueueTrn: lagQueue,
      notice,
      milestone: createEventMilestone(
        `sandbox-provincial-scrip-m${current.month}-${Date.now()}`,
        'Laboratorio: Cuasi-monedas Provinciales',
        notice,
        'political',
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
  const cfg = scenarioConfigOverride ?? getScenarioConfigById(scenarioId);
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
      disableRandomLegislativeBills: true,
      disableEventDirector: true,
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
    realSolvencyRatioPct?: number;
    roadshowScoreBonusPts?: number;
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
  const roadshowBonusAdj = Math.round(safeClamp(current.roadshowScoreBonusPts ?? 0, -6, 8, 0));
  const solvencyAdj =
    current.realSolvencyRatioPct === undefined
      ? 0
      : current.realSolvencyRatioPct >= 70
        ? 6
        : current.realSolvencyRatioPct >= 45
          ? 3
          : current.realSolvencyRatioPct < 12
            ? -6
            : current.realSolvencyRatioPct < 22
              ? -3
              : 0;
  const compositeScore = Math.round(
    safeClamp(
      reservesScore +
        anchorScore +
        independenceScore +
        fxGapScore +
        pragmaticCompositeAuditPenalty +
        solvencyAdj +
        roadshowBonusAdj,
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

  const totalPeriodMonths = curr.mandateLengthMonths ?? TOTAL_MANDATE_MONTHS;
  const lines: string[] = [
    '# BANCO CENTRAL DE LA REPÚBLICA ARGENTINA (BCRA)',
    '## BOLETÍN TÉCNICO OFICIAL DE GESTIÓN MONETARIA Y BALANCE',
    '',
    `- **Fecha de Emisión:** ${curr.dateLabel} (Mes ${curr.month}${gameMode === 'sandbox' ? ' · Modo Sandbox' : ` · Horizonte ${totalPeriodMonths} meses`})`,
    `- **Escenario Macroeconómico:** ${scenarioName}`,
    `- **Régimen de Ancla Nominal:** ${anchorLabel}`,
    `- **Calificación Crediticia Vigente:** ${rating.grade} (Perspectiva ${rating.outlook} · Costo Repo: ${formatNumber(rating.repoAnnualRatePct, 1)}% USD)`,
    `- **Ministro de Economía:** ${curr.minister?.name ?? 'N/D'} (${curr.minister?.profileLabel ?? 'N/D'} · Sintonía ${curr.sectors.economyMinistry}%)`,
    `- **Resultado Fiscal Primario del Tesoro:** ${curr.treasuryDeficitTrn <= 0 ? `Superávit Primario (+$${formatNumber(Math.abs(curr.treasuryDeficitTrn), 2)} B/mes)` : `Déficit Primario (-$${formatNumber(curr.treasuryDeficitTrn, 2)} B/mes)`}`,
    `- **Congreso Nacional:** ${curr.congress?.summary ?? `Respaldo oficialista ${curr.congress?.governingSupportPct ?? 50}%`}`,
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
    role: 'shared' | 'bcra-president' | 'economy-minister';
  }
> = {
  random: {
    id: 'random',
    label: 'Aleatorio',
    shortLabel: 'Aleatorio',
    description: 'Sortea libremente el foco principal de desequilibrio macroeconómico.',
    role: 'shared',
  },
  'inflation-crisis': {
    id: 'inflation-crisis',
    label: 'Crisis Inflacionaria',
    shortLabel: 'Inflación',
    description: 'Sesga la herencia hacia mayor IPC, inercia REM elevada y atraso de tasas reales.',
    role: 'bcra-president',
  },
  'fx-reserves-crisis': {
    id: 'fx-reserves-crisis',
    label: 'Corrida Cambiaria / Reservas Negativas',
    shortLabel: 'Corrida FX',
    description: 'Presiona hacia el piso de reservas netas, mayor brecha cambiaria e ITCRM atrasado.',
    role: 'bcra-president',
  },
  'debt-liabilities-bomb': {
    id: 'debt-liabilities-bomb',
    label: 'Bomba de Pasivos Remunerados',
    shortLabel: 'Pasivos',
    description: 'Concentra pasivos remunerados cerca del techo del rango con vencimientos exigentes.',
    role: 'bcra-president',
  },
  'cepo-exit': {
    id: 'cepo-exit',
    label: 'Desarme de Cepo',
    shortLabel: 'Desarme Cepo',
    description: 'Herencia con 3 capas cambiarias activas, brecha tensa e importaciones represadas listas para unificar.',
    role: 'bcra-president',
  },
  'fiscal-deficit-subsidies': {
    id: 'fiscal-deficit-subsidies',
    label: 'Déficit Fiscal Crónico y Subsidios',
    shortLabel: 'Déficit y Subsidios',
    description: 'Desequilibrio primario elevado por subsidios energéticos, tarifas atrasadas y alta emisión fiscal.',
    role: 'economy-minister',
  },
  'maturity-wall-default': {
    id: 'maturity-wall-default',
    label: 'Pared de Vencimientos y Riesgo de Default',
    shortLabel: 'Vencimientos',
    description: 'Concentración crítica de vencimientos en pesos y dólares con Riesgo País en zona de estrés.',
    role: 'economy-minister',
  },
  'stagflation-tax-pressure': {
    id: 'stagflation-tax-pressure',
    label: 'Estanflación y Presión Tributaria',
    shortLabel: 'Estanflación',
    description: 'Actividad estancada debajo de 94 pts, alta informalidad impositiva e inercia inflacionaria.',
    role: 'economy-minister',
  },
  'federal-provinces-crisis': {
    id: 'federal-provinces-crisis',
    label: 'Crisis Federal y Provincias',
    shortLabel: 'Crisis Federal',
    description: 'Fuerte tensión con gobernadores por transferencias ATN, obra pública y bloqueo en el Congreso.',
    role: 'economy-minister',
  },
};

export const BCRA_FOCUS_ORDER: ScenarioProblemFocus[] = [
  'random',
  'inflation-crisis',
  'fx-reserves-crisis',
  'debt-liabilities-bomb',
  'cepo-exit',
];

export const MINISTER_FOCUS_ORDER: ScenarioProblemFocus[] = [
  'random',
  'fiscal-deficit-subsidies',
  'maturity-wall-default',
  'stagflation-tax-pressure',
  'federal-provinces-crisis',
];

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
  role?: PlayerRole;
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
  const focusPool: Array<Exclude<ScenarioProblemFocus, 'random'>> =
    options?.role === 'economy-minister'
      ? [
          'fiscal-deficit-subsidies',
          'maturity-wall-default',
          'stagflation-tax-pressure',
          'federal-provinces-crisis',
        ]
      : ['inflation-crisis', 'fx-reserves-crisis', 'debt-liabilities-bomb', 'cepo-exit'];
  const problemFocus: Exclude<ScenarioProblemFocus, 'random'> =
    requestedFocus === 'random'
      ? focusPool[Math.floor(rng() * focusPool.length)]
      : requestedFocus;

  const isInflationHeavy =
    problemFocus === 'inflation-crisis' || problemFocus === 'stagflation-tax-pressure';
  const isFxHeavy = problemFocus === 'fx-reserves-crisis' || problemFocus === 'cepo-exit';
  const isDebtHeavy =
    problemFocus === 'debt-liabilities-bomb' || problemFocus === 'maturity-wall-default';
  const isFiscalHeavy =
    problemFocus === 'fiscal-deficit-subsidies' || problemFocus === 'federal-provinces-crisis';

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
        isInflationHeavy ? 'upper' : 'neutral'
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
        isFxHeavy ? 'lower' : 'neutral'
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
        isFxHeavy ? 'upper' : 'neutral'
      ),
      profile.fxGapRange[0],
      profile.fxGapRange[1]
    )
  );

  const credibility = Math.round(
    safeClamp(
      drawBiased(
        rng,
        profile.credibilityRange[0],
        profile.credibilityRange[1],
        isDebtHeavy ? 'lower' : 'neutral'
      ),
      profile.credibilityRange[0],
      profile.credibilityRange[1]
    )
  );

  const activityIndex = round1(
    safeClamp(
      drawBiased(
        rng,
        profile.activityRange[0],
        profile.activityRange[1],
        problemFocus === 'stagflation-tax-pressure' ? 'lower' : 'neutral'
      ),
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
        isDebtHeavy ? 'upper' : 'neutral'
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
  const activeRepoRateTna = Math.min(500, policyRateTna + 15);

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

  // 6. Random Economy Minister across the 7 real Argentine Economy Ministers
  const pickedRealMinister =
    REAL_MINISTER_LIST[Math.floor(rng() * REAL_MINISTER_LIST.length)] ??
    REAL_MINISTER_CATALOG['luis-caputo'];
  const minister: EconomyMinisterState = {
    id: pickedRealMinister.id,
    name: pickedRealMinister.name,
    profile: pickedRealMinister.profile,
    profileLabel: pickedRealMinister.profileLabel,
    partyAffiliation: pickedRealMinister.partyAffiliation,
    specialty: pickedRealMinister.specialty,
    mandateSummary: pickedRealMinister.mandateSummary,
    lowAlignmentStreak: 0,
    monthsInOffice: 1,
    reshuffleCount: 0,
  };
  const initialCongress = createInitialCongressState(pickedRealMinister.partyAffiliation, startMonth);

  // 7. Coherent Inherited Cepo Layers
  let cepoLayers: CepoLayers;
  if (problemFocus === 'cepo-exit') {
    cepoLayers = {
      importQuotas: true,
      financialDollarIntervention: true,
      retailSavingsRestriction: true,
    };
  } else if (difficultyId === 'estabilizacion-ordenada') {
    const roll = rng();
    cepoLayers =
      roll < 0.35
        ? { importQuotas: false, financialDollarIntervention: false, retailSavingsRestriction: false }
        : { importQuotas: false, financialDollarIntervention: false, retailSavingsRestriction: true };
  } else if (difficultyId === 'equilibrio-fragil') {
    cepoLayers = {
      importQuotas: rng() < (isFxHeavy ? 0.8 : 0.55),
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
      isFxHeavy ? baseItcrm - 6 : baseItcrm,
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
    monthlyInflation + remSpread + (isInflationHeavy ? 0.5 : 0)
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
      (isDebtHeavy ? 0.2 : isFiscalHeavy ? 0.42 : 0)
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
    economyMinistry: Math.round(
      safeClamp(
        baseSector + (problemFocus === 'federal-provinces-crisis' ? -10 : 0) + drawBetween(rng, -8, 10),
        18,
        86
      )
    ),
    banks: Math.round(
      safeClamp(
        baseSector + (isDebtHeavy ? -8 : 0) + drawBetween(rng, -8, 8),
        16,
        85
      )
    ),
    exporters: Math.round(
      safeClamp(
        baseSector + (isFxHeavy ? -10 : 0) + drawBetween(rng, -8, 10),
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
    congress: initialCongress,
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
      : problemFocus === 'fx-reserves-crisis' || problemFocus === 'cepo-exit'
        ? {
            id: `init-${dossierCode}`,
            title:
              problemFocus === 'cepo-exit'
                ? 'Tensión en las 3 capas del Cepo e importaciones represadas'
                : 'Retención exportadora y presión dolarizadora sobre el mercado financiero',
            description:
              problemFocus === 'cepo-exit'
                ? `Con brecha del ${formatNumber(fxGap, 1)}% y las 3 capas cambiarias activas, el mercado aguarda la hoja de ruta de unificación sin corrida.`
                : `Con brecha del ${formatNumber(fxGap, 1)}% y reservas netas en ${formatUsdM(netReservesUsdM)}, los operadores anticipan corrección cambiaria y frenan liquidaciones.`,
            category: 'Externo',
            severity,
            inflationPressure: isSevere ? 0.6 : 0.25,
            reservesImpactUsdM: isSevere ? -520 : -240,
            fxGapPressure: isSevere ? 5.5 : 2.8,
            activityImpact: isSevere ? -0.7 : -0.2,
            treasuryNeedDeltaBn: isSevere ? 0.25 : 0.1,
          }
        : problemFocus === 'fiscal-deficit-subsidies'
          ? {
              id: `init-${dossierCode}`,
              title: 'Desborde del déficit primario y deuda flotante en energía',
              description: `El déficit del Tesoro ($${formatNumber(treasuryDeficitTrn, 2)} B/mes) y tarifas rezagadas presionan las cuentas públicas y exigen reordenar subsidios.`,
              category: 'Fiscal',
              severity,
              inflationPressure: isSevere ? 0.7 : 0.3,
              reservesImpactUsdM: isSevere ? -260 : -110,
              fxGapPressure: isSevere ? 3.5 : 1.8,
              activityImpact: isSevere ? -0.5 : -0.2,
              treasuryNeedDeltaBn: isSevere ? 0.45 : 0.25,
            }
          : problemFocus === 'maturity-wall-default'
            ? {
                id: `init-${dossierCode}`,
                title: 'Pared de vencimientos soberanos y tensión en licitaciones LECAP/CER',
                description: `Los vencimientos concentrados y un Riesgo País exigente tensionan el rollover mensual y elevan las tasas de corte del Tesoro.`,
                category: 'Financiero',
                severity,
                inflationPressure: isSevere ? 0.5 : 0.25,
                reservesImpactUsdM: isSevere ? -390 : -180,
                fxGapPressure: isSevere ? 4.2 : 2.1,
                activityImpact: isSevere ? -0.6 : -0.25,
                treasuryNeedDeltaBn: isSevere ? 0.35 : 0.2,
              }
            : problemFocus === 'stagflation-tax-pressure'
              ? {
                  id: `init-${dossierCode}`,
                  title: 'Estanflación productiva, presión impositiva e informalidad creciente',
                  description: `Con actividad en ${formatNumber(activityIndex, 1)} pts y alta carga tributaria distorsiva, cae la recaudación real y persiste la inercia de precios.`,
                  category: 'Sector Real',
                  severity,
                  inflationPressure: isSevere ? 0.65 : 0.35,
                  reservesImpactUsdM: isSevere ? -240 : -100,
                  fxGapPressure: isSevere ? 2.8 : 1.4,
                  activityImpact: isSevere ? -0.9 : -0.45,
                  treasuryNeedDeltaBn: isSevere ? 0.3 : 0.15,
                }
              : problemFocus === 'federal-provinces-crisis'
                ? {
                    id: `init-${dossierCode}`,
                    title: 'Conflicto federal por transferencias, ATN y bloqueo legislativo',
                    description: `Gobernadores reclaman fondos y reactivación de obra pública mientras peligra el quórum para aprobar reformas clave en el Congreso.`,
                    category: 'Político',
                    severity,
                    inflationPressure: isSevere ? 0.45 : 0.2,
                    reservesImpactUsdM: isSevere ? -210 : -90,
                    fxGapPressure: isSevere ? 3.2 : 1.5,
                    activityImpact: isSevere ? -0.5 : -0.2,
                    treasuryNeedDeltaBn: isSevere ? 0.35 : 0.2,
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
      : problemFocus === 'fx-reserves-crisis' || problemFocus === 'cepo-exit'
        ? `Diagnóstico ${dossierCode}: reservas netas en ${formatUsdM(netReservesUsdM)} y brecha en ${formatNumber(fxGap, 1)}%. Priorizá recomponer divisas antes de desarmar todas las capas del cepo.`
        : problemFocus === 'fiscal-deficit-subsidies'
          ? `Diagnóstico ${dossierCode}: déficit mensual de -$${formatNumber(treasuryDeficitTrn, 2)} B. Segmentá tarifas N1/N2/N3 y auditá gastos en Hacienda para alcanzar el equilibrio sin desbordar el IPC.`
          : problemFocus === 'maturity-wall-default'
            ? `Diagnóstico ${dossierCode}: pared de vencimientos exigente. Combiná LECAPs y BONCER con canjes voluntarios para despejar la curva a 24 meses y bajar el Riesgo País.`
            : problemFocus === 'stagflation-tax-pressure'
              ? `Diagnóstico ${dossierCode}: actividad en ${formatNumber(activityIndex, 1)} pts con presión impositiva alta. Calibrá alivio selectivo en tributos distorsivos y acuerdos de competitividad.`
              : problemFocus === 'federal-provinces-crisis'
                ? `Diagnóstico ${dossierCode}: tensión federal latente. Negociá ATN y Pactos Regionales con gobernadores para destrabar reformas clave en el Congreso.`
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
  roadshowCountryRiskBonusBps?: number;
  multilateralRiskReliefBps?: number;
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
  const diplomacyTerm =
    -(inputs.roadshowCountryRiskBonusBps ?? 0) - (inputs.multilateralRiskReliefBps ?? 0);

  const rawRisk =
    1180 +
    reservesTerm +
    fxGapTerm +
    credibilityTerm +
    inflationTerm +
    debtRatioTerm +
    fedTerm +
    diplomacyTerm;
  return Math.round(safeClamp(rawRisk, 320, 3400, 1200));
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
      'Operadores de la City y referentes del PRO y UCR / Bloque Federal deslizan off the record que el BCRA y el Palacio de Hacienda preparan un salto discreto del dólar oficial esta semana.',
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
      'Trascendido en mesas de dinero y pasillos de La Libertad Avanza y Hacienda: el BCRA evaluaría un recorte sorpresa de tasas para licuar pasivos y reactivar el crédito.',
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
      'Rumores cruzados entre la City y legisladores de Unión por la Patria advierten que el BCRA subiría fuerte los encajes y endurecería restricciones cambiarias.',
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
      'Versiones off the record en el Congreso (UCR / Bloque Federal y Unión por la Patria) aseguran que el BCRA cederá a emitir pesos para asistir al Palacio de Hacienda.',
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

export function hashSeedToUint32(seedStr: string): number {
  const normalized = seedStr.trim().toUpperCase();
  let hash = 2166136261;
  for (let i = 0; i < normalized.length; i += 1) {
    hash ^= normalized.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0) || 1;
}

export function createSeededTurnRng(
  seedStr: string,
  channel: string,
  month: number
): () => number {
  const combined = `${seedStr.trim().toUpperCase()}::${channel}::M${month}`;
  return createSeededRng(hashSeedToUint32(combined));
}

interface CompetitiveShockTemplate {
  title: string;
  category: EconomicShock['category'];
  severity: EconomicShock['severity'];
  description: string;
  inflationPressure: number;
  reservesImpactUsdM: number;
  fxGapPressure: number;
  activityImpact: number;
  treasuryNeedDeltaBn: number;
}

const COMPETITIVE_SHOCK_POOL: CompetitiveShockTemplate[] = [
  {
    title: 'Suba de Tasas de los Bonos del Tesoro (EE.UU.)',
    category: 'Externo',
    severity: 'negative',
    description:
      'El rendimiento del bono a 10 años en EE.UU. repunta con fuerza, fortaleciendo al dólar global y reduciendo apetito por deuda emergente.',
    inflationPressure: 0.3,
    reservesImpactUsdM: -320,
    fxGapPressure: 4.2,
    activityImpact: -0.3,
    treasuryNeedDeltaBn: 0.1,
  },
  {
    title: 'Liquidación Acelerada de Divisas del Agro',
    category: 'Externo',
    severity: 'positive',
    description:
      'Mejora climática y buenos precios FOB impulsan un ingreso extraordinario de dólares comerciales en la plaza local.',
    inflationPressure: -0.2,
    reservesImpactUsdM: 480,
    fxGapPressure: -3.5,
    activityImpact: 0.5,
    treasuryNeedDeltaBn: -0.15,
  },
  {
    title: 'Demanda de Paritarias y Reapertura Gremial',
    category: 'Político',
    severity: 'negative',
    description:
      'Gremios líderes adelantan cláusulas de revisión salarial presionando los costos laborales y las expectativas de inflación núcleo.',
    inflationPressure: 0.6,
    reservesImpactUsdM: -100,
    fxGapPressure: 2.0,
    activityImpact: 0.2,
    treasuryNeedDeltaBn: 0.25,
  },
  {
    title: 'Tensión Fiscal por Subsidios Energéticos',
    category: 'Fiscal',
    severity: 'negative',
    description:
      'El aumento estacional del costo de importación de GNL amplía las necesidades de caja del Tesoro Nacional.',
    inflationPressure: 0.3,
    reservesImpactUsdM: -260,
    fxGapPressure: 2.8,
    activityImpact: -0.2,
    treasuryNeedDeltaBn: 0.45,
  },
  {
    title: 'Repunte de la Demanda de Dinero Transaccional',
    category: 'Financiero',
    severity: 'positive',
    description:
      'Mayor volumen de operaciones reales y calma cambiaria fortalecen los saldos reales demandados en pesos.',
    inflationPressure: -0.3,
    reservesImpactUsdM: 220,
    fxGapPressure: -2.4,
    activityImpact: 0.4,
    treasuryNeedDeltaBn: -0.1,
  },
  {
    title: 'Turbulencia en Monedas Regionales',
    category: 'Externo',
    severity: 'negative',
    description:
      'Debilidad cambiaria en socios comerciales de la región encarece las importaciones relativas y presiona el dólar financiero.',
    inflationPressure: 0.25,
    reservesImpactUsdM: -240,
    fxGapPressure: 3.4,
    activityImpact: -0.35,
  treasuryNeedDeltaBn: 0.1,
  },
  {
    title: 'Acuerdo Legislativo para Consolidación Fiscal',
    category: 'Fiscal',
    severity: 'positive',
    description:
      'Avance parlamentario en metas de equilibrio primario descomprime expectativas de emisión futura.',
    inflationPressure: -0.25,
    reservesImpactUsdM: 260,
    fxGapPressure: -3.0,
    activityImpact: 0.25,
    treasuryNeedDeltaBn: -0.3,
  },
  {
    title: 'Cuello de Botella Logístico e Insumos Industriales',
    category: 'Sector Real',
    severity: 'negative',
    description:
      'Demoras portuarias y costos de fletes internacionales presionan los márgenes mayoristas del sector manufacturero.',
    inflationPressure: 0.45,
    reservesImpactUsdM: -180,
    fxGapPressure: 1.8,
    activityImpact: -0.45,
    treasuryNeedDeltaBn: 0.12,
  },
  {
    title: 'Ingreso de Capitales hacia Deuda Corporativa Local',
    category: 'Financiero',
    severity: 'positive',
    description:
      'Empresas energéticas y mineras colocan obligaciones negociables en dólares e ingresan divisas al mercado oficial.',
    inflationPressure: -0.15,
    reservesImpactUsdM: 420,
    fxGapPressure: -2.8,
    activityImpact: 0.45,
    treasuryNeedDeltaBn: -0.08,
  },
  {
    title: 'Dolarización Preventiva de Carteras Institucionales',
    category: 'Financiero',
    severity: 'critical',
    description:
      'Fondos locales cubren posiciones ante incertidumbre macroeconómica, recalentando los dólares bursátiles.',
    inflationPressure: 0.4,
    reservesImpactUsdM: -360,
    fxGapPressure: 5.0,
    activityImpact: -0.35,
    treasuryNeedDeltaBn: 0.2,
  },
];

export function generateDeterministicCompetitiveShock(
  seedStr: string,
  month: number,
  scenarioId?: ScenarioId
): EconomicShock {
  const rng = createSeededTurnRng(seedStr, `shock-${scenarioId ?? 'std'}`, month);
  const idx = Math.floor(rng() * COMPETITIVE_SHOCK_POOL.length);
  const template = COMPETITIVE_SHOCK_POOL[Math.min(COMPETITIVE_SHOCK_POOL.length - 1, idx)];
  const jitter = 0.85 + rng() * 0.3;

  return {
    id: `seed-${hashSeedToUint32(seedStr)}-m${month}`,
    title: template.title,
    category: template.category,
    severity: template.severity,
    description: template.description,
    inflationPressure: round1(template.inflationPressure * jitter),
    reservesImpactUsdM: Math.round(template.reservesImpactUsdM * jitter),
    fxGapPressure: round1(template.fxGapPressure * jitter),
    activityImpact: round1(template.activityImpact * jitter),
    treasuryNeedDeltaBn: round2(template.treasuryNeedDeltaBn * jitter),
  };
}

/**
 * Subasta intrames de Notas Dólar-Linked (LELINK):
 * Absorbe liquidez de Base Monetaria sin gastar reservas físicas y comprime brecha/REM
 * fuera de la ventana de canje trimestral.
 */
export function executeLelinkAuction(
  rawCurrent: MacroSnapshot,
  amountTrn: number
): {
  updatedSnapshot: MacroSnapshot;
  absorbedTrn: number;
  executed: boolean;
  notice: string;
} {
  const current = sanitizeSnapshot(rawCurrent);
  const maxAbsorbable = Math.max(0, round2(current.monetaryBaseTrn - 2.0));
  const safeRequested = round2(safeClamp(amountTrn, 0.2, 4.0, 1.0));
  const absorbedTrn = round2(Math.min(safeRequested, maxAbsorbable));

  if (absorbedTrn < 0.15) {
    const notice = 'Base Monetaria en piso mínimo ($2,00 B): no hay liquidez excedente para subastar LELINK.';
    return {
      updatedSnapshot: sanitizeSnapshot({ ...current, lastLelinkNotice: notice }),
      absorbedTrn: 0,
      executed: false,
      notice,
    };
  }

  const wall = current.maturityWall ?? createInitialMaturityWall(current.remuneratedLiabilitiesTrn);
  const nextIndexedStock = round2(wall.indexedLongTermDebtTrn + absorbedTrn);
  const gapReliefPp = round1(safeClamp(absorbedTrn * 2.2, 0.5, 6.5, 1.2));
  const remReliefPp = round1(safeClamp(absorbedTrn * 0.25, 0.1, 0.9, 0.2));
  const nextFxGap = round1(safeClamp(current.fxGap - gapReliefPp, 0.5, 280, current.fxGap));
  const nextFinancialFx = roundFx(current.officialFx * (1 + nextFxGap / 100));
  const nextBase = round2(Math.max(2.0, current.monetaryBaseTrn - absorbedTrn));
  const credDelta = nextIndexedStock > 20 ? -1 : 0;

  const notice = `Subasta LELINK ejecutada: -$${formatNumber(absorbedTrn, 2)} B de Base Monetaria hacia deuda Dólar-Linked ($${formatNumber(nextIndexedStock, 2)} B totales), brecha -${formatNumber(gapReliefPp, 1)} pp sin gastar reservas.`;

  const updatedSnapshot = sanitizeSnapshot({
    ...current,
    monetaryBaseTrn: nextBase,
    totalMonetaryStockTrn: round2(nextBase + current.remuneratedLiabilitiesTrn),
    fxGap: nextFxGap,
    financialFx: nextFinancialFx,
    remInflation3m: round1(safeClamp(current.remInflation3m - remReliefPp, 0.3, 55, current.remInflation3m)),
    credibility: Math.round(safeClamp(current.credibility + credDelta, 0, 100, current.credibility)),
    sectors: {
      ...current.sectors,
      banks: Math.round(safeClamp(current.sectors.banks + 1, 0, 100, current.sectors.banks)),
    },
    maturityWall: {
      ...wall,
      indexedLongTermDebtTrn: nextIndexedStock,
      indexedType: 'dollar-linked',
    },
    lastLelinkNotice: notice,
  });

  return {
    updatedSnapshot,
    absorbedTrn,
    executed: true,
    notice,
  };
}

/**
 * Operaciones de Mercado Abierto (OMA) intrames:
 * Compra o venta de bonos en pesos en el mercado secundario para regular liquidez y riesgo país.
 */
export function executeOpenMarketOperation(
  rawCurrent: MacroSnapshot,
  direction: 'buy-bonds' | 'sell-bonds',
  amountTrn: number
): {
  updatedSnapshot: MacroSnapshot;
  executedTrn: number;
  executed: boolean;
  notice: string;
} {
  const current = sanitizeSnapshot(rawCurrent);
  const safeRequested = round2(safeClamp(amountTrn, 0.2, 3.0, 0.6));
  const capMarkets = current.capitalMarkets;

  if (direction === 'buy-bonds') {
    const executedTrn = safeRequested;
    const nextBase = round2(current.monetaryBaseTrn + executedTrn);
    const riskDropBps = Math.round(safeClamp(executedTrn * 38, 8, 120, 20));
    const parityGainUsd = round2(safeClamp(executedTrn * 1.4, 0.2, 5.0, 0.8));
    const gapBumpPp = round1(safeClamp(executedTrn * 0.9, 0.2, 3.2, 0.5));
    const remBumpPp = round1(safeClamp(executedTrn * 0.18, 0.05, 0.7, 0.1));
    const credDelta = executedTrn >= 1.0 ? -1 : 0;

    const nextFxGap = round1(safeClamp(current.fxGap + gapBumpPp, 0.5, 280, current.fxGap));
    const notice = `OMA · Compra de Bonos: +$${formatNumber(executedTrn, 2)} B de liquidez intrames, Riesgo País -${riskDropBps} bps (${capMarkets ? `${Math.max(180, capMarkets.countryRiskBps - riskDropBps)} pts` : 'comprimido'}).`;

    const updatedSnapshot = sanitizeSnapshot({
      ...current,
      monetaryBaseTrn: nextBase,
      totalMonetaryStockTrn: round2(nextBase + current.remuneratedLiabilitiesTrn),
      fxGap: nextFxGap,
      financialFx: roundFx(current.officialFx * (1 + nextFxGap / 100)),
      remInflation3m: round1(safeClamp(current.remInflation3m + remBumpPp, 0.3, 55, current.remInflation3m)),
      credibility: Math.round(safeClamp(current.credibility + credDelta, 0, 100, current.credibility)),
      sectors: {
        ...current.sectors,
        economyMinistry: Math.round(safeClamp(current.sectors.economyMinistry + 3, 0, 100, current.sectors.economyMinistry)),
        banks: Math.round(safeClamp(current.sectors.banks + 2, 0, 100, current.sectors.banks)),
      },
      capitalMarkets: capMarkets
        ? {
            ...capMarkets,
            countryRiskBps: Math.round(safeClamp(capMarkets.countryRiskBps - riskDropBps, 180, 4500, capMarkets.countryRiskBps)),
            countryRiskDeltaBps: Math.round(capMarkets.countryRiskDeltaBps - riskDropBps),
            al30dParityUsd: round2(safeClamp(capMarkets.al30dParityUsd + parityGainUsd, 14, 105, capMarkets.al30dParityUsd)),
          }
        : undefined,
      lastOmaNotice: notice,
    });

    return {
      updatedSnapshot,
      executedTrn,
      executed: true,
      notice,
    };
  }

  const maxAbsorbable = Math.max(0, round2(current.monetaryBaseTrn - 2.0));
  const executedTrn = round2(Math.min(safeRequested, maxAbsorbable));
  if (executedTrn < 0.15) {
    const notice = 'Base Monetaria en piso mínimo ($2,00 B): no hay margen para vender bonos en OMA.';
    return {
      updatedSnapshot: sanitizeSnapshot({ ...current, lastOmaNotice: notice }),
      executedTrn: 0,
      executed: false,
      notice,
    };
  }

  const nextBase = round2(Math.max(2.0, current.monetaryBaseTrn - executedTrn));
  const gapReliefPp = round1(safeClamp(executedTrn * 1.8, 0.3, 5.2, 0.9));
  const remReliefPp = round1(safeClamp(executedTrn * 0.25, 0.05, 0.8, 0.15));
  const riskBumpBps = Math.round(safeClamp(executedTrn * 18, 4, 65, 10));
  const parityDropUsd = round2(safeClamp(executedTrn * 0.65, 0.1, 2.4, 0.4));
  const nextFxGap = round1(safeClamp(current.fxGap - gapReliefPp, 0.5, 280, current.fxGap));

  const notice = `OMA · Venta de Bonos: absorbidos -$${formatNumber(executedTrn, 2)} B intrames, brecha -${formatNumber(gapReliefPp, 1)} pp (+${riskBumpBps} bps riesgo país).`;

  const updatedSnapshot = sanitizeSnapshot({
    ...current,
    monetaryBaseTrn: nextBase,
    totalMonetaryStockTrn: round2(nextBase + current.remuneratedLiabilitiesTrn),
    fxGap: nextFxGap,
    financialFx: roundFx(current.officialFx * (1 + nextFxGap / 100)),
    remInflation3m: round1(safeClamp(current.remInflation3m - remReliefPp, 0.3, 55, current.remInflation3m)),
    credibility: Math.round(safeClamp(current.credibility + 1, 0, 100, current.credibility)),
    sectors: {
      ...current.sectors,
      economyMinistry: Math.round(safeClamp(current.sectors.economyMinistry - 2, 0, 100, current.sectors.economyMinistry)),
      banks: Math.round(safeClamp(current.sectors.banks - 1, 0, 100, current.sectors.banks)),
    },
    capitalMarkets: capMarkets
      ? {
          ...capMarkets,
          countryRiskBps: Math.round(safeClamp(capMarkets.countryRiskBps + riskBumpBps, 180, 4500, capMarkets.countryRiskBps)),
          al30dParityUsd: round2(safeClamp(capMarkets.al30dParityUsd - parityDropUsd, 14, 105, capMarkets.al30dParityUsd)),
        }
      : undefined,
    lastOmaNotice: notice,
  });

  return {
    updatedSnapshot,
    executedTrn,
    executed: true,
    notice,
  };
}

/**
 * Emisión intrames de Bono BOPREAL para absorber pesos líquidos y sanear
 * el stock de deuda comercial atrasada sin drenar reservas internacionales hoy.
 */
export function executeBoprealAuction(
  rawCurrent: MacroSnapshot,
  notionalUsdM: number,
  tenorMonths: 24 | 36 = 24
): {
  updatedSnapshot: MacroSnapshot;
  settledUsdM: number;
  absorbedPesosTrn: number;
  executed: boolean;
  notice: string;
} {
  const current = sanitizeSnapshot(rawCurrent);
  const currentDebtB = current.commercialDebtStockUsdB ?? 0;
  if (currentDebtB < 0.5) {
    const notice = 'El stock de deuda comercial atrasada ya está saneado (< USD 0,5B): no requiere BOPREAL.';
    return {
      updatedSnapshot: sanitizeSnapshot({ ...current, lastBoprealNotice: notice }),
      settledUsdM: 0,
      absorbedPesosTrn: 0,
      executed: false,
      notice,
    };
  }

  const maxAbsorbablePesosTrn = Math.max(0, round2(current.monetaryBaseTrn - 2.0));
  if (maxAbsorbablePesosTrn < 0.2) {
    const notice = 'Base Monetaria en piso mínimo ($2,00 B): sin liquidez suficiente para suscribir BOPREAL.';
    return {
      updatedSnapshot: sanitizeSnapshot({ ...current, lastBoprealNotice: notice }),
      settledUsdM: 0,
      absorbedPesosTrn: 0,
      executed: false,
      notice,
    };
  }

  const safeTenor: 24 | 36 = tenorMonths === 36 ? 36 : 24;
  const requestedUsdM = Math.round(safeClamp(notionalUsdM, 500, 4000, 1500));
  const settledUsdM = Math.min(requestedUsdM, Math.round(currentDebtB * 1000));
  const rawPesoEquivalentTrn = round2((settledUsdM * 0.52 * current.officialFx) / 1_000_000);
  const absorbedPesosTrn = round2(Math.min(maxAbsorbablePesosTrn, Math.max(0.25, rawPesoEquivalentTrn)));
  const nextBase = round2(Math.max(2.0, current.monetaryBaseTrn - absorbedPesosTrn));
  const nextDebtStockUsdB = round1(Math.max(0, currentDebtB - settledUsdM / 1000));
  const nextBoprealLiabilityUsdM = Math.round((current.boprealLiabilityUsdM ?? 0) + settledUsdM);
  const gapReliefPp = round1(safeClamp((settledUsdM / 1000) * 1.4, 1.0, 5.0, 2.0));
  const nextFxGap = round1(safeClamp(current.fxGap - gapReliefPp, 0.5, 280, current.fxGap));

  const prevW3 = normalizeStructuralWave3State(current.structuralWave3, current);
  const newTranche = {
    id: `bopreal-m${current.month}-${prevW3.boprealMaturitiesSchedule.length + 1}`,
    issuedMonth: current.month,
    maturityMonth: current.month + safeTenor,
    tenorMonths: safeTenor,
    amountUsdM: settledUsdM,
  };
  const nextSchedule = [...prevW3.boprealMaturitiesSchedule, newTranche];
  const nextTradeCreditLinesPct = Math.round(safeClamp(100 - nextDebtStockUsdB * 3.6, 20, 100, 75));
  const nextInputSurchargePct = round1(
    nextDebtStockUsdB > 6 ? safeClamp((nextDebtStockUsdB - 6) * 0.78, 0, 16, 0) : 0
  );

  const notice = `BOPREAL ${safeTenor}M adjudicado (+${formatUsdM(settledUsdM)} · vto M${newTranche.maturityMonth}): absorbió -$${formatNumber(absorbedPesosTrn, 2)} B de Base, redujo deuda comercial a USD ${formatNumber(nextDebtStockUsdB, 1)}B (líneas ${nextTradeCreditLinesPct}%) y comprimió brecha -${formatNumber(gapReliefPp, 1)} pp.`;

  const updatedSnapshot = sanitizeSnapshot({
    ...current,
    monetaryBaseTrn: nextBase,
    totalMonetaryStockTrn: round2(nextBase + current.remuneratedLiabilitiesTrn),
    commercialDebtStockUsdB: nextDebtStockUsdB,
    deudaComercialImportadores: nextDebtStockUsdB,
    boprealLiabilityUsdM: nextBoprealLiabilityUsdM,
    fxGap: nextFxGap,
    financialFx: roundFx(current.officialFx * (1 + nextFxGap / 100)),
    remInflation3m: round1(safeClamp(current.remInflation3m - 0.2, 0.3, 55, current.remInflation3m)),
    credibility: Math.round(safeClamp(current.credibility + 1, 0, 100, current.credibility)),
    sectors: {
      ...current.sectors,
      exporters: Math.round(safeClamp(current.sectors.exporters + 2, 0, 100, current.sectors.exporters)),
    },
    structuralWave3: {
      ...prevW3,
      deudaComercialImportadores: nextDebtStockUsdB,
      tradeCreditLinesPct: nextTradeCreditLinesPct,
      importedInputCostSurchargePct: nextInputSurchargePct,
      boprealMaturitiesSchedule: nextSchedule,
      boprealCommittedUsdM: nextBoprealLiabilityUsdM,
      commercialDebtAlert: nextDebtStockUsdB >= 12,
    },
    lastBoprealNotice: notice,
  });

  return {
    updatedSnapshot,
    settledUsdM,
    absorbedPesosTrn,
    executed: true,
    notice,
  };
}

/**
 * Activación o cancelación discrecional de tramos de Swap / Líneas Repo internacionales.
 * Impacta directamente en Reservas Brutas, costo mensual en dólares y Solvencia Patrimonial Real.
 */
export function toggleSwapTranche(
  rawCurrent: MacroSnapshot,
  trancheId: SwapTrancheId,
  action: 'activate' | 'repay'
): {
  updatedSnapshot: MacroSnapshot;
  executed: boolean;
  notice: string;
} {
  const current = sanitizeSnapshot(rawCurrent);
  const spec = SWAP_TRANCHE_CATALOG.find((s) => s.id === trancheId);
  if (!spec) {
    return {
      updatedSnapshot: current,
      executed: false,
      notice: 'Tramo de liquidez internacional no encontrado.',
    };
  }

  const activeList = current.activeSwapTranches ?? [];
  const isActive = activeList.includes(trancheId);
  const currentSwapsUsdM = current.activeSwapsUsdM ?? 1500;

  if (action === 'activate') {
    if (isActive) {
      const notice = `${spec.name} ya se encuentra activado en el balance.`;
      return {
        updatedSnapshot: sanitizeSnapshot({ ...current, lastSwapTrancheNotice: notice }),
        executed: false,
        notice,
      };
    }
    if (current.credibility < spec.credibilityMin) {
      const notice = `${spec.name} rechazado: requiere al menos ${spec.credibilityMin}% de Credibilidad (actual ${current.credibility}%).`;
      return {
        updatedSnapshot: sanitizeSnapshot({ ...current, lastSwapTrancheNotice: notice }),
        executed: false,
        notice,
      };
    }
    const nextSwapsUsdM = Math.round(currentSwapsUsdM + spec.notionalUsdM);
    const nextList: SwapTrancheId[] = [...activeList, trancheId];
    const notice = `${spec.name} activado: +${formatUsdM(spec.notionalUsdM)} en Reservas Brutas (costo USD ${spec.monthlyInterestUsdM}M/mes).`;
    const updatedSnapshot = sanitizeSnapshot({
      ...current,
      activeSwapTranches: nextList,
      activeSwapsUsdM: nextSwapsUsdM,
      sectors: {
        ...current.sectors,
        banks: Math.round(safeClamp(current.sectors.banks + 1, 0, 100, current.sectors.banks)),
      },
      lastSwapTrancheNotice: notice,
    });
    return {
      updatedSnapshot,
      executed: true,
      notice,
    };
  }

  if (!isActive) {
    const notice = `${spec.name} no está activado actualmente.`;
    return {
      updatedSnapshot: sanitizeSnapshot({ ...current, lastSwapTrancheNotice: notice }),
      executed: false,
      notice,
    };
  }

  const nextSwapsUsdM = Math.max(0, Math.round(currentSwapsUsdM - spec.notionalUsdM));
  const nextList = activeList.filter((id) => id !== trancheId);
  const notice = `${spec.name} cancelado: -${formatUsdM(spec.notionalUsdM)} en pasivos externos (+1 Credibilidad por desendeudamiento).`;
  const updatedSnapshot = sanitizeSnapshot({
    ...current,
    activeSwapTranches: nextList,
    activeSwapsUsdM: nextSwapsUsdM,
    credibility: Math.round(safeClamp(current.credibility + 1, 0, 100, current.credibility)),
    lastSwapTrancheNotice: notice,
  });

  return {
    updatedSnapshot,
    executed: true,
    notice,
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Phase 2: Argentine Seasonal Cycle, Market Memory, Legislative Agenda & Dynamic Trait Tree
// ─────────────────────────────────────────────────────────────────────────────

const CALENDAR_MONTH_NAMES_ES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];

/**
 * Returns real Argentine balance-of-payments seasonality for the given mandate month index:
 * - Abril–Junio: Cosecha Gruesa (+USD 480M agro liquidation, -1.4 pp FX gap, +2 Exporters)
 * - Julio–Septiembre: Invierno Energético (-USD 420M gas imports, +1.5 pp FX gap, -1 Exporters)
 * - Octubre–Marzo: Temporada Neutra
 */
export function getArgentineSeasonalCycle(monthIndex: number): SeasonalCycleStatus {
  const safeMonth = Math.round(safeFinite(monthIndex, 1));
  const calIdx = (((safeMonth - 1) % 12) + 12) % 12; // 0 = Enero .. 11 = Diciembre
  const calendarMonthName = CALENDAR_MONTH_NAMES_ES[calIdx] ?? 'Enero';

  if (calIdx >= 3 && calIdx <= 5) {
    return {
      id: 'cosecha-gruesa',
      label: 'Cosecha Gruesa (Abr–Jun)',
      calendarMonthName,
      reservesImpactUsdM: 480,
      fxGapImpactPp: -1.4,
      exportersDeltaPts: 2,
      tone: 'positive',
      summary: `${calendarMonthName}: pico estacional de liquidación agroexportadora (+USD 480M/mes y compresión de brecha).`,
    };
  }

  if (calIdx >= 6 && calIdx <= 8) {
    return {
      id: 'invierno-energetico',
      label: 'Invierno Energético (Jul–Sep)',
      calendarMonthName,
      reservesImpactUsdM: -420,
      fxGapImpactPp: 1.5,
      exportersDeltaPts: -1,
      tone: 'negative',
      summary: `${calendarMonthName}: mayor demanda de divisas por importación energética (-USD 420M/mes) y menor oferta del agro.`,
    };
  }

  return {
    id: 'neutral',
    label: 'Temporada Neutra',
    calendarMonthName,
    reservesImpactUsdM: 0,
    fxGapImpactPp: 0,
    exportersDeltaPts: 0,
    tone: 'neutral',
    summary: `${calendarMonthName}: flujo comercial estacional equilibrado sin picos de cosecha ni invierno energético.`,
  };
}

export function buildMarketMemorySnapshot(
  consistencyStreak: number,
  distrustScore: number,
  lastAnchorRegime?: NominalAnchorRegime
): MarketMemoryState {
  const safeStreak = Math.max(0, Math.round(safeFinite(consistencyStreak, 0)));
  const safeDistrust = round2(safeClamp(distrustScore, 0, 5, 0));
  const anchoringDiscountFactor =
    safeStreak >= 4 ? round2(Math.min(0.3, 0.08 + (safeStreak - 4) * 0.045)) : 0;
  const distrustPremiumTna = safeDistrust >= 1 ? round1(Math.min(18, safeDistrust * 3.0)) : 0;
  const distrustGapPressurePp = safeDistrust >= 1 ? round1(Math.min(7.5, safeDistrust * 1.1)) : 0;

  let statusLabel: MarketMemoryState['statusLabel'] = 'Neutral';
  let summary = 'Sin historial suficiente aún: sostené tasa real positiva y cumplí el ancla 4 turnos seguidos para anclar expectativas.';

  if (anchoringDiscountFactor > 0) {
    statusLabel = 'Expectativas Ancladas';
    summary = `${safeStreak} turnos consistentes: -${Math.round(anchoringDiscountFactor * 100)}% de inercia inflacionaria y menor traslado cambiario.`;
  } else if (safeDistrust >= 1) {
    statusLabel = 'Prima de Desconfianza';
    summary = `Inconsistencias acumuladas elevan +${formatNumber(distrustPremiumTna, 1)}% TNA en licitaciones y +${formatNumber(distrustGapPressurePp, 1)} pp en brecha.`;
  } else if (safeStreak >= 1) {
    statusLabel = 'En Construcción';
    summary = `Racha de consistencia: ${safeStreak}/4 turnos para activar el anclaje estructural de expectativas.`;
  }

  return {
    consistencyStreak: safeStreak,
    anchoringDiscountFactor,
    distrustScore: safeDistrust,
    distrustPremiumTna,
    distrustGapPressurePp,
    lastAnchorRegime,
    statusLabel,
    summary,
  };
}

export function createInitialMarketMemory(lastAnchorRegime?: NominalAnchorRegime): MarketMemoryState {
  return buildMarketMemorySnapshot(0, 0, lastAnchorRegime);
}

export function normalizeMarketMemoryState(
  raw: Partial<MarketMemoryState>,
  fallbackRegime?: NominalAnchorRegime
): MarketMemoryState {
  return buildMarketMemorySnapshot(
    raw.consistencyStreak ?? 0,
    raw.distrustScore ?? 0,
    raw.lastAnchorRegime ?? fallbackRegime
  );
}

export function evaluateNextMarketMemory(
  prev: MarketMemoryState | undefined,
  params: {
    realRatePositive: boolean;
    anchorCompliant: boolean;
    anchorSwitched: boolean;
    treasuryPrinted: boolean;
    leakInconsistent: boolean;
    nextAnchorRegime?: NominalAnchorRegime;
  }
): MarketMemoryState {
  const base = prev ?? createInitialMarketMemory(params.nextAnchorRegime);
  let nextStreak = base.consistencyStreak;
  let nextDistrust = base.distrustScore;

  if (
    params.anchorSwitched ||
    params.treasuryPrinted ||
    params.leakInconsistent ||
    !params.anchorCompliant
  ) {
    nextStreak = 0;
    if (params.anchorSwitched) nextDistrust += 1.5;
    if (params.treasuryPrinted) nextDistrust += 1.5;
    if (params.leakInconsistent) nextDistrust += 2.0;
    if (!params.anchorCompliant) nextDistrust += 1.0;
  } else if (params.realRatePositive) {
    nextStreak = base.consistencyStreak + 1;
    nextDistrust = Math.max(0, round2(base.distrustScore - 0.75));
  } else {
    nextStreak = 0;
    nextDistrust = Math.max(0, round2(base.distrustScore - 0.25));
  }

  return buildMarketMemorySnapshot(
    nextStreak,
    safeClamp(nextDistrust, 0, 5, 0),
    params.nextAnchorRegime ?? base.lastAnchorRegime
  );
}

export const DYNAMIC_TRAIT_SPECS: Record<
  DynamicPresidentTraitId,
  {
    name: string;
    tone: DynamicPresidentTrait['tone'];
    criteriaSummary: string;
    lv1Bonus: string;
    lv2Bonus: string;
    tradeoffSummary: string;
  }
> = {
  'monetary-hawk': {
    name: 'Halcón Monetario',
    tone: 'cyan',
    criteriaSummary: 'Tasa real mensual positiva sin asistencia monetaria al Tesoro (3 / 6 turnos).',
    lv1Bonus: '+1 Credibilidad/mes y -0,25 pp REM.',
    lv2Bonus: '+2 Credibilidad/mes, -0,50 pp REM y -15% sobretasa en Letras.',
    tradeoffSummary: 'Actividad -0,12 pts extra cuando la TNA supera 90%.',
  },
  'pragmatic-developer': {
    name: 'Desarrollista Pragmático',
    tone: 'emerald',
    criteriaSummary: 'Actividad ≥ 98 pts con Cupo Productivo PyME ≥ 5% (3 / 6 turnos).',
    lv1Bonus: 'Amortigua 18% el freno de tasas y +1 Economía/mes.',
    lv2Bonus: 'Amortigua 32% el freno de tasas, +2 Economía y +1 Exportadores.',
    tradeoffSummary: '+0,15 pp de sesgo inflacionario por expansión crediticia.',
  },
  'fx-architect': {
    name: 'Arquitecto Cambiario',
    tone: 'amber',
    criteriaSummary: 'Dólar unificado o brecha < 15% acumulando reservas netas (3 / 6 turnos).',
    lv1Bonus: '-1,2 pp brecha/mes y +USD 120M flujos.',
    lv2Bonus: '-2,4 pp brecha/mes, +USD 260M flujos y -10% pass-through.',
    tradeoffSummary: '-1 relación Economía/mes si el ITCRM supera 118 pts.',
  },
  'balance-cleaner': {
    name: 'Saneador Patrimonial',
    tone: 'violet',
    criteriaSummary: 'Mejorar solvencia real, reducir Letras/Intransferibles sin emisión fiscal (3 / 6 turnos).',
    lv1Bonus: '+1 Credibilidad/mes y -10% prima en licitaciones de Letras.',
    lv2Bonus: '+2 Credibilidad/mes, -20% prima de licitaciones y -0,35 pp REM.',
    tradeoffSummary: 'Exige sostener disciplina patrimonial continua sin licuar balance.',
  },
  'golden-scissors': {
    name: 'Tijera de Oro',
    tone: 'emerald',
    criteriaSummary: 'Sostener superávit primario o equilibrio fiscal (≤ $0,05 B) durante 3 / 6 turnos.',
    lv1Bonus: '+1 Credibilidad/mes y compresión de Riesgo País fiscal.',
    lv2Bonus: '+2 Credibilidad/mes, -0,30 pp REM y mayor sintonía con el BCRA.',
    tradeoffSummary: 'Requiere sostener contención del gasto sin disparar conflictividad.',
  },
  'rollover-architect': {
    name: 'Arquitecto del Rollover',
    tone: 'cyan',
    criteriaSummary: 'Lograr renovación > 110% en licitaciones primarias del Tesoro (3 / 6 turnos).',
    lv1Bonus: '+1 Credibilidad/mes y -10% sobretasa exigida en LECAP/BONCER.',
    lv2Bonus: '+2 Credibilidad/mes, -20% prima de corte y mejor liquidez de caja.',
    tradeoffSummary: 'Exige mantener consistencia de tasa de corte y perfil de vencimientos.',
  },
  'governor-tamer': {
    name: 'Domador de Gobernadores',
    tone: 'amber',
    criteriaSummary: 'Respaldo legislativo ≥ 52% con pactos federales o acuerdo de obras (3 / 6 turnos).',
    lv1Bonus: '+1 sintonía política/mes y menor riesgo de bloqueo parlamentario.',
    lv2Bonus: '+2 sintonía política/mes y +USD 120M en flujos de inversión federal.',
    tradeoffSummary: 'Demanda sostener diálogo territorial con provincias y bloques aliados.',
  },
  'structural-reformer': {
    name: 'Reformador Estructural',
    tone: 'violet',
    criteriaSummary: 'Sancionar leyes o paquetes desregulatorios de alto impacto (3 / 6 turnos).',
    lv1Bonus: '+1 Credibilidad/mes y -0,25 pp expectativas REM.',
    lv2Bonus: '+2 Credibilidad/mes, +USD 200M inversión RIGI y -0,40 pp REM.',
    tradeoffSummary: 'Genera fricción inicial con sectores protegidos y gremios.',
  },
};

const BCRA_TRAIT_IDS: readonly DynamicPresidentTraitId[] = [
  'monetary-hawk',
  'pragmatic-developer',
  'fx-architect',
  'balance-cleaner',
];

const MINISTER_TRAIT_IDS: readonly DynamicPresidentTraitId[] = [
  'golden-scissors',
  'rollover-architect',
  'governor-tamer',
  'structural-reformer',
];

function buildDynamicTrait(id: DynamicPresidentTraitId, progressTurns: number): DynamicPresidentTrait {
  const spec = DYNAMIC_TRAIT_SPECS[id];
  const safeTurns = Math.max(0, Math.round(safeFinite(progressTurns, 0)));
  const level: TraitLevel = safeTurns >= 6 ? 2 : safeTurns >= 3 ? 1 : 0;
  return {
    id,
    name: spec.name,
    level,
    progressTurns: safeTurns,
    nextLevelTurns: level === 0 ? 3 : 6,
    bonusSummary: level === 2 ? spec.lv2Bonus : spec.lv1Bonus,
    tradeoffSummary: spec.tradeoffSummary,
    criteriaSummary: spec.criteriaSummary,
    tone: spec.tone,
  };
}

export function createInitialPresidentTraitTree(
  role: PlayerRole = 'bcra-president'
): PresidentTraitTreeState {
  const traitIds = role === 'economy-minister' ? MINISTER_TRAIT_IDS : BCRA_TRAIT_IDS;
  return {
    traits: traitIds.map((id) => buildDynamicTrait(id, 0)),
    dominantTraitId: null,
    summaryLabel: 'Sin rasgos desbloqueados aún',
  };
}

export function normalizePresidentTraitTree(
  raw: Partial<PresidentTraitTreeState>,
  role?: PlayerRole
): PresidentTraitTreeState {
  const inferredIsMinister =
    role === 'economy-minister' ||
    (role === undefined &&
      Boolean(
        raw.traits?.some((t) => t && MINISTER_TRAIT_IDS.includes(t.id))
      ));
  const traitIds = inferredIsMinister ? MINISTER_TRAIT_IDS : BCRA_TRAIT_IDS;

  const byId = new Map<DynamicPresidentTraitId, number>();
  for (const t of raw.traits ?? []) {
    if (t && traitIds.includes(t.id)) {
      byId.set(t.id, Math.max(0, Math.round(safeFinite(t.progressTurns, 0))));
    }
  }
  const traits: DynamicPresidentTrait[] = traitIds.map((id) =>
    buildDynamicTrait(id, byId.get(id) ?? 0)
  );
  const unlocked = traits
    .filter((t) => t.level > 0)
    .sort((a, b) => b.level - a.level || b.progressTurns - a.progressTurns);
  const dominant = unlocked[0] ?? null;
  return {
    traits,
    dominantTraitId: dominant ? dominant.id : null,
    summaryLabel: dominant
      ? `${dominant.name} Nv.${dominant.level === 2 ? 'II' : 'I'}`
      : 'Sin rasgos desbloqueados aún',
  };
}

export function evolvePresidentTraitTree(
  prev: PresidentTraitTreeState | undefined,
  metrics: {
    realRatePositive: boolean;
    treasuryAssistance: boolean;
    activityIndex: number;
    productiveCreditQuotaPct: number;
    isUnifiedFloat: boolean;
    fxGap: number;
    reservesDeltaUsdM: number;
    realSolvencyRatioPct?: number;
    balanceImproved?: boolean;
  }
): PresidentTraitTreeState {
  const base = prev
    ? normalizePresidentTraitTree(prev, 'bcra-president')
    : createInitialPresidentTraitTree('bcra-president');
  const prevMap = new Map(base.traits.map((t) => [t.id, t.progressTurns]));

  const hawkQualified = metrics.realRatePositive && !metrics.treasuryAssistance;
  const devQualified = metrics.activityIndex >= 98 && metrics.productiveCreditQuotaPct >= 5;
  const fxQualified =
    (metrics.isUnifiedFloat || metrics.fxGap < 15) && metrics.reservesDeltaUsdM >= 0;
  const balanceCleanerQualified =
    !metrics.treasuryAssistance &&
    (Boolean(metrics.balanceImproved) ||
      (typeof metrics.realSolvencyRatioPct === 'number' && metrics.realSolvencyRatioPct >= 45));

  return normalizePresidentTraitTree(
    {
      traits: [
        buildDynamicTrait('monetary-hawk', (prevMap.get('monetary-hawk') ?? 0) + (hawkQualified ? 1 : 0)),
        buildDynamicTrait(
          'pragmatic-developer',
          (prevMap.get('pragmatic-developer') ?? 0) + (devQualified ? 1 : 0)
        ),
        buildDynamicTrait('fx-architect', (prevMap.get('fx-architect') ?? 0) + (fxQualified ? 1 : 0)),
        buildDynamicTrait(
          'balance-cleaner',
          (prevMap.get('balance-cleaner') ?? 0) + (balanceCleanerQualified ? 1 : 0)
        ),
      ],
    },
    'bcra-president'
  );
}

export function evolveMinisterTraitTree(
  prev: PresidentTraitTreeState | undefined,
  metrics: {
    treasuryDeficitTrn: number;
    rolloverPct: number;
    congressSupportPct: number;
    regionalPactSigned: boolean;
    governorCompactActive: boolean;
    reformsCount: number;
    newReformThisTurn: boolean;
  }
): PresidentTraitTreeState {
  const base = prev
    ? normalizePresidentTraitTree(prev, 'economy-minister')
    : createInitialPresidentTraitTree('economy-minister');
  const prevMap = new Map(base.traits.map((t) => [t.id, t.progressTurns]));

  const scissorsQualified = metrics.treasuryDeficitTrn <= 0.05;
  const rolloverQualified = metrics.rolloverPct >= 110;
  const governorQualified =
    metrics.congressSupportPct >= 52 && (metrics.regionalPactSigned || metrics.governorCompactActive);
  const reformerQualified = metrics.newReformThisTurn || metrics.reformsCount >= 2;

  return normalizePresidentTraitTree(
    {
      traits: [
        buildDynamicTrait(
          'golden-scissors',
          (prevMap.get('golden-scissors') ?? 0) + (scissorsQualified ? 1 : 0)
        ),
        buildDynamicTrait(
          'rollover-architect',
          (prevMap.get('rollover-architect') ?? 0) + (rolloverQualified ? 1 : 0)
        ),
        buildDynamicTrait(
          'governor-tamer',
          (prevMap.get('governor-tamer') ?? 0) + (governorQualified ? 1 : 0)
        ),
        buildDynamicTrait(
          'structural-reformer',
          (prevMap.get('structural-reformer') ?? 0) + (reformerQualified ? 1 : 0)
        ),
      ],
    },
    'economy-minister'
  );
}

export function getActiveTraitModifiers(tree: PresidentTraitTreeState | undefined): {
  credibilityBonusPts: number;
  remReliefPp: number;
  auctionPremiumDiscountPct: number;
  highRateActivityDragPp: number;
  activityReliefRatio: number;
  ministryBonusPts: number;
  exportersBonusPts: number;
  inflationBiasPp: number;
  fxGapDeltaPp: number;
  reservesBonusUsdM: number;
  passThroughDiscountPct: number;
  highItcrmMinistryDelta: number;
} {
  const mods = {
    credibilityBonusPts: 0,
    remReliefPp: 0,
    auctionPremiumDiscountPct: 0,
    highRateActivityDragPp: 0,
    activityReliefRatio: 0,
    ministryBonusPts: 0,
    exportersBonusPts: 0,
    inflationBiasPp: 0,
    fxGapDeltaPp: 0,
    reservesBonusUsdM: 0,
    passThroughDiscountPct: 0,
    highItcrmMinistryDelta: 0,
  };
  if (!tree) return mods;

  for (const trait of tree.traits) {
    if (trait.level === 0) continue;
    if (trait.id === 'monetary-hawk') {
      mods.credibilityBonusPts += trait.level === 2 ? 2 : 1;
      mods.remReliefPp += trait.level === 2 ? 0.5 : 0.25;
      if (trait.level === 2) {
        mods.auctionPremiumDiscountPct += 0.15;
        mods.highRateActivityDragPp -= 0.12;
      }
    } else if (trait.id === 'pragmatic-developer') {
      mods.activityReliefRatio += trait.level === 2 ? 0.32 : 0.18;
      mods.ministryBonusPts += trait.level === 2 ? 2 : 1;
      if (trait.level === 2) {
        mods.exportersBonusPts += 1;
        mods.inflationBiasPp += 0.15;
      }
    } else if (trait.id === 'fx-architect') {
      mods.fxGapDeltaPp -= trait.level === 2 ? 2.4 : 1.2;
      mods.reservesBonusUsdM += trait.level === 2 ? 260 : 120;
      if (trait.level === 2) {
        mods.passThroughDiscountPct += 0.1;
        mods.highItcrmMinistryDelta -= 1;
      }
    } else if (trait.id === 'balance-cleaner') {
      mods.credibilityBonusPts += trait.level === 2 ? 2 : 1;
      mods.auctionPremiumDiscountPct += trait.level === 2 ? 0.2 : 0.1;
      if (trait.level === 2) {
        mods.remReliefPp += 0.35;
      }
    } else if (trait.id === 'golden-scissors') {
      mods.credibilityBonusPts += trait.level === 2 ? 2 : 1;
      if (trait.level === 2) {
        mods.remReliefPp += 0.3;
        mods.ministryBonusPts += 1;
      }
    } else if (trait.id === 'rollover-architect') {
      mods.credibilityBonusPts += trait.level === 2 ? 2 : 1;
      mods.auctionPremiumDiscountPct += trait.level === 2 ? 0.2 : 0.1;
    } else if (trait.id === 'governor-tamer') {
      mods.ministryBonusPts += trait.level === 2 ? 2 : 1;
      if (trait.level === 2) {
        mods.reservesBonusUsdM += 120;
      }
    } else if (trait.id === 'structural-reformer') {
      mods.credibilityBonusPts += trait.level === 2 ? 2 : 1;
      mods.remReliefPp += trait.level === 2 ? 0.4 : 0.25;
      if (trait.level === 2) {
        mods.reservesBonusUsdM += 200;
      }
    }
  }
  return mods;
}

/**
 * Etapa 4: Directorio Técnico automático para el Modo Ejecutivo.
 * Mantiene intactas las palancas principales elegidas por el Presidente
 * y calibra inteligentemente los controles quirúrgicos avanzados (PGNM,
 * encajes diferenciados, cupo productivo, premio por plazo, circuit breaker,
 * compras condicionadas, estrategia de licitación y blend exportador).
 */
export function applyExecutiveTechnicalBoardPolicy(
  policy: PolicyDecision,
  current: MacroSnapshot
): PolicyDecision {
  const effectivePassiveTna = resolveEffectivePassiveRateTna(policy, current);
  const sightPct = current.monthlyInflation >= 6 ? 34 : 30;
  const termPct = current.monthlyInflation >= 6 ? 20 : 16;
  const usdPct = current.netReservesUsdM < 0 ? 30 : 25;
  const bondIntegrationPct = current.treasuryDeficitTrn > 0.35 ? 10 : 5;
  const productiveQuotaPct = current.activityIndex < 95 ? 5 : 0;
  const compositeEncajePct = computeCompositeEncajeFromParts(
    sightPct,
    termPct,
    usdPct,
    bondIntegrationPct
  );

  const wallSummary = current.maturityWall
    ? evaluateMaturityWall(current.maturityWall, current.month)
    : null;
  const peakBucketPct = wallSummary ? wallSummary.peakSharePct : 34;
  const autoTermBonusPct: 0 | 5 = peakBucketPct >= 40 ? 5 : 0;
  const autoPgnmLimit: 10 | 20 =
    current.fxGap >= 35 || current.netReservesUsdM < 0 ? 10 : 20;
  const autoCircuitBreaker = current.fxGap >= 30 || current.credibility < 40;
  const autoConditionalBuy = current.fxGap < 15 && current.netReservesUsdM < 6000;
  const autoSterilStrategy: SterilizationAuctionStrategy =
    current.monthlyInflation >= 6 ? 'absorb-quantity' : 'fix-rate';
  const autoBlend: ExportBlendScheme = current.fxGap < 20 ? '100-0' : '80-20';
  const autoCerShare: CerIssuanceSharePct =
    current.remInflation3m > current.monthlyInflation + 0.5
      ? 0
      : current.monthlyInflation >= 4.0 &&
          tnaToTem(effectivePassiveTna) >= current.remInflation3m
        ? 50
        : 25;
  const autoUsdCreditNonExporters =
    Boolean(policy.currencyCompetitionEnabled) &&
    current.monthlyInflation <= 3.5 &&
    current.credibility >= 60 &&
    current.fxGap <= 15;

  return {
    ...policy,
    minPlazoFijoRateTna: effectivePassiveTna,
    term90DayBonusPct: autoTermBonusPct,
    termBonusTenorDays: 90,
    encajePesoSightPct: sightPct,
    encajePesoTermPct: termPct,
    encajeUsdPct: usdPct,
    termEncajeBondIntegrationPct: bondIntegrationPct,
    productiveCreditQuotaPct: productiveQuotaPct,
    reserveRequirementPct: compositeEncajePct,
    pgnmLimitPct: autoPgnmLimit,
    fxCircuitBreakerEnabled: autoCircuitBreaker,
    conditionalBuyEnabled: autoConditionalBuy,
    conditionalBuyQuotaUsdM: 450,
    conditionalBuyUnlimited: false,
    sterilizationStrategy: autoSterilStrategy,
    exportBlendScheme: autoBlend,
    cerIssuanceSharePct: autoCerShare,
    usdCreditNonExportersEnabled: autoUsdCreditNonExporters,
  };
}

/**
 * Etapa 4: Semáforo de Riesgo Preventivo antes de ejecutar el turno.
 * Evalúa inconsistencias macroeconómicas críticas en vivo sin dictar la jugada exacta.
 */
export function evaluatePreventiveRiskSemaphore(
  current: MacroSnapshot,
  projectedNext: MacroSnapshot,
  policy: PolicyDecision,
  effectiveTna: number
): PreventiveRiskSemaphore {
  const warnings: string[] = [];
  let hasCritical = false;

  const exAnteSpreadPp = Number((tnaToTem(effectiveTna) - current.remInflation3m).toFixed(2));
  const activeCepoCount = countActiveCepoLayers(policy.cepoLayers);

  // 1. Strongly negative real rate with open FX gap or elevated inflation
  if (exAnteSpreadPp <= -2.0 && (current.fxGap >= 25 || current.monthlyInflation >= 5)) {
    warnings.push(
      `Tasa real ex-ante muy negativa (${exAnteSpreadPp.toFixed(1)} pp) con brecha/inercia abiertas.`
    );
    if (exAnteSpreadPp <= -3.0 && current.fxGap >= 30) {
      hasCritical = true;
    }
  }

  // 2. Severe projected FX overvaluation (ITCRM < 80)
  if (projectedNext.itcrm < 80) {
    warnings.push(
      `Atraso cambiario severo proyectado (ITCRM ${projectedNext.itcrm.toFixed(1)} pts < 80): presión sobre balanza comercial.`
    );
    if (projectedNext.itcrm < 76) {
      hasCritical = true;
    }
  }

  // 3. Concentrated maturity wall without coverage
  const wallSummary = current.maturityWall
    ? evaluateMaturityWall(current.maturityWall, current.month)
    : null;
  const peakWallPct = wallSummary ? wallSummary.peakSharePct : 0;
  if (
    peakWallPct >= 40 &&
    (policy.term90DayBonusPct ?? 0) === 0 &&
    current.remuneratedLiabilitiesTrn >= 20
  ) {
    warnings.push(
      `Vencimientos concentrados (${Math.round(peakWallPct)}% en 1 mes) sin descomprimir curva de plazos.`
    );
  }

  // 4. Direct fiscal printing under fragile nominal anchor
  if (policy.treasuryAssistance && (current.monthlyInflation >= 4 || current.credibility < 45)) {
    warnings.push('Asistencia monetaria directa al Tesoro erosiona ancla nominal y expectativas REM.');
    if (current.monthlyInflation >= 7) {
      hasCritical = true;
    }
  }

  // 5. Severe net reserves drain or critical encajes threshold
  const reservesDropUsdM = projectedNext.netReservesUsdM - current.netReservesUsdM;
  if (projectedNext.netReservesUsdM <= -5500 || reservesDropUsdM <= -1500) {
    warnings.push(
      `Fuerte caída proyectada de Reservas Netas (${projectedNext.netReservesUsdM < 0 ? '-' : ''}USD ${Math.abs(Math.round(projectedNext.netReservesUsdM)).toLocaleString('es-AR')}M).`
    );
    if (projectedNext.netReservesUsdM <= -6500) {
      hasCritical = true;
    }
  }

  // 6. Unsafe full cepo exit without reserves or positive real rate
  if (activeCepoCount === 0 && (current.netReservesUsdM < 0 || exAnteSpreadPp < 0)) {
    warnings.push(
      'Salida total del cepo sin reservas netas positivas ni respaldo de tasa real.'
    );
    hasCritical = true;
  }

  if (hasCritical || warnings.length >= 2) {
    return {
      level: 'red',
      label: 'Riesgo Alto',
      warnings: warnings.slice(0, 3),
    };
  }
  if (warnings.length === 1) {
    return {
      level: 'amber',
      label: 'Precaución',
      warnings,
    };
  }
  return {
    level: 'green',
    label: 'Consistente',
    warnings: [],
  };
}

export const LEGISLATIVE_BILL_CATALOG: Record<
  LegislativeBillType,
  Omit<LegislativeAgendaEvent, 'id' | 'month' | 'status'>
> = {
  'treasury-advances-cap': {
    type: 'treasury-advances-cap',
    title: 'Proyecto de Ley: Ampliación de Adelantos Transitorios al Tesoro',
    sponsorLabel: 'Unión por la Patria y Gobernadores · Comisión de Presupuesto',
    description:
      'Diputados de Unión por la Patria y bloques provinciales dialoguistas impulsan duplicar el límite legal de financiamiento monetario directo al Tesoro Nacional para cubrir obra pública y partidas federales.',
    impactIfEnactedSummary: '-7 Credibilidad · +4,8 pp Brecha FX · +$0,35B presión fiscal mensual',
  },
  'interest-rate-ceiling': {
    type: 'interest-rate-ceiling',
    title: 'Dictamen Parlamentario: Tope Legal a Tasas de Interés',
    sponsorLabel: 'Unión por la Patria y UCR / Bloque Federal · Diputados',
    description:
      'Un dictamen articulado por Unión por la Patria con apoyo parcial de UCR / Bloque Federal busca fijar un techo estatutario a las tasas de Pases y Letras del BCRA para abaratar el crédito PyME.',
    impactIfEnactedSummary: '-7 Credibilidad · -7 pts Bancos · +4,8 pp Brecha FX',
  },
  'board-autonomy-reform': {
    type: 'board-autonomy-reform',
    title: 'Reforma de la Carta Orgánica: Intervención en el Directorio',
    sponsorLabel: 'Comisión de Finanzas · Senado (Oposición y Dialoguistas)',
    description:
      'Senadores de oposición con respaldo federal proponen modificar el artículo 3° de la Carta Orgánica para supeditar decisiones cambiarias y de encajes a dictamen parlamentario y del Ministerio.',
    impactIfEnactedSummary: '-7 Credibilidad · -7 pts Bancos · Pérdida de autarquía monetaria',
  },
};

export function createLegislativeAgendaEvent(
  type: LegislativeBillType,
  month: number
): LegislativeAgendaEvent {
  const tpl = LEGISLATIVE_BILL_CATALOG[type];
  return {
    id: `leg-bill-${type}-m${month}`,
    type: tpl.type,
    month,
    title: tpl.title,
    sponsorLabel: tpl.sponsorLabel,
    description: tpl.description,
    impactIfEnactedSummary: tpl.impactIfEnactedSummary,
    status: 'pending',
  };
}

export function maybeTriggerLegislativeAgenda(
  nextMonth: number,
  current: MacroSnapshot,
  options?: {
    isPreview?: boolean;
    forcedLegislativeBillType?: LegislativeBillType | null;
    legislativeRandomFn?: () => number;
    disableRandomLegislativeBills?: boolean;
  }
): LegislativeAgendaEvent | null {
  if (options?.forcedLegislativeBillType) {
    return createLegislativeAgendaEvent(options.forcedLegislativeBillType, nextMonth);
  }
  if (options?.isPreview || options?.disableRandomLegislativeBills) {
    return null;
  }
  if (nextMonth < 4) {
    return null;
  }
  // Never spam consecutive legislative bills within 4 months of a previous bill
  const prevBillMonth = current.activeLegislativeBill?.month ?? -10;
  if (nextMonth - prevBillMonth < 5) {
    return null;
  }

  const rng = options?.legislativeRandomFn ?? Math.random;
  const roll = rng();
  const supportPct = current.congress?.governingSupportPct ?? 48;
  const baseProb = current.sectors.economyMinistry < 40 || current.policyRateTna > 100 ? 0.34 : 0.22;
  const prob = supportPct >= 52 ? Math.max(0.14, baseProb - 0.06) : supportPct < 38 ? Math.min(0.42, baseProb + 0.08) : baseProb;
  if (roll >= prob) {
    return null;
  }

  const pool: LegislativeBillType[] = [
    'treasury-advances-cap',
    'interest-rate-ceiling',
    'board-autonomy-reform',
  ];
  const pickIdx = Math.min(pool.length - 1, Math.floor((roll / prob) * pool.length));
  return createLegislativeAgendaEvent(pool[pickIdx] ?? 'treasury-advances-cap', nextMonth);
}

export function resolveLegislativeAgendaEvent(
  rawCurrent: MacroSnapshot,
  choice: LegislativeDefenseChoice
): {
  updatedSnapshot: MacroSnapshot;
  notice: string;
  milestone: Milestone | null;
} {
  const current = sanitizeSnapshot(rawCurrent);
  const bill = current.activeLegislativeBill;
  if (!bill || bill.status !== 'pending') {
    return {
      updatedSnapshot: current,
      notice: 'No hay un proyecto legislativo pendiente en el Congreso este mes.',
      milestone: null,
    };
  }

  if (choice === 'negotiate-chambers') {
    const notice = `Respaldo sectorial logrado ante el Congreso ("${bill.title}"): cámaras empresarias y ADEBA/ABA frenaron el dictamen (+4 Credibilidad, +3 Bancos, +2 Exportadores, -3 Economía).`;
    const updatedSnapshot = sanitizeSnapshot({
      ...current,
      credibility: Math.min(100, current.credibility + 4),
      sectors: {
        ...current.sectors,
        economyMinistry: Math.max(0, current.sectors.economyMinistry - 3),
        banks: Math.min(100, current.sectors.banks + 3),
        exporters: Math.min(100, current.sectors.exporters + 2),
      },
      activeLegislativeBill: { ...bill, status: 'blocked' },
      lastLegislativeNotice: notice,
    });
    return {
      updatedSnapshot,
      notice,
      milestone: createEventMilestone(
        `leg-blocked-${bill.id}`,
        'Carta Orgánica Defendida (Acuerdo Sectorial)',
        notice,
        'political',
        updatedSnapshot
      ),
    };
  }

  if (choice === 'technical-pronouncement') {
    const ministryCost = current.credibility >= 55 ? -3 : -5;
    const notice = `Pronunciamiento técnico del Directorio bloqueó "${bill.title}": ratificaste la autarquía monetaria (+5 Credibilidad, ${ministryCost} Economía).`;
    const updatedSnapshot = sanitizeSnapshot({
      ...current,
      credibility: Math.min(100, current.credibility + 5),
      sectors: {
        ...current.sectors,
        economyMinistry: Math.max(0, current.sectors.economyMinistry + ministryCost),
      },
      activeLegislativeBill: { ...bill, status: 'blocked' },
      lastLegislativeNotice: notice,
    });
    return {
      updatedSnapshot,
      notice,
      milestone: createEventMilestone(
        `leg-tech-${bill.id}`,
        'Defensa Técnica de la Carta Orgánica',
        notice,
        'positive',
        updatedSnapshot
      ),
    };
  }

  // concede-compromise
  const nextFxGap = round1(safeClamp(current.fxGap + 1.8, 0.5, 280, current.fxGap));
  const notice = `Acuerdo político parcial en "${bill.title}": evitaste la reforma de fondo cediendo margen limitado (+6 Economía, -3 Credibilidad, +1,8 pp brecha).`;
  const updatedSnapshot = sanitizeSnapshot({
    ...current,
    credibility: Math.max(0, current.credibility - 3),
    fxGap: nextFxGap,
    financialFx: roundFx(current.officialFx * (1 + nextFxGap / 100)),
    treasuryDeficitTrn: round2(safeFinite(current.treasuryDeficitTrn + 0.18, current.treasuryDeficitTrn)),
    sectors: {
      ...current.sectors,
      economyMinistry: Math.min(100, current.sectors.economyMinistry + 6),
    },
    activeLegislativeBill: { ...bill, status: 'compromised' },
    lastLegislativeNotice: notice,
  });
  return {
    updatedSnapshot,
    notice,
    milestone: null,
  };
}

export function createShortChallengeScenario(
  challengeId: ShortChallengeId,
  archetypeId: PresidentArchetypeId = DEFAULT_PRESIDENT_ARCHETYPE,
  ministerId?: RealMinisterId
): ScenarioConfig {
  const baseCfg = getScenarioConfigById(challengeId);
  let initialState = applyPresidentArchetypeToSnapshot(baseCfg.initialState, archetypeId);
  if (ministerId) {
    initialState = applyEconomyMinisterToSnapshot(initialState, ministerId);
  }
  return {
    ...baseCfg,
    initialState,
    mandateLengthMonths: 12,
  };
}

export function createHistoricalCrisisScenario(
  crisisId: HistoricalCrisisId,
  archetypeId: PresidentArchetypeId = DEFAULT_PRESIDENT_ARCHETYPE,
  ministerId?: RealMinisterId
): ScenarioConfig {
  const baseCfg = getScenarioConfigById(crisisId);
  let initialState = applyPresidentArchetypeToSnapshot(baseCfg.initialState, archetypeId);
  if (ministerId) {
    initialState = applyEconomyMinisterToSnapshot(initialState, ministerId);
  }
  return {
    ...baseCfg,
    initialState,
    mandateLengthMonths: baseCfg.mandateLengthMonths ?? 48,
  };
}

// ============================================================================
// PHASE 3: TREASURY COORDINATION, BILATERAL DIPLOMACY & MULTILATERAL CREDITORS
// ============================================================================

export function createInitialChinaSwapFreeUseState(): ChinaSwapFreeUseState {
  return {
    active: false,
    activatedMonth: null,
    expiresMonth: null,
    notionalUsdM: 3500,
    monthlyImportShieldUsdM: 420,
    renewalsCount: 0,
    expandedTranches: 0,
    lastNotice: null,
  };
}

export function normalizeChinaSwapFreeUseState(
  raw?: Partial<ChinaSwapFreeUseState>
): ChinaSwapFreeUseState {
  if (!raw) return createInitialChinaSwapFreeUseState();
  return {
    active: Boolean(raw.active),
    activatedMonth:
      typeof raw.activatedMonth === 'number' && Number.isFinite(raw.activatedMonth)
        ? Math.round(raw.activatedMonth)
        : null,
    expiresMonth:
      typeof raw.expiresMonth === 'number' && Number.isFinite(raw.expiresMonth)
        ? Math.round(raw.expiresMonth)
        : null,
    notionalUsdM: Math.round(safeClamp(raw.notionalUsdM ?? 3500, 1000, 12000, 3500)),
    monthlyImportShieldUsdM: Math.round(
      safeClamp(raw.monthlyImportShieldUsdM ?? 420, 100, 1500, 420)
    ),
    renewalsCount: Math.max(0, Math.round(safeFinite(raw.renewalsCount ?? 0, 0))),
    expandedTranches: Math.round(safeClamp(raw.expandedTranches ?? 0, 0, 2, 0)),
    lastNotice: raw.lastNotice ?? null,
  };
}

export function createInitialSmlBrazilState(): BilateralSmlBrazilState {
  return {
    active: false,
    activatedMonth: null,
    monthlyUsdSavingsUsdM: 220,
    fxGapReliefPp: 1.1,
    lastNotice: null,
  };
}

export function normalizeSmlBrazilState(
  raw?: Partial<BilateralSmlBrazilState>
): BilateralSmlBrazilState {
  if (!raw) return createInitialSmlBrazilState();
  return {
    active: Boolean(raw.active),
    activatedMonth:
      typeof raw.activatedMonth === 'number' && Number.isFinite(raw.activatedMonth)
        ? Math.round(raw.activatedMonth)
        : null,
    monthlyUsdSavingsUsdM: Math.round(safeClamp(raw.monthlyUsdSavingsUsdM ?? 220, 80, 600, 220)),
    fxGapReliefPp: round1(safeClamp(raw.fxGapReliefPp ?? 1.1, 0.2, 4.0, 1.1), 1.1),
    lastNotice: raw.lastNotice ?? null,
  };
}

export function createInitialInvestorRoadshowState(): InvestorRoadshowState {
  return {
    lastExecutedMonth: null,
    cooldownMonthsRemaining: 0,
    countryRiskBonusBps: 0,
    ratingScoreBonusPts: 0,
    lastOutcomeTone: null,
    lastSpeechTone: null,
    voluntaryCreditReopened: false,
    lastNotice: null,
  };
}

export function normalizeInvestorRoadshowState(
  raw?: Partial<InvestorRoadshowState>
): InvestorRoadshowState {
  if (!raw) return createInitialInvestorRoadshowState();
  const validTone =
    raw.lastSpeechTone === 'orthodox-hawk' ||
    raw.lastSpeechTone === 'pragmatic-anchor' ||
    raw.lastSpeechTone === 'pro-growth'
      ? raw.lastSpeechTone
      : null;
  return {
    lastExecutedMonth:
      typeof raw.lastExecutedMonth === 'number' && Number.isFinite(raw.lastExecutedMonth)
        ? Math.round(raw.lastExecutedMonth)
        : null,
    cooldownMonthsRemaining: Math.round(safeClamp(raw.cooldownMonthsRemaining ?? 0, 0, 6, 0)),
    countryRiskBonusBps: Math.round(safeClamp(raw.countryRiskBonusBps ?? 0, -160, 280, 0)),
    ratingScoreBonusPts: Math.round(safeClamp(raw.ratingScoreBonusPts ?? 0, -6, 8, 0)),
    lastOutcomeTone:
      raw.lastOutcomeTone === 'positive' || raw.lastOutcomeTone === 'negative'
        ? raw.lastOutcomeTone
        : null,
    lastSpeechTone: validTone,
    voluntaryCreditReopened: Boolean(raw.voluntaryCreditReopened),
    lastNotice: raw.lastNotice ?? null,
  };
}

export function createInitialMultilateralCreditsState(): MultilateralCreditState {
  return {
    disbursedIds: [],
    totalDisbursedUsdM: 0,
    monthlyDebtServiceUsdM: 0,
    lastCooldownByInstitution: {},
    lastNotice: null,
  };
}

export function normalizeMultilateralCreditsState(
  raw?: Partial<MultilateralCreditState>
): MultilateralCreditState {
  if (!raw) return createInitialMultilateralCreditsState();
  const validIds: MultilateralInstitutionId[] = Array.isArray(raw.disbursedIds)
    ? raw.disbursedIds.filter(
        (id): id is MultilateralInstitutionId =>
          id === 'bid' || id === 'world-bank' || id === 'caf'
      )
    : [];
  return {
    disbursedIds: validIds,
    totalDisbursedUsdM: Math.round(safeClamp(raw.totalDisbursedUsdM ?? 0, 0, 12000, 0)),
    monthlyDebtServiceUsdM: Math.round(safeClamp(raw.monthlyDebtServiceUsdM ?? 0, 0, 400, 0)),
    lastCooldownByInstitution: raw.lastCooldownByInstitution ?? {},
    lastNotice: raw.lastNotice ?? null,
  };
}

export interface FiscalPactSpec {
  type: FiscalPactType;
  title: string;
  durationMonths: number;
  minMinistryRelation: number;
  commitmentSummary: string;
  benefitSummary: string;
}

export const FISCAL_PACT_CATALOG: Record<FiscalPactType, FiscalPactSpec> = {
  'primary-surplus-rate-anchor': {
    type: 'primary-surplus-rate-anchor',
    title: 'Pacto de Ancla Fiscal y Tasa Real Positiva',
    durationMonths: 3,
    minMinistryRelation: 20,
    commitmentSummary:
      'Sostener tasa real mensual positiva y cero emisión al Tesoro durante 3 meses.',
    benefitSummary:
      'Economía recorta déficit primario (-$0,22 B/mes), +6% sintonía política y +2 Credibilidad/mes.',
  },
  'letras-buyback-negotiation': {
    type: 'letras-buyback-negotiation',
    title: 'Canje de Letras Intransferibles por Bonos Negociables',
    durationMonths: 2,
    minMinistryRelation: 25,
    commitmentSummary:
      'Mantener esterilización ≥ 70% y cero asistencia fiscal al Tesoro durante 2 meses.',
    benefitSummary:
      'Hacienda recompra USD 2.400M de Letras Intransferibles (mejora Solvencia Real) y deposita +$0,45 B en Cuenta del Tesoro.',
  },
  'hacienda-auction-coordination': {
    type: 'hacienda-auction-coordination',
    title: 'Coordinación de Licitaciones y Liquidez Hacienda–BCRA',
    durationMonths: 3,
    minMinistryRelation: 15,
    commitmentSummary: 'Sin emisión monetaria directa al Tesoro durante 3 meses.',
    benefitSummary:
      'Hacienda sobre-coloca deuda y acumula +$0,38 B/mes en Cuenta Corriente BCRA, absorbiendo Base Monetaria.',
  },
};

export function negotiateFiscalMonetaryPact(
  rawCurrent: MacroSnapshot,
  pactType: FiscalPactType
): {
  updatedSnapshot: MacroSnapshot;
  executed: boolean;
  notice: string;
  milestone: Milestone | null;
} {
  const current = sanitizeSnapshot(rawCurrent);
  const spec = FISCAL_PACT_CATALOG[pactType];

  if (current.activeFiscalPact && current.activeFiscalPact.status === 'active') {
    const notice = `Ya existe un acuerdo vigente ("${current.activeFiscalPact.title}") hasta el Mes ${current.activeFiscalPact.expiresMonth}.`;
    return {
      updatedSnapshot: sanitizeSnapshot({ ...current, lastFiscalCoordinationNotice: notice }),
      executed: false,
      notice,
      milestone: null,
    };
  }

  if ((current.counterpartRivalry?.coordinationDelayTurns ?? 0) > 0) {
    const delayTurns = current.counterpartRivalry?.coordinationDelayTurns ?? 1;
    const notice = `Coordinación demorada por fricción doctrinal en la Mesa Económica: ${current.counterpartRivalry?.counterpartName ?? 'la contraparte'} postergó acuerdos por ${delayTurns} ${delayTurns === 1 ? 'turno' : 'turnos'}.`;
    return {
      updatedSnapshot: sanitizeSnapshot({ ...current, lastFiscalCoordinationNotice: notice }),
      executed: false,
      notice,
      milestone: null,
    };
  }

  if (current.sectors.economyMinistry < spec.minMinistryRelation) {
    const notice = `Negociación rechazada por Economía: requiere al menos ${spec.minMinistryRelation}% de sintonía política (actual ${current.sectors.economyMinistry}%).`;
    return {
      updatedSnapshot: sanitizeSnapshot({ ...current, lastFiscalCoordinationNotice: notice }),
      executed: false,
      notice,
      milestone: null,
    };
  }

  const pact: ActiveFiscalPact = {
    id: `pact-${pactType}-m${current.month}`,
    type: pactType,
    title: spec.title,
    signedMonth: current.month,
    expiresMonth: current.month + spec.durationMonths,
    commitmentSummary: spec.commitmentSummary,
    benefitSummary: spec.benefitSummary,
    status: 'active',
  };

  let nextLetras = current.letrasIntransferiblesUsdM ?? 24000;
  let nextTreasuryAcc = current.treasuryAccountBalanceTrn ?? 1.4;
  let credGain = 1;
  let ministryGain = 4;
  let extraNotice = '';

  if (pactType === 'letras-buyback-negotiation') {
    const cutUsdM = Math.min(2400, nextLetras);
    nextLetras = Math.max(0, nextLetras - cutUsdM);
    nextTreasuryAcc = round2(Math.max(0.05, nextTreasuryAcc + 0.45), nextTreasuryAcc);
    credGain = 2;
    ministryGain = 5;
    extraNotice = ` Se recompraron USD ${cutUsdM.toLocaleString('es-AR')}M de Letras Intransferibles y se acreditaron +$0,45 B en Cuenta del Tesoro.`;
  } else if (pactType === 'primary-surplus-rate-anchor') {
    credGain = 2;
    ministryGain = 6;
  }

  const notice = `Acuerdo firmado: "${spec.title}" (vigente hasta Mes ${pact.expiresMonth}).${extraNotice}`;
  const updatedSnapshot = sanitizeSnapshot({
    ...current,
    letrasIntransferiblesUsdM: nextLetras,
    treasuryAccountBalanceTrn: nextTreasuryAcc,
    lastTreasuryAccountFlowTrn: pactType === 'letras-buyback-negotiation' ? 0.45 : 0,
    credibility: Math.min(100, current.credibility + credGain),
    sectors: {
      ...current.sectors,
      economyMinistry: Math.min(100, current.sectors.economyMinistry + ministryGain),
    },
    activeFiscalPact: pact,
    lastFiscalCoordinationNotice: notice,
  });

  return {
    updatedSnapshot,
    executed: true,
    notice,
    milestone: createEventMilestone(
      `fiscal-pact-${pactType}-m${current.month}`,
      'Acuerdo Fiscal-Monetario Firmado',
      notice,
      'positive',
      updatedSnapshot
    ),
  };
}

function evaluateTurnFiscalCoordination(
  current: MacroSnapshot,
  params: {
    treasuryAssistance: boolean;
    realRateDiffPct: number;
    sterilizationPct: number;
    nextMonth: number;
  }
): {
  nextTreasuryAccountBalanceTrn: number;
  treasuryAccountFlowTrn: number;
  nextActiveFiscalPact: ActiveFiscalPact | null;
  fiscalPactEvent: string | null;
  deficitCutTrn: number;
  pactCredibilityDelta: number;
  pactMinistryDelta: number;
  pactGapDeltaPp: number;
} {
  const prevAcc = current.treasuryAccountBalanceTrn ?? 1.4;
  // Natural monthly Treasury Current Account rollover flow
  let naturalFlowTrn = 0;
  if (params.treasuryAssistance) {
    naturalFlowTrn = -Math.min(Math.max(0, prevAcc - 0.05), 0.14);
  } else if (current.credibility >= 58 && params.realRateDiffPct >= 1.0 && current.fxGap < 35) {
    naturalFlowTrn = 0.16;
  } else if (current.credibility < 38 || params.realRateDiffPct < -2.0 || current.fxGap >= 75) {
    naturalFlowTrn = -Math.min(Math.max(0, prevAcc - 0.05), 0.18);
  }

  let pactFlowTrn = 0;
  let deficitCutTrn = 0;
  let pactCredibilityDelta = 0;
  let pactMinistryDelta = 0;
  let pactGapDeltaPp = 0;
  let nextActiveFiscalPact: ActiveFiscalPact | null = current.activeFiscalPact
    ? { ...current.activeFiscalPact }
    : null;
  let fiscalPactEvent: string | null = null;

  if (nextActiveFiscalPact && nextActiveFiscalPact.status === 'active') {
    const breached =
      params.treasuryAssistance ||
      (nextActiveFiscalPact.type === 'primary-surplus-rate-anchor' && params.realRateDiffPct < 0) ||
      (nextActiveFiscalPact.type === 'letras-buyback-negotiation' && params.sterilizationPct < 70);

    if (breached) {
      pactCredibilityDelta = -5;
      pactMinistryDelta = -8;
      pactGapDeltaPp = 3.5;
      fiscalPactEvent = `Incumplimiento del Pacto Fiscal ("${nextActiveFiscalPact.title}"): se rompió la regla comprometida (-5 Cred., -8% Economía, +3,5 pp brecha).`;
      nextActiveFiscalPact = null;
    } else {
      if (nextActiveFiscalPact.type === 'primary-surplus-rate-anchor') {
        deficitCutTrn = 0.22;
        pactCredibilityDelta = 2;
        pactMinistryDelta = 2;
        pactGapDeltaPp = -1.0;
        pactFlowTrn = 0.12;
      } else if (nextActiveFiscalPact.type === 'letras-buyback-negotiation') {
        pactCredibilityDelta = 1;
        pactMinistryDelta = 2;
        pactFlowTrn = 0.15;
      } else if (nextActiveFiscalPact.type === 'hacienda-auction-coordination') {
        pactFlowTrn = 0.38;
        pactCredibilityDelta = 1;
        pactMinistryDelta = 2;
        pactGapDeltaPp = -0.8;
      }

      if (params.nextMonth >= nextActiveFiscalPact.expiresMonth) {
        fiscalPactEvent = `Pacto Fiscal-Monetario cumplido íntegramente ("${nextActiveFiscalPact.title}"): metas fiscales y monetarias alineadas al cierre del plazo.`;
        nextActiveFiscalPact = null;
      } else {
        fiscalPactEvent = `Pacto vigente ("${nextActiveFiscalPact.title}"): absorción Tesoro ${round2(naturalFlowTrn + pactFlowTrn, 0) >= 0 ? '+' : ''}$${round2(naturalFlowTrn + pactFlowTrn, 0).toFixed(2)} B.`;
      }
    }
  } else {
    nextActiveFiscalPact = null;
  }

  const rawFlow = round2(naturalFlowTrn + pactFlowTrn, 0);
  const clampedNextAcc = round2(Math.max(0.05, safeFinite(prevAcc + rawFlow, prevAcc)), prevAcc);
  const actualFlow = round2(clampedNextAcc - prevAcc, 0);

  return {
    nextTreasuryAccountBalanceTrn: clampedNextAcc,
    treasuryAccountFlowTrn: actualFlow,
    nextActiveFiscalPact,
    fiscalPactEvent,
    deficitCutTrn,
    pactCredibilityDelta,
    pactMinistryDelta,
    pactGapDeltaPp,
  };
}

export function calculateAnnualProfitDistribution(
  rawCurrent: MacroSnapshot
): ProfitDistributionEvent {
  const current = sanitizeSnapshot(rawCurrent);
  const grossUsdM = current.grossReservesUsdM ?? Math.max(0, current.netReservesUsdM + 8000);
  const fxRevaluationGainTrn = round2(
    safeClamp((grossUsdM * current.officialFx * 0.085) / 1_000_000, 0.45, 4.2, 1.15),
    1.15
  );
  const letrasSpreadProfitTrn = round2(
    safeClamp(
      ((current.letrasIntransferiblesUsdM ?? 24000) * current.officialFx * 0.035) / 1_000_000,
      0.25,
      2.3,
      0.65
    ),
    0.65
  );
  const accountingProfitTrn = round2(fxRevaluationGainTrn + letrasSpreadProfitTrn, 1.8);
  const transferEmissionTrn = round2(
    safeClamp(accountingProfitTrn * 0.65, 0.45, 4.2, 1.15),
    1.15
  );
  const solvencyGainPct = round1(safeClamp(accountingProfitTrn * 2.2, 3.5, 9.5, 5.2), 5.2);

  return {
    month: current.month,
    dateLabel: current.dateLabel,
    accountingProfitTrn,
    fxRevaluationGainTrn,
    letrasSpreadProfitTrn,
    transferEmissionTrn,
    solvencyGainPct,
    title: `Cierre de Ejercicio Anual BCRA · Distribución de Utilidades (${current.dateLabel})`,
    description: `El balance anual del BCRA cerró con utilidades contables por $${accountingProfitTrn.toFixed(2)} B producto de revaluación de reservas y activos en cartera. El Directorio debe decidir el destino legal del superávit.`,
  };
}

export function applyProfitDistributionChoice(
  rawCurrent: MacroSnapshot,
  event: ProfitDistributionEvent,
  choice: ProfitDistributionChoice
): {
  updatedSnapshot: MacroSnapshot;
  notice: string;
  milestone: Milestone;
} {
  const current = sanitizeSnapshot(rawCurrent);

  if (choice === 'transfer-to-treasury') {
    const nextBase = round2(
      safeClamp(current.monetaryBaseTrn + event.transferEmissionTrn, 2, 5000, current.monetaryBaseTrn),
      current.monetaryBaseTrn
    );
    const nextFxGap = round1(safeClamp(current.fxGap + 2.2, 0.5, 280, current.fxGap));
    const notice = `Utilidades giradas al Tesoro ($${event.transferEmissionTrn.toFixed(2)} B): +12% relación Economía, -$0,25 B déficit primario, pero genera emisión a esterilizar (+2,2 pp brecha y -3 Cred.).`;
    const updatedSnapshot = sanitizeSnapshot({
      ...current,
      monetaryBaseTrn: nextBase,
      totalMonetaryStockTrn: round2(nextBase + current.remuneratedLiabilitiesTrn),
      treasuryDeficitTrn: round2(safeFinite(current.treasuryDeficitTrn - 0.25, current.treasuryDeficitTrn)),
      fxGap: nextFxGap,
      financialFx: roundFx(current.officialFx * (1 + nextFxGap / 100)),
      remInflation3m: round1(current.remInflation3m + 0.3),
      credibility: Math.max(0, current.credibility - 3),
      sectors: {
        ...current.sectors,
        economyMinistry: Math.min(100, current.sectors.economyMinistry + 12),
      },
      politicalTension: Math.max(5, 100 - Math.min(100, current.sectors.economyMinistry + 12)),
      lastProfitDistributionNotice: notice,
    });
    return {
      updatedSnapshot,
      notice,
      milestone: createEventMilestone(
        `profit-transfer-m${current.month}`,
        'Giro de Utilidades del BCRA al Tesoro',
        notice,
        'political',
        updatedSnapshot
      ),
    };
  }

  // Capitalize BCRA equity
  const nextLetras = Math.max(
    0,
    (current.letrasIntransferiblesUsdM ?? 24000) - Math.round(event.accountingProfitTrn * 750)
  );
  const nextReserves = Math.round(current.netReservesUsdM + 350);
  const notice = `Capitalización patrimonial del BCRA: utilidades retenidas reducen Letras Intransferibles, suman +USD 350M de respaldo (+${event.solvencyGainPct.toFixed(1)} pp solvencia), +6 Credibilidad y tensión con Economía (-10%).`;
  const updatedSnapshot = sanitizeSnapshot({
    ...current,
    letrasIntransferiblesUsdM: nextLetras,
    netReservesUsdM: nextReserves,
    credibility: Math.min(100, current.credibility + 6),
    sectors: {
      ...current.sectors,
      economyMinistry: Math.max(0, current.sectors.economyMinistry - 10),
      banks: Math.min(100, current.sectors.banks + 4),
    },
    politicalTension: Math.min(100, 100 - Math.max(0, current.sectors.economyMinistry - 10)),
    lastProfitDistributionNotice: notice,
  });

  return {
    updatedSnapshot,
    notice,
    milestone: createEventMilestone(
      `profit-capitalize-m${current.month}`,
      'Capitalización Patrimonial del BCRA',
      notice,
      'positive',
      updatedSnapshot
    ),
  };
}

export function toggleChinaSwapFreeUse(
  rawCurrent: MacroSnapshot,
  action: 'activate' | 'renew' | 'expand' | 'repay',
  activeAgreement: LiquidityAgreement | null = null
): {
  updatedSnapshot: MacroSnapshot;
  updatedAgreement: LiquidityAgreement | null;
  executed: boolean;
  notice: string;
} {
  const current = sanitizeSnapshot(rawCurrent);
  const swap = normalizeChinaSwapFreeUseState(current.chinaSwapFreeUse);
  const currentSwapsUsdM = current.activeSwapsUsdM ?? 1500;

  if (action === 'activate') {
    if (swap.active) {
      const notice = 'El tramo de libre disponibilidad del Swap con China (PBOC) ya se encuentra activo.';
      return {
        updatedSnapshot: sanitizeSnapshot({
          ...current,
          chinaSwapFreeUse: { ...swap, lastNotice: notice },
        }),
        updatedAgreement: activeAgreement,
        executed: false,
        notice,
      };
    }
    if (current.credibility < 25) {
      const notice = `PBOC rechazó activar el tramo RMB de libre disponibilidad: requiere Credibilidad ≥ 25% (actual ${current.credibility}%).`;
      return {
        updatedSnapshot: sanitizeSnapshot({
          ...current,
          chinaSwapFreeUse: { ...swap, lastNotice: notice },
        }),
        updatedAgreement: activeAgreement,
        executed: false,
        notice,
      };
    }

    const nextSwapsUsdM = currentSwapsUsdM + swap.notionalUsdM;
    const expiresMonth = current.month + 6;
    let nextAgreement = activeAgreement ? { ...activeAgreement } : null;
    if (nextAgreement && nextAgreement.type === 'imf-facility') {
      const raisedTarget = (nextAgreement.targetNetReservesUsdM ?? current.netReservesUsdM + 800) + 250;
      nextAgreement = {
        ...nextAgreement,
        targetNetReservesUsdM: raisedTarget,
        quarterlyReserveGainTargetUsdM: (nextAgreement.quarterlyReserveGainTargetUsdM ?? 800) + 250,
      };
    }

    const notice = `Swap China (PBOC) tramo libre disponibilidad activado hasta Mes ${expiresMonth}: +${formatUsdM(swap.notionalUsdM)} en Reservas Brutas y cobertura de importaciones por +USD ${swap.monthlyImportShieldUsdM}M/mes${nextAgreement?.type === 'imf-facility' ? ' (el FMI endurece meta +USD 250M por escrutinio bilateral)' : ''}.`;
    const nextSwap: ChinaSwapFreeUseState = {
      ...swap,
      active: true,
      activatedMonth: current.month,
      expiresMonth,
      lastNotice: notice,
    };

    const updatedSnapshot = sanitizeSnapshot({
      ...current,
      activeSwapsUsdM: nextSwapsUsdM,
      chinaSwapFreeUse: nextSwap,
    });
    return { updatedSnapshot, updatedAgreement: nextAgreement, executed: true, notice };
  }

  if (action === 'expand') {
    if (!swap.active) {
      const notice = 'Activa primero el tramo base del Swap PBOC antes de solicitar una ampliación en RMB.';
      return {
        updatedSnapshot: sanitizeSnapshot({
          ...current,
          chinaSwapFreeUse: { ...swap, lastNotice: notice },
        }),
        updatedAgreement: activeAgreement,
        executed: false,
        notice,
      };
    }
    const expandedCount = swap.expandedTranches ?? 0;
    if (expandedCount >= 2) {
      const notice = 'Cupo máximo de ampliación RMB alcanzado (2/2 tramos adicionales con el PBOC).';
      return {
        updatedSnapshot: sanitizeSnapshot({
          ...current,
          chinaSwapFreeUse: { ...swap, lastNotice: notice },
        }),
        updatedAgreement: activeAgreement,
        executed: false,
        notice,
      };
    }
    if (current.credibility < 30) {
      const notice = `PBOC condicionó ampliar el tramo RMB a Credibilidad ≥ 30% (actual ${current.credibility}%).`;
      return {
        updatedSnapshot: sanitizeSnapshot({
          ...current,
          chinaSwapFreeUse: { ...swap, lastNotice: notice },
        }),
        updatedAgreement: activeAgreement,
        executed: false,
        notice,
      };
    }

    const expansionUsdM = 2000;
    const shieldBoostUsdM = 150;
    const nextNotional = swap.notionalUsdM + expansionUsdM;
    const nextShield = swap.monthlyImportShieldUsdM + shieldBoostUsdM;
    const nextSwapsUsdM = currentSwapsUsdM + expansionUsdM;
    const nextExpanded = expandedCount + 1;
    let nextAgreement = activeAgreement ? { ...activeAgreement } : null;
    if (nextAgreement && nextAgreement.type === 'imf-facility') {
      const raisedTarget = (nextAgreement.targetNetReservesUsdM ?? current.netReservesUsdM + 800) + 300;
      nextAgreement = {
        ...nextAgreement,
        targetNetReservesUsdM: raisedTarget,
        quarterlyReserveGainTargetUsdM: (nextAgreement.quarterlyReserveGainTargetUsdM ?? 800) + 300,
      };
    }

    const notice = `Ampliación Swap PBOC #${nextExpanded}/2 aprobada: +${formatUsdM(expansionUsdM)} en Reservas Brutas (total ${formatUsdM(nextNotional)}) y cobertura de importaciones sube a +USD ${nextShield}M/mes (+USD 30M/mes de interés)${nextAgreement?.type === 'imf-facility' ? ' · FMI eleva meta +USD 300M por exposición bilateral' : ''}.`;
    const nextSwap: ChinaSwapFreeUseState = {
      ...swap,
      notionalUsdM: nextNotional,
      monthlyImportShieldUsdM: nextShield,
      expandedTranches: nextExpanded,
      lastNotice: notice,
    };

    return {
      updatedSnapshot: sanitizeSnapshot({
        ...current,
        activeSwapsUsdM: nextSwapsUsdM,
        chinaSwapFreeUse: nextSwap,
      }),
      updatedAgreement: nextAgreement,
      executed: true,
      notice,
    };
  }

  if (action === 'renew') {
    if (!swap.active) {
      const notice = 'Activa primero el tramo de libre disponibilidad antes de renovarlo.';
      return {
        updatedSnapshot: sanitizeSnapshot({
          ...current,
          chinaSwapFreeUse: { ...swap, lastNotice: notice },
        }),
        updatedAgreement: activeAgreement,
        executed: false,
        notice,
      };
    }
    const expiresMonth = Math.max(current.month + 6, (swap.expiresMonth ?? current.month) + 6);
    const notice = `Renovación del Swap PBOC acordada hasta Mes ${expiresMonth} (renovación #${swap.renewalsCount + 1}): se sostiene cobertura de importaciones sin usar dólares líquidos.`;
    const nextSwap: ChinaSwapFreeUseState = {
      ...swap,
      expiresMonth,
      renewalsCount: swap.renewalsCount + 1,
      lastNotice: notice,
    };
    return {
      updatedSnapshot: sanitizeSnapshot({ ...current, chinaSwapFreeUse: nextSwap }),
      updatedAgreement: activeAgreement,
      executed: true,
      notice,
    };
  }

  // Repay
  if (!swap.active) {
    const notice = 'El tramo de libre disponibilidad PBOC no está activo actualmente.';
    return {
      updatedSnapshot: sanitizeSnapshot({
        ...current,
        chinaSwapFreeUse: { ...swap, lastNotice: notice },
      }),
      updatedAgreement: activeAgreement,
      executed: false,
      notice,
    };
  }
  const nextSwapsUsdM = Math.max(0, currentSwapsUsdM - swap.notionalUsdM);
  const notice = `Tramo libre disponibilidad PBOC cancelado: -${formatUsdM(swap.notionalUsdM)} en pasivos externos y +3 pts Credibilidad por desendeudamiento.`;
  const nextSwap: ChinaSwapFreeUseState = {
    ...swap,
    active: false,
    expiresMonth: null,
    notionalUsdM: 3500,
    monthlyImportShieldUsdM: 420,
    expandedTranches: 0,
    lastNotice: notice,
  };
  return {
    updatedSnapshot: sanitizeSnapshot({
      ...current,
      activeSwapsUsdM: nextSwapsUsdM,
      credibility: Math.min(100, current.credibility + 3),
      chinaSwapFreeUse: nextSwap,
    }),
    updatedAgreement: activeAgreement,
    executed: true,
    notice,
  };
}

export function toggleBilateralSmlBrazil(
  rawCurrent: MacroSnapshot,
  cepoLayers?: CepoLayers
): {
  updatedSnapshot: MacroSnapshot;
  executed: boolean;
  notice: string;
} {
  const current = sanitizeSnapshot(rawCurrent);
  const sml = normalizeSmlBrazilState(current.smlBrazil);
  const layers = cepoLayers ?? current.cepoLayers;

  if (!sml.active) {
    if (current.itcrm < 78) {
      const notice = `BCB Brasil postergó el Sistema SML: el atraso cambiario (ITCRM ${formatNumber(current.itcrm, 1)} < 78) desequilibra la compensación bilateral.`;
      return {
        updatedSnapshot: sanitizeSnapshot({
          ...current,
          smlBrazil: { ...sml, lastNotice: notice },
        }),
        executed: false,
        notice,
      };
    }
    if (layers.importQuotas && layers.financialDollarIntervention && current.fxGap > 120) {
      const notice = `SML Brasil bloqueado temporalmente: requiere reducir la brecha (< 120%) o destrabar cupos SIRA para operar compensación comercial.`;
      return {
        updatedSnapshot: sanitizeSnapshot({
          ...current,
          smlBrazil: { ...sml, lastNotice: notice },
        }),
        executed: false,
        notice,
      };
    }
    const notice = `Sistema SML con Brasil (BCB) activado: comercio bilateral en ARS/BRL ahorra +USD ${sml.monthlyUsdSavingsUsdM}M/mes y alivia -${sml.fxGapReliefPp.toFixed(1)} pp de brecha.`;
    return {
      updatedSnapshot: sanitizeSnapshot({
        ...current,
        sectors: {
          ...current.sectors,
          exporters: Math.min(100, current.sectors.exporters + 3),
        },
        smlBrazil: {
          ...sml,
          active: true,
          activatedMonth: current.month,
          lastNotice: notice,
        },
      }),
      executed: true,
      notice,
    };
  }

  const notice = 'Sistema SML con Brasil desactivado: el comercio bilateral vuelve a cursarse en dólares por el MULC.';
  return {
    updatedSnapshot: sanitizeSnapshot({
      ...current,
      smlBrazil: {
        ...sml,
        active: false,
        lastNotice: notice,
      },
    }),
    executed: true,
    notice,
  };
}

export function executeInvestorRoadshow(
  rawCurrent: MacroSnapshot,
  policy: PolicyDecision,
  speechTone: RoadshowSpeechTone = 'pragmatic-anchor'
): {
  updatedSnapshot: MacroSnapshot;
  executed: boolean;
  tone: 'positive' | 'negative' | null;
  notice: string;
  milestone: Milestone | null;
} {
  const current = sanitizeSnapshot(rawCurrent);
  const roadshow = normalizeInvestorRoadshowState(current.investorRoadshow);

  if (roadshow.cooldownMonthsRemaining > 0) {
    const notice = `Roadshow en enfriamiento: disponible nuevamente en ${roadshow.cooldownMonthsRemaining} mes(es).`;
    return {
      updatedSnapshot: sanitizeSnapshot({
        ...current,
        investorRoadshow: { ...roadshow, lastNotice: notice },
      }),
      executed: false,
      tone: null,
      notice,
      milestone: null,
    };
  }

  const tem = tnaToTem(resolveEffectivePassiveRateTna(policy, current));
  const positiveRealRate = tem >= current.remInflation3m;
  const zeroFiscalPrint = !policy.treasuryAssistance;
  const containedGap = current.fxGap < 45;
  const adequateReserves = current.netReservesUsdM > -3500;
  const solidActivity = current.activityIndex >= 93;
  const easingCepo = countActiveCepoLayers(policy.cepoLayers) <= 2;

  const toneLabel =
    speechTone === 'orthodox-hawk'
      ? 'Discurso Ortodoxo (Ancla Fiscal y Tasa Real)'
      : speechTone === 'pro-growth'
        ? 'Discurso Pro-Crecimiento y Apertura'
        : 'Discurso Pragmático de Consistencia';

  const fundamentalsScore =
    speechTone === 'pro-growth'
      ? (zeroFiscalPrint ? 1 : 0) +
        (containedGap ? 1 : 0) +
        (solidActivity ? 1 : 0) +
        (easingCepo || adequateReserves ? 1 : 0)
      : (positiveRealRate ? 1 : 0) +
        (zeroFiscalPrint ? 1 : 0) +
        (containedGap ? 1 : 0) +
        (adequateReserves ? 1 : 0);

  const speechBacked =
    speechTone === 'orthodox-hawk'
      ? fundamentalsScore >= 3 && zeroFiscalPrint
      : fundamentalsScore >= 3;

  const prevMarkets = current.capitalMarkets!;

  if (speechBacked) {
    const riskCompressionBps =
      speechTone === 'orthodox-hawk'
        ? fundamentalsScore === 4
          ? 215
          : 150
        : speechTone === 'pro-growth'
          ? fundamentalsScore === 4
            ? 165
            : 120
          : fundamentalsScore === 4
            ? 190
            : 135;
    const nextRiskBps = Math.max(320, prevMarkets.countryRiskBps - riskCompressionBps);
    const nextAl30d = computeAl30dParityFromCountryRisk(nextRiskBps);
    const nextGap = round1(safeClamp(current.fxGap - 2.4, 0.5, 280, current.fxGap));
    const ratingBonus =
      speechTone === 'orthodox-hawk'
        ? fundamentalsScore === 4
          ? 8
          : 6
        : speechTone === 'pro-growth'
          ? fundamentalsScore === 4
            ? 6
            : 4
          : fundamentalsScore === 4
            ? 7
            : 5;
    const voluntaryCreditReopened = nextRiskBps <= 1350 || fundamentalsScore === 4;
    const creditNote = voluntaryCreditReopened
      ? ' Se reabre el crédito externo voluntario para el Tesoro.'
      : '';
    const notice = `Roadshow Wall Street / Londres (${toneLabel}) exitoso: los fundamentos respaldan el mensaje y comprimen Riesgo País -${riskCompressionBps} pb (a ${nextRiskBps} pb), AL30D sube a USD ${nextAl30d.toFixed(1)}, brecha -2,4 pp y +${ratingBonus} pts ante S&P/Moody's.${creditNote}`;

    const nextRoadshow: InvestorRoadshowState = {
      lastExecutedMonth: current.month,
      cooldownMonthsRemaining: 6,
      countryRiskBonusBps: Math.min(280, roadshow.countryRiskBonusBps + riskCompressionBps),
      ratingScoreBonusPts: ratingBonus,
      lastOutcomeTone: 'positive',
      lastSpeechTone: speechTone,
      voluntaryCreditReopened,
      lastNotice: notice,
    };

    const updatedSnapshot = sanitizeSnapshot({
      ...current,
      fxGap: nextGap,
      financialFx: roundFx(current.officialFx * (1 + nextGap / 100)),
      credibility: Math.min(100, current.credibility + 4),
      sectors: {
        ...current.sectors,
        banks: Math.min(100, current.sectors.banks + 5),
      },
      investorRoadshow: nextRoadshow,
      capitalMarkets: {
        ...prevMarkets,
        countryRiskBps: nextRiskBps,
        countryRiskDeltaBps: prevMarkets.countryRiskDeltaBps - riskCompressionBps,
        al30dParityUsd: nextAl30d,
        al30dMonthlyChangePct: round1(
          ((nextAl30d - prevMarkets.al30dParityUsd) / Math.max(1, prevMarkets.al30dParityUsd)) * 100
        ),
      },
    });

    return {
      updatedSnapshot,
      executed: true,
      tone: 'positive',
      notice,
      milestone: createEventMilestone(
        `roadshow-win-m${current.month}`,
        'Roadshow Exitoso en Wall Street y Londres',
        notice,
        'positive',
        updatedSnapshot
      ),
    };
  }

  // Boomerang outcome if fundamentals contradict the chosen speech tone
  const riskJumpBps =
    speechTone === 'orthodox-hawk' ? 145 : speechTone === 'pro-growth' ? 95 : 120;
  const nextRiskBps = Math.min(3600, prevMarkets.countryRiskBps + riskJumpBps);
  const nextAl30d = computeAl30dParityFromCountryRisk(nextRiskBps);
  const nextGap = round1(safeClamp(current.fxGap + 2.0, 0.5, 280, current.fxGap));
  const notice = `Efecto Boomerang en Roadshow (${toneLabel}): los fondos de Nueva York/Londres cuestionaron la brecha (${formatNumber(current.fxGap, 1)}%) o la emisión monetaria frente al discurso. Riesgo País sube +${riskJumpBps} pb (a ${nextRiskBps} pb), -3 Credibilidad y -4 pts ante S&P/Moody's.`;

  const nextRoadshow: InvestorRoadshowState = {
    lastExecutedMonth: current.month,
    cooldownMonthsRemaining: 6,
    countryRiskBonusBps: Math.max(-160, roadshow.countryRiskBonusBps - riskJumpBps),
    ratingScoreBonusPts: -4,
    lastOutcomeTone: 'negative',
    lastSpeechTone: speechTone,
    voluntaryCreditReopened: false,
    lastNotice: notice,
  };

  const updatedSnapshot = sanitizeSnapshot({
    ...current,
    fxGap: nextGap,
    financialFx: roundFx(current.officialFx * (1 + nextGap / 100)),
    credibility: Math.max(0, current.credibility - 3),
    sectors: {
      ...current.sectors,
      banks: Math.max(0, current.sectors.banks - 4),
    },
    investorRoadshow: nextRoadshow,
    capitalMarkets: {
      ...prevMarkets,
      countryRiskBps: nextRiskBps,
      countryRiskDeltaBps: prevMarkets.countryRiskDeltaBps + riskJumpBps,
      al30dParityUsd: nextAl30d,
      al30dMonthlyChangePct: round1(
        ((nextAl30d - prevMarkets.al30dParityUsd) / Math.max(1, prevMarkets.al30dParityUsd)) * 100
      ),
    },
  });

  return {
    updatedSnapshot,
    executed: true,
    tone: 'negative',
    notice,
    milestone: createEventMilestone(
      `roadshow-boom-m${current.month}`,
      'Rechazo de Inversores en Roadshow',
      notice,
      'critical',
      updatedSnapshot
    ),
  };
}

export interface MultilateralCreditSpec {
  id: MultilateralInstitutionId;
  institutionName: string;
  programName: string;
  disbursementUsdM: number;
  monthlyServiceUsdM: number;
  countryRiskReliefBps: number;
  maxFxGapPct: number;
  minCredibility: number;
  forbidImportQuotas: boolean;
  requirementsSummary: string;
}

export const MULTILATERAL_CREDIT_CATALOG: Record<
  MultilateralInstitutionId,
  MultilateralCreditSpec
> = {
  bid: {
    id: 'bid',
    institutionName: 'BID',
    programName: 'Préstamo BID de Infraestructura y Exportaciones',
    disbursementUsdM: 1200,
    monthlyServiceUsdM: 24,
    countryRiskReliefBps: 35,
    maxFxGapPct: 60,
    minCredibility: 35,
    forbidImportQuotas: true,
    requirementsSummary: 'Sin cupos de importación SIRA, brecha FX ≤ 60% y Credibilidad ≥ 35%.',
  },
  'world-bank': {
    id: 'world-bank',
    institutionName: 'Banco Mundial',
    programName: 'Línea DPL Banco Mundial de Estabilidad Macro',
    disbursementUsdM: 1500,
    monthlyServiceUsdM: 28,
    countryRiskReliefBps: 45,
    maxFxGapPct: 45,
    minCredibility: 48,
    forbidImportQuotas: false,
    requirementsSummary: 'Brecha FX ≤ 45% y Credibilidad ≥ 48%.',
  },
  caf: {
    id: 'caf',
    institutionName: 'CAF',
    programName: 'Puente Financiero Regional CAF',
    disbursementUsdM: 900,
    monthlyServiceUsdM: 22,
    countryRiskReliefBps: 20,
    maxFxGapPct: 95,
    minCredibility: 28,
    forbidImportQuotas: false,
    requirementsSummary: 'Brecha FX ≤ 95% y Credibilidad ≥ 28%.',
  },
};

export function evaluateMultilateralEligibility(
  snapshot: MacroSnapshot,
  cepoLayers: CepoLayers,
  institutionId: MultilateralInstitutionId
): { eligible: boolean; alreadyDisbursed: boolean; reasons: string[] } {
  const spec = MULTILATERAL_CREDIT_CATALOG[institutionId];
  const state = normalizeMultilateralCreditsState(snapshot.multilateralCredits);
  const alreadyDisbursed = state.disbursedIds.includes(institutionId);
  const reasons: string[] = [];

  if (alreadyDisbursed) {
    reasons.push(`Desembolso de ${spec.institutionName} ya fue ejecutado en este mandato.`);
  }
  if (snapshot.fxGap > spec.maxFxGapPct) {
    reasons.push(`Brecha ${formatNumber(snapshot.fxGap, 1)}% supera el tope de ${spec.maxFxGapPct}%.`);
  }
  if (snapshot.credibility < spec.minCredibility) {
    reasons.push(`Credibilidad ${snapshot.credibility}% < ${spec.minCredibility}% exigido.`);
  }
  if (spec.forbidImportQuotas && cepoLayers.importQuotas) {
    reasons.push('Requiere levantar el cupo de importaciones (SIRA).');
  }

  return {
    eligible: reasons.length === 0,
    alreadyDisbursed,
    reasons,
  };
}

export function disburseMultilateralLoan(
  rawCurrent: MacroSnapshot,
  cepoLayers: CepoLayers,
  institutionId: MultilateralInstitutionId
): {
  updatedSnapshot: MacroSnapshot;
  executed: boolean;
  notice: string;
  milestone: Milestone | null;
} {
  const current = sanitizeSnapshot(rawCurrent);
  const spec = MULTILATERAL_CREDIT_CATALOG[institutionId];
  const eligibility = evaluateMultilateralEligibility(current, cepoLayers, institutionId);
  const state = normalizeMultilateralCreditsState(current.multilateralCredits);

  if (!eligibility.eligible) {
    const notice = `${spec.institutionName} no aprobado: ${eligibility.reasons.join(' ')}`;
    return {
      updatedSnapshot: sanitizeSnapshot({
        ...current,
        multilateralCredits: { ...state, lastNotice: notice },
      }),
      executed: false,
      notice,
      milestone: null,
    };
  }

  const nextNetReserves = Math.round(current.netReservesUsdM + spec.disbursementUsdM);
  const prevMarkets = current.capitalMarkets!;
  const nextRiskBps = Math.max(320, prevMarkets.countryRiskBps - spec.countryRiskReliefBps);
  const nextAl30d = computeAl30dParityFromCountryRisk(nextRiskBps);

  const notice = `Desembolso ${spec.institutionName} acreditado (+${formatUsdM(spec.disbursementUsdM)} en Reservas Netas, Riesgo País -${spec.countryRiskReliefBps} pb, servicio USD ${spec.monthlyServiceUsdM}M/mes).`;
  const nextState: MultilateralCreditState = {
    ...state,
    disbursedIds: [...state.disbursedIds, institutionId],
    totalDisbursedUsdM: state.totalDisbursedUsdM + spec.disbursementUsdM,
    monthlyDebtServiceUsdM: state.monthlyDebtServiceUsdM + spec.monthlyServiceUsdM,
    lastNotice: notice,
  };

  const updatedSnapshot = sanitizeSnapshot({
    ...current,
    netReservesUsdM: nextNetReserves,
    credibility: Math.min(100, current.credibility + 2),
    multilateralCredits: nextState,
    capitalMarkets: {
      ...prevMarkets,
      countryRiskBps: nextRiskBps,
      countryRiskDeltaBps: prevMarkets.countryRiskDeltaBps - spec.countryRiskReliefBps,
      al30dParityUsd: nextAl30d,
    },
  });

  return {
    updatedSnapshot,
    executed: true,
    notice,
    milestone: createEventMilestone(
      `multilateral-${institutionId}-m${current.month}`,
      `Desembolso ${spec.institutionName} (+${formatUsdM(spec.disbursementUsdM)})`,
      notice,
      'positive',
      updatedSnapshot
    ),
  };
}

export function requestProactiveImfAdvance(
  rawCurrent: MacroSnapshot,
  agreement: LiquidityAgreement | null
): {
  updatedSnapshot: MacroSnapshot;
  updatedAgreement: LiquidityAgreement | null;
  executed: boolean;
  notice: string;
  milestone: Milestone | null;
} {
  const current = sanitizeSnapshot(rawCurrent);
  if (!agreement || agreement.type !== 'imf-facility') {
    const notice = 'Requiere un Programa FMI vigente para negociar adelantamiento de desembolsos.';
    return {
      updatedSnapshot: current,
      updatedAgreement: agreement,
      executed: false,
      notice,
      milestone: null,
    };
  }
  if ((agreement.advanceDisbursementsUsed ?? 0) >= 1) {
    const notice = 'Ya utilizaste el adelantamiento extraordinario de desembolsos en este programa.';
    return {
      updatedSnapshot: current,
      updatedAgreement: agreement,
      executed: false,
      notice,
      milestone: null,
    };
  }
  if (agreement.treasuryEmittedThisQuarter) {
    const notice =
      'El staff del FMI rechazó el adelantamiento: se registró emisión al Tesoro en el trimestre.';
    return {
      updatedSnapshot: current,
      updatedAgreement: agreement,
      executed: false,
      notice,
      milestone: null,
    };
  }
  if ((current.temporalCash?.statisticalFog?.imfReviewsFrozenTurns ?? 0) > 0) {
    const frozenTurns = current.temporalCash?.statisticalFog?.imfReviewsFrozenTurns ?? 0;
    const notice = `El FMI congeló las revisiones y desembolsos por ${frozenTurns} meses tras la filtración de la intervención metodológica del INDEC.`;
    return {
      updatedSnapshot: current,
      updatedAgreement: agreement,
      executed: false,
      notice,
      milestone: null,
    };
  }
  if (current.credibility < 45) {
    const notice = `El Directorio del FMI exige Credibilidad ≥ 45% para adelantar giros (actual ${current.credibility}%).`;
    return {
      updatedSnapshot: current,
      updatedAgreement: agreement,
      executed: false,
      notice,
      milestone: null,
    };
  }

  const advanceUsdM = 1100;
  const nextNetReserves = Math.round(current.netReservesUsdM + advanceUsdM);
  const nextGainTarget = (agreement.quarterlyReserveGainTargetUsdM ?? 800) + 950;
  const nextTargetReserves = nextNetReserves + nextGainTarget;
  const nextAgreement: LiquidityAgreement = {
    ...agreement,
    advanceDisbursementsUsed: (agreement.advanceDisbursementsUsed ?? 0) + 1,
    quarterlyReserveGainTargetUsdM: nextGainTarget,
    targetNetReservesUsdM: nextTargetReserves,
    requirePositiveRealRate: true,
    correctivePlanTurnsRemaining: 2,
    correctiveTargetSummary:
      'Compromiso por adelantamiento anticipado (2 turnos): cero emisión y tasa real positiva.',
    targetDescription: `Auditoría Mes ${agreement.targetMonth} (Adelanto FMI): acumular +USD ${nextGainTarget.toLocaleString('es-AR')}M netos (meta: ${formatUsdM(nextTargetReserves)}) y tasa real positiva.`,
  };

  const notice = `Mesa FMI: adelantamiento anticipado de +${formatUsdM(advanceUsdM)} acreditado en Reservas Netas. La próxima meta trimestral sube a +USD ${nextGainTarget.toLocaleString('es-AR')}M netos con tasa real positiva.`;
  const updatedSnapshot = sanitizeSnapshot({
    ...current,
    netReservesUsdM: nextNetReserves,
    sectors: {
      ...current.sectors,
      economyMinistry: Math.min(100, current.sectors.economyMinistry + 4),
    },
  });

  return {
    updatedSnapshot,
    updatedAgreement: nextAgreement,
    executed: true,
    notice,
    milestone: createEventMilestone(
      `imf-advance-m${current.month}`,
      'Adelantamiento de Desembolsos FMI',
      notice,
      'positive',
      updatedSnapshot
    ),
  };
}

// ============================================================================
// ETAPA 5: Bimonetarismo, Microestructura de Deuda (CER / Recompra),
// Frente Sindical y Tarifas, Estrés Bancario y Operaciones con Oro del BCRA
// ============================================================================

export function normalizeCerIssuanceSharePct(value: number | undefined): CerIssuanceSharePct {
  if (value === 0 || value === 25 || value === 50 || value === 75 || value === 100) {
    return value;
  }
  return 0;
}

export function normalizeUtilityTariffPace(
  value: UtilityTariffPace | undefined
): UtilityTariffPace {
  if (value === 'freeze' || value === 'gradual' || value === 'sinceramiento') {
    return value;
  }
  return 'gradual';
}

export function createInitialBimonetarismState(): BimonetarismState {
  return {
    currencyCompetitionEnabled: false,
    usdCreditNonExportersEnabled: false,
    mattressUsdInflowTotalUsdM: 0,
    lastMonthUsdFlowUsdM: 0,
    usdDepositRunExposurePct: 12,
    lastNotice: null,
  };
}

export function normalizeBimonetarismState(
  raw: BimonetarismState | undefined
): BimonetarismState {
  const base = createInitialBimonetarismState();
  if (!raw) return base;
  return {
    currencyCompetitionEnabled: Boolean(raw.currencyCompetitionEnabled),
    usdCreditNonExportersEnabled:
      Boolean(raw.currencyCompetitionEnabled) && Boolean(raw.usdCreditNonExportersEnabled),
    mattressUsdInflowTotalUsdM: Math.round(
      safeClamp(raw.mattressUsdInflowTotalUsdM, -10000, 40000, 0)
    ),
    lastMonthUsdFlowUsdM: Math.round(safeClamp(raw.lastMonthUsdFlowUsdM, -5000, 5000, 0)),
    usdDepositRunExposurePct: Math.round(safeClamp(raw.usdDepositRunExposurePct, 5, 95, 12)),
    lastNotice: typeof raw.lastNotice === 'string' ? raw.lastNotice : null,
  };
}

export function evaluateBimonetarismTurn(
  prev: BimonetarismState,
  params: {
    currencyCompetitionEnabled: boolean;
    usdCreditNonExportersEnabled: boolean;
    monthlyInflation: number;
    credibility: number;
    netReservesDeltaUsdM: number;
    fxGap: number;
    activeBlackSwanId: BlackSwanEventId | null;
    bankRunActive: boolean;
  }
): {
  nextState: BimonetarismState;
  usdEncajeFlowUsdM: number;
  netReservesFlowUsdM: number;
  activityDeltaPts: number;
  fxGapDeltaPp: number;
  banksDeltaPts: number;
  credibilityDeltaPts: number;
} {
  const enabled = Boolean(params.currencyCompetitionEnabled);
  const nonExporters = enabled && Boolean(params.usdCreditNonExportersEnabled);

  if (!enabled) {
    return {
      nextState: {
        ...prev,
        currencyCompetitionEnabled: false,
        usdCreditNonExportersEnabled: false,
        lastMonthUsdFlowUsdM: 0,
        usdDepositRunExposurePct: 12,
        lastNotice: null,
      },
      usdEncajeFlowUsdM: 0,
      netReservesFlowUsdM: 0,
      activityDeltaPts: 0,
      fxGapDeltaPp: 0,
      banksDeltaPts: 0,
      credibilityDeltaPts: 0,
    };
  }

  const baseExposure =
    26 +
    (nonExporters ? 20 : 0) +
    (params.fxGap > 30 ? 12 : 0) +
    (params.credibility < 40 ? 10 : 0);
  const usdDepositRunExposurePct = Math.round(safeClamp(baseExposure, 15, 88, 28));

  const shockRegime =
    params.bankRunActive ||
    params.netReservesDeltaUsdM <= -1000 ||
    params.credibility < 35 ||
    params.activeBlackSwanId === 'super-dollar-fed' ||
    params.activeBlackSwanId === 'brazil-devaluation';

  if (shockRegime) {
    const amplifier = nonExporters ? 1.55 : 1.0;
    const usdEncajeFlowUsdM = -Math.round((240 + (usdDepositRunExposurePct - 20) * 5) * amplifier);
    const netReservesFlowUsdM = -Math.round(130 * amplifier);
    const fxGapDeltaPp = round1(2.2 * amplifier);
    const banksDeltaPts = nonExporters ? -7 : -4;
    const activityDeltaPts = round2(-0.35 * amplifier);
    const notice = nonExporters
      ? `Bimonetarismo bajo shock: salida de USD ${Math.abs(usdEncajeFlowUsdM).toLocaleString('es-AR')}M en depósitos por descalce de crédito USD a no exportadores (+${formatNumber(fxGapDeltaPp, 1)} pp brecha).`
      : `Bimonetarismo bajo shock: mayor exposición a retiros en moneda extranjera (-USD ${Math.abs(usdEncajeFlowUsdM).toLocaleString('es-AR')}M en encajes USD).`;
    return {
      nextState: {
        currencyCompetitionEnabled: true,
        usdCreditNonExportersEnabled: nonExporters,
        mattressUsdInflowTotalUsdM: Math.round(
          prev.mattressUsdInflowTotalUsdM + usdEncajeFlowUsdM
        ),
        lastMonthUsdFlowUsdM: usdEncajeFlowUsdM,
        usdDepositRunExposurePct,
        lastNotice: notice,
      },
      usdEncajeFlowUsdM,
      netReservesFlowUsdM,
      activityDeltaPts,
      fxGapDeltaPp,
      banksDeltaPts,
      credibilityDeltaPts: -1,
    };
  }

  const stabilityRegime =
    params.monthlyInflation <= 4.8 && params.credibility >= 52 && params.fxGap <= 28;

  if (stabilityRegime) {
    const credBonus = Math.max(0, (params.credibility - 50) * 4);
    const creditMultiplier = nonExporters ? 1.35 : 1.0;
    const usdEncajeFlowUsdM = Math.round((200 + credBonus) * creditMultiplier);
    const netReservesFlowUsdM = Math.round(usdEncajeFlowUsdM * 0.45);
    const activityDeltaPts = nonExporters ? 0.65 : 0.35;
    const fxGapDeltaPp = nonExporters ? -2.2 : -1.4;
    const notice = `Remonetización endógena en USD: ingresaron +USD ${usdEncajeFlowUsdM.toLocaleString('es-AR')}M del colchón al sistema sin emisión de pesos (+${formatNumber(activityDeltaPts, 2)} actividad).`;
    return {
      nextState: {
        currencyCompetitionEnabled: true,
        usdCreditNonExportersEnabled: nonExporters,
        mattressUsdInflowTotalUsdM: Math.round(
          prev.mattressUsdInflowTotalUsdM + usdEncajeFlowUsdM
        ),
        lastMonthUsdFlowUsdM: usdEncajeFlowUsdM,
        usdDepositRunExposurePct,
        lastNotice: notice,
      },
      usdEncajeFlowUsdM,
      netReservesFlowUsdM,
      activityDeltaPts,
      fxGapDeltaPp,
      banksDeltaPts: 2,
      credibilityDeltaPts: 1,
    };
  }

  const neutralFlowUsdM = nonExporters ? 60 : 35;
  return {
    nextState: {
      currencyCompetitionEnabled: true,
      usdCreditNonExportersEnabled: nonExporters,
      mattressUsdInflowTotalUsdM: Math.round(prev.mattressUsdInflowTotalUsdM + neutralFlowUsdM),
      lastMonthUsdFlowUsdM: neutralFlowUsdM,
      usdDepositRunExposurePct,
      lastNotice:
        'Competencia de monedas activa: flujo moderado a la espera de menor inflación (≤ 4,8%) y mayor credibilidad (≥ 52%).',
    },
    usdEncajeFlowUsdM: neutralFlowUsdM,
    netReservesFlowUsdM: Math.round(neutralFlowUsdM * 0.3),
    activityDeltaPts: 0.1,
    fxGapDeltaPp: -0.3,
    banksDeltaPts: 0,
    credibilityDeltaPts: 0,
  };
}

export function createInitialDebtMicrostructureState(): DebtMicrostructureState {
  return {
    cerIssuanceSharePct: 0,
    fixedIssuanceSharePct: 100,
    lastMonthInterestDeltaTrn: 0,
    lastMonthCerIndexationTrn: 0,
    sovereignBuybackTotalUsdM: 0,
    sovereignFaceValueRetiredUsdM: 0,
    lastBuybackNotice: null,
  };
}

export function normalizeDebtMicrostructureState(
  raw: DebtMicrostructureState | undefined
): DebtMicrostructureState {
  const base = createInitialDebtMicrostructureState();
  if (!raw) return base;
  const cerShare = normalizeCerIssuanceSharePct(raw.cerIssuanceSharePct);
  return {
    cerIssuanceSharePct: cerShare,
    fixedIssuanceSharePct: 100 - cerShare,
    lastMonthInterestDeltaTrn: round2(safeClamp(raw.lastMonthInterestDeltaTrn, -25, 25, 0)),
    lastMonthCerIndexationTrn: round2(safeClamp(raw.lastMonthCerIndexationTrn, 0, 50, 0)),
    sovereignBuybackTotalUsdM: Math.max(0, Math.round(safeFinite(raw.sovereignBuybackTotalUsdM, 0))),
    sovereignFaceValueRetiredUsdM: Math.max(
      0,
      Math.round(safeFinite(raw.sovereignFaceValueRetiredUsdM, 0))
    ),
    lastBuybackNotice: typeof raw.lastBuybackNotice === 'string' ? raw.lastBuybackNotice : null,
  };
}

export function evaluateCerVsFixedTurn(
  cerSharePct: CerIssuanceSharePct,
  remuneratedLiabilitiesTrn: number,
  currentMonthlyInf: number,
  nextMonthlyInf: number,
  policyTem: number
): {
  interestDeltaTrn: number;
  cerIndexationTrn: number;
} {
  const cerRatio = normalizeCerIssuanceSharePct(cerSharePct) / 100;
  if (cerRatio <= 0 || remuneratedLiabilitiesTrn <= 0) {
    return { interestDeltaTrn: 0, cerIndexationTrn: 0 };
  }

  const infChangePp = nextMonthlyInf - currentMonthlyInf;
  if (infChangePp <= 0.15) {
    const rateAdvantagePp = Math.max(
      0.25,
      policyTem - nextMonthlyInf + Math.abs(Math.min(0, infChangePp)) * 0.6
    );
    const savingsTrn = -round2(
      safeClamp(remuneratedLiabilitiesTrn * cerRatio * (rateAdvantagePp / 100) * 0.55, 0, 4.5, 0)
    );
    return {
      interestDeltaTrn: savingsTrn,
      cerIndexationTrn: 0,
    };
  }

  const cerIndexationTrn = round2(
    safeClamp(remuneratedLiabilitiesTrn * cerRatio * (infChangePp / 100) * 1.15, 0.02, 12.0, 0.05)
  );
  const extraInterestTrn = round2(cerIndexationTrn * 0.35);
  return {
    interestDeltaTrn: extraInterestTrn,
    cerIndexationTrn,
  };
}

export function executeSovereignBondBuyback(
  rawCurrent: MacroSnapshot,
  amountUsdM: number,
  source: SovereignBuybackSource
): {
  updatedSnapshot: MacroSnapshot;
  executed: boolean;
  notice: string;
  milestone: Milestone | null;
} {
  const current = sanitizeSnapshot(rawCurrent);
  const safeAmountUsdM = Math.round(safeClamp(amountUsdM, 100, 1500, 300));
  const treasuryBuffer = current.treasuryFxBufferUsdM ?? 0;

  if (source === 'treasury-surplus' && treasuryBuffer < safeAmountUsdM) {
    const notice = `Fondo de Superávit Fiscal insuficiente (${formatUsdM(treasuryBuffer)} disponibles vs. ${formatUsdM(safeAmountUsdM)} requeridos).`;
    return {
      updatedSnapshot: sanitizeSnapshot({
        ...current,
        debtMicrostructure: {
          ...normalizeDebtMicrostructureState(current.debtMicrostructure),
          lastBuybackNotice: notice,
        },
      }),
      executed: false,
      notice,
      milestone: null,
    };
  }

  if (source === 'reserves' && current.netReservesUsdM < Math.max(500, safeAmountUsdM)) {
    const notice = `Reservas Netas insuficientes (${formatUsdM(current.netReservesUsdM)}): se requieren al menos ${formatUsdM(Math.max(500, safeAmountUsdM))} para recomprar deuda soberana sin usar encajes.`;
    return {
      updatedSnapshot: sanitizeSnapshot({
        ...current,
        debtMicrostructure: {
          ...normalizeDebtMicrostructureState(current.debtMicrostructure),
          lastBuybackNotice: notice,
        },
      }),
      executed: false,
      notice,
      milestone: null,
    };
  }

  const prevMarkets = current.capitalMarkets!;
  const parityUsd = safeClamp(prevMarkets.al30dParityUsd, 22, 98, 52);
  const faceValueRetiredUsdM = Math.round(safeAmountUsdM / (parityUsd / 100));
  const discountGainUsdM = Math.max(0, faceValueRetiredUsdM - safeAmountUsdM);
  const riskCompressionBps = Math.round(
    safeClamp((safeAmountUsdM / 300) * 44 * (100 / Math.max(35, parityUsd)), 25, 135, 48)
  );
  const nextRiskBps = Math.max(260, prevMarkets.countryRiskBps - riskCompressionBps);
  const nextAl30d = computeAl30dParityFromCountryRisk(nextRiskBps);
  const credBoost = safeAmountUsdM >= 600 ? 3 : 2;
  const sourceLabel =
    source === 'treasury-surplus' ? 'Superávit del Tesoro' : 'Reservas Netas BCRA';

  const prevMicro = normalizeDebtMicrostructureState(current.debtMicrostructure);
  const notice = `Recompra Soberana (${sourceLabel}): se destinaron ${formatUsdM(safeAmountUsdM)} a paridad USD ${formatNumber(parityUsd, 1)}, retirando ${formatUsdM(faceValueRetiredUsdM)} de valor nominal (quita ganada ${formatUsdM(discountGainUsdM)}). Riesgo País baja -${riskCompressionBps} pb (a ${nextRiskBps} pb).`;

  const updatedSnapshot = sanitizeSnapshot({
    ...current,
    treasuryFxBufferUsdM:
      source === 'treasury-surplus'
        ? Math.max(0, treasuryBuffer - safeAmountUsdM)
        : treasuryBuffer,
    netReservesUsdM:
      source === 'reserves'
        ? Math.round(current.netReservesUsdM - safeAmountUsdM)
        : current.netReservesUsdM,
    credibility: Math.min(100, current.credibility + credBoost),
    sectors: {
      ...current.sectors,
      banks: Math.min(100, current.sectors.banks + 2),
      economyMinistry: Math.min(100, current.sectors.economyMinistry + 2),
    },
    debtMicrostructure: {
      ...prevMicro,
      sovereignBuybackTotalUsdM: prevMicro.sovereignBuybackTotalUsdM + safeAmountUsdM,
      sovereignFaceValueRetiredUsdM:
        prevMicro.sovereignFaceValueRetiredUsdM + faceValueRetiredUsdM,
      lastBuybackNotice: notice,
    },
    capitalMarkets: {
      ...prevMarkets,
      countryRiskBps: nextRiskBps,
      countryRiskDeltaBps: prevMarkets.countryRiskDeltaBps - riskCompressionBps,
      al30dParityUsd: nextAl30d,
      al30dMonthlyChangePct: round1(
        ((nextAl30d - prevMarkets.al30dParityUsd) / Math.max(1, prevMarkets.al30dParityUsd)) * 100
      ),
    },
  });

  return {
    updatedSnapshot,
    executed: true,
    notice,
    milestone: createEventMilestone(
      `sovereign-buyback-m${current.month}-${safeAmountUsdM}`,
      `Recompra Soberana bajo la par (-${riskCompressionBps} pb)`,
      notice,
      'positive',
      updatedSnapshot
    ),
  };
}

export function createInitialUnionTariffState(initialMonthlyInf = 4.5): UnionTariffState {
  const wageFrequency: WageNegotiationFrequency =
    initialMonthlyInf >= 8.5 ? 'monthly' : initialMonthlyInf >= 5.5 ? 'bimonthly' : 'quarterly';
  const wageInertiaPp =
    wageFrequency === 'monthly' ? 0.85 : wageFrequency === 'bimonthly' ? 0.35 : 0;
  return {
    realWageIndex: 96.0,
    wageFrequency,
    highInflationStreak: initialMonthlyInf >= 6 ? 2 : 0,
    wageInertiaPp,
    utilityTariffPace: 'gradual',
    tariffCostCoveragePct: 58,
    monthlySubsidyCostTrn: 0.48,
    unionTension: 44,
    lastNotice: null,
  };
}

export function normalizeUnionTariffState(
  raw: UnionTariffState | undefined,
  fallbackMonthlyInf = 4.5
): UnionTariffState {
  const base = createInitialUnionTariffState(fallbackMonthlyInf);
  if (!raw) return base;
  const wageFrequency: WageNegotiationFrequency =
    raw.wageFrequency === 'quarterly' ||
    raw.wageFrequency === 'bimonthly' ||
    raw.wageFrequency === 'monthly'
      ? raw.wageFrequency
      : base.wageFrequency;
  return {
    realWageIndex: round1(safeClamp(raw.realWageIndex, 55, 130, 96)),
    wageFrequency,
    highInflationStreak: Math.max(0, Math.round(safeFinite(raw.highInflationStreak, 0))),
    wageInertiaPp: round2(safeClamp(raw.wageInertiaPp, 0, 2.0, 0)),
    utilityTariffPace: normalizeUtilityTariffPace(raw.utilityTariffPace),
    tariffCostCoveragePct: Math.round(safeClamp(raw.tariffCostCoveragePct, 15, 100, 58)),
    monthlySubsidyCostTrn: round2(safeClamp(raw.monthlySubsidyCostTrn, 0.02, 3.0, 0.48)),
    unionTension: Math.round(safeClamp(raw.unionTension, 5, 100, 44)),
    lastNotice: typeof raw.lastNotice === 'string' ? raw.lastNotice : null,
  };
}

export function evaluateUnionAndTariffsTurn(
  prev: UnionTariffState,
  params: {
    utilityTariffPace: UtilityTariffPace;
    currentMonthlyInf: number;
    projectedMonthlyInf: number;
    activityIndex: number;
  }
): {
  nextState: UnionTariffState;
  tariffCpiDeltaPp: number;
  wageInertiaPp: number;
  fiscalSubsidyDeltaTrn: number;
  activityDeltaPts: number;
  ministryDelta: number;
  politicalTensionDelta: number;
} {
  const pace = normalizeUtilityTariffPace(params.utilityTariffPace);

  let tariffCpiDeltaPp = 0;
  let coverageDelta = 0;
  let unionTensionTariffDelta = 0;
  let ministryDelta = 0;
  let wageTariffDrag = 0;

  if (pace === 'freeze') {
    tariffCpiDeltaPp = -0.45;
    coverageDelta = -5;
    unionTensionTariffDelta = -4;
    ministryDelta = -2;
    wageTariffDrag = 0.25;
  } else if (pace === 'sinceramiento') {
    tariffCpiDeltaPp = 0.85;
    coverageDelta = 12;
    unionTensionTariffDelta = 8;
    ministryDelta = 3;
    wageTariffDrag = -0.75;
  } else {
    tariffCpiDeltaPp = 0.15;
    coverageDelta = 4;
    unionTensionTariffDelta = 1;
    ministryDelta = 1;
    wageTariffDrag = -0.1;
  }

  const nextCoveragePct = Math.round(safeClamp(prev.tariffCostCoveragePct + coverageDelta, 20, 100, 58));
  const nextMonthlySubsidyCostTrn = round2(Math.max(0.05, (100 - nextCoveragePct) * 0.0115));
  const fiscalSubsidyDeltaTrn = round2(nextMonthlySubsidyCostTrn - 0.45);

  const highInfNow = params.currentMonthlyInf >= 6.0 || params.projectedMonthlyInf >= 6.5;
  const lowInfNow = params.currentMonthlyInf <= 3.8 && params.projectedMonthlyInf <= 4.0;
  const nextStreak = highInfNow
    ? Math.min(12, prev.highInflationStreak + 1)
    : lowInfNow
      ? Math.max(0, prev.highInflationStreak - 1)
      : prev.highInflationStreak;

  let nextWageFrequency: WageNegotiationFrequency = 'quarterly';
  let wageInertiaPp = 0;
  if (nextStreak >= 3 || params.currentMonthlyInf >= 9.0) {
    nextWageFrequency = 'monthly';
    wageInertiaPp = 0.85;
  } else if (nextStreak >= 1 || params.currentMonthlyInf >= 5.5) {
    nextWageFrequency = 'bimonthly';
    wageInertiaPp = 0.35;
  }

  const wageInflationImpact =
    params.projectedMonthlyInf <= 3.5
      ? 0.55
      : params.projectedMonthlyInf <= 5.5
        ? -0.1
        : -Math.min(1.6, (params.projectedMonthlyInf - 5.0) * 0.22);
  const wageActivityImpact = params.activityIndex >= 97 ? 0.3 : params.activityIndex < 92 ? -0.4 : 0;
  const nextRealWageIndex = round1(
    safeClamp(prev.realWageIndex + wageInflationImpact + wageActivityImpact + wageTariffDrag, 65, 120, 96)
  );

  const wageTensionDelta = nextRealWageIndex < 92 ? 4 : nextRealWageIndex >= 98 ? -3 : 0;
  const activityTensionDelta = params.activityIndex < 93 ? 3 : params.activityIndex >= 98 ? -2 : 0;
  const nextUnionTension = Math.round(
    safeClamp(
      prev.unionTension + unionTensionTariffDelta + wageTensionDelta + activityTensionDelta,
      10,
      100,
      44
    )
  );

  const activityDeltaPts = nextUnionTension >= 78 ? -0.35 : 0;
  const politicalTensionDelta = nextUnionTension >= 75 ? 5 : nextUnionTension <= 32 ? -2 : 0;

  const freqLabel =
    nextWageFrequency === 'monthly'
      ? 'mensuales (+0,85 pp inercia)'
      : nextWageFrequency === 'bimonthly'
        ? 'bimestrales (+0,35 pp inercia)'
        : 'trimestrales (ancladas)';
  const paceLabel =
    pace === 'freeze'
      ? `Tarifas congeladas (-0,45 pp IPC · subsidios $${formatNumber(nextMonthlySubsidyCostTrn, 2)} B/mes)`
      : pace === 'sinceramiento'
        ? `Sinceramiento tarifario (+0,85 pp IPC · cobertura ${nextCoveragePct}% · alivio fiscal)`
        : `Ajuste tarifario gradual (cobertura ${nextCoveragePct}%)`;

  return {
    nextState: {
      realWageIndex: nextRealWageIndex,
      wageFrequency: nextWageFrequency,
      highInflationStreak: nextStreak,
      wageInertiaPp,
      utilityTariffPace: pace,
      tariffCostCoveragePct: nextCoveragePct,
      monthlySubsidyCostTrn: nextMonthlySubsidyCostTrn,
      unionTension: nextUnionTension,
      lastNotice: `CGT/CTA con paritarias ${freqLabel} · ${paceLabel}.`,
    },
    tariffCpiDeltaPp,
    wageInertiaPp,
    fiscalSubsidyDeltaTrn,
    activityDeltaPts,
    ministryDelta,
    politicalTensionDelta,
  };
}

export function createBankingStressEvent(
  month: number,
  params: {
    realRateDiffPct: number;
    al30dParityUsd: number;
    banksHealth: number;
  }
): BankingStressEvent {
  const bankNames = ['Banco Regional del Plata', 'Banco Industrial Federal', 'Banco Mercantil Sur'];
  const bankName = bankNames[Math.abs(month) % bankNames.length];
  const triggerReason =
    params.al30dParityUsd <= 40
      ? `fuerte caída en la valuación mark-to-market de bonos soberanos (AL30D en USD ${formatNumber(params.al30dParityUsd, 1)})`
      : params.realRateDiffPct >= 6
        ? `tasas reales extremas (+${formatNumber(params.realRateDiffPct, 1)} pp/mes) que dispararon la morosidad corporativa`
        : `deterioro de liquidez en el sistema financiero (salud bancaria en ${params.banksHealth}%)`;
  const liquidityShortfallTrn = round2(safeClamp(1.4 + (100 - params.banksHealth) * 0.015, 1.2, 2.8, 1.8));
  return {
    id: `banking-stress-m${month}`,
    month,
    dateLabel: formatMandateDate(month),
    bankName,
    title: `Estrés Bancario y Efecto Contagio: ${bankName}`,
    description: `${bankName} (entidad mediana con 4,8% de los depósitos) sufre un descalce crítico por ${triggerReason}. Los retiros interbancarios amenazan con contagiar al resto de la plaza si el BCRA no actúa hoy.`,
    triggerReason,
    liquidityShortfallTrn,
  };
}

export function maybeTriggerBankingStressEvent(
  nextMonth: number,
  metrics: {
    realRateDiffPct: number;
    policyRateTna: number;
    banksHealth: number;
    al30dParityUsd: number;
    netReservesUsdM: number;
  },
  opts?: {
    isPreview?: boolean;
    forcedBankingStress?: boolean;
    disableRandomBankingStress?: boolean;
    bankingStressRandomFn?: () => number;
  }
): BankingStressEvent | null {
  if (opts?.isPreview) return null;
  if (opts?.forcedBankingStress) {
    return createBankingStressEvent(nextMonth, metrics);
  }
  if (opts?.disableRandomBankingStress || nextMonth < 4) return null;

  const extremeRealRate = metrics.realRateDiffPct >= 6.5;
  const bondValuationCrash = metrics.al30dParityUsd <= 36 && metrics.banksHealth <= 40;
  const acuteBankFragility = metrics.banksHealth <= 25 && metrics.policyRateTna >= 110;

  if (!extremeRealRate && !bondValuationCrash && !acuteBankFragility) {
    return null;
  }

  const roll = (opts?.bankingStressRandomFn ?? Math.random)();
  const probability = bondValuationCrash && extremeRealRate ? 0.5 : 0.32;
  if (roll <= probability) {
    return createBankingStressEvent(nextMonth, metrics);
  }
  return null;
}

export function resolveBankingStressEvent(
  rawCurrent: MacroSnapshot,
  choice: BankingStressChoice
): {
  updatedSnapshot: MacroSnapshot;
  notice: string;
  milestone: Milestone;
} {
  const current = sanitizeSnapshot(rawCurrent);
  const event = current.pendingBankingStress ?? createBankingStressEvent(current.month, {
    realRateDiffPct: round2(current.policyRateTem - current.remInflation3m),
    al30dParityUsd: current.capitalMarkets?.al30dParityUsd ?? 48,
    banksHealth: current.sectors.banks,
  });

  if (choice === 'rediscounts') {
    const emissionTrn = event.liquidityShortfallTrn;
    const nextBase = round2(current.monetaryBaseTrn + emissionTrn);
    const nextGap = round1(safeClamp(current.fxGap + 4.2, 0.5, 280, current.fxGap));
    const notice = `Redescuentos BCRA a ${event.bankName}: se emitieron +$${formatNumber(emissionTrn, 2)} B de Base Monetaria. Se contuvo el contagio (+14 Bancos), pero suben la brecha (+4,2 pp) y las expectativas REM (+0,9 pp).`;
    const updatedSnapshot = sanitizeSnapshot({
      ...current,
      monetaryBaseTrn: nextBase,
      totalMonetaryStockTrn: round2(nextBase + current.remuneratedLiabilitiesTrn),
      fxGap: nextGap,
      financialFx: roundFx(current.officialFx * (1 + nextGap / 100)),
      remInflation3m: round1(current.remInflation3m + 0.9),
      credibility: Math.max(0, current.credibility - 4),
      sectors: {
        ...current.sectors,
        banks: Math.min(100, current.sectors.banks + 14),
      },
      pendingBankingStress: null,
      lastBankingStressNotice: notice,
    });
    return {
      updatedSnapshot,
      notice,
      milestone: createEventMilestone(
        `banking-stress-rediscounts-m${current.month}`,
        'Estrés Bancario: Asistencia por Redescuentos',
        notice,
        'political',
        updatedSnapshot
      ),
    };
  }

  if (choice === 'private-rescue') {
    const nextGap = round1(safeClamp(current.fxGap + 1.0, 0.5, 280, current.fxGap));
    const notice = `Rescate Privado ADEBA/ABA para ${event.bankName}: pool de bancos líderes absorbió la cartera sin emisión de pesos (+8 Bancos, +3 Credibilidad, -USD 150M ventanilla de liquidez).`;
    const updatedSnapshot = sanitizeSnapshot({
      ...current,
      netReservesUsdM: Math.round(current.netReservesUsdM - 150),
      fxGap: nextGap,
      financialFx: roundFx(current.officialFx * (1 + nextGap / 100)),
      activityIndex: round1(Math.max(62, current.activityIndex - 0.4)),
      credibility: Math.min(100, current.credibility + 3),
      sectors: {
        ...current.sectors,
        banks: Math.min(100, current.sectors.banks + 8),
      },
      pendingBankingStress: null,
      lastBankingStressNotice: notice,
    });
    return {
      updatedSnapshot,
      notice,
      milestone: createEventMilestone(
        `banking-stress-private-m${current.month}`,
        'Estrés Bancario: Rescate ADEBA/ABA',
        notice,
        'positive',
        updatedSnapshot
      ),
    };
  }

  const nextGap = round1(safeClamp(current.fxGap + 6.5, 0.5, 280, current.fxGap));
  const credDelta = current.credibility >= 45 ? 4 : -2;
  const notice = `Intervención y Liquidación de ${event.bankName}: cero emisión monetaria (${credDelta >= 0 ? `+${credDelta}` : credDelta} Credibilidad), pero el efecto contagio drena depósitos (-USD 480M encajes USD, -USD 320M reservas netas, +6,5 pp brecha).`;
  const updatedSnapshot = sanitizeSnapshot({
    ...current,
    netReservesUsdM: Math.round(current.netReservesUsdM - 320),
    usdDepositEncajesUsdM: Math.max(
      1500,
      Math.round((current.usdDepositEncajesUsdM ?? BASE_USD_ENCAJES_USD_M) - 480)
    ),
    fxGap: nextGap,
    financialFx: roundFx(current.officialFx * (1 + nextGap / 100)),
    activityIndex: round1(Math.max(62, current.activityIndex - 0.9)),
    credibility: Math.round(safeClamp(current.credibility + credDelta, 0, 100, current.credibility)),
    sectors: {
      ...current.sectors,
      banks: Math.max(5, current.sectors.banks - 12),
    },
    pendingBankingStress: null,
    lastBankingStressNotice: notice,
  });
  return {
    updatedSnapshot,
    notice,
    milestone: createEventMilestone(
      `banking-stress-intervention-m${current.month}`,
      'Estrés Bancario: Intervención de Entidad',
      notice,
      'critical',
      updatedSnapshot
    ),
  };
}

export function createInitialGoldOperationsState(): GoldOperationsState {
  return {
    totalGoldUsdM: 4500,
    goldAbroadUsdM: 0,
    goldPledgedRepoUsdM: 0,
    activeGoldRepoLoanUsdM: 0,
    monthlyYieldUsdM: 0,
    leakRiskTriggered: false,
    lastNotice: null,
  };
}

export function normalizeGoldOperationsState(
  raw: GoldOperationsState | undefined
): GoldOperationsState {
  const base = createInitialGoldOperationsState();
  if (!raw) return base;
  const totalGoldUsdM = Math.round(safeClamp(raw.totalGoldUsdM, 1000, 10000, 4500));
  const goldAbroadUsdM = Math.round(safeClamp(raw.goldAbroadUsdM, 0, totalGoldUsdM, 0));
  const goldPledgedRepoUsdM = Math.round(safeClamp(raw.goldPledgedRepoUsdM, 0, goldAbroadUsdM, 0));
  return {
    totalGoldUsdM,
    goldAbroadUsdM,
    goldPledgedRepoUsdM,
    activeGoldRepoLoanUsdM: Math.round(safeClamp(raw.activeGoldRepoLoanUsdM, 0, 6000, 0)),
    monthlyYieldUsdM: Math.round(safeClamp(raw.monthlyYieldUsdM, 0, 150, 0)),
    leakRiskTriggered: Boolean(raw.leakRiskTriggered),
    lastNotice: typeof raw.lastNotice === 'string' ? raw.lastNotice : null,
  };
}

export function executeGoldOperation(
  rawCurrent: MacroSnapshot,
  action: GoldOperationAction
): {
  updatedSnapshot: MacroSnapshot;
  executed: boolean;
  notice: string;
  milestone: Milestone | null;
} {
  const current = sanitizeSnapshot(rawCurrent);
  const gold = normalizeGoldOperationsState(current.goldOperations);
  const domesticGoldUsdM = Math.max(0, gold.totalGoldUsdM - gold.goldAbroadUsdM);

  if (action === 'send-bis-yield') {
    if (domesticGoldUsdM < 1000) {
      const notice = 'No hay lingotes suficientes en bóvedas locales (mínimo USD 1.000M) para colocar en el BIS/Londres.';
      return {
        updatedSnapshot: sanitizeSnapshot({
          ...current,
          goldOperations: { ...gold, lastNotice: notice },
        }),
        executed: false,
        notice,
        milestone: null,
      };
    }
    const nextGoldAbroad = gold.goldAbroadUsdM + 1000;
    const nextMonthlyYield = Math.round((nextGoldAbroad - gold.goldPledgedRepoUsdM) * 0.018);
    const notice = `Colocación de Oro en BIS / Londres: se enviaron USD 1.000M en lingotes (+USD ${nextMonthlyYield}M/mes de rendimiento). La filtración del traslado a la prensa genera polémica política (+8 tensión en El Atril).`;
    const updatedSnapshot = sanitizeSnapshot({
      ...current,
      politicalTension: Math.min(100, current.politicalTension + 8),
      credibility: Math.min(100, current.credibility + 1),
      sectors: {
        ...current.sectors,
        economyMinistry: Math.max(0, current.sectors.economyMinistry - 3),
      },
      goldOperations: {
        ...gold,
        goldAbroadUsdM: nextGoldAbroad,
        monthlyYieldUsdM: nextMonthlyYield,
        leakRiskTriggered: true,
        lastNotice: notice,
      },
    });
    return {
      updatedSnapshot,
      executed: true,
      notice,
      milestone: createEventMilestone(
        `gold-bis-m${current.month}-${nextGoldAbroad}`,
        'Colocación de Oro BCRA en BIS/Londres',
        notice,
        'political',
        updatedSnapshot
      ),
    };
  }

  if (action === 'gold-repo-usd') {
    const unpledgedTotalUsdM = gold.totalGoldUsdM - gold.goldPledgedRepoUsdM;
    if (unpledgedTotalUsdM < 1000) {
      const notice = 'Todo el stock elegible de oro ya se encuentra prendado como garantía de Repo.';
      return {
        updatedSnapshot: sanitizeSnapshot({
          ...current,
          goldOperations: { ...gold, lastNotice: notice },
        }),
        executed: false,
        notice,
        milestone: null,
      };
    }
    const nextGoldPledged = gold.goldPledgedRepoUsdM + 1000;
    const nextGoldAbroad = Math.max(gold.goldAbroadUsdM, nextGoldPledged);
    const repoLoanUsdM = 850;
    const nextActiveRepoLoan = gold.activeGoldRepoLoanUsdM + repoLoanUsdM;
    const nextMonthlyYield = Math.round(Math.max(0, nextGoldAbroad - nextGoldPledged) * 0.018);
    const notice = `Repo Internacional con Reservas de Oro: se prendaron USD 1.000M en Londres para obtener +USD 850M líquidos inmediatos en Reservas Netas. Fuerte repercusión mediática en la oposición (+12 tensión política, -2 Credibilidad).`;
    const updatedSnapshot = sanitizeSnapshot({
      ...current,
      netReservesUsdM: Math.round(current.netReservesUsdM + repoLoanUsdM),
      activeSwapsUsdM: Math.round((current.activeSwapsUsdM ?? 1500) + repoLoanUsdM),
      politicalTension: Math.min(100, current.politicalTension + 12),
      credibility: Math.max(0, current.credibility - 2),
      sectors: {
        ...current.sectors,
        economyMinistry: Math.max(0, current.sectors.economyMinistry - 5),
      },
      goldOperations: {
        ...gold,
        goldAbroadUsdM: nextGoldAbroad,
        goldPledgedRepoUsdM: nextGoldPledged,
        activeGoldRepoLoanUsdM: nextActiveRepoLoan,
        monthlyYieldUsdM: nextMonthlyYield,
        leakRiskTriggered: true,
        lastNotice: notice,
      },
    });
    return {
      updatedSnapshot,
      executed: true,
      notice,
      milestone: createEventMilestone(
        `gold-repo-m${current.month}-${nextActiveRepoLoan}`,
        'Repo Internacional con Oro (+USD 850M)',
        notice,
        'political',
        updatedSnapshot
      ),
    };
  }

  if (gold.goldAbroadUsdM <= 0 && gold.activeGoldRepoLoanUsdM <= 0) {
    const notice = 'El 100% de las reservas de oro ya se encuentra en bóvedas locales del BCRA.';
    return {
      updatedSnapshot: sanitizeSnapshot({
        ...current,
        goldOperations: { ...gold, lastNotice: notice },
      }),
      executed: false,
      notice,
      milestone: null,
    };
  }

  if (gold.activeGoldRepoLoanUsdM > 0) {
    const repayUsdM = Math.min(850, gold.activeGoldRepoLoanUsdM);
    if (current.netReservesUsdM < repayUsdM) {
      const notice = `Se requieren al menos ${formatUsdM(repayUsdM)} en Reservas Netas para cancelar el Repo y liberar el oro prendado.`;
      return {
        updatedSnapshot: sanitizeSnapshot({
          ...current,
          goldOperations: { ...gold, lastNotice: notice },
        }),
        executed: false,
        notice,
        milestone: null,
      };
    }
    const nextActiveRepo = Math.max(0, gold.activeGoldRepoLoanUsdM - repayUsdM);
    const nextPledged = Math.max(0, gold.goldPledgedRepoUsdM - 1000);
    const nextAbroad = Math.max(0, gold.goldAbroadUsdM - 1000);
    const nextYield = Math.round(Math.max(0, nextAbroad - nextPledged) * 0.018);
    const notice = `Cancelación de Repo y Repatriación de Oro: se devolvieron ${formatUsdM(repayUsdM)} y retornaron USD 1.000M en lingotes a Reconquista 266 (-8 tensión política, +4 Economía).`;
    const updatedSnapshot = sanitizeSnapshot({
      ...current,
      netReservesUsdM: Math.round(current.netReservesUsdM - repayUsdM),
      activeSwapsUsdM: Math.max(0, Math.round((current.activeSwapsUsdM ?? 1500) - repayUsdM)),
      politicalTension: Math.max(5, current.politicalTension - 8),
      sectors: {
        ...current.sectors,
        economyMinistry: Math.min(100, current.sectors.economyMinistry + 4),
      },
      goldOperations: {
        ...gold,
        goldAbroadUsdM: nextAbroad,
        goldPledgedRepoUsdM: nextPledged,
        activeGoldRepoLoanUsdM: nextActiveRepo,
        monthlyYieldUsdM: nextYield,
        lastNotice: notice,
      },
    });
    return {
      updatedSnapshot,
      executed: true,
      notice,
      milestone: createEventMilestone(
        `gold-repatriate-repo-m${current.month}`,
        'Repatriación de Oro y Cancelación de Repo',
        notice,
        'positive',
        updatedSnapshot
      ),
    };
  }

  const nextAbroad = Math.max(0, gold.goldAbroadUsdM - 1000);
  const nextYield = Math.round(Math.max(0, nextAbroad - gold.goldPledgedRepoUsdM) * 0.018);
  const notice = `Repatriación de Oro desde BIS/Londres: retornaron USD 1.000M a las bóvedas del BCRA (-6 tensión política, +3 Economía).`;
  const updatedSnapshot = sanitizeSnapshot({
    ...current,
    politicalTension: Math.max(5, current.politicalTension - 6),
    sectors: {
      ...current.sectors,
      economyMinistry: Math.min(100, current.sectors.economyMinistry + 3),
    },
    goldOperations: {
      ...gold,
      goldAbroadUsdM: nextAbroad,
      monthlyYieldUsdM: nextYield,
      lastNotice: notice,
    },
  });
  return {
    updatedSnapshot,
    executed: true,
    notice,
    milestone: createEventMilestone(
      `gold-repatriate-m${current.month}`,
      'Repatriación de Oro BCRA',
      notice,
      'positive',
      updatedSnapshot
    ),
  };
}








