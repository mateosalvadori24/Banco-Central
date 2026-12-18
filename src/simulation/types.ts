export type ScenarioDifficultyId =
  | 'estabilizacion-ordenada'
  | 'equilibrio-fragil'
  | 'herencia-critica'
  | 'colapso-sistemico';

export type ScenarioProblemFocus =
  | 'random'
  | 'inflation-crisis'
  | 'fx-reserves-crisis'
  | 'cepo-exit'
  | 'debt-liabilities-bomb'
  | 'fiscal-deficit-subsidies'
  | 'maturity-wall-default'
  | 'stagflation-tax-pressure'
  | 'federal-provinces-crisis';

export type FiscalProgramId =
  | 'deficit-zero'
  | 'gradual-consolidation'
  | 'deregulation-openness'
  | 'productive-reactivation';

export type BcraIdentityId =
  | 'santiago-bausili'
  | 'guido-sandleris'
  | 'martin-redrado'
  | 'alfonso-prat-gay';

export type ScenarioStartMode = 'month-1' | 'emergency-relief' | 'random';

export interface VictoryTargetsConfig {
  maxMonthlyInflationPct: number;
  minNetReservesUsdM: number;
  minActivityIndex: number;
  minCredibility?: number;
  summaryText: string;
}

export interface ProceduralScenarioMeta {
  difficultyId: ScenarioDifficultyId;
  difficultyName: string;
  difficultyTierLabel: string;
  problemFocus: Exclude<ScenarioProblemFocus, 'random'>;
  problemFocusLabel: string;
  requestedFocus: ScenarioProblemFocus;
  isEmergencyRelief: boolean;
  startMonth: number;
  dossierCode: string;
  remuneratedToBaseRatioPct: number;
  initialRealRateDiffPct: number;
}

export type LegacyScenarioId =
  | 'herencia-critica'
  | 'atraso-elecciones'
  | 'estabilizacion-fragil'
  | 'caja-conversion'
  | 'super-ciclo-commodities'
  | 'silla-caliente';

export type ShortChallengeId =
  | 'short-unify-no-reserves'
  | 'short-drought-high-fed'
  | 'short-preelection-plan'
  | 'short-bcra-leliq-disarm'
  | 'short-minister-deficit-zero'
  | 'short-minister-debt-wall'
  | 'short-minister-federal-rigi';

export type HistoricalCrisisId =
  | 'historical-convertibilidad-2002'
  | 'historical-cepo-2016'
  | 'historical-fmi-2018'
  | 'historical-deficit-cero-2024';

export type ScenarioId =
  | LegacyScenarioId
  | ScenarioDifficultyId
  | ShortChallengeId
  | HistoricalCrisisId;

export type ExchangeRegime = 'free-float' | 'crawling-peg' | 'strict-controls';

export type RofexInterventionLevel = 'none' | 'low' | 'medium' | 'high';

export type SterilizationAuctionStrategy = 'fix-rate' | 'absorb-quantity';

export type NominalAnchorRegime =
  | 'inflation-targeting'
  | 'monetary-aggregates'
  | 'fx-bands'
  | 'regional-basket';

export type FxBandWidthPct = 5 | 10 | 15 | 25 | 30;

export type FxBandDefenseMode = 'full-defense' | 'cap-400m' | 'informative-band' | 'no-spot';

export type RateCorridorMode = 'manual-tna' | 'real-rate-target';

export type Term90DayBonusPct = 0 | 5 | 10 | 15;

export type TermBonusTenorDays = 30 | 90 | 180;

export type ExportBlendScheme = '100-0' | '80-20' | '70-30' | '50-50';

export type PgnmLimitPct = 0 | 10 | 20 | 30;

export type SwapTrancheId = 'pboc-tranche-1' | 'bis-repo-line' | 'caf-bridge';

export interface SwapTrancheSpec {
  id: SwapTrancheId;
  name: string;
  counterparty: string;
  notionalUsdM: number;
  monthlyInterestUsdM: number;
  annualRatePct: number;
  credibilityMin: number;
  summary: string;
}

export interface RealSolvencyMetrics {
  /** Real Asset Coverage Ratio (%): (Net Reserves if positive + Recoverable Letras) / Total BCRA Liabilities */
  solvencyRatioPct: number;
  /** Real Net Worth in USD Millions */
  realNetWorthUsdM: number;
  grossReservesUsdM: number;
  netReservesUsdM: number;
  /** Treasury non-marketable IOUs held by BCRA (USD Millions face value) */
  letrasIntransferiblesUsdM: number;
  /** Market-recoverable valuation of Letras Intransferibles (~25% parity) */
  letrasRecoverableUsdM: number;
  /** Monetary Base + Remunerated Liabilities converted at official FX (USD Millions) */
  monetaryLiabilitiesUsdM: number;
  /** Open ROFEX notional (USD Millions) */
  openRofexNotionalUsdM: number;
  /** Estimated contingent FX futures liability exposure (USD Millions) */
  futuresExposureUsdM: number;
  /** Outstanding BOPREAL bonds issued to settle commercial debt backlog (USD Millions) */
  boprealLiabilityUsdM: number;
  /** Activated external Swap / Repo tranche liabilities (USD Millions) */
  activeSwapsUsdM: number;
  gradeLabel: 'Solvente' | 'Equilibrado' | 'Frágil' | 'Insolvencia Técnica';
  tone: 'positive' | 'warning' | 'critical';
}

export interface NominalAnchorState {
  regime: NominalAnchorRegime;
  /** Monthly CPI target path (%) under Inflation Targeting */
  inflationTargetMonthlyPct: number;
  /** Consecutive months with monthlyInflation > inflationTargetMonthlyPct */
  inflationMissStreak: number;
  /** Consecutive months meeting the inflation target (grants +3 credibility every 3 months) */
  inflationHitStreak: number;
  /** Strict Monetary Base cap (Trillions ARS) under Monetary Aggregates */
  monetaryBaseCapTrn: number;
  /** Official FX flotation band floor (ARS per USD) under FX Bands */
  bandFloorFx: number;
  /** Official FX flotation band ceiling (ARS per USD) under FX Bands */
  bandCeilingFx: number;
  /** True if reserves were insufficient to defend the FX band ceiling */
  bandBroken: boolean;
  /** Latest operational headline triggered by the nominal anchor */
  lastAnchorEvent: string | null;
  /** Configurable symmetric width (±5%, ±10%, ±15%, ±25%, ±30%) around official FX under FX Bands */
  bandWidthPct?: FxBandWidthPct;
  /** Average monthly crawling rate (%) applied to FX band (0 to 15) */
  bandCrawlingPct?: number;
  /** Asymmetric monthly crawling rate (%) applied to FX band floor/center (0 to 15) */
  bandFloorCrawlingPct?: number;
  /** Asymmetric monthly crawling rate (%) applied to FX band ceiling (0 to 15) */
  bandCeilingCrawlingPct?: number;
  /** Ceiling defense policy when official FX stress tests the upper band */
  bandDefenseMode?: FxBandDefenseMode;
  /** Configurable max USD sale per turn under bounded ceiling defense ('cap-400m', default 400M, range 100..2000M) */
  bandDefenseCapUsdM?: number;
}

export interface RateCorridorMetrics {
  passiveTna: number;
  activeTna: number;
  spreadPts: number;
  callRateTna: number;
  regime: 'narrow' | 'balanced' | 'wide';
  label: string;
  banksDeltaPts: number;
  endogenousRateAdjustmentPct: number;
  activityVolatilityDrag: number;
  remVolatilityPp: number;
}

export type DebtSwapIndexation = 'cer' | 'dollar-linked';

export interface MaturityWallState {
  /** Maturing BCRA Letras over the next 6 months [M+1 .. M+6] in Trillions ARS */
  bucketsTrn: [number, number, number, number, number, number];
  /** Long-term (6-12m) indexed debt stock created via Voluntary Swaps (Trillions ARS) */
  indexedLongTermDebtTrn: number;
  /** Dominant indexation mechanism of swapped long-term debt */
  indexedType: DebtSwapIndexation | null;
  /** Mandate month when the last Voluntary Debt Swap was executed (quarterly cooldown = 3 months) */
  lastSwapMonth: number | null;
}

export type ShockSeverity = 'positive' | 'neutral' | 'negative' | 'critical';

export type LiquidityAgreementType = 'imf-facility' | 'bank-repo';

export type MinisterProfile = 'orthodox-fiscal' | 'pro-consumption' | 'pragmatic-emergency';

export type RealMinisterId =
  | 'luis-caputo'
  | 'federico-sturzenegger'
  | 'hernan-lacunza'
  | 'alfonso-prat-gay'
  | 'martin-guzman'
  | 'sergio-massa'
  | 'ricardo-lopez-murphy'
  | 'domingo-cavallo';

export interface MinisterPresidentSynergy {
  label: string;
  tone: 'synergy' | 'neutral' | 'tension';
  monthlyMinistryDelta: -1 | 0 | 1;
  summary: string;
}

export type PoliticalPartyId = 'lla' | 'pro' | 'uxp' | 'ucr-federal';

export interface PoliticalPartyState {
  id: PoliticalPartyId;
  name: string;
  shortName: string;
  seatSharePct: number;
  role: 'oficialismo' | 'aliado' | 'dialoguista' | 'oposicion';
  economicStance: string;
  reactionSummary: string;
}

export interface CongressionalBalanceState {
  parties: PoliticalPartyState[];
  rulingCoalitionIds: PoliticalPartyId[];
  governingSupportPct: number;
  summary: string;
  lastUpdatedMonth: number;
}

export interface TreasurySurplusAllocation {
  surplusTrn: number;
  treasuryAccountDepositTrn?: number;
  letrasBuybackUsdM: number;
  fxBufferUsdM: number;
  summary: string;
}

export interface EconomyMinisterState {
  id?: RealMinisterId;
  name: string;
  profile: MinisterProfile;
  profileLabel: string;
  partyAffiliation?: PoliticalPartyId;
  specialty?: string;
  mandateSummary: string;
  /** Consecutive months with alignment (sectors.economyMinistry) below 15% */
  lowAlignmentStreak: number;
  /** Months in office (used by Pragmatic minister's 6-month results horizon) */
  monthsInOffice: number;
  /** Total cabinet reshuffles occurred during the mandate */
  reshuffleCount: number;
}

export interface ElectoralCycleState {
  isPreElectoral: boolean;
  isElectionMonth: boolean;
  electionType: 'legislative' | 'presidential' | null;
  nextElectionType: 'legislative' | 'presidential';
  nextElectionMonth: number;
  monthsUntilElection: number;
  label: string;
  /** Structural + proportional FX gap dollarization pressure (%) during pre-electoral window */
  dollarizationPressurePct: number;
}

export interface ElectionOutcome {
  month: number;
  dateLabel: string;
  electionType: 'legislative' | 'presidential';
  won: boolean;
  credibilityDelta: number;
  ministryAlignmentDelta: number;
  headline: string;
  summary: string;
}

export interface ImfAuditEvent {
  month: number;
  dateLabel: string;
  agreementId: string;
  agreementName: string;
  scheduledDisbursementUsdM: number;
  waiverDisbursementUsdM: number;
  advanceDisbursementUsdM?: number;
  correctiveHorizonMonths?: number;
  waiversUsed: number;
  maxWaivers: number;
  reservesTargetUsdM: number;
  actualReservesUsdM: number;
  reservesMet: boolean;
  zeroEmissionMet: boolean;
  realRateTargetRequired: boolean;
  realRateMet: boolean;
  missedReasons: string[];
}

export type ImfAuditChoice = 'request-waiver' | 'advance-disbursement' | 'suspend-agreement';

export type GameMode = 'standard' | 'sandbox';

export interface CityThermometerMetrics {
  /** Fixed-term deposit rollover rate in ARS (25..98%); <70% warns pesos migrating to USD */
  plazoFijoRolloverPct: number;
  /** Monthly net private USD deposit flow (USD M / month); negative = window withdrawals */
  usdDepositFlowUsdM: number;
  /** Real street purchasing power / mass consumption index (Base 100) */
  massConsumptionIndex: number;
  /** Concise street warning if rollover < 70% or USD deposit run occurs */
  streetAlert: string | null;
}

export type MilestoneCategory = 'positive' | 'critical' | 'political';

export interface MilestoneSnapshotSummary {
  monthlyInflation: number;
  netReservesUsdM: number;
  fxGap: number;
  activityIndex: number;
  credibility: number;
  policyRateTna: number;
  officialFx: number;
  financialFx: number;
}

export interface Milestone {
  id: string;
  month: number;
  dateLabel: string;
  title: string;
  detail: string;
  category: MilestoneCategory;
  snapshot: MilestoneSnapshotSummary;
}

export type SandboxShockId =
  | 'devaluation-30'
  | 'soy-boom'
  | 'bank-run'
  | 'massive-emission'
  | 'banking-stress'
  | 'crisis-room'
  | 'provincial-scrip';

export interface SandboxShockPreset {
  id: SandboxShockId;
  label: string;
  shortTag: string;
  description: string;
  tone: 'positive' | 'warning' | 'critical';
}

export interface AutopilotComparisonResult {
  baselineHistory: MacroSnapshot[];
  playerCumulativeInflationPct: number;
  baselineCumulativeInflationPct: number;
  /** Positive means player avoided inflation vs autopilot; negative means player had higher inflation */
  cumulativeInflationDiffPct: number;
  /** Positive means player ended with more Net Reserves than autopilot */
  reservesDiffUsdM: number;
  /** Positive means player ended with higher Activity Index than autopilot */
  activityDiffPts: number;
  summaryText: string;
}

export type CreditRatingGrade = 'D' | 'CCC' | 'B-' | 'B' | 'B+' | 'BB-' | 'BB+';

export type CreditRatingOutlook = 'Negativa' | 'Estable' | 'Positiva';

export type CreditRatingAction = 'upgrade' | 'downgrade' | 'outlook-negative' | 'affirmed';

export interface AgencyCommentary {
  agency: string;
  role: string;
  stance: 'positive' | 'neutral' | 'negative';
  comment: string;
}

export interface SemestralRatingReport {
  month: number;
  dateLabel: string;
  previousRating: CreditRatingGrade;
  newRating: CreditRatingGrade;
  previousOutlook: CreditRatingOutlook;
  newOutlook: CreditRatingOutlook;
  action: CreditRatingAction;
  compositeScore: number;
  credibilityDelta: number;
  fxGapDelta: number;
  repoAnnualRatePct: number;
  rolloverBonusPp: number;
  headline: string;
  criteriaBreakdown: {
    reservesTrajectory: { label: string; score: number; detail: string };
    nominalAnchorCompliance: { label: string; score: number; detail: string };
    bcraIndependence: { label: string; score: number; detail: string };
    fxGapStability: { label: string; score: number; detail: string };
  };
  agencyCommentaries: AgencyCommentary[];
}

export interface CreditRatingState {
  grade: CreditRatingGrade;
  outlook: CreditRatingOutlook;
  lastEvaluatedMonth: number;
  repoAnnualRatePct: number;
  rolloverBonusPp: number;
  score: number;
  semesterStartReservesUsdM: number;
  semesterTreasuryEmissions: number;
  semesterAnchorBreaches: number;
  lastReport: SemestralRatingReport | null;
}

export interface StressTestParams {
  /** Simulated FX devaluation jump (0% to +80%) */
  fxJumpPct: number;
  /** Simulated Peso time-deposit run (0% to 50%) */
  pesoDepositRunPct: number;
  /** Simulated USD bank deposit withdrawal run (0% to 60%) */
  usdDepositRunPct: number;
}

export interface StressTestResult {
  lcrPct: number;
  status: 'healthy' | 'warning' | 'critical';
  statusLabel: string;
  postShockNetReservesUsdM: number;
  postShockGrossReservesUsdM: number;
  postShockOfficialFx: number;
  usdOutflowUsdM: number;
  pesoOutflowTrn: number;
  emergencyRediscountTrn: number;
  corralitoRisk: boolean;
  preventiveRecommendation: string;
  vulnerabilities: string[];
}

export type EquityTicker = 'GGAL' | 'BMA' | 'YPFD' | 'PAMP' | 'TXAR' | 'CRES';

export type StockTrendStance = 'bullish' | 'bearish' | 'neutral';

export interface EquityQuote {
  ticker: EquityTicker;
  name: string;
  sector: string;
  priceUsd: number;
  monthlyChangePct: number;
  driverLabel: string;
}

export interface CapitalMarketsSnapshot {
  /** S&P Merval measured in USD CCL (base 1.200 pts) */
  mervalUsd: number;
  /** Monthly percentage variation of S&P Merval USD CCL */
  mervalMonthlyChangePct: number;
  /** Sovereign Country Risk spread in basis points (EMBI+, ~650 pb easy up to ~2.400+ pb crisis) */
  countryRiskBps: number;
  /** Monthly variation in Country Risk (pb) */
  countryRiskDeltaBps: number;
  /** Reference sovereign bond AL30D parity in USD (35 to 85 USD, inversely correlated with Country Risk) */
  al30dParityUsd: number;
  /** Monthly percentage variation of AL30D parity */
  al30dMonthlyChangePct: number;
  /** 6 benchmark Argentine ADRs (Panel Líder by sector) */
  equities: EquityQuote[];
}

export interface EquityLivePreview {
  ticker: EquityTicker;
  stance: StockTrendStance;
  stanceLabel: '▲ Alcista' | '▼ Bajista' | '— Neutral';
  projectedChangePct: number;
  projectedPriceUsd: number;
  reason: string;
}


export type CommunicationLevel = 'optional' | 'recommended' | 'required';

export interface CommunicationRequirement {
  level: CommunicationLevel;
  badgeLabel: string;
  reasons: string[];
  primaryReason: string;
  minChars: number;
}

export type PresidentArchetypeId =
  | 'monetary-hawk'
  | 'pragmatic-desk'
  | 'developmentalist';

export interface PresidentArchetypeSpec {
  id: PresidentArchetypeId;
  name: string;
  shortLabel: string;
  subtitle: string;
  advantageTitle: string;
  advantageDetail: string;
  disadvantageTitle: string;
  disadvantageDetail: string;
  badgeTone: 'cyan' | 'amber' | 'emerald';
  initialCredibilityDelta: number;
  initialBanksDelta: number;
  initialMinistryDelta: number;
  initialExportersDelta: number;
  initialFxGapDelta: number;
}

export type BlackSwanEventId =
  | 'historic-drought'
  | 'super-dollar-fed'
  | 'brazil-devaluation'
  | 'financial-tailwind';

