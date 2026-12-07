import assert from 'node:assert/strict';
import test from 'node:test';
import { computeSmartTooltipPosition } from './tooltipPosition';

const VIEWPORT = { width: 1440, height: 900 };
const TOOLTIP = { width: 320, height: 180 };

test('flips from top to bottom when trigger is near top viewport edge (KPI bar)', () => {
  const trigger = { top: 48, left: 200, right: 320, bottom: 72, width: 120, height: 24 };
  const pos = computeSmartTooltipPosition(trigger, TOOLTIP, VIEWPORT, 'top');
  assert.equal(pos.placement, 'bottom');
  assert.ok(pos.top >= trigger.bottom);
  assert.ok(pos.top + TOOLTIP.height <= VIEWPORT.height - 12);
});

test('flips from right to left when trigger is near right viewport edge (Podium panel)', () => {
  const trigger = { top: 300, left: 1320, right: 1420, bottom: 324, width: 100, height: 24 };
  const pos = computeSmartTooltipPosition(trigger, TOOLTIP, VIEWPORT, 'right');
  assert.equal(pos.placement, 'left');
  assert.ok(pos.left >= 12);
  assert.ok(pos.left + TOOLTIP.width <= VIEWPORT.width - 12);
});

test('clamps horizontally inside viewport when trigger is at far left edge', () => {
  const trigger = { top: 400, left: 4, right: 84, bottom: 424, width: 80, height: 24 };
  const pos = computeSmartTooltipPosition(trigger, TOOLTIP, VIEWPORT, 'top');
  assert.equal(pos.placement, 'top');
  assert.ok(pos.left >= 12);
  assert.ok(pos.left + TOOLTIP.width <= VIEWPORT.width - 12);
});

test('never overflows bottom or right on compact mobile viewports', () => {
  const mobileViewport = { width: 375, height: 667 };
  const trigger = { top: 610, left: 290, right: 365, bottom: 640, width: 75, height: 30 };
  const pos = computeSmartTooltipPosition(trigger, { width: 300, height: 210 }, mobileViewport, 'bottom');
  assert.equal(pos.placement, 'top');
  assert.ok(pos.top >= 12);
  assert.ok(pos.left >= 12);
  assert.ok(pos.left + 300 <= mobileViewport.width - 12);
  assert.ok(pos.top + 210 <= mobileViewport.height - 12);
});
