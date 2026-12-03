/**
 * Copyright (c) Seamline Innovations Ltd. Seam Financials.
 */
import { ChangeDetectionStrategy, Component, Signal, computed, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';

/** "Are you still there?" one minute before the portal signs the member out. */
@Component({
  selector: 'mifosx-idle-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    MatDialogModule,
    MatButtonModule,
    MatIconModule
  ],
  template: `
    <h2 mat-dialog-title id="idle-title">Are you still there?</h2>
    <mat-dialog-content>
      <p>
        For your safety we will sign you out in <strong aria-live="polite">{{ countdown() }}</strong
        >.
      </p>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button type="button" [mat-dialog-close]="false">Sign out</button>
      <button mat-flat-button color="primary" type="button" [mat-dialog-close]="true" cdkFocusInitial>
        Stay signed in
      </button>
    </mat-dialog-actions>
  `
})
export class IdleDialogComponent {
  private data = inject<{ secondsLeft: Signal<number> }>(MAT_DIALOG_DATA);
  readonly countdown = computed(() => {
    const s = this.data.secondsLeft();
    return s >= 60 ? '1 minute' : `${s} second${s === 1 ? '' : 's'}`;
  });
}
