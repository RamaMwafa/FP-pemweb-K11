// =============================================================================
// Shared Frontend <-> Backend API TypeScript Contract (Kanpus ITS)
// =============================================================================

export type Role = 'CUSTOMER' | 'TENANT' | 'ADMIN';

export type OrderStatus =
  | 'WAITING_FOR_PAYMENT'
  | 'PENDING'
  | 'PREPARING'
  | 'READY_FOR_PICKUP'
  | 'ON_DELIVERY'
  | 'COMPLETED'
  | 'CANCELLED';

export type FulfillmentMethod = 'SELF_PICKUP' | 'DELIVERY';

export type PaymentMethod = 'QRIS' | 'CASH';

export type PaymentStatus = 'UNPAID' | 'PAID' | 'REFUNDED';

export type SortOrder = 'asc' | 'desc';

// -----------------------------------------------------------------------------
// Common Envelopes
// -----------------------------------------------------------------------------

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: PaginationMeta;
}

export interface ApiErrorEnvelope {
  error: {
    code: string;
    message: string;
    details?: Record<string, string[]>;
  };
}

// -----------------------------------------------------------------------------
// Auth
// -----------------------------------------------------------------------------

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  isActive: boolean;
  tenantId: string | null;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
}

export interface AuthResponse {
  token: string;
  user: AuthUser;
}

// -----------------------------------------------------------------------------
// Admin User Management
// -----------------------------------------------------------------------------

export interface UserDto {
  id: string;
  name: string;
  email: string;
  role: Role;
  isActive: boolean;
  tenant: {
    id: string;
    name: string;
    boothCode: string;
  } | null;
  createdAt: string;
  updatedAt: string;
}

export interface UserListParams {
  search?: string;
  role?: Role;
  isActive?: boolean;
  sortBy?: 'createdAt' | 'name' | 'email';
  sortOrder?: SortOrder;
  page?: number;
  limit?: number;
}

export interface UpdateUserRequest {
  name?: string;
  role?: Role;
  isActive?: boolean;
}

// -----------------------------------------------------------------------------
// Categories & Tags (Lookup / Dropdown Options)
// -----------------------------------------------------------------------------

export interface CategoryDto {
  id: string;
  name: string;
  slug: string;
}

export interface TagDto {
  id: string;
  name: string;
  slug: string;
}

export interface CreateLookupRequest {
  name: string;
}

// -----------------------------------------------------------------------------
// Tenants
// -----------------------------------------------------------------------------

export interface TenantSummaryDto {
  id: string;
  name: string;
  boothCode: string;
  isActive: boolean;
  isOpen: boolean;
}

