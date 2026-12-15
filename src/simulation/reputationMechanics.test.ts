import assert from 'node:assert/strict';
import test from 'node:test';
import {
  activateExportDollarRegime,
  applyMarketEvaluation,
  type BaseTurnContext,
  calculateBaseTurn,
  CITY_LEAK_INCONSISTENCY_PENALTY_PTS,
  createCityLeakEvent,
  createInitialExportDollarState,
  estimateExportDollarInflowUsdM,
  evaluateManagementStyle,
  EXPORT_DOLLAR_COOLDOWN_MONTHS,
  EXPORT_DOLLAR_DURATION_TURNS,
  MANAGEMENT_STYLE_CATALOG,
  resolveCityLeakChoice,
  sanitizeSnapshot,
} from '../engine/macroEngine';
import { buildLiveTickerHeadlines } from './liveAnalysis';
import { createLiquidityAgreement, SCENARIOS, tnaToTem } from './scenarios';
import type { EconomicShock, MacroSnapshot, MarketEvaluation, PolicyDecision } from './types';

const NEUTRAL_SHOCK: EconomicShock = {
  id: 'neutral-test-shock',
  title: 'Estabilidad sin eventos exógenos',
  description: 'Escenario controlado para pruebas unitarias.',
  category: 'Financiero',
  severity: 'neutral',
  inflationPressure: 0,
  reservesImpactUsdM: 0,
  fxGapPressure: 0,
  activityImpact: 0,
  treasuryNeedDeltaBn: 0,
};

function makeBaseContext(overrides: Partial<BaseTurnContext> = {}): BaseTurnContext {
  return {
    trailingMonthlyInflations: [4.2, 4.1, 4.0],
    unsterilizedLagQueueTrn: [],
    activeRofexContracts: [],
    activeAgreement: null,
    disableRandomCityLeaks: true,
    disableRandomLegislativeBills: true,
    ...overrides,
  };
}

function makeBaseSnapshot(overrides: Partial<MacroSnapshot> = {}): MacroSnapshot {
  const base = SCENARIOS['estabilizacion-fragil'].initialState;
  return sanitizeSnapshot({
    ...base,
    month: 3,
    monthlyInflation: 4.0,
    remInflation3m: 4.2,
    policyRateTna: 55,
    policyRateTem: tnaToTem(55),
    netReservesUsdM: 3200,
    officialFx: 1000,
    financialFx: 1120,
    fxGap: 12,
    itcrm: 96,
    activityIndex: 98,
    credibility: 62,
    sectors: { economyMinistry: 65, banks: 68, exporters: 60 },
    exportDollar: createInitialExportDollarState(),
    ...overrides,
  });
}

function makeBasePolicy(overrides: Partial<PolicyDecision> = {}): PolicyDecision {
  return {
    policyRateTna: 55,
    activeRepoRateTna: 70,
    reserveRequirementPct: 25,
    exchangeRegime: 'crawling-peg',
    cepoLayers: {
      importQuotas: false,
      financialDollarIntervention: true,
      retailSavingsRestriction: true,
    },
    crawlingPegRatePct: 2.0,
    fxInterventionUsdM: 0,
    sterilizationPct: 100,
    sterilizationStrategy: 'absorb-quantity',
    rofexIntervention: 'none',
    treasuryAssistance: false,
    statement: '',
    ...overrides,
  };
}

