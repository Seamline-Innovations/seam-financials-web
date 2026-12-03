/**
 * Copyright (c) Seamline Innovations Ltd. Seam Financials.
 */
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { forkJoin, map, of, switchMap } from 'rxjs';
import { loadable } from '../../core/loadable';
import { PortalApiService } from '../../core/portal-api.service';
import { KesPipe } from '../../shared/money.pipe';
import { PageHeadComponent } from '../../shared/page-head.component';
import { EmptyComponent, ErrorStateComponent, SkeletonComponent } from '../../shared/states.component';
import { ChipComponent } from '../../shared/status-chip.component';

/** Loans the member guarantees for others, and who guarantees the member's own loans. */
@Component({
  selector: 'mifosx-guarantees',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    MatCardModule,
    MatIconModule,
    KesPipe,
    PageHeadComponent,
    SkeletonComponent,
    EmptyComponent,
    ErrorStateComponent,
    ChipComponent
  ],
  template: `
    <div class="page wide">
      <mifosx-page-head
        title="Guarantees"
        subtitle="Loans you stand behind, and who stands behind yours."
      ></mifosx-page-head>
      @if (data.loading() && !data.data()) {
        <div class="two">
          <mifosx-skeleton [rows]="2" label="Loading guarantees"></mifosx-skeleton>
          <mifosx-skeleton [rows]="1" label="Loading your guarantors"></mifosx-skeleton>
        </div>
      } @else if (data.error()) {
        <mat-card><mifosx-error [message]="data.error()" (retry)="data.load()"></mifosx-error></mat-card>
      } @else if (data.data(); as d) {
        <div class="two">
          <section aria-labelledby="given-title">
            <h2 class="section-title" id="given-title">Loans I guarantee</h2>
            <mat-card>
              @if (d.given.length) {
                <mat-card-content>
                  <ul class="rows">
                    @for (g of d.given; track g.loanAccountNo) {
                      <li>
                        <div class="row-main">
                          <span
                            ><strong>{{ g.borrower }}</strong></span
                          >
                          <span class="amount">{{ g.amount | kes }}</span>
                        </div>
                        <div class="row-sub">
                          <span>Loan {{ g.loanAccountNo }}</span>
                          <mifosx-chip [label]="g.loanStatus" [tone]="tone(g.loanStatus)"></mifosx-chip>
                        </div>
                      </li>
                    }
                  </ul>
                  <p class="total">
                    <span>Total you guarantee</span>
                    <strong class="amount">{{ givenTotal() | kes }}</strong>
                  </p>
                </mat-card-content>
              } @else {
                <mifosx-empty
                  icon="handshake"
                  title="You are not guaranteeing any loans"
                  text="When another member names you as a guarantor, the loan shows here."
                ></mifosx-empty>
              }
            </mat-card>
            <p class="muted hint">
              Guaranteeing a loan means part of your deposits stands behind it until it is repaid.
            </p>
          </section>

          <section aria-labelledby="mine-title">
            <h2 class="section-title" id="mine-title">Guarantors on my loans</h2>
            <div class="stack">
              @for (l of d.mine; track l.id) {
                <mat-card>
                  <mat-card-content>
                    <a class="loan-link" [routerLink]="['/loans', l.id]">
                      <strong>{{ l.product }}</strong> · Loan {{ l.accountNo }}
                    </a>
                    @if (l.guarantors.length) {
                      <ul class="rows">
                        @for (g of l.guarantors; track g.memberNo) {
                          <li>
                            <div class="row-main">
                              <span>{{ g.name }}</span>
                              <span class="amount">{{ g.amount | kes }}</span>
                            </div>
                            <div class="row-sub">
                              <span>Member {{ g.memberNo }}</span>
                            </div>
                          </li>
                        }
                      </ul>
                    } @else {
                      <p class="muted">No guarantors on this loan.</p>
                    }
                  </mat-card-content>
                </mat-card>
              } @empty {
                <mat-card>
                  <mifosx-empty
                    icon="group"
                    title="You have no loans"
                    text="Guarantors on your loans show here."
                  ></mifosx-empty>
                </mat-card>
              }
            </div>
          </section>
        </div>
      }
    </div>
  `,
  styles: [
    `
      .two {
        display: flex;
        flex-direction: column;
        gap: 0 24px;
      }
      .total {
        display: flex;
        justify-content: space-between;
        margin: 4px 0 0;
        padding-top: 12px;
        border-top: 1px solid var(--mp-border);
      }
      .hint {
        margin: 12px 4px;
        font-size: 14px;
      }
      .loan-link {
        display: inline-block;
        margin-bottom: 4px;
        text-decoration: none;
      }
      @media (width >= 900px) {
        .two {
          flex-direction: row;
          align-items: flex-start;
        }
        .two > * {
          flex: 1 1 0;
          min-width: 0;
        }
      }
    `
  ]
})
export class GuaranteesComponent {
  private api = inject(PortalApiService);
  readonly data = loadable(() =>
    this.api
      .summary()
      .pipe(
        switchMap((s) =>
          (s.loans?.length ? forkJoin(s.loans.map((l) => this.api.loan(l.id))) : of([])).pipe(
            map((mine) => ({ given: s.guaranteesGiven ?? [], mine }))
          )
        )
      )
  );
  readonly givenTotal = computed(() => (this.data.data()?.given ?? []).reduce((sum, g) => sum + (g.amount || 0), 0));

  tone(status: string): 'good' | 'calm' | 'neutral' | 'info' {
    const s = (status || '').toLowerCase();
    if (s.includes('arrear') || s.includes('overdue')) {
      return 'calm';
    }
    if (s.includes('closed') || s.includes('repaid')) {
      return 'good';
    }
    return s.includes('active') ? 'info' : 'neutral';
  }
}
