import { useMemo, useState } from 'react';
import { Check, Download, FileText, Landmark, Printer, X } from 'lucide-react';
import {
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  BASE_USD_ENCAJES_USD_M,
  buildTechnicalBulletinMarkdown,
  createInitialCreditRating,
  createInitialMaturityWall,
  ENCAJE_ALERT_THRESHOLD_USD_M,
  evaluateMaturityWall,
  NOMINAL_ANCHOR_META,
  sanitizeSnapshot,
} from '../engine/macroEngine';
import { TOTAL_MANDATE_MONTHS } from '../simulation/scenarios';
import type {
  GameMode,
  MacroSnapshot,
  MandateAssessment,
  Milestone,
} from '../simulation/types';
import {
  formatFx,
  formatNumber,
  formatSignedDelta,
  formatSignedIntDelta,
  formatUsdM,
} from '../utils/formatters';

interface TechnicalBulletinModalProps {
  scenarioName: string;
  gameMode: GameMode;
  initialState: MacroSnapshot;
  currentState: MacroSnapshot;
  history: MacroSnapshot[];
  milestones: Milestone[];
  assessment: MandateAssessment;
  onClose: () => void;
}

export function TechnicalBulletinModal({
  scenarioName,
  gameMode,
  initialState,
  currentState,
  history,
  milestones,
  assessment,
  onClose,
}: TechnicalBulletinModalProps) {
  const [downloadedFeedback, setDownloadedFeedback] = useState(false);

  const init = useMemo(() => sanitizeSnapshot(initialState), [initialState]);
  const curr = useMemo(() => sanitizeSnapshot(currentState), [currentState]);
  const rating = curr.creditRating ?? createInitialCreditRating(curr);
  const anchorRegime = curr.nominalAnchor?.regime ?? 'inflation-targeting';
  const anchorLabel = NOMINAL_ANCHOR_META[anchorRegime].label;
  const wall = curr.maturityWall ?? createInitialMaturityWall(curr.remuneratedLiabilitiesTrn);
  const wallSummary = useMemo(
    () => evaluateMaturityWall(wall, curr.month),
    [wall, curr.month]
  );

  const encajesUsdM = curr.usdDepositEncajesUsdM ?? BASE_USD_ENCAJES_USD_M;
  const swapsUsdM = curr.activeSwapsUsdM ?? 1500;
  const grossUsdM =
    curr.grossReservesUsdM ?? Math.max(0, Math.round(curr.netReservesUsdM + encajesUsdM + swapsUsdM));

  const chartData = useMemo(() => {
    const mandatePoints = history.filter((h) => h.month >= init.month);
    const series = mandatePoints.length >= 4 ? mandatePoints : history;
    return series.slice(-24).map((s) => ({
      dateLabel: s.dateLabel,
      monthlyInflation: s.monthlyInflation,
      netReservesUsdM: s.netReservesUsdM,
      fxGap: s.fxGap,
    }));
  }, [history, init.month]);

  const markdownContent = useMemo(
    () =>
      buildTechnicalBulletinMarkdown({
        scenarioName,
        gameMode,
        initialState: init,
        currentState: curr,
        history,
        milestones,
        assessment,
      }),
    [scenarioName, gameMode, init, curr, history, milestones, assessment]
  );

  const verdictStatus =
    assessment.outcome === 'victory'
      ? { label: 'ESTABILIZACIÓN CUMPLIDA (VICTORIA)', tone: 'text-emerald-800 border-emerald-700 bg-emerald-50' }
      : assessment.outcome === 'ongoing'
        ? curr.netReservesUsdM < ENCAJE_ALERT_THRESHOLD_USD_M || curr.monthlyInflation >= 12
          ? { label: 'EMERGENCIA MONETARIA Y CAMBIARIA', tone: 'text-red-800 border-red-700 bg-red-50' }
          : curr.monthlyInflation < 3.0 && curr.netReservesUsdM > 0
            ? { label: 'SENDERO DE CONVERGENCIA ESTABLE', tone: 'text-emerald-800 border-emerald-700 bg-emerald-50' }
            : { label: 'TRANSICIÓN MACROECONÓMICA EN CURSO', tone: 'text-amber-900 border-amber-700 bg-amber-50' }
        : { label: assessment.title.toUpperCase(), tone: 'text-red-800 border-red-700 bg-red-50' };

  const handleDownloadMarkdown = () => {
    const blob = new Blob([markdownContent], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `boletin-tecnico-bcra-mes-${curr.month}.md`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setDownloadedFeedback(true);
    setTimeout(() => setDownloadedFeedback(false), 2500);
  };

  const handlePrintPdf = () => {
    window.print();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="technical-bulletin-title"
      data-testid="technical-bulletin-modal"
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex flex-col items-center justify-center p-2 sm:p-4 bcra-bulletin-overlay"
    >
      {/* Top Action Bar (hidden during print) */}
      <div className="no-print w-full max-w-4xl mb-2.5 px-4 py-2.5 bg-[#111621] border border-[#2A354A] rounded-lg flex flex-wrap items-center justify-between gap-2 shadow-xl">
        <div className="flex items-center gap-2 text-xs text-slate-200">
          <FileText className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
          <span className="font-semibold">Vista Previa · Boletín Técnico Oficial del BCRA</span>
          <span className="hidden sm:inline text-slate-500">·</span>
          <span className="hidden sm:inline font-mono text-[11px] text-slate-400">
            Formato A4 institucional
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleDownloadMarkdown}
            data-testid="bulletin-download-md"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#182132] hover:bg-[#223047] border border-[#30405A] text-xs font-medium text-slate-100 transition-colors cursor-pointer"
          >
            {downloadedFeedback ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                <span className="text-emerald-300">Descargado (.md)</span>
              </>
            ) : (
              <>
                <Download className="w-3.5 h-3.5 text-sky-400" aria-hidden="true" />
                <span>Descargar Markdown (.md)</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handlePrintPdf}
            data-testid="bulletin-print-pdf"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold transition-colors cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Imprimir / Guardar PDF</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar boletín técnico"
            data-testid="close-bulletin-btn"
            className="p-1.5 rounded text-slate-400 hover:text-slate-100 hover:bg-[#1B2435] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Institutional White/Paper Document Sheet */}
      <div
        data-testid="technical-bulletin-paper"
        className="bcra-bulletin-print-root w-full max-w-4xl max-h-[84vh] overflow-y-auto bg-white text-slate-900 rounded-lg shadow-2xl border border-slate-300 p-6 sm:p-10"
      >
        {/* Official BCRA Masthead */}
        <header className="pb-5 border-b-2 border-slate-900 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-[11px] font-mono font-semibold uppercase tracking-widest text-slate-600">
              <Landmark className="w-4 h-4 text-slate-900 shrink-0" aria-hidden="true" />
              <span>Banco Central de la República Argentina · Gerencia de Estudios Económicos</span>
            </div>
            <h1
              id="technical-bulletin-title"
              className="mt-1.5 font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-950"
            >
              Boletín Técnico Oficial de Gestión Monetaria
            </h1>
            <p className="mt-1 text-xs text-slate-600">
              Escenario: <strong className="text-slate-900">{scenarioName}</strong> · Régimen:{' '}
              <strong className="text-slate-900">{anchorLabel}</strong>
            </p>
          </div>

          <div className="text-left sm:text-right font-mono tabular-nums text-[11px] text-slate-700 space-y-0.5 shrink-0">
            <div className="font-semibold text-slate-950">
              Emisión: {curr.dateLabel} (Mes {curr.month}
              {gameMode === 'sandbox'
                ? ' · Sandbox'
                : ` / ${curr.mandateLengthMonths ? (curr.mandateStartMonth ?? 1) + curr.mandateLengthMonths - 1 : TOTAL_MANDATE_MONTHS}`}
              )
            </div>
            <div>
              Calificación Soberana:{' '}
              <strong className="text-slate-950">
                {rating.grade} ({rating.outlook})
              </strong>
            </div>
            <div>
              Costo Repo: <strong className="text-slate-950">{formatNumber(rating.repoAnnualRatePct, 1)}% USD</strong>
            </div>
          </div>
        </header>

        {/* Institutional Metadata Strip */}
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs border-b border-slate-200 pb-4">
          <div>
            <div className="text-[10px] font-mono uppercase tracking-wider text-slate-500">
              Ancla Nominal Vigente
            </div>
            <div className="font-semibold text-slate-900 mt-0.5">{anchorLabel}</div>
          </div>
          <div>
            <div className="text-[10px] font-mono uppercase tracking-wider text-slate-500">
              Ministro de Economía
            </div>
            <div className="font-semibold text-slate-900 mt-0.5">
              {curr.minister ? `${curr.minister.name} (${curr.minister.profileLabel})` : 'N/D'}
            </div>
          </div>
          <div>
            <div className="text-[10px] font-mono uppercase tracking-wider text-slate-500">
              Dictamen Técnico de Situación
            </div>
            <div
              className={`inline-block mt-0.5 px-2 py-0.5 text-[10px] font-mono font-bold border rounded-xs ${verdictStatus.tone}`}
            >
              {verdictStatus.label}
            </div>
          </div>
        </div>

        {/* Section 1: Summary KPI Table (Inicio vs. Mes Actual) */}
        <section className="mt-6">
          <h2 className="font-display text-sm font-bold uppercase tracking-wider text-slate-900 border-b border-slate-300 pb-1.5 mb-3">
            1. Resumen de Indicadores Clave (Inicio vs. Mes Actual)
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="bg-slate-100 border-y border-slate-300 text-slate-700">
                  <th className="py-2 px-3 text-left font-semibold">Indicador Macroeconómico</th>
                  <th className="py-2 px-3 text-right font-semibold">Inicio ({init.dateLabel})</th>
                  <th className="py-2 px-3 text-right font-semibold">Actual ({curr.dateLabel})</th>
                  <th className="py-2 px-3 text-right font-semibold">Variación Neta</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 font-mono tabular-nums">
                <tr>
                  <td className="py-2 px-3 font-sans text-slate-800">Inflación Mensual (IPC)</td>
                  <td className="py-2 px-3 text-right text-slate-600">{formatNumber(init.monthlyInflation, 1)}%</td>
                  <td className="py-2 px-3 text-right font-semibold text-slate-950">{formatNumber(curr.monthlyInflation, 1)}%</td>
                  <td
                    className={`py-2 px-3 text-right font-semibold ${
                      curr.monthlyInflation <= init.monthlyInflation ? 'text-emerald-700' : 'text-red-700'
                    }`}
                  >
                    {formatSignedDelta(curr.monthlyInflation - init.monthlyInflation, 1, ' pp')}
                  </td>
                </tr>
                <tr>
                  <td className="py-2 px-3 font-sans text-slate-800">Expectativa REM (3 Meses)</td>
                  <td className="py-2 px-3 text-right text-slate-600">{formatNumber(init.remInflation3m, 1)}%</td>
                  <td className="py-2 px-3 text-right font-semibold text-slate-950">{formatNumber(curr.remInflation3m, 1)}%</td>
                  <td
                    className={`py-2 px-3 text-right font-semibold ${
                      curr.remInflation3m <= init.remInflation3m ? 'text-emerald-700' : 'text-red-700'
                    }`}
                  >
                    {formatSignedDelta(curr.remInflation3m - init.remInflation3m, 1, ' pp')}
                  </td>
                </tr>
                <tr>
                  <td className="py-2 px-3 font-sans text-slate-800">Reservas Internacionales Netas Líquidas</td>
                  <td className="py-2 px-3 text-right text-slate-600">{formatUsdM(init.netReservesUsdM)}</td>
                  <td className="py-2 px-3 text-right font-semibold text-slate-950">{formatUsdM(curr.netReservesUsdM)}</td>
                  <td
                    className={`py-2 px-3 text-right font-semibold ${
                      curr.netReservesUsdM >= init.netReservesUsdM ? 'text-emerald-700' : 'text-red-700'
                    }`}
                  >
                    {formatSignedIntDelta(curr.netReservesUsdM - init.netReservesUsdM, 'USD ', 'M')}
                  </td>
                </tr>
                <tr>
                  <td className="py-2 px-3 font-sans text-slate-800">Reservas Internacionales Brutas</td>
                  <td className="py-2 px-3 text-right text-slate-600">{formatUsdM(init.grossReservesUsdM ?? 0)}</td>
                  <td className="py-2 px-3 text-right font-semibold text-slate-950">{formatUsdM(grossUsdM)}</td>
                  <td className="py-2 px-3 text-right text-slate-700">
                    {formatSignedIntDelta(grossUsdM - (init.grossReservesUsdM ?? 0), 'USD ', 'M')}
                  </td>
                </tr>
                <tr>
                  <td className="py-2 px-3 font-sans text-slate-800">Tipo de Cambio Oficial / Financiero (Brecha)</td>
                  <td className="py-2 px-3 text-right text-slate-600">
                    ${formatFx(init.officialFx)} / ${formatFx(init.financialFx)} ({formatNumber(init.fxGap, 1)}%)
                  </td>
                  <td className="py-2 px-3 text-right font-semibold text-slate-950">
                    ${formatFx(curr.officialFx)} / ${formatFx(curr.financialFx)} ({formatNumber(curr.fxGap, 1)}%)
                  </td>
                  <td
                    className={`py-2 px-3 text-right font-semibold ${
                      curr.fxGap <= init.fxGap ? 'text-emerald-700' : 'text-red-700'
                    }`}
                  >
                    {formatSignedDelta(curr.fxGap - init.fxGap, 1, ' pp')}
                  </td>
                </tr>
                <tr>
                  <td className="py-2 px-3 font-sans text-slate-800">ITCRM (Tipo de Cambio Real · Base 100)</td>
                  <td className="py-2 px-3 text-right text-slate-600">{formatNumber(init.itcrm, 1)}</td>
                  <td className="py-2 px-3 text-right font-semibold text-slate-950">{formatNumber(curr.itcrm, 1)}</td>
                  <td className="py-2 px-3 text-right text-slate-700">
                    {formatSignedDelta(curr.itcrm - init.itcrm, 1)}
                  </td>
                </tr>
                <tr>
                  <td className="py-2 px-3 font-sans text-slate-800">Actividad Económica (Base 100)</td>
                  <td className="py-2 px-3 text-right text-slate-600">{formatNumber(init.activityIndex, 1)}</td>
                  <td className="py-2 px-3 text-right font-semibold text-slate-950">{formatNumber(curr.activityIndex, 1)}</td>
                  <td
                    className={`py-2 px-3 text-right font-semibold ${
                      curr.activityIndex >= init.activityIndex ? 'text-emerald-700' : 'text-red-700'
                    }`}
                  >
                    {formatSignedDelta(curr.activityIndex - init.activityIndex, 1, ' pts')}
                  </td>
                </tr>
                <tr>
                  <td className="py-2 px-3 font-sans text-slate-800">Credibilidad Institucional BCRA</td>
                  <td className="py-2 px-3 text-right text-slate-600">{init.credibility}%</td>
                  <td className="py-2 px-3 text-right font-semibold text-slate-950">{curr.credibility}%</td>
                  <td
                    className={`py-2 px-3 text-right font-semibold ${
                      curr.credibility >= init.credibility ? 'text-emerald-700' : 'text-red-700'
                    }`}
                  >
                    {formatSignedIntDelta(curr.credibility - init.credibility, '', ' pts')}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* Section 2: Historical Evolution Chart (Inflación, Reservas, Brecha) */}
        <section className="mt-7 break-inside-avoid">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-300 pb-1.5 mb-3">
            <h2 className="font-display text-sm font-bold uppercase tracking-wider text-slate-900">
              2. Evolución Histórica del Mandato (Inflación, Reservas Netas y Brecha)
            </h2>
            <div className="flex items-center gap-3 text-[11px] font-mono">
              <span className="text-red-700 font-semibold">― IPC M/M (%)</span>
              <span className="text-amber-700 font-semibold">┄ Brecha (%)</span>
              <span className="text-emerald-700 font-semibold">― Reservas Netas (USD M)</span>
            </div>
          </div>

          <div
            data-testid="bulletin-evolution-chart"
            className="h-[220px] w-full bg-slate-50 border border-slate-200 rounded p-2"
          >
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={chartData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid stroke="#CBD5E1" strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="dateLabel"
                  tick={{ fill: '#334155', fontSize: 10, fontFamily: 'JetBrains Mono' }}
                  axisLine={{ stroke: '#94A3B8' }}
                  tickLine={false}
                />
                <YAxis
                  yAxisId="left"
                  tick={{ fill: '#B91C1C', fontSize: 10, fontFamily: 'JetBrains Mono' }}
                  axisLine={false}
                  tickLine={false}
                  unit="%"
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  tick={{ fill: '#047857', fontSize: 10, fontFamily: 'JetBrains Mono' }}
                  axisLine={false}
                  tickLine={false}
                  width={48}
                  tickFormatter={(v) => (Number(v) === 0 ? '0' : `${(Number(v) / 1000).toFixed(1)}k`)}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#CBD5E1',
                    color: '#0F172A',
                    fontSize: '11px',
                    fontFamily: 'JetBrains Mono',
                  }}
                />
                <ReferenceLine yAxisId="right" y={0} stroke="#64748B" strokeDasharray="3 3" />
                <Line
                  yAxisId="left"
                  type="monotone"
                  dataKey="monthlyInflation"
                  name="Inflación M/M (%)"
                  stroke="#B91C1C"
                  strokeWidth={2}
                  dot={{ r: 2.5, fill: '#B91C1C' }}
                  isAnimationActive={false}
                />
                <Line
                  yAxisId="left"
                  type="monotone"
                  dataKey="fxGap"
                  name="Brecha Cambiaria (%)"
                  stroke="#B45309"
                  strokeDasharray="4 3"
                  strokeWidth={1.75}
                  dot={false}
                  isAnimationActive={false}
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="netReservesUsdM"
                  name="Reservas Netas (USD M)"
                  stroke="#047857"
                  strokeWidth={2}
                  dot={{ r: 2.5, fill: '#047857' }}
                  isAnimationActive={false}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Section 3: Balance Sheet Breakdown (Activo vs. Pasivo) + 6M Maturity Wall */}
        <section className="mt-7 break-inside-avoid">
          <h2 className="font-display text-sm font-bold uppercase tracking-wider text-slate-900 border-b border-slate-300 pb-1.5 mb-3">
            3. Desglose de Hoja de Balance (Activo vs. Pasivo) y Perfil de Vencimientos (6M)
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            {/* Activo */}
            <div className="border border-slate-300 rounded p-3.5 bg-slate-50/70">
              <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-slate-700 border-b border-slate-200 pb-1.5 mb-2">
                Activo · Posición en Divisas
              </div>
              <dl className="space-y-1.5 font-mono tabular-nums">
                <div className="flex justify-between">
                  <dt className="font-sans text-slate-700">Reservas Brutas Totales</dt>
                  <dd className="font-semibold text-slate-950">{formatUsdM(grossUsdM)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="font-sans text-slate-700">Reservas Netas Líquidas</dt>
                  <dd
                    className={`font-semibold ${
                      curr.netReservesUsdM >= 0 ? 'text-emerald-800' : 'text-red-700'
                    }`}
                  >
                    {formatUsdM(curr.netReservesUsdM)}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="font-sans text-slate-600">Encajes Depósitos Privados USD</dt>
                  <dd className="text-slate-800">{formatUsdM(encajesUsdM)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="font-sans text-slate-600">Swaps / Líneas Activadas</dt>
                  <dd className="text-slate-800">{formatUsdM(swapsUsdM)}</dd>
                </div>
              </dl>
            </div>

            {/* Pasivo */}
            <div className="border border-slate-300 rounded p-3.5 bg-slate-50/70">
              <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-slate-700 border-b border-slate-200 pb-1.5 mb-2">
                Pasivo · Agregados Monetarios y Deuda Remunerada
              </div>
              <dl className="space-y-1.5 font-mono tabular-nums">
                <div className="flex justify-between">
                  <dt className="font-sans text-slate-700">Base Monetaria</dt>
                  <dd className="font-semibold text-slate-950">${formatNumber(curr.monetaryBaseTrn, 2)} B</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="font-sans text-slate-700">Pasivos Remunerados (Letras/Pases)</dt>
                  <dd className="font-semibold text-slate-950">${formatNumber(curr.remuneratedLiabilitiesTrn, 2)} B</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="font-sans text-slate-700">Stock Monetario Amplio</dt>
                  <dd className="font-semibold text-slate-950">${formatNumber(curr.totalMonetaryStockTrn, 2)} B</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="font-sans text-slate-600">Deuda Indexada LP (Canje)</dt>
                  <dd className="text-slate-800">
                    {wall.indexedLongTermDebtTrn > 0.05
                      ? `$${formatNumber(wall.indexedLongTermDebtTrn, 2)} B (${
                          wall.indexedType === 'dollar-linked' ? 'DL' : 'CER'
                        })`
                      : 'Sin emisión'}
                  </dd>
                </div>
              </dl>
            </div>
          </div>

          {/* 6M Maturity Wall Table */}
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-[11px] border-collapse font-mono tabular-nums">
              <thead>
                <tr className="bg-slate-100 border-y border-slate-300 text-slate-700">
                  <th className="py-1.5 px-3 text-left font-sans font-semibold">Vencimientos 6M</th>
                  {wallSummary.buckets.map((b) => (
                    <th key={b.label} className="py-1.5 px-2 text-right font-semibold">
                      {b.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr className="border-b border-slate-200">
                  <td className="py-1.5 px-3 font-sans text-slate-700">Monto ($ Billones)</td>
                  {wallSummary.buckets.map((b) => (
                    <td key={b.label} className="py-1.5 px-2 text-right text-slate-900">
                      ${formatNumber(b.amountTrn, 2)}B
                    </td>
                  ))}
                </tr>
                <tr className="border-b border-slate-200">
                  <td className="py-1.5 px-3 font-sans text-slate-700">Participación (%)</td>
                  {wallSummary.buckets.map((b) => (
                    <td
                      key={b.label}
                      className={`py-1.5 px-2 text-right font-semibold ${
                        b.isWall ? 'text-red-700 bg-red-50' : 'text-slate-800'
                      }`}
                    >
                      {formatNumber(b.sharePct, 1)}%
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* Section 4: Chronology of Key Milestones & Technical Verdict */}
        <section className="mt-7">
          <h2 className="font-display text-sm font-bold uppercase tracking-wider text-slate-900 border-b border-slate-300 pb-1.5 mb-3">
            4. Cronología de Hitos y Dictamen Técnico Final
          </h2>

          {milestones.length === 0 ? (
            <p className="text-xs text-slate-600 italic">
              No se registran hitos extraordinarios hasta el cierre del presente período.
            </p>
          ) : (
            <ol className="space-y-2 text-xs">
              {milestones.map((m) => (
                <li
                  key={m.id}
                  className="pl-3 border-l-2 border-slate-400 py-0.5"
                >
                  <div className="flex flex-wrap items-baseline gap-2">
                    <span className="font-mono text-[11px] font-semibold text-slate-700">
                      Mes {m.month} ({m.dateLabel})
                    </span>
                    <span className="font-semibold text-slate-950">{m.title}</span>
                  </div>
                  <p className="text-slate-700 leading-snug mt-0.5">{m.detail}</p>
                </li>
              ))}
            </ol>
          )}

          <div className="mt-5 p-4 border border-slate-300 bg-slate-50 rounded">
            <div className="text-[10px] font-mono uppercase tracking-wider text-slate-500">
              Conclusión Institucional · Perfil de Gestión Observado
            </div>
            <div className="mt-1 font-display text-base font-bold text-slate-950">
              {assessment.historicalStyle}
            </div>
            <p className="mt-1 text-xs text-slate-700 leading-relaxed">
              {assessment.historicalDescription}
            </p>
          </div>
        </section>

        <footer className="mt-6 pt-3 border-t border-slate-200 flex items-center justify-between text-[10px] font-mono text-slate-500">
          <span>BCRA Simulator · Sala de Situación del Directorio</span>
          <span>Boletín Técnico Oficial · Documento Exportable</span>
        </footer>
      </div>
    </div>
  );
}
