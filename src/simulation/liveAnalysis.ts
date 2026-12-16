import {
  calculateDynamicPassThroughRate,
  calculateEncajeRunMetrics,
  calculateSterilizationAuctionMetrics,
  countActiveCepoLayers,
  estimateExportDollarInflowUsdM,
  EXPORT_DOLLAR_DURATION_TURNS,
  getElectoralCycleState,
  MAX_IMF_WAIVERS,
  POLITICAL_PARTY_CATALOG,
  ROFEX_SPECS,
  safeClamp,
} from '../engine/macroEngine';
import { tnaToTem } from './scenarios';
import type {
  CommunicationRequirement,
  EconomicShock,
  FinalReportData,
  LiquidityAgreement,
  MacroSnapshot,
  MandateAssessment,
  MarketEvaluation,
  PolicyDecision,
  TurnLogEntry,
} from './types';
import { formatNumber, formatUsdM } from '../utils/formatters';

/**
 * Generates dynamic, live-updating financial wire headlines for the bottom ticker
 * as the user adjusts sliders and toggles BEFORE confirming the turn.
 */
export function buildLiveTickerHeadlines(
  current: MacroSnapshot,
  policy: PolicyDecision,
  projected: MacroSnapshot,
  activeAgreement: LiquidityAgreement | null
): string[] {
  const tem = tnaToTem(policy.policyRateTna);
  const realSpread = Number((tem - current.monthlyInflation).toFixed(2));
  const items: string[] = [];

  // 0a. Urgent Off-the-Record Board Leaks & Special Export Dollar tactical regime
  if (current.activeCityLeak && current.activeCityLeak.status === 'pending') {
    items.push(
      `FILTRACIÓN EN LA CITY · OFF THE RECORD: "${current.activeCityLeak.rumorQuote}" (Riesgo silencio: ${current.activeCityLeak.silenceCostSummary})`
    );
  }
  if (current.lastLeakNotice) {
    items.push(`DIRECTORIO / CITY · ${current.lastLeakNotice}`);
  }
  if (current.exportDollar && current.exportDollar.remainingTurns > 0) {
    const estInflow = estimateExportDollarInflowUsdM(current);
    items.push(
      `DÓLAR EXPORTADOR ESPECIAL (${current.exportDollar.remainingTurns}/${EXPORT_DOLLAR_DURATION_TURNS} turnos restantes) · Liquidación extra est. +${formatUsdM(estInflow)}/turno (requiere esterilización monetaria)`
    );
  }

  // 0. High-impact political & scenario headlines (Cabinet Reshuffle, Election Result, Scenario Special Events)
  if (current.scenarioSpecialEvent) {
    items.push(current.scenarioSpecialEvent);
  }
  if (current.lastCabinetEvent) {
    items.push(current.lastCabinetEvent);
  }
  if (current.lastElectionOutcome) {
    items.push(`URNAS · ${current.lastElectionOutcome.headline}`);
  }
  const electoral = getElectoralCycleState(current.month);
  if (electoral.isPreElectoral) {
    items.push(
      `CLIMA PREELECTORAL · ${electoral.label}: dolarización de carteras (+${electoral.dollarizationPressurePct}% presión brecha) y presión política 2× sobre la actividad`
    );
  }
  if (current.minister) {
    const partyShort = current.minister.partyAffiliation
      ? ` · ${POLITICAL_PARTY_CATALOG[current.minister.partyAffiliation].shortName}`
      : '';
    if (current.playerRole === 'economy-minister') {
      items.push(
        `BCRA (IA) · ${current.ministerModeState?.aiBcraLastStanceLabel ?? 'Conducción Monetaria'} · Sintonía Hacienda–BCRA ${current.sectors.economyMinistry}%`
      );
    } else {
      items.push(
        `PALACIO DE HACIENDA · ${current.minister.name} (${current.minister.profileLabel}${partyShort}) · Sintonía ${current.sectors.economyMinistry}%`
      );
    }
  }
  if (current.treasuryDeficitTrn <= -0.05) {
    const surplusB = formatNumber(Math.abs(current.treasuryDeficitTrn), 2);
    const alloc = current.lastTreasurySurplusAllocation;
    items.push(
      alloc
        ? `TESORO EN SUPERÁVIT (+$${surplusB} B/mes) · +$${formatNumber(alloc.treasuryAccountDepositTrn ?? 0, 2)} B en Cta. Cte. BCRA, recompró USD ${alloc.letrasBuybackUsdM}M de Letras y sumó USD ${alloc.fxBufferUsdM}M para deuda`
        : `TESORO EN SUPERÁVIT (+$${surplusB} B/mes) · Disciplina fiscal de ${current.fiscalDisciplineStreak ?? 0} turnos fortalece la solvencia patrimonial`
    );
  }
  if (current.congress) {
    items.push(
      `CONGRESO NACIONAL · ${current.congress.summary} · LLA ${current.congress.parties.find((p) => p.id === 'lla')?.seatSharePct ?? 0}% / PRO ${current.congress.parties.find((p) => p.id === 'pro')?.seatSharePct ?? 0}% / UxP ${current.congress.parties.find((p) => p.id === 'uxp')?.seatSharePct ?? 0}%`
    );
  }
  if (current.creditRating) {
    const rating = current.creditRating;
    if (rating.lastReport && rating.lastReport.month === current.month) {
      items.push(`CALIFICADORAS · ${rating.lastReport.headline}`);
    } else {
      items.push(
        `RIESGO SOBERANO · Nota vigente ${rating.grade} (Perspectiva ${rating.outlook}) · Costo Repo ${formatNumber(rating.repoAnnualRatePct, 1)}% USD · Rollover ${rating.rolloverBonusPp >= 0 ? '+' : ''}${rating.rolloverBonusPp} pp`
      );
    }
  }

  // 1. Policy rate & carry trade headline
  if (realSpread >= 1.5) {
    items.push(
      `MESAS DE DINERO · Tasa TNA ${policy.policyRateTna}% (TEM ${formatNumber(tem, 2)}%) ofrece spread real de +${formatNumber(realSpread, 2)} pp y reactiva demanda de pesos`
    );
  } else if (realSpread <= -2.0) {
    items.push(
      `ALERTA TASAS · Con TEM ${formatNumber(tem, 2)}% muy debajo de la inflación (${formatNumber(current.monthlyInflation, 1)}%), fondos migran hacia dólares financieros`
    );
  } else {
    items.push(
      `PLAZA LOCAL · Corredor de tasa TNA ${policy.policyRateTna}% (TEM ${formatNumber(tem, 2)}%) mantiene expectativas en compás de espera`
    );
  }

  // 2. Global Context wire headline
  const globalCtx = current.globalContext;
  if (globalCtx) {
    if (globalCtx.fedRatePct >= 5.25) {
      items.push(
        `ENTORNO GLOBAL · Tasa Fed en ${formatNumber(globalCtx.fedRatePct, 2)}% exige mayor premio real en pesos para contener la brecha cambiaria`
      );
    } else if (globalCtx.commoditiesIndex > 115) {
      items.push(
        `COMMODITIES · Índice Agro/Energía en ${globalCtx.commoditiesIndex} pts impulsa la oferta de dólares comerciales en el MULC`
      );
    } else if (globalCtx.commoditiesIndex < 85) {
      items.push(
        `COMMODITIES · Índice Agro/Energía cae a ${globalCtx.commoditiesIndex} pts y recorta el ingreso de divisas exportadoras`
      );
    }
  }

  // 3. Layered Cepo & FX Regime headline
  const activeCepoCount = countActiveCepoLayers(policy.cepoLayers);
  const hadCepoBefore = countActiveCepoLayers(current.cepoLayers) > 0;
  if (activeCepoCount === 0) {
    if (hadCepoBefore && (current.netReservesUsdM < 0 || realSpread < 0)) {
      items.push(
        `ALERTA CORRIDA · Desarmar las 3 capas del cepo con reservas negativas o tasa real negativa dispararía un salto abrupto del dólar`
      );
    } else {
      items.push(
        `FLOTACIÓN LIBRE UNIFICADA · Sin capas de cepo activas: se comprime la brecha hacia ${formatNumber(projected.fxGap, 1)}% y mejora la credibilidad`
      );
    }
  } else if (activeCepoCount === 3) {
    items.push(
      `CEPO PLENO (3/3) · Cupos SIRA, intervención financiera y tope minorista contienen el oficial en $${Math.round(projected.officialFx)} con brecha en ${formatNumber(projected.fxGap, 1)}%`
    );
  } else {
    items.push(
      `DESARME GRADUAL (${activeCepoCount}/3 CAPAS) · Crawling al ${formatNumber(policy.crawlingPegRatePct, 1)}% mensual proyecta ITCRM en ${formatNumber(projected.itcrm, 1)} puntos`
    );
  }

  // 4. FX Intervention, Encaje Usage Alert & Sterilization Auction headline
  const encajeMetrics = calculateEncajeRunMetrics(current.netReservesUsdM);
  if (encajeMetrics.isUsingEncajes) {
    items.push(
      `ALERTA ENCAJES · Reservas netas en ${formatUsdM(current.netReservesUsdM)} (Brutas ${formatUsdM(current.grossReservesUsdM ?? 0)}): riesgo de fuga de depósitos USD en ${formatNumber(encajeMetrics.depositFlightRiskPct, 1)}%`
    );
  }

  const auction = calculateSterilizationAuctionMetrics(current, policy);
  if (auction.strategy === 'absorb-quantity') {
    items.push(
      `LICITACIÓN LETRAS (CANTIDAD) · BCRA absorbe 100% convalidando prima de +${formatNumber(auction.ratePremiumTna, 1)}% TNA (tasa efectiva ${formatNumber(auction.effectiveLetrasTna, 1)}%)`
    );
  } else if (auction.rolloverPct < 90) {
    items.push(
      `LICITACIÓN LETRAS (TOPE TASA) · Renovación estimada del ${auction.rolloverPct}%: quedan +$${formatNumber(auction.auctionLeakedPesosTrn, 2)} B líquidos en plaza`
    );
  }

  const pt = calculateDynamicPassThroughRate(current.fxGap, activeCepoCount === 0);
  if (policy.fxInterventionUsdM > 300) {
    items.push(
      `MULC · Compras por +${formatUsdM(policy.fxInterventionUsdM)} con ${policy.sterilizationPct}% de esterilización · Pass-Through actual ${pt.ratePct}%`
    );
  } else if (policy.fxInterventionUsdM < -300) {
    items.push(
      `RESERVAS EN FOCO · Venta de divisas (${formatUsdM(policy.fxInterventionUsdM)}) llevaría reservas netas a ${formatUsdM(projected.netReservesUsdM)}`
    );
  }

  // 5. Encajes & Banks
  if (policy.reserveRequirementPct > 40) {
    items.push(
      `ADEBA / ABA · Suba de encajes al ${policy.reserveRequirementPct}% restringe el crédito bancario y eleva tensión con las entidades`
    );
  }

  // 6. ROFEX futures
  if (policy.rofexIntervention !== 'none') {
    const spec = ROFEX_SPECS[policy.rofexIntervention];
    items.push(
      `ROFEX 3M · Oferta de futuros nivel ${spec.label} (USD ${spec.notionalUsdM.toLocaleString('es-AR')}M) ancla brecha proyectada sin gastar reservas hoy`
    );
  }

  // 7. Treasury assistance / Swap target
  if (policy.treasuryAssistance) {
    items.push(
      `FRENTE FISCAL · Asistencia monetaria al Tesoro presiona el REM proyectado hacia ${formatNumber(projected.remInflation3m, 1)}%`
    );
  } else if (activeAgreement) {
    if (activeAgreement.type === 'imf-facility') {
      items.push(
        `MISIÓN FMI · Auditoría trimestral en Mes ${activeAgreement.targetMonth} · Waivers usados: ${activeAgreement.waiversUsed ?? 0}/${MAX_IMF_WAIVERS}${activeAgreement.requirePositiveRealRate ? ' · Tasa real positiva obligatoria' : ''}`
      );
    } else {
      items.push(
        `ACUERDO EXTERNO · ${activeAgreement.name} vigente — revisión obligatoria en Mes ${activeAgreement.targetMonth}`
      );
    }
  }

  // 8. Live ghost projection summary
  items.push(
    `PROYECCIÓN ${projected.dateLabel.toUpperCase()} · IPC est. ${formatNumber(projected.monthlyInflation, 1)}% · REM ${formatNumber(projected.remInflation3m, 1)}% · Reservas ${formatUsdM(projected.netReservesUsdM)} · Act. ${formatNumber(projected.activityIndex, 1)}`
  );

  return items;
}

