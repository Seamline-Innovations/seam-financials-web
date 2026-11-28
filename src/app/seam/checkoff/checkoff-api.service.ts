/** Copyright (c) Seamline Innovations Ltd. Seam Financials. */
import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpContext, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

import { HANDLE_HTTP_ERROR_LOCALLY } from 'app/core/http/error-handler.interceptor';
import { SeamApiService } from '../shared/seam-api.service';
import { Batch, BatchSummary, DemandSchedule, EmployerSummary, Reconciliation } from './checkoff.models';

/**
 * Check-off endpoints (Fineract custom module, /seam/checkoff). Every screen shows its own error state, so these requests ask the
 * global error handler not to pop up a second alert.
 */
@Injectable({ providedIn: 'root' })
export class CheckoffApiService {
  private http = inject(HttpClient);
  private seam = inject(SeamApiService);
  private context = () => new HttpContext().set(HANDLE_HTTP_ERROR_LOCALLY, true);

  employers(): Observable<EmployerSummary[]> {
    return this.http.get<EmployerSummary[]>(this.seam.url('checkoff/employers'), { context: this.context() });
  }

  demand(employerId: number, month: string): Observable<DemandSchedule> {
    return this.http.get<DemandSchedule>(this.seam.url('checkoff/demand'), {
      params: new HttpParams({ fromObject: { employerId, month } }),
      context: this.context()
    });
  }

  refreshDemand(employerId: number, month: string): Observable<DemandSchedule> {
    return this.http.post<DemandSchedule>(
      this.seam.url('checkoff/demand/refresh'),
      { employerId, month },
      { context: this.context() }
    );
  }

  demandExcel(employerId: number, month: string): Observable<Blob> {
    return this.http.get(this.seam.url('checkoff/demand/excel'), {
      params: new HttpParams({ fromObject: { employerId, month } }),
      responseType: 'blob',
      context: this.context()
    });
  }

  batches(employerId?: number): Observable<BatchSummary[]> {
    const params = employerId ? new HttpParams({ fromObject: { employerId } }) : undefined;
    return this.http.get<BatchSummary[]>(this.seam.url('checkoff/remittances'), { params, context: this.context() });
  }

  upload(file: File, employerId: number, month: string, remittanceDate: string): Observable<Batch> {
    const form = new FormData();
    form.append('file', file, file.name);
    form.append('employerId', String(employerId));
    form.append('month', month);
    form.append('remittanceDate', remittanceDate);
    return this.http.post<Batch>(this.seam.url('checkoff/remittances'), form, { context: this.context() });
  }

  batch(id: number): Observable<Batch> {
    return this.http.get<Batch>(this.seam.url(`checkoff/remittances/${id}`), { context: this.context() });
  }

  post(id: number): Observable<Batch> {
    return this.http.post<Batch>(this.seam.url(`checkoff/remittances/${id}/post`), {}, { context: this.context() });
  }

  discard(id: number): Observable<Batch> {
    return this.http.post<Batch>(this.seam.url(`checkoff/remittances/${id}/discard`), {}, { context: this.context() });
  }

  reconciliation(id: number): Observable<Reconciliation> {
    return this.http.get<Reconciliation>(this.seam.url(`checkoff/remittances/${id}/reconciliation`), {
      context: this.context()
    });
  }

  reconciliationExcel(id: number): Observable<Blob> {
    return this.http.get(this.seam.url(`checkoff/remittances/${id}/reconciliation/excel`), {
      responseType: 'blob',
      context: this.context()
    });
  }
}

/** Plain words for a failed request: the server's own message when it sent one. */
export async function errorMessage(error: unknown): Promise<string> {
  if (error instanceof HttpErrorResponse) {
    let body: any = error.error;
    if (body instanceof Blob) {
      try {
        body = JSON.parse(await body.text());
      } catch {
        body = null;
      }
    }
    const message = body?.errors?.[0]?.defaultUserMessage ?? body?.defaultUserMessage;
    if (message) {
      return message;
    }
    if (error.status === 0) {
      return 'The server could not be reached. Check your connection and try again.';
    }
    if (error.status === 401 || error.status === 403) {
      return 'Your user is not allowed to do this. Ask the administrator for the check-off permission.';
    }
    return `Something went wrong (error ${error.status}). Try again.`;
  }
  return 'Something went wrong. Try again.';
}

/** Saves a downloaded file under the given name. */
export function saveBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
