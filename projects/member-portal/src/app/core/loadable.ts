/**
 * Copyright (c) Seamline Innovations Ltd. Seam Financials.
 */
import { DestroyRef, Signal, inject, signal } from '@angular/core';
import { Observable, Subscription } from 'rxjs';
import { errorText } from './errors';

/** One server read with its loading, error and data states as signals, and a retry. Create it in an injection context. */
export interface Loadable<T> {
  readonly data: Signal<T | null>;
  readonly loading: Signal<boolean>;
  readonly error: Signal<string | null>;
  load(): void;
}

export function loadable<T>(source: () => Observable<T>, options: { immediate?: boolean } = {}): Loadable<T> {
  const data = signal<T | null>(null);
  const loading = signal(false);
  const error = signal<string | null>(null);
  let sub: Subscription | null = null;
  inject(DestroyRef).onDestroy(() => sub?.unsubscribe());

  const load = () => {
    sub?.unsubscribe();
    loading.set(true);
    error.set(null);
    sub = source().subscribe({
      next: (value) => {
        data.set(value);
        loading.set(false);
      },
      error: (e: unknown) => {
        error.set(errorText(e));
        loading.set(false);
      }
    });
  };
  if (options.immediate !== false) {
    load();
  }
  return { data: data.asReadonly(), loading: loading.asReadonly(), error: error.asReadonly(), load };
}
