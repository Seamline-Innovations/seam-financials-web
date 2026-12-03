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
    <div class="page wide">
      <mifosx-page-head title="Statements" subtitle="Choose an account to see money in and out."></mifosx-page-head>
      @if (!store.data() && store.loading()) {
        <mifosx-skeleton [rows]="3" label="Loading your accounts"></mifosx-skeleton>
      } @else if (!store.data() && store.error()) {
        <mat-card><mifosx-error [message]="store.error()" (retry)="store.load(true)"></mifosx-error></mat-card>
      } @else {
        <nav class="acct-grid" aria-label="Accounts">
          @for (a of store.accounts(); track a.account.id) {
            <a class="card-link" [routerLink]="['/statements', a.account.id]">
              <mat-card class="acct-card">
                <div class="acct-top">
                  <span class="acct-icon"
                    ><mat-icon aria-hidden="true">{{
                      a.kind === 'deposits' ? 'savings' : 'account_balance_wallet'
                    }}</mat-icon></span
                  >
                  <span class="chip">{{ a.account.accountNo }}</span>
                </div>
                <span class="acct-name">{{ a.kind === 'deposits' ? 'Deposits (BOSA)' : a.account.product }}</span>
                <span class="acct-balance amount">{{ a.account.balance | kes }}</span>
                <span class="acct-foot">View statement <mat-icon aria-hidden="true">arrow_forward</mat-icon></span>
              </mat-card>
            </a>
          }
          @if (store.data()?.shares; as sh) {
            <a class="card-link" routerLink="/statements/shares">
              <mat-card class="acct-card">
                <div class="acct-top">
                  <span class="acct-icon"><mat-icon aria-hidden="true">pie_chart</mat-icon></span>
                  <span class="chip">{{ sh.shares | num }} shares</span>
                </div>
                <span class="acct-name">Share capital</span>
                <span class="acct-balance amount">{{ sh.value | kes }}</span>
                <span class="acct-foot">View statement <mat-icon aria-hidden="true">arrow_forward</mat-icon></span>
              </mat-card>
            </a>
          }
        </nav>
        @if (!store.accounts().length && !store.data()?.shares) {
          <mat-card>
            <mifosx-empty
              icon="receipt_long"
              title="No accounts yet"
              text="Statements show here once your SACCO opens your accounts."
            ></mifosx-empty>
          </mat-card>
        }
        <p class="muted hint">
          <mat-icon aria-hidden="true">info</mat-icon> For a loan statement, open the loan under
          <a routerLink="/loans">Loans</a>.
        </p>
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
