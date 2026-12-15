export type ScenarioDifficultyId =
  | 'estabilizacion-ordenada'
  | 'equilibrio-fragil'
  | 'herencia-critica'
  | 'colapso-sistemico';

export type ScenarioProblemFocus =
  | 'random'
  | 'inflation-crisis'
  | 'fx-reserves-crisis'
  | 'debt-liabilities-bomb';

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
  | 'short-preelection-plan';

export type ScenarioId = LegacyScenarioId | ScenarioDifficultyId | ShortChallengeId;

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
  | 'crisis-room';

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
  | 'balance-cleaner';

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
  unit: 'pp' | 'USD M';
}

export interface TurnOutcomeBreakdown {
  inflationDeltaPp: number;
  inflationFactors: FactorContribution[];
  reservesDeltaUsdM: number;
  reservesFactors: FactorContribution[];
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
  /** Whether to grant Treasury monetary assistance (fiscal money printing) */
  treasuryAssistance: boolean;
  /** Etapa 5: Transactional USD currency competition (remonetización en dólares) */
  currencyCompetitionEnabled?: boolean;
  /** Etapa 5: Allow domestic USD credit to non-exporter sectors */
  usdCreditNonExportersEnabled?: boolean;
  /** Etapa 5: Share of Letras/LECAPs issuance indexed to CPI (CER %) vs Fixed Nominal Rate */
  cerIssuanceSharePct?: CerIssuanceSharePct;
  /** Etapa 5: Coordinated public utility tariff update pace with Economy Ministry */
  utilityTariffPace?: UtilityTariffPace;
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

