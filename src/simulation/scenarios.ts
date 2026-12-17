import type {
  HistoricalCrisisId,
  LegacyScenarioId,
  LiquidityAgreement,
  LiquidityAgreementType,
  MacroSnapshot,
  ScenarioConfig,
  ScenarioId,
  ShortChallengeId,
} from './types';

export const TOTAL_MANDATE_MONTHS = 48;

const MONTHS_ES = [
  'Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun',
  'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic',
];

/** Formats simulation month index (1..48, or negative/0 for pre-mandate) into "Ene 2027" */
export function formatMandateDate(monthIndex: number, startYear = 2027): string {
  const offset = monthIndex - 1;
  const totalMonths = startYear * 12 + offset;
  const year = Math.floor(totalMonths / 12);
  const monthIdx = ((totalMonths % 12) + 12) % 12;
  return `${MONTHS_ES[monthIdx]} ${year}`;
}

/**
 * Advances a formatted mandate date label (e.g. "Ene 2002", "May 2018", "Ene 2024")
 * by `monthDelta` months while preserving the scenario's historical calendar year.
 * Falls back to `formatMandateDate(fallbackMonthIndex)` if `baseDateLabel` cannot be parsed.
 */
export function advanceMandateDateLabel(
  baseDateLabel: string | undefined,
  monthDelta: number,
  fallbackMonthIndex: number
): string {
  if (typeof baseDateLabel === 'string') {
    const match = baseDateLabel.trim().match(/^([A-Za-zÁÉÍÓÚáéíóú]{3})\s+(\d{4})/);
    if (match) {
      const mIdx = MONTHS_ES.findIndex(
        (m) => m.toLowerCase() === match[1].toLowerCase()
      );
      const year = Number(match[2]);
      if (mIdx >= 0 && Number.isFinite(year)) {
        const totalMonths = year * 12 + mIdx + Math.round(monthDelta);
        const nextYear = Math.floor(totalMonths / 12);
        const nextMonthIdx = ((totalMonths % 12) + 12) % 12;
        return `${MONTHS_ES[nextMonthIdx]} ${nextYear}`;
      }
    }
  }
  return formatMandateDate(fallbackMonthIndex);
}

export function computeAnnualInflation(last12Monthly: number[]): number {
  const compounded = last12Monthly.reduce((acc, m) => acc * (1 + m / 100), 1);
  return Number(((compounded - 1) * 100).toFixed(1));
}

export function tnaToTem(tnaPercent: number): number {
  // Argentine BCRA standard 30-day effective monthly rate from TNA
  return Number(((tnaPercent * 30) / 365).toFixed(2));
}

export interface LiquidityFacilityOffer {
  type: LiquidityAgreementType;
  name: string;
  counterparty: string;
  disbursementUsdM: number;
  durationMonths: number;
  targetSummary: string;
  penaltySummary: string;
}

export const LIQUIDITY_FACILITY_OFFERS: LiquidityFacilityOffer[] = [
  {
    type: 'imf-facility',
    name: 'Programa de Facilidades Extendidas (FMI)',
    counterparty: 'Fondo Monetario Internacional (FMI)',
    disbursementUsdM: 3000,
    durationMonths: 3,
    targetSummary:
      'Auditoría trimestral cada 3 meses (Mes 3, 6, 9...): acumular +USD 800M de reservas netas y cero emisión al Tesoro. Aprobar libera +USD 1.500M y +5 pts credibilidad.',
    penaltySummary:
      'Si se incumple una meta: misión técnica permite pedir Waiver (máx. 2, libera 70%, -6 pts cred. y metas más duras) o suspender el acuerdo (-18 pts cred. y salto de brecha).',
  },
  {
    type: 'bank-repo',
    name: 'Línea Repo Soberana con Bancos',
    counterparty: 'Consorcio de Bancos Internacionales',
    disbursementUsdM: 1500,
    durationMonths: 3,
    targetSummary: 'Meta trimestral obligatoria: cero emisión fiscal al Tesoro durante los próximos 3 meses.',
    penaltySummary: 'Si se emite para el Tesoro: caída inmediata del Repo, -20 pts de credibilidad y tensión financiera.',
  },
];

export function nextImfAuditMonth(currentMonth: number): number {
  const safeMonth = Math.max(1, Math.round(currentMonth));
  // Align strictly to quarterly audit calendar (Months 3, 6, 9, 12, ...), giving at least 2 months window
  const nextQuarter = Math.ceil((safeMonth + 1) / 3) * 3;
  return nextQuarter - safeMonth < 2 ? nextQuarter + 3 : nextQuarter;
}

export function createLiquidityAgreement(
  type: LiquidityAgreementType,
  currentMonth: number,
  currentNetReservesUsdM: number,
  waiversUsedSoFar = 0,
  presidentArchetype?: import('./types').PresidentArchetypeId
): LiquidityAgreement {
  if (type === 'imf-facility') {
    const disbursementUsdM = 3000;
    const quarterlyDisbursementUsdM = 1500;
    const isStricterPragmatic = presidentArchetype === 'pragmatic-desk';
    const quarterlyReserveGainTargetUsdM = isStricterPragmatic ? 1050 : 800;
    const quarterStartReservesUsdM = Math.round(currentNetReservesUsdM + disbursementUsdM);
    const targetNetReservesUsdM = quarterStartReservesUsdM + quarterlyReserveGainTargetUsdM;
    const targetMonth = nextImfAuditMonth(currentMonth);
    return {
      id: `imf-m${currentMonth}`,
      type,
      name: 'Programa con el FMI',
      disbursementUsdM,
      startMonth: currentMonth,
      targetMonth,
      targetDescription: `Auditoría Mes ${targetMonth}: acumular +USD ${quarterlyReserveGainTargetUsdM.toLocaleString('es-AR')}M netos${isStricterPragmatic ? ' (meta exigente FMI)' : ''} (meta: ${targetNetReservesUsdM >= 0 ? 'USD ' : '-USD '}${Math.abs(targetNetReservesUsdM).toLocaleString('es-AR')}M) y cero emisión al Tesoro`,
      targetNetReservesUsdM,
      requireZeroTreasuryEmission: true,
      quarterStartReservesUsdM,
      quarterlyReserveGainTargetUsdM,
      quarterlyDisbursementUsdM,
      treasuryEmittedThisQuarter: false,
      requirePositiveRealRate: false,
      waiversUsed: waiversUsedSoFar,
      reviewsPassed: 0,
    };
  }

  return {
    id: `repo-m${currentMonth}`,
    type,
    name: 'Repo con Bancos Internacionales',
    disbursementUsdM: 1500,
    startMonth: currentMonth,
    targetMonth: currentMonth + 3,
    targetDescription: `Mantener cero asistencia monetaria al Tesoro hasta el Mes ${currentMonth + 3}`,
    requireZeroTreasuryEmission: true,
    violatedEarly: false,
  };
}

function makeTrailingBaseline(
  base: Omit<MacroSnapshot, 'month' | 'dateLabel' | 'totalMonetaryStockTrn'>,
  offsets: Array<{
    month: number;
    stepsBack?: number;
    infDelta: number;
    remDelta: number;
    tnaDelta: number;
    resDelta: number;
    gapDelta: number;
    itcrmDelta: number;
    actDelta: number;
    credDelta: number;
  }>,
  options?: { fixedOfficialFx?: number; baseDateLabel?: string }
): MacroSnapshot[] {
  return offsets.map((o) => {
    const stepsBack = o.stepsBack ?? Math.max(1, Math.abs(o.month) + 1);
    const monthlyInflation = Number(Math.max(0.2, base.monthlyInflation + o.infDelta).toFixed(1));
    const remInflation3m = Number(Math.max(0.3, base.remInflation3m + o.remDelta).toFixed(1));
    const policyRateTna = Math.max(10, Math.round(base.policyRateTna + o.tnaDelta));
    const fxGap = Number(Math.max(0, base.fxGap + o.gapDelta).toFixed(1));
    const officialFx =
      options?.fixedOfficialFx !== undefined
        ? options.fixedOfficialFx
        : Number((base.officialFx / Math.pow(1 + monthlyInflation / 100, stepsBack)).toFixed(base.officialFx < 20 ? 2 : 1));
    const financialFx = Number((officialFx * (1 + fxGap / 100)).toFixed(officialFx < 20 ? 2 : 1));
    const monetaryBaseTrn = Number(Math.max(2, base.monetaryBaseTrn * (1 - stepsBack * 0.035)).toFixed(2));
    const remuneratedLiabilitiesTrn = Number(Math.max(0.5, base.remuneratedLiabilitiesTrn * (1 - stepsBack * 0.04)).toFixed(2));
    return {
      ...base,
      month: o.month,
      dateLabel: options?.baseDateLabel
        ? advanceMandateDateLabel(options.baseDateLabel, o.month - 1, o.month)
        : formatMandateDate(o.month),
      monthlyInflation,
      remInflation3m,
      annualInflation: Number(Math.max(0.5, base.annualInflation + o.infDelta * 9).toFixed(1)),
      officialFx,
      financialFx,
      fxGap,
      itcrm: Number((base.itcrm + o.itcrmDelta).toFixed(1)),
      netReservesUsdM: Math.round(base.netReservesUsdM + o.resDelta),
      usdDepositEncajesUsdM: base.usdDepositEncajesUsdM ?? 8000,
      activeSwapsUsdM: base.activeSwapsUsdM ?? 1500,
      grossReservesUsdM: Math.max(
        0,
        Math.round(
          base.netReservesUsdM +
            o.resDelta +
            (base.usdDepositEncajesUsdM ?? 8000) +
            (base.activeSwapsUsdM ?? 1500)
        )
      ),
      monetaryBaseTrn,
      remuneratedLiabilitiesTrn,
      totalMonetaryStockTrn: Number((monetaryBaseTrn + remuneratedLiabilitiesTrn).toFixed(2)),
      activityIndex: Number((base.activityIndex + o.actDelta).toFixed(1)),
      credibility: Math.max(0, Math.min(100, Math.round(base.credibility + o.credDelta))),
      policyRateTna,
      policyRateTem: tnaToTem(policyRateTna),
    };
  });
}

const herenciaTrailing = [8.4, 8.9, 9.2, 9.8, 10.1, 10.4, 10.8, 11.2, 11.5, 11.7, 11.9, 12.0];
const herenciaBase: MacroSnapshot = {
  month: 1,
  dateLabel: formatMandateDate(1),
  monthlyInflation: 12.0,
  remInflation3m: 13.4,
  annualInflation: computeAnnualInflation(herenciaTrailing),
  officialFx: 850.0,
  financialFx: 1572.5,
  fxGap: 85.0,
  itcrm: 88.0,
  netReservesUsdM: -3500,
  usdDepositEncajesUsdM: 8000,
  activeSwapsUsdM: 2500,
  grossReservesUsdM: 7000,
  usdDepositFlightRiskPct: 22.9,
  monetaryBaseTrn: 14.5,
  remuneratedLiabilitiesTrn: 28.5,
  totalMonetaryStockTrn: 43.0,
  activityIndex: 92.5,
  credibility: 25,
  policyRateTna: 118,
  policyRateTem: tnaToTem(118),
  reserveRequirementPct: 28,
  exchangeRegime: 'strict-controls',
  cepoLayers: {
    importQuotas: true,
    financialDollarIntervention: true,
    retailSavingsRestriction: true,
  },
  globalContext: {
    fedRatePct: 5.25,
    commoditiesIndex: 96,
    lastUpdatedMonth: 1,
    fedRateDelta: 0,
    commoditiesDelta: 0,
    summary: 'Tasas globales exigentes de la Fed y precios internacionales moderados.',
  },
  unifiedFloatBonusGranted: false,
  treasuryDeficitTrn: 1.9,
  politicalTension: 48,
  sectors: {
    economyMinistry: 52,
    banks: 44,
    exporters: 36,
  },
  minister: {
    id: 'hernan-lacunza',
    name: 'Hernán Lacunza',
    profile: 'pragmatic-emergency',
    profileLabel: 'Pragmático / Emergencia',
    partyAffiliation: 'pro',
    specialty: 'Equilibrio Macro y Programación Cambiaria',
    mandateSummary: 'Tolera medidas duras en crisis, pero exige resultados concretos en 6 meses.',
    lowAlignmentStreak: 0,
    monthsInOffice: 1,
    reshuffleCount: 0,
  },
  lastCabinetEvent: null,
  lastElectionOutcome: null,
  scenarioId: 'herencia-critica',
};

const atrasoTrailing = [3.6, 3.8, 3.9, 4.0, 4.1, 4.2, 4.1, 4.3, 4.4, 4.3, 4.4, 4.5];
const atrasoBase: MacroSnapshot = {
  month: 1,
  dateLabel: formatMandateDate(1),
  monthlyInflation: 4.5,
  remInflation3m: 5.2,
  annualInflation: computeAnnualInflation(atrasoTrailing),
  officialFx: 980.0,
  financialFx: 1323.0,
  fxGap: 35.0,
  itcrm: 76.5,
  netReservesUsdM: 4000,
  usdDepositEncajesUsdM: 8000,
  activeSwapsUsdM: 1500,
  grossReservesUsdM: 13500,
  usdDepositFlightRiskPct: 0,
  monetaryBaseTrn: 16.2,
  remuneratedLiabilitiesTrn: 15.8,
  totalMonetaryStockTrn: 32.0,
  activityIndex: 101.4,
  credibility: 50,
  policyRateTna: 52,
  policyRateTem: tnaToTem(52),
  reserveRequirementPct: 22,
  exchangeRegime: 'crawling-peg',
  cepoLayers: {
    importQuotas: true,
    financialDollarIntervention: false,
    retailSavingsRestriction: true,
  },
  globalContext: {
    fedRatePct: 4.5,
    commoditiesIndex: 104,
    lastUpdatedMonth: 1,
    fedRateDelta: 0,
    commoditiesDelta: 0,
    summary: 'Entorno externo neutral con leve viento a favor en commodities agroenergéticos.',
  },
  unifiedFloatBonusGranted: false,
  treasuryDeficitTrn: 1.1,
  politicalTension: 54,
  sectors: {
    economyMinistry: 46,
    banks: 64,
    exporters: 42,
  },
  minister: {
    id: 'sergio-massa',
    name: 'Sergio Massa',
    profile: 'pro-consumption',
    profileLabel: 'Desarrollista Pro-Consumo',
    partyAffiliation: 'uxp',
    specialty: 'Producción, Mercado Interno y Parche Exportador',
    mandateSummary: 'Presiona por tasas bajas, crédito barato y actividad por encima de 95 pts.',
    lowAlignmentStreak: 0,
    monthsInOffice: 1,
    reshuffleCount: 0,
  },
  lastCabinetEvent: null,
  lastElectionOutcome: null,
  scenarioId: 'atraso-elecciones',
};

