import type {
  BilateralTradeAgreementId,
  CongressionalBalanceState,
  DeregulationPackageId,
  DeregulationPackageState,
  DifferentiatedRetentions,
  DistortiveTaxCutLevel,
  EconomyMinisterModeState,
  EconomyMinisterPolicy,
  FgsMarketSupportMode,
  JointBcraFiscalPact,
  LegislativeTrackMode,
  MacroSnapshot,
  MinisterAdvancedState,
  MinisterLegislativeProposalId,
  PendingLegislativeBill,
  RegionalBlocId,
  RegionalPactState,
  RigiProjectId,
  RigiProjectState,
  TariffSegmentationMode,
  TreasuryFxPurchaseSource,
} from '../simulation/types';
import {
  BILATERAL_TRADE_AGREEMENT_CATALOG,
  createInitialEnergyInfrastructureState,
  createInitialTradePolicyState,
  normalizeEnergyInfrastructureState,
  normalizeTradePolicyState,
  normalizeWageBargainingMode,
} from './jurisdictionEngine';
import {
  createInitialCammesaState,
  evaluateEnergyAndCammesaTurn,
  evaluateTaxMatrixAndLaffer,
  evaluateTradeAndLaborSecretariats,
  normalizeCammesaState,
} from './secretariatsEngine';

function safeFinite(v: unknown, fallback: number): number {
  return typeof v === 'number' && Number.isFinite(v) ? v : fallback;
}

function clamp(v: number, min: number, max: number): number {
  const n = safeFinite(v, min);
  return Math.max(min, Math.min(max, n));
}

function round1(v: number): number {
  return Math.round(v * 10) / 10;
}

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

// ============================================================================
// 1. Catálogos de Etapa 10 (Retenciones, RIGI, Desregulación, Bloques Regionales)
// ============================================================================

export const DEFAULT_DIFFERENTIATED_RETENTIONS: DifferentiatedRetentions = {
  soyPct: 33,
  cerealsPct: 12,
  meatDairyPct: 6,
  regionalEconomiesPct: 5,
  energyMiningPct: 8,
};

/** Weighted average aligned with Argentine export basket shares (Soja 42%, Cereales 23%, Carnes/Lácteos 10%, Regionales 13%, Energía/Minería 12%) */
export function computeWeightedRetentionsPct(ret: DifferentiatedRetentions): number {
  const meatDairy = ret.meatDairyPct ?? DEFAULT_DIFFERENTIATED_RETENTIONS.meatDairyPct ?? 6;
  const weighted =
    ret.soyPct * 0.42 +
    ret.cerealsPct * 0.23 +
    meatDairy * 0.1 +
    ret.regionalEconomiesPct * 0.13 +
    ret.energyMiningPct * 0.12;
  return Math.round(clamp(weighted, 0, 45));
}

export function normalizeDifferentiatedRetentions(
  raw?: Partial<DifferentiatedRetentions> | null
): DifferentiatedRetentions {
  if (!raw) return { ...DEFAULT_DIFFERENTIATED_RETENTIONS };
  return {
    soyPct: Math.round(clamp(raw.soyPct ?? DEFAULT_DIFFERENTIATED_RETENTIONS.soyPct, 0, 40)),
    cerealsPct: Math.round(
      clamp(raw.cerealsPct ?? DEFAULT_DIFFERENTIATED_RETENTIONS.cerealsPct, 0, 30)
    ),
    meatDairyPct: Math.round(
      clamp(raw.meatDairyPct ?? DEFAULT_DIFFERENTIATED_RETENTIONS.meatDairyPct ?? 6, 0, 15)
    ),
    regionalEconomiesPct: Math.round(
      clamp(
        raw.regionalEconomiesPct ?? DEFAULT_DIFFERENTIATED_RETENTIONS.regionalEconomiesPct,
        0,
        20
      )
    ),
    energyMiningPct: Math.round(
      clamp(raw.energyMiningPct ?? DEFAULT_DIFFERENTIATED_RETENTIONS.energyMiningPct, 0, 15)
    ),
  };
}

export interface RigiProjectSpec {
  id: RigiProjectId;
  name: string;
  sectorLabel: string;
  maturationTurns: number;
  maturationTurnsWithRigiLaw: number;
  monthlyUsdInflowM: number;
  activityBonusPts: number;
  monthlyFiscalBonusTrn: number;
  approvalRiskCutBps: number;
  description: string;
}

export const RIGI_PROJECT_CATALOG: Record<RigiProjectId, RigiProjectSpec> = {
  'vaca-muerta': {
    id: 'vaca-muerta',
    name: 'Vaca Muerta GNL & Oleoductos',
    sectorLabel: 'Energía',
    maturationTurns: 6,
    maturationTurnsWithRigiLaw: 4,
    monthlyUsdInflowM: 380,
    activityBonusPts: 0.75,
    monthlyFiscalBonusTrn: 0.12,
    approvalRiskCutBps: -30,
    description: 'Gasoductos troncales y planta de licuefacción: +USD 380M/mes estructurales al madurar.',
  },
  'litio-cobre': {
    id: 'litio-cobre',
    name: 'Corredor Litio NOA & Cobre',
    sectorLabel: 'Minería',
    maturationTurns: 7,
    maturationTurnsWithRigiLaw: 5,
    monthlyUsdInflowM: 310,
    activityBonusPts: 0.55,
    monthlyFiscalBonusTrn: 0.1,
    approvalRiskCutBps: -25,
    description: 'Salares del NOA y proyectos de cobre en San Juan: +USD 310M/mes y divisas mineras estables.',
  },
  agroindustria: {
    id: 'agroindustria',
    name: 'Puertos y Bio-Agroindustria',
    sectorLabel: 'Agroindustria',
    maturationTurns: 4,
    maturationTurnsWithRigiLaw: 3,
    monthlyUsdInflowM: 210,
    activityBonusPts: 0.6,
    monthlyFiscalBonusTrn: 0.08,
    approvalRiskCutBps: -20,
    description: 'Terminales portuarias, molienda y biocombustibles: rápida maduración y +USD 210M/mes.',
  },
  'economia-conocimiento': {
    id: 'economia-conocimiento',
    name: 'Polo IA & Servicios Globales',
    sectorLabel: 'Conocimiento',
    maturationTurns: 5,
    maturationTurnsWithRigiLaw: 4,
    monthlyUsdInflowM: 240,
    activityBonusPts: 0.85,
    monthlyFiscalBonusTrn: 0.09,
    approvalRiskCutBps: -25,
    description: 'Centros de datos, software y servicios exportables: +USD 240M/mes y empleo formal calificado.',
  },
};

export const RIGI_PROJECT_LIST: RigiProjectSpec[] = [
  RIGI_PROJECT_CATALOG['vaca-muerta'],
  RIGI_PROJECT_CATALOG['litio-cobre'],
  RIGI_PROJECT_CATALOG['agroindustria'],
  RIGI_PROJECT_CATALOG['economia-conocimiento'],
];

export interface DeregulationPackageSpec {
  id: DeregulationPackageId;
  name: string;
  shortLabel: string;
  transitionTurns: number;
  transitionUnrestDelta: number;
  transitionCongressPenalty: number;
  structuralCpiCutPp: number;
  structuralActivityPts: number;
  monthlyReservesImpactUsdM: number;
  description: string;
}

export const DEREGULATION_CATALOG: Record<DeregulationPackageId, DeregulationPackageSpec> = {
  'cielos-abiertos': {
    id: 'cielos-abiertos',
    name: 'Cielos Abiertos y Conectividad Aérea',
    shortLabel: 'Cielos Abiertos',
    transitionTurns: 2,
    transitionUnrestDelta: 5,
    transitionCongressPenalty: -2,
    structuralCpiCutPp: -0.18,
    structuralActivityPts: 0.4,
    monthlyReservesImpactUsdM: 35,
    description: 'Fricción gremial aeronáutica inicial (2 turnos); luego reduce costos turísticos y servicios.',
  },
  alquileres: {
    id: 'alquileres',
    name: 'Desregulación de Alquileres e Inmuebles',
    shortLabel: 'Alquileres',
    transitionTurns: 2,
    transitionUnrestDelta: 4,
    transitionCongressPenalty: -1,
    structuralCpiCutPp: -0.25,
    structuralActivityPts: 0.35,
    monthlyReservesImpactUsdM: 0,
    description: 'Tensión inicial en contratos; luego expande la oferta habitacional y desacelera IPC servicios.',
  },
  'transporte-cargas': {
    id: 'transporte-cargas',
    name: 'Desregulación de Transporte de Cargas',
    shortLabel: 'Transp. Cargas',
    transitionTurns: 2,
    transitionUnrestDelta: 6,
    transitionCongressPenalty: -2,
    structuralCpiCutPp: -0.22,
    structuralActivityPts: 0.5,
    monthlyReservesImpactUsdM: 45,
    description: 'Conflicto inicial con sindicatos de logística; luego baja fletes internos y costos exportadores.',
  },
  'importacion-insumos': {
    id: 'importacion-insumos',
    name: 'Apertura de Importación de Insumos',
    shortLabel: 'Insumos Imp.',
    transitionTurns: 2,
    transitionUnrestDelta: 4,
    transitionCongressPenalty: -2,
    structuralCpiCutPp: -0.28,
    structuralActivityPts: 0.45,
    monthlyReservesImpactUsdM: -65,
    description: 'Fricción industrial inicial; luego disciplina precios internos y reduce costos productivos.',
  },
};

export const DEREGULATION_LIST: DeregulationPackageSpec[] = [
  DEREGULATION_CATALOG['cielos-abiertos'],
  DEREGULATION_CATALOG['alquileres'],
  DEREGULATION_CATALOG['transporte-cargas'],
  DEREGULATION_CATALOG['importacion-insumos'],
];

export interface RegionalBlocSpec {
  id: RegionalBlocId;
  name: string;
  provincesLabel: string;
  congressVotesBonusPct: number;
  monthlyFiscalCostTrn: number;
  activityBonusPts: number;
  reservesBonusUsdM: number;
  description: string;
}

export const REGIONAL_BLOC_CATALOG: Record<RegionalBlocId, RegionalBlocSpec> = {
  'norte-grande': {
    id: 'norte-grande',
    name: 'Pacto Norte Grande',
    provincesLabel: 'NOA / NEA',
    congressVotesBonusPct: 6,
    monthlyFiscalCostTrn: 0.22,
    activityBonusPts: 0.2,
    reservesBonusUsdM: 25,
    description: '+6% votos en Congreso y freno a cuasi-monedas provinciales a cambio de obras focalizadas ($0,22 B/m).',
  },
  'region-centro': {
    id: 'region-centro',
    name: 'Pacto Región Centro',
    provincesLabel: 'Cba / Sta Fe / ER',
    congressVotesBonusPct: 7,
    monthlyFiscalCostTrn: 0.24,
    activityBonusPts: 0.35,
    reservesBonusUsdM: 55,
    description: '+7% votos en Congreso, apoyo productivo y cero cuasi-monedas ($0,24 B/m en infraestructura).',
  },
  patagonia: {
    id: 'patagonia',
    name: 'Pacto Bloque Patagónico',
    provincesLabel: 'Nqn / RN / Chu / SC',
    congressVotesBonusPct: 5,
    monthlyFiscalCostTrn: 0.18,
    activityBonusPts: 0.2,
    reservesBonusUsdM: 70,
    description: '+5% votos en Congreso, paz energética y cero cuasi-monedas ($0,18 B/m en refinanciación).',
  },
  cuyo: {
    id: 'cuyo',
    name: 'Pacto Bloque Cuyo',
    provincesLabel: 'Mza / SJ / SL',
    congressVotesBonusPct: 5,
    monthlyFiscalCostTrn: 0.19,
    activityBonusPts: 0.28,
    reservesBonusUsdM: 45,
    description: '+5% votos en Congreso, impulso minero/vitivinícola y desendeudamiento provincial ($0,19 B/m).',
  },
  amba: {
    id: 'amba',
    name: 'Pacto Metropolitano AMBA',
    provincesLabel: 'PBA / CABA',
    congressVotesBonusPct: 8,
    monthlyFiscalCostTrn: 0.3,
    activityBonusPts: 0.3,
    reservesBonusUsdM: 15,
    description: '+8% votos en Congreso, paz social metropolitana (-3% conflictividad/m) y financiamiento transporte ($0,30 B/m).',
  },
};

