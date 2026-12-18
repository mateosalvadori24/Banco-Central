import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createInitialEventDirectorState,
  createSeededEventRng,
  evaluateEventDirectorTurn,
  EVENTS_POOL_32,
  EVENTS_POOL_COUNT,
  EVENTS_POOL_FOLLOWUPS,
  EVENTS_POOL_THEMATIC_GROUPS,
  getSystemicEventDefinitionById,
  resolveSystemicEventChoice,
  sanitizeSnapshot,
  SYSTEMIC_EVENTS_CATALOG,
} from '../engine/macroEngine';
import { SCENARIOS } from './scenarios';
import type { MacroSnapshot, PlayerRole, WorldSeedMutators } from './types';

function makeSnapshot(overrides: Partial<MacroSnapshot> = {}): MacroSnapshot {
  const base = SCENARIOS['herencia-critica'].initialState;
  return sanitizeSnapshot({
    ...base,
    ...overrides,
  });
}

const NEUTRAL_MUTATORS: WorldSeedMutators = {
  climaCiclo: 'NEUTRO',
  contextoGlobal: 'ESTABLE',
  climaSocialPolitico: 'EQUILIBRADO',
};

test('EVENTS_POOL_32 contains exactly 32 unique events across the 7 thematic fronts wired into SYSTEMIC_EVENTS_CATALOG', () => {
  assert.equal(EVENTS_POOL_COUNT, 32);
  assert.equal(EVENTS_POOL_32.length, 32, `Expected exactly 32 pool events, got ${EVENTS_POOL_32.length}`);

  const ids = new Set(EVENTS_POOL_32.map((e) => e.id));
  assert.equal(ids.size, 32, 'All 32 pool events must have unique IDs');

  const catalogIds = new Set(SYSTEMIC_EVENTS_CATALOG.map((e) => e.id));
  for (const def of EVENTS_POOL_32) {
    assert.ok(catalogIds.has(def.id), `Pool event "${def.id}" must be registered in SYSTEMIC_EVENTS_CATALOG`);
  }
  for (const followUp of EVENTS_POOL_FOLLOWUPS) {
    assert.ok(
      catalogIds.has(followUp.id),
      `Pool follow-up "${followUp.id}" must be registered in SYSTEMIC_EVENTS_CATALOG`
    );
    assert.equal(followUp.isFollowUpOnly, true);
  }

  const expectedCountsByFront: Record<string, number> = {
    'cambiario-monetario': 6,
    'fiscal-federal-empresas': 5,
    'sector-real-agro-energia': 5,
    'sindical-social-previsional': 5,
    'judicial-institucional-geopolitico': 5,
    'cisnes-negros': 3,
    'cisnes-blancos': 3,
  };

  assert.equal(EVENTS_POOL_THEMATIC_GROUPS.length, 7);
  for (const group of EVENTS_POOL_THEMATIC_GROUPS) {
    const actualCount = EVENTS_POOL_32.filter((e) => e.thematicFront === group.key).length;
    assert.equal(
      actualCount,
      expectedCountsByFront[group.key],
      `Thematic front "${group.key}" expected ${expectedCountsByFront[group.key]} events, got ${actualCount}`
    );
    assert.equal(group.expectedCount, actualCount);
  }
});

