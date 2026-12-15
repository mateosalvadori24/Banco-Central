import test from 'node:test';
import assert from 'node:assert/strict';
import {
  advanceCrisisRoomPhase,
  applyExecutiveNormativaComA,
  buildHistoryCsv,
  buildRealTimeYieldCurve,
  computeBaseMoneyFactorEntry,
  createCrisisRoomEvent,
  createInitialNormativaComA,
  decodeGhostRun,
  encodeGhostRun,
  estimateBillCongressSupport,
  evaluateIrreversibleRegimeEligibility,
  evaluateNormativaComATurn,
  executeIrreversibleRegimeSwitch,
  extendMandateForSecondTerm,
  issueBudgetTechnicalOpinion,
  proposeBcraBill,
  runPreTurnStressSimulation,
  toggleStateEntityAgreement,
} from '../engine/etapa6Engine';
import {
  applySandboxManualShock,
  calculateBaseTurn,
  evaluateMandateStatus,
  sanitizeSnapshot,
} from '../engine/macroEngine';
import { SCENARIOS } from './scenarios';
import type { PolicyDecision } from './types';

function makeBasePolicy(): PolicyDecision {
  const cfg = SCENARIOS['herencia-critica'];
  return {
    ...cfg.initialPolicy,
    statement: '',
  };
}

test('Comunicaciones A neutral defaults produce zero drift; active levers shift FX gap, reserves and activity', () => {
  const neutral = evaluateNormativaComATurn(createInitialNormativaComA());
  assert.equal(neutral.fxGapDeltaPp, 0);
  assert.equal(neutral.reservesDeltaUsdM, 0);
  assert.equal(neutral.activityDeltaPts, 0);
  assert.equal(neutral.inflationDeltaPp, 0);

  const tightened = evaluateNormativaComATurn({
    walletEncajePct: 20,
    exporterSettlementDays: 15,
    importerAccessMode: 'administered',
    consumerCreditMode: 'aggressive',
    corporateDebtAccessPct: 0,
  });
  assert.ok(tightened.reservesDeltaUsdM > 400);
  assert.ok(tightened.inflationDeltaPp > 0.5);
  assert.ok(tightened.countryRiskDeltaBps > 0);
  assert.ok(tightened.summary && tightened.summary.includes('Com. "A"'));
});

test('Executive Mode auto-calibration adapts Comunicaciones A to FX gap and reserves stress', () => {
  const stressed = sanitizeSnapshot({
    ...SCENARIOS['herencia-critica'].initialState,
    fxGap: 45,
    netReservesUsdM: -3500,
    monthlyInflation: 8.2,
  });
  const autoComA = applyExecutiveNormativaComA(stressed);
  assert.equal(autoComA.walletEncajePct, 20);
  assert.equal(autoComA.exporterSettlementDays, 15);
  assert.equal(autoComA.importerAccessMode, 'administered');
  assert.equal(autoComA.corporateDebtAccessPct, 0);
});

test('Congress bills, Budget Technical Opinion, and State Entities update governance state and macro effects', () => {
  const highSupportSnap = sanitizeSnapshot({
    ...SCENARIOS['herencia-critica'].initialState,
    credibility: 78,
    treasuryDeficitTrn: 0.9,
    sectors: { economyMinistry: 80, banks: 65, exporters: 65 },
    congress: {
      governingSupportPct: 62,
      rulingCoalitionIds: ['lla', 'pro'],
      summary: 'Mayoría reformista consolidada.',
      lastUpdatedMonth: 1,
      parties: [
        {
          id: 'lla',
          name: 'La Libertad Avanza',
          shortName: 'LLA',
          seatSharePct: 35,
          role: 'oficialismo',
          economicStance: 'Déficit cero',
          reactionSummary: 'Apoya',
        },
        {
          id: 'pro',
          name: 'PRO',
          shortName: 'PRO',
          seatSharePct: 22,
          role: 'aliado',
          economicStance: 'Estabilidad',
          reactionSummary: 'Apoya',
        },
        {
          id: 'ucr-federal',
          name: 'UCR / Bloque Federal',
          shortName: 'UCR/Fed',
          seatSharePct: 20,
          role: 'dialoguista',
          economicStance: 'Federalismo',
          reactionSummary: 'Negocia',
        },
        {
          id: 'uxp',
          name: 'Unión por la Patria',
          shortName: 'UxP',
          seatSharePct: 23,
          role: 'oposicion',
          economicStance: 'Consumo',
          reactionSummary: 'Rechaza',
        },
      ],
    },
  });

  const est = estimateBillCongressSupport(highSupportSnap, 'capital-repatriation-cera');
  assert.equal(est.willPass, true);

  const billRes = proposeBcraBill(highSupportSnap, 'capital-repatriation-cera');
  assert.equal(billRes.enacted, true);
  assert.equal(billRes.updatedSnapshot.governance?.bills['capital-repatriation-cera'].status, 'enacted');
  assert.ok(billRes.updatedSnapshot.netReservesUsdM > highSupportSnap.netReservesUsdM);

  const opinionRes = issueBudgetTechnicalOpinion(billRes.updatedSnapshot, 'warn-inconsistency');
  assert.equal(opinionRes.updatedSnapshot.governance?.lastBudgetOpinion, 'warn-inconsistency');
  assert.ok(opinionRes.updatedSnapshot.treasuryDeficitTrn < billRes.updatedSnapshot.treasuryDeficitTrn);

  const entityRes = toggleStateEntityAgreement(opinionRes.updatedSnapshot, 'enarsa-cammesa');
  assert.equal(entityRes.enabled, true);
  assert.equal(entityRes.updatedSnapshot.governance?.activeEntities['enarsa-cammesa'], true);
});

