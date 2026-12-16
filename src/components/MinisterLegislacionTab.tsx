import {
  CheckCircle2,
  Clock,
  Flame,
  Gavel,
  Landmark,
  MapPin,
  Scale,
  Sparkles,
  Users,
  Wrench,
} from 'lucide-react';
import {
  MINISTER_LEGISLATIVE_PROPOSAL_LIST,
  normalizeEconomyMinisterPolicy,
} from '../engine/aiCounterpart';
import {
  DEREGULATION_LIST,
  normalizeMinisterAdvancedState,
  REGIONAL_BLOC_LIST,
  RIGI_PROJECT_LIST,
} from '../engine/etapa10MinisterEngine';
import {
  normalizeEnergyInfrastructureState,
  normalizeWageBargainingMode,
} from '../engine/jurisdictionEngine';
import type {
  BoardComplexityMode,
  DeregulationPackageId,
  EconomyMinisterPolicy,
  LegislativeTrackMode,
  MacroSnapshot,
  MinisterLegislativeProposalId,
  RegionalBlocId,
  RigiProjectId,
  WageBargainingHomologationMode,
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
  onApproveRigiProject?: (projectId: RigiProjectId) => void;
  onEnactDeregulation?: (packageId: DeregulationPackageId) => void;
  onLaunchEnergyPlan?: () => void;
}

const WAGE_BARGAINING_OPTIONS: Array<{
  id: WageBargainingHomologationMode;
  label: string;
  effect: string;
  tone: string;
}> = [
  {
    id: 'techo-paritario',
    label: 'Techo Paritario',
    effect: '-0,45 pp IPC · -1,2 Salario Real · +4% Conflictividad',
    tone: 'border-amber-500/40 bg-amber-500/15 text-amber-200',
  },
  {
    id: 'pauta-acordada',
    label: 'Pauta Acordada',
    effect: 'Equilibrio neutral entre ancla de precios y poder adquisitivo',
    tone: 'border-sky-500/40 bg-sky-500/15 text-sky-200',
  },
  {
    id: 'paritaria-libre',
    label: 'Paritaria Libre',
    effect: '+1,4 Salario Real · -4% Conflictividad · +0,55 pp IPC',
    tone: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200',
  },
];

