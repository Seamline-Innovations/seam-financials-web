/**
 * Copyright (c) Seamline Innovations Ltd. Seam Financials.
 */
import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIcon } from '@angular/material/icon';
import { HasPermissionDirective } from 'app/directives/has-permission/has-permission.directive';
import { MemberActionService } from './member-action.service';
import { PortalAccessDialogComponent, PortalAccessDialogData } from '../portal/portal-access-dialog.component';

/** The everyday tasks for one member, on that member's page: deposit, loan application, M-Pesa prompt, portal access. */
@Component({
  selector: 'mifosx-seam-member-actions',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    MatButtonModule,
    MatIcon,
    HasPermissionDirective
  ],
  template: `
    <div class="member-actions" role="group" aria-label="Member tasks">
      <button
        mat-flat-button
        color="primary"
        type="button"
        *mifosxHasPermission="'DEPOSIT_SAVINGSACCOUNT'"
        (click)="deposit()"
      >
        <mat-icon>savings</mat-icon> Receive a deposit
      </button>
      <button mat-stroked-button type="button" *mifosxHasPermission="'CREATE_LOAN'" (click)="loan()">
        <mat-icon>note_add</mat-icon> New loan application
      </button>
      <button mat-stroked-button type="button" *mifosxHasPermission="'STKPUSH_SEAM_MPESA'" (click)="mpesa()">
        <mat-icon>phone_iphone</mat-icon> Request M-Pesa payment
      </button>
      <button mat-stroked-button type="button" *mifosxHasPermission="'READ_SEAM_PORTALACCESS'" (click)="portal()">
        <mat-icon>vpn_key</mat-icon> Portal access
      </button>
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
        margin: 4px 0 12px;
      }
      .member-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }
      @media (max-width: 599px) {
        .member-actions button {
          flex: 1 1 100%;
        }
      }
    `
  ]
})
export class SeamMemberActionsComponent {
  readonly clientId = input.required<number>();
  readonly name = input<string>('');
  readonly memberNumber = input<string | null | undefined>(null);
  readonly accountNo = input<string | null | undefined>(null);

  private router = inject(Router);
  private actions = inject(MemberActionService);
  private dialog = inject(MatDialog);

  private member() {
    return {
      id: this.clientId(),
      displayName: this.name(),
      externalId: this.memberNumber() ?? undefined,
      accountNo: this.accountNo() ?? undefined
    };
  }

  deposit(): void {
    this.actions.startForMember('deposit', this.member());
  }

  loan(): void {
    this.actions.startForMember('loan', this.member());
  }

  /** Member portal access: status, one-time PIN, disable. */
  portal(): void {
    this.dialog.open<PortalAccessDialogComponent, PortalAccessDialogData>(PortalAccessDialogComponent, {
      width: '480px',
      maxWidth: 'calc(100vw - 32px)',
      data: { clientId: this.clientId(), name: this.name(), memberNumber: this.memberNumber() }
    });
  }

  mpesa(): void {
    void this.router.navigate(['/sacco/mpesa/request'], {
      queryParams: { member: this.clientId(), name: this.name(), no: this.memberNumber() || null }
    });
  }
}
