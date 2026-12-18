import type {
  AggregateDemandBreakdown,
  EconomyMinisterPolicy,
  GdpTrajectoryShape,
  MacroSnapshot,
  NationalAccountsState,
  PolicyDecision,
  ScenarioId,
  SectoralEmaeBreakdown,
} from '../simulation/types';

export const ARGENTINA_POPULATION_MILLIONS = 47;
export const ARGENTINA_BASELINE_GDP_USD_B = 610.0;
export const IBIF_POTENTIAL_THRESHOLD_PCT = 20.0;
export const UCII_OVERHEATING_THRESHOLD_PCT = 82.0;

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
 * Computes exact INDEC Statistical Carryover (Arrastre Estadístico %) for next calendar year:
 * compares the latest seasonally-adjusted real GDP index against the trailing 12-month average.
 */
export function computeStatisticalCarryoverPct(
  trailingRealGdpIndex12m: number[],
  currentRealIndex: number
): number {
  if (!trailingRealGdpIndex12m || trailingRealGdpIndex12m.length === 0) return 0;
  const avg12m =
    trailingRealGdpIndex12m.reduce((acc, v) => acc + v, 0) / trailingRealGdpIndex12m.length;
  if (avg12m <= 0) return 0;
  return round1(clamp(((currentRealIndex / avg12m) - 1) * 100, -18, 18, 0));
}

/**
 * Classifies the macroeconomic cycle trajectory curve ('V', 'Nike', 'L', 'expansion', 'contraction')
 * from the trailing 12-month seasonally-adjusted real GDP series.
 */
