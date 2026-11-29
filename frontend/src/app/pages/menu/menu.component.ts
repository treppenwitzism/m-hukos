import { Component, computed, inject, signal } from '@angular/core';
import { CurrencyPipe, NgTemplateOutlet } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MenuService } from '../../core/menu.service';
import { CartService, MAX_QUANTITY } from '../../core/cart.service';
import { errorMessage } from '../../core/http-error';
import { CartPanelComponent } from './cart-panel.component';
import { AuthService } from '../../core/auth.service';
import { PointsService } from '../../core/points.service';
import { Category, MenuItem } from '../../core/models';

@Component({
  selector: 'app-menu',
  imports: [CurrencyPipe, RouterLink, CartPanelComponent, NgTemplateOutlet],
  host: { class: 'wide', '(document:keydown.escape)': 'sheetOpen.set(false)' },
  template: `
    <div class="page">
      <ng-template #buy let-item>
        @if (item.is_available) {
          @if (cart.quantityOf(item.id) === 0) {
            <button type="button" class="btn btn-primary btn-sm" (click)="cart.add(item)">Add</button>
          } @else {
            <div class="stepper">
              <button type="button" [attr.aria-label]="'Remove one ' + item.name"
                      (click)="cart.setQuantity(item.id, cart.quantityOf(item.id) - 1)">−</button>
              <span aria-live="polite">{{ cart.quantityOf(item.id) }}</span>
              <button type="button" [attr.aria-label]="'Add one ' + item.name"
                      [disabled]="cart.quantityOf(item.id) >= maxQuantity"
                      (click)="cart.add(item)">+</button>
            </div>
          }
        } @else {
          <span class="soldout">Unavailable</span>
        }
      </ng-template>
      <ng-template #reward let-item>
        @if (item.points_cost && item.is_available) {
          @if (!auth.isLoggedIn()) {
            <a class="redeem" routerLink="/login" [queryParams]="{ returnUrl: '/' }">
              Log in to redeem · {{ item.points_cost }} pts
            </a>
          } @else if (cart.rewardQuantity(item.id) === 0) {
            <button type="button" class="redeem" [disabled]="!canAfford(item)" (click)="cart.addReward(item)">
              {{ canAfford(item) ? 'Redeem · ' + item.points_cost + ' pts' : 'Need ' + (item.points_cost - remaining()) + ' more pts' }}
            </button>
          } @else {
            <div class="redeem-step">
              <button type="button" [attr.aria-label]="'Remove one free ' + item.name"
                      (click)="cart.setRewardQuantity(item.id, cart.rewardQuantity(item.id) - 1)">−</button>
              <span>{{ cart.rewardQuantity(item.id) }} free · {{ item.points_cost * cart.rewardQuantity(item.id) }} pts</span>
              <button type="button" [attr.aria-label]="'Add one free ' + item.name"
                      [disabled]="!canAfford(item)" (click)="cart.addReward(item)">+</button>
            </div>
          }
        }
      </ng-template>
      <section class="hero">
        <span class="eyebrow">Order ahead · Skip the wait</span>
        <h1>Satisfy every craving.</h1>
        <p>Pasta, wings, nachos, fries and rice meals, ready when you are.</p>
      </section>

      <div class="layout">
        <section class="browse">
          @if (featured().length > 0 && !search().trim() && selectedCategory() === null && !rewardsOnly()) {
          <section class="featured" aria-label="Featured dishes">
              <h2 class="section-title"><span class="star">★</span> Featured</h2>
              <div class="featured-grid">
                @for (item of featured(); track item.id) {
                  <article class="promo">
                    <div class="promo-body">
                      <span class="tag">★ Featured</span>
                      <a class="promo-name" [routerLink]="['/item', item.id]">{{ item.name }}</a>
                      @if (item.description) {
                        <span class="promo-desc">{{ item.description }}</span>
                      }
                      <div class="promo-row">
                        <strong class="promo-price">{{ item.price | currency: 'PHP' : 'symbol-narrow' : '1.0-2' }}</strong>
                        <ng-container *ngTemplateOutlet="buy; context: { $implicit: item }" />
                      </div>
                    </div>
                    <a class="promo-photo" [routerLink]="['/item', item.id]" [attr.aria-label]="'View ' + item.name">
                      @if (item.image_url) {
                        <img [src]="item.image_url" [alt]="item.name" />
                      } @else {
                        <span>No photo yet</span>
                      }
                    </a>
                  </article>
                }
              </div>
            </section>
          }
          <input class="search" type="search" placeholder="Search the menu" aria-label="Search the menu"
                 [value]="search()" (input)="onSearch($event)" />

          <div class="chips">
            <button type="button" [class.active]="selectedCategory() === null && !rewardsOnly()" (click)="pickCategory(null)">All</button>
            @if (hasRewards()) {
              <button type="button" class="rewards-chip" [class.active]="rewardsOnly()" (click)="showRewards()">★ Rewards</button>
            }
            @for (c of chips(); track c.id) {
              <button type="button" [class.active]="selectedCategory() === c.id" (click)="pickCategory(c.id)">
                {{ c.name }}
              </button>
            }
          </div>

          @if (rewardsOnly()) {
            <div class="reward-banner">
              @if (auth.isLoggedIn()) {
                You have <strong>{{ points.balance() ?? 0 }} pts</strong>
                @if (cart.pointsSpent() > 0) {
                  · {{ remaining() }} left after the rewards in your cart
                }
              } @else {
                <a routerLink="/login" [queryParams]="{ returnUrl: '/' }">Log in</a> to see your points and claim rewards.
              }
            </div>
          }

          @if (loading()) {
            <p class="note">Loading the menu...</p>
          } @else if (error()) {
            <p class="note error" role="alert">{{ error() }}</p>
            <button type="button" class="btn btn-sm retry" (click)="load()">Try again</button>
          } @else if (items().length === 0) {
            <p class="note">No dishes match your search.</p>
          } @else {
            <div class="grid">
              @for (item of items(); track item.id) {
                <article class="dish" [class.off]="!item.is_available">
                  <a class="photo" [routerLink]="['/item', item.id]" [attr.aria-label]="'View ' + item.name">
                    @if (item.image_url) {
                      <img [src]="item.image_url" [alt]="item.name" />
                    } @else {
                      <span>No photo yet</span>
                    }
                    @if (item.points_reward > 0) {
                      <span class="reward">+{{ item.points_reward }} pts</span>
                    }
                  </a>
                  <div class="info">
                    <a class="name" [routerLink]="['/item', item.id]">{{ item.name }}</a>
                    @if (item.description) {
                      <span class="desc">{{ item.description }}</span>
                    }
                    @if (item.review_count) {
                      <span class="meta">★ {{ item.avg_rating }} ({{ item.review_count }})</span>
                    }
                    <div class="row">
                      <div class="row">
                      <strong class="price">{{ item.price | currency: 'PHP' : 'symbol-narrow' : '1.0-2' }}</strong>
                      <ng-container *ngTemplateOutlet="buy; context: { $implicit: item }" />
                      </div>
                    </div>
                    <ng-container *ngTemplateOutlet="reward; context: { $implicit: item }" />
                  </div>
                </article>
              }
            </div>
          }
        </section>

        <app-cart-panel />
      </div>

      @if (cart.count() > 0) {
        <button type="button" class="cartbar" (click)="sheetOpen.set(true)">
          <span class="cb-count">{{ cart.count() }}</span>
          <span class="cb-label">View cart</span>
          <strong>{{ cart.subtotal() | currency: 'PHP' : 'symbol-narrow' : '1.0-2' }}</strong>
        </button>
      }

      @if (sheetOpen()) {
        <div class="sheet-wrap">
          <div class="backdrop" (click)="sheetOpen.set(false)"></div>
          <div class="sheet" role="dialog" aria-modal="true" aria-label="Your order" (click)="onSheetClick($event)">
            <div class="sheet-bar">
              <span class="grab" aria-hidden="true"></span>
              <button type="button" class="close" (click)="sheetOpen.set(false)">Close</button>
            </div>
            <app-cart-panel [sheet]="true" />
          </div>
        </div>
      }
    </div>
  `,
  styles: `
    .page { padding: 24px; display: flex; flex-direction: column; gap: 24px; box-sizing: border-box; }

    .hero { background: var(--ink); color: #fff; border-radius: 20px; border-left: 10px solid var(--brand);
            padding: 32px 36px; }
    .eyebrow { display: inline-block; font-size: 12px; font-weight: 700; letter-spacing: 0.08em;
               text-transform: uppercase; color: #FFB985; }
    .hero h1 { margin: 8px 0 6px; font-size: 38px; line-height: 1.1; color: #fff; }
    .hero p { margin: 0; color: #CFCFC9; font-size: 16px; }

    .layout { display: grid; grid-template-columns: minmax(0, 1fr) 360px; gap: 24px; align-items: start; }
    .browse { display: flex; flex-direction: column; gap: 16px; min-width: 0; }

    .search { height: 50px; padding: 0 18px; border: 2px solid var(--line); border-radius: var(--radius-input);
              background: var(--surface); font: 400 15px var(--font-body); color: var(--ink); }
    .search:focus-visible { outline: none; border-color: var(--ink); box-shadow: 0 0 0 3px var(--brand-tint); }

    .chips { display: flex; gap: 8px; overflow-x: auto; padding: 2px 2px 4px; }
    .chips button { flex: none; min-height: 42px; padding: 0 20px; border: 2px solid var(--line); border-radius: 999px;
                    background: var(--surface); font: 700 13px var(--font-head); color: var(--ink); cursor: pointer; }
    .chips button:hover { border-color: var(--ink); }
    .chips button.active { background: var(--ink); border-color: var(--ink); color: #fff; }

    .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)); gap: 16px; }
    .dish { display: flex; flex-direction: column; background: var(--surface); border: 1.5px solid var(--line);
            border-radius: var(--radius-card); overflow: hidden; }
    .photo { position: relative; aspect-ratio: 4 / 3; display: flex; align-items: center; justify-content: center;
             background: repeating-linear-gradient(135deg, var(--brand-tint) 0 14px, var(--cream) 14px 28px);
             color: var(--brand-text); font-size: 12px; font-weight: 600; text-decoration: none; }
    .photo img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
    .reward { position: absolute; top: 10px; left: 10px; padding: 4px 10px; border-radius: 999px;
              background: var(--ink); color: #fff; font-size: 12px; font-weight: 700; }

    .info { flex: 1; display: flex; flex-direction: column; gap: 4px; padding: 14px 16px 16px; }
    .name { font-family: var(--font-head); font-weight: 700; font-size: 16px; color: var(--ink); text-decoration: none; }
    .name:hover { text-decoration: underline; }
    .desc { font-size: 13px; color: var(--muted); line-height: 1.45; display: -webkit-box;
            -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
    .meta { font-size: 12px; color: var(--star); font-weight: 600; }
    .row { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: auto; padding-top: 10px; }
    .price { font-family: var(--font-head); font-weight: 800; font-size: 18px; }
    .soldout { font-size: 13px; font-weight: 600; color: var(--muted); padding: 8px 14px; border: 2px dashed var(--line);
               border-radius: 999px; }
    .dish.off .photo { filter: grayscale(1); opacity: 0.7; }
    .dish.off .name, .dish.off .price { color: var(--muted); }

    .stepper { display: inline-flex; align-items: center; border: 2px solid var(--ink); border-radius: 999px; }
    .stepper button { width: 38px; height: 38px; border: 0; border-radius: 999px; background: none;
                      font-size: 20px; cursor: pointer; color: var(--ink); }
    .stepper button:disabled { color: #B5B5AF; cursor: default; }
    .stepper span { min-width: 28px; text-align: center; font-weight: 700; }

    .note { text-align: center; color: var(--muted); margin: 24px 0 0; }
    .error { color: var(--danger); }
    .retry { align-self: center; }

    @media (max-width: 999px) {
      .layout { grid-template-columns: 1fr; }
      .page { padding: 12px 16px; gap: 16px; }
      .hero { padding: 20px 22px; border-left-width: 8px; }
      .hero h1 { font-size: 26px; }
      .hero p { font-size: 14px; }
    }

    .cartbar, .sheet-wrap { display: none; }

    @media (max-width: 999px) {
      .page { padding-bottom: 120px; }

      .cartbar { position: fixed; z-index: 20; left: 16px; right: 16px; bottom: 16px; display: flex; align-items: center;
                 gap: 12px; min-height: 56px; padding: 0 20px 0 14px; border: 0; border-radius: 999px;
                 background: var(--brand); color: var(--on-brand); box-shadow: 0 4px 0 var(--ink);
                 font-family: var(--font-head); font-size: 15px; cursor: pointer; }
      .cartbar:active { transform: translateY(3px); box-shadow: 0 1px 0 var(--ink); }
      .cb-count { min-width: 30px; height: 30px; display: inline-flex; align-items: center; justify-content: center;
                  border-radius: 999px; background: var(--ink); color: #fff; font-size: 13px; font-weight: 700; }
      .cb-label { flex: 1; text-align: left; font-weight: 700; }

      .sheet-wrap { position: fixed; inset: 0; z-index: 40; display: block; }
      .backdrop { position: absolute; inset: 0; background: rgba(0, 0, 0, 0.5); }
      .sheet { position: absolute; left: 0; right: 0; bottom: 0; max-height: 88dvh; overflow-y: auto;
               overscroll-behavior: contain; background: var(--surface); border-radius: 20px 20px 0 0; }
      .sheet-bar { position: sticky; top: 0; z-index: 1; display: flex; justify-content: flex-end; align-items: center;
                   min-height: 56px; padding: 0 12px; background: var(--surface); }
      .grab { position: absolute; left: 50%; top: 8px; width: 44px; height: 5px; margin-left: -22px;
              border-radius: 999px; background: var(--line); }
      .close { min-height: 44px; padding: 0 12px; border: 0; background: none; font: 700 14px var(--font-body);
               color: var(--muted); cursor: pointer; }
    }

    .featured { display: flex; flex-direction: column; gap: 12px; }
    .section-title { margin: 0; font-size: 18px; display: flex; align-items: center; gap: 8px; }
    .section-title .star { color: var(--brand); }
    .featured-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 16px; }

    .promo { display: flex; min-height: 190px; overflow: hidden; border-radius: 20px; border: 2px solid var(--ink);
             background: var(--brand); color: var(--on-brand); box-shadow: 0 5px 0 var(--ink); }
    .promo-body { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 6px; padding: 18px 16px 16px 20px; }
    .tag { align-self: flex-start; padding: 4px 10px; border-radius: 999px; background: var(--ink); color: #fff;
           font-size: 11px; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; }
    .promo-name { font-family: var(--font-head); font-weight: 800; font-size: 20px; line-height: 1.15;
                  color: var(--on-brand); text-decoration: none; }
    .promo-desc { font-size: 13px; line-height: 1.4; color: rgba(20, 20, 20, 0.8); display: -webkit-box;
                  -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
    .promo-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: auto; padding-top: 8px; }
    .promo-price { font-family: var(--font-head); font-weight: 800; font-size: 22px; }
    .promo-photo { position: relative; flex: 0 0 42%; display: flex; align-items: center; justify-content: center;
                   background: repeating-linear-gradient(135deg, var(--cream) 0 14px, var(--brand-tint) 14px 28px);
                   color: var(--brand-text); font-size: 12px; font-weight: 600; text-decoration: none; }
    .promo-photo img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
    .promo .btn-primary { background: var(--ink); color: #fff; box-shadow: 0 4px 0 rgba(0, 0, 0, 0.35); }
    .promo .btn-primary:hover { background: #000; }
    .promo .stepper { background: #fff; }

    .chips button.rewards-chip:not(.active) { border-color: var(--brand); background: var(--brand-tint); color: var(--brand-text); }
    .reward-banner { padding: 12px 16px; border-radius: 14px; background: var(--brand-tint); color: var(--brand-text); font-size: 14px; }
    .reward-banner a { color: inherit; font-weight: 700; }

    .redeem { display: flex; align-items: center; justify-content: center; min-height: 40px; padding: 0 14px;
              border: 2px dashed var(--brand); border-radius: 999px; background: var(--brand-tint); color: var(--brand-text);
              font: 700 13px var(--font-head); text-decoration: none; cursor: pointer; }
    .redeem:disabled { border-color: var(--line); background: var(--bg-soft); color: var(--muted); cursor: default; }
    .redeem-step { display: flex; align-items: center; justify-content: space-between; gap: 8px; border: 2px solid var(--brand);
                   border-radius: 999px; background: var(--brand-tint); color: var(--brand-text); font: 700 13px var(--font-head); }
    .redeem-step button { width: 38px; height: 38px; border: 0; border-radius: 999px; background: none; color: inherit;
                          font-size: 20px; cursor: pointer; }
    .redeem-step button:disabled { opacity: 0.4; cursor: default; }
    .info > .redeem, .info > .redeem-step { margin-top: 8px; }

    @media (max-width: 900px) {
      .cartbar { bottom: calc(76px + env(safe-area-inset-bottom)); }
    }

    @media (max-width: 600px) {
      .grid { grid-template-columns: 1fr; gap: 12px; }
      .dish { flex-direction: row; }
      .photo { width: 112px; min-height: 112px; aspect-ratio: auto; flex: none; }
      .reward { top: 6px; left: 6px; padding: 3px 8px; font-size: 11px; }
      .info { padding: 12px; }
      .promo { min-height: 160px; }
      .promo-photo { flex-basis: 34%; }
      .promo-name { font-size: 17px; }
    }
  `,
})

