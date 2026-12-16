import type {
  CammesaEnergyState,
  EconomyMinisterPolicy,
  IvaBasicBasketRatePct,
  MacroSnapshot,
  MinisterCrossImpactPreview,
  PensionMobilityFormula,
  RegionalBlocId,
  SovereignMaturityPoint24M,
  TariffSegmentationMode,
  TariffSegmentSubsidies,
  TaxMatrixConfig,
} from '../simulation/types';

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
// 1. Secretaría de Hacienda e Ingresos Públicos (ARCA): Matriz de 8 Impuestos + Laffer
// ============================================================================

export const DEFAULT_TAX_MATRIX: TaxMatrixConfig = {
  ivaGeneralPct: 21,
  ivaBasicBasketPct: 10.5,
  incomeTaxMniIndex: 100,
  corporateIncomeTaxPct: 35,
  chequeTaxPct: 1.2,
  personalAssetsTaxPct: 1.25,
  fuelTaxIclIndex: 100,
  statisticalFeePct: 3,
  employerPayrollTaxPct: 22,
};

export function normalizeIvaBasicBasketRate(v: unknown): IvaBasicBasketRatePct {
  if (v === 0 || v === 21) return v;
  return 10.5;
}

export function normalizeTaxMatrix(raw?: Partial<TaxMatrixConfig> | null): TaxMatrixConfig {
  if (!raw) return { ...DEFAULT_TAX_MATRIX };
  return {
    ivaGeneralPct: round1(clamp(raw.ivaGeneralPct ?? DEFAULT_TAX_MATRIX.ivaGeneralPct, 15, 24)),
    ivaBasicBasketPct: normalizeIvaBasicBasketRate(raw.ivaBasicBasketPct),
    incomeTaxMniIndex: Math.round(
      clamp(raw.incomeTaxMniIndex ?? DEFAULT_TAX_MATRIX.incomeTaxMniIndex, 70, 130)
    ),
    corporateIncomeTaxPct: round1(
      clamp(raw.corporateIncomeTaxPct ?? DEFAULT_TAX_MATRIX.corporateIncomeTaxPct, 20, 40)
    ),
    chequeTaxPct: round2(clamp(raw.chequeTaxPct ?? DEFAULT_TAX_MATRIX.chequeTaxPct, 0, 1.5)),
    personalAssetsTaxPct: round2(
      clamp(raw.personalAssetsTaxPct ?? DEFAULT_TAX_MATRIX.personalAssetsTaxPct, 0, 2.25)
    ),
    fuelTaxIclIndex: Math.round(
      clamp(raw.fuelTaxIclIndex ?? DEFAULT_TAX_MATRIX.fuelTaxIclIndex, 40, 150)
    ),
    statisticalFeePct: round1(
      clamp(raw.statisticalFeePct ?? DEFAULT_TAX_MATRIX.statisticalFeePct, 0, 3)
    ),
    employerPayrollTaxPct: round1(
      clamp(raw.employerPayrollTaxPct ?? DEFAULT_TAX_MATRIX.employerPayrollTaxPct, 12, 28)
    ),
  };
}

export interface TaxMatrixLafferImpact {
  /** Composite pressure index centered at 100 (neutral Argentine baseline) */
  compositePressureIndex: number;
  /** % of economy operating informally (22%..62%, baseline ~36%) */
  informalityPct: number;
  /** True when marginal tax hikes begin eroding net revenue via evasion (Curva de Laffer) */
  lafferOverloadActive: boolean;
  /** Monthly fiscal revenue lost to Laffer evasion (Billions ARS >= 0) */
  lafferRevenueLossTrn: number;
  /** Net monthly deficit delta from the 8-tax matrix & ARCA cash tools (negative = reduces deficit / adds revenue) */
  fiscalDeficitDeltaTrn: number;
  /** Monthly CPI pass-through (pp) from IVA, ICL fuels, statistical fee, VAT refunds */
  cpiDeltaPp: number;
  /** Monthly Activity delta (pts) from payroll/cheque/corporate/MNI tax burden */
  activityDeltaPts: number;
  /** Monthly Real Wage delta (pts) from 4th-cat MNI, basic basket IVA, VAT refund */
  realWageDeltaPts: number;
  /** Monthly Social Unrest delta (pts) */
  unrestDeltaPts: number;
  /** Monthly Reserves delta (USD M) from Customs Audit & meat/dairy retention incentives */
  reservesDeltaUsdM: number;
}

/**
 * Evaluates the 8-tax ARCA matrix, Informality Index (% Economía Informal),
 * Laffer Curve revenue erosion, and ARCA monthly tools (Reintegros de IVA & Auditoría Aduanera).
 */
