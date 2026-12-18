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
  Scale,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Users,
  Zap,
} from 'lucide-react';
import {
  normalizeEconomyMinisterPolicy,
  normalizeMinisterModeState,
} from '../engine/aiCounterpart';
import {
  DEREGULATION_LIST,
  RIGI_PROJECT_LIST,
  computeAuctionLiveMetrics,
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
import {
  normalizeStructuralWave2State,
  TRUST_FUND_LIST,
} from '../engine/structuralWave2Engine';
import {
  normalizeStructuralWave3State,
} from '../engine/structuralWave3Engine';
import {
  ENERGY_PIPELINE_SPECS,
  normalizeStructuralWave4State,
} from '../engine/structuralWave4Engine';
import type {
  BeefPolicyMode,
  BoardComplexityMode,
  CompetitionPolicyMode,
  DeregulationPackageId,
  DifferentiatedRetentions,
  DisaggregatedTaxMatrix,
  DistortiveTaxCutLevel,
  EconomyMinisterPolicy,
  EnergyPipelineScheme,
  GameMode,
  GananciasSalariosMode,
  IvaRebateMode,
  LegislativeTrackMode,
  MacroSnapshot,
  PensionMobilityFormula,
  PolicyDecision,
  PrepagaPricingMode,
  ProductiveCreditLineMode,
  RigiProjectId,
  SandboxShockId,
  SmvmUpdateMode,
  StateEnterpriseId,
  TariffSegmentationMode,
  TariffSegmentsCoverage,
  TrustFundId,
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
  // Etapa 10 & Secretarías operational callbacks
  onLaunchExportWindow?: () => void;
  onLaunchTaxMoratoria?: () => void;
  onLaunchBlanqueo?: () => void;
  onApproveRigiProject?: (projectId: RigiProjectId) => void;
  onEnactDeregulation?: (packageId: DeregulationPackageId, track: LegislativeTrackMode) => void;
  onSettleCammesaDebt?: (method: 'cash' | 'bond') => void;
  onLaunchEnergyPlan?: () => void;
  onLaunchEnergyPipeline?: (scheme: Exclude<EnergyPipelineScheme, 'none'>) => void;
  onEnactObrasSocialesDeregulation?: () => void;
  onOpenAccountsDebtTab?: () => void;
  onOpenLegislacionTab?: () => void;
  onDissolveTrustFund?: (fundId: TrustFundId) => void;
  onSanitizeEnterprise?: (enterpriseId: StateEnterpriseId) => void;
  onPrivatizeEnterprise?: (enterpriseId: StateEnterpriseId) => void;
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
  { id: 'federal', label: 'Provincias', shortHint: 'Transferencias y Enlace Federal' },
];

export function EconomyMinisterControlsPanel({
  current,
  projectedNext,
  policy,
  gameMode,
  boardMode,
  disabled,
  onMinisterPolicyChange,
  onLaunchExportWindow,
  onLaunchTaxMoratoria,
  onLaunchBlanqueo,
  onApproveRigiProject,
  onEnactDeregulation,
  onSettleCammesaDebt,
  onLaunchEnergyPlan,
  onLaunchEnergyPipeline,
  onEnactObrasSocialesDeregulation,
  onOpenAccountsDebtTab,
  onOpenLegislacionTab,
  onDissolveTrustFund,
  onSanitizeEnterprise,
  onPrivatizeEnterprise,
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
  const w2 = normalizeStructuralWave2State(current.structuralWave2, current);
  const w3 = normalizeStructuralWave3State(current.structuralWave3, current);
  const w4 = normalizeStructuralWave4State(current.structuralWave4, current);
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

            {/* Auditoría de Fondos Fiduciarios y Giros ANSES a Cajas Provinciales (13 Prov.) */}
            <div
              data-testid="minister-trust-funds-hacienda"
              className="p-2.5 rounded bg-[#0A0E16] border border-[#1B2333] space-y-2"
            >
              <div className="flex items-center justify-between gap-2 text-[10px]">
                <span className="font-semibold text-amber-300 uppercase tracking-wider">
                  Fondos Fiduciarios y Cajas (13 Prov.)
                </span>
                <span className="font-mono text-emerald-300">
                  +{formatNumber(w2.trustFundsFiscalSavingGdpPct, 2)}% PBI
                </span>
              </div>

              <div className="grid grid-cols-3 gap-1">
                {TRUST_FUND_LIST.map((fund) => {
                  const done = w2.dissolvedTrustFunds.includes(fund.id);
                  return (
                    <button
                      key={fund.id}
                      type="button"
                      disabled={disabled || done || !onDissolveTrustFund}
                      data-testid={`btn-hacienda-trust-${fund.id}`}
                      onClick={() => onDissolveTrustFund?.(fund.id)}
                      className={`p-1.5 rounded border text-center transition-colors cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed ${
                        done
                          ? 'bg-emerald-950/45 border-emerald-500/45 text-emerald-300'
                          : 'bg-[#121824] hover:bg-[#192233] border-amber-500/40 text-amber-200'
                      }`}
                    >
                      <div className="text-[9px] font-semibold truncate">{fund.shortLabel}</div>
                      <div className="text-[8.5px] font-mono opacity-85">
                        {done ? 'Disuelto' : '+0,10% PBI'}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="pt-1.5 border-t border-[#161E2C] space-y-1">
                <div className="flex items-center justify-between text-[9.5px]">
                  <span className="text-slate-300">Giros ANSES Cajas No Transf.</span>
                  <span
                    className={`font-mono font-semibold ${
                      w2.senateFederalBlockadeActive
                        ? 'text-red-400'
                        : w2.corteSupremaReclamosCount > 0
                          ? 'text-amber-300'
                          : 'text-emerald-300'
                    }`}
                  >
                    CSJN {w2.corteSupremaReclamosCount}/13
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1">
                  <button
                    type="button"
                    disabled={disabled}
                    data-testid="btn-hacienda-pension-timely"
                    onClick={() =>
                      onMinisterPolicyChange({ provincialPensionTransfersMode: 'en-tiempo-y-forma' })
                    }
                    className={`py-1 px-1.5 rounded text-[9.5px] font-medium border cursor-pointer ${
                      mPolicy.provincialPensionTransfersMode !== 'pisar-giros'
                        ? 'bg-emerald-950/55 border-emerald-400 text-emerald-200 font-semibold'
                        : 'bg-[#121824] border-[#253045] text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Girar en Tiempo
                  </button>
                  <button
                    type="button"
                    disabled={disabled}
                    data-testid="btn-hacienda-pension-hold"
                    onClick={() =>
                      onMinisterPolicyChange({ provincialPensionTransfersMode: 'pisar-giros' })
                    }
                    className={`py-1 px-1.5 rounded text-[9.5px] font-medium border cursor-pointer ${
                      mPolicy.provincialPensionTransfersMode === 'pisar-giros'
                        ? 'bg-red-950/55 border-red-400 text-red-200 font-semibold'
                        : 'bg-[#121824] border-[#253045] text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Pisar Giros
                  </button>
                </div>
              </div>
            </div>

            {/* Balance de Empresas Públicas, Saneamiento y Privatizaciones */}
            <div
              data-testid="minister-soe-hacienda"
              className="p-2.5 rounded bg-[#0A0E16] border border-[#1B2333] space-y-2"
            >
              <div className="flex items-center justify-between gap-2 text-[10px]">
                <span className="font-semibold text-sky-300 uppercase tracking-wider">
                  Empresas Públicas (5 Entes)
                </span>
                <span
                  data-testid="val-hacienda-soe-deficit"
                  className={`font-mono font-semibold tabular-nums ${
                    w3.deficitEmpresasPublicas > 0.15
                      ? 'text-red-400'
                      : w3.deficitEmpresasPublicas > 0
                        ? 'text-amber-300'
                        : 'text-emerald-300'
                  }`}
                >
                  -${formatNumber(w3.deficitEmpresasPublicas, 2)} B/m
                </span>
              </div>

              <div className="divide-y divide-[#161E2C]">
                {w3.enterprises.map((ent) => (
                  <div
                    key={ent.id}
                    className="py-1.5 flex items-center justify-between gap-1.5 text-[9.5px]"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-200 leading-tight">
                        {ent.shortLabel}
                      </div>
                      <div className="font-mono text-[8.5px] text-slate-400 tabular-nums">
                        {ent.status === 'privatized'
                          ? `Privatizada (+$${ent.privatizationProceedsUsdM}M)`
                          : ent.status === 'balanced'
                            ? 'Equilibrio $0,00 B'
                            : ent.status === 'sanitizing'
                              ? `Saneando ${ent.sanitizingTurnsDone}/3 (-$${formatNumber(ent.monthlyDeficitTrn, 2)}B)`
                              : `-$${formatNumber(ent.monthlyDeficitTrn, 2)}B/m · Ley ${ent.minCongressPct}%`}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      {ent.status === 'deficit' && (
                        <button
                          type="button"
                          disabled={disabled || !onSanitizeEnterprise}
                          data-testid={`btn-hacienda-sanitize-${ent.id}`}
                          onClick={() => onSanitizeEnterprise?.(ent.id)}
                          className="px-1.5 py-0.5 rounded border border-sky-500/45 bg-sky-950/40 hover:bg-sky-900/50 text-sky-200 text-[9px] font-medium cursor-pointer disabled:opacity-40 whitespace-nowrap"
                        >
                          Sanear
                        </button>
                      )}
                      {ent.status !== 'privatized' ? (
                        <button
                          type="button"
                          disabled={disabled || !onPrivatizeEnterprise}
                          data-testid={`btn-hacienda-privatize-${ent.id}`}
                          onClick={() => onPrivatizeEnterprise?.(ent.id)}
                          className="px-1.5 py-0.5 rounded border border-amber-500/45 bg-amber-950/35 hover:bg-amber-900/50 text-amber-200 text-[9px] font-medium cursor-pointer disabled:opacity-40 whitespace-nowrap"
                        >
                          Privatizar
                        </button>
                      ) : (
                        <span className="text-[9px] font-mono text-emerald-400 whitespace-nowrap">
                          Concesión
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
              {w3.activeEnterpriseStrikes.length > 0 && (
                <div className="text-[9.5px] text-amber-300 font-mono leading-snug pt-1 border-t border-[#161E2C]">
                  Paros activos: {w3.activeEnterpriseStrikes.map((s) => `${s.unionName.split(' ')[0]} (${s.turnsRemaining}t)`).join(' · ')}
                </div>
              )}
            </div>

            {/* Percepciones Impositivas / Dólar Tarjeta y Cuenta Servicios (0% - 60%) */}
            <div
              data-testid="minister-tourism-perceptions-hacienda"
              className="p-2.5 rounded bg-[#0A0E16] border border-[#1B2333] space-y-1.5"
            >
              <div className="flex items-center justify-between gap-2 text-[10px]">
                <span className="font-semibold text-violet-300 uppercase tracking-wider">
                  Percepciones / Dólar Tarjeta
                </span>
                <span
                  data-testid="val-minister-dollar-card-pct"
                  className="font-mono font-semibold text-violet-200 tabular-nums"
                >
                  {mPolicy.dollarCardPerceptionPct ?? 30}% · ${Math.round(current.officialFx * (1 + (mPolicy.dollarCardPerceptionPct ?? 30) / 100))}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={60}
                step={5}
                disabled={disabled}
                aria-label="Percepciones Impositivas Dólar Tarjeta (%)"
                data-testid="slider-minister-dollar-card"
                value={mPolicy.dollarCardPerceptionPct ?? 30}
                onChange={(e) =>
                  onMinisterPolicyChange({ dollarCardPerceptionPct: Number(e.target.value) })
                }
                className="w-full accent-violet-400"
              />
              <div className="flex items-center justify-between text-[9.5px] font-mono tabular-nums text-slate-400">
                <span>
                  Turismo/Serv:{' '}
                  <strong className={w3.servicesAndTourismBalanceUsdM <= -450 ? 'text-red-400' : 'text-slate-200'}>
                    {w3.servicesAndTourismBalanceUsdM >= 0 ? '+' : ''}
                    {w3.servicesAndTourismBalanceUsdM}M/m
                  </strong>
                </span>
                <span>
                  ARCA +${formatNumber((mPolicy.dollarCardPerceptionPct ?? 30) * 0.0045, 2)}B · FMI {w3.imfPerceptionFrictionScore}%
                </span>
              </div>
            </div>

            {/* Balanza Energética, Vaca Muerta y Cuellos de Botella de Ductos (Hacienda) */}
            <div
              data-testid="minister-hacienda-energy-wave4"
              className="p-2.5 rounded bg-[#0A0E16] border border-[#1B2333] space-y-1.5"
            >
              <div className="flex items-center justify-between gap-2 text-[10px]">
                <span className="font-semibold text-amber-300 uppercase tracking-wider">
                  Vaca Muerta y Ductos
                </span>
                <span className="font-mono font-semibold text-slate-200 tabular-nums">
                  {w4.balanzaEnergeticaAnual >= 0 ? '+' : ''}USD {formatNumber(w4.balanzaEnergeticaAnual, 1)}B/a · {w4.capacidadEvacuacionDuctos}%
                </span>
              </div>
              {w4.energyPipelineScheme === 'none' ? (
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    disabled={disabled || !onLaunchEnergyPipeline}
                    data-testid="btn-hacienda-pipeline-sovereign"
                    onClick={() => onLaunchEnergyPipeline?.('sovereign-guarantees')}
                    className="px-2 py-1 rounded border border-sky-500/45 bg-sky-950/35 hover:bg-sky-900/50 text-sky-200 text-[9.5px] font-medium cursor-pointer disabled:opacity-40"
                  >
                    Garantías (14m · +4.8B)
                  </button>
                  <button
                    type="button"
                    disabled={disabled || !onLaunchEnergyPipeline}
                    data-testid="btn-hacienda-pipeline-rigi"
                    onClick={() => onLaunchEnergyPipeline?.('rigi-infra')}
                    className="px-2 py-1 rounded border border-emerald-500/45 bg-emerald-950/35 hover:bg-emerald-900/50 text-emerald-200 text-[9.5px] font-medium cursor-pointer disabled:opacity-40"
                  >
                    RIGI Ductos (12m · +6.8B)
                  </button>
                </div>
              ) : (
                <div className="flex items-center justify-between text-[9.5px] font-mono text-emerald-300">
                  <span>{ENERGY_PIPELINE_SPECS[w4.energyPipelineScheme].shortLabel}</span>
                  <span>
                    {w4.energyPipelineMatured
                      ? `ACTIVO (+USD ${formatNumber(w4.energyAnnualBonusUsdB, 1)}B/a)`
                      : `Madura en ${w4.energyPipelineMaturationTurnsRemaining}m`}
                  </span>
                </div>
              )}
              {w4.winterLngImportActive && (
                <div className="text-[9.5px] text-amber-300 font-mono">
                  Invierno: importación GNL activa (-USD {w4.winterLngImportDrainUsdM}M/mes)
                </div>
              )}
            </div>

            {/* Obras Sociales Sindicales y Regulación de Prepagas (Hacienda) */}
            <div
              data-testid="minister-hacienda-health-wave4"
              className="p-2.5 rounded bg-[#0A0E16] border border-[#1B2333] space-y-2"
            >
              <div className="flex items-center justify-between gap-2 text-[10px]">
                <span className="font-semibold text-rose-300 uppercase tracking-wider">
                  Obras Sociales y Prepagas
                </span>
                <span className="font-mono text-slate-300 tabular-nums">
                  Caja CGT {w4.unionWarChestPct}% · Solv. {w4.privateHealthSystemSolvencyPct}%
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1">
                {(
                  [
                    { id: 'libre', label: 'Libre', hint: '+IPC 1v' },
                    { id: 'acuerdo-ipc', label: 'Acuerdo IPC', hint: 'Ancla' },
                    { id: 'pisadas-decreto', label: 'Decreto', hint: '-IPC / Escasez' },
                  ] as Array<{ id: PrepagaPricingMode; label: string; hint: string }>
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={disabled}
                    data-testid={`btn-hacienda-prepaga-${opt.id}`}
                    onClick={() => onMinisterPolicyChange({ prepagaPricingMode: opt.id })}
                    className={`px-1.5 py-1 rounded border text-center cursor-pointer ${
                      (mPolicy.prepagaPricingMode ?? w4.prepagaPricingMode) === opt.id
                        ? opt.id === 'pisadas-decreto'
                          ? 'bg-amber-950/55 border-amber-400 text-amber-200 font-semibold'
                          : 'bg-sky-950/55 border-sky-400 text-sky-200 font-semibold'
                        : 'bg-[#121824] border-[#253045] text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    <div className="text-[9.5px]">{opt.label}</div>
                    <div className="text-[8.5px] opacity-80 font-mono">{opt.hint}</div>
                  </button>
                ))}
              </div>
              <div className="flex items-center justify-between gap-2">
                {!w4.obrasSocialesDeregulated ? (
                  <button
                    type="button"
                    disabled={disabled || !onEnactObrasSocialesDeregulation}
                    data-testid="btn-hacienda-dereg-obras"
                    onClick={() => onEnactObrasSocialesDeregulation?.()}
                    className="w-full py-1 px-2 rounded border border-rose-500/45 bg-rose-950/30 hover:bg-rose-900/45 text-rose-200 text-[9.5px] font-semibold cursor-pointer disabled:opacity-40"
                  >
                    Desregular Obras Sociales (libre elección · +12% CGT)
                  </button>
                ) : (
                  <span className="text-[9.5px] font-mono text-emerald-300">
                    Libre elección vigente (sin intermediación sindical)
                  </span>
                )}
              </div>
              {w4.medicalShortageAlert && (
                <div className="text-[9.5px] text-red-300 font-mono">
                  Alerta: desabastecimiento de insumos y atraso de cuotas ({formatNumber(w4.prepagaPriceLagPct, 0)}%)
                </div>
              )}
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

            {/* Ciclo Ganadero y Dinámica del Precio de la Carne en el IPC */}
            <div
              data-testid="minister-livestock-panel"
              className="p-2.5 rounded bg-[#0A0E16] border border-[#1B2333] space-y-1.5"
            >
              <div className="flex items-center justify-between gap-2 text-[10px]">
                <span className="font-semibold text-amber-300 uppercase tracking-wider">
                  Ciclo Ganadero y Carne (IPC)
                </span>
                <span
                  data-testid="val-minister-stock-ganadero"
                  className={`font-mono font-semibold ${
                    w2.livestockPhase === 'rebote-escasez'
                      ? 'text-red-400'
                      : w2.livestockPhase === 'liquidacion'
                        ? 'text-amber-300'
                        : 'text-emerald-300'
                  }`}
                >
                  Stock {formatNumber(w2.stockGanadero, 1)} ·{' '}
                  {w2.livestockPhase === 'liquidacion'
                    ? 'Liquidación'
                    : w2.livestockPhase === 'rebote-escasez'
                      ? 'Rebote IPC'
                      : w2.livestockPhase === 'retencion'
                        ? 'Retención'
                        : 'Equilibrio'}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1">
                {(
                  [
                    { id: 'mercado-libre', label: 'Libre', hint: 'Sin interv.' },
                    { id: 'cuotificar-cortes', label: 'Cuotificar', hint: '-IPC / -Expo' },
                    { id: 'credito-retencion', label: 'Créd. Retenc.', hint: 'Estabiliza' },
                  ] as Array<{ id: BeefPolicyMode; label: string; hint: string }>
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={disabled}
                    data-testid={`btn-beef-${opt.id}`}
                    onClick={() => onMinisterPolicyChange({ beefPolicyMode: opt.id })}
                    className={`px-1.5 py-1.5 rounded border text-center cursor-pointer ${
                      (mPolicy.beefPolicyMode ?? 'mercado-libre') === opt.id
                        ? opt.id === 'cuotificar-cortes'
                          ? 'bg-amber-950/55 border-amber-400 text-amber-200 font-semibold'
                          : 'bg-emerald-950/55 border-emerald-400 text-emerald-200 font-semibold'
                        : 'bg-[#121824] border-[#253045] text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    <div className="text-[9.5px]">{opt.label}</div>
                    <div className="text-[8.5px] opacity-80 font-mono">{opt.hint}</div>
                  </button>
                ))}
              </div>
              {boardMode === 'full' && (
                <div className="text-[9.5px] text-slate-400 leading-snug">
                  {w2.livestockStatusNote}
                </div>
              )}
            </div>

            {/* Balanza Energética, Vaca Muerta y Cuellos de Botella de Ductos */}
            <div
              data-testid="minister-comercio-energy-wave4"
              className="p-2.5 rounded bg-[#0A0E16] border border-[#1B2333] space-y-2"
            >
              <div className="flex items-center justify-between gap-2 text-[10.5px]">
                <span className="font-semibold text-amber-300 inline-flex items-center gap-1.5">
                  <Flame className="w-3.5 h-3.5 shrink-0" />
                  <span>Balanza Energética y Vaca Muerta</span>
                </span>
                <span
                  data-testid="val-comercio-balanza-energetica"
                  className={`font-mono font-semibold tabular-nums ${
                    w4.balanzaEnergeticaAnual >= 5.5
                      ? 'text-emerald-300'
                      : w4.balanzaEnergeticaAnual >= 2.5
                        ? 'text-amber-300'
                        : 'text-red-400'
                  }`}
                >
                  {w4.balanzaEnergeticaAnual >= 0 ? '+' : ''}USD {formatNumber(w4.balanzaEnergeticaAnual, 1)}B/año
                </span>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-[9.5px] font-mono tabular-nums text-slate-400">
                  <span>Capacidad Evacuación Ductos</span>
                  <span
                    data-testid="val-comercio-ductos-pct"
                    className={w4.capacidadEvacuacionDuctos < 75 ? 'text-amber-300 font-semibold' : 'text-emerald-300 font-semibold'}
                  >
                    {w4.capacidadEvacuacionDuctos}%
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full transition-all ${
                      w4.capacidadEvacuacionDuctos >= 80
                        ? 'bg-emerald-400'
                        : w4.capacidadEvacuacionDuctos >= 65
                          ? 'bg-amber-400'
                          : 'bg-red-400'
                    }`}
                    style={{ width: `${Math.min(100, Math.max(0, w4.capacidadEvacuacionDuctos))}%` }}
                  />
                </div>
              </div>

              {w4.energyPipelineScheme === 'none' ? (
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    disabled={disabled || !onLaunchEnergyPipeline}
                    data-testid="btn-comercio-pipeline-sovereign"
                    onClick={() => onLaunchEnergyPipeline?.('sovereign-guarantees')}
                    className="px-2 py-1.5 rounded border border-sky-500/45 bg-sky-950/35 hover:bg-sky-900/50 text-sky-200 text-left cursor-pointer disabled:opacity-40"
                  >
                    <div className="text-[9.5px] font-semibold">Garantías Soberanas</div>
                    <div className="text-[8.5px] font-mono opacity-85">14m · +USD 4.8B/a</div>
                  </button>
                  <button
                    type="button"
                    disabled={disabled || !onLaunchEnergyPipeline}
                    data-testid="btn-comercio-pipeline-rigi"
                    onClick={() => onLaunchEnergyPipeline?.('rigi-infra')}
                    className="px-2 py-1.5 rounded border border-emerald-500/45 bg-emerald-950/35 hover:bg-emerald-900/50 text-emerald-200 text-left cursor-pointer disabled:opacity-40"
                  >
                    <div className="text-[9.5px] font-semibold">RIGI Infraestructura</div>
                    <div className="text-[8.5px] font-mono opacity-85">12m · +USD 6.8B/a</div>
                  </button>
                </div>
              ) : (
                <div className="px-2 py-1.5 rounded bg-emerald-950/30 border border-emerald-500/35 flex items-center justify-between text-[9.5px] font-mono text-emerald-200">
                  <span>{ENERGY_PIPELINE_SPECS[w4.energyPipelineScheme].shortLabel}</span>
                  <span>
                    {w4.energyPipelineMatured
                      ? `+USD ${formatNumber(w4.energyAnnualBonusUsdB, 1)}B/a`
                      : `Madura ${w4.energyPipelineMaturationTurnsRemaining}m`}
                  </span>
                </div>
              )}

              {!isExecutive && (
                <div className="flex items-center justify-between text-[9.5px] font-mono text-slate-400">
                  <span>
                    Techo físico: {w4.energyBottleneckAlert ? 'TOPADO (sin ductos)' : 'En expansión'}
                  </span>
                  <span>
                    {w4.winterLngImportActive
                      ? `GNL Invierno -${w4.winterLngImportDrainUsdM}M/m`
                      : 'Sin déficit GNL este mes'}
                  </span>
                </div>
              )}
            </div>

            {/* Apertura Comercial Asimétrica: Insumos y Bienes de Capital vs Bienes Finales */}
            <div
              data-testid="minister-comercio-asymmetric-trade"
              className="p-2.5 rounded bg-[#0A0E16] border border-[#1B2333] space-y-2"
            >
              <div className="flex items-center justify-between gap-2 text-[10.5px]">
                <span className="font-semibold text-sky-300 inline-flex items-center gap-1.5">
                  <Factory className="w-3.5 h-3.5 shrink-0" />
                  <span>Apertura Comercial Asimétrica</span>
                </span>
                <span
                  data-testid="val-comercio-asymmetric-status"
                  className={`font-mono text-[9.5px] font-semibold ${
                    w4.asymmetricTradeAlert ? 'text-red-400' : 'text-emerald-300'
                  }`}
                >
                  {w4.asymmetricTradeAlert ? 'Estrés PyME' : 'Equilibrada'}
                </span>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10px]">
                  <span className="text-slate-300">Insumos y Bienes de Capital</span>
                  <span
                    data-testid="val-tariffs-inputs"
                    className="font-mono font-semibold text-emerald-300 tabular-nums"
                  >
                    {mPolicy.tariffsInputsCapitalPct ?? w4.tariffsInputsCapitalPct}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={30}
                  step={2}
                  disabled={disabled}
                  aria-label="Aranceles Insumos y Bienes de Capital (%)"
                  data-testid="slider-tariffs-inputs"
                  value={mPolicy.tariffsInputsCapitalPct ?? w4.tariffsInputsCapitalPct}
                  onChange={(e) =>
                    onMinisterPolicyChange({ tariffsInputsCapitalPct: Number(e.target.value) })
                  }
                  className="w-full accent-emerald-400"
                />
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10px]">
                  <span className="text-slate-300">Bienes Finales de Consumo</span>
                  <span
                    data-testid="val-tariffs-finals"
                    className={`font-mono font-semibold tabular-nums ${
                      (mPolicy.tariffsFinalGoodsPct ?? w4.tariffsFinalGoodsPct) <= 10
                        ? 'text-amber-300'
                        : 'text-sky-300'
                    }`}
                  >
                    {mPolicy.tariffsFinalGoodsPct ?? w4.tariffsFinalGoodsPct}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={35}
                  step={2}
                  disabled={disabled}
                  aria-label="Aranceles Bienes Finales de Consumo (%)"
                  data-testid="slider-tariffs-finals"
                  value={mPolicy.tariffsFinalGoodsPct ?? w4.tariffsFinalGoodsPct}
                  onChange={(e) =>
                    onMinisterPolicyChange({ tariffsFinalGoodsPct: Number(e.target.value) })
                  }
                  className="w-full accent-amber-400"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-1 text-[9.5px] font-mono tabular-nums text-slate-400 pt-0.5 border-t border-[#161E2C]">
                <span>
                  Cierres PyME:{' '}
                  <strong className={w4.smeClosuresIndex >= 40 ? 'text-red-400' : 'text-slate-200'}>
                    {w4.smeClosuresIndex}/100
                  </strong>
                </span>
                <span>
                  Imp. Cons.:{' '}
                  <strong className={w4.finalGoodsImportSurgeUsdM >= 180 ? 'text-amber-300' : 'text-slate-200'}>
                    +{w4.finalGoodsImportSurgeUsdM}M/m
                  </strong>
                </span>
                <span>
                  Desemp.: +{formatNumber(w4.urbanUnemploymentDeltaPp, 1)}pp
                </span>
              </div>
              {!isExecutive && (
                <div className="text-[9.5px] text-slate-400 leading-snug">
                  Bajar insumos/maquinaria mejora productividad sin destruir empleo; abrir bienes finales con ITCRM &lt; 90 acelera desinflación pero golpea a PyMEs y UIA/CGT.
                </div>
              )}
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
            SECRETARÍA 6: PROVINCIAS (Transferencias Discrecionales + Acceso a Leyes y Federalismo)
        ================================================================ */}
        {activeSubTab === 'federal' && (
          <section data-testid="minister-politics-panel" className="space-y-3">
            <div className="p-2.5 rounded bg-[#0A0E16] border border-[#1B2333] space-y-2">
              <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                Coparticipación y Transferencias a Provincias
              </div>
              <label className="block space-y-0.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-slate-300">Transferencias Discrecionales</span>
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
            </div>

            <div className="grid grid-cols-2 gap-1.5 font-mono tabular-nums text-[10px]">
              <div className="p-2 rounded bg-[#0A0E16] border border-[#1B2333]">
                <div className="text-[9px] text-slate-500">Apoyo Congreso</div>
                <div className="font-semibold text-sky-300">{congressSupport}%</div>
              </div>
              <div className="p-2 rounded bg-[#0A0E16] border border-[#1B2333]">
                <div className="text-[9px] text-slate-500">Pactos Regionales</div>
                <div className="font-semibold text-emerald-300">{activeRegionalCount}/5 bloques</div>
              </div>
              <div className="p-2 rounded bg-[#0A0E16] border border-[#1B2333]">
                <div className="text-[9px] text-slate-500">Leyes Vigentes</div>
                <div className="font-semibold text-amber-300">{mState.passedLaws.length}/3</div>
              </div>
              <div className="p-2 rounded bg-[#0A0E16] border border-[#1B2333]">
                <div className="text-[9px] text-slate-500">ATN Mensuales</div>
                <div className="font-semibold text-slate-200">${mPolicy.atnAllocationBnArs} MM</div>
              </div>
            </div>

            <div className="p-2.5 rounded bg-[#0A0E16] border border-emerald-500/35 space-y-2">
              <div className="text-[10.5px] text-slate-300 leading-snug">
                Enviá Leyes o DNU (Presupuesto, Reforma Fiscal, RIGI) y negociá con los 5 Bloques Regionales, ATN y Obras desde la pestaña institucional central.
              </div>
              <button
                type="button"
                data-testid="btn-open-legislacion-tab"
                disabled={!onOpenLegislacionTab}
                onClick={() => onOpenLegislacionTab?.()}
                className="w-full py-2 px-3 rounded bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/55 text-xs font-semibold text-emerald-100 flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-45"
              >
                <span>Abrir Leyes y Federalismo</span>
                <ArrowUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              </button>
            </div>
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
              Modo Ejecutivo: activá Técnico Full para ajustar los 6 impuestos internos ARCA, retenciones
              por complejo y tarifas N1/N2/N3/Ind.
            </span>
          </div>
        )}
      </div>
    </aside>
  );
}
