/** Copyright (c) Seamline Innovations Ltd. Seam Financials. */
import { SeamPageHeaderComponent } from '../shared/seam-page-header.component';
import { DecimalPipe } from '@angular/common';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { RouterLink } from '@angular/router';
import { forkJoin, startWith, switchMap, timer } from 'rxjs';

import { MpesaPayment, MpesaStatus, errorMessage } from './mpesa.models';
import { MpesaService } from './mpesa.service';
import { PaymentRowComponent } from './payment-card.component';

/** M-Pesa home: mode, today's totals, what needs attention, recent payments (refreshes itself every 10 seconds). */
@Component({
  selector: 'mifosx-seam-mpesa-home',
  standalone: true,
  imports: [
    SeamPageHeaderComponent,
    DecimalPipe,
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatIconModule,
    MatProgressBarModule,
    PaymentRowComponent
  ],
  template: `
    <div class="page">
      <mifosx-seam-page-header>
        <div context class="title">
          @if (status(); as s) {
            <span class="mode" [class.sim]="s.mode === 'Simulator'">
              {{ s.mode === 'Simulator' ? 'Simulator: no real money moves' : 'Daraja sandbox' }}
            </span>
            @if (s.paybill) {
              <span class="muted">Paybill {{ s.paybill }}</span>
            }
          }
        </div>
        <button type="button" actions mat-flat-button color="primary" routerLink="request">
          <mat-icon>phone_iphone</mat-icon>
          Request payment (STK push)
        </button>
        <button type="button" actions mat-stroked-button routerLink="simulate">
          <mat-icon>science</mat-icon>
          Simulate Paybill payment
        </button>
        <button type="button" actions mat-stroked-button routerLink="payments">
          <mat-icon>list</mat-icon>
          All payments
        </button>
        <button type="button" actions mat-stroked-button routerLink="suspense">
          <mat-icon>inbox</mat-icon>
          Suspense queue
        </button>
      </mifosx-seam-page-header>

      @if (loading() && !status()) {
        <mat-progress-bar mode="indeterminate"></mat-progress-bar>
      }
      @if (error()) {
        <p class="error" role="alert">
          {{ error() }}
          <button mat-button type="button" (click)="refresh()">Try again</button>
        </p>
      }

      @if (status(); as s) {
        <div class="tiles">
          <mat-card>
            <mat-card-content>
              <div class="label">Received today</div>
              <div class="value">KES {{ s.today.amount | number: '1.0-0' }}</div>
              <div class="muted">{{ s.today.count }} payment{{ s.today.count === 1 ? '' : 's' }}</div>
            </mat-card-content>
          </mat-card>
          <mat-card>
            <mat-card-content>
              <div class="label">Posted today</div>
              <div class="value">KES {{ s.today.byStatus.POSTED?.amount ?? 0 | number: '1.0-0' }}</div>
              <div class="muted">{{ s.today.byStatus.POSTED?.count ?? 0 }} to members' accounts</div>
            </mat-card-content>
          </mat-card>
          <a class="tile-link" routerLink="suspense">
            <mat-card>
              <mat-card-content>
                <div class="label">In suspense</div>
                <div class="value">KES {{ s.suspense.amount | number: '1.0-0' }}</div>
                <div class="muted">{{ s.suspense.count }} to allocate</div>
              </mat-card-content>
            </mat-card>
          </a>
          <a class="tile-link" routerLink="payments" [queryParams]="{}">
            <mat-card>
              <mat-card-content>
                <div class="label">Failed</div>
                <div class="value">{{ s.failed.count }}</div>
                <div class="muted">{{ s.failed.count ? 'retried automatically; or retry now' : 'nothing failed' }}</div>
              </mat-card-content>
            </mat-card>
          </a>
        </div>
      }

      <mat-card>
        <mat-card-content>
          <h3>Recent payments</h3>
          @if (!loading() && !error() && recent().length === 0) {
            <p class="empty">
              No M-Pesa payments yet. Request a payment, or simulate a Paybill payment to see one arrive.
            </p>
          }
          @for (p of recent(); track p.id) {
            <mifosx-seam-mpesa-payment-row [payment]="p" [showActions]="false"></mifosx-seam-mpesa-payment-row>
          }
          @if (recent().length) {
            <button type="button" mat-button routerLink="payments">See all payments</button>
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
      .title {
        display: flex;
        align-items: center;
        gap: 12px;
        flex-wrap: wrap;
      }
      .mode {
        padding: 2px 12px;
        border-radius: 12px;
        font-size: 13px;
        font-weight: 500;
        border: 1px solid currentColor;
        color: #1b7a3a;
      }
      .mode.sim {
        color: #9a5b00;
        border-style: dashed;
      }
      :host-context(.dark-theme) .mode {
        color: #7ddc98;
      }
      :host-context(.dark-theme) .mode.sim {
        color: #ffc46b;
      }
      .actions {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        margin: 8px 0 16px;
      }
      .tiles {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
        gap: 12px;
        margin-bottom: 16px;
      }
      .tile-link {
        text-decoration: none;
        color: inherit;
      }
      /* The dark theme colours every link blue (!important); these tiles are cards, not text links. */
      :host-context(.dark-theme) a.tile-link:any-link {
        color: inherit !important;
      }
      .label {
        font-size: 13px;
        opacity: 0.75;
      }
      .value {
        font-size: 24px;
        font-weight: 600;
        margin: 4px 0;
      }
      .muted {
        opacity: 0.7;
        font-size: 13px;
      }
      .empty {
        opacity: 0.75;
        padding: 16px 0;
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
export class MpesaHomeComponent {
  private mpesa = inject(MpesaService);
  private destroyRef = inject(DestroyRef);
  readonly status = signal<MpesaStatus | null>(null);
  readonly recent = signal<MpesaPayment[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);

  constructor() {
    this.refresh();
  }

  refresh(): void {
    timer(0, 10000)
      .pipe(
        startWith(0),
        switchMap(() => forkJoin({ status: this.mpesa.status(), recent: this.mpesa.payments({ limit: 10 }) })),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: ({ status, recent }) => {
          this.status.set(status);
          this.recent.set(recent);
          this.loading.set(false);
          this.error.set(null);
        },
        error: (e) => {
          this.loading.set(false);
          this.error.set(errorMessage(e, 'M-Pesa could not be loaded.'));
        }
      });
  }
}
