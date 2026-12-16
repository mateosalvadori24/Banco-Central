import { useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Banknote,
  CheckCircle2,
  Clock,
  Coins,
  Factory,
  Flame,
  FlaskConical,
  Gavel,
  Handshake,
  Scale,
  ScrollText,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Users,
  Zap,
} from 'lucide-react';
import {
  MINISTER_LEGISLATIVE_PROPOSAL_LIST,
  normalizeEconomyMinisterPolicy,
  normalizeMinisterModeState,
} from '../engine/aiCounterpart';
import {
  DEREGULATION_LIST,
  REGIONAL_BLOC_LIST,
  RIGI_PROJECT_LIST,
  computeAuctionLiveMetrics,
  computeRegionalFiscalBoard,
  computeTaxMatrixEffects,
  computeWeightedRetentionsPct,
  normalizeDifferentiatedRetentions,
  normalizeDisaggregatedTaxMatrix,
  normalizeMinisterAdvancedState,
  normalizeTariffSegments,
} from '../engine/etapa10MinisterEngine';
import {
  normalizeCompetitionPolicyMode,
  normalizeEnergyInfrastructureState,
  normalizePensionMobilityFormula,
  normalizeProductiveCreditLineMode,
  normalizeSmvmUpdateMode,
  normalizeWageBargainingMode,
} from '../engine/jurisdictionEngine';
import { SANDBOX_SHOCK_PRESETS } from '../engine/macroEngine';
import type {
  BoardComplexityMode,
  CompetitionPolicyMode,
  DeregulationPackageId,
  DifferentiatedRetentions,
  DisaggregatedTaxMatrix,
  DistortiveTaxCutLevel,
  EconomyMinisterPolicy,
  FgsMarketSupportMode,
  GameMode,
  GananciasSalariosMode,
  IvaRebateMode,
  LegislativeTrackMode,
  MacroSnapshot,
  MinisterLegislativeProposalId,
  PensionMobilityFormula,
  PolicyDecision,
  ProductiveCreditLineMode,
  RegionalBlocId,
  RigiProjectId,
  SandboxShockId,
  SmvmUpdateMode,
  TariffSegmentationMode,
  TariffSegmentsCoverage,
  WageBargainingHomologationMode,
} from '../simulation/types';
import { formatNumber, formatSignedDelta, formatUsdM } from '../utils/formatters';

type MinisterSubTab = 'hacienda' | 'finanzas' | 'energia' | 'comercio' | 'trabajo' | 'federal';

