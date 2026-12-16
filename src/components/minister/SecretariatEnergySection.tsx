import { AlertTriangle, CheckCircle2, Clock, Flame, Hammer, Sparkles, Zap } from 'lucide-react';
import { RIGI_PROJECT_LIST } from '../../engine/etapa10MinisterEngine';
import { normalizeEnergyInfrastructureState } from '../../engine/jurisdictionEngine';
import {
  normalizeCammesaState,
  normalizeTariffSegments,
  TARIFF_MODE_SEGMENT_PRESETS,
} from '../../engine/secretariatsEngine';
import type {
  EconomyMinisterPolicy,
  MacroSnapshot,
  MinisterAdvancedState,
  RigiProjectId,
  TariffSegmentationMode,
  TariffSegmentSubsidies,
} from '../../simulation/types';
import { formatUsdM } from '../../utils/formatters';

interface SecretariatEnergySectionProps {
  current: MacroSnapshot;
  mPolicy: EconomyMinisterPolicy;
  adv: MinisterAdvancedState;
  isExecutive: boolean;
  disabled: boolean;
  onMinisterPolicyChange: (patch: Partial<EconomyMinisterPolicy>) => void;
  onSettleCammesaDebt?: () => void;
  onLaunchPlanGas?: () => void;
  onApproveRigiProject?: (projectId: RigiProjectId) => void;
}

const TARIFF_MODES: Array<{ id: TariffSegmentationMode; label: string; hint: string }> = [
  { id: 'tarifa-social-focalizada', label: 'Tarifa Social', hint: 'Protege N2' },
  { id: 'topes-consumo-subsidiado', label: 'Topes Consumo', hint: 'Ahorro gradual' },
  { id: 'actualizacion-automatica-ipc', label: 'Index. IPC', hint: 'Cero atraso' },
  { id: 'quita-generalizada-acelerada', label: 'Quita Rápida', hint: 'Máx. ahorro' },
];

