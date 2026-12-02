import React, { useMemo, useState } from 'react';
import { Layers, ChevronDown, ChevronUp } from 'lucide-react';
import ChangeBadge from './ChangeBadge.jsx';
import InfoTooltip from './InfoTooltip.jsx';
import { PERIODS } from '../lib/market-data.js';
import { formatMarketCap } from '../utils/format.js';

export default function SectorSummarySection({
  indexName,
  periodId,
  sectorData,
  selectedSector,
  onSelectSector,
  onJumpToGroupView,
  loading
}) {
  const [sortBy, setSortBy] = useState('performance'); // 'performance' | 'size'
  const [expandedAll, setExpandedAll] = useState(false);

  const periodObj = PERIODS.find((p) => p.id === periodId) || PERIODS[2];
  const sectors = sectorData?.sectors || [];

  const sortedSectors = useMemo(() => {
    const copy = [...sectors];
    if (sortBy === 'size') {
      return copy.sort((a, b) => (b.marketCap ?? 0) - (a.marketCap ?? 0));
    }
    return copy.sort((a, b) => (b.periodChangePct ?? -999) - (a.periodChangePct ?? -999));
  }, [sectors, sortBy]);

  if (loading && sectors.length === 0) {
    return (
      <section className="surface-card skeleton-block" style={{ minHeight: 210 }} />
    );
  }

  if (sectors.length <= 1) {
    // e.g. single-sector index like NIFTY Bank where all companies are Banking
    return null;
  }

  const DEFAULT_VISIBLE = 8;
  const displayed = expandedAll ? sortedSectors : sortedSectors.slice(0, DEFAULT_VISIBLE);
  const { bestSector, worstSector, risingSectorsCount, totalSectorsCount } = sectorData;

  return (
    <section
      className="surface-card sector-summary-card"
      aria-label={`Sector performance in ${indexName}`}
    >
      <div className="sector-summary-header">
        <div className="min-w-0">
          <div className="section-title-row">
            <h2>Sector performance</h2>
            <InfoTooltip
              label={`${periodObj.label} summary`}
              explanation={`Each sector’s return is weighted by company size over ${periodObj.plainLabel}, so larger businesses influence their sector more than tiny ones.`}
              align="left"
            />
          </div>
          <p className="muted-copy">
            How industries inside <strong>{indexName}</strong> moved over{' '}
            <strong>{periodObj.plainLabel}</strong>. Tap a sector to filter companies, or{' '}
            <button type="button" className="text-link-btn" onClick={onJumpToGroupView}>
              group all shares by sector below
            </button>
            .
          </p>
        </div>

        <div className="period-toggle" role="group" aria-label="Sort sectors">
          <button
            type="button"
            className={`period-btn ${sortBy === 'performance' ? 'active' : ''}`}
            onClick={() => setSortBy('performance')}
          >
            By return ({periodObj.shortTag})
          </button>
          <button
            type="button"
            className={`period-btn ${sortBy === 'size' ? 'active' : ''}`}
            onClick={() => setSortBy('size')}
          >
            By size
          </button>
        </div>
      </div>

      {/* Quick Plain-English Sector Highlights */}
      <div className="sector-highlights-strip">
        <div className="sector-kpi-pill">
          <Layers size={15} className="shrink-0" aria-hidden="true" />
          <span>
            <strong className="mono">{risingSectorsCount}</strong> of{' '}
            <strong className="mono">{totalSectorsCount}</strong> sectors up
          </span>
        </div>

        {bestSector && (
          <button
            type="button"
            className="sector-kpi-pill clickable"
            onClick={() =>
              onSelectSector(selectedSector === bestSector.sector ? 'ALL' : bestSector.sector)
            }
          >
            <span className="muted-copy">Leading:</span>
            <strong className="truncate">{bestSector.sector}</strong>
            <ChangeBadge value={bestSector.periodChangePct} size="sm" />
          </button>
        )}

        {worstSector && (
          <button
            type="button"
            className="sector-kpi-pill clickable"
            onClick={() =>
              onSelectSector(selectedSector === worstSector.sector ? 'ALL' : worstSector.sector)
            }
          >
            <span className="muted-copy">Lagging:</span>
            <strong className="truncate">{worstSector.sector}</strong>
            <ChangeBadge value={worstSector.periodChangePct} size="sm" />
          </button>
        )}

        {selectedSector !== 'ALL' && (
          <button
            type="button"
            className="text-link-btn"
            onClick={() => onSelectSector('ALL')}
          >
            Clear sector filter
          </button>
        )}
      </div>

      {/* Sector Performance Grid */}
      <div className="sector-perf-grid">
        {displayed.map((sec) => {
          const isSelected = selectedSector === sec.sector;
          const totalMoved = sec.risingPeriod + sec.fallingPeriod;
          const upShare = totalMoved > 0 ? Math.round((sec.risingPeriod / totalMoved) * 100) : 50;

          return (
            <button
              key={sec.sector}
              type="button"
              className={`sector-perf-tile ${isSelected ? 'active' : ''}`}
              onClick={() => onSelectSector(isSelected ? 'ALL' : sec.sector)}
            >
              <div className="sector-perf-top">
                <div className="min-w-0">
                  <div className="sector-perf-name truncate" title={sec.sector}>
                    {sec.sector}
                  </div>
                  <div className="sector-perf-sub">
                    {sec.count} {sec.count === 1 ? 'company' : 'companies'} ·{' '}
                    <span className="mono">
                      {formatMarketCap(sec.marketCap, sec.marketCapCurrency)}
                    </span>{' '}
                    <span className="mono">({sec.weightPct.toFixed(1)}%)</span>
                  </div>
                </div>
                <ChangeBadge value={sec.periodChangePct} size="sm" pill />
              </div>

              <div
                className="sector-mini-breadth"
                title={`${sec.risingPeriod} up, ${sec.fallingPeriod} down over ${periodObj.plainLabel}`}
              >
                <div className="sector-mini-gain" style={{ width: `${upShare}%` }} />
              </div>

              <div className="sector-perf-foot">
                <span className="mono">
                  <span className="gain-text">{sec.risingPeriod} up</span> ·{' '}
                  <span className="loss-text">{sec.fallingPeriod} down</span>
                </span>
                {sec.todayChangePct != null && (
                  <span className="sector-today-inline">
                    Today:{' '}
                    <ChangeBadge value={sec.todayChangePct} size="sm" />
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {sortedSectors.length > DEFAULT_VISIBLE && (
        <div className="sector-expand-row">
          <button
            type="button"
            className="secondary-pill-btn"
            onClick={() => setExpandedAll((v) => !v)}
          >
            <span>
              {expandedAll
                ? 'Show fewer sectors'
                : `Show all ${sortedSectors.length} sectors`}
            </span>
            {expandedAll ? (
              <ChevronUp size={15} className="shrink-0" />
            ) : (
              <ChevronDown size={15} className="shrink-0" />
            )}
          </button>
        </div>
      )}
    </section>
  );
}
