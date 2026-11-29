import { Component, computed, inject, input } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { CartLine } from '../../core/cart.service';
import { CartService, MAX_QUANTITY } from '../../core/cart.service';
import { PointsService } from '../../core/points.service';

@Component({
  selector: 'app-cart-panel',
  host: { '[class.in-sheet]': 'sheet()' },
  imports: [CurrencyPipe, RouterLink],
  template: `
    <aside class="panel" aria-label="Your order">
      <div class="head">
        <h2>Your order</h2>
        @if (cart.count() > 0) {
          <span class="count">{{ cart.count() }} {{ cart.count() === 1 ? 'item' : 'items' }}</span>
        }
      </div>

      @if (cart.isEmpty()) {
        <div class="empty">
          <strong>Your cart is empty</strong>
          <span>Add a dish from the menu and it will show up here.</span>
        </div>
      } @else {
        <ul class="lines">
          @for (l of cart.lines(); track l.id) {
            <li>
              <div class="thumb">
                @if (l.image_url) {
                  <img [src]="l.image_url" [alt]="l.name" />
                }
              </div>
              <div class="body">
                <div class="top">
                  <a [routerLink]="['/item', l.id]" class="name">{{ l.name }}</a>
                  <button type="button" class="remove" [attr.aria-label]="'Remove ' + l.name"
                          (click)="cart.remove(l.id)">×</button>
                </div>
                <span class="unit">{{ l.price | currency: 'PHP' : 'symbol-narrow' : '1.0-2' }} each</span>
                <div class="bottom">
                  <div class="stepper">
                    <button type="button" [attr.aria-label]="'Remove one ' + l.name"
                            (click)="cart.setQuantity(l.id, l.quantity - 1)">−</button>
                    <span aria-live="polite">{{ l.quantity }}</span>
                    <button type="button" [attr.aria-label]="'Add one ' + l.name"
                            [disabled]="l.quantity >= maxQuantity"
                            (click)="cart.setQuantity(l.id, l.quantity + 1)">+</button>
                  </div>
                  <strong>{{ lineTotal(l) | currency: 'PHP' : 'symbol-narrow' : '1.0-2' }}</strong>
                </div>
              </div>
            </li>
          }
        </ul>

        @if (cart.rewards().length > 0) {
          <div class="rewards">
            <h3>Rewards</h3>
            <ul class="lines">
              @for (r of cart.rewards(); track r.id) {
                <li>
                  <div class="thumb">
                    @if (r.image_url) {
                      <img [src]="r.image_url" [alt]="r.name" />
                    }
                  </div>
                  <div class="body">
                    <div class="top">
                      <a [routerLink]="['/item', r.id]" class="name">{{ r.name }}</a>
                      <button type="button" class="remove" [attr.aria-label]="'Remove ' + r.name"
                              (click)="cart.removeReward(r.id)">×</button>
                    </div>
                    <span class="unit free">Free · {{ r.points_cost }} pts each</span>
                    <div class="bottom">
                      <div class="stepper">
                        <button type="button" [attr.aria-label]="'Remove one ' + r.name"
                                (click)="cart.setRewardQuantity(r.id, r.quantity - 1)">−</button>
                        <span aria-live="polite">{{ r.quantity }}</span>
                        <button type="button" [attr.aria-label]="'Add one ' + r.name"
                                [disabled]="r.quantity >= maxQuantity || remaining() < r.points_cost"
                                (click)="cart.setRewardQuantity(r.id, r.quantity + 1)">+</button>
                      </div>
                      <strong>{{ r.points_cost * r.quantity }} pts</strong>
                    </div>
                  </div>
                </li>
              }
            </ul>
          </div>
        }

        <div class="totals">
          <div class="row">
            <span>Subtotal</span>
            <strong>{{ cart.subtotal() | currency: 'PHP' : 'symbol-narrow' : '1.0-2' }}</strong>
          </div>
          @if (cart.pointsSpent() > 0) {
            <div class="row small"><span>Points used</span><strong>{{ cart.pointsSpent() }} pts</strong></div>
            <div class="row small"><span>Points left</span><strong>{{ remaining() }} pts</strong></div>
          @if (remaining() < 0) {
             <div class="warn">Not enough points. Remove a reward to continue.</div>
            }
          }
          @if (earn() > 0) {
            <div class="earn">
              @if (auth.isLoggedIn()) {
                You'll earn <strong>+{{ earn() }} pts</strong> once the order is paid.
              } @else {
                <a routerLink="/login" [queryParams]="{ returnUrl: '/' }">Log in</a> to earn
                <strong>+{{ earn() }} pts</strong> on this order.
              }
            </div>
          }
        </div>

        <p class="note">
          @if (cart.lines().length === 0) {
            Free order: collect it at the counter, nothing to pay.
          } @else {
            Pickup only. You choose how to pay at checkout.
          }
        </p>

        <a routerLink="/checkout" class="btn btn-primary go">Review order</a>
        <button type="button" class="clear" (click)="cart.clear()">Clear cart</button>
      }
    </aside>
  `,
  styles: `
    :host { display: block; position: sticky; top: 96px; align-self: start; }
    @media (max-width: 999px) { :host(:not(.in-sheet)) { display: none; } }
    :host(.in-sheet) { position: static; }
    :host(.in-sheet) .panel { border: 0; border-radius: 0; padding: 4px 20px 24px; }
    :host(.in-sheet) .lines { max-height: 40vh; }

    .panel { background: var(--surface); border: 1.5px solid var(--line); border-radius: var(--radius-card);
             padding: 20px; display: flex; flex-direction: column; gap: 14px; }
    .head { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; }
    .head h2 { margin: 0; font-size: 20px; }
    .count { font-size: 13px; color: var(--muted); font-weight: 600; }

    .empty { display: flex; flex-direction: column; gap: 4px; text-align: center; padding: 28px 12px;
             border: 2px dashed var(--line); border-radius: 14px; color: var(--muted); font-size: 14px; }
    .empty strong { color: var(--ink); font-family: var(--font-head); }

    .lines { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column;
             max-height: 46vh; overflow-y: auto; }
    .lines li { display: flex; gap: 12px; padding: 12px 0; border-bottom: 1px solid var(--line); }
    .lines li:first-child { padding-top: 0; }
    .thumb { width: 56px; height: 56px; flex: none; border-radius: 12px; overflow: hidden;
             background: repeating-linear-gradient(135deg, var(--brand-tint) 0 8px, var(--cream) 8px 16px); }
    .thumb img { width: 100%; height: 100%; object-fit: cover; display: block; }
    .body { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
    .top { display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; }
    .name { font-weight: 700; font-size: 14px; color: var(--ink); text-decoration: none; line-height: 1.3; }
    .name:hover { text-decoration: underline; }
    .remove { flex: none; width: 28px; height: 28px; border: 0; border-radius: 50%; background: none;
              font-size: 20px; line-height: 1; color: var(--muted); cursor: pointer; }
    .remove:hover { background: var(--bg-soft); color: var(--ink); }
    .unit { font-size: 12px; color: var(--muted); }
    .bottom { display: flex; align-items: center; justify-content: space-between; margin-top: 6px; }

    .stepper { display: inline-flex; align-items: center; border: 2px solid var(--ink); border-radius: 999px; }
    .stepper button { width: 34px; height: 34px; border: 0; border-radius: 999px; background: none;
                      font-size: 18px; cursor: pointer; color: var(--ink); }
    .stepper button:disabled { color: #B5B5AF; cursor: default; }
    .stepper span { min-width: 24px; text-align: center; font-weight: 700; font-size: 14px; }

    .totals { display: flex; flex-direction: column; gap: 10px; }
    .row { display: flex; align-items: baseline; justify-content: space-between; font-size: 15px; }
    .row strong { font-family: var(--font-head); font-size: 22px; }
    .earn { padding: 10px 14px; border-radius: 12px; background: var(--brand-tint); color: var(--brand-text);
            font-size: 13px; }
    .earn a { color: inherit; font-weight: 700; }

    .note { margin: 0; font-size: 13px; color: var(--muted); }
    .go { min-height: 52px; font-size: 15px; }
    .clear { align-self: center; background: none; border: 0; min-height: 36px; font: 600 13px var(--font-body);
             color: var(--muted); text-decoration: underline; cursor: pointer; }

    .rewards h3 { margin: 0 0 6px; font-size: 12px; text-transform: uppercase; letter-spacing: 0.06em; color: var(--brand-text); }
    .free { color: var(--brand-text); font-weight: 600; }
    .row.small { font-size: 13px; color: var(--muted); }
    .row.small strong { font-size: 15px; color: var(--ink); }
    .warn { padding: 10px 14px; border-radius: 12px; background: var(--danger-tint); color: var(--danger); font-size: 13px; }
  `,
})
export class CartPanelComponent {
  cart = inject(CartService);
  auth = inject(AuthService);
  maxQuantity = MAX_QUANTITY;
  sheet = input(false);
  points = inject(PointsService);
  remaining = computed(() => (this.points.balance() ?? 0) - this.cart.pointsSpent());

  earn = computed(() => this.cart.lines().reduce((n, l) => n + l.points_reward * l.quantity, 0));

  lineTotal(l: CartLine) {
    return (Math.round(l.price * 100) * l.quantity) / 100;
  }
}