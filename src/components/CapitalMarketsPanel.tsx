import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  MERVAL_USD_BASE,
  previewCapitalMarketsImpact,
  sanitizeSnapshot,
} from '../engine/macroEngine';
import type { MacroSnapshot, StockTrendStance } from '../simulation/types';
import { formatNumber, formatSignedDelta } from '../utils/formatters';

interface CapitalMarketsPanelProps {
  history: MacroSnapshot[];
  projectedNext: MacroSnapshot;
  hasModifiedControls?: boolean;
}

interface MarketsChartPoint {
  dateLabel: string;
  isGhostPoint?: boolean;
  mervalUsd?: number;
  ghostMervalUsd?: number;
  countryRiskBps?: number;
  ghostCountryRiskBps?: number;
}

interface MarketsTooltipPayloadItem {
  name: string;
  value: number;
  color: string;
  dataKey: string;
  payload?: MarketsChartPoint;
}

function formatSignedBps(delta: number): string {
  const rounded = Math.round(delta);
  if (rounded === 0) return '0 pb';
  const sign = rounded > 0 ? '+' : '-';
  return `${sign}${Math.abs(rounded).toLocaleString('es-AR')} pb`;
}

function MarketsChartTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: MarketsTooltipPayloadItem[];
  label?: string;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const isGhost = Boolean(payload[0]?.payload?.isGhostPoint);
  const visible = isGhost
    ? payload
    : payload.filter((entry) => !entry.dataKey.startsWith('ghost'));
  if (visible.length === 0) return null;

  return (
    <div className="bg-[#0E131D] border border-[#2D384D] rounded px-3 py-2 shadow-lg text-xs">
      <div className="font-mono text-slate-300 font-semibold pb-1 mb-1 border-b border-[#1E2636] flex items-center justify-between gap-3">
        <span>{label}</span>
        {isGhost && <span className="text-[10px] text-amber-400">Preview en vivo</span>}
      </div>
      <div className="space-y-1 font-mono tabular-nums">
        {visible.map((entry) => {
          const isRisk =
            entry.dataKey === 'countryRiskBps' || entry.dataKey === 'ghostCountryRiskBps';
          const formatted = isRisk
            ? `${Math.round(entry.value).toLocaleString('es-AR')} pb`
            : `${Math.round(entry.value).toLocaleString('es-AR')} pts`;
          return (
            <div key={entry.dataKey} className="flex items-center justify-between gap-4">
              <span style={{ color: entry.color }}>{entry.name}</span>
              <span className="text-slate-100 font-medium">{formatted}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function getStanceVisual(stance: StockTrendStance): {
  textClass: string;
  deltaClass: string;
} {
  if (stance === 'bullish') {
    return {
      textClass: 'text-emerald-400',
      deltaClass: 'text-emerald-300',
    };
  }
  if (stance === 'bearish') {
    return {
      textClass: 'text-red-400',
      deltaClass: 'text-red-300',
    };
  }
  return {
    textClass: 'text-slate-400',
    deltaClass: 'text-slate-400',
  };
}

function getCountryRiskTone(bps: number): { label: string; textClass: string } {
  if (bps <= 850) return { label: 'Fluido', textClass: 'text-emerald-400' };
  if (bps <= 1450) return { label: 'Intermedio', textClass: 'text-amber-300' };
  return { label: 'Estrés', textClass: 'text-red-400' };
}

export function CapitalMarketsPanel({
  history,
  projectedNext,
  hasModifiedControls = false,
}: CapitalMarketsPanelProps) {
  const latest = history[history.length - 1];
  const currentMarkets = latest.capitalMarkets ?? sanitizeSnapshot(latest).capitalMarkets!;
  const livePreview = previewCapitalMarketsImpact(latest, projectedNext);
  const riskTone = getCountryRiskTone(currentMarkets.countryRiskBps);

  // Build monthly evolution series with seamless dashed bridge to live projected next month
  const chartData: MarketsChartPoint[] = history.map((snap, idx) => {
    const m = snap.capitalMarkets ?? sanitizeSnapshot(snap).capitalMarkets!;
    const isLast = idx === history.length - 1;
    return {
      dateLabel: snap.dateLabel,
      mervalUsd: m.mervalUsd,
      countryRiskBps: m.countryRiskBps,
      ...(isLast
        ? {
            ghostMervalUsd: m.mervalUsd,
            ghostCountryRiskBps: m.countryRiskBps,
          }
        : {}),
    };
  });

  chartData.push({
    dateLabel: `${projectedNext.dateLabel} (Proy.)`,
    isGhostPoint: true,
    ghostMervalUsd: livePreview.mervalProjectedUsd,
    ghostCountryRiskBps: livePreview.countryRiskProjectedBps,
  });

  // Compute tight, readable Y-axis bounds so real trends & ghost slopes fill the chart cleanly
  const mervalValues = chartData
    .flatMap((d) => [d.mervalUsd, d.ghostMervalUsd])
    .filter((v): v is number => typeof v === 'number');
  const minMerval = Math.min(...mervalValues, MERVAL_USD_BASE);
  const maxMerval = Math.max(...mervalValues, MERVAL_USD_BASE);
  const mervalPad = Math.max(80, Math.round((maxMerval - minMerval) * 0.25));
  const mervalDomain: [number, number] = [
    Math.max(150, Math.floor((minMerval - mervalPad) / 50) * 50),
    Math.ceil((maxMerval + mervalPad) / 50) * 50,
  ];

  const riskValues = chartData
    .flatMap((d) => [d.countryRiskBps, d.ghostCountryRiskBps])
    .filter((v): v is number => typeof v === 'number');
  const minRisk = Math.min(...riskValues);
  const maxRisk = Math.max(...riskValues);
  const riskPad = Math.max(120, Math.round((maxRisk - minRisk) * 0.3));
  const riskDomain: [number, number] = [
    Math.max(250, Math.floor((minRisk - riskPad) / 50) * 50),
    Math.ceil((maxRisk + riskPad) / 50) * 50,
  ];

  return (
    <div data-testid="capital-markets-panel" className="space-y-3">
      {/* Header Market KPIs: S&P Merval (USD CCL), Riesgo País (pb), Bono AL30D */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        {/* S&P Merval USD CCL */}
        <div
          data-testid="market-kpi-merval"
          className="px-3 py-2 rounded-md bg-[#0E131D] border border-[#1E2636] flex flex-col justify-between gap-1"
        >
          <div className="flex items-center justify-between gap-1.5">
            <span className="text-[11px] font-medium text-slate-400 whitespace-nowrap">
              S&amp;P Merval USD
            </span>
            <span
              className={`font-mono tabular-nums text-[10px] font-semibold whitespace-nowrap ${
                currentMarkets.mervalMonthlyChangePct > 0
                  ? 'text-emerald-400'
                  : currentMarkets.mervalMonthlyChangePct < 0
                    ? 'text-red-400'
                    : 'text-slate-400'
              }`}
            >
              {formatSignedDelta(currentMarkets.mervalMonthlyChangePct, 1, '%')}
            </span>
          </div>
          <div className="flex items-baseline justify-between gap-1.5 font-mono tabular-nums">
            <span
              data-testid="merval-usd-value"
              className="text-base font-bold text-slate-50 whitespace-nowrap"
            >
              {currentMarkets.mervalUsd.toLocaleString('es-AR')} pts
            </span>
            <span className="text-[10px] text-slate-500 whitespace-nowrap">
              Base {MERVAL_USD_BASE.toLocaleString('es-AR')}
            </span>
          </div>
          <div className="pt-1 border-t border-[#1A2230] flex items-center justify-between gap-1.5 text-[10px] font-mono tabular-nums">
            <span className="text-slate-400 font-sans whitespace-nowrap">Proy.</span>
            <span
              data-testid="merval-projected-value"
              className={`whitespace-nowrap ${
                livePreview.mervalProjectedChangePct >= 0.8
                  ? 'text-emerald-400 font-semibold'
                  : livePreview.mervalProjectedChangePct <= -0.8
                    ? 'text-red-400 font-semibold'
                    : 'text-slate-300'
              }`}
            >
              {livePreview.mervalProjectedUsd.toLocaleString('es-AR')} (
              {formatSignedDelta(livePreview.mervalProjectedChangePct, 1, '%')})
            </span>
          </div>
        </div>

        {/* Riesgo País (EMBI+ pb) */}
        <div
          data-testid="market-kpi-country-risk"
          className="px-3 py-2 rounded-md bg-[#0E131D] border border-[#1E2636] flex flex-col justify-between gap-1"
        >
          <div className="flex items-center justify-between gap-1.5">
            <span className="text-[11px] font-medium text-slate-400 whitespace-nowrap">
              Riesgo País (EMBI+)
            </span>
            <span className={`text-[10px] font-semibold whitespace-nowrap ${riskTone.textClass}`}>
              {riskTone.label}
            </span>
          </div>
          <div className="flex items-baseline justify-between gap-1.5 font-mono tabular-nums">
            <span
              data-testid="country-risk-value"
              className={`text-base font-bold whitespace-nowrap ${riskTone.textClass}`}
            >
              {currentMarkets.countryRiskBps.toLocaleString('es-AR')} pb
            </span>
            <span
              className={`text-[10px] whitespace-nowrap ${
                currentMarkets.countryRiskDeltaBps < 0
                  ? 'text-emerald-400'
                  : currentMarkets.countryRiskDeltaBps > 0
                    ? 'text-red-400'
                    : 'text-slate-500'
              }`}
            >
              {formatSignedBps(currentMarkets.countryRiskDeltaBps)}
            </span>
          </div>
          <div className="pt-1 border-t border-[#1A2230] flex items-center justify-between gap-1.5 text-[10px] font-mono tabular-nums">
            <span className="text-slate-400 font-sans whitespace-nowrap">Proy.</span>
            <span
              data-testid="country-risk-projected-value"
              className={`whitespace-nowrap ${
                livePreview.countryRiskDeltaBps <= -25
                  ? 'text-emerald-400 font-semibold'
                  : livePreview.countryRiskDeltaBps >= 25
                    ? 'text-red-400 font-semibold'
                    : 'text-slate-300'
              }`}
            >
              {livePreview.countryRiskProjectedBps.toLocaleString('es-AR')} pb (
              {formatSignedBps(livePreview.countryRiskDeltaBps)})
            </span>
          </div>
        </div>

        {/* Bono Soberano Referencia AL30D */}
        <div
          data-testid="market-kpi-al30d"
          className="px-3 py-2 rounded-md bg-[#0E131D] border border-[#1E2636] flex flex-col justify-between gap-1"
        >
          <div className="flex items-center justify-between gap-1.5">
            <span className="text-[11px] font-medium text-slate-400 whitespace-nowrap">
              Bono AL30D
            </span>
            <span
              className={`font-mono tabular-nums text-[10px] font-semibold whitespace-nowrap ${
                currentMarkets.al30dMonthlyChangePct > 0
                  ? 'text-emerald-400'
                  : currentMarkets.al30dMonthlyChangePct < 0
                    ? 'text-red-400'
                    : 'text-slate-400'
              }`}
            >
              {formatSignedDelta(currentMarkets.al30dMonthlyChangePct, 1, '%')}
            </span>
          </div>
          <div className="flex items-baseline justify-between gap-1.5 font-mono tabular-nums">
            <span
              data-testid="al30d-parity-value"
              className="text-base font-bold text-sky-300 whitespace-nowrap"
            >
              USD {formatNumber(currentMarkets.al30dParityUsd, 2)}
            </span>
            <span className="text-[10px] text-slate-500 whitespace-nowrap">35–85 USD</span>
          </div>
          <div className="pt-1 border-t border-[#1A2230] flex items-center justify-between gap-1.5 text-[10px] font-mono tabular-nums">
            <span className="text-slate-400 font-sans whitespace-nowrap">Proy.</span>
            <span
              data-testid="al30d-projected-value"
              className={`whitespace-nowrap ${
                livePreview.al30dProjectedChangePct >= 0.8
                  ? 'text-emerald-400 font-semibold'
                  : livePreview.al30dProjectedChangePct <= -0.8
                    ? 'text-red-400 font-semibold'
                    : 'text-slate-300'
              }`}
            >
              USD {formatNumber(livePreview.al30dProjectedUsd, 2)} (
              {formatSignedDelta(livePreview.al30dProjectedChangePct, 1, '%')})
            </span>
          </div>
        </div>
      </div>

      {/* Monthly Evolution Chart: S&P Merval (USD CCL) vs Riesgo País (pb) */}
      <div className="h-[155px] w-full" data-testid="merval-evolution-chart">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={chartData} margin={{ top: 6, right: 8, left: -6, bottom: 0 }}>
            <CartesianGrid stroke="#1E2636" strokeDasharray="3 3" vertical={false} />
            <XAxis
              dataKey="dateLabel"
              tick={{ fill: '#94A3B8', fontSize: 10, fontFamily: 'JetBrains Mono' }}
              axisLine={{ stroke: '#222B3B' }}
              tickLine={false}
            />
            <YAxis
              yAxisId="left"
              domain={mervalDomain}
              tick={{ fill: '#10B981', fontSize: 10, fontFamily: 'JetBrains Mono' }}
              axisLine={false}
              tickLine={false}
              width={44}
            />
            <YAxis
              yAxisId="right"
              orientation="right"
              domain={riskDomain}
              tick={{ fill: '#F59E0B', fontSize: 10, fontFamily: 'JetBrains Mono' }}
              axisLine={false}
              tickLine={false}
              width={44}
            />
            <Tooltip content={<MarketsChartTooltip />} />
            <ReferenceLine
              yAxisId="left"
              y={MERVAL_USD_BASE}
              stroke="#334155"
              strokeDasharray="4 4"
            />
            <Area
              yAxisId="left"
              type="monotone"
              dataKey="mervalUsd"
              name="S&P Merval (USD)"
              stroke="#10B981"
              fill="#10B981"
              fillOpacity={0.13}
              strokeWidth={2}
              dot={{ r: 3, fill: '#10B981', strokeWidth: 0 }}
              isAnimationActive={false}
            />
            <Line
              yAxisId="left"
              type="monotone"
              dataKey="ghostMervalUsd"
              name="Merval Proyectado"
              stroke="#34D399"
              strokeWidth={2}
              strokeDasharray="4 4"
              isAnimationActive={false}
              dot={{ r: 4, fill: '#0B0E14', stroke: '#34D399', strokeWidth: 2 }}
            />
            <Line
              yAxisId="right"
              type="monotone"
              dataKey="countryRiskBps"
              name="Riesgo País (pb)"
              stroke="#F59E0B"
              strokeWidth={1.75}
              dot={{ r: 2.5, fill: '#F59E0B', strokeWidth: 0 }}
              isAnimationActive={false}
            />
            <Line
              yAxisId="right"
              type="monotone"
              dataKey="ghostCountryRiskBps"
              name="Riesgo País Proy."
              stroke="#FBBF24"
              strokeWidth={1.75}
              strokeDasharray="4 4"
              isAnimationActive={false}
              dot={{ r: 3.5, fill: '#0B0E14', stroke: '#FBBF24', strokeWidth: 1.75 }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {/* Panel Líder de Acciones Argentinas (ADRs en USD) + Preview en Vivo */}
      <div className="rounded-md border border-[#1E2636] bg-[#0E131D] overflow-hidden">
        <div className="px-3.5 py-2 border-b border-[#1A2230] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs">
            <h3 className="font-display font-semibold text-slate-100">
              Panel Líder · ADRs Argentinos (USD)
            </h3>
            <span className="text-slate-600" aria-hidden="true">
              ·
            </span>
            <span className="text-[11px] text-slate-400">6 sectores clave</span>
          </div>
          <span
            data-testid="markets-live-preview-status"
            className={`text-[11px] font-mono ${
              hasModifiedControls ? 'text-amber-400 font-semibold' : 'text-slate-400'
            }`}
          >
            {hasModifiedControls
              ? 'Preview en vivo actualizado por tus controles'
              : 'Mueve los controles para ver reacción sectorial en vivo'}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse" data-testid="adr-panel-table">
            <thead>
              <tr className="border-b border-[#1A2230] text-[10px] font-mono text-slate-500">
                <th className="py-1.5 pl-3.5 pr-2 font-medium">Ticker / Empresa</th>
                <th className="py-1.5 px-2 font-medium text-right">ADR USD</th>
                <th className="py-1.5 px-2 font-medium text-right">Var. Mes</th>
                <th className="py-1.5 px-2 font-medium">Sensibilidad / Motivo</th>
                <th className="py-1.5 pl-2 pr-3.5 font-medium text-right whitespace-nowrap">
                  Preview Turno
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#171F2E] text-xs">
              {currentMarkets.equities.map((stock) => {
                const preview = livePreview.equities[stock.ticker];
                const stanceVisual = getStanceVisual(preview.stance);
                const activeReason = hasModifiedControls ? preview.reason : stock.driverLabel;
                return (
                  <tr
                    key={stock.ticker}
                    data-testid={`adr-row-${stock.ticker}`}
                    className="hover:bg-[#131B29]/75 transition-colors"
                  >
                    <td className="py-1.5 pl-3.5 pr-2 align-middle">
                      <div className="flex items-baseline gap-1.5">
                        <span className="font-mono font-bold text-slate-50">{stock.ticker}</span>
                        <span className="text-[11px] text-slate-400 truncate max-w-[130px]">
                          {stock.name}
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-500">{stock.sector}</div>
                    </td>
                    <td className="py-1.5 px-2 text-right font-mono tabular-nums text-slate-100 whitespace-nowrap align-middle">
                      ${formatNumber(stock.priceUsd, 2)}
                    </td>
                    <td
                      className={`py-1.5 px-2 text-right font-mono tabular-nums whitespace-nowrap align-middle ${
                        stock.monthlyChangePct > 0
                          ? 'text-emerald-400'
                          : stock.monthlyChangePct < 0
                            ? 'text-red-400'
                            : 'text-slate-400'
                      }`}
                    >
                      {formatSignedDelta(stock.monthlyChangePct, 1, '%')}
                    </td>
                    <td className="py-1.5 px-2 text-[11px] text-slate-300 leading-snug align-middle">
                      {activeReason}
                    </td>
                    <td className="py-1.5 pl-2 pr-3.5 text-right font-mono tabular-nums whitespace-nowrap align-middle">
                      <div
                        data-testid={`adr-preview-${stock.ticker}`}
                        className={`text-[11px] font-semibold ${stanceVisual.textClass}`}
                      >
                        {preview.stanceLabel}
                      </div>
                      <div className={`text-[10px] ${stanceVisual.deltaClass}`}>
                        {formatSignedDelta(preview.projectedChangePct, 1, '%')}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