const fragilTrailing = [2.9, 2.8, 2.7, 2.6, 2.5, 2.5, 2.4, 2.4, 2.3, 2.3, 2.2, 2.2];
const fragilBase: MacroSnapshot = {
  month: 1,
  dateLabel: formatMandateDate(1),
  monthlyInflation: 2.2,
  remInflation3m: 2.5,
  annualInflation: computeAnnualInflation(fragilTrailing),
  officialFx: 1120.0,
  financialFx: 1232.0,
  fxGap: 10.0,
  itcrm: 103.5,
  netReservesUsdM: 12000,
  usdDepositEncajesUsdM: 8000,
  activeSwapsUsdM: 1000,
  grossReservesUsdM: 21000,
  usdDepositFlightRiskPct: 0,
  monetaryBaseTrn: 15.0,
  remuneratedLiabilitiesTrn: 34.0,
  totalMonetaryStockTrn: 49.0,
  activityIndex: 99.8,
  credibility: 70,
  policyRateTna: 38,
  policyRateTem: tnaToTem(38),
  reserveRequirementPct: 25,
  exchangeRegime: 'crawling-peg',
  cepoLayers: {
    importQuotas: false,
    financialDollarIntervention: false,
    retailSavingsRestriction: true,
  },
  globalContext: {
    fedRatePct: 4.0,
    commoditiesIndex: 108,
    lastUpdatedMonth: 1,
    fedRateDelta: 0,
    commoditiesDelta: 0,
    summary: 'Condiciones globales favorables para acumular reservas si se sostiene la disciplina.',
  },
  unifiedFloatBonusGranted: false,
  treasuryDeficitTrn: 0.4,
  politicalTension: 32,
  sectors: {
    economyMinistry: 68,
    banks: 58,
    exporters: 76,
  },
  minister: {
    id: 'luis-caputo',
    name: 'Luis Caputo',
    profile: 'orthodox-fiscal',
    profileLabel: 'Ortodoxo Fiscalista',
    partyAffiliation: 'lla',
    specialty: 'Finanzas, Ancla Fiscal y Emisión Cero',
    mandateSummary: 'Exige emisión cero y tasa real positiva; si cumplís, consolida el superávit fiscal.',
    lowAlignmentStreak: 0,
    monthsInOffice: 1,
    reshuffleCount: 0,
  },
  lastCabinetEvent: null,
  lastElectionOutcome: null,
  scenarioId: 'estabilizacion-fragil',
};

const cajaConversionTrailing = [0.2, 0.3, 0.2, 0.2, 0.1, 0.2, 0.2, 0.3, 0.2, 0.2, 0.2, 0.2];
const cajaConversionBase: MacroSnapshot = {
  month: 1,
  dateLabel: formatMandateDate(1),
  monthlyInflation: 0.2,
  remInflation3m: 0.4,
  annualInflation: computeAnnualInflation(cajaConversionTrailing),
  officialFx: 1.0,
  financialFx: 1.04,
  fxGap: 4.0,
  itcrm: 68.0,
  netReservesUsdM: 4500,
  usdDepositEncajesUsdM: 8000,
  activeSwapsUsdM: 1500,
  grossReservesUsdM: 14000,
  usdDepositFlightRiskPct: 0,
  monetaryBaseTrn: 12.5,
  remuneratedLiabilitiesTrn: 3.5,
  totalMonetaryStockTrn: 16.0,
  activityIndex: 84.0,
  credibility: 55,
  policyRateTna: 22,
  policyRateTem: tnaToTem(22),
  reserveRequirementPct: 22,
  exchangeRegime: 'crawling-peg',
  cepoLayers: {
    importQuotas: false,
    financialDollarIntervention: false,
    retailSavingsRestriction: true,
  },
  globalContext: {
    fedRatePct: 5.0,
    commoditiesIndex: 88,
    lastUpdatedMonth: 1,
    fedRateDelta: 0,
    commoditiesDelta: 0,
    summary: 'Dólar fuerte global y Brasil devaluado profundizan el atraso cambiario del 1 a 1.',
  },
  unifiedFloatBonusGranted: false,
  treasuryDeficitTrn: 1.4,
  politicalTension: 56,
  sectors: {
    economyMinistry: 44,
    banks: 52,
    exporters: 34,
  },
  minister: {
    id: 'ricardo-lopez-murphy',
    name: 'Ricardo López Murphy',
    profile: 'orthodox-fiscal',
    profileLabel: 'Ortodoxo Fiscalista',
    partyAffiliation: 'pro',
    specialty: 'Rigor Ortodoxo Extremo y Recorte Fiscal',
    mandateSummary: 'Defiende la disciplina fiscal estricta y exige respaldo total para salir de la paridad.',
    lowAlignmentStreak: 0,
    monthsInOffice: 1,
    reshuffleCount: 0,
  },
  lastCabinetEvent: null,
  lastElectionOutcome: null,
  scenarioId: 'caja-conversion',
  currencyBoardActive: true,
  scenarioSpecialEvent:
    'Caja de Conversión vigente ($1,00 = USD 1,00): prohibida la emisión sin respaldo y drenaje de -USD 600M/mes por fuga de capitales.',
};

const superCicloTrailing = [2.6, 2.7, 2.8, 2.7, 2.9, 2.8, 2.9, 3.0, 2.9, 3.1, 3.0, 3.0];
const superCicloBase: MacroSnapshot = {
  month: 1,
  dateLabel: formatMandateDate(1),
  monthlyInflation: 3.0,
  remInflation3m: 3.2,
  annualInflation: computeAnnualInflation(superCicloTrailing),
  officialFx: 950.0,
  financialFx: 1092.5,
  fxGap: 15.0,
  itcrm: 82.0,
  netReservesUsdM: 9000,
  usdDepositEncajesUsdM: 8000,
  activeSwapsUsdM: 1000,
  grossReservesUsdM: 18000,
  usdDepositFlightRiskPct: 0,
  monetaryBaseTrn: 14.0,
  remuneratedLiabilitiesTrn: 12.0,
  totalMonetaryStockTrn: 26.0,
  activityIndex: 104.0,
  credibility: 65,
  policyRateTna: 40,
  policyRateTem: tnaToTem(40),
  reserveRequirementPct: 20,
  exchangeRegime: 'crawling-peg',
  cepoLayers: {
    importQuotas: false,
    financialDollarIntervention: false,
    retailSavingsRestriction: true,
  },
  globalContext: {
    fedRatePct: 3.75,
    commoditiesIndex: 145,
    lastUpdatedMonth: 1,
    fedRateDelta: 0,
    commoditiesDelta: 15,
    summary: 'Súper Ciclo Histórico: Índice de Commodities en récord de 145 pts inunda el MULC de dólares.',
  },
  unifiedFloatBonusGranted: false,
  treasuryDeficitTrn: 0.7,
  politicalTension: 34,
  sectors: {
    economyMinistry: 66,
    banks: 68,
    exporters: 74,
  },
  minister: {
    id: 'sergio-massa',
    name: 'Sergio Massa',
    profile: 'pro-consumption',
    profileLabel: 'Desarrollista Pro-Consumo',
    partyAffiliation: 'uxp',
    specialty: 'Producción, Mercado Interno y Parche Exportador',
    mandateSummary: 'Vigila la competitividad industrial: castiga la sintonía (-8 pts/mes) si el ITCRM perfora 75 pts.',
    lowAlignmentStreak: 0,
    monthsInOffice: 1,
    reshuffleCount: 0,
  },
  lastCabinetEvent: null,
  lastElectionOutcome: null,
  scenarioId: 'super-ciclo-commodities',
  dutchDiseaseActive: false,
  commodityCrashTriggered: false,
  scenarioSpecialEvent:
    'Fase 1 · Bonanza Externa (Meses 1–20): commodities récord en 145 pts. Acumula >USD 18.000M sin caer en Enfermedad Holandesa (ITCRM <75).',
};

const sillaCalienteTrailing = [8.2, 8.8, 9.5, 10.2, 10.9, 11.4, 12.0, 12.6, 13.1, 13.5, 14.0, 14.5];
const sillaCalienteBase: MacroSnapshot = {
  month: 22,
  dateLabel: formatMandateDate(22),
  monthlyInflation: 14.5,
  remInflation3m: 16.0,
  annualInflation: computeAnnualInflation(sillaCalienteTrailing),
  officialFx: 1200.0,
  financialFx: 2520.0,
  fxGap: 110.0,
  itcrm: 78.0,
  netReservesUsdM: -4800,
  usdDepositEncajesUsdM: 8000,
  activeSwapsUsdM: 2500,
  grossReservesUsdM: 5700,
  usdDepositFlightRiskPct: 40.9,
  monetaryBaseTrn: 15.0,
  remuneratedLiabilitiesTrn: 27.0,
  totalMonetaryStockTrn: 42.0,
  activityIndex: 89.5,
  credibility: 15,
  policyRateTna: 132,
  policyRateTem: tnaToTem(132),
  reserveRequirementPct: 30,
  exchangeRegime: 'strict-controls',
  cepoLayers: {
    importQuotas: true,
    financialDollarIntervention: true,
    retailSavingsRestriction: true,
  },
  globalContext: {
    fedRatePct: 5.5,
    commoditiesIndex: 86,
    lastUpdatedMonth: 21,
    fedRateDelta: 0.25,
    commoditiesDelta: -8,
    summary: 'Escenario externo hostil con Fed en 5,50% mientras se acercan las Legislativas del Mes 24.',
  },
  unifiedFloatBonusGranted: false,
  treasuryDeficitTrn: 2.3,
  politicalTension: 75,
  sectors: {
    economyMinistry: 25,
    banks: 25,
    exporters: 25,
  },
  minister: {
    id: 'alfonso-prat-gay',
    name: 'Alfonso Prat-Gay',
    profile: 'pragmatic-emergency',
    profileLabel: 'Pragmático / Emergencia',
    partyAffiliation: 'ucr-federal',
    specialty: 'Normalización Macro y Salida del Cepo',
    mandateSummary: 'Asume contigo en plena emergencia a 3 meses de las Legislativas. Cero margen para gradualismo.',
    lowAlignmentStreak: 0,
    monthsInOffice: 1,
    reshuffleCount: 0,
  },
  lastCabinetEvent: null,
  lastElectionOutcome: null,
  scenarioId: 'silla-caliente',
  scenarioSpecialEvent:
    'RELEVO DE EMERGENCIA (MES 22/48) · Conferencia de prensa obligatoria e impacto 2× sobre expectativas de mercado.',
};

