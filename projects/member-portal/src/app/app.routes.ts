/**
 * Copyright (c) Seamline Innovations Ltd. Seam Financials.
 */
import { Routes } from '@angular/router';
import { memberGuard, setPinGuard, signedOutGuard } from './core/guards';

export const routes: Routes = [
  {
    path: 'sign-in',
    title: 'Sign in · Seam Financials',
    canActivate: [signedOutGuard],
    loadComponent: () => import('./pages/sign-in/sign-in.component').then((m) => m.SignInComponent)
  },
  {
    path: 'set-pin',
    title: 'Set your PIN · Seam Financials',
    canActivate: [setPinGuard],
    loadComponent: () => import('./pages/set-pin/set-pin.component').then((m) => m.SetPinComponent)
  },
  {
    path: '',
    canActivate: [memberGuard],
    children: [
      {
        path: '',
        pathMatch: 'full',
        title: 'Home · Seam Financials',
        loadComponent: () => import('./pages/home/home.component').then((m) => m.HomeComponent)
      },
      {
        path: 'pay',
        title: 'Pay with M-Pesa · Seam Financials',
        loadComponent: () => import('./pages/pay/pay.component').then((m) => m.PayComponent)
      },
      {
        path: 'loans',
        title: 'Loans · Seam Financials',
        loadComponent: () => import('./pages/loans/loans.component').then((m) => m.LoansComponent)
      },
      {
        path: 'loans/request',
        title: 'Request a loan · Seam Financials',
        loadComponent: () => import('./pages/request-loan/request-loan.component').then((m) => m.RequestLoanComponent)
      },
      {
        path: 'loans/:loanId',
        title: 'Loan · Seam Financials',
        loadComponent: () => import('./pages/loan-detail/loan-detail.component').then((m) => m.LoanDetailComponent)
      },
      {
        path: 'statements',
        title: 'Statements · Seam Financials',
        loadComponent: () => import('./pages/statements/statements.component').then((m) => m.StatementsComponent)
      },
      {
        path: 'statements/shares',
        title: 'Shares statement · Seam Financials',
        loadComponent: () =>
          import('./pages/statements/share-statement.component').then((m) => m.ShareStatementComponent)
      },
      {
        path: 'statements/:accountId',
        title: 'Statement · Seam Financials',
        loadComponent: () => import('./pages/statements/statement.component').then((m) => m.StatementComponent)
      },
      {
        path: 'guarantees',
        title: 'Guarantees · Seam Financials',
        loadComponent: () => import('./pages/guarantees/guarantees.component').then((m) => m.GuaranteesComponent)
      },
      {
        path: 'profile',
        title: 'Profile · Seam Financials',
        loadComponent: () => import('./pages/profile/profile.component').then((m) => m.ProfileComponent)
      },
      {
        path: 'more',
        title: 'More · Seam Financials',
        loadComponent: () => import('./pages/more/more.component').then((m) => m.MoreComponent)
      }
    ]
  },
  { path: '**', redirectTo: '' }
];