export function evaluateTaxMatrixAndLaffer(
  policy: EconomyMinisterPolicy,
  activityIndex: number,
  prevInformalityPct = 36
): TaxMatrixLafferImpact {
  const tm = normalizeTaxMatrix(policy.taxMatrix);
  const domesticIdx = clamp(policy.domesticTaxPressurePct, 70, 130);
  const retPct = clamp(policy.agroRetentionsPct, 0, 45);
  const tariffsPct = clamp(policy.fxTaxAndTariffsPct, 0, 35);

  // Compute tax deviations vs neutral Argentine baseline
  const ivaGenDelta = tm.ivaGeneralPct - 21; // -6..+3
  const ivaBasketDelta = tm.ivaBasicBasketPct - 10.5; // -10.5..+10.5
  const mniBurdenDelta = 100 - tm.incomeTaxMniIndex; // +30 (tighter MNI, higher tax) .. -30 (relief)
  const corpDelta = tm.corporateIncomeTaxPct - 35; // -15..+5
  const chequeDelta = tm.chequeTaxPct - 1.2; // -1.2..+0.3
  const assetsDelta = tm.personalAssetsTaxPct - 1.25; // -1.25..+1.0
  const fuelDelta = tm.fuelTaxIclIndex - 100; // -60..+50
  const statFeeDelta = tm.statisticalFeePct - 3; // -3..0
  const payrollDelta = tm.employerPayrollTaxPct - 22; // -10..+6

  // Composite pressure index (100 = baseline; >112 triggers steep Laffer informality)
  const matrixPressureShift =
    ivaGenDelta * 2.1 +
    ivaBasketDelta * 0.35 +
    mniBurdenDelta * 0.25 +
    corpDelta * 0.65 +
    chequeDelta * 9.5 +
    assetsDelta * 3.0 +
    fuelDelta * 0.12 +
    statFeeDelta * 1.4 +
    payrollDelta * 1.65;

  const compositePressureIndex = round1(
    clamp(
      100 +
        matrixPressureShift +
        (domesticIdx - 100) * 0.55 +
        (retPct - 25) * 0.25 +
        (tariffsPct - 12) * 0.3,
      62,
      148
    )
  );

  // Target informality rises with pressure, payroll/cheque taxes, and weak activity
  const activityPenalty = Math.max(0, 97 - activityIndex) * 0.42;
  const formalizationRelief = Math.max(0, activityIndex - 101) * 0.25;
  const targetInformality = clamp(
    36 +
      (compositePressureIndex - 100) * 0.48 +
      payrollDelta * 0.45 +
      chequeDelta * 2.2 +
      activityPenalty -
      formalizationRelief -
      (policy.customsAuditActive ? 0.8 : 0),
    22,
    62
  );
  const informalityPct = round1(clamp(prevInformalityPct * 0.65 + targetInformality * 0.35, 22, 62));

  // Laffer Curve: above compositePressureIndex 110 (or informality > 42%), evasion accelerates quadratically
  const lafferExcess = Math.max(0, compositePressureIndex - 110) + Math.max(0, informalityPct - 42) * 0.9;
  const lafferOverloadActive = lafferExcess > 2.5;
  const lafferRevenueLossTrn = lafferOverloadActive
    ? round2(Math.min(1.65, 0.045 * lafferExcess + 0.0042 * lafferExcess * lafferExcess))
    : 0;

  // Gross nominal revenue gain from matrix adjustments (in Trillions ARS/month; positive = more revenue)
  const grossMatrixRevenueTrn =
    ivaGenDelta * 0.095 +
    ivaBasketDelta * 0.022 +
    mniBurdenDelta * 0.011 +
    corpDelta * 0.028 +
    chequeDelta * 0.48 +
    assetsDelta * 0.14 +
    fuelDelta * 0.0065 +
    statFeeDelta * 0.055 +
    payrollDelta * 0.042;

  // ARCA cash tools
  const vatRefundCostTrn = policy.vatRefundActive ? -0.24 : 0;
  const customsAuditRevTrn = policy.customsAuditActive ? 0.16 : 0;

  // Effective net revenue gain after Laffer erosion (negative deficit delta = improves fiscal balance)
  const effectiveNetRevenueTrn =
    grossMatrixRevenueTrn + vatRefundCostTrn + customsAuditRevTrn - lafferRevenueLossTrn;
  const fiscalDeficitDeltaTrn = round2(clamp(-effectiveNetRevenueTrn, -1.85, 2.2));

  // CPI impact (IVA general, IVA canasta, fuel ICL, statistical fee, VAT refunds)
  const cpiDeltaPp = round2(
    clamp(
      ivaGenDelta * 0.11 +
        ivaBasketDelta * 0.045 +
        fuelDelta * 0.0085 +
        statFeeDelta * 0.06 +
        (policy.vatRefundActive ? -0.18 : 0),
      -1.1,
      1.45
    )
  );

  // Activity impact (payroll, cheque, corporate, IVA drag, fuel costs)
  const activityDeltaPts = round2(
    clamp(
      -payrollDelta * 0.085 -
        chequeDelta * 0.45 -
        corpDelta * 0.045 -
        ivaGenDelta * 0.06 -
        fuelDelta * 0.005 +
        (policy.vatRefundActive ? 0.25 : 0) -
        (lafferOverloadActive ? 0.35 : 0),
      -1.8,
      1.6
    )
  );

  // Real wage & social unrest
  const realWageDeltaPts = round2(
    clamp(
      -mniBurdenDelta * 0.045 -
        ivaBasketDelta * 0.08 -
        fuelDelta * 0.01 +
        (policy.vatRefundActive ? 1.15 : 0),
      -2.2,
      2.2
    )
  );

  const unrestDeltaPts = Math.round(
    clamp(
      ivaBasketDelta * 0.25 +
        mniBurdenDelta * 0.09 +
        fuelDelta * 0.04 -
        (policy.vatRefundActive ? 3 : 0),
      -6,
      7
    )
  );

  // Reserves delta: Customs audit recovers USD leak; low meat/dairy retentions boost exports
  const meatRet = policy.differentiatedRetentions?.meatDairyPct ?? 6;
  const reservesDeltaUsdM = Math.round(
    (policy.customsAuditActive ? 120 : 0) + (6 - meatRet) * 14
  );

  return {
    compositePressureIndex,
    informalityPct,
    lafferOverloadActive,
    lafferRevenueLossTrn,
    fiscalDeficitDeltaTrn,
    cpiDeltaPp,
    activityDeltaPts,
    realWageDeltaPts,
    unrestDeltaPts,
    reservesDeltaUsdM,
  };
}

