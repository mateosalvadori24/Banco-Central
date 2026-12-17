import type {
  ActiveEnterpriseStrike,
  BoprealMaturityTranche,
  EconomyMinisterPolicy,
  MacroSnapshot,
  PendingProvincialBailoutDilemma,
  PolicyDecision,
  ProvincialBailoutChoice,
  StateEnterpriseId,
  StateEnterpriseRecord,
  StructuralWave3State,
} from '../simulation/types';
import { shiftWave2CongressSupport } from './structuralWave2Engine';

export interface StateEnterpriseSpec {
  id: StateEnterpriseId;
  name: string;
  shortLabel: string;
  initialDeficitTrn: number;
  privatizationProceedsUsdM: number;
  unionName: string;
  minCongressPct: number;
  strikeActivityDragPts: number;
  strikeUnrestPts: number;
  description: string;
}

export const STATE_ENTERPRISE_CATALOG: Record<StateEnterpriseId, StateEnterpriseSpec> = {
  aerolineas: {
    id: 'aerolineas',
    name: 'Aerolíneas Argentinas',
    shortLabel: 'Aerolíneas',
    initialDeficitTrn: 0.05,
    privatizationProceedsUsdM: 800,
    unionName: 'Aeronáuticos (APLA / APA)',
    minCongressPct: 50,
    strikeActivityDragPts: -0.45,
    strikeUnrestPts: 7,
    description: 'Línea aérea de bandera: déficit operativo recurrente y fuerte poder de paro aéreo.',
  },
  aysa: {
    id: 'aysa',
    name: 'AYSA (Agua y Saneamiento)',
    shortLabel: 'AYSA',
    initialDeficitTrn: 0.05,
    privatizationProceedsUsdM: 750,
    unionName: 'Obras Sanitarias (SGBATOS)',
    minCongressPct: 50,
    strikeActivityDragPts: -0.35,
    strikeUnrestPts: 6,
    description: 'Concesión metropolitana de agua y cloacas con tarifas atrasadas.',
  },
  trenes: {
    id: 'trenes',
    name: 'Trenes Argentinos',
    shortLabel: 'Trenes',
    initialDeficitTrn: 0.06,
    privatizationProceedsUsdM: 950,
    unionName: 'Ferroviarios (La Fraternidad / UF)',
    minCongressPct: 52,
    strikeActivityDragPts: -0.55,
    strikeUnrestPts: 9,
    description: 'Red ferroviaria de pasajeros y cargas con alto subsidio salarial y operativo.',
  },
  enarsa: {
    id: 'enarsa',
    name: 'ENARSA (Energía Argentina)',
    shortLabel: 'ENARSA',
    initialDeficitTrn: 0.06,
    privatizationProceedsUsdM: 1500,
    unionName: 'Luz y Fuerza / Energía',
    minCongressPct: 54,
    strikeActivityDragPts: -0.5,
    strikeUnrestPts: 8,
    description: 'Importación de GNL y gasoductos: mayor valor de concesión y peso energético.',
  },
  correo: {
    id: 'correo',
    name: 'Correo Argentino',
    shortLabel: 'Correo',
    initialDeficitTrn: 0.03,
    privatizationProceedsUsdM: 600,
    unionName: 'Telepostales (FOECYT)',
    minCongressPct: 48,
    strikeActivityDragPts: -0.25,
    strikeUnrestPts: 5,
    description: 'Logística postal estatal con estructura sobredimensionada.',
  },
};

export const STATE_ENTERPRISE_LIST: StateEnterpriseSpec[] = [
  STATE_ENTERPRISE_CATALOG.aerolineas,
  STATE_ENTERPRISE_CATALOG.aysa,
  STATE_ENTERPRISE_CATALOG.trenes,
  STATE_ENTERPRISE_CATALOG.enarsa,
  STATE_ENTERPRISE_CATALOG.correo,
];

export const INITIAL_SOE_BASELINE_DEFICIT_TRN = 0.25;

const MAJOR_PROVINCES_NY_LAW = [
  'Provincia de Buenos Aires (PBA)',
  'Córdoba',
  'Santa Fe',
  'Mendoza',
] as const;

function clamp(v: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(v)) return fallback;
  return Math.max(min, Math.min(max, v));
}

function round1(v: number): number {
  return Math.round(v * 10) / 10;
}

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

export function createInitialEnterprises(): StateEnterpriseRecord[] {
  return STATE_ENTERPRISE_LIST.map((spec) => ({
    id: spec.id,
    name: spec.name,
    shortLabel: spec.shortLabel,
    status: 'deficit',
    monthlyDeficitTrn: spec.initialDeficitTrn,
    initialDeficitTrn: spec.initialDeficitTrn,
    sanitizingTurnsDone: 0,
    privatizationProceedsUsdM: spec.privatizationProceedsUsdM,
    unionName: spec.unionName,
    minCongressPct: spec.minCongressPct,
  }));
}

export function computeTotalSoeDeficitTrn(enterprises: StateEnterpriseRecord[]): number {
  return round2(
    enterprises.reduce(
      (sum, e) => sum + (e.status === 'privatized' || e.status === 'balanced' ? 0 : Math.max(0, e.monthlyDeficitTrn)),
      0
    )
  );
}

