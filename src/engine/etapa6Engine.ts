import type {
  BaseMoneyFactorEntry,
  BcraBillId,
  BudgetOpinionChoice,
  ConsumerCreditMode,
  CorporateDebtAccessPct,
  CrisisRoomChoiceId,
  CrisisRoomEvent,
  CrisisRoomPhase,
  CrisisRoomScenarioId,
  ExporterSettlementDays,
  GhostRunData,
  GhostRunPoint,
  GovernanceLegislationState,
  ImporterAccessMode,
  IrreversibleRegimeType,
  MacroSnapshot,
  Milestone,
  NormativaComAState,
  PolicyDecision,
  PreTurnStressResult,
  PreTurnStressShockId,
  StateEntityAgreementId,
  WalletEncajePct,
  YieldCurvePoint,
} from '../simulation/types';
import { tnaToTem } from '../simulation/scenarios';

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

function round1(value: number): number {
  return Number(value.toFixed(1));
}

function round2(value: number): number {
  return Number(value.toFixed(2));
}

// ============================================================================
// 1. PODER NORMATIVO DEL BCRA (COMUNICACIONES "A" DIRECTAS)
// ============================================================================

export function createInitialNormativaComA(): NormativaComAState {
  return {
    walletEncajePct: 0,
    exporterSettlementDays: 30,
    importerAccessMode: '30-60-90',
    consumerCreditMode: 'inactive',
    corporateDebtAccessPct: 40,
    lastNotice: null,
  };
}

export function normalizeNormativaComA(
  raw?: Partial<NormativaComAState> | null
): NormativaComAState {
  const base = createInitialNormativaComA();
  if (!raw) return base;
  const walletEncajePct: WalletEncajePct =
    raw.walletEncajePct === 10 || raw.walletEncajePct === 20 || raw.walletEncajePct === 30
      ? raw.walletEncajePct
      : 0;
  const exporterSettlementDays: ExporterSettlementDays =
    raw.exporterSettlementDays === 15 ||
    raw.exporterSettlementDays === 90 ||
    raw.exporterSettlementDays === 180
      ? raw.exporterSettlementDays
      : 30;
  const importerAccessMode: ImporterAccessMode =
    raw.importerAccessMode === 'spot' || raw.importerAccessMode === 'administered'
      ? raw.importerAccessMode
      : '30-60-90';
  const consumerCreditMode: ConsumerCreditMode =
    raw.consumerCreditMode === 'moderate' || raw.consumerCreditMode === 'aggressive'
      ? raw.consumerCreditMode
      : 'inactive';
  const corporateDebtAccessPct: CorporateDebtAccessPct =
    raw.corporateDebtAccessPct === 0 || raw.corporateDebtAccessPct === 100
      ? raw.corporateDebtAccessPct
      : 40;
  return {
    walletEncajePct,
    exporterSettlementDays,
    importerAccessMode,
    consumerCreditMode,
    corporateDebtAccessPct,
    lastNotice: raw.lastNotice ?? null,
  };
}

/**
 * Auto-calibrates Comunicaciones "A" when playing in Modo Ejecutivo (Directorio Técnico).
 */
export function applyExecutiveNormativaComA(current: MacroSnapshot): NormativaComAState {
  const walletEncajePct: WalletEncajePct =
    current.fxGap >= 35 || current.monthlyInflation >= 7 ? 20 : current.fxGap >= 20 ? 10 : 0;
  const exporterSettlementDays: ExporterSettlementDays =
    current.netReservesUsdM < -1500 ? 15 : current.netReservesUsdM > 6000 ? 90 : 30;
  const importerAccessMode: ImporterAccessMode =
    current.netReservesUsdM >= 5000 && current.fxGap < 15
      ? 'spot'
      : current.netReservesUsdM < -3000
        ? 'administered'
        : '30-60-90';
  const consumerCreditMode: ConsumerCreditMode =
    current.activityIndex < 92 && current.monthlyInflation < 4.5 ? 'moderate' : 'inactive';
  const corporateDebtAccessPct: CorporateDebtAccessPct =
    current.netReservesUsdM >= 4000 ? 100 : current.netReservesUsdM < -2000 ? 0 : 40;
  return {
    walletEncajePct,
    exporterSettlementDays,
    importerAccessMode,
    consumerCreditMode,
    corporateDebtAccessPct,
    lastNotice: 'Directorio Técnico calibró automáticamente las Comunicaciones "A" en Modo Ejecutivo.',
  };
}

export interface NormativaComATurnEffect {
  fxGapDeltaPp: number;
  reservesDeltaUsdM: number;
  inflationDeltaPp: number;
  activityDeltaPts: number;
  baseMoneyDeltaTrn: number;
  banksDeltaPts: number;
  exportersDeltaPts: number;
  ministryDeltaPts: number;
  countryRiskDeltaBps: number;
  commercialDebtDeltaUsdB: number;
  summary: string | null;
}

/**
 * Evaluates monthly macroeconomic effects of Comunicaciones "A".
 * At neutral defaults (0%, 30d, 30-60-90, inactive, 40%), returns exact 0 deltas (zero regression).
 */
export function evaluateNormativaComATurn(
  rawState?: NormativaComAState | null
): NormativaComATurnEffect {
  const state = normalizeNormativaComA(rawState);
  let fxGapDeltaPp = 0;
  let reservesDeltaUsdM = 0;
  let inflationDeltaPp = 0;
  let activityDeltaPts = 0;
  let baseMoneyDeltaTrn = 0;
  let banksDeltaPts = 0;
  let exportersDeltaPts = 0;
  let ministryDeltaPts = 0;
  let countryRiskDeltaBps = 0;
  let commercialDebtDeltaUsdB = 0;
  const notes: string[] = [];

  // a) Billeteras Virtuales y Money Market (Encaje sobre cuentas remuneradas)
  if (state.walletEncajePct > 0) {
    const steps = state.walletEncajePct / 10; // 1, 2, 3
    fxGapDeltaPp -= round1(steps * 1.1);
    baseMoneyDeltaTrn -= round2(steps * 0.28);
    activityDeltaPts -= round1(steps * 0.25);
    banksDeltaPts -= Math.round(steps * 1.2);
    notes.push(`Encaje Money Market ${state.walletEncajePct}% (-${round1(steps * 1.1)} pp brecha)`);
  }

  // b) Plazos de Liquidación Exportadores (MULC) — neutral baseline 30 días
  if (state.exporterSettlementDays === 15) {
    reservesDeltaUsdM += 260;
    exportersDeltaPts -= 4;
    notes.push('MULC Expo 15d (+USD 260M, fricción agro)');
  } else if (state.exporterSettlementDays === 90) {
    reservesDeltaUsdM -= 180;
    exportersDeltaPts += 3;
    activityDeltaPts += 0.2;
    notes.push('MULC Expo 90d (+3 relación agro, -USD 180M flujo)');
  } else if (state.exporterSettlementDays === 180) {
    reservesDeltaUsdM -= 360;
    exportersDeltaPts += 6;
    activityDeltaPts += 0.35;
    notes.push('MULC Expo 180d (+6 agro, menor liquidación inmediata)');
  }

  // b2) Plazos de Acceso Importadores — neutral baseline 30-60-90
  if (state.importerAccessMode === 'spot') {
    reservesDeltaUsdM -= 280;
    activityDeltaPts += 0.55;
    inflationDeltaPp -= 0.15;
    commercialDebtDeltaUsdB -= 0.45;
    notes.push('Impo Contado (+0,55 actividad, -USD 280M)');
  } else if (state.importerAccessMode === 'administered') {
    reservesDeltaUsdM += 240;
    activityDeltaPts -= 0.65;
    inflationDeltaPp += 0.25;
    fxGapDeltaPp += 1.4;
    commercialDebtDeltaUsdB += 0.5;
    notes.push('Impo Administrado (+USD 240M, -0,65 actividad)');
  }

  // c) Financiación al Consumo y Tarjetas — neutral baseline inactive
  if (state.consumerCreditMode === 'moderate') {
    activityDeltaPts += 0.45;
    inflationDeltaPp += 0.2;
    baseMoneyDeltaTrn += 0.22;
    banksDeltaPts -= 2;
    ministryDeltaPts += 2;
    notes.push('Cuotas Consumo Moderado (+0,45 actividad, +0,2 pp IPC)');
  } else if (state.consumerCreditMode === 'aggressive') {
    activityDeltaPts += 0.9;
    inflationDeltaPp += 0.55;
    baseMoneyDeltaTrn += 0.52;
    fxGapDeltaPp += 1.2;
    banksDeltaPts -= 5;
    ministryDeltaPts += 4;
    notes.push('Tope Tarjetas + Cuotas Expansivas (+0,9 actividad, +0,55 pp IPC)');
  }

  // d) Refinanciación de Deuda Corporativa y Giros — neutral baseline 40%
  if (state.corporateDebtAccessPct === 0) {
    reservesDeltaUsdM += 190;
    fxGapDeltaPp += 1.6;
    countryRiskDeltaBps += 45;
    commercialDebtDeltaUsdB += 0.35;
    notes.push('Deuda Corp. 0% MULC (+USD 190M, +45 pb EMBI)');
  } else if (state.corporateDebtAccessPct === 100) {
    reservesDeltaUsdM -= 260;
    fxGapDeltaPp -= 1.4;
    countryRiskDeltaBps -= 55;
    commercialDebtDeltaUsdB -= 0.5;
    notes.push('Deuda Corp. 100% MULC (-55 pb EMBI, -USD 260M)');
  }

  return {
    fxGapDeltaPp: round1(fxGapDeltaPp),
    reservesDeltaUsdM: Math.round(reservesDeltaUsdM),
    inflationDeltaPp: round2(inflationDeltaPp),
    activityDeltaPts: round2(activityDeltaPts),
    baseMoneyDeltaTrn: round2(baseMoneyDeltaTrn),
    banksDeltaPts: Math.round(banksDeltaPts),
    exportersDeltaPts: Math.round(exportersDeltaPts),
    ministryDeltaPts: Math.round(ministryDeltaPts),
    countryRiskDeltaBps: Math.round(countryRiskDeltaBps),
    commercialDebtDeltaUsdB: round2(commercialDebtDeltaUsdB),
    summary: notes.length > 0 ? `Com. "A": ${notes.join(' · ')}.` : null,
  };
}