test('Special Export Dollar delivers 2-turn +800..1400 USD M reserve inflow, unsterilized emission lag, 6-month cooldown, and IMF repeat penalty', () => {
  const startSnap = makeBaseSnapshot();
  const basePolicy = makeBasePolicy({ sterilizationPct: 0, sterilizationStrategy: 'fix-rate' });
  const sterilizedPolicy = makeBasePolicy({ sterilizationPct: 100, sterilizationStrategy: 'absorb-quantity' });

  const estInflow = estimateExportDollarInflowUsdM(startSnap);
  assert.ok(estInflow >= 800 && estInflow <= 1400, `Expected inflow in [800, 1400], got ${estInflow}`);

  const act1 = activateExportDollarRegime(startSnap, null);
  assert.equal(act1.activated, true);
  assert.equal(act1.imfPenaltyApplied, false);
  assert.equal(act1.updatedSnapshot.exportDollar?.remainingTurns, EXPORT_DOLLAR_DURATION_TURNS);
  assert.equal(act1.updatedSnapshot.exportDollar?.usesCount, 1);
  assert.equal(act1.updatedSnapshot.sectors.exporters, startSnap.sectors.exporters + 5);

  // Compare Turn 1 reserves with vs without Export Dollar
  const controlTurn1 = calculateBaseTurn(startSnap, basePolicy, NEUTRAL_SHOCK, makeBaseContext());
  const unsterilTurn1 = calculateBaseTurn(
    act1.updatedSnapshot,
    basePolicy,
    NEUTRAL_SHOCK,
    makeBaseContext()
  );
  const sterilTurn1 = calculateBaseTurn(
    act1.updatedSnapshot,
    sterilizedPolicy,
    NEUTRAL_SHOCK,
    makeBaseContext()
  );

  const reserveBoostTurn1 =
    unsterilTurn1.nextBaseSnapshot.netReservesUsdM - controlTurn1.nextBaseSnapshot.netReservesUsdM;
  assert.ok(
    reserveBoostTurn1 >= 750 && reserveBoostTurn1 <= 1500,
    `Expected Turn 1 reserve boost around [800..1400], got ${reserveBoostTurn1}`
  );
  assert.equal(unsterilTurn1.nextBaseSnapshot.exportDollar?.remainingTurns, 1);
  assert.ok(unsterilTurn1.exportDollarEvent?.includes('Turno 1/2'));
  assert.ok(
    unsterilTurn1.unsterilizedPesosTrn > sterilTurn1.unsterilizedPesosTrn,
    'Unsterilized Export Dollar should leave more unsterilized pesos than fully sterilized'
  );

  // Turn 2: unsterilized peso lag from Turn 1 pushes inflation/gap higher than sterilized path
  const unsterilTurn2 = calculateBaseTurn(
    unsterilTurn1.nextBaseSnapshot,
    basePolicy,
    NEUTRAL_SHOCK,
    makeBaseContext({ unsterilizedLagQueueTrn: unsterilTurn1.nextUnsterilizedLagQueueTrn })
  );
  const sterilTurn2 = calculateBaseTurn(
    sterilTurn1.nextBaseSnapshot,
    sterilizedPolicy,
    NEUTRAL_SHOCK,
    makeBaseContext({ unsterilizedLagQueueTrn: sterilTurn1.nextUnsterilizedLagQueueTrn })
  );

  assert.ok(
    unsterilTurn2.nextBaseSnapshot.monthlyInflation > sterilTurn2.nextBaseSnapshot.monthlyInflation,
    'Unsterilized Export Dollar pesos must pressure inflation on the following turn'
  );
  assert.ok(
    unsterilTurn2.nextBaseSnapshot.fxGap > sterilTurn2.nextBaseSnapshot.fxGap,
    'Unsterilized Export Dollar pesos must pressure FX gap on the following turn'
  );
  assert.equal(unsterilTurn2.nextBaseSnapshot.exportDollar?.remainingTurns, 0);
  assert.equal(
    unsterilTurn2.nextBaseSnapshot.exportDollar?.cooldownMonthsRemaining,
    EXPORT_DOLLAR_COOLDOWN_MONTHS
  );

  // Attempting to reactivate during cooldown must fail
  const blockedReactivate = activateExportDollarRegime(unsterilTurn2.nextBaseSnapshot, null);
  assert.equal(blockedReactivate.activated, false);
  assert.ok(blockedReactivate.notice.includes('enfriamiento'));

  // Advance 6 turns to clear cooldown
  let cur = unsterilTurn2.nextBaseSnapshot;
  for (let i = 0; i < EXPORT_DOLLAR_COOLDOWN_MONTHS; i += 1) {
    const step = calculateBaseTurn(cur, sterilizedPolicy, NEUTRAL_SHOCK, makeBaseContext());
    cur = step.nextBaseSnapshot;
  }
  assert.equal(cur.exportDollar?.cooldownMonthsRemaining, 0);

  // Second activation with active IMF facility applies mild IMF penalty (-3 Cred & +USD 300M target)
  const imfAgreement = createLiquidityAgreement('imf-facility', cur.month, cur.netReservesUsdM, 0);
  const prevTarget = imfAgreement.targetNetReservesUsdM ?? 0;
  const act2 = activateExportDollarRegime(cur, imfAgreement);
  assert.equal(act2.activated, true);
  assert.equal(act2.imfPenaltyApplied, true);
  assert.equal(act2.updatedSnapshot.exportDollar?.usesCount, 2);
  assert.equal(act2.updatedSnapshot.credibility, cur.credibility - 3);
  assert.equal(act2.updatedAgreement?.targetNetReservesUsdM, prevTarget + 300);
});

