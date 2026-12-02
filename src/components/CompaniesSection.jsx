import React, { useEffect, useMemo, useState } from 'react';
import {
  Search,
  Star,
  X,
  FolderKanban,
  List,
  ChevronDown,
  ChevronRight
} from 'lucide-react';
import ChangeBadge from './ChangeBadge.jsx';
import InfoTooltip from './InfoTooltip.jsx';
import Sparkline from './Sparkline.jsx';
import { PERIODS } from '../lib/market-data.js';
import { formatSharePrice, formatMarketCap } from '../utils/format.js';

const FILTERS = [
  { id: 'biggest', label: 'Biggest' },
  { id: 'rising', label: 'Rising' },
  { id: 'falling', label: 'Falling' },
  { id: 'following', label: 'Following' }
];

function CompanyRowsTable({
  stocks,
  periodObj,
  marketCapCurrency,
  followingSet,
  selectedSymbol,
  onToggleFollow,
  onSelectCompany
}) {
  return (
    <div className="company-table-wrap">
      <table className="company-table">
        <thead>
          <tr>
            <th className="col-star" aria-label="Follow" />
            <th className="col-company">Company</th>
            <th className="col-price num hide-below-md">
              <InfoTooltip
                label="Price"
                explanation="Latest share price in the exchange’s local currency (pence for UK, dollars for US, rupees for India)."
                align="right"
              />
            </th>
            <th className="col-today num">Today</th>
            <th className="col-3m num hide-below-lg">
              <InfoTooltip
                label={periodObj.label}
                explanation={`How the share price moved over ${periodObj.plainLabel}.`}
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
          {stocks.map((stock) => {
            const isFollowed = followingSet.has(stock.symbol);
            const isSelected = selectedSymbol === stock.symbol;
            const periodMove = stock.periodChangePct ?? stock.threeMonthChangePct;
            const periodUp = (periodMove ?? 0) >= 0;
            const sparkPts =
              stock.periodPoints && stock.periodPoints.length > 1
                ? stock.periodPoints
                : stock.spark;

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
                    aria-label={isFollowed ? `Unfollow ${stock.name}` : `Follow ${stock.name}`}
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
                      points={sparkPts}
                      width={74}
                      height={24}
                      positive={periodUp}
                      strokeWidth={1.65}
                    />
                    <ChangeBadge value={periodMove} size="sm" />
                  </div>
                </td>

                <td className="col-size num mono hide-below-md">
                  {formatMarketCap(
                    stock.marketCap ?? stock.marketCapGBP,
                    stock.marketCapCurrency || marketCapCurrency
                  )}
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
  );
}

export default function CompaniesSection({
  indexName,
  periodId = '3m',
  marketCapCurrency = 'GBP',
  stocks = [],
  sectorGroups = [],
  groupBySector,
  onChangeGroupBySector,
  activeFilter,
  onChangeFilter,
  selectedSector,
  onSelectSector,
  followingSet,
  onToggleFollow,
  onSelectCompany,
  selectedSymbol,
  loading,
  sectionRef
}) {
  const [search, setSearch] = useState('');
  const [openSectors, setOpenSectors] = useState(() => new Set());

  const periodObj = PERIODS.find((p) => p.id === periodId) || PERIODS[2];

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
      list = [...list].sort((a, b) => (b.marketCap ?? b.marketCapGBP ?? -1) - (a.marketCap ?? a.marketCapGBP ?? -1));
    }

    return list;
  }, [stocks, search, selectedSector, activeFilter, followingSet]);

  // Build filtered sector groups when in Grouped mode
  const filteredGroups = useMemo(() => {
    if (!groupBySector) return [];
    const visibleMap = new Map();
    for (const s of visibleStocks) {
      const sec = s.sector || 'Unclassified';
      if (!visibleMap.has(sec)) visibleMap.set(sec, []);
      visibleMap.get(sec).push(s);
    }

    const metaMap = new Map(sectorGroups.map((g) => [g.sector, g]));
    const groups = [];
    for (const [secName, list] of visibleMap.entries()) {
      const meta = metaMap.get(secName) || {
        sector: secName,
        marketCap: list.reduce((a, x) => a + (x.marketCap ?? 0), 0),
        periodChangePct: null,
        todayChangePct: null,
        weightPct: 0
      };
      groups.push({
        ...meta,
        visibleStocks: list
      });
    }

    return groups.sort((a, b) => (b.periodChangePct ?? -999) - (a.periodChangePct ?? -999));
  }, [groupBySector, visibleStocks, sectorGroups]);

  // Auto-open top 3 sectors when switching into grouped mode or changing index
  useEffect(() => {
    if (groupBySector && filteredGroups.length > 0) {
      setOpenSectors(new Set(filteredGroups.slice(0, 3).map((g) => g.sector)));
    }
  }, [groupBySector, indexName, selectedSector]);

  function toggleSectorOpen(secName) {
    setOpenSectors((prev) => {
      const next = new Set(prev);
      if (next.has(secName)) next.delete(secName);
      else next.add(secName);
      return next;
    });
  }

  function handleExpandCollapseAll() {
    if (openSectors.size >= filteredGroups.length) {
      setOpenSectors(new Set());
    } else {
      setOpenSectors(new Set(filteredGroups.map((g) => g.sector)));
    }
  }

  return (
    <section
      ref={sectionRef}
      className="surface-card companies-card"
      aria-label={`Companies in ${indexName}`}
    >
      <div className="companies-header">
        <div className="min-w-0">
          <h2>
            Companies in {indexName}{' '}
            {stocks.length > 0 && (
              <span className="count-pill mono">{visibleStocks.length}</span>
            )}
          </h2>
          <p className="muted-copy">
            Tap any company to see its 3-month price chart and plain-English facts.
          </p>
        </div>

        {/* All shares vs Grouped by sector toggle */}
        <div className="period-toggle" role="group" aria-label="List grouping">
          <button
            type="button"
            className={`period-btn inline-btn ${!groupBySector ? 'active' : ''}`}
            onClick={() => onChangeGroupBySector(false)}
          >
            <List size={14} className="shrink-0" aria-hidden="true" />
            <span>All shares</span>
          </button>
          <button
            type="button"
            className={`period-btn inline-btn ${groupBySector ? 'active' : ''}`}
            onClick={() => onChangeGroupBySector(true)}
          >
            <FolderKanban size={14} className="shrink-0" aria-hidden="true" />
            <span>Group by sector</span>
          </button>
        </div>
      </div>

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

      {/* Active Sector Banner */}
      {selectedSector !== 'ALL' && (
        <div className="active-filter-strip">
          <span>
            Filtered to sector: <strong>{selectedSector}</strong>
          </span>
          <button
            type="button"
            className="text-link-btn"
            onClick={() => onSelectSector('ALL')}
          >
            Show all sectors
          </button>
        </div>
      )}

      {/* Content */}
      {loading ? (
        <div className="list-loading">
          <div className="loading-spinner" />
          <p>Loading prices and sector performance for {indexName}…</p>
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
      ) : groupBySector ? (
        <div className="sector-groups-stack">
          <div className="sector-groups-bar">
            <span className="muted-copy">
              Grouped into <strong>{filteredGroups.length}</strong>{' '}
              {filteredGroups.length === 1 ? 'sector' : 'sectors'}, ordered by{' '}
              {periodObj.label} performance
            </span>
            {filteredGroups.length > 1 && (
              <button
                type="button"
                className="text-link-btn"
                onClick={handleExpandCollapseAll}
              >
                {openSectors.size >= filteredGroups.length ? 'Collapse all' : 'Expand all'}
              </button>
            )}
          </div>

          {filteredGroups.map((group) => {
            const isOpen = openSectors.has(group.sector) || Boolean(search.trim());
            return (
              <div key={group.sector} className="sector-group-box">
                <button
                  type="button"
                  className={`sector-group-header ${isOpen ? 'open' : ''}`}
                  onClick={() => toggleSectorOpen(group.sector)}
                  aria-expanded={isOpen}
                >
                  <div className="sector-group-left min-w-0">
                    {isOpen ? (
                      <ChevronDown size={18} className="shrink-0" />
                    ) : (
                      <ChevronRight size={18} className="shrink-0" />
                    )}
                    <div className="min-w-0">
                      <div className="sector-group-title truncate">{group.sector}</div>
                      <div className="sector-group-meta">
                        <span>
                          {group.visibleStocks.length}{' '}
                          {group.visibleStocks.length === 1 ? 'company' : 'companies'}
                        </span>
                        <span className="dot-sep">·</span>
                        <span className="mono">
                          {formatMarketCap(group.marketCap, marketCapCurrency)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="sector-group-stats">
                    <div className="sector-stat-col hide-xs">
                      <span className="sector-stat-label">Today</span>
                      <ChangeBadge value={group.todayChangePct} size="sm" />
                    </div>
                    <div className="sector-stat-col">
                      <span className="sector-stat-label">{periodObj.shortTag}</span>
                      <ChangeBadge value={group.periodChangePct} size="sm" pill />
                    </div>
                  </div>
                </button>

                {isOpen && (
                  <div className="sector-group-body">
                    <CompanyRowsTable
                      stocks={group.visibleStocks}
                      periodObj={periodObj}
                      marketCapCurrency={marketCapCurrency}
                      followingSet={followingSet}
                      selectedSymbol={selectedSymbol}
                      onToggleFollow={onToggleFollow}
                      onSelectCompany={onSelectCompany}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <CompanyRowsTable
          stocks={visibleStocks}
          periodObj={periodObj}
          marketCapCurrency={marketCapCurrency}
          followingSet={followingSet}
          selectedSymbol={selectedSymbol}
          onToggleFollow={onToggleFollow}
          onSelectCompany={onSelectCompany}
        />
      )}
    </section>
  );
}
