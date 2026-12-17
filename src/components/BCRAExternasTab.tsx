import {
  ArrowRightLeft,
  Coins,
  Globe2,
  Landmark,
  Plus,
  RefreshCw,
  ShieldCheck,
  Vault,
} from 'lucide-react';
import {
  normalizeChinaSwapFreeUseState,
  normalizeGoldOperationsState,
  normalizeSmlBrazilState,
} from '../engine/macroEngine';
import type {
  BoardComplexityMode,
  GoldOperationAction,
  LiquidityAgreement,
  MacroSnapshot,
} from '../simulation/types';
import { formatNumber, formatUsdM } from '../utils/formatters';
import { GeopoliticsGlobalCard } from './GeopoliticsGlobalCard';
import { MacroTooltip } from './MacroTooltip';

export interface BCRAExternasTabProps {
  current: MacroSnapshot;
  boardMode?: BoardComplexityMode;
  activeAgreement: LiquidityAgreement | null;
  lastDiplomacyNotice: string | null;
  onToggleChinaSwapFreeUse: (action: 'activate' | 'renew' | 'expand' | 'repay') => void;
  onToggleSmlBrazil: () => void;
  onExecuteGoldOperation?: (action: GoldOperationAction) => void;
  onRequestProactiveImfAdvance: () => void;
  onOpenSwapModal?: () => void;
  disabled?: boolean;
}