export interface ActiveBlackSwanEvent {
  id: BlackSwanEventId;
  title: string;
  shortLabel: string;
  description: string;
  effectSummary: string;
  tone: 'negative' | 'positive';
  startedMonth: number;
  totalTurns: number;
  /** Turns remaining including the current active turn (counts down to 1, then clears on next turn) */
  remainingTurns: number;
  /** True only on the turn the Black Swan first erupts (used for one-time shocks like -10 pts ITCRM) */
  justTriggered?: boolean;
}

export interface GlobalContextState {
  /** US Fed Funds Rate (%) between 1.0% and 6.5% */
  fedRatePct: number;
  /** Agro/Energy Commodities Index (Base 100) */
  commoditiesIndex: number;
  /** Last mandate month when global context shifted */
  lastUpdatedMonth: number;
  /** Change in Fed rate vs previous quarter */
  fedRateDelta: number;
  /** Change in Commodities index vs previous quarter */
  commoditiesDelta: number;
  /** Concise Spanish market context summary */
  summary: string;
  /** Currently active multi-turn international Black Swan shock (3–5 turns) */
  activeBlackSwan?: ActiveBlackSwanEvent | null;
  /** Total Black Swan events triggered so far during the mandate (capped at 2 in 48m) */
  blackSwansTriggeredCount?: number;
  /** Month when the previous Black Swan concluded (enforces cooldown spacing) */
  lastBlackSwanEndMonth?: number;
  /** IDs of Black Swans already experienced in this mandate to avoid repeats */
  triggeredBlackSwanIds?: BlackSwanEventId[];
}

export interface ExportDollarState {
  /** Remaining active turns of the Special Export Dollar (0 = inactive, 1..2 = active) */
  remainingTurns: number;
  /** Remaining cooldown months after the 2-turn window concludes (0 = ready, 1..6 = cooling down) */
  cooldownMonthsRemaining: number;
  /** Total times the Export Dollar regime has been activated during the mandate */
  usesCount: number;
  /** Last mandate month when the regime was activated */
  lastActivatedMonth: number | null;
  /** Estimated extraordinary USD M inflow per active turn (800..1400 USD M) */
  lastInflowUsdM: number;
}

export type CityLeakType =
  | 'fx-devaluation'
  | 'surprise-rate-cut'
  | 'encajes-corralito'
  | 'treasury-printing';

export type CityLeakChoice = 'deny' | 'silence';

export interface CityLeakEvent {
  id: string;
  type: CityLeakType;
  month: number;
  headline: string;
  rumorQuote: string;
  /** Human-readable description of the immediate cost if player stays silent */
  silenceCostSummary: string;
  /** Human-readable description of what action violates an official denial for 2 turns */
  denialRuleSummary: string;
  /** Immediate impacts applied if player chooses silence (or closes turn without denying) */
  fxGapImpactPp: number;
  reservesImpactUsdM: number;
  remImpactPp: number;
  credibilityImpactPts: number;
  banksImpactPts: number;
  /** Current resolution state during the active month */
  status: 'pending' | 'denied' | 'silenced';
}

export interface CityLeakDenialCommitment {
  id: string;
  type: CityLeakType;
  deniedAtMonth: number;
  /** Number of turn executions left during which contradicting the denial triggers -15 Credibility (starts at 2) */
  remainingTurns: number;
  ruleSummary: string;
  /** Baseline metrics captured at the moment of denial to verify contradiction */
  baselineRateTna: number;
  baselineEncajesPct: number;
  baselineCepoLayersCount: number;
}

export type ManagementStyleId =
  | 'surgeon'
  | 'orthodox-hawk'
  | 'fx-anchor-voluntarist';

export interface ManagementStyleBadge {
  id: ManagementStyleId;
  label: string;
  shortLabel: string;
  tone: 'emerald' | 'sky' | 'amber';
  criteriaSummary: string;
  effectSummary: string;
}

export interface MarketMemoryState {
  /** Consecutive turns maintaining positive real rate + anchor compliance without inconsistency */
  consistencyStreak: number;
  /** Accumulated anchoring discount factor (0 to 0.30 = up to 30% lower inflation inertia & pass-through) */
  anchoringDiscountFactor: number;
  /** Accumulated distrust episodes from anchor switches, missed targets, Treasury printing, or City Leak breaks */
  distrustScore: number;
  /** Extra TNA percentage points demanded by the market on Letras auctions due to distrust */
  distrustPremiumTna: number;
  /** Extra FX gap pressure (pp) generated by market distrust */
  distrustGapPressurePp: number;
  /** Latest regime signature tracked to detect frequent nominal anchor switches */
  lastAnchorRegime?: NominalAnchorRegime;
  /** Status label for HUD badge */
  statusLabel: 'Expectativas Ancladas' | 'En Construcción' | 'Neutral' | 'Prima de Desconfianza';
  summary: string;
}

export type SeasonalCycleId = 'cosecha-gruesa' | 'invierno-energetico' | 'neutral';

export interface SeasonalCycleStatus {
  id: SeasonalCycleId;
  label: string;
  calendarMonthName: string;
  reservesImpactUsdM: number;
  fxGapImpactPp: number;
  exportersDeltaPts: number;
  tone: 'positive' | 'negative' | 'neutral';
  summary: string;
}

export type LegislativeBillType =
  | 'treasury-advances-cap'
  | 'interest-rate-ceiling'
  | 'board-autonomy-reform';

export type LegislativeDefenseChoice =
  | 'negotiate-chambers'
  | 'technical-pronouncement'
  | 'concede-compromise';

export interface LegislativeAgendaEvent {
  id: string;
  type: LegislativeBillType;
  month: number;
  title: string;
  sponsorLabel: string;
  description: string;
  impactIfEnactedSummary: string;
  status: 'pending' | 'blocked' | 'compromised' | 'enacted';
}

export type DynamicPresidentTraitId =
  | 'monetary-hawk'
  | 'pragmatic-developer'
  | 'fx-architect'
  | 'balance-cleaner'
  | 'golden-scissors'
  | 'rollover-architect'
  | 'governor-tamer'
  | 'structural-reformer';

export type TraitLevel = 0 | 1 | 2;

export interface DynamicPresidentTrait {
  id: DynamicPresidentTraitId;
  name: string;
  level: TraitLevel;
  progressTurns: number;
  nextLevelTurns: number;
  bonusSummary: string;
  tradeoffSummary: string;
  criteriaSummary: string;
  tone: 'cyan' | 'emerald' | 'amber' | 'violet';
}

export interface PresidentTraitTreeState {
  traits: DynamicPresidentTrait[];
  dominantTraitId: DynamicPresidentTraitId | null;
  summaryLabel: string;
}

export type BoardComplexityMode = 'executive' | 'full';

export type PreventiveRiskLevel = 'green' | 'amber' | 'red';

export interface PreventiveRiskSemaphore {
  level: PreventiveRiskLevel;
  label: string;
  warnings: string[];
}

export interface BimonetarismState {
  currencyCompetitionEnabled: boolean;
  usdCreditNonExportersEnabled: boolean;
  /** Cumulative USD remonetization captured by the local financial system (USD Millions) */
  mattressUsdInflowTotalUsdM: number;
  /** Latest month endogenous USD inflow or deposit flight (USD Millions) */
  lastMonthUsdFlowUsdM: number;
  /** Exposure index to USD deposit runs under shocks (%) */
  usdDepositRunExposurePct: number;
  lastNotice: string | null;
}

export type CerIssuanceSharePct = 0 | 25 | 50 | 75 | 100;

export type SovereignBuybackSource = 'treasury-surplus' | 'reserves';

export interface DebtMicrostructureState {
  /** Current share of BCRA/short-term debt indexed to CPI (CER %) vs Fixed Nominal Rate (LECAPs) */
  cerIssuanceSharePct: CerIssuanceSharePct;
  fixedIssuanceSharePct: number;
  /** Latest month interest delta from CER vs Fixed (negative = savings, positive = extra cost, Trillions ARS) */
  lastMonthInterestDeltaTrn: number;
  /** Latest month CER principal indexation surcharge on inflation rebound (Trillions ARS) */
  lastMonthCerIndexationTrn: number;
  sovereignBuybackTotalUsdM: number;
  sovereignFaceValueRetiredUsdM: number;
  lastBuybackNotice: string | null;
}

export type WageNegotiationFrequency = 'quarterly' | 'bimonthly' | 'monthly';

export type UtilityTariffPace = 'freeze' | 'gradual' | 'sinceramiento';

export interface UnionTariffState {
  /** Real Wage Index (Base 100) tracked by CGT / CTA */
  realWageIndex: number;
  /** Paritarias bargaining frequency: shortens under persistent high inflation */
  wageFrequency: WageNegotiationFrequency;
  /** Consecutive months with monthlyInflation >= 6% driving shorter paritarias */
  highInflationStreak: number;
  /** Structural monthly inflation inertia added by distributive wage bargaining (pp) */
  wageInertiaPp: number;
  /** Coordinated tariff update pace with Economy Ministry */
  utilityTariffPace: UtilityTariffPace;
  /** Utility tariff cost coverage ratio (20%..100%) */
  tariffCostCoveragePct: number;
  /** Monthly Treasury energy & transport subsidy burden (Trillions ARS) */
  monthlySubsidyCostTrn: number;
  /** Union & social conflict tension (0..100) */
  unionTension: number;
  lastNotice: string | null;
}

export type BankingStressChoice = 'rediscounts' | 'private-rescue' | 'bank-intervention';

export interface BankingStressEvent {
  id: string;
  month: number;
  dateLabel: string;
  bankName: string;
  title: string;
  description: string;
  triggerReason: string;
  liquidityShortfallTrn: number;
}

export type GoldOperationAction = 'send-bis-yield' | 'gold-repo-usd' | 'repatriate-gold';

export interface GoldOperationsState {
  /** Total BCRA gold holdings (USD Millions, default ~4500M) */
  totalGoldUsdM: number;
  /** Gold bullion transferred abroad (BIS / London) in USD Millions */
  goldAbroadUsdM: number;
  /** Gold bullion pledged as collateral in Repo facilities (USD Millions) */
  goldPledgedRepoUsdM: number;
  /** Active immediate USD Repo loan backed by BCRA gold (USD Millions) */
  activeGoldRepoLoanUsdM: number;
  /** Monthly financial yield earned on gold placed abroad (USD Millions) */
  monthlyYieldUsdM: number;
  /** Whether opposition / press leak over gold shipments was triggered */
  leakRiskTriggered: boolean;
  lastNotice: string | null;
}

export type FiscalPactType =
  | 'primary-surplus-rate-anchor'
  | 'letras-buyback-negotiation'
  | 'hacienda-auction-coordination';

export interface ActiveFiscalPact {
  id: string;
  type: FiscalPactType;
  title: string;
  signedMonth: number;
  expiresMonth: number;
  commitmentSummary: string;
  benefitSummary: string;
  status: 'active' | 'fulfilled' | 'breached';
}

export type ProfitDistributionChoice = 'transfer-to-treasury' | 'capitalize-bcra';

export interface ProfitDistributionEvent {
  month: number;
  dateLabel: string;
  accountingProfitTrn: number;
  fxRevaluationGainTrn: number;
  letrasSpreadProfitTrn: number;
  transferEmissionTrn: number;
  solvencyGainPct: number;
  title: string;
  description: string;
}

export interface ChinaSwapFreeUseState {
  active: boolean;
  activatedMonth: number | null;
  expiresMonth: number | null;
  notionalUsdM: number;
  monthlyImportShieldUsdM: number;
  renewalsCount: number;
  /** Number of additional +USD 2.000M RMB free-use tranches expanded (0–2) */
  expandedTranches?: number;
  lastNotice: string | null;
}

export interface BilateralSmlBrazilState {
  active: boolean;
  activatedMonth: number | null;
  monthlyUsdSavingsUsdM: number;
  fxGapReliefPp: number;
  lastNotice: string | null;
}

export type RoadshowSpeechTone = 'orthodox-hawk' | 'pragmatic-anchor' | 'pro-growth';

export interface InvestorRoadshowState {
  lastExecutedMonth: number | null;
  cooldownMonthsRemaining: number;
  countryRiskBonusBps: number;
  ratingScoreBonusPts: number;
  lastOutcomeTone: 'positive' | 'negative' | null;
  lastSpeechTone?: RoadshowSpeechTone | null;
  /** True when a credible Roadshow compressed spreads enough to reopen voluntary external Treasury credit */
  voluntaryCreditReopened?: boolean;
  lastNotice: string | null;
}

export type MultilateralInstitutionId = 'bid' | 'world-bank' | 'caf';

export interface MultilateralCreditState {
  disbursedIds: MultilateralInstitutionId[];
  totalDisbursedUsdM: number;
  monthlyDebtServiceUsdM: number;
  lastCooldownByInstitution: Partial<Record<MultilateralInstitutionId, number>>;
  lastNotice: string | null;
}

export interface CepoLayers {
  /** Cupo a Importadores (SIRA / Plazos) */
  importQuotas: boolean;
  /** Intervención en Dólar Financiero (CCL / MEP) */
  financialDollarIntervention: boolean;
  /** Restricción al Ahorro Minorista */
  retailSavingsRestriction: boolean;
}

export interface FactorContribution {
  label: string;
  value: number;
  unit: 'pp' | 'USD M' | 'pts';
}

export interface TurnOutcomeBreakdown {
  inflationDeltaPp: number;
  inflationFactors: FactorContribution[];
  reservesDeltaUsdM: number;
  reservesFactors: FactorContribution[];
  fxGapDeltaPp?: number;
  fxGapFactors?: FactorContribution[];
  activityDeltaPts?: number;
  activityFactors?: FactorContribution[];
}

export interface MandateAchievement {
  id: string;
  title: string;
  description: string;
  unlocked: boolean;
}

export interface EconomicShock {
  id: string;
  title: string;
  description: string;
  category: 'Externo' | 'Fiscal' | 'Político' | 'Financiero' | 'Sector Real';
  severity: ShockSeverity;
  /** Direct pressure on monthly inflation in percentage points */
  inflationPressure: number;
  /** Direct USD millions pressure on net reserves */
  reservesImpactUsdM: number;
  /** Direct impact on FX gap in percentage points */
  fxGapPressure: number;
  /** Direct impact on economic activity index points */
  activityImpact: number;
  /** Direct impact on Treasury monthly financing need (Trillions ARS) */
  treasuryNeedDeltaBn: number;
}

export interface RofexContract {
  id: string;
  issuedMonth: number;
  maturityMonth: number;
  level: Exclude<RofexInterventionLevel, 'none'>;
  /** Contract notional volume in USD Millions */
  notionalUsdM: number;
  /** Agreed future official FX strike price (ARS per USD) */
  strikeFx: number;
}

export type ImfCorrectiveMeasure = 'accelerate-crawling' | 'raise-encajes' | 'cap-futures';

export interface LiquidityAgreement {
  id: string;
  type: LiquidityAgreementType;
  name: string;
  disbursementUsdM: number;
  startMonth: number;
  targetMonth: number;
  targetDescription: string;
  /** For reserve accumulation target: minimum net reserves required at targetMonth */
  targetNetReservesUsdM?: number;
  /** For zero fiscal emission target: must keep treasuryAssistance === false */
  requireZeroTreasuryEmission?: boolean;
  /** Tracks whether zero-emission rule was already violated during the quarter */
  violatedEarly?: boolean;
  /** IMF quarterly mission fields */
  quarterStartReservesUsdM?: number;
  quarterlyReserveGainTargetUsdM?: number;
  quarterlyDisbursementUsdM?: number;
  treasuryEmittedThisQuarter?: boolean;
  requirePositiveRealRate?: boolean;
  waiversUsed?: number;
  reviewsPassed?: number;
  /** 2-turn corrective commitment window attached to a Waiver */
  correctivePlanTurnsRemaining?: number;
  correctiveTargetSummary?: string;
  /** Specific 2-turn policy commitment chosen by the player in the IMF Waiver negotiation */
  correctiveMeasure?: ImfCorrectiveMeasure;
  /** Number of front-loaded IMF disbursements negotiated */
  advanceDisbursementsUsed?: number;
}

export interface TreasuryAuctionEvent {
  month: number;
  dateLabel: string;
  maturingDebtTrn: number;
  privateRolloverPct: number;
  shortfallTrn: number;
  title: string;
  description: string;
}

export type TreasuryAuctionChoice = 'assist-secondary-market' | 'maintain-independence';

export interface SectorRelations {
  /** Ministerio de Economía / Poder Ejecutivo (0-100) */
  economyMinistry: number;
  /** Asociación de Bancos ADEBA/ABA (0-100) */
  banks: number;
  /** Sector Exportador Agro y Energía (0-100) */
  exporters: number;
}

export interface SectorMessages {
  economyMinistry: string;
  banks: string;
  exporters: string;
}