test('Quantitative tools: Base Money Factors, Real-Time Yield Curve, Pre-Turn Stress Test, Ghost Run roundtrip, and CSV', () => {
  const cfg = SCENARIOS['herencia-critica'];
  const snap = sanitizeSnapshot(cfg.initialState);
  const policy = makeBasePolicy();

  const factor = computeBaseMoneyFactorEntry({
    month: 2,
    dateLabel: 'Feb 2027',
    fxInterventionUsdM: 500,
    officialFx: 1000,
    fiscalEmissionTrn: 0.4,
    treasuryAccountFlowTrn: 0.1,
    endogenousEmissionTrn: 0.8,
    sterilizedLetrasTrn: 0.5,
    rofexLossEmissionTrn: 0.1,
    normativaBaseDeltaTrn: -0.2,
  });
  assert.equal(factor.sectorExternoTrn, 0.5);
  assert.equal(factor.sectorPublicoTrn, 0.3);
  assert.equal(factor.interesesLicitacionesTrn, 0.3);
  assert.equal(factor.omaRedescuentosFuturosTrn, -0.1);
  assert.equal(factor.netVariationTrn, 1.0);

  const curve = buildRealTimeYieldCurve(snap, policy);
  assert.equal(curve.length, 5);
  assert.deepEqual(
    curve.map((c) => c.tenorLabel),
    ['1d', '30d', '90d', '180d', '365d']
  );

  const stress = runPreTurnStressSimulation(snap, 'ccl-jump-15');
  assert.equal(stress.fxGapDeltaPp, 15);
  assert.ok(stress.projectedMonthlyInflation > snap.monthlyInflation);

  const encoded = encodeGhostRun([snap], {
    label: 'Seed Test',
    seed: 'ARG-2027',
    scenarioId: 'herencia-critica',
  });
  assert.ok(encoded.startsWith('GHOST1:'));
  const decoded = decodeGhostRun(encoded);
  assert.ok(decoded !== null);
  assert.equal(decoded?.label, 'Seed Test');
  assert.equal(decoded?.points.length, 1);
  assert.equal(decoded?.points[0].month, snap.month);

  const csv = buildHistoryCsv([snap]);
  assert.ok(csv.includes('IPC_Mensual_Pct'));
  assert.ok(csv.split('\n').length === 2);
});

test('Irreversible Regimes (Strict Currency Board & Full Dollarization) validate coverage and enforce structural locks', () => {
  const weakSnap = sanitizeSnapshot({
    ...SCENARIOS['herencia-critica'].initialState,
    netReservesUsdM: 1000,
    monetaryBaseTrn: 15,
    officialFx: 1000,
  });
  const weakElig = evaluateIrreversibleRegimeEligibility(weakSnap);
  assert.equal(weakElig.canEnactCurrencyBoard, false);
  assert.equal(weakElig.canEnactDollarization, false);

  const strongSnap = sanitizeSnapshot({
    ...SCENARIOS['herencia-critica'].initialState,
    netReservesUsdM: 45000,
    monetaryBaseTrn: 12,
    remuneratedLiabilitiesTrn: 8,
    officialFx: 1000,
    congress: {
      governingSupportPct: 58,
      rulingCoalitionIds: ['lla', 'pro'],
      summary: 'Mayoría absoluta',
      lastUpdatedMonth: 12,
      parties: [
        {
          id: 'lla',
          name: 'La Libertad Avanza',
          shortName: 'LLA',
          seatSharePct: 36,
          role: 'oficialismo',
          economicStance: 'Déficit cero',
          reactionSummary: 'Apoya',
        },
        {
          id: 'pro',
          name: 'PRO',
          shortName: 'PRO',
          seatSharePct: 22,
          role: 'aliado',
          economicStance: 'Estabilidad',
          reactionSummary: 'Apoya',
        },
        {
          id: 'ucr-federal',
          name: 'UCR / Bloque Federal',
          shortName: 'UCR/Fed',
          seatSharePct: 18,
          role: 'dialoguista',
          economicStance: 'Federalismo',
          reactionSummary: 'Negocia',
        },
        {
          id: 'uxp',
          name: 'Unión por la Patria',
          shortName: 'UxP',
          seatSharePct: 24,
          role: 'oposicion',
          economicStance: 'Consumo',
          reactionSummary: 'Rechaza',
        },
      ],
    },
  });
  const strongElig = evaluateIrreversibleRegimeEligibility(strongSnap);
  assert.equal(strongElig.canEnactCurrencyBoard, true);
  assert.equal(strongElig.canEnactDollarization, true);

  const dollRes = executeIrreversibleRegimeSwitch(strongSnap, 'full-dollarization');
  assert.equal(dollRes.success, true);
  assert.equal(dollRes.updatedSnapshot.irreversibleRegime, 'full-dollarization');
  assert.equal(dollRes.updatedSnapshot.fxGap, 0);

  const nextCalc = calculateBaseTurn(
    dollRes.updatedSnapshot,
    { ...makeBasePolicy(), treasuryAssistance: true },
    SCENARIOS['herencia-critica'].initialShock,
    {
      trailingMonthlyInflations: SCENARIOS['herencia-critica'].trailingMonthlyInflations,
      unsterilizedLagQueueTrn: [],
      activeRofexContracts: [],
      activeAgreement: null,
      disableRandomCrisisRoom: true,
    }
  );
  assert.equal(nextCalc.fiscalEmissionTrn, 0);
  assert.equal(nextCalc.nextBaseSnapshot.fxGap, 0);
  assert.ok(nextCalc.nextBaseSnapshot.monthlyInflation <= 1.0);
  assert.ok((nextCalc.nextBaseSnapshot.baseMoneyFactorsHistory?.length ?? 0) >= 1);
});

