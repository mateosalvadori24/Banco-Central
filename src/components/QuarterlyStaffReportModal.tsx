import {
  AlertTriangle,
  Banknote,
  Building2,
  CheckCircle2,
  FileText,
  Globe2,
  ShieldAlert,
  TrendingDown,
  TrendingUp,
  X,
} from 'lucide-react';
import { formatNumber, formatUsdM } from '../utils/formatters';
import type { QuarterlyStaffReportData } from '../utils/visualEnhancements';
import { MacroTooltip } from './MacroTooltip';

interface QuarterlyStaffReportModalProps {
  report: QuarterlyStaffReportData;
  isNewReview: boolean;
  onClose: () => void;
}

export function QuarterlyStaffReportModal({
  report,
  isNewReview,
  onClose,
}: QuarterlyStaffReportModalProps) {
  const isApproved = report.stamp === 'APROBADO';
  const isWatch = report.stamp === 'EN OBSERVACIÓN';

  const headerAccent = isApproved
    ? 'border-emerald-500/40 bg-emerald-950/20'
    : isWatch
      ? 'border-amber-500/45 bg-amber-950/20'
      : 'border-red-500/50 bg-red-950/25';

  const stampStyles = isApproved
    ? 'border-emerald-400/85 bg-emerald-950/65 text-emerald-300 shadow-[0_0_20px_rgba(16,185,129,0.2)]'
    : isWatch
      ? 'border-amber-400/85 bg-amber-950/65 text-amber-300 shadow-[0_0_20px_rgba(245,158,11,0.18)]'
      : 'border-red-400/90 bg-red-950/70 text-red-200 shadow-[0_0_22px_rgba(239,68,68,0.25)]';

  const StampIcon = isApproved ? CheckCircle2 : isWatch ? AlertTriangle : ShieldAlert;

  const reservesBarColor = report.reservesMetric.met
    ? 'bg-emerald-500'
    : report.reservesMetric.progressPct >= 55
      ? 'bg-amber-500'
      : 'bg-red-500';

  const emissionBarColor = report.emissionMetric.met
    ? 'bg-emerald-500'
    : report.emissionMetric.emissionMonths === 1
      ? 'bg-amber-500'
      : 'bg-red-500';

  const embiImproved = report.countryRiskDeltaBps < 0;
  const embiWorsened = report.countryRiskDeltaBps > 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="quarterly-staff-report-title"
      data-testid="quarterly-staff-report-modal"
      className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 no-print"
    >
      <div className="bg-[#101622] border border-[#2B374C] rounded-md shadow-2xl max-w-2xl w-full max-h-[92vh] flex flex-col overflow-hidden">
        {/* Institutional Header + Visual Rubber Stamp */}
        <div className={`px-5 py-3 border-b flex items-start justify-between gap-3 shrink-0 ${headerAccent}`}>
          <div className="space-y-0.5 min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[10px] font-mono uppercase tracking-wider text-slate-400">
              <span className="inline-flex items-center gap-1 text-sky-300 font-semibold whitespace-nowrap">
                <Globe2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Staff Report · Q{report.quarterNumber}</span>
              </span>
              <span className="text-slate-600" aria-hidden="true">·</span>
              <span className="whitespace-nowrap">{report.reportCode}</span>
              {isNewReview && (
                <>
                  <span className="text-slate-600" aria-hidden="true">·</span>
                  <span className="text-amber-300 font-semibold whitespace-nowrap">Nuevo Cierre</span>
                </>
              )}
            </div>
            <h2
              id="quarterly-staff-report-title"
              className="font-display text-base font-semibold text-slate-50 leading-snug"
            >
              Informe Técnico Trimestral · FMI &amp; Calificadoras
            </h2>
            <p className="text-xs text-slate-300 truncate">
              {report.programLabel} · Cierre {report.dateLabel} (Mes {report.month})
            </p>
          </div>

          {/* Official Institutional Rubber Stamp */}
          <div className="flex items-start gap-2 shrink-0">
            <div
              data-testid="staff-report-stamp"
              data-stamp={report.stamp}
              className={`-rotate-2 px-3 py-1.5 rounded border-2 border-dashed font-mono uppercase tracking-wider text-[11px] font-extrabold flex items-center gap-1.5 select-none whitespace-nowrap ${stampStyles}`}
            >
              <StampIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{report.stamp}</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar informe técnico trimestral"
              className="p-1.5 rounded bg-[#151D2B] hover:bg-[#1E283B] border border-[#2A364B] text-slate-400 hover:text-slate-100 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="p-4 space-y-3 overflow-y-auto flex-1">
          {/* Stamp verdict sub-banner */}
          <div className="px-3 py-1.5 rounded bg-[#0C111A] border border-[#1E2738] text-xs text-slate-300 flex items-center justify-between gap-3">
            <span>{report.stampSubtitle}</span>
            <MacroTooltip tooltipKey="quarterlyStaffReport" preferredPlacement="bottom">
              <span className="text-[11px] font-mono text-slate-400 whitespace-nowrap">
                Criterios
              </span>
            </MacroTooltip>
          </div>

          {/* Quantitative Performance Criteria: Meta vs. Real Progress Bars */}
          <div className="space-y-2.5">
            <h3 className="text-[11px] font-mono uppercase tracking-wider text-slate-400 font-semibold">
              Criterios Cuantitativos del Trimestre (Meta vs. Resultado Real)
            </h3>

            {/* 1. Net Reserves Target vs Actual */}
            <div
              data-testid="staff-report-reserves-metric"
              className="p-3 rounded-md bg-[#0E131D] border border-[#222C3E] space-y-1.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Banknote className="w-4 h-4 text-sky-400 shrink-0" aria-hidden="true" />
                  <span className="text-xs font-semibold text-slate-100">
                    Reservas Internacionales Netas
                  </span>
                </div>
                <span
                  className={`px-2 py-0.5 rounded font-mono text-[10.5px] font-semibold ${
                    report.reservesMetric.met
                      ? 'bg-emerald-950/60 border border-emerald-500/45 text-emerald-300'
                      : 'bg-red-950/60 border border-red-500/45 text-red-300'
                  }`}
                >
                  {report.reservesMetric.met
                    ? `Meta cumplida (+${formatUsdM(report.reservesMetric.deltaVsTargetUsdM)})`
                    : `Desvío ${formatUsdM(report.reservesMetric.deltaVsTargetUsdM)}`}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 font-mono tabular-nums text-xs">
                <div>
                  <div className="text-[10px] font-sans text-slate-400">Resultado Real</div>
                  <div className="font-semibold text-slate-100">
                    {formatUsdM(report.reservesMetric.actualUsdM)}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-sans text-slate-400">Meta Acordada</div>
                  <div className="font-semibold text-sky-300">
                    {formatUsdM(report.reservesMetric.targetUsdM)}
                  </div>
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <div className="text-[10px] font-sans text-slate-400">Variación Q{report.quarterNumber}</div>
                  <div
                    className={`font-semibold ${
                      report.reservesMetric.quarterlyGainUsdM >= 0
                        ? 'text-emerald-400'
                        : 'text-red-400'
                    }`}
                  >
                    {report.reservesMetric.quarterlyGainUsdM >= 0 ? '+' : ''}
                    {formatUsdM(report.reservesMetric.quarterlyGainUsdM)}
                  </div>
                </div>
              </div>

              <div className="space-y-1">
                <div className="h-2 w-full rounded-xs bg-[#1A2232] overflow-hidden">
                  <div
                    data-testid="staff-report-reserves-bar"
                    className={`h-full transition-all duration-300 ${reservesBarColor}`}
                    style={{ width: `${Math.max(4, report.reservesMetric.progressPct)}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[10px] font-mono tabular-nums text-slate-400">
                  <span>Inicio trimestre: {formatUsdM(report.reservesMetric.quarterStartUsdM)}</span>
                  <span className="text-slate-200 font-semibold">
                    Cumplimiento: {report.reservesMetric.progressPct}%
                  </span>
                </div>
              </div>
            </div>

            {/* 2. Treasury Fiscal Emission Target vs Actual */}
            <div
              data-testid="staff-report-emission-metric"
              className="p-3 rounded-md bg-[#0E131D] border border-[#222C3E] space-y-1.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
                  <span className="text-xs font-semibold text-slate-100">
                    Emisión Monetaria al Tesoro (Financiamiento Fiscal)
                  </span>
                </div>
                <span
                  className={`px-2 py-0.5 rounded font-mono text-[10.5px] font-semibold ${
                    report.emissionMetric.met
                      ? 'bg-emerald-950/60 border border-emerald-500/45 text-emerald-300'
                      : 'bg-red-950/60 border border-red-500/45 text-red-300'
                  }`}
                >
                  {report.emissionMetric.met
                    ? 'Emisión cero cumplida'
                    : `Incumplida (${report.emissionMetric.emissionMonths} ${
                        report.emissionMetric.emissionMonths === 1 ? 'mes' : 'meses'
                      })`}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 font-mono tabular-nums text-xs">
                <div>
                  <div className="text-[10px] font-sans text-slate-400">Emisión Real Acumulada</div>
                  <div
                    className={`font-semibold ${
                      report.emissionMetric.met ? 'text-emerald-400' : 'text-red-400'
                    }`}
                  >
                    ${formatNumber(report.emissionMetric.actualTrn, 2)} B
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-sans text-slate-400">Tope Acordado</div>
                  <div className="font-semibold text-sky-300">$0,00 B (Cero emisión)</div>
                </div>
              </div>

              <div className="space-y-1">
                <div className="h-2 w-full rounded-xs bg-[#1A2232] overflow-hidden">
                  <div
                    data-testid="staff-report-emission-bar"
                    className={`h-full transition-all duration-300 ${emissionBarColor}`}
                    style={{ width: `${Math.max(4, report.emissionMetric.compliancePct)}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[10px] font-mono tabular-nums text-slate-400">
                  <span>
                    Meses con asistencia al Tesoro: {report.emissionMetric.emissionMonths} / 3
                  </span>
                  <span className="text-slate-200 font-semibold">
                    Disciplina fiscal: {report.emissionMetric.compliancePct}%
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Market & Disbursement Impact Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 font-mono tabular-nums">
            <div
              data-testid="staff-report-embi"
              className="p-2.5 rounded-md bg-[#0E131D] border border-[#222C3E]"
            >
              <div className="text-[10px] font-sans text-slate-400">Riesgo País (EMBI+)</div>
              <div className="mt-1 flex items-baseline justify-between gap-2">
                <span className="text-base font-bold text-slate-100">
                  {report.countryRiskBps.toLocaleString('es-AR')} pb
                </span>
                <span
                  className={`inline-flex items-center gap-0.5 text-[11px] font-semibold ${
                    embiImproved
                      ? 'text-emerald-400'
                      : embiWorsened
                        ? 'text-red-400'
                        : 'text-slate-400'
                  }`}
                >
                  {embiImproved ? (
                    <TrendingDown className="w-3 h-3" aria-hidden="true" />
                  ) : embiWorsened ? (
                    <TrendingUp className="w-3 h-3" aria-hidden="true" />
                  ) : null}
                  <span>
                    {report.countryRiskDeltaBps > 0 ? '+' : ''}
                    {report.countryRiskDeltaBps} pb
                  </span>
                </span>
              </div>
              <div className="text-[10px] font-sans text-slate-500 mt-0.5">
                Variación trimestral soberana
              </div>
            </div>

            <div
              data-testid="staff-report-disbursement"
              className="p-2.5 rounded-md bg-[#0E131D] border border-[#222C3E]"
            >
              <div className="text-[10px] font-sans text-slate-400">Desembolsos FMI</div>
              <div
                className={`mt-1 text-base font-bold ${
                  report.disbursementUsdM > 0 ? 'text-emerald-400' : 'text-slate-300'
                }`}
              >
                {report.disbursementUsdM > 0
                  ? `+${formatUsdM(report.disbursementUsdM)}`
                  : 'USD 0M'}
              </div>
              <div className="text-[10px] font-sans text-slate-400 mt-0.5 leading-snug">
                {report.disbursementStatus}
              </div>
            </div>

            <div className="p-2.5 rounded-md bg-[#0E131D] border border-[#222C3E]">
              <div className="text-[10px] font-sans text-slate-400">Calificación &amp; Ancla</div>
              <div className="mt-1 flex items-baseline gap-1.5">
                <span className="text-base font-bold text-slate-100">{report.creditGrade}</span>
                <span className="text-[11px] font-sans text-slate-400">
                  ({report.creditOutlook})
                </span>
              </div>
              <div className="text-[10px] font-sans text-slate-400 mt-0.5">
                Credib. {report.credibility}% · IPC {formatNumber(report.monthlyInflation, 1)}%
              </div>
            </div>
          </div>

          {/* Executive Technical Note */}
          <div className="p-3 rounded-md bg-[#0B1019] border border-[#1E2738] space-y-1">
            <div className="flex items-center gap-1.5 text-[10.5px] font-mono uppercase tracking-wider text-slate-400">
              <FileText className="w-3.5 h-3.5 text-amber-400 shrink-0" aria-hidden="true" />
              <span>Síntesis de la Misión Técnica</span>
            </div>
            <p className="text-xs text-slate-200 leading-relaxed">{report.executiveSummary}</p>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-[#222B3B] bg-[#0D121B] flex items-center justify-between gap-3 shrink-0">
          <span className="text-[11px] font-mono text-slate-500">
            Próxima revisión trimestral: Mes {report.month + 3}
          </span>
          <button
            type="button"
            onClick={onClose}
            data-testid="close-staff-report-btn"
            className="px-4 py-2 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
          >
            Tomar Nota y Continuar
          </button>
        </div>
      </div>
    </div>
  );
}
