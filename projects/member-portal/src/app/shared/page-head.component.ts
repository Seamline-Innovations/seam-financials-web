/**
 * Copyright (c) Seamline Innovations Ltd. Seam Financials.
 */
import { Location } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { Router } from '@angular/router';

/** A page title with an optional back arrow (to the previous page, or `back` when the member arrived directly). */
@Component({
  selector: 'mifosx-page-head',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    MatButtonModule,
    MatIconModule
  ],
  template: `
    <header class="page-head">
      @if (back()) {
        <button mat-icon-button type="button" (click)="goBack()" aria-label="Back">
          <mat-icon>arrow_back</mat-icon>
        </button>
      }
      <div class="titles">
        <h1>{{ title() }}</h1>
        @if (subtitle()) {
          <p class="subtitle">{{ subtitle() }}</p>
        }
      </div>
      <ng-content></ng-content>
    </header>
  `
})
export class PageHeadComponent {
  readonly title = input.required<string>();
  readonly subtitle = input<string>('');
  /** Where "Back" goes when there is no history in the portal. Empty: no back arrow. */
  readonly back = input<string>('');

  private location = inject(Location);
  private router = inject(Router);

  goBack(): void {
    const nav = this.router.lastSuccessfulNavigation;
    if (nav?.previousNavigation) {
      this.location.back();
    } else {
      void this.router.navigateByUrl(this.back());
    }
  }
}
