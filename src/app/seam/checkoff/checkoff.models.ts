/** Copyright (c) Seamline Innovations Ltd. Seam Financials. */

/** What /seam/checkoff answers. Money is a number in KES; dates are ISO strings; months are yyyy-MM. */

export interface LastBatch {
  id: number;
  reference: string;
  monthName: string;
  remittanceDate: string;
  status: string;
}

export interface EmployerSummary {
  id: number;
  name: string;
  code: string;
  active: boolean;
  members: number;
  lastBatch: LastBatch | null;
}

export interface LoanDemand {
  loanId: number;
  accountNo: string;
  product: string;
  disbursedOn: string | null;
  instalment: number;
  arrears: number;
}

export interface DemandLine {
  clientId: number;
  payrollNumber: string;
  memberNumber: string;
  memberName: string;
  deposit: number;
  shares: number;
  loanInstalments: number;
  loanArrears: number;
  total: number;
  loans: LoanDemand[];
  noDepositAccount: boolean;
}

export interface DemandTotals {
  members: number;
  deposit: number;
  shares: number;
  loanInstalments: number;
  loanArrears: number;
  total: number;
}

export interface DemandSchedule {
  id: number;
  employerId: number;
  employerName: string;
  employerCode: string;
  month: string;
  monthName: string;
  generatedAt: string;
  generatedBy: string;
  lines: DemandLine[];
  totals: DemandTotals;
}

export interface BatchSummary {
  id: number;
  reference: string;
  employerId: number;
  employerName: string;
  employerCode: string;
  monthName: string;
  remittanceDate: string;
  fileName: string;
  uploadedAt: string;
  uploadedBy: string;
  status: string;
  lines: number;
  remitted: number;
  unallocated: number;
  posted: number;
  failed: number;
}

export interface Allocation {
  kind: string;
  label: string;
  accountNo: string;
  demanded: number;
  amount: number;
}

export interface Posting {
  target: string;
  accountNo: string;
  amount: number;
  shares: number;
  receipt: string;
  status: string;
  fineractTransactionId: number | null;
  error: string | null;
  postedAt: string | null;
}

export interface BatchLine {
  id: number;
  lineNo: number;
  payrollNumber: string;
  memberNumber: string | null;
  memberName: string | null;
  amount: number;
  demanded: number;
  unallocated: number;
  status: string;
  note: string | null;
  allocations: Allocation[];
  postings: Posting[];
}

export interface BatchTotals {
  lines: number;
  remitted: number;
  demanded: number;
  unallocated: number;
  toPost: number;
  posted: number;
  failedPostings: number;
  pendingPostings: number;
  byStatus: Record<string, number>;
}

export interface Batch {
  id: number;
  reference: string;
  employerId: number;
  employerName: string;
  employerCode: string;
  month: string;
  monthName: string;
  remittanceDate: string;
  fileName: string;
  uploadedAt: string;
  uploadedBy: string;
  status: string;
  lastPostedAt: string | null;
  totals: BatchTotals;
  lines: BatchLine[];
}

export interface ReconciliationRow {
  payrollNumber: string;
  memberNumber: string;
  memberName: string;
  demanded: number;
  remitted: number;
  posted: number;
  notPosted: number;
  difference: number;
  status: string;
  postingStatus: string;
  problem: string | null;
}

export interface ReconciliationTotals {
  demanded: number;
  receivedInFile: number;
  remittedForMembers: number;
  posted: number;
  notPosted: number;
  unallocated: number;
  difference: number;
}

export interface UnallocatedLine {
  lineNo: number;
  payrollNumber: string;
  amount: number;
  unallocated: number;
  status: string;
  memberNumber: string | null;
  memberName: string | null;
  note: string | null;
}

export interface Reconciliation {
  batch: Batch;
  rows: ReconciliationRow[];
  totals: ReconciliationTotals;
  unallocated: UnallocatedLine[];
}
