import { CheckCircle2, Gavel, Globe2, Landmark, MapPin } from 'lucide-react';
import { MINISTER_LEGISLATIVE_PROPOSAL_LIST } from '../../engine/aiCounterpart';
import { REGIONAL_BLOC_LIST } from '../../engine/etapa10MinisterEngine';
import {
  BILATERAL_TRADE_AGREEMENT_LIST,
  normalizeTradePolicyState,
} from '../../engine/jurisdictionEngine';
import { computeRegionalFiscalStatus } from '../../engine/secretariatsEngine';
import type {
  BilateralTradeAgreementId,
  EconomyMinisterPolicy,
  LegislativeTrackMode,
  MacroSnapshot,
  MinisterAdvancedState,
  MinisterLegislativeProposalId,
  RegionalBlocId,
} from '../../simulation/types';

interface SecretariatFederalWorldSectionProps {
  current: MacroSnapshot;
  mPolicy: EconomyMinisterPolicy;
  adv: MinisterAdvancedState;
  isExecutive: boolean;
  disabled: boolean;
  onMinisterPolicyChange: (patch: Partial<EconomyMinisterPolicy>) => void;
  onSignRegionalPact?: (blocId: RegionalBlocId) => void;
  onMinisterLegislativeVote: (
    proposalId: MinisterLegislativeProposalId,
    track?: LegislativeTrackMode
  ) => void;
  onToggleBudgetReconduction?: () => void;
  onSignTradeAgreement?: (agreementId: BilateralTradeAgreementId) => void;
}

