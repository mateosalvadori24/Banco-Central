import type {
  EconomyMinisterPolicy,
  MacroSnapshot,
  PendingPutsExecutionDilemma,
  PolicyDecision,
  PutsExecutionChoice,
  StructuralMechanicsState,
} from '../simulation/types';
import { tnaToTem } from '../simulation/scenarios';

function clamp(v: number, min: number, max: number, fallback: number): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) return fallback;
  return Math.max(min, Math.min(max, v));
}

function round1(v: number): number {
  return Math.round(v * 10) / 10;
}

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

/**
 * Operational BM / GDP floor below which transactional ARS liquidity chokes SME payment chains.
 */
export const BASE_MONEY_TO_GDP_FLOOR_PCT = 4.2;

/**
 * FX gap threshold above which importers & price-setters anchor lists to MEP/CCL ("Dólar de Reposición").
 */
export const REPLACEMENT_DOLLAR_GAP_THRESHOLD_PCT = 25;

/**
 * Creates a calibrated initial StructuralMechanicsState from a MacroSnapshot.
 */
export function createInitialStructuralMechanics(
  snapshot: Pick<
    MacroSnapshot,
    | 'monetaryBaseTrn'
    | 'remuneratedLiabilitiesTrn'
    | 'fxGap'
    | 'monthlyInflation'
    | 'policyRateTna'
    | 'itcrm'
    | 'netReservesUsdM'
    | 'activityIndex'
    | 'capitalMarkets'
    | 'ministerModeState'
    | 'unionTariff'
  >
): StructuralMechanicsState {
  const baseTrn = clamp(snapshot.monetaryBaseTrn, 2, 120, 14);
  const remunTrn = clamp(snapshot.remuneratedLiabilitiesTrn, 0, 120, 12);
  const fxGap = clamp(snapshot.fxGap, 0, 250, 20);
  const itcrm = clamp(snapshot.itcrm, 45, 190, 95);
  const policyRateTna = clamp(snapshot.policyRateTna, 5, 1000, 60);
  const riskBps = clamp(snapshot.capitalMarkets?.countryRiskBps ?? 1200, 220, 4800, 1200);

  // 1. Silobolsas stock (Mt): higher when fxGap is wide or ITCRM is lagging
  const silobolsasStock = round1(
    clamp(10.5 + (fxGap > 30 ? (fxGap - 30) * 0.14 : 0) + (itcrm < 88 ? (88 - itcrm) * 0.15 : 0), 5.5, 28, 12.0)
  );
  const pesoMonthlyYield = tnaToTem(policyRateTna);
  const fxExpectationMonthly = 2.0 + fxGap * 0.09;
  const agroArbitrageSpreadPct = round2(pesoMonthlyYield - fxExpectationMonthly);

  // 2. Monetary Base / GDP (%) & Bounced Checks Index
  // Calibrate baseline BM/PBI near 5.4% (typical Argentine post-crisis monetization)
  const initialBmGdpPct = 5.4;
  const nominalGdpAnnualTrn = round2(Math.max(40, baseTrn / (initialBmGdpPct / 100)));
  const bouncedChecksIndexPct = 1.1;

  // 3. Repressed inflation cushion (%)
  const tariffCov = snapshot.unionTariff?.tariffCostCoveragePct ?? 62;
  const initialRepressed = round1(
    clamp(
      (itcrm < 92 ? (92 - itcrm) * 0.22 : 0) +
        (tariffCov < 70 ? (70 - tariffCov) * 0.12 : 0) +
        (fxGap > 35 ? (fxGap - 35) * 0.08 : 0),
      0,
      24,
      3.5
    )
  );

  // 4. Bank Sovereign Exposure & BCRA Puts Stock
  const putsStockTrn = round2(clamp(remunTrn * 0.26, 0.8, 18, 3.5));
  const bankSovereignExposurePct = round1(
    clamp(32 + (remunTrn / Math.max(4, baseTrn)) * 12, 24, 68, 42)
  );
  const treasuryBondParityPct = round1(
    clamp(94 - Math.max(0, riskBps - 700) * 0.015, 48, 100, 84)
  );
  const putsRiskPct = Math.round(
    clamp(
      (treasuryBondParityPct < 80 ? (80 - treasuryBondParityPct) * 2.2 : 8) +
        (riskBps > 1500 ? (riskBps - 1500) * 0.025 : 0),
      5,
      92,
      18
    )
  );

  // 5. Dual Labor Market & ANSES
  const informalShare = round1(
    clamp(snapshot.ministerModeState?.advanced?.informalityPct ?? 38.5, 22, 62, 38.5)
  );
  const formalPrivateEmploymentIdx = round1(
    clamp(100 - (informalShare - 38.5) * 0.65, 76, 118, 100)
  );

  // 6. Replacement Dollar ("Dólar de Reposición") when fxGap > 25%
  const replacementDollarActive = fxGap > REPLACEMENT_DOLLAR_GAP_THRESHOLD_PCT;
  const replacementDollarSharePct = replacementDollarActive
    ? Math.round(clamp(18 + (fxGap - REPLACEMENT_DOLLAR_GAP_THRESHOLD_PCT) * 1.15, 18, 85, 25))
    : 0;
  const replacementDollarInflationPp = replacementDollarActive
    ? round2(clamp((fxGap - REPLACEMENT_DOLLAR_GAP_THRESHOLD_PCT) * 0.038 + 0.35, 0.35, 2.85, 0.6))
    : 0;

  const activeAlertsSummary: string[] = [];
  if (replacementDollarActive) {
    activeAlertsSummary.push(
      `Dólar de Reposición activo (brecha ${fxGap.toFixed(1)}% > 25%): ${replacementDollarSharePct}% de listas siguen al MEP/CCL.`
    );
  }
  if (agroArbitrageSpreadPct < -0.5) {
    activeAlertsSummary.push(
      `Retención en Silobolsas (${silobolsasStock.toFixed(1)} Mt): la tasa en pesos pierde contra la expectativa cambiaria.`
    );
  }
  if (initialRepressed >= 8) {
    activeAlertsSummary.push(
      `Inflación Reprimida acumulada (${initialRepressed.toFixed(1)}%): riesgo de traslado brusco al corregir tarifas o dólar.`
    );
  }

  return {
    silobolsasStock,
    silobolsasDeltaMt: 0,
    agroArbitrageSpreadPct,
    silobolsasFxImpactUsdM: 0,
    agroHoardingAlert: agroArbitrageSpreadPct < -0.5,

    nominalGdpAnnualTrn,
    baseMoneyToGdpPct: initialBmGdpPct,
    bouncedChecksIndexPct,
    paymentChainAlert: false,
    paymentChainActivityDragPts: 0,

    inflacionReprimida: initialRepressed,
    repressedDeltaPct: 0,
    repressedReleasedThisTurnPp: 0,
    repressedStatusNote:
      initialRepressed >= 8
        ? 'Atraso acumulado en tarifas/dólar oficial listo para sincerarse.'
        : 'Precios relativos sin desajuste crítico acumulado.',
    repressedAlert: initialRepressed >= 8,

    putsStockTrn,
    bankSovereignExposurePct,
    treasuryBondParityPct,
    putsRiskPct,
    putsAlert: putsRiskPct >= 55,
    putsCooldownTurns: 0,
    pendingPutsExecution: null,
    lastPutsNotice: null,

    formalPrivateEmploymentIdx,
    informalEmploymentSharePct: informalShare,
    informalityDeltaPp: 0,
    ansesBalanceImpactTrn: 0,
    laborInformalityAlert: informalShare >= 43,

    replacementDollarActive,
    replacementDollarSharePct,
    replacementDollarInflationPp,

    activeAlertsSummary,
  };
}