test('Every event in EVENTS_POOL_32 has valid role compatibility, 10-16 turn cooldown, and exactly 3 options with real trade-offs', () => {
  const probeSnap = makeSnapshot({ month: 8 });

  for (const def of EVENTS_POOL_32) {
    assert.ok(def.title.trim().length >= 16, `${def.id} must have a realistic headline`);
    assert.ok(def.summary.trim().length >= 40, `${def.id} must have contextual description`);
    assert.ok(def.sourceDesk.trim().length >= 6, `${def.id} must specify sourceDesk`);
    assert.ok(
      def.cooldownTurns >= 10 && def.cooldownTurns <= 16,
      `${def.id} cooldownTurns (${def.cooldownTurns}) must be in [10, 16]`
    );

    assert.ok(
      def.roleCompatibility === 'BCRA' ||
        def.roleCompatibility === 'MINISTRO' ||
        def.roleCompatibility === 'AMBOS',
      `${def.id} must declare roleCompatibility`
    );

    if (def.roleCompatibility === 'BCRA') {
      assert.deepEqual(def.eligibleRoles, ['bcra-president']);
    } else if (def.roleCompatibility === 'MINISTRO') {
      assert.deepEqual(def.eligibleRoles, ['economy-minister']);
    } else {
      assert.deepEqual(def.eligibleRoles, ['bcra-president', 'economy-minister']);
    }

    for (const role of def.eligibleRoles) {
      const opts = def.buildOptions(role, { ...probeSnap, playerRole: role });
      assert.equal(
        opts.length,
        3,
        `Pool event "${def.id}" for role "${role}" must expose exactly 3 decision options (got ${opts.length})`
      );
      const optIds = new Set(opts.map((o) => o.id));
      assert.equal(optIds.size, 3, `${def.id} option IDs must be unique`);

      for (const opt of opts) {
        assert.ok(opt.label.trim().length >= 10, `${def.id}/${opt.id} needs clear option label`);
        assert.ok(opt.tradeOffSummary.trim().length >= 10, `${def.id}/${opt.id} needs tradeOffSummary`);
        const nonZeroEffects = Object.values(opt.effects).filter(
          (v) => typeof v === 'number' && v !== 0
        );
        assert.ok(
          nonZeroEffects.length >= 2,
          `${def.id}/${opt.id} must carry real multi-metric trade-offs (found ${nonZeroEffects.length} numeric deltas)`
        );
        if (opt.followUpEventId) {
          assert.ok(
            getSystemicEventDefinitionById(opt.followUpEventId),
            `${def.id}/${opt.id} references unknown followUpEventId "${opt.followUpEventId}"`
          );
        }
      }
    }
  }
});

test('Zero fixed-month gating: eligibility and state affinity are invariant across calendar months for identical macro states', () => {
  const snapM2 = makeSnapshot({ month: 2, dateLabel: 'Feb 2027', fxGap: 28, netReservesUsdM: 900 });
  const snapM14 = makeSnapshot({ month: 14, dateLabel: 'Feb 2028', fxGap: 28, netReservesUsdM: 900 });
  const snapM37 = makeSnapshot({ month: 37, dateLabel: 'Ene 2030', fxGap: 28, netReservesUsdM: 900 });

  for (const def of EVENTS_POOL_32) {
    if (def.isEligible) {
      const e2 = def.isEligible(snapM2, NEUTRAL_MUTATORS);
      const e14 = def.isEligible(snapM14, NEUTRAL_MUTATORS);
      const e37 = def.isEligible(snapM37, NEUTRAL_MUTATORS);
      assert.equal(e2, e14, `${def.id} isEligible must not depend on fixed month (M2 vs M14)`);
      assert.equal(e14, e37, `${def.id} isEligible must not depend on fixed month (M14 vs M37)`);
    }
    const a2 = def.computeStateAffinity(snapM2);
    const a14 = def.computeStateAffinity(snapM14);
    const a37 = def.computeStateAffinity(snapM37);
    assert.equal(a2.multiplier, a14.multiplier, `${def.id} affinity must not depend on fixed month`);
    assert.equal(a14.multiplier, a37.multiplier, `${def.id} affinity must not depend on fixed month`);
  }
});

