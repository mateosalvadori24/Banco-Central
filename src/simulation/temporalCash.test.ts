import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  buildCutMaturityCalendar6m,
  calculateBaseTurn,
  createInitialTemporalCashState,
  enqueueStructuralDelayedEffects,
  evaluateTemporalCashTurn,
  FLOATING_DEBT_EXPLOSION_DELAY_TURNS,
  INDEC_LEAK_COUNTRY_RISK_BPS,
  INDEC_LEAK_CREDIBILITY_PENALTY,
  INDEC_LEAK_IMF_FREEZE_TURNS,
  interveneIndecMethodology,
  isUsdBondPeakMonth,
  requestProactiveImfAdvance,
  resolveCashCrisisChoice,
  sanitizeSnapshot,
  STATISTICAL_FOG_MARGIN_PCT,
} from '../engine/macroEngine';
import { SCENARIOS } from './scenarios';
import type { EconomicShock, LiquidityAgreement, PolicyDecision } from './types';

const NEUTRAL_SHOCK: EconomicShock = {
  id: 'tc-neutral-shock',
  title: 'Escenario base sin shocks',
  description: 'Entorno controlado para verificar rezagos, niebla INDEC y caja CUT.',
  category: 'Financiero',
  severity: 'neutral',
  inflationPressure: 0,
  reservesImpactUsdM: 0,
  fxGapPressure: 0,
  activityImpact: 0,
  treasuryNeedDeltaBn: 0,
};

function makePolicy(overrides?: Partial<PolicyDecision>): PolicyDecision {
  return {
    policyRateTna: 50,
    reserveRequirementPct: 24,
    exchangeRegime: 'crawling-peg',
    cepoLayers: {
      importQuotas: false,
      financialDollarIntervention: false,
      retailSavingsRestriction: false,
    },
    crawlingPegRatePct: 2.0,
    fxInterventionUsdM: 0,
    sterilizationPct: 60,
    sterilizationStrategy: 'fix-rate',
    rofexIntervention: 'none',
    treasuryAssistance: false,
    statement: '',
    ...overrides,
  };
}

function makeBaseSnapshot() {
  const baseScenario = Object.values(SCENARIOS)[0];
  return sanitizeSnapshot({
    ...baseScenario.initialState,
    month: 1,
    policyRateTna: 50,
    monthlyInflation: 4.5,
    officialFx: 1000,
    activityIndex: 96,
    credibility: 62,
  });
}

describe('Temporal Core: Cola de Rezagos Reales ("Inercia de Gestión")', () => {
  it('enqueues interest rate hike with T+1 activity drag and T+2/T+3 core CPI cooling', () => {
    const snap = makeBaseSnapshot();
    const prev = createInitialTemporalCashState(snap);
    const hikePolicy = makePolicy({ policyRateTna: 65 }); // +15pp hike

    const res = evaluateTemporalCashTurn({
      prev,
      prevSnapshot: snap,
      nextMonth: 2,
      nextOfficialFx: 1020,
      nextMonthlyInflation: 4.4,
      nextActivityIndex: 96,
      nextEmaeMensual: 0.1,
      nextTreasuryDeficitTrn: -0.2,
      nextRolloverRatePct: 102,
      policy: hikePolicy,
    });

    const rateItems = res.nextState.delayedEffectsQueue.filter(
      (e) => e.category === 'policy-rate' && e.createdMonth === 2
    );
    assert.equal(rateItems.length, 3, 'Should enqueue 3 lagged tranches for rate change');

    const t1 = rateItems.find((e) => e.turnsRemaining === 1);
    const t2 = rateItems.find((e) => e.turnsRemaining === 2);
    const t3 = rateItems.find((e) => e.turnsRemaining === 3);
    assert.ok(t1 && t1.activityDeltaPts < 0 && t1.inflationDeltaPp === 0, 'T+1 hits activity only');
    assert.ok(t2 && t2.inflationDeltaPp < 0, 'T+2 cools core CPI');
    assert.ok(t3 && t3.inflationDeltaPp < 0, 'T+3 continues cooling core CPI');
  });

  it('enqueues devaluation/crawling peg with T+1/T+2 CPI pass-through and T+3/T+4 trade balance reserves', () => {
    const snap = makeBaseSnapshot();
    const prev = createInitialTemporalCashState(snap);
    const devalPolicy = makePolicy({ crawlingPegRatePct: 6.5 });

    const res = evaluateTemporalCashTurn({
      prev,
      prevSnapshot: snap,
      nextMonth: 2,
      nextOfficialFx: 1090, // +9% jump
      nextMonthlyInflation: 5.1,
      nextActivityIndex: 95,
      nextEmaeMensual: -0.2,
      nextTreasuryDeficitTrn: -0.1,
      nextRolloverRatePct: 100,
      policy: devalPolicy,
    });

    const fxItems = res.nextState.delayedEffectsQueue.filter(
      (e) => e.category === 'fx-deval' && e.createdMonth === 2
    );
    assert.equal(fxItems.length, 4, 'Should enqueue 4 lagged tranches for FX jump');

    const pt1 = fxItems.find((e) => e.turnsRemaining === 1);
    const pt2 = fxItems.find((e) => e.turnsRemaining === 2);
    const tr3 = fxItems.find((e) => e.turnsRemaining === 3);
    const tr4 = fxItems.find((e) => e.turnsRemaining === 4);

    assert.ok(pt1 && pt1.inflationDeltaPp > 0, 'T+1 pass-through lifts CPI');
    assert.ok(pt2 && pt2.inflationDeltaPp > 0, 'T+2 pass-through lifts CPI');
    assert.ok(tr3 && tr3.reservesDeltaUsdM > 0, 'T+3 trade balance adds net reserves');
    assert.ok(tr4 && tr4.reservesDeltaUsdM > 0, 'T+4 trade balance adds net reserves');
  });

  it('enqueues structural/RIGI reforms maturing at T+6 and T+9 and applies potential GDP gain', () => {
    const snap = makeBaseSnapshot();
    const withRigi = enqueueStructuralDelayedEffects(snap, {
      idPrefix: 'rigi-litio',
      label: 'Proyecto RIGI (Litio)',
      investmentBonusPts: 0.65,
      potentialGdpBonusPts: 0.5,
      activityBonusPts: 0.4,
      reservesBonusUsdM: 180,
    });

    const rigiItems = (withRigi.delayedEffectsQueue ?? []).filter((e) =>
      e.id.startsWith('rigi-litio')
    );
    assert.equal(rigiItems.length, 2);
    assert.equal(rigiItems[0].turnsRemaining, 6);
    assert.equal(rigiItems[1].turnsRemaining, 9);
    assert.ok(rigiItems[0].potentialGdpDeltaPts > 0);
    assert.ok(rigiItems[1].reservesDeltaUsdM > 0);
  });
});

