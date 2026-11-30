import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { RESTAURANT_NAME } from '../core/app-info';

@Component({
  selector: 'app-admin-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <div class="shell">
      <nav aria-label="Admin">
        <div class="brand">
          <img src="logo.jpg" alt="" width="44" height="44" />
          <div>
            <strong>{{ name }}</strong>
            <small>Admin</small>
          </div>
        </div>
        <a routerLink="/admin" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }">Dashboard</a>
        <a routerLink="/admin/menu" routerLinkActive="active">Menu</a>
        <a routerLink="/admin/orders" routerLinkActive="active">Orders</a>
        <a routerLink="/admin/reviews" routerLinkActive="active">Reviews</a>
        <a routerLink="/admin/users" routerLinkActive="active">Users and points</a>
        <a routerLink="/admin/audit" routerLinkActive="active">Audit log</a>

        <div class="spacer"></div>

        <a routerLink="/staff" class="muted">Staff screen</a>
        <a routerLink="/" class="muted">View the site</a>
        <button type="button" class="muted" (click)="auth.logout()">Log out</button>
        <span class="who">Signed in as {{ auth.user()?.name }}</span>
      </nav>

      <main>
        <router-outlet />
      </main>
    </div>
  `,
  styles: `
    .shell { display: flex; flex-wrap: wrap; min-height: 100dvh; font-family: var(--font-body);
             color: var(--ink); background: var(--bg); }
    nav { flex: 0 0 240px; box-sizing: border-box; padding: 24px 16px; background: var(--ink);
          display: flex; flex-direction: column; gap: 6px;
          position: sticky; top: 0; height: 100dvh; align-self: flex-start; overflow-y: auto; }
    .brand { display: flex; align-items: center; gap: 12px; padding: 0 8px 20px; color: #fff; }
    .brand img { width: 44px; height: 44px; border-radius: 10px; object-fit: cover; flex: none; }
    .brand strong { display: block; font-family: var(--font-head); font-weight: 800; font-size: 15px; line-height: 1.2; }
    .brand small { display: block; font-size: 12px; color: #BDBDB6; }
    nav a, nav button { min-height: 46px; display: flex; align-items: center; padding: 0 14px; border-radius: 12px;
                        font-size: 14px; font-weight: 600; color: #E6E6E1; text-decoration: none; background: none;
                        border: 0; cursor: pointer; text-align: left; font-family: inherit; }
    nav a:hover, nav button:hover { background: rgba(255, 255, 255, 0.08); }
    nav a.active { background: var(--brand); color: var(--on-brand); }
    nav .muted { color: #A9A9A2; font-weight: 500; }
    .spacer { flex: 1; min-height: 16px; }
    .who { font-size: 12px; color: #A9A9A2; padding: 8px 14px 0; }
    main { flex: 999 1 560px; min-width: 0; box-sizing: border-box; padding: 32px; }

    @media (max-width: 800px) {
      nav { flex-basis: 100%; flex-direction: row; flex-wrap: nowrap; align-items: center; gap: 6px;
            padding: 10px 12px; overflow-x: auto; position: sticky; top: 0; z-index: 5;
            scrollbar-width: none; height: auto; align-self: auto; }
      nav::-webkit-scrollbar { display: none; }
      .brand { flex: none; padding: 0 10px 0 0; }
      .brand small { display: none; }
      nav a, nav button { flex: none; white-space: nowrap; min-height: 40px; }
      .spacer, .who { display: none; }
      main { padding: 16px; }
    }
  `,
})
export class AdminLayoutComponent {
  auth = inject(AuthService);
  name = RESTAURANT_NAME;
}