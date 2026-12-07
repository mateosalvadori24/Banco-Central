export type TooltipPlacement = 'top' | 'bottom' | 'left' | 'right';

export interface RectLike {
  top: number;
  left: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
}

export interface SizeLike {
  width: number;
  height: number;
}

export interface ComputedTooltipPosition {
  top: number;
  left: number;
  placement: TooltipPlacement;
}

function clamp(value: number, min: number, max: number): number {
  if (max < min) return min;
  return Math.min(max, Math.max(min, value));
}

function candidateCoords(
  trigger: RectLike,
  tooltip: SizeLike,
  placement: TooltipPlacement,
  gap: number
): { top: number; left: number } {
  switch (placement) {
    case 'top':
      return {
        top: trigger.top - tooltip.height - gap,
        left: trigger.left + trigger.width / 2 - tooltip.width / 2,
      };
    case 'bottom':
      return {
        top: trigger.bottom + gap,
        left: trigger.left + trigger.width / 2 - tooltip.width / 2,
      };
    case 'right':
      return {
        top: trigger.top + trigger.height / 2 - tooltip.height / 2,
        left: trigger.right + gap,
      };
    case 'left':
      return {
        top: trigger.top + trigger.height / 2 - tooltip.height / 2,
        left: trigger.left - tooltip.width - gap,
      };
  }
}

function fitsOnPrimaryAxis(
  coords: { top: number; left: number },
  tooltip: SizeLike,
  viewport: SizeLike,
  placement: TooltipPlacement,
  margin: number
): boolean {
  if (placement === 'top') return coords.top >= margin;
  if (placement === 'bottom') return coords.top + tooltip.height <= viewport.height - margin;
  if (placement === 'left') return coords.left >= margin;
  return coords.left + tooltip.width <= viewport.width - margin;
}

const FALLBACK_ORDERS: Record<TooltipPlacement, TooltipPlacement[]> = {
  top: ['top', 'bottom', 'right', 'left'],
  bottom: ['bottom', 'top', 'right', 'left'],
  right: ['right', 'left', 'bottom', 'top'],
  left: ['left', 'right', 'bottom', 'top'],
};

/**
 * Pure viewport-aware smart positioning algorithm for floating tooltips.
 * Flips placement when the preferred side overflows and clamps coordinates
 * strictly within [margin, viewport - tooltipSize - margin].
 */
export function computeSmartTooltipPosition(
  trigger: RectLike,
  tooltip: SizeLike,
  viewport: SizeLike,
  preferredPlacement: TooltipPlacement = 'top',
  margin = 12,
  gap = 10
): ComputedTooltipPosition {
  const order = FALLBACK_ORDERS[preferredPlacement];

  let chosenPlacement: TooltipPlacement = preferredPlacement;
  let chosenCoords = candidateCoords(trigger, tooltip, preferredPlacement, gap);

  for (const placement of order) {
    const coords = candidateCoords(trigger, tooltip, placement, gap);
    if (fitsOnPrimaryAxis(coords, tooltip, viewport, placement, margin)) {
      chosenPlacement = placement;
      chosenCoords = coords;
      break;
    }
  }

  const maxLeft = Math.max(margin, viewport.width - tooltip.width - margin);
  const maxTop = Math.max(margin, viewport.height - tooltip.height - margin);

  return {
    top: Math.round(clamp(chosenCoords.top, margin, maxTop)),
    left: Math.round(clamp(chosenCoords.left, margin, maxLeft)),
    placement: chosenPlacement,
  };
}
