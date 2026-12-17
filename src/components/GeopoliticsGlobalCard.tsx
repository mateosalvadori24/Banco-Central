import { AlertTriangle, Globe2, Scale, ShieldAlert, TrendingUp } from 'lucide-react';
import { normalizeGeopoliticsState } from '../engine/finalExpansionEngine';
import type { BoardComplexityMode, MacroSnapshot } from '../simulation/types';
import { formatNumber, formatUsdM } from '../utils/formatters';

interface GeopoliticsGlobalCardProps {
  current: MacroSnapshot;
  boardMode?: BoardComplexityMode;
}

function getMsciLabel(status: ReturnType<typeof normalizeGeopoliticsState>['msciStatus']): {
  label: string;
  toneClass: string;
} {
  switch (status) {
    case 'emergente':
      return { label: 'Mercado Emergente', toneClass: 'text-emerald-300' };
    case 'frontera':
      return { label: 'Mercado de Frontera', toneClass: 'text-amber-300' };
    default:
      return { label: 'Standalone', toneClass: 'text-slate-300' };
  }
}

export function GeopoliticsGlobalCard({
  current,
  boardMode = 'full',
}: GeopoliticsGlobalCardProps) {
  const geo = normalizeGeopoliticsState(current.geopolitics, current);
  const msci = getMsciLabel(geo.msciStatus);
  const isExecutive = boardMode === 'executive';

  const tensionTone =
    geo.washingtonBeijingTensionPct >= 65
      ? 'text-red-400'
      : geo.washingtonBeijingTensionPct >= 40
        ? 'text-amber-300'
        : 'text-emerald-400';

  const tensionBar =
    geo.washingtonBeijingTensionPct >= 65
      ? 'bg-red-500'
      : geo.washingtonBeijingTensionPct >= 40
        ? 'bg-amber-400'
        : 'bg-emerald-500';

  const unwindTone =
    geo.carryTradeUnwindRiskPct >= 60
      ? 'text-red-400'
      : geo.carryTradeUnwindRiskPct >= 35
        ? 'text-amber-300'
        : 'text-emerald-400';

  return (
    <section
      data-testid="geopolitics-global-card"
      aria-label="Geopolítica Financiera, Calificadoras y Carry Trade"
      className="rounded-lg border border-[#253045] bg-[#0B101B] p-3.5 space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#1A2230]">
        <div className="flex items-center gap-2">
          <Globe2 className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-100">
            Geopolítica Financiera, Calificadoras (MSCI) y Flujos Globales
          </h3>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono tabular-nums">
          <span data-testid="geo-msci-status" className={`font-semibold ${msci.toneClass}`}>
            MSCI: {msci.label}
          </span>
          {geo.selectiveDefaultActive && (
            <span
              data-testid="geo-selective-default-alert"
              className="inline-flex items-center gap-1 text-red-400 font-semibold"
            >
              <ShieldAlert className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Default Selectivo (SD)</span>
            </span>
          )}
        </div>
      </div>

      {/* 3-Column Institutional Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {/* 1. 3 Agencies + MSCI */}
        <div
          data-testid="geo-agencies-box"
          className="p-3 rounded-md bg-[#0E131D] border border-[#1E2636] flex flex-col justify-between gap-2"
        >
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="font-semibold text-slate-200">Calificadoras Soberanas</span>
              <span className="font-mono text-[10px] text-slate-400 tabular-nums">
                Rev. c/6 turnos
              </span>
            </div>

            <div className="grid grid-cols-3 gap-1.5 font-mono tabular-nums text-center">
              <div className="px-1.5 py-1.5 rounded bg-[#131A27] border border-[#222B3B] flex flex-col items-center justify-center">
                <div className="text-[9.5px] font-sans text-slate-400">Moody&apos;s</div>
                <div
                  data-testid="geo-rating-moodys"
                  className={`text-[11px] font-semibold mt-0.5 whitespace-nowrap ${
                    geo.selectiveDefaultActive ? 'text-red-400' : 'text-slate-100'
                  }`}
                >
                  {geo.agencies.moodys}
                </div>
              </div>
              <div className="px-1.5 py-1.5 rounded bg-[#131A27] border border-[#222B3B] flex flex-col items-center justify-center">
                <div className="text-[9.5px] font-sans text-slate-400">S&amp;P</div>
                <div
                  data-testid="geo-rating-sp"
                  className={`text-[11px] font-semibold mt-0.5 whitespace-nowrap ${
                    geo.selectiveDefaultActive ? 'text-red-400' : 'text-slate-100'
                  }`}
                >
                  {geo.agencies.sp}
                </div>
              </div>
              <div className="px-1.5 py-1.5 rounded bg-[#131A27] border border-[#222B3B] flex flex-col items-center justify-center">
                <div className="text-[9.5px] font-sans text-slate-400">Fitch</div>
                <div
                  data-testid="geo-rating-fitch"
                  className={`text-[11px] font-semibold mt-0.5 whitespace-nowrap ${
                    geo.selectiveDefaultActive ? 'text-red-400' : 'text-slate-100'
                  }`}
                >
                  {geo.agencies.fitch}
                </div>
              </div>
            </div>
          </div>

          <div className="pt-1.5 border-t border-[#1A2230] text-[10.5px] text-slate-400 flex items-center justify-between gap-2 font-mono tabular-nums">
            <span>Líneas com.:</span>
            <span className={geo.tradeLinesClosed ? 'text-red-400 font-semibold' : 'text-emerald-400'}>
              {geo.tradeLinesClosed ? 'Cerradas (SD)' : 'Operativas'}
            </span>
          </div>
          {!isExecutive && geo.msciLastInflowUsdM > 0 && (
            <div className="text-[10px] font-mono tabular-nums text-emerald-300">
              Último flujo pasivo MSCI/Upgrade: +{formatUsdM(geo.msciLastInflowUsdM)}
            </div>
          )}
        </div>

        {/* 2. Washington vs. Beijing Geopolitical Tension */}
        <div
          data-testid="geo-wash-beijing-box"
          className="p-3 rounded-md bg-[#0E131D] border border-[#1E2636] flex flex-col justify-between gap-2"
        >
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="font-semibold text-slate-200 inline-flex items-center gap-1.5">
                <Scale className="w-3.5 h-3.5 text-sky-400 shrink-0" aria-hidden="true" />
                <span>Tensión Washington–Beijing</span>
              </span>
              <span
                data-testid="geo-tension-value"
                className={`font-mono tabular-nums font-semibold ${tensionTone}`}
              >
                {Math.round(geo.washingtonBeijingTensionPct)}%
              </span>
            </div>

            <div className="h-1.5 w-full bg-[#1C2434] rounded-xs overflow-hidden">
              <div
                className={`h-full transition-all duration-200 ${tensionBar}`}
                style={{ width: `${Math.min(100, Math.max(0, geo.washingtonBeijingTensionPct))}%` }}
              />
            </div>

            <p className="text-[10.5px] text-slate-400 leading-snug">
              {geo.imfTargetHardeningActive || geo.washingtonBeijingTensionPct >= 55
                ? 'El Tesoro de EE.UU. endurece metas trimestrales del FMI por uso de tramos PBOC / acuerdos con Beijing.'
                : 'Equilibrio diplomático en el directorio del FMI sin penalización adicional en reservas.'}
            </p>
          </div>

          <div className="pt-1.5 border-t border-[#1A2230] text-[10.5px] font-mono tabular-nums flex items-center justify-between gap-2">
            <span className="text-slate-400 whitespace-nowrap">Meta FMI:</span>
            <span
              className={`whitespace-nowrap ${
                geo.imfExtraReserveTargetUsdM > 0 ? 'text-amber-300 font-semibold' : 'text-slate-300'
              }`}
            >
              {geo.imfExtraReserveTargetUsdM > 0
                ? `+USD ${Math.round(geo.imfExtraReserveTargetUsdM)}M`
                : 'Sin sobrecargo'}
            </span>
          </div>
        </div>

        {/* 3. International Carry Trade ("Capitales Golondrina") */}
        <div
          data-testid="geo-carry-trade-box"
          className="p-3 rounded-md bg-[#0E131D] border border-[#1E2636] flex flex-col justify-between gap-2"
        >
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="font-semibold text-slate-200 inline-flex items-center gap-1.5">
                <TrendingUp className="w-3.5 h-3.5 text-emerald-400 shrink-0" aria-hidden="true" />
                <span>Carry Trade Internacional</span>
              </span>
              <span className={`font-mono text-[10px] font-semibold tabular-nums ${unwindTone}`}>
                Riesgo desarme {Math.round(geo.carryTradeUnwindRiskPct)}%
              </span>
            </div>

            <div className="flex items-baseline justify-between gap-2 font-mono tabular-nums">
              <div>
                <div className="text-[9.5px] font-sans text-slate-400">Stock Golondrina</div>
                <div
                  data-testid="geo-carry-stock"
                  className="text-sm font-semibold text-slate-100"
                >
                  {formatUsdM(geo.carryTradeStockUsdM)}
                </div>
              </div>
              <div className="text-right">
                <div className="text-[9.5px] font-sans text-slate-400">Flujo último mes</div>
                <div
                  data-testid="geo-carry-flow"
                  className={`text-xs font-semibold ${
                    geo.carryTradeMonthlyFlowUsdM > 0
                      ? 'text-emerald-400'
                      : geo.carryTradeMonthlyFlowUsdM < 0
                        ? 'text-red-400'
                        : 'text-slate-300'
                  }`}
                >
                  {geo.carryTradeMonthlyFlowUsdM > 0 ? '+' : ''}
                  {formatNumber(geo.carryTradeMonthlyFlowUsdM, 0)}M USD
                </div>
              </div>
            </div>
          </div>

          {!isExecutive && (
            <div className="pt-1.5 border-t border-[#1A2230] text-[10px] text-slate-400 leading-snug">
              Tasas reales positivas con crawl lento atraen capitales de corto plazo que revierten ante ruido electoral o shock externo.
            </div>
          )}
        </div>
      </div>

      {/* Latest geopolitical or MSCI notice */}
      {!isExecutive && (geo.lastGeopoliticsNotice || geo.lastMsciChangeLabel) && (
        <div
          data-testid="geo-latest-notice"
          className="px-3 py-2 rounded bg-[#0E131D] border border-amber-500/30 text-[11px] text-slate-200 flex items-start gap-2 leading-snug"
        >
          <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{geo.lastGeopoliticsNotice ?? geo.lastMsciChangeLabel}</span>
        </div>
      )}
    </section>
  );
}
