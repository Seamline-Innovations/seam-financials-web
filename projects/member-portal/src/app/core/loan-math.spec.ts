/**
 * Copyright (c) Seamline Innovations Ltd. Seam Financials.
 */
import { monthlyInstalment, repaidPercent, totalRepayable } from './loan-math';

describe('loan instalment estimate (declining balance)', () => {
  it('matches the standard annuity formula', () => {
    // 100,000 at 12% a year (1% a month) over 12 months: 8,884.88.
    expect(monthlyInstalment(100_000, 12, 12)).toBeCloseTo(8884.88, 2);
    // 250,000 at 12% over 24 months: 11,768.37.
    expect(monthlyInstalment(250_000, 12, 24)).toBeCloseTo(11768.37, 2);
    expect(totalRepayable(100_000, 12, 12)).toBeCloseTo(106_618.55, 1);
  });

  it('is principal over months with no interest', () => {
    expect(monthlyInstalment(60_000, 0, 12)).toBe(5000);
  });

  it('is zero for nothing to estimate', () => {
    expect(monthlyInstalment(0, 12, 12)).toBe(0);
    expect(monthlyInstalment(10_000, 12, 0)).toBe(0);
  });

  it('works out how much is repaid', () => {
    expect(repaidPercent(300_000, 182_400)).toBe(39);
    expect(repaidPercent(50_000, 0)).toBe(100);
    expect(repaidPercent(0, 0)).toBe(0);
  });
});