export const SCENARIOS: Record<LegacyScenarioId, ScenarioConfig> = {
  'herencia-critica': {
    id: 'herencia-critica',
    name: 'Herencia Crítica',
    difficultyLabel: 'Alta dificultad',
    summary:
      'Asumes tras una crisis cambiaria aguda: reservas netas profundamente negativas, inercia inflacionaria de dos dígitos mensuales y nula confianza del mercado.',
    keyChallenge:
      'Desarmar la bola de pasivos remunerados y frenar la corrida cambiaria sin detonar una hiperinflación ni colapsar las reservas.',
    victorySummary:
      'Mes 48: IPC < 1,5% mensual, Reservas Netas > USD 0M y Actividad > 95 pts.',
    initialState: herenciaBase,
    initialPolicy: {
      policyRateTna: 118,
      reserveRequirementPct: 28,
      exchangeRegime: 'strict-controls',
      cepoLayers: {
        importQuotas: true,
        financialDollarIntervention: true,
        retailSavingsRestriction: true,
      },
      crawlingPegRatePct: 4.0,
      fxInterventionUsdM: -200,
      sterilizationPct: 60,
      sterilizationStrategy: 'fix-rate',
      rofexIntervention: 'none',
      treasuryAssistance: false,
    },
    initialShock: {
      id: 'init-herencia',
      title: 'Vencimientos masivos de importadores y caída de liquidación agroexportadora',
      description:
        'La incertidumbre regulatoria paraliza las ventas del complejo cerealero mientras bancos comerciales demandan liquidez ante retiros de plazos fijos.',
      category: 'Financiero',
      severity: 'critical',
      inflationPressure: 0.8,
      reservesImpactUsdM: -450,
      fxGapPressure: 4.5,
      activityImpact: -0.9,
      treasuryNeedDeltaBn: 0.35,
    },
    initialSectorMessages: {
      economyMinistry: 'Exige coordinar el financiamiento del déficit para evitar un freno abrupto de pagos públicos.',
      banks: 'Alertan por caída de depósitos en pesos y piden reglas previsibles sobre encajes y letras.',
      exporters: 'Retienen liquidación ante una brecha del 85% y reclaman un sendero hacia la unificación.',
    },
    initialAdvisorTip:
      'Presidente, los pasivos remunerados ya casi duplican la Base Monetaria (197%). Subir la TNA sin desarmar expectativas acelerará la emisión endógena por intereses.',
    trailingMonthlyInflations: herenciaTrailing,
    preMandateHistory: makeTrailingBaseline(herenciaBase, [
      { month: -2, infDelta: -1.1, remDelta: -1.2, tnaDelta: -16, resDelta: 1550, gapDelta: -21, itcrmDelta: 7.5, actDelta: 3.4, credDelta: 13 },
      { month: -1, infDelta: -0.6, remDelta: -0.7, tnaDelta: -10, resDelta: 950, gapDelta: -13, itcrmDelta: 4.2, actDelta: 1.9, credDelta: 8 },
      { month: 0, infDelta: -0.3, remDelta: -0.3, tnaDelta: -4, resDelta: 420, gapDelta: -6, itcrmDelta: 1.8, actDelta: 0.8, credDelta: 3 },
    ]),
  },

  'atraso-elecciones': {
    id: 'atraso-elecciones',
    name: 'Atraso Cambiario y Elecciones',
    difficultyLabel: 'Dificultad media',
    summary:
      'La economía sostiene cierto dinamismo, pero el tipo de cambio oficial acumula atraso real (ITCRM 76,5) y el Ministerio de Economía exige tasas más bajas en año electoral.',
    keyChallenge:
      'Resistir la presión fiscal y política mientras corriges el atraso cambiario sin espiralizar la brecha ni perder las reservas acumuladas.',
    victorySummary:
      'Mes 48: IPC < 1,5% mensual, Reservas Netas > USD 0M y Actividad > 95 pts.',
    initialState: atrasoBase,
    initialPolicy: {
      policyRateTna: 52,
      reserveRequirementPct: 22,
      exchangeRegime: 'crawling-peg',
      cepoLayers: {
        importQuotas: true,
        financialDollarIntervention: false,
        retailSavingsRestriction: true,
      },
      crawlingPegRatePct: 2.0,
      fxInterventionUsdM: 0,
      sterilizationPct: 50,
      sterilizationStrategy: 'fix-rate',
      rofexIntervention: 'none',
      treasuryAssistance: false,
    },
    initialShock: {
      id: 'init-atraso',
      title: 'El Ministerio de Economía reclama baja inmediata de tasas y adelantos transitorios',
      description:
        'Voceros oficiales anticipan mayor gasto preelectoral y cuestionan el costo del crédito productivo. Los operadores dolarizan carteras preventivamente.',
      category: 'Político',
      severity: 'negative',
      inflationPressure: 0.4,
      reservesImpactUsdM: -250,
      fxGapPressure: 3.5,
      activityImpact: 0.2,
      treasuryNeedDeltaBn: 0.5,
    },
    initialSectorMessages: {
      economyMinistry: 'Presiona públicamente para bajar la tasa de referencia y asistir al Tesoro antes de las elecciones.',
      banks: 'Operan con liquidez holgada, pero temen una suba repentina de encajes para absorber pesos.',
      exporters: 'Denuncian atraso cambiario severo (ITCRM debajo de 80) y ralentizan ventas del agro y energía.',
    },
    initialAdvisorTip:
      'Atención: el ITCRM en 76,5 ya está en zona de atraso cambiario (<80). Mantener un crawling peg por debajo de la inflación drenará divisas por turismo e importaciones.',
    trailingMonthlyInflations: atrasoTrailing,
    preMandateHistory: makeTrailingBaseline(atrasoBase, [
      { month: -2, infDelta: -0.6, remDelta: -0.6, tnaDelta: 8, resDelta: 1150, gapDelta: -13, itcrmDelta: 5.2, actDelta: -1.1, credDelta: 9 },
      { month: -1, infDelta: -0.3, remDelta: -0.3, tnaDelta: 4, resDelta: 620, gapDelta: -7, itcrmDelta: 2.8, actDelta: -0.6, credDelta: 5 },
      { month: 0, infDelta: -0.1, remDelta: -0.1, tnaDelta: 2, resDelta: 260, gapDelta: -3, itcrmDelta: 1.1, actDelta: -0.2, credDelta: 2 },
    ]),
  },

  'estabilizacion-fragil': {
    id: 'estabilizacion-fragil',
    name: 'Estabilización Frágil',
    difficultyLabel: 'Desafío técnico',
    summary:
      'La inflación perforó el 3% mensual y el BCRA cuenta con USD 12.000M de reservas netas, pero enfrenta vencimientos gigantescos de deuda remunerada cada 30 días.',
    keyChallenge:
      'Conducir la desinflación hacia debajo del 1.5% mensual y migrar liquidez sin que la emisión endógena por intereses desborde la base monetaria.',
    victorySummary:
      'Mes 48: IPC < 1,5% mensual, Reservas Netas > USD 0M y Actividad > 95 pts.',
    initialState: fragilBase,
    initialPolicy: {
      policyRateTna: 38,
      reserveRequirementPct: 25,
      exchangeRegime: 'crawling-peg',
      cepoLayers: {
        importQuotas: false,
        financialDollarIntervention: false,
        retailSavingsRestriction: true,
      },
      crawlingPegRatePct: 1.5,
      fxInterventionUsdM: 150,
      sterilizationPct: 75,
      sterilizationStrategy: 'absorb-quantity',
      rofexIntervention: 'none',
      treasuryAssistance: false,
    },
    initialShock: {
      id: 'init-fragil',
      title: 'Megavencimiento mensual de pasivos remunerados y suba de rendimientos del Tesoro de EE.UU.',
      description:
        'Un repunte de las tasas largas en Wall Street reduce el apetito por carry trade en monedas emergentes justo en la semana de renovación de pasivos del BCRA.',
      category: 'Externo',
      severity: 'negative',
      inflationPressure: 0.2,
      reservesImpactUsdM: -300,
      fxGapPressure: 2.5,
      activityImpact: -0.3,
      treasuryNeedDeltaBn: 0.1,
    },
    initialSectorMessages: {
      economyMinistry: 'Acompaña el programa de desinflación, aunque vigila que la actividad no perfore los 95 puntos.',
      banks: 'Concentran carteras récord de Letras del BCRA y monitorean la tasa real en cada renovación.',
      exporters: 'Liquidan con normalidad gracias a un ITCRM competitivo y brecha acotada en el 10%.',
    },
    initialAdvisorTip:
      'La deuda remunerada equivale al 227% de la Base Monetaria. Esterilizar al 100% cada compra de dólares agrandará la bola de intereses mensuales.',
    trailingMonthlyInflations: fragilTrailing,
    preMandateHistory: makeTrailingBaseline(fragilBase, [
      { month: -2, infDelta: 0.5, remDelta: 0.5, tnaDelta: 10, resDelta: -1450, gapDelta: 7, itcrmDelta: -3.2, actDelta: -1.4, credDelta: -8 },
      { month: -1, infDelta: 0.3, remDelta: 0.3, tnaDelta: 6, resDelta: -820, gapDelta: 4, itcrmDelta: -1.8, actDelta: -0.8, credDelta: -5 },
      { month: 0, infDelta: 0.1, remDelta: 0.1, tnaDelta: 2, resDelta: -340, gapDelta: 1.5, itcrmDelta: -0.7, actDelta: -0.3, credDelta: -2 },
    ]),
  },

  'caja-conversion': {
    id: 'caja-conversion',
    name: 'Salida de Caja de Conversión (1 a 1)',
    difficultyLabel: 'Desafío Estructural',
    summary:
      'Paridad fija rígida ($1,00 = USD 1,00) e inflación en 0,2%, pero con recesión aguda (Actividad 84 pts), ITCRM atrasado (68), desempleo elevado y fuga de -USD 600M/mes.',
    keyChallenge:
      'Elegir el momento y mecanismo para abandonar el 1 a 1 sin emitir sin respaldo ni detonar hiperinflación ni corrida bancaria, recuperando la actividad productiva.',
    victorySummary:
      'Mes 48: Dólar flotante (sin 1 a 1), IPC < 2,5%, Reservas Netas > USD 8.000M y Actividad > 102 pts.',
    initialState: cajaConversionBase,
    initialPolicy: {
      policyRateTna: 22,
      reserveRequirementPct: 22,
      exchangeRegime: 'crawling-peg',
      cepoLayers: {
        importQuotas: false,
        financialDollarIntervention: false,
        retailSavingsRestriction: true,
      },
      crawlingPegRatePct: 0.0,
      fxInterventionUsdM: -250,
      sterilizationPct: 40,
      sterilizationStrategy: 'fix-rate',
      rofexIntervention: 'none',
      treasuryAssistance: false,
    },
    initialShock: {
      id: 'init-caja-conversion',
      title: 'Fuga de capitales de -USD 600M/mes y recesión industrial bajo el 1 a 1',
      description:
        'La rigidez cambiaria impide emitir pesos sin respaldo mientras la industria pierde competitividad (ITCRM 68) y los depósitos se tensan ante rumores de salida desordenada.',
      category: 'Financiero',
      severity: 'negative',
      inflationPressure: 0.0,
      reservesImpactUsdM: -300,
      fxGapPressure: 2.0,
      activityImpact: -0.6,
      treasuryNeedDeltaBn: 0.2,
    },
    initialSectorMessages: {
      economyMinistry: 'Exige sostener la disciplina fiscal pero advierte que el desempleo y la recesión (84 pts) son políticamente insostenibles.',
      banks: 'Temen un descalce de depósitos en dólares si la salida de la convertibilidad se hace sin ancla ni liquidez.',
      exporters: 'Denuncian parálisis total con ITCRM en 68 pts y reclaman una corrección cambiaria ordenada.',
    },
    initialAdvisorTip:
      'Mientras rija la Caja de Conversión ($1,00 = USD 1,00) no podés asistir al Tesoro y perdés USD 600M/mes por fuga. Prepará el balance y elegí el momento exacto para salir a Flotación o Bandas.',
    trailingMonthlyInflations: cajaConversionTrailing,
    preMandateHistory: makeTrailingBaseline(
      cajaConversionBase,
      [
        { month: -2, stepsBack: 3, infDelta: 0.1, remDelta: 0.1, tnaDelta: -4, resDelta: 1800, gapDelta: -2.0, itcrmDelta: 2.5, actDelta: 3.2, credDelta: 11 },
        { month: -1, stepsBack: 2, infDelta: 0.0, remDelta: 0.0, tnaDelta: -2, resDelta: 1200, gapDelta: -1.0, itcrmDelta: 1.5, actDelta: 2.0, credDelta: 7 },
        { month: 0, stepsBack: 1, infDelta: 0.0, remDelta: 0.0, tnaDelta: -1, resDelta: 600, gapDelta: -0.5, itcrmDelta: 0.8, actDelta: 0.9, credDelta: 3 },
      ],
      { fixedOfficialFx: 1.0 }
    ),
  },

  'super-ciclo-commodities': {
    id: 'super-ciclo-commodities',
    name: 'Súper Ciclo de Commodities',
    difficultyLabel: 'Ciclo Económico',
    summary:
      'Bonanza histórica con Commodities en récord de 145 pts (Meses 1–20), reservas netas de USD 9.000M y Ministro Desarrollista. En el Mes 21 el ciclo se revierte bruscamente a 78 pts.',
    keyChallenge:
      'Acumular un colchón >USD 18.000M esterilizando con prudencia durante la bonanza sin atrasar el ITCRM debajo de 75 (Enfermedad Holandesa) antes del desplome del Mes 21.',
    victorySummary:
      'Mes 48 (post-desplome): Reservas Netas ≥ USD 12.000M, IPC < 2,0% y Actividad > 98 pts.',
    initialState: superCicloBase,
    initialPolicy: {
      policyRateTna: 40,
      reserveRequirementPct: 20,
      exchangeRegime: 'crawling-peg',
      cepoLayers: {
        importQuotas: false,
        financialDollarIntervention: false,
        retailSavingsRestriction: true,
      },
      crawlingPegRatePct: 2.5,
      fxInterventionUsdM: 400,
      sterilizationPct: 70,
      sterilizationStrategy: 'absorb-quantity',
      rofexIntervention: 'none',
      treasuryAssistance: false,
    },
    initialShock: {
      id: 'init-super-ciclo',
      title: 'Récord histórico de precios agroenergéticos (145 pts) inunda el mercado de dólares',
      description:
        'La liquidación extraordinaria de divisas impulsa la actividad (104 pts), pero amenaza con apreciar excesivamente el peso y activar la Enfermedad Holandesa si el ITCRM perfora 75.',
      category: 'Externo',
      severity: 'positive',
      inflationPressure: 0.1,
      reservesImpactUsdM: 450,
      fxGapPressure: -2.0,
      activityImpact: 0.4,
      treasuryNeedDeltaBn: -0.1,
    },
    initialSectorMessages: {
      economyMinistry: 'El Ministro Desarrollista exige sostener el tipo de cambio real competitivo (ITCRM ≥ 75) para proteger a la industria nacional.',
      banks: 'Reciben fuerte liquidez en pesos y demandan Letras del BCRA para absorber la expansión por compras de divisas.',
      exporters: 'Liquidan volúmenes récord gracias al súper ciclo en 145 pts y brecha contenida en 15%.',
    },
    initialAdvisorTip:
      'Aprovechá los primeros 20 meses de bonanza para superar USD 18.000M de reservas netas: si llegás con menos al derrumbe del Mes 21 (Commodities a 78 pts), el shock externo golpeará de lleno.',
    trailingMonthlyInflations: superCicloTrailing,
    preMandateHistory: makeTrailingBaseline(superCicloBase, [
      { month: -2, stepsBack: 3, infDelta: -0.3, remDelta: -0.3, tnaDelta: -2, resDelta: -2100, gapDelta: 6, itcrmDelta: 4.5, actDelta: -2.4, credDelta: -6 },
      { month: -1, stepsBack: 2, infDelta: -0.2, remDelta: -0.2, tnaDelta: -1, resDelta: -1400, gapDelta: 4, itcrmDelta: 3.0, actDelta: -1.5, credDelta: -4 },
      { month: 0, stepsBack: 1, infDelta: -0.1, remDelta: -0.1, tnaDelta: 0, resDelta: -650, gapDelta: 2, itcrmDelta: 1.4, actDelta: -0.7, credDelta: -2 },
    ]),
  },

  'silla-caliente': {
    id: 'silla-caliente',
    name: 'Silla Caliente · Relevo (Mes 22)',
    difficultyLabel: 'Modo Supervivencia',
    summary:
      'Asumes de emergencia en el Mes 22 de 48 a solo 3 meses de las Legislativas: IPC en 14,5%, reservas en -USD 4.800M, brecha en 110%, pasivos remunerados al 180% de la Base y credibilidad en 15%.',
    keyChallenge:
      'Afrontar la conferencia de prensa obligatoria en tu primer día y estabilizar sin gradualismo: cada decisión cuenta doble (2×) sobre expectativas del mercado.',
    victorySummary:
      'Mes 48 (27 meses): Evitar colapso, Reservas Netas > USD 1.000M, IPC < 2,5% y Credibilidad > 60%.',
    initialState: sillaCalienteBase,
    initialPolicy: {
      policyRateTna: 132,
      reserveRequirementPct: 30,
      exchangeRegime: 'strict-controls',
      cepoLayers: {
        importQuotas: true,
        financialDollarIntervention: true,
        retailSavingsRestriction: true,
      },
      crawlingPegRatePct: 5.0,
      fxInterventionUsdM: -300,
      sterilizationPct: 65,
      sterilizationStrategy: 'fix-rate',
      rofexIntervention: 'none',
      treasuryAssistance: false,
    },
    initialShock: {
      id: 'init-silla-caliente',
      title: 'Renuncia abrupta del Directorio anterior a 3 meses de las Elecciones Legislativas',
      description:
        'Los mercados y el Congreso exigen una conferencia de prensa inmediata para conocer tu plan de estabilización con reservas en -USD 4.800M y todos los sectores en zona crítica (25%).',
      category: 'Político',
      severity: 'critical',
      inflationPressure: 1.0,
      reservesImpactUsdM: -500,
      fxGapPressure: 6.0,
      activityImpact: -1.0,
      treasuryNeedDeltaBn: 0.4,
    },
    initialSectorMessages: {
      economyMinistry: 'Exige señales de estabilización inmediata antes de las elecciones legislativas del Mes 24.',
      banks: 'En máxima alerta (25%): temen por los encajes en dólares y la renovación de pasivos remunerados (180% de la Base).',
      exporters: 'Frenaron toda liquidación (25%) ante la brecha del 110% y la incertidumbre electoral.',
    },
    initialAdvisorTip:
      'RELEVO DE EMERGENCIA (Mes 22): tenés conferencia de prensa obligatoria en este primer turno y cada decisión tiene impacto 2× en expectativas. Un plan coherente hoy puede dar vuelta el mercado antes del Mes 24.',
    trailingMonthlyInflations: sillaCalienteTrailing,
    preMandateHistory: makeTrailingBaseline(sillaCalienteBase, [
      { month: 19, stepsBack: 3, infDelta: -3.2, remDelta: -3.4, tnaDelta: -22, resDelta: 2400, gapDelta: -38, itcrmDelta: 9.0, actDelta: 4.5, credDelta: 18 },
      { month: 20, stepsBack: 2, infDelta: -2.0, remDelta: -2.1, tnaDelta: -14, resDelta: 1550, gapDelta: -24, itcrmDelta: 5.5, actDelta: 2.8, credDelta: 11 },
      { month: 21, stepsBack: 1, infDelta: -0.9, remDelta: -1.0, tnaDelta: -6, resDelta: 750, gapDelta: -11, itcrmDelta: 2.4, actDelta: 1.3, credDelta: 5 },
    ]),
  },
};

