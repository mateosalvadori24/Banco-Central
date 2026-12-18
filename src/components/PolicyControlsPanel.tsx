import { useState } from 'react';
import { AlertTriangle, Anchor, CheckCircle2, Coins, Flame, FlaskConical, Globe2, Lock, TrendingUp, Zap } from 'lucide-react';
import {
  calculateDynamicPassThroughRate,
  calculateEncajeRunMetrics,
  calculateRateCorridorMetrics,
  calculateSterilizationAuctionMetrics,
  computeCompositeEncajeFromParts,
  computeConditionalFxBuyStatus,
  computeTnaForRealSpread,
  countActiveCepoLayers,
  CRITICAL_NET_RESERVES_LIMIT_USD_M,
  type CurrencyBoardExitMode,
  EXPORT_BLEND_SPECS,
  getTermMigrationShare,
  MAX_IMF_WAIVERS,
  MAX_POLICY_RATE_TNA,
  MAX_TARGET_REAL_SPREAD_PP,
  MIN_TARGET_REAL_SPREAD_PP,
  NOMINAL_ANCHOR_META,
  NOMINAL_ANCHOR_SWITCH_PENALTY_PTS,
  normalizeCerIssuanceSharePct,
  normalizeExportBlendScheme,
  normalizeFxBandDefenseMode,
  normalizeFxBandWidthPct,
  normalizePgnmLimitPct,
  normalizeProductiveCreditQuotaPct,
  normalizeTerm90DayBonusPct,
  normalizeTermBonusTenorDays,
  normalizeUtilityTariffPace,
  normalizeStructuralWave2State,
  normalizeStructuralWave3State,
  normalizeStructuralWave4State,
  PGNM_LIMIT_OPTIONS,
  PRODUCTIVE_CREDIT_QUOTA_OPTIONS,
  resolveDifferentiatedEncajeMetrics,
  resolveEffectivePassiveRateTna,
  ROFEX_SPECS,
  SANDBOX_SHOCK_PRESETS,
  TERM_90_DAY_BONUS_OPTIONS,
  TERM_BONUS_TENOR_OPTIONS,
} from '../engine/macroEngine';
import { tnaToTem } from '../simulation/scenarios';
import type {
  BoardComplexityMode,
  CepoLayers,
  CerIssuanceSharePct,
  CnvCryptoRegulationMode,
  ConditionalStandingOrderConfig,
  ExportBlendScheme,
  FxBandDefenseMode,
  FxBandWidthPct,
  GameMode,
  GranularDelegationConfig,
  LiquidityAgreement,
  MacroSnapshot,
  MicrostructureState,
  NominalAnchorRegime,
  OperationalHorizon,
  PolicyDecision,
  RateCorridorMode,
  RofexContract,
  RofexInterventionLevel,
  SandboxShockId,
  SterilizationAuctionStrategy,
  UtilityTariffPace,
} from '../simulation/types';
import { createDefaultGranularDelegation } from '../engine/etapa7Engine';
import type { MacroTooltipKey } from '../data/tooltips';
import { formatFx, formatInteger, formatNumber, formatUsdM } from '../utils/formatters';
import { MacroTooltip } from './MacroTooltip';
import { PolicyHorizonToolbar } from './PolicyHorizonToolbar';
import { PolicyMicrostructureSection } from './PolicyMicrostructureSection';
import { StandingOrderPanel } from './StandingOrderPanel';

interface PolicyControlsPanelProps {
  current: MacroSnapshot;
  policy: PolicyDecision;
  gameMode: GameMode;
  boardMode?: BoardComplexityMode;
  liveOfficialDevalPct: number;
  activeRofexContracts: RofexContract[];
  activeAgreement: LiquidityAgreement | null;
  disabled: boolean;
  onChange: (patch: Partial<PolicyDecision>) => void;
  onToggleCepoLayer: (layerKey: keyof CepoLayers) => void;
  onOpenSwapModal: () => void;
  onSwitchNominalAnchor?: (regime: NominalAnchorRegime) => void;
  onUpdateFxBandConfig?: (patch: {
    bandWidthPct?: FxBandWidthPct;
    bandCrawlingPct?: number;
    bandFloorCrawlingPct?: number;
    bandCeilingCrawlingPct?: number;
    bandDefenseMode?: FxBandDefenseMode;
    bandDefenseCapUsdM?: number;
  }) => void;
  liveCeilingDefenseUsdM?: number;
  lastAnchorNotice?: string | null;
  onExitCurrencyBoard?: (mode: CurrencyBoardExitMode) => void;
  lastScenarioNotice?: string | null;
  onInjectSandboxShock?: (shockId: SandboxShockId) => void;
  lastSandboxNotice?: string | null;
  onExecuteLelinkAuction?: (amountTrn: number) => void;
  lastLelinkNotice?: string | null;
  onExecuteOma?: (direction: 'buy-bonds' | 'sell-bonds', amountTrn: number) => void;
  lastOmaNotice?: string | null;
  onExecuteBopreal?: (notionalUsdM: number, tenorMonths?: 24 | 36) => void;
  lastBoprealNotice?: string | null;
  delegation?: GranularDelegationConfig;
  onToggleDelegation?: (key: keyof GranularDelegationConfig) => void;
  onUpdateMicrostructure?: (patch: Partial<MicrostructureState>) => void;
  onToggleArcaAudit?: () => void;
  standingOrderConfig?: ConditionalStandingOrderConfig;
  onStandingOrderChange?: (patch: Partial<ConditionalStandingOrderConfig>) => void;
  onRunStandingOrder?: () => void;
  onStopStandingOrder?: () => void;
  isStandingOrderRunning?: boolean;
  standingOrderProgress?: number;
  standingOrderAlert?: { reason: string; severity: 'info' | 'warning' | 'critical' } | null;
}

const CEPO_LAYER_ITEMS: Array<{
  key: keyof CepoLayers;
  testId: string;
  label: string;
  tooltipKey: MacroTooltipKey;
  effectHint: string;
}> = [
  {
    key: 'importQuotas',
    testId: 'cepo-switch-import',
    label: 'Cupo a Importadores (SIRA)',
    tooltipKey: 'cepoImportQuotas',
    effectHint: 'Ahorra divisas · frena actividad · sube IPC',
  },
  {
    key: 'financialDollarIntervention',
    testId: 'cepo-switch-financial',
    label: 'Intervención Dólar Financiero',
    tooltipKey: 'cepoFinancialIntervention',
    effectHint: 'Contiene brecha · quema reservas netas',
  },
  {
    key: 'retailSavingsRestriction',
    testId: 'cepo-switch-retail',
    label: 'Restricción Ahorro Minorista',
    tooltipKey: 'cepoRetailSavings',
    effectHint: 'Frena demanda · sube brecha · -credibilidad',
  },
];

const ROFEX_LEVELS: RofexInterventionLevel[] = ['none', 'low', 'medium', 'high'];

