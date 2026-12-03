/**
 * Copyright (c) Seamline Innovations Ltd. Seam Financials.
 */
import { DOCUMENT } from '@angular/common';
import { Injectable, effect, inject, signal } from '@angular/core';

export type ThemeMode = 'light' | 'dark';

const KEY = 'seamfin.member.theme';

/**
 * Light or dark, chosen by the member and remembered on this device. Light unless the member picks dark: the phone's own
 * dark setting does not switch the portal.
 */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  private doc = inject(DOCUMENT);
  readonly mode = signal<ThemeMode>(read());

  constructor() {
    effect(() => {
      const dark = this.mode() === 'dark';
      const root = this.doc.documentElement;
      root.classList.toggle('theme-dark', dark);
      root.style.colorScheme = dark ? 'dark' : 'light';
      this.doc.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#111318' : '#ffffff');
      try {
        localStorage.setItem(KEY, this.mode());
      } catch {
        // Private mode: the choice lasts for this visit only.
      }
    });
  }

  set(mode: ThemeMode): void {
    this.mode.set(mode);
  }

  toggle(): void {
    this.mode.set(this.mode() === 'dark' ? 'light' : 'dark');
  }
}

function read(): ThemeMode {
  try {
    return localStorage.getItem(KEY) === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}
