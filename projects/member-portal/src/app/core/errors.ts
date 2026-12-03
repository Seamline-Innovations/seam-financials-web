/**
 * Copyright (c) Seamline Innovations Ltd. Seam Financials.
 */
import { HttpErrorResponse } from '@angular/common/http';

/** A message a member can act on, from any failed call. The server's own `{message}` is preferred: it is written for members. */
export function errorText(error: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (error instanceof HttpErrorResponse) {
    if (error.status === 0) {
      return 'You seem to be offline. Check your internet connection and try again.';
    }
    if (error.status >= 500) {
      return 'Our system is not answering right now. Please try again in a moment.';
    }
    const body = error.error as { message?: unknown; defaultUserMessage?: unknown } | string | null;
    if (body && typeof body === 'object') {
      if (typeof body.message === 'string' && body.message.trim()) {
        return body.message;
      }
      if (typeof body.defaultUserMessage === 'string' && body.defaultUserMessage.trim()) {
        return body.defaultUserMessage;
      }
    }
    if (error.status === 404) {
      return 'We could not find that. It may have been closed or moved.';
    }
  }
  return fallback;
}
