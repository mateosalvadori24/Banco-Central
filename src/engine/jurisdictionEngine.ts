import type {
  BilateralTradeAgreementId,
  CompetitionPolicyMode,
  EnergyInfrastructureState,
  MacroSnapshot,
  MinisterTradePolicyState,
  PensionMobilityFormula,
  ProductiveCreditLineMode,
  SefycSupervisionState,
  SmvmUpdateMode,
  WageBargainingHomologationMode,
} from '../simulation/types';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function round1(v: number): number {
  return Math.round(v * 10) / 10;
}

// ============================================================================
// 1. Jurisdicción Exclusiva BCRA: SEFyC y Dictámenes de Sostenibilidad
// ============================================================================

export function createInitialSefycState(): SefycSupervisionState {
  return {
    lastInspectionMonth: null,
    inspectionCooldownTurns: 0,
    authorizedEntitiesCount: 0,
    sustainabilityOpinionIssuedMonth: null,
    lastSustainabilityStance: 'none',
    fiscalWarningShieldTurns: 0,
    lastSefycNotice: null,
  };
}

export function normalizeSefycState(
  raw?: Partial<SefycSupervisionState> | null
): SefycSupervisionState {
  const def = createInitialSefycState();
  if (!raw) return def;
  return {
    lastInspectionMonth: typeof raw.lastInspectionMonth === 'number' ? raw.lastInspectionMonth : null,
    inspectionCooldownTurns: Math.max(0, Math.round(raw.inspectionCooldownTurns ?? 0)),
    authorizedEntitiesCount: Math.max(0, Math.round(raw.authorizedEntitiesCount ?? 0)),
    sustainabilityOpinionIssuedMonth:
      typeof raw.sustainabilityOpinionIssuedMonth === 'number'
        ? raw.sustainabilityOpinionIssuedMonth
        : null,
    lastSustainabilityStance:
      raw.lastSustainabilityStance === 'warn-fiscal-inconsistency' ||
      raw.lastSustainabilityStance === 'validate-fiscal-anchor'
        ? raw.lastSustainabilityStance
        : 'none',
    fiscalWarningShieldTurns: Math.max(0, Math.round(raw.fiscalWarningShieldTurns ?? 0)),
    lastSefycNotice: raw.lastSefycNotice ?? null,
  };
}

export interface JurisdictionActionResult {
  executed: boolean;
  notice: string;
  updatedSnapshot: MacroSnapshot;
}

/** SEFyC: Inspección de Liquidez y Solvencia del Sistema Financiero */
export function runSefycLiquidityInspection(current: MacroSnapshot): JurisdictionActionResult {
  const sefyc = normalizeSefycState(current.sefycSupervision);
  if (sefyc.inspectionCooldownTurns > 0) {
    const notice = `SEFyC ya auditó el sistema recientemente (próxima inspección integral habilitada en ${sefyc.inspectionCooldownTurns} turnos).`;
    return {
      executed: false,
      notice,
      updatedSnapshot: {
        ...current,
        sefycSupervision: { ...sefyc, lastSefycNotice: notice },
      },
    };
  }

  const notice =
    'Inspección SEFyC completada: auditoría de encajes, liquidez de bancos y cobertura de depósitos (+4 Credibilidad, refuerza estabilidad bancaria, leve fricción -2 Bancos).';
  return {
    executed: true,
    notice,
    updatedSnapshot: {
      ...current,
      credibility: Math.min(100, current.credibility + 4),
      sectors: {
        ...current.sectors,
        banks: Math.max(0, current.sectors.banks - 2),
      },
      sefycSupervision: {
        ...sefyc,
        lastInspectionMonth: current.month,
        inspectionCooldownTurns: 3,
        lastSefycNotice: notice,
      },
    },
  };
}

/** SEFyC: Autorización de Nueva Entidad Financiera / Banco Digital */
export function authorizeNewFinancialEntity(current: MacroSnapshot): JurisdictionActionResult {
  const sefyc = normalizeSefycState(current.sefycSupervision);
  if (sefyc.authorizedEntitiesCount >= 4) {
    const notice =
      'El sistema financiero ya alcanzó el cupo prudencial de nuevas licencias bancarias (4/4 entidades autorizadas en este mandato).';
    return {
      executed: false,
      notice,
      updatedSnapshot: {
        ...current,
        sefycSupervision: { ...sefyc, lastSefycNotice: notice },
      },
    };
  }

  const nextCount = sefyc.authorizedEntitiesCount + 1;
  const notice = `SEFyC autorizó nueva licencia financiera (#${nextCount}/4): amplía competencia bancaria y crédito productivo (+0,5 Actividad, +2 Credibilidad).`;
  return {
    executed: true,
    notice,
    updatedSnapshot: {
      ...current,
      activityIndex: round1(clamp(current.activityIndex + 0.5, 50, 145)),
      credibility: Math.min(100, current.credibility + 2),
      sectors: {
        ...current.sectors,
        banks: Math.min(100, current.sectors.banks + 3),
      },
      sefycSupervision: {
        ...sefyc,
        authorizedEntitiesCount: nextCount,
        lastSefycNotice: notice,
      },
    },
  };
}