// ============================================================================
// 2. Secretaría de Energía, Minería e Infraestructura: N1/N2/N3 + CAMMESA
// ============================================================================

export const DEFAULT_TARIFF_SEGMENTS: TariffSegmentSubsidies = {
  n1HighIncomePct: 15,
  n2LowIncomePct: 75,
  n3MidIncomePct: 50,
  industryCommercePct: 30,
};

export const TARIFF_MODE_SEGMENT_PRESETS: Record<TariffSegmentationMode, TariffSegmentSubsidies> = {
  'tarifa-social-focalizada': {
    n1HighIncomePct: 10,
    n2LowIncomePct: 80,
    n3MidIncomePct: 45,
    industryCommercePct: 25,
  },
  'topes-consumo-subsidiado': {
    n1HighIncomePct: 5,
    n2LowIncomePct: 65,
    n3MidIncomePct: 35,
    industryCommercePct: 20,
  },
  'actualizacion-automatica-ipc': {
    n1HighIncomePct: 0,
    n2LowIncomePct: 55,
    n3MidIncomePct: 25,
    industryCommercePct: 15,
  },
  'quita-generalizada-acelerada': {
    n1HighIncomePct: 0,
    n2LowIncomePct: 25,
    n3MidIncomePct: 10,
    industryCommercePct: 5,
  },
};

export function normalizeTariffSegments(
  raw?: Partial<TariffSegmentSubsidies> | null
): TariffSegmentSubsidies {
  if (!raw) return { ...DEFAULT_TARIFF_SEGMENTS };
  return {
    n1HighIncomePct: Math.round(clamp(raw.n1HighIncomePct ?? 15, 0, 60)),
    n2LowIncomePct: Math.round(clamp(raw.n2LowIncomePct ?? 75, 20, 95)),
    n3MidIncomePct: Math.round(clamp(raw.n3MidIncomePct ?? 50, 10, 80)),
    industryCommercePct: Math.round(clamp(raw.industryCommercePct ?? 30, 0, 70)),
  };
}

export function createInitialCammesaState(): CammesaEnergyState {
  return {
    floatingDebtUsdM: 620,
    seasonalOutageRiskPct: 16,
    arrearsStreak: 0,
    lastCammesaNotice: null,
  };
}

export function normalizeCammesaState(
  raw?: Partial<CammesaEnergyState> | null
): CammesaEnergyState {
  if (!raw) return createInitialCammesaState();
  return {
    floatingDebtUsdM: Math.round(clamp(raw.floatingDebtUsdM ?? 620, 0, 8500)),
    seasonalOutageRiskPct: Math.round(clamp(raw.seasonalOutageRiskPct ?? 16, 0, 100)),
    arrearsStreak: Math.max(0, Math.round(safeFinite(raw.arrearsStreak, 0))),
    lastCammesaNotice: raw.lastCammesaNotice ?? null,
  };
}

