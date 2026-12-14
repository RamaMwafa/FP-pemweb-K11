import type {
  AuthResponse,
  AuthUser,
  CancelOrderRequest,
  CheckoutRequest,
  CheckoutResponse,
  FulfillmentMethod,
  LoginRequest,
  OrderDto,
  OrderListParams,
  OrderStatus,
  PaginatedResponse,
  RateOrderRequest,
  RegisterRequest,
  RejectOrderRequest,
} from '@/types/api';

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, '') || 'http://localhost:4000/api';

export const AUTH_TOKEN_STORAGE_KEY = 'kanpus_auth_token';

export type ErrorDetails = Record<string, string[]>;

interface BackendErrorPayload {
  error?: {
    code?: string;
    message?: string;
    details?: ErrorDetails;
  };
}

export interface ApiFetchInit extends RequestInit {
  skipAuth?: boolean;
}

export function getStoredAuthToken(): string | null {
  if (typeof window === 'undefined') {
    return null;
  }
  try {
    return window.localStorage.getItem(AUTH_TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredAuthToken(token: string): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    window.localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, token);
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export function clearStoredAuthToken(): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    window.localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

/**
 * Error thrown by apiFetch when the backend returns a non-2xx HTTP status.
 */
export class ApiError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly details?: ErrorDetails;

  constructor(
    status: number,
    message: string,
    code = 'API_ERROR',
    details?: ErrorDetails
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function buildQueryString(
  params: Record<string, string | number | boolean | null | undefined>
): string {
  const searchParams = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') {
      continue;
    }
    searchParams.set(key, String(value));
  }
  const serialized = searchParams.toString();
  return serialized ? `?${serialized}` : '';
}

/**
 * Typed wrapper around the native Fetch API targeting the Express backend.
 * Automatically injects the stored JWT Bearer token unless skipAuth is true.
 */
export async function apiFetch<T>(path: string, init: ApiFetchInit = {}): Promise<T> {
  const { skipAuth = false, ...fetchInit } = init;
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = `${API_BASE_URL}${normalizedPath}`;

  const headers = new Headers(fetchInit.headers);
  const isFormData =
    typeof FormData !== 'undefined' && fetchInit.body instanceof FormData;
  if (!isFormData && fetchInit.body !== undefined && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  if (!skipAuth && !headers.has('Authorization')) {
    const token = getStoredAuthToken();
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
  }

  let response: Response;
  try {
    response = await fetch(url, {
      ...fetchInit,
      headers,
    });
  } catch {
    throw new ApiError(
      0,
      'Tidak dapat terhubung ke server backend. Pastikan Express berjalan.',
      'NETWORK_ERROR'
    );
  }

  const contentType = response.headers.get('content-type') ?? '';
  const isJson = contentType.includes('application/json');
  const payload = isJson ? ((await response.json()) as unknown) : undefined;

  if (!response.ok) {
    const errObj = (payload as BackendErrorPayload | undefined)?.error;
    throw new ApiError(
      response.status,
      errObj?.message || `Permintaan gagal dengan status ${response.status}`,
      errObj?.code || 'HTTP_ERROR',
      errObj?.details
    );
  }

  return payload as T;
}

export const authApi = {
  register(payload: RegisterRequest): Promise<AuthResponse> {
    return apiFetch<AuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
      skipAuth: true,
    });
  },
  login(payload: LoginRequest): Promise<AuthResponse> {
    return apiFetch<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
      skipAuth: true,
    });
  },
  me(): Promise<{ user: AuthUser }> {
    return apiFetch<{ user: AuthUser }>('/auth/me');
  },
};

export const ordersApi = {
  list(params: OrderListParams = {}): Promise<PaginatedResponse<OrderDto>> {
    const qs = buildQueryString(
      params as Record<string, string | number | boolean | null | undefined>
    );
    return apiFetch<PaginatedResponse<OrderDto>>(`/orders${qs}`);
  },
  getById(orderId: string): Promise<{ order: OrderDto }> {
    return apiFetch<{ order: OrderDto }>(`/orders/${orderId}`);
  },
  checkout(payload: CheckoutRequest): Promise<CheckoutResponse> {
    return apiFetch<CheckoutResponse>('/orders/checkout', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  payQris(orderId: string): Promise<{ order: OrderDto }> {
    return apiFetch<{ order: OrderDto }>(`/orders/${orderId}/pay`, {
      method: 'POST',
    });
  },
  payCheckoutGroupQris(
    checkoutGroupId: string
  ): Promise<{ checkoutGroupId: string; orders: OrderDto[] }> {
    return apiFetch<{ checkoutGroupId: string; orders: OrderDto[] }>(
      `/orders/checkout-group/${checkoutGroupId}/pay`,
      { method: 'POST' }
    );
  },
  confirmCash(orderId: string): Promise<{ order: OrderDto }> {
    return apiFetch<{ order: OrderDto }>(`/orders/${orderId}/confirm-cash`, {
      method: 'POST',
    });
  },
  accept(orderId: string): Promise<{ order: OrderDto }> {
    return apiFetch<{ order: OrderDto }>(`/orders/${orderId}/accept`, {
      method: 'POST',
    });
  },
  reject(orderId: string, payload: RejectOrderRequest): Promise<{ order: OrderDto }> {
    return apiFetch<{ order: OrderDto }>(`/orders/${orderId}/reject`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  advanceStatus(
    orderId: string,
    status: Extract<OrderStatus, 'READY_FOR_PICKUP' | 'ON_DELIVERY' | 'COMPLETED'>
  ): Promise<{ order: OrderDto }> {
    return apiFetch<{ order: OrderDto }>(`/orders/${orderId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  },
  cancel(orderId: string, payload: CancelOrderRequest = {}): Promise<{ order: OrderDto }> {
    return apiFetch<{ order: OrderDto }>(`/orders/${orderId}/cancel`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  rate(orderId: string, payload: RateOrderRequest): Promise<{ order: OrderDto }> {
    return apiFetch<{ order: OrderDto }>(`/orders/${orderId}/rate`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
};

export type { FulfillmentMethod };
