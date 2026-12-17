import type {
  BeefPolicyMode,
  EconomyMinisterPolicy,
  LivestockCyclePhase,
  MacroSnapshot,
  PolicyDecision,
  ProvincialPensionTransfersMode,
  RofexContract,
  StructuralWave2State,
  TrustFundId,
} from '../simulation/types';

export const BIMONETARISM_UNLOCK_IPC_THRESHOLD_PCT = 2.5;
export const BIMONETARISM_UNLOCK_STREAK_REQUIRED = 3;

export interface TrustFundSpec {
  id: TrustFundId;
  name: string;
  shortLabel: string;
  savingGdpPct: number;
  monthlyDeficitReductionTrn: number;
  countryRiskImprovementBps: number;
  credibilityBonus: number;
  governorFrictionPct: number;
  description: string;
}

export const TRUST_FUND_CATALOG: Record<TrustFundId, TrustFundSpec> = {
  vial: {
    id: 'vial',
    name: 'Fondo Fiduciario Vial Nacional',
    shortLabel: 'Fondo Vial',
    savingGdpPct: 0.1,
    monthlyDeficitReductionTrn: 0.15,
    countryRiskImprovementBps: 22,
    credibilityBonus: 1,
    governorFrictionPct: 5,
    description: 'Audita y disuelve asignaciones discrecionales de corredores viales (+0,10% PBI).',
  },
  'transporte-interior': {
    id: 'transporte-interior',
    name: 'Fondo Compensador Transporte Interior',
    shortLabel: 'Transporte Interior',
    savingGdpPct: 0.1,
    monthlyDeficitReductionTrn: 0.15,
    countryRiskImprovementBps: 22,
    credibilityBonus: 1,
    governorFrictionPct: 5,
    description: 'Cierra subsidios fiduciarios discrecionales al transporte del interior (+0,10% PBI).',
  },
  'desarrollo-regional': {
    id: 'desarrollo-regional',
    name: 'Fondo de Desarrollo Regional y Obras',
    shortLabel: 'Desarrollo Regional',
    savingGdpPct: 0.1,
    monthlyDeficitReductionTrn: 0.15,
    countryRiskImprovementBps: 22,
    credibilityBonus: 2,
    governorFrictionPct: 4,
    description: 'Elimina fideicomisos provinciales sin control presupuestario (+0,10% PBI).',
  },
};

export const TRUST_FUND_LIST: TrustFundSpec[] = [
  TRUST_FUND_CATALOG.vial,
  TRUST_FUND_CATALOG['transporte-interior'],
  TRUST_FUND_CATALOG['desarrollo-regional'],
];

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

export function createInitialStructuralWave2(
  snapshot: Partial<MacroSnapshot>,
  activeRofexContracts: RofexContract[] = []
): StructuralWave2State {
  const act = clamp(snapshot.activityIndex ?? 96, 65, 125, 96);
  const inf = clamp(snapshot.monthlyInflation ?? 4.5, 0.2, 40, 4.5);
  const netRes = snapshot.netReservesUsdM ?? 0;
  const hasStrictCepo =
    snapshot.exchangeRegime === 'strict-controls' ||
    Boolean(snapshot.cepoLayers?.importQuotas);

  const rofexSold = Math.round(
    activeRofexContracts.reduce((s, c) => s + Math.max(0, c.notionalUsdM || 0), 0)
  );
  const weightedStrike =
    rofexSold > 0
      ? round1(
          activeRofexContracts.reduce((s, c) => s + (c.notionalUsdM || 0) * (c.strikeFx || 1000), 0) /
            rofexSold
        )
      : round1(snapshot.officialFx ?? 1000);
  const maxTenor = activeRofexContracts.reduce(
    (mx, c) => Math.max(mx, Math.max(0, c.maturityMonth - (snapshot.month ?? 1))),
    0
  );
  const mtmRisk =
    rofexSold > 0
      ? round2((rofexSold * Math.max(0, (snapshot.officialFx ?? 1000) * 1.25 - weightedStrike)) / 1_000_000)
      : 0;

  const initialStockInsumos = hasStrictCepo ? 74 : 88;
  const initialLowInfStreak = inf < BIMONETARISM_UNLOCK_IPC_THRESHOLD_PCT && netRes > 0 ? 1 : 0;

  return {
    stockGanadero: round1(clamp(act < 90 ? 96.5 : 100, 75, 115, 100)),
    livestockPhase: 'equilibrio',
    livestockLiquidationStreak: 0,
    meatReboundQueuePp: [0, 0, 0, 0, 0, 0],
    meatPriceDeltaIpcPp: 0,
    activeBeefPolicyMode: 'mercado-libre',
    livestockAlert: false,
    livestockStatusNote: 'Rodeo bovino en equilibrio de oferta y precios cárnicos estables.',

    rofexSoldPositionUsdM: rofexSold,
    rofexAvgStrikeFx: weightedStrike,
    rofexMaxTenorMonths: maxTenor,
    rofexMarkToMarketEmissionRiskTrn: mtmRisk,
    rofexLastSettlementEmissionTrn: 0,
    rofexExpectationAnchorPp: 0,
    rofexAlert: rofexSold >= 2500 || mtmRisk >= 1.5,

    stockInsumosImportadosPct: initialStockInsumos,
    importSqueezeTurns: 0,
    industrialSuspensionsActive: false,
    industrialBottleneckActivityDragPts: 0,
    ownUsdImportsReliefActive: (snapshot.boprealLiabilityUsdM ?? 0) > 0,
    industrialInputsAlert: false,

    dissolvedTrustFunds: [],
    trustFundsFiscalSavingGdpPct: 0,
    lastTrustFundNotice: null,
    provincialPensionTransfersMode: 'en-tiempo-y-forma',
    corteSupremaReclamosCount: 0,
    senateFederalBlockadeActive: false,
    federalPensionAlert: false,

    lowInflationPositiveReservesStreak: initialLowInfStreak,
    transactionalBimonetarismUnlocked: false,
    transactionalBimonetarismEnabled: false,
    usdTransactionalEncajePct: 25,
    transactionalBimonetarismPct: 0,
    seigniorageCapacityPct: 100,
    bimonetarismFiscalReservesHitUsdM: 0,
    bimonetarismFiscalCountryRiskBps: 0,
    bimonetarismAlert: false,

    activeAlertsSummary: [],
  };
}

