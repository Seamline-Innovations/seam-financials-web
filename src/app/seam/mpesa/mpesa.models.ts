/** Copyright (c) Seamline Innovations Ltd. Seam Financials. */

export type PaymentStatus = 'RECEIVED' | 'POSTED' | 'IN_SUSPENSE' | 'FAILED';
export type RequestStatus = 'SENDING' | 'WAITING' | 'PAID' | 'FAILED' | 'CANCELLED' | 'EXPIRED';

export interface MpesaTotals {
  count: number;
  amount: number;
}

export interface MpesaStatus {
  mode: 'Simulator' | 'Sandbox';
  paybill: string | null;
  stkShortCode: string | null;
  today: { date: string; count: number; amount: number; byStatus: Partial<Record<PaymentStatus, MpesaTotals>> };
  suspense: MpesaTotals;
  failed: MpesaTotals;
}

export interface PostingLine {
  seq: number;
  kind: 'LOAN_REPAYMENT' | 'SAVINGS_DEPOSIT' | 'SUSPENSE_IN' | 'SUSPENSE_OUT';
  label: string;
  accountNo: string | null;
  accountId: number | null;
  amount: number;
  status: 'PENDING' | 'POSTED';
  fineractTransactionId: string | null;
  postedBy: string | null;
  postedAt: string | null;
}

export interface MpesaPayment {
  id: number;
  receipt: string;
  source: 'PAYBILL' | 'STK_PUSH';
  simulated: boolean;
  amount: number;
  paidAt: string;
  paidOn: string;
  accountReference: string | null;
  phone: string | null;
  payerName: string | null;
  status: PaymentStatus;
  clientId: number | null;
  memberNumber: string | null;
  memberName: string | null;
  note: string | null;
  lastError: string | null;
  attempts: number;
  receivedAt: string;
  postedAt: string | null;
  paymentRequestId: number | null;
  allocatedBy: string | null;
  allocatedAt: string | null;
  canAllocate: boolean;
  canRetry: boolean;
  lines: PostingLine[];
}

export interface PaymentRequest {
  id: number;
  clientId: number;
  memberNumber: string | null;
  memberName: string | null;
  reference: string;
  targetLabel: string;
  amount: number;
  phone: string;
  status: RequestStatus;
  simulated: boolean;
  resultCode: string | null;
  resultDescription: string | null;
  receipt: string | null;
  paymentId: number | null;
  paymentStatus: PaymentStatus | null;
  note: string | null;
  requestedBy: string;
  createdAt: string;
  answeredAt: string | null;
}

export interface Member {
  clientId: number;
  memberNumber: string | null;
  name: string;
  mobile: string | null;
  officeId: number;
}

export interface PaymentTarget {
  reference: string;
  label: string;
  kind: 'default' | 'deposits' | 'savings' | 'loan';
  accountId: number | null;
  accountNo: string | null;
}

export interface MemberTargets {
  member: Member;
  phone: string | null;
  targets: PaymentTarget[];
}

/** Fineract's error body: the first user message, else a plain fallback. */
export function errorMessage(error: unknown, fallback = 'Something went wrong. Please try again.'): string {
  const e = error as {
    error?: { defaultUserMessage?: string; errors?: { defaultUserMessage?: string }[] };
    status?: number;
  };
  if (e?.status === 0) {
    return 'The server could not be reached. Check the connection and try again.';
  }
  if (e?.status === 403) {
    return e.error?.defaultUserMessage || 'You do not have permission to do this.';
  }
  return e?.error?.errors?.[0]?.defaultUserMessage || e?.error?.defaultUserMessage || fallback;
}
