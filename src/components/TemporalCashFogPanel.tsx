import {
  AlertTriangle,
  CalendarClock,
  Clock,
  EyeOff,
  Flame,
  Landmark,
  Radio,
  ShieldAlert,
  TrendingUp,
} from 'lucide-react';
import {
  INDEC_LEAK_COUNTRY_RISK_BPS,
  normalizeTemporalCashState,
  STATISTICAL_FOG_MARGIN_PCT,
} from '../engine/temporalCashEngine';
import type {
  BoardComplexityMode,
  DelayedPolicyEffect,
  MacroSnapshot,
  PlayerRole,
} from '../simulation/types';
import { formatInteger, formatNumber, formatSignedDelta } from '../utils/formatters';

interface TemporalCashFogPanelProps {
  current: MacroSnapshot;
  boardMode?: BoardComplexityMode;
  playerRole?: PlayerRole;
  onInterveneIndec?: () => void;
  disabled?: boolean;
}

function getCategoryMeta(category: DelayedPolicyEffect['category']): {
  tag: string;
  tagClass: string;
} {
  if (category === 'policy-rate') {
    return {
      tag: 'TASA',
      tagClass: 'border-sky-500/40 bg-sky-950/50 text-sky-300',
    };
  }
  if (category === 'fx-deval') {
    return {
      tag: 'FX',
      tagClass: 'border-amber-500/40 bg-amber-950/50 text-amber-300',
    };
  }
  return {
    tag: 'REFORMA',
    tagClass: 'border-emerald-500/40 bg-emerald-950/50 text-emerald-300',
  };
}

function formatEffectImpactSummary(eff: DelayedPolicyEffect): {
  text: string;
  toneClass: string;
} {
  if (Math.abs(eff.inflationDeltaPp) >= 0.05) {
    return {
      text: `${formatSignedDelta(eff.inflationDeltaPp, 2, ' pp')} IPC`,
      toneClass: eff.inflationDeltaPp < 0 ? 'text-emerald-400' : 'text-red-400',
    };
  }
  if (Math.abs(eff.reservesDeltaUsdM) >= 20) {
    const sign = eff.reservesDeltaUsdM > 0 ? '+' : '';
    return {
      text: `${sign}USD ${formatInteger(eff.reservesDeltaUsdM)}M`,
      toneClass: eff.reservesDeltaUsdM > 0 ? 'text-emerald-400' : 'text-red-400',
    };
  }
  if (Math.abs(eff.potentialGdpDeltaPts) >= 0.05) {
    return {
      text: `${formatSignedDelta(eff.potentialGdpDeltaPts, 2, ' pts')} PBI Pot.`,
      toneClass: eff.potentialGdpDeltaPts > 0 ? 'text-emerald-400' : 'text-red-400',
    };
  }
  return {
    text: `${formatSignedDelta(eff.activityDeltaPts, 2, ' pts')} Act.`,
    toneClass: eff.activityDeltaPts >= 0 ? 'text-emerald-400' : 'text-amber-300',
  };
}

