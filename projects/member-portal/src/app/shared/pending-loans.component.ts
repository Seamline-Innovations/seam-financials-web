/**
 * Copyright (c) Seamline Innovations Ltd. Seam Financials.
 */
import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { PendingLoan } from '../core/portal.models';
import { DayPipe, KesPipe } from './money.pipe';
import { ChipComponent } from './status-chip.component';

/** The server's status words, shown as given; approved ones in green. */
export function applicationStatus(status: string | null | undefined): { label: string; approved: boolean } {
  const label = status || 'Pending approval';
  return { label, approved: /^approved/i.test(label) };
}

/** Loan applications the SACCO has not paid out yet. */
@Component({
  selector: 'mifosx-pending-loans',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    MatCardModule,
    KesPipe,
    DayPipe,
    ChipComponent
  ],
  template: `
    <mat-card>
      <mat-card-content>
        <ul class="rows">
          @for (l of loans(); track l.id) {
            <li>
              <div class="row-main">
                <span>
                  <strong>{{ l.product }}</strong>
                </span>
                <span class="amount">{{ l.principal | kes }}</span>
              </div>
              <div class="row-sub">
                <span>
                  Application {{ l.accountNo }}{{ l.submittedOn ? ' · sent ' + (l.submittedOn | day) : '' }}
                </span>
                <mifosx-chip
                  [label]="status(l.status).label"
                  [tone]="status(l.status).approved ? 'good' : 'info'"
                ></mifosx-chip>
              </div>
            </li>
          }
        </ul>
      </mat-card-content>
    </mat-card>
  `
})
export class PendingLoansComponent {
  readonly loans = input.required<PendingLoan[]>();
  readonly status = applicationStatus;
}
