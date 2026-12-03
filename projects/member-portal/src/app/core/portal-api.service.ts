/**
 * Copyright (c) Seamline Innovations Ltd. Seam Financials.
 */
import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  LoanDetail,
  LoanProduct,
  LoanRequest,
  LoanRequestCreated,
  LoginResponse,
  Me,
  PayRequest,
  PayStarted,
  PayState,
  PendingLoan,
  ShareStatement,
  Statement,
  Summary
} from './portal.models';

/** Where the member portal API lives. nginx adds the tenant header; the auth interceptor adds the bearer token. */
export const PORTAL_API = '/fineract-provider/api/v1/seam/portal/';

/** The member portal endpoints (conventions.md, "Member portal (self-service)"). */
@Injectable({ providedIn: 'root' })
export class PortalApiService {
  private http = inject(HttpClient);

  login(memberNo: string, pin: string): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(PORTAL_API + 'auth/login', { memberNo, pin });
  }

  changePin(currentPin: string, newPin: string): Observable<void> {
    return this.http.post<void>(PORTAL_API + 'auth/change-pin', { currentPin, newPin });
  }

  logout(): Observable<void> {
    return this.http.post<void>(PORTAL_API + 'auth/logout', {});
  }

  me(): Observable<Me> {
    return this.http.get<Me>(PORTAL_API + 'me');
  }

  summary(): Observable<Summary> {
    return this.http.get<Summary>(PORTAL_API + 'summary');
  }

  statement(accountId: number, from: string, to: string): Observable<Statement> {
    return this.http.get<Statement>(`${PORTAL_API}savings/${accountId}/statement`, {
      params: new HttpParams({ fromObject: { from, to } })
    });
  }

  shareStatement(): Observable<ShareStatement> {
    return this.http.get<ShareStatement>(PORTAL_API + 'shares/statement');
  }

  loan(loanId: number): Observable<LoanDetail> {
    return this.http.get<LoanDetail>(`${PORTAL_API}loans/${loanId}`);
  }

  pay(request: PayRequest): Observable<PayStarted> {
    return this.http.post<PayStarted>(PORTAL_API + 'pay', request);
  }

  payment(paymentId: number | string): Observable<PayState> {
    return this.http.get<PayState>(`${PORTAL_API}pay/${encodeURIComponent(String(paymentId))}`);
  }

  loanProducts(): Observable<LoanProduct[]> {
    return this.http.get<LoanProduct[]>(PORTAL_API + 'loan-products');
  }

  requestLoan(request: LoanRequest): Observable<LoanRequestCreated> {
    return this.http.post<LoanRequestCreated>(PORTAL_API + 'loan-requests', request);
  }

  loanRequests(): Observable<PendingLoan[]> {
    return this.http.get<PendingLoan[]>(PORTAL_API + 'loan-requests');
  }
}
