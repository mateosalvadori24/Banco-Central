import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

function createGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const TEXT_MODEL_CANDIDATES = [
  { model: 'gemini-3.1-flash-lite', thinkingLevel: ThinkingLevel.MINIMAL },
  { model: 'gemini-4-hydrogen', thinkingLevel: ThinkingLevel.LOW },
] as const;

const DAILY_QUOTA_COOLDOWN_MS = 15 * 60 * 1000;
const modelQuotaCooldownUntil = new Map<string, number>();

function isDailyQuotaError(errStr: string): boolean {
  const isQuota429 = errStr.includes('429') || errStr.includes('RESOURCE_EXHAUSTED');
  if (!isQuota429) return false;
  return (
    errStr.includes('PerDay') ||
    errStr.includes('per day') ||
    errStr.includes('GenerateRequestsPerDay') ||
    errStr.includes('limit: 20')
  );
}

function isTransientRetryableError(errStr: string): boolean {
  if (isDailyQuotaError(errStr)) return false;
  return (
    errStr.includes('503') ||
    errStr.includes('UNAVAILABLE') ||
    errStr.includes('500') ||
    errStr.includes('INTERNAL') ||
    errStr.includes('429') ||
    errStr.includes('RESOURCE_EXHAUSTED')
  );
}

async function generateJsonWithFailover(
  ai: GoogleGenAI,
  payload: {
    contents: string;
    systemInstruction: string;
    responseSchema: Record<string, unknown>;
  }
) {
  const now = Date.now();
  const activeCandidates = TEXT_MODEL_CANDIDATES.filter(
    (candidate) => (modelQuotaCooldownUntil.get(candidate.model) ?? 0) <= now
  );
  const candidatesToTry = activeCandidates.length > 0 ? activeCandidates : [...TEXT_MODEL_CANDIDATES];

  let lastError: unknown = null;
  let primaryTransientError: unknown = null;

  for (let idx = 0; idx < candidatesToTry.length; idx++) {
    const candidate = candidatesToTry[idx];
    const maxAttempts = idx === 0 ? 4 : 2;
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      try {
        return await ai.models.generateContent({
          model: candidate.model,
          contents: payload.contents,
          config: {
            systemInstruction: payload.systemInstruction,
            responseMimeType: 'application/json',
            responseSchema: payload.responseSchema,
            thinkingConfig: {
              thinkingLevel: candidate.thinkingLevel,
            },
          },
        });
      } catch (attemptErr: unknown) {
        lastError = attemptErr;
        const errStr = attemptErr instanceof Error ? attemptErr.message : String(attemptErr);

        if (isDailyQuotaError(errStr)) {
          modelQuotaCooldownUntil.set(candidate.model, Date.now() + DAILY_QUOTA_COOLDOWN_MS);
          break;
        }

        if (isTransientRetryableError(errStr)) {
          if (idx === 0) {
            primaryTransientError = attemptErr;
          }
          if (attempt < maxAttempts - 1) {
            await new Promise((resolve) => setTimeout(resolve, 900 * (attempt + 1)));
            continue;
          }
        }

        break;
      }
    }
  }

  throw primaryTransientError ?? lastError ?? new Error('No se recibió respuesta del modelo.');
}

function classifyGeminiError(err: unknown): { status: number; message: string; isQuota: boolean } {
  const rawMsg = err instanceof Error ? err.message : 'Error desconocido al consultar Gemini API.';
  if (rawMsg.includes('429') || rawMsg.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      isQuota: true,
      message:
        'Se alcanzó el límite de cuota gratuita de la API de Gemini (429). Para ampliar la cuota diaria, selecciona una clave con facturación habilitada en Settings > Secrets.',
    };
  }
  if (rawMsg.includes('503') || rawMsg.includes('UNAVAILABLE')) {
    return {
      status: 503,
      isQuota: false,
      message:
        'El servicio de Gemini está experimentando alta demanda temporal (503). Vuelve a intentarlo en unos segundos.',
    };
  }
  if (rawMsg.includes('403') || rawMsg.includes('400') || rawMsg.includes('PERMISSION_DENIED') || rawMsg.includes('API_KEY')) {
    return {
      status: 403,
      isQuota: false,
      message:
        'La clave de Gemini API fue rechazada o no es válida. Verifica la configuración en Settings > Secrets.',
    };
  }
  return {
    status: 502,
    isQuota: false,
    message: 'No se pudo obtener la evaluación del mercado en este momento. Intenta nuevamente.',
  };
}

