import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Award,
  BarChart3,
  Building2,
  CalendarDays,
  FileText,
  FlaskConical,
  Ghost,
  Globe2,
  Landmark,
  RefreshCw,
  RotateCcw,
  Shield,
  SlidersHorizontal,
  Sparkles,
  TrendingUp,
  Vote,
  X,
} from 'lucide-react';
import {
  BASE_USD_ENCAJES_USD_M,
  calculateEncajeRunMetrics,
  computeBcraRealSolvency,
  createInitialCreditRating,
  getArgentineSeasonalCycle,
  getElectoralCycleState,
  getItcrmRegimeStatus,
  PRESIDENT_ARCHETYPES,
} from '../engine/macroEngine';
import { AI_BCRA_PROFILES, normalizeMinisterModeState } from '../engine/aiCounterpart';
import { TOTAL_MANDATE_MONTHS } from '../simulation/scenarios';
import type { BoardComplexityMode, GameMode, MacroSnapshot, RofexContract } from '../simulation/types';
import {
  formatFx,
  formatNumber,
  formatSignedDelta,
  formatSignedIntDelta,
  formatUsdM,
} from '../utils/formatters';
import { KpiSparkline } from './KpiSparkline';
import { MacroTooltip, type TooltipBreakdownData } from './MacroTooltip';
import {
  evaluateVisualAtmosphere,
  type QuarterlyStaffReportData,
} from '../utils/visualEnhancements';

interface TopKpiBarProps {
  scenarioName: string;
  competitiveSeed?: string | null;
  gameMode: GameMode;
  current: MacroSnapshot;
  previous: MacroSnapshot | null;
  history: MacroSnapshot[];
  activeRofexContracts?: RofexContract[];
  latestStaffReport?: QuarterlyStaffReportData | null;
  onRestartMandate: () => void;
  onResetToMenu: () => void;
  onOpenSandboxReport?: () => void;
  onOpenBulletin?: () => void;
  onOpenRatingReport?: () => void;
  onOpenStaffReport?: () => void;
  boardMode?: BoardComplexityMode;
  onBoardModeChange?: (mode: BoardComplexityMode) => void;
  isGhostBarOpen?: boolean;
  onToggleGhostBar?: () => void;
  onOpenNationalAccounts?: () => void;
}

interface DeltaBadgeProps {
  delta: number;
  decimals?: number;
  suffix?: string;
  prefix?: string;
  isInteger?: boolean;
  lowerIsBetter?: boolean;
}

function DeltaIndicator({
  delta,
  decimals = 1,
  suffix = '',
  prefix = '',
  isInteger = false,
  lowerIsBetter = false,
}: DeltaBadgeProps) {
  const rounded = isInteger ? Math.round(delta) : Number(delta.toFixed(decimals));
  if (rounded === 0) {
    return (
      <span className="font-mono tabular-nums text-[11px] text-slate-500 whitespace-nowrap">
        = 0{suffix}
      </span>
    );
  }

  const isGood = lowerIsBetter ? rounded < 0 : rounded > 0;
  const arrow = rounded > 0 ? '▲' : '▼';
  const colorClass = isGood ? 'text-emerald-400' : 'text-red-400';
  const formatted = isInteger
    ? formatSignedIntDelta(rounded, prefix, suffix)
    : formatSignedDelta(rounded, decimals, suffix);

  return (
    <span className={`font-mono tabular-nums text-[11px] font-medium whitespace-nowrap ${colorClass}`}>
      {arrow} {formatted}
    </span>
  );
}

function computePublicDebtGdpPct(snap: MacroSnapshot): {
  debtGdpPct: number;
  maturity24MTrn: number;
} {
  const adv = snap.ministerModeState?.advanced;
  const maturity24MTrn = (adv?.sovereignMaturity24M ?? []).reduce(
    (acc, b) => acc + b.fixedTrn + b.cerTrn + b.fxDualTrn,
    0
  );
  const localCurveTrn = maturity24MTrn > 0 ? maturity24MTrn : 22.0;
  const cammesaDebtTrn = adv?.cammesaFloatingDebtTrn ?? 0;
  const officialFx = Math.max(100, snap.officialFx);
  const externalAndLongUsdM = Math.max(
    180000,
    375000 +
      (snap.activeSwapsUsdM ?? 0) +
      (snap.boprealLiabilityUsdM ?? 0) +
      (snap.multilateralCredits?.totalDisbursedUsdM ?? 0) +
      (adv?.nyLawBondsIssuedUsdM ?? 0) -
      (snap.ministerModeState?.totalSovereignBuybacksUsdM ?? 0) -
      Math.max(0, snap.treasuryFxBufferUsdM ?? 0) * 0.4
  );
  const totalDebtTrn = localCurveTrn + cammesaDebtTrn + (externalAndLongUsdM * officialFx) / 1_000_000;
  const annualNominalGdpTrn = Math.max(
    120,
    650 * (snap.activityIndex / 95) * (1 + Math.max(-0.15, (officialFx - 1000) / 3500))
  );
  const debtGdpPct =
    typeof snap.deudaPbiRatio === 'number' && Number.isFinite(snap.deudaPbiRatio)
      ? Number(snap.deudaPbiRatio.toFixed(1))
      : Number(Math.max(25, Math.min(185, (totalDebtTrn / annualNominalGdpTrn) * 100)).toFixed(1));
  return {
    debtGdpPct,
    maturity24MTrn: Number(localCurveTrn.toFixed(1)),
  };
}

function buildInflationBreakdown(current: MacroSnapshot): TooltipBreakdownData | undefined {
  const bd = current.lastTurnBreakdown;
  if (!bd || bd.inflationFactors.length === 0) return undefined;
  return {
    heading: '¿Por qué cambió? (último turno)',
    totalFormatted: formatSignedDelta(bd.inflationDeltaPp, 1, ' pp'),
    totalTone:
      bd.inflationDeltaPp < 0 ? 'positive' : bd.inflationDeltaPp > 0 ? 'negative' : 'neutral',
    items: bd.inflationFactors.map((f) => ({
      label: f.label,
      formattedValue: formatSignedDelta(f.value, 2, ' pp'),
      tone: f.value < 0 ? 'positive' : f.value > 0 ? 'negative' : 'neutral',
    })),
  };
}

function buildReservesBreakdown(current: MacroSnapshot): TooltipBreakdownData {
  const encajes = current.usdDepositEncajesUsdM ?? BASE_USD_ENCAJES_USD_M;
  const swaps = current.activeSwapsUsdM ?? 1500;
  const gross =
    current.grossReservesUsdM ?? Math.max(0, Math.round(current.netReservesUsdM + encajes + swaps));
  const bd = current.lastTurnBreakdown;

  const balanceItems: TooltipBreakdownData['items'] = [
    {
      label: 'Reservas Brutas totales',
      formattedValue: formatUsdM(gross),
      tone: 'neutral',
    },
    {
      label: 'Encajes depósitos privados USD',
      formattedValue: `-${formatUsdM(encajes)}`,
      tone: 'neutral',
    },
    {
      label: 'Swaps / pasivos corto plazo',
      formattedValue: `-${formatUsdM(swaps)}`,
      tone: 'neutral',
    },
  ];

  if (bd && bd.reservesFactors.length > 0) {
    for (const f of bd.reservesFactors.slice(0, 3)) {
      balanceItems.push({
        label: `Flujo mes · ${f.label}`,
        formattedValue: formatSignedIntDelta(f.value, 'USD ', 'M'),
        tone: f.value > 0 ? 'positive' : f.value < 0 ? 'negative' : 'neutral',
      });
    }
  }

  return {
    heading: 'Balance: Brutas vs. Netas Líquidas',
    totalFormatted: formatUsdM(current.netReservesUsdM),
    totalTone:
      current.netReservesUsdM > 0 ? 'positive' : current.netReservesUsdM < 0 ? 'negative' : 'neutral',
    items: balanceItems,
  };
}

function buildFxGapBreakdown(current: MacroSnapshot): TooltipBreakdownData | undefined {
  const bd = current.lastTurnBreakdown;
  if (!bd || !bd.fxGapFactors || bd.fxGapFactors.length === 0) return undefined;
  const delta = bd.fxGapDeltaPp ?? 0;
  return {
    heading: '¿Por qué cambió la Brecha? (último turno)',
    totalFormatted: formatSignedDelta(delta, 1, ' pp'),
    totalTone: delta < 0 ? 'positive' : delta > 0 ? 'negative' : 'neutral',
    items: bd.fxGapFactors.map((f) => ({
      label: f.label,
      formattedValue: formatSignedDelta(f.value, 1, ' pp'),
      tone: f.value < 0 ? 'positive' : f.value > 0 ? 'negative' : 'neutral',
    })),
  };
}

function buildActivityBreakdown(current: MacroSnapshot): TooltipBreakdownData | undefined {
  const bd = current.lastTurnBreakdown;
  if (!bd || !bd.activityFactors || bd.activityFactors.length === 0) return undefined;
  const delta = bd.activityDeltaPts ?? 0;
  return {
    heading: '¿Por qué cambió la Actividad? (último turno)',
    totalFormatted: formatSignedDelta(delta, 1, ' pts'),
    totalTone: delta > 0 ? 'positive' : delta < 0 ? 'negative' : 'neutral',
    items: bd.activityFactors.map((f) => ({
      label: f.label,
      formattedValue: formatSignedDelta(f.value, 2, ' pts'),
      tone: f.value > 0 ? 'positive' : f.value < 0 ? 'negative' : 'neutral',
    })),
  };
}