export function createInitialStructuralWave3(
  snapshot: Partial<MacroSnapshot>
): StructuralWave3State {
  const enterprises = createInitialEnterprises();
  const deficitEmpresasPublicas = computeTotalSoeDeficitTrn(enterprises);
  const creditoPrivadoPBI = round1(
    clamp(
      snapshot.creditoPrivadoPBI ?? snapshot.crowdingOut?.privateCreditPctGdp ?? 10.5,
      3.5,
      32.0,
      10.5
    )
  );
  const officialFx = clamp(snapshot.officialFx ?? 1000, 100, 100000, 1000);
  const fxGap = clamp(snapshot.fxGap ?? 18, 0, 300, 18);
  const itcrm = clamp(snapshot.itcrm ?? 96, 55, 165, 96);
  const defaultPerception = fxGap > 10 || snapshot.exchangeRegime === 'strict-controls' ? 30 : 0;
  const implicitDollarCardFx = Math.round(officialFx * (1 + defaultPerception / 100));
  const initialServicesBalance = Math.round(
    clamp(itcrm < 90 ? -420 - (90 - itcrm) * 22 : -180, -1100, 150, -240)
  );
  const commercialDebtB = round1(
    clamp(
      snapshot.deudaComercialImportadores ?? snapshot.commercialDebtStockUsdB ?? 6.5,
      0,
      45,
      6.5
    )
  );
  const boprealCommittedUsdM = Math.round(clamp(snapshot.boprealLiabilityUsdM ?? 0, 0, 50000, 0));
  const tradeCreditLinesPct = Math.round(clamp(100 - commercialDebtB * 3.6, 25, 100, 76));
  const importedInputCostSurchargePct = round1(
    commercialDebtB > 6 ? clamp((commercialDebtB - 6) * 0.75, 0, 15, 0) : 0
  );
  const act = clamp(snapshot.activityIndex ?? 96, 65, 125, 96);
  const initialSolvency = Math.round(clamp(68 + (act - 95) * 0.8, 46, 86, 66));

  return {
    enterprises,
    deficitEmpresasPublicas,
    totalPrivatizationProceedsUsdM: 0,
    activeEnterpriseStrikes: [],
    lastEnterpriseNotice: null,
    enterprisesAlert: false,

    creditoPrivadoPBI,
    smeCreditSharePct: 44,
    uvaMortgageStockGdpPct: 0.4,
    constructionIndex: round1(clamp(act, 70, 130, 96)),
    uvaDelinquencyPct: 1.4,
    uvaCongressFreezePressurePct: 8,
    crowdingInActive: false,
    uvaMismatchAlert: false,

    servicesAndTourismBalanceUsdM: initialServicesBalance,
    dollarCardPerceptionPct: defaultPerception,
    implicitDollarCardFx,
    perceptionFiscalRevenueTrn: round2(defaultPerception * 0.0045),
    imfPerceptionFrictionScore: defaultPerception >= 30 ? 24 : 0,
    tourismDrainAlert: initialServicesBalance <= -500,

    provincialSolvencyIndex: initialSolvency,
    atRiskProvinceName: MAJOR_PROVINCES_NY_LAW[0],
    pendingProvincialBailout: null,
    lastProvincialContagionBps: 0,
    provincialDefaultsCount: 0,
    provincialBailoutsCount: 0,
    lastProvincialDebtNotice: null,
    provincialDebtAlert: false,

    deudaComercialImportadores: commercialDebtB,
    tradeCreditLinesPct,
    importedInputCostSurchargePct,
    boprealMaturitiesSchedule:
      boprealCommittedUsdM > 0
        ? [
            {
              id: 'bopreal-initial',
              issuedMonth: Math.max(1, snapshot.month ?? 1),
              maturityMonth: Math.max(1, snapshot.month ?? 1) + 24,
              tenorMonths: 24,
              amountUsdM: boprealCommittedUsdM,
            },
          ]
        : [],
    boprealCommittedUsdM,
    boprealLastMaturityPaidUsdM: 0,
    commercialDebtAlert: commercialDebtB >= 12,

    activeAlertsSummary: [],
  };
}

export function normalizeStructuralWave3State(
  raw: Partial<StructuralWave3State> | undefined,
  snapshot: Partial<MacroSnapshot> = {}
): StructuralWave3State {
  const base = createInitialStructuralWave3(snapshot);
  if (!raw) return base;

  const rawEnterprises = Array.isArray(raw.enterprises) ? raw.enterprises : [];
  const enterprises: StateEnterpriseRecord[] = STATE_ENTERPRISE_LIST.map((spec) => {
    const found = rawEnterprises.find((e) => e && e.id === spec.id);
    if (!found) {
      return base.enterprises.find((e) => e.id === spec.id)!;
    }
    const status =
      found.status === 'sanitizing' ||
      found.status === 'balanced' ||
      found.status === 'privatized' ||
      found.status === 'deficit'
        ? found.status
        : 'deficit';
    const monthlyDeficitTrn =
      status === 'privatized' || status === 'balanced'
        ? 0
        : round2(clamp(found.monthlyDeficitTrn ?? spec.initialDeficitTrn, 0, 0.25, spec.initialDeficitTrn));
    return {
      id: spec.id,
      name: spec.name,
      shortLabel: spec.shortLabel,
      status,
      monthlyDeficitTrn,
      initialDeficitTrn: spec.initialDeficitTrn,
      sanitizingTurnsDone: Math.round(clamp(found.sanitizingTurnsDone ?? 0, 0, 5, 0)),
      privatizationProceedsUsdM: spec.privatizationProceedsUsdM,
      unionName: spec.unionName,
      minCongressPct: spec.minCongressPct,
    };
  });

  const deficitEmpresasPublicas = computeTotalSoeDeficitTrn(enterprises);
  const activeEnterpriseStrikes: ActiveEnterpriseStrike[] = Array.isArray(raw.activeEnterpriseStrikes)
    ? raw.activeEnterpriseStrikes
        .filter((s): s is ActiveEnterpriseStrike => Boolean(s && s.enterpriseId && s.turnsRemaining > 0))
        .map((s) => ({
          enterpriseId: s.enterpriseId,
          unionName: s.unionName || STATE_ENTERPRISE_CATALOG[s.enterpriseId]?.unionName || 'Gremio estatal',
          turnsRemaining: Math.round(clamp(s.turnsRemaining, 1, 4, 1)),
          activityDragPts: round2(clamp(s.activityDragPts ?? -0.4, -1.5, 0, -0.4)),
        }))
    : [];

  const boprealMaturitiesSchedule: BoprealMaturityTranche[] = Array.isArray(raw.boprealMaturitiesSchedule)
    ? raw.boprealMaturitiesSchedule
        .filter((t): t is BoprealMaturityTranche => Boolean(t && t.id && Number.isFinite(t.amountUsdM) && t.amountUsdM > 0))
        .map((t) => ({
          id: t.id,
          issuedMonth: Math.round(clamp(t.issuedMonth ?? 1, 1, 200, 1)),
          maturityMonth: Math.round(clamp(t.maturityMonth ?? 25, 2, 240, 25)),
          tenorMonths: t.tenorMonths === 36 ? 36 : 24,
          amountUsdM: Math.round(clamp(t.amountUsdM, 0, 50000, 0)),
        }))
    : base.boprealMaturitiesSchedule;

  const commercialDebtB = round1(
    clamp(
      snapshot.commercialDebtStockUsdB ?? raw.deudaComercialImportadores ?? base.deudaComercialImportadores,
      0,
      45,
      base.deudaComercialImportadores
    )
  );
  const boprealCommittedUsdM = Math.round(
    Math.max(
      snapshot.boprealLiabilityUsdM ?? 0,
      boprealMaturitiesSchedule.reduce((s, t) => s + t.amountUsdM, 0)
    )
  );
  const perceptionPct = Math.round(
    clamp(raw.dollarCardPerceptionPct ?? base.dollarCardPerceptionPct, 0, 60, base.dollarCardPerceptionPct)
  );
  const officialFx = clamp(snapshot.officialFx ?? 1000, 100, 100000, 1000);

  return {
    enterprises,
    deficitEmpresasPublicas,
    totalPrivatizationProceedsUsdM: Math.round(
      clamp(raw.totalPrivatizationProceedsUsdM ?? 0, 0, 20000, 0)
    ),
    activeEnterpriseStrikes,
    lastEnterpriseNotice: raw.lastEnterpriseNotice ?? null,
    enterprisesAlert: Boolean(raw.enterprisesAlert ?? activeEnterpriseStrikes.length > 0),

    creditoPrivadoPBI: round1(
      clamp(raw.creditoPrivadoPBI ?? base.creditoPrivadoPBI, 3.0, 32.0, base.creditoPrivadoPBI)
    ),
    smeCreditSharePct: Math.round(clamp(raw.smeCreditSharePct ?? base.smeCreditSharePct, 20, 75, 44)),
    uvaMortgageStockGdpPct: round2(
      clamp(raw.uvaMortgageStockGdpPct ?? base.uvaMortgageStockGdpPct, 0, 8.0, 0.4)
    ),
    constructionIndex: round1(
      clamp(raw.constructionIndex ?? base.constructionIndex, 60, 145, base.constructionIndex)
    ),
    uvaDelinquencyPct: round1(clamp(raw.uvaDelinquencyPct ?? base.uvaDelinquencyPct, 0.5, 22, 1.4)),
    uvaCongressFreezePressurePct: Math.round(
      clamp(raw.uvaCongressFreezePressurePct ?? base.uvaCongressFreezePressurePct, 0, 100, 8)
    ),
    crowdingInActive: Boolean(raw.crowdingInActive),
    uvaMismatchAlert: Boolean(raw.uvaMismatchAlert),

    servicesAndTourismBalanceUsdM: Math.round(
      clamp(
        raw.servicesAndTourismBalanceUsdM ?? base.servicesAndTourismBalanceUsdM,
        -1600,
        400,
        base.servicesAndTourismBalanceUsdM
      )
    ),
    dollarCardPerceptionPct: perceptionPct,
    implicitDollarCardFx: Math.round(officialFx * (1 + perceptionPct / 100)),
    perceptionFiscalRevenueTrn: round2(
      clamp(raw.perceptionFiscalRevenueTrn ?? perceptionPct * 0.0045, 0, 0.6, perceptionPct * 0.0045)
    ),
    imfPerceptionFrictionScore: Math.round(
      clamp(raw.imfPerceptionFrictionScore ?? base.imfPerceptionFrictionScore, 0, 100, 0)
    ),
    tourismDrainAlert: Boolean(raw.tourismDrainAlert),

    provincialSolvencyIndex: Math.round(
      clamp(raw.provincialSolvencyIndex ?? base.provincialSolvencyIndex, 10, 100, base.provincialSolvencyIndex)
    ),
    atRiskProvinceName: raw.atRiskProvinceName || MAJOR_PROVINCES_NY_LAW[0],
    pendingProvincialBailout: raw.pendingProvincialBailout ?? null,
    lastProvincialContagionBps: Math.round(
      clamp(raw.lastProvincialContagionBps ?? 0, 0, 250, 0)
    ),
    provincialDefaultsCount: Math.round(clamp(raw.provincialDefaultsCount ?? 0, 0, 15, 0)),
    provincialBailoutsCount: Math.round(clamp(raw.provincialBailoutsCount ?? 0, 0, 15, 0)),
    lastProvincialDebtNotice: raw.lastProvincialDebtNotice ?? null,
    provincialDebtAlert: Boolean(raw.provincialDebtAlert ?? Boolean(raw.pendingProvincialBailout)),

    deudaComercialImportadores: commercialDebtB,
    tradeCreditLinesPct: Math.round(
      clamp(raw.tradeCreditLinesPct ?? Math.round(100 - commercialDebtB * 3.6), 20, 100, 76)
    ),
    importedInputCostSurchargePct: round1(
      clamp(
        raw.importedInputCostSurchargePct ?? (commercialDebtB > 6 ? (commercialDebtB - 6) * 0.75 : 0),
        0,
        18,
        0
      )
    ),
    boprealMaturitiesSchedule,
    boprealCommittedUsdM,
    boprealLastMaturityPaidUsdM: Math.round(
      clamp(raw.boprealLastMaturityPaidUsdM ?? 0, 0, 20000, 0)
    ),
    commercialDebtAlert: Boolean(raw.commercialDebtAlert ?? commercialDebtB >= 12),

    activeAlertsSummary: Array.isArray(raw.activeAlertsSummary) ? raw.activeAlertsSummary.slice(0, 6) : [],
  };
}

