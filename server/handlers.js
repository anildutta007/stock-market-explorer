import {
  ALL_INDICES,
  MARKET_REGIONS,
  getConstituentsForIndex,
  getIndexMeta,
  loadConstituentsData
} from './indices.js';
import {
  fetchQuotes,
  fetchSparks,
  fetchHistory,
  clearAllCaches
} from './yahoo.js';

function setCacheHeaders(res, bypassCache, sMaxAge = 120) {
  if (bypassCache) {
    res.setHeader('Cache-Control', 'no-store');
  } else {
    res.setHeader(
      'Cache-Control',
      `public, s-maxage=${sMaxAge}, stale-while-revalidate=${sMaxAge * 3}`
    );
  }
}

export async function handleHealth(_req, res) {
  const data = loadConstituentsData();
  res.status(200).json({
    status: 'ok',
    constituentsUpdatedAt: data.updatedAt,
    timestamp: new Date().toISOString()
  });
}

export async function handleIndices(req, res) {
  try {
    const bypassCache = req.query?.refresh === '1';
    const regionFilter = req.query?.region ? String(req.query.region).toUpperCase() : null;
    const targetIndices = regionFilter
      ? ALL_INDICES.filter((i) => i.region === regionFilter)
      : ALL_INDICES;

    const symbols = targetIndices.map((idx) => idx.symbol);

    const [quotesMap, sparksMap] = await Promise.all([
      fetchQuotes(symbols, { bypassCache }),
      fetchSparks(symbols, { range: '3mo', interval: '1d', bypassCache })
    ]);

    const indices = targetIndices.map((idx) => {
      const q = quotesMap.get(idx.symbol) || {};
      const spark = sparksMap.get(idx.symbol) || null;
      const constituents = getConstituentsForIndex(idx.id) || [];

      return {
        ...idx,
        constituentCount: constituents.length,
        price: q.price ?? spark?.endPrice ?? null,
        previousClose: q.previousClose ?? null,
        change: q.change ?? null,
        changePercent: q.changePercent ?? null,
        dayHigh: q.dayHigh ?? null,
        dayLow: q.dayLow ?? null,
        fiftyTwoWeekHigh: q.fiftyTwoWeekHigh ?? null,
        fiftyTwoWeekLow: q.fiftyTwoWeekLow ?? null,
        marketState: q.marketState || 'CLOSED',
        regularMarketTime: q.regularMarketTime || null,
        exchangeDataDelayedBy: q.exchangeDataDelayedBy ?? (idx.region === 'US' ? 0 : 15),
        threeMonthChangePct: spark?.changePct ?? null,
        threeMonthHigh: spark?.high ?? null,
        threeMonthLow: spark?.low ?? null,
        threeMonthStartPrice: spark?.startPrice ?? null,
        spark: spark?.points || []
      };
    });

    setCacheHeaders(res, bypassCache, 120);
    res.status(200).json({
      updatedAt: new Date().toISOString(),
      regions: MARKET_REGIONS,
      indices
    });
  } catch (err) {
    console.error('handleIndices error:', err);
    res.status(500).json({ error: 'Failed to load market indices', details: err.message });
  }
}

