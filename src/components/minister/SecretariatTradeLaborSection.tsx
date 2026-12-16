import { Factory, Scale, ShieldCheck, Users, Wrench, Zap } from 'lucide-react';
import { DEREGULATION_LIST } from '../../engine/etapa10MinisterEngine';
import { normalizeTradePolicyState, normalizeWageBargainingMode } from '../../engine/jurisdictionEngine';
import { normalizePensionMobilityFormula } from '../../engine/secretariatsEngine';
import type {
  DeregulationPackageId,
  EconomyMinisterPolicy,
  LegislativeTrackMode,
  MacroSnapshot,
  MinisterAdvancedState,
  MinisterCrossImpactPreview,
  PensionMobilityFormula,
  WageBargainingHomologationMode,
} from '../../simulation/types';

interface SecretariatTradeSectionProps {
  mPolicy: EconomyMinisterPolicy;
  adv: MinisterAdvancedState;
  crossPreview: MinisterCrossImpactPreview;
  isExecutive: boolean;
  disabled: boolean;
  onMinisterPolicyChange: (patch: Partial<EconomyMinisterPolicy>) => void;
  onLaunchExportWindow?: () => void;
  onToggleAntidumping?: () => void;
  onToggleImportQuotas?: () => void;
  onEnactDeregulation?: (packageId: DeregulationPackageId, track: LegislativeTrackMode) => void;
}

