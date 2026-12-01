import React, { useMemo, useState } from 'react';
import {
  Search,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  LineChart,
  LayoutGrid,
  Table as TableIcon,
  X
} from 'lucide-react';
import Sparkline from './Sparkline.jsx';
import MarketCapMap from './MarketCapMap.jsx';
import {
  formatMarketCap,
  formatExactMarketCap,
  formatSharePrice,
  formatPercent,
  formatVolume
} from '../utils/format.js';

export default function StockTable({
  indexMeta,
  stocks = [],
  sectorBreakdown = [],
  selectedSector,
  onSelectSector,
  unitMode,
  onToggleUnitMode,
  onSelectStock,
  selectedStockSymbol,
  loading
}) {
  const [search, setSearch] = useState('');
  const [subIndexFilter, setSubIndexFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('marketCapGBP');
  const [sortDir, setSortDir] = useState('desc');
  const [viewMode, setViewMode] = useState('table'); // 'table' | 'map'

  const subIndices = useMemo(() => {
    const set = new Set(stocks.map((s) => s.subIndex).filter(Boolean));
    return [...set];
  }, [stocks]);

  const sectors = useMemo(
    () => (sectorBreakdown || []).map((s) => s.sector),
    [sectorBreakdown]
  );

  const maxMarketCap = useMemo(() => {
    let m = 0;
    for (const s of stocks) {
      if (s.marketCapGBP > m) m = s.marketCapGBP;
    }
    return m || 1;
  }, [stocks]);

  const filteredAndSorted = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = stocks.filter((s) => {
      if (selectedSector !== 'ALL' && s.sector !== selectedSector) return false;
      if (subIndexFilter !== 'ALL' && s.subIndex !== subIndexFilter) return false;
      if (q) {
        const hay = `${s.name} ${s.epic} ${s.symbol} ${s.sector}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const dir = sortDir === 'asc' ? 1 : -1;
    return [...list].sort((a, b) => {
      if (sortBy === 'name' || sortBy === 'epic' || sortBy === 'sector') {
        return (a[sortBy] || '').localeCompare(b[sortBy] || '') * dir;
      }
      const av = a[sortBy];
      const bv = b[sortBy];
      if (av == null && bv == null) return 0;
      if (av == null) return 1;
      if (bv == null) return -1;
      return (av - bv) * dir;
    });
  }, [stocks, search, selectedSector, subIndexFilter, sortBy, sortDir]);

  function handleSort(col) {
    if (sortBy === col) {
      setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortBy(col);
      setSortDir(col === 'name' || col === 'epic' || col === 'sector' ? 'asc' : 'desc');
    }
  }

  function SortIcon({ col }) {
    if (sortBy !== col) return <ArrowUpDown size={13} className="sort-icon muted" />;
    return sortDir === 'asc' ? (
      <ArrowUp size={13} className="sort-icon active" />
    ) : (
      <ArrowDown size={13} className="sort-icon active" />
    );
  }

  return (
    <section className="panel table-panel" aria-label="Index Constituent Stocks">
      <div className="table-toolbar">
        <div className="toolbar-left">
          <div>
            <h3>
              {indexMeta?.name || 'Index'} Constituents
              <span className="count-badge mono">
                {filteredAndSorted.length}
                {filteredAndSorted.length !== stocks.length ? ` / ${stocks.length}` : ''}
              </span>
            </h3>
            <p className="panel-sub">
              Click any share to inspect its interactive 3-month daily price history, OHLCV data &amp; benchmark comparison
            </p>
          </div>
        </div>

        <div className="toolbar-controls">
          <div className="search-box">
            <Search size={15} className="search-icon" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search ticker, company or sector..."
              aria-label="Search constituent stocks"
            />
            {search && (
              <button
                type="button"
                className="clear-input-btn"
                onClick={() => setSearch('')}
                aria-label="Clear search"
              >
                <X size={14} />
              </button>
            )}
          </div>

          <select
            className="filter-select"
            value={selectedSector}
            onChange={(e) => onSelectSector(e.target.value)}
            aria-label="Filter by sector"
          >
            <option value="ALL">All Sectors ({sectors.length})</option>
            {sectors.map((sec) => (
              <option key={sec} value={sec}>
                {sec}
              </option>
            ))}
          </select>

          <div className="segmented-control" role="group" aria-label="Share price currency unit">
            <button
              type="button"
              className={unitMode === 'native' ? 'active' : ''}
              onClick={() => onToggleUnitMode('native')}
              title="London Stock Exchange native quote (pence GBp)"
            >
              GBp (p)
            </button>
            <button
              type="button"
              className={unitMode === 'GBP' ? 'active' : ''}
              onClick={() => onToggleUnitMode('GBP')}
              title="Convert pence quotes to British Pounds (£)"
            >
              GBP (£)
            </button>
          </div>

          <div className="segmented-control" role="group" aria-label="View mode">
            <button
              type="button"
              className={viewMode === 'table' ? 'active' : ''}
              onClick={() => setViewMode('table')}
              title="Table View"
            >
              <TableIcon size={14} />
            </button>
            <button
              type="button"
              className={viewMode === 'map' ? 'active' : ''}
              onClick={() => setViewMode('map')}
              title="Market Cap Heatmap View"
            >
              <LayoutGrid size={14} />
            </button>
          </div>
        </div>
      </div>

      {subIndices.length > 1 && (
        <div className="subindex-pills">
          <button
            type="button"
            className={`filter-pill ${subIndexFilter === 'ALL' ? 'active' : ''}`}
            onClick={() => setSubIndexFilter('ALL')}
          >
            All ({stocks.length})
          </button>
          {subIndices.map((si) => {
            const cnt = stocks.filter((s) => s.subIndex === si).length;
            return (
              <button
                key={si}
                type="button"
                className={`filter-pill ${subIndexFilter === si ? 'active' : ''}`}
                onClick={() => setSubIndexFilter(si)}
              >
                {si} ({cnt})
              </button>
            );
          })}
        </div>
      )}

      {loading ? (
        <div className="table-loading">
          <div className="spinner" />
          <span>Loading live LSE prices, market capitalisations &amp; 3-month histories...</span>
        </div>
      ) : viewMode === 'map' ? (
        <MarketCapMap
          stocks={filteredAndSorted}
          unitMode={unitMode}
          onSelectStock={onSelectStock}
        />
      ) : (
        <div className="table-scroll">
          <table className="stocks-table">
            <thead>
              <tr>
                <th className="col-rank">#</th>
                <th className="sortable" onClick={() => handleSort('name')}>
                  <div className="th-inner">
                    Company &amp; Ticker <SortIcon col="name" />
                  </div>
                </th>
                <th className="sortable col-sector" onClick={() => handleSort('sector')}>
                  <div className="th-inner">
                    ICB Sector <SortIcon col="sector" />
                  </div>
                </th>
                <th className="sortable num" onClick={() => handleSort('priceGBP')}>
                  <div className="th-inner right">
                    Price ({unitMode === 'GBP' ? '£' : 'LSE'}) <SortIcon col="priceGBP" />
                  </div>
                </th>
                <th className="sortable num" onClick={() => handleSort('changePercent')}>
                  <div className="th-inner right">
                    1D Change <SortIcon col="changePercent" />
                  </div>
                </th>
                <th className="sortable num" onClick={() => handleSort('marketCapGBP')}>
                  <div className="th-inner right">
                    Market Cap (£) <SortIcon col="marketCapGBP" />
                  </div>
                </th>
                <th className="num col-spark">Last 3 Months</th>
                <th className="sortable num" onClick={() => handleSort('threeMonthChangePct')}>
                  <div className="th-inner right">
                    3M Return <SortIcon col="threeMonthChangePct" />
                  </div>
                </th>
                <th className="sortable num col-vol" onClick={() => handleSort('volume')}>
                  <div className="th-inner right">
                    Volume <SortIcon col="volume" />
                  </div>
                </th>
                <th className="col-action" />
              </tr>
            </thead>
            <tbody>
              {filteredAndSorted.length === 0 ? (
                <tr>
                  <td colSpan={10} className="empty-cell">
                    No constituent shares match your filter criteria.
                  </td>
                </tr>
              ) : (
                filteredAndSorted.map((stock, idx) => {
                  const isSelected = stock.symbol === selectedStockSymbol;
                  const dayUp = (stock.changePercent ?? 0) >= 0;
                  const m3Up = (stock.threeMonthChangePct ?? 0) >= 0;
                  const mcapBarPct = stock.marketCapGBP
                    ? Math.max(2, (stock.marketCapGBP / maxMarketCap) * 100)
                    : 0;

                  return (
                    <tr
                      key={stock.symbol}
                      className={`stock-row ${isSelected ? 'selected' : ''}`}
                      onClick={() => onSelectStock(stock)}
                    >
                      <td className="col-rank mono muted">{idx + 1}</td>
                      <td className="col-company">
                        <div className="company-cell">
                          <div className="company-name-row">
                            <span className="company-name">{stock.name}</span>
                            {subIndices.length > 1 && stock.subIndex && (
                              <span className="mini-tag">{stock.subIndex.replace('FTSE ', '')}</span>
                            )}
                          </div>
                          <div className="company-ticker mono">
                            <span>{stock.epic}</span>
                            <span className="dot-sep">·</span>
                            <span className="muted">{stock.symbol}</span>
                          </div>
                        </div>
                      </td>
                      <td className="col-sector">
                        <span className="sector-chip" title={stock.sector}>
                          {stock.sector}
                        </span>
                      </td>
                      <td className="num mono price-cell">
                        <div>{formatSharePrice(stock.price, stock.currency, unitMode, stock.priceGBP)}</div>
                        {unitMode === 'native' && stock.currency === 'GBp' && stock.priceGBP != null && (
                          <div className="sub-price muted">£{stock.priceGBP.toFixed(2)}</div>
                        )}
                      </td>
                      <td className={`num mono ${dayUp ? 'up' : 'down'}`}>
                        {formatPercent(stock.changePercent)}
                      </td>
                      <td
                        className="num mcap-cell"
                        title={`Exact Market Cap: ${formatExactMarketCap(stock.marketCapGBP)}${
                          stock.weightPct != null ? ` (${stock.weightPct.toFixed(2)}% of index)` : ''
                        }`}
                      >
                        <div className="mcap-top mono">
                          <strong>{formatMarketCap(stock.marketCapGBP)}</strong>
                          {stock.weightPct != null && (
                            <span className="weight-sub muted">{stock.weightPct.toFixed(2)}%</span>
                          )}
                        </div>
                        <div className="mcap-bar-track">
                          <div className="mcap-bar-fill" style={{ width: `${mcapBarPct}%` }} />
                        </div>
                      </td>
                      <td className="num col-spark">
                        <div className="spark-cell-wrap">
                          <Sparkline
                            points={stock.spark}
                            width={108}
                            height={30}
                            positive={m3Up}
                          />
                        </div>
                      </td>
                      <td className="num mono">
                        <span className={`return-pill ${m3Up ? 'up' : 'down'}`}>
                          {formatPercent(stock.threeMonthChangePct)}
                        </span>
                      </td>
                      <td className="num mono muted col-vol">{formatVolume(stock.volume)}</td>
                      <td className="col-action">
                        <button
                          type="button"
                          className="inspect-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectStock(stock);
                          }}
                          title="Open 3-month price chart"
                        >
                          <LineChart size={15} />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
