import type {
  CnvCryptoRegulationMode,
  EconomyMinisterPolicy,
  EnergyPipelineScheme,
  InternationalLitigationStrategy,
  MacroSnapshot,
  PolicyDecision,
  PrepagaPricingMode,
  StructuralWave4State,
} from '../simulation/types';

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

/** Winter LNG peak months in Argentina: June (6), July (7), August (8) when Month 1 = Jan */
export function isArgentineWinterMonth(month: number): boolean {
  const m = ((Math.max(1, Math.round(month)) - 1) % 12) + 1;
  return m === 6 || m === 7 || m === 8;
}

export const ENERGY_PIPELINE_SPECS: Record<
  Exclude<EnergyPipelineScheme, 'none'>,
  {
    id: Exclude<EnergyPipelineScheme, 'none'>;
    label: string;
    shortLabel: string;
    maturationTurns: number;
    annualExportJumpUsdB: number;
    targetCapacityPct: number;
    fiscalGuaranteeCostTrn: number;
    minLegalCertainty: number;
    description: string;
  }
> = {
  'sovereign-guarantees': {
    id: 'sovereign-guarantees',
    label: 'Garantías Soberanas para Ductos (Vaca Muerta)',
    shortLabel: 'Garantías Soberanas',
    maturationTurns: 14,
    annualExportJumpUsdB: 4.8,
    targetCapacityPct: 92,
    fiscalGuaranteeCostTrn: 0.08,
    minLegalCertainty: 30,
    description:
      'Respaldo soberano a ampliación de oleoductos y gasoductos: madura en 14 meses (+USD 4,8B/año genuinos) y elimina GNL invernal.',
  },
  'rigi-infra': {
    id: 'rigi-infra',
    label: 'RIGI Infraestructura Energética (Ductos + GNL)',
    shortLabel: 'RIGI Infraestructura',
    maturationTurns: 12,
    annualExportJumpUsdB: 6.8,
    targetCapacityPct: 100,
    fiscalGuaranteeCostTrn: 0.0,
    minLegalCertainty: 45,
    description:
      'Inversión privada 100% vía RIGI sin gasto público: madura en 12 meses (+USD 6,8B/año genuinos), lleva evacuación al 100% y exige Seguridad Jurídica ≥45.',
  },
};

export function createInitialStructuralWave4(
  snapshot: Partial<MacroSnapshot> = {}
): StructuralWave4State {
  const officialFx = clamp(snapshot.officialFx ?? 1000, 100, 100000, 1000);
  const financialFx = clamp(
    snapshot.financialFx ?? Math.round(officialFx * (1 + (snapshot.fxGap ?? 18) / 100)),
    officialFx,
    250000,
    Math.round(officialFx * 1.18)
  );
  const credibility = clamp(snapshot.credibility ?? 52, 0, 100, 52);
  const countryRisk = clamp(snapshot.capitalMarkets?.countryRiskBps ?? 1250, 220, 4800, 1250);
  const month = Math.max(1, snapshot.month ?? 1);
  const winter = isArgentineWinterMonth(month);

  // Baseline Argentina energy balance (~ +USD 2.4B..+3.8B/yr, constrained by 56% pipeline evacuation capacity)
  const initialEnergyBalance = round1(clamp(snapshot.balanzaEnergeticaAnual ?? 2.6, -2.5, 14.0, 2.6));
  const initialPipelineCap = Math.round(clamp(snapshot.capacidadEvacuacionDuctos ?? 56, 35, 100, 56));

  // Dólar Cripto USDT trades slightly above financial FX due to 24/7 liquidity & political risk premium
  const initialPoliticalNoisePct = round1(
    clamp(((snapshot.politicalTension ?? 40) - 35) * 0.05 + 1.2, 0.5, 6.0, 1.5)
  );
  const initialCryptoFx = Math.round(financialFx * (1 + initialPoliticalNoisePct / 100));
  const initialCryptoGap = round1(((initialCryptoFx / officialFx) - 1) * 100);
  const initialSpreadVsMep = round1(((initialCryptoFx / financialFx) - 1) * 100);

  // Legal Certainty index (0..100) derived from credibility & country risk
  const initialLegalCertainty = Math.round(
    clamp(
      snapshot.seguridadJuridica ??
        54 + (credibility - 50) * 0.35 - Math.max(0, countryRisk - 1100) * 0.012,
      25,
      85,
      54
    )
  );

  // Legacy international contingent liabilities (CIADI / NY-London rulings, e.g., YPF / GDP warrants)
  const initialContingentUsdB = round1(clamp(countryRisk > 1500 ? 19.5 : 17.8, 5, 35, 18.2));

  return {
    // 1. Balanza Energética & Vaca Muerta
    balanzaEnergeticaAnual: initialEnergyBalance,
    capacidadEvacuacionDuctos: initialPipelineCap,
    energyPipelineScheme: 'none',
    energyPipelineMaturationTurnsRemaining: 0,
    energyPipelineMatured: false,
    energyAnnualBonusUsdB: 0,
    winterLngImportActive: winter,
    winterLngImportDrainUsdM: winter ? 260 : 0,
    physicalExportCapActive: initialPipelineCap < 70,
    energyBottleneckAlert: winter && initialPipelineCap < 70,
    lastEnergyInfraNotice: null,

    // 2. Apertura Comercial Asimétrica
    tariffsInputsCapitalPct: 12,
    tariffsFinalGoodsPct: 20,
    industrialProductivityBonusPts: 0,
    finalGoodsImportSurgeUsdM: 0,
    smeClosuresIndex: 18,
    urbanUnemploymentDeltaPp: 0,
    asymmetricTradeAlert: false,

    // 3. Dólar Cripto USDT 24/7 & Regulación CNV
    dolarCriptoUsdtFx: initialCryptoFx,
    cryptoGapVsOfficialPct: initialCryptoGap,
    cryptoSpreadVsMepPct: initialSpreadVsMep,
    weekendNoiseDeltaPct: initialPoliticalNoisePct,
    weekendNoiseDriver: 'Mercado 24/7 en calma relativa',
    cnvCryptoTightening: 'libre',
    tradeMisInvoicingDrainUsdM: 0,
    cryptoAlert: false,

    // 4. Obras Sociales Sindicales & Medicina Prepaga
    obrasSocialesDeregulated: false,
    unionWarChestPct: 100,
    prepagaPricingMode: 'acuerdo-ipc',
    prepagaPriceLagPct: 14,
    privateHealthSystemSolvencyPct: 68,
    medicalShortageAlert: false,
    lastPrepagaCoreIpcJumpPp: 0,
    healthUnionAlert: false,
    lastHealthUnionNotice: null,

    // 5. Litigios Internacionales (CIADI / NY-Londres) & Seguridad Jurídica
    pasivosContingentesUsdB: initialContingentUsdB,
    seguridadJuridica: initialLegalCertainty,
    litigationStrategy: 'litigar-dilatar',
    embargoRiskPct: Math.round(clamp(28 + Math.max(0, 55 - initialLegalCertainty) * 0.6, 15, 70, 32)),
    activeEmbargoEvent: false,
    retroactiveRuleChangesCount: 0,
    permanentInvestmentHurdleBps: 0,
    settlementInstallmentsPaidUsdM: 0,
    lowestRetentionsAvgSeenPct: 25,
    maxPaisCutLevelSeen: 0,
    maxPayrollCutLevelSeen: 0,
    prevDomesticTaxPressurePct: 100,
    litigationAlert: false,
    lastLitigationNotice: null,

    activeAlertsSummary: [],
  };
}

