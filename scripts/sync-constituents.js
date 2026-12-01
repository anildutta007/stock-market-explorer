import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_FILE = path.resolve(__dirname, '../server/data/constituents.json');

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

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

function tickerToYahooCandidates(rawTicker) {
  const clean = rawTicker.trim().toUpperCase().replace(/\s+/g, '');
  const candidates = [];
  if (clean.endsWith('.')) {
    const base = clean.slice(0, -1);
    candidates.push(`${base}.L`);
    candidates.push(`${clean}.L`);
  } else if (clean.includes('.')) {
    candidates.push(`${clean.replace(/\./g, '-')}.L`);
    candidates.push(`${clean}.L`);
    candidates.push(`${clean.replace(/\./g, '')}.L`);
  } else {
    candidates.push(`${clean}.L`);
  }
  return [...new Set(candidates)];
}

async function fetchWikiTable(pageTitle) {
  const url = `https://en.wikipedia.org/w/api.php?action=parse&page=${encodeURIComponent(pageTitle)}&prop=text&format=json&origin=*`;
  const res = await fetch(url, { headers: { 'User-Agent': 'UKMarketExplorer/1.0 (https://localhost)' } });
  if (!res.ok) throw new Error(`Wikipedia ${pageTitle} HTTP ${res.status}`);
  const data = await res.json();
  const html = data?.parse?.text?.['*'] || '';
  const tables = html.match(/<table[\s\S]*?<\/table>/gi) || [];

  for (const table of tables) {
    const rows = table.match(/<tr[\s\S]*?<\/tr>/gi) || [];
    if (rows.length < 25) continue;
    const headerCells = (rows[0].match(/<t[hd][\s\S]*?<\/t[hd]>/gi) || []).map(stripTags);
    const lowerHeaders = headerCells.map((h) => h.toLowerCase());
    const companyIdx = lowerHeaders.findIndex((h) => h.includes('company') || h.includes('constituent') || h.includes('name'));
    const tickerIdx = lowerHeaders.findIndex((h) => h.includes('ticker') || h.includes('epic') || h.includes('symbol'));
    const sectorIdx = lowerHeaders.findIndex((h) => h.includes('sector') || h.includes('industry') || h.includes('icb'));

    if (companyIdx !== -1 && tickerIdx !== -1) {
      const items = [];
      for (let i = 1; i < rows.length; i++) {
        const cells = (rows[i].match(/<t[hd][\s\S]*?<\/t[hd]>/gi) || []).map(stripTags);
        if (cells.length <= Math.max(companyIdx, tickerIdx)) continue;
        const name = cells[companyIdx];
        const rawTicker = cells[tickerIdx];
        const sector = sectorIdx !== -1 && cells[sectorIdx] ? cells[sectorIdx] : 'Unclassified';
        if (!name || !rawTicker) continue;
        items.push({ name, epic: rawTicker.trim().toUpperCase(), sector });
      }
      if (items.length >= 25) return items;
    }
  }
  throw new Error(`Could not find constituent table in ${pageTitle}`);
}

