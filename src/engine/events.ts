import { normalizeTemporalCashState } from './temporalCashEngine';
import {
  EVENTS_POOL_32,
  EVENTS_POOL_COUNT,
  EVENTS_POOL_FOLLOWUPS,
  EVENTS_POOL_THEMATIC_GROUPS,
} from './eventsPool';
import type {
  ActiveSystemicEvent,
  ClimaCicloMutator,
  ClimaSocialPoliticoMutator,
  ContextoGlobalMutator,
  EventDirectorState,
  MacroSnapshot,
  PlayerRole,
  ResolvedSystemicEventRecord,
  ScheduledFollowUpEvent,
  SystemicEventCategory,
  SystemicEventDefinition,
  SystemicEventEffectDelta,
  SystemicEventOption,
  SystemicEventSeverity,
  WorldSeedMutators,
} from '../simulation/types';

export type { SystemicEventDefinition };
export {
  EVENTS_POOL_32,
  EVENTS_POOL_COUNT,
  EVENTS_POOL_FOLLOWUPS,
  EVENTS_POOL_THEMATIC_GROUPS,
};

// ============================================================================
// 1. SEEDED PRNG & WORLD SEED / HIDDEN MUTATORS
// ============================================================================

const CLIMA_VALUES: ClimaCicloMutator[] = ['LA_NINA_SEVERA', 'NEUTRO', 'COSECHA_RECORD'];
const GLOBAL_VALUES: ContextoGlobalMutator[] = ['VIENTO_DE_COLA', 'ESTABLE', 'SHOCK_EXTERNO_FED'];
const SOCIAL_VALUES: ClimaSocialPoliticoMutator[] = [
  'CONFLICTIVIDAD_ALTA',
  'EQUILIBRADO',
  'CONSENSUAL',
];

export const SYSTEMIC_EVENT_CATEGORY_LABELS: Record<SystemicEventCategory, string> = {
  CAMBIARIO: 'Cambiario',
  FISCAL: 'Fiscal',
  GREMIAL: 'Gremial',
  EXTERNO: 'Externo',
  JUDICIAL: 'Judicial',
  PRODUCTIVO: 'Productivo',
  CISNE_NEGRO: 'Cisne Negro',
  CISNE_BLANCO: 'Cisne Blanco',
};

let seedSequenceCounter = 0;

function clamp(val: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(val)) return fallback;
  return Math.max(min, Math.min(max, val));
}

function round1(val: number): number {
  return Math.round(val * 10) / 10;
}

function round2(val: number): number {
  return Math.round(val * 100) / 100;
}

