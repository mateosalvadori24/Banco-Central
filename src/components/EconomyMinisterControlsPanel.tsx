import { useState } from 'react';
import {
  AlertTriangle,
  Banknote,
  Building2,
  CheckCircle2,
  Clock,
  Coins,
  Factory,
  FlaskConical,
  Gavel,
  Globe2,
  Handshake,
  Landmark,
  Lock,
  Scale,
  ScrollText,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Zap,
} from 'lucide-react';
import {
  AI_BCRA_PROFILES,
  MINISTER_LEGISLATIVE_PROPOSAL_LIST,
  normalizeEconomyMinisterPolicy,
  normalizeMinisterModeState,
} from '../engine/aiCounterpart';
import {
  DEREGULATION_LIST,
  REGIONAL_BLOC_LIST,
  RIGI_PROJECT_LIST,
  computeWeightedRetentionsPct,
  normalizeDifferentiatedRetentions,
  normalizeMinisterAdvancedState,
} from '../engine/etapa10MinisterEngine';
import { SANDBOX_SHOCK_PRESETS } from '../engine/macroEngine';
import type {
  BoardComplexityMode,
  DeregulationPackageId,
  DifferentiatedRetentions,
  DistortiveTaxCutLevel,
  EconomyMinisterPolicy,
  FgsMarketSupportMode,
  GameMode,
  HaciendaBcraNegotiationAction,
  LegislativeTrackMode,
  MacroSnapshot,
  MinisterLegislativeProposalId,
  PolicyDecision,
  RegionalBlocId,
  RigiProjectId,
  SandboxShockId,
  TreasuryFxPurchaseSource,
} from '../simulation/types';
import { formatNumber, formatSignedDelta, formatUsdM } from '../utils/formatters';

type MinisterSubTab = 'fiscal' | 'debt' | 'rigi' | 'federal';