export const REGIONAL_BLOC_LIST: RegionalBlocSpec[] = [
  REGIONAL_BLOC_CATALOG['norte-grande'],
  REGIONAL_BLOC_CATALOG['region-centro'],
  REGIONAL_BLOC_CATALOG['patagonia'],
  REGIONAL_BLOC_CATALOG['cuyo'],
  REGIONAL_BLOC_CATALOG['amba'],
];

const LAW_TRACK_META: Record<
  MinisterLegislativeProposalId,
  {
    title: string;
    shortLabel: string;
    minCongressSupportPct: number;
    billTurns: number;
    countryRiskDeltaBps: number;
  }
> = {
  'presupuesto-equilibrado': {
    title: 'Ley de Presupuesto con Regla de Equilibrio Fiscal',
    shortLabel: 'Presupuesto',
    minCongressSupportPct: 48,
    billTurns: 2,
    countryRiskDeltaBps: -140,
  },
  'reforma-fiscal-tributaria': {
    title: 'Reforma Fiscal y Simplificación Tributaria',
    shortLabel: 'Reforma Fiscal',
    minCongressSupportPct: 52,
    billTurns: 3,
    countryRiskDeltaBps: -110,
  },
  'regimen-incentivos-rigi': {
    title: 'Régimen de Incentivos a Grandes Inversiones (RIGI)',
    shortLabel: 'Incentivos RIGI',
    minCongressSupportPct: 50,
    billTurns: 2,
    countryRiskDeltaBps: -160,
  },
};

// ============================================================================
// 2. Inicialización y Normalización de Estado Avanzado (Etapa 10)
// ============================================================================

export function createInitialMinisterAdvancedState(): MinisterAdvancedState {
  return {
    exportWindowActiveTurns: 0,
    exportWindowPaybackTurns: 0,
    exportWindowCooldownTurns: 0,
    moratoriaTotalCount: 0,
    moratoriaCooldownTurns: 0,
    moratoriaStructuralDragTrn: 0,
    blanqueoTotalCount: 0,
    blanqueoCooldownTurns: 0,
    informalityPct: 36,
    lafferRevenueLossTrn: 0,
    dualBondSwapBufferTurns: 0,
    dualBondExposurePct: 0,
    nyLawBondsIssuedUsdM: 0,
    nyLawBondCooldownTurns: 0,
    rigiProjects: RIGI_PROJECT_LIST.map((p) => ({
      id: p.id,
      status: 'available',
      turnsRemaining: p.maturationTurns,
      approvedMonth: null,
    })),
    deregulationPackages: DEREGULATION_LIST.map((d) => ({
      id: d.id,
      status: 'inactive',
      turnsUntilMature: d.transitionTurns,
      enactedVia: null,
    })),
    regionalPacts: REGIONAL_BLOC_LIST.map((b) => ({
      id: b.id,
      active: false,
      signedMonth: null,
    })),
    pendingBills: [],
    dnuActiveLaws: [],
    budgetRejectedByCongress: false,
    budgetReconductionActive: false,
    jointBcraPact: {
      active: false,
      turnsRemaining: 0,
      turnsComplied: 0,
      breachedLastTurn: false,
      rateCutBonusTna: 8,
    },
    energyInfrastructure: createInitialEnergyInfrastructureState(),
    cammesa: createInitialCammesaState(),
    tradePolicy: createInitialTradePolicyState(),
    lastAdvancedNotice: null,
  };
}

export function normalizeMinisterAdvancedState(
  raw?: Partial<MinisterAdvancedState> | null
): MinisterAdvancedState {
  const def = createInitialMinisterAdvancedState();
  if (!raw) return def;

  const rigiById = new Map<RigiProjectId, RigiProjectState>();
  if (Array.isArray(raw.rigiProjects)) {
    for (const item of raw.rigiProjects) {
      if (item && item.id in RIGI_PROJECT_CATALOG) {
        rigiById.set(item.id, {
          id: item.id,
          status:
            item.status === 'maturing' || item.status === 'active' ? item.status : 'available',
          turnsRemaining: Math.max(0, Math.round(safeFinite(item.turnsRemaining, 0))),
          approvedMonth: typeof item.approvedMonth === 'number' ? item.approvedMonth : null,
        });
      }
    }
  }
  const rigiProjects: RigiProjectState[] = RIGI_PROJECT_LIST.map(
    (spec) =>
      rigiById.get(spec.id) ?? {
        id: spec.id,
        status: 'available',
        turnsRemaining: spec.maturationTurns,
        approvedMonth: null,
      }
  );

  const deregById = new Map<DeregulationPackageId, DeregulationPackageState>();
  if (Array.isArray(raw.deregulationPackages)) {
    for (const item of raw.deregulationPackages) {
      if (item && item.id in DEREGULATION_CATALOG) {
        deregById.set(item.id, {
          id: item.id,
          status:
            item.status === 'transition' || item.status === 'active' ? item.status : 'inactive',
          turnsUntilMature: Math.max(0, Math.round(safeFinite(item.turnsUntilMature, 0))),
          enactedVia: item.enactedVia === 'dnu' || item.enactedVia === 'ley' ? item.enactedVia : null,
        });
      }
    }
  }
  const deregulationPackages: DeregulationPackageState[] = DEREGULATION_LIST.map(
    (spec) =>
      deregById.get(spec.id) ?? {
        id: spec.id,
        status: 'inactive',
        turnsUntilMature: spec.transitionTurns,
        enactedVia: null,
      }
  );

  const pactById = new Map<RegionalBlocId, RegionalPactState>();
  if (Array.isArray(raw.regionalPacts)) {
    for (const item of raw.regionalPacts) {
      if (item && item.id in REGIONAL_BLOC_CATALOG) {
        pactById.set(item.id, {
          id: item.id,
          active: Boolean(item.active),
          signedMonth: typeof item.signedMonth === 'number' ? item.signedMonth : null,
        });
      }
    }
  }
  const regionalPacts: RegionalPactState[] = REGIONAL_BLOC_LIST.map(
    (spec) =>
      pactById.get(spec.id) ?? {
        id: spec.id,
        active: false,
        signedMonth: null,
      }
  );

  const pendingBills: PendingLegislativeBill[] = Array.isArray(raw.pendingBills)
    ? raw.pendingBills
        .filter((b) => b && b.proposalId in LAW_TRACK_META)
        .map((b) => ({
          proposalId: b.proposalId,
          turnsRemaining: Math.max(1, Math.round(safeFinite(b.turnsRemaining, 2))),
          submittedMonth: Math.max(1, Math.round(safeFinite(b.submittedMonth, 1))),
        }))
    : [];

  const dnuActiveLaws: MinisterLegislativeProposalId[] = Array.isArray(raw.dnuActiveLaws)
    ? raw.dnuActiveLaws.filter((id) => id in LAW_TRACK_META)
    : [];

  const rawPact = raw.jointBcraPact;
  const jointBcraPact: JointBcraFiscalPact = {
    active: Boolean(rawPact?.active),
    turnsRemaining: Math.max(0, Math.round(safeFinite(rawPact?.turnsRemaining, 0))),
    turnsComplied: Math.max(0, Math.round(safeFinite(rawPact?.turnsComplied, 0))),
    breachedLastTurn: Boolean(rawPact?.breachedLastTurn),
    rateCutBonusTna: clamp(safeFinite(rawPact?.rateCutBonusTna, 8), 4, 14),
  };

  return {
    exportWindowActiveTurns: Math.max(0, Math.round(safeFinite(raw.exportWindowActiveTurns, 0))),
    exportWindowPaybackTurns: Math.max(0, Math.round(safeFinite(raw.exportWindowPaybackTurns, 0))),
    exportWindowCooldownTurns: Math.max(
      0,
      Math.round(safeFinite(raw.exportWindowCooldownTurns, 0))
    ),
    moratoriaTotalCount: Math.max(0, Math.round(safeFinite(raw.moratoriaTotalCount, 0))),
    moratoriaCooldownTurns: Math.max(0, Math.round(safeFinite(raw.moratoriaCooldownTurns, 0))),
    moratoriaStructuralDragTrn: round2(
      clamp(safeFinite(raw.moratoriaStructuralDragTrn, 0), 0, 0.9)
    ),
    blanqueoTotalCount: Math.max(0, Math.round(safeFinite(raw.blanqueoTotalCount, 0))),
    blanqueoCooldownTurns: Math.max(0, Math.round(safeFinite(raw.blanqueoCooldownTurns, 0))),
    informalityPct: round1(clamp(safeFinite(raw.informalityPct, 36), 22, 62)),
    lafferRevenueLossTrn: round2(clamp(safeFinite(raw.lafferRevenueLossTrn, 0), 0, 2.2)),
    dualBondSwapBufferTurns: Math.max(0, Math.round(safeFinite(raw.dualBondSwapBufferTurns, 0))),
    dualBondExposurePct: Math.round(clamp(safeFinite(raw.dualBondExposurePct, 0), 0, 75)),
    nyLawBondsIssuedUsdM: Math.max(0, Math.round(safeFinite(raw.nyLawBondsIssuedUsdM, 0))),
    nyLawBondCooldownTurns: Math.max(0, Math.round(safeFinite(raw.nyLawBondCooldownTurns, 0))),
    rigiProjects,
    deregulationPackages,
    regionalPacts,
    pendingBills,
    dnuActiveLaws,
    budgetRejectedByCongress: Boolean(raw.budgetRejectedByCongress),
    budgetReconductionActive: Boolean(raw.budgetReconductionActive),
    jointBcraPact,
    energyInfrastructure: normalizeEnergyInfrastructureState(raw.energyInfrastructure),
    cammesa: normalizeCammesaState(raw.cammesa),
    tradePolicy: normalizeTradePolicyState(raw.tradePolicy),
    lastAdvancedNotice: raw.lastAdvancedNotice ?? null,
  };
}

export function normalizeDistortiveTaxCutLevel(v: unknown): DistortiveTaxCutLevel {
  if (v === 1 || v === 2) return v;
  return 0;
}

