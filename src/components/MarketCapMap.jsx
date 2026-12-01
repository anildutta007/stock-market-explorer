import React from 'react';
import { formatMarketCap, formatPercent, formatSharePrice } from '../utils/format.js';

function getTileColor(change3m) {
  if (change3m == null || !Number.isFinite(change3m)) return 'rgba(71, 85, 105, 0.45)';
  if (change3m >= 20) return 'rgba(5, 150, 105, 0.85)';
  if (change3m >= 10) return 'rgba(16, 185, 129, 0.68)';
  if (change3m >= 3) return 'rgba(16, 185, 129, 0.42)';
  if (change3m >= 0) return 'rgba(16, 185, 129, 0.22)';
  if (change3m > -3) return 'rgba(244, 63, 94, 0.22)';
  if (change3m > -10) return 'rgba(244, 63, 94, 0.45)';
  if (change3m > -20) return 'rgba(225, 29, 72, 0.70)';
  return 'rgba(190, 18, 60, 0.88)';
}

export default function MarketCapMap({ stocks, unitMode, onSelectStock }) {
  const validStocks = stocks.filter((s) => s.marketCapGBP > 0).slice(0, 120);

  if (validStocks.length === 0) {
    return <div className="empty-state">No stocks match your current filters.</div>;
  }

  const maxCap = Math.max(...validStocks.map((s) => s.marketCapGBP));

  return (
    <div className="mcap-map-container">
      <div className="mcap-legend">
        <span className="muted">Tile size = Market Cap (£) · Colour = 3-Month Price Return</span>
        <div className="legend-scale mono">
          <span className="swatch" style={{ background: 'rgba(190, 18, 60, 0.88)' }}>≤ -20%</span>
          <span className="swatch" style={{ background: 'rgba(244, 63, 94, 0.45)' }}>-5%</span>
          <span className="swatch" style={{ background: 'rgba(16, 185, 129, 0.22)' }}>0%</span>
          <span className="swatch" style={{ background: 'rgba(16, 185, 129, 0.55)' }}>+10%</span>
          <span className="swatch" style={{ background: 'rgba(5, 150, 105, 0.85)' }}>≥ +20%</span>
        </div>
      </div>

      <div className="mcap-grid">
        {validStocks.map((s) => {
          const ratio = Math.sqrt(s.marketCapGBP / maxCap);
          const spanCols = ratio > 0.7 ? 3 : ratio > 0.42 ? 2 : 1;
          const spanRows = ratio > 0.75 ? 2 : 1;

          return (
            <button
              key={s.symbol}
              type="button"
              className="mcap-tile"
              style={{
                background: getTileColor(s.threeMonthChangePct),
                gridColumn: `span ${spanCols}`,
                gridRow: `span ${spanRows}`
              }}
              onClick={() => onSelectStock(s)}
              title={`${s.name} (${s.epic}) — Mkt Cap: ${formatMarketCap(s.marketCapGBP)} | 3M: ${formatPercent(s.threeMonthChangePct)}`}
            >
              <div className="mcap-tile-epic mono">{s.epic}</div>
              <div className="mcap-tile-name">{s.name}</div>
              <div className="mcap-tile-meta mono">
                <span>{formatMarketCap(s.marketCapGBP)}</span>
                <span>{formatPercent(s.threeMonthChangePct)}</span>
              </div>
              {spanCols >= 2 && (
                <div className="mcap-tile-price mono">
                  {formatSharePrice(s.price, s.currency, unitMode, s.priceGBP)}
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