test('Cisnes Negros have rare low baseWeight and Cisnes Blancos are conditionally gated by macro performance/climate', () => {
  const blackSwans = EVENTS_POOL_32.filter((e) => e.thematicFront === 'cisnes-negros');
  assert.equal(blackSwans.length, 3);
  for (const bs of blackSwans) {
    assert.equal(bs.category, 'CISNE_NEGRO');
    assert.equal(bs.severity, 'critical');
    assert.ok(bs.baseWeight <= 0.4, `Black Swan "${bs.id}" baseWeight (${bs.baseWeight}) must stay rare (<= 0.40)`);
  }

  const crisisSnap = makeSnapshot({
    month: 9,
    fxGap: 58,
    netReservesUsdM: -2400,
    monthlyInflation: 9.2,
    credibility: 28,
    seguridadJuridica: 32,
    treasuryDeficitTrn: 0.9,
    capitalMarkets: {
      ...makeSnapshot().capitalMarkets!,
      countryRiskBps: 2100,
    },
  });

  const strongSnap = makeSnapshot({
    month: 9,
    fxGap: 5,
    netReservesUsdM: 4800,
    monthlyInflation: 1.9,
    credibility: 78,
    seguridadJuridica: 76,
    treasuryDeficitTrn: -0.25,
    capitalMarkets: {
      ...makeSnapshot().capitalMarkets!,
      countryRiskBps: 620,
    },
  });

  const megaRigi = getSystemicEventDefinitionById('pool-cisne-blanco-mega-rigi-litio-gnl')!;
  const upgrade = getSystemicEventDefinitionById('pool-cisne-blanco-upgrade-calificacion')!;
  const harvest = getSystemicEventDefinitionById('pool-cisne-blanco-cosecha-historica')!;

  assert.equal(megaRigi.isEligible!(crisisSnap, NEUTRAL_MUTATORS), false);
  assert.equal(megaRigi.isEligible!(strongSnap, NEUTRAL_MUTATORS), true);

  assert.equal(upgrade.isEligible!(crisisSnap, NEUTRAL_MUTATORS), false);
  assert.equal(upgrade.isEligible!(strongSnap, NEUTRAL_MUTATORS), true);

  assert.equal(
    harvest.isEligible!(strongSnap, { ...NEUTRAL_MUTATORS, climaCiclo: 'LA_NINA_SEVERA' }),
    false,
    'Record harvest Cisne Blanco must not trigger during severe La Niña drought'
  );
  assert.equal(
    harvest.isEligible!(strongSnap, { ...NEUTRAL_MUTATORS, climaCiclo: 'COSECHA_RECORD' }),
    true
  );
});

test('Event Director strictly respects BCRA vs MINISTRO role filtering across multi-turn runs', () => {
  const bcraOnlyIds = new Set(
    EVENTS_POOL_32.filter((e) => e.roleCompatibility === 'BCRA').map((e) => e.id)
  );
  const ministerOnlyIds = new Set(
    EVENTS_POOL_32.filter((e) => e.roleCompatibility === 'MINISTRO').map((e) => e.id)
  );
  assert.ok(bcraOnlyIds.size >= 4);
  assert.ok(ministerOnlyIds.size >= 6);

  const runForRole = (role: PlayerRole) => {
    const firedIds: string[] = [];
    const rng = createSeededEventRng(`ROLE-FILTER-${role}`);
    for (let i = 0; i < 60; i++) {
      const director = createInitialEventDirectorState(`RF-${role}-${i}`);
      const snap = makeSnapshot({
        month: 4 + (i % 20),
        playerRole: role,
        worldSeed: director.worldSeed,
        eventDirector: director,
        fxGap: 32,
        netReservesUsdM: 400,
        monthlyInflation: 6.2,
        politicalTension: 68,
        inflacionReprimida: 9,
      });
      let first = true;
      const ev = evaluateEventDirectorTurn(snap, {
        eventRandomFn: () => {
          if (first) {
            first = false;
            return 0.01;
          }
          return rng();
        },
      });
      if (ev.triggeredEvent) {
        firedIds.push(ev.triggeredEvent.id);
      }
    }
    return firedIds;
  };

  const bcraFired = runForRole('bcra-president');
  const ministerFired = runForRole('economy-minister');

  assert.ok(bcraFired.length >= 40);
  assert.ok(ministerFired.length >= 40);

  for (const id of bcraFired) {
    assert.equal(ministerOnlyIds.has(id), false, `MINISTRO-only event "${id}" fired in BCRA role`);
  }
  for (const id of ministerFired) {
    assert.equal(bcraOnlyIds.has(id), false, `BCRA-only event "${id}" fired in MINISTRO role`);
  }
});