export const SCENARIO_LIST: ScenarioConfig[] = [
  SCENARIOS['herencia-critica'],
  SCENARIOS['atraso-elecciones'],
  SCENARIOS['estabilizacion-fragil'],
  SCENARIOS['caja-conversion'],
  SCENARIOS['super-ciclo-commodities'],
  SCENARIOS['silla-caliente'],
];

const shortUnifyTrailing = [6.8, 7.0, 7.1, 7.2, 7.4, 7.3, 7.4, 7.6, 7.5, 7.4, 7.5, 7.5];
const shortUnifyBase: MacroSnapshot = {
  month: 1,
  dateLabel: formatMandateDate(1),
  monthlyInflation: 7.5,
  remInflation3m: 8.4,
  annualInflation: computeAnnualInflation(shortUnifyTrailing),
  officialFx: 920.0,
  financialFx: 1674.4,
  fxGap: 82.0,
  itcrm: 84.5,
  netReservesUsdM: -4200,
  usdDepositEncajesUsdM: 8000,
  activeSwapsUsdM: 2500,
  grossReservesUsdM: 6300,
  usdDepositFlightRiskPct: 33.1,
  monetaryBaseTrn: 13.8,
  remuneratedLiabilitiesTrn: 21.0,
  totalMonetaryStockTrn: 34.8,
  activityIndex: 94.2,
  credibility: 32,
  policyRateTna: 98,
  policyRateTem: tnaToTem(98),
  reserveRequirementPct: 26,
  exchangeRegime: 'strict-controls',
  cepoLayers: {
    importQuotas: true,
    financialDollarIntervention: true,
    retailSavingsRestriction: true,
  },
  globalContext: {
    fedRatePct: 4.75,
    commoditiesIndex: 99,
    lastUpdatedMonth: 1,
    fedRateDelta: 0,
    commoditiesDelta: 0,
    summary: 'Contexto externo neutro; la plaza espera plan creíble de salida del cepo en 12 meses.',
  },
  unifiedFloatBonusGranted: false,
  treasuryDeficitTrn: 1.4,
  politicalTension: 52,
  sectors: {
    economyMinistry: 48,
    banks: 46,
    exporters: 38,
  },
  minister: {
    id: 'alfonso-prat-gay',
    name: 'Alfonso Prat-Gay',
    profile: 'pragmatic-emergency',
    profileLabel: 'Pragmático / Emergencia',
    partyAffiliation: 'ucr-federal',
    specialty: 'Normalización Macro y Salida del Cepo',
    mandateSummary: 'Respalda el ordenamiento monetario y la salida del cepo si lográs resultados visibles dentro del año.',
    lowAlignmentStreak: 0,
    monthsInOffice: 1,
    reshuffleCount: 0,
  },
  lastCabinetEvent: null,
  lastElectionOutcome: null,
  scenarioId: 'short-unify-no-reserves',
  mandateStartMonth: 1,
  mandateLengthMonths: 12,
  victoryTargets: {
    maxMonthlyInflationPct: 3.5,
    minNetReservesUsdM: 500,
    minActivityIndex: 92,
    summaryText:
      'Unificación (0 capas cepo), Reservas Netas ≥ +USD 500M, IPC < 3,5% y Actividad > 92 pts en 12 turnos.',
  },
};

const shortDroughtTrailing = [3.6, 3.8, 4.0, 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 4.7, 4.8];
const shortDroughtBase: MacroSnapshot = {
  month: 1,
  dateLabel: formatMandateDate(1),
  monthlyInflation: 4.8,
  remInflation3m: 5.6,
  annualInflation: computeAnnualInflation(shortDroughtTrailing),
  officialFx: 1040.0,
  financialFx: 1331.2,
  fxGap: 28.0,
  itcrm: 92.0,
  netReservesUsdM: 1800,
  usdDepositEncajesUsdM: 8000,
  activeSwapsUsdM: 1500,
  grossReservesUsdM: 11300,
  usdDepositFlightRiskPct: 0,
  monetaryBaseTrn: 15.2,
  remuneratedLiabilitiesTrn: 16.5,
  totalMonetaryStockTrn: 31.7,
  activityIndex: 96.0,
  credibility: 48,
  policyRateTna: 62,
  policyRateTem: tnaToTem(62),
  reserveRequirementPct: 24,
  exchangeRegime: 'crawling-peg',
  cepoLayers: {
    importQuotas: true,
    financialDollarIntervention: false,
    retailSavingsRestriction: true,
  },
  globalContext: {
    fedRatePct: 5.75,
    commoditiesIndex: 76,
    lastUpdatedMonth: 1,
    fedRateDelta: 0.5,
    commoditiesDelta: -14,
    summary: 'Shock Externo Dual: Fed al 5,75% y Sequía Histórica desploman commodities a 76 pts.',
    activeBlackSwan: {
      id: 'historic-drought',
      title: 'Sequía Histórica',
      shortLabel: 'Sequía Histórica',
      description:
        'Déficit hídrico extremo en la zona núcleo recorta las exportaciones agrícolas del semestre.',
      effectSummary: '-40% ingreso comercial de USD del agro',
      tone: 'negative',
      startedMonth: 1,
      totalTurns: 4,
      remainingTurns: 4,
      justTriggered: false,
    },
    blackSwansTriggeredCount: 1,
    triggeredBlackSwanIds: ['historic-drought'],
  },
  unifiedFloatBonusGranted: false,
  treasuryDeficitTrn: 1.0,
  politicalTension: 46,
  sectors: {
    economyMinistry: 54,
    banks: 56,
    exporters: 44,
  },
  minister: {
    id: 'luis-caputo',
    name: 'Luis Caputo',
    profile: 'orthodox-fiscal',
    profileLabel: 'Ortodoxo Fiscalista',
    partyAffiliation: 'lla',
    specialty: 'Finanzas, Ancla Fiscal y Emisión Cero',
    mandateSummary: 'Acompaña disciplina fiscal estricta y ancla de emisión cero pese a la caída de exportaciones.',
    lowAlignmentStreak: 0,
    monthsInOffice: 1,
    reshuffleCount: 0,
  },
  lastCabinetEvent: null,
  lastElectionOutcome: null,
  scenarioId: 'short-drought-high-fed',
  mandateStartMonth: 1,
  mandateLengthMonths: 12,
  victoryTargets: {
    maxMonthlyInflationPct: 3.2,
    minNetReservesUsdM: 1500,
    minActivityIndex: 93,
    summaryText:
      'Sostener Reservas Netas ≥ USD 1.500M ante sequía y Fed al 5,75%, IPC < 3,2% y Actividad > 93 pts.',
  },
};

const shortPreElectionTrailing = [5.1, 5.3, 5.6, 5.8, 6.0, 6.1, 6.3, 6.4, 6.5, 6.6, 6.7, 6.8];
const shortPreElectionBase: MacroSnapshot = {
  month: 13,
  dateLabel: formatMandateDate(13),
  monthlyInflation: 6.8,
  remInflation3m: 7.5,
  annualInflation: computeAnnualInflation(shortPreElectionTrailing),
  officialFx: 1150.0,
  financialFx: 1587.0,
  fxGap: 38.0,
  itcrm: 81.5,
  netReservesUsdM: 400,
  usdDepositEncajesUsdM: 8000,
  activeSwapsUsdM: 1500,
  grossReservesUsdM: 9900,
  usdDepositFlightRiskPct: 0,
  monetaryBaseTrn: 16.0,
  remuneratedLiabilitiesTrn: 20.5,
  totalMonetaryStockTrn: 36.5,
  activityIndex: 93.5,
  credibility: 38,
  policyRateTna: 78,
  policyRateTem: tnaToTem(78),
  reserveRequirementPct: 24,
  exchangeRegime: 'crawling-peg',
  cepoLayers: {
    importQuotas: true,
    financialDollarIntervention: false,
    retailSavingsRestriction: true,
  },
  globalContext: {
    fedRatePct: 4.5,
    commoditiesIndex: 98,
    lastUpdatedMonth: 13,
    fedRateDelta: 0,
    commoditiesDelta: 0,
    summary: 'Año electoral en puerta: la dolarización de carteras se intensifica rumbo al Mes 24.',
  },
  unifiedFloatBonusGranted: false,
  treasuryDeficitTrn: 1.5,
  politicalTension: 58,
  sectors: {
    economyMinistry: 42,
    banks: 50,
    exporters: 44,
  },
  minister: {
    id: 'sergio-massa',
    name: 'Sergio Massa',
    profile: 'pro-consumption',
    profileLabel: 'Desarrollista Pro-Consumo',
    partyAffiliation: 'uxp',
    specialty: 'Producción, Mercado Interno y Parche Exportador',
    mandateSummary: 'Exige llegar a las Legislativas del Mes 24 con actividad > 97,5 pts y brecha acotada.',
    lowAlignmentStreak: 0,
    monthsInOffice: 1,
    reshuffleCount: 0,
  },
  lastCabinetEvent: null,
  lastElectionOutcome: null,
  scenarioId: 'short-preelection-plan',
  mandateStartMonth: 13,
  mandateLengthMonths: 12,
  victoryTargets: {
    maxMonthlyInflationPct: 2.8,
    minNetReservesUsdM: 1000,
    minActivityIndex: 97.5,
    minCredibility: 55,
    summaryText:
      'Llegar tras Legislativas (Mes 24) con IPC < 2,8%, Actividad > 97,5 pts, Reservas ≥ USD 1.000M y Credibilidad ≥ 55%.',
  },
};

const shortBcraLeliqTrailing = [7.8, 8.0, 8.2, 8.4, 8.5, 8.7, 8.8, 9.0, 9.1, 9.2, 9.3, 9.4];
const shortBcraLeliqBase: MacroSnapshot = {
  month: 1,
  dateLabel: formatMandateDate(1),
  monthlyInflation: 9.4,
  remInflation3m: 10.6,
  annualInflation: computeAnnualInflation(shortBcraLeliqTrailing),
  officialFx: 960.0,
  financialFx: 1584.0,
  fxGap: 65.0,
  itcrm: 86.0,
  netReservesUsdM: -2100,
  usdDepositEncajesUsdM: 8000,
  activeSwapsUsdM: 2200,
  grossReservesUsdM: 8100,
  usdDepositFlightRiskPct: 4.5,
  monetaryBaseTrn: 13.0,
  remuneratedLiabilitiesTrn: 36.4,
  totalMonetaryStockTrn: 49.4,
  activityIndex: 93.8,
  credibility: 30,
  policyRateTna: 118,
  policyRateTem: tnaToTem(118),
  reserveRequirementPct: 30,
  exchangeRegime: 'strict-controls',
  cepoLayers: {
    importQuotas: true,
    financialDollarIntervention: true,
    retailSavingsRestriction: true,
  },
  globalContext: {
    fedRatePct: 5.0,
    commoditiesIndex: 96,
    lastUpdatedMonth: 1,
    fedRateDelta: 0,
    commoditiesDelta: 0,
    summary: 'Bomba de LELIQ/Pases en 280% de la Base Monetaria con fuerte emisión endógena por intereses.',
  },
  unifiedFloatBonusGranted: false,
  treasuryDeficitTrn: 1.1,
  politicalTension: 54,
  sectors: {
    economyMinistry: 52,
    banks: 42,
    exporters: 45,
  },
  minister: {
    id: 'luis-caputo',
    name: 'Luis Caputo',
    profile: 'orthodox-fiscal',
    profileLabel: 'Ortodoxo Fiscalista',
    partyAffiliation: 'lla',
    specialty: 'Migración de Pasivos BCRA al Tesoro',
    mandateSummary: 'Colabora con el saneamiento del balance del BCRA si evitás emisión monetaria desordenada.',
    lowAlignmentStreak: 0,
    monthsInOffice: 1,
    reshuffleCount: 0,
  },
  lastCabinetEvent: null,
  lastElectionOutcome: null,
  scenarioId: 'short-bcra-leliq-disarm',
  mandateStartMonth: 1,
  mandateLengthMonths: 12,
  victoryTargets: {
    maxMonthlyInflationPct: 3.5,
    minNetReservesUsdM: 500,
    minActivityIndex: 91.5,
    minCredibility: 55,
    summaryText:
      'Desarmar >45% de Pasivos Remunerados sin espiral inflacionaria (IPC < 3,5%, Res ≥ +USD 500M).',
  },
};

const shortMinisterDeficitTrailing = [8.2, 8.5, 8.8, 9.0, 9.2, 9.5, 9.6, 9.8, 10.0, 10.1, 10.3, 10.4];
const shortMinisterDeficitBase: MacroSnapshot = {
  month: 1,
  dateLabel: formatMandateDate(1),
  monthlyInflation: 10.4,
  remInflation3m: 11.2,
  annualInflation: computeAnnualInflation(shortMinisterDeficitTrailing),
  officialFx: 950.0,
  financialFx: 1520.0,
  fxGap: 60.0,
  itcrm: 85.0,
  netReservesUsdM: -2600,
  usdDepositEncajesUsdM: 8000,
  activeSwapsUsdM: 2000,
  grossReservesUsdM: 7400,
  usdDepositFlightRiskPct: 8.5,
  monetaryBaseTrn: 14.5,
  remuneratedLiabilitiesTrn: 22.0,
  totalMonetaryStockTrn: 36.5,
  activityIndex: 94.0,
  credibility: 34,
  policyRateTna: 96,
  policyRateTem: tnaToTem(96),
  reserveRequirementPct: 26,
  exchangeRegime: 'strict-controls',
  cepoLayers: {
    importQuotas: true,
    financialDollarIntervention: true,
    retailSavingsRestriction: true,
  },
  globalContext: {
    fedRatePct: 4.75,
    commoditiesIndex: 98,
    lastUpdatedMonth: 1,
    fedRateDelta: 0,
    commoditiesDelta: 0,
    summary: 'Déficit primario crónico y subsidios desbordados presionan el Riesgo País por encima de 1.750 pb.',
  },
  unifiedFloatBonusGranted: false,
  treasuryDeficitTrn: 2.65,
  politicalTension: 56,
  sectors: {
    economyMinistry: 52,
    banks: 45,
    exporters: 42,
  },
  minister: {
    id: 'luis-caputo',
    name: 'Luis Caputo',
    profile: 'orthodox-fiscal',
    profileLabel: 'Ortodoxo Fiscalista',
    partyAffiliation: 'lla',
    specialty: 'Ancla Fiscal y Recorte de Subsidios',
    mandateSummary: 'Plan de choque en 12 turnos para eliminar el déficit primario y desplomar el Riesgo País.',
    lowAlignmentStreak: 0,
    monthsInOffice: 1,
    reshuffleCount: 0,
  },
  lastCabinetEvent: null,
  lastElectionOutcome: null,
  scenarioId: 'short-minister-deficit-zero',
  mandateStartMonth: 1,
  mandateLengthMonths: 12,
  victoryTargets: {
    maxMonthlyInflationPct: 3.4,
    minNetReservesUsdM: -500,
    minActivityIndex: 91.0,
    summaryText:
      'Mes 12: Superávit Fiscal (≤ $0,1 B), Rollover ≥ 95%, IPC < 3,4% y Actividad > 91 pts.',
  },
};

