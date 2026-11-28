/**
 * Copyright (c) Seamline Innovations Ltd. Seam Financials.
 */
import { ChangeDetectionStrategy, Component } from '@angular/core';

/** The notes under the sign-in form, as on Seam Bima and Seam Grower: demo notice, data protection, attribution. */
@Component({
  selector: 'mifosx-seam-login-notes',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <p class="demo" role="note">
      This is a demonstration with synthetic data, reset regularly. Sign in with the demonstration account you were
      given.
    </p>
    <p class="legal">
      Authorised users only. Access to personal and customer records is logged and reviewed in line with the Data
      Protection Act, 2019.
    </p>
    <p class="by">Seam Financials by Seamline Innovations</p>
  `,
  styles: [
    `
      :host {
        display: block;
        margin-top: 16px;
        text-align: center;
      }
      .demo {
        margin: 0 0 16px;
        padding: 10px 12px;
        border-radius: 8px;
        text-align: left;
        font-size: 12.5px;
        line-height: 1.45;
        color: #7a3e12;
        background: #fde7cf;
        border: 1px solid #f6c99a;
      }
      .legal {
        margin: 0 0 8px;
        font-size: 12px;
        line-height: 1.5;
        opacity: 0.8;
      }
      .by {
        margin: 0;
        font-size: 12px;
        opacity: 0.6;
      }
      :host-context(.dark-theme) .demo {
        color: #ffd9b3;
        background: rgb(227 75 42 / 16%);
        border-color: rgb(245 154 127 / 40%);
      }
    `
  ]
})
export class SeamLoginNotesComponent {}
