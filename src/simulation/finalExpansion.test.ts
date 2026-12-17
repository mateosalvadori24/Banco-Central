import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateBaseTurn,
  createHistoricalCrisisScenario,
  evaluateMandateStatus,
  sanitizeSnapshot,
} from '../engine/macroEngine';
import {
  createInitialCabinetDynamicsState,
  createInitialGeopoliticsState,
  createInitialMicroStreetState,
  evaluateCabinetAndPresidencyTurn,
  evaluateGeopoliticsAndCarryTradeTurn,
  evaluateManagementWhitePaper,
  evaluateMicroStreetAndSectoralConflictsTurn,
  mapGradeToThreeAgencies,
  resolveCabinetSummitChoice,
  resolvePresidentialPressureChoice,
  resolveSectoralConflictChoice,
} from '../engine/finalExpansionEngine';
import { createLiquidityAgreement, HISTORICAL_CRISIS_LIST } from './scenarios';
import { createDefaultEconomyMinisterPolicy } from '../engine/aiCounterpart';
import type { ElectoralCycleState, HistoricalCrisisId, PolicyDecision } from './types';

function makeElectoralCycle(overrides: Partial<ElectoralCycleState> = {}): ElectoralCycleState {
  return {
    isPreElectoral: false,
    isElectionMonth: false,
    electionType: null,
    nextElectionType: 'legislative',
    nextElectionMonth: 24,
    monthsUntilElection: 18,
    label: 'Sin elecciones próximas',
    dollarizationPressurePct: 0,
    ...overrides,
  };
}

function makePolicy(overrides: Partial<PolicyDecision> = {}): PolicyDecision {
  return {
    policyRateTna: 48,
    reserveRequirementPct: 25,
    crawlingPegRatePct: 2.0,
    fxInterventionUsdM: 0,
    sterilizationPct: 60,
    sterilizationStrategy: 'fix-rate',
    rofexIntervention: 'none',
    treasuryAssistance: false,
    exchangeRegime: 'free-float',
    cepoLayers: {
      importQuotas: false,
      financialDollarIntervention: false,
      retailSavingsRestriction: false,
    },
    statement: '',
    ...overrides,
  };
}

