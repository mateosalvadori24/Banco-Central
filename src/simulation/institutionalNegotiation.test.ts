import assert from 'node:assert/strict';
import test from 'node:test';
import {
  applyTacticalBulletToSnapshot,
  calculateBaseTurn,
  createInitialCounterpartRivalry,
  createNegotiationTable,
  evaluateCounterpartRivalryTurn,
  evaluateMidMonthQuincena1,
  negotiateFiscalMonetaryPact,
  previewNegotiationOutcome,
  resolveCabinetArbitrationChoice,
  resolveNegotiationTable,
  sanitizeSnapshot,
} from '../engine/macroEngine';
import { SCENARIOS } from './scenarios';
import type {
  ActiveNegotiationTable,
  MacroSnapshot,
  NegotiationActorId,
  NegotiationTopicType,
  PolicyDecision,
} from './types';

function makeBaseStateAndPolicy(role: 'bcra-president' | 'economy-minister' = 'bcra-president'): {
  snap: MacroSnapshot;
  policy: PolicyDecision;
} {
  const scenario = Object.values(SCENARIOS)[0];
  const baseWithRole: MacroSnapshot = {
    ...scenario.initialState,
    playerRole: role,
  };
  const snap = sanitizeSnapshot({
    ...baseWithRole,
    counterpartRivalry: createInitialCounterpartRivalry(baseWithRole),
  });
  const policy: PolicyDecision = {
    ...scenario.initialPolicy,
    cepoLayers: { ...scenario.initialPolicy.cepoLayers },
    statement: '',
  };
  return { snap, policy };
}

test('Pillar 1: evaluateMidMonthQuincena1 produces realistic mid-month pulse and 5 tactical bullets for both roles', () => {
  const scenario = Object.values(SCENARIOS)[0];
  for (const role of ['bcra-president', 'economy-minister'] as const) {
    const { snap, policy } = makeBaseStateAndPolicy(role);
    const projected = calculateBaseTurn(snap, policy, scenario.initialShock, {
      trailingMonthlyInflations: scenario.trailingMonthlyInflations,
      unsterilizedLagQueueTrn: [],
      activeRofexContracts: [],
      activeAgreement: null,
      isPreview: true,
    }).nextBaseSnapshot;

    const pulse = evaluateMidMonthQuincena1(snap, projected, policy, role);
    assert.equal(pulse.month, snap.month);
    assert.equal(pulse.availableBullets.length, 5);
    assert.ok(Number.isFinite(pulse.projectedGapPct));
    assert.ok(Number.isFinite(pulse.gapDeltaPp));
    assert.ok(Number.isFinite(pulse.reservesDeltaUsdM));
    assert.ok(Number.isFinite(pulse.depositsDeltaUsdM));
    assert.ok(pulse.streetTensionPct >= 0 && pulse.streetTensionPct <= 100);
    assert.ok(pulse.auctionDemandLabel.length > 3);
    assert.ok(pulse.headline.length > 10);
  }
});

test('Pillar 1: applyTacticalBulletToSnapshot applies each of the 4 tactical bullets + none cleanly', () => {
  const { snap } = makeBaseStateAndPolicy('bcra-president');

  const rofex = applyTacticalBulletToSnapshot(snap, 'intervene-rofex-futures');
  assert.ok(rofex.updatedSnapshot.fxGap < snap.fxGap);
  assert.ok(rofex.updatedSnapshot.netReservesUsdM > snap.netReservesUsdM);
  assert.ok(rofex.notice && rofex.notice.includes('ROFEX'));
  assert.ok(rofex.updatedSnapshot.lastTacticalBulletLabel?.includes('ROFEX'));

  const rate2 = applyTacticalBulletToSnapshot(snap, 'validate-second-round-rate');
  assert.ok((rate2.updatedSnapshot.cajaCUT ?? 0) > (snap.cajaCUT ?? 0));
  assert.ok(rate2.updatedSnapshot.fxGap <= snap.fxGap);
  assert.ok(rate2.updatedSnapshot.sectors.banks >= snap.sectors.banks);

  const bonus = applyTacticalBulletToSnapshot(snap, 'announce-compensatory-bonus');
  assert.ok(bonus.updatedSnapshot.activityIndex > snap.activityIndex);
  assert.ok(bonus.updatedSnapshot.politicalTension <= snap.politicalTension);
  assert.ok((bonus.updatedSnapshot.cajaCUT ?? 0) < (snap.cajaCUT ?? 0));

  const highCredSnap = sanitizeSnapshot({ ...snap, credibility: 68 });
  const podiumGood = applyTacticalBulletToSnapshot(highCredSnap, 'podium-message');
  assert.ok(podiumGood.updatedSnapshot.credibility > highCredSnap.credibility);
  assert.ok(podiumGood.updatedSnapshot.remInflation3m < highCredSnap.remInflation3m);

  const lowCredSnap = sanitizeSnapshot({ ...snap, credibility: 28 });
  const podiumBackfire = applyTacticalBulletToSnapshot(lowCredSnap, 'podium-message');
  assert.ok(podiumBackfire.updatedSnapshot.credibility < lowCredSnap.credibility);

  const noneRes = applyTacticalBulletToSnapshot(snap, 'none');
  assert.equal(noneRes.label, null);
  assert.equal(noneRes.updatedSnapshot.fxGap, snap.fxGap);
});

