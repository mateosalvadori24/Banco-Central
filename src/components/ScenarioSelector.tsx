import { useState } from 'react';
import {
  Anchor,
  ArrowRight,
  Check,
  Copy,
  Dices,
  FileText,
  FlaskConical,
  History,
  Landmark,
  Minus,
  Play,
  RefreshCw,
  Shield,
  Trash2,
  Trophy,
  X,
} from 'lucide-react';
import {
  applyEconomyMinisterToSnapshot,
  applyPresidentArchetypeToSnapshot,
  BCRA_FOCUS_ORDER,
  createHistoricalCrisisScenario,
  createInitialCreditRating,
  createShortChallengeScenario,
  DEFAULT_PRESIDENT_ARCHETYPE,
  DIFFICULTY_LIST,
  FISCAL_PROGRAM_META,
  FISCAL_PROGRAM_ORDER,
  generateScenarioByDifficulty,
  hashSeedToUint32,
  MINISTER_FOCUS_ORDER,
  NOMINAL_ANCHOR_META,
  POLITICAL_PARTY_CATALOG,
  PRESIDENT_ARCHETYPE_LIST,
  PRESIDENT_ARCHETYPES,
  PROBLEM_FOCUS_META,
  REAL_BCRA_GOVERNOR_CATALOG,
  REAL_BCRA_GOVERNOR_LIST,
  REAL_MINISTER_LIST,
  START_MODE_META,
} from '../engine/macroEngine';
import {
  BCRA_SHORT_CHALLENGE_LIST,
  getScenarioConfigById,
  HISTORICAL_CRISIS_LIST,
  MINISTER_SHORT_CHALLENGE_LIST,
  SCENARIOS,
  TOTAL_MANDATE_MONTHS,
} from '../simulation/scenarios';
import type { SavedMandateSession } from '../simulation/storage';
import { AI_BCRA_PROFILE_LIST, AI_BCRA_PROFILES } from '../engine/aiCounterpart';
import type {
  AiBcraProfileId,
  BcraIdentityId,
  FiscalProgramId,
  GameMode,
  HistoricalCrisisId,
  LegacyScenarioId,
  MandateHistoryRecord,
  NominalAnchorRegime,
  PlayerRole,
  PresidentArchetypeId,
  RealMinisterId,
  ScenarioConfig,
  ScenarioDifficultyId,
  ScenarioProblemFocus,
  ScenarioStartMode,
  ShortChallengeId,
} from '../simulation/types';
import { formatFx, formatNumber, formatSignedDelta, formatUsdM } from '../utils/formatters';
import { MacroTooltip } from './MacroTooltip';

interface ScenarioSelectorProps {
  savedSession: SavedMandateSession | null;
  mandateHistory: MandateHistoryRecord[];
  onContinueSaved: () => void;
  onDiscardSaved: () => void;
  onClearMandateHistory: () => void;
  onSelectScenario: (
    scenarioConfig: ScenarioConfig,
    mode: GameMode,
    anchor: NominalAnchorRegime,
    archetype: PresidentArchetypeId,
    competitiveSeed?: string | null,
    ministerId?: RealMinisterId | null,
    playerRole?: PlayerRole,
    aiBcraProfile?: AiBcraProfileId,
    launchMeta?: {
      fiscalProgram?: FiscalProgramId;
      bcraIdentityName?: string | null;
    }
  ) => void;
}

function getOutcomeBadge(outcome: MandateHistoryRecord['outcome']): {
  label: string;
  colorClass: string;
} {
  switch (outcome) {
    case 'victory':
      return { label: 'Victoria', colorClass: 'text-emerald-400' };
    case 'term-completed-partial':
      return { label: 'Parcial', colorClass: 'text-amber-400' };
    case 'gameover-hyperinflation':
      return { label: 'Hiperinflación', colorClass: 'text-red-400' };
    case 'gameover-default':
      return { label: 'Default', colorClass: 'text-red-400' };
    case 'gameover-sovereign-default':
      return { label: 'Default Soberano', colorClass: 'text-red-400' };
    case 'gameover-fiscal-collapse':
      return { label: 'Colapso Fiscal', colorClass: 'text-red-400' };
    case 'gameover-social-unrest':
      return { label: 'Estallido Social', colorClass: 'text-red-400' };
    case 'gameover-dismissed':
      return { label: 'Remoción', colorClass: 'text-red-400' };
  }
}

function getDifficultyAccent(id: ScenarioDifficultyId): {
  tierText: string;
  activeBorder: string;
  activeBg: string;
} {
  switch (id) {
    case 'estabilizacion-ordenada':
      return {
        tierText: 'text-emerald-400',
        activeBorder: 'border-emerald-500/75',
        activeBg: 'bg-emerald-950/25',
      };
    case 'equilibrio-fragil':
      return {
        tierText: 'text-amber-400',
        activeBorder: 'border-amber-500/75',
        activeBg: 'bg-amber-950/25',
      };
    case 'herencia-critica':
      return {
        tierText: 'text-orange-400',
        activeBorder: 'border-orange-500/75',
        activeBg: 'bg-orange-950/25',
      };
    case 'colapso-sistemico':
      return {
        tierText: 'text-red-400',
        activeBorder: 'border-red-500/75',
        activeBg: 'bg-red-950/25',
      };
  }
}

function getRegimeLabel(regime: ScenarioConfig['initialState']['exchangeRegime']): string {
  if (regime === 'free-float') return 'Flotación Libre Unificada';
  if (regime === 'crawling-peg') return 'Crawling Peg (Parcial)';
  return 'Cepo Estricto (3 Capas)';
}

function rollDistinctScenario(
  difficultyId: ScenarioDifficultyId,
  focus: ScenarioProblemFocus,
  startMode: ScenarioStartMode,
  previousDossierCode?: string,
  role: PlayerRole = 'bcra-president'
): ScenarioConfig {
  let rolled = generateScenarioByDifficulty(difficultyId, { focus, startMode, role });
  for (let attempt = 0; attempt < 4; attempt++) {
    if (!previousDossierCode || rolled.proceduralMeta?.dossierCode !== previousDossierCode) {
      break;
    }
    rolled = generateScenarioByDifficulty(difficultyId, { focus, startMode, role });
  }
  return rolled;
}

function normalizeSeedCode(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 24);
}

function buildSeededScenario(
  seedCode: string,
  difficultyId: ScenarioDifficultyId,
  focus: ScenarioProblemFocus,
  startMode: ScenarioStartMode,
  role: PlayerRole = 'bcra-president'
): ScenarioConfig {
  return generateScenarioByDifficulty(difficultyId, {
    focus,
    startMode,
    role,
    seed: hashSeedToUint32(`${seedCode}::${difficultyId}::${focus}::${startMode}`),
  });
}

const START_MODE_ORDER: ScenarioStartMode[] = ['month-1', 'random', 'emergency-relief'];

