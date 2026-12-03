/**
 * Copyright (c) Seamline Innovations Ltd. Seam Financials.
 */
import { BreakpointObserver } from '@angular/cdk/layout';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormArray,
  FormBuilder,
  FormControl,
  ReactiveFormsModule,
  ValidationErrors,
  Validators
} from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatChipsModule } from '@angular/material/chips';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatRadioModule } from '@angular/material/radio';
import { MatSelectModule } from '@angular/material/select';
import { MatStepperModule } from '@angular/material/stepper';
import { RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { errorText } from '../../core/errors';
import { loadable } from '../../core/loadable';
import { monthlyInstalment, totalRepayable } from '../../core/loan-math';
import { LoanProduct, LoanRequestCreated } from '../../core/portal.models';
import { PortalApiService } from '../../core/portal-api.service';
import { SessionService } from '../../core/session.service';
import { KesPipe } from '../../shared/money.pipe';
import { PageHeadComponent } from '../../shared/page-head.component';
import { PendingLoansComponent } from '../../shared/pending-loans.component';
import { EmptyComponent, ErrorStateComponent, SkeletonComponent } from '../../shared/states.component';

export const PURPOSES = [
  'School fees',
  'Business',
  'Farming',
  'Medical',
  'Building or home',
  'Emergency',
  'Family or personal',
  'Other'
];

/** A loan application in five short steps; the SACCO reviews it in the staff app. */
@Component({
  selector: 'mifosx-request-loan',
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
    MatRadioModule,
    MatSelectModule,
    MatStepperModule,
    KesPipe,
    PageHeadComponent,
    PendingLoansComponent,
    SkeletonComponent,
    EmptyComponent,
    ErrorStateComponent
  ],
  templateUrl: './request-loan.component.html',
  styleUrl: './request-loan.component.scss'
})
export class RequestLoanComponent {
  private api = inject(PortalApiService);
  private session = inject(SessionService);
  private fb = inject(FormBuilder).nonNullable;

  readonly products = loadable(() => this.api.loanProducts());
  readonly pending = loadable(() => this.api.loanRequests());
  readonly purposes = PURPOSES;
  readonly vertical = toSignal(
    inject(BreakpointObserver)
      .observe('(width < 900px)')
      .pipe(map((r) => r.matches)),
    { initialValue: true }
  );

  readonly productForm = this.fb.group({ product: [
      '',
      Validators.required
    ] });
  readonly amountForm = this.fb.group({
    amount: [
      null as number | null,
      [
        Validators.required,
        Validators.min(1),
        (c: AbstractControl) => this.rangeCheck(c)
      ]
    ],
    term: [
      null as number | null,
      Validators.required
    ]
  });
  readonly purposeForm = this.fb.group({
    purpose: [
      '',
      Validators.required
    ],
    details: [
      '',
      Validators.maxLength(200)
    ]
  });
  readonly guarantorForm = this.fb.group({
    numbers: this.fb.array<FormControl<string>>([], (a: AbstractControl) => this.guarantorCheck(a))
  });

  private readonly productValue = toSignal(this.productForm.controls.product.valueChanges, { initialValue: '' });
  private readonly amountValue = toSignal(this.amountForm.valueChanges, {
    initialValue: this.amountForm.getRawValue()
  });
  private readonly purposeValue = toSignal(this.purposeForm.valueChanges, {
    initialValue: this.purposeForm.getRawValue()
  });
  private readonly guarantorValue = toSignal(this.guarantorForm.valueChanges, {
    initialValue: this.guarantorForm.getRawValue()
  });

