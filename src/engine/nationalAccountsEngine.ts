import type {
  AggregateDemandBreakdown,
  EconomyMinisterPolicy,
  MacroSnapshot,
  NationalAccountsState,
  PolicyDecision,
  ScenarioId,
  SectoralEmaeBreakdown,
} from '../simulation/types';

export const ARGENTINA_POPULATION_MILLIONS = 47;
export const ARGENTINA_BASELINE_GDP_USD_B = 610.0;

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

/**
 * Computes consolidated sovereign public debt in USD Billions from the current MacroSnapshot
 * (external & NY-law USD bonds + multilateral/swap/BOPREAL liabilities + local ARS Treasury curve converted at official FX).
 */
export function computeConsolidatedPublicDebtUsdB(snapshot: Partial<MacroSnapshot>): number {
  const adv = snapshot.ministerModeState?.advanced;
  const maturity24MTrn = (adv?.sovereignMaturity24M ?? []).reduce(
    (acc, b) => acc + b.fixedTrn + b.cerTrn + b.fxDualTrn,
    0
  );
  const localCurveTrn = maturity24MTrn > 0 ? maturity24MTrn : 24.0;
  const cammesaDebtTrn = adv?.cammesaFloatingDebtTrn ?? 0;
  const officialFx = Math.max(100, snapshot.officialFx ?? 1000);
  const localDebtUsdB = ((localCurveTrn + cammesaDebtTrn) * 1000) / officialFx;

  // Baseline Argentina external & long-term USD-denominated sovereign stock (~USD 392B before swaps/BOPREAL/buybacks)
  const scenarioBaseExternalUsdB =
    snapshot.scenarioId === 'herencia-critica' || snapshot.scenarioId === 'historical-deficit-cero-2024'
      ? 404.0
      : snapshot.scenarioId === 'estabilizacion-fragil' || snapshot.scenarioId === 'super-ciclo-commodities'
        ? 382.0
        : 392.0;

  const externalAndLongUsdB = Math.max(
    200,
    scenarioBaseExternalUsdB +
      (snapshot.activeSwapsUsdM ?? 0) / 1000 +
      (snapshot.boprealLiabilityUsdM ?? 0) / 1000 +
      (snapshot.multilateralCredits?.totalDisbursedUsdM ?? 0) / 1000 +
      (adv?.nyLawBondsIssuedUsdM ?? 0) / 1000 -
      (snapshot.ministerModeState?.totalSovereignBuybacksUsdM ?? 0) / 1000 -
      Math.max(0, snapshot.treasuryFxBufferUsdM ?? 0) * 0.0004
  );

  return round1(clamp(externalAndLongUsdB + localDebtUsdB, 220, 750, 420));
}

/**
 * Returns realistic initial Nominal GDP (USD Billions) calibrated by scenario, activity, and real FX (ITCRM).
 * Standard Argentina baseline is ~USD 610.0B.
 */
export function getInitialBaselinePbiUsdB(snapshot: Partial<MacroSnapshot>): number {
  const scenarioMap: Partial<Record<ScenarioId, number>> = {
    'estabilizacion-fragil': 610.0,
    'herencia-critica': 582.0,
    'atraso-elecciones': 642.0,
    'super-ciclo-commodities': 638.0,
    'caja-conversion': 605.0,
    'silla-caliente': 596.0,
    'historical-cepo-2016': 612.0,
    'historical-deficit-cero-2024': 588.0,
    'historical-convertibilidad-2002': 572.0,
    'historical-fmi-2018': 616.0,
    'short-unify-no-reserves': 590.0,
    'short-drought-high-fed': 598.0,
  };

  if (snapshot.scenarioId && scenarioMap[snapshot.scenarioId] !== undefined) {
    return scenarioMap[snapshot.scenarioId]!;
  }

  const act = clamp(snapshot.activityIndex ?? 96, 70, 125, 96);
  const itcrm = clamp(snapshot.itcrm ?? 96, 65, 135, 96);
  // Real appreciation (lower ITCRM) increases USD-measured GDP; real depreciation lowers it
  const fxValuationFactor = Math.pow(96 / itcrm, 0.35);
  const activityFactor = act / 96;
  return round1(clamp(ARGENTINA_BASELINE_GDP_USD_B * activityFactor * fxValuationFactor, 460, 790, 610.0));
}

