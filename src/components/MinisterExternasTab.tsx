import { useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Globe2,
  Landmark,
  Plane,
  ShieldAlert,
  ShieldCheck,
  TrendingDown,
} from 'lucide-react';
import {
  evaluateMultilateralEligibility,
  MULTILATERAL_CREDIT_CATALOG,
  normalizeInvestorRoadshowState,
  normalizeMultilateralCreditsState,
} from '../engine/macroEngine';
import { normalizeEconomyMinisterPolicy } from '../engine/aiCounterpart';
import { normalizeMinisterAdvancedState } from '../engine/etapa10MinisterEngine';
import {
  BILATERAL_TRADE_AGREEMENT_LIST,
  normalizeTradePolicyState,
} from '../engine/jurisdictionEngine';
import type {
  BilateralTradeAgreementId,
  CepoLayers,
  EconomyMinisterPolicy,
  LiquidityAgreement,
  MacroSnapshot,
  MultilateralInstitutionId,
  RoadshowSpeechTone,
} from '../simulation/types';
import { formatUsdM } from '../utils/formatters';

export interface MinisterExternasTabProps {
  current: MacroSnapshot;
  ministerPolicy: EconomyMinisterPolicy;
  cepoLayers: CepoLayers;
  activeAgreement: LiquidityAgreement | null;
  lastDiplomacyNotice: string | null;
  onUpdateMinisterPolicy: (patch: Partial<EconomyMinisterPolicy>) => void;
  onToggleAntidumping?: () => void;
  onToggleImportQuotas?: () => void;
  onSignTradeAgreement?: (agreementId: BilateralTradeAgreementId) => void;
  onDisburseMultilateral: (institutionId: MultilateralInstitutionId) => void;
  onExecuteInvestorRoadshow: (speechTone: RoadshowSpeechTone) => void;
  onMinisterSovereignBuyback?: () => void;
  onIssueNyLawBond?: () => void;
  onRequestProactiveImfAdvance: () => void;
  disabled?: boolean;
}

const MULTILATERAL_ORDER: MultilateralInstitutionId[] = ['bid', 'world-bank', 'caf'];

const ROADSHOW_TONES: { id: RoadshowSpeechTone; label: string; hint: string }[] = [
  {
    id: 'orthodox-hawk',
    label: 'Ortodoxo',
    hint: 'Superávit fiscal estricto (-150/-215 pb RP)',
  },
  {
    id: 'pragmatic-anchor',
    label: 'Pragmático',
    hint: 'Consistencia macro y deuda sostenible (-135/-190 pb)',
  },
  {
    id: 'pro-growth',
    label: 'Crecimiento',
    hint: 'Inversiones RIGI y normalización (-120/-165 pb)',
  },
];

