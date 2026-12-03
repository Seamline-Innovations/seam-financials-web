/**
 * Copyright (c) Seamline Innovations Ltd. Seam Financials.
 */
import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { PORTAL_API } from './portal-api.service';
import { SessionService } from './session.service';

/** When the portal last talked to the server; the server ends a session after 10 minutes without a request. */
@Injectable({ providedIn: 'root' })
export class RequestClock {
  last = Date.now();
}

/** Calls where a 401 is an answer about the PIN, not an ended session. */
const PIN_CALLS = [
  'auth/login',
  'auth/change-pin'
];

/**
 * Adds `Authorization: Bearer <token>` to portal calls. A 401 elsewhere means the session ended on the server (10 minutes
 * without a request, 12 hours in all, or staff disabled access): the member goes back to sign-in with a clear message.
 * A 403 `{mustChangePin: true}` means the one-time PIN is still in use: the member goes to "Set your PIN".
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const session = inject(SessionService);
  const router = inject(Router);
  const clock = inject(RequestClock);
  const portal = req.url.startsWith(PORTAL_API);
  const token = session.token();
  if (portal) {
    clock.last = Date.now();
  }
  const sent = portal && token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;
  return next(sent).pipe(
    catchError((error: unknown) => {
      const pinCall = PIN_CALLS.some((p) => req.url === PORTAL_API + p);
      if (portal && !pinCall && error instanceof HttpErrorResponse && session.signedIn()) {
        if (error.status === 401) {
          session.end('expired');
          void router.navigate(['/sign-in']);
        } else if (error.status === 403 && (error.error as { mustChangePin?: boolean } | null)?.mustChangePin) {
          session.requirePinChange();
          void router.navigate(['/set-pin']);
        }
      }
      return throwError(() => error);
    })
  );
};
