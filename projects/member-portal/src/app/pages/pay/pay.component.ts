/**
 * Copyright (c) Seamline Innovations Ltd. Seam Financials.
 */
import { ChangeDetectionStrategy, Component, DestroyRef, computed, effect, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatChipsModule } from '@angular/material/chips';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatRadioModule } from '@angular/material/radio';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Subscription, timer } from 'rxjs';
import { errorText } from '../../core/errors';
import { kes, shortDate } from '../../core/format';
import { displayPhone, normaliseSafaricom } from '../../core/phone';
import { PayRequest, PayTarget } from '../../core/portal.models';
import { PortalApiService } from '../../core/portal-api.service';
import { SessionService } from '../../core/session.service';
import { SummaryStore } from '../../core/summary.store';
import { KesPipe } from '../../shared/money.pipe';
import { PageHeadComponent } from '../../shared/page-head.component';
import { EmptyComponent, ErrorStateComponent, SkeletonComponent } from '../../shared/states.component';

/** Something the member can pay into. */
interface PayOption {
  key: string;
  target: PayTarget;
  loanId?: number;
  title: string;
  text: string;
  icon: string;
  /** Preset amount, e.g. what is due on a loan. */
  suggested: number | null;
  /** Quick amounts to tap. */
  amounts: { label: string; value: number }[];
}

type Step = 'form' | 'confirm' | 'sending' | 'waiting' | 'paid' | 'failed' | 'cancelled' | 'timeout';

export const MAX_MPESA = 250_000;
const POLL_MS = 3000;
const WAIT_MS = 120_000;

