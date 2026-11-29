import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { AdminService } from '../../core/admin.service';
import { AuthService } from '../../core/auth.service';
import { AdminUser, PointsEntry, Role } from '../../core/models';
import { errorMessage } from '../../core/http-error';

const ROLE_NAMES: Record<Role, string> = { customer: 'Customer', staff: 'Staff', admin: 'Admin' };

@Component({
  selector: 'app-admin-users',
  imports: [DatePipe],
  template: `
    <div class="page">
      <div class="head">
        <h1>Users and points</h1>
      </div>

      <div class="filters">
        <input type="search" class="search" placeholder="Search by name or email" aria-label="Search users"
               [value]="q()" (input)="onSearch($any($event.target).value)" />
        <div class="chips">
          <button type="button" [class.active]="roleFilter() === null" (click)="setRoleFilter(null)">All</button>
          @for (r of roles; track r) {
            <button type="button" [class.active]="roleFilter() === r" (click)="setRoleFilter(r)">
              {{ roleName(r) }}s
            </button>
          }
        </div>
      </div>

      @if (error()) {
        <p class="error" role="alert">{{ error() }}</p>
      }

      <div class="cols">
        <section class="table-wrap" aria-label="Users">
          @if (loading() && users().length === 0) {
            <p class="empty">Loading users...</p>
          } @else {
            <div class="scroll">
              <table>
                <thead>
                  <tr><th>Name</th><th>Email</th><th>Role</th><th class="right">Points</th><th>Joined</th></tr>
                </thead>
                <tbody>
                  @for (u of users(); track u.id) {
                    <tr [class.selected]="u.id === selected()?.id" (click)="select(u)">
                      <td><strong>{{ u.name }}</strong></td>
                      <td>{{ u.email }}</td>
                      <td><span class="role" [class.staff]="u.role !== 'customer'">{{ roleName(u.role) }}</span></td>
                      <td class="right">{{ u.points_balance }}</td>
                      <td>{{ u.created_at | date: 'd MMM y' }}</td>
                    </tr>
                  } @empty {
                    <tr><td colspan="5" class="empty">No users match.</td></tr>
                  }
                </tbody>
              </table>
            </div>
            @if (users().length >= 100) {
              <p class="hint">Showing the first 100 users. Use the search to narrow it down.</p>
            }
          }
        </section>

        @if (selected(); as u) {
          <section class="panel" aria-label="User details">
            <div class="panel-head">
              <div>
                <strong class="big">{{ u.name }}</strong>
                <div class="sub">{{ u.email }}</div>
              </div>
              <button type="button" class="secondary" (click)="close()">Close</button>
            </div>

            @if (message()) { <p class="ok" role="status">{{ message() }}</p> }
            @if (panelError()) { <p class="error" role="alert">{{ panelError() }}</p> }

            <label class="field">
              Role
              <select [disabled]="isSelf() || busy()" (change)="changeRole($any($event.target))">
                @for (r of roles; track r) {
                  <option [value]="r" [selected]="r === u.role">{{ roleName(r) }}</option>
                }
              </select>
              @if (isSelf()) {
                <span class="hint">You cannot change your own role.</span>
              }
            </label>

            <div class="balance">
              <span>Points balance</span>
              <strong>{{ u.points_balance }}</strong>
            </div>

            <form class="adjust" (submit)="$event.preventDefault(); adjust()">
              <strong>Adjust points</strong>
              <div class="adjust-row">
                <input type="number" step="1" placeholder="+50 or -20" aria-label="Amount"
                       [value]="amount()" (input)="amount.set($any($event.target).value)" />
                <input type="text" placeholder="Reason (shown to the customer)" aria-label="Reason" maxlength="150"
                       [value]="reason()" (input)="reason.set($any($event.target).value)" />
              </div>
              <button type="submit" class="primary" [disabled]="busy()">Apply</button>
            </form>

            <div class="history">
              <strong>History</strong>
              @for (h of history(); track h.id) {
                <div class="entry">
                  <div class="entry-text">
                    <span>{{ h.reason }}</span>
                    <span class="date">{{ h.created_at | date: 'EEE d MMM y' }}</span>
                  </div>
                  <strong [class.gain]="h.amount > 0">{{ signed(h.amount) }}</strong>
                </div>
              } @empty {
                <p class="hint">No points activity yet.</p>
              }
            </div>
          </section>
        }
      </div>
    </div>
  `,
  styles: `
    .page { display: flex; flex-direction: column; gap: 16px; }
    h1 { margin: 0; font-size: 24px; }
    .filters { display: flex; flex-wrap: wrap; gap: 12px 24px; align-items: center; }
    .search { flex: 1 1 260px; max-width: 360px; height: 44px; padding: 0 12px; border: 1.5px solid var(--line-strong);
              border-radius: 8px; font-size: 15px; }
    .chips { display: flex; gap: 8px; flex-wrap: wrap; }
    .chips button { min-height: 44px; padding: 0 16px; border: 1.5px solid var(--line-strong); border-radius: 999px;
                    background: var(--surface); font-size: 14px; cursor: pointer; }
    .chips button.active { background: var(--ink); border-color: var(--ink); color: #fff; font-weight: 600; }
    .error { color: var(--danger); margin: 0; font-size: 14px; }
    .ok { color: var(--success); margin: 0; font-size: 14px; }
    .cols { display: flex; flex-wrap: wrap; gap: 24px; align-items: flex-start; }
    .table-wrap { flex: 2 1 520px; min-width: 0; border: 1.5px solid var(--line); border-radius: 16px; background: var(--surface); padding: 8px 16px; }
    .scroll { overflow-x: auto; }
    table { width: 100%; border-collapse: collapse; font-size: 14px; }
    th { text-align: left; color: var(--muted); font-size: 13px; padding: 8px; border-bottom: 1.5px solid var(--line-strong); font-weight: 600; white-space: nowrap; }
    td { padding: 10px 8px; border-bottom: 1.5px solid var(--line); white-space: nowrap; }
    tbody tr { cursor: pointer; }
    tbody tr:hover { background: var(--bg-soft); }
    tr.selected { background: var(--brand-tint); }
    tr:last-child td { border-bottom: 0; }
    .right { text-align: right; }
    .role { padding: 3px 10px; border: 1.5px solid var(--line-soft); border-radius: 999px; font-size: 12px; color: var(--muted); }
    .role.staff { border-color: var(--brand-text); color: var(--brand-text); font-weight: 600; }
    .empty { color: var(--muted); text-align: center; padding: 16px 0; margin: 0; font-size: 14px; }
    .hint { color: var(--muted); font-size: 12px; margin: 0; }
    .panel { flex: 1 1 320px; min-width: 0; border: 1.5px solid var(--line); border-radius: 16px; background: var(--surface); padding: 16px;
             display: flex; flex-direction: column; gap: 14px; }
    .panel-head { display: flex; justify-content: space-between; gap: 12px; align-items: flex-start; }
    .big { font-size: 18px; }
    .sub { font-size: 13px; color: var(--muted); }
    .field { display: flex; flex-direction: column; gap: 4px; font-size: 13px; color: var(--muted); }
    .field select { height: 44px; padding: 0 12px; border: 1.5px solid var(--line-strong); border-radius: 8px; font-size: 15px;
                    background: var(--surface); color: var(--ink); }
    .balance { display: flex; justify-content: space-between; align-items: baseline; border: 1.5px solid var(--line);
               border-radius: 8px; padding: 10px 12px; font-size: 14px; }
    .balance strong { font-size: 24px; }
    .adjust { display: flex; flex-direction: column; gap: 8px; }
    .adjust-row { display: flex; gap: 8px; }
    .adjust-row input { height: 44px; padding: 0 12px; border: 1.5px solid var(--line-strong); border-radius: 8px; font-size: 14px; min-width: 0; }
    .adjust-row input:first-child { width: 110px; flex: none; }
    .adjust-row input:last-child { flex: 1; }
    .history { display: flex; flex-direction: column; gap: 8px; font-size: 15px; }
    .entry { display: flex; justify-content: space-between; align-items: center; gap: 12px;
             border-bottom: 1.5px solid var(--line); padding-bottom: 8px; }
    .entry-text { display: flex; flex-direction: column; font-size: 14px; }
    .date { font-size: 12px; color: var(--muted); }
    .gain { color: var(--success); }
    .primary { min-height: 44px; border: 0; border-radius: 8px; background: var(--brand); color: var(--on-brand); font-weight: 600; font-size: 14px; cursor: pointer; }
    .secondary { min-height: 40px; padding: 0 14px; border: 1.5px solid var(--line-strong); border-radius: 8px; background: var(--surface); font-size: 13px; cursor: pointer; }
    button:disabled { opacity: 0.5; cursor: default; }
  `,
})
export class AdminUsersComponent {
  private admin = inject(AdminService);
  private auth = inject(AuthService);
  private destroyRef = inject(DestroyRef);

