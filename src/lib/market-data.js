export const REGIONS = [
  {
    id: 'UK',
    label: 'UK',
    fullName: 'UK Markets',
    subtitle: 'London Stock Exchange (FTSE)',
    defaultIndexId: 'FTSE100',
    currency: 'GBP',
    timezone: 'Europe/London'
  },
  {
    id: 'US',
    label: 'US',
    fullName: 'US Markets',
    subtitle: 'Wall Street — NYSE & Nasdaq',
    defaultIndexId: 'SP500',
    currency: 'USD',
    timezone: 'America/New_York'
  },
  {
    id: 'IN',
    label: 'India',
    fullName: 'Indian Markets',
    subtitle: 'Mumbai — NSE & BSE',
    defaultIndexId: 'NIFTY50',
    currency: 'INR',
    timezone: 'Asia/Kolkata'
  }
];

export const INDEX_BLURBS = {
  // UK
  FTSE100:
    'The 100 biggest companies listed in London — household names in banking, energy, healthcare, and retail.',
  FTSE250:
    'The next 250 largest London-listed businesses — often seen as the clearest barometer of the everyday UK economy.',
  FTSE350:
    'The FTSE 100 and FTSE 250 combined — tracking the 350 largest companies on the London Stock Exchange.',
  FTSESMALL:
    'Smaller established companies on the London Main Market, ranked just below the FTSE 350.',
  FTSEALL:
    'Almost the entire London Main Market combined — covering roughly 98% of UK stock market value.',
  FTSEAIM:
    'Younger, faster-growing businesses listed on London’s Alternative Investment Market (AIM).',
  // US
  SP500:
    'America’s flagship benchmark — tracking 500 of the largest publicly traded corporations across the US economy.',
  NASDAQ100:
    'The 100 largest non-financial companies on the Nasdaq — led by global technology, cloud, and AI giants.',
  DOW30:
    'The Dow Jones Industrial Average — 30 iconic, industry-leading American blue-chip companies.',
  // India
  NIFTY50:
    'India’s flagship stock index — tracking the 50 largest and most actively traded companies on the National Stock Exchange.',
  SENSEX:
    'Asia’s oldest stock benchmark — 30 well-established corporate leaders listed on the Bombay Stock Exchange.',
  NIFTYNEXT50:
    'The 51st to 100th largest companies on India’s NSE — emerging giants contending for the NIFTY 50.',
  NIFTY100:
    'Combines the NIFTY 50 and NIFTY Next 50 — capturing the top 100 large-cap businesses across India.',
  NIFTYBANK:
    'Tracks the 12 largest and most liquid private and public-sector banks in India.'
};

export const PERIODS = [
  { id: '1w', label: '1 week', shortTag: '1W', plainLabel: 'the last week', tradingDays: 5 },
  { id: '1m', label: '1 month', shortTag: '1M', plainLabel: 'the last month', tradingDays: 21 },
  { id: '3m', label: '3 months', shortTag: '3M', plainLabel: 'the last 3 months', tradingDays: 90 }
];

const FOLLOWING_KEY = 'uk_markets_made_simple_following_v1';

