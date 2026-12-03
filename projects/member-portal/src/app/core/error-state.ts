/**
 * Copyright (c) Seamline Innovations Ltd. Seam Financials.
 */
import { Injectable } from '@angular/core';
import { AbstractControl } from '@angular/forms';
import { ErrorStateMatcher } from '@angular/material/core';

/** Fields turn red only once the member has been in them (or tried to go on), not again after a field is cleared. */
@Injectable()
export class TouchedErrorStateMatcher implements ErrorStateMatcher {
  isErrorState(control: AbstractControl | null): boolean {
    return !!control && control.invalid && control.touched;
  }
}