export function normalizeFgsMarketSupportMode(v: unknown): FgsMarketSupportMode {
  if (v === 'primary-auction' || v === 'bond-intervention') return v;
  return 'none';
}

export function normalizeTariffSegmentationMode(v: unknown): TariffSegmentationMode {
  if (
    v === 'quita-generalizada-acelerada' ||
    v === 'topes-consumo-subsidiado' ||
    v === 'actualizacion-automatica-ipc'
  ) {
    return v;
  }
  return 'tarifa-social-focalizada';
}

export function normalizeLegislativeTrackMode(v: unknown): LegislativeTrackMode {
  if (v === 'dnu') return 'dnu';
  return 'ley';
}

// Helper to patch snapshot.ministerModeState.advanced cleanly
function withUpdatedAdvanced(
  current: MacroSnapshot,
  advPatch: Partial<MinisterAdvancedState>,
  notice: string,
  extraSnapshot?: Partial<MacroSnapshot>,
  extraMinisterState?: Partial<EconomyMinisterModeState>
): MacroSnapshot {
  const prevMState = current.ministerModeState;
  const prevAdv = normalizeMinisterAdvancedState(prevMState?.advanced);
  const nextAdv: MinisterAdvancedState = {
    ...prevAdv,
    ...advPatch,
    lastAdvancedNotice: notice,
  };

  return {
    ...current,
    ...extraSnapshot,
    ministerModeState: prevMState
      ? {
          ...prevMState,
          ...extraMinisterState,
          advanced: nextAdv,
        }
      : {
          aiBcraProfile: 'gradualista-coordinado',
          aiBcraLastActionSummary: '',
          aiBcraLastStanceLabel: 'BCRA Gradualista',
          aiBcraActionsTaken: [],
          bcraCoordinationTrustPct: 60,
          activeRateCutTurnsRemaining: 0,
          activeEmergencyAdvanceApproved: false,
          lastCoordinationNotice: null,
          lastAuctionRolloverPct: 100,
          rolloverFailureStreak: 0,
          uncontrolledDeficitStreak: 0,
          realWageIndex: 95,
          socialUnrestPct: 30,
          criticalSocialUnrestStreak: 0,
          presidentialTrustPct: 65,
          zeroPresidentialTrustStreak: 0,
          legislativeBlockadeStreak: 0,
          passedLaws: [],
          lastLegislativeNotice: null,
          lastFiscalSummary: null,
          totalSovereignBuybacksUsdM: 0,
          totalLetrasRetiredUsdM: 0,
          ...extraMinisterState,
          advanced: nextAdv,
        },
  };
}

// ============================================================================
// 3. Acciones Operativas Inmediatas del Ministro (Etapa 10)
// ============================================================================

export interface Etapa10ActionOutcome {
  executed: boolean;
  notice: string;
  updatedSnapshot: MacroSnapshot;
}

/** 1A. Lanzar Ventana de Incentivo Exportador (60 días = 2 turnos adelanto + 2 turnos resaca) */
export function launchExportIncentiveWindow(current: MacroSnapshot): Etapa10ActionOutcome {
  const adv = normalizeMinisterAdvancedState(current.ministerModeState?.advanced);
  if (adv.exportWindowActiveTurns > 0) {
    const notice = `La Ventana Exportadora ya está vigente (${adv.exportWindowActiveTurns} turnos restantes de adelanto).`;
    return { executed: false, notice, updatedSnapshot: withUpdatedAdvanced(current, {}, notice) };
  }
  if (adv.exportWindowPaybackTurns > 0) {
    const notice = `El complejo agroexportador está transitando la resaca de oferta (${adv.exportWindowPaybackTurns} turnos) de la ventana previa.`;
    return { executed: false, notice, updatedSnapshot: withUpdatedAdvanced(current, {}, notice) };
  }
  if (adv.exportWindowCooldownTurns > 0) {
    const notice = `ARCA requiere esperar ${adv.exportWindowCooldownTurns} turnos antes de abrir una nueva Ventana Exportadora de 60 días.`;
    return { executed: false, notice, updatedSnapshot: withUpdatedAdvanced(current, {}, notice) };
  }

  const notice =
    'Ventana de Incentivo Exportador (60 días) habilitada: adelantará ~USD 850M/turno y recaudación por 2 meses, con menor liquidación en los 2 turnos posteriores.';
  return {
    executed: true,
    notice,
    updatedSnapshot: withUpdatedAdvanced(current, { exportWindowActiveTurns: 2 }, notice),
  };
}

/** 1B. Lanzar Moratoria Impositiva (Plan de Facilidades de Pago ARCA) */
export function launchTaxMoratoria(current: MacroSnapshot): Etapa10ActionOutcome {
  const adv = normalizeMinisterAdvancedState(current.ministerModeState?.advanced);
  if (adv.moratoriaCooldownTurns > 0) {
    const notice = `Moratoria ARCA en pausa regulatoria (${adv.moratoriaCooldownTurns} turnos de espera para evitar abuso fiscal).`;
    return { executed: false, notice, updatedSnapshot: withUpdatedAdvanced(current, {}, notice) };
  }

  const nextCount = adv.moratoriaTotalCount + 1;
  const immediateCashTrn = round2(0.58 / (1 + adv.moratoriaTotalCount * 0.45));
  const isAbuse = nextCount > 1;
  const addedDragTrn = isAbuse ? 0.14 : 0;
  const nextDragTrn = round2(Math.min(0.9, adv.moratoriaStructuralDragTrn + addedDragTrn));
  const credibilityDelta = isAbuse ? -3 : 0;
  const activityBoost = isAbuse ? 0.5 : 1.0;

  const notice = isAbuse
    ? `Moratoria ARCA #${nextCount}: ingresaron +$${immediateCashTrn.toFixed(2)} B inmediatos y alivio PyME (+${activityBoost.toFixed(1)} Act.), pero el abuso erosiona la recaudación estructural (-$${nextDragTrn.toFixed(2)} B/m) y resta -3 Credibilidad.`
    : `Plan de Facilidades ARCA lanzado: recaudación inmediata de +$${immediateCashTrn.toFixed(2)} B en la Cta. Cte. del Tesoro y alivio financiero a PyMEs (+1,0 Actividad).`;

  return {
    executed: true,
    notice,
    updatedSnapshot: withUpdatedAdvanced(
      current,
      {
        moratoriaTotalCount: nextCount,
        moratoriaCooldownTurns: 4,
        moratoriaStructuralDragTrn: nextDragTrn,
      },
      notice,
      {
        treasuryAccountBalanceTrn: round2(
          safeFinite(current.treasuryAccountBalanceTrn, 0.8) + immediateCashTrn
        ),
        activityIndex: round1(clamp(current.activityIndex + activityBoost, 50, 145)),
        credibility: clamp(current.credibility + credibilityDelta, 0, 100),
      }
    ),
  };
}

/** 1C. Régimen de Regularización de Activos (Blanqueo ARCA) */
export function launchTaxAmnestyBlanqueo(current: MacroSnapshot): Etapa10ActionOutcome {
  const adv = normalizeMinisterAdvancedState(current.ministerModeState?.advanced);
  const cooldown = adv.blanqueoCooldownTurns ?? 0;
  if (cooldown > 0) {
    const notice = `El Régimen de Regularización (Blanqueo ARCA) tiene ventana cerrada por ${cooldown} turnos.`;
    return { executed: false, notice, updatedSnapshot: withUpdatedAdvanced(current, {}, notice) };
  }

  const nextCount = (adv.blanqueoTotalCount ?? 0) + 1;
  const diminishing = 1 / (1 + (nextCount - 1) * 0.55);
  const usdInflowM = Math.round(1100 * diminishing);
  const cashBoostTrn = round2(0.75 * diminishing);
  const credDelta = nextCount > 1 ? -3 : 2;
  const prevRisk = current.capitalMarkets?.countryRiskBps ?? 1200;

  const notice = `¡Blanqueo de Capitales ARCA #${nextCount} exitoso! Ingresaron +USD ${usdInflowM}M al sistema financiero y +$${cashBoostTrn.toFixed(2)} B de impuesto especial en la Caja del Tesoro (-35 pb Riesgo País).`;
  return {
    executed: true,
    notice,
    updatedSnapshot: withUpdatedAdvanced(
      current,
      {
        blanqueoTotalCount: nextCount,
        blanqueoCooldownTurns: 12,
        informalityPct: round1(Math.max(22, (adv.informalityPct ?? 36) - 2.2)),
      },
      notice,
      {
        treasuryAccountBalanceTrn: round2(
          safeFinite(current.treasuryAccountBalanceTrn, 0.8) + cashBoostTrn
        ),
        netReservesUsdM: current.netReservesUsdM + Math.round(usdInflowM * 0.45),
        grossReservesUsdM:
          (current.grossReservesUsdM ?? current.netReservesUsdM + 9500) + usdInflowM,
        credibility: clamp(current.credibility + credDelta, 0, 100),
        capitalMarkets: current.capitalMarkets
          ? {
              ...current.capitalMarkets,
              countryRiskBps: Math.max(220, prevRisk - 35),
            }
          : current.capitalMarkets,
      }
    ),
  };
}

/** 3D. Cancelación / Regularización de Deuda Flotante CAMMESA con Generadoras */
export function settleCammesaFloatingDebt(current: MacroSnapshot): Etapa10ActionOutcome {
  const adv = normalizeMinisterAdvancedState(current.ministerModeState?.advanced);
  const cammesa = normalizeCammesaState(adv.cammesa);
  if (cammesa.floatingDebtUsdM <= 150) {
    const notice = 'La cuenta corriente con generadoras (CAMMESA) está regularizada y al día.';
    return { executed: false, notice, updatedSnapshot: withUpdatedAdvanced(current, {}, notice) };
  }

  const treasuryCash = safeFinite(current.treasuryAccountBalanceTrn, 0);
  if (treasuryCash < 0.45) {
    const notice =
      'Se requieren al menos $0,45 B en la Cuenta del Tesoro para regularizar deuda flotante de CAMMESA.';
    return { executed: false, notice, updatedSnapshot: withUpdatedAdvanced(current, {}, notice) };
  }

  const paidCashTrn = round2(Math.min(treasuryCash, 0.65));
  const debtCutUsdM = Math.min(cammesa.floatingDebtUsdM, Math.round(paidCashTrn * 1850));
  const nextDebt = Math.max(0, cammesa.floatingDebtUsdM - debtCutUsdM);
  const nextRisk = Math.max(6, cammesa.seasonalOutageRiskPct - 24);
  const prevCountryRisk = current.capitalMarkets?.countryRiskBps ?? 1200;

  const notice = `Regularización CAMMESA ejecutada: el Tesoro giró $${paidCashTrn.toFixed(2)} B y canceló USD ${debtCutUsdM}M de deuda flotante (saldo restante: USD ${nextDebt}M, riesgo de cortes baja a ${nextRisk}%).`;

  return {
    executed: true,
    notice,
    updatedSnapshot: withUpdatedAdvanced(
      current,
      {
        cammesa: {
          floatingDebtUsdM: nextDebt,
          seasonalOutageRiskPct: nextRisk,
          arrearsStreak: 0,
          lastCammesaNotice: notice,
        },
      },
      notice,
      {
        treasuryAccountBalanceTrn: Math.max(0, round2(treasuryCash - paidCashTrn)),
        credibility: Math.min(100, current.credibility + 2),
        capitalMarkets: current.capitalMarkets
          ? {
              ...current.capitalMarkets,
              countryRiskBps: Math.max(220, prevCountryRisk - 25),
            }
          : current.capitalMarkets,
      }
    ),
  };
}

