/** Copyright (c) Seamline Innovations Ltd. Seam Financials. */
import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';

import { MpesaPayment } from './mpesa.models';
import { MpesaStatusChipComponent } from './status-chip.component';

/** One payment as a row that wraps on narrow screens: receipt, member, amount, status, and the Fineract transactions it became. */
@Component({
  selector: 'mifosx-seam-mpesa-payment-row',
  standalone: true,
  imports: [
    DatePipe,
    DecimalPipe,
    MatButtonModule,
    MpesaStatusChipComponent
  ],
  template: `
    @let p = payment();
    <div class="row">
      <div class="main">
        <div class="top">
          <strong>{{ p.receipt }}</strong>
          <span class="muted"
            >{{ p.source === 'STK_PUSH' ? 'Prompt' : 'Paybill' }} · {{ p.paidAt | date: 'd MMM, HH:mm' }}</span
          >
        </div>
        <div>
          @if (p.memberNumber) {
            {{ p.memberNumber }} · {{ p.memberName }}
          } @else {
            <span class="muted">No member matched</span>
          }
          <span class="muted">· account “{{ p.accountReference || '(none)' }}”</span>
        </div>
        @if (p.note) {
          <div class="muted small">{{ p.note }}</div>
        }
        @for (l of p.lines; track l.seq) {
          @if (l.fineractTransactionId) {
            <div class="muted small">
              Fineract transaction {{ l.fineractTransactionId }}: {{ l.label }} (by {{ l.postedBy }})
            </div>
          }
        }
        @if (p.lastError) {
          <div class="error small">{{ p.lastError }}</div>
        }
      </div>
      <div class="side">
        <span class="amount">KES {{ p.amount | number: '1.0-2' }}</span>
        <mifosx-seam-mpesa-status [status]="p.status" [simulated]="p.simulated"></mifosx-seam-mpesa-status>
        @if (showActions()) {
          <div class="actions">
            @if (p.canAllocate) {
              <button mat-stroked-button type="button" (click)="allocate.emit(p)">Allocate</button>
            }
            @if (p.canRetry) {
              <button mat-button type="button" (click)="retry.emit(p)">Retry</button>
            }
          </div>
        }
      </div>
    </div>
  `,
  styles: [
    `
      .row {
        display: flex;
        justify-content: space-between;
        gap: 12px;
        padding: 12px 0;
        border-bottom: 1px solid rgba(127, 127, 127, 0.25);
        flex-wrap: wrap;
      }
      .main {
        flex: 1 1 320px;
        min-width: 0;
        overflow-wrap: anywhere;
      }
      .top {
        display: flex;
        gap: 8px;
        flex-wrap: wrap;
        align-items: baseline;
      }
      .side {
        display: flex;
        flex-direction: column;
        align-items: flex-end;
        gap: 6px;
      }
      @media (max-width: 600px) {
        .side {
          align-items: flex-start;
        }
      }
      .amount {
        font-weight: 600;
        font-size: 16px;
      }
      .muted {
        opacity: 0.7;
      }
      .small {
        font-size: 12px;
      }
      .actions {
        display: flex;
        gap: 4px;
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
export class PaymentRowComponent {
  readonly payment = input.required<MpesaPayment>();
  readonly showActions = input(true);
  readonly allocate = output<MpesaPayment>();
  readonly retry = output<MpesaPayment>();
}
