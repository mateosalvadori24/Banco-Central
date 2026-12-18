import {
  AlertTriangle,
  Crosshair,
  Gavel,
  Handshake,
  Scale,
  ShieldAlert,
  Users,
} from 'lucide-react';
import { SYSTEMIC_EVENT_CATEGORY_LABELS } from '../engine/events';
import { normalizeCounterpartRivalryState } from '../engine/institutionalNegotiationEngine';
import type {
  BoardComplexityMode,
  MacroSnapshot,
  NegotiationActorId,
  NegotiationTopicType,
  PlayerRole,
} from '../simulation/types';

interface InstitutionalDynamicsPanelProps {
  current: MacroSnapshot;
  boardMode?: BoardComplexityMode;
  playerRole?: PlayerRole;
  onOpenNegotiationTable?: (topic: NegotiationTopicType, actorId?: NegotiationActorId) => void;
  disabled?: boolean;
}

export function InstitutionalDynamicsPanel({
  current,
  boardMode = 'full',
  playerRole = 'bcra-president',
  onOpenNegotiationTable,
  disabled = false,
}: InstitutionalDynamicsPanelProps) {
  const rivalry = normalizeCounterpartRivalryState(current.counterpartRivalry, current);
  const isExecutive = boardMode === 'executive';
  const recentHistory = (current.negotiationHistory ?? []).slice(0, isExecutive ? 2 : 3);

  const frictionTone =
    rivalry.frictionScore >= 60
      ? 'text-red-400'
      : rivalry.frictionScore >= 38
        ? 'text-amber-300'
        : 'text-emerald-400';

  const frictionBarTone =
    rivalry.frictionScore >= 60
      ? 'bg-red-500'
      : rivalry.frictionScore >= 38
        ? 'bg-amber-400'
        : 'bg-emerald-400';

  return (
    <section
      data-testid="institutional-dynamics-panel"
      aria-label="Mesa Económica, Tensión Doctrinal y Negociación Toma y Daca"
      className="border-t border-[#1E2636] bg-[#0A0E16]"
    >
      {/* Header */}
      <div className="px-4 py-2.5 border-b border-[#1A2230] flex flex-wrap items-center justify-between gap-2 bg-[#0D121D]">
        <div className="flex items-center gap-2 min-w-0">
          <Scale className="w-3.5 h-3.5 text-emerald-400 shrink-0" aria-hidden="true" />
          <h3 className="font-display text-xs font-semibold text-slate-100 truncate">
            Mesa Económica (BCRA ↔ Hacienda) y Negociación &ldquo;Toma y Daca&rdquo;
          </h3>
        </div>
        <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] tabular-nums">
          {current.lastTacticalBulletLabel && (
            <span className="px-2 py-0.5 border border-sky-500/40 bg-sky-950/40 text-sky-300 inline-flex items-center gap-1">
              <Crosshair className="w-3 h-3" aria-hidden="true" />
              Última Q2: {current.lastTacticalBulletLabel}
            </span>
          )}
          <span className="px-2 py-0.5 border border-[#243044] bg-[#111723] text-slate-300">
            Fricción:{' '}
            <strong className={frictionTone}>{rivalry.frictionScore}/100</strong>
          </span>
        </div>
      </div>

      {/* 2 Balanced Columns */}
      <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[#1E2636]">
        {/* LEFT: MESA ECONÓMICA — TENSIÓN DOCTRINAL BCRA ↔ MINISTRO */}
        <div
          data-testid="mesa-economica-rivalry-section"
          className="p-3.5 flex flex-col justify-between gap-2.5 min-w-0"
        >
          <div className="space-y-2.5 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <Users className="w-3.5 h-3.5 text-amber-400 shrink-0" aria-hidden="true" />
                <span className="font-display text-[11px] font-semibold uppercase tracking-wide text-slate-200 truncate">
                  {playerRole === 'bcra-president'
                    ? 'Contraparte IA · Hacienda'
                    : 'Contraparte IA · BCRA'}
                </span>
              </div>
              <span
                data-testid="counterpart-doctrine-badge"
                className="px-1.5 py-0.5 border border-amber-500/40 bg-amber-950/40 font-mono text-[9px] font-semibold text-amber-200 shrink-0"
              >
                {rivalry.counterpartDoctrineLabel}
              </span>
            </div>

            <div className="p-2.5 border border-[#1E2636] bg-[#0D131F] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-100 truncate">
                  {rivalry.counterpartName}
                </span>
                <span className="font-mono text-[10px] text-slate-400 tabular-nums shrink-0">
                  Sintonía <strong className="text-slate-100">{rivalry.alignmentScore}%</strong>
                </span>
              </div>

              {/* Friction Bar */}
              <div className="space-y-1">
                <div className="flex items-center justify-between font-mono text-[9px] text-slate-400">
                  <span>Fricción Doctrinal (Arbitraje Presidencial ≥ 72)</span>
                  <span className={frictionTone}>{rivalry.frictionScore}/100</span>
                </div>
                <div className="h-1.5 w-full bg-[#18202E] overflow-hidden">
                  <div
                    className={`h-full transition-all duration-300 ${frictionBarTone}`}
                    style={{ width: `${Math.min(100, rivalry.frictionScore)}%` }}
                  />
                </div>
              </div>

              {rivalry.coordinationDelayTurns > 0 && (
                <div className="px-2 py-1 border border-red-500/50 bg-red-950/35 text-[10px] text-red-200 flex items-center gap-1.5">
                  <ShieldAlert className="w-3.5 h-3.5 text-red-400 shrink-0" aria-hidden="true" />
                  <span>
                    Coordinación demorada por <strong>{rivalry.coordinationDelayTurns}t</strong>{' '}
                    (pactos fiscales-monetarios bloqueados).
                  </span>
                </div>
              )}
            </div>

            {/* Counterpart Warnings in Mesa Económica */}
            {rivalry.warnings.length > 0 ? (
              <div className="space-y-1.5">
                {rivalry.warnings.slice(0, isExecutive ? 1 : 2).map((warn) => (
                  <div
                    key={warn.id}
                    data-testid="counterpart-warning-item"
                    className={`px-2.5 py-1.5 border text-[10px] leading-snug flex items-start gap-2 ${
                      warn.severity === 'critical'
                        ? 'border-red-500/50 bg-red-950/30 text-red-200'
                        : 'border-amber-500/40 bg-amber-950/25 text-amber-200'
                    }`}
                  >
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>
                      <strong>Mes {warn.month}:</strong> {warn.message}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="px-2.5 py-2 border border-[#1B2332] bg-[#0D131F] text-[10px] text-slate-400">
                Sin advertencias doctrinales activas en la Mesa Económica. Si tus decisiones chocan
                con el perfil <strong>{rivalry.counterpartDoctrineLabel}</strong>, la contraparte
                demorará coordinaciones o forzará arbitraje presidencial.
              </div>
            )}
          </div>

          {rivalry.lastArbitrationNotice && (
            <div className="pt-1.5 border-t border-[#18202E] text-[10px] text-amber-200/90 leading-snug">
              {rivalry.lastArbitrationNotice}
            </div>
          )}
        </div>

        {/* RIGHT: MESA DE NEGOCIACIÓN DINÁMICA ("TOMA Y DACA") */}
        <div
          data-testid="toma-y-daca-launcher-section"
          className="p-3.5 flex flex-col justify-between gap-2.5 min-w-0"
        >
          <div className="space-y-2.5 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <Handshake className="w-3.5 h-3.5 text-emerald-400 shrink-0" aria-hidden="true" />
                <span className="font-display text-[11px] font-semibold uppercase tracking-wide text-slate-200 truncate">
                  Mesa &ldquo;Toma y Daca&rdquo;
                </span>
              </div>
              <span className="font-mono text-[10px] text-emerald-300 shrink-0">
                3 Líneas Rojas
              </span>
            </div>

            <p className="text-[11px] text-slate-400 leading-snug">
              Negociá cara a cara leyes críticas, Presupuesto y revisiones del FMI frente a{' '}
              <strong className="text-slate-200">
                Gobernadores, Bloques Provinciales, Staff FMI y CGT
              </strong>{' '}
              usando concesiones, ATN, obras RIGI o metas de reservas.
            </p>

            {/* 3 Direct Launch Buttons */}
            <div className="grid grid-cols-1 gap-1.5">
              <button
                type="button"
                disabled={disabled || !onOpenNegotiationTable}
                data-testid="open-negotiation-law-btn"
                onClick={() =>
                  onOpenNegotiationTable?.('critical-law', 'bloques-provinciales')
                }
                className="w-full px-2.5 py-2 border border-emerald-500/45 bg-emerald-950/30 hover:bg-emerald-900/40 text-emerald-200 font-mono text-[10px] font-semibold transition-colors flex items-center justify-between gap-2 text-left disabled:opacity-40 cursor-pointer"
              >
                <span className="inline-flex items-center gap-1.5 min-w-0 truncate">
                  <Gavel className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">Ley Crítica / Reformas</span>
                </span>
                <span className="text-[9px] text-emerald-300/80 whitespace-nowrap shrink-0">
                  Bloques · CGT
                </span>
              </button>

              <button
                type="button"
                disabled={disabled || !onOpenNegotiationTable}
                data-testid="open-negotiation-budget-btn"
                onClick={() =>
                  onOpenNegotiationTable?.('national-budget', 'gobernadores-dialoguistas')
                }
                className="w-full px-2.5 py-2 border border-sky-500/45 bg-sky-950/30 hover:bg-sky-900/40 text-sky-200 font-mono text-[10px] font-semibold transition-colors flex items-center justify-between gap-2 text-left disabled:opacity-40 cursor-pointer"
              >
                <span className="inline-flex items-center gap-1.5 min-w-0 truncate">
                  <Handshake className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">Presupuesto Nacional</span>
                </span>
                <span className="text-[9px] text-sky-300/80 whitespace-nowrap shrink-0">
                  Gobernadores
                </span>
              </button>

              <button
                type="button"
                disabled={disabled || !onOpenNegotiationTable}
                data-testid="open-negotiation-imf-btn"
                onClick={() => onOpenNegotiationTable?.('imf-review', 'staff-fmi')}
                className="w-full px-2.5 py-2 border border-amber-500/45 bg-amber-950/30 hover:bg-amber-900/40 text-amber-200 font-mono text-[10px] font-semibold transition-colors flex items-center justify-between gap-2 text-left disabled:opacity-40 cursor-pointer"
              >
                <span className="inline-flex items-center gap-1.5 min-w-0 truncate">
                  <Scale className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">Revisión Staff FMI</span>
                </span>
                <span className="text-[9px] text-amber-300/80 whitespace-nowrap shrink-0">
                  +USD 1.200M
                </span>
              </button>
            </div>
          </div>

          {/* Recent negotiation records */}
          {recentHistory.length > 0 && (
            <div className="pt-2 border-t border-[#18202E] space-y-1">
              {recentHistory.map((rec) => (
                <div
                  key={rec.id}
                  data-testid="negotiation-history-row"
                  className="flex items-center justify-between gap-2 font-mono text-[10px]"
                >
                  <span className="text-slate-300 truncate">
                    M{rec.month} · {rec.actorLabel}
                  </span>
                  <span
                    className={`px-1.5 py-0 border text-[9px] font-semibold shrink-0 ${
                      rec.approved
                        ? 'border-emerald-500/50 bg-emerald-950/40 text-emerald-300'
                        : 'border-red-500/50 bg-red-950/40 text-red-300'
                    }`}
                  >
                    {rec.approved ? `APROBADO (${rec.approvalOddsPct}%)` : `CAÍDO (${rec.approvalOddsPct}%)`}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Subtle Systemic Event Director strip (never exposes hidden mutators) */}
      {(current.worldSeed || (current.eventDirector?.resolvedHistory?.length ?? 0) > 0) && (
        <div
          data-testid="event-director-footer-strip"
          className="px-4 py-1.5 border-t border-[#18202E] bg-[#080B12] flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] text-slate-400"
        >
          <span className="truncate">
            {current.eventDirector?.resolvedHistory?.[0] ? (
              <>
                Último evento ({SYSTEMIC_EVENT_CATEGORY_LABELS[current.eventDirector.resolvedHistory[0].category]} · M
                {current.eventDirector.resolvedHistory[0].month}):{' '}
                <strong className="text-slate-200">
                  {current.eventDirector.resolvedHistory[0].title}
                </strong>{' '}
                — {current.eventDirector.resolvedHistory[0].chosenOptionLabel}
              </>
            ) : (
              'Director de Eventos Sistémico activo · Escenario dinámico por tensión macro y decisiones.'
            )}
          </span>
          {current.worldSeed && (
            <span
              data-testid="world-seed-tag"
              className="px-1.5 py-0.5 border border-[#222D40] bg-[#0D131F] text-slate-400 shrink-0"
            >
              Semilla: {current.worldSeed}
            </span>
          )}
        </div>
      )}
    </section>
  );
}
