import React, { useMemo } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid
} from 'recharts';
import { Sparkles, ArrowUpRight, ArrowDownRight, ChevronRight } from 'lucide-react';
import ChangeBadge from './ChangeBadge.jsx';
import InfoTooltip from './InfoTooltip.jsx';
import { INDEX_BLURBS, PERIODS, sliceSeriesForPeriod } from '../lib/market-data.js';
import {
  formatIndexLevel,
  formatFullDate,
  formatShortDate,
  formatSharePrice,
  formatMarketCap,
  formatExampleInvestment
} from '../utils/format.js';

function IndexTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const pt = payload[0].payload;
  return (
    <div className="chart-tooltip">
      <div className="chart-tooltip-date">{formatFullDate(label)}</div>
      <div className="chart-tooltip-val mono">{formatIndexLevel(pt.close)}</div>
    </div>
  );
}

function getMoodLabel(upCount, total) {
  if (!total) return 'Waiting for prices';
  const ratio = upCount / total;
  if (ratio >= 0.7) return 'Broadly upbeat';
  if (ratio >= 0.55) return 'Mostly positive';
  if (ratio >= 0.45) return 'A mixed day';
  if (ratio >= 0.3) return 'Mostly lower';
  return 'Broadly cautious';
}

export default function IndexSummarySection({
  indexMeta,
  constituentData,
  periodId,
  onSelectPeriod,
  onSelectCompany,
  loading
}) {
  const indexInfo = constituentData?.index || indexMeta;
  const stocks = constituentData?.stocks || [];
  const rawSeries = constituentData?.index?.history?.series || indexMeta?.spark || [];

  const periodData = useMemo(
    () => sliceSeriesForPeriod(rawSeries, periodId),
    [rawSeries, periodId]
  );

  const periodObj = PERIODS.find((p) => p.id === periodId) || PERIODS[2];

  const { risingCount, totalWithMove, biggestRiser, biggestFaller } = useMemo(() => {
    const withMove = stocks.filter(
      (s) => typeof s.changePercent === 'number' && Number.isFinite(s.changePercent)
    );
    const rising = withMove.filter((s) => s.changePercent > 0).length;
    let riser = null;
    let faller = null;
    for (const s of withMove) {
      if (!riser || s.changePercent > riser.changePercent) riser = s;
      if (!faller || s.changePercent < faller.changePercent) faller = s;
    }
    return {
      risingCount: rising,
      totalWithMove: withMove.length,
      biggestRiser: riser,
      biggestFaller: faller
    };
  }, [stocks]);

  if (loading && !indexInfo) {
    return (
      <section className="overview-layout">
        <div className="surface-card skeleton-block" style={{ minHeight: 360 }} />
        <div className="side-highlights">
          <div className="surface-card skeleton-block" style={{ minHeight: 112 }} />
          <div className="surface-card skeleton-block" style={{ minHeight: 112 }} />
          <div className="surface-card skeleton-block" style={{ minHeight: 112 }} />
        </div>
      </section>
    );
  }

  const indexId = indexInfo?.id || 'FTSE100';
  const region = indexInfo?.region || 'UK';
  const mcapCurrency = indexInfo?.currency || 'GBP';
  const indexName = indexInfo?.name || 'FTSE 100';
  const blurb = INDEX_BLURBS[indexId] || indexInfo?.description || '';
  const level = indexInfo?.price ?? periodData.endPrice;
  const periodChange = periodData.changePct;
  const isGain = (periodChange ?? 0) >= 0;
  const chartStroke = isGain ? 'var(--gain)' : 'var(--loss)';

  const example = formatExampleInvestment(periodChange, region);
  const totalCap = constituentData?.summary?.totalMarketCap ?? constituentData?.summary?.totalMarketCapGBP;
  const moodPct = totalWithMove > 0 ? Math.round((risingCount / totalWithMove) * 100) : 50;

  return (
    <section className="overview-layout" aria-label={`${indexName} summary`}>
      {/* Left 2/3 — Index Panel */}
      <div className="surface-card index-main-card">
        <div className="index-card-header">
          <div className="min-w-0">
            <div className="index-eyebrow">
              <span>{indexName}</span>
              {totalCap > 0 && (
                <>
                  <span className="dot-sep" aria-hidden="true">·</span>
                  <InfoTooltip
                    label={`Combined size ${formatMarketCap(totalCap, mcapCurrency)}`}
                    explanation="Total market value (market capitalisation) of all tracked companies in this index combined."
                    align="left"
                  />
                </>
              )}
            </div>
            <p className="index-blurb">{blurb}</p>
          </div>
        </div>

        <div className="index-headline-row">
          <div className="index-big-level mono">{formatIndexLevel(level)}</div>
          <div className="index-headline-change">
            <ChangeBadge value={periodChange} size="lg" pill />
            <span className="period-caption">over {periodObj.plainLabel}</span>
          </div>
        </div>

        {/* Plain-English Investment Illustration Box */}
        <div className="plain-english-box">
          <Sparkles size={16} className="shrink-0 plain-box-icon" aria-hidden="true" />
          <p>
            {periodChange != null && example.endFormatted != null ? (
              <>
                <strong>{indexName}</strong> is{' '}
                <strong className={isGain ? 'gain-text' : 'loss-text'}>
                  {isGain ? 'up' : 'down'} {Math.abs(periodChange).toFixed(2)}%
                </strong>{' '}
                over {periodObj.plainLabel}.{' '}
                <span className="mono strong">{example.startFormatted}</span> invested at the
                start would now be worth about{' '}
                <strong className="mono">{example.endFormatted}</strong>.
              </>
            ) : (
              <>Loading {periodObj.plainLabel} figures for {indexName}…</>
            )}
          </p>
        </div>

        {/* Period Toggle */}
        <div className="period-bar">
          <div className="period-toggle" role="group" aria-label="Chart timeframe">
            {PERIODS.map((p) => (
              <button
                key={p.id}
                type="button"
                className={`period-btn ${periodId === p.id ? 'active' : ''}`}
                onClick={() => onSelectPeriod(p.id)}
              >
                {p.label}
              </button>
            ))}
          </div>
          {periodData.points.length > 0 && (
            <span className="period-dates mono">
              {formatShortDate(periodData.points[0].date)} –{' '}
              {formatShortDate(periodData.points[periodData.points.length - 1].date)}
            </span>
          )}
        </div>

        {/* Area Chart */}
        <div className="index-chart-wrap">
          {periodData.points.length > 1 ? (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={periodData.points}
                margin={{ top: 10, right: 8, left: 0, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="indexSimpleGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={chartStroke} stopOpacity={0.26} />
                    <stop offset="100%" stopColor={chartStroke} stopOpacity={0.01} />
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
                  tickFormatter={(v) => v.toLocaleString('en-GB', { maximumFractionDigits: 0 })}
                  tick={{
                    fill: 'var(--muted-foreground)',
                    fontSize: 11,
                    fontFamily: 'var(--font-mono)'
                  }}
                  axisLine={false}
                  tickLine={false}
                  width={58}
                />
                <Tooltip content={<IndexTooltip />} />
                <Area
                  type="monotone"
                  dataKey="close"
                  stroke={chartStroke}
                  strokeWidth={2.4}
                  fill="url(#indexSimpleGrad)"
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="chart-empty">Loading {indexName} chart…</div>
          )}
        </div>
      </div>

      {/* Right 1/3 — Today's Mood + Biggest Riser + Biggest Faller */}
      <div className="side-highlights">
        <div className="surface-card mood-card">
          <div className="side-card-kicker">Today’s mood</div>
          <div className="mood-headline">
            {totalWithMove > 0 ? (
              <>
                <span className="mono">{risingCount}</span> of{' '}
                <span className="mono">{totalWithMove}</span> companies are up
              </>
            ) : (
              'Checking today’s moves…'
            )}
          </div>
          <div className="mood-sub">{getMoodLabel(risingCount, totalWithMove)}</div>
          <div
            className="mood-bar-track"
            role="img"
            aria-label={`${risingCount} rising out of ${totalWithMove} companies`}
          >
            <div className="mood-bar-gain" style={{ width: `${moodPct}%` }} />
          </div>
          <div className="mood-legend mono">
            <span className="gain-text">{moodPct}% rising</span>
            <span className="loss-text">{100 - moodPct}% falling</span>
          </div>
        </div>

        <button
          type="button"
          className="surface-card mover-card"
          onClick={() => biggestRiser && onSelectCompany(biggestRiser)}
          disabled={!biggestRiser}
        >
          <div className="mover-top">
            <span className="mover-badge is-gain">
              <ArrowUpRight size={14} className="shrink-0" aria-hidden="true" />
              Biggest riser today
            </span>
            <ChevronRight size={16} className="shrink-0 mover-arrow" aria-hidden="true" />
          </div>
          {biggestRiser ? (
            <div className="mover-body">
              <div className="min-w-0">
                <div className="mover-name truncate">{biggestRiser.name}</div>
                <div className="mover-meta truncate">
                  <span className="mono">{biggestRiser.epic}</span> ·{' '}
                  <span className="mono">
                    {formatSharePrice(biggestRiser.price, biggestRiser.currency, 'native')}
                  </span>
                </div>
              </div>
              <ChangeBadge value={biggestRiser.changePercent} size="md" pill />
            </div>
          ) : (
            <div className="muted-copy">Loading…</div>
          )}
        </button>

        <button
          type="button"
          className="surface-card mover-card"
          onClick={() => biggestFaller && onSelectCompany(biggestFaller)}
          disabled={!biggestFaller}
        >
          <div className="mover-top">
            <span className="mover-badge is-loss">
              <ArrowDownRight size={14} className="shrink-0" aria-hidden="true" />
              Biggest faller today
            </span>
            <ChevronRight size={16} className="shrink-0 mover-arrow" aria-hidden="true" />
          </div>
          {biggestFaller ? (
            <div className="mover-body">
              <div className="min-w-0">
                <div className="mover-name truncate">{biggestFaller.name}</div>
                <div className="mover-meta truncate">
                  <span className="mono">{biggestFaller.epic}</span> ·{' '}
                  <span className="mono">
                    {formatSharePrice(biggestFaller.price, biggestFaller.currency, 'native')}
                  </span>
                </div>
              </div>
              <ChangeBadge value={biggestFaller.changePercent} size="md" pill />
            </div>
          ) : (
            <div className="muted-copy">Loading…</div>
          )}
        </button>
      </div>
    </section>
  );
}
