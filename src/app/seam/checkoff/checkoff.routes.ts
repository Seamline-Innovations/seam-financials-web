/** Copyright (c) Seamline Innovations Ltd. Seam Financials. */
import { Routes } from '@angular/router';

/** Check-off pages under /sacco/checkoff. */
export const CHECKOFF_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./checkoff-home.component').then((m) => m.CheckoffHomeComponent)
  },
  {
    path: 'employers',
    data: { title: 'Demand schedule', breadcrumb: 'Demand schedule' },
    loadComponent: () => import('./demand-schedule.component').then((m) => m.DemandScheduleComponent)
  },
  {
    path: 'employers/:employerId',
    data: { title: 'Demand schedule', breadcrumb: 'Demand schedule' },
    loadComponent: () => import('./demand-schedule.component').then((m) => m.DemandScheduleComponent)
  },
  {
    path: 'upload',
    data: { title: 'Upload remittance', breadcrumb: 'Upload remittance' },
    loadComponent: () => import('./upload-remittance.component').then((m) => m.UploadRemittanceComponent)
  },
  {
    path: 'batches',
    data: { title: 'Remittances', breadcrumb: 'Remittances' },
    loadComponent: () => import('./batch-list.component').then((m) => m.BatchListComponent)
  },
  {
    path: 'batches/:id',
    data: { title: 'Remittance', breadcrumb: 'Remittance' },
    loadComponent: () => import('./batch-detail.component').then((m) => m.BatchDetailComponent)
  }
];