export function normalizeStructuralWave2State(
  raw: StructuralWave2State | undefined,
  snapshot: Partial<MacroSnapshot>,
  activeRofexContracts: RofexContract[] = []
): StructuralWave2State {
  const base = createInitialStructuralWave2(snapshot, activeRofexContracts);
  if (!raw) return base;

  const queue =
    Array.isArray(raw.meatReboundQueuePp) && raw.meatReboundQueuePp.length === 6
      ? raw.meatReboundQueuePp.map((v) => clamp(v, 0, 4, 0))
      : base.meatReboundQueuePp;

  const dissolved: TrustFundId[] = Array.isArray(raw.dissolvedTrustFunds)
    ? raw.dissolvedTrustFunds.filter((id): id is TrustFundId => id in TRUST_FUND_CATALOG)
    : [];

  return {
    stockGanadero: round1(clamp(raw.stockGanadero, 65, 125, base.stockGanadero)),
    livestockPhase: raw.livestockPhase ?? base.livestockPhase,
    livestockLiquidationStreak: Math.max(0, Math.round(raw.livestockLiquidationStreak ?? 0)),
    meatReboundQueuePp: queue,
    meatPriceDeltaIpcPp: round2(clamp(raw.meatPriceDeltaIpcPp, -2.5, 3.5, 0)),
    activeBeefPolicyMode: raw.activeBeefPolicyMode ?? 'mercado-libre',
    livestockAlert: Boolean(raw.livestockAlert),
    livestockStatusNote: raw.livestockStatusNote ?? base.livestockStatusNote,

    rofexSoldPositionUsdM: Math.max(0, Math.round(raw.rofexSoldPositionUsdM ?? base.rofexSoldPositionUsdM)),
    rofexAvgStrikeFx: round1(clamp(raw.rofexAvgStrikeFx, 1, 2_000_000, base.rofexAvgStrikeFx)),
    rofexMaxTenorMonths: Math.max(0, Math.round(raw.rofexMaxTenorMonths ?? base.rofexMaxTenorMonths)),
    rofexMarkToMarketEmissionRiskTrn: round2(clamp(raw.rofexMarkToMarketEmissionRiskTrn, 0, 120, base.rofexMarkToMarketEmissionRiskTrn)),
    rofexLastSettlementEmissionTrn: round2(clamp(raw.rofexLastSettlementEmissionTrn, 0, 120, 0)),
    rofexExpectationAnchorPp: round2(clamp(raw.rofexExpectationAnchorPp, 0, 20, 0)),
    rofexAlert: Boolean(raw.rofexAlert),

    stockInsumosImportadosPct: Math.round(clamp(raw.stockInsumosImportadosPct, 0, 100, base.stockInsumosImportadosPct)),
    importSqueezeTurns: Math.max(0, Math.round(raw.importSqueezeTurns ?? 0)),
    industrialSuspensionsActive: Boolean(raw.industrialSuspensionsActive),
    industrialBottleneckActivityDragPts: round2(clamp(raw.industrialBottleneckActivityDragPts, -5, 1.5, 0)),
    ownUsdImportsReliefActive: Boolean(raw.ownUsdImportsReliefActive),
    industrialInputsAlert: Boolean(raw.industrialInputsAlert),

    dissolvedTrustFunds: dissolved,
    trustFundsFiscalSavingGdpPct: round2(
      dissolved.reduce((s, id) => s + TRUST_FUND_CATALOG[id].savingGdpPct, 0)
    ),
    lastTrustFundNotice: raw.lastTrustFundNotice ?? null,
    provincialPensionTransfersMode: raw.provincialPensionTransfersMode ?? 'en-tiempo-y-forma',
    corteSupremaReclamosCount: Math.round(clamp(raw.corteSupremaReclamosCount, 0, 13, 0)),
    senateFederalBlockadeActive: Boolean(raw.senateFederalBlockadeActive),
    federalPensionAlert: Boolean(raw.federalPensionAlert),

    lowInflationPositiveReservesStreak: Math.max(0, Math.round(raw.lowInflationPositiveReservesStreak ?? 0)),
    transactionalBimonetarismUnlocked: Boolean(raw.transactionalBimonetarismUnlocked),
    transactionalBimonetarismEnabled: Boolean(raw.transactionalBimonetarismEnabled),
    usdTransactionalEncajePct: Math.round(clamp(raw.usdTransactionalEncajePct, 15, 45, 25)),
    transactionalBimonetarismPct: round1(clamp(raw.transactionalBimonetarismPct, 0, 65, 0)),
    seigniorageCapacityPct: Math.round(clamp(raw.seigniorageCapacityPct, 35, 100, 100)),
    bimonetarismFiscalReservesHitUsdM: Math.round(clamp(raw.bimonetarismFiscalReservesHitUsdM, -2500, 0, 0)),
    bimonetarismFiscalCountryRiskBps: Math.round(clamp(raw.bimonetarismFiscalCountryRiskBps, 0, 450, 0)),
    bimonetarismAlert: Boolean(raw.bimonetarismAlert),

    activeAlertsSummary: Array.isArray(raw.activeAlertsSummary) ? raw.activeAlertsSummary : [],
  };
}

