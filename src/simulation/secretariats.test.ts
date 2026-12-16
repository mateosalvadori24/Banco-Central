import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createDefaultEconomyMinisterPolicy,
  createInitialMinisterModeState,
  evaluateEconomyMinisterTurn,
  MINISTER_SPEECH_TONE_LIST,
  normalizeEconomyMinisterPolicy,
} from '../engine/aiCounterpart';
import {
  computeAuctionLiveMetrics,
  computeMinisterCrossImpactPreview,
  computeRegionalFiscalBoard,
  computeTaxMatrixEffects,
  computeWeightedRetentionsPct,
  executeDualBondVoluntarySwap,
  executeVoluntaryCurveExtensionSwap,
  launchAssetRegularizationBlanqueo,
  normalizeMinisterAdvancedState,
  settleCammesaFloatingDebt,
  signBilateralTradeAgreement,
  signRegionalFiscalPact,
  toggleCustomsAudit,
} from '../engine/etapa10MinisterEngine';
import {
  BCRA_FOCUS_ORDER,
  calculateBaseTurn,
  createInitialPresidentTraitTree,
  evolveMinisterTraitTree,
  FISCAL_PROGRAM_META,
  FISCAL_PROGRAM_ORDER,
  generateScenarioByDifficulty,
  MINISTER_FOCUS_ORDER,
  PROBLEM_FOCUS_META,
  REAL_BCRA_GOVERNOR_LIST,
  REAL_MINISTER_LIST,
  sanitizeSnapshot,
} from '../engine/macroEngine';
import { generateLocalMarketEvaluation } from './liveAnalysis';
import {
  BCRA_SHORT_CHALLENGE_LIST,
  MINISTER_SHORT_CHALLENGE_LIST,
  SCENARIOS,
  SHORT_CHALLENGE_LIST,
} from './scenarios';
import type { MacroSnapshot, PolicyDecision } from './types';

