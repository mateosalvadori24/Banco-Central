import { Info } from 'lucide-react';
import {
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import {
  MACRO_TOOLTIPS,
  type MacroTooltipEntry,
  type MacroTooltipKey,
} from '../data/tooltips';
import {
  computeSmartTooltipPosition,
  type ComputedTooltipPosition,
  type TooltipPlacement,
} from '../utils/tooltipPosition';

export interface TooltipBreakdownData {
  heading: string;
  totalFormatted: string;
  totalTone: 'positive' | 'negative' | 'neutral';
  items: Array<{
    label: string;
    formattedValue: string;
    tone: 'positive' | 'negative' | 'neutral';
  }>;
}

interface MacroTooltipProps {
  /** Key from MACRO_TOOLTIPS dictionary */
  tooltipKey?: MacroTooltipKey;
  /** Optional custom entry if not using tooltipKey */
  content?: MacroTooltipEntry;
  /** Optional factor-by-factor attribution breakdown from the last turn */
  breakdown?: TooltipBreakdownData;
  /** Optional label or element to wrap (hovering either the child or the (i) icon opens the tooltip) */
  children?: ReactNode;
  /** Preferred side before smart viewport flipping */
  preferredPlacement?: TooltipPlacement;
  /** Whether to show the discreet (i) icon next to children (default true) */
  showIcon?: boolean;
  /** Render icon trigger as a span (use when nested inside an existing <button>) */
  nestedInButton?: boolean;
  /** Extra classes for the inline wrapper */
  className?: string;
}

export function MacroTooltip({
  tooltipKey,
  content,
  breakdown,
  children,
  preferredPlacement = 'top',
  showIcon = true,
  nestedInButton = false,
  className = '',
}: MacroTooltipProps) {
  const entry = content ?? (tooltipKey ? MACRO_TOOLTIPS[tooltipKey] : null);
  const tooltipId = useId();
  const triggerRef = useRef<HTMLSpanElement | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const closeTimerRef = useRef<number | null>(null);

  const [isOpen, setIsOpen] = useState(false);
  const [pinnedByClick, setPinnedByClick] = useState(false);
  const [position, setPosition] = useState<ComputedTooltipPosition | null>(null);

  const clearCloseTimer = useCallback(() => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const openHover = useCallback(() => {
    clearCloseTimer();
    setIsOpen(true);
  }, [clearCloseTimer]);

  const scheduleCloseHover = useCallback(() => {
    if (pinnedByClick) return;
    clearCloseTimer();
    closeTimerRef.current = window.setTimeout(() => {
      setIsOpen(false);
    }, 90);
  }, [clearCloseTimer, pinnedByClick]);

  const toggleTap = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      clearCloseTimer();
      setPinnedByClick((prev) => {
        const next = !prev;
        setIsOpen(next);
        return next;
      });
    },
    [clearCloseTimer]
  );

  const updatePosition = useCallback(() => {
    if (!triggerRef.current || !cardRef.current) return;
    const triggerRect = triggerRef.current.getBoundingClientRect();
    const cardRect = cardRef.current.getBoundingClientRect();
    const nextPos = computeSmartTooltipPosition(
      triggerRect,
      { width: cardRect.width || 312, height: cardRect.height || 180 },
      { width: window.innerWidth, height: window.innerHeight },
      preferredPlacement,
      12,
      10
    );
    setPosition(nextPos);
  }, [preferredPlacement]);

  useLayoutEffect(() => {
    if (!isOpen) return;
    updatePosition();
  }, [isOpen, updatePosition, breakdown]);

  useEffect(() => {
    if (!isOpen) return;

    const handleScrollOrResize = () => updatePosition();
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPinnedByClick(false);
        setIsOpen(false);
      }
    };
    const handlePointerDownOutside = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (
        target &&
        !triggerRef.current?.contains(target) &&
        !cardRef.current?.contains(target)
      ) {
        setPinnedByClick(false);
        setIsOpen(false);
      }
    };

    window.addEventListener('scroll', handleScrollOrResize, true);
    window.addEventListener('resize', handleScrollOrResize);
    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('pointerdown', handlePointerDownOutside);

    return () => {
      window.removeEventListener('scroll', handleScrollOrResize, true);
      window.removeEventListener('resize', handleScrollOrResize);
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('pointerdown', handlePointerDownOutside);
    };
  }, [isOpen, updatePosition]);

  useEffect(() => () => clearCloseTimer(), [clearCloseTimer]);

  if (!entry) return <>{children}</>;

  const iconEl = nestedInButton ? (
    <span
      aria-label={`Información sobre ${entry.title}`}
      className="inline-flex items-center justify-center text-slate-500 hover:text-amber-400 transition-colors shrink-0 cursor-help"
      onClick={toggleTap}
    >
      <Info className="w-3.5 h-3.5" aria-hidden="true" />
    </span>
  ) : (
    <button
      type="button"
      aria-label={`Información sobre ${entry.title}`}
      aria-describedby={isOpen ? tooltipId : undefined}
      aria-expanded={isOpen}
      onClick={toggleTap}
      onFocus={openHover}
      onBlur={scheduleCloseHover}
      className="inline-flex items-center justify-center text-slate-500 hover:text-amber-400 focus-visible:text-amber-400 focus-visible:outline-1 focus-visible:outline-amber-400 rounded-xs transition-colors shrink-0 cursor-help"
    >
      <Info className="w-3.5 h-3.5" aria-hidden="true" />
    </button>
  );

  const toneTextClass = (tone: 'positive' | 'negative' | 'neutral') =>
    tone === 'positive'
      ? 'text-emerald-400'
      : tone === 'negative'
        ? 'text-red-400'
        : 'text-slate-300';

  const tooltipCard =
    isOpen && typeof document !== 'undefined'
      ? createPortal(
          <div
            ref={cardRef}
            id={tooltipId}
            role="tooltip"
            data-testid={`macro-tooltip-card-${tooltipKey ?? 'custom'}`}
            onMouseEnter={openHover}
            onMouseLeave={scheduleCloseHover}
            style={
              position
                ? { top: `${position.top}px`, left: `${position.left}px` }
                : { top: '-9999px', left: '-9999px', visibility: 'hidden' }
            }
            className="fixed z-50 w-[312px] sm:w-[336px] max-w-[calc(100vw-24px)] rounded-lg border border-[#334155] bg-slate-900/95 backdrop-blur-md shadow-2xl shadow-black/75 p-3.5 text-left pointer-events-auto"
          >
            {/* 1. Title & Definition */}
            <div className="pb-2.5 border-b border-slate-800">
              <div className="font-display text-xs font-semibold text-slate-50 leading-snug">
                {entry.title}
              </div>
              <p className="mt-1 text-[11px] text-slate-300 leading-relaxed">
                {entry.definition}
              </p>
            </div>

            {/* 2. Positive Effects (Emerald) */}
            <div className="mt-2.5 border-l-2 border-emerald-500/80 pl-2.5 py-0.5">
              <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-emerald-400">
                Efectos positivos (+)
              </div>
              <p className="mt-0.5 text-[11px] text-emerald-100/90 leading-snug">
                {entry.positiveEffects}
              </p>
            </div>

            {/* 3. Risks / Hidden Costs (Red / Amber) */}
            <div className="mt-2.5 border-l-2 border-red-500/80 pl-2.5 py-0.5">
              <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-red-400">
                Riesgos y costos ocultos (-)
              </div>
              <p className="mt-0.5 text-[11px] text-amber-100/90 leading-snug">
                {entry.risks}
              </p>
            </div>

            {/* 4. Optional Factor-by-Factor Turn Breakdown ("¿Por qué cambió?") */}
            {breakdown && breakdown.items.length > 0 && (
              <div
                data-testid={`tooltip-breakdown-${tooltipKey ?? 'custom'}`}
                className="mt-3 pt-2.5 border-t border-slate-700/80"
              >
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-amber-400">
                    {breakdown.heading}
                  </span>
                  <span
                    className={`font-mono tabular-nums text-[11px] font-semibold ${toneTextClass(
                      breakdown.totalTone
                    )}`}
                  >
                    {breakdown.totalFormatted}
                  </span>
                </div>
                <ul className="space-y-1">
                  {breakdown.items.map((item) => (
                    <li
                      key={item.label}
                      className="flex items-center justify-between gap-2 text-[11px] leading-snug"
                    >
                      <span className="text-slate-300 truncate">{item.label}</span>
                      <span
                        className={`font-mono tabular-nums font-medium shrink-0 ${toneTextClass(
                          item.tone
                        )}`}
                      >
                        {item.formattedValue}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>,
          document.body
        )
      : null;

  return (
    <span
      ref={triggerRef}
      data-testid={tooltipKey ? `tooltip-trigger-${tooltipKey}` : undefined}
      onMouseEnter={openHover}
      onMouseLeave={scheduleCloseHover}
      className={`inline-flex items-center gap-1.5 min-w-0 ${className}`}
    >
      {children}
      {showIcon && iconEl}
      {tooltipCard}
    </span>
  );
}
