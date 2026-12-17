import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createDefaultEconomyMinisterPolicy } from '../engine/aiCounterpart';
import {
  calculateBaseTurn,
  createInitialStructuralWave3,
  evaluateStructuralWave3Turn,
  executeBoprealAuction,
  privatizeStateEnterprise,
  resolveProvincialDebtDilemma,
  sanitizeSnapshot,
  sanitizeStateEnterprise,
} from '../engine/macroEngine';
import { HISTORICAL_CRISIS_CATALOG } from './scenarios';
import type { EconomicShock, PolicyDecision } from './types';

const NEUTRAL_SHOCK: EconomicShock = {
  id: 'wave3-neutral-shock',
  title: 'Jornada sin shocks externos',
  description: 'Entorno estable para validar mecánicas estructurales Ola 3.',
  category: 'Financiero',
  severity: 'neutral',
  inflationPressure: 0,
  reservesImpactUsdM: 0,
  fxGapPressure: 0,
  activityImpact: 0,
  treasuryNeedDeltaBn: 0,
};

function makeBasePolicy(overrides?: Partial<PolicyDecision>): PolicyDecision {
  return {
    policyRateTna: 52,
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
    statement: 'Política macroeconómica consistente para pruebas Ola 3.',
    ...overrides,
  };
}

