import { useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Globe2,
  Landmark,
  Plane,
  Scale,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import {
  evaluateMultilateralEligibility,
  MULTILATERAL_CREDIT_CATALOG,
  normalizeInvestorRoadshowState,
  normalizeMultilateralCreditsState,
} from '../engine/macroEngine';
import { normalizeEconomyMinisterPolicy } from '../engine/aiCounterpart';
import {
  normalizeDisaggregatedTaxMatrix,
  normalizeMinisterAdvancedState,
} from '../engine/etapa10MinisterEngine';
import {
  BILATERAL_TRADE_AGREEMENT_LIST,
  normalizeTradePolicyState,
} from '../engine/jurisdictionEngine';
import { normalizeStructuralWave3State } from '../engine/structuralWave3Engine';
import { normalizeStructuralWave4State } from '../engine/structuralWave4Engine';
import type {
  BilateralTradeAgreementId,
  BoardComplexityMode,
  CepoLayers,
  DistortiveTaxCutLevel,
  EconomyMinisterPolicy,
  InternationalLitigationStrategy,
  LiquidityAgreement,
  MacroSnapshot,
  MultilateralInstitutionId,
  RoadshowSpeechTone,
} from '../simulation/types';
import { formatUsdM } from '../utils/formatters';
import { GeopoliticsGlobalCard } from './GeopoliticsGlobalCard';

export interface MinisterExternasTabProps {
  current: MacroSnapshot;
  ministerPolicy: EconomyMinisterPolicy;
  boardMode?: BoardComplexityMode;
  cepoLayers: CepoLayers;
  activeAgreement: LiquidityAgreement | null;
  lastDiplomacyNotice: string | null;
  onUpdateMinisterPolicy: (patch: Partial<EconomyMinisterPolicy>) => void;
  onToggleCustomsAudit?: () => void;
  onToggleAntidumping?: () => void;
  onToggleImportQuotas?: () => void;
  onSignTradeAgreement?: (agreementId: BilateralTradeAgreementId) => void;
  onDisburseMultilateral: (institutionId: MultilateralInstitutionId) => void;
  onExecuteInvestorRoadshow: (speechTone: RoadshowSpeechTone) => void;
  onRequestProactiveImfAdvance: () => void;
  onNegotiateCiadiSettlement?: () => void;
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
  boardMode = 'full',
  cepoLayers,
  activeAgreement,
  lastDiplomacyNotice,
  onUpdateMinisterPolicy,
  onToggleCustomsAudit,
  onToggleAntidumping,
  onToggleImportQuotas,
  onSignTradeAgreement,
  onDisburseMultilateral,
  onExecuteInvestorRoadshow,
  onRequestProactiveImfAdvance,
  onNegotiateCiadiSettlement,
  disabled = false,
}: MinisterExternasTabProps) {
  const [selectedRoadshowTone, setSelectedRoadshowTone] =
    useState<RoadshowSpeechTone>('pragmatic-anchor');

  const mp = normalizeEconomyMinisterPolicy(ministerPolicy);
  const taxMatrix = normalizeDisaggregatedTaxMatrix(mp.taxMatrix);
  const paisCutLevel: DistortiveTaxCutLevel = mp.paisTaxCutLevel ?? 0;
  const isExecutive = boardMode === 'executive';
  const adv = normalizeMinisterAdvancedState(current.ministerModeState?.advanced);
  const trade = normalizeTradePolicyState(adv.tradePolicy);
  const multilateral = normalizeMultilateralCreditsState(current.multilateralCredits);
  const roadshow = normalizeInvestorRoadshowState(current.investorRoadshow);
  const w3 = normalizeStructuralWave3State(current.structuralWave3, current);
  const w4 = normalizeStructuralWave4State(current.structuralWave4, current);
  const dollarCardPct = mp.dollarCardPerceptionPct ?? w3.dollarCardPerceptionPct;
  const effectiveDollarCardFx = Math.round(current.officialFx * (1 + dollarCardPct / 100));
  const litigationStrategy: InternationalLitigationStrategy =
    mp.litigationStrategy ?? w4.litigationStrategy;

  const countryRiskBps = current.capitalMarkets?.countryRiskBps ?? 1200;
  const isImfActive = activeAgreement?.type === 'imf-facility';
  const imfCanAdvance =
    isImfActive &&
    (activeAgreement.advanceDisbursementsUsed ?? 0) < 1 &&
    !activeAgreement.treasuryEmittedThisQuarter &&
    current.credibility >= 45;

  const displayNotice =
    lastDiplomacyNotice ??
    w4.lastLitigationNotice ??
    trade.lastTradeNotice ??
    roadshow.lastNotice ??
    multilateral.lastNotice ??
    null;

  return (
    <div data-testid="minister-externas-tab" className="space-y-4">
      {/* Clean delegation banner */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-md bg-emerald-500/10 border border-emerald-500/30 text-[11px] text-emerald-200">
        <span className="font-medium">
          Externas (Diplomacia y Comercio): Aranceles, Impuesto PAÍS, Aduana, Antidumping, Cupos, Acuerdos Bilaterales, BID/BM/CAF, Roadshows y FMI.
        </span>
        <span className="text-slate-400 font-mono">
          Bonos Ley NY y Recompra en Cuentas y Deuda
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

      {/* Geopolítica Financiera, 3 Calificadoras, MSCI y Carry Trade */}
      <GeopoliticsGlobalCard current={current} boardMode={boardMode} />

      {/* Cuenta Servicios, Turismo Emisivo y Percepciones Cambiarias (Dólar Tarjeta 0%-60%) */}
      <section
        data-testid="minister-externas-tourism-section"
        className="rounded-lg border border-slate-800 bg-[#0b101b] p-3.5 space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Plane className="w-4 h-4 text-violet-400" />
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-100">
              Cuenta Servicios, Turismo Emisivo y Percepciones Cambiarias (Dólar Tarjeta)
            </h3>
          </div>
          <span
            data-testid="val-externas-tourism-balance"
            className={`text-xs font-mono font-semibold tabular-nums ${
              w3.servicesAndTourismBalanceUsdM <= -500
                ? 'text-red-400'
                : w3.servicesAndTourismBalanceUsdM <= -280
                  ? 'text-amber-300'
                  : 'text-emerald-300'
            }`}
          >
            Saldo Servicios: {w3.servicesAndTourismBalanceUsdM >= 0 ? '+' : ''}USD {w3.servicesAndTourismBalanceUsdM}M/mes
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-[11px]">
          <div className="rounded-md border border-slate-800 bg-slate-900/50 p-2.5 space-y-1.5 md:col-span-2">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-200">
                Percepciones Impositivas / Dólar Tarjeta (0% a 60%)
              </span>
              <span className="font-mono font-semibold text-violet-300 tabular-nums">
                {dollarCardPct}% · ${effectiveDollarCardFx} ARS
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={60}
              step={5}
              disabled={disabled}
              aria-label="Alícuota Percepciones Dólar Tarjeta (%)"
              data-testid="slider-externas-dollar-card"
              value={dollarCardPct}
              onChange={(e) =>
                onUpdateMinisterPolicy({ dollarCardPerceptionPct: Number(e.target.value) })
              }
              className="w-full accent-violet-400"
            />
            <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-400 font-mono tabular-nums">
              <span>0% Sin recargo (unificado)</span>
              <span>30% Percepción moderada</span>
              <span>60% Freno fuerte al turismo (+fricción FMI)</span>
            </div>
          </div>

          <div className="rounded-md border border-slate-800 bg-slate-900/50 p-2.5 flex flex-col justify-between gap-1 font-mono tabular-nums text-[10.5px]">
            <div className="flex justify-between">
              <span className="text-slate-400 font-sans">ITCRM actual</span>
              <span className={current.itcrm < 90 ? 'text-red-400 font-semibold' : 'text-emerald-300'}>
                {current.itcrm.toFixed(1)} pts {current.itcrm < 90 ? '(<90 atraso)' : ''}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400 font-sans">Recaudación ARCA</span>
              <span className="text-emerald-300">+${(dollarCardPct * 0.0045).toFixed(2)} B/m</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400 font-sans">Fricción FMI / Notas</span>
              <span className={dollarCardPct >= 35 ? 'text-amber-300 font-semibold' : 'text-slate-300'}>
                {dollarCardPct >= 35 ? `Alta (${w3.imfPerceptionFrictionScore}%)` : 'Acotada'}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 1. Comercio Exterior Real, Aranceles, Fiscalización Aduanera y Acuerdos Bilaterales */}
      <section
        data-testid="minister-real-trade-section"
        className="rounded-lg border border-slate-800 bg-[#0b101b] p-3.5 space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Globe2 className="w-4 h-4 text-emerald-400" />
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-100">
              Comercio Exterior, Aranceles, Aduana y Acuerdos Comerciales
            </h3>
          </div>
          <span className="text-[11px] font-mono text-slate-400">
            Acuerdos firmados: {trade.signedAgreements.length}/4
          </span>
        </div>

        {/* Aranceles + Impuesto PAÍS / Tasa Estadística + Aduana + Antidumping + Cupos */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-2.5">
          <div className="rounded-md border border-slate-800 bg-slate-900/50 p-2.5 space-y-2">
            <div>
              <div className="flex items-center justify-between text-[11px] mb-1">
                <span className="font-semibold text-slate-200">Aranceles e Imp. Impo.</span>
                <span className="font-mono text-sky-300">
                  {mp.fxTaxAndTariffsPct}%{!isExecutive ? ` / ${taxMatrix.tasaEstadisticaPct}%` : ''}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={35}
                step={1}
                disabled={disabled}
                data-testid="slider-fx-tariffs"
                value={mp.fxTaxAndTariffsPct}
                onChange={(e) =>
                  onUpdateMinisterPolicy({ fxTaxAndTariffsPct: Number(e.target.value) })
                }
                className="w-full accent-sky-400"
              />
            </div>

            {!isExecutive && (
              <div>
                <div className="flex items-center justify-between text-[10px] mb-0.5">
                  <span className="text-slate-400">Tasa Estadística Aduanera</span>
                  <span className="font-mono text-sky-300">{taxMatrix.tasaEstadisticaPct}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={3}
                  step={0.5}
                  disabled={disabled}
                  data-testid="slider-tasa-estadistica"
                  value={taxMatrix.tasaEstadisticaPct}
                  onChange={(e) =>
                    onUpdateMinisterPolicy({
                      taxMatrix: { ...taxMatrix, tasaEstadisticaPct: Number(e.target.value) },
                    })
                  }
                  className="w-full accent-sky-500 h-1"
                />
              </div>
            )}

            <div className="pt-1 border-t border-slate-800/80 space-y-1">
              <div className="flex justify-between text-[10px]">
                <span className="text-slate-300">Impuesto PAÍS</span>
                <span className="font-mono text-sky-300">
                  {paisCutLevel === 0 ? 'Pleno' : paisCutLevel === 1 ? '-50%' : 'Eliminado'}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1">
                {([0, 1, 2] as DistortiveTaxCutLevel[]).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    disabled={disabled}
                    data-testid={`btn-pais-cut-${lvl}`}
                    onClick={() => onUpdateMinisterPolicy({ paisTaxCutLevel: lvl })}
                    className={`py-1 rounded text-[9.5px] font-mono border transition-colors cursor-pointer ${
                      paisCutLevel === lvl
                        ? 'bg-sky-950/60 border-sky-400 text-sky-200 font-semibold'
                        : 'bg-[#121824] border-[#253045] text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    {lvl === 0 ? 'Pleno' : lvl === 1 ? '-50%' : '0%'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="rounded-md border border-slate-800 bg-slate-900/50 p-2.5 flex flex-col justify-between gap-2">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-slate-200">
                  Auditoría Aduanera
                </span>
                <span
                  className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${
                    adv.customsAuditActive
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {adv.customsAuditActive ? 'ACTIVA' : 'INACTIVA'}
                </span>
              </div>
              <p className="text-[10px] text-slate-400 mt-1">
                Fiscaliza subfacturación e importaciones SIRA (+USD 110M/m y reduce evasión aduanera).
              </p>
            </div>
            <button
              type="button"
              data-testid="btn-toggle-customs-audit"
              aria-pressed={Boolean(adv.customsAuditActive)}
              disabled={disabled || !onToggleCustomsAudit}
              onClick={() => onToggleCustomsAudit?.()}
              className={`w-full py-1 px-2 rounded text-[11px] font-semibold border cursor-pointer ${
                adv.customsAuditActive
                  ? 'border-emerald-500/50 bg-emerald-500/20 text-emerald-200'
                  : 'border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-200'
              }`}
            >
              {adv.customsAuditActive ? 'Auditoría Activa (+USD 110M)' : 'Activar Auditoría Aduana'}
            </button>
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

        {/* Acuerdos Comerciales Bilaterales (4 acuerdos incl. Asia) */}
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
                  {alreadyDisbursed ? 'Desembolsado' : 'Gestionar Desembolso'}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. Roadshows con Bonistas y Metas Fiscales FMI */}
      <section
        data-testid="minister-wallstreet-imf-section"
        className="rounded-lg border border-slate-800 bg-[#0b101b] p-3.5 space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Plane className="w-4 h-4 text-amber-400" />
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-100">
              Roadshows con Bonistas y Metas Fiscales FMI
            </h3>
          </div>
          <span className="text-[11px] font-mono text-slate-300">
            Riesgo País: <strong className="text-amber-300">{Math.round(countryRiskBps)} pb</strong>
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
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

      {/* Litigios Internacionales (CIADI / Tribunales NY-Londres) e Índice de Seguridad Jurídica */}
      <section
        data-testid="minister-externas-ciadi-section"
        className="rounded-lg border border-slate-800 bg-[#0b101b] p-3.5 space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Scale className="w-4 h-4 text-sky-400" />
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-100">
              Litigios Internacionales (CIADI / NY–Londres) y Seguridad Jurídica
            </h3>
          </div>
          <span
            data-testid="val-externas-seguridad-juridica"
            className={`text-xs font-mono font-semibold tabular-nums ${
              w4.seguridadJuridica >= 65
                ? 'text-emerald-300'
                : w4.seguridadJuridica >= 42
                  ? 'text-amber-300'
                  : 'text-red-400'
            }`}
          >
            Seguridad Jurídica: {w4.seguridadJuridica}/100 · Pasivos USD {w4.pasivosContingentesUsdB.toFixed(1)}B
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-[11px]">
          <div className="rounded-md border border-slate-800 bg-slate-900/50 p-2.5 space-y-2 font-mono tabular-nums">
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-400 font-sans">Pasivos conting.</span>
              <span className={`whitespace-nowrap ${w4.pasivosContingentesUsdB >= 18 ? 'text-red-400 font-semibold' : 'text-amber-300 font-semibold'}`}>
                USD {w4.pasivosContingentesUsdB.toFixed(1)}B
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-400 font-sans">Riesgo embargo</span>
              <span className={`whitespace-nowrap ${w4.embargoRiskPct >= 50 ? 'text-red-400 font-semibold' : 'text-slate-200'}`}>
                {w4.embargoRiskPct}% {w4.activeEmbargoEvent ? '(EMBARGO)' : ''}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-400 font-sans">Retroactivos</span>
              <span className={`whitespace-nowrap ${w4.retroactiveRuleChangesCount > 0 ? 'text-red-400 font-semibold' : 'text-emerald-300'}`}>
                {w4.retroactiveRuleChangesCount} · +{w4.permanentInvestmentHurdleBps} pb
              </span>
            </div>
          </div>

          <div className="rounded-md border border-slate-800 bg-slate-900/50 p-2.5 space-y-2">
            <div className="text-[10.5px] font-semibold text-slate-200">
              Estrategia ante Fallos Internacionales
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  { id: 'negociar-quita', label: 'Negociar Quita', hint: 'Cuotas · -RP' },
                  { id: 'litigar-dilatar', label: 'Litigar y Dilatar', hint: 'Ahorra caja · Embargo' },
                ] as Array<{ id: InternationalLitigationStrategy; label: string; hint: string }>
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  disabled={disabled}
                  data-testid={`btn-externas-litigation-${opt.id}`}
                  onClick={() => onUpdateMinisterPolicy({ litigationStrategy: opt.id })}
                  className={`px-2 py-1.5 rounded border text-center cursor-pointer ${
                    litigationStrategy === opt.id
                      ? opt.id === 'negociar-quita'
                        ? 'bg-emerald-950/55 border-emerald-400 text-emerald-200 font-semibold'
                        : 'bg-amber-950/55 border-amber-400 text-amber-200 font-semibold'
                      : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-slate-100'
                  }`}
                >
                  <div className="text-[10px]">{opt.label}</div>
                  <div className="text-[8.5px] opacity-80 font-mono">{opt.hint}</div>
                </button>
              ))}
            </div>
            {!isExecutive && (
              <p className="text-[10px] text-slate-400 leading-snug">
                Subir retenciones ya bajadas o revertir bajas impositivas/RIGI desploma la Seguridad Jurídica y encarece el crédito de forma permanente.
              </p>
            )}
          </div>

          <div className="rounded-md border border-slate-800 bg-slate-900/50 p-2.5 flex flex-col justify-between gap-2">
            <div className="text-[10px] text-slate-300 leading-snug">
              <strong className="text-sky-300">Acuerdo de Quita Inmediato:</strong> paga USD 350M hoy para cancelar USD 2.5B de pasivos CIADI/NY, bajar -45 pb el Riesgo País y sumar +7 pts en Seguridad Jurídica.
            </div>
            <button
              type="button"
              data-testid="btn-externas-ciadi-settle"
              disabled={disabled || !onNegotiateCiadiSettlement || w4.pasivosContingentesUsdB < 1.5}
              onClick={() => onNegotiateCiadiSettlement?.()}
              className="w-full py-1.5 px-2.5 rounded text-[11px] font-semibold bg-sky-500/20 hover:bg-sky-500/30 border border-sky-500/45 text-sky-200 disabled:opacity-40 cursor-pointer"
            >
              {w4.pasivosContingentesUsdB < 1.5
                ? 'Pasivos CIADI cancelados'
                : 'Cerrar Tramo CIADI (-USD 350M)'}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
