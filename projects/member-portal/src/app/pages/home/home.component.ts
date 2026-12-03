/**
 * Copyright (c) Seamline Innovations Ltd. Seam Financials.
 */
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { greeting } from '../../core/format';
import { SessionService } from '../../core/session.service';
import { SummaryStore } from '../../core/summary.store';
import { BalanceCardComponent, SharesCardComponent } from '../../shared/balance-card.component';
import { LoanCardComponent } from '../../shared/loan-card.component';
import { DayPipe, KesPipe } from '../../shared/money.pipe';
import { EmptyComponent, ErrorStateComponent, SkeletonComponent } from '../../shared/states.component';

/** The member's money at a glance, and the things they come to do. */
@Component({
  selector: 'mifosx-home',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatIconModule,
    BalanceCardComponent,
    SharesCardComponent,
    LoanCardComponent,
    SkeletonComponent,
    EmptyComponent,
    ErrorStateComponent,
    KesPipe,
    DayPipe
  ],
  templateUrl: './home.component.html',
  styleUrl: './home.component.scss'
})
export class HomeComponent {
  private session = inject(SessionService);
  readonly store = inject(SummaryStore);

  readonly hello = `${greeting()}, ${this.session.member()?.firstName ?? ''}`.replace(/, $/, '');
  readonly summary = this.store.data;
  readonly guaranteeTotal = computed(() =>
    (this.summary()?.guaranteesGiven ?? []).reduce((sum, g) => sum + (g.amount || 0), 0)
  );

  readonly quick = [
    { path: '/pay', label: 'Pay', icon: 'phone_iphone' },
    { path: '/loans/request', label: 'Request a loan', icon: 'request_quote' },
    { path: '/statements', label: 'Statements', icon: 'receipt_long' },
    { path: '/guarantees', label: 'Guarantees', icon: 'handshake' }
  ];

  constructor() {
    // Fresh balances every time Home opens (after a payment, for example); the last ones stay on screen meanwhile.
    this.store.load(true);
  }
}