// ============================================================================
// 2. INICIATIVA LEGISLATIVA, DICTAMEN PRESUPUESTARIO Y ENTES ESTATALES
// ============================================================================

export interface BcraBillSpec {
  id: BcraBillId;
  title: string;
  shortTitle: string;
  description: string;
  benefitLabel: string;
  politicalCostLabel: string;
  /** Support weights by party (0..1) representing structural alignment with the bill */
  partyAffinity: {
    lla: number;
    pro: number;
    ucrFederal: number;
    uxp: number;
  };
}

export const BCRA_BILL_CATALOG: BcraBillSpec[] = [
  {
    id: 'charter-single-mandate',
    title: 'Reforma de Carta Orgánica: Mandato Único de Estabilidad',
    shortTitle: 'Mandato Único',
    description:
      'Reforma la Ley 24.144 fijando la estabilidad de precios como objetivo exclusivo del BCRA y blinda la estabilidad de los Directores.',
    benefitLabel: '+6 Credibilidad, -35 pb EMBI y menor inercia REM (-0,15 pp/mes).',
    politicalCostLabel: 'Requiere ≥51% de apoyo parlamentario (LLA + PRO + UCR/Federal).',
    partyAffinity: { lla: 0.95, pro: 0.88, ucrFederal: 0.58, uxp: 0.12 },
  },
  {
    id: 'ban-treasury-advances',
    title: 'Prohibición Legal de Adelantos Transitorios al Tesoro',
    shortTitle: 'Prohibición Adelantos',
    description:
      'Prohíbe por ley penal la asistencia monetaria directa del BCRA al Tesoro Nacional salvo emergencia votada por 2/3 del Congreso.',
    benefitLabel: '+5 Credibilidad, -45 pb EMBI y refuerzo de consolidación fiscal.',
    politicalCostLabel: 'Bloquea legalmente la emisión fiscal directa al Tesoro.',
    partyAffinity: { lla: 0.96, pro: 0.9, ucrFederal: 0.54, uxp: 0.08 },
  },
  {
    id: 'capital-repatriation-cera',
    title: 'Ley de Exteriorización de Capitales / Blanqueo (Cuentas CERA)',
    shortTitle: 'Blanqueo CERA',
    description:
      'Habilita cuentas especiales CERA con alícuota cero para exteriorizar dólares billete hacia el sistema financiero local.',
    benefitLabel: '+USD 1.800M en encajes USD, +USD 650M reservas netas y -4 pp brecha.',
    politicalCostLabel: 'Mayor respaldo con LLA, PRO y gobernadores UCR/Federal.',
    partyAffinity: { lla: 0.9, pro: 0.85, ucrFederal: 0.66, uxp: 0.25 },
  },
  {
    id: 'currency-competition-law',
    title: 'Marco Jurídico de Competencia de Monedas e Intangibilidad',
    shortTitle: 'Competencia Monedas',
    description:
      'Garantiza por ley la libre contratación en dólares y la intangibilidad absoluta de depósitos bancarios en moneda extranjera.',
    benefitLabel: '+5 Credibilidad, habilita remonetización en USD y paso previo a Dolarización/Caja.',
    politicalCostLabel: 'Fuerte resistencia de Unión por la Patria; exige alta credibilidad.',
    partyAffinity: { lla: 0.98, pro: 0.82, ucrFederal: 0.48, uxp: 0.06 },
  },
];

export interface StateEntitySpec {
  id: StateEntityAgreementId;
  name: string;
  role: string;
  effectSummary: string;
  tradeoffSummary: string;
}

export const STATE_ENTITY_CATALOG: StateEntitySpec[] = [
  {
    id: 'anses-fgs',
    name: 'ANSES (Fondo de Garantía de Sustentabilidad)',
    role: 'Intervención en curva de bonos en pesos',
    effectSummary: 'Sostiene paridad de deuda en pesos (-35 pb EMBI, -1,2 pp brecha) sin gastar USD.',
    tradeoffSummary: 'Costo fiscal/institucional leve (-1 sintonía Ministerio si hay déficit alto).',
  },
  {
    id: 'banco-nacion',
    name: 'Banco Nación (BNA)',
    role: 'Ancla de tasas minoristas de Plazo Fijo',
    effectSummary: 'Retiene depósitos minoristas en pesos (-1,0 pp brecha, +0,15 actividad PyME).',
    tradeoffSummary: 'Comprime margen bancario privado (-2 relación Bancos/ADEBA).',
  },
  {
    id: 'enarsa-cammesa',
    name: 'ENARSA / CAMMESA',
    role: 'Escalonamiento de pagos de importación energética',
    effectSummary: 'Suaviza picos estacionales de salida de divisas (+USD 220M en meses fríos / +USD 90M resto).',
    tradeoffSummary: 'Demora pagos energéticos (+0,15 USD B deuda comercial si se abusa).',
  },
];

export function createInitialGovernanceState(): GovernanceLegislationState {
  return {
    bills: {
      'charter-single-mandate': { id: 'charter-single-mandate', status: 'available' },
      'ban-treasury-advances': { id: 'ban-treasury-advances', status: 'available' },
      'capital-repatriation-cera': { id: 'capital-repatriation-cera', status: 'available' },
      'currency-competition-law': { id: 'currency-competition-law', status: 'available' },
    },
    lastBudgetOpinion: null,
    lastBudgetOpinionMonth: null,
    activeEntities: {
      'anses-fgs': false,
      'banco-nacion': false,
      'enarsa-cammesa': false,
    },
    lastNotice: null,
  };
}

export function normalizeGovernanceState(
  raw?: Partial<GovernanceLegislationState> | null
): GovernanceLegislationState {
  const base = createInitialGovernanceState();
  if (!raw) return base;
  const bills = { ...base.bills };
  if (raw.bills) {
    for (const id of Object.keys(base.bills) as BcraBillId[]) {
      const item = raw.bills[id];
      if (item && (item.status === 'available' || item.status === 'enacted' || item.status === 'rejected')) {
        bills[id] = { ...item, id };
      }
    }
  }
  return {
    bills,
    lastBudgetOpinion:
      raw.lastBudgetOpinion === 'endorse' || raw.lastBudgetOpinion === 'warn-inconsistency'
        ? raw.lastBudgetOpinion
        : null,
    lastBudgetOpinionMonth:
      typeof raw.lastBudgetOpinionMonth === 'number' ? raw.lastBudgetOpinionMonth : null,
    activeEntities: {
      'anses-fgs': Boolean(raw.activeEntities?.['anses-fgs']),
      'banco-nacion': Boolean(raw.activeEntities?.['banco-nacion']),
      'enarsa-cammesa': Boolean(raw.activeEntities?.['enarsa-cammesa']),
    },
    lastNotice: raw.lastNotice ?? null,
  };
}

/**
 * Estimates real congressional vote share (%) across LLA, PRO, UCR/Federal, and Unión por la Patria.
 */
