import { useEffect, useState } from 'react';
import {
  Award,
  Check,
  CheckCircle2,
  Copy,
  FileText,
  GitCompareArrows,
  Loader2,
  Lock,
  Newspaper,
  RotateCcw,
  Sparkles,
  Trophy,
  X,
  XCircle,
} from 'lucide-react';
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { computeBcraRealSolvency, evaluateMandateAchievements } from '../engine/macroEngine';
import type {
  AutopilotComparisonResult,
  FinalReportData,
  MacroSnapshot,
  MandateAssessment,
  TurnLogEntry,
} from '../simulation/types';
import {
  formatNumber,
  formatSignedDelta,
  formatSignedIntDelta,
  formatUsdM,
} from '../utils/formatters';
import { MacroTooltip } from './MacroTooltip';
import { NewspaperFrontPage } from './NewspaperFrontPage';
import { buildNewspaperFrontPage } from '../utils/visualEnhancements';

interface MandateOutcomeModalProps {
  assessment: MandateAssessment;
  scenarioName: string;
  competitiveSeed?: string | null;
  initialState: MacroSnapshot;
  finalState: MacroSnapshot;
  mandateHistory: MacroSnapshot[];
  turnLogs: TurnLogEntry[];
  turnsPlayed: number;
  totalScore: number;
  autopilotComparison: AutopilotComparisonResult;
  finalReport: FinalReportData | null;
  isLoadingReport: boolean;
  reportError: string | null;
  isSandboxPreview?: boolean;
  onClosePreview?: () => void;
  onOpenBulletin?: () => void;
  onAcceptReelection?: () => void;
  onRetryReport: () => void;
  onRestartScenario: () => void;
  onChangeScenario: () => void;
}

