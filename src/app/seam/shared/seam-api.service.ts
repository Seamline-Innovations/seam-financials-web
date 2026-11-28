/**
 * Copyright (c) Seamline Innovations Ltd. Seam Financials.
 */
import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

/**
 * Calls Seam Financials' SACCO endpoints, which are Fineract custom modules under Fineract's own API (/fineract-provider/api/v1/seam/...).
 * Paths are relative, so the app's interceptors prefix Fineract's API address and add the signed-in user's Authorization and tenant
 * headers, exactly as for any other Fineract call.
 */
@Injectable({ providedIn: 'root' })
export class SeamApiService {
  private http = inject(HttpClient);

  url(path: string): string {
    return `/seam/${path.replace(/^\//, '')}`;
  }

  get<T>(path: string, params?: Record<string, string | number | boolean>): Observable<T> {
    return this.http.get<T>(this.url(path), { params: params ? new HttpParams({ fromObject: params }) : undefined });
  }

  post<T>(path: string, body: unknown): Observable<T> {
    return this.http.post<T>(this.url(path), body);
  }

  /** Multipart upload (e.g. a remittance file). */
  upload<T>(path: string, file: File, fields: Record<string, string> = {}): Observable<T> {
    const form = new FormData();
    form.append('file', file, file.name);
    Object.entries(fields).forEach(
      ([
        k,
        v
      ]) => form.append(k, v)
    );
    return this.http.post<T>(this.url(path), form);
  }

  /** A file the server builds (Excel, CSV). */
  download(path: string, params?: Record<string, string | number | boolean>): Observable<Blob> {
    return this.http.get(this.url(path), {
      params: params ? new HttpParams({ fromObject: params }) : undefined,
      responseType: 'blob'
    });
  }
}