describe('5 Mecánicas Estructurales Jurisdiccionales (Ola 3)', () => {
  it('1. Empresas Públicas (5 entes): saneamiento gradual a equilibrio y privatización por Ley con ingreso USD, -RP y paro sectorial de 2 turnos', () => {
    let snap = sanitizeSnapshot({
      ...HISTORICAL_CRISIS_CATALOG['historical-cepo-2016'].initialState,
      playerRole: 'economy-minister',
    });

    assert.equal(snap.structuralWave3?.deficitEmpresasPublicas, 0.25);
    assert.equal(snap.deficitEmpresasPublicas, 0.25);
    assert.equal(snap.structuralWave3?.enterprises.length, 5);

    // Sanitize Aerolíneas -> immediate partial relief & progresses to balanced over 2 more turns
    const sanRes = sanitizeStateEnterprise(snap, 'aerolineas');
    assert.equal(sanRes.executed, true);
    snap = sanitizeSnapshot(sanRes.updatedSnapshot);
    assert.ok((snap.structuralWave3?.deficitEmpresasPublicas ?? 0.25) < 0.25);
    assert.equal(
      snap.structuralWave3?.enterprises.find((e) => e.id === 'aerolineas')?.status,
      'sanitizing'
    );

    let w3 = snap.structuralWave3!;
    for (let t = 1; t <= 2; t += 1) {
      const step = evaluateStructuralWave3Turn({
        prev: w3,
        nextMonth: snap.month + t,
        policy: makeBasePolicy(),
        monthlyInflation: 3.5,
        prevMonthlyInflation: 3.6,
        policyRateTna: 52,
        reserveRequirementPct: 24,
        officialFx: 1000,
        fxGap: 14,
        itcrm: 96,
        activityIndex: 96,
        realWageIndex: 96,
        countryRiskBps: 1100,
        commercialDebtStockUsdB: 6,
        boprealLiabilityUsdM: 0,
        congressSupportPct: 52,
      });
      w3 = step.nextState;
      assert.ok(step.treasuryDeficitDeltaTrn < 0, 'SOE sanitization must deliver recurring Treasury fiscal savings');
    }
    assert.equal(
      w3.enterprises.find((e) => e.id === 'aerolineas')?.status,
      'balanced',
      'Sanitizing SOE must reach balanced status with zero deficit'
    );
    assert.equal(w3.enterprises.find((e) => e.id === 'aerolineas')?.monthlyDeficitTrn, 0);

    // Privatization blocked when Congress support is below threshold (+10% Senate blockade respected)
    const blockedSnap = sanitizeSnapshot({
      ...snap,
      congress: snap.congress ? { ...snap.congress, governingSupportPct: 56 } : snap.congress,
      structuralWave2: snap.structuralWave2
        ? { ...snap.structuralWave2, senateFederalBlockadeActive: true }
        : snap.structuralWave2,
    });
    const blockedPriv = privatizeStateEnterprise(blockedSnap, 'enarsa');
    assert.equal(blockedPriv.executed, false);
    assert.ok(blockedPriv.notice.includes('bloqueo federal en el Senado'));

    // Privatization approved with sufficient Congress majority (60% >= 54% required for ENARSA)
    const strongCongressSnap = sanitizeSnapshot({
      ...snap,
      congress: snap.congress
        ? {
            ...snap.congress,
            governingSupportPct: 60,
            parties: snap.congress.parties.map((p, idx) =>
              idx === 0 ? { ...p, seatSharePct: 60 } : { ...p, seatSharePct: 20 }
            ),
          }
        : snap.congress,
      structuralWave2: snap.structuralWave2
        ? { ...snap.structuralWave2, senateFederalBlockadeActive: false }
        : snap.structuralWave2,
    });
    const startReserves = strongCongressSnap.netReservesUsdM;
    const startRisk = strongCongressSnap.capitalMarkets?.countryRiskBps ?? 1100;
    const privRes = privatizeStateEnterprise(strongCongressSnap, 'enarsa');

    assert.equal(privRes.executed, true);
    const privSnap = sanitizeSnapshot(privRes.updatedSnapshot);
    assert.equal(privSnap.netReservesUsdM, startReserves + 1500, 'ENARSA privatization must yield +USD 1,500M');
    assert.equal(
      privSnap.capitalMarkets?.countryRiskBps,
      startRisk - 25,
      'Privatization must compress country risk by 25 bps'
    );
    assert.equal(privSnap.structuralWave3?.enterprises.find((e) => e.id === 'enarsa')?.status, 'privatized');
    assert.equal(privSnap.structuralWave3?.activeEnterpriseStrikes.length, 1);
    assert.equal(privSnap.structuralWave3?.activeEnterpriseStrikes[0].turnsRemaining, 2);

    // Strike drags activity on the next turn
    const strikeTurn = evaluateStructuralWave3Turn({
      prev: privSnap.structuralWave3!,
      nextMonth: privSnap.month + 1,
      policy: makeBasePolicy(),
      monthlyInflation: 3.5,
      prevMonthlyInflation: 3.5,
      policyRateTna: 52,
      reserveRequirementPct: 24,
      officialFx: 1000,
      fxGap: 14,
      itcrm: 96,
      activityIndex: 96,
      realWageIndex: 96,
      countryRiskBps: 1050,
      commercialDebtStockUsdB: 6,
      boprealLiabilityUsdM: 0,
      congressSupportPct: 57,
    });
    assert.ok(strikeTurn.activityDeltaPts < 0, 'Active privatization strike must reduce activity');
    assert.equal(strikeTurn.nextState.activeEnterpriseStrikes[0].turnsRemaining, 1);
  });

  it('2. Crowding-In de Crédito Privado + Hipotecarios UVA y Riesgo de Descalce UVA ante rebote inflacionario', () => {
    const baseSnap = sanitizeSnapshot(HISTORICAL_CRISIS_CATALOG['historical-cepo-2016'].initialState);
    let w3 = createInitialStructuralWave3(baseSnap);
    const initialCredit = w3.creditoPrivadoPBI;

    // 3 turns of low TNA, low country risk, low encajes & low inflation -> Crowding In & UVA expansion
    for (let i = 1; i <= 3; i += 1) {
      const step = evaluateStructuralWave3Turn({
        prev: w3,
        nextMonth: baseSnap.month + i,
        policy: makeBasePolicy({ policyRateTna: 38, reserveRequirementPct: 20 }),
        monthlyInflation: 2.8,
        prevMonthlyInflation: 3.0,
        policyRateTna: 38,
        reserveRequirementPct: 20,
        officialFx: 1000,
        fxGap: 6,
        itcrm: 98,
        activityIndex: 98,
        realWageIndex: 97,
        countryRiskBps: 750,
        crowdingOutPrivateCreditPctGdp: w3.creditoPrivadoPBI,
        commercialDebtStockUsdB: 5,
        boprealLiabilityUsdM: 0,
        congressSupportPct: 54,
      });
      assert.equal(step.nextState.crowdingInActive, true);
      assert.ok(step.activityDeltaPts > 0.3, 'Crowding-in must lift economic activity');
      assert.ok(step.presidentialApprovalDeltaPts >= 1, 'Mortgage expansion must lift presidential approval');
      w3 = step.nextState;
    }

    assert.ok(w3.creditoPrivadoPBI > initialCredit + 1.5, 'Private credit % GDP must expand');
    assert.ok(w3.uvaMortgageStockGdpPct >= 1.2, 'UVA mortgage stock must grow above 1% GDP');

    // Inflation rebound + real wage erosion -> UVA mismatch stress + bank solvency & RP hit
    let mismatchStep = evaluateStructuralWave3Turn({
      prev: w3,
      nextMonth: baseSnap.month + 4,
      policy: makeBasePolicy({ policyRateTna: 65, reserveRequirementPct: 24 }),
      monthlyInflation: 7.4,
      prevMonthlyInflation: 2.8,
      policyRateTna: 65,
      reserveRequirementPct: 24,
      officialFx: 1120,
      fxGap: 25,
      itcrm: 95,
      activityIndex: 95,
      realWageIndex: 88,
      countryRiskBps: 1200,
      crowdingOutPrivateCreditPctGdp: w3.creditoPrivadoPBI,
      commercialDebtStockUsdB: 5,
      boprealLiabilityUsdM: 0,
      congressSupportPct: 50,
    });
    // Run a second stress month so Congress freeze pressure crosses 50% threshold
    mismatchStep = evaluateStructuralWave3Turn({
      prev: mismatchStep.nextState,
      nextMonth: baseSnap.month + 5,
      policy: makeBasePolicy({ policyRateTna: 68, reserveRequirementPct: 24 }),
      monthlyInflation: 7.8,
      prevMonthlyInflation: 7.4,
      policyRateTna: 68,
      reserveRequirementPct: 24,
      officialFx: 1180,
      fxGap: 28,
      itcrm: 95,
      activityIndex: 93,
      realWageIndex: 85,
      countryRiskBps: 1300,
      crowdingOutPrivateCreditPctGdp: mismatchStep.nextState.creditoPrivadoPBI,
      commercialDebtStockUsdB: 5,
      boprealLiabilityUsdM: 0,
      congressSupportPct: 48,
    });

    assert.equal(mismatchStep.nextState.uvaMismatchAlert, true);
    assert.ok(mismatchStep.nextState.uvaDelinquencyPct > 4.0, 'UVA delinquency must spike under inflation/wage mismatch');
    assert.ok(mismatchStep.nextState.uvaCongressFreezePressurePct >= 50, 'Congress freeze pressure must surge');
    assert.ok(mismatchStep.banksDeltaPts < 0, 'UVA freeze threat must hit bank solvency');
    assert.ok(mismatchStep.countryRiskDeltaBps >= 35, 'UVA freeze threat must widen country risk');
  });

  it('3. Cuenta Servicios, Turismo Emisivo y Percepciones Cambiarias (Dólar Tarjeta 0%–60%) en ambos roles', () => {
    const baseSnap = sanitizeSnapshot({
      ...HISTORICAL_CRISIS_CATALOG['historical-cepo-2016'].initialState,
      playerRole: 'economy-minister',
      officialFx: 1000,
      itcrm: 81,
    });
    const w3 = createInitialStructuralWave3(baseSnap);
    const minBase = createDefaultEconomyMinisterPolicy();

    // Appreciated FX (ITCRM 81) + 0% perception -> heavy outbound tourism drain
    const zeroPerc = evaluateStructuralWave3Turn({
      prev: w3,
      nextMonth: baseSnap.month + 1,
      policy: makeBasePolicy({ dollarCardPerceptionPct: 0 }),
      ministerPolicy: { ...minBase, dollarCardPerceptionPct: 0 },
      monthlyInflation: 3.8,
      prevMonthlyInflation: 3.8,
      policyRateTna: 48,
      reserveRequirementPct: 24,
      officialFx: 1000,
      fxGap: 8,
      itcrm: 81,
      activityIndex: 98,
      realWageIndex: 96,
      countryRiskBps: 1050,
      commercialDebtStockUsdB: 6,
      boprealLiabilityUsdM: 0,
      congressSupportPct: 50,
    });

    // Raising perceptions to 50% curbs tourism drain & adds ARCA revenue, at the cost of IMF friction & RP
    const highPerc = evaluateStructuralWave3Turn({
      prev: w3,
      nextMonth: baseSnap.month + 1,
      policy: makeBasePolicy({ dollarCardPerceptionPct: 50 }),
      ministerPolicy: { ...minBase, dollarCardPerceptionPct: 50 },
      monthlyInflation: 3.8,
      prevMonthlyInflation: 3.8,
      policyRateTna: 48,
      reserveRequirementPct: 24,
      officialFx: 1000,
      fxGap: 8,
      itcrm: 81,
      activityIndex: 98,
      realWageIndex: 96,
      countryRiskBps: 1050,
      commercialDebtStockUsdB: 6,
      boprealLiabilityUsdM: 0,
      congressSupportPct: 50,
    });

    assert.ok(zeroPerc.nextState.servicesAndTourismBalanceUsdM <= -500, 'Appreciated FX with 0% surcharge must drain tourism');
    assert.ok(zeroPerc.reservesDeltaUsdM < -100, 'Tourism drain must hit net reserves');
    assert.ok(
      highPerc.nextState.servicesAndTourismBalanceUsdM > zeroPerc.nextState.servicesAndTourismBalanceUsdM + 250,
      '50% perception must significantly curb outbound tourism drain'
    );
    assert.equal(highPerc.nextState.implicitDollarCardFx, 1500);
    assert.ok(highPerc.nextState.perceptionFiscalRevenueTrn > zeroPerc.nextState.perceptionFiscalRevenueTrn);
    assert.ok(highPerc.nextState.imfPerceptionFrictionScore >= 50, 'High perceptions must trigger IMF/rating friction');
    assert.ok(highPerc.countryRiskDeltaBps > 0, 'Implicit FX split must widen country risk');

    // End-to-end calculateBaseTurn check for BCRA President role
    const bcraSnap = sanitizeSnapshot({
      ...HISTORICAL_CRISIS_CATALOG['historical-cepo-2016'].initialState,
      playerRole: 'bcra-president',
      itcrm: 84,
    });
    const turnCtx = {
      trailingMonthlyInflations: [4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4],
      unsterilizedLagQueueTrn: [0, 0],
      activeRofexContracts: [],
      activeAgreement: null,
      disableRandomBlackSwans: true,
      disableRandomCityLeaks: true,
      disableRandomLegislativeBills: true,
      disableRandomBankingStress: true,
      disableRandomCrisisRoom: true,
    };
    const bcraRes = calculateBaseTurn(
      bcraSnap,
      makeBasePolicy({ dollarCardPerceptionPct: 45 }),
      NEUTRAL_SHOCK,
      turnCtx
    );
    assert.equal(bcraRes.nextBaseSnapshot.structuralWave3?.dollarCardPerceptionPct, 45);
  });

  it('4. Deuda Provincial Bajo Ley NY: caída de solvencia dispara dilema de salvataje (+$0,35B) vs default con contagio soberano (+60..+120 pb)', () => {
    const baseSnap = sanitizeSnapshot({
      ...HISTORICAL_CRISIS_CATALOG['historical-cepo-2016'].initialState,
      playerRole: 'economy-minister',
    });
    const minBase = createDefaultEconomyMinisterPolicy();

    // Start near threshold (48/100) and apply recession + deep transfer cuts -> drops <= 42 and triggers NY-law dilemma
    const lowSolvency = {
      ...createInitialStructuralWave3(baseSnap),
      provincialSolvencyIndex: 48,
      pendingProvincialBailout: null,
    };
    const step = evaluateStructuralWave3Turn({
      prev: lowSolvency,
      nextMonth: baseSnap.month + 1,
      policy: makeBasePolicy(),
      ministerPolicy: { ...minBase, provincialTransfersPct: 35, atnAllocationBnArs: 20 },
      monthlyInflation: 4.0,
      prevMonthlyInflation: 4.0,
      policyRateTna: 52,
      reserveRequirementPct: 24,
      officialFx: 1000,
      fxGap: 18,
      itcrm: 95,
      activityIndex: 88,
      realWageIndex: 92,
      countryRiskBps: 1350,
      commercialDebtStockUsdB: 6,
      boprealLiabilityUsdM: 0,
      provincialPensionMode: 'pisar-giros',
      congressSupportPct: 50,
    });

    assert.ok(step.nextState.provincialSolvencyIndex <= 42);
    assert.ok(step.nextState.pendingProvincialBailout !== null, 'Low provincial solvency must trigger NY-Law bailout dilemma');
    const contagionBps = step.nextState.pendingProvincialBailout!.contagionRiskBps;
    assert.ok(contagionBps >= 60 && contagionBps <= 120, 'Contagion must be in +60..+120 bps range');

    const dilemmaSnap = sanitizeSnapshot({
      ...baseSnap,
      structuralWave3: step.nextState,
    });
    const startDeficit = dilemmaSnap.treasuryDeficitTrn;
    const startRisk = dilemmaSnap.capitalMarkets?.countryRiskBps ?? 1100;
    const startCongress = dilemmaSnap.congress?.governingSupportPct ?? 50;

    // Option A: Bailout advance (+$0.35B deficit, avoids contagion, +3% Congress)
    const bailout = resolveProvincialDebtDilemma(dilemmaSnap, 'bailout-advance');
    assert.equal(bailout.resolved, true);
    const bailoutSnap = sanitizeSnapshot(bailout.updatedSnapshot);
    assert.equal(Number((bailoutSnap.treasuryDeficitTrn - startDeficit).toFixed(2)), 0.35);
    assert.equal(bailoutSnap.capitalMarkets?.countryRiskBps, startRisk);
    assert.ok((bailoutSnap.congress?.governingSupportPct ?? 0) > startCongress);
    assert.equal(bailoutSnap.structuralWave3?.pendingProvincialBailout, null);

    // Option B: No bailout (preserves fiscal target, absorbs +60..+120 bps sovereign contagion)
    const noBailout = resolveProvincialDebtDilemma(dilemmaSnap, 'no-bailout');
    assert.equal(noBailout.resolved, true);
    const defaultSnap = sanitizeSnapshot(noBailout.updatedSnapshot);
    assert.equal(defaultSnap.treasuryDeficitTrn, startDeficit);
    assert.equal(defaultSnap.capitalMarkets?.countryRiskBps, startRisk + contagionBps);
    assert.equal(defaultSnap.structuralWave3?.provincialDefaultsCount, 1);
    assert.equal(defaultSnap.structuralWave3?.lastProvincialContagionBps, contagionBps);
  });

  it('5. Deuda Comercial Importadora y Emisión de BOPREAL (24M/36M): absorbe pesos, normaliza líneas externas y debita reservas al vencer', () => {
    const startSnap = sanitizeSnapshot({
      ...HISTORICAL_CRISIS_CATALOG['historical-deficit-cero-2024'].initialState,
      playerRole: 'bcra-president',
      commercialDebtStockUsdB: 16.0,
      boprealLiabilityUsdM: 0,
      monetaryBaseTrn: 22.0,
      netReservesUsdM: 4500,
    });

    // High commercial debt (> USD 10B) drags trade credit lines and adds imported input IPC surcharge
    const stressed = evaluateStructuralWave3Turn({
      prev: startSnap.structuralWave3!,
      nextMonth: startSnap.month + 1,
      policy: makeBasePolicy({ policyRateTna: 65 }),
      monthlyInflation: 4.5,
      prevMonthlyInflation: 4.5,
      policyRateTna: 65,
      reserveRequirementPct: 24,
      officialFx: 1000,
      fxGap: 20,
      itcrm: 95,
      activityIndex: 94,
      realWageIndex: 92,
      countryRiskBps: 1350,
      commercialDebtStockUsdB: 16.0,
      boprealLiabilityUsdM: 0,
      congressSupportPct: 48,
    });
    assert.ok(stressed.nextState.tradeCreditLinesPct < 50, 'High commercial debt must depress external trade credit lines');
    assert.ok(stressed.nextState.importedInputCostSurchargePct > 6, 'High commercial debt must raise imported input surcharge');
    assert.ok(stressed.inflationDeltaPp > 0.15, 'High commercial debt must pass through to IPC');
    assert.ok(stressed.activityDeltaPts < -0.1, 'Restricted trade credit must drag industrial activity');

    // BCRA issues USD 3,000M BOPREAL at 36M tenor -> absorbs ARS, lowers commercial debt, schedules maturity at month + 36
    const boprealRes = executeBoprealAuction(startSnap, 3000, 36);
    assert.equal(boprealRes.executed, true);
    const afterBopreal = sanitizeSnapshot(boprealRes.updatedSnapshot);
    assert.equal(afterBopreal.commercialDebtStockUsdB, 13.0);
    assert.equal(afterBopreal.deudaComercialImportadores, 13.0);
    assert.ok(afterBopreal.monetaryBaseTrn < startSnap.monetaryBaseTrn, 'BOPREAL auction must absorb surplus ARS');
    assert.equal(afterBopreal.structuralWave3?.boprealMaturitiesSchedule.length, 1);
    const tranche = afterBopreal.structuralWave3!.boprealMaturitiesSchedule[0];
    assert.equal(tranche.tenorMonths, 36);
    assert.equal(tranche.maturityMonth, startSnap.month + 36);
    assert.equal(tranche.amountUsdM, 3000);
    assert.ok(
      (afterBopreal.structuralWave3?.tradeCreditLinesPct ?? 0) > (startSnap.structuralWave3?.tradeCreditLinesPct ?? 0),
      'BOPREAL cleanup must recover external trade credit lines'
    );

    // At maturity (month + 36), BOPREAL debits -USD 3,000M from net reserves automatically
    const maturityTurn = evaluateStructuralWave3Turn({
      prev: afterBopreal.structuralWave3!,
      nextMonth: startSnap.month + 36,
      policy: makeBasePolicy(),
      monthlyInflation: 3.0,
      prevMonthlyInflation: 3.0,
      policyRateTna: 40,
      reserveRequirementPct: 24,
      officialFx: 1000,
      fxGap: 10,
      itcrm: 98,
      activityIndex: 99,
      realWageIndex: 98,
      countryRiskBps: 900,
      commercialDebtStockUsdB: 8.0,
      boprealLiabilityUsdM: 3000,
      congressSupportPct: 52,
    });
    assert.equal(maturityTurn.boprealMaturedUsdM, 3000);
    assert.ok(maturityTurn.reservesDeltaUsdM <= -3000, 'Maturing BOPREAL must debit USD reserves');
    assert.equal(maturityTurn.nextState.boprealMaturitiesSchedule.length, 0);
    assert.equal(maturityTurn.nextState.boprealLastMaturityPaidUsdM, 3000);
  });
});
