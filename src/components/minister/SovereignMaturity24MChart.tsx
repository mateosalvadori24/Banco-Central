import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { CalendarClock } from 'lucide-react';
import type { SovereignMaturityPoint24M } from '../../simulation/types';

interface SovereignMaturity24MChartProps {
  profile: SovereignMaturityPoint24M[];
  compact?: boolean;
}

export function SovereignMaturity24MChart({
  profile,
  compact = false,
}: SovereignMaturity24MChartProps) {
  const total24M = profile.reduce((acc, p) => acc + p.totalTrn, 0);
  const nearTerm6M = profile.slice(0, 6).reduce((acc, p) => acc + p.totalTrn, 0);
  const wallsCount = profile.filter((p) => p.isWall).length;

  return (
    <div
      data-testid={compact ? 'sovereign-maturity-24m-compact' : 'sovereign-maturity-24m-chart'}
      className="rounded-md border border-slate-800 bg-[#0A0F19] p-3 space-y-2.5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <CalendarClock className="w-3.5 h-3.5 text-sky-400 shrink-0" aria-hidden="true" />
          <h4 className="text-[11px] font-semibold uppercase tracking-wider text-slate-100">
            Perfil de Vencimientos Soberanos (Próximos 24 Meses)
          </h4>
        </div>
        <div className="flex items-center gap-2 font-mono text-[10px] tabular-nums">
          <span className="text-slate-400">
            6M: <strong className="text-amber-300">${nearTerm6M.toFixed(1)}B</strong>
          </span>
          <span className="text-slate-600">·</span>
          <span className="text-slate-400">
            24M: <strong className="text-sky-300">${total24M.toFixed(1)}B</strong>
          </span>
          {wallsCount > 0 && (
            <span className="px-1.5 py-0.5 rounded bg-red-500/15 border border-red-500/40 text-red-300">
              {wallsCount} muros
            </span>
          )}
        </div>
      </div>

      <div className={compact ? 'h-32 w-full' : 'h-48 w-full'}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={profile}
            margin={{ top: 4, right: 6, left: -20, bottom: 0 }}
            barCategoryGap="14%"
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#1B2435" vertical={false} />
            <XAxis
              dataKey="dateLabel"
              tick={{ fill: '#94A3B8', fontSize: 9 }}
              interval={compact ? 5 : 2}
              axisLine={{ stroke: '#1E293B' }}
              tickLine={false}
            />
            <YAxis
              tick={{ fill: '#64748B', fontSize: 9 }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v: number) => `$${v.toFixed(0)}B`}
            />
            <Tooltip
              cursor={{ fill: 'rgba(56, 189, 248, 0.08)' }}
              contentStyle={{
                backgroundColor: '#0E1420',
                borderColor: '#334155',
                borderRadius: 6,
                fontSize: 11,
                color: '#E2E8F0',
              }}
              formatter={(value: unknown, name: unknown) => [
                `$${Number(value ?? 0).toFixed(2)} B`,
                String(name ?? ''),
              ]}
            />
            <Bar dataKey="lecapTrn" name="LECAP/BONCAP (Fija)" stackId="a" fill="#38BDF8" />
            <Bar dataKey="boncerTrn" name="BONCER (CER)" stackId="a" fill="#F59E0B" />
            <Bar dataKey="dollarLinkedDualTrn" name="DL / Duales" stackId="a" fill="#A855F7" />
            <Bar
              dataKey="sovereignUsdEquivTrn"
              name="AL30/GD30 (USD)"
              stackId="a"
              fill="#10B981"
              radius={[2, 2, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-[9.5px] font-mono text-slate-400">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-xs bg-sky-400" /> LECAP/BONCAP
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-xs bg-amber-500" /> BONCER
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-xs bg-purple-500" /> DL/Duales
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-xs bg-emerald-500" /> AL30/GD30
          </span>
        </div>
        <span className="text-slate-500">Ene/Jul concentran cupones Ley NY/Local</span>
      </div>
    </div>
  );
}