export function PolicyControlsPanel({
  current,
  policy,
  gameMode,
  boardMode = 'full',
  liveOfficialDevalPct,
  activeRofexContracts,
  activeAgreement,
  disabled,
  onChange,
  onToggleCepoLayer,
  onOpenSwapModal,
  onSwitchNominalAnchor,
  onUpdateFxBandConfig,
  liveCeilingDefenseUsdM,
  lastAnchorNotice,
  onExitCurrencyBoard,
  lastScenarioNotice,
  onInjectSandboxShock,
  lastSandboxNotice,
  onExecuteLelinkAuction,
  lastLelinkNotice,
  onExecuteOma,
  lastOmaNotice,
  onExecuteBopreal,
  lastBoprealNotice,
  delegation = createDefaultGranularDelegation(),
  onToggleDelegation,
  onUpdateMicrostructure,
  onToggleArcaAudit,
  standingOrderConfig,
  onStandingOrderChange,
  onRunStandingOrder,
  onStopStandingOrder,
  isStandingOrderRunning = false,
  standingOrderProgress = 0,
  standingOrderAlert = null,
}: PolicyControlsPanelProps) {
  const [lelinkAmountTrn, setLelinkAmountTrn] = useState<number>(1.0);
  const [omaAmountTrn, setOmaAmountTrn] = useState<number>(0.6);
  const [boprealTenor, setBoprealTenor] = useState<24 | 36>(24);
  const [activeHorizon, setActiveHorizon] = useState<OperationalHorizon>('all');
  const w3 = normalizeStructuralWave3State(current.structuralWave3, current);
  const w4 = normalizeStructuralWave4State(current.structuralWave4, current);
  const showMonthly = activeHorizon === 'all' || activeHorizon === 'monthly';
  const showQuarterly = activeHorizon === 'all' || activeHorizon === 'quarterly';
  const showStructural = activeHorizon === 'all' || activeHorizon === 'structural';

  const rateMode: RateCorridorMode =
    policy.rateCorridorMode === 'real-rate-target' ? 'real-rate-target' : 'manual-tna';
  const targetRealSpreadPp = policy.targetRealSpreadPp ?? 2.0;
  const effectivePassiveTna = resolveEffectivePassiveRateTna(policy, current);
  const tem = tnaToTem(effectivePassiveTna);
  const realSpread = Number((tem - current.monthlyInflation).toFixed(2));
  const realSpreadRem = Number((tem - current.remInflation3m).toFixed(2));
  const activeRepoTna = Math.max(
    effectivePassiveTna,
    policy.activeRepoRateTna ?? Math.min(MAX_POLICY_RATE_TNA, effectivePassiveTna + 15)
  );
  const corridor = calculateRateCorridorMetrics(effectivePassiveTna, activeRepoTna);
  const minPlazoFijoTna = Math.round(policy.minPlazoFijoRateTna ?? effectivePassiveTna);
  const depositTem = tnaToTem(minPlazoFijoTna);
  const depositRealSpreadRem = Number((depositTem - current.remInflation3m).toFixed(2));
  const depositOverPolicyTna = minPlazoFijoTna - effectivePassiveTna;
  const term90DayBonusPct = normalizeTerm90DayBonusPct(policy.term90DayBonusPct);
  const termBonusTenorDays = normalizeTermBonusTenorDays(policy.termBonusTenorDays);
  const term90MigrationShare = getTermMigrationShare(term90DayBonusPct, termBonusTenorDays);
  const termTenorCostMult =
    termBonusTenorDays === 180 ? 1.12 : termBonusTenorDays === 30 ? 0.85 : 1.0;
  const term90EffectiveCostTna = Number(
    (term90DayBonusPct * term90MigrationShare * termTenorCostMult).toFixed(1)
  );
  const termTargetBucketsLabel =
    termBonusTenorDays === 30 ? 'M+2/M+3' : termBonusTenorDays === 180 ? 'M+5/M+6' : 'M+3/M+4';

  const encajeInfo = resolveDifferentiatedEncajeMetrics(policy, current);
  const productiveCreditQuotaPct = normalizeProductiveCreditQuotaPct(
    policy.productiveCreditQuotaPct ?? current.productiveCreditQuotaPct ?? 0
  );
  const stockCepoRestricted =
    policy.cepoStockDebtRestriction !== undefined
      ? Boolean(policy.cepoStockDebtRestriction)
      : Boolean(current.cepoStockDebtRestriction);
  const commercialDebtStockUsdB = current.commercialDebtStockUsdB ?? 0;
  const boprealLiabilityUsdM = current.boprealLiabilityUsdM ?? 0;

  const prevPgnmLimitPct = normalizePgnmLimitPct(current.pgnmLimitPct);
  const nextPgnmLimitPct = normalizePgnmLimitPct(policy.pgnmLimitPct);
  const pgnmReductionSteps =
    nextPgnmLimitPct < prevPgnmLimitPct ? (prevPgnmLimitPct - nextPgnmLimitPct) / 10 : 0;
  const pgnmLiquidationUsdM = pgnmReductionSteps * 350;

  const activeAnchor = current.nominalAnchor;
  const activeAnchorRegime: NominalAnchorRegime = activeAnchor?.regime ?? 'inflation-targeting';
  const bandWidthPct = normalizeFxBandWidthPct(activeAnchor?.bandWidthPct);
  const bandFloorCrawlingPct = activeAnchor?.bandFloorCrawlingPct ?? activeAnchor?.bandCrawlingPct ?? 2.0;
  const bandCeilingCrawlingPct =
    activeAnchor?.bandCeilingCrawlingPct ?? activeAnchor?.bandCrawlingPct ?? 2.0;
  const bandDefenseMode = normalizeFxBandDefenseMode(activeAnchor?.bandDefenseMode);
  const bandDefenseCapUsdM = Math.round(activeAnchor?.bandDefenseCapUsdM ?? 400);
  const anchorSwitchHasPenalty = current.month > 2;
  const auctionMetrics = calculateSterilizationAuctionMetrics(current, policy);
  const estEndogenousTrn = Number(
    (current.remuneratedLiabilitiesTrn * (auctionMetrics.effectiveLetrasTem / 100)).toFixed(2)
  );

  const blendScheme = normalizeExportBlendScheme(policy.exportBlendScheme);
  const blendSpec = EXPORT_BLEND_SPECS[blendScheme];
  const blendPesosTrn = Number(((blendSpec.officialPurchaseUsdM * current.officialFx) / 1_000_000).toFixed(2));
  const conditionalBuyStatus = computeConditionalFxBuyStatus(current, policy);
  const conditionalBuyPesosTrn = Number(
    ((conditionalBuyStatus.executedUsdM * current.officialFx) / 1_000_000).toFixed(2)
  );
  const pgnmPesosTrn = Number(((pgnmLiquidationUsdM * current.officialFx) / 1_000_000).toFixed(2));

  const spotFxBuyPesosTrn =
    policy.fxInterventionUsdM > 0
      ? (policy.fxInterventionUsdM * current.officialFx) / 1_000_000
      : 0;
  const fxBuyPesosTrn = Number(
    (spotFxBuyPesosTrn + blendPesosTrn + conditionalBuyPesosTrn + pgnmPesosTrn).toFixed(2)
  );
  const estSterilizedTrn = auctionMetrics.actualSterilizedLetrasTrn;
  const estUnsterilizedTrn = Number(
    Math.max(0, fxBuyPesosTrn - estSterilizedTrn + auctionMetrics.unrenewedStockLeakTrn).toFixed(2)
  );

  const activeCepoCount = countActiveCepoLayers(policy.cepoLayers);
  const hadCepoBefore = countActiveCepoLayers(current.cepoLayers) > 0;
  const isUnifiedFloat = activeCepoCount === 0;
  const unsafeUnification =
    hadCepoBefore && isUnifiedFloat && (current.netReservesUsdM < 0 || realSpread < 0);
  const readyForBonusUnification =
    hadCepoBefore && isUnifiedFloat && !unsafeUnification && !current.unifiedFloatBonusGranted;

  const passThroughInfo = calculateDynamicPassThroughRate(current.fxGap, isUnifiedFloat);
  const estDevalPriceImpactPp = Number(
    Math.max(0, liveOfficialDevalPct * passThroughInfo.rate).toFixed(2)
  );
  const encajeMetrics = calculateEncajeRunMetrics(current.netReservesUsdM);
  const breachesEncajeFloor =
    policy.fxInterventionUsdM < 0 &&
    current.netReservesUsdM + policy.fxInterventionUsdM < CRITICAL_NET_RESERVES_LIMIT_USD_M;

  const totalOpenRofexUsdM = activeRofexContracts.reduce((sum, c) => sum + c.notionalUsdM, 0);
  const nextMaturingRofex = activeRofexContracts[0] ?? null;

  const currencyCompetitionEnabled = Boolean(
    policy.currencyCompetitionEnabled ?? current.bimonetarism?.currencyCompetitionEnabled ?? false
  );
  const usdCreditNonExportersEnabled =
    currencyCompetitionEnabled &&
    Boolean(
      policy.usdCreditNonExportersEnabled ??
        current.bimonetarism?.usdCreditNonExportersEnabled ??
        false
    );
  const cerSharePct: CerIssuanceSharePct = normalizeCerIssuanceSharePct(
    policy.cerIssuanceSharePct ?? current.debtMicrostructure?.cerIssuanceSharePct ?? 25
  );
  const utilityTariffPace: UtilityTariffPace = normalizeUtilityTariffPace(
    policy.utilityTariffPace ?? current.unionTariff?.utilityTariffPace ?? 'gradual'
  );

  return (
    <aside
      aria-label="Palancas de Política Monetaria"
      className="bg-[#111621] border border-[#222B3B] rounded-lg flex flex-col"
    >
      <div className="px-4 py-2.5 border-b border-[#1E2636] flex items-center justify-between">
        <h2 className="font-display text-sm font-semibold text-slate-100">
          Palancas de Política Monetaria
        </h2>
        <span className="text-[11px] font-mono text-slate-400">Turno {current.month}</span>
      </div>

      <div className="p-3.5 space-y-4 flex-1">
        <PolicyHorizonToolbar
          current={current}
          boardMode={boardMode}
          activeHorizon={activeHorizon}
          onSelectHorizon={setActiveHorizon}
          delegation={delegation}
          onToggleDelegation={onToggleDelegation}
          disabled={disabled}
        />

        {standingOrderConfig && onStandingOrderChange && onRunStandingOrder && onStopStandingOrder && (
          <StandingOrderPanel
            config={standingOrderConfig}
            onChange={onStandingOrderChange}
            onRunAutoAdvance={onRunStandingOrder}
            onStopAutoAdvance={onStopStandingOrder}
            isAutoRunning={isStandingOrderRunning}
            autoStepProgress={standingOrderProgress}
            lastAlert={standingOrderAlert}
            disabled={disabled}
          />
        )}

        {boardMode === 'executive' && (
          <div
            data-testid="executive-mode-banner"
            className="p-2.5 rounded-md bg-amber-950/30 border border-amber-500/45 text-[10.5px] text-amber-100 leading-snug space-y-1"
          >
            <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-amber-300">
              Modo Ejecutivo · Directorio Técnico Activo
            </div>
            <p className="text-slate-300">
              Operás las palancas estratégicas principales (incl. Canasta Regional, Competencia de Monedas y Tarifas). PGNM, encajes diferenciados, LELINK, OMA, BOPREAL, mix CER/LECAPs, Microestructura y Comunicaciones &ldquo;A&rdquo; se calibran automáticamente.
            </p>
          </div>
        )}

        {(current.irreversibleRegime === 'strict-currency-board' ||
          current.irreversibleRegime === 'full-dollarization') && (
          <div
            data-testid="irreversible-regime-banner"
            className="p-2.5 rounded-md bg-emerald-950/35 border border-emerald-500/50 text-[10.5px] text-emerald-100 leading-snug space-y-1"
          >
            <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-emerald-300 flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 shrink-0" />
              {current.irreversibleRegime === 'strict-currency-board'
                ? 'Caja de Conversión Estricta Activa (Ley Irreversible)'
                : 'Dolarización Oficial Plena Activa (Ley Irreversible)'}
            </div>
            <p className="text-slate-300">
              {current.irreversibleRegime === 'strict-currency-board'
                ? 'Emisión monetaria al Tesoro prohibida por ley y paridad cambiaria fija respaldada 100% en reservas líquidas.'
                : 'Brecha cambiaria e inflación por devaluación erradicadas; la política monetaria soberana quedó desactivada.'}
            </p>
          </div>
        )}

        {/* Sandbox Exclusive: Manual Shock Injector */}
        {gameMode === 'sandbox' && onInjectSandboxShock && (
          <section
            aria-label="Inyectar Shock Manual (Modo Sandbox)"
            data-testid="sandbox-shock-panel"
            className="p-3 rounded-md bg-sky-950/30 border border-sky-600/50 space-y-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <FlaskConical className="w-3.5 h-3.5 text-sky-400 shrink-0" aria-hidden="true" />
                <MacroTooltip tooltipKey="sandboxMode" preferredPlacement="right">
                  <span className="text-xs font-semibold text-sky-200">
                    Inyectar Shock Manual
                  </span>
                </MacroTooltip>
              </div>
              <span className="text-[10px] font-mono text-sky-400">Laboratorio</span>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              {SANDBOX_SHOCK_PRESETS.map((preset) => {
                const toneBtn =
                  preset.tone === 'positive'
                    ? 'bg-emerald-950/50 hover:bg-emerald-900/60 border-emerald-700/60 text-emerald-200'
                    : preset.tone === 'warning'
                      ? 'bg-amber-950/50 hover:bg-amber-900/60 border-amber-700/60 text-amber-200'
                      : 'bg-red-950/50 hover:bg-red-900/60 border-red-700/60 text-red-200';
                return (
                  <button
                    key={preset.id}
                    type="button"
                    disabled={disabled}
                    data-testid={`sandbox-shock-${preset.id}`}
                    onClick={() => onInjectSandboxShock(preset.id)}
                    title={preset.description}
                    className={`px-2 py-2 rounded border text-left transition-colors cursor-pointer disabled:opacity-50 ${toneBtn}`}
                  >
                    <div className="flex items-center gap-1 text-[11px] font-semibold leading-tight">
                      <Zap className="w-3 h-3 shrink-0" aria-hidden="true" />
                      <span className="truncate">{preset.label}</span>
                    </div>
                    <div className="text-[10px] font-mono opacity-80 mt-0.5 truncate">
                      {preset.shortTag}
                    </div>
                  </button>
                );
              })}
            </div>

            {lastSandboxNotice && (
              <p
                data-testid="sandbox-shock-notice"
                className="text-[10px] font-mono text-sky-200 leading-snug pt-1.5 border-t border-sky-800/50"
              >
                {lastSandboxNotice}
              </p>
            )}
          </section>
        )}

        {/* Scenario Special Panel 1: Caja de Conversión (1 a 1) */}
        {current.scenarioId === 'caja-conversion' && (
          <section
            aria-label="Régimen de Caja de Conversión (1 a 1)"
            data-testid="currency-board-panel"
            className={`p-3 rounded-md border space-y-2 ${
              current.currencyBoardActive
                ? 'bg-violet-950/35 border-violet-500/55'
                : 'bg-emerald-950/25 border-emerald-600/45'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <Lock className="w-3.5 h-3.5 text-violet-300 shrink-0" aria-hidden="true" />
                <MacroTooltip tooltipKey="currencyBoardExit" preferredPlacement="right">
                  <span className="text-xs font-semibold text-slate-100 truncate">
                    {current.currencyBoardActive ? 'Caja de Conversión (1 a 1)' : 'Salida del 1 a 1 Ejecutada'}
                  </span>
                </MacroTooltip>
              </div>
              <span
                data-testid="currency-board-status"
                className={`text-[10px] font-mono font-semibold whitespace-nowrap shrink-0 ${
                  current.currencyBoardActive ? 'text-violet-300' : 'text-emerald-400'
                }`}
              >
                {current.currencyBoardActive ? '$1,00 = USD 1' : `Flotante $${formatFx(current.officialFx)}`}
              </span>
            </div>

            {current.currencyBoardActive ? (
              <>
                <p className="text-[11px] text-slate-300 leading-snug">
                  Paridad legal rígida: emisión sin respaldo bloqueada y drenaje de <strong className="text-red-300">-USD 600M/mes</strong> con recesión (ITCRM {formatNumber(current.itcrm, 1)}). Elegí cuándo y cómo abandonar el 1 a 1:
                </p>
                {onExitCurrencyBoard && (
                  <div className="grid grid-cols-1 gap-1.5 pt-1">
                    <button
                      type="button"
                      disabled={disabled}
                      data-testid="exit-convertibility-float"
                      onClick={() => onExitCurrencyBoard('managed-float')}
                      className="w-full px-2.5 py-1.5 rounded bg-violet-600 hover:bg-violet-500 text-white text-[11px] font-semibold transition-colors cursor-pointer disabled:opacity-50"
                    >
                      Salir a Flotación Administrada ($1,00 → $1,65)
                    </button>
                    <button
                      type="button"
                      disabled={disabled}
                      data-testid="exit-convertibility-bands"
                      onClick={() => onExitCurrencyBoard('fx-bands')}
                      className="w-full px-2.5 py-1.5 rounded bg-[#171E2C] hover:bg-[#1F293B] border border-violet-500/60 text-violet-200 text-[11px] font-semibold transition-colors cursor-pointer disabled:opacity-50"
                    >
                      Salir a Bandas Cambiarias ($1,00 → $1,75)
                    </button>
                  </div>
                )}
              </>
            ) : (
              <p className="text-[11px] text-emerald-200 leading-snug">
                {lastScenarioNotice ||
                  'Convertibilidad abandonada: mantené IPC <2,5%, Reservas >USD 8.000M y Actividad >102 pts al Mes 48.'}
              </p>
            )}
          </section>
        )}

        {/* Scenario Special Panel 2: Súper Ciclo de Commodities & Enfermedad Holandesa */}
        {current.scenarioId === 'super-ciclo-commodities' && (
          <section
            aria-label="Súper Ciclo de Commodities y Enfermedad Holandesa"
            data-testid="super-cycle-panel"
            className={`p-3 rounded-md border space-y-1.5 ${
              current.dutchDiseaseActive || current.commodityCrashTriggered
                ? 'bg-amber-950/35 border-amber-500/60'
                : 'bg-emerald-950/25 border-emerald-600/45'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <TrendingUp className="w-3.5 h-3.5 text-emerald-400 shrink-0" aria-hidden="true" />
                <MacroTooltip tooltipKey="dutchDiseaseCycle" preferredPlacement="right">
                  <span className="text-xs font-semibold text-slate-100 truncate">
                    {current.commodityCrashTriggered
                      ? 'Fase 2 · Reversión del Ciclo'
                      : `Fase 1 · Bonanza (Mes ${current.month}/20)`}
                  </span>
                </MacroTooltip>
              </div>
              <span className="text-[10px] font-mono font-semibold text-emerald-300 whitespace-nowrap shrink-0">
                Índice {current.globalContext.commoditiesIndex} pts
              </span>
            </div>
            <p className="text-[11px] text-slate-300 leading-snug">
              {current.commodityCrashTriggered
                ? 'Commodities deprimidos (78 pts). Protegé Reservas Netas ≥USD 12.000M, IPC <2,0% y Actividad >98 pts.'
                : current.dutchDiseaseActive
                  ? '⚠ ENFERMEDAD HOLANDESA ACTIVA (ITCRM <75): caída industrial (-1,2 pts) y enojo del Ministro (-8 pts).'
                  : `Colchón objetivo pre-Mes 21: >USD 18.000M (actual ${formatUsdM(current.netReservesUsdM)}). Evitá ITCRM <75.`}
            </p>
          </section>
        )}

        {/* Scenario Special Panel 3: Silla Caliente / Relevo de Emergencia */}
        {current.scenarioId === 'silla-caliente' && (
          <section
            aria-label="Silla Caliente Relevo de Emergencia"
            data-testid="hot-seat-panel"
            className="p-3 rounded-md bg-red-950/35 border border-red-600/55 space-y-1.5"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <Flame className="w-3.5 h-3.5 text-red-400 shrink-0" aria-hidden="true" />
                <MacroTooltip tooltipKey="hotSeatMandate" preferredPlacement="right">
                  <span className="text-xs font-semibold text-red-200 truncate">
                    Silla Caliente · Impacto 2×
                  </span>
                </MacroTooltip>
              </div>
              <span className="text-[10px] font-mono font-semibold text-amber-300 whitespace-nowrap shrink-0">
                Mes {current.month}/48
              </span>
            </div>
            <p className="text-[11px] text-red-100/90 leading-snug">
              Cada decisión cuenta <strong className="text-white">el doble (2×)</strong> en expectativas y credibilidad. Meta Mes 48: Reservas &gt;USD 1.000M, IPC &lt;2,5% y Credibilidad &gt;60%.
            </p>
          </section>
        )}

        {/* 0. Official Nominal Anchor Regime */}
        {showStructural && activeAnchor && onSwitchNominalAnchor && (
          <section
            aria-label="Ancla Nominal Oficial"
            data-testid="policy-anchor-section"
            className="p-2.5 rounded-md bg-[#0E131D] border border-[#222B3B] space-y-2"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <Anchor className="w-3.5 h-3.5 text-amber-400 shrink-0" aria-hidden="true" />
                <MacroTooltip tooltipKey="nominalAnchor" preferredPlacement="right">
                  <span className="text-xs font-semibold text-slate-200 truncate">
                    Ancla Nominal
                  </span>
                </MacroTooltip>
              </div>
              <span className="text-[10px] font-mono text-amber-300 whitespace-nowrap shrink-0">
                {activeAnchorRegime === 'inflation-targeting'
                  ? `Meta IPC ≤ ${formatNumber(activeAnchor.inflationTargetMonthlyPct, 1)}%`
                  : activeAnchorRegime === 'monetary-aggregates'
                    ? `Tope Base $${formatNumber(activeAnchor.monetaryBaseCapTrn, 1)}B`
                    : activeAnchorRegime === 'regional-basket'
                      ? 'USD / BRL / EUR-CNY'
                      : `Banda $${formatFx(activeAnchor.bandFloorFx)}–$${formatFx(activeAnchor.bandCeilingFx)}`}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-1">
              {(
                [
                  'inflation-targeting',
                  'monetary-aggregates',
                  'fx-bands',
                  'regional-basket',
                ] as NominalAnchorRegime[]
              ).map((regimeKey) => {
                const isActive = activeAnchorRegime === regimeKey;
                const meta = NOMINAL_ANCHOR_META[regimeKey];
                return (
                  <button
                    key={regimeKey}
                    type="button"
                    disabled={disabled || isActive}
                    data-testid={`policy-anchor-${regimeKey}`}
                    aria-pressed={isActive}
                    title={
                      !isActive && anchorSwitchHasPenalty
                        ? `Cambiar a ${meta.label} (-${NOMINAL_ANCHOR_SWITCH_PENALTY_PTS} pts Credibilidad)`
                        : meta.label
                    }
                    onClick={() => onSwitchNominalAnchor(regimeKey)}
                    className={`px-1.5 py-1.5 rounded text-[10px] font-mono font-semibold border transition-colors whitespace-nowrap truncate ${
                      isActive
                        ? 'bg-amber-500/20 border-amber-500/70 text-amber-300 cursor-default'
                        : 'bg-[#131A27] border-[#263247] text-slate-400 hover:text-slate-100 hover:border-amber-500/40 cursor-pointer disabled:opacity-50'
                    }`}
                  >
                    {meta.shortLabel}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between gap-2 text-[10px] font-mono text-slate-400">
              <span>
                {activeAnchorRegime === 'inflation-targeting'
                  ? activeAnchor.inflationMissStreak > 0
                    ? `Desvío: ${activeAnchor.inflationMissStreak} mes(es)`
                    : `Racha meta: ${activeAnchor.inflationHitStreak % 3}/3`
                  : activeAnchorRegime === 'monetary-aggregates'
                    ? `Base actual: $${formatNumber(current.monetaryBaseTrn, 2)}B`
                    : activeAnchorRegime === 'regional-basket'
                      ? 'Amortigua 45% shock Brasil'
                      : activeAnchor.bandBroken
                        ? 'Banda perforada (corrida)'
                        : `Oficial: $${formatFx(current.officialFx)}`}
              </span>
              {anchorSwitchHasPenalty ? (
                <span className="text-red-400/90 shrink-0">
                  Cambiar: -{NOMINAL_ANCHOR_SWITCH_PENALTY_PTS} Cred.
                </span>
              ) : (
                <span className="text-emerald-400/90 shrink-0">Sin penalización (M1-2)</span>
              )}
            </div>

            {activeAnchorRegime === 'fx-bands' && onUpdateFxBandConfig && (
              <div
                data-testid="fx-bands-config-panel"
                className="p-2 rounded bg-[#0B0E14] border border-[#1E2636] space-y-2"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1 text-[10px] font-mono">
                    <span className="text-slate-300 font-medium">Amplitud de Banda</span>
                    <span className="text-amber-300 font-semibold">±{bandWidthPct}%</span>
                  </div>
                  <div className="grid grid-cols-5 gap-1">
                    {([5, 10, 15, 25, 30] as FxBandWidthPct[]).map((width) => {
                      const active = bandWidthPct === width;
                      return (
                        <button
                          key={width}
                          type="button"
                          disabled={disabled}
                          data-testid={`fx-band-width-${width}`}
                          aria-pressed={active}
                          onClick={() => onUpdateFxBandConfig({ bandWidthPct: width })}
                          className={`py-1 rounded text-[10px] font-mono font-semibold border transition-colors cursor-pointer disabled:opacity-50 ${
                            active
                              ? 'bg-amber-500/20 border-amber-500/70 text-amber-300'
                              : 'bg-[#131A27] border-[#263247] text-slate-400 hover:text-slate-100'
                          }`}
                        >
                          ±{width}%
                        </button>
                      );
                    })}
                  </div>
                </div>

                {boardMode === 'full' && (
                <div className="space-y-1">
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <div className="flex items-center justify-between gap-1 mb-1 text-[10px] font-mono">
                        <label htmlFor="fx-band-floor-crawl-slider" className="text-slate-300 font-medium cursor-pointer truncate">
                          Piso/Centro
                        </label>
                        <span className="text-emerald-300 font-semibold tabular-nums">
                          {formatNumber(bandFloorCrawlingPct, 1)}%
                        </span>
                      </div>
                      <input
                        id="fx-band-floor-crawl-slider"
                        data-testid="fx-band-floor-crawl-slider"
                        type="range"
                        min={0}
                        max={15}
                        step={0.5}
                        disabled={disabled}
                        value={bandFloorCrawlingPct}
                        onChange={(e) => onUpdateFxBandConfig({ bandFloorCrawlingPct: Number(e.target.value) })}
                        className="terminal-slider"
                      />
                    </div>
                    <div>
                      <div className="flex items-center justify-between gap-1 mb-1 text-[10px] font-mono">
                        <label htmlFor="fx-band-ceiling-crawl-slider" className="text-slate-300 font-medium cursor-pointer truncate">
                          Techo Banda
                        </label>
                        <span className="text-amber-300 font-semibold tabular-nums">
                          {formatNumber(bandCeilingCrawlingPct, 1)}%
                        </span>
                      </div>
                      <input
                        id="fx-band-ceiling-crawl-slider"
                        data-testid="fx-band-ceiling-crawl-slider"
                        type="range"
                        min={0}
                        max={15}
                        step={0.5}
                        disabled={disabled}
                        value={bandCeilingCrawlingPct}
                        onChange={(e) => onUpdateFxBandConfig({ bandCeilingCrawlingPct: Number(e.target.value) })}
                        className="terminal-slider"
                      />
                    </div>
                  </div>
                  <div className="text-[9.5px] font-mono text-slate-400 flex items-center justify-between gap-2">
                    <span>Crawling asimétrico</span>
                    <span
                      className={
                        bandCeilingCrawlingPct > bandFloorCrawlingPct
                          ? 'text-sky-300'
                          : bandCeilingCrawlingPct < bandFloorCrawlingPct
                            ? 'text-amber-300'
                            : 'text-slate-400'
                      }
                    >
                      {bandCeilingCrawlingPct > bandFloorCrawlingPct
                        ? `Ensancha +${formatNumber(bandCeilingCrawlingPct - bandFloorCrawlingPct, 1)} pp/mes`
                        : bandCeilingCrawlingPct < bandFloorCrawlingPct
                          ? `Estrecha -${formatNumber(bandFloorCrawlingPct - bandCeilingCrawlingPct, 1)} pp/mes`
                          : 'Paralelo'}
                    </span>
                  </div>
                </div>
                )}

                <div>
                  <div className="flex items-center justify-between gap-2 mb-1 text-[10px] font-mono">
                    <span className="text-slate-300 font-medium">Defensa del Techo</span>
                    <span className="text-slate-400 tabular-nums">
                      {bandDefenseMode === 'full-defense'
                        ? 'Ilimitada'
                        : bandDefenseMode === 'cap-400m'
                          ? `Máx ${formatInteger(bandDefenseCapUsdM)}M/turno`
                          : bandDefenseMode === 'informative-band'
                            ? '0M (+15 pp TNA)'
                            : 'USD 0M'}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    {(
                      [
                        { id: 'full-defense', label: 'Def. Total' },
                        { id: 'cap-400m', label: 'Acotada' },
                        { id: 'informative-band', label: 'Informativa' },
                      ] as Array<{ id: FxBandDefenseMode; label: string }>
                    ).map((opt) => {
                      const active = bandDefenseMode === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={disabled}
                          data-testid={`fx-band-defense-${opt.id}`}
                          aria-pressed={active}
                          onClick={() => onUpdateFxBandConfig({ bandDefenseMode: opt.id })}
                          className={`px-1 py-1 rounded text-[10px] font-mono font-semibold border transition-colors whitespace-nowrap truncate cursor-pointer disabled:opacity-50 ${
                            active
                              ? 'bg-sky-500/20 border-sky-500/70 text-sky-200'
                              : 'bg-[#131A27] border-[#263247] text-slate-400 hover:text-slate-100'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>

                  {bandDefenseMode === 'cap-400m' && (
                    <div
                      data-testid="fx-band-defense-cap-control"
                      className="mt-1.5 pt-1.5 border-t border-[#1A2230] space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2 text-[10px] font-mono tabular-nums">
                        <label htmlFor="fx-band-defense-cap-slider" className="text-slate-300 cursor-pointer">
                          Tope venta Spot / turno
                        </label>
                        <span
                          data-testid="fx-band-defense-cap-value"
                          className="text-sky-300 font-semibold"
                        >
                          USD {formatInteger(bandDefenseCapUsdM)}M
                        </span>
                      </div>
                      <input
                        id="fx-band-defense-cap-slider"
                        data-testid="fx-band-defense-cap-slider"
                        type="range"
                        min={100}
                        max={2000}
                        step={50}
                        disabled={disabled}
                        value={bandDefenseCapUsdM}
                        onChange={(e) =>
                          onUpdateFxBandConfig({ bandDefenseCapUsdM: Number(e.target.value) })
                        }
                        className="terminal-slider"
                      />
                      <div className="flex items-center justify-between gap-1 text-[9.5px] font-mono text-slate-500">
                        <span>100M</span>
                        <span>Desliza si supera</span>
                        <span>2.000M</span>
                      </div>
                    </div>
                  )}
                </div>

                {liveCeilingDefenseUsdM !== undefined && (
                  <div
                    data-testid="fx-band-ceiling-defense-readout"
                    className="pt-1 border-t border-[#1A2230] flex items-center justify-between gap-2 text-[10px] font-mono tabular-nums"
                  >
                    <span className="text-slate-400">Venta techo proyectada</span>
                    <span className={liveCeilingDefenseUsdM > 0 ? 'text-amber-300 font-semibold' : 'text-emerald-400'}>
                      {liveCeilingDefenseUsdM > 0 ? `-${formatUsdM(liveCeilingDefenseUsdM)}` : 'USD 0M'}
                    </span>
                  </div>
                )}
              </div>
            )}

            {(lastAnchorNotice || activeAnchor.lastAnchorEvent) && (
              <p
                data-testid="policy-anchor-notice"
                className="text-[10px] text-slate-300 leading-snug pt-1.5 border-t border-[#1E2636]"
              >
                {lastAnchorNotice || activeAnchor.lastAnchorEvent}
              </p>
            )}
          </section>
        )}

        {/* 1. Interest Rate Corridor (Pases Pasivos Floor vs Pases Activos Ceiling) */}
        {showMonthly && (
        <section className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <MacroTooltip tooltipKey="rateCorridor" preferredPlacement="right">
              <span className="text-xs font-semibold text-slate-200 whitespace-nowrap">
                Corredor de Tasas
              </span>
            </MacroTooltip>
            <span
              data-testid="rate-corridor-badge"
              className={`text-[10px] font-mono font-semibold whitespace-nowrap shrink-0 ${
                corridor.regime === 'narrow'
                  ? 'text-emerald-400'
                  : corridor.regime === 'wide'
                    ? 'text-amber-400'
                    : 'text-sky-300'
              }`}
            >
              {corridor.label} ({corridor.spreadPts} pts)
            </span>
          </div>

          {/* Corridor Mode Toggle: Manual TNA vs Real Spread Target over REM */}
          <div
            role="radiogroup"
            aria-label="Modo del Corredor de Tasas"
            data-testid="rate-corridor-mode-toggle"
            className="grid grid-cols-2 gap-1 p-1 bg-[#0B0E14] border border-[#1E2636] rounded-md"
          >
            <button
              type="button"
              role="radio"
              aria-checked={rateMode === 'manual-tna'}
              data-testid="rate-mode-manual-btn"
              disabled={disabled}
              onClick={() => onChange({ rateCorridorMode: 'manual-tna' })}
              className={`py-1 px-2 rounded text-[10.5px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                rateMode === 'manual-tna'
                  ? 'bg-amber-500 text-slate-950 font-semibold'
                  : 'text-slate-400 hover:text-slate-100 hover:bg-[#171E2C]'
              }`}
            >
              TNA Manual
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={rateMode === 'real-rate-target'}
              data-testid="rate-mode-real-spread-btn"
              disabled={disabled}
              onClick={() => {
                const autoTna = computeTnaForRealSpread(current.remInflation3m, targetRealSpreadPp);
                onChange({
                  rateCorridorMode: 'real-rate-target',
                  targetRealSpreadPp,
                  policyRateTna: autoTna,
                  activeRepoRateTna: Math.max(autoTna, activeRepoTna),
                });
              }}
              className={`py-1 px-2 rounded text-[10.5px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                rateMode === 'real-rate-target'
                  ? 'bg-sky-500 text-slate-950 font-semibold'
                  : 'text-slate-400 hover:text-slate-100 hover:bg-[#171E2C]'
              }`}
            >
              Spread Real (REM)
            </button>
          </div>

          {rateMode === 'real-rate-target' && (
            <div className="p-2 rounded bg-[#0E131D] border border-sky-500/40 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="target-real-spread-slider"
                  className="text-[11px] font-medium text-sky-200 cursor-pointer"
                >
                  Spread Real Objetivo (sobre REM)
                </label>
                <span className="font-mono tabular-nums text-xs font-semibold text-sky-300 shrink-0">
                  {targetRealSpreadPp >= 0 ? `+${formatNumber(targetRealSpreadPp, 1)}` : formatNumber(targetRealSpreadPp, 1)} pp
                </span>
              </div>
              <input
                id="target-real-spread-slider"
                data-testid="slider-target-real-spread"
                type="range"
                min={MIN_TARGET_REAL_SPREAD_PP}
                max={MAX_TARGET_REAL_SPREAD_PP}
                step={0.5}
                disabled={disabled}
                value={targetRealSpreadPp}
                onChange={(e) => {
                  const nextSpread = Number(e.target.value);
                  const autoTna = computeTnaForRealSpread(current.remInflation3m, nextSpread);
                  onChange({
                    rateCorridorMode: 'real-rate-target',
                    targetRealSpreadPp: nextSpread,
                    policyRateTna: autoTna,
                    activeRepoRateTna: Math.max(autoTna, activeRepoTna),
                  });
                }}
                className="terminal-slider"
              />
              <div className="flex items-center justify-between text-[10px] font-mono tabular-nums text-slate-400">
                <span>REM 3M: {formatNumber(current.remInflation3m, 1)}%</span>
                <span className="text-sky-300 font-semibold">Auto: {effectivePassiveTna}% TNA</span>
              </div>
            </div>
          )}

          {/* Floor: Pases Pasivos */}
          <div>
            <div className="flex items-center justify-between gap-2 mb-1">
              <MacroTooltip tooltipKey="policyRate" preferredPlacement="right">
                <label htmlFor="tna-slider" className="text-[11px] font-medium text-slate-300 cursor-pointer">
                  Pases Pasivos (Piso)
                </label>
              </MacroTooltip>
              <span className="font-mono tabular-nums text-xs font-semibold text-amber-400 shrink-0">
                {effectivePassiveTna}%
              </span>
            </div>

            <input
              id="tna-slider"
              data-testid="slider-pases-pasivos"
              type="range"
              min={10}
              max={MAX_POLICY_RATE_TNA}
              step={1}
              disabled={disabled || rateMode === 'real-rate-target'}
              value={effectivePassiveTna}
              onChange={(e) => {
                const nextPassive = Number(e.target.value);
                const nextActive = Math.max(nextPassive, activeRepoTna);
                onChange({ policyRateTna: nextPassive, activeRepoRateTna: nextActive });
              }}
              className="terminal-slider"
            />
          </div>

          {/* Ceiling: Pases Activos */}
          <div>
            <div className="flex items-center justify-between gap-2 mb-1">
              <label
                htmlFor="active-repo-slider"
                className="text-[11px] font-medium text-slate-300 cursor-pointer"
              >
                Pases Activos (Techo)
              </label>
              <span className="font-mono tabular-nums text-xs font-semibold text-sky-300 shrink-0">
                {activeRepoTna}%
              </span>
            </div>

            <input
              id="active-repo-slider"
              data-testid="slider-pases-activos"
              type="range"
              min={effectivePassiveTna}
              max={MAX_POLICY_RATE_TNA}
              step={1}
              disabled={disabled}
              value={activeRepoTna}
              onChange={(e) => {
                const nextActive = Math.max(effectivePassiveTna, Number(e.target.value));
                onChange({ activeRepoRateTna: nextActive });
              }}
              className="terminal-slider"
            />
          </div>

          {/* Independent Retail Time Deposit Floor (Plazo Fijo Minorista) */}
          {boardMode === 'full' && (
          <>
          <div className="pt-1.5 border-t border-[#1A2230]">
            <div className="flex items-center justify-between gap-2 mb-1">
              <label
                htmlFor="min-plazo-fijo-slider"
                className="text-[11px] font-medium text-slate-200 cursor-pointer"
              >
                Tasa Mínima Plazo Fijo Minorista
              </label>
              <span
                data-testid="min-plazo-fijo-value"
                className="font-mono tabular-nums text-xs font-semibold text-emerald-400 shrink-0"
              >
                {minPlazoFijoTna}%
              </span>
            </div>

            <input
              id="min-plazo-fijo-slider"
              data-testid="slider-min-plazo-fijo"
              type="range"
              min={10}
              max={MAX_POLICY_RATE_TNA}
              step={1}
              disabled={disabled}
              value={minPlazoFijoTna}
              onChange={(e) => onChange({ minPlazoFijoRateTna: Number(e.target.value) })}
              className="terminal-slider"
            />

            <div className="mt-1 flex items-center justify-between gap-2 text-[10px] font-mono tabular-nums text-slate-400">
              <span>
                TEM {formatNumber(depositTem, 2)}% (vs REM{' '}
                {depositRealSpreadRem >= 0
                  ? `+${formatNumber(depositRealSpreadRem, 2)}`
                  : formatNumber(depositRealSpreadRem, 2)}{' '}
                pp)
              </span>
              <span
                className={`shrink-0 ${
                  depositOverPolicyTna > 25 ? 'text-amber-400' : 'text-emerald-400/90'
                }`}
              >
                {depositOverPolicyTna > 25 ? 'Fricción leve Bancos' : 'Sin emisión Letras'}
              </span>
            </div>
          </div>

          {/* Organic Maturity Curve: Term Premium over Pases for 30 / 90 / 180-day placements */}
          <div className="pt-1.5 border-t border-[#1A2230] space-y-1.5" data-testid="term-90d-bonus-section">
            <div className="flex items-center justify-between gap-2">
              <MacroTooltip tooltipKey="term90DayBonus" preferredPlacement="right">
                <span className="text-[11px] font-medium text-slate-200">
                  Premio por Plazo ({termBonusTenorDays}d)
                </span>
              </MacroTooltip>
              <span className="font-mono tabular-nums text-[10.5px] font-semibold text-sky-300 shrink-0">
                {term90DayBonusPct > 0
                  ? `+${term90DayBonusPct}% (+${formatNumber(term90EffectiveCostTna, 1)} ef.)`
                  : '0% (1D)'}
              </span>
            </div>

            {/* Tenor Selector: 30d / 90d / 180d */}
            <div
              role="radiogroup"
              aria-label="Plazo objetivo de Letras"
              data-testid="term-bonus-tenor-group"
              className="grid grid-cols-3 gap-1"
            >
              {TERM_BONUS_TENOR_OPTIONS.map((days) => {
                const active = termBonusTenorDays === days;
                return (
                  <button
                    key={days}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    disabled={disabled}
                    data-testid={`term-bonus-tenor-${days}`}
                    onClick={() => onChange({ termBonusTenorDays: days })}
                    className={`py-1 rounded text-[10px] font-mono font-semibold border transition-colors cursor-pointer disabled:opacity-50 ${
                      active
                        ? 'bg-amber-500/20 border-amber-500/70 text-amber-200'
                        : 'bg-[#0E131D] border-[#222B3B] text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    {days} días
                  </button>
                );
              })}
            </div>

            {/* Premium Selector: 0% / +5% / +10% / +15% */}
            <div className="grid grid-cols-4 gap-1">
              {TERM_90_DAY_BONUS_OPTIONS.map((pct) => {
                const active = term90DayBonusPct === pct;
                return (
                  <button
                    key={pct}
                    type="button"
                    disabled={disabled}
                    data-testid={`term-90d-bonus-${pct}`}
                    aria-pressed={active}
                    onClick={() => onChange({ term90DayBonusPct: pct })}
                    className={`py-1 rounded text-[10px] font-mono font-semibold border transition-colors cursor-pointer disabled:opacity-50 ${
                      active
                        ? 'bg-sky-500/20 border-sky-500/70 text-sky-200'
                        : 'bg-[#131A27] border-[#263247] text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    {pct === 0 ? '0%' : `+${pct}%`}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between gap-2 text-[10px] font-mono text-slate-400">
              <span>
                {term90DayBonusPct > 0
                  ? `Migra ${Math.round(term90MigrationShare * 100)}% de Pases 1D a ${termBonusTenorDays}D`
                  : '100% concentración en Pases 1D'}
              </span>
              <span className={term90DayBonusPct > 0 ? 'text-emerald-400 shrink-0' : 'text-slate-500 shrink-0'}>
                {term90DayBonusPct > 0 ? `Descomprime → ${termTargetBucketsLabel}` : 'Sin premio'}
              </span>
            </div>
          </div>
          </>
          )}

          <div
            data-testid="rate-corridor-summary"
            className="px-2.5 py-1.5 bg-[#171E2C] rounded text-[11px] font-mono tabular-nums space-y-1"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-400">Call Interbancario / TEM</span>
              <span className="text-slate-100 font-medium">
                {formatNumber(corridor.callRateTna, 1)}% · {formatNumber(tem, 2)}%
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-400">Spread real vs IPC / REM</span>
              <span className={realSpread >= 0 ? 'text-emerald-400 font-medium' : 'text-red-400 font-medium'}>
                {realSpread >= 0 ? `+${formatNumber(realSpread, 2)}` : formatNumber(realSpread, 2)} /{' '}
                {realSpreadRem >= 0 ? `+${formatNumber(realSpreadRem, 2)}` : formatNumber(realSpreadRem, 2)} pp
              </span>
            </div>
            <div className="flex items-center justify-between gap-2 text-[10px]">
              <span className="text-slate-400">
                {corridor.regime === 'narrow'
                  ? 'Bancos +3 · Mayor costo liquidez BCRA'
                  : corridor.regime === 'wide'
                    ? 'Ahorro BCRA · Volatilidad crediticia'
                    : 'Call interbancario equilibrado'}
              </span>
              <span className="text-slate-300 whitespace-nowrap shrink-0">+${formatNumber(estEndogenousTrn, 2)} B</span>
            </div>
          </div>
        </section>
        )}

        {/* 2. Differentiated Reserve Requirements & Productive Credit */}
        {showQuarterly && boardMode === 'full' && (
        <section className="pt-3 border-t border-[#1E2636] space-y-2.5">
          {delegation.encajes && (
            <div className="text-[10px] font-mono text-emerald-300 bg-emerald-950/30 border border-emerald-500/40 rounded px-2 py-1">
              Encajes y PGNM delegados al Directorio Técnico (calibración automática al ejecutar el mes).
            </div>
          )}
          <div className="flex items-center justify-between gap-2">
            <MacroTooltip tooltipKey="differentiatedEncajes" preferredPlacement="right">
              <span className="text-xs font-medium text-slate-200 cursor-pointer">
                Encajes Diferenciados
              </span>
            </MacroTooltip>
            <span
              data-testid="encaje-composite-value"
              className={`font-mono tabular-nums text-xs font-semibold shrink-0 ${
                encajeInfo.compositeEncajePct > 40 ? 'text-red-400' : 'text-slate-100'
              }`}
            >
              {encajeInfo.compositeEncajePct}% prom.
            </span>
          </div>

          <div className="p-2 rounded bg-[#0E131D] border border-[#222B3B] space-y-2">
            {/* Vista Pesos */}
            <div>
              <div className="flex items-center justify-between gap-2 text-[10.5px]">
                <label htmlFor="encaje-vista-slider" className="text-slate-300 cursor-pointer">
                  Encaje Pesos Vista
                </label>
                <span className="font-mono tabular-nums text-amber-300 font-semibold">
                  {encajeInfo.sightPct}%
                </span>
              </div>
              <input
                id="encaje-vista-slider"
                data-testid="slider-encaje-vista"
                type="range"
                min={10}
                max={70}
                step={1}
                disabled={disabled}
                value={encajeInfo.sightPct}
                onChange={(e) => {
                  const nextSight = Number(e.target.value);
                  onChange({
                    encajePesoSightPct: nextSight,
                    encajePesoTermPct: encajeInfo.termPct,
                    encajeUsdPct: encajeInfo.usdPct,
                    reserveRequirementPct: computeCompositeEncajeFromParts(
                      nextSight,
                      encajeInfo.termPct,
                      encajeInfo.usdPct,
                      encajeInfo.bondIntegrationPct
                    ),
                  });
                }}
                className="terminal-slider"
              />
            </div>

            {/* Plazo Fijo Pesos + Treasury Bond Integration */}
            <div>
              <div className="flex items-center justify-between gap-2 text-[10.5px]">
                <label htmlFor="encaje-plazo-slider" className="text-slate-300 cursor-pointer">
                  Encaje Pesos Plazo Fijo
                </label>
                <span className="font-mono tabular-nums text-sky-300 font-semibold">
                  {encajeInfo.termPct}%
                </span>
              </div>
              <input
                id="encaje-plazo-slider"
                data-testid="slider-encaje-plazo"
                type="range"
                min={5}
                max={50}
                step={1}
                disabled={disabled}
                value={encajeInfo.termPct}
                onChange={(e) => {
                  const nextTerm = Number(e.target.value);
                  onChange({
                    encajePesoSightPct: encajeInfo.sightPct,
                    encajePesoTermPct: nextTerm,
                    encajeUsdPct: encajeInfo.usdPct,
                    reserveRequirementPct: computeCompositeEncajeFromParts(
                      encajeInfo.sightPct,
                      nextTerm,
                      encajeInfo.usdPct,
                      encajeInfo.bondIntegrationPct
                    ),
                  });
                }}
                className="terminal-slider"
              />
              <div className="mt-1.5 flex items-center justify-between gap-2 text-[10px]">
                <label htmlFor="encaje-bond-integration" className="text-slate-400 cursor-pointer">
                  Integración Títulos Tesoro
                </label>
                <span className="font-mono tabular-nums text-emerald-300 font-semibold">
                  {encajeInfo.bondIntegrationPct}%
                </span>
              </div>
              <input
                id="encaje-bond-integration"
                data-testid="slider-encaje-bond-integration"
                type="range"
                min={0}
                max={40}
                step={5}
                disabled={disabled}
                value={encajeInfo.bondIntegrationPct}
                onChange={(e) => {
                  const nextBond = Number(e.target.value);
                  onChange({
                    encajePesoSightPct: encajeInfo.sightPct,
                    encajePesoTermPct: encajeInfo.termPct,
                    encajeUsdPct: encajeInfo.usdPct,
                    termEncajeBondIntegrationPct: nextBond,
                    reserveRequirementPct: computeCompositeEncajeFromParts(
                      encajeInfo.sightPct,
                      encajeInfo.termPct,
                      encajeInfo.usdPct,
                      nextBond
                    ),
                  });
                }}
                className="terminal-slider"
              />
            </div>

            {/* Encaje Dólares */}
            <div>
              <div className="flex items-center justify-between gap-2 text-[10.5px]">
                <label htmlFor="encaje-usd-slider" className="text-slate-300 cursor-pointer">
                  Encaje Dólares
                </label>
                <span className="font-mono tabular-nums text-emerald-300 font-semibold">
                  {encajeInfo.usdPct}%
                </span>
              </div>
              <input
                id="encaje-usd-slider"
                data-testid="slider-encaje-usd"
                type="range"
                min={10}
                max={60}
                step={1}
                disabled={disabled}
                value={encajeInfo.usdPct}
                onChange={(e) => {
                  const nextUsd = Number(e.target.value);
                  onChange({
                    encajePesoSightPct: encajeInfo.sightPct,
                    encajePesoTermPct: encajeInfo.termPct,
                    encajeUsdPct: nextUsd,
                    reserveRequirementPct: computeCompositeEncajeFromParts(
                      encajeInfo.sightPct,
                      encajeInfo.termPct,
                      nextUsd,
                      encajeInfo.bondIntegrationPct
                    ),
                  });
                }}
                className="terminal-slider"
              />
            </div>

            <div className="pt-1 border-t border-[#1A2230] flex items-center justify-between text-[10px] font-mono tabular-nums text-slate-400">
              <span>Encaje efectivo: {encajeInfo.effectiveLiquidityEncajePct}%</span>
              <span className={encajeInfo.compositeEncajePct > 40 ? 'text-red-400' : 'text-slate-400'}>
                {encajeInfo.compositeEncajePct > 40 ? 'Alerta ADEBA (>40%)' : `Colchón USD ${formatUsdM(encajeInfo.usdEncajeTargetUsdM)}`}
              </span>
            </div>
          </div>

          {/* Cupo de Crédito Productivo / PyME */}
          <div className="pt-1 border-t border-[#1A2230]" data-testid="productive-credit-section">
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <MacroTooltip tooltipKey="productiveCreditQuota" preferredPlacement="right">
                <span className="text-[11px] font-medium text-slate-200 whitespace-nowrap">
                  Cupo Crédito Productivo / PyME
                </span>
              </MacroTooltip>
              <span className="font-mono tabular-nums text-[10.5px] font-semibold text-emerald-300 shrink-0">
                {productiveCreditQuotaPct}%
              </span>
            </div>
            <div className="grid grid-cols-4 gap-1">
              {PRODUCTIVE_CREDIT_QUOTA_OPTIONS.map((pct) => {
                const active = productiveCreditQuotaPct === pct;
                return (
                  <button
                    key={pct}
                    type="button"
                    disabled={disabled}
                    data-testid={`productive-credit-${pct}`}
                    aria-pressed={active}
                    onClick={() => onChange({ productiveCreditQuotaPct: pct })}
                    className={`py-1 rounded text-[10px] font-mono font-semibold border transition-colors cursor-pointer disabled:opacity-50 ${
                      active
                        ? 'bg-emerald-500/20 border-emerald-500/70 text-emerald-300'
                        : 'bg-[#131A27] border-[#263247] text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    {pct}%
                  </button>
                );
              })}
            </div>
            <div className="mt-1 flex items-center justify-between gap-2 text-[10px] font-mono text-slate-400 tabular-nums">
              <span>
                {productiveCreditQuotaPct > 0
                  ? `Amortigua -${Math.round(encajeInfo.activityReliefRatio * 100)}% freno por tasa`
                  : 'Sin deducción condicionada'}
              </span>
              {productiveCreditQuotaPct > 0 && (
                <span className="text-emerald-400 shrink-0">
                  Min. +{encajeInfo.productiveCreditMinistryDelta}
                </span>
              )}
            </div>
          </div>

          {/* Bank FX Position Cap (Límite PGNM Bancos) */}
          <div className="pt-2 border-t border-[#1A2230]" data-testid="pgnm-limit-section">
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <MacroTooltip tooltipKey="pgnmLimit" preferredPlacement="right">
                <span className="text-[11px] font-medium text-slate-200">
                  Límite PGNM Bancos
                </span>
              </MacroTooltip>
              <span className="font-mono tabular-nums text-[10.5px] font-semibold text-amber-300 shrink-0">
                {nextPgnmLimitPct}% patrim.
              </span>
            </div>
            <div className="grid grid-cols-4 gap-1">
              {PGNM_LIMIT_OPTIONS.map((pct) => {
                const active = nextPgnmLimitPct === pct;
                return (
                  <button
                    key={pct}
                    type="button"
                    disabled={disabled}
                    data-testid={`pgnm-limit-${pct}`}
                    aria-pressed={active}
                    onClick={() => onChange({ pgnmLimitPct: pct })}
                    className={`py-1 rounded text-[10px] font-mono font-semibold border transition-colors cursor-pointer disabled:opacity-50 ${
                      active
                        ? 'bg-amber-500/20 border-amber-500/70 text-amber-300'
                        : 'bg-[#131A27] border-[#263247] text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    {pct}%
                  </button>
                );
              })}
            </div>
            <div className="mt-1 flex items-center justify-between gap-2 text-[10px] font-mono text-slate-400 tabular-nums">
              <span>
                {pgnmLiquidationUsdM > 0
                  ? `Liquida +${formatUsdM(pgnmLiquidationUsdM)} al MULC`
                  : nextPgnmLimitPct > prevPgnmLimitPct
                    ? 'Amplía tenencia FX (+2 Bancos)'
                    : `Tope vigente (${prevPgnmLimitPct}%)`}
              </span>
              {pgnmLiquidationUsdM > 0 && (
                <span className="text-red-400 shrink-0">Bancos -{pgnmReductionSteps * 4}</span>
              )}
            </div>
          </div>
        </section>
        )}

        {/* 3. Surgical Cepo Unwinding (Flujo Corriente vs Stock Acumulado + BOPREAL) */}
        {showStructural && (
        <section className="pt-3 border-t border-[#1E2636]">
          <div className="flex items-center justify-between gap-2 mb-2">
            <MacroTooltip tooltipKey="exchangeRegime" preferredPlacement="right">
              <span className="text-xs font-medium text-slate-200">Desarme del Cepo</span>
            </MacroTooltip>
            <span
              data-testid="cepo-regime-status"
              className={`text-[10px] font-mono font-semibold whitespace-nowrap shrink-0 ${
                isUnifiedFloat
                  ? 'text-emerald-400'
                  : activeCepoCount === 3
                    ? 'text-red-400'
                    : 'text-amber-400'
              }`}
            >
              {isUnifiedFloat
                ? 'Flotación Libre Unificada'
                : activeCepoCount === 3
                  ? 'Cepo Pleno (3/3)'
                  : `Cepo Parcial (${activeCepoCount}/3)`}
            </span>
          </div>

          <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400 mb-1.5">
            Flujo Corriente (3 Capas)
          </div>
          <div className="space-y-1.5">
            {CEPO_LAYER_ITEMS.map((item) => {
              const checked = policy.cepoLayers[item.key];
              return (
                <div
                  key={item.key}
                  className={`p-2 rounded-md border transition-colors ${
                    checked
                      ? 'bg-[#151C2A] border-[#2B374D]'
                      : 'bg-[#0B0E14] border-[#1B2230]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <MacroTooltip tooltipKey={item.tooltipKey} preferredPlacement="right">
                      <span className="text-[11px] font-medium text-slate-200 leading-tight">
                        {item.label}
                      </span>
                    </MacroTooltip>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={checked}
                      aria-label={item.label}
                      data-testid={item.testId}
                      disabled={disabled}
                      onClick={() => onToggleCepoLayer(item.key)}
                      className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-sm border transition-colors cursor-pointer disabled:opacity-50 ${
                        checked
                          ? 'bg-amber-500/90 border-amber-400'
                          : 'bg-[#171E2C] border-[#2C384E]'
                      }`}
                    >
                      <span
                        className={`inline-block h-3.5 w-3.5 rounded-xs transition-transform ${
                          checked ? 'translate-x-4.5 bg-slate-950' : 'translate-x-0.5 bg-slate-300'
                        }`}
                      />
                    </button>
                  </div>
                  <div className="mt-1 text-[10px] text-slate-400 leading-snug">
                    {item.effectHint}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Stock Acumulado + BOPREAL */}
          <div
            data-testid="cepo-stock-panel"
            className="mt-2.5 p-2.5 rounded-md border border-[#222B3B] bg-[#0E131D] space-y-2"
          >
            <div className="flex items-center justify-between gap-2">
              <MacroTooltip tooltipKey="cepoStockDebt" preferredPlacement="right">
                <span className="text-[10px] font-mono uppercase tracking-wider text-slate-300 font-semibold">
                  Deuda Comercial Imp. y BOPREAL
                </span>
              </MacroTooltip>
              {boardMode === 'full' && (
                <button
                  type="button"
                  role="switch"
                  aria-checked={stockCepoRestricted}
                  aria-label="Restricción Stock Deuda Comercial y Dividendos"
                  data-testid="cepo-switch-stock"
                  disabled={disabled}
                  onClick={() => onChange({ cepoStockDebtRestriction: !stockCepoRestricted })}
                  className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-sm border transition-colors cursor-pointer disabled:opacity-50 ${
                    stockCepoRestricted
                      ? 'bg-amber-500/90 border-amber-400'
                      : 'bg-[#171E2C] border-[#2C384E]'
                  }`}
                >
                  <span
                    className={`inline-block h-3.5 w-3.5 rounded-xs transition-transform ${
                      stockCepoRestricted ? 'translate-x-4.5 bg-slate-950' : 'translate-x-0.5 bg-slate-300'
                    }`}
                  />
                </button>
              )}
            </div>

            <div className="flex items-center justify-between gap-2 text-[10.5px] font-mono tabular-nums">
              <span className="text-slate-400">Deuda comercial importadores</span>
              <span
                data-testid="commercial-debt-stock-value"
                className={
                  commercialDebtStockUsdB > 15
                    ? 'text-red-400 font-semibold'
                    : commercialDebtStockUsdB > 8
                      ? 'text-amber-300 font-semibold'
                      : 'text-emerald-400 font-semibold'
                }
              >
                USD {formatNumber(commercialDebtStockUsdB, 1)}B
              </span>
            </div>
            <div className="flex items-center justify-between gap-2 text-[10px] font-mono tabular-nums text-slate-400">
              <span>Líneas crédito ext.: <strong className={w3.tradeCreditLinesPct < 60 ? 'text-amber-300' : 'text-slate-200'}>{w3.tradeCreditLinesPct}%</strong></span>
              <span>Insumos: <strong className={w3.importedInputCostSurchargePct > 0 ? 'text-amber-300' : 'text-emerald-400'}>+{formatNumber(w3.importedInputCostSurchargePct, 1)}%</strong></span>
            </div>
            {(boprealLiabilityUsdM > 0 || w3.boprealCommittedUsdM > 0) && (
              <div
                data-testid="bopreal-committed-schedule-row"
                className="flex items-center justify-between gap-2 text-[10px] font-mono tabular-nums text-slate-400"
              >
                <span>BOPREAL emitido (24–36M)</span>
                <span className="text-sky-300">
                  {formatUsdM(Math.max(boprealLiabilityUsdM, w3.boprealCommittedUsdM))}
                  {w3.boprealMaturitiesSchedule[0] ? ` · vto M${w3.boprealMaturitiesSchedule[0].maturityMonth}` : ''}
                </span>
              </div>
            )}

            {Boolean(current.cepoStockDebtRestriction) &&
              !stockCepoRestricted &&
              commercialDebtStockUsdB > 8 && (
                <div
                  data-testid="cepo-stock-backlog-warning"
                  className="p-1.5 rounded bg-red-950/45 border border-red-700/50 text-[10px] text-red-200 leading-snug"
                >
                  Alerta: liberar stock &gt; USD 8B sin licitar BOPREAL drenará reservas al MULC.
                </div>
              )}

            {onExecuteBopreal && (
              <div className="pt-1.5 border-t border-[#1A2230] space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <MacroTooltip tooltipKey="boprealBond" preferredPlacement="right">
                    <span className="text-[10.5px] font-medium text-slate-200">
                      Emitir Bono BOPREAL
                    </span>
                  </MacroTooltip>
                  <div className="inline-flex items-center gap-1">
                    {([24, 36] as const).map((tenor) => (
                      <button
                        key={tenor}
                        type="button"
                        disabled={disabled}
                        data-testid={`btn-bopreal-tenor-${tenor}`}
                        onClick={() => setBoprealTenor(tenor)}
                        className={`px-1.5 py-0.5 rounded text-[9.5px] font-mono border cursor-pointer transition-colors ${
                          boprealTenor === tenor
                            ? 'bg-sky-500/20 border-sky-400 text-sky-200 font-semibold'
                            : 'bg-[#121824] border-[#253045] text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {tenor}M
                      </button>
                    ))}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    disabled={disabled || commercialDebtStockUsdB < 0.5}
                    data-testid="bopreal-issue-1500"
                    onClick={() => onExecuteBopreal(1500, boprealTenor)}
                    className="py-1 px-2 rounded text-[10px] font-mono font-semibold bg-[#131A27] hover:bg-sky-500/20 border border-[#263247] hover:border-sky-500/60 text-sky-300 transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap"
                  >
                    Licitar USD 1.500M
                  </button>
                  <button
                    type="button"
                    disabled={disabled || commercialDebtStockUsdB < 0.5}
                    data-testid="bopreal-issue-3000"
                    onClick={() => onExecuteBopreal(3000, boprealTenor)}
                    className="py-1 px-2 rounded text-[10px] font-mono font-semibold bg-[#131A27] hover:bg-sky-500/20 border border-[#263247] hover:border-sky-500/60 text-sky-300 transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap"
                  >
                    Licitar USD 3.000M
                  </button>
                </div>
                {(lastBoprealNotice || current.lastBoprealNotice) && (
                  <p
                    data-testid="bopreal-auction-notice"
                    className="text-[10px] text-emerald-300 leading-snug"
                  >
                    {lastBoprealNotice || current.lastBoprealNotice}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Cuenta Servicios, Turismo Emisivo y Percepciones / Dólar Tarjeta (0% - 60%) */}
          {(() => {
            const dollarCardPct = policy.dollarCardPerceptionPct ?? w3.dollarCardPerceptionPct;
            const effectiveCardFx = Math.round(current.officialFx * (1 + dollarCardPct / 100));
            return (
              <div
                data-testid="bcra-tourism-perceptions-section"
                className="mt-2.5 p-2.5 rounded-md border border-[#222B3B] bg-[#0E131D] space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2 text-[10.5px]">
                  <span className="font-semibold text-violet-200">
                    Turismo y Percepciones (Tarjeta)
                  </span>
                  <span
                    data-testid="val-bcra-dollar-card"
                    className="font-mono font-semibold text-violet-300 tabular-nums whitespace-nowrap"
                  >
                    {dollarCardPct}% · ${effectiveCardFx}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={60}
                  step={5}
                  disabled={disabled}
                  aria-label="Percepciones Cambiarias Dólar Tarjeta (%)"
                  data-testid="slider-bcra-dollar-card"
                  value={dollarCardPct}
                  onChange={(e) => onChange({ dollarCardPerceptionPct: Number(e.target.value) })}
                  className="w-full accent-violet-400"
                />
                <div className="flex items-center justify-between gap-2 text-[9.5px] font-mono tabular-nums text-slate-400">
                  <span>
                    Serv./Turismo:{' '}
                    <strong className={w3.servicesAndTourismBalanceUsdM <= -450 ? 'text-red-400' : 'text-slate-200'}>
                      {w3.servicesAndTourismBalanceUsdM >= 0 ? '+' : ''}
                      {w3.servicesAndTourismBalanceUsdM}M/m
                    </strong>
                  </span>
                  <span>
                    ITCRM {formatNumber(current.itcrm, 0)} · FMI {w3.imfPerceptionFrictionScore}%
                  </span>
                </div>
              </div>
            );
          })()}

          {/* Dólar Cripto (USDT 24/7), Termómetro Fin de Semana y Regulación CNV */}
          {(() => {
            const cnvMode: CnvCryptoRegulationMode =
              policy.cnvCryptoTightening ?? w4.cnvCryptoTightening;
            return (
              <div
                data-testid="bcra-crypto-cnv-section"
                className="mt-2.5 p-2.5 rounded-md border border-[#222B3B] bg-[#0E131D] space-y-2"
              >
                <div className="flex items-center justify-between gap-2 text-[10.5px]">
                  <span className="font-semibold text-cyan-200">
                    Dólar Cripto (USDT 24/7) y CNV
                  </span>
                  <span
                    data-testid="val-bcra-dolar-cripto"
                    className="font-mono font-semibold text-cyan-300 tabular-nums whitespace-nowrap"
                  >
                    ${formatInteger(w4.dolarCriptoUsdtFx)} · +{formatNumber(w4.cryptoSpreadVsMepPct, 1)}% MEP
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2 text-[9.5px] font-mono tabular-nums text-slate-400">
                  <span className="truncate">
                    Termómetro Finde:{' '}
                    <strong className={w4.weekendNoiseDeltaPct >= 2.0 ? 'text-red-400' : w4.weekendNoiseDeltaPct >= 0.8 ? 'text-amber-300' : 'text-emerald-300'}>
                      {w4.weekendNoiseDeltaPct >= 0 ? '+' : ''}
                      {formatNumber(w4.weekendNoiseDeltaPct, 1)}%
                    </strong>{' '}
                    ({w4.weekendNoiseDriver})
                  </span>
                  {w4.tradeMisInvoicingDrainUsdM > 0 && (
                    <span className="text-amber-300 shrink-0">
                      Subfact.: -{w4.tradeMisInvoicingDrainUsdM}M
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-1">
                  {(
                    [
                      { id: 'libre', label: 'Libre', hint: 'Sin parking' },
                      { id: 'parking-cnv', label: 'Parking CNV', hint: '+Spread' },
                      { id: 'restriccion-rampas', label: 'Restr. Rampas', hint: 'Subfact.' },
                    ] as Array<{ id: CnvCryptoRegulationMode; label: string; hint: string }>
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={disabled}
                      data-testid={`btn-cnv-${opt.id}`}
                      onClick={() => onChange({ cnvCryptoTightening: opt.id })}
                      className={`px-1.5 py-1 rounded border text-center cursor-pointer ${
                        cnvMode === opt.id
                          ? opt.id === 'restriccion-rampas'
                            ? 'bg-red-950/55 border-red-400 text-red-200 font-semibold'
                            : opt.id === 'parking-cnv'
                              ? 'bg-amber-950/55 border-amber-400 text-amber-200 font-semibold'
                              : 'bg-cyan-950/55 border-cyan-400 text-cyan-200 font-semibold'
                          : 'bg-[#121824] border-[#253045] text-slate-400 hover:text-slate-100'
                      }`}
                    >
                      <div className="text-[9.5px]">{opt.label}</div>
                      <div className="text-[8.5px] opacity-80 font-mono">{opt.hint}</div>
                    </button>
                  ))}
                </div>

                {boardMode === 'full' && (
                  <p className="text-[9.5px] text-slate-400 leading-snug">
                    Opera 24/7 y absorbe primero ruido político o judicial. Endurecer CNV contiene el MEP regulado pero abre brecha cripto y fomenta subfacturación.
                  </p>
                )}
              </div>
            );
          })()}

          {/* Unified Free Float Callout / Currency Run Warning */}
          {unsafeUnification && (
            <div
              data-testid="cepo-currency-run-warning"
              className="mt-2 p-2 rounded-md bg-red-950/45 border border-red-700/60 text-[11px] text-red-200 flex items-start gap-2 leading-snug"
            >
              <AlertTriangle className="w-3.5 h-3.5 text-red-400 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                <strong className="text-red-300">Riesgo de corrida cambiaria:</strong> levantar las 3 capas con reservas netas negativas o tasa real negativa disparará el dólar y drenará divisas.
              </span>
            </div>
          )}

          {readyForBonusUnification && (
            <div
              data-testid="cepo-unification-bonus-banner"
              className="mt-2 p-2 rounded-md bg-emerald-950/40 border border-emerald-700/50 text-[11px] text-emerald-200 flex items-start gap-2 leading-snug"
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                <strong className="text-emerald-300">Unificación sólida:</strong> Flotación Libre con respaldo otorga +15 pts de Credibilidad y atrae capitales.
              </span>
            </div>
          )}

          {!isUnifiedFloat && activeCepoCount < 3 && (
            <div className="mt-2.5 p-2.5 bg-[#171E2C] rounded">
              <div className="flex items-baseline justify-between gap-2 mb-1">
                <label htmlFor="crawl-slider" className="text-[11px] font-medium text-slate-200">
                  Devaluación mensual (Crawling Peg)
                </label>
                <span className="font-mono tabular-nums text-xs font-semibold text-amber-400">
                  {formatNumber(policy.crawlingPegRatePct, 1)}% / mes
                </span>
              </div>
              <input
                id="crawl-slider"
                type="range"
                min={0}
                max={15}
                step={0.5}
                disabled={disabled}
                value={policy.crawlingPegRatePct}
                onChange={(e) => onChange({ crawlingPegRatePct: Number(e.target.value) })}
                className="terminal-slider"
              />
            </div>
          )}

          {/* Real-Time Dynamic FX Pass-Through Readout */}
          <div
            data-testid="pass-through-indicator"
            className="mt-2.5 p-2.5 bg-[#0E131D] border border-[#222B3B] rounded-md"
          >
            <div className="flex items-center justify-between gap-2">
              <MacroTooltip tooltipKey="passThrough" preferredPlacement="right">
                <span className="text-[11px] font-medium text-slate-200">
                  Pass-Through estimado
                </span>
              </MacroTooltip>
              <span
                data-testid="pass-through-rate-value"
                className={`font-mono tabular-nums text-xs font-semibold shrink-0 ${
                  passThroughInfo.tone === 'low'
                    ? 'text-emerald-400'
                    : passThroughInfo.tone === 'medium'
                      ? 'text-amber-400'
                      : 'text-red-400'
                }`}
              >
                {passThroughInfo.ratePct}%
              </span>
            </div>
            <div className="mt-1 flex items-center justify-between gap-2 text-[10px] text-slate-400">
              <span className="truncate">{passThroughInfo.regimeLabel}</span>
            </div>
            <div className="mt-1 pt-1 border-t border-[#1A2230] flex items-center justify-between gap-2 text-[10px] font-mono tabular-nums">
              <span className="text-slate-400">
                Suba oficial est. {formatNumber(liveOfficialDevalPct, 1)}%
              </span>
              <span
                data-testid="pass-through-impact-value"
                className={
                  estDevalPriceImpactPp >= 3.0
                    ? 'text-red-400 font-semibold'
                    : estDevalPriceImpactPp >= 1.5
                      ? 'text-amber-300 font-medium'
                      : 'text-emerald-400 font-medium'
                }
              >
                +{formatNumber(estDevalPriceImpactPp, 2)} pp al IPC
              </span>
            </div>
          </div>

          {/* 3c. Etapa 5: Régimen Bimonetario (Competencia de Monedas & Crédito USD No Exportadores) */}
          <div
            data-testid="bimonetarism-panel"
            className={`mt-2.5 p-2.5 rounded-md border space-y-2 ${
              currencyCompetitionEnabled
                ? 'bg-emerald-950/20 border-emerald-500/45'
                : 'bg-[#0E131D] border-[#222B3B]'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <span className="text-[11px] font-semibold text-slate-100 block truncate">
                  Competencia de Monedas (Uso USD)
                </span>
                <span className="text-[10px] text-slate-400 block leading-snug">
                  Remonetización endógena con dólares del colchón sin emitir pesos.
                </span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={currencyCompetitionEnabled}
                aria-label="Activar Competencia de Monedas y uso transaccional del dólar"
                data-testid="toggle-currency-competition"
                disabled={disabled}
                onClick={() =>
                  onChange({
                    currencyCompetitionEnabled: !currencyCompetitionEnabled,
                    usdCreditNonExportersEnabled: !currencyCompetitionEnabled
                      ? usdCreditNonExportersEnabled
                      : false,
                  })
                }
                className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-sm border transition-colors cursor-pointer disabled:opacity-50 ${
                  currencyCompetitionEnabled
                    ? 'bg-emerald-500/90 border-emerald-400'
                    : 'bg-[#171E2C] border-[#2C384E]'
                }`}
              >
                <span
                  className={`inline-block h-3.5 w-3.5 rounded-xs transition-transform ${
                    currencyCompetitionEnabled
                      ? 'translate-x-4.5 bg-slate-950'
                      : 'translate-x-0.5 bg-slate-300'
                  }`}
                />
              </button>
            </div>

            {boardMode === 'full' && (
              <div className="pt-1.5 border-t border-[#1A2230] flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <span className="text-[10.5px] font-medium text-slate-200 block truncate">
                    Crédito USD a No Exportadores
                  </span>
                  <span className="text-[9.5px] text-slate-400 block leading-snug">
                    Potencia actividad; eleva exposición si hay shock o corrida.
                  </span>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={usdCreditNonExportersEnabled}
                  aria-label="Habilitar Crédito en Dólares a Sectores No Exportadores"
                  data-testid="toggle-usd-credit-non-exporters"
                  disabled={disabled || !currencyCompetitionEnabled}
                  onClick={() =>
                    onChange({
                      usdCreditNonExportersEnabled: !usdCreditNonExportersEnabled,
                    })
                  }
                  className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-sm border transition-colors cursor-pointer disabled:opacity-40 ${
                    usdCreditNonExportersEnabled
                      ? 'bg-amber-500/90 border-amber-400'
                      : 'bg-[#171E2C] border-[#2C384E]'
                  }`}
                >
                  <span
                    className={`inline-block h-3.5 w-3.5 rounded-xs transition-transform ${
                      usdCreditNonExportersEnabled
                        ? 'translate-x-4.5 bg-slate-950'
                        : 'translate-x-0.5 bg-slate-300'
                    }`}
                  />
                </button>
              </div>
            )}

            {currencyCompetitionEnabled && (
              <div className="pt-1.5 border-t border-[#1A2230] grid grid-cols-2 gap-2 text-[10px] font-mono tabular-nums">
                <div>
                  <span className="text-slate-400 block">Flujo colchón acum.</span>
                  <span
                    className={
                      (current.bimonetarism?.mattressUsdInflowTotalUsdM ?? 0) >= 0
                        ? 'text-emerald-300 font-semibold'
                        : 'text-red-300 font-semibold'
                    }
                  >
                    {(current.bimonetarism?.mattressUsdInflowTotalUsdM ?? 0) >= 0 ? '+' : ''}
                    {formatUsdM(current.bimonetarism?.mattressUsdInflowTotalUsdM ?? 0)}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-slate-400 block">Exposición corrida USD</span>
                  <span
                    className={
                      (current.bimonetarism?.usdDepositRunExposurePct ?? 26) >= 45
                        ? 'text-amber-300 font-semibold'
                        : 'text-sky-300 font-semibold'
                    }
                  >
                    {current.bimonetarism?.usdDepositRunExposurePct ?? (usdCreditNonExportersEnabled ? 46 : 26)}%
                  </span>
                </div>
              </div>
            )}

            {/* Bimonetarismo Transaccional Operativo (Sueldos, QR, Débito y Cheques en Argendólares) */}
            {(() => {
              const w2 = normalizeStructuralWave2State(current.structuralWave2, current, activeRofexContracts);
              const txUnlocked = w2.transactionalBimonetarismUnlocked;
              const txEnabled = Boolean(
                policy.transactionalBimonetarismEnabled ?? w2.transactionalBimonetarismEnabled
              );
              const usdTxEncaje = policy.usdTransactionalEncajePct ?? w2.usdTransactionalEncajePct;
              return (
                <div
                  data-testid="transactional-bimonetarism-box"
                  className="pt-2 border-t border-[#1A2230] space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <span className="text-[10.5px] font-semibold text-sky-200 block leading-tight">
                        Bimonetarismo Transaccional
                      </span>
                      <span className="text-[9.5px] text-slate-400 block leading-snug">
                        {txUnlocked
                          ? `QR · Sueldos USD · Señoreaje ${w2.seigniorageCapacityPct}% · Adopción ${formatNumber(w2.transactionalBimonetarismPct, 0)}%`
                          : `QR · Sueldos USD · IPC <2,5% x 3t + Res >0 (${w2.lowInflationPositiveReservesStreak}/3)`}
                      </span>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={txUnlocked && txEnabled}
                      aria-label="Activar Bimonetarismo Transaccional en Argendólares"
                      data-testid="toggle-transactional-bimonetarism"
                      disabled={disabled || !txUnlocked}
                      onClick={() =>
                        onChange({
                          transactionalBimonetarismEnabled: !txEnabled,
                          currencyCompetitionEnabled: !txEnabled ? true : currencyCompetitionEnabled,
                        })
                      }
                      className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-sm border transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                        txUnlocked && txEnabled
                          ? 'bg-sky-400 border-sky-300'
                          : 'bg-[#171E2C] border-[#2C384E]'
                      }`}
                    >
                      <span
                        className={`inline-block h-3.5 w-3.5 rounded-xs transition-transform ${
                          txUnlocked && txEnabled
                            ? 'translate-x-4.5 bg-slate-950'
                            : 'translate-x-0.5 bg-slate-300'
                        }`}
                      />
                    </button>
                  </div>
                  {boardMode === 'full' && txUnlocked && txEnabled && (
                    <label className="block space-y-0.5 pt-1">
                      <div className="flex justify-between text-[9.5px] font-mono tabular-nums">
                        <span className="text-slate-400">Encaje USD Transaccional</span>
                        <span className="text-sky-300 font-semibold">{usdTxEncaje}%</span>
                      </div>
                      <input
                        type="range"
                        min={15}
                        max={45}
                        step={5}
                        disabled={disabled}
                        data-testid="slider-usd-tx-encaje"
                        value={usdTxEncaje}
                        onChange={(e) =>
                          onChange({ usdTransactionalEncajePct: Number(e.target.value) })
                        }
                        className="w-full accent-sky-400 h-1 bg-[#1B2435] rounded cursor-pointer"
                      />
                    </label>
                  )}
                </div>
              );
            })()}
          </div>
        </section>
        )}

        {/* 4. FX Market Intervention Slider */}
        {showMonthly && (
        <section className="pt-3 border-t border-[#1E2636]">
          {boardMode === 'full' && delegation.blendMulc && (
            <div className="mb-2 text-[10px] font-mono text-emerald-300 bg-emerald-950/30 border border-emerald-500/40 rounded px-2 py-1">
              Blend Exportador / Circuit Breaker delegados al Directorio Técnico al ejecutar el mes.
            </div>
          )}
          <div className="flex items-center justify-between gap-2 mb-1">
            <MacroTooltip tooltipKey="fxIntervention" preferredPlacement="right">
              <label htmlFor="fx-intervention-slider" className="text-xs font-medium text-slate-200 cursor-pointer">
                Intervención Cambiaria Spot
              </label>
            </MacroTooltip>
            <span
              className={`font-mono tabular-nums text-sm font-semibold shrink-0 ${
                policy.fxInterventionUsdM > 0
                  ? 'text-emerald-400'
                  : policy.fxInterventionUsdM < 0
                    ? 'text-red-400'
                    : 'text-slate-200'
              }`}
            >
              {policy.fxInterventionUsdM > 0
                ? `+${formatUsdM(policy.fxInterventionUsdM)}`
                : formatUsdM(policy.fxInterventionUsdM)}
            </span>
          </div>

          <input
            id="fx-intervention-slider"
            type="range"
            min={-2000}
            max={2000}
            step={50}
            disabled={disabled}
            value={policy.fxInterventionUsdM}
            onChange={(e) => onChange({ fxInterventionUsdM: Number(e.target.value) })}
            className="terminal-slider"
          />

          <div className="mt-1 flex items-center justify-between text-[10px] font-mono tabular-nums text-slate-400">
            <span>-2.000M (Vender)</span>
            <span>0</span>
            <span>+2.000M (Comprar)</span>
          </div>
          {policy.fxInterventionUsdM < 0 && current.netReservesUsdM < 0 && (
            <div
              className={`mt-1.5 px-2 py-1.5 rounded text-[10px] leading-snug border ${
                breachesEncajeFloor
                  ? 'bg-red-950/50 border-red-600/70 text-red-200'
                  : 'bg-amber-950/35 border-amber-600/40 text-amber-200'
              }`}
            >
              {breachesEncajeFloor
                ? 'Peligro extremo: esta venta perfora el límite crítico de encajes (-USD 8.000M) y detonará el colapso.'
                : `Vendiendo divisas con encajes privados (margen hasta límite -USD 8.000M: ${formatUsdM(encajeMetrics.remainingBufferUsdM)}).`}
            </div>
          )}

          {/* 4a. Conditional Scheduled FX Purchases (Compras Programadas Condicionadas) */}
          {boardMode === 'full' && (
          <>
          <div
            data-testid="conditional-fx-buy-panel"
            className={`mt-3 p-2.5 rounded-md border space-y-2 ${
              conditionalBuyStatus.triggered
                ? 'bg-emerald-950/30 border-emerald-500/55'
                : 'bg-[#0E131D] border-[#222B3B]'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <MacroTooltip tooltipKey="conditionalFxBuy" preferredPlacement="right">
                <span className="text-[11px] font-semibold text-slate-100">
                  Compras Programadas Condicionadas
                </span>
              </MacroTooltip>
              <button
                type="button"
                role="switch"
                aria-checked={conditionalBuyStatus.enabled}
                aria-label="Activar Compras Programadas Condicionadas"
                data-testid="conditional-buy-toggle"
                disabled={disabled}
                onClick={() =>
                  onChange({
                    conditionalBuyEnabled: !conditionalBuyStatus.enabled,
                    conditionalBuyQuotaUsdM: policy.conditionalBuyQuotaUsdM ?? 500,
                  })
                }
                className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-sm border transition-colors cursor-pointer disabled:opacity-50 ${
                  conditionalBuyStatus.enabled
                    ? 'bg-emerald-500/90 border-emerald-400'
                    : 'bg-[#171E2C] border-[#2C384E]'
                }`}
              >
                <span
                  className={`inline-block h-3.5 w-3.5 rounded-xs transition-transform ${
                    conditionalBuyStatus.enabled ? 'translate-x-4.5 bg-slate-950' : 'translate-x-0.5 bg-slate-300'
                  }`}
                />
              </button>
            </div>

            {conditionalBuyStatus.enabled && (
              <>
                <div className="grid grid-cols-2 gap-1 p-0.5 bg-[#0B0E14] border border-[#1E2636] rounded">
                  <button
                    type="button"
                    disabled={disabled}
                    data-testid="conditional-buy-mode-quota"
                    aria-pressed={!conditionalBuyStatus.unlimited}
                    onClick={() => onChange({ conditionalBuyUnlimited: false })}
                    className={`py-1 rounded text-[10px] font-mono font-semibold transition-colors cursor-pointer disabled:opacity-50 ${
                      !conditionalBuyStatus.unlimited
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/60'
                        : 'text-slate-400 hover:text-slate-100 border border-transparent'
                    }`}
                  >
                    Cupo Mensual
                  </button>
                  <button
                    type="button"
                    disabled={disabled}
                    data-testid="conditional-buy-mode-unlimited"
                    aria-pressed={conditionalBuyStatus.unlimited}
                    onClick={() => onChange({ conditionalBuyUnlimited: true })}
                    className={`py-1 rounded text-[10px] font-mono font-semibold transition-colors cursor-pointer disabled:opacity-50 ${
                      conditionalBuyStatus.unlimited
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/60'
                        : 'text-slate-400 hover:text-slate-100 border border-transparent'
                    }`}
                  >
                    Libre (sin tope)
                  </button>
                </div>

                {!conditionalBuyStatus.unlimited ? (
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1 text-[10px] font-mono tabular-nums">
                      <label htmlFor="conditional-buy-quota-slider" className="text-slate-300 cursor-pointer">
                        Cupo máximo condicional
                      </label>
                      <span className="text-emerald-300 font-semibold">
                        USD {formatInteger(conditionalBuyStatus.quotaUsdM)}M
                      </span>
                    </div>
                    <input
                      id="conditional-buy-quota-slider"
                      data-testid="conditional-buy-quota-slider"
                      type="range"
                      min={100}
                      max={2000}
                      step={50}
                      disabled={disabled}
                      value={conditionalBuyStatus.quotaUsdM}
                      onChange={(e) => onChange({ conditionalBuyQuotaUsdM: Number(e.target.value) })}
                      className="terminal-slider"
                    />
                  </div>
                ) : (
                  <div className="px-2 py-1 rounded bg-[#141B29] text-[10px] font-mono text-emerald-200/90 leading-snug">
                    Absorbe todo el excedente de oferta disponible cuando brecha &lt;15% y dólar opera en el 1/3 inferior.
                  </div>
                )}

                <div
                  data-testid="conditional-buy-status"
                  className={`text-[10px] font-mono leading-snug ${
                    conditionalBuyStatus.triggered ? 'text-emerald-300 font-semibold' : 'text-amber-300/90'
                  }`}
                >
                  {conditionalBuyStatus.reason}
                </div>
              </>
            )}
            {!conditionalBuyStatus.enabled && (
              <p className="text-[10px] text-slate-400 leading-snug">
                Compra automática solo si brecha &lt;15% y dólar en el 1/3 inferior de la banda.
              </p>
            )}
          </div>

          {/* 4a-bis. FX Volatility Circuit Breaker (±2.5% threshold) */}
          <div
            data-testid="fx-circuit-breaker-panel"
            className={`mt-2.5 p-2.5 rounded-md border ${
              policy.fxCircuitBreakerEnabled
                ? 'bg-sky-950/25 border-sky-500/50'
                : 'bg-[#0E131D] border-[#222B3B]'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <MacroTooltip tooltipKey="fxCircuitBreaker" preferredPlacement="right">
                <span className="text-[11px] font-semibold text-slate-100">
                  Circuit Breaker Cambiario (±2,5%)
                </span>
              </MacroTooltip>
              <button
                type="button"
                role="switch"
                aria-checked={Boolean(policy.fxCircuitBreakerEnabled)}
                aria-label="Activar Circuit Breaker Cambiario"
                data-testid="fx-circuit-breaker-toggle"
                disabled={disabled}
                onClick={() =>
                  onChange({ fxCircuitBreakerEnabled: !policy.fxCircuitBreakerEnabled })
                }
                className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-sm border transition-colors cursor-pointer disabled:opacity-50 ${
                  policy.fxCircuitBreakerEnabled
                    ? 'bg-sky-500/90 border-sky-400'
                    : 'bg-[#171E2C] border-[#2C384E]'
                }`}
              >
                <span
                  className={`inline-block h-3.5 w-3.5 rounded-xs transition-transform ${
                    policy.fxCircuitBreakerEnabled
                      ? 'translate-x-4.5 bg-slate-950'
                      : 'translate-x-0.5 bg-slate-300'
                  }`}
                />
              </button>
            </div>
            <p className="mt-1 text-[10px] text-slate-400 leading-snug">
              Ante saltos bruscos (±2,5%) por shocks o rumores, dispara subastas relámpago acotadas de futuros (ROFEX) sin defender un precio fijo todo el mes.
            </p>
          </div>

          {/* 4b. Configurable Export Blend Scheme (Esquema Dólar Blend — Slider + Steps) */}
          <div
            data-testid="export-blend-panel"
            className="mt-3 p-2.5 rounded-md border bg-[#0E131D] border-[#222B3B] space-y-2"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <Coins className="w-3.5 h-3.5 text-amber-400 shrink-0" aria-hidden="true" />
                <MacroTooltip tooltipKey="exportBlend" preferredPlacement="right">
                  <span className="text-[11px] font-semibold text-slate-100 whitespace-nowrap">
                    Esquema Dólar Blend
                  </span>
                </MacroTooltip>
              </div>
              <span
                data-testid="export-blend-status"
                className="text-[10px] font-mono font-semibold text-amber-300 whitespace-nowrap shrink-0"
              >
                {blendSpec.label}
              </span>
            </div>

            <input
              id="export-blend-slider"
              data-testid="export-blend-slider"
              aria-label="Slider Esquema Dólar Blend"
              type="range"
              min={0}
              max={3}
              step={1}
              disabled={disabled}
              value={(['100-0', '80-20', '70-30', '50-50'] as ExportBlendScheme[]).indexOf(blendScheme)}
              onChange={(e) => {
                const schemes: ExportBlendScheme[] = ['100-0', '80-20', '70-30', '50-50'];
                const next = schemes[Number(e.target.value)] ?? '100-0';
                onChange({ exportBlendScheme: next });
              }}
              className="terminal-slider"
            />

            <div className="grid grid-cols-4 gap-1">
              {(['100-0', '80-20', '70-30', '50-50'] as ExportBlendScheme[]).map((schemeId) => {
                const opt = EXPORT_BLEND_SPECS[schemeId];
                const active = blendScheme === schemeId;
                return (
                  <button
                    key={schemeId}
                    type="button"
                    disabled={disabled}
                    data-testid={`export-blend-${schemeId}`}
                    aria-pressed={active}
                    onClick={() => onChange({ exportBlendScheme: schemeId })}
                    className={`py-1 rounded text-[10px] font-mono font-semibold border transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50 ${
                      active
                        ? 'bg-amber-500/20 border-amber-500/70 text-amber-300'
                        : 'bg-[#131A27] border-[#263247] text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    {opt.shortLabel}
                  </button>
                );
              })}
            </div>

            <div className="px-2 py-1.5 rounded bg-[#141B29] text-[10px] font-mono tabular-nums space-y-0.5 text-slate-300">
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-400">Reservas netas est.</span>
                <span
                  className={
                    blendSpec.reserveDeltaUsdM > 0
                      ? 'text-emerald-400 font-semibold'
                      : blendSpec.reserveDeltaUsdM < 0
                        ? 'text-red-400 font-semibold'
                        : 'text-slate-300'
                  }
                >
                  {blendSpec.reserveDeltaUsdM > 0
                    ? `+${formatUsdM(blendSpec.reserveDeltaUsdM)}`
                    : formatUsdM(blendSpec.reserveDeltaUsdM)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-400">Compresión brecha (CCL)</span>
                <span className={blendSpec.gapReliefPp > 0 ? 'text-sky-300 font-semibold' : 'text-slate-400'}>
                  {blendSpec.gapReliefPp > 0 ? `-${formatNumber(blendSpec.gapReliefPp, 1)} pp` : '0,0 pp'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-400">Pesos a esterilizar</span>
                <span className="text-amber-300 font-medium">+${formatNumber(blendPesosTrn, 2)} B</span>
              </div>
            </div>
          </div>
          </>
          )}
        </section>
        )}

        {/* 5. Monetary Sterilization Slider (0-100%) & Letras Auction Strategy */}
        {showMonthly && (
        <section className="pt-3 border-t border-[#1E2636]">
          <div className="flex items-center justify-between gap-2 mb-1">
            <MacroTooltip tooltipKey="sterilization" preferredPlacement="right">
              <label htmlFor="sterilization-slider" className="text-xs font-medium text-slate-200 cursor-pointer">
                Esterilización Monetaria
              </label>
            </MacroTooltip>
            <span className="font-mono tabular-nums text-sm font-semibold text-sky-400 shrink-0">
              {policy.sterilizationPct}%
            </span>
          </div>

          <input
            id="sterilization-slider"
            type="range"
            min={0}
            max={100}
            step={5}
            disabled={disabled}
            value={policy.sterilizationPct}
            onChange={(e) => onChange({ sterilizationPct: Number(e.target.value) })}
            className="terminal-slider"
          />

          <div className="mt-1 flex items-center justify-between text-[10px] font-mono tabular-nums text-slate-400">
            <span>0% (Base)</span>
            <span>100% (Letras BCRA)</span>
          </div>
          <div className="mt-1.5 px-2.5 py-1.5 bg-[#171E2C] rounded text-[11px] font-mono tabular-nums flex items-center justify-between gap-2 text-slate-300">
            <span className="text-slate-400 truncate">
              {fxBuyPesosTrn > 0 ? 'Absorbido / Sin esteril.' : 'Compras USD / Fuga plaza'}
            </span>
            <span className="whitespace-nowrap shrink-0">
              {fxBuyPesosTrn > 0 || estUnsterilizedTrn > 0
                ? `$${formatNumber(estSterilizedTrn, 2)}B / $${formatNumber(estUnsterilizedTrn, 2)}B`
                : '0% impacto hoy'}
            </span>
          </div>

          {/* Letras Auction Strategy Selector: Fix Rate vs Absorb Quantity */}
          {boardMode === 'full' && (
          <>
          <div className="mt-2.5">
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <MacroTooltip tooltipKey="sterilizationStrategy" preferredPlacement="right">
                <span className="text-[11px] font-medium text-slate-200">
                  Estrategia de Licitación
                </span>
              </MacroTooltip>
              <span className="text-[10px] font-mono text-slate-400 whitespace-nowrap shrink-0">
                {auctionMetrics.strategy === 'fix-rate' ? 'Tope TNA' : 'Licitación libre'}
              </span>
            </div>

            <div
              role="radiogroup"
              aria-label="Estrategia de Licitación de Letras del BCRA"
              className="grid grid-cols-2 gap-1 p-1 bg-[#0B0E14] border border-[#1E2636] rounded-md"
            >
              {(
                [
                  { id: 'fix-rate', label: 'Fijar Tasa' },
                  { id: 'absorb-quantity', label: 'Absorber Cantidad' },
                ] as Array<{ id: SterilizationAuctionStrategy; label: string }>
              ).map((opt) => {
                const active = auctionMetrics.strategy === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    data-testid={`steril-strategy-${opt.id}`}
                    disabled={disabled}
                    onClick={() => onChange({ sterilizationStrategy: opt.id })}
                    className={`py-1.5 px-2 rounded text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-sky-500 text-slate-950 font-semibold'
                        : 'text-slate-400 hover:text-slate-100 hover:bg-[#171E2C]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <div
              data-testid="steril-auction-telemetry"
              className="mt-1.5 px-2.5 py-1.5 bg-[#0E131D] border border-[#1E2636] rounded text-[10px] font-mono tabular-nums space-y-0.5"
            >
              {auctionMetrics.strategy === 'fix-rate' ? (
                <>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-400">Renovación estimada</span>
                    <span
                      className={
                        auctionMetrics.rolloverPct >= 90
                          ? 'text-emerald-400 font-semibold'
                          : auctionMetrics.rolloverPct >= 75
                            ? 'text-amber-400 font-semibold'
                            : 'text-red-400 font-semibold'
                      }
                    >
                      {auctionMetrics.rolloverPct}% (0% prima)
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-400">Pesos líquidos a la calle</span>
                    <span
                      className={
                        auctionMetrics.auctionLeakedPesosTrn > 0.5
                          ? 'text-amber-300 font-medium'
                          : 'text-slate-300'
                      }
                    >
                      +${formatNumber(auctionMetrics.auctionLeakedPesosTrn, 2)} B
                    </span>
                  </div>
                </>
              ) : (
                <>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-400">Absorción garantizada</span>
                    <span className="text-emerald-400 font-semibold">100% (0 fuga hoy)</span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-400">Prima de corte exigida</span>
                    <span className="text-amber-400 font-semibold">
                      +{formatNumber(auctionMetrics.ratePremiumTna, 1)}% → {formatNumber(auctionMetrics.effectiveLetrasTna, 1)}% TNA
                    </span>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Etapa 5: Composición de Licitaciones — Curva CER vs Tasa Nominal Fija (LECAPs) */}
          <div
            data-testid="cer-share-panel"
            className="mt-2.5 p-2.5 rounded-md bg-[#0E131D] border border-[#222B3B] space-y-1.5"
          >
            <div className="flex items-center justify-between gap-2 text-[10.5px]">
              <span className="font-semibold text-slate-100">
                Mix Licitación: LECAPs vs CER
              </span>
              <span className="font-mono tabular-nums text-sky-300 font-semibold shrink-0">
                {100 - cerSharePct}% Fija · {cerSharePct}% CER
              </span>
            </div>
            <div
              role="radiogroup"
              aria-label="Porcentaje de deuda indexada por inflación CER"
              className="grid grid-cols-5 gap-1"
            >
              {([0, 25, 50, 75, 100] as CerIssuanceSharePct[]).map((pct) => {
                const active = cerSharePct === pct;
                return (
                  <button
                    key={pct}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    data-testid={`cer-share-${pct}`}
                    disabled={disabled}
                    onClick={() => onChange({ cerIssuanceSharePct: pct })}
                    className={`py-1 rounded text-[10px] font-mono font-semibold border transition-colors cursor-pointer disabled:opacity-50 ${
                      active
                        ? 'bg-sky-500/20 border-sky-500/70 text-sky-200'
                        : 'bg-[#131A27] border-[#263247] text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    {pct}%
                  </button>
                );
              })}
            </div>
            <p className="text-[9.5px] text-slate-400 leading-snug">
              CER reduce intereses si el IPC desacelera, pero indexa el stock de pasivos ante un rebote inflacionario.
            </p>
          </div>

          {/* Intramonth Liquidity Operations: LELINK Dollar-Linked Auctions & OMA Bond Desk */}
          {(onExecuteLelinkAuction || onExecuteOma) && (
            <div className="mt-2.5 space-y-2">
              {onExecuteLelinkAuction && (
                <div
                  data-testid="lelink-auction-panel"
                  className="p-2.5 rounded-md bg-[#0E131D] border border-[#222B3B] space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <MacroTooltip tooltipKey="lelinkAuction" preferredPlacement="right">
                      <span className="text-[11px] font-semibold text-slate-100">
                        Subastas Dólar-Linked (LELINK)
                      </span>
                    </MacroTooltip>
                    <span className="text-[10px] font-mono text-sky-300 shrink-0">Intrames</span>
                  </div>
                  <div className="flex items-center gap-1">
                    {[0.5, 1.0, 2.0].map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        disabled={disabled}
                        onClick={() => setLelinkAmountTrn(amt)}
                        className={`px-2 py-1 rounded text-[10px] font-mono font-semibold border transition-colors cursor-pointer ${
                          lelinkAmountTrn === amt
                            ? 'bg-sky-500/20 border-sky-500/70 text-sky-200'
                            : 'bg-[#131A27] border-[#263247] text-slate-400 hover:text-slate-100'
                        }`}
                      >
                        ${formatNumber(amt, 1)}B
                      </button>
                    ))}
                    <button
                      type="button"
                      disabled={disabled}
                      data-testid="execute-lelink-btn"
                      onClick={() => onExecuteLelinkAuction(lelinkAmountTrn)}
                      className="flex-1 py-1 px-2 rounded text-[10.5px] font-semibold border border-sky-500/60 bg-sky-500/15 hover:bg-sky-500/25 text-sky-200 transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50"
                    >
                      Subastar LELINK
                    </button>
                  </div>
                  {lastLelinkNotice && (
                    <p
                      data-testid="lelink-notice"
                      className="text-[10px] font-mono text-sky-200 leading-snug pt-1 border-t border-[#1E2636]"
                    >
                      {lastLelinkNotice}
                    </p>
                  )}
                </div>
              )}

              {onExecuteOma && (
                <div
                  data-testid="oma-operations-panel"
                  className="p-2.5 rounded-md bg-[#0E131D] border border-[#222B3B] space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <MacroTooltip tooltipKey="omaOperations" preferredPlacement="right">
                      <span className="text-[11px] font-semibold text-slate-100">
                        Operaciones de Mercado Abierto (OMA)
                      </span>
                    </MacroTooltip>
                    <div className="flex items-center gap-1 shrink-0">
                      {[0.4, 0.8].map((amt) => (
                        <button
                          key={amt}
                          type="button"
                          disabled={disabled}
                          onClick={() => setOmaAmountTrn(amt)}
                          className={`px-1.5 py-0.5 rounded text-[10px] font-mono border transition-colors cursor-pointer ${
                            omaAmountTrn === amt
                              ? 'bg-amber-500/20 border-amber-500/70 text-amber-300'
                              : 'bg-[#131A27] border-[#263247] text-slate-400 hover:text-slate-100'
                          }`}
                        >
                          ${formatNumber(amt, 1)}B
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      disabled={disabled}
                      data-testid="oma-buy-bonds-btn"
                      onClick={() => onExecuteOma('buy-bonds', omaAmountTrn)}
                      className="py-1.5 px-2 rounded text-[10.5px] font-semibold border border-emerald-600/50 bg-emerald-950/35 hover:bg-emerald-900/45 text-emerald-200 transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50"
                    >
                      Comprar Bonos (-EMBI)
                    </button>
                    <button
                      type="button"
                      disabled={disabled}
                      data-testid="oma-sell-bonds-btn"
                      onClick={() => onExecuteOma('sell-bonds', omaAmountTrn)}
                      className="py-1.5 px-2 rounded text-[10.5px] font-semibold border border-amber-600/50 bg-amber-950/35 hover:bg-amber-900/45 text-amber-200 transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50"
                    >
                      Vender Bonos (-Pesos)
                    </button>
                  </div>
                  {lastOmaNotice && (
                    <p
                      data-testid="oma-notice"
                      className="text-[10px] font-mono text-amber-200 leading-snug pt-1 border-t border-[#1E2636]"
                    >
                      {lastOmaNotice}
                    </p>
                  )}
                </div>
              )}
            </div>
          )}
          </>
          )}
        </section>
        )}

        {/* 6. Mercado de Futuros (ROFEX / Matba) y Posición Vendida del BCRA */}
        {showMonthly && (() => {
          const w2 = normalizeStructuralWave2State(current.structuralWave2, current, activeRofexContracts);
          const effectiveRofexUsdM =
            typeof policy.rofexCustomUsdM === 'number'
              ? policy.rofexCustomUsdM
              : ROFEX_SPECS[policy.rofexIntervention].notionalUsdM;
          const rofexTenor: 3 | 6 = policy.rofexTenorMonths === 6 ? 6 : 3;
          return (
            <section className="pt-3 border-t border-[#1E2636]" data-testid="bcra-rofex-futures-section">
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <MacroTooltip tooltipKey="rofex" preferredPlacement="right">
                  <label htmlFor="rofex-usd-slider" className="text-xs font-medium text-slate-200 cursor-pointer">
                    Futuros ROFEX / Matba (USD M)
                  </label>
                </MacroTooltip>
                <span
                  data-testid="val-rofex-usd"
                  className={`text-[11px] font-mono tabular-nums font-semibold shrink-0 ${
                    effectiveRofexUsdM >= 1500
                      ? 'text-amber-300'
                      : effectiveRofexUsdM > 0
                        ? 'text-sky-300'
                        : 'text-slate-400'
                  }`}
                >
                  {effectiveRofexUsdM > 0
                    ? `USD ${formatInteger(effectiveRofexUsdM)}M (${rofexTenor}M)`
                    : 'Sin venta'}
                </span>
              </div>

              <input
                id="rofex-usd-slider"
                type="range"
                min={0}
                max={3000}
                step={250}
                disabled={disabled}
                data-testid="slider-rofex-usd"
                value={effectiveRofexUsdM}
                onChange={(e) => {
                  const usdM = Number(e.target.value);
                  const tier: RofexInterventionLevel =
                    usdM === 0 ? 'none' : usdM <= 750 ? 'low' : usdM <= 1500 ? 'medium' : 'high';
                  onChange({ rofexCustomUsdM: usdM, rofexIntervention: tier });
                }}
                className="w-full accent-sky-400 h-1.5 bg-[#1B2435] rounded cursor-pointer"
              />
              <div className="flex justify-between text-[9.5px] font-mono text-slate-500 mt-0.5 mb-2">
                <span>$0M</span>
                <span>$1.000M</span>
                <span>$2.000M</span>
                <span>$3.000M</span>
              </div>

              {boardMode === 'full' && (
                <div className="grid grid-cols-2 gap-1 mb-2" role="group" aria-label="Plazo contratos ROFEX">
                  {([3, 6] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      disabled={disabled}
                      data-testid={`btn-rofex-tenor-${m}`}
                      aria-pressed={rofexTenor === m}
                      onClick={() => onChange({ rofexTenorMonths: m })}
                      className={`py-1 rounded text-[10.5px] font-mono border transition-colors cursor-pointer ${
                        rofexTenor === m
                          ? 'bg-sky-500/20 border-sky-400 text-sky-200 font-semibold'
                          : 'bg-[#0B0E14] border-[#1E2636] text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      Plazo {m} Meses
                    </button>
                  ))}
                </div>
              )}

              <div className="p-2 rounded bg-[#0B0E14] border border-[#1E2636] space-y-1 text-[10.5px] font-mono tabular-nums">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-400">Posición vendida abierta</span>
                  <span className={totalOpenRofexUsdM >= 2500 ? 'text-red-400 font-semibold' : 'text-amber-300 font-semibold'}>
                    USD {formatInteger(totalOpenRofexUsdM)}M
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-400">Riesgo emisión (+25% FX)</span>
                  <span className={w2.rofexMarkToMarketEmissionRiskTrn >= 1.5 ? 'text-red-400 font-semibold' : 'text-slate-300'}>
                    +${formatNumber(w2.rofexMarkToMarketEmissionRiskTrn, 2)} B
                  </span>
                </div>
                {totalOpenRofexUsdM > 0 && nextMaturingRofex && (
                  <div className="text-[10px] text-slate-400 pt-0.5 border-t border-[#182030]">
                    Próx. vto Mes {nextMaturingRofex.maturityMonth} · Strike ${formatFx(nextMaturingRofex.strikeFx)}
                  </div>
                )}
              </div>
            </section>
          );
        })()}

        {/* 6b. Etapa 7: Microestructura Financiera y Auditorías Cambiarias ARCA */}
        {(showMonthly || showQuarterly) && (
          <PolicyMicrostructureSection
            current={current}
            boardMode={boardMode}
            delegatedToBoard={delegation.marketMicrostructure}
            disabled={disabled}
            onUpdateMicrostructure={onUpdateMicrostructure}
            onToggleArcaAudit={onToggleArcaAudit}
          />
        )}

        {/* 7. Treasury Assistance (Fiscal Money Printing) */}
        {(showMonthly || showStructural) && (
        <section className="pt-3 border-t border-[#1E2636]">
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <MacroTooltip tooltipKey="treasuryAssistance" preferredPlacement="right">
              <span className="text-xs font-medium text-slate-200">Asistencia al Tesoro</span>
            </MacroTooltip>
            <span
              className={`text-[11px] font-mono tabular-nums shrink-0 ${
                current.treasuryDeficitTrn <= 0 ? 'text-emerald-400 font-semibold' : 'text-slate-400'
              }`}
            >
              {current.treasuryDeficitTrn <= 0
                ? `Superávit: +$${formatNumber(Math.abs(current.treasuryDeficitTrn), 2)} B`
                : `Déficit: $${formatNumber(current.treasuryDeficitTrn, 2)} B`}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={disabled}
              aria-pressed={!policy.treasuryAssistance || Boolean(current.currencyBoardActive) || current.treasuryDeficitTrn <= 0}
              onClick={() => onChange({ treasuryAssistance: false })}
              className={`px-2.5 py-2 rounded text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                !policy.treasuryAssistance || current.currencyBoardActive || current.treasuryDeficitTrn <= 0
                  ? 'bg-emerald-500/15 border-emerald-500/60 text-emerald-300'
                  : 'bg-[#0B0E14] border-[#222B3B] text-slate-400 hover:text-slate-200'
              }`}
            >
              Rechazar emisión
            </button>
            <button
              type="button"
              data-testid="treasury-emit-btn"
              disabled={disabled || Boolean(current.currencyBoardActive) || current.treasuryDeficitTrn <= 0}
              aria-pressed={policy.treasuryAssistance && !current.currencyBoardActive && current.treasuryDeficitTrn > 0}
              onClick={() => onChange({ treasuryAssistance: true })}
              className={`px-2.5 py-2 rounded text-xs font-medium border transition-colors whitespace-nowrap ${
                current.currencyBoardActive || current.treasuryDeficitTrn <= 0
                  ? 'bg-[#0B0E14] border-[#1E2636] text-slate-500 cursor-not-allowed opacity-60'
                  : policy.treasuryAssistance
                    ? 'bg-red-500/15 border-red-500/60 text-red-300 cursor-pointer'
                    : 'bg-[#0B0E14] border-[#222B3B] text-slate-400 hover:text-slate-200 cursor-pointer'
              }`}
            >
              {current.currencyBoardActive
                ? 'Prohibida (1 a 1)'
                : current.treasuryDeficitTrn <= 0
                  ? 'Tesoro en Superávit'
                  : 'Emitir para Tesoro'}
            </button>
          </div>
          {current.currencyBoardActive ? (
            <p className="mt-1.5 text-[10px] font-mono text-violet-300/90">
              Ley de Convertibilidad: prohibido emitir pesos sin respaldo en dólares para el Tesoro.
            </p>
          ) : current.treasuryDeficitTrn <= 0 ? (
            <p className="mt-1.5 text-[10px] font-mono text-emerald-300/90">
              Superávit primario activo: el Tesoro no requiere adelantos y recompra Letras Intransferibles.
            </p>
          ) : null}

          {/* Etapa 5: Actualización Tarifaria Coordinada con Economía */}
          <div
            data-testid="tariff-pace-panel"
            className="mt-2.5 p-2.5 rounded-md bg-[#0E131D] border border-[#222B3B] space-y-1.5"
          >
            <div className="flex items-center justify-between gap-2 text-[10.5px]">
              <span className="font-semibold text-slate-100">
                Actualización Tarifaria
              </span>
              <span className="font-mono tabular-nums text-amber-300 shrink-0">
                Cob. {current.unionTariff?.tariffCostCoveragePct ?? 58}% · Sub. $
                {formatNumber(current.unionTariff?.monthlySubsidyCostTrn ?? 0.48, 2)}B
              </span>
            </div>
            <div
              role="radiogroup"
              aria-label="Ritmo de Actualización Tarifaria"
              className="grid grid-cols-3 gap-1"
            >
              {(
                [
                  { id: 'freeze', label: 'Congelar' },
                  { id: 'gradual', label: 'Gradual' },
                  { id: 'sinceramiento', label: 'Sincerar' },
                ] as Array<{ id: UtilityTariffPace; label: string }>
              ).map((opt) => {
                const active = utilityTariffPace === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    data-testid={`tariff-pace-${opt.id}`}
                    disabled={disabled}
                    onClick={() => onChange({ utilityTariffPace: opt.id })}
                    className={`py-1 rounded text-[10.5px] font-mono font-semibold border transition-colors cursor-pointer disabled:opacity-50 ${
                      active
                        ? opt.id === 'sinceramiento'
                          ? 'bg-emerald-500/20 border-emerald-500/70 text-emerald-200'
                          : opt.id === 'freeze'
                            ? 'bg-amber-500/20 border-amber-500/70 text-amber-200'
                            : 'bg-sky-500/20 border-sky-500/70 text-sky-200'
                        : 'bg-[#131A27] border-[#263247] text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
            <p className="text-[9.5px] text-slate-400 leading-snug">
              {utilityTariffPace === 'freeze'
                ? 'Contiene IPC (-0,45 pp), pero dispara subsidios y erosiona el resultado fiscal.'
                : utilityTariffPace === 'sinceramiento'
                  ? 'Limpia subsidios (+12 pp cobertura fiscal), pero genera salto transitorio del IPC (+0,85 pp) y tensión gremial.'
                  : 'Sendero balanceado: recompone cobertura tarifaria (+4 pp/mes) con impacto acotado en IPC.'}
            </p>
          </div>
        </section>
        )}

        {/* 8. International Financing: IMF Quarterly Program & Bank Repo */}
        {showQuarterly && (
        <section className="pt-3 border-t border-[#1E2636]">
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <MacroTooltip
              tooltipKey={activeAgreement?.type === 'imf-facility' ? 'imfAuditWaiver' : 'swapRepo'}
              preferredPlacement="right"
            >
              <span className="text-xs font-medium text-slate-200">
                Financiamiento Externo (FMI / Repo)
              </span>
            </MacroTooltip>
            <span className="text-[10px] font-mono text-slate-400 shrink-0">
              {activeAgreement ? `Auditoría Mes ${activeAgreement.targetMonth}` : 'Disponible'}
            </span>
          </div>

          {activeAgreement && (
            <div
              data-testid="active-agreement-card"
              className="mb-2 p-2 bg-[#171E2C] border border-amber-500/40 rounded text-[11px] leading-snug space-y-1"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-amber-300">{activeAgreement.name}</span>
                {activeAgreement.type === 'imf-facility' && (
                  <span className="font-mono text-[10px] text-slate-300 shrink-0">
                    Waivers: {activeAgreement.waiversUsed ?? 0}/{MAX_IMF_WAIVERS}
                  </span>
                )}
              </div>
              <div className="text-slate-300">{activeAgreement.targetDescription}</div>
              {activeAgreement.type === 'imf-facility' && activeAgreement.treasuryEmittedThisQuarter && (
                <div className="text-[10px] font-mono text-red-300">
                  ⚠ Emisión al Tesoro registrada este trimestre (riesgo de Waiver)
                </div>
              )}
            </div>
          )}

          <button
            type="button"
            disabled={disabled}
            onClick={onOpenSwapModal}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded border border-[#2C3950] bg-[#171E2C] hover:bg-[#1F2A3E] hover:border-amber-500/50 text-xs font-medium text-slate-100 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Globe2 className="w-3.5 h-3.5 text-amber-400 shrink-0" aria-hidden="true" />
            <span>
              {activeAgreement ? 'Ver Programa FMI / Acuerdo Vigente' : 'Negociar FMI / Repo Externo'}
            </span>
          </button>
        </section>
        )}
      </div>
    </aside>
  );
}
