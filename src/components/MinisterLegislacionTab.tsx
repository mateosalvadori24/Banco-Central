import { CheckCircle2, Gavel, MapPin } from 'lucide-react';
import {
  MINISTER_LEGISLATIVE_PROPOSAL_LIST,
  normalizeEconomyMinisterPolicy,
} from '../engine/aiCounterpart';
import {
  computeRegionalFiscalBoard,
  normalizeMinisterAdvancedState,
  REGIONAL_BLOC_LIST,
} from '../engine/etapa10MinisterEngine';
import type {
  BoardComplexityMode,
  EconomyMinisterPolicy,
  LegislativeTrackMode,
  MacroSnapshot,
  MinisterLegislativeProposalId,
  RegionalBlocId,
} from '../simulation/types';

export interface MinisterLegislacionTabProps {
  current: MacroSnapshot;
  ministerPolicy: EconomyMinisterPolicy;
  boardMode: BoardComplexityMode;
  disabled?: boolean;
  onUpdateMinisterPolicy: (patch: Partial<EconomyMinisterPolicy>) => void;
  onSubmitLawWithTrack?: (
    proposalId: MinisterLegislativeProposalId,
    track: LegislativeTrackMode
  ) => void;
  onToggleBudgetReconduction?: () => void;
  onSignRegionalPact?: (blocId: RegionalBlocId) => void;
}