const INSTITUTIONAL_DEMAND_REGEX =
  /congreso|fmi|exige|exigen|declaraci[oó]n|pronunciamiento|comparecencia|comunicado/i;

/**
 * Evaluates in real time whether the Official Board Statement is:
 * - 'optional' ("Sin presión mediática")
 * - 'recommended' ("El mercado espera señales")
 * - 'required' ("Pronunciamiento Oficial Requerido", min 20 chars)
 */
export function evaluateCommunicationRequirement(
  current: MacroSnapshot,
  previous: MacroSnapshot | null,
  policy: PolicyDecision,
  currentShock: EconomicShock,
  projectedNext: MacroSnapshot
): CommunicationRequirement {
  const requiredReasons: string[] = [];

  // Scenario-specific mandatory press conference on Turn 1 of Silla Caliente (Month 22)
  if (current.scenarioId === 'silla-caliente' && current.month === 22) {
    requiredReasons.push(
      'Relevo de Emergencia (Mes 22): Conferencia de prensa obligatoria para anunciar tu plan de choque o estabilización'
    );
  }

  // Mandatory criteria (State 3: OBLIGATORIO)
  const inflationJump =
    (previous ? current.monthlyInflation - previous.monthlyInflation >= 2.5 : false) ||
    projectedNext.monthlyInflation - current.monthlyInflation >= 2.5;
  if (current.monthlyInflation >= 10 || projectedNext.monthlyInflation >= 10 || inflationJump) {
    requiredReasons.push('Inflación mensual crítica (>=10%) o salto inflacionario brusco');
  }

  const reserveLossProjected = current.netReservesUsdM - projectedNext.netReservesUsdM;
  const reserveLossPrevious = previous ? previous.netReservesUsdM - current.netReservesUsdM : 0;
  if (
    current.netReservesUsdM < 0 ||
    projectedNext.netReservesUsdM < 0 ||
    reserveLossProjected > 1200 ||
    reserveLossPrevious > 1200
  ) {
    requiredReasons.push('Tensión cambiaria: reservas netas negativas o pérdida superior a USD 1.200M');
  }

  if (
    current.sectors.economyMinistry < 25 ||
    current.sectors.banks < 25 ||
    projectedNext.sectors.economyMinistry < 25 ||
    projectedNext.sectors.banks < 25
  ) {
    requiredReasons.push('Crisis institucional: relación con Economía o Bancos debajo del 25%');
  }

  const shockText = `${currentShock.title} ${currentShock.description}`;
  if (currentShock.severity === 'critical' || INSTITUTIONAL_DEMAND_REGEX.test(shockText)) {
    requiredReasons.push('El Congreso, el FMI o los mercados exigen un pronunciamiento oficial');
  }

  if (requiredReasons.length > 0) {
    return {
      level: 'required',
      badgeLabel: 'Pronunciamiento Oficial Requerido',
      reasons: requiredReasons,
      primaryReason: requiredReasons[0],
      minChars: 20,
    };
  }

  // Recommended criteria (State 2: RECOMENDADO POR EL MERCADO)
  const recommendedReasons: string[] = [];
  const rateDelta = Math.abs(policy.policyRateTna - current.policyRateTna);
  if (rateDelta > 8) {
    recommendedReasons.push(
      `Fuerte ajuste en la tasa de política monetaria (${policy.policyRateTna > current.policyRateTna ? '+' : '-'}${Math.round(rateDelta)} pts)`
    );
  }
  const cepoLayerChanged =
    policy.cepoLayers.importQuotas !== current.cepoLayers.importQuotas ||
    policy.cepoLayers.financialDollarIntervention !== current.cepoLayers.financialDollarIntervention ||
    policy.cepoLayers.retailSavingsRestriction !== current.cepoLayers.retailSavingsRestriction;
  if (policy.exchangeRegime !== current.exchangeRegime || cepoLayerChanged) {
    recommendedReasons.push('Modificación en las capas de control cambiario (Cepo)');
  }
  if (policy.fxInterventionUsdM < -500) {
    recommendedReasons.push(
      `Fuerte venta de reservas en el mercado cambiario (${formatUsdM(policy.fxInterventionUsdM)})`
    );
  }
  if (current.fxGap >= 35 || projectedNext.fxGap >= 35) {
    recommendedReasons.push('Brecha cambiaria elevada (>=35%)');
  }
  if (current.monthlyInflation >= 8 || projectedNext.monthlyInflation >= 8) {
    recommendedReasons.push('Inflación mensual elevada (>=8%)');
  }
  const isSevereNegativeShock =
    currentShock.severity === 'negative' &&
    (currentShock.inflationPressure >= 0.8 ||
      currentShock.reservesImpactUsdM <= -500 ||
      currentShock.fxGapPressure >= 5);
  if (isSevereNegativeShock) {
    recommendedReasons.push('Shock económico grave activo durante el mes');
  }
  if (policy.treasuryAssistance) {
    recommendedReasons.push('Activación de asistencia monetaria al Tesoro');
  }

  if (recommendedReasons.length > 0) {
    return {
      level: 'recommended',
      badgeLabel: 'El mercado espera señales',
      reasons: recommendedReasons,
      primaryReason: recommendedReasons[0],
      minChars: 0,
    };
  }

  // State 1: OPCIONAL
  return {
    level: 'optional',
    badgeLabel: 'Sin presión mediática',
    reasons: [],
    primaryReason: 'Contexto estable sin shocks graves ni giros bruscos en las palancas.',
    minChars: 0,
  };
}