/**
 * Computes annualized Fiscal Result as % of GDP:
 *   deficitFiscalPbi = (Resultado Fiscal Anualizado / PBI) * 100
 * Convention: positive = superávit fiscal (e.g. +0.8% PBI), negative = déficit fiscal (e.g. -2.4% PBI).
 */
export function computeFiscalResultGdpPct(
  treasuryDeficitTrn: number,
  pbiNominalUSD: number,
  officialFx: number
): number {
  const safeFx = Math.max(100, officialFx);
  const safePbiUsd = Math.max(200, pbiNominalUSD);
  // 1 Billion USD * officialFx (ARS/USD) = officialFx Billion ARS = (officialFx / 1000) Trillion ARS
  const annualNominalGdpTrnArs = (safePbiUsd * safeFx) / 1000;
  // treasuryDeficitTrn > 0 means monthly fiscal deficit; negate so surplus is +, deficit is -
  const annualizedFiscalResultTrnArs = -treasuryDeficitTrn * 12;
  return round2(clamp((annualizedFiscalResultTrnArs / annualNominalGdpTrnArs) * 100, -18, 12, -2.0));
}

function buildAggregateDemand(params: {
  emaeInteranual: number;
  realWageIndex: number;
  investmentYoyPct: number;
  publicSpendingYoyPct: number;
  netExportsYoyPct: number;
  publicSpendingLevelRatio: number;
  itcrm: number;
  privateCreditGdp: number;
}): AggregateDemandBreakdown {
  const {
    emaeInteranual,
    realWageIndex,
    investmentYoyPct,
    publicSpendingYoyPct,
    netExportsYoyPct,
    publicSpendingLevelRatio,
    itcrm,
    privateCreditGdp,
  } = params;

  const invShare = round1(clamp(16.2 + (privateCreditGdp - 10.5) * 0.32 + investmentYoyPct * 0.14, 11.5, 24.5, 16.5));
  const govShare = round1(clamp(15.8 * publicSpendingLevelRatio, 11.0, 21.5, 15.8));
  const nxShare = round1(clamp(1.8 + (itcrm - 95) * 0.09 + netExportsYoyPct * 0.05, -4.5, 8.5, 1.8));
  const consShare = round1(clamp(100 - invShare - govShare - nxShare, 55.0, 74.0, 65.9));
  // Ensure shares sum cleanly to 100.0%
  const adjustedNxShare = round1(100 - consShare - invShare - govShare);

  const invContrib = round2((invShare / 100) * investmentYoyPct);
  const govContrib = round2((govShare / 100) * publicSpendingYoyPct);
  const nxContrib = round2(clamp((Math.max(2.5, Math.abs(adjustedNxShare) + 4) / 100) * netExportsYoyPct, -2.8, 3.2, 0));
  // Consumption contribution reconciles Y = C + I + G + (X - M) with emaeInteranual
  const consContrib = round2(emaeInteranual - invContrib - govContrib - nxContrib);
  const consYoy = round1(
    clamp(
      (consContrib / Math.max(50, consShare)) * 100 + (realWageIndex - 96) * 0.08,
      -16,
      16,
      0
    )
  );

  return {
    consumptionSharePct: consShare,
    consumptionContributionPp: consContrib,
    consumptionYoyPct: consYoy,
    investmentSharePct: invShare,
    investmentContributionPp: invContrib,
    investmentYoyPct: round1(clamp(investmentYoyPct, -26, 28, 0)),
    publicSpendingSharePct: govShare,
    publicSpendingContributionPp: govContrib,
    publicSpendingYoyPct: round1(clamp(publicSpendingYoyPct, -24, 18, 0)),
    netExportsSharePct: adjustedNxShare,
    netExportsContributionPp: nxContrib,
    netExportsYoyPct: round1(clamp(netExportsYoyPct, -30, 35, 0)),
  };
}

