import { AlertTriangle, Anchor, CheckCircle2, Coins, Flame, FlaskConical, Globe2, Lock, TrendingUp, Zap } from 'lucide-react';
import {
  calculateDynamicPassThroughRate,
  calculateEncajeRunMetrics,
  calculateRateCorridorMetrics,
  calculateSterilizationAuctionMetrics,
  countActiveCepoLayers,
  CRITICAL_NET_RESERVES_LIMIT_USD_M,
  type CurrencyBoardExitMode,
  estimateExportDollarInflowUsdM,
  EXPORT_DOLLAR_COOLDOWN_MONTHS,
  EXPORT_DOLLAR_DURATION_TURNS,
  EXPORT_DOLLAR_FX_PREMIUM_MULTIPLIER,
  MAX_IMF_WAIVERS,
  NOMINAL_ANCHOR_META,
  NOMINAL_ANCHOR_SWITCH_PENALTY_PTS,
  ROFEX_SPECS,
  SANDBOX_SHOCK_PRESETS,
} from '../engine/macroEngine';
import { tnaToTem } from '../simulation/scenarios';
import type {
  CepoLayers,
  GameMode,
  LiquidityAgreement,
  MacroSnapshot,
  NominalAnchorRegime,
  PolicyDecision,
  RofexContract,
  RofexInterventionLevel,
  SandboxShockId,
  SterilizationAuctionStrategy,
} from '../simulation/types';
import type { MacroTooltipKey } from '../data/tooltips';
import { formatFx, formatInteger, formatNumber, formatUsdM } from '../utils/formatters';
import { MacroTooltip } from './MacroTooltip';

