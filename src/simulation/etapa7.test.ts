import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyGranularDelegation,
  buildRofexImpliedCurve,
  computeAutopilotMicrostructure,
  computeHorizonAlerts,
  createDefaultGranularDelegation,
  evaluateArcaFxAuditTurn,
  evaluateCrowdingOutTurn,
  evaluateInstitutionalCapitalTurn,
  evaluateMicrostructureTurn,
  evaluateProvincialQuasiCurrencyTurn,
  generateOffTheRecordIntel,
  resolveProvincialQuasiCurrencyChoice,
} from '../engine/etapa7Engine';
import {
  applySandboxManualShock,
  calculateBaseTurn,
  evaluateMandateStatus,
  sanitizeSnapshot,
} from '../engine/macroEngine';
import { getScenarioConfigById } from '../simulation/scenarios';
import type { MacroSnapshot, PolicyDecision } from '../simulation/types';

function makeBaseContext(): { snapshot: MacroSnapshot; policy: PolicyDecision } {
  const cfg = getScenarioConfigById('herencia-critica');
  const snapshot = sanitizeSnapshot(cfg.initialState);
  const policy: PolicyDecision = {
    ...cfg.initialPolicy,
    statement: '',
  };
  return { snapshot, policy };
}

test('Provincial quasi-currencies trigger under fiscal squeeze in severe recession and resolve via both BCRA choices', () => {
  const triggerRes = evaluateProvincialQuasiCurrencyTurn(undefined, {
    month: 6,
    activityIndex: 89.5,
    treasuryDeficitTrn: -0.2,
    fiscalDisciplineStreak: 4,
    isPreview: false,
  });
  assert.equal(triggerRes.nextState.active, true);
  assert.equal(triggerRes.nextState.choice, 'pending');
  assert.ok(triggerRes.nextState.issuingProvinces.length >= 2);
  assert.ok(triggerRes.inflationDeltaPp > 0);

  const { snapshot } = makeBaseContext();
  const withScrip = sanitizeSnapshot({
    ...snapshot,
    month: 6,
    provincialQuasiCurrency: triggerRes.nextState,
  });

  // Option A: Accept partially in bank encajes
  const accepted = resolveProvincialQuasiCurrencyChoice(withScrip, 'accept-partial-encaje');
  assert.equal(accepted.updatedSnapshot.provincialQuasiCurrency?.choice, 'accept-partial-encaje');
  assert.ok(accepted.updatedSnapshot.sectors.economyMinistry > withScrip.sectors.economyMinistry);
  assert.ok(accepted.updatedSnapshot.credibility < withScrip.credibility);
  assert.ok(accepted.updatedSnapshot.fxGap > withScrip.fxGap);

  // Option B: Reject and demand demonetization
  const rejected = resolveProvincialQuasiCurrencyChoice(withScrip, 'reject-demonetize');
  assert.equal(rejected.updatedSnapshot.provincialQuasiCurrency?.choice, 'reject-demonetize');
  assert.ok(rejected.updatedSnapshot.credibility > withScrip.credibility);
  assert.ok(rejected.updatedSnapshot.activityIndex < withScrip.activityIndex);
  assert.ok(rejected.updatedSnapshot.sectors.economyMinistry < withScrip.sectors.economyMinistry);
});

test('Financial disintermediation (Crowding-Out) erodes Private Credit (% PBI) and drags Activity after sustained high encajes/absorption', () => {
  let state = undefined;
  let lastDrag = 0;
  for (let i = 0; i < 4; i++) {
    const res = evaluateCrowdingOutTurn(state, {
      reserveRequirementPct: 42,
      remuneratedLiabilitiesTrn: 45,
      monetaryBaseTrn: 18,
      productiveCreditQuotaPct: 0,
      realRateDiffPct: 3.0,
      monthlyInflation: 2.8,
    });
    state = res.nextState;
    lastDrag = res.activityDragPts;
  }
  assert.ok(state);
  assert.ok(state.privateCreditPctGdp < 9.5, `Expected private credit erosion, got ${state.privateCreditPctGdp}`);
  assert.ok(state.highAbsorptionStreak >= 4);
  assert.ok(lastDrag < -0.3, `Expected meaningful activity drag from sustained crowding-out, got ${lastDrag}`);
  assert.equal(state.statusLabel, 'Desintermediación Severa');
});

