/**
 * Copyright (c) Seamline Innovations Ltd. Seam Financials.
 */
import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { MatIcon } from '@angular/material/icon';
import { MatTooltip } from '@angular/material/tooltip';
import { MatBadge } from '@angular/material/badge';
import { HasPermissionDirective } from 'app/directives/has-permission/has-permission.directive';
import { CheckerInboxCountService } from 'app/tasks/checker-inbox-count.service';
import { MemberAction, MemberActionService } from './member-action.service';

interface NavItem {
  label: string;
  icon: string;
  /** A page, or a member-first task opened in a dialog. */
  link?: string;
  action?: MemberAction;
  /** Shown when the person has any of these Fineract permissions (ALL_FUNCTIONS always). */
  permission: string | string[];
  /** Highlight only on an exact URL match (for parents of other items). */
  exact?: boolean;
  badge?: 'approvals';
}

interface NavSection {
  title: string;
  items: NavItem[];
}

/**
 * Seam Financials' main menu: one labelled list grouped by the work SACCO staff do, in SACCO words. It replaces the
 * icon-only Mifos list; each entry shows only to roles with its permission.
 */
@Component({
  selector: 'mifosx-seam-nav',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    RouterLinkActive,
    MatIcon,
    MatTooltip,
    MatBadge,
    HasPermissionDirective
  ],
  template: `
    <nav class="seam-nav" [class.collapsed]="collapsed()" aria-label="Main menu">
      <a
        class="item"
        routerLink="/home"
        routerLinkActive="active"
        [routerLinkActiveOptions]="{ exact: true }"
        [matTooltip]="collapsed() ? 'Home' : ''"
        matTooltipPosition="right"
      >
        <mat-icon aria-hidden="true">home</mat-icon>
        <span class="label">Home</span>
      </a>
      @for (section of sections; track $index) {
        <div class="section-title">{{ section.title }}</div>
        <div class="section-rule"></div>
        @for (item of section.items; track item.label) {
          @if (item.link) {
            <a
              *mifosxHasPermission="item.permission"
              class="item"
              [routerLink]="item.link"
              routerLinkActive="active"
              [routerLinkActiveOptions]="{ exact: !!item.exact }"
              [matTooltip]="collapsed() ? (section.title ? section.title + ': ' : '') + item.label : ''"
              matTooltipPosition="right"
            >
              <mat-icon
                aria-hidden="true"
                [matBadge]="item.badge === 'approvals' ? checkerCount.count() : null"
                [matBadgeHidden]="item.badge !== 'approvals' || !checkerCount.count()"
                matBadgeSize="small"
                matBadgeColor="accent"
                >{{ item.icon }}</mat-icon
              >
              <span class="label">{{ item.label }}</span>
              @if (item.badge === 'approvals' && checkerCount.count()) {
                <span class="count" aria-label="waiting">{{ checkerCount.count() }}</span>
              }
            </a>
          } @else {
            <button
              *mifosxHasPermission="item.permission"
              type="button"
              class="item"
              (click)="memberAction.start(item.action!)"
              [matTooltip]="collapsed() ? (section.title ? section.title + ': ' : '') + item.label : ''"
              matTooltipPosition="right"
            >
              <mat-icon aria-hidden="true">{{ item.icon }}</mat-icon>
              <span class="label">{{ item.label }}</span>
            </button>
          }
        }
      }
    </nav>
  `,
  styles: [
    `
      .seam-nav {
        display: flex;
        flex-direction: column;
        padding: 4px 8px 24px;
      }
      .section-title {
        margin: 16px 12px 4px;
        font-size: 11px;
        font-weight: 600;
        letter-spacing: 0.06em;
        text-transform: uppercase;
        opacity: 0.6;
      }
      .section-rule {
        margin: 8px 12px;
        border-top: 1px solid rgb(127 127 127 / 25%);
      }
      .item {
        display: flex;
        align-items: center;
        gap: 14px;
        width: 100%;
        min-height: 40px;
        padding: 0 12px;
        border: 0;
        border-radius: 10px;
        background: transparent;
        color: inherit;
        font: inherit;
        font-size: 14px;
        text-align: left;
        text-decoration: none;
        cursor: pointer;
        box-sizing: border-box;
      }
      .item:hover {
        background: rgb(130 23 109 / 8%);
      }
      .item:focus-visible {
        outline: 2px solid #82176d;
        outline-offset: -2px;
      }
      .item.active {
        background: rgb(130 23 109 / 14%);
        color: #82176d;
        font-weight: 500;
      }
      .item mat-icon {
        flex: none;
        font-size: 20px;
        width: 20px;
        height: 20px;
        opacity: 0.85;
      }
      .label {
        flex: 1;
        min-width: 0;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .count {
        min-width: 22px;
        padding: 1px 7px;
        border-radius: 11px;
        font-size: 12px;
        font-weight: 600;
        text-align: center;
        color: #fff;
        background: #e34b2a;
      }
      .section-rule {
        display: none;
      }
      .collapsed .section-title {
        display: none;
      }
      .collapsed .section-rule {
        display: block;
      }
      .collapsed .item {
        justify-content: center;
        padding: 0;
      }
      .collapsed .label,
      .collapsed .count {
        display: none;
      }
      :host-context(.dark-theme) .item:hover {
        background: rgb(231 166 220 / 10%);
      }
      :host-context(.dark-theme) .item.active {
        background: rgb(231 166 220 / 16%);
        color: #e7a6dc;
      }
      /* The dark theme colours every link blue (!important); menu entries keep the menu's colour. */
      :host-context(.dark-theme) a.item:any-link {
        color: inherit !important;
      }
      :host-context(.dark-theme) a.item.active:any-link {
        color: #e7a6dc !important;
      }
    `
  ]
})
export class SeamNavComponent {
  readonly collapsed = input(false);
  readonly checkerCount = inject(CheckerInboxCountService);
  readonly memberAction = inject(MemberActionService);