export interface EnergyCammesaTurnDelta {
  nextCammesa: CammesaEnergyState;
  fiscalDeficitDeltaTrn: number;
  cpiDeltaPp: number;
  activityDeltaPts: number;
  reservesDeltaUsdM: number;
  unrestDeltaPts: number;
  vacaMuertaInvestmentDragActive: boolean;
  notice: string | null;
}

/**
 * Evaluates N1/N2/N3/Industry tariff coverage vs budgeted `economicSubsidiesPct`.
 * If the State promises high consumer subsidies (keeping tariffs frozen) without transferring
 * sufficient budget in `economicSubsidiesPct`, floating debt accumulates in CAMMESA,
 * slowing Vaca Muerta energy production and driving up seasonal blackout risk.
 */
export function evaluateEnergyAndCammesaTurn(
  current: MacroSnapshot,
  policy: EconomyMinisterPolicy,
  prevCammesa?: Partial<CammesaEnergyState> | null
): EnergyCammesaTurnDelta {
  const cammesa = normalizeCammesaState(prevCammesa);
  const seg = normalizeTariffSegments(policy.tariffSegments);
  const mode = policy.tariffSegmentationMode ?? 'tarifa-social-focalizada';

  // Weighted average implicit subsidy coverage required by segment policy (baseline ~44%)
  const weightedSubsidyNeedPct =
    seg.n1HighIncomePct * 0.22 +
    seg.n2LowIncomePct * 0.32 +
    seg.n3MidIncomePct * 0.26 +
    seg.industryCommercePct * 0.2;

  // Effective subsidy funding index implied by segments (44% average -> ~100% budget index)
  const requiredSubsidyBudgetIndex = clamp((weightedSubsidyNeedPct / 44) * 100, 15, 165);
  const fundedSubsidyBudgetIndex = clamp(policy.economicSubsidiesPct, 0, 150);

  // Underfunding gap: promising low tariffs without paying generators -> CAMMESA floating debt!
  const underfundingGap = Math.max(0, requiredSubsidyBudgetIndex - fundedSubsidyBudgetIndex);
  const overfundingSurplus = Math.max(0, fundedSubsidyBudgetIndex - requiredSubsidyBudgetIndex);

  let nextFloatingDebt = cammesa.floatingDebtUsdM;
  let nextArrearsStreak = cammesa.arrearsStreak;
  let notice: string | null = null;

  if (underfundingGap >= 10) {
    const addedDebtUsdM = Math.round(underfundingGap * 5.8);
    nextFloatingDebt = Math.min(8500, nextFloatingDebt + addedDebtUsdM);
    nextArrearsStreak += 1;
    notice = `CAMMESA acumuló +USD ${addedDebtUsdM}M de deuda flotante con generadoras (total USD ${nextFloatingDebt}M) por pisar tarifas sin girar subsidios suficientes.`;
  } else if (overfundingSurplus >= 12 && nextFloatingDebt > 0) {
    const paidDownUsdM = Math.min(nextFloatingDebt, Math.round(overfundingSurplus * 4.5));
    nextFloatingDebt = Math.max(0, nextFloatingDebt - paidDownUsdM);
    nextArrearsStreak = Math.max(0, nextArrearsStreak - 1);
  } else if (nextFloatingDebt <= 900) {
    nextArrearsStreak = 0;
  }

  // Peak energy demand months: summer (Jan/Feb/Dec) & winter (Jun/Jul/Aug)
  const calendarMonth = ((current.month - 1) % 12) + 1;
  const isPeakEnergySeason = [1, 2, 6, 7, 8, 12].includes(calendarMonth);
  const seasonalAdd = isPeakEnergySeason ? 12 : 0;

  const seasonalOutageRiskPct = Math.round(
    clamp(
      6 + (nextFloatingDebt / 4500) * 62 + nextArrearsStreak * 4 + seasonalAdd -
        (policy.tariffSegmentationMode === 'actualizacion-automatica-ipc' ? 5 : 0),
      4,
      98
    )
  );

  const vacaMuertaInvestmentDragActive = nextFloatingDebt >= 1800;

  // Segment-specific macro effects relative to baseline (weightedSubsidyNeedPct ~44%)
  const subsidyShift = weightedSubsidyNeedPct - 44; // positive = more subsidized tariffs
  const modeCpiDelta =
    mode === 'actualizacion-automatica-ipc'
      ? 0.28
      : mode === 'topes-consumo-subsidiado'
        ? 0.14
        : 0;
  const modeFiscalSaveTrn =
    mode === 'actualizacion-automatica-ipc'
      ? -0.22
      : mode === 'topes-consumo-subsidiado'
        ? -0.14
        : 0;

  // Only funded segment differences affect cash deficit; unfunded gap went to CAMMESA debt
  const fiscalDeficitDeltaTrn = round2(
    clamp(modeFiscalSaveTrn + (seg.industryCommercePct - 30) * 0.004, -0.55, 0.55)
  );

  const cpiDeltaPp = round2(
    clamp(
      modeCpiDelta - subsidyShift * 0.012 + (seasonalOutageRiskPct >= 65 ? 0.25 : 0),
      -0.45,
      0.85
    )
  );

  const activityDeltaPts = round2(
    clamp(
      (seg.industryCommercePct - 30) * 0.015 -
        (seasonalOutageRiskPct >= 60 ? 0.55 : seasonalOutageRiskPct >= 40 ? 0.2 : 0),
      -0.9,
      0.65
    )
  );

  const reservesDeltaUsdM = vacaMuertaInvestmentDragActive
    ? -Math.round(Math.min(240, (nextFloatingDebt - 1600) * 0.08))
    : 0;

  const unrestDeltaPts = Math.round(
    clamp(
      (75 - seg.n2LowIncomePct) * 0.12 +
        (50 - seg.n3MidIncomePct) * 0.06 +
        (seasonalOutageRiskPct >= 65 ? 5 : seasonalOutageRiskPct >= 45 ? 2 : 0),
      -4,
      8
    )
  );

  return {
    nextCammesa: {
      floatingDebtUsdM: nextFloatingDebt,
      seasonalOutageRiskPct,
      arrearsStreak: nextArrearsStreak,
      lastCammesaNotice: notice ?? cammesa.lastCammesaNotice,
    },
    fiscalDeficitDeltaTrn,
    cpiDeltaPp,
    activityDeltaPts,
    reservesDeltaUsdM,
    unrestDeltaPts,
    vacaMuertaInvestmentDragActive,
    notice,
  };
}

