/**
 * Copyright (c) Seamline Innovations Ltd. Seam Financials.
 */
import { HttpInterceptorFn, HttpResponse } from '@angular/common/http';
import { delay, of, throwError } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';
import { isoDate } from './format';
import { PORTAL_API } from './portal-api.service';

/**
 * Local design preview only (`ng serve member-portal -c mock`): answers the portal API from sample data so every screen can
 * be seen with realistic numbers. Never part of a real build. Any member number and any 6 digits sign in.
 */
const today = new Date();
const d = (days: number) => {
  const x = new Date(today);
  x.setDate(x.getDate() + days);
  return isoDate(x);
};

const me = {
  memberNo: 'M1001',
  name: 'Eunice Wanjiku Sifuna',
  firstName: 'Eunice',
  phone: '07•• ••• 066',
  office: 'Thika Branch',
  employer: 'Kenya Power & Lighting Co.',
  joinedOn: '2024-09-14'
};

const deposits = {
  id: 5,
  accountNo: 'M1001-BDEP',
  product: 'BOSA Deposits',
  shortName: 'BDEP',
  balance: 486_250,
  available: 486_250
};
const savings = [
  {
    id: 10,
    accountNo: 'M1001-FSAV',
    product: 'FOSA Savings',
    shortName: 'FSAV',
    balance: 73_418.5,
    available: 71_418.5
  }
];
const shares = { shares: 180, value: 18_000, minimumShares: 200, minimumValue: 20_000, accountId: 7 };
const loans = [
  {
    id: 2,
    accountNo: 'M1001-L1',
    product: 'Development Loan',
    shortName: 'DEVL',
    principal: 600_000,
    outstanding: 342_880,
    nextDueDate: d(9),
    nextDueAmount: 21_650,
    arrears: 0,
    daysInArrears: 0,
    status: 'Active'
  },
  {
    id: 4,
    accountNo: 'M1001-L2',
    product: 'Emergency Loan',
    shortName: 'EMER',
    principal: 50_000,
    outstanding: 18_400,
    nextDueDate: d(-3),
    nextDueAmount: 4_700,
    arrears: 4_700,
    daysInArrears: 3,
    status: 'Active'
  }
];
const guaranteesGiven = [
  { loanAccountNo: 'M1014-L1', borrower: 'Peter K.', amount: 60_000, loanStatus: 'Active' },
  { loanAccountNo: 'M1022-L2', borrower: 'Grace W.', amount: 25_000, loanStatus: 'Active' }
];

function statementLines(id: number) {
  const lines = [];
  let bal = id === 5 ? 436_250 : 58_918.5;
  for (let i = 12; i >= 0; i--) {
    const date = d(-i * 7);
    if (id === 5) {
      const credit = i % 4 === 0 ? 12_500 : null;
      if (credit) {
        bal += credit;
        lines.push({
          date,
          description: 'Check-off deposit · KPLC payroll',
          reference: `CO-${2026}${12 - i}`,
          debit: null,
          credit,
          balance: bal
        });
      } else {
        bal += 2_500;
        lines.push({
          date,
          description: 'M-Pesa deposit',
          reference: `SIM${(97123 + i).toString(36).toUpperCase()}`,
          debit: null,
          credit: 2_500,
          balance: bal
        });
      }
    } else if (i % 3 === 0) {
      bal -= 3_500;
      lines.push({
        date,
        description: 'Withdrawal to M-Pesa',
        reference: `WD${i}8812`,
        debit: 3_500,
        credit: null,
        balance: bal
      });
    } else {
      bal += 2_300;
      lines.push({
        date,
        description: 'M-Pesa deposit',
        reference: `SIM${(88123 + i).toString(36).toUpperCase()}`,
        debit: null,
        credit: 2_300,
        balance: bal
      });
    }
  }
  return lines;
}

