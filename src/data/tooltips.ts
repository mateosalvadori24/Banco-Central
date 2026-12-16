export interface MacroTooltipEntry {
  title: string;
  definition: string;
  positiveEffects: string;
  risks: string;
}

export type MacroTooltipKey =
  | 'policyRate'
  | 'reserveRequirement'
  | 'exchangeRegime'
  | 'cepoImportQuotas'
  | 'cepoFinancialIntervention'
  | 'cepoRetailSavings'
  | 'fxIntervention'
  | 'sterilization'
  | 'sterilizationStrategy'
  | 'passThrough'
  | 'rofex'
  | 'treasuryAssistance'
  | 'swapRepo'
  | 'imfAuditWaiver'
  | 'globalFedRate'
  | 'globalCommodities'
  | 'electoralClimate'
  | 'inflation'
  | 'fxGap'
  | 'itcrm'
  | 'netReserves'
  | 'monetaryStock'
  | 'activityIndex'
  | 'credibility'
  | 'sectorPressures'
  | 'economyMinister'
  | 'boardStatement'
  | 'executeTurn'
  | 'resetControls'
  | 'restartMandate'
  | 'cityThermometer'
  | 'milestonesTimeline'
  | 'sandboxMode'
  | 'autopilotBaseline'
  | 'nominalAnchor'
  | 'rateCorridor'
  | 'maturityWallSwap'
  | 'currencyBoardExit'
  | 'dutchDiseaseCycle'
  | 'hotSeatMandate'
  | 'bankStressTest'
  | 'creditRating'
  | 'proceduralGenerator'
  | 'capitalMarkets'
  | 'presidentArchetype'
  | 'blackSwanEvent'
  | 'inflationFanChart'
  | 'exportDollar'
  | 'cityLeak'
  | 'managementStyle'
  | 'maturityHeatmap'
  | 'quarterlyStaffReport'
  | 'term90DayBonus'
  | 'conditionalFxBuy'
  | 'exportBlend'
  | 'pgnmLimit'
  | 'lelinkAuction'
  | 'omaOperations'
  | 'differentiatedEncajes'
  | 'productiveCreditQuota'
  | 'fxCircuitBreaker'
  | 'cepoStockDebt'
  | 'boprealBond'
  | 'swapTranches'
  | 'realSolvency'
  | 'marketMemory'
  | 'seasonalCycle'
  | 'legislativeDefense'
  | 'presidentTraits'
  | 'shortChallenges'
  | 'treasuryCoordination'
  | 'treasuryAccount'
  | 'profitDistribution'
  | 'chinaSwapFreeUse'
  | 'smlBrazil'
  | 'investorRoadshow'
  | 'multilateralCredits'
  | 'treasurySurplusDynamics'
  | 'politicalParties';