  readonly sections: NavSection[] = [
    {
      title: 'Members',
      items: [
        { label: 'Find a member', icon: 'groups', link: '/clients', permission: 'READ_CLIENT', exact: true },
        { label: 'Register a member', icon: 'person_add', link: '/clients/create', permission: 'CREATE_CLIENT' }
      ]
    },
    {
      title: 'Loans',
      items: [
        { label: 'All loans', icon: 'request_quote', link: '/loans', permission: 'READ_LOAN', exact: true },
        { label: 'New loan application', icon: 'note_add', action: 'loan', permission: 'CREATE_LOAN' },
        {
          label: 'Awaiting approval',
          icon: 'rule',
          link: '/checker-inbox-and-tasks/loan-approval',
          permission: 'APPROVE_LOAN'
        },
        {
          label: 'Awaiting disbursement',
          icon: 'outbox',
          link: '/checker-inbox-and-tasks/loan-disbursal',
          permission: 'DISBURSE_LOAN'
        }
      ]
    },
    {
      title: 'Receipts & payments',
      items: [
        { label: 'Receive a deposit', icon: 'savings', action: 'deposit', permission: 'DEPOSIT_SAVINGSACCOUNT' },
        { label: 'M-Pesa', icon: 'phone_iphone', link: '/sacco/mpesa', permission: 'READ_SEAM_MPESA' },
        { label: 'Check-off', icon: 'fact_check', link: '/sacco/checkoff', permission: 'READ_SEAM_CHECKOFF' },
        { label: 'Teller & cash', icon: 'point_of_sale', link: '/organization/base-teller', permission: 'READ_TELLER' }
      ]
    },
    {
      title: 'Accounting',
      items: [
        {
          label: 'Journal entries',
          icon: 'menu_book',
          link: '/accounting/journal-entries',
          permission: 'READ_JOURNALENTRY',
          exact: true
        },
        {
          label: 'Post a journal entry',
          icon: 'edit_note',
          link: '/accounting/journal-entries/create',
          permission: 'CREATE_JOURNALENTRY'
        },
        {
          label: 'Chart of accounts',
          icon: 'account_tree',
          link: '/accounting/chart-of-accounts',
          permission: 'READ_GLACCOUNT'
        },
        {
          label: 'Period closing',
          icon: 'event_available',
          link: '/accounting/closing-entries',
          permission: 'READ_GLCLOSURE'
        },
        {
          label: 'More accounting',
          icon: 'more_horiz',
          link: '/accounting',
          permission: 'READ_JOURNALENTRY',
          exact: true
        }
      ]
    },
    {
      title: 'Reports',
      items: [
        { label: 'SASRA returns', icon: 'account_balance', link: '/sacco/sasra', permission: 'READ_SEAM_SASRA' },
        { label: 'All reports', icon: 'summarize', link: '/reports', permission: 'READ_REPORT' }
      ]
    },
    {
      title: 'Approvals',
      items: [
        {
          label: 'Approvals inbox',
          icon: 'inbox',
          link: '/checker-inbox-and-tasks/checker-inbox',
          permission: [
            'ALL_FUNCTIONS_READ',
            'READ_MAKERCHECKER',
            'APPROVE_LOAN',
            'APPROVE_LOAN_CHECKER'
          ],
          badge: 'approvals'
        }
      ]
    },
    {
      title: 'Administration',
      items: [
        { label: 'Users', icon: 'manage_accounts', link: '/appusers', permission: 'READ_USER' },
        {
          label: 'Roles & permissions',
          icon: 'admin_panel_settings',
          link: '/system/roles-and-permissions',
          permission: 'READ_ROLE'
        },
        { label: 'Products', icon: 'inventory_2', link: '/products', permission: [
            'READ_LOANPRODUCT',
            'READ_SAVINGSPRODUCT'
          ] },
        { label: 'Organisation', icon: 'corporate_fare', link: '/organization', permission: 'READ_OFFICE' },
        { label: 'System settings', icon: 'settings', link: '/system', permission: 'READ_CODE' }
      ]
    }
  ];
}