export interface PolicyDecision {
  /** Passive Repo Rate / Floor of Interest Rate Corridor (Tasa de Pases Pasivos - TNA %) from 10 to 1000 */
  policyRateTna: number;
  /** Active Repo Rate / Ceiling of Interest Rate Corridor (Tasa de Pases Activos - TNA %, always >= policyRateTna up to 1000) */
  activeRepoRateTna?: number;
  /** Rate Corridor targeting mode: manual TNA or automatic real spread over REM 3M */
  rateCorridorMode?: RateCorridorMode;
  /** Target monthly real spread over REM 3M (-10.0 to +25.0 pp) when rateCorridorMode === 'real-rate-target' */
  targetRealSpreadPp?: number;
  /** Independent minimum retail Plazo Fijo TNA (%) from 10 to 1000 to retain peso deposits without raising Letras cost */
  minPlazoFijoRateTna?: number;
  /** Term premium over Pases (0%, +5%, +10%, +15%) to migrate banks organically into longer Letras */
  term90DayBonusPct?: Term90DayBonusPct;
  /** Target tenor (30, 90, or 180 days) for the organic Term Premium migration curve */
  termBonusTenorDays?: TermBonusTenorDays;
  /** Bank Reserve Requirements composite (Encajes %) from 5 to 60 */
  reserveRequirementPct: number;
  /** Peso Sight Deposit Reserve Requirement (Encaje Pesos Vista %) from 10 to 70 */
  encajePesoSightPct?: number;
  /** Peso Time Deposit Reserve Requirement (Encaje Pesos Plazo Fijo %) from 5 to 50 */
  encajePesoTermPct?: number;
  /** Foreign Currency Deposit Reserve Requirement (Encaje Dólares %) from 10 to 60 */
  encajeUsdPct?: number;
  /** Share of Term Peso Reserve Requirements integrated with Treasury Bonds (0 to 40%) */
  termEncajeBondIntegrationPct?: number;
  /** Productive / PyME credit quota (0%, 5%, 10%, 15%): conditional encaje deduction for regulated lending */
  productiveCreditQuotaPct?: number;
  /** Bank FX Net Global Position cap (% of equity: 0%, 10%, 20%, 30%) */
  pgnmLimitPct?: PgnmLimitPct;
  /** Exchange Rate Regime (derived automatically from cepoLayers when toggled) */
  exchangeRegime: ExchangeRegime;
  /** Layered FX controls (Cepo por Capas — Flujo Corriente) */
  cepoLayers: CepoLayers;
  /** Accumulated Stock Cepo Restriction: legacy commercial debt & dividend repatriation queue */
  cepoStockDebtRestriction?: boolean;
  /** Monthly controlled devaluation rate (%) when using crawling-peg (0 to 15) */
  crawlingPegRatePct: number;
  /** FX Market Intervention in USD Millions (-2000 sell reserves, +2000 buy reserves) */
  fxInterventionUsdM: number;
  /** Enable automatic scheduled USD purchases when FX gap < 15% and official FX is in lower third of FX band */
  conditionalBuyEnabled?: boolean;
  /** Scheduled conditional USD purchase quota (USD Millions, 0 to 2000) */
  conditionalBuyQuotaUsdM?: number;
  /** When true, conditional FX purchases operate in "Libre" (unbounded market-surplus) mode instead of a fixed USD cap */
  conditionalBuyUnlimited?: boolean;
  /** Enable intraday FX Volatility Circuit Breaker (±2.5% threshold flash ROFEX/micro-intervention) */
  fxCircuitBreakerEnabled?: boolean;
  /** Configurable Export Blend Scheme (Official / CCL split) */
  exportBlendScheme?: ExportBlendScheme;
  /** Monetary Sterilization % (0 to 100): % of peso issuance from USD purchases absorbed via BCRA Letras */
  sterilizationPct: number;
  /** BCRA Letras auction strategy: cap interest rate vs absorb 100% of target liquidity */
  sterilizationStrategy: SterilizationAuctionStrategy;
  /** 3-month USD Futures (ROFEX) selling intensity */
  rofexIntervention: RofexInterventionLevel;
  /** Custom ROFEX / Matba USD futures intervention volume in USD Millions (0..3000) */
  rofexCustomUsdM?: number;
  /** ROFEX / Matba futures tenor in months (3M or 6M) */
  rofexTenorMonths?: 3 | 6;
  /** Whether to grant Treasury monetary assistance (fiscal money printing) */
  treasuryAssistance: boolean;
  /** Etapa 5: Transactional USD currency competition (remonetización en dólares) */
  currencyCompetitionEnabled?: boolean;
  /** Etapa 5: Allow domestic USD credit to non-exporter sectors */
  usdCreditNonExportersEnabled?: boolean;
  /** Bimonetarismo Transaccional Operativo (cuentas sueldo, QR, débito y cheques en Argendólares; se habilita con IPC < 2,5% x 3 turnos y reservas netas > 0) */
  transactionalBimonetarismEnabled?: boolean;
  /** Encaje diferenciado en USD sobre cuentas transaccionales en Argendólares (15..45%, base 25%) */
  usdTransactionalEncajePct?: number;
  /** Percepciones impositivas / Dólar Tarjeta (0..60%) para regular turismo emisivo y cuenta servicios */
  dollarCardPerceptionPct?: number;
  /** Regulación BCRA / CNV sobre rampas peso-cripto (USDT) y operatoria bursátil */
  cnvCryptoTightening?: CnvCryptoRegulationMode;
  /** Etapa 5: Share of Letras/LECAPs issuance indexed to CPI (CER %) vs Fixed Nominal Rate */
  cerIssuanceSharePct?: CerIssuanceSharePct;
  /** Etapa 5: Coordinated public utility tariff update pace with Economy Ministry */
  utilityTariffPace?: UtilityTariffPace;
  /** Etapa 9: Active fiscal, debt auction, and federal negotiation levers when playing as Economy Minister */
  ministerPolicy?: EconomyMinisterPolicy;
  /** El Atril: Tono discursivo seleccionado en Palacio de Hacienda */
  ministerSpeechTone?: MinisterSpeechTone;
  /** El Atril: Declaración personalizada adicional en Palacio de Hacienda */
  ministerCustomDeclaration?: string;
  /** Official Board Statement / Forward Guidance (max 300 chars) */
  statement: string;
}

// --- Etapa 6: Poder Normativo BCRA (Comunicaciones "A" Directas) ---

export type WalletEncajePct = 0 | 10 | 20 | 30;
export type ExporterSettlementDays = 15 | 30 | 90 | 180;
export type ImporterAccessMode = 'spot' | '30-60-90' | 'administered';
export type ConsumerCreditMode = 'inactive' | 'moderate' | 'aggressive';
export type CorporateDebtAccessPct = 0 | 40 | 100;

export interface NormativaComAState {
  /** Reserve requirement on virtual wallets & money market funds (0 | 10 | 20 | 30%) */
  walletEncajePct: WalletEncajePct;
  /** Max settlement days in MULC for exporters (15 | 30 | 90 | 180) */
  exporterSettlementDays: ExporterSettlementDays;
  /** Importer MULC payment schedule */
  importerAccessMode: ImporterAccessMode;
  /** Credit card revolving cap & reduced-encaje consumer installment lines */
  consumerCreditMode: ConsumerCreditMode;
  /** Official FX market access share for private corporate debt maturities & remittances (0 | 40 | 100%) */
  corporateDebtAccessPct: CorporateDebtAccessPct;
  /** Last monthly notice summarizing Comunicación "A" effects */
  lastNotice?: string | null;
}

// --- Etapa 6: Iniciativa Legislativa, Dictamen Presupuestario y Entes Estatales ---

export type BcraBillId =
  | 'charter-single-mandate'
  | 'ban-treasury-advances'
  | 'capital-repatriation-cera'
  | 'currency-competition-law';

export type BudgetOpinionChoice = 'endorse' | 'warn-inconsistency';

export type StateEntityAgreementId = 'anses-fgs' | 'banco-nacion' | 'enarsa-cammesa';

export interface BcraBillRecord {
  id: BcraBillId;
  status: 'available' | 'enacted' | 'rejected';
  lastAttemptMonth?: number;
  voteSharePct?: number;
}

export interface GovernanceLegislationState {
  bills: Record<BcraBillId, BcraBillRecord>;
  /** Last formal technical opinion issued on the National Budget */
  lastBudgetOpinion: BudgetOpinionChoice | null;
  lastBudgetOpinionMonth: number | null;
  /** Active operational agreements with State Entities */
  activeEntities: Record<StateEntityAgreementId, boolean>;
  /** Latest notice from legislative/state coordination actions */
  lastNotice?: string | null;
}

// --- Etapa 6: Análisis Cuantitativo Avanzado y Modo Fantasma ---

export interface BaseMoneyFactorEntry {
  month: number;
  dateLabel: string;
  sectorExternoTrn: number;
  sectorPublicoTrn: number;
  interesesLicitacionesTrn: number;
  omaRedescuentosFuturosTrn: number;
  netVariationTrn: number;
}

export interface YieldCurvePoint {
  tenorLabel: '1d' | '30d' | '90d' | '180d' | '365d';
  instrument: string;
  implicitTnaPct: number;
  implicitTemPct: number;
  expectedRemTemPct: number;
  realSpreadTemPp: number;
}

export type PreTurnStressShockId =
  | 'commodities-drop-20'
  | 'ccl-jump-15'
  | 'plazo-fijo-drop-25';

export interface PreTurnStressResult {
  shockId: PreTurnStressShockId;
  label: string;
  summary: string;
  projectedMonthlyInflation: number;
  inflationDeltaPp: number;
  projectedNetReservesUsdM: number;
  reservesDeltaUsdM: number;
  projectedFxGap: number;
  fxGapDeltaPp: number;
  projectedActivityIndex: number;
  activityDeltaPts: number;
  projectedBanksHealth: number;
  banksDeltaPts: number;
  severity: 'moderate' | 'high' | 'critical';
}

export interface GhostRunPoint {
  month: number;
  monthlyInflation: number;
  netReservesUsdM: number;
  fxGap: number;
  activityIndex: number;
}

export interface GhostRunData {
  label: string;
  seed: string | null;
  scenarioId: string;
  points: GhostRunPoint[];
}

// --- Etapa 6: Regímenes Irreversibles y Sala de Crisis 3 Fases ---

export type IrreversibleRegimeType =
  | 'none'
  | 'strict-currency-board'
  | 'full-dollarization';

export type CrisisRoomScenarioId =
  | 'external-court-ruling'
  | 'simultaneous-fx-bank-run'
  | 'imf-program-rupture';

export type CrisisRoomPhase = 1 | 2 | 3;

export type CrisisRoomChoiceId = 'hawkish' | 'pragmatic' | 'interventionist';

export interface CrisisRoomPhaseLog {
  phase: CrisisRoomPhase;
  phaseName: string;
  choiceId: CrisisRoomChoiceId;
  choiceLabel: string;
  marketReaction: string;
}

export interface CrisisRoomEvent {
  id: string;
  scenarioId: CrisisRoomScenarioId;
  month: number;
  title: string;
  subtitle: string;
  currentPhase: CrisisRoomPhase;
  marketTensionScore: number;
  cumulativeReservesDeltaUsdM: number;
  cumulativeFxGapDeltaPp: number;
  cumulativeCredibilityDelta: number;
  cumulativeBanksDelta: number;
  cumulativeActivityDelta: number;
  cumulativeCountryRiskDeltaBps: number;
  phaseLogs: CrisisRoomPhaseLog[];
}

// --- Etapa 7: Provincias, Crowding-Out, Microestructura, Inteligencia y Delegación ---

export type ProvincialQuasiCurrencyChoice =
  | 'pending'
  | 'accept-partial-encaje'
  | 'reject-demonetize';

export interface ProvincialQuasiCurrencyState {
  active: boolean;
  issuingProvinces: string[];
  /** Circulating provincial scrip stock as % of Monetary Base (0..18%) */
  stockPctBase: number;
  choice: ProvincialQuasiCurrencyChoice;
  triggeredMonth: number | null;
  lastNotice: string | null;
}

export interface CrowdingOutState {
  /** Private sector productive credit measured as % of GDP (range 3.0%..28.0%, neutral ~10.5%) */
  privateCreditPctGdp: number;
  /** Consecutive months with high reserve requirements or heavy remunerated overhang */
  highAbsorptionStreak: number;
  /** Monthly variation in private credit (% of GDP) */
  monthlyCreditDeltaPct: number;
  /** Activity drag points caused by sustained financial disintermediation */
  activityDragPts: number;
  statusLabel: 'Sano' | 'En Tensión' | 'Desintermediación Severa';
  lastNotice: string | null;
}

export interface ArcaFxAuditState {
  active: boolean;
  eligible: boolean;
  lastRecoveredUsdM: number;
  lastNotice: string | null;
}

export type FciCaucionCapPct = 100 | 60 | 35 | 15;

export type RofexLongLegLevel = 'none' | 'moderate' | 'strong';

export interface RofexCurvePoint {
  tenorLabel: '1M' | '3M' | '6M';
  impliedMonthlyDevalPct: number;
  officialCrawlingPct: number;
  spreadPp: number;
}

export interface MicrostructureState {
  /** Local banks designated as Market Makers for ARS Letras & Treasury Bonds */
  marketMakersEnabled: boolean;
  /** Regulatory cap (%) Money Market / FCI funds can place in 1-day cauciones/pases (100 = sin tope) */
  fciCaucionCapPct: FciCaucionCapPct;
  /** Surgical ROFEX intervention in the long leg (3M–6M) to anchor forward expectations without spot USD drain */
  rofexLongLegIntervention: RofexLongLegLevel;
  lastNotice: string | null;
}

export interface OffTheRecordIntelItem {
  id: string;
  source: string;
  category: 'mesa-externa' | 'hacienda' | 'gremios' | 'provincias' | 'bancos' | 'agro';
  headline: string;
  hint: string;
  urgency: 'info' | 'warning' | 'critical';
}

export interface InstitutionalCapitalState {
  /** Presidential institutional capital / backing meter (0..100) */
  score: number;
  deltaLastTurn: number;
  /** True if score hit 0 during an active currency or banking run (Board support collapse) */
  boardSupportLost: boolean;
  statusLabel: 'Sólido' | 'Estable' | 'Desgastado' | 'Fractura de Directorio';
  lastReason: string | null;
}

export type OperationalHorizon = 'all' | 'monthly' | 'quarterly' | 'structural';

export interface GranularDelegationConfig {
  encajes: boolean;
  blendMulc: boolean;
  marketMicrostructure: boolean;
  normativaComA: boolean;
}

// --- Etapa 8: Rezagos Monetarios Realistas, Órdenes Permanentes, Calendario 6M, Alertas y Actas T+3m ---

export interface MonetaryLagEntry {
  month: number;
  realRateDiffPct: number;
  encajeDeltaPct: number;
  activityIndex: number;
}

export interface ConditionalStandingOrderConfig {
  enabled: boolean;
  /** Desired monthly real spread over REM 3M (e.g. +2.0 pp) */
  targetRealSpreadPp: number;
  /** Monthly spot USD purchase amount (USD M) while FX gap < maxFxGapToBuyPct */
  monthlyFxBuyUsdM: number;
  /** Buy USD only while FX gap is below this % (e.g. 10%) */
  maxFxGapToBuyPct: number;
  /** Pause autopilot and alert immediately if FX gap exceeds this % (e.g. 15%) */
  pauseOnFxGapAbovePct: number;
  /** Pause autopilot if a Political shock or High/Critical shock occurs */
  pauseOnPoliticalOrCriticalShock: boolean;
  /** Maximum consecutive months to auto-advance per execution (3 or 6) */
  maxAutoMonths: 3 | 6;
}

export type EconomicCalendarEventCategory =
  | 'harvest'
  | 'aguinaldo'
  | 'debt-maturity'
  | 'imf'
  | 'election';

export interface EconomicCalendarEvent {
  id: string;
  label: string;
  shortLabel: string;
  category: EconomicCalendarEventCategory;
  tone: 'emerald' | 'amber' | 'red' | 'sky';
  detail: string;
}

export interface EconomicCalendarMonth {
  month: number;
  dateLabel: string;
  isCurrent: boolean;
  events: EconomicCalendarEvent[];
}

export type TabAlertLevel = 'green' | 'amber' | 'red';

export interface ThematicTabAlert {
  level: TabAlertLevel;
  reason: string;
}

export interface ThematicTabAlertsMap {
  balance: ThematicTabAlert;
  normativa: ThematicTabAlert;
  external: ThematicTabAlert;
}

export interface BoardMinutesT3Outcome {
  evaluatedAtMonth: number;
  evaluatedDateLabel: string;
  inflationDeltaPp: number;
  reservesDeltaUsdM: number;
  fxGapDeltaPp: number;
  activityDeltaPts: number;
  verdict: 'efectiva' | 'mixta' | 'costosa';
  verdictLabel: string;
}

export interface BoardMinutesEntry {
  id: string;
  month: number;
  dateLabel: string;
  decisionSummary: string;
  policyRateTna: number;
  anchorLabel: string;
  fxInterventionUsdM: number;
  cepoActiveCount: number;
  hadStatement: boolean;
  baselineInflation: number;
  baselineReservesUsdM: number;
  baselineFxGap: number;
  baselineActivity: number;
  t3Outcome: BoardMinutesT3Outcome | null;
}

