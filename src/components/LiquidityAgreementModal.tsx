import { Globe2, ShieldAlert, X } from 'lucide-react';
import { MAX_IMF_WAIVERS, SWAP_TRANCHE_CATALOG } from '../engine/macroEngine';
import { LIQUIDITY_FACILITY_OFFERS } from '../simulation/scenarios';
import type {
  CreditRatingState,
  LiquidityAgreement,
  LiquidityAgreementType,
  SwapTrancheId,
} from '../simulation/types';
import { formatNumber, formatUsdM } from '../utils/formatters';
import { MacroTooltip } from './MacroTooltip';

interface LiquidityAgreementModalProps {
  currentMonth: number;
  currentNetReservesUsdM: number;
  currentCredibility?: number;
  activeSwapTranches?: SwapTrancheId[];
  activeSwapsUsdM?: number;
  lastSwapTrancheNotice?: string | null;
  activeAgreement: LiquidityAgreement | null;
  imfWaiversUsed: number;
  creditRating?: CreditRatingState;
  onSelectFacility: (type: LiquidityAgreementType) => void;
  onToggleSwapTranche?: (trancheId: SwapTrancheId, action: 'activate' | 'repay') => void;
  onClose: () => void;
}

export function LiquidityAgreementModal({
  currentMonth,
  currentNetReservesUsdM,
  currentCredibility = 50,
  activeSwapTranches = [],
  activeSwapsUsdM = 1500,
  lastSwapTrancheNotice,
  activeAgreement,
  imfWaiversUsed,
  creditRating,
  onSelectFacility,
  onToggleSwapTranche,
  onClose,
}: LiquidityAgreementModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="swap-modal-title"
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="bg-[#111621] border border-[#2A354A] rounded-lg max-w-2xl w-full p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#1E2636]">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono text-amber-400 mb-1">
              <Globe2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Operaciones Internacionales · Mes {currentMonth}</span>
              <MacroTooltip tooltipKey="imfAuditWaiver" preferredPlacement="bottom" showIcon>
                <span className="sr-only">Detalles de auditoría trimestral y Waiver del FMI</span>
              </MacroTooltip>
            </div>
            <h2 id="swap-modal-title" className="font-display text-xl font-semibold text-slate-50">
              Financiamiento Externo: FMI y Líneas Repo
            </h2>
            <p className="mt-1 text-xs text-slate-300 leading-relaxed">
              Solicita desembolsos de liquidez externa para reforzar de inmediato las Reservas Internacionales Netas y Brutas. El Programa con el FMI ejecuta auditorías trimestrales (Meses 3, 6, 9, 12...) con desembolsos periódicos y negociación de Waivers (máx. {MAX_IMF_WAIVERS} por mandato).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar negociación de swaps"
            className="p-1.5 rounded text-slate-400 hover:text-slate-100 hover:bg-[#1B2435] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {activeAgreement ? (
          <div className="mt-5 p-4 bg-[#171E2C] border border-amber-500/40 rounded-md space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-amber-300">{activeAgreement.name} vigente</span>
              <span className="font-mono tabular-nums text-slate-300">
                Próxima auditoría: Mes {activeAgreement.targetMonth}
              </span>
            </div>
            <p className="text-xs text-slate-200 leading-relaxed">
              {activeAgreement.targetDescription}
            </p>
            {activeAgreement.type === 'imf-facility' && (
              <div className="pt-2 border-t border-[#243045] flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono tabular-nums text-slate-300">
                <span>Revisiones aprobadas: {activeAgreement.reviewsPassed ?? 0}</span>
                <span>
                  Waivers utilizados: {Math.max(imfWaiversUsed, activeAgreement.waiversUsed ?? 0)} / {MAX_IMF_WAIVERS}
                </span>
                <span className="text-emerald-400">
                  Próximo giro: +{formatUsdM(activeAgreement.quarterlyDisbursementUsdM ?? 1500)}
                </span>
              </div>
            )}
            <p className="text-[11px] text-slate-400">
              Debes completar o cerrar la revisión del acuerdo actual antes de negociar una nueva línea externa.
            </p>
          </div>
        ) : (
          <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-4">
            {LIQUIDITY_FACILITY_OFFERS.map((offer) => {
              const postReserves = currentNetReservesUsdM + offer.disbursementUsdM;
              return (
                <article
                  key={offer.type}
                  className="bg-[#0E131D] border border-[#222B3B] hover:border-amber-500/50 rounded-md p-4 flex flex-col justify-between transition-colors"
                >
                  <div>
                    <div className="text-[11px] font-mono text-slate-400">{offer.counterparty}</div>
                    <h3 className="mt-1 font-display text-base font-semibold text-slate-100">
                      {offer.name}
                    </h3>

                    <div className="mt-3 pt-3 border-t border-[#1A2230] flex items-baseline justify-between font-mono tabular-nums">
                      <span className="text-xs text-slate-400">Desembolso inmediato</span>
                      <span className="text-base font-semibold text-emerald-400">
                        +{formatUsdM(offer.disbursementUsdM)}
                      </span>
                    </div>
                    <div className="mt-1 flex items-baseline justify-between font-mono tabular-nums text-[11px]">
                      <span className="text-slate-500">Reservas post-acuerdo</span>
                      <span className="text-slate-200">{formatUsdM(postReserves)}</span>
                    </div>
                    {offer.type === 'bank-repo' && creditRating && (
                      <div className="mt-1 flex items-baseline justify-between font-mono tabular-nums text-[11px]">
                        <span className="text-slate-500">
                          Costo Repo (Nota {creditRating.grade} · {creditRating.outlook})
                        </span>
                        <span className="text-amber-300 font-semibold">
                          {formatNumber(creditRating.repoAnnualRatePct, 1)}% TNA USD
                        </span>
                      </div>
                    )}

                    <div className="mt-3 p-2.5 bg-[#171E2C] rounded text-[11px] text-slate-200 leading-relaxed">
                      <span className="font-semibold text-amber-400 block mb-0.5">
                        Condicionalidad ({offer.durationMonths} meses)
                      </span>
                      {offer.targetSummary}
                    </div>

                    <div className="mt-2.5 flex items-start gap-1.5 text-[11px] text-red-300/90 leading-snug">
                      <ShieldAlert className="w-3.5 h-3.5 text-red-400 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{offer.penaltySummary}</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectFacility(offer.type)}
                    className="mt-4 w-full px-3.5 py-2 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs transition-colors cursor-pointer"
                  >
                    Firmar {offer.type === 'imf-facility' ? 'Acuerdo (+USD 3.000M)' : 'Repo (+USD 1.500M)'}
                  </button>
                </article>
              );
            })}
          </div>
        )}

        {/* Gestión de Tramos de Swap / Líneas Repo Internacionales */}
        {onToggleSwapTranche && (
          <div
            data-testid="swap-tranches-panel"
            className="mt-5 pt-4 border-t border-[#1E2636] space-y-2.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <MacroTooltip tooltipKey="swapTranches" preferredPlacement="top">
                  <span className="text-xs font-semibold text-slate-100">
                    Gestión de Tramos de Swap / Líneas Repo (Reservas Brutas)
                  </span>
                </MacroTooltip>
              </div>
              <span className="text-[11px] font-mono tabular-nums text-sky-300">
                Swaps en Brutas: {formatUsdM(activeSwapsUsdM)}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
              {SWAP_TRANCHE_CATALOG.map((spec) => {
                const active = activeSwapTranches.includes(spec.id);
                const credOk = currentCredibility >= spec.credibilityMin;
                return (
                  <div
                    key={spec.id}
                    data-testid={`swap-tranche-${spec.id}`}
                    className={`p-3 rounded-md border flex flex-col justify-between space-y-2 ${
                      active
                        ? 'bg-emerald-950/25 border-emerald-500/55'
                        : 'bg-[#0E131D] border-[#222B3B]'
                    }`}
                  >
                    <div>
                      <div className="text-[10px] font-mono text-slate-400">{spec.counterparty}</div>
                      <div className="text-xs font-semibold text-slate-100 mt-0.5">{spec.name}</div>
                      <div className="mt-1.5 flex items-baseline justify-between font-mono tabular-nums text-[11px]">
                        <span className="text-emerald-400 font-semibold">
                          +{formatUsdM(spec.notionalUsdM)}
                        </span>
                        <span className="text-amber-300">
                          -{spec.monthlyInterestUsdM}M/mes ({formatNumber(spec.annualRatePct, 1)}%)
                        </span>
                      </div>
                      <p className="mt-1.5 text-[10px] text-slate-400 leading-snug">{spec.summary}</p>
                    </div>

                    <button
                      type="button"
                      disabled={!active && !credOk}
                      data-testid={`swap-tranche-btn-${spec.id}`}
                      onClick={() => onToggleSwapTranche(spec.id, active ? 'repay' : 'activate')}
                      className={`w-full py-1.5 px-2.5 rounded text-[11px] font-semibold transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                        active
                          ? 'bg-red-950/60 hover:bg-red-900/70 border border-red-500/60 text-red-200'
                          : 'bg-sky-500 hover:bg-sky-400 text-slate-950'
                      }`}
                    >
                      {active
                        ? 'Cancelar / Devolver Tramo'
                        : credOk
                          ? `Activar (+${formatUsdM(spec.notionalUsdM)})`
                          : `Req. Cred. ${spec.credibilityMin}%`}
                    </button>
                  </div>
                );
              })}
            </div>

            {lastSwapTrancheNotice && (
              <p
                data-testid="swap-tranche-notice"
                className="text-[11px] text-emerald-300 font-mono leading-snug"
              >
                {lastSwapTrancheNotice}
              </p>
            )}
          </div>
        )}

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded border border-[#2A354A] bg-[#171E2C] hover:bg-[#1E283A] text-xs font-medium text-slate-200 transition-colors cursor-pointer"
          >
            Volver al tablero
          </button>
        </div>
      </div>
    </div>
  );
}
