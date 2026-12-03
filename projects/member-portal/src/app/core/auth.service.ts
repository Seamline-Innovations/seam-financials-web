/**
 * Copyright (c) Seamline Innovations Ltd. Seam Financials.
 */
import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { LoginResponse } from './portal.models';
import { PortalApiService } from './portal-api.service';
import { SessionService, SignOutReason } from './session.service';
import { SummaryStore } from './summary.store';

/** Signing in and out. */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private api = inject(PortalApiService);
  private session = inject(SessionService);
  private store = inject(SummaryStore);
  private router = inject(Router);

  signIn(memberNo: string, pin: string): Observable<LoginResponse> {
    return this.api.login(memberNo.trim().toUpperCase(), pin).pipe(
      tap((r) => {
        this.store.clear();
        this.session.start(r.token, r.member, r.mustChangePin, pin);
      })
    );
  }

  /** Ends the session on the server (best effort) and here, then shows sign-in with the reason. */
  signOut(reason: SignOutReason = 'signed-out'): void {
    if (this.session.signedIn()) {
      this.api.logout().subscribe({ error: () => undefined });
    }
    this.session.end(reason);
    this.store.clear();
    void this.router.navigate(['/sign-in']);
  }
}
