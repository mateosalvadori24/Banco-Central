import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Briefcase,
  ChevronUp,
  Handshake,
  Lightbulb,
  Loader2,
  Mic,
  Newspaper,
  Plus,
  RotateCcw,
  Scale,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Vote,
} from 'lucide-react';
import {
  evaluateMinisterPresidentSynergy,
  POLITICAL_PARTY_CATALOG,
} from '../engine/macroEngine';
import {
  AI_BCRA_PROFILES,
  MINISTER_SPEECH_TONE_LIST,
} from '../engine/aiCounterpart';
import type {
  AiBcraProfileId,
  CityLeakChoice,
  CityLeakDenialCommitment,
  CityLeakEvent,
  CommunicationRequirement,
  CongressionalBalanceState,
  EconomicShock,
  EconomyMinisterModeState,
  EconomyMinisterState,
  ElectionOutcome,
  InstitutionalCapitalState,
  LegislativeAgendaEvent,
  LegislativeDefenseChoice,
  MacroSnapshot,
  MarketMemoryState,
  MinisterCrossImpactPreview,
  MinisterSpeechTone,
  OffTheRecordIntelItem,
  PlayerRole,
  PresidentArchetypeId,
  PresidentTraitTreeState,
  PressRoomQuestion,
  PreventiveRiskSemaphore,
  ProvincialQuasiCurrencyChoice,
  ProvincialQuasiCurrencyState,
  SectorMessages,
  SectorRelations,
  TurnLogEntry,
  UnionTariffState,
} from '../simulation/types';
import { formatNumber, formatUsdM } from '../utils/formatters';
import { CabinetSummitCard } from './CabinetSummitCard';
import { MacroTooltip } from './MacroTooltip';
import { OffTheRecordIntelPanel } from './OffTheRecordIntelPanel';

interface PodiumPanelProps {
  currentShock: EconomicShock;
  sectors: SectorRelations;
  minister?: EconomyMinisterState;
  presidentArchetype?: PresidentArchetypeId;
  congress?: CongressionalBalanceState;
  lastCabinetEvent?: string | null;
  lastElectionOutcome?: ElectionOutcome | null;
  latestImfNotice?: string | null;
  sectorMessages: SectorMessages;
  advisorTip: string;
  latestAuctionNotice?: string | null;
  communicationRequirement: CommunicationRequirement;
  pressQuestion: PressRoomQuestion | null;
  statement: string;
  onStatementChange: (value: string) => void;
  onExecuteTurn: () => void;
  onResetControls: () => void;
  hasModifiedControls: boolean;
  isEvaluating: boolean;
  errorMessage: string | null;
  latestTurn: TurnLogEntry | null;
  disabled: boolean;
  activeCityLeak?: CityLeakEvent | null;
  activeDenialCommitments?: CityLeakDenialCommitment[];
  lastLeakNotice?: string | null;
  onResolveCityLeak?: (choice: CityLeakChoice) => void;
  activeLegislativeBill?: LegislativeAgendaEvent | null;
  lastLegislativeNotice?: string | null;
  onResolveLegislativeBill?: (choice: LegislativeDefenseChoice) => void;
  presidentTraits?: PresidentTraitTreeState;
  marketMemory?: MarketMemoryState;
  unionTariff?: UnionTariffState;
  lastBankingStressNotice?: string | null;
  livePreview?: {
    endogenousEmissionTrn: number;
    exAnteRealSpreadPp: number;
    projectedItcrm: number;
    expectedFiscalResultTrn: number;
    effectiveTna: number;
    fxBandCeilingDefenseUsdM?: number;
    riskSemaphore?: PreventiveRiskSemaphore;
  };
  credibility?: number;
  institutionalCapital?: InstitutionalCapitalState;
  offTheRecordIntel?: OffTheRecordIntelItem[];
  provincialQuasiCurrency?: ProvincialQuasiCurrencyState;
  onResolveProvincialScrip?: (choice: Exclude<ProvincialQuasiCurrencyChoice, 'pending'>) => void;
  playerRole?: PlayerRole;
  ministerCrossImpact?: MinisterCrossImpactPreview | null;
  aiBcraProfile?: AiBcraProfileId;
  ministerModeState?: EconomyMinisterModeState;
  speechTone?: MinisterSpeechTone;
  onSpeechToneChange?: (tone: MinisterSpeechTone) => void;
  customDeclaration?: string;
  onCustomDeclarationChange?: (value: string) => void;
  currentSnapshot?: MacroSnapshot;
  onResolveCabinetSummit?: (choice: 'concede' | 'refuse') => void;
  onResolvePresidentialPressure?: (choice: 'accept' | 'refuse') => void;
}

const STATEMENT_TEMPLATES = [
  {
    label: 'Ratificar rumbo antiinflacionario',
    text: 'El Directorio ratifica el sesgo antiinflacionario, sosteniendo tasas reales positivas y control de liquidez hasta consolidar la baja del IPC y del REM.',
  },
  {
    label: 'Garantizar liquidez y calma cambiaria',
    text: 'El Banco Central garantiza el funcionamiento ordenado del sistema financiero y utilizará encajes, reservas y futuros para preservar la calma cambiaria.',
  },
  {
    label: 'Pedir prudencia fiscal al Tesoro',
    text: 'Reafirmamos la independencia monetaria y el compromiso de emisión cero, instando al Tesoro a sostener la prudencia fiscal para fortalecer las reservas.',
  },
];

const MINISTER_STATEMENT_TEMPLATES = [
  {
    label: 'Ancla fiscal y superávit innegociable',
    text: 'El Ministerio de Economía ratifica el ancla fiscal y el superávit primario para reducir el Riesgo País, asegurar el rollover de deuda y eliminar la necesidad de emisión.',
  },
  {
    label: 'Pacto federal con Gobernadores y RIGI',
    text: 'Impulsamos un acuerdo fiscal federal con gobernadores y el Congreso para destrabar inversiones RIGI, bajar impuestos distorsivos y evitar cuasi-monedas provinciales.',
  },
  {
    label: 'Tarifas focalizadas y alivio productivo',
    text: 'Protegeremos a los sectores vulnerables mediante tarifa social focalizada mientras ordenamos los subsidios económicos y defendemos el salario real y el empleo formal.',
  },
];

function getSeverityMeta(severity: EconomicShock['severity']): { label: string; colorClass: string } {
  switch (severity) {
    case 'critical':
      return { label: 'Impacto crítico', colorClass: 'text-red-400' };
    case 'negative':
      return { label: 'Presión adversa', colorClass: 'text-amber-400' };
    case 'positive':
      return { label: 'Viento de cola', colorClass: 'text-emerald-400' };
    default:
      return { label: 'Escenario neutral', colorClass: 'text-slate-400' };
  }
}

interface SectorRowProps {
  name: string;
  value: number;
  message: string;
  crisisWarning: string;
}

function SectorRow({ name, value, message, crisisWarning }: SectorRowProps) {
  const barColor =
    value <= 15 ? 'bg-red-500' : value <= 40 ? 'bg-amber-500' : 'bg-emerald-500';
  const valueColor =
    value <= 15 ? 'text-red-400' : value <= 40 ? 'text-amber-400' : 'text-emerald-400';

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between gap-2 text-[11px]">
        <span className="font-medium text-slate-200 truncate">{name}</span>
        <span className={`font-mono tabular-nums font-semibold shrink-0 ${valueColor}`}>
          {value}%
          {value <= 0 ? ' · CRISIS' : value <= 20 ? ' · ALERTA' : ''}
        </span>
      </div>
      <div className="h-1.5 w-full bg-[#1C2434] rounded-xs overflow-hidden">
        <div
          className={`h-full transition-all duration-300 ${barColor}`}
          style={{ width: `${value}%` }}
        />
      </div>
      <p className="text-[11px] text-slate-400 leading-snug">
        {value <= 0 ? (
          <span className="text-red-300 font-medium">{crisisWarning}</span>
        ) : (
          message
        )}
      </p>
    </div>
  );
}

