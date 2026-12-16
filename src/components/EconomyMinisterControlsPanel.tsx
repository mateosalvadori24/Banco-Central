import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Banknote,
  Building2,
  FlaskConical,
  Globe2,
  Landmark,
  Lock,
  Scale,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import {
  AI_BCRA_PROFILES,
  normalizeEconomyMinisterPolicy,
  normalizeMinisterModeState,
} from '../engine/aiCounterpart';
import { normalizeMinisterAdvancedState } from '../engine/etapa10MinisterEngine';
import { SANDBOX_SHOCK_PRESETS } from '../engine/macroEngine';
import {
  build24MonthSovereignMaturityProfile,
  computeMinisterCrossImpactPreview,
} from '../engine/secretariatsEngine';
import type {
  BilateralTradeAgreementId,
  BoardComplexityMode,
  DeregulationPackageId,
  EconomyMinisterPolicy,
  FgsMarketSupportMode,
  GameMode,
  HaciendaBcraNegotiationAction,
  LegislativeTrackMode,
  MacroSnapshot,
  MinisterCrossImpactPreview,
  MinisterLegislativeProposalId,
  PolicyDecision,
  RegionalBlocId,
  RigiProjectId,
  SandboxShockId,
  TreasuryFxPurchaseSource,
} from '../simulation/types';
import { formatNumber, formatSignedDelta, formatUsdM } from '../utils/formatters';
import { SecretariatEnergySection } from './minister/SecretariatEnergySection';
import { SecretariatFederalWorldSection } from './minister/SecretariatFederalWorldSection';
import { SecretariatHaciendaSection } from './minister/SecretariatHaciendaSection';
import {
  SecretariatLaborSection,
  SecretariatTradeSection,
} from './minister/SecretariatTradeLaborSection';
import { SovereignMaturity24MChart } from './minister/SovereignMaturity24MChart';

type MinisterSecretariatTab =
  | 'hacienda'
  | 'finanzas'
  | 'energia'
  | 'comercio'
  | 'trabajo'
  | 'federal';

interface EconomyMinisterControlsPanelProps {
  current: MacroSnapshot;
  projectedNext: MacroSnapshot;
  liveOfficialDevalPct: number;
  policy: PolicyDecision;
  gameMode: GameMode;
  boardMode: BoardComplexityMode;
  disabled: boolean;
  ministerCrossPreview?: MinisterCrossImpactPreview;
  onMinisterPolicyChange: (patch: Partial<EconomyMinisterPolicy>) => void;
  onHaciendaBcraNegotiation: (action: HaciendaBcraNegotiationAction) => void;
  onMinisterLegislativeVote: (
    proposalId: MinisterLegislativeProposalId,
    track?: LegislativeTrackMode
  ) => void;
  onMinisterSovereignBuyback: () => void;
  onLaunchExportWindow?: () => void;
  onLaunchTaxMoratoria?: () => void;
  onLaunchBlanqueo?: () => void;
  onSettleCammesaDebt?: () => void;
  onLaunchPlanGas?: () => void;
  onToggleAntidumping?: () => void;
  onToggleImportQuotas?: () => void;
  onSignTradeAgreement?: (agreementId: BilateralTradeAgreementId) => void;
  onDualBondSwap?: () => void;
  onIssueNyLawBond?: () => void;
  onTreasuryFxPurchaseSource?: (source: TreasuryFxPurchaseSource) => void;
  onApproveRigiProject?: (projectId: RigiProjectId) => void;
  onEnactDeregulation?: (packageId: DeregulationPackageId, track: LegislativeTrackMode) => void;
  onSignRegionalPact?: (blocId: RegionalBlocId) => void;
  onToggleBudgetReconduction?: () => void;
  onProposeJointBcraPact?: () => void;
  onInjectSandboxShock?: (shockId: SandboxShockId) => void;
  lastSandboxNotice?: string | null;
}

const DEBT_MIX_PRESETS: Array<{
  id: string;
  label: string;
  lecap: number;
  boncer: number;
  dollarLinked: number;
}> = [
  { id: 'tasa-fija', label: 'LECAP 65/20/15', lecap: 65, boncer: 20, dollarLinked: 15 },
  { id: 'equilibrado', label: 'Mix 50/30/20', lecap: 50, boncer: 30, dollarLinked: 20 },
  { id: 'indexado', label: 'CER/DL 25/45/30', lecap: 25, boncer: 45, dollarLinked: 30 },
];