export interface StructuralWave3TurnInput {
  prev: StructuralWave3State;
  nextMonth: number;
  policy: PolicyDecision;
  ministerPolicy?: EconomyMinisterPolicy;
  monthlyInflation: number;
  prevMonthlyInflation: number;
  policyRateTna: number;
  reserveRequirementPct: number;
  officialFx: number;
  fxGap: number;
  itcrm: number;
  activityIndex: number;
  realWageIndex: number;
  countryRiskBps: number;
  crowdingOutPrivateCreditPctGdp?: number;
  commercialDebtStockUsdB: number;
  boprealLiabilityUsdM: number;
  provincialPensionMode?: 'en-tiempo-y-forma' | 'pisar-giros';
  congressSupportPct: number;
}

export interface StructuralWave3TurnResult {
  nextState: StructuralWave3State;
  inflationDeltaPp: number;
  reservesDeltaUsdM: number;
  activityDeltaPts: number;
  fxGapDeltaPp: number;
  treasuryDeficitDeltaTrn: number;
  countryRiskDeltaBps: number;
  credibilityDeltaPts: number;
  banksDeltaPts: number;
  workersDeltaPts: number;
  presidentialApprovalDeltaPts: number;
  socialUnrestDeltaPts: number;
  congressSupportDeltaPct: number;
  boprealMaturedUsdM: number;
  inflationBreakdownNotes: Array<{ label: string; value: number }>;
  reservesBreakdownNotes: Array<{ label: string; value: number }>;
  activityBreakdownNotes: Array<{ label: string; value: number }>;
}

