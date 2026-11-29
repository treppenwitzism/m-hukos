import { Component, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AdminService } from '../../core/admin.service';
import { AdminReview } from '../../core/models';
import { errorMessage } from '../../core/http-error';

type Filter = 'all' | 'visible' | 'hidden';

@Component({
  selector: 'app-admin-reviews',
  imports: [DatePipe, RouterLink],
  template: `
    <div class="page">
      <div class="head">
        <h1>Reviews</h1>
        <button type="button" class="secondary" [disabled]="loading()" (click)="load()">Refresh</button>
      </div>

      <div class="filters">
        <input type="search" class="search" placeholder="Search dish, customer or comment" aria-label="Search reviews"
               [value]="query()" (input)="query.set($any($event.target).value)" />
        <div class="chips">
          <button type="button" [class.active]="filter() === 'all'" (click)="filter.set('all')">All ({{ reviews().length }})</button>
          <button type="button" [class.active]="filter() === 'visible'" (click)="filter.set('visible')">Visible ({{ visibleCount() }})</button>
          <button type="button" [class.active]="filter() === 'hidden'" (click)="filter.set('hidden')">Hidden ({{ hiddenCount() }})</button>
        </div>
      </div>

      @if (message()) { <p class="ok" role="status">{{ message() }}</p> }
      @if (error()) { <p class="error" role="alert">{{ error() }}</p> }

      @if (loading() && reviews().length === 0) {
        <p class="empty">Loading reviews...</p>
      } @else {
        <div class="list">
          @for (r of filtered(); track r.id) {
            <article class="card" [class.off]="r.status === 'hidden'">
              <div class="top">
                <div class="title">
                  <strong>{{ r.item_name }}</strong>
                  <span class="stars" [attr.aria-label]="r.rating + ' out of 5 stars'">{{ stars(r.rating) }}</span>
                </div>
                <span class="state" [class.hidden]="r.status === 'hidden'">
                  {{ r.status === 'visible' ? 'Visible' : 'Hidden' }}
                </span>
              </div>
              <div class="meta">{{ r.author }} · {{ r.created_at | date: 'd MMM y, h:mm a' }}</div>
              @if (r.comment) {
                <p class="comment">{{ r.comment }}</p>
              } @else {
                <p class="comment none">No comment, rating only.</p>
              }
              <div class="actions">
                <a [routerLink]="['/item', r.menu_item_id]" target="_blank" class="viewlink">View dish</a>
                @if (r.status === 'visible') {
                  <button type="button" class="small danger" [disabled]="busyId() === r.id" (click)="setStatus(r, 'hidden')">Hide</button>
                } @else {
                  <button type="button" class="small" [disabled]="busyId() === r.id" (click)="setStatus(r, 'visible')">Show again</button>
                }
              </div>
            </article>
          } @empty {
            <p class="empty">No reviews match.</p>
          }
        </div>
        @if (reviews().length >= 100) {
          <p class="hint">Showing the latest 100 reviews.</p>
        }
      }
    </div>
  `,
  styles: `
    .page { display: flex; flex-direction: column; gap: 16px; max-width: 860px; }
    .head { display: flex; flex-wrap: wrap; gap: 12px; justify-content: space-between; align-items: center; }
    h1 { margin: 0; font-size: 24px; }
    .filters { display: flex; flex-wrap: wrap; gap: 12px 24px; align-items: center; }
    .search { flex: 1 1 260px; max-width: 360px; height: 44px; padding: 0 12px; border: 1.5px solid var(--line-strong);
              border-radius: 8px; font-size: 15px; }
    .chips { display: flex; gap: 8px; flex-wrap: wrap; }
    .chips button { min-height: 44px; padding: 0 16px; border: 1.5px solid var(--line-strong); border-radius: 999px;
                    background: var(--surface); font-size: 14px; cursor: pointer; }
    .chips button.active { background: var(--ink); border-color: var(--ink); color: #fff; font-weight: 600; }
    .ok { color: var(--success); margin: 0; font-size: 14px; }
    .error { color: var(--danger); margin: 0; font-size: 14px; }
    .empty { color: var(--muted); text-align: center; padding: 16px 0; margin: 0; font-size: 14px; }
    .hint { color: var(--muted); font-size: 12px; margin: 0; }
    .list { display: flex; flex-direction: column; gap: 12px; }
    .card { border: 1.5px solid var(--line); border-radius: 16px; background: var(--surface); padding: 14px; display: flex; flex-direction: column; gap: 8px; }
    .card.off { background: var(--bg-soft); border-color: var(--line-soft); }
    .top { display: flex; justify-content: space-between; align-items: center; gap: 12px; }
    .title { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 12px; }
    .stars { color: var(--star); letter-spacing: 1px; }
    .state { padding: 3px 10px; border: 1.5px solid var(--success); color: var(--success); border-radius: 999px; font-size: 12px; font-weight: 600; }
    .state.hidden { border-color: var(--line-soft); color: var(--muted); border-style: dashed; }
    .meta { font-size: 13px; color: var(--muted); }
    .comment { margin: 0; font-size: 14px; white-space: pre-wrap; }
    .comment.none { color: var(--muted); font-style: italic; }
    .actions { display: flex; justify-content: space-between; align-items: center; gap: 12px; }
    .viewlink { font-size: 13px; }
    .small { min-height: 44px; padding: 0 16px; border: 1.5px solid var(--line-strong); border-radius: 8px; background: var(--surface); font-size: 14px; cursor: pointer; }
    .danger { color: var(--danger); border-color: var(--danger); }
    .secondary { min-height: 44px; padding: 0 16px; border: 1.5px solid var(--line-strong); border-radius: 8px; background: var(--surface); font-size: 14px; cursor: pointer; }
    button:disabled { opacity: 0.5; cursor: default; }
  `,
})
export class AdminReviewsComponent {
  private admin = inject(AdminService);

