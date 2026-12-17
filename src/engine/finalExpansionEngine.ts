import type {
  ActiveSectoralConflict,
  CabinetDynamicsState,
  CabinetMinistryId,
  CabinetSummitDilemma,
  CreditRatingGrade,
  DoctrinalArchetypeId,
  ElectoralCycleState,
  GeopoliticsGlobalState,
  HistoricalCrisisId,
  MacroSnapshot,
  ManagementWhitePaper,
  MandateAssessment,
  MicroStreetState,
  MsciClassification,
  PolicyDecision,
  PresidentialPressureDemand,
  SectoralConflictChoice,
  ThreeAgencyRatings,
  TurnLogEntry,
  WhitePaperComparisonRow,
} from '../simulation/types';

function clamp(v: number, min: number, max: number): number {
  if (!Number.isFinite(v)) return min;
  return Math.max(min, Math.min(max, v));
}

function round1(v: number): number {
  return Number(v.toFixed(1));
}

function round2(v: number): number {
  return Number(v.toFixed(2));
}

// ============================================================================
// 1. GEOPOLITICS: MOODY'S / S&P / FITCH, MSCI, WASHINGTON-BEIJING, CARRY TRADE
// ============================================================================

const MOODYS_BY_GRADE: Record<CreditRatingGrade, string> = {
  D: 'Ca',
  CCC: 'Caa3',
  'B-': 'Caa1',
  B: 'B3',
  'B+': 'B2',
  'BB-': 'Ba3',
  'BB+': 'Ba1',
};

const FITCH_BY_GRADE: Record<CreditRatingGrade, string> = {
  D: 'RD',
  CCC: 'CCC',
  'B-': 'B-',
  B: 'B',
  'B+': 'B+',
  'BB-': 'BB-',
  'BB+': 'BB+',
};

export function mapGradeToThreeAgencies(
  grade: CreditRatingGrade,
  selectiveDefaultActive = false
): ThreeAgencyRatings {
  if (selectiveDefaultActive) {
    return { moodys: 'Ca (SD)', sp: 'SD', fitch: 'RD' };
  }
  return {
    moodys: MOODYS_BY_GRADE[grade] ?? 'Caa3',
    sp: grade,
    fitch: FITCH_BY_GRADE[grade] ?? grade,
  };
}

export function createInitialGeopoliticsState(
  snap?: Partial<MacroSnapshot>
): GeopoliticsGlobalState {
  const grade: CreditRatingGrade = snap?.creditRating?.grade ?? 'CCC';
  const isCrisis =
    snap?.scenarioId === 'historical-convertibilidad-2002' ||
    snap?.scenarioId === 'colapso-sistemico';
  const is2018 = snap?.scenarioId === 'historical-fmi-2018';
  const is2016 = snap?.scenarioId === 'historical-cepo-2016';
  const isGood =
    (snap?.netReservesUsdM ?? 0) >= 8000 &&
    (snap?.fxGap ?? 40) < 20 &&
    (snap?.monthlyInflation ?? 6) < 3.5;

  const msciStatus: MsciClassification = isCrisis
    ? 'standalone'
    : is2018 || isGood
      ? 'emergente'
      : 'frontera';

  const carryStock = is2018 ? 4200 : is2016 ? 1900 : isGood ? 2400 : 650;

  return {
    agencies: mapGradeToThreeAgencies(grade, isCrisis),
    msciStatus,
    selectiveDefaultActive: isCrisis,
    tradeLinesClosed: isCrisis,
    msciLastInflowUsdM: 0,
    lastMsciChangeLabel: isCrisis
      ? 'Clasificación Standalone / Default Selectivo tras reestructuración soberana.'
      : is2018
        ? 'MSCI Emergente en revisión bajo estrés de salida de capitales golondrina.'
        : null,
    lastReviewMonth: snap?.month ?? 1,
    washingtonBeijingTensionPct: snap?.chinaSwapFreeUse?.active ? 38 : 14,
    imfTargetHardeningActive: false,
    imfExtraReserveTargetUsdM: 0,
    imfReviewDelayTurns: 0,
    carryTradeStockUsdM: carryStock,
    carryTradeMonthlyFlowUsdM: 0,
    carryTradeUnwindRiskPct: is2018 ? 62 : 18,
    carryTradeUnwindActive: false,
    lastGeopoliticsNotice: null,
  };
}

export function normalizeGeopoliticsState(
  raw?: Partial<GeopoliticsGlobalState>,
  fallbackSnap?: Partial<MacroSnapshot>
): GeopoliticsGlobalState {
  const base = createInitialGeopoliticsState(fallbackSnap);
  if (!raw) return base;
  const msciStatus: MsciClassification =
    raw.msciStatus === 'emergente' ||
    raw.msciStatus === 'frontera' ||
    raw.msciStatus === 'standalone'
      ? raw.msciStatus
      : base.msciStatus;
  return {
    agencies: raw.agencies
      ? {
          moodys: String(raw.agencies.moodys || base.agencies.moodys),
          sp: String(raw.agencies.sp || base.agencies.sp),
          fitch: String(raw.agencies.fitch || base.agencies.fitch),
        }
      : base.agencies,
    msciStatus,
    selectiveDefaultActive: Boolean(raw.selectiveDefaultActive),
    tradeLinesClosed: Boolean(raw.tradeLinesClosed),
    msciLastInflowUsdM: Math.round(clamp(raw.msciLastInflowUsdM ?? 0, -2500, 2500)),
    lastMsciChangeLabel: raw.lastMsciChangeLabel ?? null,
    lastReviewMonth: Math.round(clamp(raw.lastReviewMonth ?? base.lastReviewMonth, -12, 999)),
    washingtonBeijingTensionPct: Math.round(
      clamp(raw.washingtonBeijingTensionPct ?? base.washingtonBeijingTensionPct, 0, 100)
    ),
    imfTargetHardeningActive: Boolean(raw.imfTargetHardeningActive),
    imfExtraReserveTargetUsdM: Math.round(clamp(raw.imfExtraReserveTargetUsdM ?? 0, 0, 1000)),
    imfReviewDelayTurns: Math.round(clamp(raw.imfReviewDelayTurns ?? 0, 0, 3)),
    carryTradeStockUsdM: Math.round(clamp(raw.carryTradeStockUsdM ?? base.carryTradeStockUsdM, 0, 18000)),
    carryTradeMonthlyFlowUsdM: Math.round(clamp(raw.carryTradeMonthlyFlowUsdM ?? 0, -3500, 2000)),
    carryTradeUnwindRiskPct: Math.round(clamp(raw.carryTradeUnwindRiskPct ?? base.carryTradeUnwindRiskPct, 0, 100)),
    carryTradeUnwindActive: Boolean(raw.carryTradeUnwindActive),
    lastGeopoliticsNotice: raw.lastGeopoliticsNotice ?? null,
  };
}

export interface GeopoliticsTurnResult {
  nextGeopolitics: GeopoliticsGlobalState;
  reservesDeltaUsdM: number;
  fxGapDeltaPp: number;
  countryRiskDeltaBps: number;
  credibilityDeltaPts: number;
  notice: string | null;
}

