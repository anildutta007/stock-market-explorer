import React from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceLine
} from 'recharts';
import { Building2, Crown, PieChart, TrendingUp, Activity } from 'lucide-react';
import {
  formatMarketCap,
  formatIndexLevel,
  formatPercent,
  formatShortDate,
  formatFullDate
} from '../utils/format.js';

function IndexChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const pt = payload[0].payload;
  return (
    <div className="chart-tooltip">
      <div className="tooltip-date">{formatFullDate(label)}</div>
      <div className="tooltip-row">
        <span>Close</span>
        <strong className="mono">{formatIndexLevel(pt.close)}</strong>
      </div>
      <div className="tooltip-row">
        <span>High / Low</span>
        <span className="mono">
          {formatIndexLevel(pt.high)} / {formatIndexLevel(pt.low)}
        </span>
      </div>
    </div>
  );
}

export default function IndexOverviewPanel({
  data,
  loading,
  selectedSector,
  onSelectSector,
  onSelectStockBySymbol
}) {
  if (loading || !data) {
    return (
      <section className="overview-grid">
        <div className="panel skeleton-panel" style={{ minHeight: 280 }} />
        <div className="panel skeleton-panel" style={{ minHeight: 280 }} />
      </section>
    );
  }

  const { index, summary, sectorBreakdown } = data;
  const history = index.history;
  const series = history?.series || [];
  const stats = history?.stats || {};
  const isUp3m = (stats.periodChangePct ?? 0) >= 0;
  const strokeColor = isUp3m ? '#10b981' : '#f43f5e';

  const totalBreadth = (summary.gainers3m || 0) + (summary.losers3m || 0);
  const gainersPct = totalBreadth > 0 ? (summary.gainers3m / totalBreadth) * 100 : 50;

  const topSectors = (sectorBreakdown || []).slice(0, 8);

  return (
    <section className="overview-wrapper">
      {/* KPI strip */}
      <div className="kpi-strip">
        <div className="kpi-card">
          <div className="kpi-label">
            <Building2 size={14} /> Total Index Market Cap
          </div>
          <div className="kpi-value mono">{formatMarketCap(summary.totalMarketCapGBP)}</div>
          <div className="kpi-sub">
            Across {summary.constituentCount} tracked {index.name} shares
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">
            <Crown size={14} /> Largest Constituent
          </div>
          <div className="kpi-value">
            {summary.largestStock ? (
              <button
                type="button"
                className="link-btn"
                onClick={() => onSelectStockBySymbol(summary.largestStock.symbol)}
              >
                {summary.largestStock.name}
              </button>
            ) : (
              '—'
            )}
          </div>
          <div className="kpi-sub mono">
            {summary.largestStock ? formatMarketCap(summary.largestStock.marketCapGBP) : '—'}
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">
            <Activity size={14} /> Median Market Cap
          </div>
          <div className="kpi-value mono">{formatMarketCap(summary.medianMarketCapGBP)}</div>
          <div className="kpi-sub">{index.coverageNote}</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">
            <TrendingUp size={14} /> 3-Month Breadth
          </div>
          <div className="kpi-value mono">
            <span className="up">{summary.gainers3m}</span>
            <span className="muted"> / </span>
            <span className="down">{summary.losers3m}</span>
          </div>
          <div className="breadth-bar" title={`${summary.gainers3m} gainers vs ${summary.losers3m} decliners (3M)`}>
            <div className="breadth-up" style={{ width: `${gainersPct}%` }} />
          </div>
        </div>
      </div>

      {/* Chart + Sector Market Cap Distribution */}
      <div className="overview-grid">
        <div className="panel chart-panel">
          <div className="panel-header">
            <div>
              <div className="panel-title-row">
                <h3>{index.name} — Last 3 Months</h3>
                <span className={`pill-badge mono ${isUp3m ? 'up' : 'down'}`}>
                  {formatPercent(stats.periodChangePct)}
                </span>
              </div>
              <p className="panel-sub">{index.description}</p>
            </div>
            <div className="mini-stats mono">
              <div>
                <span className="muted">3M Low</span>
                <strong>{formatIndexLevel(stats.low)}</strong>
              </div>
              <div>
                <span className="muted">3M High</span>
                <strong>{formatIndexLevel(stats.high)}</strong>
              </div>
            </div>
          </div>

          <div className="chart-box" style={{ height: 220 }}>
            {series.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={series} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="idxAreaGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={strokeColor} stopOpacity={0.28} />
                      <stop offset="100%" stopColor={strokeColor} stopOpacity={0.01} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--grid-line)" vertical={false} />
                  <XAxis
                    dataKey="date"
                    tickFormatter={formatShortDate}
                    tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    minTickGap={32}
                  />
                  <YAxis
                    domain={['auto', 'auto']}
                    tickFormatter={(v) => v.toLocaleString('en-GB', { maximumFractionDigits: 0 })}
                    tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    width={58}
                  />
                  {stats.startPrice && (
                    <ReferenceLine
                      y={stats.startPrice}
                      stroke="var(--border-strong)"
                      strokeDasharray="3 3"
                    />
                  )}
                  <Tooltip content={<IndexChartTooltip />} />
                  <Area
                    type="monotone"
                    dataKey="close"
                    stroke={strokeColor}
                    strokeWidth={2}
                    fill="url(#idxAreaGrad)"
                    isAnimationActive={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="empty-state">No 3-month index series available</div>
            )}
          </div>
        </div>

        <div className="panel sector-panel">
          <div className="panel-header">
            <div>
              <div className="panel-title-row">
                <PieChart size={16} />
                <h3>Market Cap by Sector</h3>
              </div>
              <p className="panel-sub">Click a sector to filter the constituent table</p>
            </div>
            {selectedSector !== 'ALL' && (
              <button
                type="button"
                className="ghost-btn-sm"
                onClick={() => onSelectSector('ALL')}
              >
                Clear filter
              </button>
            )}
          </div>

          <div className="sector-list">
            {topSectors.map((sec) => {
              const active = selectedSector === sec.sector;
              const retUp = (sec.avgThreeMonthChangePct ?? 0) >= 0;
              return (
                <button
                  key={sec.sector}
                  type="button"
                  className={`sector-row ${active ? 'active' : ''}`}
                  onClick={() => onSelectSector(active ? 'ALL' : sec.sector)}
                >
                  <div className="sector-row-top">
                    <span className="sector-name" title={sec.sector}>
                      {sec.sector}
                      <span className="sector-count"> ({sec.count})</span>
                    </span>
                    <div className="sector-metrics mono">
                      <span>{formatMarketCap(sec.marketCapGBP)}</span>
                      <span className="muted">{sec.weightPct.toFixed(1)}%</span>
                      <span className={retUp ? 'up' : 'down'}>
                        {formatPercent(sec.avgThreeMonthChangePct)}
                      </span>
                    </div>
                  </div>
                  <div className="sector-bar-track">
                    <div
                      className="sector-bar-fill"
                      style={{ width: `${Math.min(100, Math.max(2, sec.weightPct * 2.6))}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