test('3-Phase Crisis Room progresses through Apertura -> Mediodía -> Cierre and applies cumulative deltas', () => {
  const base = sanitizeSnapshot(SCENARIOS['herencia-critica'].initialState);
  const withCrisis = sanitizeSnapshot({
    ...base,
    pendingCrisisRoom: createCrisisRoomEvent(base.month, 'simultaneous-fx-bank-run'),
  });
  assert.equal(withCrisis.pendingCrisisRoom?.currentPhase, 1);

  const step1 = advanceCrisisRoomPhase(withCrisis, 'hawkish');
  assert.equal(step1.resolved, false);
  assert.equal(step1.updatedSnapshot.pendingCrisisRoom?.currentPhase, 2);

  const step2 = advanceCrisisRoomPhase(step1.updatedSnapshot, 'pragmatic');
  assert.equal(step2.resolved, false);
  assert.equal(step2.updatedSnapshot.pendingCrisisRoom?.currentPhase, 3);

  const step3 = advanceCrisisRoomPhase(step2.updatedSnapshot, 'interventionist');
  assert.equal(step3.resolved, true);
  assert.equal(step3.updatedSnapshot.pendingCrisisRoom, null);
  assert.equal(step3.updatedSnapshot.crisisRoomCount, 1);
  assert.ok(step3.notice && step3.notice.includes('Sala de Crisis cerrada'));

  const sandboxTrigger = applySandboxManualShock(base, 'crisis-room', []);
  assert.ok(sandboxTrigger.updatedSnapshot.pendingCrisisRoom !== null);
});

test('New mandate outcomes: Sovereign Default & Second Mandate Reelection (Months 49-96)', () => {
  const baseSanitized = sanitizeSnapshot(SCENARIOS['herencia-critica'].initialState);
  const defaultSnap = sanitizeSnapshot({
    ...baseSanitized,
    month: 14,
    netReservesUsdM: -6200,
    grossReservesUsdM: 4200,
    treasuryDeficitTrn: 2.8,
    credibility: 10,
    capitalMarkets: {
      ...baseSanitized.capitalMarkets!,
      countryRiskBps: 2650,
    },
  });
  const defaultEval = evaluateMandateStatus(defaultSnap, [], 'standard', 'herencia-critica');
  assert.equal(defaultEval.outcome, 'gameover-sovereign-default');

  const victorySnap = sanitizeSnapshot({
    ...baseSanitized,
    month: 49,
    monthlyInflation: 1.0,
    netReservesUsdM: 12000,
    activityIndex: 104,
    credibility: 78,
    sectors: { economyMinistry: 72, banks: 70, exporters: 75 },
    congress: {
      governingSupportPct: 54,
      rulingCoalitionIds: ['lla', 'pro'],
      summary: 'Mayoría sólida',
      lastUpdatedMonth: 48,
      parties: [],
    },
  });
  const victoryEval = evaluateMandateStatus(victorySnap, [], 'standard', 'herencia-critica');
  assert.equal(victoryEval.outcome, 'victory');
  assert.equal(victoryEval.reelectionEligible, true);

  const reelected = extendMandateForSecondTerm(victorySnap);
  assert.equal(reelected.updatedSnapshot.mandateLengthMonths, 96);
  assert.equal(reelected.updatedSnapshot.secondMandateActive, true);
  const ongoingEval = evaluateMandateStatus(
    reelected.updatedSnapshot,
    [],
    'standard',
    'herencia-critica'
  );
  assert.equal(ongoingEval.outcome, 'ongoing');
});