function buildSectoralEmae(params: {
  emaeInteranual: number;
  commoditiesIndex: number;
  itcrm: number;
  isDroughtShock: boolean;
  isHarvestSeason: boolean;
  constructionIndex: number;
  realWageIndex: number;
  policyRateRealPp: number;
  rigiApprovedCount: number;
  energyPlanActive: boolean;
  importSqueezeActive: boolean;
}): SectoralEmaeBreakdown {
  const {
    emaeInteranual,
    commoditiesIndex,
    itcrm,
    isDroughtShock,
    isHarvestSeason,
    constructionIndex,
    realWageIndex,
    policyRateRealPp,
    rigiApprovedCount,
    energyPlanActive,
    importSqueezeActive,
  } = params;

  const agroPescaYoyPct = round1(
    clamp(
      emaeInteranual * 0.55 +
        (commoditiesIndex - 100) * 0.22 +
        (itcrm - 96) * 0.14 +
        (isHarvestSeason ? 3.8 : 0) -
        (isDroughtShock ? 14.5 : 0),
      -26,
      28,
      1.2
    )
  );

  const industriaConstruccionYoyPct = round1(
    clamp(
      emaeInteranual * 1.25 +
        (constructionIndex - 96) * 0.35 -
        Math.max(0, policyRateRealPp - 1.5) * 1.1 -
        (importSqueezeActive ? 4.5 : 0),
      -22,
      22,
      -0.8
    )
  );

  const comercioServiciosYoyPct = round1(
    clamp(
      emaeInteranual * 0.95 + (realWageIndex - 96) * 0.32 - Math.max(0, policyRateRealPp - 2.0) * 0.45,
      -16,
      16,
      0.0
    )
  );

  const energiaMineriaYoyPct = round1(
    clamp(
      3.4 +
        emaeInteranual * 0.35 +
        (commoditiesIndex - 100) * 0.16 +
        (itcrm - 95) * 0.08 +
        rigiApprovedCount * 2.2 +
        (energyPlanActive ? 3.5 : 0),
      -10,
      26,
      4.2
    )
  );

  return {
    agroPescaYoyPct,
    industriaConstruccionYoyPct,
    comercioServiciosYoyPct,
    energiaMineriaYoyPct,
  };
}

/**
 * Creates the initial National Accounts & GDP state for any scenario or historical snapshot.
 * Guarantees pbiRealIndice === 100.0 at Month 1, realistic Argentina baseline (~USD 610B),
 * and exact derived ratios (pbiPerCapitaUSD, deudaPbiRatio, deficitFiscalPbi).
 */