export interface MacroSnapshot {
  /** 1 to 48 during mandate (negative or 0 for pre-mandate trailing baseline) */
  month: number;
  /** Display label e.g. "Ene 2027" */
  dateLabel: string;
  /** Monthly CPI inflation (%) */
  monthlyInflation: number;
  /** Market Expectations Survey (Encuesta REM) 3-month ahead expected monthly inflation (%) */
  remInflation3m: number;
  /** Year-over-Year compounded inflation (%) */
  annualInflation: number;
  /** Official Exchange Rate (ARS per USD) */
  officialFx: number;
  /** Financial Dollar (CCL/MEP, ARS per USD) */
  financialFx: number;
  /** Exchange Rate Gap (%) = ((financialFx / officialFx) - 1) * 100 */
  fxGap: number;
  /** Multilateral Real Exchange Rate Index (ITCRM - Base 100; <80 atraso, >120 competitivo) */
  itcrm: number;
  /** Net International Reserves (USD Millions, liquid own reserves; can be negative down to -8000M) */
  netReservesUsdM: number;
  /** Private USD deposit bank reserve requirements held at BCRA (USD Millions, base ~8000M) */
  usdDepositEncajesUsdM?: number;
  /** Activated external Swaps / Repo lines counted inside Gross Reserves (USD Millions) */
  activeSwapsUsdM?: number;
  /** Gross International Reserves (USD Millions) = Net + Encajes + Swaps (min 0) */
  grossReservesUsdM?: number;
  /** Exponential monthly probability (%) of USD deposit flight when net reserves fall below -USD 2.000M */
  usdDepositFlightRiskPct?: number;
  /** Monetary Base (Trillions ARS / Billones $) */
  monetaryBaseTrn: number;
  /** Remunerated Liabilities - Leliqs / Pases / Letras BCRA (Trillions ARS / Billones $) */
  remuneratedLiabilitiesTrn: number;
  /** Combined Broad Money Supply (Base + Remunerated Liabilities in Trillions ARS) */
  totalMonetaryStockTrn: number;
  /** Economic Activity Index (Base 100) */
  activityIndex: number;
  /** BCRA Institutional Credibility (0 to 100) */
  credibility: number;
  /** Policy Rate TNA (%) active in this month */
  policyRateTna: number;
  /** Policy Rate TEM (%) equivalent active in this month */
  policyRateTem: number;
  /** Reserve requirement (%) active in this month */
  reserveRequirementPct: number;
  /** Exchange regime active in this month */
  exchangeRegime: ExchangeRegime;
  /** Active layered FX controls */
  cepoLayers: CepoLayers;
  /** Global macro context (US Fed rate & Commodities index) */
  globalContext: GlobalContextState;
  /** Factor-by-factor breakdown explaining why inflation & reserves changed on this turn */
  lastTurnBreakdown?: TurnOutcomeBreakdown;
  /** Whether the one-time +15 credibility unified free-float bonus has already been granted */
  unifiedFloatBonusGranted?: boolean;
  /** Treasury monthly financing request (Trillions ARS) */
  treasuryDeficitTrn: number;
  /** Political tension with Ministry of Economy (0 to 100) */
  politicalTension: number;
  /** Sector pressure relations (0 to 100) */
  sectors: SectorRelations;
  /** Active Repo Rate ceiling TNA (%) active in this month */
  activeRepoRateTna?: number;
  /** Minimum retail Plazo Fijo TNA (%) active in this month */
  minPlazoFijoRateTna?: number;
  /** Active Letras term bonus (%) */
  term90DayBonusPct?: Term90DayBonusPct;
  /** Active target tenor (30, 90, or 180 days) for Letras term bonus */
  termBonusTenorDays?: TermBonusTenorDays;
  /** Active Bank FX Net Global Position cap (% of equity) */
  pgnmLimitPct?: PgnmLimitPct;
  /** Active Export Blend Scheme */
  exportBlendScheme?: ExportBlendScheme;
  /** Active Official Nominal Anchor Regime and commitment tracking */
  nominalAnchor?: NominalAnchorState;
  /** 6-Month BCRA Remunerated Debt Maturity Wall & Voluntary Swap state */
  maturityWall?: MaturityWallState;
  /** Active Economy Minister in office (profile, alignment streak, tenure) */
  minister?: EconomyMinisterState;
  /** High-impact headline if a cabinet reshuffle occurred on this turn */
  lastCabinetEvent?: string | null;
  /** Electoral outcome recorded on legislative (Month 24) or presidential (Month 48) elections */
  lastElectionOutcome?: ElectionOutcome | null;
  /** Scenario identifier carried on snapshot for scenario-specific macroeconomic rules */
  scenarioId?: ScenarioId;
  /** True while the rigid 1:1 Currency Board (Caja de Conversión) peg is active */
  currencyBoardActive?: boolean;
  /** True when Dutch Disease (ITCRM < 75 during commodity boom) is hurting local industry */
  dutchDiseaseActive?: boolean;
  /** True once the Phase 2 commodity crash (Month 21) has triggered in Súper Ciclo */
  commodityCrashTriggered?: boolean;
  /** Latest scenario-specific special event headline */
  scenarioSpecialEvent?: string | null;
  /** Current Sovereign/Monetary Credit Rating & Semestral Agency tracking */
  creditRating?: CreditRatingState;
  /** Dynamic victory targets adapted to the procedurally generated starting point */
  victoryTargets?: VictoryTargetsConfig;
  /** Capital Markets state: S&P Merval USD CCL, Country Risk (pb), AL30D parity & 6 Panel Líder ADRs */
  capitalMarkets?: CapitalMarketsSnapshot;
  /** Selected BCRA President Archetype carrying passive strategic strengths and trade-offs */
  presidentArchetype?: PresidentArchetypeId;
  /** Temporary Export Dollar differential regime (2 active turns + 6-month cooldown) */
  exportDollar?: ExportDollarState;
  /** Active short-term Off-The-Record board leak event ("Filtración en la City") */
  activeCityLeak?: CityLeakEvent | null;
  /** Active 2-turn credibility commitments from officially denying a City press leak */
  activeDenialCommitments?: CityLeakDenialCommitment[];
  /** Latest resolution/penalty notice from City press leaks or broken denials */
  lastLeakNotice?: string | null;
  /** Dynamic 6-turn behavioral reputation badge displayed alongside the BCRA President */
  managementStyle?: ManagementStyleBadge | null;
  /** Starting month of the player's mandate (1 for standard, 10-20 for emergency relief, 22 for silla-caliente) */
  mandateStartMonth?: number;
  /** Consecutive months with BCRA Credibility at 0% (dismissal requires 2 consecutive months from Turn 4+) */
  consecutiveZeroCredibilityMonths?: number;
  /** Consecutive months with Economy Ministry relation at 0% (dismissal requires 2 consecutive months from Turn 4+) */
  consecutiveZeroMinistryMonths?: number;
  /** Latest notice from intramonth LELINK Dollar-Linked note auction */
  lastLelinkNotice?: string | null;
  /** Latest notice from intramonth Open Market Operation (OMA) */
  lastOmaNotice?: string | null;
  /** Differentiated Peso Sight Deposit Reserve Requirement (%) */
  encajePesoSightPct?: number;
  /** Differentiated Peso Time Deposit Reserve Requirement (%) */
  encajePesoTermPct?: number;
  /** Differentiated USD Deposit Reserve Requirement (%) */
  encajeUsdPct?: number;
  /** Share of Term Peso Reserve Requirements integrated with Treasury Bonds (%) */
  termEncajeBondIntegrationPct?: number;
  /** Active Productive / PyME Credit Quota (%) */
  productiveCreditQuotaPct?: number;
  /** Whether Stock Cepo restriction on legacy commercial debt & dividends is active */
  cepoStockDebtRestriction?: boolean;
  /** Accumulated unpaid importer commercial debt & trapped dividends stock (USD Billions) */
  commercialDebtStockUsdB?: number;
  /** Outstanding BOPREAL bonds issued to settle commercial debt backlog (USD Millions) */
  boprealLiabilityUsdM?: number;
  /** Latest notice from intramonth BOPREAL debt settlement auction */
  lastBoprealNotice?: string | null;
  /** Activated external Swap / Repo tranche identifiers */
  activeSwapTranches?: SwapTrancheId[];
  /** Latest notice from Swap / Repo tranche activation or repayment */
  lastSwapTrancheNotice?: string | null;
  /** Treasury Non-Marketable IOUs held in BCRA Assets (Letras Intransferibles, USD Millions) */
  letrasIntransferiblesUsdM?: number;
  /** Calculated Real Patrimonial Solvency indicator of the BCRA balance sheet */
  realSolvency?: RealSolvencyMetrics;
  /** Explicit mandate length in months (48 for campaign, 12 for short challenges) */
  mandateLengthMonths?: number;
  /** Accumulated market credibility memory (consistency vs distrust premium) */
  marketMemory?: MarketMemoryState;
  /** Pending or recently acted Congress legislative bill threatening BCRA charter */
  activeLegislativeBill?: LegislativeAgendaEvent | null;
  /** Latest outcome notice from Legislative Agenda defense or enactment */
  lastLegislativeNotice?: string | null;
  /** Dynamic cumulative traits unlocked during the President's tenure */
  presidentTraits?: PresidentTraitTreeState;
  /** Treasury Current Account balance deposited at BCRA (Trillions ARS) — absorbs or injects Base Money */
  treasuryAccountBalanceTrn?: number;
  /** Latest monthly net liquidity impact of Treasury Current Account (+ = absorbed from street, - = injected into street) */
  lastTreasuryAccountFlowTrn?: number;
  /** Active monthly Fiscal-Monetary Coordination Pact with Economy Ministry */
  activeFiscalPact?: ActiveFiscalPact | null;
  /** Latest resolution/feedback notice from Fiscal-Monetary Coordination panel */
  lastFiscalCoordinationNotice?: string | null;
  /** Latest outcome notice from Annual BCRA Accounting Profit Distribution */
  lastProfitDistributionNotice?: string | null;
  /** Bilateral PBOC China Swap free-use tranche state for import settlements */
  chinaSwapFreeUse?: ChinaSwapFreeUseState;
  /** Bilateral Brazil BCB SML local-currency trade system state */
  smlBrazil?: BilateralSmlBrazilState;
  /** Semestral Investor Roadshow (Wall Street / London) state compressing Country Risk */
  investorRoadshow?: InvestorRoadshowState;
  /** Multilateral development credits (BID / World Bank / CAF) state */
  multilateralCredits?: MultilateralCreditState;
  /** Consecutive turns maintaining zero Treasury printing + coordinated monetary policy */
  fiscalDisciplineStreak?: number;
  /** Monthly Treasury debt interest service cost (Trillions ARS) contributing to financial fiscal balance */
  treasuryInterestCostTrn?: number;
  /** Unbounded monthly Treasury financial balance (Trillions ARS: <0 financial surplus, >0 financial deficit) */
  treasuryFinancialBalanceTrn?: number;
  /** Latest allocation of Treasury surplus (BCRA Treasury Account deposit + Letras buyback + FX debt buffer) */
  lastTreasurySurplusAllocation?: TreasurySurplusAllocation | null;
  /** Accumulated USD cushion purchased by Treasury out of fiscal surplus */
  treasuryFxBufferUsdM?: number;
  /** Active Argentine Congressional political party composition & reactions */
  congress?: CongressionalBalanceState;
  /** Etapa 5: Bimonetarism & transactional USD currency competition state */
  bimonetarism?: BimonetarismState;
  /** Etapa 5: Debt microstructure (CER vs Fixed LECAPs) and sovereign buybacks */
  debtMicrostructure?: DebtMicrostructureState;
  /** Etapa 5: Union wage bargaining (CGT/CTA) & public utility tariffs/subsidies */
  unionTariff?: UnionTariffState;
  /** Etapa 5: Pending banking stress & contagion Black Swan event */
  pendingBankingStress?: BankingStressEvent | null;
  /** Etapa 5: Latest resolution notice from Banking Stress event */
  lastBankingStressNotice?: string | null;
  /** Etapa 5: BCRA Gold reserves abroad (BIS/London) & Gold Repo operations */
  goldOperations?: GoldOperationsState;
  /** Etapa 6: Direct BCRA Board Comunicaciones "A" regulatory levers */
  normativaComA?: NormativaComAState;
  /** Etapa 6: Legislative bills pushed by BCRA, Budget Technical Opinion, and State Entities */
  governance?: GovernanceLegislationState;
  /** Etapa 6: Monthly Monetary Base variation decomposition history */
  baseMoneyFactorsHistory?: BaseMoneyFactorEntry[];
  /** Etapa 6: Structural irreversible monetary regime enacted */
  irreversibleRegime?: IrreversibleRegimeType;
  /** Etapa 6: Whether player accepted reelection for Months 49-96 */
  secondMandateActive?: boolean;
  /** Etapa 6: Pending 3-phase intraturn Crisis Room event */
  pendingCrisisRoom?: CrisisRoomEvent | null;
  /** Etapa 6: Latest resolution notice from Crisis Room */
  lastCrisisRoomNotice?: string | null;
  /** Etapa 6: Number of Crisis Room events already triggered in this mandate */
  crisisRoomCount?: number;
  /** Etapa 7: Provincial quasi-currencies (Patacones/Bocade) during severe fiscal-recession squeeze */
  provincialQuasiCurrency?: ProvincialQuasiCurrencyState;
  /** Etapa 7: Private credit to GDP (% PBI) & sustained financial disintermediation (Crowding-Out) */
  crowdingOut?: CrowdingOutState;
  /** Etapa 7: Joint BCRA / Aduana / ARCA FX under/over-invoicing audits (unlocked when fxGap > 35%) */
  arcaFxAudit?: ArcaFxAuditState;
  /** Etapa 7: Market Makers, FCI/Cauciones regulatory cap & surgical ROFEX 3M–6M intervention */
  microstructure?: MicrostructureState;
  /** Etapa 7: 2–3 pre-turn confidential "Off the Record" City intelligence leaks */
  offTheRecordIntel?: OffTheRecordIntelItem[];
  /** Etapa 7: Institutional Capital / Temple of the BCRA President (0..100) */
  institutionalCapital?: InstitutionalCapitalState;
  /** Etapa 8: Rolling 4-turn transmission pipeline for 2-4 month monetary lags (core CPI, Activity, Tax Revenue) */
  monetaryLagPipeline?: MonetaryLagEntry[];
  /** Etapa 8: Chronological Board Minutes log with automatic T+3m outcome backfilling */
  boardMinutes?: BoardMinutesEntry[];
  /** Etapa 9: Playable role for this mandate ('bcra-president' default or 'economy-minister') */
  playerRole?: PlayerRole;
  /** Etapa 9: Persistent state for Economy Minister mode & AI-controlled BCRA counterpart */
  ministerModeState?: EconomyMinisterModeState;
  /** Jurisdicción BCRA: Superintendencia de Entidades Financieras (SEFyC) y Dictámenes de Sostenibilidad */
  sefycSupervision?: SefycSupervisionState;
  /** Programa Económico / Ancla Fiscal seleccionado en Hacienda */
  fiscalProgram?: FiscalProgramId;
  /** Identidad institucional elegida en el BCRA */
  bcraIdentityName?: string;
  /** Expansión Final: Geopolítica (Moody's/S&P/Fitch, MSCI, Washington-Beijing, Carry Trade) */
  geopolitics?: GeopoliticsGlobalState;
  /** Expansión Final: Microeconomía de la calle (Canuto/Argendólares, Costo Argentino ITCRM, Conflictividad Sectorial) */
  microStreet?: MicroStreetState;
  /** Expansión Final: Dinámica de Gabinete, Imagen Presidencial y Cumbre Mesa Chica */
  cabinetDynamics?: CabinetDynamicsState;
  /** Mecánicas Estructurales Argentinas (Silobolsas, BM/PBI & Cheques, Inflación Reprimida, Puts, Laboral/ANSES, Dólar Reposición) */
  structuralMechanics?: StructuralMechanicsState;
  /** Stock retenido en silobolsas (Millones de Tn) — espejo directo de structuralMechanics.silobolsasStock */
  silobolsasStock?: number;
  /** Colchón acumulado de inflación reprimida (%) — espejo directo de structuralMechanics.inflacionReprimida */
  inflacionReprimida?: number;
  /** Segunda ola de 5 mecánicas estructurales: Ciclo Ganadero, ROFEX vendido, Insumos Importados, Fondos Fiduciarios/Cajas Provinciales y Bimonetarismo Transaccional */
  structuralWave2?: StructuralWave2State;
  /** Stock Ganadero (Base 100) — espejo directo de structuralWave2.stockGanadero */
  stockGanadero?: number;
  /** Stock de Insumos Importados (%) — espejo directo de structuralWave2.stockInsumosImportadosPct */
  stockInsumosImportados?: number;
  /** Tercera ola de 5 mecánicas estructurales: Empresas Públicas, Crédito Privado/UVA, Turismo/Percepciones, Deuda Provincial Ley NY y Deuda Comercial/BOPREAL */
  structuralWave3?: StructuralWave3State;
  /** Déficit operativo mensual consolidado de empresas públicas (B ARS/mes, positivo = pérdida fiscal, ej. 0.25 = -$0,25 B/mes) */
  deficitEmpresasPublicas?: number;
  /** Crédito al Sector Privado (% PBI) — espejo sincronizado de crowding-in y préstamos UVA */
  creditoPrivadoPBI?: number;
  /** Stock de deuda comercial importadora acumulada (USD B) — espejo directo de commercialDebtStockUsdB */
  deudaComercialImportadores?: number;
  /** Sistema Completo de PBI y Cuentas Nacionales */
  pbiNominalUSD?: number;
  pbiRealIndice?: number;
  emaeMensual?: number;
  emaeInteranual?: number;
  pbiPerCapitaUSD?: number;
  deudaPbiRatio?: number;
  deficitFiscalPbi?: number;
  nationalAccounts?: NationalAccountsState;
  /** Cuarta ola de 5 mecánicas estructurales: Balanza Energética/Vaca Muerta, Apertura Asimétrica, Dólar Cripto USDT/CNV, Obras Sociales/Prepagas y Litigios CIADI/Seguridad Jurídica */
  structuralWave4?: StructuralWave4State;
  /** Espejo directo: Balanza Energética Anualizada (USD B) */
  balanzaEnergeticaAnual?: number;
  /** Espejo directo: Capacidad efectiva de evacuación de oleoductos y gasoductos de Vaca Muerta (%) */
  capacidadEvacuacionDuctos?: number;
  /** Espejo directo: Cotización Dólar Cripto USDT 24/7 (ARS) */
  dolarCriptoUsdtFx?: number;
  /** Espejo directo: Índice de Seguridad Jurídica (0..100) */
  seguridadJuridica?: number;
  /** Núcleo temporal y de caja: Cola de rezagos reales, Niebla estadística INDEC y Flujo de Caja CUT */
  temporalCash?: TemporalCashState;
  /** Espejo directo: Cola de efectos diferidos de política económica */
  delayedEffectsQueue?: DelayedPolicyEffect[];
  /** Espejo directo: Saldo líquido en pesos de la Cuenta Única del Tesoro (B ARS) */
  cajaCUT?: number;
  /** Modal de priorización de pagos en crisis de liquidez CUT */
  pendingCashCrisis?: PendingCashCrisisEvent | null;
  /** Tensión real doctrinal BCRA ↔ Ministro de Economía (Mesa Económica) */
  counterpartRivalry?: CounterpartRivalryState;
  /** Conflicto de gabinete que obliga al Presidente a arbitrar o pedir renuncia */
  pendingCabinetArbitration?: PendingCabinetArbitrationEvent | null;
  /** Registro de la bala táctica aplicada en Quincena 2 del último mes cerrado */
  lastTacticalBulletLabel?: string | null;
  /** Historial reciente de mesas de negociación "Toma y Daca" */
  negotiationHistory?: NegotiationHistoryRecord[];
  /** Semilla única aleatoria de la partida para el Director de Eventos */
  worldSeed?: string;
  /** Estado interno del Director de Eventos Sistémico y Aleatorio */
  eventDirector?: EventDirectorState;
  /** Evento sistémico dinámico pendiente de respuesta del jugador */
  pendingSystemicEvent?: ActiveSystemicEvent | null;
}

// --- Expansión Final: Geopolítica, Microeconomía Sectorial, Gabinete y Libro Blanco ---

export type MsciClassification = 'standalone' | 'frontera' | 'emergente';

export interface ThreeAgencyRatings {
  moodys: string;
  sp: string;
  fitch: string;
}

export interface GeopoliticsGlobalState {
  agencies: ThreeAgencyRatings;
  msciStatus: MsciClassification;
  selectiveDefaultActive: boolean;
  tradeLinesClosed: boolean;
  msciLastInflowUsdM: number;
  lastMsciChangeLabel: string | null;
  lastReviewMonth: number;
  /** Washington vs. Beijing diplomatic tension (0..100) triggered by PBOC Swap or Chinese capital deals */
  washingtonBeijingTensionPct: number;
  imfTargetHardeningActive: boolean;
  imfExtraReserveTargetUsdM: number;
  imfReviewDelayTurns: number;
  /** Short-term Carry Trade ("Capitales Golondrina") stock in local assets (USD M) */
  carryTradeStockUsdM: number;
  carryTradeMonthlyFlowUsdM: number;
  carryTradeUnwindRiskPct: number;
  carryTradeUnwindActive: boolean;
  lastGeopoliticsNotice: string | null;
}