/** 2A. Canje Voluntario a Bonos Duales (Tasa Fija vs IPC/Tipo de Cambio) */
export function executeDualBondVoluntarySwap(current: MacroSnapshot): Etapa10ActionOutcome {
  const adv = normalizeMinisterAdvancedState(current.ministerModeState?.advanced);
  if (adv.dualBondSwapBufferTurns > 0) {
    const notice = `Ya tenés un colchón de Canje Voluntario Dual activo (${adv.dualBondSwapBufferTurns} turnos restantes de alivio en rollover).`;
    return { executed: false, notice, updatedSnapshot: withUpdatedAdvanced(current, {}, notice) };
  }
  if (adv.dualBondExposurePct >= 72) {
    const notice =
      'La exposición de la curva a Bonos Duales alcanzó el límite prudencial (72%): otro canje dispararía el costo ante cualquier shock inflacionario o cambiario.';
    return { executed: false, notice, updatedSnapshot: withUpdatedAdvanced(current, {}, notice) };
  }

  const nextExposure = Math.min(75, adv.dualBondExposurePct + 18);
  const prevRisk = current.capitalMarkets?.countryRiskBps ?? 1200;
  const notice = `Canje Voluntario a Bonos Duales exitoso: despeja vencimientos (+12 pp de rollover por 3 turnos y -35 pb Riesgo País), elevando la exposición indexada dual a ${nextExposure}%.`;

  return {
    executed: true,
    notice,
    updatedSnapshot: withUpdatedAdvanced(
      current,
      {
        dualBondSwapBufferTurns: 3,
        dualBondExposurePct: nextExposure,
      },
      notice,
      {
        capitalMarkets: current.capitalMarkets
          ? {
              ...current.capitalMarkets,
              countryRiskBps: Math.max(250, prevRisk - 35),
            }
          : current.capitalMarkets,
      }
    ),
  };
}

/** 2C. Retorno a Mercados Voluntarios (Emisión de Bonos Soberanos Ley NY, requiere Riesgo País < 750 pb) */
export function issueNyLawInternationalBond(current: MacroSnapshot): Etapa10ActionOutcome {
  const adv = normalizeMinisterAdvancedState(current.ministerModeState?.advanced);
  const countryRiskBps = current.capitalMarkets?.countryRiskBps ?? 1200;

  if (countryRiskBps >= 750) {
    const notice = `Mercados voluntarios cerrados: emitir bajo Ley NY requiere Riesgo País < 750 pb (actual: ${Math.round(countryRiskBps)} pb).`;
    return { executed: false, notice, updatedSnapshot: withUpdatedAdvanced(current, {}, notice) };
  }
  if (adv.nyLawBondCooldownTurns > 0) {
    const notice = `Ventana internacional en espera (${adv.nyLawBondCooldownTurns} turnos para nueva colocación Ley NY).`;
    return { executed: false, notice, updatedSnapshot: withUpdatedAdvanced(current, {}, notice) };
  }

  const issueUsdM = 1500;
  const reservesBoostUsdM = 450;
  const nextTreasuryFx = safeFinite(current.treasuryFxBufferUsdM, 0) + issueUsdM;
  const notice = `¡Retorno a Wall Street! Colocación soberana Ley NY por USD ${issueUsdM}M (Riesgo País ${Math.round(countryRiskBps)} pb): refuerza Caja USD Tesoro (+USD 1.500M) para rollear capital sin consumir superávit.`;

  return {
    executed: true,
    notice,
    updatedSnapshot: withUpdatedAdvanced(
      current,
      {
        nyLawBondsIssuedUsdM: adv.nyLawBondsIssuedUsdM + issueUsdM,
        nyLawBondCooldownTurns: 6,
      },
      notice,
      {
        treasuryFxBufferUsdM: nextTreasuryFx,
        netReservesUsdM: current.netReservesUsdM + reservesBoostUsdM,
        grossReservesUsdM:
          (current.grossReservesUsdM ?? current.netReservesUsdM + 9500) + reservesBoostUsdM,
        credibility: Math.min(100, current.credibility + 4),
        capitalMarkets: current.capitalMarkets
          ? {
              ...current.capitalMarkets,
              countryRiskBps: Math.max(220, countryRiskBps - 30),
            }
          : current.capitalMarkets,
      }
    ),
  };
}

/** 2D. Compra de Divisas del Tesoro con Superávit Fiscal (elige origen: 'bcra' vs 'mercado') */
export function executeTreasuryFxPurchaseWithSurplus(
  current: MacroSnapshot,
  source: TreasuryFxPurchaseSource
): Etapa10ActionOutcome {
  const treasuryCashTrn = safeFinite(current.treasuryAccountBalanceTrn, 0);
  const availablePesosTrn = treasuryCashTrn + Math.max(0, -current.treasuryDeficitTrn);
  if (availablePesosTrn < 0.45) {
    const notice =
      'Sin saldo suficiente en la Cuenta Corriente del Tesoro ni superávit fiscal (requiere al menos $0,45 B) para comprar divisas y pre-fondear intereses.';
    return { executed: false, notice, updatedSnapshot: withUpdatedAdvanced(current, {}, notice) };
  }

  const spentPesosTrn = round2(Math.min(availablePesosTrn, 0.85));
  const usdPurchasedM = Math.max(
    140,
    Math.round((spentPesosTrn * 1_000_000) / Math.max(300, current.officialFx))
  );
  const nextCash = Math.max(0, round2(treasuryCashTrn - spentPesosTrn));
  const nextTreasuryFxBuffer = safeFinite(current.treasuryFxBufferUsdM, 0) + usdPurchasedM;
  const prevRisk = current.capitalMarkets?.countryRiskBps ?? 1200;
  const prevTrust = current.ministerModeState?.bcraCoordinationTrustPct ?? 60;

  if (source === 'bcra') {
    const notice = `Compra de divisas al BCRA con superávit: el Tesoro giró $${spentPesosTrn.toFixed(2)} B y aseguró USD ${usdPurchasedM}M para vencimientos externos (-55 pb Riesgo País, emisión cero).`;
    return {
      executed: true,
      notice,
      updatedSnapshot: withUpdatedAdvanced(
        current,
        {},
        notice,
        {
          treasuryAccountBalanceTrn: nextCash,
          treasuryFxBufferUsdM: nextTreasuryFxBuffer,
          monetaryBaseTrn: Math.max(2, round2(current.monetaryBaseTrn - spentPesosTrn * 0.4)),
          capitalMarkets: current.capitalMarkets
            ? {
                ...current.capitalMarkets,
                countryRiskBps: Math.max(220, prevRisk - 55),
              }
            : current.capitalMarkets,
        },
        {
          bcraCoordinationTrustPct: Math.min(100, prevTrust + 6),
          lastCoordinationNotice: notice,
        }
      ),
    };
  }

  // source === 'mercado'
  const notice = `Compra de divisas del Tesoro en el Mercado (MULC): aseguró USD ${usdPurchasedM}M con $${spentPesosTrn.toFixed(2)} B de superávit sin tocar reservas del BCRA (-70 pb Riesgo País, leve presión +1,8 pp en brecha).`;
  return {
    executed: true,
    notice,
    updatedSnapshot: withUpdatedAdvanced(
      current,
      {},
      notice,
      {
        treasuryAccountBalanceTrn: nextCash,
        treasuryFxBufferUsdM: nextTreasuryFxBuffer,
        fxGap: round1(clamp(current.fxGap + 1.8, 0, 260)),
        capitalMarkets: current.capitalMarkets
          ? {
              ...current.capitalMarkets,
              countryRiskBps: Math.max(220, prevRisk - 70),
            }
          : current.capitalMarkets,
      },
      {
        bcraCoordinationTrustPct: Math.min(100, prevTrust + 4),
        lastCoordinationNotice: notice,
      }
    ),
  };
}

/** 3A. Aprobar Proyecto RIGI Sectorial (madura en 3-7 turnos -> divisas y actividad permanentes) */
export function approveRigiSectorProject(
  current: MacroSnapshot,
  projectId: RigiProjectId
): Etapa10ActionOutcome {
  const adv = normalizeMinisterAdvancedState(current.ministerModeState?.advanced);
  const spec = RIGI_PROJECT_CATALOG[projectId];
  const existing = adv.rigiProjects.find((p) => p.id === projectId);
  if (!existing || existing.status !== 'available') {
    const notice = `El proyecto RIGI "${spec.name}" ya fue aprobado (${existing?.status === 'active' ? 'en operación' : `madura en ${existing?.turnsRemaining ?? 0} turnos`}).`;
    return { executed: false, notice, updatedSnapshot: withUpdatedAdvanced(current, {}, notice) };
  }

  const hasRigiLaw = current.ministerModeState?.passedLaws.includes('regimen-incentivos-rigi') ?? false;
  const maturationTurns = hasRigiLaw ? spec.maturationTurnsWithRigiLaw : spec.maturationTurns;
  const nextProjects = adv.rigiProjects.map((p) =>
    p.id === projectId
      ? {
          ...p,
          status: 'maturing' as const,
          turnsRemaining: maturationTurns,
          approvedMonth: current.month,
        }
      : p
  );
  const prevRisk = current.capitalMarkets?.countryRiskBps ?? 1200;
  const notice = `Proyecto RIGI aprobado: "${spec.name}" (${spec.sectorLabel}). Madurará en ${maturationTurns} turnos${hasRigiLaw ? ' (acelerado por Ley RIGI)' : ''} aportando +USD ${spec.monthlyUsdInflowM}M/mes.`;

  return {
    executed: true,
    notice,
    updatedSnapshot: withUpdatedAdvanced(
      current,
      { rigiProjects: nextProjects },
      notice,
      {
        credibility: Math.min(100, current.credibility + 2),
        capitalMarkets: current.capitalMarkets
          ? {
              ...current.capitalMarkets,
              countryRiskBps: Math.max(220, prevRisk + spec.approvalRiskCutBps),
            }
          : current.capitalMarkets,
      }
    ),
  };
}