export function estimateBillCongressSupport(
  snapshot: MacroSnapshot,
  billId: BcraBillId
): {
  voteSharePct: number;
  willPass: boolean;
  partyBreakdown: Array<{ id: string; name: string; seatsPct: number; yesPct: number }>;
} {
  const spec = BCRA_BILL_CATALOG.find((b) => b.id === billId) ?? BCRA_BILL_CATALOG[0];
  const parties =
    snapshot.congress?.parties && snapshot.congress.parties.length > 0
      ? snapshot.congress.parties
      : [
          { id: 'lla' as const, name: 'La Libertad Avanza', seatSharePct: 26, role: 'oficialismo' as const },
          { id: 'pro' as const, name: 'PRO', seatSharePct: 18, role: 'aliado' as const },
          { id: 'ucr-federal' as const, name: 'UCR / Bloque Federal', seatSharePct: 22, role: 'dialoguista' as const },
          { id: 'uxp' as const, name: 'Unión por la Patria', seatSharePct: 34, role: 'oposicion' as const },
        ];

  const credBoost = (snapshot.credibility - 50) * 0.0025;
  const ministryBoost = (snapshot.sectors.economyMinistry - 50) * 0.002;

  let totalYesSeats = 0;
  let totalSeats = 0;
  const partyBreakdown: Array<{ id: string; name: string; seatsPct: number; yesPct: number }> = [];

  for (const p of parties) {
    const seats = p.seatSharePct;
    totalSeats += seats;
    const baseAffinity =
      p.id === 'lla'
        ? spec.partyAffinity.lla
        : p.id === 'pro'
          ? spec.partyAffinity.pro
          : p.id === 'ucr-federal'
            ? spec.partyAffinity.ucrFederal
            : spec.partyAffinity.uxp;
    const roleMod =
      p.role === 'oficialismo'
        ? 0.08
        : p.role === 'aliado'
          ? 0.04
          : p.role === 'dialoguista'
            ? 0.0
            : -0.08;
    const effectiveYesRatio = clamp(baseAffinity + roleMod + credBoost + ministryBoost, 0.02, 0.98);
    const yesSeats = seats * effectiveYesRatio;
    totalYesSeats += yesSeats;
    partyBreakdown.push({
      id: p.id,
      name: p.name,
      seatsPct: seats,
      yesPct: Math.round(effectiveYesRatio * 100),
    });
  }

  const voteSharePct = totalSeats > 0 ? round1((totalYesSeats / totalSeats) * 100) : 45;
  return {
    voteSharePct,
    willPass: voteSharePct >= 50.1,
    partyBreakdown,
  };
}

export function proposeBcraBill(
  current: MacroSnapshot,
  billId: BcraBillId
): {
  updatedSnapshot: MacroSnapshot;
  enacted: boolean;
  voteSharePct: number;
  notice: string;
  milestone: Milestone;
} {
  const gov = normalizeGovernanceState(current.governance);
  const spec = BCRA_BILL_CATALOG.find((b) => b.id === billId) ?? BCRA_BILL_CATALOG[0];
  if (gov.bills[billId].status === 'enacted') {
    const notice = `La ley "${spec.shortTitle}" ya se encuentra sancionada y vigente.`;
    return {
      updatedSnapshot: current,
      enacted: true,
      voteSharePct: gov.bills[billId].voteSharePct ?? 55,
      notice,
      milestone: buildSimpleMilestone(`bill-already-${billId}-m${current.month}`, spec.shortTitle, notice, 'political', current),
    };
  }

  const estimate = estimateBillCongressSupport(current, billId);
  const enacted = estimate.willPass;
  const nextGov: GovernanceLegislationState = {
    ...gov,
    bills: {
      ...gov.bills,
      [billId]: {
        id: billId,
        status: enacted ? 'enacted' : 'rejected',
        lastAttemptMonth: current.month,
        voteSharePct: estimate.voteSharePct,
      },
    },
  };

  let nextCred = current.credibility;
  let nextNetReserves = current.netReservesUsdM;
  let nextUsdEncajes = current.usdDepositEncajesUsdM ?? 8000;
  let nextFxGap = current.fxGap;
  let nextCountryRisk = current.capitalMarkets?.countryRiskBps ?? 1200;

  if (enacted) {
    if (billId === 'charter-single-mandate') {
      nextCred = clamp(nextCred + 6, 0, 100);
      nextCountryRisk = Math.max(200, nextCountryRisk - 35);
    } else if (billId === 'ban-treasury-advances') {
      nextCred = clamp(nextCred + 5, 0, 100);
      nextCountryRisk = Math.max(200, nextCountryRisk - 45);
    } else if (billId === 'capital-repatriation-cera') {
      nextUsdEncajes = Math.min(22000, nextUsdEncajes + 1800);
      nextNetReserves += 650;
      nextFxGap = round1(clamp(nextFxGap - 4.0, 0.5, 280));
      nextCred = clamp(nextCred + 3, 0, 100);
    } else if (billId === 'currency-competition-law') {
      nextCred = clamp(nextCred + 5, 0, 100);
      nextFxGap = round1(clamp(nextFxGap - 2.5, 0.5, 280));
      nextCountryRisk = Math.max(200, nextCountryRisk - 30);
    }
  } else {
    nextCred = clamp(nextCred - 2, 0, 100);
    nextCountryRisk += 25;
  }

  const notice = enacted
    ? `Congreso sancionó "${spec.title}" con ${estimate.voteSharePct.toFixed(1)}% de votos afirmativos.`
    : `Proyecto "${spec.shortTitle}" rechazado en el Congreso (${estimate.voteSharePct.toFixed(1)}% < 50,1%). Costo político: -2 Cred., +25 pb EMBI.`;

  nextGov.lastNotice = notice;
  const updatedSnapshot: MacroSnapshot = {
    ...current,
    credibility: Math.round(nextCred),
    netReservesUsdM: Math.round(nextNetReserves),
    usdDepositEncajesUsdM: Math.round(nextUsdEncajes),
    fxGap: nextFxGap,
    financialFx: round1(current.officialFx * (1 + nextFxGap / 100)),
    capitalMarkets: current.capitalMarkets
      ? { ...current.capitalMarkets, countryRiskBps: Math.round(nextCountryRisk) }
      : current.capitalMarkets,
    governance: nextGov,
  };

  return {
    updatedSnapshot,
    enacted,
    voteSharePct: estimate.voteSharePct,
    notice,
    milestone: buildSimpleMilestone(
      `bill-${billId}-${enacted ? 'pass' : 'fail'}-m${current.month}`,
      enacted ? `Ley Sancionada: ${spec.shortTitle}` : `Revés Legislativo: ${spec.shortTitle}`,
      notice,
      enacted ? 'positive' : 'critical',
      updatedSnapshot
    ),
  };
}

export function issueBudgetTechnicalOpinion(
  current: MacroSnapshot,
  choice: BudgetOpinionChoice
): {
  updatedSnapshot: MacroSnapshot;
  notice: string;
  milestone: Milestone;
} {
  const gov = normalizeGovernanceState(current.governance);
  const hasHighDeficit = current.treasuryDeficitTrn > 0.35;
  let credDelta = 0;
  let ministryDelta = 0;
  let riskDeltaBps = 0;
  let deficitAdjTrn = 0;
  let notice = '';

  if (choice === 'endorse') {
    if (hasHighDeficit) {
      credDelta = -4;
      ministryDelta = +6;
      riskDeltaBps = +45;
      notice =
        'Dictamen Presupuestario: Avalaste un Presupuesto con déficit elevado (+6 Ministerio, -4 Cred., +45 pb EMBI).';
    } else {
      credDelta = +3;
      ministryDelta = +5;
      riskDeltaBps = -35;
      notice =
        'Dictamen Presupuestario: Avalaste un Presupuesto equilibrado (+3 Cred., +5 Ministerio, -35 pb EMBI).';
    }
  } else {
    // warn-inconsistency
    if (hasHighDeficit) {
      credDelta = +5;
      ministryDelta = -6;
      deficitAdjTrn = -0.22;
      riskDeltaBps = -25;
      notice =
        'Dictamen Presupuestario: Advertiste inconsistencia fiscal al Congreso. El Tesoro recorta gasto (-$0,22 B déficit), +5 Cred., -6 Ministerio.';
    } else {
      credDelta = +1;
      ministryDelta = -5;
      riskDeltaBps = +20;
      notice =
        'Dictamen Presupuestario: Observaste el Presupuesto pese a cuentas ordenadas (-5 Ministerio, +20 pb EMBI por ruido político).';
    }
  }

  const nextGov: GovernanceLegislationState = {
    ...gov,
    lastBudgetOpinion: choice,
    lastBudgetOpinionMonth: current.month,
    lastNotice: notice,
  };

  const updatedSnapshot: MacroSnapshot = {
    ...current,
    credibility: Math.round(clamp(current.credibility + credDelta, 0, 100)),
    treasuryDeficitTrn: round2(current.treasuryDeficitTrn + deficitAdjTrn),
    sectors: {
      ...current.sectors,
      economyMinistry: Math.round(clamp(current.sectors.economyMinistry + ministryDelta, 0, 100)),
    },
    capitalMarkets: current.capitalMarkets
      ? {
          ...current.capitalMarkets,
          countryRiskBps: Math.max(200, Math.round(current.capitalMarkets.countryRiskBps + riskDeltaBps)),
        }
      : current.capitalMarkets,
    governance: nextGov,
  };

  return {
    updatedSnapshot,
    notice,
    milestone: buildSimpleMilestone(
      `budget-opinion-${choice}-m${current.month}`,
      choice === 'endorse' ? 'Dictamen: Aval al Presupuesto' : 'Dictamen: Alerta Fiscal al Congreso',
      notice,
      'political',
      updatedSnapshot
    ),
  };
}