/**
 * Safely normalizes an existing or partial StructuralMechanicsState so saves/snapshots never break.
 */
export function normalizeStructuralMechanicsState(
  raw: Partial<StructuralMechanicsState> | undefined,
  snapshot: Pick<
    MacroSnapshot,
    | 'monetaryBaseTrn'
    | 'remuneratedLiabilitiesTrn'
    | 'fxGap'
    | 'monthlyInflation'
    | 'policyRateTna'
    | 'itcrm'
    | 'netReservesUsdM'
    | 'activityIndex'
    | 'capitalMarkets'
    | 'ministerModeState'
    | 'unionTariff'
  >
): StructuralMechanicsState {
  const fallback = createInitialStructuralMechanics(snapshot);
  if (!raw || typeof raw !== 'object') return fallback;

  const silobolsasStock = round1(clamp(raw.silobolsasStock ?? fallback.silobolsasStock, 0, 45, fallback.silobolsasStock));
  const inflacionReprimida = round1(
    clamp(raw.inflacionReprimida ?? fallback.inflacionReprimida, 0, 45, fallback.inflacionReprimida)
  );
  const nominalGdpAnnualTrn = round2(
    clamp(raw.nominalGdpAnnualTrn ?? fallback.nominalGdpAnnualTrn, 20, 50000, fallback.nominalGdpAnnualTrn)
  );
  const baseMoneyToGdpPct = round2(
    clamp(raw.baseMoneyToGdpPct ?? fallback.baseMoneyToGdpPct, 1.0, 22.0, fallback.baseMoneyToGdpPct)
  );
  const bouncedChecksIndexPct = round2(
    clamp(raw.bouncedChecksIndexPct ?? fallback.bouncedChecksIndexPct, 0.5, 9.5, fallback.bouncedChecksIndexPct)
  );
  const putsStockTrn = round2(clamp(raw.putsStockTrn ?? fallback.putsStockTrn, 0, 45, fallback.putsStockTrn));
  const bankSovereignExposurePct = round1(
    clamp(raw.bankSovereignExposurePct ?? fallback.bankSovereignExposurePct, 10, 82, fallback.bankSovereignExposurePct)
  );
  const treasuryBondParityPct = round1(
    clamp(raw.treasuryBondParityPct ?? fallback.treasuryBondParityPct, 32, 104, fallback.treasuryBondParityPct)
  );
  const putsRiskPct = Math.round(clamp(raw.putsRiskPct ?? fallback.putsRiskPct, 0, 100, fallback.putsRiskPct));
  const formalPrivateEmploymentIdx = round1(
    clamp(raw.formalPrivateEmploymentIdx ?? fallback.formalPrivateEmploymentIdx, 65, 130, fallback.formalPrivateEmploymentIdx)
  );
  const informalEmploymentSharePct = round1(
    clamp(raw.informalEmploymentSharePct ?? fallback.informalEmploymentSharePct, 18, 68, fallback.informalEmploymentSharePct)
  );

  return {
    silobolsasStock,
    silobolsasDeltaMt: round1(clamp(raw.silobolsasDeltaMt ?? 0, -12, 12, 0)),
    agroArbitrageSpreadPct: round2(clamp(raw.agroArbitrageSpreadPct ?? fallback.agroArbitrageSpreadPct, -30, 30, fallback.agroArbitrageSpreadPct)),
    silobolsasFxImpactUsdM: Math.round(clamp(raw.silobolsasFxImpactUsdM ?? 0, -1500, 1500, 0)),
    agroHoardingAlert: Boolean(raw.agroHoardingAlert),

    nominalGdpAnnualTrn,
    baseMoneyToGdpPct,
    bouncedChecksIndexPct,
    paymentChainAlert: Boolean(raw.paymentChainAlert),
    paymentChainActivityDragPts: round2(clamp(raw.paymentChainActivityDragPts ?? 0, -4, 1, 0)),

    inflacionReprimida,
    repressedDeltaPct: round1(clamp(raw.repressedDeltaPct ?? 0, -20, 15, 0)),
    repressedReleasedThisTurnPp: round2(clamp(raw.repressedReleasedThisTurnPp ?? 0, 0, 10, 0)),
    repressedStatusNote:
      typeof raw.repressedStatusNote === 'string' && raw.repressedStatusNote.trim().length > 0
        ? raw.repressedStatusNote
        : fallback.repressedStatusNote,
    repressedAlert: Boolean(raw.repressedAlert),

    putsStockTrn,
    bankSovereignExposurePct,
    treasuryBondParityPct,
    putsRiskPct,
    putsAlert: Boolean(raw.putsAlert),
    putsCooldownTurns: Math.max(0, Math.round(raw.putsCooldownTurns ?? 0)),
    pendingPutsExecution: raw.pendingPutsExecution ?? null,
    lastPutsNotice: raw.lastPutsNotice ?? null,

    formalPrivateEmploymentIdx,
    informalEmploymentSharePct,
    informalityDeltaPp: round2(clamp(raw.informalityDeltaPp ?? 0, -5, 5, 0)),
    ansesBalanceImpactTrn: round2(clamp(raw.ansesBalanceImpactTrn ?? 0, -2.5, 2.5, 0)),
    laborInformalityAlert: Boolean(raw.laborInformalityAlert),

    replacementDollarActive: Boolean(raw.replacementDollarActive ?? fallback.replacementDollarActive),
    replacementDollarSharePct: Math.round(
      clamp(raw.replacementDollarSharePct ?? fallback.replacementDollarSharePct, 0, 90, fallback.replacementDollarSharePct)
    ),
    replacementDollarInflationPp: round2(
      clamp(raw.replacementDollarInflationPp ?? fallback.replacementDollarInflationPp, 0, 4.5, fallback.replacementDollarInflationPp)
    ),

    activeAlertsSummary: Array.isArray(raw.activeAlertsSummary) ? raw.activeAlertsSummary.slice(0, 6) : fallback.activeAlertsSummary,
  };
}

