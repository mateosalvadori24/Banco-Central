import { AlertTriangle, Eye, Landmark, Radio, Shield } from 'lucide-react';
import {
  normalizeInstitutionalCapital,
  normalizeProvincialQuasiCurrency,
} from '../engine/etapa7Engine';
import type {
  InstitutionalCapitalState,
  OffTheRecordIntelItem,
  PlayerRole,
  ProvincialQuasiCurrencyChoice,
  ProvincialQuasiCurrencyState,
} from '../simulation/types';
import { formatNumber } from '../utils/formatters';

interface OffTheRecordIntelPanelProps {
  institutionalCapital?: InstitutionalCapitalState;
  offTheRecordIntel?: OffTheRecordIntelItem[];
  provincialQuasiCurrency?: ProvincialQuasiCurrencyState;
  credibility: number;
  disabled: boolean;
  onResolveProvincialScrip?: (choice: Exclude<ProvincialQuasiCurrencyChoice, 'pending'>) => void;
  playerRole?: PlayerRole;
}

export function OffTheRecordIntelPanel({
  institutionalCapital,
  offTheRecordIntel = [],
  provincialQuasiCurrency,
  credibility,
  disabled,
  onResolveProvincialScrip,
  playerRole = 'bcra-president',
}: OffTheRecordIntelPanelProps) {
  const isMinister = playerRole === 'economy-minister';
  const capital = normalizeInstitutionalCapital(institutionalCapital, credibility);
  const scrip = normalizeProvincialQuasiCurrency(provincialQuasiCurrency);

  const capitalBarColor =
    capital.boardSupportLost || capital.score <= 25
      ? 'bg-red-500'
      : capital.score < 50
        ? 'bg-amber-500'
        : 'bg-emerald-500';
  const capitalTextColor =
    capital.boardSupportLost || capital.score <= 25
      ? 'text-red-300'
      : capital.score < 50
        ? 'text-amber-300'
        : 'text-emerald-300';

  return (
    <div className="space-y-3">
      {/* 1. Capital Institucional / Temple del Presidente */}
      <section
        aria-label="Capital Institucional y Temple del Presidente"
        data-testid="institutional-capital-card"
        className="p-2.5 rounded-md bg-[#0E131D] border border-[#222B3B] space-y-1.5"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold text-slate-200 flex items-center gap-1.5">
            <Shield className="w-3.5 h-3.5 text-sky-400 shrink-0" aria-hidden="true" />
            {isMinister ? 'Capital Político (Respaldo Ejecutivo)' : 'Temple Presidencial (Capital Institucional)'}
          </span>
          <span className={`text-[11px] font-mono font-semibold tabular-nums ${capitalTextColor}`}>
            {capital.score}% · {capital.statusLabel}
          </span>
        </div>
        <div className="h-1.5 w-full bg-[#1C2434] rounded-xs overflow-hidden">
          <div
            className={`h-full transition-all duration-300 ${capitalBarColor}`}
            style={{ width: `${capital.score}%` }}
          />
        </div>
        <div className="flex items-center justify-between gap-2 text-[10px] text-slate-400">
          <span className="truncate">
            {capital.lastReason ??
              (isMinister
                ? 'Respaldo presidencial, Gobernadores y temple político ante shocks.'
                : 'Respaldo del Directorio y temple ante shocks.')}
          </span>
          {capital.deltaLastTurn !== 0 && (
            <span
              className={`font-mono shrink-0 ${
                capital.deltaLastTurn > 0 ? 'text-emerald-400' : 'text-red-400'
              }`}
            >
              {capital.deltaLastTurn > 0 ? '+' : ''}
              {capital.deltaLastTurn} pts
            </span>
          )}
        </div>
      </section>

      {/* 2. Alerta de Cuasi-monedas Provinciales (Patacones / Bocade) */}
      {scrip.active && (
        <section
          aria-label="Cuasi-monedas Provinciales"
          data-testid="provincial-scrip-card"
          className="p-3 rounded-md bg-amber-950/35 border border-amber-500/55 space-y-2"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-mono font-bold uppercase tracking-wide text-amber-300 flex items-center gap-1.5">
              <Landmark className="w-3.5 h-3.5 text-amber-400 shrink-0" aria-hidden="true" />
              Cuasi-monedas Provinciales
            </span>
            <span className="text-[10px] font-mono text-amber-200 tabular-nums">
              {formatNumber(scrip.stockPctBase, 1)}% de la Base
            </span>
          </div>
          <p className="text-[11px] text-slate-200 leading-snug">
            Circulación activa en{' '}
            <strong className="text-amber-200">
              {scrip.issuingProvinces.join(' y ') || 'jurisdicciones provinciales'}
            </strong>
            . Alteran la velocidad del dinero y la calidad monetaria.
          </p>

          {scrip.choice === 'pending' && onResolveProvincialScrip ? (
            <div className="grid grid-cols-2 gap-1.5 pt-0.5">
              <button
                type="button"
                disabled={disabled}
                data-testid="btn-scrip-accept"
                onClick={() => onResolveProvincialScrip('accept-partial-encaje')}
                className="px-2 py-1.5 rounded bg-[#171E2C] hover:bg-[#1F2A3E] border border-amber-500/45 text-[10.5px] font-medium text-amber-200 transition-colors cursor-pointer"
              >
                Aceptar en Encajes (Parcial)
              </button>
              <button
                type="button"
                disabled={disabled}
                data-testid="btn-scrip-reject"
                onClick={() => onResolveProvincialScrip('reject-demonetize')}
                className="px-2 py-1.5 rounded bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/55 text-[10.5px] font-semibold text-sky-200 transition-colors cursor-pointer"
              >
                Rechazar y Desmonetizar
              </button>
            </div>
          ) : (
            <div
              data-testid="provincial-scrip-resolved-status"
              className="text-[10.5px] font-mono text-emerald-300 bg-[#0B0E14] border border-[#1E2636] rounded px-2 py-1"
            >
              Postura BCRA:{' '}
              {scrip.choice === 'accept-partial-encaje'
                ? 'Aceptación parcial en encajes (alivia tensión regional)'
                : 'Rechazo y plan de desmonetización activo'}
            </div>
          )}

          {scrip.lastNotice && (
            <p className="text-[10.5px] text-amber-100/85 leading-snug">{scrip.lastNotice}</p>
          )}
        </section>
      )}

      {/* 3. Red "Off the Record" en la City (2-3 Cables Confidenciales Pre-Turno) */}
      {offTheRecordIntel.length > 0 && (
        <section
          aria-label="Red Off the Record en la City"
          data-testid="off-the-record-panel"
          className="p-2.5 rounded-md bg-[#0E131D] border border-[#222B3B] space-y-2"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-mono font-semibold uppercase tracking-wide text-slate-200 flex items-center gap-1.5">
              <Radio className="w-3.5 h-3.5 text-amber-400 shrink-0" aria-hidden="true" />
              Red &ldquo;Off the Record&rdquo; · City
            </span>
            <span className="text-[10px] font-mono text-slate-400 flex items-center gap-1">
              <Eye className="w-3 h-3" aria-hidden="true" />
              {offTheRecordIntel.length} cables
            </span>
          </div>

          <div className="space-y-1.5">
            {offTheRecordIntel.map((item) => {
              const borderClass =
                item.urgency === 'critical'
                  ? 'border-red-500/45 bg-red-950/20'
                  : item.urgency === 'warning'
                    ? 'border-amber-500/40 bg-amber-950/15'
                    : 'border-[#1E2636] bg-[#0B0E14]';
              const sourceClass =
                item.urgency === 'critical'
                  ? 'text-red-300'
                  : item.urgency === 'warning'
                    ? 'text-amber-300'
                    : 'text-sky-300';
              return (
                <div
                  key={item.id}
                  data-testid="off-the-record-item"
                  className={`p-2 rounded border space-y-0.5 ${borderClass}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className={`text-[9.5px] font-mono uppercase tracking-wider font-semibold ${sourceClass}`}>
                      {item.source}
                    </span>
                    {item.urgency === 'critical' && (
                      <AlertTriangle className="w-3 h-3 text-red-400 shrink-0" aria-hidden="true" />
                    )}
                  </div>
                  <p className="text-[11px] font-medium text-slate-100 leading-snug">
                    {item.headline}
                  </p>
                  <p className="text-[10px] text-slate-400 leading-snug">{item.hint}</p>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