// ============================================================================
// 3. Secretaría de Comercio/Industria/Agro + Trabajo/ANSES (Movilidad y SMVM)
// ============================================================================

export function normalizePensionMobilityFormula(v: unknown): PensionMobilityFormula {
  if (v === 'recaudacion-salarios' || v === 'bonos-discrecionales') return v;
  return 'ipc-mensual';
}

export interface TradeAndLaborTurnDelta {
  fiscalDeficitDeltaTrn: number;
  cpiDeltaPp: number;
  activityDeltaPts: number;
  realWageDeltaPts: number;
  unrestDeltaPts: number;
}

export function evaluateTradeAndLaborSecretariats(
  current: MacroSnapshot,
  policy: EconomyMinisterPolicy
): TradeAndLaborTurnDelta {
  const formula = normalizePensionMobilityFormula(policy.pensionMobilityFormula);
  const smvm = clamp(policy.smvmIndexPct ?? 100, 80, 120);
  const smvmDelta = smvm - 100;

  let fiscalDeficitDeltaTrn = 0;
  let cpiDeltaPp = 0;
  let activityDeltaPts = 0;
  let realWageDeltaPts = 0;
  let unrestDeltaPts = 0;

  // 1) Fórmula de Movilidad Jubilatoria (ANSES — principal partida del gasto público)
  if (formula === 'ipc-mensual') {
    const inflationLoad = Math.max(0, current.monthlyInflation - 2.5) * 0.045;
    fiscalDeficitDeltaTrn += 0.12 + inflationLoad;
    realWageDeltaPts += 0.7;
    unrestDeltaPts -= 2;
    activityDeltaPts += 0.18;
  } else if (formula === 'recaudacion-salarios') {
    fiscalDeficitDeltaTrn -= current.monthlyInflation >= 4 ? 0.24 : 0.1;
    realWageDeltaPts -= current.monthlyInflation >= 5 ? 0.45 : 0.1;
    unrestDeltaPts += 1;
  } else {
    // bonos-discrecionales para la mínima (licúa haberes medios/altos, protege mínima)
    fiscalDeficitDeltaTrn -= 0.36;
    realWageDeltaPts -= 0.65;
    unrestDeltaPts += 3;
    activityDeltaPts -= 0.15;
  }

  // 2) SMVM (Salario Mínimo Vital y Móvil)
  fiscalDeficitDeltaTrn += smvmDelta * 0.007;
  realWageDeltaPts += smvmDelta * 0.04;
  cpiDeltaPp += smvmDelta * 0.011;
  unrestDeltaPts -= Math.round(smvmDelta * 0.14);

  // 3) Líneas de Crédito Productivo (Industria / PyME / UIA)
  if (policy.productiveCreditLineActive) {
    fiscalDeficitDeltaTrn += 0.2;
    activityDeltaPts += 0.65;
  }

  // 4) Acuerdos de Competencia y Transparencia de Precios
  if (policy.competitionAgreementsActive) {
    cpiDeltaPp -= 0.22;
    unrestDeltaPts -= 1;
  }

  return {
    fiscalDeficitDeltaTrn: round2(clamp(fiscalDeficitDeltaTrn, -0.85, 0.95)),
    cpiDeltaPp: round2(clamp(cpiDeltaPp, -0.6, 0.65)),
    activityDeltaPts: round2(clamp(activityDeltaPts, -0.75, 1.1)),
    realWageDeltaPts: round2(clamp(realWageDeltaPts, -1.8, 1.8)),
    unrestDeltaPts: Math.round(clamp(unrestDeltaPts, -7, 7)),
  };
}