// Leading FTSE AIM 100 / AIM UK 50 constituents (LSE AIM growth market)
const AIM_STOCKS = [
  { name: 'Jet2', epic: 'JET2', sector: 'Travel and Leisure' },
  { name: 'GlobalData', epic: 'DATA', sector: 'Media' },
  { name: 'Renew Holdings', epic: 'RNWH', sector: 'Construction and Materials' },
  { name: 'Fevertree Drinks', epic: 'FEVR', sector: 'Beverages' },
  { name: 'Gamma Communications', epic: 'GAMA', sector: 'Telecommunications Service Providers' },
  { name: 'Ashtead Technology', epic: 'AT.', sector: 'Oil, Gas and Coal' },
  { name: 'CVS Group', epic: 'CVSG', sector: 'General Retailers' },
  { name: 'Craneware', epic: 'CRW', sector: 'Software and Computer Services' },
  { name: 'Cohort', epic: 'CHRT', sector: 'Aerospace and Defense' },
  { name: 'Judges Scientific', epic: 'JDG', sector: 'Electronic and Electrical Equipment' },
  { name: 'Yellow Cake', epic: 'YCA', sector: 'Precious Metals and Mining' },
  { name: 'Greatland Gold', epic: 'GGP', sector: 'Precious Metals and Mining' },
  { name: 'Pan African Resources', epic: 'PAF', sector: 'Precious Metals and Mining' },
  { name: 'Central Asia Metals', epic: 'CAML', sector: 'Industrial Metals and Mining' },
  { name: 'Serica Energy', epic: 'SQZ', sector: 'Oil, Gas and Coal' },
  { name: 'Rockhopper Exploration', epic: 'RKH', sector: 'Oil, Gas and Coal' },
  { name: 'Volex', epic: 'VLX', sector: 'Electronic and Electrical Equipment' },
  { name: 'Nichols', epic: 'NICL', sector: 'Beverages' },
  { name: "Young & Co.'s Brewery", epic: 'YNGA', sector: 'Travel and Leisure' },
  { name: 'Boku', epic: 'BOKU', sector: 'Industrial Support Services' },
  { name: 'Cerillion', epic: 'CER', sector: 'Software and Computer Services' },
  { name: 'Fonix', epic: 'FNX', sector: 'Industrial Support Services' },
  { name: 'Tatton Asset Management', epic: 'TAM', sector: 'Investment Banking and Brokerage Services' },
  { name: 'Polar Capital Holdings', epic: 'POLR', sector: 'Investment Banking and Brokerage Services' },
  { name: 'Impax Asset Management', epic: 'IPX', sector: 'Investment Banking and Brokerage Services' },
  { name: 'Brooks Macdonald Group', epic: 'BRK', sector: 'Investment Banking and Brokerage Services' },
  { name: 'Warpaint London', epic: 'W7L', sector: 'Personal Care, Drug and Grocery Stores' },
  { name: 'Elixirr International', epic: 'ELIX', sector: 'Industrial Support Services' },
  { name: 'Keystone Law Group', epic: 'KEYS', sector: 'Industrial Support Services' },
  { name: 'Kitwave Group', epic: 'KITW', sector: 'Personal Care, Drug and Grocery Stores' },
  { name: 'M.P. Evans Group', epic: 'MPE', sector: 'Food Producers' },
  { name: 'YouGov', epic: 'YOU', sector: 'Media' },
  { name: 'Next 15 Group', epic: 'NFG', sector: 'Media' },
  { name: 'Frontier Developments', epic: 'FDEV', sector: 'Leisure Goods' },
  { name: 'Everplay Group', epic: 'EVPL', sector: 'Leisure Goods' },
  { name: 'RWS Holdings', epic: 'RWS', sector: 'Industrial Support Services' },
  { name: 'FW Thorpe', epic: 'TFW', sector: 'Electronic and Electrical Equipment' },
  { name: 'Vertu Motors', epic: 'VTU', sector: 'General Retailers' },
  { name: 'Solid State', epic: 'SOLI', sector: 'Electronic and Electrical Equipment' },
  { name: 'Quartix Technologies', epic: 'QTX', sector: 'Software and Computer Services' },
  { name: 'AB Dynamics', epic: 'ABDP', sector: 'Industrial Engineering' },
  { name: 'Alpha Group International', epic: 'ALPH', sector: 'Investment Banking and Brokerage Services' },
  { name: 'Atalaya Mining', epic: 'ATYM', sector: 'Industrial Metals and Mining' },
  { name: 'Big Technologies', epic: 'BIG', sector: 'Software and Computer Services' },
  { name: 'Fintel', epic: 'FNTL', sector: 'Investment Banking and Brokerage Services' },
  { name: 'FRP Advisory Group', epic: 'FRP', sector: 'Industrial Support Services' },
  { name: 'GB Group', epic: 'GBG', sector: 'Software and Computer Services' },
  { name: 'hVIVO', epic: 'HVO', sector: 'Pharmaceuticals and Biotechnology' },
  { name: 'IDOX', epic: 'IDOX', sector: 'Software and Computer Services' },
  { name: 'Iomart Group', epic: 'IOM', sector: 'Software and Computer Services' },
  { name: 'IQGeo Group', epic: 'IQG', sector: 'Software and Computer Services' },
  { name: 'James Halstead', epic: 'JHD', sector: 'Construction and Materials' },
  { name: 'Kainos Group', epic: 'KNOS', sector: 'Software and Computer Services' },
  { name: 'Keywords Studios', epic: 'KWS', sector: 'Leisure Goods' },
  { name: 'Learning Technologies Group', epic: 'LTG', sector: 'Software and Computer Services' },
  { name: 'Marlowe', epic: 'MRL', sector: 'Industrial Support Services' },
  { name: 'Midwich Group', epic: 'MIDW', sector: 'Industrial Support Services' },
  { name: 'Mortgage Advice Bureau', epic: 'MAB1', sector: 'Finance and Credit Services' },
  { name: 'Netcall', epic: 'NET', sector: 'Software and Computer Services' },
  { name: 'Sigmaroc', epic: 'SRC', sector: 'Construction and Materials' },
  { name: 'Victoria', epic: 'VCP', sector: 'Household Goods and Home Construction' },
  { name: 'Watkin Jones', epic: 'WJG', sector: 'Household Goods and Home Construction' },
  { name: 'Yu Group', epic: 'YU.', sector: 'Gas, Water and Multi-utilities' },
  { name: 'Johnson Service Group', epic: 'JSG', sector: 'Industrial Support Services' },
  { name: 'Hargreaves Services', epic: 'HSP', sector: 'Industrial Support Services' },
  { name: 'Ramsdens Holdings', epic: 'RFX', sector: 'Finance and Credit Services' },
  { name: 'H&T Group', epic: 'HAT', sector: 'Finance and Credit Services' },
  { name: 'Dotdigital Group', epic: 'DOTD', sector: 'Software and Computer Services' },
  { name: 'Accesso Technology Group', epic: 'ACSO', sector: 'Software and Computer Services' },
  { name: 'Bango', epic: 'BGO', sector: 'Software and Computer Services' }
];