/** Pay into deposits, savings, shares or a loan with an M-Pesa prompt on the member's phone, and see it land. */
@Component({
  selector: 'mifosx-pay',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatChipsModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressBarModule,
    MatRadioModule,
    KesPipe,
    PageHeadComponent,
    SkeletonComponent,
    EmptyComponent,
    ErrorStateComponent
  ],
  templateUrl: './pay.component.html',
  styleUrl: './pay.component.scss'
})
export class PayComponent {
  private api = inject(PortalApiService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private session = inject(SessionService);
  readonly store = inject(SummaryStore);
  private poll: Subscription | null = null;

  readonly myPhone = computed(() => this.session.member()?.phone ?? null);
  readonly step = signal<Step>('form');
  readonly sendError = signal<string | null>(null);
  readonly result = signal<{ receipt?: string | null; message: string } | null>(null);
  /** The server simulates M-Pesa (demo systems). */
  readonly simulated = signal(false);
  readonly secondsLeft = signal(WAIT_MS / 1000);
  readonly pollTrouble = signal(false);
  private paymentId: number | string | null = null;

  readonly form = inject(FormBuilder).nonNullable.group({
    option: [
      '',
      Validators.required
    ],
    amount: [
      null as number | null,
      [
        Validators.required,
        Validators.min(1),
        Validators.max(MAX_MPESA),
        Validators.pattern(/^\d+$/)
      ]
    ],
    phoneChoice: ['mine' as 'mine' | 'other'],
    otherPhone: [
      '',
      (c: AbstractControl): ValidationErrors | null =>
        this.usesOtherPhone() && !normaliseSafaricom(c.value as string) ? { phone: true } : null
    ]
  });
  private readonly value = toSignal(this.form.valueChanges, { initialValue: this.form.getRawValue() });

  readonly options = computed<PayOption[]>(() => {
    const s = this.store.data();
    if (!s) {
      return [];
    }
    const everyday = [
      { label: 'KES 500', value: 500 },
      { label: 'KES 1,000', value: 1000 },
      { label: 'KES 2,000', value: 2000 },
      { label: 'KES 5,000', value: 5000 }
    ];
    const out: PayOption[] = [];
    if (s.deposits) {
      out.push({
        key: 'deposits',
        target: 'deposits',
        title: 'Deposits',
        text: `Monthly deposits · balance ${kes(s.deposits.balance)}`,
        icon: 'savings',
        suggested: null,
        amounts: everyday
      });
    }
    if (s.savings.length) {
      out.push({
        key: 'savings',
        target: 'savings',
        title: 'Savings',
        text: `${s.savings[0].product} · balance ${kes(s.savings[0].balance)}`,
        icon: 'account_balance_wallet',
        suggested: null,
        amounts: everyday
      });
    }
    if (s.shares) {
      const short = Math.max(0, s.shares.minimumValue - s.shares.value);
      out.push({
        key: 'shares',
        target: 'shares',
        title: 'Shares',
        text: short > 0 ? `${kes(short)} more reaches the minimum` : `You have ${kes(s.shares.value)} in shares`,
        icon: 'pie_chart',
        suggested: null,
        amounts: short > 0 && short <= MAX_MPESA ? [
                { label: `To the minimum ${kes(short)}`, value: Math.ceil(short) },
                ...everyday.slice(1)
              ] : everyday
      });
    }
    for (const l of s.loans) {
      const due = Math.ceil(Math.max(l.arrears || 0, l.nextDueAmount || 0));
      const amounts: { label: string; value: number }[] = [];
      if (due > 0) {
        amounts.push({ label: `Due now ${kes(due)}`, value: due });
      }
      if (l.outstanding > 0 && l.outstanding <= MAX_MPESA && Math.ceil(l.outstanding) !== due) {
        amounts.push({ label: `Clear the loan ${kes(Math.ceil(l.outstanding))}`, value: Math.ceil(l.outstanding) });
      }
      out.push({
        key: `loan:${l.id}`,
        target: 'loan',
        loanId: l.id,
        title: l.product,
        text:
          l.arrears > 0
            ? `${kes(l.arrears)} overdue · ${kes(l.outstanding)} left`
            : l.nextDueDate
              ? `${kes(l.nextDueAmount)} due ${shortDate(l.nextDueDate)}`
              : `${kes(l.outstanding)} left to pay`,
        icon: 'account_balance',
        suggested: due > 0 ? Math.min(due, MAX_MPESA) : null,
        amounts
      });
    }
    return out;
  });

  readonly selected = computed(() => this.options().find((o) => o.key === this.value().option) ?? null);
  readonly phoneShown = computed(() => {
    if (this.value().phoneChoice === 'other' || !this.myPhone()) {
      const n = normaliseSafaricom(this.value().otherPhone);
      return n ? displayPhone(n) : '';
    }
    return this.myPhone() ?? '';
  });
  readonly waitText = computed(() => {
    const s = this.secondsLeft();
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  });

  constructor() {
    this.store.load();
    inject(DestroyRef).onDestroy(() => this.poll?.unsubscribe());

    // Preselect from the link ("Pay this loan") once the options are known.
    let preset = false;
    effect(() => {
      const opts = this.options();
      if (preset || !opts.length) {
        return;
      }
      preset = true;
      const q = this.route.snapshot.queryParamMap;
      const key = q.get('target') === 'loan' ? `loan:${q.get('loanId')}` : q.get('target');
      const found = opts.find((o) => o.key === key) ?? (opts.length === 1 ? opts[0] : null);
      if (found) {
        this.choose(found);
      }
    });
    effect(() => {
      if (!this.myPhone()) {
        this.form.controls.phoneChoice.setValue('other');
      }
    });
    this.form.controls.phoneChoice.valueChanges.subscribe(() => this.form.controls.otherPhone.updateValueAndValidity());
  }

  /** The member pays from a number other than the one on record (or has none on record). */
  private usesOtherPhone(): boolean {
    return !this.session?.member()?.phone || this.form?.controls.phoneChoice.value === 'other';
  }

  choose(option: PayOption): void {
    this.form.controls.option.setValue(option.key);
    this.form.controls.amount.setValue(option.suggested);
    this.form.controls.amount.markAsUntouched();
  }

  setAmount(value: number): void {
    this.form.controls.amount.setValue(value);
  }

  review(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid || !this.selected()) {
      return;
    }
    this.sendError.set(null);
    this.step.set('confirm');
  }

