/**
 * Copyright (c) Seamline Innovations Ltd. Seam Financials.
 */
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { SummaryStore } from '../../core/summary.store';
import { KesPipe, NumPipe } from '../../shared/money.pipe';
import { PageHeadComponent } from '../../shared/page-head.component';
import { EmptyComponent, ErrorStateComponent, SkeletonComponent } from '../../shared/states.component';

/** Choose which account to see a statement for. */
@Component({
  selector: 'mifosx-statements',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    MatCardModule,
    MatIconModule,
    KesPipe,
    NumPipe,
    PageHeadComponent,
    SkeletonComponent,
    EmptyComponent,
    ErrorStateComponent
  ],
  template: `
    <div class="page">
      <mifosx-page-head title="Statements" subtitle="Choose an account to see money in and out."></mifosx-page-head>
      @if (!store.data() && store.loading()) {
        <mifosx-skeleton [rows]="3" label="Loading your accounts"></mifosx-skeleton>
      } @else if (!store.data() && store.error()) {
        <mat-card><mifosx-error [message]="store.error()" (retry)="store.load(true)"></mifosx-error></mat-card>
      } @else {
        <mat-card>
          <nav aria-label="Accounts">
            <ul class="rows links">
              @for (a of store.accounts(); track a.account.id) {
                <li>
                  <a [routerLink]="['/statements', a.account.id]">
                    <mat-icon aria-hidden="true">{{
                      a.kind === 'deposits' ? 'savings' : 'account_balance_wallet'
                    }}</mat-icon>
                    <span class="link-body">
                      <span class="link-title">{{ a.kind === 'deposits' ? 'Deposits' : 'Savings' }}</span>
                      <span class="link-text">{{ a.account.product }} · {{ a.account.accountNo }}</span>
                    </span>
                    <span class="amount">{{ a.account.balance | kes }}</span>
                    <mat-icon class="chevron" aria-hidden="true">chevron_right</mat-icon>
                  </a>
                </li>
              }
              @if (store.data()?.shares; as sh) {
                <li>
                  <a routerLink="/statements/shares">
                    <mat-icon aria-hidden="true">pie_chart</mat-icon>
                    <span class="link-body">
                      <span class="link-title">Shares</span>
                      <span class="link-text">{{ sh.shares | num }} shares</span>
                    </span>
                    <span class="amount">{{ sh.value | kes }}</span>
                    <mat-icon class="chevron" aria-hidden="true">chevron_right</mat-icon>
                  </a>
                </li>
              }
            </ul>
          </nav>
          @if (!store.accounts().length && !store.data()?.shares) {
            <mifosx-empty
              icon="receipt_long"
              title="No accounts yet"
              text="Statements show here once your SACCO opens your accounts."
            ></mifosx-empty>
          }
        </mat-card>
        <p class="muted hint">For a loan statement, open the loan under Loans.</p>
      }
    </div>
  `,
  styleUrl: './statements.scss'
})
export class StatementsComponent {
  readonly store = inject(SummaryStore);

  constructor() {
    this.store.load();
  }
}