const SECRETARIAT_TABS: Array<{ id: MinisterSecretariatTab; label: string; short: string }> = [
  { id: 'hacienda', label: 'Hacienda e Impuestos (ARCA)', short: 'Hacienda (ARCA)' },
  { id: 'finanzas', label: 'Finanzas y Deuda', short: 'Finanzas y Deuda' },
  { id: 'energia', label: 'Energía, Minería e Infraestructura', short: 'Energía y Obras' },
  { id: 'comercio', label: 'Comercio, Industria y Agro', short: 'Comercio y Agro' },
  { id: 'trabajo', label: 'Trabajo y Previsión Social', short: 'Trabajo y ANSES' },
  { id: 'federal', label: 'Provincias y Mundo', short: 'Provincias y Mundo' },
];

export function EconomyMinisterControlsPanel({
  current,
  projectedNext,
  liveOfficialDevalPct,
  policy,
  gameMode,
  boardMode,
  disabled,
  ministerCrossPreview,
  onMinisterPolicyChange,
  onHaciendaBcraNegotiation,
  onMinisterLegislativeVote,
  onMinisterSovereignBuyback,
  onLaunchExportWindow,
  onLaunchTaxMoratoria,
  onLaunchBlanqueo,
  onSettleCammesaDebt,
  onLaunchPlanGas,
  onToggleAntidumping,
  onToggleImportQuotas,
  onSignTradeAgreement,
  onDualBondSwap,
  onIssueNyLawBond,
  onTreasuryFxPurchaseSource,
  onApproveRigiProject,
  onEnactDeregulation,
  onSignRegionalPact,
  onToggleBudgetReconduction,
  onProposeJointBcraPact,
  onInjectSandboxShock,
  lastSandboxNotice,
}: EconomyMinisterControlsPanelProps) {
  const [activeSubTab, setActiveSubTab] = useState<MinisterSecretariatTab>('hacienda');

  const mPolicy = normalizeEconomyMinisterPolicy(policy.ministerPolicy);
  const mState = normalizeMinisterModeState(current.ministerModeState);
  const adv = normalizeMinisterAdvancedState(mState.advanced);
  const projMState = normalizeMinisterModeState(
    projectedNext.ministerModeState,
    mState.aiBcraProfile
  );
  const aiSpec = AI_BCRA_PROFILES[mState.aiBcraProfile];
  const isExecutive = boardMode === 'executive';

  const crossPreview = useMemo(
    () =>
      ministerCrossPreview ?? computeMinisterCrossImpactPreview(current, projectedNext, mPolicy),
    [ministerCrossPreview, current, projectedNext, mPolicy]
  );

  const maturity24M = useMemo(
    () => build24MonthSovereignMaturityProfile(current, mPolicy),
    [current, mPolicy]
  );

  const projectedFiscalTrn = projectedNext.treasuryDeficitTrn;
  const isProjectedSurplus = projectedFiscalTrn <= 0;
  const congressSupport = current.congress?.governingSupportPct ?? 45;
  const countryRiskBps = Math.round(current.capitalMarkets?.countryRiskBps ?? 1200);
  const treasuryCashTrn = current.treasuryAccountBalanceTrn ?? 0;
  const treasuryFxUsdM = current.treasuryFxBufferUsdM ?? 0;
  const letrasUsdM = current.letrasIntransferiblesUsdM ?? 0;
  const fgsMode: FgsMarketSupportMode = mPolicy.fgsMarketSupportMode ?? 'none';

  const latestBannerNotice =
    adv.lastAdvancedNotice || mState.lastCoordinationNotice || mState.lastLegislativeNotice;

  const aiBadgeTone =
    aiSpec.badgeTone === 'sky'
      ? 'bg-sky-950/60 border-sky-500/45 text-sky-200'
      : aiSpec.badgeTone === 'rose'
        ? 'bg-rose-950/55 border-rose-500/45 text-rose-200'
        : 'bg-amber-950/55 border-amber-500/45 text-amber-200';

  const handleLecapChange = (nextLecap: number) => {
    const clampedLecap = Math.max(0, Math.min(100, Math.round(nextLecap)));
    const remaining = 100 - clampedLecap;
    const prevOther = mPolicy.boncerSharePct + mPolicy.dollarLinkedSharePct;
    const nextBoncer =
      prevOther > 0
        ? Math.round((mPolicy.boncerSharePct / prevOther) * remaining)
        : Math.round(remaining * 0.6);
    const nextDl = Math.max(0, remaining - nextBoncer);
    onMinisterPolicyChange({
      lecapSharePct: clampedLecap,
      boncerSharePct: nextBoncer,
      dollarLinkedSharePct: nextDl,
    });
  };

  const handleBoncerChange = (nextBoncerRaw: number) => {
    const maxBoncer = 100 - mPolicy.lecapSharePct;
    const clampedBoncer = Math.max(0, Math.min(maxBoncer, Math.round(nextBoncerRaw)));
    const nextDl = Math.max(0, 100 - mPolicy.lecapSharePct - clampedBoncer);
    onMinisterPolicyChange({
      boncerSharePct: clampedBoncer,
      dollarLinkedSharePct: nextDl,
    });
  };

  return (
    <aside
      aria-label="Palancas del Ministerio de Economía por Secretarías"
      data-testid="economy-minister-controls-panel"
      className="bg-[#0E131D] border border-[#222B3B] rounded-md flex flex-col overflow-hidden"
    >
      {/* Header */}
      <div className="px-4 py-3 border-b border-[#1E2636] bg-[#101724] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Scale className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
          <div className="min-w-0">
            <h2 className="font-display text-sm font-semibold text-slate-100 leading-tight truncate">
              Palacio de Hacienda
            </h2>
            <p className="text-[10.5px] text-slate-400 truncate">
              Secretarías de Estado · Gabinete Económico
            </p>
          </div>
        </div>
        <span className="px-1.5 py-0.5 rounded bg-emerald-950/60 border border-emerald-500/45 font-mono text-[10px] font-semibold text-emerald-300 shrink-0">
          {isExecutive ? 'Ejecutivo' : 'Técnico Full'}
        </span>
      </div>

      {/* Persistent Live Ministerial Pulse Strip */}
      <div className="px-3 py-2 border-b border-[#1A2230] bg-[#0B1018] grid grid-cols-3 gap-1.5 font-mono tabular-nums text-[10px]">
        <div className="px-2 py-1 rounded bg-[#101622] border border-[#1E2738]">
          <div className="text-[9px] text-slate-500">Fiscal Proy.</div>
          <div
            data-testid="projected-fiscal-badge"
            className={`font-semibold truncate ${
              isProjectedSurplus ? 'text-emerald-400' : 'text-red-400'
            }`}
          >
            {isProjectedSurplus
              ? `+$${formatNumber(Math.abs(projectedFiscalTrn), 2)} B`
              : `-$${formatNumber(projectedFiscalTrn, 2)} B`}
          </div>
        </div>
        <div className="px-2 py-1 rounded bg-[#101622] border border-[#1E2738]">
          <div className="text-[9px] text-slate-500">Rollover Proy.</div>
          <div
            data-testid="projected-rollover-badge"
            className={`font-semibold ${
              projMState.lastAuctionRolloverPct >= 100
                ? 'text-emerald-400'
                : projMState.lastAuctionRolloverPct < 80
                  ? 'text-red-400'
                  : 'text-amber-300'
            }`}
          >
            {formatNumber(projMState.lastAuctionRolloverPct, 1)}%
          </div>
        </div>
        <div className="px-2 py-1 rounded bg-[#101622] border border-[#1E2738]">
          <div className="text-[9px] text-slate-500">Congreso / RP</div>
          <div className="font-semibold text-slate-200 truncate">
            <span
              data-testid="minister-congress-support"
              className={congressSupport >= 50 ? 'text-emerald-400' : 'text-amber-300'}
            >
              {congressSupport}%
            </span>
            <span className="text-slate-600"> · </span>
            <span className={countryRiskBps < 750 ? 'text-emerald-400' : 'text-sky-300'}>
              {countryRiskBps}
            </span>
          </div>
        </div>
      </div>

      {/* 6 Secretariat Sub-tabs (3x2 grid) */}
      <div
        data-testid="minister-subtabs"
        role="tablist"
        aria-label="Secretarías del Ministerio de Economía"
        className="grid grid-cols-2 sm:grid-cols-3 border-b border-[#1E2636] bg-[#0B0F17] gap-px bg-[#1B2434]"
      >
        {SECRETARIAT_TABS.map((tab) => {
          const isActive = activeSubTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              title={tab.label}
              data-testid={`minister-tab-${tab.id}`}
              onClick={() => setActiveSubTab(tab.id)}
              className={`px-1.5 py-2 text-[10px] font-semibold border-b-2 transition-colors cursor-pointer truncate ${
                isActive
                  ? 'border-emerald-400 text-emerald-300 bg-[#121C2C]'
                  : 'border-transparent text-slate-400 bg-[#0B0F17] hover:text-slate-200 hover:bg-[#101725]'
              }`}
            >
              {tab.short}
            </button>
          );
        })}
      </div>

      {/* Live Notice Banner */}
      {latestBannerNotice && (
        <div
          data-testid="minister-live-notice"
          className="mx-3.5 mt-3 px-2.5 py-2 rounded bg-[#111827] border border-amber-500/35 text-[10.5px] text-amber-200 leading-snug"
        >
          {latestBannerNotice}
        </div>
      )}

      <div className="p-3.5 space-y-3.5">
        {/* 1. SECRETARÍA DE HACIENDA E INGRESOS PÚBLICOS (ARCA) */}
        {activeSubTab === 'hacienda' && (
          <SecretariatHaciendaSection
            current={current}
            projectedNext={projectedNext}
            mPolicy={mPolicy}
            adv={adv}
            isExecutive={isExecutive}
            disabled={disabled}
            onMinisterPolicyChange={onMinisterPolicyChange}
            onLaunchTaxMoratoria={onLaunchTaxMoratoria}
            onLaunchBlanqueo={onLaunchBlanqueo}
          />
        )}

        {/* 2. SECRETARÍA DE FINANZAS Y CRÉDITO PÚBLICO */}
        {activeSubTab === 'finanzas' && (
          <section data-testid="minister-debt-panel" className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <Banknote className="w-3.5 h-3.5 text-sky-400 shrink-0" aria-hidden="true" />
                <h3 className="text-xs font-semibold text-slate-100 truncate">
                  Finanzas y Crédito Público
                </h3>
              </div>
              <span className="font-mono text-[10.5px] text-sky-300 shrink-0">
                RP {countryRiskBps} pb
              </span>
            </div>

            <div className="grid grid-cols-2 gap-1.5 font-mono tabular-nums text-[10.5px]">
              <div className="p-2 rounded bg-[#0A0E16] border border-[#1B2333]">
                <div className="text-[9.5px] text-slate-500">Cta. Cte. Tesoro</div>
                <div className="font-semibold text-emerald-300">
                  ${formatNumber(treasuryCashTrn, 2)} B
                </div>
              </div>
              <div className="p-2 rounded bg-[#0A0E16] border border-[#1B2333]">
                <div className="text-[9.5px] text-slate-500">Caja USD Tesoro</div>
                <div className="font-semibold text-sky-300">{formatUsdM(treasuryFxUsdM)}</div>
              </div>
            </div>

            {/* Interactive 24-Month Maturity Profile (Compact) */}
            <SovereignMaturity24MChart profile={maturity24M} compact />

            {/* Licitaciones Primarias Multi-Instrumento */}
            <div className="p-2.5 rounded bg-[#0A0E16] border border-[#1B2333] space-y-2">
              <label className="block space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-slate-300">Spread Tasa Corte vs Pases</span>
                  <span className="font-mono tabular-nums font-semibold text-amber-300">
                    {formatSignedDelta(mPolicy.auctionCutOffSpreadPp, 1, ' pp')}
                  </span>
                </div>
                <input
                  type="range"
                  min={-4}
                  max={8}
                  step={0.5}
                  disabled={disabled}
                  data-testid="slider-auction-spread"
                  value={mPolicy.auctionCutOffSpreadPp}
                  onChange={(e) =>
                    onMinisterPolicyChange({ auctionCutOffSpreadPp: Number(e.target.value) })
                  }
                  className="w-full accent-amber-500 h-1.5 bg-[#1B2435] rounded cursor-pointer"
                />
              </label>

              <div className="flex items-center justify-between text-[10px]">
                <span className="text-slate-400 font-mono uppercase">Mix Licitación (100%)</span>
                <span className="font-mono tabular-nums text-slate-300">
                  {mPolicy.lecapSharePct}/{mPolicy.boncerSharePct}/{mPolicy.dollarLinkedSharePct}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-1">
                {DEBT_MIX_PRESETS.map((preset) => {
                  const active =
                    mPolicy.lecapSharePct === preset.lecap &&
                    mPolicy.boncerSharePct === preset.boncer;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      disabled={disabled}
                      onClick={() =>
                        onMinisterPolicyChange({
                          lecapSharePct: preset.lecap,
                          boncerSharePct: preset.boncer,
                          dollarLinkedSharePct: preset.dollarLinked,
                        })
                      }
                      className={`px-1.5 py-1 rounded text-[10px] font-mono border transition-colors cursor-pointer ${
                        active
                          ? 'bg-sky-950/60 border-sky-400 text-sky-200 font-semibold'
                          : 'bg-[#121824] border-[#253045] text-slate-400 hover:text-slate-100'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>

              {!isExecutive && (
                <div className="space-y-1.5 pt-1 border-t border-[#1A2230]">
                  <label className="block space-y-0.5">
                    <div className="flex justify-between text-[10px] font-mono">
                      <span className="text-slate-400">LECAPs / BONCAPs (Tasa Fija)</span>
                      <span className="text-emerald-300">{mPolicy.lecapSharePct}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={5}
                      disabled={disabled}
                      value={mPolicy.lecapSharePct}
                      onChange={(e) => handleLecapChange(Number(e.target.value))}
                      className="w-full accent-emerald-500 h-1 bg-[#1B2435] rounded cursor-pointer"
                    />
                  </label>
                  <label className="block space-y-0.5">
                    <div className="flex justify-between text-[10px] font-mono">
                      <span className="text-slate-400">
                        BONCER (CER) · DL {mPolicy.dollarLinkedSharePct}%
                      </span>
                      <span className="text-amber-300">{mPolicy.boncerSharePct}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100 - mPolicy.lecapSharePct}
                      step={5}
                      disabled={disabled}
                      value={mPolicy.boncerSharePct}
                      onChange={(e) => handleBoncerChange(Number(e.target.value))}
                      className="w-full accent-amber-500 h-1 bg-[#1B2435] rounded cursor-pointer"
                    />
                  </label>
                </div>
              )}
            </div>

            {/* Canjes Voluntarios a Bonos Duales */}
            <div className="p-2.5 rounded bg-[#0A0E16] border border-[#1B2333] space-y-2">
              <div className="flex items-center justify-between text-[10.5px]">
                <span className="font-semibold text-slate-200">Canjes Voluntarios y Duales</span>
                <span className="font-mono text-[10px] text-amber-300">
                  Exp. Dual: {adv.dualBondExposurePct}%
                </span>
              </div>
              <button
                type="button"
                disabled={disabled || !onDualBondSwap || adv.dualBondSwapBufferTurns > 0}
                data-testid="btn-dual-bond-swap"
                onClick={onDualBondSwap}
                className="w-full px-2.5 py-2 rounded bg-[#141D2E] hover:bg-[#1B273E] disabled:opacity-55 border border-sky-500/45 text-left transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between text-[11px] font-semibold text-sky-200">
                  <span>Ejecutar Canje Voluntario</span>
                  <span className="font-mono text-[10px] text-emerald-300">
                    {adv.dualBondSwapBufferTurns > 0
                      ? `Alivio ${adv.dualBondSwapBufferTurns}m`
                      : '+12pp Rollover'}
                  </span>
                </div>
                <div className="text-[9.5px] text-slate-400 mt-0.5">
                  Despeja pared de vencimientos por 3 meses; suma cobertura Dual.
                </div>
              </button>
            </div>

            {/* Coordinación ANSES (FGS) */}
            <div
              data-testid="fgs-mode-selector"
              className="p-2.5 rounded bg-[#0A0E16] border border-[#1B2333] space-y-1.5"
            >
              <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                Coordinación ANSES (FGS) y Aseguradoras
              </div>
              <div className="grid grid-cols-3 gap-1">
                {(
                  [
                    { id: 'none', label: 'Sin Uso', hint: 'Neutral' },
                    { id: 'primary-auction', label: 'Licitación', hint: '+9pp Roll.' },
                    { id: 'bond-intervention', label: 'AL30/GD30', hint: '-45pb RP' },
                  ] as Array<{ id: FgsMarketSupportMode; label: string; hint: string }>
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={disabled}
                    data-testid={`btn-fgs-${opt.id}`}
                    onClick={() => onMinisterPolicyChange({ fgsMarketSupportMode: opt.id })}
                    className={`px-1.5 py-1.5 rounded border text-center transition-colors cursor-pointer ${
                      fgsMode === opt.id
                        ? 'bg-amber-950/55 border-amber-400 text-amber-200 font-semibold'
                        : 'bg-[#121824] border-[#253045] text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    <div className="text-[10px]">{opt.label}</div>
                    <div className="text-[9px] opacity-80 font-mono">{opt.hint}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Emisión Ley NY + Compra USD + Recompra Soberana */}
            <div className="p-2.5 rounded bg-[#0A0E16] border border-[#1B2333] space-y-2">
              <div className="flex items-center justify-between text-[10.5px]">
                <span className="font-semibold text-slate-200 inline-flex items-center gap-1">
                  <Globe2 className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Deuda Externa y Tesorería USD</span>
                </span>
                <span className="font-mono text-[10px] text-slate-400">
                  NY: {formatUsdM(adv.nyLawBondsIssuedUsdM)}
                </span>
              </div>

              <button
                type="button"
                disabled={
                  disabled ||
                  !onIssueNyLawBond ||
                  countryRiskBps >= 750 ||
                  adv.nyLawBondCooldownTurns > 0
                }
                data-testid="btn-ny-law-bond-issue"
                onClick={onIssueNyLawBond}
                className={`w-full px-2.5 py-1.5 rounded border text-left transition-colors ${
                  countryRiskBps < 750 && adv.nyLawBondCooldownTurns === 0
                    ? 'bg-emerald-950/50 hover:bg-emerald-900/60 border-emerald-400/60 text-emerald-100 cursor-pointer'
                    : 'bg-[#111621] border-[#232D40] text-slate-400 opacity-75 cursor-not-allowed'
                }`}
              >
                <div className="flex items-center justify-between text-[10.5px] font-semibold">
                  <span className="inline-flex items-center gap-1">
                    {countryRiskBps >= 750 ? (
                      <Lock className="w-3 h-3 text-slate-500" />
                    ) : (
                      <Sparkles className="w-3 h-3 text-emerald-400" />
                    )}
                    <span>Emitir Ley NY (+USD 1.500M)</span>
                  </span>
                  <span className="font-mono text-[9.5px]">
                    {adv.nyLawBondCooldownTurns > 0
                      ? `Espera ${adv.nyLawBondCooldownTurns}t`
                      : countryRiskBps < 750
                        ? 'LISTO'
                        : '<750 pb'}
                  </span>
                </div>
              </button>

              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  disabled={disabled}
                  data-testid="btn-buy-fx-bcra"
                  onClick={() =>
                    onTreasuryFxPurchaseSource
                      ? onTreasuryFxPurchaseSource('bcra')
                      : onHaciendaBcraNegotiation('treasury-fx-purchase')
                  }
                  className="px-2 py-1.5 rounded bg-[#141C2B] hover:bg-[#1B263A] disabled:opacity-50 border border-emerald-500/40 text-left cursor-pointer"
                >
                  <div className="text-[10px] font-semibold text-emerald-300">Comprar al BCRA</div>
                  <div className="text-[9px] text-slate-400">Emisión cero (-55 pb)</div>
                </button>
                <button
                  type="button"
                  disabled={disabled || !onTreasuryFxPurchaseSource}
                  data-testid="btn-buy-fx-market"
                  onClick={() => onTreasuryFxPurchaseSource?.('mercado')}
                  className="px-2 py-1.5 rounded bg-[#141C2B] hover:bg-[#1B263A] disabled:opacity-50 border border-sky-500/40 text-left cursor-pointer"
                >
                  <div className="text-[10px] font-semibold text-sky-300">Comprar Mercado</div>
                  <div className="text-[9px] text-slate-400">Cuida res. BCRA (-70 pb)</div>
                </button>
              </div>

              <button
                type="button"
                disabled={disabled}
                data-testid="btn-minister-sovereign-buyback"
                onClick={onMinisterSovereignBuyback}
                className="w-full px-2.5 py-1.5 rounded bg-emerald-950/40 hover:bg-emerald-900/55 disabled:opacity-50 border border-emerald-500/45 text-[11px] font-medium text-emerald-200 flex items-center justify-between transition-colors cursor-pointer"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                  <span>Recompra AL30/GD30</span>
                </span>
                <span className="font-mono text-[10px] text-emerald-300">
                  Acum: {formatUsdM(mState.totalSovereignBuybacksUsdM)}
                </span>
              </button>
            </div>
          </section>
        )}

        {/* 3. SECRETARÍA DE ENERGÍA, MINERÍA E INFRAESTRUCTURA */}
        {activeSubTab === 'energia' && (
          <SecretariatEnergySection
            current={current}
            mPolicy={mPolicy}
            adv={adv}
            isExecutive={isExecutive}
            disabled={disabled}
            onMinisterPolicyChange={onMinisterPolicyChange}
            onSettleCammesaDebt={onSettleCammesaDebt}
            onLaunchPlanGas={onLaunchPlanGas}
            onApproveRigiProject={onApproveRigiProject}
          />
        )}

        {/* 4. SECRETARÍA DE COMERCIO, INDUSTRIA Y AGRO */}
        {activeSubTab === 'comercio' && (
          <SecretariatTradeSection
            mPolicy={mPolicy}
            adv={adv}
            crossPreview={crossPreview}
            isExecutive={isExecutive}
            disabled={disabled}
            onMinisterPolicyChange={onMinisterPolicyChange}
            onLaunchExportWindow={onLaunchExportWindow}
            onToggleAntidumping={onToggleAntidumping}
            onToggleImportQuotas={onToggleImportQuotas}
            onEnactDeregulation={onEnactDeregulation}
          />
        )}

        {/* 5. SECRETARÍA DE TRABAJO Y PREVISIÓN SOCIAL (ANSES) */}
        {activeSubTab === 'trabajo' && (
          <SecretariatLaborSection
            current={current}
            mPolicy={mPolicy}
            crossPreview={crossPreview}
            isExecutive={isExecutive}
            disabled={disabled}
            onMinisterPolicyChange={onMinisterPolicyChange}
          />
        )}

        {/* 6. PROVINCIAS Y NEGOCIACIONES INTERNACIONALES + MESA BCRA */}
        {activeSubTab === 'federal' && (
          <div className="space-y-3">
            <SecretariatFederalWorldSection
              current={current}
              mPolicy={mPolicy}
              adv={adv}
              isExecutive={isExecutive}
              disabled={disabled}
              onMinisterPolicyChange={onMinisterPolicyChange}
              onSignRegionalPact={onSignRegionalPact}
              onMinisterLegislativeVote={onMinisterLegislativeVote}
              onToggleBudgetReconduction={onToggleBudgetReconduction}
              onSignTradeAgreement={onSignTradeAgreement}
            />

            {/* Mesa Hacienda–BCRA (IA) compact desk */}
            <div
              data-testid="hacienda-bcra-desk"
              className="p-2.5 rounded-md bg-[#0A0E16] border border-[#1E283A] space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <Landmark className="w-3.5 h-3.5 text-amber-400 shrink-0" aria-hidden="true" />
                  <span className="text-xs font-semibold text-slate-100 truncate">
                    Mesa Hacienda–BCRA (IA)
                  </span>
                </div>
                <span
                  data-testid="ai-bcra-stance-badge"
                  className={`px-1.5 py-0.5 rounded border font-mono text-[10px] font-semibold whitespace-nowrap ${aiBadgeTone}`}
                >
                  {aiSpec.shortLabel}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-1.5 font-mono tabular-nums text-[10px]">
                <div className="p-1.5 rounded bg-[#111723] border border-[#1E2636]">
                  <div className="text-[9px] text-slate-500">Pases BCRA</div>
                  <div className="font-semibold text-amber-300">
                    {formatNumber(projectedNext.policyRateTna, 1)}%
                  </div>
                </div>
                <div className="p-1.5 rounded bg-[#111723] border border-[#1E2636]">
                  <div className="text-[9px] text-slate-500">Confianza</div>
                  <div
                    data-testid="bcra-coordination-trust-value"
                    className="font-semibold text-sky-300"
                  >
                    {mState.bcraCoordinationTrustPct}%
                  </div>
                </div>
                <div className="p-1.5 rounded bg-[#111723] border border-[#1E2636]">
                  <div className="text-[9px] text-slate-500">Crawling</div>
                  <div className="font-semibold text-slate-200">
                    {formatNumber(liveOfficialDevalPct, 1)}%
                  </div>
                </div>
              </div>

              <button
                type="button"
                disabled={disabled || !onProposeJointBcraPact || adv.jointBcraPact.active}
                data-testid="btn-joint-bcra-pact"
                onClick={onProposeJointBcraPact}
                className={`w-full px-2.5 py-1.5 rounded border text-left transition-colors ${
                  adv.jointBcraPact.active
                    ? 'bg-emerald-950/45 border-emerald-500/50 text-emerald-200 cursor-default'
                    : 'bg-[#121C2D] hover:bg-[#192840] border-sky-500/45 text-sky-100 cursor-pointer'
                }`}
              >
                <div className="flex items-center justify-between text-[10px] font-semibold">
                  <span>Acuerdo Trimestral Inflación–Superávit</span>
                  <span className="font-mono text-[9.5px] text-emerald-300">
                    {adv.jointBcraPact.active
                      ? `ACTIVO (${adv.jointBcraPact.turnsRemaining}t)`
                      : '3t · -8pp TNA'}
                  </span>
                </div>
              </button>

              <div className="grid grid-cols-3 gap-1">
                <button
                  type="button"
                  disabled={disabled}
                  data-testid="btn-coord-rate-cut"
                  onClick={() => onHaciendaBcraNegotiation('rate-cut')}
                  className="px-1.5 py-1 rounded bg-[#141C2B] hover:bg-[#1B263A] disabled:opacity-50 border border-[#2A3750] text-[10px] font-medium text-sky-300 text-center cursor-pointer"
                >
                  Baja -10pp
                </button>
                <button
                  type="button"
                  disabled={disabled}
                  data-testid="btn-coord-buyback-letras"
                  onClick={() => onHaciendaBcraNegotiation('buyback-letras-intransferibles')}
                  className="px-1.5 py-1 rounded bg-[#141C2B] hover:bg-[#1B263A] disabled:opacity-50 border border-[#2A3750] text-[10px] font-medium text-amber-300 text-center cursor-pointer"
                  title={`Stock Letras Intransferibles: ${formatUsdM(letrasUsdM)}`}
                >
                  Letras ({Math.round(letrasUsdM / 1000)}B)
                </button>
                <button
                  type="button"
                  disabled={disabled}
                  data-testid="btn-coord-emergency"
                  onClick={() => onHaciendaBcraNegotiation('emergency-advance')}
                  className="px-1.5 py-1 rounded bg-[#1D1418] hover:bg-[#291A20] disabled:opacity-50 border border-red-500/35 text-[10px] font-medium text-red-300 text-center cursor-pointer"
                >
                  Adelanto
                </button>
              </div>
            </div>

            {mState.socialUnrestPct >= 80 && (
              <div className="p-2 rounded bg-red-950/50 border border-red-500/50 text-[10.5px] text-red-200 flex items-start gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-red-400 shrink-0 mt-0.5" />
                <span>
                  Alerta de Paro General / Estallido Social: activá Tarifa Social Focalizada o
                  reforzá gasto previsional.
                </span>
              </div>
            )}
          </div>
        )}

        {/* Sandbox Shock Injector (if in Sandbox Mode) */}
        {gameMode === 'sandbox' && onInjectSandboxShock && (
          <section className="pt-2 border-t border-[#1E2636] space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-sky-300">
              <FlaskConical className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Inyectar Shock (Sandbox)</span>
            </div>
            <div className="grid grid-cols-1 gap-1.5">
              {SANDBOX_SHOCK_PRESETS.map((shock) => (
                <button
                  key={shock.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => onInjectSandboxShock(shock.id)}
                  className="px-2.5 py-1.5 rounded bg-sky-950/35 hover:bg-sky-900/50 border border-sky-600/40 text-left text-[10.5px] text-sky-100 cursor-pointer"
                >
                  <div className="font-semibold">{shock.label}</div>
                  <div className="text-[9.5px] text-sky-300/80">{shock.description}</div>
                </button>
              ))}
            </div>
            {lastSandboxNotice && (
              <div className="p-2 rounded bg-sky-950/40 border border-sky-500/40 text-[10.5px] text-sky-200">
                {lastSandboxNotice}
              </div>
            )}
          </section>
        )}

        {isExecutive && (
          <div className="p-2 rounded bg-[#0A0E16] border border-[#1B2333] flex items-center gap-1.5 text-[10px] text-slate-400">
            <SlidersHorizontal className="w-3 h-3 text-amber-400 shrink-0" />
            <span>
              Modo Ejecutivo: activá Técnico Full para desplegar los 8 impuestos ARCA, matriz N1–N3,
              pesos LECAP/CER/DL y SMVM.
            </span>
          </div>
        )}
      </div>
    </aside>
  );
}
