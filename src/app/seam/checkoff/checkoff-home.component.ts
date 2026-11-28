/** Copyright (c) Seamline Innovations Ltd. Seam Financials. */
import { SeamPageHeaderComponent } from '../shared/seam-page-header.component';
import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';

import { CheckoffApiService, errorMessage } from './checkoff-api.service';
import { batchStatus, currentMonth } from './checkoff-labels';
import { EmployerSummary } from './checkoff.models';
import { StatusChipComponent } from './status-chip.component';

/** Check-off home: the employers that deduct members' dues, with the last remittance from each. */
@Component({
  selector: 'mifosx-seam-checkoff-home',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    SeamPageHeaderComponent,
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatIconModule,
    MatProgressBarModule,
    StatusChipComponent
  ],
  templateUrl: './checkoff-home.component.html',
  styleUrls: [
    './checkoff-shared.scss',
    './checkoff-home.component.scss'
  ]
})
export class CheckoffHomeComponent implements OnInit {
  private api = inject(CheckoffApiService);

  readonly employers = signal<EmployerSummary[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly month = currentMonth();
  readonly batchStatus = batchStatus;

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api.employers().subscribe({
      next: (list) => {
        this.employers.set(list);
        this.loading.set(false);
      },
      error: async (e) => {
        this.error.set(await errorMessage(e));
        this.loading.set(false);
      }
    });
  }

  get totalMembers(): number {
    return this.employers().reduce((sum, e) => sum + e.members, 0);
  }
}
