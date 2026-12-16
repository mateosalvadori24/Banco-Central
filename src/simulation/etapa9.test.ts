import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  AI_BCRA_PROFILES,
  computeAiBcraPolicy,
  createDefaultEconomyMinisterPolicy,
  createInitialMinisterModeState,
  evaluateEconomyMinisterTurn,
  executeHaciendaBcraNegotiation,
  executeMinisterLegislativeVote,
  executeMinisterSovereignBuyback,
  MINISTER_LEGISLATIVE_PROPOSALS,
} from '../engine/aiCounterpart';
import {
  calculateBaseTurn,
  computeTnaForRealSpread,
  evaluateMandateStatus,
  sanitizeSnapshot,
} from '../engine/macroEngine';
import { SCENARIOS } from './scenarios';
import type { AiBcraProfileId, MacroSnapshot, PolicyDecision } from './types';

function createMinisterScenario(aiProfile: AiBcraProfileId = 'gradualista-coordinado'): {
  snapshot: MacroSnapshot;
  policy: PolicyDecision;
  shock: (typeof SCENARIOS)['herencia-critica']['initialShock'];
  context: {
    trailingMonthlyInflations: number[];
    unsterilizedLagQueueTrn: number[];
    activeRofexContracts: [];
    activeAgreement: null;
  };
} {
  const cfg = SCENARIOS['estabilizacion-fragil'];
  const snapshot = sanitizeSnapshot({
    ...cfg.initialState,
    playerRole: 'economy-minister',
    ministerModeState: createInitialMinisterModeState(aiProfile, cfg.initialState),
  });
  const policy: PolicyDecision = {
    ...cfg.initialPolicy,
    ministerPolicy: createDefaultEconomyMinisterPolicy(),
    statement: '',
  };
  return {
    snapshot,
    policy,
    shock: cfg.initialShock,
    context: {
      trailingMonthlyInflations: [...cfg.trailingMonthlyInflations],
      unsterilizedLagQueueTrn: [],
      activeRofexContracts: [],
      activeAgreement: null,
    },
  };
}

