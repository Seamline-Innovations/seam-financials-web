/**
 * Copyright (c) Seamline Innovations Ltd. Seam Financials.
 */
import { DOCUMENT } from '@angular/common';
import { Injectable, inject, signal } from '@angular/core';
import { MatDialog, MatDialogRef } from '@angular/material/dialog';
import { AuthService } from './auth.service';
import { RequestClock } from './auth.interceptor';
import { PortalApiService } from './portal-api.service';
import { IdleDialogComponent } from '../shared/idle-dialog.component';

export const IDLE_LIMIT_MS = 10 * 60_000;
export const IDLE_WARNING_MS = 60_000;
/** While the member is active but the portal has not called the server for this long, it refreshes the session. */
const KEEP_ALIVE_MS = 4 * 60_000;
const ACTIVITY = [
  'pointerdown',
  'keydown',
  'touchstart',
  'scroll',
  'wheel'
] as const;

/**
 * Signs the member out after 10 minutes without touching the portal, with a one-minute warning first. Activity keeps the
 * server session alive too, because the server ends a session after 10 minutes without a request.
 */
@Injectable({ providedIn: 'root' })
export class IdleService {
  private auth = inject(AuthService);
  private api = inject(PortalApiService);
  private clock = inject(RequestClock);
  private dialog = inject(MatDialog);
  private document = inject(DOCUMENT);

  /** Seconds left, shown in the warning. */
  readonly secondsLeft = signal(60);
  private lastActivity = Date.now();
  private timer: ReturnType<typeof setInterval> | null = null;
  private warning: MatDialogRef<IdleDialogComponent, boolean> | null = null;
  private readonly onActivity = () => {
    if (this.warning) {
      return;
    }
    this.lastActivity = Date.now();
    if (Date.now() - this.clock.last > KEEP_ALIVE_MS) {
      this.clock.last = Date.now();
      this.api.me().subscribe({ error: () => undefined });
    }
  };

  start(): void {
    if (this.timer) {
      return;
    }
    this.lastActivity = Date.now();
    ACTIVITY.forEach((e) => this.document.addEventListener(e, this.onActivity, { passive: true, capture: true }));
    this.timer = setInterval(() => this.tick(), 1000);
  }

  stop(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    ACTIVITY.forEach((e) => this.document.removeEventListener(e, this.onActivity, { capture: true }));
    this.warning?.close();
    this.warning = null;
  }

  private tick(): void {
    const idle = Date.now() - this.lastActivity;
    if (idle >= IDLE_LIMIT_MS) {
      this.stop();
      this.auth.signOut('idle');
      return;
    }
    if (idle >= IDLE_LIMIT_MS - IDLE_WARNING_MS) {
      this.secondsLeft.set(Math.max(0, Math.ceil((IDLE_LIMIT_MS - idle) / 1000)));
      if (!this.warning) {
        this.warning = this.dialog.open(IdleDialogComponent, {
          width: '360px',
          maxWidth: 'calc(100vw - 32px)',
          disableClose: true,
          role: 'alertdialog',
          ariaLabelledBy: 'idle-title',
          data: { secondsLeft: this.secondsLeft.asReadonly() }
        });
        this.warning.afterClosed().subscribe((stay) => {
          this.warning = null;
          if (stay) {
            this.lastActivity = Date.now();
            this.clock.last = Date.now();
            this.api.me().subscribe({ error: () => undefined });
          } else if (stay === false) {
            this.stop();
            this.auth.signOut('signed-out');
          }
        });
      }
    }
  }
}
