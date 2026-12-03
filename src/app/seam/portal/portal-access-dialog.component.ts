/**
 * Copyright (c) Seamline Innovations Ltd. Seam Financials.
 */
import { Clipboard } from '@angular/cdk/clipboard';
import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { HasPermissionDirective } from 'app/directives/has-permission/has-permission.directive';
import { ConfirmDialogComponent, ConfirmDialogData } from '../checkoff/confirm-dialog.component';
import { SeamApiService } from '../shared/seam-api.service';

/** Who the dialog is about. */
export interface PortalAccessDialogData {
  clientId: number;
  name: string;
  memberNumber?: string | null;
}

/** `GET seam/portal-access/{clientId}` (conventions.md, "Member portal"). */
export interface PortalAccess {
  enabled: boolean;
  status: 'none' | 'pin-issued' | 'active' | 'locked' | 'disabled';
  lastSignIn: string | null;
  lockedUntil: string | null;
  portalUrl: string | null;
}

const STATUS: Record<PortalAccess['status'], string> = {
  none: 'No access yet',
  'pin-issued': 'One-time PIN issued, not used yet',
  active: 'Active',
  locked: 'Locked after wrong PINs',
  disabled: 'Disabled'
};

/** Staff see and manage a member's self-service portal access: status, one-time PIN, disable. */
@Component({
  selector: 'mifosx-seam-portal-access-dialog',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    DatePipe,
    MatButtonModule,
    MatDialogModule,
    MatIconModule,
    MatProgressBarModule,
    HasPermissionDirective
  ],
  template: `
    <h2 mat-dialog-title>Portal access</h2>
    <mat-dialog-content>
      <p class="who">
        <strong>{{ data.name }}</strong
        >{{ data.memberNumber ? ' · ' + data.memberNumber : '' }}
      </p>
      @if (busy()) {
        <mat-progress-bar mode="indeterminate"></mat-progress-bar>
      }
      @if (error()) {
        <p class="error" role="alert">{{ error() }}</p>
      }

      @if (pin(); as p) {
        <div class="pin-box" role="status">
          <div class="pin-label">One-time PIN</div>
          <div class="pin" aria-live="polite">{{ p }}</div>
          <button mat-stroked-button type="button" (click)="copy(p)">
            <mat-icon>{{ copied() ? 'check' : 'content_copy' }}</mat-icon>
            {{ copied() ? 'Copied' : 'Copy PIN' }}
          </button>
        </div>
        <p class="note">
          Give this PIN to the member in person. They will choose their own PIN when they first sign in.
        </p>
        <p>
          Portal link: <a [href]="portalUrl()" target="_blank" rel="noopener">{{ portalUrl() }}</a>
        </p>
        <p class="muted">The PIN is shown only once. It is not stored and cannot be shown again.</p>
      } @else if (access(); as a) {
        <dl>
          <dt>Status</dt>
          <dd>{{ statusText(a) }}</dd>
          @if (a.status === 'locked' && a.lockedUntil) {
            <dt>Locked until</dt>
            <dd>{{ a.lockedUntil | date: 'd MMM y, HH:mm' }}</dd>
          }
          <dt>Last sign-in</dt>
          <dd>{{ a.lastSignIn ? (a.lastSignIn | date: 'd MMM y, HH:mm') : 'Never' }}</dd>
          <dt>Portal link</dt>
          <dd>
            <a [href]="portalUrl()" target="_blank" rel="noopener">{{ portalUrl() }}</a>
          </dd>
        </dl>
        @if (a.status === 'locked') {
          <p class="muted">Issuing a new one-time PIN also unlocks the access.</p>
        }
      }
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      @if (access() && !pin()) {
        @if (access()!.enabled && access()!.status !== 'none') {
          <button
            mat-button
            type="button"
            *mifosxHasPermission="'DISABLE_SEAM_PORTALACCESS'"
            (click)="disable()"
            [disabled]="busy()"
          >
            Disable access
          </button>
        }
        <button
          mat-flat-button
          color="primary"
          type="button"
          *mifosxHasPermission="'ISSUEPIN_SEAM_PORTALACCESS'"
          (click)="issuePin()"
          [disabled]="busy()"
        >
          <mat-icon>pin</mat-icon>
          Issue one-time PIN
        </button>
      }
      <button mat-button type="button" mat-dialog-close>{{ pin() ? 'Done' : 'Close' }}</button>
    </mat-dialog-actions>
  `,
  styles: [
    `
      .who {
        margin: 0 0 12px;
      }
      dl {
        display: grid;
        grid-template-columns: max-content auto;
        gap: 8px 24px;
        margin: 0;
      }
      dt {
        opacity: 0.75;
      }
      dd {
        margin: 0;
        font-weight: 500;
        overflow-wrap: anywhere;
      }
      .pin-box {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 8px;
        padding: 16px;
        border-radius: 4px;
        border: 1px dashed currentcolor;
      }
      .pin-label {
        opacity: 0.75;
      }
      .pin {
        font-family: 'Roboto Mono', monospace;
        font-size: 40px;
        font-weight: 500;
        letter-spacing: 8px;
      }
      .note {
        font-weight: 500;
      }
      .muted {
        opacity: 0.75;
      }
      .error {
        color: #c62828;
      }
    `
  ]
})
export class PortalAccessDialogComponent {
  readonly data = inject<PortalAccessDialogData>(MAT_DIALOG_DATA);
  private api = inject(SeamApiService);
  private dialog = inject(MatDialog);
  private clipboard = inject(Clipboard);

