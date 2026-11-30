/** Copyright (c) Seamline Innovations Ltd. Seam Financials. */
import { SeamPageHeaderComponent } from '../shared/seam-page-header.component';
import { DecimalPipe } from '@angular/common';
import { Component, DestroyRef, OnDestroy, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatRadioModule } from '@angular/material/radio';
import { MatSelectModule } from '@angular/material/select';
import { RouterLink, ActivatedRoute } from '@angular/router';
import { Subscription, interval, switchMap } from 'rxjs';

import { MemberPickerComponent } from './member-picker.component';
import { Member, MpesaPayment, PaymentRequest, PaymentTarget, errorMessage } from './mpesa.models';
import { MpesaService } from './mpesa.service';
import { MpesaStatusChipComponent } from './status-chip.component';

/** Staff send an M-Pesa prompt (STK push) to a member's phone and watch it get paid, without refreshing. */
@Component({
  selector: 'mifosx-seam-mpesa-request',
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
    MatProgressBarModule,
    MatRadioModule,
    MatSelectModule,
    MemberPickerComponent,
    MpesaStatusChipComponent
  ],
  template: `
    <div class="page">
      <mifosx-seam-page-header
        description="The member gets an M-Pesa prompt on their phone and enters their PIN. The money is posted as soon as it is paid."
      ></mifosx-seam-page-header>

      @if (!request()) {
        <mat-card>
          <mat-card-content>
            <form [formGroup]="form" (ngSubmit)="send()">
              @if (member(); as m) {
                <p class="chosen">
                  Paying: <strong>{{ m.name }}</strong
                  >{{ m.memberNumber ? ' · ' + m.memberNumber : '' }}
                  <button mat-button type="button" (click)="memberPicked(null)">Change</button>
                </p>
              } @else {
                <mifosx-seam-member-picker (picked)="memberPicked($event)"></mifosx-seam-member-picker>
              }

              @if (targetsLoading()) {
                <mat-progress-bar mode="indeterminate"></mat-progress-bar>
              }
              @if (targetsError()) {
                <p class="error" role="alert">{{ targetsError() }}</p>
              }
              @if (member() && targets().length) {
                <mat-form-field appearance="outline" class="full">
                  <mat-label>Pay into</mat-label>
                  <mat-select formControlName="reference">
                    @for (t of targets(); track t.reference) {
                      <mat-option [value]="t.reference">{{ t.label }}</mat-option>
                    }
                  </mat-select>
                </mat-form-field>

                <div class="row">
                  <mat-form-field appearance="outline">
                    <mat-label>Amount (KES)</mat-label>
                    <input matInput type="number" inputmode="numeric" min="1" step="1" formControlName="amount" />
                    @if (form.controls.amount.invalid && form.controls.amount.touched) {
                      <mat-error>Whole shillings, 1 to 250,000</mat-error>
                    }
                  </mat-form-field>
                  <mat-form-field appearance="outline">
                    <mat-label>Phone</mat-label>
                    <input matInput type="tel" inputmode="tel" formControlName="phone" />
                    <mat-hint>From the member's record; change it if they pay from another phone</mat-hint>
                    @if (form.controls.phone.invalid && form.controls.phone.touched) {
                      <mat-error>A Safaricom number such as 0712 345 678</mat-error>
                    }
                  </mat-form-field>
                </div>

                @if (mode() === 'Simulator') {
                  <div class="sim-outcome">
                    <span>Simulated phone answers:</span>
                    <mat-radio-group formControlName="simulateOutcome">
                      <mat-radio-button value="paid">Pays</mat-radio-button>
                      <mat-radio-button value="cancelled">Cancels</mat-radio-button>
                      <mat-radio-button value="failed">Fails</mat-radio-button>
                    </mat-radio-group>
                  </div>
                }
              }

              @if (sendError()) {
                <p class="error" role="alert">{{ sendError() }}</p>
              }
              <div class="actions">
                <button mat-flat-button color="primary" type="submit" [disabled]="!canSend()">
                  {{ sending() ? 'Sending…' : 'Send prompt' }}
                </button>
              </div>
            </form>
          </mat-card-content>
        </mat-card>
      } @else {
        <mat-card class="live" aria-live="polite">
          <mat-card-content>
            <div class="live-head">
              <mifosx-seam-mpesa-status
                [status]="request()!.status"
                [simulated]="request()!.simulated"
              ></mifosx-seam-mpesa-status>
              <span class="amount">KES {{ request()!.amount | number: '1.0-0' }}</span>
            </div>
            <p>
              <strong>{{ request()!.memberNumber }}</strong>
              · {{ request()!.memberName }} · {{ request()!.phone }}
            </p>
            <p class="muted">{{ request()!.targetLabel }}</p>

            @switch (request()!.status) {
              @case ('WAITING') {
                <mat-progress-bar mode="indeterminate"></mat-progress-bar>
                <p>Waiting for the member to enter their M-Pesa PIN…</p>
              }
              @case ('SENDING') {
                <mat-progress-bar mode="indeterminate"></mat-progress-bar>
                <p>Sending the prompt…</p>
              }
              @case ('PAID') {
                @if (payment(); as p) {
                  <p>
                    Paid. M-Pesa receipt <strong>{{ p.receipt }}</strong>
                    .
                  </p>
                  <mifosx-seam-mpesa-status [status]="p.status"></mifosx-seam-mpesa-status>
                  <ul class="lines">
                    @for (l of p.lines; track l.seq) {
                      <li>
                        {{ l.label }}: KES {{ l.amount | number: '1.2-2' }}
                        @if (l.fineractTransactionId) {
                          <span class="muted">(Fineract transaction {{ l.fineractTransactionId }})</span>
                        }
                      </li>
                    }
                  </ul>
                  @if (p.lastError) {
                    <p class="error">{{ p.lastError }}</p>
                  }
                } @else {
                  <p>Paid. Posting it…</p>
                }
              }
              @default {
                <p>{{ request()!.resultDescription || 'The prompt was not paid.' }}</p>
              }
            }
            @if (pollError()) {
              <p class="error" role="alert">{{ pollError() }}</p>
            }
            <div class="actions">
              <button mat-stroked-button type="button" (click)="reset()">New request</button>
              <button type="button" mat-button routerLink="../payments">See payments</button>
            </div>
          </mat-card-content>
        </mat-card>
      }
    </div>
  `,
  styles: [
    `
      .chosen {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
        margin: 0 0 12px;
      }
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
      .full {
        width: 100%;
      }
      .row {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 12px;
      }
      @media (max-width: 600px) {
        .row {
          grid-template-columns: 1fr;
        }
      }
      .row mat-form-field {
        width: 100%;
      }
      .actions {
        display: flex;
        gap: 8px;
        flex-wrap: wrap;
        margin-top: 12px;
      }
      .sim-outcome {
        display: flex;
        gap: 12px;
        align-items: center;
        flex-wrap: wrap;
        margin: 8px 0;
      }
      .error {
        color: var(--mdc-theme-error, #b3261e);
      }
      :host-context(.dark-theme) .error {
        color: #ffb4ab;
      }
      .live-head {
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
      .lines {
        padding-left: 18px;
      }
    `
  ]
})
export class RequestPaymentComponent implements OnDestroy {
  private mpesa = inject(MpesaService);
  private destroyRef = inject(DestroyRef);
  private fb = inject(FormBuilder);
  private route = inject(ActivatedRoute);
  private poll?: Subscription;

