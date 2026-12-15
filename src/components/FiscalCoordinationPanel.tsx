import { useState } from 'react';
import { CheckCircle2, FileCheck2, Handshake, Landmark, ShieldAlert, TrendingDown } from 'lucide-react';
import { FISCAL_PACT_CATALOG } from '../engine/macroEngine';
import type { FiscalPactType, MacroSnapshot, SovereignBuybackSource } from '../simulation/types';
import { formatNumber } from '../utils/formatters';
import { MacroTooltip } from './MacroTooltip';

interface FiscalCoordinationPanelProps {
  current: MacroSnapshot;
  onNegotiatePact: (pactType: FiscalPactType) => void;
  onExecuteSovereignBuyback?: (amountUsdM: number, source: SovereignBuybackSource) => void;
  lastFiscalNotice: string | null;
  lastBuybackNotice?: string | null;
  disabled?: boolean;
}

const PACT_ORDER: FiscalPactType[] = [
  'primary-surplus-rate-anchor',
  'letras-buyback-negotiation',
  'hacienda-auction-coordination',
];

export function FiscalCoordinationPanel({
  current,
  onNegotiatePact,
  onExecuteSovereignBuyback,
  lastFiscalNotice,
  lastBuybackNotice = null,
  disabled = false,
}: FiscalCoordinationPanelProps) {
  const treasuryAccountTrn = current.treasuryAccountBalanceTrn ?? 1.4;
  const lastFlowTrn = current.lastTreasuryAccountFlowTrn ?? 0;
  const activePact = current.activeFiscalPact ?? null;
  const displayNotice = lastFiscalNotice ?? current.lastFiscalCoordinationNotice ?? null;
  const ministryScore = current.sectors.economyMinistry;
  const letrasUsdM = current.letrasIntransferiblesUsdM ?? 24000;
  const inPrimarySurplus = current.treasuryDeficitTrn <= 0;
  const fiscalAbsB = Math.abs(current.treasuryDeficitTrn);
  const interestCostTrn = current.treasuryInterestCostTrn ?? 0;
  const financialBalanceTrn =
    current.treasuryFinancialBalanceTrn ?? Number((current.treasuryDeficitTrn + interestCostTrn).toFixed(2));
  const inFinancialSurplus = financialBalanceTrn <= 0;
  const financialAbsB = Math.abs(financialBalanceTrn);
  const fiscalStreak = current.fiscalDisciplineStreak ?? 0;
  const treasuryFxBufferUsdM = current.treasuryFxBufferUsdM ?? 0;
  const lastSurplusAlloc = current.lastTreasurySurplusAllocation ?? null;
  const debtMicro = current.debtMicrostructure;
  const [buybackSource, setBuybackSource] = useState<SovereignBuybackSource>(() =>
    treasuryFxBufferUsdM < 300 && current.netReservesUsdM >= 500 ? 'reserves' : 'treasury-surplus'
  );
  const effectiveSource: SovereignBuybackSource = buybackSource;
  const bondParity = Math.max(
    22,
    Math.min(95, Math.round(current.capitalMarkets?.al30dParityUsd ?? 52))
  );
  const countryRiskBps = Math.round(current.capitalMarkets?.countryRiskBps ?? 1200);
  const availableBuybackUsdM =
    effectiveSource === 'treasury-surplus'
      ? Math.max(0, Math.round(treasuryFxBufferUsdM))
      : Math.max(0, Math.round(current.netReservesUsdM - 200));
  const buybackNotice = lastBuybackNotice ?? debtMicro?.lastBuybackNotice ?? null;

  return (
    <div data-testid="fiscal-coordination-panel" className="space-y-4">
      {/* Top Fiscal-Monetary Metrics Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 font-mono tabular-nums">
        <div className="p-3 rounded-md bg-[#0E131D] border border-[#1E2636]">
          <div className="flex items-center justify-between gap-1.5 text-[11px] text-slate-400 font-sans">
            <span className="inline-flex items-center gap-1.5">
              <Landmark className="w-3.5 h-3.5 text-sky-400 shrink-0" aria-hidden="true" />
              <span>Cuenta Corriente Tesoro</span>
            </span>
            <MacroTooltip tooltipKey="treasuryAccount" preferredPlacement="bottom" showIcon>
              <span className="sr-only">Información sobre Cuenta Corriente del Tesoro</span>
            </MacroTooltip>
          </div>
          <div
            data-testid="treasury-account-balance"
            className="text-base font-semibold text-slate-100 mt-1"
          >
            ${formatNumber(treasuryAccountTrn, 2)} B
          </div>
          <div
            data-testid="treasury-account-flow"
            className={`text-[10px] mt-1 ${
              lastFlowTrn > 0
                ? 'text-emerald-400'
                : lastFlowTrn < 0
                  ? 'text-red-400'
                  : 'text-slate-400'
            }`}
          >
            {lastFlowTrn > 0
              ? `Último mes: +$${formatNumber(lastFlowTrn, 2)} B (absorbió Base)`
              : lastFlowTrn < 0
                ? `Último mes: -$${formatNumber(Math.abs(lastFlowTrn), 2)} B (inyectó liquidez)`
                : 'Flujo neto neutro en el último cierre'}
          </div>
        </div>

        <div className="p-3 rounded-md bg-[#0E131D] border border-[#1E2636]">
          <div className="flex items-center justify-between gap-1.5 text-[11px] text-slate-400 font-sans">
            <span>Balance Fiscal (Primario / Financiero)</span>
            <MacroTooltip tooltipKey="treasurySurplusDynamics" preferredPlacement="bottom" showIcon>
              <span className="sr-only">Información sobre Dinámica de Superávit Fiscal</span>
            </MacroTooltip>
          </div>
          <div
            data-testid="treasury-primary-balance"
            className={`text-base font-semibold mt-1 ${
              inPrimarySurplus ? 'text-emerald-400' : current.treasuryDeficitTrn >= 1.5 ? 'text-red-400' : 'text-amber-300'
            }`}
          >
            {inPrimarySurplus
              ? `Prim. +$${formatNumber(fiscalAbsB, 2)} B/mes`
              : `Prim. -$${formatNumber(fiscalAbsB, 2)} B/mes`}
          </div>
          <div
            data-testid="treasury-financial-balance"
            className={`text-[10.5px] mt-0.5 ${
              inFinancialSurplus ? 'text-emerald-300' : 'text-amber-300/90'
            }`}
          >
            {inFinancialSurplus
              ? `Financiero: Superávit +$${formatNumber(financialAbsB, 2)} B`
              : `Financiero: Déficit -$${formatNumber(financialAbsB, 2)} B`}
            {interestCostTrn > 0 ? ` (Int. $${formatNumber(interestCostTrn, 2)} B)` : ''}
          </div>
          <div className="text-[10px] text-slate-400 font-sans mt-1 flex items-center justify-between gap-2">
            <span>
              Economía:{' '}
              <span
                className={`font-mono font-semibold ${
                  ministryScore >= 45
                    ? 'text-emerald-400'
                    : ministryScore >= 25
                      ? 'text-amber-300'
                      : 'text-red-400'
                }`}
              >
                {ministryScore}%
              </span>
            </span>
            <span className="font-mono text-slate-300" data-testid="fiscal-discipline-streak">
              Disciplina: {fiscalStreak}t
            </span>
          </div>
        </div>

        <div className="p-3 rounded-md bg-[#0E131D] border border-[#1E2636]">
          <div className="text-[11px] text-slate-400 font-sans">Letras Intransferibles y Colchón USD</div>
          <div
            data-testid="treasury-letras-stock"
            className="text-base font-semibold text-amber-300 mt-1"
          >
            USD {letrasUsdM.toLocaleString('es-AR')}M
          </div>
          <div className="text-[10px] text-slate-400 font-sans mt-1 flex items-center justify-between gap-2">
            <span>
              Val. ~25%:{' '}
              <span className="font-mono text-slate-200">
                USD {Math.round(letrasUsdM * 0.25).toLocaleString('es-AR')}M
              </span>
            </span>
            <span className="font-mono text-sky-300" data-testid="treasury-fx-buffer">
              Colchón: USD {treasuryFxBufferUsdM.toLocaleString('es-AR')}M
            </span>
          </div>
        </div>
      </div>

      {/* Primary & Financial Surplus Allocation Strip */}
      {(inPrimarySurplus || lastSurplusAlloc) && (
        <div
          data-testid="treasury-surplus-allocation-card"
          className="px-3.5 py-2.5 rounded-md bg-emerald-950/20 border border-emerald-500/35 text-xs text-slate-200 space-y-1"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-semibold text-emerald-300">
              Destino del Superávit del Tesoro (Libre · Sin Topes)
            </span>
            {lastSurplusAlloc && (
              <span className="font-mono tabular-nums text-[11px] text-emerald-300">
                +${formatNumber(lastSurplusAlloc.surplusTrn, 2)} B ejecutados
              </span>
            )}
          </div>
          {lastSurplusAlloc ? (
            <p className="text-[11px] text-slate-300 leading-relaxed font-mono tabular-nums">
              Cta. Cte. BCRA: +${formatNumber(lastSurplusAlloc.treasuryAccountDepositTrn ?? 0, 2)} B · Recompra Letras: USD {lastSurplusAlloc.letrasBuybackUsdM.toLocaleString('es-AR')}M · Compra USD vencimientos: +USD {lastSurplusAlloc.fxBufferUsdM.toLocaleString('es-AR')}M
            </p>
          ) : (
            <p className="text-[11px] text-slate-300 leading-relaxed">
              Al sostener emisión cero y coordinación con perfil ortodoxo o reformista, el Tesoro consolida superávit primario y financiero sin techo, acumulando saldo en su Cuenta Corriente en el BCRA, recomprando Letras Intransferibles y comprando divisas para vencimientos.
            </p>
          )}
        </div>
      )}

      {/* Notice Banner */}
      {displayNotice && (
        <div
          data-testid="fiscal-coordination-notice"
          className="px-3 py-2 rounded-md bg-[#0E131D] border border-sky-500/40 text-xs text-slate-200 leading-relaxed"
        >
          {displayNotice}
        </div>
      )}

      {/* Active Pact Status */}
      {activePact && activePact.status === 'active' ? (
        <div
          data-testid="active-fiscal-pact-card"
          className="p-3.5 rounded-md bg-emerald-950/20 border border-emerald-500/45 space-y-2"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-emerald-300 text-xs font-semibold">
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Pacto Vigente: {activePact.title}</span>
            </div>
            <span className="font-mono tabular-nums text-[11px] text-emerald-300">
              Firmado Mes {activePact.signedMonth} · Vence Mes {activePact.expiresMonth}
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-[11px] pt-1 border-t border-emerald-500/20">
            <div>
              <span className="text-slate-400 block">Compromiso del BCRA</span>
              <span className="text-slate-200">{activePact.commitmentSummary}</span>
            </div>
            <div>
              <span className="text-slate-400 block">Contraparte del Tesoro</span>
              <span className="text-emerald-200">{activePact.benefitSummary}</span>
            </div>
          </div>
          <div className="flex items-center gap-1.5 text-[10px] text-amber-300 font-mono">
            <ShieldAlert className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Incumplir el compromiso o emitir al Tesoro rompe el acuerdo (-5 Cred., -8% Economía).</span>
          </div>
        </div>
      ) : (
        <div className="px-3 py-2 rounded-md bg-[#0E131D] border border-[#1E2636] text-xs text-slate-400 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Handshake className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
            <span>Sin pacto fiscal-monetario activo. Puedes negociar un acuerdo bilateral con Hacienda.</span>
          </div>
          <MacroTooltip tooltipKey="treasuryCoordination" preferredPlacement="left" showIcon>
            <span className="sr-only">Información sobre Coordinación Fiscal-Monetaria</span>
          </MacroTooltip>
        </div>
      )}

      {/* Pact Negotiation Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {PACT_ORDER.map((pactType) => {
          const spec = FISCAL_PACT_CATALOG[pactType];
          const hasActive = Boolean(activePact && activePact.status === 'active');
          const enoughRelation = ministryScore >= spec.minMinistryRelation;
          const canSign = !disabled && !hasActive && enoughRelation;

          return (
            <div
              key={spec.type}
              data-testid={`fiscal-pact-card-${spec.type}`}
              className={`p-3.5 rounded-md bg-[#0E131D] border flex flex-col justify-between gap-3 ${
                canSign ? 'border-[#2B374D]' : 'border-[#1E2636] opacity-80'
              }`}
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <h4 className="text-xs font-semibold text-slate-100 leading-snug">
                    {spec.title}
                  </h4>
                  <span className="font-mono text-[10px] text-amber-300 whitespace-nowrap shrink-0">
                    {spec.durationMonths}m
                  </span>
                </div>

                <div className="space-y-1.5 text-[11px] leading-relaxed">
                  <div>
                    <span className="text-slate-400 font-medium">Compromiso BCRA: </span>
                    <span className="text-slate-200">{spec.commitmentSummary}</span>
                  </div>
                  <div>
                    <span className="text-emerald-400 font-medium">Beneficio Tesoro: </span>
                    <span className="text-slate-300">{spec.benefitSummary}</span>
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-[#1A2230] space-y-2">
                <div className="flex items-center justify-between text-[10px] font-mono tabular-nums">
                  <span className="text-slate-400">Requisito Economía</span>
                  <span className={enoughRelation ? 'text-emerald-400' : 'text-red-400'}>
                    ≥ {spec.minMinistryRelation}% (actual {ministryScore}%)
                  </span>
                </div>
                <button
                  type="button"
                  disabled={!canSign}
                  data-testid={`negotiate-pact-${spec.type}`}
                  onClick={() => onNegotiatePact(spec.type)}
                  className="w-full px-3 py-2 rounded bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed text-slate-950 font-semibold text-xs transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5"
                >
                  <FileCheck2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    {hasActive
                      ? 'Pacto en curso'
                      : !enoughRelation
                        ? `Requiere ${spec.minMinistryRelation}% Economía`
                        : 'Firmar Acuerdo'}
                  </span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Sovereign Bond Buyback below par (Etapa 5: Microestructura de Deuda) */}
      {onExecuteSovereignBuyback && (
        <div
          data-testid="sovereign-buyback-panel"
          className="p-3.5 rounded-md bg-[#0E131D] border border-sky-500/35 space-y-2.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <TrendingDown className="w-4 h-4 text-sky-400 shrink-0" aria-hidden="true" />
              <h4 className="text-xs font-semibold text-slate-100">
                Recompra de Bonos Soberanos bajo la Par (AL30D / GD30)
              </h4>
            </div>
            <span className="font-mono tabular-nums text-[11px] text-sky-300">
              Paridad {bondParity}% · Riesgo País {countryRiskBps} bps
            </span>
          </div>

          <p className="text-[11px] text-slate-400 leading-relaxed">
            Usa superávit cambiario del Tesoro o reservas netas para retirar deuda soberana con descuento, comprimir el EMBI y reducir vencimientos futuros en dólares.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[10.5px] font-mono tabular-nums">
            <button
              type="button"
              disabled={disabled}
              data-testid="btn-buyback-source-treasury"
              aria-pressed={effectiveSource === 'treasury-surplus'}
              onClick={() => setBuybackSource('treasury-surplus')}
              className={`px-2.5 py-2 rounded border text-left transition-colors cursor-pointer disabled:opacity-50 ${
                effectiveSource === 'treasury-surplus'
                  ? 'bg-emerald-500/15 border-emerald-500/70 text-emerald-200'
                  : 'bg-[#131A27] border-[#263247] text-slate-400 hover:text-slate-200'
              }`}
            >
              <div className="font-sans font-semibold text-[11px]">Superávit Tesoro · Colchón USD</div>
              <div className="mt-0.5 text-[10px]">
                Disponible: USD {Math.round(treasuryFxBufferUsdM).toLocaleString('es-AR')}M (sin tocar reservas BCRA)
              </div>
            </button>

            <button
              type="button"
              disabled={disabled}
              data-testid="btn-buyback-source-reserves"
              aria-pressed={effectiveSource === 'reserves'}
              onClick={() => setBuybackSource('reserves')}
              className={`px-2.5 py-2 rounded border text-left transition-colors cursor-pointer disabled:opacity-50 ${
                effectiveSource === 'reserves'
                  ? 'bg-sky-500/15 border-sky-500/70 text-sky-200'
                  : 'bg-[#131A27] border-[#263247] text-slate-400 hover:text-slate-200'
              }`}
            >
              <div className="font-sans font-semibold text-[11px]">Reservas Netas BCRA</div>
              <div className="mt-0.5 text-[10px]">
                Margen operable: USD {Math.max(0, Math.round(current.netReservesUsdM - 200)).toLocaleString('es-AR')}M
              </div>
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[#1A2230]">
            <div className="text-[10.5px] font-mono tabular-nums text-slate-400">
              Nominal rescatado:{' '}
              <strong className="text-emerald-300">
                USD {(debtMicro?.sovereignFaceValueRetiredUsdM ?? 0).toLocaleString('es-AR')}M
              </strong>
              {' · '}
              Efectivo aplicado:{' '}
              <strong className="text-sky-300">
                USD {(debtMicro?.sovereignBuybackTotalUsdM ?? 0).toLocaleString('es-AR')}M
              </strong>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={disabled || availableBuybackUsdM < 300}
                data-testid="btn-buyback-300"
                onClick={() => onExecuteSovereignBuyback(300, effectiveSource)}
                className="px-3 py-1.5 rounded bg-sky-500 hover:bg-sky-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 text-xs font-semibold transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
              >
                Recomprar USD 300M
              </button>
              <button
                type="button"
                disabled={disabled || availableBuybackUsdM < 600}
                data-testid="btn-buyback-600"
                onClick={() => onExecuteSovereignBuyback(600, effectiveSource)}
                className="px-3 py-1.5 rounded bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 text-xs font-semibold transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
              >
                Recomprar USD 600M
              </button>
            </div>
          </div>

          {buybackNotice && (
            <p
              data-testid="sovereign-buyback-notice"
              className="text-[11px] text-sky-200 leading-snug pt-1.5 border-t border-[#1E2636]"
            >
              {buybackNotice}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
