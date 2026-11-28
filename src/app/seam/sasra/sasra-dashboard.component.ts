/**
 * Copyright (c) Seamline Innovations Ltd. Seam Financials.
 */
import { SeamPageHeaderComponent } from '../shared/seam-page-header.component';
import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe, PercentPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MAT_DATE_LOCALE, provideNativeDateAdapter } from '@angular/material/core';

import { SeamApiService } from '../shared/seam-api.service';
import {
  STATUS_TEXT,
  SasraReturn,
  SasraReturnSet,
  fromIsoDate,
  hasValue,
  problemText,
  saveBlob,
  toIsoDate
} from './sasra.models';

/** SASRA returns: pick an as-at date, see each return's headline against its minimum, open or download a return. */
@Component({
  selector: 'mifosx-seam-sasra-dashboard',
  standalone: true,
  providers: [
    provideNativeDateAdapter(),
    { provide: MAT_DATE_LOCALE, useValue: 'en-GB' }
  ],
  imports: [
    SeamPageHeaderComponent,
    FormsModule,
    RouterLink,
    DatePipe,
    DecimalPipe,
    PercentPipe,
    MatButtonModule,
    MatCardModule,
    MatDatepickerModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressBarModule
  ],
  templateUrl: './sasra-dashboard.component.html',
  styleUrl: './sasra.styles.scss'
})
export class SasraDashboardComponent implements OnInit {
  private api = inject(SeamApiService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private destroyRef = inject(DestroyRef);

  readonly statusText = STATUS_TEXT;
  readonly has = hasValue;
  readonly today = new Date();
  asAt: Date = new Date();
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly set = signal<SasraReturnSet | null>(null);
  readonly downloading = signal<string | null>(null);
  readonly downloadError = signal<string | null>(null);

  ngOnInit(): void {
    this.route.queryParamMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((q) => {
      this.asAt = fromIsoDate(q.get('asAt')) ?? new Date();
      this.load();
    });
  }

  get asAtIso(): string {
    return toIsoDate(this.asAt);
  }

  dateChanged(d: Date | null): void {
    if (d) {
      this.router.navigate([], { relativeTo: this.route, queryParams: { asAt: toIsoDate(d) } });
    }
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api.get<SasraReturnSet>('sasra/returns', { asAt: this.asAtIso }).subscribe({
      next: (s) => {
        this.set.set(s);
        this.loading.set(false);
      },
      error: (e: HttpErrorResponse) => {
        this.set.set(null);
        this.error.set(problemText(e));
        this.loading.set(false);
      }
    });
  }

  download(r: SasraReturn | null): void {
    const key = r?.code ?? 'all';
    this.downloading.set(key);
    this.downloadError.set(null);
    const path = r ? `sasra/returns/${r.code}/excel` : 'sasra/excel';
    const name = `SASRA ${r ? r.title : 'returns'} ${this.asAtIso}.xlsx`;
    this.api.download(path, { asAt: this.asAtIso }).subscribe({
      next: (blob) => {
        saveBlob(blob, name);
        this.downloading.set(null);
      },
      error: () => {
        this.downloadError.set(`The ${r ? r.title : 'returns workbook'} could not be downloaded. Try again.`);
        this.downloading.set(null);
      }
    });
  }
}
