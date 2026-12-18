import {
  Activity,
  AlertTriangle,
  Check,
  Crosshair,
  Flame,
  Landmark,
  Loader2,
  Lock,
  Megaphone,
  TrendingUp,
} from 'lucide-react';
import type { MidMonthMarketPulse, TacticalBulletId } from '../simulation/types';
import { formatInteger, formatNumber, formatSignedDelta } from '../utils/formatters';

interface QuincenaTwoDeskModalProps {
  pulse: MidMonthMarketPulse;
  selectedBullet: TacticalBulletId;
  onSelectBullet: (bulletId: TacticalBulletId) => void;
  onConfirmCloseMonth: () => void;
  isEvaluating?: boolean;
}

function getToneClasses(tone: string, selected: boolean): string {
  if (!selected) {
    return 'border-[#232D40] bg-[#0D131F] hover:border-slate-500 hover:bg-[#121A2A]';
  }
  switch (tone) {
    case 'sky':
      return 'border-sky-400 bg-sky-950/45 ring-1 ring-sky-400/40';
    case 'emerald':
      return 'border-emerald-400 bg-emerald-950/45 ring-1 ring-emerald-400/40';
    case 'amber':
      return 'border-amber-400 bg-amber-950/45 ring-1 ring-amber-400/40';
    case 'violet':
      return 'border-violet-400 bg-violet-950/45 ring-1 ring-violet-400/40';
    default:
      return 'border-slate-400 bg-slate-800/60 ring-1 ring-slate-400/30';
  }
}

