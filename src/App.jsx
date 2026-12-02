import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Landmark,
  HelpCircle,
  RefreshCw,
  Moon,
  Sun,
  AlertCircle
} from 'lucide-react';
import IndexTabs from './components/IndexTabs.jsx';
import IndexSummarySection from './components/IndexSummarySection.jsx';
import CompaniesSection from './components/CompaniesSection.jsx';
import CompanySidePanel from './components/CompanySidePanel.jsx';
import WhatIsIndexModal from './components/WhatIsIndexModal.jsx';
import {
  fetchUkIndices,
  fetchIndexConstituents,
  clearServerCache,
  loadFollowing,
  saveFollowing,
  PERIODS
} from './lib/market-data.js';
import { formatMarketTime } from './utils/format.js';

const VALID_INDICES = new Set(['FTSE100', 'FTSE250', 'FTSE350', 'FTSESMALL', 'FTSEALL', 'FTSEAIM']);
const VALID_PERIODS = new Set(PERIODS.map((p) => p.id));
const VALID_FILTERS = new Set(['biggest', 'rising', 'falling', 'following']);

function readInitialUrlState() {
  if (typeof window === 'undefined') {
    return { indexId: 'FTSE100', periodId: '3m', filter: 'biggest' };
  }
  const params = new URLSearchParams(window.location.search);
  const rawIdx = (params.get('index') || '').toUpperCase();
  const rawPeriod = (params.get('period') || '').toLowerCase();
  const rawFilter = (params.get('filter') || '').toLowerCase();

  return {
    indexId: VALID_INDICES.has(rawIdx) ? rawIdx : 'FTSE100',
    periodId: VALID_PERIODS.has(rawPeriod) ? rawPeriod : '3m',
    filter: VALID_FILTERS.has(rawFilter) ? rawFilter : 'biggest'
  };
}