export function MinisterLegislacionTab({
  current,
  ministerPolicy,
  boardMode,
  disabled = false,
  onUpdateMinisterPolicy,
  onSubmitLawWithTrack,
  onToggleBudgetReconduction,
  onSignRegionalPact,
  onApproveRigiProject,
  onEnactDeregulation,
  onLaunchEnergyPlan,
}: MinisterLegislacionTabProps) {
  const mp = normalizeEconomyMinisterPolicy(ministerPolicy);
  const mState = current.ministerModeState;
  const adv = normalizeMinisterAdvancedState(mState?.advanced);
  const energy = normalizeEnergyInfrastructureState(adv.energyInfrastructure);
  const wageMode = normalizeWageBargainingMode(mp.wageBargainingMode);
  const congressSupportPct = current.congress?.governingSupportPct ?? 45;
  const passedLaws = mState?.passedLaws ?? [];
  const isExecutive = boardMode === 'executive';
  const latestNotice = mState?.lastLegislativeNotice ?? adv.lastAdvancedNotice;

  return (
    <div className="space-y-4" data-testid="minister-legislacion-tab">
      {/* Clean delegation banner */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-md bg-emerald-500/10 border border-emerald-500/30 text-[11px] text-emerald-200">
        <span className="font-medium">
          Jurisdicción de Hacienda y Producción: Congreso, DNU, Mapa Federal (5 bloques), RIGI, Desregulación y Energía/Paritarias.
        </span>
        <span className="text-slate-400 font-mono">
          Com. &ldquo;A&rdquo; y SEFyC delegadas al BCRA (IA)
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
                        ? `Dictar por DNU`
                        : `Enviar Proyecto de Ley`}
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

      {/* 2. Mapa Federal y Pacto con Gobernadores (4 Bloques Regionales + ATN + Obras) */}
      <section
        className="rounded-lg border border-slate-800 bg-[#0b101b] p-3.5"
        data-testid="minister-federal-map-section"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-emerald-400" />
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-100">
              Mapa Federal y Pacto con Gobernadores (5 Bloques)
            </h3>
          </div>
          <span className="text-[11px] font-mono text-slate-400">
            Pactos firmados: {adv.regionalPacts.filter((p) => p.active).length}/5 · ≥2 frenan cuasi-monedas
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 mb-3">
          {REGIONAL_BLOC_LIST.map((bloc) => {
            const pact = adv.regionalPacts.find((p) => p.id === bloc.id);
            const active = Boolean(pact?.active);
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

        {/* ATN & Convenio Obras */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2.5 border-t border-slate-800/80">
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

          <div className="flex items-center justify-between gap-3 rounded-md border border-slate-800 bg-slate-900/50 px-3 py-2">
            <div>
              <div className="text-xs font-semibold text-slate-200">
                Convenio Federal de Obras y Deudas
              </div>
              <div className="text-[10px] text-slate-400">
                Refinancia vencimientos provinciales (+4% votos Congreso/turno, costo $0,25 B/m).
              </div>
            </div>
            <button
              type="button"
              data-testid="btn-toggle-governor-works"
              disabled={disabled}
              onClick={() =>
                onUpdateMinisterPolicy({ governorWorksCompact: !mp.governorWorksCompact })
              }
              className={`px-3 py-1.5 rounded text-[11px] font-semibold border shrink-0 cursor-pointer ${
                mp.governorWorksCompact
                  ? 'border-emerald-500/50 bg-emerald-500/20 text-emerald-200'
                  : 'border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {mp.governorWorksCompact ? 'ACTIVO' : 'Activar'}
            </button>
          </div>
        </div>
      </section>

      {/* 3. Agenda de Desregulación y Proyectos RIGI */}
      <section
        className="rounded-lg border border-slate-800 bg-[#0b101b] p-3.5"
        data-testid="minister-rigi-dereg-section"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-400" />
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-100">
              Proyectos RIGI Sectoriales y Agenda de Desregulación
            </h3>
          </div>
          <span className="text-[11px] font-mono text-slate-400">
            RIGI activos: {adv.rigiProjects.filter((p) => p.status === 'active').length}/4 ·
            Desregulaciones: {adv.deregulationPackages.filter((d) => d.status === 'active').length}/4
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-2.5 mb-3">
          {RIGI_PROJECT_LIST.map((spec) => {
            const st = adv.rigiProjects.find((p) => p.id === spec.id);
            const status = st?.status ?? 'available';
            return (
              <div
                key={spec.id}
                className={`rounded-md border p-2.5 flex flex-col justify-between gap-2 ${
                  status === 'active'
                    ? 'border-emerald-500/50 bg-emerald-500/10'
                    : status === 'maturing'
                      ? 'border-sky-500/40 bg-sky-500/5'
                      : 'border-slate-800 bg-slate-900/50'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-1 mb-0.5">
                    <span className="text-[11px] font-semibold text-slate-100">{spec.name}</span>
                  </div>
                  <div className="text-[10px] font-mono text-emerald-300 mb-1">
                    +USD {spec.monthlyUsdInflowM}M/m · +{spec.activityBonusPts.toFixed(2)} Act.
                  </div>
                  <p className="text-[10px] text-slate-400 leading-snug">{spec.description}</p>
                </div>
                <button
                  type="button"
                  data-testid={`btn-rigi-${spec.id}`}
                  disabled={disabled || status !== 'available' || !onApproveRigiProject}
                  onClick={() => onApproveRigiProject?.(spec.id)}
                  className="w-full py-1.5 px-2 rounded text-[11px] font-semibold bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-200 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
                >
                  {status === 'active'
                    ? 'Operativo'
                    : status === 'maturing'
                      ? `En obra (${st?.turnsRemaining ?? 0}m)`
                      : 'Aprobar Proyecto RIGI'}
                </button>
              </div>
            );
          })}
        </div>

        {/* Deregulation packages */}
        <div className="pt-2.5 border-t border-slate-800/80">
          <div className="flex items-center gap-1.5 mb-2">
            <Wrench className="w-3.5 h-3.5 text-sky-400" />
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-200">
              Paquetes de Desregulación Microeconómica
              {isExecutive ? ' (Disponibles también en Modo Ejecutivo)' : ''}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
            {DEREGULATION_LIST.map((spec) => {
              const st = adv.deregulationPackages.find((d) => d.id === spec.id);
              const status = st?.status ?? 'inactive';
              return (
                <div
                  key={spec.id}
                  className={`rounded-md border p-2.5 flex flex-col justify-between gap-2 ${
                    status === 'active'
                      ? 'border-emerald-500/40 bg-emerald-500/5'
                      : status === 'transition'
                        ? 'border-amber-500/40 bg-amber-500/5'
                        : 'border-slate-800 bg-slate-900/50'
                  }`}
                >
                  <div>
                    <div className="text-[11px] font-semibold text-slate-100">
                      {spec.shortLabel}
                    </div>
                    <div className="text-[10px] font-mono text-sky-300 mt-0.5">
                      {spec.structuralCpiCutPp.toFixed(2)} pp IPC · +{spec.structuralActivityPts.toFixed(2)} Act.
                    </div>
                    <p className="text-[10px] text-slate-400 mt-1 leading-snug">
                      {spec.description}
                    </p>
                  </div>
                  <button
                    type="button"
                    data-testid={`btn-dereg-${spec.id}`}
                    disabled={disabled || status !== 'inactive' || !onEnactDeregulation}
                    onClick={() => onEnactDeregulation?.(spec.id)}
                    className="w-full py-1 px-2 rounded text-[11px] font-semibold bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/40 text-sky-200 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
                  >
                    {status === 'active'
                      ? 'Consolidada'
                      : status === 'transition'
                        ? `Transición (${st?.turnsUntilMature ?? 0}m)`
                        : 'Desregular Sector'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. Secretaría de Energía y Producción (Plan Gas / Gasoductos + Homologación de Paritarias) */}
      <section
        className="rounded-lg border border-slate-800 bg-[#0b101b] p-3.5"
        data-testid="minister-energy-labor-section"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <Flame className="w-4 h-4 text-orange-400" />
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-100">
              Secretaría de Energía y Producción · Plan Gas y Paritarias
            </h3>
          </div>
          <span className="text-[11px] font-mono text-slate-400">
            Salario Real: {(mState?.realWageIndex ?? 96).toFixed(1)} · Conflictividad:{' '}
            {mState?.socialUnrestPct ?? 30}%
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          {/* Plan Gas / Gasoductos */}
          <div
            className={`rounded-md border p-3 flex flex-col justify-between gap-2.5 ${
              energy.status === 'active'
                ? 'border-emerald-500/50 bg-emerald-500/10'
                : energy.status === 'maturing'
                  ? 'border-orange-500/40 bg-orange-500/5'
                  : 'border-slate-800 bg-slate-900/50'
            }`}
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="text-xs font-semibold text-slate-100 flex items-center gap-1.5">
                  <Landmark className="w-3.5 h-3.5 text-orange-400" />
                  Plan Gas / Ampliación de Gasoductos
                </span>
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-slate-200">
                  {energy.status === 'active'
                    ? 'OPERATIVO'
                    : energy.status === 'maturing'
                      ? `EN OBRA · ${energy.turnsRemaining}m`
                      : 'DISPONIBLE'}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Obra energética estratégica (4 turnos de maduración, $0,35 B/m). Al inaugurarse reduce estructuralmente subsidios (-$0,32 B/m) y genera +USD 260M/mes de exportación energética.
              </p>
            </div>
            <button
              type="button"
              data-testid="btn-launch-plan-gas"
              disabled={disabled || energy.status !== 'inactive' || !onLaunchEnergyPlan}
              onClick={() => onLaunchEnergyPlan?.()}
              className="w-full py-1.5 px-3 rounded text-[11px] font-semibold bg-orange-500/15 hover:bg-orange-500/25 border border-orange-500/40 text-orange-200 disabled:opacity-45 disabled:cursor-not-allowed flex items-center justify-center gap-1.5 cursor-pointer"
            >
              {energy.status === 'active' ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Plan Gas en Operación (+USD 260M/m)
                </>
              ) : energy.status === 'maturing' ? (
                <>
                  <Clock className="w-3.5 h-3.5" />
                  Obra en Curso ({energy.turnsRemaining} turnos restantes)
                </>
              ) : (
                'Lanzar Plan Gas / Gasoductos (-25 pb RP)'
              )}
            </button>
          </div>

          {/* Homologación de Paritarias Sectoriales */}
          <div className="rounded-md border border-slate-800 bg-slate-900/50 p-3 flex flex-col justify-between gap-2">
            <div>
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="text-xs font-semibold text-slate-100 flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-sky-400" />
                  Homologación de Paritarias Sectoriales
                </span>
                <Scale className="w-3.5 h-3.5 text-slate-400" />
              </div>
              <p className="text-[11px] text-slate-400 mb-2">
                Define la pauta de homologación salarial de la Secretaría de Trabajo ante sindicatos y cámaras empresarias.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
              {WAGE_BARGAINING_OPTIONS.map((opt) => {
                const selected = wageMode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    data-testid={`btn-wage-mode-${opt.id}`}
                    disabled={disabled}
                    onClick={() => onUpdateMinisterPolicy({ wageBargainingMode: opt.id })}
                    className={`p-2 rounded border text-left transition-colors cursor-pointer ${
                      selected
                        ? opt.tone
                        : 'border-slate-800 bg-slate-950/60 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <div className="text-[11px] font-semibold">{opt.label}</div>
                    <div className="text-[9.5px] opacity-85 mt-0.5 leading-tight">{opt.effect}</div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
