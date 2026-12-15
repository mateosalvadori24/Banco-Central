import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SCENARIOS,
  SCENARIO_LIST,
  SHORT_CHALLENGE_CATALOG,
  SHORT_CHALLENGE_LIST,
  getScenarioConfigById,
  isShortChallengeId,
  tnaToTem,
  computeAnnualInflation,
  createLiquidityAgreement,
} from './scenarios';
import {
  calculateBaseTurn,
  applyMarketEvaluation,
  evaluateMandateStatus,
  evaluateMandateAchievements,
  calculateMandateScore,
  buildPressRoomQuestion,
  calculateEncajeRunMetrics,
  calculateDynamicPassThroughRate,
  calculateSterilizationAuctionMetrics,
  evolveGlobalContext,
  getItcrmRegimeStatus,
  sanitizeSnapshot,
  createTreasuryAuctionEvent,
  applyTreasuryAuctionDecision,
  getElectoralCycleState,
  evaluateElectionOutcome,
  applyImfAuditDecision,
  calculateCityThermometer,
  createEventMilestone,
  detectTurnMilestones,
  applySandboxManualShock,
  simulateBaselineAutopilot,
  createInitialNominalAnchorState,
  applyNominalAnchorSwitch,
  calculateRateCorridorMetrics,
  createInitialMaturityWall,
  evaluateMaturityWall,
  executeVoluntaryDebtSwap,
  exitCurrencyBoard,
  createInitialCreditRating,
  evaluateSemestralCreditRating,
  runBankStressTest,
  buildTechnicalBulletinMarkdown,
  generateScenarioByDifficulty,
  computeAl30dParityFromCountryRisk,
  previewCapitalMarketsImpact,
  PANEL_LIDER_SPECS,
  DIFFICULTY_PROFILES,
  DIFFICULTY_LIST,
  CREDIT_RATING_SCALE,
  NOMINAL_ANCHOR_SWITCH_PENALTY_PTS,
  DEFAULT_IMF_QUARTERLY_DISBURSEMENT_USD_M,
  DEFAULT_IMF_QUARTERLY_RESERVE_GAIN_USD_M,
  MAX_IMF_WAIVERS,
  PRESIDENT_ARCHETYPES,
  PRESIDENT_ARCHETYPE_LIST,
  applyPresidentArchetypeToSnapshot,
  BLACK_SWAN_CATALOG,
  advanceBlackSwanEvent,
  MIN_INITIAL_CREDIBILITY,
  isInMandateGracePeriod,
  computeTnaForRealSpread,
  resolveEffectivePassiveRateTna,
  updateFxBandConfig,
  hashSeedToUint32,
  createSeededTurnRng,
  generateDeterministicCompetitiveShock,
  computeConditionalFxBuyStatus,
  executeLelinkAuction,
  executeOpenMarketOperation,
  resolveDifferentiatedEncajeMetrics,
  computeBcraRealSolvency,
  executeBoprealAuction,
  toggleSwapTranche,
  getArgentineSeasonalCycle,
  createInitialMarketMemory,
  evaluateNextMarketMemory,
  createInitialPresidentTraitTree,
  evolvePresidentTraitTree,
  getActiveTraitModifiers,
  createLegislativeAgendaEvent,
  maybeTriggerLegislativeAgenda,
  resolveLegislativeAgendaEvent,
  createShortChallengeScenario,
  applyExecutiveTechnicalBoardPolicy,
  evaluatePreventiveRiskSemaphore,
  FISCAL_PACT_CATALOG,
  negotiateFiscalMonetaryPact,
  calculateAnnualProfitDistribution,
  applyProfitDistributionChoice,
  toggleChinaSwapFreeUse,
  toggleBilateralSmlBrazil,
  executeInvestorRoadshow,
  MULTILATERAL_CREDIT_CATALOG,
  evaluateMultilateralEligibility,
  disburseMultilateralLoan,
  requestProactiveImfAdvance,
  REAL_MINISTER_CATALOG,
  REAL_MINISTER_LIST,
  MINISTER_PROFILES,
  POLITICAL_PARTY_CATALOG,
  applyEconomyMinisterToSnapshot,
  createInitialCongressState,
  evaluateMinisterPresidentSynergy,
  IMF_CORRECTIVE_MEASURE_SPECS,
  evolveCongressSupportAndReactions,
  advanceMaturityWall,
  getTermMigrationShare,
  MAX_POLICY_RATE_TNA,
  MIN_TARGET_REAL_SPREAD_PP,
  MAX_TARGET_REAL_SPREAD_PP,
  evaluateBimonetarismTurn,
  evaluateCerVsFixedTurn,
  executeSovereignBondBuyback,
  evaluateUnionAndTariffsTurn,
  createBankingStressEvent,
  resolveBankingStressEvent,
  executeGoldOperation,
  createBlackSwanEvent,
} from '../engine/macroEngine';
import { MACRO_TOOLTIPS } from '../data/tooltips';
import {
  buildLiveTickerHeadlines,
  evaluateCommunicationRequirement,
  generateLocalMarketEvaluation,
  generateSilentTurnEvaluation,
} from './liveAnalysis';
import {
  saveMandateSession,
  loadMandateSession,
  clearMandateSession,
  loadMandateHistory,
  upsertMandateHistoryRecord,
  clearMandateHistory,
  type StorageAdapter,
} from './storage';
import type { MandateHistoryRecord, MarketEvaluation, PolicyDecision, RofexContract } from './types';

function defaultContext(trailing: number[]) {
  return {
    trailingMonthlyInflations: trailing,
    unsterilizedLagQueueTrn: [],
    activeRofexContracts: [],
    activeAgreement: null,
    disableRandomBlackSwans: true,
    disableRandomCityLeaks: true,
    disableRandomLegislativeBills: true,
  };
}

test('tnaToTem converts nominal annual rate to Argentine 30-day effective monthly rate', () => {
  assert.equal(tnaToTem(120), 9.86);
  assert.equal(tnaToTem(60), 4.93);
  assert.equal(tnaToTem(36.5), 3.0);
});

test('computeAnnualInflation compounds 12 monthly inflation rates', () => {
  const flatOnePct = Array(12).fill(1.0);
  assert.equal(computeAnnualInflation(flatOnePct), 12.7);
});

test('math shielding: sanitizeSnapshot and calculateBaseTurn never emit NaN or Infinity', () => {
  const corrupted = {
    ...SCENARIOS['herencia-critica'].initialState,
    monthlyInflation: Number.NaN,
    officialFx: Number.POSITIVE_INFINITY,
    financialFx: Number.NEGATIVE_INFINITY,
    netReservesUsdM: Number.NaN,
    itcrm: Number.POSITIVE_INFINITY,
    monetaryBaseTrn: 0,
    remuneratedLiabilitiesTrn: -50,
    credibility: 999,
  };

  const cleaned = sanitizeSnapshot(corrupted);
  for (const [key, val] of Object.entries(cleaned)) {
    if (typeof val === 'number') {
      assert.ok(Number.isFinite(val), `Field ${key} must be finite, got ${val}`);
    }
  }
  assert.equal(cleaned.credibility, 100);
  assert.ok(cleaned.monetaryBaseTrn >= 1);

  const calc = calculateBaseTurn(
    corrupted,
    { ...SCENARIOS['herencia-critica'].initialPolicy, policyRateTna: Number.NaN, statement: 'Test' },
    { ...SCENARIOS['herencia-critica'].initialShock, inflationPressure: Number.POSITIVE_INFINITY },
    defaultContext([Number.NaN, 12])
  );
  assert.ok(Number.isFinite(calc.nextBaseSnapshot.monthlyInflation));
  assert.ok(Number.isFinite(calc.nextBaseSnapshot.itcrm));
  assert.ok(Number.isFinite(calc.nextBaseSnapshot.netReservesUsdM));
});

test('sterilization trade-off: high sterilization builds remunerated liabilities while low sterilization injects lagged inflation', () => {
  const scenario = SCENARIOS['estabilizacion-fragil'];
  const lowSterilPolicy: PolicyDecision = {
    ...scenario.initialPolicy,
    fxInterventionUsdM: 1500,
    sterilizationPct: 0,
    statement: 'Compramos dólares sin esterilizar.',
  };
  const highSterilPolicy: PolicyDecision = {
    ...lowSterilPolicy,
    sterilizationPct: 100,
    statement: 'Esterilizamos 100% con Letras.',
  };

  const resLow = calculateBaseTurn(
    scenario.initialState,
    lowSterilPolicy,
    scenario.initialShock,
    defaultContext(scenario.trailingMonthlyInflations)
  );
  const resHigh = calculateBaseTurn(
    scenario.initialState,
    highSterilPolicy,
    scenario.initialShock,
    defaultContext(scenario.trailingMonthlyInflations)
  );

  assert.ok(resHigh.nextBaseSnapshot.remuneratedLiabilitiesTrn > resLow.nextBaseSnapshot.remuneratedLiabilitiesTrn);
  assert.ok(resLow.unsterilizedPesosTrn > 0 && resHigh.unsterilizedPesosTrn === 0);

  const resLowMonth2 = calculateBaseTurn(
    resLow.nextBaseSnapshot,
    { ...lowSterilPolicy, fxInterventionUsdM: 0 },
    scenario.initialShock,
    {
      trailingMonthlyInflations: resLow.updatedTrailingInflations,
      unsterilizedLagQueueTrn: resLow.nextUnsterilizedLagQueueTrn,
      activeRofexContracts: [],
      activeAgreement: null,
    }
  );
  const resHighMonth2 = calculateBaseTurn(
    resHigh.nextBaseSnapshot,
    { ...highSterilPolicy, fxInterventionUsdM: 0 },
    scenario.initialShock,
    {
      trailingMonthlyInflations: resHigh.updatedTrailingInflations,
      unsterilizedLagQueueTrn: resHigh.nextUnsterilizedLagQueueTrn,
      activeRofexContracts: [],
      activeAgreement: null,
    }
  );

  assert.ok(resLowMonth2.nextBaseSnapshot.monthlyInflation > resHighMonth2.nextBaseSnapshot.monthlyInflation);
  assert.ok(resHighMonth2.endogenousEmissionTrn > resLowMonth2.endogenousEmissionTrn);
});

test('ROFEX futures anchor FX gap immediately and trigger abrupt peso issuance on maturity loss', () => {
  const scenario = SCENARIOS['atraso-elecciones'];
  const noRofex = calculateBaseTurn(
    scenario.initialState,
    { ...scenario.initialPolicy, rofexIntervention: 'none', statement: 'Sin futuros.' },
    scenario.initialShock,
    defaultContext(scenario.trailingMonthlyInflations)
  );
  const highRofex = calculateBaseTurn(
    scenario.initialState,
    { ...scenario.initialPolicy, rofexIntervention: 'high', statement: 'Vendemos futuros ROFEX.' },
    scenario.initialShock,
    defaultContext(scenario.trailingMonthlyInflations)
  );

  assert.ok(highRofex.nextBaseSnapshot.fxGap < noRofex.nextBaseSnapshot.fxGap);
  assert.equal(highRofex.nextRofexContracts.length, 1);

  const maturingContract: RofexContract = {
    id: 'test-rofex',
    issuedMonth: 1,
    maturityMonth: 2,
    level: 'high',
    notionalUsdM: 3200,
    strikeFx: 900,
  };
  const settled = calculateBaseTurn(
    scenario.initialState,
    {
      ...scenario.initialPolicy,
      exchangeRegime: 'free-float',
      cepoLayers: {
        importQuotas: false,
        financialDollarIntervention: false,
        retailSavingsRestriction: false,
      },
      rofexIntervention: 'none',
      statement: 'Unificamos.',
    },
    scenario.initialShock,
    {
      trailingMonthlyInflations: scenario.trailingMonthlyInflations,
      unsterilizedLagQueueTrn: [],
      activeRofexContracts: [maturingContract],
      activeAgreement: null,
    }
  );

  assert.equal(settled.maturedRofexCount, 1);
  assert.ok(settled.rofexLossEmissionTrn > 0.5);
});

test('Quarterly Treasury Debt Auction event correctly applies secondary market assistance vs independence', () => {
  const base = { ...SCENARIOS['atraso-elecciones'].initialState, month: 3 };
  const auction = createTreasuryAuctionEvent(base);

  assert.ok(auction.shortfallTrn > 0);
  assert.ok(auction.privateRolloverPct >= 38 && auction.privateRolloverPct <= 84);

  const assist = applyTreasuryAuctionDecision(base, auction, 'assist-secondary-market');
  const indep = applyTreasuryAuctionDecision(base, auction, 'maintain-independence');

  assert.ok(assist.updatedSnapshot.monetaryBaseTrn > base.monetaryBaseTrn, 'Secondary market bond purchase expands monetary base');
  assert.ok(assist.updatedSnapshot.credibility < base.credibility, 'Assisting Treasury reduces credibility');
  assert.ok(assist.updatedSnapshot.sectors.economyMinistry > base.sectors.economyMinistry, 'Assisting Treasury improves Ministry relation');

  assert.equal(indep.updatedSnapshot.monetaryBaseTrn, base.monetaryBaseTrn, 'Independence emits zero pesos');
  assert.ok(indep.updatedSnapshot.credibility > base.credibility, 'Independence improves credibility');
  assert.ok(indep.updatedSnapshot.sectors.economyMinistry < base.sectors.economyMinistry, 'Independence increases political tension');
});

test('Swap/Repo quarterly target failure penalizes credibility by -20 pts', () => {
  const scenario = SCENARIOS['atraso-elecciones'];
  const repoAgreement = createLiquidityAgreement('bank-repo', 1, scenario.initialState.netReservesUsdM);

  const breach = calculateBaseTurn(
    scenario.initialState,
    { ...scenario.initialPolicy, treasuryAssistance: true, statement: 'Emitimos para el Tesoro.' },
    scenario.initialShock,
    {
      trailingMonthlyInflations: scenario.trailingMonthlyInflations,
      unsterilizedLagQueueTrn: [],
      activeRofexContracts: [],
      activeAgreement: repoAgreement,
    }
  );

  assert.equal(breach.agreementCredibilityDelta, -20);
  assert.equal(breach.nextActiveAgreement, null);
});

test('Live ticker updates dynamically and local contingency fallback evaluates discourse coherence', () => {
  const scenario = SCENARIOS['atraso-elecciones'];
  const hawkPolicy: PolicyDecision = {
    ...scenario.initialPolicy,
    policyRateTna: 120,
    reserveRequirementPct: 48,
    treasuryAssistance: false,
    statement: 'Ratificamos tasas reales positivas y emisión cero para desinflar.',
  };
  const proj = calculateBaseTurn(
    scenario.initialState,
    hawkPolicy,
    scenario.initialShock,
    defaultContext(scenario.trailingMonthlyInflations)
  );

  const headlines = buildLiveTickerHeadlines(scenario.initialState, hawkPolicy, proj.nextBaseSnapshot, null);
  assert.ok(headlines.some((h) => h.includes('ADEBA')));
  assert.ok(headlines.some((h) => h.includes('PROYECCIÓN')));

  const fallbackConsistent = generateLocalMarketEvaluation(scenario.initialState, hawkPolicy, proj.nextBaseSnapshot);
  assert.equal(fallbackConsistent.usedLocalFallback, true);
  assert.ok(fallbackConsistent.credibilityDelta > 0);

  const fallbackInconsistent = generateLocalMarketEvaluation(
    scenario.initialState,
    { ...hawkPolicy, policyRateTna: 20, treasuryAssistance: true },
    proj.nextBaseSnapshot
  );
  assert.ok(fallbackInconsistent.credibilityDelta < 0);
});

test('localStorage persistence saves, loads, sanitizes, and clears mandate state', () => {
  const mem = new Map<string, string>();
  const mockStorage: StorageAdapter = {
    getItem: (k) => mem.get(k) ?? null,
    setItem: (k, v) => {
      mem.set(k, v);
    },
    removeItem: (k) => {
      mem.delete(k);
    },
  };

  const scenario = SCENARIOS['herencia-critica'];
  const ok = saveMandateSession(
    {
      scenarioId: 'herencia-critica',
      history: [...scenario.preMandateHistory, scenario.initialState],
      trailingInflations: scenario.trailingMonthlyInflations,
      unsterilizedLagQueueTrn: [],
      activeRofexContracts: [],
      activeAgreement: null,
      pendingAuction: null,
      resolvedAuctionMonths: [],
      latestAuctionNotice: null,
      currentShock: scenario.initialShock,
      sectorMessages: scenario.initialSectorMessages,
      advisorTip: scenario.initialAdvisorTip,
      policy: { ...scenario.initialPolicy, statement: '' },
      turnLogs: [],
    },
    mockStorage
  );

  assert.equal(ok, true);
  const loaded = loadMandateSession(mockStorage);
  assert.ok(loaded !== null);
  assert.equal(loaded?.scenarioId, 'herencia-critica');
  assert.equal(loaded?.history.length, 4);

  clearMandateSession(mockStorage);
  assert.equal(loadMandateSession(mockStorage), null);
});

test('ITCRM classification and evaluateMandateStatus thresholds work accurately', () => {
  assert.equal(getItcrmRegimeStatus(75).label, 'Atraso Cambiario');
  assert.equal(getItcrmRegimeStatus(100).label, 'Equilibrio');
  assert.equal(getItcrmRegimeStatus(128).label, 'Dólar Competitivo');

  const base = SCENARIOS['estabilizacion-fragil'].initialState;
  const postGraceBase = { ...base, month: 5 };
  assert.equal(evaluateMandateStatus({ ...postGraceBase, monthlyInflation: 31.2 }, []).outcome, 'gameover-hyperinflation');
  assert.equal(evaluateMandateStatus({ ...postGraceBase, netReservesUsdM: -10500 }, []).outcome, 'gameover-default');
  assert.equal(
    evaluateMandateStatus({ ...postGraceBase, credibility: 0, consecutiveZeroCredibilityMonths: 2 }, []).outcome,
    'gameover-dismissed'
  );

  const victory = evaluateMandateStatus(
    { ...base, month: 49, monthlyInflation: 1.2, netReservesUsdM: 8500, activityIndex: 102.4 },
    []
  );
  assert.equal(victory.outcome, 'victory');
});

test('applyMarketEvaluation clamps deltas and updates REM 3M', () => {
  const scenario = SCENARIOS['herencia-critica'];
  const baseCalc = calculateBaseTurn(
    scenario.initialState,
    { ...scenario.initialPolicy, statement: 'Test' },
    scenario.initialShock,
    defaultContext(scenario.trailingMonthlyInflations)
  );
  const evalData: MarketEvaluation = {
    credibilityDelta: -10,
    inflationExpectationModifier: 2.5,
    marketReactionHeadline: 'Tensión',
    analystQuote: 'Cita',
    sectorReactions: { economyMinistry: 'A', banks: 'B', exporters: 'C' },
    advisorTip: 'Tip',
    nextMonthShock: {
      title: 'Shock',
      description: 'Desc',
      category: 'Financiero',
      severity: 'negative',
      inflationPressure: 0.5,
      reservesImpactUsdM: -100,
      fxGapPressure: 2,
      activityImpact: -0.5,
      treasuryNeedDeltaBn: 0.1,
    },
  };
  const { finalSnapshot } = applyMarketEvaluation(baseCalc, evalData, scenario.trailingMonthlyInflations);
  assert.ok(finalSnapshot.remInflation3m > baseCalc.nextBaseSnapshot.remInflation3m);
});

test('evaluateCommunicationRequirement resolves Optional, Recommended, and Required states dynamically', () => {
  const fragil = SCENARIOS['estabilizacion-fragil'];
  const basePolicy: PolicyDecision = { ...fragil.initialPolicy, statement: '' };
  const baseProj = calculateBaseTurn(
    fragil.initialState,
    basePolicy,
    fragil.initialShock,
    defaultContext(fragil.trailingMonthlyInflations)
  );

  // State 1: Optional on tranquil scenario with no abrupt lever changes
  const optionalReq = evaluateCommunicationRequirement(
    fragil.initialState,
    null,
    basePolicy,
    fragil.initialShock,
    baseProj.nextBaseSnapshot
  );
  assert.equal(optionalReq.level, 'optional');
  assert.equal(optionalReq.badgeLabel, 'Sin presión mediática');
  assert.equal(optionalReq.minChars, 0);

  // State 2: Recommended when raising TNA by > 8 points
  const hawkPolicy: PolicyDecision = { ...basePolicy, policyRateTna: basePolicy.policyRateTna + 12 };
  const hawkProj = calculateBaseTurn(
    fragil.initialState,
    hawkPolicy,
    fragil.initialShock,
    defaultContext(fragil.trailingMonthlyInflations)
  );
  const recommendedReq = evaluateCommunicationRequirement(
    fragil.initialState,
    null,
    hawkPolicy,
    fragil.initialShock,
    hawkProj.nextBaseSnapshot
  );
  assert.equal(recommendedReq.level, 'recommended');
  assert.equal(recommendedReq.badgeLabel, 'El mercado espera señales');

  // State 3: Required on crisis scenario (inflation >= 10% and negative reserves)
  const crisis = SCENARIOS['herencia-critica'];
  const crisisPolicy: PolicyDecision = { ...crisis.initialPolicy, statement: '' };
  const crisisProj = calculateBaseTurn(
    crisis.initialState,
    crisisPolicy,
    crisis.initialShock,
    defaultContext(crisis.trailingMonthlyInflations)
  );
  const requiredReq = evaluateCommunicationRequirement(
    crisis.initialState,
    null,
    crisisPolicy,
    crisis.initialShock,
    crisisProj.nextBaseSnapshot
  );
  assert.equal(requiredReq.level, 'required');
  assert.equal(requiredReq.badgeLabel, 'Pronunciamiento Oficial Requerido');
  assert.equal(requiredReq.minChars, 20);

  // Fast silent turn evaluation: 0 penalty in optional, -4 pts + exact headline in recommended
  const silentOptional = generateSilentTurnEvaluation(
    fragil.initialState,
    basePolicy,
    baseProj.nextBaseSnapshot,
    optionalReq
  );
  assert.equal(silentOptional.credibilityDelta, 0);
  assert.equal(silentOptional.fastSilentTurn, true);

  const silentRecommended = generateSilentTurnEvaluation(
    fragil.initialState,
    hawkPolicy,
    hawkProj.nextBaseSnapshot,
    recommendedReq
  );
  assert.equal(silentRecommended.credibilityDelta, -4);
  assert.equal(
    silentRecommended.marketReactionHeadline,
    'Silencio oficial genera incertidumbre en la City tras las medidas'
  );
  assert.equal(silentRecommended.fastSilentTurn, true);
});

test('Global Context evolves every 3 months and impacts reserves and FX gap', () => {
  const scenario = SCENARIOS['estabilizacion-fragil'];
  const startCtx = scenario.initialState.globalContext;

  // Month 2 (not multiple of 3): unchanged
  const m2Ctx = evolveGlobalContext(startCtx, 2);
  assert.equal(m2Ctx.fedRatePct, startCtx.fedRatePct);
  assert.equal(m2Ctx.commoditiesIndex, startCtx.commoditiesIndex);

  // Month 3 (multiple of 3): shifts within bounds
  const m3Ctx = evolveGlobalContext(startCtx, 3);
  assert.equal(m3Ctx.lastUpdatedMonth, 3);
  assert.ok(m3Ctx.fedRatePct >= 1.0 && m3Ctx.fedRatePct <= 6.5);
  assert.ok(m3Ctx.commoditiesIndex >= 65 && m3Ctx.commoditiesIndex <= 140);
  assert.ok(m3Ctx.fedRateDelta !== 0 || m3Ctx.commoditiesDelta !== 0);

  // High Commodities (>115) & Low Fed vs Low Commodities (<85) & High Fed
  const tailwindSnap = {
    ...scenario.initialState,
    globalContext: {
      ...startCtx,
      fedRatePct: 2.0,
      commoditiesIndex: 128,
    },
  };
  const headwindSnap = {
    ...scenario.initialState,
    globalContext: {
      ...startCtx,
      fedRatePct: 6.0,
      commoditiesIndex: 76,
    },
  };
  const basePolicy: PolicyDecision = { ...scenario.initialPolicy, statement: '' };
  const tailwindRes = calculateBaseTurn(
    tailwindSnap,
    basePolicy,
    scenario.initialShock,
    defaultContext(scenario.trailingMonthlyInflations)
  );
  const headwindRes = calculateBaseTurn(
    headwindSnap,
    basePolicy,
    scenario.initialShock,
    defaultContext(scenario.trailingMonthlyInflations)
  );

  assert.ok(
    tailwindRes.nextBaseSnapshot.netReservesUsdM > headwindRes.nextBaseSnapshot.netReservesUsdM + 700,
    'High commodities and low Fed rate must substantially boost net reserves'
  );
  assert.ok(
    headwindRes.nextBaseSnapshot.fxGap > tailwindRes.nextBaseSnapshot.fxGap,
    'High Fed rate and weak commodities must widen FX gap pressure'
  );
});

test('Layered Cepo trade-offs and Unified Free Float (+15 credibility bonus vs currency run)', () => {
  const fragil = SCENARIOS['estabilizacion-fragil']; // Positive reserves (+12000M), 1 cepo layer active
  const unifySafePolicy: PolicyDecision = {
    ...fragil.initialPolicy,
    policyRateTna: 55, // TEM ~4.52% > 2.2% inflation -> real positive rate
    cepoLayers: {
      importQuotas: false,
      financialDollarIntervention: false,
      retailSavingsRestriction: false,
    },
    exchangeRegime: 'free-float',
    statement: '',
  };
  const keepLayerPolicy: PolicyDecision = {
    ...fragil.initialPolicy,
    policyRateTna: 55,
    cepoLayers: {
      importQuotas: true,
      financialDollarIntervention: false,
      retailSavingsRestriction: false,
    },
    exchangeRegime: 'crawling-peg',
    statement: '',
  };

  const safeUnify = calculateBaseTurn(
    fragil.initialState,
    unifySafePolicy,
    fragil.initialShock,
    defaultContext(fragil.trailingMonthlyInflations)
  );
  const withSira = calculateBaseTurn(
    fragil.initialState,
    keepLayerPolicy,
    fragil.initialShock,
    defaultContext(fragil.trailingMonthlyInflations)
  );

  assert.equal(safeUnify.unifiedFloatBonusTriggered, true);
  assert.equal(safeUnify.currencyRunTriggered, false);
  assert.equal(safeUnify.nextBaseSnapshot.exchangeRegime, 'free-float');
  assert.ok(
    safeUnify.nextBaseSnapshot.credibility >= fragil.initialState.credibility + 15,
    'Safe unification must grant +15 credibility bonus'
  );
  assert.ok(
    withSira.nextBaseSnapshot.activityIndex < safeUnify.nextBaseSnapshot.activityIndex,
    'Import quotas (SIRA) must dampen industrial activity'
  );

  // Unsafe unification on Herencia Crítica (negative reserves -3500M) -> currency run
  const crisis = SCENARIOS['herencia-critica'];
  const recklessUnify = calculateBaseTurn(
    crisis.initialState,
    {
      ...crisis.initialPolicy,
      cepoLayers: {
        importQuotas: false,
        financialDollarIntervention: false,
        retailSavingsRestriction: false,
      },
      exchangeRegime: 'free-float',
      statement: '',
    },
    crisis.initialShock,
    defaultContext(crisis.trailingMonthlyInflations)
  );

  assert.equal(recklessUnify.currencyRunTriggered, true);
  assert.equal(recklessUnify.unifiedFloatBonusTriggered, false);
  assert.ok(
    recklessUnify.nextBaseSnapshot.netReservesUsdM < crisis.initialState.netReservesUsdM - 700,
    'Unsafe unification must trigger severe reserve drain'
  );
  assert.ok(
    recklessUnify.nextBaseSnapshot.credibility < crisis.initialState.credibility,
    'Unsafe unification must penalize credibility instead of granting bonus'
  );
});

test('TurnOutcomeBreakdown captures factor attribution and evaluateMandateAchievements unlocks medals', () => {
  const fragil = SCENARIOS['estabilizacion-fragil'];
  const baseCalc = calculateBaseTurn(
    fragil.initialState,
    {
      ...fragil.initialPolicy,
      policyRateTna: 55,
      cepoLayers: {
        importQuotas: false,
        financialDollarIntervention: false,
        retailSavingsRestriction: false,
      },
      exchangeRegime: 'free-float',
      statement: 'Sostenemos tasas reales positivas y emisión cero.',
    },
    fragil.initialShock,
    defaultContext(fragil.trailingMonthlyInflations)
  );

  const breakdown = baseCalc.nextBaseSnapshot.lastTurnBreakdown;
  assert.ok(breakdown !== undefined);
  assert.ok(breakdown.inflationFactors.length > 0);
  assert.ok(breakdown.reservesFactors.length > 0);

  const finalEval = applyMarketEvaluation(
    baseCalc,
    {
      credibilityDelta: 5,
      inflationExpectationModifier: -0.6,
      marketReactionHeadline: 'Anclaje exitoso',
      analystQuote: 'Coherencia técnica',
      sectorReactions: fragil.initialSectorMessages,
      advisorTip: 'Mantener rumbo',
      nextMonthShock: fragil.initialShock,
    },
    fragil.trailingMonthlyInflations
  );
  assert.ok(
    finalEval.finalSnapshot.lastTurnBreakdown?.inflationFactors.some(
      (f) => f.label === 'Expectativas y comunicado'
    ),
    'Market evaluation must append expectations/statement factor to inflation breakdown'
  );

  // Mandate achievements check on a victorious trajectory
  const endSnap = {
    ...fragil.initialState,
    month: 49,
    monthlyInflation: 1.1,
    netReservesUsdM: 18500,
    activityIndex: 103.0,
    credibility: 84,
    exchangeRegime: 'free-float' as const,
    cepoLayers: {
      importQuotas: false,
      financialDollarIntervention: false,
      retailSavingsRestriction: false,
    },
    sectors: { economyMinistry: 62, banks: 70, exporters: 82 },
  };
  const assessment = evaluateMandateStatus(endSnap, []);
  const medals = evaluateMandateAchievements([fragil.initialState, endSnap], [], assessment);
  assert.equal(medals.length, 5);
  assert.ok(medals.find((m) => m.id === 'halcon-antiinflacionario')?.unlocked);
  assert.ok(medals.find((m) => m.id === 'acumulador-reservas')?.unlocked);
  assert.ok(medals.find((m) => m.id === 'desarmador-cepo')?.unlocked);
  assert.ok(medals.find((m) => m.id === 'equilibrista-politico')?.unlocked);
  assert.ok(medals.find((m) => m.id === 'guardian-carta-organica')?.unlocked);
});

test('buildPressRoomQuestion targets the most deteriorated metric only when communication is required', () => {
  const fragil = SCENARIOS['estabilizacion-fragil'];
  const basePolicy: PolicyDecision = { ...fragil.initialPolicy, statement: '' };
  const baseProj = calculateBaseTurn(
    fragil.initialState,
    basePolicy,
    fragil.initialShock,
    defaultContext(fragil.trailingMonthlyInflations)
  );
  const optionalReq = evaluateCommunicationRequirement(
    fragil.initialState,
    null,
    basePolicy,
    fragil.initialShock,
    baseProj.nextBaseSnapshot
  );

  // Optional state -> null
  assert.equal(
    buildPressRoomQuestion(
      fragil.initialState,
      null,
      baseProj.nextBaseSnapshot,
      fragil.initialShock,
      optionalReq
    ),
    null
  );

  // Required state: Banking panic (<25%) takes priority
  const bankCrisisSnap = {
    ...fragil.initialState,
    sectors: { ...fragil.initialState.sectors, banks: 12 },
  };
  const bankReq = evaluateCommunicationRequirement(
    bankCrisisSnap,
    null,
    basePolicy,
    fragil.initialShock,
    bankCrisisSnap
  );
  assert.equal(bankReq.level, 'required');
  const bankQ = buildPressRoomQuestion(bankCrisisSnap, null, bankCrisisSnap, fragil.initialShock, bankReq);
  assert.ok(bankQ !== null);
  assert.equal(bankQ?.metricKey, 'banks');
  assert.ok(bankQ?.question.includes('12%'));

  // Required state: Critical inflation spiral
  const infCrisisSnap = {
    ...fragil.initialState,
    monthlyInflation: 18.5,
    netReservesUsdM: 4000,
  };
  const infReq = evaluateCommunicationRequirement(
    infCrisisSnap,
    null,
    basePolicy,
    fragil.initialShock,
    infCrisisSnap
  );
  const infQ = buildPressRoomQuestion(infCrisisSnap, null, infCrisisSnap, fragil.initialShock, infReq);
  assert.equal(infQ?.metricKey, 'inflation');

  // Required state: Deep negative reserves bleed
  const resCrisisSnap = {
    ...fragil.initialState,
    monthlyInflation: 4.0,
    netReservesUsdM: -6800,
  };
  const resReq = evaluateCommunicationRequirement(
    resCrisisSnap,
    null,
    basePolicy,
    fragil.initialShock,
    resCrisisSnap
  );
  const resQ = buildPressRoomQuestion(resCrisisSnap, null, resCrisisSnap, fragil.initialShock, resReq);
  assert.equal(resQ?.metricKey, 'reserves');
});

