/**
 * Copyright (c) Seamline Innovations Ltd. Seam Financials.
 */
import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

/** Grey placeholder lines while something loads, shaped like what is coming. */
@Component({
  selector: 'mifosx-skeleton',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="sk-wrap" role="status" [attr.aria-label]="label()">
      @for (row of rowsArray(); track $index) {
        <div class="sk-card">
          <span class="sk sk-title"></span>
          <span class="sk sk-big"></span>
          <span class="sk sk-line"></span>
        </div>
      }
    </div>
  `,
  host: { class: 'mp-skeleton' }
})
export class SkeletonComponent {
  readonly rows = input(2);
  readonly label = input('Loading');
  rowsArray(): number[] {
    return Array.from({ length: this.rows() }, (_, i) => i);
  }
}

/** Nothing to show yet, with what the member can do about it. */
@Component({
  selector: 'mifosx-empty',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatIconModule],
  template: `
    <div class="state">
      <mat-icon class="state-icon" aria-hidden="true">{{ icon() }}</mat-icon>
      <p class="state-title">{{ title() }}</p>
      @if (text()) {
        <p class="state-text">{{ text() }}</p>
      }
      <ng-content></ng-content>
    </div>
  `
})
export class EmptyComponent {
  readonly icon = input('inbox');
  readonly title = input.required<string>();
  readonly text = input<string>('');
}

/** A failed load, said plainly, with "Try again". */
@Component({
  selector: 'mifosx-error',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    MatIconModule,
    MatButtonModule
  ],
  template: `
    <div class="state" role="alert">
      <mat-icon class="state-icon" aria-hidden="true">cloud_off</mat-icon>
      <p class="state-title">{{ title() }}</p>
      <p class="state-text">{{ message() }}</p>
      <button mat-stroked-button type="button" (click)="retry.emit()">
        <mat-icon>refresh</mat-icon>
        Try again
      </button>
    </div>
  `
})
export class ErrorStateComponent {
  readonly title = input('We could not load this');
  readonly message = input<string | null>('');
  readonly retry = output<void>();
}
