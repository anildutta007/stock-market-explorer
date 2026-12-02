import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const constituentsData = require('./data/constituents.json');

export function loadConstituentsData() {
  return constituentsData;
}

export const MARKET_REGIONS = [
  {
    id: 'UK',
    name: 'UK Markets',
    shortLabel: 'UK',
    exchangeLabel: 'London Stock Exchange',
    currency: 'GBP',
    timezone: 'Europe/London',
    defaultIndexId: 'FTSE100'
  },
  {
    id: 'US',
    name: 'US Markets',
    shortLabel: 'US',
    exchangeLabel: 'NYSE & Nasdaq',
    currency: 'USD',
    timezone: 'America/New_York',
    defaultIndexId: 'SP500'
  },
  {
    id: 'IN',
    name: 'Indian Markets',
    shortLabel: 'India',
    exchangeLabel: 'NSE & BSE Mumbai',
    currency: 'INR',
    timezone: 'Asia/Kolkata',
    defaultIndexId: 'NIFTY50'
  }
];

export const ALL_INDICES = [
  // UK Indices
  {
    id: 'FTSE100',
    region: 'UK',
    currency: 'GBP',
    timezone: 'Europe/London',
    name: 'FTSE 100',
    shortName: 'FTSE 100',
    symbol: '^FTSE',
    tier: 'Large Cap',
    description:
      'The 100 biggest companies listed in London — household names in banking, energy, healthcare, and retail.',
    coverageNote: 'All 100 constituents'
  },
  {
    id: 'FTSE250',
    region: 'UK',
    currency: 'GBP',
    timezone: 'Europe/London',
    name: 'FTSE 250',
    shortName: 'FTSE 250',
    symbol: '^FTMC',
    tier: 'Mid Cap',
    description:
      'The next 250 largest London-listed businesses — often seen as the clearest barometer of the domestic UK economy.',
    coverageNote: 'All 250 constituents'
  },
  {
    id: 'FTSE350',
    region: 'UK',
    currency: 'GBP',
    timezone: 'Europe/London',
    name: 'FTSE 350',
    shortName: 'FTSE 350',
    symbol: '^FTLC',
    tier: 'Large & Mid Cap',
    description:
      'The FTSE 100 and FTSE 250 combined — tracking the 350 largest companies on the London Stock Exchange.',
    coverageNote: 'FTSE 100 + FTSE 250 combined'
  },
  {
    id: 'FTSESMALL',
    region: 'UK',
    currency: 'GBP',
    timezone: 'Europe/London',
    name: 'FTSE SmallCap',
    shortName: 'SmallCap',
    symbol: '^FTSC',
    tier: 'Small Cap',
    description:
      'Smaller established companies on the London Main Market, ranked just below the FTSE 350.',
    coverageNote: 'Active Main Market SmallCap stocks'
  },
  {
    id: 'FTSEALL',
    region: 'UK',
    currency: 'GBP',
    timezone: 'Europe/London',
    name: 'FTSE All-Share',
    shortName: 'All-Share',
    symbol: '^FTAS',
    tier: 'Broad Market',
    description:
      'Almost the entire London Main Market combined — covering roughly 98% of UK stock market value.',
    coverageNote: 'FTSE 100 + 250 + SmallCap combined'
  },
  {
    id: 'FTSEAIM',
    region: 'UK',
    currency: 'GBP',
    timezone: 'Europe/London',
    name: 'FTSE AIM All-Share',
    shortName: 'AIM',
    symbol: '^FTAI',
    tier: 'Growth / AIM',
    description:
      'Younger, faster-growing businesses listed on London’s Alternative Investment Market (AIM).',
    coverageNote: 'Leading FTSE AIM 50 / 100 constituents'
  },

  // US Indices
  {
    id: 'SP500',
    region: 'US',
    currency: 'USD',
    timezone: 'America/New_York',
    name: 'S&P 500',
    shortName: 'S&P 500',
    symbol: '^GSPC',
    tier: 'US Benchmark',
    description:
      'America’s flagship index — tracking 500 of the largest publicly traded companies across the United States.',
    coverageNote: 'All 503 constituents'
  },
  {
    id: 'NASDAQ100',
    region: 'US',
    currency: 'USD',
    timezone: 'America/New_York',
    name: 'Nasdaq 100',
    shortName: 'Nasdaq 100',
    symbol: '^NDX',
    tier: 'Tech & Growth',
    description:
      'The 100 largest non-financial companies on the Nasdaq — heavily weighted toward global technology and AI leaders.',
    coverageNote: 'All 101 constituents'
  },
  {
    id: 'DOW30',
    region: 'US',
    currency: 'USD',
    timezone: 'America/New_York',
    name: 'Dow Jones 30',
    shortName: 'Dow Jones',
    symbol: '^DJI',
    tier: 'Blue Chip',
    description:
      'The Dow Jones Industrial Average — 30 iconic, industry-leading American blue-chip corporations.',
    coverageNote: 'All 30 constituents'
  },

  // Indian Indices
  {
    id: 'NIFTY50',
    region: 'IN',
    currency: 'INR',
    timezone: 'Asia/Kolkata',
    name: 'NIFTY 50',
    shortName: 'NIFTY 50',
    symbol: '^NSEI',
    tier: 'India Benchmark',
    description:
      'India’s flagship stock index — tracking the 50 largest and most liquid Indian companies on the National Stock Exchange (NSE).',
    coverageNote: 'All 50 constituents'
  },
  {
    id: 'SENSEX',
    region: 'IN',
    currency: 'INR',
    timezone: 'Asia/Kolkata',
    name: 'BSE SENSEX',
    shortName: 'SENSEX',
    symbol: '^BSESN',
    tier: 'Bombay 30',
    description:
      'Asia’s oldest benchmark index — 30 well-established, financially sound leaders listed on the Bombay Stock Exchange.',
    coverageNote: 'All 30 constituents'
  },
  {
    id: 'NIFTYNEXT50',
    region: 'IN',
    currency: 'INR',
    timezone: 'Asia/Kolkata',
    name: 'NIFTY Next 50',
    shortName: 'Next 50',
    symbol: '^NSMIDCP',
    tier: 'Emerging Large Cap',
    description:
      'The 51st to 100th largest NSE companies in India — future contenders for the flagship NIFTY 50.',
    coverageNote: 'All 50 constituents'
  },
  {
    id: 'NIFTY100',
    region: 'IN',
    currency: 'INR',
    timezone: 'Asia/Kolkata',
    name: 'NIFTY 100',
    shortName: 'NIFTY 100',
    symbol: '^CNX100',
    tier: 'Top 100 India',
    description:
      'Combines the NIFTY 50 and NIFTY Next 50 — capturing the top 100 large-cap companies across India’s economy.',
    coverageNote: 'NIFTY 50 + Next 50 combined'
  },
  {
    id: 'NIFTYBANK',
    region: 'IN',
    currency: 'INR',
    timezone: 'Asia/Kolkata',
    name: 'NIFTY Bank',
    shortName: 'NIFTY Bank',
    symbol: '^NSEBANK',
    tier: 'Sector Index',
    description:
      'Tracks the 12 largest and most liquid private and public-sector banks listed on India’s National Stock Exchange.',
    coverageNote: 'All 12 banking constituents'
  }
];

