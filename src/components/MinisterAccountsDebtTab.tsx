import {
  ArrowRightLeft,
  Banknote,
  Landmark,
  ShieldCheck,
  TrendingDown,
  Wallet,
} from 'lucide-react';
import { normalizeEconomyMinisterPolicy } from '../engine/aiCounterpart';
import { normalizeMinisterAdvancedState } from '../engine/etapa10MinisterEngine';
import { build24MonthSovereignMaturityProfile } from '../engine/secretariatsEngine';
import type {
  EconomyMinisterPolicy,
  FgsMarketSupportMode,
  MacroSnapshot,
  TreasuryFxPurchaseSource,
} from '../simulation/types';
import { formatUsdM } from '../utils/formatters';
import { SovereignMaturity24MChart } from './minister/SovereignMaturity24MChart';

export interface MinisterAccountsDebtTabProps {
  current: MacroSnapshot;
  ministerPolicy: EconomyMinisterPolicy;
  disabled?: boolean;
  onUpdateMinisterPolicy: (patch: Partial<EconomyMinisterPolicy>) => void;
  onExecuteDualBondSwap?: () => void;
  onPurchaseTreasuryFx?: (source: TreasuryFxPurchaseSource) => void;
  onMinisterSovereignBuyback?: () => void;
  onIssueNyLawBond?: () => void;
}

const FGS_MODES: Array<{ id: FgsMarketSupportMode; label: string; hint: string }> = [
  { id: 'none', label: 'Sin Intervención', hint: 'Preserva FGS y credibilidad institucional' },
  {
    id: 'primary-auction',
    label: 'Licitaciones (+9% Roll.)',
    hint: 'Suscribe deuda primaria (-1 Cred., +1% Confl.)',
  },
  {
    id: 'bond-intervention',
    label: 'Intervenir Bonos (-45 pb)',
    hint: 'Sostiene paridad de bonos/brecha (-2 Cred.)',
  },
];

