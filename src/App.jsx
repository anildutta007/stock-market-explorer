import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Landmark,
  HelpCircle,
  RefreshCw,
  Moon,
  Sun,
  AlertCircle,
  Globe2
} from 'lucide-react';
import IndexTabs from './components/IndexTabs.jsx';
import IndexSummarySection from './components/IndexSummarySection.jsx';
import SectorSummarySection from './components/SectorSummarySection.jsx';
import CompaniesSection from './components/CompaniesSection.jsx';
import CompanySidePanel from './components/CompanySidePanel.jsx';
import WhatIsIndexModal from './components/WhatIsIndexModal.jsx';
import {
  REGIONS,
  fetchUkIndices,
  fetchIndexConstituents,
  clearServerCache,
  loadFollowing,
  saveFollowing,
  computeSectorPerformance,
  PERIODS
} from './lib/market-data.js';
import { formatMarketTime } from './utils/format.js';

const INDEX_TO_REGION = {
  FTSE100: 'UK',
  FTSE250: 'UK',
  FTSE350: 'UK',
  FTSESMALL: 'UK',
  FTSEALL: 'UK',
  FTSEAIM: 'UK',
  SP500: 'US',
  NASDAQ100: 'US',
  DOW30: 'US',
  NIFTY50: 'IN',
  SENSEX: 'IN',
  NIFTYNEXT50: 'IN',
  NIFTY100: 'IN',
  NIFTYBANK: 'IN'
};

const VALID_PERIODS = new Set(PERIODS.map((p) => p.id));
const VALID_FILTERS = new Set(['biggest', 'rising', 'falling', 'following']);

function readInitialUrlState() {
  if (typeof window === 'undefined') {
    return { region: 'UK', indexId: 'FTSE100', periodId: '3m', filter: 'biggest', grouped: false };
  }
  const params = new URLSearchParams(window.location.search);
  const rawIdx = (params.get('index') || '').toUpperCase();
  const rawRegion = (params.get('region') || '').toUpperCase();
  const rawPeriod = (params.get('period') || '').toLowerCase();
  const rawFilter = (params.get('filter') || '').toLowerCase();
  const grouped = params.get('grouped') === '1';

  const indexId = INDEX_TO_REGION[rawIdx]
    ? rawIdx
    : REGIONS.find((r) => r.id === rawRegion)?.defaultIndexId || 'FTSE100';
  const region = INDEX_TO_REGION[indexId] || 'UK';

  return {
    region,
    indexId,
    periodId: VALID_PERIODS.has(rawPeriod) ? rawPeriod : '3m',
    filter: VALID_FILTERS.has(rawFilter) ? rawFilter : 'biggest',
    grouped
  };
}

