import {
  AlertTriangle,
  ArrowRight,
  GitBranch,
  Landmark,
  Scale,
  ShieldAlert,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { SYSTEMIC_EVENT_CATEGORY_LABELS } from '../engine/events';
import type { ActiveSystemicEvent, SystemicEventOption } from '../simulation/types';

interface SystemicEventModalProps {
  event: ActiveSystemicEvent;
  onResolve: (optionId: string) => void;
}

function getSeverityAccent(
  severity: ActiveSystemicEvent['severity'],
  category: ActiveSystemicEvent['category']
) {
  if (category === 'CISNE_NEGRO') {
    return {
      border: 'border-rose-500/80',
      headerBg: 'bg-rose-950/60 border-rose-500/45',
      eyebrow: 'text-rose-300',
      badge: 'border-rose-400/60 bg-rose-950/85 text-rose-100',
      label: 'CISNE NEGRO · ALTA TENSIÓN',
      Icon: ShieldAlert,
      iconColor: 'text-rose-400',
    };
  }
  if (severity === 'critical') {
    return {
      border: 'border-red-500/70',
      headerBg: 'bg-red-950/50 border-red-500/40',
      eyebrow: 'text-red-300',
      badge: 'border-red-500/50 bg-red-950/70 text-red-200',
      label: 'ALERTA CRÍTICA',
      Icon: ShieldAlert,
      iconColor: 'text-red-400',
    };
  }
  if (severity === 'opportunity') {
    return {
      border: 'border-emerald-500/65',
      headerBg: 'bg-emerald-950/45 border-emerald-500/40',
      eyebrow: 'text-emerald-300',
      badge: 'border-emerald-500/50 bg-emerald-950/70 text-emerald-200',
      label: 'OPORTUNIDAD / CISNE BLANCO',
      Icon: Sparkles,
      iconColor: 'text-emerald-400',
    };
  }
  return {
    border: 'border-amber-500/65',
    headerBg: 'bg-amber-950/45 border-amber-500/40',
    eyebrow: 'text-amber-300',
    badge: 'border-amber-500/50 bg-amber-950/70 text-amber-200',
    label: 'TENSIÓN SISTÉMICA',
    Icon: AlertTriangle,
    iconColor: 'text-amber-400',
  };
}

function getOptionToneClasses(tone: SystemicEventOption['tone']) {
  if (tone === 'emerald') {
    return {
      card: 'border-[#253732] hover:border-emerald-500/80 bg-[#0F171A] hover:bg-[#122021]',
      tag: 'border-emerald-500/40 bg-emerald-950/50 text-emerald-300',
      title: 'text-emerald-100',
      accentText: 'text-emerald-300',
    };
  }
  if (tone === 'red') {
    return {
      card: 'border-red-900/60 hover:border-red-500/80 bg-[#150E13] hover:bg-[#1E1118]',
      tag: 'border-red-500/45 bg-red-950/60 text-red-300',
      title: 'text-red-100',
      accentText: 'text-red-300',
    };
  }
  if (tone === 'amber') {
    return {
      card: 'border-[#332B1D] hover:border-amber-500/80 bg-[#141312] hover:bg-[#1D1914]',
      tag: 'border-amber-500/45 bg-amber-950/50 text-amber-300',
      title: 'text-amber-100',
      accentText: 'text-amber-300',
    };
  }
  return {
    card: 'border-[#223047] hover:border-sky-500/80 bg-[#0F1522] hover:bg-[#131D30]',
    tag: 'border-sky-500/45 bg-sky-950/50 text-sky-300',
    title: 'text-sky-100',
    accentText: 'text-sky-300',
  };
}

export function SystemicEventModal({ event, onResolve }: SystemicEventModalProps) {
  const accent = getSeverityAccent(event.severity, event.category);
  const HeaderIcon = accent.Icon;
  const categoryLabel = SYSTEMIC_EVENT_CATEGORY_LABELS[event.category];
  const roleLabel =
    event.playerRole === 'economy-minister' ? 'Ministro de Economía' : 'Presidente del BCRA';
  const roleCompatibilityLabel = event.roleCompatibility ?? 'AMBOS';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="systemic-event-title"
      data-testid="systemic-event-modal"
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
    >
      <div
        className={`w-full max-w-2xl max-h-[92vh] overflow-y-auto bg-[#0D121D] border ${accent.border} shadow-2xl my-auto flex flex-col`}
      >
        {/* Header */}
        <div
          className={`px-5 py-3 ${accent.headerBg} border-b flex items-start justify-between gap-3 shrink-0`}
        >
          <div className="flex items-start gap-2.5 min-w-0">
            <HeaderIcon className={`w-5 h-5 ${accent.iconColor} shrink-0 mt-0.5`} aria-hidden="true" />
            <div className="min-w-0">
              <div className={`font-mono text-[10px] uppercase tracking-widest ${accent.eyebrow}`}>
                {event.sourceDesk} · Mes {event.month} ({event.dateLabel})
              </div>
              <h2
                id="systemic-event-title"
                className="font-display text-base font-bold text-slate-100 leading-snug mt-0.5"
              >
                {event.title}
              </h2>
            </div>
          </div>
          <div className="flex flex-col items-end gap-1 shrink-0">
            <span
              data-testid="systemic-event-category-badge"
              className={`px-2 py-0.5 border font-mono text-[10px] font-semibold uppercase tracking-wider ${accent.badge}`}
            >
              {categoryLabel}
            </span>
            <span className="font-mono text-[9px] uppercase tracking-wider text-slate-400">
              {accent.label}
            </span>
          </div>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-5 space-y-3.5">
          {event.isFollowUp && (
            <div
              data-testid="systemic-event-followup-banner"
              className="px-3 py-2 border border-amber-500/45 bg-amber-950/35 flex items-start gap-2"
            >
              <GitBranch className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="text-[11px] leading-snug text-amber-100">
                <span className="font-mono text-[10px] uppercase tracking-wider text-amber-300 font-semibold">
                  Secuela de decisión anterior:
                </span>{' '}
                Consecuencia diferida de{' '}
                <span className="font-semibold text-white">
                  {event.followUpOriginTitle ?? 'un episodio previo'}
                </span>
                {event.followUpOriginChoice ? ` («${event.followUpOriginChoice}»).` : '.'}
              </div>
            </div>
          )}

          <p className="text-xs text-slate-200 leading-relaxed">{event.summary}</p>

          {/* Trigger Diagnostic Strip */}
          <div className="px-3 py-2 border border-[#222D40] bg-[#090D16] flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <div className="flex items-center gap-2 min-w-0">
              <TrendingUp className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
              <span className="text-slate-300 leading-snug">{event.triggerReason}</span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <span
                data-testid="systemic-event-role-compat"
                className="font-mono text-[9px] uppercase tracking-wider px-1.5 py-0.5 border border-sky-500/35 bg-sky-950/40 text-sky-200"
              >
                Rol: {roleCompatibilityLabel}
              </span>
              <span className="font-mono text-[10px] px-1.5 py-0.5 border border-[#2C3A52] bg-[#111827] text-slate-300">
                Atribución: {roleLabel}
              </span>
            </div>
          </div>

          {/* Role-adapted Response Options */}
          <div className="space-y-2">
            <div className="font-mono text-[10px] uppercase tracking-widest text-slate-400 flex items-center justify-between">
              <span>Opciones de Respuesta Operativa ({event.options.length})</span>
              <span className="text-slate-500">Elegí una línea de acción</span>
            </div>

            {event.options.map((opt, idx) => {
              const tone = getOptionToneClasses(opt.tone);
              return (
                <button
                  key={opt.id}
                  type="button"
                  data-testid={`systemic-event-option-${opt.id}`}
                  onClick={() => onResolve(opt.id)}
                  className={`w-full text-left p-3 border transition-colors cursor-pointer group ${tone.card}`}
                >
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[10px] text-slate-500 shrink-0">
                          0{idx + 1}
                        </span>
                        <span className={`font-display text-sm font-semibold ${tone.title}`}>
                          {opt.label}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-300 leading-snug">
                        {opt.description}
                      </p>
                    </div>
                    <span
                      className={`font-mono text-[9px] uppercase tracking-wider px-2 py-0.5 border shrink-0 ${tone.tag}`}
                    >
                      {opt.jurisdictionTag}
                    </span>
                  </div>

                  <div className="mt-2.5 pt-2 border-t border-white/10 flex flex-wrap items-center justify-between gap-2">
                    <span className={`font-mono text-[10px] tabular-nums ${tone.accentText}`}>
                      {opt.tradeOffSummary}
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-slate-400 group-hover:text-slate-100 transition-colors">
                      Ejecutar
                      <ArrowRight className="w-3 h-3" aria-hidden="true" />
                    </span>
                  </div>

                  {opt.followUpHint && (
                    <div className="mt-1.5 flex items-center gap-1.5 font-mono text-[10px] text-amber-300/90">
                      <Scale className="w-3 h-3 shrink-0" aria-hidden="true" />
                      <span>{opt.followUpHint}</span>
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-2.5 bg-[#090D15] border-t border-[#1A2230] flex items-center justify-between gap-2 text-[10px] font-mono text-slate-500">
          <div className="flex items-center gap-2">
            <Landmark className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>
              Director de Eventos Sistémico · Las decisiones operativas generan efectos inmediatos y
              pueden abrir secuelas diferidas.
            </span>
          </div>
          {event.isUnique && (
            <span className="uppercase tracking-wider text-slate-400 shrink-0">Único</span>
          )}
        </div>
      </div>
    </div>
  );
}