export function evaluateStructuralWave3Turn(
  input: StructuralWave3TurnInput
): StructuralWave3TurnResult {
  const { prev } = input;

  let inflationDeltaPp = 0;
  let reservesDeltaUsdM = 0;
  let activityDeltaPts = 0;
  let fxGapDeltaPp = 0;
  let treasuryDeficitDeltaTrn = 0;
  let countryRiskDeltaBps = 0;
  let credibilityDeltaPts = 0;
  let banksDeltaPts = 0;
  let workersDeltaPts = 0;
  let presidentialApprovalDeltaPts = 0;
  let socialUnrestDeltaPts = 0;
  let congressSupportDeltaPct = 0;

  const inflationBreakdownNotes: Array<{ label: string; value: number }> = [];
  const reservesBreakdownNotes: Array<{ label: string; value: number }> = [];
  const activityBreakdownNotes: Array<{ label: string; value: number }> = [];
  const activeAlertsSummary: string[] = [];

  // ==========================================================================
  // 1. BALANCE DE EMPRESAS PÚBLICAS, SANEAMIENTO Y PRIVATIZACIONES
  // ==========================================================================
  let sanitizingCount = 0;
  const nextEnterprises: StateEnterpriseRecord[] = prev.enterprises.map((ent) => {
    if (ent.status !== 'sanitizing') return { ...ent };
    sanitizingCount += 1;
    const nextDone = ent.sanitizingTurnsDone + 1;
    if (nextDone >= 3) {
      return {
        ...ent,
        status: 'balanced',
        monthlyDeficitTrn: 0,
        sanitizingTurnsDone: 3,
      };
    }
    const nextDef = round2(Math.max(0, ent.initialDeficitTrn * (1 - nextDone * 0.35)));
    return {
      ...ent,
      monthlyDeficitTrn: nextDef,
      sanitizingTurnsDone: nextDone,
    };
  });

  const nextSoeDeficit = computeTotalSoeDeficitTrn(nextEnterprises);
  // Fiscal saving relative to the baseline 0.25B already embedded in baseline Treasury budget
  const soeFiscalSavingTrn = round2(INITIAL_SOE_BASELINE_DEFICIT_TRN - nextSoeDeficit);
  if (soeFiscalSavingTrn > 0) {
    treasuryDeficitDeltaTrn -= soeFiscalSavingTrn;
  }
  if (sanitizingCount > 0) {
    // Moderate union tension while bringing SOE tariffs & payroll to equilibrium
    socialUnrestDeltaPts += Math.min(4, sanitizingCount * 2);
    workersDeltaPts -= Math.min(2, sanitizingCount);
  }

  // Advance active sector strikes from privatizations
  const nextStrikes: ActiveEnterpriseStrike[] = [];
  let strikeDragTotal = 0;
  for (const st of prev.activeEnterpriseStrikes) {
    strikeDragTotal += st.activityDragPts;
    if (st.turnsRemaining > 1) {
      nextStrikes.push({ ...st, turnsRemaining: st.turnsRemaining - 1 });
    }
  }
  if (strikeDragTotal < 0) {
    activityDeltaPts += round2(strikeDragTotal);
    socialUnrestDeltaPts += 3;
    activityBreakdownNotes.push({
      label: `Paro sectorial empresas públicas (${prev.activeEnterpriseStrikes.map((s) => s.unionName.split(' ')[0]).join(', ')})`,
      value: round2(strikeDragTotal),
    });
  }

  const enterprisesAlert = nextStrikes.length > 0;
  if (enterprisesAlert) {
    activeAlertsSummary.push(
      `Huelga en empresas públicas (${nextStrikes.map((s) => s.unionName).join(' · ')}): ${strikeDragTotal.toFixed(2)} pts actividad.`
    );
  }

  // ==========================================================================
  // 2. MERCADO DE CRÉDITO PRIVADO (CROWDING IN) Y PRÉSTAMOS HIPOTECARIOS UVA
  // ==========================================================================
  const basePrivateCredit = input.crowdingOutPrivateCreditPctGdp ?? prev.creditoPrivadoPBI;
  const crowdingInConditions =
    input.policyRateTna <= 58 &&
    input.countryRiskBps <= 1250 &&
    input.reserveRequirementPct <= 32 &&
    input.monthlyInflation <= 5.0 &&
    !input.policy.cepoLayers?.importQuotas;

  let nextCreditoPrivadoPBI = basePrivateCredit;
  let nextUvaStockGdp = prev.uvaMortgageStockGdpPct;
  let nextSmeShare = prev.smeCreditSharePct;
  let nextConstruction = prev.constructionIndex;
  let nextUvaDelinquency = prev.uvaDelinquencyPct;
  let nextUvaFreezePressure = prev.uvaCongressFreezePressurePct;

  if (crowdingInConditions) {
    const rateBoost = clamp((58 - input.policyRateTna) * 0.025, 0.2, 0.9, 0.35);
    const riskBoost = clamp((1250 - input.countryRiskBps) * 0.0007, 0.1, 0.55, 0.2);
    const creditGain = round2(rateBoost + riskBoost);
    nextCreditoPrivadoPBI = round1(clamp(basePrivateCredit + creditGain, 3.5, 32.0, basePrivateCredit));
    nextUvaStockGdp = round2(clamp(prev.uvaMortgageStockGdpPct + 0.25 + creditGain * 0.28, 0, 7.5, prev.uvaMortgageStockGdpPct));
    nextSmeShare = Math.round(clamp(prev.smeCreditSharePct + 1, 30, 72, prev.smeCreditSharePct));
    nextConstruction = round1(clamp(prev.constructionIndex + 1.4 + creditGain * 1.2, 65, 145, prev.constructionIndex));

    const actLift = round2(clamp(0.3 + creditGain * 0.5, 0.3, 1.0, 0.45));
    activityDeltaPts += actLift;
    presidentialApprovalDeltaPts += nextUvaStockGdp >= 1.2 ? 2 : 1;
    activityBreakdownNotes.push({
      label: `Crowding-in crédito PyME e hipotecario UVA (${nextCreditoPrivadoPBI.toFixed(1)}% PBI)`,
      value: actLift,
    });
  } else {
    // High rates or high country risk cool construction & stall new UVA origination
    if (input.policyRateTna >= 75 || input.countryRiskBps >= 1700) {
      nextConstruction = round1(clamp(prev.constructionIndex - 1.1, 62, 145, prev.constructionIndex));
    }
  }

  // UVA Mismatch Risk: inflation rebound + real wage erosion after mortgage expansion
  const inflationJumpPp = round2(input.monthlyInflation - input.prevMonthlyInflation);
  const uvaMismatchTriggered =
    nextUvaStockGdp >= 1.0 &&
    (input.monthlyInflation >= 5.5 || inflationJumpPp >= 1.8) &&
    (input.realWageIndex < 94 || input.monthlyInflation >= 6.8);

  if (uvaMismatchTriggered) {
    const stressFactor = clamp(
      (input.monthlyInflation - 4.5) * 0.45 + Math.max(0, 95 - input.realWageIndex) * 0.14,
      1.2,
      4.5,
      2.0
    );
    nextUvaDelinquency = round1(clamp(prev.uvaDelinquencyPct + stressFactor, 1.0, 18.0, prev.uvaDelinquencyPct));
    nextUvaFreezePressure = Math.round(
      clamp(prev.uvaCongressFreezePressurePct + 18 + stressFactor * 4.5, 0, 100, prev.uvaCongressFreezePressurePct)
    );
    if (nextUvaFreezePressure >= 50) {
      const bankHit = -Math.round(clamp(4 + (nextUvaFreezePressure - 50) * 0.14, 4, 11, 6));
      const riskHit = Math.round(clamp(35 + (nextUvaFreezePressure - 50) * 1.1, 35, 90, 50));
      banksDeltaPts += bankHit;
      countryRiskDeltaBps += riskHit;
      socialUnrestDeltaPts += 3;
    }
  } else {
    nextUvaDelinquency = round1(Math.max(1.2, prev.uvaDelinquencyPct - 0.35));
    nextUvaFreezePressure = Math.round(Math.max(5, prev.uvaCongressFreezePressurePct - 6));
  }

  const uvaMismatchAlert = uvaMismatchTriggered || nextUvaFreezePressure >= 55;
  if (uvaMismatchAlert) {
    activeAlertsSummary.push(
      `Descalce hipotecario UVA (mora ${nextUvaDelinquency.toFixed(1)}% · presión Congreso ${nextUvaFreezePressure}%): amenaza congelamiento de cuotas y solvencia bancaria.`
    );
  }

  // ==========================================================================
  // 3. CUENTA SERVICIOS, TURISMO EMISIVO Y PERCEPCIONES CAMBIARIAS (0% - 60%)
  // ==========================================================================
  const activePerceptionPct = Math.round(
    clamp(
      input.ministerPolicy?.dollarCardPerceptionPct ??
        input.policy.dollarCardPerceptionPct ??
        prev.dollarCardPerceptionPct,
      0,
      60,
      prev.dollarCardPerceptionPct
    )
  );
  const implicitDollarCardFx = Math.round(input.officialFx * (1 + activePerceptionPct / 100));

  // Underlying outbound tourism / card / freight pressure driven by ITCRM appreciation & low FX gap
  const appreciationPressureUsdM =
    input.itcrm < 90 ? Math.round((90 - input.itcrm) * 28 + 180) : input.itcrm < 98 ? Math.round((98 - input.itcrm) * 14) : 0;
  const lowGapDemandUsdM =
    input.fxGap < 18 && activePerceptionPct < 20 ? Math.round((18 - input.fxGap) * 10) : 0;
  const perceptionDampeningUsdM = Math.round(activePerceptionPct * 6.8);
  const baseFreightAndTechDrainUsdM = 160;
  const rawServicesBalanceUsdM = Math.round(
    clamp(
      -(baseFreightAndTechDrainUsdM + appreciationPressureUsdM + lowGapDemandUsdM) + perceptionDampeningUsdM,
      -1350,
      220,
      -240
    )
  );

  // Net reserves delta relative to a neutral -$240M baseline so standard calm turns don't distort legacy tests
  const servicesReservesImpactUsdM =
    rawServicesBalanceUsdM < -360
      ? Math.round((rawServicesBalanceUsdM + 360) * 0.55)
      : activePerceptionPct >= 35 && rawServicesBalanceUsdM > -220
        ? Math.round((rawServicesBalanceUsdM + 220) * 0.35)
        : 0;
  if (servicesReservesImpactUsdM !== 0) {
    reservesDeltaUsdM += servicesReservesImpactUsdM;
    reservesBreakdownNotes.push({
      label:
        servicesReservesImpactUsdM < 0
          ? `Turismo emisivo y servicios (ITCRM ${input.itcrm.toFixed(0)} · Dólar Tarjeta ${activePerceptionPct}%)`
          : `Contención turismo emisivo (Percepciones ${activePerceptionPct}%)`,
      value: servicesReservesImpactUsdM,
    });
  }

  // ARCA fiscal revenue from perceptions (relative to default 30% baseline only when actively raised, or explicit delta)
  const perceptionFiscalRevenueTrn = round2(activePerceptionPct * 0.0045);
  const perceptionDeltaFromNeutral = activePerceptionPct - prev.dollarCardPerceptionPct;
  if (activePerceptionPct > 30) {
    treasuryDeficitDeltaTrn -= round2((activePerceptionPct - 30) * 0.005);
  } else if (activePerceptionPct < 20 && prev.dollarCardPerceptionPct >= 25) {
    // Eliminating perceptions reduces ARCA tax collection slightly but removes FX distortion
    treasuryDeficitDeltaTrn += round2((25 - activePerceptionPct) * 0.003);
  }

  // High perceptions (>= 35%) create implicit FX split & IMF / rating agency friction
  let nextImfFriction = 0;
  if (activePerceptionPct >= 35) {
    nextImfFriction = Math.round(clamp((activePerceptionPct - 25) * 2.2, 20, 85, 35));
    const extraSplitBp = Math.round(clamp((activePerceptionPct - 30) * 1.4, 12, 48, 20));
    countryRiskDeltaBps += extraSplitBp;
    fxGapDeltaPp += round2(clamp((activePerceptionPct - 30) * 0.04, 0.2, 1.3, 0.4));
    if (perceptionDeltaFromNeutral > 0) {
      credibilityDeltaPts -= 1;
    }
  } else if (activePerceptionPct <= 10) {
    nextImfFriction = 0;
    if (prev.dollarCardPerceptionPct >= 30) {
      credibilityDeltaPts += 1;
      countryRiskDeltaBps -= 12;
    }
  } else {
    nextImfFriction = Math.round(activePerceptionPct * 0.65);
  }

  const tourismDrainAlert = rawServicesBalanceUsdM <= -500 || nextImfFriction >= 60;
  if (tourismDrainAlert) {
    activeAlertsSummary.push(
      rawServicesBalanceUsdM <= -500
        ? `Cuenta Servicios y Turismo: drenaje de ${rawServicesBalanceUsdM}M USD/mes (ITCRM ${input.itcrm.toFixed(0)} · Percepción ${activePerceptionPct}%).`
        : `Percepciones cambiarias (${activePerceptionPct}%): fricción con FMI y calificadoras por desdoblamiento implícito.`
    );
  }

  // ==========================================================================
  // 4. DEUDA PROVINCIAL BAJO LEY NY Y EFECTO CONTAGIO SOBERANO
  // ==========================================================================
  const provTransfersPct = input.ministerPolicy?.provincialTransfersPct ?? 85;
  const atnAllocationBn = input.ministerPolicy?.atnAllocationBnArs ?? 120;
  const pensionPinned = input.provincialPensionMode === 'pisar-giros';

  let solvencyDelta = 0;
  if (input.activityIndex < 94) {
    // Recession reduces coparticipación tax pool
    solvencyDelta -= Math.round(clamp((94 - input.activityIndex) * 1.6, 2, 14, 5));
  } else if (input.activityIndex >= 99) {
    solvencyDelta += 3;
  }
  if (provTransfersPct < 60) {
    solvencyDelta -= Math.round(clamp((60 - provTransfersPct) * 0.25, 3, 12, 5));
  } else if (provTransfersPct >= 95) {
    solvencyDelta += 2;
  }
  if (atnAllocationBn < 50) {
    solvencyDelta -= 3;
  }
  if (pensionPinned) {
    solvencyDelta -= 4;
  }

  // If a prior bailout dilemma went unresolved at turn execution, default occurs automatically with contagion
  let nextPendingBailout: PendingProvincialBailoutDilemma | null = prev.pendingProvincialBailout;
  let lastProvincialContagionBps = 0;
  let provincialDefaultsCount = prev.provincialDefaultsCount;
  let lastProvincialDebtNotice = prev.lastProvincialDebtNotice;

  if (prev.pendingProvincialBailout) {
    const contagion = prev.pendingProvincialBailout.contagionRiskBps;
    countryRiskDeltaBps += contagion;
    credibilityDeltaPts -= 3;
    congressSupportDeltaPct -= 3;
    lastProvincialContagionBps = contagion;
    provincialDefaultsCount += 1;
    lastProvincialDebtNotice = `Default provincial Ley NY en ${prev.pendingProvincialBailout.provinceName} (sin salvataje): contagio soberano +${contagion} pb en Riesgo País.`;
    nextPendingBailout = null;
    solvencyDelta += 10; // post-restructuring reset
  }

  const nextProvincialSolvency = Math.round(
    clamp(prev.provincialSolvencyIndex + solvencyDelta, 12, 100, prev.provincialSolvencyIndex)
  );
  const nextProvinceName =
    MAJOR_PROVINCES_NY_LAW[(input.nextMonth + provincialDefaultsCount) % MAJOR_PROVINCES_NY_LAW.length];

  if (!nextPendingBailout && nextProvincialSolvency <= 42) {
    const contagionRiskBps = Math.round(
      clamp(65 + (42 - nextProvincialSolvency) * 2.2 + (input.countryRiskBps > 1300 ? 15 : 0), 60, 120, 85)
    );
    nextPendingBailout = {
      provinceName: nextProvinceName,
      debtDueUsdM: nextProvinceName.includes('Buenos Aires') ? 680 : 340,
      contagionRiskBps,
      bailoutFiscalCostTrn: 0.35,
      triggeredMonth: input.nextMonth,
      reason:
        input.activityIndex < 94
          ? 'Caída de coparticipación por recesión y vencimiento de cupón bajo Ley NY.'
          : 'Recorte severo de transferencias discrecionales frente a vencimiento bajo Ley NY.',
    };
  }

  const provincialDebtAlert = Boolean(nextPendingBailout) || nextProvincialSolvency <= 48;
  if (provincialDebtAlert) {
    activeAlertsSummary.push(
      nextPendingBailout
        ? `Riesgo de default Ley NY en ${nextPendingBailout.provinceName}: decidir salvataje ($${nextPendingBailout.bailoutFiscalCostTrn.toFixed(2)}B) o contagio +${nextPendingBailout.contagionRiskBps} pb.`
        : `Solvencia provincial deteriorada (${nextProvincialSolvency}/100): riesgo creciente de tensión en deuda externa provincial.`
    );
  }

  // ==========================================================================
  // 5. STOCK DE DEUDA COMERCIAL IMPORTADORA Y VENCIMIENTOS BOPREAL (24-36M)
  // ==========================================================================
  const commercialDebtB = round1(clamp(input.commercialDebtStockUsdB, 0, 45, prev.deudaComercialImportadores));
  const tradeCreditLinesPct = Math.round(clamp(100 - commercialDebtB * 3.6, 20, 100, 75));
  const importedInputCostSurchargePct = round1(
    commercialDebtB > 6 ? clamp((commercialDebtB - 6) * 0.78, 0, 16, 0) : 0
  );

  // High commercial debt (> USD 10B) raises imported input cost & drags industrial/trade activity
  if (commercialDebtB > 10) {
    const extraIpc = round2(clamp((commercialDebtB - 10) * 0.045, 0.12, 0.65, 0.2));
    const extraActDrag = -round2(clamp((commercialDebtB - 10) * 0.035, 0.1, 0.45, 0.15));
    inflationDeltaPp += extraIpc;
    activityDeltaPts += extraActDrag;
    inflationBreakdownNotes.push({
      label: `Deuda comercial importadores (USD ${commercialDebtB.toFixed(1)}B · sobrecosto insumos)`,
      value: extraIpc,
    });
    activityBreakdownNotes.push({
      label: `Restricción crédito comercial externo (${tradeCreditLinesPct}% líneas)`,
      value: extraActDrag,
    });
  }

  // Check maturing 24-36M BOPREAL tranches
  let boprealMaturedUsdM = 0;
  const survivingTranches: BoprealMaturityTranche[] = [];
  for (const tr of prev.boprealMaturitiesSchedule) {
    if (input.nextMonth >= tr.maturityMonth) {
      boprealMaturedUsdM += tr.amountUsdM;
    } else {
      survivingTranches.push(tr);
    }
  }
  if (boprealMaturedUsdM > 0) {
    reservesDeltaUsdM -= boprealMaturedUsdM;
    reservesBreakdownNotes.push({
      label: `Vencimiento BOPREAL (24–36M)`,
      value: -boprealMaturedUsdM,
    });
  }
  const nextBoprealCommittedUsdM = Math.max(
    0,
    Math.round(
      Math.max(
        input.boprealLiabilityUsdM - boprealMaturedUsdM,
        survivingTranches.reduce((s, t) => s + t.amountUsdM, 0)
      )
    )
  );

  const commercialDebtAlert = commercialDebtB >= 12 || boprealMaturedUsdM > 0;
  if (commercialDebtAlert) {
    activeAlertsSummary.push(
      boprealMaturedUsdM > 0
        ? `Vencimiento BOPREAL pagado (-USD ${boprealMaturedUsdM}M de reservas netas).`
        : `Deuda comercial importadora elevada (USD ${commercialDebtB.toFixed(1)}B): líneas externas en ${tradeCreditLinesPct}% y sobrecosto +${importedInputCostSurchargePct.toFixed(1)}%.`
    );
  }

  return {
    nextState: {
      enterprises: nextEnterprises,
      deficitEmpresasPublicas: nextSoeDeficit,
      totalPrivatizationProceedsUsdM: prev.totalPrivatizationProceedsUsdM,
      activeEnterpriseStrikes: nextStrikes,
      lastEnterpriseNotice: prev.lastEnterpriseNotice,
      enterprisesAlert,

      creditoPrivadoPBI: nextCreditoPrivadoPBI,
      smeCreditSharePct: nextSmeShare,
      uvaMortgageStockGdpPct: nextUvaStockGdp,
      constructionIndex: nextConstruction,
      uvaDelinquencyPct: nextUvaDelinquency,
      uvaCongressFreezePressurePct: nextUvaFreezePressure,
      crowdingInActive: crowdingInConditions,
      uvaMismatchAlert,

      servicesAndTourismBalanceUsdM: rawServicesBalanceUsdM,
      dollarCardPerceptionPct: activePerceptionPct,
      implicitDollarCardFx,
      perceptionFiscalRevenueTrn,
      imfPerceptionFrictionScore: nextImfFriction,
      tourismDrainAlert,

      provincialSolvencyIndex: nextProvincialSolvency,
      atRiskProvinceName: nextPendingBailout?.provinceName ?? nextProvinceName,
      pendingProvincialBailout: nextPendingBailout,
      lastProvincialContagionBps,
      provincialDefaultsCount,
      provincialBailoutsCount: prev.provincialBailoutsCount,
      lastProvincialDebtNotice,
      provincialDebtAlert,

      deudaComercialImportadores: commercialDebtB,
      tradeCreditLinesPct,
      importedInputCostSurchargePct,
      boprealMaturitiesSchedule: survivingTranches,
      boprealCommittedUsdM: nextBoprealCommittedUsdM,
      boprealLastMaturityPaidUsdM: boprealMaturedUsdM,
      commercialDebtAlert,

      activeAlertsSummary,
    },
    inflationDeltaPp: round2(inflationDeltaPp),
    reservesDeltaUsdM: Math.round(reservesDeltaUsdM),
    activityDeltaPts: round2(activityDeltaPts),
    fxGapDeltaPp: round2(fxGapDeltaPp),
    treasuryDeficitDeltaTrn: round2(treasuryDeficitDeltaTrn),
    countryRiskDeltaBps: Math.round(countryRiskDeltaBps),
    credibilityDeltaPts: Math.round(credibilityDeltaPts),
    banksDeltaPts: Math.round(banksDeltaPts),
    workersDeltaPts: Math.round(workersDeltaPts),
    presidentialApprovalDeltaPts: Math.round(presidentialApprovalDeltaPts),
    socialUnrestDeltaPts: Math.round(socialUnrestDeltaPts),
    congressSupportDeltaPct: Math.round(congressSupportDeltaPct),
    boprealMaturedUsdM: Math.round(boprealMaturedUsdM),
    inflationBreakdownNotes,
    reservesBreakdownNotes,
    activityBreakdownNotes,
  };
}