test('City Press Leaks: silence absorbs immediate shock, official denial binds 2 turns and punishes contradiction by -15 Credibility', () => {
  const leak = createCityLeakEvent('treasury-printing', 5);
  const snapWithLeak = makeBaseSnapshot({
    month: 5,
    activeCityLeak: leak,
  });
  const basePolicy = makeBasePolicy({ treasuryAssistance: false });

  // 1. Live ticker surfaces the pending leak headline immediately
  const preview = calculateBaseTurn(
    snapWithLeak,
    basePolicy,
    NEUTRAL_SHOCK,
    makeBaseContext({ isPreview: true })
  );
  const headlines = buildLiveTickerHeadlines(snapWithLeak, basePolicy, preview.nextBaseSnapshot, null);
  assert.ok(
    headlines[0].includes('FILTRACIÓN EN LA CITY'),
    `Expected Wire en Vivo to surface pending leak first, got: ${headlines[0]}`
  );

  // 2. Choosing "Guardar silencio" applies immediate temporary rumor hit with 0 commitments
  const silenced = resolveCityLeakChoice(snapWithLeak, basePolicy, 'silence');
  assert.equal(silenced.updatedSnapshot.activeCityLeak?.status, 'silenced');
  assert.equal(silenced.updatedSnapshot.activeDenialCommitments?.length ?? 0, 0);
  assert.ok(silenced.updatedSnapshot.fxGap > snapWithLeak.fxGap);
  assert.ok(silenced.updatedSnapshot.netReservesUsdM < snapWithLeak.netReservesUsdM);
  assert.ok(silenced.updatedSnapshot.credibility < snapWithLeak.credibility);

  // 3. Choosing "Desmentir oficialmente" causes 0 immediate hit and binds a 2-turn commitment
  const denied = resolveCityLeakChoice(snapWithLeak, basePolicy, 'deny');
  assert.equal(denied.updatedSnapshot.activeCityLeak?.status, 'denied');
  assert.equal(denied.updatedSnapshot.fxGap, snapWithLeak.fxGap);
  assert.equal(denied.updatedSnapshot.credibility, snapWithLeak.credibility);
  assert.equal(denied.updatedSnapshot.activeDenialCommitments?.length, 1);
  assert.equal(denied.updatedSnapshot.activeDenialCommitments?.[0].remainingTurns, 2);

  // 4. Honoring the denial on Turn 1 decrements remainingTurns to 1 with 0 penalty
  const honoredTurn1 = calculateBaseTurn(
    denied.updatedSnapshot,
    basePolicy,
    NEUTRAL_SHOCK,
    makeBaseContext()
  );
  assert.equal(honoredTurn1.leakInconsistencyPenaltyPts, 0);
  assert.equal(honoredTurn1.nextBaseSnapshot.activeDenialCommitments?.length, 1);
  assert.equal(honoredTurn1.nextBaseSnapshot.activeDenialCommitments?.[0].remainingTurns, 1);

  // 5. Contradicting the denial on Turn 2 (enabling treasuryAssistance) triggers -15 Credibility
  const brokenPolicy = makeBasePolicy({ treasuryAssistance: true });
  const brokenTurn2 = calculateBaseTurn(
    honoredTurn1.nextBaseSnapshot,
    brokenPolicy,
    NEUTRAL_SHOCK,
    makeBaseContext()
  );
  assert.equal(brokenTurn2.leakInconsistencyPenaltyPts, -CITY_LEAK_INCONSISTENCY_PENALTY_PTS);
  assert.ok(brokenTurn2.leakEvent?.includes('INCONSISTENCIA OFICIAL'));
  assert.equal(brokenTurn2.nextBaseSnapshot.activeDenialCommitments?.length ?? 0, 0);

  // 6. Leaving a pending leak unresolved at turn close applies silence cost automatically
  const unresolvedClose = calculateBaseTurn(snapWithLeak, basePolicy, NEUTRAL_SHOCK, makeBaseContext());
  const cleanClose = calculateBaseTurn(
    makeBaseSnapshot({ month: 5 }),
    basePolicy,
    NEUTRAL_SHOCK,
    makeBaseContext()
  );
  assert.ok(unresolvedClose.nextBaseSnapshot.fxGap > cleanClose.nextBaseSnapshot.fxGap);
  assert.ok(unresolvedClose.leakEvent?.includes('Filtración sin desmentida'));
});