export interface EvaluateStructuralMechanicsInput {
  prev: StructuralMechanicsState;
  nextMonth: number;
  policy: PolicyDecision;
  ministerPolicy?: EconomyMinisterPolicy;
  prevPolicyRateTna: number;
  nextPolicyRateTna: number;
  officialDevalPct: number;
  monthlyInflation: number;
  fxGap: number;
  itcrm: number;
  monetaryBaseTrn: number;
  remuneratedLiabilitiesTrn: number;
  prevActivityIndex: number;
  activityIndex: number;
  netReservesUsdM: number;
  treasuryDeficitTrn: number;
  countryRiskBps: number;
  depositFlightRiskPct: number;
  isHarvestSeason: boolean;
  specialExportDollarActive: boolean;
  ministerExportWindowActive: boolean;
  tariffCoveragePct: number;
  prevTariffCoveragePct: number;
  subsidiesIndexPct: number;
  fuelTaxIndexPct: number;
  tariffFrozen: boolean;
  selectiveDefaultActive: boolean;
  rolloverFailureStreak: number;
  reprofileRiskActive: boolean;
  isPreview?: boolean;
}

export interface EvaluateStructuralMechanicsResult {
  nextState: StructuralMechanicsState;
  reservesDeltaUsdM: number;
  inflationDeltaPp: number;
  activityDeltaPts: number;
  fxGapDeltaPp: number;
  treasuryDeficitDeltaTrn: number;
  monetaryBaseDeltaTrn: number;
  countryRiskDeltaBps: number;
  banksDeltaPts: number;
  exportersDeltaPts: number;
  credibilityDeltaPts: number;
  /** Structured causal notes for KPI tooltips / Board Minutes */
  inflationBreakdownNotes: Array<{ label: string; value: number }>;
  reservesBreakdownNotes: Array<{ label: string; value: number }>;
  activityBreakdownNotes: Array<{ label: string; value: number }>;
}

/**
 * Pure deterministic evaluator for all 6 structural Argentine macroeconomic mechanics.
 * Operates uniformly for both BCRA President and Economy Minister roles.
 */
