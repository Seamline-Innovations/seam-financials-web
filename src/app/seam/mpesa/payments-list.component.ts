/** Copyright (c) Seamline Innovations Ltd. Seam Financials. */
import { SeamPageHeaderComponent } from '../shared/seam-page-header.component';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatCardModule } from '@angular/material/card';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ActivatedRoute } from '@angular/router';

import { AllocateDialogComponent } from './allocate-dialog.component';
import { MpesaPayment, errorMessage } from './mpesa.models';
import { MpesaService } from './mpesa.service';
import { PaymentRowComponent } from './payment-card.component';

/** Payments (filter by status, date, member), and the suspense queue (route data suspense: true) with Allocate. */
@Component({
  selector: 'mifosx-seam-mpesa-payments',
  standalone: true,
  imports: [
    SeamPageHeaderComponent,
    FormsModule,
    MatButtonModule,
    MatButtonToggleModule,
    MatCardModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressBarModule,
    PaymentRowComponent
  ],
  template: `
    <div class="page">
      <mifosx-seam-page-header
        [description]="
          suspense
            ? 'Receipts whose account number matched no member or account. They sit in M-Pesa suspense (GL 2200) until you allocate them.'
            : 'Every M-Pesa receipt: where it was posted, and anything still to resolve.'
        "
      ></mifosx-seam-page-header>
      <mat-card>
        <mat-card-content>
          @if (!suspense) {
            <div class="filters">
              <mat-button-toggle-group [(ngModel)]="status" (change)="load()" aria-label="Status">
                <mat-button-toggle value="">All</mat-button-toggle>
                <mat-button-toggle value="POSTED">Posted</mat-button-toggle>
                <mat-button-toggle value="IN_SUSPENSE">Suspense</mat-button-toggle>
                <mat-button-toggle value="FAILED">Failed</mat-button-toggle>
              </mat-button-toggle-group>
              <mat-form-field appearance="outline" subscriptSizing="dynamic">
                <mat-label>From</mat-label>
                <input matInput type="date" [(ngModel)]="from" (change)="load()" />
              </mat-form-field>
              <mat-form-field appearance="outline" subscriptSizing="dynamic">
                <mat-label>To</mat-label>
                <input matInput type="date" [(ngModel)]="to" (change)="load()" />
              </mat-form-field>
              <mat-form-field appearance="outline" subscriptSizing="dynamic">
                <mat-label>Member or receipt</mat-label>
                <input
                  matInput
                  [(ngModel)]="member"
                  (keyup.enter)="load()"
                  (blur)="load()"
                  placeholder="M1001, name, receipt"
                />
              </mat-form-field>
            </div>
          }
          @if (loading()) {
            <mat-progress-bar mode="indeterminate"></mat-progress-bar>
          }
          @if (error()) {
            <p class="error" role="alert">
              {{ error() }}
              <button mat-button type="button" (click)="load()">Try again</button>
            </p>
          } @else if (!loading() && payments().length === 0) {
            <p class="empty">
              {{
                suspense
                  ? 'Nothing in suspense. Every receipt has found its member.'
                  : 'No payments match these filters.'
              }}
            </p>
          }
          @for (p of payments(); track p.id) {
            <mifosx-seam-mpesa-payment-row
              [payment]="p"
              (allocate)="allocate($event)"
              (retry)="retry($event)"
            ></mifosx-seam-mpesa-payment-row>
          }
        </mat-card-content>
      </mat-card>
    </div>
  `,
  styles: [
    `
      .page {
        max-width: 78rem;
        width: 90%;
        margin: 0 auto;
        padding: 16px 0;
      }
      .lead {
        opacity: 0.75;
      }
      .filters {
        display: flex;
        flex-wrap: wrap;
        gap: 12px;
        align-items: center;
        margin-bottom: 8px;
      }
      .filters mat-form-field {
        flex: 1 1 160px;
      }
      mat-button-toggle-group {
        flex-wrap: wrap;
      }
      .empty {
        opacity: 0.75;
        padding: 24px 0;
        text-align: center;
      }
      .error {
        color: #b3261e;
      }
      :host-context(.dark-theme) .error {
        color: #ffb4ab;
      }
    `
  ]
})
export class PaymentsListComponent {
  private mpesa = inject(MpesaService);
  private dialog = inject(MatDialog);
  private snack = inject(MatSnackBar);
  readonly suspense = inject(ActivatedRoute).snapshot.data['suspense'] === true;
  readonly payments = signal<MpesaPayment[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  status = '';
  from = '';
  to = '';
  member = '';
  private lastQuery = '';

  constructor() {
    this.load(true);
  }

  load(force = false): void {
    const filter: Record<string, string | number> = { limit: 200 };
    if (this.suspense) {
      filter['status'] = 'IN_SUSPENSE,FAILED';
    } else {
      if (this.status) filter['status'] = this.status;
      if (this.from) filter['from'] = this.from;
      if (this.to) filter['to'] = this.to;
      if (this.member.trim()) filter['member'] = this.member.trim();
    }
    const key = JSON.stringify(filter);
    if (!force && key === this.lastQuery) {
      return;
    }
    this.lastQuery = key;
    this.loading.set(true);
    this.error.set(null);
    this.mpesa.payments(filter).subscribe({
      next: (list) => {
        this.payments.set(list);
        this.loading.set(false);
      },
      error: (e) => {
        this.error.set(errorMessage(e, 'Payments could not be loaded.'));
        this.loading.set(false);
      }
    });
  }

  allocate(p: MpesaPayment): void {
    this.dialog
      .open(AllocateDialogComponent, { data: p, width: '560px', maxWidth: '95vw' })
      .afterClosed()
      .subscribe((done?: MpesaPayment) => {
        if (done) {
          this.snack.open(`${done.receipt} posted to ${done.memberNumber}.`, 'OK', { duration: 5000 });
          this.load(true);
        }
      });
  }

  retry(p: MpesaPayment): void {
    this.mpesa.retry(p.id).subscribe({
      next: (r) => {
        this.snack.open(
          r.status === 'FAILED'
            ? `Still failing: ${r.lastError}`
            : `${r.receipt} is now ${r.status === 'POSTED' ? 'posted' : 'in suspense'}.`,
          'OK',
          {
            duration: 6000
          }
        );
        this.load(true);
      },
      error: (e) => this.snack.open(errorMessage(e, 'Retry failed.'), 'OK', { duration: 6000 })
    });
  }
}
