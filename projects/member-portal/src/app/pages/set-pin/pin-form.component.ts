/**
 * Copyright (c) Seamline Innovations Ltd. Seam Financials.
 */
import { ChangeDetectionStrategy, Component, computed, inject, input, output, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { pinProblem, pinRules } from '../../core/pin-rules';

/** What the member chose. */
export interface PinChoice {
  currentPin: string;
  newPin: string;
}

/**
 * Choosing a new PIN with the rules ticked off live. Used by "Set your PIN" (after a one-time PIN) and by Profile.
 * Asks for the current PIN unless the caller already has it.
 */
@Component({
  selector: 'mifosx-pin-form',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule
  ],
  templateUrl: './pin-form.component.html',
  styleUrl: './pin-form.component.scss'
})
export class PinFormComponent {
  /** Empty: ask for it. */
  readonly knownCurrentPin = input<string | null>(null);
  readonly currentLabel = input('Current PIN');
  readonly submitLabel = input('Save my PIN');
  readonly busy = input(false);
  readonly error = input<string | null>(null);
  readonly chosen = output<PinChoice>();

  readonly show = signal(false);
  readonly form = inject(FormBuilder).nonNullable.group({
    current: [''],
    pin: [
      '',
      [
        Validators.required,
        Validators.pattern(/^\d{6}$/)
      ]
    ],
    confirm: [
      '',
      Validators.required
    ]
  });
  private readonly value = toSignal(this.form.valueChanges, { initialValue: this.form.getRawValue() });
  readonly rules = computed(() => pinRules(this.value().pin ?? '', this.value().confirm ?? ''));
  readonly askCurrent = computed(() => !this.knownCurrentPin());
  readonly localError = signal<string | null>(null);

  digitsOnly(name: 'current' | 'pin' | 'confirm'): void {
    const c = this.form.controls[name];
    const clean = c.value.replace(/\D/g, '').slice(0, 6);
    if (clean !== c.value) {
      c.setValue(clean);
    }
  }

  submit(): void {
    this.form.markAllAsTouched();
    const { current, pin, confirm } = this.form.getRawValue();
    const currentPin = this.knownCurrentPin() || current;
    if (this.askCurrent() && !/^\d{6}$/.test(current)) {
      this.localError.set('Enter your current PIN (6 numbers).');
      return;
    }
    const problem = pinProblem(pin);
    if (problem) {
      this.localError.set(problem);
      return;
    }
    if (pin !== confirm) {
      this.localError.set('The two PINs are not the same. Type the new PIN again.');
      return;
    }
    if (pin === currentPin) {
      this.localError.set('Choose a PIN different from the one you have now.');
      return;
    }
    this.localError.set(null);
    this.chosen.emit({ currentPin, newPin: pin });
  }

  /** Clears the PIN fields after the server refused, keeping the current PIN. */
  resetNew(): void {
    this.form.controls.pin.reset('');
    this.form.controls.confirm.reset('');
  }
}