export function evaluateStructuralMechanicsTurn(
  input: EvaluateStructuralMechanicsInput
): EvaluateStructuralMechanicsResult {
  const { prev } = input;
  let reservesDeltaUsdM = 0;
  let inflationDeltaPp = 0;
  let activityDeltaPts = 0;
  let fxGapDeltaPp = 0;
  let treasuryDeficitDeltaTrn = 0;
  let monetaryBaseDeltaTrn = 0;
  let countryRiskDeltaBps = 0;
  let banksDeltaPts = 0;
  let exportersDeltaPts = 0;
  let credibilityDeltaPts = 0;

  const inflationBreakdownNotes: Array<{ label: string; value: number }> = [];
  const reservesBreakdownNotes: Array<{ label: string; value: number }> = [];
  const activityBreakdownNotes: Array<{ label: string; value: number }> = [];
  const activeAlertsSummary: string[] = [];

  // ==========================================================================
  // 1. STOCK EN SILOBOLSAS Y ARBITRAJE DEL AGRO
  // ==========================================================================
  const pesoMonthlyYieldPct = tnaToTem(input.nextPolicyRateTna);
  const crawlPct = clamp(input.policy.crawlingPegRatePct ?? input.officialDevalPct, 0, 40, 2);
  // Producers compare monthly ARS return vs expected depreciation (crawl + gap pressure)
  const fxDevalExpectationMonthlyPct = crawlPct + Math.max(0, input.fxGap) * 0.095;
  const agroArbitrageSpreadPct = round2(pesoMonthlyYieldPct - fxDevalExpectationMonthlyPct);
  const hasExportWindow = input.specialExportDollarActive || input.ministerExportWindowActive;
  const harvestMult = input.isHarvestSeason ? 1.85 : 0.72;

  let silobolsasDeltaMt = 0;
  let silobolsasFxImpactUsdM = 0;

  if (hasExportWindow && prev.silobolsasStock > 3) {
    // Differential export window unlocks silobolsas rapidly.
    // When Special Export Dollar is already crediting headline inflows in macroEngine,
    // apply a modest incremental silobolsas bonus to avoid double-counting reserves.
    const liquidateMt = Math.min(prev.silobolsasStock - 2.0, (2.6 + prev.silobolsasStock * 0.14) * (input.isHarvestSeason ? 1.25 : 1.0));
    silobolsasDeltaMt = -round1(Math.max(1.2, liquidateMt));
    const usdPerMt = input.specialExportDollarActive && !input.ministerExportWindowActive ? 58 : 145;
    silobolsasFxImpactUsdM = Math.round(Math.abs(silobolsasDeltaMt) * usdPerMt);
    exportersDeltaPts += 2;
  } else if (agroArbitrageSpreadPct < -0.4) {
    // ARS TNA loses against crawling + FX gap expectation -> hoard in silobolsas
    const intensity = Math.min(3.5, Math.abs(agroArbitrageSpreadPct) * 0.55 + 0.65);
    const hoardMt = Math.min(45 - prev.silobolsasStock, intensity * harvestMult);
    silobolsasDeltaMt = round1(hoardMt);
    silobolsasFxImpactUsdM = -Math.round(hoardMt * 155);
    if (hoardMt >= 1.5) exportersDeltaPts -= 2;
  } else if (agroArbitrageSpreadPct >= 0.45 && prev.silobolsasStock > 4) {
    // Attractive positive ARS rate beats FX expectations -> orderly liquidation
    const releaseIntensity = Math.min(3.0, agroArbitrageSpreadPct * 0.48 + 0.5);
    const releaseMt = Math.min(prev.silobolsasStock - 3.0, releaseIntensity * harvestMult);
    silobolsasDeltaMt = -round1(releaseMt);
    silobolsasFxImpactUsdM = Math.round(releaseMt * 145);
    if (releaseMt >= 1.2) exportersDeltaPts += 2;
  }

  const nextSilobolsasStock = round1(clamp(prev.silobolsasStock + silobolsasDeltaMt, 0, 45, prev.silobolsasStock));
  const agroHoardingAlert = agroArbitrageSpreadPct < -0.4 && !hasExportWindow && nextSilobolsasStock >= 12;

  reservesDeltaUsdM += silobolsasFxImpactUsdM;
  if (Math.abs(silobolsasFxImpactUsdM) >= 60) {
    reservesBreakdownNotes.push({
      label:
        silobolsasFxImpactUsdM < 0
          ? `Retención en silobolsas (+${silobolsasDeltaMt.toFixed(1)} Mt)`
          : `Liquidación de silobolsas (${silobolsasDeltaMt.toFixed(1)} Mt)`,
      value: silobolsasFxImpactUsdM,
    });
  }
  if (agroHoardingAlert) {
    activeAlertsSummary.push(
      `Silobolsas en alza (${nextSilobolsasStock.toFixed(1)} Mt): spread agro ${agroArbitrageSpreadPct.toFixed(1)} pp frena liquidación MULC (${silobolsasFxImpactUsdM}M USD).`
    );
  }

  // ==========================================================================
  // 2. APRETÓN MONETARIO Y CADENA DE PAGOS (BM / PBI & CHEQUES RECHAZADOS)
  // ==========================================================================
  const realActGrowthRatio =
    input.prevActivityIndex > 0 ? clamp(input.activityIndex / input.prevActivityIndex, 0.9, 1.1, 1) : 1;
  const nominalGrowthMult = (1 + clamp(input.monthlyInflation, -2, 45, 3) / 100) * realActGrowthRatio;
  const nextNominalGdpAnnualTrn = round2(
    clamp(prev.nominalGdpAnnualTrn * nominalGrowthMult, 25, 50000, prev.nominalGdpAnnualTrn)
  );
  const baseMoneyToGdpPct = round2(
    clamp((input.monetaryBaseTrn / Math.max(10, nextNominalGdpAnnualTrn)) * 100, 1.0, 22.0, 5.2)
  );

  // When BM/PBI drops below 4.2% (especially while inflation is moderating without remonetization),
  // transactional liquidity dries up and Bounced Checks Index rises, braking SME activity.
  const isOverSqueezed = baseMoneyToGdpPct < BASE_MONEY_TO_GDP_FLOOR_PCT;
  const disinflationRemonetizationGap = input.monthlyInflation < 8.5 ? 1.2 : 0.85;
  let nextBouncedChecks = prev.bouncedChecksIndexPct;
  let paymentChainActivityDragPts = 0;

  if (isOverSqueezed) {
    const deficitRatio = BASE_MONEY_TO_GDP_FLOOR_PCT - baseMoneyToGdpPct; // e.g. 0.4..2.0 pp below floor
    const checkSpike = (0.35 + deficitRatio * 0.72) * disinflationRemonetizationGap;
    nextBouncedChecks = round2(clamp(prev.bouncedChecksIndexPct + checkSpike, 1.1, 8.8, 2.2));
    paymentChainActivityDragPts = -round2(clamp(0.28 + deficitRatio * 0.62 + (nextBouncedChecks - 1.8) * 0.14, 0.25, 1.85, 0.5));
    activityDeltaPts += paymentChainActivityDragPts;
    activityBreakdownNotes.push({
      label: `Apretón BM/PBI (${baseMoneyToGdpPct.toFixed(1)}%) · Cheques rech. ${nextBouncedChecks.toFixed(1)}%`,
      value: round1(paymentChainActivityDragPts),
    });
  } else {
    // Remonetization restores SME clearing flow
    const recovery = baseMoneyToGdpPct >= 4.6 ? 0.55 : 0.28;
    nextBouncedChecks = round2(clamp(prev.bouncedChecksIndexPct - recovery, 0.9, 8.8, 1.1));
    if (prev.bouncedChecksIndexPct > 2.2 && nextBouncedChecks < prev.bouncedChecksIndexPct) {
      paymentChainActivityDragPts = round2(Math.min(0.45, (prev.bouncedChecksIndexPct - nextBouncedChecks) * 0.25));
      activityDeltaPts += paymentChainActivityDragPts;
    }
  }

  const paymentChainAlert = isOverSqueezed || nextBouncedChecks >= 2.6;
  if (paymentChainAlert) {
    activeAlertsSummary.push(
      `Cadena de Pagos tensionada: BM/PBI en ${baseMoneyToGdpPct.toFixed(1)}% (<4,2%) y Cheques Rechazados en ${nextBouncedChecks.toFixed(1)}%.`
    );
  }

  // ==========================================================================
  // 3. COLCHÓN DE INFLACIÓN REPRIMIDA
  // ==========================================================================
  const fxLagPp = Math.max(0, input.monthlyInflation - input.officialDevalPct - 0.5);
  const tariffLagPp =
    (input.tariffFrozen ? 1.15 : 0) +
    (input.tariffCoveragePct < 65 ? (65 - input.tariffCoveragePct) * 0.032 : 0) +
    (input.subsidiesIndexPct > 105 ? (input.subsidiesIndexPct - 105) * 0.025 : 0) +
    (input.fuelTaxIndexPct < 75 ? (75 - input.fuelTaxIndexPct) * 0.015 : 0);

  const accumulatedThisTurn = round1(clamp(fxLagPp * 0.42 + tariffLagPp, 0, 4.5, 0));

  // Check if relative prices are being corrected OR if reserves/fiscal capacity broke down
  const isFxCorrection =
    input.officialDevalPct > input.monthlyInflation + 2.2 ||
    (input.policy.exchangeRegime === 'free-float' && input.fxGap < 12 && prev.inflacionReprimida > 4);
  const isTariffCorrection =
    input.tariffCoveragePct > input.prevTariffCoveragePct + 2.5 ||
    input.subsidiesIndexPct < 88;
  const isForcedRupture =
    (input.netReservesUsdM < -4200 && prev.inflacionReprimida >= 6) ||
    (input.treasuryDeficitTrn > 2.55 && prev.inflacionReprimida >= 7);

  let nextRepressed = prev.inflacionReprimida;
  let repressedReleasedThisTurnPp = 0;
  let repressedStatusNote = 'Precios relativos equilibrados sin atraso crítico.';

  if ((isFxCorrection || isTariffCorrection || isForcedRupture) && prev.inflacionReprimida >= 1.5) {
    const releaseFraction = isForcedRupture ? 0.52 : isFxCorrection ? 0.42 : 0.28;
    const rawRelease = prev.inflacionReprimida * releaseFraction;
    repressedReleasedThisTurnPp = round2(clamp(rawRelease, 0.4, 7.2, 1.0));
    nextRepressed = round1(clamp(prev.inflacionReprimida - repressedReleasedThisTurnPp + accumulatedThisTurn * 0.25, 0, 45, 0));
    inflationDeltaPp += repressedReleasedThisTurnPp;
    inflationBreakdownNotes.push({
      label: isForcedRupture
        ? 'Ruptura de inflación reprimida (sin subsidios/reservas)'
        : 'Sinceramiento de inflación reprimida (tarifas/dólar)',
      value: round1(repressedReleasedThisTurnPp),
    });
    repressedStatusNote = isForcedRupture
      ? `Ruptura forzada: agotamiento de reservas/caja descargó +${repressedReleasedThisTurnPp.toFixed(1)} pp al IPC.`
      : `Sinceramiento de precios relativos descargó +${repressedReleasedThisTurnPp.toFixed(1)} pp del colchón al IPC.`;
  } else if (accumulatedThisTurn >= 0.4) {
    nextRepressed = round1(clamp(prev.inflacionReprimida + accumulatedThisTurn, 0, 45, prev.inflacionReprimida));
    // Holding down tariffs/FX buys temporary calm today at the cost of tomorrow's cushion
    const temporaryCalmPp = -round2(Math.min(0.75, accumulatedThisTurn * 0.24));
    inflationDeltaPp += temporaryCalmPp;
    if (Math.abs(temporaryCalmPp) >= 0.15) {
      inflationBreakdownNotes.push({
        label: 'Atraso tarifario/cambiario (pisa IPC hoy, suma colchón)',
        value: round1(temporaryCalmPp),
      });
    }
    repressedStatusNote = `Atraso mensual acumuló +${accumulatedThisTurn.toFixed(1)} pp al colchón reprimido.`;
  } else if (prev.inflacionReprimida > 0.3 && input.monthlyInflation < 2.8) {
    // Low-inflation stability slowly absorbs minor repressed pockets
    nextRepressed = round1(Math.max(0, prev.inflacionReprimida - 0.5));
    repressedStatusNote = 'Estabilidad de precios absorbe gradualmente el colchón residual.';
  }

  const repressedDeltaPct = round1(nextRepressed - prev.inflacionReprimida);
  const repressedAlert = nextRepressed >= 8.0 || repressedReleasedThisTurnPp >= 1.2;
  if (repressedAlert) {
    activeAlertsSummary.push(
      repressedReleasedThisTurnPp >= 1.2
        ? `Sinceramiento de Inflación Reprimida: +${repressedReleasedThisTurnPp.toFixed(1)} pp trasladados al IPC (resta ${nextRepressed.toFixed(1)}%).`
        : `Colchón de Inflación Reprimida elevado (${nextRepressed.toFixed(1)}%): riesgo de salto inflacionario al corregir tarifas o dólar.`
    );
  }

  // ==========================================================================
  // 4. DESCALCE BANCARIO Y SEGUROS DE LIQUIDEZ (PUTS)
  // ==========================================================================
  const rateJumpTna = input.nextPolicyRateTna - input.prevPolicyRateTna;
  const sovereignExposureShift =
    (input.treasuryDeficitTrn > 1.2 ? 0.9 : -0.3) +
    (input.policy.sterilizationPct > 65 ? 0.45 : -0.2);
  const nextBankSovereignExposurePct = round1(
    clamp(prev.bankSovereignExposurePct + sovereignExposureShift, 15, 78, prev.bankSovereignExposurePct)
  );

  // Bond parity responds negatively to abrupt rate spikes, reprofiling risk, SD, or country risk jump
  const rateParityShock = rateJumpTna >= 8 ? -(rateJumpTna - 5) * 0.55 : rateJumpTna <= -8 ? 1.8 : 0;
  const riskTargetParity = clamp(96 - Math.max(0, input.countryRiskBps - 650) * 0.017, 42, 100, 82);
  const reprofileParityPenalty = input.selectiveDefaultActive || input.reprofileRiskActive ? -6.5 : 0;
  const nextTreasuryBondParityPct = round1(
    clamp(
      prev.treasuryBondParityPct * 0.55 + riskTargetParity * 0.45 + rateParityShock + reprofileParityPenalty,
      35,
      102,
      prev.treasuryBondParityPct
    )
  );

  // Puts stock scales gently with bank sovereign exposure & remunerated stock
  const putsDrift =
    (input.remuneratedLiabilitiesTrn > 16 ? 0.18 : -0.1) +
    (nextBankSovereignExposurePct > 50 ? 0.22 : -0.08);
  let nextPutsStockTrn = round2(clamp(prev.putsStockTrn + putsDrift, 0, 28, prev.putsStockTrn));

  const putsRiskPct = Math.round(
    clamp(
      (nextTreasuryBondParityPct < 80 ? (80 - nextTreasuryBondParityPct) * 2.1 : 6) +
        (rateJumpTna >= 10 ? (rateJumpTna - 6) * 1.6 : 0) +
        (input.depositFlightRiskPct > 10 ? input.depositFlightRiskPct * 0.75 : 0) +
        (input.selectiveDefaultActive || input.reprofileRiskActive || input.rolloverFailureStreak >= 1 ? 26 : 0),
      4,
      98,
      20
    )
  );

  let nextCooldown = Math.max(0, prev.putsCooldownTurns - 1);
  let pendingPutsExecution: PendingPutsExecutionDilemma | null = prev.pendingPutsExecution;
  let lastPutsNotice = prev.lastPutsNotice;

  // If a Puts dilemma was already pending and the player advanced the turn without clicking,
  // auto-apply a moderate forced partial execution so the system never deadlocks.
  if (!input.isPreview && pendingPutsExecution) {
    const partialEmit = round2(pendingPutsExecution.triggeredAmountTrn * 0.55);
    monetaryBaseDeltaTrn += partialEmit;
    countryRiskDeltaBps += 110;
    banksDeltaPts -= 4;
    nextPutsStockTrn = round2(Math.max(0, nextPutsStockTrn - partialEmit));
    lastPutsNotice = `Ejecución parcial automática de Puts sin respuesta: +$${partialEmit.toFixed(2)} B de emisión de liquidez y +110 pb Riesgo País.`;
    pendingPutsExecution = null;
    nextCooldown = 3;
  }

  // Trigger fresh Puts Execution dilemma when parity collapses / rate spikes / reprofiling looms / deposit stress hits
  const shouldTriggerPuts =
    !input.isPreview &&
    !pendingPutsExecution &&
    nextCooldown === 0 &&
    nextPutsStockTrn >= 1.5 &&
    (putsRiskPct >= 62 ||
      nextTreasuryBondParityPct < 74 ||
      (rateJumpTna >= 15 && nextBankSovereignExposurePct >= 42) ||
      input.reprofileRiskActive ||
      input.selectiveDefaultActive);

  if (shouldTriggerPuts) {
    const triggeredAmountTrn = round2(clamp(nextPutsStockTrn * 0.42, 0.9, 6.5, 1.8));
    const triggerReason =
      input.reprofileRiskActive || input.selectiveDefaultActive
        ? 'Riesgo de reperfilamiento soberano dispara el ejercicio masivo de seguros de liquidez (Puts).'
        : rateJumpTna >= 15
          ? `Suba brusca de tasa (+${Math.round(rateJumpTna)} pp TNA) desplomó las paridades de bonos en cartera bancaria (${nextTreasuryBondParityPct.toFixed(1)}%).`
          : input.depositFlightRiskPct >= 18
            ? 'Retiro de depósitos obliga a los bancos a exigir liquidez ejecutando Puts contra bonos del Tesoro.'
            : `Deterioro de paridades soberanas (${nextTreasuryBondParityPct.toFixed(1)}%) y exposición bancaria (${nextBankSovereignExposurePct.toFixed(0)}%) activan cobertura de Puts.`;

    pendingPutsExecution = {
      triggeredMonth: input.nextMonth,
      triggeredAmountTrn,
      triggerReason,
      estimatedEmissionTrn: triggeredAmountTrn,
      estimatedCountryRiskSpikeBps: Math.round(clamp(220 + triggeredAmountTrn * 42, 240, 460, 310)),
      estimatedBondParityDropPts: round1(clamp(6.5 + triggeredAmountTrn * 1.4, 7, 15, 9)),
    };
  }

  const putsAlert = putsRiskPct >= 55 || Boolean(pendingPutsExecution);
  if (putsAlert) {
    activeAlertsSummary.push(
      pendingPutsExecution
        ? `Ejercicio de Puts pendiente ($${pendingPutsExecution.triggeredAmountTrn.toFixed(2)} B): elegí entre emitir liquidez o dejar caer bonos.`
        : `Descalce bancario / Puts en alerta (riesgo ${putsRiskPct}%, paridad bonos ${nextTreasuryBondParityPct.toFixed(1)}%).`
    );
  }

  // ==========================================================================
  // 5. MERCADO LABORAL DUAL Y CAJA PREVISIONAL (ANSES)
  // ==========================================================================
  const payrollCutLevel = input.ministerPolicy?.payrollChequeCutLevel ?? 0;
  const employerPayrollTaxPct =
    input.ministerPolicy?.taxMatrix?.patronalesPct ??
    (payrollCutLevel === 2 ? 11 : payrollCutLevel === 1 ? 15 : 20);
  const smvmMode = input.ministerPolicy?.smvmUpdateMode ?? 'indexado-ipc';
  const wageMode = input.ministerPolicy?.wageBargainingMode ?? 'pauta-acordada';

  // Pushing payroll taxes above 20% or minimum wage / paritarias above productivity displaces workers into informality
  const payrollTaxPushPp = (employerPayrollTaxPct - 20) * 0.085; // e.g. 26% -> +0.51 pp/m; 14% -> -0.51 pp/m
  const smvmProductivityPushPp =
    smvmMode === 'recuperacion'
      ? input.activityIndex < 99
        ? 0.58
        : 0.24
      : smvmMode === 'prudente'
        ? -0.14
        : 0;
  const wageRecessionPushPp =
    wageMode === 'paritaria-libre' && input.activityIndex < 96
      ? 0.25
      : wageMode === 'techo-paritario'
        ? -0.08
        : 0;
  const activityProductivityDragPp =
    input.activityIndex < 94
      ? (94 - input.activityIndex) * 0.045
      : input.activityIndex > 101
        ? -(input.activityIndex - 101) * 0.04
        : 0;

  const informalityDeltaPp = round2(
    clamp(
      payrollTaxPushPp + smvmProductivityPushPp + wageRecessionPushPp + activityProductivityDragPp,
      -1.4,
      1.8,
      0
    )
  );
  const nextInformalSharePct = round1(
    clamp(prev.informalEmploymentSharePct + informalityDeltaPp, 18, 66, prev.informalEmploymentSharePct)
  );
  const nextFormalPrivateIdx = round1(
    clamp(
      prev.formalPrivateEmploymentIdx - informalityDeltaPp * 0.9 + (realActGrowthRatio - 1) * 18,
      65,
      128,
      prev.formalPrivateEmploymentIdx
    )
  );

  // Direct monthly impact on ANSES pension contributions & primary fiscal result
  // Baseline neutral informality ~38.5%. Each +1 pp above baseline erodes ANSES by ~$0.055B/month
  const structuralInformalityGap = nextInformalSharePct - 38.5;
  const ansesBalanceImpactTrn = round2(
    clamp(-(structuralInformalityGap * 0.055 + informalityDeltaPp * 0.14), -1.65, 1.25, 0)
  );
  // In macroEngine, positive treasuryDeficitTrn = larger deficit, negative = surplus improvement
  treasuryDeficitDeltaTrn += -ansesBalanceImpactTrn;

  const laborInformalityAlert = nextInformalSharePct >= 42.5 || informalityDeltaPp >= 0.45;
  if (laborInformalityAlert) {
    activeAlertsSummary.push(
      `Mercado Laboral Dual: informalidad en ${nextInformalSharePct.toFixed(1)}% erosiona ANSES (${ansesBalanceImpactTrn >= 0 ? '+' : ''}$${ansesBalanceImpactTrn.toFixed(2)} B/m).`
    );
  }

  // ==========================================================================
  // 6. EFECTO "DÓLAR DE REPOSICIÓN" (BRECHA > 25%)
  // ==========================================================================
  const replacementDollarActive = input.fxGap > REPLACEMENT_DOLLAR_GAP_THRESHOLD_PCT;
  const replacementDollarSharePct = replacementDollarActive
    ? Math.round(
        clamp(18 + (input.fxGap - REPLACEMENT_DOLLAR_GAP_THRESHOLD_PCT) * 1.15, 18, 85, 25)
      )
    : 0;
  // Accelerates monthly CPI even when official FX is completely stable
  const replacementDollarInflationPp = replacementDollarActive
    ? round2(
        clamp(
          0.38 + (input.fxGap - REPLACEMENT_DOLLAR_GAP_THRESHOLD_PCT) * 0.036,
          0.38,
          2.85,
          0.65
        )
      )
    : 0;

  if (replacementDollarActive) {
    inflationDeltaPp += replacementDollarInflationPp;
    inflationBreakdownNotes.push({
      label: `Efecto Dólar de Reposición (brecha ${input.fxGap.toFixed(1)}% > 25%)`,
      value: round1(replacementDollarInflationPp),
    });
    activeAlertsSummary.push(
      `Dólar de Reposición activo (${replacementDollarSharePct}% listas a MEP/CCL): +${replacementDollarInflationPp.toFixed(2)} pp al IPC aunque el oficial esté quieto.`
    );
  }

  const nextState: StructuralMechanicsState = {
    silobolsasStock: nextSilobolsasStock,
    silobolsasDeltaMt,
    agroArbitrageSpreadPct,
    silobolsasFxImpactUsdM,
    agroHoardingAlert,

    nominalGdpAnnualTrn: nextNominalGdpAnnualTrn,
    baseMoneyToGdpPct,
    bouncedChecksIndexPct: nextBouncedChecks,
    paymentChainAlert,
    paymentChainActivityDragPts,

    inflacionReprimida: nextRepressed,
    repressedDeltaPct,
    repressedReleasedThisTurnPp,
    repressedStatusNote,
    repressedAlert,

    putsStockTrn: nextPutsStockTrn,
    bankSovereignExposurePct: nextBankSovereignExposurePct,
    treasuryBondParityPct: nextTreasuryBondParityPct,
    putsRiskPct,
    putsAlert,
    putsCooldownTurns: nextCooldown,
    pendingPutsExecution,
    lastPutsNotice,

    formalPrivateEmploymentIdx: nextFormalPrivateIdx,
    informalEmploymentSharePct: nextInformalSharePct,
    informalityDeltaPp,
    ansesBalanceImpactTrn,
    laborInformalityAlert,

    replacementDollarActive,
    replacementDollarSharePct,
    replacementDollarInflationPp,

    activeAlertsSummary: activeAlertsSummary.slice(0, 6),
  };

  return {
    nextState,
    reservesDeltaUsdM,
    inflationDeltaPp: round2(inflationDeltaPp),
    activityDeltaPts: round2(activityDeltaPts),
    fxGapDeltaPp: round1(fxGapDeltaPp),
    treasuryDeficitDeltaTrn: round2(treasuryDeficitDeltaTrn),
    monetaryBaseDeltaTrn: round2(monetaryBaseDeltaTrn),
    countryRiskDeltaBps,
    banksDeltaPts,
    exportersDeltaPts,
    credibilityDeltaPts,
    inflationBreakdownNotes,
    reservesBreakdownNotes,
    activityBreakdownNotes,
  };
}

