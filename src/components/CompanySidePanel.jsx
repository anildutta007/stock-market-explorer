import React, { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid
} from 'recharts';
import {
  X,
  Star,
  Download,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Clock
} from 'lucide-react';
import ChangeBadge from './ChangeBadge.jsx';
import InfoTooltip from './InfoTooltip.jsx';
import { fetchStockThreeMonthHistory } from '../lib/market-data.js';
import {
  formatSharePrice,
  formatMarketCap,
  formatVolume,
  formatFullDate,
  formatShortDate,
  formatMarketTime,
  formatExampleInvestment,
  downloadStockCsv
} from '../utils/format.js';

function StockTooltip({ active, payload, label, currency }) {
  if (!active || !payload?.length) return null;
  const pt = payload[0].payload;
  const gbp = currency === 'GBp' ? ` (£${(pt.close / 100).toFixed(2)})` : '';
  return (
    <div className="chart-tooltip">
      <div className="chart-tooltip-date">{formatFullDate(label)}</div>
      <div className="chart-tooltip-val mono">
        {formatSharePrice(pt.close, currency, 'native')}
        <span className="tooltip-gbp">{gbp}</span>
      </div>
    </div>
  );
}

export default function CompanySidePanel({
  company,
  indexName,
  isFollowed,
  onToggleFollow,
  onClose
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [detail, setDetail] = useState(null);
  const [showDailyTable, setShowDailyTable] = useState(false);

  useEffect(() => {
    if (!company?.symbol) return;
    let cancelled = false;
    setShowDailyTable(false);

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const json = await fetchStockThreeMonthHistory(company.symbol);
        if (!cancelled) setDetail(json);
      } catch (err) {
        if (!cancelled) setError(err.message || 'Could not load 3-month chart');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [company?.symbol]);

  useEffect(() => {
    function onKey(e) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  if (!company) return null;

  const history = detail?.history;
  const quote = detail?.quote || company;
  const series = history?.series || company.spark || [];
  const stats = history?.stats || {};
  const region = company.region || 'UK';
  const timeZone =
    company.timezone ||
    (region === 'US' ? 'America/New_York' : region === 'IN' ? 'Asia/Kolkata' : 'Europe/London');
  const currency = history?.currency || company.currency || 'GBp';
  const mcapCurrency =
    company.marketCapCurrency || (region === 'US' ? 'USD' : region === 'IN' ? 'INR' : 'GBP');

  const currentPrice = quote?.price ?? company.price;
  const currentPriceGBP =
    quote?.priceGBP ??
    company.priceGBP ??
    (currentPrice != null && currency === 'GBp' ? currentPrice / 100 : currentPrice);

  const changeToday = quote?.changePercent ?? company.changePercent;
  const change3m = stats.periodChangePct ?? company.threeMonthChangePct;
  const isGain3m = (change3m ?? 0) >= 0;
  const chartColor = isGain3m ? 'var(--gain)' : 'var(--loss)';

  const mcapVal =
    region === 'UK'
      ? quote?.marketCapGBP ?? company.marketCap
      : quote?.marketCap ?? company.marketCap;
  const volume = quote?.volume ?? company.volume ?? stats.avgVolume;
  const quoteTimeStr = formatMarketTime(
    quote?.regularMarketTime ?? company.regularMarketTime,
    timeZone
  );
  const delayMins = quote?.exchangeDataDelayedBy ?? company.exchangeDataDelayedBy ?? 15;
  const isQuoteOpen = (quote?.marketState ?? company.marketState) === 'REGULAR';

  const example = formatExampleInvestment(change3m, region);
  const w52Low = quote?.fiftyTwoWeekLow ?? company.fiftyTwoWeekLow;
  const w52High = quote?.fiftyTwoWeekHigh ?? company.fiftyTwoWeekHigh;

  function formatYAxisTick(v) {
    if (currency === 'GBp') return `${Math.round(v)}p`;
    if (currency === 'USD') return `$${Math.round(v)}`;
    if (currency === 'INR') return `₹${Math.round(v).toLocaleString('en-IN')}`;
    return v.toFixed(1);
  }

  return (
    <div
      className="sheet-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`${company.name} details`}
    >
      <aside className="sheet-panel" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="sheet-header">
          <div className="min-w-0">
            <div className="sheet-kicker truncate">
              <span className="mono strong">{company.epic}</span>
              <span className="dot-sep" aria-hidden="true">·</span>
              <span>{company.sector}</span>
            </div>
            <h2 className="sheet-title">{company.name}</h2>
          </div>
          <button
            type="button"
            className="round-icon-btn"
            onClick={onClose}
            aria-label="Close company panel"
          >
            <X size={18} className="shrink-0" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="sheet-body">
          {/* Price Hero */}
          <div className="sheet-price-block">
            <div className="sheet-price mono">
              {formatSharePrice(currentPrice, currency, 'native')}
            </div>
            <div className="sheet-today-row">
              <ChangeBadge value={changeToday} size="md" pill />
              <span className="muted-copy">today</span>
            </div>
            {quoteTimeStr && (
              <div className="sheet-timestamp">
                <Clock size={13} className="shrink-0" aria-hidden="true" />
                <span>
                  {isQuoteOpen
                    ? delayMins > 0
                      ? `Price as of ${quoteTimeStr} · ${delayMins} min delayed`
                      : `Live price as of ${quoteTimeStr}`
                    : `Last close · ${quoteTimeStr}`}
                </span>
              </div>
            )}
          </div>

          {/* 3-Month Chart Card */}
          <div className="sheet-chart-card">
            <div className="sheet-chart-head">
              <div>
                <div className="sheet-section-label">Last 3 months</div>
                {series.length > 1 && (
                  <div className="muted-copy small mono">
                    {formatShortDate(series[0].date)} –{' '}
                    {formatShortDate(series[series.length - 1].date)}
                  </div>
                )}
              </div>
              <ChangeBadge value={change3m} size="md" pill />
            </div>

            {error ? (
              <div className="inline-error">{error}</div>
            ) : loading && series.length < 2 ? (
              <div className="sheet-chart-loading">
                <div className="loading-spinner" />
                <span>Loading 3-month price history…</span>
              </div>
            ) : (
              <div className="sheet-chart-box">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={series} margin={{ top: 8, right: 6, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="companySheetGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={chartColor} stopOpacity={0.28} />
                        <stop offset="100%" stopColor={chartColor} stopOpacity={0.01} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 4" stroke="var(--border)" vertical={false} />
                    <XAxis
                      dataKey="date"
                      tickFormatter={formatShortDate}
                      tick={{
                        fill: 'var(--muted-foreground)',
                        fontSize: 11,
                        fontFamily: 'var(--font-mono)'
                      }}
                      axisLine={false}
                      tickLine={false}
                      minTickGap={34}
                    />
                    <YAxis
                      domain={['auto', 'auto']}
                      tickFormatter={formatYAxisTick}
                      tick={{
                        fill: 'var(--muted-foreground)',
                        fontSize: 11,
                        fontFamily: 'var(--font-mono)'
                      }}
                      axisLine={false}
                      tickLine={false}
                      width={62}
                    />
                    <Tooltip content={<StockTooltip currency={currency} />} />
                    <Area
                      type="monotone"
                      dataKey="close"
                      stroke={chartColor}
                      strokeWidth={2.3}
                      fill="url(#companySheetGrad)"
                      isAnimationActive={false}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}

            {change3m != null && example.endFormatted != null && (
              <div className="plain-english-box compact">
                <Sparkles size={15} className="shrink-0 plain-box-icon" aria-hidden="true" />
                <p>
                  <span className="mono strong">{example.startFormatted}</span> put into{' '}
                  <strong>{company.name}</strong> 3 months ago would now be worth about{' '}
                  <strong className="mono">{example.endFormatted}</strong>.
                </p>
              </div>
            )}
          </div>

          {/* 4 Fact Tiles */}
          <div className="fact-tiles-grid">
            <div className="fact-tile">
              <div className="fact-label">
                <InfoTooltip
                  label="3-month change"
                  explanation="How much the share price has risen or fallen over the last 3 months."
                  align="left"
                />
              </div>
              <div className="fact-value">
                <ChangeBadge value={change3m} size="md" />
              </div>
              <div className="fact-sub mono">
                {stats.low != null && stats.high != null
                  ? `${formatSharePrice(stats.low, currency)} – ${formatSharePrice(
                      stats.high,
                      currency
                    )}`
                  : 'Last 3 months'}
              </div>
            </div>

            <div className="fact-tile">
              <div className="fact-label">
                <InfoTooltip
                  label="Size"
                  explanation="Total market value (market capitalisation) — the combined value of all shares in this company."
                  align="right"
                />
              </div>
              <div className="fact-value mono">{formatMarketCap(mcapVal, mcapCurrency)}</div>
              <div className="fact-sub">
                {company.weightPct != null
                  ? `${company.weightPct.toFixed(2)}% of ${indexName}`
                  : 'Market value'}
              </div>
            </div>

            {currency === 'GBp' ? (
              <div className="fact-tile">
                <div className="fact-label">
                  <InfoTooltip
                    label="Price in £"
                    explanation="UK shares are usually quoted in pence (p). Divide by 100 to get pounds (£)."
                    align="left"
                  />
                </div>
                <div className="fact-value mono">
                  {currentPriceGBP != null
                    ? `£${currentPriceGBP.toLocaleString('en-GB', {
                        minimumFractionDigits: currentPriceGBP < 1 ? 3 : 2,
                        maximumFractionDigits: currentPriceGBP < 1 ? 3 : 2
                      })}`
                    : '—'}
                </div>
                <div className="fact-sub">Per single share</div>
              </div>
            ) : (
              <div className="fact-tile">
                <div className="fact-label">
                  <InfoTooltip
                    label="1-year range"
                    explanation="The lowest and highest price this share has traded at over the past 52 weeks."
                    align="left"
                  />
                </div>
                <div className="fact-value mono" style={{ fontSize: '0.96rem' }}>
                  {w52Low != null && w52High != null
                    ? `${formatSharePrice(w52Low, currency)} – ${formatSharePrice(w52High, currency)}`
                    : '—'}
                </div>
                <div className="fact-sub">52-week low to high</div>
              </div>
            )}

            <div className="fact-tile">
              <div className="fact-label">
                <InfoTooltip
                  label="Shares traded"
                  explanation="How many individual shares bought and sold during the latest trading day."
                  align="right"
                />
              </div>
              <div className="fact-value mono">{formatVolume(volume)}</div>
              <div className="fact-sub">
                {stats.avgVolume
                  ? `Avg ${formatVolume(stats.avgVolume)} / day`
                  : 'Latest session'}
              </div>
            </div>
          </div>

          {/* Optional expandable daily 3-month price table + CSV */}
          {history?.series?.length > 0 && (
            <div className="daily-prices-accordion">
              <div className="accordion-bar">
                <button
                  type="button"
                  className="accordion-toggle"
                  onClick={() => setShowDailyTable((v) => !v)}
                >
                  <span>Daily prices ({history.series.length} trading days)</span>
                  {showDailyTable ? (
                    <ChevronUp size={16} className="shrink-0" />
                  ) : (
                    <ChevronDown size={16} className="shrink-0" />
                  )}
                </button>
                <button
                  type="button"
                  className="text-link-btn inline-icon-link"
                  onClick={() => downloadStockCsv(company, history)}
                >
                  <Download size={14} className="shrink-0" />
                  CSV
                </button>
              </div>

              {showDailyTable && (
                <div className="daily-table-scroll">
                  <table className="daily-table mono">
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th className="num">Close</th>
                        <th className="num">High / Low</th>
                        <th className="num">Shares</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[...history.series].reverse().map((row) => (
                        <tr key={row.date}>
                          <td>{formatFullDate(row.date)}</td>
                          <td className="num strong">
                            {formatSharePrice(row.close, currency, 'native')}
                          </td>
                          <td className="num muted-copy">
                            {formatSharePrice(row.high, currency, 'native')} /{' '}
                            {formatSharePrice(row.low, currency, 'native')}
                          </td>
                          <td className="num muted-copy">{formatVolume(row.volume)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Sticky Full-Width Follow Button */}
        <div className="sheet-footer">
          <button
            type="button"
            className={`follow-cta-btn ${isFollowed ? 'is-following' : ''}`}
            onClick={() => onToggleFollow(company.symbol)}
          >
            <Star
              size={18}
              className="shrink-0"
              fill={isFollowed ? 'currentColor' : 'none'}
            />
            <span>{isFollowed ? 'Following this company' : 'Follow this company'}</span>
          </button>
        </div>
      </aside>
    </div>
  );
}