interface EconomyMinisterControlsPanelProps {
  current: MacroSnapshot;
  projectedNext: MacroSnapshot;
  liveOfficialDevalPct: number;
  policy: PolicyDecision;
  gameMode: GameMode;
  boardMode: BoardComplexityMode;
  disabled: boolean;
  onMinisterPolicyChange: (patch: Partial<EconomyMinisterPolicy>) => void;
  onHaciendaBcraNegotiation: (action: HaciendaBcraNegotiationAction) => void;
  onMinisterLegislativeVote: (
    proposalId: MinisterLegislativeProposalId,
    track?: LegislativeTrackMode
  ) => void;
  onMinisterSovereignBuyback: () => void;
  // Etapa 10 operational callbacks
  onLaunchExportWindow?: () => void;
  onLaunchTaxMoratoria?: () => void;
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

const SUB_TABS: Array<{ id: MinisterSubTab; label: string }> = [
  { id: 'fiscal', label: 'Fiscal' },
  { id: 'debt', label: 'Deuda' },
  { id: 'rigi', label: 'RIGI' },
  { id: 'federal', label: 'Federal' },
];

export function EconomyMinisterControlsPanel({
  current,
  projectedNext,
  liveOfficialDevalPct,
  policy,
  gameMode,
  boardMode,
  disabled,
  onMinisterPolicyChange,
  onHaciendaBcraNegotiation,
  onMinisterLegislativeVote,
  onMinisterSovereignBuyback,
  onLaunchExportWindow,
  onLaunchTaxMoratoria,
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
  const [activeSubTab, setActiveSubTab] = useState<MinisterSubTab>('fiscal');

  const mPolicy = normalizeEconomyMinisterPolicy(policy.ministerPolicy);
  const diffRet = normalizeDifferentiatedRetentions(mPolicy.differentiatedRetentions);
  const mState = normalizeMinisterModeState(current.ministerModeState);
  const adv = normalizeMinisterAdvancedState(mState.advanced);
  const projMState = normalizeMinisterModeState(
    projectedNext.ministerModeState,
    mState.aiBcraProfile
  );
  const aiSpec = AI_BCRA_PROFILES[mState.aiBcraProfile];
  const isExecutive = boardMode === 'executive';

  const projectedFiscalTrn = projectedNext.treasuryDeficitTrn;
  const isProjectedSurplus = projectedFiscalTrn <= 0;
  const fiscalLabel = isProjectedSurplus
    ? `Superávit $${formatNumber(Math.abs(projectedFiscalTrn), 2)} B`
    : `Déficit -$${formatNumber(projectedFiscalTrn, 2)} B`;

  const congressSupport = current.congress?.governingSupportPct ?? 45;
  const countryRiskBps = Math.round(current.capitalMarkets?.countryRiskBps ?? 1200);
  const treasuryCashTrn = current.treasuryAccountBalanceTrn ?? 0;
  const treasuryFxUsdM = current.treasuryFxBufferUsdM ?? 0;
  const letrasUsdM = current.letrasIntransferiblesUsdM ?? 0;
  const legTrack: LegislativeTrackMode = mPolicy.legislativeTrack ?? 'ley';
  const fgsMode: FgsMarketSupportMode = mPolicy.fgsMarketSupportMode ?? 'none';
  const tariffSeg = mPolicy.tariffSegmentationMode ?? 'tarifa-social-focalizada';
  const paisCutLevel: DistortiveTaxCutLevel = mPolicy.paisTaxCutLevel ?? 0;
  const payrollCutLevel: DistortiveTaxCutLevel = mPolicy.payrollChequeCutLevel ?? 0;

  const activeRigiUsdM = adv.rigiProjects.reduce((acc, p) => {
    if (p.status !== 'active') return acc;
    const spec = RIGI_PROJECT_LIST.find((s) => s.id === p.id);
    return acc + (spec?.monthlyUsdInflowM ?? 0);
  }, 0);
  const activeRegionalCount = adv.regionalPacts.filter((p) => p.active).length;

  const latestBannerNotice =
    adv.lastAdvancedNotice || mState.lastCoordinationNotice || mState.lastLegislativeNotice;

  const aiBadgeTone =
    aiSpec.badgeTone === 'sky'
      ? 'bg-sky-950/60 border-sky-500/45 text-sky-200'
      : aiSpec.badgeTone === 'rose'
        ? 'bg-rose-950/55 border-rose-500/45 text-rose-200'
        : 'bg-amber-950/55 border-amber-500/45 text-amber-200';

  const handleDiffRetentionChange = (key: keyof DifferentiatedRetentions, value: number) => {
    const nextRet: DifferentiatedRetentions = {
      ...diffRet,
      [key]: value,
    };
    onMinisterPolicyChange({
      differentiatedRetentions: nextRet,
      agroRetentionsPct: computeWeightedRetentionsPct(nextRet),
    });
  };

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
      aria-label="Palancas del Ministerio de Economía"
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
              ARCA, Finanzas, RIGI y Frente Federal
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

      {/* 4 Sub-tabs */}
      <div
        data-testid="minister-subtabs"
        role="tablist"
        aria-label="Secciones del Palacio de Hacienda"
        className="grid grid-cols-4 border-b border-[#1E2636] bg-[#0B0F17]"
      >
        {SUB_TABS.map((tab) => {
          const isActive = activeSubTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              data-testid={`minister-tab-${tab.id}`}
              onClick={() => setActiveSubTab(tab.id)}
              className={`px-1.5 py-2 text-[10.5px] font-semibold border-b-2 transition-colors cursor-pointer truncate ${
                isActive
                  ? 'border-emerald-400 text-emerald-300 bg-[#121A28]'
                  : 'border-transparent text-slate-400 hover:text-slate-200 hover:bg-[#101622]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Live Notice Banner across all sub-tabs */}
      {latestBannerNotice && (
        <div
          data-testid="minister-live-notice"
          className="mx-3.5 mt-3 px-2.5 py-2 rounded bg-[#111827] border border-amber-500/35 text-[10.5px] text-amber-200 leading-snug"
        >
          {latestBannerNotice}
        </div>
      )}

      <div className="p-3.5 space-y-3.5">
        {/* ================================================================
            SUB-TAB 1: FISCAL & ARCA
        ================================================================ */}
        {activeSubTab === 'fiscal' && (
          <section data-testid="minister-fiscal-panel" className="space-y-3">
            {/* Fiscal Result Header */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Coins className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                <h3 className="text-xs font-semibold text-slate-100">
                  Ingeniería Tributaria (ARCA) y Gasto
                </h3>
              </div>
              <span
                className={`inline-flex items-center gap-1 font-mono tabular-nums text-[10.5px] font-semibold ${
                  isProjectedSurplus ? 'text-emerald-400' : 'text-red-400'
                }`}
              >
                {isProjectedSurplus ? (
                  <TrendingUp className="w-3 h-3" aria-hidden="true" />
                ) : (
                  <TrendingDown className="w-3 h-3" aria-hidden="true" />
                )}
                <span>{fiscalLabel}</span>
              </span>
            </div>

            {/* Retenciones Diferenciadas (ARCA) */}
            <div className="space-y-2 p-2.5 rounded bg-[#0A0E16] border border-[#1B2333]">
              <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider">
                <span className="text-slate-400">Derechos de Exportación (Retenciones)</span>
                <span data-testid="val-agro-retentions" className="text-amber-300 font-semibold">
                  Prom. {mPolicy.agroRetentionsPct}%
                </span>
              </div>

              {isExecutive ? (
                <>
                  <label className="block space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-slate-300">Retenciones al Agro (Complejo Global)</span>
                      <span className="font-mono tabular-nums font-semibold text-amber-300">
                        {mPolicy.agroRetentionsPct}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={45}
                      step={1}
                      disabled={disabled}
                      data-testid="slider-agro-retentions"
                      value={mPolicy.agroRetentionsPct}
                      onChange={(e) =>
                        onMinisterPolicyChange({ agroRetentionsPct: Number(e.target.value) })
                      }
                      className="w-full accent-amber-500 h-1.5 bg-[#1B2435] rounded cursor-pointer"
                    />
                  </label>
                  <div className="grid grid-cols-4 gap-1 font-mono text-[9.5px] text-slate-400 pt-0.5">
                    <div className="px-1.5 py-1 rounded bg-[#111723] text-center">
                      Soja <span className="text-amber-300">{diffRet.soyPct}%</span>
                    </div>
                    <div className="px-1.5 py-1 rounded bg-[#111723] text-center">
                      Cer. <span className="text-sky-300">{diffRet.cerealsPct}%</span>
                    </div>
                    <div className="px-1.5 py-1 rounded bg-[#111723] text-center">
                      Reg. <span className="text-emerald-300">{diffRet.regionalEconomiesPct}%</span>
                    </div>
                    <div className="px-1.5 py-1 rounded bg-[#111723] text-center">
                      En/Min <span className="text-slate-200">{diffRet.energyMiningPct}%</span>
                    </div>
                  </div>
                </>
              ) : (
                <div className="space-y-2" data-testid="differentiated-retentions-panel">
                  <label className="block space-y-0.5">
                    <div className="flex justify-between text-[10.5px]">
                      <span className="text-slate-300">Complejo Sojero</span>
                      <span className="font-mono tabular-nums font-semibold text-amber-300">
                        {diffRet.soyPct}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={40}
                      step={1}
                      disabled={disabled}
                      data-testid="slider-ret-soy"
                      value={diffRet.soyPct}
                      onChange={(e) => handleDiffRetentionChange('soyPct', Number(e.target.value))}
                      className="w-full accent-amber-500 h-1.5 bg-[#1B2435] rounded cursor-pointer"
                    />
                  </label>

                  <label className="block space-y-0.5">
                    <div className="flex justify-between text-[10.5px]">
                      <span className="text-slate-300">Cereales (Trigo / Maíz)</span>
                      <span className="font-mono tabular-nums font-semibold text-sky-300">
                        {diffRet.cerealsPct}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={30}
                      step={1}
                      disabled={disabled}
                      data-testid="slider-ret-cereals"
                      value={diffRet.cerealsPct}
                      onChange={(e) =>
                        handleDiffRetentionChange('cerealsPct', Number(e.target.value))
                      }
                      className="w-full accent-sky-500 h-1.5 bg-[#1B2435] rounded cursor-pointer"
                    />
                  </label>

                  <div className="grid grid-cols-2 gap-2">
                    <label className="block space-y-0.5">
                      <div className="flex justify-between text-[10px]">
                        <span className="text-slate-300">Econ. Regionales</span>
                        <span className="font-mono font-semibold text-emerald-300">
                          {diffRet.regionalEconomiesPct}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={20}
                        step={1}
                        disabled={disabled}
                        data-testid="slider-ret-regional"
                        value={diffRet.regionalEconomiesPct}
                        onChange={(e) =>
                          handleDiffRetentionChange('regionalEconomiesPct', Number(e.target.value))
                        }
                        className="w-full accent-emerald-500 h-1 bg-[#1B2435] rounded cursor-pointer"
                      />
                    </label>
                    <label className="block space-y-0.5">
                      <div className="flex justify-between text-[10px]">
                        <span className="text-slate-300">Energía / Minería</span>
                        <span className="font-mono font-semibold text-slate-200">
                          {diffRet.energyMiningPct}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={15}
                        step={1}
                        disabled={disabled}
                        data-testid="slider-ret-energy"
                        value={diffRet.energyMiningPct}
                        onChange={(e) =>
                          handleDiffRetentionChange('energyMiningPct', Number(e.target.value))
                        }
                        className="w-full accent-slate-400 h-1 bg-[#1B2435] rounded cursor-pointer"
                      />
                    </label>
                  </div>
                </div>
              )}

              {/* Ventana Exportadora (60 días) & Moratoria ARCA */}
              <div className="grid grid-cols-2 gap-1.5 pt-1 border-t border-[#182030]">
                <button
                  type="button"
                  disabled={
                    disabled ||
                    !onLaunchExportWindow ||
                    adv.exportWindowActiveTurns > 0 ||
                    adv.exportWindowPaybackTurns > 0 ||
                    adv.exportWindowCooldownTurns > 0
                  }
                  data-testid="btn-launch-export-window"
                  onClick={onLaunchExportWindow}
                  className="px-2 py-1.5 rounded bg-[#121B2B] hover:bg-[#19263D] disabled:opacity-55 border border-emerald-500/40 text-left transition-colors cursor-pointer"
                >
                  <div className="text-[10.5px] font-semibold text-emerald-300 flex items-center gap-1">
                    <Zap className="w-3 h-3 shrink-0" />
                    <span>Ventana Exp. 60d</span>
                  </div>
                  <div className="text-[9.5px] font-mono text-slate-400 mt-0.5">
                    {adv.exportWindowActiveTurns > 0
                      ? `ACTIVA (${adv.exportWindowActiveTurns}t)`
                      : adv.exportWindowPaybackTurns > 0
                        ? `Resaca (${adv.exportWindowPaybackTurns}t)`
                        : adv.exportWindowCooldownTurns > 0
                          ? `Espera ${adv.exportWindowCooldownTurns}t`
                          : '+USD 850M/t (2t)'}
                  </div>
                </button>

                <button
                  type="button"
                  disabled={disabled || !onLaunchTaxMoratoria || adv.moratoriaCooldownTurns > 0}
                  data-testid="btn-launch-moratoria"
                  onClick={onLaunchTaxMoratoria}
                  className="px-2 py-1.5 rounded bg-[#121B2B] hover:bg-[#19263D] disabled:opacity-55 border border-amber-500/40 text-left transition-colors cursor-pointer"
                >
                  <div className="text-[10.5px] font-semibold text-amber-300">
                    Moratoria ARCA {adv.moratoriaTotalCount > 0 ? `(#${adv.moratoriaTotalCount})` : ''}
                  </div>
                  <div className="text-[9.5px] font-mono text-slate-400 mt-0.5">
                    {adv.moratoriaCooldownTurns > 0
                      ? `Espera ${adv.moratoriaCooldownTurns}t`
                      : adv.moratoriaStructuralDragTrn > 0
                        ? `Erosión -$${formatNumber(adv.moratoriaStructuralDragTrn, 2)}B`
                        : 'Caja rápida + PyME'}
                  </div>
                </button>
              </div>
            </div>

            {/* Reducción Secuencial de Impuestos Distorsivos */}
            <div className="space-y-2 p-2.5 rounded bg-[#0A0E16] border border-[#1B2333]">
              <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                Recorte Secuencial de Impuestos Distorsivos
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-[10.5px]">
                  <span className="text-slate-300">Impuesto PAÍS / Aranceles</span>
                  <span className="font-mono text-[9.5px] text-sky-300">
                    {paisCutLevel === 0 ? 'Pleno' : paisCutLevel === 1 ? '-50% (-0,45pp IPC)' : 'Eliminado (-0,9pp IPC)'}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1">
                  {([0, 1, 2] as DistortiveTaxCutLevel[]).map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      disabled={disabled}
                      data-testid={`btn-pais-cut-${lvl}`}
                      onClick={() => onMinisterPolicyChange({ paisTaxCutLevel: lvl })}
                      className={`py-1 rounded text-[10px] font-mono border transition-colors cursor-pointer ${
                        paisCutLevel === lvl
                          ? 'bg-sky-950/60 border-sky-400 text-sky-200 font-semibold'
                          : 'bg-[#121824] border-[#253045] text-slate-400 hover:text-slate-100'
                      }`}
                    >
                      {lvl === 0 ? 'Pleno' : lvl === 1 ? 'Recorte 50%' : 'Eliminar'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-[10.5px]">
                  <span className="text-slate-300">Imp. al Cheque / Cargas Patronales</span>
                  <span className="font-mono text-[9.5px] text-emerald-300">
                    {payrollCutLevel === 0
                      ? 'Pleno'
                      : payrollCutLevel === 1
                        ? '-35% (+0,75 Act.)'
                        : '-70% (+1,45 Act.)'}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1">
                  {([0, 1, 2] as DistortiveTaxCutLevel[]).map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      disabled={disabled}
                      data-testid={`btn-payroll-cut-${lvl}`}
                      onClick={() => onMinisterPolicyChange({ payrollChequeCutLevel: lvl })}
                      className={`py-1 rounded text-[10px] font-mono border transition-colors cursor-pointer ${
                        payrollCutLevel === lvl
                          ? 'bg-emerald-950/60 border-emerald-400 text-emerald-200 font-semibold'
                          : 'bg-[#121824] border-[#253045] text-slate-400 hover:text-slate-100'
                      }`}
                    >
                      {lvl === 0 ? 'Pleno' : lvl === 1 ? 'Baja -35%' : 'Baja -70%'}
                    </button>
                  ))}
                </div>
              </div>

              {!isExecutive && (
                <div className="grid grid-cols-2 gap-2 pt-1.5 border-t border-[#182030]">
                  <label className="block space-y-0.5">
                    <div className="flex justify-between text-[10px]">
                      <span className="text-slate-400">Aranceles Base</span>
                      <span className="font-mono text-sky-300">{mPolicy.fxTaxAndTariffsPct}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={35}
                      step={1}
                      disabled={disabled}
                      data-testid="slider-fx-tariffs"
                      value={mPolicy.fxTaxAndTariffsPct}
                      onChange={(e) =>
                        onMinisterPolicyChange({ fxTaxAndTariffsPct: Number(e.target.value) })
                      }
                      className="w-full accent-sky-500 h-1 bg-[#1B2435] rounded cursor-pointer"
                    />
                  </label>
                  <label className="block space-y-0.5">
                    <div className="flex justify-between text-[10px]">
                      <span className="text-slate-400">Presión Interna</span>
                      <span className="font-mono text-slate-200">
                        {mPolicy.domesticTaxPressurePct}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={70}
                      max={130}
                      step={2}
                      disabled={disabled}
                      data-testid="slider-domestic-tax"
                      value={mPolicy.domesticTaxPressurePct}
                      onChange={(e) =>
                        onMinisterPolicyChange({ domesticTaxPressurePct: Number(e.target.value) })
                      }
                      className="w-full accent-emerald-500 h-1 bg-[#1B2435] rounded cursor-pointer"
                    />
                  </label>
                </div>
              )}
            </div>

            {/* Partidas de Gasto + Segmentación Tarifaria */}
            <div className="space-y-2 p-2.5 rounded bg-[#0A0E16] border border-[#1B2333]">
              <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                Gasto Público y Segmentación Tarifaria
              </div>

              {/* Segmentación Tarifaria */}
              <div data-testid="tariff-segmentation-toggle" className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  disabled={disabled}
                  data-testid="btn-tariff-social"
                  onClick={() =>
                    onMinisterPolicyChange({ tariffSegmentationMode: 'tarifa-social-focalizada' })
                  }
                  className={`px-2 py-1.5 rounded border text-left text-[10px] transition-colors cursor-pointer ${
                    tariffSeg === 'tarifa-social-focalizada'
                      ? 'bg-emerald-950/55 border-emerald-400 text-emerald-200 font-semibold'
                      : 'bg-[#121824] border-[#253045] text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <div>Tarifa Social Focalizada</div>
                  <div className="text-[9px] font-normal opacity-80">Protege deciles bajos</div>
                </button>
                <button
                  type="button"
                  disabled={disabled}
                  data-testid="btn-tariff-accelerated"
                  onClick={() =>
                    onMinisterPolicyChange({
                      tariffSegmentationMode: 'quita-generalizada-acelerada',
                    })
                  }
                  className={`px-2 py-1.5 rounded border text-left text-[10px] transition-colors cursor-pointer ${
                    tariffSeg === 'quita-generalizada-acelerada'
                      ? 'bg-amber-950/55 border-amber-400 text-amber-200 font-semibold'
                      : 'bg-[#121824] border-[#253045] text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <div>Quita Acelerada</div>
                  <div className="text-[9px] font-normal opacity-80">Máx. ahorro (+IPC)</div>
                </button>
              </div>

              <label className="block space-y-0.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-slate-300">Subsidios Energía / Transp.</span>
                  <span
                    data-testid="val-economic-subsidies"
                    className="font-mono tabular-nums font-semibold text-amber-300"
                  >
                    {mPolicy.economicSubsidiesPct}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={150}
                  step={5}
                  disabled={disabled}
                  data-testid="slider-economic-subsidies"
                  value={mPolicy.economicSubsidiesPct}
                  onChange={(e) =>
                    onMinisterPolicyChange({ economicSubsidiesPct: Number(e.target.value) })
                  }
                  className="w-full accent-amber-500 h-1.5 bg-[#1B2435] rounded cursor-pointer"
                />
              </label>

              <label className="block space-y-0.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-slate-300">Obra Pública</span>
                  <span className="font-mono tabular-nums font-semibold text-slate-200">
                    {mPolicy.publicWorksPct}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={150}
                  step={5}
                  disabled={disabled}
                  data-testid="slider-public-works"
                  value={mPolicy.publicWorksPct}
                  onChange={(e) =>
                    onMinisterPolicyChange({ publicWorksPct: Number(e.target.value) })
                  }
                  className="w-full accent-emerald-500 h-1.5 bg-[#1B2435] rounded cursor-pointer"
                />
              </label>

              <label className="block space-y-0.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-slate-300">Transferencias a Provincias</span>
                  <span className="font-mono tabular-nums font-semibold text-sky-300">
                    {mPolicy.provincialTransfersPct}%
                  </span>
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
                  className="w-full accent-sky-500 h-1.5 bg-[#1B2435] rounded cursor-pointer"
                />
              </label>

              <label className="block space-y-0.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-slate-300">Gasto Social / Jubilaciones</span>
                  <span className="font-mono tabular-nums font-semibold text-rose-300">
                    {mPolicy.socialAndPensionsPct}%
                  </span>
                </div>
                <input
                  type="range"
                  min={60}
                  max={140}
                  step={5}
                  disabled={disabled}
                  data-testid="slider-social-pensions"
                  value={mPolicy.socialAndPensionsPct}
                  onChange={(e) =>
                    onMinisterPolicyChange({ socialAndPensionsPct: Number(e.target.value) })
                  }
                  className="w-full accent-rose-500 h-1.5 bg-[#1B2435] rounded cursor-pointer"
                />
              </label>
            </div>
          </section>
        )}

        {/* ================================================================
            SUB-TAB 2: SECRETARÍA DE FINANZAS Y DEUDA SOBERANA
        ================================================================ */}
        {activeSubTab === 'debt' && (
          <section data-testid="minister-debt-panel" className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Banknote className="w-3.5 h-3.5 text-sky-400" aria-hidden="true" />
                <h3 className="text-xs font-semibold text-slate-100">
                  Secretaría de Finanzas y Deuda
                </h3>
              </div>
              <span className="font-mono text-[10.5px] text-sky-300">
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

            {/* Licitaciones Locales */}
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
                      <span className="text-slate-400">LECAPs (Tasa Fija)</span>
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
                <span className="font-semibold text-slate-200">Canjes Voluntarios y Bonos Duales</span>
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
                  <span>Ejecutar Canje a Bonos Duales</span>
                  <span className="font-mono text-[10px] text-emerald-300">
                    {adv.dualBondSwapBufferTurns > 0
                      ? `Colchón ${adv.dualBondSwapBufferTurns}t`
                      : '+12pp Rollover'}
                  </span>
                </div>
                <div className="text-[9.5px] text-slate-400 mt-0.5">
                  Despeja vencimientos por 3 turnos; eleva indexación si hay shock IPC/FX.
                </div>
              </button>
            </div>

            {/* Coordinación ANSES (FGS) y Aseguradoras */}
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
                    { id: 'primary-auction', label: 'Licitación', hint: '+9pp Rollover' },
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

            {/* Retorno a Mercados Voluntarios (Ley NY < 750 pb) */}
            <div className="p-2.5 rounded bg-[#0A0E16] border border-[#1B2333] space-y-2">
              <div className="flex items-center justify-between text-[10.5px]">
                <span className="font-semibold text-slate-200 inline-flex items-center gap-1">
                  <Globe2 className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Emisión Soberana Ley NY</span>
                </span>
                <span className="font-mono text-[10px] text-slate-400">
                  Acum: {formatUsdM(adv.nyLawBondsIssuedUsdM)}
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
                className={`w-full px-2.5 py-2 rounded border text-left transition-colors ${
                  countryRiskBps < 750 && adv.nyLawBondCooldownTurns === 0
                    ? 'bg-emerald-950/50 hover:bg-emerald-900/60 border-emerald-400/60 text-emerald-100 cursor-pointer'
                    : 'bg-[#111621] border-[#232D40] text-slate-400 opacity-75 cursor-not-allowed'
                }`}
              >
                <div className="flex items-center justify-between text-[11px] font-semibold">
                  <span className="inline-flex items-center gap-1.5">
                    {countryRiskBps >= 750 ? (
                      <Lock className="w-3 h-3 text-slate-500" />
                    ) : (
                      <Sparkles className="w-3 h-3 text-emerald-400" />
                    )}
                    <span>Emitir Bonos Ley NY (+USD 1.500M)</span>
                  </span>
                  <span className="font-mono text-[9.5px]">
                    {adv.nyLawBondCooldownTurns > 0
                      ? `Espera ${adv.nyLawBondCooldownTurns}t`
                      : countryRiskBps < 750
                        ? 'HABILITADO'
                        : 'Req. <750 pb'}
                  </span>
                </div>
                <div className="text-[9.5px] opacity-80 mt-0.5">
                  Rollea capital externo sin drenar reservas del BCRA ni consumir superávit fiscal.
                </div>
              </button>
            </div>

            {/* Compra de Divisas con Superávit (BCRA vs Mercado) & Recompra */}
            <div className="p-2.5 rounded bg-[#0A0E16] border border-[#1B2333] space-y-2">
              <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                Pre-fondeo de Intereses (Compra USD c/ Superávit)
              </div>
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
                  <div className="text-[10.5px] font-semibold text-emerald-300">Comprar al BCRA</div>
                  <div className="text-[9.5px] text-slate-400">Emisión cero (-55 pb)</div>
                </button>
                <button
                  type="button"
                  disabled={disabled || !onTreasuryFxPurchaseSource}
                  data-testid="btn-buy-fx-market"
                  onClick={() => onTreasuryFxPurchaseSource?.('mercado')}
                  className="px-2 py-1.5 rounded bg-[#141C2B] hover:bg-[#1B263A] disabled:opacity-50 border border-sky-500/40 text-left cursor-pointer"
                >
                  <div className="text-[10.5px] font-semibold text-sky-300">Comprar en Mercado</div>
                  <div className="text-[9.5px] text-slate-400">Cuida res. BCRA (-70 pb)</div>
                </button>
              </div>

              <button
                type="button"
                disabled={disabled}
                data-testid="btn-minister-sovereign-buyback"
                onClick={onMinisterSovereignBuyback}
                className="w-full px-2.5 py-2 rounded bg-emerald-950/40 hover:bg-emerald-900/55 disabled:opacity-50 border border-emerald-500/45 text-xs font-medium text-emerald-200 flex items-center justify-between transition-colors cursor-pointer"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                  <span>Recompra Soberana de Deuda</span>
                </span>
                <span className="font-mono text-[10px] text-emerald-300">
                  Acum: {formatUsdM(mState.totalSovereignBuybacksUsdM)}
                </span>
              </button>
            </div>
          </section>
        )}

        {/* ================================================================
            SUB-TAB 3: PROYECTOS RIGI & DESREGULACIÓN MICROECONÓMICA
        ================================================================ */}
        {activeSubTab === 'rigi' && (
          <section data-testid="minister-rigi-panel" className="space-y-3">
            {/* Proyectos RIGI Sectoriales */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <Factory className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                  <h3 className="text-xs font-semibold text-slate-100">
                    Proyectos RIGI Sectoriales
                  </h3>
                </div>
                <span
                  data-testid="rigi-active-usd-badge"
                  className="font-mono text-[10px] font-semibold text-emerald-300"
                >
                  Activos: +{formatUsdM(activeRigiUsdM)}/m
                </span>
              </div>

              <div className="space-y-1.5">
                {RIGI_PROJECT_LIST.map((spec) => {
                  const st = adv.rigiProjects.find((p) => p.id === spec.id);
                  const status = st?.status ?? 'available';
                  const hasRigiLaw = mState.passedLaws.includes('regimen-incentivos-rigi');
                  const turnsNeeded = hasRigiLaw
                    ? spec.maturationTurnsWithRigiLaw
                    : spec.maturationTurns;
                  return (
                    <button
                      key={spec.id}
                      type="button"
                      disabled={disabled || !onApproveRigiProject || status !== 'available'}
                      data-testid={`btn-approve-rigi-${spec.id}`}
                      onClick={() => onApproveRigiProject?.(spec.id)}
                      className={`w-full p-2.5 rounded border text-left transition-colors ${
                        status === 'active'
                          ? 'bg-emerald-950/35 border-emerald-500/50 text-emerald-100 cursor-default'
                          : status === 'maturing'
                            ? 'bg-sky-950/35 border-sky-500/45 text-sky-100 cursor-default'
                            : 'bg-[#0A0E16] hover:bg-[#131B2A] border-[#222B3B] text-slate-200 cursor-pointer'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-semibold flex items-center gap-1.5 min-w-0">
                          {status === 'active' ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                          ) : status === 'maturing' ? (
                            <Clock className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                          ) : (
                            <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                          )}
                          <span className="truncate">{spec.name}</span>
                        </span>
                        <span className="font-mono text-[9.5px] whitespace-nowrap shrink-0">
                          {status === 'active'
                            ? `+USD ${spec.monthlyUsdInflowM}M/m`
                            : status === 'maturing'
                              ? `Madura en ${st?.turnsRemaining ?? 0}t`
                              : `${spec.sectorLabel} · ${turnsNeeded}t`}
                        </span>
                      </div>
                      <div className="mt-0.5 text-[10px] text-slate-400 leading-snug">
                        {spec.description}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Agenda de Desregulación Microeconómica */}
            <div className="space-y-2 pt-2 border-t border-[#1E2636]">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-sky-400" aria-hidden="true" />
                  <h3 className="text-xs font-semibold text-slate-100">
                    Desregulación Microeconómica
                  </h3>
                </div>
                <span className="font-mono text-[10px] text-amber-300">
                  Vía: {legTrack === 'dnu' ? 'DNU' : 'Ley'}
                </span>
              </div>

              <div className="space-y-1.5">
                {DEREGULATION_LIST.map((spec) => {
                  const st = adv.deregulationPackages.find((d) => d.id === spec.id);
                  const status = st?.status ?? 'inactive';
                  return (
                    <button
                      key={spec.id}
                      type="button"
                      disabled={disabled || !onEnactDeregulation || status !== 'inactive'}
                      data-testid={`btn-enact-dereg-${spec.id}`}
                      onClick={() => onEnactDeregulation?.(spec.id, legTrack)}
                      className={`w-full p-2 rounded border text-left transition-colors ${
                        status === 'active'
                          ? 'bg-emerald-950/35 border-emerald-500/45 text-emerald-100 cursor-default'
                          : status === 'transition'
                            ? 'bg-amber-950/35 border-amber-500/45 text-amber-100 cursor-default'
                            : 'bg-[#0A0E16] hover:bg-[#131B2A] border-[#222B3B] text-slate-200 cursor-pointer'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-semibold truncate">{spec.shortLabel}</span>
                        <span className="font-mono text-[9.5px] whitespace-nowrap shrink-0">
                          {status === 'active'
                            ? `ACTIVA (${formatNumber(spec.structuralCpiCutPp, 2)}pp IPC)`
                            : status === 'transition'
                              ? `Transición (${st?.turnsUntilMature ?? 0}t)`
                              : `Fricción +${spec.transitionUnrestDelta}% → ${formatNumber(spec.structuralCpiCutPp, 2)}pp`}
                        </span>
                      </div>
                      <div className="mt-0.5 text-[10px] text-slate-400 leading-snug">
                        {spec.description}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* ================================================================
            SUB-TAB 4: FRENTE FEDERAL, VÍA LEGISLATIVA & MESA BCRA
        ================================================================ */}
        {activeSubTab === 'federal' && (
          <section data-testid="minister-politics-panel" className="space-y-3">
            {/* Mesa Hacienda–BCRA (IA) + Acuerdo Trimestral */}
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
                  <div className="text-[9px] text-slate-500">Encajes</div>
                  <div className="font-semibold text-sky-300">
                    {formatNumber(projectedNext.encajePesoSightPct ?? 20, 0)}%
                  </div>
                </div>
                <div className="p-1.5 rounded bg-[#111723] border border-[#1E2636]">
                  <div className="text-[9px] text-slate-500">Crawling</div>
                  <div className="font-semibold text-slate-200">
                    {formatNumber(liveOfficialDevalPct, 1)}%
                  </div>
                </div>
              </div>

              {/* Trust bar */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10px] font-mono tabular-nums">
                  <span className="text-slate-400">Confianza Hacienda–BCRA</span>
                  <span
                    data-testid="bcra-coordination-trust-value"
                    className={
                      mState.bcraCoordinationTrustPct >= 65
                        ? 'text-emerald-400 font-semibold'
                        : mState.bcraCoordinationTrustPct <= 35
                          ? 'text-red-400 font-semibold'
                          : 'text-amber-300 font-semibold'
                    }
                  >
                    {mState.bcraCoordinationTrustPct}%
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-xs bg-[#182030] overflow-hidden">
                  <div
                    className={`h-full transition-all duration-300 ${
                      mState.bcraCoordinationTrustPct >= 65
                        ? 'bg-emerald-500'
                        : mState.bcraCoordinationTrustPct <= 35
                          ? 'bg-red-500'
                          : 'bg-amber-500'
                    }`}
                    style={{ width: `${mState.bcraCoordinationTrustPct}%` }}
                  />
                </div>
              </div>

              {/* Acuerdo Trimestral Inflación–Superávit */}
              <button
                type="button"
                disabled={disabled || !onProposeJointBcraPact || adv.jointBcraPact.active}
                data-testid="btn-joint-bcra-pact"
                onClick={onProposeJointBcraPact}
                className={`w-full px-2.5 py-2 rounded border text-left transition-colors ${
                  adv.jointBcraPact.active
                    ? 'bg-emerald-950/45 border-emerald-500/50 text-emerald-200 cursor-default'
                    : 'bg-[#121C2D] hover:bg-[#192840] border-sky-500/45 text-sky-100 cursor-pointer'
                }`}
              >
                <div className="flex items-center justify-between text-[10.5px] font-semibold">
                  <span>Acuerdo Trimestral Inflación–Superávit</span>
                  <span className="font-mono text-[9.5px] text-emerald-300">
                    {adv.jointBcraPact.active
                      ? `ACTIVO (${adv.jointBcraPact.turnsRemaining}t · -${adv.jointBcraPact.rateCutBonusTna}pp)`
                      : adv.jointBcraPact.breachedLastTurn
                        ? 'INCUMPLIDO (+10pp)'
                        : '3t · -8pp TNA'}
                  </span>
                </div>
                <div className="text-[9.5px] text-slate-400 mt-0.5">
                  Sostener superávit primario garantiza baja de tasas; romperlo dispara suba halcón.
                </div>
              </button>

              <div className="grid grid-cols-3 gap-1">
                <button
                  type="button"
                  disabled={disabled}
                  data-testid="btn-coord-rate-cut"
                  onClick={() => onHaciendaBcraNegotiation('rate-cut')}
                  className="px-1.5 py-1.5 rounded bg-[#141C2B] hover:bg-[#1B263A] disabled:opacity-50 border border-[#2A3750] text-[10px] font-medium text-sky-300 text-center cursor-pointer"
                >
                  Baja -10pp
                </button>
                <button
                  type="button"
                  disabled={disabled}
                  data-testid="btn-coord-buyback-letras"
                  onClick={() => onHaciendaBcraNegotiation('buyback-letras-intransferibles')}
                  className="px-1.5 py-1.5 rounded bg-[#141C2B] hover:bg-[#1B263A] disabled:opacity-50 border border-[#2A3750] text-[10px] font-medium text-amber-300 text-center cursor-pointer"
                  title={`Stock Letras Intransferibles: ${formatUsdM(letrasUsdM)}`}
                >
                  Letras ({Math.round(letrasUsdM / 1000)}B)
                </button>
                <button
                  type="button"
                  disabled={disabled}
                  data-testid="btn-coord-emergency"
                  onClick={() => onHaciendaBcraNegotiation('emergency-advance')}
                  className="px-1.5 py-1.5 rounded bg-[#1D1418] hover:bg-[#291A20] disabled:opacity-50 border border-red-500/35 text-[10px] font-medium text-red-300 text-center cursor-pointer"
                >
                  Adelanto
                </button>
              </div>
            </div>

            {/* Pacto Fiscal con Bloques Regionales */}
            <div className="p-2.5 rounded bg-[#0A0E16] border border-[#1B2333] space-y-2">
              <div className="flex items-center justify-between text-[10.5px]">
                <span className="font-semibold text-slate-200 inline-flex items-center gap-1.5">
                  <Handshake className="w-3.5 h-3.5 text-amber-400" />
                  <span>Pactos Fiscales Regionales</span>
                </span>
                <span className="font-mono text-[9.5px] text-emerald-300">
                  {activeRegionalCount}/3 · {activeRegionalCount >= 2 ? '0 Cuasi-mon.' : 'Votos+'}
                </span>
              </div>
              <div className="space-y-1.5">
                {REGIONAL_BLOC_LIST.map((bloc) => {
                  const st = adv.regionalPacts.find((p) => p.id === bloc.id);
                  const active = Boolean(st?.active);
                  return (
                    <button
                      key={bloc.id}
                      type="button"
                      disabled={disabled || !onSignRegionalPact || active}
                      data-testid={`btn-regional-pact-${bloc.id}`}
                      onClick={() => onSignRegionalPact?.(bloc.id)}
                      className={`w-full px-2.5 py-1.5 rounded border text-left transition-colors ${
                        active
                          ? 'bg-emerald-950/35 border-emerald-500/45 text-emerald-200 cursor-default'
                          : 'bg-[#121824] hover:bg-[#192233] border-[#253045] text-slate-200 cursor-pointer'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[10.5px]">
                        <div className="min-w-0">
                          <div className="font-semibold truncate">{bloc.name}</div>
                          <div className="text-[9.5px] text-slate-400 truncate">
                            {bloc.provincesLabel}
                          </div>
                        </div>
                        <span className="font-mono text-[9.5px] font-semibold text-amber-300 whitespace-nowrap shrink-0">
                          {active ? 'FIRMADO' : `+${bloc.congressVotesBonusPct}% votos`}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Vía Legislativa (DNU vs Proyecto de Ley) + ATN + Reconducción */}
            <div className="p-2.5 rounded bg-[#0A0E16] border border-[#1B2333] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <Gavel className="w-3.5 h-3.5 text-sky-400" aria-hidden="true" />
                  <span className="text-xs font-semibold text-slate-100">
                    Congreso: Vía DNU vs. Ley
                  </span>
                </div>
                <span className="font-mono text-[10px] text-slate-300">Votos {congressSupport}%</span>
              </div>

              {/* DNU vs Ley toggle */}
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  disabled={disabled}
                  data-testid="btn-track-dnu"
                  onClick={() => onMinisterPolicyChange({ legislativeTrack: 'dnu' })}
                  className={`px-2 py-1.5 rounded border text-left text-[10px] transition-colors cursor-pointer ${
                    legTrack === 'dnu'
                      ? 'bg-amber-950/55 border-amber-400 text-amber-200 font-semibold'
                      : 'bg-[#121824] border-[#253045] text-slate-400 hover:text-slate-100'
                  }`}
                >
                  <div>DNU / Fac. Delegadas</div>
                  <div className="text-[9px] font-normal opacity-80">Inmediato · Riesgo &lt;45%</div>
                </button>
                <button
                  type="button"
                  disabled={disabled}
                  data-testid="btn-track-ley"
                  onClick={() => onMinisterPolicyChange({ legislativeTrack: 'ley' })}
                  className={`px-2 py-1.5 rounded border text-left text-[10px] transition-colors cursor-pointer ${
                    legTrack === 'ley'
                      ? 'bg-sky-950/55 border-sky-400 text-sky-200 font-semibold'
                      : 'bg-[#121824] border-[#253045] text-slate-400 hover:text-slate-100'
                  }`}
                >
                  <div>Proyecto de Ley</div>
                  <div className="text-[9px] font-normal opacity-80">2-3t · -80pb Seg. Jur.</div>
                </button>
              </div>

              <label className="block space-y-0.5">
                <div className="flex items-center justify-between text-[10.5px]">
                  <span className="text-slate-300">ATN a Gobernadores</span>
                  <span className="font-mono tabular-nums font-semibold text-amber-300">
                    ${mPolicy.atnAllocationBnArs} MM
                  </span>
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
                  className="w-full accent-amber-500 h-1 bg-[#1B2435] rounded cursor-pointer"
                />
              </label>

              <button
                type="button"
                disabled={disabled}
                data-testid="btn-toggle-governor-works"
                aria-pressed={mPolicy.governorWorksCompact}
                onClick={() =>
                  onMinisterPolicyChange({
                    governorWorksCompact: !mPolicy.governorWorksCompact,
                  })
                }
                className={`w-full px-2 py-1 rounded border text-[10.5px] font-medium flex items-center justify-between cursor-pointer ${
                  mPolicy.governorWorksCompact
                    ? 'bg-amber-950/50 border-amber-400/60 text-amber-200'
                    : 'bg-[#121824] border-[#253045] text-slate-300'
                }`}
              >
                <span>Convenio Obras Gobernadores</span>
                <span className="font-mono text-[9.5px]">
                  {mPolicy.governorWorksCompact ? 'ACTIVO' : 'INACTIVO'}
                </span>
              </button>

              {/* 3 Laws */}
              <div className="space-y-1.5 pt-1">
                {MINISTER_LEGISLATIVE_PROPOSAL_LIST.map((law) => {
                  const isPassed = mState.passedLaws.includes(law.id);
                  const isDnu = adv.dnuActiveLaws.includes(law.id);
                  const pendingBill = adv.pendingBills.find((b) => b.proposalId === law.id);
                  return (
                    <button
                      key={law.id}
                      type="button"
                      disabled={disabled || isPassed || Boolean(pendingBill)}
                      data-testid={`btn-pass-law-${law.id}`}
                      onClick={() => onMinisterLegislativeVote(law.id, legTrack)}
                      className={`w-full p-2 rounded border text-left transition-colors ${
                        isPassed
                          ? isDnu
                            ? 'bg-amber-950/35 border-amber-500/45 text-amber-200 cursor-default'
                            : 'bg-emerald-950/35 border-emerald-500/45 text-emerald-200 cursor-default'
                          : pendingBill
                            ? 'bg-sky-950/35 border-sky-500/45 text-sky-200 cursor-default'
                            : 'bg-[#121B2B] hover:bg-[#19253B] border-[#25324A] text-slate-100 cursor-pointer'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[10.5px]">
                        <span className="font-semibold inline-flex items-center gap-1.5">
                          {isPassed ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                          ) : pendingBill ? (
                            <Clock className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                          ) : (
                            <ScrollText className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                          )}
                          <span>{law.shortLabel}</span>
                        </span>
                        <span className="font-mono text-[9.5px] whitespace-nowrap">
                          {isPassed
                            ? isDnu
                              ? 'DNU VIGENTE'
                              : 'LEY SANCIONADA'
                            : pendingBill
                              ? `Trámite (${pendingBill.turnsRemaining}t)`
                              : legTrack === 'dnu'
                                ? 'Emitir DNU'
                                : `Ley ≥${law.minCongressSupportPct}%`}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Reconducción Presupuestaria */}
              <button
                type="button"
                disabled={
                  disabled ||
                  !onToggleBudgetReconduction ||
                  mState.passedLaws.includes('presupuesto-equilibrado') ||
                  (!adv.budgetRejectedByCongress && !adv.budgetReconductionActive)
                }
                data-testid="btn-budget-reconduction"
                onClick={onToggleBudgetReconduction}
                className={`w-full px-2.5 py-1.5 rounded border text-left text-[10.5px] transition-colors ${
                  adv.budgetReconductionActive
                    ? 'bg-amber-950/50 border-amber-400 text-amber-200 cursor-pointer'
                    : adv.budgetRejectedByCongress
                      ? 'bg-[#151D2E] hover:bg-[#1C273D] border-amber-500/45 text-slate-200 cursor-pointer'
                      : 'bg-[#101520] border-[#1E2636] text-slate-500 opacity-75 cursor-not-allowed'
                }`}
              >
                <div className="flex items-center justify-between font-semibold">
                  <span>Reconducción Presupuestaria</span>
                  <span className="font-mono text-[9.5px]">
                    {adv.budgetReconductionActive
                      ? 'ACTIVA (-$0,28B/m)'
                      : adv.budgetRejectedByCongress
                        ? 'HABILITADA'
                        : 'Si rechazan Presup.'}
                  </span>
                </div>
              </button>
            </div>

            {/* Social / Wage Risk Summary */}
            <div className="p-2 rounded bg-[#0A0E16] border border-[#1B2333] grid grid-cols-2 gap-2 font-mono tabular-nums text-[10px]">
              <div>
                <div className="text-slate-500">Salario Real</div>
                <div
                  className={
                    mState.realWageIndex < 85
                      ? 'text-red-400 font-semibold'
                      : 'text-slate-200 font-semibold'
                  }
                >
                  {formatNumber(mState.realWageIndex, 1)} pts
                </div>
              </div>
              <div>
                <div className="text-slate-500">Tensión Social</div>
                <div
                  className={
                    mState.socialUnrestPct >= 75
                      ? 'text-red-400 font-semibold'
                      : 'text-amber-300 font-semibold'
                  }
                >
                  {mState.socialUnrestPct}%
                </div>
              </div>
            </div>

            {mState.socialUnrestPct >= 80 && (
              <div className="p-2 rounded bg-red-950/50 border border-red-500/50 text-[10.5px] text-red-200 flex items-start gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-red-400 shrink-0 mt-0.5" />
                <span>
                  Alerta de Paro General / Estallido Social: activá Tarifa Social Focalizada o
                  reforzá gasto social.
                </span>
              </div>
            )}
          </section>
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
              Modo Ejecutivo: activá Técnico Full para ajustar retenciones por complejo y pesos
              LECAP/BONCER/DL.
            </span>
          </div>
        )}
      </div>
    </aside>
  );
}