async function getYahooAuth() {
  const r1 = await fetch('https://fc.yahoo.com', { headers: { 'User-Agent': UA } });
  const setCookies = r1.headers.getSetCookie ? r1.headers.getSetCookie() : [r1.headers.get('set-cookie')];
  const cookie = setCookies.filter(Boolean).map((c) => c.split(';')[0]).join('; ');
  const r2 = await fetch('https://query2.finance.yahoo.com/v1/test/getcrumb', {
    headers: { 'User-Agent': UA, Cookie: cookie }
  });
  const crumb = await r2.text();
  return { cookie, crumb };
}

async function fetchQuotesBatch(symbols, auth) {
  const results = new Map();
  const chunkSize = 75;
  for (let i = 0; i < symbols.length; i += chunkSize) {
    const chunk = symbols.slice(i, i + chunkSize);
    const url = `https://query2.finance.yahoo.com/v7/finance/quote?symbols=${encodeURIComponent(chunk.join(','))}&crumb=${encodeURIComponent(auth.crumb)}`;
    const res = await fetch(url, { headers: { 'User-Agent': UA, Cookie: auth.cookie } });
    if (!res.ok) {
      console.warn(`Batch quote HTTP ${res.status} for chunk ${i}`);
      continue;
    }
    const data = await res.json();
    for (const q of data?.quoteResponse?.result || []) {
      if (q.symbol && q.regularMarketPrice != null) {
        results.set(q.symbol.toUpperCase(), q);
      }
    }
  }
  return results;
}