export function normalizeStructuralWave4State(
  raw: Partial<StructuralWave4State> | undefined,
  snapshot: Partial<MacroSnapshot> = {}
): StructuralWave4State {
  const base = createInitialStructuralWave4(snapshot);
  if (!raw) return base;

  const pipelineScheme: EnergyPipelineScheme =
    raw.energyPipelineScheme === 'sovereign-guarantees' || raw.energyPipelineScheme === 'rigi-infra'
      ? raw.energyPipelineScheme
      : 'none';
  const cnvMode: CnvCryptoRegulationMode =
    raw.cnvCryptoTightening === 'parking-cnv' || raw.cnvCryptoTightening === 'restriccion-rampas'
      ? raw.cnvCryptoTightening
      : 'libre';
  const prepagaMode: PrepagaPricingMode =
    raw.prepagaPricingMode === 'libre' || raw.prepagaPricingMode === 'pisadas-decreto'
      ? raw.prepagaPricingMode
      : 'acuerdo-ipc';
  const litStrategy: InternationalLitigationStrategy =
    raw.litigationStrategy === 'negociar-quita' ? 'negociar-quita' : 'litigar-dilatar';

  return {
    balanzaEnergeticaAnual: round1(
      clamp(raw.balanzaEnergeticaAnual ?? base.balanzaEnergeticaAnual, -4.0, 18.0, base.balanzaEnergeticaAnual)
    ),
    capacidadEvacuacionDuctos: Math.round(
      clamp(raw.capacidadEvacuacionDuctos ?? base.capacidadEvacuacionDuctos, 30, 100, base.capacidadEvacuacionDuctos)
    ),
    energyPipelineScheme: pipelineScheme,
    energyPipelineMaturationTurnsRemaining: Math.round(
      clamp(raw.energyPipelineMaturationTurnsRemaining ?? 0, 0, 18, 0)
    ),
    energyPipelineMatured: Boolean(raw.energyPipelineMatured),
    energyAnnualBonusUsdB: round1(clamp(raw.energyAnnualBonusUsdB ?? 0, 0, 9.0, 0)),
    winterLngImportActive: Boolean(raw.winterLngImportActive ?? base.winterLngImportActive),
    winterLngImportDrainUsdM: Math.round(clamp(raw.winterLngImportDrainUsdM ?? 0, 0, 700, 0)),
    physicalExportCapActive: Boolean(raw.physicalExportCapActive ?? base.physicalExportCapActive),
    energyBottleneckAlert: Boolean(raw.energyBottleneckAlert),
    lastEnergyInfraNotice: raw.lastEnergyInfraNotice ?? null,

    tariffsInputsCapitalPct: Math.round(clamp(raw.tariffsInputsCapitalPct ?? 12, 0, 30, 12)),
    tariffsFinalGoodsPct: Math.round(clamp(raw.tariffsFinalGoodsPct ?? 20, 0, 35, 20)),
    industrialProductivityBonusPts: round2(clamp(raw.industrialProductivityBonusPts ?? 0, -1.0, 1.5, 0)),
    finalGoodsImportSurgeUsdM: Math.round(clamp(raw.finalGoodsImportSurgeUsdM ?? 0, 0, 800, 0)),
    smeClosuresIndex: Math.round(clamp(raw.smeClosuresIndex ?? 18, 0, 100, 18)),
    urbanUnemploymentDeltaPp: round2(clamp(raw.urbanUnemploymentDeltaPp ?? 0, -1.5, 4.5, 0)),
    asymmetricTradeAlert: Boolean(raw.asymmetricTradeAlert),

    dolarCriptoUsdtFx: Math.round(clamp(raw.dolarCriptoUsdtFx ?? base.dolarCriptoUsdtFx, 50, 350000, base.dolarCriptoUsdtFx)),
    cryptoGapVsOfficialPct: round1(clamp(raw.cryptoGapVsOfficialPct ?? base.cryptoGapVsOfficialPct, 0, 320, base.cryptoGapVsOfficialPct)),
    cryptoSpreadVsMepPct: round1(clamp(raw.cryptoSpreadVsMepPct ?? base.cryptoSpreadVsMepPct, -5, 45, base.cryptoSpreadVsMepPct)),
    weekendNoiseDeltaPct: round1(clamp(raw.weekendNoiseDeltaPct ?? base.weekendNoiseDeltaPct, -5, 25, base.weekendNoiseDeltaPct)),
    weekendNoiseDriver: raw.weekendNoiseDriver || base.weekendNoiseDriver,
    cnvCryptoTightening: cnvMode,
    tradeMisInvoicingDrainUsdM: Math.round(clamp(raw.tradeMisInvoicingDrainUsdM ?? 0, 0, 500, 0)),
    cryptoAlert: Boolean(raw.cryptoAlert),

    obrasSocialesDeregulated: Boolean(raw.obrasSocialesDeregulated),
    unionWarChestPct: Math.round(clamp(raw.unionWarChestPct ?? 100, 40, 100, 100)),
    prepagaPricingMode: prepagaMode,
    prepagaPriceLagPct: round1(clamp(raw.prepagaPriceLagPct ?? 14, 0, 60, 14)),
    privateHealthSystemSolvencyPct: Math.round(clamp(raw.privateHealthSystemSolvencyPct ?? 68, 20, 100, 68)),
    medicalShortageAlert: Boolean(raw.medicalShortageAlert),
    lastPrepagaCoreIpcJumpPp: round2(clamp(raw.lastPrepagaCoreIpcJumpPp ?? 0, -1.0, 2.5, 0)),
    healthUnionAlert: Boolean(raw.healthUnionAlert),
    lastHealthUnionNotice: raw.lastHealthUnionNotice ?? null,

    pasivosContingentesUsdB: round1(clamp(raw.pasivosContingentesUsdB ?? base.pasivosContingentesUsdB, 0, 40, base.pasivosContingentesUsdB)),
    seguridadJuridica: Math.round(clamp(raw.seguridadJuridica ?? base.seguridadJuridica, 5, 100, base.seguridadJuridica)),
    litigationStrategy: litStrategy,
    embargoRiskPct: Math.round(clamp(raw.embargoRiskPct ?? base.embargoRiskPct, 0, 100, base.embargoRiskPct)),
    activeEmbargoEvent: Boolean(raw.activeEmbargoEvent),
    retroactiveRuleChangesCount: Math.round(clamp(raw.retroactiveRuleChangesCount ?? 0, 0, 20, 0)),
    permanentInvestmentHurdleBps: Math.round(clamp(raw.permanentInvestmentHurdleBps ?? 0, 0, 400, 0)),
    settlementInstallmentsPaidUsdM: Math.round(clamp(raw.settlementInstallmentsPaidUsdM ?? 0, 0, 25000, 0)),
    lowestRetentionsAvgSeenPct: round1(clamp(raw.lowestRetentionsAvgSeenPct ?? 25, 0, 45, 25)),
    maxPaisCutLevelSeen: Math.round(clamp(raw.maxPaisCutLevelSeen ?? 0, 0, 2, 0)),
    maxPayrollCutLevelSeen: Math.round(clamp(raw.maxPayrollCutLevelSeen ?? 0, 0, 2, 0)),
    prevDomesticTaxPressurePct: Math.round(clamp(raw.prevDomesticTaxPressurePct ?? 100, 70, 130, 100)),
    litigationAlert: Boolean(raw.litigationAlert),
    lastLitigationNotice: raw.lastLitigationNotice ?? null,

    activeAlertsSummary: Array.isArray(raw.activeAlertsSummary) ? raw.activeAlertsSummary.slice(0, 6) : [],
  };
}