describe('Statistical Fog & INDEC Methodological Intervention', () => {
  it('generates ±0.7% high-frequency estimate bands and confirms previous official INDEC data on next turn', () => {
    const snap = makeBaseSnapshot();
    const res = calculateBaseTurn(snap, makePolicy(), NEUTRAL_SHOCK, {
      activeAgreement: null,
      activeRofexContracts: [],
      trailingMonthlyInflations: [4.5, 4.5, 4.5],
      unsterilizedLagQueueTrn: [0, 0],
    });
    const fog = res.nextBaseSnapshot.temporalCash?.statisticalFog;
    assert.ok(fog, 'statisticalFog should exist on nextBaseSnapshot');
    assert.equal(fog.uncertaintyMarginPct, STATISTICAL_FOG_MARGIN_PCT);
    assert.equal(fog.lastConfirmedMonth, snap.month);
    assert.equal(fog.officialConfirmedIpc, Number(snap.monthlyInflation.toFixed(1)));
    assert.ok(
      fog.estimatedIpcMax - fog.estimatedIpcMin <= 1.45,
      'High-frequency IPC band width should be around ±0.7%'
    );
  });

  it('masks IPC for 2 turns when intervening INDEC, leaks on 3rd turn (+250 bps RP, -22 cred, IMF frozen)', () => {
    const base = makeBaseSnapshot();
    const intervened = interveneIndecMethodology(base);
    assert.equal(intervened.executed, true);
    assert.equal(
      intervened.updatedSnapshot.temporalCash?.statisticalFog.indecInterventionStatus,
      'active'
    );
    assert.equal(
      intervened.updatedSnapshot.temporalCash?.statisticalFog.indecMaskTurnsRemaining,
      2
    );

    const policy = makePolicy();
    // Turn 1 after intervention: still masked (2 -> 1)
    const t1 = calculateBaseTurn(intervened.updatedSnapshot, policy, NEUTRAL_SHOCK, {
      activeAgreement: null,
      activeRofexContracts: [],
      trailingMonthlyInflations: [4.5, 4.5, 4.5],
      unsterilizedLagQueueTrn: [0, 0],
    }).nextBaseSnapshot;
    assert.equal(t1.temporalCash?.statisticalFog.indecInterventionStatus, 'active');
    assert.equal(t1.temporalCash?.statisticalFog.indecMaskTurnsRemaining, 1);

    // Turn 2 after intervention: still masked (1 -> 0)
    const t2 = calculateBaseTurn(t1, policy, NEUTRAL_SHOCK, {
      activeAgreement: null,
      activeRofexContracts: [],
      trailingMonthlyInflations: [4.5, 4.5, 4.5],
      unsterilizedLagQueueTrn: [0, 0],
    }).nextBaseSnapshot;
    assert.equal(t2.temporalCash?.statisticalFog.indecInterventionStatus, 'active');
    assert.equal(t2.temporalCash?.statisticalFog.indecMaskTurnsRemaining, 0);

    // Turn 3 after intervention: LEAK!
    const t3Eval = evaluateTemporalCashTurn({
      prev: t2.temporalCash!,
      prevSnapshot: t2,
      nextMonth: t2.month + 1,
      nextOfficialFx: t2.officialFx,
      nextMonthlyInflation: t2.monthlyInflation,
      nextActivityIndex: t2.activityIndex,
      nextEmaeMensual: t2.emaeMensual ?? 0,
      nextTreasuryDeficitTrn: -0.2,
      nextRolloverRatePct: 100,
      policy,
    });
    assert.equal(t3Eval.nextState.statisticalFog.indecInterventionStatus, 'exposed');
    assert.equal(t3Eval.countryRiskDeltaBps, INDEC_LEAK_COUNTRY_RISK_BPS);
    assert.equal(t3Eval.credibilityDeltaPts, -INDEC_LEAK_CREDIBILITY_PENALTY);
    assert.equal(t3Eval.nextState.statisticalFog.imfReviewsFrozenTurns, INDEC_LEAK_IMF_FREEZE_TURNS);

    // Verify IMF advance is blocked while reviews are frozen
    const exposedSnap = sanitizeSnapshot({
      ...t2,
      credibility: 70,
      temporalCash: t3Eval.nextState,
    });
    const activeImf: LiquidityAgreement = {
      id: 'imf-test-1',
      type: 'imf-facility',
      name: 'Programa FMI',
      disbursementUsdM: 3000,
      startMonth: 1,
      targetMonth: 4,
      targetDescription: 'Meta trimestral de reservas',
      treasuryEmittedThisQuarter: false,
      advanceDisbursementsUsed: 0,
    };
    const imfAttempt = requestProactiveImfAdvance(exposedSnap, activeImf);
    assert.equal(imfAttempt.executed, false);
    assert.match(imfAttempt.notice, /congeló|INDEC/i);
  });
});

