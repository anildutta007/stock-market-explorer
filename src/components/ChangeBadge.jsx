import React from 'react';
import { ArrowUpRight, ArrowDownRight, Minus } from 'lucide-react';
import { formatPercent } from '../utils/format.js';

export default function ChangeBadge({ value, size = 'md', pill = false, className = '' }) {
  if (value == null || !Number.isFinite(value)) {
    return (
      <span className={`change-indicator neutral ${size} ${pill ? 'is-pill' : ''} ${className}`}>
        <Minus size={size === 'sm' ? 12 : 14} className="shrink-0" aria-hidden="true" />
        <span className="mono">—</span>
      </span>
    );
  }

  const isGain = value >= 0;
  const Icon = isGain ? ArrowUpRight : ArrowDownRight;
  const iconSize = size === 'sm' ? 13 : size === 'lg' ? 18 : 15;

  return (
    <span
      className={`change-indicator ${isGain ? 'is-gain' : 'is-loss'} ${size} ${
        pill ? 'is-pill' : ''
      } ${className}`}
    >
      <Icon size={iconSize} className="shrink-0" aria-hidden="true" />
      <span className="mono">{formatPercent(value, true)}</span>
    </span>
  );
}
