import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createDefaultEconomyMinisterPolicy } from '../engine/aiCounterpart';
import {
  calculateBaseTurn,
  createInitialStructuralWave4,
  enactObrasSocialesDeregulation,
  evaluateStructuralWave4Turn,
  isArgentineWinterMonth,
  launchEnergyPipelineScheme,
  negotiateCiadiSettlementTranche,
  normalizeStructuralWave4State,
  sanitizeSnapshot,
} from '../engine/macroEngine';
import { HISTORICAL_CRISIS_CATALOG } from './scenarios';
import type { EconomicShock, PolicyDecision } from './types';

const NEUTRAL_SHOCK: EconomicShock = {
  id: 'wave4-neutral-shock',
  title: 'Jornada sin shocks externos',
  description: 'Entorno estable para validar mecánicas estructurales Ola 4.',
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
    cnvCryptoTightening: 'libre',
    ministerPolicy: createDefaultEconomyMinisterPolicy(),
    statement: 'Política macroeconómica consistente para pruebas Ola 4.',
    ...overrides,
  };
}

describe('5 Mecánicas de Realismo Estructural Argentino (Ola 4)', () => {
  it('1. Balanza Energética & Vaca Muerta: winter LNG drain under bottleneck and RIGI pipeline maturation jump', () => {
    assert.equal(isArgentineWinterMonth(6), true);
    assert.equal(isArgentineWinterMonth(7), true);
    assert.equal(isArgentineWinterMonth(8), true);
    assert.equal(isArgentineWinterMonth(2), false);

    const snap = sanitizeSnapshot({
      ...HISTORICAL_CRISIS_CATALOG['historical-cepo-2016'].initialState,
      playerRole: 'economy-minister',
    });
    const policy = makeBasePolicy({
      ministerPolicy: {
        ...createDefaultEconomyMinisterPolicy(),
        publicWorksPct: 20,
      },
    });

    // Winter month with bottlenecked ducts and cut public works triggers LNG import drain
    const winterRes = evaluateStructuralWave4Turn({
      prev: createInitialStructuralWave4(snap),
      nextMonth: 7,
      policy,
      ministerPolicy: policy.ministerPolicy,
      officialFx: snap.officialFx,
      financialFx: snap.financialFx,
      fxGap: snap.fxGap,
      itcrm: snap.itcrm,
      monthlyInflation: snap.monthlyInflation,
      politicalTension: snap.politicalTension,
      credibility: snap.credibility,
      countryRiskBps: snap.capitalMarkets?.countryRiskBps ?? 1200,
      cabinetCrisisActive: false,
      corteSupremaReclamosCount: 0,
      activeRigiProjectsCount: 0,
      hasRigiVacaMuertaActive: false,
      isEconomyMinisterRole: true,
    });
    assert.equal(winterRes.nextState.winterLngImportActive, true);
    assert.ok(winterRes.nextState.winterLngImportDrainUsdM > 0);
    assert.ok(winterRes.reservesDeltaUsdM < 0);
    assert.equal(winterRes.nextState.energyBottleneckAlert, true);

    // Launch RIGI pipeline infrastructure (12m, +USD 6.8B/yr) and advance to maturation
    const launched = launchEnergyPipelineScheme(snap, 'rigi-infra');
    assert.equal(launched.executed, true);
    let w4 = normalizeStructuralWave4State(
      launched.updatedSnapshot.structuralWave4,
      launched.updatedSnapshot
    );
    assert.equal(w4.energyPipelineScheme, 'rigi-infra');
    assert.equal(w4.energyPipelineMaturationTurnsRemaining, 12);

    let lastRes = winterRes;
    for (let m = 2; m <= 13; m += 1) {
      lastRes = evaluateStructuralWave4Turn({
        prev: w4,
        nextMonth: m,
        policy,
        ministerPolicy: policy.ministerPolicy,
        officialFx: snap.officialFx,
        financialFx: snap.financialFx,
        fxGap: snap.fxGap,
        itcrm: snap.itcrm,
        monthlyInflation: snap.monthlyInflation,
        politicalTension: snap.politicalTension,
        credibility: snap.credibility,
        countryRiskBps: 1000,
        cabinetCrisisActive: false,
        corteSupremaReclamosCount: 0,
        activeRigiProjectsCount: 1,
        hasRigiVacaMuertaActive: true,
        isEconomyMinisterRole: true,
      });
      w4 = lastRes.nextState;
    }

    assert.equal(w4.energyPipelineMatured, true);
    assert.equal(w4.capacidadEvacuacionDuctos, 100);
    assert.ok(w4.balanzaEnergeticaAnual >= 8.0);
    assert.ok(lastRes.reservesDeltaUsdM >= 500);
  });

  it('2. Apertura Comercial Asimétrica: cutting input tariffs lifts productivity safely, while opening final goods with low ITCRM spikes SME closures', () => {
    const snap = sanitizeSnapshot({
      ...HISTORICAL_CRISIS_CATALOG['historical-cepo-2016'].initialState,
      playerRole: 'economy-minister',
    });
    const baseW4 = createInitialStructuralWave4(snap);

    // Scenario A: Cut inputs/capital tariffs to 2%, keep final goods at 20%
    const safeInputsPolicy = createDefaultEconomyMinisterPolicy();
    safeInputsPolicy.tariffsInputsCapitalPct = 2;
    safeInputsPolicy.tariffsFinalGoodsPct = 20;

    const safeRes = evaluateStructuralWave4Turn({
      prev: baseW4,
      nextMonth: 2,
      policy: makeBasePolicy({ ministerPolicy: safeInputsPolicy }),
      ministerPolicy: safeInputsPolicy,
      officialFx: snap.officialFx,
      financialFx: snap.financialFx,
      fxGap: snap.fxGap,
      itcrm: 98,
      monthlyInflation: snap.monthlyInflation,
      politicalTension: 40,
      credibility: 55,
      countryRiskBps: 1100,
      cabinetCrisisActive: false,
      corteSupremaReclamosCount: 0,
      activeRigiProjectsCount: 0,
      hasRigiVacaMuertaActive: false,
      isEconomyMinisterRole: true,
    });
    assert.ok(safeRes.activityDeltaPts > 0);
    assert.ok(safeRes.inflationDeltaPp < 0);
    assert.ok(safeRes.uiaDeltaPts > 0);
    assert.equal(safeRes.nextState.finalGoodsImportSurgeUsdM, 0);

    // Scenario B: Slash final consumer goods tariffs to 4% with appreciated ITCRM = 82
    const shockFinalsPolicy = createDefaultEconomyMinisterPolicy();
    shockFinalsPolicy.tariffsInputsCapitalPct = 14;
    shockFinalsPolicy.tariffsFinalGoodsPct = 4;

    const shockRes = evaluateStructuralWave4Turn({
      prev: baseW4,
      nextMonth: 2,
      policy: makeBasePolicy({ ministerPolicy: shockFinalsPolicy }),
      ministerPolicy: shockFinalsPolicy,
      officialFx: snap.officialFx,
      financialFx: snap.financialFx,
      fxGap: snap.fxGap,
      itcrm: 82,
      monthlyInflation: snap.monthlyInflation,
      politicalTension: 40,
      credibility: 55,
      countryRiskBps: 1100,
      cabinetCrisisActive: false,
      corteSupremaReclamosCount: 0,
      activeRigiProjectsCount: 0,
      hasRigiVacaMuertaActive: false,
      isEconomyMinisterRole: true,
    });
    assert.ok(shockRes.inflationDeltaPp < 0, 'opening final goods accelerates short-term disinflation');
    assert.ok(shockRes.nextState.finalGoodsImportSurgeUsdM >= 180);
    assert.ok(shockRes.nextState.smeClosuresIndex > baseW4.smeClosuresIndex);
    assert.ok(shockRes.nextState.urbanUnemploymentDeltaPp > 0);
    assert.ok(shockRes.uiaDeltaPts < 0);
    assert.ok(shockRes.socialUnrestDeltaPts > 0);
  });

  it('3. Dólar Cripto USDT 24/7 & CNV tightening: reacts first to cabinet crisis and widens spread + mis-invoicing under CNV restrictions', () => {
    const snap = sanitizeSnapshot({
      ...HISTORICAL_CRISIS_CATALOG['historical-cepo-2016'].initialState,
      playerRole: 'bcra-president',
    });
    const baseW4 = createInitialStructuralWave4(snap);

    const calmRes = evaluateStructuralWave4Turn({
      prev: baseW4,
      nextMonth: 2,
      policy: makeBasePolicy({ cnvCryptoTightening: 'libre' }),
      officialFx: 1000,
      financialFx: 1120,
      fxGap: 12,
      itcrm: 100,
      monthlyInflation: 3.0,
      politicalTension: 38,
      credibility: 60,
      countryRiskBps: 1000,
      cabinetCrisisActive: false,
      corteSupremaReclamosCount: 0,
      activeRigiProjectsCount: 0,
      hasRigiVacaMuertaActive: false,
      isEconomyMinisterRole: false,
    });

    const restrictedCrisisRes = evaluateStructuralWave4Turn({
      prev: baseW4,
      nextMonth: 2,
      policy: makeBasePolicy({ cnvCryptoTightening: 'restriccion-rampas' }),
      officialFx: 1000,
      financialFx: 1120,
      fxGap: 12,
      itcrm: 100,
      monthlyInflation: 3.0,
      politicalTension: 72,
      credibility: 48,
      countryRiskBps: 1350,
      cabinetCrisisActive: true,
      corteSupremaReclamosCount: 2,
      activeRigiProjectsCount: 0,
      hasRigiVacaMuertaActive: false,
      isEconomyMinisterRole: false,
    });

    assert.ok(
      restrictedCrisisRes.nextState.dolarCriptoUsdtFx > calmRes.nextState.dolarCriptoUsdtFx + 100
    );
    assert.ok(
      restrictedCrisisRes.nextState.cryptoSpreadVsMepPct > calmRes.nextState.cryptoSpreadVsMepPct + 8
    );
    assert.ok(restrictedCrisisRes.nextState.tradeMisInvoicingDrainUsdM >= 175);
    assert.ok(restrictedCrisisRes.reservesDeltaUsdM <= -175);
    assert.ok(restrictedCrisisRes.fxGapDeltaPp < 0, 'regulated MEP gap is artificially suppressed');
    assert.equal(restrictedCrisisRes.nextState.cryptoAlert, true);
  });

  it('4. Obras Sociales Sindicales & Prepagas: deregulation cuts union war chest with immediate CGT spike; decree freeze causes shortages while freeing creates catch-up IPC', () => {
    const snap = sanitizeSnapshot({
      ...HISTORICAL_CRISIS_CATALOG['historical-cepo-2016'].initialState,
      playerRole: 'economy-minister',
    });
    const dereg = enactObrasSocialesDeregulation(snap);
    assert.equal(dereg.executed, true);
    const w4Dereg = normalizeStructuralWave4State(
      dereg.updatedSnapshot.structuralWave4,
      dereg.updatedSnapshot
    );
    assert.equal(w4Dereg.obrasSocialesDeregulated, true);
    assert.ok(w4Dereg.unionWarChestPct < 90);

    // Decree freeze holds CPI temporarily but degrades private health solvency to shortage
    let w4Freeze = w4Dereg;
    const freezePolicy = createDefaultEconomyMinisterPolicy();
    freezePolicy.prepagaPricingMode = 'pisadas-decreto';
    let freezeTurnRes;
    for (let i = 0; i < 3; i += 1) {
      freezeTurnRes = evaluateStructuralWave4Turn({
        prev: w4Freeze,
        nextMonth: 2 + i,
        policy: makeBasePolicy({ ministerPolicy: freezePolicy }),
        ministerPolicy: freezePolicy,
        officialFx: 1000,
        financialFx: 1150,
        fxGap: 15,
        itcrm: 98,
        monthlyInflation: 4.5,
        politicalTension: 45,
        credibility: 55,
        countryRiskBps: 1100,
        cabinetCrisisActive: false,
        corteSupremaReclamosCount: 0,
        activeRigiProjectsCount: 0,
        hasRigiVacaMuertaActive: false,
        isEconomyMinisterRole: true,
      });
      w4Freeze = freezeTurnRes.nextState;
    }
    assert.ok(freezeTurnRes && freezeTurnRes.inflationDeltaPp < 0);
    assert.equal(w4Freeze.medicalShortageAlert, true);
    assert.ok(w4Freeze.prepagaPriceLagPct > 20);

    // Freeing prepagas after lag triggers one-off core CPI jump & restores solvency
    const freePolicy = createDefaultEconomyMinisterPolicy();
    freePolicy.prepagaPricingMode = 'libre';
    const freeRes = evaluateStructuralWave4Turn({
      prev: w4Freeze,
      nextMonth: 5,
      policy: makeBasePolicy({ ministerPolicy: freePolicy }),
      ministerPolicy: freePolicy,
      officialFx: 1000,
      financialFx: 1150,
      fxGap: 15,
      itcrm: 98,
      monthlyInflation: 4.0,
      politicalTension: 45,
      credibility: 55,
      countryRiskBps: 1100,
      cabinetCrisisActive: false,
      corteSupremaReclamosCount: 0,
      activeRigiProjectsCount: 0,
      hasRigiVacaMuertaActive: false,
      isEconomyMinisterRole: true,
    });
    assert.ok(freeRes.nextState.lastPrepagaCoreIpcJumpPp >= 0.45);
    assert.ok(
      freeRes.nextState.privateHealthSystemSolvencyPct > w4Freeze.privateHealthSystemSolvencyPct
    );
  });

  it('5. Litigios Internacionales (CIADI / NY-Londres) & Seguridad Jurídica: tranche settlement lowers RP/liabilities, while retroactive retention hikes penalize Legal Certainty permanently', () => {
    const snap = sanitizeSnapshot({
      ...HISTORICAL_CRISIS_CATALOG['historical-cepo-2016'].initialState,
      playerRole: 'economy-minister',
    });
    const beforeW4 = normalizeStructuralWave4State(snap.structuralWave4, snap);
    const beforeRp = snap.capitalMarkets?.countryRiskBps ?? 1200;

    // Immediate tranche settlement
    const settled = negotiateCiadiSettlementTranche(snap);
    assert.equal(settled.executed, true);
    const afterW4 = normalizeStructuralWave4State(
      settled.updatedSnapshot.structuralWave4,
      settled.updatedSnapshot
    );
    assert.ok(afterW4.pasivosContingentesUsdB < beforeW4.pasivosContingentesUsdB - 2.0);
    assert.equal(afterW4.seguridadJuridica, Math.min(98, beforeW4.seguridadJuridica + 7));
    assert.equal(
      settled.updatedSnapshot.capitalMarkets?.countryRiskBps,
      Math.max(220, beforeRp - 45)
    );

    // Retroactive rule break: lower retentions to 12%, then hike back to 24%
    const lowRetState: typeof afterW4 = {
      ...afterW4,
      lowestRetentionsAvgSeenPct: 12,
    };
    const hikePolicy = createDefaultEconomyMinisterPolicy();
    hikePolicy.agroRetentionsPct = 24;
    hikePolicy.litigationStrategy = 'litigar-dilatar';

    const retroRes = evaluateStructuralWave4Turn({
      prev: lowRetState,
      nextMonth: 3,
      policy: makeBasePolicy({ ministerPolicy: hikePolicy }),
      ministerPolicy: hikePolicy,
      officialFx: 1000,
      financialFx: 1150,
      fxGap: 15,
      itcrm: 98,
      monthlyInflation: 3.5,
      politicalTension: 45,
      credibility: 55,
      countryRiskBps: 1100,
      cabinetCrisisActive: false,
      corteSupremaReclamosCount: 0,
      activeRigiProjectsCount: 0,
      hasRigiVacaMuertaActive: false,
      isEconomyMinisterRole: true,
    });
    assert.ok(retroRes.nextState.retroactiveRuleChangesCount >= 1);
    assert.ok(retroRes.nextState.seguridadJuridica < lowRetState.seguridadJuridica);
    assert.ok(retroRes.nextState.permanentInvestmentHurdleBps >= 30);
    assert.ok(retroRes.countryRiskDeltaBps > 0);
  });

  it('6. Full calculateBaseTurn integration preserves Wave 4 top-level mirrors cleanly for both BCRA and Minister roles', () => {
    const bcraSnap = sanitizeSnapshot({
      ...HISTORICAL_CRISIS_CATALOG['historical-cepo-2016'].initialState,
      playerRole: 'bcra-president',
    });
    const baseCtx = {
      trailingMonthlyInflations: [bcraSnap.monthlyInflation],
      unsterilizedLagQueueTrn: [],
      activeRofexContracts: [],
      activeAgreement: null,
    };
    const bcraRes = calculateBaseTurn(
      bcraSnap,
      makeBasePolicy({ cnvCryptoTightening: 'parking-cnv' }),
      NEUTRAL_SHOCK,
      baseCtx
    );
    const bcraNext = bcraRes.nextBaseSnapshot;
    assert.ok(bcraNext.structuralWave4);
    assert.equal(bcraNext.dolarCriptoUsdtFx, bcraNext.structuralWave4.dolarCriptoUsdtFx);
    assert.equal(bcraNext.balanzaEnergeticaAnual, bcraNext.structuralWave4.balanzaEnergeticaAnual);
    assert.equal(
      bcraNext.capacidadEvacuacionDuctos,
      bcraNext.structuralWave4.capacidadEvacuacionDuctos
    );
    assert.equal(bcraNext.seguridadJuridica, bcraNext.structuralWave4.seguridadJuridica);
    assert.equal(bcraNext.structuralWave4.cnvCryptoTightening, 'parking-cnv');

    const minSnap = sanitizeSnapshot({
      ...HISTORICAL_CRISIS_CATALOG['historical-cepo-2016'].initialState,
      playerRole: 'economy-minister',
    });
    const minPolicy = createDefaultEconomyMinisterPolicy();
    minPolicy.tariffsInputsCapitalPct = 4;
    minPolicy.tariffsFinalGoodsPct = 10;
    minPolicy.litigationStrategy = 'negociar-quita';
    const ministerRes = calculateBaseTurn(
      minSnap,
      makeBasePolicy({ ministerPolicy: minPolicy }),
      NEUTRAL_SHOCK,
      baseCtx
    );
    const ministerNext = ministerRes.nextBaseSnapshot;
    assert.ok(ministerNext.structuralWave4);
    assert.equal(ministerNext.structuralWave4.tariffsInputsCapitalPct, 4);
    assert.equal(ministerNext.structuralWave4.tariffsFinalGoodsPct, 10);
    assert.equal(ministerNext.structuralWave4.litigationStrategy, 'negociar-quita');
  });
});
