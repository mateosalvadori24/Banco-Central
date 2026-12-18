import { useState } from 'react';
import {
  ArrowRightLeft,
  Banknote,
  CalendarClock,
  Landmark,
  ShieldCheck,
  TrendingDown,
  Wallet,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { normalizeEconomyMinisterPolicy } from '../engine/aiCounterpart';
import {
  computeAuctionLiveMetrics,
  normalizeMinisterAdvancedState,
  normalizeSovereignMaturity24M,
} from '../engine/etapa10MinisterEngine';
import { normalizeStructuralWave4State } from '../engine/structuralWave4Engine';
import type {
  BoardComplexityMode,
  EconomyMinisterPolicy,
  FgsMarketSupportMode,
  InternationalLitigationStrategy,
  MacroSnapshot,
  SovereignMaturityBucket24M,
  TreasuryFxPurchaseSource,
} from '../simulation/types';
import { formatNumber, formatUsdM } from '../utils/formatters';

export interface MinisterAccountsDebtTabProps {
  current: MacroSnapshot;
  ministerPolicy: EconomyMinisterPolicy;
  boardMode?: BoardComplexityMode;
  disabled?: boolean;
  onUpdateMinisterPolicy: (patch: Partial<EconomyMinisterPolicy>) => void;
  onExecuteDualBondSwap?: () => void;
  onExecuteCurveExtensionSwap?: () => void;
  onPurchaseTreasuryFx?: (source: TreasuryFxPurchaseSource) => void;
  onMinisterSovereignBuyback?: () => void;
  onIssueNyLawBond?: () => void;
  onNegotiateCiadiSettlement?: () => void;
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
  boardMode = 'full',
  disabled = false,
  onUpdateMinisterPolicy,
  onExecuteDualBondSwap,
  onExecuteCurveExtensionSwap,
  onPurchaseTreasuryFx,
  onMinisterSovereignBuyback,
  onIssueNyLawBond,
  onNegotiateCiadiSettlement,
}: MinisterAccountsDebtTabProps) {
  const mp = normalizeEconomyMinisterPolicy(ministerPolicy);
  const mState = current.ministerModeState;
  const adv = normalizeMinisterAdvancedState(mState?.advanced);
  const w4 = normalizeStructuralWave4State(current.structuralWave4, current);
  const isExecutive = boardMode === 'executive';
  const maturity24M = normalizeSovereignMaturity24M(adv.sovereignMaturity24M);
  const chartMaturity24M = maturity24M.map((b) => ({ ...b, label: `M+${b.monthOffset}` }));
  const [selectedOffset, setSelectedOffset] = useState<number>(1);

  const selectedBucket: SovereignMaturityBucket24M =
    maturity24M.find((b) => b.monthOffset === selectedOffset) ?? maturity24M[0];

  const countryRiskBps = current.capitalMarkets?.countryRiskBps ?? 1200;
  const treasuryCashTrn = current.treasuryAccountBalanceTrn ?? 0.8;
  const treasuryFxUsdM = current.treasuryFxBufferUsdM ?? 0;
  const primaryResultTrn = -current.treasuryDeficitTrn; // positive = surplus, negative = deficit
  const debtInterestCostTrn = Math.max(0.2, (countryRiskBps / 1000) * 0.45);
  const financialResultTrn = primaryResultTrn - debtInterestCostTrn;
  const rolloverPct = mState?.lastAuctionRolloverPct ?? 100;
  const canIssueNyBond = countryRiskBps < 750 && adv.nyLawBondCooldownTurns === 0;
  const auctionMetrics = computeAuctionLiveMetrics(current, mp);

  // Sovereign maturity mix (LECAP / BONCER / Dollar-Linked / Duales)
  const dualShare = Math.min(45, adv.dualBondExposurePct);
  const remainingShare = Math.max(10, 100 - dualShare);
  const lecapEff = Math.round((mp.lecapSharePct / 100) * remainingShare);
  const boncerEff = Math.round((mp.boncerSharePct / 100) * remainingShare);
  const dlEff = Math.max(0, remainingShare - lecapEff - boncerEff);

  const nearTerm6MTrn = maturity24M
    .filter((b) => b.monthOffset <= 6)
    .reduce((acc, b) => acc + b.fixedTrn + b.cerTrn + b.fxDualTrn, 0);
  const total24MTrn = maturity24M.reduce(
    (acc, b) => acc + b.fixedTrn + b.cerTrn + b.fxDualTrn,
    0
  );

  return (
    <div data-testid="minister-accounts-debt-tab" className="space-y-4">
      {/* Jurisdictional header */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-md bg-emerald-500/10 border border-emerald-500/30 text-[11px] text-emerald-200">
        <span className="font-medium">
          Secretaría de Finanzas y Deuda Soberana: Resultado Primario/Financiero, Licitaciones
          Multi-Instrumento, Perfil a 24 Meses y Canjes.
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

      {/* Interactive 24-Month Sovereign Maturity Profile */}
      <section
        data-testid="sovereign-maturity-24m-card"
        className="rounded-lg border border-slate-800 bg-[#0b101b] p-3.5 space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CalendarClock className="w-4 h-4 text-emerald-400" />
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-100">
              Perfil de Vencimientos Soberanos a 24 Meses (ARS Billones eq.)
            </h3>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono text-slate-300">
            <span>
              Corto plazo (M+1..M+6):{' '}
              <strong className="text-amber-300">${formatNumber(nearTerm6MTrn, 2)} B</strong>
            </span>
            <span>
              Stock 24M: <strong className="text-sky-300">${formatNumber(total24MTrn, 2)} B</strong>
            </span>
          </div>
        </div>

        <div className="h-[210px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartMaturity24M}
              margin={{ top: 6, right: 8, left: -14, bottom: 0 }}
              onClick={(state) => {
                const idx = Number(state?.activeTooltipIndex);
                if (Number.isInteger(idx) && chartMaturity24M[idx]) {
                  setSelectedOffset(chartMaturity24M[idx].monthOffset);
                }
              }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#1E2636" vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fill: '#94a3b8', fontSize: 10 }}
                interval={1}
                axisLine={{ stroke: '#253045' }}
              />
              <YAxis
                tick={{ fill: '#94a3b8', fontSize: 10 }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v) => `$${v}B`}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0E131D',
                  borderColor: '#334155',
                  fontSize: '11px',
                  borderRadius: '6px',
                }}
                formatter={(value: unknown, name: unknown) => [
                  `$${Number(value).toFixed(2)} B`,
                  String(name),
                ]}
              />
              <Bar dataKey="fixedTrn" name="LECAP / BONCAP" stackId="a" fill="#0ea5e9" />
              <Bar dataKey="cerTrn" name="BONCER (CER)" stackId="a" fill="#f59e0b" />
              <Bar
                dataKey="fxDualTrn"
                name="Dollar-Linked / Dual / Ley NY"
                stackId="a"
                fill="#10b981"
                radius={[2, 2, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Interactive selected bucket inspection + curve extension action */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800/80 text-[11px]">
          <div className="flex flex-wrap items-center gap-3 font-mono">
            <span className="text-slate-400">
              Mes seleccionado:{' '}
              <strong className="text-slate-100">M+{selectedBucket.monthOffset}</strong>
            </span>
            <span className="text-sky-300">LECAP ${selectedBucket.fixedTrn.toFixed(2)}B</span>
            <span className="text-amber-300">CER ${selectedBucket.cerTrn.toFixed(2)}B</span>
            <span className="text-emerald-300">
              FX/Dual ${selectedBucket.fxDualTrn.toFixed(2)}B
            </span>
          </div>
          <button
            type="button"
            data-testid="btn-debt-curve-extension"
            disabled={disabled || !onExecuteCurveExtensionSwap}
            onClick={() => onExecuteCurveExtensionSwap?.()}
            className="px-3 py-1 rounded text-[11px] font-semibold bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-200 disabled:opacity-45 cursor-pointer"
          >
            Canje Voluntario Extensión de Curva (-30 pb RP)
          </button>
        </div>
      </section>

      {/* Curva de Vencimientos Soberanos & Licitación Multi-Instrumento */}
      <section className="rounded-lg border border-slate-800 bg-[#0b101b] p-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Banknote className="w-4 h-4 text-sky-400" />
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-100">
              Licitación Primaria Multi-Instrumento (LECAP · BONCER · Dollar-Linked · Duales)
            </h3>
          </div>
          <span className="text-[11px] font-mono text-slate-300">
            Corte: <strong className="text-amber-300">{auctionMetrics.cutOffTnaPct}% TNA</strong> (
            {auctionMetrics.cutOffTemPct}% TEM) · Costo Fut.:{' '}
            <strong className="text-sky-300">
              {auctionMetrics.futureFinancialCostPctGdp.toFixed(2)}% PBI
            </strong>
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

      {/* Litigios Internacionales (CIADI / Tribunales NY-Londres) e Índice de Seguridad Jurídica */}
      <section
        data-testid="minister-debt-ciadi-section"
        className={`rounded-lg border p-3.5 space-y-3 ${
          w4.activeEmbargoEvent || w4.litigationAlert
            ? 'border-amber-500/45 bg-[#121015]'
            : 'border-slate-800 bg-[#0b101b]'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Landmark className="w-4 h-4 text-amber-400" />
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-100">
              Litigios Internacionales (CIADI / Tribunales NY–Londres) y Seguridad Jurídica
            </h3>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono tabular-nums">
            <span data-testid="val-debt-pasivos-contingentes" className="text-amber-300 font-semibold">
              Pasivos Conting.: USD {formatNumber(w4.pasivosContingentesUsdB, 1)}B
            </span>
            <span
              data-testid="val-debt-seguridad-juridica"
              className={
                w4.seguridadJuridica >= 65
                  ? 'text-emerald-300 font-semibold'
                  : w4.seguridadJuridica <= 42
                    ? 'text-red-400 font-semibold'
                    : 'text-sky-300 font-semibold'
              }
            >
              Seg. Jurídica: {w4.seguridadJuridica}/100
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
          {(
            [
              {
                id: 'negociar-quita',
                label: 'Negociar Acuerdos con Quita',
                hint: 'Cuotas mensuales (-USD 160..240M/m), evita embargos, reduce pasivo y baja -30 pb RP.',
              },
              {
                id: 'litigar-dilatar',
                label: 'Litigar y Dilatar',
                hint: 'Ahorra divisas hoy, pero eleva riesgo de embargos externos y encarece financiamiento.',
              },
            ] as Array<{ id: InternationalLitigationStrategy; label: string; hint: string }>
          ).map((opt) => {
            const active = (mp.litigationStrategy ?? w4.litigationStrategy) === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                disabled={disabled}
                data-testid={`btn-debt-litigation-${opt.id}`}
                onClick={() => onUpdateMinisterPolicy({ litigationStrategy: opt.id })}
                className={`p-2.5 rounded-md border text-left transition-colors cursor-pointer ${
                  active
                    ? opt.id === 'negociar-quita'
                      ? 'border-emerald-400 bg-emerald-500/15 text-emerald-100'
                      : 'border-amber-400 bg-amber-500/15 text-amber-100'
                    : 'border-slate-800 bg-slate-900/50 text-slate-400 hover:text-slate-200'
                }`}
              >
                <div className="text-xs font-semibold">{opt.label}</div>
                <div className="text-[10px] opacity-80 mt-0.5 leading-snug">{opt.hint}</div>
              </button>
            );
          })}

          <div className="rounded-md border border-slate-800 bg-slate-900/50 p-2.5 flex flex-col justify-between gap-2">
            <div className="space-y-0.5 text-[10.5px] font-mono tabular-nums">
              <div className="flex justify-between">
                <span className="text-slate-400 font-sans">Riesgo embargo ext.</span>
                <span className={w4.embargoRiskPct >= 55 ? 'text-red-400 font-semibold' : 'text-slate-200'}>
                  {w4.embargoRiskPct}%
                </span>
              </div>
              {!isExecutive && (
                <>
                  <div className="flex justify-between">
                    <span className="text-slate-400 font-sans">Cambios retroactivos</span>
                    <span className={w4.retroactiveRuleChangesCount > 0 ? 'text-red-400 font-semibold' : 'text-emerald-300'}>
                      {w4.retroactiveRuleChangesCount} (+{w4.permanentInvestmentHurdleBps} pb)
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400 font-sans">Acuerdos pagados</span>
                    <span className="text-sky-300">USD {w4.settlementInstallmentsPaidUsdM}M</span>
                  </div>
                </>
              )}
            </div>
            <button
              type="button"
              data-testid="btn-debt-ciadi-settlement"
              disabled={disabled || !onNegotiateCiadiSettlement || w4.pasivosContingentesUsdB <= 0.5}
              onClick={() => onNegotiateCiadiSettlement?.()}
              className="w-full py-1.5 px-2 rounded text-[10.5px] font-semibold bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/45 text-emerald-200 disabled:opacity-40 cursor-pointer"
            >
              Cerrar Tramo c/Quita (-$350M → -$2,5B)
            </button>
          </div>
        </div>

        {w4.lastLitigationNotice && (
          <div className="text-[11px] text-amber-200/90 bg-slate-950/60 border border-slate-800 rounded px-2.5 py-1.5">
            {w4.lastLitigationNotice}
          </div>
        )}
      </section>
    </div>
  );
}