export function toggleStateEntityAgreement(
  current: MacroSnapshot,
  entityId: StateEntityAgreementId
): {
  updatedSnapshot: MacroSnapshot;
  enabled: boolean;
  notice: string;
} {
  const gov = normalizeGovernanceState(current.governance);
  const nextEnabled = !gov.activeEntities[entityId];
  const spec = STATE_ENTITY_CATALOG.find((e) => e.id === entityId) ?? STATE_ENTITY_CATALOG[0];
  const notice = nextEnabled
    ? `Acuerdo operativo activado con ${spec.name}: ${spec.effectSummary}`
    : `Acuerdo operativo finalizado con ${spec.name}.`;
  const nextGov: GovernanceLegislationState = {
    ...gov,
    activeEntities: {
      ...gov.activeEntities,
      [entityId]: nextEnabled,
    },
    lastNotice: notice,
  };
  return {
    updatedSnapshot: {
      ...current,
      governance: nextGov,
    },
    enabled: nextEnabled,
    notice,
  };
}

export interface GovernanceTurnEffect {
  fxGapDeltaPp: number;
  reservesDeltaUsdM: number;
  inflationDeltaPp: number;
  activityDeltaPts: number;
  credibilityDeltaPts: number;
  banksDeltaPts: number;
  ministryDeltaPts: number;
  countryRiskDeltaBps: number;
  commercialDebtDeltaUsdB: number;
  treasuryPrintingBanned: boolean;
}

export function evaluateGovernanceTurnEffects(
  rawGov: GovernanceLegislationState | null | undefined,
  month: number,
  treasuryDeficitTrn: number
): GovernanceTurnEffect {
  const gov = normalizeGovernanceState(rawGov);
  let fxGapDeltaPp = 0;
  let reservesDeltaUsdM = 0;
  let inflationDeltaPp = 0;
  let activityDeltaPts = 0;
  let credibilityDeltaPts = 0;
  let banksDeltaPts = 0;
  let ministryDeltaPts = 0;
  let countryRiskDeltaBps = 0;
  let commercialDebtDeltaUsdB = 0;

  // Enacted laws ongoing passive benefits
  if (gov.bills['charter-single-mandate'].status === 'enacted') {
    inflationDeltaPp -= 0.15;
    credibilityDeltaPts += 1;
    countryRiskDeltaBps -= 15;
  }
  const treasuryPrintingBanned = gov.bills['ban-treasury-advances'].status === 'enacted';
  if (treasuryPrintingBanned) {
    countryRiskDeltaBps -= 15;
  }
  if (gov.bills['currency-competition-law'].status === 'enacted') {
    fxGapDeltaPp -= 0.6;
  }

  // Active state entity agreements
  if (gov.activeEntities['anses-fgs']) {
    fxGapDeltaPp -= 1.2;
    countryRiskDeltaBps -= 35;
    if (treasuryDeficitTrn > 0.4) {
      ministryDeltaPts -= 1;
    }
  }
  if (gov.activeEntities['banco-nacion']) {
    fxGapDeltaPp -= 1.0;
    activityDeltaPts += 0.15;
    banksDeltaPts -= 2;
  }
  if (gov.activeEntities['enarsa-cammesa']) {
    const calMonth = ((month - 1) % 12) + 1;
    const isWinter = calMonth >= 5 && calMonth <= 8;
    reservesDeltaUsdM += isWinter ? 220 : 90;
    commercialDebtDeltaUsdB += 0.15;
  }

  return {
    fxGapDeltaPp: round1(fxGapDeltaPp),
    reservesDeltaUsdM: Math.round(reservesDeltaUsdM),
    inflationDeltaPp: round2(inflationDeltaPp),
    activityDeltaPts: round2(activityDeltaPts),
    credibilityDeltaPts: Math.round(credibilityDeltaPts),
    banksDeltaPts: Math.round(banksDeltaPts),
    ministryDeltaPts: Math.round(ministryDeltaPts),
    countryRiskDeltaBps: Math.round(countryRiskDeltaBps),
    commercialDebtDeltaUsdB: round2(commercialDebtDeltaUsdB),
    treasuryPrintingBanned,
  };
}

// ============================================================================
// 3. ANÁLISIS CUANTITATIVO AVANZADO, STRESS TEST PRE-TURNO Y GHOST RUN / CSV
// ============================================================================

export function computeBaseMoneyFactorEntry(params: {
  month: number;
  dateLabel: string;
  fxInterventionUsdM: number;
  officialFx: number;
  fiscalEmissionTrn: number;
  treasuryAccountFlowTrn: number;
  endogenousEmissionTrn: number;
  sterilizedLetrasTrn: number;
  rofexLossEmissionTrn: number;
  normativaBaseDeltaTrn: number;
}): BaseMoneyFactorEntry {
  // Sector externo: buying USD injects pesos (+), selling USD absorbs pesos (-)
  const sectorExternoTrn = round2((params.fxInterventionUsdM * params.officialFx) / 1_000_000);
  // Sector público: fiscal printing (+), Treasury account deposits absorb (-)
  const sectorPublicoTrn = round2(params.fiscalEmissionTrn - params.treasuryAccountFlowTrn);
  // Intereses y Licitaciones Monetarias: endogenous interest (+) minus sterilized Letras absorption (-)
  const interesesLicitacionesTrn = round2(
    params.endogenousEmissionTrn - params.sterilizedLetrasTrn
  );
  // OMA / Redescuentos / Futuros / Encajes Com A
  const omaRedescuentosFuturosTrn = round2(
    params.rofexLossEmissionTrn + params.normativaBaseDeltaTrn
  );
  const netVariationTrn = round2(
    sectorExternoTrn +
      sectorPublicoTrn +
      interesesLicitacionesTrn +
      omaRedescuentosFuturosTrn
  );
  return {
    month: params.month,
    dateLabel: params.dateLabel,
    sectorExternoTrn,
    sectorPublicoTrn,
    interesesLicitacionesTrn,
    omaRedescuentosFuturosTrn,
    netVariationTrn,
  };
}

/**
 * Builds an interactive real-time Yield Curve across 1d, 30d, 90d, 180d, 365d tenors vs REM expectations.
 */
export function buildRealTimeYieldCurve(
  snapshot: MacroSnapshot,
  policy: PolicyDecision
): YieldCurvePoint[] {
  const baseTna = clamp(policy.policyRateTna ?? snapshot.policyRateTna, 5, 1000);
  const termBonus = policy.term90DayBonusPct ?? snapshot.term90DayBonusPct ?? 0;
  const riskBps = snapshot.capitalMarkets?.countryRiskBps ?? 1200;
  const riskTermSlope = clamp((riskBps - 600) / 140, 0, 22);
  const remBase = clamp(snapshot.remInflation3m, 0.3, 45);
  const credDisinflationFactor = snapshot.credibility >= 60 ? 0.92 : snapshot.credibility <= 30 ? 1.08 : 1.0;

  const tenors: Array<{
    tenorLabel: YieldCurvePoint['tenorLabel'];
    instrument: string;
    tnaAdd: number;
    remMult: number;
  }> = [
    { tenorLabel: '1d', instrument: 'Pases Pasivos BCRA', tnaAdd: 0, remMult: 1.0 },
    {
      tenorLabel: '30d',
      instrument: 'LECAP 30d / PF',
      tnaAdd: Math.max(1.5, termBonus * 0.45) + riskTermSlope * 0.15,
      remMult: 0.98 * credDisinflationFactor + 0.02,
    },
    {
      tenorLabel: '90d',
      instrument: 'Letra BCRA / LECAP 90d',
      tnaAdd: Math.max(3.0, termBonus) + riskTermSlope * 0.35,
      remMult: Math.pow(credDisinflationFactor, 1.5),
    },
    {
      tenorLabel: '180d',
      instrument: 'Bono Tasa Fija / CER 180d',
      tnaAdd: termBonus * 1.15 + 4.5 + riskTermSlope * 0.65,
      remMult: Math.pow(credDisinflationFactor, 2.2),
    },
    {
      tenorLabel: '365d',
      instrument: 'Curva Soberana / BONCAP 1Y',
      tnaAdd: termBonus * 1.2 + 7.5 + riskTermSlope * 1.0,
      remMult: Math.pow(credDisinflationFactor, 3.0),
    },
  ];

  return tenors.map((t) => {
    const implicitTnaPct = round1(clamp(baseTna + t.tnaAdd, 5, 1000));
    const implicitTemPct = round2(tnaToTem(implicitTnaPct));
    const expectedRemTemPct = round2(clamp(remBase * t.remMult, 0.3, 45));
    return {
      tenorLabel: t.tenorLabel,
      instrument: t.instrument,
      implicitTnaPct,
      implicitTemPct,
      expectedRemTemPct,
      realSpreadTemPp: round2(implicitTemPct - expectedRemTemPct),
    };
  });
}