/** 3B. Ejecutar Paquete de Desregulación Microeconómica */
export function enactDeregulationPackage(
  current: MacroSnapshot,
  packageId: DeregulationPackageId,
  track: LegislativeTrackMode
): Etapa10ActionOutcome {
  const adv = normalizeMinisterAdvancedState(current.ministerModeState?.advanced);
  const spec = DEREGULATION_CATALOG[packageId];
  const existing = adv.deregulationPackages.find((d) => d.id === packageId);
  if (!existing || existing.status !== 'inactive') {
    const notice = `"${spec.shortLabel}" ya está ${existing?.status === 'active' ? 'plenamente vigente' : 'en transición'}.`;
    return { executed: false, notice, updatedSnapshot: withUpdatedAdvanced(current, {}, notice) };
  }

  const supportPct = current.congress?.governingSupportPct ?? 45;
  if (track === 'ley' && supportPct < 46) {
    const notice = `Faltan votos para desregular "${spec.shortLabel}" por Ley (tenés ${supportPct}%, requiere ≥46%). Cambiá a vía DNU o sumá Pactos Regionales.`;
    return { executed: false, notice, updatedSnapshot: withUpdatedAdvanced(current, {}, notice) };
  }

  const nextPackages = adv.deregulationPackages.map((d) =>
    d.id === packageId
      ? {
          ...d,
          status: 'transition' as const,
          turnsUntilMature: spec.transitionTurns,
          enactedVia: track,
        }
      : d
  );

  const prevRisk = current.capitalMarkets?.countryRiskBps ?? 1200;
  const riskDelta = track === 'ley' ? -30 : -10;
  const prevUnrest = current.ministerModeState?.socialUnrestPct ?? 30;
  const nextUnrest = Math.min(100, prevUnrest + spec.transitionUnrestDelta);
  const notice = `Desregulación "${spec.name}" activada vía ${track === 'ley' ? 'Ley (alta seguridad jurídica)' : 'DNU (efecto inmediato)'}: fricción gremial transitoria (+${spec.transitionUnrestDelta}% tensión) por ${spec.transitionTurns} turnos; luego reducirá IPC estructural (${spec.structuralCpiCutPp.toFixed(2)} pp/m).`;

  return {
    executed: true,
    notice,
    updatedSnapshot: withUpdatedAdvanced(
      current,
      { deregulationPackages: nextPackages },
      notice,
      {
        capitalMarkets: current.capitalMarkets
          ? {
              ...current.capitalMarkets,
              countryRiskBps: Math.max(220, prevRisk + riskDelta),
            }
          : current.capitalMarkets,
      },
      {
        socialUnrestPct: nextUnrest,
      }
    ),
  };
}

/**
 * Shifts real party seat shares in `congress.parties` so `governingSupportPct` updates
 * permanently and remains 100% consistent after `sanitizeSnapshot` / `normalizeCongress`.
 */
export function applyCongressSeatShift(
  congress: CongressionalBalanceState | undefined,
  deltaPct: number
): CongressionalBalanceState | undefined {
  if (!congress || !Array.isArray(congress.parties) || congress.parties.length === 0) {
    return congress;
  }
  const shift = Math.round(deltaPct);
  if (shift === 0) return congress;

  const parties = congress.parties.map((p) => ({ ...p }));
  const coalition = parties.filter((p) => congress.rulingCoalitionIds.includes(p.id));
  const opposition = parties.filter((p) => !congress.rulingCoalitionIds.includes(p.id));
  if (coalition.length === 0 || opposition.length === 0) {
    const nextSupport = Math.round(clamp(congress.governingSupportPct + shift, 12, 85));
    return {
      ...congress,
      governingSupportPct: nextSupport,
      summary: `Coalición oficialista reúne ${nextSupport}% de bancas operativas en el Congreso.`,
    };
  }

  let remaining = Math.abs(shift);
  const donors = shift > 0 ? opposition : coalition;
  const recipients = shift > 0 ? coalition : opposition;

  // Transfer seats 1-by-1 round-robin while respecting a minimum floor of 5% per bloc
  let guard = 0;
  let moved = 0;
  while (remaining > 0 && guard < 120) {
    guard += 1;
    let movedThisPass = false;
    for (const donor of donors) {
      if (remaining <= 0) break;
      if (donor.seatSharePct > 5) {
        donor.seatSharePct -= 1;
        recipients[moved % recipients.length].seatSharePct += 1;
        remaining -= 1;
        moved += 1;
        movedThisPass = true;
      }
    }
    if (!movedThisPass) break;
  }

  const governingSupportPct = parties
    .filter((p) => congress.rulingCoalitionIds.includes(p.id))
    .reduce((acc, p) => acc + p.seatSharePct, 0);

  return {
    ...congress,
    parties,
    governingSupportPct,
    summary: `Coalición oficialista reúne ${governingSupportPct}% de bancas operativas en el Congreso.`,
  };
}

/** 4A. Firmar Pacto Fiscal con Bloque Regional (votos permanentes + freno a cuasi-monedas) */
export function signRegionalFiscalPact(
  current: MacroSnapshot,
  blocId: RegionalBlocId
): Etapa10ActionOutcome {
  const adv = normalizeMinisterAdvancedState(current.ministerModeState?.advanced);
  const spec = REGIONAL_BLOC_CATALOG[blocId];
  const existing = adv.regionalPacts.find((p) => p.id === blocId);
  if (existing?.active) {
    const notice = `El ${spec.name} ya se encuentra vigente y aportando +${spec.congressVotesBonusPct}% votos.`;
    return { executed: false, notice, updatedSnapshot: withUpdatedAdvanced(current, {}, notice) };
  }

  const nextPacts = adv.regionalPacts.map((p) =>
    p.id === blocId ? { ...p, active: true, signedMonth: current.month } : p
  );
  const updatedCongress = applyCongressSeatShift(current.congress, spec.congressVotesBonusPct);
  const activeCount = nextPacts.filter((p) => p.active).length;

  // Signing regional pacts directly neutralizes provincial quasi-currency stress
  const nextScrip =
    current.provincialQuasiCurrency && activeCount >= 2
      ? {
          ...current.provincialQuasiCurrency,
          active: false,
          stockPctBase: 0,
          issuingProvinces: [],
          lastNotice: `Pactos Fiscales Regionales (${activeCount}/4 bloques) desactivaron las cuasi-monedas provinciales.`,
        }
      : current.provincialQuasiCurrency;

  const notice = `${spec.name} (${spec.provincesLabel}) firmado: +${spec.congressVotesBonusPct}% votos permanentes en el Congreso y compromiso de cero cuasi-monedas provinciales (-$${spec.monthlyFiscalCostTrn.toFixed(2)} B/mes).`;

  return {
    executed: true,
    notice,
    updatedSnapshot: withUpdatedAdvanced(
      current,
      { regionalPacts: nextPacts },
      notice,
      {
        congress: updatedCongress,
        provincialQuasiCurrency: nextScrip,
      },
      {
        lastLegislativeNotice: notice,
      }
    ),
  };
}

/** 4B. Vía de Implementación Legislativa: DNU (inmediato con riesgo de revocación) vs Proyecto de Ley (2-3 turnos con seguridad jurídica) */
export function submitMinisterLawWithTrack(
  current: MacroSnapshot,
  proposalId: MinisterLegislativeProposalId,
  track: LegislativeTrackMode
): Etapa10ActionOutcome {
  const mState = current.ministerModeState;
  const adv = normalizeMinisterAdvancedState(mState?.advanced);
  const meta = LAW_TRACK_META[proposalId];
  const passedLaws = mState?.passedLaws ?? [];

  if (passedLaws.includes(proposalId)) {
    const notice = `"${meta.shortLabel}" ya se encuentra sancionada y vigente.`;
    return { executed: false, notice, updatedSnapshot: withUpdatedAdvanced(current, {}, notice) };
  }

  if (adv.pendingBills.some((b) => b.proposalId === proposalId)) {
    const bill = adv.pendingBills.find((b) => b.proposalId === proposalId)!;
    const notice = `"${meta.shortLabel}" ya está en trámite parlamentario (${bill.turnsRemaining} turnos para sanción definitiva).`;
    return { executed: false, notice, updatedSnapshot: withUpdatedAdvanced(current, {}, notice) };
  }

  const supportPct = current.congress?.governingSupportPct ?? 45;
  const prevRisk = current.capitalMarkets?.countryRiskBps ?? 1200;

  if (track === 'dnu') {
    if (supportPct < 28) {
      const notice = `Bloqueo bicameral inmediato: con ${supportPct}% de apoyo (<28%), el Congreso rechazaría el DNU de "${meta.shortLabel}" en el acto.`;
      return {
        executed: false,
        notice,
        updatedSnapshot: withUpdatedAdvanced(
          current,
          proposalId === 'presupuesto-equilibrado' ? { budgetRejectedByCongress: true } : {},
          notice,
          {},
          { lastLegislativeNotice: notice }
        ),
      };
    }

    const dnuRiskCut = Math.round(meta.countryRiskDeltaBps * 0.5);
    const nextDnuList = adv.dnuActiveLaws.includes(proposalId)
      ? adv.dnuActiveLaws
      : [...adv.dnuActiveLaws, proposalId];
    const notice = `DNU / Facultades Delegadas: "${meta.shortLabel}" rige de inmediato (${dnuRiskCut} pb Riesgo País), pero queda expuesta a rechazo bicameral/judicial si el apoyo legislativo cae debajo de 45%.`;

    return {
      executed: true,
      notice,
      updatedSnapshot: withUpdatedAdvanced(
        current,
        {
          dnuActiveLaws: nextDnuList,
          ...(proposalId === 'presupuesto-equilibrado'
            ? { budgetReconductionActive: false }
            : {}),
        },
        notice,
        {
          credibility: Math.min(100, current.credibility + 2),
          capitalMarkets: current.capitalMarkets
            ? {
                ...current.capitalMarkets,
                countryRiskBps: Math.max(220, prevRisk + dnuRiskCut),
              }
            : current.capitalMarkets,
        },
        {
          passedLaws: [...passedLaws, proposalId],
          presidentialTrustPct: Math.min(100, (mState?.presidentialTrustPct ?? 65) + 4),
          lastLegislativeNotice: notice,
        }
      ),
    };
  }

  // track === 'ley'
  if (supportPct >= meta.minCongressSupportPct) {
    const nextBills: PendingLegislativeBill[] = [
      ...adv.pendingBills,
      {
        proposalId,
        turnsRemaining: meta.billTurns,
        submittedMonth: current.month,
      },
    ];
    const notice = `Proyecto de Ley "${meta.shortLabel}" ingresado al Congreso (${supportPct}% respaldo): dictamen y sanción en ${meta.billTurns} turnos con plena seguridad jurídica (-80 pb extra al aprobarse).`;

    return {
      executed: true,
      notice,
      updatedSnapshot: withUpdatedAdvanced(
        current,
        { pendingBills: nextBills },
        notice,
        {},
        {
          presidentialTrustPct: Math.min(100, (mState?.presidentialTrustPct ?? 65) + 3),
          lastLegislativeNotice: notice,
        }
      ),
    };
  }

  const missing = meta.minCongressSupportPct - supportPct;
  const isBudget = proposalId === 'presupuesto-equilibrado';
  const notice = isBudget
    ? `El Congreso rechazó el Presupuesto (tenés ${supportPct}%, faltan ${missing}%). Quedó habilitada la Reconducción Presupuestaria para gobernar sin Ley de Presupuesto.`
    : `Faltan ${missing}% de votos para girar "${meta.shortLabel}" como Ley (requiere ≥${meta.minCongressSupportPct}%). Firmá Pactos Regionales o usá vía DNU.`;

  return {
    executed: false,
    notice,
    updatedSnapshot: withUpdatedAdvanced(
      current,
      isBudget ? { budgetRejectedByCongress: true } : {},
      notice,
      {},
      {
        presidentialTrustPct: Math.max(0, (mState?.presidentialTrustPct ?? 65) - 2),
        lastLegislativeNotice: notice,
      }
    ),
  };
}

