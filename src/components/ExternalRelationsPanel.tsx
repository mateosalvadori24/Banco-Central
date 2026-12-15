import {
  ArrowRightLeft,
  Building2,
  Globe2,
  Landmark,
  Plane,
  RefreshCw,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import {
  evaluateMultilateralEligibility,
  MULTILATERAL_CREDIT_CATALOG,
  normalizeChinaSwapFreeUseState,
  normalizeInvestorRoadshowState,
  normalizeMultilateralCreditsState,
  normalizeSmlBrazilState,
} from '../engine/macroEngine';
import type {
  CepoLayers,
  LiquidityAgreement,
  MacroSnapshot,
  MultilateralInstitutionId,
} from '../simulation/types';
import { formatNumber, formatUsdM } from '../utils/formatters';
import { MacroTooltip } from './MacroTooltip';

interface ExternalRelationsPanelProps {
  current: MacroSnapshot;
  cepoLayers: CepoLayers;
  activeAgreement: LiquidityAgreement | null;
  lastDiplomacyNotice: string | null;
  onToggleChinaSwapFreeUse: (action: 'activate' | 'renew' | 'repay') => void;
  onToggleSmlBrazil: () => void;
  onExecuteInvestorRoadshow: () => void;
  onDisburseMultilateral: (institutionId: MultilateralInstitutionId) => void;
  onRequestProactiveImfAdvance: () => void;
  onOpenSwapModal?: () => void;
  disabled?: boolean;
}

const MULTILATERAL_ORDER: MultilateralInstitutionId[] = ['bid', 'world-bank', 'caf'];

export function ExternalRelationsPanel({
  current,
  cepoLayers,
  activeAgreement,
  lastDiplomacyNotice,
  onToggleChinaSwapFreeUse,
  onToggleSmlBrazil,
  onExecuteInvestorRoadshow,
  onDisburseMultilateral,
  onRequestProactiveImfAdvance,
  onOpenSwapModal,
  disabled = false,
}: ExternalRelationsPanelProps) {
  const chinaSwap = normalizeChinaSwapFreeUseState(current.chinaSwapFreeUse);
  const smlBrazil = normalizeSmlBrazilState(current.smlBrazil);
  const roadshow = normalizeInvestorRoadshowState(current.investorRoadshow);
  const multilateral = normalizeMultilateralCreditsState(current.multilateralCredits);

  const displayNotice =
    lastDiplomacyNotice ??
    chinaSwap.lastNotice ??
    smlBrazil.lastNotice ??
    roadshow.lastNotice ??
    multilateral.lastNotice ??
    null;

  const isImfActive = activeAgreement?.type === 'imf-facility';
  const imfCanAdvance =
    isImfActive &&
    (activeAgreement.advanceDisbursementsUsed ?? 0) < 1 &&
    !activeAgreement.treasuryEmittedThisQuarter &&
    current.credibility >= 45;

  return (
    <div data-testid="external-relations-panel" className="space-y-4">
      {/* Latest Diplomacy Notice */}
      {displayNotice && (
        <div
          data-testid="external-diplomacy-notice"
          className="px-3 py-2 rounded-md bg-[#0E131D] border border-sky-500/40 text-xs text-slate-200 leading-relaxed"
        >
          {displayNotice}
        </div>
      )}

      {/* Section 1: Bilateral Relations & Investor Roadshow */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {/* China PBOC Swap (Free-Use Tranche) */}
        <div
          data-testid="diplomacy-china-swap-card"
          className={`p-3.5 rounded-md bg-[#0E131D] border flex flex-col justify-between gap-3 ${
            chinaSwap.active ? 'border-emerald-500/50' : 'border-[#253045]'
          }`}
        >
          <div className="space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-100">
                <Globe2 className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
                <span>Swap China (PBOC)</span>
                <MacroTooltip tooltipKey="chinaSwapFreeUse" preferredPlacement="bottom" showIcon>
                  <span className="sr-only">Información sobre Swap con China PBOC</span>
                </MacroTooltip>
              </div>
              <span
                className={`font-mono text-[10px] font-semibold whitespace-nowrap ${
                  chinaSwap.active ? 'text-emerald-400' : 'text-slate-400'
                }`}
              >
                {chinaSwap.active ? `Hasta Mes ${chinaSwap.expiresMonth}` : 'Inactivo'}
              </span>
            </div>

            <p className="text-[11px] text-slate-300 leading-relaxed">
              Tramo RMB de libre disponibilidad (+{formatUsdM(chinaSwap.notionalUsdM)} Brutas). Paga
              importaciones (+USD {chinaSwap.monthlyImportShieldUsdM}M/mes neto) con USD 55M/mes de
              interés.
            </p>

            {isImfActive && (
              <div className="text-[10px] font-mono text-amber-300">
                Sensibilidad FMI: activar eleva +USD 250M la meta de reservas.
              </div>
            )}
          </div>

          <div className="pt-2 border-t border-[#1A2230] flex flex-wrap gap-2">
            {!chinaSwap.active ? (
              <button
                type="button"
                disabled={disabled || current.credibility < 25}
                data-testid="btn-china-swap-activate"
                onClick={() => onToggleChinaSwapFreeUse('activate')}
                className="w-full px-3 py-1.5 rounded bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed text-slate-950 font-semibold text-xs transition-colors cursor-pointer"
              >
                {current.credibility < 25
                  ? 'Requiere Credibilidad ≥ 25%'
                  : 'Activar Tramo RMB'}
              </button>
            ) : (
              <>
                <button
                  type="button"
                  disabled={disabled}
                  data-testid="btn-china-swap-renew"
                  onClick={() => onToggleChinaSwapFreeUse('renew')}
                  className="flex-1 px-2.5 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-slate-950 font-semibold text-xs transition-colors cursor-pointer inline-flex items-center justify-center gap-1 whitespace-nowrap"
                >
                  <RefreshCw className="w-3 h-3" aria-hidden="true" />
                  <span>Renovar (+6m)</span>
                </button>
                <button
                  type="button"
                  disabled={disabled}
                  data-testid="btn-china-swap-repay"
                  onClick={() => onToggleChinaSwapFreeUse('repay')}
                  className="px-2.5 py-1.5 rounded bg-[#23161B] hover:bg-red-950/60 border border-red-700/50 text-red-200 font-medium text-xs transition-colors cursor-pointer whitespace-nowrap"
                >
                  Cancelar
                </button>
              </>
            )}
          </div>
        </div>

        {/* Brazil BCB SML */}
        <div
          data-testid="diplomacy-sml-brazil-card"
          className={`p-3.5 rounded-md bg-[#0E131D] border flex flex-col justify-between gap-3 ${
            smlBrazil.active ? 'border-emerald-500/50' : 'border-[#253045]'
          }`}
        >
          <div className="space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-100">
                <ArrowRightLeft className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
                <span>SML con Brasil (BCB)</span>
                <MacroTooltip tooltipKey="smlBrazil" preferredPlacement="bottom" showIcon>
                  <span className="sr-only">Información sobre Sistema SML Brasil</span>
                </MacroTooltip>
              </div>
              <span
                className={`font-mono text-[10px] font-semibold whitespace-nowrap ${
                  smlBrazil.active ? 'text-emerald-400' : 'text-slate-400'
                }`}
              >
                {smlBrazil.active ? 'Activo' : 'Inactivo'}
              </span>
            </div>

            <p className="text-[11px] text-slate-300 leading-relaxed">
              Compensación bilateral en monedas locales (ARS/BRL). Ahorra +USD{' '}
              {smlBrazil.monthlyUsdSavingsUsdM}M/mes en reservas y alivia -{smlBrazil.fxGapReliefPp.toFixed(1)}{' '}
              pp la brecha.
            </p>

            <div className="text-[10px] font-mono text-slate-400">
              Requisito: ITCRM ≥ 78 (actual{' '}
              <span className={current.itcrm >= 78 ? 'text-emerald-400' : 'text-red-400'}>
                {formatNumber(current.itcrm, 1)}
              </span>
              )
            </div>
          </div>

          <div className="pt-2 border-t border-[#1A2230]">
            <button
              type="button"
              disabled={disabled || (!smlBrazil.active && current.itcrm < 78)}
              data-testid="btn-sml-brazil-toggle"
              onClick={onToggleSmlBrazil}
              className={`w-full px-3 py-1.5 rounded font-semibold text-xs transition-colors cursor-pointer disabled:bg-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed ${
                smlBrazil.active
                  ? 'bg-[#1D2535] hover:bg-[#273247] text-slate-100 border border-[#32405A]'
                  : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
              }`}
            >
              {smlBrazil.active
                ? 'Desactivar SML'
                : current.itcrm < 78
                  ? 'Bloqueado (ITCRM < 78)'
                  : 'Activar SML Brasil'}
            </button>
          </div>
        </div>

        {/* Wall Street / London Investor Roadshow */}
        <div
          data-testid="diplomacy-roadshow-card"
          className="p-3.5 rounded-md bg-[#0E131D] border border-[#253045] flex flex-col justify-between gap-3"
        >
          <div className="space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-100">
                <Plane className="w-4 h-4 text-sky-400 shrink-0" aria-hidden="true" />
                <span>Roadshow Inversores</span>
                <MacroTooltip tooltipKey="investorRoadshow" preferredPlacement="bottom" showIcon>
                  <span className="sr-only">Información sobre Roadshow con Inversores</span>
                </MacroTooltip>
              </div>
              <span className="font-mono text-[10px] text-slate-400 whitespace-nowrap">
                {roadshow.cooldownMonthsRemaining > 0
                  ? `Espera ${roadshow.cooldownMonthsRemaining}m`
                  : 'Disponible'}
              </span>
            </div>

            <p className="text-[11px] text-slate-300 leading-relaxed">
              Presentación ante fondos en Wall Street y Londres. Comprime Riesgo País (-135/-190 pb) y
              mejora Calificación Semestral si hay fundamentos; dispara efecto Boomerang si emites.
            </p>

            <div className="text-[10px] font-mono tabular-nums text-slate-400">
              Riesgo País actual:{' '}
              <span className="text-amber-300">
                {(current.capitalMarkets?.countryRiskBps ?? 1400).toLocaleString('es-AR')} pb
              </span>
            </div>
          </div>

          <div className="pt-2 border-t border-[#1A2230]">
            <button
              type="button"
              disabled={disabled || roadshow.cooldownMonthsRemaining > 0}
              data-testid="btn-execute-roadshow"
              onClick={onExecuteInvestorRoadshow}
              className="w-full px-3 py-1.5 rounded bg-sky-500 hover:bg-sky-400 disabled:bg-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed text-slate-950 font-semibold text-xs transition-colors cursor-pointer"
            >
              {roadshow.cooldownMonthsRemaining > 0
                ? `Enfriamiento (${roadshow.cooldownMonthsRemaining}m)`
                : 'Ejecutar Roadshow Semestral'}
            </button>
          </div>
        </div>
      </div>

      {/* Section 2: IMF Negotiation Desk */}
      <div
        data-testid="imf-negotiation-desk"
        className="p-3.5 rounded-md bg-[#0E131D] border border-amber-500/35 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
      >
        <div className="space-y-1 min-w-0">
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
            <Landmark className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Mesa de Negociación con el FMI</span>
            <MacroTooltip tooltipKey="imfAuditWaiver" preferredPlacement="top" showIcon>
              <span className="sr-only">Información sobre Mesa del FMI</span>
            </MacroTooltip>
          </div>
          {isImfActive ? (
            <div className="text-[11px] text-slate-300 space-y-0.5">
              <div>
                Programa activo · Próxima revisión:{' '}
                <strong className="font-mono text-slate-100">Mes {activeAgreement.targetMonth}</strong> ·
                Meta reservas:{' '}
                <strong className="font-mono text-amber-300">
                  {formatUsdM(activeAgreement.targetNetReservesUsdM ?? 0)}
                </strong>
              </div>
              {activeAgreement.correctivePlanTurnsRemaining &&
                activeAgreement.correctivePlanTurnsRemaining > 0 && (
                  <div className="font-mono text-[10px] text-amber-300">
                    Plan Correctivo activo ({activeAgreement.correctivePlanTurnsRemaining} turnos
                    restantes): {activeAgreement.correctiveTargetSummary}
                  </div>
                )}
            </div>
          ) : (
            <p className="text-[11px] text-slate-400">
              No hay Programa FMI vigente. Puedes negociar un acuerdo en Swaps y Líneas Externas.
            </p>
          )}
        </div>

        <div className="shrink-0">
          {isImfActive ? (
            <button
              type="button"
              disabled={disabled || !imfCanAdvance}
              data-testid="btn-imf-proactive-advance"
              onClick={onRequestProactiveImfAdvance}
              className="px-3 py-2 rounded bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed text-slate-950 font-semibold text-xs transition-colors cursor-pointer whitespace-nowrap"
            >
              {(activeAgreement.advanceDisbursementsUsed ?? 0) >= 1
                ? 'Adelanto ya utilizado'
                : !imfCanAdvance
                  ? 'Requiere Cred. ≥ 45% y 0 Emisión'
                  : 'Negociar Adelanto (+USD 1.100M)'}
            </button>
          ) : (
            onOpenSwapModal && (
              <button
                type="button"
                disabled={disabled}
                onClick={onOpenSwapModal}
                className="px-3 py-2 rounded bg-[#1B2333] hover:bg-[#253046] border border-[#32405B] text-slate-100 font-semibold text-xs transition-colors cursor-pointer whitespace-nowrap"
              >
                Abrir Líneas y Acuerdos FMI
              </button>
            )
          )}
        </div>
      </div>

      {/* Section 3: Multilateral Development Banks (BID / World Bank / CAF) */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-200">
            <Building2 className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
            <span>Organismos Multilaterales (BID · Banco Mundial · CAF)</span>
            <MacroTooltip tooltipKey="multilateralCredits" preferredPlacement="top" showIcon>
              <span className="sr-only">Información sobre Créditos Multilaterales</span>
            </MacroTooltip>
          </div>
          <span className="font-mono tabular-nums text-[11px] text-slate-400">
            Desembolsado: {formatUsdM(multilateral.totalDisbursedUsdM)} · Servicio: USD{' '}
            {multilateral.monthlyDebtServiceUsdM}M/mes
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {MULTILATERAL_ORDER.map((instId) => {
            const spec = MULTILATERAL_CREDIT_CATALOG[instId];
            const eligibility = evaluateMultilateralEligibility(current, cepoLayers, instId);

            return (
              <div
                key={spec.id}
                data-testid={`multilateral-card-${spec.id}`}
                className={`p-3 rounded-md bg-[#0E131D] border flex flex-col justify-between gap-2.5 ${
                  eligibility.alreadyDisbursed
                    ? 'border-emerald-500/45 bg-emerald-950/15'
                    : eligibility.eligible
                      ? 'border-[#2B374D]'
                      : 'border-[#1E2636]'
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-100">
                      {spec.institutionName}
                    </span>
                    <span className="font-mono tabular-nums text-xs font-semibold text-emerald-400">
                      +{formatUsdM(spec.disbursementUsdM)}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-300 leading-snug">{spec.programName}</div>
                  <div className="text-[10px] font-mono tabular-nums text-slate-400">
                    -{spec.countryRiskReliefBps} pb Riesgo · USD {spec.monthlyServiceUsdM}M/mes
                  </div>
                  <div className="text-[10px] text-slate-400 leading-snug">
                    {spec.requirementsSummary}
                  </div>
                  {!eligibility.eligible && !eligibility.alreadyDisbursed && (
                    <div className="text-[10px] text-red-300 flex items-start gap-1 pt-0.5">
                      <XCircle className="w-3 h-3 text-red-400 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{eligibility.reasons[0]}</span>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  disabled={disabled || !eligibility.eligible}
                  data-testid={`btn-multilateral-${spec.id}`}
                  onClick={() => onDisburseMultilateral(spec.id)}
                  className={`w-full px-3 py-1.5 rounded font-semibold text-xs transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5 ${
                    eligibility.alreadyDisbursed
                      ? 'bg-emerald-950/50 text-emerald-300 border border-emerald-600/40 cursor-default'
                      : 'bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed text-slate-950'
                  }`}
                >
                  {eligibility.alreadyDisbursed ? (
                    <>
                      <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Acreditado</span>
                    </>
                  ) : (
                    <span>Solicitar Desembolso</span>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