export function MinisterLegislacionTab({
  current,
  ministerPolicy,
  disabled = false,
  onUpdateMinisterPolicy,
  onSubmitLawWithTrack,
  onToggleBudgetReconduction,
  onSignRegionalPact,
}: MinisterLegislacionTabProps) {
  const mp = normalizeEconomyMinisterPolicy(ministerPolicy);
  const mState = current.ministerModeState;
  const adv = normalizeMinisterAdvancedState(mState?.advanced);
  const regionalBoard = computeRegionalFiscalBoard(current, mp);
  const congressSupportPct = current.congress?.governingSupportPct ?? 45;
  const passedLaws = mState?.passedLaws ?? [];
  const latestNotice = mState?.lastLegislativeNotice ?? adv.lastAdvancedNotice;

  return (
    <div className="space-y-4" data-testid="minister-legislacion-tab">
      {/* Clean institutional & political banner */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-md bg-emerald-500/10 border border-emerald-500/30 text-[11px] text-emerald-200">
        <span className="font-medium">
          Leyes y Federalismo: Vía Legislativa (Congreso / DNU), Leyes Estructurales, Presupuesto y Tablero Federal por Regiones (5 Bloques).
        </span>
        <span className="text-slate-400 font-mono">
          Energía, RIGI y Trabajo en Secretarías
        </span>
      </div>

      {latestNotice && (
        <div
          data-testid="minister-legislacion-notice"
          className="px-3 py-2 rounded-md bg-[#0E131D] border border-sky-500/40 text-xs text-slate-200"
        >
          {latestNotice}
        </div>
      )}

      {/* 1. Vía Legislativa y Decretos (DNU vs Ley en Congreso + Reconducción Presupuestaria) */}
      <section
        className="rounded-lg border border-slate-800 bg-[#0b101b] p-3.5"
        data-testid="minister-legislative-track-section"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <Gavel className="w-4 h-4 text-sky-400" />
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-100">
              Vía Legislativa, Decretos (DNU) y Presupuesto
            </h3>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-mono text-slate-300">
              Respaldo Congreso: <strong className="text-sky-300">{congressSupportPct}%</strong>
            </span>
          </div>
        </div>

        {/* Track selector */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-3">
          <button
            type="button"
            data-testid="btn-legislative-track-ley"
            disabled={disabled}
            onClick={() => onUpdateMinisterPolicy({ legislativeTrack: 'ley' })}
            className={`p-2.5 rounded-md border text-left transition-colors cursor-pointer ${
              mp.legislativeTrack === 'ley'
                ? 'border-sky-400 bg-sky-500/15 text-sky-100'
                : 'border-slate-800 bg-slate-900/50 text-slate-400 hover:text-slate-200'
            }`}
          >
            <div className="text-xs font-semibold">Proyecto de Ley (Congreso · 2–3 turnos)</div>
            <div className="text-[10px] opacity-80 mt-0.5">
              Requiere mayoría (48%–52%), pero otorga seguridad jurídica plena (-80 pb extra al sancionarse).
            </div>
          </button>
          <button
            type="button"
            data-testid="btn-legislative-track-dnu"
            disabled={disabled}
            onClick={() => onUpdateMinisterPolicy({ legislativeTrack: 'dnu' })}
            className={`p-2.5 rounded-md border text-left transition-colors cursor-pointer ${
              mp.legislativeTrack === 'dnu'
                ? 'border-amber-400 bg-amber-500/15 text-amber-100'
                : 'border-slate-800 bg-slate-900/50 text-slate-400 hover:text-slate-200'
            }`}
          >
            <div className="text-xs font-semibold">DNU / Facultades Delegadas (Inmediato)</div>
            <div className="text-[10px] opacity-80 mt-0.5">
              Vigencia en el acto desde 28% de apoyo, pero expuesto a rechazo bicameral si caés debajo de 45%.
            </div>
          </button>
        </div>

        {/* 3 Core Structural Proposals */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
          {MINISTER_LEGISLATIVE_PROPOSAL_LIST.map((law) => {
            const isPassed = passedLaws.includes(law.id);
            const isDnu = adv.dnuActiveLaws.includes(law.id);
            const pending = adv.pendingBills.find((b) => b.proposalId === law.id);
            return (
              <div
                key={law.id}
                className={`rounded-md border p-3 flex flex-col justify-between gap-2 ${
                  isPassed
                    ? 'border-emerald-500/40 bg-emerald-500/5'
                    : pending
                      ? 'border-sky-500/40 bg-sky-500/5'
                      : 'border-slate-800 bg-slate-900/50'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-1 mb-1">
                    <span className="text-xs font-semibold text-slate-100">{law.shortLabel}</span>
                    {isPassed ? (
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300">
                        {isDnu ? 'VIGENTE (DNU)' : 'LEY VIGENTE'}
                      </span>
                    ) : pending ? (
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-300">
                        TRÁMITE · {pending.turnsRemaining}m
                      </span>
                    ) : (
                      <span className="text-[10px] font-mono text-slate-400">
                        ≥{law.minCongressSupportPct}% Ley
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-400 leading-relaxed">{law.description}</p>
                </div>
                <button
                  type="button"
                  data-testid={`btn-minister-law-${law.id}`}
                  disabled={disabled || isPassed || Boolean(pending) || !onSubmitLawWithTrack}
                  onClick={() => onSubmitLawWithTrack?.(law.id, mp.legislativeTrack ?? 'ley')}
                  className="w-full py-1.5 px-2.5 rounded text-[11px] font-semibold bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/40 text-sky-200 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  {isPassed
                    ? 'Sancionada'
                    : pending
                      ? `En debate (${pending.turnsRemaining} turnos)`
                      : mp.legislativeTrack === 'dnu'
                        ? 'Dictar por DNU'
                        : 'Enviar Proyecto de Ley'}
                </button>
              </div>
            );
          })}
        </div>

        {/* Budget Reconduction bar */}
        <div className="mt-3 pt-2.5 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2">
          <div className="text-[11px] text-slate-400">
            <strong className="text-slate-200">Reconducción Presupuestaria:</strong>{' '}
            {adv.budgetReconductionActive
              ? 'Activa — licúa gasto real (-$0,28 B/m), -2 Credibilidad y +35 pb RP.'
              : adv.budgetRejectedByCongress
                ? 'Habilitada tras rechazo parlamentario del Presupuesto.'
                : 'Se habilita únicamente si el Congreso rechaza el Proyecto de Presupuesto.'}
          </div>
          <button
            type="button"
            data-testid="btn-toggle-budget-reconduction"
            disabled={
              disabled ||
              !onToggleBudgetReconduction ||
              passedLaws.includes('presupuesto-equilibrado') ||
              (!adv.budgetRejectedByCongress && !adv.budgetReconductionActive)
            }
            onClick={() => onToggleBudgetReconduction?.()}
            className="px-3 py-1 rounded text-[11px] font-semibold bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-200 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            {adv.budgetReconductionActive ? 'Desactivar Reconducción' : 'Activar Reconducción'}
          </button>
        </div>
      </section>

      {/* 2. Tablero Fiscal Regional y Pacto con Gobernadores (5 Bloques + ATN + Obras) */}
      <section
        className="rounded-lg border border-slate-800 bg-[#0b101b] p-3.5"
        data-testid="minister-federal-map-section"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-emerald-400" />
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-100">
              Tablero Federal por Regiones y Pactos con Gobernadores (5 Bloques)
            </h3>
          </div>
          <span className="text-[11px] font-mono text-slate-400">
            Pactos firmados: {adv.regionalPacts.filter((p) => p.active).length}/5 · ≥2 frenan cuasi-monedas
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 mb-3">
          {REGIONAL_BLOC_LIST.map((bloc) => {
            const snap = regionalBoard.find((r) => r.id === bloc.id);
            const active = Boolean(snap?.pactSigned);
            const balPct = snap?.fiscalBalancePctRev ?? 0;
            const balBn = snap?.fiscalBalanceBnArs ?? 0;
            const risk = snap?.quasiCurrencyRisk ?? 'bajo';
            return (
              <div
                key={bloc.id}
                className={`rounded-md border p-2.5 flex flex-col justify-between gap-2 ${
                  active
                    ? 'border-emerald-500/50 bg-emerald-500/10'
                    : 'border-slate-800 bg-slate-900/50'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-1 mb-0.5">
                    <span className="text-xs font-semibold text-slate-100">{bloc.name}</span>
                    {active && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                  </div>
                  <div className="text-[10px] font-mono text-sky-300 mb-1">
                    {bloc.provincesLabel} · +{bloc.congressVotesBonusPct}% votos
                  </div>
                  <div className="p-1.5 rounded bg-slate-950/60 border border-slate-800/90 font-mono text-[9.5px] space-y-0.5 mb-1.5">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Bal. Fiscal:</span>
                      <span className={balPct >= 0 ? 'text-emerald-300' : 'text-rose-300'}>
                        {balPct >= 0 ? '+' : ''}
                        {balPct.toFixed(1)}% ({balBn >= 0 ? '+' : ''}${balBn}MM)
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Riesgo Cuasi-M:</span>
                      <span
                        className={
                          risk === 'alto'
                            ? 'text-rose-400 uppercase'
                            : risk === 'medio'
                              ? 'text-amber-300 uppercase'
                              : 'text-emerald-300 uppercase'
                        }
                      >
                        {risk}
                      </span>
                    </div>
                  </div>
                  <p className="text-[10px] text-slate-400 leading-snug">{bloc.description}</p>
                </div>
                <button
                  type="button"
                  data-testid={`btn-regional-pact-${bloc.id}`}
                  disabled={disabled || active || !onSignRegionalPact}
                  onClick={() => onSignRegionalPact?.(bloc.id)}
                  className="w-full py-1.5 px-2 rounded text-[11px] font-semibold bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-200 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
                >
                  {active ? 'Pacto Vigente' : `Firmar (-$${bloc.monthlyFiscalCostTrn.toFixed(2)}B/m)`}
                </button>
              </div>
            );
          })}
        </div>

        {/* ATN, Convenio Obras & Traspaso de Obras a Provincias */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2.5 border-t border-slate-800/80">
          <div>
            <div className="flex items-center justify-between text-[11px] mb-1">
              <span className="text-slate-300 font-medium">Aportes del Tesoro Nacional (ATN)</span>
              <span className="font-mono text-sky-300">${mp.atnAllocationBnArs} mil M / mes</span>
            </div>
            <input
              type="range"
              min={0}
              max={600}
              step={20}
              disabled={disabled}
              value={mp.atnAllocationBnArs}
              onChange={(e) =>
                onUpdateMinisterPolicy({ atnAllocationBnArs: Number(e.target.value) })
              }
              className="w-full accent-sky-400"
            />
            <div className="flex justify-between text-[10px] text-slate-500 font-mono">
              <span>$0 (Ajuste total)</span>
              <span>$600 mil M (Máx. apoyo)</span>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 rounded-md border border-slate-800 bg-slate-900/50 px-3 py-2">
            <div>
              <div className="text-xs font-semibold text-slate-200">
                Convenio Obras y Deudas
              </div>
              <div className="text-[10px] text-slate-400">
                Refinancia vencimientos (+4% votos/turno, -$0,25B/m).
              </div>
            </div>
            <button
              type="button"
              data-testid="btn-toggle-governor-works"
              disabled={disabled}
              onClick={() =>
                onUpdateMinisterPolicy({ governorWorksCompact: !mp.governorWorksCompact })
              }
              className={`px-2.5 py-1.5 rounded text-[11px] font-semibold border shrink-0 cursor-pointer ${
                mp.governorWorksCompact
                  ? 'border-emerald-500/50 bg-emerald-500/20 text-emerald-200'
                  : 'border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {mp.governorWorksCompact ? 'ACTIVO' : 'Activar'}
            </button>
          </div>

          <div className="flex items-center justify-between gap-2 rounded-md border border-slate-800 bg-slate-900/50 px-3 py-2">
            <div>
              <div className="text-xs font-semibold text-slate-200">
                Traspaso de Obras a Provincias
              </div>
              <div className="text-[10px] text-slate-400">
                Transfiere ejecución a provincias (+$0,18B Nación, tensa gobernadores).
              </div>
            </div>
            <button
              type="button"
              data-testid="btn-leg-works-transfer"
              disabled={disabled}
              onClick={() =>
                onUpdateMinisterPolicy({ provincialWorksTransfer: !mp.provincialWorksTransfer })
              }
              className={`px-2.5 py-1.5 rounded text-[11px] font-semibold border shrink-0 cursor-pointer ${
                mp.provincialWorksTransfer
                  ? 'border-amber-500/50 bg-amber-500/20 text-amber-200'
                  : 'border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {mp.provincialWorksTransfer ? 'TRASPASADO' : 'Nación'}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
