/**
 * Copyright (c) Seamline Innovations Ltd. Seam Financials.
 */
import { HttpInterceptorFn } from '@angular/common/http';

/**
 * Extra HTTP interceptors for local design work. Empty in every real build; the `mock` configuration replaces this file
 * with dev-backend.mock.ts, which answers the portal API from sample data (`npx ng serve member-portal -c mock`).
 */
export const devInterceptors: HttpInterceptorFn[] = [];