test('calculateMandateScore and local Mandate History ranking persist, sort, upsert, and clear cleanly', () => {
  const fragil = SCENARIOS['estabilizacion-fragil'];
  const victorySnap = {
    ...fragil.initialState,
    month: 49,
    monthlyInflation: 1.1,
    netReservesUsdM: 18500,
    fxGap: 2.0,
    activityIndex: 103.5,
    credibility: 88,
  };
  const collapseSnap = {
    ...fragil.initialState,
    month: 7,
    monthlyInflation: 32.0,
    netReservesUsdM: -9500,
    fxGap: 180.0,
    activityIndex: 76.0,
    credibility: 8,
  };

  const victoryAssessment = evaluateMandateStatus(victorySnap, []);
  const collapseAssessment = evaluateMandateStatus(collapseSnap, []);
  const victoryScore = calculateMandateScore(fragil.initialState, victorySnap, 48, victoryAssessment);
  const collapseScore = calculateMandateScore(fragil.initialState, collapseSnap, 6, collapseAssessment);

  assert.ok(victoryScore >= 850 && victoryScore <= 1000, `Expected high victory score, got ${victoryScore}`);
  assert.ok(collapseScore < 200 && collapseScore >= 0, `Expected low collapse score, got ${collapseScore}`);

  const mem = new Map<string, string>();
  const mockStorage: StorageAdapter = {
    getItem: (k) => mem.get(k) ?? null,
    setItem: (k, v) => {
      mem.set(k, v);
    },
    removeItem: (k) => {
      mem.delete(k);
    },
  };

  const lowRecord: MandateHistoryRecord = {
    id: 'run-1',
    completedAtIso: '2026-12-06T01:00:00.000Z',
    scenarioId: 'herencia-critica',
    scenarioName: 'Herencia Crítica',
    durationMonths: 6,
    outcome: 'gameover-hyperinflation',
    finalInflation: 32.0,
    finalReservesUsdM: -9500,
    finalActivityIndex: 76.0,
    archetype: 'Bombero de Emergencia',
    totalScore: collapseScore,
  };
  const highRecord: MandateHistoryRecord = {
    id: 'run-2',
    completedAtIso: '2026-12-06T02:00:00.000Z',
    scenarioId: 'estabilizacion-fragil',
    scenarioName: 'Estabilización Frágil',
    durationMonths: 48,
    outcome: 'victory',
    finalInflation: 1.1,
    finalReservesUsdM: 18500,
    finalActivityIndex: 103.5,
    archetype: 'Arquitecto de la Estabilización',
    totalScore: victoryScore,
  };

  upsertMandateHistoryRecord(lowRecord, mockStorage);
  const ranked = upsertMandateHistoryRecord(highRecord, mockStorage);
  assert.equal(ranked.length, 2);
  assert.equal(ranked[0].id, 'run-2', 'Highest score must rank first');
  assert.equal(ranked[1].id, 'run-1');

  // Upsert existing run-2 with updated Gemini archetype (no duplicates)
  const updated = upsertMandateHistoryRecord(
    { ...highRecord, archetype: 'Halcón de la Estabilidad' },
    mockStorage
  );
  assert.equal(updated.length, 2);
  assert.equal(updated[0].archetype, 'Halcón de la Estabilidad');

  assert.equal(loadMandateHistory(mockStorage).length, 2);
  clearMandateHistory(mockStorage);
  assert.equal(loadMandateHistory(mockStorage).length, 0);
});

test('Gross vs Net Reserves & Encaje Usage risk: below -2000M penalizes Banks (-8 pts), widens gap, and -8000M triggers default', () => {
  const safeMetrics = calculateEncajeRunMetrics(1500);
  assert.equal(safeMetrics.isUsingEncajes, false);
  assert.equal(safeMetrics.banksPenaltyPts, 0);
  assert.equal(safeMetrics.depositFlightRiskPct, 0);

  const moderateEncaje = calculateEncajeRunMetrics(-3500);
  const deepEncaje = calculateEncajeRunMetrics(-7000);
  assert.equal(moderateEncaje.isUsingEncajes, true);
  assert.equal(moderateEncaje.banksPenaltyPts, -8);
  assert.ok(moderateEncaje.panicFxGapPressurePp > 3.5);
  assert.ok(
    deepEncaje.depositFlightRiskPct > moderateEncaje.depositFlightRiskPct * 2,
    `Expected exponential risk increase from -3500M (${moderateEncaje.depositFlightRiskPct}%) to -7000M (${deepEncaje.depositFlightRiskPct}%)`
  );

  // Verify Gross = Net + Encajes + Swaps and Banks drop by 8 pts extra under encaje usage
  const base = SCENARIOS['atraso-elecciones'].initialState;
  const policy: PolicyDecision = { ...SCENARIOS['atraso-elecciones'].initialPolicy, statement: '' };
  const healthyRun = calculateBaseTurn(
    { ...base, netReservesUsdM: 4000, usdDepositEncajesUsdM: 8000, activeSwapsUsdM: 1500 },
    policy,
    SCENARIOS['atraso-elecciones'].initialShock,
    defaultContext(SCENARIOS['atraso-elecciones'].trailingMonthlyInflations)
  );
  const encajeRun = calculateBaseTurn(
    { ...base, netReservesUsdM: -3500, usdDepositEncajesUsdM: 8000, activeSwapsUsdM: 1500 },
    policy,
    SCENARIOS['atraso-elecciones'].initialShock,
    defaultContext(SCENARIOS['atraso-elecciones'].trailingMonthlyInflations)
  );

  assert.equal(healthyRun.nextBaseSnapshot.grossReservesUsdM, Math.max(0, healthyRun.nextBaseSnapshot.netReservesUsdM + (healthyRun.nextBaseSnapshot.usdDepositEncajesUsdM ?? 8000) + (healthyRun.nextBaseSnapshot.activeSwapsUsdM ?? 1500)));
  assert.equal(
    encajeRun.nextBaseSnapshot.sectors.banks,
    healthyRun.nextBaseSnapshot.sectors.banks - 8,
    'Using encajes below -USD 2.000M must penalize Banks by exactly -8 pts/month'
  );
  assert.ok(
    encajeRun.nextBaseSnapshot.fxGap > healthyRun.nextBaseSnapshot.fxGap + 3,
    'Banking panic from using encajes must raise financial dollar gap'
  );
  assert.ok(
    (encajeRun.nextBaseSnapshot.usdDepositEncajesUsdM ?? 8000) < 8000,
    'USD deposit flight must erode private USD deposit encajes'
  );

  // Critical limit -USD 8.000M (post-grace Turn 4+)
  assert.equal(evaluateMandateStatus({ ...base, month: 5, netReservesUsdM: -7900 }, []).outcome, 'ongoing');
  assert.equal(evaluateMandateStatus({ ...base, month: 5, netReservesUsdM: -8100 }, []).outcome, 'gameover-default');
});

test('BCRA Letras Auction Strategy: Fix Rate leaks liquid pesos on low credibility vs Absorb Quantity pays +5..+25% TNA premium', () => {
  const crisis = SCENARIOS['herencia-critica'];
  const fixRatePolicy: PolicyDecision = {
    ...crisis.initialPolicy,
    fxInterventionUsdM: 800,
    sterilizationPct: 80,
    sterilizationStrategy: 'fix-rate',
    statement: '',
  };
  const absorbQtyPolicy: PolicyDecision = {
    ...fixRatePolicy,
    sterilizationStrategy: 'absorb-quantity',
  };

  const fixMetrics = calculateSterilizationAuctionMetrics(crisis.initialState, fixRatePolicy);
  const qtyMetrics = calculateSterilizationAuctionMetrics(crisis.initialState, absorbQtyPolicy);

  assert.equal(fixMetrics.ratePremiumTna, 0);
  assert.ok(fixMetrics.rolloverPct < 100, `Expected partial rollover in crisis fix-rate, got ${fixMetrics.rolloverPct}%`);
  assert.ok(fixMetrics.auctionLeakedPesosTrn > 0, 'Fix-rate under-subscription must leak liquid pesos to the street');

  assert.equal(qtyMetrics.rolloverPct, 100);
  assert.equal(qtyMetrics.auctionLeakedPesosTrn, 0);
  assert.ok(
    qtyMetrics.ratePremiumTna >= 5 && qtyMetrics.ratePremiumTna <= 25,
    `Expected rate premium between +5% and +25% TNA, got +${qtyMetrics.ratePremiumTna}%`
  );

  const fixTurn1 = calculateBaseTurn(
    crisis.initialState,
    fixRatePolicy,
    crisis.initialShock,
    defaultContext(crisis.trailingMonthlyInflations)
  );
  const qtyTurn1 = calculateBaseTurn(
    crisis.initialState,
    absorbQtyPolicy,
    crisis.initialShock,
    defaultContext(crisis.trailingMonthlyInflations)
  );

  assert.ok(
    qtyTurn1.endogenousEmissionTrn > fixTurn1.endogenousEmissionTrn,
    'Absorb-quantity rate premium must increase endogenous interest emission'
  );
  assert.ok(
    qtyTurn1.nextBaseSnapshot.remuneratedLiabilitiesTrn > fixTurn1.nextBaseSnapshot.remuneratedLiabilitiesTrn,
    'Absorb-quantity must grow remunerated liabilities faster'
  );
  assert.ok(
    fixTurn1.unsterilizedPesosTrn > qtyTurn1.unsterilizedPesosTrn,
    'Fix-rate must leave more liquid unsterilized pesos on the street'
  );

  // Month 2: leaked pesos from fix-rate drive higher lagged inflation & FX gap
  const fixTurn2 = calculateBaseTurn(
    fixTurn1.nextBaseSnapshot,
    { ...fixRatePolicy, fxInterventionUsdM: 0 },
    crisis.initialShock,
    {
      trailingMonthlyInflations: fixTurn1.updatedTrailingInflations,
      unsterilizedLagQueueTrn: fixTurn1.nextUnsterilizedLagQueueTrn,
      activeRofexContracts: [],
      activeAgreement: null,
    }
  );
  const qtyTurn2 = calculateBaseTurn(
    qtyTurn1.nextBaseSnapshot,
    { ...absorbQtyPolicy, fxInterventionUsdM: 0 },
    crisis.initialShock,
    {
      trailingMonthlyInflations: qtyTurn1.updatedTrailingInflations,
      unsterilizedLagQueueTrn: qtyTurn1.nextUnsterilizedLagQueueTrn,
      activeRofexContracts: [],
      activeAgreement: null,
    }
  );
  assert.ok(
    fixTurn2.nextBaseSnapshot.fxGap > qtyTurn2.nextBaseSnapshot.fxGap,
    'Unrenewed liquid pesos under fix-rate must widen FX gap in subsequent months'
  );
});

test('Dynamic FX Pass-Through: high gap (>60%) yields 20-30% pass-through while low gap (<15%) or unified float yields 65-85%', () => {
  const highGapPt = calculateDynamicPassThroughRate(85, false);
  const lowGapPt = calculateDynamicPassThroughRate(10, false);
  const unifiedPt = calculateDynamicPassThroughRate(5, true);

  assert.ok(highGapPt.rate >= 0.2 && highGapPt.rate <= 0.3, `Expected 20-30% for 85% gap, got ${highGapPt.ratePct}%`);
  assert.ok(lowGapPt.rate >= 0.65 && lowGapPt.rate <= 0.85, `Expected 65-85% for 10% gap, got ${lowGapPt.ratePct}%`);
  assert.ok(unifiedPt.rate >= 0.65 && unifiedPt.rate <= 0.85, `Expected 65-85% for unified float, got ${unifiedPt.ratePct}%`);

  // Same 10% official crawling peg devaluation produces much lower pass-through under 85% gap than 10% gap
  const base = SCENARIOS['atraso-elecciones'].initialState;
  const devalPolicy: PolicyDecision = {
    ...SCENARIOS['atraso-elecciones'].initialPolicy,
    crawlingPegRatePct: 10.0,
    statement: '',
  };
  const highGapTurn = calculateBaseTurn(
    { ...base, fxGap: 85.0 },
    devalPolicy,
    SCENARIOS['atraso-elecciones'].initialShock,
    defaultContext(SCENARIOS['atraso-elecciones'].trailingMonthlyInflations)
  );
  const lowGapTurn = calculateBaseTurn(
    { ...base, fxGap: 10.0 },
    devalPolicy,
    SCENARIOS['atraso-elecciones'].initialShock,
    defaultContext(SCENARIOS['atraso-elecciones'].trailingMonthlyInflations)
  );

  assert.ok(
    lowGapTurn.fxPassThroughPct > highGapTurn.fxPassThroughPct + 3.0,
    `Expected much higher immediate pass-through at 10% gap (${lowGapTurn.fxPassThroughPct} pp) vs 85% gap (${highGapTurn.fxPassThroughPct} pp)`
  );
  assert.ok(
    highGapTurn.nextBaseSnapshot.fxGap < 85.0 - 8.0,
    'Devaluing official FX under high gap (>60%) must compress FX gap rapidly'
  );

  // Verify structured tooltips exist for all 3 new liquidity/balance topics
  assert.ok(MACRO_TOOLTIPS.netReserves.title.includes('Brutas'));
  assert.ok(MACRO_TOOLTIPS.sterilizationStrategy.definition.length > 20);
  assert.ok(MACRO_TOOLTIPS.passThrough.definition.length > 20);
});

test('Dynamic Economy Minister profiles enforce distinct rules and trigger cabinet reshuffle on rupture or stagflation', () => {
  // 1. Orthodox Fiscal minister rewards zero emission + positive real rate by trimming fiscal deficit
  const fragil = SCENARIOS['estabilizacion-fragil'];
  assert.equal(fragil.initialState.minister?.profile, 'orthodox-fiscal');
  const orthodoxComply = calculateBaseTurn(
    fragil.initialState,
    { ...fragil.initialPolicy, policyRateTna: 55, treasuryAssistance: false, statement: '' },
    fragil.initialShock,
    defaultContext(fragil.trailingMonthlyInflations)
  );
  const orthodoxBreach = calculateBaseTurn(
    fragil.initialState,
    { ...fragil.initialPolicy, policyRateTna: 25, treasuryAssistance: true, statement: '' },
    fragil.initialShock,
    defaultContext(fragil.trailingMonthlyInflations)
  );
  assert.ok(
    orthodoxComply.nextBaseSnapshot.treasuryDeficitTrn < orthodoxBreach.nextBaseSnapshot.treasuryDeficitTrn,
    'Orthodox fiscal minister should reduce primary fiscal deficit when complying'
  );
  assert.ok(
    orthodoxComply.nextBaseSnapshot.sectors.economyMinistry > orthodoxBreach.nextBaseSnapshot.sectors.economyMinistry + 10,
    'Orthodox fiscal minister must penalize Treasury emission and negative real rate'
  );

  // 2. Pro-Consumption minister penalizes sharply when activity falls below 95 pts
  const elecciones = SCENARIOS['atraso-elecciones'];
  assert.equal(elecciones.initialState.minister?.profile, 'pro-consumption');
  const highActRun = calculateBaseTurn(
    { ...elecciones.initialState, activityIndex: 99.0 },
    { ...elecciones.initialPolicy, policyRateTna: 55, statement: '' },
    elecciones.initialShock,
    defaultContext(elecciones.trailingMonthlyInflations)
  );
  const lowActRun = calculateBaseTurn(
    { ...elecciones.initialState, activityIndex: 91.5 },
    { ...elecciones.initialPolicy, policyRateTna: 55, statement: '' },
    elecciones.initialShock,
    defaultContext(elecciones.trailingMonthlyInflations)
  );
  assert.ok(
    lowActRun.nextBaseSnapshot.sectors.economyMinistry < highActRun.nextBaseSnapshot.sectors.economyMinistry,
    'Pro-consumption minister must penalize alignment when activity drops below 95'
  );

  // 3. Cabinet Reshuffle after 2 consecutive months < 15% alignment
  const strainedSnap = {
    ...fragil.initialState,
    sectors: { ...fragil.initialState.sectors, economyMinistry: 10 },
    minister: {
      ...fragil.initialState.minister!,
      lowAlignmentStreak: 1,
    },
  };
  const reshuffleByRupture = calculateBaseTurn(
    strainedSnap,
    { ...fragil.initialPolicy, treasuryAssistance: true, policyRateTna: 20, statement: '' },
    fragil.initialShock,
    defaultContext(fragil.trailingMonthlyInflations)
  );
  assert.ok(reshuffleByRupture.cabinetChangeHeadline !== null, '2 consecutive months <15% must trigger cabinet reshuffle');
  assert.notEqual(
    reshuffleByRupture.nextBaseSnapshot.minister?.profile,
    'orthodox-fiscal',
    'Replacement minister must have a different profile'
  );
  assert.equal(reshuffleByRupture.nextBaseSnapshot.sectors.economyMinistry, 50, 'Reshuffle must reset ministry alignment to 50%');

  // 4. Cabinet Reshuffle on acute stagflation (activity < 88 && monthlyInflation > 12)
  const stagflationSnap = {
    ...elecciones.initialState,
    activityIndex: 84.5,
    monthlyInflation: 14.5,
  };
  const reshuffleByStagflation = calculateBaseTurn(
    stagflationSnap,
    { ...elecciones.initialPolicy, policyRateTna: 160, reserveRequirementPct: 55, statement: '' },
    elecciones.initialShock,
    defaultContext(elecciones.trailingMonthlyInflations)
  );
  assert.ok(reshuffleByStagflation.cabinetChangeHeadline !== null, 'Acute stagflation must trigger cabinet reshuffle');
  assert.notEqual(reshuffleByStagflation.nextBaseSnapshot.minister?.profile, 'pro-consumption');
  assert.equal(reshuffleByStagflation.nextBaseSnapshot.sectors.economyMinistry, 50);
});

test('Electoral Cycles: pre-electoral windows (19-24, 43-48) drive dollarization, 2x activity penalty, and resolve Elections on Months 24 & 48', () => {
  assert.equal(getElectoralCycleState(10).isPreElectoral, false);
  assert.equal(getElectoralCycleState(19).isPreElectoral, true);
  assert.equal(getElectoralCycleState(24).isElectionMonth, true);
  assert.equal(getElectoralCycleState(24).electionType, 'legislative');
  assert.equal(getElectoralCycleState(25).isPreElectoral, false);
  assert.equal(getElectoralCycleState(43).isPreElectoral, true);
  assert.equal(getElectoralCycleState(48).isElectionMonth, true);
  assert.equal(getElectoralCycleState(48).electionType, 'presidential');

  // Compare identical contractionary turn in Month 10 (normal) vs Month 21 (pre-electoral)
  const base = SCENARIOS['atraso-elecciones'].initialState;
  const tightPolicy: PolicyDecision = {
    ...SCENARIOS['atraso-elecciones'].initialPolicy,
    policyRateTna: 140,
    reserveRequirementPct: 52,
    crawlingPegRatePct: 8.0,
    statement: '',
  };
  const normalMonth = calculateBaseTurn(
    { ...base, month: 9, sectors: { ...base.sectors, economyMinistry: 65 } },
    tightPolicy,
    SCENARIOS['atraso-elecciones'].initialShock,
    defaultContext(SCENARIOS['atraso-elecciones'].trailingMonthlyInflations)
  );
  const preElectoralMonth = calculateBaseTurn(
    { ...base, month: 20, sectors: { ...base.sectors, economyMinistry: 65 } },
    tightPolicy,
    SCENARIOS['atraso-elecciones'].initialShock,
    defaultContext(SCENARIOS['atraso-elecciones'].trailingMonthlyInflations)
  );

  assert.ok(
    preElectoralMonth.nextBaseSnapshot.fxGap > normalMonth.nextBaseSnapshot.fxGap + 2.5,
    'Pre-electoral portfolio dollarization must push FX gap significantly higher'
  );
  assert.ok(
    preElectoralMonth.nextBaseSnapshot.netReservesUsdM < normalMonth.nextBaseSnapshot.netReservesUsdM,
    'Pre-electoral dollarization must drain net reserves'
  );
  assert.ok(
    preElectoralMonth.nextBaseSnapshot.sectors.economyMinistry < normalMonth.nextBaseSnapshot.sectors.economyMinistry,
    'Pre-electoral window must impose heavier political penalty (2x activity + FX jump)'
  );

  // Direct election outcome evaluator & Month 24 turn integration
  const winEval = evaluateElectionOutcome(
    { month: 24, dateLabel: 'Nov 2027', monthlyInflation: 2.2, activityIndex: 101.0, fxGap: 12.0, officialDevalPct: 2.0 },
    'legislative'
  );
  const lossEval = evaluateElectionOutcome(
    { month: 48, dateLabel: 'Nov 2029', monthlyInflation: 12.5, activityIndex: 88.0, fxGap: 82.0, officialDevalPct: 12.0 },
    'presidential'
  );
  assert.equal(winEval.won, true);
  assert.equal(winEval.credibilityDelta, 10);
  assert.equal(lossEval.won, false);
  assert.equal(lossEval.credibilityDelta, -10);

  // Executing Month 24 turn resolves Legislative Election
  const fragil = SCENARIOS['estabilizacion-fragil'];
  const month24Win = calculateBaseTurn(
    { ...fragil.initialState, month: 24, credibility: 55 },
    { ...fragil.initialPolicy, statement: '' },
    fragil.initialShock,
    defaultContext(fragil.trailingMonthlyInflations)
  );
  assert.ok(month24Win.electionOutcome !== null);
  assert.equal(month24Win.electionOutcome?.won, true);
  assert.equal(month24Win.electionOutcome?.credibilityDelta, 10);
  assert.equal(month24Win.nextBaseSnapshot.lastElectionOutcome?.won, true);
});

test('IMF Quarterly Audits: met targets auto-disburse +1500M, missed targets open Waiver/Suspend negotiation with 2-waiver cap', () => {
  const fragil = SCENARIOS['estabilizacion-fragil'];
  const imfAgreement = createLiquidityAgreement('imf-facility', 1, fragil.initialState.netReservesUsdM, 0);
  assert.equal(imfAgreement.targetMonth, 3);
  assert.equal(imfAgreement.quarterlyReserveGainTargetUsdM, DEFAULT_IMF_QUARTERLY_RESERVE_GAIN_USD_M);
  const targetRes = imfAgreement.targetNetReservesUsdM ?? fragil.initialState.netReservesUsdM + 3800;

  // 1. Met quarterly audit on Month 3 -> auto-credit +1500M, +5 Credibility, target rolls to Month 6
  const metStartSnap = {
    ...fragil.initialState,
    month: 2,
    netReservesUsdM: targetRes + 500,
    credibility: 60,
  };
  const metTurn = calculateBaseTurn(
    metStartSnap,
    { ...fragil.initialPolicy, treasuryAssistance: false, fxInterventionUsdM: 400, statement: '' },
    fragil.initialShock,
    {
      trailingMonthlyInflations: fragil.trailingMonthlyInflations,
      unsterilizedLagQueueTrn: [],
      activeRofexContracts: [],
      activeAgreement: imfAgreement,
      imfWaiversUsed: 0,
    }
  );
  assert.equal(metTurn.triggeredImfAudit, null);
  assert.equal(metTurn.agreementCredibilityDelta, 5);
  assert.equal(metTurn.nextActiveAgreement?.targetMonth, 6);
  assert.ok(
    metTurn.nextBaseSnapshot.netReservesUsdM >= metStartSnap.netReservesUsdM + DEFAULT_IMF_QUARTERLY_DISBURSEMENT_USD_M - 300,
    'Passed IMF audit must credit +USD 1.500M quarterly disbursement'
  );

  // 2. Missed quarterly audit on Month 3 (shortfall + Treasury emission) -> triggers interactive ImfAuditEvent
  const missedStartSnap = {
    ...fragil.initialState,
    month: 2,
    netReservesUsdM: fragil.initialState.netReservesUsdM - 1500,
    credibility: 60,
  };
  const missedTurn = calculateBaseTurn(
    missedStartSnap,
    { ...fragil.initialPolicy, treasuryAssistance: true, fxInterventionUsdM: -500, statement: '' },
    fragil.initialShock,
    {
      trailingMonthlyInflations: fragil.trailingMonthlyInflations,
      unsterilizedLagQueueTrn: [],
      activeRofexContracts: [],
      activeAgreement: imfAgreement,
      imfWaiversUsed: 0,
    }
  );
  assert.ok(missedTurn.triggeredImfAudit !== null, 'Missed IMF quarterly target must trigger ImfAuditEvent');
  assert.equal(missedTurn.triggeredImfAudit?.reservesMet, false);
  assert.equal(missedTurn.triggeredImfAudit?.zeroEmissionMet, false);
  assert.equal(missedTurn.triggeredImfAudit?.waiverDisbursementUsdM, Math.round(DEFAULT_IMF_QUARTERLY_DISBURSEMENT_USD_M * 0.7));
  assert.ok(missedTurn.nextActiveAgreement !== null, 'Agreement remains active pending player waiver/suspend decision');

  // 3. Option A: Request Waiver (1/2) -> +1050M (70%), -6 credibility, doubled +1600M target + positive real rate
  const waiverRes = applyImfAuditDecision(
    missedTurn.nextBaseSnapshot,
    missedTurn.nextActiveAgreement!,
    missedTurn.triggeredImfAudit!,
    'request-waiver'
  );
  assert.equal(waiverRes.waiverGranted, true);
  assert.equal(waiverRes.updatedSnapshot.netReservesUsdM, missedTurn.nextBaseSnapshot.netReservesUsdM + 1050);
  assert.equal(waiverRes.updatedSnapshot.credibility, missedTurn.nextBaseSnapshot.credibility - 6);
  assert.equal(waiverRes.nextAgreement?.waiversUsed, 1);
  assert.equal(waiverRes.nextAgreement?.quarterlyReserveGainTargetUsdM, DEFAULT_IMF_QUARTERLY_RESERVE_GAIN_USD_M * 2);
  assert.equal(waiverRes.nextAgreement?.requirePositiveRealRate, true);
  assert.equal(waiverRes.nextAgreement?.targetMonth, 6);

  // 4. Exhausted Waivers (2/2) -> requesting a 3rd waiver falls back to suspension
  const exhaustedAudit = { ...missedTurn.triggeredImfAudit!, waiversUsed: MAX_IMF_WAIVERS };
  const thirdWaiverAttempt = applyImfAuditDecision(
    missedTurn.nextBaseSnapshot,
    missedTurn.nextActiveAgreement!,
    exhaustedAudit,
    'request-waiver'
  );
  assert.equal(thirdWaiverAttempt.waiverGranted, false);
  assert.equal(thirdWaiverAttempt.nextAgreement, null);

  // 5. Option B: Suspend Agreement -> cancels agreement, -18 credibility, +8.5 pp FX gap
  const suspendRes = applyImfAuditDecision(
    missedTurn.nextBaseSnapshot,
    missedTurn.nextActiveAgreement!,
    missedTurn.triggeredImfAudit!,
    'suspend-agreement'
  );
  assert.equal(suspendRes.waiverGranted, false);
  assert.equal(suspendRes.nextAgreement, null);
  assert.equal(suspendRes.updatedSnapshot.credibility, Math.max(0, missedTurn.nextBaseSnapshot.credibility - 18));
  assert.ok(suspendRes.updatedSnapshot.fxGap >= missedTurn.nextBaseSnapshot.fxGap + 8.0);

  // Verify structured tooltips exist for all 3 new political/electoral/IMF topics
  assert.ok(MACRO_TOOLTIPS.economyMinister.definition.length > 20);
  assert.ok(MACRO_TOOLTIPS.electoralClimate.definition.length > 20);
  assert.ok(MACRO_TOOLTIPS.imfAuditWaiver.definition.length > 20);
});

test('City Thermometer reacts to real rates, encaje breaches (< -2000M), and inflation spikes', () => {
  const fragil = SCENARIOS['estabilizacion-fragil'];
  const calmPolicy: PolicyDecision = {
    ...fragil.initialPolicy,
    policyRateTna: 55, // TEM ~4.52% > 2.2% inflation -> real positive rate
    reserveRequirementPct: 24,
    statement: '',
  };
  const calmProjected = {
    ...fragil.initialState,
    monthlyInflation: 1.9,
    netReservesUsdM: fragil.initialState.netReservesUsdM + 600,
    fxGap: 10,
    credibility: 74,
    activityIndex: 101.2,
    sectors: { ...fragil.initialState.sectors, banks: 72 },
  };
  const calmMetrics = calculateCityThermometer(fragil.initialState, calmPolicy, calmProjected);
  assert.ok(
    calmMetrics.plazoFijoRolloverPct > 80,
    `Expected >80% rollover on positive real rate, got ${calmMetrics.plazoFijoRolloverPct}%`
  );
  assert.ok(
    calmMetrics.usdDepositFlowUsdM > 0,
    `Expected positive USD deposit inflow under calm reserves, got ${calmMetrics.usdDepositFlowUsdM}`
  );
  assert.equal(calmMetrics.streetAlert, null);

  // Crisis: negative real rate + net reserves below -2000M (using private encajes) + inflation jump
  const crisis = SCENARIOS['herencia-critica'];
  const loosePolicy: PolicyDecision = {
    ...crisis.initialPolicy,
    policyRateTna: 30, // TEM ~2.47% << 14% inflation -> strongly negative real rate
    reserveRequirementPct: 48,
    statement: '',
  };
  const encajeRunProjected = {
    ...crisis.initialState,
    monthlyInflation: 18.0,
    netReservesUsdM: -4800,
    fxGap: 115,
    credibility: 18,
    activityIndex: 89.0,
    sectors: { ...crisis.initialState.sectors, banks: 22 },
  };
  const crisisMetrics = calculateCityThermometer(crisis.initialState, loosePolicy, encajeRunProjected);
  assert.ok(
    crisisMetrics.plazoFijoRolloverPct < 70,
    `Expected <70% rollover under negative real rate & encaje run, got ${crisisMetrics.plazoFijoRolloverPct}%`
  );
  assert.ok(
    crisisMetrics.usdDepositFlowUsdM < 0,
    `Expected negative USD deposit flow (withdrawals) below -2000M, got ${crisisMetrics.usdDepositFlowUsdM}`
  );
  assert.ok(
    crisisMetrics.massConsumptionIndex < calmMetrics.massConsumptionIndex - 10,
    'Inflation acceleration and recession must compress Mass Consumption Index'
  );
  assert.ok(crisisMetrics.streetAlert !== null && crisisMetrics.streetAlert.includes('ventanilla'));
});

test('Milestones timeline detects key mandate inflection points without duplicating one-off milestones', () => {
  const prev = sanitizeSnapshot({
    ...SCENARIOS['atraso-elecciones'].initialState,
    month: 12,
    monthlyInflation: 3.1,
    netReservesUsdM: -400,
    cepoLayers: {
      importQuotas: true,
      financialDollarIntervention: false,
      retailSavingsRestriction: false,
    },
  });
  const next = sanitizeSnapshot({
    ...prev,
    month: 13,
    monthlyInflation: 1.8,
    netReservesUsdM: 450,
    fxGap: 4.5,
    credibility: 78,
    cepoLayers: {
      importQuotas: false,
      financialDollarIntervention: false,
      retailSavingsRestriction: false,
    },
  });

  const firstPass = detectTurnMilestones({
    prev,
    next,
    existingMilestones: [],
    cabinetChangeHeadline: 'CAMBIO DE GABINETE · Asume nuevo ministro.',
    electionOutcome: {
      month: 24,
      dateLabel: 'Nov 2027',
      electionType: 'legislative',
      won: true,
      headline: 'Triunfo legislativo.',
      summary: 'Respaldo político renovado.',
      credibilityDelta: 10,
      ministryAlignmentDelta: 15,
    },
    unifiedFloatBonusTriggered: true,
    currencyRunTriggered: false,
  });

  assert.ok(firstPass.some((m) => m.id === 'first-low-inflation-2'));
  assert.ok(firstPass.some((m) => m.id === 'reserves-above-zero'));
  assert.ok(firstPass.some((m) => m.title.includes('Levantamiento total del cepo')));
  assert.ok(firstPass.some((m) => m.title === 'Cambio de Ministro de Economía'));
  assert.ok(firstPass.some((m) => m.title.includes('Elecciones Legislativas')));
  assert.equal(firstPass[0].snapshot.monthlyInflation, 1.8);
  assert.equal(firstPass[0].snapshot.netReservesUsdM, 450);

  // Deduplication: staying < 2% inflation in month 14 must NOT add a second 'first-low-inflation-2'
  const secondPass = detectTurnMilestones({
    prev: next,
    next: sanitizeSnapshot({ ...next, month: 14, monthlyInflation: 1.5, netReservesUsdM: -2600 }),
    existingMilestones: firstPass,
    cabinetChangeHeadline: null,
    electionOutcome: null,
    unifiedFloatBonusTriggered: false,
    currencyRunTriggered: false,
  });
  assert.equal(
    secondPass.some((m) => m.id === 'first-low-inflation-2'),
    false,
    'One-off <2% inflation milestone must not duplicate'
  );
  assert.ok(
    secondPass.some((m) => m.title === 'Perforación crítica de encajes'),
    'Crossing below -USD 2.000M must log critical encaje milestone'
  );
});

test('Sandbox Mode disables Game Over / 48-month cap and Manual Shocks mutate macro state deterministically', () => {
  const base = SCENARIOS['herencia-critica'].initialState;

  // Sandbox stays ongoing past Month 48 and even under extreme collapse metrics
  const sandboxExtreme = evaluateMandateStatus(
    { ...base, month: 75, monthlyInflation: 44.0, netReservesUsdM: -12000, credibility: 0 },
    [],
    'sandbox'
  );
  assert.equal(sandboxExtreme.outcome, 'ongoing');

  // Electoral cycle wraps cleanly beyond Month 48
  assert.equal(getElectoralCycleState(72).isElectionMonth, true);
  assert.equal(getElectoralCycleState(72).electionType, 'legislative');
  assert.equal(getElectoralCycleState(96).electionType, 'presidential');

  // 1. Devaluation +30%
  const deval = applySandboxManualShock(base, 'devaluation-30', []);
  assert.ok(
    Math.abs(deval.updatedSnapshot.officialFx - base.officialFx * 1.3) < 2,
    'Devaluation 30% must raise official FX by ~30%'
  );
  assert.ok(deval.updatedSnapshot.monthlyInflation > base.monthlyInflation);
  assert.ok(deval.updatedSnapshot.fxGap < base.fxGap);

  // 2. Soy Boom
  const soy = applySandboxManualShock(base, 'soy-boom', []);
  assert.equal(soy.updatedSnapshot.globalContext.commoditiesIndex, 135);
  assert.equal(soy.updatedSnapshot.netReservesUsdM, base.netReservesUsdM + 1400);

  // 3. Bank Run
  const run = applySandboxManualShock(base, 'bank-run', []);
  assert.equal(run.updatedSnapshot.netReservesUsdM, base.netReservesUsdM - 1200);
  assert.ok(run.updatedSnapshot.sectors.banks < base.sectors.banks);
  assert.ok(run.updatedSnapshot.fxGap >= base.fxGap + 12);

  // 4. Massive Emission
  const emit = applySandboxManualShock(base, 'massive-emission', []);
  assert.ok(emit.updatedSnapshot.monetaryBaseTrn >= base.monetaryBaseTrn + 5.4);
  assert.equal(emit.updatedLagQueueTrn[0], 5.5);
});