/**
 * Resolves a pending bank Puts execution dilemma immediately from the dashboard.
 */
export function resolvePutsExecutionChoice(
  snapshot: MacroSnapshot,
  choice: PutsExecutionChoice
): { updatedSnapshot: MacroSnapshot; notice: string } {
  const currentStruct = normalizeStructuralMechanicsState(snapshot.structuralMechanics, snapshot);
  const pending = currentStruct.pendingPutsExecution;
  if (!pending) {
    return {
      updatedSnapshot: snapshot,
      notice: 'No hay ejecuciones de Puts pendientes en este turno.',
    };
  }

  if (choice === 'honor-puts') {
    const emissionTrn = pending.estimatedEmissionTrn;
    const nextBase = round2(snapshot.monetaryBaseTrn + emissionTrn);
    const nextPuts = round2(Math.max(0, currentStruct.putsStockTrn - emissionTrn));
    const nextFxGap = round1(clamp(snapshot.fxGap + emissionTrn * 1.4, 0, 280, snapshot.fxGap));
    const nextParity = round1(clamp(currentStruct.treasuryBondParityPct + 4.5, 35, 102, currentStruct.treasuryBondParityPct));
    const notice = `Puts honrados: se emitió liquidez de emergencia por +$${emissionTrn.toFixed(2)} B para sostener bancos y paridades (+${(emissionTrn * 1.4).toFixed(1)} pp brecha, +6 relación Bancos).`;

    const updatedStruct: StructuralMechanicsState = {
      ...currentStruct,
      putsStockTrn: nextPuts,
      treasuryBondParityPct: nextParity,
      putsRiskPct: Math.max(12, currentStruct.putsRiskPct - 24),
      putsAlert: false,
      putsCooldownTurns: 4,
      pendingPutsExecution: null,
      lastPutsNotice: notice,
      activeAlertsSummary: currentStruct.activeAlertsSummary.filter((a) => !a.includes('Puts')),
    };

    return {
      updatedSnapshot: {
        ...snapshot,
        monetaryBaseTrn: nextBase,
        totalMonetaryStockTrn: round2(nextBase + snapshot.remuneratedLiabilitiesTrn),
        fxGap: nextFxGap,
        financialFx: Number((snapshot.officialFx * (1 + nextFxGap / 100)).toFixed(snapshot.officialFx < 20 ? 2 : 1)),
        sectors: {
          ...snapshot.sectors,
          banks: Math.min(100, snapshot.sectors.banks + 6),
        },
        structuralMechanics: updatedStruct,
      },
      notice,
    };
  }

  // choice === 'deny-puts': Avoid ARS emission, let sovereign bond prices drop & Country Risk spike
  const riskSpike = pending.estimatedCountryRiskSpikeBps;
  const parityDrop = pending.estimatedBondParityDropPts;
  const nextParity = round1(clamp(currentStruct.treasuryBondParityPct - parityDrop, 32, 102, currentStruct.treasuryBondParityPct));
  const nextRisk = Math.round(
    clamp((snapshot.capitalMarkets?.countryRiskBps ?? 1200) + riskSpike, 220, 4800, 1500)
  );
  const nextFxGap = round1(clamp(snapshot.fxGap + 3.2, 0, 280, snapshot.fxGap));
  const notice = `Puts denegados (sin emisión): cero expansión de Base Monetaria, pero desplome de paridades soberanas (-${parityDrop.toFixed(1)} pts) y salto de Riesgo País (+${riskSpike} pb).`;

  const updatedStruct: StructuralMechanicsState = {
    ...currentStruct,
    treasuryBondParityPct: nextParity,
    putsRiskPct: Math.min(95, currentStruct.putsRiskPct + 12),
    putsAlert: true,
    putsCooldownTurns: 4,
    pendingPutsExecution: null,
    lastPutsNotice: notice,
    activeAlertsSummary: currentStruct.activeAlertsSummary.filter((a) => !a.includes('Puts')),
  };

  return {
    updatedSnapshot: {
      ...snapshot,
      fxGap: nextFxGap,
      financialFx: Number((snapshot.officialFx * (1 + nextFxGap / 100)).toFixed(snapshot.officialFx < 20 ? 2 : 1)),
      credibility: Math.max(0, snapshot.credibility - 6),
      capitalMarkets: snapshot.capitalMarkets
        ? {
            ...snapshot.capitalMarkets,
            countryRiskBps: nextRisk,
          }
        : snapshot.capitalMarkets,
      sectors: {
        ...snapshot.sectors,
        banks: Math.max(0, snapshot.sectors.banks - 12),
      },
      structuralMechanics: updatedStruct,
    },
    notice,
  };
}
