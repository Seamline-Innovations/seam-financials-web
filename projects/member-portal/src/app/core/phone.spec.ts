/**
 * Copyright (c) Seamline Innovations Ltd. Seam Financials.
 */
import { displayPhone, normaliseSafaricom } from './phone';

describe('Safaricom numbers', () => {
  it('accepts 07, 01, 254 and +254 forms', () => {
    expect(normaliseSafaricom('0712345678')).toBe('254712345678');
    expect(normaliseSafaricom('0712 345 678')).toBe('254712345678');
    expect(normaliseSafaricom('0112-345-678')).toBe('254112345678');
    expect(normaliseSafaricom('254712345678')).toBe('254712345678');
    expect(normaliseSafaricom('+254 712 345 678')).toBe('254712345678');
    expect(normaliseSafaricom('712345678')).toBe('254712345678');
  });

  it('refuses what is not a mobile number', () => {
    for (const bad of [
      '',
      '0712',
      '0201234567',
      '07123456789',
      '255712345678',
      'abc',
      null
    ]) {
      expect(normaliseSafaricom(bad)).toBeNull();
    }
  });

  it('shows a number back in the local form', () => {
    expect(displayPhone('254712345678')).toBe('0712 345 678');
  });
});