describe('Final Expansion — 1. Geopolítica, 3 Calificadoras, MSCI y Carry Trade', () => {
  it('mapea las 3 calificadoras (Moody’s, S&P, Fitch) y activa Default Selectivo (SD) cerrando líneas comerciales', () => {
    const normal = mapGradeToThreeAgencies('B+', false);
    assert.equal(normal.moodys, 'B2');
    assert.equal(normal.sp, 'B+');
    assert.equal(normal.fitch, 'B+');

    const sd = mapGradeToThreeAgencies('B+', true);
    assert.equal(sd.sp, 'SD');
    assert.equal(sd.fitch, 'RD');

    const prev = createInitialGeopoliticsState({ month: 4 });
    const res = evaluateGeopoliticsAndCarryTradeTurn({
      prev,
      nextMonth: 5,
      creditGrade: 'CCC',
      netReservesUsdM: -3200,
      treasuryDeficitTrn: 1.8,
      fxGap: 62,
      monthlyInflation: 9.5,
      realRateDiffPct: -2.0,
      crawlingPegRatePct: 2.0,
      activeCepoLayersCount: 3,
      cepoStockDebtRestriction: true,
      chinaSwapActive: false,
      chinaSwapExpandedTranches: 0,
      pbocTrancheActive: false,
      chinaTradeDealSigned: false,
      electoralCycle: makeElectoralCycle(),
      politicalTension: 60,
      fedRatePct: 5.0,
      wasReprofiled: true,
    });

    assert.equal(res.nextGeopolitics.selectiveDefaultActive, true);
    assert.equal(res.nextGeopolitics.tradeLinesClosed, true);
    assert.equal(res.nextGeopolitics.msciStatus, 'standalone');
    assert.equal(res.nextGeopolitics.agencies.sp, 'SD');
    assert.ok(res.countryRiskDeltaBps >= 200);
  });

  it('reclasifica a MSCI Mercado Emergente cada 6 turnos con flujos pasivos (+USD 800M..1500M) y compresión de Riesgo País', () => {
    const prev = createInitialGeopoliticsState({
      month: 5,
      netReservesUsdM: 1200,
      fxGap: 25,
      monthlyInflation: 4.5,
    });
    assert.equal(prev.msciStatus, 'frontera');

    const res = evaluateGeopoliticsAndCarryTradeTurn({
      prev,
      nextMonth: 6,
      creditGrade: 'B+',
      ratingAction: 'upgrade',
      netReservesUsdM: 7500,
      treasuryDeficitTrn: -0.2,
      fxGap: 5.0,
      monthlyInflation: 1.9,
      realRateDiffPct: 1.8,
      crawlingPegRatePct: 1.0,
      activeCepoLayersCount: 0,
      cepoStockDebtRestriction: false,
      chinaSwapActive: false,
      chinaSwapExpandedTranches: 0,
      pbocTrancheActive: false,
      chinaTradeDealSigned: false,
      electoralCycle: makeElectoralCycle(),
      politicalTension: 28,
      fedRatePct: 4.25,
    });

    assert.equal(res.nextGeopolitics.msciStatus, 'emergente');
    assert.ok(
      res.nextGeopolitics.msciLastInflowUsdM >= 800 &&
        res.nextGeopolitics.msciLastInflowUsdM <= 1500
    );
    assert.ok(res.countryRiskDeltaBps <= -150);
    assert.ok(res.reservesDeltaUsdM >= 800);
  });

  it('eleva tensión Washington–Beijing al activar Swap PBOC / acuerdo Asia y endurece metas trimestrales FMI', () => {
    const prev = createInitialGeopoliticsState({ month: 3 });
    const res = evaluateGeopoliticsAndCarryTradeTurn({
      prev,
      nextMonth: 4,
      creditGrade: 'B-',
      netReservesUsdM: 500,
      treasuryDeficitTrn: 0.2,
      fxGap: 18,
      monthlyInflation: 3.5,
      realRateDiffPct: 0.5,
      crawlingPegRatePct: 2.0,
      activeCepoLayersCount: 1,
      cepoStockDebtRestriction: false,
      chinaSwapActive: true,
      chinaSwapExpandedTranches: 2,
      pbocTrancheActive: true,
      chinaTradeDealSigned: true,
      electoralCycle: makeElectoralCycle(),
      politicalTension: 40,
      fedRatePct: 4.75,
    });

    assert.ok(res.nextGeopolitics.washingtonBeijingTensionPct >= 65);
    assert.equal(res.nextGeopolitics.imfTargetHardeningActive, true);
    assert.ok(res.nextGeopolitics.imfExtraReserveTargetUsdM >= 350);

    // End-to-end check inside calculateBaseTurn hardening active IMF agreement target
    const scenario = createHistoricalCrisisScenario('historical-deficit-cero-2024');
    const imf = createLiquidityAgreement('imf-facility', 1, scenario.initialState.netReservesUsdM, 0);
    const snapWithChina = sanitizeSnapshot({
      ...scenario.initialState,
      chinaSwapFreeUse: {
        active: true,
        notionalUsdM: 5000,
        activatedMonth: 1,
        expiresMonth: 12,
        monthlyImportShieldUsdM: 420,
        renewalsCount: 0,
        expandedTranches: 2,
        lastNotice: null,
      },
      activeSwapTranches: ['pboc-tranche-1'],
    });
    const turn = calculateBaseTurn(
      snapWithChina,
      makePolicy({ policyRateTna: 55, crawlingPegRatePct: 2.0 }),
      scenario.initialShock,
      {
        trailingMonthlyInflations: [8.0, 7.0, 6.0],
        unsterilizedLagQueueTrn: [0, 0, 0],
        activeRofexContracts: [],
        activeAgreement: imf,
        disableRandomBlackSwans: true,
      }
    );
    assert.ok((turn.nextBaseSnapshot.geopolitics?.washingtonBeijingTensionPct ?? 0) >= 50);
    assert.ok(
      (turn.nextActiveAgreement?.targetNetReservesUsdM ?? 0) > (imf.targetNetReservesUsdM ?? 0)
    );
  });

  it('acumula Carry Trade con tasa real positiva + crawl lento y desarma abruptamente ante ruido electoral o shock externo', () => {
    const prev = createInitialGeopoliticsState({ month: 2 });
    const inflowTurn = evaluateGeopoliticsAndCarryTradeTurn({
      prev,
      nextMonth: 3,
      creditGrade: 'B',
      netReservesUsdM: 2500,
      treasuryDeficitTrn: 0,
      fxGap: 10,
      monthlyInflation: 2.2,
      realRateDiffPct: 2.8,
      crawlingPegRatePct: 1.0,
      activeCepoLayersCount: 0,
      cepoStockDebtRestriction: false,
      chinaSwapActive: false,
      chinaSwapExpandedTranches: 0,
      pbocTrancheActive: false,
      chinaTradeDealSigned: false,
      electoralCycle: makeElectoralCycle(),
      politicalTension: 25,
      fedRatePct: 4.5,
    });
    assert.ok(inflowTurn.nextGeopolitics.carryTradeMonthlyFlowUsdM > 0);
    assert.ok(inflowTurn.nextGeopolitics.carryTradeStockUsdM > prev.carryTradeStockUsdM);

    const unwindTurn = evaluateGeopoliticsAndCarryTradeTurn({
      prev: { ...inflowTurn.nextGeopolitics, carryTradeStockUsdM: 3500 },
      nextMonth: 4,
      creditGrade: 'B',
      netReservesUsdM: 2500,
      treasuryDeficitTrn: 0,
      fxGap: 18,
      monthlyInflation: 2.8,
      realRateDiffPct: 2.0,
      crawlingPegRatePct: 1.0,
      activeCepoLayersCount: 0,
      cepoStockDebtRestriction: false,
      chinaSwapActive: false,
      chinaSwapExpandedTranches: 0,
      pbocTrancheActive: false,
      chinaTradeDealSigned: false,
      electoralCycle: makeElectoralCycle({ isPreElectoral: true, monthsUntilElection: 2 }),
      politicalTension: 72,
      fedRatePct: 5.75,
      blackSwanId: 'super-dollar-fed',
    });
    assert.equal(unwindTurn.nextGeopolitics.carryTradeUnwindActive, true);
    assert.ok(unwindTurn.nextGeopolitics.carryTradeMonthlyFlowUsdM < -400);
    assert.ok(unwindTurn.reservesDeltaUsdM < -300);
    assert.ok(unwindTurn.fxGapDeltaPp >= 1.5);
  });
});

