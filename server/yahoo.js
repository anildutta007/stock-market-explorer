const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

class TTLCache {
  constructor(defaultTtlMs = 5 * 60 * 1000) {
    this.store = new Map();
    this.defaultTtlMs = defaultTtlMs;
  }

  get(key) {
    const entry = this.store.get(key);
    if (!entry) return undefined;
    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return undefined;
    }
    return entry.value;
  }

  set(key, value, ttlMs = this.defaultTtlMs) {
    this.store.set(key, { value, expiresAt: Date.now() + ttlMs });
  }

  clear() {
    this.store.clear();
  }
}

const quoteCache = new TTLCache(3 * 60 * 1000); // 3 min
const sparkCache = new TTLCache(15 * 60 * 1000); // 15 min
const historyCache = new TTLCache(10 * 60 * 1000); // 10 min

let authState = { cookie: null, crumb: null, fetchedAt: 0 };
let authPromise = null;

async function getAuth(forceRefresh = false) {
  const age = Date.now() - authState.fetchedAt;
  if (!forceRefresh && authState.crumb && age < 40 * 60 * 1000) {
    return authState;
  }
  if (authPromise && !forceRefresh) return authPromise;

  authPromise = (async () => {
    try {
      const r1 = await fetch('https://fc.yahoo.com', {
        headers: { 'User-Agent': UA }
      });
      const setCookies = r1.headers.getSetCookie
        ? r1.headers.getSetCookie()
        : [r1.headers.get('set-cookie')];
      const cookie = setCookies
        .filter(Boolean)
        .map((c) => c.split(';')[0])
        .join('; ');

      const r2 = await fetch('https://query2.finance.yahoo.com/v1/test/getcrumb', {
        headers: { 'User-Agent': UA, Cookie: cookie }
      });
      if (!r2.ok) {
        throw new Error(`Crumb fetch failed with HTTP ${r2.status}`);
      }
      const crumb = (await r2.text()).trim();
      authState = { cookie, crumb, fetchedAt: Date.now() };
      return authState;
    } finally {
      authPromise = null;
    }
  })();

  return authPromise;
}

async function runPool(items, concurrency, fn) {
  const results = new Array(items.length);
  let idx = 0;
  async function worker() {
    while (idx < items.length) {
      const current = idx++;
      results[current] = await fn(items[current], current);
    }
  }
  const workers = Array.from({ length: Math.min(concurrency, items.length) }, () => worker());
  await Promise.all(workers);
  return results;
}

function normalizeQuote(q) {
  const currency = q.currency || 'GBp';
  const price = q.regularMarketPrice ?? null;
  const prevClose = q.regularMarketPreviousClose ?? null;
  const priceGBP = price == null ? null : currency === 'GBp' ? price / 100 : price;
  const prevCloseGBP = prevClose == null ? null : currency === 'GBp' ? prevClose / 100 : prevClose;

  // Yahoo Finance reports LSE marketCap in GBP pounds for GBp/GBP quoted stocks,
  // and in quote currency (e.g., USD or EUR) for foreign-currency LSE lines.
  let marketCapGBP = q.marketCap ?? null;
  if (marketCapGBP != null && currency === 'USD') {
    marketCapGBP = marketCapGBP * 0.79; // fallback approx if FX not applied
  } else if (marketCapGBP != null && currency === 'EUR') {
    marketCapGBP = marketCapGBP * 0.85;
  }

  // Normalize dividend yield to percentage (e.g. 3.45 for 3.45%)
  let dividendYieldPct = null;
  if (typeof q.trailingAnnualDividendYield === 'number') {
    dividendYieldPct = q.trailingAnnualDividendYield * 100;
  } else if (typeof q.dividendYield === 'number') {
    dividendYieldPct = q.dividendYield > 1 ? q.dividendYield : q.dividendYield * 100;
  }

  return {
    symbol: q.symbol,
    shortName: q.shortName || q.longName || q.symbol,
    longName: q.longName || q.shortName || q.symbol,
    currency,
    price,
    priceGBP,
    previousClose: prevClose,
    previousCloseGBP: prevCloseGBP,
    change: q.regularMarketChange ?? null,
    changePercent: q.regularMarketChangePercent ?? null,
    dayHigh: q.regularMarketDayHigh ?? null,
    dayLow: q.regularMarketDayLow ?? null,
    volume: q.regularMarketVolume ?? null,
    avgVolume3m: q.averageDailyVolume3Month ?? null,
    marketCap: q.marketCap ?? null,
    marketCapGBP,
    fiftyTwoWeekHigh: q.fiftyTwoWeekHigh ?? null,
    fiftyTwoWeekLow: q.fiftyTwoWeekLow ?? null,
    trailingPE: q.trailingPE ?? null,
    forwardPE: q.forwardPE ?? null,
    dividendYieldPct,
    marketState: q.marketState || 'CLOSED',
    regularMarketTime: q.regularMarketTime || null,
    exchangeDataDelayedBy: q.exchangeDataDelayedBy ?? 15
  };
}

