/** Copyright (c) Seamline Innovations Ltd. Seam Financials. */
import { SeamPageHeaderComponent } from '../shared/seam-page-header.component';
import { DatePipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';

import { CheckoffApiService, errorMessage } from './checkoff-api.service';
import { batchStatus } from './checkoff-labels';
import { BatchSummary, EmployerSummary } from './checkoff.models';
import { StatusChipComponent } from './status-chip.component';

/** Every remittance received, newest first, filterable by employer. */
@Component({
  selector: 'mifosx-seam-batch-list',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    SeamPageHeaderComponent,
    DatePipe,
    DecimalPipe,
    FormsModule,
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatIconModule,
    MatProgressBarModule,
    MatSelectModule,
    StatusChipComponent
  ],
  templateUrl: './batch-list.component.html',
  styleUrls: [
    './checkoff-shared.scss',
    './batch-list.component.scss'
  ]
})
export class BatchListComponent implements OnInit {
  private api = inject(CheckoffApiService);

  readonly employers = signal<EmployerSummary[]>([]);
  readonly batches = signal<BatchSummary[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly batchStatus = batchStatus;
  employerId: number | 0 = 0;

  ngOnInit(): void {
    this.api.employers().subscribe({ next: (list) => this.employers.set(list), error: () => this.employers.set([]) });
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api.batches(this.employerId || undefined).subscribe({
      next: (list) => {
        this.batches.set(list);
        this.loading.set(false);
      },
      error: async (e) => {
        this.error.set(await errorMessage(e));
        this.loading.set(false);
      }
    });
  }
}
