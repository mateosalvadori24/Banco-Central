import {
  Activity,
  BarChart3,
  Factory,
  Gauge,
  Landmark,
  TrendingDown,
  TrendingUp,
  Users,
} from 'lucide-react';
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
import { normalizeNationalAccountsState } from '../engine/nationalAccountsEngine';
import type { MacroSnapshot } from '../simulation/types';
import { formatInteger, formatNumber, formatSignedDelta } from '../utils/formatters';

interface NationalAccountsTabProps {
  history: MacroSnapshot[];
  projectedNext: MacroSnapshot;
}

interface GdpChartPoint {
  dateLabel: string;
  month: number;
  pbiRealIndice?: number;
  ghostPbiReal?: number;
  pbiNominalUSD?: number;
  ghostPbiUsd?: number;
  emaeMensual: number;
  deudaPbiRatio: number;
  isGhostPoint?: boolean;
}

interface GdpTooltipItem {
  name: string;
  value: number;
  color: string;
  dataKey: string;
  payload?: GdpChartPoint;
}

function NationalAccountsTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: GdpTooltipItem[];
  label?: string;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const pt = payload[0]?.payload;
  const isGhost = Boolean(pt?.isGhostPoint);
  const visible = isGhost
    ? payload.filter((p) => p.dataKey.startsWith('ghost'))
    : payload.filter((p) => !p.dataKey.startsWith('ghost'));

  return (
    <div className="bg-[#0E131D] border border-[#2D384D] rounded px-3 py-2 shadow-lg text-xs">
      <div className="font-mono text-slate-200 font-semibold pb-1 mb-1 border-b border-[#1E2636] flex items-center justify-between gap-3">
        <span>{label}</span>
        {isGhost && <span className="text-[10px] text-amber-400">Proyección 1M</span>}
      </div>
      <div className="space-y-1 font-mono tabular-nums">
        {visible.map((entry) => (
          <div key={entry.dataKey} className="flex items-center justify-between gap-4">
            <span style={{ color: entry.color }}>{entry.name}</span>
            <span className="text-slate-100 font-medium">
              {entry.dataKey.toLowerCase().includes('usd')
                ? `USD ${formatNumber(entry.value, 1)}B`
                : `${formatNumber(entry.value, 1)} pts`}
            </span>
          </div>
        ))}
        {pt && (
          <div className="pt-1 mt-1 border-t border-[#1E2636] flex items-center justify-between gap-4 text-[11px] text-slate-400">
            <span>EMAE m/m · Deuda/PBI</span>
            <span className="text-slate-200">
              {formatSignedDelta(pt.emaeMensual, 2, '%')} · {formatNumber(pt.deudaPbiRatio, 1)}%
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

export function NationalAccountsTab({ history, projectedNext }: NationalAccountsTabProps) {
  const current = history[history.length - 1];
  const na = normalizeNationalAccountsState(current?.nationalAccounts, current);
  const projNa = normalizeNationalAccountsState(projectedNext?.nationalAccounts, projectedNext);

  // Build month-by-month evolution chart from Month 1 onward (+ 1M ghost projection)
  const mandateHistory = history.filter((s) => s.month >= 1);
  const seriesSource = mandateHistory.length > 0 ? mandateHistory : history.slice(-1);

  const chartData: GdpChartPoint[] = seriesSource.map((snap, idx) => {
    const snapNa = normalizeNationalAccountsState(snap.nationalAccounts, snap);
    const isLast = idx === seriesSource.length - 1;
    return {
      dateLabel: snap.dateLabel,
      month: snap.month,
      pbiRealIndice: snapNa.pbiRealIndice,
      pbiNominalUSD: snapNa.pbiNominalUSD,
      ghostPbiReal: isLast ? snapNa.pbiRealIndice : undefined,
      ghostPbiUsd: isLast ? snapNa.pbiNominalUSD : undefined,
      emaeMensual: snapNa.emaeMensual,
      deudaPbiRatio: snapNa.deudaPbiRatio,
    };
  });

  chartData.push({
    dateLabel: `${projectedNext.dateLabel} (Proy.)`,
    month: projectedNext.month,
    ghostPbiReal: projNa.pbiRealIndice,
    ghostPbiUsd: projNa.pbiNominalUSD,
    emaeMensual: projNa.emaeMensual,
    deudaPbiRatio: projNa.deudaPbiRatio,
    isGhostPoint: true,
  });

  const demandItems = [
    {
      key: 'C',
      name: 'Consumo Privado (C)',
      sharePct: na.aggregateDemand.consumptionSharePct,
      contributionPp: na.aggregateDemand.consumptionContributionPp,
      yoyPct: na.aggregateDemand.consumptionYoyPct,
      barColor: 'bg-sky-400',
      detail: 'Salario real, masa salarial, crédito familiar e inflación.',
    },
    {
      key: 'I',
      name: 'Inversión Bruta / IBIF (I)',
      sharePct: na.aggregateDemand.investmentSharePct,
      contributionPp: na.aggregateDemand.investmentContributionPp,
      yoyPct: na.aggregateDemand.investmentYoyPct,
      barColor: 'bg-amber-400',
      detail: 'Tasas reales, crédito privado/UVA, RIGI y obra pública.',
    },
    {
      key: 'G',
      name: 'Gasto Público (G)',
      sharePct: na.aggregateDemand.publicSpendingSharePct,
      contributionPp: na.aggregateDemand.publicSpendingContributionPp,
      yoyPct: na.aggregateDemand.publicSpendingYoyPct,
      barColor: 'bg-indigo-400',
      detail: 'Consumo público, transferencias y ejecución presupuestaria.',
    },
    {
      key: 'XM',
      name: 'Saldo Comercial (X - M)',
      sharePct: na.aggregateDemand.netExportsSharePct,
      contributionPp: na.aggregateDemand.netExportsContributionPp,
      yoyPct: na.aggregateDemand.netExportsYoyPct,
      barColor: na.aggregateDemand.netExportsSharePct >= 0 ? 'bg-emerald-400' : 'bg-red-400',
      detail: 'ITCRM, cosecha, precios de commodities y elasticidad importadora.',
    },
  ];

  const sectors = [
    {
      id: 'agro',
      name: 'Agro y Pesca',
      yoy: na.sectoralEmae.agroPescaYoyPct,
      weightLabel: '10% PBI',
      driver: 'Cosecha, commodities y tipo de cambio real',
    },
    {
      id: 'industria',
      name: 'Industria y Construcción',
      yoy: na.sectoralEmae.industriaConstruccionYoyPct,
      weightLabel: '22% PBI',
      driver: 'Tasas reales, insumos importados y crédito UVA',
    },
    {
      id: 'servicios',
      name: 'Comercio y Servicios',
      yoy: na.sectoralEmae.comercioServiciosYoyPct,
      weightLabel: '57% PBI',
      driver: 'Salario real, consumo masivo y liquidez',
    },
    {
      id: 'energia',
      name: 'Energía y Minería',
      yoy: na.sectoralEmae.energiaMineriaYoyPct,
      weightLabel: '11% PBI',
      driver: 'Vaca Muerta, litio/cobre, RIGI e infraestructura',
    },
  ];

  const uciiPct = na.uciiPct;
  const uciiTone =
    uciiPct < 56
      ? { label: 'Capacidad Ociosa Severa', cls: 'text-red-400', bar: 'bg-red-500' }
      : uciiPct < 63
        ? { label: 'Actividad Fría', cls: 'text-amber-300', bar: 'bg-amber-400' }
        : uciiPct <= 75
          ? { label: 'Operación Equilibrada', cls: 'text-emerald-400', bar: 'bg-emerald-400' }
          : { label: 'Tensión de Capacidad', cls: 'text-sky-300', bar: 'bg-sky-400' };

  const uciiGaugeLeftPct = Math.max(0, Math.min(100, ((uciiPct - 40) / 50) * 100));
  const fiscalIsSurplus = na.deficitFiscalPbi >= 0;

  return (
    <div data-testid="national-accounts-panel" className="space-y-4">
      {/* 1. Executive Summary Strip (4 Single-Elevation Tiles in 2x2 Spacious Grid) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div
          data-testid="na-card-pbi-nominal"
          className="rounded-md border border-[#1E2636] bg-[#0B101B] p-3"
        >
          <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
            <span>PBI Nominal (USD)</span>
            <Landmark className="w-3.5 h-3.5 text-amber-400 shrink-0" aria-hidden="true" />
          </div>
          <div className="mt-1.5 font-mono tabular-nums text-lg font-semibold text-slate-50 whitespace-nowrap">
            USD {formatNumber(na.pbiNominalUSD, 1)}B
          </div>
          <div className="mt-1 text-[11px] font-mono tabular-nums text-slate-400 flex items-center justify-between gap-2">
            <span>{current && current.month <= 1 ? 'Base inicial:' : 'Var. último mes:'}</span>
            <span
              className={`whitespace-nowrap ${
                na.driversLastTurn.nominalUsdDeltaB > 0
                  ? 'text-emerald-400'
                  : na.driversLastTurn.nominalUsdDeltaB < 0
                    ? 'text-red-400'
                    : 'text-slate-300'
              }`}
            >
              {current && current.month <= 1 && na.driversLastTurn.nominalUsdDeltaB === 0
                ? 'Mes 1 (Herencia)'
                : formatSignedDelta(na.driversLastTurn.nominalUsdDeltaB, 1, 'B')}
            </span>
          </div>
        </div>

        <div
          data-testid="na-card-pbi-real"
          className="rounded-md border border-[#1E2636] bg-[#0B101B] p-3"
        >
          <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
            <span>PBI Real (Base 100)</span>
            <Activity className="w-3.5 h-3.5 text-sky-400 shrink-0" aria-hidden="true" />
          </div>
          <div className="mt-1.5 flex items-baseline justify-between gap-2">
            <span className="font-mono tabular-nums text-lg font-semibold text-sky-300 whitespace-nowrap">
              {formatNumber(na.pbiRealIndice, 1)}
            </span>
            <span
              className={`font-mono tabular-nums text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap ${
                na.emaeInteranual > 0
                  ? 'text-emerald-400'
                  : na.emaeInteranual < 0
                    ? 'text-red-400'
                    : 'text-slate-400'
              }`}
            >
              {na.emaeInteranual >= 0 ? (
                <TrendingUp className="w-3 h-3 shrink-0" aria-hidden="true" />
              ) : (
                <TrendingDown className="w-3 h-3 shrink-0" aria-hidden="true" />
              )}
              {formatSignedDelta(na.emaeInteranual, 1, '%')} i.a.
            </span>
          </div>
          <div className="mt-1 text-[11px] font-mono tabular-nums text-slate-400 flex items-center justify-between gap-2">
            <span>EMAE desestac.:</span>
            <span
              className={`whitespace-nowrap ${
                na.emaeMensual > 0
                  ? 'text-emerald-400'
                  : na.emaeMensual < 0
                    ? 'text-red-400'
                    : 'text-slate-400'
              }`}
            >
              {formatSignedDelta(na.emaeMensual, 2, '%')} m/m
            </span>
          </div>
        </div>

        <div
          data-testid="na-card-debt-gdp"
          className="rounded-md border border-[#1E2636] bg-[#0B101B] p-3"
        >
          <div className="flex items-center justify-between gap-1 text-[11px] text-slate-400">
            <span>Deuda Pública / PBI</span>
            <BarChart3 className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
          </div>
          <div
            className={`mt-1.5 font-mono tabular-nums text-lg font-semibold ${
              na.deudaPbiRatio <= 62
                ? 'text-emerald-400'
                : na.deudaPbiRatio >= 85
                  ? 'text-red-400'
                  : 'text-amber-300'
            }`}
          >
            {formatNumber(na.deudaPbiRatio, 1)}%
          </div>
          <div className="mt-1 text-[10.5px] font-mono tabular-nums text-slate-400 flex items-center justify-between gap-1">
            <span>Stock consolidado:</span>
            <span className="text-slate-200">USD {formatNumber(na.publicDebtTotalUsdB, 1)}B</span>
          </div>
        </div>

        <div
          data-testid="na-card-fiscal-gdp"
          className="rounded-md border border-[#1E2636] bg-[#0B101B] p-3"
        >
          <div className="flex items-center justify-between gap-1 text-[11px] text-slate-400">
            <span>Resultado Fiscal / PBI</span>
            <Users className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
          </div>
          <div
            className={`mt-1.5 font-mono tabular-nums text-lg font-semibold ${
              fiscalIsSurplus
                ? 'text-emerald-400'
                : na.deficitFiscalPbi <= -3.5
                  ? 'text-red-400'
                  : 'text-amber-300'
            }`}
          >
            {formatSignedDelta(na.deficitFiscalPbi, 2, '%')}
          </div>
          <div className="mt-1 text-[10.5px] font-mono tabular-nums text-slate-400 flex items-center justify-between gap-1">
            <span>Anualizado:</span>
            <span className={fiscalIsSurplus ? 'text-emerald-400' : 'text-amber-300'}>
              {fiscalIsSurplus ? 'Superávit Prim.' : 'Déficit Fiscal'}
            </span>
          </div>
        </div>
      </div>

      {/* 2. Dual-Axis Evolution Chart: Real GDP (Base 100) vs Nominal GDP (USD B) */}
      <section
        data-testid="national-accounts-chart-section"
        className="rounded-md border border-[#1E2636] bg-[#0B101B] p-3.5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 mb-2 border-b border-[#1A2230]">
          <div>
            <h3 className="text-xs font-semibold text-slate-100">
              Evolución del PBI Real (Base 100) y PBI Nominal en Dólares
            </h3>
            <p className="text-[11px] text-slate-400">
              Serie mensual desde el Mes 1 del mandato con proyección fantasma al próximo cierre.
            </p>
          </div>
          <div className="flex items-center gap-4 text-[11px] font-mono tabular-nums">
            <span className="inline-flex items-center gap-1.5 text-sky-300">
              <span className="w-3 h-0.5 bg-sky-400 inline-block" aria-hidden="true" />
              PBI Real (Base 100)
            </span>
            <span className="inline-flex items-center gap-1.5 text-amber-300">
              <span className="w-3 h-0.5 bg-amber-400 inline-block" aria-hidden="true" />
              PBI Nominal (USD B)
            </span>
          </div>
        </div>

        <div className="h-[235px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={chartData} margin={{ top: 8, right: 14, left: 0, bottom: 2 }}>
              <defs>
                <linearGradient id="pbiRealFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#38BDF8" stopOpacity={0.22} />
                  <stop offset="95%" stopColor="#38BDF8" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="#1A2230" strokeDasharray="3 3" vertical={false} />
              <XAxis
                dataKey="dateLabel"
                stroke="#64748B"
                tick={{ fill: '#94A3B8', fontSize: 10 }}
                tickLine={false}
              />
              <YAxis
                yAxisId="real"
                orientation="left"
                domain={['auto', 'auto']}
                stroke="#38BDF8"
                tick={{ fill: '#7DD3FC', fontSize: 10 }}
                tickLine={false}
                width={42}
              />
              <YAxis
                yAxisId="usd"
                orientation="right"
                domain={['auto', 'auto']}
                stroke="#F59E0B"
                tick={{ fill: '#FCD34D', fontSize: 10 }}
                tickLine={false}
                width={50}
                tickFormatter={(v: number) => `$${Math.round(v)}B`}
              />
              <Tooltip content={<NationalAccountsTooltip />} />
              <ReferenceLine yAxisId="real" y={100} stroke="#334155" strokeDasharray="4 4" />
              <Area
                yAxisId="real"
                type="monotone"
                dataKey="pbiRealIndice"
                name="PBI Real (Base 100)"
                stroke="#38BDF8"
                strokeWidth={2}
                fill="url(#pbiRealFill)"
                dot={{ r: 2.5, fill: '#38BDF8' }}
                activeDot={{ r: 4 }}
              />
              <Line
                yAxisId="real"
                type="monotone"
                dataKey="ghostPbiReal"
                name="PBI Real (Proy.)"
                stroke="#38BDF8"
                strokeWidth={1.8}
                strokeDasharray="4 4"
                dot={{ r: 3, fill: '#0E131D', stroke: '#38BDF8', strokeWidth: 1.5 }}
              />
              <Line
                yAxisId="usd"
                type="monotone"
                dataKey="pbiNominalUSD"
                name="PBI Nominal (USD B)"
                stroke="#F59E0B"
                strokeWidth={2}
                dot={{ r: 2.5, fill: '#F59E0B' }}
                activeDot={{ r: 4 }}
              />
              <Line
                yAxisId="usd"
                type="monotone"
                dataKey="ghostPbiUsd"
                name="PBI Nominal USD (Proy.)"
                stroke="#F59E0B"
                strokeWidth={1.8}
                strokeDasharray="4 4"
                dot={{ r: 3, fill: '#0E131D', stroke: '#F59E0B', strokeWidth: 1.5 }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* 3. Aggregate Demand Breakdown: Y = C + I + G + (X - M) */}
      <section
        data-testid="national-accounts-aggregate-demand"
        className="rounded-md border border-[#1E2636] bg-[#0B101B] p-3.5 space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#1A2230]">
          <div>
            <h3 className="text-xs font-semibold text-slate-100">
              Desglose por Demanda Agregada (Y = C + I + G + X − M)
            </h3>
            <p className="text-[11px] text-slate-400">
              Participación sobre el PBI y contribución en puntos porcentuales al crecimiento interanual.
            </p>
          </div>
          <div className="font-mono tabular-nums text-[11px] text-slate-300">
            Crecimiento total:{' '}
            <span
              className={
                na.emaeInteranual >= 0 ? 'text-emerald-400 font-semibold' : 'text-red-400 font-semibold'
              }
            >
              {formatSignedDelta(na.emaeInteranual, 1, '% i.a.')}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {demandItems.map((item) => {
            const barWidth = Math.max(4, Math.min(100, Math.abs(item.sharePct)));
            return (
              <div
                key={item.key}
                data-testid={`demand-card-${item.key}`}
                className="rounded border border-[#1E2636] bg-[#0E1524] p-2.5 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-100">{item.name}</span>
                  <span className="font-mono tabular-nums text-xs font-semibold text-slate-200">
                    {formatNumber(item.sharePct, 1)}% PBI
                  </span>
                </div>
                <div className="h-1.5 w-full bg-[#192234] rounded-xs overflow-hidden">
                  <div
                    className={`h-full ${item.barColor} transition-all duration-300`}
                    style={{ width: `${barWidth}%` }}
                  />
                </div>
                <div className="flex items-center justify-between gap-2 text-[11px] font-mono tabular-nums">
                  <span className="text-slate-400">
                    Var. i.a.:{' '}
                    <span
                      className={
                        item.yoyPct > 0
                          ? 'text-emerald-400'
                          : item.yoyPct < 0
                            ? 'text-red-400'
                            : 'text-slate-300'
                      }
                    >
                      {formatSignedDelta(item.yoyPct, 1, '%')}
                    </span>
                  </span>
                  <span className="text-slate-400">
                    Aporte:{' '}
                    <span
                      className={
                        item.contributionPp > 0
                          ? 'text-emerald-400 font-semibold'
                          : item.contributionPp < 0
                            ? 'text-red-400 font-semibold'
                            : 'text-slate-300'
                      }
                    >
                      {formatSignedDelta(item.contributionPp, 2, ' pp')}
                    </span>
                  </span>
                </div>
                <p className="text-[10.5px] text-slate-500 leading-snug">{item.detail}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 4. Sectoral EMAE (% i.a.) + Industrial Capacity Thermometer (UCII %) & Per Capita GDP */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
        {/* Sectoral EMAE */}
        <section
          data-testid="national-accounts-sectoral-emae"
          className="lg:col-span-7 rounded-md border border-[#1E2636] bg-[#0B101B] p-3.5 space-y-3"
        >
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#1A2230]">
            <div className="flex items-center gap-2">
              <Factory className="w-4 h-4 text-sky-400 shrink-0" aria-hidden="true" />
              <div>
                <h3 className="text-xs font-semibold text-slate-100">
                  Desglose Sectorial del EMAE (% interanual)
                </h3>
                <p className="text-[10.5px] text-slate-400">
                  Dinámica productiva por rama de actividad económica.
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            {sectors.map((sec) => {
              const clampedMag = Math.min(100, (Math.abs(sec.yoy) / 20) * 100);
              const isPos = sec.yoy >= 0;
              return (
                <div key={sec.id} data-testid={`sector-emae-${sec.id}`} className="space-y-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <div className="flex items-baseline gap-2 min-w-0">
                      <span className="text-xs font-medium text-slate-100 truncate">{sec.name}</span>
                      <span className="text-[10px] font-mono text-slate-500 whitespace-nowrap">
                        {sec.weightLabel}
                      </span>
                    </div>
                    <span
                      className={`font-mono tabular-nums text-xs font-semibold whitespace-nowrap ${
                        sec.yoy > 0.2
                          ? 'text-emerald-400'
                          : sec.yoy < -0.2
                            ? 'text-red-400'
                            : 'text-slate-300'
                      }`}
                    >
                      {formatSignedDelta(sec.yoy, 1, '% i.a.')}
                    </span>
                  </div>
                  {/* Diverging zero-centered bar */}
                  <div className="grid grid-cols-2 items-center h-2 bg-[#141C2B] rounded-xs overflow-hidden">
                    <div className="flex justify-end h-full border-r border-slate-600/60">
                      {!isPos && (
                        <div
                          className="h-full bg-red-500/85 transition-all duration-300"
                          style={{ width: `${clampedMag}%` }}
                        />
                      )}
                    </div>
                    <div className="flex justify-start h-full">
                      {isPos && (
                        <div
                          className="h-full bg-emerald-400/85 transition-all duration-300"
                          style={{ width: `${clampedMag}%` }}
                        />
                      )}
                    </div>
                  </div>
                  <div className="text-[10px] text-slate-500">{sec.driver}</div>
                </div>
              );
            })}
          </div>
        </section>

        {/* UCII Thermometer + Per Capita GDP + Nominal USD Transmission */}
        <section
          data-testid="national-accounts-ucii-thermometer"
          className="lg:col-span-5 rounded-md border border-[#1E2636] bg-[#0B101B] p-3.5 flex flex-col justify-between gap-3.5"
        >
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#1A2230]">
              <div className="flex items-center gap-2">
                <Gauge className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
                <h3 className="text-xs font-semibold text-slate-100">
                  Capacidad Instalada (UCII)
                </h3>
              </div>
              <span className={`text-[10.5px] font-medium ${uciiTone.cls}`}>{uciiTone.label}</span>
            </div>

            <div className="flex items-baseline justify-between">
              <span
                data-testid="val-ucii-pct"
                className={`font-mono tabular-nums text-2xl font-semibold ${uciiTone.cls}`}
              >
                {formatNumber(uciiPct, 1)}%
              </span>
              <span className="text-[10.5px] font-mono text-slate-400">Uso industrial instalado</span>
            </div>

            {/* Thermometer bar (40% to 90%) */}
            <div className="space-y-1">
              <div className="relative h-2.5 w-full rounded-xs bg-[#141C2B] overflow-hidden border border-[#222E44]">
                <div
                  className={`h-full ${uciiTone.bar} transition-all duration-300`}
                  style={{ width: `${uciiGaugeLeftPct}%` }}
                />
              </div>
              <div className="flex justify-between text-[9.5px] font-mono tabular-nums text-slate-500">
                <span>40%</span>
                <span>55% Recesión</span>
                <span>70% Normal</span>
                <span>90%</span>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-[#1A2230] space-y-2">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xs text-slate-400">PBI Per Cápita (USD)</span>
              <span
                data-testid="val-pbi-per-capita"
                className="font-mono tabular-nums text-base font-semibold text-slate-50"
              >
                USD {formatInteger(na.pbiPerCapitaUSD)}
              </span>
            </div>
            <div className="text-[10.5px] font-mono tabular-nums text-slate-500 flex justify-between">
              <span>Base poblacional INDEC:</span>
              <span>{na.populationMillions} millones hab.</span>
            </div>
          </div>

          <div className="pt-3 border-t border-[#1A2230] space-y-1.5 text-[10.5px] font-mono tabular-nums">
            <div className="text-slate-400 font-sans font-medium text-[11px]">
              Dinámica del PBI en USD (último turno)
            </div>
            <div className="flex justify-between text-slate-400">
              <span>Crecimiento Real (EMAE):</span>
              <span className={na.driversLastTurn.realGrowthPct >= 0 ? 'text-emerald-400' : 'text-red-400'}>
                {formatSignedDelta(na.driversLastTurn.realGrowthPct, 2, '%')}
              </span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>Inflación Interna (IPC):</span>
              <span className="text-amber-300">
                +{formatNumber(na.driversLastTurn.domesticInflationPct, 1)}%
              </span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>Variación TC Oficial:</span>
              <span className={na.driversLastTurn.fxVariationPct > 8 ? 'text-red-400' : 'text-sky-300'}>
                {formatSignedDelta(na.driversLastTurn.fxVariationPct, 1, '%')}
              </span>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