export function BCRAExternasTab({
  current,
  boardMode = 'full',
  activeAgreement,
  lastDiplomacyNotice,
  onToggleChinaSwapFreeUse,
  onToggleSmlBrazil,
  onExecuteGoldOperation,
  onRequestProactiveImfAdvance,
  onOpenSwapModal,
  disabled = false,
}: BCRAExternasTabProps) {
  const chinaSwap = normalizeChinaSwapFreeUseState(current.chinaSwapFreeUse);
  const smlBrazil = normalizeSmlBrazilState(current.smlBrazil);
  const goldOps = normalizeGoldOperationsState(current.goldOperations);
  const chinaExpandedCount = chinaSwap.expandedTranches ?? 0;
  const chinaMonthlyInterestUsdM = 55 + chinaExpandedCount * 30;

  const displayNotice =
    lastDiplomacyNotice ??
    goldOps.lastNotice ??
    chinaSwap.lastNotice ??
    smlBrazil.lastNotice ??
    null;

  const isImfActive = activeAgreement?.type === 'imf-facility';
  const imfCanAdvance =
    isImfActive &&
    (activeAgreement.advanceDisbursementsUsed ?? 0) < 1 &&
    !activeAgreement.treasuryEmittedThisQuarter &&
    current.credibility >= 45;

  const goldInVaultUsdM = Math.max(
    0,
    goldOps.totalGoldUsdM - goldOps.goldAbroadUsdM - goldOps.goldPledgedRepoUsdM
  );

  return (
    <div data-testid="bcra-externas-tab" className="space-y-4">
      {/* Jurisdictional header strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-md bg-sky-500/10 border border-sky-500/30 text-[11px] text-sky-200">
        <span className="font-medium">
          Relaciones Externas (Banca Central): Swap PBOC, Sistema SML Brasil, Repos Internacionales, Oro en el BIS y Metas Monetarias FMI.
        </span>
        <span className="text-slate-400 font-mono">
          Aranceles, BID/BM/CAF y Bonistas: Hacienda (IA)
        </span>
      </div>

      {displayNotice && (
        <div
          data-testid="external-diplomacy-notice"
          className="px-3 py-2 rounded-md bg-[#0E131D] border border-sky-500/40 text-xs text-slate-200 leading-relaxed"
        >
          {displayNotice}
        </div>
      )}

      {/* Geopolítica Financiera, 3 Calificadoras, MSCI y Carry Trade */}
      <GeopoliticsGlobalCard current={current} boardMode={boardMode} />

      {/* Row 1: Central Bank Bilateral Lines (China PBOC Swap, Brazil SML, International Repos) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {/* Swap China PBOC */}
        <div
          data-testid="diplomacy-china-swap-card"
          className={`p-3.5 rounded-md bg-[#0E131D] border flex flex-col justify-between gap-3 ${
            chinaSwap.active ? 'border-emerald-500/50' : 'border-[#253045]'
          }`}
        >
          <div className="space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-100">
                <Globe2 className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
                <span>Swap con China (PBOC)</span>
                <MacroTooltip tooltipKey="chinaSwapFreeUse" preferredPlacement="bottom" showIcon>
                  <span className="sr-only">Información sobre Swap con China PBOC</span>
                </MacroTooltip>
              </div>
              <span
                className={`font-mono text-[10px] font-semibold whitespace-nowrap ${
                  chinaSwap.active ? 'text-emerald-400' : 'text-slate-400'
                }`}
              >
                {chinaSwap.active ? `Hasta Mes ${chinaSwap.expiresMonth}` : 'Inactivo'}
              </span>
            </div>

            <p className="text-[11px] text-slate-300 leading-relaxed">
              Tramo RMB de libre disponibilidad (+{formatUsdM(chinaSwap.notionalUsdM)} Brutas). Paga
              importaciones (+USD {chinaSwap.monthlyImportShieldUsdM}M/mes neto) con USD{' '}
              {chinaMonthlyInterestUsdM}M/mes de interés
              {chinaExpandedCount > 0 ? ` · ${chinaExpandedCount}/2 ampliaciones` : ''}.
            </p>
          </div>

          <div className="pt-2 border-t border-[#1A2230] flex flex-wrap gap-1.5">
            {!chinaSwap.active ? (
              <button
                type="button"
                disabled={disabled || current.credibility < 25}
                data-testid="btn-china-swap-activate"
                onClick={() => onToggleChinaSwapFreeUse('activate')}
                className="w-full px-3 py-1.5 rounded bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed text-slate-950 font-semibold text-xs transition-colors cursor-pointer"
              >
                {current.credibility < 25
                  ? 'Requiere Credibilidad ≥ 25%'
                  : 'Activar Tramo RMB'}
              </button>
            ) : (
              <div className="grid grid-cols-2 gap-1.5 w-full">
                <button
                  type="button"
                  disabled={disabled}
                  data-testid="btn-china-swap-renew"
                  onClick={() => onToggleChinaSwapFreeUse('renew')}
                  className="px-2 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-slate-950 font-semibold text-[11px] transition-colors cursor-pointer inline-flex items-center justify-center gap-1 whitespace-nowrap"
                >
                  <RefreshCw className="w-3 h-3 shrink-0" aria-hidden="true" />
                  <span>Renovar</span>
                </button>
                <button
                  type="button"
                  disabled={disabled || chinaExpandedCount >= 2 || current.credibility < 30}
                  data-testid="btn-china-swap-expand"
                  onClick={() => onToggleChinaSwapFreeUse('expand')}
                  className="px-2 py-1.5 rounded bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed text-slate-950 font-semibold text-[11px] transition-colors cursor-pointer inline-flex items-center justify-center gap-1 whitespace-nowrap"
                >
                  <Plus className="w-3 h-3 shrink-0" aria-hidden="true" />
                  <span>{chinaExpandedCount >= 2 ? 'Tope 2/2' : 'Ampliar'}</span>
                </button>
                <button
                  type="button"
                  disabled={disabled}
                  data-testid="btn-china-swap-repay"
                  onClick={() => onToggleChinaSwapFreeUse('repay')}
                  className="col-span-2 px-2 py-1.5 rounded bg-[#23161B] hover:bg-red-950/60 border border-red-700/50 text-red-200 font-medium text-[11px] transition-colors cursor-pointer whitespace-nowrap"
                >
                  Cancelar Tramo RMB
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Sistema SML Brasil */}
        <div
          data-testid="diplomacy-sml-brazil-card"
          className={`p-3.5 rounded-md bg-[#0E131D] border flex flex-col justify-between gap-3 ${
            smlBrazil.active ? 'border-emerald-500/50' : 'border-[#253045]'
          }`}
        >
          <div className="space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-100">
                <ArrowRightLeft className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
                <span>Sistema SML con Brasil (BCB)</span>
              </div>
              <span
                className={`font-mono text-[10px] font-semibold whitespace-nowrap ${
                  smlBrazil.active ? 'text-emerald-400' : 'text-slate-400'
                }`}
              >
                {smlBrazil.active ? 'Activo' : 'Inactivo'}
              </span>
            </div>

            <p className="text-[11px] text-slate-300 leading-relaxed">
              Compensación bilateral en monedas locales (ARS/BRL). Ahorra +USD{' '}
              {smlBrazil.monthlyUsdSavingsUsdM}M/mes en divisas y comprime -{smlBrazil.fxGapReliefPp.toFixed(1)}{' '}
              pp la brecha.
            </p>

            <div className="text-[10px] font-mono text-slate-400">
              Requisito: ITCRM ≥ 78 (actual{' '}
              <span className={current.itcrm >= 78 ? 'text-emerald-400' : 'text-red-400'}>
                {formatNumber(current.itcrm, 1)}
              </span>
              )
            </div>
          </div>

          <div className="pt-2 border-t border-[#1A2230]">
            <button
              type="button"
              disabled={disabled || (!smlBrazil.active && current.itcrm < 78)}
              data-testid="btn-sml-brazil-toggle"
              onClick={onToggleSmlBrazil}
              className={`w-full px-3 py-1.5 rounded font-semibold text-xs transition-colors cursor-pointer disabled:bg-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed ${
                smlBrazil.active
                  ? 'bg-[#1D2535] hover:bg-[#273247] text-slate-100 border border-[#32405A]'
                  : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
              }`}
            >
              {smlBrazil.active
                ? 'Desactivar SML'
                : current.itcrm < 78
                  ? 'Bloqueado (ITCRM < 78)'
                  : 'Activar SML Brasil'}
            </button>
          </div>
        </div>

        {/* Préstamos Repo con Bancos Internacionales */}
        <div
          data-testid="bcra-repo-banks-card"
          className="p-3.5 rounded-md bg-[#0E131D] border border-[#253045] flex flex-col justify-between gap-3"
        >
          <div className="space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-100">
                <Landmark className="w-4 h-4 text-sky-400 shrink-0" aria-hidden="true" />
                <span>Préstamos Repo Internacionales</span>
              </div>
              <span className="font-mono text-[10px] text-sky-300">
                {activeAgreement ? activeAgreement.name.slice(0, 14) : 'Sin línea'}
              </span>
            </div>
            <p className="text-[11px] text-slate-300 leading-relaxed">
              Negociación directa de líneas Repo con bancos internacionales (contra BOPREAL / títulos) o facilidades de liquidez para reforzar reservas líquidas de corto plazo.
            </p>
            <div className="text-[10px] font-mono text-slate-400">
              Reservas Netas actuales: <strong className="text-slate-200">{formatUsdM(current.netReservesUsdM)}</strong>
            </div>
          </div>

          <div className="pt-2 border-t border-[#1A2230]">
            <button
              type="button"
              data-testid="btn-bcra-open-repo-modal"
              disabled={disabled || !onOpenSwapModal}
              onClick={() => onOpenSwapModal?.()}
              className="w-full px-3 py-1.5 rounded bg-sky-500/20 hover:bg-sky-500/30 border border-sky-500/40 text-sky-200 font-semibold text-xs transition-colors cursor-pointer disabled:opacity-40"
            >
              Gestionar Repos y Líneas de Liquidez
            </button>
          </div>
        </div>
      </div>

      {/* Row 2: Reservas de Oro en el BIS */}
      <section
        data-testid="bcra-gold-bis-section"
        className="rounded-lg border border-amber-500/30 bg-[#0b101b] p-3.5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <Coins className="w-4 h-4 text-amber-400" />
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-100">
              Reservas de Oro en el BIS (Basilea / Londres)
            </h3>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono text-slate-300">
            <span>
              Total Oro: <strong className="text-amber-300">{formatUsdM(goldOps.totalGoldUsdM)}</strong>
            </span>
            <span>
              En Bóveda BCRA: <strong>{formatUsdM(goldInVaultUsdM)}</strong>
            </span>
            <span>
              En BIS (Renta): <strong className="text-emerald-300">{formatUsdM(goldOps.goldAbroadUsdM)}</strong>
            </span>
            <span>
              Colateral Repo: <strong className="text-sky-300">{formatUsdM(goldOps.goldPledgedRepoUsdM)}</strong>
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
          <button
            type="button"
            data-testid="btn-gold-send-bis"
            disabled={disabled || !onExecuteGoldOperation || goldInVaultUsdM < 500}
            onClick={() => onExecuteGoldOperation?.('send-bis-yield')}
            className="p-2.5 rounded-md border border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/20 text-left disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <div className="text-xs font-semibold text-amber-200 flex items-center gap-1.5">
              <Vault className="w-3.5 h-3.5" />
              Colocar Oro en BIS (+Renta)
            </div>
            <div className="text-[10px] text-slate-400 mt-1">
              Transfiere USD 1.000M a Basilea/Londres para obtener rendimiento financiero mensual (+USD 18M/m). Riesgo de filtración mediática.
            </div>
          </button>

          <button
            type="button"
            data-testid="btn-gold-repo-usd"
            disabled={disabled || !onExecuteGoldOperation || goldInVaultUsdM + goldOps.goldAbroadUsdM < 1000}
            onClick={() => onExecuteGoldOperation?.('gold-repo-usd')}
            className="p-2.5 rounded-md border border-sky-500/40 bg-sky-500/10 hover:bg-sky-500/20 text-left disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <div className="text-xs font-semibold text-sky-200">
              Repo Inmediato con Colateral Oro
            </div>
            <div className="text-[10px] text-slate-400 mt-1">
              Prenda lingotes para ingresar liquidez inmediata en dólares (+USD 1.000M Netas de corto plazo).
            </div>
          </button>

          <button
            type="button"
            data-testid="btn-gold-repatriate"
            disabled={
              disabled ||
              !onExecuteGoldOperation ||
              (goldOps.goldAbroadUsdM <= 0 && goldOps.goldPledgedRepoUsdM <= 0)
            }
            onClick={() => onExecuteGoldOperation?.('repatriate-gold')}
            className="p-2.5 rounded-md border border-slate-700 bg-slate-900/70 hover:bg-slate-800 text-left disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <div className="text-xs font-semibold text-slate-200">
              Repatriar Lingotes a Bóveda BCRA
            </div>
            <div className="text-[10px] text-slate-400 mt-1">
              Retorna el oro a Reconquista 266, desactiva el riesgo político/mediático y cancela la renta externa.
            </div>
          </button>
        </div>
      </section>

      {/* Row 3: Revisión Técnica FMI (Metas Monetarias y de Reservas) */}
      <section
        data-testid="bcra-imf-technical-section"
        className="rounded-lg border border-slate-800 bg-[#0b101b] p-3.5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-sky-400" />
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-100">
              Revisión Técnica FMI · Metas Monetarias y de Reservas Netas
            </h3>
          </div>
          <span className="text-[11px] font-mono text-slate-400">
            Credibilidad BCRA: <strong className="text-sky-300">{Math.round(current.credibility)}%</strong>
          </span>
        </div>

        {isImfActive ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-sky-500/30 bg-sky-500/5 p-3">
            <div className="space-y-1 text-xs">
              <div className="font-semibold text-slate-100">{activeAgreement.name}</div>
              <div className="text-[11px] text-slate-300">
                Meta de Reservas Netas:{' '}
                <span className="font-mono text-sky-300">
                  {formatUsdM(activeAgreement.targetNetReservesUsdM ?? 0)}
                </span>{' '}
                · Emisión fiscal en el trimestre:{' '}
                <span
                  className={
                    activeAgreement.treasuryEmittedThisQuarter
                      ? 'text-rose-400 font-semibold'
                      : 'text-emerald-400 font-semibold'
                  }
                >
                  {activeAgreement.treasuryEmittedThisQuarter ? 'INCUMPLIDA' : 'EMISIÓN CERO'}
                </span>{' '}
                · Waivers usados: {activeAgreement.waiversUsed ?? 0}/2
              </div>
            </div>
            <button
              type="button"
              data-testid="btn-imf-proactive-advance"
              disabled={disabled || !imfCanAdvance}
              onClick={onRequestProactiveImfAdvance}
              className="px-3 py-1.5 rounded text-xs font-semibold bg-sky-500 hover:bg-sky-400 text-slate-950 disabled:bg-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              {imfCanAdvance
                ? 'Solicitar Adelanto de Desembolso FMI'
                : 'Adelanto no disponible este trimestre'}
            </button>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-slate-800 bg-slate-900/50 p-3">
            <div className="text-xs text-slate-300">
              No hay una facilidad activa con el FMI en curso. Podés abrir la mesa técnica de liquidez para negociar un acuerdo de metas monetarias y reservas.
            </div>
            {onOpenSwapModal && (
              <button
                type="button"
                disabled={disabled}
                onClick={onOpenSwapModal}
                className="px-3 py-1.5 rounded text-xs font-semibold bg-sky-500/20 hover:bg-sky-500/30 border border-sky-500/40 text-sky-200 cursor-pointer"
              >
                Abrir Mesa FMI / Liquidez
              </button>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
