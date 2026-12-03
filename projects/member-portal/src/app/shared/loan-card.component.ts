/**
 * Copyright (c) Seamline Innovations Ltd. Seam Financials.
 */
import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { RouterLink } from '@angular/router';
import { daysUntil } from '../core/format';
import { repaidPercent } from '../core/loan-math';
import { Loan } from '../core/portal.models';
import { DayPipe, FromTodayPipe, KesPipe } from './money.pipe';

/** One loan: what is left, the next payment, any overdue amount said calmly, and "Pay this loan". */
@Component({
  selector: 'mifosx-loan-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatIconModule,
    MatProgressBarModule,
    KesPipe,
    DayPipe,
    FromTodayPipe
  ],
  template: `
    <mat-card>
      <a class="card-top" [routerLink]="['/loans', loan().id]" [attr.aria-label]="ariaLabel()">
        <mat-card-content>
          <div class="head">
            <span class="icon-circle"><mat-icon aria-hidden="true">account_balance</mat-icon></span>
            <div class="titles">
              <div class="title">{{ loan().product }}</div>
              <div class="sub">Loan {{ loan().accountNo }}</div>
            </div>
            <mat-icon class="chevron" aria-hidden="true">chevron_right</mat-icon>
          </div>
          <div class="label">Left to pay</div>
          <div class="big amount">{{ loan().outstanding | kes }}</div>
          <mat-progress-bar mode="determinate" [value]="repaid()" aria-hidden="true"></mat-progress-bar>
          <div class="progress-text">{{ repaid() }}% of {{ loan().principal | kes }} repaid</div>
          @if (loan().nextDueDate) {
            <div class="next">
              <mat-icon aria-hidden="true">event</mat-icon>
              @if (duePassed()) {
                <span>
                  A payment of <strong class="amount">{{ loan().nextDueAmount | kes }}</strong> was due on
                  {{ loan().nextDueDate | day }}
                </span>
              } @else {
                <span>
                  Next payment <strong class="amount">{{ loan().nextDueAmount | kes }}</strong> on
                  {{ loan().nextDueDate | day }} ({{ loan().nextDueDate | fromToday }})
                </span>
              }
            </div>
          }
        </mat-card-content>
      </a>
      @if (loan().arrears > 0) {
        <div class="note calm arrears">
          <mat-icon aria-hidden="true">schedule</mat-icon>
          <p>
            <strong class="amount">{{ loan().arrears | kes }}</strong> is overdue{{
              loan().daysInArrears > 0
                ? ' by ' + loan().daysInArrears + ' day' + (loan().daysInArrears === 1 ? '' : 's')
                : ''
            }}. Paying it soon keeps your loan record good.
          </p>
        </div>
      }
      <mat-card-actions>
        <a mat-stroked-button [routerLink]="['/pay']" [queryParams]="{ target: 'loan', loanId: loan().id }" class="pay">
          <mat-icon>phone_iphone</mat-icon>
          Pay this loan
        </a>
      </mat-card-actions>
    </mat-card>
  `,
  styleUrl: './cards.scss'
})
export class LoanCardComponent {
  readonly loan = input.required<Loan>();
  readonly repaid = computed(() => repaidPercent(this.loan().principal, this.loan().outstanding));
  readonly duePassed = computed(() => (daysUntil(this.loan().nextDueDate) ?? 0) < 0);
  readonly ariaLabel = computed(() => `${this.loan().product}, loan ${this.loan().accountNo}: details`);
}