/** 4C. Activar/Desactivar Reconducción Presupuestaria (cuando el Congreso rechaza el Presupuesto) */
export function toggleBudgetReconduction(current: MacroSnapshot): Etapa10ActionOutcome {
  const mState = current.ministerModeState;
  const adv = normalizeMinisterAdvancedState(mState?.advanced);
  if (mState?.passedLaws.includes('presupuesto-equilibrado')) {
    const notice = 'Ya contás con Ley de Presupuesto vigente; no corresponde aplicar Reconducción.';
    return { executed: false, notice, updatedSnapshot: withUpdatedAdvanced(current, {}, notice) };
  }
  if (!adv.budgetRejectedByCongress && !adv.budgetReconductionActive) {
    const notice =
      'La Reconducción Presupuestaria se habilita únicamente si el Congreso rechaza el Proyecto de Presupuesto.';
    return { executed: false, notice, updatedSnapshot: withUpdatedAdvanced(current, {}, notice) };
  }

  const nextActive = !adv.budgetReconductionActive;
  const notice = nextActive
    ? 'Reconducción Presupuestaria activada: licúa partidas reales con la inflación (-$0,28 B/mes de déficit), a costa de -2 Credibilidad/turno y +35 pb de Riesgo País.'
    : 'Reconducción Presupuestaria desactivada: se restablecen las partidas presupuestarias nominales.';

  return {
    executed: true,
    notice,
    updatedSnapshot: withUpdatedAdvanced(
      current,
      { budgetReconductionActive: nextActive },
      notice,
      {},
      { lastLegislativeNotice: notice }
    ),
  };
}

/** 4D. Proponer Acuerdo Trimestral Inflación–Superávit con el Presidente del BCRA (IA) */
export function proposeQuarterlyJointBcraPact(current: MacroSnapshot): Etapa10ActionOutcome {
  const mState = current.ministerModeState;
  const adv = normalizeMinisterAdvancedState(mState?.advanced);
  if (adv.jointBcraPact.active) {
    const notice = `Acuerdo Trimestral Inflación–Superávit ya vigente (${adv.jointBcraPact.turnsRemaining} turnos restantes · -${adv.jointBcraPact.rateCutBonusTna} pp TNA).`;
    return { executed: false, notice, updatedSnapshot: withUpdatedAdvanced(current, {}, notice) };
  }

  const profile = mState?.aiBcraProfile ?? 'gradualista-coordinado';
  const trust = mState?.bcraCoordinationTrustPct ?? 55;
  const minTrust = profile === 'halcon-monetario' ? 54 : profile === 'gradualista-coordinado' ? 45 : 35;
  const fiscalOk = current.treasuryDeficitTrn <= 0.25;

  if (!fiscalOk || trust < minTrust) {
    const notice = `El BCRA rechazó el Acuerdo Trimestral Inflación–Superávit: exige equilibrio fiscal (déficit ≤$0,25 B) y confianza ≥${minTrust}% (actual: ${trust}%).`;
    return {
      executed: false,
      notice,
      updatedSnapshot: withUpdatedAdvanced(
        current,
        {},
        notice,
        {},
        { lastCoordinationNotice: notice }
      ),
    };
  }

  const nextPact: JointBcraFiscalPact = {
    active: true,
    turnsRemaining: 3,
    turnsComplied: 0,
    breachedLastTurn: false,
    rateCutBonusTna: 8,
  };
  const notice =
    'Acuerdo Trimestral Inflación–Superávit firmado con el BCRA: baja coordinada de -8 pp TNA por 3 meses mientras Hacienda sostenga el superávit primario (si se rompe, el BCRA subirá +10 pp TNA).';

  return {
    executed: true,
    notice,
    updatedSnapshot: withUpdatedAdvanced(
      current,
      { jointBcraPact: nextPact },
      notice,
      {},
      {
        bcraCoordinationTrustPct: Math.min(100, trust + 5),
        lastCoordinationNotice: notice,
      }
    ),
  };
}

/** 5A. Secretaría de Energía: Lanzar Plan Gas / Gasoductos (4 turnos de maduración) */
export function launchEnergyInfrastructurePlan(current: MacroSnapshot): Etapa10ActionOutcome {
  const adv = normalizeMinisterAdvancedState(current.ministerModeState?.advanced);
  const energy = normalizeEnergyInfrastructureState(adv.energyInfrastructure);
  if (energy.status === 'active') {
    const notice =
      'Plan Gas / Gasoductos ya opera a plena capacidad (+USD 260M/mes de balanza energética y -$0,32 B/m en subsidios).';
    return { executed: false, notice, updatedSnapshot: withUpdatedAdvanced(current, {}, notice) };
  }
  if (energy.status === 'maturing') {
    const notice = `Plan Gas / Gasoductos en obra: faltan ${energy.turnsRemaining} turnos para habilitar el ahorro estructural de energía.`;
    return { executed: false, notice, updatedSnapshot: withUpdatedAdvanced(current, {}, notice) };
  }

  const prevRisk = current.capitalMarkets?.countryRiskBps ?? 1200;
  const notice =
    'Plan Gas / Gasoductos lanzado: inversión de $0,35 B/m durante 4 turnos; al inaugurarse sumará +USD 260M/mes de superávit energético y ahorrará $0,32 B/m en subsidios (-25 pb RP).';

  return {
    executed: true,
    notice,
    updatedSnapshot: withUpdatedAdvanced(
      current,
      {
        energyInfrastructure: {
          status: 'maturing',
          turnsRemaining: 4,
          launchedMonth: current.month,
        },
      },
      notice,
      {
        capitalMarkets: current.capitalMarkets
          ? {
              ...current.capitalMarkets,
              countryRiskBps: Math.max(220, prevRisk - 25),
            }
          : current.capitalMarkets,
      }
    ),
  };
}

/** 5B. Comercio Exterior Real: Activar/Desactivar Medidas Antidumping */
export function toggleAntidumpingMeasures(current: MacroSnapshot): Etapa10ActionOutcome {
  const adv = normalizeMinisterAdvancedState(current.ministerModeState?.advanced);
  const trade = normalizeTradePolicyState(adv.tradePolicy);
  const nextActive = !trade.antidumpingActive;
  const notice = nextActive
    ? 'Medidas Antidumping activadas: protegen manufacturas locales (+0,45 Actividad, +USD 95M/m de balanza comercial) a costa de +0,25 pp/m de presión en precios.'
    : 'Medidas Antidumping levantadas: se normaliza la competencia de bienes importados y cede la presión sobre precios industriales.';

  return {
    executed: true,
    notice,
    updatedSnapshot: withUpdatedAdvanced(
      current,
      {
        tradePolicy: {
          ...trade,
          antidumpingActive: nextActive,
          lastTradeNotice: notice,
        },
      },
      notice
    ),
  };
}

/** 5C. Comercio Exterior Real: Activar/Desactivar Cupos Sectoriales de Importación */
export function toggleSectoralImportQuotas(current: MacroSnapshot): Etapa10ActionOutcome {
  const adv = normalizeMinisterAdvancedState(current.ministerModeState?.advanced);
  const trade = normalizeTradePolicyState(adv.tradePolicy);
  const nextActive = !trade.sectoralImportQuotas;
  const notice = nextActive
    ? 'Cupos Sectoriales de Importación activados: ahorran +USD 140M/m de divisas comerciales a costa de +0,35 pp/m de IPC y -0,35 pts de Actividad.'
    : 'Cupos Sectoriales de Importación eliminados: se liberan insumos productivos y baja la fricción en precios.';

  return {
    executed: true,
    notice,
    updatedSnapshot: withUpdatedAdvanced(
      current,
      {
        tradePolicy: {
          ...trade,
          sectoralImportQuotas: nextActive,
          lastTradeNotice: notice,
        },
      },
      notice
    ),
  };
}

/** 5D. Comercio Exterior Real: Firmar Acuerdo Comercial Bilateral (Mercosur-UE, EE.UU., Mercosur Ampliado) */
export function signBilateralTradeAgreement(
  current: MacroSnapshot,
  agreementId: BilateralTradeAgreementId
): Etapa10ActionOutcome {
  const adv = normalizeMinisterAdvancedState(current.ministerModeState?.advanced);
  const trade = normalizeTradePolicyState(adv.tradePolicy);
  const spec = BILATERAL_TRADE_AGREEMENT_CATALOG[agreementId];
  if (trade.signedAgreements.includes(agreementId)) {
    const notice = `${spec.name} ya se encuentra vigente y aportando +USD ${spec.monthlyReservesUsdM}M/mes.`;
    return { executed: false, notice, updatedSnapshot: withUpdatedAdvanced(current, {}, notice) };
  }

  const prevRisk = current.capitalMarkets?.countryRiskBps ?? 1200;
  const nextAgreements = [...trade.signedAgreements, agreementId];
  const notice = `¡Acuerdo Firmado! ${spec.name} (${spec.partnerLabel}): ${spec.countryRiskCutBps} pb Riesgo País inmediato y +USD ${spec.monthlyReservesUsdM}M/mes + ${spec.activityBonusPts.toFixed(2)} Actividad estructurales.`;

  return {
    executed: true,
    notice,
    updatedSnapshot: withUpdatedAdvanced(
      current,
      {
        tradePolicy: {
          ...trade,
          signedAgreements: nextAgreements,
          lastTradeNotice: notice,
        },
      },
      notice,
      {
        credibility: Math.min(100, current.credibility + 2),
        capitalMarkets: current.capitalMarkets
          ? {
              ...current.capitalMarkets,
              countryRiskBps: Math.max(220, prevRisk + spec.countryRiskCutBps),
            }
          : current.capitalMarkets,
      },
      {
        socialUnrestPct: Math.min(
          100,
          (current.ministerModeState?.socialUnrestPct ?? 30) + spec.initialUnrestFriction
        ),
        presidentialTrustPct: Math.min(
          100,
          (current.ministerModeState?.presidentialTrustPct ?? 65) + 3
        ),
      }
    ),
  };
}

// ============================================================================
// 4. Evaluador por Turno de Etapa 10 (Integrado en evaluateEconomyMinisterTurn)
// ============================================================================

export interface Etapa10TurnEvaluation {
  fiscalDeficitDeltaTrn: number;
  reservesDeltaUsdM: number;
  inflationDeltaPp: number;
  fxGapDeltaPp: number;
  activityDeltaPts: number;
  rolloverDeltaPp: number;
  countryRiskDeltaBps: number;
  socialUnrestDeltaPct: number;
  realWageDeltaPts: number;
  credibilityDeltaPts: number;
  congressSupportDeltaPct: number;
  coordinationTrustDeltaPct: number;
  blockProvincialScrip: boolean;
  newlyPassedLaws: MinisterLegislativeProposalId[];
  overturnedDnuLaws: MinisterLegislativeProposalId[];
  nextAdvancedState: MinisterAdvancedState;
  turnNotice: string | null;
}

