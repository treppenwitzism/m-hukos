import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { environment } from '../../environments/environment';
import { AdminOrderDetail, AdminOrdersPage, AdminReview, AdminUser, DashboardData, MenuItem, OrderStatus, PointsSummary, Role } from './models';

export interface ItemInput {
    category_id: number;
    name: string;
    description: string | null;
    price: number;
    image_url: string | null;
    points_reward: number;
    points_cost: number | null;
    is_promoted: boolean;
}

@Injectable({ providedIn: 'root' })
export class AdminService {
    private http = inject(HttpClient);
    private base = environment.apiUrl;

    getDashboard() {
        return this.http.get<DashboardData>(`${this.base}/admin/dashboard`);
    }

    createCategory(body: { name: string; sort_order: number }) {
        return this.http.post(`${this.base}/admin/menu/categories`, body);
    }

    createItem(body: ItemInput) {
        return this.http.post<{ item: MenuItem }>(`${this.base}/admin/menu/items`, body);
    }

    updateItem(id: number, body: Partial<ItemInput>) {
        return this.http.patch<{ item: MenuItem }>(`${this.base}/admin/menu/items/${id}`, body);
    }

    setAvailability(id: number, isAvailable: boolean) {
        return this.http.patch<{ item: MenuItem }>(`${this.base}/admin/menu/items/${id}/availability`, {
            is_available: isAvailable,
        });
    }

    deleteItem(id: number) {
        return this.http.delete<void>(`${this.base}/admin/menu/items/${id}`);
    }

    listOrders(opts: { status: OrderStatus | null; scheduled: boolean; limit: number; offset: number }) {
        let params = new HttpParams().set('limit', opts.limit).set('offset', opts.offset);
        if (opts.status) params = params.set('status', opts.status);
        if (opts.scheduled) params = params.set('scheduled', '1');
        return this.http.get<AdminOrdersPage>(`${this.base}/admin/orders`, { params });
    }

    getOrder(id: number) {
        return this.http.get<AdminOrderDetail>(`${this.base}/admin/orders/${id}`);
    }

    listUsers(opts: { q: string; role: Role | null }) {
        let params = new HttpParams();
        if (opts.q.trim()) params = params.set('q', opts.q.trim());
        if (opts.role) params = params.set('role', opts.role);
        return this.http.get<AdminUser[]>(`${this.base}/admin/users`, { params });
    }

    setRole(id: number, role: Role) {
        return this.http.patch<AdminUser>(`${this.base}/admin/users/${id}/role`, { role });
    }

    userPoints(id: number) {
        return this.http.get<PointsSummary>(`${this.base}/admin/users/${id}/points`);
    }

    adjustPoints(id: number, amount: number, reason: string) {
        return this.http.post<{ id: number; points_balance: number }>(`${this.base}/admin/users/${id}/points`, {
            amount,
            reason,
        });
    }

    listReviews() {
        return this.http.get<AdminReview[]>(`${this.base}/admin/reviews`);
    }

    setReviewStatus(id: number, status: 'visible' | 'hidden') {
        return this.http.patch<{ id: number; status: 'visible' | 'hidden' }>(
            `${this.base}/admin/reviews/${id}/status`,
            { status }
        );
    }

}