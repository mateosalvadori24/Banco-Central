import type {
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
  options?: { fixedOfficialFx?: number }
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
      dateLabel: formatMandateDate(o.month),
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
};

export const SHORT_CHALLENGE_LIST: ScenarioConfig[] = [
  SHORT_CHALLENGE_CATALOG['short-unify-no-reserves'],
  SHORT_CHALLENGE_CATALOG['short-drought-high-fed'],
  SHORT_CHALLENGE_CATALOG['short-preelection-plan'],
];

export function isShortChallengeId(id: string | undefined | null): id is ShortChallengeId {
  return (
    id === 'short-unify-no-reserves' ||
    id === 'short-drought-high-fed' ||
    id === 'short-preelection-plan'
  );
}

export function getScenarioConfigById(id: ScenarioId): ScenarioConfig {
  if (isShortChallengeId(id)) {
    return SHORT_CHALLENGE_CATALOG[id];
  }
  if (id in SCENARIOS) {
    return SCENARIOS[id as LegacyScenarioId];
  }
  return SCENARIOS['herencia-critica'];
}