export function classifyGdpTrajectory(
  trailingRealGdpIndex12m: number[]
): { shape: GdpTrajectoryShape; label: string } {
  if (!trailingRealGdpIndex12m || trailingRealGdpIndex12m.length < 3) {
    return { shape: 'L', label: 'Estancamiento en L' };
  }

  const series = trailingRealGdpIndex12m;
  const n = series.length;
  const last = series[n - 1];
  const first = series[0];

  // Locate lowest point (trough) and highest peak prior to that trough
  let troughIdx = 0;
  for (let i = 1; i < n; i += 1) {
    if (series[i] < series[troughIdx]) {
      troughIdx = i;
    }
  }
  const troughVal = series[troughIdx];
  let priorPeak = series[0];
  for (let i = 1; i <= troughIdx; i += 1) {
    if (series[i] > priorPeak) priorPeak = series[i];
  }

  const dropFromPeakPct = priorPeak > 0 ? ((troughVal / priorPeak) - 1) * 100 : 0;
  const reboundPct = troughVal > 0 ? ((last / troughVal) - 1) * 100 : 0;
  const monthsSinceTrough = n - 1 - troughIdx;
  const net12mChangePct = first > 0 ? ((last / first) - 1) * 100 : 0;

  if (dropFromPeakPct <= -1.0) {
    if (monthsSinceTrough === 0 || (monthsSinceTrough <= 2 && reboundPct < 0.3)) {
      return { shape: 'contraction', label: 'Contracción en Curso' };
    }
    if (monthsSinceTrough >= 3 && reboundPct < 0.65) {
      return { shape: 'L', label: 'Estancamiento en L' };
    }
    const recoveryRatio = reboundPct / Math.max(1.0, Math.abs(dropFromPeakPct));
    if (reboundPct >= 1.8 && monthsSinceTrough <= 5 && recoveryRatio >= 0.55) {
      return { shape: 'V', label: 'Recuperación en V' };
    }
    if (reboundPct >= 0.35) {
      return { shape: 'Nike', label: 'Recuperación en Nike' };
    }
    return { shape: 'L', label: 'Estancamiento en L' };
  }

  if (net12mChangePct >= 0.5) {
    return { shape: 'expansion', label: 'Expansión Sostenida' };
  }
  if (net12mChangePct <= -0.5) {
    return { shape: 'contraction', label: 'Contracción en Curso' };
  }
  return { shape: 'L', label: 'Estancamiento en L' };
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
  emaeMensual: number;
  emaeTrimestral: number;
  emaeInteranual: number;
  realWageIndex: number;
  investmentYoyPct: number;
  publicSpendingYoyPct: number;
  exportsYoyPct: number;
  importsYoyPct: number;
  publicSpendingLevelRatio: number;
  itcrm: number;
  privateCreditGdp: number;
  uvaStockPctPbi: number;
  countryRiskBps: number;
  rigiApprovedCount: number;
  publicWorksPct: number;
}): AggregateDemandBreakdown {
  const {
    emaeMensual,
    emaeTrimestral,
    emaeInteranual,
    realWageIndex,
    investmentYoyPct,
    publicSpendingYoyPct,
    exportsYoyPct,
    importsYoyPct,
    publicSpendingLevelRatio,
    itcrm,
    privateCreditGdp,
    uvaStockPctPbi,
    countryRiskBps,
    rigiApprovedCount,
    publicWorksPct,
  } = params;

  // IBIF (I) = Construcción + Maquinaria y Equipo; crosses >20% PBI via RIGI, UVA credit & lower Country Risk
  const riskInvestmentBoost = clamp((1150 - countryRiskBps) * 0.0028, -2.8, 2.6, 0);
  const invShare = round1(
    clamp(
      16.2 +
        (privateCreditGdp - 10.5) * 0.34 +
        uvaStockPctPbi * 0.52 +
        rigiApprovedCount * 0.85 +
        riskInvestmentBoost +
        (publicWorksPct - 70) * 0.025 +
        investmentYoyPct * 0.1,
      11.5,
      26.5,
      16.5
    )
  );
  const constructionShareRatio = clamp(0.47 + (uvaStockPctPbi * 0.015) + ((publicWorksPct - 70) * 0.0012), 0.38, 0.58, 0.48);
  const ibifConstructionPctGdp = round1(invShare * constructionShareRatio);
  const ibifEquipmentPctGdp = round1(Math.max(4.0, invShare - ibifConstructionPctGdp));

  const govShare = round1(clamp(15.8 * publicSpendingLevelRatio, 11.0, 21.5, 15.8));

  const exportsShare = round1(
    clamp(16.8 + (itcrm - 95) * 0.075 + exportsYoyPct * 0.06, 12.0, 25.0, 16.8)
  );
  const importsShare = round1(
    clamp(15.0 - (itcrm - 95) * 0.055 + importsYoyPct * 0.075, 10.5, 24.5, 15.0)
  );
  const rawNxShare = round1(clamp(exportsShare - importsShare, -5.5, 8.5, 1.8));
  const consShare = round1(clamp(100 - invShare - govShare - rawNxShare, 54.0, 74.0, 65.9));
  // Ensure shares sum cleanly to 100.0%
  const adjustedNxShare = round1(100 - consShare - invShare - govShare);
  const reconciledImportsShare = round1(clamp(exportsShare - adjustedNxShare, 9.5, 26.0, importsShare));

  // Interannual growth contributions (pp) reconciling Y = C + I + G + X - M -> emaeInteranual
  const invContrib = round2((invShare / 100) * investmentYoyPct);
  const govContrib = round2((govShare / 100) * publicSpendingYoyPct);
  const exportsContrib = round2((exportsShare / 100) * exportsYoyPct);
  // Imports subtract from GDP: positive import growth -> negative contribution to Y
  const importsContrib = round2(-((reconciledImportsShare / 100) * importsYoyPct));
  const nxContrib = round2(exportsContrib + importsContrib);
  const consContrib = round2(emaeInteranual - invContrib - govContrib - nxContrib);

  const consYoy = round1(
    clamp(
      (consContrib / Math.max(50, consShare)) * 100 + (realWageIndex - 96) * 0.06,
      -18,
      18,
      0
    )
  );

  // Scale monthly (m/m) and quarterly (3M) contributions coherently from component dynamics
  const scaleContributions = (targetTotal: number) => {
    const invBase = round2(((invShare / 100) * investmentYoyPct) / 12);
    const govBase = round2(((govShare / 100) * publicSpendingYoyPct) / 12);
    const expBase = round2(((exportsShare / 100) * exportsYoyPct) / 12);
    const impBase = round2(-((reconciledImportsShare / 100) * importsYoyPct) / 12);
    const factor = targetTotal === emaeTrimestral ? 3 : 1;
    const iPp = round2(clamp(invBase * factor, -4.5, 4.5, 0));
    const gPp = round2(clamp(govBase * factor, -3.5, 3.5, 0));
    const xPp = round2(clamp(expBase * factor, -3.5, 3.5, 0));
    const mPp = round2(clamp(impBase * factor, -3.5, 3.5, 0));
    const nxPp = round2(xPp + mPp);
    const cPp = round2(targetTotal - iPp - gPp - nxPp);
    return { cPp, iPp, gPp, xPp, mPp, nxPp };
  };

  const monthly = scaleContributions(emaeMensual);
  const quarterly = scaleContributions(emaeTrimestral);
  const netExportsYoyPct = round1(clamp(exportsYoyPct - importsYoyPct, -35, 35, 0));

  return {
    consumptionSharePct: consShare,
    consumptionContributionPp: consContrib,
    consumptionMonthlyContribPp: monthly.cPp,
    consumptionQuarterlyContribPp: quarterly.cPp,
    consumptionYoyPct: consYoy,
    investmentSharePct: invShare,
    investmentContributionPp: invContrib,
    investmentMonthlyContribPp: monthly.iPp,
    investmentQuarterlyContribPp: quarterly.iPp,
    investmentYoyPct: round1(clamp(investmentYoyPct, -26, 28, 0)),
    ibifConstructionPctGdp,
    ibifEquipmentPctGdp,
    publicSpendingSharePct: govShare,
    publicSpendingContributionPp: govContrib,
    publicSpendingMonthlyContribPp: monthly.gPp,
    publicSpendingQuarterlyContribPp: quarterly.gPp,
    publicSpendingYoyPct: round1(clamp(publicSpendingYoyPct, -24, 18, 0)),
    exportsSharePct: exportsShare,
    exportsYoyPct: round1(clamp(exportsYoyPct, -28, 32, 0)),
    exportsContributionPp: exportsContrib,
    exportsMonthlyContribPp: monthly.xPp,
    exportsQuarterlyContribPp: quarterly.xPp,
    importsSharePct: reconciledImportsShare,
    importsYoyPct: round1(clamp(importsYoyPct, -32, 38, 0)),
    importsContributionPp: importsContrib,
    importsMonthlyContribPp: monthly.mPp,
    importsQuarterlyContribPp: quarterly.mPp,
    netExportsSharePct: adjustedNxShare,
    netExportsContributionPp: nxContrib,
    netExportsMonthlyContribPp: monthly.nxPp,
    netExportsQuarterlyContribPp: quarterly.nxPp,
    netExportsYoyPct,
  };
}