function loanDetail(id: number) {
  const l = loans.find((x) => x.id === id);
  if (!l) return null;
  const n = id === 2 ? 36 : 12;
  const paidCount = id === 2 ? 15 : 8;
  const schedule = Array.from({ length: n }, (_, i) => {
    const total = l.nextDueAmount ?? 0;
    const interest = Math.round(total * (0.35 - (i / n) * 0.25));
    const status = i < paidCount ? 'paid' : i === paidCount ? (l.arrears > 0 ? 'overdue' : 'due') : 'future';
    return {
      n: i + 1,
      dueDate: d((i - paidCount) * 30 + (l.arrears > 0 ? -3 : 9)),
      principal: total - interest,
      interest,
      fees: 0,
      total,
      paid: status === 'paid' ? total : 0,
      status
    };
  });
  return {
    ...l,
    schedule,
    guarantors:
      id === 2
        ? [
            { name: 'John Otieno', memberNo: 'M1009', amount: 200_000 },
            { name: 'Mary Achieng', memberNo: 'M1031', amount: 150_000 }
          ]
        : [],
    transactions: Array.from({ length: Math.min(paidCount, 6) }, (_, i) => ({
      date: d(-(i + 1) * 30 + 9),
      type: 'Repayment',
      amount: l.nextDueAmount ?? 0,
      reference: i % 2 ? `CO-2026${11 - i}` : `SIM${(77231 + i).toString(36).toUpperCase()}`
    }))
  };
}

let payPolls = 0;

function answer(method: string, path: string, body: Record<string, unknown> | null): unknown {
  if (method === 'POST' && path === 'auth/login') {
    return { token: 'mock-token', mustChangePin: false, member: me };
  }
  if (path === 'auth/change-pin' || path === 'auth/logout') return null;
  if (path === 'me') return me;
  if (path === 'summary') return { deposits, savings, shares, loans, guaranteesGiven, asOf: isoDate(today) };
  let m = /^savings\/(\d+)\/statement/.exec(path);
  if (m) {
    const id = Number(m[1]);
    const account = id === 5 ? deposits : savings[0];
    const lines = statementLines(id);
    return {
      account,
      opening: (lines[0]?.balance ?? 0) - (lines[0]?.credit ?? 0) + (lines[0]?.debit ?? 0),
      closing: account.balance,
      lines: lines.reverse()
    };
  }
  if (path === 'shares/statement') {
    return {
      lines: [
        { date: '2024-09-14', description: 'Shares bought on joining', shares: 100, amount: 10_000 },
        { date: '2025-03-02', description: 'Shares bought · M-Pesa', shares: 50, amount: 5_000 },
        { date: d(-40), description: 'Shares bought · M-Pesa', shares: 30, amount: 3_000 }
      ]
    };
  }
  m = /^loans\/(\d+)$/.exec(path);
  if (m) return loanDetail(Number(m[1]));
  if (method === 'POST' && path === 'pay') {
    payPolls = 0;
    return {
      paymentId: 901,
      status: 'pending',
      message: 'Check your phone and enter your M-Pesa PIN.',
      simulated: true
    };
  }
  if (path.startsWith('pay/')) {
    payPolls++;
    return payPolls < 2
      ? { status: 'pending', message: 'Waiting for you to confirm on your phone.', simulated: true }
      : { status: 'paid', receipt: 'SIM4K2Q8ZT', message: 'Payment received.', simulated: true };
  }
  if (path === 'loan-products') {
    return [
      {
        shortName: 'DEVL',
        name: 'Development Loan',
        maxAmount: 1_115_870,
        maxTermMonths: 48,
        rate: 12,
        minGuarantors: 2
      },
      { shortName: 'EMER', name: 'Emergency Loan', maxAmount: 100_000, maxTermMonths: 12, rate: 14, minGuarantors: 0 },
      { shortName: 'SCHF', name: 'School Fees Loan', maxAmount: 300_000, maxTermMonths: 12, rate: 10, minGuarantors: 1 }
    ];
  }
  if (method === 'POST' && path === 'loan-requests') {
    return { loanId: 77, accountNo: 'M1001-L3', status: 'Submitted and pending approval' };
  }
  if (path === 'loan-requests') {
    return [
      {
        id: 6,
        accountNo: 'M1001-L3',
        product: 'School Fees Loan',
        shortName: 'SCHF',
        principal: 120_000,
        outstanding: 0,
        nextDueDate: null,
        nextDueAmount: null,
        arrears: 0,
        daysInArrears: 0,
        status: 'Pending approval',
        submittedOn: d(-2)
      }
    ];
  }
  return undefined;
}

const mockBackend: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith(PORTAL_API)) return next(req);
  const path = req.url.slice(PORTAL_API.length).split('?')[0];
  const body = answer(req.method, path, req.body as Record<string, unknown> | null);
  if (body === undefined) {
    return throwError(() => new HttpErrorResponse({ status: 404, url: req.url, error: { message: 'Not found' } })).pipe(
      delay(300)
    );
  }
  return of(new HttpResponse({ status: body === null ? 204 : 200, body })).pipe(delay(350));
};

export const devInterceptors: HttpInterceptorFn[] = [mockBackend];