export interface StructuralWave4TurnInput {
  prev: StructuralWave4State;
  nextMonth: number;
  policy: PolicyDecision;
  ministerPolicy?: EconomyMinisterPolicy;
  officialFx: number;
  financialFx: number;
  fxGap: number;
  itcrm: number;
  monthlyInflation: number;
  politicalTension: number;
  credibility: number;
  countryRiskBps: number;
  cabinetCrisisActive: boolean;
  corteSupremaReclamosCount: number;
  activeRigiProjectsCount: number;
  hasRigiVacaMuertaActive: boolean;
  isEconomyMinisterRole: boolean;
}

export interface StructuralWave4TurnResult {
  nextState: StructuralWave4State;
  inflationDeltaPp: number;
  reservesDeltaUsdM: number;
  activityDeltaPts: number;
  fxGapDeltaPp: number;
  treasuryDeficitDeltaTrn: number;
  countryRiskDeltaBps: number;
  credibilityDeltaPts: number;
  workersDeltaPts: number;
  presidentialApprovalDeltaPts: number;
  socialUnrestDeltaPts: number;
  uiaDeltaPts: number;
  inflationBreakdownNotes: Array<{ label: string; value: number }>;
  reservesBreakdownNotes: Array<{ label: string; value: number }>;
  activityBreakdownNotes: Array<{ label: string; value: number }>;
}