export interface EvaluateStructuralWave2Input {
  prev: StructuralWave2State;
  nextMonth: number;
  policy: PolicyDecision;
  ministerPolicy?: EconomyMinisterPolicy;
  monthlyInflation: number;
  policyRateTna: number;
  officialFx: number;
  fxGap: number;
  activityIndex: number;
  consumptionIndex: number;
  netReservesUsdM: number;
  treasuryDeficitTrn: number;
  isDroughtShock: boolean;
  survivingRofexContracts: RofexContract[];
  rofexLastSettlementEmissionTrn: number;
  rofexNewSoldUsdM: number;
  importerAccessTerm?: string;
  sectoralImportQuotasActive: boolean;
  boprealLiabilityUsdM: number;
  blanqueoExecutedCount: number;
  currencyCompetitionEnabled: boolean;
}

export interface EvaluateStructuralWave2Result {
  nextState: StructuralWave2State;
  inflationDeltaPp: number;
  reservesDeltaUsdM: number;
  activityDeltaPts: number;
  fxGapDeltaPp: number;
  treasuryDeficitDeltaTrn: number;
  countryRiskDeltaBps: number;
  credibilityDeltaPts: number;
  exportersDeltaPts: number;
  congressSupportDeltaPct: number;
  uiaDeltaPts: number;
  mesaEnlaceDeltaPts: number;
  inflationBreakdownNotes: Array<{ label: string; value: number }>;
  reservesBreakdownNotes: Array<{ label: string; value: number }>;
  activityBreakdownNotes: Array<{ label: string; value: number }>;
}