export type SectoralConflictType =
  | 'none'
  | 'camioneros-transporte'
  | 'la-bancaria'
  | 'mesa-de-enlace-lockout';

export type SectoralConflictChoice = 'negotiate-concession' | 'hold-firm';

export interface ActiveSectoralConflict {
  type: Exclude<SectoralConflictType, 'none'>;
  title: string;
  unionOrChamber: string;
  triggerReason: string;
  turnsRemaining: number;
  exportsImpactUsdM: number;
  supplyInflationPp: number;
  activityImpactPts: number;
  fxGapImpactPp: number;
  silobolsaRetainedUsdM: number;
  resolvedChoice: SectoralConflictChoice | null;
}

export interface MicroStreetState {
  /** Private USD outside the banking system ("Dólares del colchón / Canuto") in USD Billions */
  mattressDollarsUsdB: number;
  /** Private local USD deposits ("Argendólares") in USD Billions */
  argendollarsDepositsUsdB: number;
  /** Latest month USD channeled from mattress into local banks (USD Billions) */
  lastMonthChanneledUsdB: number;
  /** Annualized growth rate of domestic private USD credit (%) */
  privateFxCreditGrowthPct: number;
  /** True when ITCRM < 85 triggers Argentine Cost in Dollars alert */
  costInDollarsAlert: boolean;
  /** Monthly FX reserve outflow from outbound tourism & card spending abroad (USD M, positive = drain) */
  outboundTourismDrainUsdM: number;
  /** Competitiveness penalty on industrial SMEs & regional economies (activity pts) */
  pymeCompetitivenessPenaltyPts: number;
  /** Active specific sectoral conflict (Camioneros, La Bancaria, Mesa de Enlace) */
  activeConflict: ActiveSectoralConflict | null;
  lastMicroNotice: string | null;
}

export type CabinetMinistryId = 'capital-humano' | 'interior' | 'defensa-infraestructura';

export interface CabinetSummitDilemma {
  id: string;
  month: number;
  ministryId: CabinetMinistryId;
  ministryName: string;
  headline: string;
  demandSummary: string;
  concedeEffectSummary: string;
  refuseEffectSummary: string;
  fiscalCostTrn: number;
  governabilityBonusPct: number;
  approvalBonusPct: number;
  status: 'pending' | 'conceded' | 'refused';
}

export interface PresidentialPressureDemand {
  id: string;
  month: number;
  title: string;
  description: string;
  acceptSummary: string;
  refuseSummary: string;
  status: 'pending' | 'accepted' | 'refused';
}

export interface CabinetDynamicsState {
  /** Presidential public approval rating (5..88%) */
  presidentialApprovalPct: number;
  /** Months left in the initial 6-month political honeymoon */
  honeymoonMonthsLeft: number;
  /** True when honeymoon ended and approval < 35% near elections */
  presidentialPressureActive: boolean;
  /** Active demand from Casa Rosada to soften adjustment */
  presidentialDemand: PresidentialPressureDemand | null;
  /** Quarterly Mesa Chica Cabinet Summit dilemma */
  activeSummit: CabinetSummitDilemma | null;
  lastSummitMonth: number;
  /** Cumulative concessions made in Cabinet/Presidency */
  concessionsCount: number;
  lastCabinetNotice: string | null;
}

// --- Mecánicas Estructurales y Sistémicas de la Economía Argentina ---

export type PutsExecutionChoice = 'honor-puts' | 'deny-puts';

export interface PendingPutsExecutionDilemma {
  triggeredMonth: number;
  triggeredAmountTrn: number;
  triggerReason: string;
  estimatedEmissionTrn: number;
  estimatedCountryRiskSpikeBps: number;
  estimatedBondParityDropPts: number;
}

export interface StructuralMechanicsState {
  // 1. Stock en Silobolsas y Arbitraje del Agro
  /** Stock acumulado en silobolsas (Millones de Tn, rango 0..45) */
  silobolsasStock: number;
  /** Variación mensual del stock en silobolsas (+ retención / - liquidación, Mt) */
  silobolsasDeltaMt: number;
  /** Diferencial mensual: TEM en pesos menos expectativa de devaluación (crawling + brecha) en pp */
  agroArbitrageSpreadPct: number;
  /** Impacto directo sobre liquidación de divisas en el MULC del último turno (USD M) */
  silobolsasFxImpactUsdM: number;
  /** Alerta de retención activa cuando la tasa pierde frente a la expectativa cambiaria */
  agroHoardingAlert: boolean;

  // 2. Apretón Monetario y Cadena de Pagos
  /** PBI nominal anualizado de referencia para computar Base Monetaria / PBI (Billones ARS) */
  nominalGdpAnnualTrn: number;
  /** Relación Base Monetaria / PBI (%) */
  baseMoneyToGdpPct: number;
  /** Índice de Cheques Rechazados (% del volumen compensado, normal ~1,1%) */
  bouncedChecksIndexPct: number;
  /** Alerta de estrangulamiento de cadena de pagos PyME (BM/PBI por debajo del umbral operativo) */
  paymentChainAlert: boolean;
  /** Freno mensual sobre actividad comercial PyME (pts) */
  paymentChainActivityDragPts: number;

  // 3. Colchón de Inflación Reprimida
  /** Inflación reprimida acumulada por atraso tarifario, combustibles y tipo de cambio (%) */
  inflacionReprimida: number;
  /** Variación neta del colchón en el último turno (pp) */
  repressedDeltaPct: number;
  /** Inflación reprimida liberada al IPC mensual en el último turno (pp) */
  repressedReleasedThisTurnPp: number;
  /** Motivo de la liberación o acumulación reciente */
  repressedStatusNote: string;
  /** Alerta cuando el colchón supera 8% o se está liberando al IPC */
  repressedAlert: boolean;

  // 4. Descalce Bancario y Seguros de Liquidez (Puts)
  /** Stock vigente de Puts del BCRA sobre bonos soberanos en cartera bancaria (Billones ARS) */
  putsStockTrn: number;
  /** Exposición de la cartera bancaria a títulos del Tesoro (% de activos) */
  bankSovereignExposurePct: number;
  /** Paridad promedio mark-to-market de bonos del Tesoro en cartera bancaria (Base 100) */
  treasuryBondParityPct: number;
  /** Probabilidad / riesgo de ejecución de Puts (0..100%) */
  putsRiskPct: number;
  /** Alerta activa de descalce / riesgo de ejecución de Puts */
  putsAlert: boolean;
  /** Cooldown para evitar disparos repetidos consecutivos de Puts */
  putsCooldownTurns: number;
  /** Dilema interactivo pendiente si los bancos solicitan ejecutar Puts */
  pendingPutsExecution: PendingPutsExecutionDilemma | null;
  /** Último aviso operativo sobre Puts / descalce bancario */
  lastPutsNotice: string | null;

  // 5. Mercado Laboral Dual y Caja Previsional (ANSES)
  /** Índice de Empleo Privado Registrado (Base 100) */
  formalPrivateEmploymentIdx: number;
  /** Participación de Empleo Informal / Monotributo (% de la fuerza laboral) */
  informalEmploymentSharePct: number;
  /** Variación mensual de informalidad (pp) */
  informalityDeltaPp: number;
  /** Impacto mensual sobre aportes a ANSES y resultado fiscal primario (Billones ARS; <0 erosión) */
  ansesBalanceImpactTrn: number;
  /** Alerta de desplazamiento laboral hacia la informalidad y deterioro de ANSES */
  laborInformalityAlert: boolean;

  // 6. Efecto "Dólar de Reposición" (Brecha > 25%)
  /** Activo cuando la brecha cambiaria supera el 25% */
  replacementDollarActive: boolean;
  /** Porcentaje estimado de listas mayoristas/importadas referenciadas a MEP/CCL (%) */
  replacementDollarSharePct: number;
  /** Sobrecarga directa sobre el IPC mensual por fijación a dólar financiero (pp) */
  replacementDollarInflationPp: number;

  /** Resumen de alertas estructurales activas del turno */
  activeAlertsSummary: string[];
}

// --- Segunda Ola: 5 Mecánicas Estructurales Jurisdiccionales ---

export type BeefPolicyMode = 'mercado-libre' | 'cuotificar-cortes' | 'credito-retencion';

export type LivestockCyclePhase = 'equilibrio' | 'liquidacion' | 'retencion' | 'rebote-escasez';

export type TrustFundId = 'vial' | 'transporte-interior' | 'desarrollo-regional';

export type ProvincialPensionTransfersMode = 'en-tiempo-y-forma' | 'pisar-giros';

export interface StructuralWave2State {
  // 1. Ciclo Ganadero y Precio de la Carne en el IPC
  /** Stock ganadero nacional (Base 100, rango 65..125) */
  stockGanadero: number;
  /** Fase actual del ciclo ganadero */
  livestockPhase: LivestockCyclePhase;
  /** Turnos consecutivos de liquidación de vientres */
  livestockLiquidationStreak: number;
  /** Cola de 6 turnos de rebote futuro del precio de la carne por liquidación previa (pp IPC) */
  meatReboundQueuePp: number[];
  /** Impacto directo de la carne sobre el IPC del último turno (pp; <0 alivio por liquidación, >0 rebote) */
  meatPriceDeltaIpcPp: number;
  /** Política ganadera activa del Ministro de Economía */
  activeBeefPolicyMode: BeefPolicyMode;
  /** Alerta de liquidación severa o rebote cárnico inminente */
  livestockAlert: boolean;
  /** Nota descriptiva del ciclo ganadero */
  livestockStatusNote: string;

  // 2. Mercado de Futuros (ROFEX / Matba) y Posición Vendida del BCRA
  /** Posición vendida abierta total del BCRA en futuros ROFEX / Matba (USD M) */
  rofexSoldPositionUsdM: number;
  /** Strike promedio ponderado de los contratos vendidos ($/USD) */
  rofexAvgStrikeFx: number;
  /** Plazo máximo abierto en cartera ROFEX (0, 3 o 6 meses) */
  rofexMaxTenorMonths: number;
  /** Riesgo mark-to-market de emisión endógena ante un salto cambiario de +25% (Billones ARS) */
  rofexMarkToMarketEmissionRiskTrn: number;
  /** Emisión endógena efectiva pagada al vencimiento de contratos en el último turno (Billones ARS) */
  rofexLastSettlementEmissionTrn: number;
  /** Anclaje de brecha/expectativas logrado hoy por futuros sin gastar reservas (pp) */
  rofexExpectationAnchorPp: number;
  /** Alerta por sobre-exposición vendida o emisión endógena ROFEX */
  rofexAlert: boolean;

  // 3. Stock de Insumos Importados y Cuellos de Botella Industriales
  /** Inventario de insumos importados en fábricas (%, rango 0..100) */
  stockInsumosImportadosPct: number;
  /** Turnos consecutivos con trabas / plazos largos MULC consumiendo inventario */
  importSqueezeTurns: number;
  /** Suspensiones industriales activas (a partir del 3er turno de cuello de botella) */
  industrialSuspensionsActive: boolean;
  /** Freno sobre Actividad / PBI por cuello de botella industrial (pts) */
  industrialBottleneckActivityDragPts: number;
  /** Alivio activo por pagos con dólares propios (BOPREAL / blanqueo / competencia) */
  ownUsdImportsReliefActive: boolean;
  /** Alerta de stock crítico o suspensiones fabriles */
  industrialInputsAlert: boolean;

  // 4. Auditoría de Fondos Fiduciarios y Cajas Previsionales Provinciales (13 provincias)
  /** Fondos fiduciarios discrecionales auditados y disueltos por el Ministro */
  dissolvedTrustFunds: TrustFundId[];
  /** Ahorro fiscal estructural limpio acumulado por disolución (% PBI, hasta +0,30% PBI) */
  trustFundsFiscalSavingGdpPct: number;
  /** Aviso reciente de auditoría de fondos fiduciarios */
  lastTrustFundNotice: string | null;
  /** Modalidad activa de giros compensatorios ANSES a las 13 cajas provinciales no transferidas */
  provincialPensionTransfersMode: ProvincialPensionTransfersMode;
  /** Reclamos judiciales acumulados ante la Corte Suprema por giros pisados (0..13) */
  corteSupremaReclamosCount: number;
  /** Bloqueo legislativo activo de bloques provinciales en el Senado */
  senateFederalBlockadeActive: boolean;
  /** Alerta de conflicto federal / judicialización en Corte Suprema */
  federalPensionAlert: boolean;

  // 5. Bimonetarismo Operativo y Competencia de Monedas
  /** Racha consecutiva de turnos con IPC < 2,5% y Reservas Netas > 0 (requiere 3 para habilitar) */
  lowInflationPositiveReservesStreak: number;
  /** Habilitado para activar Bimonetarismo Transaccional (cuentas sueldo, QR, débito y cheques en Argendólares) */
  transactionalBimonetarismUnlocked: boolean;
  /** Estado activo del Bimonetarismo Transaccional */
  transactionalBimonetarismEnabled: boolean;
  /** Encaje diferenciado en USD para cuentas transaccionales en Argendólares (%) */
  usdTransactionalEncajePct: number;
  /** Tasa de bimonetarismo transaccional de la economía (0..65%) */
  transactionalBimonetarismPct: number;
  /** Capacidad residual de señoreaje / financiamiento vía emisión de pesos (100% -> 40%) */
  seigniorageCapacityPct: number;
  /** Penalización directa sobre reservas por déficit fiscal con señoreaje reducido (USD M) */
  bimonetarismFiscalReservesHitUsdM: number;
  /** Sobrecarga directa sobre Riesgo País por déficit fiscal con señoreaje reducido (pb) */
  bimonetarismFiscalCountryRiskBps: number;
  /** Alerta cuando hay déficit fiscal bajo bimonetarismo avanzado */
  bimonetarismAlert: boolean;

  /** Alertas activas consolidadas de las 5 mecánicas */
  activeAlertsSummary: string[];
}

// --- Tercera Ola de 5 Mecánicas Estructurales Jurisdiccionales ---

export type StateEnterpriseId = 'aerolineas' | 'aysa' | 'trenes' | 'enarsa' | 'correo';

export type StateEnterpriseStatus = 'deficit' | 'sanitizing' | 'balanced' | 'privatized';

export interface StateEnterpriseRecord {
  id: StateEnterpriseId;
  name: string;
  shortLabel: string;
  status: StateEnterpriseStatus;
  /** Déficit mensual actual (B ARS/mes, 0 cuando equilibrada o privatizada) */
  monthlyDeficitTrn: number;
  /** Déficit mensual inicial de referencia (B ARS/mes) */
  initialDeficitTrn: number;
  /** Turnos de saneamiento transcurridos (0..3) */
  sanitizingTurnsDone: number;
  /** Ingreso extraordinario en dólares al privatizar/concesionar (USD M) */
  privatizationProceedsUsdM: number;
  /** Gremio específico que activa huelga al privatizar */
  unionName: string;
  /** Umbral mínimo de apoyo parlamentario (%) requerido para Ley de Privatización */
  minCongressPct: number;
}

export interface ActiveEnterpriseStrike {
  enterpriseId: StateEnterpriseId;
  unionName: string;
  turnsRemaining: number;
  activityDragPts: number;
}

export type ProvincialBailoutChoice = 'bailout-advance' | 'no-bailout';

export interface PendingProvincialBailoutDilemma {
  provinceName: string;
  debtDueUsdM: number;
  contagionRiskBps: number;
  bailoutFiscalCostTrn: number;
  triggeredMonth: number;
  reason: string;
}

export interface BoprealMaturityTranche {
  id: string;
  issuedMonth: number;
  maturityMonth: number;
  tenorMonths: 24 | 36;
  amountUsdM: number;
}

export interface StructuralWave3State {
  // 1. Balance de Empresas Públicas, Saneamiento y Privatizaciones
  enterprises: StateEnterpriseRecord[];
  /** Déficit consolidado mensual de empresas públicas (B ARS/mes, ej. 0.25 => -$0,25 B/mes) */
  deficitEmpresasPublicas: number;
  /** Ingresos acumulados en dólares por privatizaciones / concesiones aprobadas por Ley (USD M) */
  totalPrivatizationProceedsUsdM: number;
  /** Huelgas sectoriales específicas activas por privatizaciones */
  activeEnterpriseStrikes: ActiveEnterpriseStrike[];
  lastEnterpriseNotice: string | null;
  enterprisesAlert: boolean;

  // 2. Mercado de Crédito Privado (Crowding In) y Préstamos Hipotecarios UVA
  /** Crédito al Sector Privado (% PBI) */
  creditoPrivadoPBI: number;
  /** Participación de crédito productivo PyME dentro del crédito privado (%) */
  smeCreditSharePct: number;
  /** Stock acumulado de préstamos hipotecarios UVA (% PBI) */
  uvaMortgageStockGdpPct: number;
  /** Índice sectorial de construcción impulsado por crédito hipotecario (Base 100) */
  constructionIndex: number;
  /** Morosidad hipotecaria UVA (%) */
  uvaDelinquencyPct: number;
  /** Presión política en el Congreso para congelar cuotas UVA por ley (0..100%) */
  uvaCongressFreezePressurePct: number;
  /** Si el crowding-in crediticio está activo este turno */
  crowdingInActive: boolean;
  /** Alerta de descalce UVA / congelamiento legislativo */
  uvaMismatchAlert: boolean;

  // 3. Cuenta Servicios, Turismo Emisivo y Percepciones Cambiarias
  /** Saldo mensual de Cuenta Servicios y Turismo Emisivo (USD M/mes, negativo = drenaje) */
  servicesAndTourismBalanceUsdM: number;
  /** Alícuota activa de Percepciones Impositivas / Dólar Tarjeta (0..60%) */
  dollarCardPerceptionPct: number;
  /** Tipo de cambio efectivo Dólar Tarjeta (ARS/USD) */
  implicitDollarCardFx: number;
  /** Recaudación fiscal mensual generada por percepciones para ARCA (B ARS/mes) */
  perceptionFiscalRevenueTrn: number;
  /** Fricción con el FMI y calificadoras por desdoblamiento implícito (0..100) */
  imfPerceptionFrictionScore: number;
  tourismDrainAlert: boolean;

