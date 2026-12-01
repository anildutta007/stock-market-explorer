import React, { useId } from 'react';

export default function Sparkline({
  points = [],
  width = 116,
  height = 34,
  positive = null,
  strokeWidth = 1.75
}) {
  const gradId = useId().replace(/:/g, '');

  if (!points || points.length < 2) {
    return (
      <div
        className="sparkline-empty"
        style={{ width, height }}
        aria-label="No 3-month data"
      >
        <span>—</span>
      </div>
    );
  }

  const values = points.map((p) => (typeof p === 'number' ? p : p.close));
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const padY = 3;
  const usableH = height - padY * 2;
  const stepX = width / (values.length - 1);

  const isUp = positive != null ? positive : values[values.length - 1] >= values[0];
  const color = isUp ? 'var(--up)' : 'var(--down)';

  const coords = values.map((v, i) => {
    const x = i * stepX;
    const y = padY + (1 - (v - min) / span) * usableH;
    return [x, y];
  });

  const linePath = coords
    .map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`)
    .join(' ');

  const areaPath = `${linePath} L${width.toFixed(1)},${height.toFixed(1)} L0,${height.toFixed(1)} Z`;
  const startY = coords[0][1];
  const [lastX, lastY] = coords[coords.length - 1];

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className="sparkline-svg"
      role="img"
      aria-label={`3-month price sparkline (${isUp ? 'up' : 'down'})`}
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.28" />
          <stop offset="100%" stopColor={color} stopOpacity="0.0" />
        </linearGradient>
      </defs>
      <line
        x1="0"
        x2={width}
        y1={startY}
        y2={startY}
        stroke="var(--border-strong)"
        strokeWidth="0.75"
        strokeDasharray="2 2"
      />
      <path d={areaPath} fill={`url(#${gradId})`} />
      <path
        d={linePath}
        fill="none"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx={lastX} cy={lastY} r="2.2" fill={color} />
    </svg>
  );
}
