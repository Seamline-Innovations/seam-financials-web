/**
 * Copyright (c) Seamline Innovations Ltd. Seam Financials.
 */

/**
 * Estimated equal monthly instalment on a declining (reducing) balance:
 *   A = P · r / (1 − (1 + r)^−n), with r the monthly rate (annual percent ÷ 12 ÷ 100) and n the months.
 * With no interest it is P / n. Shown to the member as an estimate only; the SACCO's loan product decides the real schedule
 * (fees, rounding, grace periods).
 */
export function monthlyInstalment(principal: number, annualRatePercent: number, months: number): number {
  if (!(principal > 0) || !(months >= 1)) {
    return 0;
  }
  const n = Math.round(months);
  const r = Math.max(0, annualRatePercent) / 12 / 100;
  if (r === 0) {
    return principal / n;
  }
  return (principal * r) / (1 - Math.pow(1 + r, -n));
}

/** Total to be repaid at the estimated instalment. */
export function totalRepayable(principal: number, annualRatePercent: number, months: number): number {
  return monthlyInstalment(principal, annualRatePercent, months) * Math.max(0, Math.round(months));
}

/** Share of the principal already repaid, 0 to 100. */
export function repaidPercent(principal: number, outstanding: number): number {
  if (!(principal > 0)) {
    return 0;
  }
  const paid = principal - Math.max(0, outstanding);
  return Math.min(100, Math.max(0, Math.round((paid / principal) * 100)));
}
