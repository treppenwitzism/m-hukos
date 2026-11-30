import { Component, inject } from '@angular/core';
import { RouterOutlet, RouterLink } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { RESTAURANT_NAME } from '../core/app-info';

@Component({
  selector: 'app-staff-layout',
  imports: [RouterOutlet, RouterLink],
  template: `
    <div class="shell">
      <header>
        <span class="brand">
          <img src="logo-mark.png" alt="" width="44" height="34" />
          <strong>{{ name }} · Staff</strong>
        </span>
        <div class="right">
          @if (auth.user()?.role === 'admin') {
            <a routerLink="/admin" class="who">Back to admin</a>
          }
          <span class="who">{{ auth.user()?.name }}</span>
          <a routerLink="/menu" class="who">View menu</a>
          <button type="button" (click)="auth.logout()">Log out</button>
        </div>
      </header>
      <router-outlet />
    </div>
  `,
  styles: `
    .shell { min-height: 100dvh; display: flex; flex-direction: column; font-family: var(--font-body);
             color: var(--ink); background: var(--surface); }
    header { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; justify-content: space-between;
             padding: 12px 24px; border-top: 6px solid var(--brand); border-bottom: 3px solid var(--ink);}
    .brand { display: flex; align-items: center; gap: 10px; }
    .brand img { height: 34px; width: auto; }
    .brand strong { font-family: var(--font-head); font-weight: 800; text-transform: uppercase; font-size: 14px; }
    .right { display: flex; align-items: center; gap: 12px; }
    .who { font-size: 14px; color: var(--muted); }
    button { min-height: 44px; padding: 0 16px; border: 1.5px solid var(--line-strong); border-radius: 8px; background: var(--surface);
             font-size: 14px; cursor: pointer; }
    
    @media (max-width: 600px) {
      header { padding: 10px 12px; gap: 8px; }
      .who { display: none; }
      button { min-height: 40px; padding: 0 12px; }
    }
  `,
})
export class StaffLayoutComponent {
  auth = inject(AuthService);
  name = RESTAURANT_NAME;
}