export function SecretariatEnergySection({
  current,
  mPolicy,
  adv,
  isExecutive,
  disabled,
  onMinisterPolicyChange,
  onSettleCammesaDebt,
  onLaunchPlanGas,
  onApproveRigiProject,
}: SecretariatEnergySectionProps) {
  const seg = normalizeTariffSegments(mPolicy.tariffSegments);
  const mode = mPolicy.tariffSegmentationMode ?? 'tarifa-social-focalizada';
  const cammesa = normalizeCammesaState(adv.cammesa);
  const energy = normalizeEnergyInfrastructureState(adv.energyInfrastructure);
  const treasuryCash = current.treasuryAccountBalanceTrn ?? 0;

  const updateSegment = (patch: Partial<TariffSegmentSubsidies>) => {
    onMinisterPolicyChange({
      tariffSegments: { ...seg, ...patch },
    });
  };

  const handleSelectTariffMode = (nextMode: TariffSegmentationMode) => {
    onMinisterPolicyChange({
      tariffSegmentationMode: nextMode,
      tariffSegments: { ...TARIFF_MODE_SEGMENT_PRESETS[nextMode] },
    });
  };

  const activeRigiUsdM = adv.rigiProjects.reduce((acc, p) => {
    if (p.status !== 'active') return acc;
    const spec = RIGI_PROJECT_LIST.find((s) => s.id === p.id);
    return acc + (spec?.monthlyUsdInflowM ?? 0);
  }, 0);

  return (
    <section data-testid="minister-energy-panel" className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <Flame className="w-3.5 h-3.5 text-orange-400 shrink-0" aria-hidden="true" />
          <h3 className="text-xs font-semibold text-slate-100 truncate">
            Energía, Minería e Infraestructura
          </h3>
        </div>
        <span className="font-mono text-[10px] text-emerald-300 shrink-0">
          RIGI +{formatUsdM(activeRigiUsdM)}/m
        </span>
      </div>

      {/* 1. Matriz de Subsidios y Segmentación Tarifaria (N1, N2, N3, Industria) */}
      <div
        data-testid="tariff-segmentation-matrix"
        className="p-2.5 rounded bg-[#0A0E16] border border-[#1B2333] space-y-2"
      >
        <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
          Segmentación Tarifaria (N1 / N2 / N3 / Industria)
        </div>

        <div className="grid grid-cols-2 gap-1" data-testid="tariff-segmentation-toggle">
          {TARIFF_MODES.map((opt) => (
            <button
              key={opt.id}
              type="button"
              disabled={disabled}
              data-testid={`btn-tariff-mode-${opt.id}`}
              onClick={() => handleSelectTariffMode(opt.id)}
              className={`px-2 py-1.5 rounded border text-left transition-colors cursor-pointer ${
                mode === opt.id
                  ? 'bg-amber-950/55 border-amber-400 text-amber-200 font-semibold'
                  : 'bg-[#121824] border-[#253045] text-slate-400 hover:text-slate-200'
              }`}
            >
              <div className="text-[10px] leading-tight">{opt.label}</div>
              <div className="text-[9px] font-mono opacity-80">{opt.hint}</div>
            </button>
          ))}
        </div>

        {/* Budgeted Subsidy Funding Slider */}
        <label className="block space-y-0.5 pt-1">
          <div className="flex items-center justify-between text-[10.5px]">
            <span className="text-slate-300">Giros de Subsidios (Presupuesto)</span>
            <span
              data-testid="val-economic-subsidies"
              className="font-mono font-semibold text-amber-300"
            >
              {mPolicy.economicSubsidiesPct}%
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={150}
            step={5}
            disabled={disabled}
            data-testid="slider-economic-subsidies"
            value={mPolicy.economicSubsidiesPct}
            onChange={(e) =>
              onMinisterPolicyChange({ economicSubsidiesPct: Number(e.target.value) })
            }
            className="w-full accent-amber-500 h-1.5 bg-[#1B2435] rounded cursor-pointer"
          />
        </label>

        {/* Technical Full Segment Matrix (N1, N2, N3, Industria/Comercio) */}
        {!isExecutive && (
          <div className="grid grid-cols-2 gap-2 pt-1.5 border-t border-[#182030]">
            <label className="block space-y-0.5">
              <div className="flex justify-between text-[9.5px]">
                <span className="text-slate-400">N1 Altos Ing.</span>
                <span className="font-mono text-slate-200">{seg.n1HighIncomePct}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={60}
                step={5}
                disabled={disabled}
                data-testid="slider-tariff-n1"
                value={seg.n1HighIncomePct}
                onChange={(e) => updateSegment({ n1HighIncomePct: Number(e.target.value) })}
                className="w-full accent-slate-400 h-1 bg-[#1B2435] rounded cursor-pointer"
              />
            </label>
            <label className="block space-y-0.5">
              <div className="flex justify-between text-[9.5px]">
                <span className="text-slate-400">N2 Bajos Ing.</span>
                <span className="font-mono text-emerald-300">{seg.n2LowIncomePct}%</span>
              </div>
              <input
                type="range"
                min={20}
                max={95}
                step={5}
                disabled={disabled}
                data-testid="slider-tariff-n2"
                value={seg.n2LowIncomePct}
                onChange={(e) => updateSegment({ n2LowIncomePct: Number(e.target.value) })}
                className="w-full accent-emerald-500 h-1 bg-[#1B2435] rounded cursor-pointer"
              />
            </label>
            <label className="block space-y-0.5">
              <div className="flex justify-between text-[9.5px]">
                <span className="text-slate-400">N3 Medios</span>
                <span className="font-mono text-sky-300">{seg.n3MidIncomePct}%</span>
              </div>
              <input
                type="range"
                min={10}
                max={80}
                step={5}
                disabled={disabled}
                data-testid="slider-tariff-n3"
                value={seg.n3MidIncomePct}
                onChange={(e) => updateSegment({ n3MidIncomePct: Number(e.target.value) })}
                className="w-full accent-sky-500 h-1 bg-[#1B2435] rounded cursor-pointer"
              />
            </label>
            <label className="block space-y-0.5">
              <div className="flex justify-between text-[9.5px]">
                <span className="text-slate-400">Industria/Com.</span>
                <span className="font-mono text-amber-300">{seg.industryCommercePct}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={70}
                step={5}
                disabled={disabled}
                data-testid="slider-tariff-industry"
                value={seg.industryCommercePct}
                onChange={(e) => updateSegment({ industryCommercePct: Number(e.target.value) })}
                className="w-full accent-amber-500 h-1 bg-[#1B2435] rounded cursor-pointer"
              />
            </label>
          </div>
        )}
      </div>

      {/* 2. Cuenta Corriente con Generadoras (CAMMESA / Plan Gas) */}
      <div
        data-testid="cammesa-monitor-card"
        className={`p-2.5 rounded border space-y-2 ${
          cammesa.seasonalOutageRiskPct >= 50
            ? 'bg-orange-950/30 border-orange-500/45'
            : 'bg-[#0A0E16] border-[#1B2333]'
        }`}
      >
        <div className="flex items-center justify-between text-[10px] font-mono">
          <span className="uppercase tracking-wider text-slate-300 inline-flex items-center gap-1">
            <Zap className="w-3 h-3 text-orange-400" />
            <span>CAMMESA & Plan Gas</span>
          </span>
          <span
            data-testid="val-cammesa-debt"
            className={`font-semibold ${
              cammesa.floatingDebtUsdM >= 1800 ? 'text-red-300' : 'text-amber-300'
            }`}
          >
            Deuda {formatUsdM(cammesa.floatingDebtUsdM)}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-1.5 font-mono text-[9.5px]">
          <div className="px-2 py-1 rounded bg-[#101622] border border-[#1E2738]">
            <div className="text-slate-500">Riesgo Cortes</div>
            <div
              className={`font-semibold ${
                cammesa.seasonalOutageRiskPct >= 50
                  ? 'text-red-400'
                  : cammesa.seasonalOutageRiskPct >= 30
                    ? 'text-amber-300'
                    : 'text-emerald-400'
              }`}
            >
              {cammesa.seasonalOutageRiskPct}% estacional
            </div>
          </div>
          <div className="px-2 py-1 rounded bg-[#101622] border border-[#1E2738]">
            <div className="text-slate-500">Plan Gas</div>
            <div className="font-semibold text-orange-300">
              {energy.status === 'active'
                ? 'OPERATIVO'
                : energy.status === 'maturing'
                  ? `Obra (${energy.turnsRemaining}m)`
                  : 'Disponible'}
            </div>
          </div>
        </div>

        {cammesa.floatingDebtUsdM >= 1800 && (
          <div className="text-[9.5px] text-orange-200 flex items-center gap-1">
            <AlertTriangle className="w-3 h-3 text-orange-400 shrink-0" />
            <span>Mora elevada frena perforación en Vaca Muerta y resta divisas.</span>
          </div>
        )}

        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            disabled={
              disabled || !onSettleCammesaDebt || cammesa.floatingDebtUsdM <= 150 || treasuryCash < 0.45
            }
            data-testid="btn-settle-cammesa"
            onClick={onSettleCammesaDebt}
            className="px-2 py-1.5 rounded bg-[#121B2B] hover:bg-[#19263D] disabled:opacity-45 border border-orange-500/45 text-[10px] font-semibold text-orange-200 cursor-pointer"
          >
            Regularizar CAMMESA
          </button>
          <button
            type="button"
            disabled={disabled || !onLaunchPlanGas || energy.status !== 'inactive'}
            data-testid="btn-sidebar-plan-gas"
            onClick={onLaunchPlanGas}
            className="px-2 py-1.5 rounded bg-[#121B2B] hover:bg-[#19263D] disabled:opacity-45 border border-emerald-500/45 text-[10px] font-semibold text-emerald-200 cursor-pointer"
          >
            {energy.status === 'active'
              ? 'Plan Gas Activo'
              : energy.status === 'maturing'
                ? `Gasoducto (${energy.turnsRemaining}m)`
                : 'Lanzar Plan Gas'}
          </button>
        </div>
      </div>

      {/* 3. Obra Pública Tradicional vs Cartera Privada RIGI */}
      <div className="p-2.5 rounded bg-[#0A0E16] border border-[#1B2333] space-y-2">
        <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-slate-400">
          <span className="inline-flex items-center gap-1">
            <Hammer className="w-3 h-3 text-sky-400" />
            <span>Obra Pública vs. Inversión RIGI</span>
          </span>
        </div>

        <label className="block space-y-0.5 pb-2 border-b border-[#182030]">
          <div className="flex items-center justify-between text-[10.5px]">
            <span className="text-slate-200">Obra Pública Tradicional (Tesoro)</span>
            <span className="font-mono font-semibold text-sky-300">{mPolicy.publicWorksPct}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={150}
            step={5}
            disabled={disabled}
            data-testid="slider-public-works"
            value={mPolicy.publicWorksPct}
            onChange={(e) => onMinisterPolicyChange({ publicWorksPct: Number(e.target.value) })}
            className="w-full accent-sky-500 h-1.5 bg-[#1B2435] rounded cursor-pointer"
          />
          <div className="text-[9px] text-slate-500">
            Impacto inmediato en empleo y gobernadores; financiada con presupuesto.
          </div>
        </label>

        <div className="space-y-1.5" data-testid="sidebar-rigi-projects">
          <div className="flex items-center justify-between text-[9.5px] font-mono text-slate-400">
            <span className="inline-flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-emerald-400" />
              <span>Proyectos Privados RIGI (4–7 turnos)</span>
            </span>
            <span>{adv.rigiProjects.filter((p) => p.status === 'active').length}/4</span>
          </div>
          {RIGI_PROJECT_LIST.map((spec) => {
            const st = adv.rigiProjects.find((p) => p.id === spec.id);
            const status = st?.status ?? 'available';
            return (
              <button
                key={spec.id}
                type="button"
                disabled={disabled || !onApproveRigiProject || status !== 'available'}
                data-testid={`btn-sidebar-rigi-${spec.id}`}
                onClick={() => onApproveRigiProject?.(spec.id)}
                className={`w-full px-2 py-1.5 rounded border text-left transition-colors ${
                  status === 'active'
                    ? 'bg-emerald-950/35 border-emerald-500/45 text-emerald-200'
                    : status === 'maturing'
                      ? 'bg-sky-950/35 border-sky-500/45 text-sky-200'
                      : 'bg-[#111723] hover:bg-[#192338] border-[#243044] text-slate-200 cursor-pointer'
                }`}
              >
                <div className="flex items-center justify-between gap-1 text-[10px] font-semibold">
                  <span className="truncate">{spec.name}</span>
                  <span className="font-mono text-[9.5px] shrink-0 inline-flex items-center gap-0.5">
                    {status === 'active' ? (
                      <>
                        <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                        <span>+{formatUsdM(spec.monthlyUsdInflowM)}</span>
                      </>
                    ) : status === 'maturing' ? (
                      <>
                        <Clock className="w-3 h-3 text-sky-400" />
                        <span>{st?.turnsRemaining}m</span>
                      </>
                    ) : (
                      <span className="text-amber-300">Aprobar</span>
                    )}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
