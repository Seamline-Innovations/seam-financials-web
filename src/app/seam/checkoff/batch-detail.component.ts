/** Copyright (c) Seamline Innovations Ltd. Seam Financials. */
import { SeamPageHeaderComponent } from '../shared/seam-page-header.component';
import { DatePipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatChipsModule } from '@angular/material/chips';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTabsModule } from '@angular/material/tabs';

import { CheckoffApiService, errorMessage, saveBlob } from './checkoff-api.service';
import { batchStatus, lineStatus, postingStatus, targetLabel } from './checkoff-labels';
import { Batch, BatchLine, Reconciliation } from './checkoff.models';
import { ConfirmDialogComponent, ConfirmDialogData } from './confirm-dialog.component';
import { StatusChipComponent } from './status-chip.component';

/** A remittance batch: the preview of how the money is split, posting it, the result per line, and the reconciliation. */
@Component({
  selector: 'mifosx-seam-batch-detail',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    SeamPageHeaderComponent,
    DatePipe,
    DecimalPipe,
    MatButtonModule,
    MatCardModule,
    MatChipsModule,
    MatIconModule,
    MatProgressBarModule,
    MatTabsModule,
    StatusChipComponent
  ],
  providers: [DecimalPipe],
  templateUrl: './batch-detail.component.html',
  styleUrls: [
    './checkoff-shared.scss',
    './batch-detail.component.scss'
  ]
})
export class BatchDetailComponent implements OnInit {
  private api = inject(CheckoffApiService);
  private route = inject(ActivatedRoute);
  private dialog = inject(MatDialog);
  private snack = inject(MatSnackBar);
  private num = inject(DecimalPipe);

  readonly batch = signal<Batch | null>(null);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly posting = signal(false);
  readonly postResult = signal<{ posted: number; failed: number; waiting: number } | null>(null);
  readonly filter = signal<string>('ALL');
  readonly expanded = signal<Set<number>>(new Set());

  readonly rec = signal<Reconciliation | null>(null);
  readonly recLoading = signal(false);
  readonly recError = signal<string | null>(null);

  readonly lineStatus = lineStatus;
  readonly batchStatus = batchStatus;
  readonly postingStatus = postingStatus;
  readonly targetLabel = targetLabel;

  readonly lines = computed(() => {
    const b = this.batch();
    const f = this.filter();
    if (!b) {
      return [];
    }
    if (f === 'ALL') {
      return b.lines;
    }
    if (f === 'PROBLEMS') {
      return b.lines.filter(
        (l) => l.unallocated > 0 || l.status === 'INVALID' || l.postings.some((p) => p.status === 'FAILED')
      );
    }
    return b.lines.filter((l) => l.status === f);
  });

  readonly filters = computed(() => {
    const b = this.batch();
    if (!b) {
      return [];
    }
    const order = [
      'MATCHED_IN_FULL',
      'SHORT_REMITTED',
      'OVER_REMITTED',
      'UNKNOWN_PAYROLL',
      'OTHER_EMPLOYER',
      'DUPLICATE',
      'INVALID'
    ];
    return order
      .filter((s) => b.totals.byStatus[s])
      .map((s) => ({ value: s, label: lineStatus(s)[0], count: b.totals.byStatus[s] }));
  });

  readonly canPost = computed(() => {
    const b = this.batch();
    return !!b && (b.status === 'PREVIEWED' || b.status === 'PARTLY_POSTED') && b.totals.pendingPostings > 0;
  });

  readonly canDiscard = computed(() => {
    const b = this.batch();
    return (
      !!b &&
      b.status === 'PREVIEWED' &&
      b.lines.every((l) => l.postings.every((p) => p.status === 'PENDING' || p.status === 'FAILED'))
    );
  });

  private id = 0;

  ngOnInit(): void {
    this.id = Number(this.route.snapshot.paramMap.get('id'));
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api.batch(this.id).subscribe({
      next: (b) => {
        this.batch.set(b);
        this.loading.set(false);
      },
      error: async (e) => {
        this.error.set(await errorMessage(e));
        this.loading.set(false);
      }
    });
  }

  toggle(line: BatchLine): void {
    const next = new Set(this.expanded());
    if (next.has(line.id)) {
      next.delete(line.id);
    } else {
      next.add(line.id);
    }
    this.expanded.set(next);
  }