export function evaluateStructuralWave2Turn(
  input: EvaluateStructuralWave2Input
): EvaluateStructuralWave2Result {
  const { prev } = input;
  let inflationDeltaPp = 0;
  let reservesDeltaUsdM = 0;
  let activityDeltaPts = 0;
  let fxGapDeltaPp = 0;
  let treasuryDeficitDeltaTrn = 0;
  let countryRiskDeltaBps = 0;
  let credibilityDeltaPts = 0;
  let exportersDeltaPts = 0;
  let congressSupportDeltaPct = 0;
  let uiaDeltaPts = 0;
  let mesaEnlaceDeltaPts = 0;

  const inflationBreakdownNotes: Array<{ label: string; value: number }> = [];
  const reservesBreakdownNotes: Array<{ label: string; value: number }> = [];
  const activityBreakdownNotes: Array<{ label: string; value: number }> = [];
  const activeAlertsSummary: string[] = [];

  // ==========================================================================
  // 1. CICLO GANADERO Y DINÁMICA DEL PRECIO DE LA CARNE EN EL IPC
  // ==========================================================================
  const beefPolicyMode: BeefPolicyMode = input.ministerPolicy?.beefPolicyMode ?? prev.activeBeefPolicyMode ?? 'mercado-libre';
  const monthlyPolicyRatePct = input.policyRateTna / 12;
  const realMonthlyRatePp = monthlyPolicyRatePct - input.monthlyInflation;

  const isLiquidationTrigger =
    input.isDroughtShock ||
    realMonthlyRatePp >= 2.2 ||
    input.activityIndex < 92 ||
    input.consumptionIndex < 82;

  // Shift delayed 6-turn rebound queue: slot[0] matures this turn (5–6 turns after liquidation)
  const queue = [...prev.meatReboundQueuePp];
  while (queue.length < 6) queue.push(0);
  let maturingReboundPp = queue.shift() ?? 0;
  queue.push(0);

  let nextStockGanadero = prev.stockGanadero;
  let nextLiquidationStreak = prev.livestockLiquidationStreak;
  let meatPriceDeltaIpcPp = 0;
  let livestockPhase: LivestockCyclePhase = 'equilibrio';
  let livestockStatusNote = 'Rodeo bovino en equilibrio de oferta y precios cárnicos estables.';

  if (beefPolicyMode === 'credito-retencion') {
    // Low fiscal cost today stabilizes future supply & cuts delayed meat rebound
    treasuryDeficitDeltaTrn += 0.14;
    nextStockGanadero = round1(clamp(nextStockGanadero + 2.2, 65, 125, nextStockGanadero));
    maturingReboundPp = round2(maturingReboundPp * 0.55);
    exportersDeltaPts += 3;
    mesaEnlaceDeltaPts += 5;
  } else if (beefPolicyMode === 'cuotificar-cortes') {
    // Caps domestic beef IPC today, hurts exports & angers Mesa de Enlace
    reservesDeltaUsdM -= 220;
    exportersDeltaPts -= 5;
    mesaEnlaceDeltaPts -= 6;
    nextStockGanadero = round1(clamp(nextStockGanadero - 0.5, 65, 125, nextStockGanadero));
    reservesBreakdownNotes.push({ label: 'Cuotificación cortes populares (agro)', value: -220 });
  }

  if (maturingReboundPp >= 0.15) {
    // Inevitable 5–6 turn supply scarcity meat price rebound
    const quotaRelief = beefPolicyMode === 'cuotificar-cortes' ? 0.55 : 0;
    meatPriceDeltaIpcPp = round2(Math.max(0.15, maturingReboundPp - quotaRelief));
    livestockPhase = 'rebote-escasez';
    livestockStatusNote = `Rebote cárnico por menor rodeo (${nextStockGanadero.toFixed(1)}): +${meatPriceDeltaIpcPp.toFixed(2)} pp al IPC.`;
  }

  if (isLiquidationTrigger && nextStockGanadero > 72) {
    // Female cattle liquidation (liquidación de vientres)
    const intensity =
      (input.isDroughtShock ? 2.4 : 0) +
      (realMonthlyRatePp >= 2.2 ? Math.min(2.0, (realMonthlyRatePp - 1.8) * 0.7) : 0) +
      (input.activityIndex < 92 ? (92 - input.activityIndex) * 0.25 : 0) +
      (input.consumptionIndex < 82 ? (82 - input.consumptionIndex) * 0.08 : 0);
    const retentionDamp = beefPolicyMode === 'credito-retencion' ? 0.55 : 1.0;
    const stockDrop = round1(clamp(intensity * retentionDamp, 1.4, 4.8, 2.2));
    nextStockGanadero = round1(clamp(nextStockGanadero - stockDrop, 65, 125, nextStockGanadero));
    nextLiquidationStreak = Math.min(6, prev.livestockLiquidationStreak + 1);

    // Over-supply relieves IPC for 2–3 turns, while scheduling an inevitable rebound 5–6 turns ahead
    if (nextLiquidationStreak <= 3) {
      const immediateRelief = -round2(clamp(0.32 + stockDrop * 0.12, 0.35, 0.85, 0.45));
      meatPriceDeltaIpcPp = round2(meatPriceDeltaIpcPp + immediateRelief);
    }
    const scheduledRebound5 = round2(clamp(stockDrop * 0.28, 0.45, 1.35, 0.7));
    const scheduledRebound6 = round2(clamp(stockDrop * 0.2, 0.3, 0.95, 0.5));
    queue[4] = round2(clamp(queue[4] + scheduledRebound5, 0, 2.6, queue[4]));
    queue[5] = round2(clamp(queue[5] + scheduledRebound6, 0, 2.2, queue[5]));

    livestockPhase = 'liquidacion';
    livestockStatusNote = `Liquidación de vientres (-${stockDrop.toFixed(1)} pts stock): alivio temporal de carne hoy, rebote programado en 5–6 turnos.`;
  } else {
    nextLiquidationStreak = 0;
    // Natural herd recovery when macro is calmer
    if (nextStockGanadero < 100 && beefPolicyMode !== 'cuotificar-cortes') {
      nextStockGanadero = round1(Math.min(100, nextStockGanadero + 0.8));
      if (livestockPhase === 'equilibrio') {
        livestockPhase = 'retencion';
        livestockStatusNote = `Retención y recomposición gradual del rodeo (${nextStockGanadero.toFixed(1)} pts).`;
      }
    }
    if (beefPolicyMode === 'cuotificar-cortes' && maturingReboundPp < 0.15) {
      meatPriceDeltaIpcPp = round2(meatPriceDeltaIpcPp - 0.25);
      livestockStatusNote = 'Cortes populares cuotificados: contiene carne en IPC pero frena exportaciones y tensiona al agro.';
    }
  }

  inflationDeltaPp += meatPriceDeltaIpcPp;
  if (Math.abs(meatPriceDeltaIpcPp) >= 0.2) {
    inflationBreakdownNotes.push({
      label:
        meatPriceDeltaIpcPp < 0
          ? 'Ciclo ganadero: sobreoferta / liquidación carne'
          : 'Ciclo ganadero: rebote precio de la carne',
      value: round2(meatPriceDeltaIpcPp),
    });
  }

  const upcomingReboundSum = round2(queue[0] + queue[1] + queue[2] + queue[3] + queue[4] + queue[5]);
  const livestockAlert =
    livestockPhase === 'rebote-escasez' ||
    nextStockGanadero < 88 ||
    (livestockPhase === 'liquidacion' && nextLiquidationStreak >= 2);
  if (livestockAlert) {
    activeAlertsSummary.push(
      livestockPhase === 'rebote-escasez'
        ? `Rebote cárnico activo (+${meatPriceDeltaIpcPp.toFixed(2)} pp IPC): stock ganadero reducido en ${nextStockGanadero.toFixed(1)} pts.`
        : `Liquidación de vientres (stock ${nextStockGanadero.toFixed(1)} pts): rebote futuro acumulado +${upcomingReboundSum.toFixed(1)} pp en 5–6 turnos.`
    );
  }

  // ==========================================================================
  // 2. MERCADO DE FUTUROS (ROFEX / MATBA) Y POSICIÓN VENDIDA DEL BCRA
  // ==========================================================================
  const rofexSoldPositionUsdM = Math.round(
    input.survivingRofexContracts.reduce((sum, c) => sum + Math.max(0, c.notionalUsdM || 0), 0)
  );
  const rofexAvgStrikeFx =
    rofexSoldPositionUsdM > 0
      ? round1(
          input.survivingRofexContracts.reduce(
            (sum, c) => sum + (c.notionalUsdM || 0) * (c.strikeFx || input.officialFx),
            0
          ) / rofexSoldPositionUsdM
        )
      : round1(input.officialFx);
  const rofexMaxTenorMonths = input.survivingRofexContracts.reduce(
    (mx, c) => Math.max(mx, Math.max(0, c.maturityMonth - input.nextMonth)),
    0
  );
  // Stress mark-to-market endogenous peso emission if official FX jumps +25%
  const stressFx = input.officialFx * 1.25;
  const rofexMarkToMarketEmissionRiskTrn =
    rofexSoldPositionUsdM > 0
      ? round2(
          input.survivingRofexContracts.reduce((sum, c) => {
            const diff = Math.max(0, stressFx - c.strikeFx);
            return sum + (c.notionalUsdM * diff) / 1_000_000;
          }, 0)
        )
      : 0;
  // Anchor value reported for custom ROFEX sold this turn (3M-6M tenor)
  const rofexExpectationAnchorPp =
    input.rofexNewSoldUsdM > 0
      ? round2(clamp((input.rofexNewSoldUsdM / 1000) * 1.9, 0.3, 6.5, 0))
      : 0;
  const rofexAlert =
    rofexSoldPositionUsdM >= 2500 ||
    input.rofexLastSettlementEmissionTrn >= 0.35 ||
    rofexMarkToMarketEmissionRiskTrn >= 1.5;

  if (rofexAlert) {
    activeAlertsSummary.push(
      input.rofexLastSettlementEmissionTrn >= 0.35
        ? `Emisión endógena ROFEX: vencimientos sobre strike expandieron la Base en +$${input.rofexLastSettlementEmissionTrn.toFixed(2)} B.`
        : `Posición vendida ROFEX elevada (USD ${rofexSoldPositionUsdM}M · strike $${rofexAvgStrikeFx.toFixed(0)}): riesgo de emisión $${rofexMarkToMarketEmissionRiskTrn.toFixed(2)} B.`
    );
  }

  // ==========================================================================
  // 3. STOCK DE INSUMOS IMPORTADOS Y CUELLOS DE BOTELLA INDUSTRIALES
  // ==========================================================================
  const hasRestrictiveMulcTerms =
    input.importerAccessTerm === 'administered' ||
    input.importerAccessTerm === '30-60-90' ||
    input.importerAccessTerm === 'administrado' ||
    input.importerAccessTerm === '90d';
  const isImportRestricted =
    Boolean(input.policy.cepoLayers.importQuotas) ||
    input.sectoralImportQuotasActive ||
    hasRestrictiveMulcTerms;
  const ownUsdImportsReliefActive =
    input.boprealLiabilityUsdM >= 1500 ||
    input.blanqueoExecutedCount > 0 ||
    input.currencyCompetitionEnabled;

  let nextStockInsumos = prev.stockInsumosImportadosPct;
  let nextImportSqueezeTurns = prev.importSqueezeTurns;
  let industrialSuspensionsActive = false;
  let industrialBottleneckActivityDragPts = 0;

  if (isImportRestricted) {
    const baseDrawdown =
      (input.policy.cepoLayers.importQuotas ? 10 : 0) +
      (input.sectoralImportQuotasActive ? 9 : 0) +
      (input.importerAccessTerm === 'administrado' ? 11 : input.importerAccessTerm === '90d' ? 7 : 0);
    // Own-USD payments (BOPREAL / blanqueo / competition) cushion ~55% of factory drawdown
    const netDrawdown = Math.max(
      3,
      Math.round(baseDrawdown * (ownUsdImportsReliefActive ? 0.45 : 1.0))
    );
    nextStockInsumos = Math.round(clamp(prev.stockInsumosImportadosPct - netDrawdown, 5, 100, 50));
    nextImportSqueezeTurns = Math.min(12, prev.importSqueezeTurns + 1);

    // 2-turn inventory buffer: factories burn stock without immediate GDP drop;
    // at 3rd consecutive turn (or stock <= 32%), industrial suspensions & activity drop start!
    if (nextImportSqueezeTurns >= 3 || nextStockInsumos <= 32) {
      industrialSuspensionsActive = true;
      const severity =
        (nextImportSqueezeTurns >= 3 ? (nextImportSqueezeTurns - 2) * 0.45 : 0) +
        (nextStockInsumos < 40 ? (40 - nextStockInsumos) * 0.045 : 0);
      const reliefMult = ownUsdImportsReliefActive ? 0.45 : 1.0;
      industrialBottleneckActivityDragPts = -round2(
        clamp((0.85 + severity) * reliefMult, 0.55, 2.75, 1.2)
      );
      activityDeltaPts += industrialBottleneckActivityDragPts;
      uiaDeltaPts -= ownUsdImportsReliefActive ? 2 : 5;
      activityBreakdownNotes.push({
        label: `Cuello de botella insumos imp. (${nextStockInsumos}%)`,
        value: round1(industrialBottleneckActivityDragPts),
      });
    }
  } else {
    // Normalizing MULC payments & lifting quotas rebuilds factory inventories
    const rebuild = ownUsdImportsReliefActive ? 22 : 15;
    nextStockInsumos = Math.round(clamp(prev.stockInsumosImportadosPct + rebuild, 10, 100, 82));
    nextImportSqueezeTurns = 0;
    if (prev.industrialSuspensionsActive && nextStockInsumos >= 45) {
      industrialBottleneckActivityDragPts = 0.45;
      activityDeltaPts += industrialBottleneckActivityDragPts;
      uiaDeltaPts += 3;
    }
  }

  const industrialInputsAlert = industrialSuspensionsActive || nextStockInsumos <= 45;
  if (industrialInputsAlert) {
    activeAlertsSummary.push(
      industrialSuspensionsActive
        ? `Suspensiones fabriles activas: insumos importados en ${nextStockInsumos}% (${industrialBottleneckActivityDragPts.toFixed(1)} pts PBI).`
        : `Alerta de insumos importados (${nextStockInsumos}%): quedan ${Math.max(0, 3 - nextImportSqueezeTurns)} turnos de colchón antes de paradas.`
    );
  }

  // ==========================================================================
  // 4. FONDOS FIDUCIARIOS Y CAJAS PREVISIONALES PROVINCIALES (13 PROVINCIAS)
  // ==========================================================================
  const dissolvedTrustFunds = [...prev.dissolvedTrustFunds];
  const trustFundsFiscalSavingGdpPct = round2(
    dissolvedTrustFunds.reduce((s, id) => s + TRUST_FUND_CATALOG[id].savingGdpPct, 0)
  );
  const trustFundsMonthlyDeficitReduction = round2(
    dissolvedTrustFunds.reduce((s, id) => s + TRUST_FUND_CATALOG[id].monthlyDeficitReductionTrn, 0)
  );
  if (trustFundsMonthlyDeficitReduction > 0) {
    treasuryDeficitDeltaTrn -= trustFundsMonthlyDeficitReduction;
  }

  const pensionMode: ProvincialPensionTransfersMode =
    input.ministerPolicy?.provincialPensionTransfersMode ??
    prev.provincialPensionTransfersMode ??
    'en-tiempo-y-forma';
  let nextCorteReclamos = prev.corteSupremaReclamosCount;
  let senateFederalBlockadeActive = false;

  if (pensionMode === 'pisar-giros') {
    // Saves national Treasury cash but escalates Supreme Court claims & Senate provincial blockade
    treasuryDeficitDeltaTrn -= 0.24;
    nextCorteReclamos = Math.min(13, prev.corteSupremaReclamosCount + 1);
    congressSupportDeltaPct -= nextCorteReclamos >= 3 ? 4 : 2;
    countryRiskDeltaBps += 25;
    if (nextCorteReclamos >= 2) {
      senateFederalBlockadeActive = true;
    }
  } else {
    // Paying 13 non-transferred provincial pension funds on time is already budgeted in baseline fiscal balance
    nextCorteReclamos = Math.max(0, prev.corteSupremaReclamosCount - 2);
    if (prev.corteSupremaReclamosCount > 0) {
      congressSupportDeltaPct += 1;
    }
    senateFederalBlockadeActive = nextCorteReclamos >= 3;
  }

  const federalPensionAlert = senateFederalBlockadeActive || nextCorteReclamos >= 2;
  if (federalPensionAlert) {
    activeAlertsSummary.push(
      `Cajas provinciales (13 prov.): ${nextCorteReclamos} reclamos ante Corte Suprema${senateFederalBlockadeActive ? ' · Bloqueo federal en el Senado' : ''}.`
    );
  }

  // ==========================================================================
  // 5. BIMONETARISMO OPERATIVO Y COMPETENCIA DE MONEDAS
  // ==========================================================================
  const meetsBimonetarismCond =
    input.monthlyInflation < BIMONETARISM_UNLOCK_IPC_THRESHOLD_PCT && input.netReservesUsdM > 0;
  const nextLowInfStreak = meetsBimonetarismCond ? prev.lowInflationPositiveReservesStreak + 1 : 0;
  const crisisCollapse = input.monthlyInflation >= 8.0 || input.netReservesUsdM < -2000;
  const transactionalBimonetarismUnlocked =
    (!crisisCollapse && prev.transactionalBimonetarismUnlocked) ||
    nextLowInfStreak >= BIMONETARISM_UNLOCK_STREAK_REQUIRED;

  const requestedBimonetarism = Boolean(
    input.policy.transactionalBimonetarismEnabled ?? prev.transactionalBimonetarismEnabled
  );
  const transactionalBimonetarismEnabled = transactionalBimonetarismUnlocked && requestedBimonetarism;
  const usdTransactionalEncajePct = Math.round(
    clamp(input.policy.usdTransactionalEncajePct ?? prev.usdTransactionalEncajePct, 15, 45, 25)
  );

  let nextBimonetarismPct = prev.transactionalBimonetarismPct;
  if (transactionalBimonetarismEnabled) {
    // Lower USD encaje accelerates Argendólares transactional adoption (payroll, QR, debit, checks)
    const adoptionStep = usdTransactionalEncajePct <= 20 ? 9.5 : usdTransactionalEncajePct <= 30 ? 7.0 : 4.5;
    nextBimonetarismPct = round1(clamp(prev.transactionalBimonetarismPct + adoptionStep, 0, 65, 0));
    // Orderly remonetization in USD lifts activity slightly when inflation is low
    activityDeltaPts += 0.25;
  } else {
    nextBimonetarismPct = round1(Math.max(0, prev.transactionalBimonetarismPct - 4.0));
  }

  // Seigniorage capacity falls as transactional bimonetarism rises (100% -> ~40%)
  const seigniorageCapacityPct = Math.round(
    clamp(100 - nextBimonetarismPct * 0.92, 40, 100, 100)
  );

  let bimonetarismFiscalReservesHitUsdM = 0;
  let bimonetarismFiscalCountryRiskBps = 0;
  const effectiveDeficitAfterWave2 = input.treasuryDeficitTrn + treasuryDeficitDeltaTrn;

  if (nextBimonetarismPct >= 8) {
    const seigniorageLossRatio = (100 - seigniorageCapacityPct) / 60; // 0..1
    if (effectiveDeficitAfterWave2 > 0.25 || input.policy.treasuryAssistance) {
      // Fiscal imbalance can no longer be absorbed by peso seigniorage -> hits reserves & country risk directly
      const excessDeficit = Math.max(0.25, effectiveDeficitAfterWave2);
      bimonetarismFiscalReservesHitUsdM = -Math.round(
        clamp((140 + excessDeficit * 240) * seigniorageLossRatio, 80, 920, 180)
      );
      bimonetarismFiscalCountryRiskBps = Math.round(
        clamp((55 + excessDeficit * 85) * seigniorageLossRatio, 35, 280, 75)
      );
      reservesDeltaUsdM += bimonetarismFiscalReservesHitUsdM;
      countryRiskDeltaBps += bimonetarismFiscalCountryRiskBps;
      reservesBreakdownNotes.push({
        label: `Bimonetarismo (${nextBimonetarismPct.toFixed(0)}%): déficit sin señoreaje`,
        value: bimonetarismFiscalReservesHitUsdM,
      });
    } else if (transactionalBimonetarismEnabled && effectiveDeficitAfterWave2 <= 0.15) {
      // Disciplined fiscal anchor under transactional bimonetarism compresses country risk & boosts credibility
      credibilityDeltaPts += 1;
      countryRiskDeltaBps -= Math.round(15 * seigniorageLossRatio);
    }
  }

  const bimonetarismAlert = bimonetarismFiscalReservesHitUsdM < 0;
  if (bimonetarismAlert) {
    activeAlertsSummary.push(
      `Señoreaje reducido (${seigniorageCapacityPct}%): déficit fiscal drenó ${bimonetarismFiscalReservesHitUsdM}M USD y +${bimonetarismFiscalCountryRiskBps} pb RP.`
    );
  }

  return {
    nextState: {
      stockGanadero: nextStockGanadero,
      livestockPhase,
      livestockLiquidationStreak: nextLiquidationStreak,
      meatReboundQueuePp: queue,
      meatPriceDeltaIpcPp,
      activeBeefPolicyMode: beefPolicyMode,
      livestockAlert,
      livestockStatusNote,

      rofexSoldPositionUsdM,
      rofexAvgStrikeFx,
      rofexMaxTenorMonths,
      rofexMarkToMarketEmissionRiskTrn,
      rofexLastSettlementEmissionTrn: round2(input.rofexLastSettlementEmissionTrn),
      rofexExpectationAnchorPp,
      rofexAlert,

      stockInsumosImportadosPct: nextStockInsumos,
      importSqueezeTurns: nextImportSqueezeTurns,
      industrialSuspensionsActive,
      industrialBottleneckActivityDragPts,
      ownUsdImportsReliefActive,
      industrialInputsAlert,

      dissolvedTrustFunds,
      trustFundsFiscalSavingGdpPct,
      lastTrustFundNotice: prev.lastTrustFundNotice,
      provincialPensionTransfersMode: pensionMode,
      corteSupremaReclamosCount: nextCorteReclamos,
      senateFederalBlockadeActive,
      federalPensionAlert,

      lowInflationPositiveReservesStreak: nextLowInfStreak,
      transactionalBimonetarismUnlocked,
      transactionalBimonetarismEnabled,
      usdTransactionalEncajePct,
      transactionalBimonetarismPct: nextBimonetarismPct,
      seigniorageCapacityPct,
      bimonetarismFiscalReservesHitUsdM,
      bimonetarismFiscalCountryRiskBps,
      bimonetarismAlert,

      activeAlertsSummary,
    },
    inflationDeltaPp: round2(inflationDeltaPp),
    reservesDeltaUsdM: Math.round(reservesDeltaUsdM),
    activityDeltaPts: round2(activityDeltaPts),
    fxGapDeltaPp: round2(fxGapDeltaPp),
    treasuryDeficitDeltaTrn: round2(treasuryDeficitDeltaTrn),
    countryRiskDeltaBps: Math.round(countryRiskDeltaBps),
    credibilityDeltaPts: Math.round(credibilityDeltaPts),
    exportersDeltaPts: Math.round(exportersDeltaPts),
    congressSupportDeltaPct: Math.round(congressSupportDeltaPct),
    uiaDeltaPts: Math.round(uiaDeltaPts),
    mesaEnlaceDeltaPts: Math.round(mesaEnlaceDeltaPts),
    inflationBreakdownNotes,
    reservesBreakdownNotes,
    activityBreakdownNotes,
  };
}