export function evaluateGeopoliticsAndCarryTradeTurn(params: {
  prev: GeopoliticsGlobalState;
  nextMonth: number;
  creditGrade: CreditRatingGrade;
  ratingAction?: 'upgrade' | 'downgrade' | 'outlook-negative' | 'affirmed' | null;
  netReservesUsdM: number;
  treasuryDeficitTrn: number;
  fxGap: number;
  monthlyInflation: number;
  realRateDiffPct: number;
  crawlingPegRatePct: number;
  activeCepoLayersCount: number;
  cepoStockDebtRestriction: boolean;
  chinaSwapActive: boolean;
  chinaSwapExpandedTranches: number;
  pbocTrancheActive: boolean;
  chinaTradeDealSigned: boolean;
  electoralCycle: ElectoralCycleState;
  politicalTension: number;
  fedRatePct: number;
  blackSwanId?: string | null;
  shockSeverity?: 'positive' | 'neutral' | 'negative' | 'critical';
  shockCategory?: string;
  rolloverFailureStreak?: number;
  wasReprofiled?: boolean;
}): GeopoliticsTurnResult {
  const {
    prev,
    nextMonth,
    creditGrade,
    ratingAction,
    netReservesUsdM,
    treasuryDeficitTrn,
    fxGap,
    monthlyInflation,
    realRateDiffPct,
    crawlingPegRatePct,
    activeCepoLayersCount,
    cepoStockDebtRestriction,
    chinaSwapActive,
    chinaSwapExpandedTranches,
    pbocTrancheActive,
    chinaTradeDealSigned,
    electoralCycle,
    politicalTension,
    fedRatePct,
    blackSwanId,
    shockSeverity,
    shockCategory,
    rolloverFailureStreak = 0,
    wasReprofiled = false,
  } = params;

  let reservesDeltaUsdM = 0;
  let fxGapDeltaPp = 0;
  let countryRiskDeltaBps = 0;
  let credibilityDeltaPts = 0;
  const notices: string[] = [];

  // A. 3-Agency Ratings & MSCI Reclassification (evaluated every 6 turns OR immediate SD trigger)
  let msciStatus: MsciClassification = prev.msciStatus;
  let selectiveDefaultActive = prev.selectiveDefaultActive;
  let tradeLinesClosed = prev.tradeLinesClosed;
  let msciLastInflowUsdM = 0;
  let lastMsciChangeLabel = prev.lastMsciChangeLabel;
  let lastReviewMonth = prev.lastReviewMonth;

  const severeReprofilingOrHardControls =
    wasReprofiled ||
    rolloverFailureStreak >= 2 ||
    (activeCepoLayersCount === 3 &&
      cepoStockDebtRestriction &&
      netReservesUsdM < -4200 &&
      monthlyInflation >= 10);

  if (severeReprofilingOrHardControls && !selectiveDefaultActive) {
    selectiveDefaultActive = true;
    tradeLinesClosed = true;
    msciStatus = 'standalone';
    countryRiskDeltaBps += 280;
    reservesDeltaUsdM -= 450;
    fxGapDeltaPp += 5.5;
    credibilityDeltaPts -= 6;
    lastMsciChangeLabel =
      "Degradación a Default Selectivo (SD) por Moody's/S&P/Fitch: cierre de líneas de crédito comercial.";
    notices.push(
      "Calificadoras (Moody's/S&P/Fitch) degradan a Default Selectivo (SD) y cierran líneas comerciales (+280 pb RP)."
    );
  } else if (nextMonth > 0 && nextMonth % 6 === 0) {
    lastReviewMonth = nextMonth;
    const fiscalHealthy = treasuryDeficitTrn <= 0.4;
    const reservesHealthy = netReservesUsdM >= 2500;
    const regulatoryStable = activeCepoLayersCount <= 1 && fxGap <= 18 && monthlyInflation <= 3.8;
    const emergingReady =
      treasuryDeficitTrn <= 0.25 &&
      netReservesUsdM >= 4500 &&
      activeCepoLayersCount === 0 &&
      fxGap <= 10 &&
      monthlyInflation <= 2.8;

    // Exit SD if fundamentals normalized
    if (selectiveDefaultActive && fiscalHealthy && netReservesUsdM > 0 && activeCepoLayersCount <= 2) {
      selectiveDefaultActive = false;
      tradeLinesClosed = false;
      msciStatus = 'frontera';
      countryRiskDeltaBps -= 160;
      reservesDeltaUsdM += 500;
      lastMsciChangeLabel =
        'Salida de Default Selectivo (SD) → MSCI Frontera: reapertura gradual de líneas comerciales.';
      notices.push(
        "Moody's, S&P y Fitch retiran nota SD y reabren líneas comerciales (+USD 500M, -160 pb RP)."
      );
    }

    // MSCI Upgrade to Emerging Market or Semestral Rating Upgrade passive inflows (+USD 800M to 1.500M)
    if (!selectiveDefaultActive && emergingReady && msciStatus !== 'emergente') {
      const inflow = Math.round(clamp(1050 + Math.max(0, (netReservesUsdM - 4500) * 0.05), 800, 1500));
      msciStatus = 'emergente';
      msciLastInflowUsdM = inflow;
      reservesDeltaUsdM += inflow;
      countryRiskDeltaBps -= 210;
      fxGapDeltaPp -= 3.2;
      credibilityDeltaPts += 5;
      lastMsciChangeLabel = `Reclasificación MSCI a Mercado Emergente: ingreso pasivo +USD ${inflow.toLocaleString('es-AR')}M y compresión de Riesgo País.`;
      notices.push(
        `MSCI asciende al país a Mercado Emergente: flujos pasivos de +USD ${inflow.toLocaleString('es-AR')}M y -210 pb en Riesgo País.`
      );
    } else if (!selectiveDefaultActive && ratingAction === 'upgrade') {
      const upgradeInflow = reservesHealthy ? 950 : 800;
      msciLastInflowUsdM = upgradeInflow;
      reservesDeltaUsdM += upgradeInflow;
      countryRiskDeltaBps -= 130;
      fxGapDeltaPp -= 1.8;
      if (msciStatus === 'standalone' && regulatoryStable) {
        msciStatus = 'frontera';
      }
      lastMsciChangeLabel = `Upgrade en Moody's/S&P/Fitch (${creditGrade}): ingreso pasivo +USD ${upgradeInflow.toLocaleString('es-AR')}M.`;
      notices.push(
        `Upgrade semestral (Moody's/S&P/Fitch a ${creditGrade}): +USD ${upgradeInflow.toLocaleString('es-AR')}M de fondos globales y -130 pb en Riesgo País.`
      );
    } else if (
      !selectiveDefaultActive &&
      msciStatus === 'emergente' &&
      (activeCepoLayersCount >= 2 || netReservesUsdM < -1500 || fxGap > 38)
    ) {
      msciStatus = 'frontera';
      msciLastInflowUsdM = -700;
      reservesDeltaUsdM -= 700;
      countryRiskDeltaBps += 185;
      fxGapDeltaPp += 3.5;
      lastMsciChangeLabel =
        'Reclasificación negativa MSCI: descenso de Mercado Emergente a Frontera (-USD 700M).';
      notices.push(
        'MSCI degrada de Mercado Emergente a Frontera por controles/reservas: salida de -USD 700M y +185 pb en Riesgo País.'
      );
    }
  } else if (tradeLinesClosed) {
    // Ongoing drag while trade credit lines remain closed in SD
    reservesDeltaUsdM -= 120;
    countryRiskDeltaBps += 25;
  }

  // B. Washington vs. Beijing Geopolitical Tension (PBOC Swap / Asian state capital deals vs US Treasury at IMF)
  const chinaExposurePts =
    (chinaSwapActive ? 34 : 0) +
    chinaSwapExpandedTranches * 18 +
    (pbocTrancheActive ? 22 : 0) +
    (chinaTradeDealSigned ? 20 : 0);
  const targetTension = clamp(12 + chinaExposurePts, 5, 100);
  const nextTension = Math.round(
    clamp(prev.washingtonBeijingTensionPct + (targetTension - prev.washingtonBeijingTensionPct) * 0.65, 5, 100)
  );
  const imfTargetHardeningActive = nextTension >= 45;
  const imfExtraReserveTargetUsdM = imfTargetHardeningActive
    ? nextTension >= 70
      ? 500
      : 350
    : 0;
  const imfReviewDelayTurns = nextTension >= 68 ? 1 : 0;

  if (imfTargetHardeningActive && !prev.imfTargetHardeningActive) {
    countryRiskDeltaBps += 45;
    notices.push(
      `Tensión Washington–Beijing (${nextTension}%): el Tesoro de EE.UU. endurece metas trimestrales del FMI (+USD ${imfExtraReserveTargetUsdM}M).`
    );
  } else if (imfTargetHardeningActive && imfReviewDelayTurns > 0) {
    countryRiskDeltaBps += 20;
  }

  // C. International Carry Trade ("Capitales Golondrina")
  const slowCrawlOrFloat = crawlingPegRatePct <= 2.6 || activeCepoLayersCount === 0;
  const attractiveCarry =
    realRateDiffPct >= 1.2 &&
    slowCrawlOrFloat &&
    fxGap <= 28 &&
    !selectiveDefaultActive &&
    fedRatePct <= 5.5;

  const electoralNoise =
    electoralCycle.isPreElectoral || electoralCycle.isElectionMonth || politicalTension >= 68;
  const externalOrCriticalShock =
    blackSwanId === 'super-dollar-fed' ||
    blackSwanId === 'brazil-devaluation' ||
    (shockSeverity === 'critical' && (shockCategory === 'Externo' || shockCategory === 'Político')) ||
    fedRatePct >= 5.75 ||
    fxGap >= 48;

  let carryStock = prev.carryTradeStockUsdM;
  let carryFlow = 0;
  let carryUnwindActive = false;

  if ((electoralNoise || externalOrCriticalShock) && carryStock >= 800) {
    // Sudden carry trade unwind ("salida abrupta de capitales golondrina")
    const unwindRatio = externalOrCriticalShock && electoralNoise ? 0.38 : externalOrCriticalShock ? 0.28 : 0.22;
    const outflow = Math.round(clamp(carryStock * unwindRatio, 250, 1450));
    carryStock = Math.max(0, carryStock - outflow);
    carryFlow = -outflow;
    carryUnwindActive = true;
    reservesDeltaUsdM -= Math.round(outflow * 0.72);
    fxGapDeltaPp += round1(clamp(outflow / 210, 1.5, 6.5));
    countryRiskDeltaBps += Math.round(clamp(outflow / 14, 35, 120));
    notices.push(
      `Desarme abrupto de Carry Trade ("capitales golondrina"): salida de -USD ${outflow.toLocaleString('es-AR')}M presiona reservas y brecha.`
    );
  } else if (attractiveCarry) {
    const inflow = Math.round(
      clamp(160 + realRateDiffPct * 85 - Math.max(0, crawlingPegRatePct - 1.5) * 45, 140, 520)
    );
    carryStock = Math.min(14000, carryStock + inflow);
    carryFlow = inflow;
    reservesDeltaUsdM += Math.round(inflow * 0.8);
    fxGapDeltaPp -= round1(clamp(inflow / 280, 0.5, 2.2));
  } else if (carryStock > 200 && realRateDiffPct < -0.5) {
    const gradualOut = Math.round(clamp(carryStock * 0.12, 80, 350));
    carryStock = Math.max(0, carryStock - gradualOut);
    carryFlow = -gradualOut;
    reservesDeltaUsdM -= Math.round(gradualOut * 0.6);
    fxGapDeltaPp += round1(clamp(gradualOut / 320, 0.4, 1.6));
  }

  const unwindRiskPct = Math.round(
    clamp(
      (carryStock / 90) +
        (electoralCycle.isPreElectoral ? 26 : 0) +
        (fedRatePct >= 5.25 ? 16 : 0) +
        (fxGap > 30 ? 15 : 0) -
        (realRateDiffPct >= 2 ? 10 : 0),
      5,
      98
    )
  );

  const agencies = mapGradeToThreeAgencies(creditGrade, selectiveDefaultActive);
  const notice = notices.length > 0 ? notices[0] : null;

  return {
    nextGeopolitics: {
      agencies,
      msciStatus,
      selectiveDefaultActive,
      tradeLinesClosed,
      msciLastInflowUsdM,
      lastMsciChangeLabel,
      lastReviewMonth,
      washingtonBeijingTensionPct: nextTension,
      imfTargetHardeningActive,
      imfExtraReserveTargetUsdM,
      imfReviewDelayTurns,
      carryTradeStockUsdM: carryStock,
      carryTradeMonthlyFlowUsdM: carryFlow,
      carryTradeUnwindRiskPct: unwindRiskPct,
      carryTradeUnwindActive: carryUnwindActive,
      lastGeopoliticsNotice: notice ?? prev.lastGeopoliticsNotice,
    },
    reservesDeltaUsdM: Math.round(reservesDeltaUsdM),
    fxGapDeltaPp: round1(fxGapDeltaPp),
    countryRiskDeltaBps: Math.round(countryRiskDeltaBps),
    credibilityDeltaPts: Math.round(credibilityDeltaPts),
    notice,
  };
}

