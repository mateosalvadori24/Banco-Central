import {
  AlertTriangle,
  CheckCircle2,
  Coins,
  Gavel,
  Handshake,
  Shield,
  X,
} from 'lucide-react';
import {
  COMPENSATION_CHIP_META,
  NEGOTIATION_ACTOR_LABELS,
  previewNegotiationOutcome,
} from '../engine/institutionalNegotiationEngine';
import type {
  ActiveNegotiationTable,
  NegotiationActorId,
  NegotiationCompensationChip,
  RedLineStance,
} from '../simulation/types';
import { formatInteger, formatNumber } from '../utils/formatters';

interface NegotiationTableModalProps {
  table: ActiveNegotiationTable;
  onUpdateRedLine: (
    redLineId: string,
    stance: RedLineStance,
    chip?: NegotiationCompensationChip
  ) => void;
  onSwitchActor?: (actorId: NegotiationActorId) => void;
  onSubmitNegotiation: () => void;
  onCancel?: () => void;
}

const ALL_ACTORS: NegotiationActorId[] = [
  'gobernadores-dialoguistas',
  'bloques-provinciales',
  'staff-fmi',
  'cgt',
];

const ALL_CHIPS: NegotiationCompensationChip[] = ['atn', 'rigi-works', 'reserve-targets'];

