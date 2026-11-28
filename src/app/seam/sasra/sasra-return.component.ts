/**
 * Copyright (c) Seamline Innovations Ltd. Seam Financials.
 */
import { SeamPageHeaderComponent } from '../shared/seam-page-header.component';
import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe, PercentPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { combineLatest } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatChipsModule } from '@angular/material/chips';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';

import { SeamApiService } from '../shared/seam-api.service';
import {
  ClassifiedLoan,
  STATUS_TEXT,
  SasraReturn,
  ReturnTest,
  hasValue,
  problemText,
  saveBlob,
  toIsoDate
} from './sasra.models';

/** One return laid out as the SASRA form, with how each figure is derived, the tests, the control checks and (Form 4) the loans per class. */
@Component({
  selector: 'mifosx-seam-sasra-return',
  standalone: true,
  imports: [
    SeamPageHeaderComponent,
    RouterLink,
    DatePipe,
    DecimalPipe,
    PercentPipe,
    MatButtonModule,
    MatChipsModule,
    MatIconModule,
    MatProgressBarModule
  ],
  templateUrl: './sasra-return.component.html',
  styleUrl: './sasra.styles.scss'
})
export class SasraReturnComponent implements OnInit {
  private api = inject(SeamApiService);
  private route = inject(ActivatedRoute);
  private destroyRef = inject(DestroyRef);

  readonly statusText = STATUS_TEXT;
  readonly has = hasValue;
  readonly classes = [
    'Performing',
    'Watch',
    'Substandard',
    'Doubtful',
    'Loss'
  ];
  code = '';
  asAt = toIsoDate(new Date());
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly ret = signal<SasraReturn | null>(null);
  readonly downloading = signal(false);
  readonly downloadError = signal<string | null>(null);
  readonly selectedClass = signal<string | null>(null);

  readonly classCounts = computed(() => {
    const counts: Record<string, number> = {};
    for (const l of this.ret()?.loans ?? []) {
      counts[l.loanClass] = (counts[l.loanClass] ?? 0) + 1;
    }
    return counts;
  });

  readonly visibleLoans = computed<ClassifiedLoan[]>(() => {
    const loans = this.ret()?.loans ?? [];
    const c = this.selectedClass();
    return c ? loans.filter((l) => l.loanClass === c) : loans;
  });

  ngOnInit(): void {
    combineLatest([
      this.route.paramMap,
      this.route.queryParamMap
    ])
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(
        ([
          p,
          q
        ]) => {
          this.code = p.get('code') ?? '';
          this.asAt = q.get('asAt') ?? toIsoDate(new Date());
          this.load();
        }
      );
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api.get<SasraReturn>(`sasra/returns/${encodeURIComponent(this.code)}`, { asAt: this.asAt }).subscribe({
      next: (r) => {
        this.ret.set(r);
        this.selectedClass.set(null);
        this.loading.set(false);
      },
      error: (e: HttpErrorResponse) => {
        this.ret.set(null);
        this.error.set(problemText(e));
        this.loading.set(false);
      }
    });
  }

  selectClass(c: string | null): void {
    this.selectedClass.set(this.selectedClass() === c ? null : c);
  }

  download(): void {
    const r = this.ret();
    if (!r) {
      return;
    }
    this.downloading.set(true);
    this.downloadError.set(null);
    this.api.download(`sasra/returns/${r.code}/excel`, { asAt: this.asAt }).subscribe({
      next: (blob) => {
        saveBlob(blob, `SASRA ${r.title} ${this.asAt}.xlsx`);
        this.downloading.set(false);
      },
      error: () => {
        this.downloadError.set('The workbook could not be downloaded. Try again.');
        this.downloading.set(false);
      }
    });
  }

  /** The margin over (or short of) the minimum, in the test's own unit. */
  margin(t: ReturnTest): number | null {
    return t.value == null ? null : t.value - t.minimum;
  }

  loanLink(l: ClassifiedLoan): string[] | null {
    return l.clientId != null ? [
          '/clients',
          `${l.clientId}`,
          'loans-accounts',
          `${l.loanId}`
        ] : null;
  }
}