// ============================================================================
// 2. MICRO STREET: CANUTO / ARGENDÓLARES, COSTO ARGENTINO (ITCRM), SECTORAL CONFLICTS
// ============================================================================

export function createInitialMicroStreetState(
  snap?: Partial<MacroSnapshot>
): MicroStreetState {
  const is2002 = snap?.scenarioId === 'historical-convertibilidad-2002';
  const is2024 = snap?.scenarioId === 'historical-deficit-cero-2024';
  const itcrm = snap?.itcrm ?? 92;
  const costAlert = itcrm < 85;
  return {
    mattressDollarsUsdB: is2002 ? 128.0 : is2024 ? 245.0 : 210.0,
    argendollarsDepositsUsdB: is2002 ? 6.5 : is2024 ? 17.5 : 22.0,
    lastMonthChanneledUsdB: 0,
    privateFxCreditGrowthPct: is2002 ? -6.0 : 2.5,
    costInDollarsAlert: costAlert,
    outboundTourismDrainUsdM: costAlert ? Math.round((85 - itcrm) * 22) : 0,
    pymeCompetitivenessPenaltyPts: costAlert ? round2((85 - itcrm) * 0.06) : 0,
    activeConflict: null,
    lastMicroNotice: null,
  };
}

export function normalizeMicroStreetState(
  raw?: Partial<MicroStreetState>,
  fallbackSnap?: Partial<MacroSnapshot>
): MicroStreetState {
  const base = createInitialMicroStreetState(fallbackSnap);
  if (!raw) return base;
  return {
    mattressDollarsUsdB: round1(clamp(raw.mattressDollarsUsdB ?? base.mattressDollarsUsdB, 40, 350)),
    argendollarsDepositsUsdB: round1(
      clamp(raw.argendollarsDepositsUsdB ?? base.argendollarsDepositsUsdB, 2, 160)
    ),
    lastMonthChanneledUsdB: round2(clamp(raw.lastMonthChanneledUsdB ?? 0, -6, 6)),
    privateFxCreditGrowthPct: round1(
      clamp(raw.privateFxCreditGrowthPct ?? base.privateFxCreditGrowthPct, -25, 40)
    ),
    costInDollarsAlert: Boolean(raw.costInDollarsAlert),
    outboundTourismDrainUsdM: Math.round(clamp(raw.outboundTourismDrainUsdM ?? 0, 0, 900)),
    pymeCompetitivenessPenaltyPts: round2(
      clamp(raw.pymeCompetitivenessPenaltyPts ?? 0, 0, 3.0)
    ),
    activeConflict: raw.activeConflict
      ? {
          ...raw.activeConflict,
          turnsRemaining: Math.max(1, Math.round(raw.activeConflict.turnsRemaining || 1)),
        }
      : null,
    lastMicroNotice: raw.lastMicroNotice ?? null,
  };
}

export interface MicroStreetTurnResult {
  nextMicroStreet: MicroStreetState;
  reservesDeltaUsdM: number;
  inflationDeltaPp: number;
  activityDeltaPts: number;
  fxGapDeltaPp: number;
  banksDeltaPts: number;
  exportersDeltaPts: number;
  notice: string | null;
}