test('Autopilot Baseline simulation runs frozen Month 1 levers over identical shocks and quantifies value added', () => {
  const cfg = SCENARIOS['herencia-critica'];
  const start = cfg.initialState;
  const playerTrajectory = [
    ...cfg.preMandateHistory,
    start,
    sanitizeSnapshot({ ...start, month: 2, dateLabel: 'Feb 2027', monthlyInflation: 7.5, netReservesUsdM: -2100, activityIndex: 94.0 }),
    sanitizeSnapshot({ ...start, month: 3, dateLabel: 'Mar 2027', monthlyInflation: 4.8, netReservesUsdM: -600, activityIndex: 96.2 }),
    sanitizeSnapshot({ ...start, month: 4, dateLabel: 'Abr 2027', monthlyInflation: 2.6, netReservesUsdM: 1200, activityIndex: 98.5 }),
    sanitizeSnapshot({ ...start, month: 5, dateLabel: 'May 2027', monthlyInflation: 1.7, netReservesUsdM: 2800, activityIndex: 100.1 }),
  ];
  const shocks = [cfg.initialShock, cfg.initialShock, cfg.initialShock, cfg.initialShock];

  const comparison = simulateBaselineAutopilot('herencia-critica', playerTrajectory, shocks);
  assert.equal(comparison.baselineHistory.length, 5, 'Baseline history must align with Month 1..5 points');
  assert.ok(
    comparison.cumulativeInflationDiffPct > 10,
    `Expected player stabilization to avoid >10% cumulative inflation vs autopilot, got ${comparison.cumulativeInflationDiffPct}%`
  );
  assert.ok(
    comparison.reservesDiffUsdM > 3000,
    `Expected player to hold >+3000M more net reserves vs autopilot, got ${comparison.reservesDiffUsdM}`
  );
  assert.ok(comparison.summaryText.includes('Piloto Automático'));

  // Verify Layer 3 structured tooltips and storage round-trip for gameMode + milestones
  assert.ok(MACRO_TOOLTIPS.cityThermometer.definition.length > 20);
  assert.ok(MACRO_TOOLTIPS.milestonesTimeline.definition.length > 20);
  assert.ok(MACRO_TOOLTIPS.sandboxMode.definition.length > 20);
  assert.ok(MACRO_TOOLTIPS.autopilotBaseline.definition.length > 20);

  const mem = new Map<string, string>();
  const mockStorage: StorageAdapter = {
    getItem: (k) => mem.get(k) ?? null,
    setItem: (k, v) => {
      mem.set(k, v);
    },
    removeItem: (k) => {
      mem.delete(k);
    },
  };
  const mStart = createEventMilestone('m-start', 'Inicio Lab', 'Detalle', 'political', start);
  saveMandateSession(
    {
      scenarioId: 'herencia-critica',
      gameMode: 'sandbox',
      history: [...cfg.preMandateHistory, start],
      trailingInflations: cfg.trailingMonthlyInflations,
      unsterilizedLagQueueTrn: [],
      activeRofexContracts: [],
      activeAgreement: null,
      pendingAuction: null,
      resolvedAuctionMonths: [],
      latestAuctionNotice: null,
      currentShock: cfg.initialShock,
      sectorMessages: cfg.initialSectorMessages,
      advisorTip: cfg.initialAdvisorTip,
      policy: { ...cfg.initialPolicy, statement: '' },
      turnLogs: [],
      milestones: [mStart],
      turnShocks: [cfg.initialShock],
    },
    mockStorage
  );
  const loaded = loadMandateSession(mockStorage);
  assert.equal(loaded?.gameMode, 'sandbox');
  assert.equal(loaded?.milestones?.length, 1);
  assert.equal(loaded?.turnShocks?.length, 1);
});

test('Nominal Anchor Regimes: Inflation Targeting quarterly bonus & miss penalty, Monetary Aggregates 2x gap breach, FX Bands defense/break, and -12 pts mid-mandate switch penalty', () => {
  const cfg = SCENARIOS['estabilizacion-fragil'];
  const basePolicy: PolicyDecision = { ...cfg.initialPolicy, statement: '' };

  // 1. Mid-mandate switch penalty: 0 pts in Month 2, -12 pts in Month 5
  const m2Snap = sanitizeSnapshot({
    ...cfg.initialState,
    month: 2,
    credibility: 70,
    nominalAnchor: createInitialNominalAnchorState('inflation-targeting', cfg.initialState),
  });
  const m2Switch = applyNominalAnchorSwitch(m2Snap, 'fx-bands');
  assert.equal(m2Switch.penaltyPts, 0);
  assert.equal(m2Switch.updatedSnapshot.credibility, 70);
  assert.equal(m2Switch.updatedSnapshot.nominalAnchor?.regime, 'fx-bands');

  const m5Snap = sanitizeSnapshot({
    ...cfg.initialState,
    month: 5,
    credibility: 70,
    nominalAnchor: createInitialNominalAnchorState('inflation-targeting', cfg.initialState),
  });
  const m5Switch = applyNominalAnchorSwitch(m5Snap, 'monetary-aggregates');
  assert.equal(m5Switch.penaltyPts, NOMINAL_ANCHOR_SWITCH_PENALTY_PTS);
  assert.equal(m5Switch.updatedSnapshot.credibility, 58);
  assert.equal(m5Switch.updatedSnapshot.nominalAnchor?.regime, 'monetary-aggregates');

  // 2. Inflation Targeting: 3rd consecutive hit grants +3 credibility vs 2nd consecutive miss deducts -6 credibility
  const itHitSnap = sanitizeSnapshot({
    ...cfg.initialState,
    credibility: 60,
    nominalAnchor: {
      ...createInitialNominalAnchorState('inflation-targeting', cfg.initialState),
      inflationTargetMonthlyPct: 8.0, // easily met
      inflationHitStreak: 2,
    },
  });
  const itMissSnap = sanitizeSnapshot({
    ...cfg.initialState,
    credibility: 60,
    nominalAnchor: {
      ...createInitialNominalAnchorState('inflation-targeting', cfg.initialState),
      inflationTargetMonthlyPct: 1.0, // guaranteed miss
      inflationMissStreak: 1,
    },
  });
  const itHitTurn = calculateBaseTurn(itHitSnap, basePolicy, cfg.initialShock, defaultContext(cfg.trailingMonthlyInflations));
  const itMissTurn = calculateBaseTurn(itMissSnap, basePolicy, cfg.initialShock, defaultContext(cfg.trailingMonthlyInflations));
  assert.equal(itHitTurn.nextBaseSnapshot.nominalAnchor?.inflationHitStreak, 3);
  assert.equal(itMissTurn.nextBaseSnapshot.nominalAnchor?.inflationMissStreak, 2);
  assert.ok(
    itHitTurn.nextBaseSnapshot.credibility >= itMissTurn.nextBaseSnapshot.credibility + 8,
    `Expected >= +8 pts credibility spread between 3rd hit (${itHitTurn.nextBaseSnapshot.credibility}) and 2nd miss (${itMissTurn.nextBaseSnapshot.credibility})`
  );

  // 3. Monetary Aggregates: breaching Base cap inflicts severe extra FX gap penalty vs compliance
  const aggComplySnap = sanitizeSnapshot({
    ...cfg.initialState,
    nominalAnchor: {
      ...createInitialNominalAnchorState('monetary-aggregates', cfg.initialState),
      monetaryBaseCapTrn: cfg.initialState.monetaryBaseTrn + 5.0,
    },
  });
  const aggBreachSnap = sanitizeSnapshot({
    ...cfg.initialState,
    nominalAnchor: {
      ...createInitialNominalAnchorState('monetary-aggregates', cfg.initialState),
      monetaryBaseCapTrn: cfg.initialState.monetaryBaseTrn - 2.0,
    },
  });
  const aggComplyTurn = calculateBaseTurn(aggComplySnap, { ...basePolicy, treasuryAssistance: false }, cfg.initialShock, defaultContext(cfg.trailingMonthlyInflations));
  const aggBreachTurn = calculateBaseTurn(aggBreachSnap, { ...basePolicy, treasuryAssistance: true }, cfg.initialShock, defaultContext(cfg.trailingMonthlyInflations));
  assert.ok(
    aggBreachTurn.nextBaseSnapshot.fxGap > aggComplyTurn.nextBaseSnapshot.fxGap + 10,
    `Breaching Monetary Base cap must heavily widen FX gap (${aggBreachTurn.nextBaseSnapshot.fxGap}% vs ${aggComplyTurn.nextBaseSnapshot.fxGap}%)`
  );

  // 4. FX Bands: inside band gives predictability bonus; hitting ceiling with reserves triggers defense; hitting ceiling without reserves breaks band
  const bandInsideSnap = sanitizeSnapshot({
    ...cfg.initialState,
    netReservesUsdM: 8000,
    nominalAnchor: {
      ...createInitialNominalAnchorState('fx-bands', cfg.initialState),
      bandFloorFx: 800,
      bandCeilingFx: 1500,
    },
  });
  const bandDefendSnap = sanitizeSnapshot({
    ...cfg.initialState,
    netReservesUsdM: 8000,
    nominalAnchor: {
      ...createInitialNominalAnchorState('fx-bands', cfg.initialState),
      bandFloorFx: 700,
      bandCeilingFx: cfg.initialState.officialFx * 0.96, // forces ceiling hit
    },
  });
  const bandBreakSnap = sanitizeSnapshot({
    ...cfg.initialState,
    netReservesUsdM: -4800,
    nominalAnchor: {
      ...createInitialNominalAnchorState('fx-bands', cfg.initialState),
      bandFloorFx: 700,
      bandCeilingFx: cfg.initialState.officialFx * 0.96,
    },
  });
  const insideTurn = calculateBaseTurn(bandInsideSnap, basePolicy, cfg.initialShock, defaultContext(cfg.trailingMonthlyInflations));
  const defendTurn = calculateBaseTurn(bandDefendSnap, basePolicy, cfg.initialShock, defaultContext(cfg.trailingMonthlyInflations));
  const breakTurn = calculateBaseTurn(bandBreakSnap, basePolicy, cfg.initialShock, defaultContext(cfg.trailingMonthlyInflations));

  assert.ok(insideTurn.nextBaseSnapshot.sectors.exporters > defendTurn.nextBaseSnapshot.sectors.exporters);
  assert.ok(
    defendTurn.nextBaseSnapshot.netReservesUsdM < insideTurn.nextBaseSnapshot.netReservesUsdM - 500,
    'Defending FX band ceiling must spend reserves'
  );
  assert.equal(breakTurn.nextBaseSnapshot.nominalAnchor?.bandBroken, true);
  assert.ok(
    breakTurn.nextBaseSnapshot.fxGap > defendTurn.nextBaseSnapshot.fxGap + 10,
    'Breaking FX band without reserves must trigger currency run on FX gap'
  );
});

test('Interest Rate Corridor (Pases Pasivos vs Pases Activos): narrow corridor boosts Banks & liquidity cost while wide corridor adds volatility drag', () => {
  const narrow = calculateRateCorridorMetrics(60, 66);
  const balanced = calculateRateCorridorMetrics(60, 75);
  const wide = calculateRateCorridorMetrics(60, 95);

  assert.equal(narrow.regime, 'narrow');
  assert.equal(narrow.banksDeltaPts, 3);
  assert.ok(narrow.endogenousRateAdjustmentPct > 0);

  assert.equal(balanced.regime, 'balanced');
  assert.equal(balanced.banksDeltaPts, 0);

  assert.equal(wide.regime, 'wide');
  assert.equal(wide.banksDeltaPts, -2);
  assert.ok(wide.activityVolatilityDrag < 0);
  assert.ok(wide.remVolatilityPp > 0);
  assert.ok(wide.endogenousRateAdjustmentPct < 0);

  // Active ceiling is always clamped >= passive floor
  const inverted = calculateRateCorridorMetrics(80, 50);
  assert.equal(inverted.activeTna, 80);
  assert.equal(inverted.spreadPts, 0);

  // Integration check in calculateBaseTurn
  const cfg = SCENARIOS['atraso-elecciones'];
  const narrowTurn = calculateBaseTurn(
    cfg.initialState,
    { ...cfg.initialPolicy, policyRateTna: 65, activeRepoRateTna: 70, statement: '' },
    cfg.initialShock,
    defaultContext(cfg.trailingMonthlyInflations)
  );
  const wideTurn = calculateBaseTurn(
    cfg.initialState,
    { ...cfg.initialPolicy, policyRateTna: 65, activeRepoRateTna: 100, statement: '' },
    cfg.initialShock,
    defaultContext(cfg.trailingMonthlyInflations)
  );
  assert.equal(
    narrowTurn.nextBaseSnapshot.sectors.banks - wideTurn.nextBaseSnapshot.sectors.banks,
    5,
    'Narrow (+3) vs Wide (-2) corridor should create a 5-point Banks relation spread'
  );
  assert.ok(
    narrowTurn.endogenousEmissionTrn > wideTurn.endogenousEmissionTrn,
    'Narrow corridor should incur higher BCRA liquidity intervention cost than wide corridor'
  );
  assert.ok(
    wideTurn.nextBaseSnapshot.activityIndex < narrowTurn.nextBaseSnapshot.activityIndex,
    'Wide corridor credit rate volatility should slightly drag economic activity'
  );
});

test('Maturity Wall (>40% surcharge) and Voluntary Debt Swap (CER / Dollar-Linked) with quarterly cooldown & tooltips', () => {
  const cfg = SCENARIOS['atraso-elecciones'];
  const initialWall = createInitialMaturityWall(cfg.initialState.remuneratedLiabilitiesTrn);
  const wallSummary = evaluateMaturityWall(initialWall, 1);

  assert.equal(wallSummary.buckets.length, 6);
  assert.equal(wallSummary.hasWall, true, 'Initial Letras profile starts with M+1 > 40% Muro de Vencimientos');
  assert.ok(wallSummary.wallSurchargeTna >= 4, `Expected surcharge >= 4% TNA, got ${wallSummary.wallSurchargeTna}`);
  assert.equal(wallSummary.canSwap, true);

  const snapWithWall = sanitizeSnapshot({
    ...cfg.initialState,
    maturityWall: initialWall,
  });

  // Execute Voluntary Debt Swap (CER) -> clears immediate wall and activates 3-month cooldown
  const swapRes = executeVoluntaryDebtSwap(snapWithWall, 'cer');
  assert.equal(swapRes.executed, true);
  assert.ok(swapRes.swappedTrn > 0);
  assert.ok((swapRes.updatedSnapshot.maturityWall?.indexedLongTermDebtTrn ?? 0) > 0);
  assert.equal(swapRes.updatedSnapshot.maturityWall?.indexedType, 'cer');

  const postSwapSummary = evaluateMaturityWall(swapRes.updatedSnapshot.maturityWall!, 1);
  assert.equal(postSwapSummary.hasWall, false, 'Voluntary swap must clear the >40% immediate maturity wall');
  assert.equal(postSwapSummary.wallSurchargeTna, 0);
  assert.equal(postSwapSummary.canSwap, false, 'Swap must enter 3-month quarterly cooldown');
  assert.equal(postSwapSummary.nextSwapAvailableMonth, 4);

  // Attempting a second swap immediately fails cleanly
  const blockedSwap = executeVoluntaryDebtSwap(swapRes.updatedSnapshot, 'dollar-linked');
  assert.equal(blockedSwap.executed, false);

  // In next turn, swapped indexed debt accrues ongoing CER service cost while wall surcharge is gone
  const turnAfterSwap = calculateBaseTurn(
    swapRes.updatedSnapshot,
    { ...cfg.initialPolicy, statement: '' },
    cfg.initialShock,
    defaultContext(cfg.trailingMonthlyInflations)
  );
  assert.equal(turnAfterSwap.maturityWallSurchargeTna, 0);
  assert.ok(turnAfterSwap.indexedDebtServiceTrn > 0, 'CER indexed long-term debt must accrue financial cost in subsequent turns');

  // Verify structured tooltips exist for all 3 Advanced Monetary Architecture topics
  assert.ok(MACRO_TOOLTIPS.nominalAnchor.definition.length > 20);
  assert.ok(MACRO_TOOLTIPS.rateCorridor.definition.length > 20);
  assert.ok(MACRO_TOOLTIPS.maturityWallSwap.definition.length > 20);
});

test('Scenario catalog includes all 6 scenarios and structured tooltips for Block 2 scenarios', () => {
  assert.equal(SCENARIO_LIST.length, 6);
  const ids = SCENARIO_LIST.map((s) => s.id);
  assert.ok(ids.includes('caja-conversion'));
  assert.ok(ids.includes('super-ciclo-commodities'));
  assert.ok(ids.includes('silla-caliente'));

  for (const s of SCENARIO_LIST) {
    assert.ok(s.victorySummary.length > 10, `Scenario ${s.id} must define victorySummary`);
    assert.equal(s.initialState.scenarioId, s.id);
  }

  for (const key of ['currencyBoardExit', 'dutchDiseaseCycle', 'hotSeatMandate'] as const) {
    const tip = MACRO_TOOLTIPS[key];
    assert.ok(tip.title.length > 5);
    assert.ok(tip.definition.length > 20);
    assert.ok(tip.positiveEffects.length > 10);
    assert.ok(tip.risks.length > 10);
  }
});

test('Scenario 1 (Caja de Conversión 1 a 1): enforces rigid parity & zero Treasury emission, drains -600M/mo, allows controlled exit, and checks victory criteria', () => {
  const cfg = SCENARIOS['caja-conversion'];
  const start = sanitizeSnapshot(cfg.initialState);

  // Rigid $1.00 parity survives sanitization and starts with exact brief metrics
  assert.equal(start.officialFx, 1.0);
  assert.equal(start.currencyBoardActive, true);
  assert.equal(start.monthlyInflation, 0.2);
  assert.equal(start.grossReservesUsdM, 14000);
  assert.equal(start.activityIndex, 84.0);
  assert.equal(start.itcrm, 68.0);
  assert.equal(start.credibility, 55);

  // While 1 a 1 is active: Treasury emission is strictly blocked, officialFx remains $1.00, reserves drain by capital flight
  const attemptEmitPolicy: PolicyDecision = {
    ...cfg.initialPolicy,
    treasuryAssistance: true,
    crawlingPegRatePct: 8.0,
    fxInterventionUsdM: 0,
    statement: '',
  };
  const boardTurn = calculateBaseTurn(
    start,
    attemptEmitPolicy,
    cfg.initialShock,
    defaultContext(cfg.trailingMonthlyInflations)
  );
  assert.equal(boardTurn.fiscalEmissionTrn, 0, 'Currency board must legally block Treasury emission');
  assert.equal(boardTurn.nextBaseSnapshot.officialFx, 1.0, 'Official FX must remain locked at $1.00 under 1 a 1');
  assert.ok(
    boardTurn.nextBaseSnapshot.netReservesUsdM <= start.netReservesUsdM - 450,
    `Expected capital flight drain under 1 a 1, went from ${start.netReservesUsdM} to ${boardTurn.nextBaseSnapshot.netReservesUsdM}`
  );
  assert.ok(
    boardTurn.nextBaseSnapshot.activityIndex <= start.activityIndex,
    'Overvalued 1 a 1 parity must keep activity trapped in recession'
  );

  // Controlled exit to FX Bands releases parity, rebounds ITCRM > 110, and creates milestone
  const exitRes = exitCurrencyBoard(start, 'fx-bands');
  assert.equal(exitRes.updatedSnapshot.currencyBoardActive, false);
  assert.equal(exitRes.updatedSnapshot.officialFx, 1.75);
  assert.equal(exitRes.updatedSnapshot.nominalAnchor?.regime, 'fx-bands');
  assert.ok(
    exitRes.updatedSnapshot.itcrm >= 110,
    `Expected ITCRM rebound >= 110 after convertibility exit, got ${exitRes.updatedSnapshot.itcrm}`
  );
  assert.ok(exitRes.updatedSnapshot.monthlyInflation > start.monthlyInflation);
  assert.ok(exitRes.milestone.title.includes('Salida del 1 a 1'));

  // Victory conditions after completing Month 48 (month: 49): must have exited 1 a 1, IPC < 2.5%, Net > 8000M, Activity > 102
  const stillLocked = evaluateMandateStatus(
    { ...start, month: 49, currencyBoardActive: true, monthlyInflation: 0.4, netReservesUsdM: 9500, activityIndex: 105 },
    [],
    'standard',
    'caja-conversion'
  );
  assert.equal(stillLocked.outcome, 'term-completed-partial', 'Must not win if still trapped in 1 a 1');
  assert.equal(stillLocked.targets.extraMet, false);

  const exitedVictory = evaluateMandateStatus(
    { ...exitRes.updatedSnapshot, month: 49, monthlyInflation: 1.9, netReservesUsdM: 9200, activityIndex: 104.5 },
    [],
    'standard',
    'caja-conversion'
  );
  assert.equal(exitedVictory.outcome, 'victory');
  assert.equal(exitedVictory.targets.inflationMet, true);
  assert.equal(exitedVictory.targets.reservesMet, true);
  assert.equal(exitedVictory.targets.activityMet, true);
  assert.equal(exitedVictory.targets.extraMet, true);
});

test('Scenario 2 (Súper Ciclo de Commodities): sustains 145 pts boom, triggers Dutch Disease when ITCRM < 75, crashes to 78 pts on Month 21, and checks victory criteria', () => {
  const cfg = SCENARIOS['super-ciclo-commodities'];
  const start = sanitizeSnapshot(cfg.initialState);

  assert.equal(start.globalContext.commoditiesIndex, 145);
  assert.equal(start.monthlyInflation, 3.0);
  assert.equal(start.netReservesUsdM, 9000);
  assert.equal(start.fxGap, 15.0);
  assert.equal(start.activityIndex, 104.0);
  assert.equal(start.credibility, 65);
  assert.equal(start.minister?.profile, 'pro-consumption');

  // Dutch Disease triggers in Phase 1 when ITCRM falls below 75 (same policy, isolating ITCRM threshold)
  const sameLowCrawlPolicy: PolicyDecision = { ...cfg.initialPolicy, crawlingPegRatePct: 0.5, statement: '' };
  const healthyItcrmTurn = calculateBaseTurn(
    { ...start, month: 6, itcrm: 82.0 },
    sameLowCrawlPolicy,
    cfg.initialShock,
    defaultContext(cfg.trailingMonthlyInflations)
  );
  const dutchDiseaseTurn = calculateBaseTurn(
    { ...start, month: 6, itcrm: 71.0 },
    sameLowCrawlPolicy,
    cfg.initialShock,
    defaultContext(cfg.trailingMonthlyInflations)
  );
  assert.equal(healthyItcrmTurn.nextBaseSnapshot.dutchDiseaseActive, false);
  assert.equal(dutchDiseaseTurn.nextBaseSnapshot.dutchDiseaseActive, true);
  assert.ok(
    dutchDiseaseTurn.nextBaseSnapshot.activityIndex < healthyItcrmTurn.nextBaseSnapshot.activityIndex - 0.8,
    `Dutch Disease (ITCRM < 75) must penalize industrial activity (${dutchDiseaseTurn.nextBaseSnapshot.activityIndex} vs ${healthyItcrmTurn.nextBaseSnapshot.activityIndex})`
  );
  assert.ok(
    dutchDiseaseTurn.nextBaseSnapshot.sectors.economyMinistry <
      healthyItcrmTurn.nextBaseSnapshot.sectors.economyMinistry,
    'Dutch Disease must irritate the Desarrollista Minister'
  );

  // Month 21 Commodity Crash: Commodities plummet to 78 pts; low buffer (<18,000M) suffers severe external shock vs high buffer (>18,000M)
  const lowBufferPreCrash = sanitizeSnapshot({
    ...start,
    month: 20,
    netReservesUsdM: 12000,
    credibility: 65,
    fxGap: 18.0,
  });
  const highBufferPreCrash = sanitizeSnapshot({
    ...start,
    month: 20,
    netReservesUsdM: 21500,
    credibility: 65,
    fxGap: 18.0,
  });
  const lowBufferCrash = calculateBaseTurn(
    lowBufferPreCrash,
    { ...cfg.initialPolicy, statement: '' },
    cfg.initialShock,
    defaultContext(cfg.trailingMonthlyInflations)
  );
  const highBufferCrash = calculateBaseTurn(
    highBufferPreCrash,
    { ...cfg.initialPolicy, statement: '' },
    cfg.initialShock,
    defaultContext(cfg.trailingMonthlyInflations)
  );

  assert.equal(lowBufferCrash.nextBaseSnapshot.globalContext.commoditiesIndex, 78);
  assert.equal(lowBufferCrash.nextBaseSnapshot.commodityCrashTriggered, true);
  assert.equal(highBufferCrash.nextBaseSnapshot.globalContext.commoditiesIndex, 78);
  assert.ok(
    lowBufferCrash.nextBaseSnapshot.fxGap > highBufferCrash.nextBaseSnapshot.fxGap + 5,
    'Entering Month 21 crash without >USD 18.000M buffer must trigger severe FX gap shock'
  );
  assert.ok(
    highBufferCrash.nextBaseSnapshot.credibility > lowBufferCrash.nextBaseSnapshot.credibility + 4,
    'Entering Month 21 crash with >USD 18.000M buffer must cushion credibility vs severe shock'
  );

  // Victory after completing Month 48 (month: 49): Net >= 12000, IPC < 2.0%, Activity > 98
  const winSuperCycle = evaluateMandateStatus(
    { ...start, month: 49, netReservesUsdM: 12500, monthlyInflation: 1.7, activityIndex: 99.2 },
    [],
    'standard',
    'super-ciclo-commodities'
  );
  assert.equal(winSuperCycle.outcome, 'victory');

  const missReservesSuperCycle = evaluateMandateStatus(
    { ...start, month: 49, netReservesUsdM: 10500, monthlyInflation: 1.7, activityIndex: 99.2 },
    [],
    'standard',
    'super-ciclo-commodities'
  );
  assert.equal(missReservesSuperCycle.outcome, 'term-completed-partial');
  assert.equal(missReservesSuperCycle.targets.reservesMet, false);
});

test('Scenario 3 (Silla Caliente · Relevo Mes 22): starts at Month 22 with mandatory conference, 2x expectations multiplier, and custom victory targets', () => {
  const cfg = SCENARIOS['silla-caliente'];
  const start = sanitizeSnapshot(cfg.initialState);

  assert.equal(start.month, 22);
  assert.equal(start.monthlyInflation, 14.5);
  assert.equal(start.netReservesUsdM, -4800);
  assert.equal(start.fxGap, 110.0);
  assert.equal(start.monetaryBaseTrn, 15.0);
  assert.equal(start.remuneratedLiabilitiesTrn, 27.0); // 180% of monetary base
  assert.equal(start.credibility, 15);
  assert.equal(start.sectors.banks, 25);
  assert.equal(start.sectors.exporters, 25);
  assert.equal(start.sectors.economyMinistry, 25);

  // Mandatory Emergency Press Conference on Month 22 (first turn)
  const prevSnap = cfg.preMandateHistory[cfg.preMandateHistory.length - 1];
  const initialPolicyFull: PolicyDecision = { ...cfg.initialPolicy, statement: '' };
  const commReq = evaluateCommunicationRequirement(start, prevSnap, initialPolicyFull, cfg.initialShock, start);
  assert.equal(commReq.level, 'required');
  assert.ok(
    commReq.primaryReason.includes('Conferencia de prensa obligatoria'),
    `Expected inaugural press conference requirement, got: ${commReq.primaryReason}`
  );

  // 2x expectations multiplier on applyMarketEvaluation compared to standard scenario
  const standardBase = calculateBaseTurn(
    { ...start, scenarioId: 'herencia-critica', credibility: 40 },
    { ...cfg.initialPolicy, statement: 'Ancla fiscal estricta y plan monetario.' },
    cfg.initialShock,
    defaultContext(cfg.trailingMonthlyInflations)
  );
  const hotSeatBase = calculateBaseTurn(
    { ...start, scenarioId: 'silla-caliente', credibility: 40 },
    { ...cfg.initialPolicy, statement: 'Ancla fiscal estricta y plan monetario.' },
    cfg.initialShock,
    defaultContext(cfg.trailingMonthlyInflations)
  );
  const sampleEval: MarketEvaluation = {
    marketReactionHeadline: 'Señal creíble de estabilización.',
    analystQuote: 'El mercado descuenta disciplina.',
    advisorTip: 'Mantener consistencia.',
    credibilityDelta: 4,
    inflationExpectationModifier: -0.6,
    sectorReactions: cfg.initialSectorMessages,
    nextMonthShock: {
      title: 'Calma',
      description: 'Sin sobresaltos',
      category: 'Financiero',
      severity: cfg.initialShock.severity,
      inflationPressure: 0,
      reservesImpactUsdM: 0,
      fxGapPressure: 0,
      activityImpact: 0,
      treasuryNeedDeltaBn: 0,
    },
  };
  const stdApplied = applyMarketEvaluation(standardBase, sampleEval, cfg.trailingMonthlyInflations);
  const hotApplied = applyMarketEvaluation(hotSeatBase, sampleEval, cfg.trailingMonthlyInflations);
  const stdSpeechCredGain = stdApplied.finalSnapshot.credibility - standardBase.nextBaseSnapshot.credibility;
  const hotSpeechCredGain = hotApplied.finalSnapshot.credibility - hotSeatBase.nextBaseSnapshot.credibility;
  assert.equal(
    hotSpeechCredGain,
    stdSpeechCredGain * 2,
    `Hot Seat 2x expectations multiplier must double speech credibility delta (${hotSpeechCredGain} vs ${stdSpeechCredGain})`
  );
  assert.ok(
    hotApplied.finalSnapshot.monthlyInflation < stdApplied.finalSnapshot.monthlyInflation,
    `Hot Seat 2x expectations multiplier must amplify disinflationary speech impact (${hotApplied.finalSnapshot.monthlyInflation}% vs ${stdApplied.finalSnapshot.monthlyInflation}%)`
  );

  // Victory after completing Month 48 (month: 49): Net > 1000M, IPC < 2.5%, Credibility > 60%
  const winHotSeat = evaluateMandateStatus(
    { ...start, month: 49, netReservesUsdM: 2200, monthlyInflation: 2.1, credibility: 65, activityIndex: 95 },
    [],
    'standard',
    'silla-caliente'
  );
  assert.equal(winHotSeat.outcome, 'victory');
  assert.equal(winHotSeat.targets.activityMet, true); // 3rd slot maps to Credibility > 60%

  const lowCredHotSeat = evaluateMandateStatus(
    { ...start, month: 49, netReservesUsdM: 2200, monthlyInflation: 2.1, credibility: 52, activityIndex: 105 },
    [],
    'standard',
    'silla-caliente'
  );
  assert.equal(lowCredHotSeat.outcome, 'term-completed-partial');
  assert.equal(lowCredHotSeat.targets.activityMet, false);
});

test('Block 3 · Bank Stress Test (LCR): healthy baseline vs severe shock triggers <85% Corralito risk, reserves drain, and emergency rediscount emission', () => {
  const healthySnap = sanitizeSnapshot({
    ...SCENARIOS['estabilizacion-fragil'].initialState,
    netReservesUsdM: 6500,
    reserveRequirementPct: 30,
    sectors: { economyMinistry: 65, banks: 75, exporters: 70 },
    credibility: 75,
  });

  const baseline = runBankStressTest(healthySnap, {
    fxJumpPct: 0,
    pesoDepositRunPct: 0,
    usdDepositRunPct: 0,
  });
  assert.ok(baseline.lcrPct > 110, `Expected healthy baseline LCR > 110%, got ${baseline.lcrPct}%`);
  assert.equal(baseline.status, 'healthy');
  assert.equal(baseline.corralitoRisk, false);
  assert.equal(baseline.emergencyRediscountTrn, 0);

  const severe = runBankStressTest(healthySnap, {
    fxJumpPct: 65,
    pesoDepositRunPct: 40,
    usdDepositRunPct: 45,
  });
  assert.ok(severe.lcrPct < 85, `Expected severe shock LCR < 85%, got ${severe.lcrPct}%`);
  assert.equal(severe.status, 'critical');
  assert.equal(severe.corralitoRisk, true);
  assert.ok(severe.statusLabel.includes('Corralito'));
  assert.ok(
    severe.postShockNetReservesUsdM < healthySnap.netReservesUsdM - 3000,
    'Severe USD deposit run + FX jump must sharply drain post-shock net reserves'
  );
  assert.ok(
    severe.emergencyRediscountTrn > 0,
    `Severe peso deposit run must require emergency rediscount emission, got ${severe.emergencyRediscountTrn}`
  );
  assert.ok(severe.preventiveRecommendation.length > 25);
});

test('Block 3 · Semestral Credit Ratings: Month 6 triggers evaluation with Upgrade/Downgrade economics, Repo rates, and 3 agency commentaries', () => {
  const fragil = SCENARIOS['estabilizacion-fragil'];
  const startRating = createInitialCreditRating({
    month: 1,
    netReservesUsdM: -1500,
    fxGap: 55,
    monthlyInflation: 7.5,
    credibility: 42,
    scenarioId: 'atraso-elecciones',
  });
  assert.equal(startRating.grade, 'B-');

  // 1. Strong semester -> Upgrade (+4 credibility, lower Repo rate, 3 agency reports)
  const upgradeEval = evaluateSemestralCreditRating(
    { ...startRating, semesterStartReservesUsdM: -1500, semesterTreasuryEmissions: 0, semesterAnchorBreaches: 0 },
    {
      month: 6,
      dateLabel: 'May 2027',
      netReservesUsdM: 5200,
      monthlyInflation: 1.8,
      fxGap: 8.0,
      credibility: 78,
      nominalAnchor: createInitialNominalAnchorState('inflation-targeting', fragil.initialState),
      scenarioId: 'atraso-elecciones',
    }
  );
  assert.equal(upgradeEval.report.action, 'upgrade');
  assert.ok(
    CREDIT_RATING_SCALE.indexOf(upgradeEval.report.newRating) >
      CREDIT_RATING_SCALE.indexOf(startRating.grade),
    `Expected Upgrade from ${startRating.grade}, got ${upgradeEval.report.newRating}`
  );
  assert.equal(upgradeEval.report.credibilityDelta, 4);
  assert.ok(
    upgradeEval.report.repoAnnualRatePct < startRating.repoAnnualRatePct,
    'Upgrade must reduce international Repo financing rate'
  );
  assert.equal(upgradeEval.report.agencyCommentaries.length, 3);
  assert.deepEqual(
    upgradeEval.report.agencyCommentaries.map((c) => c.agency),
    ["S&P / Moody's", 'JP Morgan', 'Consultora Macro Local']
  );

  // 2. Bad semester with fiscal emissions & reserves collapse -> Downgrade (-5 credibility, +fxGap, higher Repo rate)
  const downgradeEval = evaluateSemestralCreditRating(
    { ...startRating, grade: 'B', score: 62, semesterStartReservesUsdM: 4000, semesterTreasuryEmissions: 3, semesterAnchorBreaches: 2 },
    {
      month: 6,
      dateLabel: 'May 2027',
      netReservesUsdM: -3200,
      monthlyInflation: 13.5,
      fxGap: 92.0,
      credibility: 24,
      nominalAnchor: createInitialNominalAnchorState('inflation-targeting', fragil.initialState),
      scenarioId: 'atraso-elecciones',
    }
  );
  assert.equal(downgradeEval.report.action, 'downgrade');
  assert.equal(downgradeEval.report.credibilityDelta, -5);
  assert.ok(downgradeEval.report.fxGapDelta >= 3.5);
  assert.equal(downgradeEval.report.newOutlook, 'Negativa');

  // 3. Automatic Month 6 trigger inside calculateBaseTurn + milestone logging
  const month5Snap = sanitizeSnapshot({
    ...fragil.initialState,
    month: 5,
    netReservesUsdM: 6800,
    monthlyInflation: 1.9,
    fxGap: 9.0,
    credibility: 78,
    creditRating: {
      ...startRating,
      grade: 'B-',
      score: 48,
      semesterStartReservesUsdM: 1200,
      semesterTreasuryEmissions: 0,
      semesterAnchorBreaches: 0,
    },
  });
  const month6Turn = calculateBaseTurn(
    month5Snap,
    { ...fragil.initialPolicy, treasuryAssistance: false, statement: '' },
    fragil.initialShock,
    defaultContext(fragil.trailingMonthlyInflations)
  );
  assert.ok(month6Turn.semestralRatingReport !== null, 'Month 6 must trigger semestralRatingReport');
  assert.equal(month6Turn.semestralRatingReport?.month, 6);
  const ratingMilestones = detectTurnMilestones({
    prev: month5Snap,
    next: month6Turn.nextBaseSnapshot,
    existingMilestones: [],
    cabinetChangeHeadline: null,
    electionOutcome: null,
    unifiedFloatBonusTriggered: false,
    currencyRunTriggered: false,
    semestralRatingReport: month6Turn.semestralRatingReport,
  });
  assert.ok(
    ratingMilestones.some((m) => m.id === `credit-rating-${month6Turn.semestralRatingReport?.action}-m6`),
    'Semestral rating upgrade/downgrade must be logged as a mandate milestone'
  );
});

