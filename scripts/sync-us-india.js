import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_FILE = path.resolve(__dirname, '../server/data/constituents.json');
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36';

function decodeHtml(str) {
  return str
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/&amp;/g, '&')
    .replace(/&nbsp;/g, ' ')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\[\d+\]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function stripTags(html) {
  return decodeHtml(html.replace(/<sup[\s\S]*?<\/sup>/gi, '').replace(/<[^>]+>/g, ' '));
}

async function fetchWikiHtml(pageTitle) {
  const url = `https://en.wikipedia.org/w/api.php?action=parse&page=${pageTitle}&prop=text&format=json&origin=*`;
  const res = await fetch(url, { headers: { 'User-Agent': 'MarketsMadeSimple/1.0' } });
  if (!res.ok) throw new Error(`Wikipedia ${pageTitle} HTTP ${res.status}`);
  const j = await res.json();
  return j?.parse?.text?.['*'] || '';
}

function parseTable(html, { minRows = 25, companyMatch, tickerMatch, sectorMatch }) {
  const tables = html.match(/<table[\s\S]*?<\/table>/gi) || [];
  for (const t of tables) {
    const rows = t.match(/<tr[\s\S]*?<\/tr>/gi) || [];
    if (rows.length < minRows) continue;
    const headers = (rows[0].match(/<t[hd][\s\S]*?<\/t[hd]>/gi) || []).map((c) =>
      stripTags(c).toLowerCase()
    );
    const cIdx = headers.findIndex(companyMatch);
    const tIdx = headers.findIndex(tickerMatch);
    const sIdx = headers.findIndex(sectorMatch);
    if (cIdx === -1 || tIdx === -1) continue;

    const items = [];
    for (let i = 1; i < rows.length; i++) {
      const cells = (rows[i].match(/<t[hd][\s\S]*?<\/t[hd]>/gi) || []).map(stripTags);
      if (cells.length <= Math.max(cIdx, tIdx)) continue;
      const name = cells[cIdx];
      const rawTicker = cells[tIdx]?.replace(/^(NYSE|NASDAQ):\s*/i, '').trim();
      const sector = sIdx !== -1 && cells[sIdx] ? cells[sIdx] : 'General';
      if (!name || !rawTicker) continue;
      items.push({ name, epic: rawTicker.toUpperCase(), sector });
    }
    if (items.length >= minRows - 2) return items;
  }
  throw new Error('Matching constituent table not found');
}

async function getYahooAuth() {
  const r1 = await fetch('https://fc.yahoo.com', { headers: { 'User-Agent': UA } });
  const setCookies = r1.headers.getSetCookie ? r1.headers.getSetCookie() : [r1.headers.get('set-cookie')];
  const cookie = setCookies.filter(Boolean).map((c) => c.split(';')[0]).join('; ');
  const r2 = await fetch('https://query2.finance.yahoo.com/v1/test/getcrumb', {
    headers: { 'User-Agent': UA, Cookie: cookie }
  });
  return { cookie, crumb: (await r2.text()).trim() };
}

async function fetchQuotesBatch(symbols, auth) {
  const map = new Map();
  const chunkSize = 75;
  for (let i = 0; i < symbols.length; i += chunkSize) {
    const chunk = symbols.slice(i, i + chunkSize);
    const url = `https://query2.finance.yahoo.com/v7/finance/quote?symbols=${encodeURIComponent(
      chunk.join(',')
    )}&crumb=${encodeURIComponent(auth.crumb)}`;
    const res = await fetch(url, { headers: { 'User-Agent': UA, Cookie: auth.cookie } });
    if (!res.ok) continue;
    const j = await res.json();
    for (const q of j?.quoteResponse?.result || []) {
      if (q.symbol && q.regularMarketPrice != null) {
        map.set(q.symbol.toUpperCase(), q);
      }
    }
  }
  return map;
}

async function resolveMarketList(items, candidateFn, auth, label) {
  const allCands = new Set();
  for (const it of items) {
    for (const c of candidateFn(it.epic)) allCands.add(c);
  }
  const quotes = await fetchQuotesBatch([...allCands], auth);
  const resolved = [];
  const seen = new Set();

  for (const it of items) {
    const cands = candidateFn(it.epic);
    const hit = cands.find((c) => quotes.has(c.toUpperCase()));
    if (hit) {
      const sym = hit.toUpperCase();
      if (seen.has(sym)) continue;
      seen.add(sym);
      const q = quotes.get(sym);
      const displayEpic = sym.replace(/\.(NS|BO|L)$/i, '');
      resolved.push({
        name: it.name,
        epic: displayEpic,
        symbol: sym,
        sector: it.sector,
        yahooName: q.shortName || q.longName || it.name
      });
    } else {
      console.log(`  [${label}] unresolved: ${it.name} (${it.epic})`);
    }
  }
  console.log(`[${label}] resolved ${resolved.length} / ${items.length}`);
  return resolved;
}