export function evaluateEtapa10MinisterTurn(
  current: MacroSnapshot,
  mp: EconomyMinisterPolicy,
  baseProjectedDeficitTrn: number,
  projectedMonthlyInflation: number,
  projectedFxGap: number,
  projectedCongressSupportPct: number
): Etapa10TurnEvaluation {
  const prevAdv = normalizeMinisterAdvancedState(current.ministerModeState?.advanced);
  const passedLaws = current.ministerModeState?.passedLaws ?? [];

  let fiscalDeficitDeltaTrn = 0;
  let reservesDeltaUsdM = 0;
  let inflationDeltaPp = 0;
  let fxGapDeltaPp = 0;
  let activityDeltaPts = 0;
  let rolloverDeltaPp = 0;
  let countryRiskDeltaBps = 0;
  let socialUnrestDeltaPct = 0;
  let realWageDeltaPts = 0;
  let credibilityDeltaPts = 0;
  let congressSupportDeltaPct = 0;
  let coordinationTrustDeltaPct = 0;
  const notices: string[] = [];

  // 1A. Retenciones Diferenciadas (efecto fino sobre complejos específicos cuando se usan)
  if (mp.differentiatedRetentions) {
    const dr = normalizeDifferentiatedRetentions(mp.differentiatedRetentions);
    // Economías regionales bajas impulsan empleo regional y actividad; energía/minería bajas atraen divisas
    const regionalDiff = dr.regionalEconomiesPct - DEFAULT_DIFFERENTIATED_RETENTIONS.regionalEconomiesPct;
    const energyDiff = dr.energyMiningPct - DEFAULT_DIFFERENTIATED_RETENTIONS.energyMiningPct;
    activityDeltaPts += round2(-regionalDiff * 0.045 - energyDiff * 0.025);
    reservesDeltaUsdM += Math.round(-energyDiff * 16 - regionalDiff * 8);
  }

  // 1B. Ventana de Incentivo Exportador (60 días)
  let exportWindowActiveTurns = prevAdv.exportWindowActiveTurns;
  let exportWindowPaybackTurns = prevAdv.exportWindowPaybackTurns;
  let exportWindowCooldownTurns = Math.max(0, prevAdv.exportWindowCooldownTurns - 1);

  if (exportWindowActiveTurns > 0) {
    reservesDeltaUsdM += 850;
    fiscalDeficitDeltaTrn -= 0.32;
    fxGapDeltaPp -= 2.2;
    exportWindowActiveTurns -= 1;
    if (exportWindowActiveTurns === 0) {
      exportWindowPaybackTurns = 2;
      exportWindowCooldownTurns = 6;
      notices.push('Finalizó la Ventana Exportadora (60d): comienza resaca de oferta por 2 turnos.');
    }
  } else if (exportWindowPaybackTurns > 0) {
    reservesDeltaUsdM -= 480;
    fiscalDeficitDeltaTrn += 0.16;
    fxGapDeltaPp += 1.5;
    exportWindowPaybackTurns -= 1;
  }

  // 1C. Moratorias ARCA (erosión estructural si hubo abuso >1x)
  const moratoriaCooldownTurns = Math.max(0, prevAdv.moratoriaCooldownTurns - 1);
  if (prevAdv.moratoriaStructuralDragTrn > 0) {
    fiscalDeficitDeltaTrn += prevAdv.moratoriaStructuralDragTrn;
  }

  // 1D. Reducción Secuencial de Impuestos Distorsivos
  const paisLevel = normalizeDistortiveTaxCutLevel(mp.paisTaxCutLevel);
  if (paisLevel === 1) {
    inflationDeltaPp -= 0.45;
    fxGapDeltaPp -= 1.4;
    activityDeltaPts += 0.45;
    fiscalDeficitDeltaTrn += 0.22;
  } else if (paisLevel === 2) {
    inflationDeltaPp -= 0.9;
    fxGapDeltaPp -= 2.8;
    activityDeltaPts += 0.9;
    fiscalDeficitDeltaTrn += 0.46;
  }

  const payrollLevel = normalizeDistortiveTaxCutLevel(mp.payrollChequeCutLevel);
  if (payrollLevel === 1) {
    activityDeltaPts += 0.75;
    realWageDeltaPts += 0.9;
    inflationDeltaPp -= 0.15;
    fiscalDeficitDeltaTrn += 0.26;
  } else if (payrollLevel === 2) {
    activityDeltaPts += 1.45;
    realWageDeltaPts += 1.8;
    inflationDeltaPp -= 0.3;
    fiscalDeficitDeltaTrn += 0.54;
  }

  // 2A. Canjes Voluntarios y Bonos Duales
  let dualBondSwapBufferTurns = prevAdv.dualBondSwapBufferTurns;
  if (dualBondSwapBufferTurns > 0) {
    rolloverDeltaPp += 12;
    dualBondSwapBufferTurns -= 1;
  }
  if (prevAdv.dualBondExposurePct > 0) {
    const infShock = Math.max(0, projectedMonthlyInflation - 5.5);
    const fxShock = Math.max(0, projectedFxGap - 35);
    if (infShock > 0 || fxShock > 0) {
      const dualCost = round2(
        (prevAdv.dualBondExposurePct / 100) * (infShock * 0.08 + fxShock * 0.015)
      );
      fiscalDeficitDeltaTrn += dualCost;
    }
  }

  // 2B. Coordinación con ANSES (FGS) y Aseguradoras
  const fgsMode = normalizeFgsMarketSupportMode(mp.fgsMarketSupportMode);
  if (fgsMode === 'primary-auction') {
    rolloverDeltaPp += 9;
    credibilityDeltaPts -= 1;
    socialUnrestDeltaPct += 1;
  } else if (fgsMode === 'bond-intervention') {
    countryRiskDeltaBps -= 45;
    fxGapDeltaPp -= 2.2;
    rolloverDeltaPp += 3;
    credibilityDeltaPts -= 2;
    fiscalDeficitDeltaTrn += 0.08;
  }

  const nyLawBondCooldownTurns = Math.max(0, prevAdv.nyLawBondCooldownTurns - 1);

  // 3A. Proyectos RIGI Sectoriales (maduración 4–7 turnos -> ingresos USD y actividad estructurales)
  const nextRigiProjects: RigiProjectState[] = prevAdv.rigiProjects.map((proj) => {
    const spec = RIGI_PROJECT_CATALOG[proj.id];
    if (proj.status === 'active') {
      reservesDeltaUsdM += spec.monthlyUsdInflowM;
      activityDeltaPts += spec.activityBonusPts;
      fiscalDeficitDeltaTrn -= spec.monthlyFiscalBonusTrn;
      return proj;
    }
    if (proj.status === 'maturing') {
      const nextTurns = Math.max(0, proj.turnsRemaining - 1);
      if (nextTurns === 0) {
        notices.push(
          `¡RIGI en operación! "${spec.name}" maduró y comenzó a aportar +USD ${spec.monthlyUsdInflowM}M/mes.`
        );
        reservesDeltaUsdM += spec.monthlyUsdInflowM;
        activityDeltaPts += spec.activityBonusPts;
        fiscalDeficitDeltaTrn -= spec.monthlyFiscalBonusTrn;
        countryRiskDeltaBps -= 35;
        return { ...proj, status: 'active', turnsRemaining: 0 };
      }
      // Small construction-phase activity boost while maturing
      activityDeltaPts += 0.15;
      return { ...proj, turnsRemaining: nextTurns };
    }
    return proj;
  });

  // 3B. Agenda de Desregulación Microeconómica (transición con fricción -> ganancia estructural)
  const nextDeregulationPackages: DeregulationPackageState[] = prevAdv.deregulationPackages.map(
    (pkg) => {
      const spec = DEREGULATION_CATALOG[pkg.id];
      if (pkg.status === 'active') {
        inflationDeltaPp += spec.structuralCpiCutPp;
        activityDeltaPts += spec.structuralActivityPts;
        reservesDeltaUsdM += spec.monthlyReservesImpactUsdM;
        return pkg;
      }
      if (pkg.status === 'transition') {
        const nextTurns = Math.max(0, pkg.turnsUntilMature - 1);
        socialUnrestDeltaPct += Math.round(spec.transitionUnrestDelta * 0.5);
        congressSupportDeltaPct += spec.transitionCongressPenalty;
        if (nextTurns === 0) {
          notices.push(
            `Desregulación "${spec.shortLabel}" consolidada: reduce IPC estructural (${spec.structuralCpiCutPp.toFixed(2)} pp/m) y suma actividad.`
          );
          return { ...pkg, status: 'active', turnsUntilMature: 0 };
        }
        return { ...pkg, turnsUntilMature: nextTurns };
      }
      return pkg;
    }
  );

  // 3C. Segmentación Tarifaria (Tarifa Social Focalizada vs Quita Generalizada Acelerada)
  const segMode = normalizeTariffSegmentationMode(mp.tariffSegmentationMode);
  const subsidyCutIntensity = Math.max(0, (100 - mp.economicSubsidiesPct) / 100);
  if (subsidyCutIntensity > 0.05) {
    if (segMode === 'tarifa-social-focalizada') {
      inflationDeltaPp -= round2(0.35 * subsidyCutIntensity);
      socialUnrestDeltaPct -= Math.round(4 * subsidyCutIntensity);
      realWageDeltaPts += round1(0.6 * subsidyCutIntensity);
      fiscalDeficitDeltaTrn += round2(0.18 * subsidyCutIntensity);
    } else {
      // quita-generalizada-acelerada
      inflationDeltaPp += round2(0.55 * subsidyCutIntensity);
      socialUnrestDeltaPct += Math.round(5 * subsidyCutIntensity);
      realWageDeltaPts -= round1(0.75 * subsidyCutIntensity);
      fiscalDeficitDeltaTrn -= round2(0.28 * subsidyCutIntensity);
    }
  }

  // 4A. Pactos Fiscales con Bloques Regionales (incluye AMBA con paz social metropolitana)
  let activeRegionalPactCount = 0;
  for (const pact of prevAdv.regionalPacts) {
    if (pact.active) {
      activeRegionalPactCount += 1;
      const spec = REGIONAL_BLOC_CATALOG[pact.id];
      fiscalDeficitDeltaTrn += spec.monthlyFiscalCostTrn;
      activityDeltaPts += spec.activityBonusPts;
      reservesDeltaUsdM += spec.reservesBonusUsdM;
      if (pact.id === 'amba') {
        socialUnrestDeltaPct -= 3;
      }
    }
  }
  const blockProvincialScrip = activeRegionalPactCount >= 2;

  // 5A. Secretaría de Energía: Plan Gas / Gasoductos
  const prevEnergy = normalizeEnergyInfrastructureState(prevAdv.energyInfrastructure);
  let nextEnergyInfrastructure = prevEnergy;
  if (prevEnergy.status === 'active') {
    reservesDeltaUsdM += 260;
    fiscalDeficitDeltaTrn -= 0.32;
    activityDeltaPts += 0.35;
  } else if (prevEnergy.status === 'maturing') {
    const nextTurns = Math.max(0, prevEnergy.turnsRemaining - 1);
    if (nextTurns === 0) {
      nextEnergyInfrastructure = { ...prevEnergy, status: 'active', turnsRemaining: 0 };
      reservesDeltaUsdM += 260;
      fiscalDeficitDeltaTrn -= 0.32;
      activityDeltaPts += 0.35;
      countryRiskDeltaBps -= 30;
      notices.push(
        '¡Plan Gas / Gasoductos inaugurado! Reduce el déficit energético estructural (+USD 260M/mes y -$0,32 B/m en subsidios).'
      );
    } else {
      fiscalDeficitDeltaTrn += 0.35;
      activityDeltaPts += 0.2;
      nextEnergyInfrastructure = { ...prevEnergy, turnsRemaining: nextTurns };
    }
  }

  // 5B. Homologación de Paritarias Sectoriales (Secretaría de Trabajo/Producción)
  const wageMode = normalizeWageBargainingMode(mp.wageBargainingMode);
  if (wageMode === 'techo-paritario') {
    inflationDeltaPp -= 0.45;
    realWageDeltaPts -= 1.2;
    socialUnrestDeltaPct += 4;
  } else if (wageMode === 'paritaria-libre') {
    inflationDeltaPp += 0.55;
    realWageDeltaPts += 1.4;
    socialUnrestDeltaPct -= 4;
    activityDeltaPts += 0.35;
  }

  // 5C. Comercio Exterior Real (Antidumping, Cupos Sectoriales y Acuerdos Bilaterales)
  const tradePolicy = normalizeTradePolicyState(prevAdv.tradePolicy);
  if (tradePolicy.antidumpingActive) {
    reservesDeltaUsdM += 95;
    activityDeltaPts += 0.45;
    inflationDeltaPp += 0.25;
  }
  if (tradePolicy.sectoralImportQuotas) {
    reservesDeltaUsdM += 140;
    inflationDeltaPp += 0.35;
    activityDeltaPts -= 0.35;
  }
  for (const agId of tradePolicy.signedAgreements) {
    const agSpec = BILATERAL_TRADE_AGREEMENT_CATALOG[agId];
    if (agSpec) {
      reservesDeltaUsdM += agSpec.monthlyReservesUsdM;
      activityDeltaPts += agSpec.activityBonusPts;
      inflationDeltaPp += agSpec.cpiImpactPp;
    }
  }

  // 4B. Trámite Parlamentario de Proyectos de Ley & Revisión de DNUs activos
  const newlyPassedLaws: MinisterLegislativeProposalId[] = [];
  const remainingPendingBills: PendingLegislativeBill[] = [];
  for (const bill of prevAdv.pendingBills) {
    const nextTurns = bill.turnsRemaining - 1;
    if (nextTurns <= 0) {
      newlyPassedLaws.push(bill.proposalId);
      const meta = LAW_TRACK_META[bill.proposalId];
      // Full Law security: standard law risk drop + extra -80 bps institutional premium
      countryRiskDeltaBps += meta.countryRiskDeltaBps - 80;
      credibilityDeltaPts += 5;
      notices.push(
        `¡Ley Sancionada en el Congreso! "${meta.shortLabel}" completó su trámite con plena seguridad jurídica (-80 pb extra).`
      );
    } else {
      remainingPendingBills.push({ ...bill, turnsRemaining: nextTurns });
    }
  }

  // Check if any active DNU law gets overturned by Congress/Judiciary when support < 45%
  const overturnedDnuLaws: MinisterLegislativeProposalId[] = [];
  const survivingDnuLaws: MinisterLegislativeProposalId[] = [];
  for (const dnuLawId of prevAdv.dnuActiveLaws) {
    const shouldOverturn =
      projectedCongressSupportPct < 38 ||
      (projectedCongressSupportPct < 45 && (current.month + dnuLawId.length) % 2 === 0);
    if (shouldOverturn) {
      overturnedDnuLaws.push(dnuLawId);
      const meta = LAW_TRACK_META[dnuLawId];
      countryRiskDeltaBps += 95;
      credibilityDeltaPts -= 4;
      notices.push(
        `Revés bicameral/judicial: el DNU de "${meta.shortLabel}" fue volteado por falta de respaldo parlamentario (${projectedCongressSupportPct}%).`
      );
    } else {
      survivingDnuLaws.push(dnuLawId);
    }
  }

  // 4C. Reconducción Presupuestaria
  const budgetNowPassed =
    passedLaws.includes('presupuesto-equilibrado') ||
    newlyPassedLaws.includes('presupuesto-equilibrado');
  let budgetReconductionActive = prevAdv.budgetReconductionActive;
  if (budgetNowPassed) {
    budgetReconductionActive = false;
  } else if (budgetReconductionActive) {
    const inflationLicuacion = round2(0.24 + Math.min(0.24, projectedMonthlyInflation * 0.025));
    fiscalDeficitDeltaTrn -= inflationLicuacion;
    credibilityDeltaPts -= 2;
    countryRiskDeltaBps += 35;
  }

  // 4D. Acuerdo Trimestral Inflación–Superávit con el BCRA
  const effectiveFiscalAfterEtapa10 = baseProjectedDeficitTrn + fiscalDeficitDeltaTrn;
  let nextJointPact: JointBcraFiscalPact = {
    ...prevAdv.jointBcraPact,
    breachedLastTurn: false,
  };
  if (prevAdv.jointBcraPact.active) {
    const complied = effectiveFiscalAfterEtapa10 <= 0.08;
    if (complied) {
      const nextRemaining = Math.max(0, prevAdv.jointBcraPact.turnsRemaining - 1);
      const nextComplied = prevAdv.jointBcraPact.turnsComplied + 1;
      coordinationTrustDeltaPct += 4;
      credibilityDeltaPts += 2;
      nextJointPact = {
        ...prevAdv.jointBcraPact,
        active: nextRemaining > 0,
        turnsRemaining: nextRemaining,
        turnsComplied: nextComplied,
        breachedLastTurn: false,
      };
      if (nextRemaining === 0) {
        notices.push(
          'Acuerdo Trimestral Inflación–Superávit cumplido en su totalidad: +6 Credibilidad y coordinación sólida con el BCRA.'
        );
        credibilityDeltaPts += 4;
      }
    } else {
      // Breach! AI BCRA will retaliate with +10 pp TNA hike next turn
      coordinationTrustDeltaPct -= 12;
      credibilityDeltaPts -= 5;
      countryRiskDeltaBps += 55;
      nextJointPact = {
        ...prevAdv.jointBcraPact,
        active: false,
        turnsRemaining: 0,
        breachedLastTurn: true,
      };
      notices.push(
        '¡Incumplimiento del Acuerdo Trimestral con el BCRA! Hacienda cayó en déficit y el BCRA endurecerá Pases (+10 pp TNA).'
      );
    }
  }

  // 6. Expansión Secretarías: Matriz de 8 Impuestos + Laffer, Energía/CAMMESA y Trabajo/ANSES
  const taxLafferEval = evaluateTaxMatrixAndLaffer(
    mp,
    current.activityIndex,
    prevAdv.informalityPct ?? 36
  );
  fiscalDeficitDeltaTrn += taxLafferEval.fiscalDeficitDeltaTrn;
  inflationDeltaPp += taxLafferEval.cpiDeltaPp;
  activityDeltaPts += taxLafferEval.activityDeltaPts;
  realWageDeltaPts += taxLafferEval.realWageDeltaPts;
  socialUnrestDeltaPct += taxLafferEval.unrestDeltaPts;
  reservesDeltaUsdM += taxLafferEval.reservesDeltaUsdM;
  if (taxLafferEval.lafferOverloadActive) {
    notices.push(
      `Alerta Curva de Laffer: la informalidad trepó a ${taxLafferEval.informalityPct.toFixed(1)}% y la evasión erosionó -$${taxLafferEval.lafferRevenueLossTrn.toFixed(2)} B/m de recaudación.`
    );
  }

  const cammesaEval = evaluateEnergyAndCammesaTurn(current, mp, prevAdv.cammesa);
  fiscalDeficitDeltaTrn += cammesaEval.fiscalDeficitDeltaTrn;
  inflationDeltaPp += cammesaEval.cpiDeltaPp;
  activityDeltaPts += cammesaEval.activityDeltaPts;
  reservesDeltaUsdM += cammesaEval.reservesDeltaUsdM;
  socialUnrestDeltaPct += cammesaEval.unrestDeltaPts;
  if (cammesaEval.notice) {
    notices.push(cammesaEval.notice);
  }

  const tradeLaborEval = evaluateTradeAndLaborSecretariats(current, mp);
  fiscalDeficitDeltaTrn += tradeLaborEval.fiscalDeficitDeltaTrn;
  inflationDeltaPp += tradeLaborEval.cpiDeltaPp;
  activityDeltaPts += tradeLaborEval.activityDeltaPts;
  realWageDeltaPts += tradeLaborEval.realWageDeltaPts;
  socialUnrestDeltaPct += tradeLaborEval.unrestDeltaPts;

  const blanqueoCooldownTurns = Math.max(0, (prevAdv.blanqueoCooldownTurns ?? 0) - 1);

  const nextAdvancedState: MinisterAdvancedState = {
    exportWindowActiveTurns,
    exportWindowPaybackTurns,
    exportWindowCooldownTurns,
    moratoriaTotalCount: prevAdv.moratoriaTotalCount,
    moratoriaCooldownTurns,
    moratoriaStructuralDragTrn: prevAdv.moratoriaStructuralDragTrn,
    blanqueoTotalCount: prevAdv.blanqueoTotalCount ?? 0,
    blanqueoCooldownTurns,
    informalityPct: taxLafferEval.informalityPct,
    lafferRevenueLossTrn: taxLafferEval.lafferRevenueLossTrn,
    dualBondSwapBufferTurns,
    dualBondExposurePct: prevAdv.dualBondExposurePct,
    nyLawBondsIssuedUsdM: prevAdv.nyLawBondsIssuedUsdM,
    nyLawBondCooldownTurns,
    rigiProjects: nextRigiProjects,
    deregulationPackages: nextDeregulationPackages,
    regionalPacts: prevAdv.regionalPacts,
    pendingBills: remainingPendingBills,
    dnuActiveLaws: survivingDnuLaws,
    budgetRejectedByCongress: budgetNowPassed ? false : prevAdv.budgetRejectedByCongress,
    budgetReconductionActive,
    jointBcraPact: nextJointPact,
    energyInfrastructure: nextEnergyInfrastructure,
    cammesa: cammesaEval.nextCammesa,
    tradePolicy,
    lastAdvancedNotice: notices.length > 0 ? notices[0] : prevAdv.lastAdvancedNotice,
  };

  return {
    fiscalDeficitDeltaTrn: round2(fiscalDeficitDeltaTrn),
    reservesDeltaUsdM: Math.round(reservesDeltaUsdM),
    inflationDeltaPp: round2(inflationDeltaPp),
    fxGapDeltaPp: round1(fxGapDeltaPp),
    activityDeltaPts: round2(activityDeltaPts),
    rolloverDeltaPp: round1(rolloverDeltaPp),
    countryRiskDeltaBps: Math.round(countryRiskDeltaBps),
    socialUnrestDeltaPct: Math.round(socialUnrestDeltaPct),
    realWageDeltaPts: round1(realWageDeltaPts),
    credibilityDeltaPts: Math.round(credibilityDeltaPts),
    congressSupportDeltaPct: Math.round(congressSupportDeltaPct),
    coordinationTrustDeltaPct: Math.round(coordinationTrustDeltaPct),
    blockProvincialScrip,
    newlyPassedLaws,
    overturnedDnuLaws,
    nextAdvancedState,
    turnNotice: notices.length > 0 ? notices.join(' ') : null,
  };
}
