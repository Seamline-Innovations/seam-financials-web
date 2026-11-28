/** Copyright (c) Seamline Innovations Ltd. Seam Financials. */
import { Component, computed, input } from '@angular/core';

const LABELS: Record<string, { text: string; tone: 'ok' | 'warn' | 'bad' | 'wait' }> = {
  POSTED: { text: 'Posted', tone: 'ok' },
  RECEIVED: { text: 'Received', tone: 'wait' },
  IN_SUSPENSE: { text: 'In suspense', tone: 'warn' },
  FAILED: { text: 'Failed', tone: 'bad' },
  SENDING: { text: 'Sending', tone: 'wait' },
  WAITING: { text: 'Waiting for member', tone: 'wait' },
  PAID: { text: 'Paid', tone: 'ok' },
  CANCELLED: { text: 'Cancelled by member', tone: 'warn' },
  EXPIRED: { text: 'No answer', tone: 'warn' }
};

/** A status in plain words, toned for light and dark themes. Simulated items say so. */
@Component({
  selector: 'mifosx-seam-mpesa-status',
  standalone: true,
  template: `<span class="chip" [class]="'chip ' + view().tone">{{ view().text }}</span>
    @if (simulated()) {
      <span class="chip sim" title="Simulated: no real money moved">Simulated</span>
    }`,
  styles: [
    `
      :host {
        display: inline-flex;
        gap: 4px;
        flex-wrap: wrap;
      }
      .chip {
        display: inline-block;
        padding: 2px 10px;
        border-radius: 12px;
        font-size: 12px;
        font-weight: 500;
        line-height: 20px;
        white-space: nowrap;
        border: 1px solid currentColor;
      }
      .ok {
        color: #1b7a3a;
        background: rgba(27, 122, 58, 0.1);
      }
      .warn {
        color: #9a5b00;
        background: rgba(154, 91, 0, 0.1);
      }
      .bad {
        color: #b3261e;
        background: rgba(179, 38, 30, 0.1);
      }
      .wait {
        color: #1d5fa8;
        background: rgba(29, 95, 168, 0.1);
      }
      .sim {
        color: inherit;
        opacity: 0.75;
        border-style: dashed;
      }
      :host-context(.dark-theme) .ok {
        color: #7ddc98;
        background: rgba(125, 220, 152, 0.14);
      }
      :host-context(.dark-theme) .warn {
        color: #ffc46b;
        background: rgba(255, 196, 107, 0.14);
      }
      :host-context(.dark-theme) .bad {
        color: #ffb4ab;
        background: rgba(255, 180, 171, 0.14);
      }
      :host-context(.dark-theme) .wait {
        color: #9ecaff;
        background: rgba(158, 202, 255, 0.14);
      }
    `
  ]
})
export class MpesaStatusChipComponent {
  readonly status = input.required<string>();
  readonly simulated = input(false);
  readonly view = computed(() => LABELS[this.status()] ?? { text: this.status(), tone: 'wait' as const });
}
