/**
 * Copyright (c) Seamline Innovations Ltd. Seam Financials.
 */

/** Money and dates the way Kenyan members read them: "KES 12,345", "3 Dec 2026". */

const whole = new Intl.NumberFormat('en-KE', { maximumFractionDigits: 0 });
const cents = new Intl.NumberFormat('en-KE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const count = new Intl.NumberFormat('en-KE', { maximumFractionDigits: 2 });
const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec'
];

/** "KES 12,345"; shows cents only when there are some ("KES 1,234.50"). Null or not a number gives "KES 0". */
export function kes(amount: number | null | undefined): string {
  const value = typeof amount === 'number' && Number.isFinite(amount) ? amount : 0;
  const rounded = Math.round(value * 100) / 100;
  const abs = Math.abs(rounded);
  const digits = Number.isInteger(abs) ? whole.format(abs) : cents.format(abs);
  return `${rounded < 0 ? '−' : ''}KES ${digits}`;
}

/** A plain count, e.g. shares: "1,200". */
export function num(value: number | null | undefined): string {
  return count.format(typeof value === 'number' && Number.isFinite(value) ? value : 0);
}

/** Parses `yyyy-MM-dd` as a local calendar date (no time-zone shift). */
export function parseDate(iso: string | null | undefined): Date | null {
  if (!iso) {
    return null;
  }
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!m) {
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

/** "3 Dec 2026"; empty for no date. */
export function shortDate(iso: string | null | undefined): string {
  const d = parseDate(iso);
  return d ? `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}` : '';
}

/** `yyyy-MM-dd` for a local date. */
export function isoDate(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** Whole days from `today` to the date (negative when past). */
export function daysUntil(iso: string | null | undefined, today: Date = new Date()): number | null {
  const d = parseDate(iso);
  if (!d) {
    return null;
  }
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  return Math.round((d.getTime() - start.getTime()) / 86_400_000);
}

/** "today", "tomorrow", "in 5 days", "3 days ago". */
export function relativeDay(iso: string | null | undefined, today: Date = new Date()): string {
  const n = daysUntil(iso, today);
  if (n === null) {
    return '';
  }
  if (n === 0) {
    return 'today';
  }
  if (n === 1) {
    return 'tomorrow';
  }
  if (n === -1) {
    return 'yesterday';
  }
  return n > 0 ? `in ${n} days` : `${-n} days ago`;
}

/** Good morning / afternoon / evening, by the member's clock. */
export function greeting(now: Date = new Date()): string {
  const h = now.getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

/** A date range preset for statements. */
export type RangePreset = '30d' | '90d' | 'year';

export function presetRange(preset: RangePreset, today: Date = new Date()): { from: string; to: string } {
  const to = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  let from: Date;
  if (preset === 'year') {
    from = new Date(to.getFullYear(), 0, 1);
  } else {
    from = new Date(to);
    from.setDate(from.getDate() - (preset === '30d' ? 30 : 90));
  }
  return { from: isoDate(from), to: isoDate(to) };
}