// ============================================================================
// 4. Secretaría de Finanzas: Perfil de Vencimientos Soberanos a 24 Meses
// ============================================================================

const MONTH_ABBR = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

function formatFutureMonthLabel(baseMonth: number, offset: number): string {
  const absoluteIndex = Math.max(0, baseMonth - 1 + offset);
  const year = 2027 + Math.floor(absoluteIndex / 12);
  const mIdx = absoluteIndex % 12;
  return `${MONTH_ABBR[mIdx]} ${String(year).slice(-2)}`;
}

/**
 * Generates an interactive 24-month Sovereign Debt Maturity Profile (M+1 to M+24)
 * reflecting monthly LECAP/BONCER/Dollar-Linked-Dual mix, Voluntary Dual Swaps,
 * Sovereign Buybacks (AL30/GD30), and Ley NY issuances.
 */
export function build24MonthSovereignMaturityProfile(
  current: MacroSnapshot,
  policy: EconomyMinisterPolicy
): SovereignMaturityPoint24M[] {
  const mState = current.ministerModeState;
  const adv = mState?.advanced;
  const dualBuffer = adv?.dualBondSwapBufferTurns ?? 0;
  const dualExposure = adv?.dualBondExposurePct ?? 0;
  const buybacksUsdM = mState?.totalSovereignBuybacksUsdM ?? 0;
  const nyBondsUsdM = adv?.nyLawBondsIssuedUsdM ?? 0;

  const remLiab = safeFinite(current.remuneratedLiabilitiesTrn, 18);
  const monBase = safeFinite(current.monetaryBaseTrn, 16);
  const baseMonth = Math.max(1, Math.round(safeFinite(current.month, 1)));
  const baseMonthlyTrn = Math.max(1.2, (remLiab + monBase) * 0.085);
  const lecapShare = clamp(policy.lecapSharePct, 0, 100) / 100;
  const boncerShare = clamp(policy.boncerSharePct, 0, 100) / 100;
  const dlDualShare = Math.max(0, 1 - lecapShare - boncerShare);

  // Buybacks trim Jan/Jul AL30/GD30 sovereign bond walls; Ley NY pushes capital to year 2+
  const usdWallReductionFactor = clamp(1 - buybacksUsdM / 6000, 0.45, 1);
  const nyStretchTrn = (nyBondsUsdM / 1500) * 0.45;

  const points: SovereignMaturityPoint24M[] = [];
  for (let i = 1; i <= 24; i++) {
    const futureMonthNum = baseMonth + i;
    const calMonth = ((futureMonthNum - 1) % 12) + 1;

    // Seasonal maturity clusters (quarter-ends & Jan/Jul AL30/GD30 coupons)
    const quarterSpike = calMonth % 3 === 0 ? 1.28 : 1.0;
    const nearTermFrontLoad = i <= 6 ? 1.22 : i <= 12 ? 1.02 : 0.82;

    // Dual voluntary swap shifts near-term (1..4m) maturities out to months 13..20
    let swapMultiplier = 1.0;
    if (dualBuffer > 0 || dualExposure > 0) {
      const shiftStrength = Math.min(0.38, dualBuffer * 0.1 + dualExposure * 0.004);
      if (i <= 4) swapMultiplier = 1 - shiftStrength;
      else if (i >= 13 && i <= 20) swapMultiplier = 1 + shiftStrength * 0.65;
    }

    const localTotal = baseMonthlyTrn * quarterSpike * nearTermFrontLoad * swapMultiplier;
    const lecapTrn = round2(localTotal * lecapShare * (i <= 9 ? 1.15 : 0.72));
    const boncerTrn = round2(localTotal * boncerShare * (i >= 6 && i <= 18 ? 1.18 : 0.88));
    const dollarLinkedDualTrn = round2(
      localTotal * (dlDualShare + (dualExposure / 100) * 0.22) * (i >= 8 ? 1.12 : 0.9)
    );

    // Sovereign USD debt (AL30/GD30/Bonares): major payments in Jan (1) & Jul (7)
    const isSovereignCouponMonth = calMonth === 1 || calMonth === 7;
    const baseUsdEquiv = isSovereignCouponMonth
      ? baseMonthlyTrn * 0.92 * usdWallReductionFactor
      : baseMonthlyTrn * 0.12;
    const sovereignUsdEquivTrn = round2(
      Math.max(0.1, baseUsdEquiv + (i >= 18 && isSovereignCouponMonth ? nyStretchTrn : 0))
    );

    const totalTrn = round2(lecapTrn + boncerTrn + dollarLinkedDualTrn + sovereignUsdEquivTrn);
    const isWall = totalTrn >= baseMonthlyTrn * 1.65;

    points.push({
      monthOffset: i,
      dateLabel: formatFutureMonthLabel(current.month, i),
      lecapTrn,
      boncerTrn,
      dollarLinkedDualTrn,
      sovereignUsdEquivTrn,
      totalTrn,
      isWall,
    });
  }

  return points;
}