export const MACRO_TOOLTIPS: Record<MacroTooltipKey, MacroTooltipEntry> = {
  policyRate: {
    title: 'Corredor de Tasas de Política Monetaria (hasta 1.000% TNA)',
    definition:
      'Rendimiento de referencia del BCRA (Pases Pasivos como piso y Pases Activos como techo, hasta 1.000% TNA). Puede fijarse manualmente o en modo Spread Real Objetivo (-10,0 a +25,0 pp sobre REM) para recalcular automáticamente la TNA cada turno.',
    positiveEffects:
      'Enfría la inflación y frena la demanda de dólares financieros cuando sostiene tasa real positiva frente al IPC y las expectativas REM.',
    risks:
      'Frena la actividad económica, encarece el crédito productivo y eleva el pago de intereses por deuda remunerada propia del BCRA.',
  },
  reserveRequirement: {
    title: 'Encajes Bancarios (%)',
    definition:
      'Porcentaje de los depósitos del público que los bancos están obligados a inmovilizar en el Banco Central sin poder prestarlos.',
    positiveEffects:
      'Absorbe pesos de circulación rápidamente y reduce el multiplicador monetario sin emitir nueva deuda remunerada.',
    risks:
      'Seca el crédito al sector privado, enfría la economía real y genera fuerte tensión con los bancos (ADEBA/ABA) si supera el 40%.',
  },
  exchangeRegime: {
    title: 'Desarme Gradual del Cepo (Capas Cambiarias)',
    definition:
      'Permite administrar o levantar por etapas las 3 restricciones del control cambiario. Desactivar las 3 capas establece Flotación Libre Unificada.',
    positiveEffects:
      'Unificar el mercado con reservas netas positivas y tasa real positiva otorga +15 pts de Credibilidad, comprime la brecha y atrae capitales.',
    risks:
      'Levantar las 3 capas con reservas netas negativas o tasa real negativa dispara una corrida cambiaria y un salto abrupto de precios.',
  },
  cepoImportQuotas: {
    title: 'Cupo a Importadores (SIRA / Plazos)',
    definition:
      'Restricción administrativa y cuotificación del acceso a dólares oficiales para el pago de importaciones e insumos productivos.',
    positiveEffects:
      'Ahorra reservas netas en el corto plazo (+USD 280M/mes) al postergar la demanda comercial de divisas.',
    risks:
      'Frena la actividad industrial por falta de insumos (-0,75 pts/mes) y empuja la inflación por escasez y costos de reposición (+0,55 pp).',
  },
  cepoFinancialIntervention: {
    title: 'Intervención en Dólar Financiero (CCL / MEP)',
    definition:
      'Uso directo de reservas del BCRA para vender divisas en el mercado de bonos y contener artificialmente la cotización de los dólares paralelos.',
    positiveEffects:
      'Comprime la brecha cambiaria (-4,5 pp/mes) y calma expectativas de salto cambiario en el muy corto plazo.',
    risks:
      'Quema reservas internacionales netas todos los meses (-USD 380M/mes), debilitando el balance externo del Banco Central.',
  },
  cepoRetailSavings: {
    title: 'Restricción al Ahorro Minorista',
    definition:
      'Topes, percepciones y prohibiciones que impiden al público minorista comprar dólares al tipo de cambio oficial en bancos.',
    positiveEffects:
      'Frena el goteo de reservas por demanda minorista de billetes (+USD 140M/mes).',
    risks:
      'Desvía el ahorro hacia los dólares financieros (+3,2 pp en brecha) y erosiona la credibilidad institucional (-2 pts/mes).',
  },
  fxIntervention: {
    title: 'Intervención en Mercado Cambiario',
    definition:
      'Compra o venta directa de divisas por parte del BCRA en el mercado oficial utilizando reservas propias.',
    positiveEffects:
      'Comprar dólares fortalece las reservas internacionales netas; vender divisas contiene saltos bruscos del dólar y calma corridas puntuales.',
    risks:
      'Comprar emite pesos a la economía (que deben esterilizarse); vender quema reservas escasas y acerca al piso crítico de default.',
  },
  sterilization: {
    title: 'Porcentaje de Esterilización Monetaria',
    definition:
      'Proporción de los pesos emitidos al comprar dólares en el mercado oficial que el BCRA absorbe emitiendo Letras propias (pasivos remunerados).',
    positiveEffects:
      'Evita que la emisión generada por la compra de reservas se traslade rápidamente a inflación y brecha cambiaria.',
    risks:
      'Genera una "bola de nieve" de intereses sobre las Letras que obliga a emitir más pesos de forma endógena en los meses siguientes.',
  },
  sterilizationStrategy: {
    title: 'Estrategia de Licitación: Fijar Tasa vs. Absorber Cantidad',
    definition:
      'Define si el BCRA pone un tope al rendimiento de sus Letras (Fijar Tasa) o si prioriza secar el 100% de los pesos objetivo dejando que el mercado fije la tasa de corte (Absorber Cantidad).',
    positiveEffects:
      'Fijar Tasa contiene el costo financiero y frena la bola de nieve de intereses; Absorber Cantidad evita que queden pesos líquidos sueltos hoy que recalienten la brecha.',
    risks:
      'Fijar Tasa con baja credibilidad provoca renovaciones parciales (<100%) dejando pesos en la calle que suben inflación y brecha en 1–2 meses; Absorber Cantidad convalida sobretasas (+5% a +25% TNA) que aceleran la deuda remunerada.',
  },
  passThrough: {
    title: 'Pass-Through Cambiario (Traslado a Precios)',
    definition:
      'Porcentaje de una suba del tipo de cambio oficial que se traslada de inmediato a la inflación mensual. Cambia dinámicamente según la brecha cambiaria previa al movimiento.',
    positiveEffects:
      'Con brecha alta (>60%), los precios ya descuentan gran parte del dólar paralelo: devaluar el oficial traslada poco a inflación (~20%–30%) y comprime rápidamente la brecha.',
    risks:
      'Con brecha baja (<15%) o en Flotación Libre Unificada, la economía fija precios al dólar oficial: cualquier salto cambiario se traslada casi de lleno (~65%–85%) a la inflación mensual.',
  },
  rofex: {
    title: 'Dólar Futuro (ROFEX 3M)',
    definition:
      'Venta de contratos de futuros a 3 meses que aseguran un precio de tipo de cambio oficial para anclar expectativas del mercado.',
    positiveEffects:
      'Baja la brecha cambiaria y calma el REM en el corto plazo sin gastar reservas físicas en el momento.',
    risks:
      'Si el dólar oficial supera el precio pactado al vencimiento, el BCRA sufre pérdidas millonarias y debe emitir pesos de golpe.',
  },
  treasuryAssistance: {
    title: 'Asistencia al Tesoro (Emisión Fiscal)',
    definition:
      'Emisión directa de pesos mediante adelantos transitorios o transferencia de utilidades para cubrir el déficit fiscal del Gobierno.',
    positiveEffects:
      'Calma la tensión con el Ministerio de Economía, evita recortes fiscales inmediatos y despeja urgencias de caja pública.',
    risks:
      'Dispara la inflación futura, recalienta el dólar financiero, viola acuerdos de emisión cero y destruye la credibilidad del Banco Central.',
  },
  swapRepo: {
    title: 'Swaps / Repo y Programa con el FMI',
    definition:
      'Líneas de financiamiento externo con el FMI o consorcios de bancos internacionales para reforzar de inmediato las reservas netas y brutas.',
    positiveEffects:
      'Aporta liquidez en dólares al instante y desembolsos trimestrales programados que alejan el riesgo de default y anclan expectativas.',
    risks:
      'Impone metas trimestrales estrictas (acumulación de reservas netas y cero emisión al Tesoro); incumplirlas obliga a pedir un Waiver o suspender el acuerdo con duro costo de credibilidad.',
  },
  imfAuditWaiver: {
    title: 'Auditoría Trimestral y Waiver del FMI',
    definition:
      'Cada 3 meses (Meses 3, 6, 9, 12...) una misión técnica del FMI audita la acumulación de reservas netas y el compromiso de cero emisión al Tesoro. Si se incumple alguna meta, puedes pedir un Waiver (perdón técnico, máx. 2 por mandato).',
    positiveEffects:
      'Aprobar la revisión libera el 100% del desembolso trimestral (+USD 1.500M) y suma +5 pts de credibilidad. Pedir un Waiver mantiene vivo el programa y libera el 70% del giro.',
    risks:
      'El Waiver cuesta -6 pts de credibilidad y endurece las metas del trimestre siguiente (doble meta de reservas + tasa real positiva obligatoria). Rechazar o suspender el acuerdo resta -18 pts de credibilidad y dispara el riesgo país y la brecha.',
  },
  globalFedRate: {
    title: 'Tasa de la Reserva Federal (Fed EE.UU.)',
    definition:
      'Tasa de referencia internacional en dólares (entre 1,0% y 6,5%) que fluctúa cada trimestre según el ciclo monetario de Estados Unidos.',
    positiveEffects:
      'Cuando baja hacia 1%–3%, abarata el crédito global, debilita al dólar en el mundo e impulsa la entrada de capitales hacia emergentes.',
    risks:
      'Cuando sube por encima del 4,5%–5,0%, presiona el dólar financiero y exige tasas locales más altas para evitar fuga de capitales y caída de reservas.',
  },
  globalCommodities: {
    title: 'Índice de Commodities (Agro y Energía · Base 100)',
    definition:
      'Precio internacional ponderado de granos, oleaginosas y energía exportados por el país; se actualiza cada 3 meses.',
    positiveEffects:
      'Por encima de 115 puntos genera un fuerte viento a favor comercial, multiplicando el ingreso de divisas al mercado oficial y mejorando las reservas.',
    risks:
      'Por debajo de 85 puntos contrae bruscamente la oferta de dólares exportadores, presiona la brecha cambiaria y tensiona al sector agroexportador.',
  },
  electoralClimate: {
    title: 'Clima Preelectoral y Ciclos Electorales',
    definition:
      'Durante los 6 meses previos a las Elecciones Legislativas (Meses 19–24) y Presidenciales (Meses 43–48) se activa la incertidumbre política sobre el rumbo económico.',
    positiveEffects:
      'Llegar a las urnas con baja inflación, actividad sólida y dólar estable favorece un triunfo oficialista (+10 pts de credibilidad y respaldo político al Directorio).',
    risks:
      'Dispara la dolarización de carteras (+15% a +25% de presión sobre la brecha y caída de renovaciones en pesos), duplica (2×) el enojo político ante caídas de actividad y una derrota electoral resta -10 pts de credibilidad.',
  },
  inflation: {
    title: 'Inflación Mensual (IPC) y Encuesta REM 3M',
    definition:
      'Variación mensual e interanual del nivel general de precios junto con la mediana de expectativas del mercado (REM) proyectada a 3 meses.',
    positiveEffects:
      'Perforar el 1,5% mensual estabiliza la demanda de dinero, ancla el REM y cumple la meta principal de precios del mandato.',
    risks:
      'Superar el 30% mensual detona hiperinflación y destitución inmediata; un REM desanclado acelera la inercia de precios.',
  },
  fxGap: {
    title: 'Brecha Cambiaria (%) y Dólar Oficial / Financiero',
    definition:
      'Diferencia porcentual entre el tipo de cambio oficial regulado y la cotización de los dólares financieros libres (CCL/MEP).',
    positiveEffects:
      'Una brecha baja (<15%) normaliza el comercio exterior, incentiva la liquidación exportadora y permite acumular reservas.',
    risks:
      'Una brecha alta (>50%) incentiva la sobrefacturación de importaciones, frena la liquidación del agro y alimenta expectativas de devaluación.',
  },
  itcrm: {
    title: 'Indicador ITCRM (Tipo de Cambio Real)',
    definition:
      'Índice de Tipo de Cambio Real Multilateral (Base 100) que mide si el dólar oficial está caro o barato respecto a la inflación acumulada.',
    positiveEffects:
      'Un ITCRM alto (>110–120) mejora la competitividad, incentiva exportaciones y facilita la entrada neta de dólares al BCRA.',
    risks:
      'Un ITCRM bajo (<80–85) provoca atraso cambiario, frena la liquidación del agro y dispara la salida de divisas por turismo e importaciones.',
  },
  netReserves: {
    title: 'Reservas Brutas vs. Reservas Netas (Uso de Encajes)',
    definition:
      'Las Reservas Brutas suman los dólares propios, los encajes de depósitos privados en dólares (~USD 8.000M) y los swaps activados. Las Reservas Netas Líquidas descuentan encajes y pasivos exigibles de corto plazo.',
    positiveEffects:
      'Mantener Reservas Netas positivas respalda los depósitos bancarios, aleja el riesgo de corrida cambiaria y permite desarmar el cepo sin turbulencias.',
    risks:
      'Perforar -USD 2.000M implica usar transitoriamente encajes de los ahorristas: activa alerta roja sistémica, eleva exponencialmente la fuga de depósitos en dólares, golpea la relación con Bancos (-8 pts/mes) y perforar -USD 8.000M detona el colapso financiero.',
  },
  monetaryStock: {
    title: 'Base Monetaria + Pasivos Remunerados',
    definition:
      'Suma del dinero circulante y encajes (Base Monetaria) más el stock de Letras del BCRA que devengan intereses (Pasivos Remunerados).',
    positiveEffects:
      'Mantener acotado el stock total frente a la demanda de dinero reduce la presión estructural sobre los precios y el dólar.',
    risks:
      'Si los pasivos remunerados crecen demasiado respecto a la Base, los intereses mensuales se convierten en una fuente imparable de emisión endógena.',
  },
  activityIndex: {
    title: 'Índice de Actividad Económica (Base 100)',
    definition:
      'Mide el nivel de producción, consumo y empleo de la economía real en relación con el nivel base de referencia (100 puntos).',
    positiveEffects:
      'Sostener la actividad por encima de 95 puntos consolida la recaudación fiscal, mejora la relación política y cumple la meta de mandato.',
    risks:
      'Caer debajo de 92 puntos dispara la recesión, eleva el déficit fiscal y desata una fuerte ofensiva del Poder Ejecutivo contra el BCRA.',
  },
  credibility: {
    title: 'Índice de Credibilidad del BCRA (0–100%)',
    definition:
      'Nivel de confianza de los mercados, bancos y formadores de precios en que el Banco Central cumplirá sus anuncios y metas.',
    positiveEffects:
      'Alta credibilidad ancla las expectativas de inflación (REM) y permite bajar tasas de interés sin que se dispare el dólar.',
    risks:
      'Baja credibilidad acelera la dolarización, exige tasas mucho más altas para contener precios y al llegar a 0% provoca la remoción del Directorio.',
  },
  sectorPressures: {
    title: 'Triángulo de Presiones Sectoriales',
    definition:
      'Termómetro de relación (0–100%) con los tres actores clave que condicionan la política monetaria: Ministerio de Economía, Bancos (ADEBA/ABA) y Exportadores.',
    positiveEffects:
      'Mantener las tres relaciones en zona estable evita corridas de depósitos, facilita la liquidación de divisas y preserva la autonomía institucional.',
    risks:
      'Si algún actor cae a 0%, se activa una crisis severa: pánico bancario, parálisis exportadora o intento de reforma de la Carta Orgánica.',
  },
  economyMinister: {
    title: 'Perfil del Ministro de Economía en Funciones',
    definition:
      'El titular del Palacio de Hacienda responde a uno de tres perfiles (Ortodoxo Fiscalista, Desarrollista Pro-Consumo o Pragmático / Emergencia), cada uno con exigencias distintas sobre tasas, actividad y emisión al Tesoro.',
    positiveEffects:
      'Un Ortodoxo premiado reduce el déficit fiscal primario y mejora expectativas; un Pragmático tolera medidas duras en crisis; un Desarrollista acompaña si la actividad supera los 95 pts.',
    risks:
      'Si la sintonía permanece debajo del 15% por 2 meses seguidos o estalla una estanflación aguda (Actividad <88 e IPC >12%), el Ejecutivo cambia al Ministro por otro de perfil distinto y reinicia la sintonía en 50%.',
  },
  boardStatement: {
    title: 'Comunicado Oficial del Directorio (Forward Guidance)',
    definition:
      'Declaración pública mensual que explica la orientación de la política monetaria para guiar las expectativas del mercado.',
    positiveEffects:
      'Un discurso claro y coherente con las tasas y la disciplina monetaria suma credibilidad y ayuda a comprimir la inflación esperada.',
    risks:
      'Prometer disciplina mientras se emite para el Tesoro o se sostienen tasas reales negativas provoca un duro castigo de credibilidad.',
  },
  executeTurn: {
    title: 'Ejecutar Mes y Publicar Comunicado',
    definition:
      'Confirma el paquete de tasas, encajes, intervención, esterilización, futuros y discurso para cerrar el mes y avanzar al siguiente período.',
    positiveEffects:
      'Aplica las medidas al balance del BCRA, registra el impacto en precios y reservas y guarda el progreso automáticamente.',
    risks:
      'Las decisiones quedan en firme para el mes en curso y las distorsiones acumuladas (emisión, ROFEX o atraso cambiario) impactarán en los próximos turnos.',
  },
  resetControls: {
    title: 'Restaurar Controles del Turno',
    definition:
      'Devuelve todos los sliders, capas del cepo e interruptores a los valores que tenían al comenzar este mes, antes de confirmar el turno.',
    positiveEffects:
      'Permite experimentar libremente con la proyección fantasma y revertir pruebas en un solo clic.',
    risks:
      'Descarta los ajustes pendientes del mes actual sin afectar el historial ya ejecutado.',
  },
  restartMandate: {
    title: 'Reiniciar Mandato',
    definition:
      'Borra el progreso guardado del mandato actual y reinicia el escenario seleccionado desde el Mes 1 con sus parámetros originales.',
    positiveEffects:
      'Permite probar una estrategia monetaria distinta desde cero sin arrastrar desequilibrios acumulados.',
    risks:
      'Sobrescribe definitivamente la partida guardada en el navegador.',
  },
  cityThermometer: {
    title: 'Termómetro de la City (Indicadores de Calle)',
    definition:
      'Panel microeconómico en tiempo real que traduce la macro en tres comportamientos cotidianos: Renovación de Plazos Fijos (%), Flujo de Depósitos en Dólares (USD M/mes) e Índice de Consumo Masivo (Base 100).',
    positiveEffects:
      'Tasas reales positivas sostienen la renovación de plazos fijos (>80%), la calma cambiaria atrae depósitos en USD y la baja inflación reactiva el consumo en la calle.',
    risks:
      'Si la renovación cae debajo del 70%, los pesos migran al dólar; si las reservas netas perforan -USD 2.000M se desatan retiros de dólares por ventanilla y una inflación acelerada desploma el consumo.',
  },
  milestonesTimeline: {
    title: 'Línea de Tiempo de Hitos del Mandato',
    definition:
      'Registro cronológico automático de los momentos bisagra de tu gestión (desinflación <2%, reservas positivas, fin del cepo, cambios de Ministro, Waivers del FMI o perforación de encajes).',
    positiveEffects:
      'Permite hacer clic en cada hito para auditar la fotografía exacta de inflación, reservas, brecha y actividad en ese mes.',
    risks:
      'Los hitos críticos evidencian puntos de quiebre que suelen anticipar corridas o cambios de gabinete si no se corrigen a tiempo.',
  },
  sandboxMode: {
    title: 'Modo Sandbox (Laboratorio Sin Límites)',
    definition:
      'Entorno experimental sin límite de 48 meses y sin destituciones ni Game Over, con un panel exclusivo para inyectar shocks manuales (Devaluación 30%, Boom de Soja, Corrida Bancaria o Emisión Masiva).',
    positiveEffects:
      'Ideal para probar escenarios extremos, estudiar el Pass-Through cambiario en vivo y analizar la dinámica monetaria sin restricciones de mandato.',
    risks:
      'Al no tener destitución automática, las partidas en Modo Sandbox son de prueba libre y no alteran las reglas del modo estándar.',
  },
  autopilotBaseline: {
    title: 'Comparativa contra "Piloto Automático"',
    definition:
      'Simulación paralela ejecutada con exactamente los mismos shocks externos de tu mandato, pero manteniendo las palancas iniciales del Mes 1 congeladas sin ninguna intervención.',
    positiveEffects:
      'Cuantifica con precisión el valor agregado real de tus decisiones en inflación acumulada evitada y reservas netas adicionales.',
    risks:
      'Si tus decisiones generaron mayor inflación o menos reservas que la línea gris punteada, significa que la gestión empeoró la inercia base.',
  },
  nominalAnchor: {
    title: 'Régimen de Ancla Nominal del BCRA',
    definition:
      'Compromiso macroeconómico oficial que guía las expectativas del mercado: Metas de Inflación (sendero decreciente de IPC), Agregados Monetarios (tope estricto de Emisión Cero) o Bandas Cambiarias (piso y techo móviles).',
    positiveEffects:
      'Cumplir la regla elegida acelera la desinflación, fortalece la credibilidad (+3 pts trimestrales en Metas), ancla expectativas cambiarias o brinda previsibilidad al comercio exterior.',
    risks:
      'Incumplir el compromiso castiga severamente la credibilidad (-6 pts), duplica el salto de la brecha si se viola Emisión Cero o detona una corrida si se rompe el techo de la banda. Cambiar de régimen luego del Mes 2 penaliza -12 pts de credibilidad.',
  },
  rateCorridor: {
    title: 'Corredor de Tasas: Pases Pasivos y Activos',
    definition:
      'Banda operativa del mercado interbancario (Call): los Pases Pasivos fijan el piso al que el BCRA absorbe liquidez bancaria y marcan el rendimiento de plazos fijos; los Pases Activos fijan el techo punitivo de asistencia de emergencia a los bancos.',
    positiveEffects:
      'Un corredor estrecho (<10 pts) estabiliza las tasas de mercado y mejora la relación con los bancos; un corredor amplio (>25 pts) incentiva que los bancos se presten entre sí sin usar al BCRA.',
    risks:
      'Un corredor demasiado estrecho exige mayor intervención activa del BCRA en la liquidez diaria; un corredor muy amplio eleva la volatilidad diaria del crédito productivo.',
  },
  maturityWallSwap: {
    title: 'Muro de Vencimientos y Canje Voluntario de Deuda',
    definition:
      'Perfil de vencimientos a 6 meses de los pasivos remunerados del BCRA. Cuando un mes concentra más del 40% del stock total se activa un "Muro de Vencimientos" que eleva la sobretasa de renovación.',
    positiveEffects:
      'El Canje Voluntario (disponible 1 vez por trimestre) permite estirar vencimientos de 30 días hacia instrumentos de 6–12 meses (CER o Dólar Linked), despejando la presión de liquidez inmediata.',
    risks:
      'Indexar deuda a largo plazo traslada el riesgo al futuro: un bono CER encarece el balance si la inflación repunta, y un bono Dólar Linked dispara el costo si ocurre una devaluación brusca.',
  },
  currencyBoardExit: {
    title: 'Salida de Caja de Conversión (Paridad 1 a 1)',
    definition:
      'Régimen de tipo de cambio fijo legal ($1,00 = USD 1,00) donde cada peso emitido exige respaldo pleno en dólares y se prohíbe emitir para el Tesoro. Abandonarlo hacia Flotación Administrada o Bandas corrige el atraso real.',
    positiveEffects:
      'Salir de forma ordenada recupera la competitividad exportadora (salto del ITCRM >110 pts), corta la fuga estructural de -USD 600M/mes y habilita la reactivación de la actividad productiva.',
    risks:
      'Permanecer en el 1 a 1 prolonga la recesión y agota las reservas hasta el colapso; salir de golpe genera un salto inflacionario inicial y tensión bancaria que debes contener con tasas y comunicación.',
  },
  dutchDiseaseCycle: {
    title: 'Súper Ciclo de Commodities y Enfermedad Holandesa',
    definition:
      'Escenario en dos fases: bonanza externa récord (Commodities en 145 pts, Meses 1–20) seguida de un desplome abrupto a 78 pts en el Mes 21. El exceso de divisas aprecia el peso y puede dañar a la industria local.',
    positiveEffects:
      'Acumular reservas netas por encima de USD 18.000M esterilizando con prudencia durante la bonanza crea un colchón anticíclico que amortigua la reversión comercial del Mes 21.',
    risks:
      'Dejar atrasar el tipo de cambio real (ITCRM <75) activa la Enfermedad Holandesa: cae la producción industrial (-1,2 pts/mes) y el Ministro Desarrollista castiga la sintonía (-8 pts/mes); llegar al Mes 21 con menos de USD 18.000M desata un shock externo severo.',
  },
  hotSeatMandate: {
    title: 'Silla Caliente · Relevo de Emergencia (Mes 22)',
    definition:
      'Asumes directamente en el Mes 22 de 48 tras una crisis terminal, con elecciones legislativas en solo 3 meses (Mes 24), reservas en -USD 4.800M, brecha del 110% y pasivos remunerados al 180% de la Base.',
    positiveEffects:
      'Cada señal coherente cuenta el doble (2×) en la recomposición de expectativas del mercado y la credibilidad, permitiendo revertir una espiral crítica si aplicas un plan de choque consistente desde el primer comunicado.',
    risks:
      'Cero margen para gradualismo lento: las decisiones tibias o contradictorias también se amplifican al doble (2×), acelerando la pérdida de credibilidad, el salto de precios y el riesgo de default.',
  },
  bankStressTest: {
    title: 'Test de Estrés Bancario (Ratio LCR)',
    definition:
      'Diagnóstico preventivo (sin consumir turnos) que simula un shock combinado de salto cambiario y retiro simultáneo de depósitos en pesos y dólares para medir el Ratio de Cobertura de Liquidez (LCR %) del sistema financiero y del BCRA.',
    positiveEffects:
      'Un LCR superior al 110% (verde) confirma que los bancos y las reservas líquidas absorben una corrida severa sin asistencia monetaria de emergencia ni restricciones a los depósitos.',
    risks:
      'Un LCR entre 85% y 110% alerta fragilidad operativa; perforar el 85% (rojo) advierte riesgo directo de corralito, agotamiento de encajes en dólares y necesidad de emitir billones de pesos por ventanilla de redescuentos.',
  },
  creditRating: {
    title: 'Calificación Crediticia y Perspectiva (Agencias)',
    definition:
      'Nota soberana y monetaria emitida semestralmente (Meses 6, 12, 18, 24, 30, 36, 42 y 48) por calificadoras y bancos de inversión (S&P / Moody’s, JP Morgan y Consultora Macro Local) desde D hasta BB+, evaluando reservas, ancla nominal, independencia y brecha.',
    positiveEffects:
      'Subir de nota (Upgrade) abarata el financiamiento externo de líneas Repo internacionales, mejora la renovación de Letras en pesos y suma +4 puntos de Credibilidad institucional.',
    risks:
      'Bajar de calificación (Downgrade) o caer a Perspectiva Negativa encarece el crédito externo, presiona al alza el dólar financiero y recorta -5 puntos de Credibilidad del Directorio.',
  },
  proceduralGenerator: {
    title: 'Generador Procedural de Coyunturas y Diagnóstico de Herencia',
    definition:
      'Sortea variables macroeconómicas únicas dentro de los rangos de la dificultad elegida, garantizando coherencia matemática entre dólar oficial, brecha, dólar financiero, tasa de política monetaria, gabinete, entorno global y metas de victoria.',
    positiveEffects:
      'Cada partida plantea un rompecabezas irrepetible y te permite inspeccionar el Informe Confidencial de Transición o sortear otra coyuntura antes de asumir.',
    risks:
      'En dificultades altas (Herencia Crítica y Colapso Sistémico) arrancás con tasas reales negativas, reservas perforando encajes y pasivos remunerados elevados que exigen decisiones inmediatas.',
  },
  capitalMarkets: {
    title: 'Monitor Bursátil (S&P Merval, ADRs y Riesgo País)',
    definition:
      'Refleja en tiempo real el pulso de la bolsa porteña (BYMA en USD CCL), los 6 ADRs líderes por sector, el Riesgo País (EMBI+ en puntos básicos) y la paridad del bono soberano de referencia AL30D.',
    positiveEffects:
      'Cuando los inversores anticipan disciplina monetaria, acumulación de reservas netas y compresión de la brecha, sube el Merval en dólares, mejora la paridad del AL30D y cae el Riesgo País: esto abarata el acceso al crédito externo y calma al dólar financiero antes de que impacte el dato de inflación.',
    risks:
      'Si el mercado descuenta emisión fiscal, atraso cambiario o perforación de encajes bancarios, el Riesgo País salta y los ADRs se desploman: el castigo bursátil suele anticipar salidas de capitales, mayor brecha cambiaria y cierre del financiamiento internacional.',
  },
  presidentArchetype: {
    title: 'Arquetipo de Presidente del BCRA',
    definition:
      'Define el perfil profesional e institucional con el que asumís la presidencia del Banco Central. Otorga una ventaja pasiva permanente en tu gestión a cambio de una vulnerabilidad clara frente al mercado, la actividad o los organismos internacionales.',
    positiveEffects:
      'Halcón Monetario: +10 pts de Credibilidad inicial y desinflación 20% más rápida con tasa real positiva. Pragmático de Mesa: menor sobretasa en licitaciones y +12 pts con Bancos. Desarrollista: +15 pts con Ministerio y Exportadores y mayor resistencia de la actividad ante tasas altas.',
    risks:
      'Halcón Monetario: la actividad cae 25% más rápido cuando subís las tasas. Pragmático de Mesa: el FMI y las calificadoras exigen metas más estrictas de reservas y emisión. Desarrollista: arranca con -10 pts de Credibilidad financiera y mayor presión inicial en la brecha cambiaria.',
  },
  blackSwanEvent: {
    title: 'Crisis Internacionales y Cisnes Negros (3 a 5 turnos)',
    definition:
      'Shocks externos extraordinarios de duración acotada (entre 3 y 5 meses) que ocurren 1 o 2 veces durante un mandato de 48 meses y alteran abruptamente el frente comercial, cambiario o financiero.',
    positiveEffects:
      'El "Viento de Cola Financiero" (3 turnos) atrae capitales emergentes que comprimen el Riesgo País, impulsan la paridad del AL30D y facilitan la compra de reservas netas: aprovechalo para acumular divisas y sanear el balance.',
    risks:
      'La "Sequía Histórica" (4 turnos) recorta 40% los dólares comerciales del agro; el "Súper Dólar / Fed" (4 turnos) eleva la tasa global, suma +8% de presión al dólar financiero y exige tasas locales más altas; la "Devaluación en Brasil" (3 turnos) recorta automáticamente el ITCRM en -10 pts.',
  },
  inflationFanChart: {
    title: 'Gráfico de Abanico de Inflación (Fan Chart 4 Meses)',
    definition:
      'Cono probabilístico a 4 meses vista que proyecta una banda superior pesimista y una banda inferior optimista alrededor de la trayectoria central del IPC.',
    positiveEffects:
      'Cuando mantenés alta credibilidad y brecha cambiaria baja, el abanico se angosta y se vuelve simétrico, reflejando anclaje de expectativas.',
    risks:
      'Con baja credibilidad, brecha elevada, perforación de encajes o emisión fiscal/no esterilizada, el abanico se ensancha abruptamente hacia arriba señalando riesgo asimétrico de espiralización de precios.',
  },
  exportDollar: {
    title: 'Dólar Exportador Especial (Régimen Diferencial · 2 turnos)',
    definition:
      'Incentivo cambiario temporal estilo "Dólar Agro" que reconoce un tipo de cambio diferencial al complejo exportador durante 2 turnos consecutivos, con un período de enfriamiento obligatorio de 6 meses tras concluir.',
    positiveEffects:
      'Acelera la liquidación extraordinaria de divisas (+USD 800M a +USD 1.400M extra por turno en Reservas Netas) y fortalece la relación con el Sector Exportador.',
    risks:
      'Exige emitir pesos adicionales para comprar esas divisas: si no se esterilizan al 100%, los pesos sobrantes recalientan la inflación y la brecha al turno siguiente. Además, el FMI penaliza levemente su uso reiterado (prácticas cambiarias múltiples).',
  },
  cityLeak: {
    title: 'Filtración en la City (Off the Record del Directorio)',
    definition:
      'Rumor de corto plazo filtrado desde el Directorio hacia las mesas de dinero (salto cambiario, baja sorpresa de tasas, endurecimiento de encajes o emisión fiscal) que golpea brecha y depósitos antes de cerrar el mes.',
    positiveEffects:
      'Salir a desmentirlo oficialmente neutraliza de inmediato el ruido cambiario y bancario de este mes sin perder reservas hoy.',
    risks:
      'Desmentir compromete tu palabra durante los próximos 2 turnos: si hacés exactamente lo que negaste, perdés -15 pts de Credibilidad por inconsistencia. Guardar silencio asume el golpe del rumor hoy pero deja libres tus manos.',
  },
  managementStyle: {
    title: 'Etiqueta Dinámica de Estilo de Gestión (Últimos 6 Turnos)',
    definition:
      'Reputación operativa que te asigna el mercado según tu comportamiento dominante en los últimos 6 meses de gestión.',
    positiveEffects:
      'El Cirujano (bajar IPC >3 pp con Actividad ≥92 pts) suma +10% de efectividad a tus comunicados. Halcón Ortodoxo (5+ turnos seguidos con tasa real positiva) acelera la baja de expectativas REM.',
    risks:
      'Ancla Cambiaria / Voluntarista (5+ turnos seguidos con ITCRM <82 pts) alerta a las mesas que el dólar está atrasado, descontando riesgo de corrección cambiaria futura en la brecha y el REM.',
  },
  maturityHeatmap: {
    title: 'Mapa de Calor de Vencimientos (12 Meses · % Base Monetaria)',
    definition:
      'Radiografía mensual de los vencimientos proyectados de pasivos remunerados del BCRA medidos como porcentaje de la Base Monetaria actual (Mes +1 a Mes +12).',
    positiveEffects:
      'Bloques en verde (<15% de la Base) muestran una curva despejada y fácil de renovar sin convalidar sobretasas ni emitir pesos.',
    risks:
      'Bloques en ámbar (15%–30%) exigen gestión activa de liquidez. Bloques en rojo pulsante (>30% de la Base) señalan un muro crítico de vencimientos: conviene ejecutar un Canje Voluntario para despejar el horizonte.',
  },
  quarterlyStaffReport: {
    title: 'Boletín Trimestral del FMI / Calificadoras (Staff Report)',
    definition:
      'Evaluación técnica cada 3 meses que audita el cumplimiento de metas de Reservas Netas y Emisión al Tesoro, asignando un sello oficial (Aprobado, En Observación o Waiver Requerido).',
    positiveEffects:
      'Un Staff Report Aprobado comprime el Riesgo País (EMBI), destraba desembolsos programados y ancla las expectativas de las mesas internacionales.',
    risks:
      'Los desvíos en reservas o la asistencia monetaria al Tesoro derivan en observaciones o pedidos de Waiver, presionando el Riesgo País y condicionando futuros giros de liquidez.',
  },
  term90DayBonus: {
    title: 'Premio por Plazo (Letras 30 / 90 / 180 Días vs. Pases 1D)',
    definition:
      'Sobretasa voluntaria (0%, +5%, +10% o +15% sobre Pases Pasivos) configurable a 30, 90 o 180 días para que los bancos migren orgánicamente desde Pases a 1 día hacia Letras más largas.',
    positiveEffects:
      'Descomprime orgánicamente el primer bloque (M+1) del Mapa de Calor de Vencimientos hacia M+2/M+3 (30d), M+3/M+4 (90d) o M+5/M+6 (180d) sin depender únicamente del canje trimestral.',
    risks:
      'Encarece marginalmente la tasa efectiva promedio sobre la porción migrada de pasivos remunerados, sumando algo más de emisión endógena por intereses.',
  },
  conditionalFxBuy: {
    title: 'Compras Programadas Condicionadas de Divisas',
    definition:
      'Regla precomprometida de acumulación de reservas en Bandas FX: fija un cupo automático (USD 100M–2.000M/mes) que solo se dispara si se cumplen simultáneamente brecha < 15% y dólar oficial en el tercio inferior de la banda.',
    positiveEffects:
      'Permite acumular reservas netas de forma predecible y sin convalidar saltos cambiarios cuando el mercado ofrece dólares cerca del piso de la banda.',
    risks:
      'Emite pesos contra las compras ejecutadas, por lo que requiere mantener un buen porcentaje de esterilización si el cupo es elevado.',
  },
  exportBlend: {
    title: 'Esquema Dólar Blend (Oficial / CCL)',
    definition:
      'Régimen cambiario exportador que distribuye la liquidación de divisas entre el mercado oficial (MULC) y el mercado financiero (CCL): 100% Oficial, 80/20, 70/30 o 50/50.',
    positiveEffects:
      'El 80/20 y el 70/30 aceleran las liquidaciones agro-energéticas (+USD 240M a +USD 380M de reservas netas), mejoran la relación con Exportadores y comprimen la brecha vía oferta directa de CCL.',
    risks:
      'Un esquema 50/50 comprime fuertemente la brecha (-8,5 pp), pero desvía demasiados dólares fuera del MULC provocando un drenaje neto de reservas (-USD 180M/mes).',
  },
  pgnmLimit: {
    title: 'Límite PGNM Bancos (Posición Global Neta en Moneda Extranjera)',
    definition:
      'Regulación prudencial que fija el tope máximo de activos netos en dólares que los bancos pueden mantener en cartera como porcentaje de su patrimonio (0%, 10%, 20% o 30%).',
    positiveEffects:
      'Bajar el tope obliga a los bancos a liquidar divisas excedentes en el MULC durante ese turno (+USD 350M por cada 10% de recorte), sumando reservas netas y enfriando la brecha.',
    risks:
      'Recortar el límite genera tensión con las entidades financieras (-4 pts en Bancos por cada 10% reducido) y emite pesos por la compra de esas divisas.',
  },
  lelinkAuction: {
    title: 'Subasta Intrames de Notas Dólar-Linked (LELINK)',
    definition:
      'Colocación extraordinaria de deuda en pesos ajustada al tipo de cambio oficial fuera de la ventana de canje trimestral, destinada a absorber liquidez excedente de la Base Monetaria.',
    positiveEffects:
      'Retira pesos de circulación al instante, comprime la brecha cambiaria y modera expectativas de devaluación (REM) sin gastar un solo dólar de reservas físicas.',
    risks:
      'Aumenta el stock de deuda indexada al dólar oficial: si luego convalidás una devaluación fuerte, el costo cuasifiscal en pesos crecerá al ritmo del tipo de cambio.',
  },
  omaOperations: {
    title: 'Operaciones de Mercado Abierto (OMA · Bonos en Pesos)',
    definition:
      'Intervención intrames del BCRA comprando o vendiendo títulos públicos en pesos en el mercado secundario para regular la liquidez bancaria y la curva soberana.',
    positiveEffects:
      'Comprar bonos inyecta liquidez, comprime el Riesgo País (EMBI), sostiene la paridad de bonos y mejora la relación con Economía y Bancos. Vender bonos absorbe pesos y enfría la brecha.',
    risks:
      'Comprar bonos en exceso expande la Base Monetaria y presiona brecha/REM; vender bonos en un mercado ilíquido eleva levemente el Riesgo País.',
  },
  differentiatedEncajes: {
    title: 'Encajes Diferenciados (Vista, Plazo Fijo e Integración)',
    definition:
      'Desglosa el requerimiento de liquidez bancaria en depósitos a la vista en pesos, plazos fijos en pesos (con integración opcional en Títulos Públicos del Tesoro) y depósitos en dólares.',
    positiveEffects:
      'Subir el encaje vista seca pesos líquidos de inmediato; permitir integración en Títulos Públicos en plazos fijos reduce el stock de pasivos remunerados propios del BCRA; reforzar encajes en dólares protege la cobertura bancaria.',
    risks:
      'Encajes excesivos contraen el crédito al sector privado y tensan la relación con Bancos; integrar demasiado con bonos del Tesoro expone a las entidades a riesgo soberano.',
  },
  productiveCreditQuota: {
    title: 'Cupo de Crédito Productivo / PyME',
    definition:
      'Deducción condicionada de encajes bancarios (0% a 15%) destinada exclusivamente a entidades que presten a PyMEs e inversión productiva a tasa regulada.',
    positiveEffects:
      'Amortigua hasta un 45% la caída de Actividad cuando la tasa de política monetaria es muy contractiva y mejora la sintonía con el Ministerio de Economía.',
    risks:
      'Libera una fracción controlada de liquidez bancaria hacia la economía real, reduciendo levemente la potencia desinflacionaria pura del apretón monetario.',
  },
  fxCircuitBreaker: {
    title: 'Circuit Breaker Cambiario (Volatilidad Diaria ±2,5%)',
    definition:
      'Interruptor automático intrames que detecta saltos bruscos por shocks externos o rumores y ejecuta subastas relámpago acotadas de futuros (ROFEX) sin defender un precio fijo todo el mes.',
    positiveEffects:
      'Recorta picos de pánico cambiario (~40% del salto excedente), modera el traslado a precios (pass-through) y estabiliza expectativas del REM con un margen de reservas acotado (≤ USD 250M).',
    risks:
      'Suma exposición temporal de futuros ROFEX al balance del BCRA y genera un costo marginal acotado cuando se dispara ante shocks severos.',
  },
  cepoStockDebt: {
    title: 'Cepo de Stock: Deuda Comercial y Dividendos Atrapados',
    definition:
      'Restricción sobre el stock acumulado de deuda de importadores (SIRA impagas) y giro de utilidades acumuladas antes de tu mandato. Es independiente del flujo mensual corriente.',
    positiveEffects:
      'Mantener la restricción de stock mientras se sanea con BOPREAL evita que decenas de miles de millones de dólares acumulados golpeen el MULC de un solo día.',
    risks:
      'Liberar el stock acumulado cuando la deuda comercial supera USD 8B sin licitar BOPREAL previamente desata una salida abrupta de reservas y ensancha la brecha cambiaria.',
  },
  boprealBond: {
    title: 'Emisión de Bono BOPREAL (Saneamiento de Stock)',
    definition:
      'Bono en dólares emitido por el BCRA a cambio de pesos líquidos de importadores para cancelar el stock de deuda comercial atrasada sin gastar reservas internacionales hoy.',
    positiveEffects:
      'Absorbe pesos de la Base Monetaria al instante, reduce el stock de deuda comercial acumulada, comprime la brecha cambiaria y allana el camino para levantar el cepo de stock sin corrida.',
    risks:
      'Agrega pasivo exigible en moneda extranjera en el balance futuro del BCRA (reflejado en el indicador de Solvencia Patrimonial Real).',
  },
  swapTranches: {
    title: 'Gestión de Tramos de Swap y Líneas Repo Internacionales',
    definition:
      'Activación o cancelación discrecional de tramos de liquidez internacional (Swap PBOC, Línea Repo BIS y Puente CAF) para reforzar las Reservas Brutas ante tensiones cambiarias.',
    positiveEffects:
      'Fortalece de inmediato el colchón de Reservas Brutas y reduce la probabilidad de corrida sobre depósitos privados en dólares.',
    risks:
      'No suma Reservas Netas propias, devenga intereses mensuales en dólares y aumenta los pasivos externos computados en la Solvencia Patrimonial Real del BCRA.',
  },
  realSolvency: {
    title: 'Solvencia Patrimonial Real del BCRA (%)',
    definition:
      'Ratio entre Activos Reales recuperables (Reservas Netas positivas + valuación de mercado de Letras Intransferibles) y Pasivos Totales (Base + Pasivos Remunerados en USD + Exposición ROFEX + BOPREAL + Swaps).',
    positiveEffects:
      'Superar el 45%–75% mejora la calificación crediticia semestral, refuerza la credibilidad de mediano plazo y ancla las expectativas cambiarias de fondo.',
    risks:
      'Perforar el 22% (Insolvencia Técnica) por acumulación de pasivos remunerados, BOPREAL, pérdidas ROFEX o reservas negativas deteriora la nota crediticia y erosiona la credibilidad.',
  },
  marketMemory: {
    title: 'Memoria de Mercado (Consistencia Acumulada)',
    definition:
      'Registra la coherencia de tu política monetaria a lo largo del tiempo: 4 o más turnos consecutivos con tasa real positiva y cumplimiento del ancla nominal anclan expectativas.',
    positiveEffects:
      'Al consolidar 4+ turnos consistentes se reduce gradualmente la inercia inflacionaria y el traslado cambiario (pass-through) hasta un 30%.',
    risks:
      'Cambiar frecuentemente de ancla nominal, incumplir metas o emitir para el Tesoro genera una Prima de Desconfianza que encarece las licitaciones de Letras y presiona la brecha.',
  },
  seasonalCycle: {
    title: 'Ciclo Estacional del Calendario Argentino',
    definition:
      'Refleja la estacionalidad real del balance cambiario: Cosecha Gruesa (abril a junio) con fuerte liquidación agroexportadora e Invierno Energético (julio a septiembre) con mayor importación de gas y menor oferta.',
    positiveEffects:
      'Durante abril–junio el flujo agroexportador aporta reservas naturales y comprime la brecha, creando la ventana ideal para acumular colchón.',
    risks:
      'Entre julio y septiembre la demanda energética drena reservas netas y presiona la brecha si no acumulaste liquidez durante la cosecha gruesa.',
  },
  legislativeDefense: {
    title: 'Agenda Legislativa y Defensa de la Carta Orgánica',
    definition:
      'Proyectos impulsados en el Congreso que buscan modificar límites de adelantos transitorios al Tesoro, imponer topes a tasas de interés o limitar la autarquía del Directorio.',
    positiveEffects:
      'Negociar con cámaras empresariales/bancos o emitir un pronunciamiento técnico sólido bloquea reformas dañinas y fortalece la credibilidad institucional.',
    risks:
      'Dejar vencer el proyecto sin respuesta o ceder en exceso debilita la autonomía monetaria, eleva la tasa exigida en licitaciones o desancla expectativas.',
  },
  presidentTraits: {
    title: 'Árbol de Rasgos Dinámicos de Gestión',
    definition:
      'Rasgos acumulativos (Nivel I y Nivel II) que desbloquea tu gestión según tus decisiones sostenidas (BCRA: Halcón Monetario, Desarrollista, Arquitecto Cambiario, Saneador; Hacienda: Tijera de Oro, Arquitecto del Rollover, Domador de Gobernadores, Reformador Estructural).',
    positiveEffects:
      'Cada nivel desbloqueado otorga bonificaciones pasivas permanentes en credibilidad, sintonía institucional, compresión de brecha/riesgo o menor prima en licitaciones.',
    risks:
      'Cada especialización exige consistencia sostenida y conlleva equilibrios políticos o macroeconómicos.',
  },
  shortChallenges: {
    title: 'Desafíos Rápidos (12 Turnos) y Semilla Competitiva',
    definition:
      'Escenarios tácticos acotados a un año de gestión para resolver crisis puntuales (salida del cepo sin reservas, sequía externa o plan preelectoral) con soporte completo de Seed compartible.',
    positiveEffects:
      'Permiten partidas intensas de 10–15 minutos comparando puntajes exactos con amigos bajo las mismas condiciones iniciales y shocks aleatorios.',
    risks:
      'El margen temporal de 12 meses no admite demoras: cada error de ancla o pérdida de reservas tiene alto peso en la evaluación final.',
  },
  treasuryCoordination: {
    title: 'Coordinación Fiscal-Monetaria con Economía',
    definition:
      'Mesa mensual de acuerdos operativos entre el BCRA y el Ministerio de Economía para alinear superávit primario, tasa de interés y recompra de Letras Intransferibles.',
    positiveEffects:
      'Comprometer ancla de tasa o absorción permite lograr recortes reales de déficit fiscal, mayor depósito en Hacienda y saneamiento patrimonial mediante bonos negociables.',
    risks:
      'Incumplir la meta monetaria comprometida rompe el pacto con Economía y penaliza tanto la relación política como la credibilidad.',
  },
  treasuryAccount: {
    title: 'Cuenta Corriente del Tesoro en el BCRA',
    definition:
      'Saldo en pesos que el Tesoro Nacional mantiene depositado en el Banco Central según el resultado neto de sus licitaciones de deuda en el mercado local.',
    positiveEffects:
      'Cuando Hacienda coloca deuda por encima de sus vencimientos (rollover >100%), el excedente ingresa a esta cuenta y absorbe Base Monetaria sin emitir pasivos del BCRA.',
    risks:
      'Si las licitaciones de Hacienda quedan sub-suscriptas, el Tesoro gira pesos desde su cuenta corriente hacia la calle, inyectando liquidez expansiva.',
  },
  profitDistribution: {
    title: 'Distribución de Utilidades Contables del BCRA',
    definition:
      'Decisión anual sobre el destino de los resultados contables generados por revaluación cambiaria de reservas y activos del Banco Central.',
    positiveEffects:
      'Capitalizar el BCRA fortalece la solvencia patrimonial real y eleva la credibilidad institucional. Girar utilidades al Tesoro distiende la relación con Economía.',
    risks:
      'Girar utilidades contables al Tesoro crea emisión monetaria pura que debe esterilizarse para no presionar la inflación y la brecha.',
  },
  chinaSwapFreeUse: {
    title: 'Swap con China (PBOC · Libre Disponibilidad)',
    definition:
      'Activación o renovación del tramo de libre disponibilidad en yuanes (RMB) con el Banco Popular de China para cancelar importaciones comerciales sin utilizar dólares líquidos.',
    positiveEffects:
      'Ahorra reservas netas en dólares mes a mes durante la vigencia del tramo y refuerza el stock de reservas brutas.',
    risks:
      'Incrementa los pasivos en divisas en el balance patrimonial y genera sensibilidad geopolítica en la auditoría del FMI.',
  },
  smlBrazil: {
    title: 'Sistema SML con Brasil (Banco Central do Brasil)',
    definition:
      'Mecanismo bilateral de Pagos en Moneda Local (ARS/BRL) que liquida el comercio exterior con el principal socio del Mercosur sin pasar por el dólar.',
    positiveEffects:
      'Reduce estructuralmente la demanda mensual de dólares comerciales, comprime la brecha cambiaria y mejora el vínculo con exportadores y Economía.',
    risks:
      'Exige sostener competitividad cambiaria (ITCRM ≥ 78) y evitar cierres extremos de importaciones.',
  },
  investorRoadshow: {
    title: 'Roadshow con Inversores (Wall Street / Londres)',
    definition:
      'Gira financiera semestral previa a la revisión de calificadoras para presentar el programa monetario ante fondos internacionales de deuda emergente.',
    positiveEffects:
      'Si los fundamentos acompañan (cero emisión al Tesoro, brecha contenida y reservas firmes), comprime el Riesgo País (EMBI+), mejora el AL30D y suma puntos ante las agencias.',
    risks:
      'Hacer un roadshow con emisión fiscal activa o brecha desbordada produce efecto boomerang y amplía el spread soberano.',
  },
  multilateralCredits: {
    title: 'Organismos Multilaterales (BID · Banco Mundial · CAF)',
    definition:
      'Desembolsos de crédito concesional de largo plazo orientados a infraestructura, energía y estabilidad macroeconómica que ingresan directo a Reservas Netas.',
    positiveEffects:
      'Refuerzan reservas netas y brutas con tasas muy inferiores al mercado privado y fortalecen el Riesgo País.',
    risks:
      'Exigen cumplir condicionalidades previas de estabilidad cambiaria (brecha acotada) y apertura comercial (reducción de cepo importador).',
  },
  treasurySurplusDynamics: {
    title: 'Balance Fiscal Dinámico del Tesoro (Libre · Primario y Financiero)',
    definition:
      'El resultado fiscal mensual del Tesoro evoluciona de forma totalmente abierta (sin topes ni pisos artificiales) según la disciplina fiscal, el perfil del Ministro, el ciclo proporcional de recaudación y el costo financiero de los intereses de deuda.',
    positiveEffects:
      'Al sostener emisión cero y coordinación con perfil ortodoxo o reformista, el Tesoro consolida superávit primario y financiero creciente: acumula saldo en su Cuenta Corriente en el BCRA (absorbiendo Base), recompra Letras Intransferibles y compra divisas para vencimientos.',
    risks:
      'Si se dispara el gasto, cae la actividad o suben fuertemente los intereses de deuda, el déficit primario y financiero puede profundizarse sin tope artificial.',
  },
  politicalParties: {
    title: 'Composición Parlamentaria y Partidos Políticos',
    definition:
      'Representa la correlación de fuerzas en el Congreso Nacional entre La Libertad Avanza, PRO, Unión por la Patria y UCR / Bloque Federal, que reaccionan en tiempo real a inflación, tasas, cepo y actividad.',
    positiveEffects:
      'Una coalición oficialista sólida (≥50% de bancas) estabiliza al Ministerio de Economía, frena proyectos contra la Carta Orgánica y mejora la previsibilidad en licitaciones.',
    risks:
      'Perder peso legislativo en las elecciones de Mes 24 o provocar malestar en bloques dialoguistas eleva la frecuencia de proyectos de ley hostiles al BCRA.',
  },
};

