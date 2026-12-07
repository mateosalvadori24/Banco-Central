import { AlertTriangle, Landmark, ShieldCheck } from 'lucide-react';
import type { TreasuryAuctionChoice, TreasuryAuctionEvent } from '../simulation/types';
import { formatNumber } from '../utils/formatters';

interface TreasuryAuctionModalProps {
  auction: TreasuryAuctionEvent;
  onDecide: (choice: TreasuryAuctionChoice) => void;
}

export function TreasuryAuctionModal({ auction, onDecide }: TreasuryAuctionModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="treasury-auction-title"
      data-testid="treasury-auction-modal"
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="bg-[#111621] border border-amber-500/50 rounded-lg max-w-2xl w-full shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 bg-[#171E2C] border-b border-[#243045] flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <p className="text-[11px] font-mono text-amber-400 tracking-wide">
              EVENTO TRIMESTRAL DE LIQUIDEZ · MES {auction.month}
            </p>
            <h2
              id="treasury-auction-title"
              className="font-display text-lg font-semibold text-slate-50 mt-0.5"
            >
              {auction.title}
            </h2>
          </div>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5">
          <p className="text-sm text-slate-300 leading-relaxed">{auction.description}</p>

          {/* Auction Metrics Strip */}
          <div className="grid grid-cols-3 gap-3 bg-[#0B0E14] border border-[#1E2636] rounded-md p-3.5 font-mono tabular-nums">
            <div>
              <div className="text-[11px] font-sans text-slate-400">Vencimiento total</div>
              <div className="text-base font-semibold text-slate-100 mt-0.5">
                ${formatNumber(auction.maturingDebtTrn, 2)} B
              </div>
            </div>
            <div>
              <div className="text-[11px] font-sans text-slate-400">Renovación privada</div>
              <div className="text-base font-semibold text-amber-400 mt-0.5">
                {auction.privateRolloverPct}%
              </div>
            </div>
            <div>
              <div className="text-[11px] font-sans text-slate-400">Bache sin cubrir</div>
              <div className="text-base font-semibold text-red-400 mt-0.5">
                ${formatNumber(auction.shortfallTrn, 2)} B
              </div>
            </div>
          </div>

          {/* Two Strategic Options */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Option 1: Assist Treasury in secondary market */}
            <div className="p-4 rounded-md bg-[#0E131D] border border-[#253045] flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 text-amber-400 text-xs font-semibold">
                  <Landmark className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Asistir al Tesoro (Mercado Secundario)</span>
                </div>
                <p className="mt-2 text-xs text-slate-300 leading-relaxed">
                  El BCRA interviene comprando bonos soberanos en pesos para sostener la curva y evitar un reperfilamiento inmediato.
                </p>
                <ul className="mt-3 space-y-1 text-[11px] font-mono tabular-nums text-slate-400">
                  <li className="text-red-300">
                    • Emisión directa: +${formatNumber(auction.shortfallTrn, 2)} B en Base Monetaria
                  </li>
                  <li className="text-red-300">• Credibilidad: -6 pts · Presión en brecha y REM</li>
                  <li className="text-emerald-300">
                    • Relación Economía +12% · Bancos +5%
                  </li>
                </ul>
              </div>

              <button
                type="button"
                onClick={() => onDecide('assist-secondary-market')}
                className="mt-4 w-full px-3.5 py-2.5 rounded-md bg-[#1C2536] hover:bg-amber-500/20 border border-amber-500/40 text-amber-300 font-medium text-xs transition-colors cursor-pointer"
              >
                Comprar bonos y cubrir el bache
              </button>
            </div>

            {/* Option 2: Maintain monetary independence */}
            <div className="p-4 rounded-md bg-[#0E131D] border border-[#253045] flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 text-emerald-400 text-xs font-semibold">
                  <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Mantener Independencia Monetaria</span>
                </div>
                <p className="mt-2 text-xs text-slate-300 leading-relaxed">
                  Rechazar la compra de bonos con emisión. El Tesoro deberá convalidar tasas más altas o ajustar gasto de emergencia.
                </p>
                <ul className="mt-3 space-y-1 text-[11px] font-mono tabular-nums text-slate-400">
                  <li className="text-emerald-300">• Emisión cero · Credibilidad +6 pts</li>
                  <li className="text-red-300">• Tensión política: Economía -14% · Bancos -6%</li>
                  <li className="text-amber-300">• Enfriamiento de actividad (-0,6 pts)</li>
                </ul>
              </div>

              <button
                type="button"
                onClick={() => onDecide('maintain-independence')}
                className="mt-4 w-full px-3.5 py-2.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-semibold text-xs transition-colors cursor-pointer"
              >
                Rechazar emisión y defender la Carta Orgánica
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
