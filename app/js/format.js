// Formatting helpers: money in integer cents, ISO dates, percentages.
// Every figure in the site passes through these, so the whole household reads one way.

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
  'August', 'September', 'October', 'November', 'December'];
const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** 742050 -> "$7,420.50" */
export function money(cents, options = {}) {
  const { signed = false, cents: showCents = true } = options;
  const value = Math.round(cents) / 100;
  const body = Math.abs(value).toLocaleString('en-US', {
    minimumFractionDigits: showCents ? 2 : 0,
    maximumFractionDigits: showCents ? 2 : 0,
  });
  const sign = value < 0 ? '-' : (signed && value > 0 ? '+' : '');
  return `${sign}$${body}`;
}

/** 742050 -> "$7,420" (a whole-dollar figure for KPI cards) */
export function moneyWhole(cents) {
  return money(cents, { cents: false });
}

/** Split for KPI styling: { sign, dollars, cents } */
export function moneyParts(cents) {
  const abs = Math.abs(cents);
  return {
    sign: cents < 0 ? '-' : '',
    dollars: Math.floor(abs / 100).toLocaleString('en-US'),
    cents: String(abs % 100).padStart(2, '0'),
  };
}

/** "2026-10-12" -> "12 Oct 2026" */
export function shortDate(iso) {
  if (!iso) return '';
  const [year, month, day] = iso.split('-').map(Number);
  return `${day} ${MONTHS_SHORT[month - 1]} ${year}`;
}

/** "2026-10" -> "October 2026" */
export function monthName(key) {
  if (!key) return '';
  const [year, month] = key.split('-').map(Number);
  return `${MONTHS[month - 1]} ${year}`;
}

/** "2026-10" -> "Oct" (chart axis) */
export function monthShort(key) {
  if (!key) return '';
  return MONTHS_SHORT[Number(key.split('-')[1]) - 1];
}

/** "2026-10-12" -> "12" */
export function dayOfMonth(iso) {
  return String(Number(iso.split('-')[2]));
}

/** 0.4213 -> "42%" */
export function percent(fraction, digits = 0) {
  return `${(fraction * 100).toFixed(digits)}%`;
}

/** "2026-10-24" -> "24th" */
export function ordinal(day) {
  const n = Number(day);
  const rest = n % 100;
  if (rest >= 11 && rest <= 13) return `${n}th`;
  if (n % 10 === 1) return `${n}st`;
  if (n % 10 === 2) return `${n}nd`;
  if (n % 10 === 3) return `${n}rd`;
  return `${n}th`;
}

/** Relative distance in whole days between two ISO dates. */
export function daysBetween(fromIso, toIso) {
  const a = Date.parse(`${fromIso}T00:00:00Z`);
  const b = Date.parse(`${toIso}T00:00:00Z`);
  return Math.round((b - a) / 86400000);
}

export { MONTHS, MONTHS_SHORT };
