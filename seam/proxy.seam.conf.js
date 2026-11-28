/**
 * Copyright (c) Seamline Innovations Ltd. Seam Financials.
 *
 * Local development: ng serve --proxy-config seam/proxy.seam.conf.js
 * Fineract from dev/compose.yml (http://localhost:8080) and Seam Financials Services (dotnet run, http://localhost:5080),
 * both on the app's own origin (http://localhost:4200) as in production.
 */
'use strict';

module.exports = [
  { context: ['/fineract-provider'], target: 'http://localhost:8080', changeOrigin: true, secure: false },
  { context: ['/seam-api'], target: 'http://localhost:5080', changeOrigin: true, secure: false }
];
