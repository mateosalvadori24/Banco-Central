import { useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  BarChart3,
  Factory,
  Flame,
  Gauge,
  Globe2,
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
import {
  IBIF_POTENTIAL_THRESHOLD_PCT,
  UCII_OVERHEATING_THRESHOLD_PCT,
  normalizeNationalAccountsState,
} from '../engine/nationalAccountsEngine';
import type { BoardComplexityMode, MacroSnapshot } from '../simulation/types';
import { formatInteger, formatNumber, formatSignedDelta } from '../utils/formatters';

interface NationalAccountsTabProps {
  history: MacroSnapshot[];
  projectedNext: MacroSnapshot;
  boardMode?: BoardComplexityMode;
}

type ContributionHorizon = 'monthly' | 'quarterly' | 'annual';

interface GdpChartPoint {
  dateLabel: string;
  month: number;
  pbiRealIndice?: number;
  pbiPotencialIndice?: number;
  ghostPbiReal?: number;
  pbiNominalUSD?: number;
  ghostPbiUsd?: number;
  emaeMensual: number;
  deudaPbiRatio: number;
  outputGapPct: number;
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
    ? payload.filter((p) => p.dataKey.startsWith('ghost') || p.dataKey === 'pbiPotencialIndice')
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
          <div className="pt-1 mt-1 border-t border-[#1E2636] space-y-0.5 text-[11px] text-slate-400">
            <div className="flex items-center justify-between gap-4">
              <span>EMAE m/m · Brecha Prod.</span>
              <span className="text-slate-200">
                {formatSignedDelta(pt.emaeMensual, 2, '%')} · {formatSignedDelta(pt.outputGapPct, 1, '%')}
              </span>
            </div>
            <div className="flex items-center justify-between gap-4">
              <span>Deuda / PBI</span>
              <span className="text-slate-200">{formatNumber(pt.deudaPbiRatio, 1)}%</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function NationalAccountsTab({
  history,
  projectedNext,
  boardMode = 'full',
}: NationalAccountsTabProps) {
  const [horizon, setHorizon] = useState<ContributionHorizon>('quarterly');
  const isFullMode = boardMode === 'full';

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
      pbiPotencialIndice: snapNa.pbiPotencialIndice,
      pbiNominalUSD: snapNa.pbiNominalUSD,
      ghostPbiReal: isLast ? snapNa.pbiRealIndice : undefined,
      ghostPbiUsd: isLast ? snapNa.pbiNominalUSD : undefined,
      emaeMensual: snapNa.emaeMensual,
      deudaPbiRatio: snapNa.deudaPbiRatio,
      outputGapPct: snapNa.outputGapPct,
    };
  });

  chartData.push({
    dateLabel: `${projectedNext.dateLabel} (Proy.)`,
    month: projectedNext.month,
    pbiPotencialIndice: projNa.pbiPotencialIndice,
    ghostPbiReal: projNa.pbiRealIndice,
    ghostPbiUsd: projNa.pbiNominalUSD,
    emaeMensual: projNa.emaeMensual,
    deudaPbiRatio: projNa.deudaPbiRatio,
    outputGapPct: projNa.outputGapPct,
    isGhostPoint: true,
  });

  const activeHeadlineGrowth =
    horizon === 'monthly'
      ? { value: na.emaeMensual, suffix: '% m/m', label: 'EMAE mensual desestac.' }
      : horizon === 'quarterly'
        ? { value: na.emaeTrimestral, suffix: '% 3M', label: 'Variación trimestral (3M)' }
        : { value: na.emaeInteranual, suffix: '% i.a.', label: 'Variación interanual (12M)' };

  const pickContrib = (m: number, q: number, a: number) =>
    horizon === 'monthly' ? m : horizon === 'quarterly' ? q : a;

  const demandItems = [
    {
      key: 'C',
      name: 'Consumo Privado (C)',
      sharePct: na.aggregateDemand.consumptionSharePct,
      contributionPp: pickContrib(
        na.aggregateDemand.consumptionMonthlyContribPp,
        na.aggregateDemand.consumptionQuarterlyContribPp,
        na.aggregateDemand.consumptionContributionPp
      ),
      yoyPct: na.aggregateDemand.consumptionYoyPct,
      barColor: na.artificialConsumptionBoom ? 'bg-amber-400' : 'bg-sky-400',
      detail: na.artificialConsumptionBoom
        ? 'Alerta: consumo traccionado por emisión/tarifas pisadas (+IPC y +M).'
        : 'Salario real, crédito al consumo y desinflación genuina.',
      subTag: na.artificialConsumptionBoom ? 'Artificial (+IPC)' : '~65% PBI ref.',
      subTagClass: na.artificialConsumptionBoom ? 'text-amber-300' : 'text-slate-400',
    },
    {
      key: 'I',
      name: 'Inversión Bruta / IBIF (I)',
      sharePct: na.aggregateDemand.investmentSharePct,
      contributionPp: pickContrib(
        na.aggregateDemand.investmentMonthlyContribPp,
        na.aggregateDemand.investmentQuarterlyContribPp,
        na.aggregateDemand.investmentContributionPp
      ),
      yoyPct: na.aggregateDemand.investmentYoyPct,
      barColor: na.ibifExpandingPotential ? 'bg-emerald-400' : 'bg-amber-400',
      detail: `Construcción ${formatNumber(na.aggregateDemand.ibifConstructionPctGdp, 1)}% + Maq./Equipo ${formatNumber(na.aggregateDemand.ibifEquipmentPctGdp, 1)}% PBI.`,
      subTag: na.ibifExpandingPotential
        ? '>20% · Expande Potencial'
        : 'Meta >20% PBI',
      subTagClass: na.ibifExpandingPotential ? 'text-emerald-400' : 'text-slate-400',
    },
    {
      key: 'G',
      name: 'Gasto Público (G)',
      sharePct: na.aggregateDemand.publicSpendingSharePct,
      contributionPp: pickContrib(
        na.aggregateDemand.publicSpendingMonthlyContribPp,
        na.aggregateDemand.publicSpendingQuarterlyContribPp,
        na.aggregateDemand.publicSpendingContributionPp
      ),
      yoyPct: na.aggregateDemand.publicSpendingYoyPct,
      barColor: 'bg-indigo-400',
      detail: 'Multiplicador fiscal de corto plazo (expansión o consolidación).',
      subTag: na.aggregateDemand.publicSpendingYoyPct < -0.5 ? 'Consolidación' : 'Expansión fiscal',
      subTagClass: na.aggregateDemand.publicSpendingYoyPct < -0.5 ? 'text-sky-300' : 'text-amber-300',
    },
    {
      key: 'XM',
      name: 'Saldo Externo (X − M)',
      sharePct: na.aggregateDemand.netExportsSharePct,
      contributionPp: pickContrib(
        na.aggregateDemand.netExportsMonthlyContribPp,
        na.aggregateDemand.netExportsQuarterlyContribPp,
        na.aggregateDemand.netExportsContributionPp
      ),
      yoyPct: na.aggregateDemand.netExportsYoyPct,
      barColor: na.aggregateDemand.netExportsSharePct >= 0 ? 'bg-emerald-400' : 'bg-red-400',
      detail: `X: ${formatNumber(na.aggregateDemand.exportsSharePct, 1)}% (${formatSignedDelta(na.aggregateDemand.exportsYoyPct, 1, '%')}) · M: ${formatNumber(na.aggregateDemand.importsSharePct, 1)}% (${formatSignedDelta(na.aggregateDemand.importsYoyPct, 1, '%')}).`,
      subTag: `Elast. M: ${formatNumber(na.importElasticity, 2)}x`,
      subTagClass: na.stopAndGoMulcDemandUsdM > 140 ? 'text-amber-300' : 'text-slate-400',
    },
  ];

  const sectors = [
    {
      id: 'agro',
      name: 'Agro y Pesca',
      yoy: na.sectoralEmae.agroPescaYoyPct,
      weightLabel: '10% PBI',
      driver: 'Clima / sequía, cosecha, precios internacionales y retenciones',
    },
    {
      id: 'industria',
      name: 'Industria y Construcción',
      yoy: na.sectoralEmae.industriaConstruccionYoyPct,
      weightLabel: '22% PBI',
      driver: 'Tasas reales, crédito UVA, apertura comercial y obra pública',
    },
    {
      id: 'servicios',
      name: 'Comercio y Servicios',
      yoy: na.sectoralEmae.comercioServiciosYoyPct,
      weightLabel: '57% PBI',
      driver: 'Salario real, consumo masivo y balance turístico',
    },
    {
      id: 'energia',
      name: 'Energía, Minería y Vaca Muerta',
      yoy: na.sectoralEmae.energiaMineriaYoyPct,
      weightLabel: '11% PBI',
      driver: 'RIGI, tarifas de equilibrio e infraestructura energética',
    },
  ];

  const uciiPct = na.uciiPct;
  const uciiTone = na.overheatingActive
    ? { label: 'Recalentamiento (>82%)', cls: 'text-red-400', bar: 'bg-red-500' }
    : uciiPct < 56
      ? { label: 'Capacidad Ociosa Severa', cls: 'text-red-400', bar: 'bg-red-500' }
      : uciiPct < 65
        ? { label: 'Actividad Fría', cls: 'text-amber-300', bar: 'bg-amber-400' }
        : uciiPct <= UCII_OVERHEATING_THRESHOLD_PCT
          ? { label: 'Operación Equilibrada', cls: 'text-emerald-400', bar: 'bg-emerald-400' }
          : { label: 'Alta Carga (con IBIF)', cls: 'text-sky-300', bar: 'bg-sky-400' };

  const trajectoryTone =
    na.trajectoryShape === 'V' || na.trajectoryShape === 'expansion'
      ? 'text-emerald-400 border-emerald-500/40 bg-emerald-950/35'
      : na.trajectoryShape === 'Nike'
        ? 'text-sky-300 border-sky-500/40 bg-sky-950/35'
        : na.trajectoryShape === 'L'
          ? 'text-amber-300 border-amber-500/40 bg-amber-950/35'
          : 'text-red-400 border-red-500/40 bg-red-950/35';

  const uciiGaugeWidthPct = Math.max(0, Math.min(100, uciiPct));
  const fiscalIsSurplus = na.deficitFiscalPbi >= 0;

  return (
    <div data-testid="national-accounts-panel" className="space-y-4">
      {/* 1. INDEC Executive Summary Strip (4 Spacious Cards in 2x2 Grid) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div
          data-testid="na-card-pbi-nominal"
          className="rounded-md border border-[#1E2636] bg-[#0B101B] p-3"
        >
          <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
            <span>PBI Nominal (USD) · Per Cápita</span>
            <Landmark className="w-3.5 h-3.5 text-amber-400 shrink-0" aria-hidden="true" />
          </div>
          <div className="mt-1.5 flex items-baseline justify-between gap-2">
            <span className="font-mono tabular-nums text-lg font-semibold text-slate-50 whitespace-nowrap">
              USD {formatNumber(na.pbiNominalUSD, 1)}B
            </span>
            <span
              data-testid="val-pbi-per-capita"
              className="font-mono tabular-nums text-xs font-medium text-amber-300 whitespace-nowrap"
            >
              USD {formatInteger(na.pbiPerCapitaUSD)} / hab.
            </span>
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
                ? 'Mes 1 (47M hab.)'
                : formatSignedDelta(na.driversLastTurn.nominalUsdDeltaB, 1, 'B')}
            </span>
          </div>
        </div>

        <div
          data-testid="na-card-pbi-real"
          className="rounded-md border border-[#1E2636] bg-[#0B101B] p-3"
        >
          <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
            <span>EMAE · PBI Real (Base 100)</span>
            <Activity className="w-3.5 h-3.5 text-sky-400 shrink-0" aria-hidden="true" />
          </div>
          <div className="mt-1.5 flex items-baseline justify-between gap-2">
            <span className="font-mono tabular-nums text-lg font-semibold text-sky-300 whitespace-nowrap">
              {formatNumber(na.pbiRealIndice, 1)}
            </span>
            <div className="flex items-center gap-2 font-mono tabular-nums text-xs whitespace-nowrap">
              <span
                className={
                  na.emaeMensual > 0
                    ? 'text-emerald-400 font-semibold'
                    : na.emaeMensual < 0
                      ? 'text-red-400 font-semibold'
                      : 'text-slate-300'
                }
              >
                {formatSignedDelta(na.emaeMensual, 2, '%')} m/m
              </span>
              <span className="text-slate-600">·</span>
              <span
                className={`inline-flex items-center gap-0.5 font-semibold ${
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
          </div>
          <div className="mt-1 text-[11px] font-mono tabular-nums text-slate-400 flex items-center justify-between gap-2">
            <span>Arrastre estadístico año sig.:</span>
            <span
              data-testid="val-arrastre-estadistico"
              className={`font-semibold whitespace-nowrap ${
                na.arrastreEstadisticoPct > 0.2
                  ? 'text-emerald-400'
                  : na.arrastreEstadisticoPct < -0.2
                    ? 'text-red-400'
                    : 'text-slate-300'
              }`}
            >
              {formatSignedDelta(na.arrastreEstadisticoPct, 1, '%')}
            </span>
          </div>
        </div>

        <div
          data-testid="na-card-debt-gdp"
          className="rounded-md border border-[#1E2636] bg-[#0B101B] p-3"
        >
          <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
            <span>Solvencia · Deuda Pública / PBI</span>
            <BarChart3 className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
          </div>
          <div className="mt-1.5 flex items-baseline justify-between gap-2">
            <span
              className={`font-mono tabular-nums text-lg font-semibold whitespace-nowrap ${
                na.deudaPbiRatio <= 62
                  ? 'text-emerald-400'
                  : na.deudaPbiRatio >= 85
                    ? 'text-red-400'
                    : 'text-amber-300'
              }`}
            >
              {formatNumber(na.deudaPbiRatio, 1)}%
            </span>
            <span
              data-testid="val-trajectory-shape"
              className={`text-[10.5px] font-mono px-1.5 py-0.5 rounded border whitespace-nowrap ${trajectoryTone}`}
            >
              {na.trajectoryLabel}
            </span>
          </div>
          <div className="mt-1 text-[11px] font-mono tabular-nums text-slate-400 flex items-center justify-between gap-2">
            <span>Stock consolidado:</span>
            <span className="text-slate-200 whitespace-nowrap">
              USD {formatNumber(na.publicDebtTotalUsdB, 1)}B
            </span>
          </div>
        </div>

        <div
          data-testid="na-card-fiscal-gdp"
          className="rounded-md border border-[#1E2636] bg-[#0B101B] p-3"
        >
          <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
            <span>Resultado Fiscal / PBI · Output Gap</span>
            <Users className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
          </div>
          <div className="mt-1.5 flex items-baseline justify-between gap-2">
            <span
              className={`font-mono tabular-nums text-lg font-semibold whitespace-nowrap ${
                fiscalIsSurplus
                  ? 'text-emerald-400'
                  : na.deficitFiscalPbi <= -3.5
                    ? 'text-red-400'
                    : 'text-amber-300'
              }`}
            >
              {formatSignedDelta(na.deficitFiscalPbi, 2, '%')}
            </span>
            <span
              data-testid="val-output-gap"
              className={`font-mono tabular-nums text-xs font-semibold whitespace-nowrap ${
                na.outputGapPct > 2.5
                  ? 'text-red-400'
                  : na.outputGapPct < -3.0
                    ? 'text-amber-300'
                    : 'text-emerald-400'
              }`}
            >
              Gap {formatSignedDelta(na.outputGapPct, 1, '%')}
            </span>
          </div>
          <div className="mt-1 text-[11px] font-mono tabular-nums text-slate-400 flex items-center justify-between gap-2">
            <span>PBI Potencial:</span>
            <span className="text-slate-200 whitespace-nowrap">
              {formatNumber(na.pbiPotencialIndice, 1)} pts ({formatSignedDelta(na.potentialGrowthMonthlyPct, 2, '%/m')})
            </span>
          </div>
        </div>
      </div>

      {/* Live Structural Alerts (Overheating UCII > 82% or Artificial Consumption Boom) */}
      {(na.overheatingActive || na.artificialConsumptionBoom) && (
        <div
          data-testid="national-accounts-structural-alerts"
          className="space-y-2"
        >
          {na.overheatingActive && (
            <div
              data-testid="alert-ucii-overheating"
              className="rounded-md border border-red-500/45 bg-red-950/30 px-3 py-2 flex items-start gap-2.5 text-xs"
            >
              <Flame className="w-4 h-4 text-red-400 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-0.5">
                <div className="font-semibold text-red-300">
                  Recalentamiento de Capacidad Instalada (UCII {formatNumber(na.uciiPct, 1)}% &gt; 82%)
                </div>
                <p className="text-[11px] text-slate-300 leading-snug">
                  Sin inversión IBIF por encima del 20% del PBI (hoy {formatNumber(na.aggregateDemand.investmentSharePct, 1)}%), el estímulo adicional frena su impacto real y se filtra a{' '}
                  <span className="font-mono text-red-300 font-semibold">
                    +{formatNumber(na.overheatingInflationPp, 2)} pp
                  </span>{' '}
                  de inflación mensual.
                </p>
              </div>
            </div>
          )}
          {na.artificialConsumptionBoom && (
            <div
              data-testid="alert-artificial-consumption"
              className="rounded-md border border-amber-500/45 bg-amber-950/30 px-3 py-2 flex items-start gap-2.5 text-xs"
            >
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-0.5">
                <div className="font-semibold text-amber-300">
                  Consumo Privado Artificial (Emisión / Tarifas Pisadas)
                </div>
                <p className="text-[11px] text-slate-300 leading-snug">
                  La expansión del consumo sin ancla real añade{' '}
                  <span className="font-mono text-amber-300 font-semibold">
                    +{formatNumber(na.artificialConsumptionIpcPp, 2)} pp
                  </span>{' '}
                  al IPC y presiona importaciones en{' '}
                  <span className="font-mono text-amber-300 font-semibold">
                    USD {formatInteger(na.artificialConsumptionImportDrainUsdM)}M
                  </span>{' '}
                  sobre el MULC.
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 2. Dual-Axis Evolution Chart: Real GDP vs Potential GDP (Base 100) + Nominal USD GDP */}
      <section
        data-testid="national-accounts-chart-section"
        className="rounded-md border border-[#1E2636] bg-[#0B101B] p-3.5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 mb-2 border-b border-[#1A2230]">
          <div>
            <h3 className="text-xs font-semibold text-slate-100">
              Trayectoria del PBI Real vs. PBI Potencial (Base 100) y PBI en USD
            </h3>
            <p className="text-[11px] text-slate-400">
              Curva {na.trajectoryLabel} · Serie mensual INDEC desde Mes 1 con proyección fantasma 1M.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono tabular-nums">
            <span className="inline-flex items-center gap-1.5 text-sky-300">
              <span className="w-3 h-0.5 bg-sky-400 inline-block" aria-hidden="true" />
              PBI Real
            </span>
            <span className="inline-flex items-center gap-1.5 text-emerald-300">
              <span className="w-3 h-0.5 border-t border-dashed border-emerald-400 inline-block" aria-hidden="true" />
              PBI Potencial
            </span>
            <span className="inline-flex items-center gap-1.5 text-amber-300">
              <span className="w-3 h-0.5 bg-amber-400 inline-block" aria-hidden="true" />
              PBI Nominal (USD)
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
                dataKey="pbiPotencialIndice"
                name="PBI Potencial (Techo)"
                stroke="#34D399"
                strokeWidth={1.6}
                strokeDasharray="5 3"
                dot={false}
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

      {/* 3. Aggregate Demand Breakdown: Y = C + I + G + X - M with Monthly / Quarterly / YoY Contributions */}
      <section
        data-testid="national-accounts-aggregate-demand"
        className="rounded-md border border-[#1E2636] bg-[#0B101B] p-3.5 space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#1A2230]">
          <div>
            <h3 className="text-xs font-semibold text-slate-100">
              Demanda Agregada (Y = C + I + G + X − M)
            </h3>
            <p className="text-[11px] text-slate-400">
              {activeHeadlineGrowth.label}:{' '}
              <span
                className={`font-mono font-semibold ${
                  activeHeadlineGrowth.value >= 0 ? 'text-emerald-400' : 'text-red-400'
                }`}
              >
                {formatSignedDelta(activeHeadlineGrowth.value, horizon === 'annual' ? 1 : 2, activeHeadlineGrowth.suffix)}
              </span>
            </p>
          </div>
          <div
            role="group"
            aria-label="Horizonte de contribución de Demanda Agregada"
            className="inline-flex rounded border border-[#233046] bg-[#090D16] p-0.5 text-[10.5px] font-mono"
          >
            {(
              [
                { id: 'monthly', label: 'Mensual' },
                { id: 'quarterly', label: 'Trimestral' },
                { id: 'annual', label: 'Interanual' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                data-testid={`demand-horizon-${tab.id}`}
                onClick={() => setHorizon(tab.id)}
                className={`px-2 py-0.5 rounded-xs transition-colors cursor-pointer ${
                  horizon === tab.id
                    ? 'bg-sky-500/20 text-sky-300 font-semibold'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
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
                <div className="relative h-1.5 w-full bg-[#192234] rounded-xs overflow-hidden">
                  <div
                    className={`h-full ${item.barColor} transition-all duration-300`}
                    style={{ width: `${barWidth}%` }}
                  />
                  {item.key === 'I' && (
                    <div
                      title="Umbral 20% PBI (expansión de PBI Potencial)"
                      className="absolute top-0 bottom-0 w-0.5 bg-emerald-300/90"
                      style={{ left: `${IBIF_POTENTIAL_THRESHOLD_PCT}%` }}
                    />
                  )}
                </div>
                <div className="flex items-center justify-between gap-2 text-[11px] font-mono tabular-nums">
                  <span className="text-slate-400 whitespace-nowrap">
                    Aporte ({horizon === 'monthly' ? 'm/m' : horizon === 'quarterly' ? '3M' : 'i.a.'}):{' '}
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
                  <span className={`text-[10px] whitespace-nowrap truncate ${item.subTagClass}`}>
                    {item.subTag}
                  </span>
                </div>
                <p className="text-[10.5px] text-slate-500 leading-snug">{item.detail}</p>
              </div>
            );
          })}
        </div>

        {/* Stop-and-Go External Constraint Strip (always visible compactly; expanded detail in Full mode) */}
        <div
          data-testid="national-accounts-stop-and-go"
          className="rounded border border-[#1E2636] bg-[#0D1422] px-3 py-2.5 flex flex-col gap-2"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-100">
              <Globe2 className="w-3.5 h-3.5 text-sky-400 shrink-0" aria-hidden="true" />
              <span>Restricción Externa (Stop-and-Go Argentino)</span>
            </div>
            <div className="flex flex-wrap items-center gap-3 font-mono tabular-nums text-[11px]">
              <span className="text-slate-400">
                Elasticidad M/PBI:{' '}
                <strong data-testid="val-import-elasticity" className="text-sky-300">
                  {formatNumber(na.importElasticity, 2)}x
                </strong>
              </span>
              <span className="text-slate-400">
                Demanda MULC:{' '}
                <strong
                  data-testid="val-stop-and-go-mulc"
                  className={na.stopAndGoMulcDemandUsdM > 140 ? 'text-amber-300' : 'text-slate-200'}
                >
                  USD {formatInteger(na.stopAndGoMulcDemandUsdM)}M/mes
                </strong>
              </span>
            </div>
          </div>
          {isFullMode && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1.5 border-t border-[#1A2230] text-[10.5px] font-mono tabular-nums">
              <div className="flex items-center justify-between sm:block">
                <span className="text-slate-500">Exportaciones (X)</span>
                <div className="text-emerald-400 font-semibold">
                  {formatNumber(na.aggregateDemand.exportsSharePct, 1)}% PBI ·{' '}
                  {formatSignedDelta(
                    pickContrib(
                      na.aggregateDemand.exportsMonthlyContribPp,
                      na.aggregateDemand.exportsQuarterlyContribPp,
                      na.aggregateDemand.exportsContributionPp
                    ),
                    2,
                    ' pp'
                  )}
                </div>
              </div>
              <div className="flex items-center justify-between sm:block">
                <span className="text-slate-500">Importaciones (M)</span>
                <div className="text-amber-300 font-semibold">
                  {formatNumber(na.aggregateDemand.importsSharePct, 1)}% PBI ·{' '}
                  {formatSignedDelta(
                    pickContrib(
                      na.aggregateDemand.importsMonthlyContribPp,
                      na.aggregateDemand.importsQuarterlyContribPp,
                      na.aggregateDemand.importsContributionPp
                    ),
                    2,
                    ' pp'
                  )}
                </div>
              </div>
              <div className="flex items-center justify-between sm:block">
                <span className="text-slate-500">Impulso importador m/m</span>
                <div className={na.stopAndGoImportGrowthPct > 1.5 ? 'text-amber-300 font-semibold' : 'text-slate-200 font-semibold'}>
                  {formatSignedDelta(na.stopAndGoImportGrowthPct, 2, '%')} vol. insumos
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 4. Sectoral EMAE (4 Productive Engines) + Industrial Capacity (UCII 0..100%) & Output Gap */}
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
                  Desglose Sectorial del EMAE (4 Motores Productivos)
                </h3>
                <p className="text-[10.5px] text-slate-400">
                  Variación interanual por rama según tasas, retenciones, RIGI, tarifas y salarios.
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            {sectors.map((sec) => {
              const clampedMag = Math.min(100, (Math.abs(sec.yoy) / 22) * 100);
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

        {/* UCII Thermometer (0-100% with 82% overheating ceiling) + Output Gap + USD Transmission */}
        <section
          data-testid="national-accounts-ucii-thermometer"
          className="lg:col-span-5 rounded-md border border-[#1E2636] bg-[#0B101B] p-3.5 flex flex-col justify-between gap-3.5"
        >
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#1A2230]">
              <div className="flex items-center gap-2">
                <Gauge className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
                <h3 className="text-xs font-semibold text-slate-100">
                  UCII y Brecha del Producto
                </h3>
              </div>
              <span className={`text-[10.5px] font-medium whitespace-nowrap ${uciiTone.cls}`}>
                {uciiTone.label}
              </span>
            </div>

            <div className="flex items-baseline justify-between gap-2">
              <span
                data-testid="val-ucii-pct"
                className={`font-mono tabular-nums text-2xl font-semibold ${uciiTone.cls}`}
              >
                {formatNumber(uciiPct, 1)}%
              </span>
              <span className="text-[10.5px] font-mono text-slate-400">
                Techo sin IBIF: <strong className="text-red-400">82%</strong>
              </span>
            </div>

            {/* 0% to 100% Thermometer bar with 82% overheating marker */}
            <div className="space-y-1">
              <div className="relative h-2.5 w-full rounded-xs bg-[#141C2B] overflow-hidden border border-[#222E44]">
                <div
                  className={`h-full ${uciiTone.bar} transition-all duration-300`}
                  style={{ width: `${uciiGaugeWidthPct}%` }}
                />
                <div
                  title="Umbral 82% UCII: recalentamiento inflacionario sin IBIF > 20%"
                  className="absolute top-0 bottom-0 w-0.5 bg-red-400"
                  style={{ left: `${UCII_OVERHEATING_THRESHOLD_PCT}%` }}
                />
              </div>
              <div className="flex justify-between text-[9.5px] font-mono tabular-nums text-slate-500">
                <span>0%</span>
                <span>55% Ociosa</span>
                <span>82% Límite</span>
                <span>100%</span>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-[#1A2230] space-y-1.5 text-[11px] font-mono tabular-nums">
            <div className="flex items-center justify-between text-slate-400">
              <span>Output Gap (Brecha Prod.):</span>
              <span
                className={`font-semibold ${
                  na.outputGapPct > 2.0
                    ? 'text-red-400'
                    : na.outputGapPct < -2.5
                      ? 'text-amber-300'
                      : 'text-emerald-400'
                }`}
              >
                {formatSignedDelta(na.outputGapPct, 2, '%')}
              </span>
            </div>
            <div className="flex items-center justify-between text-slate-400">
              <span>Inversión IBIF / PBI:</span>
              <span className={na.ibifExpandingPotential ? 'text-emerald-400 font-semibold inline-flex items-center gap-0.5' : 'text-slate-200'}>
                {na.ibifExpandingPotential && <ArrowUpRight className="w-3 h-3" aria-hidden="true" />}
                {formatNumber(na.aggregateDemand.investmentSharePct, 1)}%
              </span>
            </div>
            <div className="flex items-center justify-between gap-2 text-slate-400">
              <span className="whitespace-nowrap">Presión IPC UCII:</span>
              <span
                className={`whitespace-nowrap ${
                  na.overheatingInflationPp > 0 ? 'text-red-400 font-semibold' : 'text-emerald-400'
                }`}
              >
                {na.overheatingInflationPp > 0
                  ? `+${formatNumber(na.overheatingInflationPp, 2)} pp`
                  : '0,00 pp'}
              </span>
            </div>
          </div>

          {isFullMode && (
            <div
              data-testid="national-accounts-usd-transmission"
              className="pt-3 border-t border-[#1A2230] space-y-1.5 text-[10.5px] font-mono tabular-nums"
            >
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
          )}
        </section>
      </div>
    </div>
  );
}