interface PolicyControlsPanelProps {
  current: MacroSnapshot;
  policy: PolicyDecision;
  gameMode: GameMode;
  liveOfficialDevalPct: number;
  activeRofexContracts: RofexContract[];
  activeAgreement: LiquidityAgreement | null;
  disabled: boolean;
  onChange: (patch: Partial<PolicyDecision>) => void;
  onToggleCepoLayer: (layerKey: keyof CepoLayers) => void;
  onOpenSwapModal: () => void;
  onSwitchNominalAnchor?: (regime: NominalAnchorRegime) => void;
  lastAnchorNotice?: string | null;
  onExitCurrencyBoard?: (mode: CurrencyBoardExitMode) => void;
  lastScenarioNotice?: string | null;
  onInjectSandboxShock?: (shockId: SandboxShockId) => void;
  lastSandboxNotice?: string | null;
  onActivateExportDollar?: () => void;
  lastExportDollarNotice?: string | null;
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
  liveOfficialDevalPct,
  activeRofexContracts,
  activeAgreement,
  disabled,
  onChange,
  onToggleCepoLayer,
  onOpenSwapModal,
  onSwitchNominalAnchor,
  lastAnchorNotice,
  onExitCurrencyBoard,
  lastScenarioNotice,
  onInjectSandboxShock,
  lastSandboxNotice,
  onActivateExportDollar,
  lastExportDollarNotice,
}: PolicyControlsPanelProps) {
  const tem = tnaToTem(policy.policyRateTna);
  const realSpread = Number((tem - current.monthlyInflation).toFixed(2));
  const activeRepoTna = Math.max(
    policy.policyRateTna,
    policy.activeRepoRateTna ?? Math.min(230, policy.policyRateTna + 15)
  );
  const corridor = calculateRateCorridorMetrics(policy.policyRateTna, activeRepoTna);
  const activeAnchor = current.nominalAnchor;
  const activeAnchorRegime: NominalAnchorRegime = activeAnchor?.regime ?? 'inflation-targeting';
  const anchorSwitchHasPenalty = current.month > 2;
  const auctionMetrics = calculateSterilizationAuctionMetrics(current, policy);
  const estEndogenousTrn = Number(
    (current.remuneratedLiabilitiesTrn * (auctionMetrics.effectiveLetrasTem / 100)).toFixed(2)
  );

  const exportDollarState = current.exportDollar ?? {
    remainingTurns: 0,
    cooldownMonthsRemaining: 0,
    usesCount: 0,
    lastActivatedMonth: null,
    lastInflowUsdM: 0,
  };
  const isExportDollarActive = exportDollarState.remainingTurns > 0;
  const isExportDollarCooldown = !isExportDollarActive && exportDollarState.cooldownMonthsRemaining > 0;
  const estExportDollarInflowUsdM = estimateExportDollarInflowUsdM(current);
  const estExportDollarPesosTrn = Number(
    (
      (estExportDollarInflowUsdM * current.officialFx * EXPORT_DOLLAR_FX_PREMIUM_MULTIPLIER) /
      1_000_000
    ).toFixed(2)
  );

  const spotFxBuyPesosTrn =
    policy.fxInterventionUsdM > 0
      ? (policy.fxInterventionUsdM * current.officialFx) / 1_000_000
      : 0;
  const fxBuyPesosTrn = Number(
    (spotFxBuyPesosTrn + (isExportDollarActive ? estExportDollarPesosTrn : 0)).toFixed(2)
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
        {activeAnchor && onSwitchNominalAnchor && (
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
                    : `Banda $${formatFx(activeAnchor.bandFloorFx)}–$${formatFx(activeAnchor.bandCeilingFx)}`}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-1">
              {(['inflation-targeting', 'monetary-aggregates', 'fx-bands'] as NominalAnchorRegime[]).map(
                (regimeKey) => {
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
                }
              )}
            </div>

            <div className="flex items-center justify-between gap-2 text-[10px] font-mono text-slate-400">
              <span>
                {activeAnchorRegime === 'inflation-targeting'
                  ? activeAnchor.inflationMissStreak > 0
                    ? `Desvío: ${activeAnchor.inflationMissStreak} mes(es)`
                    : `Racha meta: ${activeAnchor.inflationHitStreak % 3}/3`
                  : activeAnchorRegime === 'monetary-aggregates'
                    ? `Base actual: $${formatNumber(current.monetaryBaseTrn, 2)}B`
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

          {/* Floor: Pases Pasivos */}
          <div>
            <div className="flex items-center justify-between gap-2 mb-1">
              <MacroTooltip tooltipKey="policyRate" preferredPlacement="right">
                <label htmlFor="tna-slider" className="text-[11px] font-medium text-slate-300 cursor-pointer">
                  Pases Pasivos (Piso)
                </label>
              </MacroTooltip>
              <span className="font-mono tabular-nums text-xs font-semibold text-amber-400 shrink-0">
                {policy.policyRateTna}%
              </span>
            </div>

            <input
              id="tna-slider"
              data-testid="slider-pases-pasivos"
              type="range"
              min={10}
              max={200}
              step={1}
              disabled={disabled}
              value={policy.policyRateTna}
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
              min={policy.policyRateTna}
              max={230}
              step={1}
              disabled={disabled}
              value={activeRepoTna}
              onChange={(e) => {
                const nextActive = Math.max(policy.policyRateTna, Number(e.target.value));
                onChange({ activeRepoRateTna: nextActive });
              }}
              className="terminal-slider"
            />
          </div>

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
              <span className="text-slate-400">Spread real vs IPC</span>
              <span className={realSpread >= 0 ? 'text-emerald-400 font-medium' : 'text-red-400 font-medium'}>
                {realSpread >= 0 ? `+${formatNumber(realSpread, 2)}` : formatNumber(realSpread, 2)} pp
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

        {/* 2. Reserve Requirements Slider (Encajes) */}
        <section className="pt-3 border-t border-[#1E2636]">
          <div className="flex items-center justify-between gap-2 mb-1">
            <MacroTooltip tooltipKey="reserveRequirement" preferredPlacement="right">
              <label htmlFor="encajes-slider" className="text-xs font-medium text-slate-200 cursor-pointer">
                Encajes Bancarios
              </label>
            </MacroTooltip>
            <span
              className={`font-mono tabular-nums text-sm font-semibold shrink-0 ${
                policy.reserveRequirementPct > 40 ? 'text-red-400' : 'text-slate-100'
              }`}
            >
              {policy.reserveRequirementPct}%
            </span>
          </div>

          <input
            id="encajes-slider"
            type="range"
            min={5}
            max={60}
            step={1}
            disabled={disabled}
            value={policy.reserveRequirementPct}
            onChange={(e) => onChange({ reserveRequirementPct: Number(e.target.value) })}
            className="terminal-slider"
          />

          <div className="mt-1 flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-400">
            <span>5%</span>
            <span className={policy.reserveRequirementPct > 40 ? 'text-red-400' : 'text-slate-500'}>
              {policy.reserveRequirementPct > 40 ? 'Alerta ADEBA (>40%)' : 'Zona bancaria normal'}
            </span>
            <span>60%</span>
          </div>
        </section>

        {/* 3. Layered Exchange Controls (Cepo por Capas) */}
        <section className="pt-3 border-t border-[#1E2636]">
          <div className="flex items-center justify-between gap-2 mb-2">
            <MacroTooltip tooltipKey="exchangeRegime" preferredPlacement="right">
              <span className="text-xs font-medium text-slate-200">Cepo por Capas</span>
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
        </section>

        {/* 4. FX Market Intervention Slider */}
        <section className="pt-3 border-t border-[#1E2636]">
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

          {/* 4b. Temporary Differential FX Regime (Dólar Exportador Especial) */}
          {onActivateExportDollar && (
            <div
              data-testid="export-dollar-panel"
              className={`mt-3 p-2.5 rounded-md border space-y-2 ${
                isExportDollarActive
                  ? 'bg-emerald-950/30 border-emerald-500/55'
                  : isExportDollarCooldown
                    ? 'bg-[#0E131D] border-[#222B3B]'
                    : 'bg-[#0E131D] border-amber-500/35'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <Coins
                    className={`w-3.5 h-3.5 shrink-0 ${
                      isExportDollarActive ? 'text-emerald-400' : 'text-amber-400'
                    }`}
                    aria-hidden="true"
                  />
                  <MacroTooltip tooltipKey="exportDollar" preferredPlacement="right">
                    <span className="text-[11px] font-semibold text-slate-100 whitespace-nowrap">
                      Dólar Exportador
                    </span>
                  </MacroTooltip>
                </div>
                <span
                  data-testid="export-dollar-status"
                  className={`text-[10px] font-mono font-semibold whitespace-nowrap shrink-0 ${
                    isExportDollarActive
                      ? 'text-emerald-400'
                      : isExportDollarCooldown
                        ? 'text-slate-400'
                        : 'text-amber-300'
                  }`}
                >
                  {isExportDollarActive
                    ? `Activo · ${exportDollarState.remainingTurns}/${EXPORT_DOLLAR_DURATION_TURNS} turnos`
                    : isExportDollarCooldown
                      ? `Enfriamiento · ${exportDollarState.cooldownMonthsRemaining}m`
                      : `Listo (CD ${EXPORT_DOLLAR_COOLDOWN_MONTHS}m)`}
                </span>
              </div>

              <button
                type="button"
                disabled={disabled || isExportDollarActive || isExportDollarCooldown}
                data-testid="activate-export-dollar-btn"
                onClick={onActivateExportDollar}
                className={`w-full inline-flex items-center justify-center gap-1 px-2 py-2 rounded text-[10.5px] font-semibold border transition-colors whitespace-nowrap ${
                  isExportDollarActive
                    ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300 cursor-default'
                    : isExportDollarCooldown
                      ? 'bg-[#131926] border-[#222B3B] text-slate-500 cursor-not-allowed'
                      : 'bg-amber-500/15 hover:bg-amber-500/25 border-amber-500/55 text-amber-200 hover:text-amber-100 cursor-pointer disabled:opacity-50'
                }`}
              >
                <Coins className="w-3 h-3 shrink-0" aria-hidden="true" />
                <span>
                  {isExportDollarActive
                    ? `Vigente · Restan ${exportDollarState.remainingTurns} ${exportDollarState.remainingTurns === 1 ? 'turno' : 'turnos'}`
                    : isExportDollarCooldown
                      ? `Disponible en ${exportDollarState.cooldownMonthsRemaining} ${exportDollarState.cooldownMonthsRemaining === 1 ? 'mes' : 'meses'}`
                      : 'Activar Dólar Exportador Especial (2 turnos)'}
                </span>
              </button>

              <div className="px-2 py-1.5 rounded bg-[#141B29] text-[10px] font-mono tabular-nums space-y-0.5 text-slate-300">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-400">Liquidación extra est.</span>
                  <span className="text-emerald-400 font-semibold">
                    +{formatUsdM(estExportDollarInflowUsdM)} / turno
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-400">Emisión pesos a esterilizar</span>
                  <span className="text-amber-300 font-medium">
                    +${formatNumber(estExportDollarPesosTrn, 2)} B
                  </span>
                </div>
                {exportDollarState.usesCount >= 1 && !isExportDollarActive && (
                  <div className="pt-0.5 text-amber-400/90 font-sans">
                    Uso reiterado (#{exportDollarState.usesCount + 1}): penalización FMI (-3 Cred.{activeAgreement?.type === 'imf-facility' ? ' y +USD 300M meta' : ''}).
                  </div>
                )}
              </div>

              {lastExportDollarNotice && (
                <p
                  data-testid="export-dollar-notice"
                  className="text-[10px] text-emerald-200/95 leading-snug pt-1 border-t border-emerald-800/40"
                >
                  {lastExportDollarNotice}
                </p>
              )}
            </div>
          )}
        </section>

        {/* 5. Monetary Sterilization Slider (0-100%) & Letras Auction Strategy */}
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
        </section>

        {/* 6. NEW: ROFEX 3-Month Dollar Futures Intervention */}
        <section className="pt-3 border-t border-[#1E2636]">
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <MacroTooltip tooltipKey="rofex" preferredPlacement="right">
              <span className="text-xs font-medium text-slate-200">Dólar Futuro (ROFEX 3M)</span>
            </MacroTooltip>
            <span className="text-[11px] font-mono tabular-nums text-slate-400 shrink-0">
              {ROFEX_SPECS[policy.rofexIntervention].notionalUsdM > 0
                ? `USD ${formatInteger(ROFEX_SPECS[policy.rofexIntervention].notionalUsdM)}M`
                : 'Sin venta'}
            </span>
          </div>

          <div
            role="radiogroup"
            aria-label="Intervención en Dólar Futuro ROFEX"
            className="grid grid-cols-4 gap-1 p-1 bg-[#0B0E14] border border-[#1E2636] rounded-md"
          >
            {ROFEX_LEVELS.map((level) => {
              const active = policy.rofexIntervention === level;
              return (
                <button
                  key={level}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  disabled={disabled}
                  onClick={() => onChange({ rofexIntervention: level })}
                  className={`py-1.5 rounded text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-sky-500 text-slate-950 font-semibold'
                      : 'text-slate-400 hover:text-slate-100 hover:bg-[#171E2C]'
                  }`}
                >
                  {ROFEX_SPECS[level].label}
                </button>
              );
            })}
          </div>
          <div className="mt-1.5 text-[11px] text-slate-400 leading-snug">
            {totalOpenRofexUsdM > 0 && nextMaturingRofex ? (
              <span className="font-mono text-amber-300">
                Stock abierto: USD {formatInteger(totalOpenRofexUsdM)}M · Próx. vto Mes{' '}
                {nextMaturingRofex.maturityMonth} (strike ${formatFx(nextMaturingRofex.strikeFx)})
              </span>
            ) : (
              'Ancla la brecha hoy sin gastar reservas; si el oficial supera el strike al mes 3, genera emisión súbita.'
            )}
          </div>
        </section>

        {/* 7. Treasury Assistance (Fiscal Money Printing) */}
        <section className="pt-3 border-t border-[#1E2636]">
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <MacroTooltip tooltipKey="treasuryAssistance" preferredPlacement="right">
              <span className="text-xs font-medium text-slate-200">Asistencia al Tesoro</span>
            </MacroTooltip>
            <span className="text-[11px] font-mono tabular-nums text-slate-400 shrink-0">
              Déficit: ${formatNumber(current.treasuryDeficitTrn, 2)} B
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={disabled}
              aria-pressed={!policy.treasuryAssistance || Boolean(current.currencyBoardActive)}
              onClick={() => onChange({ treasuryAssistance: false })}
              className={`px-2.5 py-2 rounded text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                !policy.treasuryAssistance || current.currencyBoardActive
                  ? 'bg-emerald-500/15 border-emerald-500/60 text-emerald-300'
                  : 'bg-[#0B0E14] border-[#222B3B] text-slate-400 hover:text-slate-200'
              }`}
            >
              Rechazar emisión
            </button>
            <button
              type="button"
              data-testid="treasury-emit-btn"
              disabled={disabled || Boolean(current.currencyBoardActive)}
              aria-pressed={policy.treasuryAssistance && !current.currencyBoardActive}
              onClick={() => onChange({ treasuryAssistance: true })}
              className={`px-2.5 py-2 rounded text-xs font-medium border transition-colors whitespace-nowrap ${
                current.currencyBoardActive
                  ? 'bg-[#0B0E14] border-[#1E2636] text-slate-500 cursor-not-allowed opacity-60'
                  : policy.treasuryAssistance
                    ? 'bg-red-500/15 border-red-500/60 text-red-300 cursor-pointer'
                    : 'bg-[#0B0E14] border-[#222B3B] text-slate-400 hover:text-slate-200 cursor-pointer'
              }`}
            >
              {current.currencyBoardActive ? 'Prohibida (1 a 1)' : 'Emitir para Tesoro'}
            </button>
          </div>
          {current.currencyBoardActive && (
            <p className="mt-1.5 text-[10px] font-mono text-violet-300/90">
              Ley de Convertibilidad: prohibido emitir pesos sin respaldo en dólares para el Tesoro.
            </p>
          )}
        </section>

        {/* 8. International Financing: IMF Quarterly Program & Bank Repo */}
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
      </div>
    </aside>
  );
}