export async function fetchQuotes(symbols, { bypassCache = false } = {}) {
  const uniqueSymbols = [...new Set(symbols.filter(Boolean))];
  const result = new Map();
  const missing = [];

  for (const sym of uniqueSymbols) {
    if (!bypassCache) {
      const cached = quoteCache.get(sym);
      if (cached) {
        result.set(sym, cached);
        continue;
      }
    }
    missing.push(sym);
  }

  if (missing.length === 0) return result;

  // Fetch FX rates alongside if we haven't cached them, for accurate GBP conversion of USD/EUR LSE listings
  const fxSymbols = ['GBPUSD=X', 'GBPEUR=X'];
  const chunks = [];
  const chunkSize = 70;
  for (let i = 0; i < missing.length; i += chunkSize) {
    chunks.push(missing.slice(i, i + chunkSize));
  }

  let auth = await getAuth();

  async function fetchChunk(chunk, retried = false) {
    const url = `https://query2.finance.yahoo.com/v7/finance/quote?symbols=${encodeURIComponent(
      chunk.join(',')
    )}&crumb=${encodeURIComponent(auth.crumb)}`;
    const res = await fetch(url, {
      headers: { 'User-Agent': UA, Cookie: auth.cookie }
    });
    if ((res.status === 401 || res.status === 403) && !retried) {
      auth = await getAuth(true);
      return fetchChunk(chunk, true);
    }
    if (!res.ok) {
      throw new Error(`Yahoo quote batch HTTP ${res.status}`);
    }
    const json = await res.json();
    return json?.quoteResponse?.result || [];
  }

  // Also ensure FX rates are cached
  const fxToFetch = fxSymbols.filter((s) => !quoteCache.get(s));
  if (fxToFetch.length > 0) {
    chunks.unshift(fxToFetch);
  }

  const batchResults = await runPool(chunks, 4, async (chunk) => {
    try {
      return await fetchChunk(chunk);
    } catch (err) {
      console.error('Quote chunk failed:', err.message);
      return [];
    }
  });

  // First extract FX rates
  for (const list of batchResults) {
    for (const q of list) {
      if (q.symbol === 'GBPUSD=X' || q.symbol === 'GBPEUR=X') {
        quoteCache.set(q.symbol, { price: q.regularMarketPrice }, 30 * 60 * 1000);
      }
    }
  }

  const gbpUsd = quoteCache.get('GBPUSD=X')?.price || 1.27;
  const gbpEur = quoteCache.get('GBPEUR=X')?.price || 1.18;

  for (const list of batchResults) {
    for (const q of list) {
      if (!q.symbol || q.symbol === 'GBPUSD=X' || q.symbol === 'GBPEUR=X') continue;
      const norm = normalizeQuote(q);
      if (norm.marketCap != null) {
        if (norm.currency === 'USD') {
          norm.marketCapGBP = norm.marketCap / gbpUsd;
          if (norm.price != null) norm.priceGBP = norm.price / gbpUsd;
        } else if (norm.currency === 'EUR') {
          norm.marketCapGBP = norm.marketCap / gbpEur;
          if (norm.price != null) norm.priceGBP = norm.price / gbpEur;
        }
      }
      quoteCache.set(q.symbol, norm);
      result.set(q.symbol, norm);
    }
  }

  return result;
}

export async function fetchSparks(symbols, { range = '3mo', interval = '1d', bypassCache = false } = {}) {
  const uniqueSymbols = [...new Set(symbols.filter(Boolean))];
  const result = new Map();
  const missing = [];

  for (const sym of uniqueSymbols) {
    const key = `${sym}:${range}:${interval}`;
    if (!bypassCache) {
      const cached = sparkCache.get(key);
      if (cached) {
        result.set(sym, cached);
        continue;
      }
    }
    missing.push(sym);
  }

  if (missing.length === 0) return result;

  const chunks = [];
  const chunkSize = 20; // Yahoo spark API allows max 20 symbols per request
  for (let i = 0; i < missing.length; i += chunkSize) {
    chunks.push(missing.slice(i, i + chunkSize));
  }

  await runPool(chunks, 10, async (chunk) => {
    try {
      const url = `https://query1.finance.yahoo.com/v8/finance/spark?symbols=${encodeURIComponent(
        chunk.join(',')
      )}&range=${encodeURIComponent(range)}&interval=${encodeURIComponent(interval)}`;
      const res = await fetch(url, { headers: { 'User-Agent': UA } });
      if (!res.ok) return;
      const data = await res.json();

      for (const [sym, payload] of Object.entries(data || {})) {
        const timestamps = payload.timestamp || [];
        const rawCloses = payload.close || [];
        const points = [];
        for (let i = 0; i < timestamps.length; i++) {
          const c = rawCloses[i];
          if (c != null && Number.isFinite(c)) {
            points.push({
              date: new Date(timestamps[i] * 1000).toISOString().slice(0, 10),
              close: Number(c.toFixed(4))
            });
          }
        }
        if (points.length === 0) continue;
        const first = points[0].close;
        const last = points[points.length - 1].close;
        let high = -Infinity;
        let low = Infinity;
        for (const p of points) {
          if (p.close > high) high = p.close;
          if (p.close < low) low = p.close;
        }
        const changePct = first > 0 ? ((last - first) / first) * 100 : null;
        const summary = {
          symbol: sym,
          points,
          startPrice: first,
          endPrice: last,
          high,
          low,
          changePct
        };
        sparkCache.set(`${sym}:${range}:${interval}`, summary);
        result.set(sym, summary);
      }
    } catch (err) {
      console.error('Spark chunk failed:', err.message);
    }
  });

  return result;
}

