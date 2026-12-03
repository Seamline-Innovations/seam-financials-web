/**
 * Copyright (c) Seamline Innovations Ltd. Seam Financials.
 */
import { ChangeDetectionStrategy, Component, inject, signal, viewChild } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { AuthService } from '../../core/auth.service';
import { errorText } from '../../core/errors';
import { loadable } from '../../core/loadable';
import { PortalApiService } from '../../core/portal-api.service';
import { SessionService } from '../../core/session.service';
import { DayPipe } from '../../shared/money.pipe';
import { PageHeadComponent } from '../../shared/page-head.component';
import { ErrorStateComponent, SkeletonComponent } from '../../shared/states.component';
import { PinChoice, PinFormComponent } from '../set-pin/pin-form.component';

/** The member's details as the SACCO has them, change PIN, and sign out. */
@Component({
  selector: 'mifosx-profile',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    MatButtonModule,
    MatCardModule,
    MatExpansionModule,
    MatIconModule,
    MatSnackBarModule,
    DayPipe,
    PageHeadComponent,
    PinFormComponent,
    SkeletonComponent,
    ErrorStateComponent
  ],
  template: `
    <div class="page">
      <mifosx-page-head title="Profile" back="/more"></mifosx-page-head>
      <div class="stack">
        @if (me.loading() && !me.data()) {
          <mifosx-skeleton [rows]="1" label="Loading your details"></mifosx-skeleton>
        } @else if (me.error() && !me.data()) {
          <mat-card><mifosx-error [message]="me.error()" (retry)="me.load()"></mifosx-error></mat-card>
        } @else if (me.data(); as m) {
          <mat-card>
            <mat-card-content>
              <div class="who">
                <span class="avatar" aria-hidden="true">{{ initials(m.name) }}</span>
                <div>
                  <div class="name">{{ m.name }}</div>
                  <div class="muted">Member {{ m.memberNo }}</div>
                </div>
              </div>
              <dl class="details">
                <dt>Phone</dt>
                <dd>{{ m.phone || 'Not on record' }}</dd>
                @if (m.office) {
                  <dt>Branch</dt>
                  <dd>{{ m.office }}</dd>
                }
                @if (m.employer) {
                  <dt>Employer</dt>
                  <dd>{{ m.employer }}</dd>
                }
                @if (m.joinedOn) {
                  <dt>Member since</dt>
                  <dd>{{ m.joinedOn | day }}</dd>
                }
              </dl>
              <p class="muted small">To change these details, visit your branch.</p>
            </mat-card-content>
          </mat-card>
        }

        <mat-accordion>
          <mat-expansion-panel [expanded]="pinOpen()" (opened)="pinOpen.set(true)" (closed)="pinOpen.set(false)">
            <mat-expansion-panel-header>
              <mat-panel-title
                ><mat-icon class="panel-icon" aria-hidden="true">pin</mat-icon> Change my PIN</mat-panel-title
              >
            </mat-expansion-panel-header>
            <mifosx-pin-form
              submitLabel="Change my PIN"
              [busy]="busy()"
              [error]="error()"
              (chosen)="changePin($event)"
            ></mifosx-pin-form>
          </mat-expansion-panel>
        </mat-accordion>

        <button mat-stroked-button type="button" class="big-button full-width" (click)="signOut()">
          <mat-icon>logout</mat-icon>
          Sign out
        </button>
      </div>
    </div>
  `,
  styles: [
    `
      .who {
        display: flex;
        align-items: center;
        gap: 16px;
        margin-bottom: 16px;
      }
      .avatar {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 56px;
        height: 56px;
        border-radius: 50%;
        background: var(--mp-primary-tonal);
        color: var(--mp-primary-text);
        font-size: 20px;
        font-weight: 500;
      }
      .name {
        font-size: 18px;
        font-weight: 500;
      }
      .small {
        margin: 16px 0 0;
        font-size: 13px;
      }
      .panel-icon {
        margin-right: 12px;
        color: var(--mp-primary-text);
      }
    `
  ]
})
export class ProfileComponent {
  private api = inject(PortalApiService);
  private auth = inject(AuthService);
  private session = inject(SessionService);
  private snack = inject(MatSnackBar);
  private pinForm = viewChild(PinFormComponent);

  readonly me = loadable(() => this.api.me());
  readonly pinOpen = signal(false);
  readonly busy = signal(false);
  readonly error = signal<string | null>(null);

  initials(name: string): string {
    return name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase())
      .join('');
  }

  changePin(choice: PinChoice): void {
    this.busy.set(true);
    this.error.set(null);
    this.api.changePin(choice.currentPin, choice.newPin).subscribe({
      next: () => {
        this.busy.set(false);
        this.pinOpen.set(false);
        this.pinForm()?.form.reset();
        this.session.pinChanged();
        this.snack.open('Your PIN is changed. Use the new PIN next time you sign in.', 'OK', { duration: 6000 });
      },
      error: (e: unknown) => {
        this.busy.set(false);
        this.error.set(errorText(e, 'We could not change your PIN. Please try again.'));
        this.pinForm()?.resetNew();
      }
    });
  }

  signOut(): void {
    this.auth.signOut('signed-out');
  }
}
