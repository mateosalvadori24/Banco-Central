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
import {
  normalizeStructuralWave2State,
  TRUST_FUND_LIST,
} from '../engine/structuralWave2Engine';
import { normalizeStructuralWave3State } from '../engine/structuralWave3Engine';
import { normalizeStructuralWave4State } from '../engine/structuralWave4Engine';
import type {
  BoardComplexityMode,
  EconomyMinisterPolicy,
  LegislativeTrackMode,
  MacroSnapshot,
  MinisterLegislativeProposalId,
  PrepagaPricingMode,
  ProvincialBailoutChoice,
  RegionalBlocId,
  StateEnterpriseId,
  TrustFundId,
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
  onDissolveTrustFund?: (fundId: TrustFundId) => void;
  onSanitizeEnterprise?: (enterpriseId: StateEnterpriseId) => void;
  onPrivatizeEnterprise?: (enterpriseId: StateEnterpriseId) => void;
  onResolveProvincialBailout?: (choice: ProvincialBailoutChoice) => void;
  onEnactObrasSocialesDeregulation?: () => void;
}

export function MinisterLegislacionTab({
  current,
  ministerPolicy,
  boardMode,
  disabled = false,
  onUpdateMinisterPolicy,
  onSubmitLawWithTrack,
  onToggleBudgetReconduction,
  onSignRegionalPact,
  onDissolveTrustFund,
  onSanitizeEnterprise,
  onPrivatizeEnterprise,
  onResolveProvincialBailout,
  onEnactObrasSocialesDeregulation,
}: MinisterLegislacionTabProps) {
  const mp = normalizeEconomyMinisterPolicy(ministerPolicy);
  const mState = current.ministerModeState;
  const adv = normalizeMinisterAdvancedState(mState?.advanced);
  const w2 = normalizeStructuralWave2State(current.structuralWave2, current);
  const w3 = normalizeStructuralWave3State(current.structuralWave3, current);
  const w4 = normalizeStructuralWave4State(current.structuralWave4, current);
  const isExecutive = boardMode === 'executive';
  const regionalBoard = computeRegionalFiscalBoard(current, mp);
  const congressSupportPct = current.congress?.governingSupportPct ?? 45;
  const passedLaws = mState?.passedLaws ?? [];
  const latestNotice =
    w4.lastHealthUnionNotice ??
    w3.lastProvincialDebtNotice ??
    w3.lastEnterpriseNotice ??
    w2.lastTrustFundNotice ??
    mState?.lastLegislativeNotice ??
    adv.lastAdvancedNotice;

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

      {/* 3. Auditoría de Fondos Fiduciarios y Cajas Previsionales Provinciales (13 Provincias) */}
      <section
        data-testid="minister-federal-fiduciary-section"
        className="rounded-lg border border-slate-800 bg-[#0b101b] p-3.5 space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-amber-400" />
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-100">
              Auditoría de Fondos Fiduciarios y Cajas Previsionales Provinciales (13 Prov.)
            </h3>
          </div>
          <span className="text-[11px] font-mono text-emerald-300">
            Ahorro Fid.: +{w2.trustFundsFiscalSavingGdpPct.toFixed(2)}% PBI
          </span>
        </div>

        {/* 3 Discretionary Trust Funds */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
          {TRUST_FUND_LIST.map((fund) => {
            const isDissolved = w2.dissolvedTrustFunds.includes(fund.id);
            return (
              <div
                key={fund.id}
                className={`rounded-md border p-2.5 flex flex-col justify-between gap-2 ${
                  isDissolved
                    ? 'border-emerald-500/40 bg-emerald-500/10'
                    : 'border-slate-800 bg-slate-900/50'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-1 text-xs font-semibold text-slate-100">
                    <span>{fund.shortLabel}</span>
                    <span className="font-mono text-[10px] text-emerald-300">
                      +{fund.savingGdpPct.toFixed(2)}% PBI
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-400 mt-1 leading-snug">{fund.description}</p>
                </div>
                <button
                  type="button"
                  data-testid={`btn-dissolve-trust-${fund.id}`}
                  disabled={disabled || isDissolved || !onDissolveTrustFund}
                  onClick={() => onDissolveTrustFund?.(fund.id)}
                  className={`w-full py-1.5 px-2 rounded text-[11px] font-semibold border transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                    isDissolved
                      ? 'border-emerald-500/40 bg-emerald-950/40 text-emerald-300'
                      : 'border-amber-500/50 bg-amber-500/15 hover:bg-amber-500/25 text-amber-200'
                  }`}
                >
                  {isDissolved
                    ? 'Disuelto y Auditado'
                    : `Disolver (-${fund.countryRiskImprovementBps}pb RP · -${fund.governorFrictionPct}% Cong.)`}
                </button>
              </div>
            );
          })}
        </div>

        {/* Giros Compensatorios ANSES a 13 Cajas No Transferidas */}
        <div className="pt-2.5 border-t border-slate-800/80 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-xs font-semibold text-slate-100">
                Giros Compensatorios ANSES a Cajas No Transferidas (13 Provincias)
              </div>
              <div className="text-[10px] text-slate-400">
                Elegí entre paz federal en el Senado o pisar giros para reforzar la caja nacional asumiendo litigiosidad en Corte Suprema.
              </div>
            </div>
            <span
              data-testid="val-corte-suprema-reclamos"
              className={`text-[11px] font-mono font-semibold ${
                w2.senateFederalBlockadeActive
                  ? 'text-red-400'
                  : w2.corteSupremaReclamosCount > 0
                    ? 'text-amber-300'
                    : 'text-emerald-300'
              }`}
            >
              Corte Suprema: {w2.corteSupremaReclamosCount}/13 reclamos
              {w2.senateFederalBlockadeActive ? ' · BLOQUEO SENADO' : ''}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button
              type="button"
              data-testid="btn-pension-transfers-timely"
              disabled={disabled}
              onClick={() => onUpdateMinisterPolicy({ provincialPensionTransfersMode: 'en-tiempo-y-forma' })}
              className={`p-2.5 rounded-md border text-left transition-colors cursor-pointer ${
                mp.provincialPensionTransfersMode !== 'pisar-giros'
                  ? 'border-emerald-400 bg-emerald-500/15 text-emerald-100'
                  : 'border-slate-800 bg-slate-900/50 text-slate-400 hover:text-slate-200'
              }`}
            >
              <div className="text-xs font-semibold">Girar en Tiempo y Forma</div>
              <div className="text-[10px] opacity-80 mt-0.5">
                Mantiene paz federal en el Senado y desactiva reclamos judiciales (presupuestado en caja base).
              </div>
            </button>
            <button
              type="button"
              data-testid="btn-pension-transfers-hold"
              disabled={disabled}
              onClick={() => onUpdateMinisterPolicy({ provincialPensionTransfersMode: 'pisar-giros' })}
              className={`p-2.5 rounded-md border text-left transition-colors cursor-pointer ${
                mp.provincialPensionTransfersMode === 'pisar-giros'
                  ? 'border-red-400 bg-red-500/15 text-red-100'
                  : 'border-slate-800 bg-slate-900/50 text-slate-400 hover:text-slate-200'
              }`}
            >
              <div className="text-xs font-semibold">Pisar Giros Compensatorios</div>
              <div className="text-[10px] opacity-80 mt-0.5">
                Alivia caja nacional (+$0,24B/m), pero suma reclamos en Corte Suprema y dispara bloqueo en el Senado.
              </div>
            </button>
          </div>
        </div>
      </section>

      {/* 6. Empresas Públicas — Saneamiento Operativo y Privatización por Ley */}
      <section
        data-testid="minister-legislacion-soe-section"
        className="rounded-lg border border-slate-800 bg-[#0b101b] p-3.5 space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Gavel className="w-4 h-4 text-sky-400" />
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-100">
              Empresas Públicas — Saneamiento y Privatización por Ley
            </h3>
          </div>
          <div className="flex items-center gap-3 text-[11px] font-mono tabular-nums">
            <span className={w3.deficitEmpresasPublicas > 0 ? 'text-red-400 font-semibold' : 'text-emerald-300 font-semibold'}>
              Déficit SOE: -${w3.deficitEmpresasPublicas.toFixed(2)} B/m
            </span>
            <span className="text-sky-300">
              Ingresos Priv.: +USD {w3.totalPrivatizationProceedsUsdM}M
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {w3.enterprises.map((ent) => {
            const reqCongress = ent.minCongressPct + (w2.senateFederalBlockadeActive ? 10 : 0);
            const canPassLaw = congressSupportPct >= reqCongress;
            return (
              <div
                key={ent.id}
                data-testid={`soe-card-${ent.id}`}
                className={`rounded-md border p-2.5 flex flex-col justify-between gap-2 ${
                  ent.status === 'privatized'
                    ? 'border-emerald-500/45 bg-emerald-950/20'
                    : ent.status === 'balanced'
                      ? 'border-sky-500/40 bg-sky-950/15'
                      : 'border-slate-800 bg-slate-900/50'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-100">{ent.shortLabel}</span>
                    <span
                      className={`text-[10px] font-mono font-semibold tabular-nums ${
                        ent.status === 'privatized' || ent.status === 'balanced'
                          ? 'text-emerald-300'
                          : 'text-red-400'
                      }`}
                    >
                      {ent.status === 'privatized'
                        ? 'Privatizada'
                        : ent.status === 'balanced'
                          ? 'Equilibrada'
                          : `-$${ent.monthlyDeficitTrn.toFixed(2)} B/m`}
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-400 mt-1 leading-snug">
                    Gremio: {ent.unionName} · Concesión: +USD {ent.privatizationProceedsUsdM}M · Ley req. {reqCongress}%
                  </div>
                </div>

                {ent.status === 'privatized' ? (
                  <div className="py-1 text-center rounded border border-emerald-500/40 bg-emerald-500/10 text-[10px] font-mono text-emerald-300">
                    Concesión Privada Activa ($0 déficit)
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={disabled || ent.status !== 'deficit' || !onSanitizeEnterprise}
                      data-testid={`btn-leg-sanitize-${ent.id}`}
                      onClick={() => onSanitizeEnterprise?.(ent.id)}
                      className="min-w-0 py-1.5 px-2 rounded border border-sky-500/45 bg-sky-500/10 hover:bg-sky-500/20 text-sky-200 text-[10px] font-semibold cursor-pointer disabled:opacity-40 whitespace-nowrap"
                    >
                      {ent.status === 'sanitizing'
                        ? `Saneando ${ent.sanitizingTurnsDone}/3`
                        : ent.status === 'balanced'
                          ? 'Saneada'
                          : 'Sanear'}
                    </button>
                    <button
                      type="button"
                      disabled={disabled || !onPrivatizeEnterprise}
                      data-testid={`btn-leg-privatize-${ent.id}`}
                      onClick={() => onPrivatizeEnterprise?.(ent.id)}
                      className={`min-w-0 py-1.5 px-2 rounded border text-[10px] font-semibold cursor-pointer disabled:opacity-40 whitespace-nowrap ${
                        canPassLaw
                          ? 'border-amber-500/55 bg-amber-500/15 hover:bg-amber-500/25 text-amber-200'
                          : 'border-slate-700 bg-slate-800/70 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      Privatizar (+${ent.privatizationProceedsUsdM}M)
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* 7. Deuda Provincial Bajo Ley NY y Efecto Contagio Soberano */}
      <section
        data-testid="minister-provincial-debt-section"
        className={`rounded-lg border p-3.5 space-y-3 ${
          w3.pendingProvincialBailout
            ? 'border-red-500/55 bg-red-950/20'
            : 'border-slate-800 bg-[#0b101b]'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-amber-400" />
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-100">
              Deuda Provincial Bajo Ley NY y Efecto Contagio Soberano
            </h3>
          </div>
          <div className="flex items-center gap-3 text-[11px] font-mono tabular-nums">
            <span
              data-testid="val-provincial-solvency"
              className={
                w3.provincialSolvencyIndex <= 45
                  ? 'text-red-400 font-semibold'
                  : w3.provincialSolvencyIndex <= 60
                    ? 'text-amber-300 font-semibold'
                    : 'text-emerald-300 font-semibold'
              }
            >
              Solvencia Provincial: {w3.provincialSolvencyIndex}/100
            </span>
            <span className="text-slate-400">
              Defaults: {w3.provincialDefaultsCount} · Rescates: {w3.provincialBailoutsCount}
            </span>
          </div>
        </div>

        {w3.pendingProvincialBailout ? (
          <div
            data-testid="provincial-bailout-dilemma-card"
            className="rounded-md border border-red-500/50 bg-[#140C10] p-3 space-y-2.5"
          >
            <div className="text-xs font-semibold text-red-200">
              Riesgo de Default Ley NY: {w3.pendingProvincialBailout.provinceName} (vencimiento USD {w3.pendingProvincialBailout.debtDueUsdM}M)
            </div>
            <p className="text-[11px] text-slate-300 leading-relaxed">
              {w3.pendingProvincialBailout.reason} Si no se rescata, el default provincial genera un contagio soberano estimado de{' '}
              <strong className="text-red-300 font-mono">+{w3.pendingProvincialBailout.contagionRiskBps} pb</strong> en el Riesgo País Nacional.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                disabled={disabled || !onResolveProvincialBailout}
                data-testid="btn-provincial-bailout"
                onClick={() => onResolveProvincialBailout?.('bailout-advance')}
                className="p-2.5 rounded-md border border-amber-400/60 bg-amber-500/15 hover:bg-amber-500/25 text-left cursor-pointer disabled:opacity-45"
              >
                <div className="text-xs font-semibold text-amber-100">
                  Autorizar Endeudamiento / Adelanto Coparticipación
                </div>
                <div className="text-[10px] text-amber-200/85 mt-0.5 font-mono">
                  +$0,35 B déficit fiscal · Evita contagio soberano (0 pb RP) · +3% Congreso
                </div>
              </button>
              <button
                type="button"
                disabled={disabled || !onResolveProvincialBailout}
                data-testid="btn-provincial-no-bailout"
                onClick={() => onResolveProvincialBailout?.('no-bailout')}
                className="p-2.5 rounded-md border border-red-400/60 bg-red-500/15 hover:bg-red-500/25 text-left cursor-pointer disabled:opacity-45"
              >
                <div className="text-xs font-semibold text-red-100">
                  No Rescatar (Sostener Disciplina Fiscal)
                </div>
                <div className="text-[10px] text-red-200/85 mt-0.5 font-mono">
                  $0 costo fiscal · Default Ley NY · Contagio +{w3.pendingProvincialBailout.contagionRiskBps} pb Riesgo País
                </div>
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-slate-800 bg-slate-900/45 px-3 py-2 text-[11px] text-slate-300">
            <span>
              Jurisdicción monitoreada: <strong className="text-slate-100">{w3.atRiskProvinceName}</strong>.
              Solvencia provincial sostenida por recaudación coparticipable y transferencias vigentes.
            </span>
            <span className="font-mono text-[10px] text-slate-400">
              Umbral de alerta default Ley NY: &le; 42/100
            </span>
          </div>
        )}
      </section>

      {/* 8. Obras Sociales Sindicales, Medicina Prepaga y Poder Gremial */}
      <section
        data-testid="minister-obras-sociales-section"
        className="rounded-lg border border-slate-800 bg-[#0b101b] p-3.5 space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Gavel className="w-4 h-4 text-rose-400" />
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-100">
              Obras Sociales Sindicales, Medicina Prepaga y Poder Gremial
            </h3>
          </div>
          <div className="flex items-center gap-3 text-[11px] font-mono tabular-nums">
            <span
              data-testid="val-union-war-chest"
              className={w4.unionWarChestPct <= 70 ? 'text-emerald-300 font-semibold' : 'text-amber-300'}
            >
              Caja Gremial: {w4.unionWarChestPct}%
            </span>
            <span
              data-testid="val-health-solvency"
              className={
                w4.privateHealthSystemSolvencyPct <= 48
                  ? 'text-red-400 font-semibold'
                  : w4.privateHealthSystemSolvencyPct >= 75
                    ? 'text-emerald-300 font-semibold'
                    : 'text-sky-300'
              }
            >
              Salud Privada: {w4.privateHealthSystemSolvencyPct}%
            </span>
          </div>
        </div>

        {/* Superintendencia de Servicios de Salud — Desregulación de Obras Sociales */}
        <div className="rounded-md border border-slate-800 bg-slate-900/50 p-3 flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5 max-w-2xl">
            <div className="text-xs font-semibold text-slate-100">
              Desregulación de Obras Sociales (Superintendencia de Servicios de Salud)
            </div>
            <p className="text-[11px] text-slate-400 leading-snug">
              Habilita libre elección directa hacia prepagas sin intermediación ni peaje sindical. Debilita estructuralmente la caja financiera opositora, pero dispara conflictividad inmediata con la CGT (+12% conflicto).
            </p>
          </div>
          <button
            type="button"
            data-testid="btn-leg-deregulate-obras-sociales"
            disabled={disabled || w4.obrasSocialesDeregulated || !onEnactObrasSocialesDeregulation}
            onClick={() => onEnactObrasSocialesDeregulation?.()}
            className={`px-3 py-1.5 rounded text-[11px] font-semibold border whitespace-nowrap cursor-pointer disabled:cursor-not-allowed ${
              w4.obrasSocialesDeregulated
                ? 'border-emerald-500/45 bg-emerald-950/40 text-emerald-300 opacity-85'
                : 'border-rose-500/55 bg-rose-500/15 hover:bg-rose-500/25 text-rose-200 disabled:opacity-40'
            }`}
          >
            {w4.obrasSocialesDeregulated ? 'Libre Elección Vigente' : 'Desregular Obras Sociales'}
          </button>
        </div>

        {/* Regulación de Prepagas y Medicamentos */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <span className="font-semibold text-slate-200">
              Regulación de Medicina Prepaga y Medicamentos
            </span>
            {!isExecutive && (
              <span className="font-mono text-[10.5px] text-slate-400">
                Atraso acumulado: <strong className={w4.prepagaPriceLagPct >= 20 ? 'text-amber-300' : 'text-slate-200'}>{w4.prepagaPriceLagPct.toFixed(1)}%</strong>
                {w4.medicalShortageAlert ? ' · ALERTA ESCASEZ INSUMOS' : ''}
              </span>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {(
              [
                {
                  id: 'libre',
                  label: 'Liberar Precios',
                  hint: 'Recompone solvencia privada; salto puntual en IPC núcleo y malestar clase media.',
                },
                {
                  id: 'acuerdo-ipc',
                  label: 'Sendero IPC',
                  hint: 'Actualización alineada a inflación sin shocks abruptos ni escasez.',
                },
                {
                  id: 'pisadas-decreto',
                  label: 'Pisar por Decreto',
                  hint: 'Contiene IPC (-0,32 pp) pero desfinancia clínicas y genera escasez médica.',
                },
              ] as Array<{ id: PrepagaPricingMode; label: string; hint: string }>
            ).map((opt) => {
              const active = (mp.prepagaPricingMode ?? 'acuerdo-ipc') === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={disabled}
                  data-testid={`btn-leg-prepaga-${opt.id}`}
                  onClick={() => onUpdateMinisterPolicy({ prepagaPricingMode: opt.id })}
                  className={`p-2.5 rounded-md border text-left transition-colors cursor-pointer ${
                    active
                      ? opt.id === 'pisadas-decreto'
                        ? 'border-amber-400 bg-amber-500/15 text-amber-100'
                        : opt.id === 'libre'
                          ? 'border-sky-400 bg-sky-500/15 text-sky-100'
                          : 'border-emerald-400 bg-emerald-500/15 text-emerald-100'
                      : 'border-slate-800 bg-slate-900/50 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <div className="text-xs font-semibold">{opt.label}</div>
                  <div className="text-[10px] opacity-80 mt-0.5 leading-snug">{opt.hint}</div>
                </button>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