describe('Final Expansion — 2. Microeconomía de la Calle, Costo Argentino y Conflictos Sectoriales', () => {
  it('canaliza dólares del colchón (Canuto) hacia Argendólares con Blanqueo/competencia de monedas y estabilidad', () => {
    const prev = createInitialMicroStreetState({
      scenarioId: 'historical-deficit-cero-2024',
      itcrm: 98,
    });
    const res = evaluateMicroStreetAndSectoralConflictsTurn({
      prev,
      nextMonth: 4,
      itcrm: 98,
      monthlyInflation: 2.4,
      fxGap: 9.0,
      credibility: 68,
      policy: makePolicy(),
      prevEncajePct: 25,
      prevRetentionsPct: 25,
      blanqueoExecutedCount: 1,
      currencyCompetitionEnabled: true,
      isHarvestSeason: false,
      freightDeregulationInTransition: false,
      banksRelation: 72,
      walletEncajePct: 10,
    });

    assert.ok(res.nextMicroStreet.lastMonthChanneledUsdB > 1.0);
    assert.ok(res.nextMicroStreet.argendollarsDepositsUsdB > prev.argendollarsDepositsUsdB);
    assert.ok(res.nextMicroStreet.mattressDollarsUsdB < prev.mattressDollarsUsdB);
    assert.ok(res.reservesDeltaUsdM > 0);
    assert.ok(res.activityDeltaPts > 0);
  });

  it('activa alerta de Costo Argentino cuando ITCRM < 85 drenando divisas por turismo y golpeando PyMEs', () => {
    const prev = createInitialMicroStreetState({ itcrm: 92 });
    const res = evaluateMicroStreetAndSectoralConflictsTurn({
      prev,
      nextMonth: 5,
      itcrm: 74,
      monthlyInflation: 2.6,
      fxGap: 14,
      credibility: 55,
      policy: makePolicy(),
      prevEncajePct: 25,
      prevRetentionsPct: 20,
      blanqueoExecutedCount: 0,
      currencyCompetitionEnabled: false,
      isHarvestSeason: false,
      freightDeregulationInTransition: false,
      banksRelation: 70,
      walletEncajePct: 10,
    });

    assert.equal(res.nextMicroStreet.costInDollarsAlert, true);
    assert.ok(res.nextMicroStreet.outboundTourismDrainUsdM >= 250);
    assert.ok(res.nextMicroStreet.pymeCompetitivenessPenaltyPts > 0.3);
    assert.ok(res.reservesDeltaUsdM < -200);
    assert.ok(res.activityDeltaPts < 0);
  });

  it('dispara y resuelve los 3 conflictos sectoriales (Camioneros, La Bancaria y Lockout Mesa de Enlace)', () => {
    const baseMicro = createInitialMicroStreetState({ itcrm: 96 });
    const defaultMp = createDefaultEconomyMinisterPolicy();

    // 1) Paro de Camioneros (suba brusca ICL)
    const camioneros = evaluateMicroStreetAndSectoralConflictsTurn({
      prev: baseMicro,
      nextMonth: 4,
      itcrm: 96,
      monthlyInflation: 4.5,
      fxGap: 15,
      credibility: 50,
      policy: makePolicy({
        ministerPolicy: {
          ...defaultMp,
          taxMatrix: { ...defaultMp.taxMatrix!, combustiblesTaxPct: 125 },
        },
      }),
      prevEncajePct: 25,
      prevRetentionsPct: 22,
      blanqueoExecutedCount: 0,
      currencyCompetitionEnabled: false,
      isHarvestSeason: false,
      freightDeregulationInTransition: false,
      banksRelation: 70,
      walletEncajePct: 10,
    });
    assert.equal(camioneros.nextMicroStreet.activeConflict?.type, 'camioneros-transporte');
    assert.ok(camioneros.inflationDeltaPp >= 0.5);

    // 2) Huelga de La Bancaria (salto brusco de encajes)
    const bancaria = evaluateMicroStreetAndSectoralConflictsTurn({
      prev: baseMicro,
      nextMonth: 4,
      itcrm: 96,
      monthlyInflation: 3.5,
      fxGap: 15,
      credibility: 50,
      policy: makePolicy({ reserveRequirementPct: 38 }),
      prevEncajePct: 25,
      prevRetentionsPct: 22,
      blanqueoExecutedCount: 0,
      currencyCompetitionEnabled: false,
      isHarvestSeason: false,
      freightDeregulationInTransition: false,
      banksRelation: 60,
      walletEncajePct: 10,
    });
    assert.equal(bancaria.nextMicroStreet.activeConflict?.type, 'la-bancaria');
    assert.ok(bancaria.banksDeltaPts < 0);

    // 3) Lockout Agropecuario (Mesa de Enlace) + resolución interactiva
    const lockout = evaluateMicroStreetAndSectoralConflictsTurn({
      prev: baseMicro,
      nextMonth: 4,
      itcrm: 80,
      monthlyInflation: 3.5,
      fxGap: 15,
      credibility: 50,
      policy: makePolicy({
        ministerPolicy: { ...defaultMp, agroRetentionsPct: 32 },
      }),
      prevEncajePct: 25,
      prevRetentionsPct: 22,
      blanqueoExecutedCount: 0,
      currencyCompetitionEnabled: false,
      isHarvestSeason: true,
      freightDeregulationInTransition: false,
      banksRelation: 70,
      walletEncajePct: 10,
    });
    assert.equal(lockout.nextMicroStreet.activeConflict?.type, 'mesa-de-enlace-lockout');
    assert.ok((lockout.nextMicroStreet.activeConflict?.silobolsaRetainedUsdM ?? 0) >= 440);

    const scenario = createHistoricalCrisisScenario('historical-deficit-cero-2024');
    const snapWithConflict = sanitizeSnapshot({
      ...scenario.initialState,
      microStreet: lockout.nextMicroStreet,
    });
    const negotiated = resolveSectoralConflictChoice(snapWithConflict, 'negotiate-concession');
    assert.equal(negotiated.updatedSnapshot.microStreet?.activeConflict, null);
    assert.ok(negotiated.updatedSnapshot.netReservesUsdM > snapWithConflict.netReservesUsdM);

    const heldFirm = resolveSectoralConflictChoice(snapWithConflict, 'hold-firm');
    assert.equal(heldFirm.updatedSnapshot.microStreet?.activeConflict, null);
    assert.ok(heldFirm.updatedSnapshot.credibility > snapWithConflict.credibility);
  });
});

