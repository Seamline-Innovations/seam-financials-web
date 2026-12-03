/**
 * Copyright (c) Seamline Innovations Ltd. Seam Financials.
 */
import { Injectable, computed, inject, signal } from '@angular/core';
import { Subscription } from 'rxjs';
import { errorText } from './errors';
import { Account, Summary } from './portal.models';
import { PortalApiService } from './portal-api.service';

/** The member's balances and loans (`GET summary`), shared by Home, Pay, Loans, Statements and Guarantees. */
@Injectable({ providedIn: 'root' })
export class SummaryStore {
  private api = inject(PortalApiService);
  private sub: Subscription | null = null;
  private readonly _data = signal<Summary | null>(null);
  private readonly _loading = signal(false);
  private readonly _error = signal<string | null>(null);

  readonly data = this._data.asReadonly();
  readonly loading = this._loading.asReadonly();
  readonly error = this._error.asReadonly();

  /** Deposits first, then each savings account: what a statement can be shown for. */
  readonly accounts = computed<{ kind: 'deposits' | 'savings'; account: Account }[]>(() => {
    const s = this._data();
    if (!s) {
      return [];
    }
    return [
      ...(s.deposits ? [{ kind: 'deposits' as const, account: s.deposits }] : []),
      ...s.savings.map((account) => ({ kind: 'savings' as const, account }))
    ];
  });

  /** Loads once; later calls reuse what is there unless `force`. */
  load(force = false): void {
    if (!force && (this._data() || this._loading())) {
      return;
    }
    this.sub?.unsubscribe();
    this._loading.set(true);
    this._error.set(null);
    this.sub = this.api.summary().subscribe({
      next: (s) => {
        this._data.set(normalise(s));
        this._loading.set(false);
      },
      error: (e: unknown) => {
        this._error.set(errorText(e));
        this._loading.set(false);
      }
    });
  }

  clear(): void {
    this.sub?.unsubscribe();
    this._data.set(null);
    this._error.set(null);
    this._loading.set(false);
  }
}

/** Lists the server may leave out become empty lists. */
function normalise(s: Summary): Summary {
  return {
    ...s,
    savings: s.savings ?? [],
    loans: s.loans ?? [],
    guaranteesGiven: s.guaranteesGiven ?? []
  };
}
