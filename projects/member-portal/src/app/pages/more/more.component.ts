/**
 * Copyright (c) Seamline Innovations Ltd. Seam Financials.
 */
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { SessionService } from '../../core/session.service';
import { ThemeService } from '../../core/theme.service';
import { PageHeadComponent } from '../../shared/page-head.component';

/** Everything that is not in the bottom bar. */
@Component({
  selector: 'mifosx-more',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    MatCardModule,
    MatIconModule,
    PageHeadComponent
  ],
  template: `
    <div class="page">
      <mifosx-page-head title="More" [subtitle]="subtitle"></mifosx-page-head>
      <mat-card>
        <nav aria-label="More">
          <ul class="rows links">
            @for (item of items; track item.path) {
              <li>
                <a [routerLink]="item.path">
                  <mat-icon aria-hidden="true">{{ item.icon }}</mat-icon>
                  <span class="link-body">
                    <span class="link-title">{{ item.label }}</span>
                    <span class="link-text">{{ item.text }}</span>
                  </span>
                  <mat-icon class="chevron" aria-hidden="true">chevron_right</mat-icon>
                </a>
              </li>
            }
            <li>
              <button type="button" (click)="theme.toggle()">
                <mat-icon aria-hidden="true">{{ theme.mode() === 'dark' ? 'light_mode' : 'dark_mode' }}</mat-icon>
                <span class="link-body">
                  <span class="link-title">{{
                    theme.mode() === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
                  }}</span>
                  <span class="link-text">Appearance is saved on this device</span>
                </span>
              </button>
            </li>
            <li>
              <button type="button" (click)="signOut()">
                <mat-icon aria-hidden="true">logout</mat-icon>
                <span class="link-body"><span class="link-title">Sign out</span></span>
              </button>
            </li>
          </ul>
        </nav>
      </mat-card>
      <div class="note help">
        <mat-icon aria-hidden="true">support_agent</mat-icon>
        <p>
          <strong>Need help?</strong> Visit your branch or call the office. For a forgotten PIN, they will give you a
          one-time PIN.
        </p>
      </div>
    </div>
  `,
  styleUrl: '../statements/statements.scss',
  styles: [
    `
      .links button {
        display: flex;
        align-items: center;
        gap: 12px;
        width: 100%;
        min-height: 56px;
        padding: 8px 16px;
        border: 0;
        background: none;
        color: inherit;
        font: inherit;
        text-align: left;
        cursor: pointer;
      }
      .links button:hover {
        background: var(--mp-surface-2);
      }
      .links button .mat-icon {
        color: var(--mp-primary-text);
      }
      .help {
        margin-top: 16px;
      }
    `
  ]
})
export class MoreComponent {
  private auth = inject(AuthService);
  private session = inject(SessionService);
  readonly theme = inject(ThemeService);
  readonly subtitle = `${this.session.member()?.name ?? ''} · Member ${this.session.member()?.memberNo ?? ''}`;
  readonly items = [
    { path: '/guarantees', label: 'Guarantees', text: 'Loans you guarantee, and your guarantors', icon: 'handshake' },
    {
      path: '/loans/request',
      label: 'Request a loan',
      text: 'See what you qualify for and apply',
      icon: 'add_card'
    },
    { path: '/profile', label: 'Profile & security', text: 'Your details, change your PIN', icon: 'manage_accounts' }
  ];

  signOut(): void {
    this.auth.signOut('signed-out');
  }
}