// ============================================================================
// 5. Frente Federal: Balance Fiscal Provincial por Región (5 Regiones)
// ============================================================================

export interface RegionalFiscalSummary {
  id: RegionalBlocId;
  fiscalBalancePctGdp: number;
  status: 'Superávit' | 'Equilibrio' | 'Déficit Moderado' | 'Estrés Fiscal';
  scripRiskLabel: 'Nulo' | 'Bajo' | 'Alto';
}

export function computeRegionalFiscalStatus(
  blocId: RegionalBlocId,
  pactActive: boolean,
  policy: EconomyMinisterPolicy,
  activityIndex: number
): RegionalFiscalSummary {
  const baseByRegion: Record<RegionalBlocId, number> = {
    'norte-grande': -0.75,
    'region-centro': 0.25,
    patagonia: 0.35,
    cuyo: -0.1,
    amba: -0.55,
  };
  const transfersDelta = ((policy.provincialTransfersPct - 100) / 100) * 0.65;
  const atnBoost = (policy.atnAllocationBnArs / 600) * 0.45;
  const worksBoost = policy.governorWorksCompact ? 0.25 : 0;
  const activityDelta = (activityIndex - 96) * 0.025;
  const pactBoost = pactActive ? 0.35 : 0;

  const balance = round2(
    clamp(
      baseByRegion[blocId] + transfersDelta + atnBoost + worksBoost + activityDelta + pactBoost,
      -2.2,
      1.8
    )
  );

  const status: RegionalFiscalSummary['status'] =
    balance >= 0.15
      ? 'Superávit'
      : balance >= -0.2
        ? 'Equilibrio'
        : balance >= -0.75
          ? 'Déficit Moderado'
          : 'Estrés Fiscal';

  const scripRiskLabel: RegionalFiscalSummary['scripRiskLabel'] =
    pactActive || balance >= -0.25 ? 'Nulo' : balance >= -0.75 ? 'Bajo' : 'Alto';

  return {
    id: blocId,
    fiscalBalancePctGdp: balance,
    status,
    scripRiskLabel,
  };
}

// ============================================================================
// 6. Panel de Impacto Cruzado en Vivo (Fijo sobre "Ejecutar Mes")
// ============================================================================

/**
 * Computes the real-time cross-secretariat impact summary displayed above "Ejecutar Mes"
 * in Economy Minister mode: Primary & Financial Fiscal Result (% GDP), Estimated CPI,
 * Economic Activity, Social Mood / Governability, Informality/Laffer, CAMMESA & Sector Gauges.
 */
