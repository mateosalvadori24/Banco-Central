import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Radar } from 'lucide-react';
import { buildRofexImpliedCurve, normalizeMicrostructure } from '../engine/etapa7Engine';
import type {
  BoardComplexityMode,
  MacroSnapshot,
  MicrostructureState,
  PolicyDecision,
  RofexLongLegLevel,
} from '../simulation/types';
import { formatNumber } from '../utils/formatters';

interface RofexImpliedCurveCardProps {
  snapshot: MacroSnapshot;
  policy: PolicyDecision;
  boardMode: BoardComplexityMode;
  disabled: boolean;
  onUpdateMicrostructure?: (patch: Partial<MicrostructureState>) => void;
}

const LONG_LEG_LEVELS: Array<{ id: RofexLongLegLevel; label: string }> = [
  { id: 'none', label: 'Inactiva' },
  { id: 'moderate', label: 'Moderada' },
  { id: 'strong', label: 'Fuerte' },
];

export function RofexImpliedCurveCard({
  snapshot,
  policy,
  boardMode,
  disabled,
  onUpdateMicrostructure,
}: RofexImpliedCurveCardProps) {
  const curve = buildRofexImpliedCurve(snapshot, policy);
  const micro = normalizeMicrostructure(snapshot.microstructure);

  return (
    <div
      data-testid="rofex-implied-curve-card"
      className="mt-3 p-3 rounded-md bg-[#0E131D] border border-[#222B3B] space-y-2.5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Radar className="w-3.5 h-3.5 text-amber-400 shrink-0" aria-hidden="true" />
          <h4 className="font-display text-xs font-semibold text-slate-100">
            Curva Implícita de Futuros ROFEX (1M · 3M · 6M) vs. Crawling Oficial
          </h4>
        </div>

        {boardMode === 'full' && onUpdateMicrostructure ? (
          <div className="flex items-center gap-1" role="group" aria-label="ROFEX Tramo Largo 3M-6M">
            <span className="text-[10px] font-mono text-slate-400 mr-1">Tramo 3M–6M:</span>
            {LONG_LEG_LEVELS.map((lvl) => {
              const active = micro.rofexLongLegIntervention === lvl.id;
              return (
                <button
                  key={lvl.id}
                  type="button"
                  disabled={disabled}
                  aria-pressed={active}
                  data-testid={`chart-rofex-long-${lvl.id}`}
                  onClick={() => onUpdateMicrostructure({ rofexLongLegIntervention: lvl.id })}
                  className={`px-2 py-0.5 rounded text-[10px] font-mono transition-colors cursor-pointer ${
                    active
                      ? 'bg-amber-500 text-slate-950 font-semibold'
                      : 'bg-[#111621] text-slate-400 hover:text-slate-100 border border-[#1E2636]'
                  }`}
                >
                  {lvl.label}
                </button>
              );
            })}
          </div>
        ) : (
          <span className="text-[10px] font-mono text-amber-300">
            3M–6M:{' '}
            {micro.rofexLongLegIntervention === 'strong'
              ? 'Fuerte'
              : micro.rofexLongLegIntervention === 'moderate'
                ? 'Moderada'
                : 'Sin interv.'}
          </span>
        )}
      </div>

      <div className="grid grid-cols-3 gap-2">
        {curve.map((pt) => (
          <div
            key={pt.tenorLabel}
            data-testid={`rofex-curve-point-${pt.tenorLabel}`}
            className="p-2 rounded bg-[#0B0E14] border border-[#1E2636] flex items-center justify-between gap-2"
          >
            <div>
              <div className="text-[10px] font-mono text-slate-400">ROFEX {pt.tenorLabel}</div>
              <div className="text-xs font-mono font-semibold text-amber-300 tabular-nums">
                {formatNumber(pt.impliedMonthlyDevalPct, 1)}%/m
              </div>
            </div>
            <div className="text-right">
              <div className="text-[9.5px] font-mono text-slate-500">vs Crawl</div>
              <div
                className={`text-[10.5px] font-mono font-semibold tabular-nums ${
                  pt.spreadPp > 2.5
                    ? 'text-red-400'
                    : pt.spreadPp > 0.8
                      ? 'text-amber-300'
                      : 'text-emerald-400'
                }`}
              >
                {pt.spreadPp >= 0 ? '+' : ''}
                {formatNumber(pt.spreadPp, 1)} pp
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="h-[135px] w-full" data-testid="rofex-implied-curve-chart">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={curve} margin={{ top: 6, right: 12, left: -12, bottom: 0 }}>
            <CartesianGrid stroke="#1C2434" strokeDasharray="3 3" vertical={false} />
            <XAxis
              dataKey="tenorLabel"
              tick={{ fill: '#94A3B8', fontSize: 11, fontFamily: 'JetBrains Mono' }}
              axisLine={{ stroke: '#222B3B' }}
              tickLine={false}
            />
            <YAxis
              tick={{ fill: '#94A3B8', fontSize: 10, fontFamily: 'JetBrains Mono' }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v) => `${v}%`}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: '#0B0E14',
                borderColor: '#263145',
                fontSize: '11px',
                borderRadius: '6px',
              }}
              formatter={(value, name) => [`${formatNumber(Number(value ?? 0), 1)}% mensual`, String(name ?? '')]}
            />
            <Bar
              dataKey="impliedMonthlyDevalPct"
              name="Devaluación Implícita ROFEX"
              fill="#F59E0B"
              radius={[4, 4, 0, 0]}
              barSize={32}
              isAnimationActive={false}
            />
            <Line
              type="monotone"
              dataKey="officialCrawlingPct"
              name="Crawling Peg Oficial"
              stroke="#38BDF8"
              strokeWidth={2}
              strokeDasharray="4 4"
              dot={{ r: 3.5, fill: '#38BDF8' }}
              isAnimationActive={false}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