export function MinisterExternasTab({
  current,
  ministerPolicy,
  cepoLayers,
  activeAgreement,
  lastDiplomacyNotice,
  onUpdateMinisterPolicy,
  onToggleAntidumping,
  onToggleImportQuotas,
  onSignTradeAgreement,
  onDisburseMultilateral,
  onExecuteInvestorRoadshow,
  onMinisterSovereignBuyback,
  onIssueNyLawBond,
  onRequestProactiveImfAdvance,
  disabled = false,
}: MinisterExternasTabProps) {
  const [selectedRoadshowTone, setSelectedRoadshowTone] =
    useState<RoadshowSpeechTone>('pragmatic-anchor');

  const mp = normalizeEconomyMinisterPolicy(ministerPolicy);
  const adv = normalizeMinisterAdvancedState(current.ministerModeState?.advanced);
  const trade = normalizeTradePolicyState(adv.tradePolicy);
  const multilateral = normalizeMultilateralCreditsState(current.multilateralCredits);
  const roadshow = normalizeInvestorRoadshowState(current.investorRoadshow);

  const countryRiskBps = current.capitalMarkets?.countryRiskBps ?? 1200;
  const canIssueNyBond = countryRiskBps < 750 && adv.nyLawBondCooldownTurns === 0;
  const isImfActive = activeAgreement?.type === 'imf-facility';
  const imfCanAdvance =
    isImfActive &&
    (activeAgreement.advanceDisbursementsUsed ?? 0) < 1 &&
    !activeAgreement.treasuryEmittedThisQuarter &&
    current.credibility >= 45;

  const displayNotice =
    lastDiplomacyNotice ??
    trade.lastTradeNotice ??
    roadshow.lastNotice ??
    multilateral.lastNotice ??
    null;

  return (
    <div data-testid="minister-externas-tab" className="space-y-4">
      {/* Clean delegation banner */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-md bg-emerald-500/10 border border-emerald-500/30 text-[11px] text-emerald-200">
        <span className="font-medium">
          Relaciones Externas (Diplomacia y Comercio): Aranceles, Antidumping, Acuerdos Comerciales, BID/BM/CAF, Wall Street y Metas Fiscales FMI.
        </span>
        <span className="text-slate-400 font-mono">
          Swap PBOC, SML Brasil y Oro BIS delegados al BCRA (IA)
        </span>
      </div>

      {displayNotice && (
        <div
          data-testid="external-diplomacy-notice"
          className="px-3 py-2 rounded-md bg-[#0E131D] border border-sky-500/40 text-xs text-slate-200 leading-relaxed"
        >
          {displayNotice}
        </div>
      )}

      {/* 1. Comercio Exterior Real, Aranceles y Acuerdos Comerciales Bilaterales */}
      <section
        data-testid="minister-real-trade-section"
        className="rounded-lg border border-slate-800 bg-[#0b101b] p-3.5 space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Globe2 className="w-4 h-4 text-emerald-400" />
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-100">
              Comercio Exterior Real, Aranceles y Acuerdos Comerciales
            </h3>
          </div>
          <span className="text-[11px] font-mono text-slate-400">
            Acuerdos firmados: {trade.signedAgreements.length}/4
          </span>
        </div>

        {/* Aranceles + Antidumping + Cupos */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
          <div className="rounded-md border border-slate-800 bg-slate-900/50 p-2.5">
            <div className="flex items-center justify-between text-[11px] mb-1.5">
              <span className="font-semibold text-slate-200">Aranceles e Imp. Importación</span>
              <span className="font-mono text-sky-300">{mp.fxTaxAndTariffsPct}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={35}
              step={1}
              disabled={disabled}
              value={mp.fxTaxAndTariffsPct}
              onChange={(e) =>
                onUpdateMinisterPolicy({ fxTaxAndTariffsPct: Number(e.target.value) })
              }
              className="w-full accent-sky-400"
            />
            <div className="text-[10px] text-slate-400 mt-1">
              Subir recauda y frena importaciones, pero presiona IPC y brecha cambiaria.
            </div>
          </div>

          <div className="rounded-md border border-slate-800 bg-slate-900/50 p-2.5 flex flex-col justify-between gap-2">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-slate-200">
                  Medidas Antidumping
                </span>
                <span
                  className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${
                    trade.antidumpingActive
                      ? 'bg-amber-500/20 text-amber-300'
                      : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {trade.antidumpingActive ? 'ACTIVO' : 'INACTIVO'}
                </span>
              </div>
              <p className="text-[10px] text-slate-400 mt-1">
                Protege industria local (+0,45 Act., +USD 95M/m balanza) a costa de +0,25 pp IPC.
              </p>
            </div>
            <button
              type="button"
              data-testid="btn-toggle-antidumping"
              disabled={disabled || !onToggleAntidumping}
              onClick={() => onToggleAntidumping?.()}
              className={`w-full py-1 px-2 rounded text-[11px] font-semibold border cursor-pointer ${
                trade.antidumpingActive
                  ? 'border-amber-500/50 bg-amber-500/20 text-amber-200'
                  : 'border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-200'
              }`}
            >
              {trade.antidumpingActive ? 'Levantar Antidumping' : 'Activar Antidumping'}
            </button>
          </div>

          <div className="rounded-md border border-slate-800 bg-slate-900/50 p-2.5 flex flex-col justify-between gap-2">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-slate-200">
                  Cupos Sectoriales de Impo.
                </span>
                <span
                  className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${
                    trade.sectoralImportQuotas
                      ? 'bg-rose-500/20 text-rose-300'
                      : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {trade.sectoralImportQuotas ? 'ACTIVO' : 'LIBRE'}
                </span>
              </div>
              <p className="text-[10px] text-slate-400 mt-1">
                Administra licencias no automáticas (+USD 140M/m ahorro, +0,35 pp IPC, -0,35 Act.).
              </p>
            </div>
            <button
              type="button"
              data-testid="btn-toggle-import-quotas"
              disabled={disabled || !onToggleImportQuotas}
              onClick={() => onToggleImportQuotas?.()}
              className={`w-full py-1 px-2 rounded text-[11px] font-semibold border cursor-pointer ${
                trade.sectoralImportQuotas
                  ? 'border-rose-500/50 bg-rose-500/20 text-rose-200'
                  : 'border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-200'
              }`}
            >
              {trade.sectoralImportQuotas ? 'Eliminar Cupos' : 'Activar Cupos Sectoriales'}
            </button>
          </div>
        </div>

        {/* Acuerdos Comerciales Bilaterales */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-2.5 pt-2 border-t border-slate-800/80">
          {BILATERAL_TRADE_AGREEMENT_LIST.map((ag) => {
            const signed = trade.signedAgreements.includes(ag.id);
            return (
              <div
                key={ag.id}
                className={`rounded-md border p-2.5 flex flex-col justify-between gap-2 ${
                  signed
                    ? 'border-emerald-500/50 bg-emerald-500/10'
                    : 'border-slate-800 bg-slate-900/50'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-1 mb-0.5">
                    <span className="text-[11px] font-semibold text-slate-100">{ag.name}</span>
                    {signed && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                  </div>
                  <div className="text-[10px] font-mono text-emerald-300 mb-1">
                    {ag.partnerLabel} · +USD {ag.monthlyReservesUsdM}M/m · {ag.countryRiskCutBps} pb RP
                  </div>
                  <p className="text-[10px] text-slate-400 leading-snug">{ag.description}</p>
                </div>
                <button
                  type="button"
                  data-testid={`btn-trade-agreement-${ag.id}`}
                  disabled={disabled || signed || !onSignTradeAgreement}
                  onClick={() => onSignTradeAgreement?.(ag.id)}
                  className="w-full py-1.5 px-2 rounded text-[11px] font-semibold bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-200 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
                >
                  {signed ? 'Acuerdo Vigente' : 'Firmar Acuerdo Comercial'}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* 2. Organismos Multilaterales de Desarrollo (BID, Banco Mundial, CAF) */}
      <section
        data-testid="minister-multilateral-section"
        className="rounded-lg border border-slate-800 bg-[#0b101b] p-3.5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <Building2 className="w-4 h-4 text-sky-400" />
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-100">
              Organismos Multilaterales de Desarrollo (BID · Banco Mundial · CAF)
            </h3>
          </div>
          <span className="text-[11px] font-mono text-slate-400">
            Desembolsados: {multilateral.disbursedIds.length}/3
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
          {MULTILATERAL_ORDER.map((id) => {
            const spec = MULTILATERAL_CREDIT_CATALOG[id];
            const elig = evaluateMultilateralEligibility(current, cepoLayers, id);
            const alreadyDisbursed = multilateral.disbursedIds.includes(id);
            return (
              <div
                key={id}
                data-testid={`multilateral-card-${id}`}
                className={`rounded-md border p-3 flex flex-col justify-between gap-2 ${
                  alreadyDisbursed
                    ? 'border-emerald-500/40 bg-emerald-500/5'
                    : 'border-slate-800 bg-slate-900/50'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-1 mb-1">
                    <span className="text-xs font-semibold text-slate-100">{spec.institutionName}</span>
                    <span className="text-[10px] font-mono text-emerald-300">
                      +{formatUsdM(spec.disbursementUsdM)}
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-400 leading-snug mb-1.5">
                    {spec.requirementsSummary}
                  </p>
                  {!alreadyDisbursed && !elig.eligible && elig.reasons.length > 0 && (
                    <div className="text-[10px] text-amber-300 flex items-start gap-1">
                      <ShieldAlert className="w-3 h-3 shrink-0 mt-0.5" />
                      <span>{elig.reasons[0]}</span>
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  data-testid={`btn-multilateral-${id}`}
                  disabled={disabled || alreadyDisbursed || !elig.eligible}
                  onClick={() => onDisburseMultilateral(id)}
                  className="w-full py-1.5 px-2.5 rounded text-[11px] font-semibold bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/40 text-sky-200 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  {alreadyDisbursed ? 'Desembolsado' : `Gestionar Desembolso`}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. Mercados Financieros, Wall Street, Bonos Ley NY y Metas Fiscales FMI */}
      <section
        data-testid="minister-wallstreet-imf-section"
        className="rounded-lg border border-slate-800 bg-[#0b101b] p-3.5 space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Plane className="w-4 h-4 text-amber-400" />
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-100">
              Mercados Financieros Internacionales, Bonistas y FMI
            </h3>
          </div>
          <span className="text-[11px] font-mono text-slate-300">
            Riesgo País: <strong className="text-amber-300">{Math.round(countryRiskBps)} pb</strong> · Caja USD Tesoro:{' '}
            <strong className="text-emerald-300">{formatUsdM(current.treasuryFxBufferUsdM ?? 0)}</strong>
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-2.5">
          {/* Roadshow Wall Street / Londres */}
          <div className="rounded-md border border-slate-800 bg-slate-900/50 p-3 flex flex-col justify-between gap-2">
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-semibold text-slate-100">
                  Roadshow Wall Street / Londres
                </span>
                <span className="text-[10px] font-mono text-sky-300">
                  {roadshow.cooldownMonthsRemaining > 0
                    ? `Enfría ${roadshow.cooldownMonthsRemaining}m`
                    : 'Disponible'}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1 my-2">
                {ROADSHOW_TONES.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setSelectedRoadshowTone(t.id)}
                    className={`py-1 px-1.5 rounded text-[10px] font-semibold border cursor-pointer ${
                      selectedRoadshowTone === t.id
                        ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                        : 'border-slate-700 bg-slate-800/70 text-slate-400'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              <p className="text-[10px] text-slate-400">
                {ROADSHOW_TONES.find((t) => t.id === selectedRoadshowTone)?.hint}
              </p>
            </div>
            <button
              type="button"
              data-testid="btn-minister-roadshow"
              disabled={disabled || roadshow.cooldownMonthsRemaining > 0}
              onClick={() => onExecuteInvestorRoadshow(selectedRoadshowTone)}
              className="w-full py-1.5 px-2.5 rounded text-[11px] font-semibold bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-200 disabled:opacity-40 cursor-pointer"
            >
              {roadshow.cooldownMonthsRemaining > 0
                ? `Disponible en ${roadshow.cooldownMonthsRemaining} turnos`
                : 'Lanzar Roadshow de Bonistas'}
            </button>
          </div>

          {/* Recompra Soberana + Emisión Bonos Ley NY */}
          <div className="rounded-md border border-slate-800 bg-slate-900/50 p-3 flex flex-col justify-between gap-2">
            <div>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-100 mb-1">
                <TrendingDown className="w-3.5 h-3.5 text-emerald-400" />
                <span>Deuda Externa: Recompra y Ley NY</span>
              </div>
              <p className="text-[10px] text-slate-400 leading-relaxed">
                Recomprá bonos soberanos bajo la par usando Caja USD del Tesoro (-85 pb RP) o volvé a emitir bajo Ley NY cuando el Riesgo País baje de 750 pb (+USD 1.500M).
              </p>
            </div>
            <div className="space-y-1.5">
              <button
                type="button"
                data-testid="btn-externas-sovereign-buyback"
                disabled={
                  disabled ||
                  !onMinisterSovereignBuyback ||
                  (current.treasuryFxBufferUsdM ?? 0) < 300
                }
                onClick={() => onMinisterSovereignBuyback?.()}
                className="w-full py-1.5 px-2.5 rounded text-[11px] font-semibold bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-200 disabled:opacity-40 cursor-pointer"
              >
                Recompra Soberana (-USD 300M · -85 pb RP)
              </button>
              <button
                type="button"
                data-testid="btn-externas-ny-law-bond"
                disabled={disabled || !onIssueNyLawBond || !canIssueNyBond}
                onClick={() => onIssueNyLawBond?.()}
                className="w-full py-1.5 px-2.5 rounded text-[11px] font-semibold bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/40 text-sky-200 disabled:opacity-40 cursor-pointer"
              >
                {canIssueNyBond
                  ? 'Emitir Bono Ley NY (+USD 1.500M)'
                  : countryRiskBps >= 750
                    ? `Ley NY bloqueada (RP ${Math.round(countryRiskBps)} ≥ 750 pb)`
                    : `Ley NY enfría (${adv.nyLawBondCooldownTurns}m)`}
              </button>
            </div>
          </div>

          {/* Metas Fiscales y Estructurales FMI */}
          <div className="rounded-md border border-slate-800 bg-slate-900/50 p-3 flex flex-col justify-between gap-2">
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-semibold text-slate-100 flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-sky-400" />
                  Metas Fiscales FMI
                </span>
                <Landmark className="w-3.5 h-3.5 text-slate-400" />
              </div>
              <p className="text-[10px] text-slate-400 leading-relaxed">
                Credibilidad ante el FMI: <strong className="text-sky-300">{Math.round(current.credibility)}%</strong>.
                Resultado primario actual:{' '}
                <strong className={current.treasuryDeficitTrn <= 0 ? 'text-emerald-300' : 'text-amber-300'}>
                  {current.treasuryDeficitTrn <= 0 ? 'Superávit ' : 'Déficit -'}$
                  {Math.abs(current.treasuryDeficitTrn).toFixed(2)} B/m
                </strong>.
              </p>
            </div>
            <button
              type="button"
              data-testid="btn-minister-imf-advance"
              disabled={disabled || !imfCanAdvance}
              onClick={onRequestProactiveImfAdvance}
              className="w-full py-1.5 px-2.5 rounded text-[11px] font-semibold bg-sky-500 hover:bg-sky-400 text-slate-950 disabled:bg-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed cursor-pointer"
            >
              {imfCanAdvance
                ? 'Pedir Adelanto por Meta Fiscal FMI'
                : isImfActive
                  ? 'Adelanto no habilitado este trimestre'
                  : 'Sin programa FMI activo'}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
