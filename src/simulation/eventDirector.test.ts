import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateBaseTurn,
  computeDynamicEventProbability,
  createInitialEventDirectorState,
  createSeededEventRng,
  evaluateEventDirectorTurn,
  generateRandomWorldSeed,
  normalizeEventDirectorState,
  resolveSystemicEventChoice,
  rollHiddenWorldMutators,
  sanitizeSnapshot,
  SYSTEMIC_EVENTS_CATALOG,
} from '../engine/macroEngine';
import { SCENARIOS } from './scenarios';
import type {
  ClimaCicloMutator,
  ClimaSocialPoliticoMutator,
  ContextoGlobalMutator,
  MacroSnapshot,
  SystemicEventCategory,
} from './types';

function makeSnapshot(overrides: Partial<MacroSnapshot> = {}): MacroSnapshot {
  const base = SCENARIOS['herencia-critica'].initialState;
  return sanitizeSnapshot({
    ...base,
    ...overrides,
  });
}

test('worldSeed generates unique seeds and produces distinct multi-turn event sequences across runs', () => {
  const seeds = new Set<string>();
  for (let i = 0; i < 12; i++) {
    seeds.add(generateRandomWorldSeed());
  }
  assert.ok(seeds.size >= 10, `Expected unique worldSeeds, got ${seeds.size}/12`);

  const runTrajectory = (seed: string) => {
    let snap = makeSnapshot({
      worldSeed: seed,
      eventDirector: createInitialEventDirectorState(seed),
      pendingSystemicEvent: null,
    });
    const trace: string[] = [];
    for (let m = 2; m <= 25; m++) {
      snap = sanitizeSnapshot({ ...snap, month: m, dateLabel: `Mes ${m}` });
      const ev = evaluateEventDirectorTurn(snap);
      snap = sanitizeSnapshot({
        ...snap,
        eventDirector: ev.nextDirectorState,
        pendingSystemicEvent: ev.triggeredEvent,
      });
      if (ev.triggeredEvent) {
        trace.push(`${m}:${ev.triggeredEvent.id}`);
        const resolved = resolveSystemicEventChoice(snap, ev.triggeredEvent.options[0].id);
        snap = sanitizeSnapshot(resolved.updatedSnapshot);
      }
    }
    return trace;
  };

  const traceA = runTrajectory('WLD-ALPHA-1001');
  const traceB = runTrajectory('WLD-BETA-9927');
  assert.ok(traceA.length >= 4, `Expected multiple events in 24 turns for Run A (got ${traceA.length})`);
  assert.ok(traceB.length >= 4, `Expected multiple events in 24 turns for Run B (got ${traceB.length})`);
  assert.notDeepEqual(traceA, traceB, 'Different worldSeeds must produce different event sequences/timings');
});

