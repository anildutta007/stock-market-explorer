import React from 'react';
import { TrendingUp, TrendingDown, Layers } from 'lucide-react';
import Sparkline from './Sparkline.jsx';
import { formatIndexLevel, formatPercent } from '../utils/format.js';

export default function IndexCardsGrid({ indices, selectedIndexId, onSelectIndex, loading }) {
  if (loading && (!indices || indices.length === 0)) {
    return (
      <section className="indices-section" aria-label="Major UK Stock Market Indices">
        <div className="section-header">
          <div>
            <h2>Major UK Stock Market Indices</h2>
            <p className="section-sub">London Stock Exchange benchmarks — live levels &amp; 3-month trajectory</p>
          </div>
        </div>
        <div className="indices-grid">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="index-card skeleton-card">
              <div className="skeleton-line w-40" />
              <div className="skeleton-line w-60 h-lg" />
              <div className="skeleton-line w-80" />
            </div>
          ))}
        </div>
      </section>
    );
  }

  return (
    <section className="indices-section" aria-label="Major UK Stock Market Indices">
      <div className="section-header">
        <div>
          <h2>Major UK Stock Market Indices</h2>
          <p className="section-sub">
            Select any London Stock Exchange benchmark to inspect all constituents, market capitalisation &amp; 3-month prices
          </p>
        </div>
      </div>

      <div className="indices-grid">
        {indices.map((idx) => {
          const isActive = idx.id === selectedIndexId;
          const dayUp = (idx.changePercent ?? 0) >= 0;
          const m3Up = (idx.threeMonthChangePct ?? 0) >= 0;

          return (
            <button
              key={idx.id}
              type="button"
              className={`index-card ${isActive ? 'active' : ''}`}
              onClick={() => onSelectIndex(idx.id)}
              style={{ '--card-accent': idx.accent }}
            >
              <div className="index-card-top">
                <div className="index-card-title">
                  <span className="index-dot" />
                  <span className="index-name">{idx.name}</span>
                </div>
                <span className="tier-badge">{idx.tier}</span>
              </div>

              <div className="index-card-mid">
                <div className="index-price-block">
                  <div className="index-level mono">{formatIndexLevel(idx.price)}</div>
                  <div className={`index-day-change mono ${dayUp ? 'up' : 'down'}`}>
                    {dayUp ? <TrendingUp size={13} /> : <TrendingDown size={13} />}
                    <span>
                      {idx.change != null
                        ? `${idx.change >= 0 ? '+' : ''}${idx.change.toFixed(2)}`
                        : '—'}
                    </span>
                    <span className="pct-pill">({formatPercent(idx.changePercent)})</span>
                  </div>
                </div>

                <div className="index-spark-wrap">
                  <Sparkline points={idx.spark} width={96} height={36} positive={m3Up} />
                </div>
              </div>

              <div className="index-card-footer">
                <span className="constituent-pill">
                  <Layers size={12} />
                  {idx.constituentCount} stocks
                </span>
                <span className={`m3-badge mono ${m3Up ? 'up' : 'down'}`}>
                  3M: {formatPercent(idx.threeMonthChangePct)}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