/**
 * Minister action (Hacienda / Leyes): start gradual operational sanitization & equilibrium tariffs
 * on a state-owned enterprise (reduces deficit over 3 turns with moderate union conflict).
 */
export function sanitizeStateEnterprise(
  snapshot: MacroSnapshot,
  enterpriseId: StateEnterpriseId
): { updatedSnapshot: MacroSnapshot; executed: boolean; notice: string } {
  const prev = normalizeStructuralWave3State(snapshot.structuralWave3, snapshot);
  const spec = STATE_ENTERPRISE_CATALOG[enterpriseId];
  const currentEnt = prev.enterprises.find((e) => e.id === enterpriseId);
  if (!spec || !currentEnt) {
    return { updatedSnapshot: snapshot, executed: false, notice: 'Empresa estatal no encontrada.' };
  }
  if (currentEnt.status !== 'deficit') {
    return {
      updatedSnapshot: snapshot,
      executed: false,
      notice: `${spec.name} ya se encuentra en estado "${currentEnt.status}".`,
    };
  }

  const nextEnterprises = prev.enterprises.map((e) =>
    e.id === enterpriseId
      ? {
          ...e,
          status: 'sanitizing' as const,
          sanitizingTurnsDone: 1,
          monthlyDeficitTrn: round2(Math.max(0, e.initialDeficitTrn * 0.65)),
        }
      : e
  );
  const nextDeficit = computeTotalSoeDeficitTrn(nextEnterprises);
  const immediateSaving = round2(prev.deficitEmpresasPublicas - nextDeficit);
  const nextTreasuryDeficit = round2(
    clamp(snapshot.treasuryDeficitTrn - immediateSaving, -8, 15, snapshot.treasuryDeficitTrn)
  );
  const notice = `Plan de Saneamiento y Tarifas de Equilibrio iniciado en ${spec.name}: déficit operativo reducido a -$${nextDeficit.toFixed(2)} B/mes (conflicto gremial moderado con ${spec.unionName}).`;

  const updatedWave3: StructuralWave3State = {
    ...prev,
    enterprises: nextEnterprises,
    deficitEmpresasPublicas: nextDeficit,
    lastEnterpriseNotice: notice,
  };

  return {
    executed: true,
    notice,
    updatedSnapshot: {
      ...snapshot,
      treasuryDeficitTrn: nextTreasuryDeficit,
      politicalTension: Math.round(clamp(snapshot.politicalTension + 2, 0, 100, snapshot.politicalTension)),
      ministerModeState: snapshot.ministerModeState
        ? {
            ...snapshot.ministerModeState,
            socialUnrestPct: Math.round(
              clamp(snapshot.ministerModeState.socialUnrestPct + 3, 0, 100, snapshot.ministerModeState.socialUnrestPct)
            ),
            lastLegislativeNotice: notice,
          }
        : snapshot.ministerModeState,
      structuralWave3: updatedWave3,
      deficitEmpresasPublicas: nextDeficit,
    },
  };
}

