/**
 * Copyright (c) Seamline Innovations Ltd. Seam Financials.
 */
import { Routes } from '@angular/router';

import { Route } from '../core/route/route.service';

/** Seam Financials' SACCO features, under /sacco, inside the application shell. Each feature owns its folder and routes. */
export const SEAM_ROUTES: Routes = [
  Route.withShell([
    { path: 'sacco', redirectTo: 'sacco/checkoff', pathMatch: 'full' },
    {
      path: 'sacco/checkoff',
      data: { title: 'Check-off', breadcrumb: 'Check-off' },
      loadChildren: () => import('./checkoff/checkoff.routes').then((m) => m.CHECKOFF_ROUTES)
    },
    {
      path: 'sacco/mpesa',
      data: { title: 'M-Pesa', breadcrumb: 'M-Pesa' },
      loadChildren: () => import('./mpesa/mpesa.routes').then((m) => m.MPESA_ROUTES)
    },
    {
      path: 'sacco/sasra',
      data: { title: 'SASRA Returns', breadcrumb: 'SASRA Returns' },
      loadChildren: () => import('./sasra/sasra.routes').then((m) => m.SASRA_ROUTES)
    }
  ])
];