function buildSectoralEmae(params: {
  emaeInteranual: number;
  commoditiesIndex: number;
  itcrm: number;
  isDroughtShock: boolean;
  isHarvestSeason: boolean;
  agroRetentionsPct: number;
  constructionIndex: number;
  uvaStockPctPbi: number;
  publicWorksPct: number;
  importTariffsPct: number;
  antidumpingActive: boolean;
  realWageIndex: number;
  turismoNetoUsdM: number;
  policyRateRealPp: number;
  rigiApprovedCount: number;
  tariffCoveragePct: number;
  energyPlanActive: boolean;
  vacaMuertaConfidencePct: number;
  importSqueezeActive: boolean;
}): SectoralEmaeBreakdown {
  const {
    emaeInteranual,
    commoditiesIndex,
    itcrm,
    isDroughtShock,
    isHarvestSeason,
    agroRetentionsPct,
    constructionIndex,
    uvaStockPctPbi,
    publicWorksPct,
    importTariffsPct,
    antidumpingActive,
    realWageIndex,
    turismoNetoUsdM,
    policyRateRealPp,
    rigiApprovedCount,
    tariffCoveragePct,
    energyPlanActive,
    vacaMuertaConfidencePct,
    importSqueezeActive,
  } = params;

  // 1) Agro y Pesca: sensible a clima/sequía, commodities, ITCRM y retenciones (Derechos de Exportación)
  const retentionEffect = (25 - agroRetentionsPct) * 0.24;
  const agroPescaYoyPct = round1(
    clamp(
      emaeInteranual * 0.5 +
        (commoditiesIndex - 100) * 0.22 +
        (itcrm - 96) * 0.14 +
        retentionEffect +
        (isHarvestSeason ? 3.8 : 0) -
        (isDroughtShock ? 14.5 : 0),
      -28,
      30,
      1.2
    )
  );

  // 2) Industria y Construcción: tasas reales, crédito UVA, apertura comercial/aranceles y obra pública
  const tradeOpennessDrag =
    importTariffsPct < 10 && !antidumpingActive ? -(10 - importTariffsPct) * 0.35 : (antidumpingActive ? 1.1 : 0);
  const publicWorksEffect = (publicWorksPct - 70) * 0.085;
  const uvaConstructionBoost = uvaStockPctPbi * 1.15;
  const industriaConstruccionYoyPct = round1(
    clamp(
      emaeInteranual * 1.2 +
        (constructionIndex - 96) * 0.32 +
        uvaConstructionBoost +
        publicWorksEffect +
        tradeOpennessDrag -
        Math.max(0, policyRateRealPp - 1.5) * 1.1 -
        (importSqueezeActive ? 4.5 : 0),
      -24,
      24,
      -0.8
    )
  );

  // 3) Comercio y Servicios: salario real, consumo y balance turístico (turismo emisivo vs receptivo)
  const tourismBoost = clamp((turismoNetoUsdM + 350) * 0.004, -2.4, 2.4, 0);
  const comercioServiciosYoyPct = round1(
    clamp(
      emaeInteranual * 0.92 +
        (realWageIndex - 96) * 0.34 +
        tourismBoost -
        Math.max(0, policyRateRealPp - 2.0) * 0.42,
      -18,
      18,
      0.0
    )
  );

  // 4) Energía, Minería y Vaca Muerta: RIGI, tarifas de equilibrio e infraestructura energética
  const tariffEquilibriumBoost = clamp((tariffCoveragePct - 65) * 0.095, -3.2, 3.8, 0);
  const vacaMuertaBoost = clamp((vacaMuertaConfidencePct - 60) * 0.08, -2.5, 3.2, 0);
  const energiaMineriaYoyPct = round1(
    clamp(
      3.4 +
        emaeInteranual * 0.32 +
        (commoditiesIndex - 100) * 0.15 +
        (itcrm - 95) * 0.08 +
        rigiApprovedCount * 2.4 +
        tariffEquilibriumBoost +
        vacaMuertaBoost +
        (energyPlanActive ? 3.6 : 0),
      -10,
      28,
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
 * and exact derived ratios (pbiPerCapitaUSD, deudaPbiRatio, deficitFiscalPbi, Arrastre, Output Gap, UCII).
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

  const ref3m = trailingRealGdpIndex12m[Math.max(0, trailingRealGdpIndex12m.length - 4)] ?? pbiRealIndice;
  const emaeTrimestral = round2(clamp(((pbiRealIndice / Math.max(50, ref3m)) - 1) * 100, -15, 15, emaeMensual * 3));
  const arrastreEstadisticoPct = computeStatisticalCarryoverPct(trailingRealGdpIndex12m, pbiRealIndice);
  const trajectory = classifyGdpTrajectory(trailingRealGdpIndex12m);

  // Initial Potential GDP sits slightly above current real GDP (negative/mild output gap at start of stabilization)
  const pbiPotencialIndice = round2(clamp(pbiRealIndice * (1.045 - (act - 96) * 0.004), 92, 145, 104.5));
  const outputGapPct = round2(((pbiRealIndice - pbiPotencialIndice) / pbiPotencialIndice) * 100);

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
  const uvaStockPctPbi = snapshot.structuralWave3?.uvaMortgageStockGdpPct ?? 0.6;
  const countryRiskBps = snapshot.capitalMarkets?.countryRiskBps ?? 1250;
  const policyTem = snapshot.policyRateTem ?? 4.5;
  const realRatePp = policyTem - (snapshot.monthlyInflation ?? 4.0);
  const commodities = snapshot.globalContext?.commoditiesIndex ?? 100;
  const constructionIndex = snapshot.structuralWave3?.constructionIndex ?? act;
  const rigiCount = (snapshot.ministerModeState?.advanced?.rigiProjects ?? []).filter(
    (p) => p.status !== 'available'
  ).length;
  const tariffCoveragePct = snapshot.unionTariff?.tariffCostCoveragePct ?? 68;
  const vacaMuertaConfidencePct = snapshot.ministerModeState?.advanced?.vacaMuertaConfidencePct ?? 62;
  const turismoNetoUsdM = snapshot.structuralWave3?.servicesAndTourismBalanceUsdM ?? -420;
  const importElasticity = round2(clamp(2.75 + (95 - itcrm) * 0.008, 2.5, 3.0, 2.75));
  const exportsYoyPct = round1(clamp((itcrm - 94) * 0.25 + (commodities - 100) * 0.2 + 1.4, -18, 24, 1.8));
  const importsYoyPct = round1(clamp(baselineYoy * importElasticity + (95 - itcrm) * 0.2, -22, 28, baselineYoy * 2.5));

  const aggregateDemand = buildAggregateDemand({
    emaeMensual,
    emaeTrimestral,
    emaeInteranual: baselineYoy,
    realWageIndex,
    investmentYoyPct: round1(baselineYoy * 1.45 - Math.max(0, realRatePp - 1) * 1.2),
    publicSpendingYoyPct: round1(clamp((snapshot.treasuryDeficitTrn ?? 1.0) * 1.6 - 1.2, -12, 8, 0.2)),
    exportsYoyPct,
    importsYoyPct,
    publicSpendingLevelRatio: 1.0,
    itcrm,
    privateCreditGdp,
    uvaStockPctPbi,
    countryRiskBps,
    rigiApprovedCount: rigiCount,
    publicWorksPct: 70,
  });

  const sectoralEmae = buildSectoralEmae({
    emaeInteranual: baselineYoy,
    commoditiesIndex: commodities,
    itcrm,
    isDroughtShock: false,
    isHarvestSeason: false,
    agroRetentionsPct: 25,
    constructionIndex,
    uvaStockPctPbi,
    publicWorksPct: 70,
    importTariffsPct: 12,
    antidumpingActive: Boolean(snapshot.ministerModeState?.advanced?.tradePolicy?.antidumpingActive),
    realWageIndex,
    turismoNetoUsdM,
    policyRateRealPp: realRatePp,
    rigiApprovedCount: rigiCount,
    tariffCoveragePct,
    energyPlanActive: snapshot.ministerModeState?.advanced?.energyInfrastructure?.status === 'active',
    vacaMuertaConfidencePct,
    importSqueezeActive: Boolean(snapshot.structuralWave2?.industrialSuspensionsActive),
  });

  const uciiPct = round1(
    clamp(72.5 + outputGapPct * 1.9 + sectoralEmae.industriaConstruccionYoyPct * 0.22, 38.0, 96.0, 64.5)
  );
  const ibifExpandingPotential = aggregateDemand.investmentSharePct > IBIF_POTENTIAL_THRESHOLD_PCT;
  const overheatingActive = uciiPct > UCII_OVERHEATING_THRESHOLD_PCT && !ibifExpandingPotential;

  return {
    pbiNominalUSD,
    pbiRealIndice,
    pbiPotencialIndice,
    outputGapPct,
    emaeMensual,
    emaeTrimestral,
    emaeInteranual: baselineYoy,
    arrastreEstadisticoPct,
    trajectoryShape: trajectory.shape,
    trajectoryLabel: trajectory.label,
    pbiPerCapitaUSD,
    publicDebtTotalUsdB,
    deudaPbiRatio,
    deficitFiscalPbi,
    uciiPct,
    overheatingActive,
    overheatingInflationPp: 0,
    artificialConsumptionBoom: false,
    artificialConsumptionIpcPp: 0,
    artificialConsumptionImportDrainUsdM: 0,
    importElasticity,
    stopAndGoImportGrowthPct: round2(Math.max(0, emaeMensual) * importElasticity),
    stopAndGoMulcDemandUsdM: Math.round(Math.max(0, emaeMensual) * importElasticity * 55),
    ibifExpandingPotential,
    potentialGrowthMonthlyPct: ibifExpandingPotential ? 0.22 : 0.06,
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
  const pbiPotencialIndice = round2(
    clamp(raw.pbiPotencialIndice ?? base.pbiPotencialIndice, 75, 185, base.pbiPotencialIndice)
  );
  const outputGapPct =
    raw.outputGapPct !== undefined && Number.isFinite(raw.outputGapPct)
      ? round2(clamp(raw.outputGapPct, -25, 25, base.outputGapPct))
      : round2(((pbiRealIndice - pbiPotencialIndice) / Math.max(50, pbiPotencialIndice)) * 100);

  const emaeMensual = round2(clamp(raw.emaeMensual ?? base.emaeMensual, -10, 10, base.emaeMensual));
  const trailing =
    Array.isArray(raw.trailingRealGdpIndex12m) && raw.trailingRealGdpIndex12m.length >= 2
      ? raw.trailingRealGdpIndex12m
          .slice(-12)
          .map((n) => round2(clamp(n, 60, 180, pbiRealIndice)))
      : base.trailingRealGdpIndex12m;
  const ref12m = trailing[0] ?? pbiRealIndice;
  const ref3m = trailing[Math.max(0, trailing.length - 4)] ?? pbiRealIndice;
  const emaeTrimestral =
    raw.emaeTrimestral !== undefined && Number.isFinite(raw.emaeTrimestral)
      ? round2(clamp(raw.emaeTrimestral, -18, 18, base.emaeTrimestral))
      : round2(clamp(((pbiRealIndice / Math.max(50, ref3m)) - 1) * 100, -18, 18, base.emaeTrimestral));
  const emaeInteranual =
    raw.emaeInteranual !== undefined && Number.isFinite(raw.emaeInteranual)
      ? round1(clamp(raw.emaeInteranual, -25, 25, base.emaeInteranual))
      : round1(clamp(((pbiRealIndice / Math.max(50, ref12m)) - 1) * 100, -25, 25, base.emaeInteranual));
  const arrastreEstadisticoPct =
    raw.arrastreEstadisticoPct !== undefined && Number.isFinite(raw.arrastreEstadisticoPct)
      ? round1(clamp(raw.arrastreEstadisticoPct, -18, 18, base.arrastreEstadisticoPct))
      : computeStatisticalCarryoverPct(trailing, pbiRealIndice);
  const traj = raw.trajectoryShape && raw.trajectoryLabel
    ? { shape: raw.trajectoryShape, label: raw.trajectoryLabel }
    : classifyGdpTrajectory(trailing);

  const pbiPerCapitaUSD = Math.round((pbiNominalUSD * 1000) / ARGENTINA_POPULATION_MILLIONS);
  const publicDebtTotalUsdB = computeConsolidatedPublicDebtUsdB(snapshot);
  const deudaPbiRatio = round1((publicDebtTotalUsdB / pbiNominalUSD) * 100);
  const deficitFiscalPbi = computeFiscalResultGdpPct(
    snapshot.treasuryDeficitTrn ?? 1.0,
    pbiNominalUSD,
    snapshot.officialFx ?? 1000
  );
  const uciiPct = round1(clamp(raw.uciiPct ?? base.uciiPct, 0.0, 100.0, base.uciiPct));
  const mergedDemand: AggregateDemandBreakdown = raw.aggregateDemand
    ? { ...base.aggregateDemand, ...raw.aggregateDemand }
    : base.aggregateDemand;
  const ibifExpandingPotential =
    raw.ibifExpandingPotential ?? mergedDemand.investmentSharePct > IBIF_POTENTIAL_THRESHOLD_PCT;
  const overheatingActive =
    raw.overheatingActive ?? (uciiPct > UCII_OVERHEATING_THRESHOLD_PCT && !ibifExpandingPotential);

  return {
    pbiNominalUSD,
    pbiRealIndice,
    pbiPotencialIndice,
    outputGapPct,
    emaeMensual,
    emaeTrimestral,
    emaeInteranual,
    arrastreEstadisticoPct,
    trajectoryShape: traj.shape,
    trajectoryLabel: traj.label,
    pbiPerCapitaUSD,
    publicDebtTotalUsdB,
    deudaPbiRatio,
    deficitFiscalPbi,
    uciiPct,
    overheatingActive,
    overheatingInflationPp: round2(clamp(raw.overheatingInflationPp ?? 0, 0, 4.0, 0)),
    artificialConsumptionBoom: Boolean(raw.artificialConsumptionBoom),
    artificialConsumptionIpcPp: round2(clamp(raw.artificialConsumptionIpcPp ?? 0, 0, 2.5, 0)),
    artificialConsumptionImportDrainUsdM: Math.round(
      clamp(raw.artificialConsumptionImportDrainUsdM ?? 0, 0, 450, 0)
    ),
    importElasticity: round2(clamp(raw.importElasticity ?? base.importElasticity, 2.5, 3.0, 2.75)),
    stopAndGoImportGrowthPct: round2(clamp(raw.stopAndGoImportGrowthPct ?? base.stopAndGoImportGrowthPct, -20, 25, 0)),
    stopAndGoMulcDemandUsdM: Math.round(clamp(raw.stopAndGoMulcDemandUsdM ?? base.stopAndGoMulcDemandUsdM, 0, 600, 0)),
    ibifExpandingPotential,
    potentialGrowthMonthlyPct: round2(clamp(raw.potentialGrowthMonthlyPct ?? base.potentialGrowthMonthlyPct, -0.3, 0.8, 0.06)),
    populationMillions: ARGENTINA_POPULATION_MILLIONS,
    trailingRealGdpIndex12m: trailing,
    aggregateDemand: mergedDemand,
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
  /** Optional monetary emission injected this turn (fiscal + endogenous, Trillions ARS) */
  monetaryEmissionTrn?: number;
}

/**
 * Dynamic monthly recalculation of:
 * - Real GDP (pbiRealIndice, emaeMensual, emaeTrimestral, emaeInteranual, arrastreEstadisticoPct, trajectoryShape)
 * - Potential GDP (pbiPotencialIndice, expanded when IBIF > 20% PBI) & Output Gap (%)
 * - UCII % (0..100) & Overheating Inflation (>82% without IBIF -> real damping + CPI overheating)
 * - Aggregate Demand Y = C + I + G + X - M (monthly, quarterly & annual contributions, Stop-and-Go 2.5x-3.0x import elasticity & MULC USD demand, artificial consumption boom)
 * - Nominal USD GDP, Per Capita GDP, Debt/GDP, Fiscal Result/GDP, and 4 Sectoral EMAE engines.
 */
export function evaluateNationalAccountsTurn(
  input: NationalAccountsTurnInput
): NationalAccountsState {
  const {
    prev,
    prevSnapshot,
    nextSnapshot,
    policy,
    ministerPolicy,
    isDroughtShock,
    isHarvestSeason,
    monetaryEmissionTrn = 0,
  } = input;

  // 1. Real GDP monthly demand pulse (raw EMAE % m/m before capacity ceiling)
  const prevRealWage = prevSnapshot.ministerModeState?.realWageIndex ?? 96;
  const nextRealWage = nextSnapshot.ministerModeState?.realWageIndex ?? prevRealWage;
  const realWageDelta = nextRealWage - prevRealWage;
  const disinflationBoost = clamp((prevSnapshot.monthlyInflation - nextSnapshot.monthlyInflation) * 0.08, -0.35, 0.45, 0);
  const realWageSignal = clamp((nextRealWage - 96) * 0.025 + realWageDelta * 0.12 + disinflationBoost, -1.0, 1.1, 0);

  const realRatePp = nextSnapshot.policyRateTem - nextSnapshot.monthlyInflation;
  const rateDragSignal = clamp(-(realRatePp - 0.8) * 0.11, -0.85, 0.45, 0);

  const prevCredit = prevSnapshot.creditoPrivadoPBI ?? prevSnapshot.crowdingOut?.privateCreditPctGdp ?? 10.5;
  const nextCredit = nextSnapshot.creditoPrivadoPBI ?? nextSnapshot.crowdingOut?.privateCreditPctGdp ?? prevCredit;
  const uvaStockPctPbi = nextSnapshot.structuralWave3?.uvaMortgageStockGdpPct ?? 0.6;
  const creditInvestSignal = clamp(
    (nextCredit - prevCredit) * 0.35 + (nextSnapshot.structuralWave3?.crowdingInActive ? 0.18 : 0) + uvaStockPctPbi * 0.04,
    -0.4,
    0.75,
    0
  );

  const publicWorksPct = ministerPolicy?.publicWorksPct ?? 70;
  const socialSpendingPct = ministerPolicy?.socialAndPensionsPct ?? 85;
  const govSpendRatio = clamp((publicWorksPct * 0.45 + socialSpendingPct * 0.55) / 80, 0.65, 1.35, 1.0);
  const fiscalImpulseSignal = clamp(
    (nextSnapshot.treasuryDeficitTrn - prevSnapshot.treasuryDeficitTrn) * 0.24 + (govSpendRatio - 1.0) * 0.38,
    -0.75,
    0.65,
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

  const activityPctChange =
    ((nextSnapshot.activityIndex - prevSnapshot.activityIndex) / Math.max(60, prevSnapshot.activityIndex)) * 100;

  const fundamentalEmaeMm =
    realWageSignal +
    rateDragSignal +
    creditInvestSignal +
    fiscalImpulseSignal +
    harvestSignal +
    realFxSignal;

  const rawEmaeMensual = round2(
    clamp(activityPctChange * 0.62 + fundamentalEmaeMm * 0.38, -5.8, 4.8, 0)
  );

  // 2. Potential GDP evolution driven by IBIF (>20% PBI expands potential ceiling!)
  const rigiCount = (nextSnapshot.ministerModeState?.advanced?.rigiProjects ?? []).filter(
    (p) => p.status !== 'available'
  ).length;
  const countryRiskBps = nextSnapshot.capitalMarkets?.countryRiskBps ?? 1250;
  const prevIbifShare = prev.aggregateDemand.investmentSharePct;
  const potentialGrowthMonthlyPct = round2(
    prevIbifShare > IBIF_POTENTIAL_THRESHOLD_PCT
      ? clamp(0.18 + (prevIbifShare - IBIF_POTENTIAL_THRESHOLD_PCT) * 0.075 + rigiCount * 0.035, 0.18, 0.55, 0.22)
      : prevIbifShare >= 15.5
        ? clamp(0.03 + (prevIbifShare - 15.5) * 0.025, 0.02, 0.15, 0.06)
        : clamp(-0.08 + (prevIbifShare - 11.5) * 0.02, -0.1, 0.02, -0.04)
  );
  const nextPbiPotencialIndice = round2(
    clamp(prev.pbiPotencialIndice * (1 + potentialGrowthMonthlyPct / 100), 80.0, 195.0, prev.pbiPotencialIndice)
  );

  // 3. UCII > 82% Overheating Check: when capacity > 82% without IBIF > 20%, extra demand spills into CPI instead of real output
  const priorUcii = prev.uciiPct;
  const projectedPreCapReal = prev.pbiRealIndice * (1 + rawEmaeMensual / 100);
  const preCapOutputGapPct = ((projectedPreCapReal - nextPbiPotencialIndice) / nextPbiPotencialIndice) * 100;
  const preCapUcii = clamp(72.5 + preCapOutputGapPct * 2.15 + (priorUcii - 72.5) * 0.35, 36.0, 98.0, priorUcii);

  const ibifSufficientForCapacity = prevIbifShare > IBIF_POTENTIAL_THRESHOLD_PCT;
  const overheatingActive = preCapUcii > UCII_OVERHEATING_THRESHOLD_PCT && !ibifSufficientForCapacity;

  let emaeMensual = rawEmaeMensual;
  let overheatingInflationPp = 0;

  if (overheatingActive && rawEmaeMensual > 0.05) {
    const excessUcii = preCapUcii - UCII_OVERHEATING_THRESHOLD_PCT;
    // The further above 82% UCII, the less demand translates into real production (up to 65% damped)
    const realPassThrough = clamp(0.58 - excessUcii * 0.04, 0.22, 0.58, 0.45);
    const dampedRealGrowth = rawEmaeMensual * realPassThrough;
    const spilledDemandPct = rawEmaeMensual - dampedRealGrowth;
    emaeMensual = round2(dampedRealGrowth);
    overheatingInflationPp = round2(
      clamp(0.32 + excessUcii * 0.14 + spilledDemandPct * 0.72, 0.3, 2.4, 0.5)
    );
  } else if (overheatingActive) {
    // Still running hot above 82% even with flat demand -> lingering capacity bottleneck inflation
    overheatingInflationPp = round2(clamp(0.2 + (preCapUcii - UCII_OVERHEATING_THRESHOLD_PCT) * 0.08, 0.2, 1.1, 0.25));
  }

  const nextPbiRealIndice = round2(
    clamp(prev.pbiRealIndice * (1 + emaeMensual / 100), 65.0, 175.0, prev.pbiRealIndice)
  );
  const outputGapPct = round2(((nextPbiRealIndice - nextPbiPotencialIndice) / nextPbiPotencialIndice) * 100);

  // 4. Rolling 12-month trail -> exact YoY, 3M Quarterly, Statistical Carryover (Arrastre) & Cycle Shape
  const ref12mIndex = prev.trailingRealGdpIndex12m[0] ?? prev.pbiRealIndice;
  const nextTrailing12m = [...prev.trailingRealGdpIndex12m.slice(1), nextPbiRealIndice];
  const emaeInteranual = round1(
    clamp(((nextPbiRealIndice / Math.max(50, ref12mIndex)) - 1) * 100, -24.0, 24.0, 0)
  );
  const ref3mIndex = nextTrailing12m[Math.max(0, nextTrailing12m.length - 4)] ?? prev.pbiRealIndice;
  const emaeTrimestral = round2(
    clamp(((nextPbiRealIndice / Math.max(50, ref3mIndex)) - 1) * 100, -16.0, 16.0, emaeMensual * 3)
  );
  const arrastreEstadisticoPct = computeStatisticalCarryoverPct(nextTrailing12m, nextPbiRealIndice);
  const trajectory = classifyGdpTrajectory(nextTrailing12m);

  // 5. Artificial Consumption Boom check (emission or repressed tariffs fueling consumption)
  const tariffCoveragePct = nextSnapshot.unionTariff?.tariffCostCoveragePct ?? 68;
  const heavyEmission = monetaryEmissionTrn > 1.0 || Boolean(policy.treasuryAssistance);
  const repressedTariffs = tariffCoveragePct < 58;
  const artificialConsumptionBoom =
    (heavyEmission || repressedTariffs) && (rawEmaeMensual > 0.1 || realWageSignal > 0.1);
  const artificialConsumptionIpcPp = artificialConsumptionBoom
    ? round2(
        clamp(
          (heavyEmission ? 0.35 + Math.min(0.45, monetaryEmissionTrn * 0.14) : 0) +
            (repressedTariffs ? (58 - tariffCoveragePct) * 0.018 : 0),
          0.25,
          1.15,
          0.35
        )
      )
    : 0;
  const artificialConsumptionImportDrainUsdM = artificialConsumptionBoom
    ? Math.round(
        clamp(
          75 + (heavyEmission ? 65 : 0) + (repressedTariffs ? (58 - tariffCoveragePct) * 3.2 : 0),
          60,
          240,
          95
        )
      )
    : 0;

  // 6. External Constraint (Stop-and-Go): import elasticity ~2.5x to 3.0x domestic GDP growth
  const importTariffsPct = ministerPolicy?.fxTaxAndTariffsPct ?? 12;
  const importQuotasActive = Boolean(policy.cepoLayers?.importQuotas);
  const importElasticity = round2(
    clamp(
      2.75 +
        (95 - itcrm) * 0.008 +
        (12 - importTariffsPct) * 0.012 -
        (importQuotasActive ? 0.18 : 0),
      2.5,
      3.0,
      2.75
    )
  );
  const stopAndGoImportGrowthPct = round2(
    clamp(
      emaeMensual * importElasticity + (artificialConsumptionBoom ? 0.9 : 0),
      -18,
      20,
      0
    )
  );
  // Every +1% import volume growth pulls ~USD 55M/mo on Argentina's ~$5.5B/mo import bill (capped for balance)
  const stopAndGoMulcDemandUsdM = Math.round(
    clamp(Math.max(0, stopAndGoImportGrowthPct) * 55, 0, 420, 0)
  );

  // 7. Nominal USD GDP recalculation (incorporating overheating/artificial CPI if present)
  const prevFx = Math.max(1, prevSnapshot.officialFx);
  const nextFx = Math.max(1, nextSnapshot.officialFx);
  const fxVariationPct = round2(((nextFx - prevFx) / prevFx) * 100);
  const domesticInflationPct = round2(
    nextSnapshot.monthlyInflation + overheatingInflationPp + artificialConsumptionIpcPp
  );

  const realFactor = 1 + emaeMensual / 100;
  const domesticDeflatorFactor = 1 + (domesticInflationPct * 0.92) / 100;
  const fxFactor = Math.max(0.4, 1 + fxVariationPct / 100);

  const nextPbiNominalUSD = round1(
    clamp(prev.pbiNominalUSD * realFactor * (domesticDeflatorFactor / fxFactor), 260.0, 1250.0, prev.pbiNominalUSD)
  );
  const nominalUsdDeltaB = round1(nextPbiNominalUSD - prev.pbiNominalUSD);

  // 8. Per Capita GDP, Debt/GDP, and Fiscal Result/GDP
  const pbiPerCapitaUSD = Math.round((nextPbiNominalUSD * 1000) / ARGENTINA_POPULATION_MILLIONS);
  const publicDebtTotalUsdB = computeConsolidatedPublicDebtUsdB(nextSnapshot);
  const deudaPbiRatio = round1((publicDebtTotalUsdB / nextPbiNominalUSD) * 100);
  const deficitFiscalPbi = computeFiscalResultGdpPct(
    nextSnapshot.treasuryDeficitTrn,
    nextPbiNominalUSD,
    nextFx
  );

  // 9. Aggregate Demand Y = C + I + G + X - M
  const energyPlanActive = nextSnapshot.ministerModeState?.advanced?.energyInfrastructure?.status === 'active';
  const importSqueezeActive =
    Boolean(nextSnapshot.structuralWave2?.industrialSuspensionsActive) || importQuotasActive;

  const investmentYoyPct = round1(
    clamp(
      emaeInteranual * 1.55 +
        (nextCredit - 10.5) * 1.15 +
        uvaStockPctPbi * 1.4 +
        rigiCount * 2.5 +
        (1150 - countryRiskBps) * 0.005 -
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

  const agroRetentionsPct = ministerPolicy?.agroRetentionsPct ?? 25;
  const exportsYoyPct = round1(
    clamp(
      (itcrm - 94) * 0.34 +
        (commodities - 100) * 0.24 +
        (25 - agroRetentionsPct) * 0.16 +
        (isHarvestSeason ? 4.2 : 0) +
        (energyPlanActive ? 3.2 : 0) +
        rigiCount * 1.2 -
        (isDroughtShock ? 12.5 : 0),
      -26,
      30,
      1.0
    )
  );

  // Stop-and-Go YoY import elasticity (~2.5x-3.0x domestic GDP growth)
  const importsYoyPct = round1(
    clamp(
      emaeInteranual * importElasticity +
        (95 - itcrm) * 0.25 +
        (artificialConsumptionBoom ? 3.5 : 0) -
        (importSqueezeActive ? 6.5 : 0),
      -30,
      36,
      0
    )
  );

  const aggregateDemand = buildAggregateDemand({
    emaeMensual,
    emaeTrimestral,
    emaeInteranual,
    realWageIndex: nextRealWage,
    investmentYoyPct,
    publicSpendingYoyPct,
    exportsYoyPct,
    importsYoyPct,
    publicSpendingLevelRatio: govSpendRatio,
    itcrm,
    privateCreditGdp: nextCredit,
    uvaStockPctPbi,
    countryRiskBps,
    rigiApprovedCount: rigiCount,
    publicWorksPct,
  });

  // 10. 4 Sectoral EMAE Engines (% i.a.)
  const constructionIndex = nextSnapshot.structuralWave3?.constructionIndex ?? nextSnapshot.activityIndex;
  const vacaMuertaConfidencePct = nextSnapshot.ministerModeState?.advanced?.vacaMuertaConfidencePct ?? 62;
  const turismoNetoUsdM = nextSnapshot.structuralWave3?.servicesAndTourismBalanceUsdM ?? -420;
  const antidumpingActive = Boolean(nextSnapshot.ministerModeState?.advanced?.tradePolicy?.antidumpingActive);

  const sectoralEmae = buildSectoralEmae({
    emaeInteranual,
    commoditiesIndex: commodities,
    itcrm,
    isDroughtShock,
    isHarvestSeason,
    agroRetentionsPct,
    constructionIndex,
    uvaStockPctPbi,
    publicWorksPct,
    importTariffsPct,
    antidumpingActive,
    realWageIndex: nextRealWage,
    turismoNetoUsdM,
    policyRateRealPp: realRatePp,
    rigiApprovedCount: rigiCount,
    tariffCoveragePct,
    energyPlanActive,
    vacaMuertaConfidencePct,
    importSqueezeActive,
  });

  // 11. Industrial Capacity Utilization Thermometer (UCII %, 0..100) coupled to Output Gap & IBIF
  const targetUcii = clamp(
    72.5 +
      outputGapPct * 2.15 +
      sectoralEmae.industriaConstruccionYoyPct * 0.25 -
      (importSqueezeActive ? 3.2 : 0),
    36.0,
    96.0,
    66.0
  );
  const uciiPct = round1(clamp(prev.uciiPct * 0.45 + targetUcii * 0.55, 0.0, 100.0, prev.uciiPct));
  const ibifExpandingPotential = aggregateDemand.investmentSharePct > IBIF_POTENTIAL_THRESHOLD_PCT;

  return {
    pbiNominalUSD: nextPbiNominalUSD,
    pbiRealIndice: nextPbiRealIndice,
    pbiPotencialIndice: nextPbiPotencialIndice,
    outputGapPct,
    emaeMensual,
    emaeTrimestral,
    emaeInteranual,
    arrastreEstadisticoPct,
    trajectoryShape: trajectory.shape,
    trajectoryLabel: trajectory.label,
    pbiPerCapitaUSD,
    publicDebtTotalUsdB,
    deudaPbiRatio,
    deficitFiscalPbi,
    uciiPct,
    overheatingActive: overheatingActive || (uciiPct > UCII_OVERHEATING_THRESHOLD_PCT && !ibifExpandingPotential),
    overheatingInflationPp,
    artificialConsumptionBoom,
    artificialConsumptionIpcPp,
    artificialConsumptionImportDrainUsdM,
    importElasticity,
    stopAndGoImportGrowthPct,
    stopAndGoMulcDemandUsdM,
    ibifExpandingPotential,
    potentialGrowthMonthlyPct,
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
