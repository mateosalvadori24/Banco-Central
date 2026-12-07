import {
  deriveExchangeRegimeFromCepo,
  normalizeCepoLayers,
  normalizeSterilizationStrategy,
  safeClamp,
  safeFinite,
  sanitizeSnapshot,
} from '../engine/macroEngine';
import { SCENARIOS } from './scenarios';
import type {
  EconomicShock,
  GameMode,
  ImfAuditEvent,
  LegacyScenarioId,
  LiquidityAgreement,
  MacroSnapshot,
  MandateHistoryRecord,
  Milestone,
  PolicyDecision,
  PresidentArchetypeId,
  RofexContract,
  ScenarioConfig,
  ScenarioId,
  SectorMessages,
  SemestralRatingReport,
  TreasuryAuctionEvent,
  TurnLogEntry,
} from './types';

const VALID_SCENARIO_IDS = new Set<string>([
  ...Object.keys(SCENARIOS),
  'estabilizacion-ordenada',
  'equilibrio-fragil',
  'herencia-critica',
  'colapso-sistemico',
]);

function getLegacyScenarioFallback(id: ScenarioId): ScenarioConfig {
  if (id in SCENARIOS) {
    return SCENARIOS[id as LegacyScenarioId];
  }
  return SCENARIOS['herencia-critica'];
}

export const STORAGE_KEY = 'bcra_simulator_save_v1';
export const HISTORY_STORAGE_KEY = 'bcra_simulator_mandate_history_v1';
const MAX_HISTORY_RECORDS = 25;

export interface SavedMandateSession {
  version: 1;
  savedAtIso: string;
  runId?: string;
  scenarioId: ScenarioId;
  scenarioConfig?: ScenarioConfig;
  gameMode?: GameMode;
  presidentArchetype?: PresidentArchetypeId;
  history: MacroSnapshot[];
  trailingInflations: number[];
  unsterilizedLagQueueTrn: number[];
  activeRofexContracts: RofexContract[];
  activeAgreement: LiquidityAgreement | null;
  pendingImfAudit?: ImfAuditEvent | null;
  imfWaiversUsed?: number;
  latestImfNotice?: string | null;
  pendingAuction: TreasuryAuctionEvent | null;
  resolvedAuctionMonths: number[];
  latestAuctionNotice: string | null;
  currentShock: EconomicShock;
  sectorMessages: SectorMessages;
  advisorTip: string;
  policy: PolicyDecision;
  turnLogs: TurnLogEntry[];
  pendingRatingReport?: SemestralRatingReport | null;
  milestones?: Milestone[];
  turnShocks?: EconomicShock[];
}