test('Pillar 2: Doctrinal clash escalates friction, delays coordination pact, and triggers Presidential Arbitration', () => {
  const { snap, policy } = makeBaseStateAndPolicy('bcra-president');
  const prevRivalry = {
    counterpartRole: 'economy-minister' as const,
    counterpartName: 'Ministro Heterodoxo IA',
    counterpartDoctrine: 'heterodoxo' as const,
    counterpartDoctrineLabel: 'Heterodoxo',
    alignmentScore: 34,
    frictionScore: 66,
    coordinationDelayTurns: 0,
    warnings: [],
    resignationsTriggered: 0,
    lastArbitrationNotice: null,
  };
  const tenseSnap = sanitizeSnapshot({
    ...snap,
    credibility: 50,
    activityIndex: 82,
    monthlyInflation: 4.5,
    counterpartRivalry: prevRivalry,
  });
  const hawkPolicy: PolicyDecision = {
    ...policy,
    policyRateTna: 145,
    treasuryAssistance: false,
  };

  // Preview must NEVER trigger pendingCabinetArbitration
  const previewRes = evaluateCounterpartRivalryTurn({
    prev: prevRivalry,
    prevSnapshot: tenseSnap,
    nextMonth: tenseSnap.month + 1,
    nextActivityIndex: 81,
    nextMonthlyInflation: 4.3,
    nextTreasuryDeficitTrn: 0.4,
    policy: hawkPolicy,
    isPreview: true,
  });
  assert.equal(previewRes.pendingCabinetArbitration, null);
  assert.ok(previewRes.nextState.frictionScore > 66);

  // Real turn crosses >= 72 and triggers Presidential Arbitration + coordination delay
  const realRes = evaluateCounterpartRivalryTurn({
    prev: prevRivalry,
    prevSnapshot: tenseSnap,
    nextMonth: tenseSnap.month + 1,
    nextActivityIndex: 81,
    nextMonthlyInflation: 4.3,
    nextTreasuryDeficitTrn: 0.4,
    policy: hawkPolicy,
    isPreview: false,
  });
  assert.ok(realRes.nextState.frictionScore >= 72);
  assert.ok(realRes.nextState.warnings.length >= 1);
  assert.ok(realRes.pendingCabinetArbitration !== null);
  assert.equal(realRes.pendingCabinetArbitration?.counterpartRoleLabel, 'Ministro de Economía');

  // Coordination delay blocks negotiateFiscalMonetaryPact
  const delayedSnap = sanitizeSnapshot({
    ...tenseSnap,
    counterpartRivalry: {
      ...realRes.nextState,
      coordinationDelayTurns: 2,
    },
  });
  const pactBlocked = negotiateFiscalMonetaryPact(delayedSnap, 'primary-surplus-rate-anchor');
  assert.equal(pactBlocked.executed, false);
  assert.ok(pactBlocked.notice.includes('Coordinación demorada'));

  // Test all 3 Presidential Arbitration outcomes
  const snapWithArbitration = sanitizeSnapshot({
    ...tenseSnap,
    counterpartRivalry: realRes.nextState,
    pendingCabinetArbitration: realRes.pendingCabinetArbitration,
  });

  const resignRes = resolveCabinetArbitrationChoice(snapWithArbitration, 'demand-resignation');
  assert.equal(resignRes.executed, true);
  assert.equal(resignRes.updatedSnapshot.pendingCabinetArbitration, null);
  assert.equal(resignRes.updatedSnapshot.counterpartRivalry?.resignationsTriggered, 1);
  assert.ok(resignRes.updatedSnapshot.credibility < snapWithArbitration.credibility);
  assert.ok(
    (resignRes.updatedSnapshot.capitalMarkets?.countryRiskBps ?? 0) >
      (snapWithArbitration.capitalMarkets?.countryRiskBps ?? 0)
  );

  const concedeRes = resolveCabinetArbitrationChoice(snapWithArbitration, 'concede-economic-table');
  assert.equal(concedeRes.executed, true);
  assert.equal(concedeRes.updatedSnapshot.pendingCabinetArbitration, null);
  assert.ok(
    (concedeRes.updatedSnapshot.counterpartRivalry?.frictionScore ?? 100) <
      (snapWithArbitration.counterpartRivalry?.frictionScore ?? 0)
  );

  const freezeRes = resolveCabinetArbitrationChoice(snapWithArbitration, 'freeze-coordination');
  assert.equal(freezeRes.executed, true);
  assert.equal(freezeRes.updatedSnapshot.pendingCabinetArbitration, null);
  assert.ok((freezeRes.updatedSnapshot.counterpartRivalry?.coordinationDelayTurns ?? 0) >= 2);
});