test('Block 3 · Official Technical Bulletin Markdown export & structured tooltips completeness', () => {
  const cfg = SCENARIOS['atraso-elecciones'];
  const init = sanitizeSnapshot(cfg.initialState);
  const curr = sanitizeSnapshot({
    ...init,
    month: 12,
    dateLabel: 'Nov 2027',
    monthlyInflation: 2.4,
    netReservesUsdM: 4200,
    fxGap: 14.5,
    activityIndex: 100.2,
    credibility: 72,
  });
  const assessment = evaluateMandateStatus(curr, [], 'standard', cfg.id);
  const md = buildTechnicalBulletinMarkdown({
    scenarioName: cfg.name,
    gameMode: 'standard',
    initialState: init,
    currentState: curr,
    history: [...cfg.preMandateHistory, init, curr],
    milestones: [
      createEventMilestone('m-test', 'Unificación cambiaria', 'Salida ordenada del cepo.', 'positive', curr),
    ],
    assessment,
  });

  assert.ok(md.includes('BANCO CENTRAL DE LA REPÚBLICA ARGENTINA (BCRA)'));
  assert.ok(md.includes('1. Resumen de Indicadores Macroeconómicos'));
  assert.ok(md.includes('2. Hoja de Balance (Activo vs. Pasivo)'));
  assert.ok(md.includes('3. Evolución Histórica del Mandato'));
  assert.ok(md.includes('4. Cronología de Hitos y Dictamen Técnico'));
  assert.ok(md.includes('Unificación cambiaria'));
  assert.ok(md.includes('Dictamen Técnico Oficial'));

  for (const key of ['bankStressTest', 'creditRating', 'proceduralGenerator'] as const) {
    const tip = MACRO_TOOLTIPS[key];
    assert.ok(tip.title.length > 5, `Tooltip ${key} missing title`);
    assert.ok(tip.definition.length > 20, `Tooltip ${key} missing definition`);
    assert.ok(tip.positiveEffects.length > 10, `Tooltip ${key} missing positiveEffects`);
    assert.ok(tip.risks.length > 10, `Tooltip ${key} missing risks`);
  }
});

test('Procedural Generator · All 4 difficulties strictly respect numeric ranges & generate unique scenarios', () => {
  const focuses = ['random', 'inflation-crisis', 'fx-reserves-crisis', 'debt-liabilities-bomb'] as const;

  for (const diff of DIFFICULTY_LIST) {
    const bounds = DIFFICULTY_PROFILES[diff.id];
    const seenSignatures = new Set<string>();

    for (let i = 0; i < 40; i++) {
      const focus = focuses[i % focuses.length];
      const cfg = generateScenarioByDifficulty(diff.id, { focus, seed: 1000 + i * 7919 + diff.id.length });
      const s = cfg.initialState;
      const ratioPct = (s.remuneratedLiabilitiesTrn / s.monetaryBaseTrn) * 100;

      assert.ok(
        s.monthlyInflation >= bounds.inflationRange[0] && s.monthlyInflation <= bounds.inflationRange[1],
        `${diff.id} inflation ${s.monthlyInflation} out of [${bounds.inflationRange}]`
      );
      assert.ok(
        s.netReservesUsdM >= bounds.netReservesRange[0] && s.netReservesUsdM <= bounds.netReservesRange[1],
        `${diff.id} netReserves ${s.netReservesUsdM} out of [${bounds.netReservesRange}]`
      );
      assert.ok(
        s.fxGap >= bounds.fxGapRange[0] && s.fxGap <= bounds.fxGapRange[1],
        `${diff.id} fxGap ${s.fxGap} out of [${bounds.fxGapRange}]`
      );
      assert.ok(
        s.credibility >= bounds.credibilityRange[0] && s.credibility <= bounds.credibilityRange[1],
        `${diff.id} credibility ${s.credibility} out of [${bounds.credibilityRange}]`
      );
      assert.ok(
        s.activityIndex >= bounds.activityRange[0] && s.activityIndex <= bounds.activityRange[1],
        `${diff.id} activity ${s.activityIndex} out of [${bounds.activityRange}]`
      );
      assert.ok(
        ratioPct >= bounds.remuneratedRatioRange[0] - 0.05 && ratioPct <= bounds.remuneratedRatioRange[1] + 0.05,
        `${diff.id} remRatio ${ratioPct.toFixed(2)}% out of [${bounds.remuneratedRatioRange}]`
      );

      seenSignatures.add(
        `${s.monthlyInflation}|${s.netReservesUsdM}|${s.fxGap}|${s.officialFx}|${s.credibility}`
      );
    }

    assert.ok(
      seenSignatures.size >= 35,
      `${diff.id} should produce highly unique scenarios across rolls (got ${seenSignatures.size}/40)`
    );
  }
});

test('Procedural Generator · Derived FX math, real rate lag, cabinet/global randomization & emergency relief M10-M20', () => {
  const seenMinisters = new Set<string>();

  for (let i = 0; i < 60; i++) {
    const easy = generateScenarioByDifficulty('estabilizacion-ordenada', {
      focus: 'random',
      startMode: 'month-1',
      seed: 5000 + i,
    });
    const hard = generateScenarioByDifficulty('herencia-critica', {
      focus: 'fx-reserves-crisis',
      startMode: 'emergency-relief',
      seed: 9000 + i,
    });
    const nightmare = generateScenarioByDifficulty('colapso-sistemico', {
      focus: 'debt-liabilities-bomb',
      startMode: 'emergency-relief',
      seed: 13000 + i,
    });

    for (const cfg of [easy, hard, nightmare]) {
      const s = cfg.initialState;
      // Official FX $800..$1.400 and Financial FX = Official * (1 + fxGap/100)
      assert.ok(s.officialFx >= 800 && s.officialFx <= 1400, `officialFx ${s.officialFx} out of [800, 1400]`);
      const expectedFinancial = Number((s.officialFx * (1 + s.fxGap / 100)).toFixed(1));
      assert.equal(
        s.financialFx,
        expectedFinancial,
        `financialFx ${s.financialFx} must equal officialFx*(1+fxGap/100) = ${expectedFinancial}`
      );

      // Fed 2.0%..5.75% and Commodities 80..135
      assert.ok(
        s.globalContext.fedRatePct >= 2.0 && s.globalContext.fedRatePct <= 5.75,
        `fedRatePct ${s.globalContext.fedRatePct} out of [2.0, 5.75]`
      );
      assert.ok(
        s.globalContext.commoditiesIndex >= 80 && s.globalContext.commoditiesIndex <= 135,
        `commoditiesIndex ${s.globalContext.commoditiesIndex} out of [80, 135]`
      );

      if (s.minister) seenMinisters.add(s.minister.profile);
    }

    // Easy starts with positive real rate; Hard & Nightmare start with negative real rate (monetary lag)
    assert.ok(
      easy.initialState.policyRateTem > easy.initialState.monthlyInflation,
      `Easy should start with positive real rate (TEM ${easy.initialState.policyRateTem} vs IPC ${easy.initialState.monthlyInflation})`
    );
    assert.ok(
      hard.initialState.policyRateTem < hard.initialState.monthlyInflation,
      `Hard should start with negative real rate (TEM ${hard.initialState.policyRateTem} vs IPC ${hard.initialState.monthlyInflation})`
    );
    assert.ok(
      nightmare.initialState.policyRateTem < nightmare.initialState.monthlyInflation,
      `Nightmare should start with negative real rate (TEM ${nightmare.initialState.policyRateTem} vs IPC ${nightmare.initialState.monthlyInflation})`
    );

    // Month 1 vs Emergency Relief (Months 10..20)
    assert.equal(easy.initialState.month, 1);
    assert.equal(easy.proceduralMeta?.isEmergencyRelief, false);
    assert.ok(
      hard.initialState.month >= 10 && hard.initialState.month <= 20,
      `Emergency relief startMonth ${hard.initialState.month} must be in [10, 20]`
    );
    assert.equal(hard.proceduralMeta?.isEmergencyRelief, true);
    assert.equal(hard.preMandateHistory.length, 3);
    assert.equal(hard.preMandateHistory[2].month, hard.initialState.month - 1);
  }

  assert.equal(seenMinisters.size, 3, 'All 3 minister profiles must be randomly rolled');
});

test('Procedural Generator · Dynamic victory targets, autopilot baseline & storage persistence round-trip', () => {
  const cfg = generateScenarioByDifficulty('colapso-sistemico', {
    focus: 'inflation-crisis',
    startMode: 'emergency-relief',
    seed: 202705,
  });
  assert.ok(cfg.victoryTargets, 'Procedural scenario must include adaptive victoryTargets');
  const vt = cfg.victoryTargets!;

  // Passing a turn preserves victoryTargets on the next snapshot
  const turn = calculateBaseTurn(
    cfg.initialState,
    { ...cfg.initialPolicy, statement: '' },
    cfg.initialShock,
    defaultContext(cfg.trailingMonthlyInflations)
  );
  assert.deepEqual(turn.nextBaseSnapshot.victoryTargets, vt);

  // Victory evaluation respects adaptive victoryTargets at Month 49
  const winSnap = sanitizeSnapshot({
    ...cfg.initialState,
    month: 49,
    monthlyInflation: Number((vt.maxMonthlyInflationPct - 0.4).toFixed(1)),
    netReservesUsdM: vt.minNetReservesUsdM + 500,
    activityIndex: vt.minActivityIndex + 2,
    credibility: (vt.minCredibility ?? 50) + 5,
  });
  const winEval = evaluateMandateStatus(winSnap, [], 'standard', cfg.id);
  assert.equal(winEval.outcome, 'victory');
  assert.equal(winEval.targets.inflationMet, true);
  assert.equal(winEval.targets.reservesMet, true);
  assert.equal(winEval.targets.activityMet, true);
  assert.equal(winEval.targets.extraMet, true);

  const partialSnap = sanitizeSnapshot({
    ...winSnap,
    credibility: (vt.minCredibility ?? 50) - 10,
  });
  const partialEval = evaluateMandateStatus(partialSnap, [], 'standard', cfg.id);
  assert.equal(partialEval.outcome, 'term-completed-partial');

  // Autopilot comparison works with procedural ScenarioConfig override
  const autopilot = simulateBaselineAutopilot(
    cfg.id,
    [cfg.initialState, turn.nextBaseSnapshot],
    [cfg.initialShock],
    cfg
  );
  assert.equal(autopilot.baselineHistory.length, 2);

  // Storage round-trip persists procedural scenarioConfig cleanly
  const mem = new Map<string, string>();
  const adapter = {
    getItem: (k: string) => mem.get(k) ?? null,
    setItem: (k: string, v: string) => {
      mem.set(k, v);
    },
    removeItem: (k: string) => {
      mem.delete(k);
    },
  };
  const savedOk = saveMandateSession(
    {
      runId: 'proc-run-1',
      scenarioId: cfg.id,
      scenarioConfig: cfg,
      gameMode: 'standard',
      history: [...cfg.preMandateHistory, cfg.initialState, turn.nextBaseSnapshot],
      trailingInflations: cfg.trailingMonthlyInflations,
      unsterilizedLagQueueTrn: [],
      activeRofexContracts: [],
      activeAgreement: null,
      pendingAuction: null,
      resolvedAuctionMonths: [],
      latestAuctionNotice: null,
      currentShock: cfg.initialShock,
      sectorMessages: cfg.initialSectorMessages,
      advisorTip: cfg.initialAdvisorTip,
      policy: { ...cfg.initialPolicy, statement: '' },
      turnLogs: [],
    },
    adapter
  );
  assert.equal(savedOk, true);
  const loaded = loadMandateSession(adapter);
  assert.ok(loaded !== null, 'Procedural saved session must reload cleanly');
  assert.equal(loaded?.scenarioId, 'colapso-sistemico');
  assert.equal(loaded?.scenarioConfig?.proceduralMeta?.dossierCode, cfg.proceduralMeta?.dossierCode);
  assert.equal(loaded?.scenarioConfig?.initialState.officialFx, cfg.initialState.officialFx);
});

test('Capital Markets (BYMA) · Initial calibration scales Country Risk (pb), inverse AL30D (35-85 USD), Merval USD & 6 ADRs', () => {
  const easy = generateScenarioByDifficulty('estabilizacion-ordenada', { seed: 4242 });
  const crisis = generateScenarioByDifficulty('colapso-sistemico', { seed: 4242 });

  const easyMkt = easy.initialState.capitalMarkets!;
  const crisisMkt = crisis.initialState.capitalMarkets!;

  assert.ok(easyMkt && crisisMkt, 'Both scenarios must carry sanitized capitalMarkets');
  assert.ok(
    easyMkt.countryRiskBps >= 450 && easyMkt.countryRiskBps <= 950,
    `Easy Country Risk should start near ~650 pb, got ${easyMkt.countryRiskBps} pb`
  );
  assert.ok(
    crisisMkt.countryRiskBps >= 1950 && crisisMkt.countryRiskBps <= 2850,
    `Crisis Country Risk should start near ~2400 pb, got ${crisisMkt.countryRiskBps} pb`
  );

  // AL30D strictly inverse to Country Risk and bounded in [35, 85]
  assert.ok(easyMkt.al30dParityUsd > crisisMkt.al30dParityUsd + 20);
  assert.ok(easyMkt.al30dParityUsd >= 35 && easyMkt.al30dParityUsd <= 85);
  assert.ok(crisisMkt.al30dParityUsd >= 35 && crisisMkt.al30dParityUsd <= 85);
  assert.equal(computeAl30dParityFromCountryRisk(350), 85);
  assert.equal(computeAl30dParityFromCountryRisk(2800), 35);
  assert.ok(
    computeAl30dParityFromCountryRisk(800) > computeAl30dParityFromCountryRisk(1600),
    'AL30D parity must monotonically fall when Country Risk rises'
  );

  // Merval USD higher in easy than crisis, and all 6 Panel Líder ADRs present
  assert.ok(easyMkt.mervalUsd > crisisMkt.mervalUsd);
  assert.deepEqual(
    easyMkt.equities.map((e) => e.ticker),
    ['GGAL', 'BMA', 'YPFD', 'PAMP', 'TXAR', 'CRES']
  );
  assert.equal(PANEL_LIDER_SPECS.length, 6);
  for (const q of easyMkt.equities) {
    assert.ok(q.priceUsd > 0 && Number.isFinite(q.priceUsd));
    assert.ok(q.driverLabel.length > 5);
  }
});

test('Capital Markets (BYMA) · Fiscal emission & encaje breach spike Country Risk while discipline lowers it and moves AL30D inversely', () => {
  const cfg = generateScenarioByDifficulty('equilibrio-fragil', { seed: 7771 });
  const baseSnap = sanitizeSnapshot({
    ...cfg.initialState,
    netReservesUsdM: 1200,
    fxGap: 35,
    credibility: 55,
    monthlyInflation: 4.5,
  });

  const disciplinedPolicy: PolicyDecision = {
    ...cfg.initialPolicy,
    policyRateTna: 72,
    reserveRequirementPct: 24,
    fxInterventionUsdM: 700,
    treasuryAssistance: false,
    statement: '',
  };
  const recklessPolicy: PolicyDecision = {
    ...cfg.initialPolicy,
    policyRateTna: 30,
    reserveRequirementPct: 48,
    fxInterventionUsdM: -1800,
    treasuryAssistance: true,
    statement: '',
  };

  const disciplinedTurn = calculateBaseTurn(
    baseSnap,
    disciplinedPolicy,
    cfg.initialShock,
    defaultContext(cfg.trailingMonthlyInflations)
  );
  const recklessTurn = calculateBaseTurn(
    baseSnap,
    recklessPolicy,
    cfg.initialShock,
    defaultContext(cfg.trailingMonthlyInflations)
  );

  const discMkt = disciplinedTurn.nextBaseSnapshot.capitalMarkets!;
  const reckMkt = recklessTurn.nextBaseSnapshot.capitalMarkets!;

  assert.ok(
    reckMkt.countryRiskBps > discMkt.countryRiskBps + 180,
    `Fiscal emission + reserve drain must spike Country Risk (${reckMkt.countryRiskBps} vs ${discMkt.countryRiskBps} pb)`
  );
  assert.ok(
    discMkt.al30dParityUsd > reckMkt.al30dParityUsd,
    `AL30D must be higher under monetary discipline (USD ${discMkt.al30dParityUsd} vs USD ${reckMkt.al30dParityUsd})`
  );
  assert.ok(
    discMkt.mervalUsd > reckMkt.mervalUsd,
    `S&P Merval USD should reward discipline over emission (${discMkt.mervalUsd} vs ${reckMkt.mervalUsd})`
  );
});

test('Capital Markets (BYMA) · Sectoral ADR sensitivities, Live Preview stances & capitalMarkets tooltip', () => {
  const cfg = generateScenarioByDifficulty('equilibrio-fragil', { seed: 9191 });
  const baseSnap = sanitizeSnapshot({
    ...cfg.initialState,
    netReservesUsdM: 3500,
    fxGap: 28,
    itcrm: 98,
    activityIndex: 99,
    credibility: 62,
    monthlyInflation: 4.0,
    reserveRequirementPct: 32,
    policyRateTna: 65,
    cepoLayers: {
      importQuotas: true,
      financialDollarIntervention: true,
      retailSavingsRestriction: false,
    },
    globalContext: {
      ...cfg.initialState.globalContext,
      commoditiesIndex: 122,
    },
  });

  // Scenario A: Lower encajes + lift cepo + competitive crawl -> GGAL, YPFD, CRES should turn bullish
  const proMarketTurn = calculateBaseTurn(
    baseSnap,
    {
      ...cfg.initialPolicy,
      policyRateTna: 58,
      reserveRequirementPct: 16,
      crawlingPegRatePct: 6.0,
      cepoLayers: {
        importQuotas: false,
        financialDollarIntervention: false,
        retailSavingsRestriction: false,
      },
      exchangeRegime: 'free-float',
      fxInterventionUsdM: 400,
      treasuryAssistance: false,
      statement: '',
    },
    cfg.initialShock,
    defaultContext(cfg.trailingMonthlyInflations)
  );
  const proPreview = previewCapitalMarketsImpact(baseSnap, proMarketTurn.nextBaseSnapshot);
  assert.equal(proPreview.equities.GGAL.stance, 'bullish');
  assert.equal(proPreview.equities.GGAL.stanceLabel, '▲ Alcista');
  assert.equal(proPreview.equities.YPFD.stance, 'bullish');
  assert.equal(proPreview.equities.CRES.stance, 'bullish');

  // Scenario B: Hike rates sharply + high encajes + SIRA import quotas -> TXAR and GGAL turn bearish
  const squeezeTurn = calculateBaseTurn(
    baseSnap,
    {
      ...cfg.initialPolicy,
      policyRateTna: 135,
      reserveRequirementPct: 52,
      crawlingPegRatePct: 0.5,
      cepoLayers: {
        importQuotas: true,
        financialDollarIntervention: true,
        retailSavingsRestriction: true,
      },
      exchangeRegime: 'strict-controls',
      fxInterventionUsdM: -900,
      treasuryAssistance: true,
      statement: '',
    },
    cfg.initialShock,
    defaultContext(cfg.trailingMonthlyInflations)
  );
  const squeezePreview = previewCapitalMarketsImpact(baseSnap, squeezeTurn.nextBaseSnapshot);
  assert.equal(squeezePreview.equities.TXAR.stance, 'bearish');
  assert.equal(squeezePreview.equities.TXAR.stanceLabel, '▼ Bajista');
  assert.equal(squeezePreview.equities.GGAL.stance, 'bearish');

  // Tooltip completeness
  const tip = MACRO_TOOLTIPS.capitalMarkets;
  assert.ok(tip.title.includes('Merval') && tip.title.includes('Riesgo País'));
  assert.ok(tip.definition.length > 30);
  assert.ok(tip.positiveEffects.length > 30);
  assert.ok(tip.risks.length > 30);
});

test('BCRA President Archetypes: Day-1 modifiers and passive turn-by-turn advantages/disadvantages', () => {
  assert.equal(PRESIDENT_ARCHETYPE_LIST.length, 3);
  const cfg = SCENARIOS['atraso-elecciones'];
  const neutralSnap = sanitizeSnapshot({
    ...cfg.initialState,
    monthlyInflation: 4.0,
    credibility: 50,
    fxGap: 30,
    activityIndex: 100,
    policyRateTna: 55,
    sectors: { economyMinistry: 50, banks: 50, exporters: 50 },
  });

  // 1. Day-1 starting adjustments
  const hawkStart = applyPresidentArchetypeToSnapshot(neutralSnap, 'monetary-hawk');
  const pragmaticStart = applyPresidentArchetypeToSnapshot(neutralSnap, 'pragmatic-desk');
  const devStart = applyPresidentArchetypeToSnapshot(neutralSnap, 'developmentalist');

  assert.equal(hawkStart.credibility, 60, 'Halcón Monetario must start with +10 Credibility');
  assert.equal(pragmaticStart.sectors.banks, 62, 'Pragmático de Mesa must start with +12 Banks');
  assert.equal(devStart.sectors.economyMinistry, 65, 'Desarrollista must start with +15 Economy Ministry');
  assert.equal(devStart.sectors.exporters, 65, 'Desarrollista must start with +15 Exporters');
  assert.equal(devStart.credibility, 40, 'Desarrollista must start with -10 Credibility');
  assert.equal(devStart.fxGap, 38, 'Desarrollista must start with +8 pp FX gap pressure');
  assert.ok(devStart.financialFx > neutralSnap.financialFx, 'Desarrollista financial FX must reflect higher gap');

  // 2. Passive Disinflation & Activity trade-offs under high positive real rate (115% TNA vs 4% IPC)
  const highRatePolicy = {
    ...cfg.initialPolicy,
    policyRateTna: 115,
    fxInterventionUsdM: 800,
    sterilizationPct: 100,
    sterilizationStrategy: 'absorb-quantity' as const,
    treasuryAssistance: false,
    statement: '',
  };
  const sameBaseHawk = sanitizeSnapshot({ ...neutralSnap, presidentArchetype: 'monetary-hawk' });
  const sameBaseDev = sanitizeSnapshot({ ...neutralSnap, presidentArchetype: 'developmentalist' });
  const sameBasePrag = sanitizeSnapshot({ ...neutralSnap, presidentArchetype: 'pragmatic-desk' });

  const baseTurn = calculateBaseTurn(neutralSnap, highRatePolicy, cfg.initialShock, {
    ...defaultContext(cfg.trailingMonthlyInflations),
    disableRandomBlackSwans: true,
  });
  const hawkTurn = calculateBaseTurn(sameBaseHawk, highRatePolicy, cfg.initialShock, {
    ...defaultContext(cfg.trailingMonthlyInflations),
    disableRandomBlackSwans: true,
  });
  const devTurn = calculateBaseTurn(sameBaseDev, highRatePolicy, cfg.initialShock, {
    ...defaultContext(cfg.trailingMonthlyInflations),
    disableRandomBlackSwans: true,
  });

  assert.ok(
    hawkTurn.nextBaseSnapshot.monthlyInflation < baseTurn.nextBaseSnapshot.monthlyInflation,
    `Halcón Monetario must reduce inflation faster with positive real rate (${hawkTurn.nextBaseSnapshot.monthlyInflation} vs ${baseTurn.nextBaseSnapshot.monthlyInflation})`
  );
  assert.ok(
    hawkTurn.nextBaseSnapshot.activityIndex < baseTurn.nextBaseSnapshot.activityIndex,
    `Halcón Monetario must lose activity faster when hiking rates (${hawkTurn.nextBaseSnapshot.activityIndex} vs ${baseTurn.nextBaseSnapshot.activityIndex})`
  );
  assert.ok(
    devTurn.nextBaseSnapshot.activityIndex > baseTurn.nextBaseSnapshot.activityIndex,
    `Desarrollista activity must resist high rates better (${devTurn.nextBaseSnapshot.activityIndex} vs ${baseTurn.nextBaseSnapshot.activityIndex})`
  );

  // 3. Pragmático de Mesa: better sterilization auction reception vs stricter IMF & Credit Rating scrutiny
  const baseAuctionAbsorb = calculateSterilizationAuctionMetrics(neutralSnap, highRatePolicy);
  const pragAuctionAbsorb = calculateSterilizationAuctionMetrics(sameBasePrag, highRatePolicy);
  assert.ok(
    pragAuctionAbsorb.ratePremiumTna < baseAuctionAbsorb.ratePremiumTna,
    `Pragmático must pay lower surcharge when sterilizing (${pragAuctionAbsorb.ratePremiumTna} vs ${baseAuctionAbsorb.ratePremiumTna})`
  );

  const fixRatePolicy = { ...highRatePolicy, sterilizationStrategy: 'fix-rate' as const };
  const baseAuctionFix = calculateSterilizationAuctionMetrics(neutralSnap, fixRatePolicy);
  const pragAuctionFix = calculateSterilizationAuctionMetrics(sameBasePrag, fixRatePolicy);
  assert.ok(
    pragAuctionFix.rolloverPct > baseAuctionFix.rolloverPct,
    `Pragmático must achieve better fix-rate auction rollover (${pragAuctionFix.rolloverPct}% vs ${baseAuctionFix.rolloverPct}%)`
  );

  const stdImf = createLiquidityAgreement('imf-facility', 1, 1000, 0, 'monetary-hawk');
  const pragImf = createLiquidityAgreement('imf-facility', 1, 1000, 0, 'pragmatic-desk');
  assert.ok(
    (pragImf.quarterlyReserveGainTargetUsdM ?? 0) > (stdImf.quarterlyReserveGainTargetUsdM ?? 0),
    'IMF must set stricter quarterly reserve accumulation target for Pragmático de Mesa'
  );

  const initialRating = createInitialCreditRating(neutralSnap);
  const stdRatingEval = evaluateSemestralCreditRating(
    { ...initialRating, semesterTreasuryEmissions: 1 },
    {
      month: 6,
      dateLabel: 'Jun 2027',
      netReservesUsdM: neutralSnap.netReservesUsdM + 600,
      monthlyInflation: 4.0,
      fxGap: 25,
      credibility: 55,
      presidentArchetype: 'monetary-hawk',
    }
  );
  const pragRatingEval = evaluateSemestralCreditRating(
    { ...initialRating, semesterTreasuryEmissions: 1 },
    {
      month: 6,
      dateLabel: 'Jun 2027',
      netReservesUsdM: neutralSnap.netReservesUsdM + 600,
      monthlyInflation: 4.0,
      fxGap: 25,
      credibility: 55,
      presidentArchetype: 'pragmatic-desk',
    }
  );
  assert.ok(
    pragRatingEval.report.compositeScore < stdRatingEval.report.compositeScore,
    `Credit rating agencies must score Pragmático more strictly (${pragRatingEval.report.compositeScore} vs ${stdRatingEval.report.compositeScore})`
  );

  // Verify structured tooltip
  assert.ok(MACRO_TOOLTIPS.presidentArchetype.definition.length > 30);
  assert.ok(MACRO_TOOLTIPS.presidentArchetype.positiveEffects.includes('Halcón'));
  assert.ok(MACRO_TOOLTIPS.presidentArchetype.risks.includes('Desarrollista'));
});

test('International Black Swan Shocks: all 4 shocks, exact multi-turn countdowns, 1-2 per 48m schedule, and tooltips', () => {
  assert.equal(BLACK_SWAN_CATALOG['historic-drought'].totalTurns, 4);
  assert.equal(BLACK_SWAN_CATALOG['super-dollar-fed'].totalTurns, 4);
  assert.equal(BLACK_SWAN_CATALOG['brazil-devaluation'].totalTurns, 3);
  assert.equal(BLACK_SWAN_CATALOG['financial-tailwind'].totalTurns, 3);

  const cfg = SCENARIOS['estabilizacion-fragil'];
  const baseSnap = sanitizeSnapshot({
    ...cfg.initialState,
    month: 10,
    dateLabel: 'Oct 2027',
    monthlyInflation: 3.0,
    policyRateTna: 52,
    fxGap: 18,
    itcrm: 102,
    netReservesUsdM: 4000,
    globalContext: {
      fedRatePct: 3.75,
      commoditiesIndex: 118,
      lastUpdatedMonth: 9,
      fedRateDelta: 0,
      commoditiesDelta: 0,
      summary: 'Contexto base estable.',
      activeBlackSwan: null,
      blackSwansTriggeredCount: 0,
      triggeredBlackSwanIds: [],
    },
  });
  const basePolicy = { ...cfg.initialPolicy, policyRateTna: 52, fxInterventionUsdM: 0, statement: '' };
  const zeroShock = {
    ...cfg.initialShock,
    inflationPressure: 0,
    reservesImpactUsdM: 0,
    fxGapPressure: 0,
    activityImpact: 0,
    treasuryNeedDeltaBn: 0,
  };

  const neutralTurn = calculateBaseTurn(baseSnap, basePolicy, zeroShock, {
    ...defaultContext(cfg.trailingMonthlyInflations),
    disableRandomBlackSwans: true,
  });

  // 1. Sequía Histórica (4 turns): cuts agro commercial USD inflows by 40%
  const droughtTurn = calculateBaseTurn(baseSnap, basePolicy, zeroShock, {
    ...defaultContext(cfg.trailingMonthlyInflations),
    forcedBlackSwanId: 'historic-drought',
  });
  assert.equal(droughtTurn.nextBaseSnapshot.globalContext.activeBlackSwan?.id, 'historic-drought');
  assert.equal(droughtTurn.nextBaseSnapshot.globalContext.activeBlackSwan?.remainingTurns, 4);
  assert.ok(
    droughtTurn.nextBaseSnapshot.netReservesUsdM <= neutralTurn.nextBaseSnapshot.netReservesUsdM - 400,
    `Sequía Histórica must significantly cut agro USD reserve inflows (${droughtTurn.nextBaseSnapshot.netReservesUsdM} vs ${neutralTurn.nextBaseSnapshot.netReservesUsdM})`
  );
  assert.ok(
    droughtTurn.nextBaseSnapshot.lastTurnBreakdown?.reservesFactors.some((f) =>
      f.label.includes('Sequía Histórica')
    ),
    'Reserves breakdown must explicitly attribute the Sequía Histórica USD cut'
  );

  // Verify 4-turn countdown: 4 -> 3 -> 2 -> 1 -> null
  let droughtGlobal = droughtTurn.nextBaseSnapshot.globalContext;
  for (const expectedRemaining of [3, 2, 1]) {
    const step = advanceBlackSwanEvent(droughtGlobal, 12);
    assert.equal(step.activeBlackSwan?.remainingTurns, expectedRemaining);
    droughtGlobal = { ...droughtGlobal, ...step };
  }
  const finishedStep = advanceBlackSwanEvent(droughtGlobal, 15);
  assert.equal(finishedStep.activeBlackSwan, null, 'Black Swan must clear after final turn');

  // 2. Súper Dólar / Suba de Tasas de la Fed (4 turns): Fed hike + +8% FX gap pressure + peso retention drag
  const superDollarTurn = calculateBaseTurn(baseSnap, basePolicy, zeroShock, {
    ...defaultContext(cfg.trailingMonthlyInflations),
    forcedBlackSwanId: 'super-dollar-fed',
  });
  assert.ok(
    superDollarTurn.nextBaseSnapshot.globalContext.fedRatePct >= 5.5,
    `Súper Dólar must hike Fed rate to >= 5.5% (got ${superDollarTurn.nextBaseSnapshot.globalContext.fedRatePct}%)`
  );
  assert.ok(
    superDollarTurn.nextBaseSnapshot.fxGap >= neutralTurn.nextBaseSnapshot.fxGap + 8.0,
    `Súper Dólar must add >= +8 pp FX gap pressure (${superDollarTurn.nextBaseSnapshot.fxGap} vs ${neutralTurn.nextBaseSnapshot.fxGap})`
  );
  const neutralThermo = calculateCityThermometer(baseSnap, basePolicy, neutralTurn.nextBaseSnapshot);
  const superDollarThermo = calculateCityThermometer(baseSnap, basePolicy, superDollarTurn.nextBaseSnapshot);
  assert.ok(
    superDollarThermo.plazoFijoRolloverPct < neutralThermo.plazoFijoRolloverPct,
    'Súper Dólar must erode peso time-deposit retention unless local real rates rise'
  );

  // 3. Devaluación en Brasil (3 turns): drops ITCRM automatically by -10 pts on onset
  const brazilTurn = calculateBaseTurn(baseSnap, basePolicy, zeroShock, {
    ...defaultContext(cfg.trailingMonthlyInflations),
    forcedBlackSwanId: 'brazil-devaluation',
  });
  const itcrmDrop = Number((neutralTurn.nextBaseSnapshot.itcrm - brazilTurn.nextBaseSnapshot.itcrm).toFixed(1));
  assert.ok(
    itcrmDrop >= 9.5 && itcrmDrop <= 10.5,
    `Devaluación en Brasil must drop ITCRM by ~10 pts on onset (dropped ${itcrmDrop} pts)`
  );
  assert.equal(brazilTurn.nextBaseSnapshot.globalContext.activeBlackSwan?.totalTurns, 3);

  // 4. Viento de Cola Financiero (3 turns): raises AL30D bond parity & boosts reserves
  const tailwindTurn = calculateBaseTurn(baseSnap, basePolicy, zeroShock, {
    ...defaultContext(cfg.trailingMonthlyInflations),
    forcedBlackSwanId: 'financial-tailwind',
  });
  assert.ok(
    tailwindTurn.nextBaseSnapshot.netReservesUsdM >= neutralTurn.nextBaseSnapshot.netReservesUsdM + 400,
    'Viento de Cola Financiero must facilitate reserve accumulation'
  );
  assert.ok(
    (tailwindTurn.nextBaseSnapshot.capitalMarkets?.al30dParityUsd ?? 0) >
      (neutralTurn.nextBaseSnapshot.capitalMarkets?.al30dParityUsd ?? 0),
    'Viento de Cola Financiero must lift AL30D sovereign bond parity'
  );
  assert.ok(
    (tailwindTurn.nextBaseSnapshot.capitalMarkets?.countryRiskBps ?? 9999) <
      (neutralTurn.nextBaseSnapshot.capitalMarkets?.countryRiskBps ?? 0),
    'Viento de Cola Financiero must compress Country Risk'
  );

  // 5. Milestone emitted on onset & preview mode never triggers random Black Swans
  const milestones = detectTurnMilestones({
    prev: baseSnap,
    next: brazilTurn.nextBaseSnapshot,
    existingMilestones: [],
    cabinetChangeHeadline: null,
    electionOutcome: null,
    unifiedFloatBonusTriggered: false,
    currencyRunTriggered: false,
  });
  assert.ok(
    milestones.some((m) => m.title.includes('Devaluación en Brasil')),
    'Black Swan onset must log a mandate milestone'
  );

  const previewStep = advanceBlackSwanEvent(baseSnap.globalContext, 19, {
    isPreview: true,
    blackSwanRandomFn: () => 0.0,
  });
  assert.equal(previewStep.activeBlackSwan, null, 'Preview mode must never randomly trigger a Black Swan');

  // 6. Full 48-month mandate simulation guarantees 1 to 2 unique Black Swans (never 0, never > 2)
  let seed = 0.05;
  const detRng = () => {
    seed = (seed * 73 + 0.17) % 1;
    return seed;
  };
  let simGlobal = baseSnap.globalContext;
  for (let m = 2; m <= 48; m++) {
    simGlobal = evolveGlobalContext(simGlobal, m, 'equilibrio-fragil', {
      blackSwanRandomFn: detRng,
    });
  }
  const triggeredTotal = simGlobal.blackSwansTriggeredCount ?? 0;
  assert.ok(
    triggeredTotal >= 1 && triggeredTotal <= 2,
    `48-month mandate must trigger 1 or 2 Black Swans (got ${triggeredTotal})`
  );
  assert.equal(
    new Set(simGlobal.triggeredBlackSwanIds ?? []).size,
    triggeredTotal,
    'Triggered Black Swans in a mandate should be unique events'
  );

  // 7. Tooltip completeness
  assert.ok(MACRO_TOOLTIPS.blackSwanEvent.definition.length > 30);
  assert.ok(MACRO_TOOLTIPS.blackSwanEvent.risks.includes('Sequía Histórica'));
  assert.ok(MACRO_TOOLTIPS.blackSwanEvent.positiveEffects.includes('Viento de Cola'));
});

