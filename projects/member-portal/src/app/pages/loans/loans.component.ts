/**
 * Copyright (c) Seamline Innovations Ltd. Seam Financials.
 */
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { loadable } from '../../core/loadable';
import { PortalApiService } from '../../core/portal-api.service';
import { SummaryStore } from '../../core/summary.store';
import { LoanCardComponent } from '../../shared/loan-card.component';
import { PageHeadComponent } from '../../shared/page-head.component';
import { PendingLoansComponent } from '../../shared/pending-loans.component';
import { EmptyComponent, ErrorStateComponent, SkeletonComponent } from '../../shared/states.component';

/** All the member's loans, and applications still being reviewed. */
@Component({
  selector: 'mifosx-loans',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatIconModule,
    LoanCardComponent,
    PageHeadComponent,
    PendingLoansComponent,
    SkeletonComponent,
    EmptyComponent,
    ErrorStateComponent
  ],
  template: `
    <div class="page wide">
      <mifosx-page-head title="Loans" subtitle="What you owe, what is due next, and your applications.">
        <a mat-flat-button color="primary" routerLink="/loans/request" class="head-action">
          <mat-icon>add</mat-icon>
          Request a loan
        </a>
      </mifosx-page-head>

      <div class="loans-grid">
        <section aria-labelledby="active-title">
          <h2 class="section-title" id="active-title">Your loans</h2>
          @if (!store.data() && store.loading()) {
            <mifosx-skeleton [rows]="2" label="Loading your loans"></mifosx-skeleton>
          } @else if (!store.data() && store.error()) {
            <mat-card><mifosx-error [message]="store.error()" (retry)="store.load(true)"></mifosx-error></mat-card>
          } @else {
            <div class="stack">
              @for (l of store.data()?.loans ?? []; track l.id) {
                <mifosx-loan-card [loan]="l"></mifosx-loan-card>
              } @empty {
                <mat-card>
                  <mifosx-empty
                    icon="account_balance"
                    title="You have no loans"
                    text="See which loans you qualify for and how much you can borrow."
                  >
                    <a mat-stroked-button routerLink="/loans/request">Request a loan</a>
                  </mifosx-empty>
                </mat-card>
              }
            </div>
          }
        </section>

        <section aria-labelledby="pending-title">
          <h2 class="section-title" id="pending-title">Applications</h2>
          @if (pending.loading() && !pending.data()) {
            <mifosx-skeleton [rows]="1" label="Loading your applications"></mifosx-skeleton>
          } @else if (pending.error()) {
            <mat-card><mifosx-error [message]="pending.error()" (retry)="pending.load()"></mifosx-error></mat-card>
          } @else if (pending.data()?.length) {
            <mifosx-pending-loans [loans]="pending.data()!"></mifosx-pending-loans>
          } @else {
            <mat-card>
              <mifosx-empty
                icon="hourglass_empty"
                title="No applications waiting"
                text="Loans you request show here while your SACCO reviews them."
              ></mifosx-empty>
            </mat-card>
          }
        </section>
      </div>
    </div>
  `,
  styleUrl: './loans.component.scss'
})
export class LoansComponent {
  readonly store = inject(SummaryStore);
  private api = inject(PortalApiService);
  readonly pending = loadable(() => this.api.loanRequests());

  constructor() {
    this.store.load(true);
  }
}