export function NegotiationTableModal({
  table,
  onUpdateRedLine,
  onSwitchActor,
  onSubmitNegotiation,
  onCancel,
}: NegotiationTableModalProps) {
  const preview = previewNegotiationOutcome(table);
  const allDecided = preview.resolvedCount === preview.totalCount;

  const oddsColor =
    preview.approvalOddsPct >= 72
      ? 'text-emerald-400'
      : preview.approvalOddsPct >= 55
        ? 'text-sky-300'
        : preview.approvalOddsPct >= 45
          ? 'text-amber-300'
          : 'text-red-400';

  const riskBadgeClass =
    preview.riskTier === 'Seguro'
      ? 'border-emerald-500/50 bg-emerald-950/50 text-emerald-300'
      : preview.riskTier === 'Disputado'
        ? 'border-amber-500/50 bg-amber-950/50 text-amber-300'
        : 'border-red-500/50 bg-red-950/50 text-red-300';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="negotiation-table-title"
      data-testid="negotiation-table-modal"
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto"
    >
      <div className="w-full max-w-3xl bg-[#0B0F18] border border-emerald-500/50 shadow-2xl overflow-hidden">
        {/* Top Header */}
        <div className="px-5 py-3.5 bg-[#0F1724] border-b border-[#1F2C42] flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0">
            <Handshake className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="min-w-0">
              <div className="font-mono text-[10px] uppercase tracking-widest text-emerald-300">
                Mesa de Negociación Dinámica · &ldquo;Toma y Daca&rdquo;
              </div>
              <h2
                id="negotiation-table-title"
                className="font-display text-base font-bold text-slate-100"
              >
                {table.title}
              </h2>
              <p className="mt-0.5 text-xs text-slate-400">{table.subtitle}</p>
            </div>
          </div>

          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              aria-label="Cerrar mesa de negociación"
              className="p-1 text-slate-400 hover:text-slate-100 border border-[#243044] bg-[#111827] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="p-5 space-y-4">
          {/* Actor Selector Strip */}
          {onSwitchActor && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-mono text-[10px] uppercase text-slate-500 mr-1">
                Bloque en Mesa:
              </span>
              {ALL_ACTORS.map((actorId) => {
                const active = table.actorId === actorId;
                return (
                  <button
                    key={actorId}
                    type="button"
                    data-testid={`negotiation-actor-${actorId}`}
                    onClick={() => onSwitchActor(actorId)}
                    className={`px-2.5 py-1 border font-mono text-[10px] transition-colors cursor-pointer ${
                      active
                        ? 'border-emerald-400 bg-emerald-950/50 text-emerald-200 font-semibold'
                        : 'border-[#232D40] bg-[#0D131F] text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {NEGOTIATION_ACTOR_LABELS[actorId]}
                  </button>
                );
              })}
            </div>
          )}

          {/* Live Consensus & Cost Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono tabular-nums">
            <div className="p-2.5 border border-[#1E2636] bg-[#0D131F]">
              <div className="text-[10px] text-slate-400 uppercase">Consenso Proyectado</div>
              <div className={`mt-0.5 text-base font-bold ${oddsColor}`} data-testid="negotiation-odds-value">
                {preview.approvalOddsPct}%
              </div>
              <div className="text-[9px] text-slate-500">Umbral aprobación: 55%</div>
            </div>

            <div className="p-2.5 border border-[#1E2636] bg-[#0D131F]">
              <div className="text-[10px] text-slate-400 uppercase">Estado Político</div>
              <div className="mt-1">
                <span className={`px-1.5 py-0.5 border text-[10px] font-semibold ${riskBadgeClass}`}>
                  {preview.riskTier}
                </span>
              </div>
              <div className="mt-1 text-[9px] text-slate-500">
                {preview.resolvedCount}/{preview.totalCount} líneas definidas
              </div>
            </div>

            <div className="p-2.5 border border-[#1E2636] bg-[#0D131F]">
              <div className="text-[10px] text-slate-400 uppercase">Costo Caja CUT</div>
              <div
                className={`mt-0.5 text-sm font-bold ${
                  preview.totalCutCostTrn > 0 ? 'text-amber-300' : 'text-emerald-400'
                }`}
              >
                {preview.totalCutCostTrn > 0
                  ? `-$${formatNumber(preview.totalCutCostTrn, 2)} B`
                  : '$0,00 B'}
              </div>
              <div className="text-[9px] text-slate-500">
                Déficit {preview.totalDeficitDeltaTrn >= 0 ? '+' : ''}
                ${formatNumber(preview.totalDeficitDeltaTrn, 2)} B
              </div>
            </div>

            <div className="p-2.5 border border-[#1E2636] bg-[#0D131F]">
              <div className="text-[10px] text-slate-400 uppercase">Compensaciones</div>
              <div className="mt-0.5 text-xs font-semibold text-sky-300">
                {preview.rigiWorksCount > 0 ? `${preview.rigiWorksCount}x RIGI ` : ''}
                {preview.extraReservesTargetUsdM > 0
                  ? `+USD ${formatInteger(preview.extraReservesTargetUsdM)}M`
                  : preview.rigiWorksCount === 0
                    ? 'Sin extras'
                    : ''}
              </div>
              <div className="text-[9px] text-slate-500">
                Plantado: {preview.standFirmCount} {preview.standFirmCount === 1 ? 'vez' : 'veces'}
              </div>
            </div>
          </div>

          {/* 3 Explicit Red Lines */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[10px] uppercase tracking-wider text-slate-300 font-semibold">
                3 Líneas Rojas Explícitas de {table.actorLabel}
              </span>
              <span className="font-mono text-[10px] text-slate-500">
                Aceptá, compensá (ATN / RIGI / Reservas) o plantate
              </span>
            </div>

            {table.redLines.map((rl, idx) => {
              const activeChip = rl.chosenChip ?? rl.preferredChip;
              return (
                <div
                  key={rl.id}
                  data-testid={`negotiation-redline-${idx + 1}`}
                  className="p-3 border border-[#222D42] bg-[#0D131F] space-y-2"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="px-1.5 py-0.5 border border-red-500/40 bg-red-950/40 font-mono text-[9px] font-semibold text-red-300">
                          LÍNEA ROJA #{idx + 1}
                        </span>
                        <span className="font-display text-xs font-semibold text-slate-100">
                          {rl.title}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-slate-400">{rl.detail}</p>
                    </div>
                    <span className="font-mono text-[10px] text-amber-300/90 shrink-0">
                      {rl.concessionCostLabel}
                    </span>
                  </div>

                  {/* 3 Stance Buttons */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                    <button
                      type="button"
                      data-testid={`rl-${idx + 1}-accept`}
                      onClick={() => onUpdateRedLine(rl.id, 'accept-concession')}
                      className={`px-2.5 py-1.5 border font-mono text-[10px] transition-colors flex items-center justify-center gap-1.5 cursor-pointer ${
                        rl.stance === 'accept-concession'
                          ? 'border-emerald-400 bg-emerald-950/55 text-emerald-200 font-semibold'
                          : 'border-[#253147] bg-[#111827] text-slate-300 hover:border-emerald-500/60'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>Aceptar Concesión (+22%)</span>
                    </button>

                    <button
                      type="button"
                      data-testid={`rl-${idx + 1}-compensate`}
                      onClick={() => onUpdateRedLine(rl.id, 'offer-compensation', activeChip)}
                      className={`px-2.5 py-1.5 border font-mono text-[10px] transition-colors flex items-center justify-center gap-1.5 cursor-pointer ${
                        rl.stance === 'offer-compensation'
                          ? 'border-sky-400 bg-sky-950/55 text-sky-200 font-semibold'
                          : 'border-[#253147] bg-[#111827] text-slate-300 hover:border-sky-500/60'
                      }`}
                    >
                      <Coins className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>Compensar ({COMPENSATION_CHIP_META[activeChip].shortLabel})</span>
                    </button>

                    <button
                      type="button"
                      data-testid={`rl-${idx + 1}-stand-firm`}
                      onClick={() => onUpdateRedLine(rl.id, 'stand-firm')}
                      className={`px-2.5 py-1.5 border font-mono text-[10px] transition-colors flex items-center justify-center gap-1.5 cursor-pointer ${
                        rl.stance === 'stand-firm'
                          ? 'border-red-400 bg-red-950/55 text-red-200 font-semibold'
                          : 'border-[#253147] bg-[#111827] text-slate-300 hover:border-red-500/60'
                      }`}
                    >
                      <Shield className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>Plantarse (-16% · $0)</span>
                    </button>
                  </div>

                  {/* Compensation Chip Selector when 'offer-compensation' is active */}
                  {rl.stance === 'offer-compensation' && (
                    <div className="pt-1.5 border-t border-[#1C2536] flex flex-wrap items-center gap-1.5">
                      <span className="font-mono text-[9px] uppercase text-sky-300">
                        Ficha de cambio:
                      </span>
                      {ALL_CHIPS.map((chipId) => {
                        const chipMeta = COMPENSATION_CHIP_META[chipId];
                        const isPicked = activeChip === chipId;
                        const isPref = rl.preferredChip === chipId;
                        return (
                          <button
                            key={chipId}
                            type="button"
                            data-testid={`rl-${idx + 1}-chip-${chipId}`}
                            onClick={() => onUpdateRedLine(rl.id, 'offer-compensation', chipId)}
                            className={`px-2 py-0.5 border font-mono text-[10px] transition-colors cursor-pointer ${
                              isPicked
                                ? 'border-sky-400 bg-sky-900/50 text-sky-100 font-semibold'
                                : 'border-[#263248] bg-[#0B101A] text-slate-400 hover:text-slate-200'
                            }`}
                          >
                            {chipMeta.shortLabel}
                            {isPref ? ' ★' : ''}
                          </button>
                        );
                      })}
                      <span className="font-mono text-[9px] text-slate-400 ml-auto">
                        {COMPENSATION_CHIP_META[activeChip].costHint}
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Outcome preview bar */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[10px] font-mono">
            <div className="px-2.5 py-1.5 border border-emerald-500/30 bg-emerald-950/20 text-emerald-200">
              {table.rewardSummary}
            </div>
            <div className="px-2.5 py-1.5 border border-red-500/30 bg-red-950/20 text-red-200">
              {table.failureRiskSummary}
            </div>
          </div>
        </div>

        {/* Footer Submit */}
        <div className="px-5 py-3 bg-[#090D15] border-t border-[#1A2230] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-[11px] text-slate-400">
            {!allDecided ? (
              <>
                <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" aria-hidden="true" />
                <span>Definí tu postura en las 3 líneas rojas para cerrar la negociación.</span>
              </>
            ) : (
              <>
                <Gavel className="w-3.5 h-3.5 text-emerald-400 shrink-0" aria-hidden="true" />
                <span>
                  Resultado estimado:{' '}
                  <strong className={oddsColor}>
                    {preview.approvalOddsPct >= 55 ? 'APROBACIÓN' : 'RIESGO DE CAÍDA'} (
                    {preview.approvalOddsPct}%)
                  </strong>
                </span>
              </>
            )}
          </div>

          <button
            type="button"
            disabled={!allDecided}
            data-testid="submit-negotiation-btn"
            onClick={onSubmitNegotiation}
            className="inline-flex items-center gap-2 px-5 py-2 bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-700 disabled:text-slate-400 disabled:cursor-not-allowed text-slate-950 font-semibold text-xs transition-colors cursor-pointer"
          >
            <Gavel className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Sellar Negociación / Votar</span>
          </button>
        </div>
      </div>
    </div>
  );
}
