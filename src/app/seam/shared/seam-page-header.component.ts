/**
 * Copyright (c) Seamline Innovations Ltd. Seam Financials.
 */
import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * The one header every Seam Financials page uses, matching the rest of the app: the page title comes from the shell
 * (route data, breadcrumb), so this row carries only context on the left (an optional subject line, a short muted
 * description, chips) and the page's actions on the right (primary action filled, the rest outlined).
 *
 *   <mifosx-seam-page-header description="...">
 *     <span context>...chips...</span>
 *     <button type="button" actions mat-stroked-button ...>...</button>
 *   </mifosx-seam-page-header>
 */
@Component({
  selector: 'mifosx-seam-page-header',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="seam-page-header">
      <div class="seam-page-context">
        @if (subject()) {
          <div class="seam-page-subject">{{ subject() }}</div>
        }
        <ng-content select="[context]"></ng-content>
        @if (description()) {
          <p class="seam-page-description">{{ description() }}</p>
        }
      </div>
      <div class="seam-page-actions">
        <ng-content select="[actions]"></ng-content>
      </div>
    </div>
  `,
  styles: [
    `
      .seam-page-header {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 12px 24px;
        margin: 0 0 16px;
      }
      .seam-page-context {
        flex: 1 1 320px;
        min-width: 0;
        display: flex;
        flex-direction: column;
        gap: 4px;
      }
      .seam-page-subject {
        font-size: 18px;
        font-weight: 500;
        line-height: 1.4;
      }
      .seam-page-description {
        margin: 0;
        opacity: 0.72;
        font-size: 13px;
        line-height: 1.5;
        max-width: 760px;
      }
      .seam-page-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        justify-content: flex-end;
      }
      .seam-page-actions:empty {
        display: none;
      }
      @media (max-width: 599px) {
        .seam-page-actions {
          width: 100%;
          justify-content: stretch;
        }
        .seam-page-actions ::ng-deep > * {
          flex: 1 1 auto;
        }
      }
    `
  ]
})
export class SeamPageHeaderComponent {
  /** A line naming what the page is about when the shell title is generic (e.g. a batch's employer and month). */
  readonly subject = input<string>();

  /** One or two sentences of guidance, shown muted. */
  readonly description = input<string>();
}
