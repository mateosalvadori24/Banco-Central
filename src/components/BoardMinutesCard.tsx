import { ClipboardList } from 'lucide-react';
import type { BoardMinutesEntry } from '../simulation/types';
import { formatSignedDelta, formatSignedIntDelta } from '../utils/formatters';

interface BoardMinutesCardProps {
  entries: BoardMinutesEntry[];
  currentMonth: number;
}

export function BoardMinutesCard({ entries, currentMonth }: BoardMinutesCardProps) {
  const ordered = [...entries].reverse();

  return (
    <section
      aria-label="Registro de Actas del Directorio"
      data-testid="board-minutes-section"
      className="rounded-md bg-[#0D131E] border border-[#222B3B] overflow-hidden"
    >
      <div className="px-3 py-2 border-b border-[#1E2636] flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <ClipboardList className="w-3.5 h-3.5 text-amber-400 shrink-0" aria-hidden="true" />
          <h4 className="font-display text-xs font-semibold text-slate-100 truncate">
            Actas del Directorio · Evaluación Observada a T+3 Meses
          </h4>
        </div>
        <span className="font-mono text-[10px] text-slate-400 whitespace-nowrap shrink-0">
          {ordered.length} {ordered.length === 1 ? 'acta' : 'actas'}
        </span>
      </div>

      {ordered.length === 0 ? (
        <div className="p-3 text-[11px] text-slate-400">
          Aún no se registraron actas. Al ejecutar cada mes, el Directorio archiva tu decisión y evalúa automáticamente el resultado real 3 meses después (T+3m).
        </div>
      ) : (
        <div className="overflow-x-auto max-h-[240px] overflow-y-auto">
          <table className="w-full text-left border-collapse">
            <thead className="sticky top-0 bg-[#0B1019] z-10">
              <tr className="border-b border-[#1E2636] text-[10px] font-mono uppercase tracking-wider text-slate-400">
                <th className="py-1.5 pl-3 pr-2">Mes</th>
                <th className="py-1.5 px-2">Decisión Clave</th>
                <th className="py-1.5 pl-2 pr-3 text-right">Resultado T+3m</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#18202E] text-[11px]">
              {ordered.map((entry) => {
                const t3 = entry.t3Outcome;
                const monthsLeft = Math.max(1, entry.month + 3 - currentMonth);
                const verdictClass =
                  t3?.verdict === 'efectiva'
                    ? 'bg-emerald-950/60 border-emerald-500/45 text-emerald-300'
                    : t3?.verdict === 'costosa'
                      ? 'bg-red-950/60 border-red-500/45 text-red-300'
                      : 'bg-amber-950/60 border-amber-500/45 text-amber-300';
                return (
                  <tr
                    key={entry.id}
                    data-testid={`board-minute-row-m${entry.month}`}
                    className="hover:bg-[#141B29] transition-colors align-top"
                  >
                    <td className="py-2 pl-3 pr-2 font-mono tabular-nums text-slate-200 whitespace-nowrap">
                      <div className="font-semibold">{entry.dateLabel}</div>
                      <div className="text-[9.5px] text-slate-500">M{entry.month}</div>
                    </td>
                    <td className="py-2 px-2 text-slate-300 leading-snug">
                      <div>{entry.decisionSummary}</div>
                      {entry.hadStatement && (
                        <span className="inline-block mt-0.5 text-[9.5px] font-mono text-sky-400">
                          Con comunicado oficial
                        </span>
                      )}
                    </td>
                    <td className="py-2 pl-2 pr-3 text-right font-mono tabular-nums whitespace-nowrap">
                      {t3 ? (
                        <div className="space-y-1">
                          <span
                            data-testid={`board-minute-verdict-m${entry.month}`}
                            className={`inline-flex items-center px-1.5 py-0.5 rounded-xs border text-[9.5px] font-semibold ${verdictClass}`}
                          >
                            {t3.verdictLabel} ({t3.evaluatedDateLabel})
                          </span>
                          <div className="text-[10px] space-x-2 text-slate-300">
                            <span
                              className={
                                t3.inflationDeltaPp < 0
                                  ? 'text-emerald-400'
                                  : t3.inflationDeltaPp > 0
                                    ? 'text-red-400'
                                    : 'text-slate-400'
                              }
                            >
                              IPC {formatSignedDelta(t3.inflationDeltaPp, 1, ' pp')}
                            </span>
                            <span
                              className={
                                t3.reservesDeltaUsdM > 0
                                  ? 'text-emerald-400'
                                  : t3.reservesDeltaUsdM < 0
                                    ? 'text-red-400'
                                    : 'text-slate-400'
                              }
                            >
                              Res {formatSignedIntDelta(t3.reservesDeltaUsdM, '', 'M')}
                            </span>
                          </div>
                          <div className="text-[10px] space-x-2 text-slate-400">
                            <span>Brecha {formatSignedDelta(t3.fxGapDeltaPp, 1, ' pp')}</span>
                            <span>Act {formatSignedDelta(t3.activityDeltaPts, 1, '')}</span>
                          </div>
                        </div>
                      ) : (
                        <span
                          data-testid={`board-minute-pending-m${entry.month}`}
                          className="text-[10px] text-slate-500"
                        >
                          Pendiente T+3m (faltan {monthsLeft}m)
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
