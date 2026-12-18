import { AlertTriangle, Building2, Flame, Landmark, ShieldAlert } from 'lucide-react';
import type { CashCrisisChoice, PendingCashCrisisEvent } from '../simulation/types';
import { formatInteger, formatNumber } from '../utils/formatters';

interface CashCrisisModalProps {
  event: PendingCashCrisisEvent;
  onResolve: (choice: CashCrisisChoice) => void;
}

export function CashCrisisModal({ event, onResolve }: CashCrisisModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="cash-crisis-modal-title"
      data-testid="cash-crisis-modal"
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto"
    >
      <div className="w-full max-w-2xl bg-[#0D121D] border border-red-500/60 shadow-2xl overflow-hidden">
        {/* Top alert bar */}
        <div className="px-5 py-3.5 bg-red-950/50 border-b border-red-500/40 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <AlertTriangle className="w-5 h-5 text-red-400 shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <div className="font-mono text-[10px] uppercase tracking-widest text-red-300">
                Emergencia de Liquidez · Cuenta Única del Tesoro (CUT)
              </div>
              <h2
                id="cash-crisis-modal-title"
                className="font-display text-base font-bold text-slate-100 truncate"
              >
                {event.headline}
              </h2>
            </div>
          </div>
          <span className="px-2.5 py-1 border border-red-500/60 bg-red-950/70 font-mono text-[11px] font-semibold text-red-200 shrink-0">
            {event.dateLabel}
          </span>
        </div>

        {/* Summary & Numeric Cash Gap Strip */}
        <div className="p-5 space-y-4">
          <p className="text-xs text-slate-300 leading-relaxed">{event.summary}</p>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono tabular-nums">
            <div className="p-2.5 border border-[#1E2636] bg-[#0A0E16]">
              <div className="text-[10px] text-slate-400 uppercase">Caja CUT Disp.</div>
              <div className="mt-0.5 text-sm font-bold text-slate-200">
                ${formatNumber(event.cajaCutAvailableTrn, 2)} B
              </div>
            </div>
            <div className="p-2.5 border border-[#1E2636] bg-[#0A0E16]">
              <div className="text-[10px] text-slate-400 uppercase">Exigible Mes</div>
              <div className="mt-0.5 text-sm font-bold text-amber-300">
                ${formatNumber(event.cashNeedTrn, 2)} B
              </div>
            </div>
            <div className="p-2.5 border border-red-500/40 bg-red-950/25">
              <div className="text-[10px] text-red-300 uppercase">Faltante CUT</div>
              <div className="mt-0.5 text-sm font-bold text-red-400">
                -${formatNumber(event.shortfallTrn, 2)} B
              </div>
            </div>
            <div className="p-2.5 border border-[#1E2636] bg-[#0A0E16]">
              <div className="text-[10px] text-slate-400 uppercase">
                {event.isUsdPeakMonth ? 'Pico Bonos USD' : 'Cupones USD'}
              </div>
              <div
                className={`mt-0.5 text-sm font-bold ${
                  event.isUsdPeakMonth ? 'text-red-300' : 'text-slate-200'
                }`}
              >
                USD {formatInteger(event.usdPeakMaturityUsdM)}M
              </div>
            </div>
          </div>

          {/* 3 Mandatory Prioritization Choices */}
          <div className="space-y-2.5">
            <div className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
              Seleccioná la priorización de pagos para despejar el vencimiento:
            </div>

            {/* Option 1: Pisar Giros a Provincias */}
            <button
              type="button"
              data-testid="cash-crisis-choice-freeze-provinces"
              onClick={() => onResolve('freeze-provinces')}
              className="w-full text-left p-3.5 border border-[#263248] hover:border-amber-500/70 bg-[#101624] hover:bg-[#141C2E] transition-colors group"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <Building2 className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <div className="font-display text-sm font-semibold text-slate-100 group-hover:text-amber-200">
                      1. Pisar Giros a Provincias
                    </div>
                    <p className="mt-1 text-xs text-slate-400 leading-relaxed">
                      Congelás transferencias discrecionales y fondos fiduciarios provinciales para
                      cubrir el faltante en la CUT sin caer en default soberano.
                    </p>
                  </div>
                </div>
                <span className="font-mono text-[10px] px-2 py-0.5 border border-amber-500/40 bg-amber-950/40 text-amber-300 shrink-0">
                  CONFLICTO FEDERAL
                </span>
              </div>
              <div className="mt-2 pt-2 border-t border-[#1D2638] flex flex-wrap gap-3 font-mono text-[10px] tabular-nums">
                <span className="text-emerald-400">Caja CUT +$0,35 B</span>
                <span className="text-red-400">Congreso -8%</span>
                <span className="text-red-400">Solvencia Prov. -14</span>
                <span className="text-amber-300">Tensión Política +10</span>
              </div>
            </button>

            {/* Option 2: Acumular Deuda Flotante con Contratistas / CAMMESA */}
            <button
              type="button"
              data-testid="cash-crisis-choice-floating-debt"
              onClick={() => onResolve('floating-debt-cammesa')}
              className="w-full text-left p-3.5 border border-[#263248] hover:border-orange-500/70 bg-[#101624] hover:bg-[#141C2E] transition-colors group"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <Flame className="w-4 h-4 text-orange-400 shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <div className="font-display text-sm font-semibold text-slate-100 group-hover:text-orange-200">
                      2. Acumular Deuda Flotante con Contratistas / CAMMESA
                    </div>
                    <p className="mt-1 text-xs text-slate-400 leading-relaxed">
                      Pateás el pago de generadoras eléctricas y obra pública diferiendo $
                      {formatNumber(event.shortfallTrn, 2)} B. Gana aire hoy sin default, pero
                      explotará en 3 turnos con pago forzoso (1,25x) y caída de actividad.
                    </p>
                  </div>
                </div>
                <span className="font-mono text-[10px] px-2 py-0.5 border border-orange-500/40 bg-orange-950/40 text-orange-300 shrink-0">
                  BOMBA EN +3 TURNOS
                </span>
              </div>
              <div className="mt-2 pt-2 border-t border-[#1D2638] flex flex-wrap gap-3 font-mono text-[10px] tabular-nums">
                <span className="text-emerald-400">Alivio hoy +$0,25 B</span>
                <span className="text-amber-300">Riesgo País +35 pb</span>
                <span className="text-red-400">En +3t: -2,4 pts Act. · +0,85 pp IPC · Pago 1,25x</span>
              </div>
            </button>

            {/* Option 3: Reperfilar Vencimientos */}
            <button
              type="button"
              data-testid="cash-crisis-choice-reprofile"
              onClick={() => onResolve('reprofile-maturities')}
              className="w-full text-left p-3.5 border border-red-900/60 hover:border-red-500/80 bg-[#140D12] hover:bg-[#1C1017] transition-colors group"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <ShieldAlert className="w-4 h-4 text-red-400 shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <div className="font-display text-sm font-semibold text-red-200 group-hover:text-red-100">
                      3. Reperfilar Vencimientos (Default Selectivo SD)
                    </div>
                    <p className="mt-1 text-xs text-slate-400 leading-relaxed">
                      Extendés compulsivamente los plazos de capital e intereses. Protege la caja
                      inmediata del Tesoro, pero las calificadoras degradan a SD/RD y se dispara el
                      Riesgo País.
                    </p>
                  </div>
                </div>
                <span className="font-mono text-[10px] px-2 py-0.5 border border-red-500/50 bg-red-950/60 text-red-300 shrink-0">
                  DEFAULT SELECTIVO
                </span>
              </div>
              <div className="mt-2 pt-2 border-t border-red-950/70 flex flex-wrap gap-3 font-mono text-[10px] tabular-nums">
                <span className="text-emerald-400">Caja CUT +$0,75 B</span>
                <span className="text-red-400">Riesgo País +320 pb</span>
                <span className="text-red-400">Credibilidad -18 pts</span>
                <span className="text-red-300">Nota Soberana → SD / RD</span>
              </div>
            </button>
          </div>
        </div>

        {/* Footer note */}
        <div className="px-5 py-2.5 bg-[#090D15] border-t border-[#1A2230] flex items-center gap-2 text-[10px] font-mono text-slate-500">
          <Landmark className="w-3.5 h-3.5 text-slate-500 shrink-0" aria-hidden="true" />
          <span>
            Decisión obligatoria antes de continuar: la Tesorería no puede operar con saldo CUT
            negativo ante vencimientos exigibles.
          </span>
        </div>
      </div>
    </div>
  );
}
