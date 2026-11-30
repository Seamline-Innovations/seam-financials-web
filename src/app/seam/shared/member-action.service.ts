/**
 * Copyright (c) Seamline Innovations Ltd. Seam Financials.
 */
import { ChangeDetectionStrategy, Component, Injectable, OnDestroy, inject, signal } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { MAT_DIALOG_DATA, MatDialog, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatListModule } from '@angular/material/list';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { Subject, Subscription, debounceTime, distinctUntilChanged, map, of, switchMap } from 'rxjs';

/** What the person wants to do once they have chosen a member. */
export type MemberAction = 'deposit' | 'loan';

/** A member as the dialog shows it. */
export interface Member {
  id: number;
  displayName: string;
  externalId?: string;
  accountNo?: string;
  officeName?: string;
}

interface SavingsAccount {
  id: number;
  accountNo: string;
  productName: string;
  shortProductName?: string;
  accountBalance?: number;
  status?: { active?: boolean };
}

const COPY: Record<MemberAction, { title: string; hint: string }> = {
  deposit: { title: 'Receive a deposit', hint: 'Find the member, then choose the account the money goes into.' },
  loan: { title: 'New loan application', hint: 'Find the member applying for the loan.' }
};

/**
 * Finds a member by name, member number (M1001), phone or account number, and for a deposit lets the person pick the
 * savings account. Then it opens Fineract's own form for that member, so the usual checks, accounting and approvals apply.
 */
@Component({
  selector: 'mifosx-seam-member-action-dialog',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormsModule,
    MatDialogModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatListModule,
    MatProgressBarModule
  ],
  template: `
    <h2 mat-dialog-title>{{ copy.title }}</h2>
    <mat-dialog-content>
      @if (!member()) {
        <p class="hint">{{ copy.hint }}</p>
        <mat-form-field appearance="outline" class="full">
          <mat-label>Name, member number or account number</mat-label>
          <mat-icon matPrefix>search</mat-icon>
          <input
            matInput
            [ngModel]="query()"
            (ngModelChange)="search($event)"
            placeholder="e.g. M1001 or Otieno"
            autocomplete="off"
          />
        </mat-form-field>
        @if (loading()) {
          <mat-progress-bar mode="indeterminate"></mat-progress-bar>
        }
        @if (error()) {
          <p class="error" role="alert">{{ error() }}</p>
        }
        @if (!loading() && query().trim().length >= 2 && !results().length && !error()) {
          <p class="muted">No member matches "{{ query().trim() }}".</p>
        }
        <mat-nav-list>
          @for (m of results(); track m.id) {
            <a mat-list-item (click)="choose(m)" (keydown.enter)="choose(m)" tabindex="0">
              <mat-icon matListItemIcon>person</mat-icon>
              <span matListItemTitle>{{ m.displayName }}</span>
              <span matListItemLine
                >{{ m.externalId || m.accountNo }}{{ m.officeName ? ' · ' + m.officeName : '' }}</span
              >
            </a>
          }
        </mat-nav-list>
      } @else {
        <p class="chosen">
          <strong>{{ member()!.displayName }}</strong> · {{ member()!.externalId || member()!.accountNo }}
          <button mat-button type="button" (click)="member.set(null)">Change</button>
        </p>
        @if (loading()) {
          <mat-progress-bar mode="indeterminate"></mat-progress-bar>
        }
        @if (!loading() && !accounts().length) {
          <p class="muted">This member has no active savings account to deposit into.</p>
        }
        <p class="hint">Which account does the money go into?</p>
        <mat-nav-list>
          @for (a of accounts(); track a.id) {
            <a mat-list-item (click)="deposit(a)" (keydown.enter)="deposit(a)" tabindex="0">
              <mat-icon matListItemIcon>savings</mat-icon>
              <span matListItemTitle>{{ a.productName }}</span>
              <span matListItemLine
                >{{ a.accountNo }} · balance KES {{ (a.accountBalance ?? 0).toLocaleString() }}</span
              >
            </a>
          }
        </mat-nav-list>
      }
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button type="button" mat-dialog-close>Cancel</button>
    </mat-dialog-actions>
  `,
  styles: [
    `
      .full {
        width: 100%;
      }
      .hint {
        margin: 0 0 12px;
        opacity: 0.75;
      }
      .muted {
        opacity: 0.7;
      }
      .error {
        color: #c62828;
      }
      .chosen {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
      }
      mat-dialog-content {
        min-width: min(520px, 80vw);
      }
    `
  ]
})
export class MemberActionDialogComponent implements OnDestroy {
  private http = inject(HttpClient);
  private dialogRef = inject(MatDialogRef<MemberActionDialogComponent, string[]>);
  private readonly data = inject<MemberAction | { action: MemberAction; member: Member }>(MAT_DIALOG_DATA);
  readonly action: MemberAction = typeof this.data === 'string' ? this.data : this.data.action;
  readonly copy = COPY[this.action];