test('Early defeat protection: >=15% initial credibility floor, 3-turn grace period (only Gross Reserves = 0 loses), and 2-consecutive-month 0% dismissal from Turn 4+', () => {
  // 1. Initial Credibility floor >= 15% even in Difficulty 4 (Colapso Sistémico) with Desarrollista (-10)
  for (let i = 0; i < 30; i++) {
    const nightmare = generateScenarioByDifficulty('colapso-sistemico', {
      focus: 'random',
      startMode: 'month-1',
      seed: 70000 + i * 31,
    });
    for (const arch of PRESIDENT_ARCHETYPE_LIST) {
      const started = applyPresidentArchetypeToSnapshot(nightmare.initialState, arch.id);
      assert.ok(
        started.credibility >= MIN_INITIAL_CREDIBILITY && started.credibility >= 15,
        `Colapso Sistémico + ${arch.id} started with credibility ${started.credibility}% < 15%`
      );
    }
  }
  const extremeLowStart = applyPresidentArchetypeToSnapshot(
    { ...SCENARIOS['herencia-critica'].initialState, credibility: 8 },
    'developmentalist'
  );
  assert.equal(extremeLowStart.credibility, 15, '8% - 10 pts Desarrollista must floor at exactly 15%');

  const makeLogs = (count: number) =>
    Array.from({ length: count }, (_, idx) => ({
      month: idx + 1,
      dateLabel: `Mes ${idx + 1}`,
      policy: { ...SCENARIOS['herencia-critica'].initialPolicy, statement: '' },
      shockTitle: 'Shock',
      marketReactionHeadline: 'Titular',
      analystQuote: 'Cita',
      advisorTip: 'Tip',
      credibilityDelta: 0,
      inflationExpectationModifier: 0,
      endogenousEmissionTrn: 0,
      fiscalEmissionTrn: 0,
      rofexLossEmissionTrn: 0,
      agreementEvent: null,
      monthlyInflationResult: 10,
      netReservesResultUsdM: -3000,
      itcrmResult: 80,
    }));

  // 2. Grace Period during first 3 turns (Months 1, 2, 3) & Emergency Relief first 3 turns
  const base = sanitizeSnapshot({
    ...SCENARIOS['herencia-critica'].initialState,
    month: 2,
    mandateStartMonth: 1,
    credibility: 0,
    consecutiveZeroCredibilityMonths: 2,
    sectors: { economyMinistry: 0, banks: 0, exporters: 0 },
    consecutiveZeroMinistryMonths: 2,
    monthlyInflation: 34.0,
    netReservesUsdM: -8500,
    usdDepositEncajesUsdM: 8000,
    activeSwapsUsdM: 2500, // Gross Reserves = +2000M > 0
  });
  assert.equal(isInMandateGracePeriod(base, makeLogs(1)), true);
  assert.equal(isInMandateGracePeriod(base, makeLogs(2)), true);
  assert.equal(isInMandateGracePeriod(base, makeLogs(3)), true);
  assert.equal(isInMandateGracePeriod(base, makeLogs(4)), false);

  for (const turnsPlayed of [0, 1, 2, 3]) {
    const graceAssessment = evaluateMandateStatus(
      { ...base, month: 1 + turnsPlayed },
      makeLogs(turnsPlayed)
    );
    assert.equal(
      graceAssessment.outcome,
      'ongoing',
      `Turn ${turnsPlayed} inside 3-turn grace period must NOT dismiss when Gross Reserves > 0`
    );
  }

  // Emergency relief starting at Month 10-20: first 3 turns are protected
  const reliefStart = generateScenarioByDifficulty('colapso-sistemico', {
    startMode: 'emergency-relief',
    seed: 4242,
  });
  const reliefSnap = applyPresidentArchetypeToSnapshot(reliefStart.initialState, 'developmentalist');
  assert.ok((reliefSnap.mandateStartMonth ?? 0) >= 10, 'Emergency relief must record mandateStartMonth >= 10');
  const reliefZeroCred = sanitizeSnapshot({
    ...reliefSnap,
    month: (reliefSnap.mandateStartMonth ?? 12) + 2,
    credibility: 0,
    consecutiveZeroCredibilityMonths: 2,
    sectors: { ...reliefSnap.sectors, economyMinistry: 0 },
    consecutiveZeroMinistryMonths: 2,
    netReservesUsdM: -7000,
    usdDepositEncajesUsdM: 8000,
    activeSwapsUsdM: 3000, // Gross = 4000M > 0
  });
  assert.equal(evaluateMandateStatus(reliefZeroCred, makeLogs(3)).outcome, 'ongoing');
  assert.equal(evaluateMandateStatus(reliefZeroCred, makeLogs(4)).outcome, 'gameover-dismissed');

  // Gross Reserves hitting 0 DOES trigger immediate defeat even during Grace Period (Turn 1)
  const zeroGrossDuringGrace = sanitizeSnapshot({
    ...base,
    month: 1,
    netReservesUsdM: -11000,
    usdDepositEncajesUsdM: 8000,
    activeSwapsUsdM: 2500, // Gross Reserves = 0
  });
  assert.equal(zeroGrossDuringGrace.grossReservesUsdM, 0);
  assert.equal(
    evaluateMandateStatus(zeroGrossDuringGrace, makeLogs(1)).outcome,
    'gameover-default',
    'Gross Reserves hitting 0 must still trigger defeat during the first 3 turns'
  );

  // 3. Post-grace (Turn 4+): 2 consecutive months at 0% Credibility OR 0% Economy Ministry
  const healthyTurn4 = sanitizeSnapshot({
    ...SCENARIOS['estabilizacion-fragil'].initialState,
    month: 5,
    mandateStartMonth: 1,
    monthlyInflation: 4.0,
    netReservesUsdM: 4000,
    credibility: 10,
    sectors: { economyMinistry: 40, banks: 50, exporters: 50 },
  });

  // 1st month at 0% Credibility -> NOT dismissed yet
  assert.equal(
    evaluateMandateStatus(
      { ...healthyTurn4, credibility: 0, consecutiveZeroCredibilityMonths: 1 },
      makeLogs(4)
    ).outcome,
    'ongoing',
    '1 single month at 0% credibility at Turn 4+ must NOT trigger dismissal'
  );
  // 2nd consecutive month at 0% Credibility -> dismissed
  assert.equal(
    evaluateMandateStatus(
      { ...healthyTurn4, credibility: 0, consecutiveZeroCredibilityMonths: 2 },
      makeLogs(5)
    ).outcome,
    'gameover-dismissed',
    '2 consecutive months at 0% credibility at Turn 4+ must trigger dismissal'
  );

  // 1st month at 0% Economy Ministry -> NOT dismissed yet
  assert.equal(
    evaluateMandateStatus(
      {
        ...healthyTurn4,
        sectors: { ...healthyTurn4.sectors, economyMinistry: 0 },
        consecutiveZeroMinistryMonths: 1,
      },
      makeLogs(4)
    ).outcome,
    'ongoing',
    '1 single month at 0% Economy Ministry at Turn 4+ must NOT trigger dismissal'
  );
  // 2nd consecutive month at 0% Economy Ministry -> dismissed
  assert.equal(
    evaluateMandateStatus(
      {
        ...healthyTurn4,
        sectors: { ...healthyTurn4.sectors, economyMinistry: 0 },
        consecutiveZeroMinistryMonths: 2,
      },
      makeLogs(5)
    ).outcome,
    'gameover-dismissed',
    '2 consecutive months at 0% Economy Ministry at Turn 4+ must trigger dismissal'
  );

  // End-to-end turn pipeline check: calculateBaseTurn + applyMarketEvaluation increments & resets streak cleanly
  const negEval: MarketEvaluation = {
    credibilityDelta: -15,
    inflationExpectationModifier: 0,
    marketReactionHeadline: 'Tensión',
    analystQuote: 'Cita',
    sectorReactions: { economyMinistry: 'A', banks: 'B', exporters: 'C' },
    advisorTip: 'Tip',
    nextMonthShock: {
      title: 'Shock',
      description: 'Desc',
      category: 'Financiero',
      severity: 'neutral',
      inflationPressure: 0,
      reservesImpactUsdM: 0,
      fxGapPressure: 0,
      activityImpact: 0,
      treasuryNeedDeltaBn: 0,
    },
  };
  const posEval: MarketEvaluation = { ...negEval, credibilityDelta: 10 };
  const cfg = SCENARIOS['estabilizacion-fragil'];
  const turn4Start = sanitizeSnapshot({ ...healthyTurn4, credibility: 5, consecutiveZeroCredibilityMonths: 0 });
  const baseT4 = calculateBaseTurn(
    turn4Start,
    { ...cfg.initialPolicy, treasuryAssistance: true, statement: 'Test' },
    cfg.initialShock,
    defaultContext(cfg.trailingMonthlyInflations)
  );
  const { finalSnapshot: snapAfter1Zero, finalTrailingInflations: tr1 } = applyMarketEvaluation(
    baseT4,
    negEval,
    cfg.trailingMonthlyInflations
  );
  assert.equal(snapAfter1Zero.credibility, 0);
  assert.equal(snapAfter1Zero.consecutiveZeroCredibilityMonths, 1);
  assert.equal(evaluateMandateStatus(snapAfter1Zero, makeLogs(4)).outcome, 'ongoing');

  // Recovering resets streak to 0
  const baseT5Recover = calculateBaseTurn(
    snapAfter1Zero,
    { ...cfg.initialPolicy, treasuryAssistance: false, statement: 'Plan sólido' },
    cfg.initialShock,
    defaultContext(tr1)
  );
  const { finalSnapshot: snapRecovered } = applyMarketEvaluation(baseT5Recover, posEval, tr1);
  assert.ok(snapRecovered.credibility > 0);
  assert.equal(snapRecovered.consecutiveZeroCredibilityMonths, 0);
  assert.equal(evaluateMandateStatus(snapRecovered, makeLogs(5)).outcome, 'ongoing');

  // Staying at 0% a 2nd consecutive month hits streak = 2 -> dismissed
  const baseT5ZeroAgain = calculateBaseTurn(
    snapAfter1Zero,
    { ...cfg.initialPolicy, treasuryAssistance: true, statement: 'Test' },
    cfg.initialShock,
    defaultContext(tr1)
  );
  const { finalSnapshot: snapAfter2Zero } = applyMarketEvaluation(baseT5ZeroAgain, negEval, tr1);
  assert.equal(snapAfter2Zero.credibility, 0);
  assert.equal(snapAfter2Zero.consecutiveZeroCredibilityMonths, 2);
  assert.equal(evaluateMandateStatus(snapAfter2Zero, makeLogs(5)).outcome, 'gameover-dismissed');
});

test('Rate corridor 500% TNA expansion, Real-Rate Target auto-sync, and independent Minorista Plazo Fijo rate', () => {
  const cfg = SCENARIOS['herencia-critica'];
  const baseSnap = sanitizeSnapshot({
    ...cfg.initialState,
    remInflation3m: 12.0,
    monthlyInflation: 12.0,
    remuneratedLiabilitiesTrn: 20,
  });

  // 1. 500% TNA ceiling is preserved without clamping back down to 200%/230%
  const corridor500 = calculateRateCorridorMetrics(420, 500);
  assert.equal(corridor500.passiveTna, 420);
  assert.equal(corridor500.activeTna, 500);
  assert.equal(corridor500.spreadPts, 80);

  // 2. Real-Rate Target mode computes TNA to hit TEM = REM + targetRealSpreadPp
  const autoTna = computeTnaForRealSpread(12.0, 5.0); // 17% TEM -> ~206.83% TNA
  assert.ok(autoTna >= 204 && autoTna <= 210, `Expected ~207% TNA for 17% TEM, got ${autoTna}%`);

  const realModePolicy: PolicyDecision = {
    ...cfg.initialPolicy,
    rateCorridorMode: 'real-rate-target',
    targetRealSpreadPp: 5.0,
    policyRateTna: 50, // manual value ignored when real-rate-target is active
    activeRepoRateTna: 220,
    statement: '',
  };
  assert.equal(resolveEffectivePassiveRateTna(realModePolicy, baseSnap), autoTna);

  const realModeTurn = calculateBaseTurn(
    baseSnap,
    realModePolicy,
    cfg.initialShock,
    defaultContext(cfg.trailingMonthlyInflations)
  );
  assert.ok(
    Math.abs(realModeTurn.nextBaseSnapshot.policyRateTna - autoTna) <= 1,
    'calculateBaseTurn in real-rate-target mode must use REM-derived TNA'
  );

  // 3. Independent Minorista Plazo Fijo rate defends rollover without increasing BCRA Letras interest emission
  const lowPfPolicy: PolicyDecision = {
    ...cfg.initialPolicy,
    rateCorridorMode: 'manual-tna',
    policyRateTna: 90,
    activeRepoRateTna: 105,
    minPlazoFijoRateTna: 40,
    statement: '',
  };
  const highPfPolicy: PolicyDecision = {
    ...lowPfPolicy,
    minPlazoFijoRateTna: 300,
  };
  const lowPfTurn = calculateBaseTurn(
    baseSnap,
    lowPfPolicy,
    cfg.initialShock,
    defaultContext(cfg.trailingMonthlyInflations)
  );
  const highPfTurn = calculateBaseTurn(
    baseSnap,
    highPfPolicy,
    cfg.initialShock,
    defaultContext(cfg.trailingMonthlyInflations)
  );
  assert.equal(
    highPfTurn.endogenousEmissionTrn,
    lowPfTurn.endogenousEmissionTrn,
    'Raising Tasa Mínima Plazo Fijo Minorista must NOT increase BCRA interest emission on pases'
  );
  const lowThermo = calculateCityThermometer(baseSnap, lowPfPolicy, lowPfTurn.nextBaseSnapshot);
  const highThermo = calculateCityThermometer(baseSnap, highPfPolicy, highPfTurn.nextBaseSnapshot);
  assert.ok(
    highThermo.plazoFijoRolloverPct > lowThermo.plazoFijoRolloverPct + 8,
    `Expected higher PF rate to boost deposit rollover (${highThermo.plazoFijoRolloverPct}% vs ${lowThermo.plazoFijoRolloverPct}%)`
  );
});

test('Configurable FX Bands: widths (±5/10/15/25%), crawling, cap-400m (strict <= 400M cap), and no-spot (0M sold)', () => {
  const cfg = SCENARIOS['estabilizacion-fragil'];
  const bandStart = sanitizeSnapshot({
    ...cfg.initialState,
    officialFx: 1000,
    netReservesUsdM: 8000,
    nominalAnchor: createInitialNominalAnchorState('fx-bands', {
      ...cfg.initialState,
      officialFx: 1000,
    }),
  });

  // Width ±5% & ±25% configuration check
  const narrow5 = updateFxBandConfig(bandStart, {
    bandWidthPct: 5,
    bandCrawlingPct: 2,
    bandDefenseMode: 'cap-400m',
  });
  assert.equal(narrow5.nominalAnchor?.bandWidthPct, 5);
  assert.equal(narrow5.nominalAnchor?.bandFloorFx, 950);
  assert.equal(narrow5.nominalAnchor?.bandCeilingFx, 1050);
  assert.equal(narrow5.nominalAnchor?.bandDefenseMode, 'cap-400m');

  const wide25 = updateFxBandConfig(bandStart, {
    bandWidthPct: 25,
    bandCrawlingPct: 3,
    bandDefenseMode: 'no-spot',
  });
  assert.equal(wide25.nominalAnchor?.bandWidthPct, 25);
  assert.equal(wide25.nominalAnchor?.bandFloorFx, 750);
  assert.equal(wide25.nominalAnchor?.bandCeilingFx, 1250);
  assert.equal(wide25.nominalAnchor?.bandDefenseMode, 'no-spot');

  // Force severe ceiling pressure (crawlingPegRatePct = 10% pushes official FX well past ceiling of 1030)
  const stressedBase = sanitizeSnapshot({
    ...bandStart,
    nominalAnchor: {
      ...createInitialNominalAnchorState('fx-bands', bandStart),
      bandFloorFx: 700,
      bandCeilingFx: 1015,
      bandWidthPct: 5,
      bandCrawlingPct: 1.5,
      bandDefenseMode: 'full-defense',
    },
  });
  const pushPolicy: PolicyDecision = {
    ...cfg.initialPolicy,
    crawlingPegRatePct: 10,
    fxInterventionUsdM: 0,
    statement: '',
  };

  const fullDefTurn = calculateBaseTurn(
    stressedBase,
    pushPolicy,
    cfg.initialShock,
    defaultContext(cfg.trailingMonthlyInflations)
  );
  assert.ok(
    (fullDefTurn.fxBandCeilingDefenseUsdM ?? 0) > 400,
    `Full defense under heavy pressure expected > USD 400M sale, got ${fullDefTurn.fxBandCeilingDefenseUsdM}`
  );

  // cap-400m strictly limits ceiling reserve sale to <= 400M and lets ceiling slide
  const cappedSnap = updateFxBandConfig(stressedBase, { bandDefenseMode: 'cap-400m' });
  const cappedTurn = calculateBaseTurn(
    cappedSnap,
    pushPolicy,
    cfg.initialShock,
    defaultContext(cfg.trailingMonthlyInflations)
  );
  assert.ok(
    (cappedTurn.fxBandCeilingDefenseUsdM ?? 0) > 0 && (cappedTurn.fxBandCeilingDefenseUsdM ?? 0) <= 400,
    `cap-400m must strictly limit ceiling reserve sale to <= 400M, got ${cappedTurn.fxBandCeilingDefenseUsdM}`
  );
  assert.ok(
    cappedTurn.nextBaseSnapshot.officialFx > fullDefTurn.nextBaseSnapshot.officialFx,
    'cap-400m excess should let official FX slide higher than full-defense'
  );

  // no-spot sells 0M in ceiling defense and preserves reserves
  const noSpotSnap = updateFxBandConfig(stressedBase, { bandDefenseMode: 'no-spot' });
  const noSpotTurn = calculateBaseTurn(
    noSpotSnap,
    pushPolicy,
    cfg.initialShock,
    defaultContext(cfg.trailingMonthlyInflations)
  );
  assert.equal(noSpotTurn.fxBandCeilingDefenseUsdM, 0, 'no-spot mode must sell 0 USD on ceiling');
  assert.ok(
    noSpotTurn.nextBaseSnapshot.netReservesUsdM > fullDefTurn.nextBaseSnapshot.netReservesUsdM,
    'no-spot must conserve reserves vs full-defense'
  );
});

test('Competitive Seed produces identical scenario Dossier, RNG streams, and monthly shocks across sessions', () => {
  const seedCode = 'COPA-LIBERTADORES-2027';
  const seedHash = hashSeedToUint32(`${seedCode}::herencia-critica::random::month-1`);

  const playerA = generateScenarioByDifficulty('herencia-critica', {
    focus: 'random',
    startMode: 'month-1',
    seed: seedHash,
  });
  const playerB = generateScenarioByDifficulty('herencia-critica', {
    focus: 'random',
    startMode: 'month-1',
    seed: seedHash,
  });

  assert.equal(playerA.proceduralMeta?.dossierCode, playerB.proceduralMeta?.dossierCode);
  assert.equal(playerA.initialState.monthlyInflation, playerB.initialState.monthlyInflation);
  assert.equal(playerA.initialState.netReservesUsdM, playerB.initialState.netReservesUsdM);
  assert.equal(playerA.initialState.minister?.name, playerB.initialState.minister?.name);

  for (let m = 1; m <= 12; m++) {
    const shockA = generateDeterministicCompetitiveShock(seedCode, m, 'herencia-critica');
    const shockB = generateDeterministicCompetitiveShock(seedCode, m, 'herencia-critica');
    assert.deepEqual(shockA, shockB);
    assert.equal(
      createSeededTurnRng(seedCode, 'black-swan', m)(),
      createSeededTurnRng(seedCode, 'black-swan', m)()
    );
  }

  const otherSeedShock = generateDeterministicCompetitiveShock('OTRA-SEMILLA', 3, 'herencia-critica');
  const firstSeedShock = generateDeterministicCompetitiveShock(seedCode, 3, 'herencia-critica');
  assert.notEqual(otherSeedShock.title + otherSeedShock.description, firstSeedShock.title + firstSeedShock.description);
});

test('90-day Letras term bonus organically decompresses M+1 maturity bucket toward M+3/M+4', () => {
  const cfg = SCENARIOS['estabilizacion-fragil'];
  const baseSnap = sanitizeSnapshot({
    ...cfg.initialState,
    remuneratedLiabilitiesTrn: 20,
    maturityWall: createInitialMaturityWall(20),
  });
  const basePolicy: PolicyDecision = {
    ...cfg.initialPolicy,
    term90DayBonusPct: 0,
    statement: '',
  };
  const bonus15Policy: PolicyDecision = {
    ...basePolicy,
    term90DayBonusPct: 15,
  };

  const turnNoBonus = calculateBaseTurn(
    baseSnap,
    basePolicy,
    cfg.initialShock,
    defaultContext(cfg.trailingMonthlyInflations)
  );
  const turnBonus15 = calculateBaseTurn(
    baseSnap,
    bonus15Policy,
    cfg.initialShock,
    defaultContext(cfg.trailingMonthlyInflations)
  );

  const m1NoBonus = turnNoBonus.nextBaseSnapshot.maturityWall!.bucketsTrn[0];
  const m1WithBonus = turnBonus15.nextBaseSnapshot.maturityWall!.bucketsTrn[0];
  const m3WithBonus = turnBonus15.nextBaseSnapshot.maturityWall!.bucketsTrn[2];
  const m3NoBonus = turnNoBonus.nextBaseSnapshot.maturityWall!.bucketsTrn[2];

  assert.ok(
    m1WithBonus < m1NoBonus,
    `90-day +15% bonus should decompress M+1 bucket (${m1WithBonus} vs ${m1NoBonus})`
  );
  assert.ok(
    m3WithBonus > m3NoBonus,
    `90-day +15% bonus should migrate maturities into M+3 (${m3WithBonus} vs ${m3NoBonus})`
  );
  assert.ok(
    turnBonus15.endogenousEmissionTrn >= turnNoBonus.endogenousEmissionTrn,
    'Term bonus carries marginal interest cost'
  );
});

test('FX Bands: asymmetric floor/ceiling crawling & Informative Band triggers +15 pp TNA auto-hike with 0M spot sale', () => {
  const cfg = SCENARIOS['estabilizacion-fragil'];
  const bandStart = sanitizeSnapshot({
    ...cfg.initialState,
    officialFx: 1000,
    netReservesUsdM: 9000,
    nominalAnchor: createInitialNominalAnchorState('fx-bands', {
      ...cfg.initialState,
      officialFx: 1000,
    }),
  });

  // Asymmetric crawling inside band
  const asymSnap = updateFxBandConfig(bandStart, {
    bandWidthPct: 10,
    bandFloorCrawlingPct: 0.5,
    bandCeilingCrawlingPct: 4.0,
    bandDefenseMode: 'informative-band',
  });
  assert.equal(asymSnap.nominalAnchor?.bandFloorCrawlingPct, 0.5);
  assert.equal(asymSnap.nominalAnchor?.bandCeilingCrawlingPct, 4.0);

  const calmTurn = calculateBaseTurn(
    asymSnap,
    { ...cfg.initialPolicy, crawlingPegRatePct: 1.0, statement: '' },
    cfg.initialShock,
    defaultContext(cfg.trailingMonthlyInflations)
  );
  assert.equal(calmTurn.nextBaseSnapshot.nominalAnchor?.bandFloorFx, 904.5);
  assert.equal(calmTurn.nextBaseSnapshot.nominalAnchor?.bandCeilingFx, 1144);
  assert.equal(calmTurn.informativeBandRateHikeTna, 0);

  // Pierce ceiling in Informative Band mode -> 0 USD sold + +15 pp TNA hike
  const stressedInformative = sanitizeSnapshot({
    ...asymSnap,
    policyRateTna: 60,
    nominalAnchor: {
      ...asymSnap.nominalAnchor!,
      bandFloorFx: 850,
      bandCeilingFx: 1015,
      bandCeilingCrawlingPct: 1.0,
      bandDefenseMode: 'informative-band',
    },
  });
  const piercedTurn = calculateBaseTurn(
    stressedInformative,
    { ...cfg.initialPolicy, policyRateTna: 60, activeRepoRateTna: 75, crawlingPegRatePct: 8.0, statement: '' },
    cfg.initialShock,
    defaultContext(cfg.trailingMonthlyInflations)
  );
  assert.equal(piercedTurn.fxBandCeilingDefenseUsdM, 0);
  assert.equal(piercedTurn.informativeBandRateHikeTna, 15);
  assert.equal(piercedTurn.nextBaseSnapshot.policyRateTna, 75);
});

test('Conditional FX Purchases only trigger when fxGap < 15% and officialFx is in lower band third', () => {
  const cfg = SCENARIOS['estabilizacion-fragil'];
  const baseBand = sanitizeSnapshot({
    ...cfg.initialState,
    officialFx: 920,
    fxGap: 8.0,
    nominalAnchor: {
      ...createInitialNominalAnchorState('fx-bands', { ...cfg.initialState, officialFx: 1000 }),
      bandFloorFx: 900,
      bandCeilingFx: 1200, // lower third threshold = 1000
    },
  });

  const condPolicy: PolicyDecision = {
    ...cfg.initialPolicy,
    conditionalBuyEnabled: true,
    conditionalBuyQuotaUsdM: 500,
    fxInterventionUsdM: 0,
    statement: '',
  };

  // Triggered when gap < 15 and FX <= 1000
  const statusOk = computeConditionalFxBuyStatus(baseBand, condPolicy);
  assert.equal(statusOk.triggered, true);
  assert.equal(statusOk.executedUsdM, 500);

  const turnTriggered = calculateBaseTurn(
    baseBand,
    condPolicy,
    cfg.initialShock,
    defaultContext(cfg.trailingMonthlyInflations)
  );
  assert.equal(turnTriggered.conditionalBuyTriggered, true);
  assert.equal(turnTriggered.conditionalBuyExecutedUsdM, 500);

  // Blocked when fxGap >= 15
  const highGapSnap = sanitizeSnapshot({ ...baseBand, fxGap: 18.0 });
  assert.equal(computeConditionalFxBuyStatus(highGapSnap, condPolicy).triggered, false);

  // Blocked when FX is above lower third (> 1000)
  const upperBandSnap = sanitizeSnapshot({ ...baseBand, officialFx: 1080 });
  assert.equal(computeConditionalFxBuyStatus(upperBandSnap, condPolicy).triggered, false);

  const turnBlocked = calculateBaseTurn(
    upperBandSnap,
    condPolicy,
    cfg.initialShock,
    defaultContext(cfg.trailingMonthlyInflations)
  );
  assert.equal(turnBlocked.conditionalBuyTriggered, false);
  assert.equal(turnBlocked.conditionalBuyExecutedUsdM, 0);
  assert.ok(
    turnTriggered.nextBaseSnapshot.netReservesUsdM > turnBlocked.nextBaseSnapshot.netReservesUsdM,
    'Triggered conditional FX purchase must accumulate more net reserves'
  );
});

test('Export Blend Schemes (80/20, 70/30, 50/50) and PGNM Bank Cap liquidation work proportionally', () => {
  const cfg = SCENARIOS['estabilizacion-fragil'];
  const baseSnap = sanitizeSnapshot({
    ...cfg.initialState,
    pgnmLimitPct: 30,
    netReservesUsdM: 5000,
    fxGap: 35,
  });

  const baseTurn = calculateBaseTurn(
    baseSnap,
    { ...cfg.initialPolicy, exportBlendScheme: '100-0', pgnmLimitPct: 30, statement: '' },
    cfg.initialShock,
    defaultContext(cfg.trailingMonthlyInflations)
  );
  const blend8020Turn = calculateBaseTurn(
    baseSnap,
    { ...cfg.initialPolicy, exportBlendScheme: '80-20', pgnmLimitPct: 30, statement: '' },
    cfg.initialShock,
    defaultContext(cfg.trailingMonthlyInflations)
  );
  const blend5050Turn = calculateBaseTurn(
    baseSnap,
    { ...cfg.initialPolicy, exportBlendScheme: '50-50', pgnmLimitPct: 30, statement: '' },
    cfg.initialShock,
    defaultContext(cfg.trailingMonthlyInflations)
  );

  assert.equal(blend8020Turn.blendReserveDeltaUsdM, 380);
  assert.equal(blend5050Turn.blendReserveDeltaUsdM, -180);
  assert.ok(blend8020Turn.nextBaseSnapshot.netReservesUsdM > baseTurn.nextBaseSnapshot.netReservesUsdM);
  assert.ok(blend5050Turn.nextBaseSnapshot.fxGap < blend8020Turn.nextBaseSnapshot.fxGap);

  // PGNM reduction from 30% -> 10% forces +700M liquidation into net reserves with Banks tension
  const pgnmCutTurn = calculateBaseTurn(
    baseSnap,
    { ...cfg.initialPolicy, exportBlendScheme: '100-0', pgnmLimitPct: 10, statement: '' },
    cfg.initialShock,
    defaultContext(cfg.trailingMonthlyInflations)
  );
  assert.equal(pgnmCutTurn.pgnmLiquidationUsdM, 700);
  assert.ok(pgnmCutTurn.nextBaseSnapshot.netReservesUsdM >= baseTurn.nextBaseSnapshot.netReservesUsdM + 680);
  assert.ok(pgnmCutTurn.nextBaseSnapshot.sectors.banks < baseTurn.nextBaseSnapshot.sectors.banks);
});

test('Intramonth LELINK auctions and Open Market Operations (OMA) regulate liquidity and Country Risk outside quarterly swap', () => {
  const cfg = SCENARIOS['estabilizacion-fragil'];
  const startSnap = sanitizeSnapshot({
    ...cfg.initialState,
    monetaryBaseTrn: 18.0,
    fxGap: 32.0,
    maturityWall: {
      ...createInitialMaturityWall(cfg.initialState.remuneratedLiabilitiesTrn),
      lastSwapMonth: cfg.initialState.month, // quarterly swap on cooldown
    },
  });

  // LELINK works immediately even while quarterly swap is on cooldown
  const lelinkRes = executeLelinkAuction(startSnap, 1.5);
  assert.equal(lelinkRes.executed, true);
  assert.equal(lelinkRes.absorbedTrn, 1.5);
  assert.equal(lelinkRes.updatedSnapshot.monetaryBaseTrn, 16.5);
  assert.equal(lelinkRes.updatedSnapshot.maturityWall?.indexedType, 'dollar-linked');
  assert.ok(lelinkRes.updatedSnapshot.maturityWall!.indexedLongTermDebtTrn >= 1.5);
  assert.ok(lelinkRes.updatedSnapshot.fxGap < startSnap.fxGap);
  assert.equal(lelinkRes.updatedSnapshot.netReservesUsdM, startSnap.netReservesUsdM);

  // OMA Buy Bonds injects liquidity and compresses Country Risk
  const omaBuy = executeOpenMarketOperation(startSnap, 'buy-bonds', 0.8);
  assert.equal(omaBuy.executed, true);
  assert.equal(omaBuy.updatedSnapshot.monetaryBaseTrn, 18.8);
  assert.ok(
    omaBuy.updatedSnapshot.capitalMarkets!.countryRiskBps < startSnap.capitalMarkets!.countryRiskBps
  );

  // OMA Sell Bonds absorbs liquidity and lowers FX gap
  const omaSell = executeOpenMarketOperation(startSnap, 'sell-bonds', 0.8);
  assert.equal(omaSell.executed, true);
  assert.equal(omaSell.updatedSnapshot.monetaryBaseTrn, 17.2);
  assert.ok(omaSell.updatedSnapshot.fxGap < startSnap.fxGap);
});

