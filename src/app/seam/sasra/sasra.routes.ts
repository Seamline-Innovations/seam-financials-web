/**
 * Copyright (c) Seamline Innovations Ltd. Seam Financials.
 */
import { Routes } from '@angular/router';

import { SasraDashboardComponent } from './sasra-dashboard.component';
import { SasraReturnComponent } from './sasra-return.component';

/** SASRA returns: the dashboard of all returns for a date, and one return in detail. */
export const SASRA_ROUTES: Routes = [
  { path: '', component: SasraDashboardComponent },
  { path: 'return/:code', component: SasraReturnComponent, data: { title: 'SASRA return', breadcrumb: 'Return' } }
];
