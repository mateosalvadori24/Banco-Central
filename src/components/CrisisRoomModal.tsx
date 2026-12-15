import { AlertTriangle, Clock, ShieldAlert, Zap } from 'lucide-react';
import { getCrisisRoomPhaseMeta } from '../engine/etapa6Engine';
import type { CrisisRoomChoiceId, CrisisRoomEvent } from '../simulation/types';

interface CrisisRoomModalProps {
  event: CrisisRoomEvent;
  onChoose: (choiceId: CrisisRoomChoiceId) => void;
}

const PHASE_STEPS: Array<{ phase: 1 | 2 | 3; label: string }> = [
  { phase: 1, label: '1. Apertura (10:00)' },
  { phase: 2, label: '2. Mediodía (13:30)' },
  { phase: 3, label: '3. Cierre (16:45)' },
];

export function CrisisRoomModal({ event, onChoose }: CrisisRoomModalProps) {
  const phaseMeta = getCrisisRoomPhaseMeta(event);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="crisis-room-title"
      data-testid="crisis-room-modal"
    >
      <div className="w-full max-w-2xl rounded-xl border border-rose-500/45 bg-[#0b101b] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="bg-rose-950/50 border-b border-rose-500/30 px-5 py-4">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-rose-300 font-semibold">
              <ShieldAlert className="w-4 h-4" /> Sala de Crisis en Tiempo Real · Mes {event.month}
            </span>
            <span
              className="text-[11px] font-mono px-2 py-0.5 rounded bg-rose-500/20 border border-rose-500/40 text-rose-200"
              data-testid="crisis-room-tension"
            >
              Tensión Mercado: {event.marketTensionScore}/100
            </span>
          </div>
          <h2 id="crisis-room-title" className="text-base font-bold text-slate-100">
            {event.title}
          </h2>
          <p className="text-xs text-slate-300 mt-0.5">{event.subtitle}</p>

          {/* 3-Phase Stepper */}
          <div className="grid grid-cols-3 gap-2 mt-3">
            {PHASE_STEPS.map((step) => {
              const isCurrent = event.currentPhase === step.phase;
              const isDone = event.currentPhase > step.phase;
              return (
                <div
                  key={step.phase}
                  className={`rounded px-2.5 py-1.5 text-[11px] font-mono border text-center ${
                    isCurrent
                      ? 'bg-rose-500/25 border-rose-400 text-rose-100 font-semibold'
                      : isDone
                        ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                        : 'bg-slate-900/60 border-slate-800 text-slate-500'
                  }`}
                >
                  {step.label}
                </div>
              );
            })}
          </div>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          {/* Live Phase Flash */}
          <div className="rounded-lg border border-amber-500/35 bg-amber-950/20 p-3">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-300 mb-1">
              <Clock className="w-3.5 h-3.5" />
              <span data-testid="crisis-room-phase-name">{phaseMeta.phaseName}</span>
            </div>
            <p className="text-xs text-slate-200 leading-relaxed">{phaseMeta.headline}</p>
          </div>

          {/* Cumulative Intraday Pulse */}
          {event.phaseLogs.length > 0 && (
            <div className="rounded-lg border border-slate-800 bg-[#0f1623] p-3 space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
                <span className="text-slate-400 uppercase">Pulso Acumulado de la Rueda:</span>
                <span className="text-slate-200">
                  Res. {event.cumulativeReservesDeltaUsdM >= 0 ? '+' : ''}
                  USD {event.cumulativeReservesDeltaUsdM}M · Brecha{' '}
                  {event.cumulativeFxGapDeltaPp >= 0 ? '+' : ''}
                  {event.cumulativeFxGapDeltaPp.toFixed(1)} pp · Cred.{' '}
                  {event.cumulativeCredibilityDelta >= 0 ? '+' : ''}
                  {event.cumulativeCredibilityDelta}
                </span>
              </div>
              {event.phaseLogs.map((log) => (
                <div
                  key={log.phase}
                  className="text-[11px] text-slate-300 border-t border-slate-800/80 pt-1.5"
                >
                  <span className="font-mono text-sky-300">Fase {log.phase}:</span>{' '}
                  <span className="font-medium text-slate-100">{log.choiceLabel}</span> —{' '}
                  <span className="text-slate-400">{log.marketReaction}</span>
                </div>
              ))}
            </div>
          )}

          {/* 3 Choices */}
          <div className="space-y-2.5">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-300">
              <Zap className="w-3.5 h-3.5 text-rose-400" />
              Decisión Inmediata del Directorio (Fase {event.currentPhase} de 3)
            </div>
            {phaseMeta.choices.map((choice) => (
              <button
                key={choice.id}
                type="button"
                data-testid={`btn-crisis-${choice.id}`}
                onClick={() => onChoose(choice.id)}
                className="w-full text-left rounded-lg border border-slate-700/80 bg-[#0f1623] hover:border-sky-400/70 hover:bg-slate-900/90 p-3 transition-colors"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-100">{choice.label}</span>
                  <span className="text-[10px] font-mono text-amber-300">{choice.tradeoff}</span>
                </div>
                <p className="text-[11px] text-slate-400 mt-1">{choice.description}</p>
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5 text-[10px] text-slate-500">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            <span>
              Los impactos intraturno se consolidarán automáticamente sobre el tablero al cerrar la Fase 3.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
