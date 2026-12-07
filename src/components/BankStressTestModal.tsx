import { useMemo, useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  FlaskConical,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import { runBankStressTest } from '../engine/macroEngine';
import type { MacroSnapshot, StressTestParams } from '../simulation/types';
import { formatFx, formatNumber, formatUsdM } from '../utils/formatters';
import { MacroTooltip } from './MacroTooltip';

interface BankStressTestModalProps {
  current: MacroSnapshot;
  onClose: () => void;
}

const DEFAULT_PARAMS: StressTestParams = {
  fxJumpPct: 20,
  pesoDepositRunPct: 15,
  usdDepositRunPct: 15,
};

const STRESS_PRESETS: Array<{
  id: string;
  label: string;
  subtitle: string;
  params: StressTestParams;
}> = [
  {
    id: 'mild',
    label: 'Tensión Leve',
    subtitle: 'FX +15% · Pesos -10% · USD -10%',
    params: { fxJumpPct: 15, pesoDepositRunPct: 10, usdDepositRunPct: 10 },
  },
  {
    id: 'severe',
    label: 'Estrés Severo',
    subtitle: 'FX +40% · Pesos -25% · USD -30%',
    params: { fxJumpPct: 40, pesoDepositRunPct: 25, usdDepositRunPct: 30 },
  },
  {
    id: 'extreme',
    label: 'Corrida Extrema',
    subtitle: 'FX +70% · Pesos -45% · USD -50%',
    params: { fxJumpPct: 70, pesoDepositRunPct: 45, usdDepositRunPct: 50 },
  },
];

export function BankStressTestModal({ current, onClose }: BankStressTestModalProps) {
  const [params, setParams] = useState<StressTestParams>(DEFAULT_PARAMS);

  const result = useMemo(() => runBankStressTest(current, params), [current, params]);

  const lcrColor =
    result.status === 'healthy'
      ? 'text-emerald-400'
      : result.status === 'warning'
        ? 'text-amber-400'
        : 'text-red-400';

  const lcrBorder =
    result.status === 'healthy'
      ? 'border-emerald-500/45 bg-emerald-950/20'
      : result.status === 'warning'
        ? 'border-amber-500/45 bg-amber-950/20'
        : 'border-red-500/60 bg-red-950/35';

  const lcrBarFill =
    result.status === 'healthy'
      ? 'bg-emerald-500'
      : result.status === 'warning'
        ? 'bg-amber-400'
        : 'bg-red-500';

  // Visual bar scale 0% .. 160% with markers at 85% and 110%
  const lcrGaugeWidth = Math.max(4, Math.min(100, (result.lcrPct / 160) * 100));

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="stress-test-modal-title"
      data-testid="bank-stress-test-modal"
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4 no-print"
    >
      <div className="bg-[#0E131D] border border-[#2A354A] rounded-lg max-w-4xl w-full p-5 sm:p-6 shadow-2xl max-h-[92vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#1E2636]">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs font-mono text-sky-400 mb-1">
              <FlaskConical className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>DIAGNÓSTICO DE LIQUIDEZ · SIN CONSUMO DE TURNOS</span>
              <span className="text-slate-600" aria-hidden="true">·</span>
              <span className="text-slate-400">
                Mes {current.month} ({current.dateLabel})
              </span>
            </div>
            <div className="flex items-center gap-2">
              <h2
                id="stress-test-modal-title"
                className="font-display text-xl font-semibold text-slate-50 tracking-tight"
              >
                Simulador de Estrés Bancario (Stress Test)
              </h2>
              <MacroTooltip tooltipKey="bankStressTest" preferredPlacement="bottom" showIcon>
                <span className="sr-only">Información sobre el Test de Estrés Bancario (LCR)</span>
              </MacroTooltip>
            </div>
            <p className="mt-1 text-xs text-slate-300 leading-relaxed">
              Simulá shocks cambiarios y retiros simultáneos de depósitos en pesos y dólares sobre tu balance actual para medir la resistencia del sistema financiero y el riesgo de corralito.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar simulador de estrés bancario"
            data-testid="close-stress-test-btn"
            className="p-1.5 rounded text-slate-400 hover:text-slate-100 hover:bg-[#1B2435] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Presets & Reset */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400 mr-1">
              Escenarios rápidos:
            </span>
            {STRESS_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                data-testid={`stress-preset-${preset.id}`}
                onClick={() => setParams(preset.params)}
                className="px-2.5 py-1 rounded bg-[#141B29] hover:bg-[#1C2638] border border-[#263247] text-[11px] text-slate-200 transition-colors cursor-pointer"
                title={preset.subtitle}
              >
                {preset.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setParams({ fxJumpPct: 0, pesoDepositRunPct: 0, usdDepositRunPct: 0 })}
            data-testid="stress-reset-btn"
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#141B29] hover:bg-[#1C2638] border border-[#263247] text-[11px] text-slate-300 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" aria-hidden="true" />
            <span>Escenario Base (0%)</span>
          </button>
        </div>

        {/* Main 2-column layout: Sliders left, Live Diagnostic right */}
        <div className="mt-4 grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left: 3 Hypothetical Shock Sliders */}
          <div className="lg:col-span-5 bg-[#111621] border border-[#222B3B] rounded-md p-4 space-y-5">
            <div className="text-xs font-mono uppercase tracking-wider text-amber-400 border-b border-[#1E2636] pb-2">
              Variables de Shock Hipotético
            </div>

            {/* 1. Salto Cambiario Simulado (0% a +80%) */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <label htmlFor="stress-fx-slider" className="text-slate-200 font-medium">
                  Salto Cambiario Simulado
                </label>
                <span className="font-mono tabular-nums font-semibold text-amber-300">
                  +{params.fxJumpPct}%
                </span>
              </div>
              <input
                id="stress-fx-slider"
                data-testid="stress-fx-slider"
                type="range"
                min={0}
                max={80}
                step={5}
                value={params.fxJumpPct}
                onChange={(e) =>
                  setParams((prev) => ({ ...prev, fxJumpPct: Number(e.target.value) }))
                }
                className="terminal-slider"
              />
              <div className="flex items-center justify-between text-[10px] font-mono tabular-nums text-slate-400">
                <span>0% (Estable)</span>
                <span>
                  Oficial est.: <strong className="text-slate-200">${formatFx(result.postShockOfficialFx)}</strong>
                </span>
                <span>+80%</span>
              </div>
            </div>

            {/* 2. Retiro de Depósitos en Pesos (0% a 50%) */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <label htmlFor="stress-peso-slider" className="text-slate-200 font-medium">
                  Retiro de Depósitos en Pesos (Plazos Fijos)
                </label>
                <span className="font-mono tabular-nums font-semibold text-amber-300">
                  -{params.pesoDepositRunPct}%
                </span>
              </div>
              <input
                id="stress-peso-slider"
                data-testid="stress-peso-slider"
                type="range"
                min={0}
                max={50}
                step={5}
                value={params.pesoDepositRunPct}
                onChange={(e) =>
                  setParams((prev) => ({ ...prev, pesoDepositRunPct: Number(e.target.value) }))
                }
                className="terminal-slider"
              />
              <div className="flex items-center justify-between text-[10px] font-mono tabular-nums text-slate-400">
                <span>0%</span>
                <span>
                  Salida est.: <strong className="text-slate-200">${formatNumber(result.pesoOutflowTrn, 2)} B</strong>
                </span>
                <span>50%</span>
              </div>
            </div>

            {/* 3. Retiro de Depósitos en Dólares (0% a 60%) */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <label htmlFor="stress-usd-slider" className="text-slate-200 font-medium">
                  Retiro de Depósitos en Dólares
                </label>
                <span className="font-mono tabular-nums font-semibold text-amber-300">
                  -{params.usdDepositRunPct}%
                </span>
              </div>
              <input
                id="stress-usd-slider"
                data-testid="stress-usd-slider"
                type="range"
                min={0}
                max={60}
                step={5}
                value={params.usdDepositRunPct}
                onChange={(e) =>
                  setParams((prev) => ({ ...prev, usdDepositRunPct: Number(e.target.value) }))
                }
                className="terminal-slider"
              />
              <div className="flex items-center justify-between text-[10px] font-mono tabular-nums text-slate-400">
                <span>0%</span>
                <span>
                  Retiros USD: <strong className="text-slate-200">{formatUsdM(result.usdOutflowUsdM)}</strong>
                </span>
                <span>60%</span>
              </div>
            </div>

            {/* Baseline Context Reference */}
            <div className="pt-3 border-t border-[#1E2636] text-[11px] font-mono tabular-nums space-y-1 text-slate-400">
              <div className="flex justify-between">
                <span>Reservas Netas actuales:</span>
                <span className={current.netReservesUsdM < 0 ? 'text-red-400' : 'text-emerald-400'}>
                  {formatUsdM(current.netReservesUsdM)}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Encajes bancarios (ARS):</span>
                <span className="text-slate-200">{current.reserveRequirementPct}%</span>
              </div>
              <div className="flex justify-between">
                <span>Relación con Bancos:</span>
                <span className="text-slate-200">{current.sectors.banks}%</span>
              </div>
            </div>
          </div>

          {/* Right: Live Calculated Stress Test Results */}
          <div className="lg:col-span-7 flex flex-col gap-4">
            {/* Primary LCR Card */}
            <div className={`p-4 rounded-md border ${lcrBorder}`}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-[11px] font-mono uppercase tracking-wider text-slate-300">
                    Ratio de Cobertura de Liquidez (LCR)
                  </div>
                  <div
                    data-testid="stress-lcr-status"
                    className={`mt-1 inline-flex items-center gap-1.5 text-sm font-semibold ${lcrColor}`}
                  >
                    {result.status === 'healthy' ? (
                      <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                    ) : result.status === 'warning' ? (
                      <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                    ) : (
                      <AlertOctagon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    )}
                    <span>{result.statusLabel}</span>
                  </div>
                </div>
                <div className="text-right">
                  <div
                    data-testid="stress-lcr-value"
                    className={`font-mono tabular-nums text-3xl font-bold leading-none ${lcrColor}`}
                  >
                    {formatNumber(result.lcrPct, 1)}%
                  </div>
                  <div className="mt-1 text-[10px] font-mono text-slate-400">
                    Mínimo prudencial: 110%
                  </div>
                </div>
              </div>

              {/* Gauge Bar with 85% and 110% thresholds */}
              <div className="mt-3">
                <div className="relative h-2.5 w-full bg-[#0B0E14] rounded-xs overflow-hidden border border-[#243045]">
                  <div
                    className={`h-full transition-all duration-200 ${lcrBarFill}`}
                    style={{ width: `${lcrGaugeWidth}%` }}
                  />
                  {/* 85% threshold marker */}
                  <div
                    className="absolute top-0 bottom-0 w-px bg-red-400/80"
                    style={{ left: `${(85 / 160) * 100}%` }}
                    title="Umbral crítico 85% (Riesgo de Corralito)"
                  />
                  {/* 110% threshold marker */}
                  <div
                    className="absolute top-0 bottom-0 w-px bg-emerald-400/80"
                    style={{ left: `${(110 / 160) * 100}%` }}
                    title="Umbral saludable 110%"
                  />
                </div>
                <div className="mt-1 flex items-center justify-between text-[10px] font-mono text-slate-400">
                  <span className="text-red-400">&lt;85% Corralito</span>
                  <span className="text-amber-300">85%–110% Alerta</span>
                  <span className="text-emerald-400">&gt;110% Resistente</span>
                </div>
              </div>
            </div>

            {/* Secondary KPI Pair: Post-Shock Reserves & Emergency Rediscount Emission */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 font-mono tabular-nums">
              <div className="p-3.5 rounded-md bg-[#111621] border border-[#222B3B]">
                <div className="text-[11px] font-sans text-slate-400">
                  Reservas Netas Post-Shock
                </div>
                <div
                  data-testid="stress-post-reserves"
                  className={`mt-1 text-xl font-semibold ${
                    result.postShockNetReservesUsdM < -2000
                      ? 'text-red-400'
                      : result.postShockNetReservesUsdM < 0
                        ? 'text-amber-400'
                        : 'text-emerald-400'
                  }`}
                >
                  {formatUsdM(result.postShockNetReservesUsdM)}
                </div>
                <div className="mt-1 text-[10px] text-slate-400">
                  Brutas post-shock:{' '}
                  <span className="text-slate-200">{formatUsdM(result.postShockGrossReservesUsdM)}</span>
                </div>
              </div>

              <div className="p-3.5 rounded-md bg-[#111621] border border-[#222B3B]">
                <div className="text-[11px] font-sans text-slate-400">
                  Emisión de Emergencia Requerida
                </div>
                <div
                  data-testid="stress-rediscount-emission"
                  className={`mt-1 text-xl font-semibold ${
                    result.emergencyRediscountTrn >= 2.0
                      ? 'text-red-400'
                      : result.emergencyRediscountTrn > 0
                        ? 'text-amber-400'
                        : 'text-emerald-400'
                  }`}
                >
                  ${formatNumber(result.emergencyRediscountTrn, 2)} B
                </div>
                <div className="mt-1 text-[10px] text-slate-400">
                  Ventanilla de redescuentos BCRA
                </div>
              </div>
            </div>

            {/* Vulnerabilities */}
            {result.vulnerabilities.length > 0 && (
              <div className="p-3.5 rounded-md bg-[#111621] border border-red-500/35 space-y-1.5">
                <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-red-300">
                  <ShieldAlert className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Vulnerabilidades Detectadas</span>
                </div>
                <ul className="space-y-1 text-xs text-slate-200 list-disc list-inside">
                  {result.vulnerabilities.map((v, idx) => (
                    <li key={idx} className="leading-snug">
                      {v}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Automated Preventive Recommendation */}
            <div
              data-testid="stress-recommendation"
              className="p-3.5 rounded-md bg-[#111621] border border-[#253147] flex items-start gap-2.5"
            >
              {result.status === 'healthy' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
              )}
              <div>
                <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
                  Recomendación Preventiva del Área de Estabilidad Financiera
                </div>
                <p className="mt-1 text-xs text-slate-200 leading-relaxed">
                  {result.preventiveRecommendation}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-5 pt-3 border-t border-[#1E2636] flex items-center justify-between gap-3">
          <span className="text-[11px] text-slate-400">
            Esta herramienta es solo de diagnóstico: ningún cambio aquí modifica el turno en curso.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs transition-colors cursor-pointer"
          >
            Volver al Balance
          </button>
        </div>
      </div>
    </div>
  );
}
