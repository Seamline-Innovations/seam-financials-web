/**
 * Copyright (c) Seamline Innovations Ltd. Seam Financials.
 */
import { Injectable, computed, signal } from '@angular/core';
import { Me } from './portal.models';

const KEY = 'seam.portal.session';

interface Stored {
  token: string;
  mustChangePin: boolean;
  member: Me;
}

/** Why the member is back on the sign-in page, shown there once. */
export type SignOutReason = 'expired' | 'idle' | 'signed-out' | 'pin-changed';

/**
 * The member's session: the bearer token and who they are. Kept in sessionStorage (gone when the tab closes), never
 * localStorage, so a shared phone does not stay signed in.
 */
@Injectable({ providedIn: 'root' })
export class SessionService {
  private readonly state = signal<Stored | null>(read());
  /** Why the last session ended; read once by the sign-in page. */
  private reason: SignOutReason | null = null;
  /** The one-time PIN just used to sign in, kept in memory only so "Set your PIN" need not ask for it again. */
  private oneTimePin: string | null = null;

  readonly member = computed(() => this.state()?.member ?? null);
  readonly signedIn = computed(() => !!this.state());
  readonly mustChangePin = computed(() => !!this.state()?.mustChangePin);

  token(): string | null {
    return this.state()?.token ?? null;
  }

  start(token: string, member: Me, mustChangePin: boolean, pinUsed: string): void {
    this.reason = null;
    this.oneTimePin = mustChangePin ? pinUsed : null;
    this.save({ token, member, mustChangePin });
  }

  pinChanged(): void {
    const s = this.state();
    this.oneTimePin = null;
    if (s) {
      this.save({ ...s, mustChangePin: false });
    }
  }

  /** The server says the one-time PIN must still be replaced (403 `{mustChangePin: true}`). */
  requirePinChange(): void {
    const s = this.state();
    if (s && !s.mustChangePin) {
      this.save({ ...s, mustChangePin: true });
    }
  }

  updateMember(member: Me): void {
    const s = this.state();
    if (s) {
      this.save({ ...s, member });
    }
  }

  takeOneTimePin(): string | null {
    return this.oneTimePin;
  }

  end(reason: SignOutReason): void {
    this.reason = reason;
    this.oneTimePin = null;
    this.state.set(null);
    try {
      sessionStorage.removeItem(KEY);
    } catch {
      // Storage unavailable (private mode): nothing to clear.
    }
  }

  takeReason(): SignOutReason | null {
    const r = this.reason;
    this.reason = null;
    return r;
  }

  private save(s: Stored): void {
    this.state.set(s);
    try {
      sessionStorage.setItem(KEY, JSON.stringify(s));
    } catch {
      // Storage unavailable: the session lives in memory for this page only.
    }
  }
}

function read(): Stored | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    const s = raw ? (JSON.parse(raw) as Stored) : null;
    return s && typeof s.token === 'string' && s.member ? s : null;
  } catch {
    return null;
  }
}
