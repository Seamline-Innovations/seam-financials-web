/**
 * Copyright (c) Seamline Innovations Ltd. Seam Financials.
 */

/**
 * The shapes Fineract's /seam/sasra endpoints return (custom/seamline/sacco/sasra, SasraReturnData.java). Fineract leaves out null
 * fields, so an optional field may be missing rather than null.
 */

export type ReturnStatus = 'compliant' | 'breach' | 'information' | 'unreconciled';

export interface SasraReturnSet {
  asAt: string;
  saccoName: string;
  generatedAt: string;
  preparedBy: string;
  returns: SasraReturn[];
}

export interface SasraReturn {
  code: string;
  title: string;
  formReference: string;
  layoutStatus: string;
  frequency: string;
  asAt: string;
  status: ReturnStatus;
  headline: ReturnHeadline;
  sections: ReturnSection[];
  tests: ReturnTest[];
  tables: ReturnTable[];
  checks: ControlCheck[];
  notes: string[];
  loans?: ClassifiedLoan[] | null;
}

export interface ReturnHeadline {
  label: string;
  value?: number | null;
  kind: 'percent' | 'money';
  minimum?: number | null;
  summary: string;
}

export interface ReturnSection {
  title: string;
  lines: ReturnLine[];
}

export interface ReturnLine {
  ref: string;
  label: string;
  amount: number;
  glCodes: string[];
  derivation: string;
  kind: 'item' | 'less' | 'subtotal' | 'total' | 'memo';
}

export interface ReturnTest {
  code: string;
  label: string;
  kind: 'ratio' | 'amount';
  numeratorLabel: string;
  numerator: number;
  denominatorLabel?: string | null;
  denominator?: number | null;
  value?: number | null;
  minimum: number;
  compliant: boolean;
  informational: boolean;
  rule: string;
}

export interface ReturnTable {
  title: string;
  columns: { key: string; label: string; kind: 'text' | 'money' | 'count' | 'percent' }[];
  rows: { cells: { text?: string | null; number?: number | null }[]; total: boolean }[];
}

export interface ControlCheck {
  label: string;
  passed: boolean;
  detail: string;
}

export interface ClassifiedLoan {
  loanId: number;
  accountNo: string;
  clientId?: number | null;
  memberNumber: string;
  memberName: string;
  product: string;
  outstandingPrincipal: number;
  daysInArrears: number;
  instalmentsInArrears: number;
  oldestUnpaidDueDate?: string | null;
  loanClass: string;
  rescheduled: boolean;
  provisionRate: number;
  requiredProvision: number;
}

/** Plain words for each state, so the state never depends on colour alone. */
export const STATUS_TEXT: Record<ReturnStatus, { label: string; icon: string }> = {
  compliant: { label: 'Compliant', icon: 'check_circle' },
  breach: { label: 'Not compliant', icon: 'error' },
  information: { label: 'Information return', icon: 'info' },
  unreconciled: { label: 'Does not reconcile', icon: 'warning' }
};

/** yyyy-MM-dd in local time (never toISOString, which shifts the date in East Africa Time). */
export function toIsoDate(d: Date): string {
  const m = `${d.getMonth() + 1}`.padStart(2, '0');
  const day = `${d.getDate()}`.padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

export function fromIsoDate(s: string | null | undefined): Date | null {
  if (!s || !/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    return null;
  }
  const [
    y,
    m,
    d
  ] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/** Saves a downloaded file under the given name. */
export function saveBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.click();
  URL.revokeObjectURL(url);
}

/** Fineract's plain-words error message, or a generic one. */
export function problemText(e: { status: number; error?: unknown }): string {
  const body = (typeof e.error === 'object' && e.error ? e.error : {}) as {
    defaultUserMessage?: string;
    errors?: { defaultUserMessage?: string }[];
  };
  const message = body.errors?.[0]?.defaultUserMessage ?? body.defaultUserMessage;
  if (e.status === 0) {
    return 'The server could not be reached. Check your connection and try again.';
  }
  if (e.status === 401 || e.status === 403) {
    return 'Your account is not allowed to prepare SASRA returns. Ask an administrator for the READ_SEAM_SASRA permission.';
  }
  return message ?? 'The returns could not be prepared. Try again.';
}

/** True when a number is present (Fineract leaves null fields out of its responses). */
export function hasValue(v: number | null | undefined): v is number {
  return v !== null && v !== undefined;
}