  readonly form = this.fb.nonNullable.group({
    reference: [
      '',
      Validators.required
    ],
    amount: [
      null as number | null,
      [
        Validators.required,
        Validators.min(1),
        Validators.max(250000),
        Validators.pattern(/^\d+$/)
      ]
    ],
    phone: [
      '',
      [
        Validators.required,
        Validators.pattern(/^\s*(\+?254|0)?\s*[17](\s*\d){8}\s*$/)
      ]
    ],
    simulateOutcome: ['paid']
  });

  readonly mode = signal<string | null>(null);
  readonly member = signal<Member | null>(null);
  readonly targets = signal<PaymentTarget[]>([]);
  readonly targetsLoading = signal(false);
  readonly targetsError = signal<string | null>(null);
  readonly sending = signal(false);
  readonly sendError = signal<string | null>(null);
  readonly request = signal<PaymentRequest | null>(null);
  readonly payment = signal<MpesaPayment | null>(null);
  readonly pollError = signal<string | null>(null);
  private readonly formValid = signal(false);
  readonly canSend = computed(() => !!this.member() && this.formValid() && !this.sending());

  constructor() {
    this.form.statusChanges.subscribe(() => this.formValid.set(this.form.valid));
    this.mpesa.status().subscribe({ next: (s) => this.mode.set(s.mode), error: () => this.mode.set(null) });
    this.destroyRef.onDestroy(() => this.poll?.unsubscribe());
    this.preselect();
  }