export function SecretariatFederalWorldSection({
  current,
  mPolicy,
  adv,
  isExecutive,
  disabled,
  onMinisterPolicyChange,
  onSignRegionalPact,
  onMinisterLegislativeVote,
  onToggleBudgetReconduction,
  onSignTradeAgreement,
}: SecretariatFederalWorldSectionProps) {
  const mState = current.ministerModeState;
  const passedLaws = mState?.passedLaws ?? [];
  const congressSupport = current.congress?.governingSupportPct ?? 45;
  const legTrack: LegislativeTrackMode = mPolicy.legislativeTrack ?? 'ley';
  const trade = normalizeTradePolicyState(adv.tradePolicy);
  const activeRegionalCount = adv.regionalPacts.filter((p) => p.active).length;

  return (
    <section data-testid="minister-federal-panel" className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <MapPin className="w-3.5 h-3.5 text-emerald-400 shrink-0" aria-hidden="true" />
          <h3 className="text-xs font-semibold text-slate-100 truncate">
            Provincias y Negociaciones Externas
          </h3>
        </div>
        <span className="font-mono text-[10px] text-sky-300 shrink-0">
          Congreso {congressSupport}%
        </span>
      </div>

      {/* 1. Tablero Fiscal por 5 Regiones (Norte Grande, Centro, Patagonia, Cuyo, AMBA) */}
      <div
        data-testid="regional-fiscal-board"
        className="p-2.5 rounded bg-[#0A0E16] border border-[#1B2333] space-y-2"
      >
        <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider">
          <span className="text-slate-400">Tablero Fiscal Federal (5 Regiones)</span>
          <span className="text-emerald-300">{activeRegionalCount}/5 Pactos</span>
        </div>

        <div className="space-y-1.5">
          {REGIONAL_BLOC_LIST.map((bloc) => {
            const pact = adv.regionalPacts.find((p) => p.id === bloc.id);
            const active = Boolean(pact?.active);
            const regStatus = computeRegionalFiscalStatus(
              bloc.id,
              active,
              mPolicy,
              current.activityIndex
            );
            return (
              <div
                key={bloc.id}
                data-testid={`region-row-${bloc.id}`}
                className={`p-2 rounded border space-y-1 ${
                  active
                    ? 'bg-emerald-950/30 border-emerald-500/45'
                    : 'bg-[#101622] border-[#1E2738]'
                }`}
              >
                <div className="flex items-center justify-between gap-1 text-[10px]">
                  <span className="font-semibold text-slate-100 truncate">
                    {bloc.name.replace('Pacto ', '')}{' '}
                    <span className="text-slate-500 font-normal">({bloc.provincesLabel})</span>
                  </span>
                  <span
                    className={`font-mono font-semibold shrink-0 ${
                      regStatus.fiscalBalancePctGdp >= 0 ? 'text-emerald-400' : 'text-amber-300'
                    }`}
                  >
                    {regStatus.fiscalBalancePctGdp >= 0 ? '+' : ''}
                    {regStatus.fiscalBalancePctGdp.toFixed(2)}% PBI
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 text-[9.5px]">
                  <span className="font-mono text-slate-400">
                    Cuasi-moneda:{' '}
                    <strong
                      className={
                        regStatus.scripRiskLabel === 'Alto'
                          ? 'text-red-400'
                          : regStatus.scripRiskLabel === 'Bajo'
                            ? 'text-amber-300'
                            : 'text-emerald-400'
                      }
                    >
                      {regStatus.scripRiskLabel}
                    </strong>
                  </span>
                  <button
                    type="button"
                    disabled={disabled || active || !onSignRegionalPact}
                    data-testid={`btn-sidebar-region-${bloc.id}`}
                    onClick={() => onSignRegionalPact?.(bloc.id)}
                    className={`px-2 py-0.5 rounded text-[9.5px] font-semibold border cursor-pointer ${
                      active
                        ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-200 cursor-default'
                        : 'bg-[#142034] hover:bg-[#1C2C46] border-sky-500/40 text-sky-200'
                    }`}
                  >
                    {active ? 'Vigente' : `Pacto +${bloc.congressVotesBonusPct}%`}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* ATN + Transferencias + Convenio de Desendeudamiento */}
        <div className="space-y-1.5 pt-1.5 border-t border-[#182030]">
          <label className="block space-y-0.5">
            <div className="flex justify-between text-[10px]">
              <span className="text-slate-300">ATN a Gobernadores</span>
              <span className="font-mono text-sky-300">${mPolicy.atnAllocationBnArs} mil M</span>
            </div>
            <input
              type="range"
              min={0}
              max={600}
              step={20}
              disabled={disabled}
              data-testid="slider-atn-allocation"
              value={mPolicy.atnAllocationBnArs}
              onChange={(e) =>
                onMinisterPolicyChange({ atnAllocationBnArs: Number(e.target.value) })
              }
              className="w-full accent-sky-500 h-1 bg-[#1B2435] rounded cursor-pointer"
            />
          </label>

          {!isExecutive && (
            <label className="block space-y-0.5">
              <div className="flex justify-between text-[10px]">
                <span className="text-slate-300">Transferencias Discrecionales</span>
                <span className="font-mono text-sky-300">{mPolicy.provincialTransfersPct}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={150}
                step={5}
                disabled={disabled}
                data-testid="slider-provincial-transfers"
                value={mPolicy.provincialTransfersPct}
                onChange={(e) =>
                  onMinisterPolicyChange({ provincialTransfersPct: Number(e.target.value) })
                }
                className="w-full accent-sky-500 h-1 bg-[#1B2435] rounded cursor-pointer"
              />
            </label>
          )}

          <button
            type="button"
            disabled={disabled}
            data-testid="btn-sidebar-governor-works"
            onClick={() =>
              onMinisterPolicyChange({ governorWorksCompact: !mPolicy.governorWorksCompact })
            }
            className={`w-full px-2 py-1.5 rounded border text-[10px] font-semibold transition-colors cursor-pointer ${
              mPolicy.governorWorksCompact
                ? 'bg-emerald-950/55 border-emerald-400 text-emerald-200'
                : 'bg-[#121824] border-[#253045] text-slate-300 hover:text-slate-100'
            }`}
          >
            {mPolicy.governorWorksCompact
              ? 'Convenio Obras y Desendeudamiento ACTIVO (+4% votos)'
              : 'Activar Convenio Obras y Desendeudamiento (-$0,25B/m)'}
          </button>
        </div>
      </div>

      {/* 2. Vía Legislativa (DNU vs Proyecto de Ley) */}
      <div className="p-2.5 rounded bg-[#0A0E16] border border-[#1B2333] space-y-2">
        <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-slate-400">
          <span className="inline-flex items-center gap-1">
            <Gavel className="w-3 h-3 text-sky-400" />
            <span>Vía Legislativa (DNU vs Ley)</span>
          </span>
        </div>

        <div className="grid grid-cols-2 gap-1">
          <button
            type="button"
            disabled={disabled}
            data-testid="btn-sidebar-track-ley"
            onClick={() => onMinisterPolicyChange({ legislativeTrack: 'ley' })}
            className={`py-1 rounded text-[10px] font-semibold border cursor-pointer ${
              legTrack === 'ley'
                ? 'bg-sky-950/60 border-sky-400 text-sky-200'
                : 'bg-[#121824] border-[#253045] text-slate-400'
            }`}
          >
            Proyecto de Ley
          </button>
          <button
            type="button"
            disabled={disabled}
            data-testid="btn-sidebar-track-dnu"
            onClick={() => onMinisterPolicyChange({ legislativeTrack: 'dnu' })}
            className={`py-1 rounded text-[10px] font-semibold border cursor-pointer ${
              legTrack === 'dnu'
                ? 'bg-amber-950/60 border-amber-400 text-amber-200'
                : 'bg-[#121824] border-[#253045] text-slate-400'
            }`}
          >
            DNU (Inmediato)
          </button>
        </div>

        <div className="space-y-1">
          {MINISTER_LEGISLATIVE_PROPOSAL_LIST.map((law) => {
            const passed = passedLaws.includes(law.id);
            const pending = adv.pendingBills.find((b) => b.proposalId === law.id);
            return (
              <button
                key={law.id}
                type="button"
                disabled={disabled || passed || Boolean(pending)}
                data-testid={`btn-sidebar-law-${law.id}`}
                onClick={() => onMinisterLegislativeVote(law.id, legTrack)}
                className={`w-full px-2 py-1.5 rounded border flex items-center justify-between text-[10px] ${
                  passed
                    ? 'bg-emerald-950/35 border-emerald-500/45 text-emerald-200'
                    : pending
                      ? 'bg-sky-950/35 border-sky-500/45 text-sky-200'
                      : 'bg-[#111723] hover:bg-[#192338] border-[#243044] text-slate-200 cursor-pointer'
                }`}
              >
                <span className="font-semibold">{law.shortLabel}</span>
                <span className="font-mono text-[9.5px]">
                  {passed
                    ? 'Vigente'
                    : pending
                      ? `Trámite ${pending.turnsRemaining}m`
                      : legTrack === 'dnu'
                        ? 'Dictar DNU'
                        : `Enviar (${law.minCongressSupportPct}%)`}
                </span>
              </button>
            );
          })}
        </div>

        {(adv.budgetRejectedByCongress || adv.budgetReconductionActive) && onToggleBudgetReconduction && (
          <button
            type="button"
            disabled={disabled}
            onClick={onToggleBudgetReconduction}
            className="w-full py-1 rounded text-[10px] font-semibold bg-amber-500/15 border border-amber-500/40 text-amber-200 cursor-pointer"
          >
            {adv.budgetReconductionActive
              ? 'Desactivar Reconducción Presupuestaria'
              : 'Activar Reconducción Presupuestaria'}
          </button>
        )}
      </div>

      {/* 3. Acuerdos Comerciales (Mercosur-UE, EE.UU., Asia) y Organismos */}
      <div className="p-2.5 rounded bg-[#0A0E16] border border-[#1B2333] space-y-2">
        <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-slate-400">
          <span className="inline-flex items-center gap-1">
            <Globe2 className="w-3 h-3 text-emerald-400" />
            <span>Acuerdos Comerciales & Organismos</span>
          </span>
          <span>{trade.signedAgreements.length}/4</span>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          {BILATERAL_TRADE_AGREEMENT_LIST.map((ag) => {
            const signed = trade.signedAgreements.includes(ag.id);
            return (
              <button
                key={ag.id}
                type="button"
                disabled={disabled || signed || !onSignTradeAgreement}
                data-testid={`btn-sidebar-trade-${ag.id}`}
                onClick={() => onSignTradeAgreement?.(ag.id)}
                className={`px-2 py-1.5 rounded border text-left text-[9.5px] ${
                  signed
                    ? 'bg-emerald-950/35 border-emerald-500/50 text-emerald-200'
                    : 'bg-[#121824] hover:bg-[#19263D] border-[#253045] text-slate-300 cursor-pointer'
                }`}
              >
                <div className="font-semibold flex items-center justify-between gap-1">
                  <span className="truncate">{ag.partnerLabel}</span>
                  {signed && <CheckCircle2 className="w-3 h-3 text-emerald-400 shrink-0" />}
                </div>
                <div className="font-mono text-[8.5px] opacity-80">
                  +USD {ag.monthlyReservesUsdM}M · {ag.countryRiskCutBps}pb
                </div>
              </button>
            );
          })}
        </div>

        <div className="px-2 py-1.5 rounded bg-[#101622] border border-[#1E2738] text-[9.5px] text-slate-400 flex items-center gap-1.5">
          <Landmark className="w-3.5 h-3.5 text-sky-400 shrink-0" />
          <span>
            Desembolsos <strong className="text-slate-200">BID / BM / CAF</strong> y revisión fiscal{' '}
            <strong className="text-slate-200">FMI</strong> disponibles en la pestaña central{' '}
            <em className="text-emerald-300 not-italic">Externas (Diplomacia y Comercio)</em>.
          </span>
        </div>
      </div>
    </section>
  );
}