test('rollHiddenWorldMutators covers all hidden mutator axes and measurably skews event family probabilities', () => {
  const climaSeen = new Set<ClimaCicloMutator>();
  const globalSeen = new Set<ContextoGlobalMutator>();
  const socialSeen = new Set<ClimaSocialPoliticoMutator>();

  for (let i = 0; i < 80; i++) {
    const m = rollHiddenWorldMutators(`WLD-SAMPLE-${i * 37 + 11}`);
    climaSeen.add(m.climaCiclo);
    globalSeen.add(m.contextoGlobal);
    socialSeen.add(m.climaSocialPolitico);
  }
  assert.equal(climaSeen.size, 3, 'All 3 climaCiclo mutators must be reachable');
  assert.equal(globalSeen.size, 3, 'All 3 contextoGlobal mutators must be reachable');
  assert.equal(socialSeen.size, 3, 'All 3 climaSocialPolitico mutators must be reachable');

  const sampleCategoryCounts = (
    mutators: {
      climaCiclo: ClimaCicloMutator;
      contextoGlobal: ContextoGlobalMutator;
      climaSocialPolitico: ClimaSocialPoliticoMutator;
    },
    trials = 120
  ) => {
    const counts: Record<SystemicEventCategory, number> = {
      CAMBIARIO: 0,
      FISCAL: 0,
      GREMIAL: 0,
      EXTERNO: 0,
      JUDICIAL: 0,
      PRODUCTIVO: 0,
      CISNE_NEGRO: 0,
      CISNE_BLANCO: 0,
    };
    const rng = createSeededEventRng(
      `MONTECARLO-${mutators.climaCiclo}-${mutators.contextoGlobal}-${mutators.climaSocialPolitico}`
    );
    for (let i = 0; i < trials; i++) {
      const director = {
        ...createInitialEventDirectorState(`MC-${i}`),
        mutators,
      };
      const snap = makeSnapshot({
        month: 8,
        worldSeed: director.worldSeed,
        eventDirector: director,
        fxGap: 24,
        netReservesUsdM: 1200,
        politicalTension: 55,
      });
      // Force event trigger roll (< 0.35) while letting category/event weight pick use rng
      let firstCall = true;
      const ev = evaluateEventDirectorTurn(snap, {
        eventRandomFn: () => {
          if (firstCall) {
            firstCall = false;
            return 0.01;
          }
          return rng();
        },
      });
      if (ev.triggeredEvent) {
        counts[ev.triggeredEvent.category] += 1;
      }
    }
    return counts;
  };

  const droughtCounts = sampleCategoryCounts({
    climaCiclo: 'LA_NINA_SEVERA',
    contextoGlobal: 'ESTABLE',
    climaSocialPolitico: 'EQUILIBRADO',
  });
  const recordHarvestCounts = sampleCategoryCounts({
    climaCiclo: 'COSECHA_RECORD',
    contextoGlobal: 'VIENTO_DE_COLA',
    climaSocialPolitico: 'CONSENSUAL',
  });

  assert.ok(
    recordHarvestCounts.CISNE_BLANCO > droughtCounts.CISNE_BLANCO,
    `COSECHA_RECORD + VIENTO_DE_COLA should generate more CISNE_BLANCO (${recordHarvestCounts.CISNE_BLANCO}) than LA_NINA_SEVERA (${droughtCounts.CISNE_BLANCO})`
  );

  const conflictCounts = sampleCategoryCounts({
    climaCiclo: 'NEUTRO',
    contextoGlobal: 'ESTABLE',
    climaSocialPolitico: 'CONFLICTIVIDAD_ALTA',
  });
  const consensualCounts = sampleCategoryCounts({
    climaCiclo: 'NEUTRO',
    contextoGlobal: 'ESTABLE',
    climaSocialPolitico: 'CONSENSUAL',
  });

  assert.ok(
    conflictCounts.GREMIAL + conflictCounts.JUDICIAL >
      consensualCounts.GREMIAL + consensualCounts.JUDICIAL,
    `CONFLICTIVIDAD_ALTA should boost GREMIAL+JUDICIAL (${conflictCounts.GREMIAL + conflictCounts.JUDICIAL}) vs CONSENSUAL (${consensualCounts.GREMIAL + consensualCounts.JUDICIAL})`
  );
});

test('computeDynamicEventProbability stays strictly in [0.35, 0.65] and rises with macro tension', () => {
  const calmSnap = makeSnapshot({
    fxGap: 3,
    netReservesUsdM: 9500,
    monthlyInflation: 1.8,
    politicalTension: 22,
    credibility: 84,
    inflacionReprimida: 1.0,
    seguridadJuridica: 78,
  });
  const crisisSnap = makeSnapshot({
    fxGap: 68,
    netReservesUsdM: -3500,
    monthlyInflation: 11.5,
    politicalTension: 82,
    credibility: 24,
    inflacionReprimida: 16.0,
    seguridadJuridica: 26,
  });

  const pCalm = computeDynamicEventProbability(calmSnap);
  const pCrisis = computeDynamicEventProbability(crisisSnap);

  assert.ok(pCalm >= 0.35 && pCalm <= 0.65, `Calm probability out of [0.35, 0.65]: ${pCalm}`);
  assert.ok(pCrisis >= 0.35 && pCrisis <= 0.65, `Crisis probability out of [0.35, 0.65]: ${pCrisis}`);
  assert.ok(pCrisis > pCalm, `Crisis probability (${pCrisis}) must exceed calm probability (${pCalm})`);
});

