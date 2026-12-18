import type {
  EventRoleCompatibility,
  MacroSnapshot,
  PlayerRole,
  SystemicEventDefinition,
  SystemicEventOption,
  WorldSeedMutators,
} from '../simulation/types';

function rolesFromCompatibility(compat: EventRoleCompatibility): PlayerRole[] {
  if (compat === 'BCRA') return ['bcra-president'];
  if (compat === 'MINISTRO') return ['economy-minister'];
  return ['bcra-president', 'economy-minister'];
}

function roleTag(
  role: PlayerRole,
  bcraTag: string,
  ministerTag: string
): string {
  return role === 'bcra-president' ? bcraTag : ministerTag;
}

export const EVENTS_POOL_THEMATIC_GROUPS = [
  { key: 'cambiario-monetario', label: 'Frente Cambiario y Monetario', expectedCount: 6 },
  { key: 'fiscal-federal-empresas', label: 'Frente Fiscal, Federal y Empresas Públicas', expectedCount: 5 },
  { key: 'sector-real-agro-energia', label: 'Sector Real, Agro, Energía e Industria', expectedCount: 5 },
  { key: 'sindical-social-previsional', label: 'Frente Sindical, Social y Previsional', expectedCount: 5 },
  { key: 'judicial-institucional-geopolitico', label: 'Frente Judicial, Institucional y Geopolítico', expectedCount: 5 },
  { key: 'cisnes-negros', label: 'Cisnes Negros de Alta Tensión', expectedCount: 3 },
  { key: 'cisnes-blancos', label: 'Cisnes Blancos y Oportunidades Positivas', expectedCount: 3 },
] as const;

export const EVENTS_POOL_COUNT = 32;

/**
 * Catálogo estructural de 32 eventos argentinos divididos en 7 frentes temáticos.
 * - Cero disparadores por mes fijo: elegibilidad 100% dinámica por estado macro y mutadores.
 * - Cada evento ofrece exactamente 3 opciones con trade-offs reales sobre PBI/EMAE,
 *   inflación, reservas, brecha, Riesgo País, caja CUT, gobernabilidad e imagen presidencial.
 */