/**
 * Simulates immediate hypothetical shocks without mutating live game state (Pre-Turn Stress Test).
 */
export function runPreTurnStressSimulation(
  current: MacroSnapshot,
  shockId: PreTurnStressShockId
): PreTurnStressResult {
  const isDollarized = current.irreversibleRegime === 'full-dollarization';
  const isCurrencyBoard = current.irreversibleRegime === 'strict-currency-board';

  if (shockId === 'commodities-drop-20') {
    const reservesDeltaUsdM = isDollarized ? -1150 : -820;
    const fxGapDeltaPp = isDollarized ? 0 : isCurrencyBoard ? 2.5 : 8.5;
    const inflationDeltaPp = isDollarized ? 0.1 : round1(1.1 + (current.fxGap > 30 ? 0.4 : 0));
    const activityDeltaPts = isDollarized || isCurrencyBoard ? -2.6 : -1.6;
    const banksDeltaPts = isDollarized ? -6 : -3;
    return {
      shockId,
      label: '-20% Precio de Commodities',
      summary:
        'Caída abrupta de soja y energía: contrae liquidación agro, tensiona reservas y frena actividad.',
      projectedMonthlyInflation: round1(clamp(current.monthlyInflation + inflationDeltaPp, 0.2, 50)),
      inflationDeltaPp,
      projectedNetReservesUsdM: Math.round(current.netReservesUsdM + reservesDeltaUsdM),
      reservesDeltaUsdM,
      projectedFxGap: round1(clamp(current.fxGap + fxGapDeltaPp, 0, 300)),
      fxGapDeltaPp,
      projectedActivityIndex: round1(clamp(current.activityIndex + activityDeltaPts, 60, 130)),
      activityDeltaPts,
      projectedBanksHealth: Math.round(clamp(current.sectors.banks + banksDeltaPts, 0, 100)),
      banksDeltaPts,
      severity: current.netReservesUsdM + reservesDeltaUsdM < -4000 ? 'critical' : 'high',
    };
  }

  if (shockId === 'ccl-jump-15') {
    const fxGapDeltaPp = isDollarized ? 0 : 15.0;
    const inflationDeltaPp = isDollarized ? 0.0 : round1(1.8 + (current.credibility < 40 ? 0.9 : 0.2));
    const reservesDeltaUsdM = isDollarized ? -220 : -520;
    const activityDeltaPts = isDollarized ? -0.3 : -0.9;
    const banksDeltaPts = -4;
    return {
      shockId,
      label: '+15% Salto Dólar Financiero (CCL)',
      summary:
        'Corrida financiera sobre el CCL/MEP: presiona expectativas REM, acelera pass-through y drena reservas.',
      projectedMonthlyInflation: round1(clamp(current.monthlyInflation + inflationDeltaPp, 0.2, 50)),
      inflationDeltaPp,
      projectedNetReservesUsdM: Math.round(current.netReservesUsdM + reservesDeltaUsdM),
      reservesDeltaUsdM,
      projectedFxGap: round1(clamp(current.fxGap + fxGapDeltaPp, 0, 300)),
      fxGapDeltaPp,
      projectedActivityIndex: round1(clamp(current.activityIndex + activityDeltaPts, 60, 130)),
      activityDeltaPts,
      projectedBanksHealth: Math.round(clamp(current.sectors.banks + banksDeltaPts, 0, 100)),
      banksDeltaPts,
      severity: current.fxGap + fxGapDeltaPp >= 45 ? 'critical' : 'high',
    };
  }

  // plazo-fijo-drop-25
  const pfLossScale = current.remuneratedLiabilitiesTrn > 20 ? 1.25 : 1.0;
  const fxGapDeltaPp = isDollarized ? 0 : round1(11.5 * pfLossScale);
  const inflationDeltaPp = isDollarized ? 0.2 : round1(1.5 * pfLossScale);
  const reservesDeltaUsdM = Math.round(-680 * pfLossScale);
  const activityDeltaPts = round1(-1.4 * pfLossScale);
  const banksDeltaPts = Math.round(-12 * pfLossScale);
  return {
    shockId,
    label: '-25% Renovación Plazos Fijos',
    summary:
      'Desarme masivo de depósitos a plazo en bancos: estrés de liquidez sistémica y presión inmediata sobre el dólar.',
    projectedMonthlyInflation: round1(clamp(current.monthlyInflation + inflationDeltaPp, 0.2, 50)),
    inflationDeltaPp,
    projectedNetReservesUsdM: Math.round(current.netReservesUsdM + reservesDeltaUsdM),
    reservesDeltaUsdM,
    projectedFxGap: round1(clamp(current.fxGap + fxGapDeltaPp, 0, 300)),
    fxGapDeltaPp,
    projectedActivityIndex: round1(clamp(current.activityIndex + activityDeltaPts, 60, 130)),
    activityDeltaPts,
    projectedBanksHealth: Math.round(clamp(current.sectors.banks + banksDeltaPts, 0, 100)),
    banksDeltaPts,
    severity: current.sectors.banks + banksDeltaPts <= 30 ? 'critical' : 'high',
  };
}

/**
 * Compact portable Ghost Run encoder (prefix GHOST1:) for sharing/comparing runs across same Seed.
 */
export function encodeGhostRun(
  history: MacroSnapshot[],
  meta: { label: string; seed?: string | null; scenarioId: string }
): string {
  const mandatePoints = history.filter((s) => s.month >= 1);
  const compactPoints = mandatePoints.map((s) => [
    s.month,
    round1(s.monthlyInflation),
    Math.round(s.netReservesUsdM),
    round1(s.fxGap),
    round1(s.activityIndex),
  ]);
  const payload = {
    v: 1,
    l: meta.label.slice(0, 36),
    s: meta.seed ?? null,
    sc: meta.scenarioId,
    p: compactPoints,
  };
  const json = JSON.stringify(payload);
  const encoded =
    typeof Buffer !== 'undefined'
      ? Buffer.from(json, 'utf8').toString('base64')
      : btoa(unescape(encodeURIComponent(json)));
  return `GHOST1:${encoded}`;
}

export function decodeGhostRun(code: string): GhostRunData | null {
  const trimmed = code.trim();
  if (!trimmed.startsWith('GHOST1:')) return null;
  try {
    const b64 = trimmed.slice('GHOST1:'.length);
    const json =
      typeof Buffer !== 'undefined'
        ? Buffer.from(b64, 'base64').toString('utf8')
        : decodeURIComponent(escape(atob(b64)));
    const parsed = JSON.parse(json) as {
      v?: number;
      l?: string;
      s?: string | null;
      sc?: string;
      p?: unknown[];
    };
    if (parsed.v !== 1 || !Array.isArray(parsed.p) || parsed.p.length === 0) return null;
    const points: GhostRunPoint[] = [];
    for (const row of parsed.p) {
      if (!Array.isArray(row) || row.length < 5) continue;
      const [m, inf, res, gap, act] = row;
      if (
        typeof m === 'number' &&
        typeof inf === 'number' &&
        typeof res === 'number' &&
        typeof gap === 'number' &&
        typeof act === 'number'
      ) {
        points.push({
          month: m,
          monthlyInflation: inf,
          netReservesUsdM: res,
          fxGap: gap,
          activityIndex: act,
        });
      }
    }
    if (points.length === 0) return null;
    return {
      label: typeof parsed.l === 'string' && parsed.l.trim() ? parsed.l.trim() : 'Ghost Run',
      seed: typeof parsed.s === 'string' ? parsed.s : null,
      scenarioId: typeof parsed.sc === 'string' ? parsed.sc : 'custom',
      points,
    };
  } catch {
    return null;
  }
}