export function TemporalCashFogPanel({
  current,
  boardMode = 'full',
  playerRole = 'bcra-president',
  onInterveneIndec,
  disabled = false,
}: TemporalCashFogPanelProps) {
  const tc = normalizeTemporalCashState(current.temporalCash, current);
  const { delayedEffectsQueue, maturedEffectsLastTurn, statisticalFog: fog, cutCashFlow: cut } = tc;
  const isExecutive = boardMode === 'executive';
  const visibleQueue = delayedEffectsQueue.slice(0, isExecutive ? 4 : 6);

  const indecStatusBadge =
    fog.indecInterventionStatus === 'exposed'
      ? {
          label: `ESCÁNDALO INDEC · FMI CONGELADO (${fog.imfReviewsFrozenTurns}m)`,
          cls: 'border-red-500/60 bg-red-950/60 text-red-300',
        }
      : fog.indecInterventionStatus === 'active'
        ? {
            label: `INDEC MAQUILLADO · FILTRACIÓN EN ${fog.indecMaskTurnsRemaining + 1}t`,
            cls: 'border-amber-500/60 bg-amber-950/50 text-amber-300',
          }
        : {
            label: `INDEC OFICIAL · BANDA ±${STATISTICAL_FOG_MARGIN_PCT.toFixed(1)}%`,
            cls: 'border-slate-700 bg-[#111723] text-slate-300',
          };

  const cutToneClass =
    cut.cajaCUT < 0.7 || cut.deudaFlotanteTrn > 0
      ? 'text-red-400'
      : cut.cajaCUT < 1.4
        ? 'text-amber-300'
        : 'text-emerald-400';

  const soonestFloatingTurns =
    cut.floatingDebtQueue.length > 0
      ? Math.min(...cut.floatingDebtQueue.map((item) => item.turnsRemaining))
      : null;

  return (
    <section
      data-testid="temporal-cash-fog-panel"
      aria-label="Inercia de Gestión, Niebla Estadística INDEC y Flujo de Caja CUT"
      className="border-t border-[#1E2636] bg-[#0A0E16]"
    >
      {/* Panel Header */}
      <div className="px-4 py-2.5 border-b border-[#1A2230] flex flex-wrap items-center justify-between gap-2 bg-[#0D121D]">
        <div className="flex items-center gap-2 min-w-0">
          <Clock className="w-3.5 h-3.5 text-sky-400 shrink-0" aria-hidden="true" />
          <h3 className="font-display text-xs font-semibold text-slate-100 truncate">
            Inercia de Gestión, Niebla Estadística INDEC y Caja Líquida CUT
          </h3>
          <span className="hidden sm:inline font-mono text-[10px] text-slate-500 uppercase tracking-wider shrink-0">
            {playerRole === 'economy-minister' ? 'Vista Hacienda' : 'Vista BCRA'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] tabular-nums">
          <span className="px-2 py-0.5 border border-[#243044] bg-[#111723] text-slate-300">
            Rezagos activos: <strong className="text-sky-300">{delayedEffectsQueue.length}</strong>
          </span>
          <span className={`px-2 py-0.5 border ${indecStatusBadge.cls}`}>
            {indecStatusBadge.label}
          </span>
          <span className="px-2 py-0.5 border border-[#243044] bg-[#111723] text-slate-300">
            Caja CUT: <strong className={cutToneClass}>${formatNumber(cut.cajaCUT, 2)} B</strong>
          </span>
        </div>
      </div>

      {/* ROW 1: 2 Balanced Columns (Efectos en Curso + Niebla Estadística INDEC) */}
      <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[#1E2636]">
        {/* COLUMN 1: EFECTOS EN CURSO / MADURACIÓN */}
        <div
          data-testid="delayed-effects-section"
          className="p-3.5 flex flex-col justify-between gap-2.5 min-w-0"
        >
          <div className="space-y-2 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <TrendingUp className="w-3.5 h-3.5 text-sky-400 shrink-0" aria-hidden="true" />
                <span className="font-display text-[11px] font-semibold uppercase tracking-wide text-slate-200 truncate">
                  Efectos en Curso / Maduración
                </span>
              </div>
              <span className="font-mono text-[10px] text-slate-500 shrink-0">Cola de rezagos</span>
            </div>

            {maturedEffectsLastTurn.length > 0 && (
              <div className="px-2.5 py-1.5 border border-sky-500/30 bg-sky-950/20 text-[10px] text-sky-200 flex items-center justify-between gap-2">
                <span className="truncate">
                  Maduraron este turno: <strong>{maturedEffectsLastTurn.length}</strong>{' '}
                  {maturedEffectsLastTurn.length === 1 ? 'medida' : 'medidas'} (
                  {maturedEffectsLastTurn[0].channelLabel})
                </span>
                <span className="font-mono text-sky-300 shrink-0">APLICADO</span>
              </div>
            )}

            {visibleQueue.length === 0 ? (
              <div className="px-2.5 py-3 border border-[#1B2332] bg-[#0D131F] text-[11px] text-slate-400">
                Sin efectos diferidos pendientes. Los cambios de tasa, devaluación o reformas se
                encolarán aquí con sus rezagos reales.
              </div>
            ) : (
              <div className="divide-y divide-[#18202E] border border-[#1B2332] bg-[#0D131F]">
                {visibleQueue.map((eff) => {
                  const cat = getCategoryMeta(eff.category);
                  const impact = formatEffectImpactSummary(eff);
                  return (
                    <div
                      key={eff.id}
                      data-testid={`delayed-effect-row-${eff.category}`}
                      className="px-2.5 py-1.5 flex items-center justify-between gap-2 text-[11px]"
                    >
                      <div className="min-w-0 flex items-center gap-2">
                        <span
                          className={`px-1.5 py-0.5 border font-mono text-[9px] font-semibold shrink-0 ${cat.tagClass}`}
                        >
                          {cat.tag}
                        </span>
                        <div className="min-w-0">
                          <div className="text-slate-200 truncate leading-tight">{eff.label}</div>
                          <div className="text-[10px] font-mono text-slate-500 truncate">
                            {eff.channelLabel}
                          </div>
                        </div>
                      </div>
                      <div className="text-right shrink-0 font-mono tabular-nums whitespace-nowrap">
                        <div className={`text-[10px] font-semibold ${impact.toneClass}`}>
                          {impact.text}
                        </div>
                        <div className="text-[10px] text-slate-400">en +{eff.turnsRemaining}t</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="pt-2 border-t border-[#18202E] text-[10px] font-mono text-slate-500 leading-relaxed">
            Rezagos reales: Tasa (Act T+1 · IPC T+2/3) · FX (IPC T+1/2 · Balanza T+3/4) ·
            Reformas/RIGI (T+6 a T+10).
          </div>
        </div>

        {/* COLUMN 2: NIEBLA DE GUERRA ESTADÍSTICA (INDEC) */}
        <div
          data-testid="statistical-fog-section"
          className="p-3.5 flex flex-col justify-between gap-2.5 min-w-0"
        >
          <div className="space-y-2 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <Radio className="w-3.5 h-3.5 text-amber-400 shrink-0" aria-hidden="true" />
                <span className="font-display text-[11px] font-semibold uppercase tracking-wide text-slate-200 truncate">
                  Niebla Estadística (Alta Frecuencia vs. INDEC)
                </span>
              </div>
              <span className="font-mono text-[10px] text-amber-300 shrink-0">
                ±{fog.uncertaintyMarginPct.toFixed(1)}%
              </span>
            </div>

            {/* High-frequency in-month projection boxes */}
            <div className="grid grid-cols-2 gap-2">
              <div className="p-2 border border-[#1E2636] bg-[#0D131F] min-w-0">
                <div className="text-[10px] text-slate-400 font-mono uppercase truncate">
                  IPC Est. Mes Actual
                </div>
                <div className="mt-0.5 font-mono tabular-nums text-sm font-semibold text-amber-300 whitespace-nowrap">
                  {formatNumber(fog.estimatedIpcHighFreq, 1)}%{' '}
                  <span className="text-[10px] font-normal text-slate-400">
                    ±{fog.uncertaintyMarginPct.toFixed(1)}%
                  </span>
                </div>
                <div className="text-[10px] font-mono tabular-nums text-slate-500 truncate">
                  Rango {formatNumber(fog.estimatedIpcMin, 1)}%–{formatNumber(fog.estimatedIpcMax, 1)}%
                </div>
              </div>

              <div className="p-2 border border-[#1E2636] bg-[#0D131F] min-w-0">
                <div className="text-[10px] text-slate-400 font-mono uppercase truncate">
                  EMAE Est. Alta Frec.
                </div>
                <div
                  className={`mt-0.5 font-mono tabular-nums text-sm font-semibold whitespace-nowrap ${
                    fog.estimatedEmaeHighFreq >= 0 ? 'text-emerald-300' : 'text-red-300'
                  }`}
                >
                  {formatSignedDelta(fog.estimatedEmaeHighFreq, 1, '%')}{' '}
                  <span className="text-[10px] font-normal text-slate-400">
                    ±{fog.uncertaintyMarginPct.toFixed(1)}%
                  </span>
                </div>
                <div className="text-[10px] font-mono tabular-nums text-slate-500 truncate">
                  Rango {formatSignedDelta(fog.estimatedEmaeMin, 1, '%')} a{' '}
                  {formatSignedDelta(fog.estimatedEmaeMax, 1, '%')}
                </div>
              </div>
            </div>

            {/* Daily proxies */}
            <div className="grid grid-cols-2 gap-2 text-[10px] font-mono tabular-nums">
              <div className="px-2.5 py-1.5 border border-[#1A2230] bg-[#0C111B] flex items-center justify-between gap-2">
                <span className="text-slate-400 truncate">ARCA diaria i.a.</span>
                <span
                  className={
                    fog.dailyArcaRevenueYoyPct >= 0
                      ? 'text-emerald-400 shrink-0'
                      : 'text-red-400 shrink-0'
                  }
                >
                  {formatSignedDelta(fog.dailyArcaRevenueYoyPct, 1, '%')}
                </span>
              </div>
              <div className="px-2.5 py-1.5 border border-[#1A2230] bg-[#0C111B] flex items-center justify-between gap-2">
                <span className="text-slate-400 truncate">CAMMESA eléc.</span>
                <span
                  className={
                    fog.electricityDemandYoyPct >= 0
                      ? 'text-emerald-400 shrink-0'
                      : 'text-red-400 shrink-0'
                  }
                >
                  {formatSignedDelta(fog.electricityDemandYoyPct, 1, '%')}
                </span>
              </div>
            </div>

            {/* Official confirmed previous month */}
            <div className="px-2.5 py-1.5 border border-[#1D2638] bg-[#0E1422] flex flex-wrap items-center justify-between gap-1.5 text-[10px] font-mono tabular-nums">
              <span className="text-slate-300">
                Dato Oficial INDEC (Mes {fog.lastConfirmedMonth}):{' '}
                <strong className="text-slate-100">
                  IPC {formatNumber(fog.officialConfirmedIpc, 1)}%
                </strong>{' '}
                · EMAE {formatSignedDelta(fog.officialConfirmedEmae, 1, '%')}
              </span>
              {Math.abs(fog.lastIpcSurprisePp) >= 0.1 && (
                <span
                  className={
                    fog.lastIpcSurprisePp > 0 ? 'text-red-400 shrink-0' : 'text-emerald-400 shrink-0'
                  }
                >
                  Sorpr. {formatSignedDelta(fog.lastIpcSurprisePp, 1, 'pp')}
                </span>
              )}
            </div>
          </div>

          {/* Discretionary action: Intervenir Metodología INDEC (stacked cleanly to prevent overflow) */}
          <div className="pt-2 border-t border-[#18202E] space-y-2">
            {fog.indecInterventionStatus === 'clean' ? (
              <div className="space-y-1.5">
                <div className="text-[10px] text-slate-400 leading-snug">
                  Maquilla IPC y pobreza por 2 turnos. Al 3er turno se filtra al mercado (+
                  {INDEC_LEAK_COUNTRY_RISK_BPS} pb RP y FMI congelado).
                </div>
                <button
                  type="button"
                  data-testid="intervene-indec-btn"
                  disabled={disabled || !onInterveneIndec}
                  onClick={() => onInterveneIndec?.()}
                  className="w-full px-3 py-1.5 border border-amber-500/50 bg-amber-950/40 hover:bg-amber-900/50 text-amber-200 font-mono text-[10px] font-semibold uppercase tracking-wide transition-colors disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <EyeOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Intervenir Metodología INDEC</span>
                </button>
              </div>
            ) : fog.indecInterventionStatus === 'active' ? (
              <div
                data-testid="indec-active-warning"
                className="px-2.5 py-1.5 border border-amber-500/50 bg-amber-950/35 text-[10px] text-amber-200 flex items-start gap-2"
              >
                <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                <span>
                  <strong>Maquillaje INDEC activo (-{fog.indecCosmeticDiscountPp.toFixed(1)} pp):</strong>{' '}
                  IPC reportado {formatNumber(fog.reportedIpcMonthly, 1)}%. Quedan{' '}
                  <strong>{fog.indecMaskTurnsRemaining}</strong>{' '}
                  {fog.indecMaskTurnsRemaining === 1 ? 'turno' : 'turnos'} antes de filtrarse al
                  mercado.
                </span>
              </div>
            ) : (
              <div
                data-testid="indec-exposed-banner"
                className="px-2.5 py-1.5 border border-red-500/60 bg-red-950/40 text-[10px] text-red-200 flex items-start gap-2"
              >
                <ShieldAlert className="w-3.5 h-3.5 text-red-400 shrink-0 mt-0.5" />
                <span>
                  <strong>Escándalo INDEC expuesto:</strong> +{INDEC_LEAK_COUNTRY_RISK_BPS} pb RP,
                  credibilidad dañada y revisiones FMI congeladas ({fog.imfReviewsFrozenTurns}m).
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ROW 2: Full-Width CUT Cash Flow + 6-Month Maturity Calendar (Zero Overlap) */}
      <div
        data-testid="cut-cashflow-section"
        className="p-3.5 border-t border-[#1E2636] space-y-2.5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Landmark className="w-3.5 h-3.5 text-emerald-400 shrink-0" aria-hidden="true" />
            <span className="font-display text-[11px] font-semibold uppercase tracking-wide text-slate-200">
              Flujo de Caja Real (CUT) y Calendario de Vencimientos de Capital e Intereses
            </span>
          </div>
          <span className="font-mono text-[10px] text-slate-500">
            Picos Bonares/Globales Ene &amp; Jul · Licitaciones Quincenales ARS
          </span>
        </div>

        {/* 3 Liquid Cash KPI Cells */}
        <div className="grid grid-cols-3 gap-2 font-mono tabular-nums">
          <div className="px-3 py-2 border border-[#1E2636] bg-[#0D131F] flex items-center justify-between gap-2">
            <span className="text-[10px] text-slate-400 uppercase">Caja Líquida CUT (ARS)</span>
            <span className={`text-xs font-bold whitespace-nowrap ${cutToneClass}`} data-testid="cut-cash-value">
              ${formatNumber(cut.cajaCUT, 2)} B
            </span>
          </div>
          <div className="px-3 py-2 border border-[#1E2636] bg-[#0D131F] flex items-center justify-between gap-2">
            <span className="text-[10px] text-slate-400 uppercase">Caja Tesoro USD</span>
            <span className="text-xs font-bold text-slate-100 whitespace-nowrap">
              USD {formatInteger(cut.cajaCutUsdM)}M
            </span>
          </div>
          <div className="px-3 py-2 border border-[#1E2636] bg-[#0D131F] flex items-center justify-between gap-2">
            <span className="text-[10px] text-slate-400 uppercase">Deuda Flotante</span>
            <span
              className={`text-xs font-bold whitespace-nowrap ${
                cut.deudaFlotanteTrn > 0 ? 'text-red-400' : 'text-slate-400'
              }`}
            >
              ${formatNumber(cut.deudaFlotanteTrn, 2)} B
            </span>
          </div>
        </div>

        {/* Clean Tabular 6-Month Maturity Calendar */}
        <div className="border border-[#1B2332] bg-[#0D131F] overflow-x-auto">
          <table className="w-full text-left border-collapse font-mono tabular-nums text-[10px]">
            <thead>
              <tr className="border-b border-[#18202E] text-[9px] uppercase text-slate-400">
                <th className="py-1.5 pl-2.5 pr-2 font-medium whitespace-nowrap">
                  <span className="inline-flex items-center gap-1">
                    <CalendarClock className="w-3 h-3 text-slate-400" aria-hidden="true" />
                    Período
                  </span>
                </th>
                <th className="py-1.5 px-2 font-medium">Perfil de Vencimientos</th>
                <th className="py-1.5 px-2 text-right font-medium whitespace-nowrap">
                  1ra / 2da Quinc. ARS
                </th>
                <th className="py-1.5 pl-2 pr-2.5 text-right font-medium whitespace-nowrap">
                  Bonos USD
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#171F2D]">
              {cut.maturityCalendar6m.slice(0, isExecutive ? 4 : 6).map((entry) => (
                <tr
                  key={entry.month}
                  data-testid={entry.isUsdPeakMonth ? 'cut-usd-peak-row' : 'cut-maturity-row'}
                  className={entry.isUsdPeakMonth ? 'bg-red-950/25' : ''}
                >
                  <td className="py-1.5 pl-2.5 pr-2 whitespace-nowrap">
                    <span
                      className={`font-semibold ${
                        entry.isUsdPeakMonth ? 'text-amber-300' : 'text-slate-200'
                      }`}
                    >
                      {entry.dateLabel}
                    </span>
                  </td>
                  <td className="py-1.5 px-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      {entry.isUsdPeakMonth && (
                        <span className="px-1.5 py-0.5 border border-red-500/50 bg-red-950/60 text-red-300 text-[9px] font-semibold whitespace-nowrap shrink-0">
                          PICO USD
                        </span>
                      )}
                      <span className="text-slate-400 truncate">{entry.label}</span>
                    </div>
                  </td>
                  <td className="py-1.5 px-2 text-right text-slate-300 whitespace-nowrap">
                    ${formatNumber(entry.pesoFirstFortnightTrn, 1)}B / $
                    {formatNumber(entry.pesoSecondFortnightTrn, 1)}B
                  </td>
                  <td
                    className={`py-1.5 pl-2 pr-2.5 text-right whitespace-nowrap ${
                      entry.isUsdPeakMonth ? 'text-red-300 font-semibold' : 'text-slate-300'
                    }`}
                  >
                    USD {formatInteger(entry.usdBondMaturityUsdM)}M
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Floating debt bomb or crisis notice */}
        {soonestFloatingTurns !== null ? (
          <div className="px-2.5 py-1.5 border border-red-500/50 bg-red-950/35 text-[10px] text-red-200 flex items-center gap-1.5">
            <Flame className="w-3.5 h-3.5 text-red-400 shrink-0" aria-hidden="true" />
            <span>
              Deuda flotante CAMMESA/Contratistas (${formatNumber(cut.deudaFlotanteTrn, 2)} B)
              explota en <strong>{soonestFloatingTurns}t</strong> (-2,4 pts actividad y pago forzoso
              1,25x).
            </span>
          </div>
        ) : cut.lastCashCrisisNotice ? (
          <div className="text-[10px] text-amber-200/90 leading-snug">
            {cut.lastCashCrisisNotice}
          </div>
        ) : (
          <div className="text-[10px] font-mono text-slate-500">
            Si la Caja Líquida CUT cae por debajo de los vencimientos exigibles, se activará el
            Modal de Priorización de Pagos en Crisis.
          </div>
        )}
      </div>
    </section>
  );
}