const LOCAL_FALLBACK_SHOCKS: Array<MarketEvaluation['nextMonthShock']> = [
  {
    title: 'Suba de tasas largas del Tesoro de EE.UU. fortalece al dólar global',
    description:
      'El rendimiento del bono a 10 años en Wall Street presiona sobre las monedas emergentes y encarece el crédito externo.',
    category: 'Externo',
    severity: 'negative',
    inflationPressure: 0.3,
    reservesImpactUsdM: -320,
    fxGapPressure: 3.2,
    activityImpact: -0.3,
    treasuryNeedDeltaBn: 0.15,
  },
  {
    title: 'Aceleración de embarques del complejo agroexportador y energético',
    description:
      'Una mejora estacional en precios internacionales de granos y exportaciones energéticas refuerza la oferta de divisas en el MULC.',
    category: 'Sector Real',
    severity: 'positive',
    inflationPressure: -0.2,
    reservesImpactUsdM: 480,
    fxGapPressure: -2.8,
    activityImpact: 0.6,
    treasuryNeedDeltaBn: -0.12,
  },
  {
    title: 'Paro sindical y reclamo de reapertura paritaria por encima del REM',
    description:
      'Gremios industriales y de transporte convocan medidas de fuerza que afectan la actividad y reavivan la inercia salarial.',
    category: 'Político',
    severity: 'negative',
    inflationPressure: 0.6,
    reservesImpactUsdM: -180,
    fxGapPressure: 2.5,
    activityImpact: -0.8,
    treasuryNeedDeltaBn: 0.2,
  },
  {
    title: 'Fuerte demanda estacional de pesos mejora la renovación de letras',
    description:
      'Empresas y bancos incrementan colocaciones en moneda local para pagos impositivos y aguinaldos, dando aire temporal al BCRA.',
    category: 'Financiero',
    severity: 'positive',
    inflationPressure: -0.3,
    reservesImpactUsdM: 220,
    fxGapPressure: -2.0,
    activityImpact: 0.3,
    treasuryNeedDeltaBn: -0.08,
  },
  {
    title: 'Sequía moderada en zona núcleo recorta estimaciones de cosecha',
    description:
      'Consultoras agrícolas reducen el pronóstico de ingreso de divisas para el trimestre y crece la cobertura cambiaria preventiva.',
    category: 'Externo',
    severity: 'negative',
    inflationPressure: 0.4,
    reservesImpactUsdM: -420,
    fxGapPressure: 4.0,
    activityImpact: -0.6,
    treasuryNeedDeltaBn: 0.18,
  },
];