export function evaluateMicroStreetAndSectoralConflictsTurn(params: {
  prev: MicroStreetState;
  nextMonth: number;
  itcrm: number;
  monthlyInflation: number;
  fxGap: number;
  credibility: number;
  policy: PolicyDecision;
  prevEncajePct: number;
  prevRetentionsPct: number;
  blanqueoExecutedCount: number;
  currencyCompetitionEnabled: boolean;
  isHarvestSeason: boolean;
  freightDeregulationInTransition: boolean;
  banksRelation: number;
  walletEncajePct: number;
}): MicroStreetTurnResult {
  const {
    prev,
    itcrm,
    monthlyInflation,
    fxGap,
    credibility,
    policy,
    prevEncajePct,
    prevRetentionsPct,
    blanqueoExecutedCount,
    currencyCompetitionEnabled,
    isHarvestSeason,
    freightDeregulationInTransition,
    banksRelation,
    walletEncajePct,
  } = params;

  let reservesDeltaUsdM = 0;
  let inflationDeltaPp = 0;
  let activityDeltaPts = 0;
  let fxGapDeltaPp = 0;
  let banksDeltaPts = 0;
  let exportersDeltaPts = 0;
  const notices: string[] = [];

  // A. Dolarización de Colchón ("Canuto") y Argendólares
  let mattressUsdB = prev.mattressDollarsUsdB;
  let argendollarsUsdB = prev.argendollarsDepositsUsdB;
  let channeledUsdB = 0;
  let fxCreditGrowthPct = prev.privateFxCreditGrowthPct;

  const stabilityForArgendollars =
    monthlyInflation <= 4.2 && fxGap <= 22 && credibility >= 48;
  const hasChannelingCatalyst = blanqueoExecutedCount > 0 || currencyCompetitionEnabled;

  if (stabilityForArgendollars && (hasChannelingCatalyst || credibility >= 62)) {
    const baseChannel = hasChannelingCatalyst ? 1.15 : 0.45;
    const bonus = (blanqueoExecutedCount > 0 ? 0.55 : 0) + (currencyCompetitionEnabled ? 0.4 : 0);
    channeledUsdB = round2(clamp(baseChannel + bonus * (credibility / 100), 0.25, 2.4));
    mattressUsdB = round1(Math.max(40, mattressUsdB - channeledUsdB));
    argendollarsUsdB = round1(Math.min(160, argendollarsUsdB + channeledUsdB));
    fxCreditGrowthPct = round1(clamp(fxCreditGrowthPct + 2.4, -15, 32));
    // Local USD deposits expand private FX credit & BCRA encaje USD without printing ARS
    activityDeltaPts += round2(clamp(channeledUsdB * 0.28, 0.1, 0.7));
    reservesDeltaUsdM += Math.round(channeledUsdB * 140);
    notices.push(
      `Argendólares: ingresaron +USD ${channeledUsdB.toFixed(2)}B del colchón al sistema bancario (crédito privado en USD sin emisión de pesos).`
    );
  } else if (fxGap >= 55 || credibility <= 22) {
    // Flight from local USD deposits back to mattress
    const flightUsdB = round2(clamp(0.45 + (fxGap - 45) * 0.015, 0.35, 1.8));
    channeledUsdB = -flightUsdB;
    argendollarsUsdB = round1(Math.max(3, argendollarsUsdB - flightUsdB));
    mattressUsdB = round1(Math.min(350, mattressUsdB + flightUsdB));
    fxCreditGrowthPct = round1(clamp(fxCreditGrowthPct - 3.0, -22, 32));
    reservesDeltaUsdM -= Math.round(flightUsdB * 160);
  } else {
    fxCreditGrowthPct = round1(fxCreditGrowthPct * 0.92);
  }

  // B. Costo Argentino en Dólares (ITCRM < 85)
  const costInDollarsAlert = itcrm < 85;
  let outboundTourismDrainUsdM = 0;
  let pymeCompetitivenessPenaltyPts = 0;
  if (costInDollarsAlert) {
    const lagPts = 85 - itcrm;
    outboundTourismDrainUsdM = Math.round(clamp(120 + lagPts * 21, 120, 560));
    pymeCompetitivenessPenaltyPts = round2(clamp(0.2 + lagPts * 0.045, 0.2, 1.4));
    reservesDeltaUsdM -= outboundTourismDrainUsdM;
    activityDeltaPts -= pymeCompetitivenessPenaltyPts;
    exportersDeltaPts -= Math.round(clamp(lagPts * 0.25, 1, 5));
    notices.push(
      `Costo Argentino (ITCRM ${itcrm.toFixed(1)} < 85): salida de -USD ${outboundTourismDrainUsdM}M por turismo emisivo/tarjetas y caída de competitividad PyME.`
    );
  }

  // C. Conflictividad Sectorial Específica (Camioneros, La Bancaria, Mesa de Enlace)
  let activeConflict: ActiveSectoralConflict | null = prev.activeConflict
    ? { ...prev.activeConflict }
    : null;

  if (activeConflict) {
    // Apply ongoing conflict impact and decrement remaining turns
    reservesDeltaUsdM += activeConflict.exportsImpactUsdM;
    inflationDeltaPp += activeConflict.supplyInflationPp;
    activityDeltaPts += activeConflict.activityImpactPts;
    fxGapDeltaPp += activeConflict.fxGapImpactPp;
    if (activeConflict.type === 'la-bancaria') {
      banksDeltaPts -= 5;
    } else if (activeConflict.type === 'mesa-de-enlace-lockout') {
      exportersDeltaPts -= 6;
    }
    if (activeConflict.turnsRemaining <= 1) {
      activeConflict = null;
    } else {
      activeConflict = {
        ...activeConflict,
        turnsRemaining: activeConflict.turnsRemaining - 1,
      };
    }
  }

  // Evaluate fresh sectoral conflict triggers when none is currently active
  if (!activeConflict) {
    const mp = policy.ministerPolicy;
    const fuelTaxPct = mp?.taxMatrix?.combustiblesTaxPct ?? 100;
    const retentionsPct = mp?.agroRetentionsPct ?? 25;
    const soyPct = mp?.differentiatedRetentions?.soyPct ?? 33;
    const encajeJump = Math.abs(policy.reserveRequirementPct - prevEncajePct);

    const triggerCamioneros =
      fuelTaxPct >= 115 ||
      freightDeregulationInTransition ||
      (policy.utilityTariffPace === 'sinceramiento' && monthlyInflation >= 8.5);

    const triggerBancaria =
      encajeJump >= 7 ||
      (policy.reserveRequirementPct >= 40 && banksRelation < 55) ||
      (walletEncajePct >= 25 && banksRelation < 48);

    const triggerLockoutAgro =
      retentionsPct - prevRetentionsPct >= 4 ||
      retentionsPct >= 30 ||
      soyPct >= 36 ||
      (isHarvestSeason && itcrm < 82);

    if (triggerCamioneros) {
      activeConflict = {
        type: 'camioneros-transporte',
        title: 'Paro de Transporte y Logística (Camioneros)',
        unionOrChamber: 'Sindicato de Camioneros / CATT',
        triggerReason:
          fuelTaxPct >= 115
            ? `Suba brusca del Impuesto a los Combustibles (ICL ${fuelTaxPct}%)`
            : freightDeregulationInTransition
              ? 'Desregulación del transporte de cargas y fletes'
              : 'Sinceramiento tarifario y costos logísticos extremos',
        turnsRemaining: 1,
        exportsImpactUsdM: -360,
        supplyInflationPp: 0.75,
        activityImpactPts: -0.95,
        fxGapImpactPp: 2.2,
        silobolsaRetainedUsdM: 0,
        resolvedChoice: null,
      };
      reservesDeltaUsdM += activeConflict.exportsImpactUsdM;
      inflationDeltaPp += activeConflict.supplyInflationPp;
      activityDeltaPts += activeConflict.activityImpactPts;
      fxGapDeltaPp += activeConflict.fxGapImpactPp;
      notices.push(
        `CONFLICTO SECTORIAL · Paro de Camioneros: frena exportaciones (-USD 360M) y desabastece el mercado interno (+0,75 pp IPC).`
      );
    } else if (triggerLockoutAgro) {
      const retained = isHarvestSeason ? 620 : 440;
      activeConflict = {
        type: 'mesa-de-enlace-lockout',
        title: 'Lockout Agropecuario y Retención en Silobolsas',
        unionOrChamber: 'Mesa de Enlace Agropecuaria',
        triggerReason:
          isHarvestSeason && itcrm < 82
            ? `Atraso cambiario en plena cosecha (ITCRM ${itcrm.toFixed(1)})`
            : `Suba de retenciones agropecuarias (${retentionsPct}%)`,
        turnsRemaining: 1,
        exportsImpactUsdM: -retained,
        supplyInflationPp: 0.35,
        activityImpactPts: -0.55,
        fxGapImpactPp: 3.1,
        silobolsaRetainedUsdM: retained,
        resolvedChoice: null,
      };
      reservesDeltaUsdM += activeConflict.exportsImpactUsdM;
      inflationDeltaPp += activeConflict.supplyInflationPp;
      activityDeltaPts += activeConflict.activityImpactPts;
      fxGapDeltaPp += activeConflict.fxGapImpactPp;
      exportersDeltaPts -= 7;
      notices.push(
        `CONFLICTO SECTORIAL · Lockout Agropecuario (Mesa de Enlace): retención en silobolsas frena -USD ${retained}M de liquidación.`
      );
    } else if (triggerBancaria) {
      activeConflict = {
        type: 'la-bancaria',
        title: 'Huelga Bancaria y Parálisis de Clearing',
        unionOrChamber: 'Asociación Bancaria (La Bancaria)',
        triggerReason:
          encajeJump >= 7
            ? `Modificación brusca de encajes bancarios (${prevEncajePct}% → ${policy.reserveRequirementPct}%)`
            : `Regulación restrictiva sobre encajes (${policy.reserveRequirementPct}%) y billeteras`,
        turnsRemaining: 1,
        exportsImpactUsdM: -140,
        supplyInflationPp: 0.2,
        activityImpactPts: -0.65,
        fxGapImpactPp: 2.6,
        silobolsaRetainedUsdM: 0,
        resolvedChoice: null,
      };
      reservesDeltaUsdM += activeConflict.exportsImpactUsdM;
      inflationDeltaPp += activeConflict.supplyInflationPp;
      activityDeltaPts += activeConflict.activityImpactPts;
      fxGapDeltaPp += activeConflict.fxGapImpactPp;
      banksDeltaPts -= 8;
      notices.push(
        `CONFLICTO SECTORIAL · Huelga de La Bancaria: fricción en clearing, caída de actividad (-0,65 pts) y tensión bancaria.`
      );
    }
  }

  const notice = notices.length > 0 ? notices[0] : null;
  return {
    nextMicroStreet: {
      mattressDollarsUsdB: mattressUsdB,
      argendollarsDepositsUsdB: argendollarsUsdB,
      lastMonthChanneledUsdB: channeledUsdB,
      privateFxCreditGrowthPct: fxCreditGrowthPct,
      costInDollarsAlert,
      outboundTourismDrainUsdM,
      pymeCompetitivenessPenaltyPts,
      activeConflict,
      lastMicroNotice: notice ?? prev.lastMicroNotice,
    },
    reservesDeltaUsdM: Math.round(reservesDeltaUsdM),
    inflationDeltaPp: round2(inflationDeltaPp),
    activityDeltaPts: round2(activityDeltaPts),
    fxGapDeltaPp: round1(fxGapDeltaPp),
    banksDeltaPts,
    exportersDeltaPts,
    notice,
  };
}