export function createInitialNationalAccounts(
  snapshot: Partial<MacroSnapshot>
): NationalAccountsState {
  const month = snapshot.month ?? 1;
  const act = clamp(snapshot.activityIndex ?? 96, 60, 130, 96);
  const pbiNominalUSD = round1(
    clamp(
      snapshot.pbiNominalUSD ?? getInitialBaselinePbiUsdB(snapshot),
      260,
      1250,
      ARGENTINA_BASELINE_GDP_USD_B
    )
  );
  // Base 100.0 in Month 1; pre-mandate trailing snapshots (< 1) scale gently around 100
  const pbiRealIndice =
    snapshot.pbiRealIndice !== undefined && Number.isFinite(snapshot.pbiRealIndice)
      ? round2(clamp(snapshot.pbiRealIndice, 65, 160, 100.0))
      : month === 1
        ? 100.0
        : round2(clamp(100.0 + (act - 96) * 0.35, 80, 120, 100.0));

  const baselineYoy =
    snapshot.emaeInteranual !== undefined && Number.isFinite(snapshot.emaeInteranual)
      ? round1(clamp(snapshot.emaeInteranual, -20, 20, 0))
      : round1(clamp((act - 96.5) * 0.48, -6.5, 6.5, -0.4));

  const emaeMensual =
    snapshot.emaeMensual !== undefined && Number.isFinite(snapshot.emaeMensual)
      ? round2(clamp(snapshot.emaeMensual, -8, 8, 0))
      : round2(clamp(baselineYoy / 12, -1.5, 1.5, -0.05));

  // Build 12-month trailing real GDP index so ((pbiRealIndice / trailing[0]) - 1) * 100 === baselineYoy
  const index12mAgo = round2(pbiRealIndice / (1 + baselineYoy / 100));
  const trailingRealGdpIndex12m: number[] = [];
  for (let i = 0; i < 12; i += 1) {
    const frac = i / 11;
    trailingRealGdpIndex12m.push(round2(index12mAgo + (pbiRealIndice - index12mAgo) * frac));
  }

  const pbiPerCapitaUSD = Math.round((pbiNominalUSD * 1000) / ARGENTINA_POPULATION_MILLIONS);
  const publicDebtTotalUsdB = computeConsolidatedPublicDebtUsdB(snapshot);
  const deudaPbiRatio = round1((publicDebtTotalUsdB / pbiNominalUSD) * 100);
  const deficitFiscalPbi = computeFiscalResultGdpPct(
    snapshot.treasuryDeficitTrn ?? 1.0,
    pbiNominalUSD,
    snapshot.officialFx ?? 1000
  );

  const realWageIndex = snapshot.ministerModeState?.realWageIndex ?? 96;
  const itcrm = clamp(snapshot.itcrm ?? 96, 55, 165, 96);
  const privateCreditGdp = snapshot.creditoPrivadoPBI ?? snapshot.crowdingOut?.privateCreditPctGdp ?? 10.5;
  const policyTem = snapshot.policyRateTem ?? 4.5;
  const realRatePp = policyTem - (snapshot.monthlyInflation ?? 4.0);
  const commodities = snapshot.globalContext?.commoditiesIndex ?? 100;
  const constructionIndex = snapshot.structuralWave3?.constructionIndex ?? act;

  const aggregateDemand = buildAggregateDemand({
    emaeInteranual: baselineYoy,
    realWageIndex,
    investmentYoyPct: round1(baselineYoy * 1.45 - Math.max(0, realRatePp - 1) * 1.2),
    publicSpendingYoyPct: round1(clamp((snapshot.treasuryDeficitTrn ?? 1.0) * 1.6 - 1.2, -12, 8, 0.2)),
    netExportsYoyPct: round1(clamp((itcrm - 94) * 0.35 + (commodities - 100) * 0.18, -12, 16, 1.5)),
    publicSpendingLevelRatio: 1.0,
    itcrm,
    privateCreditGdp,
  });

  const sectoralEmae = buildSectoralEmae({
    emaeInteranual: baselineYoy,
    commoditiesIndex: commodities,
    itcrm,
    isDroughtShock: false,
    isHarvestSeason: false,
    constructionIndex,
    realWageIndex,
    policyRateRealPp: realRatePp,
    rigiApprovedCount: (snapshot.ministerModeState?.advanced?.rigiProjects ?? []).filter((p) => p.status !== 'available').length,
    energyPlanActive: snapshot.ministerModeState?.advanced?.energyInfrastructure?.status === 'active',
    importSqueezeActive: Boolean(snapshot.structuralWave2?.industrialSuspensionsActive),
  });

  const uciiPct = round1(
    clamp(63.8 + (act - 96) * 0.72 + sectoralEmae.industriaConstruccionYoyPct * 0.28, 46.0, 84.5, 63.8)
  );

  return {
    pbiNominalUSD,
    pbiRealIndice,
    emaeMensual,
    emaeInteranual: baselineYoy,
    pbiPerCapitaUSD,
    publicDebtTotalUsdB,
    deudaPbiRatio,
    deficitFiscalPbi,
    uciiPct,
    populationMillions: ARGENTINA_POPULATION_MILLIONS,
    trailingRealGdpIndex12m,
    aggregateDemand,
    sectoralEmae,
    driversLastTurn: {
      realGrowthPct: emaeMensual,
      domesticInflationPct: snapshot.monthlyInflation ?? 3.5,
      fxVariationPct: 0,
      nominalUsdDeltaB: 0,
    },
  };
}

