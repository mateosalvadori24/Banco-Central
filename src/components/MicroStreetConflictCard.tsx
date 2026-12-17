import { AlertTriangle, Coins, Handshake, Plane, ShieldAlert, Truck } from 'lucide-react';
import { normalizeMicroStreetState } from '../engine/finalExpansionEngine';
import type {
  BoardComplexityMode,
  MacroSnapshot,
  SectoralConflictChoice,
} from '../simulation/types';
import { formatNumber } from '../utils/formatters';

interface MicroStreetConflictCardProps {
  current: MacroSnapshot;
  boardMode?: BoardComplexityMode;
  onResolveSectoralConflict?: (choice: SectoralConflictChoice) => void;
  disabled?: boolean;
}

export function MicroStreetConflictCard({
  current,
  boardMode = 'full',
  onResolveSectoralConflict,
  disabled = false,
}: MicroStreetConflictCardProps) {
  const street = normalizeMicroStreetState(current.microStreet, current);
  const isExecutive = boardMode === 'executive';
  const activeConflict = street.activeConflict;

  return (
    <section
      data-testid="micro-street-conflict-card"
      aria-label="Microeconomía de la Calle, Costo Argentino y Conflictividad Sectorial"
      className="border-t border-[#1E2636] bg-[#0C111B]"
    >
      <div className="px-4 py-2 border-b border-[#1A2230] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Coins className="w-3.5 h-3.5 text-emerald-400 shrink-0" aria-hidden="true" />
          <h3 className="font-display text-xs font-semibold text-slate-100">
            Microeconomía de la Calle · Argendólares, Costo Argentino y Gremios Clave
          </h3>
        </div>
        <span className="text-[10.5px] font-mono tabular-nums text-slate-400">
          {street.costInDollarsAlert
            ? 'Alerta Costo Argentino (ITCRM < 85)'
            : 'Competitividad cambiaria dentro de rango'}
        </span>
      </div>

      {/* 3 Compact Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[#1A2230]">
        {/* 1. Colchón ("Canuto") vs Argendólares */}
        <div className="px-3.5 py-2.5 min-w-0">
          <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
            <span className="truncate font-medium text-slate-300">Argendólares</span>
            <span
              className={`font-mono text-[10px] font-semibold tabular-nums whitespace-nowrap ${
                street.lastMonthChanneledUsdB > 0
                  ? 'text-emerald-400'
                  : street.lastMonthChanneledUsdB < 0
                    ? 'text-red-400'
                    : 'text-slate-400'
              }`}
            >
              {street.lastMonthChanneledUsdB > 0
                ? `+USD ${formatNumber(street.lastMonthChanneledUsdB, 2)}B/m`
                : street.lastMonthChanneledUsdB < 0
                  ? `-USD ${formatNumber(Math.abs(street.lastMonthChanneledUsdB), 2)}B/m`
                  : 'Sin ingreso neto'}
            </span>
          </div>
          <div className="mt-1 flex items-baseline justify-between gap-2 font-mono tabular-nums">
            <span
              data-testid="street-argendolares-stock"
              className="text-sm font-semibold text-emerald-300"
            >
              USD {formatNumber(street.argendollarsDepositsUsdB, 1)}B
            </span>
            <span className="text-[10.5px] text-slate-400">
              Canuto: USD {formatNumber(street.mattressDollarsUsdB, 0)}B
            </span>
          </div>
          {!isExecutive && (
            <div className="mt-1 text-[10px] text-slate-400 font-mono tabular-nums truncate">
              Crédito privado en USD: {street.privateFxCreditGrowthPct >= 0 ? '+' : ''}
              {formatNumber(street.privateFxCreditGrowthPct, 1)}% · Sin emisión ARS
            </div>
          )}
        </div>

        {/* 2. Costo Argentino en Dólares (ITCRM < 85) */}
        <div className="px-3.5 py-2.5 min-w-0">
          <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
            <span className="inline-flex items-center gap-1 truncate font-medium text-slate-300">
              <Plane className="w-3 h-3 text-slate-400 shrink-0" aria-hidden="true" />
              <span className="truncate">Costo Argentino</span>
            </span>
            <span
              data-testid="street-argentine-cost-badge"
              className={`font-mono text-[10px] font-semibold whitespace-nowrap ${
                street.costInDollarsAlert ? 'text-red-400' : 'text-emerald-400'
              }`}
            >
              {street.costInDollarsAlert ? 'Atraso (<85)' : 'Equilibrado'}
            </span>
          </div>
          <div className="mt-1 flex items-baseline justify-between gap-2 font-mono tabular-nums">
            <span
              data-testid="street-tourism-drain"
              className={`text-sm font-semibold ${
                street.outboundTourismDrainUsdM >= 220
                  ? 'text-red-400'
                  : street.outboundTourismDrainUsdM > 0
                    ? 'text-amber-300'
                    : 'text-slate-200'
              }`}
            >
              -USD {Math.round(street.outboundTourismDrainUsdM)}M/m
            </span>
            <span className="text-[10.5px] text-slate-400">
              ITCRM {formatNumber(current.itcrm, 1)}
            </span>
          </div>
          {!isExecutive && (
            <div className="mt-1 text-[10px] text-slate-400 truncate">
              {street.pymeCompetitivenessPenaltyPts > 0
                ? `PyMEs/Regionales: -${formatNumber(street.pymeCompetitivenessPenaltyPts, 2)} pts act. por costos en USD`
                : 'Sin drenaje extraordinario por turismo ni tarjetas exterior.'}
            </div>
          )}
        </div>

        {/* 3. Conflictividad Sectorial Específica */}
        <div className="px-3.5 py-2.5 min-w-0">
          <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
            <span className="inline-flex items-center gap-1 truncate">
              <Truck className="w-3 h-3 text-slate-400 shrink-0" aria-hidden="true" />
              <span className="truncate">Frente Sectorial</span>
            </span>
            <span
              data-testid="street-conflict-status"
              className={`font-mono text-[10px] font-semibold whitespace-nowrap ${
                activeConflict ? 'text-red-400' : 'text-emerald-400'
              }`}
            >
              {activeConflict ? `Activo (${activeConflict.turnsRemaining}t)` : 'En calma'}
            </span>
          </div>
          <div className="mt-1 text-xs font-semibold text-slate-100 truncate">
            {activeConflict ? activeConflict.title : 'Sin paros ni lockouts activos'}
          </div>
          <div className="mt-0.5 text-[10px] text-slate-400 truncate">
            {activeConflict
              ? activeConflict.unionOrChamber
              : 'Camioneros · La Bancaria · Mesa de Enlace'}
          </div>
        </div>
      </div>

      {/* Active Sectoral Conflict Action Bar (appears only when triggered) */}
      {activeConflict && (
        <div
          data-testid="active-sectoral-conflict-box"
          data-conflict-id={activeConflict.type}
          className="mx-3.5 mb-3 p-3 rounded-md bg-red-950/30 border border-red-500/45 space-y-2"
        >
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="space-y-0.5 min-w-0">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-red-200">
                <ShieldAlert className="w-3.5 h-3.5 text-red-400 shrink-0" aria-hidden="true" />
                <span>{activeConflict.title}</span>
              </div>
              <p className="text-[11px] text-slate-200 leading-snug">
                {activeConflict.triggerReason}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono tabular-nums text-red-200 shrink-0">
              {activeConflict.supplyInflationPp > 0 && (
                <span>+{formatNumber(activeConflict.supplyInflationPp, 2)} pp IPC</span>
              )}
              {activeConflict.exportsImpactUsdM < 0 && (
                <span>-USD {Math.abs(Math.round(activeConflict.exportsImpactUsdM))}M liq.</span>
              )}
              {activeConflict.activityImpactPts < 0 && (
                <span>{formatNumber(activeConflict.activityImpactPts, 2)} Act.</span>
              )}
            </div>
          </div>

          {onResolveSectoralConflict && (
            <div className="flex flex-wrap items-center gap-2 pt-1.5 border-t border-red-500/25">
              <button
                type="button"
                disabled={disabled}
                data-testid="btn-sectoral-conflict-negotiate"
                onClick={() => onResolveSectoralConflict('negotiate-concession')}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/50 text-emerald-200 text-[11px] font-semibold transition-colors cursor-pointer disabled:opacity-45 whitespace-nowrap"
              >
                <Handshake className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Abrir Mesa de Diálogo (Levanta medida)</span>
              </button>
              <button
                type="button"
                disabled={disabled}
                data-testid="btn-sectoral-conflict-hold"
                onClick={() => onResolveSectoralConflict('hold-firm')}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-[#181E2B] hover:bg-[#232C3F] border border-amber-500/45 text-amber-200 text-[11px] font-semibold transition-colors cursor-pointer disabled:opacity-45 whitespace-nowrap"
              >
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Conciliación Obligatoria / Firmeza (+Credibilidad)</span>
              </button>
            </div>
          )}
        </div>
      )}

      {!activeConflict && !isExecutive && street.lastMicroNotice && (
        <div
          data-testid="street-latest-notice"
          className="px-4 py-1.5 border-t border-[#1A2230] text-[10.5px] text-slate-300"
        >
          {street.lastMicroNotice}
        </div>
      )}
    </section>
  );
}