export function MandateOutcomeModal({
  assessment,
  scenarioName,
  competitiveSeed,
  initialState,
  finalState,
  mandateHistory,
  turnLogs,
  turnsPlayed,
  totalScore,
  autopilotComparison,
  finalReport,
  isLoadingReport,
  reportError,
  isSandboxPreview = false,
  onClosePreview,
  onOpenBulletin,
  onAcceptReelection,
  onRetryReport,
  onRestartScenario,
  onChangeScenario,
}: MandateOutcomeModalProps) {
  const [copiedSummary, setCopiedSummary] = useState(false);

  useEffect(() => {
    if (!copiedSummary) return;
    const timer = setTimeout(() => setCopiedSummary(false), 2200);
    return () => clearTimeout(timer);
  }, [copiedSummary]);
  const isVictory = assessment.outcome === 'victory';
  const isPartial = assessment.outcome === 'term-completed-partial';
  const isSovereignDefault = assessment.outcome === 'gameover-sovereign-default';
  const isFiscalCollapse = assessment.outcome === 'gameover-fiscal-collapse';
  const isSocialUnrest = assessment.outcome === 'gameover-social-unrest';
  const isEconomyMinister = finalState.playerRole === 'economy-minister';
  const displayedArchetype = finalReport?.archetype ?? assessment.historicalStyle;
  const displayedLead = finalReport?.chronicleLead ?? assessment.historicalDescription;
  const achievements = evaluateMandateAchievements(mandateHistory, turnLogs, assessment);
  const unlockedCount = achievements.filter((a) => a.unlocked).length;
  const frontPage = buildNewspaperFrontPage({
    assessment,
    scenarioName,
    initialState,
    finalState,
    turnsPlayed,
    totalScore,
    isSandboxPreview,
  });

  const outcomeHeadline = isSandboxPreview
    ? 'LABORATORIO SANDBOX'
    : isVictory
      ? 'VICTORIA'
      : isPartial
        ? 'MANDATO COMPLETO (PARCIAL)'
        : isSovereignDefault
          ? 'DEFAULT Y REESTRUCTURACIÓN SOBERANA'
          : isFiscalCollapse
            ? 'COLAPSO FISCAL EN HACIENDA'
            : isSocialUnrest
              ? 'ESTALLIDO SOCIAL / PARO GENERAL'
              : 'DESTITUCIÓN / SALIDA ANTICIPADA';

  const unlockedTraits = (finalState.presidentTraits?.traits ?? []).filter((t) => t.level > 0);
  const unlockedTraitsSummary =
    unlockedTraits.length > 0
      ? unlockedTraits.map((t) => `${t.name} Nv.${t.level === 2 ? 'II' : 'I'}`).join(', ')
      : null;

  // Include mandate months (starting at initialState.month) merged with parallel Autopilot Baseline series
  const playerPoints = mandateHistory.filter((s) => s.month >= initialState.month);
  const minInflationPct =
    playerPoints.length > 0
      ? Math.min(...playerPoints.map((p) => p.monthlyInflation))
      : finalState.monthlyInflation;
  const reservesAccumulatedUsdM = Math.round(
    finalState.netReservesUsdM - initialState.netReservesUsdM
  );
  const finalRealSolvency = finalState.realSolvency ?? computeBcraRealSolvency(finalState);

  const competitiveSummaryText = [
    `BCRA Simulator · ${outcomeHeadline}`,
    `Coyuntura: ${scenarioName} (${turnsPlayed} meses sobrevividos)`,
    `Seed: ${competitiveSeed || 'Estándar'} | Puntaje: ${totalScore.toLocaleString('es-AR')} / 1.000`,
    `Estilo: ${displayedArchetype}`,
    ...(unlockedTraitsSummary ? [`Rasgos: ${unlockedTraitsSummary}`] : []),
    `IPC mínimo: ${formatNumber(minInflationPct, 1)}% (cierre ${formatNumber(finalState.monthlyInflation, 1)}%) | Reservas acumuladas: ${formatSignedIntDelta(reservesAccumulatedUsdM, 'USD ', 'M')} (netas ${formatUsdM(finalState.netReservesUsdM)}) | Solvencia Real: ${formatNumber(finalRealSolvency.solvencyRatioPct, 1)}% (${finalRealSolvency.gradeLabel})`,
  ].join('\n');

  const handleCopyCompetitiveSummary = async () => {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(competitiveSummaryText);
      }
      setCopiedSummary(true);
    } catch {
      setCopiedSummary(true);
    }
  };

  const chartData = playerPoints.map((snap, idx) => {
    const base = autopilotComparison.baselineHistory[idx];
    return {
      ...snap,
      baselineInflation: base?.monthlyInflation,
      baselineReservesUsdM: base?.netReservesUsdM,
    };
  });

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="mandate-outcome-title"
      className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4 no-print"
    >
      <div className="bg-[#0E131D] border border-[#2A354A] rounded-lg max-w-4xl w-full p-6 sm:p-8 shadow-2xl max-h-[92vh] overflow-y-auto">
        {/* Modal Header Utility Strip */}
        <div className="flex items-center justify-between gap-4 pb-4">
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-slate-400">
            <Newspaper className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
            <h2 id="mandate-outcome-title" className="font-mono text-xs font-semibold text-slate-200">
              {isSandboxPreview ? 'INFORME COMPARATIVO DE LABORATORIO' : 'CIERRE DE MANDATO · PORTADA HISTÓRICA'}
            </h2>
            <span aria-hidden="true">·</span>
            <span
              className={
                isVictory
                  ? 'text-emerald-400 font-semibold'
                  : isPartial
                    ? 'text-amber-400 font-semibold'
                    : 'text-red-400 font-semibold'
              }
            >
              {isSandboxPreview
                ? 'LABORATORIO SANDBOX'
                : isVictory
                  ? 'VICTORIA'
                  : isPartial
                    ? 'MANDATO COMPLETO (PARCIAL)'
                    : 'DESTITUCIÓN / SALIDA ANTICIPADA'}
            </span>
            <span aria-hidden="true">·</span>
            <span>{scenarioName} ({turnsPlayed} meses)</span>
            {competitiveSeed && (
              <>
                <span aria-hidden="true">·</span>
                <span data-testid="mandate-outcome-seed" className="text-amber-300 font-semibold">
                  Seed: {competitiveSeed}
                </span>
              </>
            )}
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <div
              data-testid="mandate-total-score"
              className="px-3 py-1 rounded bg-[#111621] border border-[#253045] font-mono tabular-nums text-xs text-slate-300"
            >
              Puntaje:{' '}
              <strong className="text-amber-400 font-semibold">
                {totalScore.toLocaleString('es-AR')}
              </strong>
              <span className="text-slate-500"> / 1.000</span>
            </div>
            {isVictory ? <Trophy className="w-5 h-5 text-amber-400 shrink-0" aria-hidden="true" /> : null}
            {isSandboxPreview && onClosePreview && (
              <button
                type="button"
                onClick={onClosePreview}
                aria-label="Cerrar informe y volver al laboratorio"
                className="p-1.5 rounded-md bg-[#171E2C] hover:bg-[#1E283A] border border-[#2A364C] text-slate-300 hover:text-slate-50 cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        {/* El Cronista Financiero Broadsheet Front Page */}
        <NewspaperFrontPage frontPage={frontPage} totalScore={totalScore} />

        {/* Gemini Central Banker Archetype + Chronicle Lead */}
        <section className="mt-5 p-4 bg-[#111621] border border-[#253045] rounded-md">
          <div className="flex items-center justify-between gap-2">
            <div className="text-xs font-mono text-slate-400">
              {isEconomyMinister ? 'Perfil de Ministro de Economía' : 'Arquetipo de Banquero Central'}
            </div>
            {isLoadingReport && (
              <div className="inline-flex items-center gap-1.5 text-[11px] font-mono text-amber-400">
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                <span>Redactando crónica histórica...</span>
              </div>
            )}
          </div>

          <div className="font-display text-xl font-semibold text-amber-400 mt-1">
            {displayedArchetype}
          </div>
          <p className="mt-2 text-sm text-slate-200 leading-relaxed">
            {displayedLead}
          </p>

          {unlockedTraits.length > 0 && (
            <div
              data-testid="outcome-president-traits"
              className="mt-3 pt-2.5 border-t border-[#1E2636] flex flex-wrap items-center gap-2 text-xs"
            >
              <span className="inline-flex items-center gap-1 font-mono text-[11px] text-slate-400">
                <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" aria-hidden="true" />
                <span>Rasgos desbloqueados:</span>
              </span>
              {unlockedTraits.map((t) => (
                <span
                  key={t.id}
                  className="px-2 py-0.5 rounded bg-amber-950/40 border border-amber-500/45 font-mono text-[11px] text-amber-200"
                >
                  {t.name} Nv.{t.level === 2 ? 'II' : 'I'}
                </span>
              ))}
            </div>
          )}

          {reportError && (
            <div className="mt-3 pt-2.5 border-t border-[#1E2636] flex items-center justify-between gap-3 text-xs text-red-300">
              <span>{reportError}</span>
              <button
                type="button"
                onClick={onRetryReport}
                className="text-amber-400 hover:text-amber-300 underline underline-offset-2 shrink-0 cursor-pointer"
              >
                Reintentar crónica
              </button>
            </div>
          )}
        </section>

        {/* Victory Targets Strip */}
        <div
          className={`mt-4 grid grid-cols-1 gap-3 ${
            assessment.targets.extraLabel ? 'sm:grid-cols-2 lg:grid-cols-4' : 'sm:grid-cols-3'
          }`}
        >
          <div className="p-3 bg-[#111621] rounded border border-[#222B3B]">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>{assessment.targets.inflationLabel ?? 'Meta Inflación < 1,5%'}</span>
              {assessment.targets.inflationMet ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400" aria-label="Cumplida" />
              ) : (
                <XCircle className="w-4 h-4 text-red-400" aria-label="No cumplida" />
              )}
            </div>
            <div className="mt-1 font-mono tabular-nums text-base font-semibold text-slate-100">
              {formatNumber(finalState.monthlyInflation, 1)}% mensual
            </div>
          </div>

          <div className="p-3 bg-[#111621] rounded border border-[#222B3B]">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>{assessment.targets.reservesLabel ?? 'Meta Reservas > USD 0M'}</span>
              {assessment.targets.reservesMet ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400" aria-label="Cumplida" />
              ) : (
                <XCircle className="w-4 h-4 text-red-400" aria-label="No cumplida" />
              )}
            </div>
            <div className="mt-1 font-mono tabular-nums text-base font-semibold text-slate-100">
              {formatUsdM(finalState.netReservesUsdM)}
            </div>
          </div>

          <div className="p-3 bg-[#111621] rounded border border-[#222B3B]">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>{assessment.targets.activityLabel ?? 'Meta Actividad > 95 pts'}</span>
              {assessment.targets.activityMet ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400" aria-label="Cumplida" />
              ) : (
                <XCircle className="w-4 h-4 text-red-400" aria-label="No cumplida" />
              )}
            </div>
            <div className="mt-1 font-mono tabular-nums text-base font-semibold text-slate-100">
              {assessment.targets.extraLabel === undefined && assessment.targets.extraValue
                ? assessment.targets.extraValue
                : `${formatNumber(finalState.activityIndex, 1)} pts`}
            </div>
          </div>

          {assessment.targets.extraLabel && (
            <div className="p-3 bg-[#111621] rounded border border-[#222B3B]">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>{assessment.targets.extraLabel}</span>
                {assessment.targets.extraMet ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" aria-label="Cumplida" />
                ) : (
                  <XCircle className="w-4 h-4 text-red-400" aria-label="No cumplida" />
                )}
              </div>
              <div className="mt-1 font-mono tabular-nums text-base font-semibold text-slate-100">
                {assessment.targets.extraValue ?? '—'}
              </div>
            </div>
          )}
        </div>

        {/* Achievement Medals Section */}
        <section
          aria-label="Medallas y logros desbloqueados"
          data-testid="mandate-achievements-section"
          className="mt-5 p-4 bg-[#111621] border border-[#222B3B] rounded-md"
        >
          <div className="flex items-center justify-between gap-2 mb-3">
            <h3 className="font-display text-sm font-semibold text-slate-100">
              Medallas y Logros del Mandato
            </h3>
            <span className="font-mono tabular-nums text-[11px] text-amber-400">
              {unlockedCount} / {achievements.length} desbloqueadas
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {achievements.map((medal) => (
              <div
                key={medal.id}
                data-testid={`achievement-medal-${medal.id}`}
                data-unlocked={medal.unlocked ? 'true' : 'false'}
                className={`p-3 rounded-md border flex items-start gap-2.5 transition-colors ${
                  medal.unlocked
                    ? 'bg-amber-500/10 border-amber-500/45'
                    : 'bg-[#0B0E14] border-[#1D2534] opacity-70'
                }`}
              >
                <div
                  className={`w-7 h-7 rounded-sm flex items-center justify-center shrink-0 mt-0.5 ${
                    medal.unlocked
                      ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                      : 'bg-[#151C29] text-slate-500 border border-[#232D40]'
                  }`}
                >
                  {medal.unlocked ? (
                    <Award className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`text-xs font-semibold leading-tight ${
                        medal.unlocked ? 'text-amber-200' : 'text-slate-400'
                      }`}
                    >
                      {medal.title}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-400 leading-snug">
                    {medal.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Full Mandate Evolution Chart + Autopilot Baseline Comparison */}
        <section
          data-testid="autopilot-comparison-section"
          className="mt-5 p-4 bg-[#111621] border border-[#222B3B] rounded-md"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2">
              <GitCompareArrows className="w-4 h-4 text-slate-300 shrink-0" aria-hidden="true" />
              <MacroTooltip tooltipKey="autopilotBaseline" preferredPlacement="bottom">
                <h3 className="font-display text-sm font-semibold text-slate-100">
                  Curva Histórica vs. Piloto Automático ({chartData.length} meses)
                </h3>
              </MacroTooltip>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono">
              <span className="text-red-400">― Tu IPC M/M (%)</span>
              <span className="text-emerald-400">― Tus Reservas (USD M)</span>
              <span className="text-slate-400">┄ Sin gestión / Piloto Automático</span>
            </div>
          </div>

          {/* Quantitative Value-Added Summary vs Autopilot */}
          <div
            data-testid="autopilot-comparison-summary"
            className="mb-3 p-3 rounded bg-[#0B0E14] border border-[#1E2636] flex flex-col gap-2.5"
          >
            <p className="text-xs text-slate-200 leading-relaxed">
              {autopilotComparison.summaryText}
            </p>
            <div className="pt-2 border-t border-[#1A2230] grid grid-cols-1 sm:grid-cols-3 gap-2 font-mono tabular-nums text-[11px]">
              <div className="flex items-center justify-between sm:justify-start sm:gap-2">
                <span className="text-slate-400">IPC acum. evitado:</span>
                <strong
                  data-testid="autopilot-inflation-diff"
                  className={
                    autopilotComparison.cumulativeInflationDiffPct >= 0
                      ? 'text-emerald-400'
                      : 'text-red-400'
                  }
                >
                  {formatSignedDelta(autopilotComparison.cumulativeInflationDiffPct, 1, '%')}
                </strong>
              </div>
              <div className="flex items-center justify-between sm:justify-start sm:gap-2">
                <span className="text-slate-400">Reservas vs. base:</span>
                <strong
                  data-testid="autopilot-reserves-diff"
                  className={
                    autopilotComparison.reservesDiffUsdM >= 0
                      ? 'text-emerald-400'
                      : 'text-red-400'
                  }
                >
                  {formatSignedIntDelta(autopilotComparison.reservesDiffUsdM, 'USD ', 'M')}
                </strong>
              </div>
              <div className="flex items-center justify-between sm:justify-start sm:gap-2">
                <span className="text-slate-400">Actividad vs. base:</span>
                <strong
                  className={
                    autopilotComparison.activityDiffPts >= 0 ? 'text-sky-300' : 'text-amber-300'
                  }
                >
                  {formatSignedDelta(autopilotComparison.activityDiffPts, 1, ' pts')}
                </strong>
              </div>
            </div>
          </div>

          <div className="h-[240px] w-full" data-testid="final-autopilot-chart">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={chartData} margin={{ top: 6, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid stroke="#1E2636" strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="dateLabel"
                  tick={{ fill: '#94A3B8', fontSize: 10, fontFamily: 'JetBrains Mono' }}
                  axisLine={{ stroke: '#222B3B' }}
                  tickLine={false}
                />
                <YAxis
                  yAxisId="left"
                  tick={{ fill: '#EF4444', fontSize: 10, fontFamily: 'JetBrains Mono' }}
                  axisLine={false}
                  tickLine={false}
                  unit="%"
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  tick={{ fill: '#10B981', fontSize: 10, fontFamily: 'JetBrains Mono' }}
                  axisLine={false}
                  tickLine={false}
                  width={48}
                  tickFormatter={(v) => (Number(v) === 0 ? '0' : `${(Number(v) / 1000).toFixed(1)}k`)}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0E131D',
                    borderColor: '#2D384D',
                    fontSize: '11px',
                    fontFamily: 'JetBrains Mono',
                  }}
                />
                <Area
                  yAxisId="left"
                  type="monotone"
                  dataKey="monthlyInflation"
                  name="Tu Inflación M/M (%)"
                  stroke="#EF4444"
                  fill="#EF4444"
                  fillOpacity={0.1}
                  strokeWidth={2}
                  dot={false}
                />
                <Line
                  yAxisId="left"
                  type="monotone"
                  dataKey="baselineInflation"
                  name="Piloto Automático · IPC (%)"
                  stroke="#94A3B8"
                  strokeDasharray="5 4"
                  strokeWidth={1.75}
                  dot={false}
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="netReservesUsdM"
                  name="Tus Reservas Netas (USD M)"
                  stroke="#10B981"
                  strokeWidth={2}
                  dot={false}
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="baselineReservesUsdM"
                  name="Piloto Automático · Reservas (USD M)"
                  stroke="#64748B"
                  strokeDasharray="4 4"
                  strokeWidth={1.75}
                  dot={false}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Comparative Table: Cómo recibiste el BCRA vs. Cómo lo dejaste */}
        <section className="mt-5 border border-[#222B3B] rounded-md overflow-hidden bg-[#111621]">
          <div className="px-4 py-2.5 border-b border-[#1E2636]">
            <h3 className="font-display text-sm font-semibold text-slate-100">
              {isEconomyMinister
                ? 'Cómo recibiste la Economía vs. Cómo la dejaste'
                : 'Cómo recibiste el BCRA vs. Cómo lo dejaste'}
            </h3>
          </div>
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="bg-[#0B0E14] text-slate-400 border-b border-[#1E2636]">
                <th className="py-2 px-4 text-left font-medium">Indicador</th>
                <th className="py-2 px-3 text-right font-medium">Herencia inicial</th>
                <th className="py-2 px-3 text-right font-medium">Cierre de gestión</th>
                <th className="py-2 px-4 text-right font-medium">Variación neta</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1A2230] font-mono tabular-nums">
              <tr>
                <td className="py-2 px-4 font-sans text-slate-200">Inflación mensual</td>
                <td className="py-2 px-3 text-right text-slate-400">{formatNumber(initialState.monthlyInflation, 1)}%</td>
                <td className="py-2 px-3 text-right text-slate-100">{formatNumber(finalState.monthlyInflation, 1)}%</td>
                <td
                  className={`py-2 px-4 text-right ${
                    finalState.monthlyInflation <= initialState.monthlyInflation ? 'text-emerald-400' : 'text-red-400'
                  }`}
                >
                  {formatSignedDelta(finalState.monthlyInflation - initialState.monthlyInflation, 1, ' pp')}
                </td>
              </tr>
              <tr>
                <td className="py-2 px-4 font-sans text-slate-200">Reservas internacionales netas</td>
                <td className="py-2 px-3 text-right text-slate-400">{formatUsdM(initialState.netReservesUsdM)}</td>
                <td className="py-2 px-3 text-right text-slate-100">{formatUsdM(finalState.netReservesUsdM)}</td>
                <td
                  className={`py-2 px-4 text-right ${
                    finalState.netReservesUsdM >= initialState.netReservesUsdM ? 'text-emerald-400' : 'text-red-400'
                  }`}
                >
                  {formatSignedIntDelta(finalState.netReservesUsdM - initialState.netReservesUsdM, 'USD ', 'M')}
                </td>
              </tr>
              <tr>
                <td className="py-2 px-4 font-sans text-slate-200">Brecha cambiaria</td>
                <td className="py-2 px-3 text-right text-slate-400">{formatNumber(initialState.fxGap, 1)}%</td>
                <td className="py-2 px-3 text-right text-slate-100">{formatNumber(finalState.fxGap, 1)}%</td>
                <td
                  className={`py-2 px-4 text-right ${
                    finalState.fxGap <= initialState.fxGap ? 'text-emerald-400' : 'text-red-400'
                  }`}
                >
                  {formatSignedDelta(finalState.fxGap - initialState.fxGap, 1, ' pp')}
                </td>
              </tr>
              <tr>
                <td className="py-2 px-4 font-sans text-slate-200">Actividad económica (Base 100)</td>
                <td className="py-2 px-3 text-right text-slate-400">{formatNumber(initialState.activityIndex, 1)}</td>
                <td className="py-2 px-3 text-right text-slate-100">{formatNumber(finalState.activityIndex, 1)}</td>
                <td
                  className={`py-2 px-4 text-right ${
                    finalState.activityIndex >= initialState.activityIndex ? 'text-emerald-400' : 'text-red-400'
                  }`}
                >
                  {formatSignedDelta(finalState.activityIndex - initialState.activityIndex, 1, ' pts')}
                </td>
              </tr>
              <tr>
                <td className="py-2 px-4 font-sans text-slate-200">Pasivos remunerados (Letras)</td>
                <td className="py-2 px-3 text-right text-slate-400">${formatNumber(initialState.remuneratedLiabilitiesTrn, 2)} B</td>
                <td className="py-2 px-3 text-right text-slate-100">${formatNumber(finalState.remuneratedLiabilitiesTrn, 2)} B</td>
                <td
                  className={`py-2 px-4 text-right ${
                    finalState.remuneratedLiabilitiesTrn <= initialState.remuneratedLiabilitiesTrn
                      ? 'text-emerald-400'
                      : 'text-amber-400'
                  }`}
                >
                  {formatSignedDelta(finalState.remuneratedLiabilitiesTrn - initialState.remuneratedLiabilitiesTrn, 2, ' B')}
                </td>
              </tr>
              <tr>
                <td className="py-2 px-4 font-sans text-slate-200">ITCRM (Competitividad cambiaria)</td>
                <td className="py-2 px-3 text-right text-slate-400">{formatNumber(initialState.itcrm, 1)}</td>
                <td className="py-2 px-3 text-right text-slate-100">{formatNumber(finalState.itcrm, 1)}</td>
                <td className="py-2 px-4 text-right text-slate-300">
                  {formatSignedDelta(finalState.itcrm - initialState.itcrm, 1)}
                </td>
              </tr>
            </tbody>
          </table>
        </section>

        {/* Critical Analysis of the 3 Most Decisive Moves */}
        {finalReport && finalReport.criticalDecisions.length > 0 && (
          <section className="mt-5">
            <h3 className="font-display text-sm font-semibold text-slate-100 mb-3">
              Análisis Crítico: Tus 3 Decisiones Más Determinantes
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {finalReport.criticalDecisions.map((dec, idx) => (
                <article
                  key={`${dec.monthLabel}-${idx}`}
                  className="p-3.5 bg-[#111621] border border-[#222B3B] rounded-md"
                >
                  <div className="text-[11px] font-mono text-amber-400">
                    0{idx + 1}. {dec.monthLabel}
                  </div>
                  <h4 className="mt-1 text-xs font-semibold text-slate-100 leading-snug">
                    {dec.title}
                  </h4>
                  <p className="mt-1.5 text-[11px] text-slate-300 leading-relaxed">
                    {dec.analysis}
                  </p>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* Shareable Competitive Summary Card */}
        <section
          aria-label="Tarjeta compartible de gestión"
          data-testid="shareable-summary-card"
          className="mt-5 p-4 rounded-md bg-[#0B0E14] border border-amber-500/35 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#1E2636]">
            <div className="flex items-center gap-2">
              <Award className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
              <h3 className="font-display text-xs font-semibold uppercase tracking-wider text-slate-100">
                Tarjeta Compartible de Gestión
              </h3>
            </div>
            <div className="flex items-center gap-2 font-mono text-[11px]">
              <span className="text-slate-400">{displayedArchetype}</span>
              <span className="px-2 py-0.5 rounded bg-amber-950/40 border border-amber-500/45 text-amber-300 font-semibold">
                Seed: {competitiveSeed || 'Estándar'}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 font-mono tabular-nums">
            <div className="p-2.5 rounded bg-[#111621] border border-[#222B3B]">
              <div className="text-[10px] text-slate-400">Puntaje Total</div>
              <div className="mt-0.5 text-base font-semibold text-amber-400">
                {totalScore.toLocaleString('es-AR')}
                <span className="text-[10px] text-slate-500 font-normal"> / 1.000</span>
              </div>
            </div>
            <div className="p-2.5 rounded bg-[#111621] border border-[#222B3B]">
              <div className="text-[10px] text-slate-400">Meses Sobrevividos</div>
              <div className="mt-0.5 text-base font-semibold text-slate-100">
                {turnsPlayed}{' '}
                <span className="text-[10px] text-slate-400 font-normal">
                  {turnsPlayed === 1 ? 'mes' : 'meses'}
                </span>
              </div>
            </div>
            <div className="p-2.5 rounded bg-[#111621] border border-[#222B3B]">
              <div className="text-[10px] text-slate-400">Inflación Mínima</div>
              <div
                data-testid="shareable-min-inflation"
                className="mt-0.5 text-base font-semibold text-emerald-400"
              >
                {formatNumber(minInflationPct, 1)}%
              </div>
            </div>
            <div className="p-2.5 rounded bg-[#111621] border border-[#222B3B]">
              <div className="text-[10px] text-slate-400">Reservas Acumuladas</div>
              <div
                data-testid="shareable-reserves-delta"
                className={`mt-0.5 text-sm font-semibold ${
                  reservesAccumulatedUsdM >= 0 ? 'text-emerald-400' : 'text-red-400'
                }`}
              >
                {formatSignedIntDelta(reservesAccumulatedUsdM, 'USD ', 'M')}
              </div>
            </div>
            <div className="p-2.5 rounded bg-[#111621] border border-[#222B3B] col-span-2 sm:col-span-1">
              <div className="text-[10px] text-slate-400">Solvencia Real</div>
              <div
                data-testid="shareable-real-solvency"
                className={`mt-0.5 text-base font-semibold ${
                  finalRealSolvency.tone === 'critical'
                    ? 'text-red-400'
                    : finalRealSolvency.tone === 'warning'
                      ? 'text-amber-300'
                      : 'text-emerald-400'
                }`}
              >
                {formatNumber(finalRealSolvency.solvencyRatioPct, 1)}%
              </div>
            </div>
          </div>
        </section>

        {/* Actions */}
        <div className="mt-6 pt-4 border-t border-[#1E2636] flex flex-col sm:flex-row items-center justify-end gap-3">
          <button
            type="button"
            onClick={handleCopyCompetitiveSummary}
            data-testid="copy-competitive-summary-btn"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md border border-emerald-500/45 bg-emerald-950/35 hover:bg-emerald-900/50 text-emerald-200 text-sm font-medium transition-colors cursor-pointer"
          >
            {copiedSummary ? (
              <Check className="w-4 h-4 text-emerald-400" aria-hidden="true" />
            ) : (
              <Copy className="w-4 h-4 text-emerald-400" aria-hidden="true" />
            )}
            <span>{copiedSummary ? 'Resumen copiado' : 'Copiar resumen competitivo'}</span>
          </button>
          {onOpenBulletin && (
            <button
              type="button"
              onClick={onOpenBulletin}
              data-testid="outcome-open-bulletin-btn"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md border border-amber-500/45 bg-amber-950/40 hover:bg-amber-900/55 text-amber-200 text-sm font-medium transition-colors cursor-pointer"
            >
              <FileText className="w-4 h-4 text-amber-400" aria-hidden="true" />
              <span>Exportar Boletín Técnico</span>
            </button>
          )}
          {isSandboxPreview && onClosePreview && (
            <button
              type="button"
              onClick={onClosePreview}
              className="w-full sm:w-auto px-4 py-2.5 rounded-md bg-sky-500 hover:bg-sky-400 text-slate-950 text-sm font-semibold transition-colors cursor-pointer"
            >
              Volver al Laboratorio
            </button>
          )}
          <button
            type="button"
            onClick={onChangeScenario}
            className="w-full sm:w-auto px-4 py-2.5 rounded-md border border-[#2B374C] bg-[#171E2C] hover:bg-[#1E283A] text-slate-200 text-sm font-medium transition-colors cursor-pointer"
          >
            Elegir otro escenario
          </button>
          {assessment.reelectionEligible && !isSandboxPreview && onAcceptReelection && (
            <button
              type="button"
              onClick={onAcceptReelection}
              data-testid="btn-accept-reelection"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-sm font-bold transition-colors cursor-pointer"
            >
              <Sparkles className="w-4 h-4" aria-hidden="true" />
              <span>Asumir Segundo Mandato (Meses 49–96)</span>
            </button>
          )}
          <button
            type="button"
            onClick={onRestartScenario}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-semibold transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>Reintentar {scenarioName}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
