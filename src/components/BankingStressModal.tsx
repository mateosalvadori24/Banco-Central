import { AlertTriangle, Building2, Handshake, ShieldAlert, Zap } from 'lucide-react';
import type { BankingStressChoice, BankingStressEvent } from '../simulation/types';
import { formatNumber } from '../utils/formatters';

interface BankingStressModalProps {
  event: BankingStressEvent;
  onResolve: (choice: BankingStressChoice) => void;
}

export function BankingStressModal({ event, onResolve }: BankingStressModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="banking-stress-modal-title"
      data-testid="banking-stress-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xs p-4"
    >
      <div className="w-full max-w-2xl bg-[#111621] border border-red-500/65 rounded-lg shadow-2xl overflow-hidden">
        <div className="px-5 py-3.5 bg-red-950/45 border-b border-red-500/40 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <AlertTriangle className="w-5 h-5 text-red-400 shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <div className="text-[10px] font-mono uppercase tracking-wider text-red-300 font-semibold">
                Cisne Negro Financiero · {event.dateLabel}
              </div>
              <h2
                id="banking-stress-modal-title"
                className="font-display text-base font-semibold text-slate-50 truncate"
              >
                {event.title}
              </h2>
            </div>
          </div>
          <span className="font-mono text-xs font-semibold text-amber-300 whitespace-nowrap shrink-0">
            Bache ${formatNumber(event.liquidityShortfallTrn, 2)} B
          </span>
        </div>

        <div className="p-5 space-y-4">
          <div className="p-3 rounded-md bg-[#0B0E14] border border-[#222B3B] space-y-1.5 text-xs text-slate-200 leading-relaxed">
            <p>{event.description}</p>
            <div className="pt-1.5 border-t border-[#1B2332] flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-400">
              <span>Entidad afectada: <strong className="text-slate-100">{event.bankName}</strong></span>
              <span>Descalce inmediato: <strong className="text-red-300">${formatNumber(event.liquidityShortfallTrn, 2)} B</strong></span>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2.5">
            {/* Choice 1: Redescuentos (Emisión) */}
            <button
              type="button"
              data-testid="btn-banking-rediscounts"
              onClick={() => onResolve('rediscounts')}
              className="w-full text-left p-3.5 rounded-md bg-[#131A27] hover:bg-[#192336] border border-amber-500/45 hover:border-amber-400 transition-colors cursor-pointer space-y-1"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-xs font-semibold text-amber-200">
                  <Zap className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
                  <span>1. Asistencia por Redescuentos (Emisión Monetaria)</span>
                </span>
                <span className="text-[10px] font-mono text-amber-300 shrink-0">
                  +${formatNumber(event.liquidityShortfallTrn, 2)} B Base
                </span>
              </div>
              <p className="text-[11px] text-slate-300 leading-snug">
                El BCRA actúa como prestamista de última instancia: detiene el contagio hoy (+14 Bancos), pero inyecta Base Monetaria (+4,2 pp brecha, +0,9 pp REM, -4 Credibilidad).
              </p>
            </button>

            {/* Choice 2: Rescate Privado Coordinado ADEBA/ABA */}
            <button
              type="button"
              data-testid="btn-banking-private-rescue"
              onClick={() => onResolve('private-rescue')}
              className="w-full text-left p-3.5 rounded-md bg-[#131A27] hover:bg-[#192336] border border-emerald-500/50 hover:border-emerald-400 transition-colors cursor-pointer space-y-1"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-200">
                  <Handshake className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
                  <span>2. Rescate Privado Coordinado con ADEBA / ABA</span>
                </span>
                <span className="text-[10px] font-mono text-emerald-300 shrink-0">
                  0 Emisión · +3 Cred.
                </span>
              </div>
              <p className="text-[11px] text-slate-300 leading-snug">
                Consorcio de bancos líderes absorbe cartera y depósitos con ventanilla acotada (-USD 150M reservas, -0,4 actividad). Preserva la disciplina monetaria (+8 Bancos, +1,0 pp brecha).
              </p>
            </button>

            {/* Choice 3: Intervención de la Entidad */}
            <button
              type="button"
              data-testid="btn-banking-intervention"
              onClick={() => onResolve('bank-intervention')}
              className="w-full text-left p-3.5 rounded-md bg-[#131A27] hover:bg-[#192336] border border-red-500/45 hover:border-red-400 transition-colors cursor-pointer space-y-1"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-xs font-semibold text-red-200">
                  <ShieldAlert className="w-4 h-4 text-red-400 shrink-0" aria-hidden="true" />
                  <span>3. Intervención y Liquidación de la Entidad</span>
                </span>
                <span className="text-[10px] font-mono text-red-300 shrink-0">
                  0 Emisión · Riesgo Contagio
                </span>
              </div>
              <p className="text-[11px] text-slate-300 leading-snug">
                Señal dura contra el riesgo moral sin emitir pesos, pero detona salida de depósitos y efecto contagio (-USD 480M encajes USD, -USD 320M netas, -12 Bancos, +6,5 pp brecha).
              </p>
            </button>
          </div>

          <div className="pt-2 border-t border-[#1E2636] flex items-center gap-2 text-[10.5px] font-mono text-slate-400">
            <Building2 className="w-3.5 h-3.5 text-slate-500 shrink-0" aria-hidden="true" />
            <span>Decisión obligatoria del Directorio para reabrir la rueda interbancaria del mes.</span>
          </div>
        </div>
      </div>
    </div>
  );
}