export function resolveSectoralConflictChoice(
  snapshot: MacroSnapshot,
  choice: SectoralConflictChoice
): { updatedSnapshot: MacroSnapshot; notice: string } {
  const micro = normalizeMicroStreetState(snapshot.microStreet, snapshot);
  const conflict = micro.activeConflict;
  if (!conflict) {
    return { updatedSnapshot: snapshot, notice: 'No hay conflicto sectorial activo.' };
  }

  const isNegotiate = choice === 'negotiate-concession';
  let notice = '';
  let nextDeficit = snapshot.treasuryDeficitTrn;
  let nextCred = snapshot.credibility;
  let nextReserves = snapshot.netReservesUsdM;
  let nextActivity = snapshot.activityIndex;
  let nextTension = snapshot.politicalTension;
  const nextSectors = { ...snapshot.sectors };

  if (isNegotiate) {
    nextDeficit = round2(snapshot.treasuryDeficitTrn + 0.25);
    nextCred = Math.round(clamp(snapshot.credibility - 2, 0, 100));
    nextReserves = Math.round(snapshot.netReservesUsdM + Math.round(Math.abs(conflict.exportsImpactUsdM) * 0.45));
    nextActivity = round1(clamp(snapshot.activityIndex + 0.4, 60, 130));
    nextTension = Math.round(clamp(snapshot.politicalTension - 6, 5, 100));
    if (conflict.type === 'mesa-de-enlace-lockout') {
      nextSectors.exporters = Math.min(100, nextSectors.exporters + 8);
    } else if (conflict.type === 'la-bancaria') {
      nextSectors.banks = Math.min(100, nextSectors.banks + 7);
    }
    notice = `Mesa de Diálogo con ${conflict.unionOrChamber}: se levanta la medida de fuerza (+alivio logístico/divisas, costo fiscal +$0,25 B).`;
  } else {
    nextCred = Math.round(clamp(snapshot.credibility + 3, 0, 100));
    nextTension = Math.round(clamp(snapshot.politicalTension + 5, 5, 100));
    notice = `Conciliación obligatoria y firmeza ante ${conflict.unionOrChamber}: se preserva el programa (+3 Cred.) con mayor fricción política.`;
  }

  return {
    updatedSnapshot: {
      ...snapshot,
      treasuryDeficitTrn: nextDeficit,
      credibility: nextCred,
      netReservesUsdM: nextReserves,
      activityIndex: nextActivity,
      politicalTension: nextTension,
      sectors: nextSectors,
      microStreet: {
        ...micro,
        activeConflict: null,
        lastMicroNotice: notice,
      },
    },
    notice,
  };
}

// ============================================================================
// 3. CABINET DYNAMICS: PRESIDENTIAL APPROVAL, HONEYMOON & MESA CHICA SUMMITS
// ============================================================================

export function createInitialCabinetDynamicsState(
  snap?: Partial<MacroSnapshot>
): CabinetDynamicsState {
  const isCrisis =
    snap?.scenarioId === 'historical-convertibilidad-2002' ||
    snap?.scenarioId === 'silla-caliente' ||
    snap?.scenarioId === 'colapso-sistemico';
  const startMonth = snap?.month ?? 1;
  const honeymoonLeft = isCrisis ? 2 : startMonth > 6 ? 0 : Math.max(0, 7 - startMonth);
  const approval = isCrisis ? 34 : 56;
  return {
    presidentialApprovalPct: approval,
    honeymoonMonthsLeft: honeymoonLeft,
    presidentialPressureActive: false,
    presidentialDemand: null,
    activeSummit: null,
    lastSummitMonth: startMonth,
    concessionsCount: 0,
    lastCabinetNotice: null,
  };
}

export function normalizeCabinetDynamicsState(
  raw?: Partial<CabinetDynamicsState>,
  fallbackSnap?: Partial<MacroSnapshot>
): CabinetDynamicsState {
  const base = createInitialCabinetDynamicsState(fallbackSnap);
  if (!raw) return base;
  return {
    presidentialApprovalPct: Math.round(
      clamp(raw.presidentialApprovalPct ?? base.presidentialApprovalPct, 5, 88)
    ),
    honeymoonMonthsLeft: Math.round(
      clamp(raw.honeymoonMonthsLeft ?? base.honeymoonMonthsLeft, 0, 6)
    ),
    presidentialPressureActive: Boolean(raw.presidentialPressureActive),
    presidentialDemand: raw.presidentialDemand ?? null,
    activeSummit: raw.activeSummit ?? null,
    lastSummitMonth: Math.round(clamp(raw.lastSummitMonth ?? base.lastSummitMonth, -12, 999)),
    concessionsCount: Math.max(0, Math.round(raw.concessionsCount ?? 0)),
    lastCabinetNotice: raw.lastCabinetNotice ?? null,
  };
}

const CABINET_SUMMIT_TEMPLATES: Array<{
  ministryId: CabinetMinistryId;
  ministryName: string;
  headline: string;
  demandSummary: string;
  concedeEffectSummary: string;
  refuseEffectSummary: string;
  fiscalCostTrn: number;
  governabilityBonusPct: number;
  approvalBonusPct: number;
}> = [
  {
    ministryId: 'capital-humano',
    ministryName: 'Ministerio de Capital Humano',
    headline: 'Refuerzo de emergencia en programas alimentarios y bonos sociales',
    demandSummary:
      'Reclama ampliar partidas de asistencia directa y compensar el poder adquisitivo ante la suba de tarifas.',
    concedeEffectSummary: '+6% Congreso, +5% Imagen Presidencial, baja tensión social (-8 pts); costo fiscal +$0,45 B/m.',
    refuseEffectSummary: 'Preserva meta fiscal y +3 Credibilidad; cae respaldo político (-4% Congreso, -4% Imagen).',
    fiscalCostTrn: 0.45,
    governabilityBonusPct: 6,
    approvalBonusPct: 5,
  },
  {
    ministryId: 'interior',
    ministryName: 'Ministerio del Interior',
    headline: 'Paquete de obras viales y adelantos de coparticipación para gobernadores',
    demandSummary:
      'Pide liberar giros de infraestructura provincial para asegurar votos clave en el Senado.',
    concedeEffectSummary: '+8% Congreso, +3% Imagen Presidencial; costo fiscal +$0,50 B/m y menor margen monetario.',
    refuseEffectSummary: 'Sostiene ancla fiscal (+3 Credibilidad); gobernadores tensan la relación (-6% Congreso).',
    fiscalCostTrn: 0.5,
    governabilityBonusPct: 8,
    approvalBonusPct: 3,
  },
  {
    ministryId: 'defensa-infraestructura',
    ministryName: 'Defensa e Infraestructura Estratégica',
    headline: 'Reequipamiento y mantenimiento de corredores energéticos y logísticos',
    demandSummary:
      'Solicita partidas extraordinarias y acceso a divisas para contratos de infraestructura crítica.',
    concedeEffectSummary: '+4% Congreso, +0,6 pts Actividad y +3% Imagen; costo fiscal +$0,38 B/m y -USD 180M.',
    refuseEffectSummary: 'Cuida reservas y superávit (+2 Credibilidad); fricción interna en el Gabinete (-3% Imagen).',
    fiscalCostTrn: 0.38,
    governabilityBonusPct: 4,
    approvalBonusPct: 3,
  },
];