export async function fetchHistory(symbol, { range = '3mo', interval = '1d', bypassCache = false } = {}) {
  const cacheKey = `${symbol}:${range}:${interval}`;
  if (!bypassCache) {
    const cached = historyCache.get(cacheKey);
    if (cached) return cached;
  }

  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(
    symbol
  )}?range=${encodeURIComponent(range)}&interval=${encodeURIComponent(interval)}&includePrePost=false`;

  const res = await fetch(url, { headers: { 'User-Agent': UA } });
  if (!res.ok) {
    throw new Error(`Yahoo chart HTTP ${res.status} for ${symbol}`);
  }
  const data = await res.json();
  const chart = data?.chart?.result?.[0];
  if (!chart) {
    throw new Error(`No chart data returned for ${symbol}`);
  }

  const meta = chart.meta || {};
  const timestamps = chart.timestamp || [];
  const quote = chart.indicators?.quote?.[0] || {};
  const opens = quote.open || [];
  const highs = quote.high || [];
  const lows = quote.low || [];
  const closes = quote.close || [];
  const volumes = quote.volume || [];

  const series = [];
  for (let i = 0; i < timestamps.length; i++) {
    const close = closes[i];
    if (close == null || !Number.isFinite(close)) continue;
    const date = new Date(timestamps[i] * 1000).toISOString().slice(0, 10);
    series.push({
      date,
      timestamp: timestamps[i],
      open: opens[i] != null && Number.isFinite(opens[i]) ? Number(opens[i].toFixed(4)) : Number(close.toFixed(4)),
      high: highs[i] != null && Number.isFinite(highs[i]) ? Number(highs[i].toFixed(4)) : Number(close.toFixed(4)),
      low: lows[i] != null && Number.isFinite(lows[i]) ? Number(lows[i].toFixed(4)) : Number(close.toFixed(4)),
      close: Number(close.toFixed(4)),
      volume: volumes[i] != null && Number.isFinite(volumes[i]) ? volumes[i] : 0
    });
  }

  // Compute period statistics
  let high = -Infinity;
  let highDate = null;
  let low = Infinity;
  let lowDate = null;
  let totalVolume = 0;
  let volDays = 0;
  const dailyReturns = [];

  for (let i = 0; i < series.length; i++) {
    const pt = series[i];
    if (pt.high > high) {
      high = pt.high;
      highDate = pt.date;
    }
    if (pt.low < low) {
      low = pt.low;
      lowDate = pt.date;
    }
    if (pt.volume > 0) {
      totalVolume += pt.volume;
      volDays++;
    }
    if (i > 0 && series[i - 1].close > 0) {
      dailyReturns.push((pt.close - series[i - 1].close) / series[i - 1].close);
    }
  }

  let volatilityAnnualized = null;
  if (dailyReturns.length > 5) {
    const mean = dailyReturns.reduce((a, b) => a + b, 0) / dailyReturns.length;
    const variance =
      dailyReturns.reduce((acc, r) => acc + (r - mean) ** 2, 0) / (dailyReturns.length - 1);
    volatilityAnnualized = Math.sqrt(variance) * Math.sqrt(252) * 100;
  }

  const startPrice = series.length > 0 ? series[0].close : null;
  const endPrice = series.length > 0 ? series[series.length - 1].close : meta.regularMarketPrice ?? null;
  const periodChange = startPrice != null && endPrice != null ? endPrice - startPrice : null;
  const periodChangePct =
    startPrice != null && startPrice > 0 && periodChange != null
      ? (periodChange / startPrice) * 100
      : null;

  const payload = {
    symbol: meta.symbol || symbol,
    currency: meta.currency || 'GBp',
    exchangeName: meta.exchangeName || 'LSE',
    shortName: meta.shortName || meta.longName || symbol,
    longName: meta.longName || meta.shortName || symbol,
    regularMarketPrice: meta.regularMarketPrice ?? endPrice,
    previousClose: meta.chartPreviousClose ?? meta.previousClose ?? null,
    fiftyTwoWeekHigh: meta.fiftyTwoWeekHigh ?? null,
    fiftyTwoWeekLow: meta.fiftyTwoWeekLow ?? null,
    range,
    interval,
    stats: {
      startPrice,
      endPrice,
      periodChange,
      periodChangePct,
      high: Number.isFinite(high) ? high : null,
      highDate,
      low: Number.isFinite(low) ? low : null,
      lowDate,
      avgVolume: volDays > 0 ? Math.round(totalVolume / volDays) : null,
      tradingDays: series.length,
      volatilityAnnualized
    },
    series
  };

  historyCache.set(cacheKey, payload);
  return payload;
}

export function clearAllCaches() {
  quoteCache.clear();
  sparkCache.clear();
  historyCache.clear();
}