export function evaluateStructuralWave4Turn(
  input: StructuralWave4TurnInput
): StructuralWave4TurnResult {
  const { prev } = input;
  const mp = input.ministerPolicy;

  let inflationDeltaPp = 0;
  let reservesDeltaUsdM = 0;
  let activityDeltaPts = 0;
  let fxGapDeltaPp = 0;
  let treasuryDeficitDeltaTrn = 0;
  let countryRiskDeltaBps = 0;
  let credibilityDeltaPts = 0;
  let workersDeltaPts = 0;
  let presidentialApprovalDeltaPts = 0;
  let socialUnrestDeltaPts = 0;
  let uiaDeltaPts = 0;

  const inflationBreakdownNotes: Array<{ label: string; value: number }> = [];
  const reservesBreakdownNotes: Array<{ label: string; value: number }> = [];
  const activityBreakdownNotes: Array<{ label: string; value: number }> = [];
  const activeAlertsSummary: string[] = [];

  // ==========================================================================
  // 1. BALANZA ENERGÉTICA, VACA MUERTA Y CUELLOS DE BOTELLA DE INFRAESTRUCTURA
  // ==========================================================================
  const publicWorksPct = mp?.publicWorksPct ?? 100;
  const winter = isArgentineWinterMonth(input.nextMonth);

  let nextPipelineCap = prev.capacidadEvacuacionDuctos;
  let nextMaturationTurns = prev.energyPipelineMaturationTurnsRemaining;
  let nextPipelineMatured = prev.energyPipelineMatured;
  let nextAnnualBonusUsdB = prev.energyAnnualBonusUsdB;
  let lastEnergyInfraNotice = prev.lastEnergyInfraNotice;

  if (prev.energyPipelineScheme !== 'none' && !prev.energyPipelineMatured) {
    const spec = ENERGY_PIPELINE_SPECS[prev.energyPipelineScheme];
    if (prev.energyPipelineScheme === 'sovereign-guarantees') {
      treasuryDeficitDeltaTrn += spec.fiscalGuaranteeCostTrn;
    }
    if (nextMaturationTurns > 1) {
      nextMaturationTurns -= 1;
      // Gradual pre-completion expansion of duct capacity
      nextPipelineCap = Math.min(spec.targetCapacityPct - 8, nextPipelineCap + 2);
    } else {
      // Pipeline project matures! Structural jump of +USD 4.0B..7.5B/year
      nextMaturationTurns = 0;
      nextPipelineMatured = true;
      nextPipelineCap = spec.targetCapacityPct;
      nextAnnualBonusUsdB = spec.annualExportJumpUsdB;
      lastEnergyInfraNotice = `Maduraron los ductos de Vaca Muerta (${spec.shortLabel}): capacidad al ${nextPipelineCap}% y salto estructural de +USD ${nextAnnualBonusUsdB.toFixed(1)}B/año en divisas genuinas.`;
    }
  } else if (prev.energyPipelineScheme === 'none') {
    // Without private RIGI or sovereign guarantees, cutting public works keeps ducts physically bottlenecked
    if (publicWorksPct < 35 && !input.hasRigiVacaMuertaActive) {
      nextPipelineCap = Math.max(46, nextPipelineCap - 1);
    } else if (publicWorksPct >= 95 || input.hasRigiVacaMuertaActive) {
      nextPipelineCap = Math.min(72, nextPipelineCap + 1);
    }
  }

  const physicalExportCapActive = nextPipelineCap < 72 && !nextPipelineMatured;
  let winterLngDrainUsdM = 0;
  if (winter && physicalExportCapActive) {
    winterLngDrainUsdM = Math.round(clamp((75 - nextPipelineCap) * 10 + 160, 180, 420, 260));
    // Apply full reserve drain when Minister cuts public works or operates Minister mode without pipeline expansion
    const applyWinterReserveHit =
      input.isEconomyMinisterRole || publicWorksPct < 55 || prev.energyPipelineScheme !== 'none';
    if (applyWinterReserveHit) {
      reservesDeltaUsdM -= winterLngDrainUsdM;
      reservesBreakdownNotes.push({
        label: `Importación invernal GNL (Ductos Vaca Muerta al ${nextPipelineCap}%)`,
        value: -winterLngDrainUsdM,
      });
    }
  }

  // Monthly FX inflow once duct infrastructure matures (+USD 4.0B..7.5B/year => +333..+625 USD M/month)
  if (nextPipelineMatured && nextAnnualBonusUsdB > 0) {
    const monthlyEnergyJumpUsdM = Math.round((nextAnnualBonusUsdB * 1000) / 12);
    reservesDeltaUsdM += monthlyEnergyJumpUsdM;
    activityDeltaPts += 0.25;
    reservesBreakdownNotes.push({
      label: `Exportación Vaca Muerta (${nextPipelineCap}% ductos · +USD ${nextAnnualBonusUsdB.toFixed(1)}B/año)`,
      value: monthlyEnergyJumpUsdM,
    });
    activityBreakdownNotes.push({
      label: `Expansión energética Vaca Muerta (+USD ${nextAnnualBonusUsdB.toFixed(1)}B/año)`,
      value: 0.25,
    });
  }

  // Compute annualized energy balance (USD B/year)
  const baseEnergyBalanceUsdB =
    2.2 +
    (nextPipelineCap - 54) * 0.055 +
    (input.hasRigiVacaMuertaActive ? 0.9 : 0) +
    (nextPipelineMatured ? nextAnnualBonusUsdB : 0) -
    (winterLngDrainUsdM > 0 ? (winterLngDrainUsdM * 3) / 1000 : 0);
  const nextBalanzaEnergeticaAnual = round1(clamp(baseEnergyBalanceUsdB, -2.5, 16.0, prev.balanzaEnergeticaAnual));
  const energyBottleneckAlert =
    (physicalExportCapActive && publicWorksPct < 35) || winterLngDrainUsdM > 0;

  if (energyBottleneckAlert) {
    activeAlertsSummary.push(
      winterLngDrainUsdM > 0
        ? `Cuello de botella Vaca Muerta (${nextPipelineCap}% ductos): importación invernal de GNL (-USD ${winterLngDrainUsdM}M).`
        : `Ductos Vaca Muerta topados (${nextPipelineCap}%): recorte de obra pública sin RIGI frena exportaciones energéticas.`
    );
  }

  // ==========================================================================
  // 2. APERTURA COMERCIAL ASIMÉTRICA: INSUMOS/CAPITAL VS. BIENES FINALES
  // ==========================================================================
  const tariffsInputsPct = Math.round(
    clamp(mp?.tariffsInputsCapitalPct ?? prev.tariffsInputsCapitalPct, 0, 30, prev.tariffsInputsCapitalPct)
  );
  const tariffsFinalPct = Math.round(
    clamp(mp?.tariffsFinalGoodsPct ?? prev.tariffsFinalGoodsPct, 0, 35, prev.tariffsFinalGoodsPct)
  );

  let industrialProductivityBonusPts = 0;
  let finalGoodsImportSurgeUsdM = 0;
  let nextSmeClosures = prev.smeClosuresIndex;
  let nextUrbanUnemploymentDeltaPp = prev.urbanUnemploymentDeltaPp;

  // Channel A: Inputs, Machinery & Fertilizers (cutting below 10% lowers costs & lifts productivity safely)
  if (tariffsInputsPct < 10) {
    const cutDepth = 10 - tariffsInputsPct; // 1..10
    const inputCpiRelief = -round2(clamp(cutDepth * 0.024, 0.04, 0.25, 0.1));
    industrialProductivityBonusPts = round2(clamp(cutDepth * 0.048, 0.08, 0.48, 0.2));
    inflationDeltaPp += inputCpiRelief;
    activityDeltaPts += industrialProductivityBonusPts;
    uiaDeltaPts += Math.min(4, Math.ceil(cutDepth * 0.35));
    // Modest tariff revenue reduction
    treasuryDeficitDeltaTrn += round2(cutDepth * 0.006);
    inflationBreakdownNotes.push({
      label: `Baja aranceles insumos/maquinaria (${tariffsInputsPct}%)`,
      value: inputCpiRelief,
    });
    activityBreakdownNotes.push({
      label: `Productividad industrial por insumos/capital (${tariffsInputsPct}%)`,
      value: industrialProductivityBonusPts,
    });
  } else if (tariffsInputsPct > 18) {
    // High tariffs on industrial inputs raise local cost & hurt productivity
    const hike = tariffsInputsPct - 18;
    const costPush = round2(clamp(hike * 0.022, 0.05, 0.26, 0.1));
    industrialProductivityBonusPts = -round2(clamp(hike * 0.03, 0.06, 0.35, 0.12));
    inflationDeltaPp += costPush;
    activityDeltaPts += industrialProductivityBonusPts;
    inflationBreakdownNotes.push({
      label: `Sobrecosto arancelario insumos industriales (${tariffsInputsPct}%)`,
      value: costPush,
    });
  }

  // Channel B: Final Consumer Goods (Textiles, Electronics, Auto, Food)
  // Cutting tariffs below 14% OR combining appreciated ITCRM (< 90) with open final goods (< 18%)
  const finalGoodsCutDepth = Math.max(0, 15 - tariffsFinalPct);
  const appreciationExposure =
    input.itcrm < 90 && tariffsFinalPct < 18 ? (90 - input.itcrm) * 0.45 : 0;
  const rawFinalOpennessPressure = finalGoodsCutDepth + appreciationExposure;

  if (rawFinalOpennessPressure > 0.5) {
    // Cushion from cheap inputs mitigates SME destruction partially
    const inputCushionFactor = tariffsInputsPct <= 6 ? 0.72 : tariffsInputsPct <= 10 ? 0.85 : 1.0;
    const finalDisinflationPp = -round2(clamp(rawFinalOpennessPressure * 0.028, 0.08, 0.45, 0.18));
    finalGoodsImportSurgeUsdM = Math.round(
      clamp(rawFinalOpennessPressure * 24, 65, 420, 140)
    );
    const smeShock = Math.round(clamp(rawFinalOpennessPressure * 2.1 * inputCushionFactor, 2, 16, 5));
    const unempStep = round2(clamp(rawFinalOpennessPressure * 0.045 * inputCushionFactor, 0.06, 0.55, 0.14));
    const indActDrag = -round2(clamp(rawFinalOpennessPressure * 0.035 * inputCushionFactor, 0.08, 0.52, 0.16));

    inflationDeltaPp += finalDisinflationPp;
    reservesDeltaUsdM -= Math.round(finalGoodsImportSurgeUsdM * 0.55);
    activityDeltaPts += indActDrag;
    nextSmeClosures = Math.round(clamp(prev.smeClosuresIndex + smeShock, 5, 100, prev.smeClosuresIndex));
    nextUrbanUnemploymentDeltaPp = round2(
      clamp(prev.urbanUnemploymentDeltaPp + unempStep, -1.0, 4.5, prev.urbanUnemploymentDeltaPp)
    );
    socialUnrestDeltaPts += Math.min(7, Math.max(1, Math.round(smeShock * 0.42)));
    workersDeltaPts -= Math.min(5, Math.max(1, Math.round(smeShock * 0.3)));
    uiaDeltaPts -= Math.min(9, Math.max(2, Math.round(smeShock * 0.55)));
    treasuryDeficitDeltaTrn += round2(finalGoodsCutDepth * 0.008);

    inflationBreakdownNotes.push({
      label: `Apertura bienes finales consumo (${tariffsFinalPct}% · ITCRM ${input.itcrm.toFixed(0)})`,
      value: finalDisinflationPp,
    });
    reservesBreakdownNotes.push({
      label: `Importación bienes finales (Textil/Electr./Auto)`,
      value: -Math.round(finalGoodsImportSurgeUsdM * 0.55),
    });
    activityBreakdownNotes.push({
      label: `Cierres PyME industriales por apertura final (UIA/CGT)`,
      value: indActDrag,
    });
  } else {
    nextSmeClosures = Math.round(Math.max(10, prev.smeClosuresIndex - 3));
    nextUrbanUnemploymentDeltaPp = round2(Math.max(0, prev.urbanUnemploymentDeltaPp - 0.12));
  }

  const asymmetricTradeAlert = nextSmeClosures >= 36 || finalGoodsImportSurgeUsdM >= 180;
  if (asymmetricTradeAlert) {
    activeAlertsSummary.push(
      `Apertura bienes finales (${tariffsFinalPct}%): cierres PyME ${nextSmeClosures}/100, +${nextUrbanUnemploymentDeltaPp.toFixed(1)} pp desempleo urbano y tensión UIA/CGT.`
    );
  }

  // ==========================================================================
  // 3. DÓLAR CRIPTO (USDT 24/7), TERMÓMETRO DE FIN DE SEMANA Y REGULACIÓN CNV
  // ==========================================================================
  const cnvMode: CnvCryptoRegulationMode =
    input.policy.cnvCryptoTightening ?? prev.cnvCryptoTightening ?? 'libre';

  // Weekend 24/7 early reaction to political noise, cabinet crisis, or judicial/Supreme Court/CIADI stress
  let weekendNoisePct = 0.8;
  const noiseReasons: string[] = [];
  if (input.cabinetCrisisActive) {
    weekendNoisePct += 3.8;
    noiseReasons.push('ruido de gabinete');
  }
  if (input.politicalTension >= 62) {
    weekendNoisePct += round1((input.politicalTension - 58) * 0.11);
    noiseReasons.push('tensión política');
  }
  if (input.corteSupremaReclamosCount >= 2 || prev.activeEmbargoEvent || prev.embargoRiskPct >= 55) {
    weekendNoisePct += 2.2;
    noiseReasons.push('fallos judiciales/CIADI');
  }
  if (input.credibility >= 70 && input.fxGap < 12 && !input.cabinetCrisisActive) {
    weekendNoisePct = 0.4;
  }
  weekendNoisePct = round1(clamp(weekendNoisePct, 0.3, 18.0, 1.2));

  // CNV tightening suppresses regulated financial FX gap slightly in the short run
  // BUT widens the pure parallel USDT-vs-MEP spread and drives export under-invoicing / import over-invoicing
  let cnvSpreadAddonPct = 0;
  let tradeMisInvoicingDrainUsdM = 0;
  if (cnvMode === 'parking-cnv') {
    cnvSpreadAddonPct = 4.2;
    fxGapDeltaPp -= 0.7;
    tradeMisInvoicingDrainUsdM = Math.round(clamp(95 + weekendNoisePct * 8, 85, 210, 110));
    reservesDeltaUsdM -= tradeMisInvoicingDrainUsdM;
    reservesBreakdownNotes.push({
      label: `Subfacturación expo / sobrefacturación impo (Parking CNV · brecha USDT)`,
      value: -tradeMisInvoicingDrainUsdM,
    });
  } else if (cnvMode === 'restriccion-rampas') {
    cnvSpreadAddonPct = 9.8;
    fxGapDeltaPp -= 1.4;
    credibilityDeltaPts -= 2;
    tradeMisInvoicingDrainUsdM = Math.round(clamp(185 + weekendNoisePct * 14, 175, 360, 220));
    reservesDeltaUsdM -= tradeMisInvoicingDrainUsdM;
    reservesBreakdownNotes.push({
      label: `Fuga comercial por restricción CNV/Cripto (brecha paralelo puro)`,
      value: -tradeMisInvoicingDrainUsdM,
    });
  }

  const nextSpreadVsMep = round1(clamp(weekendNoisePct + cnvSpreadAddonPct, 0.4, 38.0, 1.5));
  const nextDolarCriptoUsdtFx = Math.round(input.financialFx * (1 + nextSpreadVsMep / 100));
  const nextCryptoGapVsOfficial = round1(
    clamp(((nextDolarCriptoUsdtFx / Math.max(100, input.officialFx)) - 1) * 100, 0, 320, input.fxGap + 2)
  );
  const weekendNoiseDriver =
    noiseReasons.length > 0
      ? `Anticipó ${noiseReasons.join(' + ')} (+${weekendNoisePct.toFixed(1)}%)`
      : cnvMode !== 'libre'
        ? `Brecha paralela por trabas CNV (+${cnvSpreadAddonPct.toFixed(1)}%)`
        : 'Sin sobresaltos 24/7';

  const cryptoAlert = nextSpreadVsMep >= 6.5 || weekendNoisePct >= 4.0 || tradeMisInvoicingDrainUsdM >= 150;
  if (cryptoAlert) {
    activeAlertsSummary.push(
      tradeMisInvoicingDrainUsdM >= 150
        ? `Dólar Cripto USDT $${nextDolarCriptoUsdtFx} (+${nextSpreadVsMep.toFixed(1)}% vs MEP): trabas CNV incentivan sub/sobrefacturación (-USD ${tradeMisInvoicingDrainUsdM}M).`
        : `Termómetro USDT 24/7 en $${nextDolarCriptoUsdtFx} (+${weekendNoisePct.toFixed(1)}%): ${weekendNoiseDriver}.`
    );
  }

  // ==========================================================================
  // 4. OBRAS SOCIALES SINDICALES, MEDICINA PREPAGA Y PODER GREMIAL
  // ==========================================================================
  const prepagaMode: PrepagaPricingMode =
    mp?.prepagaPricingMode ?? prev.prepagaPricingMode ?? 'acuerdo-ipc';
  let nextUnionWarChest = prev.unionWarChestPct;
  let nextPrepagaLag = prev.prepagaPriceLagPct;
  let nextHealthSolvency = prev.privateHealthSystemSolvencyPct;
  let lastPrepagaCoreIpcJumpPp = 0;

  // Deregulated Obras Sociales structurally erodes opposition union financial war chest each turn
  if (prev.obrasSocialesDeregulated) {
    nextUnionWarChest = Math.max(48, prev.unionWarChestPct - 6);
    if (nextUnionWarChest <= 75) {
      // Weakened union financial apparatus gradually dampens chronic strike capacity
      socialUnrestDeltaPts -= 2;
    }
  } else {
    nextUnionWarChest = Math.min(100, prev.unionWarChestPct + 1);
  }

  if (prepagaMode === 'libre') {
    if (prev.prepagaPriceLagPct > 2) {
      // Catch-up jump in core CPI and middle-class backlash, while recomposing private healthcare solvency
      const releasedLag = Math.min(prev.prepagaPriceLagPct, 14);
      lastPrepagaCoreIpcJumpPp = round2(clamp(releasedLag * 0.055, 0.25, 0.95, 0.55));
      nextPrepagaLag = round1(Math.max(0, prev.prepagaPriceLagPct - releasedLag));
      nextHealthSolvency = Math.min(96, prev.privateHealthSystemSolvencyPct + 12);
      inflationDeltaPp += lastPrepagaCoreIpcJumpPp;
      presidentialApprovalDeltaPts -= releasedLag >= 8 ? 4 : 2;
      socialUnrestDeltaPts += releasedLag >= 8 ? 3 : 1;
      inflationBreakdownNotes.push({
        label: `Liberación prepagas y medicamentos (recomposición atraso)`,
        value: lastPrepagaCoreIpcJumpPp,
      });
    } else {
      nextHealthSolvency = Math.min(96, prev.privateHealthSystemSolvencyPct + 3);
    }
  } else if (prepagaMode === 'pisadas-decreto') {
    // Decree freeze holds CPI down temporarily at the cost of lag buildup, defunding & medical shortages
    const cpiSuppression = -0.32;
    lastPrepagaCoreIpcJumpPp = cpiSuppression;
    inflationDeltaPp += cpiSuppression;
    nextPrepagaLag = round1(Math.min(55, prev.prepagaPriceLagPct + Math.max(3.5, input.monthlyInflation * 0.85)));
    nextHealthSolvency = Math.max(22, prev.privateHealthSystemSolvencyPct - 9);
    inflationBreakdownNotes.push({
      label: `Prepagas y medicamentos pisados por decreto (atraso ${nextPrepagaLag.toFixed(0)}%)`,
      value: cpiSuppression,
    });
    if (nextHealthSolvency <= 48) {
      presidentialApprovalDeltaPts -= 3;
      socialUnrestDeltaPts += 3;
      activityDeltaPts -= 0.15;
    }
  } else {
    // 'acuerdo-ipc': steady trajectory without sharp jumps or shortages
    nextPrepagaLag = round1(Math.max(0, prev.prepagaPriceLagPct - 2.0));
    nextHealthSolvency = Math.round(clamp(prev.privateHealthSystemSolvencyPct + 2, 40, 88, prev.privateHealthSystemSolvencyPct));
  }

  const medicalShortageAlert = nextHealthSolvency <= 48;
  const healthUnionAlert = medicalShortageAlert || lastPrepagaCoreIpcJumpPp >= 0.45;
  if (medicalShortageAlert) {
    activeAlertsSummary.push(
      `Desfinanciamiento salud privada (${nextHealthSolvency}%): escasez de insumos médicos por prepagas pisadas.`
    );
  }

  // ==========================================================================
  // 5. LITIGIOS INTERNACIONALES (CIADI / NY-LONDRES) E ÍNDICE DE SEGURIDAD JURÍDICA
  // ==========================================================================
  const litStrategy: InternationalLitigationStrategy =
    mp?.litigationStrategy ?? prev.litigationStrategy ?? 'litigar-dilatar';
  let nextContingentUsdB = prev.pasivosContingentesUsdB;
  let nextLegalCertainty = prev.seguridadJuridica;
  let nextEmbargoRiskPct = prev.embargoRiskPct;
  let activeEmbargoEvent = false;
  let nextRetroCount = prev.retroactiveRuleChangesCount;
  let nextHurdleBps = prev.permanentInvestmentHurdleBps;
  let nextSettlementsPaidUsdM = prev.settlementInstallmentsPaidUsdM;
  let lastLitigationNotice = prev.lastLitigationNotice;

  // Detect retroactive rule changes (hiking retentions after lowering them, reversing PAÍS/cheque cuts, or taxing active RIGI)
  const currRetAvg = mp?.agroRetentionsPct ?? prev.lowestRetentionsAvgSeenPct;
  const currPaisCut = mp?.paisTaxCutLevel ?? prev.maxPaisCutLevelSeen;
  const currPayrollCut = mp?.payrollChequeCutLevel ?? prev.maxPayrollCutLevelSeen;
  const currDomTax = mp?.domesticTaxPressurePct ?? prev.prevDomesticTaxPressurePct;

  const reversedRetentions = input.isEconomyMinisterRole && currRetAvg > prev.lowestRetentionsAvgSeenPct + 2.5;
  const reversedDistortiveTaxCut =
    input.isEconomyMinisterRole &&
    (currPaisCut < prev.maxPaisCutLevelSeen || currPayrollCut < prev.maxPayrollCutLevelSeen);
  const brokeRigiTaxStability =
    input.isEconomyMinisterRole &&
    input.activeRigiProjectsCount > 0 &&
    currDomTax > prev.prevDomesticTaxPressurePct + 6;

  if (reversedRetentions || reversedDistortiveTaxCut || brokeRigiTaxStability) {
    const violations =
      (reversedRetentions ? 1 : 0) +
      (reversedDistortiveTaxCut ? 1 : 0) +
      (brokeRigiTaxStability ? 1 : 0);
    const legalPenalty = 8 * violations;
    const hurdleAdd = 30 * violations;
    nextRetroCount += violations;
    nextLegalCertainty = Math.max(8, nextLegalCertainty - legalPenalty);
    nextHurdleBps = Math.min(360, nextHurdleBps + hurdleAdd);
    credibilityDeltaPts -= 2 * violations;
    countryRiskDeltaBps += hurdleAdd;
    const reasonParts: string[] = [];
    if (reversedRetentions) reasonParts.push('suba retroactiva de retenciones');
    if (reversedDistortiveTaxCut) reasonParts.push('reversión de rebaja impositiva');
    if (brokeRigiTaxStability) reasonParts.push('alteración de estabilidad tributaria RIGI');
    lastLitigationNotice = `Cambio retroactivo de reglas (${reasonParts.join(', ')}): Seguridad Jurídica -${legalPenalty} pts y sobretasa permanente +${hurdleAdd} pb a nuevas inversiones.`;
  }

  const nextLowestRet = Math.min(prev.lowestRetentionsAvgSeenPct, currRetAvg);
  const nextMaxPaisCut = Math.max(prev.maxPaisCutLevelSeen, currPaisCut);
  const nextMaxPayrollCut = Math.max(prev.maxPayrollCutLevelSeen, currPayrollCut);

  // Litigation strategy consequences
  if (litStrategy === 'negociar-quita' && nextContingentUsdB > 0.5) {
    const installmentUsdM = Math.round(clamp(160 + nextContingentUsdB * 4.5, 140, 260, 190));
    const principalReducedUsdB = round1(Math.min(nextContingentUsdB, 0.8)); // haircut multiplier
    reservesDeltaUsdM -= installmentUsdM;
    nextSettlementsPaidUsdM += installmentUsdM;
    nextContingentUsdB = round1(Math.max(0, nextContingentUsdB - principalReducedUsdB));
    nextEmbargoRiskPct = Math.max(5, nextEmbargoRiskPct - 11);
    nextLegalCertainty = Math.min(98, nextLegalCertainty + 3);
    countryRiskDeltaBps -= 30;
    credibilityDeltaPts += 1;
    reservesBreakdownNotes.push({
      label: `Cuota acuerdo escalonado CIADI/NY (-USD ${principalReducedUsdB.toFixed(1)}B pasivo)`,
      value: -installmentUsdM,
    });
  } else if (nextContingentUsdB > 1.0 && (input.isEconomyMinisterRole || mp?.litigationStrategy === 'litigar-dilatar')) {
    // 'litigar-dilatar': saves USD cash today, accrues judicial interest & embargo risk
    nextContingentUsdB = round1(Math.min(38.0, nextContingentUsdB + 0.15));
    nextEmbargoRiskPct = Math.min(95, nextEmbargoRiskPct + 5);
    countryRiskDeltaBps += 18;
    if (nextEmbargoRiskPct >= 68) {
      activeEmbargoEvent = true;
      const embargoHitBps = 65;
      countryRiskDeltaBps += embargoHitBps;
      credibilityDeltaPts -= 2;
      nextLegalCertainty = Math.max(10, nextLegalCertainty - 3);
      nextEmbargoRiskPct = 52; // post-incident legal stay
      lastLitigationNotice = `Orden de embargo preventivo en Tribunales NY/CIADI por dilatar sentencias: +${embargoHitBps} pb en Riesgo País y encarecimiento del financiamiento externo.`;
    }
  }

  // Ongoing permanent investment hurdle drag from retroactive rule breaks
  if (nextHurdleBps > 0) {
    countryRiskDeltaBps += Math.round(nextHurdleBps * 0.18);
    activityDeltaPts -= round2(Math.min(0.35, nextHurdleBps * 0.0012));
  }

  const litigationAlert =
    activeEmbargoEvent || nextEmbargoRiskPct >= 55 || nextLegalCertainty <= 42 || nextHurdleBps >= 60;
  if (litigationAlert) {
    activeAlertsSummary.push(
      activeEmbargoEvent
        ? `Embargo externo CIADI/NY activo: pasivos contingentes USD ${nextContingentUsdB.toFixed(1)}B y Seguridad Jurídica ${nextLegalCertainty}/100.`
        : `Litigios CIADI/NY (USD ${nextContingentUsdB.toFixed(1)}B): riesgo embargo ${nextEmbargoRiskPct}% · Seg. Jurídica ${nextLegalCertainty}/100.`
    );
  }

  return {
    nextState: {
      balanzaEnergeticaAnual: nextBalanzaEnergeticaAnual,
      capacidadEvacuacionDuctos: nextPipelineCap,
      energyPipelineScheme: prev.energyPipelineScheme,
      energyPipelineMaturationTurnsRemaining: nextMaturationTurns,
      energyPipelineMatured: nextPipelineMatured,
      energyAnnualBonusUsdB: nextAnnualBonusUsdB,
      winterLngImportActive: winter,
      winterLngImportDrainUsdM: winterLngDrainUsdM,
      physicalExportCapActive,
      energyBottleneckAlert,
      lastEnergyInfraNotice,

      tariffsInputsCapitalPct: tariffsInputsPct,
      tariffsFinalGoodsPct: tariffsFinalPct,
      industrialProductivityBonusPts,
      finalGoodsImportSurgeUsdM,
      smeClosuresIndex: nextSmeClosures,
      urbanUnemploymentDeltaPp: nextUrbanUnemploymentDeltaPp,
      asymmetricTradeAlert,

      dolarCriptoUsdtFx: nextDolarCriptoUsdtFx,
      cryptoGapVsOfficialPct: nextCryptoGapVsOfficial,
      cryptoSpreadVsMepPct: nextSpreadVsMep,
      weekendNoiseDeltaPct: weekendNoisePct,
      weekendNoiseDriver,
      cnvCryptoTightening: cnvMode,
      tradeMisInvoicingDrainUsdM,
      cryptoAlert,

      obrasSocialesDeregulated: prev.obrasSocialesDeregulated,
      unionWarChestPct: nextUnionWarChest,
      prepagaPricingMode: prepagaMode,
      prepagaPriceLagPct: nextPrepagaLag,
      privateHealthSystemSolvencyPct: nextHealthSolvency,
      medicalShortageAlert,
      lastPrepagaCoreIpcJumpPp,
      healthUnionAlert,
      lastHealthUnionNotice: prev.lastHealthUnionNotice,

      pasivosContingentesUsdB: nextContingentUsdB,
      seguridadJuridica: nextLegalCertainty,
      litigationStrategy: litStrategy,
      embargoRiskPct: nextEmbargoRiskPct,
      activeEmbargoEvent,
      retroactiveRuleChangesCount: nextRetroCount,
      permanentInvestmentHurdleBps: nextHurdleBps,
      settlementInstallmentsPaidUsdM: nextSettlementsPaidUsdM,
      lowestRetentionsAvgSeenPct: nextLowestRet,
      maxPaisCutLevelSeen: nextMaxPaisCut,
      maxPayrollCutLevelSeen: nextMaxPayrollCut,
      prevDomesticTaxPressurePct: currDomTax,
      litigationAlert,
      lastLitigationNotice,

      activeAlertsSummary,
    },
    inflationDeltaPp: round2(inflationDeltaPp),
    reservesDeltaUsdM: Math.round(reservesDeltaUsdM),
    activityDeltaPts: round2(activityDeltaPts),
    fxGapDeltaPp: round2(fxGapDeltaPp),
    treasuryDeficitDeltaTrn: round2(treasuryDeficitDeltaTrn),
    countryRiskDeltaBps: Math.round(countryRiskDeltaBps),
    credibilityDeltaPts: Math.round(credibilityDeltaPts),
    workersDeltaPts: Math.round(workersDeltaPts),
    presidentialApprovalDeltaPts: Math.round(presidentialApprovalDeltaPts),
    socialUnrestDeltaPts: Math.round(socialUnrestDeltaPts),
    uiaDeltaPts: Math.round(uiaDeltaPts),
    inflationBreakdownNotes,
    reservesBreakdownNotes,
    activityBreakdownNotes,
  };
}