  post(): void {
    const b = this.batch();
    if (!b) {
      return;
    }
    const money = (n: number) => 'KES ' + this.num.transform(n, '1.2-2');
    const pending = b.lines.flatMap((l) => l.postings).filter((p) => p.status !== 'POSTED');
    const data: ConfirmDialogData = {
      title: 'Post to member accounts?',
      message:
        `This makes ${pending.length} transactions in Fineract dated ${b.remittanceDate}, paid by Check-off. ` +
        'Lines already posted are skipped. Unknown or unmatched lines are not posted.',
      details: [
        { label: 'Received in file', value: money(b.totals.remitted) },
        { label: 'To post now', value: money(pending.reduce((s, p) => s + p.amount, 0)) },
        { label: 'Left unallocated', value: money(b.totals.unallocated) }
      ],
      confirm: 'Post now'
    };
    this.dialog
      .open(ConfirmDialogComponent, { data, maxWidth: '480px', width: 'calc(100vw - 32px)' })
      .afterClosed()
      .subscribe((ok) => {
        if (!ok) {
          return;
        }
        this.posting.set(true);
        this.api.post(b.id).subscribe({
          next: (after) => {
            this.batch.set(after);
            this.posting.set(false);
            this.rec.set(null);
            const all = after.lines.flatMap((l) => l.postings);
            this.postResult.set({
              posted: all.filter((p) => p.status === 'POSTED').length,
              failed: all.filter((p) => p.status === 'FAILED').length,
              waiting: all.filter((p) => p.status === 'IN_PROGRESS').length
            });
            if (all.some((p) => p.status === 'FAILED')) {
              this.filter.set('PROBLEMS');
            }
          },
          error: async (e) => {
            this.posting.set(false);
            this.snack.open(await errorMessage(e), 'Close', { duration: 10000 });
            this.load();
          }
        });
      });
  }

  discard(): void {
    const b = this.batch();
    if (!b) {
      return;
    }
    const data: ConfirmDialogData = {
      title: 'Discard this batch?',
      message:
        'Nothing has been posted from it. Discard it if the wrong file or month was uploaded; you can then upload the right one.',
      confirm: 'Discard batch'
    };
    this.dialog
      .open(ConfirmDialogComponent, { data, maxWidth: '480px', width: 'calc(100vw - 32px)' })
      .afterClosed()
      .subscribe((ok) => {
        if (ok) {
          this.api.discard(b.id).subscribe({
            next: (after) => this.batch.set(after),
            error: async (e) => this.snack.open(await errorMessage(e), 'Close', { duration: 10000 })
          });
        }
      });
  }

  onTab(index: number): void {
    if (index === 1 && !this.rec() && !this.recLoading()) {
      this.loadReconciliation();
    }
  }

  loadReconciliation(): void {
    this.recLoading.set(true);
    this.recError.set(null);
    this.api.reconciliation(this.id).subscribe({
      next: (r) => {
        this.rec.set(r);
        this.recLoading.set(false);
      },
      error: async (e) => {
        this.recError.set(await errorMessage(e));
        this.recLoading.set(false);
      }
    });
  }

  exportReconciliation(): void {
    const b = this.batch();
    this.api.reconciliationExcel(this.id).subscribe({
      next: (blob) => saveBlob(blob, `Check-off reconciliation ${b?.reference ?? this.id}.xlsx`),
      error: async (e) => this.snack.open(await errorMessage(e), 'Close', { duration: 8000 })
    });
  }

  lineProblem(line: BatchLine): string | null {
    return line.postings.find((p) => p.error)?.error ?? null;
  }

  linePosting(line: BatchLine): [
    string,
    'good' | 'warn' | 'bad' | 'info' | 'neutral'
  ] {
    if (line.postings.length === 0) {
      return line.amount > 0 && line.unallocated > 0 ? [
            'Not allocated',
            'bad'
          ] : [
            'Nothing to post',
            'neutral'
          ];
    }
    if (line.postings.every((p) => p.status === 'POSTED')) {
      return postingStatus('POSTED');
    }
    if (line.postings.some((p) => p.status === 'FAILED')) {
      return postingStatus('FAILED');
    }
    if (line.postings.some((p) => p.status === 'IN_PROGRESS')) {
      return postingStatus('IN_PROGRESS');
    }
    if (line.postings.some((p) => p.status === 'POSTED')) {
      return postingStatus('PARTLY_POSTED');
    }
    return postingStatus('PENDING');
  }
}