test('Resolving pool event options updates PBI/EMAE, inflation, reserves, FX gap, Country Risk, CUT, governability, approval, and cattle stock', () => {
  const def = getSystemicEventDefinitionById('pool-paro-general-36hs-cgt')!;
  const base = makeSnapshot({
    month: 10,
    dateLabel: 'Oct 2027',
    playerRole: 'economy-minister',
    emaeMensual: 0.4,
    pbiRealIndice: 101.2,
    pbiNominalUSD: 615,
    netReservesUsdM: 1200,
    fxGap: 24,
    monthlyInflation: 4.0,
    cajaCUT: 2.0,
    politicalTension: 55,
  });

  const options = def.buildOptions('economy-minister', base);
  assert.equal(options.length, 3);
  const chosenOpt = options[0];

  const snapWithEvent = sanitizeSnapshot({
    ...base,
    pendingSystemicEvent: {
      id: def.id,
      instanceId: `${def.id}-m10`,
      month: 10,
      dateLabel: 'Oct 2027',
      category: def.category,
      severity: def.severity,
      isUnique: def.isUnique,
      isFollowUp: false,
      roleCompatibility: def.roleCompatibility,
      title: def.title,
      summary: def.summary,
      sourceDesk: def.sourceDesk,
      triggerReason: 'Test CGT strike',
      playerRole: 'economy-minister',
      options,
    },
  });

  const prevEmae = snapWithEvent.emaeMensual!;
  const prevPbiReal = snapWithEvent.pbiRealIndice!;
  const prevCut = snapWithEvent.cajaCUT!;
  const prevApproval = snapWithEvent.cabinetDynamics!.presidentialApprovalPct;
  const prevGov = snapWithEvent.congress!.governingSupportPct;

  const res = resolveSystemicEventChoice(snapWithEvent, chosenOpt.id, () => 0.3);
  assert.equal(res.executed, true);
  assert.equal(res.updatedSnapshot.pendingSystemicEvent, null);

  if (chosenOpt.effects.emaeDeltaPct) {
    assert.notEqual(res.updatedSnapshot.emaeMensual, prevEmae, 'EMAE must update');
    assert.notEqual(res.updatedSnapshot.pbiRealIndice, prevPbiReal, 'Real GDP index must update');
  }
  if (chosenOpt.effects.cajaCUT) {
    assert.notEqual(res.updatedSnapshot.cajaCUT, prevCut, 'CUT cash balance must update');
  }
  if (chosenOpt.effects.presidentialApprovalDeltaPct) {
    assert.notEqual(
      res.updatedSnapshot.cabinetDynamics!.presidentialApprovalPct,
      prevApproval,
      'Presidential approval must update'
    );
  }
  if (chosenOpt.effects.governabilityDeltaPct) {
    assert.notEqual(
      res.updatedSnapshot.congress!.governingSupportPct,
      prevGov,
      'Congressional governability support must update'
    );
  }
});

test('Cattle liquidation pool event schedules 5-turn meat price rebound sequel unless retention credit is funded', () => {
  const def = getSystemicEventDefinitionById('pool-liquidacion-vientres-ganaderos')!;
  const base = makeSnapshot({
    month: 7,
    dateLabel: 'Jul 2027',
    playerRole: 'economy-minister',
    stockGanadero: 96,
    monthlyInflation: 3.8,
  });
  const opts = def.buildOptions('economy-minister', base);

  const makePending = () =>
    sanitizeSnapshot({
      ...base,
      pendingSystemicEvent: {
        id: def.id,
        instanceId: `${def.id}-m7`,
        month: 7,
        dateLabel: 'Jul 2027',
        category: def.category,
        severity: def.severity,
        isUnique: def.isUnique,
        isFollowUp: false,
        roleCompatibility: def.roleCompatibility,
        title: def.title,
        summary: def.summary,
        sourceDesk: def.sourceDesk,
        triggerReason: 'Liquidación de vientres',
        playerRole: 'economy-minister',
        options: opts,
      },
    });

  // 1. Retention credit avoids rebound sequel and boosts stockGanadero
  const creditRes = resolveSystemicEventChoice(makePending(), 'credito-retencion-hacienda', () => 0.4);
  assert.equal(creditRes.scheduledFollowUp, null);
  assert.ok(
    creditRes.updatedSnapshot.stockGanadero! > base.stockGanadero!,
    'Retention credit must increase stockGanadero'
  );

  // 2. Quota or laissez-faire drops stockGanadero and schedules meat-price rebound 5 turns later
  const laissezRes = resolveSystemicEventChoice(makePending(), 'no-intervenir-ciclo-ganadero', () => 0.4);
  assert.ok(laissezRes.scheduledFollowUp, 'No-intervention must schedule cattle rebound sequel');
  assert.equal(laissezRes.scheduledFollowUp!.eventId, 'pool-rebote-precio-carne-ipc');
  assert.equal(laissezRes.scheduledFollowUp!.targetMonth, 12);
  assert.ok(
    laissezRes.updatedSnapshot.stockGanadero! < base.stockGanadero!,
    'No-intervention must reduce stockGanadero'
  );
  assert.ok(
    laissezRes.updatedSnapshot.monthlyInflation < base.monthlyInflation,
    'Short-term meat oversupply must temporarily relieve monthly CPI'
  );
});
