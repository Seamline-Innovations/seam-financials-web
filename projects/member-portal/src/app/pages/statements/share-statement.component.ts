/**
 * Copyright (c) Seamline Innovations Ltd. Seam Financials.
 */
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { RouterLink } from '@angular/router';
import { loadable } from '../../core/loadable';
import { PortalApiService } from '../../core/portal-api.service';
import { SummaryStore } from '../../core/summary.store';
import { DayPipe, KesPipe, NumPipe } from '../../shared/money.pipe';
import { PageHeadComponent } from '../../shared/page-head.component';
import { EmptyComponent, ErrorStateComponent, SkeletonComponent } from '../../shared/states.component';

/** Shares bought (and any transferred out), with the total against the SACCO's minimum. */
@Component({
  selector: 'mifosx-share-statement',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatIconModule,
    MatProgressBarModule,
    KesPipe,
    NumPipe,
    DayPipe,
    PageHeadComponent,
    SkeletonComponent,
    EmptyComponent,
    ErrorStateComponent
  ],
  template: `
    <div class="page wide">
      <mifosx-page-head title="Shares" subtitle="Your shares in the SACCO" back="/statements"></mifosx-page-head>
      <div class="statement-grid">
        <section class="side" aria-label="Your shares">
          @if (shares(); as sh) {
            <mat-card>
              <mat-card-content>
                <dl class="details totals">
                  <dt>Shares</dt>
                  <dd>{{ sh.shares | num }}</dd>
                  <dt>Value</dt>
                  <dd>{{ sh.value | kes }}</dd>
                  @if (sh.minimumShares > 0) {
                    <dt>SACCO minimum</dt>
                    <dd>{{ sh.minimumShares | num }} ({{ sh.minimumValue | kes }})</dd>
                  }
                </dl>
                @if (sh.minimumShares > 0 && sh.shares < sh.minimumShares) {
                  <mat-progress-bar
                    mode="determinate"
                    [value]="percent()"
                    class="bar"
                    aria-hidden="true"
                  ></mat-progress-bar>
                  <p class="muted small">{{ percent() }}% of the minimum</p>
                  <a mat-stroked-button routerLink="/pay" [queryParams]="{ target: 'shares' }" class="full-width">
                    <mat-icon>phone_iphone</mat-icon>
                    Buy shares with M-Pesa
                  </a>
                }
              </mat-card-content>
            </mat-card>
          } @else if (store.loading()) {
            <mifosx-skeleton [rows]="1" label="Loading your shares"></mifosx-skeleton>
          }
        </section>
        <section aria-label="Share transactions">
          @if (lines.loading() && !lines.data()) {
            <mifosx-skeleton [rows]="3" label="Loading share transactions"></mifosx-skeleton>
          } @else if (lines.error()) {
            <mat-card><mifosx-error [message]="lines.error()" (retry)="lines.load()"></mifosx-error></mat-card>
          } @else if (lines.data(); as st) {
            <mat-card class="lines-card">
              @if (st.lines.length) {
                <ul class="rows" aria-label="Share transactions">
                  @for (l of st.lines; track $index) {
                    <li>
                      <div class="row-main">
                        <span class="line-desc">{{ l.description }}</span>
                        <span class="amount line-amount" [class.credit]="l.shares > 0">
                          {{ l.shares > 0 ? '+' : '' }}{{ l.shares | num }} shares
                        </span>
                      </div>
                      <div class="row-sub">
                        <span>{{ l.date | day }}</span>
                        <span class="amount">{{ l.amount | kes }}</span>
                      </div>
                    </li>
                  }
                </ul>
              } @else {
                <mifosx-empty icon="pie_chart" title="No share transactions yet"></mifosx-empty>
              }
            </mat-card>
          }
        </section>
      </div>
    </div>
  `,
  styleUrl: './statements.scss'
})
export class ShareStatementComponent {
  readonly store = inject(SummaryStore);
  private api = inject(PortalApiService);
  readonly lines = loadable(() => this.api.shareStatement());
  readonly shares = computed(() => this.store.data()?.shares ?? null);
  readonly percent = computed(() => {
    const s = this.shares();
    return s && s.minimumShares > 0 ? Math.min(100, Math.floor((s.shares / s.minimumShares) * 100)) : 100;
  });

  constructor() {
    this.store.load();
  }
}
