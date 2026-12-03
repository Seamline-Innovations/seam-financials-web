/**
 * Copyright (c) Seamline Innovations Ltd. Seam Financials.
 */
import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { RouterLink } from '@angular/router';
import { Account, Shares } from '../core/portal.models';
import { KesPipe, NumPipe } from './money.pipe';

/** Deposits or a savings account: the balance, tappable to its statement. */
@Component({
  selector: 'mifosx-balance-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    MatCardModule,
    MatIconModule,
    KesPipe
  ],
  template: `
    <a class="card-link" [routerLink]="['/statements', account().id]" [attr.aria-label]="ariaLabel()">
      <mat-card>
        <mat-card-content>
          <div class="head">
            <span class="icon-circle"
              ><mat-icon aria-hidden="true">{{ icon() }}</mat-icon></span
            >
            <div class="titles">
              <div class="title">{{ title() }}</div>
              <div class="sub">{{ account().product }} · {{ account().accountNo }}</div>
            </div>
            <mat-icon class="chevron" aria-hidden="true">chevron_right</mat-icon>
          </div>
          <div class="big amount">{{ account().balance | kes }}</div>
          @if (kind() === 'savings' && account().available !== account().balance) {
            <div class="label">You can use {{ account().available | kes }}</div>
          }
        </mat-card-content>
      </mat-card>
    </a>
  `,
  styleUrl: './cards.scss'
})
export class BalanceCardComponent {
  readonly account = input.required<Account>();
  readonly kind = input<'deposits' | 'savings'>('savings');
  readonly title = computed(() => (this.kind() === 'deposits' ? 'Deposits' : 'Savings'));
  readonly icon = computed(() => (this.kind() === 'deposits' ? 'savings' : 'account_balance_wallet'));
  readonly ariaLabel = computed(() => `${this.title()}, ${this.account().product}: see statement`);
}

/** Shares: count and value, and how far to the SACCO's minimum. */
@Component({
  selector: 'mifosx-shares-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    MatCardModule,
    MatIconModule,
    MatProgressBarModule,
    KesPipe,
    NumPipe
  ],
  template: `
    <a class="card-link" routerLink="/statements/shares" aria-label="Shares: see statement">
      <mat-card>
        <mat-card-content>
          <div class="head">
            <span class="icon-circle"><mat-icon aria-hidden="true">pie_chart</mat-icon></span>
            <div class="titles">
              <div class="title">Shares</div>
              <div class="sub">{{ shares().shares | num }} shares</div>
            </div>
            <mat-icon class="chevron" aria-hidden="true">chevron_right</mat-icon>
          </div>
          <div class="big amount">{{ shares().value | kes }}</div>
          @if (shares().minimumShares > 0) {
            <mat-progress-bar
              mode="determinate"
              [value]="percent()"
              [attr.aria-label]="'Shares towards the minimum: ' + percent() + '%'"
            ></mat-progress-bar>
            @if (met()) {
              <div class="goal-met"><mat-icon aria-hidden="true">verified</mat-icon> You have the minimum shares</div>
            } @else {
              <div class="shares-meta">
                <span>{{ percent() }}% of the minimum</span>
                <span>Minimum {{ shares().minimumShares | num }} ({{ shares().minimumValue | kes }})</span>
              </div>
            }
          }
        </mat-card-content>
      </mat-card>
    </a>
  `,
  styleUrl: './cards.scss'
})
export class SharesCardComponent {
  readonly shares = input.required<Shares>();
  readonly met = computed(() => this.shares().shares >= this.shares().minimumShares);
  readonly percent = computed(() => {
    const s = this.shares();
    return s.minimumShares > 0 ? Math.min(100, Math.floor((s.shares / s.minimumShares) * 100)) : 100;
  });
}