/**
 * Shifts governing coalition seat share across Congress party blocks while keeping sum = 100%,
 * so normalizeCongressState preserves the updated governingSupportPct.
 */
export function shiftWave2CongressSupport(
  congress: MacroSnapshot['congress'],
  deltaPct: number
): MacroSnapshot['congress'] {
  if (!congress || !Array.isArray(congress.parties) || congress.parties.length === 0 || deltaPct === 0) {
    return congress;
  }
  const coalitionIds = new Set(congress.rulingCoalitionIds ?? []);
  const parties = congress.parties.map((p) => ({ ...p }));
  const coalitionIdx = parties.findIndex((p) => coalitionIds.has(p.id));
  const oppIdx = parties.findIndex((p) => !coalitionIds.has(p.id));
  if (coalitionIdx < 0 || oppIdx < 0) return congress;

  const targetCoalition = clamp(
    parties[coalitionIdx].seatSharePct + deltaPct,
    8,
    65,
    parties[coalitionIdx].seatSharePct
  );
  const actualDelta = Math.round(targetCoalition - parties[coalitionIdx].seatSharePct);
  parties[coalitionIdx].seatSharePct += actualDelta;
  parties[oppIdx].seatSharePct = Math.max(5, parties[oppIdx].seatSharePct - actualDelta);

  const total = parties.reduce((s, p) => s + p.seatSharePct, 0);
  if (total !== 100) {
    parties[oppIdx].seatSharePct = Math.max(5, parties[oppIdx].seatSharePct + (100 - total));
  }
  const governingSupportPct = parties
    .filter((p) => coalitionIds.has(p.id))
    .reduce((acc, p) => acc + p.seatSharePct, 0);

  return {
    ...congress,
    parties,
    governingSupportPct,
    summary: `Coalición oficialista reúne ${governingSupportPct}% de bancas operativas en el Congreso.`,
  };
}