  /** Opened from a member's page (?member=&name=&no=): start with that member chosen. */
  private preselect(): void {
    const q = this.route.snapshot.queryParamMap;
    const id = Number(q.get('member'));
    if (id > 0) {
      this.memberPicked({
        clientId: id,
        name: q.get('name') ?? 'Member',
        memberNumber: q.get('no'),
        mobile: null,
        officeId: 0
      });
    }
  }

  memberPicked(m: Member | null): void {
    this.member.set(m);
    this.targets.set([]);
    this.targetsError.set(null);
    this.form.patchValue({ reference: '', phone: '' });
    if (!m) {
      return;
    }
    this.targetsLoading.set(true);
    this.mpesa.targets(m.clientId).subscribe({
      next: (t) => {
        this.targets.set(t.targets);
        this.form.patchValue({
          reference: t.targets[0]?.reference ?? '',
          phone: t.phone ? '0' + t.phone.substring(3) : ''
        });
        this.targetsLoading.set(false);
      },
      error: (e) => {
        this.targetsError.set(errorMessage(e, "The member's accounts could not be loaded."));
        this.targetsLoading.set(false);
      }
    });
  }

  send(): void {
    const m = this.member();
    if (!m || this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    this.sending.set(true);
    this.sendError.set(null);
    this.mpesa
      .sendPrompt({
        clientId: m.clientId,
        reference: v.reference,
        amount: Number(v.amount),
        phone: v.phone,
        simulateOutcome: this.mode() === 'Simulator' ? v.simulateOutcome : undefined
      })
      .subscribe({
        next: (r) => {
          this.sending.set(false);
          this.request.set(r);
          this.watch(r.id);
        },
        error: (e) => {
          this.sending.set(false);
          this.sendError.set(errorMessage(e, 'The prompt could not be sent.'));
        }
      });
  }

  /** Polls every 1.5 s until the prompt is settled and its payment posted (or stopped). */
  private watch(id: number): void {
    this.poll?.unsubscribe();
    this.poll = interval(1500)
      .pipe(switchMap(() => this.mpesa.request(id)))
      .subscribe({
        next: ({ request, payment }) => {
          this.pollError.set(null);
          this.request.set(request);
          this.payment.set(payment);
          const settled = ![
            'SENDING',
            'WAITING',
            'PAID'
          ].includes(request.status);
          const posted = request.status === 'PAID' && payment && payment.status !== 'RECEIVED';
          if (settled || posted) {
            this.poll?.unsubscribe();
          }
        },
        error: (e) => this.pollError.set(errorMessage(e, 'Lost touch with the server; still trying.'))
      });
  }

  reset(): void {
    this.poll?.unsubscribe();
    this.request.set(null);
    this.payment.set(null);
    this.form.patchValue({ amount: null });
  }

  ngOnDestroy(): void {
    this.poll?.unsubscribe();
  }
}
