import { useState } from 'react';
import { AlertTriangle, CheckCircle2, Globe2, ShieldAlert, ShieldCheck, XCircle } from 'lucide-react';
import { IMF_CORRECTIVE_MEASURE_SPECS } from '../engine/macroEngine';
import type { ImfAuditChoice, ImfAuditEvent, ImfCorrectiveMeasure } from '../simulation/types';
import { formatUsdM } from '../utils/formatters';
import { MacroTooltip } from './MacroTooltip';

interface ImfAuditModalProps {
  audit: ImfAuditEvent;
  onDecide: (choice: ImfAuditChoice, correctiveMeasure?: ImfCorrectiveMeasure) => void;
}

const CORRECTIVE_MEASURE_ORDER: ImfCorrectiveMeasure[] = [
  'accelerate-crawling',
  'raise-encajes',
  'cap-futures',
];

export function ImfAuditModal({ audit, onDecide }: ImfAuditModalProps) {
  const [selectedMeasure, setSelectedMeasure] = useState<ImfCorrectiveMeasure>('raise-encajes');
  const waiversRemaining = Math.max(0, audit.maxWaivers - audit.waiversUsed);
  const canRequestWaiver = waiversRemaining > 0;
  const advanceUsdM =
    audit.advanceDisbursementUsdM ?? Math.round(audit.scheduledDisbursementUsdM * 1.25);
  const correctiveMonths = audit.correctiveHorizonMonths ?? 2;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="imf-audit-title"
      data-testid="imf-audit-modal"
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
    >
      <div className="bg-[#111621] border border-amber-500/55 rounded-lg max-w-3xl w-full shadow-2xl overflow-hidden my-auto">
        {/* Header */}
        <div className="px-6 py-4 bg-[#171E2C] border-b border-[#243045] flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <Globe2 className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <div className="flex items-center gap-2">
                <p className="text-[11px] font-mono text-amber-400 tracking-wide uppercase">
                  Mesa de Negociación FMI · Auditoría Trimestral Mes {audit.month}
                </p>
                <MacroTooltip tooltipKey="imfAuditWaiver" preferredPlacement="bottom" showIcon>
                  <span className="sr-only">Información sobre Auditoría y Waiver del FMI</span>
                </MacroTooltip>
              </div>
              <h2
                id="imf-audit-title"
                className="font-display text-lg font-semibold text-slate-50 mt-0.5"
              >
                Desvío de Metas en Revisión ({audit.dateLabel})
              </h2>
            </div>
          </div>

          <div className="text-right font-mono tabular-nums shrink-0">
            <div className="text-[10px] text-slate-400 uppercase">Waivers usados</div>
            <div
              data-testid="imf-waivers-counter"
              className={`text-sm font-semibold ${
                canRequestWaiver ? 'text-amber-300' : 'text-red-400'
              }`}
            >
              {audit.waiversUsed} / {audit.maxWaivers}
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5">
          <p className="text-xs text-slate-300 leading-relaxed">
            La auditoría técnica del Directorio del FMI detectó incumplimientos en el trimestre cerrado.
            Puedes negociar un <strong className="text-slate-100">Waiver</strong> con plan correctivo a{' '}
            {correctiveMonths} turnos, exigir un{' '}
            <strong className="text-slate-100">adelantamiento de desembolsos</strong> bajo metas más
            estrictas, o <strong className="text-slate-100">suspender el acuerdo</strong>.
          </p>

          {/* Target Evaluation Checklist */}
          <div className="bg-[#0B0E14] border border-[#1E2636] rounded-md p-3.5 space-y-2 text-xs">
            <div className="flex items-center justify-between gap-3 font-mono tabular-nums">
              <span className="inline-flex items-center gap-2 text-slate-200 font-sans">
                {audit.reservesMet ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
                ) : (
                  <XCircle className="w-4 h-4 text-red-400 shrink-0" aria-hidden="true" />
                )}
                <span>Meta de Reservas Netas</span>
              </span>
              <span className={audit.reservesMet ? 'text-emerald-400' : 'text-red-400 font-semibold'}>
                {formatUsdM(audit.actualReservesUsdM)} / meta {formatUsdM(audit.reservesTargetUsdM)}
              </span>
            </div>

            <div className="flex items-center justify-between gap-3 font-mono tabular-nums">
              <span className="inline-flex items-center gap-2 text-slate-200 font-sans">
                {audit.zeroEmissionMet ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
                ) : (
                  <XCircle className="w-4 h-4 text-red-400 shrink-0" aria-hidden="true" />
                )}
                <span>Cero Emisión al Tesoro en el trimestre</span>
              </span>
              <span className={audit.zeroEmissionMet ? 'text-emerald-400' : 'text-red-400 font-semibold'}>
                {audit.zeroEmissionMet ? 'Cumplida' : 'Violada'}
              </span>
            </div>

            {audit.realRateTargetRequired && (
              <div className="flex items-center justify-between gap-3 font-mono tabular-nums">
                <span className="inline-flex items-center gap-2 text-slate-200 font-sans">
                  {audit.realRateMet ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
                  ) : (
                    <XCircle className="w-4 h-4 text-red-400 shrink-0" aria-hidden="true" />
                  )}
                  <span>Tasa Real Positiva (exigencia de Waiver previo)</span>
                </span>
                <span className={audit.realRateMet ? 'text-emerald-400' : 'text-red-400 font-semibold'}>
                  {audit.realRateMet ? 'Cumplida' : 'Incumplida'}
                </span>
              </div>
            )}

            <div className="pt-2 border-t border-[#1A2230] flex flex-wrap items-center justify-between gap-2 font-mono tabular-nums text-[11px] text-slate-400">
              <span>Desembolso original: {formatUsdM(audit.scheduledDisbursementUsdM)}</span>
              <span className="text-amber-300">
                Waiver (70%): +{formatUsdM(audit.waiverDisbursementUsdM)} · Adelanto (125%): +
                {formatUsdM(advanceUsdM)}
              </span>
            </div>
          </div>

          {/* Three Strategic Negotiation Options */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            {/* Option A: Request Waiver */}
            <div
              className={`p-3.5 rounded-md bg-[#0E131D] border flex flex-col justify-between ${
                canRequestWaiver ? 'border-amber-500/45' : 'border-[#222B3B] opacity-65'
              }`}
            >
              <div>
                <div className="flex items-center gap-2 text-amber-400 text-xs font-semibold">
                  <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Opción A: Solicitar Waiver</span>
                </div>
                <p className="mt-2 text-[11px] text-slate-300 leading-relaxed">
                  Destraba el 70% del giro trimestral con metas correctivas a {correctiveMonths}{' '}
                  turnos (tasa real positiva y cero emisión).
                </p>
                <ul className="mt-2.5 space-y-1 text-[11px] font-mono tabular-nums">
                  <li className="text-emerald-300">
                    • Desembolso: +{formatUsdM(audit.waiverDisbursementUsdM)} (70%)
                  </li>
                  <li className="text-amber-300">
                    • Meta prox. trim.: +USD 1.600M y tasa real +
                  </li>
                  <li className="text-red-300">
                    • -6 Credibilidad ({waiversRemaining} restante{waiversRemaining === 1 ? '' : 's'})
                  </li>
                </ul>

                {/* Concrete 2-Turn Corrective Measure Commitment */}
                <div className="mt-3 space-y-1">
                  <div className="text-[10px] font-mono text-slate-400 uppercase tracking-wide">
                    Compromiso correctivo ({correctiveMonths} turnos)
                  </div>
                  <div className="space-y-1">
                    {CORRECTIVE_MEASURE_ORDER.map((measureId) => {
                      const spec = IMF_CORRECTIVE_MEASURE_SPECS[measureId];
                      const active = selectedMeasure === measureId;
                      return (
                        <button
                          key={measureId}
                          type="button"
                          disabled={!canRequestWaiver}
                          data-testid={`imf-corrective-${measureId}`}
                          aria-pressed={active}
                          onClick={() => setSelectedMeasure(measureId)}
                          className={`w-full text-left px-2 py-1 rounded text-[10.5px] font-mono border transition-colors cursor-pointer disabled:cursor-not-allowed ${
                            active
                              ? 'bg-amber-950/50 border-amber-400 text-amber-200 font-semibold'
                              : 'bg-[#090D14] border-[#1F293B] text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          {spec.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <button
                type="button"
                disabled={!canRequestWaiver}
                data-testid="imf-btn-waiver"
                onClick={() => onDecide('request-waiver', selectedMeasure)}
                className="mt-4 w-full px-3 py-2 rounded-md bg-amber-500 hover:bg-amber-400 disabled:bg-slate-700 disabled:text-slate-400 disabled:cursor-not-allowed text-slate-950 font-semibold text-xs transition-colors cursor-pointer"
              >
                {canRequestWaiver
                  ? `Pedir Waiver (+${formatUsdM(audit.waiverDisbursementUsdM)})`
                  : 'Waivers agotados'}
              </button>
            </div>

            {/* Option B: Front-load / Advance Disbursement */}
            <div
              className={`p-3.5 rounded-md bg-[#0E131D] border flex flex-col justify-between ${
                canRequestWaiver ? 'border-sky-500/45' : 'border-[#222B3B] opacity-65'
              }`}
            >
              <div>
                <div className="flex items-center gap-2 text-sky-400 text-xs font-semibold">
                  <Globe2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Opción B: Adelantar Giros</span>
                </div>
                <p className="mt-2 text-[11px] text-slate-300 leading-relaxed">
                  Negocia un adelantamiento excepcional (125% del giro) para blindar reservas hoy,
                  aceptando condicionalidades duras.
                </p>
                <ul className="mt-2.5 space-y-1 text-[11px] font-mono tabular-nums">
                  <li className="text-emerald-300">
                    • Adelanto: +{formatUsdM(advanceUsdM)} (125%)
                  </li>
                  <li className="text-amber-300">
                    • Meta dura: +USD 2.200M · Plan {correctiveMonths} turnos
                  </li>
                  <li className="text-red-300">• -8 Credibilidad · tasa real positiva</li>
                </ul>
              </div>

              <button
                type="button"
                disabled={!canRequestWaiver}
                data-testid="imf-btn-advance"
                onClick={() => onDecide('advance-disbursement')}
                className="mt-4 w-full px-3 py-2 rounded-md bg-sky-500 hover:bg-sky-400 disabled:bg-slate-700 disabled:text-slate-400 disabled:cursor-not-allowed text-slate-950 font-semibold text-xs transition-colors cursor-pointer"
              >
                {canRequestWaiver
                  ? `Adelantar Giro (+${formatUsdM(advanceUsdM)})`
                  : 'No disponible'}
              </button>
            </div>

            {/* Option C: Reject Targets / Suspend Agreement */}
            <div className="p-3.5 rounded-md bg-[#0E131D] border border-red-800/50 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 text-red-400 text-xs font-semibold">
                  <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Opción C: Suspender Acuerdo</span>
                </div>
                <p className="mt-2 text-[11px] text-slate-300 leading-relaxed">
                  Caen los desembolsos futuros del organismo, pero recuperas libertad total para fijar
                  tasas, emitir o intervenir sin condicionalidades.
                </p>
                <ul className="mt-2.5 space-y-1 text-[11px] font-mono tabular-nums">
                  <li className="text-emerald-300">• Autonomía monetaria y cambiaria plena</li>
                  <li className="text-red-300">• Credibilidad: -18 pts · Fin de giros</li>
                  <li className="text-red-300">
                    • Brecha +8,5 pp · Bancos -8%
                  </li>
                </ul>
              </div>

              <button
                type="button"
                data-testid="imf-btn-suspend"
                onClick={() => onDecide('suspend-agreement')}
                className="mt-4 w-full px-3 py-2 rounded-md bg-[#2A1419] hover:bg-red-900/55 border border-red-500/60 text-red-200 font-semibold text-xs transition-colors cursor-pointer"
              >
                Suspender Acuerdo FMI
              </button>
            </div>
          </div>

          {!canRequestWaiver && (
            <div className="p-2.5 rounded bg-red-950/40 border border-red-700/50 text-[11px] text-red-200 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" aria-hidden="true" />
              <span>
                Ya utilizaste los 2 Waivers permitidos en este mandato. El Directorio del FMI no otorga un
                tercer perdón técnico.
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
