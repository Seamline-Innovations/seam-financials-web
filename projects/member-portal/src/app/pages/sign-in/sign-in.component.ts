/**
 * Copyright (c) Seamline Innovations Ltd. Seam Financials.
 */
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { Router } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { errorText } from '../../core/errors';
import { SessionService, SignOutReason } from '../../core/session.service';

const REASONS: Record<SignOutReason, string> = {
  expired: 'Your session ended. Please sign in again.',
  idle: 'We signed you out after 10 minutes without activity, to keep your account safe.',
  'signed-out': 'You have signed out.',
  'pin-changed': 'Your PIN is changed. Sign in with your new PIN.'
};

/** Member number and 6-digit PIN. */
@Component({
  selector: 'mifosx-sign-in',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressBarModule
  ],
  templateUrl: './sign-in.component.html',
  styleUrl: './sign-in.component.scss'
})
export class SignInComponent {
  private auth = inject(AuthService);
  private router = inject(Router);
  private session = inject(SessionService);

  readonly form = inject(FormBuilder).nonNullable.group({
    memberNo: [
      '',
      [
        Validators.required,
        Validators.maxLength(30)
      ]
    ],
    pin: [
      '',
      [
        Validators.required,
        Validators.pattern(/^\d{6}$/)
      ]
    ]
  });

  readonly showPin = signal(false);
  readonly busy = signal(false);
  readonly error = signal<string | null>(null);
  readonly locked = signal(false);
  readonly info = signal<string | null>(this.reasonText());

  private reasonText(): string | null {
    const r = this.session.takeReason();
    return r ? REASONS[r] : null;
  }

  /** Keeps the PIN field to digits only, even from a paste. */
  digitsOnly(): void {
    const c = this.form.controls.pin;
    const clean = c.value.replace(/\D/g, '').slice(0, 6);
    if (clean !== c.value) {
      c.setValue(clean);
    }
  }

  submit(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.busy()) {
      return;
    }
    const { memberNo, pin } = this.form.getRawValue();
    this.busy.set(true);
    this.error.set(null);
    this.info.set(null);
    this.locked.set(false);
    this.auth.signIn(memberNo, pin).subscribe({
      next: (r) => {
        this.busy.set(false);
        void this.router.navigate([r.mustChangePin ? '/set-pin' : '/']);
      },
      error: (e: unknown) => {
        this.busy.set(false);
        const text =
          e instanceof HttpErrorResponse && e.status === 401
            ? errorText(e, 'Member number or PIN is wrong.')
            : errorText(e, 'We could not sign you in. Please try again.');
        const body = e instanceof HttpErrorResponse ? (e.error as { lockedUntil?: string } | null) : null;
        this.locked.set(!!body?.lockedUntil || /lock/i.test(text));
        this.error.set(text);
        this.form.controls.pin.reset('');
      }
    });
  }
}
