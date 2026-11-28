/** Copyright (c) Seamline Innovations Ltd. Seam Financials. */
import { SeamPageHeaderComponent } from '../shared/seam-page-header.component';
import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { provideNativeDateAdapter } from '@angular/material/core';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';

import { CheckoffApiService, errorMessage } from './checkoff-api.service';
import { currentMonth, isoDate, monthOptions } from './checkoff-labels';
import { EmployerSummary } from './checkoff.models';

const MAX_BYTES = 10 * 1024 * 1024;
const ACCEPTED = /\.(xlsx|xls|csv)$/i;

/** Upload an employer's remittance file: it is read and matched to members, and nothing is posted until someone confirms. */
@Component({
  selector: 'mifosx-seam-upload-remittance',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [provideNativeDateAdapter()],
  imports: [
    SeamPageHeaderComponent,
    DecimalPipe,
    FormsModule,
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatDatepickerModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressBarModule,
    MatSelectModule
  ],
  templateUrl: './upload-remittance.component.html',
  styleUrls: [
    './checkoff-shared.scss',
    './upload-remittance.component.scss'
  ]
})
export class UploadRemittanceComponent implements OnInit {
  private api = inject(CheckoffApiService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  readonly months = monthOptions();
  readonly today = new Date();
  readonly employers = signal<EmployerSummary[]>([]);
  readonly employersError = signal<string | null>(null);
  readonly file = signal<File | null>(null);
  readonly fileError = signal<string | null>(null);
  readonly dragging = signal(false);
  readonly uploading = signal(false);
  readonly error = signal<string | null>(null);

  employerId: number | null = null;
  month = currentMonth();
  received: Date = new Date();

  ngOnInit(): void {
    const q = this.route.snapshot.queryParamMap;
    this.employerId = Number(q.get('employerId')) || null;
    const month = q.get('month');
    if (month && this.months.some((m) => m.value === month)) {
      this.month = month;
    }
    this.loadEmployers();
  }

  loadEmployers(): void {
    this.employersError.set(null);
    this.api.employers().subscribe({
      next: (list) => this.employers.set(list),
      error: async (e) => this.employersError.set(await errorMessage(e))
    });
  }

  onPick(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.take(input.files?.[0] ?? null);
    input.value = '';
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    this.dragging.set(false);
    this.take(event.dataTransfer?.files?.[0] ?? null);
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    this.dragging.set(true);
  }

  private take(file: File | null): void {
    this.error.set(null);
    if (!file) {
      return;
    }
    if (!ACCEPTED.test(file.name)) {
      this.fileError.set('Choose an Excel (.xlsx) or CSV file.');
      this.file.set(null);
    } else if (file.size > MAX_BYTES) {
      this.fileError.set('The file is larger than 10 MB.');
      this.file.set(null);
    } else {
      this.fileError.set(null);
      this.file.set(file);
    }
  }

  get canUpload(): boolean {
    return !!this.employerId && !!this.month && !!this.received && !!this.file() && !this.uploading();
  }

  upload(): void {
    const file = this.file();
    if (!this.canUpload || !file || !this.employerId) {
      return;
    }
    this.uploading.set(true);
    this.error.set(null);
    this.api.upload(file, this.employerId, this.month, isoDate(this.received)).subscribe({
      next: (batch) =>
        this.router.navigate([
          '/sacco/checkoff/batches',
          batch.id
        ]),
      error: async (e) => {
        this.error.set(await errorMessage(e));
        this.uploading.set(false);
      }
    });
  }
}
