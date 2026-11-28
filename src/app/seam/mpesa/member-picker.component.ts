/** Copyright (c) Seamline Innovations Ltd. Seam Financials. */
import { Component, DestroyRef, inject, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatAutocompleteModule, MatAutocompleteSelectedEvent } from '@angular/material/autocomplete';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { catchError, debounceTime, distinctUntilChanged, of, startWith, switchMap, tap } from 'rxjs';

import { Member, errorMessage } from './mpesa.models';
import { MpesaService } from './mpesa.service';

/** Search and pick a member (name, member number or mobile). Picked from a list, never typed in as an id. */
@Component({
  selector: 'mifosx-seam-member-picker',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatAutocompleteModule,
    MatFormFieldModule,
    MatInputModule,
    MatProgressSpinnerModule
  ],
  template: `
    <mat-form-field appearance="outline" class="full">
      <mat-label>Member</mat-label>
      <input
        matInput
        [formControl]="query"
        [matAutocomplete]="auto"
        placeholder="Name, member number or phone"
        autocomplete="off"
      />
      @if (loading()) {
        <mat-progress-spinner matSuffix diameter="18" mode="indeterminate"></mat-progress-spinner>
      }
      <mat-autocomplete #auto="matAutocomplete" [displayWith]="display" (optionSelected)="pick($event)">
        @for (m of members(); track m.clientId) {
          <mat-option [value]="m">
            <strong>{{ m.memberNumber || 'No member no.' }}</strong>
            · {{ m.name }}
          </mat-option>
        }
        @if (!loading() && members().length === 0 && !error()) {
          <mat-option disabled>No members match</mat-option>
        }
      </mat-autocomplete>
      @if (error()) {
        <mat-hint class="error">{{ error() }}</mat-hint>
      } @else {
        <mat-hint>Start typing, then pick from the list</mat-hint>
      }
    </mat-form-field>
  `,
  styles: [
    `
      .full {
        width: 100%;
      }
      .error {
        color: var(--mdc-theme-error, #b3261e);
      }
    `
  ]
})
export class MemberPickerComponent {
  private mpesa = inject(MpesaService);
  readonly picked = output<Member | null>();
  readonly query = new FormControl<string | Member>('', { nonNullable: true });
  readonly members = signal<Member[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  constructor() {
    this.query.valueChanges
      .pipe(
        startWith(''),
        debounceTime(250),
        distinctUntilChanged(),
        tap((v) => {
          if (typeof v === 'string') {
            this.picked.emit(null);
          }
        }),
        switchMap((v) => {
          if (typeof v !== 'string') {
            return of(null);
          }
          this.loading.set(true);
          this.error.set(null);
          return this.mpesa.members(v).pipe(
            catchError((e) => {
              this.error.set(errorMessage(e, 'Members could not be loaded.'));
              return of([] as Member[]);
            })
          );
        }),
        takeUntilDestroyed(inject(DestroyRef))
      )
      .subscribe((list) => {
        if (list) {
          this.members.set(list);
        }
        this.loading.set(false);
      });
  }

  display = (m: Member | string | null): string =>
    !m ? '' : typeof m === 'string' ? m : `${m.memberNumber ?? ''} · ${m.name}`;

  pick(event: MatAutocompleteSelectedEvent): void {
    this.picked.emit(event.option.value as Member);
  }
}
