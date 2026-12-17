import { AlertTriangle, Check, Landmark, ShieldCheck, Users, X } from 'lucide-react';
import { normalizeCabinetDynamicsState } from '../engine/finalExpansionEngine';
import type { MacroSnapshot } from '../simulation/types';

interface CabinetSummitCardProps {
  current: MacroSnapshot;
  onResolveCabinetSummit?: (choice: 'concede' | 'refuse') => void;
  onResolvePresidentialPressure?: (choice: 'accept' | 'refuse') => void;
  disabled?: boolean;
}

export function CabinetSummitCard({
  current,
  onResolveCabinetSummit,
  onResolvePresidentialPressure,
  disabled = false,
}: CabinetSummitCardProps) {
  const cab = normalizeCabinetDynamicsState(current.cabinetDynamics, current);

  const approvalTone =
    cab.presidentialApprovalPct >= 52
      ? 'text-emerald-400'
      : cab.presidentialApprovalPct >= 38
        ? 'text-amber-300'
        : 'text-red-400';

  const approvalBar =
    cab.presidentialApprovalPct >= 52
      ? 'bg-emerald-500'
      : cab.presidentialApprovalPct >= 38
        ? 'bg-amber-400'
        : 'bg-red-500';

  const pendingDemand =
    cab.presidentialDemand && cab.presidentialDemand.status === 'pending'
      ? cab.presidentialDemand
      : null;

  const pendingSummit =
    cab.activeSummit && cab.activeSummit.status === 'pending' ? cab.activeSummit : null;

  const trustPct =
    current.ministerModeState?.presidentialTrustPct ??
    Math.round(current.sectors.economyMinistry);

  return (
    <section
      data-testid="cabinet-summit-card"
      aria-label="Dinámica de Gabinete y Casa Rosada"
      className="space-y-2"
    >
      <div className="flex items-center justify-between gap-2 text-[11px]">
        <h3 className="inline-flex items-center gap-1.5 font-display text-xs font-semibold text-slate-200">
          <Landmark className="w-3.5 h-3.5 text-amber-400 shrink-0" aria-hidden="true" />
          <span>Casa Rosada y Mesa Chica</span>
        </h3>
        <span
          data-testid="cabinet-honeymoon-badge"
          className={`font-mono text-[10px] font-semibold tabular-nums ${
            cab.honeymoonMonthsLeft > 0 ? 'text-emerald-400' : 'text-slate-400'
          }`}
        >
          {cab.honeymoonMonthsLeft > 0
            ? `Luna de miel: ${cab.honeymoonMonthsLeft}m`
            : 'Luna de miel vencida'}
        </span>
      </div>

      <div className="p-2.5 rounded-md bg-[#0E131D] border border-[#222B3B] space-y-2.5">
        {/* Presidential Approval + Trust */}
        <div className="space-y-1">
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span className="text-slate-300">Imagen Presidencial</span>
            <span
              data-testid="presidential-approval-value"
              className={`font-mono tabular-nums font-semibold ${approvalTone}`}
            >
              {Math.round(cab.presidentialApprovalPct)}%
            </span>
          </div>
          <div className="h-1.5 w-full bg-[#1C2434] rounded-xs overflow-hidden">
            <div
              className={`h-full transition-all duration-300 ${approvalBar}`}
              style={{ width: `${Math.min(100, Math.max(0, cab.presidentialApprovalPct))}%` }}
            />
          </div>
          <div className="flex items-center justify-between gap-2 text-[10px] font-mono tabular-nums text-slate-400">
            <span>Confianza Casa Rosada: {Math.round(trustPct)}%</span>
            <span>
              {cab.presidentialPressureActive
                ? 'Presión preelectoral activa'
                : `Próxima Mesa Chica: M${Math.ceil((current.month + 0.01) / 3) * 3}`}
            </span>
          </div>
        </div>

        {/* Presidential Electoral Pressure Demand (<35% popularity near elections) */}
        {pendingDemand && (
          <div
            data-testid="presidential-pressure-box"
            className="p-2.5 rounded bg-red-950/35 border border-red-500/45 space-y-2"
          >
            <div className="flex items-start gap-1.5 text-[11px] font-semibold text-red-200">
              <AlertTriangle className="w-3.5 h-3.5 text-red-400 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{pendingDemand.title}</span>
            </div>
            <p className="text-[10.5px] text-slate-200 leading-snug">{pendingDemand.description}</p>
            {onResolvePresidentialPressure && (
              <div className="grid grid-cols-2 gap-1.5 pt-1">
                <button
                  type="button"
                  disabled={disabled}
                  data-testid="btn-presidential-pressure-accede"
                  onClick={() => onResolvePresidentialPressure('accept')}
                  className="px-2 py-1.5 rounded bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/50 text-amber-200 text-[10.5px] font-semibold transition-colors cursor-pointer disabled:opacity-45 whitespace-nowrap"
                >
                  Acompañar (+Confianza)
                </button>
                <button
                  type="button"
                  disabled={disabled}
                  data-testid="btn-presidential-pressure-refuse"
                  onClick={() => onResolvePresidentialPressure('refuse')}
                  className="px-2 py-1.5 rounded bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/50 text-emerald-200 text-[10.5px] font-semibold transition-colors cursor-pointer disabled:opacity-45 whitespace-nowrap"
                >
                  Sostener Ancla (+Cred.)
                </button>
              </div>
            )}
          </div>
        )}

        {/* Quarterly Cabinet Summit ("Mesa Chica") Dilemma */}
        {pendingSummit && (
          <div
            data-testid="cabinet-summit-dilemma-box"
            className="p-2.5 rounded bg-amber-950/25 border border-amber-500/45 space-y-2"
          >
            <div className="flex items-center justify-between gap-2 text-[10.5px]">
              <span className="inline-flex items-center gap-1 font-semibold text-amber-300">
                <Users className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Mesa Chica · {pendingSummit.ministryName}</span>
              </span>
              <span className="font-mono text-[10px] text-amber-200 tabular-nums">
                Mes {pendingSummit.month}
              </span>
            </div>
            <div className="text-xs font-semibold text-slate-100 leading-snug">
              {pendingSummit.headline}
            </div>
            <p className="text-[10.5px] text-slate-300 leading-snug">
              {pendingSummit.demandSummary}
            </p>
            <div className="text-[10px] font-mono tabular-nums text-slate-400 flex flex-wrap gap-x-2.5 gap-y-0.5">
              <span>Costo: +${pendingSummit.fiscalCostTrn.toFixed(2)}B fiscal</span>
              <span>
                Beneficio: +{pendingSummit.approvalBonusPct}% Img. / +
                {pendingSummit.governabilityBonusPct}% Gob.
              </span>
            </div>
            {onResolveCabinetSummit && (
              <div className="grid grid-cols-2 gap-1.5 pt-1">
                <button
                  type="button"
                  disabled={disabled}
                  data-testid="btn-cabinet-summit-approve"
                  onClick={() => onResolveCabinetSummit('concede')}
                  className="inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/50 text-emerald-200 text-[10.5px] font-semibold transition-colors cursor-pointer disabled:opacity-45 whitespace-nowrap"
                >
                  <Check className="w-3 h-3 shrink-0" aria-hidden="true" />
                  <span>Conceder Partida</span>
                </button>
                <button
                  type="button"
                  disabled={disabled}
                  data-testid="btn-cabinet-summit-reject"
                  onClick={() => onResolveCabinetSummit('refuse')}
                  className="inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded bg-[#181E2B] hover:bg-[#232C3F] border border-[#32405A] text-slate-200 text-[10.5px] font-semibold transition-colors cursor-pointer disabled:opacity-45 whitespace-nowrap"
                >
                  <X className="w-3 h-3 shrink-0" aria-hidden="true" />
                  <span>Rechazar (Disciplina)</span>
                </button>
              </div>
            )}
          </div>
        )}

        {!pendingDemand && !pendingSummit && cab.lastCabinetNotice && (
          <div
            data-testid="cabinet-latest-notice"
            className="pt-1.5 border-t border-[#1A2230] text-[10.5px] text-slate-300 leading-snug flex items-start gap-1.5"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{cab.lastCabinetNotice}</span>
          </div>
        )}
      </div>
    </section>
  );
}
