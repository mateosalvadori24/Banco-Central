import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Activity, AlertTriangle, BarChart3, TrendingUp } from 'lucide-react';
import {
  buildRealTimeYieldCurve,
  runPreTurnStressSimulation,
} from '../engine/etapa6Engine';
import type {
  MacroSnapshot,
  PolicyDecision,
  PreTurnStressShockId,
} from '../simulation/types';

interface QuantitativeAnalysisPanelProps {
  current: MacroSnapshot;
  policy: PolicyDecision;
}

const STRESS_SHOCKS: Array<{ id: PreTurnStressShockId; label: string; shortTag: string }> = [
  { id: 'commodities-drop-20', label: '-20% Commodities', shortTag: 'Shock Agro/Energía' },
  { id: 'ccl-jump-15', label: '+15% Salto CCL', shortTag: 'Corrida Financiera' },
  { id: 'plazo-fijo-drop-25', label: '-25% Plazos Fijos', shortTag: 'Retiro Depósitos' },
];

export function QuantitativeAnalysisPanel({
  current,
  policy,
}: QuantitativeAnalysisPanelProps) {
  const [selectedStress, setSelectedStress] = useState<PreTurnStressShockId | null>(null);

  const yieldCurveData = useMemo(
    () => buildRealTimeYieldCurve(current, policy),
    [current, policy]
  );

  const baseFactorsData = useMemo(() => {
    const raw = current.baseMoneyFactorsHistory ?? [];
    if (raw.length > 0) return raw.slice(-12);
    return [
      {
        month: current.month,
        dateLabel: current.dateLabel,
        sectorExternoTrn: 0,
        sectorPublicoTrn: Number((current.treasuryDeficitTrn * 0.4).toFixed(2)),
        interesesLicitacionesTrn: Number((current.remuneratedLiabilitiesTrn * 0.02).toFixed(2)),
        omaRedescuentosFuturosTrn: 0,
        netVariationTrn: Number(
          (current.treasuryDeficitTrn * 0.4 + current.remuneratedLiabilitiesTrn * 0.02).toFixed(2)
        ),
      },
    ];
  }, [current]);

  const stressResult = useMemo(
    () => (selectedStress ? runPreTurnStressSimulation(current, selectedStress) : null),
    [current, selectedStress]
  );

  return (
    <div className="space-y-4 mt-4" data-testid="quantitative-analysis-panel">
      {/* Row 1: Factores de Base Monetaria & Curva de Rendimientos */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
        {/* Stacked Bar Chart: Factores de Base Monetaria */}
        <div
          className="rounded-lg border border-slate-800 bg-[#0b101b] p-3"
          data-testid="base-money-factors-chart"
        >
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-1.5">
              <BarChart3 className="w-4 h-4 text-sky-400" />
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-100">
                Factores de Explicación de Base Monetaria ($ Billones)
              </h4>
            </div>
            <span className="text-[10px] font-mono text-slate-400">
              Últimos {baseFactorsData.length} meses
            </span>
          </div>
          <div className="h-[205px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={baseFactorsData} margin={{ top: 8, right: 8, left: -14, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="dateLabel" tick={{ fill: '#94a3b8', fontSize: 10 }} />
                <YAxis tick={{ fill: '#94a3b8', fontSize: 10 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#334155',
                    fontSize: '11px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '10px' }} />
                <ReferenceLine y={0} stroke="#475569" />
                <Bar
                  dataKey="sectorExternoTrn"
                  name="Sector Externo"
                  stackId="base"
                  fill="#10b981"
                />
                <Bar
                  dataKey="sectorPublicoTrn"
                  name="Sector Público / Tesoro"
                  stackId="base"
                  fill="#f43f5e"
                />
                <Bar
                  dataKey="interesesLicitacionesTrn"
                  name="Intereses y Letras"
                  stackId="base"
                  fill="#f59e0b"
                />
                <Bar
                  dataKey="omaRedescuentosFuturosTrn"
                  name="OMA / Futuros / Com. A"
                  stackId="base"
                  fill="#38bdf8"
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Yield Curve: Curva de Rendimientos en Tiempo Real */}
        <div
          className="rounded-lg border border-slate-800 bg-[#0b101b] p-3"
          data-testid="yield-curve-chart"
        >
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-1.5">
              <TrendingUp className="w-4 h-4 text-emerald-400" />
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-100">
                Curva de Rendimientos en Tiempo Real (TEM % vs REM)
              </h4>
            </div>
            <span className="text-[10px] font-mono text-slate-400">1d · 30d · 90d · 180d · 365d</span>
          </div>
          <div className="h-[205px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={yieldCurveData} margin={{ top: 8, right: 8, left: -14, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="tenorLabel" tick={{ fill: '#94a3b8', fontSize: 10 }} />
                <YAxis tick={{ fill: '#94a3b8', fontSize: 10 }} unit="%" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#334155',
                    fontSize: '11px',
                  }}
                  formatter={(value, name) => [
                    `${Number(value ?? 0).toFixed(2)}%`,
                    String(name ?? ''),
                  ]}
                />
                <Legend wrapperStyle={{ fontSize: '10px' }} />
                <Bar
                  dataKey="implicitTemPct"
                  name="Tasa Implícita (TEM %)"
                  fill="#38bdf8"
                  radius={[3, 3, 0, 0]}
                />
                <Line
                  type="monotone"
                  dataKey="expectedRemTemPct"
                  name="Inflación Esperada REM (%)"
                  stroke="#fb7185"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 grid grid-cols-5 gap-1 text-center">
            {yieldCurveData.map((pt) => (
              <div key={pt.tenorLabel} className="rounded bg-slate-900/70 border border-slate-800 py-1 px-1">
                <div className="text-[10px] font-mono text-slate-400">{pt.tenorLabel}</div>
                <div className="text-[10px] font-mono font-semibold text-sky-300">
                  {pt.implicitTnaPct.toFixed(0)}% TNA
                </div>
                <div
                  className={`text-[9px] font-mono ${
                    pt.realSpreadTemPp >= 0 ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {pt.realSpreadTemPp >= 0 ? '+' : ''}
                  {pt.realSpreadTemPp.toFixed(1)} real
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Row 2: Simulador de Estrés ("Stress Test" Pre-Turno) */}
      <div
        className="rounded-lg border border-slate-800 bg-[#0b101b] p-3"
        data-testid="preturn-stress-test-panel"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
          <div className="flex items-center gap-1.5">
            <Activity className="w-4 h-4 text-amber-400" />
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-100">
              Simulador de Estrés Pre-Turno (Diagnóstico sin Mutar la Partida)
            </h4>
          </div>
          {stressResult && (
            <button
              type="button"
              onClick={() => setSelectedStress(null)}
              className="text-[10px] font-mono text-slate-400 hover:text-slate-200 underline"
            >
              Limpiar diagnóstico
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mb-2.5">
          {STRESS_SHOCKS.map((shock) => {
            const active = selectedStress === shock.id;
            return (
              <button
                key={shock.id}
                type="button"
                data-testid={`btn-stress-${shock.id}`}
                onClick={() => setSelectedStress(active ? null : shock.id)}
                className={`text-left px-3 py-2 rounded border transition-colors ${
                  active
                    ? 'bg-amber-500/15 border-amber-400 text-amber-200'
                    : 'bg-[#0f1623] border-slate-800 text-slate-200 hover:border-slate-600'
                }`}
              >
                <div className="text-[11px] font-semibold">{shock.label}</div>
                <div className="text-[10px] text-slate-400">{shock.shortTag}</div>
              </button>
            );
          })}
        </div>

        {stressResult && (
          <div
            className="rounded border border-amber-500/30 bg-amber-950/20 p-3"
            data-testid="preturn-stress-result"
          >
            <div className="flex items-start gap-2 mb-2">
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <div>
                <div className="text-xs font-semibold text-amber-200">
                  Impacto proyectado: {stressResult.label}
                </div>
                <p className="text-[11px] text-slate-300">{stressResult.summary}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-center font-mono">
              <div className="rounded bg-slate-950/70 border border-slate-800 p-2">
                <div className="text-[10px] text-slate-400">IPC Mensual</div>
                <div className="text-xs font-bold text-rose-300">
                  {stressResult.projectedMonthlyInflation.toFixed(1)}%
                </div>
                <div className="text-[10px] text-rose-400">
                  +{stressResult.inflationDeltaPp.toFixed(1)} pp
                </div>
              </div>
              <div className="rounded bg-slate-950/70 border border-slate-800 p-2">
                <div className="text-[10px] text-slate-400">Reservas Netas</div>
                <div className="text-xs font-bold text-amber-200">
                  USD {stressResult.projectedNetReservesUsdM.toLocaleString('es-AR')}M
                </div>
                <div className="text-[10px] text-rose-400">
                  {stressResult.reservesDeltaUsdM.toLocaleString('es-AR')}M
                </div>
              </div>
              <div className="rounded bg-slate-950/70 border border-slate-800 p-2">
                <div className="text-[10px] text-slate-400">Brecha FX</div>
                <div className="text-xs font-bold text-amber-200">
                  {stressResult.projectedFxGap.toFixed(1)}%
                </div>
                <div className="text-[10px] text-rose-400">
                  +{stressResult.fxGapDeltaPp.toFixed(1)} pp
                </div>
              </div>
              <div className="rounded bg-slate-950/70 border border-slate-800 p-2">
                <div className="text-[10px] text-slate-400">Actividad</div>
                <div className="text-xs font-bold text-slate-100">
                  {stressResult.projectedActivityIndex.toFixed(1)}
                </div>
                <div className="text-[10px] text-rose-400">
                  {stressResult.activityDeltaPts.toFixed(1)} pts
                </div>
              </div>
              <div className="rounded bg-slate-950/70 border border-slate-800 p-2">
                <div className="text-[10px] text-slate-400">Bancos</div>
                <div className="text-xs font-bold text-slate-100">
                  {stressResult.projectedBanksHealth}%
                </div>
                <div className="text-[10px] text-rose-400">{stressResult.banksDeltaPts} pts</div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
