/** Copyright (c) Seamline Innovations Ltd. Seam Financials. */
import { DecimalPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';

import { MemberPickerComponent } from './member-picker.component';
import { Member, MpesaPayment, PaymentTarget, errorMessage } from './mpesa.models';
import { MpesaService } from './mpesa.service';

/** Allocate a suspense receipt: pick the member, pick the account. Posted in Fineract as the signed-in person. */
@Component({
  selector: 'mifosx-seam-mpesa-allocate',
  standalone: true,
  imports: [
    DecimalPipe,
    FormsModule,
    MatButtonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatProgressBarModule,
    MatSelectModule,
    MemberPickerComponent
  ],
  template: `
    <h2 mat-dialog-title>Allocate KES {{ data.amount | number: '1.0-2' }}</h2>
    <mat-dialog-content>
      <p class="muted">
        Receipt {{ data.receipt }} · paid with account “{{ data.accountReference || '(none)' }}”
        @if (data.payerName) {
          · {{ data.payerName }}
        }
      </p>
      <mifosx-seam-member-picker (picked)="picked($event)"></mifosx-seam-member-picker>
      @if (loading()) {
        <mat-progress-bar mode="indeterminate"></mat-progress-bar>
      }
      @if (member() && targets().length) {
        <mat-form-field appearance="outline" class="full">
          <mat-label>Pay into</mat-label>
          <mat-select [(ngModel)]="reference">
            @for (t of targets(); track t.reference) {
              <mat-option [value]="t.reference">{{ t.label }}</mat-option>
            }
          </mat-select>
        </mat-form-field>
      }
      @if (error()) {
        <p class="error" role="alert">{{ error() }}</p>
      }
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button type="button" mat-dialog-close [disabled]="saving()">Cancel</button>
      <button
        mat-flat-button
        color="primary"
        type="button"
        (click)="save()"
        [disabled]="!member() || !reference || saving()"
      >
        {{ saving() ? 'Posting…' : 'Allocate and post' }}
      </button>
    </mat-dialog-actions>
  `,
  styles: [
    `
      .full {
        width: 100%;
      }
      .muted {
        opacity: 0.75;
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
export class AllocateDialogComponent {
  readonly data = inject<MpesaPayment>(MAT_DIALOG_DATA);
  private ref = inject(MatDialogRef<AllocateDialogComponent, MpesaPayment>);
  private mpesa = inject(MpesaService);
  readonly member = signal<Member | null>(null);
  readonly targets = signal<PaymentTarget[]>([]);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  reference = '';

  picked(m: Member | null): void {
    this.member.set(m);
    this.targets.set([]);
    this.reference = '';
    this.error.set(null);
    if (!m) {
      return;
    }
    this.loading.set(true);
    this.mpesa.targets(m.clientId).subscribe({
      next: (t) => {
        this.targets.set(t.targets);
        this.reference = t.targets[0]?.reference ?? '';
        this.loading.set(false);
      },
      error: (e) => {
        this.error.set(errorMessage(e, "The member's accounts could not be loaded."));
        this.loading.set(false);
      }
    });
  }

  save(): void {
    const m = this.member();
    if (!m || !this.reference) {
      return;
    }
    this.saving.set(true);
    this.error.set(null);
    this.mpesa.allocate(this.data.id, m.clientId, this.reference).subscribe({
      next: (p) => this.ref.close(p),
      error: (e) => {
        this.saving.set(false);
        this.error.set(errorMessage(e, 'The payment could not be allocated.'));
      }
    });
  }
}
