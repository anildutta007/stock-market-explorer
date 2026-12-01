import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_PATH = path.resolve(__dirname, './data/constituents.json');

let cachedData = null;

export function loadConstituentsData() {
  if (!cachedData) {
    const raw = fs.readFileSync(DATA_PATH, 'utf-8');
    cachedData = JSON.parse(raw);
  }
  return cachedData;
}

export const UK_INDICES = [
  {
    id: 'FTSE100',
    name: 'FTSE 100',
    shortName: 'UK 100',
    symbol: '^FTSE',
    tier: 'Large Cap',
    accent: '#38bdf8',
    description:
      'The 100 largest companies listed on the London Stock Exchange by market capitalisation (~80% of total UK market value).',
    coverageNote: 'All 100 constituents'
  },
  {
    id: 'FTSE250',
    name: 'FTSE 250',
    shortName: 'UK 250',
    symbol: '^FTMC',
    tier: 'Mid Cap',
    accent: '#a78bfa',
    description:
      'The 101st to 350th largest LSE-listed companies — widely viewed as the key barometer of the domestic UK economy.',
    coverageNote: 'All 250 constituents'
  },
  {
    id: 'FTSE350',
    name: 'FTSE 350',
    shortName: 'UK 350',
    symbol: '^FTLC',
    tier: 'Large & Mid Cap',
    accent: '#34d399',
    description:
      'Combines the FTSE 100 and FTSE 250 indices, capturing the largest 350 companies trading on the London Stock Exchange.',
    coverageNote: 'FTSE 100 + FTSE 250 combined'
  },
  {
    id: 'FTSESMALL',
    name: 'FTSE SmallCap',
    shortName: 'SmallCap',
    symbol: '^FTSC',
    tier: 'Small Cap',
    accent: '#fbbf24',
    description:
      'Smaller companies on the LSE Main Market ranked below the FTSE 350 (351st to ~600th largest UK listed firms).',
    coverageNote: 'Active Main Market SmallCap stocks'
  },
  {
    id: 'FTSEALL',
    name: 'FTSE All-Share',
    shortName: 'All-Share',
    symbol: '^FTAS',
    tier: 'Broad Market',
    accent: '#f472b6',
    description:
      'Aggregates the FTSE 100, FTSE 250, and FTSE SmallCap indices — representing ~98% of the UK stock market capitalisation.',
    coverageNote: 'FTSE 100 + 250 + SmallCap combined'
  },
  {
    id: 'FTSEAIM',
    name: 'FTSE AIM All-Share',
    shortName: 'AIM',
    symbol: '^FTAI',
    tier: 'Growth / AIM',
    accent: '#fb923c',
    description:
      'Tracks companies listed on the London Stock Exchange Alternative Investment Market (AIM), home to UK growth stocks.',
    coverageNote: 'Leading FTSE AIM 50 / 100 constituents'
  }
];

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
  const { FTSE100 = [], FTSE250 = [], FTSESMALL = [], FTSEAIM = [] } = data.indices || {};

  switch (indexId.toUpperCase()) {
    case 'FTSE100':
      return FTSE100.map((s) => ({ ...s, subIndex: 'FTSE 100' }));
    case 'FTSE250':
      return FTSE250.map((s) => ({ ...s, subIndex: 'FTSE 250' }));
    case 'FTSE350':
      return dedupeBySymbol([
        ...FTSE100.map((s) => ({ ...s, subIndex: 'FTSE 100' })),
        ...FTSE250.map((s) => ({ ...s, subIndex: 'FTSE 250' }))
      ]);
    case 'FTSESMALL':
      return FTSESMALL.map((s) => ({ ...s, subIndex: 'FTSE SmallCap' }));
    case 'FTSEALL':
      return dedupeBySymbol([
        ...FTSE100.map((s) => ({ ...s, subIndex: 'FTSE 100' })),
        ...FTSE250.map((s) => ({ ...s, subIndex: 'FTSE 250' })),
        ...FTSESMALL.map((s) => ({ ...s, subIndex: 'FTSE SmallCap' }))
      ]);
    case 'FTSEAIM':
      return FTSEAIM.map((s) => ({ ...s, subIndex: 'FTSE AIM' }));
    default:
      return null;
  }
}

export function getIndexMeta(indexId) {
  return UK_INDICES.find((i) => i.id.toUpperCase() === indexId.toUpperCase()) || null;
}
