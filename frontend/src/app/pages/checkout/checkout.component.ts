import { Component, computed, inject, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { CartService, MAX_QUANTITY } from '../../core/cart.service';
import { MenuService } from '../../core/menu.service';
import { OrderService, CreateOrderBody } from '../../core/order.service';
import { PaymentMethod } from '../../core/models';
import { errorMessage } from '../../core/http-error';
import { environment } from '../../../environments/environment';
import { PointsService } from '../../core/points.service';

@Component({
  selector: 'app-checkout',
  host: { class: 'wide' },
  imports: [RouterLink, CurrencyPipe, DatePipe],
  template: `
    <div class="page">
        <h1>Review order</h1>

        @if (menuError()) {
          <p class="error" role="alert">{{ menuError() }}</p>
          <button type="button" class="secondary" (click)="loadMenu()">Try again</button>
        } @else if (cart.isEmpty()) {
          <p class="note">Your cart is empty.</p>
          <a routerLink="/" class="primary">Browse the menu</a>
        } @else {
          <div class="co-grid">
          <div class="co-main">
          <section class="lines" aria-label="Items">
            @for (line of cart.lines(); track line.id) {
              <div class="line" [class.bad]="isProblem(line.id)">
                <div class="line-info">
                  <strong>{{ line.name }}</strong>
                  @if (isProblem(line.id)) {
                    <span class="warn">No longer available. Remove it to continue.</span>
                  }
                </div>
                <div class="stepper">
                  <button type="button" [attr.aria-label]="'Remove one ' + line.name"
                          (click)="cart.setQuantity(line.id, line.quantity - 1)">−</button>
                  <span>{{ line.quantity }}</span>
                  <button type="button" [attr.aria-label]="'Add one ' + line.name"
                          [disabled]="line.quantity >= maxQuantity"
                          (click)="cart.setQuantity(line.id, line.quantity + 1)">+</button>
                </div>
                <span class="price">{{ line.price * line.quantity | currency: 'PHP' : 'symbol-narrow' : '1.0-2' }}</span>
              </div>
            }
          </section>
            @if (cart.rewards().length > 0) {
              <section class="lines" aria-label="Rewards">
                <h2 class="sub">Rewards</h2>
                @for (r of cart.rewards(); track r.id) {
                  <div class="line" [class.bad]="isRewardProblem(r.id)">
                    <div class="line-info">
                      <strong>{{ r.name }}</strong>
                      <span class="free">Free · {{ r.points_cost }} pts each</span>
                      @if (isRewardProblem(r.id)) {
                        <span class="warn">No longer available as a reward. Remove it to continue.</span>
                      }
                    </div>
                    <div class="stepper">
                      <button type="button" [attr.aria-label]="'Remove one ' + r.name"
                              (click)="cart.setRewardQuantity(r.id, r.quantity - 1)">−</button>
                      <span>{{ r.quantity }}</span>
                      <button type="button" [attr.aria-label]="'Add one ' + r.name"
                              [disabled]="r.quantity >= maxQuantity || pointsLeft() < r.points_cost"
                              (click)="cart.setRewardQuantity(r.id, r.quantity + 1)">+</button>
                    </div>
                    <span class="price">{{ r.points_cost * r.quantity }} pts</span>
                  </div>
                }
              </section>
            }

          <fieldset class="box">
            <legend>Pickup time</legend>
            <label class="radio">
              <input type="radio" name="pickup" [checked]="pickup() === 'asap'" (change)="setPickup('asap')" />
              As soon as possible
            </label>
            <label class="radio">
              <input type="radio" name="pickup" [checked]="pickup() === 'later'"
                  [disabled]="!onlineEnabled || freeOnly()" (change)="setPickup('later')" />
              Schedule for later
            </label>

            @if (pickup() === 'later') {
              <div class="when">
                <input type="date" [min]="today" [value]="date()" aria-label="Pickup date"
                       (change)="onDate($any($event.target).value)" />
                <select aria-label="Pickup time" [disabled]="slotsLoading() || slots().length === 0"
                        (change)="slot.set($any($event.target).value)">
                  <option value="" [selected]="slot() === ''">Choose a time</option>
                  @for (s of slots(); track s) {
                    <option [value]="s" [selected]="s === slot()">{{ s | date: 'h:mm a' }}</option>
                  }
                </select>
              </div>
              @if (slotsLoading()) {
                <span class="hint">Loading times...</span>
              } @else if (slotsError()) {
                <span class="hint error">{{ slotsError() }}</span>
              } @else if (date() && slots().length === 0) {
                <span class="hint">No pickup times available on this date.</span>
              }
            }

            @if (freeOnly()) {
              <span class="hint">Orders paid fully with points are collected at the counter as soon as possible.</span>
            }
            @if (!onlineEnabled) {
              <span class="hint">Scheduled orders need online payment, which is coming soon.</span>
            } @else {
              <span class="hint">Scheduled orders must be paid online.</span>
            }
          </fieldset>

          </div>
          <aside class="co-side">
          <section class="totals" aria-label="Totals">
            <div><span>Subtotal</span><span>{{ cart.subtotal() | currency: 'PHP' : 'symbol-narrow' : '1.0-2' }}</span></div>
            <div class="grand">
              @if (cart.pointsSpent() > 0) {
              <div class="pts"><span>Points used</span><span>{{ cart.pointsSpent() }} pts</span></div>
              <div class="pts"><span>Points left</span><span>{{ pointsLeft() }} pts</span></div>
              @if (!pointsOk()) {
                <span class="error">You don't have enough points for these rewards. Remove one to continue.</span>
              }
            }
              <span>Total</span><span>{{ cart.subtotal() | currency: 'PHP' : 'symbol-narrow' : '1.0-2' }}</span>
            </div>
            @if (pointsPreview() > 0) {
              <span class="reward">You will earn {{ pointsPreview() }} points once this order is paid.</span>
            }
          </section>

          @if (error()) {
            <p class="error" role="alert">{{ error() }}</p>
          }

          <footer class="actions">
            <button type="button" class="primary" [disabled]="!canOrder() || isScheduled()" (click)="place('counter')">
              {{ freeOnly() ? 'Place order · nothing to pay' : 'Pay at the counter' }}
            </button>
            <button type="button" class="secondary" [disabled]="!canOrder() || !onlineEnabled || freeOnly()" (click)="place('online')">
              Pay online
            </button>
            <span class="hint center">
              @if (onlineEnabled) {
                You'll be sent to HitPay's secure page to pay by card or e-wallet.
              } @else {
                Online payment is coming soon.
              }
            </span>
          </footer>
          </aside>
          </div>
        }
    </div>
  `,
  styles: `
    .page { padding: 16px; display: flex; flex-direction: column; gap: 16px; }
    h1 { margin: 0; font-size: 20px; }
    .note { text-align: center; color: var(--muted); margin: 24px 0 0; }
    .error { color: var(--danger); margin: 0; }
    .hint { font-size: 12px; color: var(--muted); }
    .hint.error { color: var(--danger); }
    .hint.center { text-align: center; }
    .lines { display: flex; flex-direction: column; gap: 8px; }
    .line { display: flex; align-items: center; gap: 12px; border-bottom: 1.5px solid var(--line); padding-bottom: 8px; }
    .line.bad { background: var(--danger-tint); }
    .line-info { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; font-size: 15px; }
    .warn { font-size: 12px; color: var(--danger); }
    .price { width: 72px; text-align: right; font-size: 15px; }
    .stepper { display: flex; align-items: center; border: 1.5px solid var(--line-strong); border-radius: 8px; }
    .stepper button { width: 44px; height: 44px; border: 0; background: var(--surface); font-size: 18px; cursor: pointer; border-radius: 8px; }
    .stepper button:disabled { color: var(--line); cursor: default; }
    .stepper span { min-width: 24px; text-align: center; font-weight: 600; }
    .box { margin: 0; padding: 12px; border: 1.5px solid var(--line-strong); border-radius: 8px; display: flex; flex-direction: column; gap: 8px; }
    legend { padding: 0 6px; font-weight: 600; font-size: 14px; }
    .radio { display: flex; align-items: center; gap: 10px; min-height: 44px; font-size: 15px; }
    .radio input { width: 20px; height: 20px; }
    .when { display: flex; gap: 8px; }
    .when input, .when select { flex: 1; min-width: 0; height: 44px; padding: 0 10px; border: 1.5px solid var(--line-strong);
                                border-radius: 8px; font-size: 14px; background: var(--surface); }
    .totals { display: flex; flex-direction: column; gap: 6px; font-size: 14px; }
    .totals > div { display: flex; justify-content: space-between; }
    .grand { font-size: 17px; font-weight: 700; border-top: 1.5px solid var(--line-strong); padding-top: 8px; }
    .reward { font-size: 13px; color: var(--success); font-weight: 600; }
    .actions { display: flex; flex-direction: column; gap: 8px; }
    .primary { min-height: 52px; border: 0; border-radius: 8px; background: var(--brand); color: var(--on-brand); font-weight: 600;
               font-size: 16px; cursor: pointer; display: inline-flex; align-items: center; justify-content: center;
               text-decoration: none; }
    .secondary { min-height: 48px; border: 1.5px solid var(--line-strong); border-radius: 8px; background: var(--surface); font-weight: 600;
                 font-size: 15px; cursor: pointer; }
    button:disabled { opacity: 0.5; cursor: default; }
        .page { padding: 24px; gap: 20px; }
    h1 { font-size: 28px; }

    .co-grid { display: grid; grid-template-columns: minmax(0, 1fr) 380px; gap: 24px; align-items: start; }
    .co-main { display: flex; flex-direction: column; gap: 16px; min-width: 0; }
    .co-side { position: sticky; top: 96px; display: flex; flex-direction: column; gap: 14px; padding: 20px;
               background: var(--surface); border: 1.5px solid var(--line); border-radius: 16px; }

    .line { padding: 12px 16px; background: var(--surface); border: 1.5px solid var(--line); border-radius: 16px; }
    .price { font-family: var(--font-head); font-weight: 700; }
    .stepper { border: 2px solid var(--ink); border-radius: 999px; }
    .stepper button { width: 38px; height: 38px; border-radius: 999px; background: none; }

    .box { padding: 16px; background: var(--surface); border: 1.5px solid var(--line); border-radius: 16px; }
    .when input, .when select { border: 2px solid var(--line); border-radius: 14px; }

    .grand { font-family: var(--font-head); border-top: 1.5px solid var(--line); }
    .reward { padding: 10px 14px; border-radius: 12px; background: var(--brand-tint); color: var(--brand-text); }

    .primary { border: 0; border-radius: 999px; background: var(--brand); color: var(--on-brand);
               font-family: var(--font-head); font-weight: 700; box-shadow: 0 4px 0 var(--ink); }
    .primary:hover:not(:disabled) { background: var(--brand-hover); }
    .primary:active:not(:disabled) { transform: translateY(3px); box-shadow: 0 1px 0 var(--ink); }
    .primary:disabled { box-shadow: none; }
    .secondary { border: 2px solid var(--ink); border-radius: 999px; font-family: var(--font-head); font-weight: 700; }

    .done { max-width: 520px; margin: 32px auto; padding: 36px 32px; align-items: center; text-align: center;
            background: var(--surface); border: 1.5px solid var(--line); border-radius: 20px; }

    .sub { margin: 0; font-size: 13px; text-transform: uppercase; letter-spacing: 0.06em; color: var(--brand-text); }
    .free { font-size: 12px; font-weight: 600; color: var(--brand-text); }
    .pts { font-size: 13px; color: var(--muted); }

    @media (max-width: 999px) {
      .co-grid { grid-template-columns: 1fr; }
      .co-side { position: static; }
      .page { padding: 16px; }
    }
  `,
})
export class CheckoutComponent {
  cart = inject(CartService);
  private menuService = inject(MenuService);
  private orderService = inject(OrderService);
  private router = inject(Router);

  readonly onlineEnabled = environment.onlinePaymentsEnabled;
  readonly maxQuantity = MAX_QUANTITY;
  readonly today = new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD local time

  menuLoaded = signal(false);
  menuError = signal('');
  availableIds = signal<Set<number>>(new Set());

  pickup = signal<'asap' | 'later'>('asap');
  date = signal('');
  slots = signal<string[]>([]);
  slot = signal('');
  slotsLoading = signal(false);
  slotsError = signal('');

  submitting = signal(false);
  error = signal('');

  isScheduled = computed(() => this.pickup() === 'later');

  problemIds = computed(() =>
    this.menuLoaded()
      ? new Set(this.cart.lines().filter((l) => !this.availableIds().has(l.id)).map((l) => l.id))
      : new Set<number>()
  );

  pointsPreview = computed(() =>
    this.cart.lines().reduce((sum, l) => sum + l.points_reward * l.quantity, 0)
  );

  canOrder = computed(
    () =>
      this.menuLoaded() &&
      !this.cart.isEmpty() &&
      this.problemIds().size === 0 &&
      this.rewardProblems().size === 0 &&
      this.pointsOk() &&
      !(this.freeOnly() && this.isScheduled()) &&
      (!this.isScheduled() || !!this.slot()) &&
      !this.submitting()
  );

  points = inject(PointsService);
  redeemableIds = signal<Set<number>>(new Set());

  freeOnly = computed(() => this.cart.lines().length === 0 && this.cart.rewards().length > 0);

  pointsLeft = computed(() => (this.points.balance() ?? 0) - this.cart.pointsSpent());
  pointsOk = computed(
    () => this.cart.pointsSpent() === 0 || (this.points.balance() !== null && this.pointsLeft() >= 0)
  );

  rewardProblems = computed(() =>
    this.menuLoaded()
      ? new Set(this.cart.rewards().filter((r) => !this.redeemableIds().has(r.id)).map((r) => r.id))
      : new Set<number>()
  );

  isRewardProblem(id: number): boolean {
    return this.rewardProblems().has(id);
  }

  constructor() {
    this.loadMenu();
    this.points.refresh();
  }

  isProblem(id: number): boolean {
    return this.problemIds().has(id);
  }

  loadMenu() {
    this.menuError.set('');
    this.menuService.getMenu().subscribe({
      next: (categories) => {
        const items = categories.flatMap((c) => c.items);
        this.cart.syncWithMenu(items);
        this.availableIds.set(new Set(items.filter((i) => i.is_available).map((i) => i.id)));
        this.redeemableIds.set(new Set(items.filter((i) => i.is_available && i.points_cost).map((i) => i.id)));
        this.menuLoaded.set(true);
      },
      error: (err) => this.menuError.set(errorMessage(err)),
    });
  }

  setPickup(mode: 'asap' | 'later') {
    this.pickup.set(mode);
    this.error.set('');
    if (mode === 'later' && !this.date()) {
      this.date.set(this.today);
      this.loadSlots();
    }
  }

  onDate(value: string) {
    this.date.set(value);
    this.loadSlots();
  }

  loadSlots() {
    const date = this.date();
    if (!date) return;
    this.slot.set('');
    this.slots.set([]);
    this.slotsError.set('');
    this.slotsLoading.set(true);
    this.orderService.pickupSlots(date).subscribe({
      next: (res) => {
        if (this.date() !== date) return;
        this.slots.set(res.slots);
        this.slotsLoading.set(false);
      },
      error: (err) => {
        this.slotsError.set(errorMessage(err));
        this.slotsLoading.set(false);
      },
    });
  }

  place(method: PaymentMethod) {
    if (!this.canOrder()) return;
    this.submitting.set(true);
    this.error.set('');

    const body: CreateOrderBody = {
      items: this.cart.lines().map((l) => ({ menu_item_id: l.id, quantity: l.quantity })),
      rewards: this.cart.rewards().map((r) => ({ menu_item_id: r.id, quantity: r.quantity })),
      payment_method: method,
      ...(this.isScheduled() ? { scheduled_for: this.slot() } : {}),
    };

    this.orderService.createOrder(body).subscribe({
      next: (res) => {
        this.cart.clear();
        this.points.refresh();

        if (method !== 'online') {
          this.submitting.set(false);
          this.router.navigate(['/orders', res.order.id]);
          return;
        }

        this.orderService.startPayment(res.order.id).subscribe({
          next: ({ checkout_url }) => {
            window.location.href = checkout_url;
          },
          error: () => {
            this.submitting.set(false);
            this.router.navigate(['/orders', res.order.id], { queryParams: { pay: 'failed' } });
          },
        });
      },
      error: (err) => {
        this.error.set(errorMessage(err));
        this.submitting.set(false);
      },
    });
  }
}