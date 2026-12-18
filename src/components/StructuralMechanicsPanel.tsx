import {
  AlertTriangle,
  Banknote,
  Building2,
  Coins,
  Factory,
  Flame,
  HeartPulse,
  Home,
  Landmark,
  MapPin,
  Plane,
  Radar,
  RefreshCw,
  Scale,
  ShieldAlert,
  Ship,
  Sprout,
  Users,
  Wheat,
} from 'lucide-react';
import {
  BASE_MONEY_TO_GDP_FLOOR_PCT,
  normalizeStructuralMechanicsState,
  REPLACEMENT_DOLLAR_GAP_THRESHOLD_PCT,
} from '../engine/structuralMechanicsEngine';
import {
  BIMONETARISM_UNLOCK_STREAK_REQUIRED,
  normalizeStructuralWave2State,
} from '../engine/structuralWave2Engine';
import { normalizeStructuralWave3State } from '../engine/structuralWave3Engine';
import { normalizeStructuralWave4State } from '../engine/structuralWave4Engine';
import type {
  BoardComplexityMode,
  MacroSnapshot,
  PutsExecutionChoice,
  RofexContract,
} from '../simulation/types';
import { formatInteger, formatNumber } from '../utils/formatters';

interface StructuralMechanicsPanelProps {
  current: MacroSnapshot;
  activeRofexContracts?: RofexContract[];
  boardMode?: BoardComplexityMode;
  onResolvePutsExecution?: (choice: PutsExecutionChoice) => void;
  disabled?: boolean;
}

