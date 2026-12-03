/**
 * Copyright (c) Seamline Innovations Ltd. Seam Financials.
 */
import { ChangeDetectionStrategy, Component, computed, effect, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatTooltipModule } from '@angular/material/tooltip';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { filter, map } from 'rxjs';
import { AuthService } from './core/auth.service';
import { IdleService } from './core/idle.service';
import { SessionService } from './core/session.service';
import { ThemeService } from './core/theme.service';

interface NavItem {
  path: string;
  label: string;
  icon: string;
  exact: boolean;
}

/**
 * The portal's frame. Wide screens: a white side bar with the brand, the main places and the member, and a slim top bar
 * with the light/dark switch and the account menu. Phones: a white top bar and a bottom bar with the five places members go
 * most. Sign-in and "Set your PIN" show without the frame.
 */
@Component({
  selector: 'mifosx-portal',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    MatTooltipModule,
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
  readonly theme = inject(ThemeService);
  private router = inject(Router);
  private readonly url = toSignal(
    this.router.events.pipe(
      filter((e) => e instanceof NavigationEnd),
      map(() => this.router.url)
    ),
    { initialValue: this.router.url }
  );

  readonly shell = computed(() => this.session.signedIn() && !this.session.mustChangePin());
  readonly firstName = computed(() => this.session.member()?.firstName ?? '');
  readonly fullName = computed(() => this.session.member()?.name ?? '');
  readonly memberNo = computed(() => this.session.member()?.memberNo ?? '');
  readonly initials = computed(() =>
    this.fullName()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase())
      .join('')
  );

  readonly top: NavItem[] = [
    { path: '/', label: 'Overview', icon: 'space_dashboard', exact: true },
    { path: '/pay', label: 'Pay', icon: 'phone_iphone', exact: false },
    { path: '/loans', label: 'Loans', icon: 'account_balance', exact: false },
    { path: '/statements', label: 'Statements', icon: 'receipt_long', exact: false },
    { path: '/guarantees', label: 'Guarantees', icon: 'handshake', exact: false }
  ];
  readonly side: NavItem[] = [
    ...this.top,
    { path: '/loans/request', label: 'Request a loan', icon: 'add_card', exact: true },
    { path: '/profile', label: 'Profile & security', icon: 'manage_accounts', exact: false }
  ];
  readonly bottom: NavItem[] = [
    { path: '/', label: 'Home', icon: 'space_dashboard', exact: true },
    ...this.top.slice(1, 4),
    { path: '/more', label: 'More', icon: 'menu', exact: false }
  ];

  constructor() {
    effect(() => (this.session.signedIn() ? this.idle.start() : this.idle.stop()));
  }

  /** "Loans" is not lit while "Request a loan" (a page under it) has its own entry in the side bar. */
  sideActive(item: NavItem): boolean {
    const path = (this.url() || '/').split(/[?#]/)[0];
    if (item.exact) {
      return path === item.path;
    }
    if (item.path === '/loans' && path.startsWith('/loans/request')) {
      return false;
    }
    return path === item.path || path.startsWith(item.path + '/');
  }

  signOut(): void {
    this.auth.signOut('signed-out');
  }

  skipToMain(event: Event): void {
    event.preventDefault();
    document.getElementById('main')?.focus();
  }
}