async function resolveStocks(list, auth, label) {
  // First pass: test all primary/secondary candidates in batch
  const allCandidates = new Set();
  for (const item of list) {
    for (const c of tickerToYahooCandidates(item.epic)) {
      allCandidates.add(c);
    }
  }
  const quotes = await fetchQuotesBatch([...allCandidates], auth);

  const resolved = [];
  const unresolved = [];

  for (const item of list) {
    const cands = tickerToYahooCandidates(item.epic);
    const hit = cands.find((c) => quotes.has(c));
    if (hit) {
      const q = quotes.get(hit);
      resolved.push({
        name: item.name,
        epic: item.epic,
        symbol: hit,
        sector: item.sector,
        yahooName: q.shortName || q.longName || item.name
      });
    } else {
      unresolved.push(item);
    }
  }

  // Second pass: try Yahoo search for any unresolved LSE tickers
  for (const item of unresolved) {
    try {
      const url = `https://query1.finance.yahoo.com/v1/finance/search?q=${encodeURIComponent(item.name)}&quotesCount=6&newsCount=0`;
      const res = await fetch(url, { headers: { 'User-Agent': UA } });
      if (res.ok) {
        const j = await res.json();
        const lseMatch = (j.quotes || []).find(
          (q) => q.symbol && q.symbol.endsWith('.L') && (q.quoteType === 'EQUITY' || q.quoteType === 'ETF' || q.quoteType === 'MUTUALFUND')
        );
        if (lseMatch) {
          const check = await fetchQuotesBatch([lseMatch.symbol], auth);
          if (check.has(lseMatch.symbol.toUpperCase())) {
            resolved.push({
              name: item.name,
              epic: item.epic,
              symbol: lseMatch.symbol.toUpperCase(),
              sector: item.sector,
              yahooName: lseMatch.shortname || item.name
            });
            continue;
          }
        }
      }
    } catch {
      // ignore
    }
    console.log(`  [${label}] skipped unresolved: ${item.name} (${item.epic})`);
  }

  // Deduplicate by symbol
  const seen = new Set();
  const unique = [];
  for (const r of resolved) {
    if (!seen.has(r.symbol)) {
      seen.add(r.symbol);
      unique.push(r);
    }
  }
  console.log(`[${label}] resolved ${unique.length} / ${list.length} constituents`);
  return unique;
}

async function main() {
  console.log('Fetching UK index constituents from Wikipedia...');
  const [ftse100Raw, ftse250Raw, ftseSmallRaw] = await Promise.all([
    fetchWikiTable('FTSE_100_Index'),
    fetchWikiTable('FTSE_250_Index'),
    fetchWikiTable('FTSE_SmallCap_Index')
  ]);

  console.log(`Parsed Wikipedia: FTSE100=${ftse100Raw.length}, FTSE250=${ftse250Raw.length}, SmallCap=${ftseSmallRaw.length}`);
  console.log('Authenticating with Yahoo Finance to verify LSE tickers...');
  const auth = await getYahooAuth();

  const ftse100 = await resolveStocks(ftse100Raw, auth, 'FTSE 100');
  const ftse250 = await resolveStocks(ftse250Raw, auth, 'FTSE 250');
  const ftseSmall = await resolveStocks(ftseSmallRaw, auth, 'FTSE SmallCap');
  const ftseAim = await resolveStocks(AIM_STOCKS, auth, 'FTSE AIM');

  const payload = {
    updatedAt: new Date().toISOString(),
    indices: {
      FTSE100: ftse100,
      FTSE250: ftse250,
      FTSESMALL: ftseSmall,
      FTSEAIM: ftseAim
    }
  };

  fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
  fs.writeFileSync(OUT_FILE, JSON.stringify(payload, null, 2));
  console.log(`Saved verified constituents to ${OUT_FILE}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