const NIFTY_BANK_RAW = [
  { name: 'HDFC Bank', epic: 'HDFCBANK', sector: 'Banking' },
  { name: 'ICICI Bank', epic: 'ICICIBANK', sector: 'Banking' },
  { name: 'State Bank of India', epic: 'SBIN', sector: 'Banking' },
  { name: 'Axis Bank', epic: 'AXISBANK', sector: 'Banking' },
  { name: 'Kotak Mahindra Bank', epic: 'KOTAKBANK', sector: 'Banking' },
  { name: 'IndusInd Bank', epic: 'INDUSINDBK', sector: 'Banking' },
  { name: 'Bank of Baroda', epic: 'BANKBARODA', sector: 'Banking' },
  { name: 'Punjab National Bank', epic: 'PNB', sector: 'Banking' },
  { name: 'Canara Bank', epic: 'CANBK', sector: 'Banking' },
  { name: 'Federal Bank', epic: 'FEDERALBNK', sector: 'Banking' },
  { name: 'IDFC First Bank', epic: 'IDFCFIRSTB', sector: 'Banking' },
  { name: 'AU Small Finance Bank', epic: 'AUBANK', sector: 'Banking' }
];

async function main() {
  const existing = JSON.parse(fs.readFileSync(DATA_FILE, 'utf-8'));

  console.log('Fetching US & Indian constituent tables from Wikipedia...');
  const [spHtml, ndxHtml, djiHtml, n50Html, sensexHtml, nn50Html] = await Promise.all([
    fetchWikiHtml('List_of_S%26P_500_companies'),
    fetchWikiHtml('List_of_NASDAQ-100_companies'),
    fetchWikiHtml('List_of_Dow_Jones_Industrial_Average_companies'),
    fetchWikiHtml('NIFTY_50'),
    fetchWikiHtml('BSE_SENSEX'),
    fetchWikiHtml('NIFTY_Next_50')
  ]);

  const spRaw = parseTable(spHtml, {
    minRows: 450,
    companyMatch: (h) => h.includes('security') || h.includes('company'),
    tickerMatch: (h) => h.includes('symbol') || h.includes('ticker'),
    sectorMatch: (h) => h.includes('gics sector') || h === 'sector'
  });

  const ndxRaw = parseTable(ndxHtml, {
    minRows: 90,
    companyMatch: (h) => h.includes('company'),
    tickerMatch: (h) => h.includes('ticker') || h.includes('symbol'),
    sectorMatch: (h) => h.includes('industry') || h.includes('sector')
  });

  const djiRaw = parseTable(djiHtml, {
    minRows: 28,
    companyMatch: (h) => h.includes('company'),
    tickerMatch: (h) => h.includes('symbol') || h.includes('ticker'),
    sectorMatch: (h) => h.includes('sector') || h.includes('industry')
  });

  const n50Raw = parseTable(n50Html, {
    minRows: 45,
    companyMatch: (h) => h.includes('company'),
    tickerMatch: (h) => h.includes('symbol') || h.includes('ticker'),
    sectorMatch: (h) => h.includes('sector')
  });

  const sensexRaw = parseTable(sensexHtml, {
    minRows: 28,
    companyMatch: (h) => h.includes('company'),
    tickerMatch: (h) => h.includes('symbol'),
    sectorMatch: (h) => h.includes('industry') || h.includes('sector')
  });

  const nn50Raw = parseTable(nn50Html, {
    minRows: 45,
    companyMatch: (h) => h.includes('company'),
    tickerMatch: (h) => h.includes('symbol') || h.includes('ticker'),
    sectorMatch: (h) => h.includes('sector')
  });

  const auth = await getYahooAuth();

  const usCands = (epic) => [epic.replace(/\./g, '-'), epic];
  const indiaCands = (epic) => {
    const base = epic.replace(/\.(NS|BO)$/i, '');
    return [`${base}.NS`, `${base}.BO`, epic];
  };

  const SP500 = await resolveMarketList(spRaw, usCands, auth, 'S&P 500');
  const NASDAQ100 = await resolveMarketList(ndxRaw, usCands, auth, 'Nasdaq 100');
  const DOW30 = await resolveMarketList(djiRaw, usCands, auth, 'Dow Jones 30');
  const NIFTY50 = await resolveMarketList(n50Raw, indiaCands, auth, 'NIFTY 50');
  const SENSEX = await resolveMarketList(sensexRaw, indiaCands, auth, 'BSE SENSEX');
  const NIFTYNEXT50 = await resolveMarketList(nn50Raw, indiaCands, auth, 'NIFTY Next 50');
  const NIFTYBANK = await resolveMarketList(NIFTY_BANK_RAW, indiaCands, auth, 'NIFTY Bank');

  existing.updatedAt = new Date().toISOString();
  existing.indices = {
    ...existing.indices,
    SP500,
    NASDAQ100,
    DOW30,
    NIFTY50,
    SENSEX,
    NIFTYNEXT50,
    NIFTYBANK
  };

  fs.writeFileSync(DATA_FILE, JSON.stringify(existing, null, 2));
  console.log('Saved multi-region constituents to', DATA_FILE);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
