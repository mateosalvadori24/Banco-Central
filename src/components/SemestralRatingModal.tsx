import {
  ArrowDownRight,
  ArrowUpRight,
  Building2,
  Minus,
  ShieldAlert,
  TrendingDown,
  TrendingUp,
  X,
} from 'lucide-react';
import { CREDIT_RATING_META, CREDIT_RATING_SCALE } from '../engine/macroEngine';
import { mapGradeToThreeAgencies } from '../engine/finalExpansionEngine';
import type {
  CreditRatingState,
  GeopoliticsGlobalState,
  SemestralRatingReport,
} from '../simulation/types';
import { formatNumber, formatSignedDelta, formatSignedIntDelta } from '../utils/formatters';
import { MacroTooltip } from './MacroTooltip';

interface SemestralRatingModalProps {
  report: SemestralRatingReport | null;
  currentRating: CreditRatingState;
  currentMonth: number;
  geopolitics?: GeopoliticsGlobalState;
  isNewReview?: boolean;
  onClose: () => void;
}

export function SemestralRatingModal({
  report,
  currentRating,
  currentMonth,
  geopolitics,
  isNewReview = false,
  onClose,
}: SemestralRatingModalProps) {
  const activeGrade = report ? report.newRating : currentRating.grade;
  const activeOutlook = report ? report.newOutlook : currentRating.outlook;
  const activeRepoRate = report ? report.repoAnnualRatePct : currentRating.repoAnnualRatePct;
  const activeRollover = report ? report.rolloverBonusPp : currentRating.rolloverBonusPp;
  const nextReviewMonth = Math.ceil((currentMonth + 0.01) / 6) * 6;

  const actionMeta = (() => {
    if (!report) {
      return {
        label: 'CALIFICACIÓN VIGENTE',
        toneClass: 'text-sky-300 border-sky-500/40 bg-sky-950/30',
        Icon: Building2,
      };
    }
    if (report.action === 'upgrade') {
      return {
        label: 'UPGRADE CREDITICIO',
        toneClass: 'text-emerald-300 border-emerald-500/50 bg-emerald-950/35',
        Icon: TrendingUp,
      };
    }
    if (report.action === 'downgrade') {
      return {
        label: 'DOWNGRADE CREDITICIO',
        toneClass: 'text-red-300 border-red-500/55 bg-red-950/40',
        Icon: TrendingDown,
      };
    }
    if (report.action === 'outlook-negative') {
      return {
        label: 'REVISIÓN A PERSPECTIVA NEGATIVA',
        toneClass: 'text-amber-300 border-amber-500/55 bg-amber-950/35',
        Icon: ShieldAlert,
      };
    }
    return {
      label: 'CALIFICACIÓN RATIFICADA',
      toneClass: 'text-slate-200 border-slate-500/40 bg-[#151C2A]',
      Icon: Minus,
    };
  })();

  const ActionIcon = actionMeta.Icon;

  const criteriaList = report
    ? [
        report.criteriaBreakdown.reservesTrajectory,
        report.criteriaBreakdown.nominalAnchorCompliance,
        report.criteriaBreakdown.bcraIndependence,
        report.criteriaBreakdown.fxGapStability,
      ]
    : [];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="semestral-rating-modal-title"
      data-testid="semestral-rating-modal"
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4 no-print"
    >
      <div className="bg-[#0E131D] border border-[#2A354A] rounded-lg max-w-3xl w-full p-4 sm:p-5 shadow-2xl max-h-[94vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 pb-3 border-b border-[#1E2636]">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-amber-400 mb-1">
              <Building2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>
                {report
                  ? `REVISIÓN SEMESTRAL DE CALIFICADORAS · MES ${report.month} (${report.dateLabel})`
                  : `PERFIL CREDITICIO SOBERANO · PRÓXIMA REVISIÓN MES ${nextReviewMonth}`}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <h2
                id="semestral-rating-modal-title"
                className="font-display text-xl font-semibold text-slate-50 tracking-tight"
              >
                Informe de Calificadoras de Riesgo y Bancos de Inversión
              </h2>
              <MacroTooltip tooltipKey="creditRating" preferredPlacement="bottom" showIcon>
                <span className="sr-only">Explicación de la calificación crediticia soberana</span>
              </MacroTooltip>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar informe de calificadoras"
            data-testid="close-rating-modal-btn"
            className="p-1.5 rounded text-slate-400 hover:text-slate-100 hover:bg-[#1B2435] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Rating Decision Hero Card */}
        <div className={`mt-3 p-3.5 rounded-md border ${actionMeta.toneClass}`}>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 text-[11px] font-mono font-semibold uppercase tracking-wider">
                <ActionIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span data-testid="rating-action-label">{actionMeta.label}</span>
              </div>
              <div className="mt-1.5 flex items-baseline gap-3 font-mono tabular-nums">
                {report && report.previousRating !== report.newRating ? (
                  <span className="text-lg text-slate-400 line-through">
                    {report.previousRating}
                  </span>
                ) : null}
                <span
                  data-testid="rating-modal-grade"
                  className="text-3xl font-bold text-slate-50"
                >
                  {activeGrade}
                </span>
                <span className="text-xs font-sans text-slate-300">
                  Perspectiva{' '}
                  <strong
                    className={
                      activeOutlook === 'Positiva'
                        ? 'text-emerald-300'
                        : activeOutlook === 'Negativa'
                          ? 'text-red-300'
                          : 'text-slate-100'
                    }
                  >
                    {activeOutlook}
                  </strong>
                </span>
              </div>
              <div className="mt-1 text-xs text-slate-300">
                {CREDIT_RATING_META[activeGrade].label}
              </div>
            </div>

            {/* Quantitative Impact Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 font-mono tabular-nums text-[11px]">
              <div className="px-3 py-2 rounded bg-[#0B0E14]/80 border border-[#222B3B]">
                <div className="text-[10px] font-sans text-slate-400">Costo Repo USD</div>
                <div className="text-sm font-semibold text-slate-100 mt-0.5">
                  {formatNumber(activeRepoRate, 1)}% TNA
                </div>
              </div>
              <div className="px-3 py-2 rounded bg-[#0B0E14]/80 border border-[#222B3B]">
                <div className="text-[10px] font-sans text-slate-400">Rollover Letras</div>
                <div
                  className={`text-sm font-semibold mt-0.5 ${
                    activeRollover > 0
                      ? 'text-emerald-400'
                      : activeRollover < 0
                        ? 'text-red-400'
                        : 'text-slate-200'
                  }`}
                >
                  {formatSignedIntDelta(activeRollover, '', ' pp')}
                </div>
              </div>
              {report && (
                <div className="px-3 py-2 rounded bg-[#0B0E14]/80 border border-[#222B3B] col-span-2 sm:col-span-1">
                  <div className="text-[10px] font-sans text-slate-400">Impacto Inmediato</div>
                  <div className="text-xs font-semibold mt-0.5 flex items-center gap-2">
                    <span
                      className={
                        report.credibilityDelta > 0
                          ? 'text-emerald-400'
                          : report.credibilityDelta < 0
                            ? 'text-red-400'
                            : 'text-slate-300'
                      }
                    >
                      Cred {formatSignedIntDelta(report.credibilityDelta)}
                    </span>
                    {report.fxGapDelta !== 0 && (
                      <span
                        className={
                          report.fxGapDelta < 0 ? 'text-emerald-400' : 'text-red-400'
                        }
                      >
                        Brecha {formatSignedDelta(report.fxGapDelta, 1, ' pp')}
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {report && (
            <p className="mt-3 pt-2.5 border-t border-white/10 text-xs text-slate-200 leading-relaxed">
              {report.headline}
            </p>
          )}
        </div>

        {/* Sovereign Scale Strip (D -> BB+) */}
        <div className="mt-3">
          <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-slate-400 mb-1">
            <span>Escala Soberana (D → BB+)</span>
            <span>Puntaje técnico: {report ? report.compositeScore : currentRating.score}/100</span>
          </div>
          <div className="grid grid-cols-7 gap-1.5 font-mono tabular-nums text-xs">
            {CREDIT_RATING_SCALE.map((grade) => {
              const isCurrent = grade === activeGrade;
              const isPrev = Boolean(report && report.previousRating === grade && grade !== activeGrade);
              return (
                <div
                  key={grade}
                  className={`py-1 px-1 rounded text-center border transition-colors ${
                    isCurrent
                      ? 'bg-amber-500/20 border-amber-400 text-amber-200 font-bold'
                      : isPrev
                        ? 'bg-[#171F2E] border-slate-500 text-slate-300'
                        : 'bg-[#111621] border-[#1E2636] text-slate-500'
                  }`}
                >
                  {grade}
                </div>
              );
            })}
          </div>
        </div>

        {/* 3-Agency Breakdown (Moody's, S&P, Fitch) + MSCI Status */}
        {(() => {
          const agencies =
            geopolitics?.agencies ??
            mapGradeToThreeAgencies(activeGrade, Boolean(geopolitics?.selectiveDefaultActive));
          const msciStatus = geopolitics?.msciStatus ?? 'frontera';
          const msciText =
            msciStatus === 'emergente'
              ? 'Mercado Emergente'
              : msciStatus === 'frontera'
                ? 'Mercado de Frontera'
                : 'Standalone';
          return (
            <div
              data-testid="rating-modal-three-agencies"
              className="mt-3 p-2.5 rounded-md bg-[#111621] border border-[#222B3B] flex flex-wrap items-center justify-between gap-2 text-xs font-mono tabular-nums"
            >
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-slate-400">
                  Moody&apos;s: <strong className="text-slate-100">{agencies.moodys}</strong>
                </span>
                <span className="text-slate-400">
                  S&amp;P: <strong className="text-slate-100">{agencies.sp}</strong>
                </span>
                <span className="text-slate-400">
                  Fitch: <strong className="text-slate-100">{agencies.fitch}</strong>
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span
                  className={
                    msciStatus === 'emergente'
                      ? 'text-emerald-300 font-semibold'
                      : msciStatus === 'frontera'
                        ? 'text-amber-300 font-semibold'
                        : 'text-slate-300'
                  }
                >
                  MSCI: {msciText}
                </span>
                {geopolitics?.selectiveDefaultActive && (
                  <span className="text-red-400 font-semibold">· SD (Líneas cerradas)</span>
                )}
              </div>
            </div>
          );
        })()}

        {/* Evaluation Criteria Breakdown (when a semestral report exists) */}
        {report ? (
          <>
            <section className="mt-3.5">
              <h3 className="text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-2">
                Criterios Evaluados en el Semestre (Base 25 pts c/u)
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {criteriaList.map((crit) => {
                  const pct = Math.round((crit.score / 25) * 100);
                  const barTone =
                    crit.score >= 18
                      ? 'bg-emerald-500'
                      : crit.score >= 11
                        ? 'bg-amber-400'
                        : 'bg-red-500';
                  return (
                    <div
                      key={crit.label}
                      className="p-2.5 rounded-md bg-[#111621] border border-[#222B3B]"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-medium text-slate-100">{crit.label}</span>
                        <span className="font-mono tabular-nums font-semibold text-amber-300">
                          {crit.score}/25
                        </span>
                      </div>
                      <div className="mt-1 h-1.5 w-full bg-[#0B0E14] rounded-xs overflow-hidden">
                        <div className={`h-full ${barTone}`} style={{ width: `${pct}%` }} />
                      </div>
                      <p className="mt-1 text-[11px] text-slate-400 leading-snug">
                        {crit.detail}
                      </p>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Institutional Commentaries: S&P / Moody's, JP Morgan, Consultora Macro Local */}
            <section className="mt-3.5" data-testid="rating-agency-commentaries">
              <h3 className="text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-2">
                Reportes de Calificadoras y Research de Mercado
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                {report.agencyCommentaries.map((item) => (
                  <article
                    key={item.agency}
                    className="p-3 rounded-md bg-[#111621] border border-[#222B3B] flex flex-col justify-between gap-1.5"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display text-sm font-semibold text-slate-100">
                          {item.agency}
                        </span>
                        {item.stance === 'positive' ? (
                          <ArrowUpRight className="w-4 h-4 text-emerald-400 shrink-0" aria-label="Postura positiva" />
                        ) : item.stance === 'negative' ? (
                          <ArrowDownRight className="w-4 h-4 text-red-400 shrink-0" aria-label="Postura negativa" />
                        ) : (
                          <Minus className="w-4 h-4 text-slate-400 shrink-0" aria-label="Postura neutral" />
                        )}
                      </div>
                      <div className="text-[10px] font-mono text-slate-400 mt-0.5">
                        {item.role}
                      </div>
                      <p className="mt-1.5 text-[11px] text-slate-200 leading-relaxed">
                        &ldquo;{item.comment}&rdquo;
                      </p>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          </>
        ) : (
          <div className="mt-5 p-4 rounded-md bg-[#111621] border border-[#222B3B] text-xs text-slate-300 leading-relaxed space-y-2">
            <p>
              Las calificadoras internacionales (<strong className="text-slate-100">S&amp;P / Moody&apos;s</strong>), la banca de inversión (<strong className="text-slate-100">JP Morgan</strong>) y la <strong className="text-slate-100">Consultora Macro Local</strong> publican una revisión formal cada 6 meses (Meses 6, 12, 18, 24, 30, 36, 42 y 48).
            </p>
            <p className="text-slate-400">
              Evaluarán tu trayectoria de reservas netas, el cumplimiento del ancla nominal elegida, la independencia del BCRA (cero emisión fiscal) y la compresión de la brecha cambiaria. Un <span className="text-emerald-400 font-medium">Upgrade</span> abarata líneas Repo, mejora la renovación de Letras y suma +4 pts de Credibilidad.
            </p>
          </div>
        )}

        {/* Footer */}
        <div className="mt-3.5 pt-3 border-t border-[#1E2636] flex items-center justify-between gap-3">
          <span className="text-[11px] font-mono text-slate-400">
            Próxima revisión programada: Mes {nextReviewMonth}
          </span>
          <button
            type="button"
            onClick={onClose}
            data-testid="confirm-rating-modal-btn"
            className="px-4 py-2 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs transition-colors cursor-pointer"
          >
            {isNewReview ? 'Tomar nota y continuar' : 'Cerrar informe'}
          </button>
        </div>
      </div>
    </div>
  );
}
