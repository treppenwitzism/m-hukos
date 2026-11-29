import { Injectable, computed, effect, signal } from '@angular/core';
import { MenuItem } from './models';

export interface CartLine {
    id: number;
    name: string;
    price: number;
    image_url: string | null;
    points_reward: number;
    quantity: number;
}

export interface RewardLine {
    id: number;
    name: string;
    image_url: string | null;
    points_cost: number;
    quantity: number;
}

const REWARDS_KEY = 'cart_rewards';

const STORAGE_KEY = 'cart';
export const MAX_QUANTITY = 20; // keep in sync with MAX_QUANTITY in the backend order.service.js

@Injectable({ providedIn: 'root' })
export class CartService {
    readonly lines = signal<CartLine[]>(this.restore());

    readonly rewards = signal<RewardLine[]>(this.restoreRewards());

    readonly count = computed(
        () =>
            this.lines().reduce((n, l) => n + l.quantity, 0) +
            this.rewards().reduce((n, r) => n + r.quantity, 0)
    );
    readonly pointsSpent = computed(() =>
        this.rewards().reduce((sum, r) => sum + r.points_cost * r.quantity, 0)
    );
    readonly isEmpty = computed(() => this.lines().length === 0 && this.rewards().length === 0);

    // For display only.
    readonly subtotal = computed(
        () => this.lines().reduce((sum, l) => sum + Math.round(l.price * 100) * l.quantity, 0) / 100
    );

    constructor() {
        effect(() => this.save(this.lines()));
        effect(() => this.saveRewards(this.rewards()));
    }

    quantityOf(id: number): number {
        return this.lines().find((l) => l.id === id)?.quantity ?? 0;
    }

    add(item: MenuItem, quantity = 1) {
        const existing = this.lines().find((l) => l.id === item.id);
        if (existing) {
            this.setQuantity(item.id, existing.quantity + quantity);
            return;
        }
        this.lines.update((lines) => [
            ...lines,
            {
                id: item.id,
                name: item.name,
                price: item.price,
                image_url: item.image_url,
                points_reward: item.points_reward,
                quantity: Math.min(quantity, MAX_QUANTITY),
            },
        ]);
    }

    setQuantity(id: number, quantity: number) {
        if (quantity <= 0) {
            this.remove(id);
            return;
        }
        const clamped = Math.min(quantity, MAX_QUANTITY);
        this.lines.update((lines) => lines.map((l) => (l.id === id ? { ...l, quantity: clamped } : l)));
    }

    remove(id: number) {
        this.lines.update((lines) => lines.filter((l) => l.id !== id));
    }

    rewardQuantity(id: number): number {
        return this.rewards().find((r) => r.id === id)?.quantity ?? 0;
    }

    addReward(item: MenuItem) {
        if (!item.points_cost) return;
        const existing = this.rewards().find((r) => r.id === item.id);
        if (existing) {
            this.setRewardQuantity(item.id, existing.quantity + 1);
            return;
        }
        this.rewards.update((rs) => [
            ...rs,
            { id: item.id, name: item.name, image_url: item.image_url, points_cost: item.points_cost!, quantity: 1 },
        ]);
    }

    setRewardQuantity(id: number, quantity: number) {
        if (quantity <= 0) {
            this.removeReward(id);
            return;
        }
        const clamped = Math.min(quantity, MAX_QUANTITY);
        this.rewards.update((rs) => rs.map((r) => (r.id === id ? { ...r, quantity: clamped } : r)));
    }

    removeReward(id: number) {
        this.rewards.update((rs) => rs.filter((r) => r.id !== id));
    }

    clearRewards() {
        this.rewards.set([]);
    }

    clear() {
        this.lines.set([]);
        this.rewards.set([]);
    }

    syncWithMenu(items: MenuItem[]) {
        const byId = new Map(items.map((i) => [i.id, i]));
        this.lines.update((lines) =>
            lines.map((l) => {
                const m = byId.get(l.id);
                return m
                    ? { ...l, name: m.name, price: m.price, image_url: m.image_url, points_reward: m.points_reward }
                    : l;
            })
        );
        this.rewards.update((rs) =>
            rs.map((r) => {
                const m = byId.get(r.id);
                return m && m.points_cost ? { ...r, name: m.name, image_url: m.image_url, points_cost: m.points_cost } : r;
            })
        );
    }

    private restore(): CartLine[] {
        try {
            const data = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
            return Array.isArray(data) ? data : [];
        } catch {
            return [];
        }
    }

    private save(lines: CartLine[]) {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
        } catch {
        }
    }

    private restoreRewards(): RewardLine[] {
        try {
            const data = JSON.parse(localStorage.getItem(REWARDS_KEY) ?? '[]');
            return Array.isArray(data) ? data : [];
        } catch {
            return [];
        }
    }

    private saveRewards(rewards: RewardLine[]) {
        try {
            localStorage.setItem(REWARDS_KEY, JSON.stringify(rewards));
        } catch {
        }
    }
}