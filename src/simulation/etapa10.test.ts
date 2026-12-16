import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computeAiBcraPolicy,
  createDefaultEconomyMinisterPolicy,
  createInitialMinisterModeState,
  evaluateEconomyMinisterTurn,
  normalizeEconomyMinisterPolicy,
} from '../engine/aiCounterpart';
import {
  applyCongressSeatShift,
  approveRigiSectorProject,
  computeWeightedRetentionsPct,
  enactDeregulationPackage,
  executeDualBondVoluntarySwap,
  executeTreasuryFxPurchaseWithSurplus,
  issueNyLawInternationalBond,
  launchExportIncentiveWindow,
  launchTaxMoratoria,
  proposeQuarterlyJointBcraPact,
  signRegionalFiscalPact,
  submitMinisterLawWithTrack,
  toggleBudgetReconduction,
} from '../engine/etapa10MinisterEngine';
import { calculateBaseTurn, sanitizeSnapshot } from '../engine/macroEngine';
import { SCENARIOS } from './scenarios';
import type { AiBcraProfileId, MacroSnapshot, PolicyDecision } from './types';

function makeMinisterSession(aiBcraProfile: AiBcraProfileId = 'gradualista-coordinado') {
  const cfg = SCENARIOS['estabilizacion-fragil'];
  const initialSnapshot = sanitizeSnapshot({
    ...cfg.initialState,
    playerRole: 'economy-minister',
    ministerModeState: createInitialMinisterModeState(aiBcraProfile, cfg.initialState),
  });
  const initialPolicy: PolicyDecision = {
    ...cfg.initialPolicy,
    ministerPolicy: createDefaultEconomyMinisterPolicy(),
    statement: '',
  };
  return {
    initialSnapshot,
    initialPolicy,
    shock: cfg.initialShock,
    context: {
      trailingMonthlyInflations: [...cfg.trailingMonthlyInflations],
      unsterilizedLagQueueTrn: [0, 0],
      activeRofexContracts: [] as [],
      activeAgreement: null,
    },
  };
}

function advanceTurns(
  startSnap: MacroSnapshot,
  policy: PolicyDecision,
  count: number,
  shock = SCENARIOS['estabilizacion-fragil'].initialShock,
  trailing = [...SCENARIOS['estabilizacion-fragil'].trailingMonthlyInflations]
): MacroSnapshot {
  let snap = startSnap;
  let trailingInflations = [...trailing];
  let lagQueue = [0, 0];
  for (let i = 0; i < count; i += 1) {
    const res = calculateBaseTurn(snap, policy, shock, {
      trailingMonthlyInflations: trailingInflations,
      unsterilizedLagQueueTrn: lagQueue,
      activeRofexContracts: [],
      activeAgreement: null,
    });
    snap = res.nextBaseSnapshot;
    trailingInflations = res.updatedTrailingInflations;
    lagQueue = res.nextUnsterilizedLagQueueTrn;
  }
  return snap;
}

