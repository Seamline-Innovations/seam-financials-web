/**
 * Copyright (c) Seamline Innovations Ltd. Seam Financials.
 */
import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

export type ChipTone = 'good' | 'info' | 'calm' | 'neutral';

/** A small coloured label: paid, due, overdue, upcoming, pending. Calm colours; text always says what it means. */
@Component({
  selector: 'mifosx-chip',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span class="chip" [class]="'chip chip-' + tone()">{{ label() }}</span>`
})
export class ChipComponent {
  readonly label = input.required<string>();
  readonly tone = input<ChipTone>('neutral');
}

/** The chip for a loan schedule instalment. */
@Component({
  selector: 'mifosx-instalment-chip',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ChipComponent],
  template: `<mifosx-chip [label]="view().label" [tone]="view().tone"></mifosx-chip>`
})
export class InstalmentChipComponent {
  readonly status = input.required<string>();
  readonly view = computed<{ label: string; tone: ChipTone }>(() => {
    switch (this.status()) {
      case 'paid':
        return { label: 'Paid', tone: 'good' };
      case 'due':
        return { label: 'Due', tone: 'info' };
      case 'overdue':
        return { label: 'Overdue', tone: 'calm' };
      default:
        return { label: 'Upcoming', tone: 'neutral' };
    }
  });
}