  send(): void {
    const option = this.selected();
    const v = this.form.getRawValue();
    if (!option || !v.amount) {
      return;
    }
    const request: PayRequest = { target: option.target, amount: Number(v.amount) };
    if (option.loanId != null) {
      request.loanId = option.loanId;
    }
    if (v.phoneChoice === 'other' || !this.myPhone()) {
      request.phone = normaliseSafaricom(v.otherPhone) ?? undefined;
    }
    this.step.set('sending');
    this.sendError.set(null);
    this.api.pay(request).subscribe({
      next: (r) => {
        this.paymentId = r.paymentId;
        this.simulated.set(!!r.simulated);
        if (r.status === 'pending') {
          this.wait();
        } else {
          this.finish(r.status, { message: r.message });
        }
      },
      error: (e: unknown) => {
        this.sendError.set(errorText(e, 'We could not send the M-Pesa prompt. Please try again.'));
        this.step.set('confirm');
      }
    });
  }

  /** Asks every 3 seconds, for up to 2 minutes, whether the member has paid. */
  private wait(): void {
    this.poll?.unsubscribe();
    this.step.set('waiting');
    this.pollTrouble.set(false);
    const started = Date.now();
    this.secondsLeft.set(WAIT_MS / 1000);
    const id = this.paymentId;
    if (id == null) {
      return;
    }
    this.poll = timer(POLL_MS, POLL_MS).subscribe(() => {
      const left = Math.max(0, WAIT_MS - (Date.now() - started));
      this.secondsLeft.set(Math.ceil(left / 1000));
      this.api.payment(id).subscribe({
        next: (p) => {
          this.pollTrouble.set(false);
          if (this.step() !== 'waiting') {
            return;
          }
          if (p.status !== 'pending') {
            this.finish(p.status, p);
          } else if (left <= 0) {
            this.stopPolling();
            this.step.set('timeout');
          }
        },
        error: () => {
          this.pollTrouble.set(true);
          if (left <= 0 && this.step() === 'waiting') {
            this.stopPolling();
            this.step.set('timeout');
          }
        }
      });
    });
  }

  /** After the 2 minutes: one more look. */
  checkAgain(): void {
    if (this.paymentId == null) {
      return;
    }
    this.pollTrouble.set(false);
    this.api.payment(this.paymentId).subscribe({
      next: (p) => (p.status === 'pending' ? this.wait() : this.finish(p.status, p)),
      error: () => this.pollTrouble.set(true)
    });
  }

  private finish(
    status: 'paid' | 'failed' | 'cancelled' | 'pending',
    detail: { receipt?: string | null; message: string; simulated?: boolean }
  ): void {
    this.stopPolling();
    if (detail.simulated !== undefined) {
      this.simulated.set(!!detail.simulated);
    }
    this.result.set(detail);
    this.step.set(status === 'pending' ? 'waiting' : status);
    if (status === 'paid') {
      this.store.load(true);
    }
  }

  private stopPolling(): void {
    this.poll?.unsubscribe();
    this.poll = null;
  }

  /** Stops waiting on this screen (the prompt on the phone is unaffected). */
  stopWaiting(): void {
    this.stopPolling();
    this.step.set('timeout');
  }

  tryAgain(): void {
    this.step.set('confirm');
  }

  edit(): void {
    this.stopPolling();
    this.step.set('form');
  }

  another(): void {
    this.stopPolling();
    this.form.reset({ option: '', amount: null, phoneChoice: this.myPhone() ? 'mine' : 'other', otherPhone: '' });
    this.result.set(null);
    this.step.set('form');
  }

  done(): void {
    void this.router.navigate(['/']);
  }
}
