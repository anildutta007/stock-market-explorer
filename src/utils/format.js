function currencySymbol(currency = 'GBP') {
  switch (currency) {
    case 'USD':
      return '$';
    case 'INR':
      return '₹';
    case 'EUR':
      return '€';
    case 'GBP':
    case 'GBp':
    default:
      return '£';
  }
}

export function formatMarketCap(value, currency = 'GBP') {
  if (value == null || !Number.isFinite(value) || value <= 0) return '—';
  const sym = currencySymbol(currency);

  if (currency === 'INR') {
    // Indian market values: Lakh Crore (1e12 INR) & Crore (1e7 INR)
    if (value >= 1e12) return `₹${(value / 1e12).toFixed(2)}L Cr`;
    if (value >= 1e7) {
      const cr = value / 1e7;
      return cr >= 1000
        ? `₹${Math.round(cr).toLocaleString('en-IN')} Cr`
        : `₹${cr.toFixed(1)} Cr`;
    }
    return `₹${Math.round(value).toLocaleString('en-IN')}`;
  }

  if (value >= 1e12) return `${sym}${(value / 1e12).toFixed(2)}T`;
  if (value >= 1e9) return `${sym}${(value / 1e9).toFixed(2)}B`;
  if (value >= 1e6) return `${sym}${(value / 1e6).toFixed(1)}M`;
  return `${sym}${Math.round(value).toLocaleString('en-GB')}`;
}

export function formatExactMarketCap(value, currency = 'GBP') {
  if (value == null || !Number.isFinite(value) || value <= 0) return 'N/A';
  const sym = currencySymbol(currency);
  const locale = currency === 'INR' ? 'en-IN' : currency === 'USD' ? 'en-US' : 'en-GB';
  return `${sym}${Math.round(value).toLocaleString(locale)}`;
}

export function formatExampleInvestment(changePct, region = 'UK') {
  const base = region === 'IN' ? 100000 : 1000;
  const sym = region === 'US' ? '$' : region === 'IN' ? '₹' : '£';
  const locale = region === 'IN' ? 'en-IN' : region === 'US' ? 'en-US' : 'en-GB';
  const startFormatted = `${sym}${base.toLocaleString(locale)}`;

  if (changePct == null || !Number.isFinite(changePct)) {
    return { startFormatted, endFormatted: null };
  }
  const endAmount = Math.round(base * (1 + changePct / 100));
  return {
    startFormatted,
    endFormatted: `${sym}${endAmount.toLocaleString(locale)}`
  };
}

export function formatIndexLevel(val) {
  if (val == null || !Number.isFinite(val)) return '—';
  return val.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function formatSharePrice(price, currency = 'GBp', unitMode = 'native', priceGBP = null) {
  if (price == null || !Number.isFinite(price)) return '—';

  if (unitMode === 'GBP' && (currency === 'GBp' || currency === 'GBP')) {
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
  if (currency === 'INR') {
    return `₹${price.toLocaleString('en-IN', {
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

export function formatMarketTime(unixSeconds, timeZone = 'Europe/London') {
  if (!unixSeconds || !Number.isFinite(unixSeconds)) return null;
  const date = new Date(unixSeconds * 1000);
  if (Number.isNaN(date.getTime())) return null;

  const now = new Date();
  const dayFmt = new Intl.DateTimeFormat('en-GB', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone
  });
  const isSameDay = dayFmt.format(date) === dayFmt.format(now);

  const timeStr = new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone,
    timeZoneName: 'short'
  }).format(date);

  if (isSameDay) {
    return timeStr;
  }

  const datePart = new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    timeZone
  }).format(date);

  return `${datePart}, ${timeStr}`;
}

export function downloadStockCsv(stock, history) {
  if (!history?.series?.length) return;
  const currency = history.currency || stock?.currency || 'GBp';
  const headers = [
    'Date',
    `Open (${currency})`,
    `High (${currency})`,
    `Low (${currency})`,
    `Close (${currency})`,
    'Volume'
  ];
  const rows = history.series.map((p) =>
    [p.date, p.open, p.high, p.low, p.close, p.volume].join(',')
  );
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
