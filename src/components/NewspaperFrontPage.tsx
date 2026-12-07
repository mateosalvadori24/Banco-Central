import type { NewspaperFrontPageData } from '../utils/visualEnhancements';

interface NewspaperFrontPageProps {
  frontPage: NewspaperFrontPageData;
  totalScore: number;
}

export function NewspaperFrontPage({ frontPage, totalScore }: NewspaperFrontPageProps) {
  const stampStyles =
    frontPage.gradeTone === 'emerald'
      ? {
          ring: 'border-[#14532D] text-[#14532D] bg-[#ECFDF5]/80',
          inner: 'border-[#14532D]/60',
          label: 'text-[#14532D]',
        }
      : frontPage.gradeTone === 'amber'
        ? {
            ring: 'border-[#92400E] text-[#78350F] bg-[#FFFBEB]/85',
            inner: 'border-[#92400E]/55',
            label: 'text-[#78350F]',
          }
        : {
            ring: 'border-[#991B1B] text-[#991B1B] bg-[#FEF2F2]/85',
            inner: 'border-[#991B1B]/60',
            label: 'text-[#991B1B]',
          };

  return (
    <article
      aria-label="Portada de El Cronista Financiero"
      data-testid="newspaper-front-page"
      className="bg-[#F6F1E7] text-[#181614] rounded-md border border-[#C9BFA9] shadow-lg overflow-hidden"
    >
      {/* Top Archival Broadsheet Masthead */}
      <div className="px-5 sm:px-7 pt-4 pb-3 border-b-2 border-[#181614]">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#C9BFA9] text-[10.5px] font-mono uppercase tracking-wider text-[#57534E]">
          <span>{frontPage.editionLabel}</span>
          <span className="hidden sm:inline" aria-hidden="true">·</span>
          <span>Buenos Aires · República Argentina</span>
          <span className="hidden sm:inline" aria-hidden="true">·</span>
          <span data-testid="newspaper-date" className="font-semibold text-[#181614]">
            {frontPage.dateLabel}
          </span>
        </div>

        <div className="py-2.5 text-center border-b border-[#181614]/25">
          <div
            data-testid="newspaper-masthead"
            style={{ fontFamily: 'var(--font-editorial)' }}
            className="text-2xl sm:text-4xl font-extrabold tracking-tight text-[#141210] leading-none"
          >
            {frontPage.paperName}
          </div>
          <div className="mt-1.5 flex flex-wrap items-center justify-center gap-x-3 gap-y-0.5 text-[10.5px] font-mono text-[#57534E]">
            <span>{frontPage.issueNumber}</span>
            <span aria-hidden="true">·</span>
            <span>Economía, Moneda &amp; Mercados</span>
            <span aria-hidden="true">·</span>
            <span className="font-semibold text-[#181614]">
              Puntaje {totalScore.toLocaleString('es-AR')} / 1.000
            </span>
          </div>
        </div>
      </div>

      {/* Main Front-Page Story + Management Grade Seal */}
      <div className="px-5 sm:px-7 py-5 grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_168px] gap-5 items-center">
        <div className="min-w-0">
          <div className="text-[11px] font-mono font-semibold uppercase tracking-[0.14em] text-[#78350F]">
            {frontPage.sectionKicker}
          </div>
          <h3
            data-testid="newspaper-headline"
            style={{ fontFamily: 'var(--font-editorial)', textWrap: 'balance' }}
            className="mt-1.5 text-xl sm:text-[26px] font-bold text-[#141210] leading-[1.16] tracking-tight"
          >
            {frontPage.headline}
          </h3>
          <p
            data-testid="newspaper-subheadline"
            className="mt-3 text-[13.5px] sm:text-sm text-[#292524] leading-relaxed"
          >
            {frontPage.subheadline}
          </p>
        </div>

        {/* Ink-Stamped Final Management Grade Seal (D to AAA) */}
        <div className="flex md:flex-col items-center justify-center gap-3 md:gap-2 md:border-l md:border-[#C9BFA9] md:pl-5">
          <div
            data-testid="newspaper-grade-seal"
            data-grade={frontPage.grade}
            className={`w-[126px] h-[126px] rounded-full border-[3px] p-1.5 flex items-center justify-center shadow-xs -rotate-3 select-none ${stampStyles.ring}`}
          >
            <div
              className={`w-full h-full rounded-full border border-dashed flex flex-col items-center justify-center text-center px-2 ${stampStyles.inner}`}
            >
              <span className="text-[9px] font-mono font-bold uppercase tracking-[0.16em] opacity-85">
                Nota Gestión
              </span>
              <span
                style={{ fontFamily: 'var(--font-editorial)' }}
                className="text-3xl font-extrabold tracking-tight leading-none my-1"
              >
                {frontPage.grade}
              </span>
              <span className="text-[8.5px] font-mono font-semibold uppercase tracking-wider opacity-85">
                Escala D–AAA
              </span>
            </div>
          </div>
          <div className="text-left md:text-center">
            <div className={`text-[11px] font-mono font-bold uppercase tracking-wider ${stampStyles.label}`}>
              {frontPage.gradeDescriptor}
            </div>
            <div className="text-[10.5px] font-mono text-[#57534E] mt-0.5">
              Veredicto Editorial
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Printed Market Close Summary Strip */}
      <div className="px-5 sm:px-7 py-2.5 bg-[#EDE6D6] border-t border-[#C9BFA9] grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-[11px] font-mono tabular-nums">
        <div className="flex sm:flex-col justify-between gap-0.5">
          <span className="text-[10px] uppercase tracking-wider text-[#57534E]">
            Inflación Cierre
          </span>
          <strong className="text-[#141210] font-semibold">
            {frontPage.closingMetrics.inflationSummary}
          </strong>
        </div>
        <div className="flex sm:flex-col justify-between gap-0.5 sm:border-l sm:border-[#C9BFA9] sm:pl-3">
          <span className="text-[10px] uppercase tracking-wider text-[#57534E]">
            Dólar Oficial / Fin.
          </span>
          <strong className="text-[#141210] font-semibold">
            {frontPage.closingMetrics.fxSummary}
          </strong>
        </div>
        <div className="flex sm:flex-col justify-between gap-0.5 sm:border-l sm:border-[#C9BFA9] sm:pl-3">
          <span className="text-[10px] uppercase tracking-wider text-[#57534E]">
            Reservas Netas
          </span>
          <strong className="text-[#141210] font-semibold">
            {frontPage.closingMetrics.reservesSummary}
          </strong>
        </div>
      </div>
    </article>
  );
}
