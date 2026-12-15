import { Landmark, Scale, ShieldCheck } from 'lucide-react';
import type { ProfitDistributionChoice, ProfitDistributionEvent } from '../simulation/types';
import { formatNumber } from '../utils/formatters';
import { MacroTooltip } from './MacroTooltip';

interface ProfitDistributionModalProps {
  event: ProfitDistributionEvent;
  onDecide: (choice: ProfitDistributionChoice) => void;
}

export function ProfitDistributionModal({ event, onDecide }: ProfitDistributionModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="profit-distribution-title"
      data-testid="profit-distribution-modal"
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="bg-[#111621] border border-sky-500/50 rounded-lg max-w-2xl w-full shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 bg-[#171E2C] border-b border-[#243045] flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <Scale className="w-5 h-5 text-sky-400 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <div className="flex items-center gap-2">
                <p className="text-[11px] font-mono text-sky-400 tracking-wide uppercase">
                  Balance Anual BCRA · Cierre Mes {event.month}
                </p>
                <MacroTooltip tooltipKey="profitDistribution" preferredPlacement="bottom" showIcon>
                  <span className="sr-only">Información sobre Distribución de Utilidades Contables</span>
                </MacroTooltip>
              </div>
              <h2
                id="profit-distribution-title"
                className="font-display text-lg font-semibold text-slate-50 mt-0.5"
              >
                {event.title}
              </h2>
            </div>
          </div>

          <div className="text-right font-mono tabular-nums shrink-0">
            <div className="text-[10px] text-slate-400 uppercase">Resultado Contable</div>
            <div className="text-base font-semibold text-emerald-400">
              +${formatNumber(event.accountingProfitTrn, 2)} B
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5">
          <p className="text-xs text-slate-300 leading-relaxed">{event.description}</p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 bg-[#0B0E14] border border-[#1E2636] rounded-md p-3 font-mono tabular-nums text-xs">
            <div>
              <div className="text-[10px] text-slate-400 font-sans">Revaluación Reservas FX</div>
              <div className="text-slate-100 font-semibold mt-0.5">
                +${formatNumber(event.fxRevaluationGainTrn, 2)} B
              </div>
            </div>
            <div>
              <div className="text-[10px] text-slate-400 font-sans">Spread Cartera Letras</div>
              <div className="text-slate-100 font-semibold mt-0.5">
                +${formatNumber(event.letrasSpreadProfitTrn, 2)} B
              </div>
            </div>
            <div>
              <div className="text-[10px] text-slate-400 font-sans">Giro transferible al Tesoro</div>
              <div className="text-amber-300 font-semibold mt-0.5">
                ${formatNumber(event.transferEmissionTrn, 2)} B
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Option A: Transfer to Treasury */}
            <div className="p-4 rounded-md bg-[#0E131D] border border-amber-500/45 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-amber-400 text-xs font-semibold">
                  <Landmark className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Opción A: Girar Utilidades al Tesoro</span>
                </div>
                <p className="mt-2 text-xs text-slate-300 leading-relaxed">
                  Transfiere utilidades contables a Hacienda para aliviar las cuentas fiscales y la
                  relación política, a costa de expandir la Base Monetaria.
                </p>
                <ul className="mt-3 space-y-1 text-[11px] font-mono tabular-nums">
                  <li className="text-emerald-300">• +12% sintonía con Economía · -$0,25 B déficit</li>
                  <li className="text-red-300">
                    • Emisión monetaria: +${formatNumber(event.transferEmissionTrn, 2)} B a esterilizar
                  </li>
                  <li className="text-red-300">• Presión: +2,2 pp brecha · -3 pts Credibilidad</li>
                </ul>
              </div>
              <button
                type="button"
                data-testid="profit-btn-transfer"
                onClick={() => onDecide('transfer-to-treasury')}
                className="w-full px-3.5 py-2.5 rounded-md bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs transition-colors cursor-pointer"
              >
                Girar al Tesoro (+${formatNumber(event.transferEmissionTrn, 2)} B)
              </button>
            </div>

            {/* Option B: Capitalize BCRA */}
            <div className="p-4 rounded-md bg-[#0E131D] border border-emerald-500/45 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-emerald-400 text-xs font-semibold">
                  <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Opción B: Capitalizar Patrimonio BCRA</span>
                </div>
                <p className="mt-2 text-xs text-slate-300 leading-relaxed">
                  Retiene el resultado para sanear el balance del Banco Central, cancelando Letras
                  Intransferibles y reforzando el respaldo de la moneda.
                </p>
                <ul className="mt-3 space-y-1 text-[11px] font-mono tabular-nums">
                  <li className="text-emerald-300">
                    • +USD 350M respaldo neto · +{formatNumber(event.solvencyGainPct, 1)} pp solvencia
                  </li>
                  <li className="text-emerald-300">• Credibilidad: +6 pts · Bancos +4%</li>
                  <li className="text-red-300">• Tensión política: -10% sintonía con Economía</li>
                </ul>
              </div>
              <button
                type="button"
                data-testid="profit-btn-capitalize"
                onClick={() => onDecide('capitalize-bcra')}
                className="w-full px-3.5 py-2.5 rounded-md bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs transition-colors cursor-pointer"
              >
                Capitalizar el BCRA (+6 Credibilidad)
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