  // 4. Deuda Provincial Bajo Ley NY y Efecto Contagio Soberano
  /** Índice de Solvencia Provincial agregada (0..100) */
  provincialSolvencyIndex: number;
  /** Provincia bajo mayor estrés financiero de deuda externa Ley NY */
  atRiskProvinceName: string;
  /** Dilema activo de salvataje cuando una provincia entra en riesgo de default Ley NY */
  pendingProvincialBailout: PendingProvincialBailoutDilemma | null;
  /** Contagio soberano acumulado por defaults provinciales no rescatados (pb) */
  lastProvincialContagionBps: number;
  /** Cantidad de defaults provinciales acumulados */
  provincialDefaultsCount: number;
  /** Cantidad de salvatajes / adelantos otorgados */
  provincialBailoutsCount: number;
  lastProvincialDebtNotice: string | null;
  provincialDebtAlert: boolean;

  // 5. Stock de Deuda Comercial Importadora y Emisión de BOPREAL (24-36M)
  /** Stock de deuda comercial importadora acumulada (USD B) */
  deudaComercialImportadores: number;
  /** Disponibilidad de líneas de crédito comercial externo para importadores (20..100%) */
  tradeCreditLinesPct: number;
  /** Sobrecosto en insumos importados por deuda atrasada (%) */
  importedInputCostSurchargePct: number;
  /** Cronograma de vencimientos BOPREAL emitidos a 24-36 meses */
  boprealMaturitiesSchedule: BoprealMaturityTranche[];
  /** Total de vencimientos BOPREAL comprometidos en horizonte 24-36M (USD M) */
  boprealCommittedUsdM: number;
  /** Último pago en USD realizado por vencimiento de un tramo BOPREAL (USD M) */
  boprealLastMaturityPaidUsdM: number;
  commercialDebtAlert: boolean;

  /** Alertas consolidadas de las 5 mecánicas de Ola 3 */
  activeAlertsSummary: string[];
}

export type EnergyPipelineScheme = 'none' | 'sovereign-guarantees' | 'rigi-infra';

export type CnvCryptoRegulationMode = 'libre' | 'parking-cnv' | 'restriccion-rampas';

export type PrepagaPricingMode = 'libre' | 'acuerdo-ipc' | 'pisadas-decreto';

export type InternationalLitigationStrategy = 'negociar-quita' | 'litigar-dilatar';

export interface StructuralWave4State {
  // 1. Balanza Energética, Vaca Muerta y Cuellos de Botella de Infraestructura
  /** Balanza energética anualizada (USD B/año) */
  balanzaEnergeticaAnual: number;
  /** Capacidad física efectiva de evacuación de oleoductos y gasoductos de Vaca Muerta (0..100%) */
  capacidadEvacuacionDuctos: number;
  /** Esquema de financiamiento de obras de evacuación energética */
  energyPipelineScheme: EnergyPipelineScheme;
  /** Turnos restantes de maduración (12-16 meses) de obras de ductos/GNL */
  energyPipelineMaturationTurnsRemaining: number;
  /** Si la ampliación de ductos ya maduró y sumó el salto estructural (+USD 4B..7.5B/año) */
  energyPipelineMatured: boolean;
  /** Salto anual estructural de divisas genuinas al madurar los ductos (USD B/año) */
  energyAnnualBonusUsdB: number;
  /** Si el mes actual es invierno (Jun-Ago) con importaciones de GNL por cuello de botella */
  winterLngImportActive: boolean;
  /** Drenaje mensual por importación invernal de GNL (USD M, >= 0) */
  winterLngImportDrainUsdM: number;
  /** Si el cuello de botella físico de ductos está topando exportaciones */
  physicalExportCapActive: boolean;
  energyBottleneckAlert: boolean;
  lastEnergyInfraNotice: string | null;

  // 2. Apertura Comercial Asimétrica: Insumos/Capital vs. Bienes Finales
  /** Arancel y trabas para Insumos Industriales, Maquinaria y Fertilizantes (0..30%) */
  tariffsInputsCapitalPct: number;
  /** Arancel y licencias para Bienes Finales de Consumo (0..35%) */
  tariffsFinalGoodsPct: number;
  /** Ganancia mensual de productividad industrial por insumos baratos (pts) */
  industrialProductivityBonusPts: number;
  /** Salto mensual de importaciones de bienes finales de consumo (USD M/mes) */
  finalGoodsImportSurgeUsdM: number;
  /** Índice de cierres y estrés de PyMEs industriales urbanas (0..100) */
  smeClosuresIndex: number;
  /** Impacto acumulado en desempleo urbano por apertura asimétrica de bienes finales (pp) */
  urbanUnemploymentDeltaPp: number;
  asymmetricTradeAlert: boolean;

  // 3. Dólar Cripto (USDT 24/7), Termómetro de Fin de Semana y Regulación CNV
  /** Cotización continua 24/7 del Dólar Cripto USDT (ARS) */
  dolarCriptoUsdtFx: number;
  /** Brecha del Dólar Cripto USDT contra el tipo de cambio oficial (%) */
  cryptoGapVsOfficialPct: number;
  /** Brecha entre el Dólar Cripto paralelo puro y el financiero regulado MEP/CCL (%) */
  cryptoSpreadVsMepPct: number;
  /** Variación anticipada de fin de semana ante ruido político, crisis de gabinete o fallos (%) */
  weekendNoiseDeltaPct: number;
  /** Motivo resumido del termómetro de fin de semana */
  weekendNoiseDriver: string;
  /** Postura regulatoria BCRA / CNV sobre rampas peso-cripto y operatoria bursátil */
  cnvCryptoTightening: CnvCryptoRegulationMode;
  /** Drenaje mensual estimado por subfacturación de exportaciones y sobrefacturación de importaciones (USD M) */
  tradeMisInvoicingDrainUsdM: number;
  cryptoAlert: boolean;

  // 4. Obras Sociales Sindicales, Medicina Prepaga y Poder Gremial
  /** Si la Superintendencia de Servicios de Salud desreguló el traspaso directo sin intermediación sindical */
  obrasSocialesDeregulated: boolean;
  /** Poder financiero / caja de huelga de la estructura sindical opositora (40..100%) */
  unionWarChestPct: number;
  /** Régimen de precios de medicina prepaga y medicamentos */
  prepagaPricingMode: PrepagaPricingMode;
  /** Atraso acumulado en cuotas de prepagas y medicamentos (%) */
  prepagaPriceLagPct: number;
  /** Solvencia y abastecimiento del sistema privado de salud (25..100%) */
  privateHealthSystemSolvencyPct: number;
  /** Alerta de escasez de insumos médicos / desfinanciamiento por precios pisados */
  medicalShortageAlert: boolean;
  /** Salto puntual en IPC núcleo del último turno por liberación de prepagas (pp) */
  lastPrepagaCoreIpcJumpPp: number;
  healthUnionAlert: boolean;
  lastHealthUnionNotice: string | null;

  // 5. Litigios Internacionales (CIADI / NY-Londres) e Índice de Seguridad Jurídica
  /** Stock de Pasivos Contingentes Internacionales por juicios CIADI / NY / Londres (USD B) */
  pasivosContingentesUsdB: number;
  /** Índice de Seguridad Jurídica percibida por inversores (0..100) */
  seguridadJuridica: number;
  /** Estrategia legal internacional vigente */
  litigationStrategy: InternationalLitigationStrategy;
  /** Probabilidad / riesgo de embargos externos sobre activos o pagos (0..100%) */
  embargoRiskPct: number;
  /** Si se produjo un incidente/amenaza de embargo externo este turno */
  activeEmbargoEvent: boolean;
  /** Cantidad de modificaciones retroactivas de impuestos, retenciones o reglas RIGI detectadas */
  retroactiveRuleChangesCount: number;
  /** Sobretasa permanente exigida para nuevas inversiones por cambios retroactivos (pb) */
  permanentInvestmentHurdleBps: number;
  /** Total de divisas aplicadas a acuerdos escalonados con quita (USD M) */
  settlementInstallmentsPaidUsdM: number;
  /** Referencias internas para detectar cambios retroactivos de reglas */
  lowestRetentionsAvgSeenPct: number;
  maxPaisCutLevelSeen: number;
  maxPayrollCutLevelSeen: number;
  prevDomesticTaxPressurePct: number;
  litigationAlert: boolean;
  lastLitigationNotice: string | null;

  /** Alertas consolidadas de las 5 mecánicas de Ola 4 */
  activeAlertsSummary: string[];
}

export type DoctrinalArchetypeId =
  | 'estabilizador-ortodoxo'
  | 'desarrollista-pragmatico'
  | 'arquitecto-reformista'
  | 'bombero-de-crisis'
  | 'guardian-de-reservas'
  | 'heterodoxo-expansivo';

export interface WhitePaperComparisonRow {
  label: string;
  day1Value: string;
  finalValue: string;
  deltaLabel: string;
  tone: 'positive' | 'negative' | 'neutral';
}

export interface ManagementWhitePaper {
  archetypeId: DoctrinalArchetypeId;
  archetypeTitle: string;
  archetypeSubtitle: string;
  archetypeRationale: string;
  comparisonRows: WhitePaperComparisonRow[];
  globalScore: number;
  seedCode: string;
  exportableText: string;
}

export interface SefycSupervisionState {
  lastInspectionMonth: number | null;
  inspectionCooldownTurns: number;
  authorizedEntitiesCount: number;
  sustainabilityOpinionIssuedMonth: number | null;
  lastSustainabilityStance: 'none' | 'warn-fiscal-inconsistency' | 'validate-fiscal-anchor';
  fiscalWarningShieldTurns: number;
  lastSefycNotice: string | null;
}

// --- Etapa 9: Modo Jugable Ministro de Economía y Contraparte BCRA IA ---

export type PlayerRole = 'bcra-president' | 'economy-minister';

export type MinisterSpeechTone =
  | 'tecnico-tranquilizador'
  | 'confrontativo-reformista'
  | 'dialoguista-federal';

export type AiBcraProfileId = 'halcon-monetario' | 'gradualista-coordinado' | 'heterodoxo';

export type MinisterLegislativeProposalId =
  | 'presupuesto-equilibrado'
  | 'reforma-fiscal-tributaria'
  | 'regimen-incentivos-rigi';

export type HaciendaBcraNegotiationAction =
  | 'rate-cut'
  | 'treasury-fx-purchase'
  | 'buyback-letras-intransferibles'
  | 'emergency-advance';

export interface DifferentiatedRetentions {
  /** Complejo Sojero (0% to 40%, baseline 33%) */
  soyPct: number;
  /** Cereales: Trigo / Maíz (0% to 30%, baseline 12%) */
  cerealsPct: number;
  /** Carnes y Lácteos (0% to 25%, baseline 9%) */
  meatDairyPct?: number;
  /** Economías Regionales (0% to 20%, baseline 5%) */
  regionalEconomiesPct: number;
  /** Energía y Minería (0% to 15%, baseline 8%) */
  energyMiningPct: number;
}

export type DistortiveTaxCutLevel = 0 | 1 | 2;

export type FgsMarketSupportMode = 'none' | 'primary-auction' | 'bond-intervention';

export type TariffSegmentationMode =
  | 'tarifa-social-focalizada'
  | 'topes-consumo-subsidiado'
  | 'actualizacion-ipc'
  | 'quita-generalizada-acelerada';

export type IvaRebateMode = 'none' | 'canasta-basica' | 'pyme-export';
export type GananciasSalariosMode = 'exento-alto' | 'cuarta-categoria' | 'progresivo-ampliado';

export interface DisaggregatedTaxMatrix {
  /** 1. IVA Alícuota General (15% to 24%, baseline 21%) */
  ivaGeneralPct: number;
  /** 1b. IVA Canasta Básica (0 | 10.5 | 21, baseline 10.5) */
  ivaCanastaBasicaPct: 0 | 10.5 | 21;
  /** Reintegros de IVA focalizados */
  ivaRebateMode: IvaRebateMode;
  /** 2a. Ganancias 4ta Categoría Salarios / Mínimo No Imponible */
  gananciasSalariosMode: GananciasSalariosMode;
  /** 2b. Ganancias Sociedades (25% to 35%, baseline 30%) */
  gananciasSociedadesPct: number;
  /** 3. Impuesto sobre los Débitos y Créditos / Cheque (0 | 0.3 | 0.6 | 1.2, baseline 0.6) */
  chequeTaxPct: number;
  /** 4. Bienes Personales alícuota marginal (0.25 to 1.75%, baseline 0.75%) */
  bienesPersonalesPct: number;
  /** 5. Impuesto a los Combustibles Líquidos ICL / IDC (0% to 130%, baseline 100%) */
  combustiblesTaxPct: number;
  /** 7b. Impuesto PAÍS (0 | 7.5 | 17.5%, baseline 17.5% si nivel 0) */
  impuestoPaisPct: number;
  /** 7c. Tasa Estadística Aduanera (0 | 1.5 | 3%, baseline 3%) */
  tasaEstadisticaPct: number;
  /** 8. Aportes y Contribuciones Patronales (12% to 26%, baseline 20%) */
  patronalesPct: number;
}

export interface TariffSegmentsCoverage {
  /** N1 Ingresos Altos (% tarifa plena cubierta, 40..100, baseline 90) */
  n1Pct: number;
  /** N2 Ingresos Bajos (% tarifa plena cubierta, 10..90, baseline 35) */
  n2Pct: number;
  /** N3 Ingresos Medios (% tarifa plena cubierta, 25..95, baseline 60) */
  n3Pct: number;
  /** Industria y Comercio (% tarifa plena cubierta, 40..100, baseline 80) */
  industryPct: number;
}

export type CompetitionPolicyMode =
  | 'libre-competencia'
  | 'acuerdos-precios'
  | 'apertura-disciplinadora';

export type ProductiveCreditLineMode =
  | 'inactiva'
  | 'pyme-bonificada'
  | 'inversion-exportadora';

export type PensionMobilityFormula =
  | 'ipc-mensual'
  | 'recaudacion-salarios'
  | 'bonos-minima';

export type SmvmUpdateMode = 'prudente' | 'indexado-ipc' | 'recuperacion';

export interface SovereignMaturityBucket24M {
  monthOffset: number; // 1..24
  fixedTrn: number;
  cerTrn: number;
  fxDualTrn: number;
}

export interface SectorStakeholdersState {
  /** Unión Industrial Argentina (0..100) */
  uiaPct: number;
  /** Mesa de Enlace Agropecuaria (0..100) */
  mesaEnlacePct: number;
  /** CGT / CTA Centrales Sindicales (0..100) */
  cgtPct: number;
}

export interface RegionalFiscalSnapshot {
  id: RegionalBlocId;
  name: string;
  provincesLabel: string;
  fiscalBalancePctRev: number;
  fiscalBalanceBnArs: number;
  debtPressurePct: number;
  quasiCurrencyRisk: 'bajo' | 'medio' | 'alto';
  congressVotesBonusPct: number;
  pactSigned: boolean;
}

export interface MinisterCrossImpactPreview {
  primaryBalanceTrn: number;
  financialBalanceTrn: number;
  primaryBalancePctGdp: number;
  financialBalancePctGdp: number;
  projectedInflationPct: number;
  inflationDeltaPp: number;
  projectedActivityPts: number;
  activityDeltaPts: number;
  socialMoodPct: number;
  governabilityPct: number;
  informalityPct: number;
  lafferErosionTrn: number;
  cammesaDebtTrn: number;
  secretariatImpacts: Array<{
    id: 'hacienda' | 'finanzas' | 'energia' | 'comercio' | 'trabajo' | 'federal';
    label: string;
    fiscalDeltaPctGdp: number;
    cpiDeltaPp: number;
    activityDeltaPts: number;
  }>;
}

export type RigiProjectId =
  | 'vaca-muerta'
  | 'litio-cobre'
  | 'agroindustria'
  | 'economia-conocimiento';

export interface RigiProjectState {
  id: RigiProjectId;
  status: 'available' | 'maturing' | 'active';
  turnsRemaining: number;
  approvedMonth: number | null;
}

export type DeregulationPackageId =
  | 'cielos-abiertos'
  | 'alquileres'
  | 'transporte-cargas'
  | 'importacion-insumos';

export interface DeregulationPackageState {
  id: DeregulationPackageId;
  status: 'inactive' | 'transition' | 'active';
  turnsUntilMature: number;
  enactedVia: LegislativeTrackMode | null;
}

export type RegionalBlocId =
  | 'norte-grande'
  | 'region-centro'
  | 'patagonia'
  | 'cuyo'
  | 'amba';

export interface RegionalPactState {
  id: RegionalBlocId;
  active: boolean;
  signedMonth: number | null;
}

export type WageBargainingHomologationMode =
  | 'techo-paritario'
  | 'pauta-acordada'
  | 'paritaria-libre';

export type BilateralTradeAgreementId =
  | 'mercosur-ue'
  | 'acuerdo-eeuu'
  | 'acuerdo-asia'
  | 'mercosur-ampliado';

export interface EnergyInfrastructureState {
  status: 'inactive' | 'maturing' | 'active';
  turnsRemaining: number;
  launchedMonth: number | null;
}

export interface MinisterTradePolicyState {
  antidumpingActive: boolean;
  sectoralImportQuotas: boolean;
  signedAgreements: BilateralTradeAgreementId[];
  lastTradeNotice: string | null;
}

export type LegislativeTrackMode = 'dnu' | 'ley';

export interface PendingLegislativeBill {
  proposalId: MinisterLegislativeProposalId;
  turnsRemaining: number;
  submittedMonth: number;
}

export interface JointBcraFiscalPact {
  active: boolean;
  turnsRemaining: number;
  turnsComplied: number;
  breachedLastTurn: boolean;
  rateCutBonusTna: number;
}

export type TreasuryFxPurchaseSource = 'bcra' | 'mercado';

