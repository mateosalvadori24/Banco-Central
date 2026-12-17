import type {
  BilateralTradeAgreementId,
  CongressionalBalanceState,
  DeregulationPackageId,
  DeregulationPackageState,
  DifferentiatedRetentions,
  DisaggregatedTaxMatrix,
  DistortiveTaxCutLevel,
  EconomyMinisterModeState,
  EconomyMinisterPolicy,
  FgsMarketSupportMode,
  JointBcraFiscalPact,
  LegislativeTrackMode,
  MacroSnapshot,
  MinisterAdvancedState,
  MinisterCrossImpactPreview,
  MinisterLegislativeProposalId,
  PendingLegislativeBill,
  PolicyDecision,
  RegionalBlocId,
  RegionalFiscalSnapshot,
  RegionalPactState,
  RigiProjectId,
  RigiProjectState,
  SectorStakeholdersState,
  SovereignMaturityBucket24M,
  TariffSegmentationMode,
  TariffSegmentsCoverage,
  TreasuryFxPurchaseSource,
} from '../simulation/types';
import {
  BILATERAL_TRADE_AGREEMENT_CATALOG,
  createInitialEnergyInfrastructureState,
  createInitialTradePolicyState,
  normalizeCompetitionPolicyMode,
  normalizeEnergyInfrastructureState,
  normalizePensionMobilityFormula,
  normalizeProductiveCreditLineMode,
  normalizeSmvmUpdateMode,
  normalizeTradePolicyState,
  normalizeWageBargainingMode,
} from './jurisdictionEngine';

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
// 1. Catálogos de Secretarías y Etapa 10
// ============================================================================

export const DEFAULT_DIFFERENTIATED_RETENTIONS: DifferentiatedRetentions = {
  soyPct: 33,
  cerealsPct: 12,
  meatDairyPct: 9,
  regionalEconomiesPct: 5,
  energyMiningPct: 8,
};

