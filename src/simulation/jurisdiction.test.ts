import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  computeAiBcraNormativaComA,
  createDefaultEconomyMinisterPolicy,
  createInitialMinisterModeState,
} from '../engine/aiCounterpart';
import {
  evaluateEtapa10MinisterTurn,
  launchEnergyInfrastructurePlan,
  signBilateralTradeAgreement,
  signRegionalFiscalPact,
  toggleAntidumpingMeasures,
  toggleSectoralImportQuotas,
} from '../engine/etapa10MinisterEngine';
import {
  authorizeNewFinancialEntity,
  issueBcraSustainabilityOpinion,
  runSefycLiquidityInspection,
} from '../engine/jurisdictionEngine';
import { calculateBaseTurn, sanitizeSnapshot } from '../engine/macroEngine';
import { SCENARIOS } from './scenarios';
import type { AiBcraProfileId, MacroSnapshot, PolicyDecision } from './types';

function makeBaseSnapshot(): MacroSnapshot {
  return sanitizeSnapshot(SCENARIOS['estabilizacion-fragil'].initialState);
}

function makeMinisterSnapshot(
  aiBcraProfile: AiBcraProfileId = 'gradualista-coordinado'
): MacroSnapshot {
  const cfg = SCENARIOS['estabilizacion-fragil'];
  return sanitizeSnapshot({
    ...cfg.initialState,
    playerRole: 'economy-minister',
    ministerModeState: createInitialMinisterModeState(aiBcraProfile, cfg.initialState),
  });
}

describe('Jurisdictional Separation Engine — BCRA SEFyC & Sustainability Opinions', () => {
  it('runs SEFyC liquidity inspection with credibility gain and enforces 3-turn cooldown', () => {
    const base = makeBaseSnapshot();
    const first = runSefycLiquidityInspection(base);
    assert.equal(first.executed, true);
    assert.equal(first.updatedSnapshot.credibility, Math.min(100, base.credibility + 4));
    assert.equal(first.updatedSnapshot.sefycSupervision?.inspectionCooldownTurns, 3);

    const blocked = runSefycLiquidityInspection(first.updatedSnapshot);
    assert.equal(blocked.executed, false);
  });

  it('authorizes up to 4 financial entities and blocks the 5th license', () => {
    let snap = makeBaseSnapshot();
    for (let i = 1; i <= 4; i++) {
      const res = authorizeNewFinancialEntity(snap);
      assert.equal(res.executed, true);
      assert.equal(res.updatedSnapshot.sefycSupervision?.authorizedEntitiesCount, i);
      snap = res.updatedSnapshot;
    }
    const fifth = authorizeNewFinancialEntity(snap);
    assert.equal(fifth.executed, false);
  });

  it('enforces fiscal threshold on BCRA Sustainability Opinion validation vs warning', () => {
    const deficitSnap = sanitizeSnapshot({
      ...makeBaseSnapshot(),
      treasuryDeficitTrn: 1.5,
    });
    const invalidValidate = issueBcraSustainabilityOpinion(deficitSnap, 'validate-fiscal-anchor');
    assert.equal(invalidValidate.executed, false);

    const warn = issueBcraSustainabilityOpinion(deficitSnap, 'warn-fiscal-inconsistency');
    assert.equal(warn.executed, true);
    assert.equal(warn.updatedSnapshot.sefycSupervision?.fiscalWarningShieldTurns, 2);

    const surplusSnap = sanitizeSnapshot({
      ...makeBaseSnapshot(),
      treasuryDeficitTrn: -0.2,
    });
    const valid = issueBcraSustainabilityOpinion(surplusSnap, 'validate-fiscal-anchor');
    assert.equal(valid.executed, true);
    assert.equal(
      valid.updatedSnapshot.sefycSupervision?.lastSustainabilityStance,
      'validate-fiscal-anchor'
    );
  });
});

