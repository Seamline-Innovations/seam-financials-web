/**
 * Copyright (c) Seamline Innovations Ltd. Seam Financials.
 */
import { daysUntil, greeting, kes, num, presetRange, relativeDay, shortDate } from './format';

describe('member portal formatters', () => {
  it('formats shillings the Kenyan way, cents only when there are some', () => {
    expect(kes(12345)).toBe('KES 12,345');
    expect(kes(1234.5)).toBe('KES 1,234.50');
    expect(kes(0)).toBe('KES 0');
    expect(kes(null)).toBe('KES 0');
    expect(kes(undefined)).toBe('KES 0');
    expect(kes(-2500)).toBe('−KES 2,500');
    expect(kes(1999.999)).toBe('KES 2,000');
  });

  it('formats counts and dates', () => {
    expect(num(1200)).toBe('1,200');
    expect(shortDate('2026-12-03')).toBe('3 Dec 2026');
    expect(shortDate(null)).toBe('');
  });

  it('says how far a date is from today', () => {
    const today = new Date(2026, 11, 3);
    expect(daysUntil('2026-12-15', today)).toBe(12);
    expect(relativeDay('2026-12-03', today)).toBe('today');
    expect(relativeDay('2026-12-04', today)).toBe('tomorrow');
    expect(relativeDay('2026-11-21', today)).toBe('12 days ago');
  });

  it('builds statement ranges', () => {
    const today = new Date(2026, 11, 3);
    expect(presetRange('30d', today)).toEqual({ from: '2026-11-03', to: '2026-12-03' });
    expect(presetRange('90d', today)).toEqual({ from: '2026-09-04', to: '2026-12-03' });
    expect(presetRange('year', today)).toEqual({ from: '2026-01-01', to: '2026-12-03' });
  });

  it('greets by the time of day', () => {
    expect(greeting(new Date(2026, 0, 1, 8))).toBe('Good morning');
    expect(greeting(new Date(2026, 0, 1, 14))).toBe('Good afternoon');
    expect(greeting(new Date(2026, 0, 1, 20))).toBe('Good evening');
  });
});
