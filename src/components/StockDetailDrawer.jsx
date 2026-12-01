import React, { useEffect, useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceLine
} from 'recharts';
import {
  X,
  Download,
  GitCompare,
  BarChart3,
  Table2,
  TrendingUp,
  TrendingDown,
  Building2
} from 'lucide-react';
import {
  formatMarketCap,
  formatExactMarketCap,
  formatSharePrice,
  convertPriceForUnit,
  formatPercent,
  formatVolume,
  formatShortDate,
  formatFullDate,
  formatNumber,
  downloadStockCsv
} from '../utils/format.js';

const RANGES = [
  { id: '1mo', label: '1M' },
  { id: '3mo', label: '3M' },
  { id: '6mo', label: '6M' },
  { id: '1y', label: '1Y' }
];

function PriceTooltip({ active, payload, label, currency, unitMode, compareMode, stockLabel, indexLabel }) {
  if (!active || !payload?.length) return null;
  const pt = payload[0].payload;

  if (compareMode) {
    return (
      <div className="chart-tooltip">
        <div className="tooltip-date">{formatFullDate(label)}</div>
        <div className="tooltip-row">
          <span style={{ color: '#38bdf8' }}>{stockLabel}</span>
          <strong className="mono">{formatPercent(pt.stockPct)}</strong>
        </div>
        {pt.indexPct != null && (
          <div className="tooltip-row">
            <span style={{ color: '#a78bfa' }}>{indexLabel}</span>
            <strong className="mono">{formatPercent(pt.indexPct)}</strong>
          </div>
        )}
        <div className="tooltip-row muted">
          <span>Share Close</span>
          <span className="mono">{formatSharePrice(pt.rawClose, currency, unitMode)}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="chart-tooltip">
      <div className="tooltip-date">{formatFullDate(label)}</div>
      <div className="tooltip-row">
        <span>Close</span>
        <strong className="mono">{formatSharePrice(pt.rawClose, currency, unitMode)}</strong>
      </div>
      <div className="tooltip-row">
        <span>Open</span>
        <span className="mono">{formatSharePrice(pt.rawOpen, currency, unitMode)}</span>
      </div>
      <div className="tooltip-row">
        <span>High / Low</span>
        <span className="mono">
          {formatSharePrice(pt.rawHigh, currency, unitMode)} / {formatSharePrice(pt.rawLow, currency, unitMode)}
        </span>
      </div>
      <div className="tooltip-row">
        <span>Volume</span>
        <span className="mono">{formatVolume(pt.volume)}</span>
      </div>
    </div>
  );
}

export default function StockDetailDrawer({
  stock,
  parentIndex,
  unitMode,
  onClose
}) {
  const [range, setRange] = useState('3mo');
  const [compareMode, setCompareMode] = useState(false);
  const [activeTab, setActiveTab] = useState('chart'); // 'chart' | 'table'
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [detail, setDetail] = useState(null);

  useEffect(() => {
    if (!stock?.symbol) return;
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams({ range });
        if (parentIndex?.symbol) params.set('compare', parentIndex.symbol);
        const res = await fetch(`/api/stocks/${encodeURIComponent(stock.symbol)}/history?${params}`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = await res.json();
        if (!cancelled) setDetail(json);
      } catch (err) {
        if (!cancelled) setError(err.message || 'Failed to load price history');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [stock?.symbol, range, parentIndex?.symbol]);

  useEffect(() => {
    function onKey(e) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const history = detail?.history;
  const quote = detail?.quote || stock;
  const compareHistory = detail?.compare;
  const currency = history?.currency || stock?.currency || 'GBp';

  const chartSeries = useMemo(() => {
    const raw = history?.series || [];
    if (raw.length === 0) return [];
    const baseStock = raw[0].close || 1;

    const compareByDate = new Map();
    const cmpRaw = compareHistory?.series || [];
    const baseIdx = cmpRaw.length > 0 ? cmpRaw[0].close || 1 : null;
    for (const p of cmpRaw) {
      compareByDate.set(p.date, ((p.close - baseIdx) / baseIdx) * 100);
    }

    return raw.map((p, i) => {
      const prevClose = i > 0 ? raw[i - 1].close : p.open;
      const dayPct = prevClose > 0 ? ((p.close - prevClose) / prevClose) * 100 : 0;
      return {
        date: p.date,
        rawOpen: p.open,
        rawHigh: p.high,
        rawLow: p.low,
        rawClose: p.close,
        close: convertPriceForUnit(p.close, currency, unitMode),
        open: convertPriceForUnit(p.open, currency, unitMode),
        high: convertPriceForUnit(p.high, currency, unitMode),
        low: convertPriceForUnit(p.low, currency, unitMode),
        volume: p.volume,
        dayPct,
        stockPct: ((p.close - baseStock) / baseStock) * 100,
        indexPct: compareByDate.has(p.date) ? compareByDate.get(p.date) : null
      };
    });
  }, [history, compareHistory, currency, unitMode]);

  if (!stock) return null;

  const stats = history?.stats || {};
  const periodUp = (stats.periodChangePct ?? stock.threeMonthChangePct ?? 0) >= 0;
  const dayUp = (quote?.changePercent ?? stock.changePercent ?? 0) >= 0;
  const strokeColor = periodUp ? '#10b981' : '#f43f5e';

  const w52Low = quote?.fiftyTwoWeekLow ?? stock.fiftyTwoWeekLow;
  const w52High = quote?.fiftyTwoWeekHigh ?? stock.fiftyTwoWeekHigh;
  const curPrice = quote?.price ?? stock.price;
  const w52Pos =
    w52Low != null && w52High != null && w52High > w52Low && curPrice != null
      ? Math.max(0, Math.min(100, ((curPrice - w52Low) / (w52High - w52Low)) * 100))
      : null;

  const mcapGBP = quote?.marketCapGBP ?? stock.marketCapGBP;

  return (
    <div className="drawer-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <aside className="drawer-panel" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="drawer-header">
          <div className="drawer-title-block">
            <div className="drawer-badges">
              <span className="ticker-badge mono">{stock.epic}</span>
              <span className="symbol-badge mono muted">{stock.symbol}</span>
              {stock.subIndex && <span className="tier-badge">{stock.subIndex}</span>}
            </div>
            <h2>{stock.name}</h2>
            <p className="drawer-sector">{stock.sector}</p>
          </div>
          <button
            type="button"
            className="icon-close-btn"
            onClick={onClose}
            aria-label="Close stock details"
          >
            <X size={20} />
          </button>
        </div>

        {/* Hero Price & Market Cap Strip */}
        <div className="drawer-hero">
          <div className="hero-price-col">
            <span className="hero-label">Live Share Price</span>
            <div className="hero-price-row">
              <span className="hero-price mono">
                {formatSharePrice(curPrice, currency, unitMode, quote?.priceGBP)}
              </span>
              {currency === 'GBp' && unitMode === 'native' && curPrice != null && (
                <span className="hero-alt-price mono muted">(£{(curPrice / 100).toFixed(2)})</span>
              )}
            </div>
            <div className={`hero-day mono ${dayUp ? 'up' : 'down'}`}>
              {dayUp ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
              <span>{formatPercent(quote?.changePercent ?? stock.changePercent)} today</span>
            </div>
          </div>

          <div className="hero-mcap-col">
            <span className="hero-label">
              <Building2 size={13} /> Market Capitalisation
            </span>
            <div className="hero-mcap mono" title={formatExactMarketCap(mcapGBP)}>
              {formatMarketCap(mcapGBP)}
            </div>
            <div className="hero-mcap-sub muted">
              {stock.weightPct != null
                ? `${stock.weightPct.toFixed(2)}% of ${parentIndex?.name || 'index'}`
                : formatExactMarketCap(mcapGBP)}
            </div>
          </div>
        </div>

        {/* Controls Bar */}
        <div className="drawer-controls">
          <div className="segmented-control">
            {RANGES.map((r) => (
              <button
                key={r.id}
                type="button"
                className={range === r.id ? 'active' : ''}
                onClick={() => setRange(r.id)}
              >
                {r.label}
              </button>
            ))}
          </div>

          <div className="drawer-control-right">
            <button
              type="button"
              className={`toggle-btn ${compareMode ? 'active' : ''}`}
              onClick={() => setCompareMode((v) => !v)}
              title={`Compare performance vs ${parentIndex?.name || 'FTSE 100'}`}
            >
              <GitCompare size={14} />
              vs {parentIndex?.shortName || 'Index'}
            </button>

            <div className="segmented-control">
              <button
                type="button"
                className={activeTab === 'chart' ? 'active' : ''}
                onClick={() => setActiveTab('chart')}
                title="Price Chart"
              >
                <BarChart3 size={14} />
              </button>
              <button
                type="button"
                className={activeTab === 'table' ? 'active' : ''}
                onClick={() => setActiveTab('table')}
                title="Daily Price Table"
              >
                <Table2 size={14} />
              </button>
            </div>

            <button
              type="button"
              className="ghost-btn-sm"
              onClick={() => downloadStockCsv(stock, history)}
              disabled={!history?.series?.length}
              title="Download CSV of daily prices"
            >
              <Download size={14} /> CSV
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="drawer-body">
          {loading ? (
            <div className="drawer-loading">
              <div className="spinner" />
              <span>Fetching {range.toUpperCase()} daily price history for {stock.symbol}...</span>
            </div>
          ) : error ? (
            <div className="error-banner">{error}</div>
          ) : activeTab === 'chart' ? (
            <>
              <div className="drawer-chart-header">
                <div>
                  <span className="muted">
                    {range === '3mo' ? 'Last 3 Months' : range.toUpperCase()} Price Performance
                    {stats.tradingDays ? ` (${stats.tradingDays} trading days)` : ''}
                  </span>
                </div>
                <span className={`pill-badge mono ${periodUp ? 'up' : 'down'}`}>
                  {formatPercent(stats.periodChangePct)}
                </span>
              </div>

              {/* Primary Price or Comparison Chart */}
              <div className="drawer-chart-box" style={{ height: 245 }}>
                {chartSeries.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    {compareMode ? (
                      <LineChart data={chartSeries} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--grid-line)" vertical={false} />
                        <XAxis
                          dataKey="date"
                          tickFormatter={formatShortDate}
                          tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
                          axisLine={false}
                          tickLine={false}
                          minTickGap={30}
                        />
                        <YAxis
                          tickFormatter={(v) => `${v > 0 ? '+' : ''}${v.toFixed(0)}%`}
                          tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
                          axisLine={false}
                          tickLine={false}
                          width={52}
                        />
                        <ReferenceLine y={0} stroke="var(--border-strong)" strokeDasharray="3 3" />
                        <Tooltip
                          content={
                            <PriceTooltip
                              currency={currency}
                              unitMode={unitMode}
                              compareMode
                              stockLabel={stock.epic}
                              indexLabel={parentIndex?.name || 'Index'}
                            />
                          }
                        />
                        <Line
                          type="monotone"
                          dataKey="stockPct"
                          stroke="#38bdf8"
                          strokeWidth={2.2}
                          dot={false}
                          isAnimationActive={false}
                        />
                        <Line
                          type="monotone"
                          dataKey="indexPct"
                          stroke="#a78bfa"
                          strokeWidth={1.8}
                          strokeDasharray="4 3"
                          dot={false}
                          connectNulls
                          isAnimationActive={false}
                        />
                      </LineChart>
                    ) : (
                      <AreaChart data={chartSeries} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                        <defs>
                          <linearGradient id="stockAreaGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor={strokeColor} stopOpacity={0.30} />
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
                          minTickGap={30}
                        />
                        <YAxis
                          domain={['auto', 'auto']}
                          tickFormatter={(v) =>
                            unitMode === 'GBP'
                              ? `£${v.toFixed(v < 5 ? 2 : 1)}`
                              : currency === 'GBp'
                              ? `${Math.round(v)}p`
                              : v.toFixed(1)
                          }
                          tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
                          axisLine={false}
                          tickLine={false}
                          width={58}
                        />
                        {chartSeries[0]?.close != null && (
                          <ReferenceLine
                            y={chartSeries[0].close}
                            stroke="var(--border-strong)"
                            strokeDasharray="3 3"
                          />
                        )}
                        <Tooltip
                          content={
                            <PriceTooltip
                              currency={currency}
                              unitMode={unitMode}
                              compareMode={false}
                            />
                          }
                        />
                        <Area
                          type="monotone"
                          dataKey="close"
                          stroke={strokeColor}
                          strokeWidth={2.2}
                          fill="url(#stockAreaGrad)"
                          isAnimationActive={false}
                        />
                      </AreaChart>
                    )}
                  </ResponsiveContainer>
                ) : (
                  <div className="empty-state">No price history available</div>
                )}
              </div>

              {/* Volume Subplot */}
              {chartSeries.length > 0 && (
                <div className="volume-chart-wrap">
                  <div className="volume-label muted">Daily Volume</div>
                  <div style={{ height: 64 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartSeries} margin={{ top: 2, right: 12, left: 58, bottom: 0 }}>
                        <Bar
                          dataKey="volume"
                          fill="var(--accent-soft)"
                          radius={[2, 2, 0, 0]}
                          isAnimationActive={false}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )}

              {/* Period & Fundamental Metrics */}
              <div className="metrics-section">
                <h4>
                  {range === '3mo' ? '3-Month' : range.toUpperCase()} Price Statistics &amp; Fundamentals
                </h4>
                <div className="metrics-grid">
                  <div className="metric-box">
                    <span className="metric-label">Period Start</span>
                    <strong className="mono">
                      {formatSharePrice(stats.startPrice, currency, unitMode)}
                    </strong>
                    <span className="metric-sub muted">
                      {chartSeries[0] ? formatFullDate(chartSeries[0].date) : '—'}
                    </span>
                  </div>
                  <div className="metric-box">
                    <span className="metric-label">Period High</span>
                    <strong className="mono up">
                      {formatSharePrice(stats.high, currency, unitMode)}
                    </strong>
                    <span className="metric-sub muted">{formatFullDate(stats.highDate)}</span>
                  </div>
                  <div className="metric-box">
                    <span className="metric-label">Period Low</span>
                    <strong className="mono down">
                      {formatSharePrice(stats.low, currency, unitMode)}
                    </strong>
                    <span className="metric-sub muted">{formatFullDate(stats.lowDate)}</span>
                  </div>
                  <div className="metric-box">
                    <span className="metric-label">Avg Daily Volume</span>
                    <strong className="mono">{formatVolume(stats.avgVolume)}</strong>
                    <span className="metric-sub muted">{stats.tradingDays || 0} sessions</span>
                  </div>
                  <div className="metric-box">
                    <span className="metric-label">Annualised Volatility</span>
                    <strong className="mono">
                      {stats.volatilityAnnualized != null
                        ? `${stats.volatilityAnnualized.toFixed(1)}%`
                        : '—'}
                    </strong>
                    <span className="metric-sub muted">Daily close std-dev</span>
                  </div>
                  <div className="metric-box">
                    <span className="metric-label">Trailing P/E</span>
                    <strong className="mono">
                      {quote?.trailingPE != null ? `${formatNumber(quote.trailingPE, 1)}x` : '—'}
                    </strong>
                    <span className="metric-sub muted">Valuation multiple</span>
                  </div>
                  <div className="metric-box">
                    <span className="metric-label">Dividend Yield</span>
                    <strong className="mono">
                      {quote?.dividendYieldPct != null
                        ? `${quote.dividendYieldPct.toFixed(2)}%`
                        : '—'}
                    </strong>
                    <span className="metric-sub muted">Trailing 12M yield</span>
                  </div>
                  <div className="metric-box">
                    <span className="metric-label">Exact Market Cap</span>
                    <strong className="mono">{formatMarketCap(mcapGBP)}</strong>
                    <span className="metric-sub muted mono">
                      {mcapGBP ? `£${Math.round(mcapGBP / 1e6).toLocaleString('en-GB')}M` : '—'}
                    </span>
                  </div>
                </div>

                {w52Pos != null && (
                  <div className="range52-box">
                    <div className="range52-top">
                      <span className="muted">52-Week Range</span>
                      <span className="mono">
                        {formatSharePrice(w52Low, currency, unitMode)} —{' '}
                        {formatSharePrice(w52High, currency, unitMode)}
                      </span>
                    </div>
                    <div className="range52-track">
                      <div className="range52-fill" style={{ width: `${w52Pos}%` }} />
                      <div className="range52-dot" style={{ left: `${w52Pos}%` }} />
                    </div>
                  </div>
                )}
              </div>
            </>
          ) : (
            /* Daily OHLCV Price History Table */
            <div className="history-table-wrap">
              <table className="history-table mono">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th className="num">Open</th>
                    <th className="num">High</th>
                    <th className="num">Low</th>
                    <th className="num">Close</th>
                    <th className="num">Day %</th>
                    <th className="num">Volume</th>
                  </tr>
                </thead>
                <tbody>
                  {[...chartSeries].reverse().map((row) => (
                    <tr key={row.date}>
                      <td>{formatFullDate(row.date)}</td>
                      <td className="num">{formatSharePrice(row.rawOpen, currency, unitMode)}</td>
                      <td className="num">{formatSharePrice(row.rawHigh, currency, unitMode)}</td>
                      <td className="num">{formatSharePrice(row.rawLow, currency, unitMode)}</td>
                      <td className="num strong">
                        {formatSharePrice(row.rawClose, currency, unitMode)}
                      </td>
                      <td className={`num ${row.dayPct >= 0 ? 'up' : 'down'}`}>
                        {formatPercent(row.dayPct)}
                      </td>
                      <td className="num muted">{formatVolume(row.volume)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
