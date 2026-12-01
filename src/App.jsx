import React, { useCallback, useEffect, useRef, useState } from 'react';
import { RefreshCw, Sun, Moon, Landmark, AlertCircle } from 'lucide-react';
import IndexCardsGrid from './components/IndexCardsGrid.jsx';
import IndexOverviewPanel from './components/IndexOverviewPanel.jsx';
import StockTable from './components/StockTable.jsx';
import StockDetailDrawer from './components/StockDetailDrawer.jsx';

export default function App() {
  const [theme, setTheme] = useState('dark');
  const [unitMode, setUnitMode] = useState('native'); // 'native' (GBp pence) | 'GBP' (£)
  const [indices, setIndices] = useState([]);
  const [indicesLoading, setIndicesLoading] = useState(true);
  const [selectedIndexId, setSelectedIndexId] = useState('FTSE100');
  const [constituentData, setConstituentData] = useState(null);
  const [constituentsLoading, setConstituentsLoading] = useState(true);
  const [selectedSector, setSelectedSector] = useState('ALL');
  const [selectedStock, setSelectedStock] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [error, setError] = useState(null);

  // Client-side cache by indexId so switching back and forth is instantaneous
  const cacheRef = useRef(new Map());

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  const loadIndices = useCallback(async (forceRefresh = false) => {
    setIndicesLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/indices${forceRefresh ? '?refresh=1' : ''}`);
      if (!res.ok) throw new Error(`Failed to fetch UK indices (HTTP ${res.status})`);
      const json = await res.json();
      setIndices(json.indices || []);
      setLastUpdated(json.updatedAt || new Date().toISOString());
    } catch (err) {
      setError(err.message || 'Unable to load UK stock market indices');
    } finally {
      setIndicesLoading(false);
    }
  }, []);

  const loadConstituents = useCallback(async (indexId, forceRefresh = false) => {
    if (!forceRefresh && cacheRef.current.has(indexId)) {
      setConstituentData(cacheRef.current.get(indexId));
      setConstituentsLoading(false);
      return;
    }

    setConstituentsLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ index: indexId });
      if (forceRefresh) params.set('refresh', '1');
      const res = await fetch(`/api/constituents?${params}`);
      if (!res.ok) throw new Error(`Failed to load ${indexId} constituents (HTTP ${res.status})`);
      const json = await res.json();
      cacheRef.current.set(indexId, json);
      setConstituentData(json);
      setLastUpdated(json.updatedAt || new Date().toISOString());
    } catch (err) {
      setError(err.message || 'Unable to load constituent stocks');
    } finally {
      setConstituentsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadIndices(false);
  }, [loadIndices]);

  useEffect(() => {
    setSelectedSector('ALL');
    loadConstituents(selectedIndexId, false);
  }, [selectedIndexId, loadConstituents]);

  async function handleRefreshAll() {
    setRefreshing(true);
    cacheRef.current.clear();
    try {
      await fetch('/api/cache-clear', { method: 'POST' }).catch(() => {});
      await Promise.all([loadIndices(true), loadConstituents(selectedIndexId, true)]);
    } finally {
      setRefreshing(false);
    }
  }

  function handleSelectStockBySymbol(symbol) {
    const match = constituentData?.stocks?.find((s) => s.symbol === symbol);
    if (match) setSelectedStock(match);
  }

  const activeIndexMeta =
    indices.find((i) => i.id === selectedIndexId) || constituentData?.index || null;

  const marketState = activeIndexMeta?.marketState || 'CLOSED';
  const isMarketOpen = marketState === 'REGULAR';

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <div className="brand-mark">
              <Landmark size={20} />
            </div>
            <div>
              <h1>UK Stock Market Terminal</h1>
              <span className="brand-sub">London Stock Exchange · Indices, Market Cap &amp; 3-Month Prices</span>
            </div>
          </div>

          <div className="topbar-actions">
            <div className={`market-pill ${isMarketOpen ? 'open' : 'closed'}`}>
              <span className="status-dot" />
              <span>LSE {isMarketOpen ? 'Live' : 'Closed / Delayed'}</span>
            </div>

            {lastUpdated && (
              <span className="updated-label mono muted">
                Updated {new Date(lastUpdated).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
              </span>
            )}

            <button
              type="button"
              className="action-btn"
              onClick={handleRefreshAll}
              disabled={refreshing}
              title="Refresh live quotes & 3-month histories"
            >
              <RefreshCw size={15} className={refreshing ? 'spin' : ''} />
              <span>{refreshing ? 'Refreshing...' : 'Refresh'}</span>
            </button>

            <button
              type="button"
              className="icon-btn"
              onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
              title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
              aria-label="Toggle colour theme"
            >
              {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
            </button>
          </div>
        </div>
      </header>

      <main className="main-container">
        {error && (
          <div className="error-banner" role="alert">
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        <IndexCardsGrid
          indices={indices}
          selectedIndexId={selectedIndexId}
          onSelectIndex={setSelectedIndexId}
          loading={indicesLoading}
        />

        <IndexOverviewPanel
          data={constituentData}
          loading={constituentsLoading}
          selectedSector={selectedSector}
          onSelectSector={setSelectedSector}
          onSelectStockBySymbol={handleSelectStockBySymbol}
        />

        <StockTable
          indexMeta={activeIndexMeta}
          stocks={constituentData?.stocks || []}
          sectorBreakdown={constituentData?.sectorBreakdown || []}
          selectedSector={selectedSector}
          onSelectSector={setSelectedSector}
          unitMode={unitMode}
          onToggleUnitMode={setUnitMode}
          onSelectStock={setSelectedStock}
          selectedStockSymbol={selectedStock?.symbol || null}
          loading={constituentsLoading}
        />
      </main>

      <footer className="app-footer">
        <div className="footer-inner">
          <span>
            UK Stock Market Terminal — Live LSE quotes, market capitalisations &amp; 3-month daily histories via Yahoo Finance.
          </span>
          <span className="muted">
            Share prices on LSE are natively quoted in British pence (GBp); toggle GBP (£) in the toolbar anytime.
          </span>
        </div>
      </footer>

      {selectedStock && (
        <StockDetailDrawer
          stock={selectedStock}
          parentIndex={activeIndexMeta}
          unitMode={unitMode}
          onClose={() => setSelectedStock(null)}
        />
      )}
    </div>
  );
}
