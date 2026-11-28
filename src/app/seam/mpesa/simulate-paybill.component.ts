/** Copyright (c) Seamline Innovations Ltd. Seam Financials. */
import { SeamPageHeaderComponent } from '../shared/seam-page-header.component';
import { DecimalPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { RouterLink } from '@angular/router';

import { MpesaPayment, errorMessage } from './mpesa.models';
import { MpesaService } from './mpesa.service';
import { MpesaStatusChipComponent } from './status-chip.component';

/** Demo: pretend a member paid the paybill, and show where the money landed. */
@Component({
  selector: 'mifosx-seam-mpesa-simulate',
  standalone: true,
  imports: [
    SeamPageHeaderComponent,
    DecimalPipe,
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MpesaStatusChipComponent
  ],
  template: `
    <div class="page">
      <mifosx-seam-page-header
        description="For demonstrations: as if a member paid the SACCO paybill from their phone. No real money moves; the receipt starts with SIM. Account numbers: <code>M1001</code> (default rule), <code>M1001-D</code> deposits, <code>M1001-S</code> savings, <code>M1001-L</code> loan, or a Fineract account number. Anything else goes to suspense."
      ></mifosx-seam-page-header>
      <mat-card>
        <mat-card-content>
          <form [formGroup]="form" (ngSubmit)="send()">
            <div class="row">
              <mat-form-field appearance="outline">
                <mat-label>Account number</mat-label>
                <input matInput formControlName="accountNumber" autocapitalize="characters" placeholder="M1001" />
              </mat-form-field>
              <mat-form-field appearance="outline">
                <mat-label>Amount (KES)</mat-label>
                <input matInput type="number" inputmode="numeric" min="1" step="1" formControlName="amount" />
                @if (form.controls.amount.invalid && form.controls.amount.touched) {
                  <mat-error>Whole shillings, 1 to 250,000</mat-error>
                }
              </mat-form-field>
              <mat-form-field appearance="outline">
                <mat-label>Payer's phone</mat-label>
                <input matInput type="tel" inputmode="tel" formControlName="phone" />
                @if (form.controls.phone.invalid && form.controls.phone.touched) {
                  <mat-error>A Safaricom number such as 0712 345 678</mat-error>
                }
              </mat-form-field>
            </div>
            @if (error()) {
              <p class="error" role="alert">{{ error() }}</p>
            }
            <button mat-flat-button color="primary" type="submit" [disabled]="sending()">
              {{ sending() ? 'Paying…' : 'Simulate payment' }}
            </button>
          </form>
        </mat-card-content>
      </mat-card>

      @if (message()) {
        <mat-card class="result"
          ><mat-card-content>{{ message() }}</mat-card-content></mat-card
        >
      }
      @if (result(); as p) {
        <mat-card class="result" aria-live="polite">
          <mat-card-content>
            <div class="head">
              <mifosx-seam-mpesa-status [status]="p.status" [simulated]="p.simulated"></mifosx-seam-mpesa-status>
              <span class="amount">KES {{ p.amount | number: '1.0-0' }}</span>
            </div>
            <p>
              Receipt <strong>{{ p.receipt }}</strong> · account “{{ p.accountReference || '(none)' }}”
              @if (p.memberNumber) {
                · {{ p.memberNumber }} {{ p.memberName }}
              }
            </p>
            <p>{{ p.note }}</p>
            @if (p.lines.length) {
              <ul>
                @for (l of p.lines; track l.seq) {
                  <li>
                    {{ l.label }}: KES {{ l.amount | number: '1.2-2' }}
                    @if (l.fineractTransactionId) {
                      <span class="muted">(Fineract transaction {{ l.fineractTransactionId }})</span>
                    }
                  </li>
                }
              </ul>
            }
            @if (p.lastError) {
              <p class="error">{{ p.lastError }}</p>
            }
            @if (p.status === 'IN_SUSPENSE') {
              <button type="button" mat-stroked-button routerLink="../suspense">
                Allocate it from the suspense queue
              </button>
            }
          </mat-card-content>
        </mat-card>
      }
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
      .lead,
      .muted {
        opacity: 0.75;
      }
      .row {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 12px;
      }
      .row mat-form-field {
        width: 100%;
      }
      @media (max-width: 700px) {
        .row {
          grid-template-columns: 1fr;
        }
      }
      .result {
        margin-top: 16px;
      }
      .head {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
      }
      .amount {
        font-size: 22px;
        font-weight: 600;
      }
      .error {
        color: var(--mdc-theme-error, #b3261e);
      }
      :host-context(.dark-theme) .error {
        color: #ffb4ab;
      }
      code {
        font-weight: 600;
      }
    `
  ]
})
export class SimulatePaybillComponent {
  private mpesa = inject(MpesaService);
  private fb = inject(FormBuilder);
  readonly form = this.fb.nonNullable.group({
    accountNumber: ['M1001'],
    amount: [
      1000 as number | null,
      [
        Validators.required,
        Validators.min(1),
        Validators.max(250000),
        Validators.pattern(/^\d+$/)
      ]
    ],
    phone: [
      '0712345678',
      [
        Validators.required,
        Validators.pattern(/^\s*(\+?254|0)?\s*[17](\s*\d){8}\s*$/)
      ]
    ]
  });
  readonly sending = signal(false);
  readonly error = signal<string | null>(null);
  readonly result = signal<MpesaPayment | null>(null);
  readonly message = signal<string | null>(null);

  send(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    this.sending.set(true);
    this.error.set(null);
    this.result.set(null);
    this.message.set(null);
    this.mpesa.simulatePaybill({ accountNumber: v.accountNumber, amount: Number(v.amount), phone: v.phone }).subscribe({
      next: (r) => {
        this.sending.set(false);
        this.result.set(r.payment ?? null);
        this.message.set(r.message ?? null);
      },
      error: (e) => {
        this.sending.set(false);
        this.error.set(errorMessage(e, 'The payment could not be simulated.'));
      }
    });
  }
}
