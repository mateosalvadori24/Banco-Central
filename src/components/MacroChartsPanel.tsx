import { useEffect, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Banknote,
  Check,
  Clock,
  Copy,
  Download,
  FlaskConical,
  Ghost,
  Landmark,
  RefreshCw,
  ShoppingCart,
  X,
} from 'lucide-react';
import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  computeBcraRealSolvency,
  createInitialMaturityWall,
  evaluateMaturityWall,
  MATURITY_WALL_THRESHOLD_PCT,
  SWAP_TRANCHE_CATALOG,
} from '../engine/macroEngine';
import {
  buildHistoryCsv,
  decodeGhostRun,
  encodeGhostRun,
} from '../engine/etapa6Engine';
import { normalizeCrowdingOut } from '../engine/etapa7Engine';
import { computeThematicTabAlerts } from '../engine/etapa8Engine';
import type {
  BcraBillId,
  BilateralTradeAgreementId,
  BoardComplexityMode,
  BudgetOpinionChoice,
  CepoLayers,
  CityThermometerMetrics,
  DebtSwapIndexation,
  DeregulationPackageId,
  EconomyMinisterPolicy,
  FiscalPactType,
  GhostRunData,
  GoldOperationAction,
  HaciendaBcraNegotiationAction,
  IrreversibleRegimeType,
  LegislativeTrackMode,
  LiquidityAgreement,
  MacroSnapshot,
  MicrostructureState,
  Milestone,
  MilestoneCategory,
  MinisterLegislativeProposalId,
  MinisterSpeechTone,
  MultilateralInstitutionId,
  NegotiationActorId,
  NegotiationTopicType,
  NormativaComAState,
  PlayerRole,
  PolicyDecision,
  PutsExecutionChoice,
  RegionalBlocId,
  RigiProjectId,
  RoadshowSpeechTone,
  RofexContract,
  SectoralConflictChoice,
  SovereignBuybackSource,
  StateEntityAgreementId,
  TreasuryFxPurchaseSource,
} from '../simulation/types';
import {
  formatFx,
  formatInteger,
  formatNumber,
  formatSignedIntDelta,
  formatUsdM,
  getExchangeRegimeLabel,
} from '../utils/formatters';
import {
  createDefaultEconomyMinisterPolicy,
  MINISTER_SPEECH_TONE_LIST,
} from '../engine/aiCounterpart';
import { computeAuctionLiveMetrics } from '../engine/etapa10MinisterEngine';
import { BCRAExternasTab } from './BCRAExternasTab';
import { BCRANormativaTab } from './BCRANormativaTab';
import { BoardMinutesCard } from './BoardMinutesCard';
import { CapitalMarketsPanel } from './CapitalMarketsPanel';
import { FiscalCoordinationPanel } from './FiscalCoordinationPanel';
import { MacroTooltip } from './MacroTooltip';
import { MicroStreetConflictCard } from './MicroStreetConflictCard';
import { MinisterAccountsDebtTab } from './MinisterAccountsDebtTab';
import { MinisterBcraDeskTab } from './MinisterBcraDeskTab';
import { MinisterExternasTab } from './MinisterExternasTab';
import { MinisterLegislacionTab } from './MinisterLegislacionTab';
import { NationalAccountsTab } from './NationalAccountsTab';
import { QuantitativeAnalysisPanel } from './QuantitativeAnalysisPanel';
import { RofexImpliedCurveCard } from './RofexImpliedCurveCard';
import { StructuralMechanicsPanel } from './StructuralMechanicsPanel';
import { TemporalCashFogPanel } from './TemporalCashFogPanel';
import { InstitutionalDynamicsPanel } from './InstitutionalDynamicsPanel';
import {
  buildInflationFanChart,
  buildMaturityHeatmap12M,
} from '../utils/visualEnhancements';

type ChartTab =
  | 'inflation-rate'
  | 'reserves-gap'
  | 'activity-credibility'
  | 'markets'
  | 'national-accounts'
  | 'balance'
  | 'fiscal-treasury'
  | 'external-relations'
  | 'normativa'
  | 'milestones'
  | 'podium';

type PrimaryNavId =
  | 'dashboard'
  | 'national-accounts'
  | 'balance'
  | 'normativa'
  | 'external-relations'
  | 'fiscal-treasury'
  | 'podium';

const DASHBOARD_SUB_TABS: ChartTab[] = [
  'inflation-rate',
  'reserves-gap',
  'activity-credibility',
  'markets',
  'milestones',
];

interface MacroChartsPanelProps {
  history: MacroSnapshot[];
  projectedNext: MacroSnapshot;
  cityThermometer: CityThermometerMetrics;
  milestones: Milestone[];
  policy?: PolicyDecision;
  boardMode?: BoardComplexityMode;
  competitiveSeed?: string | null;
  scenarioName?: string;
  activeRofexContracts?: RofexContract[];
  hasModifiedControls?: boolean;
  treasuryAssistance?: boolean;
  unsterilizedPesosTrn?: number;
  onExecuteVoluntarySwap?: (indexation: DebtSwapIndexation) => void;
  onOpenStressTest?: () => void;
  onOpenSwapModal?: () => void;
  lastDebtSwapNotice?: string | null;
  cepoLayers?: CepoLayers;
  activeAgreement?: LiquidityAgreement | null;
  lastFiscalNotice?: string | null;
  lastDiplomacyNotice?: string | null;
  onNegotiateFiscalPact?: (pactType: FiscalPactType) => void;
  onToggleChinaSwapFreeUse?: (action: 'activate' | 'renew' | 'expand' | 'repay') => void;
  onToggleSmlBrazil?: () => void;
  onExecuteInvestorRoadshow?: (speechTone: RoadshowSpeechTone) => void;
  onDisburseMultilateral?: (institutionId: MultilateralInstitutionId) => void;
  onRequestProactiveImfAdvance?: () => void;
  onExecuteSovereignBuyback?: (amountUsdM: number, source: SovereignBuybackSource) => void;
  lastBuybackNotice?: string | null;
  onExecuteGoldOperation?: (action: GoldOperationAction) => void;
  lastGoldNotice?: string | null;
  onUpdateNormativaComA?: (next: NormativaComAState) => void;
  onProposeBill?: (billId: BcraBillId) => void;
  onIssueBudgetOpinion?: (choice: BudgetOpinionChoice) => void;
  onToggleStateEntity?: (entityId: StateEntityAgreementId) => void;
  onEnactIrreversibleRegime?: (regime: Exclude<IrreversibleRegimeType, 'none'>) => void;
  onUpdateMicrostructure?: (patch: Partial<MicrostructureState>) => void;
  /** Jurisdictional separation props (BCRA President vs Economy Minister) */
  playerRole?: PlayerRole;
  onRunSefycInspection?: () => void;
  onAuthorizeEntity?: () => void;
  onIssueSustainabilityOpinion?: (
    stance: 'warn-fiscal-inconsistency' | 'validate-fiscal-anchor'
  ) => void;
  onUpdateMinisterPolicy?: (patch: Partial<EconomyMinisterPolicy>) => void;
  onSubmitLawWithTrack?: (
    proposalId: MinisterLegislativeProposalId,
    track: LegislativeTrackMode
  ) => void;
  onToggleBudgetReconduction?: () => void;
  onSignRegionalPact?: (blocId: RegionalBlocId) => void;
  onApproveRigiProject?: (projectId: RigiProjectId) => void;
  onEnactDeregulation?: (packageId: DeregulationPackageId) => void;
  onLaunchEnergyPlan?: () => void;
  onToggleAntidumping?: () => void;
  onToggleImportQuotas?: () => void;
  onToggleCustomsAudit?: () => void;
  onSignTradeAgreement?: (agreementId: BilateralTradeAgreementId) => void;
  onExecuteDualBondSwap?: () => void;
  onExecuteCurveExtensionSwap?: () => void;
  onSettleCammesaDebt?: (method: 'cash' | 'bond') => void;
  onPurchaseTreasuryFx?: (source: TreasuryFxPurchaseSource) => void;
  onMinisterSovereignBuyback?: () => void;
  onIssueNyLawBond?: () => void;
  onNegotiateWithBcra?: (action: HaciendaBcraNegotiationAction) => void;
  onProposeJointBcraPact?: () => void;
  onSelectStatementTemplate?: (text: string) => void;
  onResolveSectoralConflict?: (choice: SectoralConflictChoice) => void;
  onResolvePutsExecution?: (choice: PutsExecutionChoice) => void;
  onDissolveTrustFund?: (fundId: import('../simulation/types').TrustFundId) => void;
  onSanitizeEnterprise?: (enterpriseId: import('../simulation/types').StateEnterpriseId) => void;
  onPrivatizeEnterprise?: (enterpriseId: import('../simulation/types').StateEnterpriseId) => void;
  onResolveProvincialBailout?: (choice: import('../simulation/types').ProvincialBailoutChoice) => void;
  onEnactObrasSocialesDeregulation?: () => void;
  onNegotiateCiadiSettlement?: () => void;
  onInterveneIndec?: () => void;
  onOpenNegotiationTable?: (topic: NegotiationTopicType, actorId?: NegotiationActorId) => void;
  isGhostBarOpen?: boolean;
  speechTone?: MinisterSpeechTone;
  onSpeechToneChange?: (tone: MinisterSpeechTone) => void;
  customDeclaration?: string;
  onCustomDeclarationChange?: (val: string) => void;
  requestedTab?: { tab: ChartTab; nonce: number } | null;
  disabled?: boolean;
}

interface ChartPoint extends Partial<MacroSnapshot> {
  dateLabel: string;
  isGhostPoint?: boolean;
  isFanPoint?: boolean;
  fanHorizon?: 1 | 2 | 3 | 4;
  ghostInflation?: number;
  ghostRem?: number;
  ghostTem?: number;
  ministerCutOffTem?: number;
  ghostMinisterCutOffTem?: number;
  ministerCutOffTna?: number;
  ghostReserves?: number;
  ghostFxGap?: number;
  ghostActivity?: number;
  ghostCredibility?: number;
  ghostRunInflation?: number;
  ghostRunReserves?: number;
  ghostRunFxGap?: number;
  ghostRunActivity?: number;
  fanOuterBand?: [number, number];
  fanInnerBand?: [number, number];
  fanUpper?: number;
  fanLower?: number;
  fanCentral?: number;
}

const CHART_TABS: Array<{ id: ChartTab; label: string; subtitle: string }> = [
  {
    id: 'inflation-rate',
    label: 'IPC / Tasa',
    subtitle: 'Inflación mensual real (%), REM 3M, TEM y Abanico de Incertidumbre a 4 meses (Fan Chart)',
  },
  {
    id: 'reserves-gap',
    label: 'Reservas',
    subtitle: 'Reservas Internacionales Netas (USD M) frente a Brecha Cambiaria (%) + Proyección fantasma',
  },
  {
    id: 'activity-credibility',
    label: 'Actividad',
    subtitle: 'PBI Real / EMAE (Base 100) frente a Credibilidad (%) + Proyección fantasma',
  },
  {
    id: 'markets',
    label: 'Mercados',
    subtitle: 'Monitor Bursátil BYMA: S&P Merval (USD CCL), Riesgo País (pb), Bono AL30D y ADRs Líderes',
  },
  {
    id: 'national-accounts',
    label: 'Actividad y PBI',
    subtitle: 'Cuentas Nacionales: Evolución del PBI Real y en USD, Demanda Agregada (Y = C + I + G + X − M), EMAE Sectorial y UCII',
  },
  {
    id: 'balance',
    label: 'Balance',
    subtitle: 'Perfil de Vencimientos de Pasivos Remunerados (Próximos 6 Meses) y Canje Voluntario de Deuda',
  },
  {
    id: 'fiscal-treasury',
    label: 'Tesoro',
    subtitle: 'Coordinación Fiscal-Monetaria, Pactos con Economía y Cuenta Corriente del Tesoro en el BCRA',
  },
  {
    id: 'external-relations',
    label: 'Externas',
    subtitle: 'Relaciones Externas: Swap PBOC China, SML Brasil, Roadshow Wall Street/Londres, FMI y Multilaterales',
  },
  {
    id: 'normativa',
    label: 'Normativa',
    subtitle: 'Poder Normativo BCRA (Comunicaciones "A"), Leyes en el Congreso, Dictamen Presupuestario, Entes y Regímenes Irreversibles',
  },
  {
    id: 'milestones',
    label: 'Hitos',
    subtitle: 'Línea de tiempo interactiva del mandato · Selecciona cualquier hito para auditar los indicadores de ese mes',
  },
  {
    id: 'podium',
    label: 'El Atril',
    subtitle: 'Sala de Prensa, termómetro sectorial y plantillas de discurso adaptadas a tu cargo actual',
  },
];

function getMilestoneCategoryStyle(category: MilestoneCategory): {
  label: string;
  textClass: string;
  borderClass: string;
  activeBgClass: string;
  dotClass: string;
} {
  switch (category) {
    case 'positive':
      return {
        label: 'Positivo',
        textClass: 'text-emerald-400',
        borderClass: 'border-emerald-600/45',
        activeBgClass: 'bg-emerald-950/40 border-emerald-500/75',
        dotClass: 'bg-emerald-400',
      };
    case 'critical':
      return {
        label: 'Crítico',
        textClass: 'text-red-400',
        borderClass: 'border-red-600/45',
        activeBgClass: 'bg-red-950/40 border-red-500/75',
        dotClass: 'bg-red-400',
      };
    case 'political':
      return {
        label: 'Político',
        textClass: 'text-amber-400',
        borderClass: 'border-amber-600/45',
        activeBgClass: 'bg-amber-950/40 border-amber-500/75',
        dotClass: 'bg-amber-400',
      };
  }
}

interface TooltipPayloadItem {
  name: string;
  value: number | [number, number];
  color: string;
  dataKey: string;
  payload?: ChartPoint;
}

function TerminalTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: TooltipPayloadItem[];
  label?: string;
}) {
  if (!active || !payload || payload.length === 0) return null;

  const point = payload[0]?.payload;
  const isGhostPoint = Boolean(point?.isGhostPoint);
  const isFanPoint = Boolean(point?.isFanPoint);
  // On actual points (including bridge), hide ghost* and fan* helper series to avoid duplicates
  const visibleEntries =
    isGhostPoint || isFanPoint
      ? payload.filter((entry) => entry.dataKey !== 'fanInnerBand')
      : payload.filter(
          (entry) => !entry.dataKey.startsWith('ghost') && !entry.dataKey.startsWith('fan')
        );

  if (visibleEntries.length === 0) return null;

  return (
    <div className="bg-[#0E131D] border border-[#2D384D] rounded px-3 py-2 shadow-lg text-xs">
      <div className="font-mono text-slate-300 font-semibold pb-1 mb-1 border-b border-[#1E2636] flex items-center justify-between gap-3">
        <span>{label}</span>
        {isGhostPoint ? (
          <span className="text-[10px] text-amber-400">Proyección 1M + Abanico</span>
        ) : isFanPoint ? (
          <span className="text-[10px] text-sky-300">
            Abanico +{point?.fanHorizon ?? ''}M
          </span>
        ) : null}
      </div>
      <div className="space-y-1">
        {visibleEntries.map((entry) => {
          let formatted = '';
          if (Array.isArray(entry.value)) {
            formatted = `${formatNumber(entry.value[0], 1)}% – ${formatNumber(entry.value[1], 1)}%`;
          } else {
            formatted = formatNumber(entry.value, 1);
            if (entry.dataKey === 'netReservesUsdM' || entry.dataKey === 'ghostReserves') {
              formatted = formatUsdM(entry.value);
            } else if (
              entry.dataKey === 'monthlyInflation' ||
              entry.dataKey === 'ghostInflation' ||
              entry.dataKey === 'remInflation3m' ||
              entry.dataKey === 'ghostRem' ||
              entry.dataKey === 'policyRateTem' ||
              entry.dataKey === 'ghostTem' ||
              entry.dataKey === 'ministerCutOffTem' ||
              entry.dataKey === 'ghostMinisterCutOffTem' ||
              entry.dataKey === 'ministerCutOffTna' ||
              entry.dataKey === 'policyRateTna' ||
              entry.dataKey === 'fxGap' ||
              entry.dataKey === 'ghostFxGap' ||
              entry.dataKey === 'credibility' ||
              entry.dataKey === 'ghostCredibility' ||
              entry.dataKey === 'fanUpper' ||
              entry.dataKey === 'fanLower' ||
              entry.dataKey === 'fanCentral'
            ) {
              const isTem =
                entry.dataKey === 'policyRateTem' ||
                entry.dataKey === 'ghostTem' ||
                entry.dataKey === 'ministerCutOffTem' ||
                entry.dataKey === 'ghostMinisterCutOffTem';
              formatted = `${formatNumber(entry.value, isTem ? 2 : 1)}%`;
            } else if (entry.dataKey === 'activityIndex' || entry.dataKey === 'ghostActivity') {
              formatted = `${formatNumber(entry.value, 1)} pts`;
            }
          }
          return (
            <div key={entry.dataKey} className="flex items-center justify-between gap-4 font-mono tabular-nums">
              <span style={{ color: entry.color }}>{entry.name}</span>
              <span className="text-slate-100 font-medium">{formatted}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function MacroChartsPanel({
  history,
  projectedNext,
  cityThermometer,
  milestones,
  policy,
  boardMode = 'full',
  competitiveSeed = null,
  scenarioName = 'BCRA',
  activeRofexContracts = [],
  hasModifiedControls = false,
  treasuryAssistance = false,
  unsterilizedPesosTrn = 0,
  onExecuteVoluntarySwap,
  onOpenStressTest,
  onOpenSwapModal,
  lastDebtSwapNotice,
  cepoLayers,
  activeAgreement = null,
  lastFiscalNotice = null,
  lastDiplomacyNotice = null,
  onNegotiateFiscalPact,
  onToggleChinaSwapFreeUse,
  onToggleSmlBrazil,
  onExecuteInvestorRoadshow,
  onDisburseMultilateral,
  onRequestProactiveImfAdvance,
  onExecuteSovereignBuyback,
  lastBuybackNotice = null,
  onExecuteGoldOperation,
  lastGoldNotice = null,
  onUpdateNormativaComA,
  onProposeBill,
  onIssueBudgetOpinion,
  onToggleStateEntity,
  onEnactIrreversibleRegime,
  onUpdateMicrostructure,
  playerRole = 'bcra-president',
  onRunSefycInspection,
  onAuthorizeEntity,
  onIssueSustainabilityOpinion,
  onUpdateMinisterPolicy,
  onSubmitLawWithTrack,
  onToggleBudgetReconduction,
  onSignRegionalPact,
  onApproveRigiProject,
  onEnactDeregulation,
  onLaunchEnergyPlan,
  onToggleAntidumping,
  onToggleImportQuotas,
  onToggleCustomsAudit,
  onSignTradeAgreement,
  onExecuteDualBondSwap,
  onExecuteCurveExtensionSwap,
  onSettleCammesaDebt,
  onPurchaseTreasuryFx,
  onMinisterSovereignBuyback,
  onIssueNyLawBond,
  onNegotiateWithBcra,
  onProposeJointBcraPact,
  onSelectStatementTemplate,
  onResolveSectoralConflict,
  onResolvePutsExecution,
  onDissolveTrustFund,
  onSanitizeEnterprise,
  onPrivatizeEnterprise,
  onResolveProvincialBailout,
  onEnactObrasSocialesDeregulation,
  onNegotiateCiadiSettlement,
  onInterveneIndec,
  onOpenNegotiationTable,
  isGhostBarOpen = false,
  speechTone = 'tecnico-tranquilizador',
  onSpeechToneChange,
  customDeclaration = '',
  onCustomDeclarationChange,
  requestedTab = null,
  disabled = false,
}: MacroChartsPanelProps) {
  const panelRootRef = useRef<HTMLElement | null>(null);
  const [activeTab, setActiveTab] = useState<ChartTab>('inflation-rate');
  const [lastDashboardTab, setLastDashboardTab] = useState<ChartTab>('inflation-rate');
  const [selectedMilestoneId, setSelectedMilestoneId] = useState<string | null>(null);
  const [swapIndexation, setSwapIndexation] = useState<DebtSwapIndexation>('cer');
  const [selectedHeatmapMonth, setSelectedHeatmapMonth] = useState<number>(1);
  const [ghostRunInput, setGhostRunInput] = useState('');
  const [activeGhostRun, setActiveGhostRun] = useState<GhostRunData | null>(null);
  const [ghostFeedback, setGhostFeedback] = useState<string | null>(null);
  const [copiedGhost, setCopiedGhost] = useState(false);

  const isMinister = playerRole === 'economy-minister';
  const effectiveMinisterPolicy =
    policy?.ministerPolicy ?? createDefaultEconomyMinisterPolicy();
  const activeTabMeta = CHART_TABS.find((t) => t.id === activeTab) ?? CHART_TABS[0];
  const isDashboardActive = DASHBOARD_SUB_TABS.includes(activeTab);
  const activePrimaryId: PrimaryNavId = isDashboardActive
    ? 'dashboard'
    : (activeTab as PrimaryNavId);

  useEffect(() => {
    if (!requestedTab) return;
    if (isMinister && requestedTab.tab === 'podium') return;
    setActiveTab(requestedTab.tab);
    panelRootRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [requestedTab, isMinister]);

  useEffect(() => {
    if (isMinister && activeTab === 'podium') {
      setActiveTab(lastDashboardTab);
    }
  }, [isMinister, activeTab, lastDashboardTab]);

  const primaryNavTabs: Array<{ id: PrimaryNavId; label: string; title: string; testId: string }> =
    isMinister
      ? [
          {
            id: 'dashboard',
            label: 'Tablero Fiscal',
            title: 'Series macro, recaudación, actividad, mercados e hitos del mandato',
            testId: 'nav-tab-dashboard',
          },
          {
            id: 'national-accounts',
            label: 'Actividad y PBI',
            title: 'Cuentas Nacionales: PBI Real y USD, Demanda Agregada (C+I+G+X-M), EMAE Sectorial, UCII y PBI Per Cápita',
            testId: 'chart-tab-national-accounts',
          },
          {
            id: 'balance',
            label: 'Cuentas y Deuda',
            title: 'Resultado primario/financiero, Caja Tesoro y Curva Soberana',
            testId: 'chart-tab-balance',
          },
          {
            id: 'normativa',
            label: 'Leyes y Federalismo',
            title: 'Vía Legislativa (Ley/DNU), Presupuesto, Reforma Fiscal, RIGI y Tablero Federal por Regiones (5 Bloques)',
            testId: 'chart-tab-normativa',
          },
          {
            id: 'external-relations',
            label: 'Externas (Diplomacia y Comercio)',
            title: 'Aranceles, Impuesto PAÍS, Aduana, Antidumping, Cupos, Acuerdos Bilaterales, BID/BM/CAF, Roadshows y FMI',
            testId: 'chart-tab-external-relations',
          },
          {
            id: 'fiscal-treasury',
            label: 'Mesa con el BCRA',
            title: 'Coordinación con el BCRA (IA): tasas, compra de divisas, Letras y vencimientos',
            testId: 'chart-tab-fiscal-treasury',
          },
        ]
      : [
          {
            id: 'dashboard',
            label: 'Tablero Monetario',
            title: 'IPC, Tasa, Reservas, Actividad, Mercados e Hitos',
            testId: 'nav-tab-dashboard',
          },
          {
            id: 'national-accounts',
            label: 'Actividad y PBI',
            title: 'Cuentas Nacionales: PBI Real y USD, Demanda Agregada (C+I+G+X-M), EMAE Sectorial, UCII y PBI Per Cápita',
            testId: 'chart-tab-national-accounts',
          },
          {
            id: 'balance',
            label: 'Balance BCRA',
            title: 'Reservas Brutas/Netas, Base Monetaria, Pasivos Remunerados y Solvencia Patrimonial',
            testId: 'chart-tab-balance',
          },
          {
            id: 'normativa',
            label: 'Normativa (Com. "A")',
            title: 'Comunicaciones "A", PGNM, Market Makers, Supervisión SEFyC y Dictámenes',
            testId: 'chart-tab-normativa',
          },
          {
            id: 'external-relations',
            label: 'Externas (Banca Central)',
            title: 'Swap PBOC China, Sistema SML Brasil, Repos Internacionales, Oro BIS y FMI',
            testId: 'chart-tab-external-relations',
          },
          {
            id: 'fiscal-treasury',
            label: 'Mesa con Hacienda',
            title: 'Coordinación fiscal-monetaria, superávit primario y Cuenta del Tesoro',
            testId: 'chart-tab-fiscal-treasury',
          },
          {
            id: 'podium',
            label: 'El Atril',
            title: 'Discurso monetario, prensa de la City y reclamos de Bancos y Exportadores',
            testId: 'chart-tab-podium',
          },
        ];

  const handleSelectPrimaryTab = (id: PrimaryNavId) => {
    if (id === 'dashboard') {
      setActiveTab(lastDashboardTab);
    } else {
      setActiveTab(id);
    }
  };

  const handleSelectDashboardSubTab = (subId: ChartTab) => {
    setLastDashboardTab(subId);
    setActiveTab(subId);
  };
  const recentRows = [...history].reverse().slice(0, 10);
  const latestSnapshot = history[history.length - 1];
  const maturityWall =
    latestSnapshot?.maturityWall ??
    createInitialMaturityWall(latestSnapshot?.remuneratedLiabilitiesTrn ?? 15);
  const maturitySummary = evaluateMaturityWall(maturityWall, latestSnapshot?.month ?? 1);
  const selectedMilestone =
    milestones.find((m) => m.id === selectedMilestoneId) ??
    (milestones.length > 0 ? milestones[milestones.length - 1] : null);

  const handleCopyGhostRun = () => {
    const code = encodeGhostRun(history, {
      label: `${scenarioName} (M${latestSnapshot?.month ?? 1})`,
      seed: competitiveSeed,
      scenarioId: latestSnapshot?.scenarioId ?? 'custom',
    });
    setGhostRunInput(code);
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(code).catch(() => {});
    }
    setCopiedGhost(true);
    setGhostFeedback('Código Ghost Run generado y listo para compartir o cargar.');
    setTimeout(() => setCopiedGhost(false), 2200);
  };

  const handleLoadGhostRun = () => {
    const decoded = decodeGhostRun(ghostRunInput);
    if (!decoded) {
      setGhostFeedback('Código Ghost inválido. Pegá un código que comience con GHOST1:');
      return;
    }
    setActiveGhostRun(decoded);
    setGhostFeedback(
      `Ghost Run activo: "${decoded.label}" (${decoded.points.length} meses comparados).`
    );
  };

  const handleDownloadCsv = () => {
    const csv = buildHistoryCsv(history);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `bcra-simulator-m${latestSnapshot?.month ?? 1}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setGhostFeedback('Serie histórica exportada en CSV.');
  };

  // Build 4-month inflation uncertainty fan chart (visual-only, zero impact on macroEngine formulas)
  const inflationFan = buildInflationFanChart(latestSnapshot, projectedNext, {
    treasuryAssistance,
    unsterilizedPesosTrn,
  });
  const fanHorizon4 = inflationFan.points[inflationFan.points.length - 1];
  const fanStyle =
    inflationFan.regime === 'anchored'
      ? {
          outerFill: '#10B981',
          innerFill: '#34D399',
          outerOpacity: 0.13,
          innerOpacity: 0.24,
          textClass: 'text-emerald-400',
          borderClass: 'border-emerald-500/35 bg-emerald-950/20',
        }
      : inflationFan.regime === 'unanchored'
        ? {
            outerFill: '#EF4444',
            innerFill: '#F59E0B',
            outerOpacity: 0.16,
            innerOpacity: 0.25,
            textClass: 'text-red-400',
            borderClass: 'border-red-500/40 bg-red-950/25',
          }
        : {
            outerFill: '#F59E0B',
            innerFill: '#FBBF24',
            outerOpacity: 0.12,
            innerOpacity: 0.2,
            textClass: 'text-amber-300',
            borderClass: 'border-amber-500/30 bg-amber-950/15',
          };

  const ghostPointByMonth = new Map(
    (activeGhostRun?.points ?? []).map((pt) => [pt.month, pt])
  );

  // Build chart data with a seamless dashed bridge from the latest actual point to the live ghost projection
  const chartData: ChartPoint[] = history.map((snap, idx) => {
    const isLastActual = idx === history.length - 1;
    const gPt = ghostPointByMonth.get(snap.month);
    const ghostRunFields = gPt
      ? {
          ghostRunInflation: gPt.monthlyInflation,
          ghostRunReserves: gPt.netReservesUsdM,
          ghostRunFxGap: gPt.fxGap,
          ghostRunActivity: gPt.activityIndex,
        }
      : {};
    if (!isLastActual) return { ...snap, ...ghostRunFields };
    return {
      ...snap,
      ...ghostRunFields,
      ghostInflation: snap.monthlyInflation,
      ghostRem: snap.remInflation3m,
      ghostTem: snap.policyRateTem,
      ghostReserves: snap.netReservesUsdM,
      ghostFxGap: snap.fxGap,
      ghostActivity: snap.activityIndex,
      ghostCredibility: snap.credibility,
    };
  });

  chartData.push({
    dateLabel: `${projectedNext.dateLabel} (Proy.)`,
    isGhostPoint: true,
    ghostInflation: projectedNext.monthlyInflation,
    ghostRem: projectedNext.remInflation3m,
    ghostTem: projectedNext.policyRateTem,
    ghostReserves: projectedNext.netReservesUsdM,
    ghostFxGap: projectedNext.fxGap,
    ghostActivity: projectedNext.activityIndex,
    ghostCredibility: projectedNext.credibility,
  });

  // Build dedicated IPC / Tasa series including the 4-month shaded uncertainty cone
  const projectedAuctionMetrics = computeAuctionLiveMetrics(
    latestSnapshot,
    effectiveMinisterPolicy,
    projectedNext
  );
  const inflationFanChartData: ChartPoint[] = history.map((snap, idx) => {
    const isLastActual = idx === history.length - 1;
    const gPt = ghostPointByMonth.get(snap.month);
    const ghostRunFields = gPt ? { ghostRunInflation: gPt.monthlyInflation } : {};
    const snapAuction = computeAuctionLiveMetrics(snap, effectiveMinisterPolicy);
    const ministerCurveFields = {
      ministerCutOffTem: snapAuction.cutOffTemPct,
      ministerCutOffTna: snapAuction.cutOffTnaPct,
    };
    if (!isLastActual) return { ...snap, ...ghostRunFields, ...ministerCurveFields };
    return {
      ...snap,
      ...ghostRunFields,
      ...ministerCurveFields,
      ghostInflation: snap.monthlyInflation,
      ghostRem: snap.remInflation3m,
      ghostTem: snap.policyRateTem,
      ghostMinisterCutOffTem: snapAuction.cutOffTemPct,
      fanOuterBand: [snap.monthlyInflation, snap.monthlyInflation],
      fanInnerBand: [snap.monthlyInflation, snap.monthlyInflation],
      fanUpper: snap.monthlyInflation,
      fanLower: snap.monthlyInflation,
      fanCentral: snap.monthlyInflation,
    };
  });

  inflationFan.points.forEach((pt) => {
    if (pt.horizon === 1) {
      inflationFanChartData.push({
        dateLabel: pt.dateLabel,
        isGhostPoint: true,
        isFanPoint: true,
        fanHorizon: 1,
        ghostInflation: projectedNext.monthlyInflation,
        ghostRem: projectedNext.remInflation3m,
        ghostTem: projectedNext.policyRateTem,
        ghostMinisterCutOffTem: projectedAuctionMetrics.cutOffTemPct,
        fanOuterBand: pt.outerBand,
        fanInnerBand: pt.innerBand,
        fanUpper: pt.outerUpper,
        fanLower: pt.outerLower,
        fanCentral: pt.central,
      });
    } else {
      inflationFanChartData.push({
        dateLabel: pt.dateLabel,
        isFanPoint: true,
        fanHorizon: pt.horizon,
        fanOuterBand: pt.outerBand,
        fanInnerBand: pt.innerBand,
        fanUpper: pt.outerUpper,
        fanLower: pt.outerLower,
        fanCentral: pt.central,
      });
    }
  });

  return (
    <section
      ref={panelRootRef}
      aria-label="Gráficos y Serie Macroeconómica"
      className="bg-[#111621] border border-[#222B3B] rounded-lg flex flex-col min-w-0"
    >
      {/* Tab Bar */}
      {(() => {
        const tabAlerts = computeThematicTabAlerts(latestSnapshot, activeAgreement ?? null);
        const dotColor = (level: 'green' | 'amber' | 'red') =>
          level === 'red'
            ? 'bg-red-500'
            : level === 'amber'
              ? 'bg-amber-400'
              : 'bg-emerald-400';

        return (
          <div className="border-b border-[#1E2636]">
            {/* Primary 6-Tab Role-Dynamic Navigation Bar */}
            <div className="px-3 sm:px-4 pt-2 pb-0 flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
              <div
                role="tablist"
                aria-label="Navegación principal por rol"
                data-testid="role-dynamic-nav-bar"
                className="flex flex-wrap items-center gap-x-1 gap-y-0.5"
              >
                {primaryNavTabs.map((tab) => {
                  const selected = tab.id === activePrimaryId;
                  const thematicAlert =
                    tab.id === 'balance'
                      ? tabAlerts.balance
                      : tab.id === 'normativa'
                        ? tabAlerts.normativa
                        : tab.id === 'external-relations'
                          ? tabAlerts.external
                          : null;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      id={`tab-${tab.id}`}
                      data-testid={tab.testId}
                      aria-selected={selected}
                      aria-controls={`panel-${activeTab}`}
                      title={thematicAlert ? `${tab.label}: ${thematicAlert.reason}` : tab.title}
                      onClick={() => handleSelectPrimaryTab(tab.id)}
                      className={`px-2 py-2 text-[11px] font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1.5 ${
                        selected
                          ? isMinister
                            ? 'border-emerald-400 text-emerald-300'
                            : 'border-amber-400 text-amber-400'
                          : 'border-transparent text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {thematicAlert && (
                        <span
                          data-testid={`tab-alert-dot-${tab.id}`}
                          data-alert-level={thematicAlert.level}
                          aria-hidden="true"
                          className={`w-1.5 h-1.5 rounded-full shrink-0 ${dotColor(thematicAlert.level)}`}
                        />
                      )}
                      <span>{tab.label}</span>
                      {!isMinister && tab.id === 'balance' && maturitySummary.hasWall && (
                        <span
                          data-testid="balance-wall-indicator"
                          className="font-mono text-[10px] text-red-400 font-semibold"
                        >
                          (!)
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
              <div className="pb-1.5 sm:pb-0 text-[10px] font-mono tabular-nums text-slate-500 whitespace-nowrap shrink-0">
                {history.length}m + 1 proy.
              </div>
            </div>

            {/* Secondary Chart Sub-Bar (visible inside Tablero Monetario / Tablero Fiscal) */}
            {isDashboardActive && (
              <div
                data-testid="dashboard-sub-tabs"
                className="px-3 sm:px-4 py-1.5 bg-[#0C1018] border-t border-[#1A2230] flex flex-wrap items-center gap-1"
              >
                {CHART_TABS.filter((t) => DASHBOARD_SUB_TABS.includes(t.id)).map((sub) => {
                  const subSelected = sub.id === activeTab;
                  return (
                    <button
                      key={sub.id}
                      type="button"
                      data-testid={`chart-tab-${sub.id}`}
                      onClick={() => handleSelectDashboardSubTab(sub.id)}
                      className={`px-2 py-1 rounded text-[10.5px] font-medium transition-colors cursor-pointer inline-flex items-center gap-1 ${
                        subSelected
                          ? 'bg-slate-800 text-amber-300 border border-amber-500/35'
                          : 'text-slate-400 hover:text-slate-200 border border-transparent'
                      }`}
                    >
                      <span>{sub.label}</span>
                      {sub.id === 'milestones' && (
                        <span
                          data-testid="milestones-count-badge"
                          className={`font-mono tabular-nums text-[10px] ${
                            subSelected ? 'text-amber-300' : 'text-slate-500'
                          }`}
                        >
                          ({milestones.length})
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        );
      })()}

      {/* Live Ghost Projection Strip */}
      <div
        data-testid="ghost-projection-strip"
        className="px-4 py-2 bg-[#0E131D] border-b border-[#1A2230] flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[11px] font-mono tabular-nums"
      >
        <span className="text-amber-400 font-semibold">
          Proyección fantasma ({projectedNext.dateLabel}):
        </span>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-slate-300">
          <span>
            IPC{' '}
            <strong
              data-testid="ghost-ipc"
              className={projectedNext.monthlyInflation >= 10 ? 'text-red-400' : 'text-slate-100'}
            >
              {formatNumber(projectedNext.monthlyInflation, 1)}%
            </strong>
          </span>
          <span>
            REM <strong className="text-sky-300">{formatNumber(projectedNext.remInflation3m, 1)}%</strong>
          </span>
          <span>
            Reservas{' '}
            <strong
              data-testid="ghost-reserves"
              className={projectedNext.netReservesUsdM < 0 ? 'text-red-400' : 'text-emerald-400'}
            >
              {formatUsdM(projectedNext.netReservesUsdM)}
            </strong>
          </span>
          <span>
            Brecha{' '}
            <strong className={projectedNext.fxGap >= 60 ? 'text-red-400' : 'text-amber-300'}>
              {formatNumber(projectedNext.fxGap, 1)}%
            </strong>
          </span>
          <span>
            Act. <strong className="text-sky-300">{formatNumber(projectedNext.activityIndex, 1)}</strong>
          </span>
        </div>
      </div>

      {/* Etapa 6: Ghost Run Comparador & Exportación CSV (Colapsable desde el header) */}
      {isGhostBarOpen && (
        <div
          data-testid="ghost-run-bar"
          className="px-4 py-1.5 bg-[#0B1019] border-b border-[#1A2230] flex flex-wrap items-center justify-between gap-2 text-[11px]"
        >
          <div className="flex flex-wrap items-center gap-1.5">
            <Ghost className="w-3.5 h-3.5 text-violet-400 shrink-0" aria-hidden="true" />
            <span className="font-mono text-[10px] uppercase text-violet-300 font-semibold">
              Ghost Run
            </span>
            <input
              type="text"
              value={ghostRunInput}
              onChange={(e) => setGhostRunInput(e.target.value)}
              placeholder="Pegar código GHOST1:..."
              aria-label="Código Ghost Run para comparar"
              data-testid="ghost-run-input"
              className="w-40 sm:w-52 px-2 py-0.5 rounded bg-[#111827] border border-slate-700 text-[10px] font-mono text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-violet-400"
            />
            <button
              type="button"
              data-testid="btn-load-ghost"
              onClick={handleLoadGhostRun}
              className="px-2 py-0.5 rounded bg-violet-500/20 hover:bg-violet-500/30 border border-violet-500/40 text-violet-200 text-[10px] font-semibold cursor-pointer"
            >
              Comparar
            </button>
            {activeGhostRun && (
              <button
                type="button"
                data-testid="btn-clear-ghost"
                onClick={() => {
                  setActiveGhostRun(null);
                  setGhostFeedback('Superposición Ghost Run desactivada.');
                }}
                className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] cursor-pointer"
              >
                <X className="w-3 h-3" /> Quitar
              </button>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              data-testid="btn-copy-ghost"
              onClick={handleCopyGhostRun}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-800/80 hover:bg-slate-700 border border-slate-700 text-slate-200 text-[10px] font-medium cursor-pointer"
            >
              {copiedGhost ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
              <span>{copiedGhost ? 'Copiado' : 'Copiar Ghost'}</span>
            </button>
            <button
              type="button"
              data-testid="btn-export-csv"
              onClick={handleDownloadCsv}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-200 text-[10px] font-semibold cursor-pointer"
            >
              <Download className="w-3 h-3" />
              <span>Exportar CSV</span>
            </button>
          </div>
          {ghostFeedback && (
            <div
              data-testid="ghost-run-feedback"
              className="w-full text-[10px] font-mono text-violet-300"
            >
              {ghostFeedback}
            </div>
          )}
        </div>
      )}

      {/* Chart Area */}
      <div
        id={`panel-${activeTab}`}
        role="tabpanel"
        aria-labelledby={`tab-${activeTab}`}
        className="p-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
          <div className="flex items-center gap-1.5 min-w-0">
            <p className="text-xs text-slate-400">
              {activeTab === 'balance'
                ? isMinister
                  ? 'Cuentas Públicas del Tesoro, Caja ARS/USD, Curva de Deuda Soberana y Licitaciones'
                  : 'Balance BCRA: Reservas Brutas/Netas, Base Monetaria, Pasivos Remunerados y Muro de Vencimientos'
                : activeTab === 'normativa'
                  ? isMinister
                    ? 'Vía Legislativa (Ley/DNU), Presupuesto, Reforma Fiscal, Ley RIGI, Reconducción y Tablero Federal por Regiones (5 Bloques)'
                    : 'Poder Normativo BCRA: Comunicaciones "A", Microestructura, SEFyC, Dictámenes de Sostenibilidad y Carta Orgánica'
                  : activeTab === 'external-relations'
                    ? isMinister
                      ? 'Comercio Exterior, Aranceles, Impuesto PAÍS, Aduana, Antidumping, Cupos, Acuerdos Bilaterales, BID/BM/CAF, Roadshows y FMI'
                      : 'Relaciones Externas (Banca Central): Swap PBOC China, SML Brasil, Repos Internacionales, Oro en el BIS y FMI'
                    : activeTab === 'fiscal-treasury'
                      ? isMinister
                        ? 'Coordinación con el BCRA (IA): Tasas, Compra de Divisas, Rescate de Letras Intransferibles y Vencimientos'
                        : 'Mesa con Hacienda: Coordinación Fiscal-Monetaria, Pactos con Economía y Cuenta del Tesoro'
                      : activeTab === 'podium'
                        ? isMinister
                          ? 'El Atril de Hacienda: Discurso Fiscal, Prensa Económica, Gobernadores, Gremios y Empleo'
                          : 'El Atril de Reconquista 266: Forward Guidance, Prensa de la City, Bancos y Exportadores'
                        : activeTabMeta.subtitle}
            </p>
            {activeTab === 'inflation-rate' && (
              <MacroTooltip tooltipKey="inflationFanChart" preferredPlacement="bottom">
                <span className="sr-only">Información sobre Gráfico de Abanico de Inflación (Fan Chart)</span>
              </MacroTooltip>
            )}
            {activeTab === 'markets' && (
              <MacroTooltip tooltipKey="capitalMarkets" preferredPlacement="bottom">
                <span className="sr-only">Información sobre Monitor Bursátil (Merval y Riesgo País)</span>
              </MacroTooltip>
            )}
            {activeTab === 'balance' && !isMinister && (
              <MacroTooltip tooltipKey="maturityWallSwap" preferredPlacement="bottom">
                <span className="sr-only">Información sobre Muro de Vencimientos y Canje Voluntario</span>
              </MacroTooltip>
            )}
            {activeTab === 'milestones' && (
              <MacroTooltip tooltipKey="milestonesTimeline" preferredPlacement="bottom">
                <span className="sr-only">Información sobre Línea de Tiempo de Hitos</span>
              </MacroTooltip>
            )}
          </div>
          {/* Clean inline legend */}
          <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono">
            {activeTab === 'inflation-rate' && (
              <>
                <span className="text-red-400">― IPC Real</span>
                <span className="text-sky-300">┄ REM 3M</span>
                <span className="text-amber-400">
                  {isMinister ? '― Tasa Corte LECAP' : '― TEM'}
                </span>
                <span className="text-slate-400">⋯ Proy. 1M</span>
                <span className={fanStyle.textClass}>▒ Abanico 4M</span>
              </>
            )}
            {activeTab === 'reserves-gap' && (
              <>
                <span className="text-emerald-400">■ Reservas Netas</span>
                <span className="text-amber-400">― Brecha (%)</span>
                <span className="text-slate-400">⋯ Proy. próximo mes</span>
              </>
            )}
            {activeTab === 'activity-credibility' && (
              <>
                <span className="text-sky-400">― Actividad (Base 100)</span>
                <span className="text-emerald-400">― Credibilidad (%)</span>
                <span className="text-slate-400">⋯ Proy. próximo mes</span>
              </>
            )}
            {activeTab === 'markets' && (
              <>
                <span className="text-emerald-400">■ S&amp;P Merval USD</span>
                <span className="text-amber-400">― Riesgo País (pb)</span>
                <span className="text-slate-400">⋯ Preview turno</span>
              </>
            )}
            {activeTab === 'balance' && !isMinister && (
              <>
                <span className="text-red-400">■ Muro (&gt;40%)</span>
                <span className="text-sky-400">■ Curva normal</span>
                <span className="text-slate-400">┄ Límite 40%</span>
              </>
            )}
            {activeTab === 'milestones' && (
              <>
                <span className="text-emerald-400">◆ Positivo</span>
                <span className="text-amber-400">◆ Político</span>
                <span className="text-red-400">◆ Crítico</span>
              </>
            )}
          </div>
        </div>

        {activeTab === 'national-accounts' ? (
          <NationalAccountsTab
            history={history}
            projectedNext={projectedNext}
            boardMode={boardMode}
          />
        ) : activeTab === 'markets' ? (
          <CapitalMarketsPanel
            history={history}
            projectedNext={projectedNext}
            hasModifiedControls={hasModifiedControls}
          />
        ) : activeTab === 'fiscal-treasury' ? (
          isMinister ? (
            <MinisterBcraDeskTab
              current={latestSnapshot}
              disabled={disabled}
              onNegotiateWithBcra={onNegotiateWithBcra}
              onPurchaseTreasuryFx={onPurchaseTreasuryFx}
              onProposeJointBcraPact={onProposeJointBcraPact}
            />
          ) : (
            <FiscalCoordinationPanel
              current={latestSnapshot}
              onNegotiatePact={(pactType) => onNegotiateFiscalPact?.(pactType)}
              onExecuteSovereignBuyback={onExecuteSovereignBuyback}
              lastFiscalNotice={lastFiscalNotice}
              lastBuybackNotice={lastBuybackNotice}
              disabled={disabled}
            />
          )
        ) : activeTab === 'external-relations' ? (
          isMinister ? (
            <MinisterExternasTab
              current={latestSnapshot}
              ministerPolicy={effectiveMinisterPolicy}
              boardMode={boardMode}
              cepoLayers={cepoLayers ?? latestSnapshot.cepoLayers}
              activeAgreement={activeAgreement}
              lastDiplomacyNotice={lastDiplomacyNotice}
              onUpdateMinisterPolicy={(patch) => onUpdateMinisterPolicy?.(patch)}
              onToggleCustomsAudit={onToggleCustomsAudit}
              onToggleAntidumping={onToggleAntidumping}
              onToggleImportQuotas={onToggleImportQuotas}
              onSignTradeAgreement={onSignTradeAgreement}
              onDisburseMultilateral={(instId) => onDisburseMultilateral?.(instId)}
              onExecuteInvestorRoadshow={(tone) => onExecuteInvestorRoadshow?.(tone)}
              onRequestProactiveImfAdvance={() => onRequestProactiveImfAdvance?.()}
              onNegotiateCiadiSettlement={onNegotiateCiadiSettlement}
              disabled={disabled}
            />
          ) : (
            <BCRAExternasTab
              current={latestSnapshot}
              boardMode={boardMode}
              activeAgreement={activeAgreement}
              lastDiplomacyNotice={lastDiplomacyNotice}
              onToggleChinaSwapFreeUse={(action) => onToggleChinaSwapFreeUse?.(action)}
              onToggleSmlBrazil={() => onToggleSmlBrazil?.()}
              onExecuteGoldOperation={onExecuteGoldOperation}
              onRequestProactiveImfAdvance={() => onRequestProactiveImfAdvance?.()}
              onOpenSwapModal={onOpenSwapModal}
              disabled={disabled}
            />
          )
        ) : activeTab === 'normativa' ? (
          isMinister ? (
            <MinisterLegislacionTab
              current={latestSnapshot}
              ministerPolicy={effectiveMinisterPolicy}
              boardMode={boardMode}
              disabled={disabled}
              onUpdateMinisterPolicy={(patch) => onUpdateMinisterPolicy?.(patch)}
              onSubmitLawWithTrack={onSubmitLawWithTrack}
              onToggleBudgetReconduction={onToggleBudgetReconduction}
              onSignRegionalPact={onSignRegionalPact}
              onDissolveTrustFund={onDissolveTrustFund}
              onSanitizeEnterprise={onSanitizeEnterprise}
              onPrivatizeEnterprise={onPrivatizeEnterprise}
              onResolveProvincialBailout={onResolveProvincialBailout}
              onEnactObrasSocialesDeregulation={onEnactObrasSocialesDeregulation}
            />
          ) : (
            <BCRANormativaTab
              current={latestSnapshot}
              boardMode={boardMode}
              disabled={disabled}
              onUpdateNormativaComA={(next) => onUpdateNormativaComA?.(next)}
              onProposeBill={(billId) => onProposeBill?.(billId)}
              onIssueBudgetOpinion={(choice) => onIssueBudgetOpinion?.(choice)}
              onToggleStateEntity={(entityId) => onToggleStateEntity?.(entityId)}
              onEnactIrreversibleRegime={(regime) => onEnactIrreversibleRegime?.(regime)}
              onUpdateMicrostructure={onUpdateMicrostructure}
              onRunSefycInspection={onRunSefycInspection}
              onAuthorizeEntity={onAuthorizeEntity}
              onIssueSustainabilityOpinion={onIssueSustainabilityOpinion}
              onOpenStressTest={onOpenStressTest}
            />
          )
        ) : activeTab === 'podium' && !isMinister ? (
          <div data-testid="central-podium-dossier" className="space-y-4">
            <div
              className={`px-3.5 py-2.5 rounded-md border text-xs ${
                isMinister
                  ? 'bg-emerald-500/10 border-emerald-500/35 text-emerald-100'
                  : 'bg-sky-500/10 border-sky-500/35 text-sky-100'
              }`}
            >
              <div className="font-semibold">
                {isMinister
                  ? 'El Atril · Palacio de Hacienda (Discurso Fiscal, Tarifa, Federalismo y Empleo)'
                  : 'El Atril · Reconquista 266 (Discurso Monetario, Dólar, Tasas y Sistema Financiero)'}
              </div>
              <p className="text-[11px] opacity-85 mt-0.5">
                {isMinister
                  ? 'Seleccioná una declaración oficial para el Palacio de Hacienda o redactá tu mensaje en la columna derecha antes de ejecutar el mes.'
                  : 'Seleccioná una declaración oficial del Presidente del BCRA o redactá tu comunicado en la columna derecha antes de ejecutar el mes.'}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="rounded-lg border border-slate-800 bg-[#0b101b] p-3.5 space-y-2">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-200">
                  {isMinister
                    ? 'Agenda de Reclamos al Ministro de Economía'
                    : 'Agenda de Reclamos al Presidente del BCRA'}
                </div>
                {isMinister ? (
                  <ul className="space-y-2 text-[11px] text-slate-300">
                    <li className="p-2 rounded bg-slate-900/60 border border-slate-800">
                      <strong className="text-emerald-300">Gobernadores y Congreso:</strong>{' '}
                      Respaldo legislativo actual{' '}
                      <span className="font-mono">{latestSnapshot.congress?.governingSupportPct ?? 45}%</span>.
                      Reclaman ATN, obras públicas y previsibilidad en transferencias.
                    </li>
                    <li className="p-2 rounded bg-slate-900/60 border border-slate-800">
                      <strong className="text-amber-300">Gremios, Salarios y Tarifas:</strong>{' '}
                      Salario Real{' '}
                      <span className="font-mono">
                        {(latestSnapshot.ministerModeState?.realWageIndex ?? 96).toFixed(1)}
                      </span>{' '}
                      · Conflictividad{' '}
                      <span className="font-mono">
                        {latestSnapshot.ministerModeState?.socialUnrestPct ?? 30}%
                      </span>.
                    </li>
                    <li className="p-2 rounded bg-slate-900/60 border border-slate-800">
                      <strong className="text-sky-300">Bonistas y Tesorería:</strong>{' '}
                      Riesgo País{' '}
                      <span className="font-mono">
                        {Math.round(latestSnapshot.capitalMarkets?.countryRiskBps ?? 1200)} pb
                      </span>{' '}
                      · Rollover{' '}
                      <span className="font-mono">
                        {(latestSnapshot.ministerModeState?.lastAuctionRolloverPct ?? 100).toFixed(0)}%
                      </span>.
                    </li>
                  </ul>
                ) : (
                  <ul className="space-y-2 text-[11px] text-slate-300">
                    <li className="p-2 rounded bg-slate-900/60 border border-slate-800">
                      <strong className="text-sky-300">Bancos y Sistema Financiero:</strong>{' '}
                      Relación <span className="font-mono">{Math.round(latestSnapshot.sectors.banks)}/100</span> ·
                      Monitorean Pases, encajes y liquidez SEFyC.
                    </li>
                    <li className="p-2 rounded bg-slate-900/60 border border-slate-800">
                      <strong className="text-amber-300">Mesa Cambiaria y Exportadores:</strong>{' '}
                      Relación <span className="font-mono">{Math.round(latestSnapshot.sectors.exporters)}/100</span> ·
                      Brecha <span className="font-mono">{latestSnapshot.fxGap.toFixed(1)}%</span> · ITCRM{' '}
                      <span className="font-mono">{latestSnapshot.itcrm.toFixed(1)}</span>.
                    </li>
                    <li className="p-2 rounded bg-slate-900/60 border border-slate-800">
                      <strong className="text-emerald-300">Credibilidad y Ministerio de Economía:</strong>{' '}
                      Credibilidad <span className="font-mono">{Math.round(latestSnapshot.credibility)}%</span> ·
                      Hacienda <span className="font-mono">{Math.round(latestSnapshot.sectors.economyMinistry)}/100</span>.
                    </li>
                  </ul>
                )}
              </div>

              <div className="rounded-lg border border-slate-800 bg-[#0b101b] p-3.5 space-y-2">
                <div className="space-y-2">
                  <div className="text-xs font-semibold uppercase tracking-wider text-slate-200">
                    Plantillas de Comunicado Oficial ({isMinister ? 'Hacienda' : 'BCRA'})
                  </div>

                  {isMinister && onSpeechToneChange && (
                    <div
                      data-testid="central-podium-speech-tone"
                      className="p-2.5 rounded border border-emerald-500/35 bg-emerald-950/15 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2 text-[10.5px] font-mono">
                        <span className="text-emerald-300 font-semibold uppercase">
                          Tono del Mensaje (Palacio de Hacienda)
                        </span>
                        <span className="text-slate-400">Modula bonistas, CGT y Congreso</span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                        {MINISTER_SPEECH_TONE_LIST.map((toneSpec) => {
                          const active = speechTone === toneSpec.id;
                          return (
                            <button
                              key={toneSpec.id}
                              type="button"
                              disabled={disabled}
                              aria-pressed={active}
                              onClick={() => onSpeechToneChange(toneSpec.id)}
                              title={toneSpec.reactionBias}
                              className={`text-left px-2 py-1.5 rounded border text-[10.5px] transition-colors cursor-pointer ${
                                active
                                  ? 'bg-emerald-500/20 border-emerald-400 text-emerald-100 font-semibold'
                                  : 'bg-[#0D111A] border-slate-800 text-slate-300 hover:border-slate-600'
                              }`}
                            >
                              <div className="truncate">{toneSpec.shortLabel}</div>
                              <div className="text-[9.5px] text-slate-400 font-normal line-clamp-1">
                                {toneSpec.summary}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                      {onCustomDeclarationChange && (
                        <input
                          type="text"
                          value={customDeclaration}
                          maxLength={180}
                          disabled={disabled}
                          onChange={(e) => onCustomDeclarationChange(e.target.value.slice(0, 180))}
                          placeholder="Declaración personalizada opcional al mercado, sindicatos y gobernadores..."
                          className="w-full px-2.5 py-1.5 rounded bg-[#090D14] border border-slate-800 focus:border-emerald-400 focus:outline-none text-[11px] text-slate-100 placeholder:text-slate-500"
                        />
                      )}
                    </div>
                  )}

                  <div className="space-y-1.5">
                    {(isMinister
                      ? [
                          {
                            label: 'Ancla Fiscal y Superávit Innegociable',
                            text: 'El equilibrio fiscal primario no se negocia. Sostendremos el superávit del Tesoro para desplomar el Riesgo País, normalizar el crédito y garantizar el pago de vencimientos sin emisión.',
                          },
                          {
                            label: 'Pacto Federal y Alivio Productivo',
                            text: 'Convocamos a los gobernadores y al Congreso a consolidar un Pacto Fiscal Federal que elimine impuestos distorsivos, acelere inversiones RIGI y proteja el empleo formal.',
                          },
                          {
                            label: 'Tarifas Focalizadas y Defensa del Salario',
                            text: 'El ordenamiento tarifario protege a los sectores vulnerables mediante tarifa social focalizada mientras recuperamos el poder adquisitivo con baja sostenida de la inflación.',
                          },
                        ]
                      : [
                          {
                            label: 'Halcón Anti-Inflacionario (Emisión Cero)',
                            text: 'La prioridad absoluta del Banco Central es erradicar la inflación. Mantendremos tasas reales positivas, emisión fiscal cero y firmeza en el ancla nominal.',
                          },
                          {
                            label: 'Defensa de Reservas y Estabilidad Cambiaria',
                            text: 'El BCRA defenderá con disciplina la acumulación de reservas internacionales y la solvencia del sistema financiero supervisado por la SEFyC.',
                          },
                          {
                            label: 'Normalización Cambiaria Ordenada',
                            text: 'Avanzaremos con prudencia técnica en el levantamiento secuencial de restricciones cambiarias a medida que se consoliden las reservas netas.',
                          },
                        ]
                    ).map((tpl) => (
                      <button
                        key={tpl.label}
                        type="button"
                        disabled={disabled || !onSelectStatementTemplate}
                        onClick={() => onSelectStatementTemplate?.(tpl.text)}
                        className="w-full text-left p-2.5 rounded border border-slate-800 bg-slate-900/60 hover:bg-slate-800/80 hover:border-sky-500/40 transition-colors cursor-pointer disabled:opacity-45"
                      >
                        <div className="text-[11px] font-semibold text-sky-300">{tpl.label}</div>
                        <div className="text-[10.5px] text-slate-400 mt-0.5 line-clamp-2">
                          {tpl.text}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : activeTab === 'balance' ? (
          isMinister ? (
            <MinisterAccountsDebtTab
              current={latestSnapshot}
              ministerPolicy={effectiveMinisterPolicy}
              disabled={disabled}
              onUpdateMinisterPolicy={(patch) => onUpdateMinisterPolicy?.(patch)}
              onExecuteDualBondSwap={onExecuteDualBondSwap}
              onExecuteCurveExtensionSwap={onExecuteCurveExtensionSwap}
              onPurchaseTreasuryFx={onPurchaseTreasuryFx}
              onMinisterSovereignBuyback={onMinisterSovereignBuyback}
              onIssueNyLawBond={onIssueNyLawBond}
              onNegotiateCiadiSettlement={onNegotiateCiadiSettlement}
              boardMode={boardMode}
            />
          ) : (
            <div
              data-testid="balance-sheet-panel"
              className="min-h-[290px] flex flex-col justify-between gap-3"
            >
            {/* Bank Stress Test Diagnostic Bar (does not consume turns) */}
            {onOpenStressTest && (
              <div className="px-3 py-2 rounded-md bg-sky-950/25 border border-sky-500/35 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <FlaskConical className="w-4 h-4 text-sky-400 shrink-0" aria-hidden="true" />
                  <MacroTooltip tooltipKey="bankStressTest" preferredPlacement="bottom">
                    <span className="text-xs font-semibold text-slate-100">
                      Diagnóstico de Solvencia · Simulador de Estrés Bancario (LCR)
                    </span>
                  </MacroTooltip>
                </div>
                <button
                  type="button"
                  onClick={onOpenStressTest}
                  data-testid="open-stress-test-btn"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <FlaskConical className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Test de Estrés Bancario</span>
                </button>
              </div>
            )}

            {/* Top summary strip */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 font-mono tabular-nums text-[11px]">
              <div className="px-3 py-2 rounded bg-[#0E131D] border border-[#1E2636]">
                <div className="text-[10px] text-slate-400 font-sans">Stock Pasivos 6M</div>
                <div className="text-sm font-semibold text-slate-100 mt-0.5">
                  ${formatNumber(maturitySummary.totalSixMonthTrn, 2)} B
                </div>
              </div>
              <div className="px-3 py-2 rounded bg-[#0E131D] border border-[#1E2636]">
                <div className="text-[10px] text-slate-400 font-sans">Estado de Vencimientos</div>
                <div
                  data-testid="maturity-wall-status"
                  className={`text-xs font-semibold mt-0.5 ${
                    maturitySummary.hasWall ? 'text-red-400' : 'text-emerald-400'
                  }`}
                >
                  {maturitySummary.hasWall
                    ? `Muro Mes +${maturitySummary.peakMonthOffset} (${formatNumber(maturitySummary.peakSharePct, 1)}%)`
                    : `Curva despejada (máx. ${formatNumber(maturitySummary.peakSharePct, 1)}%)`}
                </div>
              </div>
              <div className="px-3 py-2 rounded bg-[#0E131D] border border-[#1E2636]">
                <div className="text-[10px] text-slate-400 font-sans">Sobretasa / Stock Indexado</div>
                <div className="text-xs font-semibold mt-0.5 flex items-center justify-between gap-2">
                  <span
                    className={
                      maturitySummary.wallSurchargeTna > 0 ? 'text-red-400' : 'text-emerald-400'
                    }
                  >
                    {maturitySummary.wallSurchargeTna > 0
                      ? `+${formatNumber(maturitySummary.wallSurchargeTna, 1)}% TNA`
                      : '0% sobretasa'}
                  </span>
                  <span className="text-slate-400 text-[10px]">
                    {maturityWall.indexedLongTermDebtTrn > 0.05
                      ? `$${formatNumber(maturityWall.indexedLongTermDebtTrn, 2)}B ${
                          maturityWall.indexedType === 'dollar-linked' ? 'DL' : 'CER'
                        }`
                      : 'Sin indexada'}
                  </span>
                </div>
              </div>
            </div>

            {/* BCRA Real Patrimonial Solvency Card */}
            {(() => {
              const realSolvency = computeBcraRealSolvency(latestSnapshot, activeRofexContracts);
              const activeTranches = latestSnapshot.activeSwapTranches ?? [];
              const monthlySwapInterest = activeTranches.reduce((sum, id) => {
                const found = SWAP_TRANCHE_CATALOG.find((s) => s.id === id);
                return sum + (found ? found.monthlyInterestUsdM : 0);
              }, 0);

              return (
                <div
                  data-testid="balance-real-solvency-card"
                  className="p-3 rounded-md bg-[#0E131D] border border-[#222B3B] space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <Landmark className="w-3.5 h-3.5 text-sky-400 shrink-0" aria-hidden="true" />
                      <MacroTooltip tooltipKey="realSolvency" preferredPlacement="bottom">
                        <span className="text-xs font-semibold text-slate-100">
                          Solvencia Patrimonial Real del BCRA (Balance en USD)
                        </span>
                      </MacroTooltip>
                    </div>
                    <div className="flex items-center gap-2 font-mono tabular-nums text-xs">
                      <span
                        data-testid="balance-solvency-ratio"
                        className={`font-bold ${
                          realSolvency.tone === 'positive'
                            ? 'text-emerald-400'
                            : realSolvency.tone === 'warning'
                              ? 'text-amber-300'
                              : 'text-red-400'
                        }`}
                      >
                        {formatNumber(realSolvency.solvencyRatioPct, 1)}% · {realSolvency.gradeLabel}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono tabular-nums text-[10.5px]">
                    <div className="p-2 rounded bg-[#131A27] border border-[#1E2738]">
                      <div className="text-[10px] text-slate-400 font-sans">Reservas Netas / Brutas</div>
                      <div className="mt-0.5 font-semibold text-slate-100">
                        {formatUsdM(realSolvency.netReservesUsdM)} / {formatUsdM(realSolvency.grossReservesUsdM)}
                      </div>
                    </div>
                    <div className="p-2 rounded bg-[#131A27] border border-[#1E2738]">
                      <div className="text-[10px] text-slate-400 font-sans">Letras Intransf. (25% val.)</div>
                      <div className="mt-0.5 font-semibold text-amber-300">
                        {formatUsdM(realSolvency.letrasRecoverableUsdM)}
                        <span className="text-[9.5px] text-slate-500 ml-1">
                          ({formatUsdM(realSolvency.letrasIntransferiblesUsdM)} nom.)
                        </span>
                      </div>
                    </div>
                    <div className="p-2 rounded bg-[#131A27] border border-[#1E2738]">
                      <div className="text-[10px] text-slate-400 font-sans">Base + Pasivos Rem. (USD)</div>
                      <div className="mt-0.5 font-semibold text-red-300">
                        -{formatUsdM(realSolvency.monetaryLiabilitiesUsdM)}
                      </div>
                    </div>
                    <div className="p-2 rounded bg-[#131A27] border border-[#1E2738]">
                      <div className="text-[10px] text-slate-400 font-sans">Futuros + BOPREAL + Swaps</div>
                      <div className="mt-0.5 font-semibold text-red-300">
                        -{formatUsdM(
                          realSolvency.boprealLiabilityUsdM +
                            realSolvency.futuresExposureUsdM +
                            realSolvency.activeSwapsUsdM
                        )}
                      </div>
                      <div className="text-[9.5px] text-slate-400 mt-0.5 leading-tight">
                        ROFEX {formatInteger(realSolvency.openRofexNotionalUsdM)}M · BOPREAL {formatInteger(realSolvency.boprealLiabilityUsdM)}M
                      </div>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-[#1B2332] flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono tabular-nums">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span className="text-slate-400">
                        Patrimonio Neto Real:{' '}
                        <strong
                          className={
                            realSolvency.realNetWorthUsdM >= 0 ? 'text-emerald-400' : 'text-red-300'
                          }
                        >
                          {formatUsdM(realSolvency.realNetWorthUsdM)}
                        </strong>
                      </span>
                      <span className="text-slate-500">·</span>
                      <span
                        data-testid="balance-solvency-impact"
                        className={
                          realSolvency.solvencyRatioPct >= 65
                            ? 'text-emerald-400'
                            : realSolvency.solvencyRatioPct < 22
                              ? 'text-red-300'
                              : 'text-slate-300'
                        }
                      >
                        Impacto Rating/Cred.:{' '}
                        <strong>
                          {realSolvency.solvencyRatioPct >= 65
                            ? '+1 Cred./mes · Mejora Rating'
                            : realSolvency.solvencyRatioPct < 15
                              ? '-1 Cred./mes · Deteriora Rating'
                              : realSolvency.solvencyRatioPct < 22
                                ? 'Presión negativa en Rating'
                                : 'Estable'}
                        </strong>
                      </span>
                      <span className="text-slate-500">·</span>
                      <span className="text-slate-400">
                        Tramos Swap/Repo:{' '}
                        <strong className="text-sky-300">
                          {activeTranches.length} activos ({formatUsdM(realSolvency.activeSwapsUsdM)})
                        </strong>
                        {monthlySwapInterest > 0 ? ` · -USD ${monthlySwapInterest}M/mes` : ''}
                      </span>
                    </div>
                    {onOpenSwapModal && (
                      <button
                        type="button"
                        onClick={onOpenSwapModal}
                        data-testid="balance-manage-swaps-btn"
                        className="px-2.5 py-1 rounded border border-[#2B374D] bg-[#131A27] hover:bg-[#1B2537] text-[10.5px] font-sans font-medium text-sky-300 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        Gestionar Tramos Swap / Repo
                      </button>
                    )}
                  </div>
                </div>
              );
            })()}

            {/* 12-Month Maturity Heatmap (% of Monetary Base) */}
            {(() => {
              const heatmap = buildMaturityHeatmap12M(latestSnapshot);
              const selectedCell =
                heatmap.cells.find((c) => c.monthOffset === selectedHeatmapMonth) ??
                heatmap.peakCell;

              return (
                <div
                  data-testid="maturity-heatmap-12m"
                  className="p-3 rounded-md bg-[#0E131D] border border-[#222B3B] space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <MacroTooltip tooltipKey="maturityHeatmap" preferredPlacement="bottom">
                        <span className="text-xs font-semibold text-slate-100">
                          Mapa de Calor de Vencimientos · 12 Meses (% Base Monetaria)
                        </span>
                      </MacroTooltip>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-[10px] font-mono tabular-nums text-slate-400">
                      <span className="inline-flex items-center gap-1">
                        <span className="w-2 h-2 rounded-xs bg-emerald-500/80" aria-hidden="true" />
                        &lt;15% Liviano ({heatmap.lightCount})
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <span className="w-2 h-2 rounded-xs bg-amber-500/80" aria-hidden="true" />
                        15–30% Moderado ({heatmap.moderateCount})
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <span className="w-2 h-2 rounded-xs bg-red-500" aria-hidden="true" />
                        &gt;30% Crítico ({heatmap.criticalCount})
                      </span>
                    </div>
                  </div>

                  {/* 12 Bloomberg-style monthly blocks (Mes +1 to Mes +12) */}
                  <div
                    role="list"
                    aria-label="Mapa de calor de vencimientos a 12 meses"
                    className="grid grid-cols-4 sm:grid-cols-6 xl:grid-cols-12 gap-1.5"
                  >
                    {heatmap.cells.map((cell) => {
                      const isSelected = cell.monthOffset === selectedCell.monthOffset;
                      const severityClass =
                        cell.severity === 'critical'
                          ? 'border-red-500/85 bg-red-950/60 text-red-100 maturity-cell-critical-pulse'
                          : cell.severity === 'moderate'
                            ? 'border-amber-500/55 bg-amber-950/45 text-amber-100 hover:bg-amber-950/65'
                            : 'border-emerald-500/45 bg-emerald-950/40 text-emerald-100 hover:bg-emerald-950/60';
                      const pctTextClass =
                        cell.severity === 'critical'
                          ? 'text-red-300'
                          : cell.severity === 'moderate'
                            ? 'text-amber-300'
                            : 'text-emerald-300';

                      return (
                        <button
                          key={cell.monthOffset}
                          type="button"
                          role="listitem"
                          onClick={() => setSelectedHeatmapMonth(cell.monthOffset)}
                          data-testid={`maturity-heatmap-cell-${cell.monthOffset}`}
                          data-severity={cell.severity}
                          title={`Mes +${cell.monthOffset} (${cell.dateLabel}): $${formatNumber(cell.amountTrn, 2)} B · ${formatNumber(cell.pctOfBase, 1)}% de Base Monetaria`}
                          className={`px-1.5 py-2 rounded border text-center font-mono tabular-nums transition-all cursor-pointer flex flex-col items-center justify-center gap-0.5 ${severityClass} ${
                            isSelected ? 'ring-1 ring-slate-100/80 ring-offset-1 ring-offset-[#0E131D]' : ''
                          }`}
                        >
                          <span className="text-[10px] font-semibold tracking-tight opacity-90">
                            {cell.label}
                          </span>
                          <span className={`text-xs font-bold leading-none ${pctTextClass}`}>
                            {Math.round(cell.pctOfBase)}%
                          </span>
                          <span className="text-[9px] text-slate-300/80 leading-none">
                            ${formatNumber(cell.amountTrn, 1)}B
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Selected block detail + critical maturity wall alert */}
                  <div className="pt-1.5 border-t border-[#1B2332] flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <div
                      data-testid="maturity-heatmap-detail"
                      className="font-mono tabular-nums text-slate-300 flex flex-wrap items-center gap-x-2 gap-y-0.5"
                    >
                      <span className="text-slate-100 font-semibold">
                        Mes +{selectedCell.monthOffset} ({selectedCell.dateLabel}):
                      </span>
                      <span>${formatNumber(selectedCell.amountTrn, 2)} B</span>
                      <span className="text-slate-600" aria-hidden="true">·</span>
                      <span
                        className={
                          selectedCell.severity === 'critical'
                            ? 'text-red-400 font-semibold'
                            : selectedCell.severity === 'moderate'
                              ? 'text-amber-300 font-semibold'
                              : 'text-emerald-400 font-semibold'
                        }
                      >
                        {formatNumber(selectedCell.pctOfBase, 1)}% Base Monetaria
                      </span>
                      <span className="text-slate-500 text-[10px]">
                        (BM ${formatNumber(heatmap.monetaryBaseTrn, 2)} B)
                      </span>
                    </div>

                    {heatmap.needsVoluntarySwap ? (
                      <span
                        data-testid="maturity-heatmap-critical-alert"
                        className="inline-flex items-center gap-1.5 text-[11px] font-medium text-red-300"
                      >
                        <AlertTriangle className="w-3.5 h-3.5 text-red-400 shrink-0" aria-hidden="true" />
                        <span>
                          Muro crítico en {heatmap.peakCell.label} ({formatNumber(heatmap.peakCell.pctOfBase, 1)}%) — Ejecutá Canje Voluntario
                        </span>
                      </span>
                    ) : (
                      <span className="text-[10.5px] text-emerald-400 font-medium">
                        Sin muros críticos (&gt;30% BM) en el horizonte de 12 meses
                      </span>
                    )}
                  </div>
                </div>
              );
            })()}

            {/* 6-Month Maturity Profile BarChart */}
            <div className="h-[175px] w-full" data-testid="maturity-wall-chart">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={maturitySummary.buckets}
                  margin={{ top: 10, right: 12, left: -12, bottom: 0 }}
                >
                  <CartesianGrid stroke="#1E2636" strokeDasharray="3 3" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fill: '#94A3B8', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                    axisLine={{ stroke: '#222B3B' }}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: '#94A3B8', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                    axisLine={false}
                    tickLine={false}
                    unit="%"
                    domain={[0, 65]}
                  />
                  <Tooltip
                    cursor={{ fill: '#172030', fillOpacity: 0.55 }}
                    content={({ active, payload }) => {
                      if (!active || !payload || payload.length === 0) return null;
                      const item = payload[0].payload as (typeof maturitySummary.buckets)[number];
                      return (
                        <div className="bg-[#0E131D] border border-[#2D384D] rounded px-3 py-2 shadow-lg text-xs font-mono tabular-nums">
                          <div className="text-slate-200 font-semibold mb-1">
                            {item.label}{' '}
                            {item.isWall && (
                              <span className="text-red-400">· Muro de Vencimientos</span>
                            )}
                          </div>
                          <div className="text-slate-300">
                            Participación: <strong className="text-slate-100">{formatNumber(item.sharePct, 1)}%</strong>
                          </div>
                          <div className="text-slate-300">
                            Vencimiento: <strong className="text-slate-100">${formatNumber(item.amountTrn, 2)} B</strong>
                          </div>
                        </div>
                      );
                    }}
                  />
                  <ReferenceLine
                    y={MATURITY_WALL_THRESHOLD_PCT}
                    stroke="#EF4444"
                    strokeDasharray="4 4"
                    label={{
                      value: 'Muro 40%',
                      fill: '#F87171',
                      fontSize: 10,
                      position: 'insideTopRight',
                    }}
                  />
                  <Bar dataKey="sharePct" radius={[3, 3, 0, 0]} isAnimationActive={false}>
                    {maturitySummary.buckets.map((entry) => (
                      <Cell
                        key={entry.label}
                        fill={entry.isWall ? '#EF4444' : entry.monthOffset <= 3 ? '#F59E0B' : '#38BDF8'}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Voluntary Debt Swap Action Bar */}
            {onExecuteVoluntarySwap && (
              <div
                data-testid="voluntary-swap-panel"
                className="p-3 rounded-md bg-[#0E131D] border border-[#243046] space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <RefreshCw className="w-3.5 h-3.5 text-amber-400 shrink-0" aria-hidden="true" />
                    <MacroTooltip tooltipKey="maturityWallSwap" preferredPlacement="top">
                      <span className="text-xs font-semibold text-slate-100">
                        Operación de Canje Voluntario (Estirar Plazos)
                      </span>
                    </MacroTooltip>
                  </div>
                  <span className="text-[10px] font-mono text-slate-400">
                    {maturitySummary.canSwap
                      ? 'Ventana trimestral disponible'
                      : `Disponible en Mes ${maturitySummary.nextSwapAvailableMonth}`}
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={disabled || !maturitySummary.canSwap}
                      data-testid="swap-index-cer"
                      aria-pressed={swapIndexation === 'cer'}
                      onClick={() => setSwapIndexation('cer')}
                      className={`px-2.5 py-1.5 rounded text-[11px] font-mono border transition-colors cursor-pointer disabled:opacity-50 ${
                        swapIndexation === 'cer'
                          ? 'bg-amber-500/20 border-amber-500/70 text-amber-300 font-semibold'
                          : 'bg-[#131A27] border-[#263247] text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      Bono CER (IPC)
                    </button>
                    <button
                      type="button"
                      disabled={disabled || !maturitySummary.canSwap}
                      data-testid="swap-index-dollar-linked"
                      aria-pressed={swapIndexation === 'dollar-linked'}
                      onClick={() => setSwapIndexation('dollar-linked')}
                      className={`px-2.5 py-1.5 rounded text-[11px] font-mono border transition-colors cursor-pointer disabled:opacity-50 ${
                        swapIndexation === 'dollar-linked'
                          ? 'bg-sky-500/20 border-sky-500/70 text-sky-300 font-semibold'
                          : 'bg-[#131A27] border-[#263247] text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      Dólar Linked (FX)
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={disabled || !maturitySummary.canSwap}
                    data-testid="voluntary-swap-btn"
                    onClick={() => onExecuteVoluntarySwap(swapIndexation)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-amber-500 hover:bg-amber-400 disabled:bg-[#1C2434] disabled:text-slate-500 text-slate-950 text-xs font-semibold transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
                  >
                    <RefreshCw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>
                      {maturitySummary.canSwap
                        ? 'Ejecutar Canje Voluntario'
                        : `Enfriamiento (Mes ${maturitySummary.nextSwapAvailableMonth})`}
                    </span>
                  </button>
                </div>

                {lastDebtSwapNotice && (
                  <p
                    data-testid="voluntary-swap-notice"
                    className="text-[11px] text-emerald-300 leading-snug pt-1.5 border-t border-[#1E2636]"
                  >
                    {lastDebtSwapNotice}
                  </p>
                )}
              </div>
            )}

            {/* Etapa 7: Desintermediación Financiera (Crowding-Out · Crédito al Sector Privado % PBI) */}
            {(() => {
              const crowd = normalizeCrowdingOut(latestSnapshot.crowdingOut);
              const toneClass =
                crowd.statusLabel === 'Desintermediación Severa'
                  ? 'border-red-500/45 text-red-300'
                  : crowd.statusLabel === 'En Tensión'
                    ? 'border-amber-500/45 text-amber-300'
                    : 'border-emerald-500/35 text-emerald-300';
              return (
                <div
                  data-testid="crowding-out-card"
                  className={`p-3 rounded-md bg-[#0E131D] border space-y-1.5 ${toneClass.split(' ')[0]}`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-100">
                      Crédito al Sector Privado (% PBI) · Crowding-Out
                    </span>
                    <span className={`text-[11px] font-mono font-semibold tabular-nums ${toneClass.split(' ')[1]}`}>
                      {formatNumber(crowd.privateCreditPctGdp, 1)}% PBI · {crowd.statusLabel}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px] font-mono text-slate-400">
                    <span>
                      Variación mensual: {crowd.monthlyCreditDeltaPct >= 0 ? '+' : ''}
                      {formatNumber(crowd.monthlyCreditDeltaPct, 2)} pp PBI
                    </span>
                    <span>
                      Racha absorción alta: {crowd.highAbsorptionStreak}m · Impacto Actividad:{' '}
                      <strong className={crowd.activityDragPts < 0 ? 'text-red-300' : 'text-emerald-300'}>
                        {crowd.activityDragPts >= 0 ? '+' : ''}
                        {formatNumber(crowd.activityDragPts, 2)} pts
                      </strong>
                    </span>
                  </div>
                  {crowd.lastNotice && (
                    <p className="text-[10.5px] text-slate-300 leading-snug">{crowd.lastNotice}</p>
                  )}
                </div>
              );
            })()}

            {/* Gold Operations Panel (Etapa 5: Colocación Internacional / Repo de Oro BCRA) */}
            {onExecuteGoldOperation && (() => {
              const gold = latestSnapshot.goldOperations;
              const totalGold = gold?.totalGoldUsdM ?? 4500;
              const abroadGold = gold?.goldAbroadUsdM ?? 0;
              const pledgedGold = gold?.goldPledgedRepoUsdM ?? 0;
              const domesticGold = Math.max(0, totalGold - abroadGold);
              const unpledgedTotalGold = Math.max(0, totalGold - pledgedGold);
              const goldYieldMonthly = gold?.monthlyYieldUsdM ?? 0;
              const repoCarryMonthly = Math.round((gold?.activeGoldRepoLoanUsdM ?? 0) * 0.0085);
              const goldNotice = lastGoldNotice ?? gold?.lastNotice ?? null;

              return (
                <div
                  data-testid="gold-operations-panel"
                  className="p-3 rounded-md bg-[#0E131D] border border-amber-500/40 space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <Landmark className="w-3.5 h-3.5 text-amber-400 shrink-0" aria-hidden="true" />
                      <span className="text-xs font-semibold text-slate-100">
                        Operaciones con Reservas de Oro del BCRA (BIS / Londres)
                      </span>
                    </div>
                    <span className="text-[10.5px] font-mono tabular-nums text-amber-300">
                      Stock Oro: USD {totalGold.toLocaleString('es-AR')}M
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[10.5px] font-mono tabular-nums">
                    <div className="px-2 py-1.5 rounded bg-[#131A27] border border-[#222B3B]">
                      <div className="text-[9.5px] font-sans text-slate-400">En Bóveda Local</div>
                      <div className="text-slate-100 font-semibold">
                        USD {domesticGold.toLocaleString('es-AR')}M
                      </div>
                    </div>
                    <div className="px-2 py-1.5 rounded bg-[#131A27] border border-[#222B3B]">
                      <div className="text-[9.5px] font-sans text-slate-400">En BIS / Londres</div>
                      <div className="text-amber-300 font-semibold">
                        USD {abroadGold.toLocaleString('es-AR')}M
                      </div>
                    </div>
                    <div className="px-2 py-1.5 rounded bg-[#131A27] border border-[#222B3B]">
                      <div className="text-[9.5px] font-sans text-slate-400">Prendado en Repo</div>
                      <div className="text-sky-300 font-semibold">
                        USD {pledgedGold.toLocaleString('es-AR')}M
                      </div>
                    </div>
                    <div className="px-2 py-1.5 rounded bg-[#131A27] border border-[#222B3B]">
                      <div className="text-[9.5px] font-sans text-slate-400">Flujo Mensual</div>
                      <div
                        className={`font-semibold ${
                          goldYieldMonthly - repoCarryMonthly >= 0 ? 'text-emerald-300' : 'text-amber-300'
                        }`}
                      >
                        {goldYieldMonthly - repoCarryMonthly >= 0 ? '+' : '-'}USD{' '}
                        {Math.abs(goldYieldMonthly - repoCarryMonthly).toFixed(1)}M
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[10.5px] text-slate-400 leading-snug max-w-md">
                      Colocar lingotes en el BIS rinde tasa internacional o habilita liquidez inmediata vía Repo, pero puede filtrar titulares en El Atril y elevar la tensión política.
                    </p>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        disabled={disabled || domesticGold < 1000}
                        data-testid="btn-gold-bis"
                        onClick={() => onExecuteGoldOperation('send-bis-yield')}
                        className="px-2.5 py-1.5 rounded bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/60 text-amber-200 disabled:opacity-45 text-[11px] font-semibold transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
                      >
                        Enviar USD 1.000M al BIS
                      </button>
                      <button
                        type="button"
                        disabled={disabled || unpledgedTotalGold < 1000}
                        data-testid="btn-gold-repo"
                        onClick={() => onExecuteGoldOperation('gold-repo-usd')}
                        className="px-2.5 py-1.5 rounded bg-sky-500 hover:bg-sky-400 text-slate-950 disabled:bg-slate-800 disabled:text-slate-500 text-[11px] font-semibold transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
                      >
                        Repo Oro (+USD 850M)
                      </button>
                      <button
                        type="button"
                        disabled={disabled || (abroadGold <= 0 && pledgedGold <= 0)}
                        data-testid="btn-gold-repatriate"
                        onClick={() => onExecuteGoldOperation('repatriate-gold')}
                        className="px-2.5 py-1.5 rounded bg-[#171F2E] hover:bg-[#222D42] border border-[#2D384D] text-slate-200 disabled:opacity-45 text-[11px] font-semibold transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
                      >
                        Repatriar Oro
                      </button>
                    </div>
                  </div>

                  {goldNotice && (
                    <p
                      data-testid="gold-operations-notice"
                      className="text-[11px] text-amber-200 leading-snug pt-1.5 border-t border-[#1E2636]"
                    >
                      {goldNotice}
                    </p>
                  )}
                </div>
              );
            })()}

            {/* Etapa 6: Análisis Cuantitativo Avanzado (Base Monetaria, Curva de Rendimientos y Stress Test) */}
            {policy && (
              <QuantitativeAnalysisPanel current={latestSnapshot} policy={policy} />
            )}
          </div>
          )
        ) : activeTab === 'milestones' ? (
          <div
            data-testid="milestones-timeline-panel"
            className="min-h-[290px] flex flex-col justify-between gap-4"
          >
            {/* Etapa 8: Registro de Actas del Directorio (Evaluación T+3m) */}
            <BoardMinutesCard
              entries={latestSnapshot.boardMinutes ?? []}
              currentMonth={latestSnapshot.month}
            />

            {milestones.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center p-5 bg-[#0E131D] border border-[#1E2636] rounded-md">
                <Clock className="w-5 h-5 text-slate-500 mb-1.5" aria-hidden="true" />
                <p className="text-xs font-medium text-slate-200">
                  Sin hitos históricos registrados todavía
                </p>
                <p className="text-[11px] text-slate-400 max-w-md mt-1">
                  Los eventos clave del mandato (desinflación &lt;2%, reservas positivas, levantamiento del cepo, cambios de Ministro o Waivers del FMI) se registrarán automáticamente aquí.
                </p>
              </div>
            ) : (
              <>
                {/* Horizontal interactive milestone track */}
                <div className="relative overflow-x-auto pb-2" data-testid="milestones-timeline-track">
                  <div className="flex items-stretch gap-3 min-w-max py-1">
                    {milestones.map((m, idx) => {
                      const style = getMilestoneCategoryStyle(m.category);
                      const isSelected = selectedMilestone?.id === m.id;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setSelectedMilestoneId(m.id)}
                          data-testid={`milestone-node-${idx}`}
                          aria-pressed={isSelected}
                          className={`w-[215px] text-left p-3 rounded-md border transition-colors cursor-pointer shrink-0 flex flex-col justify-between gap-2 ${
                            isSelected
                              ? style.activeBgClass
                              : `bg-[#0E131D] ${style.borderClass} hover:bg-[#151D2C]`
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                            <span className="text-slate-300 font-semibold">
                              Mes {m.month} · {m.dateLabel}
                            </span>
                            <span className={`font-semibold ${style.textClass}`}>
                              {style.label}
                            </span>
                          </div>
                          <div className="text-xs font-semibold text-slate-100 leading-snug line-clamp-2">
                            {m.title}
                          </div>
                          <div className="text-[10px] font-mono tabular-nums text-slate-400 flex items-center justify-between gap-2 pt-1 border-t border-[#1E2636]">
                            <span>IPC {formatNumber(m.snapshot.monthlyInflation, 1)}%</span>
                            <span>{formatUsdM(m.snapshot.netReservesUsdM)}</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Selected Milestone Snapshot Inspector */}
                {selectedMilestone && (() => {
                  const style = getMilestoneCategoryStyle(selectedMilestone.category);
                  const snap = selectedMilestone.snapshot;
                  return (
                    <div
                      data-testid="milestone-inspector"
                      className="p-4 bg-[#0E131D] border border-[#243046] rounded-md space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#1E2636]">
                        <div>
                          <div className="flex items-center gap-2 text-[11px] font-mono">
                            <span className="text-amber-400 font-semibold">
                              Radiografía · Mes {selectedMilestone.month} ({selectedMilestone.dateLabel})
                            </span>
                            <span className="text-slate-600" aria-hidden="true">·</span>
                            <span className={style.textClass}>{style.label}</span>
                          </div>
                          <h4 className="font-display text-sm font-semibold text-slate-50 mt-0.5">
                            {selectedMilestone.title}
                          </h4>
                        </div>
                        <span className="text-[11px] font-mono text-slate-400">
                          Oficial ${formatFx(snap.officialFx)} / Fin. ${formatFx(snap.financialFx)}
                        </span>
                      </div>

                      <p className="text-xs text-slate-300 leading-relaxed">
                        {selectedMilestone.detail}
                      </p>

                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2.5 pt-1 font-mono tabular-nums">
                        <div className="p-2 rounded bg-[#111621] border border-[#1E2636]">
                          <div className="text-[10px] text-slate-400 font-sans">IPC Mensual</div>
                          <div
                            className={`text-xs font-semibold mt-0.5 ${
                              snap.monthlyInflation < 2
                                ? 'text-emerald-400'
                                : snap.monthlyInflation >= 10
                                  ? 'text-red-400'
                                  : 'text-slate-100'
                            }`}
                          >
                            {formatNumber(snap.monthlyInflation, 1)}%
                          </div>
                        </div>
                        <div className="p-2 rounded bg-[#111621] border border-[#1E2636]">
                          <div className="text-[10px] text-slate-400 font-sans">Reservas Netas</div>
                          <div
                            className={`text-xs font-semibold mt-0.5 ${
                              snap.netReservesUsdM >= 0 ? 'text-emerald-400' : 'text-red-400'
                            }`}
                          >
                            {formatUsdM(snap.netReservesUsdM)}
                          </div>
                        </div>
                        <div className="p-2 rounded bg-[#111621] border border-[#1E2636]">
                          <div className="text-[10px] text-slate-400 font-sans">Brecha</div>
                          <div
                            className={`text-xs font-semibold mt-0.5 ${
                              snap.fxGap >= 60 ? 'text-red-400' : snap.fxGap >= 25 ? 'text-amber-300' : 'text-emerald-400'
                            }`}
                          >
                            {formatNumber(snap.fxGap, 1)}%
                          </div>
                        </div>
                        <div className="p-2 rounded bg-[#111621] border border-[#1E2636]">
                          <div className="text-[10px] text-slate-400 font-sans">Tasa TNA</div>
                          <div className="text-xs font-semibold text-amber-300 mt-0.5">
                            {snap.policyRateTna}%
                          </div>
                        </div>
                        <div className="p-2 rounded bg-[#111621] border border-[#1E2636]">
                          <div className="text-[10px] text-slate-400 font-sans">Actividad</div>
                          <div className="text-xs font-semibold text-sky-300 mt-0.5">
                            {formatNumber(snap.activityIndex, 1)} pts
                          </div>
                        </div>
                        <div className="p-2 rounded bg-[#111621] border border-[#1E2636]">
                          <div className="text-[10px] text-slate-400 font-sans">Credibilidad</div>
                          <div className="text-xs font-semibold text-slate-100 mt-0.5">
                            {snap.credibility}%
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </>
            )}
          </div>
        ) : (
        <div className="space-y-2">
          {activeTab === 'inflation-rate' && (
            <div
              data-testid="fan-chart-regime-strip"
              data-fan-regime={inflationFan.regime}
              className={`px-3 py-1.5 rounded border flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[11px] font-mono tabular-nums ${fanStyle.borderClass}`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-slate-400">Abanico 4M:</span>
                <strong className={fanStyle.textClass}>{inflationFan.regimeLabel}</strong>
              </div>
              <div className="flex flex-wrap items-center gap-x-3.5 gap-y-0.5 text-slate-300">
                <span>
                  Optimista +4M:{' '}
                  <strong className="text-emerald-400">
                    {formatNumber(fanHorizon4.outerLower, 1)}%
                  </strong>
                </span>
                <span>
                  Central +4M:{' '}
                  <strong className="text-amber-300">
                    {formatNumber(fanHorizon4.central, 1)}%
                  </strong>
                </span>
                <span>
                  Pesimista +4M:{' '}
                  <strong className="text-red-400">
                    {formatNumber(fanHorizon4.outerUpper, 1)}%
                  </strong>
                </span>
                <span className="text-slate-400 hidden sm:inline">
                  Amplitud {formatNumber(inflationFan.maxWidthPp, 1)} pp
                </span>
              </div>
            </div>
          )}
          <div className="h-[290px] w-full" data-testid="macro-chart-container">
            <ResponsiveContainer width="100%" height="100%">
              {activeTab === 'inflation-rate' ? (
                <ComposedChart data={inflationFanChartData} margin={{ top: 8, right: 12, left: -10, bottom: 0 }}>
                  <CartesianGrid stroke="#1E2636" strokeDasharray="3 3" vertical={false} />
                  <XAxis
                    dataKey="dateLabel"
                    tick={{ fill: '#94A3B8', fontSize: 10.5, fontFamily: 'JetBrains Mono' }}
                    axisLine={{ stroke: '#222B3B' }}
                    tickLine={false}
                  />
                  <YAxis
                    yAxisId="left"
                    tick={{ fill: '#94A3B8', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                    axisLine={false}
                    tickLine={false}
                    unit="%"
                  />
                  <YAxis
                    yAxisId="right"
                    orientation="right"
                    tick={{ fill: '#64748B', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                    axisLine={false}
                    tickLine={false}
                    unit="%"
                    domain={[0, (dataMax: number) => Math.max(200, Math.ceil((dataMax + 20) / 50) * 50)]}
                  />
                  <Tooltip content={<TerminalTooltip />} />
                  <ReferenceLine
                    yAxisId="left"
                    y={1.5}
                    stroke="#10B981"
                    strokeDasharray="4 4"
                    label={{ value: 'Meta 1.5%', fill: '#10B981', fontSize: 10, position: 'insideTopLeft' }}
                  />
                  {/* 4-Month Inflation Fan Chart: Outer & Inner Uncertainty Cones */}
                  <Area
                    yAxisId="left"
                    type="monotone"
                    dataKey="fanOuterBand"
                    name="Abanico 4M (Rango)"
                    stroke="none"
                    fill={fanStyle.outerFill}
                    fillOpacity={fanStyle.outerOpacity}
                    isAnimationActive={false}
                  />
                  <Area
                    yAxisId="left"
                    type="monotone"
                    dataKey="fanInnerBand"
                    name="Núcleo 4M"
                    stroke="none"
                    fill={fanStyle.innerFill}
                    fillOpacity={fanStyle.innerOpacity}
                    isAnimationActive={false}
                  />
                  <Line
                    yAxisId="left"
                    type="monotone"
                    dataKey="fanUpper"
                    name="Banda Pesimista"
                    stroke="#F87171"
                    strokeWidth={1.35}
                    strokeDasharray="3 3"
                    dot={false}
                    isAnimationActive={false}
                  />
                  <Line
                    yAxisId="left"
                    type="monotone"
                    dataKey="fanLower"
                    name="Banda Optimista"
                    stroke="#34D399"
                    strokeWidth={1.25}
                    strokeDasharray="3 3"
                    dot={false}
                    isAnimationActive={false}
                  />
                  <Line
                    yAxisId="left"
                    type="monotone"
                    dataKey="fanCentral"
                    name="Central Abanico"
                    stroke="#FBBF24"
                    strokeWidth={1.25}
                    strokeDasharray="2 3"
                    dot={{ r: 2.5, fill: '#0B0E14', stroke: '#FBBF24', strokeWidth: 1.5 }}
                    isAnimationActive={false}
                  />
                  <Area
                    yAxisId="left"
                    type="monotone"
                    dataKey="monthlyInflation"
                    name="IPC Real M/M"
                    stroke="#EF4444"
                    fill="#EF4444"
                    fillOpacity={0.12}
                    strokeWidth={2}
                    dot={{ r: 3, fill: '#EF4444', strokeWidth: 0 }}
                    activeDot={{ r: 5 }}
                  />
                  <Line
                    yAxisId="left"
                    type="monotone"
                    dataKey="ghostInflation"
                    name="IPC Proyectado"
                    stroke="#F87171"
                    strokeWidth={2}
                    strokeDasharray="4 4"
                    isAnimationActive={false}
                    dot={{ r: 4, fill: '#0B0E14', stroke: '#F87171', strokeWidth: 2 }}
                  />
                  <Line
                    yAxisId="left"
                    type="monotone"
                    dataKey="remInflation3m"
                    name="Encuesta REM (3M)"
                    stroke="#7DD3FC"
                    strokeWidth={2}
                    strokeDasharray="5 4"
                    dot={{ r: 2.5, fill: '#7DD3FC', strokeWidth: 0 }}
                  />
                  <Line
                    yAxisId="left"
                    type="monotone"
                    dataKey="ghostRem"
                    name="REM Proyectado"
                    stroke="#38BDF8"
                    strokeWidth={1.75}
                    strokeDasharray="3 3"
                    isAnimationActive={false}
                    dot={{ r: 3.5, fill: '#0B0E14', stroke: '#38BDF8', strokeWidth: 1.5 }}
                  />
                  <Line
                    yAxisId="left"
                    type="monotone"
                    dataKey={isMinister ? 'ministerCutOffTem' : 'policyRateTem'}
                    name={isMinister ? 'Tasa Corte LECAP (TEM)' : 'Tasa TEM'}
                    stroke="#F59E0B"
                    strokeWidth={2}
                    dot={{ r: 3, fill: '#F59E0B', strokeWidth: 0 }}
                  />
                  <Line
                    yAxisId="left"
                    type="monotone"
                    dataKey={isMinister ? 'ghostMinisterCutOffTem' : 'ghostTem'}
                    name={isMinister ? 'Corte LECAP Proy.' : 'TEM Proyectada'}
                    stroke="#FBBF24"
                    strokeWidth={2}
                    strokeDasharray="4 4"
                    isAnimationActive={false}
                    dot={{ r: 4, fill: '#0B0E14', stroke: '#FBBF24', strokeWidth: 2 }}
                  />
                  <Line
                    yAxisId="right"
                    type="monotone"
                    dataKey={isMinister ? 'ministerCutOffTna' : 'policyRateTna'}
                    name={isMinister ? 'Tasa Corte TNA' : 'Tasa TNA'}
                    stroke="#64748B"
                    strokeWidth={1.25}
                    strokeDasharray="2 3"
                    dot={false}
                  />
                  {activeGhostRun && (
                    <Line
                      yAxisId="left"
                      type="monotone"
                      dataKey="ghostRunInflation"
                      name={`Ghost IPC (${activeGhostRun.label})`}
                      stroke="#A78BFA"
                      strokeWidth={2}
                      strokeDasharray="3 3"
                      isAnimationActive={false}
                      dot={false}
                    />
                  )}
                </ComposedChart>
            ) : activeTab === 'reserves-gap' ? (
              <ComposedChart data={chartData} margin={{ top: 8, right: 12, left: 4, bottom: 0 }}>
                <CartesianGrid stroke="#1E2636" strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="dateLabel"
                  tick={{ fill: '#94A3B8', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                  axisLine={{ stroke: '#222B3B' }}
                  tickLine={false}
                />
                <YAxis
                  yAxisId="left"
                  tick={{ fill: '#10B981', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                  axisLine={false}
                  tickLine={false}
                  width={48}
                  tickFormatter={(v) => {
                    const num = Number(v);
                    if (num === 0) return '0';
                    return `${(num / 1000).toFixed(1)}k`;
                  }}
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  tick={{ fill: '#F59E0B', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                  axisLine={false}
                  tickLine={false}
                  unit="%"
                />
                <Tooltip content={<TerminalTooltip />} />
                <ReferenceLine yAxisId="left" y={0} stroke="#475569" strokeDasharray="3 3" />
                <Area
                  yAxisId="left"
                  type="monotone"
                  dataKey="netReservesUsdM"
                  name="Reservas Netas"
                  stroke="#10B981"
                  fill="#10B981"
                  fillOpacity={0.14}
                  strokeWidth={2}
                  dot={{ r: 3, fill: '#10B981', strokeWidth: 0 }}
                />
                <Line
                  yAxisId="left"
                  type="monotone"
                  dataKey="ghostReserves"
                  name="Reservas Proyectadas"
                  stroke="#34D399"
                  strokeWidth={2}
                  strokeDasharray="4 4"
                  isAnimationActive={false}
                  dot={{ r: 4, fill: '#0B0E14', stroke: '#34D399', strokeWidth: 2 }}
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="fxGap"
                  name="Brecha Cambiaria"
                  stroke="#F59E0B"
                  strokeWidth={2}
                  dot={{ r: 3, fill: '#F59E0B', strokeWidth: 0 }}
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="ghostFxGap"
                  name="Brecha Proyectada"
                  stroke="#FBBF24"
                  strokeWidth={2}
                  strokeDasharray="4 4"
                  isAnimationActive={false}
                  dot={{ r: 4, fill: '#0B0E14', stroke: '#FBBF24', strokeWidth: 2 }}
                />
                {activeGhostRun && (
                  <>
                    <Line
                      yAxisId="left"
                      type="monotone"
                      dataKey="ghostRunReserves"
                      name={`Ghost Reservas (${activeGhostRun.label})`}
                      stroke="#A78BFA"
                      strokeWidth={2}
                      strokeDasharray="3 3"
                      isAnimationActive={false}
                      dot={false}
                    />
                    <Line
                      yAxisId="right"
                      type="monotone"
                      dataKey="ghostRunFxGap"
                      name={`Ghost Brecha (${activeGhostRun.label})`}
                      stroke="#E879F9"
                      strokeWidth={1.5}
                      strokeDasharray="2 3"
                      isAnimationActive={false}
                      dot={false}
                    />
                  </>
                )}
              </ComposedChart>
            ) : (
              <ComposedChart data={chartData} margin={{ top: 8, right: 12, left: -8, bottom: 0 }}>
                <CartesianGrid stroke="#1E2636" strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="dateLabel"
                  tick={{ fill: '#94A3B8', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                  axisLine={{ stroke: '#222B3B' }}
                  tickLine={false}
                />
                <YAxis
                  yAxisId="left"
                  tick={{ fill: '#38BDF8', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                  axisLine={false}
                  tickLine={false}
                  domain={[70, 120]}
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  tick={{ fill: '#10B981', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                  axisLine={false}
                  tickLine={false}
                  domain={[0, 100]}
                  unit="%"
                />
                <Tooltip content={<TerminalTooltip />} />
                <ReferenceLine
                  yAxisId="left"
                  y={95}
                  stroke="#38BDF8"
                  strokeDasharray="4 4"
                  label={{ value: 'Meta 95 pts', fill: '#38BDF8', fontSize: 10, position: 'insideTopRight' }}
                />
                <Line
                  yAxisId="left"
                  type="monotone"
                  dataKey="activityIndex"
                  name="PBI Real / EMAE"
                  stroke="#38BDF8"
                  strokeWidth={2}
                  dot={{ r: 3, fill: '#38BDF8', strokeWidth: 0 }}
                />
                <Line
                  yAxisId="left"
                  type="monotone"
                  dataKey="ghostActivity"
                  name="EMAE Proyectado"
                  stroke="#7DD3FC"
                  strokeWidth={2}
                  strokeDasharray="4 4"
                  isAnimationActive={false}
                  dot={{ r: 4, fill: '#0B0E14', stroke: '#7DD3FC', strokeWidth: 2 }}
                />
                <Area
                  yAxisId="right"
                  type="monotone"
                  dataKey="credibility"
                  name="Credibilidad BCRA"
                  stroke="#10B981"
                  fill="#10B981"
                  fillOpacity={0.12}
                  strokeWidth={2}
                  dot={{ r: 3, fill: '#10B981', strokeWidth: 0 }}
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="ghostCredibility"
                  name="Credibilidad Proyectada"
                  stroke="#34D399"
                  strokeWidth={2}
                  strokeDasharray="4 4"
                  isAnimationActive={false}
                  dot={{ r: 4, fill: '#0B0E14', stroke: '#34D399', strokeWidth: 2 }}
                />
                {activeGhostRun && (
                  <Line
                    yAxisId="left"
                    type="monotone"
                    dataKey="ghostRunActivity"
                    name={`Ghost Actividad (${activeGhostRun.label})`}
                    stroke="#A78BFA"
                    strokeWidth={2}
                    strokeDasharray="3 3"
                    isAnimationActive={false}
                    dot={false}
                  />
                )}
              </ComposedChart>
            )}
          </ResponsiveContainer>
        </div>
        {activeTab === 'reserves-gap' && policy && (
          <RofexImpliedCurveCard
            snapshot={latestSnapshot}
            policy={policy}
            boardMode={boardMode}
            disabled={disabled}
            onUpdateMicrostructure={onUpdateMicrostructure}
          />
        )}
        </div>
        )}
      </div>

      {/* Monitor "Termómetro de la City" (Real-time street indicators) */}
      <section
        aria-label="Termómetro de la City"
        data-testid="city-thermometer-panel"
        className="border-t border-[#1E2636] bg-[#0D121C]"
      >
        <div className="px-4 py-2 border-b border-[#1A2230] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Activity className="w-3.5 h-3.5 text-amber-400 shrink-0" aria-hidden="true" />
            <MacroTooltip tooltipKey="cityThermometer" preferredPlacement="top">
              <h3 className="font-display text-xs font-semibold text-slate-100">
                Termómetro de la City · Indicadores de Calle
              </h3>
            </MacroTooltip>
          </div>
          {cityThermometer.streetAlert ? (
            <span
              data-testid="city-thermometer-alert"
              className="inline-flex items-center gap-1 text-[11px] font-mono text-red-300"
            >
              <AlertTriangle className="w-3 h-3 text-red-400 shrink-0" aria-hidden="true" />
              <span>{cityThermometer.streetAlert}</span>
            </span>
          ) : (
            <span className="text-[11px] font-mono text-emerald-400/90">
              Pulso callejero estable en vivo
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[#1A2230]">
          {/* 1. Renovación de Plazos Fijos (%) */}
          <div className="px-3.5 py-2.5 min-w-0">
            <div className="flex items-center justify-between gap-1.5 text-[11px] text-slate-400">
              <span className="inline-flex items-center gap-1.5 min-w-0 truncate">
                <Banknote className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                <span className="truncate">Plazos Fijos</span>
              </span>
              <span
                className={`text-[10px] font-mono whitespace-nowrap shrink-0 ${
                  cityThermometer.plazoFijoRolloverPct < 70
                    ? 'text-red-400 font-semibold'
                    : cityThermometer.plazoFijoRolloverPct < 80
                      ? 'text-amber-300'
                      : 'text-emerald-400'
                }`}
              >
                {cityThermometer.plazoFijoRolloverPct < 70
                  ? 'Fuga a USD'
                  : cityThermometer.plazoFijoRolloverPct < 80
                    ? 'Cautela'
                    : 'Anclaje'}
              </span>
            </div>
            <div className="mt-1 flex items-baseline justify-between gap-2">
              <span
                data-testid="thermometer-plazo-fijo"
                className={`font-mono tabular-nums text-base font-semibold ${
                  cityThermometer.plazoFijoRolloverPct < 70
                    ? 'text-red-400'
                    : cityThermometer.plazoFijoRolloverPct < 80
                      ? 'text-amber-300'
                      : 'text-emerald-400'
                }`}
              >
                {formatNumber(cityThermometer.plazoFijoRolloverPct, 1)}%
              </span>
              <span className="text-[10px] font-mono text-slate-500">Alerta &lt;70%</span>
            </div>
            <div className="mt-1.5 h-1 w-full bg-[#1C2434] rounded-xs overflow-hidden">
              <div
                className={`h-full transition-all duration-200 ${
                  cityThermometer.plazoFijoRolloverPct < 70
                    ? 'bg-red-500'
                    : cityThermometer.plazoFijoRolloverPct < 80
                      ? 'bg-amber-500'
                      : 'bg-emerald-500'
                }`}
                style={{ width: `${Math.min(100, Math.max(0, cityThermometer.plazoFijoRolloverPct))}%` }}
              />
            </div>
          </div>

          {/* 2. Flujo de Depósitos en Dólares (USD M / mes) */}
          <div className="px-3.5 py-2.5 min-w-0">
            <div className="flex items-center justify-between gap-1.5 text-[11px] text-slate-400">
              <span className="inline-flex items-center gap-1.5 min-w-0 truncate">
                <Landmark className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                <span className="truncate">Depósitos USD</span>
              </span>
              <span
                className={`text-[10px] font-mono whitespace-nowrap shrink-0 ${
                  cityThermometer.usdDepositFlowUsdM < -120
                    ? 'text-red-400 font-semibold'
                    : cityThermometer.usdDepositFlowUsdM < 0
                      ? 'text-amber-300'
                      : 'text-emerald-400'
                }`}
              >
                {cityThermometer.usdDepositFlowUsdM < -120
                  ? 'Retiros'
                  : cityThermometer.usdDepositFlowUsdM < 0
                    ? 'Salida'
                    : 'Ingreso neto'}
              </span>
            </div>
            <div className="mt-1 flex items-baseline justify-between gap-2">
              <span
                data-testid="thermometer-usd-deposits"
                className={`font-mono tabular-nums text-base font-semibold ${
                  cityThermometer.usdDepositFlowUsdM < -120
                    ? 'text-red-400'
                    : cityThermometer.usdDepositFlowUsdM < 0
                      ? 'text-amber-300'
                      : 'text-emerald-400'
                }`}
              >
                {formatSignedIntDelta(cityThermometer.usdDepositFlowUsdM, 'USD ', 'M')}
              </span>
              <span className="text-[10px] font-mono text-slate-500">/ mes</span>
            </div>
            <div className="mt-1.5 text-[10px] text-slate-400 truncate">
              {cityThermometer.usdDepositFlowUsdM < -120
                ? 'Confianza bancaria tensionada por encajes.'
                : cityThermometer.usdDepositFlowUsdM >= 0
                  ? 'Calma cambiaria respalda depósitos USD.'
                  : 'Cautela moderada en cuentas en divisas.'}
            </div>
          </div>

          {/* 3. Índice de Consumo Masivo (Base 100) */}
          <div className="px-3.5 py-2.5 min-w-0">
            <div className="flex items-center justify-between gap-1.5 text-[11px] text-slate-400">
              <span className="inline-flex items-center gap-1.5 min-w-0 truncate">
                <ShoppingCart className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                <span className="truncate">Consumo Masivo</span>
              </span>
              <span
                className={`text-[10px] font-mono whitespace-nowrap shrink-0 ${
                  cityThermometer.massConsumptionIndex < 90
                    ? 'text-red-400 font-semibold'
                    : cityThermometer.massConsumptionIndex < 96
                      ? 'text-amber-300'
                      : 'text-emerald-400'
                }`}
              >
                {cityThermometer.massConsumptionIndex < 90
                  ? 'Caída real'
                  : cityThermometer.massConsumptionIndex < 96
                    ? 'Consumo frío'
                    : 'Recuperación'}
              </span>
            </div>
            <div className="mt-1 flex items-baseline justify-between gap-2">
              <span
                data-testid="thermometer-consumption"
                className={`font-mono tabular-nums text-base font-semibold ${
                  cityThermometer.massConsumptionIndex < 90
                    ? 'text-red-400'
                    : cityThermometer.massConsumptionIndex < 96
                      ? 'text-amber-300'
                      : 'text-emerald-400'
                }`}
              >
                {formatNumber(cityThermometer.massConsumptionIndex, 1)}
              </span>
              <span className="text-[10px] font-mono text-slate-500">Base 100</span>
            </div>
            <div className="mt-1.5 text-[10px] text-slate-400 truncate">
              Poder adquisitivo y crédito al consumo.
            </div>
          </div>
        </div>
      </section>

      {/* Microeconomía de la Calle: Argendólares/Colchón, Costo Argentino y Conflictividad Sectorial */}
      <MicroStreetConflictCard
        current={latestSnapshot}
        boardMode={boardMode}
        onResolveSectoralConflict={onResolveSectoralConflict}
        disabled={disabled}
      />

      {/* Núcleo Temporal: Efectos en Curso, Niebla INDEC y Caja CUT */}
      <TemporalCashFogPanel
        current={latestSnapshot}
        boardMode={boardMode}
        playerRole={playerRole}
        onInterveneIndec={onInterveneIndec}
        disabled={disabled}
      />

      {/* Dinámica Institucional: Mesa Económica y Toma y Daca */}
      <InstitutionalDynamicsPanel
        current={latestSnapshot}
        boardMode={boardMode}
        playerRole={playerRole}
        onOpenNegotiationTable={onOpenNegotiationTable}
        disabled={disabled}
      />

      {/* Radar Estructural Argentino: Mecánicas Sistémicas */}
      <StructuralMechanicsPanel
        current={latestSnapshot}
        activeRofexContracts={activeRofexContracts}
        boardMode={boardMode}
        onResolvePutsExecution={onResolvePutsExecution}
        disabled={disabled}
      />

      {/* Compact Historical Ledger Table including REM & ITCRM */}
      <div className="border-t border-[#1E2636] flex-1 flex flex-col">
        <div className="px-4 py-2.5 flex items-center justify-between border-b border-[#1A2230]">
          <h3 className="font-display text-xs font-semibold text-slate-200">
            Registro Mensual del Balance, Precios y Competitividad
          </h3>
          <span className="text-[11px] font-mono text-slate-500">Últimos {recentRows.length} períodos</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#1A2230] text-[11px] text-slate-400 font-medium">
                <th className="py-2 pl-4 pr-2 font-medium">Período</th>
                <th className="py-2 px-2 text-right font-medium">IPC / REM</th>
                <th className="py-2 px-2 text-right font-medium">TNA</th>
                <th className="py-2 px-2 text-right font-medium">Ofic. / Fin.</th>
                <th className="py-2 px-2 text-right font-medium">Brecha</th>
                <th className="py-2 px-2 text-right font-medium">ITCRM</th>
                <th className="py-2 px-2 text-right font-medium">Reservas</th>
                <th className="py-2 pl-2 pr-4 text-right font-medium">Cred.</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#18202E] font-mono tabular-nums text-xs">
              {recentRows.map((row) => (
                <tr key={row.month} className="hover:bg-[#161D2B] transition-colors">
                  <td className="py-2 pl-4 pr-2 text-slate-200 whitespace-nowrap">
                    {row.dateLabel}
                    {row.month <= 0 && (
                      <span className="ml-1.5 text-[10px] text-slate-500 font-sans">Previo</span>
                    )}
                    {row.month > 0 && (
                      <span className="ml-1.5 text-[10px] text-slate-500 font-sans">
                        {getExchangeRegimeLabel(row.exchangeRegime)}
                      </span>
                    )}
                  </td>
                  <td className="py-2 px-2 text-right whitespace-nowrap">
                    <span
                      className={
                        row.monthlyInflation >= 10
                          ? 'text-red-400'
                          : row.monthlyInflation < 1.5
                            ? 'text-emerald-400'
                            : 'text-slate-200'
                      }
                    >
                      {formatNumber(row.monthlyInflation, 1)}%
                    </span>
                    <span className="text-slate-600 mx-1">/</span>
                    <span className="text-sky-300">{formatNumber(row.remInflation3m, 1)}%</span>
                  </td>
                  <td className="py-2 px-2 text-right text-slate-300 whitespace-nowrap">
                    {row.policyRateTna}%
                  </td>
                  <td className="py-2 px-2 text-right text-slate-300 whitespace-nowrap">
                    ${formatFx(row.officialFx)} / ${formatFx(row.financialFx)}
                  </td>
                  <td
                    className={`py-2 px-2 text-right whitespace-nowrap ${
                      row.fxGap >= 60 ? 'text-red-400' : row.fxGap >= 25 ? 'text-amber-400' : 'text-emerald-400'
                    }`}
                  >
                    {formatNumber(row.fxGap, 1)}%
                  </td>
                  <td
                    className={`py-2 px-2 text-right whitespace-nowrap ${
                      row.itcrm < 80 ? 'text-red-400' : row.itcrm > 120 ? 'text-emerald-400' : 'text-slate-200'
                    }`}
                  >
                    {formatNumber(row.itcrm, 1)}
                  </td>
                  <td
                    className={`py-2 px-2 text-right whitespace-nowrap ${
                      row.netReservesUsdM < 0 ? 'text-red-400' : 'text-emerald-400'
                    }`}
                  >
                    {formatUsdM(row.netReservesUsdM)}
                  </td>
                  <td className="py-2 pl-2 pr-4 text-right text-slate-200 whitespace-nowrap">
                    {row.credibility}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