export function computeMinisterCrossImpactPreview(
  current: MacroSnapshot,
  projectedNext: MacroSnapshot,
  policy: EconomyMinisterPolicy
): MinisterCrossImpactPreview {
  const mState = current.ministerModeState;
  const projMState = projectedNext.ministerModeState ?? mState;
  const adv = projMState?.advanced ?? mState?.advanced;

  // Approximate monthly GDP in Trillions ARS (~$42B monthly nominal GDP scaled with activity/prices)
  const monthlyGdpTrn = Math.max(24, (current.monetaryBaseTrn + current.remuneratedLiabilitiesTrn) * 1.15);

  const primaryFiscalTrn = round2(-projectedNext.treasuryDeficitTrn); // + = surplus, - = deficit
  const financialFiscalTrn = round2(
    projectedNext.treasuryFinancialBalanceTrn !== undefined
      ? -projectedNext.treasuryFinancialBalanceTrn
      : primaryFiscalTrn -
          Math.max(0.2, ((projectedNext.capitalMarkets?.countryRiskBps ?? 1200) / 1000) * 0.45)
  );

  const primaryFiscalPctGdp = round2(clamp((primaryFiscalTrn / monthlyGdpTrn) * 100, -14, 10));
  const financialFiscalPctGdp = round2(clamp((financialFiscalTrn / monthlyGdpTrn) * 100, -18, 8));

  const projectedCpiPct = round1(projectedNext.monthlyInflation);
  const cpiDeltaPp = round1(projectedNext.monthlyInflation - current.monthlyInflation);
  const projectedActivityIndex = round1(projectedNext.activityIndex);
  const activityDeltaPts = round1(projectedNext.activityIndex - current.activityIndex);

  const socialUnrestPct = Math.round(clamp(projMState?.socialUnrestPct ?? 32, 0, 100));
  const congressPct = projectedNext.congress?.governingSupportPct ?? current.congress?.governingSupportPct ?? 45;
  const presTrust = projMState?.presidentialTrustPct ?? 65;

  const governabilityScore = Math.round(
    clamp(congressPct * 0.42 + presTrust * 0.33 + (100 - socialUnrestPct) * 0.25, 0, 100)
  );

  const socialMoodLabel: MinisterCrossImpactPreview['socialMoodLabel'] =
    socialUnrestPct >= 75
      ? 'Riesgo de Estallido'
      : socialUnrestPct >= 52
        ? 'Alerta Social'
        : socialUnrestPct >= 34
          ? 'Tensión Moderada'
          : 'Estable';

  const taxEval = evaluateTaxMatrixAndLaffer(
    policy,
    projectedActivityIndex,
    adv?.informalityPct ?? 36
  );
  const cammesa = normalizeCammesaState(adv?.cammesa);

  // Sector gauges: UIA (Industry), Mesa de Enlace (Agro), CGT / CTA (Unions)
  const trade = adv?.tradePolicy;
  const uiaRelationPct = Math.round(
    clamp(
      52 +
        (policy.fxTaxAndTariffsPct - 12) * 1.1 +
        (trade?.antidumpingActive ? 10 : 0) +
        (trade?.sectoralImportQuotas ? 7 : 0) +
        (policy.productiveCreditLineActive ? 12 : 0) +
        ((policy.tariffSegments?.industryCommercePct ?? 30) - 30) * 0.25 +
        (projectedActivityIndex - 96) * 1.2 -
        (policy.paisTaxCutLevel ?? 0) * 3,
      5,
      100
    )
  );

  const mesaEnlaceRelationPct = Math.round(
    clamp(
      58 +
        (25 - policy.agroRetentionsPct) * 1.45 +
        ((adv?.exportWindowActiveTurns ?? 0) > 0 ? 10 : 0) +
        (projectedNext.itcrm - 90) * 0.45 -
        (projectedNext.fxGap > 40 ? (projectedNext.fxGap - 40) * 0.35 : 0),
      5,
      100
    )
  );

  const wageMode = policy.wageBargainingMode ?? 'pauta-acordada';
  const cgtCtaRelationPct = Math.round(
    clamp(
      55 +
        ((projMState?.realWageIndex ?? 95) - 95) * 1.35 +
        (wageMode === 'paritaria-libre' ? 12 : wageMode === 'techo-paritario' ? -14 : 0) +
        ((policy.smvmIndexPct ?? 100) - 100) * 0.65 +
        (policy.pensionMobilityFormula === 'ipc-mensual'
          ? 8
          : policy.pensionMobilityFormula === 'bonos-discrecionales'
            ? -8
            : 0) -
        (socialUnrestPct - 35) * 0.45,
      5,
      100
    )
  );

  return {
    primaryFiscalTrn,
    financialFiscalTrn,
    primaryFiscalPctGdp,
    financialFiscalPctGdp,
    projectedCpiPct,
    cpiDeltaPp,
    projectedActivityIndex,
    activityDeltaPts,
    governabilityScore,
    socialMoodLabel,
    socialUnrestPct,
    informalityPct: taxEval.informalityPct,
    lafferOverloadActive: taxEval.lafferOverloadActive,
    cammesaDebtUsdM: cammesa.floatingDebtUsdM,
    cammesaOutageRiskPct: cammesa.seasonalOutageRiskPct,
    uiaRelationPct,
    mesaEnlaceRelationPct,
    cgtCtaRelationPct,
  };
}