export function PodiumPanel({
  currentShock,
  sectors,
  minister,
  presidentArchetype = 'monetary-hawk',
  congress,
  lastCabinetEvent,
  lastElectionOutcome,
  latestImfNotice,
  sectorMessages,
  advisorTip,
  latestAuctionNotice,
  communicationRequirement,
  pressQuestion,
  statement,
  onStatementChange,
  onExecuteTurn,
  onResetControls,
  hasModifiedControls,
  isEvaluating,
  errorMessage,
  latestTurn,
  disabled,
  activeCityLeak,
  activeDenialCommitments = [],
  lastLeakNotice,
  onResolveCityLeak,
  activeLegislativeBill,
  lastLegislativeNotice,
  onResolveLegislativeBill,
  presidentTraits,
  marketMemory,
  unionTariff,
  lastBankingStressNotice,
  livePreview,
  credibility = 55,
  institutionalCapital,
  offTheRecordIntel,
  provincialQuasiCurrency,
  onResolveProvincialScrip,
  playerRole = 'bcra-president',
  ministerCrossImpact = null,
  aiBcraProfile = 'gradualista-coordinado',
  ministerModeState,
  speechTone = 'tecnico-tranquilizador',
  onSpeechToneChange,
  customDeclaration = '',
  onCustomDeclarationChange,
  currentSnapshot,
  onResolveCabinetSummit,
  onResolvePresidentialPressure,
}: PodiumPanelProps) {
  const [optionalExpanded, setOptionalExpanded] = useState(false);
  const [crossDetailExpanded, setCrossDetailExpanded] = useState(false);
  const isMinister = playerRole === 'economy-minister';
  const activeStatementTemplates = isMinister ? MINISTER_STATEMENT_TEMPLATES : STATEMENT_TEMPLATES;

  // Collapse back down automatically after a turn clears the statement in optional mode
  useEffect(() => {
    if (communicationRequirement.level === 'optional' && statement.length === 0) {
      setOptionalExpanded(false);
    }
  }, [communicationRequirement.level, latestTurn?.month, statement.length]);

  const severity = getSeverityMeta(currentShock.severity);
  const trimmedLen = statement.trim().length;
  const charsLeft = 300 - statement.length;
  const isComposerVisible =
    communicationRequirement.level !== 'optional' || optionalExpanded || statement.length > 0;
  const isBlockedByRequiredStatement =
    communicationRequirement.level === 'required' && trimmedLen < communicationRequirement.minChars;

  const badgeStyle =
    communicationRequirement.level === 'required'
      ? 'bg-red-500/15 border-red-500/50 text-red-300'
      : communicationRequirement.level === 'recommended'
        ? 'bg-amber-500/15 border-amber-500/50 text-amber-300'
        : 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300';

  return (
    <aside
      aria-label={
        isMinister
          ? 'El Atril (Palacio de Hacienda): Impuestos, Tarifas, Gobernadores y Empleo'
          : 'El Atril (BCRA): Moneda, Bancos, Dólar y Forward Guidance'
      }
      data-testid="podium-panel"
      data-role={playerRole}
      className="bg-[#111621] border border-[#222B3B] rounded-lg flex flex-col"
    >
      <div className="px-4 py-2.5 border-b border-[#1E2636] flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5">
        <h2 className="font-display text-sm font-semibold text-slate-100 whitespace-nowrap">
          {isMinister ? 'El Atril · Palacio de Hacienda' : 'El Atril · Reconquista 266'}
        </h2>
        <span
          data-testid="podium-role-subtitle"
          className={`text-[10px] font-mono whitespace-nowrap shrink-0 ${
            isMinister ? 'text-emerald-300' : 'text-sky-300'
          }`}
        >
          {isMinister ? 'Impuestos, Tarifas y Empleo' : 'Moneda, Bancos y Dólar'}
        </span>
      </div>

      <div className="p-3.5 space-y-3.5 flex-1 flex flex-col">
        {/* Minister Mode: Unified El Atril (Comunicado Oficial / Conferencia de Prensa + Tono + Declaración) at TOP alongside Off the Record */}
        {isMinister && (
          <section
            data-testid="minister-top-podium-card"
            aria-label="Comunicado Oficial y Conferencia de Prensa (El Atril)"
            className="p-2.5 rounded-md bg-[#0B1018] border border-emerald-500/35 space-y-2.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <MacroTooltip tooltipKey="boardStatement" preferredPlacement="left">
                <label
                  htmlFor="board-statement"
                  className="text-xs font-semibold text-slate-100 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Mic className="w-3.5 h-3.5 text-emerald-400 shrink-0" aria-hidden="true" />
                  <span>Comunicado / Conferencia</span>
                </label>
              </MacroTooltip>
              <span
                data-testid="comm-status-badge"
                data-comm-level={communicationRequirement.level}
                className={`inline-flex items-center px-2 py-0.5 rounded-xs border text-[10px] font-mono font-semibold whitespace-nowrap ${badgeStyle}`}
              >
                {communicationRequirement.badgeLabel}
              </span>
            </div>

            {/* Quick Press Conference Toggle Button + Quick Statement Selector */}
            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={disabled || isEvaluating}
                  onClick={() => {
                    if (communicationRequirement.level === 'optional') {
                      if (isComposerVisible) {
                        onStatementChange('');
                        setOptionalExpanded(false);
                      } else {
                        setOptionalExpanded(true);
                      }
                    }
                  }}
                  data-testid="expand-optional-statement"
                  className={`flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded border text-[11px] font-semibold transition-colors cursor-pointer disabled:opacity-45 ${
                    isComposerVisible
                      ? 'bg-emerald-500/15 border-emerald-400/50 text-emerald-200'
                      : 'bg-[#121926] hover:bg-[#192336] border-[#2C3950] hover:border-emerald-500/50 text-slate-200'
                  }`}
                >
                  {isComposerVisible ? (
                    <>
                      <ChevronUp className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>
                        {communicationRequirement.level === 'optional'
                          ? 'Ocultar Conferencia de Prensa'
                          : 'Conferencia de Prensa Abierta'}
                      </span>
                    </>
                  ) : (
                    <>
                      <Plus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>Abrir Conferencia de Prensa (El Atril)</span>
                    </>
                  )}
                </button>
              </div>

              <div className="space-y-1">
                <div className="text-[9.5px] font-mono uppercase tracking-wider text-slate-400">
                  Selector rápido de comunicado:
                </div>
                <div className="flex flex-wrap gap-1">
                  {activeStatementTemplates.map((tpl) => {
                    const isSelected = statement.trim() === tpl.text.trim();
                    return (
                      <button
                        key={tpl.label}
                        type="button"
                        disabled={disabled || isEvaluating}
                        onClick={() => {
                          onStatementChange(tpl.text);
                          setOptionalExpanded(true);
                        }}
                        className={`px-2 py-1 rounded border text-[10px] transition-colors cursor-pointer text-left ${
                          isSelected
                            ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200 font-semibold'
                            : 'bg-[#131A26] hover:bg-[#1B2538] border-[#263246] hover:border-emerald-500/50 text-slate-300'
                        }`}
                      >
                        {tpl.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Speech Tone + Custom Declaration */}
            {onSpeechToneChange && (
              <div
                data-testid="minister-speech-controls"
                className="p-2 rounded bg-[#080C13] border border-[#1E283A] space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                  <span className="text-emerald-300 font-semibold uppercase tracking-wide">
                    Tono del Mensaje
                  </span>
                  <span className="text-slate-400">Bonistas · CGT · Congreso</span>
                </div>
                <div className="grid grid-cols-3 gap-1">
                  {MINISTER_SPEECH_TONE_LIST.map((toneSpec) => {
                    const active = speechTone === toneSpec.id;
                    return (
                      <button
                        key={toneSpec.id}
                        type="button"
                        disabled={disabled || isEvaluating}
                        data-testid={`minister-tone-${toneSpec.id}`}
                        aria-pressed={active}
                        onClick={() => onSpeechToneChange(toneSpec.id)}
                        title={toneSpec.reactionBias}
                        className={`px-1.5 py-1 rounded border text-[10px] font-medium transition-colors cursor-pointer truncate ${
                          active
                            ? 'bg-emerald-500/20 border-emerald-400 text-emerald-100 font-semibold'
                            : 'bg-[#121824] border-[#253045] text-slate-300 hover:border-slate-500'
                        }`}
                      >
                        {toneSpec.shortLabel}
                      </button>
                    );
                  })}
                </div>
                <div className="text-[9.5px] text-slate-400 leading-snug">
                  {MINISTER_SPEECH_TONE_LIST.find((t) => t.id === speechTone)?.reactionBias}
                </div>
                {onCustomDeclarationChange && (
                  <input
                    type="text"
                    value={customDeclaration}
                    maxLength={180}
                    disabled={disabled || isEvaluating}
                    data-testid="minister-custom-declaration-input"
                    onChange={(e) => onCustomDeclarationChange(e.target.value.slice(0, 180))}
                    placeholder="Declaración personalizada opcional (ancla, salarios, provincias...)"
                    className="w-full rounded bg-[#0A0E16] border border-[#263246] focus:border-emerald-400 focus:outline-none px-2.5 py-1.5 text-[11px] text-slate-100 placeholder:text-slate-500"
                  />
                )}
              </div>
            )}

            {/* Expanded Composer inside Top Atril Card */}
            {isComposerVisible && (
              <div className="space-y-2 pt-1 border-t border-[#1C2638]">
                {communicationRequirement.level !== 'optional' && (
                  <div
                    data-testid="comm-reason-box"
                    className={`px-2.5 py-1.5 rounded border text-[11px] leading-snug ${
                      communicationRequirement.level === 'required'
                        ? 'bg-red-950/35 border-red-800/60 text-red-200'
                        : 'bg-amber-950/35 border-amber-700/50 text-amber-200'
                    }`}
                  >
                    <div>
                      <span className="font-semibold">Motivo: </span>
                      {communicationRequirement.primaryReason}
                    </div>
                    {communicationRequirement.level === 'recommended' && (
                      <div className="text-[10px] text-amber-300/85 mt-0.5">
                        Avanzar en silencio penaliza -4 pts de credibilidad por incertidumbre en la City.
                      </div>
                    )}
                  </div>
                )}

                {communicationRequirement.level === 'required' && pressQuestion && (
                  <div
                    data-testid="press-room-question"
                    data-metric-key={pressQuestion.metricKey}
                    className="p-2.5 rounded-md bg-[#160F17] border border-red-500/45 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                      <span className="inline-flex items-center gap-1.5 text-red-400 font-semibold uppercase tracking-wider">
                        <Mic className="w-3 h-3 shrink-0" aria-hidden="true" />
                        <span>Sala de Prensa</span>
                      </span>
                      <span className="text-amber-300 font-medium truncate">
                        {pressQuestion.topicLabel}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-300">
                      <span className="font-semibold text-slate-100">{pressQuestion.journalist}</span>
                      <span className="text-slate-500"> · {pressQuestion.outlet}</span>
                    </div>
                    <p className="text-xs text-slate-100 italic leading-snug">
                      “{pressQuestion.question}”
                    </p>
                  </div>
                )}

                <textarea
                  id="board-statement"
                  rows={3}
                  maxLength={300}
                  disabled={disabled || isEvaluating}
                  value={statement}
                  onChange={(e) => onStatementChange(e.target.value.slice(0, 300))}
                  placeholder={
                    communicationRequirement.level === 'required'
                      ? 'Responde directamente a la Sala de Prensa (mín. 20 caracteres) detallando tu plan.'
                      : 'Redacta el comunicado oficial de Hacienda o elegí un selector rápido arriba.'
                  }
                  className="w-full rounded-md bg-[#080B10] border border-[#283347] focus:border-emerald-400 focus:outline-none px-2.5 py-2 text-xs text-slate-100 placeholder:text-slate-500 leading-relaxed resize-none"
                />

                <div className="flex items-center justify-between text-[10px] font-mono tabular-nums">
                  {isBlockedByRequiredStatement ? (
                    <span className="text-red-400">
                      Faltan {communicationRequirement.minChars - trimmedLen} caracteres (mín.{' '}
                      {communicationRequirement.minChars})
                    </span>
                  ) : (
                    <span className="text-slate-500">
                      {trimmedLen > 0
                        ? 'Se evaluará coherencia discursiva con Gemini'
                        : 'Sin discurso (turno rápido)'}
                    </span>
                  )}
                  <span className={charsLeft < 30 ? 'text-amber-400' : 'text-slate-400'}>
                    {statement.length} / 300
                  </span>
                </div>
              </div>
            )}

            {errorMessage && (
              <div
                role="alert"
                className="p-2 rounded-md bg-red-950/50 border border-red-800/70 text-xs text-red-200 flex items-start gap-2"
              >
                <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{errorMessage}</span>
              </div>
            )}
          </section>
        )}

        {/* Etapa 7: Temple Presidencial, Cuasi-monedas Provinciales y Red Off the Record */}
        <OffTheRecordIntelPanel
          institutionalCapital={institutionalCapital}
          offTheRecordIntel={offTheRecordIntel}
          provincialQuasiCurrency={provincialQuasiCurrency}
          credibility={credibility}
          disabled={disabled || isEvaluating}
          onResolveProvincialScrip={onResolveProvincialScrip}
          playerRole={playerRole}
        />

        {/* 0. Off-the-Record Press Leak ("Filtración en la City") */}
        {activeCityLeak && activeCityLeak.status === 'pending' && onResolveCityLeak && (
          <section
            aria-label="Filtración en la City (Off the Record)"
            data-testid="city-leak-card"
            data-leak-type={activeCityLeak.type}
            className="p-3 rounded-md bg-amber-950/40 border border-amber-500/65 space-y-2"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <Newspaper className="w-3.5 h-3.5 text-amber-400 shrink-0" aria-hidden="true" />
                <MacroTooltip tooltipKey="cityLeak" preferredPlacement="left">
                  <span className="text-[11px] font-mono font-bold uppercase tracking-wide text-amber-300 whitespace-nowrap">
                    Filtración en la City
                  </span>
                </MacroTooltip>
              </div>
              <span className="text-[10px] font-mono text-red-300 font-semibold whitespace-nowrap shrink-0">
                Off the Record
              </span>
            </div>

            <div className="space-y-1">
              <h3 className="text-xs font-semibold text-slate-100 leading-snug">
                {activeCityLeak.headline}
              </h3>
              <p className="text-[11px] text-amber-100/95 italic leading-snug">
                “{activeCityLeak.rumorQuote}”
              </p>
            </div>

            <div className="px-2 py-1.5 rounded bg-[#141016]/90 border border-amber-500/25 text-[10px] space-y-0.5">
              <div className="text-red-300 font-mono">
                <span className="text-slate-400 font-sans">Si guardás silencio: </span>
                {activeCityLeak.silenceCostSummary}
              </div>
              <div className="text-sky-300 leading-snug">
                <span className="text-slate-400">Si desmentís (2 turnos): </span>
                {activeCityLeak.denialRuleSummary} (-15 Cred. si te contradecís)
              </div>
            </div>

            <div className="grid grid-cols-2 gap-1.5 pt-0.5">
              <button
                type="button"
                disabled={disabled || isEvaluating}
                data-testid="city-leak-deny-btn"
                onClick={() => onResolveCityLeak('deny')}
                className="inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded bg-sky-600 hover:bg-sky-500 text-white text-[11px] font-semibold transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
              >
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Desmentir oficialmente</span>
              </button>
              <button
                type="button"
                disabled={disabled || isEvaluating}
                data-testid="city-leak-silence-btn"
                onClick={() => onResolveCityLeak('silence')}
                className="inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded bg-[#171E2C] hover:bg-[#222D42] border border-amber-500/50 text-amber-200 text-[11px] font-semibold transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
              >
                <ShieldAlert className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Guardar silencio</span>
              </button>
            </div>
          </section>
        )}

        {/* Active 2-Turn Denial Commitments Tracker */}
        {activeDenialCommitments.length > 0 && (
          <section
            aria-label="Compromisos vigentes por desmentidas oficiales"
            data-testid="denial-commitments-strip"
            className="p-2.5 rounded-md bg-sky-950/35 border border-sky-500/45 space-y-1.5"
          >
            <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
              <span className="inline-flex items-center gap-1 text-sky-300 font-semibold uppercase tracking-wider">
                <ShieldCheck className="w-3 h-3 shrink-0" aria-hidden="true" />
                <span>Compromiso ante la City</span>
              </span>
              <span className="text-red-300 shrink-0">-15 Cred. por inconsistencia</span>
            </div>
            {activeDenialCommitments.map((c) => (
              <div
                key={c.id}
                className="text-[11px] text-sky-100/95 leading-snug flex items-start justify-between gap-2"
              >
                <span>{c.ruleSummary}</span>
                <span className="font-mono text-[10px] text-sky-300 whitespace-nowrap shrink-0">
                  {c.remainingTurns} {c.remainingTurns === 1 ? 'turno' : 'turnos'}
                </span>
              </div>
            ))}
          </section>
        )}

        {/* Latest Press Leak Resolution / Inconsistency Notice */}
        {lastLeakNotice && (!activeCityLeak || activeCityLeak.status !== 'pending') && (
          <section
            aria-label="Resolución de filtración de prensa"
            data-testid="city-leak-notice"
            className={`p-2.5 rounded-md border text-[11px] leading-snug ${
              lastLeakNotice.includes('INCONSISTENCIA')
                ? 'bg-red-950/50 border-red-500/65 text-red-100'
                : 'bg-[#0E131D] border-amber-500/40 text-amber-100'
            }`}
          >
            {lastLeakNotice}
          </section>
        )}

        {/* 0b. Legislative Agenda & BCRA Charter Defense */}
        {activeLegislativeBill && activeLegislativeBill.status === 'pending' && onResolveLegislativeBill && (
          <section
            aria-label="Agenda Legislativa y Defensa de la Carta Orgánica"
            data-testid="legislative-agenda-card"
            data-bill-type={activeLegislativeBill.type}
            className="p-3 rounded-md bg-[#111524] border border-sky-500/60 space-y-2"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <Scale className="w-3.5 h-3.5 text-sky-400 shrink-0" aria-hidden="true" />
                <MacroTooltip tooltipKey="legislativeDefense" preferredPlacement="left">
                  <span className="text-[11px] font-mono font-bold uppercase tracking-wide text-sky-300 whitespace-nowrap">
                    Agenda Legislativa
                  </span>
                </MacroTooltip>
              </div>
              <span className="text-[10px] font-mono text-amber-300 font-semibold whitespace-nowrap shrink-0">
                Carta Orgánica
              </span>
            </div>

            <div className="space-y-1">
              <div className="text-[10px] font-mono text-slate-400">
                {activeLegislativeBill.sponsorLabel}
              </div>
              <h3 className="text-xs font-semibold text-slate-100 leading-snug">
                {activeLegislativeBill.title}
              </h3>
              <p className="text-[11px] text-slate-300 leading-snug">
                {activeLegislativeBill.description}
              </p>
            </div>

            <div className="px-2 py-1.5 rounded bg-[#0B0E14] border border-red-500/35 text-[10px] font-mono text-red-300">
              Si avanza sin defensa: {activeLegislativeBill.impactIfEnactedSummary}
            </div>

            <div className="grid grid-cols-1 gap-1.5 pt-0.5">
              <button
                type="button"
                disabled={disabled || isEvaluating}
                data-testid="legislative-negotiate-btn"
                onClick={() => onResolveLegislativeBill('negotiate-chambers')}
                className="inline-flex items-center justify-between gap-2 px-2.5 py-1.5 rounded bg-sky-600 hover:bg-sky-500 text-white text-[11px] font-semibold transition-colors cursor-pointer disabled:opacity-50 text-left"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Handshake className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Negociar respaldo con Cámaras, Bancos y Bloques Federales</span>
                </span>
                <span className="font-mono text-[10px] text-sky-100 shrink-0">+4 Cred</span>
              </button>
              <button
                type="button"
                disabled={disabled || isEvaluating}
                data-testid="legislative-technical-btn"
                onClick={() => onResolveLegislativeBill('technical-pronouncement')}
                className="inline-flex items-center justify-between gap-2 px-2.5 py-1.5 rounded bg-[#171E2C] hover:bg-[#222D42] border border-emerald-500/50 text-emerald-200 text-[11px] font-semibold transition-colors cursor-pointer disabled:opacity-50 text-left"
              >
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Pronunciamiento técnico de autarquía</span>
                </span>
                <span className="font-mono text-[10px] text-emerald-300 shrink-0">+5 Cred</span>
              </button>
              <button
                type="button"
                disabled={disabled || isEvaluating}
                data-testid="legislative-compromise-btn"
                onClick={() => onResolveLegislativeBill('concede-compromise')}
                className="inline-flex items-center justify-between gap-2 px-2.5 py-1.5 rounded bg-[#171E2C] hover:bg-[#222D42] border border-amber-500/45 text-amber-200 text-[11px] font-medium transition-colors cursor-pointer disabled:opacity-50 text-left"
              >
                <span>Acuerdo político acotado (+6 Economía, -3 Cred.)</span>
              </button>
            </div>
          </section>
        )}

        {/* Latest Legislative Resolution Notice */}
        {lastLegislativeNotice && (!activeLegislativeBill || activeLegislativeBill.status !== 'pending') && (
          <section
            aria-label="Resolución de agenda legislativa"
            data-testid="legislative-notice-card"
            className={`p-2.5 rounded-md border text-[11px] leading-snug ${
              lastLegislativeNotice.includes('Sanción') || lastLegislativeNotice.includes('enacted')
                ? 'bg-red-950/45 border-red-500/60 text-red-100'
                : 'bg-[#0E131D] border-sky-500/40 text-sky-100'
            }`}
          >
            {lastLegislativeNotice}
          </section>
        )}

        {/* 1. Triángulo de Presión y Audiencias (Presiones Sectoriales) */}
        <section aria-label="Presiones Sectoriales" className="space-y-2.5">
          <div className="flex items-center justify-between text-[11px]">
            <MacroTooltip tooltipKey="sectorPressures" preferredPlacement="left">
              <h3 className="font-display text-xs font-semibold text-slate-200">
                Presiones Sectoriales
              </h3>
            </MacroTooltip>
            <span className="font-mono text-slate-500">Relación 0–100%</span>
          </div>

          <div className="p-2.5 bg-[#0E131D] border border-[#222B3B] rounded-md space-y-2.5">
            {/* Dynamic Counterpart Card: Economy Minister (BCRA mode) OR AI BCRA President (Minister mode) */}
            {isMinister ? (() => {
              const effectiveProfileId = ministerModeState?.aiBcraProfile ?? aiBcraProfile;
              const aiSpec = AI_BCRA_PROFILES[effectiveProfileId] ?? AI_BCRA_PROFILES['gradualista-coordinado'];
              const trustPct = Math.round(ministerModeState?.bcraCoordinationTrustPct ?? sectors.economyMinistry);
              return (
                <div data-testid="economy-minister-card" className="space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-[10px] font-mono text-emerald-400">
                        <Briefcase className="w-3 h-3 text-emerald-400 shrink-0" aria-hidden="true" />
                        <span>Presidente del BCRA (IA)</span>
                      </div>
                      <div
                        data-testid="ai-bcra-president-name"
                        className="text-xs font-semibold text-slate-100 truncate mt-0.5"
                      >
                        {aiSpec.name}
                      </div>
                    </div>
                    <span
                      className={`font-mono tabular-nums text-[11px] font-semibold shrink-0 ${
                        trustPct <= 25
                          ? 'text-red-400'
                          : trustPct <= 45
                            ? 'text-amber-400'
                            : 'text-emerald-400'
                      }`}
                    >
                      {trustPct}%
                      {trustPct <= 20 ? ' · TENSIÓN' : ''}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                    <span className="px-1.5 py-0.5 rounded-xs border bg-sky-950/60 border-sky-500/40 text-sky-300 truncate">
                      {aiSpec.shortLabel}
                    </span>
                    <span className="text-slate-400 truncate">
                      {ministerModeState?.aiBcraLastStanceLabel ?? 'Sincronizado'}
                    </span>
                  </div>

                  <div className="h-1.5 w-full bg-[#1C2434] rounded-xs overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 ${
                        trustPct <= 25 ? 'bg-red-500' : trustPct <= 45 ? 'bg-amber-500' : 'bg-emerald-500'
                      }`}
                      style={{ width: `${Math.min(100, Math.max(0, trustPct))}%` }}
                    />
                  </div>

                  <p className="text-[11px] text-slate-400 leading-snug">
                    {ministerModeState?.aiBcraLastActionSummary ?? sectorMessages.economyMinistry}
                  </p>
                </div>
              );
            })() : (
              <div data-testid="economy-minister-card" className="space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-[10px] font-mono text-slate-400">
                      <Briefcase className="w-3 h-3 text-amber-400 shrink-0" aria-hidden="true" />
                      <MacroTooltip tooltipKey="economyMinister" preferredPlacement="left">
                        <span>Ministro de Economía</span>
                      </MacroTooltip>
                    </div>
                    <div
                      data-testid="economy-minister-name"
                      className="text-xs font-semibold text-slate-100 truncate mt-0.5"
                    >
                      {minister?.name ?? 'Titular de Hacienda'}
                    </div>
                  </div>
                  <span
                    className={`font-mono tabular-nums text-[11px] font-semibold shrink-0 ${
                      sectors.economyMinistry <= 15
                        ? 'text-red-400'
                        : sectors.economyMinistry <= 40
                          ? 'text-amber-400'
                          : 'text-emerald-400'
                    }`}
                  >
                    {sectors.economyMinistry}%
                    {sectors.economyMinistry <= 0
                      ? ' · CRISIS'
                      : sectors.economyMinistry < 15
                        ? ' · RUPTURA'
                        : ''}
                  </span>
                </div>

                {minister && (
                  <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        data-testid="economy-minister-profile"
                        className={`px-1.5 py-0.5 rounded-xs border truncate ${
                          minister.profile === 'orthodox-fiscal'
                            ? 'bg-sky-950/60 border-sky-500/40 text-sky-300'
                            : minister.profile === 'pro-consumption'
                              ? 'bg-amber-950/55 border-amber-500/40 text-amber-300'
                              : 'bg-slate-800/80 border-slate-600/60 text-slate-200'
                        }`}
                      >
                        {minister.profileLabel}
                      </span>
                      {minister.partyAffiliation && (
                        <span
                          data-testid="economy-minister-party"
                          className="text-slate-300 font-semibold shrink-0"
                        >
                          {POLITICAL_PARTY_CATALOG[minister.partyAffiliation].shortName}
                        </span>
                      )}
                    </div>
                    <span className="text-slate-500 tabular-nums shrink-0">
                      {minister.lowAlignmentStreak >= 1
                        ? '⚠ Riesgo de recambio'
                        : minister.profile === 'pragmatic-emergency'
                          ? `Gestión: ${minister.monthsInOffice}/6 m`
                          : `En funciones: ${minister.monthsInOffice} m`}
                    </span>
                  </div>
                )}

                <div className="h-1.5 w-full bg-[#1C2434] rounded-xs overflow-hidden">
                  <div
                    className={`h-full transition-all duration-300 ${
                      sectors.economyMinistry <= 15
                        ? 'bg-red-500'
                        : sectors.economyMinistry <= 40
                          ? 'bg-amber-500'
                          : 'bg-emerald-500'
                    }`}
                    style={{ width: `${sectors.economyMinistry}%` }}
                  />
                </div>

                {minister && (() => {
                  const synergy = evaluateMinisterPresidentSynergy(minister, presidentArchetype);
                  return (
                    <div className="space-y-1 text-[10px] text-slate-400 leading-snug">
                      {minister.specialty && (
                        <div className="text-sky-300/90 font-mono truncate">
                          {minister.specialty}
                        </div>
                      )}
                      <div
                        data-testid="minister-president-synergy"
                        title={synergy.summary}
                        className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-xs border font-mono text-[9.5px] ${
                          synergy.tone === 'synergy'
                            ? 'bg-emerald-950/50 border-emerald-500/40 text-emerald-300'
                            : synergy.tone === 'tension'
                              ? 'bg-red-950/45 border-red-500/40 text-red-300'
                              : 'bg-slate-900/70 border-slate-700/60 text-slate-300'
                        }`}
                      >
                        <span>{synergy.label}</span>
                      </div>
                      <p>
                        <span className="text-slate-300 font-medium">Agenda: </span>
                        {minister.mandateSummary}
                      </p>
                    </div>
                  );
                })()}

                <p className="text-[11px] text-slate-400 leading-snug">
                  {sectors.economyMinistry <= 0 ? (
                    <span className="text-red-300 font-medium">
                      Ruptura política: el Ejecutivo impulsa reformar la Carta Orgánica y exige tu renuncia.
                    </span>
                  ) : (
                    sectorMessages.economyMinistry
                  )}
                </p>
              </div>
            )}
            <div className="border-t border-[#1A2230]" />
            <SectorRow
              name={
                isMinister
                  ? 'Bonistas, Bancos y Tesorería Local'
                  : 'Asociación de Bancos (ADEBA/ABA)'
              }
              value={sectors.banks}
              message={sectorMessages.banks}
              crisisWarning={
                isMinister
                  ? 'Fuga en licitaciones del Tesoro: bancos rechazan renovar LECAPs y exigen tasas explosivas.'
                  : 'Pánico bancario activo: retiros acelerados de depósitos y corrida hacia el dólar financiero.'
              }
            />
            <div className="border-t border-[#1A2230]" />
            <SectorRow
              name={
                isMinister
                  ? 'Agro, Industria y Cámaras Productivas'
                  : 'Sector Exportador (Agro y Energía)'
              }
              value={sectors.exporters}
              message={sectorMessages.exporters}
              crisisWarning={
                isMinister
                  ? 'Paro agroindustrial y caída de recaudación: el sector frena exportaciones por presión tributaria.'
                  : 'Cese de liquidación: el complejo exportador retiene divisas y seca la oferta oficial.'
              }
            />
          </div>
        </section>

        {/* 1a. National Congress Political Parties Balance */}
        {congress && (
          <section
            aria-label="Congreso Nacional y Partidos Políticos"
            data-testid="congress-parties-panel"
            className="space-y-2"
          >
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <MacroTooltip tooltipKey="politicalParties" preferredPlacement="left">
                <h3 className="font-display text-xs font-semibold text-slate-200">
                  Congreso Nacional · Bloques
                </h3>
              </MacroTooltip>
              <span
                data-testid="congress-governing-support"
                className={`font-mono tabular-nums text-[11px] font-semibold ${
                  congress.governingSupportPct >= 50
                    ? 'text-emerald-400'
                    : congress.governingSupportPct >= 35
                      ? 'text-amber-300'
                      : 'text-red-400'
                }`}
              >
                Respaldo {congress.governingSupportPct}%
              </span>
            </div>

            <div className="p-2.5 bg-[#0E131D] border border-[#222B3B] rounded-md space-y-2">
              <div className="flex items-center justify-between gap-2 text-[10px] font-mono text-slate-400">
                <span className="text-slate-300 leading-snug">{congress.summary}</span>
                <span className="shrink-0 tabular-nums">100%</span>
              </div>

              {/* Seat Share Distribution Strip */}
              <div className="h-1.5 w-full rounded-xs overflow-hidden flex bg-[#1C2434]">
                {congress.parties.map((party) => {
                  const color =
                    party.id === 'lla'
                      ? 'bg-violet-500'
                      : party.id === 'pro'
                        ? 'bg-amber-400'
                        : party.id === 'ucr-federal'
                          ? 'bg-rose-400'
                          : 'bg-sky-500';
                  return (
                    <div
                      key={party.id}
                      style={{ width: `${party.seatSharePct}%` }}
                      className={`h-full ${color}`}
                      title={`${party.name}: ${party.seatSharePct}%`}
                    />
                  );
                })}
              </div>

              <div className="space-y-1.5">
                {congress.parties.map((party) => {
                  const roleLabel =
                    party.role === 'oficialismo'
                      ? 'Oficialismo'
                      : party.role === 'aliado'
                        ? 'Aliado'
                        : party.role === 'dialoguista'
                          ? 'Dialoguista'
                          : 'Oposición';
                  const roleTone =
                    party.role === 'oficialismo'
                      ? 'text-violet-300'
                      : party.role === 'aliado'
                        ? 'text-emerald-300'
                        : party.role === 'dialoguista'
                          ? 'text-amber-300'
                          : 'text-red-300';
                  return (
                    <div
                      key={party.id}
                      data-testid={`congress-party-${party.id}`}
                      className="pt-1.5 border-t border-[#1A2230] first:pt-0 first:border-t-0 space-y-0.5"
                    >
                      <div className="flex items-center justify-between gap-2 text-[10.5px]">
                        <span className="font-medium text-slate-200 truncate">{party.name}</span>
                        <span className="font-mono tabular-nums shrink-0 text-slate-300">
                          <span className={roleTone}>{roleLabel}</span>
                          {' · '}
                          <strong className="text-slate-100">{party.seatSharePct}%</strong>
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-400 leading-snug">
                        {party.reactionSummary}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* Dinámica de Gabinete: Imagen Presidencial, Luna de Miel, Presión de Casa Rosada y Mesa Chica */}
        {currentSnapshot && (
          <CabinetSummitCard
            current={currentSnapshot}
            onResolveCabinetSummit={onResolveCabinetSummit}
            onResolvePresidentialPressure={onResolvePresidentialPressure}
            disabled={disabled}
          />
        )}

        {/* 1a-bis. Frente Sindical (Paritarias CGT/CTA) y Tarifas Públicas */}
        {unionTariff && (
          <section
            aria-label="Frente Sindical y Tarifas Públicas"
            data-testid="union-tariff-panel"
            className="space-y-2"
          >
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <h3 className="inline-flex items-center gap-1 font-display text-xs font-semibold text-slate-200">
                <Scale className="w-3.5 h-3.5 text-amber-400 shrink-0" aria-hidden="true" />
                <span>Frente Sindical y Tarifas</span>
              </h3>
              <span
                data-testid="union-paritaria-badge"
                className={`font-mono text-[10px] px-1.5 py-0.5 rounded border ${
                  unionTariff.wageFrequency === 'monthly'
                    ? 'bg-red-950/50 border-red-500/50 text-red-300'
                    : unionTariff.wageFrequency === 'bimonthly'
                      ? 'bg-amber-950/50 border-amber-500/50 text-amber-300'
                      : 'bg-emerald-950/40 border-emerald-500/40 text-emerald-300'
                }`}
              >
                Paritarias:{' '}
                {unionTariff.wageFrequency === 'monthly'
                  ? 'Mensual'
                  : unionTariff.wageFrequency === 'bimonthly'
                    ? 'Bimestral'
                    : 'Trimestral'}
                {unionTariff.wageInertiaPp > 0
                  ? ` (+${formatNumber(unionTariff.wageInertiaPp, 2)} pp)`
                  : ''}
              </span>
            </div>

            <div className="p-2.5 bg-[#0E131D] border border-[#222B3B] rounded-md space-y-2">
              <div className="grid grid-cols-3 gap-1.5 text-[10px] font-mono tabular-nums">
                <div className="px-2 py-1.5 rounded bg-[#131A27] border border-[#1E2636]">
                  <span className="block font-sans text-[9.5px] text-slate-400">Salario Real</span>
                  <span
                    data-testid="union-real-wage"
                    className={`text-xs font-semibold ${
                      unionTariff.realWageIndex >= 98
                        ? 'text-emerald-400'
                        : unionTariff.realWageIndex >= 88
                          ? 'text-amber-300'
                          : 'text-red-400'
                    }`}
                  >
                    {formatNumber(unionTariff.realWageIndex, 1)}
                  </span>
                </div>
                <div className="px-2 py-1.5 rounded bg-[#131A27] border border-[#1E2636]">
                  <span className="block font-sans text-[9.5px] text-slate-400">Tarifas Cub.</span>
                  <span
                    data-testid="union-tariff-coverage"
                    className={`text-xs font-semibold ${
                      unionTariff.tariffCostCoveragePct >= 80
                        ? 'text-emerald-400'
                        : unionTariff.tariffCostCoveragePct >= 55
                          ? 'text-amber-300'
                          : 'text-red-400'
                    }`}
                  >
                    {Math.round(unionTariff.tariffCostCoveragePct)}%
                  </span>
                </div>
                <div className="px-2 py-1.5 rounded bg-[#131A27] border border-[#1E2636]">
                  <span className="block font-sans text-[9.5px] text-slate-400">Subsidios/mes</span>
                  <span
                    data-testid="union-subsidies-trn"
                    className={`text-xs font-semibold ${
                      unionTariff.monthlySubsidyCostTrn <= 0.3
                        ? 'text-emerald-400'
                        : unionTariff.monthlySubsidyCostTrn <= 0.75
                          ? 'text-amber-300'
                          : 'text-red-400'
                    }`}
                  >
                    ${formatNumber(unionTariff.monthlySubsidyCostTrn, 2)} B
                  </span>
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10px]">
                  <span className="text-slate-400">Tensión CGT / CTA</span>
                  <span
                    className={`font-mono font-semibold tabular-nums ${
                      unionTariff.unionTension >= 70
                        ? 'text-red-400'
                        : unionTariff.unionTension >= 45
                          ? 'text-amber-300'
                          : 'text-emerald-400'
                    }`}
                  >
                    {Math.round(unionTariff.unionTension)}%
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-[#1B2230] overflow-hidden">
                  <div
                    className={`h-full transition-all ${
                      unionTariff.unionTension >= 70
                        ? 'bg-red-500'
                        : unionTariff.unionTension >= 45
                          ? 'bg-amber-400'
                          : 'bg-emerald-500'
                    }`}
                    style={{ width: `${Math.min(100, Math.max(0, Math.round(unionTariff.unionTension)))}%` }}
                  />
                </div>
              </div>

              {unionTariff.lastNotice && (
                <p className="text-[10.5px] text-slate-300 leading-snug pt-1 border-t border-[#1A2230]">
                  {unionTariff.lastNotice}
                </p>
              )}

              {lastBankingStressNotice && (
                <p
                  data-testid="banking-stress-notice"
                  className="text-[10.5px] text-amber-200 leading-snug pt-1 border-t border-[#1A2230]"
                >
                  {lastBankingStressNotice}
                </p>
              )}
            </div>
          </section>
        )}

        {/* 1b. Dynamic President Trait Tree & Market Credibility Memory */}
        {presidentTraits && (
          <section
            aria-label="Árbol de Rasgos Dinámico del Presidente"
            data-testid="president-traits-panel"
            className="space-y-2"
          >
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <MacroTooltip tooltipKey="presidentTraits" preferredPlacement="left">
                <h3 className="inline-flex items-center gap-1 font-display text-xs font-semibold text-slate-200">
                  <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" aria-hidden="true" />
                  <span>Rasgos Dinámicos</span>
                </h3>
              </MacroTooltip>
              <span className="font-mono text-[10.5px] text-amber-300 truncate">
                {presidentTraits.summaryLabel}
              </span>
            </div>

            <div className="p-2.5 bg-[#0E131D] border border-[#222B3B] rounded-md space-y-2">
              {presidentTraits.traits.map((trait) => {
                const pct = Math.min(100, Math.round((trait.progressTurns / trait.nextLevelTurns) * 100));
                const levelTone =
                  trait.level === 2
                    ? 'text-amber-300 border-amber-500/50 bg-amber-950/40'
                    : trait.level === 1
                      ? 'text-emerald-300 border-emerald-500/50 bg-emerald-950/35'
                      : 'text-slate-400 border-[#283347] bg-[#141A26]';
                const barFill =
                  trait.tone === 'cyan'
                    ? 'bg-sky-500'
                    : trait.tone === 'emerald'
                      ? 'bg-emerald-500'
                      : trait.tone === 'violet'
                        ? 'bg-violet-500'
                        : 'bg-amber-500';
                return (
                  <div
                    key={trait.id}
                    data-testid={`trait-row-${trait.id}`}
                    data-trait-level={trait.level}
                    className="space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2 text-[10.5px]">
                      <span className="font-medium text-slate-200 truncate">{trait.name}</span>
                      <div className="flex items-center gap-1.5 shrink-0 font-mono tabular-nums">
                        <span className="text-[10px] text-slate-400">
                          {trait.progressTurns}/{trait.nextLevelTurns}t
                        </span>
                        <span className={`px-1.5 py-0.5 rounded-xs border text-[9.5px] font-semibold ${levelTone}`}>
                          {trait.level === 2 ? 'Nv.II' : trait.level === 1 ? 'Nv.I' : 'En curso'}
                        </span>
                      </div>
                    </div>
                    <div className="h-1 w-full bg-[#1C2434] rounded-xs overflow-hidden">
                      <div className={`h-full transition-all duration-300 ${barFill}`} style={{ width: `${pct}%` }} />
                    </div>
                    <div className="text-[10px] text-slate-400 leading-snug">
                      {trait.level > 0 ? (
                        <span className="text-emerald-300/95">{trait.bonusSummary}</span>
                      ) : (
                        <span>{trait.criteriaSummary}</span>
                      )}
                    </div>
                  </div>
                );
              })}

              {marketMemory && (
                <div
                  data-testid="podium-market-memory"
                  className="pt-2 border-t border-[#1A2230] text-[10px] text-slate-400 leading-snug"
                >
                  <span className="font-mono font-semibold text-slate-300">Memoria de Mercado: </span>
                  {marketMemory.summary}
                </div>
              )}
            </div>
          </section>
        )}

        {/* Cabinet Reshuffle High-Impact Notice */}
        {lastCabinetEvent && (
          <section
            aria-label="Cambio de Gabinete"
            data-testid="cabinet-change-notice"
            className="p-2.5 bg-red-950/45 border border-red-500/50 rounded-md text-[11px] text-red-100 leading-snug"
          >
            {lastCabinetEvent}
          </section>
        )}

        {/* Election Result Banner (Month 24 Legislative / Month 48 Presidential) */}
        {lastElectionOutcome && (
          <section
            aria-label="Resultado Electoral"
            data-testid="election-outcome-notice"
            className={`p-2.5 rounded-md border text-[11px] leading-snug flex items-start gap-2 ${
              lastElectionOutcome.won
                ? 'bg-emerald-950/40 border-emerald-500/45 text-emerald-100'
                : 'bg-red-950/40 border-red-500/45 text-red-100'
            }`}
          >
            <Vote
              className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${
                lastElectionOutcome.won ? 'text-emerald-400' : 'text-red-400'
              }`}
              aria-hidden="true"
            />
            <div>
              <div className="font-semibold">{lastElectionOutcome.headline}</div>
              <div className="mt-0.5 opacity-90">{lastElectionOutcome.summary}</div>
            </div>
          </section>
        )}

        {/* IMF Audit / Waiver Resolution Notice */}
        {latestImfNotice && (
          <section
            aria-label="Resultado de Misión del FMI"
            data-testid="imf-audit-notice"
            className="p-2.5 bg-[#0E131D] border border-amber-500/45 rounded-md text-[11px] text-amber-100 leading-snug"
          >
            {latestImfNotice}
          </section>
        )}

        {/* 2. Equipo Técnico Advisor Tip */}
        {advisorTip && (
          <section
            aria-label="Alerta del equipo técnico"
            className="p-2.5 bg-amber-500/10 border border-amber-500/35 rounded-md flex items-start gap-2"
          >
            <Lightbulb className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="text-[11px] text-amber-100/95 leading-snug">
              <span className="font-semibold text-amber-300">Equipo Técnico: </span>
              {advisorTip}
            </div>
          </section>
        )}

        {/* Quarterly Treasury Auction Resolution Notice */}
        {latestAuctionNotice && (
          <section
            aria-label="Resultado de licitación trimestral del Tesoro"
            className="p-2.5 bg-[#0E131D] border border-sky-500/35 rounded-md text-[11px] text-sky-200 leading-snug"
          >
            {latestAuctionNotice}
          </section>
        )}

        {/* 3. Current Month External Shock Wire */}
        <section aria-label="Cable del mes en curso" className="pt-2.5 border-t border-[#1E2636]">
          <div className="flex items-center gap-2 text-[11px] text-slate-400 mb-1.5">
            <span className="font-mono text-amber-400">Cable del mes</span>
            <span aria-hidden="true">·</span>
            <span>{currentShock.category}</span>
            <span aria-hidden="true">·</span>
            <span className={`font-medium ${severity.colorClass}`}>{severity.label}</span>
          </div>

          <div className="p-2.5 bg-[#171E2C] border border-[#253045] rounded-md">
            <h3 className="text-xs font-semibold text-slate-100 leading-snug">
              {currentShock.title}
            </h3>
            <p className="mt-1 text-[11px] text-slate-300 leading-snug">
              {currentShock.description}
            </p>

            <div className="mt-2 pt-2 border-t border-[#232D40] grid grid-cols-2 gap-x-3 gap-y-1 text-[11px] font-mono tabular-nums">
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Presión IPC</span>
                <span
                  className={
                    currentShock.inflationPressure > 0
                      ? 'text-red-400'
                      : currentShock.inflationPressure < 0
                        ? 'text-emerald-400'
                        : 'text-slate-300'
                  }
                >
                  {currentShock.inflationPressure > 0 ? '+' : ''}
                  {formatNumber(currentShock.inflationPressure, 1)} pp
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Reservas</span>
                <span
                  className={
                    currentShock.reservesImpactUsdM < 0
                      ? 'text-red-400'
                      : currentShock.reservesImpactUsdM > 0
                        ? 'text-emerald-400'
                        : 'text-slate-300'
                  }
                >
                  {currentShock.reservesImpactUsdM > 0 ? '+' : ''}
                  {formatUsdM(currentShock.reservesImpactUsdM)}
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* 4. Latest Market Reaction & Settlement Events */}
        {latestTurn && (
          <section
            aria-label="Reacción del mercado al último comunicado"
            className="pt-2.5 border-t border-[#1E2636]"
          >
            <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1">
              <span>Última reacción ({latestTurn.dateLabel})</span>
              <span className="font-mono tabular-nums">
                Cred:{' '}
                <strong
                  className={
                    latestTurn.credibilityDelta > 0
                      ? 'text-emerald-400'
                      : latestTurn.credibilityDelta < 0
                        ? 'text-red-400'
                        : 'text-slate-300'
                  }
                >
                  {latestTurn.credibilityDelta > 0
                    ? `+${latestTurn.credibilityDelta}`
                    : latestTurn.credibilityDelta}{' '}
                  pts
                </strong>
              </span>
            </div>

            <div className="p-2.5 bg-[#0E131D] border border-[#222B3B] rounded-md space-y-1.5">
              <p className="text-xs font-semibold text-amber-300 leading-snug">
                {latestTurn.marketReactionHeadline}
              </p>
              <p className="text-[11px] text-slate-300 italic leading-snug">
                {latestTurn.analystQuote}
              </p>
              {(latestTurn.rofexLossEmissionTrn > 0 ||
                latestTurn.agreementEvent ||
                latestTurn.exportDollarEvent ||
                latestTurn.leakEvent ||
                latestTurn.legislativeEvent ||
                latestTurn.fiscalPactEvent ||
                latestTurn.diplomacyEvent ||
                latestTurn.usedLocalFallback ||
                latestTurn.fastSilentTurn) && (
                <div className="pt-1.5 border-t border-[#1A2230] space-y-1 text-[11px]">
                  {latestTurn.exportDollarEvent && (
                    <div className="text-emerald-300 font-mono text-[10px]">
                      {latestTurn.exportDollarEvent}
                    </div>
                  )}
                  {latestTurn.fiscalPactEvent && (
                    <div
                      className={
                        latestTurn.fiscalPactEvent.includes('Incumplimiento')
                          ? 'text-red-300 font-medium'
                          : 'text-sky-300 font-mono text-[10px]'
                      }
                    >
                      {latestTurn.fiscalPactEvent}
                    </div>
                  )}
                  {latestTurn.diplomacyEvent && (
                    <div className="text-sky-200 font-mono text-[10px]">
                      {latestTurn.diplomacyEvent}
                    </div>
                  )}
                  {latestTurn.legislativeEvent && (
                    <div className="text-red-300 font-medium">
                      {latestTurn.legislativeEvent}
                    </div>
                  )}
                  {latestTurn.leakEvent && (
                    <div
                      className={
                        latestTurn.leakEvent.includes('INCONSISTENCIA')
                          ? 'text-red-300 font-medium'
                          : 'text-amber-200'
                      }
                    >
                      {latestTurn.leakEvent}
                    </div>
                  )}
                  {latestTurn.rofexLossEmissionTrn > 0 && (
                    <div className="text-red-300 font-mono">
                      Liquidación ROFEX: emisión súbita +${formatNumber(latestTurn.rofexLossEmissionTrn, 2)} B
                    </div>
                  )}
                  {latestTurn.agreementEvent && (
                    <div
                      className={
                        latestTurn.agreementEvent.includes('Incumplimiento')
                          ? 'text-red-300'
                          : 'text-emerald-300'
                      }
                    >
                      {latestTurn.agreementEvent}
                    </div>
                  )}
                  {latestTurn.fastSilentTurn && (
                    <div className="text-slate-400 font-mono text-[10px]">
                      Turno procesado sin comunicado oficial (cálculo rápido local)
                    </div>
                  )}
                  {latestTurn.usedLocalFallback && !latestTurn.fastSilentTurn && (
                    <div className="text-slate-400 font-mono text-[10px]">
                      Evaluación resuelta en modo contingencia local ante demora de API
                    </div>
                  )}
                </div>
              )}
            </div>
          </section>
        )}

        {/* 5. Dynamic Official Statement Composer (BCRA President Mode keeps bottom position; Minister Mode moved to top) */}
        <section className="pt-2.5 border-t border-[#1E2636] flex-1 flex flex-col justify-end">
          {!isMinister && (
            <>
              {/* Header + Dynamic Status Badge */}
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <MacroTooltip tooltipKey="boardStatement" preferredPlacement="left">
                  <label htmlFor="board-statement" className="text-xs font-medium text-slate-200 cursor-pointer">
                    Comunicado Oficial
                  </label>
                </MacroTooltip>
                <span
                  data-testid="comm-status-badge"
                  data-comm-level={communicationRequirement.level}
                  className={`inline-flex items-center px-2 py-0.5 rounded-xs border text-[10px] font-mono font-semibold whitespace-nowrap ${badgeStyle}`}
                >
                  {communicationRequirement.badgeLabel}
                </span>
              </div>

              {!isComposerVisible ? (
                /* Collapsed Optional Mode */
                <div className="space-y-2">
                  <p className="text-[11px] text-slate-400 leading-snug">
                    {communicationRequirement.primaryReason} Puedes ejecutar el mes directamente sin penalización.
                  </p>
                  <button
                    type="button"
                    disabled={disabled || isEvaluating}
                    onClick={() => setOptionalExpanded(true)}
                    data-testid="expand-optional-statement"
                    className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md border border-dashed border-[#2C3950] hover:border-emerald-500/50 bg-[#0E131D] hover:bg-[#141B29] text-[11px] font-medium text-slate-300 hover:text-emerald-300 transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Redactar comunicado opcional (para anclar expectativas)</span>
                  </button>
                </div>
              ) : (
                /* Expanded Composer (Recommended, Required, or Manually Opened Optional) */
                <div>
                  {/* Reason Callout for Recommended / Required */}
                  {communicationRequirement.level !== 'optional' ? (
                    <div
                      data-testid="comm-reason-box"
                      className={`mb-2 px-2.5 py-1.5 rounded border text-[11px] leading-snug ${
                        communicationRequirement.level === 'required'
                          ? 'bg-red-950/35 border-red-800/60 text-red-200'
                          : 'bg-amber-950/35 border-amber-700/50 text-amber-200'
                      }`}
                    >
                      <div>
                        <span className="font-semibold">Motivo: </span>
                        {communicationRequirement.primaryReason}
                      </div>
                      {communicationRequirement.level === 'recommended' && (
                        <div className="text-[10px] text-amber-300/85 mt-0.5">
                          Avanzar en silencio penaliza -4 pts de credibilidad por incertidumbre en la City.
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="mb-1.5 flex items-center justify-between text-[11px] text-slate-400">
                      <span>Comunicado opcional para anclar expectativas</span>
                      <button
                        type="button"
                        onClick={() => {
                          onStatementChange('');
                          setOptionalExpanded(false);
                        }}
                        className="inline-flex items-center gap-1 text-slate-400 hover:text-slate-200 cursor-pointer"
                      >
                        <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Ocultar</span>
                      </button>
                    </div>
                  )}

                  {/* Sala de Prensa: Direct Journalist Crisis Question when statement is REQUIRED */}
                  {communicationRequirement.level === 'required' && pressQuestion && (
                    <div
                      data-testid="press-room-question"
                      data-metric-key={pressQuestion.metricKey}
                      className="mb-2.5 p-2.5 rounded-md bg-[#160F17] border border-red-500/45 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                        <span className="inline-flex items-center gap-1.5 text-red-400 font-semibold uppercase tracking-wider">
                          <Mic className="w-3 h-3 shrink-0" aria-hidden="true" />
                          <span>Sala de Prensa</span>
                        </span>
                        <span className="text-amber-300 font-medium truncate">
                          {pressQuestion.topicLabel}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-300">
                        <span className="font-semibold text-slate-100">{pressQuestion.journalist}</span>
                        <span className="text-slate-500"> · {pressQuestion.outlet}</span>
                      </div>
                      <p className="text-xs text-slate-100 italic leading-snug">
                        “{pressQuestion.question}”
                      </p>
                    </div>
                  )}

                  <textarea
                    id="board-statement"
                    rows={3}
                    maxLength={300}
                    disabled={disabled || isEvaluating}
                    value={statement}
                    onChange={(e) => onStatementChange(e.target.value.slice(0, 300))}
                    placeholder={
                      communicationRequirement.level === 'required'
                        ? 'Responde directamente a la Sala de Prensa (mín. 20 caracteres) detallando tu plan de contención.'
                        : 'Redacta el mensaje al mercado o selecciona una plantilla rápida debajo.'
                    }
                    className="w-full rounded-md bg-[#0B0E14] border border-[#283347] focus:border-amber-400 focus:outline-none px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 leading-relaxed resize-none"
                  />

                  <div className="mt-1 flex items-center justify-between text-[10px] font-mono tabular-nums">
                    {isBlockedByRequiredStatement ? (
                      <span className="text-red-400">
                        Faltan {communicationRequirement.minChars - trimmedLen} caracteres (mín.{' '}
                        {communicationRequirement.minChars})
                      </span>
                    ) : (
                      <span className="text-slate-500">
                        {trimmedLen > 0 ? 'Se evaluará coherencia discursiva con Gemini' : 'Sin discurso (turno rápido)'}
                      </span>
                    )}
                    <span className={charsLeft < 30 ? 'text-amber-400' : 'text-slate-400'}>
                      {statement.length} / 300
                    </span>
                  </div>

                  {/* Quick-Reply Templates */}
                  <div className="mt-2 space-y-1">
                    <div className="text-[10px] font-mono text-slate-400 uppercase tracking-wide">
                      Respuestas rápidas (editables):
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {activeStatementTemplates.map((tpl) => (
                        <button
                          key={tpl.label}
                          type="button"
                          disabled={disabled || isEvaluating}
                          onClick={() => onStatementChange(tpl.text)}
                          className="px-2 py-1 rounded bg-[#171E2C] hover:bg-[#1F2A3E] border border-[#283347] hover:border-amber-500/50 text-[11px] text-slate-200 hover:text-amber-300 transition-colors cursor-pointer text-left"
                        >
                          {tpl.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {errorMessage && (
                <div
                  role="alert"
                  className="mt-2.5 p-2.5 rounded-md bg-red-950/50 border border-red-800/70 text-xs text-red-200 flex items-start gap-2"
                >
                  <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{errorMessage}</span>
                </div>
              )}
            </>
          )}

          {livePreview && (!isMinister || !ministerCrossImpact) && (
            <div
              data-testid="live-turn-math-preview"
              aria-label="Previsualización matemática al cierre del turno"
              className="mt-3 rounded-md bg-[#0B0E14] border border-[#222B3B] overflow-hidden"
            >
              <div className="px-2.5 py-2 grid grid-cols-2 gap-x-3 gap-y-1.5 font-mono tabular-nums text-[10.5px]">
                <div className="min-w-0">
                  <div className="text-[9.5px] text-slate-400 truncate">Spread real ex-ante</div>
                  <div
                    data-testid="preview-ex-ante-spread"
                    className={`font-semibold whitespace-nowrap ${
                      livePreview.exAnteRealSpreadPp >= 0 ? 'text-emerald-400' : 'text-red-400'
                    }`}
                  >
                    {livePreview.exAnteRealSpreadPp >= 0
                      ? `+${formatNumber(livePreview.exAnteRealSpreadPp, 2)}`
                      : formatNumber(livePreview.exAnteRealSpreadPp, 2)}{' '}
                    pp
                  </div>
                </div>
                <div className="min-w-0 border-l border-[#1C2434] pl-2.5">
                  <div className="text-[9.5px] text-slate-400 truncate">Emisión intereses</div>
                  <div
                    data-testid="preview-endogenous-emission"
                    className="font-semibold text-amber-300 whitespace-nowrap"
                  >
                    ${formatNumber(livePreview.endogenousEmissionTrn, 2)} B
                  </div>
                </div>
                <div className="min-w-0 pt-1.5 border-t border-[#18202E]">
                  <div className="text-[9.5px] text-slate-400 truncate">ITCRM proyectado</div>
                  <div
                    data-testid="preview-projected-itcrm"
                    className={`font-semibold whitespace-nowrap ${
                      livePreview.projectedItcrm < 80
                        ? 'text-red-400'
                        : livePreview.projectedItcrm > 120
                          ? 'text-emerald-400'
                          : 'text-slate-100'
                    }`}
                  >
                    {formatNumber(livePreview.projectedItcrm, 1)} pts
                  </div>
                </div>
                <div className="min-w-0 pt-1.5 border-t border-l border-[#18202E] pl-2.5">
                  <div className="text-[9.5px] text-slate-400 truncate">Resultado Fiscal esp.</div>
                  <div
                    data-testid="preview-expected-fiscal"
                    className={`font-semibold whitespace-nowrap ${
                      livePreview.expectedFiscalResultTrn <= 0
                        ? 'text-emerald-400'
                        : 'text-red-400'
                    }`}
                  >
                    {livePreview.expectedFiscalResultTrn <= 0
                      ? `+$${formatNumber(Math.abs(livePreview.expectedFiscalResultTrn), 2)} B`
                      : `-$${formatNumber(livePreview.expectedFiscalResultTrn, 2)} B`}
                  </div>
                </div>
              </div>

              {livePreview.riskSemaphore && (
                <div
                  data-testid="preventive-risk-semaphore"
                  data-risk-level={livePreview.riskSemaphore.level}
                  className={`px-2.5 py-1.5 border-t text-[10px] leading-snug ${
                    livePreview.riskSemaphore.level === 'red'
                      ? 'bg-red-950/35 border-red-700/45 text-red-200'
                      : livePreview.riskSemaphore.level === 'amber'
                        ? 'bg-amber-950/30 border-amber-600/40 text-amber-200'
                        : 'bg-emerald-950/20 border-[#1C2434] text-emerald-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 font-mono">
                    <span className="inline-flex items-center gap-1.5 font-semibold">
                      <span
                        className={`inline-block w-2 h-2 rounded-full shrink-0 ${
                          livePreview.riskSemaphore.level === 'red'
                            ? 'bg-red-400'
                            : livePreview.riskSemaphore.level === 'amber'
                              ? 'bg-amber-400'
                              : 'bg-emerald-400'
                        }`}
                        aria-hidden="true"
                      />
                      <span>Semáforo de Riesgo · {livePreview.riskSemaphore.label}</span>
                    </span>
                    {livePreview.riskSemaphore.warnings.length > 0 && (
                      <span className="text-[9.5px] opacity-80">
                        {livePreview.riskSemaphore.warnings.length}{' '}
                        {livePreview.riskSemaphore.warnings.length === 1 ? 'alerta' : 'alertas'}
                      </span>
                    )}
                  </div>
                  {livePreview.riskSemaphore.warnings.length > 0 ? (
                    <ul className="mt-1 space-y-0.5 text-[10px] opacity-95 list-disc pl-3.5">
                      {livePreview.riskSemaphore.warnings.map((w, idx) => (
                        <li key={idx}>{w}</li>
                      ))}
                    </ul>
                  ) : (
                    <div className="mt-0.5 text-[9.5px] text-emerald-300/85">
                      Sin inconsistencias críticas detectadas antes de cerrar el mes.
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {isMinister && ministerCrossImpact && (
            <div
              data-testid="minister-cross-impact-panel"
              aria-label="Panel de Impacto Cruzado en Vivo entre Secretarías"
              className="mt-2.5 rounded-md bg-[#0A1019] border border-emerald-500/35 overflow-hidden"
            >
              <div className="px-2.5 py-1.5 bg-[#0E1624] border-b border-[#1B2638] flex items-center justify-between gap-2">
                <span className="text-[10px] font-mono uppercase tracking-wider font-semibold text-emerald-300">
                  Impacto Cruzado en Vivo
                </span>
                <button
                  type="button"
                  onClick={() => setCrossDetailExpanded((prev) => !prev)}
                  className="text-[9.5px] font-mono text-sky-300 hover:text-sky-200 cursor-pointer"
                >
                  {crossDetailExpanded ? 'Ocultar detalle' : 'Ver 6 Secretarías'}
                </button>
              </div>

              <div className="px-2.5 py-2 grid grid-cols-2 gap-x-3 gap-y-1.5 font-mono tabular-nums text-[10px]">
                <div>
                  <div className="text-[9px] text-slate-400">Primario / Fin. (% PBI)</div>
                  <div className="font-semibold">
                    <span
                      className={
                        ministerCrossImpact.primaryBalancePctGdp >= 0
                          ? 'text-emerald-400'
                          : 'text-rose-400'
                      }
                    >
                      {ministerCrossImpact.primaryBalancePctGdp >= 0 ? '+' : ''}
                      {formatNumber(ministerCrossImpact.primaryBalancePctGdp, 2)}%
                    </span>
                    <span className="text-slate-600"> / </span>
                    <span
                      className={
                        ministerCrossImpact.financialBalancePctGdp >= 0
                          ? 'text-emerald-300'
                          : 'text-amber-300'
                      }
                    >
                      {ministerCrossImpact.financialBalancePctGdp >= 0 ? '+' : ''}
                      {formatNumber(ministerCrossImpact.financialBalancePctGdp, 2)}%
                    </span>
                  </div>
                </div>

                <div className="border-l border-[#1A2333] pl-2.5">
                  <div className="text-[9px] text-slate-400">IPC Estimado</div>
                  <div className="font-semibold text-slate-100">
                    {formatNumber(ministerCrossImpact.projectedInflationPct, 2)}%{' '}
                    <span
                      className={
                        ministerCrossImpact.inflationDeltaPp <= 0
                          ? 'text-emerald-400'
                          : 'text-rose-400'
                      }
                    >
                      ({ministerCrossImpact.inflationDeltaPp >= 0 ? '+' : ''}
                      {formatNumber(ministerCrossImpact.inflationDeltaPp, 2)}pp)
                    </span>
                  </div>
                </div>

                <div className="pt-1 border-t border-[#18202E]">
                  <div className="text-[9px] text-slate-400">Actividad Económica</div>
                  <div className="font-semibold text-slate-100">
                    {formatNumber(ministerCrossImpact.projectedActivityPts, 1)} pts{' '}
                    <span
                      className={
                        ministerCrossImpact.activityDeltaPts >= 0
                          ? 'text-emerald-400'
                          : 'text-amber-300'
                      }
                    >
                      ({ministerCrossImpact.activityDeltaPts >= 0 ? '+' : ''}
                      {formatNumber(ministerCrossImpact.activityDeltaPts, 1)})
                    </span>
                  </div>
                </div>

                <div className="pt-1 border-t border-l border-[#18202E] pl-2.5">
                  <div className="text-[9px] text-slate-400">Humor Soc. / Gobernab.</div>
                  <div className="font-semibold">
                    <span
                      className={
                        ministerCrossImpact.socialMoodPct >= 60
                          ? 'text-emerald-400'
                          : ministerCrossImpact.socialMoodPct < 35
                            ? 'text-rose-400'
                            : 'text-amber-300'
                      }
                    >
                      {ministerCrossImpact.socialMoodPct}%
                    </span>
                    <span className="text-slate-600"> / </span>
                    <span
                      className={
                        ministerCrossImpact.governabilityPct >= 55
                          ? 'text-sky-300'
                          : 'text-amber-300'
                      }
                    >
                      {ministerCrossImpact.governabilityPct}%
                    </span>
                  </div>
                </div>
              </div>

              {(ministerCrossImpact.lafferErosionTrn > 0 ||
                ministerCrossImpact.cammesaDebtTrn > 0.6) && (
                <div className="px-2.5 py-1 border-t border-[#1A2333] bg-[#0D131E] flex flex-wrap items-center justify-between gap-2 text-[9px] font-mono">
                  {ministerCrossImpact.lafferErosionTrn > 0 && (
                    <span className="text-amber-300">
                      Laffer -{formatNumber(ministerCrossImpact.lafferErosionTrn, 2)}B · Inf.{' '}
                      {formatNumber(ministerCrossImpact.informalityPct, 1)}%
                    </span>
                  )}
                  {ministerCrossImpact.cammesaDebtTrn > 0.6 && (
                    <span className="text-rose-300">
                      CAMMESA ${formatNumber(ministerCrossImpact.cammesaDebtTrn, 2)}B
                    </span>
                  )}
                </div>
              )}

              {crossDetailExpanded && (
                <div className="px-2.5 py-2 border-t border-[#1A2333] bg-[#080C13] space-y-1 font-mono text-[9px]">
                  {ministerCrossImpact.secretariatImpacts.map((sec) => (
                    <div key={sec.id} className="flex items-center justify-between gap-2">
                      <span className="text-slate-300 truncate">{sec.label}</span>
                      <span className="text-slate-400 whitespace-nowrap">
                        Fis {sec.fiscalDeltaPctGdp >= 0 ? '+' : ''}
                        {formatNumber(sec.fiscalDeltaPctGdp, 2)}% · IPC{' '}
                        {sec.cpiDeltaPp >= 0 ? '+' : ''}
                        {formatNumber(sec.cpiDeltaPp, 2)} · Act{' '}
                        {sec.activityDeltaPts >= 0 ? '+' : ''}
                        {formatNumber(sec.activityDeltaPts, 1)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
              {livePreview?.riskSemaphore && (
                <div
                  data-testid="preventive-risk-semaphore"
                  data-risk-level={livePreview.riskSemaphore.level}
                  className={`px-2.5 py-1.5 border-t text-[10px] leading-snug ${
                    livePreview.riskSemaphore.level === 'red'
                      ? 'bg-red-950/35 border-red-700/45 text-red-200'
                      : livePreview.riskSemaphore.level === 'amber'
                        ? 'bg-amber-950/30 border-amber-600/40 text-amber-200'
                        : 'bg-emerald-950/20 border-[#1C2434] text-emerald-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 font-mono">
                    <span className="inline-flex items-center gap-1.5 font-semibold">
                      <span
                        className={`inline-block w-2 h-2 rounded-full shrink-0 ${
                          livePreview.riskSemaphore.level === 'red'
                            ? 'bg-red-400'
                            : livePreview.riskSemaphore.level === 'amber'
                              ? 'bg-amber-400'
                              : 'bg-emerald-400'
                        }`}
                        aria-hidden="true"
                      />
                      <span>Semáforo de Riesgo · {livePreview.riskSemaphore.label}</span>
                    </span>
                    {livePreview.riskSemaphore.warnings.length > 0 && (
                      <span className="text-[9.5px] opacity-80">
                        {livePreview.riskSemaphore.warnings.length}{' '}
                        {livePreview.riskSemaphore.warnings.length === 1 ? 'alerta' : 'alertas'}
                      </span>
                    )}
                  </div>
                  {livePreview.riskSemaphore.warnings.length > 0 && (
                    <ul className="mt-1 space-y-0.5 text-[10px] opacity-95 list-disc pl-3.5">
                      {livePreview.riskSemaphore.warnings.map((w, idx) => (
                        <li key={idx}>{w}</li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>
          )}

          <div className="mt-2.5 flex items-stretch gap-2">
            <MacroTooltip
              tooltipKey="resetControls"
              preferredPlacement="top"
              showIcon={false}
              className="shrink-0"
            >
              <button
                type="button"
                disabled={disabled || isEvaluating || !hasModifiedControls}
                onClick={onResetControls}
                data-testid="reset-controls-btn"
                aria-label="Restaurar controles del turno"
                className="h-full inline-flex items-center justify-center gap-1.5 px-2.5 py-2.5 rounded-md border border-[#2A3549] bg-[#171E2C] hover:bg-[#1F293B] hover:border-slate-500 disabled:opacity-40 disabled:cursor-not-allowed text-slate-200 font-medium text-xs transition-colors whitespace-nowrap cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Restaurar</span>
              </button>
            </MacroTooltip>

            <MacroTooltip
              tooltipKey="executeTurn"
              preferredPlacement="top"
              showIcon={false}
              className="flex-1 min-w-0"
            >
              <button
                type="button"
                disabled={disabled || isEvaluating || isBlockedByRequiredStatement}
                onClick={onExecuteTurn}
                data-testid="execute-turn-btn"
                className={`w-full inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-md disabled:bg-slate-700 disabled:text-slate-400 disabled:cursor-not-allowed text-slate-950 font-semibold text-xs transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 cursor-pointer whitespace-nowrap ${
                  isMinister
                    ? 'bg-emerald-500 hover:bg-emerald-400 focus-visible:outline-emerald-400'
                    : 'bg-amber-500 hover:bg-amber-400 focus-visible:outline-amber-400'
                }`}
              >
                {isEvaluating ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" aria-hidden="true" />
                    <span>Evaluando mercados...</span>
                  </>
                ) : isBlockedByRequiredStatement ? (
                  <>
                    <Send className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Comunicado (mín. 20)</span>
                  </>
                ) : trimmedLen === 0 ? (
                  <>
                    <Send className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Ejecutar Mes</span>
                  </>
                ) : (
                  <>
                    <Send className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Ejecutar y Publicar</span>
                  </>
                )}
              </button>
            </MacroTooltip>
          </div>
        </section>
      </div>
    </aside>
  );
}