test('Differentiated Encajes, Treasury Bond Integration, and Productive Credit Quota mitigate recession & BCRA liabilities', () => {
  const cfg = SCENARIOS['estabilizacion-fragil'];
  const start = sanitizeSnapshot(cfg.initialState);

  const encajeRes = resolveDifferentiatedEncajeMetrics(
    {
      reserveRequirementPct: start.reserveRequirementPct,
      encajePesoSightPct: 42,
      encajePesoTermPct: 24,
      encajeUsdPct: 28,
      termEncajeBondIntegrationPct: 30,
      productiveCreditQuotaPct: 10,
    },
    start
  );
  assert.ok(encajeRes.compositeEncajePct >= 20 && encajeRes.compositeEncajePct <= 45);
  assert.ok(encajeRes.effectiveLiquidityEncajePct < encajeRes.compositeEncajePct);
  assert.ok(encajeRes.activityReliefRatio > 0);

  // Bond integration shrinks remunerated liabilities vs 0% bond integration under identical policy rate
  const tightBasePolicy: PolicyDecision = {
    ...cfg.initialPolicy,
    policyRateTna: 110,
    activeRepoRateTna: 125,
    encajePesoSightPct: 40,
    encajePesoTermPct: 26,
    encajeUsdPct: 25,
    termEncajeBondIntegrationPct: 0,
    productiveCreditQuotaPct: 0,
    statement: '',
  };
  const noReliefTurn = calculateBaseTurn(
    start,
    tightBasePolicy,
    cfg.initialShock,
    defaultContext(cfg.trailingMonthlyInflations)
  );
  const bondAndCreditTurn = calculateBaseTurn(
    start,
    {
      ...tightBasePolicy,
      termEncajeBondIntegrationPct: 35,
      productiveCreditQuotaPct: 15,
    },
    cfg.initialShock,
    defaultContext(cfg.trailingMonthlyInflations)
  );

  assert.ok(
    bondAndCreditTurn.nextBaseSnapshot.remuneratedLiabilitiesTrn < noReliefTurn.nextBaseSnapshot.remuneratedLiabilitiesTrn,
    'Term encaje Treasury bond integration must shrink BCRA remunerated liabilities'
  );
  assert.ok(
    bondAndCreditTurn.nextBaseSnapshot.activityIndex > noReliefTurn.nextBaseSnapshot.activityIndex,
    'Productive credit / PyME quota must cushion economic activity under high policy rates'
  );
});

test('FX Circuit Breaker (±2,5%) activates on sharp intramonth FX gap spike and caps reserve defense at <= USD 250M', () => {
  const cfg = SCENARIOS['atraso-elecciones'];
  const stressedStart = sanitizeSnapshot({
    ...cfg.initialState,
    netReservesUsdM: 4500,
    fxGap: 35.0,
    credibility: 38,
  });
  const looseFiscalPolicy: PolicyDecision = {
    ...cfg.initialPolicy,
    policyRateTna: 30,
    activeRepoRateTna: 40,
    treasuryAssistance: true,
    fxInterventionUsdM: 0,
    fxCircuitBreakerEnabled: false,
    statement: '',
  };

  const withoutBreaker = calculateBaseTurn(
    stressedStart,
    looseFiscalPolicy,
    { ...cfg.initialShock, title: 'Shock FX', fxGapPressure: 6.5 },
    defaultContext(cfg.trailingMonthlyInflations)
  );
  const withBreaker = calculateBaseTurn(
    stressedStart,
    { ...looseFiscalPolicy, fxCircuitBreakerEnabled: true },
    { ...cfg.initialShock, title: 'Shock FX', fxGapPressure: 6.5 },
    defaultContext(cfg.trailingMonthlyInflations)
  );

  assert.equal(withoutBreaker.circuitBreakerTriggered ?? false, false);
  assert.equal(withBreaker.circuitBreakerTriggered, true);
  assert.ok((withBreaker.circuitBreakerEvent ?? '').includes('Circuit Breaker'));
  assert.ok(
    withBreaker.nextBaseSnapshot.fxGap < withoutBreaker.nextBaseSnapshot.fxGap,
    'FX Circuit Breaker must dampen sharp intramonth FX gap jumps'
  );
  const reserveDelta = withoutBreaker.nextBaseSnapshot.netReservesUsdM - withBreaker.nextBaseSnapshot.netReservesUsdM;
  assert.ok(reserveDelta > 0 && reserveDelta <= 260, `Expected bounded reserve cost <= 250M (+fx slippage), got ${reserveDelta}M`);
});

test('Cepo Stock Restriction vs BOPREAL: premature lift with high backlog drains reserves; BOPREAL settles stock and absorbs Base', () => {
  const cfg = SCENARIOS['atraso-elecciones'];
  const backlogSnap = sanitizeSnapshot({
    ...cfg.initialState,
    netReservesUsdM: 6000,
    monetaryBaseTrn: 16.0,
    commercialDebtStockUsdB: 32.0,
    boprealLiabilityUsdM: 0,
    cepoStockDebtRestriction: true,
  });

  // Lifting stock restriction prematurely when backlog > USD 8B drains reserves & widens gap
  const keptStockTurn = calculateBaseTurn(
    backlogSnap,
    { ...cfg.initialPolicy, cepoStockDebtRestriction: true, statement: '' },
    cfg.initialShock,
    defaultContext(cfg.trailingMonthlyInflations)
  );
  const prematureLiftTurn = calculateBaseTurn(
    backlogSnap,
    { ...cfg.initialPolicy, cepoStockDebtRestriction: false, statement: '' },
    cfg.initialShock,
    defaultContext(cfg.trailingMonthlyInflations)
  );
  assert.equal(prematureLiftTurn.stockCepoReservesDrainUsdM, -840);
  assert.ok((prematureLiftTurn.stockCepoGapShockPp ?? 0) >= 8.0);
  assert.ok(
    prematureLiftTurn.nextBaseSnapshot.netReservesUsdM < keptStockTurn.nextBaseSnapshot.netReservesUsdM - 800,
    'Releasing accumulated dividend/commercial debt stock >8B without BOPREAL must trigger heavy reserve drain'
  );
  assert.ok(
    prematureLiftTurn.nextBaseSnapshot.fxGap > keptStockTurn.nextBaseSnapshot.fxGap + 5,
    'Premature stock cepo release must widen FX gap'
  );

  // Issuing BOPREAL reduces commercialDebtStockUsdB, absorbs pesos from monetaryBaseTrn, and increases boprealLiabilityUsdM
  const bopreal1 = executeBoprealAuction(backlogSnap, 3000);
  assert.equal(bopreal1.executed, true);
  assert.equal(bopreal1.settledUsdM, 3000);
  assert.equal(bopreal1.updatedSnapshot.commercialDebtStockUsdB, 29.0);
  assert.equal(bopreal1.updatedSnapshot.boprealLiabilityUsdM, 3000);
  assert.ok(bopreal1.updatedSnapshot.monetaryBaseTrn < backlogSnap.monetaryBaseTrn);
  assert.ok(bopreal1.updatedSnapshot.fxGap < backlogSnap.fxGap);
});

test('Swap / Repo Tranches and BCRA Real Solvency accounting integrate into Gross Reserves, Rating, and Balance', () => {
  const cfg = SCENARIOS['estabilizacion-fragil'];
  const highCredSnap = sanitizeSnapshot({
    ...cfg.initialState,
    netReservesUsdM: 4500,
    credibility: 72,
    activeSwapsUsdM: 1500,
    activeSwapTranches: [],
  });

  // Activate PBOC tranche (+2500M -> 4000M swaps total)
  const pbocOn = toggleSwapTranche(highCredSnap, 'pboc-tranche-1', 'activate');
  assert.equal(pbocOn.executed, true);
  assert.equal(pbocOn.updatedSnapshot.activeSwapsUsdM, 4000);
  assert.equal(pbocOn.updatedSnapshot.grossReservesUsdM, (highCredSnap.grossReservesUsdM ?? 0) + 2500);
  assert.deepEqual(pbocOn.updatedSnapshot.activeSwapTranches, ['pboc-tranche-1']);

  // Low credibility blocks BIS repo activation (credibilityMin = 45)
  const lowCredSnap = sanitizeSnapshot({ ...highCredSnap, credibility: 25 });
  const blockedBis = toggleSwapTranche(lowCredSnap, 'bis-repo-line', 'activate');
  assert.equal(blockedBis.executed, false);

  // Repay PBOC tranche restores swaps back down
  const pbocOff = toggleSwapTranche(pbocOn.updatedSnapshot, 'pboc-tranche-1', 'repay');
  assert.equal(pbocOff.executed, true);
  assert.equal(pbocOff.updatedSnapshot.activeSwapsUsdM, 1500);
  assert.deepEqual(pbocOff.updatedSnapshot.activeSwapTranches, []);

  // Real Solvency calculation reflects Letras Intransferibles (25%), monetary liabilities, ROFEX, BOPREAL, and Swaps
  const cleanSolvency = computeBcraRealSolvency(highCredSnap, []);
  const leveragedSolvency = computeBcraRealSolvency(
    {
      ...pbocOn.updatedSnapshot,
      boprealLiabilityUsdM: 6000,
    },
    [
      {
        id: 'rofex-1',
        issuedMonth: 1,
        maturityMonth: 3,
        level: 'high',
        notionalUsdM: 3000,
        strikeFx: 1000,
      },
    ]
  );
  assert.equal(cleanSolvency.letrasRecoverableUsdM, Math.round(cleanSolvency.letrasIntransferiblesUsdM * 0.25));
  assert.ok(leveragedSolvency.futuresExposureUsdM > 0);
  assert.equal(leveragedSolvency.boprealLiabilityUsdM, 6000);
  assert.ok(
    leveragedSolvency.solvencyRatioPct < cleanSolvency.solvencyRatioPct,
    'Adding Swap liabilities, BOPREAL, and ROFEX exposure must lower real solvency ratio'
  );

  // Semestral Credit Rating rewards high real solvency and penalizes acute insolvency
  const baseRating = createInitialCreditRating(highCredSnap);
  const strongRating = evaluateSemestralCreditRating(baseRating, {
    month: 6,
    dateLabel: 'Jun 2027',
    netReservesUsdM: 5000,
    monthlyInflation: 2.0,
    fxGap: 8,
    credibility: 70,
    realSolvencyRatioPct: 78,
  });
  const weakRating = evaluateSemestralCreditRating(baseRating, {
    month: 6,
    dateLabel: 'Jun 2027',
    netReservesUsdM: 5000,
    monthlyInflation: 2.0,
    fxGap: 8,
    credibility: 70,
    realSolvencyRatioPct: 12,
  });
  assert.ok(
    strongRating.report.compositeScore > weakRating.report.compositeScore,
    `Expected higher semestral rating score with 78% solvency (${strongRating.report.compositeScore}) vs 12% (${weakRating.report.compositeScore})`
  );

  // Structured tooltips exist for all new precision controls
  for (const key of [
    'differentiatedEncajes',
    'productiveCreditQuota',
    'fxCircuitBreaker',
    'cepoStockDebt',
    'boprealBond',
    'swapTranches',
    'realSolvency',
    'marketMemory',
    'seasonalCycle',
    'legislativeDefense',
    'presidentTraits',
    'shortChallenges',
  ] as const) {
    assert.ok(MACRO_TOOLTIPS[key].definition.length > 20, `Tooltip ${key} must have detailed definition`);
  }
});

test('Phase 2 · Market Memory: 4+ consistent positive-real-rate turns anchor expectations while anchor switching raises distrust premium', () => {
  let mem = createInitialMarketMemory('inflation-targeting');
  assert.equal(mem.consistencyStreak, 0);
  assert.equal(mem.anchoringDiscountFactor, 0);
  assert.equal(mem.statusLabel, 'Neutral');

  // Build 5 consecutive compliant positive-real-rate turns
  for (let i = 0; i < 5; i++) {
    mem = evaluateNextMarketMemory(mem, {
      realRatePositive: true,
      anchorCompliant: true,
      anchorSwitched: false,
      treasuryPrinted: false,
      leakInconsistent: false,
      nextAnchorRegime: 'inflation-targeting',
    });
  }
  assert.equal(mem.consistencyStreak, 5);
  assert.ok(mem.anchoringDiscountFactor > 0.1, `Expected anchoring discount > 0.1, got ${mem.anchoringDiscountFactor}`);
  assert.equal(mem.statusLabel, 'Expectativas Ancladas');

  // Anchor switch + Treasury printing resets streak and triggers Distrust Premium
  const distrustMem = evaluateNextMarketMemory(mem, {
    realRatePositive: false,
    anchorCompliant: false,
    anchorSwitched: true,
    treasuryPrinted: true,
    leakInconsistent: false,
    nextAnchorRegime: 'fx-bands',
  });
  assert.equal(distrustMem.consistencyStreak, 0);
  assert.equal(distrustMem.anchoringDiscountFactor, 0);
  assert.equal(distrustMem.statusLabel, 'Prima de Desconfianza');
  assert.ok(distrustMem.distrustPremiumTna >= 6, `Expected high TNA distrust premium, got ${distrustMem.distrustPremiumTna}`);
  assert.ok(distrustMem.distrustGapPressurePp >= 2);

  // Verify calculateBaseTurn lowers inflation pass-through / inertia with anchored memory vs distrust
  const cfg = SCENARIOS['estabilizacion-fragil'];
  const policy: PolicyDecision = { ...cfg.initialPolicy, policyRateTna: 75, treasuryAssistance: false, statement: '' };
  const anchoredSnap = sanitizeSnapshot({ ...cfg.initialState, marketMemory: mem });
  const distrustSnap = sanitizeSnapshot({ ...cfg.initialState, marketMemory: distrustMem });

  const anchoredAuction = calculateSterilizationAuctionMetrics(anchoredSnap, policy);
  const distrustAuction = calculateSterilizationAuctionMetrics(distrustSnap, policy);
  assert.ok(
    distrustAuction.effectiveLetrasTna > anchoredAuction.effectiveLetrasTna,
    'Distrust premium must raise Letras auction TNA cost'
  );

  const anchoredTurn = calculateBaseTurn(anchoredSnap, policy, cfg.initialShock, defaultContext(cfg.trailingMonthlyInflations));
  const distrustTurn = calculateBaseTurn(distrustSnap, policy, cfg.initialShock, defaultContext(cfg.trailingMonthlyInflations));
  assert.ok(
    anchoredTurn.nextBaseSnapshot.monthlyInflation < distrustTurn.nextBaseSnapshot.monthlyInflation,
    `Anchored market memory must produce lower inflation (${anchoredTurn.nextBaseSnapshot.monthlyInflation}%) than distrust (${distrustTurn.nextBaseSnapshot.monthlyInflation}%)`
  );
  assert.ok(
    anchoredTurn.nextBaseSnapshot.fxGap < distrustTurn.nextBaseSnapshot.fxGap,
    'Anchored market memory must result in lower FX gap than distrust'
  );
});

test('Phase 2 · Argentine Seasonal Cycle: Cosecha Gruesa (Abr–Jun) boosts reserves while Invierno Energético (Jul–Sep) drains USD', () => {
  const jan = getArgentineSeasonalCycle(1);
  const may = getArgentineSeasonalCycle(5);
  const aug = getArgentineSeasonalCycle(8);
  const mayYear2 = getArgentineSeasonalCycle(17);

  assert.equal(jan.id, 'neutral');
  assert.equal(jan.reservesImpactUsdM, 0);
  assert.equal(may.id, 'cosecha-gruesa');
  assert.equal(may.reservesImpactUsdM, 480);
  assert.equal(mayYear2.id, 'cosecha-gruesa');
  assert.equal(aug.id, 'invierno-energetico');
  assert.equal(aug.reservesImpactUsdM, -420);

  const cfg = SCENARIOS['estabilizacion-fragil'];
  const policy: PolicyDecision = { ...cfg.initialPolicy, fxInterventionUsdM: 0, statement: '' };
  const harvestSnap = sanitizeSnapshot({ ...cfg.initialState, month: 4 }); // May = nextMonth 5 (Cosecha Gruesa)
  const winterSnap = sanitizeSnapshot({ ...cfg.initialState, month: 7 }); // Aug = nextMonth 8 (Invierno Energético)

  const harvestTurn = calculateBaseTurn(harvestSnap, policy, cfg.initialShock, defaultContext(cfg.trailingMonthlyInflations));
  const winterTurn = calculateBaseTurn(winterSnap, policy, cfg.initialShock, defaultContext(cfg.trailingMonthlyInflations));

  assert.ok(
    harvestTurn.nextBaseSnapshot.netReservesUsdM > winterTurn.nextBaseSnapshot.netReservesUsdM + 700,
    `Cosecha Gruesa (${harvestTurn.nextBaseSnapshot.netReservesUsdM}M) must strongly outperform Invierno Energético (${winterTurn.nextBaseSnapshot.netReservesUsdM}M)`
  );
  assert.ok(
    harvestTurn.nextBaseSnapshot.sectors.exporters > winterTurn.nextBaseSnapshot.sectors.exporters,
    'Cosecha Gruesa must boost Exporters relation vs Invierno Energético'
  );
});

test('Phase 2 · Legislative Agenda & Charter Defense: resolves 3 defense strategies and penalizes ignored pending bills', () => {
  const cfg = SCENARIOS['atraso-elecciones'];
  const bill = createLegislativeAgendaEvent('treasury-advances-cap', 6);
  const snapWithBill = sanitizeSnapshot({
    ...cfg.initialState,
    month: 6,
    credibility: 60,
    activeLegislativeBill: bill,
  });

  // 1. Negotiate with Chambers -> blocks bill, +4 credibility, +3 banks, +2 exporters, logs milestone
  const neg = resolveLegislativeAgendaEvent(snapWithBill, 'negotiate-chambers');
  assert.equal(neg.updatedSnapshot.activeLegislativeBill?.status, 'blocked');
  assert.equal(neg.updatedSnapshot.credibility, 64);
  assert.equal(neg.updatedSnapshot.sectors.banks, snapWithBill.sectors.banks + 3);
  assert.ok(neg.milestone !== null);

  // 2. Technical Pronouncement -> blocks bill, +5 credibility
  const tech = resolveLegislativeAgendaEvent(snapWithBill, 'technical-pronouncement');
  assert.equal(tech.updatedSnapshot.activeLegislativeBill?.status, 'blocked');
  assert.equal(tech.updatedSnapshot.credibility, 65);

  // 3. Compromise -> compromised status, +6 Economy Ministry, -3 credibility, +1.8 pp FX gap
  const comp = resolveLegislativeAgendaEvent(snapWithBill, 'concede-compromise');
  assert.equal(comp.updatedSnapshot.activeLegislativeBill?.status, 'compromised');
  assert.equal(comp.updatedSnapshot.credibility, 57);
  assert.equal(comp.updatedSnapshot.sectors.economyMinistry, snapWithBill.sectors.economyMinistry + 6);
  assert.ok(comp.updatedSnapshot.fxGap > snapWithBill.fxGap + 1.5);

  // 4. Deterministic RNG trigger
  const triggered = maybeTriggerLegislativeAgenda(6, sanitizeSnapshot({ ...cfg.initialState, month: 5 }), {
    legislativeRandomFn: () => 0.05,
  });
  assert.ok(triggered !== null && triggered.status === 'pending');

  // 5. Ignoring a pending bill when executing a turn auto-enacts it with credibility & gap penalties
  const policy: PolicyDecision = { ...cfg.initialPolicy, statement: '' };
  const defendedTurn = calculateBaseTurn(
    neg.updatedSnapshot,
    policy,
    cfg.initialShock,
    { ...defaultContext(cfg.trailingMonthlyInflations), disableRandomLegislativeBills: true }
  );
  const ignoredTurn = calculateBaseTurn(
    snapWithBill,
    policy,
    cfg.initialShock,
    { ...defaultContext(cfg.trailingMonthlyInflations), disableRandomLegislativeBills: true }
  );
  assert.ok(ignoredTurn.legislativeEvent && ignoredTurn.legislativeEvent.includes('Sanción'));
  assert.ok(
    ignoredTurn.nextBaseSnapshot.credibility < defendedTurn.nextBaseSnapshot.credibility - 8,
    'Ignoring pending legislative bill must cost credibility vs defending it'
  );
  assert.ok(
    ignoredTurn.nextBaseSnapshot.fxGap > defendedTurn.nextBaseSnapshot.fxGap + 3,
    'Auto-enacted legislative bill must widen FX gap'
  );
});

test('Phase 2 · Dynamic President Trait Tree: unlocks Nivel I at 3 turns, Nivel II at 6 turns, and applies modifiers', () => {
  let tree = createInitialPresidentTraitTree();
  assert.equal(tree.dominantTraitId, null);

  for (let i = 0; i < 3; i++) {
    tree = evolvePresidentTraitTree(tree, {
      realRatePositive: true,
      treasuryAssistance: false,
      activityIndex: 96,
      productiveCreditQuotaPct: 0,
      isUnifiedFloat: false,
      fxGap: 25,
      reservesDeltaUsdM: 100,
    });
  }
  const hawkLv1 = tree.traits.find((t) => t.id === 'monetary-hawk');
  assert.equal(hawkLv1?.level, 1);
  assert.equal(tree.dominantTraitId, 'monetary-hawk');
  assert.equal(getActiveTraitModifiers(tree).credibilityBonusPts, 1);

  for (let i = 0; i < 3; i++) {
    tree = evolvePresidentTraitTree(tree, {
      realRatePositive: true,
      treasuryAssistance: false,
      activityIndex: 99,
      productiveCreditQuotaPct: 10,
      isUnifiedFloat: true,
      fxGap: 4,
      reservesDeltaUsdM: 350,
    });
  }
  const hawkLv2 = tree.traits.find((t) => t.id === 'monetary-hawk');
  const devLv1 = tree.traits.find((t) => t.id === 'pragmatic-developer');
  const fxLv1 = tree.traits.find((t) => t.id === 'fx-architect');
  assert.equal(hawkLv2?.level, 2);
  assert.equal(devLv1?.level, 1);
  assert.equal(fxLv1?.level, 1);

  const mods = getActiveTraitModifiers(tree);
  assert.equal(mods.credibilityBonusPts, 2);
  assert.equal(mods.auctionPremiumDiscountPct, 0.15);
  assert.equal(mods.activityReliefRatio, 0.18);
  assert.equal(mods.reservesBonusUsdM, 120);
});

test('Phase 2 · Short 12-Turn Tactical Challenges: catalog, victory targets, score scaling, and storage round-trip', () => {
  assert.equal(SHORT_CHALLENGE_LIST.length, 3);
  assert.equal(isShortChallengeId('short-unify-no-reserves'), true);
  assert.equal(isShortChallengeId('herencia-critica'), false);

  const unifyCfg = createShortChallengeScenario('short-unify-no-reserves', 'monetary-hawk');
  assert.equal(unifyCfg.mandateLengthMonths, 12);
  assert.equal(unifyCfg.initialState.mandateLengthMonths, 12);
  assert.equal(unifyCfg.initialState.mandateStartMonth, 1);

  // At month 13 (after 12 turns), must still hold 0/3 cepo layers to win short-unify-no-reserves
  const failCepo = evaluateMandateStatus(
    {
      ...unifyCfg.initialState,
      month: 13,
      monthlyInflation: 2.1,
      netReservesUsdM: 1200,
      activityIndex: 94.5,
      cepoLayers: { importQuotas: true, financialDollarIntervention: false, retailSavingsRestriction: false },
    },
    [],
    'standard',
    'short-unify-no-reserves'
  );
  assert.equal(failCepo.outcome, 'term-completed-partial');
  assert.equal(failCepo.targets.extraMet, false);

  const winUnify = evaluateMandateStatus(
    {
      ...unifyCfg.initialState,
      month: 13,
      monthlyInflation: 2.1,
      netReservesUsdM: 1200,
      activityIndex: 94.5,
      cepoLayers: { importQuotas: false, financialDollarIntervention: false, retailSavingsRestriction: false },
    },
    [],
    'standard',
    'short-unify-no-reserves'
  );
  assert.equal(winUnify.outcome, 'victory');
  assert.equal(winUnify.targets.extraMet, true);

  // Pre-election 12-turn challenge runs Months 13..24 (ends at month 25)
  const preElecCfg = SHORT_CHALLENGE_CATALOG['short-preelection-plan'];
  assert.equal(preElecCfg.initialState.month, 13);
  const ongoingM24 = evaluateMandateStatus(
    { ...preElecCfg.initialState, month: 24 },
    [],
    'standard',
    'short-preelection-plan'
  );
  assert.equal(ongoingM24.outcome, 'ongoing');

  const winPreElec = evaluateMandateStatus(
    {
      ...preElecCfg.initialState,
      month: 25,
      monthlyInflation: 2.2,
      netReservesUsdM: 1600,
      activityIndex: 98.4,
      credibility: 62,
    },
    [],
    'standard',
    'short-preelection-plan'
  );
  assert.equal(winPreElec.outcome, 'victory');

  // Score calculation scales cleanly to 12-turn mandates (achieves full duration bonus at 12 turns)
  const shortScore = calculateMandateScore(
    unifyCfg.initialState,
    {
      ...unifyCfg.initialState,
      month: 13,
      monthlyInflation: 2.0,
      netReservesUsdM: 1500,
      activityIndex: 95,
      fxGap: 4.5,
      credibility: 75,
      mandateLengthMonths: 12,
    },
    12,
    winUnify
  );
  assert.ok(shortScore >= 800, `Expected high score >= 800 on 12-turn victory, got ${shortScore}`);

  // Storage round-trip works for short challenge IDs
  const mem = new Map<string, string>();
  const adapter: StorageAdapter = {
    getItem: (k) => mem.get(k) ?? null,
    setItem: (k, v) => {
      mem.set(k, v);
    },
    removeItem: (k) => {
      mem.delete(k);
    },
  };
  const saved = saveMandateSession(
    {
      runId: 'short-run-1',
      scenarioId: 'short-drought-high-fed',
      scenarioConfig: getScenarioConfigById('short-drought-high-fed'),
      gameMode: 'standard',
      competitiveSeed: 'AMIGOS-12',
      history: [...unifyCfg.preMandateHistory, unifyCfg.initialState],
      trailingInflations: unifyCfg.trailingMonthlyInflations,
      unsterilizedLagQueueTrn: [],
      activeRofexContracts: [],
      activeAgreement: null,
      pendingAuction: null,
      resolvedAuctionMonths: [],
      latestAuctionNotice: null,
      currentShock: unifyCfg.initialShock,
      sectorMessages: unifyCfg.initialSectorMessages,
      advisorTip: unifyCfg.initialAdvisorTip,
      policy: { ...unifyCfg.initialPolicy, statement: '' },
      turnLogs: [],
    },
    adapter
  );
  assert.equal(saved, true);
  const loaded = loadMandateSession(adapter);
  assert.equal(loaded?.scenarioId, 'short-drought-high-fed');
  assert.equal(loaded?.competitiveSeed, 'AMIGOS-12');
});

test('Phase 3 · Treasury Current Account absorbs/injects Base Money & cushions independent Treasury auctions', () => {
  const cfg = SCENARIOS['estabilizacion-fragil'];
  const highCredSnap = sanitizeSnapshot({
    ...cfg.initialState,
    credibility: 68,
    fxGap: 18,
    treasuryAccountBalanceTrn: 1.5,
  });
  const lowCredSnap = sanitizeSnapshot({
    ...cfg.initialState,
    credibility: 30,
    fxGap: 82,
    treasuryAccountBalanceTrn: 1.5,
  });
  const orthoPolicy: PolicyDecision = {
    ...cfg.initialPolicy,
    policyRateTna: 95,
    treasuryAssistance: false,
    statement: '',
  };
  const surplusTurn = calculateBaseTurn(
    highCredSnap,
    orthoPolicy,
    cfg.initialShock,
    defaultContext(cfg.trailingMonthlyInflations)
  );
  const drawdownTurn = calculateBaseTurn(
    lowCredSnap,
    orthoPolicy,
    cfg.initialShock,
    defaultContext(cfg.trailingMonthlyInflations)
  );
  assert.ok(
    (surplusTurn.treasuryAccountFlowTrn ?? 0) > 0,
    `Expected positive Treasury Current Account absorption on high credibility, got ${surplusTurn.treasuryAccountFlowTrn}`
  );
  assert.ok(
    (surplusTurn.nextBaseSnapshot.treasuryAccountBalanceTrn ?? 0) > 1.5,
    'Treasury Current Account balance must grow on surplus rollover'
  );
  assert.ok(
    (drawdownTurn.treasuryAccountFlowTrn ?? 0) < 0,
    `Expected Treasury Current Account drawdown on stress, got ${drawdownTurn.treasuryAccountFlowTrn}`
  );

  const auction = createTreasuryAuctionEvent({ ...highCredSnap, month: 3, dateLabel: 'Mar 2027' });
  const independentRes = applyTreasuryAuctionDecision(highCredSnap, auction, 'maintain-independence');
  assert.ok(
    (independentRes.updatedSnapshot.treasuryAccountBalanceTrn ?? 1.5) < 1.5,
    'Independent Treasury auction must draw down Treasury Current Account deposits'
  );
  assert.ok(
    (independentRes.updatedSnapshot.lastTreasuryAccountFlowTrn ?? 0) < 0,
    'Treasury Current Account drawdown flow must be recorded as negative'
  );
});

test('Phase 3 · Fiscal-Monetary Coordination Pacts: Letras buyback, surplus anchor, and breach penalty', () => {
  const cfg = SCENARIOS['herencia-critica'];
  const baseSnap = sanitizeSnapshot({
    ...cfg.initialState,
    sectors: { ...cfg.initialState.sectors, economyMinistry: 45 },
    letrasIntransferiblesUsdM: 24000,
    treasuryAccountBalanceTrn: 1.4,
  });

  // 1. Letras buyback cuts USD 2,400M and deposits +$0.45 B into Treasury Current Account
  assert.ok(FISCAL_PACT_CATALOG['letras-buyback-negotiation']);
  const buyback = negotiateFiscalMonetaryPact(baseSnap, 'letras-buyback-negotiation');
  assert.equal(buyback.executed, true);
  assert.equal(buyback.updatedSnapshot.letrasIntransferiblesUsdM, 21600);
  assert.equal(buyback.updatedSnapshot.treasuryAccountBalanceTrn, 1.85);
  assert.equal(buyback.updatedSnapshot.activeFiscalPact?.type, 'letras-buyback-negotiation');

  // Cannot sign a second pact while one is active
  const secondAttempt = negotiateFiscalMonetaryPact(
    buyback.updatedSnapshot,
    'primary-surplus-rate-anchor'
  );
  assert.equal(secondAttempt.executed, false);

  // 2. Primary surplus pact rewards compliance & punishes breach on fiscal printing
  const pactRes = negotiateFiscalMonetaryPact(baseSnap, 'primary-surplus-rate-anchor');
  assert.equal(pactRes.executed, true);

  const compliantTurn = calculateBaseTurn(
    pactRes.updatedSnapshot,
    { ...cfg.initialPolicy, policyRateTna: 165, treasuryAssistance: false, statement: '' },
    cfg.initialShock,
    defaultContext(cfg.trailingMonthlyInflations)
  );
  assert.ok(
    compliantTurn.fiscalPactEvent && !compliantTurn.fiscalPactEvent.includes('Incumplimiento'),
    `Expected compliant pact message, got ${compliantTurn.fiscalPactEvent}`
  );
  assert.ok(
    compliantTurn.nextBaseSnapshot.treasuryDeficitTrn < pactRes.updatedSnapshot.treasuryDeficitTrn,
    'Primary surplus pact must reduce monthly Treasury deficit'
  );

  const breachedTurn = calculateBaseTurn(
    pactRes.updatedSnapshot,
    { ...cfg.initialPolicy, policyRateTna: 165, treasuryAssistance: true, statement: '' },
    cfg.initialShock,
    defaultContext(cfg.trailingMonthlyInflations)
  );
  assert.ok(
    breachedTurn.fiscalPactEvent?.includes('Incumplimiento'),
    `Expected pact breach notice, got ${breachedTurn.fiscalPactEvent}`
  );
  assert.equal(breachedTurn.nextBaseSnapshot.activeFiscalPact, null);
  assert.ok(
    breachedTurn.nextBaseSnapshot.credibility < compliantTurn.nextBaseSnapshot.credibility - 6,
    'Breaching fiscal pact must severely hurt credibility'
  );
});

test('Phase 3 · Annual Profit Distribution: transfer to Treasury vs BCRA equity capitalization', () => {
  const cfg = SCENARIOS['estabilizacion-fragil'];
  const month12 = sanitizeSnapshot({
    ...cfg.initialState,
    month: 12,
    dateLabel: 'Nov 2027',
    credibility: 50,
    sectors: { economyMinistry: 45, banks: 55, exporters: 60 },
  });
  const distEvent = calculateAnnualProfitDistribution(month12);
  assert.ok(distEvent.accountingProfitTrn > 0);
  assert.ok(distEvent.transferEmissionTrn > 0);

  const transfer = applyProfitDistributionChoice(month12, distEvent, 'transfer-to-treasury');
  assert.ok(transfer.updatedSnapshot.monetaryBaseTrn > month12.monetaryBaseTrn);
  assert.equal(transfer.updatedSnapshot.sectors.economyMinistry, 57);
  assert.equal(transfer.updatedSnapshot.credibility, 47);
  assert.ok(transfer.updatedSnapshot.fxGap > month12.fxGap);

  const cap = applyProfitDistributionChoice(month12, distEvent, 'capitalize-bcra');
  assert.ok(
    (cap.updatedSnapshot.letrasIntransferiblesUsdM ?? 24000) <
      (month12.letrasIntransferiblesUsdM ?? 24000)
  );
  assert.equal(cap.updatedSnapshot.netReservesUsdM, month12.netReservesUsdM + 350);
  assert.equal(cap.updatedSnapshot.credibility, 56);
  assert.equal(cap.updatedSnapshot.sectors.economyMinistry, 35);
});