const shortMinisterDebtWallTrailing = [4.9, 5.1, 5.2, 5.4, 5.5, 5.7, 5.8, 5.9, 6.0, 6.1, 6.2, 6.3];
const shortMinisterDebtWallBase: MacroSnapshot = {
  month: 1,
  dateLabel: formatMandateDate(1),
  monthlyInflation: 6.3,
  remInflation3m: 7.2,
  annualInflation: computeAnnualInflation(shortMinisterDebtWallTrailing),
  officialFx: 1080.0,
  financialFx: 1490.0,
  fxGap: 38.0,
  itcrm: 90.0,
  netReservesUsdM: -1400,
  usdDepositEncajesUsdM: 8000,
  activeSwapsUsdM: 1800,
  grossReservesUsdM: 8400,
  usdDepositFlightRiskPct: 0,
  monetaryBaseTrn: 15.0,
  remuneratedLiabilitiesTrn: 27.5,
  totalMonetaryStockTrn: 42.5,
  activityIndex: 94.5,
  credibility: 38,
  policyRateTna: 74,
  policyRateTem: tnaToTem(74),
  reserveRequirementPct: 24,
  exchangeRegime: 'crawling-peg',
  cepoLayers: {
    importQuotas: true,
    financialDollarIntervention: false,
    retailSavingsRestriction: true,
  },
  globalContext: {
    fedRatePct: 5.25,
    commoditiesIndex: 95,
    lastUpdatedMonth: 1,
    fedRateDelta: 0.25,
    commoditiesDelta: 0,
    summary: 'Pared de vencimientos concentrados en los próximos 6 meses y Riesgo País elevado (1.650 pb).',
  },
  unifiedFloatBonusGranted: false,
  treasuryDeficitTrn: 1.35,
  politicalTension: 48,
  sectors: {
    economyMinistry: 50,
    banks: 40,
    exporters: 48,
  },
  minister: {
    id: 'hernan-lacunza',
    name: 'Hernán Lacunza',
    profile: 'pragmatic-emergency',
    profileLabel: 'Pragmático / Emergencia',
    partyAffiliation: 'pro',
    specialty: 'Perfilamiento de Vencimientos y Rollover',
    mandateSummary: 'Reperfilar vencimientos cortos con canjes voluntarios y LECAP/BONCER sin caer en default.',
    lowAlignmentStreak: 0,
    monthsInOffice: 1,
    reshuffleCount: 0,
  },
  lastCabinetEvent: null,
  lastElectionOutcome: null,
  scenarioId: 'short-minister-debt-wall',
  mandateStartMonth: 1,
  mandateLengthMonths: 12,
  victoryTargets: {
    maxMonthlyInflationPct: 3.0,
    minNetReservesUsdM: -500,
    minActivityIndex: 92.0,
    summaryText:
      'Mes 12: Rollover ≥ 100%, Equilibrio Fiscal, Riesgo País < 950 pb e IPC < 3,0%.',
  },
};

const shortMinisterFederalRigiTrailing = [5.2, 5.4, 5.5, 5.6, 5.8, 5.9, 6.0, 6.1, 6.1, 6.2, 6.3, 6.4];
const shortMinisterFederalRigiBase: MacroSnapshot = {
  month: 1,
  dateLabel: formatMandateDate(1),
  monthlyInflation: 6.4,
  remInflation3m: 7.0,
  annualInflation: computeAnnualInflation(shortMinisterFederalRigiTrailing),
  officialFx: 1050.0,
  financialFx: 1470.0,
  fxGap: 40.0,
  itcrm: 91.5,
  netReservesUsdM: -800,
  usdDepositEncajesUsdM: 8000,
  activeSwapsUsdM: 1500,
  grossReservesUsdM: 8700,
  usdDepositFlightRiskPct: 0,
  monetaryBaseTrn: 15.6,
  remuneratedLiabilitiesTrn: 19.8,
  totalMonetaryStockTrn: 35.4,
  activityIndex: 93.2,
  credibility: 42,
  policyRateTna: 70,
  policyRateTem: tnaToTem(70),
  reserveRequirementPct: 24,
  exchangeRegime: 'crawling-peg',
  cepoLayers: {
    importQuotas: true,
    financialDollarIntervention: false,
    retailSavingsRestriction: true,
  },
  globalContext: {
    fedRatePct: 4.5,
    commoditiesIndex: 102,
    lastUpdatedMonth: 1,
    fedRateDelta: 0,
    commoditiesDelta: 0,
    summary: 'Bloqueo de gobernadores en el Congreso frena leyes estructurales e inversiones en Vaca Muerta y Litio.',
  },
  unifiedFloatBonusGranted: false,
  treasuryDeficitTrn: 1.6,
  politicalTension: 62,
  sectors: {
    economyMinistry: 48,
    banks: 50,
    exporters: 52,
  },
  minister: {
    id: 'alfonso-prat-gay',
    name: 'Alfonso Prat-Gay',
    profile: 'pragmatic-emergency',
    profileLabel: 'Pragmático / Emergencia',
    partyAffiliation: 'ucr-federal',
    specialty: 'Pacto Fiscal Federal e Inversiones RIGI',
    mandateSummary: 'Alinear bloques provinciales para aprobar Ley RIGI, desarmar retenciones y reactivar actividad.',
    lowAlignmentStreak: 0,
    monthsInOffice: 1,
    reshuffleCount: 0,
  },
  lastCabinetEvent: null,
  lastElectionOutcome: null,
  scenarioId: 'short-minister-federal-rigi',
  mandateStartMonth: 1,
  mandateLengthMonths: 12,
  victoryTargets: {
    maxMonthlyInflationPct: 3.0,
    minNetReservesUsdM: 500,
    minActivityIndex: 95.0,
    summaryText:
      'Mes 12: Ley RIGI sancionada + Pactos Regionales activos, Equilibrio Fiscal y Actividad > 95 pts.',
  },
};

