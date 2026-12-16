import { AlertTriangle, Flame, Gauge, ShieldAlert } from 'lucide-react';
import type { MinisterCrossImpactPreview } from '../../simulation/types';
import { formatNumber, formatSignedDelta, formatUsdM } from '../../utils/formatters';

interface MinisterCrossImpactPanelProps {
  preview: MinisterCrossImpactPreview;
}

export function MinisterCrossImpactPanel({ preview }: MinisterCrossImpactPanelProps) {
  const moodTone =
    preview.socialMoodLabel === 'Riesgo de Estallido'
      ? 'text-red-400'
      : preview.socialMoodLabel === 'Alerta Social'
        ? 'text-amber-300'
        : preview.socialMoodLabel === 'Tensión Moderada'
          ? 'text-sky-300'
          : 'text-emerald-400';

  const hasWarning = preview.lafferOverloadActive || preview.cammesaOutageRiskPct >= 45;

  return (
    <div
      data-testid="minister-cross-impact-panel"
      className="mt-2 rounded-md border border-emerald-500/35 bg-[#0C121D] overflow-hidden"
    >
      <div className="px-2.5 py-1.5 border-b border-[#1A2434] bg-[#101827] flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[10px] font-mono font-semibold uppercase tracking-wider text-emerald-300">
          <Gauge className="w-3 h-3 text-emerald-400 shrink-0" aria-hidden="true" />
          <span>Impacto Cruzado de Secretarías (En Vivo)</span>
        </span>
        <span
          data-testid="cross-impact-informality"
          className={`text-[9.5px] font-mono tabular-nums ${
            preview.lafferOverloadActive ? 'text-red-300 font-semibold' : 'text-slate-400'
          }`}
        >
          Inf. {formatNumber(preview.informalityPct, 1)}%
        </span>
      </div>

      {/* 4 Core Cross-Impact Metrics */}
      <div className="grid grid-cols-2 gap-x-2.5 gap-y-1.5 px-2.5 py-2 font-mono tabular-nums text-[10.5px]">
        <div className="min-w-0">
          <div className="text-[9px] text-slate-400 truncate">Fiscal Prim. / Fin. (% PBI)</div>
          <div
            data-testid="cross-impact-fiscal-gdp"
            className="font-semibold flex items-center gap-1 whitespace-nowrap"
          >
            <span className={preview.primaryFiscalPctGdp >= 0 ? 'text-emerald-400' : 'text-red-400'}>
              {formatSignedDelta(preview.primaryFiscalPctGdp, 2, '%')}
            </span>
            <span className="text-slate-600">/</span>
            <span className={preview.financialFiscalPctGdp >= 0 ? 'text-emerald-300' : 'text-amber-300'}>
              {formatSignedDelta(preview.financialFiscalPctGdp, 2, '%')}
            </span>
          </div>
        </div>

        <div className="min-w-0 border-l border-[#18202E] pl-2.5">
          <div className="text-[9px] text-slate-400 truncate">IPC Estimado (Mes)</div>
          <div
            data-testid="cross-impact-cpi"
            className={`font-semibold whitespace-nowrap ${
              preview.projectedCpiPct >= 10
                ? 'text-red-400'
                : preview.cpiDeltaPp <= 0
                  ? 'text-emerald-400'
                  : 'text-amber-300'
            }`}
          >
            {formatNumber(preview.projectedCpiPct, 1)}%{' '}
            <span className="text-[9.5px] opacity-80">
              ({formatSignedDelta(preview.cpiDeltaPp, 1, 'pp')})
            </span>
          </div>
        </div>

        <div className="min-w-0 pt-1.5 border-t border-[#18202E]">
          <div className="text-[9px] text-slate-400 truncate">Actividad Económica</div>
          <div
            data-testid="cross-impact-activity"
            className={`font-semibold whitespace-nowrap ${
              preview.activityDeltaPts >= 0 ? 'text-sky-300' : 'text-amber-300'
            }`}
          >
            {formatNumber(preview.projectedActivityIndex, 1)} pts{' '}
            <span className="text-[9.5px] opacity-80">
              ({formatSignedDelta(preview.activityDeltaPts, 1)})
            </span>
          </div>
        </div>

        <div className="min-w-0 pt-1.5 border-t border-l border-[#18202E] pl-2.5">
          <div className="text-[9px] text-slate-400 truncate">Humor Social / Gobernabilidad</div>
          <div
            data-testid="cross-impact-governability"
            className={`font-semibold truncate ${moodTone}`}
          >
            {preview.governabilityScore}% · {preview.socialMoodLabel}
          </div>
        </div>
      </div>

      {/* Sector Pulse Strip (UIA / Mesa de Enlace / CGT-CTA) */}
      <div className="px-2.5 py-1.5 border-t border-[#18202E] bg-[#0A0F18] grid grid-cols-3 gap-1.5 font-mono text-[9.5px] tabular-nums">
        <div className="flex items-center justify-between px-1.5 py-0.5 rounded bg-[#111723]">
          <span className="text-slate-400">UIA</span>
          <span className={preview.uiaRelationPct < 35 ? 'text-red-400' : 'text-sky-300'}>
            {preview.uiaRelationPct}%
          </span>
        </div>
        <div className="flex items-center justify-between px-1.5 py-0.5 rounded bg-[#111723]">
          <span className="text-slate-400">Agro</span>
          <span className={preview.mesaEnlaceRelationPct < 35 ? 'text-red-400' : 'text-emerald-300'}>
            {preview.mesaEnlaceRelationPct}%
          </span>
        </div>
        <div className="flex items-center justify-between px-1.5 py-0.5 rounded bg-[#111723]">
          <span className="text-slate-400">CGT</span>
          <span className={preview.cgtCtaRelationPct < 35 ? 'text-red-400' : 'text-amber-300'}>
            {preview.cgtCtaRelationPct}%
          </span>
        </div>
      </div>

      {/* Cross-Secretariat Risk Alerts (Laffer & CAMMESA) */}
      {hasWarning && (
        <div className="px-2.5 py-1.5 border-t border-amber-600/35 bg-amber-950/25 space-y-1 text-[9.5px] text-amber-200">
          {preview.lafferOverloadActive && (
            <div className="flex items-center gap-1.5">
              <ShieldAlert className="w-3 h-3 text-red-400 shrink-0" aria-hidden="true" />
              <span>
                Curva de Laffer activa: alta presión tributaria dispara informalidad ({formatNumber(preview.informalityPct, 1)}%).
              </span>
            </div>
          )}
          {preview.cammesaOutageRiskPct >= 45 && (
            <div className="flex items-center gap-1.5">
              <Flame className="w-3 h-3 text-orange-400 shrink-0" aria-hidden="true" />
              <span>
                Mora CAMMESA ({formatUsdM(preview.cammesaDebtUsdM)}): riesgo de cortes {preview.cammesaOutageRiskPct}%.
              </span>
            </div>
          )}
        </div>
      )}
      {!hasWarning && preview.socialUnrestPct >= 65 && (
        <div className="px-2.5 py-1 border-t border-red-600/35 bg-red-950/25 flex items-center gap-1.5 text-[9.5px] text-red-200">
          <AlertTriangle className="w-3 h-3 text-red-400 shrink-0" aria-hidden="true" />
          <span>Conflictividad callejera elevada ({preview.socialUnrestPct}%): riesgo de paro general.</span>
        </div>
      )}
    </div>
  );
}
