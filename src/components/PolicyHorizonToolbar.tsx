import { Bot, Calendar, Clock, Layers, ShieldAlert } from 'lucide-react';
import { computeHorizonAlerts } from '../engine/etapa7Engine';
import type {
  BoardComplexityMode,
  GranularDelegationConfig,
  MacroSnapshot,
  OperationalHorizon,
} from '../simulation/types';

interface PolicyHorizonToolbarProps {
  current: MacroSnapshot;
  boardMode: BoardComplexityMode;
  activeHorizon: OperationalHorizon;
  onSelectHorizon: (horizon: OperationalHorizon) => void;
  delegation: GranularDelegationConfig;
  onToggleDelegation?: (key: keyof GranularDelegationConfig) => void;
  disabled: boolean;
}

const HORIZON_OPTIONS: Array<{
  id: OperationalHorizon;
  label: string;
  shortLabel: string;
}> = [
  { id: 'all', label: 'Todos los Horizontes', shortLabel: 'Todos' },
  { id: 'monthly', label: 'Operativo Mensual', shortLabel: 'Mensual' },
  { id: 'quarterly', label: 'Estratégico Trimestral', shortLabel: 'Trimestral' },
  { id: 'structural', label: 'Estructural / Mandato', shortLabel: 'Estructural' },
];

const DELEGATION_BLOCKS: Array<{
  key: keyof GranularDelegationConfig;
  label: string;
  hint: string;
}> = [
  { key: 'encajes', label: 'Encajes', hint: 'Encajes diferenciados y PGNM' },
  { key: 'blendMulc', label: 'Blend/MULC', hint: 'Dólar Blend y Circuit Breaker' },
  { key: 'marketMicrostructure', label: 'Microest.', hint: 'Market Makers, FCI y ROFEX largo' },
  { key: 'normativaComA', label: 'Com. "A"', hint: 'Billeteras, MULC y Deuda Corp.' },
];

export function PolicyHorizonToolbar({
  current,
  boardMode,
  activeHorizon,
  onSelectHorizon,
  delegation,
  onToggleDelegation,
  disabled,
}: PolicyHorizonToolbarProps) {
  const alerts = computeHorizonAlerts(current);
  const activeAlertReason =
    activeHorizon !== 'all' ? alerts[activeHorizon].reason : null;

  const delegatedCount = Object.values(delegation).filter(Boolean).length;

  return (
    <div className="space-y-2.5">
      {/* Operational Horizon Filter Bar */}
      <div
        data-testid="horizon-filter-bar"
        className="p-2 rounded-md bg-[#0B0E14] border border-[#1E2636] space-y-1.5"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 flex items-center gap-1">
            <Layers className="w-3 h-3 text-sky-400" aria-hidden="true" />
            Horizonte Operativo
          </span>
          {activeHorizon !== 'all' && (
            <span className="text-[10px] font-mono text-sky-300">
              {HORIZON_OPTIONS.find((h) => h.id === activeHorizon)?.label}
            </span>
          )}
        </div>

        <div
          role="tablist"
          aria-label="Filtro por horizonte operativo"
          className="grid grid-cols-2 gap-1.5"
        >
          {HORIZON_OPTIONS.map((opt) => {
            const selected = activeHorizon === opt.id;
            const alertInfo = opt.id !== 'all' ? alerts[opt.id] : null;
            const Icon =
              opt.id === 'monthly'
                ? Clock
                : opt.id === 'quarterly'
                  ? Calendar
                  : opt.id === 'structural'
                    ? ShieldAlert
                    : Layers;
            return (
              <button
                key={opt.id}
                type="button"
                role="tab"
                aria-selected={selected}
                data-testid={`horizon-tab-${opt.id}`}
                title={alertInfo?.reason ?? opt.label}
                onClick={() => onSelectHorizon(opt.id)}
                className={`relative px-2 py-1.5 rounded text-[11px] font-medium transition-colors flex items-center justify-between gap-1.5 cursor-pointer ${
                  selected
                    ? 'bg-sky-500 text-slate-950 font-semibold'
                    : 'bg-[#111621] text-slate-300 hover:bg-[#171E2C] hover:text-slate-100 border border-[#1E2636]'
                }`}
              >
                <span className="flex items-center gap-1.5 min-w-0">
                  <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{opt.shortLabel}</span>
                </span>
                {alertInfo?.hasAlert && (
                  <span
                    data-testid={`horizon-alert-${opt.id}`}
                    className={`inline-flex items-center justify-center w-4 h-4 rounded-full text-[9.5px] font-mono font-bold shrink-0 ${
                      selected
                        ? 'bg-slate-950 text-amber-300'
                        : 'bg-amber-500 text-slate-950'
                    }`}
                  >
                    !
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {activeAlertReason && (
          <div
            data-testid="horizon-active-alert-reason"
            className="text-[10.5px] text-amber-300 bg-amber-950/30 border border-amber-500/35 rounded px-2 py-1 leading-snug"
          >
            Alerta del horizonte: {activeAlertReason}
          </div>
        )}
      </div>

      {/* Granular Delegation ("Piloto Automático del Directorio") in Modo Técnico Full */}
      {boardMode === 'full' && onToggleDelegation && (
        <div
          data-testid="granular-delegation-panel"
          className="p-2 rounded-md bg-[#0B0E14] border border-[#1E2636] space-y-1.5"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-300 flex items-center gap-1">
              <Bot className="w-3 h-3 text-emerald-400" aria-hidden="true" />
              Piloto Automático del Directorio
            </span>
            <span className="text-[10px] font-mono text-slate-400">
              {delegatedCount > 0 ? `${delegatedCount}/4 delegados` : 'Control 100% manual'}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {DELEGATION_BLOCKS.map((blk) => {
              const active = delegation[blk.key];
              return (
                <button
                  key={blk.key}
                  type="button"
                  disabled={disabled}
                  aria-pressed={active}
                  data-testid={`delegate-toggle-${blk.key}`}
                  title={`${blk.hint} — ${active ? 'Delegado al Directorio Técnico' : 'Control manual'}`}
                  onClick={() => onToggleDelegation(blk.key)}
                  className={`px-2 py-1 rounded text-[10.5px] font-mono transition-colors cursor-pointer border flex items-center justify-between gap-1 ${
                    active
                      ? 'bg-emerald-500/20 border-emerald-500/60 text-emerald-200 font-semibold'
                      : 'bg-[#111621] border-[#1E2636] text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <span>{blk.label}</span>
                  <span className="text-[9px] opacity-85">
                    {active ? 'AUTO' : 'MANUAL'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
