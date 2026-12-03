/**
 * Copyright (c) Seamline Innovations Ltd. Seam Financials.
 */
import { ChangeDetectionStrategy, Component, computed, effect, inject, input, untracked } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTabsModule } from '@angular/material/tabs';
import { RouterLink } from '@angular/router';
import { loadable } from '../../core/loadable';
import { daysUntil } from '../../core/format';
import { repaidPercent } from '../../core/loan-math';
import { PortalApiService } from '../../core/portal-api.service';
import { DayPipe, FromTodayPipe, KesPipe } from '../../shared/money.pipe';
import { PageHeadComponent } from '../../shared/page-head.component';
import { EmptyComponent, ErrorStateComponent, SkeletonComponent } from '../../shared/states.component';
import { InstalmentChipComponent } from '../../shared/status-chip.component';

/** One loan: progress, the repayment schedule, guarantors and payments made. */
@Component({
  selector: 'mifosx-loan-detail',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatIconModule,
    MatProgressBarModule,
    MatTabsModule,
    KesPipe,
    DayPipe,
    FromTodayPipe,
    PageHeadComponent,
    SkeletonComponent,
    EmptyComponent,
    ErrorStateComponent,
    InstalmentChipComponent
  ],
  templateUrl: './loan-detail.component.html',
  styleUrl: './loan-detail.component.scss'
})
export class LoanDetailComponent {
  /** From the route (`loans/:loanId`). */
  readonly loanId = input.required<string>();
  private api = inject(PortalApiService);
  readonly loan = loadable(() => this.api.loan(Number(this.loanId())), { immediate: false });
  readonly repaid = computed(() => {
    const l = this.loan.data();
    return l ? repaidPercent(l.principal, l.outstanding) : 0;
  });
  readonly paidSoFar = computed(() => {
    const l = this.loan.data();
    return l ? Math.max(0, l.principal - l.outstanding) : 0;
  });
  readonly duePassed = computed(() => (daysUntil(this.loan.data()?.nextDueDate) ?? 0) < 0);
  readonly instalmentsLeft = computed(
    () => (this.loan.data()?.schedule ?? []).filter((i) => i.status !== 'paid').length
  );

  constructor() {
    effect(() => {
      this.loanId();
      untracked(() => this.loan.load());
    });
  }
}