export const UK_INDICES = ALL_INDICES;

function dedupeBySymbol(list) {
  const seen = new Set();
  const out = [];
  for (const item of list) {
    if (!seen.has(item.symbol)) {
      seen.add(item.symbol);
      out.push(item);
    }
  }
  return out;
}

export function getConstituentsForIndex(indexId) {
  const data = loadConstituentsData();
  const idx = data.indices || {};

  switch (indexId.toUpperCase()) {
    case 'FTSE100':
      return (idx.FTSE100 || []).map((s) => ({ ...s, subIndex: 'FTSE 100' }));
    case 'FTSE250':
      return (idx.FTSE250 || []).map((s) => ({ ...s, subIndex: 'FTSE 250' }));
    case 'FTSE350':
      return dedupeBySymbol([
        ...(idx.FTSE100 || []).map((s) => ({ ...s, subIndex: 'FTSE 100' })),
        ...(idx.FTSE250 || []).map((s) => ({ ...s, subIndex: 'FTSE 250' }))
      ]);
    case 'FTSESMALL':
      return (idx.FTSESMALL || []).map((s) => ({ ...s, subIndex: 'FTSE SmallCap' }));
    case 'FTSEALL':
      return dedupeBySymbol([
        ...(idx.FTSE100 || []).map((s) => ({ ...s, subIndex: 'FTSE 100' })),
        ...(idx.FTSE250 || []).map((s) => ({ ...s, subIndex: 'FTSE 250' })),
        ...(idx.FTSESMALL || []).map((s) => ({ ...s, subIndex: 'FTSE SmallCap' }))
      ]);
    case 'FTSEAIM':
      return (idx.FTSEAIM || []).map((s) => ({ ...s, subIndex: 'FTSE AIM' }));
    case 'SP500':
      return (idx.SP500 || []).map((s) => ({ ...s, subIndex: 'S&P 500' }));
    case 'NASDAQ100':
      return (idx.NASDAQ100 || []).map((s) => ({ ...s, subIndex: 'Nasdaq 100' }));
    case 'DOW30':
      return (idx.DOW30 || []).map((s) => ({ ...s, subIndex: 'Dow Jones 30' }));
    case 'NIFTY50':
      return (idx.NIFTY50 || []).map((s) => ({ ...s, subIndex: 'NIFTY 50' }));
    case 'SENSEX':
      return (idx.SENSEX || []).map((s) => ({ ...s, subIndex: 'BSE SENSEX' }));
    case 'NIFTYNEXT50':
      return (idx.NIFTYNEXT50 || []).map((s) => ({ ...s, subIndex: 'NIFTY Next 50' }));
    case 'NIFTY100':
      return dedupeBySymbol([
        ...(idx.NIFTY50 || []).map((s) => ({ ...s, subIndex: 'NIFTY 50' })),
        ...(idx.NIFTYNEXT50 || []).map((s) => ({ ...s, subIndex: 'NIFTY Next 50' }))
      ]);
    case 'NIFTYBANK':
      return (idx.NIFTYBANK || []).map((s) => ({ ...s, subIndex: 'NIFTY Bank' }));
    default:
      return null;
  }
}

export function getIndexMeta(indexId) {
  return ALL_INDICES.find((i) => i.id.toUpperCase() === indexId.toUpperCase()) || null;
}