/**
 * Minister action (Comercio/Agro & Hacienda): unlock Vaca Muerta pipeline expansion
 * via Sovereign Guarantees (14m, +USD 4.8B/yr) or RIGI Energy Infrastructure (12m, +USD 6.8B/yr).
 */
export function launchEnergyPipelineScheme(
  snapshot: MacroSnapshot,
  scheme: Exclude<EnergyPipelineScheme, 'none'>
): { updatedSnapshot: MacroSnapshot; executed: boolean; notice: string } {
  const prev = normalizeStructuralWave4State(snapshot.structuralWave4, snapshot);
  const spec = ENERGY_PIPELINE_SPECS[scheme];

  if (prev.energyPipelineMatured) {
    return {
      updatedSnapshot: snapshot,
      executed: false,
      notice: 'La ampliación de oleoductos y gasoductos de Vaca Muerta ya se encuentra operativa.',
    };
  }
  if (prev.energyPipelineScheme === scheme && prev.energyPipelineMaturationTurnsRemaining > 0) {
    return {
      updatedSnapshot: snapshot,
      executed: false,
      notice: `${spec.shortLabel} ya está en obra (${prev.energyPipelineMaturationTurnsRemaining} turnos para madurar).`,
    };
  }
  if (prev.seguridadJuridica < spec.minLegalCertainty) {
    const notice = `${spec.shortLabel} bloqueado: requiere Índice de Seguridad Jurídica ≥ ${spec.minLegalCertainty} (actual: ${prev.seguridadJuridica}/100). Negociá litigios CIADI o evitá cambios retroactivos.`;
    return {
      updatedSnapshot: {
        ...snapshot,
        structuralWave4: { ...prev, lastEnergyInfraNotice: notice },
      },
      executed: false,
      notice,
    };
  }

  const notice = `${spec.label} habilitado: obra de evacuación en marcha (${spec.maturationTurns} meses de maduración) para llevar ductos al ${spec.targetCapacityPct}% y sumar +USD ${spec.annualExportJumpUsdB.toFixed(1)}B/año en divisas genuinas.`;
  const nextW4: StructuralWave4State = {
    ...prev,
    energyPipelineScheme: scheme,
    energyPipelineMaturationTurnsRemaining: spec.maturationTurns,
    energyPipelineMatured: false,
    capacidadEvacuacionDuctos: Math.min(spec.targetCapacityPct - 10, prev.capacidadEvacuacionDuctos + 4),
    lastEnergyInfraNotice: notice,
  };

  return {
    executed: true,
    notice,
    updatedSnapshot: {
      ...snapshot,
      credibility: Math.round(clamp(snapshot.credibility + 2, 0, 100, snapshot.credibility)),
      capitalMarkets: snapshot.capitalMarkets
        ? {
            ...snapshot.capitalMarkets,
            countryRiskBps: Math.round(
              clamp(snapshot.capitalMarkets.countryRiskBps - 20, 220, 4800, snapshot.capitalMarkets.countryRiskBps)
            ),
          }
        : snapshot.capitalMarkets,
      structuralWave4: nextW4,
      capacidadEvacuacionDuctos: nextW4.capacidadEvacuacionDuctos,
    },
  };
}

