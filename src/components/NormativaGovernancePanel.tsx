import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  FileText,
  Gavel,
  Landmark,
  Lock,
  Scale,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import {
  BCRA_BILL_CATALOG,
  estimateBillCongressSupport,
  evaluateIrreversibleRegimeEligibility,
  evaluateNormativaComATurn,
  normalizeGovernanceState,
  normalizeNormativaComA,
  STATE_ENTITY_CATALOG,
} from '../engine/etapa6Engine';
import type {
  BcraBillId,
  BoardComplexityMode,
  BudgetOpinionChoice,
  ConsumerCreditMode,
  CorporateDebtAccessPct,
  ExporterSettlementDays,
  ImporterAccessMode,
  IrreversibleRegimeType,
  MacroSnapshot,
  NormativaComAState,
  StateEntityAgreementId,
  WalletEncajePct,
} from '../simulation/types';

interface NormativaGovernancePanelProps {
  current: MacroSnapshot;
  boardMode: BoardComplexityMode;
  disabled?: boolean;
  onUpdateNormativaComA: (next: NormativaComAState) => void;
  onProposeBill: (billId: BcraBillId) => void;
  onIssueBudgetOpinion: (choice: BudgetOpinionChoice) => void;
  onToggleStateEntity: (entityId: StateEntityAgreementId) => void;
  onEnactIrreversibleRegime: (regime: Exclude<IrreversibleRegimeType, 'none'>) => void;
}

const WALLET_ENCAJE_OPTIONS: WalletEncajePct[] = [0, 10, 20, 30];
const EXPORTER_DAYS_OPTIONS: ExporterSettlementDays[] = [15, 30, 90, 180];
const IMPORTER_ACCESS_OPTIONS: Array<{ id: ImporterAccessMode; label: string }> = [
  { id: 'spot', label: 'Contado' },
  { id: '30-60-90', label: '30/60/90d' },
  { id: 'administered', label: 'Administrado' },
];
const CONSUMER_CREDIT_OPTIONS: Array<{ id: ConsumerCreditMode; label: string }> = [
  { id: 'inactive', label: 'Sin Tope' },
  { id: 'moderate', label: 'Moderado' },
  { id: 'aggressive', label: 'Expansivo' },
];
const CORPORATE_ACCESS_OPTIONS: CorporateDebtAccessPct[] = [0, 40, 100];

