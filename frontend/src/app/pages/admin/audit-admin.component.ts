import { Component, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { AuditService } from '../../core/audit.service';
import { AuditLog } from '../../core/models';

type Scope = 'activity' | 'developer';

const VERBS: Record<string, string> = {
  'menu.create': 'added the dish',
  'menu.update': 'edited the dish',
  'menu.delete': 'deleted the dish',
  'category.create': 'added the category',
  'category.update': 'edited the category',
  'category.delete': 'deleted the category',
  'user.role': 'changed the role of',
  'user.points': 'adjusted the points of',
  'review.visibility': 'changed the visibility of',
  'order.fulfill': 'handed over',
  'order.cancel': 'cancelled',
  'order.paid': 'received payment for',
  'order.expire': 'expired',
};

@Component({
  selector: 'app-audit-admin',
  imports: [DatePipe],
  template: `
    <h1>Audit log</h1>
    <p class="muted">A record of who changed what. Only admins can see this page.</p>

    <div class="tabs">
      <button [class.on]="scope() === 'activity'" (click)="setScope('activity')">Activity</button>
      <button [class.on]="scope() === 'developer'" (click)="setScope('developer')">Developer log</button>
    </div>

    <div class="filters">
      <input type="search" placeholder="Search a name or item" [value]="q"
             (input)="onSearch($any($event.target).value)">
      <select (change)="onFilter('action', $any($event.target).value)">
        <option value="">All actions</option>
        @for (a of actions(); track a) {
          <option [value]="a" [selected]="a === action">{{ a }}</option>
        }
      </select>
      @if (scope() === 'developer') {
        <select (change)="onFilter('category', $any($event.target).value)">
          <option value="">All types</option>
          <option value="activity">activity</option>
          <option value="security">security</option>
          <option value="system">system</option>
        </select>
      }
      <label>From <input type="date" (change)="onFilter('from', $any($event.target).value)"></label>
      <label>To <input type="date" (change)="onFilter('to', $any($event.target).value)"></label>
    </div>

    @if (error()) { <p class="error">{{ error() }}</p> }

    @if (scope() === 'activity') {
      @for (l of logs(); track l.id) {
        <div class="row">
          <div class="when">{{ l.created_at | date: 'MMM d, h:mm a' }}</div>
          <div class="what">
            <b>{{ who(l) }}</b> {{ verb(l) }}
            @if (l.entity_label) { <b>{{ l.entity_label }}</b> }
            @if (chips(l).length) {
              <div class="chips">
                @for (c of chips(l); track c) { <span class="chip">{{ c }}</span> }
              </div>
            }
          </div>
        </div>
      }
    } @else {
      @for (l of logs(); track l.id) {
        <details class="dev">
          <summary>
            <span class="cat" [attr.data-cat]="l.category">{{ l.category }}</span>
            <code>{{ l.action }}</code>
            <span class="muted">{{ who(l) }}</span>
            @if (l.method) { <span class="req">{{ l.method }} {{ l.path }} {{ l.status }}</span> }
            <span class="when">{{ l.created_at | date: 'MMM d, HH:mm:ss' }}</span>
          </summary>
          <pre>{{ detail(l) }}</pre>
        </details>
      }
    }

    @if (!loading() && logs().length === 0 && !error()) {
      <p class="muted empty">Nothing recorded yet.</p>
    }
    @if (hasMore()) {
      <button class="btn btn-sm more" (click)="more()" [disabled]="loading()">
        {{ loading() ? 'Loading…' : 'Load more' }}
      </button>
    }
  `,
  styles: `
    :host { display: block; }
    .muted { color: color-mix(in srgb, var(--ink) 60%, transparent); }
    .tabs { display: flex; gap: 8px; margin: 16px 0; }
    .tabs button { border: 1px solid var(--line); background: #fff; border-radius: 999px; padding: 8px 16px; font: inherit; font-weight: 600; cursor: pointer; }
    .tabs button.on { background: var(--brand); border-color: var(--brand); color: var(--on-brand); }
    .filters { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; margin-bottom: 16px; }
    .filters input, .filters select { border: 1px solid var(--line); border-radius: 10px; padding: 8px 10px; font: inherit; background: #fff; }
    .filters label { display: flex; align-items: center; gap: 6px; font-size: 13px; }
    .row { display: grid; grid-template-columns: 130px 1fr; gap: 12px; padding: 12px 0; border-bottom: 1px solid var(--line); }
    .when { font-size: 13px; color: color-mix(in srgb, var(--ink) 60%, transparent); }
    .chips { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 6px; }
    .chip { background: var(--brand-tint); border-radius: 8px; padding: 2px 8px; font-size: 13px; }
    .dev { border-bottom: 1px solid var(--line); padding: 8px 0; }
    .dev summary { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; cursor: pointer; }
    .dev .when { margin-left: auto; }
    .cat { border-radius: 6px; padding: 1px 8px; font-size: 12px; font-weight: 700; background: var(--line); }
    .cat[data-cat='security'] { background: var(--brand-tint); }
    .cat[data-cat='system'] { background: #141414; color: #fff; }
    .req { font-size: 13px; font-family: monospace; }
    pre { background: #f6f6f6; border-radius: 10px; padding: 12px; overflow-x: auto; font-size: 12px; margin: 8px 0 0; }
    .error { color: #b3261e; }
    .empty { padding: 24px 0; }
    .more { margin: 16px auto; display: block; }
    @media (max-width: 600px) { .row { grid-template-columns: 1fr; gap: 2px; } }
  `,
})
export class AuditAdminComponent {
  private api = inject(AuditService);

  scope = signal<Scope>('activity');
  logs = signal<AuditLog[]>([]);
  actions = signal<string[]>([]);
  total = signal(0);
  page = signal(1);
  loading = signal(false);
  error = signal('');
  hasMore = computed(() => this.logs().length < this.total());

  q = '';
  action = '';
  category = '';
  from = '';
  to = '';
  private timer: any;

  constructor() {
    this.load(true);
  }

  setScope(s: Scope) {
    if (this.scope() === s) return;
    this.scope.set(s);
    this.action = '';
    this.category = '';
    this.load(true);
  }

  onSearch(value: string) {
    this.q = value;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.load(true), 300);
  }

  onFilter(field: 'action' | 'category' | 'from' | 'to', value: string) {
    this[field] = value;
    this.load(true);
  }

  more() {
    this.page.update((p) => p + 1);
    this.load(false);
  }

  private load(reset: boolean) {
    if (reset) this.page.set(1);
    this.loading.set(true);
    this.error.set('');
    this.api
      .list({
        scope: this.scope(), q: this.q, action: this.action, category: this.category,
        from: this.from, to: this.to, page: this.page(), limit: 50,
      })
      .subscribe({
        next: (res) => {
          this.logs.set(reset ? res.logs : [...this.logs(), ...res.logs]);
          this.total.set(res.total);
          this.actions.set(res.actions);
          this.loading.set(false);
        },
        error: (err) => {
          this.error.set(err?.error?.error || 'Could not load the log.');
          this.loading.set(false);
        },
      });
  }

  who(l: AuditLog) {
    return l.actor_name || (l.actor_id ? `User #${l.actor_id}` : 'System');
  }

  verb(l: AuditLog) {
    return VERBS[l.action] || l.action;
  }

  chips(l: AuditLog): string[] {
    const d = l.details;
    if (!d) return [];
    const show = (v: unknown) =>
      v === null || v === undefined || v === '' ? '—' : typeof v === 'object' ? JSON.stringify(v) : String(v);
    if (d.changes) {
      return Object.entries<any>(d.changes).map(([k, c]) => `${k}: ${show(c.from)} → ${show(c.to)}`);
    }
    if (d.body && typeof d.body === 'object') {
      return Object.entries(d.body).map(([k, v]) => `${k}: ${show(v)}`);
    }
    return [];
  }

  detail(l: AuditLog) {
    return JSON.stringify(
      {
        target: l.entity_type ? `${l.entity_type} ${l.entity_label ?? ''} (id ${l.entity_id ?? '-'})` : undefined,
        ip: l.ip, user_agent: l.user_agent, details: l.details,
      },
      null,
      2
    );
  }
}