/**
 * Minister action (Leyes y Federalismo / Hacienda): Deregulate Obras Sociales via
 * Superintendencia de Servicios de Salud (direct free choice to prepagas without union intermediation).
 * Weakens opposition union financial power structurally, but triggers immediate CGT general unrest.
 */
export function enactObrasSocialesDeregulation(
  snapshot: MacroSnapshot
): { updatedSnapshot: MacroSnapshot; executed: boolean; notice: string } {
  const prev = normalizeStructuralWave4State(snapshot.structuralWave4, snapshot);
  if (prev.obrasSocialesDeregulated) {
    return {
      updatedSnapshot: snapshot,
      executed: false,
      notice: 'La desregulación de Obras Sociales (Superintendencia de Servicios de Salud) ya está vigente.',
    };
  }

  const notice =
    'Desregulación de Obras Sociales promulgada (Superintendencia de Servicios de Salud): libre elección directa hacia prepagas sin intermediación sindical. Caja gremial debilitada (-16% inicial), conflicto CGT inmediato (+12% conflictividad).';
  const nextW4: StructuralWave4State = {
    ...prev,
    obrasSocialesDeregulated: true,
    unionWarChestPct: Math.max(50, prev.unionWarChestPct - 16),
    healthUnionAlert: true,
    lastHealthUnionNotice: notice,
  };

  return {
    executed: true,
    notice,
    updatedSnapshot: {
      ...snapshot,
      politicalTension: Math.round(clamp(snapshot.politicalTension + 6, 0, 100, snapshot.politicalTension)),
      credibility: Math.round(clamp(snapshot.credibility + 2, 0, 100, snapshot.credibility)),
      ministerModeState: snapshot.ministerModeState
        ? {
            ...snapshot.ministerModeState,
            socialUnrestPct: Math.round(
              clamp(snapshot.ministerModeState.socialUnrestPct + 12, 0, 100, snapshot.ministerModeState.socialUnrestPct)
            ),
            lastLegislativeNotice: notice,
          }
        : snapshot.ministerModeState,
      structuralWave4: nextW4,
    },
  };
}