type CauseKpiKey = 'inflation' | 'fxGap' | 'reserves' | 'activity';

interface KpiCausePopoverProps {
  kpiKey: CauseKpiKey;
  title: string;
  dateLabel: string;
  align?: 'left' | 'right';
  netDeltaLabel: string;
  netTone: 'positive' | 'negative' | 'neutral';
  factors: Array<{ label: string; formattedValue: string; tone: 'positive' | 'negative' | 'neutral' }>;
  emptyMessage: string;
  onClose: () => void;
}

function KpiCausePopover({
  kpiKey,
  title,
  dateLabel,
  align = 'left',
  netDeltaLabel,
  netTone,
  factors,
  emptyMessage,
  onClose,
}: KpiCausePopoverProps) {
  return (
    <div
      role="dialog"
      aria-label={`Desglose causal de ${title}`}
      data-testid={`kpi-cause-popover-${kpiKey}`}
      className={`absolute top-full mt-1.5 z-40 w-80 max-w-[calc(100vw-2rem)] rounded-md bg-[#0E1420] border border-amber-500/45 shadow-2xl p-3 text-left ${
        align === 'right' ? 'right-0' : 'left-0'
      }`}
    >
      <div className="flex items-start justify-between gap-2 pb-2 border-b border-[#1E2636]">
        <div className="min-w-0">
          <div className="text-[10px] font-mono uppercase tracking-wider text-amber-400">
            ¿Por qué pasó esto? · {dateLabel}
          </div>
          <div className="text-xs font-semibold text-slate-100 mt-0.5 truncate">{title}</div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={`Cerrar desglose de ${title}`}
          className="p-0.5 rounded text-slate-400 hover:text-slate-100 hover:bg-[#1B2436] cursor-pointer"
        >
          <X className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>

      {factors.length === 0 ? (
        <p className="mt-2 text-[11px] text-slate-400 leading-snug">{emptyMessage}</p>
      ) : (
        <>
          <div className="mt-2 flex items-center justify-between text-[11px] font-mono tabular-nums bg-[#0A0F18] px-2 py-1.5 rounded border border-[#1B2333]">
            <span className="text-slate-400 font-sans">Variación neta último turno</span>
            <span
              className={`font-semibold ${
                netTone === 'positive'
                  ? 'text-emerald-400'
                  : netTone === 'negative'
                    ? 'text-red-400'
                    : 'text-slate-200'
              }`}
            >
              {netDeltaLabel}
            </span>
          </div>

          <ul className="mt-2 space-y-1.5 max-h-56 overflow-y-auto pr-0.5">
            {factors.map((f, idx) => (
              <li
                key={`${kpiKey}-f-${idx}`}
                className="flex items-center justify-between gap-2 text-[11px] leading-snug"
              >
                <span className="text-slate-300 truncate" title={f.label}>
                  {f.label}
                </span>
                <span
                  className={`font-mono tabular-nums font-semibold whitespace-nowrap shrink-0 ${
                    f.tone === 'positive'
                      ? 'text-emerald-400'
                      : f.tone === 'negative'
                        ? 'text-red-400'
                        : 'text-slate-300'
                  }`}
                >
                  {f.formattedValue}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

export function TopKpiBar({
  scenarioName,
  competitiveSeed,
  gameMode,
  current,
  previous,
  history,
  activeRofexContracts = [],
  latestStaffReport,
  onRestartMandate,
  onResetToMenu,
  onOpenSandboxReport,
  onOpenBulletin,
  onOpenRatingReport,
  onOpenStaffReport,
  boardMode = 'full',
  onBoardModeChange,
  isGhostBarOpen = false,
  onToggleGhostBar,
  onOpenNationalAccounts,
}: TopKpiBarProps) {
  const prev = previous ?? current;
  const realSolvency = computeBcraRealSolvency(current, activeRofexContracts);
  const realSolvencyBreakdown: TooltipBreakdownData = {
    heading: 'Solvencia Patrimonial Real (USD)',
    totalFormatted: `${formatNumber(realSolvency.solvencyRatioPct, 1)}% (${realSolvency.gradeLabel})`,
    totalTone: realSolvency.tone === 'critical' ? 'negative' : realSolvency.tone === 'warning' ? 'neutral' : 'positive',
    items: [
      {
        label: 'Patrimonio Neto Real',
        formattedValue: formatUsdM(realSolvency.realNetWorthUsdM),
        tone: realSolvency.realNetWorthUsdM >= 0 ? 'positive' : 'negative',
      },
      {
        label: 'Letras Intransf. (25% recup.)',
        formattedValue: `+${formatUsdM(realSolvency.letrasRecoverableUsdM)}`,
        tone: 'neutral',
      },
      {
        label: 'Base + Pasivos Rem. (USD eq.)',
        formattedValue: `-${formatUsdM(realSolvency.monetaryLiabilitiesUsdM)}`,
        tone: 'neutral',
      },
      {
        label: 'BOPREAL + Swaps + ROFEX',
        formattedValue: `-${formatUsdM(
          realSolvency.boprealLiabilityUsdM +
            realSolvency.activeSwapsUsdM +
            realSolvency.futuresExposureUsdM
        )}`,
        tone: 'neutral',
      },
    ],
  };
  const isSandbox = gameMode === 'sandbox';
  const trailing6 = history.slice(-6);
  const inflationSeries = trailing6.map((s) => s.monthlyInflation);
  const fxGapSeries = trailing6.map((s) => s.fxGap);
  const itcrmSeries = trailing6.map((s) => s.itcrm);
  const reservesSeries = trailing6.map((s) => s.netReservesUsdM);
  const activitySeries = trailing6.map((s) => s.pbiRealIndice ?? s.activityIndex);
  const credibilitySeries = trailing6.map((s) => s.credibility);
  const displayMonth = isSandbox ? current.month : Math.min(current.month, TOTAL_MANDATE_MONTHS);
  const mandateLength = current.mandateLengthMonths;
  const startM = current.mandateStartMonth ?? 1;
  const currentTurnNumber = mandateLength
    ? Math.min(mandateLength, Math.max(1, current.month - startM + 1))
    : displayMonth;
  const effectiveEndMonth = mandateLength ? startM + mandateLength - 1 : TOTAL_MANDATE_MONTHS;
  const itcrmStatus = getItcrmRegimeStatus(current.itcrm);
  const globalCtx = current.globalContext;
  const nextGlobalReviewMonth = isSandbox
    ? Math.ceil((current.month + 0.01) / 3) * 3
    : Math.min(effectiveEndMonth, Math.ceil((current.month + 0.01) / 3) * 3);
  const inflationBreakdown = buildInflationBreakdown(current);
  const reservesBreakdown = buildReservesBreakdown(current);
  const fxGapBreakdown = buildFxGapBreakdown(current);
  const activityBreakdown = buildActivityBreakdown(current);
  const [openCauseKpi, setOpenCauseKpi] = useState<CauseKpiKey | null>(null);
  const kpiStripRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!openCauseKpi) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenCauseKpi(null);
    };
    const onPointerDown = (e: MouseEvent) => {
      if (kpiStripRef.current && !kpiStripRef.current.contains(e.target as Node)) {
        setOpenCauseKpi(null);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onPointerDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onPointerDown);
    };
  }, [openCauseKpi]);

  const toggleCauseKpi = (key: CauseKpiKey) => {
    setOpenCauseKpi((prevKey) => (prevKey === key ? null : key));
  };

  const reservesFlowItems = (current.lastTurnBreakdown?.reservesFactors ?? []).map((f) => ({
    label: f.label,
    formattedValue: formatSignedIntDelta(f.value, 'USD ', 'M'),
    tone: (f.value > 0 ? 'positive' : f.value < 0 ? 'negative' : 'neutral') as
      | 'positive'
      | 'negative'
      | 'neutral',
  }));
  const encajeMetrics = calculateEncajeRunMetrics(current.netReservesUsdM);
  const electoralCycle = getElectoralCycleState(current.month);
  const seasonalCycle = getArgentineSeasonalCycle(current.month);
  const marketMemory = current.marketMemory ?? null;
  const dominantTrait =
    current.presidentTraits?.traits.find(
      (t) => t.id === current.presidentTraits?.dominantTraitId && t.level > 0
    ) ?? null;
  const creditRating = current.creditRating ?? createInitialCreditRating(current);
  const creditRatingTone =
    creditRating.grade === 'D' || creditRating.grade === 'CCC' || creditRating.outlook === 'Negativa'
      ? 'text-red-300 border-red-500/45 bg-red-950/35 hover:bg-red-950/55'
      : creditRating.grade === 'B+' || creditRating.grade === 'BB-' || creditRating.grade === 'BB+'
        ? 'text-emerald-300 border-emerald-500/45 bg-emerald-950/30 hover:bg-emerald-950/50'
        : 'text-amber-300 border-amber-500/45 bg-amber-950/30 hover:bg-amber-950/50';
  const grossReservesUsdM =
    current.grossReservesUsdM ??
    Math.max(
      0,
      Math.round(
        current.netReservesUsdM +
          (current.usdDepositEncajesUsdM ?? BASE_USD_ENCAJES_USD_M) +
          (current.activeSwapsUsdM ?? 1500)
      )
    );

  const commoditiesTone =
    globalCtx.commoditiesIndex > 115
      ? { label: 'Viento a favor', cls: 'text-emerald-400' }
      : globalCtx.commoditiesIndex < 85
        ? { label: 'Oferta débil', cls: 'text-red-400' }
        : { label: 'Neutral', cls: 'text-slate-300' };

  const archetypeSpec = current.presidentArchetype
    ? PRESIDENT_ARCHETYPES[current.presidentArchetype]
    : null;
  const archetypeBadgeClass =
    archetypeSpec?.badgeTone === 'cyan'
      ? 'bg-sky-950/60 border-sky-500/45 text-sky-200'
      : archetypeSpec?.badgeTone === 'amber'
        ? 'bg-amber-950/55 border-amber-500/45 text-amber-200'
        : 'bg-emerald-950/55 border-emerald-500/45 text-emerald-200';
  const managementStyle = current.managementStyle ?? null;
  const managementStyleClass =
    managementStyle?.tone === 'emerald'
      ? 'bg-emerald-950/65 border-emerald-400/55 text-emerald-200'
      : managementStyle?.tone === 'sky'
        ? 'bg-sky-950/65 border-sky-400/55 text-sky-200'
        : 'bg-amber-950/65 border-amber-400/55 text-amber-200';
  const isEconomyMinister = current.playerRole === 'economy-minister';
  const ministerModeState = isEconomyMinister
    ? normalizeMinisterModeState(current.ministerModeState)
    : null;
  const aiBcraSpec = ministerModeState ? AI_BCRA_PROFILES[ministerModeState.aiBcraProfile] : null;
  const activeBlackSwan = globalCtx.activeBlackSwan ?? null;
  const atmosphere = evaluateVisualAtmosphere(current, previous);
  const isRedAlert = atmosphere.mode === 'red-alert';
  const isStability = atmosphere.mode === 'stability';

  return (
    <header
      data-testid="top-kpi-header"
      data-atmosphere={atmosphere.mode}
      className={`border-b no-print transition-colors duration-300 ${
        isRedAlert
          ? 'bg-[#120D13] border-red-600/70'
          : isStability
            ? 'bg-[#0C1414] border-emerald-500/45'
            : 'bg-[#0E131D] border-[#222B3B]'
      }`}
    >
      {/* Top 3-zone bar */}
      <div
        className={`px-4 lg:px-5 py-2 border-b flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 transition-colors duration-300 ${
          isRedAlert
            ? 'border-red-500/40 bg-red-950/20'
            : isStability
              ? 'border-emerald-500/30 bg-emerald-950/20'
              : 'border-[#1A2230]'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          <Landmark
            className={`w-4 h-4 shrink-0 ${
              isRedAlert
                ? 'text-red-400'
                : isStability
                  ? 'text-emerald-400'
                  : 'text-amber-400'
            }`}
            aria-hidden="true"
          />
          <span className="font-display text-sm font-semibold tracking-tight text-slate-100 whitespace-nowrap">
            BCRA Simulator
          </span>
          <span className="hidden 2xl:inline text-slate-600" aria-hidden="true">/</span>
          <span className="hidden 2xl:inline text-xs text-slate-400 truncate max-w-[180px]">
            {scenarioName}
          </span>
          {competitiveSeed && (
            <span
              data-testid="top-bar-seed-badge"
              className="inline-flex items-center px-1.5 py-0.5 rounded border border-amber-500/45 bg-amber-950/35 text-[10.5px] font-mono font-semibold text-amber-300 whitespace-nowrap shrink-0"
            >
              Seed: {competitiveSeed}
            </span>
          )}
          {isEconomyMinister ? (
            <>
              <span
                data-testid="player-role-badge"
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[10.5px] font-mono font-semibold whitespace-nowrap shrink-0 bg-emerald-950/65 border-emerald-500/50 text-emerald-200"
              >
                <Building2 className="w-3 h-3 shrink-0" aria-hidden="true" />
                <span>Ministro de Economía</span>
              </span>
              {aiBcraSpec && (
                <span
                  data-testid="top-bar-ai-bcra-badge"
                  title={aiBcraSpec.doctrineSummary}
                  className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[10.5px] font-mono font-semibold whitespace-nowrap shrink-0 bg-sky-950/55 border-sky-500/45 text-sky-200"
                >
                  <Landmark className="w-3 h-3 shrink-0" aria-hidden="true" />
                  <span>IA: {aiBcraSpec.shortLabel}</span>
                </span>
              )}
            </>
          ) : (
            archetypeSpec && (
              <MacroTooltip tooltipKey="presidentArchetype" preferredPlacement="bottom" showIcon={false}>
                <span
                  data-testid="president-archetype-badge"
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[10.5px] font-mono font-semibold whitespace-nowrap shrink-0 ${archetypeBadgeClass}`}
                >
                  <Shield className="w-3 h-3 shrink-0" aria-hidden="true" />
                  <span>{archetypeSpec.shortLabel}</span>
                </span>
              </MacroTooltip>
            )
          )}
          {managementStyle && (
            <MacroTooltip tooltipKey="managementStyle" preferredPlacement="bottom" showIcon={false}>
              <span
                data-testid="management-style-badge"
                data-style-id={managementStyle.id}
                title={`${managementStyle.label} · ${managementStyle.criteriaSummary} ${managementStyle.effectSummary}`}
                className={`hidden xl:inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[10.5px] font-mono font-semibold whitespace-nowrap shrink-0 ${managementStyleClass}`}
              >
                <Award className="w-3 h-3 shrink-0" aria-hidden="true" />
                <span>{managementStyle.shortLabel}</span>
              </span>
            </MacroTooltip>
          )}
          {dominantTrait && (
            <MacroTooltip tooltipKey="presidentTraits" preferredPlacement="bottom" showIcon={false}>
              <span
                data-testid="president-trait-badge"
                title={`${dominantTrait.name} Nv.${dominantTrait.level === 2 ? 'II' : 'I'} · ${dominantTrait.bonusSummary}`}
                className="hidden 2xl:inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[10.5px] font-mono font-semibold whitespace-nowrap shrink-0 bg-amber-950/50 border-amber-400/50 text-amber-200"
              >
                <Sparkles className="w-3 h-3 shrink-0" aria-hidden="true" />
                <span>
                  {dominantTrait.name} Nv.{dominantTrait.level === 2 ? 'II' : 'I'}
                </span>
              </span>
            </MacroTooltip>
          )}
        </div>

        <div className="flex items-center gap-2 text-xs font-mono tabular-nums text-slate-200 whitespace-nowrap shrink-0">
          {isSandbox ? (
            <span
              data-testid="sandbox-header-indicator"
              className="inline-flex items-center gap-1.5 text-sky-300 font-semibold"
            >
              <FlaskConical className="w-3.5 h-3.5 text-sky-400 shrink-0" aria-hidden="true" />
              <span className="hidden 2xl:inline">Sandbox · Mes {displayMonth} (Sin límite)</span>
              <span className="2xl:hidden">Sandbox · Mes {displayMonth}</span>
            </span>
          ) : (
            <span
              data-testid="mandate-month-counter"
              className={`font-semibold ${
                isRedAlert
                  ? 'text-red-400'
                  : isStability
                    ? 'text-emerald-400'
                    : 'text-amber-400'
              }`}
            >
              {mandateLength
                ? `Turno ${currentTurnNumber}/${mandateLength} (M${current.month})`
                : `Mes ${displayMonth} de ${TOTAL_MANDATE_MONTHS}`}
            </span>
          )}
          <span className="text-slate-600" aria-hidden="true">·</span>
          <span>{current.dateLabel}</span>
          {isStability && (
            <>
              <span className="hidden xl:inline text-emerald-700" aria-hidden="true">·</span>
              <span
                data-testid="stability-mode-indicator"
                className="hidden xl:inline text-[11px] font-semibold text-emerald-400"
              >
                Estabilidad
              </span>
            </>
          )}
          {isRedAlert && (
            <>
              <span className="hidden xl:inline text-red-700" aria-hidden="true">·</span>
              <span
                data-testid="red-alert-mode-indicator"
                className="hidden xl:inline text-[11px] font-semibold text-red-400"
              >
                Alerta Roja
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {onBoardModeChange && (
            <div
              role="group"
              aria-label="Complejidad del tablero de política monetaria"
              data-testid="board-mode-toggle"
              className="inline-flex items-center p-0.5 rounded bg-[#0A0E16] border border-[#283347] shrink-0"
            >
              <button
                type="button"
                data-testid="btn-mode-executive"
                aria-pressed={boardMode === 'executive'}
                title="Modo Ejecutivo: muestra solo las palancas principales y delega los controles quirúrgicos al Directorio Técnico"
                onClick={() => onBoardModeChange('executive')}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-xs text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  boardMode === 'executive'
                    ? 'bg-amber-500 text-slate-950 font-semibold'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                <SlidersHorizontal className="w-3 h-3 shrink-0" aria-hidden="true" />
                <span>Ejecutivo</span>
              </button>
              <button
                type="button"
                data-testid="btn-mode-full"
                aria-pressed={boardMode === 'full'}
                title="Modo Técnico Full: despliega todas las herramientas quirúrgicas, regulatorias, cambiarias y de balance"
                onClick={() => onBoardModeChange('full')}
                className={`px-2 py-1 rounded-xs text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  boardMode === 'full'
                    ? 'bg-sky-500 text-slate-950 font-semibold'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                Técnico Full
              </button>
            </div>
          )}
          {onToggleGhostBar && (
            <button
              type="button"
              onClick={onToggleGhostBar}
              data-testid="toggle-ghost-bar-btn"
              aria-expanded={isGhostBarOpen}
              title="Mostrar u ocultar comparador Ghost Run y exportación CSV"
              className={`inline-flex items-center gap-1.5 px-2 py-1.5 rounded text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isGhostBarOpen
                  ? 'bg-violet-500/20 border-violet-400/60 text-violet-200'
                  : 'bg-[#171E2C] hover:bg-[#1F293B] border-[#283347] text-slate-300 hover:text-slate-100'
              }`}
            >
              <Ghost className="w-3.5 h-3.5 text-violet-400 shrink-0" aria-hidden="true" />
              <span>Ghost / CSV</span>
            </button>
          )}
          {onOpenBulletin && (
            <button
              type="button"
              onClick={onOpenBulletin}
              data-testid="open-technical-bulletin-btn"
              title="Exportar Boletín Técnico Oficial"
              className="inline-flex items-center gap-1.5 px-2 py-1.5 rounded text-xs font-medium text-amber-200 hover:text-amber-50 bg-amber-950/40 hover:bg-amber-900/55 border border-amber-500/45 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
              <span className="hidden 2xl:inline">Exportar Boletín</span>
              <span className="2xl:hidden">Boletín</span>
            </button>
          )}
          {isSandbox && onOpenSandboxReport && (
            <button
              type="button"
              onClick={onOpenSandboxReport}
              data-testid="sandbox-open-report-btn"
              title="Comparar gestión contra Piloto Automático"
              className="inline-flex items-center gap-1.5 px-2 py-1.5 rounded text-xs font-medium text-sky-200 hover:text-sky-50 bg-sky-950/50 hover:bg-sky-900/60 border border-sky-600/50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <BarChart3 className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden 2xl:inline">Comparar Piloto</span>
              <span className="2xl:hidden">Comparar</span>
            </button>
          )}
          <MacroTooltip tooltipKey="restartMandate" preferredPlacement="bottom" showIcon={false}>
            <button
              type="button"
              onClick={onRestartMandate}
              className="inline-flex items-center gap-1.5 px-2 py-1.5 rounded text-xs font-medium text-slate-300 hover:text-slate-50 bg-[#171E2C] hover:bg-[#1F293B] border border-[#283347] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden 2xl:inline">Reiniciar mandato</span>
              <span className="hidden md:inline 2xl:hidden">Reiniciar</span>
            </button>
          </MacroTooltip>
          <button
            type="button"
            onClick={onResetToMenu}
            className="inline-flex items-center gap-1.5 px-2 py-1.5 rounded text-xs font-medium text-slate-300 hover:text-slate-50 bg-[#171E2C] hover:bg-[#1F293B] border border-[#283347] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden 2xl:inline">Cambiar escenario</span>
            <span className="2xl:hidden">Escenarios</span>
          </button>
        </div>
      </div>

      {/* Global Context Sub-Bar (US Fed Rate & Commodities Index, updated every 3 months) */}
      <div
        aria-label="Panel de Contexto Global"
        data-testid="global-context-bar"
        className="px-4 lg:px-5 py-1.5 bg-[#0A0E16] border-b border-[#1A2230] flex flex-wrap items-center justify-between gap-x-5 gap-y-1 text-[11px]"
      >
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
          <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-sky-400 shrink-0">
            <Globe2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Contexto Global</span>
          </span>

          <div className="flex items-center gap-2 font-mono tabular-nums">
            <MacroTooltip tooltipKey="globalFedRate" preferredPlacement="bottom">
              <span className="text-slate-400 font-sans text-[11px]">Tasa Fed (EE.UU.):</span>
            </MacroTooltip>
            <span
              data-testid="global-fed-value"
              className={`font-semibold ${
                globalCtx.fedRatePct >= 5.0
                  ? 'text-red-400'
                  : globalCtx.fedRatePct <= 3.0
                    ? 'text-emerald-400'
                    : 'text-amber-300'
              }`}
            >
              {formatNumber(globalCtx.fedRatePct, 2)}%
            </span>
            {globalCtx.fedRateDelta !== 0 && (
              <DeltaIndicator delta={globalCtx.fedRateDelta} decimals={2} suffix=" pp" lowerIsBetter />
            )}
          </div>

          <div className="flex items-center gap-2 font-mono tabular-nums">
            <MacroTooltip tooltipKey="globalCommodities" preferredPlacement="bottom">
              <span className="text-slate-400 font-sans text-[11px]">Commodities (Agro/Energía):</span>
            </MacroTooltip>
            <span
              data-testid="global-commodities-value"
              className={`font-semibold ${commoditiesTone.cls}`}
            >
              {globalCtx.commoditiesIndex} pts
            </span>
            <span className={`font-sans text-[10px] ${commoditiesTone.cls}`}>
              ({commoditiesTone.label})
            </span>
            {globalCtx.commoditiesDelta !== 0 && (
              <DeltaIndicator delta={globalCtx.commoditiesDelta} isInteger />
            )}
          </div>
          <div className="flex items-center gap-2 font-mono tabular-nums">
            <MacroTooltip tooltipKey="seasonalCycle" preferredPlacement="bottom">
              <span className="inline-flex items-center gap-1 text-slate-400 font-sans text-[11px]">
                <CalendarDays className="w-3 h-3 text-amber-400 shrink-0" aria-hidden="true" />
                <span>Estacionalidad:</span>
              </span>
            </MacroTooltip>
            <span
              data-testid="seasonal-cycle-status"
              title={seasonalCycle.summary}
              className={`font-semibold ${
                seasonalCycle.tone === 'positive'
                  ? 'text-emerald-400'
                  : seasonalCycle.tone === 'negative'
                    ? 'text-amber-300'
                    : 'text-slate-300'
              }`}
            >
              {seasonalCycle.label}
            </span>
          </div>
          {marketMemory && (
            <div className="flex items-center gap-2 font-mono tabular-nums">
              <MacroTooltip tooltipKey="marketMemory" preferredPlacement="bottom">
                <span className="text-slate-400 font-sans text-[11px]">Memoria Mercado:</span>
              </MacroTooltip>
              <span
                data-testid="market-memory-badge"
                title={marketMemory.summary}
                className={`font-semibold ${
                  marketMemory.anchoringDiscountFactor > 0
                    ? 'text-emerald-400'
                    : marketMemory.distrustScore >= 1
                      ? 'text-red-400'
                      : marketMemory.consistencyStreak > 0
                        ? 'text-sky-300'
                        : 'text-slate-300'
                }`}
              >
                {marketMemory.anchoringDiscountFactor > 0
                  ? `Ancladas (-${Math.round(marketMemory.anchoringDiscountFactor * 100)}% inercia)`
                  : marketMemory.distrustScore >= 1
                    ? `Prima Desconfianza (+${formatNumber(marketMemory.distrustPremiumTna, 1)}% TNA)`
                    : `Consistencia ${marketMemory.consistencyStreak}/4`}
              </span>
            </div>
          )}
          <div className="flex items-center gap-2 font-mono tabular-nums">
            <MacroTooltip tooltipKey="electoralClimate" preferredPlacement="bottom">
              <span className="inline-flex items-center gap-1 text-slate-400 font-sans text-[11px]">
                <Vote className="w-3 h-3 text-amber-400 shrink-0" aria-hidden="true" />
                <span>Calendario Electoral:</span>
              </span>
            </MacroTooltip>
            <span
              data-testid="electoral-calendar-status"
              className={`font-semibold ${
                electoralCycle.isPreElectoral ? 'text-amber-300' : 'text-slate-300'
              }`}
            >
              {electoralCycle.label}
            </span>
          </div>
          <div className="flex items-center gap-2 font-mono tabular-nums">
            <MacroTooltip tooltipKey="creditRating" preferredPlacement="bottom">
              <span className="inline-flex items-center gap-1 text-slate-400 font-sans text-[11px]">
                <Building2 className="w-3 h-3 text-amber-400 shrink-0" aria-hidden="true" />
                <span>Calificación:</span>
              </span>
            </MacroTooltip>
            <button
              type="button"
              onClick={onOpenRatingReport}
              data-testid="credit-rating-badge"
              className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded border text-[11px] font-mono tabular-nums font-semibold transition-colors cursor-pointer whitespace-nowrap ${creditRatingTone}`}
            >
              <span>{creditRating.grade}</span>
              <span className="font-sans text-[10px] font-normal opacity-90">
                ({creditRating.outlook})
              </span>
              <span className="text-[10px] opacity-80 hidden sm:inline">
                · Repo {formatNumber(creditRating.repoAnnualRatePct, 1)}%
              </span>
            </button>
          </div>
          {latestStaffReport && onOpenStaffReport && (
            <div className="flex items-center gap-1.5 font-mono tabular-nums">
              <MacroTooltip tooltipKey="quarterlyStaffReport" preferredPlacement="bottom" showIcon={false}>
                <button
                  type="button"
                  onClick={onOpenStaffReport}
                  data-testid="open-staff-report-badge"
                  className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded border text-[11px] font-mono font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    latestStaffReport.stamp === 'APROBADO'
                      ? 'text-emerald-300 border-emerald-500/45 bg-emerald-950/35 hover:bg-emerald-950/55'
                      : latestStaffReport.stamp === 'EN OBSERVACIÓN'
                        ? 'text-amber-300 border-amber-500/45 bg-amber-950/35 hover:bg-amber-950/55'
                        : 'text-red-300 border-red-500/50 bg-red-950/40 hover:bg-red-950/60'
                  }`}
                >
                  <FileText className="w-3 h-3 shrink-0" aria-hidden="true" />
                  <span>Staff Q{latestStaffReport.quarterNumber}</span>
                  <span className="opacity-70" aria-hidden="true">·</span>
                  <span>{latestStaffReport.stamp}</span>
                </button>
              </MacroTooltip>
            </div>
          )}
          {activeBlackSwan && (
            <MacroTooltip tooltipKey="blackSwanEvent" preferredPlacement="bottom" showIcon={false}>
              <div
                data-testid="black-swan-indicator"
                role="status"
                className={`inline-flex items-center gap-2 px-2.5 py-0.5 rounded border text-[11px] font-mono tabular-nums whitespace-nowrap shrink-0 ${
                  activeBlackSwan.tone === 'positive'
                    ? 'bg-emerald-950/70 border-emerald-500/60 text-emerald-200'
                    : 'bg-red-950/75 border-red-500/65 text-red-200'
                }`}
              >
                {activeBlackSwan.tone === 'positive' ? (
                  <TrendingUp className="w-3.5 h-3.5 text-emerald-400 shrink-0" aria-hidden="true" />
                ) : (
                  <AlertTriangle className="w-3.5 h-3.5 text-red-400 shrink-0" aria-hidden="true" />
                )}
                <span className="font-semibold">
                  {activeBlackSwan.shortLabel}
                </span>
                <span className="opacity-60" aria-hidden="true">·</span>
                <span
                  data-testid="black-swan-countdown"
                  className={`font-semibold ${
                    activeBlackSwan.tone === 'positive' ? 'text-emerald-300' : 'text-amber-300'
                  }`}
                >
                  {activeBlackSwan.remainingTurns === 1
                    ? `Último turno (1/${activeBlackSwan.totalTurns})`
                    : `Restan ${activeBlackSwan.remainingTurns}/${activeBlackSwan.totalTurns} turnos`}
                </span>
                <span className="hidden xl:inline opacity-60" aria-hidden="true">·</span>
                <span className="hidden xl:inline font-sans text-[10.5px] opacity-90">
                  {activeBlackSwan.effectSummary}
                </span>
              </div>
            </MacroTooltip>
          )}
        </div>

        <div className="hidden 2xl:flex items-center gap-2 text-[11px] text-slate-400 min-w-0">
          <span className="truncate">{globalCtx.summary}</span>
          <span className="text-slate-600" aria-hidden="true">·</span>
          <span className="font-mono text-[10px] text-slate-500 whitespace-nowrap shrink-0">
            Revisión trimestral: Mes {nextGlobalReviewMonth}
          </span>
        </div>
      </div>

      {/* High-density 8-column Bloomberg KPI Strip */}
      <div
        ref={kpiStripRef}
        aria-label="Indicadores macroeconómicos clave"
        className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-8 divide-y sm:divide-y-0 sm:divide-x divide-[#1E2636]"
      >
        {/* 1. Inflación Mensual & REM / Interanual */}
        <div className="relative px-3.5 py-2">
          <div className="flex items-center justify-between gap-1 text-[11px] text-slate-400">
            <MacroTooltip
              tooltipKey="inflation"
              breakdown={inflationBreakdown}
              preferredPlacement="bottom"
            >
              <span className="truncate">Inflación M/M</span>
            </MacroTooltip>
            <button
              type="button"
              data-testid="kpi-cause-trigger-inflation"
              aria-expanded={openCauseKpi === 'inflation'}
              aria-label="¿Por qué cambió Inflación Mensual?"
              title="Clic para ver ¿Por qué pasó esto? (desglose causal)"
              onClick={() => toggleCauseKpi('inflation')}
              className={`rounded px-1 -mx-1 py-0.5 transition-colors cursor-pointer shrink-0 border-b border-dotted ${
                openCauseKpi === 'inflation'
                  ? 'bg-amber-950/60 border-amber-400'
                  : 'border-slate-600/70 hover:border-amber-400 hover:bg-[#161E2E]'
              }`}
            >
              <DeltaIndicator
                delta={current.monthlyInflation - prev.monthlyInflation}
                decimals={1}
                suffix=" pp"
                lowerIsBetter
              />
            </button>
          </div>
          <div className="mt-1 flex items-baseline justify-between gap-1">
            <button
              type="button"
              onClick={() => toggleCauseKpi('inflation')}
              className={`font-mono tabular-nums text-base font-semibold hover:underline decoration-amber-400/60 underline-offset-2 cursor-pointer text-left ${
                current.monthlyInflation >= 20
                  ? 'text-red-400'
                  : current.monthlyInflation >= 6
                    ? 'text-amber-400'
                    : current.monthlyInflation < 1.5
                      ? 'text-emerald-400'
                      : 'text-slate-50'
              }`}
            >
              {formatNumber(current.monthlyInflation, 1)}%
            </button>
            <span className="font-mono tabular-nums text-[10px] text-slate-400 whitespace-nowrap">
              {formatNumber(current.annualInflation, 1)}% i.a.
            </span>
          </div>
          <div className="mt-1 flex items-end justify-between gap-2">
            <div className="text-[10px] font-mono tabular-nums text-slate-400">
              REM 3M: <span className="text-sky-400">{formatNumber(current.remInflation3m, 1)}%</span>
            </div>
            <KpiSparkline
              values={inflationSeries}
              lowerIsBetter
              ariaLabel="Tendencia de inflación mensual últimos 6 meses"
              testId="kpi-sparkline-inflation"
            />
          </div>
          {openCauseKpi === 'inflation' && (
            <KpiCausePopover
              kpiKey="inflation"
              title="Inflación Mensual (IPC)"
              dateLabel={current.dateLabel}
              align="left"
              netDeltaLabel={
                inflationBreakdown?.totalFormatted ??
                formatSignedDelta(current.monthlyInflation - prev.monthlyInflation, 1, ' pp')
              }
              netTone={inflationBreakdown?.totalTone ?? 'neutral'}
              factors={inflationBreakdown?.items ?? []}
              emptyMessage="Mes inicial del mandato. Ejecutá un turno para auditar cuánto sumó o restó cada factor (inercia, tarifas, crawling, tasa real y rezagos)."
              onClose={() => setOpenCauseKpi(null)}
            />
          )}
        </div>

        {/* 2. Dólar Oficial & Financiero */}
        <div className="relative px-3.5 py-2">
          <div className="flex items-center justify-between gap-1 text-[11px] text-slate-400">
            <MacroTooltip
              tooltipKey="fxGap"
              breakdown={fxGapBreakdown}
              preferredPlacement="bottom"
            >
              <span className="truncate">Oficial / Fin.</span>
            </MacroTooltip>
            <button
              type="button"
              data-testid="kpi-cause-trigger-fxGap"
              aria-expanded={openCauseKpi === 'fxGap'}
              aria-label="¿Por qué cambió Brecha Cambiaria?"
              title="Clic para ver ¿Por qué pasó esto? (desglose causal de la brecha)"
              onClick={() => toggleCauseKpi('fxGap')}
              className={`rounded px-1 -mx-1 py-0.5 transition-colors cursor-pointer shrink-0 border-b border-dotted ${
                openCauseKpi === 'fxGap'
                  ? 'bg-amber-950/60 border-amber-400'
                  : 'border-slate-600/70 hover:border-amber-400 hover:bg-[#161E2E]'
              }`}
            >
              <DeltaIndicator
                delta={current.fxGap - prev.fxGap}
                decimals={1}
                suffix=" pp"
                lowerIsBetter
              />
            </button>
          </div>
          <div className="mt-1 flex items-baseline gap-1">
            <button
              type="button"
              onClick={() => toggleCauseKpi('fxGap')}
              data-testid="kpi-fx-pair"
              className="font-mono tabular-nums text-sm font-semibold text-slate-100 hover:underline decoration-amber-400/60 underline-offset-2 whitespace-nowrap cursor-pointer text-left"
            >
              ${formatFx(current.officialFx)}
              <span className="text-slate-500 mx-0.5">/</span>
              <span className="text-sky-400">${formatFx(current.financialFx)}</span>
            </button>
          </div>
          <div className="mt-1 flex items-end justify-between gap-2">
            <div className="text-[10px] font-mono tabular-nums text-slate-400">
              Brecha:{' '}
              <span
                className={
                  current.fxGap >= 60
                    ? 'text-red-400 font-medium'
                    : current.fxGap >= 25
                      ? 'text-amber-400 font-medium'
                      : 'text-emerald-400 font-medium'
                }
              >
                {formatNumber(current.fxGap, 1)}%
              </span>
            </div>
            <KpiSparkline
              values={fxGapSeries}
              lowerIsBetter
              ariaLabel="Tendencia de brecha cambiaria últimos 6 meses"
              testId="kpi-sparkline-fxGap"
            />
          </div>
          {openCauseKpi === 'fxGap' && (
            <KpiCausePopover
              kpiKey="fxGap"
              title="Brecha Cambiaria (CCL vs Oficial)"
              dateLabel={current.dateLabel}
              align="left"
              netDeltaLabel={
                fxGapBreakdown?.totalFormatted ??
                formatSignedDelta(current.fxGap - prev.fxGap, 1, ' pp')
              }
              netTone={fxGapBreakdown?.totalTone ?? 'neutral'}
              factors={fxGapBreakdown?.items ?? []}
              emptyMessage="Mes inicial del mandato. Ejecutá un turno para ver qué factores ampliaron o comprimieron la brecha cambiaria."
              onClose={() => setOpenCauseKpi(null)}
            />
          )}
        </div>

        {/* 3. ITCRM (Base 100) */}
        <div className="px-3.5 py-2">
          <div className="flex items-center justify-between gap-1 text-[11px] text-slate-400">
            <MacroTooltip tooltipKey="itcrm" preferredPlacement="bottom">
              <span className="truncate">ITCRM (Base 100)</span>
            </MacroTooltip>
            <DeltaIndicator delta={current.itcrm - prev.itcrm} decimals={1} />
          </div>
          <div className="mt-1 flex items-baseline justify-between gap-1">
            <span
              className={`font-mono tabular-nums text-base font-semibold ${
                current.itcrm < 80
                  ? 'text-red-400'
                  : current.itcrm > 120
                    ? 'text-emerald-400'
                    : 'text-slate-100'
              }`}
            >
              {formatNumber(current.itcrm, 1)}
            </span>
            <span
              className={`text-[10px] font-medium whitespace-nowrap ${
                current.itcrm < 80
                  ? 'text-red-400'
                  : current.itcrm > 120
                    ? 'text-emerald-400'
                    : 'text-slate-400'
              }`}
            >
              {itcrmStatus.shortLabel}
            </span>
          </div>
          <div className="mt-1 flex items-end justify-between gap-2">
            <div className="text-[10px] font-mono tabular-nums text-slate-500 whitespace-nowrap">
              &lt;80 · &gt;120
            </div>
            <KpiSparkline
              values={itcrmSeries}
              ariaLabel="Tendencia del ITCRM últimos 6 meses"
              testId="kpi-sparkline-itcrm"
            />
          </div>
        </div>

        {/* 4. Reservas Internacionales: Brutas vs. Netas Líquidas */}
        <div
          className={`relative px-3.5 py-2 ${
            encajeMetrics.isUsingEncajes ? 'bg-red-950/25' : ''
          }`}
        >
          <div className="flex items-center justify-between gap-1 text-[11px] text-slate-400">
            <MacroTooltip
              tooltipKey="netReserves"
              breakdown={reservesBreakdown}
              preferredPlacement="bottom"
            >
              <span className="truncate">Reservas Netas</span>
            </MacroTooltip>
            <button
              type="button"
              data-testid="kpi-cause-trigger-reserves"
              aria-expanded={openCauseKpi === 'reserves'}
              aria-label="¿Por qué cambiaron las Reservas Netas?"
              title="Clic para ver ¿Por qué pasó esto? (desglose de flujos de reservas)"
              onClick={() => toggleCauseKpi('reserves')}
              className={`rounded px-1 -mx-1 py-0.5 transition-colors cursor-pointer shrink-0 border-b border-dotted ${
                openCauseKpi === 'reserves'
                  ? 'bg-amber-950/60 border-amber-400'
                  : 'border-slate-600/70 hover:border-amber-400 hover:bg-[#161E2E]'
              }`}
            >
              <DeltaIndicator
                delta={current.netReservesUsdM - prev.netReservesUsdM}
                isInteger
                suffix="M"
              />
            </button>
          </div>
          <div className="mt-1 flex items-baseline justify-between gap-1">
            <button
              type="button"
              onClick={() => toggleCauseKpi('reserves')}
              data-testid="kpi-net-reserves"
              className={`font-mono tabular-nums text-base font-semibold whitespace-nowrap hover:underline decoration-amber-400/60 underline-offset-2 cursor-pointer text-left ${
                encajeMetrics.isUsingEncajes
                  ? 'text-red-400'
                  : current.netReservesUsdM < 0
                    ? 'text-amber-400'
                    : 'text-emerald-400'
              }`}
            >
              {formatUsdM(current.netReservesUsdM)}
            </button>
          </div>
          <div className="mt-1 flex items-end justify-between gap-2">
            <div
              data-testid="kpi-gross-reserves"
              className="text-[10px] font-mono tabular-nums text-slate-400 whitespace-nowrap"
            >
              Brutas: <span className="text-slate-200">{formatUsdM(grossReservesUsdM)}</span>
            </div>
            <KpiSparkline
              values={reservesSeries}
              ariaLabel="Tendencia de reservas netas últimos 6 meses"
              testId="kpi-sparkline-reserves"
            />
          </div>
          {openCauseKpi === 'reserves' && (
            <KpiCausePopover
              kpiKey="reserves"
              title="Reservas Internacionales Netas"
              dateLabel={current.dateLabel}
              align="left"
              netDeltaLabel={formatSignedIntDelta(
                current.lastTurnBreakdown?.reservesDeltaUsdM ??
                  current.netReservesUsdM - prev.netReservesUsdM,
                'USD ',
                'M'
              )}
              netTone={
                (current.lastTurnBreakdown?.reservesDeltaUsdM ?? 0) > 0
                  ? 'positive'
                  : (current.lastTurnBreakdown?.reservesDeltaUsdM ?? 0) < 0
                    ? 'negative'
                    : 'neutral'
              }
              factors={reservesFlowItems}
              emptyMessage="Mes inicial del mandato. Ejecutá un turno para ver cuánto ingresó o salió por MULC, estacionalidad, cepo, swaps y deuda."
              onClose={() => setOpenCauseKpi(null)}
            />
          )}
        </div>

        {/* 5. Base + Pasivos (BCRA) OR Riesgo País EMBI+ (Minister) */}
        {isEconomyMinister ? (() => {
          const currentRisk = Math.round(current.capitalMarkets?.countryRiskBps ?? 1200);
          const prevRisk = Math.round(prev.capitalMarkets?.countryRiskBps ?? 1200);
          const al30Parity = current.capitalMarkets?.al30dParityUsd ?? 54;
          return (
            <div className="px-3.5 py-2" data-testid="kpi-country-risk">
              <div className="flex items-center justify-between gap-1 text-[11px] text-slate-400">
                <MacroTooltip tooltipKey="capitalMarkets" preferredPlacement="bottom">
                  <span className="truncate">Riesgo País (EMBI+)</span>
                </MacroTooltip>
                <DeltaIndicator
                  delta={currentRisk - prevRisk}
                  isInteger
                  suffix=" pb"
                  lowerIsBetter
                />
              </div>
              <div className="mt-1">
                <span
                  className={`font-mono tabular-nums text-base font-semibold whitespace-nowrap ${
                    currentRisk < 750
                      ? 'text-emerald-400'
                      : currentRisk >= 1600
                        ? 'text-red-400'
                        : 'text-amber-300'
                  }`}
                >
                  {currentRisk.toLocaleString('es-AR')} pb
                </span>
              </div>
              <div
                title={`AL30D USD ${formatNumber(al30Parity, 1)} · ${currentRisk < 750 ? 'Ley NY Abierta' : 'Mercado Cerrado'}`}
                className="text-[10px] font-mono tabular-nums text-slate-400 mt-0.5 truncate"
              >
                AL30D ${formatNumber(al30Parity, 1)} · {currentRisk < 750 ? 'Ley NY' : 'Cerrado'}
              </div>
            </div>
          );
        })() : (
          <div className="px-3.5 py-2">
            <div className="flex items-center justify-between gap-1 text-[11px] text-slate-400">
              <MacroTooltip tooltipKey="monetaryStock" preferredPlacement="bottom">
                <span className="truncate">Base + Pasivos</span>
              </MacroTooltip>
              <DeltaIndicator
                delta={current.totalMonetaryStockTrn - prev.totalMonetaryStockTrn}
                decimals={2}
                suffix=" B"
                lowerIsBetter
              />
            </div>
            <div className="mt-1">
              <span className="font-mono tabular-nums text-base font-semibold text-slate-100 whitespace-nowrap">
                ${formatNumber(current.totalMonetaryStockTrn, 2)} B
              </span>
            </div>
            <div className="text-[10px] font-mono tabular-nums text-slate-400 mt-0.5 truncate">
              BM ${formatNumber(current.monetaryBaseTrn, 1)} · PR ${formatNumber(current.remuneratedLiabilitiesTrn, 1)}
            </div>
          </div>
        )}

        {/* 6. PBI Nominal (USD), EMAE (% m/m y % i.a.) y Ratio Deuda / PBI */}
        {(() => {
          const pbiUsd = current.pbiNominalUSD ?? current.nationalAccounts?.pbiNominalUSD ?? 610.0;
          const emaeMm = current.emaeMensual ?? current.nationalAccounts?.emaeMensual ?? 0;
          const emaeIa = current.emaeInteranual ?? current.nationalAccounts?.emaeInteranual ?? 0;
          const debtPbi = current.deudaPbiRatio ?? current.nationalAccounts?.deudaPbiRatio ?? 68.0;
          const emaeIaUp = emaeIa > 0.04;
          const emaeIaDown = emaeIa < -0.04;
          const emaeMmUp = emaeMm > 0.04;
          const emaeMmDown = emaeMm < -0.04;
          return (
            <div className="relative px-3.5 py-2" data-testid="kpi-gdp-activity-card">
              <div className="flex items-center justify-between gap-1 text-[11px] text-slate-400">
                <MacroTooltip
                  tooltipKey="activityIndex"
                  breakdown={activityBreakdown}
                  preferredPlacement="bottom"
                >
                  <button
                    type="button"
                    onClick={() => onOpenNationalAccounts?.()}
                    title="Abrir vista completa de Actividad y PBI (Cuentas Nacionales)"
                    className="truncate hover:text-sky-300 transition-colors cursor-pointer text-left"
                  >
                    PBI y Actividad
                  </button>
                </MacroTooltip>
                <button
                  type="button"
                  data-testid="kpi-cause-trigger-activity"
                  aria-expanded={openCauseKpi === 'activity'}
                  aria-label="¿Por qué cambió Actividad Económica y PBI?"
                  title="Clic para ver ¿Por qué pasó esto? (desglose causal de actividad y PBI)"
                  onClick={() => toggleCauseKpi('activity')}
                  className={`rounded px-1 -mx-1 py-0.5 transition-colors cursor-pointer shrink-0 border-b border-dotted ${
                    openCauseKpi === 'activity'
                      ? 'bg-amber-950/60 border-amber-400'
                      : 'border-slate-600/70 hover:border-amber-400 hover:bg-[#161E2E]'
                  }`}
                >
                  <span
                    data-testid="kpi-emae-mm"
                    className={`font-mono tabular-nums text-[10.5px] font-medium whitespace-nowrap ${
                      emaeMmUp
                        ? 'text-emerald-400'
                        : emaeMmDown
                          ? 'text-red-400'
                          : 'text-slate-400'
                    }`}
                  >
                    {emaeMmUp ? '▲' : emaeMmDown ? '▼' : '='} {formatSignedDelta(emaeMm, 1, '%')} m/m
                  </span>
                </button>
              </div>
              <div className="mt-1 flex items-baseline justify-between gap-1">
                <button
                  type="button"
                  data-testid="kpi-pbi-nominal-usd"
                  onClick={() => (onOpenNationalAccounts ? onOpenNationalAccounts() : toggleCauseKpi('activity'))}
                  title="Ver Cuentas Nacionales (PBI Real, Demanda Agregada, Sectores EMAE y UCII)"
                  className="font-mono tabular-nums text-base font-semibold text-sky-300 hover:text-sky-200 hover:underline decoration-sky-400/60 underline-offset-2 whitespace-nowrap cursor-pointer text-left"
                >
                  USD {formatNumber(pbiUsd, 0)}B
                </button>
                <span
                  data-testid="kpi-emae-yoy"
                  className={`font-mono tabular-nums text-[10px] font-semibold whitespace-nowrap ${
                    emaeIaUp
                      ? 'text-emerald-400'
                      : emaeIaDown
                        ? 'text-red-400'
                        : 'text-slate-400'
                  }`}
                >
                  {emaeIaUp ? '▲' : emaeIaDown ? '▼' : ''} {formatSignedDelta(emaeIa, 1, '%')} i.a.
                </span>
              </div>
              <div className="mt-1 flex items-end justify-between gap-1.5">
                <div
                  data-testid="kpi-gdp-debt-ratio"
                  className="text-[10px] font-mono tabular-nums text-slate-400 leading-tight whitespace-nowrap"
                >
                  <div>Deuda/PBI:</div>
                  <div
                    className={
                      debtPbi <= 62
                        ? 'text-emerald-400 font-semibold'
                        : debtPbi >= 85
                          ? 'text-red-400 font-semibold'
                          : 'text-amber-300 font-semibold'
                    }
                  >
                    {formatNumber(debtPbi, 1)}%
                  </div>
                </div>
                <KpiSparkline
                  values={activitySeries}
                  ariaLabel="Tendencia del PBI real últimos 6 meses"
                  testId="kpi-sparkline-activity"
                />
              </div>
              {openCauseKpi === 'activity' && (
                <KpiCausePopover
                  kpiKey="activity"
                  title="PBI Real y Actividad Económica"
                  dateLabel={current.dateLabel}
                  align="right"
                  netDeltaLabel={
                    activityBreakdown?.totalFormatted ??
                    formatSignedDelta(current.activityIndex - prev.activityIndex, 1, ' pts')
                  }
                  netTone={activityBreakdown?.totalTone ?? 'neutral'}
                  factors={activityBreakdown?.items ?? []}
                  emptyMessage="Mes inicial del mandato. Ejecutá un turno para auditar el impacto de tasa real, salario, inversión, tipo de cambio real y shocks sobre el PBI."
                  onClose={() => setOpenCauseKpi(null)}
                />
              )}
            </div>
          );
        })()}

        {/* 7. Credibilidad del BCRA */}
        <div className="px-3.5 py-2">
          <div className="flex items-center justify-between gap-1 text-[11px] text-slate-400">
            <MacroTooltip tooltipKey="credibility" preferredPlacement="bottom">
              <span className="truncate">Credibilidad</span>
            </MacroTooltip>
            <DeltaIndicator
              delta={current.credibility - prev.credibility}
              isInteger
              suffix=" pts"
            />
          </div>
          <div className="mt-1 flex items-baseline justify-between gap-1">
            <span
              className={`font-mono tabular-nums text-base font-semibold ${
                current.credibility <= 20
                  ? 'text-red-400'
                  : current.credibility < 45
                    ? 'text-amber-400'
                    : 'text-emerald-400'
              }`}
            >
              {current.credibility}%
            </span>
            <span className="font-mono tabular-nums text-[10px] text-slate-400">
              Pol. {current.sectors.economyMinistry}%
            </span>
          </div>
          <div className="mt-1 flex items-end justify-between gap-2">
            <div className="flex-1 min-w-0 space-y-1">
              <div className="h-1 w-full bg-[#1C2434] rounded-xs overflow-hidden">
                <div
                  className={`h-full transition-all duration-300 ${
                    current.credibility <= 20
                      ? 'bg-red-500'
                      : current.credibility < 45
                        ? 'bg-amber-500'
                        : 'bg-emerald-500'
                  }`}
                  style={{ width: `${current.credibility}%` }}
                />
              </div>
              <div className="text-[10px] font-mono tabular-nums text-slate-500 whitespace-nowrap">
                Tend. 6M
              </div>
            </div>
            <KpiSparkline
              values={credibilitySeries}
              ariaLabel="Tendencia de credibilidad del BCRA últimos 6 meses"
              testId="kpi-sparkline-credibility"
            />
          </div>
        </div>

        {/* 8. Solvencia Patrimonial Real (BCRA) OR Deuda Pública / PBI (Minister) */}
        {isEconomyMinister ? (() => {
          const debtNow = computePublicDebtGdpPct(current);
          const debtPrev = computePublicDebtGdpPct(prev);
          const debtTone =
            debtNow.debtGdpPct <= 60
              ? 'text-emerald-400'
              : debtNow.debtGdpPct >= 88
                ? 'text-red-400'
                : 'text-amber-300';
          return (
            <div className="px-3.5 py-2" data-testid="kpi-public-debt-gdp">
              <div className="flex items-center justify-between gap-1 text-[11px] text-slate-400">
                <MacroTooltip tooltipKey="treasurySurplusDynamics" preferredPlacement="bottom">
                  <span className="truncate">Deuda Pública / PBI</span>
                </MacroTooltip>
                <DeltaIndicator
                  delta={debtNow.debtGdpPct - debtPrev.debtGdpPct}
                  decimals={1}
                  suffix=" pp"
                  lowerIsBetter
                />
              </div>
              <div className="mt-1 flex items-baseline justify-between gap-1">
                <span className={`font-mono tabular-nums text-base font-semibold ${debtTone}`}>
                  {formatNumber(debtNow.debtGdpPct, 1)}%
                </span>
                <span className="font-mono tabular-nums text-[10px] text-slate-400">
                  {creditRating.grade}
                </span>
              </div>
              <div className="mt-1 text-[10px] font-mono tabular-nums text-slate-400 whitespace-nowrap truncate">
                Curva 24M: ${formatNumber(debtNow.maturity24MTrn, 1)}B ·{' '}
                {current.treasuryDeficitTrn <= 0 ? 'Superávit' : 'Déficit'}
              </div>
            </div>
          );
        })() : (
          <div className="px-3.5 py-2" data-testid="kpi-real-solvency">
            <div className="flex items-center justify-between gap-1 text-[11px] text-slate-400">
              <MacroTooltip
                tooltipKey="realSolvency"
                breakdown={realSolvencyBreakdown}
                preferredPlacement="bottom"
              >
                <span className="truncate">Solvencia Real</span>
              </MacroTooltip>
              <span
                className={`font-mono tabular-nums text-[10px] font-semibold whitespace-nowrap ${
                  realSolvency.tone === 'positive'
                    ? 'text-emerald-400'
                    : realSolvency.tone === 'warning'
                      ? 'text-amber-300'
                      : 'text-red-400'
                }`}
              >
                {realSolvency.gradeLabel}
              </span>
            </div>
            <div className="mt-1 flex items-baseline justify-between gap-1">
              <span
                data-testid="kpi-real-solvency-ratio"
                className={`font-mono tabular-nums text-base font-semibold ${
                  realSolvency.tone === 'positive'
                    ? 'text-emerald-400'
                    : realSolvency.tone === 'warning'
                      ? 'text-amber-300'
                      : 'text-red-400'
                }`}
              >
                {formatNumber(realSolvency.solvencyRatioPct, 1)}%
              </span>
            </div>
            <div className="mt-1 text-[10px] font-mono tabular-nums text-slate-400 whitespace-nowrap truncate">
              PN Real:{' '}
              <span className={realSolvency.realNetWorthUsdM >= 0 ? 'text-emerald-300' : 'text-slate-200'}>
                {formatUsdM(realSolvency.realNetWorthUsdM)}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Ministerial Critical KPI Sub-Bar (Economy Minister Role) */}
      {isEconomyMinister && ministerModeState && (
        <div
          data-testid="minister-kpi-subbar"
          aria-label="Indicadores críticos del Ministerio de Economía"
          className="px-4 lg:px-5 py-2 bg-[#0B1219] border-t border-emerald-500/35 grid grid-cols-2 lg:grid-cols-4 gap-3 text-[11px] font-mono tabular-nums"
        >
          <div className="flex items-center justify-between gap-2 px-2.5 py-1 rounded bg-[#0E1622] border border-[#1E2B3E]">
            <span className="text-slate-400 font-sans">Resultado Fiscal:</span>
            <span
              data-testid="minister-kpi-fiscal"
              className={`font-semibold ${
                current.treasuryDeficitTrn <= 0
                  ? 'text-emerald-400'
                  : current.treasuryDeficitTrn >= 2.2
                    ? 'text-red-400'
                    : 'text-amber-300'
              }`}
            >
              {current.treasuryDeficitTrn <= 0
                ? `+$${formatNumber(Math.abs(current.treasuryDeficitTrn), 2)} B (Superávit)`
                : `-$${formatNumber(current.treasuryDeficitTrn, 2)} B`}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2 px-2.5 py-1 rounded bg-[#0E1622] border border-[#1E2B3E]">
            <span className="text-slate-400 font-sans">Rollover / Caja Tesoro:</span>
            <span
              data-testid="minister-kpi-rollover"
              className={`font-semibold ${
                ministerModeState.lastAuctionRolloverPct >= 100
                  ? 'text-emerald-400'
                  : ministerModeState.lastAuctionRolloverPct < 75
                    ? 'text-red-400'
                    : 'text-amber-300'
              }`}
            >
              {formatNumber(ministerModeState.lastAuctionRolloverPct, 1)}% · ${formatNumber(current.treasuryAccountBalanceTrn ?? 0, 2)} B
            </span>
          </div>

          <div className="flex items-center justify-between gap-2 px-2.5 py-1 rounded bg-[#0E1622] border border-[#1E2B3E]">
            <span className="text-slate-400 font-sans">Conflicto Social / Salario:</span>
            <span
              data-testid="minister-kpi-social"
              className={`font-semibold ${
                ministerModeState.socialUnrestPct >= 80
                  ? 'text-red-400'
                  : ministerModeState.socialUnrestPct >= 60
                    ? 'text-amber-300'
                    : 'text-emerald-400'
              }`}
            >
              {ministerModeState.socialUnrestPct}% · Sal {formatNumber(ministerModeState.realWageIndex, 0)}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2 px-2.5 py-1 rounded bg-[#0E1622] border border-[#1E2B3E]">
            <span className="text-slate-400 font-sans">Conf. Presidencial / Cong.:</span>
            <span
              data-testid="minister-kpi-political"
              className={`font-semibold ${
                ministerModeState.presidentialTrustPct <= 25
                  ? 'text-red-400'
                  : ministerModeState.presidentialTrustPct >= 60
                    ? 'text-emerald-400'
                    : 'text-amber-300'
              }`}
            >
              {ministerModeState.presidentialTrustPct}% · Votos {current.congress?.governingSupportPct ?? 45}% ({ministerModeState.passedLaws.length}/3)
            </span>
          </div>
        </div>
      )}

      {/* Pre-Electoral Climate Banner (Months 19-24 Legislative & Months 43-48 Presidential) */}
      {electoralCycle.isPreElectoral && (
        <div
          role="status"
          data-testid="pre-electoral-banner"
          className="px-4 lg:px-5 py-2 bg-amber-950/45 border-t border-amber-500/60 flex flex-wrap items-center justify-between gap-x-5 gap-y-1 text-xs"
        >
          <div className="flex items-center gap-2 min-w-0">
            <Vote className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
            <MacroTooltip tooltipKey="electoralClimate" preferredPlacement="bottom">
              <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-amber-300 whitespace-nowrap">
                {electoralCycle.isElectionMonth
                  ? `Mes Electoral · ${electoralCycle.electionType === 'legislative' ? 'Legislativas' : 'Presidenciales'}`
                  : `Ventana Preelectoral · ${electoralCycle.electionType === 'legislative' ? 'Legislativas Mes 24' : 'Presidenciales Mes 48'}`}
              </span>
            </MacroTooltip>
            <span className="text-amber-100/90 text-[11px] truncate">
              {electoralCycle.isElectionMonth
                ? 'Se definen las urnas al cierre de este turno (±10 pts Credibilidad según desempeño macro).'
                : `Faltan ${electoralCycle.monthsUntilElection} ${electoralCycle.monthsUntilElection === 1 ? 'mes' : 'meses'} para las urnas.`}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono tabular-nums text-[11px] shrink-0">
            <span className="text-amber-200">
              Dolarización carteras:{' '}
              <strong className="text-amber-300">+{electoralCycle.dollarizationPressurePct}% brecha</strong>
            </span>
            <span className="text-amber-200">
              Renovación pesos: <strong className="text-red-300">-12 pp</strong>
            </span>
            <span className="text-amber-200">
              Presión política actividad: <strong className="text-red-300">2×</strong>
            </span>
          </div>
        </div>
      )}

      {/* Pulsing Red Alert Top Bar when Private USD Encajes are Breached OR Monthly Inflation > 15% */}
      {isRedAlert && (
        <div
          role="alert"
          data-testid={encajeMetrics.isUsingEncajes ? 'encaje-usage-alert' : 'red-alert-top-bar'}
          className="px-4 lg:px-5 py-2 bg-red-950/75 border-t border-red-500/80 red-alert-bar-pulse flex flex-wrap items-center justify-between gap-x-5 gap-y-1 text-xs"
        >
          <div className="flex items-center gap-2 min-w-0">
            <AlertTriangle
              className="w-4 h-4 text-red-400 shrink-0 encaje-alert-blink"
              aria-hidden="true"
            />
            <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-red-300 encaje-alert-blink whitespace-nowrap">
              {atmosphere.alertHeadline}
            </span>
            <span className="text-red-100/90 text-[11px] truncate">
              {atmosphere.isEncajesBreached
                ? `Netas en ${formatUsdM(current.netReservesUsdM)} (límite crítico: -USD 8.000M · margen ${formatUsdM(encajeMetrics.remainingBufferUsdM)})`
                : `IPC mensual en ${formatNumber(current.monthlyInflation, 1)}% (${formatNumber(current.annualInflation, 1)}% i.a.) · Riesgo de espiralización de precios`}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono tabular-nums text-[11px] shrink-0">
            {atmosphere.isEncajesBreached && (
              <>
                <span className="text-red-200">
                  Fuga dep. USD:{' '}
                  <strong data-testid="encaje-flight-risk" className="text-red-300">
                    {formatNumber(encajeMetrics.depositFlightRiskPct, 1)}%
                  </strong>
                </span>
                <span className="text-red-200">
                  Bancos: <strong className="text-red-300">-8 pts/mes</strong>
                </span>
                <span className="text-amber-200">
                  Pánico CCL:{' '}
                  <strong className="text-amber-300">
                    +{formatNumber(encajeMetrics.panicFxGapPressurePp, 1)} pp
                  </strong>
                </span>
              </>
            )}
            {atmosphere.isHighInflationAlert && (
              <>
                <span className="text-red-200">
                  IPC M/M:{' '}
                  <strong className="text-red-300">
                    {formatNumber(current.monthlyInflation, 1)}%
                  </strong>
                </span>
                <span className="text-amber-200">
                  REM 3M:{' '}
                  <strong className="text-amber-300">
                    {formatNumber(current.remInflation3m, 1)}%
                  </strong>
                </span>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
