import { useId } from 'react';
import { classifySparklineTrend } from '../utils/visualEnhancements';

interface KpiSparklineProps {
  /** Trailing numeric series (automatically displays up to the last 6 points) */
  values: number[];
  /** True when a falling line represents an improvement (e.g. inflation, FX gap) */
  lowerIsBetter?: boolean;
  /** Accessible label describing the mini trend chart */
  ariaLabel: string;
  /** Optional test ID for automated verification */
  testId?: string;
}

export function KpiSparkline({
  values,
  lowerIsBetter = false,
  ariaLabel,
  testId,
}: KpiSparklineProps) {
  const gradientId = useId();
  const clean = values.filter((v) => Number.isFinite(v)).slice(-6);
  const pointsCount = clean.length;
  const trendInfo = classifySparklineTrend(clean, lowerIsBetter);
  const strokeColor = trendInfo.strokeColor;

  const width = 72;
  const height = 18;
  const padX = 2.5;
  const padY = 2.5;
  const innerW = width - padX * 2;
  const innerH = height - padY * 2;

  let coords: Array<{ x: number; y: number }> = [];
  if (pointsCount >= 2) {
    const minVal = Math.min(...clean);
    const maxVal = Math.max(...clean);
    const span = maxVal - minVal;
    coords = clean.map((val, idx) => {
      const x = padX + (idx / (pointsCount - 1)) * innerW;
      const y = span < 1e-6 ? height / 2 : padY + (1 - (val - minVal) / span) * innerH;
      return {
        x: Number(x.toFixed(1)),
        y: Number(y.toFixed(1)),
      };
    });
  } else {
    coords = [
      { x: padX, y: height / 2 },
      { x: width - padX, y: height / 2 },
    ];
  }

  const polylinePoints = coords.map((p) => `${p.x},${p.y}`).join(' ');
  const lastPoint = coords[coords.length - 1];
  const areaPath = `M ${coords[0].x},${height - 1} ${coords
    .map((p) => `L ${p.x},${p.y}`)
    .join(' ')} L ${lastPoint.x},${height - 1} Z`;

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={ariaLabel}
      data-testid={testId}
      data-trend={trendInfo.trend}
      data-points={pointsCount}
      className="shrink-0 overflow-visible"
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={strokeColor} stopOpacity={0.28} />
          <stop offset="100%" stopColor={strokeColor} stopOpacity={0.02} />
        </linearGradient>
      </defs>
      <path d={areaPath} fill={`url(#${gradientId})`} />
      <polyline
        fill="none"
        stroke={strokeColor}
        strokeWidth={1.55}
        strokeLinecap="round"
        strokeLinejoin="round"
        points={polylinePoints}
      />
      <circle cx={lastPoint.x} cy={lastPoint.y} r={2.1} fill={strokeColor} />
    </svg>
  );
}