  reviews = signal<AdminReview[]>([]);
  loading = signal(true);
  error = signal('');
  message = signal('');
  busyId = signal<number | null>(null);

  filter = signal<Filter>('all');
  query = signal('');

  visibleCount = computed(() => this.reviews().filter((r) => r.status === 'visible').length);
  hiddenCount = computed(() => this.reviews().filter((r) => r.status === 'hidden').length);

  filtered = computed(() => {
    const q = this.query().trim().toLowerCase();
    const f = this.filter();
    return this.reviews().filter((r) => {
      if (f !== 'all' && r.status !== f) return false;
      if (!q) return true;
      return (
        r.item_name.toLowerCase().includes(q) ||
        r.author.toLowerCase().includes(q) ||
        (r.comment ?? '').toLowerCase().includes(q)
      );
    });
  });

  constructor() {
    this.load();
  }

  stars(value: number): string {
    const n = Math.max(0, Math.min(5, Math.round(value)));
    return '★'.repeat(n) + '☆'.repeat(5 - n);
  }

  load() {
    this.loading.set(true);
    this.error.set('');
    this.admin.listReviews().subscribe({
      next: (reviews) => {
        this.reviews.set(reviews);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(errorMessage(err));
        this.loading.set(false);
      },
    });
  }

  setStatus(review: AdminReview, status: 'visible' | 'hidden') {
    this.message.set('');
    this.error.set('');
    this.busyId.set(review.id);
    this.admin.setReviewStatus(review.id, status).subscribe({
      next: (updated) => {
        this.reviews.update((list) =>
          list.map((r) => (r.id === review.id ? { ...r, status: updated.status } : r))
        );
        this.message.set(
          status === 'hidden'
            ? `Review by ${review.author} is hidden from customers.`
            : `Review by ${review.author} is visible again.`
        );
        this.busyId.set(null);
      },
      error: (err) => {
        this.error.set(errorMessage(err));
        this.busyId.set(null);
      },
    });
  }
}