interface EconomyMinisterControlsPanelProps {
  current: MacroSnapshot;
  projectedNext: MacroSnapshot;
  policy: PolicyDecision;
  gameMode: GameMode;
  boardMode: BoardComplexityMode;
  disabled: boolean;
  onMinisterPolicyChange: (patch: Partial<EconomyMinisterPolicy>) => void;
  onMinisterLegislativeVote: (
    proposalId: MinisterLegislativeProposalId,
    track?: LegislativeTrackMode
  ) => void;
  // Etapa 10 & Secretarías operational callbacks
  onLaunchExportWindow?: () => void;
  onLaunchTaxMoratoria?: () => void;
  onLaunchBlanqueo?: () => void;
  onApproveRigiProject?: (projectId: RigiProjectId) => void;
  onEnactDeregulation?: (packageId: DeregulationPackageId, track: LegislativeTrackMode) => void;
  onSignRegionalPact?: (blocId: RegionalBlocId) => void;
  onToggleBudgetReconduction?: () => void;
  onSettleCammesaDebt?: (method: 'cash' | 'bond') => void;
  onLaunchEnergyPlan?: () => void;
  onOpenAccountsDebtTab?: () => void;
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

const SUB_TABS: Array<{ id: MinisterSubTab; label: string; shortHint: string }> = [
  { id: 'hacienda', label: 'Hacienda', shortHint: 'ARCA y 6 Impuestos' },
  { id: 'finanzas', label: 'Finanzas', shortHint: 'Licitaciones y Deuda' },
  { id: 'energia', label: 'Energía', shortHint: 'Tarifas, CAMMESA y Plan Gas' },
  { id: 'comercio', label: 'Comercio', shortHint: 'Retenciones, RIGI y Desregulación' },
  { id: 'trabajo', label: 'Trabajo', shortHint: 'Paritarias, SMVM y ANSES' },
  { id: 'federal', label: 'Provincias', shortHint: '5 Bloques y Congreso' },
];

export function EconomyMinisterControlsPanel({
  current,
  projectedNext,
  policy,
  gameMode,
  boardMode,
  disabled,
  onMinisterPolicyChange,
  onMinisterLegislativeVote,
  onLaunchExportWindow,
  onLaunchTaxMoratoria,
  onLaunchBlanqueo,
  onApproveRigiProject,
  onEnactDeregulation,
  onSignRegionalPact,
  onToggleBudgetReconduction,
  onSettleCammesaDebt,
  onLaunchEnergyPlan,
  onOpenAccountsDebtTab,
  onInjectSandboxShock,
  lastSandboxNotice,
}: EconomyMinisterControlsPanelProps) {
  const [activeSubTab, setActiveSubTab] = useState<MinisterSubTab>('hacienda');

  const mPolicy = normalizeEconomyMinisterPolicy(policy.ministerPolicy);
  const diffRet = normalizeDifferentiatedRetentions(mPolicy.differentiatedRetentions);
  const taxMatrix = normalizeDisaggregatedTaxMatrix(mPolicy.taxMatrix);
  const tariffSegs = normalizeTariffSegments(mPolicy.tariffSegments);
  const mState = normalizeMinisterModeState(current.ministerModeState);
  const adv = normalizeMinisterAdvancedState(mState.advanced);
  const energyState = normalizeEnergyInfrastructureState(adv.energyInfrastructure);
  const projMState = normalizeMinisterModeState(
    projectedNext.ministerModeState,
    mState.aiBcraProfile
  );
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
  const legTrack: LegislativeTrackMode = mPolicy.legislativeTrack ?? 'ley';
  const fgsMode: FgsMarketSupportMode = mPolicy.fgsMarketSupportMode ?? 'none';
  const tariffSeg: TariffSegmentationMode =
    mPolicy.tariffSegmentationMode ?? 'tarifa-social-focalizada';
  const payrollCutLevel: DistortiveTaxCutLevel = mPolicy.payrollChequeCutLevel ?? 0;
  const competitionMode = normalizeCompetitionPolicyMode(mPolicy.competitionPolicyMode);
  const productiveCredit = normalizeProductiveCreditLineMode(mPolicy.productiveCreditLineMode);
  const pensionFormula = normalizePensionMobilityFormula(mPolicy.pensionMobilityFormula);
  const smvmMode = normalizeSmvmUpdateMode(mPolicy.smvmUpdateMode);
  const wageMode = normalizeWageBargainingMode(mPolicy.wageBargainingMode);

  const taxFx = computeTaxMatrixEffects(current, mPolicy, adv.informalityPct ?? 38.5);
  const auctionMetrics = computeAuctionLiveMetrics(current, mPolicy, projectedNext);
  const regionalBoard = computeRegionalFiscalBoard(current, mPolicy);

  const activeRigiUsdM = adv.rigiProjects.reduce((acc, p) => {
    if (p.status !== 'active') return acc;
    const spec = RIGI_PROJECT_LIST.find((s) => s.id === p.id);
    return acc + (spec?.monthlyUsdInflowM ?? 0);
  }, 0);
  const activeRegionalCount = adv.regionalPacts.filter((p) => p.active).length;

  const latestBannerNotice =
    adv.lastAdvancedNotice || mState.lastCoordinationNotice || mState.lastLegislativeNotice;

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

  const handleTaxMatrixChange = <K extends keyof DisaggregatedTaxMatrix>(
    key: K,
    value: DisaggregatedTaxMatrix[K]
  ) => {
    onMinisterPolicyChange({
      taxMatrix: {
        ...taxMatrix,
        [key]: value,
      },
    });
  };

  const handleTariffSegmentChange = (key: keyof TariffSegmentsCoverage, value: number) => {
    onMinisterPolicyChange({
      tariffSegments: {
        ...tariffSegs,
        [key]: value,
      },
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
      aria-label="Secretarías del Ministerio de Economía"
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
              6 Secretarías · ARCA, Finanzas, Energía y Real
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

      {/* 6 Secretariats Grid Sub-tabs (2x3 for crisp readability) */}
      <div
        data-testid="minister-subtabs"
        role="tablist"
        aria-label="Secretarías del Palacio de Hacienda"
        className="grid grid-cols-3 border-b border-[#1E2636] bg-[#0B0F17]"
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
              title={tab.shortHint}
              className={`px-1.5 py-2 text-[10.5px] font-semibold border-b-2 border-r border-r-[#151D2B] transition-colors cursor-pointer truncate ${
                isActive
                  ? 'border-b-emerald-400 text-emerald-300 bg-[#121A28]'
                  : 'border-b-transparent text-slate-400 hover:text-slate-200 hover:bg-[#101622]'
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
            SECRETARÍA 1: HACIENDA E IMPUESTOS (ARCA — 6 Impuestos Internos + Caja)
        ================================================================ */}
        {activeSubTab === 'hacienda' && (
          <section data-testid="minister-fiscal-panel" className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Coins className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                <h3 className="text-xs font-semibold text-slate-100">
                  Hacienda e Ingresos (ARCA)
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

            {/* Curva de Laffer e Informalidad en Tiempo Real */}
            <div
              data-testid="laffer-informality-gauge"
              className={`p-2.5 rounded border space-y-1.5 ${
                taxFx.lafferErosionTrn > 0.1
                  ? 'bg-amber-950/25 border-amber-500/45'
                  : 'bg-[#0A0E16] border-[#1B2333]'
              }`}
            >
              <div className="flex items-center justify-between text-[10px] font-mono">
                <span className="uppercase tracking-wider text-slate-400">
                  Curva de Laffer &amp; Economía Informal
                </span>
                <span
                  className={`font-semibold ${
                    (adv.informalityPct ?? 38.5) >= 42
                      ? 'text-red-400'
                      : (adv.informalityPct ?? 38.5) <= 35
                        ? 'text-emerald-400'
                        : 'text-amber-300'
                  }`}
                >
                  {formatNumber(adv.informalityPct ?? 38.5, 1)}% informal
                </span>
              </div>
              <div className="h-1.5 w-full rounded-xs bg-[#182030] overflow-hidden">
                <div
                  className={`h-full transition-all duration-300 ${
                    taxFx.effectivePressureIdx > 106
                      ? 'bg-red-500'
                      : taxFx.effectivePressureIdx < 95
                        ? 'bg-emerald-500'
                        : 'bg-sky-500'
                  }`}
                  style={{
                    width: `${Math.min(100, Math.max(15, ((taxFx.effectivePressureIdx - 65) / 80) * 100))}%`,
                  }}
                />
              </div>
              <div className="flex items-center justify-between font-mono text-[9.5px] text-slate-400">
                <span>Presión Efectiva: {taxFx.effectivePressureIdx} pts</span>
                <span
                  className={
                    taxFx.lafferErosionTrn > 0
                      ? 'text-red-300 font-semibold'
                      : taxFx.netTaxDeltaTrn >= 0
                        ? 'text-emerald-300'
                        : 'text-slate-300'
                  }
                >
                  {taxFx.lafferErosionTrn > 0
                    ? `Erosión Laffer: -$${formatNumber(taxFx.lafferErosionTrn, 2)} B`
                    : `Neto ARCA: ${taxFx.netTaxDeltaTrn >= 0 ? '+' : ''}$${formatNumber(taxFx.netTaxDeltaTrn, 2)} B`}
                </span>
              </div>
            </div>

            {/* 6 Impuestos Internos ARCA */}
            <div className="space-y-2 p-2.5 rounded bg-[#0A0E16] border border-[#1B2333]">
              <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-slate-400">
                <span>
                  {isExecutive
                    ? 'Impuestos Internos (Modo Ejecutivo)'
                    : '6 Impuestos Internos (ARCA)'}
                </span>
                <span className="text-sky-300">IVA {taxMatrix.ivaGeneralPct}%</span>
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

              <label className="block space-y-0.5 pt-1 border-t border-[#161E2C]">
                <div className="flex justify-between text-[10.5px]">
                  <span className="text-slate-300">Presión Tributaria Base ARCA</span>
                  <span className="font-mono text-slate-200 font-semibold">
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
                    onMinisterPolicyChange({
                      domesticTaxPressurePct: Number(e.target.value),
                    })
                  }
                  className="w-full accent-emerald-500 h-1.5 bg-[#1B2435] rounded cursor-pointer"
                />
              </label>

              {/* 6 Internal Taxes Matrix (Technical Full Mode) */}
              {!isExecutive && (
                <div
                  data-testid="arca-8-tax-matrix"
                  className="space-y-2 pt-2 border-t border-[#182030]"
                >
                  {/* 1. IVA General + Canasta */}
                  <div className="space-y-1.5">
                    <label className="block space-y-0.5">
                      <div className="flex justify-between text-[10px]">
                        <span className="text-slate-300">1. IVA Alícuota General</span>
                        <span className="font-mono text-sky-300 font-semibold">
                          {taxMatrix.ivaGeneralPct}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={15}
                        max={24}
                        step={1}
                        disabled={disabled}
                        data-testid="slider-tax-iva-general"
                        value={taxMatrix.ivaGeneralPct}
                        onChange={(e) =>
                          handleTaxMatrixChange('ivaGeneralPct', Number(e.target.value))
                        }
                        className="w-full accent-sky-500 h-1 bg-[#1B2435] rounded cursor-pointer"
                      />
                    </label>
                    <div className="flex items-center justify-between gap-1 text-[10px]">
                      <span className="text-slate-400">Canasta Básica:</span>
                      <div className="grid grid-cols-3 gap-1 w-40">
                        {([0, 10.5, 21] as Array<0 | 10.5 | 21>).map((rate) => (
                          <button
                            key={rate}
                            type="button"
                            disabled={disabled}
                            onClick={() => handleTaxMatrixChange('ivaCanastaBasicaPct', rate)}
                            className={`py-0.5 rounded font-mono text-[9.5px] border cursor-pointer ${
                              taxMatrix.ivaCanastaBasicaPct === rate
                                ? 'bg-sky-950/60 border-sky-400 text-sky-200'
                                : 'bg-[#121824] border-[#253045] text-slate-400'
                            }`}
                          >
                            {rate}%
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* 2. Ganancias Salarios + Sociedades */}
                  <div className="space-y-1 pt-1 border-t border-[#161E2C]">
                    <div className="flex items-center justify-between gap-1 text-[10px]">
                      <span className="text-slate-300">2. Ganancias 4ta Cat.:</span>
                      <div className="grid grid-cols-3 gap-1 w-44">
                        {(
                          [
                            { id: 'exento-alto', label: 'Exento' },
                            { id: 'cuarta-categoria', label: 'MNI Med' },
                            { id: 'progresivo-ampliado', label: 'Pleno' },
                          ] as Array<{ id: GananciasSalariosMode; label: string }>
                        ).map((g) => (
                          <button
                            key={g.id}
                            type="button"
                            disabled={disabled}
                            onClick={() => handleTaxMatrixChange('gananciasSalariosMode', g.id)}
                            className={`py-0.5 rounded font-mono text-[9.5px] border cursor-pointer ${
                              taxMatrix.gananciasSalariosMode === g.id
                                ? 'bg-amber-950/60 border-amber-400 text-amber-200'
                                : 'bg-[#121824] border-[#253045] text-slate-400'
                            }`}
                          >
                            {g.label}
                          </button>
                        ))}
                      </div>
                    </div>
                    <label className="block space-y-0.5">
                      <div className="flex justify-between text-[10px]">
                        <span className="text-slate-400">Ganancias Sociedades</span>
                        <span className="font-mono text-amber-300">
                          {taxMatrix.gananciasSociedadesPct}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={25}
                        max={38}
                        step={1}
                        disabled={disabled}
                        value={taxMatrix.gananciasSociedadesPct}
                        onChange={(e) =>
                          handleTaxMatrixChange('gananciasSociedadesPct', Number(e.target.value))
                        }
                        className="w-full accent-amber-500 h-1 bg-[#1B2435] rounded cursor-pointer"
                      />
                    </label>
                  </div>

                  {/* 3-6. Cheque, Bienes Personales, Combustibles ICL, Patronales */}
                  <div className="grid grid-cols-2 gap-2 pt-1 border-t border-[#161E2C]">
                    <label className="block space-y-0.5">
                      <div className="flex justify-between text-[9.5px]">
                        <span className="text-slate-400">3. Imp. Cheque</span>
                        <span className="font-mono text-emerald-300">
                          {formatNumber(taxMatrix.chequeTaxPct, 1)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={1.5}
                        step={0.1}
                        disabled={disabled || payrollCutLevel > 0}
                        value={taxMatrix.chequeTaxPct}
                        onChange={(e) =>
                          handleTaxMatrixChange('chequeTaxPct', Number(e.target.value))
                        }
                        className="w-full accent-emerald-500 h-1 bg-[#1B2435] rounded cursor-pointer disabled:opacity-45"
                      />
                    </label>
                    <label className="block space-y-0.5">
                      <div className="flex justify-between text-[9.5px]">
                        <span className="text-slate-400">4. Bienes Pers.</span>
                        <span className="font-mono text-sky-300">
                          {formatNumber(taxMatrix.bienesPersonalesPct, 2)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0.25}
                        max={2.25}
                        step={0.25}
                        disabled={disabled}
                        value={taxMatrix.bienesPersonalesPct}
                        onChange={(e) =>
                          handleTaxMatrixChange('bienesPersonalesPct', Number(e.target.value))
                        }
                        className="w-full accent-sky-500 h-1 bg-[#1B2435] rounded cursor-pointer"
                      />
                    </label>
                    <label className="block space-y-0.5">
                      <div className="flex justify-between text-[9.5px]">
                        <span className="text-slate-400">5. Combust. ICL</span>
                        <span className="font-mono text-amber-300">
                          {taxMatrix.combustiblesTaxPct}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={130}
                        step={10}
                        disabled={disabled}
                        value={taxMatrix.combustiblesTaxPct}
                        onChange={(e) =>
                          handleTaxMatrixChange('combustiblesTaxPct', Number(e.target.value))
                        }
                        className="w-full accent-amber-500 h-1 bg-[#1B2435] rounded cursor-pointer"
                      />
                    </label>
                    <label className="block space-y-0.5">
                      <div className="flex justify-between text-[9.5px]">
                        <span className="text-slate-400">6. Patronales</span>
                        <span className="font-mono text-rose-300">
                          {taxMatrix.patronalesPct}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={12}
                        max={28}
                        step={1}
                        disabled={disabled || payrollCutLevel > 0}
                        value={taxMatrix.patronalesPct}
                        onChange={(e) =>
                          handleTaxMatrixChange('patronalesPct', Number(e.target.value))
                        }
                        className="w-full accent-rose-500 h-1 bg-[#1B2435] rounded cursor-pointer disabled:opacity-45"
                      />
                    </label>
                  </div>
                </div>
              )}
            </div>

            {/* Herramientas de Caja ARCA: Moratoria, Blanqueo y Reintegro de IVA */}
            <div className="space-y-2 p-2.5 rounded bg-[#0A0E16] border border-[#1B2333]">
              <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                Herramientas de Caja ARCA
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  disabled={disabled || !onLaunchTaxMoratoria || adv.moratoriaCooldownTurns > 0}
                  data-testid="btn-launch-moratoria"
                  onClick={onLaunchTaxMoratoria}
                  className="px-2 py-1.5 rounded bg-[#121B2B] hover:bg-[#19263D] disabled:opacity-55 border border-amber-500/40 text-left transition-colors cursor-pointer"
                >
                  <div className="text-[10.5px] font-semibold text-amber-300">
                    Moratoria ARCA{' '}
                    {adv.moratoriaTotalCount > 0 ? `(#${adv.moratoriaTotalCount})` : ''}
                  </div>
                  <div className="text-[9px] font-mono text-slate-400 mt-0.5">
                    {adv.moratoriaCooldownTurns > 0
                      ? `Espera ${adv.moratoriaCooldownTurns}t`
                      : adv.moratoriaStructuralDragTrn > 0
                        ? `Erosión -$${formatNumber(adv.moratoriaStructuralDragTrn, 2)}B`
                        : 'Caja rápida + PyME'}
                  </div>
                </button>

                <button
                  type="button"
                  disabled={disabled || !onLaunchBlanqueo || (adv.blanqueoCooldownTurns ?? 0) > 0}
                  data-testid="btn-launch-blanqueo"
                  onClick={onLaunchBlanqueo}
                  className="px-2 py-1.5 rounded bg-[#121B2B] hover:bg-[#19263D] disabled:opacity-55 border border-sky-500/40 text-left transition-colors cursor-pointer"
                >
                  <div className="text-[10.5px] font-semibold text-sky-300">
                    Blanqueo Capitales
                  </div>
                  <div className="text-[9px] font-mono text-slate-400 mt-0.5">
                    {(adv.blanqueoCooldownTurns ?? 0) > 0
                      ? `Espera ${adv.blanqueoCooldownTurns}t`
                      : '+USD 950M · +$0,32B'}
                  </div>
                </button>
              </div>

              <div className="pt-1 border-t border-[#161E2C] space-y-1">
                <div className="flex items-center justify-between text-[10px]">
                  <span className="text-slate-300">Reintegro de IVA Focalizado</span>
                  <span className="font-mono text-emerald-300">
                    {taxMatrix.ivaRebateMode === 'none'
                      ? 'Inactivo'
                      : taxMatrix.ivaRebateMode === 'canasta-basica'
                        ? 'Canasta Básica'
                        : 'PyME Export.'}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1">
                  {(
                    [
                      { id: 'none', label: 'Sin Uso' },
                      { id: 'canasta-basica', label: 'Canasta' },
                      { id: 'pyme-export', label: 'PyME Exp.' },
                    ] as Array<{ id: IvaRebateMode; label: string }>
                  ).map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      disabled={disabled}
                      data-testid={`btn-iva-rebate-${r.id}`}
                      onClick={() => handleTaxMatrixChange('ivaRebateMode', r.id)}
                      className={`py-1 rounded font-mono text-[9.5px] border cursor-pointer ${
                        taxMatrix.ivaRebateMode === r.id
                          ? 'bg-emerald-950/60 border-emerald-400 text-emerald-200 font-semibold'
                          : 'bg-[#121824] border-[#253045] text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {r.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </section>
        )}

        {/* ================================================================
            SECRETARÍA 2: FINANZAS (Accesos Rápidos + Enlace a Cuentas y Deuda)
        ================================================================ */}
        {activeSubTab === 'finanzas' && (
          <section data-testid="minister-debt-panel" className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Banknote className="w-3.5 h-3.5 text-sky-400" aria-hidden="true" />
                <h3 className="text-xs font-semibold text-slate-100">
                  Finanzas y Licitaciones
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

            {/* Licitaciones Primarias Multi-Instrumento + Telemetría */}
            <div className="p-2.5 rounded bg-[#0A0E16] border border-[#1B2333] space-y-2">
              <div
                data-testid="auction-live-metrics"
                className="grid grid-cols-3 gap-1 pb-2 border-b border-[#182030] font-mono tabular-nums text-[10px]"
              >
                <div>
                  <div className="text-[8.5px] text-slate-500">Tasa Corte</div>
                  <div className="font-semibold text-amber-300">
                    {formatNumber(auctionMetrics.cutOffTnaPct, 1)}% TNA
                  </div>
                </div>
                <div>
                  <div className="text-[8.5px] text-slate-500">Rollover Est.</div>
                  <div
                    className={`font-semibold ${
                      auctionMetrics.expectedRolloverPct >= 100
                        ? 'text-emerald-400'
                        : 'text-amber-300'
                    }`}
                  >
                    {formatNumber(auctionMetrics.expectedRolloverPct, 0)}%
                  </div>
                </div>
                <div>
                  <div className="text-[8.5px] text-slate-500">Costo Fut. PBI</div>
                  <div className="font-semibold text-sky-300">
                    {formatNumber(auctionMetrics.futureFinancialCostPctGdp, 2)}%
                  </div>
                </div>
              </div>

              <label className="block space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-slate-300">Tasa de Corte Licitación (vs Pases)</span>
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
                <span className="text-slate-400 font-mono uppercase">
                  Mix LECAP / BONCER / Duales
                </span>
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
                        BONCER (CER) · Dollar-Linked {mPolicy.dollarLinkedSharePct}%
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

            {/* Acceso Directo a Cuentas y Deuda */}
            <div className="p-2.5 rounded bg-[#0A0E16] border border-sky-500/35 space-y-2">
              <div className="text-[10.5px] text-slate-300 leading-snug">
                Operá la Curva de Vencimientos a 24M, Canjes Voluntarios, Compra de USD, Recompra Soberana y Emisión Ley NY desde la vista central.
              </div>
              <button
                type="button"
                data-testid="btn-open-accounts-debt-tab"
                disabled={!onOpenAccountsDebtTab}
                onClick={() => onOpenAccountsDebtTab?.()}
                className="w-full py-2 px-3 rounded bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/55 text-xs font-semibold text-sky-100 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <span>Abrir Perfil Completo en Cuentas y Deuda</span>
                <ArrowUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              </button>
            </div>
          </section>
        )}

        {/* ================================================================
            SECRETARÍA 3: ENERGÍA, MINERÍA E INFRAESTRUCTURA (Tarifas, CAMMESA, Plan Gas)
        ================================================================ */}
        {activeSubTab === 'energia' && (
          <section data-testid="minister-rigi-panel" className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Flame className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
                <h3 className="text-xs font-semibold text-slate-100">
                  Energía, CAMMESA y Plan Gas
                </h3>
              </div>
              <span className="font-mono text-[10px] font-semibold text-amber-300">
                Sub. {mPolicy.economicSubsidiesPct}%
              </span>
            </div>

            {/* Subsidios y Segmentación Tarifaria (N1/N2/N3/Industria) */}
            <div className="space-y-2 p-2.5 rounded bg-[#0A0E16] border border-[#1B2333]">
              <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                Segmentación Tarifaria (N1/N2/N3/Industria)
              </div>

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
                  <div>Tarifa Social Focal.</div>
                  <div className="text-[8.5px] opacity-80">Cuida N2 y conflictividad</div>
                </button>
                <button
                  type="button"
                  disabled={disabled}
                  data-testid="btn-tariff-topes"
                  onClick={() =>
                    onMinisterPolicyChange({ tariffSegmentationMode: 'topes-consumo-subsidiado' })
                  }
                  className={`px-2 py-1.5 rounded border text-left text-[10px] transition-colors cursor-pointer ${
                    tariffSeg === 'topes-consumo-subsidiado'
                      ? 'bg-sky-950/55 border-sky-400 text-sky-200 font-semibold'
                      : 'bg-[#121824] border-[#253045] text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <div>Topes de Consumo</div>
                  <div className="text-[8.5px] opacity-80">Subsidio hasta bloque kWh</div>
                </button>
                <button
                  type="button"
                  disabled={disabled}
                  data-testid="btn-tariff-ipc"
                  onClick={() =>
                    onMinisterPolicyChange({ tariffSegmentationMode: 'actualizacion-ipc' })
                  }
                  className={`px-2 py-1.5 rounded border text-left text-[10px] transition-colors cursor-pointer ${
                    tariffSeg === 'actualizacion-ipc'
                      ? 'bg-sky-950/55 border-sky-400 text-sky-200 font-semibold'
                      : 'bg-[#121824] border-[#253045] text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <div>Actualización IPC</div>
                  <div className="text-[8.5px] opacity-80">Sana CAMMESA sin atraso</div>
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
                  <div className="text-[8.5px] opacity-80">Máx. ahorro (+IPC)</div>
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

              {!isExecutive && (
                <div className="grid grid-cols-2 gap-2 pt-1.5 border-t border-[#182030]">
                  {(
                    [
                      { key: 'n1Pct', label: 'N1 Altos', color: 'text-amber-300', accent: 'accent-amber-500' },
                      { key: 'n2Pct', label: 'N2 Bajos', color: 'text-emerald-300', accent: 'accent-emerald-500' },
                      { key: 'n3Pct', label: 'N3 Medios', color: 'text-sky-300', accent: 'accent-sky-500' },
                      { key: 'industryPct', label: 'Ind./Com.', color: 'text-rose-300', accent: 'accent-rose-500' },
                    ] as Array<{
                      key: keyof TariffSegmentsCoverage;
                      label: string;
                      color: string;
                      accent: string;
                    }>
                  ).map((seg) => (
                    <label key={seg.key} className="block space-y-0.5">
                      <div className="flex justify-between text-[9.5px]">
                        <span className="text-slate-400">{seg.label} (Costo)</span>
                        <span className={`font-mono font-semibold ${seg.color}`}>
                          {tariffSegs[seg.key]}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={15}
                        max={120}
                        step={5}
                        disabled={disabled}
                        value={tariffSegs[seg.key]}
                        onChange={(e) => handleTariffSegmentChange(seg.key, Number(e.target.value))}
                        className={`w-full ${seg.accent} h-1 bg-[#1B2435] rounded cursor-pointer`}
                      />
                    </label>
                  ))}
                </div>
              )}
            </div>

            {/* Cuenta Corriente CAMMESA / Plan Gas */}
            <div
              data-testid="cammesa-ledger-card"
              className="p-2.5 rounded bg-[#0A0E16] border border-[#1B2333] space-y-2"
            >
              <div className="flex items-center justify-between text-[10px] font-mono">
                <span className="uppercase tracking-wider text-slate-400">
                  Cta. Cte. CAMMESA &amp; Generadoras
                </span>
                <span
                  className={`font-semibold ${
                    (adv.cammesaFloatingDebtTrn ?? 0.35) > 0.75
                      ? 'text-red-400'
                      : 'text-amber-300'
                  }`}
                >
                  Deuda ${formatNumber(adv.cammesaFloatingDebtTrn ?? 0.35, 2)} B
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1.5 font-mono text-[10px]">
                <div className="p-1.5 rounded bg-[#111723] border border-[#1E2636]">
                  <div className="text-[9px] text-slate-500">Confianza Vaca Muerta</div>
                  <div className="font-semibold text-emerald-300">
                    {adv.vacaMuertaConfidencePct ?? 68}%
                  </div>
                </div>
                <div className="p-1.5 rounded bg-[#111723] border border-[#1E2636]">
                  <div className="text-[9px] text-slate-500">Riesgo Cortes Estac.</div>
                  <div
                    className={`font-semibold ${
                      (adv.seasonalBlackoutRiskPct ?? 14) >= 35 ? 'text-red-400' : 'text-amber-300'
                    }`}
                  >
                    {adv.seasonalBlackoutRiskPct ?? 14}%
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  disabled={disabled || !onSettleCammesaDebt}
                  data-testid="btn-settle-cammesa-cash"
                  onClick={() => onSettleCammesaDebt?.('cash')}
                  className="px-2 py-1.5 rounded bg-[#131C2B] hover:bg-[#1B273C] disabled:opacity-50 border border-emerald-500/40 text-[10px] font-semibold text-emerald-300 cursor-pointer"
                >
                  Regularizar Efectivo
                </button>
                <button
                  type="button"
                  disabled={disabled || !onSettleCammesaDebt}
                  data-testid="btn-settle-cammesa-bond"
                  onClick={() => onSettleCammesaDebt?.('bond')}
                  className="px-2 py-1.5 rounded bg-[#131C2B] hover:bg-[#1B273C] disabled:opacity-50 border border-amber-500/40 text-[10px] font-semibold text-amber-300 cursor-pointer"
                >
                  Canje Bono CAMMESA
                </button>
              </div>
              <button
                type="button"
                disabled={disabled || !onLaunchEnergyPlan || energyState.status !== 'inactive'}
                data-testid="btn-launch-energy-plan"
                onClick={onLaunchEnergyPlan}
                className={`w-full px-2.5 py-1.5 rounded border text-[10.5px] font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-55 ${
                  energyState.status === 'active'
                    ? 'bg-emerald-950/45 border-emerald-500/50 text-emerald-200'
                    : 'bg-orange-950/35 hover:bg-orange-900/45 border-orange-500/45 text-orange-200'
                }`}
              >
                {energyState.status === 'active' ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span>Plan Gas en Operación (+USD 260M/m)</span>
                  </>
                ) : energyState.status === 'maturing' ? (
                  <>
                    <Clock className="w-3.5 h-3.5 shrink-0" />
                    <span>Ampliación Gasoductos ({energyState.turnsRemaining}t)</span>
                  </>
                ) : (
                  <span>Lanzar Plan Gas / Gasoductos (-25 pb RP)</span>
                )}
              </button>
            </div>

            {/* Obra Pública Tradicional */}
            <div className="p-2.5 rounded bg-[#0A0E16] border border-[#1B2333]">
              <label className="block space-y-0.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-slate-300">Obra Pública Tradicional (Tesoro)</span>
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
            </div>
          </section>
        )}

        {/* ================================================================
            SECRETARÍA 4: COMERCIO, INDUSTRIA Y AGRO (Retenciones, Ventana, RIGI, Desregulación)
        ================================================================ */}
        {activeSubTab === 'comercio' && (
          <section data-testid="minister-comercio-panel" className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Factory className="w-3.5 h-3.5 text-sky-400" aria-hidden="true" />
                <h3 className="text-xs font-semibold text-slate-100">
                  Comercio, Industria y Agro
                </h3>
              </div>
              <span
                data-testid="rigi-active-usd-badge"
                className="font-mono text-[10px] font-semibold text-emerald-300"
              >
                RIGI +{formatUsdM(activeRigiUsdM)}/m
              </span>
            </div>

            {/* Termómetro UIA & Mesa de Enlace */}
            <div className="grid grid-cols-2 gap-1.5 font-mono tabular-nums text-[10px]">
              <div className="p-2 rounded bg-[#0A0E16] border border-[#1B2333]">
                <div className="text-[9px] text-slate-500">Industria (UIA)</div>
                <div className="font-semibold text-sky-300">
                  {adv.sectorStakeholders?.uiaPct ?? 54}/100
                </div>
              </div>
              <div className="p-2 rounded bg-[#0A0E16] border border-[#1B2333]">
                <div className="text-[9px] text-slate-500">Agro (Mesa de Enlace)</div>
                <div className="font-semibold text-emerald-300">
                  {adv.sectorStakeholders?.mesaEnlacePct ?? 52}/100
                </div>
              </div>
            </div>

            {/* Derechos de Exportación (Retenciones por Complejo) + Ventana Exportadora 60d */}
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
                      <span className="text-slate-300">Retenciones Agro/Energía</span>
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
                  <div className="grid grid-cols-5 gap-1 font-mono text-[9px] text-slate-400 pt-0.5">
                    <div className="px-1 py-1 rounded bg-[#111723] text-center">
                      Soja <span className="text-amber-300">{diffRet.soyPct}%</span>
                    </div>
                    <div className="px-1 py-1 rounded bg-[#111723] text-center">
                      Cer. <span className="text-sky-300">{diffRet.cerealsPct}%</span>
                    </div>
                    <div className="px-1 py-1 rounded bg-[#111723] text-center">
                      Car. <span className="text-rose-300">{diffRet.meatDairyPct ?? 9}%</span>
                    </div>
                    <div className="px-1 py-1 rounded bg-[#111723] text-center">
                      Reg. <span className="text-emerald-300">{diffRet.regionalEconomiesPct}%</span>
                    </div>
                    <div className="px-1 py-1 rounded bg-[#111723] text-center">
                      En/M <span className="text-slate-200">{diffRet.energyMiningPct}%</span>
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
                      <span className="text-slate-300">Trigo y Maíz (Cereales)</span>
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

                  <label className="block space-y-0.5">
                    <div className="flex justify-between text-[10.5px]">
                      <span className="text-slate-300">Carnes y Lácteos</span>
                      <span className="font-mono tabular-nums font-semibold text-rose-300">
                        {diffRet.meatDairyPct ?? 9}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={20}
                      step={1}
                      disabled={disabled}
                      data-testid="slider-ret-meat-dairy"
                      value={diffRet.meatDairyPct ?? 9}
                      onChange={(e) =>
                        handleDiffRetentionChange('meatDairyPct', Number(e.target.value))
                      }
                      className="w-full accent-rose-500 h-1.5 bg-[#1B2435] rounded cursor-pointer"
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
                className="w-full px-2.5 py-1.5 rounded bg-[#121B2B] hover:bg-[#19263D] disabled:opacity-55 border border-emerald-500/40 flex items-center justify-between text-[10.5px] text-emerald-300 cursor-pointer"
              >
                <span className="font-semibold inline-flex items-center gap-1">
                  <Zap className="w-3 h-3 shrink-0" />
                  <span>Ventana Exportadora (60 días)</span>
                </span>
                <span className="font-mono text-[9.5px]">
                  {adv.exportWindowActiveTurns > 0
                    ? `ACTIVA (${adv.exportWindowActiveTurns}t)`
                    : adv.exportWindowPaybackTurns > 0
                      ? `Resaca (${adv.exportWindowPaybackTurns}t)`
                      : adv.exportWindowCooldownTurns > 0
                        ? `Espera ${adv.exportWindowCooldownTurns}t`
                        : '+USD 850M/t'}
                </span>
              </button>
            </div>

            {/* Política de Competencia & Crédito Productivo */}
            <div className="p-2.5 rounded bg-[#0A0E16] border border-[#1B2333] space-y-2">
              <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                Competencia Interna &amp; Crédito Productivo
              </div>
              <div className="grid grid-cols-3 gap-1">
                {(
                  [
                    { id: 'libre-competencia', label: 'Libre Comp.', hint: 'Neutral' },
                    { id: 'acuerdos-precios', label: 'Acuerdos', hint: '-0,22pp IPC' },
                    { id: 'apertura-disciplinadora', label: 'Apertura', hint: '-0,32pp IPC' },
                  ] as Array<{ id: CompetitionPolicyMode; label: string; hint: string }>
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={disabled}
                    data-testid={`btn-comp-${opt.id}`}
                    onClick={() => onMinisterPolicyChange({ competitionPolicyMode: opt.id })}
                    className={`px-1.5 py-1.5 rounded border text-center cursor-pointer ${
                      competitionMode === opt.id
                        ? 'bg-sky-950/55 border-sky-400 text-sky-200 font-semibold'
                        : 'bg-[#121824] border-[#253045] text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    <div className="text-[9.5px]">{opt.label}</div>
                    <div className="text-[8.5px] opacity-80 font-mono">{opt.hint}</div>
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-3 gap-1 pt-1 border-t border-[#182030]">
                {(
                  [
                    { id: 'inactiva', label: 'Sin Línea', hint: '$0 B' },
                    { id: 'pyme-bonificada', label: 'PyME BNA', hint: '+0,55 Act.' },
                    { id: 'inversion-exportadora', label: 'Exp./Cap.', hint: '+USD 120M' },
                  ] as Array<{ id: ProductiveCreditLineMode; label: string; hint: string }>
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={disabled}
                    data-testid={`btn-credit-${opt.id}`}
                    onClick={() => onMinisterPolicyChange({ productiveCreditLineMode: opt.id })}
                    className={`px-1.5 py-1.5 rounded border text-center cursor-pointer ${
                      productiveCredit === opt.id
                        ? 'bg-emerald-950/55 border-emerald-400 text-emerald-200 font-semibold'
                        : 'bg-[#121824] border-[#253045] text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    <div className="text-[9.5px]">{opt.label}</div>
                    <div className="text-[8.5px] opacity-80 font-mono">{opt.hint}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Proyectos RIGI Sectoriales */}
            <div className="p-2.5 rounded bg-[#0A0E16] border border-[#1B2333] space-y-1.5">
              <div className="flex items-center justify-between text-[10.5px] font-semibold text-emerald-300">
                <span className="inline-flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                  <span>Proyectos RIGI Sectoriales</span>
                </span>
                <span className="font-mono text-[9.5px] text-slate-400">
                  {adv.rigiProjects.filter((p) => p.status === 'active').length}/4 activos
                </span>
              </div>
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
                    className={`w-full p-2 rounded border text-left transition-colors ${
                      status === 'active'
                        ? 'bg-emerald-950/35 border-emerald-500/50 text-emerald-100 cursor-default'
                        : status === 'maturing'
                          ? 'bg-sky-950/35 border-sky-500/45 text-sky-100 cursor-default'
                          : 'bg-[#101623] hover:bg-[#161F31] border-[#222B3B] text-slate-200 cursor-pointer'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[10.5px]">
                      <span className="font-semibold flex items-center gap-1.5 min-w-0">
                        {status === 'active' ? (
                          <CheckCircle2 className="w-3 h-3 text-emerald-400 shrink-0" />
                        ) : status === 'maturing' ? (
                          <Clock className="w-3 h-3 text-sky-400 shrink-0" />
                        ) : (
                          <Sparkles className="w-3 h-3 text-amber-400 shrink-0" />
                        )}
                        <span className="truncate">{spec.name}</span>
                      </span>
                      <span className="font-mono text-[9px] whitespace-nowrap shrink-0">
                        {status === 'active'
                          ? `+USD ${spec.monthlyUsdInflowM}M/m`
                          : status === 'maturing'
                            ? `Madura ${st?.turnsRemaining ?? 0}t`
                            : `${turnsNeeded}t · +USD ${spec.monthlyUsdInflowM}M`}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Desregulación Microeconómica */}
            <div className="space-y-1.5 pt-1 border-t border-[#1E2636]">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-100 inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-sky-400" />
                  Desregulación Microeconómica
                </span>
                <span className="font-mono text-[10px] text-amber-300">
                  Vía: {legTrack === 'dnu' ? 'DNU' : 'Ley'}
                </span>
              </div>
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
                    <div className="flex items-center justify-between gap-2 text-[10.5px]">
                      <span className="font-semibold truncate">{spec.shortLabel}</span>
                      <span className="font-mono text-[9px] whitespace-nowrap shrink-0">
                        {status === 'active'
                          ? `ACTIVA (${formatNumber(spec.structuralCpiCutPp, 2)}pp)`
                          : status === 'transition'
                            ? `Trans. (${st?.turnsUntilMature ?? 0}t)`
                            : `${formatNumber(spec.structuralCpiCutPp, 2)}pp IPC`}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* ================================================================
            SECRETARÍA 5: TRABAJO Y PREVISIÓN SOCIAL (ANSES + PARITARIAS)
        ================================================================ */}
        {activeSubTab === 'trabajo' && (
          <section data-testid="minister-trabajo-panel" className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-rose-400" aria-hidden="true" />
                <h3 className="text-xs font-semibold text-slate-100">
                  Trabajo y Previsión (ANSES)
                </h3>
              </div>
              <span className="font-mono text-[10px] text-amber-300">
                CGT {adv.sectorStakeholders?.cgtPct ?? 46}/100
              </span>
            </div>

            <div className="grid grid-cols-2 gap-1.5 font-mono tabular-nums text-[10px]">
              <div className="p-2 rounded bg-[#0A0E16] border border-[#1B2333]">
                <div className="text-[9px] text-slate-500">Salario Real</div>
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
              <div className="p-2 rounded bg-[#0A0E16] border border-[#1B2333]">
                <div className="text-[9px] text-slate-500">Conflictividad Social</div>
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

            {/* ANSES y Movilidad Jubilatoria */}
            <div className="p-2.5 rounded bg-[#0A0E16] border border-[#1B2333] space-y-2">
              <label className="block space-y-0.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-slate-300">Gasto Social y Jubilaciones (ANSES)</span>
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

              <div className="space-y-1 pt-1 border-t border-[#182030]">
                <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                  Fórmula de Movilidad Jubilatoria
                </div>
                <div className="grid grid-cols-3 gap-1">
                  {(
                    [
                      { id: 'ipc-mensual', label: 'IPC Mensual', hint: 'Indexado' },
                      { id: 'recaudacion-salarios', label: 'Rec./Salarios', hint: 'Ahorro fiscal' },
                      { id: 'bonos-minima', label: 'Bonos Mínima', hint: 'Paz social+' },
                    ] as Array<{ id: PensionMobilityFormula; label: string; hint: string }>
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={disabled}
                      data-testid={`btn-pension-${opt.id}`}
                      onClick={() => onMinisterPolicyChange({ pensionMobilityFormula: opt.id })}
                      className={`px-1.5 py-1.5 rounded border text-center cursor-pointer ${
                        pensionFormula === opt.id
                          ? 'bg-rose-950/55 border-rose-400 text-rose-200 font-semibold'
                          : 'bg-[#121824] border-[#253045] text-slate-400 hover:text-slate-100'
                      }`}
                    >
                      <div className="text-[9.5px]">{opt.label}</div>
                      <div className="text-[8.5px] opacity-80 font-mono">{opt.hint}</div>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Homologación de Paritarias & SMVM */}
            <div className="p-2.5 rounded bg-[#0A0E16] border border-[#1B2333] space-y-2">
              <div className="space-y-1">
                <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                  Homologación de Paritarias (CGT / CTA)
                </div>
                <div className="grid grid-cols-3 gap-1">
                  {(
                    [
                      { id: 'techo-paritario', label: 'Techo', hint: '-0,45pp IPC' },
                      { id: 'pauta-acordada', label: 'Pauta', hint: 'Equilibrio' },
                      { id: 'paritaria-libre', label: 'Libre', hint: 'CGT+ · +IPC' },
                    ] as Array<{ id: WageBargainingHomologationMode; label: string; hint: string }>
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={disabled}
                      data-testid={`btn-wage-${opt.id}`}
                      onClick={() => onMinisterPolicyChange({ wageBargainingMode: opt.id })}
                      className={`px-1.5 py-1.5 rounded border text-center cursor-pointer ${
                        wageMode === opt.id
                          ? 'bg-amber-950/55 border-amber-400 text-amber-200 font-semibold'
                          : 'bg-[#121824] border-[#253045] text-slate-400 hover:text-slate-100'
                      }`}
                    >
                      <div className="text-[9.5px]">{opt.label}</div>
                      <div className="text-[8.5px] opacity-80 font-mono">{opt.hint}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1 pt-1 border-t border-[#182030]">
                <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                  Salario Mínimo Vital y Móvil (SMVM)
                </div>
                <div className="grid grid-cols-3 gap-1">
                  {(
                    [
                      { id: 'prudente', label: 'Prudente', hint: 'Ancla' },
                      { id: 'indexado-ipc', label: 'Indexado', hint: 'IPC' },
                      { id: 'recuperacion', label: 'Recuperac.', hint: 'Sal. Real+' },
                    ] as Array<{ id: SmvmUpdateMode; label: string; hint: string }>
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={disabled}
                      data-testid={`btn-smvm-${opt.id}`}
                      onClick={() => onMinisterPolicyChange({ smvmUpdateMode: opt.id })}
                      className={`px-1.5 py-1.5 rounded border text-center cursor-pointer ${
                        smvmMode === opt.id
                          ? 'bg-emerald-950/55 border-emerald-400 text-emerald-200 font-semibold'
                          : 'bg-[#121824] border-[#253045] text-slate-400 hover:text-slate-100'
                      }`}
                    >
                      <div className="text-[9.5px]">{opt.label}</div>
                      <div className="text-[8.5px] opacity-80 font-mono">{opt.hint}</div>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {mState.socialUnrestPct >= 80 && (
              <div className="p-2 rounded bg-red-950/50 border border-red-500/50 text-[10.5px] text-red-200 flex items-start gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-red-400 shrink-0 mt-0.5" />
                <span>
                  Alerta de Paro General / Estallido Social: activá Bonos a la Mínima o Tarifa
                  Social Focalizada.
                </span>
              </div>
            )}
          </section>
        )}

        {/* ================================================================
            SECRETARÍA 6: FRENTE FEDERAL (PROVINCIAS) Y MUNDO
        ================================================================ */}
        {activeSubTab === 'federal' && (
          <section data-testid="minister-politics-panel" className="space-y-3">
            {/* Coparticipación, ATN & Traspaso de Obras */}
            <div className="p-2.5 rounded bg-[#0A0E16] border border-[#1B2333] space-y-2">
              <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                Relación Fiscal Nación–Provincias
              </div>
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

              <div className="grid grid-cols-2 gap-1.5">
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
                  className={`px-2 py-1.5 rounded border text-[10px] font-medium text-left cursor-pointer ${
                    mPolicy.governorWorksCompact
                      ? 'bg-amber-950/50 border-amber-400/60 text-amber-200'
                      : 'bg-[#121824] border-[#253045] text-slate-300'
                  }`}
                >
                  <div>Convenio Obras</div>
                  <div className="font-mono text-[9px] opacity-80">
                    {mPolicy.governorWorksCompact ? 'ACTIVO (Votos+)' : 'INACTIVO'}
                  </div>
                </button>

                <button
                  type="button"
                  disabled={disabled}
                  data-testid="btn-toggle-works-transfer"
                  aria-pressed={Boolean(mPolicy.provincialWorksTransfer)}
                  onClick={() =>
                    onMinisterPolicyChange({
                      provincialWorksTransfer: !mPolicy.provincialWorksTransfer,
                    })
                  }
                  className={`px-2 py-1.5 rounded border text-[10px] font-medium text-left cursor-pointer ${
                    mPolicy.provincialWorksTransfer
                      ? 'bg-sky-950/50 border-sky-400/60 text-sky-200'
                      : 'bg-[#121824] border-[#253045] text-slate-300'
                  }`}
                >
                  <div>Traspaso Obras</div>
                  <div className="font-mono text-[9px] opacity-80">
                    {mPolicy.provincialWorksTransfer ? 'A Provincias (+$)' : 'Nación retiene'}
                  </div>
                </button>
              </div>
            </div>

            {/* 5 Regiones + Balance Fiscal Provincial + Pactos */}
            <div className="p-2.5 rounded bg-[#0A0E16] border border-[#1B2333] space-y-1.5">
              <div className="flex items-center justify-between text-[10.5px]">
                <span className="font-semibold text-slate-200 inline-flex items-center gap-1.5">
                  <Handshake className="w-3.5 h-3.5 text-amber-400" />
                  <span>5 Bloques Regionales y Cuasi-monedas</span>
                </span>
                <span className="font-mono text-[9.5px] text-emerald-300">
                  {activeRegionalCount}/5 · {activeRegionalCount >= 2 ? '0 Cuasi-mon.' : 'Votos+'}
                </span>
              </div>
              <div className="space-y-1">
                {REGIONAL_BLOC_LIST.map((bloc) => {
                  const boardItem = regionalBoard.find((r) => r.id === bloc.id);
                  const active = Boolean(boardItem?.pactSigned);
                  const balPct = boardItem?.fiscalBalancePctRev ?? 0;
                  return (
                    <button
                      key={bloc.id}
                      type="button"
                      disabled={disabled || !onSignRegionalPact || active}
                      data-testid={`btn-regional-pact-${bloc.id}`}
                      onClick={() => onSignRegionalPact?.(bloc.id)}
                      className={`w-full px-2 py-1.5 rounded border text-left transition-colors ${
                        active
                          ? 'bg-emerald-950/35 border-emerald-500/45 text-emerald-200 cursor-default'
                          : 'bg-[#121824] hover:bg-[#192233] border-[#253045] text-slate-200 cursor-pointer'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[10px]">
                        <div className="min-w-0">
                          <div className="font-semibold truncate">{bloc.name}</div>
                          <div className="text-[9px] text-slate-400 truncate">
                            Bal. Prov:{' '}
                            <span
                              className={balPct >= 0 ? 'text-emerald-300' : 'text-rose-300'}
                            >
                              {balPct >= 0 ? '+' : ''}
                              {formatNumber(balPct, 1)}%
                            </span>{' '}
                            · Riesgo {boardItem?.quasiCurrencyRisk ?? 'bajo'}
                          </div>
                        </div>
                        <span className="font-mono text-[9px] font-semibold text-amber-300 whitespace-nowrap shrink-0">
                          {active ? 'FIRMADO' : `+${bloc.congressVotesBonusPct}% votos`}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Vía Legislativa (DNU vs Ley) + 3 Leyes */}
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

              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  disabled={disabled}
                  data-testid="btn-track-dnu"
                  onClick={() => onMinisterPolicyChange({ legislativeTrack: 'dnu' })}
                  className={`px-2 py-1.5 rounded border text-left text-[10px] cursor-pointer ${
                    legTrack === 'dnu'
                      ? 'bg-amber-950/55 border-amber-400 text-amber-200 font-semibold'
                      : 'bg-[#121824] border-[#253045] text-slate-400 hover:text-slate-100'
                  }`}
                >
                  <div>DNU / Fac. Delegadas</div>
                  <div className="text-[8.5px] opacity-80">Inmediato · Riesgo &lt;45%</div>
                </button>
                <button
                  type="button"
                  disabled={disabled}
                  data-testid="btn-track-ley"
                  onClick={() => onMinisterPolicyChange({ legislativeTrack: 'ley' })}
                  className={`px-2 py-1.5 rounded border text-left text-[10px] cursor-pointer ${
                    legTrack === 'ley'
                      ? 'bg-sky-950/55 border-sky-400 text-sky-200 font-semibold'
                      : 'bg-[#121824] border-[#253045] text-slate-400 hover:text-slate-100'
                  }`}
                >
                  <div>Proyecto de Ley</div>
                  <div className="text-[8.5px] opacity-80">2-3t · -80pb Seg. Jur.</div>
                </button>
              </div>

              <div className="space-y-1">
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
                            <CheckCircle2 className="w-3 h-3 text-emerald-400 shrink-0" />
                          ) : pendingBill ? (
                            <Clock className="w-3 h-3 text-sky-400 shrink-0" />
                          ) : (
                            <ScrollText className="w-3 h-3 text-sky-400 shrink-0" />
                          )}
                          <span>{law.shortLabel}</span>
                        </span>
                        <span className="font-mono text-[9px] whitespace-nowrap">
                          {isPassed
                            ? isDnu
                              ? 'DNU'
                              : 'LEY'
                            : pendingBill
                              ? `${pendingBill.turnsRemaining}t`
                              : legTrack === 'dnu'
                                ? 'DNU'
                                : `≥${law.minCongressSupportPct}%`}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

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
                className={`w-full px-2.5 py-1.5 rounded border text-left text-[10px] transition-colors ${
                  adv.budgetReconductionActive
                    ? 'bg-amber-950/50 border-amber-400 text-amber-200 cursor-pointer'
                    : adv.budgetRejectedByCongress
                      ? 'bg-[#151D2E] hover:bg-[#1C273D] border-amber-500/45 text-slate-200 cursor-pointer'
                      : 'bg-[#101520] border-[#1E2636] text-slate-500 opacity-75 cursor-not-allowed'
                }`}
              >
                <div className="flex items-center justify-between font-semibold">
                  <span>Reconducción Presupuestaria</span>
                  <span className="font-mono text-[9px]">
                    {adv.budgetReconductionActive
                      ? 'ACTIVA (-$0,28B)'
                      : adv.budgetRejectedByCongress
                        ? 'HABILITADA'
                        : 'Si rechazan Presup.'}
                  </span>
                </div>
              </button>
            </div>

            {adv.sectorStakeholders?.cgtPct !== undefined &&
              adv.sectorStakeholders.cgtPct < 30 && (
                <div className="p-2 rounded bg-amber-950/35 border border-amber-500/40 text-[10px] text-amber-200 flex items-center gap-1.5">
                  <ShieldAlert className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span>CGT/CTA en alerta ({adv.sectorStakeholders.cgtPct}/100): revisá Trabajo.</span>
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
              Modo Ejecutivo: activá Técnico Full para ajustar los 8 impuestos ARCA, retenciones
              por complejo y tarifas N1/N2/N3/Ind.
            </span>
          </div>
        )}
      </div>
    </aside>
  );
}
