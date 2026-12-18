import {
  AlertTriangle,
  ArrowRightLeft,
  Bot,
  Handshake,
  Landmark,
  ShieldCheck,
  TrendingDown,
} from 'lucide-react';
import { AI_BCRA_PROFILES, normalizeMinisterModeState } from '../engine/aiCounterpart';
import { normalizeMinisterAdvancedState } from '../engine/etapa10MinisterEngine';
import { normalizeStructuralWave2State } from '../engine/structuralWave2Engine';
import { normalizeStructuralWave3State } from '../engine/structuralWave3Engine';
import { normalizeStructuralWave4State } from '../engine/structuralWave4Engine';
import type {
  HaciendaBcraNegotiationAction,
  MacroSnapshot,
  TreasuryFxPurchaseSource,
} from '../simulation/types';
import { formatInteger, formatNumber, formatUsdM } from '../utils/formatters';

export interface MinisterBcraDeskTabProps {
  current: MacroSnapshot;
  disabled?: boolean;
  onNegotiateWithBcra?: (action: HaciendaBcraNegotiationAction) => void;
  onPurchaseTreasuryFx?: (source: TreasuryFxPurchaseSource) => void;
  onProposeJointBcraPact?: () => void;
}

export function MinisterBcraDeskTab({
  current,
  disabled = false,
  onNegotiateWithBcra,
  onPurchaseTreasuryFx,
  onProposeJointBcraPact,
}: MinisterBcraDeskTabProps) {
  const mState = normalizeMinisterModeState(current.ministerModeState);
  const adv = normalizeMinisterAdvancedState(mState.advanced);
  const spec = AI_BCRA_PROFILES[mState.aiBcraProfile];
  const jointPact = adv.jointBcraPact;

  return (
    <div data-testid="minister-bcra-desk-tab" className="space-y-4">
      {/* Header banner */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-md bg-sky-500/10 border border-sky-500/30 text-[11px] text-sky-200">
        <span className="font-medium">
          Mesa de Coordinación con el BCRA (IA): negociá tasas, compra de divisas, rescate de Letras Intransferibles y cobertura de vencimientos.
        </span>
        <span className="text-slate-400 font-mono">
          Confianza Hacienda–BCRA: <strong className="text-sky-300">{mState.bcraCoordinationTrustPct}%</strong>
        </span>
      </div>

      {mState.lastCoordinationNotice && (
        <div
          data-testid="minister-bcra-desk-notice"
          className="px-3 py-2 rounded-md bg-[#0E131D] border border-sky-500/40 text-xs text-slate-200"
        >
          {mState.lastCoordinationNotice}
        </div>
      )}

      {/* AI BCRA Counterpart Status & Delegated Actions Log */}
      <section className="rounded-lg border border-slate-800 bg-[#0b101b] p-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Bot className="w-4 h-4 text-sky-400" />
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-100">
              Conducción Monetaria del BCRA (IA) · {spec.name}
            </h3>
          </div>
          <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-sky-500/15 border border-sky-500/30 text-sky-200">
            {mState.aiBcraLastStanceLabel}
          </span>
        </div>

        <p className="text-xs text-slate-300 leading-relaxed">{spec.doctrineSummary}</p>

        {/* Live monetary metrics controlled by AI BCRA */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <div className="rounded border border-slate-800 bg-slate-900/60 p-2">
            <div className="text-[10px] text-slate-400 uppercase">Tasa Pases (IA)</div>
            <div className="text-sm font-mono font-bold text-sky-300">
              {current.policyRateTna}% TNA
            </div>
          </div>
          <div className="rounded border border-slate-800 bg-slate-900/60 p-2">
            <div className="text-[10px] text-slate-400 uppercase">Encajes (IA)</div>
            <div className="text-sm font-mono font-bold text-slate-100">
              {current.reserveRequirementPct}%
            </div>
          </div>
          <div className="rounded border border-slate-800 bg-slate-900/60 p-2">
            <div className="text-[10px] text-slate-400 uppercase">Letras Intransf.</div>
            <div className="text-sm font-mono font-bold text-amber-300">
              {formatUsdM(current.letrasIntransferiblesUsdM ?? 0)}
            </div>
          </div>
          <div className="rounded border border-slate-800 bg-slate-900/60 p-2">
            <div className="text-[10px] text-slate-400 uppercase">Com. &ldquo;A&rdquo; FCI (IA)</div>
            <div className="text-sm font-mono font-bold text-slate-100">
              {current.normativaComA?.walletEncajePct ?? 10}% · {current.normativaComA?.exporterSettlementDays ?? 30}d
            </div>
          </div>
        </div>

        {/* Read-only visibility: ROFEX, BOPREAL & Dólar Cripto USDT 24/7 del BCRA */}
        {(() => {
          const w2 = normalizeStructuralWave2State(current.structuralWave2, current);
          const w3 = normalizeStructuralWave3State(current.structuralWave3, current);
          const w4 = normalizeStructuralWave4State(current.structuralWave4, current);
          const nextMaturity = w3.boprealMaturitiesSchedule[0];
          const cnvLabel =
            w4.cnvCryptoTightening === 'restriccion-rampas'
              ? 'Rampas Restringidas'
              : w4.cnvCryptoTightening === 'parking-cnv'
                ? 'Parking CNV'
                : 'Libre';
          return (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
              <div
                data-testid="minister-rofex-visibility"
                className={`rounded-md border p-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono tabular-nums ${
                  w2.rofexAlert
                    ? 'border-amber-500/45 bg-amber-950/20'
                    : 'border-slate-800 bg-slate-900/50'
                }`}
              >
                <div className="space-y-0.5">
                  <div className="text-[10px] uppercase tracking-wider text-slate-400 font-sans font-semibold">
                    Futuros ROFEX / Matba (Solo lectura)
                  </div>
                  <div className="text-slate-200">
                    Vendido:{' '}
                    <strong className={w2.rofexSoldPositionUsdM >= 2000 ? 'text-amber-300' : 'text-sky-300'}>
                      USD {formatInteger(w2.rofexSoldPositionUsdM)}M
                    </strong>{' '}
                    · Strike ${formatNumber(w2.rofexAvgStrikeFx, 0)}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[10px] text-slate-400 font-sans">Riesgo emisión (+25% FX)</div>
                  <div className={w2.rofexMarkToMarketEmissionRiskTrn >= 1.5 ? 'text-red-400 font-semibold' : 'text-slate-200 font-semibold'}>
                    +${formatNumber(w2.rofexMarkToMarketEmissionRiskTrn, 2)} B
                    {w2.rofexLastSettlementEmissionTrn > 0 && (
                      <span className="text-red-300 ml-1">
                        (vto +${formatNumber(w2.rofexLastSettlementEmissionTrn, 2)} B)
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div
                data-testid="minister-bopreal-visibility"
                className={`rounded-md border p-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono tabular-nums ${
                  w3.commercialDebtAlert
                    ? 'border-amber-500/45 bg-amber-950/20'
                    : 'border-slate-800 bg-slate-900/50'
                }`}
              >
                <div className="space-y-0.5">
                  <div className="text-[10px] uppercase tracking-wider text-slate-400 font-sans font-semibold">
                    Deuda Comercial Imp. y BOPREAL (Solo lectura)
                  </div>
                  <div className="text-slate-200">
                    Stock:{' '}
                    <strong className={w3.deudaComercialImportadores >= 12 ? 'text-red-400' : w3.deudaComercialImportadores >= 7 ? 'text-amber-300' : 'text-emerald-300'}>
                      USD {formatNumber(w3.deudaComercialImportadores, 1)}B
                    </strong>{' '}
                    · Líneas {w3.tradeCreditLinesPct}%
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[10px] text-slate-400 font-sans">BOPREAL (24–36M)</div>
                  <div className="text-sky-300 font-semibold">
                    {formatUsdM(w3.boprealCommittedUsdM)}
                    {nextMaturity && (
                      <span className="text-slate-400 ml-1 font-normal">
                        (M{nextMaturity.maturityMonth})
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div
                data-testid="minister-crypto-visibility"
                className={`rounded-md border p-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono tabular-nums ${
                  w4.cryptoAlert
                    ? 'border-amber-500/45 bg-amber-950/20'
                    : 'border-slate-800 bg-slate-900/50'
                }`}
              >
                <div className="space-y-0.5">
                  <div className="text-[10px] uppercase tracking-wider text-slate-400 font-sans font-semibold">
                    Dólar Cripto USDT 24/7 (Solo lectura)
                  </div>
                  <div className="text-slate-200">
                    <strong className="text-cyan-300">
                      ${formatInteger(w4.dolarCriptoUsdtFx)}
                    </strong>{' '}
                    · +{formatNumber(w4.cryptoSpreadVsMepPct, 1)}% MEP
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[10px] text-slate-400 font-sans">CNV: {cnvLabel}</div>
                  <div className={w4.weekendNoiseDeltaPct >= 1.5 ? 'text-amber-300 font-semibold' : 'text-slate-200 font-semibold'}>
                    Finde {w4.weekendNoiseDeltaPct >= 0 ? '+' : ''}
                    {formatNumber(w4.weekendNoiseDeltaPct, 1)}%
                  </div>
                </div>
              </div>
            </div>
          );
        })()}

        {/* Actions log */}
        <div className="rounded-md border border-slate-800 bg-slate-950/60 p-2.5">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
            Decisiones Recientes del Directorio BCRA (incluye Com. &ldquo;A&rdquo; delegadas)
          </div>
          <ul className="space-y-1 text-[11px] text-slate-300">
            {mState.aiBcraActionsTaken.map((act, idx) => (
              <li key={idx} className="flex items-start gap-1.5">
                <span className="text-sky-400 font-mono">›</span>
                <span>{act}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Negotiation Actions Grid */}
      <section className="rounded-lg border border-slate-800 bg-[#0b101b] p-3.5 space-y-3">
        <div className="flex items-center gap-2">
          <Handshake className="w-4 h-4 text-emerald-400" />
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-100">
            Agenda de Negociación Hacienda – BCRA
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {/* 1. Acuerdo Trimestral Inflación-Superávit */}
          <div className="rounded-md border border-emerald-500/35 bg-emerald-500/5 p-3 flex flex-col justify-between gap-2">
            <div>
              <div className="flex items-center justify-between gap-1 mb-1">
                <span className="text-xs font-semibold text-emerald-200 flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Acuerdo Trimestral Inflación–Superávit
                </span>
                <span className="text-[10px] font-mono text-emerald-300">
                  {jointPact.active ? `${jointPact.turnsRemaining}m vigentes` : '-8 pp TNA / 3m'}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Compromiso formal de superávit primario por 3 meses a cambio de baja coordinada de tasas (-8 pp TNA). Si Hacienda incumple, el BCRA sube +10 pp TNA.
              </p>
            </div>
            <button
              type="button"
              data-testid="btn-bcra-desk-joint-pact"
              disabled={disabled || jointPact.active || !onProposeJointBcraPact}
              onClick={() => onProposeJointBcraPact?.()}
              className="w-full py-1.5 px-2.5 rounded text-[11px] font-semibold bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-200 disabled:opacity-45 cursor-pointer"
            >
              {jointPact.active
                ? `Acuerdo Activo (${jointPact.turnsRemaining} turnos)`
                : 'Proponer Acuerdo Trimestral'}
            </button>
          </div>

          {/* 2. Pedir Baja de Tasa de Pases */}
          <div className="rounded-md border border-slate-800 bg-slate-900/50 p-3 flex flex-col justify-between gap-2">
            <div>
              <div className="flex items-center justify-between gap-1 mb-1">
                <span className="text-xs font-semibold text-slate-100 flex items-center gap-1.5">
                  <TrendingDown className="w-3.5 h-3.5 text-sky-400" />
                  Solicitar Baja Coordinada de Tasas (-10 pp)
                </span>
                <span className="text-[10px] font-mono text-sky-300">
                  {mState.activeRateCutTurnsRemaining > 0
                    ? `Activa ${mState.activeRateCutTurnsRemaining}m`
                    : '2 turnos'}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Pide al BCRA relajar Pases para reactivar actividad y abaratar el rollover de LECAPs. Exige disciplina fiscal acorde al perfil del BCRA.
              </p>
            </div>
            <button
              type="button"
              data-testid="btn-bcra-desk-rate-cut"
              disabled={disabled || !onNegotiateWithBcra}
              onClick={() => onNegotiateWithBcra?.('rate-cut')}
              className="w-full py-1.5 px-2.5 rounded text-[11px] font-semibold bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/40 text-sky-200 disabled:opacity-45 cursor-pointer"
            >
              Pedir Baja de Tasa (-10 pp TNA)
            </button>
          </div>

          {/* 3. Compra de Divisas con Superávit (BCRA vs Mercado) */}
          <div className="rounded-md border border-slate-800 bg-slate-900/50 p-3 flex flex-col justify-between gap-2">
            <div>
              <div className="flex items-center justify-between gap-1 mb-1">
                <span className="text-xs font-semibold text-slate-100 flex items-center gap-1.5">
                  <ArrowRightLeft className="w-3.5 h-3.5 text-emerald-400" />
                  Compra de Divisas con Superávit Fiscal
                </span>
                <span className="text-[10px] font-mono text-slate-300">
                  Caja ARS: ${(current.treasuryAccountBalanceTrn ?? 0).toFixed(2)}B
                </span>
              </div>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Elegí comprar dólares directamente al BCRA (sin presión cambiaria, baja reservas netas BCRA) o en el Mercado Abierto (preserva reservas BCRA, leve presión en brecha).
              </p>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                data-testid="btn-bcra-desk-fx-bcra"
                disabled={disabled || !onPurchaseTreasuryFx}
                onClick={() => onPurchaseTreasuryFx?.('bcra')}
                className="py-1.5 px-2 rounded text-[11px] font-semibold bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/40 text-sky-200 disabled:opacity-45 cursor-pointer"
              >
                Comprar al BCRA
              </button>
              <button
                type="button"
                data-testid="btn-bcra-desk-fx-market"
                disabled={disabled || !onPurchaseTreasuryFx}
                onClick={() => onPurchaseTreasuryFx?.('mercado')}
                className="py-1.5 px-2 rounded text-[11px] font-semibold bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-200 disabled:opacity-45 cursor-pointer"
              >
                Comprar en Mercado
              </button>
            </div>
          </div>

          {/* 4. Rescatar Letras Intransferibles & Adelanto Transitorio */}
          <div className="rounded-md border border-slate-800 bg-slate-900/50 p-3 flex flex-col justify-between gap-2">
            <div>
              <div className="flex items-center justify-between gap-1 mb-1">
                <span className="text-xs font-semibold text-slate-100 flex items-center gap-1.5">
                  <Landmark className="w-3.5 h-3.5 text-amber-400" />
                  Saneamiento de Balance y Cobertura de Emergencia
                </span>
              </div>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Rescatá Letras Intransferibles con superávit para sanear el BCRA (+5 Cred., -70 pb RP) o solicitá Adelanto Transitorio si peligrás en vencimientos.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                data-testid="btn-bcra-desk-buyback-letras"
                disabled={disabled || !onNegotiateWithBcra}
                onClick={() => onNegotiateWithBcra?.('buyback-letras-intransferibles')}
                className="py-1.5 px-2 rounded text-[11px] font-semibold bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-200 disabled:opacity-45 cursor-pointer"
              >
                Rescatar Letras
              </button>
              <button
                type="button"
                data-testid="btn-bcra-desk-emergency-advance"
                disabled={disabled || !onNegotiateWithBcra}
                onClick={() => onNegotiateWithBcra?.('emergency-advance')}
                className="py-1.5 px-2 rounded text-[11px] font-semibold bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-rose-200 disabled:opacity-45 inline-flex items-center justify-center gap-1 cursor-pointer"
              >
                <AlertTriangle className="w-3 h-3" />
                Adelanto Emergencia
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