export default function App() {
  const initial = useMemo(() => readInitialUrlState(), []);

  const [darkMode, setDarkMode] = useState(false);
  const [showGuide, setShowGuide] = useState(false);

  const [indices, setIndices] = useState([]);
  const [indicesLoading, setIndicesLoading] = useState(true);

  const [selectedRegion, setSelectedRegion] = useState(initial.region);
  const [selectedIndexId, setSelectedIndexId] = useState(initial.indexId);
  const [periodId, setPeriodId] = useState(initial.periodId);
  const [activeFilter, setActiveFilter] = useState(initial.filter);
  const [selectedSector, setSelectedSector] = useState('ALL');
  const [groupBySector, setGroupBySector] = useState(initial.grouped);

  const [constituentData, setConstituentData] = useState(null);
  const [constituentsLoading, setConstituentsLoading] = useState(true);

  const [followingList, setFollowingList] = useState(() => loadFollowing());
  const [selectedCompany, setSelectedCompany] = useState(null);

  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const cacheRef = useRef(new Map());
  const companiesSectionRef = useRef(null);

  const followingSet = useMemo(() => new Set(followingList), [followingList]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  useEffect(() => {
    const params = new URLSearchParams();
    params.set('region', selectedRegion);
    params.set('index', selectedIndexId);
    params.set('period', periodId);
    params.set('filter', activeFilter);
    if (groupBySector) params.set('grouped', '1');
    const nextUrl = `${window.location.pathname}?${params.toString()}`;
    window.history.replaceState(null, '', nextUrl);
  }, [selectedRegion, selectedIndexId, periodId, activeFilter, groupBySector]);

  const loadIndices = useCallback(async (forceRefresh = false) => {
    setIndicesLoading(true);
    setError(null);
    try {
      const json = await fetchUkIndices({ forceRefresh });
      setIndices(json.indices || []);
    } catch (err) {
      setError(err.message || 'Unable to load market indices right now.');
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

  function handleSelectRegion(regionId) {
    if (regionId === selectedRegion) return;
    const regionObj = REGIONS.find((r) => r.id === regionId) || REGIONS[0];
    setSelectedRegion(regionId);
    setSelectedIndexId(regionObj.defaultIndexId);
    setActiveFilter('biggest');
    setSelectedSector('ALL');
  }

  function handleSelectIndex(nextIndexId) {
    if (nextIndexId === selectedIndexId) return;
    setSelectedIndexId(nextIndexId);
    setActiveFilter('biggest');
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

  function handleJumpToGroupView() {
    setGroupBySector(true);
    companiesSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  const regionObj = REGIONS.find((r) => r.id === selectedRegion) || REGIONS[0];
  const regionIndices = useMemo(
    () => indices.filter((i) => (i.region || 'UK') === selectedRegion),
    [indices, selectedRegion]
  );

  const activeIndexMeta =
    indices.find((i) => i.id === selectedIndexId) || constituentData?.index || null;
  const activeIndexName = activeIndexMeta?.name || 'FTSE 100';
  const activeCurrency = activeIndexMeta?.currency || regionObj.currency || 'GBP';
  const activeTimezone = activeIndexMeta?.timezone || regionObj.timezone || 'Europe/London';

  const sectorData = useMemo(
    () =>
      computeSectorPerformance(
        constituentData?.stocks || [],
        periodId,
        activeCurrency
      ),
    [constituentData?.stocks, periodId, activeCurrency]
  );

  const isMarketOpen = activeIndexMeta?.marketState === 'REGULAR';
  const delayMins = activeIndexMeta?.exchangeDataDelayedBy ?? (selectedRegion === 'US' ? 0 : 15);
  const indexQuoteTime = formatMarketTime(activeIndexMeta?.regularMarketTime, activeTimezone);
  const statusLabel = isMarketOpen
    ? delayMins > 0
      ? `Market open · ${delayMins} min delayed`
      : 'Market open · live'
    : 'Market closed · delayed';
  const statusTooltip = indexQuoteTime
    ? `${activeIndexName} quote as of ${indexQuoteTime}${
        delayMins > 0 ? ` (${delayMins} min exchange delay)` : ''
      }`
    : `${regionObj.subtitle}`;

  const heroTitle =
    selectedRegion === 'US'
      ? 'How is the US market doing?'
      : selectedRegion === 'IN'
      ? 'How is the Indian market doing?'
      : 'How is the UK market doing?';

  return (
    <div className="page-shell">
      {/* Header */}
      <header className="site-header">
        <div className="site-header-inner">
          <div className="brand-lockup min-w-0">
            <span className="brand-logo" aria-hidden="true">
              <Landmark size={18} className="shrink-0" />
            </span>
            <span className="brand-name truncate">Markets Made Simple</span>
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
        {/* Region Switcher + Hero Title + Index Tabs */}
        <section className="hero-section">
          <div className="region-switcher-row">
            <div className="region-switcher" role="tablist" aria-label="Choose market country">
              {REGIONS.map((reg) => {
                const active = reg.id === selectedRegion;
                return (
                  <button
                    key={reg.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    className={`region-pill ${active ? 'active' : ''}`}
                    onClick={() => handleSelectRegion(reg.id)}
                  >
                    <Globe2 size={14} className="shrink-0" aria-hidden="true" />
                    <span>{reg.fullName}</span>
                  </button>
                );
              })}
            </div>
            <span className="region-exchange-note">{regionObj.subtitle}</span>
          </div>

          <h1>{heroTitle}</h1>
          <p className="hero-subtitle">
            Major indices, sector performance, and every constituent share — explained in plain
            English.
          </p>

          <IndexTabs
            indices={regionIndices}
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

        {/* Sector Performance Summary over Selected Period */}
        <SectorSummarySection
          indexName={activeIndexName}
          periodId={periodId}
          sectorData={sectorData}
          selectedSector={selectedSector}
          onSelectSector={setSelectedSector}
          onJumpToGroupView={handleJumpToGroupView}
          loading={constituentsLoading}
        />

        {/* Companies List (Flat or Grouped by Sector) */}
        <CompaniesSection
          sectionRef={companiesSectionRef}
          indexName={activeIndexName}
          periodId={periodId}
          marketCapCurrency={activeCurrency}
          stocks={sectorData.enrichedStocks}
          sectorGroups={sectorData.sectors}
          groupBySector={groupBySector}
          onChangeGroupBySector={setGroupBySector}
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
            UK, US, and Indian market data provided via Yahoo Finance (up to 15 min exchange delay)
            for general information only — <strong>not financial advice</strong>. Share values can
            go down as well as up.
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