export function StructuralMechanicsPanel({
  current,
  activeRofexContracts = [],
  boardMode = 'full',
  onResolvePutsExecution,
  disabled = false,
}: StructuralMechanicsPanelProps) {
  const sm = normalizeStructuralMechanicsState(current.structuralMechanics, current);
  const w2 = normalizeStructuralWave2State(current.structuralWave2, current, activeRofexContracts);
  const w3 = normalizeStructuralWave3State(current.structuralWave3, current);
  const w4 = normalizeStructuralWave4State(current.structuralWave4, current);
  const isExecutive = boardMode === 'executive';

  const activeAlertCount = [
    sm.agroHoardingAlert,
    sm.paymentChainAlert,
    sm.repressedAlert,
    sm.putsAlert,
    sm.laborInformalityAlert,
    sm.replacementDollarActive,
    w2.livestockAlert,
    w2.rofexAlert,
    w2.industrialInputsAlert,
    w2.federalPensionAlert,
    w2.bimonetarismAlert,
    w3.enterprisesAlert,
    w3.uvaMismatchAlert,
    w3.tourismDrainAlert,
    w3.provincialDebtAlert,
    w3.commercialDebtAlert,
    w4.energyBottleneckAlert,
    w4.asymmetricTradeAlert,
    w4.cryptoAlert,
    w4.healthUnionAlert,
    w4.litigationAlert,
  ].filter(Boolean).length;

  return (
    <section
      data-testid="structural-mechanics-panel"
      aria-label="Radar Estructural Argentino: 6 Mecánicas Sistémicas"
      className="border-t border-[#1E2636] bg-[#0B0F18]"
    >
      {/* Clean Header — Zero Pills */}
      <div className="px-4 py-2 border-b border-[#1A2230] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <AlertTriangle
            className={`w-3.5 h-3.5 shrink-0 ${
              activeAlertCount >= 3
                ? 'text-red-400'
                : activeAlertCount > 0
                  ? 'text-amber-400'
                  : 'text-emerald-400'
            }`}
            aria-hidden="true"
          />
          <h3 className="font-display text-xs font-semibold text-slate-100 truncate">
            Radar Estructural Argentino · Silobolsas, BM/PBI, Reprimida, Puts, ANSES y Reposición
          </h3>
        </div>
        <span
          data-testid="structural-alerts-count"
          className={`text-[10.5px] font-mono tabular-nums font-semibold whitespace-nowrap ${
            activeAlertCount >= 3
              ? 'text-red-400'
              : activeAlertCount > 0
                ? 'text-amber-300'
                : 'text-emerald-400'
          }`}
        >
          {activeAlertCount === 0
            ? 'Sin alertas estructurales'
            : activeAlertCount === 1
              ? '1 alerta estructural activa'
              : `${activeAlertCount} alertas estructurales activas`}
        </span>
      </div>

      {/* Urgent Interactive Dilemma: Bank Puts Execution */}
      {sm.pendingPutsExecution && (
        <div
          data-testid="pending-puts-dilemma-box"
          className="mx-3.5 mt-3 p-3 rounded-md bg-red-950/35 border border-red-500/50 space-y-2"
        >
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="space-y-0.5 min-w-0">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-red-200">
                <ShieldAlert className="w-3.5 h-3.5 text-red-400 shrink-0" aria-hidden="true" />
                <span>
                  Ejecución de Seguros de Liquidez (Puts) · $
                  {formatNumber(sm.pendingPutsExecution.triggeredAmountTrn, 2)} B
                </span>
              </div>
              <p className="text-[11px] text-slate-200 leading-snug">
                {sm.pendingPutsExecution.triggerReason}
              </p>
            </div>
            <span className="text-[10.5px] font-mono tabular-nums text-red-300 font-semibold whitespace-nowrap">
              Paridad bonos {formatNumber(sm.treasuryBondParityPct, 1)}%
            </span>
          </div>

          {onResolvePutsExecution && (
            <div className="flex flex-wrap items-center gap-2 pt-1.5 border-t border-red-500/25">
              <button
                type="button"
                disabled={disabled}
                data-testid="btn-puts-honor"
                onClick={() => onResolvePutsExecution('honor-puts')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/50 text-amber-200 text-[11px] font-semibold transition-colors cursor-pointer disabled:opacity-45 whitespace-nowrap"
              >
                <Banknote className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>
                  Honrar Puts (Emitir +${formatNumber(sm.pendingPutsExecution.estimatedEmissionTrn, 2)} B)
                </span>
              </button>
              <button
                type="button"
                disabled={disabled}
                data-testid="btn-puts-deny"
                onClick={() => onResolvePutsExecution('deny-puts')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#181E2B] hover:bg-[#232C3F] border border-red-500/50 text-red-200 text-[11px] font-semibold transition-colors cursor-pointer disabled:opacity-45 whitespace-nowrap"
              >
                <ShieldAlert className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>
                  Denegar Puts (0 emisión · +{sm.pendingPutsExecution.estimatedCountryRiskSpikeBps} pb RP)
                </span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* 6 Structural Metrics — Clean 3x2 Hairline Matrix */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 divide-y sm:divide-y-0 divide-[#1A2230]">
        {/* 1. Stock en Silobolsas y Arbitraje del Agro */}
        <div
          data-testid="struct-silobolsas"
          className="px-3.5 py-2.5 min-w-0 sm:border-r sm:border-b border-[#1A2230]"
        >
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span className="inline-flex items-center gap-1 font-medium text-slate-300 truncate">
              <Wheat className="w-3 h-3 text-amber-400 shrink-0" aria-hidden="true" />
              <span className="truncate">Silobolsas</span>
            </span>
            <span
              className={`font-mono text-[10px] font-semibold whitespace-nowrap ${
                sm.agroHoardingAlert
                  ? 'text-red-400'
                  : sm.silobolsasDeltaMt < 0
                    ? 'text-emerald-400'
                    : 'text-slate-400'
              }`}
            >
              {sm.agroHoardingAlert
                ? 'Retención activa'
                : sm.silobolsasDeltaMt < 0
                  ? 'Liquidando'
                  : 'Estable'}
            </span>
          </div>
          <div className="mt-1 flex items-baseline justify-between gap-2 font-mono tabular-nums">
            <span
              data-testid="struct-silobolsas-value"
              className={`text-sm font-semibold ${
                sm.agroHoardingAlert ? 'text-amber-300' : 'text-slate-100'
              }`}
            >
              {formatNumber(sm.silobolsasStock, 1)} Mt
            </span>
            <span
              className={`text-[10.5px] whitespace-nowrap ${
                sm.agroArbitrageSpreadPct < -0.4
                  ? 'text-red-400'
                  : sm.agroArbitrageSpreadPct >= 0.45
                    ? 'text-emerald-400'
                    : 'text-slate-400'
              }`}
            >
              Spread {sm.agroArbitrageSpreadPct >= 0 ? '+' : ''}
              {formatNumber(sm.agroArbitrageSpreadPct, 1)} pp
            </span>
          </div>
          {!isExecutive && (
            <div className="mt-1 text-[10px] text-slate-400 font-mono tabular-nums leading-snug">
              MULC: {sm.silobolsasFxImpactUsdM >= 0 ? '+' : ''}
              {sm.silobolsasFxImpactUsdM}M USD · Arbitraje agro
            </div>
          )}
        </div>

        {/* 2. Apretón Monetario y Cadena de Pagos */}
        <div
          data-testid="struct-payment-chain"
          className="px-3.5 py-2.5 min-w-0 lg:border-r sm:border-b border-[#1A2230]"
        >
          <div className="flex items-center justify-between gap-1.5 text-[11px]">
            <span className="inline-flex items-center gap-1 font-medium text-slate-300 whitespace-nowrap">
              <Banknote className="w-3 h-3 text-sky-400 shrink-0" aria-hidden="true" />
              <span>BM / PBI</span>
            </span>
            <span
              className={`font-mono text-[10px] font-semibold whitespace-nowrap ${
                sm.paymentChainAlert ? 'text-red-400' : 'text-emerald-400'
              }`}
            >
              {sm.paymentChainAlert
                ? `Apretón <${formatNumber(BASE_MONEY_TO_GDP_FLOOR_PCT, 1)}%`
                : 'Liquidez OK'}
            </span>
          </div>
          <div className="mt-1 flex items-baseline justify-between gap-2 font-mono tabular-nums">
            <span
              data-testid="struct-bmgdp-value"
              className={`text-sm font-semibold ${
                sm.baseMoneyToGdpPct < BASE_MONEY_TO_GDP_FLOOR_PCT
                  ? 'text-red-400'
                  : 'text-slate-100'
              }`}
            >
              {formatNumber(sm.baseMoneyToGdpPct, 1)}% PBI
            </span>
            <span
              data-testid="struct-bounced-checks-value"
              className={`text-[10.5px] whitespace-nowrap ${
                sm.bouncedChecksIndexPct >= 2.6
                  ? 'text-red-400 font-semibold'
                  : sm.bouncedChecksIndexPct >= 1.8
                    ? 'text-amber-300'
                    : 'text-slate-400'
              }`}
            >
              Cheques {formatNumber(sm.bouncedChecksIndexPct, 1)}%
            </span>
          </div>
          {!isExecutive && (
            <div className="mt-1 text-[10px] text-slate-400 font-mono tabular-nums leading-snug">
              {sm.paymentChainActivityDragPts < 0
                ? `Freno PyME ${formatNumber(sm.paymentChainActivityDragPts, 2)} pts · Remonetizar`
                : 'Cadena de pagos PyME sin quiebres'}
            </div>
          )}
        </div>

        {/* 3. Colchón de Inflación Reprimida */}
        <div
          data-testid="struct-repressed-inflation"
          className="px-3.5 py-2.5 min-w-0 sm:border-r lg:border-r-0 sm:border-b border-[#1A2230]"
        >
          <div className="flex items-center justify-between gap-1.5 text-[11px]">
            <span className="inline-flex items-center gap-1 font-medium text-slate-300 whitespace-nowrap">
              <Flame className="w-3 h-3 text-orange-400 shrink-0" aria-hidden="true" />
              <span>IPC Reprimido</span>
            </span>
            <span
              className={`font-mono text-[10px] font-semibold whitespace-nowrap ${
                sm.repressedReleasedThisTurnPp >= 1.0
                  ? 'text-red-400'
                  : sm.repressedAlert
                    ? 'text-amber-300'
                    : 'text-emerald-400'
              }`}
            >
              {sm.repressedReleasedThisTurnPp >= 1.0
                ? `Liberó +${formatNumber(sm.repressedReleasedThisTurnPp, 1)} pp`
                : sm.repressedAlert
                  ? 'Colchón alto'
                  : 'Acotado'}
            </span>
          </div>
          <div className="mt-1 flex items-baseline justify-between gap-2 font-mono tabular-nums">
            <span
              data-testid="struct-repressed-value"
              className={`text-sm font-semibold ${
                sm.inflacionReprimida >= 10
                  ? 'text-red-400'
                  : sm.inflacionReprimida >= 6
                    ? 'text-amber-300'
                    : 'text-slate-100'
              }`}
            >
              {formatNumber(sm.inflacionReprimida, 1)}%
            </span>
            <span className="text-[10.5px] text-slate-400 whitespace-nowrap">
              {sm.repressedDeltaPct > 0
                ? `+${formatNumber(sm.repressedDeltaPct, 1)} pp/m`
                : sm.repressedDeltaPct < 0
                  ? `${formatNumber(sm.repressedDeltaPct, 1)} pp/m`
                  : 'Sin cambio'}
            </span>
          </div>
          {!isExecutive && (
            <div className="mt-1 text-[10px] text-slate-400 leading-snug" title={sm.repressedStatusNote}>
              {sm.repressedReleasedThisTurnPp >= 1.0
                ? `Traslado al IPC: +${formatNumber(sm.repressedReleasedThisTurnPp, 1)} pp`
                : sm.repressedAlert
                  ? 'Atraso tarifario/cambiario acumulado'
                  : 'Precios relativos sin atraso crítico'}
            </div>
          )}
        </div>

        {/* 4. Descalce Bancario y Seguros de Liquidez (Puts) */}
        <div
          data-testid="struct-bank-puts"
          className="px-3.5 py-2.5 min-w-0 sm:border-r lg:border-b-0 sm:border-b border-[#1A2230]"
        >
          <div className="flex items-center justify-between gap-1.5 text-[11px]">
            <span className="inline-flex items-center gap-1 font-medium text-slate-300 whitespace-nowrap">
              <Landmark className="w-3 h-3 text-indigo-400 shrink-0" aria-hidden="true" />
              <span>Puts Bancarios</span>
            </span>
            <span
              className={`font-mono text-[10px] font-semibold whitespace-nowrap ${
                sm.putsAlert
                  ? 'text-red-400'
                  : sm.putsRiskPct >= 35
                    ? 'text-amber-300'
                    : 'text-emerald-400'
              }`}
            >
              Riesgo {sm.putsRiskPct}%
            </span>
          </div>
          <div className="mt-1 flex items-baseline justify-between gap-2 font-mono tabular-nums">
            <span
              data-testid="struct-puts-stock-value"
              className={`text-sm font-semibold ${
                sm.putsAlert ? 'text-red-400' : 'text-slate-100'
              }`}
            >
              ${formatNumber(sm.putsStockTrn, 2)} B
            </span>
            <span className="text-[10.5px] text-slate-400 whitespace-nowrap">
              Paridad {formatNumber(sm.treasuryBondParityPct, 0)}%
            </span>
          </div>
          {!isExecutive && (
            <div className="mt-1 text-[10px] text-slate-400 font-mono tabular-nums leading-snug">
              Exp. soberana: {formatNumber(sm.bankSovereignExposurePct, 0)}% activos
            </div>
          )}
        </div>

        {/* 5. Mercado Laboral Dual y Caja Previsional (ANSES) */}
        <div
          data-testid="struct-dual-labor"
          className="px-3.5 py-2.5 min-w-0 lg:border-r border-[#1A2230]"
        >
          <div className="flex items-center justify-between gap-1.5 text-[11px]">
            <span className="inline-flex items-center gap-1 font-medium text-slate-300 whitespace-nowrap">
              <Users className="w-3 h-3 text-cyan-400 shrink-0" aria-hidden="true" />
              <span>Laboral y ANSES</span>
            </span>
            <span
              className={`font-mono text-[10px] font-semibold whitespace-nowrap ${
                sm.laborInformalityAlert
                  ? 'text-red-400'
                  : sm.informalityDeltaPp < 0
                    ? 'text-emerald-400'
                    : 'text-slate-400'
              }`}
            >
              {sm.laborInformalityAlert
                ? 'Erosión ANSES'
                : sm.informalityDeltaPp < 0
                  ? 'Formalizando'
                  : 'Estable'}
            </span>
          </div>
          <div className="mt-1 flex items-baseline justify-between gap-2 font-mono tabular-nums">
            <span
              data-testid="struct-informality-value"
              className={`text-sm font-semibold ${
                sm.laborInformalityAlert ? 'text-amber-300' : 'text-slate-100'
              }`}
            >
              {formatNumber(sm.informalEmploymentSharePct, 1)}% inf.
            </span>
            <span
              className={`text-[10.5px] whitespace-nowrap ${
                sm.ansesBalanceImpactTrn < -0.05
                  ? 'text-red-400'
                  : sm.ansesBalanceImpactTrn > 0.05
                    ? 'text-emerald-400'
                    : 'text-slate-400'
              }`}
            >
              ANSES {sm.ansesBalanceImpactTrn >= 0 ? '+' : ''}
              ${formatNumber(sm.ansesBalanceImpactTrn, 2)} B
            </span>
          </div>
          {!isExecutive && (
            <div className="mt-1 text-[10px] text-slate-400 font-mono tabular-nums leading-snug">
              Reg.: {formatNumber(sm.formalPrivateEmploymentIdx, 1)} pts ·{' '}
              {sm.informalityDeltaPp >= 0 ? '+' : ''}
              {formatNumber(sm.informalityDeltaPp, 2)} pp inf.
            </div>
          )}
        </div>

        {/* 6. Efecto "Dólar de Reposición" (Brecha > 25%) */}
        <div
          data-testid="struct-replacement-dollar"
          className="px-3.5 py-2.5 min-w-0 sm:border-r lg:border-r-0 border-[#1A2230]"
        >
          <div className="flex items-center justify-between gap-1.5 text-[11px]">
            <span className="inline-flex items-center gap-1 font-medium text-slate-300 whitespace-nowrap">
              <RefreshCw className="w-3 h-3 text-rose-400 shrink-0" aria-hidden="true" />
              <span>Dólar Reposic.</span>
            </span>
            <span
              data-testid="struct-replacement-status"
              className={`font-mono text-[10px] font-semibold whitespace-nowrap ${
                sm.replacementDollarActive ? 'text-red-400' : 'text-emerald-400'
              }`}
            >
              {sm.replacementDollarActive
                ? `Activo >${REPLACEMENT_DOLLAR_GAP_THRESHOLD_PCT}%`
                : `Inactivo ≤${REPLACEMENT_DOLLAR_GAP_THRESHOLD_PCT}%`}
            </span>
          </div>
          <div className="mt-1 flex items-baseline justify-between gap-2 font-mono tabular-nums">
            <span
              data-testid="struct-replacement-ipc"
              className={`text-sm font-semibold ${
                sm.replacementDollarActive ? 'text-red-400' : 'text-emerald-300'
              }`}
            >
              {sm.replacementDollarActive
                ? `+${formatNumber(sm.replacementDollarInflationPp, 2)} pp`
                : '0,00 pp'}
            </span>
            <span className="text-[10.5px] text-slate-400 whitespace-nowrap">
              {sm.replacementDollarSharePct}% a MEP/CCL
            </span>
          </div>
          {!isExecutive && (
            <div className="mt-1 text-[10px] text-slate-400 leading-snug">
              {sm.replacementDollarActive
                ? 'Remarcación a MEP/CCL pese al oficial'
                : 'Precios anclados al dólar oficial'}
            </div>
          )}
        </div>
      </div>

      {/* Wave 2 Structural Metrics — Clean 2x2 Hairline Matrix (Ciclo Ganadero, ROFEX Vendido, Insumos Imp., Bimonetarismo) */}
      <div
        data-testid="structural-wave2-row"
        className="grid grid-cols-1 sm:grid-cols-2 border-t border-[#1A2230] divide-y sm:divide-y-0 divide-[#1A2230]"
      >
        {/* W2-1. Ciclo Ganadero y Carne */}
        <div
          data-testid="struct-livestock-cycle"
          className="px-3.5 py-2.5 min-w-0 sm:border-r sm:border-b border-[#1A2230]"
        >
          <div className="flex items-center justify-between gap-1.5 text-[11px]">
            <span className="inline-flex items-center gap-1 font-medium text-slate-300 whitespace-nowrap">
              <Sprout className="w-3 h-3 text-lime-400 shrink-0" aria-hidden="true" />
              <span>Stock Ganadero</span>
            </span>
            <span
              className={`font-mono text-[10px] font-semibold whitespace-nowrap ${
                w2.livestockPhase === 'rebote-escasez'
                  ? 'text-red-400'
                  : w2.livestockPhase === 'liquidacion'
                    ? 'text-amber-300'
                    : 'text-emerald-400'
              }`}
            >
              {w2.livestockPhase === 'liquidacion'
                ? 'Liquidación'
                : w2.livestockPhase === 'rebote-escasez'
                  ? 'Rebote IPC'
                  : w2.livestockPhase === 'retencion'
                    ? 'Retención'
                    : 'Equilibrio'}
            </span>
          </div>
          <div className="mt-1 flex items-baseline justify-between gap-2 font-mono tabular-nums">
            <span
              data-testid="struct-stock-ganadero-value"
              className={`text-sm font-semibold whitespace-nowrap ${
                w2.stockGanadero < 88 ? 'text-amber-300' : 'text-slate-100'
              }`}
            >
              {formatNumber(w2.stockGanadero, 1)} pts
            </span>
            <span
              className={`text-[10.5px] whitespace-nowrap ${
                w2.meatPriceDeltaIpcPp > 0.1
                  ? 'text-red-400 font-semibold'
                  : w2.meatPriceDeltaIpcPp < -0.1
                    ? 'text-emerald-400'
                    : 'text-slate-400'
              }`}
            >
              Carne {w2.meatPriceDeltaIpcPp >= 0 ? '+' : ''}
              {formatNumber(w2.meatPriceDeltaIpcPp, 2)} pp
            </span>
          </div>
          {!isExecutive && (
            <div className="mt-1 text-[10px] text-slate-400 leading-snug">
              {w2.livestockPhase === 'liquidacion'
                ? 'Baja carne hoy · rebote en 5–6t'
                : w2.livestockPhase === 'rebote-escasez'
                  ? 'Menor oferta presiona el IPC'
                  : 'Base 100 · ciclo bovino normal'}
            </div>
          )}
        </div>

        {/* W2-2. Posición Vendida ROFEX / Matba */}
        <div
          data-testid="struct-rofex-position"
          className="px-3.5 py-2.5 min-w-0 sm:border-b border-[#1A2230]"
        >
          <div className="flex items-center justify-between gap-1.5 text-[11px]">
            <span className="inline-flex items-center gap-1 font-medium text-slate-300 whitespace-nowrap">
              <Radar className="w-3 h-3 text-sky-400 shrink-0" aria-hidden="true" />
              <span>ROFEX Vendido</span>
            </span>
            <span
              className={`font-mono text-[10px] font-semibold whitespace-nowrap ${
                w2.rofexAlert
                  ? 'text-red-400'
                  : w2.rofexSoldPositionUsdM > 0
                    ? 'text-amber-300'
                    : 'text-emerald-400'
              }`}
            >
              {w2.rofexAlert
                ? 'Riesgo em.'
                : w2.rofexSoldPositionUsdM > 0
                  ? `${w2.rofexMaxTenorMonths || 3}M abierto`
                  : 'Sin stock'}
            </span>
          </div>
          <div className="mt-1 flex items-baseline justify-between gap-2 font-mono tabular-nums">
            <span
              data-testid="struct-rofex-sold-value"
              className={`text-sm font-semibold ${
                w2.rofexAlert ? 'text-red-400' : 'text-slate-100'
              }`}
            >
              USD {formatInteger(w2.rofexSoldPositionUsdM)}M
            </span>
            <span className="text-[10.5px] text-slate-400 whitespace-nowrap">
              Riesgo +${formatNumber(w2.rofexMarkToMarketEmissionRiskTrn, 1)}B
            </span>
          </div>
          {!isExecutive && (
            <div className="mt-1 text-[10px] text-slate-400 font-mono tabular-nums leading-snug">
              Strike ${formatNumber(w2.rofexAvgStrikeFx, 0)} · vto +${formatNumber(w2.rofexLastSettlementEmissionTrn, 2)}B
            </div>
          )}
        </div>

        {/* W2-3. Stock de Insumos Importados */}
        <div
          data-testid="struct-industrial-inputs"
          className="px-3.5 py-2.5 min-w-0 sm:border-r border-[#1A2230]"
        >
          <div className="flex items-center justify-between gap-1.5 text-[11px]">
            <span className="inline-flex items-center gap-1 font-medium text-slate-300 whitespace-nowrap">
              <Factory className="w-3 h-3 text-violet-400 shrink-0" aria-hidden="true" />
              <span>Insumos Imp.</span>
            </span>
            <span
              className={`font-mono text-[10px] font-semibold whitespace-nowrap ${
                w2.industrialSuspensionsActive
                  ? 'text-red-400'
                  : w2.industrialInputsAlert
                    ? 'text-amber-300'
                    : 'text-emerald-400'
              }`}
            >
              {w2.industrialSuspensionsActive
                ? 'Suspensiones'
                : w2.importSqueezeTurns > 0
                  ? `Stock ${w2.importSqueezeTurns}/2t`
                  : 'Normal'}
            </span>
          </div>
          <div className="mt-1 flex items-baseline justify-between gap-2 font-mono tabular-nums">
            <span
              data-testid="struct-inputs-stock-value"
              className={`text-sm font-semibold ${
                w2.industrialSuspensionsActive
                  ? 'text-red-400'
                  : w2.stockInsumosImportadosPct <= 45
                    ? 'text-amber-300'
                    : 'text-slate-100'
              }`}
            >
              {w2.stockInsumosImportadosPct}%
            </span>
            <span
              className={`text-[10.5px] whitespace-nowrap ${
                w2.industrialBottleneckActivityDragPts < 0 ? 'text-red-400 font-semibold' : 'text-slate-400'
              }`}
            >
              {w2.industrialBottleneckActivityDragPts < 0
                ? `${formatNumber(w2.industrialBottleneckActivityDragPts, 1)} pts PBI`
                : w2.ownUsdImportsReliefActive
                  ? 'BOPREAL OK'
                  : 'Sin paradas'}
            </span>
          </div>
          {!isExecutive && (
            <div className="mt-1 text-[10px] text-slate-400 leading-snug">
              {w2.industrialSuspensionsActive
                ? 'Cuello de botella industrial activo'
                : w2.ownUsdImportsReliefActive
                  ? 'Alivio con dólares propios / BOPREAL'
                  : '2t colchón antes de paradas fabriles'}
            </div>
          )}
        </div>

        {/* W2-4. Bimonetarismo Transaccional y Señoreaje */}
        <div
          data-testid="struct-bimonetarism-seigniorage"
          className="px-3.5 py-2.5 min-w-0"
        >
          <div className="flex items-center justify-between gap-1.5 text-[11px]">
            <span className="inline-flex items-center gap-1 font-medium text-slate-300 whitespace-nowrap">
              <Coins className="w-3 h-3 text-emerald-400 shrink-0" aria-hidden="true" />
              <span>Bimonetarismo</span>
            </span>
            <span
              className={`font-mono text-[10px] font-semibold whitespace-nowrap ${
                w2.bimonetarismAlert
                  ? 'text-red-400'
                  : w2.transactionalBimonetarismEnabled
                    ? 'text-sky-300'
                    : w2.transactionalBimonetarismUnlocked
                      ? 'text-emerald-400'
                      : 'text-slate-400'
              }`}
            >
              {w2.bimonetarismAlert
                ? 'Déficit s/señ.'
                : w2.transactionalBimonetarismEnabled
                  ? 'Transaccional'
                  : w2.transactionalBimonetarismUnlocked
                    ? 'Habilitado'
                    : `Racha ${w2.lowInflationPositiveReservesStreak}/${BIMONETARISM_UNLOCK_STREAK_REQUIRED}`}
            </span>
          </div>
          <div className="mt-1 flex items-baseline justify-between gap-2 font-mono tabular-nums">
            <span
              data-testid="struct-bimonetarism-value"
              className={`text-sm font-semibold ${
                w2.transactionalBimonetarismPct > 0 ? 'text-sky-300' : 'text-slate-100'
              }`}
            >
              {formatNumber(w2.transactionalBimonetarismPct, 0)}% USD
            </span>
            <span className="text-[10.5px] text-slate-400 whitespace-nowrap">
              Señor. {w2.seigniorageCapacityPct}%
            </span>
          </div>
          {!isExecutive && (
            <div className="mt-1 text-[10px] text-slate-400 leading-snug">
              {w2.bimonetarismAlert
                ? `Déficit: ${w2.bimonetarismFiscalReservesHitUsdM}M USD · +${w2.bimonetarismFiscalCountryRiskBps}pb`
                : 'QR/sueldos USD bajan señoreaje'}
            </div>
          )}
        </div>
      </div>

      {/* Wave 3 Structural Metrics — Clean 3+2 Hairline Matrix (SOEs, Crédito Priv./UVA, Turismo, Provincias Ley NY, Deuda Imp./BOPREAL) */}
      <div
        data-testid="structural-wave3-row"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 border-t border-[#1A2230] divide-y sm:divide-y-0 divide-[#1A2230]"
      >
        {/* W3-1. Empresas Públicas */}
        <div
          data-testid="struct-state-enterprises"
          className="px-3.5 py-2.5 min-w-0 sm:border-r sm:border-b border-[#1A2230]"
        >
          <div className="flex items-center justify-between gap-1.5 text-[11px]">
            <span className="inline-flex items-center gap-1 font-medium text-slate-300 whitespace-nowrap">
              <Building2 className="w-3 h-3 text-sky-400 shrink-0" aria-hidden="true" />
              <span>Emp. Públicas</span>
            </span>
            <span
              className={`font-mono text-[10px] font-semibold whitespace-nowrap ${
                w3.enterprisesAlert
                  ? 'text-red-400'
                  : w3.deficitEmpresasPublicas === 0
                    ? 'text-emerald-400'
                    : 'text-amber-300'
              }`}
            >
              {w3.activeEnterpriseStrikes.length > 0
                ? `Paro (${w3.activeEnterpriseStrikes.length})`
                : w3.deficitEmpresasPublicas === 0
                  ? 'Equilibrio'
                  : `${w3.enterprises.filter((e) => e.status === 'privatized').length}/5 priv.`}
            </span>
          </div>
          <div className="mt-1 flex items-baseline justify-between gap-2 font-mono tabular-nums">
            <span
              data-testid="struct-soe-deficit-value"
              className={`text-sm font-semibold whitespace-nowrap ${
                w3.deficitEmpresasPublicas > 0.15
                  ? 'text-red-400'
                  : w3.deficitEmpresasPublicas > 0
                    ? 'text-amber-300'
                    : 'text-emerald-400'
              }`}
            >
              -${formatNumber(w3.deficitEmpresasPublicas, 2)} B/m
            </span>
            <span className="text-[10.5px] text-slate-400 whitespace-nowrap">
              Priv. +${w3.totalPrivatizationProceedsUsdM}M
            </span>
          </div>
          {!isExecutive && (
            <div className="mt-1 text-[10px] text-slate-400 leading-snug">
              {w3.activeEnterpriseStrikes.length > 0
                ? `Huelga: ${w3.activeEnterpriseStrikes.map((s) => s.unionName.split(' ')[0]).join(', ')}`
                : 'Aerolíneas · AYSA · Trenes · ENARSA · Correo'}
            </div>
          )}
        </div>

        {/* W3-2. Crédito Privado (Crowding In) e Hipotecarios UVA */}
        <div
          data-testid="struct-private-credit-uva"
          className="px-3.5 py-2.5 min-w-0 lg:border-r sm:border-b border-[#1A2230]"
        >
          <div className="flex items-center justify-between gap-1.5 text-[11px]">
            <span className="inline-flex items-center gap-1 font-medium text-slate-300 whitespace-nowrap">
              <Home className="w-3 h-3 text-emerald-400 shrink-0" aria-hidden="true" />
              <span>Crédito Priv. / UVA</span>
            </span>
            <span
              className={`font-mono text-[10px] font-semibold whitespace-nowrap ${
                w3.uvaMismatchAlert
                  ? 'text-red-400'
                  : w3.crowdingInActive
                    ? 'text-emerald-400'
                    : 'text-slate-400'
              }`}
            >
              {w3.uvaMismatchAlert
                ? 'Riesgo UVA'
                : w3.crowdingInActive
                  ? 'Crowding In'
                  : 'Estable'}
            </span>
          </div>
          <div className="mt-1 flex items-baseline justify-between gap-2 font-mono tabular-nums">
            <span
              data-testid="struct-private-credit-value"
              className={`text-sm font-semibold whitespace-nowrap ${
                w3.crowdingInActive ? 'text-emerald-300' : 'text-slate-100'
              }`}
            >
              {formatNumber(w3.creditoPrivadoPBI, 1)}% PBI
            </span>
            <span className="text-[10.5px] text-slate-400 whitespace-nowrap">
              UVA {formatNumber(w3.uvaMortgageStockGdpPct, 1)}% · Mora {formatNumber(w3.uvaDelinquencyPct, 1)}%
            </span>
          </div>
          {!isExecutive && (
            <div className="mt-1 text-[10px] text-slate-400 font-mono tabular-nums leading-snug">
              Const. {formatNumber(w3.constructionIndex, 0)} pts · Presión Cong. {w3.uvaCongressFreezePressurePct}%
            </div>
          )}
        </div>

        {/* W3-3. Cuenta Servicios, Turismo y Percepciones */}
        <div
          data-testid="struct-tourism-services"
          className="px-3.5 py-2.5 min-w-0 sm:border-r lg:border-r-0 sm:border-b border-[#1A2230]"
        >
          <div className="flex items-center justify-between gap-1.5 text-[11px]">
            <span className="inline-flex items-center gap-1 font-medium text-slate-300 whitespace-nowrap">
              <Plane className="w-3 h-3 text-violet-400 shrink-0" aria-hidden="true" />
              <span>Turismo y Serv.</span>
            </span>
            <span
              className={`font-mono text-[10px] font-semibold whitespace-nowrap ${
                w3.tourismDrainAlert ? 'text-red-400' : 'text-violet-300'
              }`}
            >
              Tarj. {w3.dollarCardPerceptionPct}%
            </span>
          </div>
          <div className="mt-1 flex items-baseline justify-between gap-2 font-mono tabular-nums">
            <span
              data-testid="struct-tourism-balance-value"
              className={`text-sm font-semibold whitespace-nowrap ${
                w3.servicesAndTourismBalanceUsdM <= -500 ? 'text-red-400' : 'text-slate-100'
              }`}
            >
              {w3.servicesAndTourismBalanceUsdM >= 0 ? '+' : ''}
              {w3.servicesAndTourismBalanceUsdM}M/m
            </span>
            <span className="text-[10.5px] text-slate-400 whitespace-nowrap">
              FX ${formatInteger(w3.implicitDollarCardFx)}
            </span>
          </div>
          {!isExecutive && (
            <div className="mt-1 text-[10px] text-slate-400 font-mono tabular-nums leading-snug">
              ARCA +${formatNumber(w3.perceptionFiscalRevenueTrn, 2)}B · FMI {w3.imfPerceptionFrictionScore}%
            </div>
          )}
        </div>

        {/* W3-4. Deuda Provincial Ley NY y Contagio */}
        <div
          data-testid="struct-provincial-solvency"
          className="px-3.5 py-2.5 min-w-0 sm:border-r border-[#1A2230]"
        >
          <div className="flex items-center justify-between gap-1.5 text-[11px]">
            <span className="inline-flex items-center gap-1 font-medium text-slate-300 whitespace-nowrap">
              <MapPin className="w-3 h-3 text-amber-400 shrink-0" aria-hidden="true" />
              <span>Solv. Prov. NY</span>
            </span>
            <span
              className={`font-mono text-[10px] font-semibold whitespace-nowrap ${
                w3.pendingProvincialBailout
                  ? 'text-red-400'
                  : w3.provincialSolvencyIndex <= 52
                    ? 'text-amber-300'
                    : 'text-emerald-400'
              }`}
            >
              {w3.pendingProvincialBailout
                ? 'Riesgo Default'
                : w3.provincialDefaultsCount > 0
                  ? `${w3.provincialDefaultsCount} default`
                  : 'Solvente'}
            </span>
          </div>
          <div className="mt-1 flex items-baseline justify-between gap-2 font-mono tabular-nums">
            <span
              data-testid="struct-provincial-solvency-value"
              className={`text-sm font-semibold whitespace-nowrap ${
                w3.provincialSolvencyIndex <= 45
                  ? 'text-red-400'
                  : w3.provincialSolvencyIndex <= 58
                    ? 'text-amber-300'
                    : 'text-slate-100'
              }`}
            >
              {w3.provincialSolvencyIndex}/100
            </span>
            <span className="text-[10.5px] text-slate-400 whitespace-nowrap">
              {w3.pendingProvincialBailout
                ? `+${w3.pendingProvincialBailout.contagionRiskBps} pb RP`
                : `Contagio +${w3.lastProvincialContagionBps} pb`}
            </span>
          </div>
          {!isExecutive && (
            <div className="mt-1 text-[10px] text-slate-400 leading-snug truncate">
              {w3.atRiskProvinceName}
            </div>
          )}
        </div>

        {/* W3-5. Deuda Comercial Importadora y BOPREAL (24-36M) */}
        <div
          data-testid="struct-commercial-debt-bopreal"
          className="px-3.5 py-2.5 min-w-0 sm:col-span-1 lg:col-span-2"
        >
          <div className="flex items-center justify-between gap-1.5 text-[11px]">
            <span className="inline-flex items-center gap-1 font-medium text-slate-300 whitespace-nowrap">
              <Ship className="w-3 h-3 text-sky-300 shrink-0" aria-hidden="true" />
              <span>Deuda Comercial Imp. y BOPREAL (24–36M)</span>
            </span>
            <span
              className={`font-mono text-[10px] font-semibold whitespace-nowrap ${
                w3.commercialDebtAlert
                  ? 'text-red-400'
                  : w3.deudaComercialImportadores <= 5
                    ? 'text-emerald-400'
                    : 'text-amber-300'
              }`}
            >
              Líneas {w3.tradeCreditLinesPct}%
            </span>
          </div>
          <div className="mt-1 flex items-baseline justify-between gap-2 font-mono tabular-nums">
            <span
              data-testid="struct-commercial-debt-value"
              className={`text-sm font-semibold whitespace-nowrap ${
                w3.deudaComercialImportadores >= 12 ? 'text-red-400' : 'text-slate-100'
              }`}
            >
              USD {formatNumber(w3.deudaComercialImportadores, 1)}B
            </span>
            <span className="text-[10.5px] text-slate-400 whitespace-nowrap">
              BOPREAL USD {formatInteger(w3.boprealCommittedUsdM)}M · Insumos +{formatNumber(w3.importedInputCostSurchargePct, 1)}%
            </span>
          </div>
          {!isExecutive && (
            <div className="mt-1 text-[10px] text-slate-400 font-mono tabular-nums leading-snug">
              {w3.boprealMaturitiesSchedule.length > 0
                ? `Próx. vto BOPREAL: M${w3.boprealMaturitiesSchedule[0].maturityMonth} (USD ${w3.boprealMaturitiesSchedule[0].amountUsdM}M · ${w3.boprealMaturitiesSchedule[0].tenorMonths}M)`
                : 'Sin vencimientos BOPREAL comprometidos'}
            </div>
          )}
        </div>
      </div>

      {/* Wave 4 — 5 Structural Realism Mechanics: Vaca Muerta, Apertura Asimétrica, Dólar Cripto, Obras Sociales y CIADI */}
      <div
        data-testid="structural-wave4-row"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 border-t border-[#1A2230]"
      >
        {/* W4-1. Balanza Energética, Vaca Muerta y Ductos */}
        <div
          data-testid="struct-energy-vaca-muerta"
          className="px-3.5 py-2.5 min-w-0 border-b sm:border-r border-[#1A2230]"
        >
          <div className="flex items-center justify-between gap-1.5 text-[11px]">
            <span className="inline-flex items-center gap-1 font-medium text-slate-300 whitespace-nowrap">
              <Flame className="w-3 h-3 text-amber-400 shrink-0" aria-hidden="true" />
              <span>Vaca Muerta</span>
            </span>
            <span
              className={`font-mono text-[10px] font-semibold whitespace-nowrap ${
                w4.energyBottleneckAlert
                  ? 'text-amber-300'
                  : w4.energyPipelineMatured
                    ? 'text-emerald-400'
                    : 'text-sky-300'
              }`}
            >
              {w4.energyPipelineMatured
                ? 'Ductos OK'
                : w4.energyPipelineScheme !== 'none'
                  ? `Obra ${w4.energyPipelineMaturationTurnsRemaining}m`
                  : w4.energyBottleneckAlert
                    ? 'Topado'
                    : 'Base'}
            </span>
          </div>
          <div className="mt-1 flex items-baseline justify-between gap-2 font-mono tabular-nums">
            <span
              data-testid="struct-energy-balance-value"
              className={`text-sm font-semibold whitespace-nowrap ${
                w4.balanzaEnergeticaAnual >= 5.5
                  ? 'text-emerald-400'
                  : w4.balanzaEnergeticaAnual < 2
                    ? 'text-red-400'
                    : 'text-slate-100'
              }`}
            >
              {w4.balanzaEnergeticaAnual >= 0 ? '+' : ''}USD {formatNumber(w4.balanzaEnergeticaAnual, 1)}B
            </span>
            <span className="text-[10.5px] text-slate-400 whitespace-nowrap">
              Ductos {w4.capacidadEvacuacionDuctos}%
            </span>
          </div>
          {!isExecutive && (
            <div className="mt-1 text-[10px] text-slate-400 font-mono tabular-nums leading-snug">
              {w4.winterLngImportActive
                ? `GNL invierno -USD ${w4.winterLngImportDrainUsdM}M/m`
                : 'Sin déficit GNL este mes'}
            </div>
          )}
        </div>

        {/* W4-2. Apertura Comercial Asimétrica */}
        <div
          data-testid="struct-asymmetric-trade"
          className="px-3.5 py-2.5 min-w-0 border-b lg:border-r border-[#1A2230]"
        >
          <div className="flex items-center justify-between gap-1.5 text-[11px]">
            <span className="inline-flex items-center gap-1 font-medium text-slate-300 whitespace-nowrap">
              <Factory className="w-3 h-3 text-sky-400 shrink-0" aria-hidden="true" />
              <span>Apertura Asim.</span>
            </span>
            <span
              className={`font-mono text-[10px] font-semibold whitespace-nowrap ${
                w4.asymmetricTradeAlert ? 'text-red-400' : 'text-emerald-400'
              }`}
            >
              {w4.asymmetricTradeAlert ? 'Estrés PyME' : 'Estable'}
            </span>
          </div>
          <div className="mt-1 flex items-baseline justify-between gap-2 font-mono tabular-nums">
            <span
              data-testid="struct-asymmetric-tariffs-value"
              className="text-sm font-semibold text-slate-100 whitespace-nowrap"
            >
              {w4.tariffsInputsCapitalPct}% / {w4.tariffsFinalGoodsPct}%
            </span>
            <span className="text-[10.5px] text-slate-400 whitespace-nowrap">
              PyMEs {w4.smeClosuresIndex}/100
            </span>
          </div>
          {!isExecutive && (
            <div className="mt-1 text-[10px] text-slate-400 font-mono tabular-nums leading-snug">
              Ins/Fin · Imp +{w4.finalGoodsImportSurgeUsdM}M · Des +{formatNumber(w4.urbanUnemploymentDeltaPp, 1)}pp
            </div>
          )}
        </div>

        {/* W4-3. Dólar Cripto USDT 24/7 y Regulación CNV */}
        <div
          data-testid="struct-dolar-cripto"
          className="px-3.5 py-2.5 min-w-0 border-b sm:border-r lg:border-r-0 border-[#1A2230]"
        >
          <div className="flex items-center justify-between gap-1.5 text-[11px]">
            <span className="inline-flex items-center gap-1 font-medium text-slate-300 whitespace-nowrap">
              <Coins className="w-3 h-3 text-cyan-400 shrink-0" aria-hidden="true" />
              <span>Dólar Cripto</span>
            </span>
            <span
              className={`font-mono text-[10px] font-semibold whitespace-nowrap ${
                w4.cryptoAlert ? 'text-amber-300' : 'text-cyan-300'
              }`}
            >
              +{formatNumber(w4.cryptoSpreadVsMepPct, 1)}% MEP
            </span>
          </div>
          <div className="mt-1 flex items-baseline justify-between gap-2 font-mono tabular-nums">
            <span
              data-testid="struct-dolar-cripto-value"
              className="text-sm font-semibold text-cyan-200 whitespace-nowrap"
            >
              ${formatInteger(w4.dolarCriptoUsdtFx)}
            </span>
            <span className="text-[10.5px] text-slate-400 whitespace-nowrap">
              Finde {w4.weekendNoiseDeltaPct >= 0 ? '+' : ''}
              {formatNumber(w4.weekendNoiseDeltaPct, 1)}%
            </span>
          </div>
          {!isExecutive && (
            <div className="mt-1 text-[10px] text-slate-400 font-mono tabular-nums leading-snug truncate">
              CNV: {w4.cnvCryptoTightening === 'libre' ? 'Libre' : w4.cnvCryptoTightening === 'parking-cnv' ? 'Parking' : 'Rampas'} · {w4.weekendNoiseDriver}
            </div>
          )}
        </div>

        {/* W4-4. Obras Sociales Sindicales y Prepagas */}
        <div
          data-testid="struct-obras-sociales"
          className="px-3.5 py-2.5 min-w-0 sm:border-r border-[#1A2230]"
        >
          <div className="flex items-center justify-between gap-1.5 text-[11px]">
            <span className="inline-flex items-center gap-1 font-medium text-slate-300 whitespace-nowrap">
              <HeartPulse className="w-3 h-3 text-rose-400 shrink-0" aria-hidden="true" />
              <span>Salud / OS</span>
            </span>
            <span
              className={`font-mono text-[10px] font-semibold whitespace-nowrap ${
                w4.medicalShortageAlert
                  ? 'text-red-400'
                  : w4.obrasSocialesDeregulated
                    ? 'text-emerald-400'
                    : 'text-slate-300'
              }`}
            >
              {w4.medicalShortageAlert
                ? 'Escasez'
                : w4.obrasSocialesDeregulated
                  ? 'Libre Elec.'
                  : 'Sindical'}
            </span>
          </div>
          <div className="mt-1 flex items-baseline justify-between gap-2 font-mono tabular-nums">
            <span
              data-testid="struct-union-warchest-value"
              className="text-sm font-semibold text-slate-100 whitespace-nowrap"
            >
              Caja {w4.unionWarChestPct}%
            </span>
            <span className="text-[10.5px] text-slate-400 whitespace-nowrap">
              Solv. {w4.privateHealthSystemSolvencyPct}%
            </span>
          </div>
          {!isExecutive && (
            <div className="mt-1 text-[10px] text-slate-400 font-mono tabular-nums leading-snug">
              Prepagas: {w4.prepagaPricingMode === 'libre' ? 'Libres' : w4.prepagaPricingMode === 'acuerdo-ipc' ? 'Acuerdo IPC' : 'Decreto'} · Atraso {formatNumber(w4.prepagaPriceLagPct, 0)}%
            </div>
          )}
        </div>

        {/* W4-5. Litigios Internacionales (CIADI / NY-Londres) e Índice de Seguridad Jurídica */}
        <div
          data-testid="struct-ciadi-legal"
          className="px-3.5 py-2.5 min-w-0 sm:col-span-1 lg:col-span-2"
        >
          <div className="flex items-center justify-between gap-1.5 text-[11px]">
            <span className="inline-flex items-center gap-1 font-medium text-slate-300 whitespace-nowrap">
              <Scale className="w-3 h-3 text-sky-300 shrink-0" aria-hidden="true" />
              <span>CIADI / NY–Londres y Seguridad Jurídica</span>
            </span>
            <span
              className={`font-mono text-[10px] font-semibold whitespace-nowrap ${
                w4.activeEmbargoEvent
                  ? 'text-red-400'
                  : w4.litigationAlert
                    ? 'text-amber-300'
                    : 'text-emerald-400'
              }`}
            >
              {w4.activeEmbargoEvent
                ? 'EMBARGO'
                : w4.litigationStrategy === 'negociar-quita'
                  ? 'Negociando'
                  : `Embargo ${w4.embargoRiskPct}%`}
            </span>
          </div>
          <div className="mt-1 flex items-baseline justify-between gap-2 font-mono tabular-nums">
            <span
              data-testid="struct-seguridad-juridica-value"
              className={`text-sm font-semibold whitespace-nowrap ${
                w4.seguridadJuridica >= 65
                  ? 'text-emerald-400'
                  : w4.seguridadJuridica < 40
                    ? 'text-red-400'
                    : 'text-slate-100'
              }`}
            >
              Seg. Jurídica {w4.seguridadJuridica}/100
            </span>
            <span className="text-[10.5px] text-slate-400 whitespace-nowrap">
              Pasivos USD {formatNumber(w4.pasivosContingentesUsdB, 1)}B · +{w4.permanentInvestmentHurdleBps} pb
            </span>
          </div>
          {!isExecutive && (
            <div className="mt-1 text-[10px] text-slate-400 font-mono tabular-nums leading-snug">
              Cambios retroactivos: {w4.retroactiveRuleChangesCount} · Cuotas pagadas: USD {formatInteger(w4.settlementInstallmentsPaidUsdM)}M
            </div>
          )}
        </div>
      </div>

      {/* Latest Puts notice (if any) */}
      {!sm.pendingPutsExecution && sm.lastPutsNotice && (
        <div
          data-testid="struct-puts-notice"
          className="px-4 py-1.5 border-t border-[#1A2230] text-[10.5px] text-amber-200/90"
        >
          {sm.lastPutsNotice}
        </div>
      )}
    </section>
  );
}
