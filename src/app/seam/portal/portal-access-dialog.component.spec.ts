/**
 * Copyright (c) Seamline Innovations Ltd. Seam Financials.
 */
import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialog } from '@angular/material/dialog';
import { of } from 'rxjs';
import { AuthenticationService } from 'app/core/authentication/authentication.service';
import { SeamApiService } from '../shared/seam-api.service';
import { PortalAccessDialogComponent } from './portal-access-dialog.component';

describe('PortalAccessDialogComponent', () => {
  const api = {
    get: jest.fn(),
    post: jest.fn()
  };
  const dialog = { open: jest.fn() };

  function create() {
    TestBed.configureTestingModule({
      imports: [PortalAccessDialogComponent],
      providers: [
        { provide: MAT_DIALOG_DATA, useValue: { clientId: 7, name: 'Wanjiru Kamau', memberNumber: 'M1001' } },
        { provide: SeamApiService, useValue: api },
        { provide: MatDialog, useValue: dialog },
        { provide: AuthenticationService, useValue: { getCredentials: () => ({ permissions: ['ALL_FUNCTIONS'] }) } }
      ]
    });
    // MatDialogModule (imported by the component) provides its own MatDialog: replace that one too.
    TestBed.overrideProvider(MatDialog, { useValue: dialog });
    const fixture = TestBed.createComponent(PortalAccessDialogComponent);
    fixture.detectChanges();
    return fixture;
  }

  beforeAll(() => {
    // jsdom has no matchMedia; Material asks it about reduced motion.
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: (query: string) => ({
        matches: false,
        media: query,
        addEventListener: (): void => undefined,
        removeEventListener: (): void => undefined,
        addListener: (): void => undefined,
        removeListener: (): void => undefined
      })
    });
  });

  beforeEach(() => {
    jest.resetAllMocks();
    api.get.mockReturnValue(
      of({
        enabled: true,
        status: 'locked',
        lastSignIn: null,
        lockedUntil: '2026-12-03T18:45:00Z',
        portalUrl: 'https://x/member/'
      })
    );
  });

  it('shows the access status from seam/portal-access/{clientId}', () => {
    const fixture = create();
    expect(api.get).toHaveBeenCalledWith('portal-access/7');
    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('Locked after wrong PINs');
    expect(text).toContain('Issue one-time PIN');
    expect(text).toContain('Disable access');
  });

  it('issues a one-time PIN only after confirmation, then shows it once with the note', () => {
    dialog.open.mockReturnValue({ afterClosed: () => of(true) });
    api.post.mockReturnValue(of({ oneTimePin: '417263', portalUrl: 'https://x/member/' }));
    const fixture = create();
    fixture.componentInstance.issuePin();
    fixture.detectChanges();
    expect(api.post).toHaveBeenCalledWith('portal-access/7/issue-pin', {});
    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('417263');
    expect(text).toContain('Give this PIN to the member in person.');
  });

  it('does nothing when the confirmation is cancelled', () => {
    dialog.open.mockReturnValue({ afterClosed: () => of(false) });
    const fixture = create();
    fixture.componentInstance.disable();
    expect(api.post).not.toHaveBeenCalled();
  });

  it('disables access after confirmation and reloads the status', () => {
    dialog.open.mockReturnValue({ afterClosed: () => of(true) });
    api.post.mockReturnValue(of(undefined));
    const fixture = create();
    fixture.componentInstance.disable();
    expect(api.post).toHaveBeenCalledWith('portal-access/7/disable', {});
    expect(api.get).toHaveBeenCalledTimes(2);
  });
});