const evaluationResponseSchema = {
  type: Type.OBJECT,
  properties: {
    credibilityDelta: {
      type: Type.INTEGER,
      description:
        'Cambio de credibilidad del BCRA entre -15 y +15. Penalizar fuertemente (-8 a -15) si el comunicado promete combatir inflación o defender reservas pero las medidas reales bajan tasas bajo inflación, emiten para el Tesoro o incumplen metas. Premiar (+4 a +12) coherencia técnica y transparencia.',
    },
    inflationExpectationModifier: {
      type: Type.NUMBER,
      description:
        'Ajuste adicional sobre la inflación mensual proyectada (en puntos porcentuales, entre -2.5 y +4.5) según el anclaje o desanclaje de expectativas.',
    },
    marketReactionHeadline: {
      type: Type.STRING,
      description:
        'Titular conciso estilo diario financiero argentino/internacional (máximo 110 caracteres) resumiendo la reacción inmediata de bonos, tasas y dólar financiero.',
    },
    analystQuote: {
      type: Type.STRING,
      description:
        'Breve comentario entre comillas de un economista jefe ficticio de un banco de inversión (incluyendo nombre y firma al final, máximo 220 caracteres).',
    },
    sectorReactions: {
      type: Type.OBJECT,
      properties: {
        economyMinistry: {
          type: Type.STRING,
          description:
            'Reacción breve y realista (1 frase, máx 130 caracteres) del Ministerio de Economía / Poder Ejecutivo ante el nivel de actividad y financiamiento al Tesoro.',
        },
        banks: {
          type: Type.STRING,
          description:
            'Reacción breve y realista (1 frase, máx 130 caracteres) de ADEBA/ABA (Asociación de Bancos) ante encajes, esterilización con letras y tasas.',
        },
        exporters: {
          type: Type.STRING,
          description:
            'Reacción breve y realista (1 frase, máx 130 caracteres) del Sector Exportador (Agro y Energía) ante el ITCRM, la brecha cambiaria y el régimen cambiario.',
        },
      },
      required: ['economyMinistry', 'banks', 'exporters'],
    },
    advisorTip: {
      type: Type.STRING,
      description:
        'Recomendación técnica breve (1 frase, máx 170 caracteres) del equipo económico interno del BCRA alertando sobre un riesgo oculto concreto (ej. bola de pasivos remunerados respecto a la base monetaria, vencimientos ROFEX, atraso del ITCRM o tensión sectorial).',
    },
    nextMonthShock: {
      type: Type.OBJECT,
      properties: {
        title: {
          type: Type.STRING,
          description: 'Titular breve de un nuevo evento económico, político o externo realista para el mes siguiente.',
        },
        description: {
          type: Type.STRING,
          description: 'Descripción periodística concisa (1-2 frases) explicando el impacto macroeconómico del evento.',
        },
        category: {
          type: Type.STRING,
          description: 'Exactamente una de: Externo, Fiscal, Político, Financiero, Sector Real',
        },
        severity: {
          type: Type.STRING,
          description: 'Exactamente una de: positive, neutral, negative, critical',
        },
        inflationPressure: {
          type: Type.NUMBER,
          description: 'Presión directa sobre inflación mensual en pp (entre -0.8 y +1.8).',
        },
        reservesImpactUsdM: {
          type: Type.INTEGER,
          description: 'Impacto directo en reservas netas en USD millones (entre -900 y +900).',
        },
        fxGapPressure: {
          type: Type.NUMBER,
          description: 'Presión sobre brecha cambiaria en pp (entre -5 y +10).',
        },
        activityImpact: {
          type: Type.NUMBER,
          description: 'Impacto sobre índice de actividad económica (entre -1.8 y +1.5).',
        },
        treasuryNeedDeltaBn: {
          type: Type.NUMBER,
          description: 'Cambio en necesidad de financiamiento del Tesoro en billones de pesos (entre -0.3 y +0.6).',
        },
      },
      required: [
        'title',
        'description',
        'category',
        'severity',
        'inflationPressure',
        'reservesImpactUsdM',
        'fxGapPressure',
        'activityImpact',
        'treasuryNeedDeltaBn',
      ],
    },
  },
  required: [
    'credibilityDelta',
    'inflationExpectationModifier',
    'marketReactionHeadline',
    'analystQuote',
    'sectorReactions',
    'advisorTip',
    'nextMonthShock',
  ],
};