export const SHORT_CHALLENGE_CATALOG: Record<ShortChallengeId, ScenarioConfig> = {
  'short-unify-no-reserves': {
    id: 'short-unify-no-reserves',
    name: 'Salida del Cepo sin Reservas',
    difficultyLabel: 'Desafío 12 Turnos · Extremo',
    mandateLengthMonths: 12,
    shortChallengeSummary: '12 Meses · Unificar 0/3 Capas + Reservas ≥ +USD 500M',
    summary:
      'Desafío táctico de 1 año: heredás cepo en 3 capas, -USD 4.200M de reservas netas, brecha del 82% e inflación en 7,5%. Tenés solo 12 turnos para sanear el balance y unificar el dólar.',
    keyChallenge:
      'Acumular divisas y usar BOPREAL/LELINK/tasa real antes de levantar las 3 capas del cepo sin provocar una corrida cambiaria.',
    victorySummary:
      'Mes 12: Mercado Unificado (0 capas), Reservas ≥ +USD 500M, IPC < 3,5% y Actividad > 92 pts.',
    initialState: shortUnifyBase,
    initialPolicy: {
      policyRateTna: 98,
      reserveRequirementPct: 26,
      exchangeRegime: 'strict-controls',
      cepoLayers: {
        importQuotas: true,
        financialDollarIntervention: true,
        retailSavingsRestriction: true,
      },
      crawlingPegRatePct: 3.5,
      fxInterventionUsdM: 0,
      sterilizationPct: 65,
      sterilizationStrategy: 'fix-rate',
      rofexIntervention: 'none',
      treasuryAssistance: false,
    },
    initialShock: {
      id: 'init-short-unify',
      title: 'Demanda reprimida de importadores y vencimientos de deuda comercial atrasada',
      description:
        'Las empresas exigen certidumbre para el pago de importaciones mientras las reservas líquidas siguen en rojo.',
      category: 'Financiero',
      severity: 'critical',
      inflationPressure: 0.4,
      reservesImpactUsdM: -320,
      fxGapPressure: 3.2,
      activityImpact: -0.4,
      treasuryNeedDeltaBn: 0.2,
    },
    initialSectorMessages: {
      economyMinistry: 'Pide evitar una devaluación desordenada que espiralice el IPC antes de fin de año.',
      banks: 'Exigen tasa real positiva para renovar Letras mientras dure el apretón monetario.',
      exporters: 'Condicionan la liquidación plena de la cosecha a un cronograma creíble de salida del cepo.',
    },
    initialAdvisorTip:
      'Desafío 12 Turnos: saneá stock comercial con BOPREAL y acumulá reservas durante la Cosecha Gruesa (Abr–Jun) antes de abrir todas las capas del cepo.',
    trailingMonthlyInflations: shortUnifyTrailing,
    preMandateHistory: makeTrailingBaseline(shortUnifyBase, [
      { month: -2, infDelta: -0.6, remDelta: -0.7, tnaDelta: -10, resDelta: 1100, gapDelta: -14, itcrmDelta: 4.5, actDelta: 1.8, credDelta: 7 },
      { month: -1, infDelta: -0.4, remDelta: -0.4, tnaDelta: -6, resDelta: 700, gapDelta: -8, itcrmDelta: 2.5, actDelta: 1.0, credDelta: 4 },
      { month: 0, infDelta: -0.2, remDelta: -0.2, tnaDelta: -2, resDelta: 320, gapDelta: -4, itcrmDelta: 1.2, actDelta: 0.5, credDelta: 2 },
    ]),
    victoryTargets: shortUnifyBase.victoryTargets,
  },
  'short-drought-high-fed': {
    id: 'short-drought-high-fed',
    name: 'Shock Externo de Sequía y Fed Alta',
    difficultyLabel: 'Desafío 12 Turnos · Externo',
    mandateLengthMonths: 12,
    shortChallengeSummary: '12 Meses · Reservas ≥ USD 1.500M + IPC < 3,2%',
    summary:
      'Tormenta perfecta internacional de 12 meses: la Fed mantiene la tasa en 5,75%, los commodities caen a 76 pts y una Sequía Histórica recorta el 40% de los dólares del agro.',
    keyChallenge:
      'Defender las reservas durante la sequía y el Invierno Energético calibrando Bandas FX, tasa real y acuerdos de liquidez sin hundir la actividad.',
    victorySummary:
      'Mes 12: Reservas Netas ≥ USD 1.500M, IPC < 3,2% y Actividad > 93 pts.',
    initialState: shortDroughtBase,
    initialPolicy: {
      policyRateTna: 62,
      reserveRequirementPct: 24,
      exchangeRegime: 'crawling-peg',
      cepoLayers: {
        importQuotas: true,
        financialDollarIntervention: false,
        retailSavingsRestriction: true,
      },
      crawlingPegRatePct: 2.5,
      fxInterventionUsdM: 0,
      sterilizationPct: 60,
      sterilizationStrategy: 'fix-rate',
      rofexIntervention: 'none',
      treasuryAssistance: false,
    },
    initialShock: {
      id: 'init-short-drought',
      title: 'Recorte de estimaciones de cosecha gruesa y salida de fondos de mercados emergentes',
      description:
        'La tasa de la Fed en 5,75% y el déficit hídrico reducen simultáneamente la oferta comercial y financiera de divisas.',
      category: 'Externo',
      severity: 'negative',
      inflationPressure: 0.3,
      reservesImpactUsdM: -350,
      fxGapPressure: 3.5,
      activityImpact: -0.4,
      treasuryNeedDeltaBn: 0.15,
    },
    initialSectorMessages: {
      economyMinistry: 'Exige sostener la solvencia externa sin activar emisión fiscal al Tesoro.',
      banks: 'Demandan rendimiento competitivo frente al súper dólar global.',
      exporters: 'Reportan fuertes mermas de rinde por sequía y reclaman tipo de cambio competitivo.',
    },
    initialAdvisorTip:
      'Con Fed al 5,75% y sequía activa, cada dólar cuenta: usá Swap/Repo o FMI estratégicamente y evitá atrasar el ITCRM antes del Invierno Energético.',
    trailingMonthlyInflations: shortDroughtTrailing,
    preMandateHistory: makeTrailingBaseline(shortDroughtBase, [
      { month: -2, infDelta: -0.7, remDelta: -0.8, tnaDelta: -8, resDelta: 1200, gapDelta: -9, itcrmDelta: 3.6, actDelta: 2.0, credDelta: 6 },
      { month: -1, infDelta: -0.4, remDelta: -0.5, tnaDelta: -5, resDelta: 750, gapDelta: -5, itcrmDelta: 2.0, actDelta: 1.2, credDelta: 3 },
      { month: 0, infDelta: -0.2, remDelta: -0.2, tnaDelta: -2, resDelta: 350, gapDelta: -2, itcrmDelta: 0.9, actDelta: 0.5, credDelta: 1 },
    ]),
    victoryTargets: shortDroughtBase.victoryTargets,
  },
  'short-preelection-plan': {
    id: 'short-preelection-plan',
    name: 'Plan de Estabilización Pre-Electoral',
    difficultyLabel: 'Desafío 12 Turnos · Político',
    mandateLengthMonths: 12,
    shortChallengeSummary: 'Meses 13–24 · IPC < 2,8% + Actividad > 97,5 pts',
    summary:
      'Asumís en el Mes 13 a un año exacto de las Elecciones Legislativas (Mes 24): inflación en 6,8%, brecha del 38% y un Ministro Pro-Consumo que exige reactivación.',
    keyChallenge:
      'Desinflar por debajo del 2,8% antes de las urnas sin quebrar la actividad (>97,5 pts) ni perder el ancla ante la dolarización preelectoral.',
    victorySummary:
      'Mes 24: IPC < 2,8%, Actividad > 97,5 pts, Reservas ≥ USD 1.000M y Credibilidad ≥ 55%.',
    initialState: shortPreElectionBase,
    initialPolicy: {
      policyRateTna: 78,
      reserveRequirementPct: 24,
      exchangeRegime: 'crawling-peg',
      cepoLayers: {
        importQuotas: true,
        financialDollarIntervention: false,
        retailSavingsRestriction: true,
      },
      crawlingPegRatePct: 2.8,
      fxInterventionUsdM: 0,
      sterilizationPct: 60,
      sterilizationStrategy: 'fix-rate',
      rofexIntervention: 'none',
      treasuryAssistance: false,
    },
    initialShock: {
      id: 'init-short-preelection',
      title: 'Cobertura cambiaria temprana y reclamo salarial rumbo al año legislativo',
      description:
        'A doce meses de las legislativas, empresas y ahorristas anticipan cobertura mientras el Ministerio presiona por crédito productivo.',
      category: 'Político',
      severity: 'negative',
      inflationPressure: 0.4,
      reservesImpactUsdM: -220,
      fxGapPressure: 3.0,
      activityImpact: 0.1,
      treasuryNeedDeltaBn: 0.25,
    },
    initialSectorMessages: {
      economyMinistry: 'Pide usar el Cupo de Crédito Productivo PyME para llegar a las elecciones con actividad sólida.',
      banks: 'Exigen consistencia de tasas para evitar desarme de plazos fijos en la ventana preelectoral.',
      exporters: 'Evalúan el ritmo del crawling peg frente a la inflación antes de acelerar liquidaciones.',
    },
    initialAdvisorTip:
      'Tenés 12 meses hasta el cierre de las Legislativas (Mes 24). Consolidá 4+ turnos de consistencia para anclar expectativas y combiná tasa real positiva con Cupo PyME.',
    trailingMonthlyInflations: shortPreElectionTrailing,
    preMandateHistory: makeTrailingBaseline(shortPreElectionBase, [
      { month: 10, stepsBack: 3, infDelta: -0.9, remDelta: -1.0, tnaDelta: -8, resDelta: 900, gapDelta: -10, itcrmDelta: 3.4, actDelta: 1.9, credDelta: 8 },
      { month: 11, stepsBack: 2, infDelta: -0.5, remDelta: -0.6, tnaDelta: -5, resDelta: 550, gapDelta: -6, itcrmDelta: 2.0, actDelta: 1.1, credDelta: 5 },
      { month: 12, stepsBack: 1, infDelta: -0.2, remDelta: -0.3, tnaDelta: -2, resDelta: 250, gapDelta: -3, itcrmDelta: 0.9, actDelta: 0.5, credDelta: 2 },
    ]),
    victoryTargets: shortPreElectionBase.victoryTargets,
  },
  'short-bcra-leliq-disarm': {
    id: 'short-bcra-leliq-disarm',
    name: 'Desarme de LELIQ sin Hiperinflación',
    difficultyLabel: 'Desafío 12 Turnos · Balance BCRA',
    mandateLengthMonths: 12,
    shortChallengeSummary: '12 Meses · Reducir Pasivos Remunerados >45% + IPC < 3,5%',
    summary:
      'Heredás una montaña de Pasivos Remunerados equivalente al 280% de la Base Monetaria ($36,4 B) e inflación del 9,4%. Desarmá la bola de intereses sin desencadenar hiperinflación.',
    keyChallenge:
      'Combinar canje voluntario, tasa real equilibrada y coordinación fiscal sin soltar pesos sin demanda al mercado.',
    victorySummary:
      'Mes 12: Pasivos Remunerados reducidos >45%, IPC < 3,5%, Reservas ≥ +USD 500M y Actividad > 91,5 pts.',
    initialState: shortBcraLeliqBase,
    initialPolicy: {
      policyRateTna: 118,
      reserveRequirementPct: 30,
      exchangeRegime: 'strict-controls',
      cepoLayers: {
        importQuotas: true,
        financialDollarIntervention: true,
        retailSavingsRestriction: true,
      },
      crawlingPegRatePct: 4.5,
      fxInterventionUsdM: 0,
      sterilizationPct: 75,
      sterilizationStrategy: 'absorb-quantity',
      rofexIntervention: 'none',
      treasuryAssistance: false,
    },
    initialShock: {
      id: 'init-short-leliq',
      title: 'Megavencimiento semanal de Pases y Letras del BCRA por $36,4 B',
      description:
        'La emisión endógena por intereses amenaza con duplicar la Base Monetaria si los bancos acortan duración.',
      category: 'Financiero',
      severity: 'critical',
      inflationPressure: 0.6,
      reservesImpactUsdM: -200,
      fxGapPressure: 4.0,
      activityImpact: -0.3,
      treasuryNeedDeltaBn: 0.1,
    },
    initialSectorMessages: {
      economyMinistry: 'Exige evitar una licuación abrupta que dispare el dólar financiero.',
      banks: 'Piden Letras con premio por plazo o canje al Tesoro para estirar vencimientos.',
      exporters: 'Observan la absorción monetaria antes de acelerar liquidaciones en el MULC.',
    },
    initialAdvisorTip:
      'Usá Canjes Voluntarios y premio por plazo en Letras para estirar el muro de vencimientos mientras bajás la emisión endógena.',
    trailingMonthlyInflations: shortBcraLeliqTrailing,
    preMandateHistory: makeTrailingBaseline(shortBcraLeliqBase, [
      { month: -2, infDelta: -0.8, remDelta: -0.9, tnaDelta: -8, resDelta: 650, gapDelta: -10, itcrmDelta: 3.0, actDelta: 1.4, credDelta: 6 },
      { month: -1, infDelta: -0.5, remDelta: -0.6, tnaDelta: -4, resDelta: 400, gapDelta: -6, itcrmDelta: 1.8, actDelta: 0.8, credDelta: 3 },
      { month: 0, infDelta: -0.2, remDelta: -0.3, tnaDelta: -2, resDelta: 180, gapDelta: -3, itcrmDelta: 0.8, actDelta: 0.3, credDelta: 1 },
    ]),
    victoryTargets: shortBcraLeliqBase.victoryTargets,
  },
  'short-minister-deficit-zero': {
    id: 'short-minister-deficit-zero',
    name: 'Plan Déficit Cero en 12 Meses',
    difficultyLabel: 'Desafío Hacienda · 12 Turnos',
    mandateLengthMonths: 12,
    shortChallengeSummary: '12 Meses · Equilibrio Fiscal + Rollover ≥ 95% + IPC < 3,4%',
    summary:
      'Asumís Hacienda con déficit primario de -$2,65 B/mes, subsidios energéticos desbordados e inflación del 10,4%. Tenés 1 año para lograr Déficit Cero sin estallido social.',
    keyChallenge:
      'Podar subsidios con segmentación N1/N2/N3, ordenar obra pública y sostener rollover >95% sin quebrar la actividad.',
    victorySummary:
      'Mes 12: Equilibrio Fiscal (≤ $0,1 B), Rollover ≥ 95%, IPC < 3,4% y Actividad > 91 pts.',
    initialState: shortMinisterDeficitBase,
    initialPolicy: {
      policyRateTna: 96,
      reserveRequirementPct: 26,
      exchangeRegime: 'strict-controls',
      cepoLayers: {
        importQuotas: true,
        financialDollarIntervention: true,
        retailSavingsRestriction: true,
      },
      crawlingPegRatePct: 3.5,
      fxInterventionUsdM: 0,
      sterilizationPct: 65,
      sterilizationStrategy: 'fix-rate',
      rofexIntervention: 'none',
      treasuryAssistance: false,
    },
    initialShock: {
      id: 'init-short-min-deficit',
      title: 'Atraso tarifario récord y reclamo inmediato de CAMMESA por deuda flotante',
      description:
        'Los subsidios económicos consumen 2,4% del PBI y las generadoras reclaman pagos urgentes para evitar cortes.',
      category: 'Fiscal',
      severity: 'critical',
      inflationPressure: 0.5,
      reservesImpactUsdM: -180,
      fxGapPressure: 3.0,
      activityImpact: -0.3,
      treasuryNeedDeltaBn: 0.4,
    },
    initialSectorMessages: {
      economyMinistry: 'El Presidente del BCRA (IA) condicionará la baja de tasas a ver superávit primario real.',
      banks: 'Exigen señal fiscal creíble para renovar LECAPs sin exigir sobretasa punitiva.',
      exporters: 'Piden estabilidad macro y quita gradual de retenciones conforme mejore la caja.',
    },
    initialAdvisorTip:
      'Combiná Tarifa Social Focalizada (protegiendo N2) con recorte de transferencias discrecionales y ley de Presupuesto Equilibrado.',
    trailingMonthlyInflations: shortMinisterDeficitTrailing,
    preMandateHistory: makeTrailingBaseline(shortMinisterDeficitBase, [
      { month: -2, infDelta: -0.9, remDelta: -0.9, tnaDelta: -6, resDelta: 700, gapDelta: -9, itcrmDelta: 2.8, actDelta: 1.5, credDelta: 5 },
      { month: -1, infDelta: -0.5, remDelta: -0.5, tnaDelta: -4, resDelta: 420, gapDelta: -5, itcrmDelta: 1.5, actDelta: 0.9, credDelta: 3 },
      { month: 0, infDelta: -0.2, remDelta: -0.2, tnaDelta: -2, resDelta: 200, gapDelta: -2, itcrmDelta: 0.7, actDelta: 0.4, credDelta: 1 },
    ]),
    victoryTargets: shortMinisterDeficitBase.victoryTargets,
  },
  'short-minister-debt-wall': {
    id: 'short-minister-debt-wall',
    name: 'Reestructuración de Pared de Vencimientos',
    difficultyLabel: 'Desafío Hacienda · Finanzas 12T',
    mandateLengthMonths: 12,
    shortChallengeSummary: '12 Meses · Rollover ≥ 100% + Equilibrio Fiscal + IPC < 3,0%',
    summary:
      'Pared de vencimientos concentrados en los próximos 6 meses con Riesgo País en 1.650 pb y reservas netas negativas. Evitá el default soberano y normalizá la curva.',
    keyChallenge:
      'Alternar LECAPs, BONCER y Canjes Duales, coordinar con ANSES (FGS) y bajar el Riesgo País para volver a emitir Ley NY.',
    victorySummary:
      'Mes 12: Rollover ≥ 100%, Equilibrio Fiscal, Riesgo País comprimido, IPC < 3,0% y Actividad > 92 pts.',
    initialState: shortMinisterDebtWallBase,
    initialPolicy: {
      policyRateTna: 74,
      reserveRequirementPct: 24,
      exchangeRegime: 'crawling-peg',
      cepoLayers: {
        importQuotas: true,
        financialDollarIntervention: false,
        retailSavingsRestriction: true,
      },
      crawlingPegRatePct: 2.8,
      fxInterventionUsdM: 0,
      sterilizationPct: 60,
      sterilizationStrategy: 'fix-rate',
      rofexIntervention: 'none',
      treasuryAssistance: false,
    },
    initialShock: {
      id: 'init-short-min-wall',
      title: 'Concentración de vencimientos en M+1/M+3 supera el 55% del stock de deuda en pesos',
      description:
        'Fondos locales reducen duration ante la cercanía de megavencimientos y demandan cobertura CER o Dual.',
      category: 'Financiero',
      severity: 'critical',
      inflationPressure: 0.35,
      reservesImpactUsdM: -220,
      fxGapPressure: 3.5,
      activityImpact: -0.2,
      treasuryNeedDeltaBn: 0.3,
    },
    initialSectorMessages: {
      economyMinistry: 'El BCRA (IA) ofrece mesa de liquidez secundaria si consolidás el déficit debajo de $0,5 B.',
      banks: 'Exigen mix equilibrado de BONCER/LECAP y canjes de extensión para renovar >100%.',
      exporters: 'Acompañan si el Tesoro evita reperfilamientos compulsivos.',
    },
    initialAdvisorTip:
      'Ejecutá Canje Voluntario a Bonos Duales / Extensión de Curva y usá FGS en licitación primaria para asegurar rollover >105%.',
    trailingMonthlyInflations: shortMinisterDebtWallTrailing,
    preMandateHistory: makeTrailingBaseline(shortMinisterDebtWallBase, [
      { month: -2, infDelta: -0.6, remDelta: -0.7, tnaDelta: -6, resDelta: 600, gapDelta: -7, itcrmDelta: 2.2, actDelta: 1.2, credDelta: 5 },
      { month: -1, infDelta: -0.4, remDelta: -0.4, tnaDelta: -3, resDelta: 350, gapDelta: -4, itcrmDelta: 1.2, actDelta: 0.7, credDelta: 3 },
      { month: 0, infDelta: -0.2, remDelta: -0.2, tnaDelta: -1, resDelta: 160, gapDelta: -2, itcrmDelta: 0.6, actDelta: 0.3, credDelta: 1 },
    ]),
    victoryTargets: shortMinisterDebtWallBase.victoryTargets,
  },
  'short-minister-federal-rigi': {
    id: 'short-minister-federal-rigi',
    name: 'Pacto Fiscal y Aprobación de Ley RIGI',
    difficultyLabel: 'Desafío Hacienda · Federal 12T',
    mandateLengthMonths: 12,
    shortChallengeSummary: '12 Meses · Ley RIGI + Pactos Regionales + Actividad > 95 pts',
    summary:
      'Confluyen bloqueo parlamentario, amenaza de cuasi-monedas provinciales y recesión (93,2 pts). Negociá con gobernadores, aprobá la Ley RIGI y reactivá exportaciones.',
    keyChallenge:
      'Usar ATN y Pactos Fiscales Regionales para sumar mayorías en el Congreso, sancionar el RIGI y acelerar inversiones energéticas y mineras.',
    victorySummary:
      'Mes 12: Ley RIGI aprobada, Equilibrio Fiscal, Actividad > 95 pts, IPC < 3,0% y Reservas ≥ +USD 500M.',
    initialState: shortMinisterFederalRigiBase,
    initialPolicy: {
      policyRateTna: 70,
      reserveRequirementPct: 24,
      exchangeRegime: 'crawling-peg',
      cepoLayers: {
        importQuotas: true,
        financialDollarIntervention: false,
        retailSavingsRestriction: true,
      },
      crawlingPegRatePct: 2.5,
      fxInterventionUsdM: 0,
      sterilizationPct: 60,
      sterilizationStrategy: 'fix-rate',
      rofexIntervention: 'none',
      treasuryAssistance: false,
    },
    initialShock: {
      id: 'init-short-min-rigi',
      title: 'Gobernadores rechazan el paquete fiscal inicial y condicionan votos al envío de ATN',
      description:
        'Las provincias advierten sobre déficits subnacionales y traban en comisiones el tratamiento del régimen RIGI.',
      category: 'Político',
      severity: 'negative',
      inflationPressure: 0.3,
      reservesImpactUsdM: -150,
      fxGapPressure: 2.5,
      activityImpact: -0.5,
      treasuryNeedDeltaBn: 0.25,
    },
    initialSectorMessages: {
      economyMinistry: 'El BCRA (IA) respalda el pacto federal si no compromete la emisión ni el balance fiscal.',
      banks: 'Valoran la sanción del RIGI por su impacto positivo en divisas futuras y crédito corporativo.',
      exporters: 'Energía y Minería aguardan la aprobación del RIGI para liberar inversiones de USD 2.500M.',
    },
    initialAdvisorTip:
      'Firmá Pactos Fiscales Regionales (Centro/Patagonia/Norte) para sumar bancas en el Congreso, sancioná la Ley RIGI y bajá retenciones distorsivas.',
    trailingMonthlyInflations: shortMinisterFederalRigiTrailing,
    preMandateHistory: makeTrailingBaseline(shortMinisterFederalRigiBase, [
      { month: -2, infDelta: -0.5, remDelta: -0.6, tnaDelta: -5, resDelta: 500, gapDelta: -6, itcrmDelta: 2.0, actDelta: 1.4, credDelta: 4 },
      { month: -1, infDelta: -0.3, remDelta: -0.3, tnaDelta: -3, resDelta: 300, gapDelta: -3, itcrmDelta: 1.1, actDelta: 0.8, credDelta: 2 },
      { month: 0, infDelta: -0.1, remDelta: -0.1, tnaDelta: -1, resDelta: 140, gapDelta: -1, itcrmDelta: 0.5, actDelta: 0.3, credDelta: 1 },
    ]),
    victoryTargets: shortMinisterFederalRigiBase.victoryTargets,
  },
};

