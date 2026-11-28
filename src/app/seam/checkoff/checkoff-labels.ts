/** Copyright (c) Seamline Innovations Ltd. Seam Financials. */

/** The tone of a status chip. */
export type Tone = 'good' | 'warn' | 'bad' | 'info' | 'neutral';

const LINE: Record<string, [
    string,
    Tone
  ]> = {
  MATCHED_IN_FULL: [
    'Matched in full',
    'good'
  ],
  SHORT_REMITTED: [
    'Short-remitted',
    'warn'
  ],
  OVER_REMITTED: [
    'Over-remitted',
    'info'
  ],
  UNKNOWN_PAYROLL: [
    'Unknown payroll number',
    'bad'
  ],
  OTHER_EMPLOYER: [
    'Member not on this employer',
    'bad'
  ],
  DUPLICATE: [
    'Duplicate line',
    'bad'
  ],
  INVALID: [
    'Unreadable amount',
    'bad'
  ],
  NOT_REMITTED: [
    'Not remitted',
    'warn'
  ]
};

const BATCH: Record<string, [
    string,
    Tone
  ]> = {
  PREVIEWED: [
    'Ready to post',
    'info'
  ],
  POSTING: [
    'Posting…',
    'info'
  ],
  POSTED: [
    'Posted',
    'good'
  ],
  PARTLY_POSTED: [
    'Partly posted',
    'warn'
  ],
  DISCARDED: [
    'Discarded',
    'neutral'
  ]
};

const POSTING: Record<string, [
    string,
    Tone
  ]> = {
  PENDING: [
    'Not posted yet',
    'neutral'
  ],
  IN_PROGRESS: [
    'Waiting for Fineract',
    'warn'
  ],
  POSTED: [
    'Posted',
    'good'
  ],
  FAILED: [
    'Failed',
    'bad'
  ],
  PARTLY_POSTED: [
    'Partly posted',
    'warn'
  ],
  NOT_POSTED: [
    'Not posted yet',
    'neutral'
  ],
  NOT_ALLOCATED: [
    'Not allocated',
    'bad'
  ]
};

const TARGET: Record<string, string> = { LOAN: 'Loan repayment', SAVINGS: 'BOSA deposit', SHARES: 'Share purchase' };

function pick(map: Record<string, [
      string,
      Tone
    ]>, code: string | null | undefined): [
  string,
  Tone
] {
  if (!code) {
    return [
      '',
      'neutral'
    ];
  }
  return map[code] ?? [
      code.replace(/_/g, ' ').toLowerCase(),
      'neutral'
    ];
}

export const lineStatus = (code: string) => pick(LINE, code);
export const batchStatus = (code: string) => pick(BATCH, code);
export const postingStatus = (code: string) => pick(POSTING, code);
export const targetLabel = (code: string) => TARGET[code] ?? code;

/** Month choices for pickers: from 11 months back to next month, newest first, as yyyy-MM with a display name. */
export function monthOptions(today = new Date()): { value: string; label: string }[] {
  const options: { value: string; label: string }[] = [];
  for (let offset = 1; offset >= -11; offset--) {
    const d = new Date(today.getFullYear(), today.getMonth() + offset, 1);
    options.push({
      value: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`,
      label: d.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })
    });
  }
  return options;
}

/** This month as yyyy-MM. */
export function currentMonth(today = new Date()): string {
  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
}

/** A date as yyyy-MM-dd in local time. */
export function isoDate(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