export interface MinisterAdvancedState {
  /** Ventana de Incentivo Exportador (60 días = 2 turnos activos + 2 turnos resaca + 6 cooldown) */
  exportWindowActiveTurns: number;
  exportWindowPaybackTurns: number;
  exportWindowCooldownTurns: number;
  /** Moratorias impositivas (ARCA) ejecutadas y erosión estructural */
  moratoriaTotalCount: number;
  moratoriaCooldownTurns: number;
  moratoriaStructuralDragTrn: number;
  /** Secretaría de Hacienda (ARCA): Economía informal, Curva de Laffer, Blanqueo y Aduana */
  informalityPct?: number;
  lafferErosionTrn?: number;
  effectiveTaxPressureIdx?: number;
  blanqueoExecutedCount?: number;
  blanqueoCooldownTurns?: number;
  customsAuditActive?: boolean;
  /** Canjes Voluntarios a Bonos Duales */
  dualBondSwapBufferTurns: number;
  dualBondExposurePct: number;
  /** Perfil de Vencimientos de Deuda Soberana a 24 Meses (LECAP / CER / FX-Dual) */
  sovereignMaturity24M?: SovereignMaturityBucket24M[];
  /** Emisiones Internacionales Ley NY acumuladas (USD M) y cooldown */
  nyLawBondsIssuedUsdM: number;
  nyLawBondCooldownTurns: number;
  /** Proyectos RIGI sectoriales (maduran en 4–8 turnos) */
  rigiProjects: RigiProjectState[];
  /** Paquetes de desregulación microeconómica */
  deregulationPackages: DeregulationPackageState[];
  /** Pactos Fiscales con Bloques Regionales (votos + compromiso cero cuasi-moneda) */
  regionalPacts: RegionalPactState[];
  /** Leyes en trámite parlamentario (vía Proyecto de Ley, 2–3 turnos) */
  pendingBills: PendingLegislativeBill[];
  /** Leyes vigentes por DNU (sujetas a posible rechazo bicameral/judicial si apoyo < 45%) */
  dnuActiveLaws: MinisterLegislativeProposalId[];
  /** Si el Presupuesto fue rechazado en el Congreso (habilita Reconducción Presupuestaria) */
  budgetRejectedByCongress: boolean;
  /** Si el Ministerio gobierna por Reconducción Presupuestaria */
  budgetReconductionActive: boolean;
  /** Acuerdo Trimestral Inflación–Superávit con el Presidente del BCRA (IA) */
  jointBcraPact: JointBcraFiscalPact;
  /** Secretaría de Energía: Plan Gas / Gasoductos (madura en 4 turnos -> superávit energético) */
  energyInfrastructure?: EnergyInfrastructureState;
  /** Secretaría de Energía: Deuda flotante CAMMESA / Plan Gas, confianza Vaca Muerta y riesgo de cortes */
  cammesaFloatingDebtTrn?: number;
  vacaMuertaConfidencePct?: number;
  seasonalBlackoutRiskPct?: number;
  /** Comercio Exterior Real: Antidumping, Cupos Sectoriales y Acuerdos Bilaterales */
  tradePolicy?: MinisterTradePolicyState;
  /** Economía Real y Trabajo: Clima con UIA, Mesa de Enlace y CGT/CTA */
  sectorStakeholders?: SectorStakeholdersState;
  /** Último aviso operativo de Etapa 10 */
  lastAdvancedNotice: string | null;
}

export interface EconomyMinisterPolicy {
  /** Retenciones al Agro / Derechos de Exportación promedio ponderado (0% to 45%, baseline 25%) */
  agroRetentionsPct: number;
  /** Etapa 10: Retenciones diferenciadas por complejo exportador */
  differentiatedRetentions?: DifferentiatedRetentions;
  /** Etapa 10: Reducción secuencial Impuesto PAÍS / Aranceles (0=Pleno, 1=-50%, 2=Eliminado) */
  paisTaxCutLevel?: DistortiveTaxCutLevel;
  /** Etapa 10: Reducción secuencial Impuesto al Cheque / Cargas Patronales (0=Pleno, 1=-35%, 2=-70%) */
  payrollChequeCutLevel?: DistortiveTaxCutLevel;
  /** Aranceles e Impuestos Cambiarios / Impuesto PAIS (0% to 35%, baseline 12%) */
  fxTaxAndTariffsPct: number;
  /** Presión Tributaria Interna índice (70% to 130%, baseline 100%) */
  domesticTaxPressurePct: number;
  /** Secretaría de Hacienda (ARCA): Matriz tributaria desagregada de 8 impuestos reales */
  taxMatrix?: DisaggregatedTaxMatrix;
  /** Gasto en Obra Pública índice (0% to 150%, baseline 100%) */
  publicWorksPct: number;
  /** Subsidios Económicos a Energía y Transporte índice (0% to 150%, baseline 100%) */
  economicSubsidiesPct: number;
  /** Etapa 10: Segmentación tarifaria */
  tariffSegmentationMode?: TariffSegmentationMode;
  /** Secretaría de Energía: Cobertura de tarifa plena por segmento (N1/N2/N3/Industria) */
  tariffSegments?: TariffSegmentsCoverage;
  /** Transferencias Discrecionales a Provincias índice (0% to 150%, baseline 100%) */
  provincialTransfersPct: number;
  /** Gasto Social y Jubilaciones índice (60% to 140%, baseline 100%) */
  socialAndPensionsPct: number;
  /** Sobretasa de corte de licitaciones del Tesoro sobre Pases BCRA (-4 to +8 pp) */
  auctionCutOffSpreadPp: number;
  /** Composición de licitación mensual: LECAPs tasa fija (%) */
  lecapSharePct: number;
  /** Composición de licitación mensual: BONCER indexados por IPC (%) */
  boncerSharePct: number;
  /** Composición de licitación mensual: Bonos Dollar-Linked (%) */
  dollarLinkedSharePct: number;
  /** Etapa 10: Coordinación con ANSES (FGS) y Aseguradoras */
  fgsMarketSupportMode?: FgsMarketSupportMode;
  /** Aportes del Tesoro Nacional (ATN) asignados a gobernadores (0 to 600 mil millones ARS) */
  atnAllocationBnArs: number;
  /** Convenio de obras focalizadas para gobernadores aliados/dialoguistas */
  governorWorksCompact: boolean;
  /** Traspaso formal de obras y convenio de desendeudamiento provincial */
  provincialWorksTransfer?: boolean;
  /** Etapa 10: Vía de implementación de reformas y leyes ('dnu' vs 'ley') */
  legislativeTrack?: LegislativeTrackMode;
  /** Secretaría de Comercio/Industria: Acuerdos de competencia / apertura disciplinadora */
  competitionPolicyMode?: CompetitionPolicyMode;
  /** Secretaría de Producción: Líneas de crédito productivo bonificado */
  productiveCreditLineMode?: ProductiveCreditLineMode;
  /** Secretaría de Trabajo y Previsión: Fórmula de movilidad jubilatoria (ANSES) */
  pensionMobilityFormula?: PensionMobilityFormula;
  /** Secretaría de Trabajo y Previsión: Actualización del Salario Mínimo Vital y Móvil (SMVM) */
  smvmUpdateMode?: SmvmUpdateMode;
  /** Secretaría de Producción/Trabajo: Homologación de Paritarias Sectoriales */
  wageBargainingMode?: WageBargainingHomologationMode;
  /** Comercio / Agro: Política ganadera y cortes populares */
  beefPolicyMode?: BeefPolicyMode;
  /** Hacienda / Federalismo: Giros compensatorios ANSES a 13 cajas provinciales no transferidas */
  provincialPensionTransfersMode?: ProvincialPensionTransfersMode;
  /** Hacienda / Externas: Percepciones impositivas sobre turismo y consumos en moneda extranjera / Dólar Tarjeta (0..60%) */
  dollarCardPerceptionPct?: number;
  /** Comercio / Agro: Arancel e insumos industriales, maquinaria y fertilizantes (0..30%, baseline 12%) */
  tariffsInputsCapitalPct?: number;
  /** Comercio / Agro: Arancel y licencias sobre bienes finales de consumo (0..35%, baseline 20%) */
  tariffsFinalGoodsPct?: number;
  /** Hacienda / Leyes: Régimen de precios de medicina prepaga y medicamentos */
  prepagaPricingMode?: PrepagaPricingMode;
  /** Deuda y Externas: Estrategia frente a litigios internacionales CIADI / NY-Londres */
  litigationStrategy?: InternationalLitigationStrategy;
}

export interface EconomyMinisterModeState {
  aiBcraProfile: AiBcraProfileId;
  aiBcraLastActionSummary: string;
  aiBcraLastStanceLabel: string;
  aiBcraActionsTaken: string[];
  /** Confianza operativa en la Mesa de Coordinación Hacienda–BCRA (0..100) */
  bcraCoordinationTrustPct: number;
  /** Turnos restantes de rebaja de tasa acordada con el BCRA */
  activeRateCutTurnsRemaining: number;
  /** Si el BCRA aprobó asistencia transitoria de emergencia para el turno actual */
  activeEmergencyAdvanceApproved: boolean;
  /** Último resultado de la Mesa de Coordinación Hacienda–BCRA */
  lastCoordinationNotice: string | null;
  /** Rollover observado en la última licitación mensual del Tesoro (%) */
  lastAuctionRolloverPct: number;
  /** Meses consecutivos con falla de rollover (<75%) y caja tensionada */
  rolloverFailureStreak: number;
  /** Meses consecutivos con déficit fiscal descontrolado (>$3.2B/mes) */
  uncontrolledDeficitStreak: number;
  /** Índice de salario real (Base 100) */
  realWageIndex: number;
  /** Termómetro de conflictividad / riesgo de paro general (0..100) */
  socialUnrestPct: number;
  /** Meses consecutivos con estallido social crítico (>=90%) */
  criticalSocialUnrestStreak: number;
  /** Confianza presidencial / respaldo de Casa Rosada (0..100) */
  presidentialTrustPct: number;
  /** Meses consecutivos con confianza presidencial en 0% */
  zeroPresidentialTrustStreak: number;
  /** Meses consecutivos de bloqueo legislativo (<28% apoyo en Congreso) */
  legislativeBlockadeStreak: number;
  /** Leyes clave aprobadas por el Congreso durante la gestión ministerial */
  passedLaws: MinisterLegislativeProposalId[];
  /** Última novedad legislativa o negociación federal */
  lastLegislativeNotice: string | null;
  /** Resumen compacto del resultado fiscal y licitación del último turno */
  lastFiscalSummary: string | null;
  /** Total acumulado de recompras de deuda soberana ejecutadas por el Tesoro (USD M) */
  totalSovereignBuybacksUsdM: number;
  /** Total acumulado de Letras Intransferibles recompradas al BCRA (USD M) */
  totalLetrasRetiredUsdM: number;
  /** Etapa 10: Estado avanzado de ARCA, Finanzas, RIGI, Desregulación, Pactos Regionales y DNU/Ley */
  advanced?: MinisterAdvancedState;
}

export interface MarketEvaluation {
  credibilityDelta: number;
  inflationExpectationModifier: number;
  marketReactionHeadline: string;
  analystQuote: string;
  sectorReactions: SectorMessages;
  advisorTip: string;
  usedLocalFallback?: boolean;
  fastSilentTurn?: boolean;
  nextMonthShock: {
    title: string;
    description: string;
    category: EconomicShock['category'];
    severity: ShockSeverity;
    inflationPressure: number;
    reservesImpactUsdM: number;
    fxGapPressure: number;
    activityImpact: number;
    treasuryNeedDeltaBn: number;
  };
}

export interface FinalReportData {
  archetype: string;
  chronicleLead: string;
  usedLocalFallback?: boolean;
  criticalDecisions: Array<{
    monthLabel: string;
    title: string;
    analysis: string;
  }>;
}

export interface TurnLogEntry {
  month: number;
  dateLabel: string;
  policy: PolicyDecision;
  shockTitle: string;
  marketReactionHeadline: string;
  analystQuote: string;
  advisorTip: string;
  usedLocalFallback?: boolean;
  fastSilentTurn?: boolean;
  credibilityDelta: number;
  inflationExpectationModifier: number;
  endogenousEmissionTrn: number;
  fiscalEmissionTrn: number;
  rofexLossEmissionTrn: number;
  agreementEvent: string | null;
  cabinetEvent?: string | null;
  electionEvent?: string | null;
  leakEvent?: string | null;
  legislativeEvent?: string | null;
  fiscalPactEvent?: string | null;
  diplomacyEvent?: string | null;
  exportDollarEvent?: string | null;
  monthlyInflationResult: number;
  netReservesResultUsdM: number;
  itcrmResult: number;
}

export interface ScenarioConfig {
  id: ScenarioId;
  name: string;
  difficultyLabel: string;
  summary: string;
  keyChallenge: string;
  victorySummary: string;
  initialState: MacroSnapshot;
  initialPolicy: Omit<PolicyDecision, 'statement'>;
  initialShock: EconomicShock;
  initialSectorMessages: SectorMessages;
  initialAdvisorTip: string;
  /** Last 12 monthly inflation figures prior to start for accurate YoY calculation */
  trailingMonthlyInflations: number[];
  /** 3 pre-mandate baseline points so charts show initial trajectory immediately */
  preMandateHistory: MacroSnapshot[];
  /** Dynamic victory targets computed for this scenario */
  victoryTargets?: VictoryTargetsConfig;
  /** Procedural generation metadata (difficulty, focus, dossier code, emergency relief) */
  proceduralMeta?: ProceduralScenarioMeta;
  /** Explicit mandate length in months (48 standard, 12 for short challenges) */
  mandateLengthMonths?: number;
  /** Highlighted objective badge for short 12-turn challenges */
  shortChallengeSummary?: string;
}

export type MandateOutcomeType =
  | 'ongoing'
  | 'victory'
  | 'term-completed-partial'
  | 'gameover-hyperinflation'
  | 'gameover-default'
  | 'gameover-sovereign-default'
  | 'gameover-fiscal-collapse'
  | 'gameover-social-unrest'
  | 'gameover-dismissed';

export interface MandateAssessment {
  outcome: MandateOutcomeType;
  title: string;
  subtitle: string;
  historicalStyle: string;
  historicalDescription: string;
  /** Etapa 6: Eligible to accept a Second Term (Months 49-96) after high-consensus Month 48 victory */
  reelectionEligible?: boolean;
  targets: {
    inflationMet: boolean;
    reservesMet: boolean;
    activityMet: boolean;
    extraMet?: boolean;
    inflationLabel?: string;
    reservesLabel?: string;
    activityLabel?: string;
    extraLabel?: string;
    extraValue?: string;
  };
}

export interface PressRoomQuestion {
  journalist: string;
  outlet: string;
  topicLabel: string;
  metricKey: 'inflation' | 'reserves' | 'banks' | 'ministry' | 'fxGap' | 'shock';
  question: string;
}

export interface MandateHistoryRecord {
  id: string;
  completedAtIso: string;
  scenarioId: ScenarioId;
  scenarioName: string;
  competitiveSeed?: string | null;
  durationMonths: number;
  outcome: Exclude<MandateOutcomeType, 'ongoing'>;
  finalInflation: number;
  finalReservesUsdM: number;
  finalActivityIndex: number;
  archetype: string;
  totalScore: number;
}

// --- Sistema Completo de PBI y Cuentas Nacionales (EMAE, Demanda Agregada, Sectores, UCII) ---

export type GdpTrajectoryShape = 'V' | 'Nike' | 'L' | 'expansion' | 'contraction';

export interface AggregateDemandBreakdown {
  /** Peso porcentual de Consumo Privado (C) en el PBI (%) */
  consumptionSharePct: number;
  /** Aporte al crecimiento interanual de C (puntos porcentuales) */
  consumptionContributionPp: number;
  /** Aporte mensual desestacionalizado de C al EMAE m/m (pp) */
  consumptionMonthlyContribPp: number;
  /** Aporte trimestral móvil (3M) de C (pp) */
  consumptionQuarterlyContribPp: number;
  /** Variación interanual de C (% i.a.) */
  consumptionYoyPct: number;
  /** Peso porcentual de Inversión Bruta / IBIF (I) en el PBI (%) */
  investmentSharePct: number;
  /** Aporte al crecimiento interanual de I (pp) */
  investmentContributionPp: number;
  /** Aporte mensual desestacionalizado de I (pp) */
  investmentMonthlyContribPp: number;
  /** Aporte trimestral móvil (3M) de I (pp) */
  investmentQuarterlyContribPp: number;
  /** Variación interanual de I (% i.a.) */
  investmentYoyPct: number;
  /** Sub-desglose IBIF: Construcción (% PBI) y Maquinaria/Equipo (% PBI) */
  ibifConstructionPctGdp: number;
  ibifEquipmentPctGdp: number;
  /** Peso porcentual de Gasto Público (G) en el PBI (%) */
  publicSpendingSharePct: number;
  /** Aporte al crecimiento interanual de G (pp) */
  publicSpendingContributionPp: number;
  /** Aporte mensual desestacionalizado de G (pp) */
  publicSpendingMonthlyContribPp: number;
  /** Aporte trimestral móvil (3M) de G (pp) */
  publicSpendingQuarterlyContribPp: number;
  /** Variación interanual de G (% i.a.) */
  publicSpendingYoyPct: number;
  /** Exportaciones (X): peso % PBI, variación i.a., aportes mensual/trimestral/anual */
  exportsSharePct: number;
  exportsYoyPct: number;
  exportsContributionPp: number;
  exportsMonthlyContribPp: number;
  exportsQuarterlyContribPp: number;
  /** Importaciones (M): peso % PBI, variación i.a., aportes (negativo resta al PBI) */
  importsSharePct: number;
  importsYoyPct: number;
  importsContributionPp: number;
  importsMonthlyContribPp: number;
  importsQuarterlyContribPp: number;
  /** Peso porcentual del Saldo Comercial (X - M) en el PBI (%) */
  netExportsSharePct: number;
  /** Aporte al crecimiento interanual de (X - M) (pp) */
  netExportsContributionPp: number;
  /** Aporte mensual de (X - M) (pp) */
  netExportsMonthlyContribPp: number;
  /** Aporte trimestral de (X - M) (pp) */
  netExportsQuarterlyContribPp: number;
  /** Variación interanual del balance comercial real (% i.a.) */
  netExportsYoyPct: number;
}

export interface SectoralEmaeBreakdown {
  /** Agro y Pesca (% i.a.) — sensible a clima/sequía y retenciones */
  agroPescaYoyPct: number;
  /** Industria y Construcción (% i.a.) — sensible a tasas reales, crédito UVA, apertura y obra pública */
  industriaConstruccionYoyPct: number;
  /** Comercio y Servicios (% i.a.) — sensible a salario real, consumo y turismo */
  comercioServiciosYoyPct: number;
  /** Energía, Minería y Vaca Muerta (% i.a.) — apalancado en RIGI, tarifas de equilibrio e infraestructura */
  energiaMineriaYoyPct: number;
}