export const SHORT_CHALLENGE_LIST: ScenarioConfig[] = [
  SHORT_CHALLENGE_CATALOG['short-unify-no-reserves'],
  SHORT_CHALLENGE_CATALOG['short-drought-high-fed'],
  SHORT_CHALLENGE_CATALOG['short-preelection-plan'],
];

export const BCRA_SHORT_CHALLENGE_LIST: ScenarioConfig[] = [
  SHORT_CHALLENGE_CATALOG['short-bcra-leliq-disarm'],
  SHORT_CHALLENGE_CATALOG['short-unify-no-reserves'],
  SHORT_CHALLENGE_CATALOG['short-drought-high-fed'],
  SHORT_CHALLENGE_CATALOG['short-preelection-plan'],
];

export const MINISTER_SHORT_CHALLENGE_LIST: ScenarioConfig[] = [
  SHORT_CHALLENGE_CATALOG['short-minister-deficit-zero'],
  SHORT_CHALLENGE_CATALOG['short-minister-debt-wall'],
  SHORT_CHALLENGE_CATALOG['short-minister-federal-rigi'],
];

export function isShortChallengeId(id: string | undefined | null): id is ShortChallengeId {
  return (
    id === 'short-unify-no-reserves' ||
    id === 'short-drought-high-fed' ||
    id === 'short-preelection-plan' ||
    id === 'short-bcra-leliq-disarm' ||
    id === 'short-minister-deficit-zero' ||
    id === 'short-minister-debt-wall' ||
    id === 'short-minister-federal-rigi'
  );
}

// ============================================================================
// CRISIS HISTÓRICAS ARGENTINAS (4 ESCENARIOS JUGABLES PARA AMBOS ROLES)
// ============================================================================

const hist2002Trailing = [0.1, 0.0, -0.2, 0.1, 0.2, 0.4, 1.2, 2.3, 3.1, 4.0, 6.2, 8.5];
const hist2002Base: MacroSnapshot = {
  month: 1,
  dateLabel: formatMandateDate(1, 2002),
  monthlyInflation: 8.5,
  remInflation3m: 9.8,
  annualInflation: computeAnnualInflation(hist2002Trailing),
  officialFx: 3.1,
  financialFx: 3.75,
  fxGap: 21.0,
  itcrm: 148.0,
  netReservesUsdM: 1200,
  usdDepositEncajesUsdM: 4200,
  activeSwapsUsdM: 0,
  grossReservesUsdM: 5400,
  usdDepositFlightRiskPct: 0,
  monetaryBaseTrn: 7.4,
  remuneratedLiabilitiesTrn: 1.8,
  totalMonetaryStockTrn: 9.2,
  activityIndex: 79.5,
  credibility: 24,
  policyRateTna: 68,
  policyRateTem: tnaToTem(68),
  reserveRequirementPct: 24,
  exchangeRegime: 'crawling-peg',
  cepoLayers: {
    importQuotas: true,
    financialDollarIntervention: false,
    retailSavingsRestriction: true,
  },
  globalContext: {
    fedRatePct: 1.75,
    commoditiesIndex: 94,
    lastUpdatedMonth: 1,
    fedRateDelta: -0.5,
    commoditiesDelta: 4,
    summary: 'Post-default soberano y pesificación asimétrica: dólar ultra competitivo (ITCRM 148) pero sistema bancario y actividad en mínimos.',
  },
  unifiedFloatBonusGranted: false,
  treasuryDeficitTrn: 1.35,
  politicalTension: 78,
  sectors: {
    economyMinistry: 48,
    banks: 26,
    exporters: 72,
  },
  minister: {
    id: 'domingo-cavallo',
    name: 'Roberto Lavagna / Transición',
    profile: 'pragmatic-emergency',
    profileLabel: 'Pragmático / Emergencia',
    partyAffiliation: 'ucr-federal',
    specialty: 'Normalización Post-Convertibilidad y Reconstrucción Bancaria',
    mandateSummary: 'Reconstruir la demanda de dinero, levantar el corralón y sostener el superávit gemelo tras la salida del 1 a 1.',
    lowAlignmentStreak: 0,
    monthsInOffice: 1,
    reshuffleCount: 0,
  },
  lastCabinetEvent: null,
  lastElectionOutcome: null,
  scenarioId: 'historical-convertibilidad-2002',
  mandateStartMonth: 1,
  mandateLengthMonths: 48,
  victoryTargets: {
    maxMonthlyInflationPct: 2.0,
    minNetReservesUsdM: 8500,
    minActivityIndex: 96.0,
    minCredibility: 55,
    summaryText:
      'Mes 48: Normalizar tras el default con IPC < 2,0%, Reservas ≥ USD 8.500M, Actividad > 96 pts y Credibilidad ≥ 55%.',
  },
};

const hist2016Trailing = [2.1, 2.0, 2.2, 2.4, 2.3, 2.5, 2.6, 2.8, 3.0, 3.4, 3.8, 4.2];
const hist2016Base: MacroSnapshot = {
  month: 1,
  dateLabel: formatMandateDate(1, 2016),
  monthlyInflation: 4.2,
  remInflation3m: 4.5,
  annualInflation: computeAnnualInflation(hist2016Trailing),
  officialFx: 14.5,
  financialFx: 15.1,
  fxGap: 4.1,
  itcrm: 92.0,
  netReservesUsdM: 2400,
  usdDepositEncajesUsdM: 7600,
  activeSwapsUsdM: 3200,
  grossReservesUsdM: 13200,
  usdDepositFlightRiskPct: 0,
  monetaryBaseTrn: 12.8,
  remuneratedLiabilitiesTrn: 11.4,
  totalMonetaryStockTrn: 24.2,
  activityIndex: 98.2,
  credibility: 62,
  policyRateTna: 38,
  policyRateTem: tnaToTem(38),
  reserveRequirementPct: 20,
  exchangeRegime: 'free-float',
  cepoLayers: {
    importQuotas: false,
    financialDollarIntervention: false,
    retailSavingsRestriction: false,
  },
  globalContext: {
    fedRatePct: 0.5,
    commoditiesIndex: 97,
    lastUpdatedMonth: 1,
    fedRateDelta: 0.25,
    commoditiesDelta: -2,
    summary: 'Salida reciente del cepo cambiario con mercado unificado, acceso reabierto a Wall Street pero elevado déficit fiscal y sinceramiento tarifario.',
  },
  unifiedFloatBonusGranted: true,
  treasuryDeficitTrn: 1.95,
  politicalTension: 44,
  sectors: {
    economyMinistry: 64,
    banks: 66,
    exporters: 70,
  },
  minister: {
    id: 'alfonso-prat-gay',
    name: 'Alfonso Prat-Gay',
    profile: 'pragmatic-emergency',
    profileLabel: 'Pragmático / Emergencia',
    partyAffiliation: 'pro',
    specialty: 'Salida del Cepo, Gradualismo Fiscal y Metas de Inflación',
    mandateSummary: 'Coordinar el régimen de Metas de Inflación con la reducción gradual del déficit primario y normalización tarifaria.',
    lowAlignmentStreak: 0,
    monthsInOffice: 1,
    reshuffleCount: 0,
  },
  lastCabinetEvent: null,
  lastElectionOutcome: null,
  scenarioId: 'historical-cepo-2016',
  mandateStartMonth: 1,
  mandateLengthMonths: 48,
  victoryTargets: {
    maxMonthlyInflationPct: 1.5,
    minNetReservesUsdM: 10000,
    minActivityIndex: 100.0,
    minCredibility: 65,
    summaryText:
      'Mes 48: Sostener flotación sin cepo, IPC < 1,5%, Reservas ≥ USD 10.000M y Actividad > 100 pts.',
  },
};

const hist2018Trailing = [1.8, 1.9, 2.0, 2.1, 2.3, 2.4, 2.5, 2.7, 3.1, 3.6, 4.4, 5.1];
const hist2018Base: MacroSnapshot = {
  month: 1,
  dateLabel: formatMandateDate(5, 2018),
  monthlyInflation: 5.1,
  remInflation3m: 6.4,
  annualInflation: computeAnnualInflation(hist2018Trailing),
  officialFx: 28.5,
  financialFx: 31.4,
  fxGap: 10.2,
  itcrm: 86.0,
  netReservesUsdM: 6200,
  usdDepositEncajesUsdM: 8400,
  activeSwapsUsdM: 3500,
  grossReservesUsdM: 18100,
  usdDepositFlightRiskPct: 0,
  monetaryBaseTrn: 14.2,
  remuneratedLiabilitiesTrn: 21.6,
  totalMonetaryStockTrn: 35.8,
  activityIndex: 96.4,
  credibility: 44,
  policyRateTna: 60,
  policyRateTem: tnaToTem(60),
  reserveRequirementPct: 26,
  exchangeRegime: 'free-float',
  cepoLayers: {
    importQuotas: false,
    financialDollarIntervention: false,
    retailSavingsRestriction: false,
  },
  globalContext: {
    fedRatePct: 2.25,
    commoditiesIndex: 89,
    lastUpdatedMonth: 1,
    fedRateDelta: 0.5,
    commoditiesDelta: -9,
    summary: 'Sudden stop global por suba de tasas de la Fed, sequía severa y desarme acelerado de Carry Trade (LEBAC) en pleno acuerdo Stand-By con el FMI.',
  },
  unifiedFloatBonusGranted: true,
  treasuryDeficitTrn: 1.45,
  politicalTension: 58,
  sectors: {
    economyMinistry: 54,
    banks: 48,
    exporters: 52,
  },
  minister: {
    id: 'hernan-lacunza',
    name: 'Nicolás Dujovne / Acuerdo FMI',
    profile: 'orthodox-fiscal',
    profileLabel: 'Ortodoxo Fiscalista',
    partyAffiliation: 'pro',
    specialty: 'Ajuste Fiscal Acelerado y Programa Stand-By FMI',
    mandateSummary: 'Frenar la corrida cambiaria de capitales golondrina y cerrar la brecha fiscal bajo monitoreo trimestral del FMI.',
    lowAlignmentStreak: 0,
    monthsInOffice: 1,
    reshuffleCount: 0,
  },
  lastCabinetEvent: null,
  lastElectionOutcome: null,
  scenarioId: 'historical-fmi-2018',
  mandateStartMonth: 1,
  mandateLengthMonths: 48,
  victoryTargets: {
    maxMonthlyInflationPct: 1.8,
    minNetReservesUsdM: 7500,
    minActivityIndex: 95.5,
    minCredibility: 58,
    summaryText:
      'Mes 48: Contener la salida de capitales, IPC < 1,8%, Reservas ≥ USD 7.500M y Actividad > 95,5 pts.',
  },
};

const hist2024Trailing = [6.0, 6.3, 7.8, 8.4, 7.4, 8.3, 12.4, 12.7, 8.3, 12.8, 20.6, 12.8];
const hist2024Base: MacroSnapshot = {
  month: 1,
  dateLabel: formatMandateDate(1, 2024),
  monthlyInflation: 12.8,
  remInflation3m: 14.2,
  annualInflation: computeAnnualInflation(hist2024Trailing),
  officialFx: 825.0,
  financialFx: 1278.8,
  fxGap: 55.0,
  itcrm: 108.0,
  netReservesUsdM: -4500,
  usdDepositEncajesUsdM: 8200,
  activeSwapsUsdM: 3200,
  grossReservesUsdM: 6900,
  usdDepositFlightRiskPct: 35.0,
  monetaryBaseTrn: 11.2,
  remuneratedLiabilitiesTrn: 26.8,
  totalMonetaryStockTrn: 38.0,
  activityIndex: 91.2,
  credibility: 36,
  policyRateTna: 100,
  policyRateTem: tnaToTem(100),
  reserveRequirementPct: 30,
  exchangeRegime: 'strict-controls',
  cepoLayers: {
    importQuotas: true,
    financialDollarIntervention: true,
    retailSavingsRestriction: true,
  },
  globalContext: {
    fedRatePct: 5.25,
    commoditiesIndex: 95,
    lastUpdatedMonth: 1,
    fedRateDelta: 0,
    commoditiesDelta: -3,
    summary: 'Shock fiscal de Déficit Cero, pasivos remunerados en 239% de la Base Monetaria, deuda comercial importadora y reservas netas en -USD 4.500M.',
  },
  unifiedFloatBonusGranted: false,
  treasuryDeficitTrn: 2.15,
  politicalTension: 62,
  sectors: {
    economyMinistry: 66,
    banks: 46,
    exporters: 56,
  },
  minister: {
    id: 'luis-caputo',
    name: 'Luis Caputo',
    profile: 'orthodox-fiscal',
    profileLabel: 'Ortodoxo Fiscalista',
    partyAffiliation: 'lla',
    specialty: 'Déficit Cero, Saneamiento del Balance y Desarme de Pasivos',
    mandateSummary: 'Ejecutar ancla fiscal inmediata, migrar pasivos remunerados del BCRA al Tesoro y normalizar el balance de reservas.',
    lowAlignmentStreak: 0,
    monthsInOffice: 1,
    reshuffleCount: 0,
  },
  lastCabinetEvent: null,
  lastElectionOutcome: null,
  scenarioId: 'historical-deficit-cero-2024',
  mandateStartMonth: 1,
  mandateLengthMonths: 48,
  victoryTargets: {
    maxMonthlyInflationPct: 1.5,
    minNetReservesUsdM: 5000,
    minActivityIndex: 96.0,
    minCredibility: 65,
    summaryText:
      'Mes 48: Desarmar pasivos remunerados, IPC < 1,5%, Reservas ≥ USD 5.000M, Actividad > 96 pts y Credibilidad ≥ 65%.',
  },
};