export function buildHistoryCsv(history: MacroSnapshot[]): string {
  const header = [
    'Mes',
    'Fecha',
    'IPC_Mensual_Pct',
    'IPC_Interanual_Pct',
    'REM_3M_Pct',
    'Tasa_Pases_TNA_Pct',
    'Dolar_Oficial_ARS',
    'Dolar_Financiero_ARS',
    'Brecha_FX_Pct',
    'ITCRM',
    'Reservas_Netas_USD_M',
    'Reservas_Brutas_USD_M',
    'Base_Monetaria_Billones',
    'Pasivos_Remunerados_Billones',
    'Actividad_Indice',
    'Credibilidad_Pct',
    'Riesgo_Pais_pb',
    'Deficit_Tesoro_Billones',
  ];
  const rows = history
    .filter((s) => s.month >= 1)
    .map((s) =>
      [
        s.month,
        `"${s.dateLabel}"`,
        s.monthlyInflation.toFixed(1),
        s.annualInflation.toFixed(1),
        s.remInflation3m.toFixed(1),
        s.policyRateTna.toFixed(0),
        s.officialFx.toFixed(1),
        s.financialFx.toFixed(1),
        s.fxGap.toFixed(1),
        s.itcrm.toFixed(1),
        Math.round(s.netReservesUsdM),
        Math.round(s.grossReservesUsdM ?? 0),
        s.monetaryBaseTrn.toFixed(2),
        s.remuneratedLiabilitiesTrn.toFixed(2),
        s.activityIndex.toFixed(1),
        s.credibility,
        Math.round(s.capitalMarkets?.countryRiskBps ?? 0),
        s.treasuryDeficitTrn.toFixed(2),
      ].join(',')
    );
  return [header.join(','), ...rows].join('\n');
}

// ============================================================================
// 4. REGÍMENES ESTRUCTURALES IRREVERSIBLES (CAJA DE CONVERSIÓN / DOLARIZACIÓN)
// ============================================================================

export interface IrreversibleRegimeEligibility {
  monetaryBaseUsdM: number;
  broadStockUsdM: number;
  liquidReservesUsdM: number;
  baseCoveragePct: number;
  broadCoveragePct: number;
  congressSupportPct: number;
  canEnactCurrencyBoard: boolean;
  canEnactDollarization: boolean;
  currencyBoardBlockers: string[];
  dollarizationBlockers: string[];
}

export function evaluateIrreversibleRegimeEligibility(
  snapshot: MacroSnapshot
): IrreversibleRegimeEligibility {
  const safeFx = Math.max(1, snapshot.officialFx);
  const monetaryBaseUsdM = Math.round((snapshot.monetaryBaseTrn * 1_000_000) / safeFx);
  const broadStockUsdM = Math.round(
    ((snapshot.monetaryBaseTrn + snapshot.remuneratedLiabilitiesTrn) * 1_000_000) / safeFx
  );
  const liquidReservesUsdM = Math.round(Math.max(0, snapshot.netReservesUsdM));
  const baseCoveragePct =
    monetaryBaseUsdM > 0 ? round1((liquidReservesUsdM / monetaryBaseUsdM) * 100) : 0;
  const broadCoveragePct =
    broadStockUsdM > 0 ? round1((liquidReservesUsdM / broadStockUsdM) * 100) : 0;
  const congressSupportPct = round1(snapshot.congress?.governingSupportPct ?? 45);
  const gov = normalizeGovernanceState(snapshot.governance);

  const currencyBoardBlockers: string[] = [];
  if (baseCoveragePct < 100) {
    currencyBoardBlockers.push(
      `Respaldo de Base Monetaria insuficiente (${baseCoveragePct.toFixed(1)}% < 100% requerido).`
    );
  }
  if (congressSupportPct < 48 && gov.bills['charter-single-mandate'].status !== 'enacted') {
    currencyBoardBlockers.push(
      `Requiere respaldo parlamentario ≥48% (actual ${congressSupportPct.toFixed(1)}%) o Ley de Mandato Único.`
    );
  }

  const dollarizationBlockers: string[] = [];
  if (broadCoveragePct < 100) {
    dollarizationBlockers.push(
      `Requiere cubrir 100% de Base + Pasivos Remunerados en USD (actual ${broadCoveragePct.toFixed(1)}%).`
    );
  }
  if (congressSupportPct < 52 && gov.bills['currency-competition-law'].status !== 'enacted') {
    dollarizationBlockers.push(
      `Requiere mayoría legislativa ≥52% (actual ${congressSupportPct.toFixed(1)}%) o Ley de Competencia de Monedas.`
    );
  }

  const alreadyEnacted =
    snapshot.irreversibleRegime === 'strict-currency-board' ||
    snapshot.irreversibleRegime === 'full-dollarization';

  return {
    monetaryBaseUsdM,
    broadStockUsdM,
    liquidReservesUsdM,
    baseCoveragePct,
    broadCoveragePct,
    congressSupportPct,
    canEnactCurrencyBoard: !alreadyEnacted && currencyBoardBlockers.length === 0,
    canEnactDollarization: !alreadyEnacted && dollarizationBlockers.length === 0,
    currencyBoardBlockers,
    dollarizationBlockers,
  };
}

export function executeIrreversibleRegimeSwitch(
  current: MacroSnapshot,
  regime: Exclude<IrreversibleRegimeType, 'none'>
): {
  updatedSnapshot: MacroSnapshot;
  success: boolean;
  notice: string;
  milestone: Milestone | null;
} {
  const elig = evaluateIrreversibleRegimeEligibility(current);
  if (regime === 'strict-currency-board' && !elig.canEnactCurrencyBoard) {
    return {
      updatedSnapshot: current,
      success: false,
      notice: `No cumple requisitos para Caja de Conversión Estricta: ${elig.currencyBoardBlockers[0] ?? 'régimen ya sancionado.'}`,
      milestone: null,
    };
  }
  if (regime === 'full-dollarization' && !elig.canEnactDollarization) {
    return {
      updatedSnapshot: current,
      success: false,
      notice: `No cumple requisitos para Dolarización Oficial Plena: ${elig.dollarizationBlockers[0] ?? 'régimen ya sancionado.'}`,
      milestone: null,
    };
  }

  if (regime === 'strict-currency-board') {
    const notice =
      'LEY DE CAJA DE CONVERSIÓN ESTRICTA SANCIONADA: 100% de la Base Monetaria respaldada por reservas líquidas, paridad fija por ley y emisión monetaria cero.';
    const updatedSnapshot: MacroSnapshot = {
      ...current,
      irreversibleRegime: 'strict-currency-board',
      currencyBoardActive: true,
      fxGap: round1(Math.min(current.fxGap, 2.5)),
      financialFx: round1(current.officialFx * (1 + Math.min(current.fxGap, 2.5) / 100)),
      remInflation3m: round1(Math.max(0.6, current.remInflation3m * 0.55)),
      credibility: Math.min(100, current.credibility + 14),
      capitalMarkets: current.capitalMarkets
        ? {
            ...current.capitalMarkets,
            countryRiskBps: Math.max(200, current.capitalMarkets.countryRiskBps - 180),
          }
        : current.capitalMarkets,
    };
    return {
      updatedSnapshot,
      success: true,
      notice,
      milestone: buildSimpleMilestone(
        `regime-currency-board-m${current.month}`,
        'Caja de Conversión Estricta (Irreversible)',
        notice,
        'positive',
        updatedSnapshot
      ),
    };
  }

  // full-dollarization
  const redemptionCostUsdM = Math.round(elig.broadStockUsdM * 0.65);
  const nextNetReserves = Math.max(500, current.netReservesUsdM - redemptionCostUsdM);
  const notice =
    'DOLARIZACIÓN OFICIAL PLENA SANCIONADA: Rescate integral de Base y Pasivos Remunerados en USD. Inflación cambiaria erradicada; el BCRA cede política monetaria y prestamista de última instancia.';
  const updatedSnapshot: MacroSnapshot = {
    ...current,
    irreversibleRegime: 'full-dollarization',
    currencyBoardActive: false,
    netReservesUsdM: nextNetReserves,
    remuneratedLiabilitiesTrn: 0.1,
    monetaryBaseTrn: 1.0,
    totalMonetaryStockTrn: 1.1,
    fxGap: 0,
    financialFx: current.officialFx,
    monthlyInflation: round1(Math.min(current.monthlyInflation, 0.8)),
    remInflation3m: 0.5,
    credibility: Math.min(100, current.credibility + 18),
    capitalMarkets: current.capitalMarkets
      ? {
          ...current.capitalMarkets,
          countryRiskBps: Math.max(180, current.capitalMarkets.countryRiskBps - 280),
        }
      : current.capitalMarkets,
  };
  return {
    updatedSnapshot,
    success: true,
    notice,
    milestone: buildSimpleMilestone(
      `regime-dollarization-m${current.month}`,
      'Dolarización Oficial Plena (Irreversible)',
      notice,
      'positive',
      updatedSnapshot
    ),
  };
}