test('Etapa 10 — Retenciones diferenciadas, Ventana Exportadora (60d), Moratorias ARCA y recorte secuencial de impuestos distorsivos', () => {
  const session = makeMinisterSession();
  const baseSnap = session.initialSnapshot;

  // 1. Differentiated retentions compute weighted average and impact reserves/activity
  const lowExportDuties = normalizeEconomyMinisterPolicy({
    differentiatedRetentions: {
      soyPct: 10,
      cerealsPct: 0,
      regionalEconomiesPct: 0,
      energyMiningPct: 0,
    },
  });
  assert.equal(
    lowExportDuties.agroRetentionsPct,
    computeWeightedRetentionsPct(lowExportDuties.differentiatedRetentions!)
  );
  assert.ok(lowExportDuties.agroRetentionsPct <= 6);

  const highExportDuties = normalizeEconomyMinisterPolicy({
    differentiatedRetentions: {
      soyPct: 38,
      cerealsPct: 24,
      regionalEconomiesPct: 16,
      energyMiningPct: 12,
    },
  });
  const lowEval = evaluateEconomyMinisterTurn(baseSnap, lowExportDuties, 70, 5, 25, 94);
  const highEval = evaluateEconomyMinisterTurn(baseSnap, highExportDuties, 70, 5, 25, 94);
  assert.ok(
    lowEval.reservesDeltaUsdM > highEval.reservesDeltaUsdM,
    'Bajar retenciones diferenciadas debe liquidar más divisas'
  );
  assert.ok(
    lowEval.activityDeltaPts > highEval.activityDeltaPts,
    'Bajar retenciones a economías regionales y energía debe impulsar actividad'
  );

  // 2. Ventana de Incentivo Exportador (60 días): 2 turnos adelanto -> 2 turnos resaca
  const winLaunch = launchExportIncentiveWindow(baseSnap);
  assert.equal(winLaunch.executed, true);
  assert.equal(winLaunch.updatedSnapshot.ministerModeState?.advanced?.exportWindowActiveTurns, 2);

  const t1Eval = evaluateEconomyMinisterTurn(
    winLaunch.updatedSnapshot,
    createDefaultEconomyMinisterPolicy(),
    70,
    5,
    25,
    94
  );
  assert.ok(t1Eval.reservesDeltaUsdM >= 700, 'Turno 1 de Ventana Exportadora debe adelantar divisas');
  const snapT1: MacroSnapshot = {
    ...winLaunch.updatedSnapshot,
    ministerModeState: t1Eval.nextMinisterModeState,
  };
  const t2Eval = evaluateEconomyMinisterTurn(
    snapT1,
    createDefaultEconomyMinisterPolicy(),
    70,
    5,
    25,
    94
  );
  assert.equal(t2Eval.nextMinisterModeState.advanced?.exportWindowActiveTurns, 0);
  assert.equal(t2Eval.nextMinisterModeState.advanced?.exportWindowPaybackTurns, 2);

  const snapT2: MacroSnapshot = {
    ...snapT1,
    ministerModeState: t2Eval.nextMinisterModeState,
  };
  const t3Eval = evaluateEconomyMinisterTurn(
    snapT2,
    createDefaultEconomyMinisterPolicy(),
    70,
    5,
    25,
    94
  );
  assert.ok(
    t3Eval.reservesDeltaUsdM < 0,
    'Turno 3 (resaca) debe reflejar menor oferta agroexportadora tras el adelanto'
  );

  // 3. Moratorias ARCA: primera da caja limpia; abuso posterior genera erosión estructural
  const m1 = launchTaxMoratoria(baseSnap);
  assert.equal(m1.executed, true);
  assert.ok(
    (m1.updatedSnapshot.treasuryAccountBalanceTrn ?? 0) > (baseSnap.treasuryAccountBalanceTrn ?? 0)
  );
  assert.equal(m1.updatedSnapshot.ministerModeState?.advanced?.moratoriaStructuralDragTrn, 0);

  // Simulate cooldown passed and abuse second moratoria
  const afterCooldown: MacroSnapshot = {
    ...m1.updatedSnapshot,
    ministerModeState: {
      ...m1.updatedSnapshot.ministerModeState!,
      advanced: {
        ...m1.updatedSnapshot.ministerModeState!.advanced!,
        moratoriaCooldownTurns: 0,
      },
    },
  };
  const m2 = launchTaxMoratoria(afterCooldown);
  assert.equal(m2.executed, true);
  assert.ok(
    (m2.updatedSnapshot.ministerModeState?.advanced?.moratoriaStructuralDragTrn ?? 0) > 0,
    'Abusar de moratorias debe generar erosión recaudatoria estructural'
  );
  assert.ok(m2.updatedSnapshot.credibility < afterCooldown.credibility);

  // 4. Recorte secuencial Impuesto PAÍS y Cheque/Cargas Patronales
  const baseEval = evaluateEconomyMinisterTurn(
    baseSnap,
    createDefaultEconomyMinisterPolicy(),
    70,
    5,
    25,
    94
  );
  const cutPaisEval = evaluateEconomyMinisterTurn(
    baseSnap,
    normalizeEconomyMinisterPolicy({ paisTaxCutLevel: 2 }),
    70,
    5,
    25,
    94
  );
  assert.ok(
    cutPaisEval.inflationDeltaPp < baseEval.inflationDeltaPp,
    'Eliminar Impuesto PAÍS/Aranceles debe reducir inflación mensual'
  );

  const cutPayrollEval = evaluateEconomyMinisterTurn(
    baseSnap,
    normalizeEconomyMinisterPolicy({ payrollChequeCutLevel: 2 }),
    70,
    5,
    25,
    94
  );
  assert.ok(
    cutPayrollEval.activityDeltaPts > baseEval.activityDeltaPts,
    'Recortar Impuesto al Cheque y Cargas Patronales debe impulsar Actividad'
  );
  assert.ok(
    cutPayrollEval.nextMinisterModeState.realWageIndex >
      baseEval.nextMinisterModeState.realWageIndex
  );
});

