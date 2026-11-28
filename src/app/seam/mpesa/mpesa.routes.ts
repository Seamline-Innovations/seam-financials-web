/** Copyright (c) Seamline Innovations Ltd. Seam Financials. */
import { Routes } from '@angular/router';

/** M-Pesa screens under /sacco/mpesa. */
export const MPESA_ROUTES: Routes = [
  { path: '', loadComponent: () => import('./mpesa-home.component').then((m) => m.MpesaHomeComponent) },
  {
    path: 'request',
    data: { title: 'Request payment', breadcrumb: 'Request payment' },
    loadComponent: () => import('./request-payment.component').then((m) => m.RequestPaymentComponent)
  },
  {
    path: 'simulate',
    data: { title: 'Simulate Paybill payment', breadcrumb: 'Simulate Paybill' },
    loadComponent: () => import('./simulate-paybill.component').then((m) => m.SimulatePaybillComponent)
  },
  {
    path: 'payments',
    data: { title: 'M-Pesa payments', breadcrumb: 'Payments' },
    loadComponent: () => import('./payments-list.component').then((m) => m.PaymentsListComponent)
  },
  {
    path: 'suspense',
    data: { title: 'Suspense queue', breadcrumb: 'Suspense', suspense: true },
    loadComponent: () => import('./payments-list.component').then((m) => m.PaymentsListComponent)
  }
];
