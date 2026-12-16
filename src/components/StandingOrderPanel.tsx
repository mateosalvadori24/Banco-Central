import { useState } from 'react';
import { AlertTriangle, Bot, ChevronDown, ChevronUp, Pause, Play, ShieldCheck } from 'lucide-react';
import type { ConditionalStandingOrderConfig } from '../simulation/types';
import { formatNumber } from '../utils/formatters';

interface StandingOrderPanelProps {
  config: ConditionalStandingOrderConfig;
  onChange: (patch: Partial<ConditionalStandingOrderConfig>) => void;
  onRunAutoAdvance: () => void;
  onStopAutoAdvance: () => void;
  isAutoRunning: boolean;
  autoStepProgress: number;
  lastAlert: { reason: string; severity: 'info' | 'warning' | 'critical' } | null;
  disabled: boolean;
}

export function StandingOrderPanel({
  config,
  onChange,
  onRunAutoAdvance,
  onStopAutoAdvance,
  isAutoRunning,
  autoStepProgress,
  lastAlert,
  disabled,
}: StandingOrderPanelProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <section
      aria-label="Órdenes Permanentes y Reglas Condicionales"
      data-testid="standing-order-panel"
      className="p-2.5 rounded-md bg-[#0D131E] border border-sky-500/35 space-y-2"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <Bot className="w-3.5 h-3.5 text-sky-400 shrink-0" aria-hidden="true" />
          <span className="text-xs font-semibold text-slate-100 truncate">
            Órdenes Permanentes
          </span>
        </div>
        <button
          type="button"
          data-testid="standing-order-config-toggle"
          aria-expanded={isExpanded}
          onClick={() => setIsExpanded((v) => !v)}
          className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-mono text-sky-300 hover:text-sky-100 bg-sky-950/50 border border-sky-500/35 cursor-pointer shrink-0"
        >
          <span>{isExpanded ? 'Ocultar' : 'Reglas'}</span>
          {isExpanded ? (
            <ChevronUp className="w-3 h-3" aria-hidden="true" />
          ) : (
            <ChevronDown className="w-3 h-3" aria-hidden="true" />
          )}
        </button>
      </div>

      <p className="text-[10.5px] text-slate-300 leading-snug font-mono tabular-nums">
        Spread <strong className="text-sky-300">{config.targetRealSpreadPp >= 0 ? '+' : ''}{formatNumber(config.targetRealSpreadPp, 1)} pp</strong> · Compra{' '}
        <strong className="text-emerald-300">USD {config.monthlyFxBuyUsdM}M</strong> si brecha &lt;{config.maxFxGapToBuyPct}% · Pausa &gt;{config.pauseOnFxGapAbovePct}%
        {config.pauseOnPoliticalOrCriticalShock ? ' o shock' : ''}
      </p>

      {isExpanded && (
        <div
          data-testid="standing-order-config-body"
          className="pt-2 border-t border-[#1D273A] space-y-2 text-[10.5px]"
        >
          <div className="grid grid-cols-2 gap-2">
            <label className="space-y-0.5 block">
              <span className="text-slate-400 block">Spread real (pp)</span>
              <input
                type="number"
                step="0.5"
                min="-5"
                max="12"
                data-testid="standing-order-spread-input"
                value={config.targetRealSpreadPp}
                onChange={(e) => onChange({ targetRealSpreadPp: Number(e.target.value) })}
                className="w-full px-2 py-1 rounded bg-[#090D14] border border-[#263248] font-mono tabular-nums text-slate-100 text-[11px]"
              />
            </label>
            <label className="space-y-0.5 block">
              <span className="text-slate-400 block">Compra USD M/mes</span>
              <input
                type="number"
                step="50"
                min="0"
                max="1500"
                data-testid="standing-order-buy-input"
                value={config.monthlyFxBuyUsdM}
                onChange={(e) => onChange({ monthlyFxBuyUsdM: Number(e.target.value) })}
                className="w-full px-2 py-1 rounded bg-[#090D14] border border-[#263248] font-mono tabular-nums text-slate-100 text-[11px]"
              />
            </label>
            <label className="space-y-0.5 block">
              <span className="text-slate-400 block">Comprar brecha &lt; %</span>
              <input
                type="number"
                step="1"
                min="2"
                max="60"
                data-testid="standing-order-maxbuygap-input"
                value={config.maxFxGapToBuyPct}
                onChange={(e) => onChange({ maxFxGapToBuyPct: Number(e.target.value) })}
                className="w-full px-2 py-1 rounded bg-[#090D14] border border-[#263248] font-mono tabular-nums text-slate-100 text-[11px]"
              />
            </label>
            <label className="space-y-0.5 block">
              <span className="text-slate-400 block">Pausar brecha &gt; %</span>
              <input
                type="number"
                step="1"
                min="5"
                max="100"
                data-testid="standing-order-pausegap-input"
                value={config.pauseOnFxGapAbovePct}
                onChange={(e) => onChange({ pauseOnFxGapAbovePct: Number(e.target.value) })}
                className="w-full px-2 py-1 rounded bg-[#090D14] border border-[#263248] font-mono tabular-nums text-slate-100 text-[11px]"
              />
            </label>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-slate-400">Tramo automático:</span>
            <div className="inline-flex rounded bg-[#090D14] border border-[#263248] p-0.5">
              {([3, 6] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  data-testid={`standing-order-months-${m}`}
                  onClick={() => onChange({ maxAutoMonths: m })}
                  className={`px-2 py-0.5 rounded-xs text-[10px] font-mono cursor-pointer ${
                    config.maxAutoMonths === m
                      ? 'bg-sky-500 text-slate-950 font-semibold'
                      : 'text-slate-400 hover:text-slate-100'
                  }`}
                >
                  {m} meses
                </button>
              ))}
            </div>
          </div>

          <label className="flex items-center gap-2 text-slate-300 cursor-pointer select-none">
            <input
              type="checkbox"
              data-testid="standing-order-shock-checkbox"
              checked={config.pauseOnPoliticalOrCriticalShock}
              onChange={(e) => onChange({ pauseOnPoliticalOrCriticalShock: e.target.checked })}
              className="rounded border-slate-600 bg-[#090D14] text-sky-400"
            />
            <span>Pausar ante shock político o crisis crítica</span>
          </label>
        </div>
      )}

      <div className="flex items-center gap-1.5">
        {isAutoRunning ? (
          <button
            type="button"
            data-testid="standing-order-stop-btn"
            onClick={onStopAutoAdvance}
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 text-[11px] font-semibold cursor-pointer transition-colors"
          >
            <Pause className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Pausar ({autoStepProgress}/{config.maxAutoMonths}m)</span>
          </button>
        ) : (
          <button
            type="button"
            disabled={disabled}
            data-testid="standing-order-run-btn"
            onClick={onRunAutoAdvance}
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded bg-sky-600 hover:bg-sky-500 text-white text-[11px] font-semibold cursor-pointer transition-colors disabled:opacity-45 disabled:cursor-not-allowed"
          >
            <Play className="w-3 h-3 shrink-0" aria-hidden="true" />
            <span>Avanzar {config.maxAutoMonths}M con Regla</span>
          </button>
        )}
      </div>

      {lastAlert && (
        <div
          role="status"
          data-testid="standing-order-alert"
          data-severity={lastAlert.severity}
          className={`p-2 rounded border text-[10.5px] leading-snug flex items-start gap-1.5 ${
            lastAlert.severity === 'critical'
              ? 'bg-red-950/45 border-red-500/55 text-red-200'
              : lastAlert.severity === 'warning'
                ? 'bg-amber-950/45 border-amber-500/50 text-amber-200'
                : 'bg-emerald-950/40 border-emerald-500/45 text-emerald-200'
          }`}
        >
          {lastAlert.severity === 'info' ? (
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
          ) : (
            <AlertTriangle
              className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${
                lastAlert.severity === 'critical' ? 'text-red-400' : 'text-amber-400'
              }`}
              aria-hidden="true"
            />
          )}
          <span>{lastAlert.reason}</span>
        </div>
      )}
    </section>
  );
}