test('Phase 3 · Financial Diplomacy: China PBOC Swap free-use, Brazil SML, Roadshow, and Multilaterals', () => {
  const cfg = SCENARIOS['estabilizacion-fragil'];
  const snap = sanitizeSnapshot({
    ...cfg.initialState,
    month: 4,
    credibility: 56,
    itcrm: 98,
    fxGap: 32,
    netReservesUsdM: 1200,
    cepoLayers: {
      importQuotas: false,
      financialDollarIntervention: false,
      retailSavingsRestriction: true,
    },
  });
  const imf = createLiquidityAgreement('imf-facility', 1, 1000, 0, 'monetary-hawk');

  // 1. China Swap Free-Use: activate raises gross swaps & IMF reserve target, protects monthly net reserves
  const swapOn = toggleChinaSwapFreeUse(snap, 'activate', imf);
  assert.equal(swapOn.executed, true);
  assert.equal(swapOn.updatedSnapshot.chinaSwapFreeUse?.active, true);
  assert.equal(
    swapOn.updatedSnapshot.activeSwapsUsdM,
    (snap.activeSwapsUsdM ?? 1500) + 3500
  );
  assert.equal(
    swapOn.updatedAgreement?.targetNetReservesUsdM,
    (imf.targetNetReservesUsdM ?? 0) + 250
  );

  const policy: PolicyDecision = {
    ...cfg.initialPolicy,
    policyRateTna: 80,
    cepoLayers: snap.cepoLayers,
    exchangeRegime: 'crawling-peg',
    statement: '',
  };
  const turnWithoutSwap = calculateBaseTurn(
    snap,
    policy,
    cfg.initialShock,
    defaultContext(cfg.trailingMonthlyInflations)
  );
  const turnWithSwap = calculateBaseTurn(
    swapOn.updatedSnapshot,
    policy,
    cfg.initialShock,
    defaultContext(cfg.trailingMonthlyInflations)
  );
  assert.ok(
    turnWithSwap.nextBaseSnapshot.netReservesUsdM > turnWithoutSwap.nextBaseSnapshot.netReservesUsdM + 300,
    'Active PBOC Swap free-use must cushion liquid Net Reserves on import payments'
  );

  const swapRenewed = toggleChinaSwapFreeUse(swapOn.updatedSnapshot, 'renew', swapOn.updatedAgreement);
  assert.equal(swapRenewed.executed, true);
  assert.equal(swapRenewed.updatedSnapshot.chinaSwapFreeUse?.renewalsCount, 1);

  const swapRepaid = toggleChinaSwapFreeUse(swapRenewed.updatedSnapshot, 'repay', swapRenewed.updatedAgreement);
  assert.equal(swapRepaid.executed, true);
  assert.equal(swapRepaid.updatedSnapshot.chinaSwapFreeUse?.active, false);
  assert.equal(swapRepaid.updatedSnapshot.credibility, snap.credibility + 3);

  // 2. Brazil SML: blocked if ITCRM < 78, active otherwise saves USD & eases FX gap
  const lowItcrmSnap = sanitizeSnapshot({ ...snap, itcrm: 74 });
  const smlBlocked = toggleBilateralSmlBrazil(lowItcrmSnap, snap.cepoLayers);
  assert.equal(smlBlocked.executed, false);

  const smlOn = toggleBilateralSmlBrazil(snap, snap.cepoLayers);
  assert.equal(smlOn.executed, true);
  assert.equal(smlOn.updatedSnapshot.smlBrazil?.active, true);
  const turnWithSml = calculateBaseTurn(
    smlOn.updatedSnapshot,
    policy,
    cfg.initialShock,
    defaultContext(cfg.trailingMonthlyInflations)
  );
  assert.ok(
    turnWithSml.nextBaseSnapshot.netReservesUsdM > turnWithoutSwap.nextBaseSnapshot.netReservesUsdM + 150
  );

  // 3. Investor Roadshow: compresses Country Risk on sound fundamentals & grants Semestral Rating bonus
  const strongPolicy: PolicyDecision = {
    ...policy,
    policyRateTna: 110,
    treasuryAssistance: false,
  };
  const roadshowWin = executeInvestorRoadshow(snap, strongPolicy);
  assert.equal(roadshowWin.executed, true);
  assert.equal(roadshowWin.tone, 'positive');
  assert.ok(
    (roadshowWin.updatedSnapshot.capitalMarkets?.countryRiskBps ?? 9999) <=
      (snap.capitalMarkets?.countryRiskBps ?? 0) - 135
  );
  assert.equal(roadshowWin.updatedSnapshot.investorRoadshow?.cooldownMonthsRemaining, 6);
  const roadshowBlocked = executeInvestorRoadshow(roadshowWin.updatedSnapshot, strongPolicy);
  assert.equal(roadshowBlocked.executed, false);

  // Boomerang if printing & negative real rate + high gap
  const weakSnap = sanitizeSnapshot({ ...snap, fxGap: 78, netReservesUsdM: -4200 });
  const weakPolicy: PolicyDecision = {
    ...policy,
    policyRateTna: 20,
    treasuryAssistance: true,
  };
  const roadshowBoom = executeInvestorRoadshow(weakSnap, weakPolicy);
  assert.equal(roadshowBoom.executed, true);
  assert.equal(roadshowBoom.tone, 'negative');
  assert.ok(
    (roadshowBoom.updatedSnapshot.capitalMarkets?.countryRiskBps ?? 0) >
      (weakSnap.capitalMarkets?.countryRiskBps ?? 0)
  );

  // 4. Multilaterals (BID, World Bank, CAF)
  assert.ok(MULTILATERAL_CREDIT_CATALOG.bid);
  const bidBlockedWithSira = evaluateMultilateralEligibility(
    snap,
    { ...snap.cepoLayers, importQuotas: true },
    'bid'
  );
  assert.equal(bidBlockedWithSira.eligible, false);

  const bidDisburse = disburseMultilateralLoan(snap, snap.cepoLayers, 'bid');
  assert.equal(bidDisburse.executed, true);
  assert.equal(bidDisburse.updatedSnapshot.netReservesUsdM, snap.netReservesUsdM + 1200);
  assert.equal(bidDisburse.updatedSnapshot.multilateralCredits?.monthlyDebtServiceUsdM, 24);
  const bidSecond = disburseMultilateralLoan(bidDisburse.updatedSnapshot, snap.cepoLayers, 'bid');
  assert.equal(bidSecond.executed, false);
});

test('Phase 3 · IMF 3-way Negotiation Table: advance-disbursement, 2-turn corrective compliance, and proactive advance', () => {
  const cfg = SCENARIOS['estabilizacion-fragil'];
  const snap = sanitizeSnapshot({
    ...cfg.initialState,
    month: 3,
    credibility: 55,
    netReservesUsdM: 1200,
  });
  const agreement = createLiquidityAgreement('imf-facility', 1, 1000, 0, 'pragmatic-desk');

  const auditEvent = {
    month: 3,
    dateLabel: 'Feb 2027',
    agreementId: agreement.id,
    agreementName: agreement.name,
    scheduledDisbursementUsdM: 1500,
    waiverDisbursementUsdM: 1050,
    advanceDisbursementUsdM: 1875,
    correctiveHorizonMonths: 2,
    waiversUsed: 0,
    maxWaivers: MAX_IMF_WAIVERS,
    reservesTargetUsdM: 1800,
    actualReservesUsdM: 1200,
    reservesMet: false,
    zeroEmissionMet: true,
    realRateTargetRequired: false,
    realRateMet: true,
    missedReasons: ['Meta de reservas netas incumplida.'],
  };

  // 1. Advance disbursement (+125% = +1875M) with stricter +2200M target and 2-turn corrective plan
  const advRes = applyImfAuditDecision(snap, agreement, auditEvent, 'advance-disbursement');
  assert.equal(advRes.waiverGranted, true);
  assert.equal(advRes.updatedSnapshot.netReservesUsdM, snap.netReservesUsdM + 1875);
  assert.equal(advRes.nextAgreement?.quarterlyReserveGainTargetUsdM, 2200);
  assert.equal(advRes.nextAgreement?.correctivePlanTurnsRemaining, 2);
  assert.equal(advRes.nextAgreement?.advanceDisbursementsUsed, 1);

  // 2. Violating 2-turn corrective plan (negative real rate or printing) triggers corrective penalty
  const breachTurn = calculateBaseTurn(
    advRes.updatedSnapshot,
    {
      ...cfg.initialPolicy,
      policyRateTna: 20,
      treasuryAssistance: true,
      statement: '',
    },
    cfg.initialShock,
    {
      ...defaultContext(cfg.trailingMonthlyInflations),
      activeAgreement: advRes.nextAgreement,
      imfWaiversUsed: 1,
    }
  );
  assert.ok(
    breachTurn.agreementEvent?.includes('Plan correctivo FMI'),
    `Expected corrective plan breach notice, got ${breachTurn.agreementEvent}`
  );
  assert.ok(breachTurn.agreementCredibilityDelta < 0);

  // 3. Proactive advance outside audit modal when program is on track
  const proactive = requestProactiveImfAdvance(snap, agreement);
  assert.equal(proactive.executed, true);
  assert.equal(proactive.updatedSnapshot.netReservesUsdM, snap.netReservesUsdM + 1100);
  assert.equal(proactive.updatedAgreement?.advanceDisbursementsUsed, 1);
});

test('Phase 4 · Treasury Primary Surplus Dynamics: fiscal discipline consolidation, activity cycle, Letras buyback, and FX debt buffer', () => {
  const cfg = SCENARIOS['estabilizacion-fragil'];
  const baseWithCaputo = applyEconomyMinisterToSnapshot(
    sanitizeSnapshot({
      ...cfg.initialState,
      treasuryDeficitTrn: 0.25,
      activityIndex: 99,
      monthlyInflation: 2.5,
      remInflation3m: 2.4,
      credibility: 65,
      letrasIntransferiblesUsdM: 20000,
      netReservesUsdM: 2500,
      treasuryFxBufferUsdM: 0,
      fiscalDisciplineStreak: 1,
    }),
    'luis-caputo'
  );

  // Turn 1 with zero printing + positive real rate + orthodox minister pushes fiscalDisciplineStreak >= 2 and consolidates surplus (< 0)
  const disciplinedPolicy: PolicyDecision = {
    ...cfg.initialPolicy,
    policyRateTna: 90,
    activeRepoRateTna: 105,
    treasuryAssistance: false,
    fxInterventionUsdM: 0,
    sterilizationPct: 100,
    statement: '',
  };
  const turn1 = calculateBaseTurn(
    baseWithCaputo,
    disciplinedPolicy,
    { ...cfg.initialShock, treasuryNeedDeltaBn: 0, inflationPressure: 0, reservesImpactUsdM: 0, fxGapPressure: 0, activityImpact: 0 },
    defaultContext(cfg.trailingMonthlyInflations)
  );
  assert.ok(
    (turn1.nextBaseSnapshot.fiscalDisciplineStreak ?? 0) >= 2,
    `Expected fiscalDisciplineStreak >= 2, got ${turn1.nextBaseSnapshot.fiscalDisciplineStreak}`
  );
  assert.ok(
    turn1.nextBaseSnapshot.treasuryDeficitTrn < 0,
    `Expected Treasury to consolidate into primary surplus (< 0), got ${turn1.nextBaseSnapshot.treasuryDeficitTrn}`
  );

  // Turn 2 while already in primary surplus automatically executes surplus allocation:
  // 1) repurchases Letras Intransferibles (boosts real solvency), 2) accumulates Treasury USD FX buffer
  const turn2 = calculateBaseTurn(
    turn1.nextBaseSnapshot,
    disciplinedPolicy,
    { ...cfg.initialShock, treasuryNeedDeltaBn: 0, inflationPressure: 0, reservesImpactUsdM: 0, fxGapPressure: 0, activityImpact: 0 },
    defaultContext(cfg.trailingMonthlyInflations)
  );
  const alloc = turn2.nextBaseSnapshot.lastTreasurySurplusAllocation;
  assert.ok(alloc, 'Expected lastTreasurySurplusAllocation record on primary surplus turn');
  assert.ok(alloc.surplusTrn > 0);
  assert.ok(alloc.letrasBuybackUsdM > 0);
  assert.ok(alloc.fxBufferUsdM > 0);
  assert.ok(
    (turn2.nextBaseSnapshot.letrasIntransferiblesUsdM ?? 20000) <
      (turn1.nextBaseSnapshot.letrasIntransferiblesUsdM ?? 20000),
    'Surplus buyback must reduce Letras Intransferibles stock'
  );
  assert.ok(
    (turn2.nextBaseSnapshot.treasuryFxBufferUsdM ?? 0) > 0,
    'Surplus USD purchases must build Treasury FX buffer'
  );
  assert.ok(
    turn2.nextBaseSnapshot.lastTurnBreakdown?.reservesFactors.some((f) =>
      f.label.includes('Superávit Tesoro')
    ),
    'Reserves breakdown must record Superávit Tesoro FX debt shield purchases'
  );

  // Recession (< 88 pts) erodes tax collection and worsens fiscal result compared to expansion (> 96 pts)
  const recessionBase = sanitizeSnapshot({
    ...turn1.nextBaseSnapshot,
    activityIndex: 83,
  });
  const expansionBase = sanitizeSnapshot({
    ...turn1.nextBaseSnapshot,
    activityIndex: 101,
  });
  const recessionTurn = calculateBaseTurn(
    recessionBase,
    disciplinedPolicy,
    { ...cfg.initialShock, treasuryNeedDeltaBn: 0, inflationPressure: 0, reservesImpactUsdM: 0, fxGapPressure: 0, activityImpact: 0 },
    defaultContext(cfg.trailingMonthlyInflations)
  );
  const expansionTurn = calculateBaseTurn(
    expansionBase,
    disciplinedPolicy,
    { ...cfg.initialShock, treasuryNeedDeltaBn: 0, inflationPressure: 0, reservesImpactUsdM: 0, fxGapPressure: 0, activityImpact: 0 },
    defaultContext(cfg.trailingMonthlyInflations)
  );
  assert.ok(
    recessionTurn.nextBaseSnapshot.treasuryDeficitTrn >
      expansionTurn.nextBaseSnapshot.treasuryDeficitTrn,
    `Deep recession (${recessionTurn.nextBaseSnapshot.treasuryDeficitTrn}) must erode fiscal balance vs expansion (${expansionTurn.nextBaseSnapshot.treasuryDeficitTrn})`
  );
});

test('Phase 4 · All 8 Real Argentine Economy Ministers, Congressional Parties, and Zero Fictional Names', () => {
  assert.equal(REAL_MINISTER_LIST.length, 8);
  const expectedNames = [
    'Luis Caputo',
    'Federico Sturzenegger',
    'Hernán Lacunza',
    'Alfonso Prat-Gay',
    'Martín Guzmán',
    'Sergio Massa',
    'Ricardo López Murphy',
    'Domingo Cavallo',
  ];
  for (const name of expectedNames) {
    assert.ok(
      REAL_MINISTER_LIST.some((m) => m.name === name),
      `Missing real Argentine minister: ${name}`
    );
  }

  // Applying any real minister updates both minister and Congressional coalition cleanly
  const baseCfg = generateScenarioByDifficulty('equilibrio-fragil', { seed: 424242 });
  const massaApplied = applyEconomyMinisterToSnapshot(baseCfg.initialState, 'sergio-massa');
  assert.equal(massaApplied.minister?.name, 'Sergio Massa');
  assert.equal(massaApplied.minister?.partyAffiliation, 'uxp');
  assert.equal(massaApplied.congress?.parties.find((p) => p.id === 'uxp')?.role, 'oficialismo');

  const caputoApplied = applyEconomyMinisterToSnapshot(baseCfg.initialState, 'luis-caputo');
  assert.equal(caputoApplied.minister?.name, 'Luis Caputo');
  assert.equal(caputoApplied.minister?.partyAffiliation, 'lla');
  assert.equal(caputoApplied.congress?.parties.find((p) => p.id === 'lla')?.role, 'oficialismo');

  // Congressional seat shares always sum to 100 across all 4 Argentine parties
  assert.ok(POLITICAL_PARTY_CATALOG.lla);
  assert.ok(POLITICAL_PARTY_CATALOG.pro);
  assert.ok(POLITICAL_PARTY_CATALOG.uxp);
  assert.ok(POLITICAL_PARTY_CATALOG['ucr-federal']);
  const initCongress = createInitialCongressState('lla', 1);
  assert.equal(initCongress.parties.length, 4);
  const seatSum = initCongress.parties.reduce((acc, p) => acc + p.seatSharePct, 0);
  assert.equal(seatSum, 100);

  // Election victory swings governing coalition seats upward while keeping sum = 100
  const postElection = evolveCongressSupportAndReactions(caputoApplied.congress, {
    month: 24,
    partyAffiliation: 'lla',
    monthlyInflation: 1.5,
    activityIndex: 102,
    realRateDiffPct: 1.5,
    cepoCount: 0,
    treasuryDeficitTrn: -0.25,
    electionOutcome: {
      month: 24,
      dateLabel: 'Dic 2028',
      electionType: 'legislative',
      won: true,
      credibilityDelta: 6,
      ministryAlignmentDelta: 8,
      headline: 'Triunfo legislativo',
      summary: 'Amplía bancas',
    },
  });
  const postSeatSum = postElection.parties.reduce((acc, p) => acc + p.seatSharePct, 0);
  assert.equal(postSeatSum, 100);
  assert.ok(postElection.governingSupportPct > initCongress.governingSupportPct);

  // Regression guard: ensure no legacy fictional minister names exist anywhere in catalogs or scenarios
  const bannedFictionalNames = [
    'Mendizábal',
    'Ferraro',
    'Santoro',
    'Aldao',
    'Alvear',
    'Roldán',
    'Echeverría',
    'Bellini',
    'Ceballos',
    'Paredes',
    'Benítez',
    'Salvatierra',
  ];
  const serializedPool = JSON.stringify({
    REAL_MINISTER_CATALOG,
    MINISTER_PROFILES,
    SCENARIOS,
    SHORT_CHALLENGE_CATALOG,
  });
  for (const banned of bannedFictionalNames) {
    assert.ok(
      !serializedPool.includes(banned),
      `Fictional minister name "${banned}" must not appear in real Argentina roster`
    );
  }
});

test('Etapa 1 · Unbounded Treasury Fiscal Result (Primary & Financial) & 3-Channel Surplus Allocation', () => {
  const cfg = SCENARIOS['estabilizacion-fragil'];
  const neutralShock = {
    ...cfg.initialShock,
    treasuryNeedDeltaBn: 0,
    inflationPressure: 0,
    reservesImpactUsdM: 0,
    fxGapPressure: 0,
    activityImpact: 0,
  };

  // 1. Sustained orthodox discipline + high activity breaks freely past old -1.5 B primary cap and achieves financial surplus
  let snap = applyEconomyMinisterToSnapshot(
    sanitizeSnapshot({
      ...cfg.initialState,
      treasuryDeficitTrn: -0.9,
      activityIndex: 108,
      monthlyInflation: 2.0,
      remInflation3m: 2.0,
      credibility: 72,
      letrasIntransferiblesUsdM: 22000,
      treasuryAccountBalanceTrn: 2.0,
      treasuryFxBufferUsdM: 0,
      fiscalDisciplineStreak: 3,
      netReservesUsdM: 4000,
    }),
    'luis-caputo'
  );
  const disciplinedPolicy: PolicyDecision = {
    ...cfg.initialPolicy,
    policyRateTna: 45,
    activeRepoRateTna: 60,
    treasuryAssistance: false,
    fxInterventionUsdM: 0,
    sterilizationPct: 100,
    statement: '',
  };

  const prevTreasuryAcc = snap.treasuryAccountBalanceTrn ?? 2.0;
  const prevLetras = snap.letrasIntransferiblesUsdM ?? 22000;
  const prevFxBuffer = snap.treasuryFxBufferUsdM ?? 0;

  for (let i = 0; i < 4; i++) {
    const res = calculateBaseTurn(
      snap,
      disciplinedPolicy,
      neutralShock,
      defaultContext(cfg.trailingMonthlyInflations)
    );
    snap = res.nextBaseSnapshot;
  }

  assert.ok(
    snap.treasuryDeficitTrn < -2.2,
    `Unbounded primary surplus must freely surpass old -1.5 B floor, got ${snap.treasuryDeficitTrn}`
  );
  assert.ok(
    (snap.treasuryFinancialBalanceTrn ?? 0) < -1.8,
    `Unbounded financial surplus must freely grow after debt interest, got ${snap.treasuryFinancialBalanceTrn}`
  );
  assert.ok(
    (snap.treasuryAccountBalanceTrn ?? 0) > prevTreasuryAcc + 1.0,
    `Surplus must accumulate into BCRA Treasury Current Account (${snap.treasuryAccountBalanceTrn} vs ${prevTreasuryAcc})`
  );
  assert.ok(
    (snap.letrasIntransferiblesUsdM ?? prevLetras) < prevLetras,
    'Surplus must repurchase Letras Intransferibles'
  );
  assert.ok(
    (snap.treasuryFxBufferUsdM ?? 0) > prevFxBuffer,
    'Surplus must build FX debt buffer without draining BCRA Net Reserves'
  );
  assert.ok(
    (snap.lastTreasurySurplusAllocation?.treasuryAccountDepositTrn ?? 0) > 0,
    'Surplus allocation summary must record Cuenta Corriente BCRA deposit'
  );

  // 2. Deep recession + spending shock + high debt interest breaks freely past old +5.5 B deficit ceiling
  const crisisSnap = applyEconomyMinisterToSnapshot(
    sanitizeSnapshot({
      ...cfg.initialState,
      treasuryDeficitTrn: 4.8,
      activityIndex: 76,
      monthlyInflation: 18.0,
      remInflation3m: 18.0,
      credibility: 35,
      netReservesUsdM: 1000,
    }),
    'sergio-massa'
  );
  const crisisPolicy: PolicyDecision = {
    ...cfg.initialPolicy,
    policyRateTna: 480,
    activeRepoRateTna: 520,
    treasuryAssistance: true,
    fxInterventionUsdM: 0,
    sterilizationPct: 50,
    statement: '',
  };
  const crisisShock = { ...neutralShock, treasuryNeedDeltaBn: 2.2 };
  const crisisTurn = calculateBaseTurn(
    crisisSnap,
    crisisPolicy,
    crisisShock,
    defaultContext(cfg.trailingMonthlyInflations)
  );
  assert.ok(
    crisisTurn.nextBaseSnapshot.treasuryDeficitTrn > 6.5,
    `Unbounded deficit must freely exceed old +5.5 B ceiling, got ${crisisTurn.nextBaseSnapshot.treasuryDeficitTrn}`
  );
  assert.ok(
    (crisisTurn.nextBaseSnapshot.treasuryFinancialBalanceTrn ?? 0) >
      crisisTurn.nextBaseSnapshot.treasuryDeficitTrn,
    'Financial deficit must reflect additional debt interest burden above primary deficit'
  );
});

test('Etapa 1 · Expanded 1000% TNA Rate Corridor, -10..+25 pp Real Spread Mode & Retail Plazo Fijo Friction', () => {
  assert.equal(MAX_POLICY_RATE_TNA, 1000);
  assert.equal(MIN_TARGET_REAL_SPREAD_PP, -10);
  assert.equal(MAX_TARGET_REAL_SPREAD_PP, 25);

  // 1. Corridor accepts up to 1000% TNA cleanly
  const corridor1000 = calculateRateCorridorMetrics(880, 1000);
  assert.equal(corridor1000.passiveTna, 880);
  assert.equal(corridor1000.activeTna, 1000);
  assert.equal(corridor1000.spreadPts, 120);

  // 2. Real Spread Target mode supports full -10..+25 pp range and reaches up to 1000% TNA in extreme crises
  const crisisAutoTna = computeTnaForRealSpread(45.0, 22.0); // 67% TEM -> ~815% TNA
  assert.ok(
    crisisAutoTna >= 800 && crisisAutoTna <= 830,
    `Expected ~815% TNA for 45% REM + 22 pp spread, got ${crisisAutoTna}%`
  );
  const deepNegativeSpreadTna = computeTnaForRealSpread(14.0, -10.0); // 4% TEM -> ~49% TNA
  assert.ok(
    deepNegativeSpreadTna >= 46 && deepNegativeSpreadTna <= 52,
    `Expected ~49% TNA for 14% REM - 10 pp spread, got ${deepNegativeSpreadTna}%`
  );

  // 3. Retail Plazo Fijo rate up to 1000% protects deposits without raising Letras emission, with mild Banks friction only at wide spreads
  const cfg = SCENARIOS['herencia-critica'];
  const baseSnap = sanitizeSnapshot({
    ...cfg.initialState,
    remInflation3m: 20.0,
    monthlyInflation: 20.0,
    sectors: { economyMinistry: 55, banks: 60, exporters: 55 },
  });
  const basePolicy: PolicyDecision = {
    ...cfg.initialPolicy,
    rateCorridorMode: 'manual-tna',
    policyRateTna: 220,
    activeRepoRateTna: 240,
    minPlazoFijoRateTna: 220,
    statement: '',
  };
  const mildSpreadPolicy: PolicyDecision = { ...basePolicy, minPlazoFijoRateTna: 240 }; // +20 pp: no Banks friction
  const wideSpreadPolicy: PolicyDecision = { ...basePolicy, minPlazoFijoRateTna: 920 }; // +700 pp: mild Banks friction, 0 extra Letras cost

  const baseTurn = calculateBaseTurn(baseSnap, basePolicy, cfg.initialShock, defaultContext(cfg.trailingMonthlyInflations));
  const mildTurn = calculateBaseTurn(baseSnap, mildSpreadPolicy, cfg.initialShock, defaultContext(cfg.trailingMonthlyInflations));
  const wideTurn = calculateBaseTurn(baseSnap, wideSpreadPolicy, cfg.initialShock, defaultContext(cfg.trailingMonthlyInflations));

  assert.equal(wideTurn.nextBaseSnapshot.minPlazoFijoRateTna, 920);
  assert.equal(wideTurn.endogenousEmissionTrn, baseTurn.endogenousEmissionTrn);
  assert.equal(
    mildTurn.nextBaseSnapshot.sectors.banks,
    baseTurn.nextBaseSnapshot.sectors.banks,
    'Modest retail PF spread (+20 pp) should not trigger Banks friction'
  );
  assert.ok(
    wideTurn.nextBaseSnapshot.sectors.banks < baseTurn.nextBaseSnapshot.sectors.banks &&
      baseTurn.nextBaseSnapshot.sectors.banks - wideTurn.nextBaseSnapshot.sectors.banks <= 4,
    `Very wide retail PF spread should cause only mild Banks friction (got delta ${wideTurn.nextBaseSnapshot.sectors.banks - baseTurn.nextBaseSnapshot.sectors.banks})`
  );
});

test('Etapa 1 · Organic Maturity Curve Migration across 30d, 90d, and 180d Letras Tenors', () => {
  const initialWall = createInitialMaturityWall(24.0);
  const noBonus = advanceMaturityWall(initialWall, 2.0, 24.0, 4.0, 2.0, 0, 90).nextWall;
  const bonus30d = advanceMaturityWall(initialWall, 2.0, 24.0, 4.0, 2.0, 15, 30).nextWall;
  const bonus90d = advanceMaturityWall(initialWall, 2.0, 24.0, 4.0, 2.0, 15, 90).nextWall;
  const bonus180d = advanceMaturityWall(initialWall, 2.0, 24.0, 4.0, 2.0, 15, 180).nextWall;

  // All three tenors with +15% bonus organically decompress M+1 vs 0% bonus
  assert.ok(bonus30d.bucketsTrn[0] < noBonus.bucketsTrn[0], '30d +15% must decompress M+1');
  assert.ok(bonus90d.bucketsTrn[0] < noBonus.bucketsTrn[0], '90d +15% must decompress M+1');
  assert.ok(bonus180d.bucketsTrn[0] < noBonus.bucketsTrn[0], '180d +15% must decompress M+1');

  // 30d pushes primarily into M+2; 90d pushes primarily into M+3/M+4; 180d pushes deeply into M+5/M+6
  assert.ok(
    bonus30d.bucketsTrn[1] > noBonus.bucketsTrn[1],
    `30d tenor must shift volume into M+2 (${bonus30d.bucketsTrn[1]} vs ${noBonus.bucketsTrn[1]})`
  );
  assert.ok(
    bonus90d.bucketsTrn[2] + bonus90d.bucketsTrn[3] > noBonus.bucketsTrn[2] + noBonus.bucketsTrn[3],
    '90d tenor must shift volume into M+3/M+4'
  );
  assert.ok(
    bonus180d.bucketsTrn[4] + bonus180d.bucketsTrn[5] >
      bonus90d.bucketsTrn[4] + bonus90d.bucketsTrn[5],
    `180d tenor must shift significantly more volume into M+5/M+6 (${bonus180d.bucketsTrn[4] + bonus180d.bucketsTrn[5]} vs ${bonus90d.bucketsTrn[4] + bonus90d.bucketsTrn[5]})`
  );
  assert.ok(getTermMigrationShare(15, 30) > getTermMigrationShare(15, 180));
});

test('Etapa 2 · FX Bands ±30% width and configurable bounded ceiling defense cap (bandDefenseCapUsdM)', () => {
  const cfg = SCENARIOS['estabilizacion-fragil'];
  const bandStart = sanitizeSnapshot({
    ...cfg.initialState,
    officialFx: 1000,
    netReservesUsdM: 9000,
    nominalAnchor: createInitialNominalAnchorState('fx-bands', {
      ...cfg.initialState,
      officialFx: 1000,
    }),
  });

  const wide30 = updateFxBandConfig(bandStart, {
    bandWidthPct: 30,
    bandFloorCrawlingPct: 0.5,
    bandCeilingCrawlingPct: 3.5,
    bandDefenseMode: 'cap-400m',
    bandDefenseCapUsdM: 250,
  });
  assert.equal(wide30.nominalAnchor?.bandWidthPct, 30);
  assert.equal(wide30.nominalAnchor?.bandFloorFx, 700);
  assert.equal(wide30.nominalAnchor?.bandCeilingFx, 1300);
  assert.equal(wide30.nominalAnchor?.bandDefenseCapUsdM, 250);

  // Under severe ceiling pressure, custom cap 250M vs 800M must bound Spot sales accurately
  const stressedBase = sanitizeSnapshot({
    ...bandStart,
    nominalAnchor: {
      ...createInitialNominalAnchorState('fx-bands', bandStart),
      bandFloorFx: 700,
      bandCeilingFx: 1015,
      bandWidthPct: 30,
      bandCrawlingPct: 1.5,
      bandDefenseMode: 'cap-400m',
      bandDefenseCapUsdM: 250,
    },
  });
  const pushPolicy: PolicyDecision = {
    ...cfg.initialPolicy,
    crawlingPegRatePct: 10,
    fxInterventionUsdM: 0,
    statement: '',
  };

  const cap250Turn = calculateBaseTurn(
    stressedBase,
    pushPolicy,
    cfg.initialShock,
    defaultContext(cfg.trailingMonthlyInflations)
  );
  assert.equal(cap250Turn.fxBandCeilingDefenseUsdM, 250);
  assert.equal(cap250Turn.nextBaseSnapshot.nominalAnchor?.bandDefenseCapUsdM, 250);

  const cap800Snap = updateFxBandConfig(stressedBase, { bandDefenseCapUsdM: 800 });
  const cap800Turn = calculateBaseTurn(
    cap800Snap,
    pushPolicy,
    cfg.initialShock,
    defaultContext(cfg.trailingMonthlyInflations)
  );
  assert.ok(
    (cap800Turn.fxBandCeilingDefenseUsdM ?? 0) > 250 && (cap800Turn.fxBandCeilingDefenseUsdM ?? 0) <= 800,
    `Custom cap 800M should sell >250M and <=800M under stress, got ${cap800Turn.fxBandCeilingDefenseUsdM}`
  );
  assert.ok(
    cap250Turn.nextBaseSnapshot.officialFx >= cap800Turn.nextBaseSnapshot.officialFx,
    'Tighter cap (250M) should let ceiling slide more than 800M cap'
  );
});

test('Etapa 2 · Conditional FX Purchases support Libre (unlimited) mode and Circuit Breaker records flash ROFEX futures', () => {
  const cfg = SCENARIOS['estabilizacion-fragil'];
  const lowerThirdBand = sanitizeSnapshot({
    ...cfg.initialState,
    officialFx: 920,
    fxGap: 6.0,
    nominalAnchor: {
      ...createInitialNominalAnchorState('fx-bands', { ...cfg.initialState, officialFx: 1000 }),
      bandFloorFx: 900,
      bandCeilingFx: 1200,
    },
  });

  const quota500Status = computeConditionalFxBuyStatus(lowerThirdBand, {
    conditionalBuyEnabled: true,
    conditionalBuyQuotaUsdM: 500,
    conditionalBuyUnlimited: false,
  });
  const unlimitedStatus = computeConditionalFxBuyStatus(lowerThirdBand, {
    conditionalBuyEnabled: true,
    conditionalBuyQuotaUsdM: 500,
    conditionalBuyUnlimited: true,
  });

  assert.equal(quota500Status.triggered, true);
  assert.equal(quota500Status.executedUsdM, 500);
  assert.equal(unlimitedStatus.triggered, true);
  assert.equal(unlimitedStatus.unlimited, true);
  assert.ok(
    unlimitedStatus.executedUsdM > 800,
    `Libre mode should buy market surplus above 500M cap, got ${unlimitedStatus.executedUsdM}`
  );

  // Blocked in Libre mode too when gap >= 15%
  const highGapSnap = sanitizeSnapshot({ ...lowerThirdBand, fxGap: 18.0 });
  assert.equal(
    computeConditionalFxBuyStatus(highGapSnap, {
      conditionalBuyEnabled: true,
      conditionalBuyQuotaUsdM: 500,
      conditionalBuyUnlimited: true,
    }).triggered,
    false
  );

  // Circuit breaker triggers bounded flash ROFEX contract registration on sharp FX jump
  const stressedSnap = sanitizeSnapshot({
    ...cfg.initialState,
    netReservesUsdM: 4500,
    fxGap: 35.0,
    credibility: 38,
  });
  const cbTurn = calculateBaseTurn(
    stressedSnap,
    {
      ...cfg.initialPolicy,
      policyRateTna: 30,
      activeRepoRateTna: 40,
      treasuryAssistance: true,
      fxInterventionUsdM: 0,
      rofexIntervention: 'none',
      fxCircuitBreakerEnabled: true,
      statement: '',
    },
    { ...cfg.initialShock, title: 'Shock Externo', fxGapPressure: 6.5 },
    defaultContext(cfg.trailingMonthlyInflations)
  );
  assert.equal(cbTurn.circuitBreakerTriggered, true);
  assert.ok(
    cbTurn.nextRofexContracts.some((c) => c.id.startsWith('rofex-cb-')),
    'Circuit Breaker must record bounded flash ROFEX futures contract'
  );
});