describe('Final Expansion — 3. Dinámica de Gabinete, Luna de Miel y Casa Rosada', () => {
  it('agota la luna de miel, activa presión presidencial si imagen < 35% cerca de elecciones y dispara Cumbre Mesa Chica trimestral', () => {
    const initCab = createInitialCabinetDynamicsState({ month: 1 });
    assert.equal(initCab.honeymoonMonthsLeft, 6);

    const turn9 = evaluateCabinetAndPresidencyTurn({
      prev: {
        ...initCab,
        honeymoonMonthsLeft: 0,
        presidentialApprovalPct: 31,
      },
      nextMonth: 9,
      monthlyInflation: 7.5,
      prevMonthlyInflation: 6.0,
      activityIndex: 89,
      realWageIndex: 86,
      fxGap: 50,
      electoralCycle: makeElectoralCycle({ isPreElectoral: true, monthsUntilElection: 3 }),
      playerRole: 'economy-minister',
    });

    assert.equal(turn9.nextCabinet.presidentialPressureActive, true);
    assert.equal(turn9.nextCabinet.presidentialDemand?.status, 'pending');
    assert.equal(turn9.nextCabinet.activeSummit?.status, 'pending');

    const scenario = createHistoricalCrisisScenario('historical-deficit-cero-2024');
    const snap = sanitizeSnapshot({
      ...scenario.initialState,
      playerRole: 'economy-minister',
      cabinetDynamics: turn9.nextCabinet,
    });

    const summitRes = resolveCabinetSummitChoice(snap, 'concede');
    assert.equal(summitRes.updatedSnapshot.cabinetDynamics?.activeSummit?.status, 'conceded');
    assert.ok(summitRes.updatedSnapshot.treasuryDeficitTrn > snap.treasuryDeficitTrn);

    const pressureRes = resolvePresidentialPressureChoice(summitRes.updatedSnapshot, 'refuse');
    assert.equal(pressureRes.updatedSnapshot.cabinetDynamics?.presidentialDemand?.status, 'refused');
    assert.ok(pressureRes.updatedSnapshot.credibility > summitRes.updatedSnapshot.credibility);
  });
});