export function NormativaGovernancePanel({
  current,
  boardMode,
  disabled = false,
  onUpdateNormativaComA,
  onProposeBill,
  onIssueBudgetOpinion,
  onToggleStateEntity,
  onEnactIrreversibleRegime,
}: NormativaGovernancePanelProps) {
  const comA = normalizeNormativaComA(current.normativaComA);
  const comAEffect = evaluateNormativaComATurn(comA);
  const gov = normalizeGovernanceState(current.governance);
  const elig = evaluateIrreversibleRegimeEligibility(current);
  const isExecutive = boardMode === 'executive';
  const activeRegime = current.irreversibleRegime ?? 'none';

  const setComAField = <K extends keyof NormativaComAState>(
    key: K,
    value: NormativaComAState[K]
  ) => {
    onUpdateNormativaComA({
      ...comA,
      [key]: value,
    });
  };

  return (
    <div className="space-y-4" data-testid="normativa-governance-panel">
      {/* Section 1: Poder Normativo del BCRA (Comunicaciones "A" Directas) */}
      <section
        className="rounded-lg border border-slate-800 bg-[#0b101b] p-3.5"
        data-testid="normativa-com-a-section"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-sky-400" />
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-100">
              Poder Normativo · Comunicaciones &ldquo;A&rdquo; Directas
            </h3>
          </div>
          {isExecutive ? (
            <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-sky-500/15 border border-sky-500/30 text-sky-300">
              Modo Ejecutivo · Directorio Técnico automático
            </span>
          ) : (
            <span className="text-[11px] font-mono text-slate-400">
              Impacto mensual: Brecha {comAEffect.fxGapDeltaPp >= 0 ? '+' : ''}
              {comAEffect.fxGapDeltaPp.toFixed(1)} pp · Res.{' '}
              {comAEffect.reservesDeltaUsdM >= 0 ? '+' : ''}
              USD {comAEffect.reservesDeltaUsdM}M · Act.{' '}
              {comAEffect.activityDeltaPts >= 0 ? '+' : ''}
              {comAEffect.activityDeltaPts.toFixed(2)}
            </span>
          )}
        </div>

        {isExecutive && (
          <p className="text-[11px] text-slate-400 mb-3 bg-slate-900/70 border border-slate-800 rounded px-2.5 py-2">
            En Modo Ejecutivo, el Directorio Técnico calibra automáticamente los encajes de billeteras,
            plazos MULC y cupos corporativos al cierre de cada mes. Alterná a{' '}
            <span className="text-slate-200 font-medium">Técnico Full</span> para operar cada
            Comunicación &ldquo;A&rdquo; manualmente.
          </p>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {/* a) Billeteras Virtuales y Money Market */}
          <div className="rounded border border-slate-800/80 bg-[#0f1623] p-2.5">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[11px] font-semibold text-slate-200">
                Encaje Billeteras y Money Market
              </span>
              <span className="text-[11px] font-mono text-sky-300">{comA.walletEncajePct}%</span>
            </div>
            <p className="text-[10px] text-slate-400 mb-2">
              Seca liquidez remunerada rápida que presiona CCL/MEP a costa de fricción fintech.
            </p>
            <div className="grid grid-cols-4 gap-1.5">
              {WALLET_ENCAJE_OPTIONS.map((pct) => (
                <button
                  key={pct}
                  type="button"
                  disabled={disabled || isExecutive}
                  data-testid={`btn-wallet-encaje-${pct}`}
                  onClick={() => setComAField('walletEncajePct', pct)}
                  className={`px-2 py-1 text-[11px] font-mono rounded border transition-colors ${
                    comA.walletEncajePct === pct
                      ? 'bg-sky-500/20 border-sky-400 text-sky-200 font-semibold'
                      : 'bg-slate-900/70 border-slate-800 text-slate-400 hover:border-slate-600'
                  } disabled:opacity-50 disabled:cursor-not-allowed`}
                >
                  {pct}%
                </button>
              ))}
            </div>
          </div>

          {/* b1) Plazos de Liquidación Exportadores */}
          <div className="rounded border border-slate-800/80 bg-[#0f1623] p-2.5">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[11px] font-semibold text-slate-200">
                Plazo Liquidación Exportadores (MULC)
              </span>
              <span className="text-[11px] font-mono text-emerald-300">
                {comA.exporterSettlementDays} días
              </span>
            </div>
            <p className="text-[10px] text-slate-400 mb-2">
              15d acelera dólares inmediatos (fricción agro); 90-180d mejora relación exportadora.
            </p>
            <div className="grid grid-cols-4 gap-1.5">
              {EXPORTER_DAYS_OPTIONS.map((days) => (
                <button
                  key={days}
                  type="button"
                  disabled={disabled || isExecutive}
                  data-testid={`btn-expo-days-${days}`}
                  onClick={() => setComAField('exporterSettlementDays', days)}
                  className={`px-2 py-1 text-[11px] font-mono rounded border transition-colors ${
                    comA.exporterSettlementDays === days
                      ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200 font-semibold'
                      : 'bg-slate-900/70 border-slate-800 text-slate-400 hover:border-slate-600'
                  } disabled:opacity-50 disabled:cursor-not-allowed`}
                >
                  {days}d
                </button>
              ))}
            </div>
          </div>

          {/* b2) Plazos de Acceso Importadores */}
          <div className="rounded border border-slate-800/80 bg-[#0f1623] p-2.5">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[11px] font-semibold text-slate-200">
                Acceso Importadores al MULC
              </span>
              <span className="text-[11px] font-mono text-amber-300">
                {IMPORTER_ACCESS_OPTIONS.find((o) => o.id === comA.importerAccessMode)?.label}
              </span>
            </div>
            <p className="text-[10px] text-slate-400 mb-2">
              Contado reactiva actividad y reduce deuda comercial; Administrado cuida caja USD.
            </p>
            <div className="grid grid-cols-3 gap-1.5">
              {IMPORTER_ACCESS_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  disabled={disabled || isExecutive}
                  data-testid={`btn-impo-access-${opt.id}`}
                  onClick={() => setComAField('importerAccessMode', opt.id)}
                  className={`px-2 py-1 text-[11px] rounded border transition-colors ${
                    comA.importerAccessMode === opt.id
                      ? 'bg-amber-500/20 border-amber-400 text-amber-200 font-semibold'
                      : 'bg-slate-900/70 border-slate-800 text-slate-400 hover:border-slate-600'
                  } disabled:opacity-50 disabled:cursor-not-allowed`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* c) Financiación al Consumo y Tarjetas */}
          <div className="rounded border border-slate-800/80 bg-[#0f1623] p-2.5">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[11px] font-semibold text-slate-200">
                Financiación al Consumo y Tarjetas
              </span>
              <span className="text-[11px] font-mono text-violet-300">
                {CONSUMER_CREDIT_OPTIONS.find((o) => o.id === comA.consumerCreditMode)?.label}
              </span>
            </div>
            <p className="text-[10px] text-slate-400 mb-2">
              Tope a tasas de tarjetas y cuotas con encaje reducido: impulsa Actividad pero expande pesos.
            </p>
            <div className="grid grid-cols-3 gap-1.5">
              {CONSUMER_CREDIT_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  disabled={disabled || isExecutive}
                  data-testid={`btn-consumer-credit-${opt.id}`}
                  onClick={() => setComAField('consumerCreditMode', opt.id)}
                  className={`px-2 py-1 text-[11px] rounded border transition-colors ${
                    comA.consumerCreditMode === opt.id
                      ? 'bg-violet-500/20 border-violet-400 text-violet-200 font-semibold'
                      : 'bg-slate-900/70 border-slate-800 text-slate-400 hover:border-slate-600'
                  } disabled:opacity-50 disabled:cursor-not-allowed`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* d) Refinanciación de Deuda Corporativa y Giros */}
        <div className="mt-3 rounded border border-slate-800/80 bg-[#0f1623] p-2.5 flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-[11px] font-semibold text-slate-200">
              Deuda Corporativa Privada y Giros de Dividendos (Acceso al MULC)
            </div>
            <div className="text-[10px] text-slate-400">
              0% fuerza refinanciación externa (+reservas, +EMBI); 100% normaliza acceso y baja Riesgo País.
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            {CORPORATE_ACCESS_OPTIONS.map((pct) => (
              <button
                key={pct}
                type="button"
                disabled={disabled || isExecutive}
                data-testid={`btn-corp-access-${pct}`}
                onClick={() => setComAField('corporateDebtAccessPct', pct)}
                className={`px-2.5 py-1 text-[11px] font-mono rounded border transition-colors ${
                  comA.corporateDebtAccessPct === pct
                    ? 'bg-sky-500/20 border-sky-400 text-sky-200 font-semibold'
                    : 'bg-slate-900/70 border-slate-800 text-slate-400 hover:border-slate-600'
                } disabled:opacity-50 disabled:cursor-not-allowed`}
              >
                {pct}% MULC
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Section 2: Iniciativa Legislativa, Dictamen Presupuestario y Entes Estatales */}
      <section
        className="rounded-lg border border-slate-800 bg-[#0b101b] p-3.5"
        data-testid="governance-bills-section"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <Gavel className="w-4 h-4 text-amber-400" />
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-100">
              Iniciativa Legislativa, Dictamen Presupuestario y Organismos del Estado
            </h3>
          </div>
          <span className="text-[11px] font-mono text-slate-400">
            Apoyo Congreso: {(current.congress?.governingSupportPct ?? 45).toFixed(1)}%
          </span>
        </div>

        {gov.lastNotice && (
          <div
            className="mb-3 rounded border border-amber-500/30 bg-amber-500/10 px-2.5 py-1.5 text-[11px] text-amber-200"
            data-testid="governance-last-notice"
          >
            {gov.lastNotice}
          </div>
        )}

        {/* 4 Proyectos de Ley */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 mb-3">
          {BCRA_BILL_CATALOG.map((bill) => {
            const record = gov.bills[bill.id];
            const est = estimateBillCongressSupport(current, bill.id);
            const isEnacted = record.status === 'enacted';
            return (
              <div
                key={bill.id}
                className={`rounded border p-2.5 flex flex-col justify-between gap-2 ${
                  isEnacted
                    ? 'border-emerald-500/40 bg-emerald-950/20'
                    : 'border-slate-800 bg-[#0f1623]'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-[11px] font-semibold text-slate-100 leading-snug">
                      {bill.title}
                    </span>
                    {isEnacted ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 shrink-0">
                        <CheckCircle2 className="w-3 h-3" /> Ley Vigente
                      </span>
                    ) : (
                      <span
                        className={`text-[10px] font-mono px-1.5 py-0.5 rounded shrink-0 ${
                          est.willPass
                            ? 'bg-emerald-500/15 text-emerald-300'
                            : 'bg-rose-500/15 text-rose-300'
                        }`}
                      >
                        Est. {est.voteSharePct.toFixed(1)}%
                      </span>
                    )}
                  </div>
                  <p className="text-[10px] text-slate-400 mt-1">{bill.description}</p>
                  <p className="text-[10px] text-emerald-300/90 mt-1">{bill.benefitLabel}</p>
                </div>

                {!isEnacted && (
                  <button
                    type="button"
                    disabled={disabled}
                    data-testid={`btn-propose-bill-${bill.id}`}
                    onClick={() => onProposeBill(bill.id)}
                    className="w-full py-1.5 px-2.5 rounded text-[11px] font-semibold bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-200 transition-colors disabled:opacity-50"
                  >
                    Impulsar Proyecto en el Congreso ({est.voteSharePct.toFixed(1)}% votos est.)
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {/* Dictamen Técnico sobre Presupuesto Nacional */}
        <div className="rounded border border-slate-800 bg-[#0f1623] p-2.5 mb-3">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
            <div className="flex items-center gap-1.5">
              <Scale className="w-3.5 h-3.5 text-sky-400" />
              <span className="text-[11px] font-semibold text-slate-100">
                Dictamen Técnico del BCRA sobre el Presupuesto Nacional
              </span>
            </div>
            <span className="text-[10px] font-mono text-slate-400">
              Resultado Tesoro: {current.treasuryDeficitTrn <= 0 ? 'Superávit ' : 'Déficit $'}
              {Math.abs(current.treasuryDeficitTrn).toFixed(2)} B/mes
            </span>
          </div>
          <p className="text-[10px] text-slate-400 mb-2">
            Emití postura oficial ante el Congreso. Advertir inconsistencia fiscal presiona recorte de gasto
            (o expone tensión política si las cuentas ya estaban equilibradas).
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={disabled}
              data-testid="btn-budget-endorse"
              onClick={() => onIssueBudgetOpinion('endorse')}
              className={`px-3 py-1.5 rounded text-[11px] font-semibold border transition-colors ${
                gov.lastBudgetOpinion === 'endorse'
                  ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                  : 'bg-slate-900 border-slate-700 text-slate-200 hover:border-emerald-500/50'
              }`}
            >
              Avalar Presupuesto Nacional
            </button>
            <button
              type="button"
              disabled={disabled}
              data-testid="btn-budget-warn"
              onClick={() => onIssueBudgetOpinion('warn-inconsistency')}
              className={`px-3 py-1.5 rounded text-[11px] font-semibold border transition-colors ${
                gov.lastBudgetOpinion === 'warn-inconsistency'
                  ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                  : 'bg-slate-900 border-slate-700 text-slate-200 hover:border-amber-500/50'
              }`}
            >
              Dictaminar Inconsistencia Fiscal
            </button>
          </div>
        </div>

        {/* Coordinación con Entes Estatales */}
        <div>
          <div className="flex items-center gap-1.5 mb-2">
            <Building2 className="w-3.5 h-3.5 text-emerald-400" />
            <span className="text-[11px] font-semibold text-slate-200 uppercase tracking-wider">
              Coordinación Operativa con Entes Estatales
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
            {STATE_ENTITY_CATALOG.map((entity) => {
              const active = gov.activeEntities[entity.id];
              return (
                <button
                  key={entity.id}
                  type="button"
                  disabled={disabled}
                  data-testid={`btn-entity-${entity.id}`}
                  onClick={() => onToggleStateEntity(entity.id)}
                  className={`text-left rounded border p-2.5 transition-colors ${
                    active
                      ? 'border-emerald-500/50 bg-emerald-950/25'
                      : 'border-slate-800 bg-[#0f1623] hover:border-slate-600'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 mb-1">
                    <span className="text-[11px] font-semibold text-slate-100">{entity.name}</span>
                    <span
                      className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${
                        active
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {active ? 'ACTIVO' : 'INACTIVO'}
                    </span>
                  </div>
                  <div className="text-[10px] text-sky-300/90 mb-1">{entity.role}</div>
                  <div className="text-[10px] text-slate-400 leading-snug">{entity.effectSummary}</div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Section 3: Regímenes Estructurales Irreversibles */}
      <section
        className="rounded-lg border border-slate-800 bg-[#0b101b] p-3.5"
        data-testid="irreversible-regimes-section"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <Landmark className="w-4 h-4 text-rose-400" />
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-100">
              Cambios de Régimen Estructural Irreversibles
            </h3>
          </div>
          {activeRegime !== 'none' ? (
            <span className="inline-flex items-center gap-1 text-[11px] font-mono px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-500/40 text-emerald-200">
              <ShieldCheck className="w-3.5 h-3.5" />
              {activeRegime === 'strict-currency-board'
                ? 'CAJA DE CONVERSIÓN ESTRICTA ACTIVA'
                : 'DOLARIZACIÓN OFICIAL PLENA ACTIVA'}
            </span>
          ) : (
            <span className="text-[11px] font-mono text-slate-400">
              Respaldo Base: {elig.baseCoveragePct.toFixed(1)}% · Base+Pasivos:{' '}
              {elig.broadCoveragePct.toFixed(1)}%
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {/* Caja de Conversión Estricta */}
          <div className="rounded border border-slate-800 bg-[#0f1623] p-3 flex flex-col justify-between gap-2">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-100">
                  Caja de Conversión Estricta
                </span>
                <span className="text-[10px] font-mono text-slate-400">
                  Cobertura {elig.baseCoveragePct.toFixed(0)}% / 100%
                </span>
              </div>
              <p className="text-[10px] text-slate-400 mt-1">
                Respalda el 100% de la Base Monetaria con reservas líquidas y prohíbe emisión por ley.
                Fija el tipo de cambio y comprime fuertemente la inflación y el Riesgo País.
              </p>
              {elig.currencyBoardBlockers.length > 0 && activeRegime === 'none' && (
                <ul className="mt-2 space-y-0.5">
                  {elig.currencyBoardBlockers.map((b) => (
                    <li key={b} className="text-[10px] text-rose-300/90 flex items-start gap-1">
                      <XCircle className="w-3 h-3 shrink-0 mt-0.5" />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <button
              type="button"
              disabled={disabled || !elig.canEnactCurrencyBoard}
              data-testid="btn-regime-currency-board"
              onClick={() => onEnactIrreversibleRegime('strict-currency-board')}
              className="w-full py-1.5 px-3 rounded text-[11px] font-semibold border transition-colors flex items-center justify-center gap-1.5 bg-sky-500/20 border-sky-400/50 text-sky-200 hover:bg-sky-500/30 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Lock className="w-3.5 h-3.5" />
              {activeRegime === 'strict-currency-board'
                ? 'Régimen Sancionado'
                : 'Sancionar Caja de Conversión Estricta'}
            </button>
          </div>

          {/* Dolarización Oficial Plena */}
          <div className="rounded border border-slate-800 bg-[#0f1623] p-3 flex flex-col justify-between gap-2">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-100">
                  Dolarización Oficial Plena
                </span>
                <span className="text-[10px] font-mono text-slate-400">
                  Cobertura {elig.broadCoveragePct.toFixed(0)}% / 100%
                </span>
              </div>
              <p className="text-[10px] text-slate-400 mt-1">
                Rescata Base Monetaria + Pasivos Remunerados en USD. Elimina la inflación cambiaria
                de raíz, pero suprime la política monetaria y el prestamista de última instancia ante shocks externos.
              </p>
              {elig.dollarizationBlockers.length > 0 && activeRegime === 'none' && (
                <ul className="mt-2 space-y-0.5">
                  {elig.dollarizationBlockers.map((b) => (
                    <li key={b} className="text-[10px] text-amber-300/90 flex items-start gap-1">
                      <AlertTriangle className="w-3 h-3 shrink-0 mt-0.5" />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <button
              type="button"
              disabled={disabled || !elig.canEnactDollarization}
              data-testid="btn-regime-dollarization"
              onClick={() => onEnactIrreversibleRegime('full-dollarization')}
              className="w-full py-1.5 px-3 rounded text-[11px] font-semibold border transition-colors flex items-center justify-center gap-1.5 bg-emerald-500/20 border-emerald-400/50 text-emerald-200 hover:bg-emerald-500/30 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Lock className="w-3.5 h-3.5" />
              {activeRegime === 'full-dollarization'
                ? 'Régimen Sancionado'
                : 'Sancionar Dolarización Oficial Plena'}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