  readonly access = signal<PortalAccess | null>(null);
  readonly pin = signal<string | null>(null);
  readonly busy = signal(false);
  readonly error = signal<string | null>(null);
  readonly copied = signal(false);
  private issuedUrl = signal<string | null>(null);

  constructor() {
    this.load();
  }

  portalUrl(): string {
    return this.issuedUrl() || this.access()?.portalUrl || `${location.origin}/member/`;
  }

  statusText(a: PortalAccess): string {
    return STATUS[a.status] ?? a.status;
  }

  load(): void {
    this.busy.set(true);
    this.error.set(null);
    this.api.get<PortalAccess>(`portal-access/${this.data.clientId}`).subscribe({
      next: (a) => {
        this.access.set(a);
        this.busy.set(false);
      },
      error: (e: unknown) => this.fail(e, 'Could not load the portal access.')
    });
  }

  issuePin(): void {
    const again = this.access()?.status !== 'none';
    this.confirm({
      title: 'Issue a one-time PIN?',
      message: again
        ? `${this.data.name}'s current PIN stops working, and any lock is lifted. Give the new one-time PIN to the member in person.`
        : `${this.data.name} can then sign in to the member portal. Give the one-time PIN to the member in person.`,
      confirm: 'Issue PIN'
    }).subscribe((yes) => {
      if (!yes) {
        return;
      }
      this.busy.set(true);
      this.error.set(null);
      this.api
        .post<{ oneTimePin: string; portalUrl: string }>(`portal-access/${this.data.clientId}/issue-pin`, {})
        .subscribe({
          next: (r) => {
            this.busy.set(false);
            this.issuedUrl.set(r.portalUrl);
            this.pin.set(r.oneTimePin);
          },
          error: (e: unknown) => this.fail(e, 'Could not issue a PIN.')
        });
    });
  }

  disable(): void {
    this.confirm({
      title: 'Disable portal access?',
      message: `${this.data.name} is signed out at once and cannot sign in until staff issue a new one-time PIN.`,
      confirm: 'Disable access'
    }).subscribe((yes) => {
      if (!yes) {
        return;
      }
      this.busy.set(true);
      this.error.set(null);
      this.api.post<void>(`portal-access/${this.data.clientId}/disable`, {}).subscribe({
        next: () => this.load(),
        error: (e: unknown) => this.fail(e, 'Could not disable the access.')
      });
    });
  }

  copy(pin: string): void {
    this.copied.set(this.clipboard.copy(pin));
  }

  private confirm(data: ConfirmDialogData) {
    return this.dialog
      .open<ConfirmDialogComponent, ConfirmDialogData, boolean>(ConfirmDialogComponent, { data, width: '420px' })
      .afterClosed();
  }

  private fail(e: unknown, fallback: string): void {
    this.busy.set(false);
    const body = (e as { error?: { defaultUserMessage?: string; message?: string } })?.error;
    this.error.set(body?.defaultUserMessage || body?.message || fallback);
  }
}