/** BCRA: Emitir Dictamen Técnico de Sostenibilidad al Poder Ejecutivo */
export function issueBcraSustainabilityOpinion(
  current: MacroSnapshot,
  stance: 'warn-fiscal-inconsistency' | 'validate-fiscal-anchor'
): JurisdictionActionResult {
  const sefyc = normalizeSefycState(current.sefycSupervision);
  if (sefyc.sustainabilityOpinionIssuedMonth === current.month) {
    const notice = 'El Directorio del BCRA ya emitió su Dictamen de Sostenibilidad este mes.';
    return {
      executed: false,
      notice,
      updatedSnapshot: {
        ...current,
        sefycSupervision: { ...sefyc, lastSefycNotice: notice },
      },
    };
  }

  const prevRisk = current.capitalMarkets?.countryRiskBps ?? 1200;

  if (stance === 'warn-fiscal-inconsistency') {
    const notice =
      'Dictamen Técnico de Sostenibilidad (Advertencia): el BCRA alertó formalmente al Ejecutivo sobre inconsistencias fiscales y blindó la Carta Orgánica contra emisión (+5 Credibilidad, -35 pb Riesgo País, -5 Economía).';
    return {
      executed: true,
      notice,
      updatedSnapshot: {
        ...current,
        credibility: Math.min(100, current.credibility + 5),
        sectors: {
          ...current.sectors,
          economyMinistry: Math.max(0, current.sectors.economyMinistry - 5),
        },
        capitalMarkets: current.capitalMarkets
          ? {
              ...current.capitalMarkets,
              countryRiskBps: Math.max(220, prevRisk - 35),
            }
          : current.capitalMarkets,
        sefycSupervision: {
          ...sefyc,
          sustainabilityOpinionIssuedMonth: current.month,
          lastSustainabilityStance: stance,
          fiscalWarningShieldTurns: 2,
          lastSefycNotice: notice,
        },
      },
    };
  }

  // validate-fiscal-anchor
  if (current.treasuryDeficitTrn > 0.35) {
    const notice = `No es posible avalar el ancla fiscal con un déficit primario de -$${current.treasuryDeficitTrn.toFixed(2)} B/mes (requiere déficit ≤ $0,35 B para dictamen favorable).`;
    return {
      executed: false,
      notice,
      updatedSnapshot: {
        ...current,
        sefycSupervision: { ...sefyc, lastSefycNotice: notice },
      },
    };
  }

  const notice =
    'Dictamen Técnico de Sostenibilidad (Aval): el BCRA certificó la consistencia del ancla fiscal del Tesoro (+3 Credibilidad, +6 Economía, -30 pb Riesgo País).';
  return {
    executed: true,
    notice,
    updatedSnapshot: {
      ...current,
      credibility: Math.min(100, current.credibility + 3),
      sectors: {
        ...current.sectors,
        economyMinistry: Math.min(100, current.sectors.economyMinistry + 6),
      },
      capitalMarkets: current.capitalMarkets
        ? {
            ...current.capitalMarkets,
            countryRiskBps: Math.max(220, prevRisk - 30),
          }
        : current.capitalMarkets,
      sefycSupervision: {
        ...sefyc,
        sustainabilityOpinionIssuedMonth: current.month,
        lastSustainabilityStance: stance,
        lastSefycNotice: notice,
      },
    },
  };
}

export function advanceSefycCooldowns(
  raw?: Partial<SefycSupervisionState> | null
): SefycSupervisionState {
  const s = normalizeSefycState(raw);
  return {
    ...s,
    inspectionCooldownTurns: Math.max(0, s.inspectionCooldownTurns - 1),
    fiscalWarningShieldTurns: Math.max(0, s.fiscalWarningShieldTurns - 1),
  };
}

// ============================================================================
// 2. Jurisdicción Exclusiva Ministro: Energía/Paritarias y Comercio Exterior Real
// ============================================================================

export function createInitialEnergyInfrastructureState(): EnergyInfrastructureState {
  return {
    status: 'inactive',
    turnsRemaining: 4,
    launchedMonth: null,
  };
}

export function normalizeEnergyInfrastructureState(
  raw?: Partial<EnergyInfrastructureState> | null
): EnergyInfrastructureState {
  if (!raw) return createInitialEnergyInfrastructureState();
  return {
    status:
      raw.status === 'maturing' || raw.status === 'active' ? raw.status : 'inactive',
    turnsRemaining: Math.max(0, Math.round(raw.turnsRemaining ?? 4)),
    launchedMonth: typeof raw.launchedMonth === 'number' ? raw.launchedMonth : null,
  };
}

export function normalizeWageBargainingMode(v: unknown): WageBargainingHomologationMode {
  if (v === 'techo-paritario' || v === 'paritaria-libre') return v;
  return 'pauta-acordada';
}