describe('Etapa 9: Modo Jugable Ministro de Economía y Contraparte BCRA (IA)', () => {
  it('distingue con claridad las tasas y encajes entre BCRA Halcón, Gradualista y Heterodoxo', () => {
    const hawk = createMinisterScenario('halcon-monetario');
    const grad = createMinisterScenario('gradualista-coordinado');
    const hetero = createMinisterScenario('heterodoxo');

    const hawkDecision = computeAiBcraPolicy(hawk.snapshot, hawk.policy, computeTnaForRealSpread);
    const gradDecision = computeAiBcraPolicy(grad.snapshot, grad.policy, computeTnaForRealSpread);
    const heteroDecision = computeAiBcraPolicy(hetero.snapshot, hetero.policy, computeTnaForRealSpread);

    assert.ok(
      hawkDecision.policy.policyRateTna > gradDecision.policy.policyRateTna,
      `Halcón (${hawkDecision.policy.policyRateTna}%) debe fijar mayor TNA que Gradualista (${gradDecision.policy.policyRateTna}%)`
    );
    assert.ok(
      gradDecision.policy.policyRateTna > heteroDecision.policy.policyRateTna,
      `Gradualista (${gradDecision.policy.policyRateTna}%) debe fijar mayor TNA que Heterodoxo (${heteroDecision.policy.policyRateTna}%)`
    );
    assert.equal(hawkDecision.policy.treasuryAssistance, false);
    assert.ok(hawkDecision.stanceLabel.includes(AI_BCRA_PROFILES['halcon-monetario'].shortLabel));
  });

  it('las palancas fiscales e impositivas del Ministro alteran balance fiscal, reservas agro, IPC tarifario y actividad en calculateBaseTurn', () => {
    const { snapshot, policy, shock, context } = createMinisterScenario('gradualista-coordinado');

    const austerityPolicy: PolicyDecision = {
      ...policy,
      ministerPolicy: {
        ...createDefaultEconomyMinisterPolicy(),
        agroRetentionsPct: 10,
        domesticTaxPressurePct: 120,
        publicWorksPct: 20,
        economicSubsidiesPct: 20,
        provincialTransfersPct: 30,
        socialAndPensionsPct: 80,
      },
    };

    const expansionPolicy: PolicyDecision = {
      ...policy,
      ministerPolicy: {
        ...createDefaultEconomyMinisterPolicy(),
        agroRetentionsPct: 40,
        domesticTaxPressurePct: 85,
        publicWorksPct: 145,
        economicSubsidiesPct: 145,
        provincialTransfersPct: 140,
        socialAndPensionsPct: 130,
      },
    };

    const resAusterity = calculateBaseTurn(snapshot, austerityPolicy, shock, context);
    const resExpansion = calculateBaseTurn(snapshot, expansionPolicy, shock, context);

    assert.ok(
      resAusterity.nextBaseSnapshot.treasuryDeficitTrn <
        resExpansion.nextBaseSnapshot.treasuryDeficitTrn,
      `Austeridad (${resAusterity.nextBaseSnapshot.treasuryDeficitTrn}) debe mejorar resultado fiscal frente a expansión (${resExpansion.nextBaseSnapshot.treasuryDeficitTrn})`
    );

    assert.ok(
      resAusterity.nextBaseSnapshot.netReservesUsdM > resExpansion.nextBaseSnapshot.netReservesUsdM,
      `Retenciones bajas deben generar más reservas (${resAusterity.nextBaseSnapshot.netReservesUsdM} vs ${resExpansion.nextBaseSnapshot.netReservesUsdM})`
    );

    assert.ok(
      resExpansion.nextBaseSnapshot.activityIndex > resAusterity.nextBaseSnapshot.activityIndex,
      `Expansión (${resExpansion.nextBaseSnapshot.activityIndex}) debe sostener más actividad que austeridad (${resAusterity.nextBaseSnapshot.activityIndex})`
    );

    assert.ok(
      (resAusterity.nextBaseSnapshot.lastTurnBreakdown?.reservesFactors.length ?? 0) > 0,
      'Debe registrar factores causales en reservas'
    );
  });

  it('licitaciones del Tesoro premian spread competitivo con rollover >100% y permiten Recompra Soberana', () => {
    const { snapshot, policy, shock, context } = createMinisterScenario('gradualista-coordinado');
    const generousAuctionPolicy: PolicyDecision = {
      ...policy,
      ministerPolicy: {
        ...createDefaultEconomyMinisterPolicy(),
        auctionCutOffSpreadPp: 6.0,
        lecapSharePct: 35,
        boncerSharePct: 40,
        dollarLinkedSharePct: 25,
      },
    };
    const stingyAuctionPolicy: PolicyDecision = {
      ...policy,
      ministerPolicy: {
        ...createDefaultEconomyMinisterPolicy(),
        auctionCutOffSpreadPp: -3.5,
        lecapSharePct: 90,
        boncerSharePct: 5,
        dollarLinkedSharePct: 5,
      },
    };

    const resGenerous = calculateBaseTurn(snapshot, generousAuctionPolicy, shock, context);
    const resStingy = calculateBaseTurn(snapshot, stingyAuctionPolicy, shock, context);

    const rolloverGen = resGenerous.nextBaseSnapshot.ministerModeState?.lastAuctionRolloverPct ?? 0;
    const rolloverStingy = resStingy.nextBaseSnapshot.ministerModeState?.lastAuctionRolloverPct ?? 0;

    assert.ok(
      rolloverGen > rolloverStingy,
      `Tasa de corte más atractiva (${rolloverGen}%) debe lograr mayor rollover que tasa muy negativa (${rolloverStingy}%)`
    );

    const richSnap: MacroSnapshot = sanitizeSnapshot({
      ...snapshot,
      treasuryFxBufferUsdM: 900,
      capitalMarkets: snapshot.capitalMarkets
        ? {
            ...snapshot.capitalMarkets,
            countryRiskBps: 1400,
          }
        : undefined,
    });
    const buyback = executeMinisterSovereignBuyback(richSnap);
    assert.equal(buyback.executed, true);
    assert.ok(
      (buyback.updatedSnapshot.capitalMarkets?.countryRiskBps ?? 1400) < 1400,
      'Recompra soberana debe comprimir Riesgo País'
    );
    assert.ok(
      (buyback.updatedSnapshot.ministerModeState?.totalSovereignBuybacksUsdM ?? 0) > 0,
      'Debe registrar monto recomprado'
    );
  });

  it('Mesa de Coordinación Hacienda–BCRA evalúa pedidos según doctrina del BCRA IA y solvencia fiscal', () => {
    const { snapshot: hawkSnap } = createMinisterScenario('halcon-monetario');

    const emergencyRejected = executeHaciendaBcraNegotiation(
      sanitizeSnapshot({ ...hawkSnap, treasuryDeficitTrn: 1.0 }),
      'emergency-advance'
    );
    assert.equal(emergencyRejected.accepted, false);

    const compliantSnap = sanitizeSnapshot({
      ...hawkSnap,
      treasuryDeficitTrn: -0.4,
      monthlyInflation: 3.2,
      ministerModeState: {
        ...hawkSnap.ministerModeState!,
        bcraCoordinationTrustPct: 72,
      },
    });
    const rateCutOk = executeHaciendaBcraNegotiation(compliantSnap, 'rate-cut');
    assert.equal(rateCutOk.accepted, true);
    assert.equal(rateCutOk.updatedSnapshot.ministerModeState?.activeRateCutTurnsRemaining, 2);

    const cashSnap = sanitizeSnapshot({
      ...compliantSnap,
      treasuryAccountBalanceTrn: 1.4,
      letrasIntransferiblesUsdM: 5000,
    });
    const letrasRes = executeHaciendaBcraNegotiation(cashSnap, 'buyback-letras-intransferibles');
    assert.equal(letrasRes.accepted, true);
    assert.ok(
      (letrasRes.updatedSnapshot.letrasIntransferiblesUsdM ?? 5000) < 5000,
      'Debe reducir stock de Letras Intransferibles'
    );
    assert.ok((letrasRes.updatedSnapshot.ministerModeState?.totalLetrasRetiredUsdM ?? 0) > 0);
  });

  it('ATN y Convenio de Obras permiten sancionar Presupuesto, Reforma Fiscal y RIGI en el Congreso', () => {
    const { snapshot, policy, shock, context } = createMinisterScenario('gradualista-coordinado');
    assert.ok(snapshot.congress, 'El escenario debe inicializar Congreso');

    // Con apoyo legislativo bajo (38%), falla la votación de Presupuesto (req >= 48%)
    const lowSupportSnap: MacroSnapshot = {
      ...snapshot,
      congress: {
        ...snapshot.congress,
        governingSupportPct: 38,
      },
    };
    const failedVote = executeMinisterLegislativeVote(lowSupportSnap, 'presupuesto-equilibrado');
    assert.equal(failedVote.passed, false);

    // Con apoyo >= 56%, aprueba Presupuesto
    const highSupportSnap: MacroSnapshot = {
      ...snapshot,
      congress: {
        ...snapshot.congress,
        governingSupportPct: 56,
      },
    };
    const passedPresupuesto = executeMinisterLegislativeVote(
      highSupportSnap,
      'presupuesto-equilibrado'
    );
    assert.equal(passedPresupuesto.passed, true);
    assert.ok(
      passedPresupuesto.updatedSnapshot.ministerModeState?.passedLaws.includes(
        'presupuesto-equilibrado'
      )
    );
    assert.equal(
      MINISTER_LEGISLATIVE_PROPOSALS['presupuesto-equilibrado'].minCongressSupportPct,
      48
    );

    // Verificar que ATN + Convenio de Obras aumentan votos en el Congreso en calculateBaseTurn
    const baseNext = calculateBaseTurn(
      lowSupportSnap,
      {
        ...policy,
        ministerPolicy: {
          ...createDefaultEconomyMinisterPolicy(),
          atnAllocationBnArs: 520,
          governorWorksCompact: true,
          provincialTransfersPct: 135,
        },
      },
      shock,
      context
    );
    assert.ok(
      (baseNext.nextBaseSnapshot.congress?.governingSupportPct ?? 0) > 38,
      'ATN y convenio de obras deben sumar votos en el Congreso'
    );
  });

  it('evalúa correctamente las 4 causales de destitución y la victoria del Ministro sin afectar el modo BCRA', () => {
    const { snapshot } = createMinisterScenario('gradualista-coordinado');
    const activeMonthSnap = sanitizeSnapshot({ ...snapshot, month: 6 });

    // 1. Default soberano por falla sostenida de rollover
    const defaultSnap = sanitizeSnapshot({
      ...activeMonthSnap,
      ministerModeState: {
        ...activeMonthSnap.ministerModeState!,
        rolloverFailureStreak: 2,
        lastAuctionRolloverPct: 48,
      },
    });
    assert.equal(
      evaluateMandateStatus(defaultSnap, [], 'standard').outcome,
      'gameover-sovereign-default'
    );

    // 2. Déficit fiscal descontrolado sostenido
    const fiscalSnap = sanitizeSnapshot({
      ...activeMonthSnap,
      treasuryDeficitTrn: 3.1,
      ministerModeState: {
        ...activeMonthSnap.ministerModeState!,
        uncontrolledDeficitStreak: 3,
      },
    });
    assert.equal(
      evaluateMandateStatus(fiscalSnap, [], 'standard').outcome,
      'gameover-fiscal-collapse'
    );

    // 3. Estallido social / Paro general
    const socialSnap = sanitizeSnapshot({
      ...activeMonthSnap,
      ministerModeState: {
        ...activeMonthSnap.ministerModeState!,
        socialUnrestPct: 92,
        criticalSocialUnrestStreak: 2,
      },
    });
    assert.equal(
      evaluateMandateStatus(socialSnap, [], 'standard').outcome,
      'gameover-social-unrest'
    );

    // 4. Pérdida de confianza presidencial / bloqueo legislativo
    const dismissedSnap = sanitizeSnapshot({
      ...activeMonthSnap,
      ministerModeState: {
        ...activeMonthSnap.ministerModeState!,
        presidentialTrustPct: 0,
        zeroPresidentialTrustStreak: 2,
      },
    });
    assert.equal(
      evaluateMandateStatus(dismissedSnap, [], 'standard').outcome,
      'gameover-dismissed'
    );

    // 5. Victoria ministerial al completar 48 meses con equilibrio fiscal, IPC bajo, actividad > 95 y rollover >= 95%
    const victorySnap = sanitizeSnapshot({
      ...activeMonthSnap,
      month: 49,
      treasuryDeficitTrn: -0.35,
      monthlyInflation: 1.1,
      activityIndex: 101.4,
      ministerModeState: {
        ...activeMonthSnap.ministerModeState!,
        lastAuctionRolloverPct: 108,
        passedLaws: ['presupuesto-equilibrado', 'regimen-incentivos-rigi'],
      },
    });
    assert.equal(evaluateMandateStatus(victorySnap, [], 'standard').outcome, 'victory');

    // 6. En modo Sandbox nunca destituye
    assert.equal(evaluateMandateStatus(fiscalSnap, [], 'sandbox').outcome, 'ongoing');

    // 7. Modo Presidente del BCRA mantiene lógica original intacta
    const bcraSnap = sanitizeSnapshot({
      ...SCENARIOS['estabilizacion-fragil'].initialState,
      playerRole: 'bcra-president',
    });
    assert.equal(evaluateMandateStatus(bcraSnap, [], 'standard').outcome, 'ongoing');
    assert.equal(typeof evaluateEconomyMinisterTurn, 'function');
  });
});