export function evaluateCabinetAndPresidencyTurn(params: {
  prev: CabinetDynamicsState;
  nextMonth: number;
  monthlyInflation: number;
  prevMonthlyInflation: number;
  activityIndex: number;
  realWageIndex: number;
  fxGap: number;
  electoralCycle: ElectoralCycleState;
  playerRole: 'bcra-president' | 'economy-minister';
}): { nextCabinet: CabinetDynamicsState; notice: string | null } {
  const {
    prev,
    nextMonth,
    monthlyInflation,
    prevMonthlyInflation,
    activityIndex,
    realWageIndex,
    fxGap,
    electoralCycle,
    playerRole,
  } = params;

  const honeymoonLeft = Math.max(0, prev.honeymoonMonthsLeft - 1);

  // Popularity curve driven by disinflation, activity, real wages, FX calm, and honeymoon cushion
  let approvalDelta = 0;
  if (monthlyInflation < prevMonthlyInflation - 0.3) approvalDelta += 2.2;
  else if (monthlyInflation > prevMonthlyInflation + 0.5) approvalDelta -= 2.8;
  if (monthlyInflation <= 2.5) approvalDelta += 1.5;
  else if (monthlyInflation >= 8.0) approvalDelta -= 2.5;
  if (activityIndex >= 100) approvalDelta += 1.4;
  else if (activityIndex < 92) approvalDelta -= 2.6;
  if (realWageIndex < 90) approvalDelta -= 1.8;
  else if (realWageIndex >= 102) approvalDelta += 1.2;
  if (fxGap >= 45) approvalDelta -= 1.6;
  if (honeymoonLeft > 0 && approvalDelta < 0) {
    approvalDelta *= 0.45; // Honeymoon buffers early adjustment cost
  }

  const nextApproval = Math.round(clamp(prev.presidentialApprovalPct + approvalDelta, 8, 86));
  const nearElections =
    electoralCycle.isPreElectoral ||
    electoralCycle.isElectionMonth ||
    electoralCycle.monthsUntilElection <= 9;

  // Presidential Pressure triggers after honeymoon if popularity < 35% near elections
  const pressureTriggered = honeymoonLeft === 0 && nextApproval < 35 && nearElections;
  let presidentialDemand: PresidentialPressureDemand | null =
    prev.presidentialDemand?.status === 'pending' ? prev.presidentialDemand : null;
  let notice: string | null = null;

  if (pressureTriggered && !presidentialDemand) {
    presidentialDemand = {
      id: `pres-pressure-m${nextMonth}`,
      month: nextMonth,
      title: 'Casa Rosada exige aflojar el ajuste ante caída de imagen electoral',
      description:
        playerRole === 'economy-minister'
          ? `Con imagen presidencial en ${nextApproval}% rumbo a las elecciones, el Presidente pide congelar tarifas y liberar gasto social este mes.`
          : `Con imagen presidencial en ${nextApproval}% rumbo a las elecciones, el Presidente presiona para bajar tasas y habilitar financiamiento al Tesoro.`,
      acceptSummary:
        'Afloja el ancla (+$0,55 B déficit / -5 Credibilidad), pero recupera +8 Confianza Presidencial y +4% Imagen.',
      refuseSummary:
        'Sostiene el programa (+4 Credibilidad), pero deteriora relación con Casa Rosada (-12 Confianza / +8 Tensión).',
      status: 'pending',
    };
    notice = `Presión de Casa Rosada: imagen presidencial en ${nextApproval}% con elecciones próximas.`;
  }

  // Quarterly Mesa Chica Cabinet Summit (every 3 months: 3, 6, 9, 12...)
  let activeSummit: CabinetSummitDilemma | null =
    prev.activeSummit?.status === 'pending' ? prev.activeSummit : null;
  let lastSummitMonth = prev.lastSummitMonth;

  if (nextMonth > 0 && nextMonth % 3 === 0 && !activeSummit) {
    const tpl = CABINET_SUMMIT_TEMPLATES[Math.floor(nextMonth / 3) % CABINET_SUMMIT_TEMPLATES.length];
    activeSummit = {
      id: `summit-m${nextMonth}-${tpl.ministryId}`,
      month: nextMonth,
      ...tpl,
      status: 'pending',
    };
    lastSummitMonth = nextMonth;
    if (!notice) {
      notice = `Cumbre de Gabinete (Mesa Chica): ${tpl.ministryName} eleva un reclamo presupuestario.`;
    }
  }

  return {
    nextCabinet: {
      presidentialApprovalPct: nextApproval,
      honeymoonMonthsLeft: honeymoonLeft,
      presidentialPressureActive: pressureTriggered || Boolean(presidentialDemand),
      presidentialDemand,
      activeSummit,
      lastSummitMonth,
      concessionsCount: prev.concessionsCount,
      lastCabinetNotice: notice ?? prev.lastCabinetNotice,
    },
    notice,
  };
}

export function resolveCabinetSummitChoice(
  snapshot: MacroSnapshot,
  choice: 'concede' | 'refuse'
): { updatedSnapshot: MacroSnapshot; notice: string } {
  const cab = normalizeCabinetDynamicsState(snapshot.cabinetDynamics, snapshot);
  const summit = cab.activeSummit;
  if (!summit || summit.status !== 'pending') {
    return { updatedSnapshot: snapshot, notice: 'No hay cumbre de gabinete pendiente.' };
  }

  let nextDeficit = snapshot.treasuryDeficitTrn;
  let nextCred = snapshot.credibility;
  let nextTension = snapshot.politicalTension;
  let nextActivity = snapshot.activityIndex;
  let nextReserves = snapshot.netReservesUsdM;
  let nextApproval = cab.presidentialApprovalPct;
  const nextSectors = { ...snapshot.sectors };
  const nextCongress = snapshot.congress ? { ...snapshot.congress } : undefined;
  const nextMinMode = snapshot.ministerModeState ? { ...snapshot.ministerModeState } : undefined;
  let notice = '';

  if (choice === 'concede') {
    nextDeficit = round2(snapshot.treasuryDeficitTrn + summit.fiscalCostTrn);
    nextCred = Math.round(clamp(snapshot.credibility - 2, 0, 100));
    nextTension = Math.round(clamp(snapshot.politicalTension - 7, 5, 100));
    nextApproval = Math.round(clamp(cab.presidentialApprovalPct + summit.approvalBonusPct, 8, 86));
    nextSectors.economyMinistry = Math.min(100, nextSectors.economyMinistry + 5);
    if (summit.ministryId === 'defensa-infraestructura') {
      nextActivity = round1(clamp(snapshot.activityIndex + 0.6, 60, 130));
      nextReserves = Math.round(snapshot.netReservesUsdM - 180);
    }
    if (nextCongress) {
      nextCongress.governingSupportPct = Math.round(
        clamp(nextCongress.governingSupportPct + summit.governabilityBonusPct, 10, 90)
      );
    }
    if (nextMinMode) {
      nextMinMode.presidentialTrustPct = Math.round(clamp(nextMinMode.presidentialTrustPct + 6, 0, 100));
      nextMinMode.socialUnrestPct = Math.round(clamp(nextMinMode.socialUnrestPct - 6, 0, 100));
    }
    notice = `Mesa Chica · Concedido a ${summit.ministryName}: +${summit.governabilityBonusPct}% gobernabilidad y +${summit.approvalBonusPct}% imagen presidencial (costo +$${summit.fiscalCostTrn.toFixed(2)} B).`;
  } else {
    nextCred = Math.round(clamp(snapshot.credibility + 3, 0, 100));
    nextTension = Math.round(clamp(snapshot.politicalTension + 5, 5, 100));
    nextApproval = Math.round(clamp(cab.presidentialApprovalPct - 3, 8, 86));
    nextSectors.economyMinistry = Math.max(0, nextSectors.economyMinistry - 4);
    if (nextCongress) {
      nextCongress.governingSupportPct = Math.round(
        clamp(nextCongress.governingSupportPct - 4, 10, 90)
      );
    }
    if (nextMinMode) {
      nextMinMode.presidentialTrustPct = Math.round(clamp(nextMinMode.presidentialTrustPct - 5, 0, 100));
    }
    notice = `Mesa Chica · Rechazado reclamo de ${summit.ministryName}: se sostiene el ancla (+3 Credibilidad) con desgaste político.`;
  }

  return {
    updatedSnapshot: {
      ...snapshot,
      treasuryDeficitTrn: nextDeficit,
      credibility: nextCred,
      politicalTension: nextTension,
      activityIndex: nextActivity,
      netReservesUsdM: nextReserves,
      sectors: nextSectors,
      congress: nextCongress,
      ministerModeState: nextMinMode,
      cabinetDynamics: {
        ...cab,
        presidentialApprovalPct: nextApproval,
        activeSummit: { ...summit, status: choice === 'concede' ? 'conceded' : 'refused' },
        concessionsCount: cab.concessionsCount + (choice === 'concede' ? 1 : 0),
        lastCabinetNotice: notice,
      },
    },
    notice,
  };
}

