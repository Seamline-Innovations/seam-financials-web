/**
 * Copyright (c) Seamline Innovations Ltd. Seam Financials.
 */
import { ChangeDetectionStrategy, Component, inject, signal, viewChild } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { Router } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { errorText } from '../../core/errors';
import { PortalApiService } from '../../core/portal-api.service';
import { SessionService } from '../../core/session.service';
import { PinChoice, PinFormComponent } from './pin-form.component';

/** After signing in with a one-time PIN from the branch, the member chooses their own before anything else. */
@Component({
  selector: 'mifosx-set-pin',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    MatButtonModule,
    MatCardModule,
    MatIconModule,
    PinFormComponent
  ],
  template: `
    <div class="set-pin">
      <mat-card>
        <mat-card-content>
          <img src="mark.svg" alt="Seam Financials" width="44" height="44" />
          <h1>Choose your own PIN</h1>
          <p class="lead">
            Welcome{{ firstName() ? ', ' + firstName() : '' }}. The PIN from the branch works only once. Choose a
            6-number PIN that only you know. You will use it every time you sign in.
          </p>
          <mifosx-pin-form
            [knownCurrentPin]="oneTimePin"
            currentLabel="One-time PIN from the branch"
            submitLabel="Save my PIN and continue"
            [busy]="busy()"
            [error]="error()"
            (chosen)="save($event)"
          ></mifosx-pin-form>
          <button mat-button type="button" class="full-width cancel" (click)="cancel()">Cancel and sign out</button>
        </mat-card-content>
      </mat-card>
    </div>
  `,
  styles: [
    `
      .set-pin {
        box-sizing: border-box;
        max-width: 440px;
        margin: 0 auto;
        padding: 24px 16px;
      }
      mat-card {
        border-radius: 16px;
        box-shadow: var(--mp-shadow-lg);
      }
      mat-card-content {
        padding: 28px 24px 20px;
      }
      h1 {
        margin: 16px 0 6px;
        font-size: 24px;
        font-weight: 700;
        letter-spacing: -0.02em;
      }
      .lead {
        margin: 0 0 20px;
        color: var(--mp-text-muted);
        line-height: 1.5;
      }
      .cancel {
        margin-top: 8px;
      }
      @media (width >= 900px) {
        .set-pin {
          padding-top: 64px;
        }
      }
    `
  ]
})
export class SetPinComponent {
  private api = inject(PortalApiService);
  private auth = inject(AuthService);
  private session = inject(SessionService);
  private router = inject(Router);
  private form = viewChild(PinFormComponent);

  readonly oneTimePin = this.session.takeOneTimePin();
  readonly firstName = () => this.session.member()?.firstName ?? '';
  readonly busy = signal(false);
  readonly error = signal<string | null>(null);

  save(choice: PinChoice): void {
    this.busy.set(true);
    this.error.set(null);
    this.api.changePin(choice.currentPin, choice.newPin).subscribe({
      next: () => {
        this.busy.set(false);
        this.session.pinChanged();
        void this.router.navigate(['/']);
      },
      error: (e: unknown) => {
        this.busy.set(false);
        this.error.set(errorText(e, 'We could not save your PIN. Please try again.'));
        this.form()?.resetNew();
      }
    });
  }

  cancel(): void {
    this.auth.signOut('signed-out');
  }
}