export function MinisterAccountsDebtTab({
  current,
  ministerPolicy,
  disabled = false,
  onUpdateMinisterPolicy,
  onExecuteDualBondSwap,
  onPurchaseTreasuryFx,
  onMinisterSovereignBuyback,
  onIssueNyLawBond,
}: MinisterAccountsDebtTabProps) {
  const mp = normalizeEconomyMinisterPolicy(ministerPolicy);
  const mState = current.ministerModeState;
  const adv = normalizeMinisterAdvancedState(mState?.advanced);
  const countryRiskBps = current.capitalMarkets?.countryRiskBps ?? 1200;
  const treasuryCashTrn = current.treasuryAccountBalanceTrn ?? 0.8;
  const treasuryFxUsdM = current.treasuryFxBufferUsdM ?? 0;
  const primaryResultTrn = -current.treasuryDeficitTrn; // positive = surplus, negative = deficit
  const debtInterestCostTrn = Math.max(0.2, (countryRiskBps / 1000) * 0.45);
  const financialResultTrn = primaryResultTrn - debtInterestCostTrn;
  const rolloverPct = mState?.lastAuctionRolloverPct ?? 100;
  const canIssueNyBond = countryRiskBps < 750 && adv.nyLawBondCooldownTurns === 0;

  // Sovereign maturity mix (LECAP / BONCER / Dollar-Linked / Duales)
  const dualShare = Math.min(45, adv.dualBondExposurePct);
  const remainingShare = Math.max(10, 100 - dualShare);
  const lecapEff = Math.round((mp.lecapSharePct / 100) * remainingShare);
  const boncerEff = Math.round((mp.boncerSharePct / 100) * remainingShare);
  const dlEff = Math.max(0, remainingShare - lecapEff - boncerEff);
  const maturity24M = build24MonthSovereignMaturityProfile(current, mp);

  return (
    <div data-testid="minister-accounts-debt-tab" className="space-y-4">
      {/* Jurisdictional header */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-md bg-emerald-500/10 border border-emerald-500/30 text-[11px] text-emerald-200">
        <span className="font-medium">
          Cuentas Públicas y Deuda Soberana del Tesoro: Resultado Primario/Financiero, Caja ARS/USD, Curva Soberana y Canjes.
        </span>
        <span className="text-slate-400 font-mono">
          Base Monetaria y Pases: Balance BCRA (IA)
        </span>
      </div>

      {/* KPI Strip: Primary, Financial, Cash ARS, Cash USD, Country Risk, Rollover */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2">
        <div className="rounded-md border border-slate-800 bg-[#0b101b] p-2.5">
          <div className="text-[10px] uppercase tracking-wider text-slate-400">
            Res. Primario
          </div>
          <div
            className={`text-sm font-mono font-bold mt-0.5 ${
              primaryResultTrn >= 0 ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            {primaryResultTrn >= 0 ? '+' : '-'}${Math.abs(primaryResultTrn).toFixed(2)}B
          </div>
          <div className="text-[10px] text-slate-500">Mensual ARS</div>
        </div>

        <div className="rounded-md border border-slate-800 bg-[#0b101b] p-2.5">
          <div className="text-[10px] uppercase tracking-wider text-slate-400">
            Res. Financiero
          </div>
          <div
            className={`text-sm font-mono font-bold mt-0.5 ${
              financialResultTrn >= 0 ? 'text-emerald-400' : 'text-amber-300'
            }`}
          >
            {financialResultTrn >= 0 ? '+' : '-'}${Math.abs(financialResultTrn).toFixed(2)}B
          </div>
          <div className="text-[10px] text-slate-500">Tras intereses</div>
        </div>

        <div className="rounded-md border border-slate-800 bg-[#0b101b] p-2.5">
          <div className="text-[10px] uppercase tracking-wider text-slate-400">
            Cuenta Tesoro
          </div>
          <div className="text-sm font-mono font-bold text-sky-300 mt-0.5">
            ${treasuryCashTrn.toFixed(2)}B
          </div>
          <div className="text-[10px] text-slate-500">Caja ARS en BCRA</div>
        </div>

        <div className="rounded-md border border-slate-800 bg-[#0b101b] p-2.5">
          <div className="text-[10px] uppercase tracking-wider text-slate-400">
            Caja USD Tesoro
          </div>
          <div className="text-sm font-mono font-bold text-emerald-300 mt-0.5">
            {formatUsdM(treasuryFxUsdM)}
          </div>
          <div className="text-[10px] text-slate-500">Vencimientos ext.</div>
        </div>

        <div className="rounded-md border border-slate-800 bg-[#0b101b] p-2.5">
          <div className="text-[10px] uppercase tracking-wider text-slate-400">
            Riesgo País
          </div>
          <div
            className={`text-sm font-mono font-bold mt-0.5 ${
              countryRiskBps < 750
                ? 'text-emerald-400'
                : countryRiskBps < 1400
                  ? 'text-amber-300'
                  : 'text-rose-400'
            }`}
          >
            {Math.round(countryRiskBps)} pb
          </div>
          <div className="text-[10px] text-slate-500">EMBI+ Argentina</div>
        </div>

        <div className="rounded-md border border-slate-800 bg-[#0b101b] p-2.5">
          <div className="text-[10px] uppercase tracking-wider text-slate-400">
            Rollover Deuda
          </div>
          <div
            className={`text-sm font-mono font-bold mt-0.5 ${
              rolloverPct >= 100
                ? 'text-emerald-400'
                : rolloverPct >= 80
                  ? 'text-amber-300'
                  : 'text-rose-400'
            }`}
          >
            {rolloverPct.toFixed(0)}%
          </div>
          <div className="text-[10px] text-slate-500">Última licitación</div>
        </div>
      </div>

      {/* Curva de Vencimientos Soberanos (LECAP / BONCER / Dollar-Linked / Duales) */}
      <section className="rounded-lg border border-slate-800 bg-[#0b101b] p-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Banknote className="w-4 h-4 text-sky-400" />
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-100">
              Perfil y Composición de Deuda Soberana (LECAP · BONCER · Dollar-Linked · Duales)
            </h3>
          </div>
          <span className="text-[11px] font-mono text-slate-400">
            Premio Licitación: {mp.auctionCutOffSpreadPp >= 0 ? '+' : ''}
            {mp.auctionCutOffSpreadPp.toFixed(1)} pp · Buffer Canje Dual: {adv.dualBondSwapBufferTurns}m
          </span>
        </div>

        {/* Stacked allocation bar */}
        <div className="h-4 w-full rounded overflow-hidden flex border border-slate-700/80">
          <div
            style={{ width: `${lecapEff}%` }}
            className="bg-sky-500/80 h-full transition-all"
            title={`LECAP Tasa Fija: ${lecapEff}%`}
          />
          <div
            style={{ width: `${boncerEff}%` }}
            className="bg-amber-500/80 h-full transition-all"
            title={`BONCER (CER): ${boncerEff}%`}
          />
          <div
            style={{ width: `${dlEff}%` }}
            className="bg-emerald-500/80 h-full transition-all"
            title={`Dollar-Linked: ${dlEff}%`}
          />
          {dualShare > 0 && (
            <div
              style={{ width: `${dualShare}%` }}
              className="bg-purple-500/80 h-full transition-all"
              title={`Bonos Duales (Canje): ${dualShare}%`}
            />
          )}
        </div>

        <div className="flex flex-wrap items-center gap-4 text-[11px] font-mono text-slate-300">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-sky-500/80" />
            LECAP Tasa Fija {lecapEff}%
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-amber-500/80" />
            BONCER (CER) {boncerEff}%
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500/80" />
            Dollar-Linked {dlEff}%
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-purple-500/80" />
            Bonos Duales {dualShare}%
          </span>
        </div>

        {/* Interactive 24-month Sovereign Maturity Profile */}
        <SovereignMaturity24MChart profile={maturity24M} />

        {/* Operations grid: Dual Swap, ANSES FGS, Treasury FX Purchase, Sovereign Buyback / NY Law */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 pt-2 border-t border-slate-800/80">
          {/* Canje Voluntario Bonos Duales & ANSES FGS */}
          <div className="space-y-2.5 rounded-md border border-slate-800 bg-slate-900/50 p-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-100 flex items-center gap-1.5">
                <ArrowRightLeft className="w-3.5 h-3.5 text-purple-400" />
                Canje Voluntario y Respaldo ANSES (FGS)
              </span>
              <span className="text-[10px] font-mono text-purple-300">
                Exp. Dual: {adv.dualBondExposurePct}%
              </span>
            </div>
            <button
              type="button"
              data-testid="btn-debt-dual-swap"
              disabled={disabled || !onExecuteDualBondSwap || adv.dualBondSwapBufferTurns > 0}
              onClick={() => onExecuteDualBondSwap?.()}
              className="w-full py-1.5 px-2.5 rounded text-[11px] font-semibold bg-purple-500/15 hover:bg-purple-500/25 border border-purple-500/40 text-purple-200 disabled:opacity-40 cursor-pointer"
            >
              {adv.dualBondSwapBufferTurns > 0
                ? `Canje Dual Activo (${adv.dualBondSwapBufferTurns} turnos de alivio)`
                : 'Ejecutar Canje Voluntario a Bonos Duales (+12% Rollover · 3m)'}
            </button>

            <div className="pt-1">
              <div className="text-[10px] uppercase tracking-wider text-slate-400 mb-1.5">
                Coordinación FGS (ANSES) y Aseguradoras
              </div>
              <div className="grid grid-cols-3 gap-1">
                {FGS_MODES.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    disabled={disabled}
                    onClick={() => onUpdateMinisterPolicy({ fgsMarketSupportMode: m.id })}
                    title={m.hint}
                    className={`py-1.5 px-1.5 rounded text-[10px] font-semibold border cursor-pointer ${
                      mp.fgsMarketSupportMode === m.id
                        ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                        : 'border-slate-700 bg-slate-950/60 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Compra de Divisas con Superávit + Recompra Soberana + Ley NY */}
          <div className="space-y-2 rounded-md border border-slate-800 bg-slate-900/50 p-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-100 flex items-center gap-1.5">
                <Wallet className="w-3.5 h-3.5 text-emerald-400" />
                Tesorería en Dólares y Deuda Externa
              </span>
              <span className="text-[10px] font-mono text-emerald-300">
                Recomprado: {formatUsdM(mState?.totalSovereignBuybacksUsdM ?? 0)}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                data-testid="btn-debt-buy-fx-bcra"
                disabled={disabled || !onPurchaseTreasuryFx}
                onClick={() => onPurchaseTreasuryFx?.('bcra')}
                className="w-full min-w-0 py-1.5 px-2 rounded text-[10px] leading-tight text-center font-semibold bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/40 text-sky-200 disabled:opacity-40 cursor-pointer"
              >
                Comprar USD (BCRA)
              </button>
              <button
                type="button"
                data-testid="btn-debt-buy-fx-market"
                disabled={disabled || !onPurchaseTreasuryFx}
                onClick={() => onPurchaseTreasuryFx?.('mercado')}
                className="w-full min-w-0 py-1.5 px-2 rounded text-[10px] leading-tight text-center font-semibold bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-200 disabled:opacity-40 cursor-pointer"
              >
                Comprar USD (Mercado)
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              <button
                type="button"
                data-testid="btn-debt-sovereign-buyback"
                disabled={disabled || !onMinisterSovereignBuyback || treasuryFxUsdM < 300}
                onClick={() => onMinisterSovereignBuyback?.()}
                className="w-full min-w-0 py-1.5 px-2 rounded text-[10px] leading-tight font-semibold bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-200 disabled:opacity-40 inline-flex items-center justify-center gap-1 cursor-pointer"
              >
                <TrendingDown className="w-3 h-3 shrink-0" />
                <span className="truncate">Recompra Soberana</span>
              </button>
              <button
                type="button"
                data-testid="btn-debt-ny-bond"
                disabled={disabled || !onIssueNyLawBond || !canIssueNyBond}
                onClick={() => onIssueNyLawBond?.()}
                className="w-full min-w-0 py-1.5 px-2 rounded text-[10px] leading-tight font-semibold bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-200 disabled:opacity-40 inline-flex items-center justify-center gap-1 cursor-pointer"
              >
                <Landmark className="w-3 h-3 shrink-0" />
                <span className="truncate">{canIssueNyBond ? 'Emitir Ley NY' : 'Ley NY (<750 pb)'}</span>
              </button>
            </div>

            <div className="text-[10px] text-slate-400 flex items-center gap-1.5 pt-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>
                Letras Intransferibles rescatadas por tu gestión:{' '}
                <strong className="text-slate-200">
                  {formatUsdM(mState?.totalLetrasRetiredUsdM ?? 0)}
                </strong>
              </span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
