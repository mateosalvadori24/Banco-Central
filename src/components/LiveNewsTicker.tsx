import { AlertTriangle, Radio } from 'lucide-react';
import { buildLiveTickerHeadlines } from '../simulation/liveAnalysis';
import type { LiquidityAgreement, MacroSnapshot, PolicyDecision } from '../simulation/types';
import { evaluateVisualAtmosphere } from '../utils/visualEnhancements';

interface LiveNewsTickerProps {
  current: MacroSnapshot;
  previous?: MacroSnapshot | null;
  policy: PolicyDecision;
  projected: MacroSnapshot;
  activeAgreement: LiquidityAgreement | null;
  paused?: boolean;
}

export function LiveNewsTicker({
  current,
  previous = null,
  policy,
  projected,
  activeAgreement,
  paused = false,
}: LiveNewsTickerProps) {
  const atmosphere = evaluateVisualAtmosphere(current, previous);
  const isRedAlert = atmosphere.mode === 'red-alert';
  const isStability = atmosphere.mode === 'stability';
  const structuralAlerts = [
    ...(current.temporalCash?.activeAlertsSummary ?? []).slice(0, 2),
    ...(current.structuralMechanics?.activeAlertsSummary ?? []).slice(0, 2),
    ...(current.structuralWave2?.activeAlertsSummary ?? []).slice(0, 2),
    ...(current.structuralWave3?.activeAlertsSummary ?? []).slice(0, 2),
    ...(current.structuralWave4?.activeAlertsSummary ?? []).slice(0, 2),
  ].map((msg) => `ESTRUCTURAL · ${msg}`);
  const baseHeadlines = [
    ...buildLiveTickerHeadlines(current, policy, projected, activeAgreement),
    ...structuralAlerts,
  ];
  const headlines = isRedAlert
    ? baseHeadlines.map((item) => `[URGENTE] ${item}`)
    : baseHeadlines;
  const duplicated = [...headlines, ...headlines];

  return (
    <footer
      aria-label="Ticker de noticias financieras en vivo"
      data-testid="live-news-ticker"
      data-atmosphere={atmosphere.mode}
      className={`h-9 border-t flex items-center overflow-hidden select-none transition-colors duration-300 no-print ${
        isRedAlert
          ? 'bg-[#15090D] border-red-600/75'
          : isStability
            ? 'bg-[#081210] border-emerald-600/45'
            : 'bg-[#090C12] border-[#222B3B]'
      }`}
    >
      {/* Left live wire label cell */}
      <div
        className={`h-full px-3 border-r flex items-center gap-2 shrink-0 ${
          isRedAlert
            ? 'bg-red-950/85 border-red-600/65'
            : isStability
              ? 'bg-emerald-950/50 border-emerald-600/40'
              : 'bg-[#111621] border-[#222B3B]'
        }`}
      >
        {isRedAlert ? (
          <AlertTriangle className="w-3.5 h-3.5 text-red-400 encaje-alert-blink shrink-0" aria-hidden="true" />
        ) : (
          <Radio
            className={`w-3.5 h-3.5 shrink-0 ${isStability ? 'text-emerald-400' : 'text-amber-400'}`}
            aria-hidden="true"
          />
        )}
        <span
          className={`font-mono text-[11px] font-semibold tracking-wider whitespace-nowrap ${
            isRedAlert ? 'text-red-300' : isStability ? 'text-emerald-400' : 'text-amber-400'
          }`}
        >
          {isRedAlert ? 'WIRE · URGENTE' : 'WIRE EN VIVO'}
        </span>
      </div>

      {/* Scrolling ticker ribbon */}
      <div className="ticker-container flex-1 overflow-hidden relative">
        <div
          className={`ticker-track items-center py-1 ${isRedAlert ? 'ticker-track-urgent' : ''}`}
          style={paused ? { animationPlayState: 'paused' } : undefined}
          data-testid="live-ticker-track"
        >
          {duplicated.map((headline, idx) => {
            const hasUrgentTag = isRedAlert && headline.startsWith('[URGENTE] ');
            const body = hasUrgentTag ? headline.slice('[URGENTE] '.length) : headline;
            return (
              <span
                key={`${idx}-${headline.slice(0, 24)}`}
                className={`inline-flex items-center font-mono tabular-nums text-[11px] whitespace-nowrap ${
                  isRedAlert ? 'text-red-100/95' : 'text-slate-300'
                }`}
              >
                <span className="px-4 inline-flex items-center gap-1.5">
                  {hasUrgentTag && (
                    <span className="font-bold text-red-400 tracking-wide">[URGENTE]</span>
                  )}
                  <span>{body}</span>
                </span>
                <span
                  className={
                    isRedAlert
                      ? 'text-red-500/75'
                      : isStability
                        ? 'text-emerald-500/60'
                        : 'text-amber-500/60'
                  }
                  aria-hidden="true"
                >
                  ◆
                </span>
              </span>
            );
          })}
        </div>
      </div>
    </footer>
  );
}