test('ARCA / Aduana FX Audits unlock strictly above 35% FX gap and recover USD at Activity/Exporter cost', () => {
  const locked = evaluateArcaFxAuditTurn({ active: true, eligible: false, lastRecoveredUsdM: 0, lastNotice: null }, 30);
  assert.equal(locked.nextState.eligible, false);
  assert.equal(locked.nextState.active, false);
  assert.equal(locked.reservesDeltaUsdM, 0);

  const unlocked = evaluateArcaFxAuditTurn({ active: true, eligible: true, lastRecoveredUsdM: 0, lastNotice: null }, 55);
  assert.equal(unlocked.nextState.eligible, true);
  assert.equal(unlocked.nextState.active, true);
  assert.ok(unlocked.reservesDeltaUsdM >= 260 && unlocked.reservesDeltaUsdM <= 420);
  assert.ok(unlocked.activityDeltaPts < 0);
  assert.ok(unlocked.exportersDeltaPts < 0);
});

test('Microstructure levers (Market Makers, FCI 1D cap, ROFEX 3M-6M) return 0 at neutral defaults and apply targeted effects when active', () => {
  const neutral = evaluateMicrostructureTurn(undefined, {
    officialDevalPct: 2.0,
    crawlingPegRatePct: 2.0,
    fxGap: 20,
    bankRunActive: false,
  });
  assert.equal(neutral.countryRiskDeltaBps, 0);
  assert.equal(neutral.fxGapDeltaPp, 0);
  assert.equal(neutral.remDeltaPp, 0);
  assert.equal(neutral.maturityWallReliefRatio, 0);

  const active = evaluateMicrostructureTurn(
    {
      marketMakersEnabled: true,
      fciCaucionCapPct: 35,
      rofexLongLegIntervention: 'strong',
      lastNotice: null,
    },
    {
      officialDevalPct: 2.0,
      crawlingPegRatePct: 2.0,
      fxGap: 30,
      bankRunActive: false,
    }
  );
  assert.equal(active.countryRiskDeltaBps, -35);
  assert.ok(active.fxGapDeltaPp < -2.5);
  assert.ok(active.remDeltaPp < 0);
  assert.ok(active.maturityWallReliefRatio > 0.1);
  assert.equal(active.contingentBaseEmissionTrn, 0);

  // Surgical ROFEX long-leg flattens 3M and 6M implied curve without spending Spot USD
  const { snapshot, policy } = makeBaseContext();
  const baseCurve = buildRofexImpliedCurve(snapshot, policy);
  const anchoredCurve = buildRofexImpliedCurve(
    {
      ...snapshot,
      microstructure: {
        marketMakersEnabled: false,
        fciCaucionCapPct: 100,
        rofexLongLegIntervention: 'strong',
        lastNotice: null,
      },
    },
    policy
  );
  assert.equal(baseCurve.length, 3);
  assert.ok(anchoredCurve[1].impliedMonthlyDevalPct < baseCurve[1].impliedMonthlyDevalPct);
  assert.ok(anchoredCurve[2].impliedMonthlyDevalPct < baseCurve[2].impliedMonthlyDevalPct);
});

test('Off-the-Record City Intel always provides 2-3 confidential briefings per turn', () => {
  const { snapshot } = makeBaseContext();
  const intel = generateOffTheRecordIntel(snapshot);
  assert.ok(intel.length >= 2 && intel.length <= 3);
  assert.ok(intel.every((item) => item.source.length > 0 && item.headline.length > 0));
});