test('Etapa 2 · BCRA Real Solvency structurally impacts monthly Credibility in calculateBaseTurn', () => {
  const cfg = SCENARIOS['estabilizacion-fragil'];
  const solventSnap = sanitizeSnapshot({
    ...cfg.initialState,
    netReservesUsdM: 28000,
    letrasIntransferiblesUsdM: 4000,
    monetaryBaseTrn: 10,
    remuneratedLiabilitiesTrn: 6,
    officialFx: 1000,
    credibility: 50,
  });
  const insolventSnap = sanitizeSnapshot({
    ...cfg.initialState,
    netReservesUsdM: -3500,
    letrasIntransferiblesUsdM: 32000,
    boprealLiabilityUsdM: 12000,
    monetaryBaseTrn: 26,
    remuneratedLiabilitiesTrn: 36,
    officialFx: 900,
    credibility: 50,
  });

  const neutralPolicy: PolicyDecision = {
    ...cfg.initialPolicy,
    treasuryAssistance: false,
    fxInterventionUsdM: 0,
    statement: '',
  };

  const solventTurn = calculateBaseTurn(
    solventSnap,
    neutralPolicy,
    cfg.initialShock,
    defaultContext(cfg.trailingMonthlyInflations)
  );
  const insolventTurn = calculateBaseTurn(
    insolventSnap,
    neutralPolicy,
    cfg.initialShock,
    defaultContext(cfg.trailingMonthlyInflations)
  );

  assert.ok(
    (solventTurn.nextBaseSnapshot.realSolvency?.solvencyRatioPct ?? 0) >= 65,
    `Solvent BCRA expected >=65% solvency ratio, got ${solventTurn.nextBaseSnapshot.realSolvency?.solvencyRatioPct}`
  );
  assert.ok(
    (insolventTurn.nextBaseSnapshot.realSolvency?.solvencyRatioPct ?? 100) < 15,
    `Insolvent BCRA expected <15% solvency ratio, got ${insolventTurn.nextBaseSnapshot.realSolvency?.solvencyRatioPct}`
  );
  assert.ok(
    solventTurn.nextBaseSnapshot.credibility > insolventTurn.nextBaseSnapshot.credibility,
    'High real solvency must structurally outperform acute insolvency on BCRA credibility'
  );
});

test('Etapa 3 · Domingo Cavallo, Minister x President Synergy, and Real Argentine Blocs in Month 24 Elections', () => {
  const baseCfg = generateScenarioByDifficulty('equilibrio-fragil', { seed: 303030 });
  const cavalloSnap = applyEconomyMinisterToSnapshot(baseCfg.initialState, 'domingo-cavallo');
  assert.equal(cavalloSnap.minister?.id, 'domingo-cavallo');
  assert.equal(cavalloSnap.minister?.name, 'Domingo Cavallo');
  assert.equal(cavalloSnap.minister?.profile, 'orthodox-fiscal');
  assert.equal(cavalloSnap.minister?.partyAffiliation, 'pro');

  // Synergy & tension pairings between Economy Minister and BCRA President archetype
  const hawkCavallo = evaluateMinisterPresidentSynergy(cavalloSnap.minister, 'monetary-hawk');
  assert.equal(hawkCavallo.tone, 'synergy');
  assert.equal(hawkCavallo.monthlyMinistryDelta, 1);

  const devCavallo = evaluateMinisterPresidentSynergy(cavalloSnap.minister, 'developmentalist');
  assert.equal(devCavallo.tone, 'tension');
  assert.equal(devCavallo.monthlyMinistryDelta, -1);

  const massaSnap = applyEconomyMinisterToSnapshot(baseCfg.initialState, 'sergio-massa');
  const devMassa = evaluateMinisterPresidentSynergy(massaSnap.minister, 'developmentalist');
  assert.equal(devMassa.tone, 'synergy');
  assert.equal(devMassa.monthlyMinistryDelta, 1);

  const hawkMassa = evaluateMinisterPresidentSynergy(massaSnap.minister, 'monetary-hawk');
  assert.equal(hawkMassa.tone, 'tension');
  assert.equal(hawkMassa.monthlyMinistryDelta, -1);

  // Month 24 Legislative Election explicitly reflects real Argentine political blocs & minister
  const caputoSnap = applyEconomyMinisterToSnapshot(baseCfg.initialState, 'luis-caputo');
  const winOutcome = evaluateElectionOutcome(
    {
      month: 24,
      dateLabel: 'Dic 2028',
      monthlyInflation: 2.1,
      activityIndex: 99,
      fxGap: 14,
      officialDevalPct: 2.0,
    },
    'legislative',
    { minister: caputoSnap.minister, congress: caputoSnap.congress }
  );
  assert.equal(winOutcome.won, true);
  assert.ok(winOutcome.headline.includes('La Libertad Avanza'));
  assert.ok(winOutcome.summary.includes('Luis Caputo'));
  assert.ok(winOutcome.summary.includes('Unión por la Patria'));
  assert.ok(winOutcome.summary.includes('UCR / Bloque Federal'));
});

test('Etapa 3 · China PBOC Swap Expansion (+USD 2.000M RMB, IMF Sensitivity) and Clean Repayment Reset', () => {
  const cfg = SCENARIOS['estabilizacion-fragil'];
  const snap = sanitizeSnapshot({
    ...cfg.initialState,
    credibility: 65,
    activeSwapsUsdM: 1500,
  });
  const imfAgreement = createLiquidityAgreement('imf-facility', 1, snap.netReservesUsdM, 0, 'monetary-hawk');
  const initialImfTarget = imfAgreement.targetNetReservesUsdM ?? 0;

  // Activate base RMB tranche (+USD 3.500M)
  const act = toggleChinaSwapFreeUse(snap, 'activate', imfAgreement);
  assert.equal(act.executed, true);
  assert.equal(act.updatedSnapshot.chinaSwapFreeUse?.notionalUsdM, 3500);
  assert.equal(act.updatedSnapshot.chinaSwapFreeUse?.monthlyImportShieldUsdM, 420);
  assert.equal(act.updatedAgreement?.targetNetReservesUsdM, initialImfTarget + 250);

  // Expand tranche #1 (+USD 2.000M Gross, +USD 150M/mes import shield, +USD 300M IMF target)
  const exp1 = toggleChinaSwapFreeUse(act.updatedSnapshot, 'expand', act.updatedAgreement);
  assert.equal(exp1.executed, true);
  assert.equal(exp1.updatedSnapshot.chinaSwapFreeUse?.notionalUsdM, 5500);
  assert.equal(exp1.updatedSnapshot.chinaSwapFreeUse?.monthlyImportShieldUsdM, 570);
  assert.equal(exp1.updatedSnapshot.chinaSwapFreeUse?.expandedTranches, 1);
  assert.equal(exp1.updatedSnapshot.activeSwapsUsdM, 1500 + 3500 + 2000);
  assert.equal(exp1.updatedAgreement?.targetNetReservesUsdM, initialImfTarget + 250 + 300);

  // Expand tranche #2 (reaches 2/2 max)
  const exp2 = toggleChinaSwapFreeUse(exp1.updatedSnapshot, 'expand', exp1.updatedAgreement);
  assert.equal(exp2.executed, true);
  assert.equal(exp2.updatedSnapshot.chinaSwapFreeUse?.notionalUsdM, 7500);
  assert.equal(exp2.updatedSnapshot.chinaSwapFreeUse?.expandedTranches, 2);

  // Third expansion is capped cleanly
  const exp3 = toggleChinaSwapFreeUse(exp2.updatedSnapshot, 'expand', exp2.updatedAgreement);
  assert.equal(exp3.executed, false);

  // Repaying clears full expanded notional and resets baseline cleanly
  const repaid = toggleChinaSwapFreeUse(exp2.updatedSnapshot, 'repay', exp2.updatedAgreement);
  assert.equal(repaid.executed, true);
  assert.equal(repaid.updatedSnapshot.activeSwapsUsdM, 1500);
  assert.equal(repaid.updatedSnapshot.chinaSwapFreeUse?.active, false);
  assert.equal(repaid.updatedSnapshot.chinaSwapFreeUse?.notionalUsdM, 3500);
  assert.equal(repaid.updatedSnapshot.chinaSwapFreeUse?.expandedTranches, 0);
});

test('Etapa 3 · Wall Street/London Roadshow Speech Tones (Voluntary Credit) & IMF Waiver 2-Turn Corrective Measures', () => {
  const cfg = SCENARIOS['estabilizacion-fragil'];
  const strongSnap = sanitizeSnapshot({
    ...cfg.initialState,
    fxGap: 18,
    netReservesUsdM: 3200,
    remInflation3m: 2.5,
    activityIndex: 98,
    credibility: 70,
  });
  const strongPolicy: PolicyDecision = {
    ...cfg.initialPolicy,
    policyRateTna: 72,
    treasuryAssistance: false,
    statement: '',
  };

  // Orthodox speech backed by strong fundamentals achieves stronger compression (-215 pb) & reopens voluntary credit
  const orthodoxRes = executeInvestorRoadshow(strongSnap, strongPolicy, 'orthodox-hawk');
  assert.equal(orthodoxRes.executed, true);
  assert.equal(orthodoxRes.tone, 'positive');
  assert.equal(orthodoxRes.updatedSnapshot.investorRoadshow?.lastSpeechTone, 'orthodox-hawk');
  assert.equal(orthodoxRes.updatedSnapshot.investorRoadshow?.voluntaryCreditReopened, true);
  assert.equal(orthodoxRes.updatedSnapshot.investorRoadshow?.ratingScoreBonusPts, 8);
  assert.ok(orthodoxRes.notice.includes('crédito externo voluntario'));

  // Orthodox speech with monetary printing triggers harsher Boomerang (+145 pb) and closes voluntary credit
  const boomRes = executeInvestorRoadshow(
    strongSnap,
    { ...strongPolicy, treasuryAssistance: true },
    'orthodox-hawk'
  );
  assert.equal(boomRes.executed, true);
  assert.equal(boomRes.tone, 'negative');
  assert.equal(boomRes.updatedSnapshot.investorRoadshow?.voluntaryCreditReopened, false);
  assert.ok(
    (boomRes.updatedSnapshot.capitalMarkets?.countryRiskBps ?? 0) >=
      (strongSnap.capitalMarkets?.countryRiskBps ?? 0) + 145
  );

  // IMF Waiver with concrete 2-turn corrective measure ('raise-encajes')
  assert.ok(IMF_CORRECTIVE_MEASURE_SPECS['accelerate-crawling']);
  assert.ok(IMF_CORRECTIVE_MEASURE_SPECS['raise-encajes']);
  assert.ok(IMF_CORRECTIVE_MEASURE_SPECS['cap-futures']);

  const agreement = createLiquidityAgreement('imf-facility', 1, 1000, 0, 'monetary-hawk');
  const auditEvent = {
    month: 3,
    dateLabel: 'Feb 2027',
    agreementId: agreement.id,
    agreementName: agreement.name,
    scheduledDisbursementUsdM: 1500,
    waiverDisbursementUsdM: 1050,
    advanceDisbursementUsdM: 1875,
    correctiveHorizonMonths: 2,
    waiversUsed: 0,
    maxWaivers: MAX_IMF_WAIVERS,
    reservesTargetUsdM: 1800,
    actualReservesUsdM: 1200,
    reservesMet: false,
    zeroEmissionMet: true,
    realRateTargetRequired: false,
    realRateMet: true,
    missedReasons: ['Meta de reservas netas incumplida.'],
  };

  const waiverRes = applyImfAuditDecision(
    strongSnap,
    agreement,
    auditEvent,
    'request-waiver',
    'raise-encajes'
  );
  assert.equal(waiverRes.waiverGranted, true);
  assert.equal(waiverRes.nextAgreement?.correctiveMeasure, 'raise-encajes');
  assert.equal(waiverRes.nextAgreement?.correctivePlanTurnsRemaining, 2);

  // Violating 'raise-encajes' (reserveRequirementPct = 20 < 35) even with positive real rate & 0 printing fails corrective compliance
  const breachTurn = calculateBaseTurn(
    waiverRes.updatedSnapshot,
    { ...strongPolicy, reserveRequirementPct: 20 },
    cfg.initialShock,
    {
      ...defaultContext(cfg.trailingMonthlyInflations),
      activeAgreement: waiverRes.nextAgreement,
      imfWaiversUsed: 1,
    }
  );
  assert.ok(breachTurn.agreementEvent?.includes('encajes ≥ 35%'));
  assert.equal(breachTurn.nextActiveAgreement?.correctivePlanTurnsRemaining, 2);

  // Complying with 'raise-encajes' (reserveRequirementPct = 38 >= 35) decrements remaining turns to 1
  const compliantTurn = calculateBaseTurn(
    waiverRes.updatedSnapshot,
    { ...strongPolicy, reserveRequirementPct: 38 },
    cfg.initialShock,
    {
      ...defaultContext(cfg.trailingMonthlyInflations),
      activeAgreement: waiverRes.nextAgreement,
      imfWaiversUsed: 1,
    }
  );
  assert.equal(compliantTurn.nextActiveAgreement?.correctivePlanTurnsRemaining, 1);
});

test('Etapa 4 · Modo Ejecutivo: Directorio Técnico calibra controles quirúrgicos sin alterar palancas principales', () => {
  const cfg = getScenarioConfigById('herencia-critica');
  const stressSnap = sanitizeSnapshot({
    ...cfg.initialState,
    monthlyInflation: 9.5,
    fxGap: 52,
    netReservesUsdM: -2500,
    activityIndex: 92,
    credibility: 34,
    treasuryDeficitTrn: 0.9,
    maturityWall: {
      bucketsTrn: [25, 10, 5, 4, 3, 3], // 50% in M+1
      indexedLongTermDebtTrn: 0,
      indexedType: null,
      lastSwapMonth: null,
    },
  });
  const basePolicy: PolicyDecision = {
    ...cfg.initialPolicy,
    policyRateTna: 115,
    activeRepoRateTna: 125,
    crawlingPegRatePct: 3.5,
    sterilizationPct: 85,
    fxInterventionUsdM: -200,
    treasuryAssistance: false,
    statement: '',
  };

  const executiveStress = applyExecutiveTechnicalBoardPolicy(basePolicy, stressSnap);
  assert.equal(executiveStress.policyRateTna, 115);
  assert.equal(executiveStress.crawlingPegRatePct, 3.5);
  assert.equal(executiveStress.sterilizationPct, 85);
  assert.equal(executiveStress.fxInterventionUsdM, -200);
  assert.equal(executiveStress.pgnmLimitPct, 10);
  assert.equal(executiveStress.fxCircuitBreakerEnabled, true);
  assert.equal(executiveStress.conditionalBuyEnabled, false);
  assert.equal(executiveStress.term90DayBonusPct, 5);
  assert.equal(executiveStress.productiveCreditQuotaPct, 5);
  assert.equal(executiveStress.sterilizationStrategy, 'absorb-quantity');
  assert.equal(executiveStress.exportBlendScheme, '80-20');

  const calmSnap = sanitizeSnapshot({
    ...cfg.initialState,
    monthlyInflation: 2.2,
    fxGap: 8,
    netReservesUsdM: 2200,
    activityIndex: 101,
    credibility: 68,
    treasuryDeficitTrn: -0.4,
    maturityWall: {
      bucketsTrn: [8, 8, 8, 8, 8, 8], // 16.7% uniform
      indexedLongTermDebtTrn: 0,
      indexedType: null,
      lastSwapMonth: null,
    },
  });
  const executiveCalm = applyExecutiveTechnicalBoardPolicy(basePolicy, calmSnap);
  assert.equal(executiveCalm.pgnmLimitPct, 20);
  assert.equal(executiveCalm.fxCircuitBreakerEnabled, false);
  assert.equal(executiveCalm.conditionalBuyEnabled, true);
  assert.equal(executiveCalm.term90DayBonusPct, 0);
  assert.equal(executiveCalm.sterilizationStrategy, 'fix-rate');
  assert.equal(executiveCalm.exportBlendScheme, '100-0');
});

test('Etapa 4 · Semáforo de Riesgo Preventivo: detecta inconsistencias críticas y valida consistencia verde', () => {
  const cfg = getScenarioConfigById('herencia-critica');
  const current = sanitizeSnapshot({
    ...cfg.initialState,
    monthlyInflation: 6.5,
    remInflation3m: 7.0,
    fxGap: 38,
    netReservesUsdM: 1200,
    itcrm: 92,
    credibility: 52,
    remuneratedLiabilitiesTrn: 30,
    maturityWall: {
      bucketsTrn: [6, 6, 6, 6, 3, 3], // 20% max
      indexedLongTermDebtTrn: 0,
      indexedType: null,
      lastSwapMonth: null,
    },
  });

  // Case 1: Strongly negative real rate + open FX gap + projected ITCRM < 76 -> red alert
  const riskyProjected = sanitizeSnapshot({ ...current, itcrm: 74.5, netReservesUsdM: 800 });
  const riskyPolicy: PolicyDecision = {
    ...cfg.initialPolicy,
    policyRateTna: 30, // TEM ~2.5% vs REM 7.0% => -4.5 pp
    treasuryAssistance: true,
    statement: '',
  };
  const redSemaphore = evaluatePreventiveRiskSemaphore(current, riskyProjected, riskyPolicy, 30);
  assert.equal(redSemaphore.level, 'red');
  assert.equal(redSemaphore.label, 'Riesgo Alto');
  assert.ok(redSemaphore.warnings.length >= 2);

  // Case 2: Single non-critical warning (concentrated maturity wall only) -> amber
  const wallCurrent = sanitizeSnapshot({
    ...current,
    remInflation3m: 4.0,
    monthlyInflation: 3.5,
    fxGap: 14,
    maturityWall: {
      bucketsTrn: [15, 5, 4, 2, 2, 2], // 50% in M+1
      indexedLongTermDebtTrn: 0,
      indexedType: null,
      lastSwapMonth: null,
    },
  });
  const healthyProjected = sanitizeSnapshot({ ...wallCurrent, itcrm: 98, netReservesUsdM: 1450 });
  const wallPolicy: PolicyDecision = {
    ...cfg.initialPolicy,
    policyRateTna: 65,
    term90DayBonusPct: 0,
    treasuryAssistance: false,
    statement: '',
  };
  const amberSemaphore = evaluatePreventiveRiskSemaphore(wallCurrent, healthyProjected, wallPolicy, 65);
  assert.equal(amberSemaphore.level, 'amber');
  assert.equal(amberSemaphore.label, 'Precaución');
  assert.equal(amberSemaphore.warnings.length, 1);

  // Case 3: Consistent policy -> green
  const greenSemaphore = evaluatePreventiveRiskSemaphore(
    wallCurrent,
    healthyProjected,
    { ...wallPolicy, term90DayBonusPct: 5 },
    65
  );
  assert.equal(greenSemaphore.level, 'green');
  assert.equal(greenSemaphore.label, 'Consistente');
  assert.equal(greenSemaphore.warnings.length, 0);
});

test('Etapa 4 · Rasgo Dinámico Saneador Patrimonial (balance-cleaner): 4 rasgos en árbol, Nv.I a 3t, Nv.II a 6t y bonos', () => {
  let tree = createInitialPresidentTraitTree();
  assert.equal(tree.traits.length, 4);
  assert.ok(tree.traits.some((t) => t.id === 'balance-cleaner' && t.name === 'Saneador Patrimonial'));

  for (let i = 0; i < 3; i++) {
    tree = evolvePresidentTraitTree(tree, {
      realRatePositive: false,
      treasuryAssistance: false,
      activityIndex: 95,
      productiveCreditQuotaPct: 0,
      isUnifiedFloat: false,
      fxGap: 30,
      reservesDeltaUsdM: -100,
      realSolvencyRatioPct: 52,
      balanceImproved: true,
    });
  }
  const lv1 = tree.traits.find((t) => t.id === 'balance-cleaner');
  assert.equal(lv1?.level, 1);
  assert.equal(tree.dominantTraitId, 'balance-cleaner');
  const modsLv1 = getActiveTraitModifiers(tree);
  assert.equal(modsLv1.credibilityBonusPts, 1);
  assert.equal(modsLv1.auctionPremiumDiscountPct, 0.1);

  for (let i = 0; i < 3; i++) {
    tree = evolvePresidentTraitTree(tree, {
      realRatePositive: false,
      treasuryAssistance: false,
      activityIndex: 95,
      productiveCreditQuotaPct: 0,
      isUnifiedFloat: false,
      fxGap: 30,
      reservesDeltaUsdM: -100,
      realSolvencyRatioPct: 60,
      balanceImproved: true,
    });
  }
  const lv2 = tree.traits.find((t) => t.id === 'balance-cleaner');
  assert.equal(lv2?.level, 2);
  const modsLv2 = getActiveTraitModifiers(tree);
  assert.equal(modsLv2.credibilityBonusPts, 2);
  assert.equal(modsLv2.auctionPremiumDiscountPct, 0.2);
  assert.equal(modsLv2.remReliefPp, 0.35);
});

test('Etapa 5 · Canasta Regional Ponderada (USD/BRL/EUR-CNY) amortigua shock de devaluación de Brasil sobre ITCRM', () => {
  const cfg = SCENARIOS['estabilizacion-fragil'];
  const brazilSwan = createBlackSwanEvent('brazil-devaluation', 12);
  const baseWithBrazilShock = sanitizeSnapshot({
    ...cfg.initialState,
    month: 12,
    itcrm: 98,
    globalContext: {
      ...cfg.initialState.globalContext,
      activeBlackSwan: brazilSwan,
    },
  });

  const inflationTargetingSnap = sanitizeSnapshot({
    ...baseWithBrazilShock,
    nominalAnchor: createInitialNominalAnchorState('inflation-targeting', baseWithBrazilShock),
  });
  const regionalBasketSnap = sanitizeSnapshot({
    ...baseWithBrazilShock,
    nominalAnchor: createInitialNominalAnchorState('regional-basket', baseWithBrazilShock),
  });

  const policy: PolicyDecision = {
    ...cfg.initialPolicy,
    statement: '',
  };

  const itTurn = calculateBaseTurn(
    inflationTargetingSnap,
    policy,
    cfg.initialShock,
    defaultContext(cfg.trailingMonthlyInflations)
  );
  const basketTurn = calculateBaseTurn(
    regionalBasketSnap,
    policy,
    cfg.initialShock,
    defaultContext(cfg.trailingMonthlyInflations)
  );

  assert.equal(basketTurn.nextBaseSnapshot.nominalAnchor?.regime, 'regional-basket');
  assert.ok(
    basketTurn.nextBaseSnapshot.itcrm > itTurn.nextBaseSnapshot.itcrm + 0.4,
    `Canasta Regional debe amortiguar la caída del ITCRM ante devaluación de Brasil (${basketTurn.nextBaseSnapshot.itcrm} vs ${itTurn.nextBaseSnapshot.itcrm})`
  );
});

test('Etapa 5 · Régimen Bimonetario: remonetización endógena del colchón en estabilidad vs corrida USD bajo shock con crédito a no exportadores', () => {
  const initialBimon = {
    currencyCompetitionEnabled: false,
    usdCreditNonExportersEnabled: false,
    mattressUsdInflowTotalUsdM: 0,
    lastMonthUsdFlowUsdM: 0,
    usdDepositRunExposurePct: 12,
    lastNotice: null,
  };

  // 1. Estabilidad (IPC bajo + Credibilidad alta) -> ingreso endógeno de USD del colchón sin emisión de pesos
  const stableRes = evaluateBimonetarismTurn(initialBimon, {
    currencyCompetitionEnabled: true,
    usdCreditNonExportersEnabled: false,
    monthlyInflation: 2.1,
    credibility: 74,
    netReservesDeltaUsdM: 350,
    fxGap: 8,
    activeBlackSwanId: null,
    bankRunActive: false,
  });
  assert.ok(
    stableRes.usdEncajeFlowUsdM > 150,
    `Estabilidad + competencia de monedas debe atraer USD del colchón (got ${stableRes.usdEncajeFlowUsdM})`
  );
  assert.ok(stableRes.netReservesFlowUsdM > 0);
  assert.ok(stableRes.activityDeltaPts > 0);

  // 2. Shock político / pérdida de reservas + crédito USD a no exportadores -> amplifica corrida de depósitos USD
  const stressNoNonExp = evaluateBimonetarismTurn(initialBimon, {
    currencyCompetitionEnabled: true,
    usdCreditNonExportersEnabled: false,
    monthlyInflation: 9.5,
    credibility: 30,
    netReservesDeltaUsdM: -1200,
    fxGap: 45,
    activeBlackSwanId: 'super-dollar-fed',
    bankRunActive: true,
  });
  const stressWithNonExp = evaluateBimonetarismTurn(initialBimon, {
    currencyCompetitionEnabled: true,
    usdCreditNonExportersEnabled: true,
    monthlyInflation: 9.5,
    credibility: 30,
    netReservesDeltaUsdM: -1200,
    fxGap: 45,
    activeBlackSwanId: 'super-dollar-fed',
    bankRunActive: true,
  });
  assert.ok(
    stressWithNonExp.usdEncajeFlowUsdM < stressNoNonExp.usdEncajeFlowUsdM,
    `Crédito USD a no exportadores bajo shock debe amplificar corrida de depósitos USD (${stressWithNonExp.usdEncajeFlowUsdM} vs ${stressNoNonExp.usdEncajeFlowUsdM})`
  );
  assert.ok(stressWithNonExp.fxGapDeltaPp > stressNoNonExp.fxGapDeltaPp);
  assert.ok(stressWithNonExp.banksDeltaPts < stressNoNonExp.banksDeltaPts);
});

test('Etapa 5 · Microestructura de Deuda (Curva CER vs Tasa Fija y Recompra Soberana bajo la par)', () => {
  const cfg = SCENARIOS['estabilizacion-fragil'];
  const baseSnap = sanitizeSnapshot({
    ...cfg.initialState,
    monthlyInflation: 4.5,
    remuneratedLiabilitiesTrn: 20,
    treasuryFxBufferUsdM: 900,
    netReservesUsdM: 4500,
    capitalMarkets: {
      ...cfg.initialState.capitalMarkets!,
      countryRiskBps: 1450,
      al30dParityUsd: 50,
    },
  });

  // 1. CER ahorra costo financiero cuando la inflación desacelera respecto al mes previo
  const disinflationCer = evaluateCerVsFixedTurn(75, 20, 4.5, 2.8, 4.2);
  assert.ok(
    disinflationCer.interestDeltaTrn < 0,
    `CER debe reducir costo financiero cuando desacelera el IPC (got interestDeltaTrn ${disinflationCer.interestDeltaTrn})`
  );
  assert.equal(disinflationCer.cerIndexationTrn, 0);

  // 2. CER indexa el stock de deuda hacia arriba si ocurre un rebote inflacionario
  const reboundCer = evaluateCerVsFixedTurn(75, 20, 4.5, 7.2, 4.2);
  assert.ok(
    reboundCer.cerIndexationTrn > 0,
    `CER debe indexar al alza el stock de deuda ante rebote del IPC (got indexation ${reboundCer.cerIndexationTrn})`
  );

  // 3. Recompra de Bonos Soberanos bajo la par retira nominal > efectivo gastado y comprime EMBI
  const buyback = executeSovereignBondBuyback(baseSnap, 300, 'treasury-surplus');
  assert.equal(buyback.executed, true);
  assert.ok(
    (buyback.updatedSnapshot.debtMicrostructure?.sovereignFaceValueRetiredUsdM ?? 0) > 380,
    `Recompra bajo la par con USD 300M debe rescatar más nominal que efectivo gastado (got ${buyback.updatedSnapshot.debtMicrostructure?.sovereignFaceValueRetiredUsdM})`
  );
  assert.ok(
    (buyback.updatedSnapshot.capitalMarkets?.countryRiskBps ?? 9999) <
      (baseSnap.capitalMarkets?.countryRiskBps ?? 0),
    'Recompra soberana debe comprimir el Riesgo País (EMBI)'
  );
  assert.equal(
    buyback.updatedSnapshot.treasuryFxBufferUsdM,
    600,
    'Recompra con superávit del Tesoro debe debitar del colchón USD sin tocar Reservas Netas'
  );
  assert.equal(buyback.updatedSnapshot.netReservesUsdM, baseSnap.netReservesUsdM);
});

test('Etapa 5 · Frente Sindical (Paritarias CGT/CTA) y Actualización Tarifaria (Congelar / Gradual / Sincerar)', () => {
  const prevUnion = {
    realWageIndex: 92,
    wageFrequency: 'bimonthly' as const,
    highInflationStreak: 2,
    wageInertiaPp: 0.35,
    utilityTariffPace: 'gradual' as const,
    tariffCostCoveragePct: 52,
    monthlySubsidyCostTrn: 0.55,
    unionTension: 55,
    lastNotice: null,
  };

  // 1. Inflación persistente >= 6% acorta paritarias a mensuales (+0.85 pp inercia)
  const freezeRes = evaluateUnionAndTariffsTurn(prevUnion, {
    utilityTariffPace: 'freeze',
    currentMonthlyInf: 9.2,
    projectedMonthlyInf: 9.0,
    activityIndex: 96,
  });
  assert.equal(freezeRes.nextState.wageFrequency, 'monthly');
  assert.equal(freezeRes.nextState.wageInertiaPp, 0.85);

  // 2. Trade-off Tarifario: Congelar baja IPC de corto plazo pero aumenta subsidios fiscales; Sincerar sube IPC/tensión pero recorta subsidios
  const sincRes = evaluateUnionAndTariffsTurn(prevUnion, {
    utilityTariffPace: 'sinceramiento',
    currentMonthlyInf: 9.2,
    projectedMonthlyInf: 9.0,
    activityIndex: 96,
  });
  assert.ok(
    freezeRes.tariffCpiDeltaPp < sincRes.tariffCpiDeltaPp,
    `Congelar tarifas debe dar menor impacto inmediato en IPC que Sincerar (${freezeRes.tariffCpiDeltaPp} vs ${sincRes.tariffCpiDeltaPp})`
  );
  assert.ok(
    freezeRes.fiscalSubsidyDeltaTrn > sincRes.fiscalSubsidyDeltaTrn,
    `Congelar debe aumentar subsidios (${freezeRes.fiscalSubsidyDeltaTrn}) frente a Sincerar (${sincRes.fiscalSubsidyDeltaTrn})`
  );
  assert.ok(
    sincRes.nextState.tariffCostCoveragePct > freezeRes.nextState.tariffCostCoveragePct,
    'Sincerar tarifas debe elevar la cobertura tarifaria'
  );
  assert.ok(
    sincRes.nextState.unionTension > freezeRes.nextState.unionTension,
    'Sincerar tarifas debe elevar más la tensión sindical que Congelar'
  );
});

test('Etapa 5 · Estrés Bancario (3 salidas), Operaciones con Oro del BCRA y compatibilidad Modo Ejecutivo', () => {
  const cfg = SCENARIOS['estabilizacion-fragil'];
  const stressedSnap = sanitizeSnapshot({
    ...cfg.initialState,
    month: 8,
    monetaryBaseTrn: 14.0,
    credibility: 60,
    netReservesUsdM: 4200,
    politicalTension: 35,
    pendingBankingStress: createBankingStressEvent(8, {
      realRateDiffPct: 7.2,
      al30dParityUsd: 38,
      banksHealth: 36,
    }),
  });

  // 1. Estrés bancario: 3 resoluciones con efectos diferenciados
  const resRediscounts = resolveBankingStressEvent(stressedSnap, 'rediscounts');
  assert.equal(resRediscounts.updatedSnapshot.pendingBankingStress, null);
  assert.ok(
    resRediscounts.updatedSnapshot.monetaryBaseTrn > stressedSnap.monetaryBaseTrn,
    'Asistencia por Redescuentos debe emitir Base Monetaria'
  );

  const resPrivate = resolveBankingStressEvent(stressedSnap, 'private-rescue');
  assert.equal(resPrivate.updatedSnapshot.pendingBankingStress, null);
  assert.equal(
    resPrivate.updatedSnapshot.monetaryBaseTrn,
    stressedSnap.monetaryBaseTrn,
    'Rescate privado ADEBA/ABA no debe emitir Base Monetaria'
  );
  assert.ok(resPrivate.updatedSnapshot.credibility >= stressedSnap.credibility);

  const resIntervention = resolveBankingStressEvent(stressedSnap, 'bank-intervention');
  assert.equal(resIntervention.updatedSnapshot.pendingBankingStress, null);
  assert.ok(
    (resIntervention.updatedSnapshot.usdDepositEncajesUsdM ?? 0) <
      (stressedSnap.usdDepositEncajesUsdM ?? 0),
    'Intervención de la entidad debe disparar retiro preventivo de depósitos USD'
  );

  // 2. Operaciones con Oro del BCRA: Envío al BIS, Repo (+850M Netas + tensión política), Repatriación
  const goldBis = executeGoldOperation(stressedSnap, 'send-bis-yield');
  assert.equal(goldBis.executed, true);
  assert.equal(goldBis.updatedSnapshot.goldOperations?.goldAbroadUsdM, 1000);
  assert.ok((goldBis.updatedSnapshot.goldOperations?.monthlyYieldUsdM ?? 0) > 0);

  const goldRepo = executeGoldOperation(goldBis.updatedSnapshot, 'gold-repo-usd');
  assert.equal(goldRepo.executed, true);
  assert.equal(
    goldRepo.updatedSnapshot.netReservesUsdM,
    goldBis.updatedSnapshot.netReservesUsdM + 850,
    'Repo de Oro debe acreditar +USD 850M de liquidez inmediata en Reservas Netas'
  );
  assert.ok(
    (goldRepo.updatedSnapshot.politicalTension ?? 0) > (goldBis.updatedSnapshot.politicalTension ?? 0),
    'Repo de Oro debe elevar la tensión política por filtraciones'
  );

  const goldRepat = executeGoldOperation(goldRepo.updatedSnapshot, 'repatriate-gold');
  assert.equal(goldRepat.executed, true);
  assert.equal(goldRepat.updatedSnapshot.goldOperations?.goldPledgedRepoUsdM, 0);

  // 3. Sandbox manual shock 'banking-stress' inyecta evento modal inmediatamente
  const sandboxInjected = applySandboxManualShock(cfg.initialState, 'banking-stress', []);
  assert.ok(sandboxInjected.updatedSnapshot.pendingBankingStress !== null);

  // 4. Modo Ejecutivo auto-gestiona CER y crédito USD a no exportadores preservando competencia de monedas y tarifas
  const execPolicy = applyExecutiveTechnicalBoardPolicy(
    {
      ...cfg.initialPolicy,
      currencyCompetitionEnabled: true,
      usdCreditNonExportersEnabled: true,
      cerIssuanceSharePct: 100,
      utilityTariffPace: 'sinceramiento',
      statement: '',
    },
    sanitizeSnapshot({
      ...cfg.initialState,
      monthlyInflation: 9.0,
      remInflation3m: 11.0,
      netReservesUsdM: -1500,
    })
  );
  assert.equal(execPolicy.currencyCompetitionEnabled, true, 'Modo Ejecutivo preserva Competencia de Monedas');
  assert.equal(execPolicy.utilityTariffPace, 'sinceramiento', 'Modo Ejecutivo preserva Actualización Tarifaria');
  assert.equal(execPolicy.usdCreditNonExportersEnabled, false, 'Modo Ejecutivo apaga crédito USD a no exportadores con reservas negativas');
  assert.equal(execPolicy.cerIssuanceSharePct, 0, 'Modo Ejecutivo reduce CER a 0% ante rebote esperado de inflación');
});