  readonly product = computed<LoanProduct | null>(
    () => (this.products.data() ?? []).find((p) => p.shortName === this.productValue()) ?? null
  );
  readonly terms = computed(() => {
    const max = this.product()?.maxTermMonths ?? 0;
    return Array.from({ length: max }, (_, i) => i + 1);
  });
  readonly estimate = computed(() => {
    const p = this.product();
    const { amount, term } = this.amountValue();
    if (!p || !amount || !term || amount > p.maxAmount || amount < (p.minAmount ?? 0)) {
      return null;
    }
    return {
      monthly: Math.ceil(monthlyInstalment(amount, p.rate, term)),
      total: Math.ceil(totalRepayable(amount, p.rate, term))
    };
  });
  readonly purposeText = computed(() => {
    const { purpose, details } = this.purposeValue();
    const extra = (details ?? '').trim();
    return extra ? `${purpose}: ${extra}` : (purpose ?? '');
  });
  readonly guarantorList = computed(() =>
    (this.guarantorValue().numbers ?? []).map((n) => (n ?? '').trim().toUpperCase()).filter(Boolean)
  );

  readonly sending = signal(false);
  readonly sendError = signal<string | null>(null);
  readonly created = signal<LoanRequestCreated | null>(null);

  get numbers(): FormArray<FormControl<string>> {
    return this.guarantorForm.controls.numbers;
  }

  chooseProduct(p: LoanProduct): void {
    if (!this.available(p)) {
      return;
    }
    this.productForm.controls.product.setValue(p.shortName);
    const term = this.amountForm.controls.term.value;
    if (term && term > p.maxTermMonths) {
      this.amountForm.controls.term.setValue(null);
    }
    this.amountForm.controls.amount.updateValueAndValidity();
    while (this.numbers.length < Math.max(1, p.minGuarantors)) {
      this.addGuarantor();
    }
    this.numbers.updateValueAndValidity();
  }

  /** The member can request this loan now: the maximum is above zero and not below the product's minimum. */
  available(p: LoanProduct): boolean {
    return p.maxAmount > 0 && p.maxAmount >= (p.minAmount ?? 0);
  }

  choosePurpose(p: string): void {
    this.purposeForm.controls.purpose.setValue(p);
  }

  addGuarantor(): void {
    this.numbers.push(
      this.fb.control('', [
        Validators.required,
        Validators.pattern(/^\s*[A-Za-z0-9/-]{2,30}\s*$/)
      ])
    );
  }

  removeGuarantor(i: number): void {
    this.numbers.removeAt(i);
  }

  upper(i: number): void {
    const c = this.numbers.at(i);
    const v = c.value.toUpperCase();
    if (v !== c.value) {
      c.setValue(v);
    }
  }

  submit(): void {
    const p = this.product();
    const { amount, term } = this.amountForm.getRawValue();
    if (!p || !amount || !term || this.sending()) {
      return;
    }
    this.sending.set(true);
    this.sendError.set(null);
    this.api
      .requestLoan({
        productShortName: p.shortName,
        amount: Number(amount),
        termMonths: Number(term),
        purpose: this.purposeText(),
        guarantorMemberNos: this.guarantorList()
      })
      .subscribe({
        next: (r) => {
          this.sending.set(false);
          this.created.set(r);
          this.pending.load();
        },
        error: (e: unknown) => {
          this.sending.set(false);
          this.sendError.set(errorText(e, 'We could not send your application. Please try again.'));
        }
      });
  }

  private rangeCheck(c: AbstractControl): ValidationErrors | null {
    const p = this.product?.();
    if (!p || c.value == null || c.value === '') {
      return null;
    }
    if (Number(c.value) > p.maxAmount) {
      return { overMax: { max: p.maxAmount } };
    }
    return p.minAmount && Number(c.value) < p.minAmount ? { underMin: { min: p.minAmount } } : null;
  }

  private guarantorCheck(a: AbstractControl): ValidationErrors | null {
    const list = ((a.value as string[]) ?? []).map((n) => (n ?? '').trim().toUpperCase()).filter(Boolean);
    const min = this.product?.()?.minGuarantors ?? 0;
    const own = this.session?.member()?.memberNo?.toUpperCase();
    if (own && list.includes(own)) {
      return { own: true };
    }
    if (new Set(list).size !== list.length) {
      return { duplicate: true };
    }
    if (list.length < min) {
      return { tooFew: { min } };
    }
    return null;
  }
}