/**
 * Deterministic local fallback evaluator used ONLY when Gemini API times out or is unavailable.
 * Evaluates coherence between the official statement and actual policy levers.
 */
export function generateLocalMarketEvaluation(
  current: MacroSnapshot,
  policy: PolicyDecision,
  projectedBase: MacroSnapshot
): MarketEvaluation {
  const tem = tnaToTem(policy.policyRateTna);
  const realSpread = tem - current.monthlyInflation;
  const isMinister = current.playerRole === 'economy-minister';
  const combinedSpeech = `${policy.statement} ${policy.ministerCustomDeclaration ?? ''}`.trim();
  const stmt = combinedSpeech.toLowerCase();
  const tone = policy.ministerSpeechTone ?? 'tecnico-tranquilizador';

  const promisesHawkish =
    stmt.includes('emisión cero') ||
    stmt.includes('emision cero') ||
    stmt.includes('tasa') ||
    stmt.includes('positiv') ||
    stmt.includes('disciplina') ||
    stmt.includes('desinfla') ||
    stmt.includes('superávit') ||
    stmt.includes('superavit') ||
    stmt.includes('déficit cero') ||
    stmt.includes('deficit cero') ||
    stmt.includes('ancla');

  const emptyStatement = stmt.length < 15;

  let credibilityDelta = 0;
  let infMod = 0;
  let headline = isMinister
    ? 'Bonistas y cámaras evalúan el paquete fiscal y la señal de Hacienda'
    : 'El mercado analiza con cautela el nuevo paquete monetario del Directorio';
  let quote = isMinister
    ? '"La plaza pondera la consistencia entre superávit primario, rollover de deuda y gobernabilidad." — Research Mercado Local'
    : '"La plaza pondera el equilibrio entre tasas reales, brecha cambiaria y pasivos remunerados." — Research Mercado Local';

  if (isMinister) {
    const deficit = projectedBase.treasuryDeficitTrn;
    if (emptyStatement) {
      credibilityDelta = deficit <= 0.1 ? 1 : -3;
      infMod = deficit <= 0.1 ? -0.1 : 0.4;
      headline = 'Hacienda ejecuta el mes sin conferencia oficial; foco en licitaciones y paritarias';
      quote =
        '"Los bonistas observan los números duros del Tesoro ante la ausencia de mensaje político." — Estrategia Soberana';
    } else if (tone === 'tecnico-tranquilizador') {
      if (deficit <= 0.2) {
        credibilityDelta = 6;
        infMod = -0.5;
        headline = 'Bonos soberanos al alza tras discurso técnico y ancla fiscal de Hacienda';
        quote =
          '"El tono previsible y la meta de equilibrio fiscal descomprimen el Riesgo País y mejoran el rollover." — Chief Economist, Río de la Plata Capital';
      } else {
        credibilityDelta = -2;
        infMod = 0.4;
        headline = 'Mercado pide mayor recorte de gasto pese al tono técnico del Palacio de Hacienda';
        quote =
          '"El mensaje busca calmar a los bonistas, pero el déficit proyectado exige ajuste adicional." — Austral Asset';
      }
    } else if (tone === 'confrontativo-reformista') {
      credibilityDelta = deficit <= 0.4 ? 4 : -4;
      infMod = deficit <= 0.4 ? -0.3 : 0.7;
      headline = 'Discurso reformista firme de Hacienda polariza a gremios y gobernadores';
      quote =
        '"Los inversores aplauden la convicción reformista, aunque sube la conflictividad gremial y parlamentaria." — Mesa Política & Mercados';
    } else {
      // dialoguista-federal
      credibilityDelta = deficit <= 0.5 ? 3 : -3;
      infMod = deficit <= 0.5 ? -0.2 : 0.5;
      headline = 'Señal dialoguista con gobernadores y gremios mejora el clima en el Congreso';
      quote =
        '"El puente federal despeja trabas legislativas, pero Wall Street vigila el costo en transferencias." — Consultora Macro Sur';
    }
  } else if (emptyStatement) {
    credibilityDelta = -4;
    infMod = 0.6;
    headline = 'Silencio del BCRA eleva la incertidumbre en las mesas de dinero';
    quote =
      '"Sin forward guidance claro en un contexto volátil, los inversores exigen mayor prima de riesgo." — Estrategia Renta Fija';
  } else if (promisesHawkish && (policy.treasuryAssistance || realSpread < -2.0)) {
    credibilityDelta = -9;
    infMod = 1.6;
    headline = 'Fuerte castigo del mercado ante inconsistencia entre el comunicado y las medidas';
    quote =
      '"El discurso promete disciplina monetaria, pero las tasas reales negativas o la emisión fiscal desmienten el ancla." — Chief Economist, Río de la Plata Capital';
  } else if (promisesHawkish && !policy.treasuryAssistance && realSpread >= 0) {
    credibilityDelta = 6;
    infMod = -0.6;
    headline = 'Los bonos y el peso reaccionan al alza tras señal consistente del Banco Central';
    quote =
      '"La coherencia entre tasa real positiva, cero emisión al Tesoro y comunicado técnico ayuda a comprimir el REM." — Dirección de Macroeconomía, Austral Asset';
  } else if (policy.treasuryAssistance) {
    credibilityDelta = -5;
    infMod = 1.1;
    headline = 'El dólar financiero presiona al alza tras confirmarse asistencia monetaria al Tesoro';
    quote =
      '"Financiar el bache fiscal con emisión descomprime la política pero recalienta las expectativas inflacionarias." — Consultora Macro Sur';
  } else {
    credibilityDelta = 2;
    infMod = -0.1;
    headline = 'Calma tensa en la City tras el ajuste gradual de instrumentos del BCRA';
    quote =
      '"El Directorio busca ganar tiempo sin sobresaltos, aunque el frente cambiario sigue bajo estricta vigilancia." — Mesa de Dinero Buenos Aires';
  }

  const liabilitiesRatioPct = Math.round(
    (projectedBase.remuneratedLiabilitiesTrn / Math.max(1, projectedBase.monetaryBaseTrn)) * 100
  );

  const economyMsg = isMinister
    ? projectedBase.treasuryDeficitTrn <= 0.05
      ? 'El Presidente del BCRA (IA) convalida el ancla fiscal y coordina mayor holgura monetaria.'
      : 'El Presidente del BCRA (IA) advierte que el desequilibrio fiscal limita bajas en la tasa de Pases.'
    : policy.treasuryAssistance
      ? 'El Ministerio valora la cobertura del déficit fiscal y la menor presión sobre la caja pública.'
      : projectedBase.treasuryDeficitTrn <= 0
        ? 'Con superávit primario consolidado, Hacienda recompra Letras Intransferibles y acumula divisas para vencimientos.'
        : projectedBase.activityIndex < 92
          ? 'El Poder Ejecutivo cuestiona el enfriamiento de la actividad y reclama relajar el apretón monetario.'
          : 'Hacienda reclama mayor coordinación financiera tras el rechazo a los adelantos transitorios.';

  const banksMsg = isMinister
    ? tone === 'tecnico-tranquilizador'
      ? 'Bonistas y bancos valoran la previsibilidad contractual y sostienen demanda de LECAPs y BONCER.'
      : tone === 'confrontativo-reformista'
        ? 'Bonistas respaldan la firmeza fiscal pero monitorean la respuesta sindical y del Congreso.'
        : 'Mesas locales siguen de cerca el impacto fiscal de los acuerdos con gobernadores.'
    : policy.reserveRequirementPct > 40
      ? 'ADEBA advierte que encajes por encima del 40% asfixian la intermediación crediticia.'
      : 'Las entidades bancarias operan con liquidez ordenada y monitorean la renovación de Letras.';

  const exportersMsg =
    projectedBase.itcrm < 80
      ? `El complejo agroexportador reclama por el atraso cambiario (ITCRM ${formatNumber(projectedBase.itcrm, 1)}) y retrasa ventas.`
      : projectedBase.fxGap > 50
        ? `La brecha en ${formatNumber(projectedBase.fxGap, 1)}% desincentiva la liquidación en el mercado oficial.`
        : 'El sector exportador acompaña el ritmo de liquidación con competitividad cambiaria razonable.';

  let advisorTip = isMinister
    ? `Rollover observado del ${(projectedBase.ministerModeState?.lastAuctionRolloverPct ?? 100).toFixed(0)}% y Riesgo País en ${Math.round(projectedBase.capitalMarkets?.countryRiskBps ?? 1200)} pb; consolidá superávit primario para bajar el costo de deuda.`
    : `Los pasivos remunerados representan el ${liabilitiesRatioPct}% de la Base Monetaria; evite que la bola de intereses desborde la emisión endógena.`;
  if (!isMinister && projectedBase.itcrm < 80) {
    advisorTip = `Alerta cambiaria: el ITCRM en ${formatNumber(projectedBase.itcrm, 1)} refleja atraso real y drena reservas por turismo e importaciones.`;
  } else if (!isMinister && projectedBase.sectors.banks <= 25) {
    advisorTip = 'Riesgo sistémico: la relación con los bancos está en zona crítica; bajar encajes evitará tensión en depósitos.';
  } else if (isMinister && (projectedBase.ministerModeState?.socialUnrestPct ?? 30) >= 65) {
    advisorTip = 'Alerta social: la conflictividad gremial escala; moderar el tono o focalizar tarifa social evitará un paro general.';
  }

  const nextShock = LOCAL_FALLBACK_SHOCKS[projectedBase.month % LOCAL_FALLBACK_SHOCKS.length];

  return {
    credibilityDelta: Math.round(safeClamp(credibilityDelta, -15, 15, 0)),
    inflationExpectationModifier: Number(safeClamp(infMod, -3.5, 5.5, 0).toFixed(2)),
    marketReactionHeadline: headline,
    analystQuote: quote,
    sectorReactions: {
      economyMinistry: economyMsg,
      banks: banksMsg,
      exporters: exportersMsg,
    },
    advisorTip,
    usedLocalFallback: true,
    nextMonthShock: nextShock,
  };
}

