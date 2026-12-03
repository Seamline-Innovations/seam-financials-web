/**
 * Copyright (c) Seamline Innovations Ltd. Seam Financials.
 */

/**
 * Kenyan mobile numbers as members type them: 0712 345 678, 0112 345 678, 254712345678 or +254 712 345 678.
 * Returns the international form M-Pesa uses (2547XXXXXXXX / 2541XXXXXXXX), or null when it is not a mobile number.
 */
export function normaliseSafaricom(input: string | null | undefined): string | null {
  const digits = (input ?? '').replace(/[\s\-()]/g, '').replace(/^\+/, '');
  const m = /^(?:254|0)?([17]\d{8})$/.exec(digits);
  if (!m) {
    return null;
  }
  // Without a leading 0 or 254 only the 9-digit national form is accepted (712345678).
  if (digits.length === 9 || digits.startsWith('0') || digits.startsWith('254')) {
    return `254${m[1]}`;
  }
  return null;
}

/** "0712 345 678" from any accepted form, for showing back to the member. */
export function displayPhone(international: string): string {
  const local = `0${international.slice(3)}`;
  return `${local.slice(0, 4)} ${local.slice(4, 7)} ${local.slice(7)}`;
}
