import {
  Activity,
  AlertTriangle,
  Building2,
  CheckCircle2,
  FileWarning,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react';
import { normalizeMicrostructure } from '../engine/etapa7Engine';
import { normalizeSefycState } from '../engine/jurisdictionEngine';
import type {
  BcraBillId,
  BoardComplexityMode,
  BudgetOpinionChoice,
  FciCaucionCapPct,
  IrreversibleRegimeType,
  MacroSnapshot,
  MicrostructureState,
  NormativaComAState,
  RofexLongLegLevel,
  StateEntityAgreementId,
} from '../simulation/types';
import { NormativaGovernancePanel } from './NormativaGovernancePanel';

export interface BCRANormativaTabProps {
  current: MacroSnapshot;
  boardMode: BoardComplexityMode;
  disabled?: boolean;
  onUpdateNormativaComA: (next: NormativaComAState) => void;
  onProposeBill: (billId: BcraBillId) => void;
  onIssueBudgetOpinion: (choice: BudgetOpinionChoice) => void;
  onToggleStateEntity: (entityId: StateEntityAgreementId) => void;
  onEnactIrreversibleRegime: (regime: Exclude<IrreversibleRegimeType, 'none'>) => void;
  onUpdateMicrostructure?: (patch: Partial<MicrostructureState>) => void;
  onRunSefycInspection?: () => void;
  onAuthorizeEntity?: () => void;
  onIssueSustainabilityOpinion?: (
    stance: 'warn-fiscal-inconsistency' | 'validate-fiscal-anchor'
  ) => void;
  onOpenStressTest?: () => void;
}

const FCI_CAP_OPTIONS: FciCaucionCapPct[] = [100, 60, 35, 15];
const ROFEX_LONG_OPTIONS: Array<{ id: RofexLongLegLevel; label: string }> = [
  { id: 'none', label: 'Sin Interv.' },
  { id: 'moderate', label: 'Moderada' },
  { id: 'strong', label: 'Fuerte' },
];

export function BCRANormativaTab({
  current,
  boardMode,
  disabled = false,
  onUpdateNormativaComA,
  onProposeBill,
  onIssueBudgetOpinion,
  onToggleStateEntity,
  onEnactIrreversibleRegime,
  onUpdateMicrostructure,
  onRunSefycInspection,
  onAuthorizeEntity,
  onIssueSustainabilityOpinion,
  onOpenStressTest,
}: BCRANormativaTabProps) {
  const sefyc = normalizeSefycState(current.sefycSupervision);
  const micro = normalizeMicrostructure(current.microstructure);
  const isExecutive = boardMode === 'executive';
  const opinionIssuedThisMonth = sefyc.sustainabilityOpinionIssuedMonth === current.month;
  const canValidateFiscalAnchor = current.treasuryDeficitTrn <= 0.35;

  return (
    <div className="space-y-4" data-testid="bcra-normativa-tab">
      {/* Jurisdictional header strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-md bg-sky-500/10 border border-sky-500/30 text-[11px] text-sky-200">
        <span className="font-medium">
          Jurisdicción del BCRA: Comunicaciones &ldquo;A&rdquo;, PGNM, Market Makers, Supervisión SEFyC y Dictámenes de Sostenibilidad.
        </span>
        <span className="text-slate-400 font-mono">
          Leyes fiscales, RIGI y pactos federales: Hacienda (IA)
        </span>
      </div>

      {/* SEFyC: Superintendencia de Entidades Financieras y Cambiarias */}
      <section
        className="rounded-lg border border-slate-800 bg-[#0b101b] p-3.5"
        data-testid="bcra-sefyc-section"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-100">
              Superintendencia de Entidades Financieras (SEFyC)
            </h3>
          </div>
          <span className="text-[11px] font-mono text-slate-400">
            Licencias otorgadas: {sefyc.authorizedEntitiesCount}/4 · Salud Bancos:{' '}
            {Math.round(current.sectors.banks)}/100
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
          {/* 1. Liquidity Inspection */}
          <div className="rounded-md border border-slate-800 bg-slate-900/60 p-3 flex flex-col justify-between gap-2.5">
            <div>
              <div className="flex items-center justify-between gap-1 mb-1">
                <span className="text-xs font-semibold text-slate-100">
                  Inspección de Liquidez
                </span>
                <span className="text-[10px] font-mono text-emerald-300">
                  {sefyc.inspectionCooldownTurns > 0
                    ? `Enfría ${sefyc.inspectionCooldownTurns}m`
                    : 'Disponible'}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Auditoría integral de encajes, cobertura de depósitos y posición cambiaria de bancos (+4 Credibilidad, -2 Bancos).
              </p>
            </div>
            <button
              type="button"
              data-testid="btn-sefyc-inspection"
              disabled={disabled || !onRunSefycInspection || sefyc.inspectionCooldownTurns > 0}
              onClick={() => onRunSefycInspection?.()}
              className="w-full py-1.5 px-2.5 rounded text-[11px] font-semibold bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-200 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              {sefyc.inspectionCooldownTurns > 0
                ? `Disponible en ${sefyc.inspectionCooldownTurns} turnos`
                : 'Ejecutar Inspección SEFyC'}
            </button>
          </div>

          {/* 2. Banking Stress Test */}
          <div className="rounded-md border border-slate-800 bg-slate-900/60 p-3 flex flex-col justify-between gap-2.5">
            <div>
              <div className="flex items-center justify-between gap-1 mb-1">
                <span className="text-xs font-semibold text-slate-100">
                  Prueba de Estrés Bancario
                </span>
                <Activity className="w-3.5 h-3.5 text-sky-400" />
              </div>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Simula corrida de depósitos, salto de brecha y shock de tasa sobre el balance del sistema financiero y reservas.
              </p>
            </div>
            <button
              type="button"
              data-testid="btn-sefyc-stress-test"
              disabled={disabled || !onOpenStressTest}
              onClick={() => onOpenStressTest?.()}
              className="w-full py-1.5 px-2.5 rounded text-[11px] font-semibold bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/40 text-sky-200 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              Abrir Simulador de Estrés
            </button>
          </div>

          {/* 3. Authorize New Financial Entity */}
          <div className="rounded-md border border-slate-800 bg-slate-900/60 p-3 flex flex-col justify-between gap-2.5">
            <div>
              <div className="flex items-center justify-between gap-1 mb-1">
                <span className="text-xs font-semibold text-slate-100">
                  Autorizar Entidad Financiera
                </span>
                <Building2 className="w-3.5 h-3.5 text-amber-400" />
              </div>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Habilita nueva licencia bancaria/digital para ampliar crédito productivo (+0,5 Actividad, +2 Credibilidad, +3 Bancos).
              </p>
            </div>
            <button
              type="button"
              data-testid="btn-sefyc-authorize"
              disabled={disabled || !onAuthorizeEntity || sefyc.authorizedEntitiesCount >= 4}
              onClick={() => onAuthorizeEntity?.()}
              className="w-full py-1.5 px-2.5 rounded text-[11px] font-semibold bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-200 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              {sefyc.authorizedEntitiesCount >= 4
                ? 'Cupo prudencial completo (4/4)'
                : `Autorizar Licencia (${sefyc.authorizedEntitiesCount}/4)`}
            </button>
          </div>
        </div>

        {/* Dictámenes de Sostenibilidad al Ejecutivo */}
        <div
          className="mt-3 pt-3 border-t border-slate-800/80"
          data-testid="bcra-sustainability-opinion-section"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-1.5">
              <FileWarning className="w-3.5 h-3.5 text-amber-400" />
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-200">
                Dictámenes Técnicos de Sostenibilidad al Poder Ejecutivo
              </span>
            </div>
            <span className="text-[11px] font-mono text-slate-400">
              Resultado Tesoro: {current.treasuryDeficitTrn <= 0 ? 'Superávit ' : 'Déficit -'}$
              {Math.abs(current.treasuryDeficitTrn).toFixed(2)} B/m
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button
              type="button"
              data-testid="btn-bcra-opinion-warn"
              disabled={disabled || !onIssueSustainabilityOpinion || opinionIssuedThisMonth}
              onClick={() => onIssueSustainabilityOpinion?.('warn-fiscal-inconsistency')}
              className="flex items-center justify-between gap-2 px-3 py-2 rounded-md border border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/20 text-left disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <div>
                <div className="text-xs font-semibold text-amber-200 flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Advertir Inconsistencia Fiscal
                </div>
                <div className="text-[10px] text-slate-400 mt-0.5">
                  +5 Credibilidad · -35 pb Riesgo País · Blinda Carta Orgánica (-5 Economía)
                </div>
              </div>
            </button>
            <button
              type="button"
              data-testid="btn-bcra-opinion-validate"
              disabled={
                disabled ||
                !onIssueSustainabilityOpinion ||
                opinionIssuedThisMonth ||
                !canValidateFiscalAnchor
              }
              onClick={() => onIssueSustainabilityOpinion?.('validate-fiscal-anchor')}
              className="flex items-center justify-between gap-2 px-3 py-2 rounded-md border border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/20 text-left disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <div>
                <div className="text-xs font-semibold text-emerald-200 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Avalar Ancla Fiscal del Tesoro
                </div>
                <div className="text-[10px] text-slate-400 mt-0.5">
                  {canValidateFiscalAnchor
                    ? '+3 Credibilidad · +6 Economía · -30 pb Riesgo País'
                    : 'Requiere déficit primario ≤ $0,35 B/m para aval técnico'}
                </div>
              </div>
            </button>
          </div>
          {sefyc.lastSefycNotice && (
            <div
              data-testid="bcra-sefyc-notice"
              className="mt-2.5 px-2.5 py-1.5 rounded bg-slate-900/80 border border-slate-700/80 text-[11px] text-slate-200"
            >
              {sefyc.lastSefycNotice}
            </div>
          )}
        </div>
      </section>

      {/* Market Makers, PGNM & Microestructura Bancaria (Técnico Full o resumen en Ejecutivo) */}
      <section
        className="rounded-lg border border-slate-800 bg-[#0b101b] p-3.5"
        data-testid="bcra-microstructure-section"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-sky-400" />
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-100">
              Regulación PGNM, Market Makers y FCI Money Market
            </h3>
          </div>
          <span className="text-[11px] font-mono text-slate-400">
            PGNM actual: {current.pgnmLimitPct ?? 20}% RPC · FCI Tope Cauciones:{' '}
            {micro.fciCaucionCapPct === 100 ? 'Sin Tope' : `${micro.fciCaucionCapPct}%`}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
          <div className="rounded-md border border-slate-800 bg-slate-900/50 p-2.5">
            <div className="flex items-center justify-between mb-1">
              <span className="text-[11px] font-semibold text-slate-200">
                Programa Market Makers
              </span>
              <span
                className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${
                  micro.marketMakersEnabled
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'bg-slate-800 text-slate-400'
                }`}
              >
                {micro.marketMakersEnabled ? 'ACTIVO' : 'INACTIVO'}
              </span>
            </div>
            <p className="text-[10px] text-slate-400 mb-2">
              Habilita creadores de mercado en deuda pesos/FX para comprimir spreads y reducir volatilidad.
            </p>
            <button
              type="button"
              disabled={disabled || isExecutive || !onUpdateMicrostructure}
              onClick={() =>
                onUpdateMicrostructure?.({
                  marketMakersEnabled: !micro.marketMakersEnabled,
                })
              }
              className="w-full py-1 px-2 rounded text-[11px] font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 disabled:opacity-40 cursor-pointer"
            >
              {isExecutive
                ? 'Gestionado por Directorio (Ejecutivo)'
                : micro.marketMakersEnabled
                  ? 'Desactivar Market Makers'
                  : 'Activar Market Makers'}
            </button>
          </div>

          <div className="rounded-md border border-slate-800 bg-slate-900/50 p-2.5">
            <div className="flex items-center justify-between mb-1">
              <span className="text-[11px] font-semibold text-slate-200">
                Tope FCI en Cauciones 1D
              </span>
              <span className="text-[10px] font-mono text-sky-300">
                {micro.fciCaucionCapPct === 100 ? 'Libre' : `${micro.fciCaucionCapPct}%`}
              </span>
            </div>
            <p className="text-[10px] text-slate-400 mb-2">
              Limita colocaciones 1D de fondos money market para frenar liquidez especulativa hacia el CCL.
            </p>
            <div className="grid grid-cols-4 gap-1">
              {FCI_CAP_OPTIONS.map((cap) => (
                <button
                  key={cap}
                  type="button"
                  disabled={disabled || isExecutive || !onUpdateMicrostructure}
                  onClick={() =>
                    onUpdateMicrostructure?.({
                      fciCaucionCapPct: cap,
                    })
                  }
                  className={`py-1 rounded text-[10px] font-mono border cursor-pointer disabled:opacity-40 ${
                    micro.fciCaucionCapPct === cap
                      ? 'bg-sky-500/20 border-sky-400 text-sky-200 font-semibold'
                      : 'bg-slate-800/80 border-slate-700 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {cap === 100 ? 'Libre' : `${cap}%`}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-md border border-slate-800 bg-slate-900/50 p-2.5">
            <div className="flex items-center justify-between mb-1">
              <span className="text-[11px] font-semibold text-slate-200">
                Futuros ROFEX Tramo 3M–6M
              </span>
              <span className="text-[10px] font-mono text-amber-300 uppercase">
                {micro.rofexLongLegIntervention}
              </span>
            </div>
            <p className="text-[10px] text-slate-400 mb-2">
              Intervención quirúrgica en contratos largos para anclar expectativas de devaluación sin drenar reservas spot.
            </p>
            <div className="grid grid-cols-3 gap-1">
              {ROFEX_LONG_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  disabled={disabled || isExecutive || !onUpdateMicrostructure}
                  onClick={() =>
                    onUpdateMicrostructure?.({
                      rofexLongLegIntervention: opt.id,
                    })
                  }
                  className={`py-1 rounded text-[10px] font-medium border cursor-pointer disabled:opacity-40 ${
                    micro.rofexLongLegIntervention === opt.id
                      ? 'bg-amber-500/20 border-amber-400 text-amber-200 font-semibold'
                      : 'bg-slate-800/80 border-slate-700 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Comunicaciones "A" Directas + Carta Orgánica + Entes Estatales + Regímenes Irreversibles */}
      <NormativaGovernancePanel
        current={current}
        boardMode={boardMode}
        disabled={disabled}
        onUpdateNormativaComA={onUpdateNormativaComA}
        onProposeBill={onProposeBill}
        onIssueBudgetOpinion={onIssueBudgetOpinion}
        onToggleStateEntity={onToggleStateEntity}
        onEnactIrreversibleRegime={onEnactIrreversibleRegime}
      />
    </div>
  );
}