// ============================================================================
// 5. SALA DE CRISIS EN TIEMPO REAL (3 FASES INTRATURNO)
// ============================================================================

export interface CrisisRoomChoiceOption {
  id: CrisisRoomChoiceId;
  label: string;
  description: string;
  tradeoff: string;
}

const CRISIS_SCENARIO_META: Record<
  CrisisRoomScenarioId,
  { title: string; subtitle: string; phases: Record<CrisisRoomPhase, { name: string; headline: string }> }
> = {
  'external-court-ruling': {
    title: 'Sala de Crisis · Fallo Judicial Externo (Nueva York)',
    subtitle: 'Una corte internacional ordena embargos precautorios sobre activos soberanos y golpea los bonos globales.',
    phases: {
      1: {
        name: 'Fase 1 · Apertura de Mercados (10:00 hs)',
        headline: 'Los bonos AL30/GD30 abren -8% en Wall Street y el CCL salta en los primeros 15 minutos.',
      },
      2: {
        name: 'Fase 2 · Mediodía Financiero (13:30 hs)',
        headline: 'Bancos internacionales piden garantías adicionales en líneas Repo mientras crecen consultas de depositantes.',
      },
      3: {
        name: 'Fase 3 · Cierre de Mercado (16:45 hs)',
        headline: 'Últimos 15 minutos de rueda MULC y CCL: el mercado exige una definición contundente antes del cierre.',
      },
    },
  },
  'simultaneous-fx-bank-run': {
    title: 'Sala de Crisis · Corrida Cambiaria y Bancaria Simultánea',
    subtitle: 'Desarme acelerado de plazos fijos y fuerte demanda minorista y corporativa sobre el dólar financiero.',
    phases: {
      1: {
        name: 'Fase 1 · Apertura de Mercados (10:00 hs)',
        headline: 'Colas en sucursales de la City y salto abrupto en el CCL tras rumores de falta de liquidez.',
      },
      2: {
        name: 'Fase 2 · Mediodía Financiero (13:30 hs)',
        headline: 'Las mesas de dinero reportan desplome de renovación de plazos fijos y caída de depósitos en dólares.',
      },
      3: {
        name: 'Fase 3 · Cierre de Mercado (16:45 hs)',
        headline: 'El Directorio debe sellar el cierre diario para frenar el contagio hacia la apertura de mañana.',
      },
    },
  },
  'imf-program-rupture': {
    title: 'Sala de Crisis · Ruptura con el Staff del FMI',
    subtitle: 'El staff técnico suspende el desembolso programado tras diferencias por metas de reservas y esquema cambiario.',
    phases: {
      1: {
        name: 'Fase 1 · Apertura de Mercados (10:00 hs)',
        headline: 'Cable de Washington confirma demora del Board del FMI; el Riesgo País escala +220 pb en apertura.',
      },
      2: {
        name: 'Fase 2 · Mediodía Financiero (13:30 hs)',
        headline: 'Exportadores frenan liquidación en el MULC aguardando un salto discreto del tipo de cambio oficial.',
      },
      3: {
        name: 'Fase 3 · Cierre de Mercado (16:45 hs)',
        headline: 'El Tesoro y el BCRA deben definir una hoja de ruta puente antes del cierre en Nueva York.',
      },
    },
  },
};

export function getCrisisRoomPhaseMeta(event: CrisisRoomEvent): {
  phaseName: string;
  headline: string;
  choices: CrisisRoomChoiceOption[];
} {
  const spec = CRISIS_SCENARIO_META[event.scenarioId];
  const phaseSpec = spec.phases[event.currentPhase];

  if (event.currentPhase === 1) {
    return {
      phaseName: phaseSpec.name,
      headline: phaseSpec.headline,
      choices: [
        {
          id: 'hawkish',
          label: 'Shock de Tasa Intradía (+15 pp Pases)',
          description: 'Seca la liquidez inmediata y envía señal ortodoxa contundente a las mesas.',
          tradeoff: '-Brecha / +Credibilidad · -Actividad / -Bancos',
        },
        {
          id: 'pragmatic',
          label: 'Comunicado Coordinado + Ventanilla de Liquidez Acotada',
          description: 'Transmite calma técnica junto al Ministerio sin quemar reservas masivamente.',
          tradeoff: 'Impacto balanceado en reservas, bancos y expectativas',
        },
        {
          id: 'interventionist',
          label: 'Intervención Spot y CCL Agresiva (-USD 450M)',
          description: 'Aplasta la cotización del dólar financiero en la apertura usando poder de fuego.',
          tradeoff: '-Brecha fuerte · -USD 450M reservas netas',
        },
      ],
    };
  }

  if (event.currentPhase === 2) {
    return {
      phaseName: phaseSpec.name,
      headline: phaseSpec.headline,
      choices: [
        {
          id: 'hawkish',
          label: 'Blindaje de Reservas (Sin Ventas Spot)',
          description: 'Prioriza cuidar cada dólar del BCRA y deja absorber el golpe en precios financieros.',
          tradeoff: '+Reservas protegidas · +Brecha temporal',
        },
        {
          id: 'pragmatic',
          label: 'Repo Puente con Bancos ADEBA/ABA + ROFEX',
          description: 'Provee liquidez respaldada a bancos locales y calma futuros a 90 días.',
          tradeoff: '+Salud Bancaria · costo moderado en reservas',
        },
        {
          id: 'interventionist',
          label: 'Restricción Transitoria de Operaciones y Feriado Cambiario Parcial',
          description: 'Frena la salida inmediata por decreto regulatorio a costa de daño institucional.',
          tradeoff: 'Contiene fuga hoy · -Credibilidad / +EMBI',
        },
      ],
    };
  }

  return {
    phaseName: phaseSpec.name,
    headline: phaseSpec.headline,
    choices: [
      {
        id: 'hawkish',
        label: 'Anuncio de Consolidación Fiscal-Monetaria y Cero Emisión',
        description: 'Cierra la rueda con compromiso firme de ancla nominal y disciplina extrema.',
        tradeoff: '+Credibilidad / -EMBI · -Actividad de corto plazo',
      },
      {
        id: 'pragmatic',
        label: 'Conferencia de Prensa Conjunta y Hoja de Ruta Gradual',
        description: 'Sostiene la estabilidad del sistema financiero con señales previsibles.',
        tradeoff: 'Estabiliza cierre · impacto moderado en todos los frentes',
      },
      {
        id: 'interventionist',
        label: 'Barrido Final del Mercado (-USD 350M) para Cerrar en Verde',
        description: 'Interviene en los últimos minutos para mostrar un cierre controlado en pantalla.',
        tradeoff: 'Cierre calmo en brecha · -USD 350M reservas',
      },
    ],
  };
}

export function createCrisisRoomEvent(
  month: number,
  scenarioId: CrisisRoomScenarioId = 'simultaneous-fx-bank-run'
): CrisisRoomEvent {
  const spec = CRISIS_SCENARIO_META[scenarioId];
  return {
    id: `crisis-room-${scenarioId}-m${month}`,
    scenarioId,
    month,
    title: spec.title,
    subtitle: spec.subtitle,
    currentPhase: 1,
    marketTensionScore: 82,
    cumulativeReservesDeltaUsdM: 0,
    cumulativeFxGapDeltaPp: 0,
    cumulativeCredibilityDelta: 0,
    cumulativeBanksDelta: 0,
    cumulativeActivityDelta: 0,
    cumulativeCountryRiskDeltaBps: 0,
    phaseLogs: [],
  };
}

