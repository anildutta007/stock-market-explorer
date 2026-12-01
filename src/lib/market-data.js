export const INDEX_BLURBS = {
  FTSE100:
    'The 100 biggest companies listed in London — household names in banking, energy, healthcare, and retail.',
  FTSE250:
    'The next 250 largest London-listed businesses — often seen as the best barometer of the everyday UK economy.',
  FTSE350:
    'The FTSE 100 and FTSE 250 combined — tracking the 350 largest companies on the London Stock Exchange.',
  FTSESMALL:
    'Smaller established companies on the London Main Market, ranked just below the FTSE 350.',
  FTSEALL:
    'Almost the entire London Main Market combined — covering roughly 98% of UK stock market value.',
  FTSEAIM:
    'Younger, faster-growing businesses listed on London’s Alternative Investment Market (AIM).'
};

export const PERIODS = [
  { id: '1w', label: '1 week', plainLabel: 'the last week', tradingDays: 5 },
  { id: '1m', label: '1 month', plainLabel: 'the last month', tradingDays: 21 },
  { id: '3m', label: '3 months', plainLabel: 'the last 3 months', tradingDays: 90 }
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

export async function fetchUkIndices({ forceRefresh = false } = {}) {
  const res = await fetch(`/api/indices${forceRefresh ? '?refresh=1' : ''}`);
  if (!res.ok) {
    throw new Error(`Could not load UK market indices (HTTP ${res.status})`);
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