/**
 * Immediate Minister action: audit & dissolve a discretionary fiduciary trust fund.
 * Delivers clean recurring fiscal savings (+0.10% PBI each, +0.30% PBI for all 3)
 * and market rating/country-risk improvement, at the cost of governor/mayor friction.
 */
export function dissolveFiduciaryTrustFund(
  snapshot: MacroSnapshot,
  fundId: TrustFundId
): { updatedSnapshot: MacroSnapshot; dissolved: boolean; notice: string } {
  const prev = normalizeStructuralWave2State(snapshot.structuralWave2, snapshot);
  const spec = TRUST_FUND_CATALOG[fundId];
  if (!spec || prev.dissolvedTrustFunds.includes(fundId)) {
    return {
      updatedSnapshot: snapshot,
      dissolved: false,
      notice: `${spec?.name ?? fundId} ya fue auditado y disuelto previamente.`,
    };
  }

  const nextDissolved: TrustFundId[] = [...prev.dissolvedTrustFunds, fundId];
  const nextSavingGdp = round2(
    nextDissolved.reduce((s, id) => s + TRUST_FUND_CATALOG[id].savingGdpPct, 0)
  );
  const nextDeficit = round2(
    clamp(snapshot.treasuryDeficitTrn - spec.monthlyDeficitReductionTrn, -8, 15, snapshot.treasuryDeficitTrn)
  );
  const nextCredibility = Math.round(clamp(snapshot.credibility + spec.credibilityBonus, 0, 100, snapshot.credibility));
  const nextCountryRisk = snapshot.capitalMarkets
    ? Math.round(clamp(snapshot.capitalMarkets.countryRiskBps - spec.countryRiskImprovementBps, 220, 4800, snapshot.capitalMarkets.countryRiskBps))
    : undefined;
  const nextCongress = shiftWave2CongressSupport(snapshot.congress, -spec.governorFrictionPct);
  const nextPoliticalTension = Math.round(
    clamp(snapshot.politicalTension + spec.governorFrictionPct + 2, 0, 100, snapshot.politicalTension)
  );

  const notice = `Auditoría y disolución de ${spec.name}: ahorro fiscal limpio +${spec.savingGdpPct.toFixed(2)}% PBI (acum. +${nextSavingGdp.toFixed(2)}% PBI), -${spec.countryRiskImprovementBps} pb Riesgo País y fricción con gobernadores (-${spec.governorFrictionPct}% Congreso).`;

  const updatedWave2: StructuralWave2State = {
    ...prev,
    dissolvedTrustFunds: nextDissolved,
    trustFundsFiscalSavingGdpPct: nextSavingGdp,
    lastTrustFundNotice: notice,
  };

  return {
    dissolved: true,
    notice,
    updatedSnapshot: {
      ...snapshot,
      treasuryDeficitTrn: nextDeficit,
      credibility: nextCredibility,
      politicalTension: nextPoliticalTension,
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
            lastLegislativeNotice: notice,
          }
        : snapshot.ministerModeState,
      structuralWave2: updatedWave2,
    },
  };
}