  readonly roles: Role[] = ['customer', 'staff', 'admin'];

  q = signal('');
  roleFilter = signal<Role | null>(null);
  users = signal<AdminUser[]>([]);
  loading = signal(true);
  error = signal('');

  selected = signal<AdminUser | null>(null);
  history = signal<PointsEntry[]>([]);
  busy = signal(false);
  message = signal('');
  panelError = signal('');

  amount = signal('');
  reason = signal('');

  isSelf = computed(() => this.selected()?.id === this.auth.user()?.id);

  private searchTimer: number | undefined;

  constructor() {
    this.load();
    this.destroyRef.onDestroy(() => clearTimeout(this.searchTimer));
  }

  roleName(role: Role): string {
    return ROLE_NAMES[role];
  }

  signed(amount: number): string {
    return amount > 0 ? `+${amount}` : `−${Math.abs(amount)}`;
  }

  load() {
    this.loading.set(true);
    this.error.set('');
    this.admin.listUsers({ q: this.q(), role: this.roleFilter() }).subscribe({
      next: (users) => {
        this.users.set(users);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(errorMessage(err));
        this.loading.set(false);
      },
    });
  }

  onSearch(value: string) {
    this.q.set(value);
    clearTimeout(this.searchTimer);
    this.searchTimer = window.setTimeout(() => this.load(), 300);
  }

