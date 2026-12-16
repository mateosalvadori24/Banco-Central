import { CalendarClock } from 'lucide-react';
import { buildSixMonthEconomicCalendar } from '../engine/etapa8Engine';
import type { EconomicCalendarEvent, LiquidityAgreement, MacroSnapshot } from '../simulation/types';

interface EconomicCalendarStripProps {
  current: MacroSnapshot;
  activeAgreement: LiquidityAgreement | null;
}

function getEventBadgeClass(tone: EconomicCalendarEvent['tone']): string {
  switch (tone) {
    case 'emerald':
      return 'bg-emerald-950/60 border-emerald-500/45 text-emerald-300';
    case 'amber':
      return 'bg-amber-950/60 border-amber-500/45 text-amber-300';
    case 'red':
      return 'bg-red-950/65 border-red-500/50 text-red-300';
    case 'sky':
    default:
      return 'bg-sky-950/60 border-sky-500/45 text-sky-300';
  }
}

export function EconomicCalendarStrip({
  current,
  activeAgreement,
}: EconomicCalendarStripProps) {
  const months = buildSixMonthEconomicCalendar(current, activeAgreement);

  return (
    <section
      aria-label="Calendario Económico a 6 Meses"
      data-testid="economic-calendar-strip"
      className="no-print bg-[#0C1018] border-b border-[#1E2636] px-4 lg:px-5 py-2"
    >
      <div className="flex flex-col xl:flex-row xl:items-center gap-2 xl:gap-3">
        <div className="flex items-center gap-1.5 shrink-0">
          <CalendarClock className="w-3.5 h-3.5 text-amber-400 shrink-0" aria-hidden="true" />
          <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-300 whitespace-nowrap">
            Calendario 6M
          </span>
        </div>

        <div className="flex-1 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-1.5 min-w-0">
          {months.map((m) => (
            <div
              key={m.month}
              data-testid={`calendar-month-${m.month}`}
              className={`px-2 py-1 rounded border flex flex-col gap-1 min-w-0 ${
                m.isCurrent
                  ? 'bg-[#131A27] border-amber-500/45'
                  : 'bg-[#0F141F] border-[#1D2535]'
              }`}
            >
              <div className="flex items-center justify-between gap-1 text-[10px] font-mono tabular-nums">
                <span
                  className={
                    m.isCurrent ? 'font-semibold text-amber-300 truncate' : 'text-slate-300 truncate'
                  }
                >
                  {m.dateLabel}
                </span>
                <span className="text-[9.5px] text-slate-500 shrink-0">M{m.month}</span>
              </div>

              <div className="flex flex-wrap items-center gap-1 min-h-[18px]">
                {m.events.length === 0 ? (
                  <span className="text-[9.5px] text-slate-500 truncate">Sin hitos críticos</span>
                ) : (
                  m.events.map((ev) => (
                    <span
                      key={ev.id}
                      title={`${ev.label}: ${ev.detail}`}
                      data-testid={`calendar-event-${ev.category}`}
                      className={`inline-flex items-center px-1.5 py-0.5 rounded-xs border text-[9.5px] font-mono leading-none whitespace-nowrap ${getEventBadgeClass(
                        ev.tone
                      )}`}
                    >
                      {ev.shortLabel}
                    </span>
                  ))
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
