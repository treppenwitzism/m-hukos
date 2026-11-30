export type Role = 'customer' | 'staff' | 'admin';

export interface User {
  id: number;
  name: string;
  email: string;
  role: Role;
  points_balance?: number;
}

export interface AuthResponse {
  user: User;
  token: string;
}

export interface MenuItem {
  id: number;
  category_id: number;
  name: string;
  description: string | null;
  price: number;
  image_url: string | null;
  is_available: boolean;
  points_reward: number;
  avg_rating?: number | null;
  review_count?: number;
  points_cost?: number | null;
  is_promoted?: boolean;
}

export interface Category {
  id: number;
  name: string;
  sort_order: number;
  items: MenuItem[];
}

export interface Review {
  id: number;
  rating: number;
  comment: string | null;
  created_at: string;
  author: string;
}

export interface MyReview {
  id: number;
  rating: number;
  comment: string | null;
  created_at: string;
}

export interface ItemReviews {
  summary: { count: number; average: number | null };
  reviews: Review[];
}

export interface MyReviewStatus {
  can_review: boolean;
  review: MyReview | null;
}

export type OrderStatus = 'pending' | 'paid' | 'fulfilled' | 'expired' | 'cancelled';
export type PaymentMethod = 'counter' | 'online';

export interface OrderItem {
  id: number;
  menu_item_id: number;
  name: string;
  quantity: number;
  unit_price: number;
  line_total: number;
  points_cost_each?: number;
}

export interface Order {
  id: number;
  user_id: number;
  status: OrderStatus;
  total: number;
  scheduled_for: string | null;
  created_at: string;
  payment_method?: PaymentMethod | null;
  items: OrderItem[];
  points_earned?: number;
  points_spent?: number;
}

export interface PickupSlots {
  date: string;
  slots: string[];
}

export interface OrderQr {
  token: string;
  url: string;
  expires_at: string;
  redeemed: boolean;
  order_status: OrderStatus;
  payment_due?: boolean;
}

export interface PointsEntry {
  id: number;
  order_id: number | null;
  amount: number;
  reason: string;
  created_at: string;
}

export interface PointsSummary {
  balance: number;
  history: PointsEntry[];
}

export interface StaffLookup {
  state: 'ready' | 'redeemed' | 'expired' | 'cancelled';
  payment_due: boolean;
  amount_due: number;
  expires_at: string;
  redeemed_at: string | null;
  customer: { name: string };
  order: Order;
}

export interface AdminOrderRow {
  id: number;
  status: OrderStatus;
  total: number;
  scheduled_for: string | null;
  created_at: string;
  customer_name: string;
  payment_method: PaymentMethod | null;
}

export interface ScheduledRow {
  id: number;
  status: OrderStatus;
  total: number;
  scheduled_for: string;
  customer_name: string;
}

export interface DashboardData {
  orders_today: number;
  sales_today: number;
  awaiting_pickup: number;
  recent_orders: AdminOrderRow[];
  upcoming_scheduled: ScheduledRow[];
}

export interface AdminOrdersPage {
  orders: AdminOrderRow[];
  total: number;
}

export interface AdminOrderDetail {
  order: Order;
  customer: { id: number; name: string; email: string } | null;
  qr: { expires_at: string; redeemed_at: string | null } | null;
}

export interface AdminUser {
  id: number;
  name: string;
  email: string;
  role: Role;
  points_balance: number;
  created_at: string;
}

export interface AdminReview {
  id: number;
  rating: number;
  comment: string | null;
  created_at: string;
  status: 'visible' | 'hidden';
  author: string;
  menu_item_id: number;
  item_name: string;
}

export interface AuditLog {
  id: number;
  created_at: string;
  category: 'activity' | 'security' | 'system';
  action: string;
  actor_id: number | null;
  actor_name: string | null;
  actor_role: string | null;
  entity_type: string | null;
  entity_id: string | null;
  entity_label: string | null;
  details: any;
  ip: string | null;
  user_agent: string | null;
  method: string | null;
  path: string | null;
  status: number | null;
}

export interface AuditPage {
  logs: AuditLog[];
  total: number;
  page: number;
  limit: number;
  actions: string[];
}