export interface TenantDto extends TenantSummaryDto {
  ownerId: string;
  description: string | null;
  imageUrl: string | null;
  averageRating: number | null;
  reviewCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface TenantListParams {
  search?: string;
  isActive?: boolean;
  isOpen?: boolean;
  sortBy?: 'name' | 'boothCode' | 'createdAt';
  sortOrder?: SortOrder;
  page?: number;
  limit?: number;
}

export interface CreateTenantRequest {
  ownerId: string;
  name: string;
  boothCode: string;
  description?: string;
  imageUrl?: string;
}

export interface UpdateTenantRequest {
  name?: string;
  boothCode?: string;
  description?: string | null;
  imageUrl?: string | null;
  isActive?: boolean;
  isOpen?: boolean;
}

export interface UpdateTenantStallStatusRequest {
  isOpen: boolean;
}

// -----------------------------------------------------------------------------
// Menus
// -----------------------------------------------------------------------------

export interface MenuItemDto {
  id: string;
  tenantId: string;
  categoryId: string;
  name: string;
  description: string | null;
  price: number;
  stock: number;
  isAvailable: boolean;
  imageUrl: string | null;
  category: CategoryDto;
  tags: TagDto[];
  tenant: TenantSummaryDto;
  createdAt: string;
  updatedAt: string;
}

export interface MenuListParams {
  search?: string;
  tenantId?: string;
  categoryId?: string;
  tagId?: string;
  onlyAvailable?: boolean;
  sortBy?: 'name' | 'price' | 'stock' | 'createdAt';
  sortOrder?: SortOrder;
  page?: number;
  limit?: number;
}

export interface CreateMenuItemRequest {
  categoryId: string;
  name: string;
  description?: string;
  price: number;
  stock: number;
  isAvailable?: boolean;
  imageUrl?: string;
  tagIds?: string[];
}

export interface UpdateMenuItemRequest {
  categoryId?: string;
  name?: string;
  description?: string | null;
  price?: number;
  stock?: number;
  isAvailable?: boolean;
  imageUrl?: string | null;
  tagIds?: string[];
}

// -----------------------------------------------------------------------------
// Cart & Orders
// -----------------------------------------------------------------------------

export interface CartItemLocal {
  menu: MenuItemDto;
  quantity: number;
  notes?: string;
}

export interface CheckoutItemInput {
  menuItemId: string;
  quantity: number;
  notes?: string;
}

export interface CheckoutRequest {
  items: CheckoutItemInput[];
  fulfillmentMethod: FulfillmentMethod;
  deliveryLocation?: string;
  paymentMethod: PaymentMethod;
  notes?: string;
}

export interface CheckoutResponse {
  checkoutGroupId: string | null;
  orders: OrderDto[];
}

export interface OrderItemDto {
  id: string;
  menuItemId: string;
  menuItemName: string;
  unitPrice: number;
  quantity: number;
  notes: string | null;
}

export interface OrderLogDto {
  id: string;
  actorId: string | null;
  actorName: string | null;
  fromStatus: OrderStatus | null;
  toStatus: OrderStatus;
  action: string;
  note: string | null;
  createdAt: string;
}

export interface OrderDto {
  id: string;
  orderCode: string;
  checkoutGroupId: string | null;
  customerId: string;
  customerName: string;
  tenantId: string;
  tenant: TenantSummaryDto;
  status: OrderStatus;
  fulfillmentMethod: FulfillmentMethod;
  deliveryLocation: string | null;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  paymentExpiresAt: string | null;
  paidAt: string | null;
  totalAmount: number;
  notes: string | null;
  cancelReason: string | null;
  rating: number | null;
  reviewComment: string | null;
  items: OrderItemDto[];
  logs?: OrderLogDto[];
  createdAt: string;
  updatedAt: string;
}

export interface OrderListParams {
  search?: string;
  status?: OrderStatus;
  tenantId?: string;
  fulfillmentMethod?: FulfillmentMethod;
  paymentMethod?: PaymentMethod;
  paymentStatus?: PaymentStatus;
  checkoutGroupId?: string;
  sortBy?: 'createdAt' | 'totalAmount' | 'status';
  sortOrder?: SortOrder;
  page?: number;
  limit?: number;
}

export interface RejectOrderRequest {
  reason: string;
}

export interface CancelOrderRequest {
  reason?: string;
}

export interface RateOrderRequest {
  rating: number;
  reviewComment?: string;
}

// -----------------------------------------------------------------------------
// Monitoring Dashboards
// -----------------------------------------------------------------------------

export interface StatusCountMetric {
  status: OrderStatus;
  count: number;
  totalRevenue: number;
}

export interface CategorySalesMetric {
  categoryId: string;
  categoryName: string;
  itemsSold: number;
  totalRevenue: number;
}

export interface TenantSalesMetric {
  tenantId: string;
  tenantName: string;
  boothCode: string;
  orderCount: number;
  completedRevenue: number;
}

export interface TenantDashboardSummary {
  tenant: TenantSummaryDto;
  totalOrders: number;
  completedRevenue: number;
  averageRating: number | null;
  byStatus: StatusCountMetric[];
  byCategory: CategorySalesMetric[];
  generatedAt: string;
}

export interface AdminDashboardSummary {
  totalOrders: number;
  totalTenants: number;
  openTenants: number;
  completedRevenue: number;
  byStatus: StatusCountMetric[];
  byCategory: CategorySalesMetric[];
  byTenant: TenantSalesMetric[];
  generatedAt: string;
}
