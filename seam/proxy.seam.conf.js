/**
 * Copyright (c) Seamline Innovations Ltd. Seam Financials.
 *
 * Local development: ng serve --proxy-config seam/proxy.seam.conf.js
 * Fineract with the Seam Financials custom modules (http://localhost:8080),
 * on the app's own origin (http://localhost:4200) as in production.
 */
'use strict';

module.exports = [
  { context: ['/fineract-provider'], target: 'http://localhost:8080', changeOrigin: true, secure: false }
  // Seam Financials modules are inside Fineract (custom modules): no separate service.
];