/**
 * Minister action (Leyes y Federalismo / Hacienda): submit privatization/concession bill to Congress.
 * Requires Congressional majority (including +10% hurdle if Wave 2 Senate blockade is active).
 * On approval: extraordinary USD inflow (+USD 600M..1.500M), permanent zero deficit, -25 pb Country Risk,
 * and launches a 2-turn sector-specific union strike (Aeronáuticos, Ferroviarios, Luz y Fuerza, etc.).
 */
export function privatizeStateEnterprise(
  snapshot: MacroSnapshot,
  enterpriseId: StateEnterpriseId
): { updatedSnapshot: MacroSnapshot; executed: boolean; notice: string } {
  const prev = normalizeStructuralWave3State(snapshot.structuralWave3, snapshot);
  const spec = STATE_ENTERPRISE_CATALOG[enterpriseId];
  const currentEnt = prev.enterprises.find((e) => e.id === enterpriseId);
  if (!spec || !currentEnt) {
    return { updatedSnapshot: snapshot, executed: false, notice: 'Empresa estatal no encontrada.' };
  }
  if (currentEnt.status === 'privatized') {
    return {
      updatedSnapshot: snapshot,
      executed: false,
      notice: `${spec.name} ya fue privatizada / concesionada previamente.`,
    };
  }

  const senateBlockadePenalty = snapshot.structuralWave2?.senateFederalBlockadeActive ? 10 : 0;
  const requiredSupport = spec.minCongressPct + senateBlockadePenalty;
  const currentSupport = snapshot.congress?.governingSupportPct ?? 45;

  if (currentSupport < requiredSupport) {
    const notice = `Congreso rechazó la Ley de Privatización de ${spec.name}: apoyo actual ${currentSupport}% < umbral requerido ${requiredSupport}%${senateBlockadePenalty > 0 ? ' (incluye +10% por bloqueo federal en el Senado)' : ''}. Negociá gobernadores/bloques antes de reintentar.`;
    return {
      executed: false,
      notice,
      updatedSnapshot: {
        ...snapshot,
        ministerModeState: snapshot.ministerModeState
          ? { ...snapshot.ministerModeState, lastLegislativeNotice: notice }
          : snapshot.ministerModeState,
        structuralWave3: {
          ...prev,
          lastEnterpriseNotice: notice,
        },
      },
    };
  }

  const nextEnterprises = prev.enterprises.map((e) =>
    e.id === enterpriseId
      ? { ...e, status: 'privatized' as const, monthlyDeficitTrn: 0, sanitizingTurnsDone: 3 }
      : e
  );
  const nextDeficit = computeTotalSoeDeficitTrn(nextEnterprises);
  const eliminatedDeficit = round2(prev.deficitEmpresasPublicas - nextDeficit);
  const nextTreasuryDeficit = round2(
    clamp(snapshot.treasuryDeficitTrn - eliminatedDeficit, -8, 15, snapshot.treasuryDeficitTrn)
  );
  const nextNetReserves = Math.round(
    clamp(snapshot.netReservesUsdM + spec.privatizationProceedsUsdM, -25000, 120000, snapshot.netReservesUsdM)
  );
  const nextCountryRisk = snapshot.capitalMarkets
    ? Math.round(
        clamp(snapshot.capitalMarkets.countryRiskBps - 25, 220, 4800, snapshot.capitalMarkets.countryRiskBps)
      )
    : undefined;
  const nextCongress = shiftWave2CongressSupport(snapshot.congress, -3);

  const newStrike: ActiveEnterpriseStrike = {
    enterpriseId,
    unionName: spec.unionName,
    turnsRemaining: 2,
    activityDragPts: spec.strikeActivityDragPts,
  };
  const nextStrikes = [
    ...prev.activeEnterpriseStrikes.filter((s) => s.enterpriseId !== enterpriseId),
    newStrike,
  ];
  const notice = `Ley de Privatización / Concesión aprobada para ${spec.name}: ingreso extraordinario +USD ${spec.privatizationProceedsUsdM}M, déficit operativo eliminado (-$${eliminatedDeficit.toFixed(2)} B/mes) y -25 pb RP. Alerta: paro activo de ${spec.unionName} (2 turnos).`;

  const updatedWave3: StructuralWave3State = {
    ...prev,
    enterprises: nextEnterprises,
    deficitEmpresasPublicas: nextDeficit,
    totalPrivatizationProceedsUsdM: prev.totalPrivatizationProceedsUsdM + spec.privatizationProceedsUsdM,
    activeEnterpriseStrikes: nextStrikes,
    lastEnterpriseNotice: notice,
    enterprisesAlert: true,
  };

  return {
    executed: true,
    notice,
    updatedSnapshot: {
      ...snapshot,
      netReservesUsdM: nextNetReserves,
      treasuryDeficitTrn: nextTreasuryDeficit,
      credibility: Math.round(clamp(snapshot.credibility + 2, 0, 100, snapshot.credibility)),
      politicalTension: Math.round(clamp(snapshot.politicalTension + 5, 0, 100, snapshot.politicalTension)),
      capitalMarkets: snapshot.capitalMarkets
        ? {
            ...snapshot.capitalMarkets,
            countryRiskBps: nextCountryRisk ?? snapshot.capitalMarkets.countryRiskBps,
          }
        : snapshot.capitalMarkets,
      congress: nextCongress,
      ministerModeState: snapshot.ministerModeState
        ? {
            ...snapshot.ministerModeState,
            socialUnrestPct: Math.round(
              clamp(
                snapshot.ministerModeState.socialUnrestPct + spec.strikeUnrestPts,
                0,
                100,
                snapshot.ministerModeState.socialUnrestPct
              )
            ),
            lastLegislativeNotice: notice,
          }
        : snapshot.ministerModeState,
      structuralWave3: updatedWave3,
      deficitEmpresasPublicas: nextDeficit,
    },
  };
}

