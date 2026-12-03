/**
 * Copyright (c) Seamline Innovations Ltd. Seam Financials.
 */
import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { SessionService } from './session.service';

/** Pages for a signed-in member; a member who must still choose a PIN goes to "Set your PIN" first. */
export const memberGuard: CanActivateFn = () => {
  const session = inject(SessionService);
  const router = inject(Router);
  if (!session.signedIn()) {
    return router.createUrlTree(['/sign-in']);
  }
  return session.mustChangePin() ? router.createUrlTree(['/set-pin']) : true;
};

/** "Set your PIN": only right after signing in with a one-time PIN. */
export const setPinGuard: CanActivateFn = () => {
  const session = inject(SessionService);
  const router = inject(Router);
  if (!session.signedIn()) {
    return router.createUrlTree(['/sign-in']);
  }
  return session.mustChangePin() ? true : router.createUrlTree(['/']);
};

/** Sign-in: a member already signed in goes home. */
export const signedOutGuard: CanActivateFn = () => {
  const session = inject(SessionService);
  const router = inject(Router);
  if (!session.signedIn()) {
    return true;
  }
  return router.createUrlTree([session.mustChangePin() ? '/set-pin' : '/']);
};