export class MenuComponent {
  private menuService = inject(MenuService);
  cart = inject(CartService);
  maxQuantity = MAX_QUANTITY;
  sheetOpen = signal(false);

  categories = signal<Category[]>([]);
  loading = signal(true);
  error = signal('');
  selectedCategory = signal<number | null>(null);
  search = signal('');

  chips = computed(() => this.categories().filter((c) => c.items.length > 0));
  featured = computed(() =>
    this.categories().flatMap((c) => c.items).filter((i) => i.is_promoted && i.is_available)
  );

  items = computed(() => {
    const q = this.search().trim().toLowerCase();
    const selected = this.selectedCategory();
    return this.categories()
      .filter((c) => selected === null || c.id === selected)
      .flatMap((c) => c.items)
      .filter((i) => !this.rewardsOnly() || (i.points_cost && i.is_available))
      .filter(
        (i) => !q || i.name.toLowerCase().includes(q) || (i.description ?? '').toLowerCase().includes(q)
      );
  });

  private route = inject(ActivatedRoute);
  auth = inject(AuthService);
  points = inject(PointsService);

  rewardsOnly = signal(this.route.snapshot.queryParamMap.get('view') === 'rewards');

  remaining = computed(() => (this.points.balance() ?? 0) - this.cart.pointsSpent());

  hasRewards = computed(() =>
    this.categories().some((c) => c.items.some((i) => i.points_cost && i.is_available))
  );

  constructor() {
    this.load();
  }

  load() {
    this.loading.set(true);
    this.error.set('');
    this.menuService.getMenu().subscribe({
      next: (categories) => {
        this.categories.set(categories);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(errorMessage(err));
        this.loading.set(false);
      },
    });
  }

  onSearch(event: Event) {
    this.search.set((event.target as HTMLInputElement).value);
  }

  canAfford(item: MenuItem): boolean {
    return (
      !!item.points_cost &&
      this.remaining() >= item.points_cost &&
      this.cart.rewardQuantity(item.id) < this.maxQuantity
    );
  }

  showRewards() {
    this.rewardsOnly.set(true);
    this.selectedCategory.set(null);
  }

  pickCategory(id: number | null) {
    this.rewardsOnly.set(false);
    this.selectedCategory.set(id);
  }

  onSheetClick(event: Event) {
    if ((event.target as HTMLElement).closest('a')) this.sheetOpen.set(false);
  }

}