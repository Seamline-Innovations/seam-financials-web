/** Copyright (c) Seamline Innovations Ltd. Seam Financials. */
import { SeamPageHeaderComponent } from '../shared/seam-page-header.component';
import { DecimalPipe, DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { combineLatest } from 'rxjs';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';

import { CheckoffApiService, errorMessage, saveBlob } from './checkoff-api.service';
import { currentMonth, monthOptions } from './checkoff-labels';
import { DemandLine, DemandSchedule, EmployerSummary } from './checkoff.models';
import { ConfirmDialogComponent, ConfirmDialogData } from './confirm-dialog.component';

/** One employer's demand schedule for a month: what to deduct per member, with an Excel copy to send to the employer. */
@Component({
  selector: 'mifosx-seam-demand-schedule',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    SeamPageHeaderComponent,
    DecimalPipe,
    DatePipe,
    FormsModule,
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatIconModule,
    MatProgressBarModule,
    MatSelectModule,
    MatTableModule,
    MatTooltipModule
  ],
  templateUrl: './demand-schedule.component.html',
  styleUrls: ['./checkoff-shared.scss']
})
export class DemandScheduleComponent implements OnInit {
  private api = inject(CheckoffApiService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private dialog = inject(MatDialog);
  private snack = inject(MatSnackBar);
  private destroyRef = inject(DestroyRef);

  readonly months = monthOptions();
  readonly employers = signal<EmployerSummary[]>([]);
  readonly schedule = signal<DemandSchedule | null>(null);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly busy = signal<'download' | 'refresh' | null>(null);
  readonly columns = [
    'payroll',
    'member',
    'name',
    'deposit',
    'shares',
    'instalments',
    'arrears',
    'total'
  ];

  employerId: number | null = null;
  month = currentMonth();

  ngOnInit(): void {
    this.api.employers().subscribe({
      next: (list) => this.employers.set(list),
      error: () => this.employers.set([])
    });
    combineLatest([
      this.route.paramMap,
      this.route.queryParamMap
    ])
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(
        ([
          params,
          query
        ]) => {
          this.employerId = Number(params.get('employerId')) || null;
          this.month = query.get('month') || currentMonth();
          if (!this.months.some((m) => m.value === this.month)) {
            this.month = currentMonth();
          }
          this.load();
        }
      );
  }

  choose(): void {
    if (this.employerId) {
      this.router.navigate(
        [
          '/sacco/checkoff/employers',
          this.employerId
        ],
        { queryParams: { month: this.month }, replaceUrl: true }
      );
    }
  }

  load(): void {
    if (!this.employerId) {
      this.loading.set(false);
      this.schedule.set(null);
      return;
    }
    this.loading.set(true);
    this.error.set(null);
    this.api.demand(this.employerId, this.month).subscribe({
      next: (s) => {
        this.schedule.set(s);
        this.loading.set(false);
      },
      error: async (e) => {
        this.error.set(await errorMessage(e));
        this.schedule.set(null);
        this.loading.set(false);
      }
    });
  }

  download(): void {
    const s = this.schedule();
    if (!s) {
      return;
    }
    this.busy.set('download');
    this.api.demandExcel(s.employerId, s.month).subscribe({
      next: (blob) => {
        saveBlob(blob, `Check-off demand ${s.employerCode || s.employerName} ${s.month}.xlsx`);
        this.busy.set(null);
      },
      error: async (e) => {
        this.busy.set(null);
        this.snack.open(await errorMessage(e), 'Close', { duration: 8000 });
      }
    });
  }

  refresh(): void {
    const s = this.schedule();
    if (!s) {
      return;
    }
    const data: ConfirmDialogData = {
      title: 'Rebuild this schedule from Fineract?',
      message:
        'The schedule is rebuilt from members’ current loans, shares and deposit agreements. Do this only if you have not sent it to ' +
        'the employer yet.',
      confirm: 'Rebuild schedule'
    };
    this.dialog
      .open(ConfirmDialogComponent, { data, maxWidth: '480px', width: 'calc(100vw - 32px)' })
      .afterClosed()
      .subscribe((ok) => {
        if (!ok) {
          return;
        }
        this.busy.set('refresh');
        this.api.refreshDemand(s.employerId, s.month).subscribe({
          next: (fresh) => {
            this.schedule.set(fresh);
            this.busy.set(null);
            this.snack.open('Schedule rebuilt from Fineract.', 'Close', { duration: 4000 });
          },
          error: async (e) => {
            this.busy.set(null);
            this.snack.open(await errorMessage(e), 'Close', { duration: 10000 });
          }
        });
      });
  }

  loansTooltip(line: DemandLine): string {
    return line.loans
      .map((l) => `${l.product} ${l.accountNo}: instalment ${l.instalment.toFixed(2)}, arrears ${l.arrears.toFixed(2)}`)
      .join('\n');
  }
}
