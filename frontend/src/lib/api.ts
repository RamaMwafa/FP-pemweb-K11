export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, '') || 'http://localhost:4000/api';

export type ErrorDetails = Record<string, string[]>;

interface BackendErrorPayload {
  error?: {
    code?: string;
    message?: string;
    details?: ErrorDetails;
  };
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
 */
export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = `${API_BASE_URL}${normalizedPath}`;

  const headers = new Headers(init.headers);
  const isFormData = typeof FormData !== 'undefined' && init.body instanceof FormData;
  if (!isFormData && init.body !== undefined && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  let response: Response;
  try {
    response = await fetch(url, {
      ...init,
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