export const EVENTS_POOL_32: SystemicEventDefinition[] = [
  // ============================================================================
  // 1. FRENTE CAMBIARIO Y MONETARIO (6 eventos)
  // ============================================================================
  {
    id: 'pool-silobolsas-retencion',
    category: 'CAMBIARIO',
    thematicFront: 'cambiario-monetario',
    severity: 'warning',
    isUnique: false,
    cooldownTurns: 12,
    roleCompatibility: 'AMBOS',
    eligibleRoles: rolesFromCompatibility('AMBOS'),
    title: 'El campo frena liquidaciones y acopia soja en silobolsas a la espera de un salto cambiario',
    summary:
      'Con la brecha tensionada y expectativa de deslizamiento superior a la tasa en pesos, productores y acopiadores retienen grano en los campos y secan la oferta diaria de dólares en el MULC.',
    sourceDesk: 'Bolsa de Comercio de Rosario · Mesa de Divisas',
    baseWeight: 1.15,
    mutatorMultipliers: {
      climaCiclo: { LA_NINA_SEVERA: 1.25, NEUTRO: 1.0, COSECHA_RECORD: 0.9 },
      contextoGlobal: { SHOCK_EXTERNO_FED: 1.2, ESTABLE: 1.0, VIENTO_DE_COLA: 0.85 },
    },
    isEligible: (s: MacroSnapshot) =>
      s.fxGap >= 10 || (s.silobolsasStock ?? 12) >= 11 || s.netReservesUsdM < 6500,
    computeStateAffinity: (s) => {
      const silo = s.silobolsasStock ?? 12;
      if (silo >= 18 || s.fxGap >= 30) {
        return {
          multiplier: 2.0,
          reason: `Stock retenido elevado (${silo.toFixed(1)} Mt) con brecha en ${s.fxGap.toFixed(1)}%.`,
        };
      }
      return {
        multiplier: 1.15,
        reason: 'Productores arbitran tasa en pesos contra expectativa de devaluación.',
      };
    },
    buildOptions: (role): SystemicEventOption[] => [
      {
        id: 'subir-tasa-real-agro',
        label:
          role === 'bcra-president'
            ? 'Subir la Tasa Real en Pesos para Encarecer el Acopio'
            : 'Coordinar Suba de Tasa Real con el BCRA y Letras Cortas',
        jurisdictionTag: roleTag(role, 'POLÍTICA MONETARIA BCRA', 'COORDINACIÓN FINANCIERA'),
        description:
          'Volvés a hacer rentable la colocación en pesos frente a esperar una devaluación, acelerando ventas graduales en el MULC a costa de enfriar el crédito interno.',
        tradeOffSummary:
          'Reservas +USD 480M · Silobolsas -3,2 Mt · Brecha -2,4 pp · EMAE -0,4% · IPC -0,2 pp',
        tone: 'sky',
        effects: {
          netReservesUsdM: 480,
          silobolsasStock: -3.2,
          fxGap: -2.4,
          emaeDeltaPct: -0.4,
          activityIndex: -0.7,
          monthlyInflation: -0.2,
          credibility: 3,
        },
      },
      {
        id: 'ventana-dolar-diferencial',
        label: 'Habilitar Ventana Temporal de Dólar Agro Diferencial (30 Días)',
        jurisdictionTag: roleTag(role, 'ESQUEMA CAMBIARIO MULC', 'DECRETO COMERCIO EXTERIOR'),
        description:
          'Destrabás una oleada rápida de dólares comerciales en el corto plazo, pero emitís pesos a tipo de cambio más alto y generás expectativa de futuras prórrogas.',
        tradeOffSummary:
          'Reservas +USD 920M · Silobolsas -6,5 Mt · IPC +0,6 pp · Credibilidad -5 · Imagen -2%',
        tone: 'amber',
        effects: {
          netReservesUsdM: 920,
          silobolsasStock: -6.5,
          monthlyInflation: 0.6,
          remInflation3m: 0.4,
          credibility: -5,
          presidentialApprovalDeltaPct: -2,
          cajaCUT: 0.18,
        },
        followUpEventId: 'subfacturacion-aduanera-masiva',
        followUpDelayRange: [3, 5],
        followUpHint: 'Riesgo diferido: brechas múltiples incentivan maniobras aduaneras en 3–5 turnos.',
      },
      {
        id: 'endurecer-control-crediticio-agro',
        label: 'Endurecer Control Crediticio a Productores con Stock en Silobolsas',
        jurisdictionTag: roleTag(role, 'NORMATIVA COM. "A" BCRA', 'PRESIÓN TRIBUTARIA ARCA'),
        description:
          'Encarecés el financiamiento bancario a quienes retengan más del 5% de la cosecha. Forzás liquidaciones de corto plazo pero chocás de frente con la Mesa de Enlace.',
        tradeOffSummary:
          'Reservas +USD 340M · Silobolsas -2,4 Mt · EMAE -0,3% · Gobernabilidad -4% · Imagen -3%',
        tone: 'red',
        effects: {
          netReservesUsdM: 340,
          silobolsasStock: -2.4,
          emaeDeltaPct: -0.3,
          activityIndex: -0.5,
          politicalTension: 7,
          governabilityDeltaPct: -4,
          presidentialApprovalDeltaPct: -3,
          seguridadJuridica: -4,
        },
      },
    ],
  },

  {
    id: 'pool-corrida-billeteras-viernes',
    category: 'CAMBIARIO',
    thematicFront: 'cambiario-monetario',
    severity: 'critical',
    isUnique: false,
    cooldownTurns: 12,
    roleCompatibility: 'BCRA',
    eligibleRoles: rolesFromCompatibility('BCRA'),
    title: 'Corrida en billeteras virtuales (Money Market) un viernes a la tarde dispara el dólar cripto USDT',
    summary:
      'Tras rumores en redes sobre liquidez de FCI T+0, ahorristas minoristas rescatan pesos masivamente desde cuentas remuneradas hacia dólar cripto USDT 24/7, recalentando la apertura cambiaria del lunes.',
    sourceDesk: 'City Porteña · Fintech & Mercado Cripto 24/7',
    baseWeight: 1.05,
    mutatorMultipliers: {
      climaSocialPolitico: { CONFLICTIVIDAD_ALTA: 1.3, EQUILIBRADO: 1.0, CONSENSUAL: 0.75 },
      contextoGlobal: { SHOCK_EXTERNO_FED: 1.25, ESTABLE: 1.0, VIENTO_DE_COLA: 0.8 },
    },
    isEligible: (s) => s.fxGap >= 12 || s.monthlyInflation >= 3.2 || s.credibility < 75,
    computeStateAffinity: (s) => ({
      multiplier: s.fxGap >= 28 || s.credibility < 50 ? 1.9 : 1.15,
      reason: `Sensibilidad minorista en cuentas remuneradas con brecha en ${s.fxGap.toFixed(1)}%.`,
    }),
    buildOptions: (): SystemicEventOption[] => [
      {
        id: 'subir-encajes-fci-mm',
        label: 'Subir Encajes a FCI Money Market para Secar Pesos Transaccionales',
        jurisdictionTag: 'DIRECTORIO BCRA · ENCAJES',
        description:
          'Inmovilizás liquidez inmediata de las billeteras virtuales antes de que corra al dólar financiero, aunque reducís el rendimiento al ahorrista y contraés consumo de corto plazo.',
        tradeOffSummary:
          'Brecha -3,6 pp · IPC -0,2 pp · EMAE -0,4% · Imagen -3% · Credibilidad +3',
        tone: 'sky',
        effects: {
          fxGap: -3.6,
          monthlyInflation: -0.2,
          emaeDeltaPct: -0.4,
          activityIndex: -0.8,
          presidentialApprovalDeltaPct: -3,
          credibility: 3,
          politicalTension: 3,
        },
      },
      {
        id: 'intervenir-futuros-rofex',
        label: 'Intervenir Agresivamente en Curva de Futuros ROFEX',
        jurisdictionTag: 'MESA DE DINERO BCRA · ROFEX',
        description:
          'Anclás las expectativas de devaluación de fin de mes vendiendo contratos a término sin gastar billetes hoy, pero asumiendo riesgo de emisión si la corrida se profundiza.',
        tradeOffSummary:
          'Brecha -4,2 pp · Riesgo País +25 pb · Reservas -USD 140M · Credibilidad -2',
        tone: 'amber',
        effects: {
          fxGap: -4.2,
          countryRiskBps: 25,
          netReservesUsdM: -140,
          credibility: -2,
          remInflation3m: -0.2,
        },
      },
      {
        id: 'conferencia-atril-billeteras',
        label: 'Dar Conferencia de Prensa de Emergencia en El Atril Ratificando Liquidez',
        jurisdictionTag: 'COMUNICACIÓN INSTITUCIONAL BCRA',
        description:
          'Salís a respaldar la solvencia del sistema financiero sin tocar regulaciones ni quemar reservas. Si tu credibilidad es sólida el ruido cede; si es baja el mercado duda.',
        tradeOffSummary:
          'Reservas USD 0 · Brecha -1,5 pp · Credibilidad +4 · Imagen +2% · Riesgo País -15 pb',
        tone: 'emerald',
        effects: {
          fxGap: -1.5,
          credibility: 4,
          presidentialApprovalDeltaPct: 2,
          countryRiskBps: -15,
          politicalTension: -2,
        },
      },
    ],
  },

  {
    id: 'pool-vencimiento-lecaps-baja-renovacion',
    category: 'CAMBIARIO',
    thematicFront: 'cambiario-monetario',
    severity: 'critical',
    isUnique: false,
    cooldownTurns: 11,
    roleCompatibility: 'MINISTRO',
    eligibleRoles: rolesFromCompatibility('MINISTRO'),
    title: 'Vencimiento concentrado de LECAPs con baja renovación: bancos exigen tasa o cobertura CER',
    summary:
      'Las mesas de bancos comerciales y fondos locales condicionan el rollover de la licitación quincenal del Tesoro a una prima extra de rendimiento o al regreso de títulos indexados por inflación.',
    sourceDesk: 'Secretaría de Finanzas · Licitación Primaria',
    baseWeight: 1.15,
    mutatorMultipliers: {
      contextoGlobal: { SHOCK_EXTERNO_FED: 1.25, ESTABLE: 1.0, VIENTO_DE_COLA: 0.85 },
    },
    isEligible: (s) => s.monthlyInflation >= 2.2 || s.remuneratedLiabilitiesTrn >= 4 || s.fxGap >= 10,
    computeStateAffinity: (s) => ({
      multiplier: s.treasuryDeficitTrn > 0.2 || s.fxGap >= 25 ? 1.85 : 1.15,
      reason: `Concentración de vencimientos en pesos y demanda bancaria de prima real.`,
    }),
    buildOptions: (): SystemicEventOption[] => [
      {
        id: 'convalidar-tasa-alta-lecap',
        label: 'Convalidar Tasa Alta en LECAPs para Asegurar 100% de Rollover',
        jurisdictionTag: 'TESORO · LICITACIÓN DEUDA',
        description:
          'Evitás que sobren pesos hacia el dólar pagando una tasa efectiva superior, pero incrementás la carga financiera futura y enfriás la actividad privada.',
        tradeOffSummary:
          'Brecha -2,8 pp · Riesgo País -20 pb · EMAE -0,4% · Déficit +$0,22 B · Credibilidad +3',
        tone: 'sky',
        effects: {
          fxGap: -2.8,
          countryRiskBps: -20,
          emaeDeltaPct: -0.4,
          activityIndex: -0.7,
          treasuryDeficitTrn: 0.22,
          credibility: 3,
        },
      },
      {
        id: 'emitir-boncer-indexado',
        label: 'Emitir BONCER Indexado por Inflación para Estirar Plazos',
        jurisdictionTag: 'FINANZAS · CURVA CER',
        description:
          'Lográs financiamiento a 18–24 meses sin subir tanto la tasa nominal hoy, pero atás el stock de deuda pública al IPC futuro y perdés margen si la inflación rebota.',
        tradeOffSummary:
          'Caja CUT +$0,35 B · Riesgo País +15 pb · REM +0,3 pp · Brecha -1,2 pp',
        tone: 'amber',
        effects: {
          cajaCUT: 0.35,
          countryRiskBps: 15,
          remInflation3m: 0.3,
          fxGap: -1.2,
          credibility: -1,
        },
      },
      {
        id: 'usar-liquidez-cut',
        label: 'Cubrir el Descalce Usando Liquidez de la Caja Única del Tesoro (CUT)',
        jurisdictionTag: 'TESORERÍA GENERAL · CUT',
        description:
          'Rechazás convalidar tasas abusivas cancelando el remanente en efectivo desde tus depósitos fiscales. Protegés la curva de tasas, pero reducís el colchón líquido del Tesoro.',
        tradeOffSummary:
          'Caja CUT -$0,75 B · Brecha +2,2 pp · EMAE +0,2% · Credibilidad +2 · Riesgo País +10 pb',
        tone: 'emerald',
        effects: {
          cajaCUT: -0.75,
          fxGap: 2.2,
          emaeDeltaPct: 0.2,
          activityIndex: 0.4,
          credibility: 2,
          countryRiskBps: 10,
        },
      },
    ],
  },

  {
    id: 'pool-filtracion-desacuerdo-bcra-hacienda',
    category: 'CAMBIARIO',
    thematicFront: 'cambiario-monetario',
    severity: 'warning',
    isUnique: false,
    cooldownTurns: 13,
    roleCompatibility: 'AMBOS',
    eligibleRoles: rolesFromCompatibility('AMBOS'),
    title: 'Se filtra un fuerte desacuerdo entre el BCRA y el Palacio de Hacienda sobre la pauta cambiaria',
    summary:
      'Portales económicos publican un documento interno con diferencias sobre el ritmo del crawling peg y el nivel de tasas reales, desatando cobertura cambiaria en futuros y bonos dollar-linked.',
    sourceDesk: 'Off the Record · Reconquista 266 / Hipólito Yrigoyen 250',
    baseWeight: 1.0,
    mutatorMultipliers: {
      climaSocialPolitico: { CONFLICTIVIDAD_ALTA: 1.35, EQUILIBRADO: 1.0, CONSENSUAL: 0.7 },
    },
    isEligible: (s) => (s.counterpartRivalry?.frictionScore ?? 30) >= 20 || s.fxGap >= 12,
    computeStateAffinity: (s) => ({
      multiplier: (s.counterpartRivalry?.frictionScore ?? 30) >= 45 ? 2.1 : 1.1,
      reason: `Fricción interna en Mesa Económica (${s.counterpartRivalry?.frictionScore ?? 30}/100) amplifica rumores cambiarios.`,
    }),
    buildOptions: (role): SystemicEventOption[] => [
      {
        id: 'comunicado-conjunto-ratificacion',
        label: 'Emitir Comunicado Conjunto Ratificando el Programa Vigente',
        jurisdictionTag: roleTag(role, 'MESA ECONÓMICA CONJUNTA', 'COMUNICADO HACIENDA-BCRA'),
        description:
          'Salís en foto y comunicado coordinado con tu contraparte para desmentir cambios abruptos y llevar calma al mercado de futuros sin alterar parámetros.',
        tradeOffSummary:
          'Brecha -2,2 pp · Riesgo País -30 pb · Credibilidad +4 · Imagen +2% · Gobernabilidad +2%',
        tone: 'emerald',
        effects: {
          fxGap: -2.2,
          countryRiskBps: -30,
          credibility: 4,
          presidentialApprovalDeltaPct: 2,
          governabilityDeltaPct: 2,
          politicalTension: -3,
        },
      },
      {
        id: 'sacrificio-funcionario-tecnico',
        label: 'Desplazar a un Funcionario Técnico de Segunda Línea Responsable del Borrador',
        jurisdictionTag: roleTag(role, 'CONDUCCIÓN INTERNA BCRA', 'RECAMBIO SECRETARÍA'),
        description:
          'Marcás autoridad política rápida ante la prensa y descomprimís la interna, aunque el mercado lee fragilidad institucional en el equipo económico.',
        tradeOffSummary:
          'Brecha +1,4 pp · Riesgo País +35 pb · Credibilidad -3 · Imagen -1% · Tensión -2',
        tone: 'amber',
        effects: {
          fxGap: 1.4,
          countryRiskBps: 35,
          credibility: -3,
          presidentialApprovalDeltaPct: -1,
          politicalTension: -2,
        },
      },
      {
        id: 'ajuste-discreto-bandas',
        label: 'Aprovechar el Ruido para Hacer un Ajuste Discreto de Bandas Cambiarias',
        jurisdictionTag: roleTag(role, 'ESQUEMA DE BANDAS BCRA', 'RECALIBRACIÓN CAMBIARIA'),
        description:
          'Recalibrás el sendero cambiario para ganar competitividad exportadora antes de que se acumule atraso, asumiendo un traslado parcial a precios en el corto plazo.',
        tradeOffSummary:
          'Reservas +USD 320M · Brecha -3,0 pp · IPC +0,5 pp · EMAE +0,2% · Credibilidad -2',
        tone: 'sky',
        effects: {
          netReservesUsdM: 320,
          fxGap: -3.0,
          monthlyInflation: 0.5,
          remInflation3m: 0.3,
          emaeDeltaPct: 0.2,
          activityIndex: 0.4,
          credibility: -2,
        },
      },
    ],
  },

  {
    id: 'pool-desarme-abrupto-carry-trade',
    category: 'CAMBIARIO',
    thematicFront: 'cambiario-monetario',
    severity: 'critical',
    isUnique: false,
    cooldownTurns: 13,
    roleCompatibility: 'BCRA',
    eligibleRoles: rolesFromCompatibility('BCRA'),
    title: 'Desarme abrupto de Carry Trade tras la baja de tasas empuja una corrida hacia el CCL',
    summary:
      'Fondos locales e inversores del exterior cierran posiciones en pesos de corto plazo al considerar agotado el rendimiento en dólares, recalentando la cotización del Contado con Liquidación.',
    sourceDesk: 'Mercado de Capitales · BYMA / CCL',
    baseWeight: 1.05,
    mutatorMultipliers: {
      contextoGlobal: { SHOCK_EXTERNO_FED: 1.45, ESTABLE: 1.0, VIENTO_DE_COLA: 0.7 },
    },
    isEligible: (s) => s.fxGap >= 8 || s.policyRateTna <= 110,
    computeStateAffinity: (s) => ({
      multiplier: s.fxGap >= 20 || (s.geopolitics?.carryTradeUnwindRiskPct ?? 25) >= 45 ? 1.95 : 1.15,
      reason: `Toma de ganancias en posiciones en pesos presiona el CCL (brecha ${s.fxGap.toFixed(1)}%).`,
    }),
    buildOptions: (): SystemicEventOption[] => [
      {
        id: 'vender-bonos-ccl',
        label: 'Intervenir Vendiendo Bonos Soberanos en el Mercado CCL',
        jurisdictionTag: 'MESA BCRA · INTERVENCIÓN CCL',
        description:
          'Poner techo al dólar financiero absorbe pesos y frena el contagio a precios hoy, pero sacrifica poder de fuego en reservas netas y eleva el Riesgo País.',
        tradeOffSummary:
          'Brecha -5,5 pp · Reservas -USD 540M · Riesgo País +45 pb · IPC -0,2 pp',
        tone: 'amber',
        effects: {
          fxGap: -5.5,
          netReservesUsdM: -540,
          countryRiskBps: 45,
          monthlyInflation: -0.2,
          credibility: -2,
        },
      },
      {
        id: 'subir-tasa-emergencia-carry',
        label: 'Subir la Tasa de Referencia de Emergencia para Retener Pesos',
        jurisdictionTag: 'DIRECTORIO BCRA · TASA POLÍTICA',
        description:
          'Reestablecés atractivo al peso de inmediato y fortalecés la señal antiinflacionaria, a costa de golpear la actividad comercial y el crédito productivo.',
        tradeOffSummary:
          'Brecha -4,4 pp · IPC -0,3 pp · EMAE -0,6% · Credibilidad +5 · Imagen -2%',
        tone: 'sky',
        effects: {
          fxGap: -4.4,
          monthlyInflation: -0.3,
          remInflation3m: -0.3,
          emaeDeltaPct: -0.6,
          activityIndex: -1.1,
          credibility: 5,
          presidentialApprovalDeltaPct: -2,
        },
      },
      {
        id: 'dejar-correr-brecha-carry',
        label: 'Preservar Reservas y Dejar que el CCL Encuentre Piso por Sí Solo',
        jurisdictionTag: 'FLOTACIÓN FINANCIERA · BCRA',
        description:
          'Cuidás cada dólar del balance del Banco Central dejando que quienes salen paguen un tipo de cambio más alto, pero aceptás un golpe en expectativas de precios.',
        tradeOffSummary:
          'Reservas USD 0 · Brecha +5,8 pp · IPC +0,7 pp · REM +0,6 pp · Imagen -3%',
        tone: 'red',
        effects: {
          fxGap: 5.8,
          monthlyInflation: 0.7,
          remInflation3m: 0.6,
          presidentialApprovalDeltaPct: -3,
          credibility: -1,
        },
        followUpEventId: 'recalentamiento-listas-mayoristas',
        followUpDelayRange: [2, 4],
        followUpHint: 'Riesgo diferido: brecha al alza suele trasladarse a listas mayoristas en 2–4 turnos.',
      },
    ],
  },

  {
    id: 'pool-pedido-importadores-deuda-comercial',
    category: 'CAMBIARIO',
    thematicFront: 'cambiario-monetario',
    severity: 'warning',
    isUnique: false,
    cooldownTurns: 13,
    roleCompatibility: 'BCRA',
    eligibleRoles: rolesFromCompatibility('BCRA'),
    title: 'Autopartistas y laboratorios advierten parate productivo por deuda comercial atrasada',
    summary:
      'Casas matrices y proveedores del exterior cortan líneas de crédito comercial ante los pagos pendientes en el MULC, amenazando líneas de ensamblaje e insumos médicos críticos.',
    sourceDesk: 'Comercio Exterior · Cámaras Industriales y Farma',
    baseWeight: 1.0,
    mutatorMultipliers: {
      contextoGlobal: { SHOCK_EXTERNO_FED: 1.2, ESTABLE: 1.0, VIENTO_DE_COLA: 0.85 },
    },
    isEligible: (s) => (s.deudaComercialImportadores ?? 8) >= 4 || s.netReservesUsdM < 7000,
    computeStateAffinity: (s) => ({
      multiplier: (s.deudaComercialImportadores ?? 8) >= 12 ? 1.9 : 1.15,
      reason: `Stock de deuda comercial importadora en USD ${(s.deudaComercialImportadores ?? 8).toFixed(1)}B.`,
    }),
    buildOptions: (): SystemicEventOption[] => [
      {
        id: 'lanzar-nueva-serie-bopreal',
        label: 'Lanzar Nueva Serie de Bonos BOPREAL a 24/36 Meses',
        jurisdictionTag: 'BCRA · INSTRUMENTO BOPREAL',
        description:
          'Absorbés pesos del mercado hoy y entregás un título en dólares que los importadores pueden usar como garantía ante sus proveedores sin drenar reservas inmediatas.',
        tradeOffSummary:
          'Brecha -2,5 pp · EMAE +0,4% · Riesgo País +20 pb · Credibilidad +4 · IPC -0,2 pp',
        tone: 'sky',
        effects: {
          fxGap: -2.5,
          emaeDeltaPct: 0.4,
          activityIndex: 0.8,
          countryRiskBps: 20,
          credibility: 4,
          monthlyInflation: -0.2,
        },
      },
      {
        id: 'abrir-cupo-mulc-escalonado',
        label: 'Abrir Cupo Escalonado en el MULC para Insumos Críticos',
        jurisdictionTag: 'MULC · PRIORIDAD INDUSTRIAL',
        description:
          'Destrabás de inmediato las fábricas y laboratorios vendiendo dólares oficiales de forma dosificada, reduciendo presiones de costos a expensas de reservas netas.',
        tradeOffSummary:
          'Reservas -USD 480M · EMAE +0,6% · IPC -0,3 pp · Imagen +2% · Gobernabilidad +2%',
        tone: 'emerald',
        effects: {
          netReservesUsdM: -480,
          emaeDeltaPct: 0.6,
          activityIndex: 1.2,
          monthlyInflation: -0.3,
          presidentialApprovalDeltaPct: 2,
          governabilityDeltaPct: 2,
        },
      },
      {
        id: 'liberar-acceso-via-mep',
        label: 'Liberar Acceso Directo a Importadores vía Mercado MEP sin Restricción Cruzada',
        jurisdictionTag: 'DESREGULACIÓN CAMBIARIA · MEP',
        description:
          'Evitás gastar reservas del Banco Central dejando que las empresas cancelen deudas a través del mercado financiero, aunque la demanda adicional recalienta la brecha.',
        tradeOffSummary:
          'Reservas USD 0 · Brecha +4,2 pp · EMAE +0,3% · IPC +0,4 pp · Seguridad Jurídica +3',
        tone: 'amber',
        effects: {
          fxGap: 4.2,
          emaeDeltaPct: 0.3,
          activityIndex: 0.6,
          monthlyInflation: 0.4,
          seguridadJuridica: 3,
        },
      },
    ],
  },

  // ============================================================================
  // 2. FRENTE FISCAL, FEDERAL Y EMPRESAS PÚBLICAS (5 eventos)
  // ============================================================================
  {
    id: 'pool-planteo-gobernadores-coparticipacion',
    category: 'FISCAL',
    thematicFront: 'fiscal-federal-empresas',
    severity: 'warning',
    isUnique: false,
    cooldownTurns: 12,
    roleCompatibility: 'MINISTRO',
    eligibleRoles: rolesFromCompatibility('MINISTRO'),
    title: 'Gobernadores reclaman por la caída real de la coparticipación y amenazan frenar leyes en el Senado',
    summary:
      'Mandatarios provinciales se reúnen en el CFI denunciando desplome de recursos automáticos y recorte de transferencias, condicionando el quórum de reformas estructurales.',
    sourceDesk: 'Consejo Federal de Inversiones · Senado Nacional',
    baseWeight: 1.15,
    mutatorMultipliers: {
      climaSocialPolitico: { CONFLICTIVIDAD_ALTA: 1.4, EQUILIBRADO: 1.0, CONSENSUAL: 0.7 },
    },
    isEligible: (s) => s.activityIndex < 106 || s.treasuryDeficitTrn <= 0.6,
    computeStateAffinity: (s) => ({
      multiplier: s.politicalTension >= 50 ? 1.85 : 1.15,
      reason: `Tensión federal (${s.politicalTension}/100) frente a la contracción de transferencias provinciales.`,
    }),
    buildOptions: (): SystemicEventOption[] => [
      {
        id: 'girar-atn-discrecionales',
        label: 'Girar Aportes del Tesoro Nacional (ATN) Discrecionales a Provincias Clave',
        jurisdictionTag: 'HACIENDA · TRANSFERENCIAS ATN',
        description:
          'Desactivás el bloqueo legislativo de inmediato asegurando votos en el Senado, pero erosionás la caja líquida CUT y enviás una señal fiscal más laxa.',
        tradeOffSummary:
          'Gobernabilidad +8% · Tensión -6 · Caja CUT -$0,42 B · Déficit +$0,25 B · Riesgo País +25 pb',
        tone: 'amber',
        effects: {
          governabilityDeltaPct: 8,
          politicalTension: -6,
          cajaCUT: -0.42,
          treasuryDeficitTrn: 0.25,
          countryRiskBps: 25,
          presidentialApprovalDeltaPct: 1,
        },
      },
      {
        id: 'ceder-manejo-obras-viales',
        label: 'Traspasar el Manejo y Peajes de Rutas Nacionales a las Provincias',
        jurisdictionTag: 'OBRA PÚBLICA · ACUERDO FEDERAL',
        description:
          'Ofrecés un intercambio institucional sin desembolso inmediato de caja: mejora la relación con gobernadores dialoguistas y reactiva concesiones viales.',
        tradeOffSummary:
          'Gobernabilidad +5% · EMAE +0,3% · Caja CUT -$0,12 B · Imagen +2% · Riesgo País -10 pb',
        tone: 'emerald',
        effects: {
          governabilityDeltaPct: 5,
          emaeDeltaPct: 0.3,
          activityIndex: 0.5,
          cajaCUT: -0.12,
          presidentialApprovalDeltaPct: 2,
          countryRiskBps: -10,
          politicalTension: -3,
        },
      },
      {
        id: 'sostener-ajuste-riesgo-bloqueo',
        label: 'Sostener el Ajuste Fiscal a Rajatabla Pese al Riesgo de Bloqueo Legislativo',
        jurisdictionTag: 'ANCLA FISCAL · DÉFICIT CERO',
        description:
          'Blindás el superávit primario y ganás credibilidad ante bonistas, pero las provincias endurecen su postura en el Senado y crece la fricción política.',
        tradeOffSummary:
          'Riesgo País -40 pb · Credibilidad +4 · Gobernabilidad -7% · Tensión +8 · Imagen -2%',
        tone: 'sky',
        effects: {
          countryRiskBps: -40,
          credibility: 4,
          governabilityDeltaPct: -7,
          politicalTension: 8,
          presidentialApprovalDeltaPct: -2,
        },
        followUpEventId: 'cuasimonedas-provinciales-oleada',
        followUpDelayRange: [3, 5],
        followUpHint: 'Riesgo diferido: asfixia provincial sostenida puede derivar en emisión de cuasimonedas.',
      },
    ],
  },

  {
    id: 'pool-default-bono-provincial-ley-ny',
    category: 'FISCAL',
    thematicFront: 'fiscal-federal-empresas',
    severity: 'critical',
    isUnique: false,
    cooldownTurns: 14,
    roleCompatibility: 'AMBOS',
    eligibleRoles: rolesFromCompatibility('AMBOS'),
    title: 'Provincia clave queda al borde del default en un bono bajo Ley Nueva York y contagia el Riesgo País',
    summary:
      'Una jurisdicción de peso económico no reúne divisas para afrontar un vencimiento de capital e intereses en Wall Street, disparando ventas preventivas sobre bonos soberanos argentinos.',
    sourceDesk: 'Wall Street · Deuda Subsoberana Ley NY',
    baseWeight: 0.95,
    mutatorMultipliers: {
      contextoGlobal: { SHOCK_EXTERNO_FED: 1.35, ESTABLE: 1.0, VIENTO_DE_COLA: 0.75 },
    },
    isEligible: (s) => (s.capitalMarkets?.countryRiskBps ?? 900) >= 650 || s.netReservesUsdM < 6000,
    computeStateAffinity: (s) => ({
      multiplier: (s.capitalMarkets?.countryRiskBps ?? 900) >= 1100 ? 1.85 : 1.1,
      reason: `Riesgo País en ${s.capitalMarkets?.countryRiskBps ?? 900} pb amplifica contagio subsoberano.`,
    }),
    buildOptions: (role): SystemicEventOption[] => [
      {
        id: 'adelanto-coparticipacion-garantizado',
        label:
          role === 'bcra-president'
            ? 'Habilitar Acceso Coordinado al MULC con Garantía de Coparticipación'
            : 'Otorgar Adelanto de Coparticipación Garantizado para Evitar el Default',
        jurisdictionTag: roleTag(role, 'ACCESO MULC SUBSOBERANO', 'ASISTENCIA GARANTIZADA'),
        description:
          'Evitás el evento crediticio en Nueva York y frenás el contagio sobre la curva soberana, pero comprometés caja/reservas y creás precedente de rescate.',
        tradeOffSummary:
          'Riesgo País -55 pb · Reservas -USD 280M · Caja CUT -$0,35 B · Gobernabilidad +5% · Credibilidad -2',
        tone: 'amber',
        effects: {
          countryRiskBps: -55,
          netReservesUsdM: -280,
          cajaCUT: -0.35,
          governabilityDeltaPct: 5,
          credibility: -2,
        },
      },
      {
        id: 'autorizar-endeudamiento-provincial',
        label: 'Autorizar Emisión de Nuevo Bono Provincial y Canje Voluntario de Mercado',
        jurisdictionTag: roleTag(role, 'REGULACIÓN FINANCIERA', 'AUTORIZACIÓN HACIENDA'),
        description:
          'Facilitás un puente de mercado sin usar plata nacional, mitigando el contagio a cambio de tolerar tasas subsoberanas exigentes.',
        tradeOffSummary:
          'Riesgo País -20 pb · Brecha +1,2 pp · Seguridad Jurídica +3 · Gobernabilidad +3%',
        tone: 'sky',
        effects: {
          countryRiskBps: -20,
          fxGap: 1.2,
          seguridadJuridica: 3,
          governabilityDeltaPct: 3,
          credibility: 2,
        },
      },
      {
        id: 'dejar-reestructurar-sin-rescate',
        label: 'Sostener Regla "No Bailout" y Dejar Reestructurar sin Rescate Nacional',
        jurisdictionTag: roleTag(role, 'DISCIPLINA MONETARIA', 'DOCTRINA NO-RESCATE'),
        description:
          'Enviás una señal tajante contra el riesgo moral provincial y preservás intacta la caja federal, pero soportás un salto inicial del Riesgo País por contagio.',
        tradeOffSummary:
          'Caja CUT USD 0 · Riesgo País +85 pb · Brecha +2,6 pp · Credibilidad +3 · Gobernabilidad -4%',
        tone: 'red',
        effects: {
          countryRiskBps: 85,
          fxGap: 2.6,
          credibility: 3,
          governabilityDeltaPct: -4,
          politicalTension: 5,
        },
      },
    ],
  },

  {
    id: 'pool-crisis-financiera-cammesa',
    category: 'FISCAL',
    thematicFront: 'fiscal-federal-empresas',
    severity: 'critical',
    isUnique: false,
    cooldownTurns: 13,
    roleCompatibility: 'AMBOS',
    eligibleRoles: rolesFromCompatibility('AMBOS'),
    title: 'Crisis financiera en CAMMESA: generadoras reclaman deuda impaga y advierten cortes de despacho',
    summary:
      'El atraso en transferencias a la administradora mayorista eléctrica paraliza pagos a térmicas y distribuidoras, poniendo en jaque la cadena energética y la deuda flotante.',
    sourceDesk: 'Secretaría de Energía · Mercado Eléctrico Mayorista',
    baseWeight: 1.05,
    mutatorMultipliers: {
      climaCiclo: { LA_NINA_SEVERA: 1.2, NEUTRO: 1.0, COSECHA_RECORD: 0.9 },
    },
    isEligible: (s) => (s.inflacionReprimida ?? 4) >= 3 || (s.temporalCash?.cutCashFlow.deudaFlotanteTrn ?? 0.5) >= 0.4,
    computeStateAffinity: (s) => ({
      multiplier: (s.temporalCash?.cutCashFlow.deudaFlotanteTrn ?? 0.5) >= 1.0 ? 2.0 : 1.2,
      reason: `Presión por deuda flotante ($${(s.temporalCash?.cutCashFlow.deudaFlotanteTrn ?? 0.5).toFixed(2)} B) y brecha tarifaria.`,
    }),
    buildOptions: (role): SystemicEventOption[] => [
      {
        id: 'bono-consolidacion-quita',
        label: 'Emitir Bono de Consolidación en Dólares con Quita para Generadoras',
        jurisdictionTag: roleTag(role, 'COORDINACIÓN BONOS', 'REESTRUCTURACIÓN CAMMESA'),
        description:
          'Descomprimís la caja líquida del Tesoro limpiando la deuda flotante con títulos largos, pero deteriorás la seguridad jurídica y el ánimo inversor energético.',
        tradeOffSummary:
          'Deuda Flotante -$0,65 B · Riesgo País +55 pb · Seguridad Jurídica -7 · EMAE -0,2%',
        tone: 'amber',
        effects: {
          deudaFlotanteTrn: -0.65,
          countryRiskBps: 55,
          seguridadJuridica: -7,
          emaeDeltaPct: -0.2,
          activityIndex: -0.4,
        },
      },
      {
        id: 'subsidio-emergencia-cut',
        label: 'Transferir Subsidio de Emergencia en Efectivo desde la Caja CUT',
        jurisdictionTag: roleTag(role, 'LIQUIDEZ SISTEMA', 'TESORO · SUBSIDIO CUT'),
        description:
          'Normalizás el despacho eléctrico sin tocar las boletas de luz ni litigar con empresas, a costa de un golpe directo al superávit y la caja líquida.',
        tradeOffSummary:
          'Caja CUT -$0,62 B · Déficit +$0,38 B · IPC -0,2 pp · Imagen +2% · Seguridad Jurídica +3',
        tone: 'sky',
        effects: {
          cajaCUT: -0.62,
          treasuryDeficitTrn: 0.38,
          monthlyInflation: -0.2,
          presidentialApprovalDeltaPct: 2,
          seguridadJuridica: 3,
          deudaFlotanteTrn: -0.45,
        },
      },
      {
        id: 'trasladar-costo-tarifa',
        label: 'Trasladar el Costo Pleno de Generación a la Tarifa Eléctrica',
        jurisdictionTag: roleTag(role, 'SINCERAMIENTO PRECIOS', 'TARIFAS EQUILIBRIO'),
        description:
          'Saneás las cuentas de CAMMESA de raíz y reducís subsidios permanentes, pero generás un salto inmediato en el IPC y malestar en hogares y PyMEs.',
        tradeOffSummary:
          'Déficit -$0,32 B · IPC +0,9 pp · EMAE -0,4% · Imagen -5% · Malestar +8%',
        tone: 'red',
        effects: {
          treasuryDeficitTrn: -0.32,
          monthlyInflation: 0.9,
          remInflation3m: 0.4,
          emaeDeltaPct: -0.4,
          activityIndex: -0.8,
          presidentialApprovalDeltaPct: -5,
          socialUnrestPct: 8,
          politicalTension: 6,
        },
      },
    ],
  },

  {
    id: 'pool-paro-trenes-aerolineas-estatales',
    category: 'FISCAL',
    thematicFront: 'fiscal-federal-empresas',
    severity: 'warning',
    isUnique: false,
    cooldownTurns: 12,
    roleCompatibility: 'MINISTRO',
    eligibleRoles: rolesFromCompatibility('MINISTRO'),
    title: 'Paro total de trenes y aerolíneas estatales paraliza accesos y vuelos en rechazo al saneamiento',
    summary:
      'Sindicatos ferroviarios y aeronáuticos bloquean servicios clave frente al recorte de transferencias operativas a empresas públicas deficitarias.',
    sourceDesk: 'Empresas Públicas · Transporte y Gremios Estatales',
    baseWeight: 1.0,
    mutatorMultipliers: {
      climaSocialPolitico: { CONFLICTIVIDAD_ALTA: 1.45, EQUILIBRADO: 1.0, CONSENSUAL: 0.65 },
    },
    isEligible: (s) => (s.deficitEmpresasPublicas ?? -0.25) < -0.05 || s.politicalTension >= 35,
    computeStateAffinity: (s) => ({
      multiplier: Math.abs(s.deficitEmpresasPublicas ?? 0.25) >= 0.2 ? 1.7 : 1.1,
      reason: `Déficit operativo de empresas estatales ($${Math.abs(s.deficitEmpresasPublicas ?? 0.25).toFixed(2)} B/mes) en disputa.`,
    }),
    buildOptions: (): SystemicEventOption[] => [
      {
        id: 'acelerar-concesion-privatizacion',
        label: 'Acelerar Concesión / Privatización Privada por Ley o Decreto',
        jurisdictionTag: 'REFORMA DEL ESTADO · HACIENDA',
        description:
          'Redoblás la apuesta estructural enviando señal pro-mercado para eliminar el déficit operativo crónico, afrontando un pico inmediato de conflictividad gremial.',
        tradeOffSummary:
          'Déficit -$0,24 B · Riesgo País -35 pb · EMAE -0,3% · Malestar +10% · Gobernabilidad -4%',
        tone: 'sky',
        effects: {
          treasuryDeficitTrn: -0.24,
          countryRiskBps: -35,
          emaeDeltaPct: -0.3,
          activityIndex: -0.6,
          socialUnrestPct: 10,
          politicalTension: 7,
          governabilityDeltaPct: -4,
          credibility: 4,
        },
      },
      {
        id: 'recomponer-parcial-paritaria-estatal',
        label: 'Otorgar Recomposición Paritaria Parcial a Cambio de Paz Social 90 Días',
        jurisdictionTag: 'NEGOCIACIÓN LABORAL · HACIENDA',
        description:
          'Restablecés el transporte público y los vuelos de inmediato cuidando la actividad urbana, pero postergás el saneamiento fiscal de las compañías estatales.',
        tradeOffSummary:
          'EMAE +0,3% · Imagen +2% · Malestar -6% · Caja CUT -$0,28 B · Déficit +$0,16 B',
        tone: 'amber',
        effects: {
          emaeDeltaPct: 0.3,
          activityIndex: 0.5,
          presidentialApprovalDeltaPct: 2,
          socialUnrestPct: -6,
          cajaCUT: -0.28,
          treasuryDeficitTrn: 0.16,
          credibility: -2,
        },
      },
      {
        id: 'declarar-servicio-esencial',
        label: 'Declarar Servicio Esencial con Guardias Mínimas y Descuentos Salariales',
        jurisdictionTag: 'DECRETO EJECUTIVO · TRANSPORTE',
        description:
          'Mantenés el orden fiscal y asegurás 60% de operación sin ceder caja, mejorando tu imagen entre usuarios a costa de litigios sindicales.',
        tradeOffSummary:
          'Imagen +4% · Credibilidad +3 · EMAE -0,1% · Tensión +5 · Gobernabilidad -2%',
        tone: 'emerald',
        effects: {
          presidentialApprovalDeltaPct: 4,
          credibility: 3,
          emaeDeltaPct: -0.1,
          activityIndex: -0.2,
          politicalTension: 5,
          governabilityDeltaPct: -2,
        },
      },
    ],
  },

  {
    id: 'pool-hallazgo-fondos-fiduciarios',
    category: 'FISCAL',
    thematicFront: 'fiscal-federal-empresas',
    severity: 'opportunity',
    isUnique: true,
    cooldownTurns: 16,
    roleCompatibility: 'MINISTRO',
    eligibleRoles: rolesFromCompatibility('MINISTRO'),
    title: 'Auditoría oficial destapa sobreprecios y cajas negras en Fondos Fiduciarios públicos',
    summary:
      'Un informe de la SIGEN detecta desvíos millonarios y contrataciones sin licitación en fideicomisos extrapresupuestarios, abriendo una ventana política de alto respaldo ciudadano.',
    sourceDesk: 'SIGEN · Auditoría de Fondos Fiduciarios',
    baseWeight: 0.9,
    mutatorMultipliers: {
      climaSocialPolitico: { CONSENSUAL: 1.25, EQUILIBRADO: 1.0, CONFLICTIVIDAD_ALTA: 0.9 },
    },
    isEligible: () => true,
    computeStateAffinity: (s) => ({
      multiplier: s.treasuryDeficitTrn > 0 ? 1.5 : 1.15,
      reason: 'Oportunidad fiscal y de opinión pública para reordenar gastos extrapresupuestarios.',
    }),
    buildOptions: (): SystemicEventOption[] => [
      {
        id: 'disolver-fondos-recuperar-cut',
        label: 'Disolver los Fondos por Decreto y Reasignar Toda la Caja a la CUT',
        jurisdictionTag: 'SANEAMIENTO FISCAL · CUT',
        description:
          'Eliminás las cajas discrecionales de un golpe, reforzás la liquidez del Tesoro y capitalizás fuerte apoyo en la opinión pública aunque enojás a sectores políticos desplazados.',
        tradeOffSummary:
          'Caja CUT +$0,55 B · Déficit -$0,18 B · Imagen +6% · Credibilidad +4 · Gobernabilidad -3%',
        tone: 'emerald',
        effects: {
          cajaCUT: 0.55,
          treasuryDeficitTrn: -0.18,
          presidentialApprovalDeltaPct: 6,
          credibility: 4,
          governabilityDeltaPct: -3,
          politicalTension: 3,
        },
      },
      {
        id: 'reasignar-provincias-aliadas',
        label: 'Reasignar Parte de los Recursos a Obras Transparentes con Provincias Aliadas',
        jurisdictionTag: 'CONSTRUCCIÓN POLÍTICA · CONGRESO',
        description:
          'Usás los fondos recuperados para blindar tu mayoría legislativa en el Congreso y sostener infraestructura regional con control auditado.',
        tradeOffSummary:
          'Gobernabilidad +7% · EMAE +0,3% · Caja CUT +$0,18 B · Imagen +2% · Tensión -4',
        tone: 'sky',
        effects: {
          governabilityDeltaPct: 7,
          emaeDeltaPct: 0.3,
          activityIndex: 0.5,
          cajaCUT: 0.18,
          presidentialApprovalDeltaPct: 2,
          politicalTension: -4,
        },
      },
      {
        id: 'auditar-judicialmente-fideicomisos',
        label: 'Presentar Denuncia Penal y Mantener Ejecución bajo Intervención Judicial',
        jurisdictionTag: 'TRANSPARENCIA · JUSTICIA FEDERAL',
        description:
          'Priorizás el fortalecimiento institucional y la seguridad jurídica sin interrumpir programas sociales críticos en marcha.',
        tradeOffSummary:
          'Seguridad Jurídica +6 · Imagen +4% · Riesgo País -25 pb · Caja CUT +$0,12 B',
        tone: 'amber',
        effects: {
          seguridadJuridica: 6,
          presidentialApprovalDeltaPct: 4,
          countryRiskBps: -25,
          cajaCUT: 0.12,
          credibility: 3,
        },
      },
    ],
  },

  // ============================================================================
  // 3. SECTOR REAL, AGRO, ENERGÍA E INDUSTRIA (5 eventos)
  // ============================================================================
  {
    id: 'pool-bajante-historica-parana',
    category: 'PRODUCTIVO',
    thematicFront: 'sector-real-agro-energia',
    severity: 'warning',
    isUnique: false,
    cooldownTurns: 14,
    roleCompatibility: 'AMBOS',
    eligibleRoles: rolesFromCompatibility('AMBOS'),
    title: 'Bajante histórica del Río Paraná recorta el calado en Rosario y demora buques agroexportadores',
    summary:
      'Los barcos cerealeros deben cargar 25% menos bodega en el Up-River y completar carga en Bahía Blanca o Necochea, encareciendo fletes y retrasando el ingreso de divisas.',
    sourceDesk: 'Hidrovía Paraná-Paraguay · Puertos del Up-River',
    baseWeight: 1.0,
    mutatorMultipliers: {
      climaCiclo: { LA_NINA_SEVERA: 1.85, NEUTRO: 1.0, COSECHA_RECORD: 0.55 },
    },
    isEligible: (_s, mutators: WorldSeedMutators) => mutators.climaCiclo !== 'COSECHA_RECORD',
    computeStateAffinity: (s) => ({
      multiplier: s.netReservesUsdM < 4500 ? 1.6 : 1.05,
      reason: `Restricción logística fluvial sobre el corredor exportador de granos.`,
    }),
    buildOptions: (role): SystemicEventOption[] => [
      {
        id: 'subsidiar-flete-terrestre-parana',
        label: 'Compensar Flete Terrestre hacia Puertos de Aguas Profundas del Sur',
        jurisdictionTag: roleTag(role, 'FINANCIAMIENTO EXPORTADOR', 'SUBSIDIO LOGÍSTICO'),
        description:
          'Sostenés el ritmo de embarques y el ingreso de dólares comerciales aliviando al agro, con un costo acotado en la caja fiscal.',
        tradeOffSummary:
          'Reservas -USD 120M (en vez de -550M) · Caja CUT -$0,26 B · EMAE +0,2% · Imagen +2%',
        tone: 'sky',
        effects: {
          netReservesUsdM: -120,
          cajaCUT: -0.26,
          emaeDeltaPct: 0.2,
          activityIndex: 0.4,
          presidentialApprovalDeltaPct: 2,
          governabilityDeltaPct: 2,
        },
      },
      {
        id: 'dragado-emergencia-hidrovia',
        label: 'Contratar Dragado de Emergencia Express en Puntos Críticos de la Hidrovía',
        jurisdictionTag: roleTag(role, 'FACILIDAD DIVISAS INFRAEST.', 'HIDROVÍA · EMERGENCIA'),
        description:
          'Invertís recursos puntuales para recuperar calado operativo en semanas, mejorando la competitividad exportadora y la actividad portuaria.',
        tradeOffSummary:
          'Reservas -USD 180M · Caja CUT -$0,18 B · EMAE +0,3% · Seguridad Jurídica +2 · Brecha -0,8 pp',
        tone: 'emerald',
        effects: {
          netReservesUsdM: -180,
          cajaCUT: -0.18,
          emaeDeltaPct: 0.3,
          activityIndex: 0.6,
          seguridadJuridica: 2,
          fxGap: -0.8,
        },
      },
      {
        id: 'esperar-normalizacion-parana',
        label: 'No Comprometer Caja Fiscal y Esperar Normalización Hidrológica',
        jurisdictionTag: roleTag(role, 'PRESERVACIÓN BALANCE', 'RIGOR FISCAL'),
        description:
          'Evitás gastos extraordinarios en el Tesoro, pero la demora de embarques golpea las reservas netas del trimestre y presiona ligeramente la brecha.',
        tradeOffSummary:
          'Caja CUT $0 · Reservas -USD 480M · Brecha +2,4 pp · EMAE -0,3% · Imagen -1%',
        tone: 'amber',
        effects: {
          netReservesUsdM: -480,
          fxGap: 2.4,
          emaeDeltaPct: -0.3,
          activityIndex: -0.6,
          presidentialApprovalDeltaPct: -1,
        },
      },
    ],
  },

  {
    id: 'pool-cuello-botella-oleoductos-vaca-muerta',
    category: 'PRODUCTIVO',
    thematicFront: 'sector-real-agro-energia',
    severity: 'warning',
    isUnique: false,
    cooldownTurns: 14,
    roleCompatibility: 'MINISTRO',
    eligibleRoles: rolesFromCompatibility('MINISTRO'),
    title: 'Cuello de botella en oleoductos de Vaca Muerta pone techo físico a las exportaciones de crudo',
    summary:
      'Productoras de la Cuenca Neuquina alcanzan el 96% de la capacidad de evacuación hacia el Atlántico y advierten que sin ampliación de ductos deberán frenar equipos de perforación.',
    sourceDesk: 'Cuenca Neuquina · Energía e Infraestructura',
    baseWeight: 1.0,
    mutatorMultipliers: {
      contextoGlobal: { VIENTO_DE_COLA: 1.35, ESTABLE: 1.0, SHOCK_EXTERNO_FED: 0.85 },
    },
    isEligible: (s) => (s.capacidadEvacuacionDuctos ?? 72) < 92,
    computeStateAffinity: (s) => ({
      multiplier: (s.capacidadEvacuacionDuctos ?? 72) < 75 ? 1.85 : 1.15,
      reason: `Capacidad de evacuación en ductos al ${(s.capacidadEvacuacionDuctos ?? 72).toFixed(0)}% frena divisas energéticas.`,
    }),
    buildOptions: (): SystemicEventOption[] => [
      {
        id: 'garantia-soberana-rigi-ducto',
        label: 'Habilitar Garantía Soberana y Estabilidad RIGI para Oleoducto Privado',
        jurisdictionTag: 'HACIENDA · ESQUEMA RIGI',
        description:
          'Destrabás financiamiento privado internacional sin drenar caja CUT hoy, fortaleciendo la confianza inversora y el horizonte de exportaciones energéticas.',
        tradeOffSummary:
          'Reservas +USD 350M · EMAE +0,5% · Riesgo País -35 pb · Seguridad Jurídica +5 · Gobernabilidad +2%',
        tone: 'emerald',
        effects: {
          netReservesUsdM: 350,
          emaeDeltaPct: 0.5,
          activityIndex: 0.9,
          countryRiskBps: -35,
          seguridadJuridica: 5,
          governabilityDeltaPct: 2,
          credibility: 3,
        },
      },
      {
        id: 'financiar-tramo-obra-publica',
        label: 'Financiar el Tramo Prioritario con Obra Pública Directa del Tesoro',
        jurisdictionTag: 'OBRA PÚBLICA ENERGÉTICA',
        description:
          'Acelerás el inicio de la traza e impulsás empleo en construcción y metalmecánica hoy, pagando un costo relevante sobre la caja líquida CUT y el resultado fiscal.',
        tradeOffSummary:
          'EMAE +0,6% · Caja CUT -$0,58 B · Déficit +$0,32 B · Riesgo País +20 pb · Imagen +3%',
        tone: 'amber',
        effects: {
          emaeDeltaPct: 0.6,
          activityIndex: 1.1,
          cajaCUT: -0.58,
          treasuryDeficitTrn: 0.32,
          countryRiskBps: 20,
          presidentialApprovalDeltaPct: 3,
        },
      },
      {
        id: 'priorizar-mercado-interno-crudo',
        label: 'Priorizar Abastecimiento del Mercado Interno y Congelar Surtidores',
        jurisdictionTag: 'SECRETARÍA DE ENERGÍA',
        description:
          'Aliviás transitoriamente el costo del combustible local y el IPC, pero perdés divisas petroleras y enfriás la inversión privada en Vaca Muerta.',
        tradeOffSummary:
          'IPC -0,3 pp · Imagen +2% · Reservas -USD 290M · Seguridad Jurídica -6 · Riesgo País +35 pb',
        tone: 'red',
        effects: {
          monthlyInflation: -0.3,
          presidentialApprovalDeltaPct: 2,
          netReservesUsdM: -290,
          seguridadJuridica: -6,
          countryRiskBps: 35,
          emaeDeltaPct: -0.2,
        },
      },
    ],
  },

  {
    id: 'pool-ola-calor-colapso-transformadores-amba',
    category: 'PRODUCTIVO',
    thematicFront: 'sector-real-agro-energia',
    severity: 'critical',
    isUnique: false,
    cooldownTurns: 13,
    roleCompatibility: 'MINISTRO',
    eligibleRoles: rolesFromCompatibility('MINISTRO'),
    title: 'Ola de calor récord colapsa transformadores en el AMBA y deja a 450.000 usuarios sin luz',
    summary:
      'Picos extremos de demanda eléctrica superan la capacidad de distribución metropolitana, desatando protestas barriales, pérdida de mercadería en comercios y presión política inmediata.',
    sourceDesk: 'ENRE · Emergencia Eléctrica AMBA',
    baseWeight: 0.95,
    mutatorMultipliers: {
      climaCiclo: { LA_NINA_SEVERA: 1.55, NEUTRO: 1.0, COSECHA_RECORD: 0.85 },
      climaSocialPolitico: { CONFLICTIVIDAD_ALTA: 1.25, EQUILIBRADO: 1.0, CONSENSUAL: 0.85 },
    },
    isEligible: () => true,
    computeStateAffinity: (s) => ({
      multiplier: (s.inflacionReprimida ?? 4) >= 5 ? 1.65 : 1.1,
      reason: 'Subinversión acumulada en redes eléctricas expone al AMBA ante picos de demanda.',
    }),
    buildOptions: (): SystemicEventOption[] => [
      {
        id: 'importar-energia-brasil',
        label: 'Importar Energía Eléctrica de Emergencia desde Brasil y Uruguay',
        jurisdictionTag: 'ENERGÍA · IMPORTACIÓN SPOT',
        description:
          'Estabilizás el sistema interconectado en horas evitando un parate industrial y comercial mayor, pero pagás energía cara en dólares de reservas.',
        tradeOffSummary:
          'Reservas -USD 320M · EMAE -0,1% · Imagen +3% · Malestar -5% · Caja CUT -$0,18 B',
        tone: 'sky',
        effects: {
          netReservesUsdM: -320,
          cajaCUT: -0.18,
          emaeDeltaPct: -0.1,
          presidentialApprovalDeltaPct: 3,
          socialUnrestPct: -5,
          politicalTension: -3,
        },
      },
      {
        id: 'bonificar-facturas-afectando-cut',
        label: 'Disponer Bonificación Extraordinaria en Facturas para Usuarios Afectados',
        jurisdictionTag: 'ALIVIO SOCIAL · TESORO CUT',
        description:
          'Contenés el golpe de imagen y el malestar en el conurbano compensando comercialmente a familias y comercios, absorbiendo el costo fiscal en la CUT.',
        tradeOffSummary:
          'Imagen +4% · Malestar -7% · Caja CUT -$0,42 B · Déficit +$0,22 B · IPC -0,1 pp',
        tone: 'amber',
        effects: {
          presidentialApprovalDeltaPct: 4,
          socialUnrestPct: -7,
          cajaCUT: -0.42,
          treasuryDeficitTrn: 0.22,
          monthlyInflation: -0.1,
        },
      },
      {
        id: 'multa-plan-inversion-distribuidoras',
        label: 'Aplicar Multas Severas a Distribuidoras y Exigir Plan Obligatorio de Inversión',
        jurisdictionTag: 'ENRE · REGULACIÓN TARIFARIA',
        description:
          'Cuidás la caja del Tesoro y las reservas mientras presionás por obras privadas de red, pero la normalización demora días y golpea el humor social y la actividad.',
        tradeOffSummary:
          'Caja CUT $0 · Reservas $0 · EMAE -0,5% · Imagen -4% · Malestar +6% · Credibilidad +2',
        tone: 'emerald',
        effects: {
          emaeDeltaPct: -0.5,
          activityIndex: -0.9,
          presidentialApprovalDeltaPct: -4,
          socialUnrestPct: 6,
          credibility: 2,
          seguridadJuridica: 1,
        },
      },
    ],
  },

  {
    id: 'pool-alarma-uia-avalancha-importaciones',
    category: 'PRODUCTIVO',
    thematicFront: 'sector-real-agro-energia',
    severity: 'warning',
    isUnique: false,
    cooldownTurns: 12,
    roleCompatibility: 'AMBOS',
    eligibleRoles: rolesFromCompatibility('AMBOS'),
    title: 'Alarma en la UIA por avalancha de importaciones de bienes finales y cierres de talleres textiles',
    summary:
      'Con tipo de cambio real apreciado y apertura comercial, cámaras textiles, de calzado y metalúrgicas alertan por caída de turnos fabriles y suspensiones en el cordón industrial.',
    sourceDesk: 'Unión Industrial Argentina · Producción PyME',
    baseWeight: 1.05,
    mutatorMultipliers: {
      climaSocialPolitico: { CONFLICTIVIDAD_ALTA: 1.3, EQUILIBRADO: 1.0, CONSENSUAL: 0.8 },
    },
    isEligible: (s) => s.itcrm < 96 || s.activityIndex < 103,
    computeStateAffinity: (s) => ({
      multiplier: s.itcrm < 84 ? 2.1 : 1.15,
      reason: `ITCRM apreciado (${s.itcrm.toFixed(1)} pts) presiona la competitividad manufacturera local.`,
    }),
    buildOptions: (role): SystemicEventOption[] => [
      {
        id: 'mantener-apertura-bajar-ipc',
        label: 'Mantener la Apertura Comercial sin Cambios para Disciplinar Precios Internos',
        jurisdictionTag: roleTag(role, 'ANCLA DESINFLACIONARIA', 'APERTURA COMERCIAL'),
        description:
          'Priorizás la competencia externa para bajar la inflación en indumentaria y bienes durables, aceptando mayor presión sobre el empleo industrial y la UIA.',
        tradeOffSummary:
          'IPC -0,5 pp · REM -0,3 pp · EMAE -0,5% · Reservas -USD 220M · Gobernabilidad -4%',
        tone: 'sky',
        effects: {
          monthlyInflation: -0.5,
          remInflation3m: -0.3,
          emaeDeltaPct: -0.5,
          activityIndex: -0.9,
          netReservesUsdM: -220,
          governabilityDeltaPct: -4,
          socialUnrestPct: 5,
        },
      },
      {
        id: 'subir-arancel-temporal-bienes-finales',
        label:
          role === 'bcra-president'
            ? 'Alargar Plazos de Pago en MULC para Bienes Finales Competitivos'
            : 'Subir Arancel Temporal (Cláusula Salvaguardia) a Bienes Finales Sensibles',
        jurisdictionTag: roleTag(role, 'PLAZOS MULC · BCRA', 'ARANCELES · COMERCIO'),
        description:
          'Frenás el cierre de fábricas y protegés dólares comerciales, pero das aire para remarcaciones internas y recibís críticas de sectores pro-mercado.',
        tradeOffSummary:
          'EMAE +0,4% · Reservas +USD 260M · Gobernabilidad +4% · IPC +0,4 pp · Credibilidad -3',
        tone: 'amber',
        effects: {
          emaeDeltaPct: 0.4,
          activityIndex: 0.8,
          netReservesUsdM: 260,
          governabilityDeltaPct: 4,
          monthlyInflation: 0.4,
          credibility: -3,
          presidentialApprovalDeltaPct: 2,
        },
      },
      {
        id: 'linea-credito-pyme-reconversion',
        label: 'Lanzar Línea de Crédito PyME para Reconversión Tecnológica y Capital de Trabajo',
        jurisdictionTag: roleTag(role, 'CUPO CRÉDITO PRODUCTIVO', 'FONDEP / CRÉDITO PYME'),
        description:
          'Sostenés la competencia externa en precios mientras aliviás el costo financiero de talleres viables, con impacto acotado en caja y alta aceptación productiva.',
        tradeOffSummary:
          'EMAE +0,5% · Imagen +3% · Caja CUT -$0,24 B · IPC -0,1 pp · Gobernabilidad +3%',
        tone: 'emerald',
        effects: {
          emaeDeltaPct: 0.5,
          activityIndex: 0.9,
          presidentialApprovalDeltaPct: 3,
          cajaCUT: -0.24,
          monthlyInflation: -0.1,
          governabilityDeltaPct: 3,
        },
      },
    ],
  },

  {
    id: 'pool-liquidacion-vientres-ganaderos',
    category: 'PRODUCTIVO',
    thematicFront: 'sector-real-agro-energia',
    severity: 'warning',
    isUnique: false,
    cooldownTurns: 14,
    roleCompatibility: 'AMBOS',
    eligibleRoles: rolesFromCompatibility('AMBOS'),
    title: 'Liquidación acelerada de vientres ganaderos derrumba el mostrador hoy pero amenaza faltante futuro',
    summary:
      'Presionados por sequía y costo financiero, los productores envían vacas de cría a faena: la sobreoferta abarata el asado en el IPC inmediato, pero vacía el rodeo para los próximos trimestres.',
    sourceDesk: 'Mercado Agroganadero de Cañuelas · Ciclo Bovino',
    baseWeight: 0.95,
    mutatorMultipliers: {
      climaCiclo: { LA_NINA_SEVERA: 1.85, NEUTRO: 1.0, COSECHA_RECORD: 0.6 },
    },
    isEligible: (s) => (s.stockGanadero ?? 100) <= 104,
    computeStateAffinity: (s) => ({
      multiplier: (s.stockGanadero ?? 100) < 95 ? 1.8 : 1.15,
      reason: `Stock ganadero en ${(s.stockGanadero ?? 100).toFixed(1)} pts ante estrés financiero y forrajero.`,
    }),
    buildOptions: (role): SystemicEventOption[] => [
      {
        id: 'credito-retencion-hacienda',
        label: 'Lanzar Crédito Productivo de Retención de Vientres y Recría',
        jurisdictionTag: roleTag(role, 'LÍNEA REDESCUENTO AGRO', 'CRÉDITO GANADERO'),
        description:
          'Invertís un monto acotado hoy para frenar la liquidación del rodeo y evitar un salto violento en el precio de la carne en 5 turnos.',
        tradeOffSummary:
          'Stock Ganadero +6 pts · Caja CUT -$0,20 B · EMAE +0,2% · Evita rebote futuro del IPC',
        tone: 'emerald',
        effects: {
          stockGanaderoDelta: 6,
          cajaCUT: -0.2,
          emaeDeltaPct: 0.2,
          activityIndex: 0.4,
          credibility: 2,
          governabilityDeltaPct: 2,
        },
      },
      {
        id: 'cupo-exportacion-cortes-populares',
        label: 'Imponer Cupo Temporal a Exportación de Cortes Populares',
        jurisdictionTag: roleTag(role, 'SEGUIMIENTO COMERCIAL', 'COMERCIO · CUPO CARNE'),
        description:
          'Abundás el mercado local y bajás fuerte el IPC de alimentos este mes, pero recortás exportaciones frigoríficas, enojás al campo y profundizás el daño al stock futuro.',
        tradeOffSummary:
          'IPC -0,5 pp · Imagen +2% · Reservas -USD 240M · Stock Ganadero -5 pts · Gobernabilidad -4%',
        tone: 'amber',
        effects: {
          monthlyInflation: -0.5,
          presidentialApprovalDeltaPct: 2,
          netReservesUsdM: -240,
          stockGanaderoDelta: -5,
          governabilityDeltaPct: -4,
          seguridadJuridica: -4,
        },
        followUpEventId: 'pool-rebote-precio-carne-ipc',
        followUpDelayRange: [5, 5],
        followUpHint: 'Secuela del ciclo bovino: menor stock disparará un rebote fuerte en la carne en 5 turnos.',
      },
      {
        id: 'no-intervenir-ciclo-ganadero',
        label: 'No Intervenir: Aprovechar el Alivio Transitorio en el IPC sin Gastar Caja',
        jurisdictionTag: roleTag(role, 'NEUTRALIDAD MONETARIA', 'LIBRE MERCADO AGRO'),
        description:
          'Disfrutás un alivio gratuito de precios en carnicerías hoy y protegés el superávit, pero dejás incubar una fuerte caída de oferta vacuna para dentro de 5 meses.',
        tradeOffSummary:
          'IPC -0,4 pp hoy · Caja CUT $0 · Stock Ganadero -7 pts · Rebote inevitable en 5 turnos',
        tone: 'sky',
        effects: {
          monthlyInflation: -0.4,
          stockGanaderoDelta: -7,
          presidentialApprovalDeltaPct: 1,
        },
        followUpEventId: 'pool-rebote-precio-carne-ipc',
        followUpDelayRange: [5, 5],
        followUpHint: 'Secuela del ciclo bovino: liquidación de vientres disparará salto cárnico en 5 turnos.',
      },
    ],
  },

  // ============================================================================
  // 4. FRENTE SINDICAL, SOCIAL Y PREVISIONAL (5 eventos)
  // ============================================================================
  {
    id: 'pool-paro-general-36hs-cgt',
    category: 'GREMIAL',
    thematicFront: 'sindical-social-previsional',
    severity: 'critical',
    isUnique: false,
    cooldownTurns: 13,
    roleCompatibility: 'AMBOS',
    eligibleRoles: rolesFromCompatibility('AMBOS'),
    title: 'La CGT convoca un paro general de 36 horas en rechazo a la reforma laboral y desregulación de obras sociales',
    summary:
      'La central obrera unifica transporte, bancos e industria en una medida de fuerza de alcance nacional que paraliza la actividad urbana y presiona la agenda legislativa.',
    sourceDesk: 'Azopardo 802 · Confederación General del Trabajo',
    baseWeight: 1.05,
    mutatorMultipliers: {
      climaSocialPolitico: { CONFLICTIVIDAD_ALTA: 1.65, EQUILIBRADO: 1.0, CONSENSUAL: 0.55 },
    },
    isEligible: (s) => s.politicalTension >= 35 || (s.ministerModeState?.socialUnrestPct ?? 35) >= 35,
    computeStateAffinity: (s) => ({
      multiplier: s.politicalTension >= 60 ? 1.95 : 1.15,
      reason: `Escalada de conflictividad sindical (tensión política ${s.politicalTension}/100).`,
    }),
    buildOptions: (role): SystemicEventOption[] => [
      {
        id: 'descontar-dia-mantener-rumbo',
        label: 'Descontar el Día No Trabajado y Sostener Sin Concesiones el Programa',
        jurisdictionTag: roleTag(role, 'FIRMEZA INSTITUCIONAL', 'LÍNEA DURA EJECUTIVO'),
        description:
          'Mostrás determinación total ante mercados y calificadoras sin ceder un peso fiscal, absorbiendo la caída de actividad de los dos días de paro y un alza en la tensión callejera.',
        tradeOffSummary:
          'Riesgo País -35 pb · Credibilidad +4 · EMAE -0,6% · Malestar +8% · Imagen +1%',
        tone: 'sky',
        effects: {
          countryRiskBps: -35,
          credibility: 4,
          emaeDeltaPct: -0.6,
          activityIndex: -1.1,
          socialUnrestPct: 8,
          politicalTension: 6,
          presidentialApprovalDeltaPct: 1,
        },
      },
      {
        id: 'abrir-mesa-obras-sociales',
        label: 'Abrir Mesa de Negociación Técnica por Obras Sociales y Cuotas Solidarias',
        jurisdictionTag: roleTag(role, 'DIÁLOGO SECTORIAL', 'MESA TRABAJO-CGT'),
        description:
          'Levantás parte de la adhesión gremial y recuperás gobernabilidad en el Congreso moderando el capítulo sindical sin romper el ancla fiscal.',
        tradeOffSummary:
          'Gobernabilidad +6% · Malestar -8% · EMAE -0,1% · Credibilidad -2 · Riesgo País +15 pb',
        tone: 'emerald',
        effects: {
          governabilityDeltaPct: 6,
          socialUnrestPct: -8,
          politicalTension: -6,
          emaeDeltaPct: -0.1,
          credibility: -2,
          countryRiskBps: 15,
        },
      },
      {
        id: 'otorgar-bono-no-remunerativo',
        label: 'Otorgar Bono No Remunerativo de Contención para Ingresos Bajos',
        jurisdictionTag: roleTag(role, 'ALIVIO CONSUMO', 'BONO COMPENSATORIO CUT'),
        description:
          'Desactivás el clima social y apuntalás el consumo popular a corto plazo, pero presionás la caja CUT y recalentás ligeramente las expectativas de precios.',
        tradeOffSummary:
          'Malestar -10% · Imagen +4% · EMAE +0,3% · Caja CUT -$0,45 B · IPC +0,3 pp',
        tone: 'amber',
        effects: {
          socialUnrestPct: -10,
          presidentialApprovalDeltaPct: 4,
          emaeDeltaPct: 0.3,
          activityIndex: 0.6,
          cajaCUT: -0.45,
          treasuryDeficitTrn: 0.22,
          monthlyInflation: 0.3,
        },
      },
    ],
  },

  {
    id: 'pool-reclamo-universidades-hospitales',
    category: 'GREMIAL',
    thematicFront: 'sindical-social-previsional',
    severity: 'warning',
    isUnique: false,
    cooldownTurns: 13,
    roleCompatibility: 'MINISTRO',
    eligibleRoles: rolesFromCompatibility('MINISTRO'),
    title: 'Multitudinaria marcha en Plaza de Mayo por presupuesto de universidades y hospitales nacionales',
    summary:
      'Rectores, médicos residentes y estudiantes colman la Plaza de Mayo exigiendo actualización de partidas de funcionamiento y salarios, generando alto impacto en la opinión pública.',
    sourceDesk: 'Plaza de Mayo · Presupuesto Educación y Salud',
    baseWeight: 1.0,
    mutatorMultipliers: {
      climaSocialPolitico: { CONFLICTIVIDAD_ALTA: 1.45, EQUILIBRADO: 1.0, CONSENSUAL: 0.7 },
    },
    isEligible: (s) => s.treasuryDeficitTrn <= 0.4 || s.politicalTension >= 30,
    computeStateAffinity: (s) => ({
      multiplier: s.monthlyInflation >= 3.5 ? 1.65 : 1.1,
      reason: 'Erosión real de partidas presupuestarias de universidades y hospitales.',
    }),
    buildOptions: (): SystemicEventOption[] => [
      {
        id: 'refuerzo-presupuestario-acotado',
        label: 'Aprobar Refuerzo Presupuestario Acotado para Gastos de Funcionamiento',
        jurisdictionTag: 'HACIENDA · REASIGNACIÓN PARTIDAS',
        description:
          'Desactivás rápidamente el frente de mayor costo en imagen pública destinando fondos acotados a insumos hospitalarios y gastos operativos.',
        tradeOffSummary:
          'Imagen +6% · Gobernabilidad +5% · Malestar -8% · Caja CUT -$0,32 B · Déficit +$0,18 B',
        tone: 'emerald',
        effects: {
          presidentialApprovalDeltaPct: 6,
          governabilityDeltaPct: 5,
          socialUnrestPct: -8,
          politicalTension: -5,
          cajaCUT: -0.32,
          treasuryDeficitTrn: 0.18,
          countryRiskBps: 10,
        },
      },
      {
        id: 'auditoria-gastos-actualizacion-parcial',
        label: 'Condicionar Actualización Parcial a Auditoría Abierta de la AGN/SIGEN',
        jurisdictionTag: 'CONTROL PRESUPUESTARIO',
        description:
          'Combinás disciplina de gasto con salida negociada, preservando credibilidad fiscal y bajando la temperatura política sin ceder el total reclamado.',
        tradeOffSummary:
          'Imagen +3% · Credibilidad +3 · Gobernabilidad +3% · Caja CUT -$0,14 B · Riesgo País -10 pb',
        tone: 'sky',
        effects: {
          presidentialApprovalDeltaPct: 3,
          credibility: 3,
          governabilityDeltaPct: 3,
          cajaCUT: -0.14,
          countryRiskBps: -10,
          socialUnrestPct: -4,
        },
      },
      {
        id: 'veto-total-superavit',
        label: 'Sostener Veto Total Priorizando la Regla Fiscal Inflexible',
        jurisdictionTag: 'ANCLA FISCAL · VETO EJECUTIVO',
        description:
          'Blindás cada centavo del superávit ante acreedores externos, pero pagás un fuerte costo de imagen en la clase media y desgaste legislativo en Diputados.',
        tradeOffSummary:
          'Riesgo País -30 pb · Credibilidad +3 · Imagen -7% · Gobernabilidad -6% · Malestar +9%',
        tone: 'red',
        effects: {
          countryRiskBps: -30,
          credibility: 3,
          presidentialApprovalDeltaPct: -7,
          governabilityDeltaPct: -6,
          socialUnrestPct: 9,
          politicalTension: 7,
        },
      },
    ],
  },

  {
    id: 'pool-escalada-prepagas-medicamentos',
    category: 'GREMIAL',
    thematicFront: 'sindical-social-previsional',
    severity: 'warning',
    isUnique: false,
    cooldownTurns: 12,
    roleCompatibility: 'AMBOS',
    eligibleRoles: rolesFromCompatibility('AMBOS'),
    title: 'Fuerte escalada en cuotas de medicina prepaga y medicamentos golpea a la clase media y al IPC núcleo',
    summary:
      'Las empresas de medicina privada y laboratorios aplican ajustes por encima de la inflación general, generando aluvión de reclamos y presión directa sobre el índice de precios.',
    sourceDesk: 'Salud Privada · Canasta IPC Núcleo',
    baseWeight: 1.0,
    mutatorMultipliers: {
      climaSocialPolitico: { CONFLICTIVIDAD_ALTA: 1.3, EQUILIBRADO: 1.0, CONSENSUAL: 0.8 },
    },
    isEligible: (s) => s.monthlyInflation >= 2.0,
    computeStateAffinity: (s) => ({
      multiplier: s.monthlyInflation >= 4.5 ? 1.7 : 1.1,
      reason: `Ajuste de precios regulados y salud privada presiona el IPC núcleo (${s.monthlyInflation.toFixed(1)}%).`,
    }),
    buildOptions: (role): SystemicEventOption[] => [
      {
        id: 'retrotraer-aumentos-resolucion',
        label: 'Retrotraer Aumentos por Resolución y Fijar Tope Indexado al IPC',
        jurisdictionTag: roleTag(role, 'SEÑAL ANCLA PRECIOS', 'COMERCIO · RESOLUCIÓN'),
        description:
          'Aliviás el bolsillo de la clase media y recortás el IPC de corto plazo, pero deteriorás la seguridad jurídica y arriesgás restricciones de prestaciones médicas.',
        tradeOffSummary:
          'IPC -0,4 pp · Imagen +5% · Malestar -5% · Seguridad Jurídica -6 · Riesgo País +30 pb',
        tone: 'amber',
        effects: {
          monthlyInflation: -0.4,
          presidentialApprovalDeltaPct: 5,
          socialUnrestPct: -5,
          seguridadJuridica: -6,
          countryRiskBps: 30,
          credibility: -2,
        },
        followUpEventId: 'aluvion-amparos-provinciales',
        followUpDelayRange: [3, 5],
        followUpHint: 'Riesgo diferido: intervención directa sobre precios privados suele disparar cautelares.',
      },
      {
        id: 'abrir-competencia-obras-sociales',
        label: 'Abrir Competencia Directa de Obras Sociales e Importación de Genéricos',
        jurisdictionTag: roleTag(role, 'DESREGULACIÓN COMPETITIVA', 'COMPETENCIA SALUD'),
        description:
          'Atacás los precios con más competencia sin controles administrativos, ganando credibilidad reformista aunque provocando resistencia sindical y de cámaras farmacéuticas.',
        tradeOffSummary:
          'IPC -0,3 pp · Seguridad Jurídica +3 · Imagen +3% · EMAE +0,1% · Tensión Sindical +5',
        tone: 'emerald',
        effects: {
          monthlyInflation: -0.3,
          seguridadJuridica: 3,
          presidentialApprovalDeltaPct: 3,
          emaeDeltaPct: 0.1,
          politicalTension: 5,
          credibility: 3,
        },
      },
      {
        id: 'mantener-libre-mercado-prepagas',
        label: 'Sostener Libre Mercado de Contratos y Actuar Solo por Defensa de Competencia',
        jurisdictionTag: roleTag(role, 'NO INTERVENCIÓN', 'DEFENSA COMPETENCIA'),
        description:
          'Respetás a rajatabla las reglas de mercado y la seguridad jurídica, asumiendo un golpe de corto plazo en inflación de servicios e imagen en sectores medios.',
        tradeOffSummary:
          'Seguridad Jurídica +4 · Riesgo País -15 pb · IPC +0,4 pp · Imagen -5% · EMAE -0,2%',
        tone: 'sky',
        effects: {
          seguridadJuridica: 4,
          countryRiskBps: -15,
          monthlyInflation: 0.4,
          presidentialApprovalDeltaPct: -5,
          emaeDeltaPct: -0.2,
          socialUnrestPct: 4,
        },
      },
    ],
  },

  {
    id: 'pool-fallo-corte-movilidad-jubilatoria',
    category: 'GREMIAL',
    thematicFront: 'sindical-social-previsional',
    severity: 'critical',
    isUnique: true,
    cooldownTurns: 16,
    roleCompatibility: 'MINISTRO',
    eligibleRoles: rolesFromCompatibility('MINISTRO'),
    title: 'Fallo adverso de la Corte Suprema obliga a la ANSES a actualizar sentencias firmes de movilidad',
    summary:
      'El Máximo Tribunal ratifica el recálculo de haberes previsionales acumulados, creando una contingencia fiscal inmediata que exige definir fuente de financiamiento.',
    sourceDesk: 'Corte Suprema · Sistema Previsional ANSES',
    baseWeight: 0.9,
    mutatorMultipliers: {
      climaSocialPolitico: { CONFLICTIVIDAD_ALTA: 1.35, EQUILIBRADO: 1.0, CONSENSUAL: 0.8 },
    },
    isEligible: () => true,
    computeStateAffinity: (s) => ({
      multiplier: s.monthlyInflation >= 4 ? 1.55 : 1.1,
      reason: 'Atraso previsional judicializado presiona la sustentabilidad de la ANSES.',
    }),
    buildOptions: (): SystemicEventOption[] => [
      {
        id: 'pagar-emision-bocon',
        label: 'Cancelar Sentencias con Emisión de Bonos de Consolidación (BOCON)',
        jurisdictionTag: 'FINANZAS · CONSOLIDACIÓN PREVISIONAL',
        description:
          'Cumplís el fallo de la Corte sin quebrar la caja líquida CUT ni emitir pesos hoy, a costa de engrosar la deuda pública y sumar algo de Riesgo País.',
        tradeOffSummary:
          'Caja CUT $0 · Seguridad Jurídica +4 · Riesgo País +35 pb · Imagen +3% · Gobernabilidad +3%',
        tone: 'sky',
        effects: {
          seguridadJuridica: 4,
          countryRiskBps: 35,
          presidentialApprovalDeltaPct: 3,
          governabilityDeltaPct: 3,
          credibility: 2,
        },
      },
      {
        id: 'escalonar-pagos-efectivo-cut',
        label: 'Escalonar Pagos en Efectivo Desde la CUT Priorizando Mayores de 80 Años',
        jurisdictionTag: 'ANSES · CRONOGRAMA CAJA CUT',
        description:
          'Das una respuesta humana de fuerte impacto positivo en imagen y consumo de jubilados, presionando la caja líquida y el resultado fiscal mensual.',
        tradeOffSummary:
          'Imagen +7% · Malestar -6% · EMAE +0,3% · Caja CUT -$0,55 B · Déficit +$0,30 B',
        tone: 'emerald',
        effects: {
          presidentialApprovalDeltaPct: 7,
          socialUnrestPct: -6,
          emaeDeltaPct: 0.3,
          activityIndex: 0.6,
          cajaCUT: -0.55,
          treasuryDeficitTrn: 0.3,
          countryRiskBps: 20,
        },
      },
      {
        id: 'enviar-nueva-formula-congreso',
        label: 'Enviar Nueva Fórmula Previsional Integral al Congreso con Financiamiento Específico',
        jurisdictionTag: 'CONGRESO · REFORMA PREVISIONAL',
        description:
          'Buscás una solución sustentable de largo plazo que reduzca la litigiosidad futura, afrontando un debate parlamentario ríspido en el corto plazo.',
        tradeOffSummary:
          'Riesgo País -25 pb · Credibilidad +4 · Seguridad Jurídica +3 · Tensión +4 · Gobernabilidad -2%',
        tone: 'amber',
        effects: {
          countryRiskBps: -25,
          credibility: 4,
          seguridadJuridica: 3,
          politicalTension: 4,
          governabilityDeltaPct: -2,
        },
      },
    ],
  },

  {
    id: 'pool-desborde-paritaria-gremio-testigo',
    category: 'GREMIAL',
    thematicFront: 'sindical-social-previsional',
    severity: 'warning',
    isUnique: false,
    cooldownTurns: 12,
    roleCompatibility: 'AMBOS',
    eligibleRoles: rolesFromCompatibility('AMBOS'),
    title: 'Gremio testigo (Camioneros / Bancarios) cierra paritaria muy por encima de la pauta oficial',
    summary:
      'El acuerdo salarial supera holgadamente la proyección de desinflación del equipo económico y amenaza convertirse en el nuevo piso para todas las negociaciones colectivas.',
    sourceDesk: 'Secretaría de Trabajo · Paritarias Testigo',
    baseWeight: 1.05,
    mutatorMultipliers: {
      climaSocialPolitico: { CONFLICTIVIDAD_ALTA: 1.5, EQUILIBRADO: 1.0, CONSENSUAL: 0.65 },
    },
    isEligible: (s) => s.monthlyInflation >= 2.2,
    computeStateAffinity: (s) => ({
      multiplier: s.monthlyInflation >= 4.0 ? 1.75 : 1.1,
      reason: `Inercia salarial amenaza desanclar expectativas REM (${s.remInflation3m.toFixed(1)}%).`,
    }),
    buildOptions: (role): SystemicEventOption[] => [
      {
        id: 'no-homologar-paritaria',
        label: 'Rechazar la Homologación para Defender el Ancla de Expectativas',
        jurisdictionTag: roleTag(role, 'SEÑAL DESINFLACIONARIA', 'TRABAJO · NO HOMOLOGACIÓN'),
        description:
          'Sostenés la credibilidad del sendero de desinflación y contenés el REM, pero desatás bloqueos logísticos o medidas de fuerza sorpresivas del gremio.',
        tradeOffSummary:
          'IPC -0,3 pp · REM -0,4 pp · Credibilidad +4 · EMAE -0,4% · Malestar +7%',
        tone: 'sky',
        effects: {
          monthlyInflation: -0.3,
          remInflation3m: -0.4,
          credibility: 4,
          emaeDeltaPct: -0.4,
          activityIndex: -0.7,
          socialUnrestPct: 7,
          politicalTension: 6,
        },
        followUpEventId: 'movilizacion-congreso-paritarias',
        followUpDelayRange: [2, 4],
        followUpHint: 'Riesgo diferido: no homologar paritarias testigo suele escalar a protesta sindical.',
      },
      {
        id: 'homologar-pauta-trimestral',
        label: 'Homologar con Cláusula de Revisión Trimestral Atada a Productividad',
        jurisdictionTag: roleTag(role, 'CONVERGENCIA GRADUAL', 'ACUERDO TRIPARTITO'),
        description:
          'Evitás el paro inmediato y lográs un puente ordenado para el abastecimiento, asumiendo un ligero empuje de inercia inflacionaria este mes.',
        tradeOffSummary:
          'EMAE +0,2% · Malestar -4% · IPC +0,3 pp · REM +0,2 pp · Gobernabilidad +3%',
        tone: 'emerald',
        effects: {
          emaeDeltaPct: 0.2,
          activityIndex: 0.4,
          socialUnrestPct: -4,
          monthlyInflation: 0.3,
          remInflation3m: 0.2,
          governabilityDeltaPct: 3,
        },
      },
      {
        id: 'compensar-baja-ganancias',
        label: 'Acordar Pauta Nominal Menor Compensando con Alivio en Impuesto a las Ganancias',
        jurisdictionTag: roleTag(role, 'COORDINACIÓN FISCAL-IPC', 'HACIENDA · GANANCIAS'),
        description:
          'Enfriás los costos laborales empresariales y el IPC sin perder paz social ni poder adquisitivo de bolsillo, resignando recaudación en la caja CUT.',
        tradeOffSummary:
          'IPC -0,2 pp · Imagen +4% · EMAE +0,3% · Caja CUT -$0,30 B · Déficit +$0,18 B',
        tone: 'amber',
        effects: {
          monthlyInflation: -0.2,
          presidentialApprovalDeltaPct: 4,
          emaeDeltaPct: 0.3,
          activityIndex: 0.5,
          cajaCUT: -0.3,
          treasuryDeficitTrn: 0.18,
          realWageIndex: 1.5,
        },
      },
    ],
  },

  // ============================================================================
  // 5. FRENTE JUDICIAL, INSTITUCIONAL Y GEOPOLÍTICO (5 eventos)
  // ============================================================================
  {
    id: 'pool-cautelar-frena-tarifas-desregulacion',
    category: 'JUDICIAL',
    thematicFront: 'judicial-institucional-geopolitico',
    severity: 'warning',
    isUnique: false,
    cooldownTurns: 13,
    roleCompatibility: 'MINISTRO',
    eligibleRoles: rolesFromCompatibility('MINISTRO'),
    title: 'Fallo cautelar de juzgado federal frena el cuadro tarifario y suspende artículos del decreto desregulador',
    summary:
      'Una presentación colectiva obtiene suspensión judicial inmediata del esquema de actualización de tarifas y desregulación, golpeando la proyección de ahorro fiscal del trimestre.',
    sourceDesk: 'Justicia Federal · Contencioso Administrativo',
    baseWeight: 1.0,
    mutatorMultipliers: {
      climaSocialPolitico: { CONFLICTIVIDAD_ALTA: 1.4, EQUILIBRADO: 1.0, CONSENSUAL: 0.7 },
    },
    isEligible: () => true,
    computeStateAffinity: (s) => ({
      multiplier: (s.seguridadJuridica ?? 60) < 55 ? 1.75 : 1.1,
      reason: 'Judicialización de reformas económicas presiona la hoja de ruta fiscal.',
    }),
    buildOptions: (): SystemicEventOption[] => [
      {
        id: 'apelar-per-saltum-corte',
        label: 'Apelar por Vía Per Saltum Directamente ante la Corte Suprema',
        jurisdictionTag: 'PROCURACIÓN · PER SALTUM',
        description:
          'Buscás revertir rápido la cautelar alegando gravedad institucional fiscal. Envía señal de defensa del superávit, pero eleva la fricción judicial y política.',
        tradeOffSummary:
          'Riesgo País -20 pb · Credibilidad +3 · Déficit +$0,08 B · Tensión +5 · Gobernabilidad -3%',
        tone: 'sky',
        effects: {
          countryRiskBps: -20,
          credibility: 3,
          treasuryDeficitTrn: 0.08,
          politicalTension: 5,
          governabilityDeltaPct: -3,
        },
      },
      {
        id: 'reescribir-aval-legislativo',
        label: 'Reescribir la Norma con Audiencia Pública y Aval Legislativo en el Congreso',
        jurisdictionTag: 'CONGRESO · BLINDAJE JURÍDICO',
        description:
          'Demorás la aplicación un mes pero consolidás blindaje legal irreversible ante inversores y tribunales, mejorando calidad institucional.',
        tradeOffSummary:
          'Seguridad Jurídica +6 · Gobernabilidad +4% · Riesgo País -30 pb · Caja CUT -$0,18 B',
        tone: 'emerald',
        effects: {
          seguridadJuridica: 6,
          governabilityDeltaPct: 4,
          countryRiskBps: -30,
          cajaCUT: -0.18,
          credibility: 3,
        },
      },
      {
        id: 'absorber-costo-fiscal-cautelar',
        label: 'Acatar sin Litigar y Absorber el Costo Fiscal Transitorio en la CUT',
        jurisdictionTag: 'TESORO · SUBSIDIO TRANSITORIO',
        description:
          'Descomprimís la calle y contenés el IPC del mes acatando la cautelar, pero cargás mayor gasto de subsidios sobre el resultado fiscal.',
        tradeOffSummary:
          'IPC -0,3 pp · Imagen +3% · Caja CUT -$0,38 B · Déficit +$0,24 B · Riesgo País +25 pb',
        tone: 'amber',
        effects: {
          monthlyInflation: -0.3,
          presidentialApprovalDeltaPct: 3,
          cajaCUT: -0.38,
          treasuryDeficitTrn: 0.24,
          countryRiskBps: 25,
        },
      },
    ],
  },

  {
    id: 'pool-embargo-ny-ciadi-cupon-pbi',
    category: 'JUDICIAL',
    thematicFront: 'judicial-institucional-geopolitico',
    severity: 'critical',
    isUnique: true,
    cooldownTurns: 16,
    roleCompatibility: 'AMBOS',
    eligibleRoles: rolesFromCompatibility('AMBOS'),
    title: 'Tribunal de Nueva York habilita embargo preventivo por litigio internacional (CIADI / Cupón PBI)',
    summary:
      'Fondos litigantes obtienen autorización para identificar activos financieros argentinos en el exterior tras fallos adversos históricos, tensionando a bonistas y bancos corresponsales.',
    sourceDesk: 'Corte del Distrito Sur de NY · Litigios Soberanos',
    baseWeight: 0.85,
    mutatorMultipliers: {
      contextoGlobal: { SHOCK_EXTERNO_FED: 1.35, ESTABLE: 1.0, VIENTO_DE_COLA: 0.8 },
    },
    isEligible: (s) => (s.seguridadJuridica ?? 60) < 85,
    computeStateAffinity: (s) => ({
      multiplier: (s.seguridadJuridica ?? 60) < 55 ? 1.85 : 1.05,
      reason: `Exposición a fallos internacionales con Seguridad Jurídica en ${s.seguridadJuridica ?? 60}/100.`,
    }),
    buildOptions: (role): SystemicEventOption[] => [
      {
        id: 'negociar-acuerdo-escalonado-quita',
        label: 'Negociar Acuerdo Escalonado de Pago con Quita y Levantamiento de Embargos',
        jurisdictionTag: roleTag(role, 'NORMALIZACIÓN EXTERNA', 'ACUERDO PROCURACIÓN-HACIENDA'),
        description:
          'Cerrás el frente judicial de forma definitiva reduciendo el monto total con quita, bajando fuerte el Riesgo País y reabriendo financiamiento externo.',
        tradeOffSummary:
          'Riesgo País -85 pb · Seguridad Jurídica +8 · Credibilidad +6 · Reservas -USD 360M · Caja CUT -$0,25 B',
        tone: 'emerald',
        effects: {
          countryRiskBps: -85,
          seguridadJuridica: 8,
          credibility: 6,
          netReservesUsdM: -360,
          cajaCUT: -0.25,
        },
      },
      {
        id: 'ofrecer-bonos-garantia-ny',
        label: 'Depositar Bonos Soberanos en Garantía para Suspender la Ejecución Mientras Se Apela',
        jurisdictionTag: roleTag(role, 'COLATERAL FINANCIERO', 'GARANTÍA SOBERANA'),
        description:
          'Evitás desembolsar divisas líquidas hoy y frenás embargos sobre reservas o activos operativos, con impacto moderado sobre la curva de deuda.',
        tradeOffSummary:
          'Reservas USD 0 · Riesgo País +20 pb · Seguridad Jurídica +2 · Brecha +1,0 pp',
        tone: 'sky',
        effects: {
          countryRiskBps: 20,
          seguridadJuridica: 2,
          fxGap: 1.0,
          credibility: 1,
        },
      },
      {
        id: 'litigar-dilatando-embargo',
        label: 'Litigar Dilatando Cada Instancia y Bloquear Pagos Bajo Doctrina de Soberanía',
        jurisdictionTag: roleTag(role, 'PROTECCIÓN RESERVAS', 'DEFENSA SOBERANA'),
        description:
          'Preservás caja y reservas en el corto plazo con respaldo en sectores nacionalistas, pero los mercados penalizan el aislamiento financiero y sube la tasa de interés.',
        tradeOffSummary:
          'Caja CUT $0 · Imagen +2% · Riesgo País +110 pb · Seguridad Jurídica -8 · Brecha +3,5 pp',
        tone: 'red',
        effects: {
          presidentialApprovalDeltaPct: 2,
          countryRiskBps: 110,
          seguridadJuridica: -8,
          fxGap: 3.5,
          credibility: -5,
        },
        followUpEventId: 'embargo-activos-financieros-exterior',
        followUpDelayRange: [3, 5],
        followUpHint: 'Riesgo diferido: prolongar desacato puede escalar hacia trabas sobre pagos externos.',
      },
    ],
  },

  {
    id: 'pool-presion-swap-china-vs-washington',
    category: 'EXTERNO',
    thematicFront: 'judicial-institucional-geopolitico',
    severity: 'warning',
    isUnique: true,
    cooldownTurns: 16,
    roleCompatibility: 'AMBOS',
    eligibleRoles: rolesFromCompatibility('AMBOS'),
    title: 'Presión geopolítica cruzada: renovación del Swap con China choca con condicionamientos de Washington',
    summary:
      'A semanas del vencimiento de un tramo activado del swap con el PBOC, funcionarios de EEUU y el FMI sugieren reducir dependencia bilateral a cambio de respaldo en organismos multilaterales.',
    sourceDesk: 'Geopolítica Financiera · Beijing / Washington',
    baseWeight: 0.9,
    mutatorMultipliers: {
      contextoGlobal: { SHOCK_EXTERNO_FED: 1.35, ESTABLE: 1.05, VIENTO_DE_COLA: 0.85 },
    },
    isEligible: (s) => s.netReservesUsdM < 9000,
    computeStateAffinity: (s) => ({
      multiplier: s.netReservesUsdM < 2500 ? 1.85 : 1.1,
      reason: `Reservas netas en USD ${s.netReservesUsdM.toLocaleString('es-AR')}M vuelven crítico el equilibrio externo.`,
    }),
    buildOptions: (role): SystemicEventOption[] => [
      {
        id: 'renovar-tramo-china',
        label: 'Renovar Tramo Comercial del Swap con el Banco Popular de China (PBOC)',
        jurisdictionTag: roleTag(role, 'SWAP BILATERAL · BCRA', 'ACUERDO COMERCIAL BEIJING'),
        description:
          'Asegurás alivio inmediato en reservas brutas y financiamiento para importaciones asiáticas, aunque enfriás la sintonía política con Washington.',
        tradeOffSummary:
          'Reservas +USD 650M · Brecha -2,2 pp · Riesgo País +35 pb · Seguridad Jurídica -2',
        tone: 'amber',
        effects: {
          netReservesUsdM: 650,
          fxGap: -2.2,
          countryRiskBps: 35,
          seguridadJuridica: -2,
        },
      },
      {
        id: 'priorizar-respaldo-washington-fmi',
        label: 'Priorizar Financiamiento Multilateral de Washington, FMI y BID/BM',
        jurisdictionTag: roleTag(role, 'ALINEAMIENTO FMI · BCRA', 'ESTRATEGIA WASHINGTON'),
        description:
          'Cancelás parcialmente exposición bilateral a cambio de un fuerte respaldo occidental que comprime spreads y atrae capitales occidentales.',
        tradeOffSummary:
          'Riesgo País -75 pb · Credibilidad +6 · Seguridad Jurídica +5 · Reservas -USD 220M hoy',
        tone: 'emerald',
        effects: {
          countryRiskBps: -75,
          credibility: 6,
          seguridadJuridica: 5,
          netReservesUsdM: -220,
          fxGap: -1.5,
        },
      },
      {
        id: 'equilibrar-sin-nuevos-tramos',
        label: 'Pragmatismo Comercial: Rollover Técnico sin Activar Nuevos Tramos',
        jurisdictionTag: roleTag(role, 'GESTIÓN TÉCNICA RESERVAS', 'DIPLOMACIA PRAGMÁTICA'),
        description:
          'Mantenés ambos canales abiertos sin escalar costos geopolíticos ni comprometer reservas netas adicionales.',
        tradeOffSummary:
          'Reservas +USD 180M · Riesgo País -15 pb · Credibilidad +2 · Gobernabilidad +2%',
        tone: 'sky',
        effects: {
          netReservesUsdM: 180,
          countryRiskBps: -15,
          credibility: 2,
          governabilityDeltaPct: 2,
        },
      },
    ],
  },

  {
    id: 'pool-suba-tasas-eeuu-caida-soja-chicago',
    category: 'EXTERNO',
    thematicFront: 'judicial-institucional-geopolitico',
    severity: 'critical',
    isUnique: false,
    cooldownTurns: 13,
    roleCompatibility: 'AMBOS',
    eligibleRoles: rolesFromCompatibility('AMBOS'),
    title: 'Doble shock externo: salto en tasas del Tesoro de EEUU y desplome de la soja en Chicago',
    summary:
      'Un dato de inflación más fuerte en Estados Unidos fortalece el dólar global, dispara la tasa a 10 años y hunde los precios de los granos sudamericanos en una misma rueda.',
    sourceDesk: 'Mercados Globales · Fed / CBOT Chicago',
    baseWeight: 1.0,
    mutatorMultipliers: {
      contextoGlobal: { SHOCK_EXTERNO_FED: 2.0, ESTABLE: 1.0, VIENTO_DE_COLA: 0.4 },
      climaCiclo: { LA_NINA_SEVERA: 1.2, NEUTRO: 1.0, COSECHA_RECORD: 0.85 },
    },
    isEligible: (_s, mutators) => mutators.contextoGlobal !== 'VIENTO_DE_COLA',
    computeStateAffinity: (s) => ({
      multiplier: (s.globalContext?.fedRatePct ?? 4.5) >= 4.5 ? 1.8 : 1.1,
      reason: `Sensibilidad externa por tasa Fed (${(s.globalContext?.fedRatePct ?? 4.5).toFixed(2)}%) y precios agrícolas.`,
    }),
    buildOptions: (role): SystemicEventOption[] => [
      {
        id: 'deslizar-tc-proteger-itcrm',
        label: 'Acelerar el Deslizamiento Cambiario para Proteger el ITCRM y Exportaciones',
        jurisdictionTag: roleTag(role, 'CRAWLING PEG · BCRA', 'COMPETITIVIDAD EXPORTADORA'),
        description:
          'Absorbés el shock externo por precio evitando sangría de reservas y defendiendo la rentabilidad exportadora, pagando mayor inflación transitoria.',
        tradeOffSummary:
          'Reservas +USD 240M · Brecha -2,0 pp · EMAE +0,2% · IPC +0,7 pp · Imagen -3%',
        tone: 'amber',
        effects: {
          netReservesUsdM: 240,
          fxGap: -2.0,
          emaeDeltaPct: 0.2,
          activityIndex: 0.4,
          monthlyInflation: 0.7,
          remInflation3m: 0.4,
          presidentialApprovalDeltaPct: -3,
        },
      },
      {
        id: 'subir-tasa-local-evitar-fuga',
        label: 'Endurecer la Tasa Local para Igualar el Salto Externo y Frenar Fuga',
        jurisdictionTag: roleTag(role, 'TASA DE REFERENCIA BCRA', 'COORDINACIÓN MONETARIA'),
        description:
          'Defendés el peso y el proceso de desinflación con firmeza ortodoxa, aceptando mayor enfriamiento del PBI en el trimestre.',
        tradeOffSummary:
          'Brecha -3,2 pp · IPC -0,2 pp · Credibilidad +4 · EMAE -0,6% · Riesgo País +15 pb',
        tone: 'sky',
        effects: {
          fxGap: -3.2,
          monthlyInflation: -0.2,
          credibility: 4,
          emaeDeltaPct: -0.6,
          activityIndex: -1.1,
          countryRiskBps: 15,
        },
      },
      {
        id: 'usar-reservas-amortiguar-shock',
        label: 'Usar Reservas Netas como Colchón para Amortiguar la Volatilidad',
        jurisdictionTag: roleTag(role, 'INTERVENCIÓN ESTABILIZADORA', 'DEFENSA ANCLA CAMBIARIA'),
        description:
          'Sostenés el consumo y la calma cambiaria en la calle sin devaluar ni enfriar el crédito, a expensas de un drenaje significativo de divisas.',
        tradeOffSummary:
          'IPC 0 pp · EMAE +0,1% · Imagen +1% · Reservas -USD 620M · Riesgo País +45 pb',
        tone: 'red',
        effects: {
          emaeDeltaPct: 0.1,
          presidentialApprovalDeltaPct: 1,
          netReservesUsdM: -620,
          countryRiskBps: 45,
          credibility: -3,
        },
      },
    ],
  },

  {
    id: 'pool-auditoria-fmi-atraso-cambiario',
    category: 'EXTERNO',
    thematicFront: 'judicial-institucional-geopolitico',
    severity: 'warning',
    isUnique: false,
    cooldownTurns: 13,
    roleCompatibility: 'AMBOS',
    eligibleRoles: rolesFromCompatibility('AMBOS'),
    title: 'Misión técnica del FMI observa atraso cambiario y exige acelerar compras de reservas netas',
    summary:
      'El Staff del Fondo señala en su borrador trimestral que el tipo de cambio real se apreció más rápido de lo previsto y condiciona el próximo desembolso a mayor acumulación en el MULC.',
    sourceDesk: 'Fondo Monetario Internacional · Staff Review',
    baseWeight: 1.05,
    mutatorMultipliers: {
      contextoGlobal: { SHOCK_EXTERNO_FED: 1.3, ESTABLE: 1.0, VIENTO_DE_COLA: 0.8 },
    },
    isEligible: (s) => s.itcrm < 98 || s.netReservesUsdM < 7500,
    computeStateAffinity: (s) => ({
      multiplier: s.itcrm < 86 || s.netReservesUsdM < 1500 ? 1.9 : 1.1,
      reason: `Staff FMI monitorea ITCRM (${s.itcrm.toFixed(1)} pts) y reservas netas (USD ${s.netReservesUsdM.toLocaleString('es-AR')}M).`,
    }),
    buildOptions: (role): SystemicEventOption[] => [
      {
        id: 'comprometer-meta-extra-mulc',
        label: 'Comprometer Meta Extra de Compras en el MULC y Asegurar el Desembolso',
        jurisdictionTag: roleTag(role, 'ACUMULACIÓN BCRA', 'MEMORÁNDUM FMI'),
        description:
          'Destrabás los fondos frescos del FMI y comprimís Riesgo País, absorbiendo un leve ajuste de competitividad e intervención planificada.',
        tradeOffSummary:
          'Reservas +USD 580M · Riesgo País -45 pb · Credibilidad +4 · IPC +0,2 pp',
        tone: 'emerald',
        effects: {
          netReservesUsdM: 580,
          countryRiskBps: -45,
          credibility: 4,
          monthlyInflation: 0.2,
          fxGap: -1.8,
        },
      },
      {
        id: 'ampliar-banda-flotacion',
        label: 'Ampliar la Banda Cambiaria hacia un Esquema de Flotación Más Flexible',
        jurisdictionTag: roleTag(role, 'RÉGIMEN CAMBIARIO BCRA', 'ACUERDO ESTRUCTURAL FMI'),
        description:
          'Conformás el diagnóstico técnico del Staff y corregís el atraso cambiario sin salto discreto, aceptando mayor volatilidad de precios en el corto plazo.',
        tradeOffSummary:
          'Reservas +USD 340M · Brecha -3,5 pp · Riesgo País -30 pb · IPC +0,5 pp · EMAE +0,2%',
        tone: 'sky',
        effects: {
          netReservesUsdM: 340,
          fxGap: -3.5,
          countryRiskBps: -30,
          monthlyInflation: 0.5,
          emaeDeltaPct: 0.2,
          activityIndex: 0.4,
        },
      },
      {
        id: 'pedir-waiver-politico-fmi',
        label: 'Sostener el Ancla Actual y Negociar un Waiver Político en el Directorio',
        jurisdictionTag: roleTag(role, 'DEFENSA ANCLA ACTUAL', 'NEGOCIACIÓN DIRECTORIO FMI'),
        description:
          'Protegés el sendero de desinflación e imagen interna sin tocar el dólar oficial, pero demorás el desembolso y el mercado exige mayor prima de riesgo.',
        tradeOffSummary:
          'IPC -0,1 pp · Imagen +2% · Riesgo País +50 pb · Brecha +2,4 pp · Credibilidad -3',
        tone: 'amber',
        effects: {
          monthlyInflation: -0.1,
          presidentialApprovalDeltaPct: 2,
          countryRiskBps: 50,
          fxGap: 2.4,
          credibility: -3,
        },
      },
    ],
  },

  // ============================================================================
  // 6. CISNES NEGROS DE ALTA TENSIÓN (3 eventos raros de bajo peso base)
  // ============================================================================
  {
    id: 'pool-cisne-negro-ciberataque-bancario',
    category: 'CISNE_NEGRO',
    thematicFront: 'cisnes-negros',
    severity: 'critical',
    isUnique: true,
    cooldownTurns: 16,
    roleCompatibility: 'BCRA',
    eligibleRoles: rolesFromCompatibility('BCRA'),
    title: 'Cisne Negro: Ciberataque masivo paraliza cámaras compensadoras y deja al sistema bancario 48hs sin clearing',
    summary:
      'Un ataque coordinado de ransomware afecta redes interbancarias, transferencias inmediatas y compensación de cheques, generando colas en cajeros y fuerte pánico operativo.',
    sourceDesk: 'ALERTA SISTÉMICA · Sistema Nacional de Pagos / SEFyC',
    baseWeight: 0.32,
    mutatorMultipliers: {
      contextoGlobal: { SHOCK_EXTERNO_FED: 1.35, ESTABLE: 1.0, VIENTO_DE_COLA: 0.75 },
      climaSocialPolitico: { CONFLICTIVIDAD_ALTA: 1.25, EQUILIBRADO: 1.0, CONSENSUAL: 0.8 },
    },
    isEligible: () => true,
    computeStateAffinity: () => ({
      multiplier: 1.0,
      reason: 'Evento extremo de baja probabilidad y alto impacto sobre la infraestructura de pagos.',
    }),
    buildOptions: (): SystemicEventOption[] => [
      {
        id: 'inyeccion-liquidez-emergencia-bcra',
        label: 'Activar Inyección de Liquidez de Emergencia y Billetes Físicos en Bancos',
        jurisdictionTag: 'BCRA · PRESTAMISTA ÚLTIMA INSTANCIA',
        description:
          'Abastecés de efectivo a todas las sucursales para cortar de raíz cualquier rumor de corralito, absorbiendo emisión transitoria que deberás esterilizar luego.',
        tradeOffSummary:
          'Credibilidad +4 · Imagen +3% · EMAE -0,4% · IPC +0,5 pp · Brecha +2,5 pp',
        tone: 'sky',
        effects: {
          credibility: 4,
          presidentialApprovalDeltaPct: 3,
          emaeDeltaPct: -0.4,
          activityIndex: -0.7,
          monthlyInflation: 0.5,
          fxGap: 2.5,
        },
      },
      {
        id: 'feriado-cambiario-preventivo-48hs',
        label: 'Decretar Feriado Bancario y Cambiario Preventivo por 48 Horas',
        jurisdictionTag: 'DIRECTORIO BCRA · FERIADO PREVENTIVO',
        description:
          'Blindás las reservas y los servidores mientras los equipos técnicos restauran el clearing, pero el cierre paraliza comercios y dispara el dólar informal.',
        tradeOffSummary:
          'Reservas USD 0 · EMAE -0,9% · Brecha +6,5 pp · Riesgo País +90 pb · Imagen -5%',
        tone: 'red',
        effects: {
          emaeDeltaPct: -0.9,
          activityIndex: -1.6,
          fxGap: 6.5,
          countryRiskBps: 90,
          presidentialApprovalDeltaPct: -5,
          socialUnrestPct: 7,
        },
      },
      {
        id: 'respaldo-banca-publica-contingencia',
        label: 'Operar Clearing de Contingencia Respaldado por Banca Pública y Red Alternativa',
        jurisdictionTag: 'COORDINACIÓN BCRA · BANCA PÚBLICA',
        description:
          'Mantenés pagos salariales y transferencias críticas abiertas con respaldo técnico estatal y auditoría forense, limitando el contagio con menor emisión.',
        tradeOffSummary:
          'EMAE -0,5% · Riesgo País +35 pb · Caja CUT -$0,22 B · Credibilidad +3 · Brecha +1,8 pp',
        tone: 'emerald',
        effects: {
          emaeDeltaPct: -0.5,
          activityIndex: -0.9,
          countryRiskBps: 35,
          cajaCUT: -0.22,
          credibility: 3,
          fxGap: 1.8,
        },
      },
    ],
  },

  {
    id: 'pool-cisne-negro-liquidez-banco-mediano',
    category: 'CISNE_NEGRO',
    thematicFront: 'cisnes-negros',
    severity: 'critical',
    isUnique: true,
    cooldownTurns: 16,
    roleCompatibility: 'BCRA',
    eligibleRoles: rolesFromCompatibility('BCRA'),
    title: 'Cisne Negro: Crisis de liquidez en un banco comercial mediano tras fuerte caída de bonos soberanos',
    summary:
      'Una entidad de alcance nacional sufre retiros acelerados de depósitos corporativos por su alta exposición a deuda pública de largo plazo, encendiendo alarmas de contagio interbancario.',
    sourceDesk: 'ALERTA SEFyC · Supervisión de Entidades Financieras',
    baseWeight: 0.34,
    mutatorMultipliers: {
      contextoGlobal: { SHOCK_EXTERNO_FED: 1.4, ESTABLE: 1.0, VIENTO_DE_COLA: 0.65 },
    },
    isEligible: (s) => (s.capitalMarkets?.countryRiskBps ?? 900) >= 550 || s.fxGap >= 12,
    computeStateAffinity: (s) => ({
      multiplier: (s.capitalMarkets?.countryRiskBps ?? 900) >= 1100 ? 1.45 : 0.95,
      reason: `Desvalorización de cartera de bonos tensa liquidez de entidad mediana.`,
    }),
    buildOptions: (): SystemicEventOption[] => [
      {
        id: 'activar-redescuentos-puts',
        label: 'Activar Ventanilla de Redescuentos y Puts de Liquidez para Contener Contagio',
        jurisdictionTag: 'BCRA · REDESCUENTOS / PUTS',
        description:
          'Frenás la corrida sistémica al instante garantizando cada depósito sin quiebras visibles, a costa de expansión monetaria inmediata y presión sobre la brecha.',
        tradeOffSummary:
          'Riesgo País +25 pb · Brecha +3,2 pp · IPC +0,6 pp · Credibilidad +2 · EMAE -0,2%',
        tone: 'amber',
        effects: {
          countryRiskBps: 25,
          fxGap: 3.2,
          monthlyInflation: 0.6,
          credibility: 2,
          emaeDeltaPct: -0.2,
        },
      },
      {
        id: 'coordinar-absorcion-banco-grande',
        label: 'Coordinar Absorción Ordenada de Cartera y Sucursales por un Banco Privado Grande',
        jurisdictionTag: 'SEFyC · RESOLUCIÓN BANCARIA',
        description:
          'Ejecutás una salida de mercado impecable que protege ahorristas sin emitir dinero ni usar fondos fiscales, fortaleciendo la confianza regulatoria.',
        tradeOffSummary:
          'Credibilidad +6 · Riesgo País -25 pb · Seguridad Jurídica +4 · EMAE -0,3% · Reservas -USD 120M',
        tone: 'emerald',
        effects: {
          credibility: 6,
          countryRiskBps: -25,
          seguridadJuridica: 4,
          emaeDeltaPct: -0.3,
          activityIndex: -0.5,
          netReservesUsdM: -120,
        },
      },
      {
        id: 'intervencion-directa-suspension',
        label: 'Disponer Intervención Directa y Suspensión Operativa por 30 Días',
        jurisdictionTag: 'SEFyC · INTERVENCIÓN JUDICIAL',
        description:
          'Aplicás rigor máximo sin salvatajes financieros, evitando emisión monetaria pero desatando nerviosismo entre depositantes y golpeando el crédito PyME.',
        tradeOffSummary:
          'IPC -0,1 pp · Riesgo País +95 pb · Brecha +5,0 pp · EMAE -0,8% · Imagen -4%',
        tone: 'red',
        effects: {
          monthlyInflation: -0.1,
          countryRiskBps: 95,
          fxGap: 5.0,
          emaeDeltaPct: -0.8,
          activityIndex: -1.4,
          presidentialApprovalDeltaPct: -4,
          socialUnrestPct: 6,
        },
      },
    ],
  },

  {
    id: 'pool-cisne-negro-escandalo-gabinete-licitacion',
    category: 'CISNE_NEGRO',
    thematicFront: 'cisnes-negros',
    severity: 'critical',
    isUnique: true,
    cooldownTurns: 16,
    roleCompatibility: 'AMBOS',
    eligibleRoles: rolesFromCompatibility('AMBOS'),
    title: 'Cisne Negro: Estalla escándalo político en el gabinete económico en plena rueda de licitación del Tesoro',
    summary:
      'Una denuncia periodística de alto impacto sobre contrataciones vinculadas a asesores cercanos sacude a la Casa Rosada minutos antes del cierre de ofertas bancarias, disparando el Riesgo País.',
    sourceDesk: 'ALERTA POLÍTICA · Casa Rosada / Mercados',
    baseWeight: 0.34,
    mutatorMultipliers: {
      climaSocialPolitico: { CONFLICTIVIDAD_ALTA: 1.45, EQUILIBRADO: 1.0, CONSENSUAL: 0.65 },
    },
    isEligible: () => true,
    computeStateAffinity: (s) => ({
      multiplier: s.politicalTension >= 55 ? 1.35 : 0.95,
      reason: 'Shock político inesperado de baja frecuencia que golpea expectativas soberanas.',
    }),
    buildOptions: (role): SystemicEventOption[] => [
      {
        id: 'ratificar-equipo-atril',
        label: 'Ratificar al Equipo Económico y el Rumbo Macro en Conferencia desde El Atril',
        jurisdictionTag: roleTag(role, 'CONFERENCIA BCRA', 'EL ATRIL · CASA ROSADA'),
        description:
          'Priorizás continuidad técnica para frenar la salida de inversores financieros, asumiendo el desgaste político e imagen ante la opinión pública.',
        tradeOffSummary:
          'Riesgo País +35 pb (contiene pánico) · Brecha +2,0 pp · Imagen -6% · Gobernabilidad -4% · Credibilidad +1',
        tone: 'amber',
        effects: {
          countryRiskBps: 35,
          fxGap: 2.0,
          presidentialApprovalDeltaPct: -6,
          governabilityDeltaPct: -4,
          credibility: 1,
          politicalTension: 6,
        },
      },
      {
        id: 'relanzar-plan-consenso',
        label: 'Apartar Involucrados y Relanzar el Gabinete con una Figura Técnica de Consenso',
        jurisdictionTag: roleTag(role, 'SEÑAL INSTITUCIONAL', 'RELANZAMIENTO POLÍTICO'),
        description:
          'Cortás la hemorragia política rápidamente recuperando gobernabilidad e imagen, a cambio de un pico pasajero de incertidumbre sobre la continuidad de medidas.',
        tradeOffSummary:
          'Imagen +3% · Gobernabilidad +5% · Seguridad Jurídica +3 · Riesgo País +55 pb · Brecha +2,8 pp',
        tone: 'sky',
        effects: {
          presidentialApprovalDeltaPct: 3,
          governabilityDeltaPct: 5,
          seguridadJuridica: 3,
          countryRiskBps: 55,
          fxGap: 2.8,
          politicalTension: -3,
        },
      },
      {
        id: 'endurecer-ancla-shock',
        label: 'Responder con Shock de Disciplina: Sobre-cumplir Meta Fiscal y Ancla Monetaria',
        jurisdictionTag: roleTag(role, 'SHOCK MONETARIO BCRA', 'BLINDAJE FISCAL SHOCK'),
        description:
          'Sobrerreaccionás con ortodoxia dura para demostrar a Wall Street que el programa está por encima del ruido político, enfriando el consumo y la actividad.',
        tradeOffSummary:
          'Riesgo País -15 pb · Brecha -1,8 pp · Credibilidad +5 · EMAE -0,6% · Imagen -4%',
        tone: 'emerald',
        effects: {
          countryRiskBps: -15,
          fxGap: -1.8,
          credibility: 5,
          emaeDeltaPct: -0.6,
          activityIndex: -1.1,
          presidentialApprovalDeltaPct: -4,
          treasuryDeficitTrn: -0.15,
        },
      },
    ],
  },

  // ============================================================================
  // 7. CISNES BLANCOS Y OPORTUNIDADES POSITIVAS (3 eventos condicionales al buen desempeño)
  // ============================================================================
  {
    id: 'pool-cisne-blanco-mega-rigi-litio-gnl',
    category: 'CISNE_BLANCO',
    thematicFront: 'cisnes-blancos',
    severity: 'opportunity',
    isUnique: true,
    cooldownTurns: 16,
    roleCompatibility: 'AMBOS',
    eligibleRoles: rolesFromCompatibility('AMBOS'),
    title: 'Cisne Blanco: Consorcio global anuncia mega-inversión RIGI de USD 4.500M en litio, cobre y GNL',
    summary:
      'Respaldado por la estabilidad macro y previsibilidad regulatoria alcanzada, un grupo internacional confirma desembolsos multianuales en minería cordillerana y licuefacción de gas.',
    sourceDesk: 'Inversión Extranjera Directa · Mesa RIGI',
    baseWeight: 0.85,
    mutatorMultipliers: {
      contextoGlobal: { VIENTO_DE_COLA: 1.9, ESTABLE: 1.0, SHOCK_EXTERNO_FED: 0.45 },
      climaSocialPolitico: { CONSENSUAL: 1.4, EQUILIBRADO: 1.0, CONFLICTIVIDAD_ALTA: 0.6 },
    },
    // Condicional al buen desempeño: requiere estabilidad cambiaria y seguridad jurídica
    isEligible: (s) =>
      (s.seguridadJuridica ?? 60) >= 54 &&
      s.fxGap <= 38 &&
      s.monthlyInflation <= 7.5,
    computeStateAffinity: (s) => ({
      multiplier: (s.seguridadJuridica ?? 60) >= 65 && s.fxGap <= 20 ? 1.9 : 1.15,
      reason: `Seguridad Jurídica (${s.seguridadJuridica ?? 60}/100) y brecha contenida (${s.fxGap.toFixed(1)}%) destraban mega-inversiones.`,
    }),
    buildOptions: (role): SystemicEventOption[] => [
      {
        id: 'acelerar-permisos-rigi',
        label: 'Acelerar Permisos Ambientales y Fiscales para Adelantar el Primer Desembolso',
        jurisdictionTag: roleTag(role, 'INGRESO DIVISAS IED', 'VENTANILLA EXPRESS RIGI'),
        description:
          'Maximizás el ingreso inmediato de divisas, el salto de inversión privada y la compresión del Riesgo País, enfrentando algunas críticas ambientalistas locales.',
        tradeOffSummary:
          'Reservas +USD 950M · EMAE +0,9% · Riesgo País -65 pb · Credibilidad +5 · Tensión +2',
        tone: 'emerald',
        effects: {
          netReservesUsdM: 950,
          emaeDeltaPct: 0.9,
          activityIndex: 1.6,
          countryRiskBps: -65,
          credibility: 5,
          fxGap: -2.8,
          politicalTension: 2,
          presidentialApprovalDeltaPct: 4,
        },
      },
      {
        id: 'exigir-integracion-proveedores-locales',
        label: 'Negociar 35% de Integración de Proveedores Industriales y PyMEs Argentinas',
        jurisdictionTag: roleTag(role, 'CADENA DE VALOR LOCAL', 'DESARROLLO PROVEEDORES'),
        description:
          'Multiplicás el derrame sobre el empleo industrial y la gobernabilidad provincial con un flujo de capitales levemente más gradual.',
        tradeOffSummary:
          'Reservas +USD 620M · EMAE +1,1% · Gobernabilidad +6% · Imagen +5% · Riesgo País -35 pb',
        tone: 'sky',
        effects: {
          netReservesUsdM: 620,
          emaeDeltaPct: 1.1,
          activityIndex: 1.9,
          governabilityDeltaPct: 6,
          presidentialApprovalDeltaPct: 5,
          countryRiskBps: -35,
          fxGap: -1.8,
        },
      },
      {
        id: 'destinar-regalias-infraestructura',
        label: 'Afectar Regalías Anticipadas a Fondo de Infraestructura Ferroviaria y Portuaria',
        jurisdictionTag: roleTag(role, 'AHORRO ESTRUCTURAL', 'INFRAESTRUCTURA ESTRATÉGICA'),
        description:
          'Convertís la bonanza en competitividad logística permanente y reforzás las cuentas públicas con visión de largo plazo.',
        tradeOffSummary:
          'Reservas +USD 700M · Caja CUT +$0,42 B · EMAE +0,7% · Seguridad Jurídica +5 · Riesgo País -50 pb',
        tone: 'amber',
        effects: {
          netReservesUsdM: 700,
          cajaCUT: 0.42,
          emaeDeltaPct: 0.7,
          activityIndex: 1.3,
          seguridadJuridica: 5,
          countryRiskBps: -50,
          credibility: 4,
        },
      },
    ],
  },

  {
    id: 'pool-cisne-blanco-upgrade-calificacion',
    category: 'CISNE_BLANCO',
    thematicFront: 'cisnes-blancos',
    severity: 'opportunity',
    isUnique: true,
    cooldownTurns: 16,
    roleCompatibility: 'AMBOS',
    eligibleRoles: rolesFromCompatibility('AMBOS'),
    title: 'Cisne Blanco: Agencias elevan la calificación soberana y fondos emergentes regresan a bonos argentinos',
    summary:
      'La consistencia fiscal sostenida y la baja de la brecha convencen a las calificadoras de subir dos escalones la nota crediticia, reabriendo el acceso voluntario a mercados globales.',
    sourceDesk: 'Nueva York / Londres · Upgrade Calificación Crediticia',
    baseWeight: 0.85,
    mutatorMultipliers: {
      contextoGlobal: { VIENTO_DE_COLA: 2.0, ESTABLE: 1.0, SHOCK_EXTERNO_FED: 0.35 },
    },
    // Condicional al buen desempeño: superávit/equilibrio fiscal sostenido y brecha baja
    isEligible: (s) =>
      s.treasuryDeficitTrn <= 0.35 &&
      s.fxGap <= 28 &&
      s.credibility >= 52,
    computeStateAffinity: (s) => ({
      multiplier: s.treasuryDeficitTrn <= 0 && s.fxGap <= 15 ? 2.1 : 1.2,
      reason: `Disciplina fiscal y brecha comprimida (${s.fxGap.toFixed(1)}%) gatillan upgrade crediticio.`,
    }),
    buildOptions: (role): SystemicEventOption[] => [
      {
        id: 'reperfilar-vencimientos-menor-tasa',
        label: 'Aprovechar el Upgrade para Reperfilar Vencimientos 2027–2029 a Menor Tasa',
        jurisdictionTag: roleTag(role, 'MERCADO DE CAPITALES', 'GESTIÓN DE PASIVOS'),
        description:
          'Despejás el muro de vencimientos en dólares y comprimís el costo financiero soberano de forma estructural, consolidando la credibilidad.',
        tradeOffSummary:
          'Riesgo País -110 pb · Credibilidad +7 · Reservas +USD 520M · Caja CUT +$0,30 B · Brecha -2,5 pp',
        tone: 'emerald',
        effects: {
          countryRiskBps: -110,
          credibility: 7,
          netReservesUsdM: 520,
          cajaCUT: 0.3,
          fxGap: -2.5,
          presidentialApprovalDeltaPct: 4,
        },
      },
      {
        id: 'acumular-reservas-sin-emitir',
        label: 'Usar el Ingreso de Capitales para Acumular Reservas Netas sin Emisión',
        jurisdictionTag: roleTag(role, 'BALANCE BCRA · RESERVAS', 'COMPRA RESERVAS TESORO'),
        description:
          'Blindás el balance del Banco Central aprovechando la oferta de dólares financieros mientras mantenés estricta neutralidad monetaria.',
        tradeOffSummary:
          'Reservas +USD 1.050M · Brecha -3,2 pp · Riesgo País -75 pb · IPC -0,2 pp · Credibilidad +5',
        tone: 'sky',
        effects: {
          netReservesUsdM: 1050,
          fxGap: -3.2,
          countryRiskBps: -75,
          monthlyInflation: -0.2,
          credibility: 5,
        },
      },
      {
        id: 'bajar-impuestos-distorsivos',
        label: 'Capitalizar el Menor Costo Financiero para Bajar Impuestos Distorsivos (Cheque / PAIS)',
        jurisdictionTag: roleTag(role, 'ALIVIO PRODUCTIVO', 'REBAJA TRIBUTARIA'),
        description:
          'Impulsás un salto genuino de competitividad, consumo e inversión privada devolviendo aire impositivo al sector productivo.',
        tradeOffSummary:
          'EMAE +1,0% · IPC -0,4 pp · Imagen +6% · Gobernabilidad +5% · Caja CUT -$0,22 B',
        tone: 'amber',
        effects: {
          emaeDeltaPct: 1.0,
          activityIndex: 1.8,
          monthlyInflation: -0.4,
          presidentialApprovalDeltaPct: 6,
          governabilityDeltaPct: 5,
          cajaCUT: -0.22,
          countryRiskBps: -45,
        },
      },
    ],
  },

  {
    id: 'pool-cisne-blanco-cosecha-historica',
    category: 'CISNE_BLANCO',
    thematicFront: 'cisnes-blancos',
    severity: 'opportunity',
    isUnique: true,
    cooldownTurns: 16,
    roleCompatibility: 'AMBOS',
    eligibleRoles: rolesFromCompatibility('AMBOS'),
    title: 'Cisne Blanco: Cosecha fina y gruesa histórica con precios firmes desata récord de divisas del agro',
    summary:
      'Rendimientos récord en trigo, maíz y soja coinciden con demanda firme en Asia, generando un superávit comercial extraordinario y holgura inesperada en el MULC.',
    sourceDesk: 'Zona Núcleo · Récord Agroexportador',
    baseWeight: 0.85,
    mutatorMultipliers: {
      climaCiclo: { COSECHA_RECORD: 2.3, NEUTRO: 1.0, LA_NINA_SEVERA: 0.2 },
      contextoGlobal: { VIENTO_DE_COLA: 1.65, ESTABLE: 1.0, SHOCK_EXTERNO_FED: 0.65 },
    },
    // Condicional: no puede dispararse bajo La Niña severa ni con commodities desplomados
    isEligible: (s, mutators) =>
      mutators.climaCiclo !== 'LA_NINA_SEVERA' && (s.globalContext?.commoditiesIndex ?? 100) >= 92,
    computeStateAffinity: (s) => ({
      multiplier: (s.globalContext?.commoditiesIndex ?? 100) >= 108 ? 1.9 : 1.15,
      reason: `Commodities firmes (${s.globalContext?.commoditiesIndex ?? 100} pts) y cosecha récord potencian liquidación.`,
    }),
    buildOptions: (role): SystemicEventOption[] => [
      {
        id: 'acelerar-salida-cepo-cosecha',
        label: 'Usar el Colchón de Divisas para Acelerar la Salida Ordenada del Cepo',
        jurisdictionTag: roleTag(role, 'UNIFICACIÓN CAMBIARIA', 'NORMALIZACIÓN MACRO'),
        description:
          'Aprovechás la abundancia comercial para desarmar restricciones cambiarias sin corrida, bajando la brecha y atrayendo inversión real.',
        tradeOffSummary:
          'Reservas +USD 850M · Brecha -6,0 pp · Riesgo País -80 pb · EMAE +0,7% · Credibilidad +6',
        tone: 'emerald',
        effects: {
          netReservesUsdM: 850,
          fxGap: -6.0,
          countryRiskBps: -80,
          emaeDeltaPct: 0.7,
          activityIndex: 1.3,
          credibility: 6,
          seguridadJuridica: 5,
        },
      },
      {
        id: 'bajar-retenciones-gradualmente',
        label: 'Bajar Retenciones Gradualmente para Sostener Récord de Siembra el Próximo Ciclo',
        jurisdictionTag: roleTag(role, 'INCENTIVO EXPORTADOR', 'BAJA DE RETENCIONES'),
        description:
          'Premiás al sector productivo consolidando el salto de actividad en el interior y la gobernabilidad federal, resignando parte de la caja fiscal extra.',
        tradeOffSummary:
          'Reservas +USD 720M · EMAE +1,0% · Gobernabilidad +6% · Imagen +5% · Caja CUT +$0,12 B',
        tone: 'sky',
        effects: {
          netReservesUsdM: 720,
          emaeDeltaPct: 1.0,
          activityIndex: 1.8,
          governabilityDeltaPct: 6,
          presidentialApprovalDeltaPct: 5,
          cajaCUT: 0.12,
          silobolsasStock: -4.0,
        },
      },
      {
        id: 'cancelar-deuda-tesoro-bcra',
        label: 'Destinar el Superávit Extraordinario a Cancelar Letras Intransferibles con el BCRA',
        jurisdictionTag: roleTag(role, 'CAPITALIZACIÓN BCRA', 'SANEAMIENTO BALANCE'),
        description:
          'Usás la bonanza agrícola para sanear definitivamente el patrimonio del Banco Central y blindar el ancla antiinflacionaria de largo plazo.',
        tradeOffSummary:
          'Reservas +USD 1.150M · Caja CUT +$0,55 B · Credibilidad +7 · IPC -0,4 pp · Riesgo País -70 pb',
        tone: 'amber',
        effects: {
          netReservesUsdM: 1150,
          cajaCUT: 0.55,
          credibility: 7,
          monthlyInflation: -0.4,
          countryRiskBps: -70,
          fxGap: -3.5,
        },
      },
    ],
  },
];

