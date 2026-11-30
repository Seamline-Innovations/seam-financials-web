/**
 * Copyright (c) Seamline Innovations Ltd. Seam Financials.
 */
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatIcon } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { HasPermissionDirective } from 'app/directives/has-permission/has-permission.directive';
import { CheckerInboxCountService } from 'app/tasks/checker-inbox-count.service';
import { MemberAction, MemberActionService } from './member-action.service';

interface QuickAction {
  label: string;
  hint: string;
  icon: string;
  link?: string;
  action?: MemberAction;
  permission: string | string[];
  badge?: boolean;
}

/** The top of the home page: find a member, and the six most common tasks one click away. */
@Component({
  selector: 'mifosx-seam-home',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormsModule,
    RouterLink,
    MatIcon,
    MatButtonModule,
    HasPermissionDirective
  ],
  template: `
    <section class="seam-home">
      <form class="search" role="search" (ngSubmit)="search()">
        <mat-icon aria-hidden="true">search</mat-icon>
        <input
          name="q"
          [ngModel]="query()"
          (ngModelChange)="query.set($event)"
          placeholder="Find a member: name, member number (e.g. M1001) or account number"
          aria-label="Find a member"
          autocomplete="off"
        />
        <button mat-flat-button color="primary" type="submit" [disabled]="!query().trim()">Search</button>
      </form>

      <h2 class="tasks-title">What would you like to do?</h2>
      <div class="tasks">
        @for (t of actions; track t.label) {
          @if (t.link) {
            <a *mifosxHasPermission="t.permission" class="task" [routerLink]="t.link">
              <span class="icon"
                ><mat-icon aria-hidden="true">{{ t.icon }}</mat-icon></span
              >
              <span class="text">
                <span class="label"
                  >{{ t.label }}
                  @if (t.badge && checkerCount.count()) {
                    <span class="count">{{ checkerCount.count() }}</span>
                  }
                </span>
                <span class="hint">{{ t.hint }}</span>
              </span>
            </a>
          } @else {
            <button
              *mifosxHasPermission="t.permission"
              type="button"
              class="task"
              (click)="memberAction.start(t.action!)"
            >
              <span class="icon"
                ><mat-icon aria-hidden="true">{{ t.icon }}</mat-icon></span
              >
              <span class="text">
                <span class="label">{{ t.label }}</span>
                <span class="hint">{{ t.hint }}</span>
              </span>
            </button>
          }
        }
      </div>
    </section>
  `,
  styles: [
    `
      .seam-home {
        margin: 0 0 24px;
      }
      .search {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 8px 8px 8px 16px;
        border-radius: 14px;
        background: var(--md-sys-color-surface-container-low, #fff);
        border: 1px solid rgb(127 127 127 / 25%);
        box-shadow: 0 2px 10px rgb(58 10 48 / 6%);
      }
      .search mat-icon {
        opacity: 0.6;
      }
      .search input {
        flex: 1;
        min-width: 0;
        border: 0;
        outline: 0;
        background: transparent;
        color: inherit;
        font: inherit;
        font-size: 16px;
        padding: 10px 0;
      }
      .tasks-title {
        margin: 24px 0 12px;
        font-size: 16px;
        font-weight: 500;
      }
      .tasks {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
        gap: 12px;
      }
      .task {
        display: flex;
        align-items: center;
        gap: 14px;
        padding: 16px;
        border-radius: 14px;
        border: 1px solid rgb(127 127 127 / 22%);
        background: var(--md-sys-color-surface-container-low, #fff);
        color: inherit;
        font: inherit;
        text-align: left;
        text-decoration: none;
        cursor: pointer;
        transition:
          border-color 0.15s,
          box-shadow 0.15s;
      }
      .task:hover {
        border-color: #82176d;
        box-shadow: 0 4px 14px rgb(130 23 109 / 12%);
      }
      .task:focus-visible {
        outline: 2px solid #82176d;
        outline-offset: 2px;
      }
      .icon {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex: none;
        width: 44px;
        height: 44px;
        border-radius: 12px;
        color: #82176d;
        background: rgb(130 23 109 / 10%);
      }
      .text {
        display: flex;
        flex-direction: column;
        gap: 2px;
        min-width: 0;
      }
      .label {
        font-size: 15px;
        font-weight: 500;
      }
      .hint {
        font-size: 12.5px;
        opacity: 0.7;
      }
      .count {
        margin-left: 6px;
        padding: 1px 7px;
        border-radius: 11px;
        font-size: 12px;
        font-weight: 600;
        color: #fff;
        background: #e34b2a;
      }
      :host-context(.dark-theme) .icon {
        color: #e7a6dc;
        background: rgb(231 166 220 / 14%);
      }
      :host-context(.dark-theme) a.task:any-link {
        color: inherit !important;
      }
    `
  ]
})
export class SeamHomeComponent {
  private router = inject(Router);
  readonly memberAction = inject(MemberActionService);
  readonly checkerCount = inject(CheckerInboxCountService);
  readonly query = signal('');

  readonly actions: QuickAction[] = [
    {
      label: 'Register a member',
      hint: 'Open a new membership',
      icon: 'person_add',
      link: '/clients/create',
      permission: 'CREATE_CLIENT'
    },
    {
      label: 'Receive a deposit',
      hint: 'Cash or cheque into a member account',
      icon: 'savings',
      action: 'deposit',
      permission: 'DEPOSIT_SAVINGSACCOUNT'
    },
    {
      label: 'New loan application',
      hint: 'Start a loan for a member',
      icon: 'note_add',
      action: 'loan',
      permission: 'CREATE_LOAN'
    },
    {
      label: 'Request M-Pesa payment',
      hint: 'Send a payment prompt to a member',
      icon: 'phone_iphone',
      link: '/sacco/mpesa/request',
      permission: [
        'STKPUSH_SEAM_MPESA',
        'READ_SEAM_MPESA'
      ]
    },
    {
      label: 'Upload check-off',
      hint: "Post an employer's remittance",
      icon: 'fact_check',
      link: '/sacco/checkoff/upload',
      permission: [
        'POST_SEAM_CHECKOFF',
        'READ_SEAM_CHECKOFF'
      ]
    },
    {
      label: 'Approvals waiting',
      hint: 'Loans and changes to approve',
      icon: 'inbox',
      link: '/checker-inbox-and-tasks/checker-inbox',
      permission: [
        'ALL_FUNCTIONS_READ',
        'READ_MAKERCHECKER',
        'APPROVE_LOAN',
        'APPROVE_LOAN_CHECKER'
      ],
      badge: true
    }
  ];

  search(): void {
    const q = this.query().trim();
    if (q) {
      void this.router.navigate(['/search'], { queryParams: { query: q } });
    }
  }
}
