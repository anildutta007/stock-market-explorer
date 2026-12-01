import React, { useMemo, useState } from 'react';
import {
  Search,
  Star,
  X,
  PieChart,
  ChevronDown,
  ChevronUp,
  ChevronRight
} from 'lucide-react';
import ChangeBadge from './ChangeBadge.jsx';
import InfoTooltip from './InfoTooltip.jsx';
import Sparkline from './Sparkline.jsx';
import { formatSharePrice, formatMarketCap } from '../utils/format.js';

const FILTERS = [
  { id: 'biggest', label: 'Biggest' },
  { id: 'rising', label: 'Rising' },
  { id: 'falling', label: 'Falling' },
  { id: 'following', label: 'Following' }
];

export default function CompaniesSection({
  indexName,
  stocks = [],
  sectorBreakdown = [],
  activeFilter,
  onChangeFilter,
  selectedSector,
  onSelectSector,
  followingSet,
  onToggleFollow,
  onSelectCompany,
  selectedSymbol,
  loading
}) {
  const [search, setSearch] = useState('');
  const [showSectors, setShowSectors] = useState(false);

  const followingCountInIndex = useMemo(
    () => stocks.filter((s) => followingSet.has(s.symbol)).length,
    [stocks, followingSet]
  );

  const visibleStocks = useMemo(() => {
    const q = search.trim().toLowerCase();

    let list = stocks.filter((s) => {
      if (selectedSector !== 'ALL' && s.sector !== selectedSector) return false;
      if (activeFilter === 'following' && !followingSet.has(s.symbol)) return false;
      if (activeFilter === 'rising' && !(typeof s.changePercent === 'number' && s.changePercent > 0)) {
        return false;
      }
      if (activeFilter === 'falling' && !(typeof s.changePercent === 'number' && s.changePercent < 0)) {
        return false;
      }
      if (q) {
        const hay = `${s.name} ${s.epic} ${s.symbol} ${s.sector}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (activeFilter === 'rising') {
      list = [...list].sort((a, b) => (b.changePercent ?? -999) - (a.changePercent ?? -999));
    } else if (activeFilter === 'falling') {
      list = [...list].sort((a, b) => (a.changePercent ?? 999) - (b.changePercent ?? 999));
    } else {
      // Biggest & Following default to largest market value first
      list = [...list].sort((a, b) => (b.marketCapGBP ?? -1) - (a.marketCapGBP ?? -1));
    }

    return list;
  }, [stocks, search, selectedSector, activeFilter, followingSet]);

  const topSectors = (sectorBreakdown || []).slice(0, 10);

  return (
    <section className="surface-card companies-card" aria-label={`Companies in ${indexName}`}>
      <div className="companies-header">
        <div className="min-w-0">
          <h2>Companies in {indexName}</h2>
          <p className="muted-copy">
            Tap any company to see its 3-month price chart and plain-English facts.
          </p>
        </div>

        {topSectors.length > 0 && (
          <button
            type="button"
            className={`secondary-pill-btn ${showSectors || selectedSector !== 'ALL' ? 'is-active' : ''}`}
            onClick={() => setShowSectors((v) => !v)}
          >
            <PieChart size={15} className="shrink-0" aria-hidden="true" />
            <span>
              {selectedSector !== 'ALL' ? `Sector: ${selectedSector}` : 'Browse by sector'}
            </span>
            {showSectors ? (
              <ChevronUp size={15} className="shrink-0" aria-hidden="true" />
            ) : (
              <ChevronDown size={15} className="shrink-0" aria-hidden="true" />
            )}
          </button>
        )}
      </div>

      {/* Collapsible Sector Breakdown (Section 9 improvement) */}
      {showSectors && topSectors.length > 0 && (
        <div className="sector-drawer">
          <div className="sector-drawer-head">
            <span className="muted-copy">
              Tap a sector to filter the list — bars show each sector’s share of {indexName}.
            </span>
            {selectedSector !== 'ALL' && (
              <button
                type="button"
                className="text-link-btn"
                onClick={() => onSelectSector('ALL')}
              >
                Show all sectors
              </button>
            )}
          </div>
          <div className="sector-chips-grid">
            {topSectors.map((sec) => {
              const isSelected = selectedSector === sec.sector;
              return (
                <button
                  key={sec.sector}
                  type="button"
                  className={`sector-tile ${isSelected ? 'active' : ''}`}
                  onClick={() => onSelectSector(isSelected ? 'ALL' : sec.sector)}
                >
                  <div className="sector-tile-top">
                    <span className="truncate sector-tile-name">{sec.sector}</span>
                    <span className="mono sector-tile-val">{formatMarketCap(sec.marketCapGBP)}</span>
                  </div>
                  <div className="sector-tile-bar">
                    <div
                      className="sector-tile-fill"
                      style={{ width: `${Math.min(100, Math.max(4, sec.weightPct * 2.5))}%` }}
                    />
                  </div>
                  <div className="sector-tile-meta">
                    <span>{sec.count} {sec.count === 1 ? 'company' : 'companies'}</span>
                    <span className="mono">{sec.weightPct.toFixed(1)}%</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Search + Filter Pills */}
      <div className="companies-toolbar">
        <div className="search-field">
          <Search size={16} className="shrink-0 search-field-icon" aria-hidden="true" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search company, ticker or sector…"
            aria-label="Search companies"
          />
          {search && (
            <button
              type="button"
              className="search-clear-btn"
              onClick={() => setSearch('')}
              aria-label="Clear search"
            >
              <X size={15} className="shrink-0" />
            </button>
          )}
        </div>

        <div className="filter-pills-row" role="tablist" aria-label="Filter company list">
          {FILTERS.map((f) => {
            const active = activeFilter === f.id;
            const label =
              f.id === 'following' ? `Following (${followingCountInIndex})` : f.label;
            return (
              <button
                key={f.id}
                type="button"
                role="tab"
                aria-selected={active}
                className={`filter-chip ${active ? 'active' : ''}`}
                onClick={() => onChangeFilter(f.id)}
              >
                {f.id === 'following' && (
                  <Star
                    size={13}
                    className={`shrink-0 ${followingCountInIndex > 0 ? 'star-inline-filled' : ''}`}
                    aria-hidden="true"
                  />
                )}
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Sector Pill Banner */}
      {selectedSector !== 'ALL' && (
        <div className="active-filter-strip">
          <span>
            Showing companies in <strong>{selectedSector}</strong>
          </span>
          <button
            type="button"
            className="text-link-btn"
            onClick={() => onSelectSector('ALL')}
          >
            Clear filter
          </button>
        </div>
      )}

      {/* List / Table */}
      {loading ? (
        <div className="list-loading">
          <div className="loading-spinner" />
          <p>Fetching live London Stock Exchange prices for {indexName}…</p>
        </div>
      ) : visibleStocks.length === 0 ? (
        <div className="empty-list-state">
          {activeFilter === 'following' && !search ? (
            <>
              <div className="empty-icon-wrap">
                <Star size={24} className="shrink-0" />
              </div>
              <h3>No followed companies in {indexName} yet</h3>
              <p className="muted-copy">
                Tap the star next to any company to keep track of it here. Your list is saved on
                this device.
              </p>
              <button
                type="button"
                className="primary-pill-btn"
                onClick={() => onChangeFilter('biggest')}
              >
                Browse biggest companies
              </button>
            </>
          ) : (
            <>
              <h3>No companies found</h3>
              <p className="muted-copy">
                {search
                  ? `Nothing matched “${search}”. Try another company name, ticker, or sector.`
                  : 'No companies match this filter right now.'}
              </p>
              <button
                type="button"
                className="secondary-pill-btn"
                onClick={() => {
                  setSearch('');
                  onSelectSector('ALL');
                  onChangeFilter('biggest');
                }}
              >
                Reset filters
              </button>
            </>
          )}
        </div>
      ) : (
        <div className="company-table-wrap">
          <table className="company-table">
            <thead>
              <tr>
                <th className="col-star" aria-label="Follow" />
                <th className="col-company">Company</th>
                <th className="col-price num hide-below-md">
                  <InfoTooltip
                    label="Price"
                    explanation="Latest share price on the London Stock Exchange, usually quoted in pence (p)."
                    align="right"
                  />
                </th>
                <th className="col-today num">Today</th>
                <th className="col-3m num hide-below-lg">
                  <InfoTooltip
                    label="Last 3 months"
                    explanation="How the share price moved over the last 3 months (roughly 65 trading days)."
                    align="right"
                  />
                </th>
                <th className="col-size num hide-below-md">
                  <InfoTooltip
                    label="Size"
                    explanation="Market value (market capitalisation) — what it would cost to buy every share in the company today."
                    align="right"
                  />
                </th>
                <th className="col-chev" aria-label="Open details" />
              </tr>
            </thead>
            <tbody>
              {visibleStocks.map((stock) => {
                const isFollowed = followingSet.has(stock.symbol);
                const isSelected = selectedSymbol === stock.symbol;
                const m3Up = (stock.threeMonthChangePct ?? 0) >= 0;

                return (
                  <tr
                    key={stock.symbol}
                    className={`company-row ${isSelected ? 'selected' : ''}`}
                    onClick={() => onSelectCompany(stock)}
                  >
                    <td className="col-star">
                      <button
                        type="button"
                        className={`star-btn ${isFollowed ? 'followed' : ''}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleFollow(stock.symbol);
                        }}
                        aria-label={
                          isFollowed
                            ? `Unfollow ${stock.name}`
                            : `Follow ${stock.name}`
                        }
                        aria-pressed={isFollowed}
                      >
                        <Star
                          size={17}
                          className="shrink-0"
                          fill={isFollowed ? 'currentColor' : 'none'}
                        />
                      </button>
                    </td>

                    <td className="col-company">
                      <div className="company-info min-w-0">
                        <div className="company-title truncate">{stock.name}</div>
                        <div className="company-sub truncate">
                          <span className="mono">{stock.epic}</span>
                          <span className="dot-sep" aria-hidden="true">·</span>
                          <span>{stock.sector}</span>
                        </div>
                      </div>
                    </td>

                    <td className="col-price num mono hide-below-md">
                      {formatSharePrice(stock.price, stock.currency, 'native')}
                    </td>

                    <td className="col-today num">
                      <ChangeBadge value={stock.changePercent} size="sm" pill />
                    </td>

                    <td className="col-3m num hide-below-lg">
                      <div className="cell-3m-inner">
                        <Sparkline
                          points={stock.spark}
                          width={74}
                          height={24}
                          positive={m3Up}
                          strokeWidth={1.65}
                        />
                        <ChangeBadge value={stock.threeMonthChangePct} size="sm" />
                      </div>
                    </td>

                    <td className="col-size num mono hide-below-md">
                      {formatMarketCap(stock.marketCapGBP)}
                    </td>

                    <td className="col-chev">
                      <ChevronRight size={16} className="shrink-0 row-chevron" aria-hidden="true" />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