  setRoleFilter(role: Role | null) {
    this.roleFilter.set(role);
    this.load();
  }

  select(user: AdminUser) {
    this.selected.set(user);
    this.message.set('');
    this.panelError.set('');
    this.amount.set('');
    this.reason.set('');
    this.history.set([]);
    this.loadHistory(user.id);
  }

  close() {
    this.selected.set(null);
  }

  private loadHistory(id: number) {
    this.admin.userPoints(id).subscribe({
      next: (res) => {
        if (this.selected()?.id === id) this.history.set(res.history);
      },
      error: (err) => this.panelError.set(errorMessage(err)),
    });
  }

  private update(updated: Partial<AdminUser> & { id: number }) {
    this.selected.update((s) => (s && s.id === updated.id ? { ...s, ...updated } : s));
    this.users.update((list) => list.map((u) => (u.id === updated.id ? { ...u, ...updated } : u)));
  }

  changeRole(select: HTMLSelectElement) {
    const user = this.selected();
    if (!user) return;
    const role = select.value as Role;
    if (role === user.role) return;

    if (!confirm(`Change ${user.name}'s role from ${this.roleName(user.role)} to ${this.roleName(role)}?`)) {
      select.value = user.role;
      return;
    }

    this.message.set('');
    this.panelError.set('');
    this.busy.set(true);
    this.admin.setRole(user.id, role).subscribe({
      next: (updated) => {
        this.update({ id: user.id, role: updated.role });
        this.message.set(`${user.name} is now ${this.roleName(updated.role)}.`);
        this.busy.set(false);
      },
      error: (err) => {
        select.value = user.role;
        this.panelError.set(errorMessage(err));
        this.busy.set(false);
      },
    });
  }

  adjust() {
    const user = this.selected();
    if (!user) return;

    const amount = Number(this.amount());
    const reason = this.reason().trim();
    this.message.set('');
    this.panelError.set('');

    if (this.amount().trim() === '' || !Number.isInteger(amount) || amount === 0) {
      this.panelError.set('Enter a whole number other than 0, like 50 or -20.');
      return;
    }
    if (!reason) {
      this.panelError.set('Please write a reason. The customer sees it in their history.');
      return;
    }

    this.busy.set(true);
    this.admin.adjustPoints(user.id, amount, reason).subscribe({
      next: (res) => {
        this.update({ id: user.id, points_balance: res.points_balance });
        this.message.set(`${amount > 0 ? 'Added' : 'Removed'} ${Math.abs(amount)} points.`);
        this.amount.set('');
        this.reason.set('');
        this.busy.set(false);
        this.loadHistory(user.id);
      },
      error: (err) => {
        this.panelError.set(errorMessage(err));
        this.busy.set(false);
      },
    });
  }
}