export function loadFollowing() {
  try {
    const raw = localStorage.getItem(FOLLOWING_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function saveFollowing(symbols) {
  try {
    localStorage.setItem(FOLLOWING_KEY, JSON.stringify([...new Set(symbols)]));
  } catch {
    // ignore storage quota / private mode issues
  }
}

export function sliceSeriesForPeriod(series = [], periodId = '3m') {
  if (!Array.isArray(series) || series.length === 0) {
    return { points: [], changePct: null, startPrice: null, endPrice: null };
  }
  const period = PERIODS.find((p) => p.id === periodId) || PERIODS[2];
  const points =
    periodId === '3m' || series.length <= period.tradingDays + 1
      ? series
      : series.slice(-(period.tradingDays + 1));

  const startPrice = points[0]?.close ?? null;
  const endPrice = points[points.length - 1]?.close ?? null;
  const changePct =
    startPrice != null && startPrice > 0 && endPrice != null
      ? ((endPrice - startPrice) / startPrice) * 100
      : null;

  return { points, changePct, startPrice, endPrice };
}

/**
 * Enriches stocks with their exact return over `periodId` (`1w`, `1m`, `3m`)
 * and builds a full sector-by-sector performance summary for that period.
 */
export function computeSectorPerformance(stocks = [], periodId = '3m', marketCapCurrency = 'GBP') {
  let totalIndexCap = 0;

  const enrichedStocks = stocks.map((stock) => {
    const sliced = sliceSeriesForPeriod(stock.spark, periodId);
    const periodChangePct =
      sliced.changePct != null
        ? sliced.changePct
        : periodId === '3m'
        ? stock.threeMonthChangePct ?? null
        : null;

    const cap =
      typeof stock.marketCap === 'number' && stock.marketCap > 0
        ? stock.marketCap
        : typeof stock.marketCapGBP === 'number' && stock.marketCapGBP > 0
        ? stock.marketCapGBP
        : 0;

    totalIndexCap += cap;

    return {
      ...stock,
      periodChangePct,
      periodPoints: sliced.points
    };
  });

  const sectorMap = new Map();

  for (const s of enrichedStocks) {
    const secName = s.sector || 'Unclassified';
    let group = sectorMap.get(secName);
    if (!group) {
      group = {
        sector: secName,
        count: 0,
        marketCap: 0,
        weightedPeriodSum: 0,
        periodWeightTotal: 0,
        equalPeriodSum: 0,
        equalPeriodCount: 0,
        weightedTodaySum: 0,
        todayWeightTotal: 0,
        equalTodaySum: 0,
        equalTodayCount: 0,
        risingPeriod: 0,
        fallingPeriod: 0,
        topStock: null,
        stocks: []
      };
      sectorMap.set(secName, group);
    }

    const cap = s.marketCap ?? s.marketCapGBP ?? 0;
    group.count += 1;
    if (cap > 0) group.marketCap += cap;

    if (typeof s.periodChangePct === 'number' && Number.isFinite(s.periodChangePct)) {
      group.equalPeriodSum += s.periodChangePct;
      group.equalPeriodCount += 1;
      if (cap > 0) {
        group.weightedPeriodSum += s.periodChangePct * cap;
        group.periodWeightTotal += cap;
      }
      if (s.periodChangePct >= 0) group.risingPeriod += 1;
      else group.fallingPeriod += 1;

      if (!group.topStock || s.periodChangePct > group.topStock.periodChangePct) {
        group.topStock = s;
      }
    }

    if (typeof s.changePercent === 'number' && Number.isFinite(s.changePercent)) {
      group.equalTodaySum += s.changePercent;
      group.equalTodayCount += 1;
      if (cap > 0) {
        group.weightedTodaySum += s.changePercent * cap;
        group.todayWeightTotal += cap;
      }
    }

    group.stocks.push(s);
  }

  const sectors = [...sectorMap.values()].map((g) => {
    const periodChangePct =
      g.periodWeightTotal > 0
        ? g.weightedPeriodSum / g.periodWeightTotal
        : g.equalPeriodCount > 0
        ? g.equalPeriodSum / g.equalPeriodCount
        : null;

    const todayChangePct =
      g.todayWeightTotal > 0
        ? g.weightedTodaySum / g.todayWeightTotal
        : g.equalTodayCount > 0
        ? g.equalTodaySum / g.equalTodayCount
        : null;

    return {
      sector: g.sector,
      count: g.count,
      marketCap: g.marketCap,
      marketCapCurrency,
      weightPct: totalIndexCap > 0 ? (g.marketCap / totalIndexCap) * 100 : 0,
      periodChangePct,
      todayChangePct,
      risingPeriod: g.risingPeriod,
      fallingPeriod: g.fallingPeriod,
      topStock: g.topStock,
      stocks: g.stocks
    };
  });

  const withPerf = sectors.filter((s) => s.periodChangePct != null);
  const sortedByPerf = [...withPerf].sort((a, b) => b.periodChangePct - a.periodChangePct);
  const bestSector = sortedByPerf[0] || null;
  const worstSector = sortedByPerf.length > 1 ? sortedByPerf[sortedByPerf.length - 1] : null;
  const risingSectorsCount = withPerf.filter((s) => s.periodChangePct >= 0).length;

  return {
    enrichedStocks,
    sectors,
    bestSector,
    worstSector,
    risingSectorsCount,
    totalSectorsCount: sectors.length
  };
}

export async function fetchUkIndices({ forceRefresh = false } = {}) {
  const res = await fetch(`/api/indices${forceRefresh ? '?refresh=1' : ''}`);
  if (!res.ok) {
    throw new Error(`Could not load market indices (HTTP ${res.status})`);
  }
  return res.json();
}

export async function fetchIndexConstituents(indexId, { forceRefresh = false } = {}) {
  const params = new URLSearchParams({ index: indexId });
  if (forceRefresh) params.set('refresh', '1');
  const res = await fetch(`/api/constituents?${params}`);
  if (!res.ok) {
    throw new Error(`Could not load companies for ${indexId} (HTTP ${res.status})`);
  }
  return res.json();
}

export async function fetchStockThreeMonthHistory(symbol, { compareSymbol = null } = {}) {
  const params = new URLSearchParams({ symbol, range: '3mo' });
  if (compareSymbol) params.set('compare', compareSymbol);
  const res = await fetch(`/api/stock-history?${params}`);
  if (!res.ok) {
    throw new Error(`Could not load 3-month chart for ${symbol} (HTTP ${res.status})`);
  }
  return res.json();
}

export async function clearServerCache() {
  await fetch('/api/cache-clear', { method: 'POST' }).catch(() => {});
}