export function normalizeCompetitionPolicyMode(v: unknown): CompetitionPolicyMode {
  if (v === 'acuerdos-precios' || v === 'apertura-disciplinadora') return v;
  return 'libre-competencia';
}

export function normalizeProductiveCreditLineMode(v: unknown): ProductiveCreditLineMode {
  if (v === 'pyme-bonificada' || v === 'inversion-exportadora') return v;
  return 'inactiva';
}

export function normalizePensionMobilityFormula(v: unknown): PensionMobilityFormula {
  if (v === 'recaudacion-salarios' || v === 'bonos-minima') return v;
  return 'ipc-mensual';
}

export function normalizeSmvmUpdateMode(v: unknown): SmvmUpdateMode {
  if (v === 'prudente' || v === 'recuperacion') return v;
  return 'indexado-ipc';
}

export interface BilateralTradeAgreementSpec {
  id: BilateralTradeAgreementId;
  name: string;
  partnerLabel: string;
  monthlyReservesUsdM: number;
  activityBonusPts: number;
  cpiImpactPp: number;
  countryRiskCutBps: number;
  initialUnrestFriction: number;
  description: string;
}

export const BILATERAL_TRADE_AGREEMENT_CATALOG: Record<
  BilateralTradeAgreementId,
  BilateralTradeAgreementSpec
> = {
  'mercosur-ue': {
    id: 'mercosur-ue',
    name: 'Acuerdo Comercial Mercosur – Unión Europea',
    partnerLabel: 'Unión Europea',
    monthlyReservesUsdM: 175,
    activityBonusPts: 0.45,
    cpiImpactPp: -0.18,
    countryRiskCutBps: -65,
    initialUnrestFriction: 3,
    description:
      'Abre cuotas agroindustriales y baja aranceles de bienes de capital europeos (+USD 175M/m, -65 pb RP).',
  },
  'acuerdo-eeuu': {
    id: 'acuerdo-eeuu',
    name: 'Acuerdo Bilateral de Comercio e Inversión EE.UU.',
    partnerLabel: 'Estados Unidos',
    monthlyReservesUsdM: 150,
    activityBonusPts: 0.4,
    cpiImpactPp: -0.14,
    countryRiskCutBps: -75,
    initialUnrestFriction: 2,
    description:
      'Acceso preferencial para energía, litio y economía del conocimiento con fuerte señal a Wall Street (-75 pb RP).',
  },
  'acuerdo-asia': {
    id: 'acuerdo-asia',
    name: 'Acuerdo Estratégico Asia / Indo-Pacífico',
    partnerLabel: 'Asia (China / India / ASEAN)',
    monthlyReservesUsdM: 210,
    activityBonusPts: 0.5,
    cpiImpactPp: -0.15,
    countryRiskCutBps: -45,
    initialUnrestFriction: 2,
    description:
      'Protocolos fitosanitarios de carnes, granos, litio y bienes industriales asiáticos (+USD 210M/m, -0,15 pp IPC).',
  },
  'mercosur-ampliado': {
    id: 'mercosur-ampliado',
    name: 'Complementación Industrial y Energética Mercosur',
    partnerLabel: 'Brasil / Región',
    monthlyReservesUsdM: 120,
    activityBonusPts: 0.55,
    cpiImpactPp: -0.08,
    countryRiskCutBps: -35,
    initialUnrestFriction: 1,
    description:
      'Integración automotriz y exportación de gas a Brasil/Chile (+0,55 Actividad, +USD 120M/m).',
  },
};

export const BILATERAL_TRADE_AGREEMENT_LIST: BilateralTradeAgreementSpec[] = [
  BILATERAL_TRADE_AGREEMENT_CATALOG['mercosur-ue'],
  BILATERAL_TRADE_AGREEMENT_CATALOG['acuerdo-eeuu'],
  BILATERAL_TRADE_AGREEMENT_CATALOG['acuerdo-asia'],
  BILATERAL_TRADE_AGREEMENT_CATALOG['mercosur-ampliado'],
];

export function createInitialTradePolicyState(): MinisterTradePolicyState {
  return {
    antidumpingActive: false,
    sectoralImportQuotas: false,
    signedAgreements: [],
    lastTradeNotice: null,
  };
}

export function normalizeTradePolicyState(
  raw?: Partial<MinisterTradePolicyState> | null
): MinisterTradePolicyState {
  if (!raw) return createInitialTradePolicyState();
  const signedAgreements = Array.isArray(raw.signedAgreements)
    ? raw.signedAgreements.filter(
        (id): id is BilateralTradeAgreementId => id in BILATERAL_TRADE_AGREEMENT_CATALOG
      )
    : [];
  return {
    antidumpingActive: Boolean(raw.antidumpingActive),
    sectoralImportQuotas: Boolean(raw.sectoralImportQuotas),
    signedAgreements,
    lastTradeNotice: raw.lastTradeNotice ?? null,
  };
}
