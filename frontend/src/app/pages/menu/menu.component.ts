import { Component, computed, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MenuService } from '../../core/menu.service';
import { CartService, MAX_QUANTITY } from '../../core/cart.service';
import { Category } from '../../core/models';
import { errorMessage } from '../../core/http-error';
import { CartPanelComponent } from './cart-panel.component';

@Component({
  selector: 'app-menu',
  imports: [CurrencyPipe, RouterLink, CartPanelComponent],
  host: { class: 'wide' },
  template: `
    <div class="page">
      <section class="hero">
        <span class="eyebrow">Order ahead · Skip the wait</span>
        <h1>Satisfy every craving.</h1>
        <p>Pasta, wings, nachos, fries and rice meals, ready when you are.</p>
      </section>

      <div class="layout">
        <section class="browse">
          <input class="search" type="search" placeholder="Search the menu" aria-label="Search the menu"
                 [value]="search()" (input)="onSearch($event)" />

          <div class="chips">
            <button type="button" [class.active]="selectedCategory() === null" (click)="selectedCategory.set(null)">All</button>
            @for (c of chips(); track c.id) {
              <button type="button" [class.active]="selectedCategory() === c.id" (click)="selectedCategory.set(c.id)">
                {{ c.name }}
              </button>
            }
          </div>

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
                      <strong class="price">{{ item.price | currency: 'PHP' : 'symbol-narrow' : '1.0-2' }}</strong>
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
                    </div>
                  </div>
                </article>
              }
            </div>
          }
        </section>

        <app-cart-panel />
      </div>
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
  `,
})
export class MenuComponent {
  private menuService = inject(MenuService);
  cart = inject(CartService);
  maxQuantity = MAX_QUANTITY;

  categories = signal<Category[]>([]);
  loading = signal(true);
  error = signal('');
  selectedCategory = signal<number | null>(null);
  search = signal('');

  chips = computed(() => this.categories().filter((c) => c.items.length > 0));

  items = computed(() => {
    const q = this.search().trim().toLowerCase();
    const selected = this.selectedCategory();
    return this.categories()
      .filter((c) => selected === null || c.id === selected)
      .flatMap((c) => c.items)
      .filter(
        (i) => !q || i.name.toLowerCase().includes(q) || (i.description ?? '').toLowerCase().includes(q)
      );
  });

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
}