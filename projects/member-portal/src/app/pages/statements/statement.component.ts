/**
 * Copyright (c) Seamline Innovations Ltd. Seam Financials.
 */
import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatChipsModule } from '@angular/material/chips';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { RangePreset, presetRange } from '../../core/format';
import { loadable } from '../../core/loadable';
import { PortalApiService } from '../../core/portal-api.service';
import { SummaryStore } from '../../core/summary.store';
import { DayPipe, KesPipe } from '../../shared/money.pipe';
import { PageHeadComponent } from '../../shared/page-head.component';
import { EmptyComponent, ErrorStateComponent, SkeletonComponent } from '../../shared/states.component';

export const PRESETS: { id: RangePreset; label: string }[] = [
  { id: '30d', label: 'Last 30 days' },
  { id: '90d', label: 'Last 90 days' },
  { id: 'year', label: 'This year' }
];

/** Deposits or savings statement: opening and closing balance, each line with its running balance. */
@Component({
  selector: 'mifosx-statement',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    MatCardModule,
    MatChipsModule,
    MatIconModule,
    MatProgressBarModule,
    KesPipe,
    DayPipe,
    PageHeadComponent,
    SkeletonComponent,
    EmptyComponent,
    ErrorStateComponent
  ],
  templateUrl: './statement.component.html',
  styleUrl: './statements.scss'
})
export class StatementComponent {
  readonly accountId = input.required<string>();
  private api = inject(PortalApiService);
  private store = inject(SummaryStore);
  readonly presets = PRESETS;
  readonly preset = signal<RangePreset>('90d');
  readonly range = computed(() => presetRange(this.preset()));
  readonly statement = loadable(
    () => this.api.statement(Number(this.accountId()), this.range().from, this.range().to),
    { immediate: false }
  );
  /** Known before the statement arrives, from the balances already loaded. */
  private readonly known = computed(() => {
    const id = Number(this.accountId());
    return this.store.accounts().find((a) => a.account.id === id) ?? null;
  });
  readonly title = computed(() => {
    const k = this.known();
    return k ? (k.kind === 'deposits' ? 'Deposits' : 'Savings') : 'Statement';
  });
  readonly subtitle = computed(() => {
    const a = this.statement.data()?.account ?? this.known()?.account;
    return a ? `${a.product} · ${a.accountNo}` : '';
  });
  readonly totals = computed(() => {
    const lines = this.statement.data()?.lines ?? [];
    return {
      in: lines.reduce((s, l) => s + (l.credit || 0), 0),
      out: lines.reduce((s, l) => s + (l.debit || 0), 0)
    };
  });

  constructor() {
    this.store.load();
    effect(() => {
      this.accountId();
      this.range();
      untracked(() => this.statement.load());
    });
  }

  choose(p: RangePreset): void {
    this.preset.set(p);
  }
}