test('resolving a critical event activates a 1–2 turn silence window that blocks normal random draws', () => {
  const criticalDef = SYSTEMIC_EVENTS_CATALOG.find((e) => e.severity === 'critical' && !e.isFollowUpOnly);
  assert.ok(criticalDef, 'Catalog must include at least one non-followup critical event');

  const director = createInitialEventDirectorState('WLD-SILENCE-TEST');
  const snapWithCritical = makeSnapshot({
    month: 6,
    worldSeed: director.worldSeed,
    eventDirector: director,
    pendingSystemicEvent: {
      id: criticalDef.id,
      instanceId: `${criticalDef.id}-m6`,
      month: 6,
      dateLabel: 'Mes 6',
      category: criticalDef.category,
      severity: 'critical',
      isUnique: criticalDef.isUnique,
      isFollowUp: false,
      title: criticalDef.title,
      summary: criticalDef.summary,
      sourceDesk: criticalDef.sourceDesk,
      triggerReason: 'Test critical event',
      playerRole: 'bcra-president',
      options: criticalDef.buildOptions('bcra-president', makeSnapshot()),
    },
  });

  // Choose an option without followUpEventId if available so silence window is tested cleanly
  const opt =
    snapWithCritical.pendingSystemicEvent!.options.find((o) => !o.followUpEventId) ??
    snapWithCritical.pendingSystemicEvent!.options[0];

  const resolved = resolveSystemicEventChoice(snapWithCritical, opt.id, () => 0.9); // rolls 2 turns of silence
  assert.equal(resolved.executed, true);
  assert.equal(resolved.updatedSnapshot.pendingSystemicEvent, null);
  const silence = resolved.updatedSnapshot.eventDirector!.silenceTurnsRemaining;
  assert.ok(silence === 1 || silence === 2, `Expected silence window of 1–2 turns, got ${silence}`);
  assert.equal(silence, 2, 'rng 0.9 should yield 2 silence turns');

  // Next turn: even with eventRandomFn = () => 0.0, silence window blocks random draw
  const turn7Snap = sanitizeSnapshot({ ...resolved.updatedSnapshot, month: 7, dateLabel: 'Mes 7' });
  const eval7 = evaluateEventDirectorTurn(turn7Snap, { eventRandomFn: () => 0.0 });
  assert.equal(eval7.triggeredEvent, null, 'Silence turn 1 must block random event triggers');
  assert.equal(eval7.nextDirectorState.silenceTurnsRemaining, 1);

  const turn8Snap = sanitizeSnapshot({
    ...turn7Snap,
    month: 8,
    dateLabel: 'Mes 8',
    eventDirector: eval7.nextDirectorState,
  });
  const eval8 = evaluateEventDirectorTurn(turn8Snap, { eventRandomFn: () => 0.0 });
  assert.equal(eval8.triggeredEvent, null, 'Silence turn 2 must block random event triggers');
  assert.equal(eval8.nextDirectorState.silenceTurnsRemaining, 0);

  // Turn 9: silence expired, random draw can fire again
  const turn9Snap = sanitizeSnapshot({
    ...turn8Snap,
    month: 9,
    dateLabel: 'Mes 9',
    eventDirector: eval8.nextDirectorState,
  });
  const eval9 = evaluateEventDirectorTurn(turn9Snap, { eventRandomFn: () => 0.01 });
  assert.ok(eval9.triggeredEvent !== null, 'After silence window expires, events can trigger again');
});

test('memory enforces unique non-repetition, 10–16 turn recurring cooldowns, and no consecutive same category', () => {
  const uniqueIds = new Set(SYSTEMIC_EVENTS_CATALOG.filter((e) => e.isUnique).map((e) => e.id));
  let snap = makeSnapshot({
    worldSeed: 'WLD-COOLDOWN-48M',
    eventDirector: createInitialEventDirectorState('WLD-COOLDOWN-48M'),
    fxGap: 30,
    netReservesUsdM: 800,
    politicalTension: 60,
  });

  const occurrencesById = new Map<string, number[]>();
  const nonFollowUpCategories: SystemicEventCategory[] = [];
  const rng = createSeededEventRng('WLD-COOLDOWN-48M-DRAW');

  for (let m = 2; m <= 49; m++) {
    snap = sanitizeSnapshot({ ...snap, month: m, dateLabel: `Mes ${m}` });
    // High trigger rate to stress-test cooldowns and non-repetition thoroughly
    let first = true;
    const ev = evaluateEventDirectorTurn(snap, {
      eventRandomFn: () => {
        if (first) {
          first = false;
          return 0.02;
        }
        return rng();
      },
    });
    snap = sanitizeSnapshot({
      ...snap,
      eventDirector: ev.nextDirectorState,
      pendingSystemicEvent: ev.triggeredEvent,
    });

    if (ev.triggeredEvent) {
      const evt = ev.triggeredEvent;
      const list = occurrencesById.get(evt.id) ?? [];
      list.push(m);
      occurrencesById.set(evt.id, list);

      if (!evt.isFollowUp) {
        if (nonFollowUpCategories.length > 0) {
          const prevCat = nonFollowUpCategories[nonFollowUpCategories.length - 1];
          assert.notEqual(
            evt.category,
            prevCat,
            `Two consecutive non-followup events shared category ${evt.category} at month ${m}`
          );
        }
        nonFollowUpCategories.push(evt.category);
      }

      // Pick an option without followUp where possible to isolate random director rules
      const chosen = evt.options.find((o) => !o.followUpEventId) ?? evt.options[0];
      const res = resolveSystemicEventChoice(snap, chosen.id, rng);
      snap = sanitizeSnapshot(res.updatedSnapshot);
    }
  }

  assert.ok(nonFollowUpCategories.length >= 12, `Expected >= 12 random events over 48 turns, got ${nonFollowUpCategories.length}`);

  for (const [eventId, months] of occurrencesById.entries()) {
    if (uniqueIds.has(eventId)) {
      assert.equal(months.length, 1, `Unique event "${eventId}" repeated on months ${months.join(', ')}`);
    } else if (months.length > 1) {
      for (let i = 1; i < months.length; i++) {
        const gap = months[i] - months[i - 1];
        assert.ok(
          gap >= 10,
          `Recurring event "${eventId}" violated 10–16 turn cooldown (gap ${gap} between M${months[i - 1]} and M${months[i]})`
        );
      }
    }
  }
});