export interface StorageAdapter {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

function getDefaultStorage(): StorageAdapter | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function saveMandateSession(
  session: Omit<SavedMandateSession, 'version' | 'savedAtIso'>,
  storage: StorageAdapter | null = getDefaultStorage()
): boolean {
  if (!storage) return false;
  try {
    const payload: SavedMandateSession = {
      ...session,
      version: 1,
      savedAtIso: new Date().toISOString(),
    };
    storage.setItem(STORAGE_KEY, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

export function loadMandateSession(
  storage: StorageAdapter | null = getDefaultStorage()
): SavedMandateSession | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedMandateSession>;
    if (
      !parsed ||
      parsed.version !== 1 ||
      !parsed.scenarioId ||
      !VALID_SCENARIO_IDS.has(parsed.scenarioId) ||
      !Array.isArray(parsed.history) ||
      parsed.history.length === 0 ||
      !parsed.policy ||
      !parsed.currentShock
    ) {
      return null;
    }

    const fallbackCfg = parsed.scenarioConfig ?? getLegacyScenarioFallback(parsed.scenarioId);
    const sanitizedHistory = parsed.history.map((snap) => sanitizeSnapshot(snap));
    const latestSnap = sanitizedHistory[sanitizedHistory.length - 1];
    const normalizedPolicyCepo = normalizeCepoLayers(
      parsed.policy.cepoLayers,
      parsed.policy.exchangeRegime ?? latestSnap.exchangeRegime
    );
    const normalizedPolicy: PolicyDecision = {
      ...parsed.policy,
      activeRepoRateTna: Math.round(
        safeClamp(
          parsed.policy.activeRepoRateTna ?? Math.min(230, parsed.policy.policyRateTna + 15),
          parsed.policy.policyRateTna,
          230,
          Math.min(230, parsed.policy.policyRateTna + 15)
        )
      ),
      cepoLayers: normalizedPolicyCepo,
      exchangeRegime: deriveExchangeRegimeFromCepo(normalizedPolicyCepo),
      sterilizationStrategy: normalizeSterilizationStrategy(parsed.policy.sterilizationStrategy),
    };

    return {
      version: 1,
      savedAtIso: typeof parsed.savedAtIso === 'string' ? parsed.savedAtIso : new Date().toISOString(),
      runId: typeof parsed.runId === 'string' ? parsed.runId : undefined,
      scenarioId: parsed.scenarioId,
      scenarioConfig: parsed.scenarioConfig,
      gameMode: parsed.gameMode === 'sandbox' ? 'sandbox' : 'standard',
      history: sanitizedHistory,
      trailingInflations: Array.isArray(parsed.trailingInflations)
        ? parsed.trailingInflations.filter((v) => Number.isFinite(v))
        : fallbackCfg.trailingMonthlyInflations,
      unsterilizedLagQueueTrn: Array.isArray(parsed.unsterilizedLagQueueTrn)
        ? parsed.unsterilizedLagQueueTrn.filter((v) => Number.isFinite(v))
        : [],
      activeRofexContracts: Array.isArray(parsed.activeRofexContracts) ? parsed.activeRofexContracts : [],
      activeAgreement: parsed.activeAgreement ?? null,
      pendingImfAudit: parsed.pendingImfAudit ?? null,
      imfWaiversUsed: Math.max(0, Math.min(2, Math.round(safeFinite(parsed.imfWaiversUsed ?? 0, 0)))),
      latestImfNotice: typeof parsed.latestImfNotice === 'string' ? parsed.latestImfNotice : null,
      pendingAuction: parsed.pendingAuction ?? null,
      resolvedAuctionMonths: Array.isArray(parsed.resolvedAuctionMonths) ? parsed.resolvedAuctionMonths : [],
      latestAuctionNotice: typeof parsed.latestAuctionNotice === 'string' ? parsed.latestAuctionNotice : null,
      currentShock: parsed.currentShock,
      sectorMessages: parsed.sectorMessages ?? fallbackCfg.initialSectorMessages,
      advisorTip:
        typeof parsed.advisorTip === 'string'
          ? parsed.advisorTip
          : fallbackCfg.initialAdvisorTip,
      policy: normalizedPolicy,
      turnLogs: Array.isArray(parsed.turnLogs) ? parsed.turnLogs : [],
      pendingRatingReport: parsed.pendingRatingReport ?? null,
      milestones: Array.isArray(parsed.milestones) ? parsed.milestones : [],
      turnShocks: Array.isArray(parsed.turnShocks) ? parsed.turnShocks : [],
    };
  } catch {
    return null;
  }
}

export function clearMandateSession(storage: StorageAdapter | null = getDefaultStorage()): void {
  if (!storage) return;
  try {
    storage.removeItem(STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

const VALID_OUTCOMES = new Set<MandateHistoryRecord['outcome']>([
  'victory',
  'term-completed-partial',
  'gameover-hyperinflation',
  'gameover-default',
  'gameover-dismissed',
]);

function sanitizeHistoryRecord(raw: Partial<MandateHistoryRecord>): MandateHistoryRecord | null {
  if (
    !raw ||
    typeof raw.id !== 'string' ||
    !raw.id ||
    !raw.scenarioId ||
    !VALID_SCENARIO_IDS.has(raw.scenarioId) ||
    !raw.outcome ||
    !VALID_OUTCOMES.has(raw.outcome)
  ) {
    return null;
  }

  return {
    id: raw.id,
    completedAtIso:
      typeof raw.completedAtIso === 'string' ? raw.completedAtIso : new Date().toISOString(),
    scenarioId: raw.scenarioId,
    scenarioName:
      typeof raw.scenarioName === 'string' && raw.scenarioName.trim()
        ? raw.scenarioName
        : getLegacyScenarioFallback(raw.scenarioId).name,
    durationMonths: Math.round(safeClamp(Number(raw.durationMonths), 1, 48, 1)),
    outcome: raw.outcome,
    finalInflation: Number(safeClamp(Number(raw.finalInflation), 0.1, 60, 2.5).toFixed(1)),
    finalReservesUsdM: Math.round(safeClamp(Number(raw.finalReservesUsdM), -25000, 120000, 0)),
    finalActivityIndex: Number(safeClamp(Number(raw.finalActivityIndex), 60, 130, 100).toFixed(1)),
    archetype:
      typeof raw.archetype === 'string' && raw.archetype.trim()
        ? raw.archetype.trim()
        : 'Pragmático Equilibrista',
    totalScore: Math.round(safeClamp(safeFinite(Number(raw.totalScore), 0), 0, 1000, 0)),
  };
}

function sortHistoryRecords(records: MandateHistoryRecord[]): MandateHistoryRecord[] {
  return [...records].sort((a, b) => {
    if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
    return b.completedAtIso.localeCompare(a.completedAtIso);
  });
}

export function loadMandateHistory(
  storage: StorageAdapter | null = getDefaultStorage()
): MandateHistoryRecord[] {
  if (!storage) return [];
  try {
    const raw = storage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const cleaned = parsed
      .map((item) => sanitizeHistoryRecord(item as Partial<MandateHistoryRecord>))
      .filter((item): item is MandateHistoryRecord => item !== null);
    return sortHistoryRecords(cleaned).slice(0, MAX_HISTORY_RECORDS);
  } catch {
    return [];
  }
}

export function upsertMandateHistoryRecord(
  record: MandateHistoryRecord,
  storage: StorageAdapter | null = getDefaultStorage()
): MandateHistoryRecord[] {
  const sanitized = sanitizeHistoryRecord(record);
  const existing = loadMandateHistory(storage);
  if (!sanitized) return existing;

  const filtered = existing.filter((item) => item.id !== sanitized.id);
  const next = sortHistoryRecords([sanitized, ...filtered]).slice(0, MAX_HISTORY_RECORDS);

  if (storage) {
    try {
      storage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore quota/storage errors
    }
  }
  return next;
}

export function clearMandateHistory(storage: StorageAdapter | null = getDefaultStorage()): void {
  if (!storage) return;
  try {
    storage.removeItem(HISTORY_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}