export function resolvePresidentialPressureChoice(
  snapshot: MacroSnapshot,
  choice: 'accept' | 'refuse'
): { updatedSnapshot: MacroSnapshot; notice: string } {
  const cab = normalizeCabinetDynamicsState(snapshot.cabinetDynamics, snapshot);
  const demand = cab.presidentialDemand;
  if (!demand || demand.status !== 'pending') {
    return { updatedSnapshot: snapshot, notice: 'No hay presión presidencial pendiente.' };
  }

  let nextDeficit = snapshot.treasuryDeficitTrn;
  let nextCred = snapshot.credibility;
  let nextTension = snapshot.politicalTension;
  let nextApproval = cab.presidentialApprovalPct;
  let nextInflation = snapshot.monthlyInflation;
  const nextSectors = { ...snapshot.sectors };
  const nextMinMode = snapshot.ministerModeState ? { ...snapshot.ministerModeState } : undefined;
  let notice = '';

  if (choice === 'accept') {
    nextDeficit = round2(snapshot.treasuryDeficitTrn + 0.55);
    nextCred = Math.round(clamp(snapshot.credibility - 5, 0, 100));
    nextInflation = round1(clamp(snapshot.monthlyInflation + 0.4, 0.2, 50));
    nextApproval = Math.round(clamp(cab.presidentialApprovalPct + 4, 8, 86));
    nextTension = Math.round(clamp(snapshot.politicalTension - 8, 5, 100));
    nextSectors.economyMinistry = Math.min(100, nextSectors.economyMinistry + 8);
    if (nextMinMode) {
      nextMinMode.presidentialTrustPct = Math.round(clamp(nextMinMode.presidentialTrustPct + 10, 0, 100));
    }
    notice =
      'Pedido presidencial aceptado: se relaja el ajuste para sostener apoyo político (+10 Confianza Casa Rosada, -5 Credibilidad).';
  } else {
    nextCred = Math.round(clamp(snapshot.credibility + 4, 0, 100));
    nextTension = Math.round(clamp(snapshot.politicalTension + 8, 5, 100));
    nextSectors.economyMinistry = Math.max(0, nextSectors.economyMinistry - 10);
    if (nextMinMode) {
      nextMinMode.presidentialTrustPct = Math.round(clamp(nextMinMode.presidentialTrustPct - 12, 0, 100));
    }
    notice =
      'Pedido presidencial rechazado: defendés el ancla y la independencia técnica (+4 Credibilidad, -12 Confianza Casa Rosada).';
  }

  return {
    updatedSnapshot: {
      ...snapshot,
      treasuryDeficitTrn: nextDeficit,
      credibility: nextCred,
      monthlyInflation: nextInflation,
      politicalTension: nextTension,
      sectors: nextSectors,
      ministerModeState: nextMinMode,
      cabinetDynamics: {
        ...cab,
        presidentialApprovalPct: nextApproval,
        presidentialPressureActive: false,
        presidentialDemand: { ...demand, status: choice === 'accept' ? 'accepted' : 'refused' },
        concessionsCount: cab.concessionsCount + (choice === 'accept' ? 1 : 0),
        lastCabinetNotice: notice,
      },
    },
    notice,
  };
}

// ============================================================================
// 4. LIBRO BLANCO FINAL DE GESTIÓN & DOCTRINAL ARCHETYPE CLASSIFIER
// ============================================================================