describe('Final Expansion — 4. Escenarios Históricos (2002/2016/2018/2024) y Libro Blanco de Gestión', () => {
  it('inicializa y ejecuta turnos en los 4 escenarios históricos para ambos roles (BCRA y Ministro)', () => {
    assert.equal(HISTORICAL_CRISIS_LIST.length, 4);
    for (const crisis of HISTORICAL_CRISIS_LIST) {
      for (const role of ['bcra-president', 'economy-minister'] as const) {
        const cfg = createHistoricalCrisisScenario(crisis.id as HistoricalCrisisId);
        const startSnap = sanitizeSnapshot({
          ...cfg.initialState,
          playerRole: role,
        });
        assert.ok(startSnap.geopolitics);
        assert.ok(startSnap.microStreet);
        assert.ok(startSnap.cabinetDynamics);

        const turn = calculateBaseTurn(
          startSnap,
          makePolicy({
            policyRateTna: startSnap.policyRateTna,
            crawlingPegRatePct: 2.0,
            exchangeRegime: startSnap.exchangeRegime,
            cepoLayers: startSnap.cepoLayers,
            ministerPolicy: createDefaultEconomyMinisterPolicy(),
          }),
          cfg.initialShock,
          {
            trailingMonthlyInflations: [startSnap.monthlyInflation, startSnap.monthlyInflation],
            unsterilizedLagQueueTrn: [0, 0, 0],
            activeRofexContracts: [],
            activeAgreement: null,
            disableRandomBlackSwans: true,
          }
        );
        assert.equal(turn.nextBaseSnapshot.month, startSnap.month + 1);
        assert.equal(turn.nextBaseSnapshot.playerRole, role);
        assert.ok(Number.isFinite(turn.nextBaseSnapshot.monthlyInflation));
        assert.ok(Number.isFinite(turn.nextBaseSnapshot.netReservesUsdM));
      }
    }
  });

  it('genera el Libro Blanco de Gestión con matriz Día 1 vs. Cierre, arquetipo doctrinal y código Seed exportable', () => {
    const cfg = createHistoricalCrisisScenario('historical-deficit-cero-2024');
    const init = sanitizeSnapshot({ ...cfg.initialState });
    const end = sanitizeSnapshot({
      ...cfg.initialState,
      month: 49,
      dateLabel: 'Dic 2027',
      monthlyInflation: 1.2,
      policyRateTna: 30,
      policyRateTem: 2.5,
      netReservesUsdM: 9200,
      fxGap: 3.5,
      activityIndex: 105.4,
      treasuryDeficitTrn: -0.35,
      credibility: 84,
      exchangeRegime: 'free-float',
      cepoLayers: {
        importQuotas: false,
        financialDollarIntervention: false,
        retailSavingsRestriction: false,
      },
      capitalMarkets: {
        ...init.capitalMarkets!,
        countryRiskBps: 420,
      },
      geopolitics: {
        ...init.geopolitics!,
        agencies: mapGradeToThreeAgencies('BB-', false),
        msciStatus: 'emergente',
      },
    });
    const mid = sanitizeSnapshot({
      ...cfg.initialState,
      month: 24,
      monthlyInflation: 2.0,
      policyRateTna: 36,
      policyRateTem: 3.0,
    });
    const assessment = evaluateMandateStatus(end, [], 'standard', cfg.id);
    assert.equal(assessment.outcome, 'victory');
    const wp = evaluateManagementWhitePaper({
      initialState: init,
      finalState: end,
      history: [init, mid, end],
      turnLogs: [],
      assessment,
      totalScore: 890,
      scenarioName: cfg.name,
      competitiveSeed: 'ARG-2024-PRO',
    });

    assert.equal(wp.comparisonRows.length, 9);
    assert.equal(wp.archetypeId, 'estabilizador-ortodoxo');
    assert.equal(wp.seedCode, 'ARG-2024-PRO');
    assert.ok(wp.exportableText.includes('LIBRO BLANCO DE GESTIÓN'));
    assert.ok(wp.exportableText.includes('ARG-2024-PRO'));
    assert.ok(wp.exportableText.includes('Estabilizador Ortodoxo'));
  });
});