export default function App() {
  const initial = useMemo(() => readInitialUrlState(), []);

  const [darkMode, setDarkMode] = useState(false);
  const [showGuide, setShowGuide] = useState(false);

  const [indices, setIndices] = useState([]);
  const [indicesLoading, setIndicesLoading] = useState(true);

  const [selectedIndexId, setSelectedIndexId] = useState(initial.indexId);
  const [periodId, setPeriodId] = useState(initial.periodId);
  const [activeFilter, setActiveFilter] = useState(initial.filter);
  const [selectedSector, setSelectedSector] = useState('ALL');

  const [constituentData, setConstituentData] = useState(null);
  const [constituentsLoading, setConstituentsLoading] = useState(true);

  const [followingList, setFollowingList] = useState(() => loadFollowing());
  const [selectedCompany, setSelectedCompany] = useState(null);

  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const cacheRef = useRef(new Map());

  const followingSet = useMemo(() => new Set(followingList), [followingList]);

  // Apply .dark class to <html> cleanly (default is warm paper light mode)
  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  // Keep URL query params in sync so views can be shared
  useEffect(() => {
    const params = new URLSearchParams();
    params.set('index', selectedIndexId);
    params.set('period', periodId);
    params.set('filter', activeFilter);
    const nextUrl = `${window.location.pathname}?${params.toString()}`;
    window.history.replaceState(null, '', nextUrl);
  }, [selectedIndexId, periodId, activeFilter]);

  const loadIndices = useCallback(async (forceRefresh = false) => {
    setIndicesLoading(true);
    setError(null);
    try {
      const json = await fetchUkIndices({ forceRefresh });
      setIndices(json.indices || []);
    } catch (err) {
      setError(err.message || 'Unable to load UK market indices right now.');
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
      const json = await fetchIndexConstituents(indexId, { forceRefresh });
      cacheRef.current.set(indexId, json);
      setConstituentData(json);
    } catch (err) {
      setError(err.message || 'Unable to load companies for this index right now.');
    } finally {
      setConstituentsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadIndices(false);
  }, [loadIndices]);

  useEffect(() => {
    loadConstituents(selectedIndexId, false);
  }, [selectedIndexId, loadConstituents]);

  function handleSelectIndex(nextIndexId) {
    if (nextIndexId === selectedIndexId) return;
    setSelectedIndexId(nextIndexId);
    setActiveFilter('biggest'); // Section 6: Selecting resets list filter to "Biggest"
    setSelectedSector('ALL');
  }

  function handleToggleFollow(symbol) {
    setFollowingList((prev) => {
      const exists = prev.includes(symbol);
      const next = exists ? prev.filter((s) => s !== symbol) : [...prev, symbol];
      saveFollowing(next);
      return next;
    });
  }

  async function handleRefresh() {
    setRefreshing(true);
    cacheRef.current.clear();
    try {
      await clearServerCache();
      await Promise.all([loadIndices(true), loadConstituents(selectedIndexId, true)]);
    } finally {
      setRefreshing(false);
    }
  }

  const activeIndexMeta =
    indices.find((i) => i.id === selectedIndexId) || constituentData?.index || null;
  const activeIndexName = activeIndexMeta?.name || 'FTSE 100';
  const isMarketOpen = activeIndexMeta?.marketState === 'REGULAR';
  const delayMins = activeIndexMeta?.exchangeDataDelayedBy ?? 15;
  const indexQuoteTime = formatMarketTime(activeIndexMeta?.regularMarketTime);
  const statusLabel = isMarketOpen
    ? `Market open · ${delayMins} min delayed`
    : 'Market closed · delayed';
  const statusTooltip = indexQuoteTime
    ? `${activeIndexName} quote as of ${indexQuoteTime} (${delayMins} min LSE exchange delay)`
    : `London Stock Exchange quotes are ${delayMins} min delayed`;

  return (
    <div className="page-shell">
      {/* Header */}
      <header className="site-header">
        <div className="site-header-inner">
          <div className="brand-lockup min-w-0">
            <span className="brand-logo" aria-hidden="true">
              <Landmark size={18} className="shrink-0" />
            </span>
            <span className="brand-name truncate">UK Markets Made Simple</span>
          </div>

          <div className="header-right">
            <button
              type="button"
              className="guide-pill-btn"
              onClick={() => setShowGuide(true)}
            >
              <HelpCircle size={15} className="shrink-0" aria-hidden="true" />
              <span className="hide-xs">What is an index?</span>
            </button>

            <div className={`status-pill ${isMarketOpen ? 'is-open' : ''}`} title={statusTooltip}>
              <span className="status-dot" aria-hidden="true" />
              <span>{statusLabel}</span>
            </div>

            <button
              type="button"
              className="round-icon-btn"
              onClick={handleRefresh}
              disabled={refreshing}
              title="Refresh latest prices"
              aria-label="Refresh latest prices"
            >
              <RefreshCw size={16} className={`shrink-0 ${refreshing ? 'spin' : ''}`} />
            </button>

            <button
              type="button"
              className="round-icon-btn"
              onClick={() => setDarkMode((d) => !d)}
              title={darkMode ? 'Switch to warm light theme' : 'Switch to dark theme'}
              aria-label="Toggle colour theme"
            >
              {darkMode ? (
                <Sun size={16} className="shrink-0" />
              ) : (
                <Moon size={16} className="shrink-0" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="page-main">
        {/* Hero Title + Index Tabs */}
        <section className="hero-section">
          <h1>How is the UK market doing?</h1>
          <p className="hero-subtitle">
            London Stock Exchange indices and shares, explained in plain English. Pick an index
            below to see the companies inside it.
          </p>

          <IndexTabs
            indices={indices}
            selectedIndexId={selectedIndexId}
            onSelectIndex={handleSelectIndex}
            loading={indicesLoading}
          />
        </section>

        {error && (
          <div className="error-alert" role="alert">
            <AlertCircle size={18} className="shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Index Panel (2/3) + Daily Highlights (1/3) */}
        <IndexSummarySection
          indexMeta={activeIndexMeta}
          constituentData={constituentData}
          periodId={periodId}
          onSelectPeriod={setPeriodId}
          onSelectCompany={setSelectedCompany}
          loading={constituentsLoading}
        />

        {/* Companies List */}
        <CompaniesSection
          indexName={activeIndexName}
          stocks={constituentData?.stocks || []}
          sectorBreakdown={constituentData?.sectorBreakdown || []}
          activeFilter={activeFilter}
          onChangeFilter={setActiveFilter}
          selectedSector={selectedSector}
          onSelectSector={setSelectedSector}
          followingSet={followingSet}
          onToggleFollow={handleToggleFollow}
          onSelectCompany={setSelectedCompany}
          selectedSymbol={selectedCompany?.symbol || null}
          loading={constituentsLoading}
        />
      </main>

      {/* Footer Disclaimer */}
      <footer className="site-footer">
        <div className="site-footer-inner">
          <p>
            London Stock Exchange market data (15 min delayed during trading hours) provided via
            Yahoo Finance for general information only — <strong>not financial advice</strong>. Share
            values can go down as well as up.
          </p>
        </div>
      </footer>

      {/* Side Sheet for Company Details */}
      {selectedCompany && (
        <CompanySidePanel
          company={selectedCompany}
          indexName={activeIndexName}
          isFollowed={followingSet.has(selectedCompany.symbol)}
          onToggleFollow={handleToggleFollow}
          onClose={() => setSelectedCompany(null)}
        />
      )}

      {/* First-Time Visitor Explainer Modal */}
      {showGuide && <WhatIsIndexModal onClose={() => setShowGuide(false)} />}
    </div>
  );
}