/** Weighted average aligned with Argentine export basket shares (Soja 40%, Cereales 22%, Carnes/Lácteos 12%, Regionales 13%, Energía/Minería 13%) */
export function computeWeightedRetentionsPct(ret: DifferentiatedRetentions): number {
  const meat = ret.meatDairyPct ?? DEFAULT_DIFFERENTIATED_RETENTIONS.meatDairyPct ?? 9;
  const weighted =
    ret.soyPct * 0.4 +
    ret.cerealsPct * 0.22 +
    meat * 0.12 +
    ret.regionalEconomiesPct * 0.13 +
    ret.energyMiningPct * 0.13;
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
      clamp(raw.meatDairyPct ?? DEFAULT_DIFFERENTIATED_RETENTIONS.meatDairyPct ?? 9, 0, 25)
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

export const DEFAULT_DISAGGREGATED_TAX_MATRIX: DisaggregatedTaxMatrix = {
  ivaGeneralPct: 21,
  ivaCanastaBasicaPct: 10.5,
  ivaRebateMode: 'none',
  gananciasSalariosMode: 'cuarta-categoria',
  gananciasSociedadesPct: 30,
  chequeTaxPct: 0.6,
  bienesPersonalesPct: 0.75,
  combustiblesTaxPct: 100,
  impuestoPaisPct: 17.5,
  tasaEstadisticaPct: 3,
  patronalesPct: 20,
};

export function createDefaultDisaggregatedTaxMatrix(): DisaggregatedTaxMatrix {
  return { ...DEFAULT_DISAGGREGATED_TAX_MATRIX };
}

export function normalizeDisaggregatedTaxMatrix(
  raw?: Partial<DisaggregatedTaxMatrix> | null
): DisaggregatedTaxMatrix {
  if (!raw) return createDefaultDisaggregatedTaxMatrix();
  const ivaCanasta: 0 | 10.5 | 21 =
    raw.ivaCanastaBasicaPct === 0 || raw.ivaCanastaBasicaPct === 21
      ? raw.ivaCanastaBasicaPct
      : 10.5;
  const ivaRebate =
    raw.ivaRebateMode === 'canasta-basica' || raw.ivaRebateMode === 'pyme-export'
      ? raw.ivaRebateMode
      : 'none';
  const ganSalarios =
    raw.gananciasSalariosMode === 'exento-alto' ||
    raw.gananciasSalariosMode === 'progresivo-ampliado'
      ? raw.gananciasSalariosMode
      : 'cuarta-categoria';
  const cheque =
    raw.chequeTaxPct === 0 || raw.chequeTaxPct === 0.3 || raw.chequeTaxPct === 1.2
      ? raw.chequeTaxPct
      : 0.6;
  const pais =
    raw.impuestoPaisPct === 0 || raw.impuestoPaisPct === 7.5 ? raw.impuestoPaisPct : 17.5;
  const estadistica =
    raw.tasaEstadisticaPct === 0 || raw.tasaEstadisticaPct === 1.5
      ? raw.tasaEstadisticaPct
      : 3;

  return {
    ivaGeneralPct: round1(clamp(raw.ivaGeneralPct ?? 21, 15, 24)),
    ivaCanastaBasicaPct: ivaCanasta,
    ivaRebateMode: ivaRebate,
    gananciasSalariosMode: ganSalarios,
    gananciasSociedadesPct: Math.round(clamp(raw.gananciasSociedadesPct ?? 30, 25, 35)),
    chequeTaxPct: cheque,
    bienesPersonalesPct: round2(clamp(raw.bienesPersonalesPct ?? 0.75, 0.25, 1.75)),
    combustiblesTaxPct: Math.round(clamp(raw.combustiblesTaxPct ?? 100, 0, 130)),
    impuestoPaisPct: pais,
    tasaEstadisticaPct: estadistica,
    patronalesPct: Math.round(clamp(raw.patronalesPct ?? 20, 12, 26)),
  };
}

export const DEFAULT_TARIFF_SEGMENTS: TariffSegmentsCoverage = {
  n1Pct: 90,
  n2Pct: 35,
  n3Pct: 60,
  industryPct: 80,
};

export function createDefaultTariffSegments(): TariffSegmentsCoverage {
  return { ...DEFAULT_TARIFF_SEGMENTS };
}

export function normalizeTariffSegments(
  raw?: Partial<TariffSegmentsCoverage> | null
): TariffSegmentsCoverage {
  if (!raw) return createDefaultTariffSegments();
  return {
    n1Pct: Math.round(clamp(raw.n1Pct ?? DEFAULT_TARIFF_SEGMENTS.n1Pct, 40, 100)),
    n2Pct: Math.round(clamp(raw.n2Pct ?? DEFAULT_TARIFF_SEGMENTS.n2Pct, 10, 90)),
    n3Pct: Math.round(clamp(raw.n3Pct ?? DEFAULT_TARIFF_SEGMENTS.n3Pct, 25, 95)),
    industryPct: Math.round(clamp(raw.industryPct ?? DEFAULT_TARIFF_SEGMENTS.industryPct, 40, 100)),
  };
}

export function createInitialSovereignMaturity24M(): SovereignMaturityBucket24M[] {
  const buckets: SovereignMaturityBucket24M[] = [];
  for (let m = 1; m <= 24; m += 1) {
    // Realistic front-loaded peso curve: heavy humps M+1..M+5 tapering toward M+12..M+24
    const frontFactor = m <= 4 ? 1.55 - m * 0.14 : m <= 10 ? 0.95 - (m - 4) * 0.07 : 0.48 - (m - 10) * 0.018;
    const seasonalBump = m === 3 || m === 6 || m === 12 ? 0.35 : 0;
    const total = Math.max(0.28, round2(frontFactor + seasonalBump));
    const fixedTrn = round2(total * 0.5);
    const cerTrn = round2(total * 0.32);
    const fxDualTrn = Math.max(0.05, round2(total - fixedTrn - cerTrn));
    buckets.push({ monthOffset: m, fixedTrn, cerTrn, fxDualTrn });
  }
  return buckets;
}

export function normalizeSovereignMaturity24M(
  raw?: SovereignMaturityBucket24M[] | null
): SovereignMaturityBucket24M[] {
  const def = createInitialSovereignMaturity24M();
  if (!Array.isArray(raw) || raw.length === 0) return def;
  const byMonth = new Map<number, SovereignMaturityBucket24M>();
  for (const item of raw) {
    if (item && typeof item.monthOffset === 'number' && item.monthOffset >= 1 && item.monthOffset <= 24) {
      byMonth.set(Math.round(item.monthOffset), {
        monthOffset: Math.round(item.monthOffset),
        fixedTrn: round2(Math.max(0, safeFinite(item.fixedTrn, 0.3))),
        cerTrn: round2(Math.max(0, safeFinite(item.cerTrn, 0.2))),
        fxDualTrn: round2(Math.max(0, safeFinite(item.fxDualTrn, 0.1))),
      });
    }
  }
  return def.map((d) => byMonth.get(d.monthOffset) ?? d);
}

export function createInitialSectorStakeholders(): SectorStakeholdersState {
  return { uiaPct: 54, mesaEnlacePct: 52, cgtPct: 56 };
}

export function normalizeSectorStakeholders(
  raw?: Partial<SectorStakeholdersState> | null
): SectorStakeholdersState {
  const def = createInitialSectorStakeholders();
  if (!raw) return def;
  return {
    uiaPct: Math.round(clamp(raw.uiaPct ?? def.uiaPct, 0, 100)),
    mesaEnlacePct: Math.round(clamp(raw.mesaEnlacePct ?? def.mesaEnlacePct, 0, 100)),
    cgtPct: Math.round(clamp(raw.cgtPct ?? def.cgtPct, 0, 100)),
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
    name: 'Pacto Región Cuyo',
    provincesLabel: 'Mza / SJ / SL',
    congressVotesBonusPct: 5,
    monthlyFiscalCostTrn: 0.16,
    activityBonusPts: 0.25,
    reservesBonusUsdM: 45,
    description: '+5% votos en Congreso, impulso minero-vitivinícola y cero cuasi-monedas ($0,16 B/m).',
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
    informalityPct: 38.5,
    lafferErosionTrn: 0,
    effectiveTaxPressureIdx: 100,
    blanqueoExecutedCount: 0,
    blanqueoCooldownTurns: 0,
    customsAuditActive: false,
    dualBondSwapBufferTurns: 0,
    dualBondExposurePct: 0,
    sovereignMaturity24M: createInitialSovereignMaturity24M(),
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
    cammesaFloatingDebtTrn: 0.35,
    vacaMuertaConfidencePct: 68,
    seasonalBlackoutRiskPct: 14,
    tradePolicy: createInitialTradePolicyState(),
    sectorStakeholders: createInitialSectorStakeholders(),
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
    informalityPct: round1(clamp(safeFinite(raw.informalityPct, 38.5), 18, 62)),
    lafferErosionTrn: round2(clamp(safeFinite(raw.lafferErosionTrn, 0), 0, 1.8)),
    effectiveTaxPressureIdx: Math.round(
      clamp(safeFinite(raw.effectiveTaxPressureIdx, 100), 65, 145)
    ),
    blanqueoExecutedCount: Math.max(0, Math.round(safeFinite(raw.blanqueoExecutedCount, 0))),
    blanqueoCooldownTurns: Math.max(0, Math.round(safeFinite(raw.blanqueoCooldownTurns, 0))),
    customsAuditActive: Boolean(raw.customsAuditActive),
    dualBondSwapBufferTurns: Math.max(0, Math.round(safeFinite(raw.dualBondSwapBufferTurns, 0))),
    dualBondExposurePct: Math.round(clamp(safeFinite(raw.dualBondExposurePct, 0), 0, 75)),
    sovereignMaturity24M: normalizeSovereignMaturity24M(raw.sovereignMaturity24M),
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
    cammesaFloatingDebtTrn: round2(clamp(safeFinite(raw.cammesaFloatingDebtTrn, 0.35), 0, 3.8)),
    vacaMuertaConfidencePct: Math.round(clamp(safeFinite(raw.vacaMuertaConfidencePct, 68), 10, 100)),
    seasonalBlackoutRiskPct: Math.round(clamp(safeFinite(raw.seasonalBlackoutRiskPct, 14), 2, 95)),
    tradePolicy: normalizeTradePolicyState(raw.tradePolicy),
    sectorStakeholders: normalizeSectorStakeholders(raw.sectorStakeholders),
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
    v === 'actualizacion-ipc'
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
export function launchAssetRegularizationBlanqueo(current: MacroSnapshot): Etapa10ActionOutcome {
  const adv = normalizeMinisterAdvancedState(current.ministerModeState?.advanced);
  const cooldown = adv.blanqueoCooldownTurns ?? 0;
  if (cooldown > 0) {
    const notice = `Régimen de Regularización (Blanqueo) en ventana de espera (${cooldown} turnos para evitar riesgo moral).`;
    return { executed: false, notice, updatedSnapshot: withUpdatedAdvanced(current, {}, notice) };
  }

  const nextCount = (adv.blanqueoExecutedCount ?? 0) + 1;
  const credFactor = 0.75 + (current.credibility / 100) * 0.65;
  const repeatPenalty = Math.max(0.35, 1 - (nextCount - 1) * 0.35);
  const fxInflowUsdM = Math.round(950 * credFactor * repeatPenalty);
  const fiscalFeeTrn = round2(0.42 * credFactor * repeatPenalty);
  const nextInformality = round1(Math.max(18, (adv.informalityPct ?? 38.5) - 2.4 * repeatPenalty));
  const credDelta = nextCount > 1 ? -3 : 2;

  const notice = `Blanqueo ARCA #${nextCount} ejecutado: ingresaron +USD ${fxInflowUsdM}M al sistema, +$${fiscalFeeTrn.toFixed(2)} B de impuesto especial y la economía informal cayó a ${nextInformality.toFixed(1)}%.`;

  return {
    executed: true,
    notice,
    updatedSnapshot: withUpdatedAdvanced(
      current,
      {
        blanqueoExecutedCount: nextCount,
        blanqueoCooldownTurns: 12,
        informalityPct: nextInformality,
      },
      notice,
      {
        netReservesUsdM: current.netReservesUsdM + Math.round(fxInflowUsdM * 0.45),
        grossReservesUsdM:
          (current.grossReservesUsdM ?? current.netReservesUsdM + 9500) +
          Math.round(fxInflowUsdM * 0.45),
        treasuryAccountBalanceTrn: round2(
          safeFinite(current.treasuryAccountBalanceTrn, 0.8) + fiscalFeeTrn
        ),
        credibility: clamp(current.credibility + credDelta, 0, 100),
      }
    ),
  };
}

/** 1D. Auditoría Aduanera ARCA (Control de Sub/Sobrefacturación y Contrabando) */
export function toggleCustomsAudit(current: MacroSnapshot): Etapa10ActionOutcome {
  const adv = normalizeMinisterAdvancedState(current.ministerModeState?.advanced);
  const nextActive = !adv.customsAuditActive;
  const notice = nextActive
    ? 'Auditoría Aduanera ARCA activada: fiscaliza sub/sobrefacturación (+USD 110M/mes, +$0,14 B/m arancelario y -0,6% informalidad; leve fricción en despachos).'
    : 'Auditoría Aduanera ARCA desactivada: se agilizan despachos aduaneros de importación.';

  return {
    executed: true,
    notice,
    updatedSnapshot: withUpdatedAdvanced(
      current,
      { customsAuditActive: nextActive },
      notice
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

  // Reshape 24M curve: shift 40% of M+1..M+4 peso maturities into M+10..M+18 FX/Dual buckets
  const prevCurve = normalizeSovereignMaturity24M(adv.sovereignMaturity24M);
  let shiftedPool = 0;
  const nextCurve = prevCurve.map((b) => {
    if (b.monthOffset <= 4) {
      const cutFixed = round2(b.fixedTrn * 0.4);
      const cutCer = round2(b.cerTrn * 0.3);
      shiftedPool += cutFixed + cutCer;
      return {
        ...b,
        fixedTrn: round2(b.fixedTrn - cutFixed),
        cerTrn: round2(b.cerTrn - cutCer),
      };
    }
    return { ...b };
  });
  const perLaterMonth = round2(shiftedPool / 8);
  for (let i = 9; i <= 16; i += 1) {
    if (nextCurve[i]) {
      nextCurve[i] = {
        ...nextCurve[i],
        fxDualTrn: round2(nextCurve[i].fxDualTrn + perLaterMonth),
      };
    }
  }

  const notice = `Canje Voluntario a Bonos Duales exitoso: despeja vencimientos de corto plazo (+12 pp de rollover por 3 turnos y -35 pb Riesgo País), elevando la exposición indexada dual a ${nextExposure}%.`;

  return {
    executed: true,
    notice,
    updatedSnapshot: withUpdatedAdvanced(
      current,
      {
        dualBondSwapBufferTurns: 3,
        dualBondExposurePct: nextExposure,
        sovereignMaturity24M: nextCurve,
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

/** 2B. Canje Voluntario de Extensión de Curva 24M (despeja M+1..M+6 sin indexación dual) */
export function executeVoluntaryCurveExtensionSwap(current: MacroSnapshot): Etapa10ActionOutcome {
  const adv = normalizeMinisterAdvancedState(current.ministerModeState?.advanced);
  const prevCurve = normalizeSovereignMaturity24M(adv.sovereignMaturity24M);
  const frontTotal = prevCurve
    .slice(0, 6)
    .reduce((acc, b) => acc + b.fixedTrn + b.cerTrn + b.fxDualTrn, 0);
  if (frontTotal < 3.2) {
    const notice =
      'La curva de corto plazo (M+1..M+6) ya se encuentra suficientemente despejada.';
    return { executed: false, notice, updatedSnapshot: withUpdatedAdvanced(current, {}, notice) };
  }

  let poolFixed = 0;
  let poolCer = 0;
  const nextCurve = prevCurve.map((b) => {
    if (b.monthOffset <= 6) {
      const fCut = round2(b.fixedTrn * 0.28);
      const cCut = round2(b.cerTrn * 0.28);
      poolFixed += fCut;
      poolCer += cCut;
      return {
        ...b,
        fixedTrn: round2(b.fixedTrn - fCut),
        cerTrn: round2(b.cerTrn - cCut),
      };
    }
    return { ...b };
  });
  const addFixed = round2(poolFixed / 10);
  const addCer = round2(poolCer / 10);
  for (let i = 11; i <= 20; i += 1) {
    if (nextCurve[i]) {
      nextCurve[i] = {
        ...nextCurve[i],
        fixedTrn: round2(nextCurve[i].fixedTrn + addFixed),
        cerTrn: round2(nextCurve[i].cerTrn + addCer),
      };
    }
  }

  const prevRisk = current.capitalMarkets?.countryRiskBps ?? 1200;
  const notice = `Canje Voluntario de Extensión de Plazos: despejó $${round2(poolFixed + poolCer).toFixed(2)} B de M+1..M+6 hacia M+12..M+21 (-30 pb Riesgo País).`;

  return {
    executed: true,
    notice,
    updatedSnapshot: withUpdatedAdvanced(
      current,
      { sovereignMaturity24M: nextCurve },
      notice,
      {
        credibility: Math.min(100, current.credibility + 2),
        capitalMarkets: current.capitalMarkets
          ? {
              ...current.capitalMarkets,
              countryRiskBps: Math.max(220, prevRisk - 30),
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
  // Also shifts immediate FX maturity pressure outward into M+18..M+24
  const prevCurve = normalizeSovereignMaturity24M(adv.sovereignMaturity24M);
  const nextCurve = prevCurve.map((b) => {
    if (b.monthOffset <= 6) {
      return { ...b, fxDualTrn: round2(b.fxDualTrn * 0.72) };
    }
    if (b.monthOffset >= 18) {
      return { ...b, fxDualTrn: round2(b.fxDualTrn + 0.14) };
    }
    return b;
  });
  const notice = `¡Retorno a Wall Street! Colocación soberana Ley NY por USD ${issueUsdM}M (Riesgo País ${Math.round(countryRiskBps)} pb): refuerza Caja USD Tesoro (+USD 1.500M) para rollear capital sin consumir superávit.`;

  return {
    executed: true,
    notice,
    updatedSnapshot: withUpdatedAdvanced(
      current,
      {
        nyLawBondsIssuedUsdM: adv.nyLawBondsIssuedUsdM + issueUsdM,
        nyLawBondCooldownTurns: 6,
        sovereignMaturity24M: nextCurve,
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
          lastNotice: `Pactos Fiscales Regionales (${activeCount}/5 bloques) desactivaron las cuasi-monedas provinciales.`,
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
  const senateBlockadePenalty = current.structuralWave2?.senateFederalBlockadeActive ? 10 : 0;
  const requiredSupportPct = meta.minCongressSupportPct + senateBlockadePenalty;
  if (senateBlockadePenalty > 0 && supportPct < requiredSupportPct) {
    const reclamos = current.structuralWave2?.corteSupremaReclamosCount ?? 2;
    const notice = `Bloqueo federal en el Senado: los gobernadores frenaron "${meta.shortLabel}" por giros pisados a Cajas Provinciales (${reclamos} reclamos en Corte Suprema; requiere ${requiredSupportPct}% de apoyo o regularizar giros ANSES).`;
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
  if (supportPct >= requiredSupportPct) {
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

/** 5E. Secretaría de Energía: Regularizar Deuda Flotante CAMMESA / Plan Gas */
export function settleCammesaFloatingDebt(
  current: MacroSnapshot,
  method: 'cash' | 'bond' = 'cash'
): Etapa10ActionOutcome {
  const adv = normalizeMinisterAdvancedState(current.ministerModeState?.advanced);
  const debtTrn = adv.cammesaFloatingDebtTrn ?? 0.35;
  if (debtTrn < 0.12) {
    const notice = 'La cuenta corriente con generadoras (CAMMESA / Plan Gas) se encuentra al día.';
    return { executed: false, notice, updatedSnapshot: withUpdatedAdvanced(current, {}, notice) };
  }

  const cashTrn = safeFinite(current.treasuryAccountBalanceTrn, 0.8);
  const prevRisk = current.capitalMarkets?.countryRiskBps ?? 1200;

  if (method === 'cash') {
    const settleAmount = round2(Math.min(debtTrn, Math.max(0.25, cashTrn * 0.65)));
    if (cashTrn < 0.25) {
      const notice =
        'Sin saldo líquido en la Cuenta del Tesoro ($0,25 B mín.) para cancelar deuda CAMMESA en efectivo; podés regularizar con Bono Soberano.';
      return { executed: false, notice, updatedSnapshot: withUpdatedAdvanced(current, {}, notice) };
    }
    const nextDebt = Math.max(0, round2(debtTrn - settleAmount));
    const nextConf = Math.min(100, (adv.vacaMuertaConfidencePct ?? 68) + 12);
    const nextBlackout = Math.max(4, (adv.seasonalBlackoutRiskPct ?? 14) - 8);
    const notice = `Regularización CAMMESA en efectivo (-$${settleAmount.toFixed(2)} B caja Tesoro): deuda flotante baja a $${nextDebt.toFixed(2)} B y confianza Vaca Muerta sube a ${nextConf}%.`;
    return {
      executed: true,
      notice,
      updatedSnapshot: withUpdatedAdvanced(
        current,
        {
          cammesaFloatingDebtTrn: nextDebt,
          vacaMuertaConfidencePct: nextConf,
          seasonalBlackoutRiskPct: nextBlackout,
        },
        notice,
        {
          treasuryAccountBalanceTrn: Math.max(0, round2(cashTrn - settleAmount)),
          credibility: Math.min(100, current.credibility + 2),
        }
      ),
    };
  }

  // method === 'bond': bono soberano AE38/GD38 con leve quita -> limpia deuda pero sube curva M+14..M+22 y leve costo en RP
  const prevCurve = normalizeSovereignMaturity24M(adv.sovereignMaturity24M);
  const addPerBucket = round2(debtTrn / 8);
  const nextCurve = prevCurve.map((b) =>
    b.monthOffset >= 15 && b.monthOffset <= 22
      ? { ...b, fxDualTrn: round2(b.fxDualTrn + addPerBucket) }
      : b
  );
  const nextConf = Math.min(100, (adv.vacaMuertaConfidencePct ?? 68) + 6);
  const nextBlackout = Math.max(5, (adv.seasonalBlackoutRiskPct ?? 14) - 5);
  const notice = `Canje CAMMESA con Bonos Soberanos: se canceló la deuda flotante ($${debtTrn.toFixed(2)} B) extendiendo pagos a 2027 (+15 pb RP, reactiva inversión energética).`;

  return {
    executed: true,
    notice,
    updatedSnapshot: withUpdatedAdvanced(
      current,
      {
        cammesaFloatingDebtTrn: 0,
        vacaMuertaConfidencePct: nextConf,
        seasonalBlackoutRiskPct: nextBlackout,
        sovereignMaturity24M: nextCurve,
      },
      notice,
      {
        capitalMarkets: current.capitalMarkets
          ? {
              ...current.capitalMarkets,
              countryRiskBps: Math.min(3500, prevRisk + 15),
            }
          : current.capitalMarkets,
      }
    ),
  };
}

// ============================================================================
// 4. Motor Tributario Desagregado, Curva de Laffer y Tablero Regional
// ============================================================================

export interface TaxMatrixEffects {
  effectivePressureIdx: number;
  grossRevenueDeltaTrn: number;
  lafferErosionTrn: number;
  netTaxDeltaTrn: number;
  informalityDeltaPct: number;
  cpiDeltaPp: number;
  activityDeltaPts: number;
  reservesDeltaUsdM: number;
  socialUnrestDeltaPct: number;
  realWageDeltaPts: number;
}

export function computeTaxMatrixEffects(
  current: MacroSnapshot,
  mp: EconomyMinisterPolicy,
  prevInformalityPct: number
): TaxMatrixEffects {
  const tm = normalizeDisaggregatedTaxMatrix(mp.taxMatrix);
  const def = DEFAULT_DISAGGREGATED_TAX_MATRIX;

  // 1. IVA
  const ivaGenDiff = tm.ivaGeneralPct - def.ivaGeneralPct; // -6..+3
  const ivaGenRev = ivaGenDiff * 0.085;
  const ivaGenCpi = ivaGenDiff * 0.09;
  const ivaGenAct = -ivaGenDiff * 0.11;

  let ivaCanRev = 0;
  let ivaCanCpi = 0;
  let ivaCanAct = 0;
  let ivaCanUnrest = 0;
  if (tm.ivaCanastaBasicaPct === 0) {
    ivaCanRev = -0.11;
    ivaCanCpi = -0.35;
    ivaCanAct = 0.35;
    ivaCanUnrest = -2;
  } else if (tm.ivaCanastaBasicaPct === 21) {
    ivaCanRev = 0.14;
    ivaCanCpi = 0.42;
    ivaCanAct = -0.3;
    ivaCanUnrest = 3;
  }

  let rebateRev = 0;
  let rebateAct = 0;
  let rebateUsd = 0;
  let rebateUnrest = 0;
  let rebateInfDelta = 0;
  if (tm.ivaRebateMode === 'canasta-basica') {
    rebateRev = -0.09;
    rebateAct = 0.3;
    rebateUnrest = -2;
    rebateInfDelta = -0.7;
  } else if (tm.ivaRebateMode === 'pyme-export') {
    rebateRev = -0.07;
    rebateAct = 0.35;
    rebateUsd = 55;
    rebateInfDelta = -0.5;
  }

  // 2. Ganancias (Salarios + Sociedades)
  let ganSalRev = 0;
  let ganSalAct = 0;
  let ganSalWage = 0;
  let ganSalUnrest = 0;
  if (tm.gananciasSalariosMode === 'exento-alto') {
    ganSalRev = -0.11;
    ganSalAct = 0.35;
    ganSalWage = 0.8;
    ganSalUnrest = -2;
  } else if (tm.gananciasSalariosMode === 'progresivo-ampliado') {
    ganSalRev = 0.14;
    ganSalAct = -0.28;
    ganSalWage = -0.6;
    ganSalUnrest = 2;
  }
  const ganSocDiff = tm.gananciasSociedadesPct - def.gananciasSociedadesPct; // -5..+5
  const ganSocRev = ganSocDiff * 0.055;
  const ganSocAct = -ganSocDiff * 0.09;

  // 3. Cheque (only incremental when Executive shortcut payrollChequeCutLevel === 0)
  const payrollCutLevel = normalizeDistortiveTaxCutLevel(mp.payrollChequeCutLevel);
  const chequeDiff = payrollCutLevel === 0 ? tm.chequeTaxPct - def.chequeTaxPct : 0;
  const chequeRev = chequeDiff * 0.3;
  const chequeAct = -chequeDiff * 0.9;
  const chequeInfDelta = chequeDiff * 2.2;

  // 4. Bienes Personales
  const bpDiff = tm.bienesPersonalesPct - def.bienesPersonalesPct;
  const bpRev = bpDiff * 0.08;
  const bpAct = -bpDiff * 0.12;
  const bpUsd = Math.round(-bpDiff * 35);

  // 5. Combustibles (ICL / IDC)
  const combDiff = tm.combustiblesTaxPct - def.combustiblesTaxPct; // -100..+30
  const combRev = combDiff * 0.0038;
  const combCpi = combDiff * 0.0085;
  const combAct = -combDiff * 0.0045;

  // 7b & 7c. Impuesto PAIS (when Executive shortcut paisTaxCutLevel === 0) + Tasa Estadística
  const paisCutLevel = normalizeDistortiveTaxCutLevel(mp.paisTaxCutLevel);
  const paisDiff = paisCutLevel === 0 ? tm.impuestoPaisPct - def.impuestoPaisPct : 0;
  const paisRev = paisDiff * 0.022;
  const paisCpi = paisDiff * 0.04;
  const paisAct = -paisDiff * 0.035;

  const estDiff = tm.tasaEstadisticaPct - def.tasaEstadisticaPct; // -3..0
  const estRev = estDiff * 0.035;
  const estCpi = estDiff * 0.06;
  const estAct = -estDiff * 0.08;

  // 8. Aportes y Contribuciones Patronales
  const patDiff = payrollCutLevel === 0 ? tm.patronalesPct - def.patronalesPct : 0;
  const patRev = patDiff * 0.042;
  const patAct = -patDiff * 0.14;
  const patWage = -patDiff * 0.11;
  const patInfDelta = patDiff * 0.18;

  const grossRevenueDeltaTrn = round2(
    ivaGenRev +
      ivaCanRev +
      rebateRev +
      ganSalRev +
      ganSocRev +
      chequeRev +
      bpRev +
      combRev +
      paisRev +
      estRev +
      patRev
  );

  // Effective Tax Pressure Index (baseline 100)
  const effectivePressureIdx = Math.round(
    clamp(
      mp.domesticTaxPressurePct +
        ivaGenDiff * 1.4 +
        (tm.ivaCanastaBasicaPct === 21 ? 2.5 : tm.ivaCanastaBasicaPct === 0 ? -2.5 : 0) +
        ganSocDiff * 0.9 +
        (tm.gananciasSalariosMode === 'progresivo-ampliado'
          ? 2.5
          : tm.gananciasSalariosMode === 'exento-alto'
            ? -2
            : 0) +
        chequeDiff * 8 +
        patDiff * 1.1 +
        combDiff * 0.04 +
        (mp.agroRetentionsPct - 25) * 0.25,
      65,
      145
    )
  );

  // Laffer Curve & Informality: above 106 pressure without high activity, evasion accelerates and eats collection
  const activitySlack = Math.max(0, 99 - current.activityIndex) * 0.25;
  const excessPressure = Math.max(0, effectivePressureIdx - 106 + activitySlack);
  const lafferErosionTrn =
    effectivePressureIdx > 106
      ? round2(clamp(Math.pow(excessPressure, 1.28) * 0.022, 0, 1.65))
      : 0;

  // Formalization dividend when informality drops below initial 38.5%
  const formalizationBonusTrn =
    prevInformalityPct < 37
      ? round2((37 - prevInformalityPct) * 0.028)
      : prevInformalityPct > 42
        ? -round2((prevInformalityPct - 42) * 0.025)
        : 0;

  const rawInfDelta =
    (effectivePressureIdx > 106 ? (effectivePressureIdx - 106) * 0.09 : 0) +
    (effectivePressureIdx < 96 ? -(96 - effectivePressureIdx) * 0.07 : 0) +
    chequeInfDelta +
    patInfDelta +
    rebateInfDelta;

  return {
    effectivePressureIdx,
    grossRevenueDeltaTrn,
    lafferErosionTrn,
    netTaxDeltaTrn: round2(grossRevenueDeltaTrn - lafferErosionTrn + formalizationBonusTrn),
    informalityDeltaPct: round1(clamp(rawInfDelta, -2.5, 2.8)),
    cpiDeltaPp: round2(ivaGenCpi + ivaCanCpi + combCpi + paisCpi + estCpi),
    activityDeltaPts: round2(
      ivaGenAct + ivaCanAct + rebateAct + ganSalAct + ganSocAct + chequeAct + bpAct + combAct + paisAct + estAct + patAct
    ),
    reservesDeltaUsdM: Math.round(rebateUsd + bpUsd),
    socialUnrestDeltaPct: Math.round(ivaCanUnrest + rebateUnrest + ganSalUnrest),
    realWageDeltaPts: round1(ganSalWage + patWage),
  };
}

export interface AuctionLiveMetrics {
  cutOffTnaPct: number;
  cutOffTemPct: number;
  expectedRolloverPct: number;
  futureFinancialCostPctGdp: number;
}

export function computeAuctionLiveMetrics(
  current: MacroSnapshot,
  mp: EconomyMinisterPolicy,
  projectedNext?: MacroSnapshot
): AuctionLiveMetrics {
  const baseTna = current.policyRateTna;
  const cutOffTnaPct = round1(clamp(baseTna + mp.auctionCutOffSpreadPp * 1.45, 18, 220));
  const cutOffTemPct = round2(((1 + cutOffTnaPct / 100) ** (1 / 12) - 1) * 100);
  const expectedRolloverPct = round1(
    projectedNext?.ministerModeState?.lastAuctionRolloverPct ??
      current.ministerModeState?.lastAuctionRolloverPct ??
      100
  );
  const interestTrn = safeFinite(
    projectedNext?.treasuryInterestCostTrn ?? current.treasuryInterestCostTrn,
    0.45
  );
  const inflationRiskCost =
    (mp.boncerSharePct / 100) * Math.max(0, current.monthlyInflation - 3.5) * 0.04 +
    (mp.dollarLinkedSharePct / 100) * Math.max(0, current.fxGap - 20) * 0.012;
  const monthlyNominalGdpTrn = Math.max(45, 58 * (current.activityIndex / 95));
  const futureFinancialCostPctGdp = round2(
    ((interestTrn + Math.max(0, mp.auctionCutOffSpreadPp) * 0.045 + inflationRiskCost) /
      monthlyNominalGdpTrn) *
      100
  );
  return {
    cutOffTnaPct,
    cutOffTemPct,
    expectedRolloverPct,
    futureFinancialCostPctGdp,
  };
}

export function computeRegionalFiscalBoard(
  current: MacroSnapshot,
  mp: EconomyMinisterPolicy
): RegionalFiscalSnapshot[] {
  const adv = normalizeMinisterAdvancedState(current.ministerModeState?.advanced);
  const transfersDelta = (mp.provincialTransfersPct - 100) * 0.14;
  const atnBonus = (mp.atnAllocationBnArs - 120) / 110;
  const worksBonus = mp.governorWorksCompact ? 2.2 : 0;
  const worksTransferDebt = mp.provincialWorksTransfer ? -3.1 : 0;
  const activityAdj = (current.activityIndex - 94) * 0.38;

  const baseOffsets: Record<
    RegionalBlocId,
    { baseRevPct: number; baseRevBn: number; debtBase: number; transferWeight: number }
  > = {
    'norte-grande': { baseRevPct: -4.2, baseRevBn: 410, debtBase: 34, transferWeight: 1.4 },
    'region-centro': { baseRevPct: 1.8, baseRevBn: 780, debtBase: 26, transferWeight: 0.7 },
    patagonia: { baseRevPct: 2.4, baseRevBn: 490, debtBase: 29, transferWeight: 0.8 },
    cuyo: { baseRevPct: 0.6, baseRevBn: 270, debtBase: 31, transferWeight: 0.95 },
    amba: { baseRevPct: -2.1, baseRevBn: 1320, debtBase: 42, transferWeight: 1.15 },
  };

  return REGIONAL_BLOC_LIST.map((spec) => {
    const base = baseOffsets[spec.id];
    const pactSigned = Boolean(adv.regionalPacts.find((p) => p.id === spec.id)?.active);
    const pactBoost = pactSigned ? 2.4 : 0;
    const rawPct =
      base.baseRevPct +
      transfersDelta * base.transferWeight +
      atnBonus * base.transferWeight +
      worksBonus +
      worksTransferDebt +
      activityAdj +
      pactBoost;
    const fiscalBalancePctRev = round1(clamp(rawPct, -18, 12));
    const fiscalBalanceBnArs = Math.round((fiscalBalancePctRev / 100) * base.baseRevBn);
    const debtPressurePct = Math.round(
      clamp(base.debtBase - (pactSigned ? 6 : 0) - Math.min(0, fiscalBalancePctRev) * 1.1, 12, 78)
    );
    const quasiCurrencyRisk: 'bajo' | 'medio' | 'alto' = pactSigned
      ? 'bajo'
      : fiscalBalancePctRev < -5.5
        ? 'alto'
        : fiscalBalancePctRev < -1.5
          ? 'medio'
          : 'bajo';

    return {
      id: spec.id,
      name: spec.name,
      provincesLabel: spec.provincesLabel,
      fiscalBalancePctRev,
      fiscalBalanceBnArs,
      debtPressurePct,
      quasiCurrencyRisk,
      congressVotesBonusPct: spec.congressVotesBonusPct,
      pactSigned,
    };
  });
}

export function computeMinisterCrossImpactPreview(
  current: MacroSnapshot,
  projectedNext: MacroSnapshot,
  policy: PolicyDecision
): MinisterCrossImpactPreview {
  const rawMp = policy.ministerPolicy;
  const mp: EconomyMinisterPolicy = {
    agroRetentionsPct: safeFinite(rawMp?.agroRetentionsPct, 25),
    fxTaxAndTariffsPct: safeFinite(rawMp?.fxTaxAndTariffsPct, 12),
    domesticTaxPressurePct: safeFinite(rawMp?.domesticTaxPressurePct, 100),
    publicWorksPct: safeFinite(rawMp?.publicWorksPct, 100),
    economicSubsidiesPct: safeFinite(rawMp?.economicSubsidiesPct, 100),
    provincialTransfersPct: safeFinite(rawMp?.provincialTransfersPct, 100),
    socialAndPensionsPct: safeFinite(rawMp?.socialAndPensionsPct, 100),
    lecapSharePct: safeFinite(rawMp?.lecapSharePct, 60),
    boncerSharePct: safeFinite(rawMp?.boncerSharePct, 25),
    dollarLinkedSharePct: safeFinite(rawMp?.dollarLinkedSharePct, 15),
    auctionCutOffSpreadPp: safeFinite(rawMp?.auctionCutOffSpreadPp, 0.5),
    atnAllocationBnArs: safeFinite(rawMp?.atnAllocationBnArs, 120),
    governorWorksCompact: Boolean(rawMp?.governorWorksCompact),
    provincialWorksTransfer: Boolean(rawMp?.provincialWorksTransfer),
    differentiatedRetentions: normalizeDifferentiatedRetentions(rawMp?.differentiatedRetentions),
    taxMatrix: normalizeDisaggregatedTaxMatrix(rawMp?.taxMatrix),
    tariffSegments: normalizeTariffSegments(rawMp?.tariffSegments),
    paisTaxCutLevel: normalizeDistortiveTaxCutLevel(rawMp?.paisTaxCutLevel),
    payrollChequeCutLevel: normalizeDistortiveTaxCutLevel(rawMp?.payrollChequeCutLevel),
    fgsMarketSupportMode: normalizeFgsMarketSupportMode(rawMp?.fgsMarketSupportMode),
    tariffSegmentationMode: normalizeTariffSegmentationMode(rawMp?.tariffSegmentationMode),
    legislativeTrack: normalizeLegislativeTrackMode(rawMp?.legislativeTrack),
    wageBargainingMode: normalizeWageBargainingMode(rawMp?.wageBargainingMode),
    competitionPolicyMode: normalizeCompetitionPolicyMode(rawMp?.competitionPolicyMode),
    productiveCreditLineMode: normalizeProductiveCreditLineMode(rawMp?.productiveCreditLineMode),
    pensionMobilityFormula: normalizePensionMobilityFormula(rawMp?.pensionMobilityFormula),
    smvmUpdateMode: normalizeSmvmUpdateMode(rawMp?.smvmUpdateMode),
  };
  const adv = normalizeMinisterAdvancedState(current.ministerModeState?.advanced);
  const nextAdv = normalizeMinisterAdvancedState(projectedNext.ministerModeState?.advanced);
  const tmFx = computeTaxMatrixEffects(current, mp, adv.informalityPct ?? 38.5);

  const monthlyNominalGdpTrn = Math.max(45, 58 * (current.activityIndex / 95));
  const primaryBalanceTrn = round2(-projectedNext.treasuryDeficitTrn);
  const interestCostTrn = safeFinite(
    projectedNext.treasuryInterestCostTrn,
    Math.max(0.22, ((current.capitalMarkets?.countryRiskBps ?? 1200) / 1000) * 0.44)
  );
  const financialBalanceTrn = round2(primaryBalanceTrn - interestCostTrn);
  // Annualized monthly % GDP representation
  const primaryBalancePctGdp = round2((primaryBalanceTrn / monthlyNominalGdpTrn) * 100);
  const financialBalancePctGdp = round2((financialBalanceTrn / monthlyNominalGdpTrn) * 100);

  const inflationDeltaPp = round2(projectedNext.monthlyInflation - current.monthlyInflation);
  const activityDeltaPts = round2(projectedNext.activityIndex - current.activityIndex);
  const nextMState = projectedNext.ministerModeState ?? current.ministerModeState;
  const unrest = nextMState?.socialUnrestPct ?? 30;
  const socialMoodPct = Math.round(clamp(100 - unrest, 0, 100));
  const congressPct = projectedNext.congress?.governingSupportPct ?? current.congress?.governingSupportPct ?? 45;
  const presTrust = nextMState?.presidentialTrustPct ?? 65;
  const governabilityPct = Math.round(clamp(congressPct * 0.52 + presTrust * 0.48, 0, 100));

  // Approximate per-secretariat deltas for live cross-impact breakdown
  const haciendaFiscalTrn = round2(
    (mp.agroRetentionsPct - 25) * 0.032 +
      (mp.fxTaxAndTariffsPct - 12) * 0.028 +
      (mp.domesticTaxPressurePct - 100) * 0.022 +
      tmFx.netTaxDeltaTrn
  );
  const finanzasFiscalTrn = round2(-interestCostTrn - Math.max(0, mp.auctionCutOffSpreadPp) * 0.045);
  const seg = normalizeTariffSegments(mp.tariffSegments);
  const segAvg = seg.n1Pct * 0.35 + seg.n2Pct * 0.2 + seg.n3Pct * 0.25 + seg.industryPct * 0.2;
  const segDelta = segAvg - (90 * 0.35 + 35 * 0.2 + 60 * 0.25 + 80 * 0.2);
  const energiaFiscalTrn = round2(-(mp.economicSubsidiesPct - 100) * 0.014 - (mp.publicWorksPct - 100) * 0.011 + segDelta * 0.011);
  const comercioAct = round2(-(mp.agroRetentionsPct - 25) * 0.014 + (mp.productiveCreditLineMode && mp.productiveCreditLineMode !== 'inactiva' ? 0.45 : 0));
  const trabajoFiscalTrn = round2(-(mp.socialAndPensionsPct - 100) * 0.018);
  const federalFiscalTrn = round2(-(mp.provincialTransfersPct - 100) * 0.008 - (mp.atnAllocationBnArs - 120) / 1000);

  return {
    primaryBalanceTrn,
    financialBalanceTrn,
    primaryBalancePctGdp,
    financialBalancePctGdp,
    projectedInflationPct: round2(projectedNext.monthlyInflation),
    inflationDeltaPp,
    projectedActivityPts: round1(projectedNext.activityIndex),
    activityDeltaPts,
    socialMoodPct,
    governabilityPct,
    informalityPct: round1(nextAdv.informalityPct ?? adv.informalityPct ?? 38.5),
    lafferErosionTrn: tmFx.lafferErosionTrn,
    cammesaDebtTrn: round2(nextAdv.cammesaFloatingDebtTrn ?? adv.cammesaFloatingDebtTrn ?? 0.35),
    secretariatImpacts: [
      {
        id: 'hacienda',
        label: 'Hacienda (ARCA)',
        fiscalDeltaPctGdp: round2((haciendaFiscalTrn / monthlyNominalGdpTrn) * 100),
        cpiDeltaPp: round2(tmFx.cpiDeltaPp + (mp.fxTaxAndTariffsPct - 12) * 0.045),
        activityDeltaPts: round2(tmFx.activityDeltaPts - (mp.domesticTaxPressurePct - 100) * 0.028),
      },
      {
        id: 'finanzas',
        label: 'Finanzas y Deuda',
        fiscalDeltaPctGdp: round2((finanzasFiscalTrn / monthlyNominalGdpTrn) * 100),
        cpiDeltaPp: 0,
        activityDeltaPts: 0,
      },
      {
        id: 'energia',
        label: 'Energía e Infra.',
        fiscalDeltaPctGdp: round2((energiaFiscalTrn / monthlyNominalGdpTrn) * 100),
        cpiDeltaPp: round2(segDelta * 0.018 + (mp.economicSubsidiesPct < 100 ? (100 - mp.economicSubsidiesPct) * 0.018 : 0)),
        activityDeltaPts: round2((mp.publicWorksPct - 100) * 0.012),
      },
      {
        id: 'comercio',
        label: 'Comercio y Agro',
        fiscalDeltaPctGdp: 0,
        cpiDeltaPp: round2(mp.competitionPolicyMode === 'apertura-disciplinadora' ? -0.32 : mp.competitionPolicyMode === 'acuerdos-precios' ? -0.22 : 0),
        activityDeltaPts: comercioAct,
      },
      {
        id: 'trabajo',
        label: 'Trabajo y ANSES',
        fiscalDeltaPctGdp: round2((trabajoFiscalTrn / monthlyNominalGdpTrn) * 100),
        cpiDeltaPp: round2(mp.wageBargainingMode === 'techo-paritario' ? -0.45 : mp.wageBargainingMode === 'paritaria-libre' ? 0.55 : 0),
        activityDeltaPts: round2((mp.socialAndPensionsPct - 100) * 0.022),
      },
      {
        id: 'federal',
        label: 'Provincias y Mundo',
        fiscalDeltaPctGdp: round2((federalFiscalTrn / monthlyNominalGdpTrn) * 100),
        cpiDeltaPp: 0,
        activityDeltaPts: round2((mp.provincialTransfersPct - 100) * 0.005),
      },
    ],
  };
}

// ============================================================================
// 5. Evaluador por Turno de Etapa 10 (Integrado en evaluateEconomyMinisterTurn)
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

  // 1A. Retenciones Diferenciadas (5 complejos, incluyendo Carnes/Lácteos)
  if (mp.differentiatedRetentions) {
    const dr = normalizeDifferentiatedRetentions(mp.differentiatedRetentions);
    const regionalDiff = dr.regionalEconomiesPct - DEFAULT_DIFFERENTIATED_RETENTIONS.regionalEconomiesPct;
    const energyDiff = dr.energyMiningPct - DEFAULT_DIFFERENTIATED_RETENTIONS.energyMiningPct;
    const meatDiff = (dr.meatDairyPct ?? 9) - (DEFAULT_DIFFERENTIATED_RETENTIONS.meatDairyPct ?? 9);
    activityDeltaPts += round2(-regionalDiff * 0.045 - energyDiff * 0.025 - meatDiff * 0.02);
    reservesDeltaUsdM += Math.round(-energyDiff * 16 - regionalDiff * 8 - meatDiff * 10);
    // Lower meat export duties slightly lifts domestic meat price vs higher raises supply locally
    inflationDeltaPp += round2(-meatDiff * 0.015);
  }

  // 1A-bis. Matriz Tributaria Desagregada (8 impuestos ARCA) & Curva de Laffer / Informalidad
  const prevInformality = prevAdv.informalityPct ?? 38.5;
  const tmFx = computeTaxMatrixEffects(current, mp, prevInformality);
  fiscalDeficitDeltaTrn -= tmFx.netTaxDeltaTrn;
  inflationDeltaPp += tmFx.cpiDeltaPp;
  activityDeltaPts += tmFx.activityDeltaPts;
  reservesDeltaUsdM += tmFx.reservesDeltaUsdM;
  socialUnrestDeltaPct += tmFx.socialUnrestDeltaPct;
  realWageDeltaPts += tmFx.realWageDeltaPts;

  const blanqueoCooldownTurns = Math.max(0, (prevAdv.blanqueoCooldownTurns ?? 0) - 1);
  let customsInformalityAdj = 0;
  if (prevAdv.customsAuditActive) {
    reservesDeltaUsdM += 110;
    fiscalDeficitDeltaTrn -= 0.14;
    activityDeltaPts -= 0.12;
    customsInformalityAdj = -0.3;
  }
  const nextInformalityPct = round1(
    clamp(prevInformality + tmFx.informalityDeltaPct + customsInformalityAdj, 18, 62)
  );
  if (tmFx.lafferErosionTrn >= 0.35) {
    notices.push(
      `Curva de Laffer ARCA: la presión tributaria efectiva (${tmFx.effectivePressureIdx}) empuja la informalidad a ${nextInformalityPct.toFixed(1)}% y erosiona -$${tmFx.lafferErosionTrn.toFixed(2)} B/m.`
    );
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

  // 2A. Canjes Voluntarios, Bonos Duales y Curva de Vencimientos 24M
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

  // Roll the 24M debt curve forward by 1 month and inject new auction mix into M+2..M+14
  const prevCurve = normalizeSovereignMaturity24M(prevAdv.sovereignMaturity24M);
  const rolledCurve: SovereignMaturityBucket24M[] = [];
  const maturingM1 = prevCurve[0];
  const rolloverBase = Math.max(0.45, maturingM1.fixedTrn + maturingM1.cerTrn + maturingM1.fxDualTrn);
  for (let i = 1; i < prevCurve.length; i += 1) {
    rolledCurve.push({
      ...prevCurve[i],
      monthOffset: i,
    });
  }
  rolledCurve.push({
    monthOffset: 24,
    fixedTrn: round2(rolloverBase * (mp.lecapSharePct / 100) * 0.45),
    cerTrn: round2(rolloverBase * (mp.boncerSharePct / 100) * 0.55),
    fxDualTrn: round2(rolloverBase * (mp.dollarLinkedSharePct / 100) * 0.65),
  });
  // Distribute short/medium auction placements across M+2..M+9
  const shortInjection = rolloverBase * 0.55;
  for (let idx = 1; idx <= 7; idx += 1) {
    const weight = idx <= 3 ? 0.18 : 0.115;
    rolledCurve[idx] = {
      ...rolledCurve[idx],
      fixedTrn: round2(rolledCurve[idx].fixedTrn + shortInjection * weight * (mp.lecapSharePct / 100)),
      cerTrn: round2(rolledCurve[idx].cerTrn + shortInjection * weight * (mp.boncerSharePct / 100)),
      fxDualTrn: round2(rolledCurve[idx].fxDualTrn + shortInjection * weight * (mp.dollarLinkedSharePct / 100)),
    };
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
  const vacaMuertaConfPrev = prevAdv.vacaMuertaConfidencePct ?? 68;
  const nextRigiProjects: RigiProjectState[] = prevAdv.rigiProjects.map((proj) => {
    const spec = RIGI_PROJECT_CATALOG[proj.id];
    if (proj.status === 'active') {
      reservesDeltaUsdM += spec.monthlyUsdInflowM;
      activityDeltaPts += spec.activityBonusPts;
      fiscalDeficitDeltaTrn -= spec.monthlyFiscalBonusTrn;
      return proj;
    }
    if (proj.status === 'maturing') {
      // High CAMMESA arrears slow energy RIGI maturation slightly
      const energySlowdown = proj.id === 'vaca-muerta' && (prevAdv.cammesaFloatingDebtTrn ?? 0) > 1.4 && current.month % 2 === 0;
      const nextTurns = energySlowdown ? proj.turnsRemaining : Math.max(0, proj.turnsRemaining - 1);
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
      activityDeltaPts += 0.15;
      return { ...proj, turnsRemaining: nextTurns };
    }
    return proj;
  });

  // 3B. Agenda de Desregulación Microeconómica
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

  // 3C. Segmentación Tarifaria (N1/N2/N3/Industria) + Cuenta Corriente CAMMESA / Plan Gas
  const segMode = normalizeTariffSegmentationMode(mp.tariffSegmentationMode);
  const seg = normalizeTariffSegments(mp.tariffSegments);
  const baseWeightedCov = 90 * 0.35 + 35 * 0.2 + 60 * 0.25 + 80 * 0.2; // 64.5
  const currentWeightedCov =
    seg.n1Pct * 0.35 + seg.n2Pct * 0.2 + seg.n3Pct * 0.25 + seg.industryPct * 0.2;
  const segCoverageDiff = currentWeightedCov - baseWeightedCov; // -40..+35

  if (Math.abs(segCoverageDiff) >= 1) {
    fiscalDeficitDeltaTrn -= round2(segCoverageDiff * 0.011);
    inflationDeltaPp += round2(segCoverageDiff * 0.018);
    activityDeltaPts -= round2((seg.industryPct - 80) * 0.012);
    socialUnrestDeltaPct += Math.round((seg.n2Pct - 35) * 0.08 + (seg.n3Pct - 60) * 0.04);
  }

  const subsidyCutIntensity = Math.max(0, (100 - mp.economicSubsidiesPct) / 100);
  if (subsidyCutIntensity > 0.05) {
    if (segMode === 'tarifa-social-focalizada') {
      inflationDeltaPp -= round2(0.35 * subsidyCutIntensity);
      socialUnrestDeltaPct -= Math.round(4 * subsidyCutIntensity);
      realWageDeltaPts += round1(0.6 * subsidyCutIntensity);
      fiscalDeficitDeltaTrn += round2(0.18 * subsidyCutIntensity);
    } else if (segMode === 'topes-consumo-subsidiado') {
      inflationDeltaPp += round2(0.12 * subsidyCutIntensity);
      socialUnrestDeltaPct -= Math.round(1 * subsidyCutIntensity);
      realWageDeltaPts += round1(0.2 * subsidyCutIntensity);
      fiscalDeficitDeltaTrn -= round2(0.08 * subsidyCutIntensity);
    } else if (segMode === 'actualizacion-ipc') {
      inflationDeltaPp += round2(0.28 * subsidyCutIntensity);
      socialUnrestDeltaPct += Math.round(2 * subsidyCutIntensity);
      fiscalDeficitDeltaTrn -= round2(0.18 * subsidyCutIntensity);
    } else {
      // quita-generalizada-acelerada
      inflationDeltaPp += round2(0.55 * subsidyCutIntensity);
      socialUnrestDeltaPct += Math.round(5 * subsidyCutIntensity);
      realWageDeltaPts -= round1(0.75 * subsidyCutIntensity);
      fiscalDeficitDeltaTrn -= round2(0.28 * subsidyCutIntensity);
    }
  }

  // CAMMESA / Plan Gas floating debt: freezing tariffs or slashing subsidies without covering generation gap adds arrears
  const prevCammesaDebt = prevAdv.cammesaFloatingDebtTrn ?? 0.35;
  const tariffShortfall = Math.max(0, (baseWeightedCov - currentWeightedCov) * 0.014);
  const subsidyGap =
    mp.economicSubsidiesPct < 90 && currentWeightedCov < 70
      ? ((90 - mp.economicSubsidiesPct) / 100) * ((70 - currentWeightedCov) / 40) * 0.24
      : 0;
  const cammesaAdd = round2(tariffShortfall + subsidyGap);
  const cammesaNaturalPaydown =
    currentWeightedCov >= 74 && mp.economicSubsidiesPct >= 85 ? 0.09 : 0;
  const nextCammesaDebt = round2(clamp(prevCammesaDebt + cammesaAdd - cammesaNaturalPaydown, 0, 3.8));
  const nextVacaMuertaConf = Math.round(
    clamp(
      vacaMuertaConfPrev +
        (nextCammesaDebt > 0.9 ? -Math.round((nextCammesaDebt - 0.8) * 5) : 2) +
        (prevAdv.energyInfrastructure?.status === 'active' ? 2 : 0),
      10,
      100
    )
  );
  // Seasonal peak (Jan/Feb summer or Jun/Jul/Aug winter -> month % 12)
  const calMonth = ((current.month - 1) % 12) + 1;
  const isPeakSeason = calMonth === 1 || calMonth === 2 || calMonth === 6 || calMonth === 7 || calMonth === 8;
  const nextBlackoutRisk = Math.round(
    clamp(
      10 + nextCammesaDebt * 14 + (isPeakSeason ? 12 : 0) - (prevAdv.energyInfrastructure?.status === 'active' ? 8 : 0),
      2,
      95
    )
  );
  if (nextBlackoutRisk >= 48 && isPeakSeason) {
    activityDeltaPts -= 0.45;
    socialUnrestDeltaPct += 3;
    notices.push(
      `Alerta Energética CAMMESA: deuda flotante ($${nextCammesaDebt.toFixed(2)} B) elevó el riesgo de cortes estacionales a ${nextBlackoutRisk}%.`
    );
  }

  // 4A. Pactos Fiscales con Bloques Regionales (5 regiones incluyendo Cuyo y AMBA)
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

  // Traspaso de Obras a Provincias & Desendeudamiento
  if (mp.provincialWorksTransfer) {
    fiscalDeficitDeltaTrn -= 0.14;
    congressSupportDeltaPct -= 2;
    activityDeltaPts -= 0.12;
  }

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

  // 5B. Secretaría de Trabajo y Previsión: Paritarias, Movilidad Jubilatoria (ANSES) y SMVM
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

  const pensionFormula = normalizePensionMobilityFormula(mp.pensionMobilityFormula);
  if (pensionFormula === 'recaudacion-salarios') {
    fiscalDeficitDeltaTrn -= 0.22;
    socialUnrestDeltaPct += 3;
    realWageDeltaPts -= 0.4;
  } else if (pensionFormula === 'bonos-minima') {
    fiscalDeficitDeltaTrn += 0.18;
    socialUnrestDeltaPct -= 4;
    activityDeltaPts += 0.25;
  }

  const smvmMode = normalizeSmvmUpdateMode(mp.smvmUpdateMode);
  if (smvmMode === 'prudente') {
    inflationDeltaPp -= 0.15;
    socialUnrestDeltaPct += 2;
    realWageDeltaPts -= 0.4;
  } else if (smvmMode === 'recuperacion') {
    inflationDeltaPp += 0.25;
    socialUnrestDeltaPct -= 3;
    realWageDeltaPts += 0.8;
    activityDeltaPts += 0.2;
  }

  // 5C. Secretaría de Comercio, Industria y Agro (Competencia, Crédito Productivo y Comercio Real)
  const compMode = normalizeCompetitionPolicyMode(mp.competitionPolicyMode);
  if (compMode === 'acuerdos-precios') {
    inflationDeltaPp -= 0.22;
    activityDeltaPts -= 0.18;
    socialUnrestDeltaPct -= 2;
  } else if (compMode === 'apertura-disciplinadora') {
    inflationDeltaPp -= 0.32;
    reservesDeltaUsdM -= 95;
    activityDeltaPts -= 0.15;
  }

  const creditLine = normalizeProductiveCreditLineMode(mp.productiveCreditLineMode);
  if (creditLine === 'pyme-bonificada') {
    fiscalDeficitDeltaTrn += 0.16;
    activityDeltaPts += 0.52;
  } else if (creditLine === 'inversion-exportadora') {
    fiscalDeficitDeltaTrn += 0.14;
    activityDeltaPts += 0.38;
    reservesDeltaUsdM += 130;
  }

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

  // Update Sector Stakeholders (UIA, Mesa de Enlace, CGT/CTA)
  const prevStake = normalizeSectorStakeholders(prevAdv.sectorStakeholders);
  const nextStakeholders: SectorStakeholdersState = {
    uiaPct: Math.round(
      clamp(
        prevStake.uiaPct +
          (tradePolicy.antidumpingActive ? 3 : 0) +
          (creditLine === 'pyme-bonificada' ? 3 : 0) +
          (compMode === 'apertura-disciplinadora' ? -4 : compMode === 'acuerdos-precios' ? -2 : 0) +
          (mp.fxTaxAndTariffsPct > 15 ? 2 : mp.fxTaxAndTariffsPct < 6 ? -2 : 0) -
          ((seg.industryPct - 80) * 0.1),
        10,
        100
      )
    ),
    mesaEnlacePct: Math.round(
      clamp(
        prevStake.mesaEnlacePct +
          Math.round((25 - mp.agroRetentionsPct) * 0.25) +
          (exportWindowActiveTurns > 0 ? 3 : 0) +
          (creditLine === 'inversion-exportadora' ? 2 : 0),
        10,
        100
      )
    ),
    cgtPct: Math.round(
      clamp(
        prevStake.cgtPct +
          (wageMode === 'paritaria-libre' ? 4 : wageMode === 'techo-paritario' ? -4 : 0) +
          (pensionFormula === 'bonos-minima' ? 3 : pensionFormula === 'recaudacion-salarios' ? -3 : 0) +
          (smvmMode === 'recuperacion' ? 2 : smvmMode === 'prudente' ? -2 : 0) -
          Math.round(socialUnrestDeltaPct * 0.3),
        10,
        100
      )
    ),
  };

  // 4B. Trámite Parlamentario de Proyectos de Ley & Revisión de DNUs activos
  const newlyPassedLaws: MinisterLegislativeProposalId[] = [];
  const remainingPendingBills: PendingLegislativeBill[] = [];
  for (const bill of prevAdv.pendingBills) {
    const nextTurns = bill.turnsRemaining - 1;
    if (nextTurns <= 0) {
      newlyPassedLaws.push(bill.proposalId);
      const meta = LAW_TRACK_META[bill.proposalId];
      countryRiskDeltaBps += meta.countryRiskDeltaBps - 80;
      credibilityDeltaPts += 5;
      notices.push(
        `¡Ley Sancionada en el Congreso! "${meta.shortLabel}" completó su trámite con plena seguridad jurídica (-80 pb extra).`
      );
    } else {
      remainingPendingBills.push({ ...bill, turnsRemaining: nextTurns });
    }
  }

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

  const nextAdvancedState: MinisterAdvancedState = {
    exportWindowActiveTurns,
    exportWindowPaybackTurns,
    exportWindowCooldownTurns,
    moratoriaTotalCount: prevAdv.moratoriaTotalCount,
    moratoriaCooldownTurns,
    moratoriaStructuralDragTrn: prevAdv.moratoriaStructuralDragTrn,
    informalityPct: nextInformalityPct,
    lafferErosionTrn: tmFx.lafferErosionTrn,
    effectiveTaxPressureIdx: tmFx.effectivePressureIdx,
    blanqueoExecutedCount: prevAdv.blanqueoExecutedCount ?? 0,
    blanqueoCooldownTurns,
    customsAuditActive: prevAdv.customsAuditActive ?? false,
    dualBondSwapBufferTurns,
    dualBondExposurePct: prevAdv.dualBondExposurePct,
    sovereignMaturity24M: rolledCurve,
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
    cammesaFloatingDebtTrn: nextCammesaDebt,
    vacaMuertaConfidencePct: nextVacaMuertaConf,
    seasonalBlackoutRiskPct: nextBlackoutRisk,
    tradePolicy,
    sectorStakeholders: nextStakeholders,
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