/**
 * Minister action (Deuda y Externas): Close an immediate staggered settlement with haircut
 * on CIADI / NY-London international litigation (-USD 350M today, cuts contingent stock by USD 2.5B,
 * avoids embargoes, -45 bps Country Risk, +7 Legal Certainty).
 */
export function negotiateCiadiSettlementTranche(
  snapshot: MacroSnapshot
): { updatedSnapshot: MacroSnapshot; executed: boolean; notice: string } {
  const prev = normalizeStructuralWave4State(snapshot.structuralWave4, snapshot);
  if (prev.pasivosContingentesUsdB <= 0.5) {
    return {
      updatedSnapshot: snapshot,
      executed: false,
      notice: 'No quedan litigios internacionales CIADI/NY-Londres significativos por acordar.',
    };
  }

  const cashOutlayUsdM = 350;
  const principalCutUsdB = round1(Math.min(prev.pasivosContingentesUsdB, 2.5));
  const nextContingentUsdB = round1(Math.max(0, prev.pasivosContingentesUsdB - principalCutUsdB));
  const nextLegalCertainty = Math.min(98, prev.seguridadJuridica + 7);
  const nextEmbargoRisk = Math.max(4, prev.embargoRiskPct - 22);

  const notice = `Acuerdo escalonado con quita cerrado en CIADI/NY: desembolso USD ${cashOutlayUsdM}M, pasivos contingentes reducidos en -USD ${principalCutUsdB.toFixed(1)}B (quedan USD ${nextContingentUsdB.toFixed(1)}B), -45 pb Riesgo País y Seguridad Jurídica en ${nextLegalCertainty}/100.`;

  const nextW4: StructuralWave4State = {
    ...prev,
    pasivosContingentesUsdB: nextContingentUsdB,
    seguridadJuridica: nextLegalCertainty,
    litigationStrategy: 'negociar-quita',
    embargoRiskPct: nextEmbargoRisk,
    activeEmbargoEvent: false,
    settlementInstallmentsPaidUsdM: prev.settlementInstallmentsPaidUsdM + cashOutlayUsdM,
    litigationAlert: nextEmbargoRisk >= 55,
    lastLitigationNotice: notice,
  };

  return {
    executed: true,
    notice,
    updatedSnapshot: {
      ...snapshot,
      netReservesUsdM: Math.round(
        clamp(snapshot.netReservesUsdM - cashOutlayUsdM, -25000, 120000, snapshot.netReservesUsdM)
      ),
      credibility: Math.round(clamp(snapshot.credibility + 3, 0, 100, snapshot.credibility)),
      capitalMarkets: snapshot.capitalMarkets
        ? {
            ...snapshot.capitalMarkets,
            countryRiskBps: Math.round(
              clamp(snapshot.capitalMarkets.countryRiskBps - 45, 220, 4800, snapshot.capitalMarkets.countryRiskBps)
            ),
          }
        : snapshot.capitalMarkets,
      structuralWave4: nextW4,
      seguridadJuridica: nextLegalCertainty,
    },
  };
}