test('branching followUpEventId schedules sequel 2–5 turns later and fires it with origin metadata', () => {
  // Find an event option that declares a followUpEventId
  let parentDef = SYSTEMIC_EVENTS_CATALOG[0];
  let branchingOptionId = '';
  let expectedFollowUpId = '';

  const probeSnap = makeSnapshot({ month: 5, playerRole: 'bcra-president' });
  for (const def of SYSTEMIC_EVENTS_CATALOG) {
    if (def.isFollowUpOnly) continue;
    const opts = def.buildOptions('bcra-president', probeSnap);
    const branchOpt = opts.find((o) => Boolean(o.followUpEventId));
    if (branchOpt && branchOpt.followUpEventId) {
      parentDef = def;
      branchingOptionId = branchOpt.id;
      expectedFollowUpId = branchOpt.followUpEventId;
      break;
    }
  }

  assert.ok(branchingOptionId && expectedFollowUpId, 'Catalog must contain branching options with followUpEventId');

  const director = createInitialEventDirectorState('WLD-BRANCH-ARC');
  const activeSnap = makeSnapshot({
    month: 5,
    dateLabel: 'Mes 5',
    worldSeed: director.worldSeed,
    eventDirector: director,
    pendingSystemicEvent: {
      id: parentDef.id,
      instanceId: `${parentDef.id}-m5`,
      month: 5,
      dateLabel: 'Mes 5',
      category: parentDef.category,
      severity: parentDef.severity,
      isUnique: parentDef.isUnique,
      isFollowUp: false,
      title: parentDef.title,
      summary: parentDef.summary,
      sourceDesk: parentDef.sourceDesk,
      triggerReason: 'Test branching origin',
      playerRole: 'bcra-president',
      options: parentDef.buildOptions('bcra-president', probeSnap),
    },
  });

  const resolved = resolveSystemicEventChoice(activeSnap, branchingOptionId, () => 0.45);
  assert.ok(resolved.scheduledFollowUp, 'Branching option must schedule a followUp event');
  assert.equal(resolved.scheduledFollowUp!.eventId, expectedFollowUpId);
  const delay = resolved.scheduledFollowUp!.targetMonth - 5;
  assert.ok(delay >= 2 && delay <= 5, `Follow-up delay must be in [2, 5], got ${delay}`);

  // Advance turns with random draws suppressed (rng = 0.99) until targetMonth
  let cur = sanitizeSnapshot(resolved.updatedSnapshot);
  let firedFollowUp = null;
  for (let m = 6; m <= resolved.scheduledFollowUp!.targetMonth; m++) {
    cur = sanitizeSnapshot({ ...cur, month: m, dateLabel: `Mes ${m}` });
    const ev = evaluateEventDirectorTurn(cur, { eventRandomFn: () => 0.99 });
    cur = sanitizeSnapshot({
      ...cur,
      eventDirector: ev.nextDirectorState,
      pendingSystemicEvent: ev.triggeredEvent,
    });
    if (m < resolved.scheduledFollowUp!.targetMonth) {
      assert.equal(ev.triggeredEvent, null, `Follow-up must not fire early on month ${m}`);
    } else {
      firedFollowUp = ev.triggeredEvent;
    }
  }

  assert.ok(firedFollowUp, 'Scheduled follow-up must trigger on targetMonth');
  assert.equal(firedFollowUp!.id, expectedFollowUpId);
  assert.equal(firedFollowUp!.isFollowUp, true);
  assert.equal(firedFollowUp!.followUpOriginTitle, parentDef.title);
});

