import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { errorMessage } from '../../core/http-error';
import { RESTAURANT_NAME } from '../../core/app-info';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <div class="login">
      <aside class="brand-panel">
        <div class="brand-inner">
          <img src="logo.jpg" [alt]="name" class="logo" width="220" height="220" />
          <h1>{{ name }}</h1>
          <p class="blurb">Order ahead, skip the wait, and pick up fresh from the kitchen.</p>
          <ul class="chips">
            @for (c of categories; track c) {
              <li>{{ c }}</li>
            }
          </ul>
        </div>
      </aside>

      <div class="divider" aria-hidden="true"></div>

      <main class="form-panel">
        <div class="form-wrap">
          <img src="logo.jpg" [alt]="name" class="mobile-logo" width="96" height="96" />

          <div class="tabs" role="tablist">
            <button type="button" role="tab" [attr.aria-selected]="mode() === 'login'"
                    [class.active]="mode() === 'login'" (click)="setMode('login')">Log in</button>
            <button type="button" role="tab" [attr.aria-selected]="mode() === 'register'"
                    [class.active]="mode() === 'register'" (click)="setMode('register')">Sign up</button>
          </div>

          <h2>{{ mode() === 'login' ? 'Welcome back' : 'Create your account' }}</h2>
          <p class="lead">
            {{ mode() === 'login'
                ? 'Log in to order, track pickups, and use your points.'
                : 'Sign up to order ahead and earn points on your favorites.' }}
          </p>

          <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
            @if (mode() === 'register') {
              <label class="field">
                <span>Name</span>
                <input formControlName="name" autocomplete="name" placeholder="Your name" />
              </label>
            }
            <label class="field">
              <span>Email</span>
              <input type="email" formControlName="email" autocomplete="email" placeholder="you@email.com" />
            </label>
            <label class="field">
              <span>Password</span>
              <input type="password" formControlName="password"
                     [autocomplete]="mode() === 'login' ? 'current-password' : 'new-password'"
                     [placeholder]="mode() === 'login' ? 'Enter your password' : 'At least 8 characters'" />
            </label>

            @if (mode() === 'login') {
              <label class="remember">
                <input type="checkbox" [checked]="remember()" (change)="remember.set($any($event.target).checked)" />
                Remember me
              </label>
            }

            @if (error()) {
              <p class="error" role="alert">{{ error() }}</p>
            }

            <button type="submit" class="btn btn-primary" [disabled]="busy()">
              {{ mode() === 'login' ? 'Log in' : 'Create account' }}
            </button>
          </form>

          <div class="or"><span>or</span></div>
          <a routerLink="/" class="btn">Continue as guest</a>
        </div>
      </main>
    </div>
  `,
  styles: `
    .login { display: grid; grid-template-columns: 1fr 8px 1fr; min-height: 100dvh; background: var(--bg); }

    .brand-panel { background: var(--ink); color: #fff; display: flex; align-items: center; justify-content: center; padding: 48px; }
    .brand-inner { width: 100%; max-width: 520px; }
    .logo { display: block; width: 220px; height: 220px; border-radius: 28px; border: 3px solid #fff; object-fit: cover; }
    .brand-inner h1 { margin: 32px 0 6px; font-size: 44px; line-height: 1.1; color: #fff; }
    .blurb { margin: 0 0 24px; font-size: 16px; color: #CFCFC9; line-height: 1.5; }
    .chips { list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: 8px; }
    .chips li { padding: 7px 16px; border: 1.5px solid #4A4A47; border-radius: 999px; font-size: 13px;
                font-weight: 600; color: #FFD9BD; }

    .divider { background: var(--brand); }

    .form-panel { display: flex; align-items: center; justify-content: center; padding: 48px 24px; }
    .form-wrap { width: 100%; max-width: 420px; display: flex; flex-direction: column; }
    .mobile-logo { display: none; width: 96px; height: 96px; border-radius: 20px; margin: 0 auto 24px; object-fit: cover; }

    .tabs { display: flex; padding: 4px; background: var(--bg-sunken); border-radius: 999px; margin-bottom: 28px; }
    .tabs button { flex: 1; min-height: 44px; border: 0; border-radius: 999px; background: transparent;
                   font-family: var(--font-head); font-weight: 700; font-size: 14px; color: var(--muted); cursor: pointer; }
    .tabs button.active { background: var(--ink); color: #fff; }

    h2 { margin: 0 0 6px; font-size: 26px; }
    .lead { margin: 0 0 22px; color: var(--muted); font-size: 15px; }

    form { display: flex; flex-direction: column; gap: 16px; }
    .field { display: flex; flex-direction: column; gap: 6px; font-size: 14px; font-weight: 700; }
    .field input { height: 50px; padding: 0 16px; border: 2px solid var(--line); border-radius: var(--radius-input);
                   background: var(--surface); font: 400 15px var(--font-body); color: var(--ink); }
    .field input::placeholder { color: #8A8A85; }
    .field input:focus-visible { outline: none; border-color: var(--ink); box-shadow: 0 0 0 3px var(--brand-tint); }
    .remember { display: flex; align-items: center; gap: 8px; font-size: 14px; cursor: pointer; }
    .remember input { width: 18px; height: 18px; accent-color: var(--ink); }
    .error { margin: 0; color: var(--danger); font-size: 14px; }
    form .btn-primary { margin-top: 4px; min-height: 50px; font-size: 15px; }

    .or { display: flex; align-items: center; gap: 12px; margin: 22px 0; color: var(--muted); font-size: 13px; }
    .or::before, .or::after { content: ''; flex: 1; height: 1px; background: var(--line); }
    .form-wrap > .btn { min-height: 50px; font-size: 15px; }

    @media (max-width: 900px) {
      .login { grid-template-columns: 1fr; }
      .brand-panel, .divider { display: none; }
      .mobile-logo { display: block; }
    }
  `,
})
export class LoginComponent {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  readonly name = RESTAURANT_NAME;
  readonly categories = ['Pasta', 'Wings', 'Nachos', 'Fries', 'Rice meals'];

  mode = signal<'login' | 'register'>('login');
  remember = signal(true);
  error = signal('');
  busy = signal(false);

  form = this.fb.nonNullable.group({
    name: [''],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]],
  });

  setMode(mode: 'login' | 'register') {
    this.mode.set(mode);
    this.error.set('');
  }

  submit() {
    this.error.set('');
    const v = this.form.getRawValue();

    if (this.form.invalid || (this.mode() === 'register' && !v.name.trim())) {
      this.error.set('Please fill in all fields. The password needs at least 8 characters.');
      return;
    }

    this.busy.set(true);
    const request =
      this.mode() === 'login'
        ? this.auth.login({ email: v.email, password: v.password }, this.remember())
        : this.auth.register({ name: v.name, email: v.email, password: v.password });

    request.subscribe({
      next: () => {
        const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
        const role = this.auth.role();
        const homes = { admin: '/admin', staff: '/staff', customer: '/' };
        this.router.navigateByUrl(returnUrl || homes[role ?? 'customer']);
      },
      error: (err) => {
        this.error.set(errorMessage(err));
        this.busy.set(false);
      },
    });
  }
}