function makeMinisterSession() {
  const cfg = SCENARIOS['estabilizacion-fragil'];
  const initialSnapshot = sanitizeSnapshot({
    ...cfg.initialState,
    playerRole: 'economy-minister',
    ministerModeState: createInitialMinisterModeState('gradualista-coordinado', cfg.initialState),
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

test('Secretaría de Hacienda (ARCA) — Matriz de 8 impuestos, 5 retenciones (incl. Carnes/Lácteos), Laffer, Blanqueo y Aduana', () => {
  const { initialSnapshot, initialPolicy } = makeMinisterSession();

  // 5-complex retentions include meatDairyPct
  const retWithMeat = normalizeEconomyMinisterPolicy({
    differentiatedRetentions: {
      soyPct: 26,
      cerealsPct: 12,
      meatDairyPct: 0,
      regionalEconomiesPct: 0,
      energyMiningPct: 5,
    },
  });
  assert.equal(retWithMeat.differentiatedRetentions?.meatDairyPct, 0);
  assert.ok(computeWeightedRetentionsPct(retWithMeat.differentiatedRetentions!) < 20);

  // Default policy produces zero Laffer erosion & zero tax matrix delta
  const defaultFx = computeTaxMatrixEffects(
    initialSnapshot,
    createDefaultEconomyMinisterPolicy(),
    38.5
  );
  assert.equal(defaultFx.lafferErosionTrn, 0);
  assert.equal(defaultFx.grossRevenueDeltaTrn, 0);

  // Over-taxing pushes effective pressure above 106 -> triggers Laffer erosion & rises informality
  const heavyTaxPolicy = normalizeEconomyMinisterPolicy({
    domesticTaxPressurePct: 124,
    taxMatrix: {
      ivaGeneralPct: 24,
      ivaCanastaBasicaPct: 21,
      ivaRebateMode: 'none',
      gananciasSalariosMode: 'progresivo-ampliado',
      gananciasSociedadesPct: 38,
      chequeTaxPct: 1.5,
      bienesPersonalesPct: 2.25,
      combustiblesTaxPct: 130,
      impuestoPaisPct: 17.5,
      tasaEstadisticaPct: 3,
      patronalesPct: 27,
    },
  });
  const heavyFx = computeTaxMatrixEffects(initialSnapshot, heavyTaxPolicy, 38.5);
  assert.ok(heavyFx.effectivePressureIdx > 106);
  assert.ok(heavyFx.lafferErosionTrn > 0);
  assert.ok(heavyFx.informalityDeltaPct > 0);

  // Blanqueo + Auditoría Aduanera
  const blanqueoRes = launchAssetRegularizationBlanqueo(initialSnapshot);
  assert.equal(blanqueoRes.executed, true);
  assert.ok(blanqueoRes.updatedSnapshot.netReservesUsdM > initialSnapshot.netReservesUsdM);
  assert.ok(
    (blanqueoRes.updatedSnapshot.treasuryAccountBalanceTrn ?? 0) >
      (initialSnapshot.treasuryAccountBalanceTrn ?? 0)
  );

  const auditRes = toggleCustomsAudit(blanqueoRes.updatedSnapshot);
  assert.equal(auditRes.executed, true);
  assert.equal(
    normalizeMinisterAdvancedState(auditRes.updatedSnapshot.ministerModeState?.advanced)
      .customsAuditActive,
    true
  );

  // Evaluate turn with heavy tax raises persisted informalityPct
  const heavyTurn = evaluateEconomyMinisterTurn(
    initialSnapshot,
    heavyTaxPolicy,
    initialSnapshot.policyRateTna,
    initialSnapshot.monthlyInflation,
    initialSnapshot.fxGap,
    initialSnapshot.activityIndex
  );
  assert.ok((heavyTurn.nextMinisterModeState.advanced?.informalityPct ?? 38.5) > 38.5);
});

test('Secretaría de Finanzas — Licitaciones multi-instrumento, Curva 24M y Canje de Extensión', () => {
  const { initialSnapshot, initialPolicy } = makeMinisterSession();
  const mp = normalizeEconomyMinisterPolicy({
    ...initialPolicy.ministerPolicy,
    lecapSharePct: 50,
    boncerSharePct: 30,
    dollarLinkedSharePct: 20,
    auctionCutOffSpreadPp: 2.5,
  });

  const metrics = computeAuctionLiveMetrics(initialSnapshot, mp);
  assert.ok(metrics.cutOffTnaPct > initialSnapshot.policyRateTna);
  assert.ok(metrics.cutOffTemPct > 0);
  assert.ok(metrics.futureFinancialCostPctGdp > 0);

  const advBefore = normalizeMinisterAdvancedState(initialSnapshot.ministerModeState?.advanced);
  assert.equal(advBefore.sovereignMaturity24M?.length, 24);
  const nearBefore = advBefore
    .sovereignMaturity24M!.filter((b) => b.monthOffset <= 6)
    .reduce((acc, b) => acc + b.fixedTrn + b.cerTrn, 0);

  // Execute curve extension swap -> reduces near-term wall & improves country risk
  const extRes = executeVoluntaryCurveExtensionSwap(initialSnapshot);
  assert.equal(extRes.executed, true);
  const advAfterExt = normalizeMinisterAdvancedState(
    extRes.updatedSnapshot.ministerModeState?.advanced
  );
  const nearAfter = advAfterExt
    .sovereignMaturity24M!.filter((b) => b.monthOffset <= 6)
    .reduce((acc, b) => acc + b.fixedTrn + b.cerTrn, 0);
  assert.ok(nearAfter < nearBefore);
  assert.ok(
    (extRes.updatedSnapshot.capitalMarkets?.countryRiskBps ?? 1200) <
      (initialSnapshot.capitalMarkets?.countryRiskBps ?? 1200)
  );

  // Dual swap also reduces near-term M+1..M+4 fixed/cer into fxDual
  const dualRes = executeDualBondVoluntarySwap(extRes.updatedSnapshot);
  assert.equal(dualRes.executed, true);
  assert.ok(
    normalizeMinisterAdvancedState(dualRes.updatedSnapshot.ministerModeState?.advanced)
      .dualBondExposurePct > 0
  );
});

test('Secretaría de Energía — Segmentación N1/N2/N3/Ind., Deuda CAMMESA, Cortes y Regularización', () => {
  const { initialSnapshot } = makeMinisterSession();

  // Freezing tariffs without subsidy transfers builds CAMMESA floating debt & blackout risk
  const frozenTariffPolicy = normalizeEconomyMinisterPolicy({
    economicSubsidiesPct: 65,
    tariffSegments: { n1Pct: 45, n2Pct: 18, n3Pct: 30, industryPct: 45 },
  });
  const advBefore = normalizeMinisterAdvancedState(initialSnapshot.ministerModeState?.advanced);
  const turnFrozen = evaluateEconomyMinisterTurn(
    initialSnapshot,
    frozenTariffPolicy,
    initialSnapshot.policyRateTna,
    initialSnapshot.monthlyInflation,
    initialSnapshot.fxGap,
    initialSnapshot.activityIndex
  );
  const advFrozen = normalizeMinisterAdvancedState(turnFrozen.nextMinisterModeState.advanced);
  assert.ok((advFrozen.cammesaFloatingDebtTrn ?? 0) > (advBefore.cammesaFloatingDebtTrn ?? 0));
  assert.ok((advFrozen.seasonalBlackoutRiskPct ?? 0) >= (advBefore.seasonalBlackoutRiskPct ?? 0));

  // Settle CAMMESA debt via cash
  const snapshotWithDebt: MacroSnapshot = {
    ...initialSnapshot,
    treasuryAccountBalanceTrn: 1.5,
    ministerModeState: turnFrozen.nextMinisterModeState,
  };
  const cashSettle = settleCammesaFloatingDebt(snapshotWithDebt, 'cash');
  assert.equal(cashSettle.executed, true);
  const advSettled = normalizeMinisterAdvancedState(
    cashSettle.updatedSnapshot.ministerModeState?.advanced
  );
  assert.ok(
    (advSettled.cammesaFloatingDebtTrn ?? 99) < (advFrozen.cammesaFloatingDebtTrn ?? 0)
  );
  assert.ok(
    (advSettled.vacaMuertaConfidencePct ?? 0) > (advFrozen.vacaMuertaConfidencePct ?? 0)
  );
});

test('Comercio, Industria y Trabajo/ANSES — Competencia, Crédito Productivo, Movilidad Jubilatoria y SMVM', () => {
  const { initialSnapshot } = makeMinisterSession();

  // Apertura disciplinadora + crédito pyme vs acuerdos + paritaria libre + bonos minima
  const tradePolicy = normalizeEconomyMinisterPolicy({
    competitionPolicyMode: 'apertura-disciplinadora',
    productiveCreditLineMode: 'pyme-bonificada',
    pensionMobilityFormula: 'recaudacion-salarios',
    smvmUpdateMode: 'prudente',
    wageBargainingMode: 'techo-paritario',
  });
  const evalA = evaluateEconomyMinisterTurn(
    initialSnapshot,
    tradePolicy,
    initialSnapshot.policyRateTna,
    initialSnapshot.monthlyInflation,
    initialSnapshot.fxGap,
    initialSnapshot.activityIndex
  );

  const proLaborPolicy = normalizeEconomyMinisterPolicy({
    competitionPolicyMode: 'libre-competencia',
    productiveCreditLineMode: 'inactiva',
    pensionMobilityFormula: 'bonos-minima',
    smvmUpdateMode: 'recuperacion',
    wageBargainingMode: 'paritaria-libre',
  });
  const evalB = evaluateEconomyMinisterTurn(
    initialSnapshot,
    proLaborPolicy,
    initialSnapshot.policyRateTna,
    initialSnapshot.monthlyInflation,
    initialSnapshot.fxGap,
    initialSnapshot.activityIndex
  );

  const tradePolicyNoCredit = normalizeEconomyMinisterPolicy({
    ...tradePolicy,
    productiveCreditLineMode: 'inactiva',
  });
  const evalNoCredit = evaluateEconomyMinisterTurn(
    initialSnapshot,
    tradePolicyNoCredit,
    initialSnapshot.policyRateTna,
    initialSnapshot.monthlyInflation,
    initialSnapshot.fxGap,
    initialSnapshot.activityIndex
  );

  assert.ok(evalA.inflationDeltaPp < evalB.inflationDeltaPp);
  assert.ok(evalB.nextMinisterModeState.realWageIndex > evalA.nextMinisterModeState.realWageIndex);
  assert.ok(
    (evalB.nextMinisterModeState.advanced?.sectorStakeholders?.cgtPct ?? 0) >
      (evalA.nextMinisterModeState.advanced?.sectorStakeholders?.cgtPct ?? 0)
  );
  assert.ok(evalA.activityDeltaPts > evalNoCredit.activityDeltaPts);
});

test('Frente Federal (5 Bloques incl. Cuyo), Acuerdos (Asia) e Impacto Cruzado en Vivo', () => {
  const { initialSnapshot, initialPolicy, shock, context } = makeMinisterSession();

  const board = computeRegionalFiscalBoard(initialSnapshot, initialPolicy.ministerPolicy!);
  assert.equal(board.length, 5);
  assert.ok(board.some((r) => r.id === 'cuyo'));

  // Signing Cuyo + Norte Grande eliminates quasi-currency risk
  const p1 = signRegionalFiscalPact(initialSnapshot, 'cuyo');
  assert.equal(p1.executed, true);
  const p2 = signRegionalFiscalPact(p1.updatedSnapshot, 'norte-grande');
  assert.equal(p2.executed, true);
  assert.equal(p2.updatedSnapshot.provincialQuasiCurrency?.active, false);

  // Signing Acuerdo Asia
  const asiaRes = signBilateralTradeAgreement(p2.updatedSnapshot, 'acuerdo-asia');
  assert.equal(asiaRes.executed, true);
  assert.ok(
    normalizeMinisterAdvancedState(asiaRes.updatedSnapshot.ministerModeState?.advanced)
      .tradePolicy?.signedAgreements.includes('acuerdo-asia')
  );

  // Live cross-impact preview across all 6 secretariats
  const projected = calculateBaseTurn(initialSnapshot, initialPolicy, shock, context);
  const cross = computeMinisterCrossImpactPreview(
    initialSnapshot,
    projected.nextBaseSnapshot,
    initialPolicy
  );
  assert.equal(cross.secretariatImpacts.length, 6);
  assert.ok(Number.isFinite(cross.primaryBalancePctGdp));
  assert.ok(Number.isFinite(cross.financialBalancePctGdp));
  assert.ok(cross.socialMoodPct >= 0 && cross.socialMoodPct <= 100);
  assert.ok(cross.governabilityPct >= 0 && cross.governabilityPct <= 100);
});

test('Compatibilidad — Modo Presidente del BCRA permanece intacto', () => {
  const cfg = SCENARIOS['estabilizacion-fragil'];
  const bcraSnap = sanitizeSnapshot({ ...cfg.initialState, playerRole: 'bcra-president' });
  const res = calculateBaseTurn(
    bcraSnap,
    { ...cfg.initialPolicy, statement: '' },
    cfg.initialShock,
    {
    trailingMonthlyInflations: [...cfg.trailingMonthlyInflations],
    unsterilizedLagQueueTrn: [0, 0],
    activeRofexContracts: [],
    activeAgreement: null,
  });
  assert.equal(res.nextBaseSnapshot.playerRole, 'bcra-president');
  assert.ok(Number.isFinite(res.nextBaseSnapshot.monthlyInflation));
});

test('Consistencia por Rol — Enfoques dinámicos, Desafíos 12T, Identidades BCRA y Programa Fiscal', () => {
  // Backward-compatible contract lengths preserved
  assert.equal(SHORT_CHALLENGE_LIST.length, 3);
  assert.equal(REAL_MINISTER_LIST.length, 8);

  // Role-filtered focus orders & metadata
  assert.ok(BCRA_FOCUS_ORDER.includes('cepo-exit'));
  assert.ok(MINISTER_FOCUS_ORDER.includes('fiscal-deficit-subsidies'));
  assert.ok(MINISTER_FOCUS_ORDER.includes('maturity-wall-default'));
  assert.ok(MINISTER_FOCUS_ORDER.includes('stagflation-tax-pressure'));
  assert.ok(MINISTER_FOCUS_ORDER.includes('federal-provinces-crisis'));

  for (const f of [...BCRA_FOCUS_ORDER, ...MINISTER_FOCUS_ORDER]) {
    assert.ok(PROBLEM_FOCUS_META[f].label.length > 0);
  }

  // Generate Minister-focused scenario and BCRA cepo-exit scenario
  const ministerWall = generateScenarioByDifficulty('herencia-critica', {
    focus: 'maturity-wall-default',
    role: 'economy-minister',
    seed: 12345,
  });
  assert.ok(ministerWall.initialState.treasuryDeficitTrn > 0);
  const bcraCepo = generateScenarioByDifficulty('equilibrio-fragil', {
    focus: 'cepo-exit',
    role: 'bcra-president',
    seed: 12345,
  });
  assert.ok(bcraCepo.initialState.fxGap >= 30);

  // Role-filtered 12-turn challenges
  assert.ok(BCRA_SHORT_CHALLENGE_LIST.length >= 3);
  assert.equal(MINISTER_SHORT_CHALLENGE_LIST.length, 3);

  // BCRA identities & Fiscal Programs
  assert.ok(REAL_BCRA_GOVERNOR_LIST.length >= 4);
  assert.equal(FISCAL_PROGRAM_ORDER.length, 4);
  for (const prog of FISCAL_PROGRAM_ORDER) {
    assert.ok(FISCAL_PROGRAM_META[prog].mappedAnchor);
  }
});

test('Rasgos Dinámicos Ministeriales y Preservación en sanitizeSnapshot', () => {
  const { initialSnapshot } = makeMinisterSession();
  const baseTree = createInitialPresidentTraitTree('economy-minister');
  assert.deepEqual(
    baseTree.traits.map((t) => t.id),
    ['golden-scissors', 'rollover-architect', 'governor-tamer', 'structural-reformer']
  );

  // Strong surplus, high rollover, regional pact & passed law progress the Minister traits
  const prevAdv = normalizeMinisterAdvancedState(initialSnapshot.ministerModeState?.advanced);
  const progressedSnap = sanitizeSnapshot({
    ...initialSnapshot,
    fiscalProgram: 'deficit-zero',
    bcraIdentityName: undefined,
    treasuryDeficitTrn: -0.45,
    ministerModeState: {
      ...initialSnapshot.ministerModeState!,
      lastAuctionRolloverPct: 118,
      passedLaws: ['regimen-incentivos-rigi'],
      advanced: {
        ...prevAdv,
        regionalPacts: prevAdv.regionalPacts.map((p) =>
          p.id === 'region-centro' ? { ...p, active: true, signedMonth: 1 } : p
        ),
      },
    },
    presidentTraits: baseTree,
  });

  const evolved = evolveMinisterTraitTree(baseTree, {
    treasuryDeficitTrn: -0.45,
    rolloverPct: 118,
    congressSupportPct: 58,
    regionalPactSigned: true,
    governorCompactActive: false,
    reformsCount: 2,
    newReformThisTurn: true,
  });
  for (const t of evolved.traits) {
    assert.equal(t.progressTurns, 1);
  }
  assert.equal(progressedSnap.fiscalProgram, 'deficit-zero');
  assert.equal(progressedSnap.presidentTraits?.traits[0].id, 'golden-scissors');
});

test('El Atril de Hacienda — Tono del Mensaje y Declaración Personalizada modulan bonistas, CGT y Congreso', () => {
  const { initialSnapshot, initialPolicy } = makeMinisterSession();
  assert.equal(MINISTER_SPEECH_TONE_LIST.length, 3);

  const evalTech = evaluateEconomyMinisterTurn(
    initialSnapshot,
    initialPolicy.ministerPolicy!,
    initialSnapshot.policyRateTna,
    initialSnapshot.monthlyInflation,
    initialSnapshot.fxGap,
    initialSnapshot.activityIndex,
    undefined,
    { tone: 'tecnico-tranquilizador', customDeclaration: '' }
  );
  const evalConf = evaluateEconomyMinisterTurn(
    initialSnapshot,
    initialPolicy.ministerPolicy!,
    initialSnapshot.policyRateTna,
    initialSnapshot.monthlyInflation,
    initialSnapshot.fxGap,
    initialSnapshot.activityIndex,
    undefined,
    { tone: 'confrontativo-reformista', customDeclaration: '' }
  );
  const evalFed = evaluateEconomyMinisterTurn(
    initialSnapshot,
    initialPolicy.ministerPolicy!,
    initialSnapshot.policyRateTna,
    initialSnapshot.monthlyInflation,
    initialSnapshot.fxGap,
    initialSnapshot.activityIndex,
    undefined,
    {
      tone: 'dialoguista-federal',
      customDeclaration: 'Acordamos superávit fiscal con gobernadores, salario y paritarias.',
    }
  );

  // Confrontational tone raises social unrest & lowers Congress vs federal dialogue
  assert.ok(
    evalConf.nextMinisterModeState.socialUnrestPct >
      evalFed.nextMinisterModeState.socialUnrestPct
  );
  assert.ok(evalFed.congressSupportDeltaPct > evalConf.congressSupportDeltaPct);
  // Technical reassuring tone lowers country risk more than confrontational tone
  assert.ok(evalTech.countryRiskDeltaBps < evalConf.countryRiskDeltaBps);

  // Local fallback market evaluation handles economy-minister speech tones & custom declaration cleanly
  const localEval = generateLocalMarketEvaluation(
    initialSnapshot,
    {
      ...initialPolicy,
      ministerSpeechTone: 'dialoguista-federal',
      ministerCustomDeclaration: 'Garantizamos superávit primario y acuerdo federal con gobernadores.',
      statement: '',
    },
    initialSnapshot
  );
  assert.ok(localEval.marketReactionHeadline.length > 0);
  assert.ok(localEval.sectorReactions.economyMinistry.length > 0);
});