test('events adapt operational choices to both Presidente del BCRA and Ministro de Economía roles', () => {
  const baseSnap = makeSnapshot({ month: 7 });
  let dualRoleCount = 0;
  let dualRoleAdaptedCount = 0;
  let exclusiveRoleCount = 0;

  for (const def of SYSTEMIC_EVENTS_CATALOG) {
    if (def.eligibleRoles.length === 2) {
      dualRoleCount += 1;
      const bcraOpts = def.buildOptions('bcra-president', {
        ...baseSnap,
        playerRole: 'bcra-president',
      });
      const ministerOpts = def.buildOptions('economy-minister', {
        ...baseSnap,
        playerRole: 'economy-minister',
      });

      assert.ok(bcraOpts.length >= 2 && bcraOpts.length <= 3, `${def.id} BCRA should have 2–3 options`);
      assert.ok(
        ministerOpts.length >= 2 && ministerOpts.length <= 3,
        `${def.id} Minister should have 2–3 options`
      );

      const bcraSig = bcraOpts.map((o) => `${o.label}|${o.jurisdictionTag}`).join('||');
      const minSig = ministerOpts.map((o) => `${o.label}|${o.jurisdictionTag}`).join('||');
      if (bcraSig !== minSig) {
        dualRoleAdaptedCount += 1;
      }
    } else {
      exclusiveRoleCount += 1;
      const onlyRole = def.eligibleRoles[0];
      const opts = def.buildOptions(onlyRole, { ...baseSnap, playerRole: onlyRole });
      assert.ok(opts.length >= 2 && opts.length <= 3, `${def.id} (${onlyRole}) should have 2–3 options`);
      if (def.roleCompatibility) {
        assert.equal(
          def.roleCompatibility,
          onlyRole === 'bcra-president' ? 'BCRA' : 'MINISTRO',
          `${def.id} roleCompatibility must match eligibleRoles`
        );
      }
    }
  }

  assert.ok(dualRoleCount >= 20, `Expected >= 20 dual-role events, got ${dualRoleCount}`);
  assert.ok(exclusiveRoleCount >= 10, `Expected >= 10 single-role specialized events, got ${exclusiveRoleCount}`);
  assert.equal(
    dualRoleAdaptedCount,
    dualRoleCount,
    'Every dual-role (AMBOS) systemic event in the catalog must adapt its choices/jurisdiction tags between BCRA and Ministro roles'
  );
});

test('calculateBaseTurn integrates Event Director cleanly and respects isPreview and disableEventDirector', () => {
  const cfg = SCENARIOS['herencia-critica'];
  const policyWithStatement = { ...cfg.initialPolicy, statement: '' };
  const start = sanitizeSnapshot({
    ...cfg.initialState,
    worldSeed: 'WLD-BASE-TURN-1',
    eventDirector: createInitialEventDirectorState('WLD-BASE-TURN-1'),
    pendingSystemicEvent: null,
  });

  const previewCalc = calculateBaseTurn(start, policyWithStatement, cfg.initialShock, {
    trailingMonthlyInflations: cfg.trailingMonthlyInflations,
    unsterilizedLagQueueTrn: [],
    activeRofexContracts: [],
    activeAgreement: null,
    isPreview: true,
    eventRandomFn: () => 0.0,
  });
  assert.equal(
    previewCalc.nextBaseSnapshot.pendingSystemicEvent,
    null,
    'isPreview must never trigger a systemic event'
  );

  const disabledCalc = calculateBaseTurn(start, policyWithStatement, cfg.initialShock, {
    trailingMonthlyInflations: cfg.trailingMonthlyInflations,
    unsterilizedLagQueueTrn: [],
    activeRofexContracts: [],
    activeAgreement: null,
    disableEventDirector: true,
    eventRandomFn: () => 0.0,
  });
  assert.equal(
    disabledCalc.nextBaseSnapshot.pendingSystemicEvent,
    null,
    'disableEventDirector must suppress systemic events'
  );

  const liveCalc = calculateBaseTurn(start, policyWithStatement, cfg.initialShock, {
    trailingMonthlyInflations: cfg.trailingMonthlyInflations,
    unsterilizedLagQueueTrn: [],
    activeRofexContracts: [],
    activeAgreement: null,
    eventRandomFn: () => 0.01,
  });
  assert.ok(
    liveCalc.nextBaseSnapshot.pendingSystemicEvent !== null,
    'Live turn with favorable roll must trigger a systemic event dynamically on any turn'
  );
  assert.equal(liveCalc.nextBaseSnapshot.worldSeed, 'WLD-BASE-TURN-1');
  assert.ok(
    normalizeEventDirectorState(liveCalc.nextBaseSnapshot.eventDirector).triggeredEventIds.includes(
      liveCalc.nextBaseSnapshot.pendingSystemicEvent!.id
    )
  );
});