test('Dynamic Management Style evaluates last 6 turns for El Cirujano, Halcón Ortodoxo, and Ancla Cambiaria with gameplay effects', () => {
  // 1. "El Cirujano": inflation dropped > 3 pp while Activity >= 92 pts
  const surgeonHistory: MacroSnapshot[] = [
    makeBaseSnapshot({ month: 1, monthlyInflation: 8.5, activityIndex: 94.0, itcrm: 98 }),
    makeBaseSnapshot({ month: 2, monthlyInflation: 7.4, activityIndex: 93.8, itcrm: 97 }),
    makeBaseSnapshot({ month: 3, monthlyInflation: 6.3, activityIndex: 93.5, itcrm: 97 }),
    makeBaseSnapshot({ month: 4, monthlyInflation: 5.5, activityIndex: 94.2, itcrm: 96 }),
    makeBaseSnapshot({ month: 5, monthlyInflation: 4.8, activityIndex: 95.0, itcrm: 96 }),
    makeBaseSnapshot({ month: 6, monthlyInflation: 4.2, activityIndex: 95.5, itcrm: 96 }),
  ];
  const surgeonBadge = evaluateManagementStyle(surgeonHistory);
  assert.equal(surgeonBadge?.id, 'surgeon');
  assert.equal(surgeonBadge?.label, 'El Cirujano');

  // Verify +10% official statement effectiveness for El Cirujano in applyMarketEvaluation
  const mockEval: MarketEvaluation = {
    credibilityDelta: 10,
    inflationExpectationModifier: -1.0,
    marketReactionHeadline: 'Anclaje consistente',
    analystQuote: '"Excelente sintonía fina."',
    sectorReactions: {
      economyMinistry: 'Ok',
      banks: 'Ok',
      exporters: 'Ok',
    },
    advisorTip: 'Seguir así',
    nextMonthShock: {
      title: NEUTRAL_SHOCK.title,
      description: NEUTRAL_SHOCK.description,
      category: NEUTRAL_SHOCK.category,
      severity: NEUTRAL_SHOCK.severity,
      inflationPressure: 0,
      reservesImpactUsdM: 0,
      fxGapPressure: 0,
      activityImpact: 0,
      treasuryNeedDeltaBn: 0,
    },
  };
  const basePolicy = makeBasePolicy({ statement: 'Ratificamos el programa antiinflacionario.' });
  const baseWithSurgeon = calculateBaseTurn(
    makeBaseSnapshot({ month: 6, managementStyle: MANAGEMENT_STYLE_CATALOG.surgeon }),
    basePolicy,
    NEUTRAL_SHOCK,
    makeBaseContext()
  );
  const baseNeutral = calculateBaseTurn(
    makeBaseSnapshot({ month: 6, managementStyle: null }),
    basePolicy,
    NEUTRAL_SHOCK,
    makeBaseContext()
  );
  const evalSurgeon = applyMarketEvaluation(baseWithSurgeon, mockEval, [5.5, 4.8, 4.2]);
  const evalNeutral = applyMarketEvaluation(baseNeutral, mockEval, [5.5, 4.8, 4.2]);
  assert.ok(
    evalSurgeon.finalSnapshot.credibility > evalNeutral.finalSnapshot.credibility,
    'El Cirujano should boost positive official statement credibility impact by +10%'
  );

  // 2. "Halcón Ortodoxo": positive real monthly rate for 5+ consecutive turns
  const hawkHistory: MacroSnapshot[] = [1, 2, 3, 4, 5, 6].map((m) =>
    makeBaseSnapshot({
      month: m,
      monthlyInflation: 4.0,
      policyRateTna: 70, // TEM ~ 5.83% > 4.0%
      policyRateTem: tnaToTem(70),
      itcrm: 98,
      activityIndex: 91,
    })
  );
  const hawkBadge = evaluateManagementStyle(hawkHistory);
  assert.equal(hawkBadge?.id, 'orthodox-hawk');

  const turnHawk = calculateBaseTurn(
    makeBaseSnapshot({ month: 6, managementStyle: MANAGEMENT_STYLE_CATALOG['orthodox-hawk'] }),
    makeBasePolicy(),
    NEUTRAL_SHOCK,
    makeBaseContext()
  );
  const turnNoStyle = calculateBaseTurn(
    makeBaseSnapshot({ month: 6, managementStyle: null }),
    makeBasePolicy(),
    NEUTRAL_SHOCK,
    makeBaseContext()
  );
  assert.ok(
    turnHawk.nextBaseSnapshot.remInflation3m < turnNoStyle.nextBaseSnapshot.remInflation3m,
    'Halcón Ortodoxo should compress REM inflation expectations faster'
  );

  // 3. "Ancla Cambiaria / Voluntarista": ITCRM < 82 for 5+ consecutive turns
  const anchorHistory: MacroSnapshot[] = [1, 2, 3, 4, 5, 6].map((m) =>
    makeBaseSnapshot({
      month: m,
      monthlyInflation: 4.5,
      policyRateTna: 40,
      policyRateTem: tnaToTem(40),
      itcrm: 76,
      activityIndex: 90,
    })
  );
  const anchorBadge = evaluateManagementStyle(anchorHistory);
  assert.equal(anchorBadge?.id, 'fx-anchor-voluntarist');

  const turnAnchor = calculateBaseTurn(
    makeBaseSnapshot({
      month: 6,
      managementStyle: MANAGEMENT_STYLE_CATALOG['fx-anchor-voluntarist'],
    }),
    makeBasePolicy(),
    NEUTRAL_SHOCK,
    makeBaseContext()
  );
  assert.ok(
    turnAnchor.nextBaseSnapshot.fxGap > turnNoStyle.nextBaseSnapshot.fxGap,
    'Ancla Cambiaria / Voluntarista should widen FX gap as markets price in correction risk'
  );
  assert.ok(
    turnAnchor.nextBaseSnapshot.remInflation3m > turnNoStyle.nextBaseSnapshot.remInflation3m,
    'Ancla Cambiaria / Voluntarista should add REM correction risk'
  );
});