/**
 * Secuelas ramificadas exclusivas disparadas por decisiones dentro del pool de 32 eventos.
 */
export const EVENTS_POOL_FOLLOWUPS: SystemicEventDefinition[] = [
  {
    id: 'pool-rebote-precio-carne-ipc',
    category: 'PRODUCTIVO',
    thematicFront: 'sector-real-agro-energia',
    severity: 'warning',
    isUnique: false,
    cooldownTurns: 12,
    isFollowUpOnly: true,
    roleCompatibility: 'AMBOS',
    eligibleRoles: rolesFromCompatibility('AMBOS'),
    title: 'Secuela Ganadera: Faltante de hacienda dispara un rebote del 18% en el precio de la carne en mostrador',
    summary:
      'Cinco meses después de la liquidación acelerada de vientres, la menor oferta de novillos en Cañuelas golpea de lleno la canasta alimentaria del IPC y el poder adquisitivo urbano.',
    sourceDesk: 'Secuela Ciclo Bovino · Carnicerías e IPC Alimentos',
    baseWeight: 0.1,
    computeStateAffinity: () => ({
      multiplier: 1.0,
      reason: 'Rebote inevitable de precios cárnicos tras caída previa del stock ganadero.',
    }),
    buildOptions: (role): SystemicEventOption[] => [
      {
        id: 'absorber-rebote-sin-controles',
        label: 'Absorber el Rebote sin Controles y Permitir Recomposición del Rodeo',
        jurisdictionTag: roleTag(role, 'ANCLA MONETARIA PURA', 'LIBRE MERCADO'),
        description:
          'Evitás repetir parches que destruyan oferta futura y preservás seguridad jurídica, aceptando un golpe temporal en el IPC mensual y la imagen.',
        tradeOffSummary:
          'IPC +0,8 pp · Imagen -4% · Stock Ganadero +5 pts · Seguridad Jurídica +2',
        tone: 'sky',
        effects: {
          monthlyInflation: 0.8,
          presidentialApprovalDeltaPct: -4,
          stockGanaderoDelta: 5,
          seguridadJuridica: 2,
        },
      },
      {
        id: 'importar-cortes-sustitutos-arancel-cero',
        label: 'Habilitar Importación Temporal sin Arancel de Carne Porcina, Aviar y Cortes Vacunos',
        jurisdictionTag: roleTag(role, 'ALIVIO PRECIOS MULC', 'APERTURA ALIMENTOS'),
        description:
          'Moderás a la mitad el impacto sobre el IPC de alimentos sin castigar al productor local, con un costo acotado en reservas comerciales.',
        tradeOffSummary:
          'IPC +0,3 pp · Reservas -USD 160M · Imagen -1% · Malestar -3%',
        tone: 'emerald',
        effects: {
          monthlyInflation: 0.3,
          netReservesUsdM: -160,
          presidentialApprovalDeltaPct: -1,
          socialUnrestPct: -3,
        },
      },
      {
        id: 'acuerdo-precios-frigorificos',
        label: 'Negociar Canasta de Cortes Populares con Frigoríficos Exportadores',
        jurisdictionTag: roleTag(role, 'COORDINACIÓN PRECIOS', 'ACUERDO FRIGORÍFICOS'),
        description:
          'Aliviás el impacto social en barrios populares a cambio de reintegros fiscales selectivos para los frigoríficos participantes.',
        tradeOffSummary:
          'IPC +0,4 pp · Imagen +2% · Caja CUT -$0,18 B · Malestar -4%',
        tone: 'amber',
        effects: {
          monthlyInflation: 0.4,
          presidentialApprovalDeltaPct: 2,
          cajaCUT: -0.18,
          socialUnrestPct: -4,
        },
      },
    ],
  },
];