test('Etapa 10 — Bonos Duales, ANSES FGS, Emisión Ley NY (<750 pb) y Compra USD Tesoro (BCRA vs Mercado)', () => {
  const session = makeMinisterSession();
  const baseSnap: MacroSnapshot = {
    ...session.initialSnapshot,
    treasuryAccountBalanceTrn: 1.5,
    treasuryDeficitTrn: -0.4,
    capitalMarkets: {
      ...session.initialSnapshot.capitalMarkets!,
      countryRiskBps: 1250,
    },
  };

  // 1. Dual Bond Swap increases rollover buffer (+12pp) and dualBondExposurePct
  const swapOut = executeDualBondVoluntarySwap(baseSnap);
  assert.equal(swapOut.executed, true);
  assert.equal(swapOut.updatedSnapshot.ministerModeState?.advanced?.dualBondSwapBufferTurns, 3);
  assert.ok((swapOut.updatedSnapshot.ministerModeState?.advanced?.dualBondExposurePct ?? 0) >= 18);

  const noSwapEval = evaluateEconomyMinisterTurn(
    baseSnap,
    createDefaultEconomyMinisterPolicy(),
    70,
    5,
    20,
    95
  );
  const swapEval = evaluateEconomyMinisterTurn(
    swapOut.updatedSnapshot,
    createDefaultEconomyMinisterPolicy(),
    70,
    5,
    20,
    95
  );
  assert.ok(
    swapEval.nextMinisterModeState.lastAuctionRolloverPct >
      noSwapEval.nextMinisterModeState.lastAuctionRolloverPct,
    'El Canje a Bonos Duales debe mejorar el rollover de licitaciones'
  );

  // Under inflation/FX shock, high dual exposure raises debt cost
  const shockSwapEval = evaluateEconomyMinisterTurn(
    swapOut.updatedSnapshot,
    createDefaultEconomyMinisterPolicy(),
    70,
    14,
    70,
    95
  );
  const shockNoSwapEval = evaluateEconomyMinisterTurn(
    baseSnap,
    createDefaultEconomyMinisterPolicy(),
    70,
    14,
    70,
    95
  );
  assert.ok(
    shockSwapEval.treasuryDeficitDeltaTrn > shockNoSwapEval.treasuryDeficitDeltaTrn,
    'Ante shock de IPC/brecha, la exposición a Bonos Duales encarece el costo fiscal'
  );

  // 2. ANSES (FGS) coordination modes
  const fgsPrimaryEval = evaluateEconomyMinisterTurn(
    baseSnap,
    normalizeEconomyMinisterPolicy({ fgsMarketSupportMode: 'primary-auction' }),
    70,
    5,
    25,
    94
  );
  assert.ok(
    fgsPrimaryEval.nextMinisterModeState.lastAuctionRolloverPct >
      noSwapEval.nextMinisterModeState.lastAuctionRolloverPct
  );
  const fgsBondEval = evaluateEconomyMinisterTurn(
    baseSnap,
    normalizeEconomyMinisterPolicy({ fgsMarketSupportMode: 'bond-intervention' }),
    70,
    5,
    25,
    94
  );
  assert.ok(
    fgsBondEval.countryRiskDeltaBps < noSwapEval.countryRiskDeltaBps,
    'Intervención FGS en AL30/GD30 debe comprimir Riesgo País'
  );
  assert.ok(fgsBondEval.fxGapDeltaPp < noSwapEval.fxGapDeltaPp);

  // 3. NY Law International Bond strictly gated by Country Risk < 750 bps
  const blockedNy = issueNyLawInternationalBond(baseSnap);
  assert.equal(blockedNy.executed, false, 'Debe bloquear emisión Ley NY con Riesgo País >= 750 pb');

  const lowRiskSnap: MacroSnapshot = {
    ...baseSnap,
    capitalMarkets: {
      ...baseSnap.capitalMarkets!,
      countryRiskBps: 680,
    },
  };
  const issuedNy = issueNyLawInternationalBond(lowRiskSnap);
  assert.equal(issuedNy.executed, true, 'Debe habilitar emisión Ley NY con Riesgo País < 750 pb');
  assert.equal(
    (issuedNy.updatedSnapshot.treasuryFxBufferUsdM ?? 0) - (lowRiskSnap.treasuryFxBufferUsdM ?? 0),
    1500
  );

  // 4. Treasury FX Purchase with Surplus: BCRA vs Mercado
  const buyBcra = executeTreasuryFxPurchaseWithSurplus(baseSnap, 'bcra');
  assert.equal(buyBcra.executed, true);
  assert.ok(buyBcra.updatedSnapshot.monetaryBaseTrn < baseSnap.monetaryBaseTrn);
  assert.equal(buyBcra.updatedSnapshot.fxGap, baseSnap.fxGap);

  const buyMarket = executeTreasuryFxPurchaseWithSurplus(baseSnap, 'mercado');
  assert.equal(buyMarket.executed, true);
  assert.ok(
    (buyMarket.updatedSnapshot.capitalMarkets?.countryRiskBps ?? 9999) <
      (buyBcra.updatedSnapshot.capitalMarkets?.countryRiskBps ?? 9999),
    'Comprar en mercado comprime más el Riesgo País al cuidar reservas del BCRA'
  );
  assert.ok(buyMarket.updatedSnapshot.fxGap > baseSnap.fxGap);
});

