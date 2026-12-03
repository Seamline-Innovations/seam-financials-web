/**
 * Copyright (c) Seamline Innovations Ltd. Seam Financials.
 */
import { isAllOneDigit, isStraightRun, pinProblem, pinRules } from './pin-rules';

describe('member PIN rules', () => {
  it('needs exactly six digits', () => {
    expect(pinProblem('12345')).toMatch(/exactly 6/);
    expect(pinProblem('1234567')).toMatch(/exactly 6/);
    expect(pinProblem('12a456')).toMatch(/exactly 6/);
    expect(pinProblem('482915')).toBeNull();
  });

  it('refuses the same digit six times', () => {
    expect(isAllOneDigit('000000')).toBe(true);
    expect(isAllOneDigit('777777')).toBe(true);
    expect(isAllOneDigit('777778')).toBe(false);
    expect(pinProblem('111111')).toMatch(/same number/);
  });

  it('refuses straight runs up or down', () => {
    for (const run of [
      '123456',
      '654321',
      '012345',
      '345678',
      '987654',
      '543210'
    ]) {
      expect(isStraightRun(run)).toBe(true);
    }
    for (const ok of [
      '123457',
      '135791',
      '482915',
      '121212'
    ]) {
      expect(isStraightRun(ok)).toBe(false);
    }
    expect(pinProblem('234567')).toMatch(/straight run/);
  });

  it('ticks the live checklist', () => {
    const rules = (pin: string, confirm: string) =>
      Object.fromEntries(
        pinRules(pin, confirm).map((r) => [
          r.id,
          r.ok
        ])
      );
    expect(rules('', '')).toEqual({ digits: false, repeat: false, run: false, match: false });
    expect(rules('123456', '123456')).toEqual({ digits: true, repeat: true, run: false, match: true });
    expect(rules('405817', '405871')).toEqual({ digits: true, repeat: true, run: true, match: false });
    expect(rules('405817', '405817')).toEqual({ digits: true, repeat: true, run: true, match: true });
  });
});