describe('Jurisdictional Separation Engine — Minister AMBA Pact, Plan Gas, Paritarias & Real Trade', () => {
  it('signs AMBA regional bloc pact (+8% Congress votes surviving sanitizeSnapshot) and lowers unrest', () => {
    const snap = makeMinisterSnapshot();
    const prevVotes = snap.congress!.governingSupportPct;
    const res = signRegionalFiscalPact(snap, 'amba');
    assert.equal(res.executed, true);

    const clean = sanitizeSnapshot(res.updatedSnapshot);
    assert.equal(clean.congress!.governingSupportPct, prevVotes + 8);

    const mp = createDefaultEconomyMinisterPolicy();
    const evalOut = evaluateEtapa10MinisterTurn(
      clean,
      mp,
      0,
      3.5,
      15,
      clean.congress!.governingSupportPct
    );
    assert.ok(evalOut.socialUnrestDeltaPct <= -3, 'AMBA pact must reduce social unrest per turn');
  });

  it('matures Plan Gas / Gasoductos over 4 turns into permanent energy surplus & fiscal savings', () => {
    let snap = makeMinisterSnapshot();
    const launched = launchEnergyInfrastructurePlan(snap);
    assert.equal(launched.executed, true);
    assert.equal(
      launched.updatedSnapshot.ministerModeState?.advanced?.energyInfrastructure?.status,
      'maturing'
    );
    snap = launched.updatedSnapshot;

    const mp = createDefaultEconomyMinisterPolicy();
    let evalResult = evaluateEtapa10MinisterTurn(snap, mp, 0, 4, 20, 50);
    for (let t = 0; t < 4; t++) {
      evalResult = evaluateEtapa10MinisterTurn(snap, mp, 0, 4, 20, 50);
      snap = {
        ...snap,
        ministerModeState: {
          ...snap.ministerModeState!,
          advanced: evalResult.nextAdvancedState,
        },
      };
    }

    assert.equal(evalResult.nextAdvancedState.energyInfrastructure?.status, 'active');
    assert.ok(evalResult.reservesDeltaUsdM >= 260, 'Plan Gas active must generate +USD 260M/m');
    assert.ok(evalResult.fiscalDeficitDeltaTrn < 0, 'Plan Gas active must cut fiscal subsidy burden');
  });

  it('differentiates Sectoral Wage Bargaining modes (techo-paritario vs paritaria-libre)', () => {
    const snap = makeMinisterSnapshot();
    const techoPolicy = {
      ...createDefaultEconomyMinisterPolicy(),
      wageBargainingMode: 'techo-paritario' as const,
    };
    const librePolicy = {
      ...createDefaultEconomyMinisterPolicy(),
      wageBargainingMode: 'paritaria-libre' as const,
    };

    const techoEval = evaluateEtapa10MinisterTurn(snap, techoPolicy, 0, 4, 20, 50);
    const libreEval = evaluateEtapa10MinisterTurn(snap, librePolicy, 0, 4, 20, 50);

    assert.ok(techoEval.inflationDeltaPp < libreEval.inflationDeltaPp);
    assert.ok(techoEval.realWageDeltaPts < libreEval.realWageDeltaPts);
    assert.ok(techoEval.socialUnrestDeltaPct > libreEval.socialUnrestDeltaPct);
  });

  it('executes Real Trade Policy tools (Antidumping, Quotas, Mercosur-UE bilateral agreement)', () => {
    let snap = makeMinisterSnapshot();
    const anti = toggleAntidumpingMeasures(snap);
    assert.equal(anti.executed, true);
    assert.equal(
      anti.updatedSnapshot.ministerModeState?.advanced?.tradePolicy?.antidumpingActive,
      true
    );
    snap = anti.updatedSnapshot;

    const quotas = toggleSectoralImportQuotas(snap);
    assert.equal(quotas.executed, true);
    assert.equal(
      quotas.updatedSnapshot.ministerModeState?.advanced?.tradePolicy?.sectoralImportQuotas,
      true
    );
    snap = quotas.updatedSnapshot;

    const prevRisk = snap.capitalMarkets?.countryRiskBps ?? 1200;
    const mercosur = signBilateralTradeAgreement(snap, 'mercosur-ue');
    assert.equal(mercosur.executed, true);
    assert.ok((mercosur.updatedSnapshot.capitalMarkets?.countryRiskBps ?? 1200) < prevRisk);

    const mp = createDefaultEconomyMinisterPolicy();
    const evalOut = evaluateEtapa10MinisterTurn(mercosur.updatedSnapshot, mp, 0, 4, 20, 50);
    assert.ok(
      evalOut.reservesDeltaUsdM >= 95 + 140 + 175,
      'Antidumping + Quotas + Mercosur-UE must add combined trade USD flows'
    );
  });

  it('delegates Comunicaciones "A" automatically to AI BCRA during Economy Minister turns', () => {
    const cfg = SCENARIOS['estabilizacion-fragil'];
    const snap = makeMinisterSnapshot('heterodoxo');
    const stressedSnap = sanitizeSnapshot({
      ...snap,
      fxGap: 52,
      netReservesUsdM: -500,
      activityIndex: 92,
    });
    const aiNorm = computeAiBcraNormativaComA(stressedSnap, 'heterodoxo');
    assert.equal(aiNorm.exporterSettlementDays, 15);
    assert.equal(aiNorm.importerAccessMode, 'administered');
    assert.equal(aiNorm.consumerCreditMode, 'aggressive');

    const policy: PolicyDecision = {
      ...cfg.initialPolicy,
      ministerPolicy: createDefaultEconomyMinisterPolicy(),
      statement: '',
    };
    const turn = calculateBaseTurn(stressedSnap, policy, cfg.initialShock, {
      trailingMonthlyInflations: [...cfg.trailingMonthlyInflations],
      unsterilizedLagQueueTrn: [0, 0],
      activeRofexContracts: [],
      activeAgreement: null,
      isPreview: true,
      disableRandomBlackSwans: true,
    });
    assert.equal(turn.nextBaseSnapshot.normativaComA?.exporterSettlementDays, 15);
    assert.equal(turn.nextBaseSnapshot.normativaComA?.importerAccessMode, 'administered');
    assert.ok(
      turn.nextBaseSnapshot.ministerModeState?.aiBcraActionsTaken.some((a) =>
        a.includes('Com. "A" (IA)')
      ),
      'AI BCRA actions log must report delegated Com. "A" management'
    );
  });
});
