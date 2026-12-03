/**
 * Copyright (c) Seamline Innovations Ltd. Seam Financials.
 */

/**
 * The member PIN rules (conventions.md, "Member portal"): exactly 6 digits, not all one digit, not a straight run such as
 * 123456 or 654321. The server also refuses the member's date of birth, which the portal does not know, so that rule is
 * shown but checked only on the server.
 */

export interface PinRule {
  id: 'digits' | 'repeat' | 'run' | 'match';
  label: string;
  ok: boolean;
}

export function isSixDigits(pin: string): boolean {
  return /^\d{6}$/.test(pin);
}

export function isAllOneDigit(pin: string): boolean {
  return pin.length > 0 && /^(\d)\1*$/.test(pin);
}

/** Every digit one more (or one less) than the one before it: 123456, 345678, 654321, 987654. */
export function isStraightRun(pin: string): boolean {
  if (!/^\d{2,}$/.test(pin)) {
    return false;
  }
  const step = pin.charCodeAt(1) - pin.charCodeAt(0);
  if (step !== 1 && step !== -1) {
    return false;
  }
  for (let i = 2; i < pin.length; i++) {
    if (pin.charCodeAt(i) - pin.charCodeAt(i - 1) !== step) {
      return false;
    }
  }
  return true;
}

/** The live checklist shown while a member chooses a PIN. */
export function pinRules(pin: string, confirm: string): PinRule[] {
  const six = isSixDigits(pin);
  return [
    { id: 'digits', label: 'Exactly 6 numbers', ok: six },
    { id: 'repeat', label: 'Not the same number six times (like 111111)', ok: six && !isAllOneDigit(pin) },
    { id: 'run', label: 'Not a straight run (like 123456 or 654321)', ok: six && !isStraightRun(pin) },
    { id: 'match', label: 'Both entries match', ok: six && pin === confirm }
  ];
}

/** Null when the PIN may be used, else why not (in the member's words). */
export function pinProblem(pin: string): string | null {
  if (!isSixDigits(pin)) {
    return 'Your PIN must be exactly 6 numbers.';
  }
  if (isAllOneDigit(pin)) {
    return 'Choose a PIN that is not the same number six times.';
  }
  if (isStraightRun(pin)) {
    return 'Choose a PIN that is not a straight run like 123456.';
  }
  return null;
}