  readonly query = signal('');
  readonly results = signal<Member[]>([]);
  readonly member = signal<Member | null>(null);
  readonly accounts = signal<SavingsAccount[]>([]);
  readonly loading = signal(false);
  readonly error = signal('');

  private readonly terms = new Subject<string>();
  private readonly sub: Subscription = this.terms
    .pipe(
      map((t) => t.trim()),
      debounceTime(250),
      distinctUntilChanged(),
      switchMap((t) => {
        if (t.length < 2) {
          return of([] as Member[]);
        }
        this.loading.set(true);
        this.error.set('');
        // Fineract's own search: name, member number (external id) or account number.
        const params = new HttpParams().set('query', t).set('resource', 'clients').set('exactMatch', 'false');
        return this.http.get<any[]>('/search', { params }).pipe(
          map((rows) =>
            (rows ?? []).slice(0, 12).map(
              (r) =>
                ({
                  id: r.entityId,
                  displayName: r.entityName,
                  externalId: r.entityExternalId,
                  accountNo: r.entityAccountNo,
                  officeName: r.parentName
                }) as Member
            )
          )
        );
      })
    )
    .subscribe({
      next: (rows) => {
        this.results.set(rows);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.error.set('The search could not be run. Check the connection and try again.');
      }
    });

  constructor() {
    // Opened from a member's own page: start at the account step.
    if (typeof this.data !== 'string') {
      this.choose(this.data.member);
    }
  }

  search(text: string): void {
    this.query.set(text);
    this.terms.next(text);
  }

  choose(m: Member): void {
    if (this.action === 'loan') {
      this.dialogRef.close([
        '/clients',
        String(m.id),
        'loans-accounts',
        'create'
      ]);
      return;
    }
    this.member.set(m);
    this.loading.set(true);
    this.http.get<{ savingsAccounts?: SavingsAccount[] }>(`/clients/${m.id}/accounts`).subscribe({
      next: (r) => {
        this.accounts.set((r.savingsAccounts ?? []).filter((a) => a.status?.active));
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.error.set("The member's accounts could not be loaded.");
      }
    });
  }

  deposit(a: SavingsAccount): void {
    const m = this.member();
    if (m) {
      this.dialogRef.close([
        '/clients',
        String(m.id),
        'savings-accounts',
        String(a.id),
        'actions',
        'Deposit'
      ]);
    }
  }

  ngOnDestroy(): void {
    this.sub.unsubscribe();
  }
}

/** Starts a member-first task (receive a deposit, new loan application) from anywhere: menu, home page, shortcuts. */
@Injectable({ providedIn: 'root' })
export class MemberActionService {
  private dialog = inject(MatDialog);
  private router = inject(Router);

  start(action: MemberAction): void {
    this.open(action);
  }

  /** The same task for a member already chosen (e.g. from the member's own page). */
  startForMember(action: MemberAction, member: Member): void {
    if (action === 'loan') {
      void this.router.navigate([
        '/clients',
        String(member.id),
        'loans-accounts',
        'create'
      ]);
      return;
    }
    this.open({ action, member });
  }

  private open(data: MemberAction | { action: MemberAction; member: Member }): void {
    this.dialog
      .open(MemberActionDialogComponent, { data, autoFocus: 'first-tabbable', maxWidth: '96vw' })
      .afterClosed()
      .subscribe((route?: string[]) => {
        if (route) {
          void this.router.navigate(route);
        }
      });
  }
}