export async function handleConstituents(req, res, explicitIndexId = null) {
  try {
    const rawId =
      explicitIndexId || req.params?.id || req.query?.index || req.query?.id || 'FTSE100';
    const indexId = String(rawId).toUpperCase();
    const meta = getIndexMeta(indexId);
    const list = getConstituentsForIndex(indexId);

    if (!meta || !list) {
      return res.status(404).json({ error: `Unknown market index: ${indexId}` });
    }

    const bypassCache = req.query?.refresh === '1';
    const symbols = list.map((s) => s.symbol);
    const indexCurrency = meta.currency || 'GBP';

    const [quotesMap, sparksMap, indexQuoteMap, indexHistory] = await Promise.all([
      fetchQuotes(symbols, { bypassCache }),
      fetchSparks(symbols, { range: '3mo', interval: '1d', bypassCache }),
      fetchQuotes([meta.symbol], { bypassCache }),
      fetchHistory(meta.symbol, { range: '3mo', interval: '1d', bypassCache }).catch(() => null)
    ]);

    let totalMarketCap = 0;
    const marketCaps = [];

    const enrichedRaw = list.map((item) => {
      const q = quotesMap.get(item.symbol) || {};
      const spark = sparksMap.get(item.symbol) || null;

      // For UK indices, use FX-normalized GBP market cap; for US/IN, use native marketCap
      const rawCap = meta.region === 'UK' ? q.marketCapGBP ?? q.marketCap : q.marketCap;
      const mcap = typeof rawCap === 'number' && Number.isFinite(rawCap) ? rawCap : null;

      if (mcap && mcap > 0) {
        totalMarketCap += mcap;
        marketCaps.push(mcap);
      }

      const defaultCurrency =
        meta.region === 'US' ? 'USD' : meta.region === 'IN' ? 'INR' : 'GBp';

      return {
        symbol: item.symbol,
        epic: item.epic,
        name: item.name,
        yahooName: q.shortName || item.yahooName || item.name,
        sector: item.sector || 'Unclassified',
        subIndex: item.subIndex,
        region: meta.region,
        timezone: meta.timezone,
        currency: q.currency || defaultCurrency,
        marketCapCurrency: indexCurrency,
        price: q.price ?? spark?.endPrice ?? null,
        priceGBP: q.priceGBP ?? null,
        previousClose: q.previousClose ?? null,
        change: q.change ?? null,
        changePercent: q.changePercent ?? null,
        marketCap: mcap,
        marketCapGBP: mcap, // preserved alias used across UI components
        volume: q.volume ?? null,
        avgVolume3m: q.avgVolume3m ?? null,
        fiftyTwoWeekHigh: q.fiftyTwoWeekHigh ?? null,
        fiftyTwoWeekLow: q.fiftyTwoWeekLow ?? null,
        trailingPE: q.trailingPE ?? null,
        dividendYieldPct: q.dividendYieldPct ?? null,
        marketState: q.marketState || 'CLOSED',
        regularMarketTime: q.regularMarketTime || null,
        exchangeDataDelayedBy: q.exchangeDataDelayedBy ?? 15,
        threeMonthChangePct: spark?.changePct ?? null,
        threeMonthStartPrice: spark?.startPrice ?? null,
        threeMonthHigh: spark?.high ?? null,
        threeMonthLow: spark?.low ?? null,
        spark: spark?.points || []
      };
    });

    const sectorMap = new Map();
    let gainers3m = 0;
    let losers3m = 0;
    let gainers1d = 0;
    let losers1d = 0;

    const stocks = enrichedRaw
      .map((s) => {
        const weightPct =
          s.marketCap && totalMarketCap > 0 ? (s.marketCap / totalMarketCap) * 100 : null;

        if (typeof s.threeMonthChangePct === 'number') {
          if (s.threeMonthChangePct >= 0) gainers3m++;
          else losers3m++;
        }
        if (typeof s.changePercent === 'number') {
          if (s.changePercent >= 0) gainers1d++;
          else losers1d++;
        }

        const sec = sectorMap.get(s.sector) || {
          sector: s.sector,
          count: 0,
          marketCap: 0,
          weightedReturnSum: 0,
          weightSum: 0
        };
        sec.count += 1;
        if (s.marketCap) sec.marketCap += s.marketCap;
        if (s.threeMonthChangePct != null && s.marketCap) {
          sec.weightedReturnSum += s.threeMonthChangePct * s.marketCap;
          sec.weightSum += s.marketCap;
        }
        sectorMap.set(s.sector, sec);

        return { ...s, weightPct };
      })
      .sort((a, b) => (b.marketCap ?? -1) - (a.marketCap ?? -1));

    marketCaps.sort((a, b) => a - b);
    const medianMarketCap =
      marketCaps.length > 0 ? marketCaps[Math.floor(marketCaps.length / 2)] : null;

    const sectorBreakdown = [...sectorMap.values()]
      .map((s) => ({
        sector: s.sector,
        count: s.count,
        marketCap: s.marketCap,
        marketCapGBP: s.marketCap,
        marketCapCurrency: indexCurrency,
        weightPct: totalMarketCap > 0 ? (s.marketCap / totalMarketCap) * 100 : 0,
        avgThreeMonthChangePct: s.weightSum > 0 ? s.weightedReturnSum / s.weightSum : null
      }))
      .sort((a, b) => b.marketCap - a.marketCap);

    const idxQ = indexQuoteMap.get(meta.symbol) || {};

    setCacheHeaders(res, bypassCache, 180);
    res.status(200).json({
      updatedAt: new Date().toISOString(),
      index: {
        ...meta,
        price: idxQ.price ?? indexHistory?.regularMarketPrice ?? null,
        change: idxQ.change ?? null,
        changePercent: idxQ.changePercent ?? null,
        marketState: idxQ.marketState || 'CLOSED',
        regularMarketTime: idxQ.regularMarketTime || null,
        exchangeDataDelayedBy: idxQ.exchangeDataDelayedBy ?? (meta.region === 'US' ? 0 : 15),
        history: indexHistory
      },
      summary: {
        constituentCount: stocks.length,
        marketCapCurrency: indexCurrency,
        totalMarketCap,
        totalMarketCapGBP: totalMarketCap,
        medianMarketCap,
        medianMarketCapGBP: medianMarketCap,
        largestStock: stocks[0]
          ? {
              name: stocks[0].name,
              symbol: stocks[0].symbol,
              marketCap: stocks[0].marketCap,
              marketCapGBP: stocks[0].marketCap
            }
          : null,
        gainers3m,
        losers3m,
        gainers1d,
        losers1d
      },
      sectorBreakdown,
      stocks
    });
  } catch (err) {
    console.error('handleConstituents error:', err);
    res.status(500).json({ error: 'Failed to load index constituents', details: err.message });
  }
}

export async function handleStockHistory(req, res, explicitSymbol = null) {
  try {
    const rawSym = explicitSymbol || req.params?.symbol || req.query?.symbol;
    if (!rawSym) {
      return res.status(400).json({ error: 'Missing required stock symbol' });
    }
    const symbol = decodeURIComponent(String(rawSym));
    const allowedRanges = new Set(['1mo', '3mo', '6mo', '1y']);
    const range = allowedRanges.has(req.query?.range) ? req.query.range : '3mo';
    const compare = req.query?.compare ? decodeURIComponent(String(req.query.compare)) : null;
    const bypassCache = req.query?.refresh === '1';

    const tasks = [
      fetchHistory(symbol, { range, interval: '1d', bypassCache }),
      fetchQuotes([symbol], { bypassCache })
    ];
    if (compare && compare !== symbol) {
      tasks.push(fetchHistory(compare, { range, interval: '1d', bypassCache }).catch(() => null));
    }

    const [history, quotesMap, compareHistory] = await Promise.all(tasks);
    const quote = quotesMap.get(symbol) || null;

    setCacheHeaders(res, bypassCache, 180);
    res.status(200).json({
      updatedAt: new Date().toISOString(),
      quote,
      history,
      compare: compareHistory || null
    });
  } catch (err) {
    console.error('handleStockHistory error:', err);
    res.status(500).json({ error: 'Failed to load price history', details: err.message });
  }
}

export async function handleCacheClear(_req, res) {
  clearAllCaches();
  res.status(200).json({ ok: true, clearedAt: new Date().toISOString() });
}
