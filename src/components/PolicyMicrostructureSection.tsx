import { Building2, Radar, ShieldCheck, Sliders } from 'lucide-react';
import {
  normalizeArcaFxAudit,
  normalizeMicrostructure,
} from '../engine/etapa7Engine';
import type {
  BoardComplexityMode,
  FciCaucionCapPct,
  MacroSnapshot,
  MicrostructureState,
  RofexLongLegLevel,
} from '../simulation/types';
import { formatInteger, formatNumber } from '../utils/formatters';

interface PolicyMicrostructureSectionProps {
  current: MacroSnapshot;
  boardMode: BoardComplexityMode;
  delegatedToBoard: boolean;
  disabled: boolean;
  onUpdateMicrostructure?: (patch: Partial<MicrostructureState>) => void;
  onToggleArcaAudit?: () => void;
}

const FCI_CAP_OPTIONS: Array<{
  pct: FciCaucionCapPct;
  label: string;
  hint: string;
}> = [
  { pct: 100, label: 'Sin tope', hint: '100% libre' },
  { pct: 60, label: '60%', hint: 'Estira plazo' },
  { pct: 35, label: '35%', hint: 'Baja muro M+1' },
  { pct: 15, label: '15%', hint: 'Tope estricto' },
];

const ROFEX_LONG_OPTIONS: Array<{
  id: RofexLongLegLevel;
  label: string;
}> = [
  { id: 'none', label: 'Inactiva' },
  { id: 'moderate', label: 'Moderada' },
  { id: 'strong', label: 'Fuerte' },
];