export const HISTORICAL_CRISIS_CATALOG: Record<HistoricalCrisisId, ScenarioConfig> = {
  'historical-convertibilidad-2002': {
    id: 'historical-convertibilidad-2002',
    name: 'Salida de la Convertibilidad (2002)',
    difficultyLabel: 'Crisis Histórica · 2002',
    mandateLengthMonths: 48,
    shortChallengeSummary: '2002 · Default Soberano, ITCRM 148, Actividad 79,5 pts',
    summary:
      'Enero 2002: tras el colapso del 1 a 1, el default soberano y la pesificación asimétrica, heredás actividad en piso histórico (79,5 pts), bancos fracturados y dólar ultra competitivo.',
    keyChallenge:
      'Reconstruir la confianza en el peso, contener el salto inflacionario post-devaluación y reactivar la economía real desde el piso de la depresión.',
    victorySummary:
      'Mes 48: IPC < 2,0%, Reservas Netas ≥ USD 8.500M, Actividad > 96 pts y salida del Default Selectivo.',
    initialState: hist2002Base,
    initialPolicy: {
      policyRateTna: 68,
      reserveRequirementPct: 24,
      exchangeRegime: 'crawling-peg',
      cepoLayers: {
        importQuotas: true,
        financialDollarIntervention: false,
        retailSavingsRestriction: true,
      },
      crawlingPegRatePct: 2.0,
      fxInterventionUsdM: 150,
      sterilizationPct: 55,
      sterilizationStrategy: 'fix-rate',
      rofexIntervention: 'none',
      treasuryAssistance: false,
    },
    initialShock: {
      id: 'init-hist-2002',
      title: 'Pesificación asimétrica, corralón bancario y cierre total del crédito externo',
      description:
        'Las calificadoras ubican la deuda en Default Selectivo (SD) y los bancos sufren retiros masivos mientras el tipo de cambio real ofrece un enorme superávit comercial potencial.',
      category: 'Financiero',
      severity: 'critical',
      inflationPressure: 0.9,
      reservesImpactUsdM: -250,
      fxGapPressure: 4.0,
      activityImpact: -0.8,
      treasuryNeedDeltaBn: 0.3,
    },
    initialSectorMessages: {
      economyMinistry: 'Exige sostener superávit primario y reconstruir la recaudación sin desbordar la emisión.',
      banks: 'En emergencia patrimonial tras la pesificación: piden liquidez ordenada y reglas claras.',
      exporters: 'Fuerte rentabilidad con ITCRM 148; reclaman estabilidad tributaria para liquidar divisas.',
    },
    initialAdvisorTip:
      'Crisis 2002: aprovechá el tipo de cambio real competitivo (ITCRM 148) para acumular reservas y salir del Default Selectivo sin atrasar el peso.',
    trailingMonthlyInflations: hist2002Trailing,
    preMandateHistory: makeTrailingBaseline(
      hist2002Base,
      [
        { month: -2, infDelta: -7.5, remDelta: -8.0, tnaDelta: -42, resDelta: 2400, gapDelta: -18, itcrmDelta: -75, actDelta: 6.5, credDelta: 18 },
        { month: -1, infDelta: -5.2, remDelta: -5.5, tnaDelta: -28, resDelta: 1400, gapDelta: -12, itcrmDelta: -50, actDelta: 4.0, credDelta: 10 },
        { month: 0, infDelta: -2.4, remDelta: -2.6, tnaDelta: -12, resDelta: 600, gapDelta: -5, itcrmDelta: -20, actDelta: 1.5, credDelta: 4 },
      ],
      { baseDateLabel: hist2002Base.dateLabel }
    ),
    victoryTargets: hist2002Base.victoryTargets,
  },

  'historical-cepo-2016': {
    id: 'historical-cepo-2016',
    name: 'Salida del Cepo y Metas de Inflación (2016)',
    difficultyLabel: 'Crisis Histórica · 2016',
    mandateLengthMonths: 48,
    shortChallengeSummary: '2016 · Dólar Unificado, Déficit Fiscal Alto y Metas de IPC',
    summary:
      'Enero 2016: mercado cambiario recién unificado sin cepo y regreso al financiamiento internacional, pero con elevado déficit fiscal, rezago tarifario y tasas altas para anclar expectativas.',
    keyChallenge:
      'Coordinar la política monetaria de Metas de Inflación con una consolidación fiscal creíble antes de que el endeudamiento y el atraso cambiario (ITCRM) generen vulnerabilidad.',
    victorySummary:
      'Mes 48: Sostener mercado unificado, IPC < 1,5%, Reservas ≥ USD 10.000M y Actividad > 100 pts.',
    initialState: hist2016Base,
    initialPolicy: {
      policyRateTna: 38,
      reserveRequirementPct: 20,
      exchangeRegime: 'free-float',
      cepoLayers: {
        importQuotas: false,
        financialDollarIntervention: false,
        retailSavingsRestriction: false,
      },
      crawlingPegRatePct: 1.5,
      fxInterventionUsdM: 100,
      sterilizationPct: 75,
      sterilizationStrategy: 'absorb-quantity',
      rofexIntervention: 'none',
      treasuryAssistance: false,
    },
    initialShock: {
      id: 'init-hist-2016',
      title: 'Sinceramiento tarifario y traspaso a precios tras la unificación cambiaria',
      description:
        'La recomposición de tarifas de energía y transporte suma presión al IPC de corto plazo mientras el Tesoro aún financia un déficit elevado.',
      category: 'Fiscal',
      severity: 'negative',
      inflationPressure: 0.5,
      reservesImpactUsdM: 150,
      fxGapPressure: 1.2,
      activityImpact: -0.3,
      treasuryNeedDeltaBn: 0.25,
    },
    initialSectorMessages: {
      economyMinistry: 'Impulsa gradualismo fiscal apoyado en crédito externo mientras coordina metas con el BCRA.',
      banks: 'Fuerte demanda de LEBACs en pesos por tasas reales atractivas en un mercado sin cepo.',
      exporters: 'Liquidan con normalidad tras la baja inicial de retenciones y la unificación cambiaria.',
    },
    initialAdvisorTip:
      'Escenario 2016: vigilá el stock de Carry Trade y el ITCRM (<85 drena divisas por turismo). Sin ancla fiscal firme, las tasas altas engordan los pasivos remunerados.',
    trailingMonthlyInflations: hist2016Trailing,
    preMandateHistory: makeTrailingBaseline(
      hist2016Base,
      [
        { month: -2, infDelta: -1.4, remDelta: -1.4, tnaDelta: -10, resDelta: -900, gapDelta: 38, itcrmDelta: -16, actDelta: 1.6, credDelta: -18 },
        { month: -1, infDelta: -0.9, remDelta: -0.9, tnaDelta: -6, resDelta: -500, gapDelta: 22, itcrmDelta: -10, actDelta: 1.0, credDelta: -10 },
        { month: 0, infDelta: -0.4, remDelta: -0.4, tnaDelta: -3, resDelta: -200, gapDelta: 8, itcrmDelta: -4, actDelta: 0.4, credDelta: -4 },
      ],
      { baseDateLabel: hist2016Base.dateLabel }
    ),
    victoryTargets: hist2016Base.victoryTargets,
  },

  'historical-fmi-2018': {
    id: 'historical-fmi-2018',
    name: 'Crisis Cambiaria y Acuerdo FMI (2018)',
    difficultyLabel: 'Crisis Histórica · 2018',
    mandateLengthMonths: 48,
    shortChallengeSummary: '2018 · Sudden Stop, Fuga de Carry Trade (USD 4,2B) y FMI',
    summary:
      'Mayo 2018: la suba de tasas de la Fed y una sequía severa detonan un sudden stop. Capitales golondrina (USD 4.200M) salen en masa mientras se negocia un acuerdo Stand-By con el FMI.',
    keyChallenge:
      'Frenar el desarme desordenado de Carry Trade, evitar la espiral inflacionaria y cumplir las metas trimestrales de reservas y equilibrio fiscal del FMI.',
    victorySummary:
      'Mes 48: Contener corrida externa, IPC < 1,8%, Reservas ≥ USD 7.500M y Actividad > 95,5 pts.',
    initialState: hist2018Base,
    initialPolicy: {
      policyRateTna: 60,
      reserveRequirementPct: 26,
      exchangeRegime: 'free-float',
      cepoLayers: {
        importQuotas: false,
        financialDollarIntervention: false,
        retailSavingsRestriction: false,
      },
      crawlingPegRatePct: 3.0,
      fxInterventionUsdM: -350,
      sterilizationPct: 70,
      sterilizationStrategy: 'absorb-quantity',
      rofexIntervention: 'low',
      treasuryAssistance: false,
    },
    initialShock: {
      id: 'init-hist-2018',
      title: 'Sudden stop emergente: desarme masivo de LEBACs y suba de rendimientos en EE.UU.',
      description:
        'Fondos del exterior desarman posiciones de Carry Trade de corto plazo tras la suba de la Fed, forzando ventas de reservas y subas de tasas de emergencia.',
      category: 'Externo',
      severity: 'critical',
      inflationPressure: 0.7,
      reservesImpactUsdM: -650,
      fxGapPressure: 4.5,
      activityImpact: -0.7,
      treasuryNeedDeltaBn: 0.35,
    },
    initialSectorMessages: {
      economyMinistry: 'Acelera el recorte fiscal para cerrar el acuerdo Stand-By con el directorio del FMI.',
      banks: 'Exigen tasas muy altas y encajes previsibles para migrar el stock de LEBACs a LELIQs.',
      exporters: 'Golpeados por la sequía de campaña, liquidan por debajo del promedio histórico.',
    },
    initialAdvisorTip:
      'Crisis 2018: tenés USD 4.200M de Carry Trade altamente volátil. Asegurá un ancla monetaria/fiscal contundente y cuidá las metas del FMI.',
    trailingMonthlyInflations: hist2018Trailing,
    preMandateHistory: makeTrailingBaseline(
      hist2018Base,
      [
        { month: -2, infDelta: -2.4, remDelta: -2.8, tnaDelta: -28, resDelta: 4200, gapDelta: -7, itcrmDelta: -10, actDelta: 3.2, credDelta: 18 },
        { month: -1, infDelta: -1.6, remDelta: -1.9, tnaDelta: -18, resDelta: 2500, gapDelta: -5, itcrmDelta: -6, actDelta: 2.0, credDelta: 11 },
        { month: 0, infDelta: -0.7, remDelta: -0.9, tnaDelta: -8, resDelta: 1100, gapDelta: -2, itcrmDelta: -3, actDelta: 0.9, credDelta: 5 },
      ],
      { baseDateLabel: hist2018Base.dateLabel }
    ),
    victoryTargets: hist2018Base.victoryTargets,
  },

  'historical-deficit-cero-2024': {
    id: 'historical-deficit-cero-2024',
    name: 'Plan Déficit Cero y Desarme de Pasivos (2024)',
    difficultyLabel: 'Crisis Histórica · 2024',
    mandateLengthMonths: 48,
    shortChallengeSummary: '2024 · Reservas -USD 4,5B, IPC 12,8%, Pasivos 239% Base',
    summary:
      'Enero 2024: reservas netas profundamente negativas (-USD 4.500M), inflación de dos dígitos (12,8%), cepo en 3 capas y pasivos remunerados que duplican la Base Monetaria.',
    keyChallenge:
      'Sostener el ancla fiscal de Déficit Cero, sanear el balance del BCRA con BOPREAL/migración al Tesoro, canalizar Argendólares del blanqueo y salir del cepo sin corrida.',
    victorySummary:
      'Mes 48: IPC < 1,5%, Reservas ≥ USD 5.000M, Actividad > 96 pts y Credibilidad ≥ 65%.',
    initialState: hist2024Base,
    initialPolicy: {
      policyRateTna: 100,
      reserveRequirementPct: 30,
      exchangeRegime: 'strict-controls',
      cepoLayers: {
        importQuotas: true,
        financialDollarIntervention: true,
        retailSavingsRestriction: true,
      },
      crawlingPegRatePct: 2.0,
      fxInterventionUsdM: 200,
      sterilizationPct: 65,
      sterilizationStrategy: 'fix-rate',
      rofexIntervention: 'none',
      treasuryAssistance: false,
    },
    initialShock: {
      id: 'init-hist-2024',
      title: 'Sinceramiento cambiario inicial, deuda importadora récord y ajuste fiscal de choque',
      description:
        'El reacomodamiento de precios relativos dispara el IPC de entrada mientras el Tesoro aplica recorte estricto de subsidios y obra pública para eliminar el déficit financiero.',
      category: 'Fiscal',
      severity: 'critical',
      inflationPressure: 0.8,
      reservesImpactUsdM: -300,
      fxGapPressure: 3.5,
      activityImpact: -1.1,
      treasuryNeedDeltaBn: -0.35,
    },
    initialSectorMessages: {
      economyMinistry: 'Comprometido con el Déficit Cero innegociable y el saneamiento patrimonial conjunto con el BCRA.',
      banks: 'Buscan migrar liquidez de Pases BCRA a LECAPs del Tesoro y crédito privado en USD.',
      exporters: 'Fuerte oferta inicial tras la corrección cambiaria, pero reclaman horizonte de quita de retenciones y cepo.',
    },
    initialAdvisorTip:
      'Escenario 2024: combiná ancla fiscal, desarme ordenado de pasivos y Blanqueo/Competencia de Monedas para sumar Argendólares y recomponer reservas sin emisión.',
    trailingMonthlyInflations: hist2024Trailing,
    preMandateHistory: makeTrailingBaseline(
      hist2024Base,
      [
        { month: -2, infDelta: -3.2, remDelta: -3.5, tnaDelta: 15, resDelta: 1400, gapDelta: 65, itcrmDelta: -32, actDelta: 4.2, credDelta: -8 },
        { month: -1, infDelta: 4.5, remDelta: 3.8, tnaDelta: 8, resDelta: 800, gapDelta: 35, itcrmDelta: -18, actDelta: 2.5, credDelta: -4 },
        { month: 0, infDelta: 1.8, remDelta: 1.5, tnaDelta: 3, resDelta: 350, gapDelta: 14, itcrmDelta: -6, actDelta: 1.1, credDelta: -2 },
      ],
      { baseDateLabel: hist2024Base.dateLabel }
    ),
    victoryTargets: hist2024Base.victoryTargets,
  },
};

export const HISTORICAL_CRISIS_LIST: ScenarioConfig[] = [
  HISTORICAL_CRISIS_CATALOG['historical-convertibilidad-2002'],
  HISTORICAL_CRISIS_CATALOG['historical-cepo-2016'],
  HISTORICAL_CRISIS_CATALOG['historical-fmi-2018'],
  HISTORICAL_CRISIS_CATALOG['historical-deficit-cero-2024'],
];

export function isHistoricalCrisisScenarioId(
  id: string | undefined | null
): id is HistoricalCrisisId {
  return (
    id === 'historical-convertibilidad-2002' ||
    id === 'historical-cepo-2016' ||
    id === 'historical-fmi-2018' ||
    id === 'historical-deficit-cero-2024'
  );
}

export function getScenarioConfigById(id: ScenarioId): ScenarioConfig {
  if (isShortChallengeId(id)) {
    return SHORT_CHALLENGE_CATALOG[id];
  }
  if (isHistoricalCrisisScenarioId(id)) {
    return HISTORICAL_CRISIS_CATALOG[id];
  }
  if (id in SCENARIOS) {
    return SCENARIOS[id as LegacyScenarioId];
  }
  return SCENARIOS['herencia-critica'];
}
