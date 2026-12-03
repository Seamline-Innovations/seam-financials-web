/**
 * Copyright (c) Seamline Innovations Ltd. Seam Financials.
 */

/**
 * The member portal API's JSON shapes, exactly as in fineract/custom/seamline/docs/conventions.md, "Member portal (self-service)".
 * Amounts are numbers in KES; dates are `yyyy-MM-dd`.
 */

export interface Me {
  memberNo: string;
  name: string;
  firstName: string;
  /** Masked except the last 3 digits. */
  phone: string | null;
  office: string | null;
  employer: string | null;
  joinedOn: string | null;
}

export interface LoginResponse {
  token: string;
  mustChangePin: boolean;
  member: Me;
}

export interface Account {
  id: number;
  accountNo: string;
  product: string;
  shortName: string;
  balance: number;
  available: number;
}

export interface Shares {
  shares: number;
  value: number;
  minimumShares: number;
  minimumValue: number;
  accountId: number | null;
}

export interface Loan {
  id: number;
  accountNo: string;
  product: string;
  shortName: string;
  principal: number;
  outstanding: number;
  nextDueDate: string | null;
  nextDueAmount: number | null;
  arrears: number;
  daysInArrears: number;
  /** Display words, e.g. "Active", "Pending approval", "Approved", "Closed": shown as given. */
  status: string;
}

export interface Guarantee {
  loanAccountNo: string;
  /** First name and initial. */
  borrower: string;
  amount: number;
  /** Display words, shown as given. */
  loanStatus: string;
}

export interface Summary {
  deposits: Account | null;
  savings: Account[];
  shares: Shares | null;
  loans: Loan[];
  guaranteesGiven: Guarantee[];
  asOf: string;
}

export interface StatementLine {
  date: string;
  description: string;
  reference: string | null;
  debit: number | null;
  credit: number | null;
  balance: number;
}

export interface Statement {
  account: Account;
  opening: number;
  closing: number;
  lines: StatementLine[];
}

export interface ShareLine {
  date: string;
  description: string;
  shares: number;
  amount: number;
}

export interface ShareStatement {
  lines: ShareLine[];
}

export type InstalmentStatus = 'paid' | 'due' | 'overdue' | 'future';

export interface Instalment {
  n: number;
  dueDate: string;
  principal: number;
  interest: number;
  fees: number;
  total: number;
  paid: number;
  status: InstalmentStatus;
}

export interface LoanGuarantor {
  name: string;
  memberNo: string;
  amount: number;
}

export interface LoanTransaction {
  date: string;
  type: string;
  amount: number;
  reference: string | null;
}

export interface LoanDetail extends Loan {
  schedule: Instalment[];
  guarantors: LoanGuarantor[];
  transactions: LoanTransaction[];
}

export type PayTarget = 'deposits' | 'savings' | 'shares' | 'loan';

export interface PayRequest {
  target: PayTarget;
  loanId?: number;
  amount: number;
  phone?: string;
}

export type PayStatus = 'pending' | 'paid' | 'failed' | 'cancelled';

export interface PayStarted {
  paymentId: number | string;
  status: PayStatus;
  message: string;
  /** True on a demo system where M-Pesa is simulated. */
  simulated?: boolean;
}

export interface PayState {
  status: PayStatus;
  receipt?: string | null;
  message: string;
  simulated?: boolean;
}

export interface LoanProduct {
  shortName: string;
  name: string;
  minAmount?: number | null;
  /** This member's maximum. */
  maxAmount: number;
  maxTermMonths: number;
  /** Nominal interest rate, percent a year. */
  rate: number;
  minGuarantors: number;
}

export interface LoanRequest {
  productShortName: string;
  amount: number;
  termMonths: number;
  purpose: string;
  guarantorMemberNos: string[];
}

export interface LoanRequestCreated {
  loanId: number;
  accountNo: string;
  status: string;
}

/** A pending application (`GET loan-requests`): the Loan shape, in submitted or approved-not-disbursed state. */
export interface PendingLoan extends Loan {
  submittedOn?: string | null;
}