export function normalizeNationalAccountsState(
  raw: Partial<NationalAccountsState> | undefined,
  snapshot: Partial<MacroSnapshot> = {}
): NationalAccountsState {
  const base = createInitialNationalAccounts(snapshot);
  if (!raw) return base;

  const pbiNominalUSD = round1(clamp(raw.pbiNominalUSD ?? base.pbiNominalUSD, 260, 1250, base.pbiNominalUSD));
  const pbiRealIndice = round2(clamp(raw.pbiRealIndice ?? base.pbiRealIndice, 65, 175, base.pbiRealIndice));
  const emaeMensual = round2(clamp(raw.emaeMensual ?? base.emaeMensual, -10, 10, base.emaeMensual));
  const trailing =
    Array.isArray(raw.trailingRealGdpIndex12m) && raw.trailingRealGdpIndex12m.length >= 2
      ? raw.trailingRealGdpIndex12m
          .slice(-12)
          .map((n) => round2(clamp(n, 60, 180, pbiRealIndice)))
      : base.trailingRealGdpIndex12m;
  const ref12m = trailing[0] ?? pbiRealIndice;
  const emaeInteranual =
    raw.emaeInteranual !== undefined && Number.isFinite(raw.emaeInteranual)
      ? round1(clamp(raw.emaeInteranual, -25, 25, base.emaeInteranual))
      : round1(clamp(((pbiRealIndice / Math.max(50, ref12m)) - 1) * 100, -25, 25, base.emaeInteranual));

  const pbiPerCapitaUSD = Math.round((pbiNominalUSD * 1000) / ARGENTINA_POPULATION_MILLIONS);
  const publicDebtTotalUsdB = computeConsolidatedPublicDebtUsdB(snapshot);
  const deudaPbiRatio = round1((publicDebtTotalUsdB / pbiNominalUSD) * 100);
  const deficitFiscalPbi = computeFiscalResultGdpPct(
    snapshot.treasuryDeficitTrn ?? 1.0,
    pbiNominalUSD,
    snapshot.officialFx ?? 1000
  );
  const uciiPct = round1(clamp(raw.uciiPct ?? base.uciiPct, 42.0, 88.0, base.uciiPct));

  return {
    pbiNominalUSD,
    pbiRealIndice,
    emaeMensual,
    emaeInteranual,
    pbiPerCapitaUSD,
    publicDebtTotalUsdB,
    deudaPbiRatio,
    deficitFiscalPbi,
    uciiPct,
    populationMillions: ARGENTINA_POPULATION_MILLIONS,
    trailingRealGdpIndex12m: trailing,
    aggregateDemand: raw.aggregateDemand ? { ...base.aggregateDemand, ...raw.aggregateDemand } : base.aggregateDemand,
    sectoralEmae: raw.sectoralEmae ? { ...base.sectoralEmae, ...raw.sectoralEmae } : base.sectoralEmae,
    driversLastTurn: raw.driversLastTurn ? { ...base.driversLastTurn, ...raw.driversLastTurn } : base.driversLastTurn,
  };
}

export interface NationalAccountsTurnInput {
  prev: NationalAccountsState;
  prevSnapshot: MacroSnapshot;
  nextSnapshot: MacroSnapshot;
  policy: PolicyDecision;
  ministerPolicy?: EconomyMinisterPolicy;
  isDroughtShock: boolean;
  isHarvestSeason: boolean;
}

/**
 * Dynamic monthly recalculation of Real GDP (pbiRealIndice, emaeMensual, emaeInteranual),
 * Nominal USD GDP (pbiNominalUSD), Per Capita GDP, Debt/GDP, Fiscal Result/GDP,
 * Aggregate Demand Y = C + I + G + (X - M), Sectoral EMAE, and Industrial Capacity Utilization (UCII %).
 */
