/** Copyright (c) Seamline Innovations Ltd. Seam Financials. */
import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import { Tone } from './checkoff-labels';

/** A small coloured status label that reads in light and dark themes. */
@Component({
  selector: 'mifosx-seam-status-chip',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span class="chip" [class]="'chip ' + tone()">{{ label() }}</span>`,
  styles: [
    `
      .chip {
        display: inline-block;
        padding: 2px 10px;
        border-radius: 12px;
        font-size: 12px;
        font-weight: 500;
        line-height: 18px;
        white-space: nowrap;
        border: 1px solid currentColor;
        background: color-mix(in srgb, currentColor 10%, transparent);
      }
      .good {
        color: #2e7d32;
      }
      .warn {
        color: #a15c00;
      }
      .bad {
        color: #c62828;
      }
      .info {
        color: #1565c0;
      }
      .neutral {
        color: inherit;
        opacity: 0.8;
      }
      :host-context(.dark-theme) .good {
        color: #81c784;
      }
      :host-context(.dark-theme) .warn {
        color: #ffb74d;
      }
      :host-context(.dark-theme) .bad {
        color: #ef9a9a;
      }
      :host-context(.dark-theme) .info {
        color: #90caf9;
      }
    `
  ]
})
export class StatusChipComponent {
  label = input.required<string>();
  tone = input<Tone>('neutral');
}
