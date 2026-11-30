import { Component, computed, effect, inject, untracked } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { CartService } from '../core/cart.service';
import { PointsService } from '../core/points.service';
import { RESTAURANT_NAME, RESTAURANT_TAGLINE } from '../core/app-info';

@Component({
  selector: 'app-customer-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <div class="shell">
      <header>
        <div class="bar">
          <a routerLink="/" class="brand">
            <img src="logo-mark.png" alt="" width="44" height="34" />
            <span class="brand-text">
              <strong>{{ name }}</strong>
              <small>{{ tagline }}</small>
            </span>
          </a>

          <nav class="pills" aria-label="Main">
            <a routerLink="/" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }">Menu</a>
            <a routerLink="/orders" routerLinkActive="active">Orders</a>
            <a routerLink="/account" routerLinkActive="active">Account</a>
          </nav>

          <div class="right">
            @if (auth.user()) {
              @if (points.balance() !== null) {
                <a routerLink="/account" class="chip">★ {{ points.balance() }} pts</a>
              }
              @if (isStaff()) {
                <a routerLink="/staff" class="link role-link">Staff screen</a>
              }
              @if (isAdmin()) {
                <a routerLink="/admin" class="link role-link">Admin</a>
              }
              <button type="button" class="link" (click)="auth.logout()">Log out</button>
            } @else {
              <a routerLink="/login" class="btn btn-sm">Log in</a>
            }
            <a routerLink="/checkout" class="btn btn-primary btn-sm" aria-label="Cart">
              Cart <span class="badge">{{ cart.count() }}</span>
            </a>
          </div>
        </div>
      </header>

      <main class="customer-main">
        <router-outlet />
      </main>

      <nav class="bottom" aria-label="Main (mobile)">
        <a routerLink="/" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }">Menu</a>
        <a routerLink="/orders" routerLinkActive="active">Orders</a>
        <a routerLink="/account" routerLinkActive="active">Points</a>
      </nav>
    </div>
  `,
  styles: `
    .shell { min-height: 100dvh; display: flex; flex-direction: column; font-family: var(--font-body);
             color: var(--ink); background: var(--bg); }

    header { position: sticky; top: 0; z-index: 10; background: var(--surface);
             border-top: 6px solid var(--brand); border-bottom: 3px solid var(--ink); }
    .bar { max-width: 1240px; margin: 0 auto; min-height: 68px; padding: 0 24px; box-sizing: border-box;
           display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 16px; }

    .brand { display: flex; align-items: center; gap: 10px; color: var(--ink); text-decoration: none; min-width: 0; }
    .brand img { height: 34px; width: auto; }
    .brand-text { display: flex; flex-direction: column; line-height: 1.15; min-width: 0; }
    .brand-text strong { font-family: var(--font-head); font-weight: 800; font-size: 14px;
                         text-transform: uppercase; letter-spacing: 0.02em; }
    .brand-text small { font-size: 11px; color: var(--muted); }

    .pills { display: flex; gap: 6px; padding: 4px; background: var(--bg-sunken); border-radius: 999px; }
    .pills a { min-height: 40px; padding: 0 20px; display: inline-flex; align-items: center; border-radius: 999px;
               font-family: var(--font-head); font-weight: 700; font-size: 13px; color: var(--muted); text-decoration: none; }
    .pills a:hover { color: var(--ink); }
    .pills a.active { background: var(--ink); color: #fff; }

    .right { display: flex; align-items: center; justify-content: flex-end; gap: 10px; }
    .chip { display: inline-flex; align-items: center; min-height: 36px; padding: 0 14px; border-radius: 999px;
            background: var(--brand-tint); color: var(--brand-text); font-weight: 700; font-size: 13px;
            text-decoration: none; white-space: nowrap; }
    .link { background: none; border: 0; padding: 0 6px; min-height: 44px; font: 600 13px var(--font-body);
            color: var(--muted); text-decoration: underline; cursor: pointer; }
    .badge { display: inline-flex; align-items: center; justify-content: center; min-width: 22px; height: 22px;
             padding: 0 6px; border-radius: 999px; background: var(--ink); color: #fff; font-size: 12px; }

    main { flex: 1; width: 100%; }

    .bottom { display: none; }

    @media (max-width: 900px) {
      .role-link { display: none; }
      .bar { grid-template-columns: 1fr auto; padding: 0 16px; }
      .pills { display: none; }
      .bottom { position: sticky; bottom: 0; display: flex; background: var(--surface); border-top: 3px solid var(--ink); }
      .bottom a { flex: 1; min-height: 60px; display: flex; align-items: center; justify-content: center;
                  font-size: 13px; color: var(--muted); text-decoration: none; }
      .bottom a.active { color: var(--ink); font-weight: 700; }
    }
    @media (max-width: 480px) { .brand-text small { display: none; } }

    @media (max-width: 600px) {
      .bar { gap: 8px; padding: 0 12px; }
      .chip { padding: 0 10px; }
      .link { display: none; } 
    }
    @media (max-width: 420px) { .brand-text { display: none; } }
  `,
})
export class CustomerLayoutComponent {
  auth = inject(AuthService);
  cart = inject(CartService);
  points = inject(PointsService);
  name = RESTAURANT_NAME;
  tagline = RESTAURANT_TAGLINE;

  isStaff = computed(() => ['staff', 'admin'].includes(this.auth.user()?.role ?? ''));
  isAdmin = computed(() => this.auth.user()?.role === 'admin');

  constructor() {
    effect(() => {
      const loggedIn = this.auth.isLoggedIn();
      untracked(() => {
        if (loggedIn) {
          this.points.refresh();
        } else {
          this.points.reset();
          this.cart.clearRewards();
        }
      });
    });
  }
}