export function SecretariatTradeSection({
  mPolicy,
  adv,
  crossPreview,
  isExecutive,
  disabled,
  onMinisterPolicyChange,
  onLaunchExportWindow,
  onToggleAntidumping,
  onToggleImportQuotas,
  onEnactDeregulation,
}: SecretariatTradeSectionProps) {
  const trade = normalizeTradePolicyState(adv.tradePolicy);
  const legTrack: LegislativeTrackMode = mPolicy.legislativeTrack ?? 'ley';

  return (
    <section data-testid="minister-trade-panel" className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <Factory className="w-3.5 h-3.5 text-sky-400 shrink-0" aria-hidden="true" />
          <h3 className="text-xs font-semibold text-slate-100 truncate">
            Comercio, Industria y Agro
          </h3>
        </div>
        <span className="font-mono text-[10px] text-slate-400 shrink-0">UIA & Mesa de Enlace</span>
      </div>

      {/* UIA & Mesa de Enlace Live Pulse */}
      <div className="grid grid-cols-2 gap-1.5 font-mono text-[10px]">
        <div className="p-2 rounded bg-[#0A0E16] border border-[#1B2333]">
          <div className="flex justify-between">
            <span className="text-slate-400">UIA (Industria)</span>
            <span className={crossPreview.uiaRelationPct < 35 ? 'text-red-400' : 'text-sky-300'}>
              {crossPreview.uiaRelationPct}%
            </span>
          </div>
          <div className="h-1 mt-1 rounded bg-[#182132] overflow-hidden">
            <div
              className="h-full bg-sky-400"
              style={{ width: `${crossPreview.uiaRelationPct}%` }}
            />
          </div>
        </div>
        <div className="p-2 rounded bg-[#0A0E16] border border-[#1B2333]">
          <div className="flex justify-between">
            <span className="text-slate-400">Mesa de Enlace</span>
            <span
              className={
                crossPreview.mesaEnlaceRelationPct < 35 ? 'text-red-400' : 'text-emerald-300'
              }
            >
              {crossPreview.mesaEnlaceRelationPct}%
            </span>
          </div>
          <div className="h-1 mt-1 rounded bg-[#182132] overflow-hidden">
            <div
              className="h-full bg-emerald-400"
              style={{ width: `${crossPreview.mesaEnlaceRelationPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Apertura Comercial vs Protección Industrial */}
      <div className="p-2.5 rounded bg-[#0A0E16] border border-[#1B2333] space-y-2">
        <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
          Apertura Comercial y Protección Productiva
        </div>

        <label className="block space-y-0.5">
          <div className="flex justify-between text-[10.5px]">
            <span className="text-slate-300">Aranceles de Importación</span>
            <span className="font-mono text-sky-300 font-semibold">
              {mPolicy.fxTaxAndTariffsPct}%
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={35}
            step={1}
            disabled={disabled}
            data-testid="slider-trade-tariffs"
            value={mPolicy.fxTaxAndTariffsPct}
            onChange={(e) => onMinisterPolicyChange({ fxTaxAndTariffsPct: Number(e.target.value) })}
            className="w-full accent-sky-500 h-1.5 bg-[#1B2435] rounded cursor-pointer"
          />
          <div className="flex justify-between text-[9px] text-slate-500">
            <span>0% (Disciplina IPC)</span>
            <span>35% (Protege UIA)</span>
          </div>
        </label>

        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            disabled={disabled || !onToggleAntidumping}
            data-testid="btn-sidebar-antidumping"
            onClick={onToggleAntidumping}
            className={`px-2 py-1.5 rounded border text-left transition-colors cursor-pointer ${
              trade.antidumpingActive
                ? 'bg-amber-950/55 border-amber-400 text-amber-200'
                : 'bg-[#121824] border-[#253045] text-slate-400 hover:text-slate-200'
            }`}
          >
            <div className="text-[10px] font-semibold">Antidumping</div>
            <div className="text-[9px] font-mono opacity-85">
              {trade.antidumpingActive ? 'ACTIVO (+UIA)' : '+0,45 Act · +0,25 IPC'}
            </div>
          </button>

          <button
            type="button"
            disabled={disabled || !onToggleImportQuotas}
            data-testid="btn-sidebar-quotas"
            onClick={onToggleImportQuotas}
            className={`px-2 py-1.5 rounded border text-left transition-colors cursor-pointer ${
              trade.sectoralImportQuotas
                ? 'bg-amber-950/55 border-amber-400 text-amber-200'
                : 'bg-[#121824] border-[#253045] text-slate-400 hover:text-slate-200'
            }`}
          >
            <div className="text-[10px] font-semibold">Cupos Sectoriales</div>
            <div className="text-[9px] font-mono opacity-85">
              {trade.sectoralImportQuotas ? 'ACTIVOS (+USD)' : '+140M · +0,35 IPC'}
            </div>
          </button>
        </div>
      </div>

      {/* Agro, Crédito Productivo y Competencia */}
      <div className="p-2.5 rounded bg-[#0A0E16] border border-[#1B2333] space-y-2">
        <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
          Agroexportación, Crédito PyME y Competencia
        </div>

        <button
          type="button"
          disabled={
            disabled ||
            !onLaunchExportWindow ||
            adv.exportWindowActiveTurns > 0 ||
            adv.exportWindowPaybackTurns > 0 ||
            adv.exportWindowCooldownTurns > 0
          }
          data-testid="btn-launch-export-window"
          onClick={onLaunchExportWindow}
          className="w-full px-2.5 py-1.5 rounded bg-[#121B2B] hover:bg-[#19263D] disabled:opacity-50 border border-emerald-500/45 text-left cursor-pointer"
        >
          <div className="flex items-center justify-between text-[10.5px] font-semibold text-emerald-300">
            <span className="inline-flex items-center gap-1">
              <Zap className="w-3 h-3 shrink-0" />
              <span>Ventana Incentivo Exportador (45–60d)</span>
            </span>
            <span className="font-mono text-[9.5px]">
              {adv.exportWindowActiveTurns > 0
                ? `ACTIVA (${adv.exportWindowActiveTurns}t)`
                : adv.exportWindowPaybackTurns > 0
                  ? `Resaca (${adv.exportWindowPaybackTurns}t)`
                  : adv.exportWindowCooldownTurns > 0
                    ? `Espera ${adv.exportWindowCooldownTurns}t`
                    : '+USD 850M/t'}
            </span>
          </div>
          <div className="text-[9px] text-slate-400 mt-0.5">
            Adelanta liquidación de divisas del agro 2 turnos (menor oferta posterior).
          </div>
        </button>

        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            disabled={disabled}
            data-testid="btn-toggle-productive-credit"
            onClick={() =>
              onMinisterPolicyChange({
                productiveCreditLineActive: !mPolicy.productiveCreditLineActive,
              })
            }
            className={`px-2 py-1.5 rounded border text-left transition-colors cursor-pointer ${
              mPolicy.productiveCreditLineActive
                ? 'bg-sky-950/55 border-sky-400 text-sky-200'
                : 'bg-[#121824] border-[#253045] text-slate-400 hover:text-slate-200'
            }`}
          >
            <div className="text-[10px] font-semibold">Crédito Productivo</div>
            <div className="text-[9px] font-mono opacity-85">
              {mPolicy.productiveCreditLineActive ? 'ACTIVO (+0,65 Act.)' : '+UIA · -$0,20B/m'}
            </div>
          </button>

          <button
            type="button"
            disabled={disabled}
            data-testid="btn-toggle-competition-agreements"
            onClick={() =>
              onMinisterPolicyChange({
                competitionAgreementsActive: !mPolicy.competitionAgreementsActive,
              })
            }
            className={`px-2 py-1.5 rounded border text-left transition-colors cursor-pointer ${
              mPolicy.competitionAgreementsActive
                ? 'bg-emerald-950/55 border-emerald-400 text-emerald-200'
                : 'bg-[#121824] border-[#253045] text-slate-400 hover:text-slate-200'
            }`}
          >
            <div className="text-[10px] font-semibold flex items-center gap-1">
              <ShieldCheck className="w-3 h-3 shrink-0" />
              <span>Acuerdos Comp.</span>
            </div>
            <div className="text-[9px] font-mono opacity-85">
              {mPolicy.competitionAgreementsActive ? 'ACTIVOS (-0,22 IPC)' : 'Transp. Precios'}
            </div>
          </button>
        </div>
      </div>

      {/* Desregulación Microeconómica (Technical Full) */}
      {!isExecutive && (
        <div className="p-2.5 rounded bg-[#0A0E16] border border-[#1B2333] space-y-1.5">
          <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400 flex items-center gap-1">
            <Wrench className="w-3 h-3 text-sky-400" />
            <span>Desregulación Sectorial</span>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {DEREGULATION_LIST.map((spec) => {
              const st = adv.deregulationPackages.find((d) => d.id === spec.id);
              const status = st?.status ?? 'inactive';
              return (
                <button
                  key={spec.id}
                  type="button"
                  disabled={disabled || !onEnactDeregulation || status !== 'inactive'}
                  data-testid={`btn-sidebar-dereg-${spec.id}`}
                  onClick={() => onEnactDeregulation?.(spec.id, legTrack)}
                  className={`px-2 py-1.5 rounded border text-left text-[10px] ${
                    status === 'active'
                      ? 'bg-emerald-950/35 border-emerald-500/45 text-emerald-200'
                      : status === 'transition'
                        ? 'bg-amber-950/35 border-amber-500/45 text-amber-200'
                        : 'bg-[#121824] hover:bg-[#192338] border-[#253045] text-slate-300 cursor-pointer'
                  }`}
                >
                  <div className="font-semibold truncate">{spec.shortLabel}</div>
                  <div className="text-[9px] font-mono opacity-80">
                    {status === 'active'
                      ? 'Vigente'
                      : status === 'transition'
                        ? `Trans. ${st?.turnsUntilMature}m`
                        : `${spec.structuralCpiCutPp.toFixed(2)} IPC`}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}

// ============================================================================
// Secretaría de Trabajo y Previsión Social (ANSES, Movilidad, Paritarias, SMVM)
// ============================================================================

interface SecretariatLaborSectionProps {
  current: MacroSnapshot;
  mPolicy: EconomyMinisterPolicy;
  crossPreview: MinisterCrossImpactPreview;
  isExecutive: boolean;
  disabled: boolean;
  onMinisterPolicyChange: (patch: Partial<EconomyMinisterPolicy>) => void;
}

const MOBILITY_OPTIONS: Array<{
  id: PensionMobilityFormula;
  label: string;
  desc: string;
}> = [
  {
    id: 'ipc-mensual',
    label: 'Movilidad por IPC Mensual',
    desc: 'Preserva poder adquisitivo jubilatorio (+Sal., -2% Confl., mayor gasto en pico IPC).',
  },
  {
    id: 'recaudacion-salarios',
    label: 'Fórmula Recaudación / Salarios',
    desc: 'Acompaña el ciclo económico; ahorra -$0,24 B/m en picos inflacionarios.',
  },
  {
    id: 'bonos-discrecionales',
    label: 'Bonos Discrecionales (Mínima)',
    desc: 'Refuerza la mínima y ahorra -$0,36 B/m en escalas medias/altas (+3% Confl.).',
  },
];

const WAGE_MODES: Array<{
  id: WageBargainingHomologationMode;
  label: string;
  hint: string;
}> = [
  { id: 'techo-paritario', label: 'Techo Paritario', hint: '-0,45 IPC · +4% Confl.' },
  { id: 'pauta-acordada', label: 'Pauta Acordada', hint: 'Equilibrio neutral' },
  { id: 'paritaria-libre', label: 'Paritaria Libre', hint: '+1,4 Sal. · +0,55 IPC' },
];

export function SecretariatLaborSection({
  current,
  mPolicy,
  crossPreview,
  isExecutive,
  disabled,
  onMinisterPolicyChange,
}: SecretariatLaborSectionProps) {
  const mState = current.ministerModeState;
  const mobility = normalizePensionMobilityFormula(mPolicy.pensionMobilityFormula);
  const wageMode = normalizeWageBargainingMode(mPolicy.wageBargainingMode);
  const smvm = mPolicy.smvmIndexPct ?? 100;

  return (
    <section data-testid="minister-labor-panel" className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <Users className="w-3.5 h-3.5 text-rose-400 shrink-0" aria-hidden="true" />
          <h3 className="text-xs font-semibold text-slate-100 truncate">
            Trabajo y Previsión Social (ANSES)
          </h3>
        </div>
        <span className="font-mono text-[10px] text-amber-300 shrink-0">
          CGT/CTA {crossPreview.cgtCtaRelationPct}%
        </span>
      </div>

      {/* Real Wage & Social Unrest Strip */}
      <div className="grid grid-cols-2 gap-1.5 font-mono text-[10px]">
        <div className="p-2 rounded bg-[#0A0E16] border border-[#1B2333]">
          <div className="text-slate-400 text-[9px]">Salario Real</div>
          <div className="font-semibold text-sky-300">
            {(mState?.realWageIndex ?? 96).toFixed(1)} pts
          </div>
        </div>
        <div className="p-2 rounded bg-[#0A0E16] border border-[#1B2333]">
          <div className="text-slate-400 text-[9px]">Conflictividad / CGT</div>
          <div
            className={`font-semibold ${
              (mState?.socialUnrestPct ?? 30) >= 65 ? 'text-red-400' : 'text-amber-300'
            }`}
          >
            {mState?.socialUnrestPct ?? 30}% · {crossPreview.socialMoodLabel}
          </div>
        </div>
      </div>

      {/* 1. Fórmula de Movilidad Jubilatoria (ANSES) */}
      <div
        data-testid="pension-mobility-selector"
        className="p-2.5 rounded bg-[#0A0E16] border border-[#1B2333] space-y-1.5"
      >
        <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
          Fórmula de Movilidad Jubilatoria (ANSES)
        </div>
        <div className="space-y-1.5">
          {MOBILITY_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              disabled={disabled}
              data-testid={`btn-pension-formula-${opt.id}`}
              onClick={() => onMinisterPolicyChange({ pensionMobilityFormula: opt.id })}
              className={`w-full px-2.5 py-1.5 rounded border text-left transition-colors cursor-pointer ${
                mobility === opt.id
                  ? 'bg-rose-950/45 border-rose-400 text-rose-100'
                  : 'bg-[#121824] border-[#253045] text-slate-400 hover:text-slate-200'
              }`}
            >
              <div className="text-[10.5px] font-semibold">{opt.label}</div>
              <div className="text-[9px] opacity-85 leading-snug mt-0.5">{opt.desc}</div>
            </button>
          ))}
        </div>

        {/* Partida Gasto Social / Jubilaciones */}
        <label className="block space-y-0.5 pt-1.5 border-t border-[#182030]">
          <div className="flex items-center justify-between text-[10.5px]">
            <span className="text-slate-300">Partida Gasto Social y Jubilaciones</span>
            <span className="font-mono font-semibold text-rose-300">
              {mPolicy.socialAndPensionsPct}%
            </span>
          </div>
          <input
            type="range"
            min={60}
            max={140}
            step={5}
            disabled={disabled}
            data-testid="slider-social-pensions"
            value={mPolicy.socialAndPensionsPct}
            onChange={(e) =>
              onMinisterPolicyChange({ socialAndPensionsPct: Number(e.target.value) })
            }
            className="w-full accent-rose-500 h-1.5 bg-[#1B2435] rounded cursor-pointer"
          />
        </label>
      </div>

      {/* 2. Homologación de Paritarias y SMVM */}
      <div
        data-testid="labor-paritarias-section"
        className="p-2.5 rounded bg-[#0A0E16] border border-[#1B2333] space-y-2"
      >
        <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-slate-400">
          <span className="inline-flex items-center gap-1">
            <Scale className="w-3 h-3 text-sky-400" />
            <span>Homologación Paritarias & SMVM</span>
          </span>
        </div>

        <div className="grid grid-cols-3 gap-1">
          {WAGE_MODES.map((opt) => (
            <button
              key={opt.id}
              type="button"
              disabled={disabled}
              data-testid={`btn-sidebar-wage-${opt.id}`}
              onClick={() => onMinisterPolicyChange({ wageBargainingMode: opt.id })}
              className={`px-1.5 py-1.5 rounded border text-center transition-colors cursor-pointer ${
                wageMode === opt.id
                  ? 'bg-sky-950/60 border-sky-400 text-sky-200 font-semibold'
                  : 'bg-[#121824] border-[#253045] text-slate-400 hover:text-slate-200'
              }`}
            >
              <div className="text-[9.5px] leading-tight">{opt.label}</div>
              <div className="text-[8.5px] font-mono opacity-80 mt-0.5">{opt.hint}</div>
            </button>
          ))}
        </div>

        {!isExecutive && (
          <label className="block space-y-0.5 pt-1 border-t border-[#182030]">
            <div className="flex items-center justify-between text-[10.5px]">
              <span className="text-slate-300">Salario Mínimo Vital y Móvil (SMVM)</span>
              <span data-testid="val-smvm-index" className="font-mono font-semibold text-emerald-300">
                {smvm}%
              </span>
            </div>
            <input
              type="range"
              min={80}
              max={120}
              step={2}
              disabled={disabled}
              data-testid="slider-smvm-index"
              value={smvm}
              onChange={(e) => onMinisterPolicyChange({ smvmIndexPct: Number(e.target.value) })}
              className="w-full accent-emerald-500 h-1.5 bg-[#1B2435] rounded cursor-pointer"
            />
          </label>
        )}
      </div>
    </section>
  );
}
