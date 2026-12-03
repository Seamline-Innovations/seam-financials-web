/**
 * Copyright (c) Seamline Innovations Ltd. Seam Financials.
 */
import { ChangeDetectionStrategy, Component, computed, effect, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatToolbarModule } from '@angular/material/toolbar';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from './core/auth.service';
import { IdleService } from './core/idle.service';
import { SessionService } from './core/session.service';

interface NavItem {
  path: string;
  label: string;
  icon: string;
  exact: boolean;
}

/**
 * The portal's frame: a plum top bar (with the main links on wide screens) and, on phones, a bottom bar with the five
 * places members go most. Sign-in and "Set your PIN" show without the frame.
 */
@Component({
  selector: 'mifosx-portal',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    MatToolbarModule,
    MatButtonModule,
    MatIconModule,
    MatMenuModule
  ],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss'
})
export class AppComponent {
  private session = inject(SessionService);
  private auth = inject(AuthService);
  private idle = inject(IdleService);

  readonly shell = computed(() => this.session.signedIn() && !this.session.mustChangePin());
  readonly firstName = computed(() => this.session.member()?.firstName ?? '');

  readonly top: NavItem[] = [
    { path: '/', label: 'Home', icon: 'home', exact: true },
    { path: '/pay', label: 'Pay', icon: 'phone_iphone', exact: false },
    { path: '/loans', label: 'Loans', icon: 'account_balance', exact: false },
    { path: '/statements', label: 'Statements', icon: 'receipt_long', exact: false },
    { path: '/guarantees', label: 'Guarantees', icon: 'handshake', exact: false }
  ];
  readonly bottom: NavItem[] = [
    ...this.top.slice(0, 4),
    { path: '/more', label: 'More', icon: 'menu', exact: false }
  ];

  constructor() {
    effect(() => (this.session.signedIn() ? this.idle.start() : this.idle.stop()));
  }

  signOut(): void {
    this.auth.signOut('signed-out');
  }

  skipToMain(event: Event): void {
    event.preventDefault();
    document.getElementById('main')?.focus();
  }
}