describe('Real Cash Flow (CUT), Jan/Jul USD Peaks & Cash Crisis Prioritization Modal', () => {
  it('flags January (cal 1) and July (cal 7) as USD sovereign bond peaks alongside biweekly ARS auctions', () => {
    assert.equal(isUsdBondPeakMonth(1), true);
    assert.equal(isUsdBondPeakMonth(7), true);
    assert.equal(isUsdBondPeakMonth(13), true);
    assert.equal(isUsdBondPeakMonth(4), false);

    const cal = buildCutMaturityCalendar6m(1, 1000, 2.4);
    assert.equal(cal.length, 6);
    assert.equal(cal[0].isUsdPeakMonth, true);
    assert.equal(cal[0].usdBondMaturityUsdM, 2150);
    assert.ok(cal[0].pesoFirstFortnightTrn > 0 && cal[0].pesoSecondFortnightTrn > 0);

    const calJul = buildCutMaturityCalendar6m(7, 1000, 2.4);
    assert.equal(calJul[0].isUsdPeakMonth, true);
    assert.equal(calJul[0].usdBondMaturityUsdM, 2450);
  });

  it('triggers pendingCashCrisis when CUT cash is exhausted (never in preview) and resolves all 3 choices including 3-turn floating debt explosion', () => {
    const snap = makeBaseSnapshot();
    const dryState = createInitialTemporalCashState({ ...snap, month: 7 });
    dryState.cutCashFlow.cajaCUT = 0.2;
    dryState.cutCashFlow.cajaCutUsdM = 100;

    // Preview mode must NEVER open modal
    const previewRes = evaluateTemporalCashTurn({
      prev: dryState,
      prevSnapshot: { ...snap, month: 6 },
      nextMonth: 7, // July USD peak!
      nextOfficialFx: 1100,
      nextMonthlyInflation: 4.5,
      nextActivityIndex: 94,
      nextEmaeMensual: -0.3,
      nextTreasuryDeficitTrn: 1.4,
      nextRolloverRatePct: 68,
      policy: makePolicy(),
      isPreview: true,
    });
    assert.equal(previewRes.pendingCashCrisis, null, 'Preview must not trigger CashCrisisModal');

    // Real execution triggers CashCrisisModal
    const crisisRes = evaluateTemporalCashTurn({
      prev: dryState,
      prevSnapshot: { ...snap, month: 6 },
      nextMonth: 7,
      nextOfficialFx: 1100,
      nextMonthlyInflation: 4.5,
      nextActivityIndex: 94,
      nextEmaeMensual: -0.3,
      nextTreasuryDeficitTrn: 1.4,
      nextRolloverRatePct: 68,
      policy: makePolicy(),
      isPreview: false,
    });
    assert.ok(crisisRes.pendingCashCrisis, 'Dry CUT in July peak must open pendingCashCrisis');
    assert.equal(crisisRes.pendingCashCrisis.isUsdPeakMonth, true);
    assert.ok(crisisRes.pendingCashCrisis.shortfallTrn > 0.5);

    const crisisSnap = sanitizeSnapshot({
      ...snap,
      month: 7,
      temporalCash: crisisRes.nextState,
      pendingCashCrisis: crisisRes.pendingCashCrisis,
    });

    // Choice 1: Pisar Giros a Provincias
    const rProv = resolveCashCrisisChoice(crisisSnap, 'freeze-provinces');
    assert.equal(rProv.executed, true);
    assert.equal(rProv.updatedSnapshot.pendingCashCrisis, null);
    assert.ok(rProv.updatedSnapshot.politicalTension > crisisSnap.politicalTension);
    assert.ok(
      (rProv.updatedSnapshot.congress?.governingSupportPct ?? 100) <
        (crisisSnap.congress?.governingSupportPct ?? 100)
    );

    // Choice 3: Reperfilar Vencimientos (Selective Default SD)
    const rReprof = resolveCashCrisisChoice(crisisSnap, 'reprofile-maturities');
    assert.equal(rReprof.executed, true);
    assert.equal(rReprof.updatedSnapshot.pendingCashCrisis, null);
    assert.equal(rReprof.updatedSnapshot.geopolitics?.selectiveDefaultActive, true);
    assert.equal(rReprof.updatedSnapshot.geopolitics?.agencies.sp, 'SD');
    assert.ok(
      (rReprof.updatedSnapshot.capitalMarkets?.countryRiskBps ?? 0) >=
        (crisisSnap.capitalMarkets?.countryRiskBps ?? 0) + 320
    );

    // Choice 2: Acumular Deuda Flotante con Contratistas / CAMMESA -> explodes in 3 turns!
    const rFloat = resolveCashCrisisChoice(crisisSnap, 'floating-debt-cammesa');
    assert.equal(rFloat.executed, true);
    assert.equal(rFloat.updatedSnapshot.pendingCashCrisis, null);
    assert.equal(
      rFloat.updatedSnapshot.temporalCash?.cutCashFlow.floatingDebtQueue.length,
      1
    );
    assert.equal(
      rFloat.updatedSnapshot.temporalCash?.cutCashFlow.floatingDebtQueue[0].turnsRemaining,
      FLOATING_DEBT_EXPLOSION_DELAY_TURNS
    );

    // Advance 3 turns and verify explosion hits on Turn 3
    let rollingState = rFloat.updatedSnapshot.temporalCash!;
    rollingState.cutCashFlow.cajaCUT = 6.0; // enough cash so no new crisis interferes
    let explodedTurnResult = null;
    for (let step = 1; step <= FLOATING_DEBT_EXPLOSION_DELAY_TURNS; step += 1) {
      const stepRes = evaluateTemporalCashTurn({
        prev: rollingState,
        prevSnapshot: { ...crisisSnap, month: 7 + step - 1 },
        nextMonth: 7 + step,
        nextOfficialFx: 1100,
        nextMonthlyInflation: 4.0,
        nextActivityIndex: 96,
        nextEmaeMensual: 0.2,
        nextTreasuryDeficitTrn: -0.3,
        nextRolloverRatePct: 102,
        policy: makePolicy(),
      });
      rollingState = stepRes.nextState;
      if (step === FLOATING_DEBT_EXPLOSION_DELAY_TURNS) {
        explodedTurnResult = stepRes;
      } else {
        assert.equal(stepRes.nextState.cutCashFlow.floatingDebtQueue.length, 1);
      }
    }

    assert.ok(explodedTurnResult);
    assert.equal(explodedTurnResult.nextState.cutCashFlow.floatingDebtQueue.length, 0);
    assert.ok(explodedTurnResult.activityDeltaPts <= -2.0, 'Explosion hits activity (-2.4 pts)');
    assert.ok(explodedTurnResult.inflationDeltaPp >= 0.7, 'Explosion lifts CPI (+0.85 pp)');
    assert.ok(explodedTurnResult.countryRiskDeltaBps >= 55, 'Explosion lifts Country Risk');
  });
});