test('Etapa 10 — Proyectos RIGI Sectoriales, Desregulación Microeconómica y Segmentación Tarifaria', () => {
  const session = makeMinisterSession();
  const baseSnap = session.initialSnapshot;

  // 1. RIGI project matures in 4 turns (Agroindustria) and starts yielding permanent +USD 210M/month
  const approved = approveRigiSectorProject(baseSnap, 'agroindustria');
  assert.equal(approved.executed, true);
  const projInit = approved.updatedSnapshot.ministerModeState?.advanced?.rigiProjects.find(
    (p) => p.id === 'agroindustria'
  );
  assert.equal(projInit?.status, 'maturing');
  assert.equal(projInit?.turnsRemaining, 4);

  const after4Turns = advanceTurns(approved.updatedSnapshot, session.initialPolicy, 4);
  const projMature = after4Turns.ministerModeState?.advanced?.rigiProjects.find(
    (p) => p.id === 'agroindustria'
  );
  assert.equal(projMature?.status, 'active', 'Agroindustria RIGI debe madurar tras 4 turnos');

  // 2. Microeconomic Deregulation: initial friction during transition -> permanent CPI reduction
  const deregSnap = enactDeregulationPackage(baseSnap, 'alquileres', 'dnu');
  assert.equal(deregSnap.executed, true);
  assert.ok(
    (deregSnap.updatedSnapshot.ministerModeState?.socialUnrestPct ?? 0) >
      (baseSnap.ministerModeState?.socialUnrestPct ?? 0),
    'Desregulación debe generar fricción inicial'
  );
  const afterDereg2 = advanceTurns(deregSnap.updatedSnapshot, session.initialPolicy, 2);
  const alqState = afterDereg2.ministerModeState?.advanced?.deregulationPackages.find(
    (d) => d.id === 'alquileres'
  );
  assert.equal(alqState?.status, 'active', 'Desregulación debe consolidarse tras 2 turnos');

  const activeDeregEval = evaluateEconomyMinisterTurn(
    afterDereg2,
    createDefaultEconomyMinisterPolicy(),
    70,
    5,
    25,
    95
  );
  const noDeregEval = evaluateEconomyMinisterTurn(
    baseSnap,
    createDefaultEconomyMinisterPolicy(),
    70,
    5,
    25,
    95
  );
  assert.ok(
    activeDeregEval.inflationDeltaPp < noDeregEval.inflationDeltaPp,
    'Desregulación consolidada debe bajar inflación estructural'
  );

  // 3. Tariff Segmentation: Tarifa Social Focalizada vs Quita Generalizada Acelerada (when cutting subsidies)
  const socialTariffEval = evaluateEconomyMinisterTurn(
    baseSnap,
    normalizeEconomyMinisterPolicy({
      economicSubsidiesPct: 20,
      tariffSegmentationMode: 'tarifa-social-focalizada',
    }),
    70,
    5,
    25,
    95
  );
  const accelTariffEval = evaluateEconomyMinisterTurn(
    baseSnap,
    normalizeEconomyMinisterPolicy({
      economicSubsidiesPct: 20,
      tariffSegmentationMode: 'quita-generalizada-acelerada',
    }),
    70,
    5,
    25,
    95
  );
  assert.ok(
    accelTariffEval.treasuryDeficitDeltaTrn < socialTariffEval.treasuryDeficitDeltaTrn,
    'Quita Acelerada debe ahorrar más déficit primario inmediato'
  );
  assert.ok(
    accelTariffEval.inflationDeltaPp > socialTariffEval.inflationDeltaPp,
    'Quita Acelerada debe trasladar más inflación que Tarifa Social Focalizada'
  );
  assert.ok(
    accelTariffEval.nextMinisterModeState.socialUnrestPct >
      socialTariffEval.nextMinisterModeState.socialUnrestPct,
    'Quita Acelerada debe elevar más la tensión social'
  );
});

