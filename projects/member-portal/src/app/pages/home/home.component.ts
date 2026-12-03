/**
 * Copyright (c) Seamline Innovations Ltd. Seam Financials.
 */
import { ChangeDetectionStrategy, Component, computed, effect, inject, untracked } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { RouterLink } from '@angular/router';
import { forkJoin, map, of } from 'rxjs';
import { daysUntil, greeting, parseDate, presetRange } from '../../core/format';
import { loadable } from '../../core/loadable';
import { repaidPercent } from '../../core/loan-math';
import { Account, Loan, StatementLine } from '../../core/portal.models';
import { PortalApiService } from '../../core/portal-api.service';
import { SessionService } from '../../core/session.service';
import { SummaryStore } from '../../core/summary.store';
import { DayPipe, FromTodayPipe, KesPipe, NumPipe } from '../../shared/money.pipe';
import { EmptyComponent, ErrorStateComponent } from '../../shared/states.component';

interface Activity extends StatementLine {
  account: string;
}

const LONG_DATE = new Intl.DateTimeFormat('en-KE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

/** The member's money at a glance: what they have, what they owe, what is due, what moved lately, and what to do next. */
@Component({
  selector: 'mifosx-home',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatIconModule,
    MatProgressBarModule,
    MatTooltipModule,
    EmptyComponent,
    ErrorStateComponent,
    KesPipe,
    NumPipe,
    DayPipe,
    FromTodayPipe
  ],
  templateUrl: './home.component.html',
  styleUrl: './home.component.scss'
})
export class HomeComponent {
  private session = inject(SessionService);
  private api = inject(PortalApiService);
  readonly store = inject(SummaryStore);

  readonly hello = `${greeting()}, ${this.session.member()?.firstName ?? ''}`.replace(/, $/, '');
  readonly today = LONG_DATE.format(new Date());
  readonly summary = this.store.data;

  /** Deposits, savings and shares together: what the member owns at the SACCO. */
  readonly totalSaved = computed(() => {
    const s = this.summary();
    if (!s) return 0;
    return (s.deposits?.balance ?? 0) + s.savings.reduce((t, a) => t + a.balance, 0) + (s.shares?.value ?? 0);
  });
  readonly savingsTotal = computed(() => (this.summary()?.savings ?? []).reduce((t, a) => t + a.balance, 0));
  readonly loanTotal = computed(() => (this.summary()?.loans ?? []).reduce((t, l) => t + l.outstanding, 0));
  readonly arrearsTotal = computed(() => (this.summary()?.loans ?? []).reduce((t, l) => t + (l.arrears || 0), 0));
  readonly guaranteeTotal = computed(() =>
    (this.summary()?.guaranteesGiven ?? []).reduce((sum, g) => sum + (g.amount || 0), 0)
  );

  /** The loan payment that comes first (an overdue one before any upcoming one). */
  readonly nextDue = computed<Loan | null>(() => {
    const due = (this.summary()?.loans ?? []).filter((l) => l.nextDueDate && (l.nextDueAmount ?? 0) > 0);
    due.sort((a, b) => (daysUntil(a.nextDueDate) ?? 0) - (daysUntil(b.nextDueDate) ?? 0));
    return due[0] ?? null;
  });
  readonly nextDueDays = computed(() => daysUntil(this.nextDue()?.nextDueDate) ?? 0);
  readonly dueMonth = computed(() => {
    const d = parseDate(this.nextDue()?.nextDueDate);
    return d ? d.toLocaleString('en-KE', { month: 'short' }) : '';
  });
  readonly dueDay = computed(() => parseDate(this.nextDue()?.nextDueDate)?.getDate() ?? '');

  readonly accounts = computed<{ account: Account; title: string; icon: string }[]>(() => {
    const s = this.summary();
    if (!s) return [];
    return [
      ...(s.deposits ? [{ account: s.deposits, title: 'Deposits (BOSA)', icon: 'savings' }] : []),
      ...s.savings.map((a) => ({ account: a, title: a.product, icon: 'account_balance_wallet' }))
    ];
  });

  readonly sharesPercent = computed(() => {
    const sh = this.summary()?.shares;
    if (!sh || sh.minimumShares <= 0) return 100;
    return Math.min(100, Math.floor((sh.shares / sh.minimumShares) * 100));
  });

  /** The most the member can borrow today, across the loan products open to them. */
  readonly limit = loadable(() =>
    this.api.loanProducts().pipe(map((ps) => ps.reduce((m, p) => Math.max(m, p.maxAmount || 0), 0)))
  );

  /** The latest movements on deposits and savings, newest first. */
  readonly activity = loadable(
    () => {
      const ids = this.accountIds();
      if (!ids.length) return of([] as Activity[]);
      const { from, to } = presetRange('90d');
      return forkJoin(
        ids.map((a) =>
          this.api.statement(a.id, from, to).pipe(map((st) => st.lines.map((l) => ({ ...l, account: a.name }))))
        )
      ).pipe(
        map((all) =>
          all
            .flat()
            .sort((a, b) => b.date.localeCompare(a.date))
            .slice(0, 7)
        )
      );
    },
    { immediate: false }
  );

  readonly quick = [
    { path: '/pay', label: 'Pay with M-Pesa', text: 'Deposits, savings, shares or a loan', icon: 'phone_iphone' },
    { path: '/loans/request', label: 'Request a loan', text: 'See what you qualify for', icon: 'add_card' },
    { path: '/statements', label: 'Statements', text: 'Every deposit and withdrawal', icon: 'receipt_long' },
    { path: '/guarantees', label: 'Guarantees', text: 'Loans you stand behind', icon: 'handshake' }
  ];

  private loadedActivity = false;

  constructor() {
    // Fresh balances every time Home opens (after a payment, for example); the last ones stay on screen meanwhile.
    this.store.load(true);
    // Recent activity needs the account list, so it loads once the balances are in.
    effect(() => {
      if (this.summary() && !this.loadedActivity) {
        this.loadedActivity = true;
        untracked(() => this.activity.load());
      }
    });
  }

  repaid(l: Loan): number {
    return repaidPercent(l.principal, l.outstanding);
  }

  private accountIds(): { id: number; name: string }[] {
    return this.accounts().map((a) => ({ id: a.account.id, name: a.title }));
  }
}