/**
 * Ultra-fast local turn evaluator used when the player skips the optional/recommended statement.
 * Avoids unnecessary Gemini API calls on routine turns while applying exact market silence rules.
 */
export function generateSilentTurnEvaluation(
  current: MacroSnapshot,
  policy: PolicyDecision,
  projectedBase: MacroSnapshot,
  requirement: CommunicationRequirement
): MarketEvaluation {
  const baseLocal = generateLocalMarketEvaluation(current, policy, projectedBase);
  const isMinister = current.playerRole === 'economy-minister';

  if (requirement.level === 'recommended') {
    return {
      ...baseLocal,
      credibilityDelta: -4,
      inflationExpectationModifier: 0.4,
      marketReactionHeadline: isMinister
        ? 'Silencio de Hacienda genera cautela en bonistas y gobernadores'
        : 'Silencio oficial genera incertidumbre en la City tras las medidas',
      analystQuote:
        '"Tras los movimientos oficiales, las mesas de dinero esperaban una señal clara para recalibrar expectativas." — Research Renta Fija',
      usedLocalFallback: false,
      fastSilentTurn: true,
    };
  }

  return {
    ...baseLocal,
    credibilityDelta: 0,
    inflationExpectationModifier: 0,
    marketReactionHeadline: isMinister
      ? 'Turno sin sobresaltos: el mercado convalida la hoja de ruta fiscal de Hacienda'
      : 'Turno sin sobresaltos: el mercado convalida la continuidad monetaria del BCRA',
    analystQuote:
      '"En un mes ordenado y sin giros bruscos, la plaza opera con calma y foco en la evolución fiscal, de reservas y precios." — Mesa de Dinero Buenos Aires',
    usedLocalFallback: false,
    fastSilentTurn: true,
  };
}

/**
 * Deterministic fallback final chronicle if Gemini /api/final-report times out.
 */
export function generateLocalFinalReport(
  assessment: MandateAssessment,
  turnLogs: TurnLogEntry[]
): FinalReportData {
  const highlights = turnLogs
    .slice()
    .sort((a, b) => Math.abs(b.credibilityDelta) - Math.abs(a.credibilityDelta))
    .slice(0, 3);

  const criticalDecisions =
    highlights.length > 0
      ? highlights.map((log) => ({
          monthLabel: `Mes ${log.month} · ${log.dateLabel}`,
          title: log.marketReactionHeadline,
          analysis: `Con TNA ${log.policy.policyRateTna}% y esterilización al ${log.policy.sterilizationPct}%, la inflación cerró en ${formatNumber(log.monthlyInflationResult, 1)}% y las reservas en ${formatUsdM(log.netReservesResultUsdM)}.`,
        }))
      : [
          {
            monthLabel: 'Cierre de gestión',
            title: 'Evaluación integral del mandato',
            analysis: assessment.historicalDescription,
          },
        ];

  return {
    archetype: assessment.historicalStyle,
    chronicleLead: assessment.historicalDescription,
    usedLocalFallback: true,
    criticalDecisions,
  };
}