export interface NationalAccountsState {
  /** PBI Nominal en Miles de Millones de USD (ej. 610.0) */
  pbiNominalUSD: number;
  /** Índice de PBI Real (Base 100.0 en Mes 1) */
  pbiRealIndice: number;
  /** PBI Potencial (Índice Base 100, se expande cuando IBIF > 20% PBI) */
  pbiPotencialIndice: number;
  /** Brecha del Producto / Output Gap (%) = ((PBI Real - PBI Potencial) / PBI Potencial) * 100 */
  outputGapPct: number;
  /** Variación mensual desestacionalizada del EMAE (% m/m) */
  emaeMensual: number;
  /** Variación trimestral móvil acumulada del EMAE (% t/t, 3 meses) */
  emaeTrimestral: number;
  /** Variación interanual del EMAE (% i.a. respecto a 12 meses atrás) */
  emaeInteranual: number;
  /** Arrastre estadístico automático INDEC para el año calendario siguiente (%) */
  arrastreEstadisticoPct: number;
  /** Curva de trayectoria del ciclo económico ('V', 'Nike', 'L', 'expansion', 'contraction') */
  trajectoryShape: GdpTrajectoryShape;
  /** Etiqueta legible de la curva de trayectoria */
  trajectoryLabel: string;
  /** PBI Per Cápita en USD = pbiNominalUSD * 1000 / 47 millones */
  pbiPerCapitaUSD: number;
  /** Deuda Pública Total consolidada en USD Miles de Millones */
  publicDebtTotalUsdB: number;
  /** Ratio Deuda Pública / PBI (%) = (publicDebtTotalUsdB / pbiNominalUSD) * 100 */
  deudaPbiRatio: number;
  /** Resultado Fiscal Anualizado / PBI (%) — positivo = superávit, negativo = déficit */
  deficitFiscalPbi: number;
  /** Utilización de la Capacidad Instalada en la Industria (UCII %, 0..100) */
  uciiPct: number;
  /** Alerta de recalentamiento: UCII > 82% sin expansión suficiente de IBIF */
  overheatingActive: boolean;
  /** Inflación adicional generada por recalentamiento (UCII > 82%) este turno (pp IPC mensual) */
  overheatingInflationPp: number;
  /** Consumo impulsado artificialmente por emisión o tarifas pisadas */
  artificialConsumptionBoom: boolean;
  /** Presión adicional al IPC mensual por boom de consumo artificial (pp) */
  artificialConsumptionIpcPp: number;
  /** Drenaje extra de divisas en el MULC por consumo artificial (USD M) */
  artificialConsumptionImportDrainUsdM: number;
  /** Restricción Externa (Stop-and-Go): elasticidad-producto de las importaciones (~2.5x a 3.0x) */
  importElasticity: number;
  /** Crecimiento inducido de importaciones por expansión del PBI interno (% m/m) */
  stopAndGoImportGrowthPct: number;
  /** Demanda extra de divisas al MULC por elasticidad importadora (USD M/mes) */
  stopAndGoMulcDemandUsdM: number;
  /** Indica si la inversión IBIF supera el umbral del 20% PBI que expande el PBI Potencial */
  ibifExpandingPotential: boolean;
  /** Variación mensual del PBI Potencial (%) */
  potentialGrowthMonthlyPct: number;
  /** Población de referencia (millones de habitantes, Argentina = 47) */
  populationMillions: number;
  /** Serie histórica móvil de los últimos 12 meses del índice PBI Real para cálculo interanual y arrastre exacto */
  trailingRealGdpIndex12m: number[];
  /** Desglose de la Demanda Agregada Y = C + I + G + (X - M) */
  aggregateDemand: AggregateDemandBreakdown;
  /** Desglose Sectorial del EMAE (% i.a.) */
  sectoralEmae: SectoralEmaeBreakdown;
  /** Factores de variación nominal USD del último turno */
  driversLastTurn: {
    realGrowthPct: number;
    domesticInflationPct: number;
    fxVariationPct: number;
    nominalUsdDeltaB: number;
  };
}

// --- Núcleo Temporal, Niebla Estadística INDEC y Flujo de Caja CUT ---

export type DelayedEffectCategory = 'policy-rate' | 'fx-deval' | 'structural-reform';

export interface DelayedPolicyEffect {
  id: string;
  category: DelayedEffectCategory;
  label: string;
  channelLabel: string;
  createdMonth: number;
  targetMonth: number;
  turnsRemaining: number;
  inflationDeltaPp: number;
  activityDeltaPts: number;
  reservesDeltaUsdM: number;
  potentialGdpDeltaPts: number;
  investmentDeltaPts: number;
}

export type IndecInterventionStatus = 'clean' | 'active' | 'exposed';

export interface StatisticalFogState {
  /** Margen de incertidumbre de proyecciones de alta frecuencia (±0.7%) */
  uncertaintyMarginPct: number;
  /** Proyección privada de alta frecuencia del IPC mensual en curso */
  estimatedIpcHighFreq: number;
  estimatedIpcMin: number;
  estimatedIpcMax: number;
  /** Proyección de alta frecuencia del EMAE mensual (% m/m) */
  estimatedEmaeHighFreq: number;
  estimatedEmaeMin: number;
  estimatedEmaeMax: number;
  /** Proxy diario de recaudación ARCA (% i.a. real) */
  dailyArcaRevenueYoyPct: number;
  /** Proxy diario de demanda eléctrica CAMMESA (% i.a.) */
  electricityDemandYoyPct: number;
  /** Último mes cerrado oficialmente por el INDEC */
  lastConfirmedMonth: number;
  officialConfirmedIpc: number;
  officialConfirmedEmae: number;
  /** Sorpresa estadística frente a la proyección previa (pp) */
  lastIpcSurprisePp: number;
  lastEmaeSurprisePp: number;
  /** Estado de intervención metodológica del INDEC */
  indecInterventionStatus: IndecInterventionStatus;
  /** Turnos restantes de maquillaje antes de filtrarse al mercado (2 -> 1 -> 0 -> filtrado al 3er turno) */
  indecMaskTurnsRemaining: number;
  /** IPC reportado públicamente (maquillado si hay intervención activa) */
  reportedIpcMonthly: number;
  /** Descuento cosmético aplicado al IPC/pobreza durante intervención activa (pp) */
  indecCosmeticDiscountPp: number;
  /** Turnos restantes de congelamiento de revisiones del FMI por escándalo INDEC */
  imfReviewsFrozenTurns: number;
  indecAlert: boolean;
  lastIndecNotice: string | null;
}

export interface CutMaturityMonthEntry {
  month: number;
  calendarMonth: number;
  dateLabel: string;
  /** Licitación 1ra Quincena en pesos (B ARS) */
  pesoFirstFortnightTrn: number;
  /** Licitación 2da Quincena en pesos (B ARS) */
  pesoSecondFortnightTrn: number;
  /** Vencimiento total mensual en pesos (B ARS) */
  totalPesoMaturityTrn: number;
  /** Vencimientos de capital e intereses en USD (picos en Enero y Julio: Bonares/Globales) */
  usdBondMaturityUsdM: number;
  isUsdPeakMonth: boolean;
  /** Necesidad bruta consolidada equivalente en pesos (B ARS) */
  totalCashNeedTrn: number;
  label: string;
}

export interface FloatingDebtExplosionTranche {
  id: string;
  createdMonth: number;
  explosionMonth: number;
  turnsRemaining: number;
  amountTrn: number;
  sourceLabel: string;
}

export type CashCrisisChoice =
  | 'freeze-provinces'
  | 'floating-debt-cammesa'
  | 'reprofile-maturities';

export interface PendingCashCrisisEvent {
  id: string;
  month: number;
  dateLabel: string;
  cajaCutAvailableTrn: number;
  cashNeedTrn: number;
  shortfallTrn: number;
  usdPeakMaturityUsdM: number;
  isUsdPeakMonth: boolean;
  headline: string;
  summary: string;
}

export interface CutCashFlowState {
  /** Caja líquida en pesos en la Cuenta Única del Tesoro (B ARS) */
  cajaCUT: number;
  /** Liquidez en dólares del Tesoro aplicada a cupones USD (USD M) */
  cajaCutUsdM: number;
  /** Calendario de vencimientos a 6 meses (picos Ene/Jul USD + quincenales ARS) */
  maturityCalendar6m: CutMaturityMonthEntry[];
  /** Demanda neta de caja del mes en curso tras rollover (B ARS) */
  currentMonthNetCashOutflowTrn: number;
  /** Stock acumulado de deuda flotante diferida con contratistas / CAMMESA (B ARS) */
  deudaFlotanteTrn: number;
  /** Tramos de deuda flotante que explotan a los 3 turnos */
  floatingDebtQueue: FloatingDebtExplosionTranche[];
  provincesFrozenCount: number;
  reprofiledCount: number;
  lastCashCrisisNotice: string | null;
  cashAlert: boolean;
}

export interface TemporalCashState {
  delayedEffectsQueue: DelayedPolicyEffect[];
  maturedEffectsLastTurn: DelayedPolicyEffect[];
  statisticalFog: StatisticalFogState;
  cutCashFlow: CutCashFlowState;
  activeAlertsSummary: string[];
}

// --- Dinámica de 2 Fases (Quincena 1 y 2), Tensión Institucional y Mesa "Toma y Daca" ---

export type TurnPhase = 'quincena-1' | 'quincena-2';

export type TacticalBulletId =
  | 'none'
  | 'intervene-rofex-futures'
  | 'validate-second-round-rate'
  | 'announce-compensatory-bonus'
  | 'podium-message';

export interface TacticalBulletSpec {
  id: TacticalBulletId;
  label: string;
  shortTag: string;
  summary: string;
  tradeOff: string;
  tone: 'sky' | 'emerald' | 'amber' | 'violet' | 'slate';
}

export interface MidMonthMarketPulse {
  month: number;
  dateLabel: string;
  headline: string;
  summary: string;
  gapDeltaPp: number;
  projectedGapPct: number;
  depositsDeltaUsdM: number;
  reservesDeltaUsdM: number;
  unionConflictDeltaPts: number;
  streetTensionPct: number;
  auctionDemandLabel: string;
  availableBullets: TacticalBulletSpec[];
  selectedBullet: TacticalBulletId;
}

export type CounterpartDoctrineId =
  | 'ortodoxo-halcon'
  | 'pragmatico'
  | 'desarrollista'
  | 'heterodoxo';

export interface CounterpartWarningItem {
  id: string;
  month: number;
  senderRole: PlayerRole;
  senderName: string;
  doctrine: CounterpartDoctrineId;
  severity: 'advisory' | 'warning' | 'critical';
  message: string;
  frictionDelta: number;
}

export type CabinetArbitrationChoice =
  | 'demand-resignation'
  | 'concede-economic-table'
  | 'freeze-coordination';

export interface PendingCabinetArbitrationEvent {
  id: string;
  month: number;
  headline: string;
  summary: string;
  counterpartName: string;
  counterpartRoleLabel: string;
  counterpartDoctrine: CounterpartDoctrineId;
  counterpartDoctrineLabel: string;
  frictionScore: number;
  reason: string;
}

export interface CounterpartRivalryState {
  counterpartRole: PlayerRole;
  counterpartName: string;
  counterpartDoctrine: CounterpartDoctrineId;
  counterpartDoctrineLabel: string;
  alignmentScore: number;
  frictionScore: number;
  coordinationDelayTurns: number;
  warnings: CounterpartWarningItem[];
  resignationsTriggered: number;
  lastArbitrationNotice: string | null;
}

export type NegotiationTopicType = 'critical-law' | 'national-budget' | 'imf-review';

export type NegotiationActorId =
  | 'gobernadores-dialoguistas'
  | 'bloques-provinciales'
  | 'staff-fmi'
  | 'cgt';

export type NegotiationCompensationChip = 'atn' | 'rigi-works' | 'reserve-targets';

export type RedLineStance =
  | 'pending'
  | 'accept-concession'
  | 'offer-compensation'
  | 'stand-firm';

export interface NegotiationRedLine {
  id: string;
  actorId: NegotiationActorId;
  actorLabel: string;
  title: string;
  detail: string;
  concessionCostLabel: string;
  concessionCutTrn: number;
  concessionDeficitTrn: number;
  concessionUnrestDelta: number;
  preferredChip: NegotiationCompensationChip;
  stance: RedLineStance;
  chosenChip?: NegotiationCompensationChip;
}

export interface ActiveNegotiationTable {
  id: string;
  topicType: NegotiationTopicType;
  title: string;
  subtitle: string;
  month: number;
  sourceProposalId?: string;
  actorId: NegotiationActorId;
  actorLabel: string;
  baseApprovalOddsPct: number;
  redLines: NegotiationRedLine[];
  rewardSummary: string;
  failureRiskSummary: string;
}

export interface NegotiationPreviewMetrics {
  approvalOddsPct: number;
  resolvedCount: number;
  totalCount: number;
  totalCutCostTrn: number;
  totalDeficitDeltaTrn: number;
  extraReservesTargetUsdM: number;
  rigiWorksCount: number;
  standFirmCount: number;
  riskTier: 'Seguro' | 'Disputado' | 'Riesgo de Caída';
}

export interface NegotiationHistoryRecord {
  id: string;
  month: number;
  topicType: NegotiationTopicType;
  actorLabel: string;
  title: string;
  approved: boolean;
  approvalOddsPct: number;
  summary: string;
}

// --- Director de Eventos Sistémico y Aleatorio ---

export type ClimaCicloMutator = 'LA_NINA_SEVERA' | 'NEUTRO' | 'COSECHA_RECORD';

export type ContextoGlobalMutator = 'VIENTO_DE_COLA' | 'ESTABLE' | 'SHOCK_EXTERNO_FED';

export type ClimaSocialPoliticoMutator = 'CONFLICTIVIDAD_ALTA' | 'EQUILIBRADO' | 'CONSENSUAL';

export interface WorldSeedMutators {
  climaCiclo: ClimaCicloMutator;
  contextoGlobal: ContextoGlobalMutator;
  climaSocialPolitico: ClimaSocialPoliticoMutator;
}

export type SystemicEventCategory =
  | 'CAMBIARIO'
  | 'FISCAL'
  | 'GREMIAL'
  | 'EXTERNO'
  | 'JUDICIAL'
  | 'PRODUCTIVO'
  | 'CISNE_NEGRO'
  | 'CISNE_BLANCO';

export type EventRoleCompatibility = 'BCRA' | 'MINISTRO' | 'AMBOS';

export type SystemicEventSeverity = 'opportunity' | 'warning' | 'critical';

export interface SystemicEventEffectDelta {
  netReservesUsdM?: number;
  fxGap?: number;
  monthlyInflation?: number;
  remInflation3m?: number;
  activityIndex?: number;
  /** Direct monthly EMAE / real GDP delta in percentage points (e.g. -0.8 or +0.6) */
  emaeDeltaPct?: number;
  credibility?: number;
  countryRiskBps?: number;
  cajaCUT?: number;
  treasuryDeficitTrn?: number;
  politicalTension?: number;
  socialUnrestPct?: number;
  /** Direct change to congressional / fiscal governability (pp) */
  governabilityDeltaPct?: number;
  /** Direct change to Presidential public approval / image (pp) */
  presidentialApprovalDeltaPct?: number;
  realWageIndex?: number;
  seguridadJuridica?: number;
  deudaFlotanteTrn?: number;
  silobolsasStock?: number;
  stockGanaderoDelta?: number;
}

export interface SystemicEventOption {
  id: string;
  label: string;
  jurisdictionTag: string;
  description: string;
  tradeOffSummary: string;
  tone: 'sky' | 'emerald' | 'amber' | 'red';
  effects: SystemicEventEffectDelta;
  followUpEventId?: string | null;
  followUpDelayRange?: [number, number];
  followUpHint?: string;
}

export interface ActiveSystemicEvent {
  id: string;
  instanceId: string;
  month: number;
  dateLabel: string;
  category: SystemicEventCategory;
  severity: SystemicEventSeverity;
  isUnique: boolean;
  isFollowUp: boolean;
  roleCompatibility?: EventRoleCompatibility;
  followUpOriginTitle?: string;
  followUpOriginChoice?: string;
  title: string;
  summary: string;
  sourceDesk: string;
  triggerReason: string;
  playerRole: PlayerRole;
  options: SystemicEventOption[];
}

export interface ScheduledFollowUpEvent {
  eventId: string;
  targetMonth: number;
  scheduledOnMonth: number;
  originEventId: string;
  originEventTitle: string;
  originChoiceLabel: string;
}

export interface ResolvedSystemicEventRecord {
  instanceId: string;
  eventId: string;
  month: number;
  category: SystemicEventCategory;
  severity: SystemicEventSeverity;
  title: string;
  chosenOptionId: string;
  chosenOptionLabel: string;
  outcomeNotice: string;
  scheduledFollowUpEventId: string | null;
}

export interface EventDirectorState {
  worldSeed: string;
  mutators: WorldSeedMutators;
  triggeredEventIds: string[];
  lastTriggeredMonthByEventId: Record<string, number>;
  recentEventCategories: SystemicEventCategory[];
  silenceTurnsRemaining: number;
  scheduledFollowUps: ScheduledFollowUpEvent[];
  resolvedHistory: ResolvedSystemicEventRecord[];
  lastBaseProbabilityPct: number;
  lastDirectorNote: string | null;
}

export interface SystemicEventDefinition {
  id: string;
  category: SystemicEventCategory;
  /** Thematic front group key for catalog organization and reporting */
  thematicFront?:
    | 'cambiario-monetario'
    | 'fiscal-federal-empresas'
    | 'sector-real-agro-energia'
    | 'sindical-social-previsional'
    | 'judicial-institucional-geopolitico'
    | 'cisnes-negros'
    | 'cisnes-blancos';
  severity: SystemicEventSeverity;
  isUnique: boolean;
  /** Mandatory cooldown in turns for recurring events (strictly 10..16) */
  cooldownTurns: number;
  /** True for sequel events that only fire when scheduled via followUpEventId */
  isFollowUpOnly?: boolean;
  /** Explicit Spanish role compatibility badge (BCRA, MINISTRO, AMBOS) */
  roleCompatibility?: EventRoleCompatibility;
  eligibleRoles: PlayerRole[];
  title: string;
  summary: string;
  sourceDesk: string;
  baseWeight: number;
  mutatorMultipliers?: {
    climaCiclo?: Partial<Record<ClimaCicloMutator, number>>;
    contextoGlobal?: Partial<Record<ContextoGlobalMutator, number>>;
    climaSocialPolitico?: Partial<Record<ClimaSocialPoliticoMutator, number>>;
  };
  /** Optional dynamic eligibility gate based strictly on real macro state / mutators (never fixed month) */
  isEligible?: (snap: MacroSnapshot, mutators: WorldSeedMutators) => boolean;
  /** Dynamic weight multiplier driven by current real macroeconomic state */
  computeStateAffinity: (snap: MacroSnapshot) => { multiplier: number; reason: string };
  /** Builds 2–3 response choices adapted to the real legal attributes of the played role */
  buildOptions: (role: PlayerRole, snap: MacroSnapshot) => SystemicEventOption[];
}