export function QuincenaTwoDeskModal({
  pulse,
  selectedBullet,
  onSelectBullet,
  onConfirmCloseMonth,
  isEvaluating = false,
}: QuincenaTwoDeskModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="quincena-two-title"
      data-testid="quincena-two-modal"
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto"
    >
      <div className="w-full max-w-3xl bg-[#0B0F18] border border-sky-500/50 shadow-2xl overflow-hidden">
        {/* Header: Phase 2 Locked Banner */}
        <div className="px-5 py-3.5 bg-[#0F1726] border-b border-[#1F2C42] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Crosshair className="w-5 h-5 text-sky-400 shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <div className="font-mono text-[10px] uppercase tracking-widest text-sky-300 flex items-center gap-2">
                <span>FASE 2 · QUINCENA 2 (SEMANA 3–4)</span>
                <span className="text-slate-500">·</span>
                <span className="inline-flex items-center gap-1 text-amber-300">
                  <Lock className="w-3 h-3" aria-hidden="true" />
                  POLÍTICA Q1 CERRADA
                </span>
              </div>
              <h2
                id="quincena-two-title"
                className="font-display text-base font-bold text-slate-100 truncate"
              >
                {pulse.headline}
              </h2>
            </div>
          </div>
          <span className="px-2.5 py-1 border border-sky-500/50 bg-sky-950/60 font-mono text-[11px] font-semibold text-sky-200 shrink-0">
            {pulse.dateLabel} · Q2
          </span>
        </div>

        <div className="p-5 space-y-4">
          {/* Intermediate Market Reaction Pulse */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                Pulso Intermedio de Mercado y Calle (Reacción a Quincena 1)
              </span>
              <span className="font-mono text-[10px] text-amber-300">
                {pulse.auctionDemandLabel}
              </span>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">{pulse.summary}</p>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono tabular-nums">
              <div className="p-2.5 border border-[#1E2636] bg-[#0D131F]">
                <div className="text-[10px] text-slate-400 uppercase flex items-center gap-1">
                  <TrendingUp className="w-3 h-3 text-amber-400" aria-hidden="true" />
                  Brecha Q1→Q2
                </div>
                <div
                  className={`mt-0.5 text-sm font-bold ${
                    pulse.gapDeltaPp > 1 ? 'text-red-400' : 'text-emerald-400'
                  }`}
                >
                  {formatNumber(pulse.projectedGapPct, 1)}%{' '}
                  <span className="text-[10px] font-normal">
                    ({formatSignedDelta(pulse.gapDeltaPp, 1, 'pp')})
                  </span>
                </div>
              </div>

              <div className="p-2.5 border border-[#1E2636] bg-[#0D131F]">
                <div className="text-[10px] text-slate-400 uppercase flex items-center gap-1">
                  <Landmark className="w-3 h-3 text-sky-400" aria-hidden="true" />
                  Depósitos USD
                </div>
                <div
                  className={`mt-0.5 text-sm font-bold ${
                    pulse.depositsDeltaUsdM >= 0 ? 'text-emerald-400' : 'text-red-400'
                  }`}
                >
                  {pulse.depositsDeltaUsdM >= 0 ? '+' : ''}USD {formatInteger(pulse.depositsDeltaUsdM)}M
                </div>
              </div>

              <div className="p-2.5 border border-[#1E2636] bg-[#0D131F]">
                <div className="text-[10px] text-slate-400 uppercase flex items-center gap-1">
                  <Activity className="w-3 h-3 text-emerald-400" aria-hidden="true" />
                  Pulso Reservas
                </div>
                <div
                  className={`mt-0.5 text-sm font-bold ${
                    pulse.reservesDeltaUsdM >= 0 ? 'text-emerald-400' : 'text-red-400'
                  }`}
                >
                  {pulse.reservesDeltaUsdM >= 0 ? '+' : ''}USD {formatInteger(pulse.reservesDeltaUsdM)}M
                </div>
              </div>

              <div className="p-2.5 border border-[#1E2636] bg-[#0D131F]">
                <div className="text-[10px] text-slate-400 uppercase flex items-center gap-1">
                  <Flame className="w-3 h-3 text-orange-400" aria-hidden="true" />
                  Conflicto Sindical
                </div>
                <div
                  className={`mt-0.5 text-sm font-bold ${
                    pulse.streetTensionPct >= 60 ? 'text-red-400' : 'text-amber-300'
                  }`}
                >
                  {pulse.streetTensionPct}%{' '}
                  <span className="text-[10px] font-normal">
                    ({pulse.unionConflictDeltaPts >= 0 ? '+' : ''}
                    {pulse.unionConflictDeltaPts})
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* 1 Unique Tactical Bullet Selector */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[10px] uppercase tracking-wider text-sky-300 font-semibold">
                Elegí tu Única Bala Táctica de Ajuste Fino (1 por mes)
              </span>
              <span className="font-mono text-[10px] text-slate-500">
                Sin rehacer la política general
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {pulse.availableBullets.map((bullet) => {
                const isSelected = selectedBullet === bullet.id;
                const isNone = bullet.id === 'none';
                return (
                  <button
                    key={bullet.id}
                    type="button"
                    data-testid={`tactical-bullet-${bullet.id}`}
                    onClick={() => onSelectBullet(bullet.id)}
                    className={`text-left p-3 border transition-colors cursor-pointer ${
                      isNone ? 'sm:col-span-2' : ''
                    } ${getToneClasses(bullet.tone, isSelected)}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="px-1.5 py-0.5 border border-slate-600/60 bg-slate-900/80 font-mono text-[9px] font-semibold text-slate-200 shrink-0">
                          {bullet.shortTag}
                        </span>
                        <span className="font-display text-xs font-semibold text-slate-100 truncate">
                          {bullet.label}
                        </span>
                      </div>
                      {isSelected && (
                        <Check className="w-4 h-4 text-sky-300 shrink-0" aria-hidden="true" />
                      )}
                    </div>
                    <p className="mt-1 text-[11px] text-slate-400 leading-snug">{bullet.summary}</p>
                    <div className="mt-1.5 pt-1.5 border-t border-slate-800/80 font-mono text-[10px] text-slate-300 tabular-nums">
                      {bullet.tradeOff}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer Execute Q2 Close */}
        <div className="px-5 py-3 bg-[#090D15] border-t border-[#1A2230] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-[11px] text-slate-400">
            {selectedBullet === 'none' ? (
              <AlertTriangle className="w-3.5 h-3.5 text-slate-500 shrink-0" aria-hidden="true" />
            ) : (
              <Megaphone className="w-3.5 h-3.5 text-sky-400 shrink-0" aria-hidden="true" />
            )}
            <span>
              Bala seleccionada:{' '}
              <strong className="text-slate-100">
                {pulse.availableBullets.find((b) => b.id === selectedBullet)?.label ?? 'Sin cambios'}
              </strong>
            </span>
          </div>

          <button
            type="button"
            disabled={isEvaluating}
            data-testid="confirm-quincena-two-btn"
            onClick={onConfirmCloseMonth}
            className="inline-flex items-center gap-2 px-5 py-2 bg-sky-500 hover:bg-sky-400 disabled:bg-slate-700 disabled:text-slate-400 text-slate-950 font-semibold text-xs transition-colors cursor-pointer"
          >
            {isEvaluating ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                <span>Cerrando Mes...</span>
              </>
            ) : (
              <>
                <Crosshair className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Ejecutar Bala y Cerrar Mes (Q2)</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