export function maybeTriggerCrisisRoomEvent(
  nextMonth: number,
  current: MacroSnapshot,
  opts?: {
    isPreview?: boolean;
    forcedCrisisScenario?: CrisisRoomScenarioId | null;
    disableRandomCrisisRoom?: boolean;
    randomFn?: () => number;
  }
): CrisisRoomEvent | null {
  if (opts?.isPreview) return null;
  if (opts?.forcedCrisisScenario) {
    return createCrisisRoomEvent(nextMonth, opts.forcedCrisisScenario);
  }
  if (opts?.disableRandomCrisisRoom) return null;
  const count = current.crisisRoomCount ?? 0;
  // Trigger at most 3 times per 48-month mandate, after grace period (Month 6+)
  if (count >= 3 || nextMonth < 6) return null;
  // Trigger roughly on critical windows (Months 10, 22, 34) or acute stress
  const isStressWindow =
    current.fxGap >= 40 ||
    current.netReservesUsdM < -2500 ||
    (current.capitalMarkets?.countryRiskBps ?? 1000) >= 1650;
  const isScheduledWindow = nextMonth === 11 || nextMonth === 23 || nextMonth === 35;
  if (!isStressWindow && !isScheduledWindow) return null;
  const roll = (opts?.randomFn ?? Math.random)();
  const threshold = isScheduledWindow ? 0.32 : 0.14;
  if (roll > threshold) return null;

  const scenarios: CrisisRoomScenarioId[] = [
    'external-court-ruling',
    'simultaneous-fx-bank-run',
    'imf-program-rupture',
  ];
  const scenarioId = scenarios[count % scenarios.length];
  return createCrisisRoomEvent(nextMonth, scenarioId);
}

export function advanceCrisisRoomPhase(
  current: MacroSnapshot,
  choiceId: CrisisRoomChoiceId
): {
  updatedSnapshot: MacroSnapshot;
  resolved: boolean;
  notice: string | null;
  milestone: Milestone | null;
} {
  const event = current.pendingCrisisRoom;
  if (!event) {
    return { updatedSnapshot: current, resolved: false, notice: null, milestone: null };
  }
  const meta = getCrisisRoomPhaseMeta(event);
  const chosen = meta.choices.find((c) => c.id === choiceId) ?? meta.choices[1];

  let resDelta = 0;
  let gapDelta = 0;
  let credDelta = 0;
  let banksDelta = 0;
  let actDelta = 0;
  let riskDelta = 0;
  let tensionDelta = 0;
  let marketReaction = '';

  if (choiceId === 'hawkish') {
    resDelta = event.currentPhase === 2 ? +120 : -80;
    gapDelta = event.currentPhase === 2 ? +3.2 : -3.5;
    credDelta = +3;
    banksDelta = -3;
    actDelta = -0.45;
    riskDelta = -45;
    tensionDelta = -18;
    marketReaction = 'Señal ortodoxa contenida: mejora credibilidad y comprime EMBI, con costo en actividad.';
  } else if (choiceId === 'pragmatic') {
    resDelta = -160;
    gapDelta = -1.2;
    credDelta = +1;
    banksDelta = +2;
    actDelta = -0.15;
    riskDelta = -15;
    tensionDelta = -14;
    marketReaction = 'Respuesta coordinada: desacelera el pánico bancario con uso acotado de reservas.';
  } else {
    resDelta = event.currentPhase === 2 ? -120 : -400;
    gapDelta = event.currentPhase === 2 ? -2.0 : -5.0;
    credDelta = event.currentPhase === 2 ? -4 : -1;
    banksDelta = -1;
    actDelta = -0.1;
    riskDelta = event.currentPhase === 2 ? +85 : +20;
    tensionDelta = -22;
    marketReaction = 'Intervención directa frena la cotización en pantalla a costa de reservas y ruido regulatorio.';
  }

  const nextEvent: CrisisRoomEvent = {
    ...event,
    marketTensionScore: Math.round(clamp(event.marketTensionScore + tensionDelta, 10, 100)),
    cumulativeReservesDeltaUsdM: Math.round(event.cumulativeReservesDeltaUsdM + resDelta),
    cumulativeFxGapDeltaPp: round1(event.cumulativeFxGapDeltaPp + gapDelta),
    cumulativeCredibilityDelta: Math.round(event.cumulativeCredibilityDelta + credDelta),
    cumulativeBanksDelta: Math.round(event.cumulativeBanksDelta + banksDelta),
    cumulativeActivityDelta: round2(event.cumulativeActivityDelta + actDelta),
    cumulativeCountryRiskDeltaBps: Math.round(event.cumulativeCountryRiskDeltaBps + riskDelta),
    phaseLogs: [
      ...event.phaseLogs,
      {
        phase: event.currentPhase,
        phaseName: meta.phaseName,
        choiceId,
        choiceLabel: chosen.label,
        marketReaction,
      },
    ],
  };

  if (event.currentPhase < 3) {
    const advancedEvent: CrisisRoomEvent = {
      ...nextEvent,
      currentPhase: (event.currentPhase + 1) as CrisisRoomPhase,
    };
    return {
      updatedSnapshot: {
        ...current,
        pendingCrisisRoom: advancedEvent,
      },
      resolved: false,
      notice: null,
      milestone: null,
    };
  }

  // Phase 3 completed -> Apply cumulative intraturn deltas to live snapshot
  const nextFxGap = round1(clamp(current.fxGap + nextEvent.cumulativeFxGapDeltaPp, 0, 300));
  const nextReserves = Math.round(
    clamp(current.netReservesUsdM + nextEvent.cumulativeReservesDeltaUsdM, -25000, 120000)
  );
  const nextCred = Math.round(clamp(current.credibility + nextEvent.cumulativeCredibilityDelta, 0, 100));
  const nextBanks = Math.round(clamp(current.sectors.banks + nextEvent.cumulativeBanksDelta, 0, 100));
  const nextActivity = round1(clamp(current.activityIndex + nextEvent.cumulativeActivityDelta, 60, 130));
  const nextRisk = Math.max(
    180,
    Math.round((current.capitalMarkets?.countryRiskBps ?? 1200) + nextEvent.cumulativeCountryRiskDeltaBps)
  );

  const notice = `Sala de Crisis cerrada (${nextEvent.title}): Reservas ${nextEvent.cumulativeReservesDeltaUsdM >= 0 ? '+' : ''}USD ${nextEvent.cumulativeReservesDeltaUsdM}M · Brecha ${nextEvent.cumulativeFxGapDeltaPp >= 0 ? '+' : ''}${nextEvent.cumulativeFxGapDeltaPp.toFixed(1)} pp · Credibilidad ${nextEvent.cumulativeCredibilityDelta >= 0 ? '+' : ''}${nextEvent.cumulativeCredibilityDelta} pts.`;

  const updatedSnapshot: MacroSnapshot = {
    ...current,
    netReservesUsdM: nextReserves,
    fxGap: nextFxGap,
    financialFx: round1(current.officialFx * (1 + nextFxGap / 100)),
    credibility: nextCred,
    activityIndex: nextActivity,
    sectors: {
      ...current.sectors,
      banks: nextBanks,
    },
    capitalMarkets: current.capitalMarkets
      ? { ...current.capitalMarkets, countryRiskBps: nextRisk }
      : current.capitalMarkets,
    pendingCrisisRoom: null,
    lastCrisisRoomNotice: notice,
    crisisRoomCount: (current.crisisRoomCount ?? 0) + 1,
  };

  return {
    updatedSnapshot,
    resolved: true,
    notice,
    milestone: buildSimpleMilestone(
      `crisis-room-resolved-${nextEvent.scenarioId}-m${current.month}`,
      `Sala de Crisis Resuelta`,
      notice,
      'critical',
      updatedSnapshot
    ),
  };
}

// ============================================================================
// 6. REELECCIÓN (SEGUNDO MANDATO MESES 49-96)
// ============================================================================

export function extendMandateForSecondTerm(current: MacroSnapshot): {
  updatedSnapshot: MacroSnapshot;
  notice: string;
  milestone: Milestone;
} {
  const notice =
    'REELECCIÓN CONFIRMADA: El Senado y el Ejecutivo renovaron tu mandato al frente del BCRA para el Segundo Período (Meses 49–96).';
  const updatedSnapshot: MacroSnapshot = {
    ...current,
    mandateLengthMonths: 96,
    secondMandateActive: true,
    credibility: Math.min(100, current.credibility + 5),
  };
  return {
    updatedSnapshot,
    notice,
    milestone: buildSimpleMilestone(
      `second-mandate-m${current.month}`,
      'Reelección: Segundo Mandato (Meses 49–96)',
      notice,
      'positive',
      updatedSnapshot
    ),
  };
}

function buildSimpleMilestone(
  id: string,
  title: string,
  detail: string,
  category: Milestone['category'],
  snapshot: MacroSnapshot
): Milestone {
  return {
    id,
    month: snapshot.month,
    dateLabel: snapshot.dateLabel,
    title,
    detail,
    category,
    snapshot: {
      monthlyInflation: snapshot.monthlyInflation,
      netReservesUsdM: snapshot.netReservesUsdM,
      fxGap: snapshot.fxGap,
      activityIndex: snapshot.activityIndex,
      credibility: snapshot.credibility,
      policyRateTna: snapshot.policyRateTna,
      officialFx: snapshot.officialFx,
      financialFx: snapshot.financialFx,
    },
  };
}