test('Pillar 2: Economy Minister role faces AI BCRA President rivalry inside calculateBaseTurn', () => {
  const scenario = Object.values(SCENARIOS)[0];
  const { snap, policy } = makeBaseStateAndPolicy('economy-minister');
  const next = calculateBaseTurn(snap, policy, scenario.initialShock, {
    trailingMonthlyInflations: scenario.trailingMonthlyInflations,
    unsterilizedLagQueueTrn: [],
    activeRofexContracts: [],
    activeAgreement: null,
    isPreview: false,
  });
  assert.equal(next.nextBaseSnapshot.counterpartRivalry?.counterpartRole, 'bcra-president');
  assert.ok(Number.isFinite(next.nextBaseSnapshot.counterpartRivalry?.frictionScore));
});

test('Pillar 3: Toma y Daca creates 3 explicit red lines for all actors & topics, previews odds, and resolves approval vs rejection', () => {
  const { snap } = makeBaseStateAndPolicy('economy-minister');
  const topics: NegotiationTopicType[] = ['critical-law', 'national-budget', 'imf-review'];
  const actors: NegotiationActorId[] = [
    'gobernadores-dialoguistas',
    'bloques-provinciales',
    'staff-fmi',
    'cgt',
  ];

  for (const topic of topics) {
    for (const actor of actors) {
      const table = createNegotiationTable(snap, topic, { actorId: actor });
      assert.equal(table.redLines.length, 3);
      assert.equal(table.actorId, actor);
      assert.equal(table.topicType, topic);
    }
  }

  // Test preview odds sensitivity: accepting concessions & offering chips beats standing firm
  const imfTable = createNegotiationTable(snap, 'imf-review', { actorId: 'staff-fmi' });
  const allAccept: ActiveNegotiationTable = {
    ...imfTable,
    redLines: [
      { ...imfTable.redLines[0], stance: 'accept-concession' },
      { ...imfTable.redLines[1], stance: 'offer-compensation', chosenChip: 'rigi-works' },
      { ...imfTable.redLines[2], stance: 'offer-compensation', chosenChip: 'atn' },
    ],
  };
  const allStandFirm: ActiveNegotiationTable = {
    ...imfTable,
    redLines: imfTable.redLines.map((rl) => ({ ...rl, stance: 'stand-firm' })),
  };

  const acceptPreview = previewNegotiationOutcome(allAccept);
  const firmPreview = previewNegotiationOutcome(allStandFirm);
  assert.equal(acceptPreview.resolvedCount, 3);
  assert.ok(acceptPreview.approvalOddsPct > firmPreview.approvalOddsPct);
  assert.ok(acceptPreview.totalCutCostTrn > 0);
  assert.ok(acceptPreview.approvalOddsPct >= 55);
  assert.ok(firmPreview.approvalOddsPct < 55);

  // Resolve approval (IMF review unlocks +USD 1200M reserves and enqueues RIGI lag)
  const approvedRes = resolveNegotiationTable(snap, allAccept);
  assert.equal(approvedRes.approved, true);
  assert.ok(approvedRes.updatedSnapshot.netReservesUsdM > snap.netReservesUsdM + 900);
  assert.equal(approvedRes.updatedSnapshot.negotiationHistory?.length, 1);
  assert.equal(approvedRes.updatedSnapshot.negotiationHistory?.[0].approved, true);
  assert.ok(
    (approvedRes.updatedSnapshot.delayedEffectsQueue?.length ?? 0) >
      (snap.delayedEffectsQueue?.length ?? 0)
  );

  // Resolve failure when standing firm on all red lines
  const rejectedRes = resolveNegotiationTable(snap, allStandFirm);
  assert.equal(rejectedRes.approved, false);
  assert.ok(
    (rejectedRes.updatedSnapshot.capitalMarkets?.countryRiskBps ?? 0) >
      (snap.capitalMarkets?.countryRiskBps ?? 0)
  );
  assert.equal(rejectedRes.updatedSnapshot.negotiationHistory?.[0].approved, false);
});