test('Presidential Institutional Capital erodes on abrupt swings and triggers Board support loss at 0% during a run', () => {
  const eroded = evaluateInstitutionalCapitalTurn(
    {
      score: 14,
      deltaLastTurn: 0,
      boardSupportLost: false,
      statusLabel: 'Desgastado',
      lastReason: null,
    },
    {
      credibility: 25,
      tnaJump: 25,
      encajeJump: 12,
      anchorBreach: true,
      anchorSwitched: false,
      ministryHealth: 18,
      congressSupportPct: 30,
      inflationTargetHit: false,
      consistencyStreak: 0,
      fxGap: 55,
      bankRunActive: true,
      currencyRunTriggered: true,
    }
  );
  assert.equal(eroded.score, 0);
  assert.equal(eroded.boardSupportLost, true);
  assert.equal(eroded.statusLabel, 'Fractura de Directorio');

  // Verify dismissal check in evaluateMandateStatus (post grace period)
  const { snapshot } = makeBaseContext();
  const crisisSnap = sanitizeSnapshot({
    ...snapshot,
    month: 8,
    institutionalCapital: eroded,
  });
  const outcome = evaluateMandateStatus(crisisSnap, [], 'standard', 'herencia-critica');
  assert.equal(outcome.outcome, 'gameover-dismissed');
  assert.match(outcome.title, /Directorio|Capital Institucional/i);
});

test('Operational horizon alerts activate conditionally and Granular Delegation automates only selected blocks', () => {
  const { snapshot, policy } = makeBaseContext();
  const highGapSnap = sanitizeSnapshot({
    ...snapshot,
    fxGap: 48,
    provincialQuasiCurrency: {
      active: true,
      issuingProvinces: ['La Rioja (Chachos)'],
      stockPctBase: 4.5,
      choice: 'pending',
      triggeredMonth: 5,
      lastNotice: null,
    },
  });
  const alerts = computeHorizonAlerts(highGapSnap);
  assert.equal(alerts.monthly.hasAlert, true);
  assert.equal(alerts.structural.hasAlert, true);

  const delegation = {
    ...createDefaultGranularDelegation(),
    marketMicrostructure: true,
    normativaComA: true,
  };
  const delegated = applyGranularDelegation(highGapSnap, policy, delegation);
  assert.equal(delegated.delegatedBlocks.length, 2);
  // Manual non-delegated levers remain untouched
  assert.equal(delegated.effectivePolicy.policyRateTna, policy.policyRateTna);
  assert.equal(delegated.effectivePolicy.reserveRequirementPct, policy.reserveRequirementPct);
  // Delegated microstructure auto-calibrated
  assert.equal(
    delegated.effectiveSnapshot.microstructure?.fciCaucionCapPct,
    computeAutopilotMicrostructure(highGapSnap).microstructure.fciCaucionCapPct
  );
});

test('End-to-end calculateBaseTurn integrates Etapa 7 cleanly and Sandbox provincial-scrip preset works', () => {
  const { snapshot, policy } = makeBaseContext();
  const shockCfg = getScenarioConfigById('herencia-critica').initialShock;

  const sandboxRes = applySandboxManualShock(snapshot, 'provincial-scrip', [0, 0, 0]);
  assert.equal(sandboxRes.updatedSnapshot.provincialQuasiCurrency?.active, true);

  const turnRes = calculateBaseTurn(sandboxRes.updatedSnapshot, policy, shockCfg, {
    trailingMonthlyInflations: [8, 7, 6],
    unsterilizedLagQueueTrn: [0, 0, 0],
    activeRofexContracts: [],
    activeAgreement: null,
    imfWaiversUsed: 0,
  });
  assert.ok(turnRes.nextBaseSnapshot.crowdingOut);
  assert.ok(turnRes.nextBaseSnapshot.institutionalCapital);
  assert.ok((turnRes.nextBaseSnapshot.offTheRecordIntel?.length ?? 0) >= 2);
});