test('Etapa 10 — Pactos Regionales, DNU vs Ley, Reconducción Presupuestaria y Acuerdo Trimestral BCRA', () => {
  const session = makeMinisterSession('gradualista-coordinado');
  const baseSupport = session.initialSnapshot.congress?.governingSupportPct ?? 45;
  const lowSupportSnap: MacroSnapshot = sanitizeSnapshot({
    ...session.initialSnapshot,
    treasuryDeficitTrn: -0.2,
    congress: applyCongressSeatShift(session.initialSnapshot.congress, 36 - baseSupport),
    provincialQuasiCurrency: {
      active: true,
      stockPctBase: 6.5,
      issuingProvinces: ['La Rioja', 'Buenos Aires'],
      choice: 'pending',
      triggeredMonth: 1,
      lastNotice: 'Cuasi-monedas activas',
    },
  });
  assert.equal(lowSupportSnap.congress?.governingSupportPct, 36);

  // 1. Budget rejected via 'ley' at 36% unlocks Reconducción Presupuestaria
  const rejectedBudget = submitMinisterLawWithTrack(
    lowSupportSnap,
    'presupuesto-equilibrado',
    'ley'
  );
  assert.equal(rejectedBudget.executed, false);
  assert.equal(
    rejectedBudget.updatedSnapshot.ministerModeState?.advanced?.budgetRejectedByCongress,
    true
  );

  const reconducted = toggleBudgetReconduction(rejectedBudget.updatedSnapshot);
  assert.equal(reconducted.executed, true);
  assert.equal(
    reconducted.updatedSnapshot.ministerModeState?.advanced?.budgetReconductionActive,
    true
  );

  const reconEval = evaluateEconomyMinisterTurn(
    reconducted.updatedSnapshot,
    createDefaultEconomyMinisterPolicy(),
    70,
    6,
    25,
    94
  );
  const baseEval = evaluateEconomyMinisterTurn(
    lowSupportSnap,
    createDefaultEconomyMinisterPolicy(),
    70,
    6,
    25,
    94
  );
  assert.ok(
    reconEval.treasuryDeficitDeltaTrn < baseEval.treasuryDeficitDeltaTrn,
    'Reconducción Presupuestaria debe licuar gasto real'
  );
  assert.ok(
    reconEval.credibilityDeltaPts < baseEval.credibilityDeltaPts,
    'Reconducción Presupuestaria debe restar credibilidad institucional'
  );

  // 2. DNU takes effect same turn but risks overturn when Congress support < 38%
  const dnuRes = submitMinisterLawWithTrack(lowSupportSnap, 'regimen-incentivos-rigi', 'dnu');
  assert.equal(dnuRes.executed, true);
  assert.ok(
    dnuRes.updatedSnapshot.ministerModeState?.passedLaws.includes('regimen-incentivos-rigi')
  );
  assert.ok(
    dnuRes.updatedSnapshot.ministerModeState?.advanced?.dnuActiveLaws.includes(
      'regimen-incentivos-rigi'
    )
  );
  const dnuTurnEval = evaluateEconomyMinisterTurn(
    dnuRes.updatedSnapshot,
    createDefaultEconomyMinisterPolicy(),
    70,
    5,
    25,
    94
  );
  assert.equal(
    dnuTurnEval.nextMinisterModeState.passedLaws.includes('regimen-incentivos-rigi'),
    false,
    'Con apoyo parlamentario <38%, el DNU debe ser revocado por el Congreso/Justicia'
  );

  // 3. Regional Pacts add permanent Congress votes (surviving sanitizeSnapshot) and neutralize provincial quasi-currencies
  const pact1 = signRegionalFiscalPact(lowSupportSnap, 'norte-grande');
  assert.equal(pact1.executed, true);
  assert.equal(sanitizeSnapshot(pact1.updatedSnapshot).congress?.governingSupportPct, 42);

  const pact2 = signRegionalFiscalPact(sanitizeSnapshot(pact1.updatedSnapshot), 'region-centro');
  assert.equal(pact2.executed, true);
  assert.equal(sanitizeSnapshot(pact2.updatedSnapshot).congress?.governingSupportPct, 49);
  assert.equal(
    pact2.updatedSnapshot.provincialQuasiCurrency?.active,
    false,
    'Firmar 2 Pactos Regionales debe desactivar cuasi-monedas provinciales'
  );

  // 4. With >= 48% votes via pacts, Proyecto de Ley enters 2-turn parliamentary queue then passes with full security
  const billSub = submitMinisterLawWithTrack(
    pact2.updatedSnapshot,
    'presupuesto-equilibrado',
    'ley'
  );
  assert.equal(billSub.executed, true);
  assert.equal(
    billSub.updatedSnapshot.ministerModeState?.advanced?.pendingBills.length,
    1
  );
  const after2Turns = advanceTurns(billSub.updatedSnapshot, session.initialPolicy, 2);
  assert.ok(
    after2Turns.ministerModeState?.passedLaws.includes('presupuesto-equilibrado'),
    'El Proyecto de Ley debe sancionarse automáticamente tras 2 turnos parlamentarios'
  );

  // 5. Quarterly Joint Inflation–Surplus BCRA Pact: lowers AI BCRA rate when compliant, raises +10pp on breach
  const surplusSnap: MacroSnapshot = {
    ...session.initialSnapshot,
    treasuryDeficitTrn: -0.35,
    ministerModeState: {
      ...createInitialMinisterModeState('gradualista-coordinado', session.initialSnapshot),
      bcraCoordinationTrustPct: 68,
    },
  };
  const jointRes = proposeQuarterlyJointBcraPact(surplusSnap);
  assert.equal(jointRes.executed, true);
  assert.equal(jointRes.updatedSnapshot.ministerModeState?.advanced?.jointBcraPact.active, true);

  const simpleTnaFn = (rem3m: number, spread: number) => Math.round((rem3m + spread) * 12);
  const aiWithoutPact = computeAiBcraPolicy(surplusSnap, session.initialPolicy, simpleTnaFn);
  const aiWithPact = computeAiBcraPolicy(
    jointRes.updatedSnapshot,
    session.initialPolicy,
    simpleTnaFn
  );
  assert.ok(
    aiWithPact.policy.policyRateTna < aiWithoutPact.policy.policyRateTna,
    'Con Acuerdo Trimestral Inflación–Superávit activo, el BCRA IA debe recortar tasas'
  );

  // Breach the pact with massive spending expansion -> triggers breachedLastTurn -> hawkish +10pp hike
  const breachEval = evaluateEconomyMinisterTurn(
    jointRes.updatedSnapshot,
    normalizeEconomyMinisterPolicy({
      publicWorksPct: 150,
      economicSubsidiesPct: 150,
      socialAndPensionsPct: 140,
      agroRetentionsPct: 0,
    }),
    70,
    5,
    25,
    95
  );
  assert.equal(
    breachEval.nextMinisterModeState.advanced?.jointBcraPact.breachedLastTurn,
    true,
    'Caer en déficit debe marcar el Acuerdo Trimestral como incumplido'
  );
  const breachedSnap: MacroSnapshot = {
    ...jointRes.updatedSnapshot,
    ministerModeState: breachEval.nextMinisterModeState,
  };
  const aiAfterBreach = computeAiBcraPolicy(breachedSnap, session.initialPolicy, simpleTnaFn);
  assert.ok(
    aiAfterBreach.policy.policyRateTna > aiWithoutPact.policy.policyRateTna,
    'Al incumplir la meta fiscal, el BCRA IA debe aplicar represalia (+10 pp TNA)'
  );
});
