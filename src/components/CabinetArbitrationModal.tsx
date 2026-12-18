import { AlertTriangle, Building2, Handshake, ShieldAlert, UserX } from 'lucide-react';
import type { CabinetArbitrationChoice, PendingCabinetArbitrationEvent } from '../simulation/types';

interface CabinetArbitrationModalProps {
  event: PendingCabinetArbitrationEvent;
  onResolve: (choice: CabinetArbitrationChoice) => void;
}

export function CabinetArbitrationModal({ event, onResolve }: CabinetArbitrationModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="cabinet-arbitration-title"
      data-testid="cabinet-arbitration-modal"
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto"
    >
      <div className="w-full max-w-2xl bg-[#0D121D] border border-amber-500/60 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-5 py-3.5 bg-amber-950/45 border-b border-amber-500/40 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <div className="font-mono text-[10px] uppercase tracking-widest text-amber-300">
                Mesa Económica · Arbitraje Presidencial Urgente
              </div>
              <h2
                id="cabinet-arbitration-title"
                className="font-display text-base font-bold text-slate-100 truncate"
              >
                {event.headline}
              </h2>
            </div>
          </div>
          <span className="px-2.5 py-1 border border-red-500/50 bg-red-950/60 font-mono text-[11px] font-semibold text-red-200 shrink-0 tabular-nums">
            Fricción {event.frictionScore}/100
          </span>
        </div>

        <div className="p-5 space-y-4">
          <p className="text-xs text-slate-300 leading-relaxed">{event.summary}</p>

          <div className="p-3 border border-[#243044] bg-[#0A0E16] space-y-1">
            <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
              <span className="text-slate-400 uppercase">
                Contraparte IA ({event.counterpartRoleLabel})
              </span>
              <span className="px-1.5 py-0.5 border border-amber-500/40 bg-amber-950/40 text-amber-300">
                Doctrina: {event.counterpartDoctrineLabel}
              </span>
            </div>
            <div className="text-xs font-semibold text-slate-100">{event.counterpartName}</div>
            <div className="text-[11px] text-slate-400 leading-snug">{event.reason}</div>
          </div>

          {/* 3 Presidential Arbitration Choices */}
          <div className="space-y-2.5">
            <button
              type="button"
              data-testid="arbitration-demand-resignation"
              onClick={() => onResolve('demand-resignation')}
              className="w-full text-left p-3.5 border border-red-900/60 hover:border-red-500/80 bg-[#140E13] hover:bg-[#1C1118] transition-colors cursor-pointer"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2.5">
                  <UserX className="w-4 h-4 text-red-400 shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <div className="font-display text-sm font-semibold text-red-200">
                      1. Exigir Respaldo Presidencial y Renuncia de {event.counterpartName}
                    </div>
                    <p className="mt-1 text-xs text-slate-400">
                      El Presidente desplaza a tu contraparte y nombra un reemplazo con perfil
                      distinto. Mantenés intacto tu programa, pero los mercados penalizan la crisis
                      de gabinete.
                    </p>
                  </div>
                </div>
                <span className="font-mono text-[10px] px-2 py-0.5 border border-red-500/50 bg-red-950/60 text-red-300 shrink-0">
                  RECAMBIO
                </span>
              </div>
              <div className="mt-2 pt-2 border-t border-red-950/70 flex flex-wrap gap-3 font-mono text-[10px] tabular-nums">
                <span className="text-emerald-400">Fricción → 22/100</span>
                <span className="text-red-400">Credibilidad -7 pts</span>
                <span className="text-red-400">Riesgo País +65 pb</span>
                <span className="text-amber-300">Brecha +3,0 pp</span>
              </div>
            </button>

            <button
              type="button"
              data-testid="arbitration-concede"
              onClick={() => onResolve('concede-economic-table')}
              className="w-full text-left p-3.5 border border-[#263248] hover:border-emerald-500/70 bg-[#101624] hover:bg-[#141E2F] transition-colors cursor-pointer"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2.5">
                  <Handshake className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <div className="font-display text-sm font-semibold text-slate-100">
                      2. Ceder en la Mesa Económica (Acuerdo de Convivencia)
                    </div>
                    <p className="mt-1 text-xs text-slate-400">
                      Aceptás moderar tu postura para destrabar la agenda conjunta con{' '}
                      {event.counterpartName} y llevar señal de unidad a los mercados.
                    </p>
                  </div>
                </div>
                <span className="font-mono text-[10px] px-2 py-0.5 border border-emerald-500/40 bg-emerald-950/40 text-emerald-300 shrink-0">
                  CONSENSO
                </span>
              </div>
              <div className="mt-2 pt-2 border-t border-[#1D2638] flex flex-wrap gap-3 font-mono text-[10px] tabular-nums">
                <span className="text-emerald-400">Fricción -32 pts</span>
                <span className="text-emerald-400">Riesgo País -15 pb</span>
                <span className="text-emerald-400">Sintonía +10%</span>
                <span className="text-amber-300">Tensión Política +3</span>
              </div>
            </button>

            <button
              type="button"
              data-testid="arbitration-freeze"
              onClick={() => onResolve('freeze-coordination')}
              className="w-full text-left p-3.5 border border-[#263248] hover:border-amber-500/70 bg-[#101624] hover:bg-[#171D2B] transition-colors cursor-pointer"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2.5">
                  <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <div className="font-display text-sm font-semibold text-slate-100">
                      3. Sostener Tensión Abierta (Congelar Coordinación 2 Turnos)
                    </div>
                    <p className="mt-1 text-xs text-slate-400">
                      Evitás una renuncia hoy, pero BCRA y Hacienda operan sin pactos coordinados
                      durante 2 meses.
                    </p>
                  </div>
                </div>
                <span className="font-mono text-[10px] px-2 py-0.5 border border-amber-500/40 bg-amber-950/40 text-amber-300 shrink-0">
                  CONGELADO 2T
                </span>
              </div>
              <div className="mt-2 pt-2 border-t border-[#1D2638] flex flex-wrap gap-3 font-mono text-[10px] tabular-nums">
                <span className="text-amber-300">Coordinación bloqueada 2 turnos</span>
                <span className="text-red-400">Riesgo País +35 pb</span>
                <span className="text-red-400">Credibilidad -3 pts</span>
              </div>
            </button>
          </div>
        </div>

        <div className="px-5 py-2.5 bg-[#090D15] border-t border-[#1A2230] flex items-center gap-2 text-[10px] font-mono text-slate-500">
          <Building2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>
            La convivencia entre Reconquista 266 y el Palacio de Hacienda condiciona el Riesgo País
            y los pactos fiscales-monetarios.
          </span>
        </div>
      </div>
    </div>
  );
}