export function evaluateNationalAccountsTurn(
  input: NationalAccountsTurnInput
): NationalAccountsState {
  const { prev, prevSnapshot, nextSnapshot, policy, ministerPolicy, isDroughtShock, isHarvestSeason } = input;

  // 1. Real GDP monthly variation (EMAE % m/m):
  // Combines real wage, private investment / credit, real interest rates, public spending, harvest, ITCRM & activity delta
  const prevRealWage = prevSnapshot.ministerModeState?.realWageIndex ?? 96;
  const nextRealWage = nextSnapshot.ministerModeState?.realWageIndex ?? prevRealWage;
  const realWageDelta = nextRealWage - prevRealWage;
  const realWageSignal = clamp((nextRealWage - 96) * 0.025 + realWageDelta * 0.12, -0.9, 0.9, 0);

  const realRatePp = nextSnapshot.policyRateTem - nextSnapshot.monthlyInflation;
  const rateDragSignal = clamp(-(realRatePp - 0.8) * 0.11, -0.85, 0.45, 0);

  const prevCredit = prevSnapshot.creditoPrivadoPBI ?? prevSnapshot.crowdingOut?.privateCreditPctGdp ?? 10.5;
  const nextCredit = nextSnapshot.creditoPrivadoPBI ?? nextSnapshot.crowdingOut?.privateCreditPctGdp ?? prevCredit;
  const creditInvestSignal = clamp((nextCredit - prevCredit) * 0.35 + (nextSnapshot.structuralWave3?.crowdingInActive ? 0.18 : 0), -0.4, 0.65, 0);

  const publicWorksPct = ministerPolicy?.publicWorksPct ?? 70;
  const socialSpendingPct = ministerPolicy?.socialAndPensionsPct ?? 85;
  const govSpendRatio = clamp((publicWorksPct * 0.45 + socialSpendingPct * 0.55) / 80, 0.65, 1.35, 1.0);
  const fiscalImpulseSignal = clamp(
    (nextSnapshot.treasuryDeficitTrn - prevSnapshot.treasuryDeficitTrn) * 0.22 + (govSpendRatio - 1.0) * 0.35,
    -0.7,
    0.6,
    0
  );

  const commodities = nextSnapshot.globalContext?.commoditiesIndex ?? 100;
  const harvestSignal = clamp(
    (isHarvestSeason ? 0.42 : 0) + (commodities - 100) * 0.012 - (isDroughtShock ? 1.15 : 0),
    -1.4,
    0.85,
    0
  );

  const itcrm = nextSnapshot.itcrm;
  const realFxSignal = clamp((itcrm - 95) * 0.012, -0.45, 0.45, 0);

  // Coherent coupling with the engine's monthly activityIndex variation
  const activityPctChange =
    ((nextSnapshot.activityIndex - prevSnapshot.activityIndex) / Math.max(60, prevSnapshot.activityIndex)) * 100;

  const fundamentalEmaeMm =
    realWageSignal +
    rateDragSignal +
    creditInvestSignal +
    fiscalImpulseSignal +
    harvestSignal +
    realFxSignal;

  // 60% direct activity index coupling + 40% national accounts structural components
  const emaeMensual = round2(
    clamp(activityPctChange * 0.62 + fundamentalEmaeMm * 0.38, -5.8, 4.8, 0)
  );

  const nextPbiRealIndice = round2(
    clamp(prev.pbiRealIndice * (1 + emaeMensual / 100), 65.0, 175.0, prev.pbiRealIndice)
  );

  // Rolling 12-month trail -> exact YoY vs 12 months ago
  const ref12mIndex = prev.trailingRealGdpIndex12m[0] ?? prev.pbiRealIndice;
  const nextTrailing12m = [...prev.trailingRealGdpIndex12m.slice(1), nextPbiRealIndice];
  const emaeInteranual = round1(
    clamp(((nextPbiRealIndice / Math.max(50, ref12mIndex)) - 1) * 100, -24.0, 24.0, 0)
  );

  // 2. Nominal USD GDP recalculation:
  // Combines real growth, domestic price inflation (GDP deflator ~92% of CPI), and official FX variation.
  // FX appreciation (crawling < inflation) raises USD GDP; sharp devaluation lowers USD GDP & lifts Debt/GDP!
  const prevFx = Math.max(1, prevSnapshot.officialFx);
  const nextFx = Math.max(1, nextSnapshot.officialFx);
  const fxVariationPct = round2(((nextFx - prevFx) / prevFx) * 100);
  const domesticInflationPct = round2(nextSnapshot.monthlyInflation);

  const realFactor = 1 + emaeMensual / 100;
  const domesticDeflatorFactor = 1 + (domesticInflationPct * 0.92) / 100;
  const fxFactor = Math.max(0.4, 1 + fxVariationPct / 100);

  const nextPbiNominalUSD = round1(
    clamp(prev.pbiNominalUSD * realFactor * (domesticDeflatorFactor / fxFactor), 260.0, 1250.0, prev.pbiNominalUSD)
  );
  const nominalUsdDeltaB = round1(nextPbiNominalUSD - prev.pbiNominalUSD);

  // 3. Per Capita GDP, Debt/GDP, and Fiscal Result/GDP
  const pbiPerCapitaUSD = Math.round((nextPbiNominalUSD * 1000) / ARGENTINA_POPULATION_MILLIONS);
  const publicDebtTotalUsdB = computeConsolidatedPublicDebtUsdB(nextSnapshot);
  const deudaPbiRatio = round1((publicDebtTotalUsdB / nextPbiNominalUSD) * 100);
  const deficitFiscalPbi = computeFiscalResultGdpPct(
    nextSnapshot.treasuryDeficitTrn,
    nextPbiNominalUSD,
    nextFx
  );

  // 4. Aggregate Demand Y = C + I + G + (X - M)
  const rigiCount = (nextSnapshot.ministerModeState?.advanced?.rigiProjects ?? []).filter((p) => p.status !== 'available').length;
  const energyPlanActive = nextSnapshot.ministerModeState?.advanced?.energyInfrastructure?.status === 'active';
  const importSqueezeActive =
    Boolean(nextSnapshot.structuralWave2?.industrialSuspensionsActive) ||
    Boolean(policy.cepoLayers?.importQuotas);

  const investmentYoyPct = round1(
    clamp(
      emaeInteranual * 1.55 +
        (nextCredit - 10.5) * 1.15 +
        rigiCount * 2.4 -
        Math.max(0, realRatePp - 1.2) * 1.35 +
        (publicWorksPct - 70) * 0.08,
      -26,
      28,
      0
    )
  );

  const publicSpendingYoyPct = round1(
    clamp(
      (govSpendRatio - 1.0) * 18.0 + (nextSnapshot.treasuryDeficitTrn - 0.6) * 2.2,
      -24,
      18,
      0
    )
  );

  const netExportsYoyPct = round1(
    clamp(
      (itcrm - 94) * 0.42 +
        (commodities - 100) * 0.24 +
        (isHarvestSeason ? 4.0 : 0) -
        (isDroughtShock ? 12.0 : 0) -
        Math.max(0, emaeInteranual) * 0.45,
      -30,
      35,
      0
    )
  );

  const aggregateDemand = buildAggregateDemand({
    emaeInteranual,
    realWageIndex: nextRealWage,
    investmentYoyPct,
    publicSpendingYoyPct,
    netExportsYoyPct,
    publicSpendingLevelRatio: govSpendRatio,
    itcrm,
    privateCreditGdp: nextCredit,
  });

  // 5. Sectoral EMAE (% i.a.)
  const constructionIndex = nextSnapshot.structuralWave3?.constructionIndex ?? nextSnapshot.activityIndex;
  const sectoralEmae = buildSectoralEmae({
    emaeInteranual,
    commoditiesIndex: commodities,
    itcrm,
    isDroughtShock,
    isHarvestSeason,
    constructionIndex,
    realWageIndex: nextRealWage,
    policyRateRealPp: realRatePp,
    rigiApprovedCount: rigiCount,
    energyPlanActive,
    importSqueezeActive,
  });

  // 6. Industrial Capacity Utilization Thermometer (UCII %)
  const targetUcii = clamp(
    64.0 +
      (nextPbiRealIndice - 100) * 0.72 +
      sectoralEmae.industriaConstruccionYoyPct * 0.34 -
      (importSqueezeActive ? 3.2 : 0),
    44.0,
    86.5,
    64.0
  );
  const uciiPct = round1(clamp(prev.uciiPct * 0.55 + targetUcii * 0.45, 44.0, 86.5, prev.uciiPct));

  return {
    pbiNominalUSD: nextPbiNominalUSD,
    pbiRealIndice: nextPbiRealIndice,
    emaeMensual,
    emaeInteranual,
    pbiPerCapitaUSD,
    publicDebtTotalUsdB,
    deudaPbiRatio,
    deficitFiscalPbi,
    uciiPct,
    populationMillions: ARGENTINA_POPULATION_MILLIONS,
    trailingRealGdpIndex12m: nextTrailing12m,
    aggregateDemand,
    sectoralEmae,
    driversLastTurn: {
      realGrowthPct: emaeMensual,
      domesticInflationPct,
      fxVariationPct,
      nominalUsdDeltaB,
    },
  };
}
