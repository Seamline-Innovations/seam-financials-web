/**
 * Copyright (c) Seamline Innovations Ltd. Seam Financials.
 */
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { MatIcon } from '@angular/material/icon';

/** The sign-in page's brand panel, in the same layout as Seam Bima and Seam Grower (plum for Seam Financials). */
@Component({
  selector: 'mifosx-seam-login-hero',
  standalone: true,
  imports: [MatIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="hero">
      <div class="brand">
        <svg viewBox="0 0 64 64" width="36" height="36" aria-hidden="true">
          <rect x="2" y="2" width="60" height="60" rx="15" fill="#fff" fill-opacity="0.16" />
          <rect x="2.75" y="2.75" width="58.5" height="58.5" rx="14.5" fill="none" stroke="#fff" stroke-width="1.5" />
          <rect x="14" y="34" width="9" height="15" rx="2.2" fill="#fff" />
          <rect x="27.5" y="26" width="9" height="23" rx="2.2" fill="#fff" />
          <rect x="41" y="17" width="9" height="32" rx="2.2" fill="#fff" />
          <path d="M13 54.5H51" stroke="#f59a7f" stroke-width="2.4" stroke-linecap="round" stroke-dasharray="3 2.8" />
        </svg>
        <span>Seam Financials</span>
      </div>

      <div class="pitch">
        <h1>Deposits to dividends, proven.</h1>
        <p>
          SACCO core banking: members, BOSA deposits, FOSA savings, shares and loans, with check-off, M-Pesa and SASRA
          returns built in.
        </p>
      </div>

      <ul class="features">
        <li>
          <span class="icon"><mat-icon>apartment</mat-icon></span
          >Every branch and member in one place
        </li>
        <li>
          <span class="icon"><mat-icon>fact_check</mat-icon></span
          >Check-off from every employer, reconciled
        </li>
        <li>
          <span class="icon"><mat-icon>smartphone</mat-icon></span
          >M-Pesa Paybill and STK push, posted once
        </li>
        <li>
          <span class="icon"><mat-icon>account_balance</mat-icon></span
          >SASRA returns straight from the ledger
        </li>
      </ul>

      <div class="footer">Seamline Innovations · Nairobi</div>
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
        height: 100%;
      }
      .hero {
        position: relative;
        overflow: hidden;
        box-sizing: border-box;
        height: 100%;
        min-height: 100vh;
        display: flex;
        flex-direction: column;
        padding: 64px;
        color: #fff;
        background: linear-gradient(150deg, #a8459a 0%, #82176d 45%, #5a0f4b 100%);
        border-radius: 0 28px 28px 0;
      }
      .hero::after {
        content: '';
        position: absolute;
        right: -160px;
        bottom: -200px;
        width: 520px;
        height: 520px;
        border-radius: 50%;
        border: 72px solid rgb(255 255 255 / 6%);
        pointer-events: none;
      }
      .brand {
        display: flex;
        align-items: center;
        gap: 12px;
        font-size: 20px;
        font-weight: 600;
        letter-spacing: -0.2px;
      }
      .pitch {
        margin-top: 15vh;
        max-width: 520px;
      }
      h1 {
        margin: 0 0 16px;
        font-size: 44px;
        line-height: 1.1;
        font-weight: 700;
        letter-spacing: -1px;
      }
      .pitch p {
        margin: 0;
        font-size: 16px;
        line-height: 1.55;
        opacity: 0.88;
      }
      .features {
        list-style: none;
        margin: 12vh 0 0;
        padding: 0;
        display: flex;
        flex-direction: column;
        gap: 18px;
      }
      .features li {
        display: flex;
        align-items: center;
        gap: 14px;
        font-size: 14px;
        font-weight: 500;
      }
      .icon {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 36px;
        height: 36px;
        border-radius: 9px;
        background: rgb(255 255 255 / 14%);
        flex: none;
      }
      .icon mat-icon {
        font-size: 20px;
        width: 20px;
        height: 20px;
      }
      .footer {
        margin-top: auto;
        padding-top: 32px;
        font-size: 13px;
        opacity: 0.75;
      }
    `
  ]
})
export class SeamLoginHeroComponent {}