/**
 * Minister action (Leyes y Federalismo): resolve an active NY-Law provincial default dilemma.
 * - 'bailout-advance': Treasury advance / debt authorization (+$0.35B deficit, avoids contagion, +3% Congress).
 * - 'no-bailout': Preserves fiscal target, triggers sovereign Country Risk contagion (+60..+120 bps).
 */
export function resolveProvincialDebtDilemma(
  snapshot: MacroSnapshot,
  choice: ProvincialBailoutChoice
): { updatedSnapshot: MacroSnapshot; resolved: boolean; notice: string } {
  const prev = normalizeStructuralWave3State(snapshot.structuralWave3, snapshot);
  const dilemma = prev.pendingProvincialBailout;
  if (!dilemma) {
    return {
      updatedSnapshot: snapshot,
      resolved: false,
      notice: 'No hay ningún vencimiento provincial Ley NY en riesgo inmediato de default.',
    };
  }

  if (choice === 'bailout-advance') {
    const nextDeficit = round2(
      clamp(snapshot.treasuryDeficitTrn + dilemma.bailoutFiscalCostTrn, -8, 15, snapshot.treasuryDeficitTrn)
    );
    const nextSolvency = Math.round(clamp(prev.provincialSolvencyIndex + 22, 10, 100, 62));
    const nextCongress = shiftWave2CongressSupport(snapshot.congress, 3);
    const notice = `Salvataje / Adelanto de Coparticipación a ${dilemma.provinceName} (+$${dilemma.bailoutFiscalCostTrn.toFixed(2)} B déficit fiscal): se evitó el default Ley NY y el contagio soberano (+3% respaldo Congreso).`;

    return {
      resolved: true,
      notice,
      updatedSnapshot: {
        ...snapshot,
        treasuryDeficitTrn: nextDeficit,
        congress: nextCongress,
        ministerModeState: snapshot.ministerModeState
          ? { ...snapshot.ministerModeState, lastLegislativeNotice: notice }
          : snapshot.ministerModeState,
        structuralWave3: {
          ...prev,
          provincialSolvencyIndex: nextSolvency,
          pendingProvincialBailout: null,
          lastProvincialContagionBps: 0,
          provincialBailoutsCount: prev.provincialBailoutsCount + 1,
          lastProvincialDebtNotice: notice,
          provincialDebtAlert: false,
        },
      },
    };
  }

  // 'no-bailout': hold fiscal discipline, absorb sovereign contagion (+60..+120 bps)
  const contagion = dilemma.contagionRiskBps;
  const nextCountryRisk = snapshot.capitalMarkets
    ? Math.round(clamp(snapshot.capitalMarkets.countryRiskBps + contagion, 220, 4800, snapshot.capitalMarkets.countryRiskBps))
    : undefined;
  const nextCongress = shiftWave2CongressSupport(snapshot.congress, -3);
  const nextSolvency = Math.round(clamp(prev.provincialSolvencyIndex + 10, 10, 100, 50));
  const notice = `Sin rescate a ${dilemma.provinceName}: meta fiscal preservada, pero la provincia entró en default bajo Ley NY generando contagio soberano (+${contagion} pb en Riesgo País).`;

  return {
    resolved: true,
    notice,
    updatedSnapshot: {
      ...snapshot,
      credibility: Math.round(clamp(snapshot.credibility - 3, 0, 100, snapshot.credibility)),
      politicalTension: Math.round(clamp(snapshot.politicalTension + 4, 0, 100, snapshot.politicalTension)),
      capitalMarkets: snapshot.capitalMarkets
        ? {
            ...snapshot.capitalMarkets,
            countryRiskBps: nextCountryRisk ?? snapshot.capitalMarkets.countryRiskBps,
          }
        : snapshot.capitalMarkets,
      congress: nextCongress,
      ministerModeState: snapshot.ministerModeState
        ? { ...snapshot.ministerModeState, lastLegislativeNotice: notice }
        : snapshot.ministerModeState,
      structuralWave3: {
        ...prev,
        provincialSolvencyIndex: nextSolvency,
        pendingProvincialBailout: null,
        lastProvincialContagionBps: contagion,
        provincialDefaultsCount: prev.provincialDefaultsCount + 1,
        lastProvincialDebtNotice: notice,
        provincialDebtAlert: true,
      },
    },
  };
}