const finalReportSchema = {
  type: Type.OBJECT,
  properties: {
    archetype: {
      type: Type.STRING,
      description:
        'Arquetipo memorable de Banquero Central según el estilo de juego (ej. "Halcón Ortodoxo", "Arquitecto de la Bola de Nieve", "Pragmático Equilibrista", "Bombero de Emergencia", "Domador del Cepo").',
    },
    chronicleLead: {
      type: Type.STRING,
      description:
        'Párrafo estilo crónica periodística de diario económico (2-3 frases, máx 340 caracteres) evaluando el legado histórico de la presidencia del BCRA.',
    },
    criticalDecisions: {
      type: Type.ARRAY,
      description: 'Exactamente 3 hitos o decisiones más determinantes del mandato (o los disponibles si se jugaron menos de 3 meses).',
      items: {
        type: Type.OBJECT,
        properties: {
          monthLabel: { type: Type.STRING, description: 'Mes o período clave (ej. "Mes 4 · Abr 2027").' },
          title: { type: Type.STRING, description: 'Título periodístico breve del punto de inflexión.' },
          analysis: { type: Type.STRING, description: 'Análisis crítico breve (1-2 frases) de por qué marcó la gestión.' },
        },
        required: ['monthLabel', 'title', 'analysis'],
      },
    },
  },
  required: ['archetype', 'chronicleLead', 'criticalDecisions'],
};

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '512kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/evaluate-turn', async (req, res) => {
    const ai = createGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'No se detectó una clave válida de GEMINI_API_KEY en el servidor. Configura la clave en Settings > Secrets para evaluar el comunicado oficial con el mercado.',
      });
      return;
    }

    const {
      scenarioName,
      currentState,
      policy,
      currentShock,
      baseProjection,
      activeAgreement,
      activeRofexCount,
    } = req.body ?? {};
    if (!currentState || !policy || !currentShock || !baseProjection) {
      res.status(400).json({ error: 'Datos de turno incompletos para evaluar la política monetaria.' });
      return;
    }

    const regimeLabels: Record<string, string> = {
      'free-float': 'Flotación Libre (unificación cambiaria)',
      'crawling-peg': `Crawling Peg (${Number(policy.crawlingPegRatePct ?? 0).toFixed(1)}% mensual)`,
      'strict-controls': 'Control de Cambios Estricto (cepo)',
    };

    const rofexLabels: Record<string, string> = {
      none: 'Nulo',
      low: 'Bajo (USD 800M a 3 meses)',
      medium: 'Medio (USD 1.800M a 3 meses)',
      high: 'Alto (USD 3.200M a 3 meses)',
    };

    const isMinisterRole = currentState.playerRole === 'economy-minister';
    const statementText =
      typeof policy.statement === 'string' && policy.statement.trim().length > 0
        ? policy.statement.trim().slice(0, 300)
        : isMinisterRole
          ? '(El Palacio de Hacienda publicó las medidas fiscales sin comunicado explicativo)'
          : '(El Directorio publicó las medidas sin comunicado explicativo ni forward guidance)';
    const customDeclarationText =
      typeof policy.ministerCustomDeclaration === 'string' &&
      policy.ministerCustomDeclaration.trim().length > 0
        ? policy.ministerCustomDeclaration.trim().slice(0, 240)
        : null;
    const toneLabels: Record<string, string> = {
      'tecnico-tranquilizador': 'Técnico / Tranquilizador (señal pro-bonistas y previsibilidad)',
      'confrontativo-reformista': 'Confrontativo / Reformista (ajuste firme, mayor fricción gremial/federal)',
      'dialoguista-federal': 'Dialoguista Federal (consenso con gobernadores, Congreso y sindicatos)',
    };
    const speechToneLabel =
      toneLabels[String(policy.ministerSpeechTone ?? 'tecnico-tranquilizador')] ??
      'Técnico / Tranquilizador';

    const liabilitiesToBasePct = Math.round(
      (Number(currentState.remuneratedLiabilitiesTrn) / Math.max(1, Number(currentState.monetaryBaseTrn))) * 100
    );

    const prompt = `
Contexto del simulador macroeconómico: "BCRA Simulator: ${isMinisterRole ? 'Ministro de Economía de la Nación' : 'Presidente del Banco Central'}"
Rol del jugador: ${isMinisterRole ? 'Ministro de Economía (Palacio de Hacienda)' : 'Presidente del BCRA'}
Escenario: ${String(scenarioName ?? 'Mandato')}
Mes del mandato: ${currentState.month} de 48 (${currentState.dateLabel})

ESTADO MACRO PREVIO AL TURNO:
- Inflación mensual previa: ${currentState.monthlyInflation}% (REM 3M esperada: ${currentState.remInflation3m}% | Interanual: ${currentState.annualInflation}%)
- Tipo de cambio oficial: $${currentState.officialFx} | Dólar financiero: $${currentState.financialFx} | Brecha: ${currentState.fxGap}%
- ITCRM (Tipo de Cambio Real Multilateral, Base 100): ${currentState.itcrm} (${currentState.itcrm < 80 ? 'ATRASO CAMBIARIO' : currentState.itcrm > 120 ? 'DÓLAR COMPETITIVO' : 'EQUILIBRIO'})
- Reservas Internacionales: Brutas USD ${currentState.grossReservesUsdM ?? 'N/D'}M | Netas Líquidas USD ${currentState.netReservesUsdM}M${currentState.netReservesUsdM < -2000 ? ' (ALERTA: USO DE ENCAJES PRIVADOS)' : ''}
- Base Monetaria: $${currentState.monetaryBaseTrn} B | Pasivos Remunerados: $${currentState.remuneratedLiabilitiesTrn} B (Ratio Pasivos/Base: ${liabilitiesToBasePct}%)
- Resultado Fiscal del Tesoro: ${Number(currentState.treasuryDeficitTrn) <= 0 ? `Superávit +$${Math.abs(Number(currentState.treasuryDeficitTrn)).toFixed(2)} B` : `Déficit -$${Number(currentState.treasuryDeficitTrn).toFixed(2)} B`} | Riesgo País: ${currentState.capitalMarkets?.countryRiskBps ?? 1200} pb
- Índice de Actividad Económica: ${currentState.activityIndex} (Base 100)
- Credibilidad actual: ${currentState.credibility}%

RELACIÓN CON LOS ACTORES CLAVE (0-100%, proyectado tras medidas):
- ${isMinisterRole ? `Presidente del BCRA (IA): ${currentState.ministerModeState?.aiBcraLastStanceLabel ?? 'Conducción monetaria'} | Sintonía Hacienda-BCRA` : `Ministro de Economía en funciones: ${currentState.minister ? `${currentState.minister.name} (Perfil: ${currentState.minister.profileLabel} · ${currentState.minister.monthsInOffice} meses en el cargo)` : 'Titular de Hacienda'} | Sintonía`}: ${baseProjection.sectors?.economyMinistry ?? currentState.sectors?.economyMinistry ?? 50}%${baseProjection.cabinetChangeHeadline ? ` | ${baseProjection.cabinetChangeHeadline}` : ''}
- Calendario Electoral: ${baseProjection.electoralCycle?.isPreElectoral ? `VENTANA PREELECTORAL ACTIVA (${baseProjection.electoralCycle.label}, dolarización +${baseProjection.electoralCycle.dollarizationPressurePct}% y presión política 2x)` : baseProjection.electoralCycle?.label ?? 'Fuera de ventana electoral'}${baseProjection.electionOutcome ? ` | RESULTADO ELECTORAL: ${baseProjection.electionOutcome.headline}` : ''}
- ${isMinisterRole ? 'Bonistas, Bancos y Tesorería Local' : 'Asociación de Bancos (ADEBA/ABA)'}: ${baseProjection.sectors?.banks ?? currentState.sectors?.banks ?? 50}%
- ${isMinisterRole ? 'Agro, Industria y Cámaras Productivas' : 'Sector Exportador (Agro y Energía)'}: ${baseProjection.sectors?.exporters ?? currentState.sectors?.exporters ?? 50}%

SHOCK DEL MES EN CURSO:
- [${currentShock.category}] ${currentShock.title}: ${currentShock.description}

MEDIDAS DECIDIDAS ESTE MES:
- Tasa de Política Monetaria (Pases BCRA): ${policy.policyRateTna}% TNA (${baseProjection.policyRateTem}% TEM; spread real: ${baseProjection.realRateDiffPct > 0 ? '+' : ''}${baseProjection.realRateDiffPct} pp)
- Encajes Bancarios: ${policy.reserveRequirementPct}% (previo: ${currentState.reserveRequirementPct}%)
- Esterilización Monetaria: ${policy.sterilizationPct}% | Estrategia Licitación Letras: ${policy.sterilizationStrategy === 'absorb-quantity' ? 'Absorber Cantidad' : 'Fijar Tasa'}
- Régimen Cambiario: ${regimeLabels[policy.exchangeRegime] ?? policy.exchangeRegime} (Pass-Through dinámico estimado: ${baseProjection.passThroughRatePct ?? 'N/D'}%)
- Intervención cambiaria spot: ${policy.fxInterventionUsdM >= 0 ? `Compra de USD ${policy.fxInterventionUsdM}M` : `Venta de USD ${Math.abs(policy.fxInterventionUsdM)}M`}
- Intervención en Dólar Futuro (ROFEX 3m): ${rofexLabels[policy.rofexIntervention] ?? 'Nulo'}
- Asistencia al Tesoro (Emisión Fiscal): ${policy.treasuryAssistance ? `ACEPTADA ($${baseProjection.fiscalEmissionTrn} B)` : 'RECHAZADA (cero emisión fiscal directa)'}
- Acuerdo Internacional (FMI / Repo): ${activeAgreement ? `${activeAgreement.name} (${activeAgreement.targetDescription}; Waivers usados: ${activeAgreement.waiversUsed ?? 0}/2)` : 'Ninguno activo'}${baseProjection.agreementEvent ? ` | EVENTO: ${baseProjection.agreementEvent}` : ''}

PROYECCIÓN BASE ANTES DE EXPECTATIVAS:
- Inflación mensual base: ${baseProjection.monthlyInflation}% | ITCRM proyectado: ${baseProjection.itcrm}
- Reservas Netas proyectadas: USD ${baseProjection.netReservesUsdM}M | Brecha proyectada: ${baseProjection.fxGap}%
- Resultado Fiscal proyectado: ${Number(baseProjection.treasuryDeficitTrn) <= 0 ? `+$${Math.abs(Number(baseProjection.treasuryDeficitTrn)).toFixed(2)} B` : `-$${Number(baseProjection.treasuryDeficitTrn).toFixed(2)} B`}

COMUNICADO OFICIAL (${isMinisterRole ? `EL ATRIL · PALACIO DE HACIENDA · Tono: ${speechToneLabel}` : 'DIRECTORIO DEL BCRA'}):
"${statementText}"${customDeclarationText ? `\nDECLARACIÓN PERSONALIZADA ADICIONAL DEL MINISTRO:\n"${customDeclarationText}"` : ''}

Evalúa con rigor financiero realista de Wall Street y la City porteña:
1. Consistencia entre el comunicado oficial${isMinisterRole ? ', el tono del mensaje (técnico/confrontativo/dialoguista), las metas fiscales/rollover' : ''} y las medidas efectivas.
2. Reacción de expectativas inflacionarias, titular financiero y cita de economista jefe.
3. sectorReactions: reacción breve y específica de ${isMinisterRole ? 'Presidente del BCRA (IA) en economyMinistry, Bonistas/Bancos en banks y Agro/Industria en exporters' : 'Ministerio de Economía, Asociación de Bancos (ADEBA/ABA) y Sector Exportador (Agro/Energía)'}.
4. advisorTip: alerta concreta del equipo técnico sobre el principal riesgo oculto actual.
5. nextMonthShock: evento económico o político realista para el mes siguiente.
`.trim();

    try {
      const response = await generateJsonWithFailover(ai, {
        contents: prompt,
        systemInstruction:
          'Eres el motor de expectativas de mercado, mesas de dinero, cámaras empresariales y prensa financiera especializada en macroeconomía argentina y banca central. Responde exclusivamente en español profesional financiero siguiendo el esquema JSON solicitado.',
        responseSchema: evaluationResponseSchema,
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.status(502).json({ error: 'Gemini devolvió una respuesta vacía al evaluar el comunicado.' });
        return;
      }

      const parsed = JSON.parse(rawText);
      const validCategories = ['Externo', 'Fiscal', 'Político', 'Financiero', 'Sector Real'];
      const validSeverities = ['positive', 'neutral', 'negative', 'critical'];

      const safeShock = parsed.nextMonthShock ?? {};
      const safeSectors = parsed.sectorReactions ?? {};

      const normalized = {
        credibilityDelta: Math.max(-15, Math.min(15, Math.round(Number(parsed.credibilityDelta ?? 0)))),
        inflationExpectationModifier: Math.max(
          -3.5,
          Math.min(5.5, Number(Number(parsed.inflationExpectationModifier ?? 0).toFixed(2)))
        ),
        marketReactionHeadline: String(
          parsed.marketReactionHeadline || 'El mercado procesa las nuevas medidas del Directorio del BCRA'
        ),
        analystQuote: String(
          parsed.analystQuote ||
            '"Los operadores aguardan señales más contundentes sobre el sendero monetario." — Mesa de Research Local'
        ),
        sectorReactions: {
          economyMinistry: String(
            safeSectors.economyMinistry || 'El Ministerio evalúa el impacto de la tasa sobre la actividad y la recaudación.'
          ),
          banks: String(
            safeSectors.banks || 'Las entidades ajustan liquidez ante el nuevo esquema de encajes y letras.'
          ),
          exporters: String(
            safeSectors.exporters || 'El complejo agroexportador monitorea la competitividad del tipo de cambio real.'
          ),
        },
        advisorTip: String(
          parsed.advisorTip ||
            `Los pasivos remunerados representan el ${liabilitiesToBasePct}% de la Base Monetaria; vigile la carga de intereses.`
        ),
        nextMonthShock: {
          title: String(safeShock.title || 'Licitación clave de deuda del Tesoro en pesos'),
          description: String(
            safeShock.description ||
              'El mercado monitorea el porcentaje de renovación de vencimientos locales y su impacto sobre la liquidez bancaria.'
          ),
          category: validCategories.includes(safeShock.category) ? safeShock.category : 'Financiero',
          severity: validSeverities.includes(safeShock.severity) ? safeShock.severity : 'neutral',
          inflationPressure: Math.max(-0.8, Math.min(1.8, Number(safeShock.inflationPressure ?? 0))),
          reservesImpactUsdM: Math.max(-900, Math.min(900, Math.round(Number(safeShock.reservesImpactUsdM ?? 0)))),
          fxGapPressure: Math.max(-5, Math.min(10, Number(safeShock.fxGapPressure ?? 0))),
          activityImpact: Math.max(-1.8, Math.min(1.5, Number(safeShock.activityImpact ?? 0))),
          treasuryNeedDeltaBn: Math.max(-0.3, Math.min(0.6, Number(safeShock.treasuryNeedDeltaBn ?? 0))),
        },
      };

      res.json(normalized);
    } catch (err: unknown) {
      const classified = classifyGeminiError(err);
      if (classified.isQuota) {
        console.warn('[evaluate-turn] Gemini quota exceeded:', classified.message);
      } else {
        console.error('[evaluate-turn] Gemini API error:', err);
      }
      res.status(classified.status).json({ error: classified.message });
    }
  });

  app.post('/api/final-report', async (req, res) => {
    const ai = createGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'No se detectó GEMINI_API_KEY para redactar la crónica histórica.',
      });
      return;
    }

    const { scenarioName, outcomeTitle, outcomeType, initialState, finalState, turnsPlayed, turnLogs } =
      req.body ?? {};
    if (!initialState || !finalState) {
      res.status(400).json({ error: 'Faltan datos del mandato para generar el informe final.' });
      return;
    }

    const condensedLogs = Array.isArray(turnLogs)
      ? turnLogs
          .slice()
          .reverse()
          .slice(-24)
          .map(
            (t: {
              month: number;
              dateLabel: string;
              policy?: {
                policyRateTna?: number;
                exchangeRegime?: string;
                sterilizationPct?: number;
                rofexIntervention?: string;
                treasuryAssistance?: boolean;
              };
              monthlyInflationResult?: number;
              netReservesResultUsdM?: number;
              rofexLossEmissionTrn?: number;
              agreementEvent?: string | null;
            }) =>
              `Mes ${t.month} (${t.dateLabel}): TNA ${t.policy?.policyRateTna}%, Régimen ${t.policy?.exchangeRegime}, Esteril. ${t.policy?.sterilizationPct}%, ROFEX ${t.policy?.rofexIntervention}, Tesoro ${t.policy?.treasuryAssistance ? 'Emitió' : 'Rechazó'} -> IPC ${t.monthlyInflationResult}%, Res USD ${t.netReservesResultUsdM}M${t.rofexLossEmissionTrn ? `, Pérdida ROFEX $${t.rofexLossEmissionTrn}B` : ''}${t.agreementEvent ? `, Acuerdo: ${t.agreementEvent}` : ''}`
          )
          .join('\n')
      : 'Sin turnos registrados.';

    const prompt = `
Redacta el Informe de Gestión Final estilo crónica periodística económica para "BCRA Simulator".
Escenario: ${String(scenarioName ?? '')}
Desenlace: ${String(outcomeTitle ?? '')} (${String(outcomeType ?? '')}) | Meses gestionados: ${Number(turnsPlayed ?? 0)}

CÓMO RECIBIÓ EL BCRA vs. CÓMO LO DEJÓ:
- Inflación mensual: ${initialState.monthlyInflation}% -> ${finalState.monthlyInflation}%
- Reservas Netas: USD ${initialState.netReservesUsdM}M -> USD ${finalState.netReservesUsdM}M
- Brecha cambiaria: ${initialState.fxGap}% -> ${finalState.fxGap}%
- ITCRM: ${initialState.itcrm} -> ${finalState.itcrm}
- Actividad Económica: ${initialState.activityIndex} -> ${finalState.activityIndex}
- Pasivos Remunerados: $${initialState.remuneratedLiabilitiesTrn} B -> $${finalState.remuneratedLiabilitiesTrn} B
- Credibilidad: ${initialState.credibility}% -> ${finalState.credibility}%

HISTORIAL DE DECISIONES:
${condensedLogs}

Asigna un Arquetipo de Banquero Central memorable (ej. "Halcón Ortodoxo", "Arquitecto de la Bola de Nieve", "Pragmático Equilibrista", "Bombero de Emergencia", etc.), escribe una crónica breve y analiza críticamente las 3 decisiones más determinantes del mandato.
`.trim();

    try {
      const response = await generateJsonWithFailover(ai, {
        contents: prompt,
        systemInstruction:
          'Eres el editor jefe de un diario financiero de referencia en Buenos Aires y Nueva York redactando la crónica histórica de cierre de mandato de un Presidente del Banco Central. Responde en español siguiendo exactamente el esquema JSON.',
        responseSchema: finalReportSchema,
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.status(502).json({ error: 'Gemini devolvió una crónica vacía.' });
        return;
      }

      const parsed = JSON.parse(rawText);
      res.json({
        archetype: String(parsed.archetype || 'Banquero Central Pragmático'),
        chronicleLead: String(
          parsed.chronicleLead || 'El cierre del mandato deja un balance mixto entre control monetario y tensiones cambiarias.'
        ),
        criticalDecisions: Array.isArray(parsed.criticalDecisions)
          ? parsed.criticalDecisions.slice(0, 3).map((d: { monthLabel?: string; title?: string; analysis?: string }) => ({
              monthLabel: String(d.monthLabel || 'Hito de gestión'),
              title: String(d.title || 'Decisión clave del Directorio'),
              analysis: String(d.analysis || 'Marcó la trayectoria de reservas y precios durante el mandato.'),
            }))
          : [],
      });
    } catch (err: unknown) {
      const classified = classifyGeminiError(err);
      if (classified.isQuota) {
        console.warn('[final-report] Gemini quota exceeded:', classified.message);
      } else {
        console.error('[final-report] Gemini API error:', err);
      }
      res.status(classified.status).json({ error: classified.message });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`BCRA Simulator server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
