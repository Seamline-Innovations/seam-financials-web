/** Copyright (c) Seamline Innovations Ltd. Seam Financials. */
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { SeamApiService } from '../shared/seam-api.service';
import { Member, MemberTargets, MpesaPayment, MpesaStatus, PaymentRequest } from './mpesa.models';

/** Seam M-Pesa endpoints (Fineract custom module, /seam/mpesa/...). */
@Injectable({ providedIn: 'root' })
export class MpesaService {
  private api = inject(SeamApiService);

  status(): Observable<MpesaStatus> {
    return this.api.get<MpesaStatus>('mpesa/status');
  }

  members(q: string): Observable<Member[]> {
    return this.api.get<Member[]>('mpesa/members', { q });
  }

  targets(clientId: number): Observable<MemberTargets> {
    return this.api.get<MemberTargets>(`mpesa/members/${clientId}/targets`);
  }

  payments(filter: Record<string, string | number> = {}): Observable<MpesaPayment[]> {
    return this.api.get<MpesaPayment[]>('mpesa/payments', filter);
  }

  payment(id: number): Observable<MpesaPayment> {
    return this.api.get<MpesaPayment>(`mpesa/payments/${id}`);
  }

  requests(limit = 20): Observable<PaymentRequest[]> {
    return this.api.get<PaymentRequest[]>('mpesa/requests', { limit });
  }

  request(id: number): Observable<{ request: PaymentRequest; payment: MpesaPayment | null }> {
    return this.api.get<{ request: PaymentRequest; payment: MpesaPayment | null }>(`mpesa/requests/${id}`);
  }

  sendPrompt(body: {
    clientId: number;
    reference: string;
    amount: number;
    phone: string;
    simulateOutcome?: string;
  }): Observable<PaymentRequest> {
    return this.api.post<PaymentRequest>('mpesa/requests', body);
  }

  simulatePaybill(body: {
    accountNumber: string;
    amount: number;
    phone: string;
  }): Observable<{ mode: string; payment?: MpesaPayment; message?: string }> {
    return this.api.post<{ mode: string; payment?: MpesaPayment; message?: string }>('mpesa/simulate-paybill', body);
  }

  allocate(id: number, clientId: number, reference: string): Observable<MpesaPayment> {
    return this.api.post<MpesaPayment>(`mpesa/payments/${id}/allocate`, { clientId, reference });
  }

  retry(id: number): Observable<MpesaPayment> {
    return this.api.post<MpesaPayment>(`mpesa/payments/${id}/retry`, {});
  }
}