export function ScenarioSelector({
  savedSession,
  mandateHistory,
  onContinueSaved,
  onDiscardSaved,
  onClearMandateHistory,
  onSelectScenario,
}: ScenarioSelectorProps) {
  const [activeTab, setActiveTab] = useState<'scenarios' | 'history'>('scenarios');
  const [confirmClear, setConfirmClear] = useState(false);

  const [formatMode, setFormatMode] = useState<'campaign-48m' | 'short-12m' | 'historical-crises'>('campaign-48m');
  const [selectedShortChallengeId, setSelectedShortChallengeId] = useState<ShortChallengeId>(
    'short-bcra-leliq-disarm'
  );
  const [selectedHistoricalId, setSelectedHistoricalId] = useState<HistoricalCrisisId>(
    'historical-deficit-cero-2024'
  );
  const [selectedDifficulty, setSelectedDifficulty] =
    useState<ScenarioDifficultyId>('equilibrio-fragil');
  const [selectedFocus, setSelectedFocus] = useState<ScenarioProblemFocus>('random');
  const [selectedStartMode, setSelectedStartMode] = useState<ScenarioStartMode>('month-1');
  const [selectedMode, setSelectedMode] = useState<GameMode>('standard');
  const [selectedAnchor, setSelectedAnchor] = useState<NominalAnchorRegime>('inflation-targeting');
  const [selectedFiscalProgram, setSelectedFiscalProgram] = useState<FiscalProgramId>('deficit-zero');
  const [selectedArchetype, setSelectedArchetype] = useState<PresidentArchetypeId>(
    DEFAULT_PRESIDENT_ARCHETYPE
  );
  const [selectedBcraIdentity, setSelectedBcraIdentity] = useState<BcraIdentityId | null>(null);
  const [selectedRole, setSelectedRole] = useState<PlayerRole>('bcra-president');
  const [selectedAiBcraProfile, setSelectedAiBcraProfile] =
    useState<AiBcraProfileId>('gradualista-coordinado');
  const [selectedMinisterId, setSelectedMinisterId] = useState<RealMinisterId | null>(null);
  const [competitiveSeed, setCompetitiveSeed] = useState<string>('');

  const [previewScenario, setPreviewScenario] = useState<ScenarioConfig>(() =>
    generateScenarioByDifficulty('equilibrio-fragil', {
      focus: 'random',
      startMode: 'month-1',
      role: 'bcra-president',
    })
  );

  const [copiedSeed, setCopiedSeed] = useState(false);
  const normalizedSeed = normalizeSeedCode(competitiveSeed);

  const handleCopyCompetitiveSeed = async () => {
    if (!normalizedSeed) return;
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(normalizedSeed);
      }
      setCopiedSeed(true);
      window.setTimeout(() => setCopiedSeed(false), 2000);
    } catch {
      setCopiedSeed(true);
      window.setTimeout(() => setCopiedSeed(false), 2000);
    }
  };

  const handleSelectRole = (nextRole: PlayerRole) => {
    setSelectedRole(nextRole);
    const allowedFocuses = nextRole === 'economy-minister' ? MINISTER_FOCUS_ORDER : BCRA_FOCUS_ORDER;
    const nextFocus = allowedFocuses.includes(selectedFocus) ? selectedFocus : 'random';
    if (nextFocus !== selectedFocus) {
      setSelectedFocus(nextFocus);
    }
    const allowedChallenges =
      nextRole === 'economy-minister' ? MINISTER_SHORT_CHALLENGE_LIST : BCRA_SHORT_CHALLENGE_LIST;
    if (!allowedChallenges.some((c) => c.id === selectedShortChallengeId)) {
      setSelectedShortChallengeId(allowedChallenges[0].id as ShortChallengeId);
    }
    if (nextRole === 'economy-minister') {
      setSelectedAnchor(FISCAL_PROGRAM_META[selectedFiscalProgram].mappedAnchor);
    }
    setPreviewScenario((prev) =>
      normalizedSeed
        ? buildSeededScenario(normalizedSeed, selectedDifficulty, nextFocus, selectedStartMode, nextRole)
        : rollDistinctScenario(
            selectedDifficulty,
            nextFocus,
            selectedStartMode,
            prev.proceduralMeta?.dossierCode,
            nextRole
          )
    );
  };

  const handleSelectDifficulty = (difficultyId: ScenarioDifficultyId) => {
    setSelectedDifficulty(difficultyId);
    setPreviewScenario((prev) =>
      normalizedSeed
        ? buildSeededScenario(
            normalizedSeed,
            difficultyId,
            selectedFocus,
            selectedStartMode,
            selectedRole
          )
        : rollDistinctScenario(
            difficultyId,
            selectedFocus,
            selectedStartMode,
            prev.proceduralMeta?.dossierCode,
            selectedRole
          )
    );
  };

  const handleSelectFocus = (focus: ScenarioProblemFocus) => {
    setSelectedFocus(focus);
    setPreviewScenario((prev) =>
      normalizedSeed
        ? buildSeededScenario(
            normalizedSeed,
            selectedDifficulty,
            focus,
            selectedStartMode,
            selectedRole
          )
        : rollDistinctScenario(
            selectedDifficulty,
            focus,
            selectedStartMode,
            prev.proceduralMeta?.dossierCode,
            selectedRole
          )
    );
  };

  const handleSelectStartMode = (startMode: ScenarioStartMode) => {
    setSelectedStartMode(startMode);
    setPreviewScenario((prev) =>
      normalizedSeed
        ? buildSeededScenario(
            normalizedSeed,
            selectedDifficulty,
            selectedFocus,
            startMode,
            selectedRole
          )
        : rollDistinctScenario(
            selectedDifficulty,
            selectedFocus,
            startMode,
            prev.proceduralMeta?.dossierCode,
            selectedRole
          )
    );
  };

  const handleSeedInputChange = (raw: string) => {
    const upperSanitized = raw
      .toUpperCase()
      .replace(/[^A-Z0-9_-]/g, '')
      .slice(0, 24);
    setCompetitiveSeed(upperSanitized);
    if (upperSanitized.length > 0) {
      setPreviewScenario(
        buildSeededScenario(
          upperSanitized,
          selectedDifficulty,
          selectedFocus,
          selectedStartMode,
          selectedRole
        )
      );
    }
  };

  const handleGenerateCompetitiveSeed = () => {
    const newCode = `BCRA-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    setCompetitiveSeed(newCode);
    setPreviewScenario(
      buildSeededScenario(
        newCode,
        selectedDifficulty,
        selectedFocus,
        selectedStartMode,
        selectedRole
      )
    );
  };

  const handleClearCompetitiveSeed = () => {
    setCompetitiveSeed('');
    setPreviewScenario((prev) =>
      rollDistinctScenario(
        selectedDifficulty,
        selectedFocus,
        selectedStartMode,
        prev.proceduralMeta?.dossierCode,
        selectedRole
      )
    );
  };

  const handleReroll = () => {
    if (normalizedSeed) {
      handleGenerateCompetitiveSeed();
      return;
    }
    setPreviewScenario((prev) =>
      rollDistinctScenario(
        selectedDifficulty,
        selectedFocus,
        selectedStartMode,
        prev.proceduralMeta?.dossierCode,
        selectedRole
      )
    );
  };

  const savedLatest =
    savedSession && savedSession.history.length > 0
      ? savedSession.history[savedSession.history.length - 1]
      : null;
  const savedScenarioName = savedSession
    ? savedSession.scenarioConfig?.name ??
      (savedSession.scenarioId in SCENARIOS
        ? SCENARIOS[savedSession.scenarioId as LegacyScenarioId].name
        : getScenarioConfigById(savedSession.scenarioId).name)
    : null;
  const savedMandateMaxMonths =
    savedSession?.scenarioConfig?.mandateLengthMonths ??
    savedLatest?.mandateLengthMonths ??
    TOTAL_MANDATE_MONTHS;
  const savedStartMonth = savedSession?.scenarioConfig?.initialState.month ?? savedLatest?.mandateStartMonth ?? 1;
  const savedTurnProgress = savedLatest
    ? Math.min(savedMandateMaxMonths, Math.max(1, savedLatest.month - savedStartMonth + 1))
    : 1;
  const topScore = mandateHistory.length > 0 ? mandateHistory[0].totalScore : null;

  const isShortFormat = formatMode === 'short-12m';
  const isHistoricalFormat = formatMode === 'historical-crises';
  const activeScenario = isShortFormat
    ? getScenarioConfigById(selectedShortChallengeId)
    : isHistoricalFormat
      ? getScenarioConfigById(selectedHistoricalId)
      : previewScenario;
  const baseInitial = activeScenario.initialState;
  const archetypeApplied = applyPresidentArchetypeToSnapshot(baseInitial, selectedArchetype);
  const s = selectedMinisterId
    ? applyEconomyMinisterToSnapshot(archetypeApplied, selectedMinisterId)
    : archetypeApplied;
  const activeEffectiveMinisterId = s.minister?.id ?? 'luis-caputo';
  const activeArchetypeSpec = PRESIDENT_ARCHETYPES[selectedArchetype];
  const meta = activeScenario.proceduralMeta;
  const vt = activeScenario.victoryTargets;
  const rating = s.creditRating ?? createInitialCreditRating({ ...s, isProcedural: true });
  const realRateDiff = meta?.initialRealRateDiffPct ?? Number((s.policyRateTem - s.monthlyInflation).toFixed(2));
  const remRatioPct =
    meta?.remuneratedToBaseRatioPct ??
    Math.round((s.remuneratedLiabilitiesTrn / Math.max(0.1, s.monetaryBaseTrn)) * 100);
  const diffAccent = getDifficultyAccent(selectedDifficulty);

  const cepoItems: Array<{ label: string; active: boolean }> = [
    { label: 'Cupo a Importadores', active: s.cepoLayers.importQuotas },
    { label: 'Intervención CCL / MEP', active: s.cepoLayers.financialDollarIntervention },
    { label: 'Restricción Ahorro', active: s.cepoLayers.retailSavingsRestriction },
  ];

  return (
    <div className="min-h-screen bg-[#0B0E14] text-slate-100 flex flex-col">
      {/* Clean single-row 3-zone header */}
      <header className="border-b border-[#1E2636] px-6 py-2.5 flex items-center justify-between gap-8">
        <div className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
          <Landmark className="w-5 h-5 text-amber-400" aria-hidden="true" />
          <span className="font-display text-base font-semibold tracking-tight text-slate-100">
            BCRA Simulator
          </span>
        </div>

        <nav
          aria-label="Navegación de pantalla inicial"
          className="flex items-center gap-1 p-1 rounded-md bg-[#111621] border border-[#222B3B]"
        >
          <button
            type="button"
            onClick={() => {
              setActiveTab('scenarios');
              setConfirmClear(false);
            }}
            data-testid="tab-scenarios"
            aria-pressed={activeTab === 'scenarios'}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'scenarios'
                ? 'bg-amber-500 text-slate-950 font-semibold'
                : 'text-slate-300 hover:text-slate-50'
            }`}
          >
            <span>Generador de Coyuntura</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('history')}
            data-testid="tab-mandate-history"
            aria-pressed={activeTab === 'history'}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'history'
                ? 'bg-amber-500 text-slate-950 font-semibold'
                : 'text-slate-300 hover:text-slate-50'
            }`}
          >
            <History className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Historial de Gestiones</span>
            <span
              className={`font-mono tabular-nums text-[11px] ${
                activeTab === 'history' ? 'text-slate-900' : 'text-amber-400'
              }`}
            >
              ({mandateHistory.length})
            </span>
          </button>
        </nav>

        <div className="hidden md:block text-xs text-slate-400 font-mono tabular-nums whitespace-nowrap shrink-0">
          {isShortFormat
            ? 'Desafío Táctico · 12 Turnos'
            : isHistoricalFormat
              ? 'Archivo Histórico · 4 Crisis Argentinas'
              : 'Mandato Constitucional · 48 Meses'}
        </div>
      </header>

      <main className="flex-1 max-w-[1320px] w-full mx-auto px-6 py-3 flex flex-col">
        {activeTab === 'scenarios' ? (
          <>
            {/* Compact Hero Framing + Role Switcher (BCRA vs Hacienda) + Format Switcher */}
            <section className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 mb-3 pb-2.5 border-b border-[#1E2636]">
              <div className="max-w-2xl">
                <div className="flex items-center gap-2 text-[11px] font-mono text-amber-400 mb-0.5">
                  <span>
                    {selectedRole === 'economy-minister'
                      ? 'Palacio de Hacienda · Política Fiscal y Deuda'
                      : 'Terminal de Política Monetaria'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <MacroTooltip tooltipKey={isShortFormat ? 'shortChallenges' : 'proceduralGenerator'} preferredPlacement="bottom">
                    <span className="text-slate-300">
                      {isShortFormat
                        ? 'Desafíos Cortos de 12 Turnos'
                        : isHistoricalFormat
                          ? 'Escenarios Históricos (2002 · 2016 · 2018 · 2024)'
                          : 'Generador Procedural de Herencia'}
                    </span>
                  </MacroTooltip>
                </div>
                <h1 className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-slate-50 leading-tight [text-wrap:balance]">
                  {selectedRole === 'economy-minister'
                    ? 'Ministro de Economía de la Nación'
                    : 'Presidente del Banco Central'}
                </h1>
              </div>

              <div className="flex flex-col items-start sm:items-end gap-1.5 shrink-0">
                <div className="flex flex-wrap items-center gap-2">
                  {/* Etapa 9: Playable Role Selector */}
                  <div
                    role="group"
                    aria-label="Selector de rol jugable"
                    data-testid="role-selector-group"
                    className="inline-flex items-center gap-1 p-1 rounded-md bg-[#111621] border border-emerald-500/40"
                  >
                    <button
                      type="button"
                      data-testid="role-btn-bcra"
                      aria-pressed={selectedRole === 'bcra-president'}
                      onClick={() => handleSelectRole('bcra-president')}
                      className={`px-2.5 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                        selectedRole === 'bcra-president'
                          ? 'bg-amber-500 text-slate-950 font-semibold'
                          : 'text-slate-300 hover:text-slate-100'
                      }`}
                    >
                      Presidente del BCRA
                    </button>
                    <button
                      type="button"
                      data-testid="role-btn-minister"
                      aria-pressed={selectedRole === 'economy-minister'}
                      onClick={() => handleSelectRole('economy-minister')}
                      className={`px-2.5 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                        selectedRole === 'economy-minister'
                          ? 'bg-emerald-500 text-slate-950 font-semibold'
                          : 'text-slate-300 hover:text-slate-100'
                      }`}
                    >
                      Ministro de Economía
                    </button>
                  </div>

                  <div
                    role="group"
                    aria-label="Formato de partida"
                    className="inline-flex items-center gap-1 p-1 rounded-md bg-[#111621] border border-[#222B3B]"
                  >
                    <button
                      type="button"
                      data-testid="mode-format-48m"
                      aria-pressed={formatMode === 'campaign-48m'}
                      onClick={() => setFormatMode('campaign-48m')}
                      className={`px-2.5 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                        formatMode === 'campaign-48m'
                          ? 'bg-amber-500 text-slate-950 font-semibold'
                          : 'text-slate-300 hover:text-slate-100'
                      }`}
                    >
                      Campaña (48 Meses)
                    </button>
                    <button
                      type="button"
                      data-testid="mode-format-12m"
                      aria-pressed={isShortFormat}
                      onClick={() => {
                        setFormatMode('short-12m');
                        setSelectedMode('standard');
                      }}
                      className={`px-2.5 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                        isShortFormat
                          ? 'bg-amber-500 text-slate-950 font-semibold'
                          : 'text-slate-300 hover:text-slate-100'
                      }`}
                    >
                      Desafíos (12 Turnos)
                    </button>
                    <button
                      type="button"
                      data-testid="mode-format-historical"
                      aria-pressed={isHistoricalFormat}
                      onClick={() => setFormatMode('historical-crises')}
                      className={`px-2.5 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                        isHistoricalFormat
                          ? 'bg-amber-500 text-slate-950 font-semibold'
                          : 'text-slate-300 hover:text-slate-100'
                      }`}
                    >
                      Crisis Históricas (4)
                    </button>
                  </div>
                </div>
                <div className="text-[11px] text-slate-400 font-mono">
                  {selectedRole === 'economy-minister'
                    ? 'Destitución Hacienda: Default/Rollover · Déficit >$5B · Estallido Social · Bloqueo'
                    : 'Destitución: IPC > 30% · Res. < -8.000M'}
                </div>
              </div>
            </section>

            {/* Saved Game Resume Banner */}
            {savedSession && savedLatest && savedScenarioName && (
              <section
                aria-label="Partida guardada"
                data-testid="saved-session-banner"
                className="mb-6 p-4 bg-[#111621] border border-amber-500/45 rounded-lg flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="text-[11px] font-mono text-amber-400">
                    {savedSession.gameMode === 'sandbox'
                      ? `Laboratorio Sandbox guardado · ${savedScenarioName}`
                      : `Mandato en progreso · ${savedScenarioName}`}
                  </div>
                  <div className="font-display text-sm font-semibold text-slate-100">
                    {savedSession.gameMode === 'sandbox'
                      ? `Mes ${savedLatest.month} · Sin límite (${savedLatest.dateLabel})`
                      : savedMandateMaxMonths === 12
                        ? `Turno ${savedTurnProgress} de 12 · Mes ${savedLatest.month} (${savedLatest.dateLabel})`
                        : `Mes ${Math.min(savedLatest.month, TOTAL_MANDATE_MONTHS)} de ${TOTAL_MANDATE_MONTHS} (${savedLatest.dateLabel})`}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono tabular-nums text-slate-300">
                    <span>IPC {formatNumber(savedLatest.monthlyInflation, 1)}%</span>
                    <span>Reservas {formatUsdM(savedLatest.netReservesUsdM)}</span>
                    <span>Brecha {formatNumber(savedLatest.fxGap, 1)}%</span>
                    <span>Credibilidad {savedLatest.credibility}%</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={onContinueSaved}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Play className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Continuar Partida</span>
                  </button>
                  <button
                    type="button"
                    onClick={onDiscardSaved}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#171E2C] hover:bg-red-950/60 border border-[#283347] hover:border-red-700/60 text-slate-300 hover:text-red-200 font-medium text-xs transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Trash2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Descartar</span>
                  </button>
                </div>
              </section>
            )}

            {/* Main 2-Column Split: Configuration Workbench (Left) + Inheritance Diagnosis Dossier (Right) */}
            <div className="grid grid-cols-1 lg:grid-cols-[400px_minmax(0,1fr)] gap-5 items-start">
              {/* LEFT COLUMN: Campaign Procedural Workbench OR 12-Turn Challenges */}
              <aside
                aria-label="Configuración del generador procedural"
                className="space-y-3.5 bg-[#111621] border border-[#222B3B] rounded-lg p-4"
              >
                {isShortFormat ? (
                  <section aria-label="Desafíos Tácticos de 12 Turnos">
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <MacroTooltip tooltipKey="shortChallenges" preferredPlacement="right">
                        <h2 className="font-display text-sm font-semibold text-slate-100">
                          01. Desafíos Rápidos (12 Turnos)
                        </h2>
                      </MacroTooltip>
                      <span className="text-[11px] font-mono text-amber-400">
                        1 Año Táctico
                      </span>
                    </div>

                    <div className="space-y-2" data-testid="short-challenge-selector">
                      {(selectedRole === 'economy-minister'
                        ? MINISTER_SHORT_CHALLENGE_LIST
                        : BCRA_SHORT_CHALLENGE_LIST
                      ).map((challenge, idx) => {
                        const active = selectedShortChallengeId === challenge.id;
                        return (
                          <button
                            key={challenge.id}
                            type="button"
                            data-testid={`short-challenge-card-${challenge.id}`}
                            aria-pressed={active}
                            onClick={() => setSelectedShortChallengeId(challenge.id as ShortChallengeId)}
                            className={`w-full text-left p-3 rounded-md border transition-colors cursor-pointer ${
                              active
                                ? 'bg-amber-950/25 border-amber-500/75'
                                : 'bg-[#0D111A] border-[#1E2636] hover:border-[#324059]'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-display text-xs font-semibold text-slate-100">
                                {idx + 1}. {challenge.name}
                              </span>
                              <span className="font-mono text-[10.5px] font-semibold text-amber-400 shrink-0">
                                12 Turnos
                              </span>
                            </div>
                            <p className="mt-1 text-[11px] text-slate-400 leading-snug">
                              {challenge.summary}
                            </p>
                            {challenge.shortChallengeSummary && (
                              <div className="mt-1.5 text-[10.5px] font-mono text-emerald-300">
                                Meta: {challenge.shortChallengeSummary}
                              </div>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </section>
                ) : isHistoricalFormat ? (
                  <section aria-label="Escenarios Históricos Argentinos">
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <h2 className="font-display text-sm font-semibold text-slate-100">
                        01. Crisis Históricas Argentinas
                      </h2>
                      <span className="text-[11px] font-mono text-amber-400">
                        BCRA / Hacienda
                      </span>
                    </div>

                    <div className="space-y-2" data-testid="historical-crisis-selector">
                      {HISTORICAL_CRISIS_LIST.map((crisis, idx) => {
                        const active = selectedHistoricalId === crisis.id;
                        return (
                          <button
                            key={crisis.id}
                            type="button"
                            data-testid={`historical-crisis-card-${crisis.id}`}
                            aria-pressed={active}
                            onClick={() => setSelectedHistoricalId(crisis.id as HistoricalCrisisId)}
                            className={`w-full text-left p-3 rounded-md border transition-colors cursor-pointer ${
                              active
                                ? selectedRole === 'economy-minister'
                                  ? 'bg-emerald-950/25 border-emerald-500/75'
                                  : 'bg-amber-950/25 border-amber-500/75'
                                : 'bg-[#0D111A] border-[#1E2636] hover:border-[#324059]'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-display text-xs font-semibold text-slate-100">
                                {idx + 1}. {crisis.name}
                              </span>
                              <span className="font-mono text-[10.5px] font-semibold text-amber-400 shrink-0 tabular-nums">
                                {crisis.initialState.dateLabel}
                              </span>
                            </div>
                            <p className="mt-1 text-[11px] text-slate-400 leading-snug">
                              {crisis.summary}
                            </p>
                            <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[10px] font-mono tabular-nums text-slate-300">
                              <span>IPC {formatNumber(crisis.initialState.monthlyInflation, 1)}%</span>
                              <span>Res {formatUsdM(crisis.initialState.netReservesUsdM)}</span>
                              <span>Brecha {formatNumber(crisis.initialState.fxGap, 1)}%</span>
                              <span>{crisis.difficultyLabel}</span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </section>
                ) : (
                  <>
                    {/* 1. Difficulty Tier Selector */}
                    <section aria-label="Nivel de dificultad">
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <h2 className="font-display text-sm font-semibold text-slate-100">
                          01. Nivel de Dificultad
                        </h2>
                        <span className="text-[11px] font-mono text-slate-400">
                          Rangos dinámicos
                        </span>
                      </div>

                      <div className="space-y-1.5" data-testid="difficulty-selector">
                        {DIFFICULTY_LIST.map((diff, idx) => {
                          const active = selectedDifficulty === diff.id;
                          const accent = getDifficultyAccent(diff.id);
                          return (
                            <button
                              key={diff.id}
                              type="button"
                              data-testid={`difficulty-btn-${diff.id}`}
                              aria-pressed={active}
                              onClick={() => handleSelectDifficulty(diff.id)}
                              className={`w-full text-left px-3 py-2 rounded-md border transition-colors cursor-pointer ${
                                active
                                  ? `${accent.activeBg} ${accent.activeBorder}`
                                  : 'bg-[#0D111A] border-[#1E2636] hover:border-[#324059]'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-display text-xs font-semibold text-slate-100">
                                  {idx + 1}. {diff.name}
                                </span>
                                <span className={`font-mono text-[11px] font-semibold ${accent.tierText}`}>
                                  {diff.tierLabel}
                                </span>
                              </div>
                              <div className="mt-0.5 text-[10.5px] font-mono tabular-nums text-slate-400 truncate">
                                IPC {formatNumber(diff.inflationRange[0], 1)}–{formatNumber(diff.inflationRange[1], 1)}% · Res {formatUsdM(diff.netReservesRange[0])} a {formatUsdM(diff.netReservesRange[1])}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </section>

                    {/* 2. Optional Problem Focus Selector (Role-Dynamic) */}
                    <section aria-label="Enfoque del problema" className="pt-3 border-t border-[#1E2636]">
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <h2 className="font-display text-sm font-semibold text-slate-100">
                          02. Enfoque del Problema
                        </h2>
                        <span className="text-[11px] text-slate-400">
                          {selectedRole === 'economy-minister' ? 'Foco Fiscal/Real' : 'Foco Monetario'}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-1.5" data-testid="problem-focus-selector">
                        {(selectedRole === 'economy-minister'
                          ? MINISTER_FOCUS_ORDER
                          : BCRA_FOCUS_ORDER
                        ).map((focusKey) => {
                          const focusInfo = PROBLEM_FOCUS_META[focusKey];
                          const active = selectedFocus === focusKey;
                          return (
                            <button
                              key={focusKey}
                              type="button"
                              data-testid={`focus-btn-${focusKey}`}
                              aria-pressed={active}
                              onClick={() => handleSelectFocus(focusKey)}
                              className={`px-2.5 py-1.5 rounded-md border text-left text-xs font-medium transition-colors cursor-pointer whitespace-nowrap truncate ${
                                active
                                  ? selectedRole === 'economy-minister'
                                    ? 'bg-emerald-500/15 border-emerald-500/75 text-emerald-200 font-semibold'
                                    : 'bg-amber-500/15 border-amber-500/75 text-amber-200 font-semibold'
                                  : 'bg-[#0D111A] border-[#1E2636] text-slate-300 hover:border-[#324059] hover:text-slate-100'
                              }`}
                              title={focusInfo.description}
                            >
                              {focusInfo.label}
                            </button>
                          );
                        })}
                      </div>
                    </section>

                    {/* 3. Start Timing (Month 1 vs Emergency Relief M10-M20) */}
                    <section aria-label="Punto de asunción" className="pt-3 border-t border-[#1E2636]">
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <h2 className="font-display text-sm font-semibold text-slate-100">
                          03. Punto de Asunción
                        </h2>
                        <span className="text-[11px] font-mono text-slate-400">
                          Mes 1 o Relevo
                        </span>
                      </div>

                      <div className="grid grid-cols-3 gap-1.5" data-testid="start-mode-selector">
                        {START_MODE_ORDER.map((modeKey) => {
                          const info = START_MODE_META[modeKey];
                          const active = selectedStartMode === modeKey;
                          return (
                            <button
                              key={modeKey}
                              type="button"
                              data-testid={`start-mode-btn-${modeKey}`}
                              aria-pressed={active}
                              onClick={() => handleSelectStartMode(modeKey)}
                              className={`px-2 py-1.5 rounded-md border text-center text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                                active
                                  ? 'bg-amber-500/15 border-amber-500/75 text-amber-200 font-semibold'
                                  : 'bg-[#0D111A] border-[#1E2636] text-slate-300 hover:border-[#324059]'
                              }`}
                              title={info.description}
                            >
                              {info.shortLabel}
                            </button>
                          );
                        })}
                      </div>
                    </section>
                  </>
                )}

                {/* 4. Official Nominal Anchor (BCRA) OR Economic Program / Fiscal Anchor (Minister) */}
                {selectedRole === 'economy-minister' ? (
                  <section
                    aria-label="Programa Económico y Ancla Fiscal"
                    data-testid="start-fiscal-program-selector"
                    className="pt-3 border-t border-[#1E2636]"
                  >
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <div className="flex items-center gap-1.5">
                        <Anchor className="w-3.5 h-3.5 text-emerald-400 shrink-0" aria-hidden="true" />
                        <span className="font-display text-sm font-semibold text-slate-100">
                          04. Programa Económico / Ancla Fiscal
                        </span>
                      </div>
                      <span className="text-[11px] font-mono text-emerald-400">Hacienda</span>
                    </div>

                    <div className="grid grid-cols-2 gap-1.5">
                      {FISCAL_PROGRAM_ORDER.map((progId) => {
                        const progMeta = FISCAL_PROGRAM_META[progId];
                        const active = selectedFiscalProgram === progId;
                        return (
                          <button
                            key={progId}
                            type="button"
                            data-testid={`start-fiscal-program-${progId}`}
                            aria-pressed={active}
                            onClick={() => {
                              setSelectedFiscalProgram(progId);
                              setSelectedAnchor(progMeta.mappedAnchor);
                            }}
                            className={`px-2 py-1.5 rounded-md border text-center text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap truncate ${
                              active
                                ? 'bg-emerald-500/15 border-emerald-500/75 text-emerald-200 font-semibold'
                                : 'bg-[#0D111A] border-[#1E2636] text-slate-300 hover:border-[#324059]'
                            }`}
                          >
                            {progMeta.shortLabel}
                          </button>
                        );
                      })}
                    </div>
                    <p className="mt-1.5 text-[11px] text-slate-400 leading-snug">
                      <span className="text-slate-200 font-medium">
                        {FISCAL_PROGRAM_META[selectedFiscalProgram].label}:
                      </span>{' '}
                      {FISCAL_PROGRAM_META[selectedFiscalProgram].ruleSummary}
                    </p>
                  </section>
                ) : (
                  <section
                    aria-label="Régimen de Metas Monetarias (Ancla Nominal)"
                    data-testid="start-anchor-selector"
                    className="pt-3 border-t border-[#1E2636]"
                  >
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <div className="flex items-center gap-1.5">
                        <Anchor className="w-3.5 h-3.5 text-amber-400 shrink-0" aria-hidden="true" />
                        <MacroTooltip tooltipKey="nominalAnchor" preferredPlacement="right">
                          <span className="font-display text-sm font-semibold text-slate-100">
                            04. Ancla Nominal
                          </span>
                        </MacroTooltip>
                      </div>
                      <span className="text-[11px] font-mono text-slate-400">Oficial BCRA</span>
                    </div>

                    <div className="grid grid-cols-2 gap-1.5">
                      {(
                        [
                          'inflation-targeting',
                          'monetary-aggregates',
                          'fx-bands',
                          'regional-basket',
                        ] as NominalAnchorRegime[]
                      ).map((regimeKey) => {
                        const anchorMeta = NOMINAL_ANCHOR_META[regimeKey];
                        const active = selectedAnchor === regimeKey;
                        return (
                          <button
                            key={regimeKey}
                            type="button"
                            data-testid={`start-anchor-${regimeKey}`}
                            aria-pressed={active}
                            onClick={() => setSelectedAnchor(regimeKey)}
                            className={`px-2 py-1.5 rounded-md border text-center text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                              active
                                ? 'bg-amber-500/15 border-amber-500/75 text-amber-200 font-semibold'
                                : 'bg-[#0D111A] border-[#1E2636] text-slate-300 hover:border-[#324059]'
                            }`}
                          >
                            {anchorMeta.shortLabel}
                          </button>
                        );
                      })}
                    </div>
                    <p className="mt-1.5 text-[11px] text-slate-400 leading-snug">
                      <span className="text-slate-200 font-medium">
                        {NOMINAL_ANCHOR_META[selectedAnchor].label}:
                      </span>{' '}
                      {NOMINAL_ANCHOR_META[selectedAnchor].ruleSummary}
                    </p>
                  </section>
                )}

                {/* 5. Sandbox Mode Switch (campaign 48m only) */}
                {!isShortFormat && (
                  <section
                    aria-label="Modo de juego"
                    data-testid="sandbox-mode-card"
                    className="pt-3 border-t border-[#1E2636]"
                  >
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <FlaskConical
                          className={`w-3.5 h-3.5 shrink-0 ${
                            selectedMode === 'sandbox' ? 'text-sky-400' : 'text-slate-400'
                          }`}
                          aria-hidden="true"
                        />
                        <MacroTooltip tooltipKey="sandboxMode" preferredPlacement="right">
                          <span className="font-display text-xs font-semibold text-slate-100">
                            Modo Sandbox
                          </span>
                        </MacroTooltip>
                        <span
                          data-testid="sandbox-mode-status"
                          className={`text-[11px] font-mono font-semibold ${
                            selectedMode === 'sandbox' ? 'text-sky-400' : 'text-slate-500'
                          }`}
                        >
                          {selectedMode === 'sandbox' ? 'Activo' : 'Desactivado'}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-slate-400 leading-snug">
                        Sin tope de 48 meses ni destitución; habilita shocks manuales.
                      </p>
                    </div>

                    <button
                      type="button"
                      role="switch"
                      aria-checked={selectedMode === 'sandbox'}
                      aria-label="Activar Modo Sandbox (Laboratorio Sin Límites)"
                      data-testid="sandbox-mode-toggle"
                      onClick={() =>
                        setSelectedMode((prev) => (prev === 'sandbox' ? 'standard' : 'sandbox'))
                      }
                      className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-md border text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        selectedMode === 'sandbox'
                          ? 'bg-sky-600 hover:bg-sky-500 border-sky-400 text-white'
                          : 'bg-[#171E2C] hover:bg-[#1F293B] border-[#2C384E] text-slate-200'
                      }`}
                    >
                      <span>{selectedMode === 'sandbox' ? 'Activo' : 'Activar'}</span>
                      <span
                        aria-hidden="true"
                        className={`relative inline-flex h-4 w-7 items-center rounded-full transition-colors ${
                          selectedMode === 'sandbox' ? 'bg-sky-950/60' : 'bg-[#2B374C]'
                        }`}
                      >
                        <span
                          className={`inline-block h-3 w-3 transform rounded-full bg-white transition-transform ${
                            selectedMode === 'sandbox' ? 'translate-x-3.5' : 'translate-x-0.5'
                          }`}
                        />
                      </span>
                    </button>
                  </div>
                </section>
                )}

                {/* 6. Competitive Seed Mode */}
                <section
                  aria-label="Modo Competitivo con Semilla Compartible"
                  data-testid="competitive-seed-section"
                  className="pt-3 border-t border-[#1E2636]"
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <label
                      htmlFor="competitive-seed-input"
                      className="font-display text-xs font-semibold text-slate-100"
                    >
                      06. Código de Partida (Seed)
                    </label>
                    <span className="text-[10.5px] font-mono text-slate-400">
                      {normalizedSeed ? 'Sincronizado' : 'Opcional'}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <input
                      id="competitive-seed-input"
                      data-testid="competitive-seed-input"
                      type="text"
                      value={competitiveSeed}
                      onChange={(e) => handleSeedInputChange(e.target.value)}
                      placeholder="Ej. BCRA-2027"
                      maxLength={24}
                      className="min-w-0 flex-1 px-2.5 py-1.5 rounded-md bg-[#0D111A] border border-[#242F42] focus:border-amber-500/75 focus:outline-none font-mono text-xs text-slate-100 placeholder:text-slate-500 uppercase"
                    />
                    <button
                      type="button"
                      data-testid="generate-seed-btn"
                      onClick={handleGenerateCompetitiveSeed}
                      title="Generar código Seed aleatorio para compartir"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#171E2C] hover:bg-[#1F293B] border border-[#2C384E] text-amber-300 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Dices className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>Generar</span>
                    </button>
                    {normalizedSeed && (
                      <button
                        type="button"
                        data-testid="copy-seed-btn"
                        onClick={handleCopyCompetitiveSeed}
                        aria-label="Copiar código Seed para compartir"
                        title="Copiar código Seed al portapapeles"
                        className="inline-flex items-center gap-1 px-2 py-1.5 rounded-md bg-emerald-950/40 hover:bg-emerald-900/55 border border-emerald-500/45 text-emerald-200 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {copiedSeed ? (
                          <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" aria-hidden="true" />
                        ) : (
                          <Copy className="w-3.5 h-3.5 text-emerald-400 shrink-0" aria-hidden="true" />
                        )}
                        <span>{copiedSeed ? 'Copiado' : 'Copiar'}</span>
                      </button>
                    )}
                    {competitiveSeed && (
                      <button
                        type="button"
                        data-testid="clear-seed-btn"
                        onClick={handleClearCompetitiveSeed}
                        aria-label="Quitar código de partida"
                        title="Volver a sorteo libre sin Seed"
                        className="p-1.5 rounded-md bg-[#171E2C] hover:bg-red-950/60 border border-[#2C384E] hover:border-red-500/50 text-slate-300 hover:text-red-200 transition-colors shrink-0 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                  <p className="mt-1.5 text-[10.5px] text-slate-400 leading-snug">
                    Comparte el mismo código y configuración con amigos para enfrentar exactamente los mismos shocks globales y cisnes negros.
                  </p>
                </section>
              </aside>

              {/* RIGHT COLUMN: Confidential Transition Report (Diagnóstico de Herencia) */}
              <section
                aria-label="Informe Confidencial de Transición y Diagnóstico de Herencia"
                data-testid="inheritance-diagnosis-card"
                className="bg-[#111621] border border-[#222B3B] rounded-lg overflow-hidden flex flex-col"
              >
                {/* Briefing Document Header */}
                <div className="px-5 py-3 bg-[#0E131D] border-b border-[#1E2636] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-mono text-slate-400">
                      <span className="inline-flex items-center gap-1.5 text-amber-400 font-semibold">
                        <FileText className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>
                          {isShortFormat
                            ? 'Expediente Desafío Táctico'
                            : isHistoricalFormat
                              ? 'Expediente Histórico Argentino'
                              : 'Informe Confidencial de Transición'}
                        </span>
                      </span>
                      <span aria-hidden="true">·</span>
                      <span data-testid="dossier-code" className="text-slate-200 tabular-nums">
                        {isShortFormat || isHistoricalFormat
                          ? activeScenario.difficultyLabel
                          : (meta?.dossierCode ?? 'EXP-2027')}
                      </span>
                      {normalizedSeed && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span
                            data-testid="diagnosis-seed-badge"
                            className="text-amber-300 font-semibold tabular-nums"
                          >
                            Seed: {normalizedSeed}
                          </span>
                        </>
                      )}
                      {!isShortFormat && !isHistoricalFormat && meta && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className={`font-semibold ${diffAccent.tierText}`}>
                            Dificultad {meta.difficultyTierLabel}
                          </span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span data-testid="diagnosis-start-month" className="text-slate-200 tabular-nums">
                        {isShortFormat
                          ? `12 Turnos (Mes ${s.month} → ${s.month + 11} · ${s.dateLabel})`
                          : isHistoricalFormat
                            ? `Crisis Histórica · ${activeScenario.mandateLengthMonths ?? 48} Meses (${s.dateLabel})`
                            : meta?.isEmergencyRelief
                              ? `Relevo de Emergencia · Mes ${s.month}/48 (${s.dateLabel})`
                              : `Inicio Mes 1/48 (${s.dateLabel})`}
                      </span>
                    </div>

                    <div className="mt-1 flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                      <h2
                        data-testid="diagnosis-title"
                        className="font-display text-lg font-semibold tracking-tight text-slate-50 leading-snug"
                      >
                        {isShortFormat || isHistoricalFormat
                          ? activeScenario.name
                          : `Diagnóstico de Herencia: ${meta?.difficultyName ?? activeScenario.name}`}
                      </h2>
                      {!isShortFormat && !isHistoricalFormat && meta && (
                        <span className="text-xs text-slate-400">
                          Foco:{' '}
                          <strong className="text-slate-200" data-testid="diagnosis-focus">
                            {meta.problemFocusLabel}
                          </strong>
                        </span>
                      )}
                    </div>
                  </div>

                  {!isShortFormat && !isHistoricalFormat && (
                    <button
                      type="button"
                      data-testid="reroll-scenario-btn"
                      onClick={handleReroll}
                      className="inline-flex items-center justify-center gap-2 px-3 py-1.5 rounded-md bg-[#171E2C] hover:bg-[#1F293B] border border-[#2D3950] hover:border-amber-500/60 text-slate-100 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5 text-amber-400 shrink-0" aria-hidden="true" />
                      <span>Sortear otra coyuntura</span>
                    </button>
                  )}
                </div>

                {/* Section 1: Exact Inherited Macro Variables (4x2 Tabular Grid) */}
                <div className="px-5 py-2.5 border-b border-[#1E2636]">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <h3 className="text-[11px] font-mono text-slate-400 tracking-wide">
                      Balance y Variables Heredadas al Día 1
                    </h3>
                    <span className="text-[11px] font-mono tabular-nums text-slate-400">
                      Calificación Inicial:{' '}
                      <strong className="text-slate-200">
                        {rating.grade} ({rating.outlook})
                      </strong>
                    </span>
                  </div>

                  <div
                    data-testid="diagnosis-kpi-grid"
                    className="grid grid-cols-2 md:grid-cols-4 border border-[#1E2636] rounded-md divide-y md:divide-y-0 md:divide-x divide-[#1E2636] bg-[#0D111A]"
                  >
                    {/* Row 1 */}
                    <div className="p-3 border-b border-[#1E2636]">
                      <div className="text-[11px] text-slate-400">Inflación mensual (IPC)</div>
                      <div
                        data-testid="diag-inflation"
                        className={`mt-0.5 font-mono tabular-nums text-lg font-semibold ${
                          s.monthlyInflation >= 8
                            ? 'text-red-400'
                            : s.monthlyInflation >= 4
                              ? 'text-amber-400'
                              : 'text-emerald-400'
                        }`}
                      >
                        {formatNumber(s.monthlyInflation, 1)}%
                      </div>
                      <div className="mt-0.5 text-[10.5px] font-mono tabular-nums text-slate-400 whitespace-nowrap">
                        REM {formatNumber(s.remInflation3m, 1)}% · YoY {formatNumber(s.annualInflation, 0)}%
                      </div>
                    </div>

                    <div className="p-3 border-b border-[#1E2636]">
                      <div className="text-[11px] text-slate-400">Reservas Netas Líquidas</div>
                      <div
                        data-testid="diag-reserves"
                        className={`mt-0.5 font-mono tabular-nums text-lg font-semibold ${
                          s.netReservesUsdM < -2000
                            ? 'text-red-400'
                            : s.netReservesUsdM < 0
                              ? 'text-orange-400'
                              : 'text-emerald-400'
                        }`}
                      >
                        {formatUsdM(s.netReservesUsdM)}
                      </div>
                      <div className="mt-0.5 text-[10.5px] font-mono tabular-nums text-slate-400 truncate">
                        Brutas {formatUsdM(s.grossReservesUsdM ?? 0)}
                        {s.netReservesUsdM < -2000 ? ' · Encajes' : ''}
                      </div>
                    </div>

                    <div className="p-3 border-b border-[#1E2636]">
                      <div className="flex items-center justify-between gap-1 text-[11px] text-slate-400">
                        <span>Brecha Cambiaria</span>
                        {activeArchetypeSpec.initialFxGapDelta !== 0 && (
                          <span className="font-mono text-[10px] text-amber-400">
                            +{activeArchetypeSpec.initialFxGapDelta}pp perfil
                          </span>
                        )}
                      </div>
                      <div
                        data-testid="diag-fxgap"
                        className={`mt-0.5 font-mono tabular-nums text-lg font-semibold ${
                          s.fxGap >= 60
                            ? 'text-red-400'
                            : s.fxGap >= 25
                              ? 'text-amber-400'
                              : 'text-emerald-400'
                        }`}
                      >
                        {formatNumber(s.fxGap, 1)}%
                      </div>
                      <div
                        data-testid="diag-fx-pair"
                        className="mt-0.5 text-[10.5px] font-mono tabular-nums text-slate-300 whitespace-nowrap"
                      >
                        Of. ${formatFx(s.officialFx)} / Fin. ${formatFx(s.financialFx)}
                      </div>
                    </div>

                    <div className="p-3 border-b border-[#1E2636]">
                      <div className="text-[11px] text-slate-400">Tasa Pases Pasivos</div>
                      <div
                        data-testid="diag-rate"
                        className="mt-0.5 font-mono tabular-nums text-lg font-semibold text-slate-100"
                      >
                        {s.policyRateTna}% TNA
                      </div>
                      <div
                        className={`mt-0.5 text-[10.5px] font-mono tabular-nums whitespace-nowrap ${
                          realRateDiff < 0 ? 'text-red-400' : 'text-emerald-400'
                        }`}
                      >
                        TEM {formatNumber(s.policyRateTem, 1)}% · Real {formatSignedDelta(realRateDiff, 1, 'pp')}
                      </div>
                    </div>

                    {/* Row 2 */}
                    <div className="p-3">
                      <div className="text-[11px] text-slate-400">Pasivos Remunerados</div>
                      <div
                        data-testid="diag-liabilities"
                        className={`mt-0.5 font-mono tabular-nums text-base font-semibold ${
                          remRatioPct >= 130
                            ? 'text-red-400'
                            : remRatioPct >= 75
                              ? 'text-amber-400'
                              : 'text-slate-100'
                        }`}
                      >
                        {remRatioPct}% de la Base
                      </div>
                      <div className="mt-0.5 text-[10.5px] font-mono tabular-nums text-slate-400 whitespace-nowrap">
                        ${formatNumber(s.remuneratedLiabilitiesTrn, 1)} B / Base ${formatNumber(s.monetaryBaseTrn, 1)} B
                      </div>
                    </div>

                    <div className="p-3">
                      <div className="flex items-center justify-between gap-1 text-[11px] text-slate-400">
                        <span>Credibilidad BCRA</span>
                        {activeArchetypeSpec.initialCredibilityDelta !== 0 && (
                          <span
                            className={`font-mono text-[10px] ${
                              activeArchetypeSpec.initialCredibilityDelta > 0
                                ? 'text-emerald-400'
                                : 'text-red-400'
                            }`}
                          >
                            {activeArchetypeSpec.initialCredibilityDelta > 0 ? '+' : ''}
                            {activeArchetypeSpec.initialCredibilityDelta} perfil
                          </span>
                        )}
                      </div>
                      <div
                        data-testid="diag-credibility"
                        className={`mt-0.5 font-mono tabular-nums text-base font-semibold ${
                          s.credibility <= 25
                            ? 'text-red-400'
                            : s.credibility <= 45
                              ? 'text-amber-400'
                              : 'text-emerald-400'
                        }`}
                      >
                        {s.credibility}%
                      </div>
                      <div className="mt-0.5 text-[10.5px] font-mono tabular-nums text-slate-400">
                        Tensión política {s.politicalTension}%
                      </div>
                    </div>

                    <div className="p-3">
                      <div className="text-[11px] text-slate-400">Actividad Económica</div>
                      <div
                        data-testid="diag-activity"
                        className={`mt-0.5 font-mono tabular-nums text-base font-semibold ${
                          s.activityIndex < 90
                            ? 'text-red-400'
                            : s.activityIndex < 96
                              ? 'text-amber-400'
                              : 'text-emerald-400'
                        }`}
                      >
                        {formatNumber(s.activityIndex, 1)} pts
                      </div>
                      <div className="mt-0.5 text-[10.5px] font-mono tabular-nums text-slate-400">
                        ITCRM {formatNumber(s.itcrm, 1)} pts
                      </div>
                    </div>

                    <div className="p-3">
                      <div className="text-[11px] text-slate-400">
                        {s.treasuryDeficitTrn <= 0 ? 'Superávit y Encajes' : 'Déficit y Encajes'}
                      </div>
                      <div
                        className={`mt-0.5 font-mono tabular-nums text-base font-semibold ${
                          s.treasuryDeficitTrn <= 0 ? 'text-emerald-400' : 'text-slate-100'
                        }`}
                      >
                        {s.treasuryDeficitTrn <= 0
                          ? `+$${formatNumber(Math.abs(s.treasuryDeficitTrn), 2)} B/mes`
                          : `-$${formatNumber(s.treasuryDeficitTrn, 2)} B/mes`}
                      </div>
                      <div className="mt-0.5 text-[10.5px] font-mono tabular-nums text-slate-400">
                        Encajes bancarios {s.reserveRequirementPct}%
                      </div>
                    </div>
                  </div>
                </div>

                {/* Section 2: Randomized Cabinet, Global Context & Inherited Cepo Layers */}
                <div className="px-5 py-2.5 border-b border-[#1E2636] grid grid-cols-1 md:grid-cols-3 gap-4">
                  {/* Counterpart: Economy Minister (when BCRA) OR AI BCRA President (when Minister) */}
                  <div data-testid="diag-minister">
                    {selectedRole === 'economy-minister' ? (
                      <>
                        <div className="text-[11px] font-mono text-emerald-400 mb-0.5">
                          Presidente del BCRA (IA) y Congreso
                        </div>
                        <div className="text-xs font-semibold text-slate-100">
                          {AI_BCRA_PROFILES[selectedAiBcraProfile].name}{' '}
                          <span className="font-mono font-normal text-sky-400">
                            · {AI_BCRA_PROFILES[selectedAiBcraProfile].shortLabel}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[10.5px] text-slate-400 leading-snug">
                          {AI_BCRA_PROFILES[selectedAiBcraProfile].doctrineSummary}{' '}
                          {s.congress ? s.congress.summary : ''}
                        </p>
                      </>
                    ) : (
                      <>
                        <div className="text-[11px] font-mono text-slate-400 mb-0.5">
                          Ministro de Economía y Congreso
                        </div>
                        <div className="text-xs font-semibold text-slate-100">
                          {s.minister?.name}{' '}
                          <span className="font-mono font-normal text-amber-400">
                            · {s.minister?.profileLabel}
                            {s.minister?.partyAffiliation
                              ? ` (${POLITICAL_PARTY_CATALOG[s.minister.partyAffiliation].shortName})`
                              : ''}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[10.5px] text-slate-400 leading-snug">
                          {s.minister?.specialty ? `${s.minister.specialty}. ` : ''}
                          {s.congress
                            ? s.congress.summary
                            : s.minister?.mandateSummary}
                        </p>
                      </>
                    )}
                  </div>

                  {/* Global Context */}
                  <div
                    data-testid="diag-global"
                    className="md:border-l md:border-[#1E2636] md:pl-4"
                  >
                    <div className="text-[11px] font-mono text-slate-400 mb-0.5">
                      Entorno Externo Sorteado
                    </div>
                    <div className="flex items-center gap-3 text-xs font-mono tabular-nums">
                      <span>
                        <span className="text-slate-400">Fed </span>
                        <strong className="text-slate-100">
                          {formatNumber(s.globalContext.fedRatePct, 2)}%
                        </strong>
                      </span>
                      <span className="text-slate-600">·</span>
                      <span>
                        <span className="text-slate-400">Comm. </span>
                        <strong
                          className={
                            s.globalContext.commoditiesIndex >= 115
                              ? 'text-emerald-400'
                              : s.globalContext.commoditiesIndex <= 85
                                ? 'text-red-400'
                                : 'text-slate-100'
                          }
                        >
                          {s.globalContext.commoditiesIndex} pts
                        </strong>
                      </span>
                    </div>
                    <p className="mt-0.5 text-[10.5px] text-slate-400 leading-snug line-clamp-2">
                      {s.globalContext.summary}
                    </p>
                  </div>

                  {/* Inherited Cepo Layers */}
                  <div
                    data-testid="diag-cepo"
                    className="md:border-l md:border-[#1E2636] md:pl-4"
                  >
                    <div className="text-[11px] font-mono text-slate-400 mb-0.5">
                      Cepo Cambiario ({getRegimeLabel(s.exchangeRegime)})
                    </div>
                    <ul className="space-y-0.5 text-[10.5px]">
                      {cepoItems.map((item) => (
                        <li
                          key={item.label}
                          className="flex items-center justify-between gap-2 font-mono"
                        >
                          <span className="text-slate-300">{item.label}</span>
                          <span
                            className={`inline-flex items-center gap-1 font-semibold ${
                              item.active ? 'text-amber-400' : 'text-emerald-400'
                            }`}
                          >
                            {item.active ? (
                              <>
                                <Check className="w-3 h-3 shrink-0" aria-hidden="true" />
                                <span>Activo</span>
                              </>
                            ) : (
                              <>
                                <Minus className="w-3 h-3 shrink-0" aria-hidden="true" />
                                <span>Libre</span>
                              </>
                            )}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Section 3: Day-1 Shock & Dynamic Victory Objectives */}
                <div className="px-5 py-2.5 border-b border-[#1E2636] grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <div className="text-[11px] font-mono text-slate-400 mb-0.5">
                      Escenario de Apertura (Día 1)
                    </div>
                    <div className="text-xs font-semibold text-slate-100">
                      {activeScenario.initialShock.title}
                    </div>
                    <p className="mt-0.5 text-[10.5px] text-slate-400 leading-snug line-clamp-2">
                      {activeScenario.initialShock.description}
                    </p>
                  </div>

                  <div
                    data-testid="adaptive-victory-targets"
                    className="md:border-l md:border-[#1E2636] md:pl-4"
                  >
                    <div className="text-[11px] font-mono text-emerald-400 font-semibold mb-0.5">
                      {isShortFormat
                        ? `Objetivos del Desafío (12 Turnos · Cierre Mes ${s.month + 11})`
                        : isHistoricalFormat
                          ? `Objetivos Históricos (${activeScenario.mandateLengthMonths ?? 48} Meses · ${s.dateLabel})`
                          : `Objetivos de Victoria Adaptados (Cierre Mes 48 · ${TOTAL_MANDATE_MONTHS - s.month + 1}m)`}
                    </div>
                    {vt ? (
                      <div className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs font-mono tabular-nums text-slate-200">
                        <div>
                          <span className="text-slate-400">IPC: </span>
                          <strong className="text-emerald-300">
                            &lt; {formatNumber(vt.maxMonthlyInflationPct, 1)}%
                          </strong>
                        </div>
                        <div>
                          <span className="text-slate-400">Reservas: </span>
                          <strong className="text-emerald-300">
                            ≥ {formatUsdM(vt.minNetReservesUsdM)}
                          </strong>
                        </div>
                        <div>
                          <span className="text-slate-400">Actividad: </span>
                          <strong className="text-emerald-300">
                            &gt; {vt.minActivityIndex} pts
                          </strong>
                        </div>
                        {activeScenario.id === 'short-unify-no-reserves' ? (
                          <div>
                            <span className="text-slate-400">Cepo: </span>
                            <strong className="text-emerald-300">0/3 capas</strong>
                          </div>
                        ) : vt.minCredibility !== undefined ? (
                          <div>
                            <span className="text-slate-400">Cred.: </span>
                            <strong className="text-emerald-300">≥ {vt.minCredibility}%</strong>
                          </div>
                        ) : null}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-300">{activeScenario.victorySummary}</p>
                    )}
                  </div>
                </div>

                {/* Section 4: BCRA President Archetype Selector (BCRA President mode only) */}
                {selectedRole === 'bcra-president' && (
                  <div
                    aria-label="Arquetipo de Presidente del BCRA"
                    data-testid="president-archetype-selector"
                    className="px-5 py-2.5 border-b border-[#1E2636]"
                  >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-1.5">
                      <Shield className="w-3.5 h-3.5 text-amber-400 shrink-0" aria-hidden="true" />
                      <MacroTooltip tooltipKey="presidentArchetype" preferredPlacement="top">
                        <span className="text-xs font-mono font-semibold text-slate-200 tracking-wide">
                          Arquetipo de Presidente del BCRA
                        </span>
                      </MacroTooltip>
                    </div>
                    <span className="text-[11px] font-mono text-slate-400">
                      Ventaja y desventaja pasiva permanente
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                    {PRESIDENT_ARCHETYPE_LIST.map((arch) => {
                      const active = selectedArchetype === arch.id;
                      const activeAccent =
                        arch.badgeTone === 'cyan'
                          ? 'bg-sky-950/35 border-sky-500/75'
                          : arch.badgeTone === 'amber'
                            ? 'bg-amber-950/30 border-amber-500/75'
                            : 'bg-emerald-950/30 border-emerald-500/75';
                      const subtitleColor =
                        arch.badgeTone === 'cyan'
                          ? 'text-sky-400'
                          : arch.badgeTone === 'amber'
                            ? 'text-amber-400'
                            : 'text-emerald-400';

                      return (
                        <button
                          key={arch.id}
                          type="button"
                          data-testid={`archetype-btn-${arch.id}`}
                          aria-pressed={active}
                          onClick={() => {
                            setSelectedArchetype(arch.id);
                            setSelectedBcraIdentity(null);
                          }}
                          className={`text-left p-2.5 rounded-md border transition-colors cursor-pointer flex flex-col justify-between gap-1.5 ${
                            active
                              ? activeAccent
                              : 'bg-[#0D111A] border-[#1E2636] hover:border-[#324059]'
                          }`}
                        >
                          <div>
                            <div className="flex items-center justify-between gap-1.5">
                              <span className="font-display text-xs font-semibold text-slate-100 whitespace-nowrap truncate">
                                {arch.shortLabel}
                              </span>
                              <span className={`font-mono text-[10px] font-semibold shrink-0 ${subtitleColor}`}>
                                {arch.subtitle}
                              </span>
                            </div>

                            <div className="mt-1.5 space-y-1 text-[10.5px] leading-snug">
                              <div className="text-emerald-300">
                                <span className="font-mono font-semibold text-emerald-400">+ </span>
                                {arch.advantageDetail}
                              </div>
                              <div className="text-red-300/90">
                                <span className="font-mono font-semibold text-red-400">− </span>
                                {arch.disadvantageDetail}
                              </div>
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Tu Identidad en el BCRA */}
                  <div className="mt-2.5 pt-2.5 border-t border-[#1A2230]" data-testid="bcra-identity-selector">
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="text-[11px] font-mono font-semibold text-slate-300">
                        Tu Identidad en el BCRA
                      </span>
                      <div className="flex items-center gap-2 text-[10px] font-mono text-slate-400">
                        <span>
                          {selectedBcraIdentity
                            ? REAL_BCRA_GOVERNOR_CATALOG[selectedBcraIdentity].name
                            : 'Titular genérico por arquetipo'}
                        </span>
                        {selectedBcraIdentity && (
                          <button
                            type="button"
                            onClick={() => setSelectedBcraIdentity(null)}
                            className="text-amber-400 hover:text-amber-300 underline cursor-pointer"
                          >
                            Quitar
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                      {REAL_BCRA_GOVERNOR_LIST.map((gov) => {
                        const active = selectedBcraIdentity === gov.id;
                        return (
                          <button
                            key={gov.id}
                            type="button"
                            data-testid={`bcra-identity-btn-${gov.id}`}
                            aria-pressed={active}
                            title={`${gov.name} (${gov.specialty}) — ${gov.summary}`}
                            onClick={() => {
                              setSelectedBcraIdentity(gov.id);
                              setSelectedArchetype(gov.archetypeId);
                            }}
                            className={`text-left px-2.5 py-1.5 rounded-md border transition-colors cursor-pointer ${
                              active
                                ? 'bg-amber-950/35 border-amber-500/80'
                                : 'bg-[#0D111A] border-[#1E2636] hover:border-[#324059]'
                            }`}
                          >
                            <div className="text-[11px] font-semibold text-slate-100 truncate">
                              {gov.name}
                            </div>
                            <div className="text-[9.5px] font-mono text-amber-400/90 truncate">
                              {gov.specialty}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  </div>
                )}

                {/* Etapa 9: AI BCRA President Counterpart selector when playing as Economy Minister */}
                {selectedRole === 'economy-minister' && (
                  <div
                    aria-label="Perfil del Presidente del BCRA controlado por IA"
                    data-testid="ai-bcra-profile-selector"
                    className="px-5 py-2.5 border-b border-[#1E2636] bg-emerald-950/10"
                  >
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="text-xs font-mono font-semibold text-emerald-300 tracking-wide">
                        Contraparte BCRA (Controlada por IA)
                      </span>
                      <span className="text-[10.5px] font-mono text-slate-400">
                        Fija tasas de Pases, encajes y bandas según su doctrina
                      </span>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                      {AI_BCRA_PROFILE_LIST.map((prof) => {
                        const active = selectedAiBcraProfile === prof.id;
                        return (
                          <button
                            key={prof.id}
                            type="button"
                            data-testid={`ai-bcra-btn-${prof.id}`}
                            aria-pressed={active}
                            onClick={() => setSelectedAiBcraProfile(prof.id)}
                            className={`text-left p-2.5 rounded-md border transition-colors cursor-pointer ${
                              active
                                ? 'bg-emerald-950/40 border-emerald-500/80'
                                : 'bg-[#0D111A] border-[#1E2636] hover:border-[#324059]'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1.5">
                              <span className="font-display text-xs font-semibold text-slate-100">
                                {prof.name}
                              </span>
                              <span className="font-mono text-[10px] text-emerald-400">
                                {prof.shortLabel}
                              </span>
                            </div>
                            <p className="mt-1 text-[10.5px] text-slate-400 leading-snug">
                              {prof.doctrineSummary}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Section 3b: Selectable Real Argentine Economy Minister */}
                <div
                  aria-label="Selección de Ministro de Economía"
                  data-testid="minister-selector-panel"
                  className="px-5 py-2.5 border-b border-[#1E2636]"
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2">
                      <MacroTooltip tooltipKey="economyMinister" preferredPlacement="top">
                        <span className="text-xs font-mono font-semibold text-slate-200 tracking-wide">
                          {selectedRole === 'economy-minister'
                            ? 'Tu Identidad en el Palacio de Hacienda (Ministro)'
                            : 'Ministro de Economía (Palacio de Hacienda)'}
                        </span>
                      </MacroTooltip>
                    </div>
                    <div className="flex items-center gap-2 text-[10.5px] font-mono">
                      <span className="text-slate-400">
                        {selectedMinisterId ? 'Designado manualmente' : 'Sorteado según coyuntura'}
                      </span>
                      {selectedMinisterId && (
                        <button
                          type="button"
                          onClick={() => setSelectedMinisterId(null)}
                          className="text-amber-400 hover:text-amber-300 underline cursor-pointer"
                        >
                          Usar sorteo
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-4 gap-1.5">
                    {REAL_MINISTER_LIST.map((m) => {
                      const active = activeEffectiveMinisterId === m.id;
                      const partySpec = POLITICAL_PARTY_CATALOG[m.partyAffiliation];
                      return (
                        <button
                          key={m.id}
                          type="button"
                          data-testid={`minister-btn-${m.id}`}
                          aria-pressed={active}
                          onClick={() => setSelectedMinisterId(m.id)}
                          title={`${m.name} (${partySpec.name}) — ${m.specialty}. ${m.mandateSummary}`}
                          className={`text-left px-2.5 py-2 rounded-md border transition-colors cursor-pointer flex flex-col justify-between gap-1 ${
                            active
                              ? 'bg-amber-950/35 border-amber-500/80'
                              : 'bg-[#0D111A] border-[#1E2636] hover:border-[#324059]'
                          }`}
                        >
                          <div className="text-[11px] font-semibold text-slate-100 leading-tight truncate">
                            {m.name}
                          </div>
                          <div className="flex items-center justify-between gap-1 text-[9.5px] font-mono">
                            <span
                              className={
                                m.profile === 'orthodox-fiscal'
                                  ? 'text-sky-400'
                                  : m.profile === 'pro-consumption'
                                    ? 'text-amber-400'
                                    : 'text-emerald-400'
                              }
                            >
                              {partySpec.shortName}
                            </span>
                            <span className="text-slate-400 truncate">
                              {m.profile === 'orthodox-fiscal'
                                ? 'Ortodoxo'
                                : m.profile === 'pro-consumption'
                                  ? 'Pro-Consumo'
                                  : 'Pragmático'}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Footer Primary Action Bar */}
                <div className="px-5 py-2.5 bg-[#0E131D] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                  <div className="text-xs text-slate-400 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <span>
                      {selectedRole === 'economy-minister' ? 'Rol:' : 'Perfil:'}{' '}
                      <strong
                        className={selectedRole === 'economy-minister' ? 'text-emerald-300' : 'text-slate-100'}
                        data-testid="selected-archetype-summary"
                      >
                        {selectedRole === 'economy-minister'
                          ? `Ministro de Economía (BCRA IA: ${AI_BCRA_PROFILES[selectedAiBcraProfile].shortLabel})`
                          : selectedBcraIdentity
                            ? `${REAL_BCRA_GOVERNOR_CATALOG[selectedBcraIdentity].name} (${activeArchetypeSpec.shortLabel})`
                            : activeArchetypeSpec.shortLabel}
                      </strong>
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      Hacienda:{' '}
                      <strong className="text-amber-300" data-testid="selected-minister-summary">
                        {s.minister?.name ?? 'Luis Caputo'}
                      </strong>
                    </span>
                    <span aria-hidden="true">·</span>
                    {selectedRole === 'economy-minister' ? (
                      <span>
                        Programa:{' '}
                        <strong className="text-emerald-300">
                          {FISCAL_PROGRAM_META[selectedFiscalProgram].shortLabel}
                        </strong>
                      </span>
                    ) : (
                      <span>
                        Ancla:{' '}
                        <strong className="text-slate-200">
                          {NOMINAL_ANCHOR_META[selectedAnchor].shortLabel}
                        </strong>
                      </span>
                    )}
                    {selectedMode === 'sandbox' && (
                      <span className="text-sky-400 font-medium">· Laboratorio Sandbox</span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    {!isShortFormat && !isHistoricalFormat && (
                      <button
                        type="button"
                        onClick={handleReroll}
                        className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-md bg-[#171E2C] hover:bg-[#1F293B] border border-[#283347] text-slate-200 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5 text-amber-400 shrink-0" aria-hidden="true" />
                        <span>Nuevo Sorteo</span>
                      </button>
                    )}
                    <button
                      type="button"
                      data-testid={
                        isShortFormat
                          ? 'start-short-challenge-btn'
                          : isHistoricalFormat
                            ? 'start-historical-crisis-btn'
                            : 'start-generated-mandate-btn'
                      }
                      onClick={() => {
                        const launchMeta = {
                          fiscalProgram:
                            selectedRole === 'economy-minister' ? selectedFiscalProgram : undefined,
                          bcraIdentityName:
                            selectedRole === 'bcra-president' && selectedBcraIdentity
                              ? REAL_BCRA_GOVERNOR_CATALOG[selectedBcraIdentity].name
                              : undefined,
                        };
                        if (isShortFormat) {
                          onSelectScenario(
                            createShortChallengeScenario(
                              selectedShortChallengeId,
                              selectedArchetype,
                              selectedMinisterId ?? undefined
                            ),
                            'standard',
                            selectedAnchor,
                            selectedArchetype,
                            normalizedSeed || null,
                            selectedMinisterId,
                            selectedRole,
                            selectedAiBcraProfile,
                            launchMeta
                          );
                        } else if (isHistoricalFormat) {
                          onSelectScenario(
                            createHistoricalCrisisScenario(
                              selectedHistoricalId,
                              selectedArchetype,
                              selectedMinisterId ?? undefined
                            ),
                            selectedMode,
                            selectedAnchor,
                            selectedArchetype,
                            normalizedSeed || null,
                            selectedMinisterId,
                            selectedRole,
                            selectedAiBcraProfile,
                            launchMeta
                          );
                        } else {
                          onSelectScenario(
                            previewScenario,
                            selectedMode,
                            selectedAnchor,
                            selectedArchetype,
                            normalizedSeed || null,
                            selectedMinisterId,
                            selectedRole,
                            selectedAiBcraProfile,
                            launchMeta
                          );
                        }
                      }}
                      className={`inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-md font-semibold text-xs sm:text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 whitespace-nowrap cursor-pointer ${
                        !isShortFormat && selectedMode === 'sandbox'
                          ? 'bg-sky-500 hover:bg-sky-400 text-slate-950 focus-visible:outline-sky-400'
                          : selectedRole === 'economy-minister'
                            ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 focus-visible:outline-emerald-400'
                            : 'bg-amber-500 hover:bg-amber-400 text-slate-950 focus-visible:outline-amber-400'
                      }`}
                    >
                      <span>
                        {selectedRole === 'economy-minister'
                          ? isShortFormat
                            ? 'Iniciar Desafío en Hacienda (12 Turnos)'
                            : isHistoricalFormat
                              ? 'Asumir Hacienda en Crisis Histórica'
                              : selectedMode === 'sandbox'
                                ? 'Iniciar Sandbox en Hacienda'
                                : 'Asumir Ministerio de Economía'
                          : isShortFormat
                            ? 'Iniciar Desafío (12 Turnos)'
                            : isHistoricalFormat
                              ? 'Asumir BCRA en Crisis Histórica'
                              : selectedMode === 'sandbox'
                                ? 'Iniciar Laboratorio Sandbox'
                                : 'Asumir Presidencia del BCRA'}
                      </span>
                      <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </section>
            </div>
          </>
        ) : (
          /* Local Mandate History Ranking View */
          <section
            aria-label="Historial de Gestiones y Ranking Local"
            data-testid="mandate-history-panel"
            className="space-y-6"
          >
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#1E2636]">
              <div>
                <p className="text-xs font-mono text-amber-400 tracking-wide mb-2">
                  Archivo Histórico del Directorio · Ranking Local
                </p>
                <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-50">
                  Historial de Gestiones
                </h1>
                <p className="mt-1.5 text-sm text-slate-400">
                  Comparativa ordenada por puntaje total (0–1.000) de todos los mandatos finalizados en esta terminal.
                </p>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                {topScore !== null && (
                  <div className="px-3.5 py-2 rounded-md bg-[#111621] border border-[#222B3B] flex items-center gap-2.5">
                    <Trophy className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
                    <div className="text-right">
                      <div className="text-[10px] font-mono uppercase text-slate-400">Récord</div>
                      <div className="font-mono tabular-nums text-sm font-semibold text-amber-300">
                        {topScore.toLocaleString('es-AR')} pts
                      </div>
                    </div>
                  </div>
                )}

                {mandateHistory.length > 0 &&
                  (confirmClear ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          onClearMandateHistory();
                          setConfirmClear(false);
                        }}
                        data-testid="confirm-clear-history-btn"
                        className="px-3 py-2 rounded-md bg-red-600 hover:bg-red-500 text-white text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
                      >
                        Confirmar borrado
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmClear(false)}
                        className="px-2.5 py-2 rounded-md bg-[#171E2C] hover:bg-[#1F293B] border border-[#283347] text-slate-300 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer"
                      >
                        Cancelar
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmClear(true)}
                      data-testid="clear-history-btn"
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-[#171E2C] hover:bg-red-950/60 border border-[#283347] hover:border-red-700/60 text-slate-300 hover:text-red-200 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>Limpiar historial</span>
                    </button>
                  ))}
              </div>
            </div>

            {mandateHistory.length === 0 ? (
              <div
                data-testid="mandate-history-empty"
                className="p-10 bg-[#111621] border border-[#222B3B] rounded-lg text-center space-y-3"
              >
                <History className="w-8 h-8 text-slate-500 mx-auto" aria-hidden="true" />
                <h2 className="font-display text-lg font-semibold text-slate-100">
                  Sin gestiones finalizadas todavía
                </h2>
                <p className="text-sm text-slate-400 max-w-md mx-auto leading-relaxed">
                  Al completar un mandato de 48 meses o finalizar por destitución, el resultado se archivará automáticamente aquí con su arquetipo y puntaje total.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('scenarios')}
                  className="mt-2 inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>Configurar coyuntura y comenzar</span>
                  <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                </button>
              </div>
            ) : (
              <div className="border border-[#222B3B] rounded-lg overflow-x-auto bg-[#111621]">
                <table className="w-full text-xs border-collapse" data-testid="mandate-history-table">
                  <thead>
                    <tr className="bg-[#0E131D] text-slate-400 border-b border-[#1E2636]">
                      <th className="py-2.5 px-3 text-left font-mono font-medium">#</th>
                      <th className="py-2.5 px-3 text-left font-medium">Coyuntura</th>
                      <th className="py-2.5 px-3 text-left font-medium">Resultado</th>
                      <th className="py-2.5 px-3 text-right font-medium">Duración</th>
                      <th className="py-2.5 px-3 text-right font-medium">IPC Final</th>
                      <th className="py-2.5 px-3 text-right font-medium">Reservas Finales</th>
                      <th className="py-2.5 px-3 text-left font-medium">Arquetipo</th>
                      <th className="py-2.5 px-4 text-right font-medium">Puntaje</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1A2230]">
                    {mandateHistory.map((entry, idx) => {
                      const badge = getOutcomeBadge(entry.outcome);
                      return (
                        <tr
                          key={entry.id}
                          data-testid={`history-row-${idx}`}
                          className="hover:bg-[#161D2C] transition-colors"
                        >
                          <td className="py-3 px-3 font-mono tabular-nums text-slate-400">
                            {idx === 0 ? (
                              <span className="text-amber-400 font-semibold">#1</span>
                            ) : (
                              `#${idx + 1}`
                            )}
                          </td>
                          <td className="py-3 px-3 font-medium text-slate-100 whitespace-nowrap">
                            <div>{entry.scenarioName}</div>
                            {entry.competitiveSeed && (
                              <div className="text-[10px] font-mono text-amber-400/90">
                                Seed: {entry.competitiveSeed}
                              </div>
                            )}
                          </td>
                          <td
                            className={`py-3 px-3 font-mono text-[11px] font-medium whitespace-nowrap ${badge.colorClass}`}
                          >
                            {badge.label}
                          </td>
                          <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-300 whitespace-nowrap">
                            {entry.durationMonths} {entry.durationMonths === 1 ? 'mes' : 'meses'}
                          </td>
                          <td
                            className={`py-3 px-3 text-right font-mono tabular-nums whitespace-nowrap ${
                              entry.finalInflation < 2
                                ? 'text-emerald-400'
                                : entry.finalInflation >= 10
                                  ? 'text-red-400'
                                  : 'text-amber-300'
                            }`}
                          >
                            {formatNumber(entry.finalInflation, 1)}%
                          </td>
                          <td
                            className={`py-3 px-3 text-right font-mono tabular-nums whitespace-nowrap ${
                              entry.finalReservesUsdM >= 0 ? 'text-emerald-400' : 'text-red-400'
                            }`}
                          >
                            {formatUsdM(entry.finalReservesUsdM)}
                          </td>
                          <td className="py-3 px-3 text-slate-200 max-w-[220px] truncate">
                            {entry.archetype}
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-amber-400 whitespace-nowrap">
                            {entry.totalScore.toLocaleString('es-AR')}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
}
