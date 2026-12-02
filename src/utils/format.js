export function formatMarketCap(valueGBP) {
  if (valueGBP == null || !Number.isFinite(valueGBP) || valueGBP <= 0) return '—';
  if (valueGBP >= 1e12) return `£${(valueGBP / 1e12).toFixed(2)}T`;
  if (valueGBP >= 1e9) return `£${(valueGBP / 1e9).toFixed(2)}B`;
  if (valueGBP >= 1e6) return `£${(valueGBP / 1e6).toFixed(1)}M`;
  return `£${Math.round(valueGBP).toLocaleString('en-GB')}`;
}

export function formatExactMarketCap(valueGBP) {
  if (valueGBP == null || !Number.isFinite(valueGBP) || valueGBP <= 0) return 'N/A';
  return `£${Math.round(valueGBP).toLocaleString('en-GB')}`;
}

export function formatIndexLevel(val) {
  if (val == null || !Number.isFinite(val)) return '—';
  return val.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function formatSharePrice(price, currency = 'GBp', unitMode = 'native', priceGBP = null) {
  if (price == null || !Number.isFinite(price)) return '—';

  if (unitMode === 'GBP') {
    const gbpVal =
      priceGBP != null && Number.isFinite(priceGBP)
        ? priceGBP
        : currency === 'GBp'
        ? price / 100
        : price;
    return `£${gbpVal.toLocaleString('en-GB', {
      minimumFractionDigits: gbpVal < 1 ? 3 : 2,
      maximumFractionDigits: gbpVal < 1 ? 4 : 2
    })}`;
  }

  if (currency === 'GBp') {
    return `${price.toLocaleString('en-GB', {
      minimumFractionDigits: price < 10 ? 2 : 1,
      maximumFractionDigits: 2
    })}p`;
  }
  if (currency === 'GBP') {
    return `£${price.toLocaleString('en-GB', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })}`;
  }
  if (currency === 'USD') {
    return `$${price.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })}`;
  }
  if (currency === 'EUR') {
    return `€${price.toLocaleString('en-IE', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })}`;
  }
  return `${price.toLocaleString('en-GB', { maximumFractionDigits: 2 })} ${currency}`;
}

export function convertPriceForUnit(val, currency = 'GBp', unitMode = 'native') {
  if (val == null || !Number.isFinite(val)) return null;
  if (unitMode === 'GBP' && currency === 'GBp') return val / 100;
  return val;
}

export function formatPercent(val, showPlus = true) {
  if (val == null || !Number.isFinite(val)) return '—';
  const prefix = showPlus && val > 0 ? '+' : '';
  return `${prefix}${val.toFixed(2)}%`;
}

export function formatNumber(val, decimals = 2) {
  if (val == null || !Number.isFinite(val)) return '—';
  return val.toLocaleString('en-GB', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  });
}

export function formatVolume(vol) {
  if (vol == null || !Number.isFinite(vol) || vol <= 0) return '—';
  if (vol >= 1e9) return `${(vol / 1e9).toFixed(2)}B`;
  if (vol >= 1e6) return `${(vol / 1e6).toFixed(2)}M`;
  if (vol >= 1e3) return `${(vol / 1e3).toFixed(1)}K`;
  return String(Math.round(vol));
}

export function formatShortDate(isoDate) {
  if (!isoDate) return '';
  const d = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return isoDate;
  return d.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    timeZone: 'UTC'
  });
}

export function formatFullDate(isoDate) {
  if (!isoDate) return '—';
  const d = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return isoDate;
  return d.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC'
  });
}

export function formatMarketTime(unixSeconds) {
  if (!unixSeconds || !Number.isFinite(unixSeconds)) return null;
  const date = new Date(unixSeconds * 1000);
  if (Number.isNaN(date.getTime())) return null;

  const now = new Date();
  const londonDayFmt = new Intl.DateTimeFormat('en-GB', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone: 'Europe/London'
  });
  const isSameLondonDay = londonDayFmt.format(date) === londonDayFmt.format(now);

  const timeStr = new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Europe/London',
    timeZoneName: 'short'
  }).format(date);

  if (isSameLondonDay) {
    return timeStr;
  }

  const dayStr = new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    timeZone: 'Europe/London'
  }).format(date);

  return `${dayStr}, ${timeStr}`;
}

export function downloadStockCsv(stock, history) {
  if (!history?.series?.length) return;
  const currency = history.currency || stock?.currency || 'GBp';
  const headers = ['Date', `Open (${currency})`, `High (${currency})`, `Low (${currency})`, `Close (${currency})`, 'Close (GBP)', 'Volume'];
  const rows = history.series.map((p) => {
    const closeGBP = currency === 'GBp' ? (p.close / 100).toFixed(4) : p.close.toFixed(4);
    return [p.date, p.open, p.high, p.low, p.close, closeGBP, p.volume].join(',');
  });
  const csv = [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${(stock?.epic || history.symbol).replace(/[^a-z0-9]/gi, '_')}_${history.range}_prices.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