export function evaluateManagementWhitePaper(params: {
  initialState: MacroSnapshot;
  finalState: MacroSnapshot;
  history: MacroSnapshot[];
  turnLogs: TurnLogEntry[];
  assessment: MandateAssessment;
  totalScore: number;
  scenarioName: string;
  competitiveSeed?: string | null;
}): ManagementWhitePaper {
  const {
    initialState,
    finalState,
    history,
    turnLogs,
    assessment,
    totalScore,
    scenarioName,
    competitiveSeed,
  } = params;

  const initGeo = normalizeGeopoliticsState(initialState.geopolitics, initialState);
  const endGeo = normalizeGeopoliticsState(finalState.geopolitics, finalState);
  const initMicro = normalizeMicroStreetState(initialState.microStreet, initialState);
  const endMicro = normalizeMicroStreetState(finalState.microStreet, finalState);

  const initRp = initialState.capitalMarkets?.countryRiskBps ?? 1450;
  const endRp = finalState.capitalMarkets?.countryRiskBps ?? 1100;

  const mandatePoints = history.filter((h) => h.month >= initialState.month);
  const emissionTurns = turnLogs.filter((t) => t.fiscalEmissionTrn > 0.05).length;
  const avgRealRatePos =
    mandatePoints.length > 0
      ? mandatePoints.filter((m) => m.policyRateTem >= m.monthlyInflation).length / mandatePoints.length
      : 0.5;
  const lawsPassed = finalState.ministerModeState?.passedLaws?.length ?? 0;
  const deregActive = (finalState.ministerModeState?.advanced?.deregulationPackages ?? []).filter(
    (d) => d.status !== 'inactive'
  ).length;
  const rigiActive = (finalState.ministerModeState?.advanced?.rigiProjects ?? []).filter(
    (r) => r.status !== 'available'
  ).length;
  const structuralCount =
    lawsPassed +
    deregActive +
    rigiActive +
    (finalState.bimonetarism?.currencyCompetitionEnabled ? 1 : 0) +
    (finalState.irreversibleRegime && finalState.irreversibleRegime !== 'none' ? 2 : 0);

  const reservesGain = finalState.netReservesUsdM - initialState.netReservesUsdM;
  const inflationDrop = initialState.monthlyInflation - finalState.monthlyInflation;
  const activityDelta = finalState.activityIndex - initialState.activityIndex;

  let archetypeId: DoctrinalArchetypeId;
  let archetypeTitle: string;
  let archetypeSubtitle: string;
  let archetypeRationale: string;

  if (
    assessment.outcome.startsWith('gameover-') ||
    (initialState.monthlyInflation >= 10 && finalState.monthlyInflation <= 4.5 && assessment.outcome !== 'victory')
  ) {
    archetypeId = 'bombero-de-crisis';
    archetypeTitle = 'Bombero de Crisis';
    archetypeSubtitle = 'Gestión táctica bajo emergencia macroeconómica extrema';
    archetypeRationale =
      'Condujiste la economía en modo contención de daños frente a shocks cambiarios, vencimientos concentrados y alta tensión política.';
  } else if (structuralCount >= 3 && finalState.fxGap <= 15) {
    archetypeId = 'arquitecto-reformista';
    archetypeTitle = 'Arquitecto Reformista';
    archetypeSubtitle = 'Transformación estructural, reglas estables y apertura financiera';
    archetypeRationale =
      'Impulsaste reformas profundas (leyes estructurales, desregulación, competencia de monedas o normalización cambiaria) anclando el Riesgo País.';
  } else if (
    emissionTurns === 0 &&
    avgRealRatePos >= 0.55 &&
    finalState.monthlyInflation <= 2.5 &&
    finalState.treasuryDeficitTrn <= 0.3
  ) {
    archetypeId = 'estabilizador-ortodoxo';
    archetypeTitle = 'Estabilizador Ortodoxo';
    archetypeSubtitle = 'Disciplina monetaria estricta, emisión cero y ancla fiscal';
    archetypeRationale =
      `Priorizaste la estabilidad nominal y la solvencia: redujiste el IPC en ${inflationDrop.toFixed(1)} pp sin asistencia monetaria al Tesoro.`;
  } else if (reservesGain >= 5000 && finalState.netReservesUsdM >= 4000) {
    archetypeId = 'guardian-de-reservas';
    archetypeTitle = 'Guardián de Reservas';
    archetypeSubtitle = 'Blindaje externo, acumulación de divisas y solvencia patrimonial';
    archetypeRationale =
      `Reconstruiste el balance externo con una acumulación neta de +USD ${Math.round(reservesGain).toLocaleString('es-AR')}M y mejora crediticia (${endGeo.agencies.sp}).`;
  } else if (activityDelta >= 2.0 && finalState.activityIndex >= 98) {
    archetypeId = 'desarrollista-pragmatico';
    archetypeTitle = 'Desarrollista Pragmático';
    archetypeSubtitle = 'Prioridad en actividad productiva, competitividad real y acuerdos';
    archetypeRationale =
      `Sostuviste el nivel de actividad en ${finalState.activityIndex.toFixed(1)} pts (+${activityDelta.toFixed(1)} pts vs. Día 1) equilibrando frente real y externo.`;
  } else {
    archetypeId = 'heterodoxo-expansivo';
    archetypeTitle = 'Heterodoxo Expansivo';
    archetypeSubtitle = 'Gradualismo intervencionista con concesiones fiscales y regulatorias';
    archetypeRationale =
      'Privilegiaste amortiguar el costo social y político mediante regulaciones y flexibilidad fiscal/monetaria frente a la ortodoxia estricta.';
  }

  const fmtSign = (val: number, dec = 1, suffix = '') =>
    `${val > 0 ? '+' : ''}${val.toFixed(dec)}${suffix}`;

  const comparisonRows: WhitePaperComparisonRow[] = [
    {
      label: 'Inflación Mensual (IPC)',
      day1Value: `${initialState.monthlyInflation.toFixed(1)}%`,
      finalValue: `${finalState.monthlyInflation.toFixed(1)}%`,
      deltaLabel: fmtSign(finalState.monthlyInflation - initialState.monthlyInflation, 1, ' pp'),
      tone: finalState.monthlyInflation <= initialState.monthlyInflation ? 'positive' : 'negative',
    },
    {
      label: 'Reservas Netas (USD M)',
      day1Value: `${initialState.netReservesUsdM < 0 ? '-' : ''}USD ${Math.abs(Math.round(initialState.netReservesUsdM)).toLocaleString('es-AR')}M`,
      finalValue: `${finalState.netReservesUsdM < 0 ? '-' : ''}USD ${Math.abs(Math.round(finalState.netReservesUsdM)).toLocaleString('es-AR')}M`,
      deltaLabel: `${reservesGain >= 0 ? '+' : '-'}USD ${Math.abs(Math.round(reservesGain)).toLocaleString('es-AR')}M`,
      tone: reservesGain >= 0 ? 'positive' : 'negative',
    },
    {
      label: 'Brecha Cambiaria (%)',
      day1Value: `${initialState.fxGap.toFixed(1)}%`,
      finalValue: `${finalState.fxGap.toFixed(1)}%`,
      deltaLabel: fmtSign(finalState.fxGap - initialState.fxGap, 1, ' pp'),
      tone: finalState.fxGap <= initialState.fxGap ? 'positive' : 'negative',
    },
    {
      label: 'Riesgo País (EMBI+ pb)',
      day1Value: `${Math.round(initRp)} pb`,
      finalValue: `${Math.round(endRp)} pb`,
      deltaLabel: `${endRp - initRp > 0 ? '+' : ''}${Math.round(endRp - initRp)} pb`,
      tone: endRp <= initRp ? 'positive' : 'negative',
    },
    {
      label: 'Actividad Económica (Base 100)',
      day1Value: `${initialState.activityIndex.toFixed(1)} pts`,
      finalValue: `${finalState.activityIndex.toFixed(1)} pts`,
      deltaLabel: fmtSign(activityDelta, 1, ' pts'),
      tone: activityDelta >= 0 ? 'positive' : 'negative',
    },
    {
      label: 'ITCRM (Competitividad Real)',
      day1Value: `${initialState.itcrm.toFixed(1)}`,
      finalValue: `${finalState.itcrm.toFixed(1)}`,
      deltaLabel: fmtSign(finalState.itcrm - initialState.itcrm, 1),
      tone: finalState.itcrm >= 85 && finalState.itcrm <= 125 ? 'positive' : 'neutral',
    },
    {
      label: 'Resultado Fiscal Primario',
      day1Value: `${initialState.treasuryDeficitTrn <= 0 ? '+' : '-'}$${Math.abs(initialState.treasuryDeficitTrn).toFixed(2)} B`,
      finalValue: `${finalState.treasuryDeficitTrn <= 0 ? '+' : '-'}$${Math.abs(finalState.treasuryDeficitTrn).toFixed(2)} B`,
      deltaLabel:
        finalState.treasuryDeficitTrn <= initialState.treasuryDeficitTrn
          ? 'Mejora fiscal'
          : 'Mayor déficit',
      tone: finalState.treasuryDeficitTrn <= initialState.treasuryDeficitTrn ? 'positive' : 'negative',
    },
    {
      label: 'Argendólares en Bancos',
      day1Value: `USD ${initMicro.argendollarsDepositsUsdB.toFixed(1)}B`,
      finalValue: `USD ${endMicro.argendollarsDepositsUsdB.toFixed(1)}B`,
      deltaLabel: fmtSign(endMicro.argendollarsDepositsUsdB - initMicro.argendollarsDepositsUsdB, 1, 'B'),
      tone:
        endMicro.argendollarsDepositsUsdB >= initMicro.argendollarsDepositsUsdB
          ? 'positive'
          : 'negative',
    },
    {
      label: "Calificación (Moody's/S&P/Fitch) & MSCI",
      day1Value: `${initGeo.agencies.sp} · ${initGeo.msciStatus.toUpperCase()}`,
      finalValue: `${endGeo.agencies.moodys}/${endGeo.agencies.sp}/${endGeo.agencies.fitch} · ${endGeo.msciStatus.toUpperCase()}`,
      deltaLabel:
        endGeo.selectiveDefaultActive
          ? 'Default Selectivo'
          : endGeo.msciStatus === 'emergente'
            ? 'Mercado Emergente'
            : endGeo.msciStatus === 'frontera'
              ? 'Frontera'
              : 'Standalone',
      tone:
        endGeo.selectiveDefaultActive
          ? 'negative'
          : endGeo.msciStatus === 'emergente'
            ? 'positive'
            : 'neutral',
    },
  ];

  const seedCode = competitiveSeed || `STD-${finalState.scenarioId ?? 'BCRA'}-M${finalState.month}`;
  const roleLabel =
    finalState.playerRole === 'economy-minister'
      ? 'Ministro de Economía de la Nación'
      : 'Presidente del Banco Central (BCRA)';

  const exportableText = [
    '====================================================================',
    'LIBRO BLANCO DE GESTIÓN · BCRA SIMULATOR',
    '====================================================================',
    `Cargo: ${roleLabel}`,
    `Escenario: ${scenarioName}`,
    `Resultado: ${assessment.title} (${finalState.month - initialState.month + 1} meses)`,
    `Arquetipo Doctrinal: ${archetypeTitle} — ${archetypeSubtitle}`,
    `Puntaje Global: ${totalScore.toLocaleString('es-AR')} / 1.000`,
    `Seed Comparativa: ${seedCode}`,
    '',
    '--- COMPARATIVA DÍA 1 VS. CIERRE DE GESTIÓN ---',
    ...comparisonRows.map(
      (r) => `• ${r.label}: ${r.day1Value} → ${r.finalValue} (${r.deltaLabel})`
    ),
    '',
    `Diagnóstico: ${archetypeRationale}`,
    '====================================================================',
  ].join('\n');

  return {
    archetypeId,
    archetypeTitle,
    archetypeSubtitle,
    archetypeRationale,
    comparisonRows,
    globalScore: totalScore,
    seedCode,
    exportableText,
  };
}

export function isHistoricalCrisisId(id: string | undefined | null): id is HistoricalCrisisId {
  return (
    id === 'historical-convertibilidad-2002' ||
    id === 'historical-cepo-2016' ||
    id === 'historical-fmi-2018' ||
    id === 'historical-deficit-cero-2024'
  );
}