export function PolicyMicrostructureSection({
  current,
  boardMode,
  delegatedToBoard,
  disabled,
  onUpdateMicrostructure,
  onToggleArcaAudit,
}: PolicyMicrostructureSectionProps) {
  const micro = normalizeMicrostructure(current.microstructure);
  const arca = normalizeArcaFxAudit(current.arcaFxAudit, current.fxGap);
  const isAutomated = boardMode === 'executive' || delegatedToBoard;

  if (isAutomated) {
    return (
      <section
        data-testid="microstructure-delegated-summary"
        className="pt-3 border-t border-[#1E2636]"
      >
        <div className="p-2.5 rounded-md bg-[#0B0E14] border border-emerald-500/35 text-[10.5px] text-slate-300 space-y-1">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] uppercase tracking-wider text-emerald-300 font-semibold">
              Microestructura y ARCA · Piloto Automático
            </span>
            <span className="text-[10px] font-mono text-slate-400">
              {boardMode === 'executive' ? 'Modo Ejecutivo' : 'Delegado'}
            </span>
          </div>
          <p className="leading-snug text-slate-400">
            El Directorio Técnico ajusta Market Makers, tope FCI en cauciones 1D, ROFEX tramo largo (3M–6M) y auditorías ARCA según la brecha y el riesgo país.
          </p>
        </div>
      </section>
    );
  }

  return (
    <section
      data-testid="microstructure-controls-section"
      aria-label="Microestructura Financiera y Auditorías Cambiarias"
      className="pt-3 border-t border-[#1E2636] space-y-3"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-slate-100 flex items-center gap-1.5">
          <Sliders className="w-3.5 h-3.5 text-sky-400" aria-hidden="true" />
          Microestructura y Fiscalización
        </span>
        <span className="text-[10px] font-mono text-slate-400">
          Mercado de Capitales
        </span>
      </div>

      {/* a) Market Makers */}
      <div className="p-2.5 rounded-md bg-[#0B0E14] border border-[#1E2636] space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-[11px] font-medium text-slate-200 flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5 text-sky-400 shrink-0" aria-hidden="true" />
              Creadores de Mercado (Market Makers)
            </div>
            <p className="text-[10px] text-slate-400 leading-snug mt-0.5">
              Línea de liquidez intradiaria a bancos líderes a cambio de cotización permanente en Letras/Bonos (-35 pb EMBI, +2 Bancos).
            </p>
          </div>
          <button
            type="button"
            disabled={disabled || !onUpdateMicrostructure}
            aria-pressed={micro.marketMakersEnabled}
            data-testid="btn-toggle-market-makers"
            onClick={() =>
              onUpdateMicrostructure?.({ marketMakersEnabled: !micro.marketMakersEnabled })
            }
            className={`px-2.5 py-1.5 rounded text-[10.5px] font-mono font-semibold shrink-0 transition-colors cursor-pointer border ${
              micro.marketMakersEnabled
                ? 'bg-emerald-500/20 border-emerald-500/60 text-emerald-200'
                : 'bg-[#111621] border-[#263145] text-slate-300 hover:bg-[#171E2C]'
            }`}
          >
            {micro.marketMakersEnabled ? 'ACTIVOS' : 'INACTIVO'}
          </button>
        </div>
      </div>

      {/* b) Regulación FCI y Cauciones 1D */}
      <div className="p-2.5 rounded-md bg-[#0B0E14] border border-[#1E2636] space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-medium text-slate-200">
            Tope FCI Money Market en Cauciones 1D
          </span>
          <span className="text-[10.5px] font-mono text-sky-300">
            {micro.fciCaucionCapPct === 100 ? 'Sin tope' : `Máx. ${micro.fciCaucionCapPct}%`}
          </span>
        </div>
        <div
          role="radiogroup"
          aria-label="Tope FCI en Cauciones Bursátiles 1D"
          className="grid grid-cols-4 gap-1"
        >
          {FCI_CAP_OPTIONS.map((opt) => {
            const active = micro.fciCaucionCapPct === opt.pct;
            return (
              <button
                key={opt.pct}
                type="button"
                role="radio"
                aria-checked={active}
                disabled={disabled || !onUpdateMicrostructure}
                data-testid={`btn-fci-cap-${opt.pct}`}
                onClick={() => onUpdateMicrostructure?.({ fciCaucionCapPct: opt.pct })}
                className={`py-1.5 px-1 rounded text-[10.5px] font-mono transition-colors cursor-pointer ${
                  active
                    ? 'bg-sky-500 text-slate-950 font-semibold'
                    : 'bg-[#111621] text-slate-400 hover:text-slate-100 hover:bg-[#171E2C]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
        <p className="text-[10px] text-slate-400 leading-snug">
          Fuerza rotación hacia títulos del Tesoro a plazo: descomprime el muro M+1 y recorta brecha sin subir la TNA.
        </p>
      </div>

      {/* c) Intervención Quirúrgica ROFEX Tramo Largo (3M–6M) */}
      <div className="p-2.5 rounded-md bg-[#0B0E14] border border-[#1E2636] space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-medium text-slate-200 flex items-center gap-1.5">
            <Radar className="w-3.5 h-3.5 text-amber-400 shrink-0" aria-hidden="true" />
            ROFEX Quirúrgico Tramo Largo (3M–6M)
          </span>
          <span className="text-[10px] font-mono text-amber-300">
            0 USD Spot hoy
          </span>
        </div>
        <div
          role="radiogroup"
          aria-label="Intervención Quirúrgica ROFEX Tramo Largo"
          className="grid grid-cols-3 gap-1"
        >
          {ROFEX_LONG_OPTIONS.map((opt) => {
            const active = micro.rofexLongLegIntervention === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                role="radio"
                aria-checked={active}
                disabled={disabled || !onUpdateMicrostructure}
                data-testid={`btn-rofex-long-${opt.id}`}
                onClick={() =>
                  onUpdateMicrostructure?.({ rofexLongLegIntervention: opt.id })
                }
                className={`py-1.5 rounded text-[10.5px] font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-amber-500 text-slate-950 font-semibold'
                    : 'bg-[#111621] text-slate-400 hover:text-slate-100 hover:bg-[#171E2C]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
        <p className="text-[10px] text-slate-400 leading-snug">
          Ancla la curva implícita 3M/6M y la expectativa REM sin vender reservas físicas; asume quebranto en pesos solo si el oficial salta sobre el crawling.
        </p>
      </div>

      {/* d) Auditorías Cambiarias BCRA / Aduana / ARCA (enabled when fxGap > 35%) */}
      <div
        data-testid="arca-audit-card"
        className={`p-2.5 rounded-md border space-y-1.5 ${
          arca.eligible
            ? 'bg-amber-950/20 border-amber-500/45'
            : 'bg-[#0B0E14] border-[#1E2636]'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-[11px] font-medium text-slate-200 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-amber-400 shrink-0" aria-hidden="true" />
              Auditorías Cambiarias (BCRA / Aduana / ARCA)
            </div>
            <p className="text-[10px] text-slate-400 leading-snug mt-0.5">
              {arca.eligible
                ? `Brecha actual ${formatNumber(current.fxGap, 1)}% (>35%): fiscaliza subfacturación exportadora y sobrefacturación importadora (+USD 260M–420M/mes, -0,35 Actividad, -4 Agro).`
                : `Se habilita únicamente cuando la brecha cambiaria supera el 35% (actual: ${formatNumber(current.fxGap, 1)}%).`}
            </p>
          </div>
          <button
            type="button"
            disabled={disabled || !arca.eligible || !onToggleArcaAudit}
            aria-pressed={arca.active}
            data-testid="btn-toggle-arca-audit"
            onClick={() => onToggleArcaAudit?.()}
            className={`px-2.5 py-1.5 rounded text-[10.5px] font-mono font-semibold shrink-0 transition-colors border ${
              !arca.eligible
                ? 'bg-[#111621] border-[#1E2636] text-slate-500 cursor-not-allowed'
                : arca.active
                  ? 'bg-amber-500 text-slate-950 border-amber-400 cursor-pointer'
                  : 'bg-[#111621] border-amber-500/50 text-amber-200 hover:bg-amber-950/40 cursor-pointer'
            }`}
          >
            {!arca.eligible ? 'BLOQ. ≤35%' : arca.active ? 'ACTIVA' : 'ACTIVAR'}
          </button>
        </div>
        {arca.lastRecoveredUsdM > 0 && (
          <div className="text-[10px] font-mono text-emerald-300">
            Último operativo: +USD {formatInteger(arca.lastRecoveredUsdM)}M recuperados.
          </div>
        )}
      </div>
    </section>
  );
}