/** Deterministic FNV-1a 32-bit hash for seed mixing */
export function hashEventSeed(input: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

/** Mulberry32 deterministic PRNG returning [0, 1) */
export function createSeededEventRng(seedKey: string): () => number {
  let state = hashEventSeed(seedKey) || 0x9e3779b9;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Generates a unique random worldSeed for every fresh game session */
export function generateRandomWorldSeed(): string {
  seedSequenceCounter += 1;
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const r1 = Math.floor(Math.random() * 1e9);
  const r2 = Math.floor(Math.random() * 1e9);
  const entropy = `${Date.now()}-${seedSequenceCounter}-${r1}-${r2}`;
  const rng = createSeededEventRng(entropy);
  const block = (len: number) => {
    let out = '';
    for (let i = 0; i < len; i++) {
      out += alphabet[Math.floor(rng() * alphabet.length) % alphabet.length];
    }
    return out;
  };
  return `WLD-${block(4)}-${block(4)}`;
}

/** Rolls the 3 hidden run-level mutators deterministically from worldSeed */
export function rollHiddenWorldMutators(worldSeed: string): WorldSeedMutators {
  const rng = createSeededEventRng(`${worldSeed}::hidden-mutators-v1`);
  const climaCiclo = CLIMA_VALUES[Math.floor(rng() * CLIMA_VALUES.length) % CLIMA_VALUES.length];
  const contextoGlobal =
    GLOBAL_VALUES[Math.floor(rng() * GLOBAL_VALUES.length) % GLOBAL_VALUES.length];
  const climaSocialPolitico =
    SOCIAL_VALUES[Math.floor(rng() * SOCIAL_VALUES.length) % SOCIAL_VALUES.length];
  return {
    climaCiclo,
    contextoGlobal,
    climaSocialPolitico,
  };
}

export function createInitialEventDirectorState(worldSeed?: string): EventDirectorState {
  const safeSeed =
    worldSeed && worldSeed.trim().length > 0 ? worldSeed.trim().toUpperCase() : generateRandomWorldSeed();
  return {
    worldSeed: safeSeed,
    mutators: rollHiddenWorldMutators(safeSeed),
    triggeredEventIds: [],
    lastTriggeredMonthByEventId: {},
    recentEventCategories: [],
    silenceTurnsRemaining: 0,
    scheduledFollowUps: [],
    resolvedHistory: [],
    lastBaseProbabilityPct: 42,
    lastDirectorNote: null,
  };
}

export function normalizeEventDirectorState(
  raw: Partial<EventDirectorState> | undefined,
  fallbackWorldSeed?: string
): EventDirectorState {
  const seed =
    raw?.worldSeed && raw.worldSeed.trim().length > 0
      ? raw.worldSeed.trim().toUpperCase()
      : fallbackWorldSeed && fallbackWorldSeed.trim().length > 0
        ? fallbackWorldSeed.trim().toUpperCase()
        : generateRandomWorldSeed();

  const fallbackMutators = rollHiddenWorldMutators(seed);
  const mutators: WorldSeedMutators = {
    climaCiclo: CLIMA_VALUES.includes(raw?.mutators?.climaCiclo as ClimaCicloMutator)
      ? (raw!.mutators!.climaCiclo as ClimaCicloMutator)
      : fallbackMutators.climaCiclo,
    contextoGlobal: GLOBAL_VALUES.includes(raw?.mutators?.contextoGlobal as ContextoGlobalMutator)
      ? (raw!.mutators!.contextoGlobal as ContextoGlobalMutator)
      : fallbackMutators.contextoGlobal,
    climaSocialPolitico: SOCIAL_VALUES.includes(
      raw?.mutators?.climaSocialPolitico as ClimaSocialPoliticoMutator
    )
      ? (raw!.mutators!.climaSocialPolitico as ClimaSocialPoliticoMutator)
      : fallbackMutators.climaSocialPolitico,
  };

  return {
    worldSeed: seed,
    mutators,
    triggeredEventIds: Array.isArray(raw?.triggeredEventIds)
      ? Array.from(new Set(raw.triggeredEventIds.map(String)))
      : [],
    lastTriggeredMonthByEventId:
      raw?.lastTriggeredMonthByEventId && typeof raw.lastTriggeredMonthByEventId === 'object'
        ? { ...raw.lastTriggeredMonthByEventId }
        : {},
    recentEventCategories: Array.isArray(raw?.recentEventCategories)
      ? (raw.recentEventCategories.slice(0, 8) as SystemicEventCategory[])
      : [],
    silenceTurnsRemaining: Math.max(0, Math.min(3, Math.round(raw?.silenceTurnsRemaining ?? 0))),
    scheduledFollowUps: Array.isArray(raw?.scheduledFollowUps)
      ? raw.scheduledFollowUps.slice(0, 12)
      : [],
    resolvedHistory: Array.isArray(raw?.resolvedHistory) ? raw.resolvedHistory.slice(0, 24) : [],
    lastBaseProbabilityPct: Math.round(clamp(raw?.lastBaseProbabilityPct ?? 42, 35, 65, 42)),
    lastDirectorNote: raw?.lastDirectorNote ?? null,
  };
}

// ============================================================================
// 2. SYSTEMIC EVENT CATALOG (7 CATEGORIES + BRANCHING FOLLOW-UP CHAINS)
// ============================================================================

const LEGACY_SYSTEMIC_EVENTS_CATALOG: SystemicEventDefinition[] = [
  // --------------------------------------------------------------------------
  // CAMBIARIO
  // --------------------------------------------------------------------------
  {
    id: 'corrida-ccl-fondos-exterior',
    category: 'CAMBIARIO',
    severity: 'critical',
    isUnique: false,
    cooldownTurns: 12,
    eligibleRoles: ['bcra-president', 'economy-minister'],
    title: 'Desarme Coordinado de Fondos Offshore en el CCL',
    summary:
      'Dos fondos institucionales del exterior liquidan posiciones en pesos y demandan contado con liquidación en bloque, tensionando la brecha y la mesa cambiaria.',
    sourceDesk: 'Mesa de Cambios · City Porteña',
    baseWeight: 1.25,
    mutatorMultipliers: {
      contextoGlobal: { SHOCK_EXTERNO_FED: 1.75, VIENTO_DE_COLA: 0.65 },
      climaSocialPolitico: { CONFLICTIVIDAD_ALTA: 1.25 },
    },
    computeStateAffinity: (s) => {
      const gapHigh = s.fxGap >= 25;
      const resLow = s.netReservesUsdM < 1500;
      const mult = (gapHigh ? 1.8 : 0.9) * (resLow ? 1.55 : 0.95);
      return {
        multiplier: mult,
        reason: gapHigh
          ? `Brecha tensionada en ${s.fxGap.toFixed(1)}% con reservas netas en USD ${Math.round(s.netReservesUsdM)}M.`
          : 'Rebalanceo táctico de carteras financieras externas.',
      };
    },
    buildOptions: (role) =>
      role === 'bcra-president'
        ? [
            {
              id: 'intervenir-rofex-contener',
              label: 'Intervenir en Futuros ROFEX y Absorber Pesos',
              jurisdictionTag: 'Atribución BCRA',
              description:
                'Vendé cobertura a 60 días y esterilizá liquidez intradiaria para quebrar la expectativa de salto cambiario.',
              tradeOffSummary: 'Brecha -4,2 pp · Credibilidad +2 · Reservas -USD 220M',
              tone: 'sky',
              effects: { fxGap: -4.2, credibility: 2, netReservesUsdM: -220, remInflation3m: -0.2 },
            },
            {
              id: 'endurecer-parking-cnv',
              label: 'Coordinar Endurecimiento de Parking Financiero',
              jurisdictionTag: 'Normativa Cambiaria BCRA',
              description:
                'Frená el flujo en pantalla con más plazo de tenencia para bonos CCL sin quemar reservas netas hoy.',
              tradeOffSummary: 'Reservas +USD 90M · Brecha -1,4 pp · Riesgo País +45 pb · Riesgo de secuela aduanera',
              tone: 'amber',
              effects: { netReservesUsdM: 90, fxGap: -1.4, countryRiskBps: 45, credibility: -2 },
              followUpEventId: 'subfacturacion-aduanera-masiva',
              followUpDelayRange: [2, 5],
              followUpHint: 'Restringir el acceso bursátil suele disparar distorsiones en Aduana en 2–5 turnos.',
            },
            {
              id: 'dejar-correr-brecha',
              label: 'Preservar Reservas y Dejar Absorber al Precio',
              jurisdictionTag: 'Atribución BCRA',
              description:
                'No regales divisas en el mercado financiero; dejá que el CCL encuentre equilibrio solo.',
              tradeOffSummary: 'Reservas USD 0 · Brecha +4,8 pp · Riesgo de remarcación mayorista diferida',
              tone: 'red',
              effects: { fxGap: 4.8, monthlyInflation: 0.35, countryRiskBps: 30 },
              followUpEventId: 'recalentamiento-listas-mayoristas',
              followUpDelayRange: [2, 5],
              followUpHint: 'El salto del financiero suele trasladarse a listas mayoristas en 2–5 turnos.',
            },
          ]
        : [
            {
              id: 'licitar-dollar-linked',
              label: 'Abrir Ventana Extra de Bonos Dollar-Linked',
              jurisdictionTag: 'Atribución Hacienda',
              description:
                'Ofrecé cobertura vinculada al tipo de cambio oficial desde el Tesoro para aspirar los pesos que buscan CCL.',
              tradeOffSummary: 'Brecha -3,8 pp · Caja CUT +$0,30 B · Riesgo País -20 pb',
              tone: 'emerald',
              effects: { fxGap: -3.8, cajaCUT: 0.3, countryRiskBps: -20, credibility: 2 },
            },
            {
              id: 'anunciar-sobrecumplimiento-fiscal',
              label: 'Anunciar Recorte Adicional y Ancla Fiscal',
              jurisdictionTag: 'Atribución Hacienda',
              description:
                'Comprometete a sobrecumplir la meta primaria del trimestre para absorber pesos vía superávit.',
              tradeOffSummary: 'Brecha -2,5 pp · Déficit -$0,18 B · Actividad -0,45 pts · Tensión +4',
              tone: 'sky',
              effects: {
                fxGap: -2.5,
                treasuryDeficitTrn: -0.18,
                activityIndex: -0.45,
                politicalTension: 4,
                credibility: 2,
              },
            },
            {
              id: 'sostener-calma-sin-medidas',
              label: 'Evitar Intervención Fiscal y Esperar Cosecha',
              jurisdictionTag: 'Atribución Hacienda',
              description:
                'Mantené el programa sin cambios para no pagar tasa extra en deuda soberana.',
              tradeOffSummary: 'Costo fiscal $0 · Brecha +4,4 pp · Riesgo de traslado a listas mayoristas',
              tone: 'red',
              effects: { fxGap: 4.4, monthlyInflation: 0.3, countryRiskBps: 35 },
              followUpEventId: 'recalentamiento-listas-mayoristas',
              followUpDelayRange: [2, 5],
              followUpHint: 'La brecha ampliada presiona las listas mayoristas en 2–5 turnos.',
            },
          ],
  },
  {
    id: 'rulo-cambiario-brecha',
    category: 'CAMBIARIO',
    severity: 'warning',
    isUnique: false,
    cooldownTurns: 11,
    eligibleRoles: ['bcra-president', 'economy-minister'],
    title: 'Arbitraje Masivo ("Rulo") entre Dólar Oficial y Financiero',
    summary:
      'Operadores minoristas y mesas pymes detectaron una ventana de arbitraje entre dólar ahorro/tarjeta y MEP, drenando divisas del MULC.',
    sourceDesk: 'Supervisión Cambiaria · SEFyC',
    baseWeight: 1.05,
    computeStateAffinity: (s) => ({
      multiplier: s.fxGap >= 20 ? 1.7 : 0.75,
      reason: `Brecha de ${s.fxGap.toFixed(1)}% incentiva arbitraje financiero de corto plazo.`,
    }),
    buildOptions: (role) =>
      role === 'bcra-president'
        ? [
            {
              id: 'cruzar-bases-com-a',
              label: 'Emitir Com. "A" con Restricción Cruzada 90 Días',
              jurisdictionTag: 'Normativa BCRA',
              description:
                'Impedí operar MEP/CCL a quienes accedan al MULC durante 90 días y cortá la sangría de reservas.',
              tradeOffSummary: 'Reservas +USD 240M · Brecha +1,8 pp · Riesgo de secuela en Aduana',
              tone: 'amber',
              effects: { netReservesUsdM: 240, fxGap: 1.8, countryRiskBps: 25 },
              followUpEventId: 'subfacturacion-aduanera-masiva',
              followUpDelayRange: [2, 5],
            },
            {
              id: 'subir-tasa-absorcion',
              label: 'Absorber Pesos vía Rueda Simultánea',
              jurisdictionTag: 'Política Monetaria BCRA',
              description:
                'Secá la liquidez excedente de corto plazo para desarmar el incentivo al arbitraje sin sumar cepo.',
              tradeOffSummary: 'Brecha -2,2 pp · Credibilidad +2 · Actividad -0,35 pts',
              tone: 'sky',
              effects: { fxGap: -2.2, credibility: 2, activityIndex: -0.35, netReservesUsdM: 110 },
            },
          ]
        : [
            {
              id: 'ajustar-percepcion-arca',
              label: 'Unificar Percepciones ARCA sobre Dólar Tarjeta',
              jurisdictionTag: 'Atribución Hacienda / ARCA',
              description:
                'Cerrá el arbitraje fiscal ajustando la percepción impositiva para igualar al MEP.',
              tradeOffSummary: 'Reservas +USD 210M · Caja CUT +$0,18 B · Tensión política +3',
              tone: 'emerald',
              effects: { netReservesUsdM: 210, cajaCUT: 0.18, politicalTension: 3, fxGap: -0.8 },
            },
            {
              id: 'fiscalizar-importadores-arca',
              label: 'Desplegar Operativo Aduana-ARCA sobre Mesas',
              jurisdictionTag: 'Atribución Hacienda / Aduana',
              description:
                'Auditá operaciones sospechosas sin alterar impuestos generales.',
              tradeOffSummary: 'Reservas +USD 130M · Seguridad Jurídica -2 · Credibilidad +1',
              tone: 'sky',
              effects: { netReservesUsdM: 130, seguridadJuridica: -2, credibility: 1 },
            },
          ],
  },
  {
    id: 'recalentamiento-listas-mayoristas',
    category: 'CAMBIARIO',
    severity: 'warning',
    isUnique: false,
    cooldownTurns: 10,
    isFollowUpOnly: true,
    eligibleRoles: ['bcra-president', 'economy-minister'],
    title: 'Secuela: Remarcación Mayorista por "Dólar de Reposición"',
    summary:
      'El salto previo de la brecha cambiaria terminó filtrándose en las listas mayoristas de alimentos e insumos industriales, acelerando las expectativas del mes.',
    sourceDesk: 'Relevamiento de Precios Mayoristas · IPIM',
    baseWeight: 1.0,
    computeStateAffinity: () => ({
      multiplier: 1,
      reason: 'Secuela diferida de la ampliación de brecha cambiaria.',
    }),
    buildOptions: (role) =>
      role === 'bcra-president'
        ? [
            {
              id: 'anclar-expectativas-tasa',
              label: 'Reforzar Señal de Tasa Real Positiva',
              jurisdictionTag: 'Atribución BCRA',
              description:
                'Ratificá el compromiso antiinflacionario y enfriá el pase a precios minoristas.',
              tradeOffSummary: 'IPC -0,45 pp · REM -0,35 pp · Actividad -0,40 pts · Credibilidad +3',
              tone: 'sky',
              effects: { monthlyInflation: -0.45, remInflation3m: -0.35, activityIndex: -0.4, credibility: 3 },
            },
            {
              id: 'absorber-choque-temporal',
              label: 'Aceptar Salto Puntual sin Recesión Adicional',
              jurisdictionTag: 'Atribución BCRA',
              description:
                'Evitá un sobreajuste monetario y absorbé el escalón de precios este mes.',
              tradeOffSummary: 'IPC +0,55 pp · REM +0,30 pp · Actividad +0,20 pts',
              tone: 'amber',
              effects: { monthlyInflation: 0.55, remInflation3m: 0.3, activityIndex: 0.2 },
            },
          ]
        : [
            {
              id: 'abrir-importacion-canasta',
              label: 'Habilitar Importación Rápida de Insumos y Alimentos',
              jurisdictionTag: 'Atribución Comercio / Hacienda',
              description:
                'Discipliná a los formadores de precios abriendo competencia externa en los rubros remarcados.',
              tradeOffSummary: 'IPC -0,50 pp · Reservas -USD 170M · Salario Real +0,8',
              tone: 'emerald',
              effects: { monthlyInflation: -0.5, netReservesUsdM: -170, realWageIndex: 0.8 },
            },
            {
              id: 'mesa-precios-referencia',
              label: 'Convocar Mesa de Referencia con Supermercados',
              jurisdictionTag: 'Atribución Hacienda',
              description:
                'Acordá topes voluntarios de 30 días en rubros sensibles sin tocar aranceles.',
              tradeOffSummary: 'IPC -0,15 pp · Credibilidad -1 · Tensión -2',
              tone: 'amber',
              effects: { monthlyInflation: -0.15, credibility: -1, politicalTension: -2 },
            },
          ],
  },
  {
    id: 'subfacturacion-aduanera-masiva',
    category: 'CAMBIARIO',
    severity: 'warning',
    isUnique: false,
    cooldownTurns: 10,
    isFollowUpOnly: true,
    eligibleRoles: ['bcra-president', 'economy-minister'],
    title: 'Secuela: Sobrefacturación de Importaciones y Drenaje en Aduana',
    summary:
      'Las trabas cambiarias previas incentivaron maniobras de sobrefacturación comercial y subfacturación de exportaciones, erosionando el saldo del MULC.',
    sourceDesk: 'Inteligencia Aduanera · Comercio Exterior',
    baseWeight: 1.0,
    computeStateAffinity: () => ({
      multiplier: 1,
      reason: 'Secuela diferida del endurecimiento de restricciones cambiarias.',
    }),
    buildOptions: (role) =>
      role === 'bcra-president'
        ? [
            {
              id: 'auditoria-sumarios-cambiarios',
              label: 'Abrir Sumarios Cambiarios y Suspender CUITs',
              jurisdictionTag: 'Ley Penal Cambiaria · BCRA',
              description:
                'Bloqueá el acceso al MULC de firmas detectadas con desvíos y recuperá divisas.',
              tradeOffSummary: 'Reservas +USD 290M · Credibilidad +2 · Actividad -0,25 pts',
              tone: 'sky',
              effects: { netReservesUsdM: 290, credibility: 2, activityIndex: -0.25 },
            },
            {
              id: 'descomprimir-normativa-com-a',
              label: 'Flexibilizar Parking y Descomprimir Brecha',
              jurisdictionTag: 'Normativa BCRA',
              description:
                'Atacá la causa raíz reduciendo el incentivo al desvío comercial.',
              tradeOffSummary: 'Brecha -2,6 pp · Seguridad Jurídica +3 · Reservas -USD 110M',
              tone: 'emerald',
              effects: { fxGap: -2.6, seguridadJuridica: 3, netReservesUsdM: -110 },
            },
          ]
        : [
            {
              id: 'valores-criterio-aduana',
              label: 'Restablecer Valores Criterio y Control Ex-Post ARCA',
              jurisdictionTag: 'Atribución Hacienda / Aduana',
              description:
                'Detectá desvíos de precios de transferencia con fiscalización digital sin frenar fábricas.',
              tradeOffSummary: 'Reservas +USD 310M · Caja CUT +$0,15 B · Seguridad Jurídica -1',
              tone: 'emerald',
              effects: { netReservesUsdM: 310, cajaCUT: 0.15, seguridadJuridica: -1 },
            },
            {
              id: 'acelerar-convergencia-cambiaria',
              label: 'Proponer Hoja de Ruta de Reducción de Brecha',
              jurisdictionTag: 'Atribución Hacienda',
              description:
                'Rebaja arancelaria focalizada y compromiso fiscal para descomprimir el incentivo al rulo.',
              tradeOffSummary: 'Brecha -2,2 pp · Seguridad Jurídica +3 · Caja CUT -$0,10 B',
              tone: 'sky',
              effects: { fxGap: -2.2, seguridadJuridica: 3, cajaCUT: -0.1 },
            },
          ],
  },

  // --------------------------------------------------------------------------
  // FISCAL
  // --------------------------------------------------------------------------
  {
    id: 'rebelion-gobernadores-coparticipacion',
    category: 'FISCAL',
    severity: 'critical',
    isUnique: false,
    cooldownTurns: 13,
    eligibleRoles: ['bcra-president', 'economy-minister'],
    title: 'Planteo Conjunto de Gobernadores por Caja y Coparticipación',
    summary:
      'Doce mandatarios provinciales advierten dificultades para pagar sueldos públicos y amenazan con frenar el quórum en el Congreso si Nación no libera fondos.',
    sourceDesk: 'Casa Rosada · Frente Federal',
    baseWeight: 1.15,
    mutatorMultipliers: {
      climaSocialPolitico: { CONFLICTIVIDAD_ALTA: 1.75, CONSENSUAL: 0.6 },
    },
    computeStateAffinity: (s) => {
      const floatHigh = (s.temporalCash?.cutCashFlow.deudaFlotanteTrn ?? 0) > 0.4;
      const tensionHigh = s.politicalTension >= 48;
      return {
        multiplier: (floatHigh ? 1.55 : 1.0) * (tensionHigh ? 1.45 : 0.9),
        reason: tensionHigh
          ? `Tensión política elevada (${Math.round(s.politicalTension)}%) y reclamos federales acumulados.`
          : 'Presión de tesorerías provinciales por transferencias.',
      };
    },
    buildOptions: (role) =>
      role === 'economy-minister'
        ? [
            {
              id: 'liberar-paquete-atn-acordado',
              label: 'Liberar Paquete de ATN Condicionado a Equilibrio',
              jurisdictionTag: 'Atribución Hacienda',
              description:
                'Asistí a las provincias dialoguistas a cambio de respaldo en el Congreso y compromiso de no emitir bonos.',
              tradeOffSummary: 'Caja CUT -$0,35 B · Tensión -9 · Riesgo País -25 pb',
              tone: 'emerald',
              effects: { cajaCUT: -0.35, politicalTension: -9, countryRiskBps: -25, treasuryDeficitTrn: 0.14 },
            },
            {
              id: 'canje-deuda-provincial-bonos',
              label: 'Ofrecer Reestructuración de Deudas con el FFFP',
              jurisdictionTag: 'Atribución Hacienda',
              description:
                'Aliviá vencimientos provinciales con el Fondo Fiduciario sin desembolsar efectivo de la CUT.',
              tradeOffSummary: 'Caja CUT $0 · Tensión -4 · Déficit +$0,08 B · Credibilidad +1',
              tone: 'sky',
              effects: { politicalTension: -4, treasuryDeficitTrn: 0.08, credibility: 1 },
            },
            {
              id: 'pisar-giros-ajuste-duro',
              label: 'Mantener Giros Discrecionales en Cero',
              jurisdictionTag: 'Atribución Hacienda',
              description:
                'Blindá la meta fiscal de Nación y dejá que cada gobernador ajuste su propio presupuesto.',
              tradeOffSummary: 'Caja CUT +$0,15 B · Tensión +11 · Riesgo de secuela de cuasimonedas provinciales',
              tone: 'red',
              effects: { cajaCUT: 0.15, politicalTension: 11, socialUnrestPct: 7 },
              followUpEventId: 'cuasimonedas-provinciales-oleada',
              followUpDelayRange: [2, 5],
              followUpHint: 'El ahogo de caja provincial puede gatillar emisión de cuasimonedas en 2–5 turnos.',
            },
          ]
        : [
            {
              id: 'rechazar-redescuentos-provinciales',
              label: 'Ratificar Prohibición de Redescuentos a Bancos Provinciales',
              jurisdictionTag: 'Carta Orgánica BCRA',
              description:
                'Defendé la independencia monetaria y evitá financiar indirectamente déficits subnacionales.',
              tradeOffSummary: 'Credibilidad +4 · Riesgo País -30 pb · Tensión +7 · Riesgo de cuasimonedas',
              tone: 'sky',
              effects: { credibility: 4, countryRiskBps: -30, politicalTension: 7 },
              followUpEventId: 'cuasimonedas-provinciales-oleada',
              followUpDelayRange: [2, 5],
              followUpHint: 'Sin asistencia bancaria, algunas provincias podrían evaluar bonos locales en 2–5 turnos.',
            },
            {
              id: 'habilitar-liquidez-transitoria-bancos',
              label: 'Autorizar Ventanilla de Pases Activos Garantizados',
              jurisdictionTag: 'Atribución BCRA',
              description:
                'Dá aire financiero a bancos públicos provinciales contra títulos líquidos con tasa de mercado.',
              tradeOffSummary: 'Tensión -5 · Actividad +0,30 pts · Credibilidad -2',
              tone: 'amber',
              effects: { politicalTension: -5, activityIndex: 0.3, credibility: -2 },
            },
          ],
  },
  {
    id: 'reclamo-cammesa-generadoras',
    category: 'FISCAL',
    severity: 'warning',
    isUnique: false,
    cooldownTurns: 12,
    eligibleRoles: ['bcra-president', 'economy-minister'],
    title: 'Ultimátum de Generadoras Eléctricas y CAMMESA por Pagos Atrasados',
    summary:
      'Las compañías de generación energética alertan que el atraso en liquidaciones y tarifas compromete la compra de combustibles para el despacho eléctrico.',
    sourceDesk: 'Secretaría de Energía · CAMMESA',
    baseWeight: 1.05,
    computeStateAffinity: (s) => {
      const repressed = s.inflacionReprimida ?? 0;
      const floatDebt = s.temporalCash?.cutCashFlow.deudaFlotanteTrn ?? 0;
      return {
        multiplier: repressed >= 5 || floatDebt > 0.3 ? 1.75 : 0.85,
        reason: `Colchón tarifario reprimido (${repressed.toFixed(1)}%) y obligaciones energéticas acumuladas.`,
      };
    },
    buildOptions: (role) =>
      role === 'economy-minister'
        ? [
            {
              id: 'pagar-cammesa-efectivo-cut',
              label: 'Regularizar Transferencias desde la CUT y Actualizar Tarifa',
              jurisdictionTag: 'Atribución Hacienda / Energía',
              description:
                'Cancelá la deuda corriente en efectivo y sincerá el componente generación para despejar el riesgo operativo.',
              tradeOffSummary: 'Caja CUT -$0,32 B · IPC +0,35 pp · Seguridad Jurídica +4 · Riesgo País -25 pb',
              tone: 'emerald',
              effects: { cajaCUT: -0.32, monthlyInflation: 0.35, seguridadJuridica: 4, countryRiskBps: -25 },
            },
            {
              id: 'diferir-pago-bono-largo',
              label: 'Diferir Deuda con Bono Largo y Sostener Tarifas Pisadas',
              jurisdictionTag: 'Atribución Hacienda',
              description:
                'Cuidá la caja líquida y el IPC de corto plazo pateando el pago a las generadoras.',
              tradeOffSummary: 'Caja CUT +$0,12 B · Deuda flotante +$0,28 B · Riesgo de cortes de energía en 2–5 turnos',
              tone: 'red',
              effects: { cajaCUT: 0.12, deudaFlotanteTrn: 0.28, seguridadJuridica: -4 },
              followUpEventId: 'cortes-energia-pico-demanda',
              followUpDelayRange: [2, 5],
              followUpHint: 'Desfinanciar a las generadoras puede disparar cortes eléctricos industriales en 2–5 turnos.',
            },
          ]
        : [
            {
              id: 'priorizar-divisas-gnl-mulc',
              label: 'Priorizar Acceso al MULC para Importación de Combustibles',
              jurisdictionTag: 'Atribución Cambiaria BCRA',
              description:
                'Asegurá dólares oportunos para los cargamentos energéticos y evitá cuellos de botella fabriles.',
              tradeOffSummary: 'Reservas -USD 240M · Actividad +0,40 pts · Tensión -3',
              tone: 'sky',
              effects: { netReservesUsdM: -240, activityIndex: 0.4, politicalTension: -3 },
            },
            {
              id: 'mantener-plazos-mulc-energia',
              label: 'Sostener Cuotificación MULC para Preservar Reservas',
              jurisdictionTag: 'Atribución BCRA',
              description:
                'No alteres el cronograma de pagos de importaciones energéticas pese al reclamo de las generadoras.',
              tradeOffSummary: 'Reservas USD 0 · Riesgo de cortes energéticos en 2–5 turnos',
              tone: 'amber',
              effects: { credibility: 1, politicalTension: 3 },
              followUpEventId: 'cortes-energia-pico-demanda',
              followUpDelayRange: [2, 5],
            },
          ],
  },
  {
    id: 'cuasimonedas-provinciales-oleada',
    category: 'FISCAL',
    severity: 'critical',
    isUnique: true,
    cooldownTurns: 16,
    isFollowUpOnly: true,
    eligibleRoles: ['bcra-president', 'economy-minister'],
    title: 'Secuela: Lanzamiento de Cuasimonedas Provinciales en el Interior',
    summary:
      'Ante la asfixia de caja tras el recorte previo de giros, dos provincias anuncian la emisión de bonos de cancelación de deudas para pagar salarios públicos.',
    sourceDesk: 'Banca Federal · Tesorerías Provinciales',
    baseWeight: 1.0,
    computeStateAffinity: () => ({
      multiplier: 1,
      reason: 'Secuela del conflicto fiscal con gobernadores.',
    }),
    buildOptions: (role) =>
      role === 'bcra-president'
        ? [
            {
              id: 'prohibir-encaje-cuasimonedas',
              label: 'Prohibir su Recepción en Bancos y Alertar al Mercado',
              jurisdictionTag: 'Atribución BCRA',
              description:
                'Blindá la unidad monetaria impidiendo que las cuasimonedas ingresen al sistema bancario nacional.',
              tradeOffSummary: 'Credibilidad +4 · Brecha +1,5 pp · Tensión +6',
              tone: 'sky',
              effects: { credibility: 4, fxGap: 1.5, politicalTension: 6 },
            },
            {
              id: 'absorber-liquidez-federal',
              label: 'Rescatar Bonos Locales vía Acuerdo Fiscal-Monetario',
              jurisdictionTag: 'Mesa Económica · BCRA',
              description:
                'Coordiná un canje ordenado para evitar una fragmentación monetaria persistente.',
              tradeOffSummary: 'Tensión -7 · Riesgo País -35 pb · Credibilidad -2',
              tone: 'amber',
              effects: { politicalTension: -7, countryRiskBps: -35, credibility: -2 },
            },
          ]
        : [
            {
              id: 'descontar-coparticipacion-firme',
              label: 'Descontar el Monto Emitido de la Coparticipación Futura',
              jurisdictionTag: 'Atribución Hacienda',
              description:
                'Frená el efecto contagio al resto de las provincias aplicando disciplina fiscal estricta.',
              tradeOffSummary: 'Credibilidad +4 · Riesgo País -40 pb · Tensión +8',
              tone: 'sky',
              effects: { credibility: 4, countryRiskBps: -40, politicalTension: 8 },
            },
            {
              id: 'negociar-rescate-ordenado',
              label: 'Firmar Programa de Rescate a Cambio de Ajuste Local',
              jurisdictionTag: 'Atribución Hacienda',
              description:
                'Retirá las cuasimonedas de circulación financiando un puente de 90 días con metas de gasto.',
              tradeOffSummary: 'Caja CUT -$0,30 B · Tensión -8 · Riesgo País -30 pb',
              tone: 'emerald',
              effects: { cajaCUT: -0.3, politicalTension: -8, countryRiskBps: -30 },
            },
          ],
  },
  {
    id: 'cortes-energia-pico-demanda',
    category: 'FISCAL',
    severity: 'critical',
    isUnique: false,
    cooldownTurns: 12,
    isFollowUpOnly: true,
    eligibleRoles: ['bcra-president', 'economy-minister'],
    title: 'Secuela: Restricciones Eléctricas a Parques Industriales',
    summary:
      'El atraso previo en los pagos a generadoras redujo la reserva térmica disponible y obligó a recortar suministro industrial en horas pico.',
    sourceDesk: 'Despacho Eléctrico Nacional · Industria',
    baseWeight: 1.0,
    computeStateAffinity: () => ({
      multiplier: 1,
      reason: 'Secuela del diferimiento de pagos a CAMMESA y generadoras.',
    }),
    buildOptions: (role) =>
      role === 'economy-minister'
        ? [
            {
              id: 'importar-energia-emergencia',
              label: 'Activar Compra de Emergencia de Energía a Países Vecinos',
              jurisdictionTag: 'Atribución Hacienda / Energía',
              description:
                'Normalizá el suministro fabril de inmediato asumiendo costo extraordinario de caja.',
              tradeOffSummary: 'Caja CUT -$0,28 B · Reservas -USD 190M · Actividad -0,15 pts',
              tone: 'emerald',
              effects: { cajaCUT: -0.28, netReservesUsdM: -190, activityIndex: -0.15, politicalTension: -3 },
            },
            {
              id: 'racionar-parques-industriales',
              label: 'Sostener Esquema de Turnos Industriales sin Gasto Extra',
              jurisdictionTag: 'Atribución Energía',
              description:
                'Preservá caja y reservas aceptando una caída transitoria de la producción manufacturera.',
              tradeOffSummary: 'Actividad -1,10 pts · Tensión +6 · Caja CUT $0',
              tone: 'red',
              effects: { activityIndex: -1.1, politicalTension: 6, socialUnrestPct: 5 },
            },
          ]
        : [
            {
              id: 'liberar-divisas-emergencia-bcra',
              label: 'Aprobar Pago Contado en MULC para Barcos de GNL',
              jurisdictionTag: 'Atribución BCRA',
              description:
                'Liberá divisas en 48 horas para destrabar generación térmica y proteger la actividad.',
              tradeOffSummary: 'Reservas -USD 230M · Actividad +0,25 pts · Tensión -4',
              tone: 'sky',
              effects: { netReservesUsdM: -230, activityIndex: 0.25, politicalTension: -4 },
            },
            {
              id: 'no-alterar-reservas-bcra',
              label: 'Proteger Reservas Netas y Pedir Solución Fiscal',
              jurisdictionTag: 'Atribución BCRA',
              description:
                'Mantené intacta la hoja de balance del BCRA aunque el parate fabril enfríe el trimestre.',
              tradeOffSummary: 'Actividad -0,95 pts · Credibilidad +1 · Tensión +5',
              tone: 'amber',
              effects: { activityIndex: -0.95, credibility: 1, politicalTension: 5 },
            },
          ],
  },

  // --------------------------------------------------------------------------
  // GREMIAL
  // --------------------------------------------------------------------------
  {
    id: 'paro-general-transporte-cgt',
    category: 'GREMIAL',
    severity: 'critical',
    isUnique: false,
    cooldownTurns: 12,
    eligibleRoles: ['bcra-president', 'economy-minister'],
    title: 'Paro Nacional de Transporte y Logística Convocado por la CGT',
    summary:
      'Los gremios del transporte paralizan puertos, trenes y distribución mayorista reclamando recomposición del salario real y freno al ajuste tarifario.',
    sourceDesk: 'Frente Sindical · Transporte y Logística',
    baseWeight: 1.2,
    mutatorMultipliers: {
      climaSocialPolitico: { CONFLICTIVIDAD_ALTA: 1.85, CONSENSUAL: 0.55 },
    },
    computeStateAffinity: (s) => {
      const realWage = s.unionTariff?.realWageIndex ?? 96;
      const wageDrop = realWage < 93;
      const unrestHigh = (s.ministerModeState?.socialUnrestPct ?? s.politicalTension) >= 50;
      return {
        multiplier: (wageDrop ? 1.85 : 0.9) * (unrestHigh ? 1.4 : 0.95),
        reason: wageDrop
          ? `Salario real rezagado (${realWage.toFixed(1)} pts) acelera el conflicto sindical.`
          : 'Reclamo gremial de reapertura paritaria y transporte.',
      };
    },
    buildOptions: (role) =>
      role === 'economy-minister'
        ? [
            {
              id: 'acordar-bono-y-paritaria-puente',
              label: 'Homologar Cláusula Puente y Suma Fija Compensatoria',
              jurisdictionTag: 'Atribución Hacienda / Trabajo',
              description:
                'Levantá el paro en 24 horas descomprimiendo la calle con alivio acotado al ingreso.',
              tradeOffSummary: 'Caja CUT -$0,26 B · Malestar -12 · Salario Real +1,4 · IPC +0,30 pp',
              tone: 'emerald',
              effects: {
                cajaCUT: -0.26,
                socialUnrestPct: -12,
                politicalTension: -8,
                realWageIndex: 1.4,
                monthlyInflation: 0.3,
              },
            },
            {
              id: 'sostener-techo-paritario-firme',
              label: 'Sostener Pauta Salarial y Descontar el Día de Paro',
              jurisdictionTag: 'Atribución Hacienda',
              description:
                'Defendé el ancla nominal sin ceder caja, asumiendo pérdida de actividad hoy y presión futura.',
              tradeOffSummary: 'Actividad -0,85 pts · Credibilidad +3 · Riesgo de movilización en 2–5 turnos',
              tone: 'red',
              effects: { activityIndex: -0.85, credibility: 3, politicalTension: 7, socialUnrestPct: 6 },
              followUpEventId: 'movilizacion-congreso-paritarias',
              followUpDelayRange: [2, 5],
              followUpHint: 'La dureza paritaria suele escalar en movilizaciones frente al Congreso en 2–5 turnos.',
            },
          ]
        : [
            {
              id: 'linea-credito-capital-trabajo',
              label: 'Habilitar Línea de Descuento de Cheques PyME por Paro',
              jurisdictionTag: 'Regulación Crediticia BCRA',
              description:
                'Amortiguá el golpe logístico sobre la cadena de pagos sin emitir directamente al Tesoro.',
              tradeOffSummary: 'Actividad -0,25 pts · Tensión -4 · IPC +0,15 pp',
              tone: 'sky',
              effects: { activityIndex: -0.25, politicalTension: -4, monthlyInflation: 0.15 },
            },
            {
              id: 'priorizar-ancla-antiinflacionaria',
              label: 'Ratificar Ancla Monetaria Frente a Reclamos Indexatorios',
              jurisdictionTag: 'Atribución BCRA',
              description:
                'Señalizá al mercado que no habrá relajamiento monetario para convalidar saltos nominales.',
              tradeOffSummary: 'Credibilidad +3 · REM -0,25 pp · Actividad -0,75 pts · Riesgo de secuela callejera',
              tone: 'amber',
              effects: { credibility: 3, remInflation3m: -0.25, activityIndex: -0.75, politicalTension: 6 },
              followUpEventId: 'movilizacion-congreso-paritarias',
              followUpDelayRange: [2, 5],
            },
          ],
  },
  {
    id: 'conflicto-bancaria-encajes',
    category: 'GREMIAL',
    severity: 'warning',
    isUnique: false,
    cooldownTurns: 14,
    eligibleRoles: ['bcra-president', 'economy-minister'],
    title: 'Asambleas de La Bancaria Demoran el Clearing y Cajeros',
    summary:
      'El sindicato bancario lanza retención de tareas en horario de atención por discusión de Ganancias y actualización salarial, tensando la liquidez diaria.',
    sourceDesk: 'Sistema Financiero · Clearing Nacional',
    baseWeight: 0.9,
    mutatorMultipliers: {
      climaSocialPolitico: { CONFLICTIVIDAD_ALTA: 1.5, CONSENSUAL: 0.65 },
    },
    computeStateAffinity: (s) => ({
      multiplier: (s.unionTariff?.realWageIndex ?? 96) < 95 ? 1.45 : 0.9,
      reason: 'Tensión salarial en entidades financieras y reclamos impositivos.',
    }),
    buildOptions: (role) =>
      role === 'bcra-president'
        ? [
            {
              id: 'extender-horario-mep-cbu',
              label: 'Habilitar Clearing Digital 24h y Flexibilizar Encaje Diario',
              jurisdictionTag: 'Atribución BCRA',
              description:
                'Evitá cortes en la cadena de pagos extendiendo la compensación electrónica interbancaria.',
              tradeOffSummary: 'Actividad -0,10 pts · Credibilidad +2 · Tensión -2',
              tone: 'sky',
              effects: { activityIndex: -0.1, credibility: 2, politicalTension: -2 },
            },
            {
              id: 'intimar-bancos-servicio-minimo',
              label: 'Exigir Guardias Mínimas Operativas a las Entidades',
              jurisdictionTag: 'Supervisión SEFyC',
              description:
                'Mantené el esquema de encajes estricto presionando a las cámaras bancarias.',
              tradeOffSummary: 'Brecha +0,8 pp · Tensión +4 · Credibilidad +1',
              tone: 'amber',
              effects: { fxGap: 0.8, politicalTension: 4, credibility: 1 },
            },
          ]
        : [
            {
              id: 'mesa-ganancias-bancos',
              label: 'Actualizar Mínimo No Imponible en Mesa de Diálogo',
              jurisdictionTag: 'Atribución Hacienda',
              description:
                'Desactivá el conflicto bancario con una actualización acotada de escalas.',
              tradeOffSummary: 'Caja CUT -$0,15 B · Tensión -6 · Salario Real +0,7',
              tone: 'emerald',
              effects: { cajaCUT: -0.15, politicalTension: -6, realWageIndex: 0.7 },
            },
            {
              id: 'sostener-recaudacion-ganancias',
              label: 'Mantener Vigente la Escala de Ganancias sin Excepciones',
              jurisdictionTag: 'Atribución Hacienda',
              description:
                'Preservá los ingresos fiscales coparticipables aunque el clearing demore 48 horas.',
              tradeOffSummary: 'Caja CUT +$0,08 B · Actividad -0,45 pts · Tensión +5',
              tone: 'amber',
              effects: { cajaCUT: 0.08, activityIndex: -0.45, politicalTension: 5 },
            },
          ],
  },
  {
    id: 'movilizacion-congreso-paritarias',
    category: 'GREMIAL',
    severity: 'warning',
    isUnique: false,
    cooldownTurns: 12,
    isFollowUpOnly: true,
    eligibleRoles: ['bcra-president', 'economy-minister'],
    title: 'Secuela: Movilización Masiva al Congreso por Reapertura Paritaria',
    summary:
      'Tras la firmeza oficial en el conflicto sindical anterior, centrales obreras y organizaciones marchan al Congreso exigiendo indexación mensual automática.',
    sourceDesk: 'Plaza de los Dos Congresos · Frente Social',
    baseWeight: 1.0,
    computeStateAffinity: () => ({
      multiplier: 1,
      reason: 'Secuela de la negativa previa a conceder reapertura salarial.',
    }),
    buildOptions: (role) =>
      role === 'economy-minister'
        ? [
            {
              id: 'reforzar-asignaciones-focalizadas',
              label: 'Reforzar Asignaciones Focalizadas sin Indexar Paritarias',
              jurisdictionTag: 'Atribución Hacienda',
              description:
                'Contené el frente social en los deciles más vulnerables manteniendo la pauta salarial ordenada.',
              tradeOffSummary: 'Caja CUT -$0,20 B · Malestar -9 · Riesgo País -15 pb',
              tone: 'emerald',
              effects: { cajaCUT: -0.2, socialUnrestPct: -9, politicalTension: -6, countryRiskBps: -15 },
            },
            {
              id: 'sostener-orden-calle-sin-gasto',
              label: 'Sostener Programa Fiscal Intacto Frente a la Presión',
              jurisdictionTag: 'Atribución Hacienda',
              description:
                'Mostrá convicción ante bonistas a costa de mayor desgaste político.',
              tradeOffSummary: 'Riesgo País -20 pb · Tensión +7 · Malestar +6',
              tone: 'amber',
              effects: { countryRiskBps: -20, politicalTension: 7, socialUnrestPct: 6 },
            },
          ]
        : [
            {
              id: 'comunicado-defensa-poder-compra',
              label: 'Presentar Sendero de Desinflación para Recuperar Salario',
              jurisdictionTag: 'El Atril · BCRA',
              description:
                'Explicá públicamente cómo la baja del IPC recompone ingresos sin convalidar emisión.',
              tradeOffSummary: 'Credibilidad +3 · REM -0,20 pp · Tensión -3',
              tone: 'sky',
              effects: { credibility: 3, remInflation3m: -0.2, politicalTension: -3 },
            },
            {
              id: 'ignorar-ruido-politico',
              label: 'Mantener Silencio Técnico y Foco en Reservas',
              jurisdictionTag: 'Atribución BCRA',
              description:
                'Evitá politizar la silla del Banco Central mientras el Ejecutivo negocia la calle.',
              tradeOffSummary: 'Credibilidad +1 · Tensión +3 · Brecha +0,7 pp',
              tone: 'amber',
              effects: { credibility: 1, politicalTension: 3, fxGap: 0.7 },
            },
          ],
  },

  // --------------------------------------------------------------------------
  // EXTERNO
  // --------------------------------------------------------------------------
  {
    id: 'salto-tasas-tesoro-eeuu',
    category: 'EXTERNO',
    severity: 'critical',
    isUnique: false,
    cooldownTurns: 14,
    eligibleRoles: ['bcra-president', 'economy-minister'],
    title: 'Salto Abrupto en la Tasa del Tesoro de EE.UU. (10Y) y Flight-to-Quality',
    summary:
      'Un dato de inflación persistente en Estados Unidos dispara los rendimientos del Tesoro norteamericano y provoca salida de capitales de toda América Latina.',
    sourceDesk: 'Wall Street · Reserva Federal',
    baseWeight: 1.15,
    mutatorMultipliers: {
      contextoGlobal: { SHOCK_EXTERNO_FED: 2.1, ESTABLE: 0.9, VIENTO_DE_COLA: 0.4 },
    },
    computeStateAffinity: (s) => ({
      multiplier: s.netReservesUsdM < 2500 ? 1.5 : 1.0,
      reason: 'Repricing global de tasas en USD impacta deuda emergente y flujos financieros.',
    }),
    buildOptions: (role) =>
      role === 'bcra-president'
        ? [
            {
              id: 'activar-defensa-tasa-swap',
              label: 'Acompañar con Tasa Real Competitiva y Defensa Spot Acotada',
              jurisdictionTag: 'Atribución BCRA',
              description:
                'Evitá el desarme violento de carry trade manteniendo atractivo el rendimiento en pesos.',
              tradeOffSummary: 'Brecha -2,0 pp · Riesgo País +40 pb (amortiguado) · Reservas -USD 180M',
              tone: 'sky',
              effects: { fxGap: -2.0, countryRiskBps: 40, netReservesUsdM: -180, credibility: 2 },
            },
            {
              id: 'absorber-shock-sin-gastar-divisas',
              label: 'Dejar Flotar Tipo de Cambio Financiero y Cuidar Reservas',
              jurisdictionTag: 'Atribución BCRA',
              description:
                'Resguardá cada dólar de reservas netas absorbiendo mayor volatilidad en bonos y CCL.',
              tradeOffSummary: 'Reservas USD 0 · Riesgo País +95 pb · Brecha +3,5 pp',
              tone: 'amber',
              effects: { countryRiskBps: 95, fxGap: 3.5, credibility: 1 },
            },
          ]
        : [
            {
              id: 'postergar-emision-externa-canje-local',
              label: 'Suspender Colocación Externa y Reforzar Rollover Local',
              jurisdictionTag: 'Atribución Finanzas / Hacienda',
              description:
                'No convalides tasas prohibitivas en Nueva York; cubrí vencimientos en el mercado doméstico.',
              tradeOffSummary: 'Riesgo País +50 pb · Caja CUT -$0,15 B · Credibilidad +2',
              tone: 'emerald',
              effects: { countryRiskBps: 50, cajaCUT: -0.15, credibility: 2 },
            },
            {
              id: 'anunciar-recompra-bonos-cortos',
              label: 'Lanzar Señal de Recompra de Cupones Cortos',
              jurisdictionTag: 'Atribución Hacienda',
              description:
                'Demostrá solvencia de caja para contener la caída de paridades soberanas.',
              tradeOffSummary: 'Riesgo País +20 pb · Reservas -USD 250M · Credibilidad +3',
              tone: 'sky',
              effects: { countryRiskBps: 20, netReservesUsdM: -250, credibility: 3 },
            },
          ],
  },
  {
    id: 'devaluacion-real-brasileno',
    category: 'EXTERNO',
    severity: 'warning',
    isUnique: false,
    cooldownTurns: 15,
    eligibleRoles: ['bcra-president', 'economy-minister'],
    title: 'Depreciación Acelerada del Real Brasileño Presiona el ITCRM',
    summary:
      'El principal socio comercial deprecia su moneda un 9% en dos semanas, abaratando importaciones industriales y restando competitividad a las exportaciones argentinas.',
    sourceDesk: 'Mercosur · Balanza Bilateral',
    baseWeight: 1.0,
    mutatorMultipliers: {
      contextoGlobal: { SHOCK_EXTERNO_FED: 1.4, VIENTO_DE_COLA: 0.7 },
    },
    computeStateAffinity: (s) => ({
      multiplier: s.itcrm < 92 ? 1.75 : 0.9,
      reason: `ITCRM multilateral en ${s.itcrm.toFixed(1)} pts amplifica la sensibilidad frente a Brasil.`,
    }),
    buildOptions: (role) =>
      role === 'bcra-president'
        ? [
            {
              id: 'sostener-crawling-ancla',
              label: 'Sostener el Ancla Cambiaria sin Convalidar Salto Nominal',
              jurisdictionTag: 'Atribución BCRA',
              description:
                'Priorizá la desinflación interna absorbiendo la pérdida temporal de competitividad bilateral.',
              tradeOffSummary: 'IPC -0,20 pp · Actividad -0,55 pts · Reservas -USD 160M · Credibilidad +2',
              tone: 'sky',
              effects: { monthlyInflation: -0.2, activityIndex: -0.55, netReservesUsdM: -160, credibility: 2 },
            },
            {
              id: 'acelerar-ajuste-nominal-acotado',
              label: 'Acelerar Micro-Deslizamiento Cambiario Compensatorio',
              jurisdictionTag: 'Atribución BCRA',
              description:
                'Recuperá margen exportador regional evitando deterioro brusco de la cuenta corriente.',
              tradeOffSummary: 'Reservas +USD 140M · Actividad +0,20 pts · IPC +0,40 pp',
              tone: 'amber',
              effects: { netReservesUsdM: 140, activityIndex: 0.2, monthlyInflation: 0.4 },
            },
          ]
        : [
            {
              id: 'bajar-impuestos-exportacion-industrial',
              label: 'Reducir Derechos e Impuestos Internos a Manufacturas',
              jurisdictionTag: 'Atribución Hacienda',
              description:
                'Devolvé competitividad genuina bajando costos impositivos en lugar de devaluar.',
              tradeOffSummary: 'Actividad +0,45 pts · Caja CUT -$0,20 B · Reservas +USD 130M',
              tone: 'emerald',
              effects: { activityIndex: 0.45, cajaCUT: -0.2, netReservesUsdM: 130 },
            },
            {
              id: 'activar-medidas-antidumping',
              label: 'Aplicar Salvaguardas Temporales en Sectores Sensibles',
              jurisdictionTag: 'Atribución Comercio / Hacienda',
              description:
                'Frená el ingreso abrupto de bienes finales brasileños protegiendo empleo PyME.',
              tradeOffSummary: 'Actividad +0,20 pts · IPC +0,25 pp · Seguridad Jurídica -2',
              tone: 'amber',
              effects: { activityIndex: 0.2, monthlyInflation: 0.25, seguridadJuridica: -2 },
            },
          ],
  },
  {
    id: 'reperfilamiento-lineas-comerciales',
    category: 'EXTERNO',
    severity: 'critical',
    isUnique: true,
    cooldownTurns: 16,
    eligibleRoles: ['bcra-president', 'economy-minister'],
    title: 'Bancos Corresponsales Recortan Líneas de Crédito Comercial (Trade Finance)',
    summary:
      'Entidades extranjeras reducen cupos de prefinanciación de exportaciones y exigen garantías en efectivo ante el nivel ajustado de reservas líquidas.',
    sourceDesk: 'Comercio Exterior · Banca Corresponsal',
    baseWeight: 0.95,
    mutatorMultipliers: {
      contextoGlobal: { SHOCK_EXTERNO_FED: 1.5, VIENTO_DE_COLA: 0.55 },
    },
    computeStateAffinity: (s) => ({
      multiplier: s.netReservesUsdM < 1000 ? 1.9 : 0.7,
      reason: `Reservas netas ajustadas (USD ${Math.round(s.netReservesUsdM)}M) activan comités de riesgo externos.`,
    }),
    buildOptions: (role) =>
      role === 'bcra-president'
        ? [
            {
              id: 'emitir-garantia-oro-repo',
              label: 'Estructurar Línea Repo Garantizada con Bancos Internacionales',
              jurisdictionTag: 'Atribución BCRA',
              description:
                'Restablecé la confianza de corresponsales mostrando liquidez inmediata en dólares.',
              tradeOffSummary: 'Reservas +USD 650M · Riesgo País -55 pb · Credibilidad +3',
              tone: 'emerald',
              effects: { netReservesUsdM: 650, countryRiskBps: -55, credibility: 3 },
            },
            {
              id: 'absorber-ajuste-comercial',
              label: 'Operar Pago Contra Embarque sin Colateralizar Activos',
              jurisdictionTag: 'Atribución BCRA',
              description:
                'Evitá ceder garantías externas aceptando menor ritmo de importaciones este mes.',
              tradeOffSummary: 'Actividad -0,65 pts · Reservas -USD 140M · Credibilidad +1',
              tone: 'amber',
              effects: { activityIndex: -0.65, netReservesUsdM: -140, credibility: 1 },
            },
          ]
        : [
            {
              id: 'acuerdo-organismos-trade-finance',
              label: 'Gestionar Garantía BID/CAF para Comercio Exterior',
              jurisdictionTag: 'Atribución Hacienda',
              description:
                'Movilizá líneas de organismos regionales para respaldar cartas de crédito de importadores.',
              tradeOffSummary: 'Reservas +USD 480M · Riesgo País -40 pb · Actividad +0,25 pts',
              tone: 'emerald',
              effects: { netReservesUsdM: 480, countryRiskBps: -40, activityIndex: 0.25 },
            },
            {
              id: 'esquema-dolares-propios',
              label: 'Habilitar Importaciones con Dólares Propios sin Impuesto',
              jurisdictionTag: 'Atribución Hacienda',
              description:
                'Permití que las empresas cancelen proveedores con liquidez propia fuera del MULC.',
              tradeOffSummary: 'Reservas +USD 120M · Brecha +1,6 pp · Actividad -0,20 pts',
              tone: 'sky',
              effects: { netReservesUsdM: 120, fxGap: 1.6, activityIndex: -0.2 },
            },
          ],
  },

  // --------------------------------------------------------------------------
  // JUDICIAL
  // --------------------------------------------------------------------------
  {
    id: 'cautelar-tarifas-juzgado-federal',
    category: 'JUDICIAL',
    severity: 'warning',
    isUnique: false,
    cooldownTurns: 13,
    eligibleRoles: ['bcra-president', 'economy-minister'],
    title: 'Medida Cautelar de Juzgado Federal Frena el Cuadro Tarifario',
    summary:
      'Un juez federal hace lugar a un amparo de asociaciones de usuarios y suspende transitoriamente el último ajuste de gas y electricidad por falta de audiencia pública.',
    sourceDesk: 'Fuero Contencioso Administrativo Federal',
    baseWeight: 1.0,
    mutatorMultipliers: {
      climaSocialPolitico: { CONFLICTIVIDAD_ALTA: 1.55, CONSENSUAL: 0.65 },
    },
    computeStateAffinity: (s) => ({
      multiplier: (s.inflacionReprimida ?? 0) >= 3 || s.politicalTension >= 45 ? 1.5 : 0.9,
      reason: 'Judicialización de tarifas públicas ante tensión del ingreso familiar.',
    }),
    buildOptions: (role) =>
      role === 'economy-minister'
        ? [
            {
              id: 'apelar-convocar-audiencia-express',
              label: 'Apelar ante Cámara y Convocar Audiencia Pública Rápida',
              jurisdictionTag: 'Atribución Hacienda / Energía',
              description:
                'Blindá jurídicamente el cuadro tarifario con segmentación para sostener la reducción de subsidios.',
              tradeOffSummary: 'Caja CUT -$0,12 B · Seguridad Jurídica +3 · Riesgo País -15 pb',
              tone: 'emerald',
              effects: { cajaCUT: -0.12, seguridadJuridica: 3, countryRiskBps: -15, credibility: 2 },
            },
            {
              id: 'acatar-congelamiento-temporal',
              label: 'Acatar la Cautelar y Absorber Subsidios por 60 Días',
              jurisdictionTag: 'Atribución Hacienda',
              description:
                'Evitá choque con el Poder Judicial y aliviá el IPC de corto plazo, aunque abre puerta a más amparos.',
              tradeOffSummary: 'IPC -0,25 pp · Déficit +$0,22 B · Riesgo de aluvión de amparos en 2–5 turnos',
              tone: 'amber',
              effects: { monthlyInflation: -0.25, treasuryDeficitTrn: 0.22, cajaCUT: -0.22, politicalTension: -4 },
              followUpEventId: 'aluvion-amparos-provinciales',
              followUpDelayRange: [2, 5],
              followUpHint: 'Acatar sin reformular el esquema suele multiplicar amparos provinciales en 2–5 turnos.',
            },
          ]
        : [
            {
              id: 'emitir-informe-impacto-monetario',
              label: 'Publicar Informe Técnico sobre Impacto Fiscal-Monetario',
              jurisdictionTag: 'Atribución BCRA',
              description:
                'Aportá evidencia macroeconómica al expediente ratificando que el BCRA no emitirá para cubrir subsidios.',
              tradeOffSummary: 'Credibilidad +3 · Riesgo País -20 pb · REM -0,15 pp',
              tone: 'sky',
              effects: { credibility: 3, countryRiskBps: -20, remInflation3m: -0.15 },
            },
            {
              id: 'mantener-prudencia-institucional',
              label: 'Aguardar Resolución de Hacienda sin Emitir Opinión',
              jurisdictionTag: 'Atribución BCRA',
              description:
                'Evitá fricción institucional mientras se resuelve el costo fiscal en tribunales.',
              tradeOffSummary: 'Riesgo País +20 pb · Riesgo de extensión judicial en 2–5 turnos',
              tone: 'amber',
              effects: { countryRiskBps: 20, treasuryDeficitTrn: 0.1 },
              followUpEventId: 'aluvion-amparos-provinciales',
              followUpDelayRange: [2, 5],
            },
          ],
  },
  {
    id: 'fallo-adverso-corte-ny-litigio',
    category: 'JUDICIAL',
    severity: 'critical',
    isUnique: true,
    cooldownTurns: 16,
    eligibleRoles: ['bcra-president', 'economy-minister'],
    title: 'Fallo Adverso en Tribunales de Nueva York por Litigio Soberano',
    summary:
      'Una corte neoyorquina falla en contra de la República en una causa histórica de expropiación/cupón PBI, generando alerta entre tenedores de bonos globales.',
    sourceDesk: 'Corte Distrito Sur de Nueva York · Litigios',
    baseWeight: 0.85,
    mutatorMultipliers: {
      contextoGlobal: { SHOCK_EXTERNO_FED: 1.4 },
    },
    computeStateAffinity: (s) => ({
      multiplier: (s.seguridadJuridica ?? 60) < 58 ? 1.65 : 0.9,
      reason: `Índice de Seguridad Jurídica (${Math.round(s.seguridadJuridica ?? 60)}/100) y frentes judiciales externos.`,
    }),
    buildOptions: (role) =>
      role === 'economy-minister'
        ? [
            {
              id: 'negociar-acuerdo-quita-bonos',
              label: 'Abrir Mesa de Arreglo con Quita y Pago en Bonos a 10 Años',
              jurisdictionTag: 'Atribución Hacienda · Procuración',
              description:
                'Cerrá el frente judicial con un plan estructurado que despeje el riesgo de embargos.',
              tradeOffSummary: 'Riesgo País -55 pb · Seguridad Jurídica +7 · Reservas -USD 280M',
              tone: 'emerald',
              effects: { countryRiskBps: -55, seguridadJuridica: 7, netReservesUsdM: -280, credibility: 3 },
            },
            {
              id: 'apelar-y-resistir-ejecucion',
              label: 'Apelar el Fallo y Rechazar Negociación Inmediata',
              jurisdictionTag: 'Atribución Hacienda',
              description:
                'Evitá desembolsos hoy litigando en segunda instancia, bajo amenaza de medidas de embargo.',
              tradeOffSummary: 'Reservas USD 0 · Riesgo País +85 pb · Riesgo de embargo externo en 2–5 turnos',
              tone: 'red',
              effects: { countryRiskBps: 85, seguridadJuridica: -4 },
              followUpEventId: 'embargo-activos-financieros-exterior',
              followUpDelayRange: [2, 5],
              followUpHint: 'Litigar sin garantía de depósito expone activos externos a pedidos de embargo en 2–5 turnos.',
            },
          ]
        : [
            {
              id: 'blindar-reservas-basilea-bis',
              label: 'Blindar Activos de Reserva en Cuentas Inembargables (BIS)',
              jurisdictionTag: 'Atribución BCRA',
              description:
                'Reubicá tenencias líquidas y oro en jurisdicciones con inmunidad soberana para proteger al BCRA.',
              tradeOffSummary: 'Credibilidad +3 · Riesgo País +25 pb · Protege reservas de embargos',
              tone: 'sky',
              effects: { credibility: 3, countryRiskBps: 25, seguridadJuridica: 2 },
            },
            {
              id: 'minimizar-exposicion-sin-movimientos',
              label: 'Mantener Custodia Actual Esperando Apelación del Ejecutivo',
              jurisdictionTag: 'Atribución BCRA',
              description:
                'Evitá costos operativos de traslado apostando a un freno judicial de Hacienda.',
              tradeOffSummary: 'Riesgo País +65 pb · Riesgo de embargo externo en 2–5 turnos',
              tone: 'red',
              effects: { countryRiskBps: 65, credibility: -2 },
              followUpEventId: 'embargo-activos-financieros-exterior',
              followUpDelayRange: [2, 5],
            },
          ],
  },
  {
    id: 'aluvion-amparos-provinciales',
    category: 'JUDICIAL',
    severity: 'warning',
    isUnique: false,
    cooldownTurns: 12,
    isFollowUpOnly: true,
    eligibleRoles: ['bcra-president', 'economy-minister'],
    title: 'Secuela: Aluvión de Amparos Tarifarios en Juzgados del Interior',
    summary:
      'El precedente de la cautelar anterior desató fallos espejo en cinco provincias, ampliando el agujero de subsidios energéticos.',
    sourceDesk: 'Cámaras Federales del Interior',
    baseWeight: 1.0,
    computeStateAffinity: () => ({
      multiplier: 1,
      reason: 'Secuela judicial tras acatar la primera cautelar tarifaria.',
    }),
    buildOptions: (role) =>
      role === 'economy-minister'
        ? [
            {
              id: 'per-saltum-corte-suprema',
              label: 'Presentar Per Saltum ante la Corte Suprema',
              jurisdictionTag: 'Atribución Hacienda',
              description:
                'Unificá la doctrina judicial para destrabar el esquema tarifario y preservar el superávit.',
              tradeOffSummary: 'Déficit -$0,14 B · Riesgo País -30 pb · Seguridad Jurídica +3',
              tone: 'emerald',
              effects: { treasuryDeficitTrn: -0.14, countryRiskBps: -30, seguridadJuridica: 3 },
            },
            {
              id: 'compensar-recortando-obra-publica',
              label: 'Cubrir Subsidios Extra Recortando Partidas de Obra',
              jurisdictionTag: 'Atribución Hacienda',
              description:
                'Mantené intacta la meta fiscal reasignando partidas sin esperar fallo de la Corte.',
              tradeOffSummary: 'Caja CUT -$0,10 B · Actividad -0,50 pts · Tensión +4',
              tone: 'amber',
              effects: { cajaCUT: -0.1, activityIndex: -0.5, politicalTension: 4 },
            },
          ]
        : [
            {
              id: 'exigir-recorte-compensatorio-mesa',
              label: 'Advertir en Mesa Económica que no Habrá Emisión Fiscal',
              jurisdictionTag: 'Atribución BCRA',
              description:
                'Anclá expectativas dejando claro que el costo judicial deberá absorberse dentro del presupuesto.',
              tradeOffSummary: 'Credibilidad +2 · REM -0,15 pp · Tensión +3',
              tone: 'sky',
              effects: { credibility: 2, remInflation3m: -0.15, politicalTension: 3 },
            },
            {
              id: 'absorber-impacto-expectativas',
              label: 'Monitorear Sin Intervenir en la Disputa Judicial',
              jurisdictionTag: 'Atribución BCRA',
              description:
                'Dejá que Hacienda reordene sus cuentas absorbiendo leve ruido en expectativas.',
              tradeOffSummary: 'Riesgo País +25 pb · REM +0,20 pp',
              tone: 'amber',
              effects: { countryRiskBps: 25, remInflation3m: 0.2 },
            },
          ],
  },
  {
    id: 'embargo-activos-financieros-exterior',
    category: 'JUDICIAL',
    severity: 'critical',
    isUnique: true,
    cooldownTurns: 16,
    isFollowUpOnly: true,
    eligibleRoles: ['bcra-president', 'economy-minister'],
    title: 'Secuela: Pedido de Embargo y Bloqueo de Cuentas de Fondeo Externo',
    summary:
      'Los demandantes del litigio en Nueva York obtienen una orden de discovery y congelamiento preventivo sobre cuentas de pagos en el exterior.',
    sourceDesk: 'Tribunal de Apelaciones · Nueva York',
    baseWeight: 1.0,
    computeStateAffinity: () => ({
      multiplier: 1,
      reason: 'Secuela de la resistencia a negociar el fallo adverso en NY.',
    }),
    buildOptions: (role) =>
      role === 'economy-minister'
        ? [
            {
              id: 'depositar-garantia-acuerdo',
              label: 'Depositar Garantía y Sellar Cronograma de Pagos',
              jurisdictionTag: 'Atribución Hacienda',
              description:
                'Destrabá los pagos internacionales y recuperá acceso al mercado voluntario.',
              tradeOffSummary: 'Reservas -USD 340M · Riesgo País -80 pb · Seguridad Jurídica +6',
              tone: 'emerald',
              effects: { netReservesUsdM: -340, countryRiskBps: -80, seguridadJuridica: 6, credibility: 2 },
            },
            {
              id: 'reencauzar-pagos-jurisdiccion-local',
              label: 'Cambiar Agente de Pago a Jurisdicción Local',
              jurisdictionTag: 'Atribución Hacienda',
              description:
                'Esquivá el embargo operativo a costa de un golpe fuerte en el Riesgo País.',
              tradeOffSummary: 'Reservas USD 0 · Riesgo País +125 pb · Seguridad Jurídica -8',
              tone: 'red',
              effects: { countryRiskBps: 125, seguridadJuridica: -8, credibility: -4 },
            },
          ]
        : [
            {
              id: 'coordinar-garantia-soberana',
              label: 'Acompañar Reestructuración Técnica de Pagos en Exterior',
              jurisdictionTag: 'Atribución BCRA',
              description:
                'Coordiná el canal operativo con bancos custodios para normalizar la plaza financiera.',
              tradeOffSummary: 'Reservas -USD 220M · Riesgo País -60 pb · Credibilidad +2',
              tone: 'sky',
              effects: { netReservesUsdM: -220, countryRiskBps: -60, credibility: 2 },
            },
            {
              id: 'cerrar-cuentas-corresponsales-ny',
              label: 'Replegar Corresponsalías hacia Europa y Asia',
              jurisdictionTag: 'Atribución BCRA',
              description:
                'Evitá inmovilización de fondos pero encarece comisiones comerciales externas.',
              tradeOffSummary: 'Reservas USD 0 · Riesgo País +75 pb · Seguridad Jurídica -4',
              tone: 'amber',
              effects: { countryRiskBps: 75, seguridadJuridica: -4 },
            },
          ],
  },

  // --------------------------------------------------------------------------
  // PRODUCTIVO
  // --------------------------------------------------------------------------
  {
    id: 'sequia-zona-nucleo-agro',
    category: 'PRODUCTIVO',
    severity: 'critical',
    isUnique: true,
    cooldownTurns: 16,
    eligibleRoles: ['bcra-president', 'economy-minister'],
    title: 'Déficit Hídrico en la Zona Núcleo Recorta Proyección de Cosecha',
    summary:
      'La falta de lluvias durante semanas críticas de soja y maíz recorta en 18% el volumen proyectado de exportaciones agrícolas, reduciendo la oferta futura de dólares.',
    sourceDesk: 'Bolsa de Comercio de Rosario · Agro',
    baseWeight: 1.0,
    mutatorMultipliers: {
      climaCiclo: { LA_NINA_SEVERA: 2.35, NEUTRO: 0.85, COSECHA_RECORD: 0.25 },
    },
    computeStateAffinity: (s) => ({
      multiplier: (s.silobolsasStock ?? 10) > 12 ? 1.35 : 1.0,
      reason: 'Estrés climático sobre el complejo sojero-maicero y liquidación en el MULC.',
    }),
    buildOptions: (role) =>
      role === 'economy-minister'
        ? [
            {
              id: 'emergencia-agropecuaria-fiscal',
              label: 'Declarar Emergencia Agropecuaria y Diferir Impuestos',
              jurisdictionTag: 'Atribución Hacienda / Agro',
              description:
                'Aliviá capital de trabajo del campo para sostener la próxima siembra y liquidación.',
              tradeOffSummary: 'Caja CUT -$0,24 B · Reservas -USD 220M · Silobolsas -2,2 Mt · Tensión -4',
              tone: 'emerald',
              effects: { cajaCUT: -0.24, netReservesUsdM: -220, silobolsasStock: -2.2, politicalTension: -4 },
            },
            {
              id: 'sostener-retenciones-caja',
              label: 'Sostener Esquema Tributario sin Alivio Extraordinario',
              jurisdictionTag: 'Atribución Hacienda',
              description:
                'Cuidá la caja fiscal inmediata asumiendo mayor retención en silobolsas y menor oferta de divisas.',
              tradeOffSummary: 'Reservas -USD 420M · Silobolsas +2,4 Mt · Brecha +2,5 pp',
              tone: 'amber',
              effects: { netReservesUsdM: -420, silobolsasStock: 2.4, fxGap: 2.5, politicalTension: 5 },
            },
          ]
        : [
            {
              id: 'prorrogar-vencimientos-agro-bancos',
              label: 'Habilitar Prórroga de Créditos Agropecuarios en Bancos',
              jurisdictionTag: 'Normativa Crediticia BCRA',
              description:
                'Evitá morosidad masiva en el interior y moderá el impacto sobre el stock ganadero y siembra.',
              tradeOffSummary: 'Reservas -USD 260M · Actividad -0,25 pts · Credibilidad +2',
              tone: 'sky',
              effects: { netReservesUsdM: -260, activityIndex: -0.25, credibility: 2 },
            },
            {
              id: 'ajustar-tasa-frenar-dolarizacion',
              label: 'Endurecer Liquidez para Compensar Menor Oferta de Dólares',
              jurisdictionTag: 'Atribución BCRA',
              description:
                'Anticipate a la menor liquidación del MULC enfriando la demanda de divisas.',
              tradeOffSummary: 'Reservas -USD 180M · Brecha -1,5 pp · Actividad -0,65 pts',
              tone: 'amber',
              effects: { netReservesUsdM: -180, fxGap: -1.5, activityIndex: -0.65 },
            },
          ],
  },
  {
    id: 'cuello-botella-insumos-pymes',
    category: 'PRODUCTIVO',
    severity: 'warning',
    isUnique: false,
    cooldownTurns: 11,
    eligibleRoles: ['bcra-president', 'economy-minister'],
    title: 'Parate en Proveedores de Insumos Difundidos y Autopartes',
    summary:
      'Cámaras industriales advierten stocks críticos de componentes importados y aceros especiales, amenazando suspensiones temporales en Córdoba y el conurbano.',
    sourceDesk: 'Unión Industrial · Cadenas de Valor',
    baseWeight: 1.0,
    computeStateAffinity: (s) => ({
      multiplier: (s.structuralWave2?.stockInsumosImportadosPct ?? 72) < 62 || s.activityIndex < 94 ? 1.65 : 0.9,
      reason: 'Inventario fabril tensionado y presión sobre actividad manufacturera.',
    }),
    buildOptions: (role) =>
      role === 'bcra-president'
        ? [
            {
              id: 'ventana-mulc-pymes-insumos',
              label: 'Acelerar Plazo de Pago MULC a 30 Días para PyMEs Fabriles',
              jurisdictionTag: 'Normativa Exterior BCRA',
              description:
                'Destrabá los contenedores retenidos en puerto y evitá suspensiones industriales.',
              tradeOffSummary: 'Reservas -USD 210M · Actividad +0,65 pts · IPC -0,20 pp',
              tone: 'emerald',
              effects: { netReservesUsdM: -210, activityIndex: 0.65, monthlyInflation: -0.2 },
            },
            {
              id: 'mantener-cronograma-importaciones',
              label: 'Sostener Cronograma Vigente y Sugerir Uso de BOPREAL',
              jurisdictionTag: 'Atribución BCRA',
              description:
                'No debilites las reservas netas hoy; canalizá pagos comerciales por instrumentos propios.',
              tradeOffSummary: 'Reservas USD 0 · Actividad -0,55 pts · IPC +0,20 pp',
              tone: 'amber',
              effects: { activityIndex: -0.55, monthlyInflation: 0.2 },
            },
          ]
        : [
            {
              id: 'rebaja-arancel-insumos-temporaria',
              label: 'Bajar a 0% el Arancel de Insumos Críticos por 90 Días',
              jurisdictionTag: 'Atribución Comercio / Hacienda',
              description:
                'Abaratá el costo de reposición industrial sin abrir bienes terminados de golpe.',
              tradeOffSummary: 'Actividad +0,60 pts · IPC -0,25 pp · Caja CUT -$0,14 B',
              tone: 'emerald',
              effects: { activityIndex: 0.6, monthlyInflation: -0.25, cajaCUT: -0.14 },
            },
            {
              id: 'mesa-credito-bice-industria',
              label: 'Acompañar con Financiamiento BICE sin Tocar Aranceles',
              jurisdictionTag: 'Atribución Hacienda',
              description:
                'Preservá recaudación aduanera ofreciendo líneas de capital de trabajo moderadas.',
              tradeOffSummary: 'Actividad +0,20 pts · Caja CUT -$0,06 B · Tensión -2',
              tone: 'sky',
              effects: { activityIndex: 0.2, cajaCUT: -0.06, politicalTension: -2 },
            },
          ],
  },
  {
    id: 'cosecha-trigo-record-logistica',
    category: 'PRODUCTIVO',
    severity: 'opportunity',
    isUnique: false,
    cooldownTurns: 14,
    eligibleRoles: ['bcra-president', 'economy-minister'],
    title: 'Cosecha Fina y Complejo Agroindustrial Superan Proyecciones',
    summary:
      'Excelentes rindes en la pampa húmeda generan un ingreso extraordinario de camiones a los puertos del Paraná y aceleran la liquidación de divisas.',
    sourceDesk: 'Puertos del Gran Rosario · Exportaciones',
    baseWeight: 0.95,
    mutatorMultipliers: {
      climaCiclo: { COSECHA_RECORD: 2.2, NEUTRO: 1.0, LA_NINA_SEVERA: 0.25 },
    },
    computeStateAffinity: () => ({
      multiplier: 1.1,
      reason: 'Condiciones agronómicas favorables impulsan oferta comercial en el MULC.',
    }),
    buildOptions: (role) =>
      role === 'bcra-president'
        ? [
            {
              id: 'comprar-reservas-esterilizando',
              label: 'Comprar Divisas en el MULC y Esterilizar Pesos',
              jurisdictionTag: 'Atribución BCRA',
              description:
                'Aprovechá la ola exportadora para engrosar reservas netas sin desanclar la inflación.',
              tradeOffSummary: 'Reservas +USD 580M · Brecha -2,4 pp · Riesgo País -30 pb',
              tone: 'emerald',
              effects: { netReservesUsdM: 580, fxGap: -2.4, countryRiskBps: -30, silobolsasStock: -2.0 },
            },
            {
              id: 'aprovechar-desarme-cepo-parcial',
              label: 'Usar el Flujo para Descomprimir Pagos Importadores',
              jurisdictionTag: 'Atribución BCRA',
              description:
                'Normalizá cadenas productivas e impulsá actividad acumulando un colchón moderado.',
              tradeOffSummary: 'Reservas +USD 320M · Actividad +0,65 pts · IPC -0,25 pp',
              tone: 'sky',
              effects: { netReservesUsdM: 320, activityIndex: 0.65, monthlyInflation: -0.25, silobolsasStock: -1.5 },
            },
          ]
        : [
            {
              id: 'fortalecer-caja-cut-reservas',
              label: 'Captar Recaudación Extra y Comprar Dólares para Cupones',
              jurisdictionTag: 'Atribución Hacienda',
              description:
                'Guardá el superávit adicional para blindar los vencimientos soberanos en dólares.',
              tradeOffSummary: 'Caja CUT +$0,32 B · Reservas +USD 420M · Riesgo País -40 pb',
              tone: 'emerald',
              effects: { cajaCUT: 0.32, netReservesUsdM: 420, countryRiskBps: -40, silobolsasStock: -1.8 },
            },
            {
              id: 'bajar-retenciones-trigo-incentivo',
              label: 'Recortar Retenciones de Cosecha Fina para Incentivar Inversión',
              jurisdictionTag: 'Atribución Hacienda / Agro',
              description:
                'Resigná parte de la caja extraordinaria para potenciar actividad regional y confianza.',
              tradeOffSummary: 'Reservas +USD 490M · Actividad +0,75 pts · Seguridad Jurídica +4',
              tone: 'sky',
              effects: { netReservesUsdM: 490, activityIndex: 0.75, seguridadJuridica: 4, silobolsasStock: -2.5 },
            },
          ],
  },

  // --------------------------------------------------------------------------
  // CISNE_BLANCO (OPORTUNIDADES POSITIVAS SORPRESIVAS)
  // --------------------------------------------------------------------------
  {
    id: 'megainversion-litio-cobre-rigi',
    category: 'CISNE_BLANCO',
    severity: 'opportunity',
    isUnique: true,
    cooldownTurns: 16,
    eligibleRoles: ['bcra-president', 'economy-minister'],
    title: 'Cisne Blanco: Megaproyecto Minero de Litio y Cobre Aprueba Desembolso',
    summary:
      'Un consorcio internacional confirma la decisión final de inversión por USD 2.800M en el NOA y San Juan, con primer tramo inmediato de ingreso financiero.',
    sourceDesk: 'Inversión Extranjera Directa · Minería',
    baseWeight: 0.75,
    mutatorMultipliers: {
      contextoGlobal: { VIENTO_DE_COLA: 1.9, ESTABLE: 1.0, SHOCK_EXTERNO_FED: 0.5 },
      climaSocialPolitico: { CONSENSUAL: 1.45, CONFLICTIVIDAD_ALTA: 0.7 },
    },
    computeStateAffinity: (s) => ({
      multiplier: (s.seguridadJuridica ?? 60) >= 55 ? 1.45 : 0.75,
      reason: 'Estabilidad regulatoria y demanda mundial de minerales críticos.',
    }),
    buildOptions: (role) =>
      role === 'economy-minister'
        ? [
            {
              id: 'firmar-estabilidad-fiscal-rigi',
              label: 'Firmar Estabilidad Fiscal y Acelerar Obras de Acceso',
              jurisdictionTag: 'Atribución Hacienda · RIGI',
              description:
                'Consolidá la llegada de capitales y el derrame regional en empleo formal e infraestructura.',
              tradeOffSummary: 'Reservas +USD 720M · Actividad +0,85 pts · Riesgo País -65 pb · Seg. Jurídica +5',
              tone: 'emerald',
              effects: {
                netReservesUsdM: 720,
                activityIndex: 0.85,
                countryRiskBps: -65,
                seguridadJuridica: 5,
                credibility: 4,
              },
            },
            {
              id: 'negociar-regalias-provinciales-mayores',
              label: 'Negociar Aporte Extra de Infraestructura con Provincias',
              jurisdictionTag: 'Atribución Hacienda',
              description:
                'Sumá caja inmediata y apoyo de gobernadores con un ingreso inicial algo más gradual.',
              tradeOffSummary: 'Reservas +USD 480M · Caja CUT +$0,25 B · Tensión -6',
              tone: 'sky',
              effects: { netReservesUsdM: 480, cajaCUT: 0.25, politicalTension: -6, countryRiskBps: -35 },
            },
          ]
        : [
            {
              id: 'habilitar-libre-disponibilidad-inversion',
              label: 'Garantizar Libre Disponibilidad de Divisas para el Proyecto',
              jurisdictionTag: 'Normativa Cambiaria BCRA',
              description:
                'Brindá previsibilidad cambiaria para maximizar la liquidación del primer tramo en el país.',
              tradeOffSummary: 'Reservas +USD 680M · Riesgo País -60 pb · Credibilidad +4 · Brecha -2,5 pp',
              tone: 'emerald',
              effects: {
                netReservesUsdM: 680,
                countryRiskBps: -60,
                credibility: 4,
                fxGap: -2.5,
                seguridadJuridica: 4,
              },
            },
            {
              id: 'exigir-liquidacion-parcial-mulc',
              label: 'Captar Liquidación Plena en el MULC al Tipo Oficial',
              jurisdictionTag: 'Atribución BCRA',
              description:
                'Priorizá fortalecer reservas hoy aunque reduce el entusiasmo de futuros inversores.',
              tradeOffSummary: 'Reservas +USD 540M · Seguridad Jurídica -2 · Brecha -1,2 pp',
              tone: 'sky',
              effects: { netReservesUsdM: 540, seguridadJuridica: -2, fxGap: -1.2 },
            },
          ],
  },
  {
    id: 'boom-exportaciones-vaca-muerta',
    category: 'CISNE_BLANCO',
    severity: 'opportunity',
    isUnique: true,
    cooldownTurns: 16,
    eligibleRoles: ['bcra-president', 'economy-minister'],
    title: 'Cisne Blanco: Récord de Exportaciones Energéticas desde Vaca Muerta',
    summary:
      'La mayor eficiencia en pozos no convencionales y nuevos envíos a Chile y el Atlántico generan un salto inesperado en el superávit energético trimestral.',
    sourceDesk: 'Cuenca Neuquina · Balanza Energética',
    baseWeight: 0.75,
    mutatorMultipliers: {
      contextoGlobal: { VIENTO_DE_COLA: 1.75, ESTABLE: 1.05 },
    },
    computeStateAffinity: () => ({
      multiplier: 1.15,
      reason: 'Expansión productiva de crudo y gas no convencional.',
    }),
    buildOptions: (role) =>
      role === 'economy-minister'
        ? [
            {
              id: 'blindar-superavit-y-bajar-riesgo',
              label: 'Destinar Superávit Energético a Comprimir Riesgo País',
              jurisdictionTag: 'Atribución Hacienda',
              description:
                'Anunciá fortalecimiento estructural de balanza comercial y acumulación de reservas del Tesoro.',
              tradeOffSummary: 'Reservas +USD 620M · Riesgo País -60 pb · Caja CUT +$0,28 B',
              tone: 'emerald',
              effects: { netReservesUsdM: 620, countryRiskBps: -60, cajaCUT: 0.28, credibility: 3 },
            },
            {
              id: 'reinvertir-ductos-actividad',
              label: 'Acelerar Obras de Evacuación y Alivio a PyMEs Energéticas',
              jurisdictionTag: 'Atribución Hacienda / Energía',
              description:
                'Potenciá actividad industrial y empleo técnico aprovechando el envión de caja.',
              tradeOffSummary: 'Reservas +USD 420M · Actividad +0,95 pts · Tensión -5',
              tone: 'sky',
              effects: { netReservesUsdM: 420, activityIndex: 0.95, politicalTension: -5 },
            },
          ]
        : [
            {
              id: 'acumular-reservas-vaca-muerta',
              label: 'Acumular Divisas Energéticas y Reducir Pasivos',
              jurisdictionTag: 'Atribución BCRA',
              description:
                'Consolidá la hoja de balance del BCRA aprovechando los dólares estructurales de energía.',
              tradeOffSummary: 'Reservas +USD 660M · Brecha -2,6 pp · Credibilidad +3',
              tone: 'emerald',
              effects: { netReservesUsdM: 660, fxGap: -2.6, credibility: 3, countryRiskBps: -45 },
            },
            {
              id: 'reducir-brecha-y-relajar-cepo',
              label: 'Aprovechar el Flujo para Reducir Brecha y Normalizar Pagos',
              jurisdictionTag: 'Atribución BCRA',
              description:
                'Destrabá giros atrasados y enfriá expectativas inflacionarias con oferta genuina.',
              tradeOffSummary: 'Reservas +USD 390M · Brecha -3,6 pp · IPC -0,30 pp',
              tone: 'sky',
              effects: { netReservesUsdM: 390, fxGap: -3.6, monthlyInflation: -0.3 },
            },
          ],
  },
  {
    id: 'reingreso-flujos-emergentes-global',
    category: 'CISNE_BLANCO',
    severity: 'opportunity',
    isUnique: false,
    cooldownTurns: 15,
    eligibleRoles: ['bcra-president', 'economy-minister'],
    title: 'Cisne Blanco: Ola de Apetito Global por Activos Emergentes',
    summary:
      'Fondos globales rotan liquidez hacia deuda latinoamericana de alto rendimiento, comprimiendo spreads soberanos y reabriendo ventanas financieras.',
    sourceDesk: 'Mercados Emergentes · Londres / NY',
    baseWeight: 0.8,
    mutatorMultipliers: {
      contextoGlobal: { VIENTO_DE_COLA: 2.2, ESTABLE: 0.9, SHOCK_EXTERNO_FED: 0.25 },
    },
    computeStateAffinity: (s) => ({
      multiplier: s.credibility >= 45 ? 1.4 : 0.75,
      reason: 'Liquidez internacional favorable buscando rendimiento en mercados emergentes.',
    }),
    buildOptions: (role) =>
      role === 'bcra-president'
        ? [
            {
              id: 'capitalizar-entrada-sin-recalentar',
              label: 'Acumular Reservas con Esterilización Prudente',
              jurisdictionTag: 'Atribución BCRA',
              description:
                'Convertí el viento de cola externo en reservas propias evitando atraso cambiario excesivo.',
              tradeOffSummary: 'Reservas +USD 520M · Riesgo País -55 pb · Brecha -2,0 pp',
              tone: 'emerald',
              effects: { netReservesUsdM: 520, countryRiskBps: -55, fxGap: -2.0, credibility: 3 },
            },
            {
              id: 'descomprimir-tasa-y-credito',
              label: 'Aprovechar la Calma para Impulsar Crédito Privado',
              jurisdictionTag: 'Atribución BCRA',
              description:
                'Canalizá la liquidez hacia financiamiento productivo y recuperación de actividad.',
              tradeOffSummary: 'Reservas +USD 290M · Actividad +0,75 pts · Riesgo País -35 pb',
              tone: 'sky',
              effects: { netReservesUsdM: 290, activityIndex: 0.75, countryRiskBps: -35 },
            },
          ]
        : [
            {
              id: 'extender-plazos-deuda-ventana',
              label: 'Aprovechar Ventana para Extender Vencimientos de Deuda',
              jurisdictionTag: 'Atribución Finanzas / Hacienda',
              description:
                'Despejá el perfil de vencimientos del próximo año con menor tasa y compresión de riesgo.',
              tradeOffSummary: 'Riesgo País -75 pb · Caja CUT +$0,25 B · Credibilidad +3',
              tone: 'emerald',
              effects: { countryRiskBps: -75, cajaCUT: 0.25, credibility: 3, netReservesUsdM: 260 },
            },
            {
              id: 'mantener-emision-cero-deuda-neta',
              label: 'Priorizar Desendeudamiento Neto y Superávit',
              jurisdictionTag: 'Atribución Hacienda',
              description:
                'No tomes deuda nueva y dejá que la escasez de bonos impulse aún más las paridades.',
              tradeOffSummary: 'Riesgo País -55 pb · Credibilidad +4 · Reservas +USD 180M',
              tone: 'sky',
              effects: { countryRiskBps: -55, credibility: 4, netReservesUsdM: 180 },
            },
          ],
  },
];

export const SYSTEMIC_EVENTS_CATALOG: SystemicEventDefinition[] = [
  ...EVENTS_POOL_32,
  ...EVENTS_POOL_FOLLOWUPS,
  ...LEGACY_SYSTEMIC_EVENTS_CATALOG,
];

export function getSystemicEventDefinitionById(eventId: string): SystemicEventDefinition | undefined {
  return SYSTEMIC_EVENTS_CATALOG.find((e) => e.id === eventId);
}

// ============================================================================
// 3. DYNAMIC PROBABILITY & WEIGHTED DIRECTOR SELECTION (ZERO FIXED MONTHS)
// ============================================================================

/**
 * Calculates variable base trigger probability strictly within [0.35, 0.65] (35%–65%)
 * based on real macroeconomic tension (no hardcoded month numbers).
 */
export function computeDynamicEventProbability(snapshot: MacroSnapshot): number {
  let stress = 0;
  if (snapshot.fxGap > 20) stress += Math.min(0.12, (snapshot.fxGap - 20) * 0.0025);
  if (snapshot.netReservesUsdM < 1500) {
    stress += Math.min(0.08, (1500 - snapshot.netReservesUsdM) / 50000);
  }
  if (snapshot.monthlyInflation > 4.5) {
    stress += Math.min(0.07, (snapshot.monthlyInflation - 4.5) * 0.008);
  }
  if ((snapshot.unionTariff?.realWageIndex ?? 96) < 94) {
    stress += 0.04;
  }
  if ((snapshot.temporalCash?.cutCashFlow.deudaFlotanteTrn ?? 0) > 0.35) {
    stress += 0.03;
  }
  if (snapshot.politicalTension > 50) {
    stress += Math.min(0.05, (snapshot.politicalTension - 50) * 0.0015);
  }
  // Base 35% + stress up to 65%
  return round2(clamp(0.35 + stress, 0.35, 0.65, 0.42));
}

function computeMutatorMultiplier(
  def: SystemicEventDefinition,
  mutators: WorldSeedMutators
): number {
  let m = 1.0;

  // Category-level macro climate bias from the 3 hidden run mutators
  if (mutators.climaCiclo === 'LA_NINA_SEVERA') {
    if (def.category === 'CAMBIARIO') m *= 1.25;
    if (def.category === 'CISNE_BLANCO') m *= 0.6;
  } else if (mutators.climaCiclo === 'COSECHA_RECORD') {
    if (def.category === 'CISNE_BLANCO') m *= 1.35;
    if (def.category === 'CAMBIARIO') m *= 0.85;
  }

  if (mutators.contextoGlobal === 'VIENTO_DE_COLA') {
    if (def.category === 'CISNE_BLANCO') m *= 1.45;
    if (def.category === 'EXTERNO') m *= 0.75;
    if (def.category === 'CISNE_NEGRO') m *= 0.85;
  } else if (mutators.contextoGlobal === 'SHOCK_EXTERNO_FED') {
    if (def.category === 'EXTERNO') m *= 1.45;
    if (def.category === 'CAMBIARIO') m *= 1.2;
    if (def.category === 'CISNE_NEGRO') m *= 1.2;
    if (def.category === 'CISNE_BLANCO') m *= 0.55;
  }

  if (mutators.climaSocialPolitico === 'CONFLICTIVIDAD_ALTA') {
    if (def.category === 'GREMIAL') m *= 1.4;
    if (def.category === 'JUDICIAL') m *= 1.2;
    if (def.category === 'CISNE_NEGRO') m *= 1.15;
  } else if (mutators.climaSocialPolitico === 'CONSENSUAL') {
    if (def.category === 'GREMIAL') m *= 0.65;
    if (def.category === 'JUDICIAL') m *= 0.75;
    if (def.category === 'CISNE_NEGRO') m *= 0.8;
    if (def.category === 'CISNE_BLANCO') m *= 1.25;
  }

  const spec = def.mutatorMultipliers;
  if (!spec) return m;
  if (spec.climaCiclo?.[mutators.climaCiclo]) {
    m *= spec.climaCiclo[mutators.climaCiclo]!;
  }
  if (spec.contextoGlobal?.[mutators.contextoGlobal]) {
    m *= spec.contextoGlobal[mutators.contextoGlobal]!;
  }
  if (spec.climaSocialPolitico?.[mutators.climaSocialPolitico]) {
    m *= spec.climaSocialPolitico[mutators.climaSocialPolitico]!;
  }
  return m;
}

function instantiateEvent(
  def: SystemicEventDefinition,
  snapshot: MacroSnapshot,
  role: PlayerRole,
  triggerReason: string,
  followUpMeta?: ScheduledFollowUpEvent
): ActiveSystemicEvent {
  return {
    id: def.id,
    instanceId: `${def.id}-m${snapshot.month}`,
    month: snapshot.month,
    dateLabel: snapshot.dateLabel,
    category: def.category,
    severity: def.severity,
    isUnique: def.isUnique,
    isFollowUp: Boolean(followUpMeta),
    roleCompatibility: def.roleCompatibility ?? 'AMBOS',
    followUpOriginTitle: followUpMeta?.originEventTitle,
    followUpOriginChoice: followUpMeta?.originChoiceLabel,
    title: def.title,
    summary: def.summary,
    sourceDesk: def.sourceDesk,
    triggerReason,
    playerRole: role,
    options: def.buildOptions(role, snapshot),
  };
}

export interface EvaluateEventDirectorOptions {
  isPreview?: boolean;
  disableEventDirector?: boolean;
  /** Optional custom RNG returning [0, 1) for deterministic tests */
  eventRandomFn?: () => number;
}

export interface EvaluateEventDirectorResult {
  nextDirectorState: EventDirectorState;
  triggeredEvent: ActiveSystemicEvent | null;
}

/**
 * Evaluates one monthly turn in the Systemic Event Director:
 * - Zero hardcoded months.
 * - Fires due branching follow-ups first.
 * - Respects 1–2 turn post-crisis silence windows.
 * - Enforces 35%–65% dynamic base probability.
 * - Enforces unique non-repetition, 10–16 turn recurring cooldowns, and no consecutive duplicate categories.
 */
export function evaluateEventDirectorTurn(
  snapshot: MacroSnapshot,
  options?: EvaluateEventDirectorOptions
): EvaluateEventDirectorResult {
  const prevState = normalizeEventDirectorState(snapshot.eventDirector, snapshot.worldSeed);
  const baseProb = computeDynamicEventProbability(snapshot);
  const baseProbPct = Math.round(baseProb * 100);

  if (options?.isPreview || options?.disableEventDirector || snapshot.pendingSystemicEvent) {
    return {
      nextDirectorState: {
        ...prevState,
        lastBaseProbabilityPct: baseProbPct,
      },
      triggeredEvent: snapshot.pendingSystemicEvent ?? null,
    };
  }

  const role: PlayerRole = snapshot.playerRole ?? 'bcra-president';
  const nextMonth = snapshot.month;

  // 1. Check scheduled branching follow-up chains due this turn (2–5 turns after triggering choice)
  const dueIdx = prevState.scheduledFollowUps.findIndex((f) => f.targetMonth <= nextMonth);
  if (dueIdx >= 0) {
    const due = prevState.scheduledFollowUps[dueIdx];
    const remainingFollowUps = prevState.scheduledFollowUps.filter((_, idx) => idx !== dueIdx);
    const def = getSystemicEventDefinitionById(due.eventId);

    // Ensure unique follow-ups never fire twice even if scheduled twice
    const alreadyUniqueTriggered = Boolean(def?.isUnique && prevState.triggeredEventIds.includes(due.eventId));
    if (def && !alreadyUniqueTriggered) {
      const triggered = instantiateEvent(
        def,
        snapshot,
        role,
        `Secuela directa (${nextMonth - due.scheduledOnMonth} turnos después) de "${due.originEventTitle}" (${due.originChoiceLabel}).`,
        due
      );
      const nextTriggeredIds = prevState.triggeredEventIds.includes(def.id)
        ? prevState.triggeredEventIds
        : [...prevState.triggeredEventIds, def.id];
      return {
        triggeredEvent: triggered,
        nextDirectorState: {
          ...prevState,
          triggeredEventIds: nextTriggeredIds,
          lastTriggeredMonthByEventId: {
            ...prevState.lastTriggeredMonthByEventId,
            [def.id]: nextMonth,
          },
          recentEventCategories: [def.category, ...prevState.recentEventCategories].slice(0, 8),
          scheduledFollowUps: remainingFollowUps,
          lastBaseProbabilityPct: baseProbPct,
          lastDirectorNote: `Secuela activada: ${def.title}.`,
        },
      };
    }

    // Drop stale/already-used follow-up cleanly
    return {
      triggeredEvent: null,
      nextDirectorState: {
        ...prevState,
        scheduledFollowUps: remainingFollowUps,
        lastBaseProbabilityPct: baseProbPct,
      },
    };
  }

  // 2. Post-crisis silence window (1 to 2 turns without heavy random events)
  if (prevState.silenceTurnsRemaining > 0) {
    return {
      triggeredEvent: null,
      nextDirectorState: {
        ...prevState,
        silenceTurnsRemaining: Math.max(0, prevState.silenceTurnsRemaining - 1),
        lastBaseProbabilityPct: baseProbPct,
        lastDirectorNote: 'Ventana de calma transitoria tras la última crisis.',
      },
    };
  }

  // 3. Dynamic probability roll (35%–65%) using seeded PRNG or test override
  const rng =
    options?.eventRandomFn ??
    createSeededEventRng(
      `${prevState.worldSeed}::turn-${nextMonth}::count-${prevState.triggeredEventIds.length}::hist-${prevState.resolvedHistory.length}`
    );

  const triggerRoll = rng();
  if (triggerRoll >= baseProb) {
    return {
      triggeredEvent: null,
      nextDirectorState: {
        ...prevState,
        lastBaseProbabilityPct: baseProbPct,
        lastDirectorNote: null,
      },
    };
  }

  // 4. Filter eligible events by memory, cooldown (10..16), consecutive category lock & role
  const lastCategory = prevState.recentEventCategories[0] ?? null;
  const weightedCandidates: Array<{
    def: SystemicEventDefinition;
    weight: number;
    reason: string;
  }> = [];

  for (const def of SYSTEMIC_EVENTS_CATALOG) {
    if (def.isFollowUpOnly) continue;
    if (!def.eligibleRoles.includes(role)) continue;
    if (def.isEligible && !def.isEligible(snapshot, prevState.mutators)) continue;

    // Never repeat unique events in the same game
    if (def.isUnique && prevState.triggeredEventIds.includes(def.id)) {
      continue;
    }

    // Never repeat same category in consecutive turns
    if (lastCategory && def.category === lastCategory) {
      continue;
    }

    // Enforce mandatory 10..16 turn cooldown on recurring events
    const lastFiredMonth = prevState.lastTriggeredMonthByEventId[def.id];
    if (typeof lastFiredMonth === 'number') {
      const effectiveCooldown = Math.max(10, Math.min(16, def.cooldownTurns));
      if (nextMonth - lastFiredMonth < effectiveCooldown) {
        continue;
      }
    }

    const stateAffinity = def.computeStateAffinity(snapshot);
    const mutatorMult = computeMutatorMultiplier(def, prevState.mutators);
    const totalWeight = Math.max(0.05, def.baseWeight * stateAffinity.multiplier * mutatorMult);
    weightedCandidates.push({
      def,
      weight: totalWeight,
      reason: stateAffinity.reason,
    });
  }

  if (weightedCandidates.length === 0) {
    return {
      triggeredEvent: null,
      nextDirectorState: {
        ...prevState,
        lastBaseProbabilityPct: baseProbPct,
      },
    };
  }

  // 5. Weighted random draw
  const totalWeight = weightedCandidates.reduce((acc, c) => acc + c.weight, 0);
  let pickTarget = rng() * totalWeight;
  let chosen = weightedCandidates[weightedCandidates.length - 1];
  for (const cand of weightedCandidates) {
    pickTarget -= cand.weight;
    if (pickTarget <= 0) {
      chosen = cand;
      break;
    }
  }

  const triggered = instantiateEvent(chosen.def, snapshot, role, chosen.reason);
  const nextTriggeredIds = prevState.triggeredEventIds.includes(chosen.def.id)
    ? prevState.triggeredEventIds
    : [...prevState.triggeredEventIds, chosen.def.id];

  return {
    triggeredEvent: triggered,
    nextDirectorState: {
      ...prevState,
      triggeredEventIds: nextTriggeredIds,
      lastTriggeredMonthByEventId: {
        ...prevState.lastTriggeredMonthByEventId,
        [chosen.def.id]: nextMonth,
      },
      recentEventCategories: [chosen.def.category, ...prevState.recentEventCategories].slice(0, 8),
      lastBaseProbabilityPct: baseProbPct,
      lastDirectorNote: `${SYSTEMIC_EVENT_CATEGORY_LABELS[chosen.def.category]}: ${chosen.def.title}.`,
    },
  };
}

// ============================================================================
// 4. EVENT RESOLUTION, SILENCE WINDOW & BRANCHING FOLLOW-UP SCHEDULING
// ============================================================================

function applyEffectDeltaToSnapshot(
  snapshot: MacroSnapshot,
  effects: SystemicEventEffectDelta
): MacroSnapshot {
  const tc = normalizeTemporalCashState(snapshot.temporalCash, snapshot);
  const nextGap = round1(clamp(snapshot.fxGap + (effects.fxGap ?? 0), 0, 260, snapshot.fxGap));
  const nextInf = round1(
    clamp(snapshot.monthlyInflation + (effects.monthlyInflation ?? 0), 0.1, 45, snapshot.monthlyInflation)
  );
  const nextRem = round1(
    clamp(snapshot.remInflation3m + (effects.remInflation3m ?? 0), 0.2, 48, snapshot.remInflation3m)
  );
  const derivedActivityDelta =
    effects.activityIndex !== undefined
      ? effects.activityIndex
      : effects.emaeDeltaPct !== undefined
        ? round2(effects.emaeDeltaPct * 1.4)
        : 0;
  const nextAct = round1(
    clamp(snapshot.activityIndex + derivedActivityDelta, 50, 140, snapshot.activityIndex)
  );
  const emaeDelta = effects.emaeDeltaPct ?? 0;
  const baseEmae = snapshot.emaeMensual ?? snapshot.nationalAccounts?.emaeMensual ?? 0;
  const nextEmae =
    emaeDelta !== 0 ? round2(clamp(baseEmae + emaeDelta, -18, 18, baseEmae)) : snapshot.emaeMensual;
  const pbiFactor = emaeDelta !== 0 ? 1 + emaeDelta / 100 : 1;
  const basePbiReal = snapshot.pbiRealIndice ?? snapshot.nationalAccounts?.pbiRealIndice ?? 100;
  const nextPbiReal =
    emaeDelta !== 0
      ? round1(clamp(basePbiReal * pbiFactor, 55, 180, basePbiReal))
      : snapshot.pbiRealIndice;
  const basePbiNominal = snapshot.pbiNominalUSD ?? snapshot.nationalAccounts?.pbiNominalUSD ?? 610;
  const nextPbiNominal =
    emaeDelta !== 0
      ? round1(clamp(basePbiNominal * pbiFactor, 250, 1400, basePbiNominal))
      : snapshot.pbiNominalUSD;

  const nextCred = Math.round(
    clamp(snapshot.credibility + (effects.credibility ?? 0), 5, 100, snapshot.credibility)
  );
  const nextReserves = Math.round(snapshot.netReservesUsdM + (effects.netReservesUsdM ?? 0));
  const nextGross =
    typeof snapshot.grossReservesUsdM === 'number'
      ? Math.max(0, Math.round(snapshot.grossReservesUsdM + (effects.netReservesUsdM ?? 0)))
      : snapshot.grossReservesUsdM;
  const nextTension = Math.round(
    clamp(snapshot.politicalTension + (effects.politicalTension ?? 0), 0, 100, snapshot.politicalTension)
  );
  const nextDeficit = round2(snapshot.treasuryDeficitTrn + (effects.treasuryDeficitTrn ?? 0));
  const nextCut = round2(Math.max(0, tc.cutCashFlow.cajaCUT + (effects.cajaCUT ?? 0)));
  const nextFloat = round2(Math.max(0, tc.cutCashFlow.deudaFlotanteTrn + (effects.deudaFlotanteTrn ?? 0)));
  const nextLegal = Math.round(
    clamp((snapshot.seguridadJuridica ?? 62) + (effects.seguridadJuridica ?? 0), 10, 100, 62)
  );
  const nextSilo =
    typeof snapshot.silobolsasStock === 'number'
      ? round1(clamp(snapshot.silobolsasStock + (effects.silobolsasStock ?? 0), 0, 45, snapshot.silobolsasStock))
      : snapshot.silobolsasStock;
  const baseStockGanadero =
    snapshot.stockGanadero ?? snapshot.structuralWave2?.stockGanadero ?? 100;
  const nextStockGanadero =
    effects.stockGanaderoDelta !== undefined
      ? round1(clamp(baseStockGanadero + effects.stockGanaderoDelta, 40, 135, baseStockGanadero))
      : snapshot.stockGanadero;

  return {
    ...snapshot,
    netReservesUsdM: nextReserves,
    grossReservesUsdM: nextGross,
    fxGap: nextGap,
    financialFx: Math.round(snapshot.officialFx * (1 + nextGap / 100)),
    monthlyInflation: nextInf,
    remInflation3m: nextRem,
    activityIndex: nextAct,
    emaeMensual: nextEmae,
    pbiRealIndice: nextPbiReal,
    pbiNominalUSD: nextPbiNominal,
    pbiPerCapitaUSD:
      typeof nextPbiNominal === 'number'
        ? Math.round((nextPbiNominal * 1000) / 47)
        : snapshot.pbiPerCapitaUSD,
    credibility: nextCred,
    politicalTension: nextTension,
    treasuryDeficitTrn: nextDeficit,
    cajaCUT: nextCut,
    seguridadJuridica: nextLegal,
    silobolsasStock: nextSilo,
    stockGanadero: nextStockGanadero,
    nationalAccounts:
      snapshot.nationalAccounts && emaeDelta !== 0
        ? {
            ...snapshot.nationalAccounts,
            emaeMensual: nextEmae ?? snapshot.nationalAccounts.emaeMensual,
            pbiRealIndice: nextPbiReal ?? snapshot.nationalAccounts.pbiRealIndice,
            pbiNominalUSD: nextPbiNominal ?? snapshot.nationalAccounts.pbiNominalUSD,
            pbiPerCapitaUSD:
              typeof nextPbiNominal === 'number'
                ? Math.round((nextPbiNominal * 1000) / 47)
                : snapshot.nationalAccounts.pbiPerCapitaUSD,
          }
        : snapshot.nationalAccounts,
    temporalCash: {
      ...tc,
      cutCashFlow: {
        ...tc.cutCashFlow,
        cajaCUT: nextCut,
        deudaFlotanteTrn: nextFloat,
      },
    },
    capitalMarkets: snapshot.capitalMarkets
      ? {
          ...snapshot.capitalMarkets,
          countryRiskBps: Math.round(
            clamp(
              snapshot.capitalMarkets.countryRiskBps + (effects.countryRiskBps ?? 0),
              200,
              4800,
              snapshot.capitalMarkets.countryRiskBps
            )
          ),
        }
      : snapshot.capitalMarkets,
    ministerModeState: snapshot.ministerModeState
      ? {
          ...snapshot.ministerModeState,
          socialUnrestPct: Math.round(
            clamp(
              snapshot.ministerModeState.socialUnrestPct + (effects.socialUnrestPct ?? 0),
              0,
              100,
              snapshot.ministerModeState.socialUnrestPct
            )
          ),
          presidentialTrustPct: Math.round(
            clamp(
              snapshot.ministerModeState.presidentialTrustPct +
                (effects.presidentialApprovalDeltaPct ?? 0) +
                Math.round((effects.governabilityDeltaPct ?? 0) * 0.5),
              0,
              100,
              snapshot.ministerModeState.presidentialTrustPct
            )
          ),
        }
      : snapshot.ministerModeState,
    congress:
      snapshot.congress && effects.governabilityDeltaPct !== undefined
        ? {
            ...snapshot.congress,
            governingSupportPct: round1(
              clamp(
                snapshot.congress.governingSupportPct + effects.governabilityDeltaPct,
                10,
                85,
                snapshot.congress.governingSupportPct
              )
            ),
          }
        : snapshot.congress,
    cabinetDynamics:
      snapshot.cabinetDynamics && effects.presidentialApprovalDeltaPct !== undefined
        ? {
            ...snapshot.cabinetDynamics,
            presidentialApprovalPct: round1(
              clamp(
                snapshot.cabinetDynamics.presidentialApprovalPct +
                  effects.presidentialApprovalDeltaPct,
                5,
                88,
                snapshot.cabinetDynamics.presidentialApprovalPct
              )
            ),
          }
        : snapshot.cabinetDynamics,
    unionTariff: snapshot.unionTariff
      ? {
          ...snapshot.unionTariff,
          realWageIndex: round1(
            clamp(
              snapshot.unionTariff.realWageIndex + (effects.realWageIndex ?? 0),
              55,
              135,
              snapshot.unionTariff.realWageIndex
            )
          ),
        }
      : snapshot.unionTariff,
    structuralWave2:
      snapshot.structuralWave2 && typeof nextStockGanadero === 'number'
        ? {
            ...snapshot.structuralWave2,
            stockGanadero: nextStockGanadero,
          }
        : snapshot.structuralWave2,
    structuralWave4: snapshot.structuralWave4
      ? {
          ...snapshot.structuralWave4,
          seguridadJuridica: nextLegal,
        }
      : snapshot.structuralWave4,
    structuralMechanics: snapshot.structuralMechanics && typeof nextSilo === 'number'
      ? {
          ...snapshot.structuralMechanics,
          silobolsasStock: nextSilo,
        }
      : snapshot.structuralMechanics,
  };
}

export function resolveSystemicEventChoice(
  snapshot: MacroSnapshot,
  optionId: string,
  rngOverride?: () => number
): {
  updatedSnapshot: MacroSnapshot;
  executed: boolean;
  notice: string;
  scheduledFollowUp: ScheduledFollowUpEvent | null;
} {
  const active = snapshot.pendingSystemicEvent;
  if (!active) {
    return {
      updatedSnapshot: snapshot,
      executed: false,
      notice: 'No hay un evento sistémico pendiente de resolución.',
      scheduledFollowUp: null,
    };
  }

  const chosenOption = active.options.find((o) => o.id === optionId) ?? active.options[0];
  const director = normalizeEventDirectorState(snapshot.eventDirector, snapshot.worldSeed);
  const rng =
    rngOverride ??
    createSeededEventRng(`${director.worldSeed}::resolve-${active.instanceId}-${chosenOption.id}`);

  // 1. Apply macro effect deltas
  let nextSnap = applyEffectDeltaToSnapshot(snapshot, chosenOption.effects);

  // 2. Post-crisis silence window: 1 to 2 turns after resolving a critical event
  let nextSilence = director.silenceTurnsRemaining;
  if (active.severity === 'critical') {
    const silenceRoll = rng() < 0.5 ? 1 : 2;
    nextSilence = Math.max(nextSilence, silenceRoll);
  }

  // 3. Branching sequel scheduling (random 2 to 5 turns delay)
  let scheduledFollowUp: ScheduledFollowUpEvent | null = null;
  const nextScheduled = [...director.scheduledFollowUps];
  if (chosenOption.followUpEventId) {
    const [minDelay, maxDelay] = chosenOption.followUpDelayRange ?? [2, 5];
    const safeMin = Math.max(2, Math.min(5, Math.round(minDelay)));
    const safeMax = Math.max(safeMin, Math.min(5, Math.round(maxDelay)));
    const delayTurns = safeMin + Math.floor(rng() * (safeMax - safeMin + 1));
    scheduledFollowUp = {
      eventId: chosenOption.followUpEventId,
      targetMonth: snapshot.month + delayTurns,
      scheduledOnMonth: snapshot.month,
      originEventId: active.id,
      originEventTitle: active.title,
      originChoiceLabel: chosenOption.label,
    };
    nextScheduled.push(scheduledFollowUp);
  }

  const notice = `Evento ${SYSTEMIC_EVENT_CATEGORY_LABELS[active.category]} · ${active.title}: elegiste "${chosenOption.label}" (${chosenOption.tradeOffSummary}).`;

  const record: ResolvedSystemicEventRecord = {
    instanceId: active.instanceId,
    eventId: active.id,
    month: snapshot.month,
    category: active.category,
    severity: active.severity,
    title: active.title,
    chosenOptionId: chosenOption.id,
    chosenOptionLabel: chosenOption.label,
    outcomeNotice: notice,
    scheduledFollowUpEventId: scheduledFollowUp?.eventId ?? null,
  };

  nextSnap = {
    ...nextSnap,
    pendingSystemicEvent: null,
    worldSeed: director.worldSeed,
    eventDirector: {
      ...director,
      silenceTurnsRemaining: nextSilence,
      scheduledFollowUps: nextScheduled.slice(0, 12),
      resolvedHistory: [record, ...director.resolvedHistory].slice(0, 24),
      lastDirectorNote: notice,
    },
  };

  return {
    updatedSnapshot: nextSnap,
    executed: true,
    notice,
    scheduledFollowUp,
  };
}
