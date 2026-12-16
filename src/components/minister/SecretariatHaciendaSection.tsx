import { Coins, ShieldCheck, Sparkles, TrendingDown, TrendingUp } from 'lucide-react';
import {
  computeWeightedRetentionsPct,
  normalizeDifferentiatedRetentions,
} from '../../engine/etapa10MinisterEngine';
import { evaluateTaxMatrixAndLaffer, normalizeTaxMatrix } from '../../engine/secretariatsEngine';
import type {
  DifferentiatedRetentions,
  DistortiveTaxCutLevel,
  EconomyMinisterPolicy,
  IvaBasicBasketRatePct,
  MacroSnapshot,
  MinisterAdvancedState,
  TaxMatrixConfig,
} from '../../simulation/types';
import { formatNumber } from '../../utils/formatters';

interface SecretariatHaciendaSectionProps {
  current: MacroSnapshot;
  projectedNext: MacroSnapshot;
  mPolicy: EconomyMinisterPolicy;
  adv: MinisterAdvancedState;
  isExecutive: boolean;
  disabled: boolean;
  onMinisterPolicyChange: (patch: Partial<EconomyMinisterPolicy>) => void;
  onLaunchTaxMoratoria?: () => void;
  onLaunchBlanqueo?: () => void;
}

export function SecretariatHaciendaSection({
  current,
  projectedNext,
  mPolicy,
  adv,
  isExecutive,
  disabled,
  onMinisterPolicyChange,
  onLaunchTaxMoratoria,
  onLaunchBlanqueo,
}: SecretariatHaciendaSectionProps) {
  const diffRet = normalizeDifferentiatedRetentions(mPolicy.differentiatedRetentions);
  const tm = normalizeTaxMatrix(mPolicy.taxMatrix);
  const lafferEval = evaluateTaxMatrixAndLaffer(
    mPolicy,
    current.activityIndex,
    adv.informalityPct ?? 36
  );

  const projectedFiscalTrn = projectedNext.treasuryDeficitTrn;
  const isProjectedSurplus = projectedFiscalTrn <= 0;
  const fiscalLabel = isProjectedSurplus
    ? `Superávit $${formatNumber(Math.abs(projectedFiscalTrn), 2)} B`
    : `Déficit -$${formatNumber(projectedFiscalTrn, 2)} B`;

  const paisCutLevel: DistortiveTaxCutLevel = mPolicy.paisTaxCutLevel ?? 0;
  const payrollCutLevel: DistortiveTaxCutLevel = mPolicy.payrollChequeCutLevel ?? 0;

  const updateTaxMatrix = (patch: Partial<TaxMatrixConfig>) => {
    onMinisterPolicyChange({
      taxMatrix: { ...tm, ...patch },
    });
  };

  const handleDiffRetentionChange = (key: keyof DifferentiatedRetentions, value: number) => {
    const nextRet: DifferentiatedRetentions = {
      ...diffRet,
      [key]: value,
    };
    onMinisterPolicyChange({
      differentiatedRetentions: nextRet,
      agroRetentionsPct: computeWeightedRetentionsPct(nextRet),
    });
  };

  return (
    <section data-testid="minister-fiscal-panel" className="space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <Coins className="w-3.5 h-3.5 text-emerald-400 shrink-0" aria-hidden="true" />
          <h3 className="text-xs font-semibold text-slate-100 truncate">
            Hacienda e Ingresos Públicos (ARCA)
          </h3>
        </div>
        <span
          className={`inline-flex items-center gap-1 font-mono tabular-nums text-[10.5px] font-semibold shrink-0 ${
            isProjectedSurplus ? 'text-emerald-400' : 'text-red-400'
          }`}
        >
          {isProjectedSurplus ? (
            <TrendingUp className="w-3 h-3" aria-hidden="true" />
          ) : (
            <TrendingDown className="w-3 h-3" aria-hidden="true" />
          )}
          <span>{fiscalLabel}</span>
        </span>
      </div>

      {/* Informality & Laffer Curve Monitor */}
      <div
        data-testid="laffer-informality-card"
        className={`p-2.5 rounded border space-y-1.5 ${
          lafferEval.lafferOverloadActive
            ? 'bg-red-950/30 border-red-500/45'
            : 'bg-[#0A0E16] border-[#1B2333]'
        }`}
      >
        <div className="flex items-center justify-between text-[10px] font-mono">
          <span className="uppercase tracking-wider text-slate-400">
            Economía Informal & Curva de Laffer
          </span>
          <span
            data-testid="val-informality-pct"
            className={`font-semibold ${
              lafferEval.lafferOverloadActive
                ? 'text-red-300'
                : lafferEval.informalityPct > 40
                  ? 'text-amber-300'
                  : 'text-emerald-300'
            }`}
          >
            {formatNumber(lafferEval.informalityPct, 1)}% Informal
          </span>
        </div>
        <div className="h-1.5 w-full rounded bg-[#182132] overflow-hidden">
          <div
            className={`h-full transition-all ${
              lafferEval.lafferOverloadActive
                ? 'bg-red-500'
                : lafferEval.informalityPct > 40
                  ? 'bg-amber-400'
                  : 'bg-emerald-400'
            }`}
            style={{ width: `${Math.min(100, (lafferEval.informalityPct / 62) * 100)}%` }}
          />
        </div>
        <div className="flex items-center justify-between text-[9.5px] font-mono text-slate-400">
          <span>Presión compuesta: {lafferEval.compositePressureIndex} pts</span>
          <span className={lafferEval.lafferOverloadActive ? 'text-red-300 font-semibold' : 'text-emerald-400'}>
            {lafferEval.lafferOverloadActive
              ? `Evasión Laffer -$${formatNumber(lafferEval.lafferRevenueLossTrn, 2)}B/m`
              : 'Zona recaudatoria eficiente'}
          </span>
        </div>
      </div>

      {/* 8-Tax Matrix: Essential in Executive Mode, Full 8 Taxes in Technical Full */}
      <div
        data-testid="arca-tax-matrix"
        className="space-y-2.5 p-2.5 rounded bg-[#0A0E16] border border-[#1B2333]"
      >
        <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider">
          <span className="text-slate-400">
            {isExecutive ? 'Impuestos Clave (ARCA)' : 'Matriz Tributaria Desagregada (8 Impuestos)'}
          </span>
          <span className="text-sky-300">{isExecutive ? 'Ejecutivo' : '8/8 Activos'}</span>
        </div>

        {/* 1) IVA General + Canasta Básica */}
        <div className="space-y-1.5 pb-2 border-b border-[#182030]">
          <label className="block space-y-0.5">
            <div className="flex justify-between text-[10.5px]">
              <span className="text-slate-200">1. IVA Alícuota General</span>
              <span data-testid="val-iva-general" className="font-mono font-semibold text-sky-300">
                {formatNumber(tm.ivaGeneralPct, 1)}%
              </span>
            </div>
            <input
              type="range"
              min={15}
              max={24}
              step={0.5}
              disabled={disabled}
              data-testid="slider-iva-general"
              value={tm.ivaGeneralPct}
              onChange={(e) => updateTaxMatrix({ ivaGeneralPct: Number(e.target.value) })}
              className="w-full accent-sky-500 h-1.5 bg-[#1B2435] rounded cursor-pointer"
            />
          </label>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] text-slate-400">IVA Canasta Básica</span>
            <div className="grid grid-cols-3 gap-1 w-40">
              {([0, 10.5, 21] as IvaBasicBasketRatePct[]).map((rate) => (
                <button
                  key={rate}
                  type="button"
                  disabled={disabled}
                  data-testid={`btn-iva-basket-${rate}`}
                  onClick={() => updateTaxMatrix({ ivaBasicBasketPct: rate })}
                  className={`py-0.5 rounded text-[9.5px] font-mono border cursor-pointer ${
                    tm.ivaBasicBasketPct === rate
                      ? 'bg-emerald-950/60 border-emerald-400 text-emerald-200 font-semibold'
                      : 'bg-[#121824] border-[#253045] text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {rate}%
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Technical Full Taxes 2..5 & 8 */}
        {!isExecutive && (
          <div className="space-y-2 pb-2 border-b border-[#182030]">
            {/* 2) Ganancias 4ta Cat (MNI) & Sociedades */}
            <div className="grid grid-cols-2 gap-2">
              <label className="block space-y-0.5">
                <div className="flex justify-between text-[10px]">
                  <span className="text-slate-300">2a. Ganancias MNI</span>
                  <span className="font-mono text-emerald-300">{tm.incomeTaxMniIndex}%</span>
                </div>
                <input
                  type="range"
                  min={70}
                  max={130}
                  step={5}
                  disabled={disabled}
                  data-testid="slider-ganancias-mni"
                  value={tm.incomeTaxMniIndex}
                  onChange={(e) => updateTaxMatrix({ incomeTaxMniIndex: Number(e.target.value) })}
                  className="w-full accent-emerald-500 h-1 bg-[#1B2435] rounded cursor-pointer"
                />
              </label>
              <label className="block space-y-0.5">
                <div className="flex justify-between text-[10px]">
                  <span className="text-slate-300">2b. Sociedades</span>
                  <span className="font-mono text-amber-300">{tm.corporateIncomeTaxPct}%</span>
                </div>
                <input
                  type="range"
                  min={20}
                  max={40}
                  step={1}
                  disabled={disabled}
                  data-testid="slider-ganancias-corp"
                  value={tm.corporateIncomeTaxPct}
                  onChange={(e) =>
                    updateTaxMatrix({ corporateIncomeTaxPct: Number(e.target.value) })
                  }
                  className="w-full accent-amber-500 h-1 bg-[#1B2435] rounded cursor-pointer"
                />
              </label>
            </div>

            {/* 3) Cheque & 4) Bienes Personales */}
            <div className="grid grid-cols-2 gap-2">
              <label className="block space-y-0.5">
                <div className="flex justify-between text-[10px]">
                  <span className="text-slate-300">3. Imp. al Cheque</span>
                  <span className="font-mono text-amber-300">{formatNumber(tm.chequeTaxPct, 2)}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1.5}
                  step={0.15}
                  disabled={disabled}
                  data-testid="slider-cheque-tax"
                  value={tm.chequeTaxPct}
                  onChange={(e) => updateTaxMatrix({ chequeTaxPct: Number(e.target.value) })}
                  className="w-full accent-amber-500 h-1 bg-[#1B2435] rounded cursor-pointer"
                />
              </label>
              <label className="block space-y-0.5">
                <div className="flex justify-between text-[10px]">
                  <span className="text-slate-300">4. Bienes Pers.</span>
                  <span className="font-mono text-sky-300">
                    {formatNumber(tm.personalAssetsTaxPct, 2)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={2.25}
                  step={0.25}
                  disabled={disabled}
                  data-testid="slider-bienes-personales"
                  value={tm.personalAssetsTaxPct}
                  onChange={(e) =>
                    updateTaxMatrix({ personalAssetsTaxPct: Number(e.target.value) })
                  }
                  className="w-full accent-sky-500 h-1 bg-[#1B2435] rounded cursor-pointer"
                />
              </label>
            </div>

            {/* 5) Combustibles ICL/IDC & 8) Cargas Patronales */}
            <div className="grid grid-cols-2 gap-2">
              <label className="block space-y-0.5">
                <div className="flex justify-between text-[10px]">
                  <span className="text-slate-300">5. Combust. ICL/IDC</span>
                  <span className="font-mono text-orange-300">{tm.fuelTaxIclIndex}%</span>
                </div>
                <input
                  type="range"
                  min={40}
                  max={150}
                  step={5}
                  disabled={disabled}
                  data-testid="slider-fuel-icl"
                  value={tm.fuelTaxIclIndex}
                  onChange={(e) => updateTaxMatrix({ fuelTaxIclIndex: Number(e.target.value) })}
                  className="w-full accent-orange-500 h-1 bg-[#1B2435] rounded cursor-pointer"
                />
              </label>
              <label className="block space-y-0.5">
                <div className="flex justify-between text-[10px]">
                  <span className="text-slate-300">8. Cargas Patron.</span>
                  <span className="font-mono text-emerald-300">{tm.employerPayrollTaxPct}%</span>
                </div>
                <input
                  type="range"
                  min={12}
                  max={28}
                  step={1}
                  disabled={disabled}
                  data-testid="slider-payroll-tax"
                  value={tm.employerPayrollTaxPct}
                  onChange={(e) =>
                    updateTaxMatrix({ employerPayrollTaxPct: Number(e.target.value) })
                  }
                  className="w-full accent-emerald-500 h-1 bg-[#1B2435] rounded cursor-pointer"
                />
              </label>
            </div>
          </div>
        )}

        {/* 6) Derechos de Exportación (Retenciones 5 complejos) */}
        <div className="space-y-1.5 pb-2 border-b border-[#182030]">
          <div className="flex items-center justify-between text-[10px]">
            <span className="text-slate-300 font-medium">6. Derechos de Exportación (Retenciones)</span>
            <span data-testid="val-agro-retentions" className="font-mono text-amber-300 font-semibold">
              Prom. {mPolicy.agroRetentionsPct}%
            </span>
          </div>
          {isExecutive ? (
            <input
              type="range"
              min={0}
              max={45}
              step={1}
              disabled={disabled}
              data-testid="slider-agro-retentions"
              value={mPolicy.agroRetentionsPct}
              onChange={(e) => onMinisterPolicyChange({ agroRetentionsPct: Number(e.target.value) })}
              className="w-full accent-amber-500 h-1.5 bg-[#1B2435] rounded cursor-pointer"
            />
          ) : (
            <div className="space-y-1.5" data-testid="differentiated-retentions-panel">
              <div className="grid grid-cols-2 gap-2">
                <label className="block space-y-0.5">
                  <div className="flex justify-between text-[9.5px]">
                    <span className="text-slate-400">Soja</span>
                    <span className="font-mono text-amber-300">{diffRet.soyPct}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={40}
                    step={1}
                    disabled={disabled}
                    data-testid="slider-ret-soy"
                    value={diffRet.soyPct}
                    onChange={(e) => handleDiffRetentionChange('soyPct', Number(e.target.value))}
                    className="w-full accent-amber-500 h-1 bg-[#1B2435] rounded cursor-pointer"
                  />
                </label>
                <label className="block space-y-0.5">
                  <div className="flex justify-between text-[9.5px]">
                    <span className="text-slate-400">Trigo / Maíz</span>
                    <span className="font-mono text-sky-300">{diffRet.cerealsPct}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={30}
                    step={1}
                    disabled={disabled}
                    data-testid="slider-ret-cereals"
                    value={diffRet.cerealsPct}
                    onChange={(e) => handleDiffRetentionChange('cerealsPct', Number(e.target.value))}
                    className="w-full accent-sky-500 h-1 bg-[#1B2435] rounded cursor-pointer"
                  />
                </label>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                <label className="block space-y-0.5">
                  <div className="flex justify-between text-[9.5px]">
                    <span className="text-slate-400">Carnes</span>
                    <span className="font-mono text-rose-300">{diffRet.meatDairyPct ?? 6}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={15}
                    step={1}
                    disabled={disabled}
                    data-testid="slider-ret-meat"
                    value={diffRet.meatDairyPct ?? 6}
                    onChange={(e) => handleDiffRetentionChange('meatDairyPct', Number(e.target.value))}
                    className="w-full accent-rose-500 h-1 bg-[#1B2435] rounded cursor-pointer"
                  />
                </label>
                <label className="block space-y-0.5">
                  <div className="flex justify-between text-[9.5px]">
                    <span className="text-slate-400">Reg.</span>
                    <span className="font-mono text-emerald-300">{diffRet.regionalEconomiesPct}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={20}
                    step={1}
                    disabled={disabled}
                    data-testid="slider-ret-regional"
                    value={diffRet.regionalEconomiesPct}
                    onChange={(e) =>
                      handleDiffRetentionChange('regionalEconomiesPct', Number(e.target.value))
                    }
                    className="w-full accent-emerald-500 h-1 bg-[#1B2435] rounded cursor-pointer"
                  />
                </label>
                <label className="block space-y-0.5">
                  <div className="flex justify-between text-[9.5px]">
                    <span className="text-slate-400">En/Min</span>
                    <span className="font-mono text-slate-200">{diffRet.energyMiningPct}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={15}
                    step={1}
                    disabled={disabled}
                    data-testid="slider-ret-energy"
                    value={diffRet.energyMiningPct}
                    onChange={(e) =>
                      handleDiffRetentionChange('energyMiningPct', Number(e.target.value))
                    }
                    className="w-full accent-slate-400 h-1 bg-[#1B2435] rounded cursor-pointer"
                  />
                </label>
              </div>
            </div>
          )}
        </div>

        {/* 7) Aranceles / Impuesto PAÍS / Tasa Estadística + Recortes Distorsivos */}
        <div className="space-y-1.5">
          <div className="flex justify-between text-[10px]">
            <span className="text-slate-300 font-medium">7. Impuesto PAÍS, Aranceles y Tasa Estad.</span>
            <span className="font-mono text-sky-300">
              {mPolicy.fxTaxAndTariffsPct}% · Est. {tm.statisticalFeePct}%
            </span>
          </div>
          <div className="grid grid-cols-3 gap-1">
            {([0, 1, 2] as DistortiveTaxCutLevel[]).map((lvl) => (
              <button
                key={lvl}
                type="button"
                disabled={disabled}
                data-testid={`btn-pais-cut-${lvl}`}
                onClick={() => onMinisterPolicyChange({ paisTaxCutLevel: lvl })}
                className={`py-1 rounded text-[9.5px] font-mono border cursor-pointer ${
                  paisCutLevel === lvl
                    ? 'bg-sky-950/60 border-sky-400 text-sky-200 font-semibold'
                    : 'bg-[#121824] border-[#253045] text-slate-400 hover:text-slate-100'
                }`}
              >
                {lvl === 0 ? 'PAÍS Pleno' : lvl === 1 ? 'PAÍS -50%' : 'Sin PAÍS'}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-3 gap-1">
            {([0, 1, 2] as DistortiveTaxCutLevel[]).map((lvl) => (
              <button
                key={lvl}
                type="button"
                disabled={disabled}
                data-testid={`btn-payroll-cut-${lvl}`}
                onClick={() => onMinisterPolicyChange({ payrollChequeCutLevel: lvl })}
                className={`py-1 rounded text-[9.5px] font-mono border cursor-pointer ${
                  payrollCutLevel === lvl
                    ? 'bg-emerald-950/60 border-emerald-400 text-emerald-200 font-semibold'
                    : 'bg-[#121824] border-[#253045] text-slate-400 hover:text-slate-100'
                }`}
              >
                {lvl === 0 ? 'Cheque Pleno' : lvl === 1 ? 'Alivio -35%' : 'Alivio -70%'}
              </button>
            ))}
          </div>

          {!isExecutive && (
            <div className="grid grid-cols-2 gap-2 pt-1">
              <label className="block space-y-0.5">
                <div className="flex justify-between text-[9.5px]">
                  <span className="text-slate-400">Tasa Estadística</span>
                  <span className="font-mono text-sky-300">{tm.statisticalFeePct}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={3}
                  step={0.5}
                  disabled={disabled}
                  data-testid="slider-statistical-fee"
                  value={tm.statisticalFeePct}
                  onChange={(e) => updateTaxMatrix({ statisticalFeePct: Number(e.target.value) })}
                  className="w-full accent-sky-500 h-1 bg-[#1B2435] rounded cursor-pointer"
                />
              </label>
              <label className="block space-y-0.5">
                <div className="flex justify-between text-[9.5px]">
                  <span className="text-slate-400">Presión Interna</span>
                  <span className="font-mono text-slate-200">{mPolicy.domesticTaxPressurePct}%</span>
                </div>
                <input
                  type="range"
                  min={70}
                  max={130}
                  step={2}
                  disabled={disabled}
                  data-testid="slider-domestic-tax"
                  value={mPolicy.domesticTaxPressurePct}
                  onChange={(e) =>
                    onMinisterPolicyChange({ domesticTaxPressurePct: Number(e.target.value) })
                  }
                  className="w-full accent-emerald-500 h-1 bg-[#1B2435] rounded cursor-pointer"
                />
              </label>
            </div>
          )}
        </div>
      </div>

      {/* Herramientas de Caja ARCA (Moratoria, Blanqueo, Reintegros IVA, Auditoría Aduanera) */}
      <div
        data-testid="arca-cash-tools"
        className="space-y-2 p-2.5 rounded bg-[#0A0E16] border border-[#1B2333]"
      >
        <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
          Herramientas de Caja ARCA y Fiscalización
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            disabled={disabled || !onLaunchTaxMoratoria || adv.moratoriaCooldownTurns > 0}
            data-testid="btn-launch-moratoria"
            onClick={onLaunchTaxMoratoria}
            className="px-2 py-1.5 rounded bg-[#121B2B] hover:bg-[#19263D] disabled:opacity-50 border border-amber-500/40 text-left cursor-pointer"
          >
            <div className="text-[10px] font-semibold text-amber-300">
              Moratoria {adv.moratoriaTotalCount > 0 ? `(#${adv.moratoriaTotalCount})` : 'ARCA'}
            </div>
            <div className="text-[9px] font-mono text-slate-400">
              {adv.moratoriaCooldownTurns > 0
                ? `Espera ${adv.moratoriaCooldownTurns}t`
                : 'Caja rápida + PyME'}
            </div>
          </button>

          <button
            type="button"
            disabled={disabled || !onLaunchBlanqueo || (adv.blanqueoCooldownTurns ?? 0) > 0}
            data-testid="btn-launch-blanqueo"
            onClick={onLaunchBlanqueo}
            className="px-2 py-1.5 rounded bg-[#121B2B] hover:bg-[#19263D] disabled:opacity-50 border border-emerald-500/40 text-left cursor-pointer"
          >
            <div className="text-[10px] font-semibold text-emerald-300 flex items-center gap-1">
              <Sparkles className="w-3 h-3 shrink-0" />
              <span>Blanqueo {(adv.blanqueoTotalCount ?? 0) > 0 ? `(#${adv.blanqueoTotalCount})` : ''}</span>
            </div>
            <div className="text-[9px] font-mono text-slate-400">
              {(adv.blanqueoCooldownTurns ?? 0) > 0
                ? `Espera ${adv.blanqueoCooldownTurns}t`
                : '+USD 1.1B · +Caja'}
            </div>
          </button>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            disabled={disabled}
            data-testid="btn-toggle-vat-refund"
            onClick={() => onMinisterPolicyChange({ vatRefundActive: !mPolicy.vatRefundActive })}
            className={`px-2 py-1.5 rounded border text-left transition-colors cursor-pointer ${
              mPolicy.vatRefundActive
                ? 'bg-sky-950/55 border-sky-400 text-sky-200'
                : 'bg-[#121824] border-[#253045] text-slate-400 hover:text-slate-200'
            }`}
          >
            <div className="text-[10px] font-semibold">Reintegros IVA</div>
            <div className="text-[9px] font-mono opacity-85">
              {mPolicy.vatRefundActive ? 'ACTIVO (-$0,24B)' : '+Sal. · -3% Confl.'}
            </div>
          </button>

          <button
            type="button"
            disabled={disabled}
            data-testid="btn-toggle-customs-audit"
            onClick={() =>
              onMinisterPolicyChange({ customsAuditActive: !mPolicy.customsAuditActive })
            }
            className={`px-2 py-1.5 rounded border text-left transition-colors cursor-pointer ${
              mPolicy.customsAuditActive
                ? 'bg-emerald-950/55 border-emerald-400 text-emerald-200'
                : 'bg-[#121824] border-[#253045] text-slate-400 hover:text-slate-200'
            }`}
          >
            <div className="text-[10px] font-semibold flex items-center gap-1">
              <ShieldCheck className="w-3 h-3 shrink-0" />
              <span>Aud. Aduanera</span>
            </div>
            <div className="text-[9px] font-mono opacity-85">
              {mPolicy.customsAuditActive ? 'ACTIVA (+USD 120M)' : '+$0,16B · +Divisas'}
            </div>
          </button>
        </div>
      </div>
    </section>
  );
}
