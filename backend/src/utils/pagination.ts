export type SortOrder = 'asc' | 'desc';

export interface ParseListQueryOptions<TSortField extends string> {
  allowedSortFields: readonly TSortField[];
  defaultSortBy: TSortField;
  defaultSortOrder?: SortOrder;
  defaultLimit?: number;
  maxLimit?: number;
}

export interface ParsedListQuery<TSortField extends string> {
  search: string | undefined;
  sortBy: TSortField;
  sortOrder: SortOrder;
  page: number;
  limit: number;
  skip: number;
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

function asSingleString(value: unknown): string | undefined {
  if (typeof value === 'string') {
    return value;
  }
  if (Array.isArray(value) && typeof value[0] === 'string') {
    return value[0];
  }
  return undefined;
}

function parsePositiveInt(value: unknown, fallback: number): number {
  const raw = asSingleString(value);
  if (!raw) {
    return fallback;
  }
  const parsed = Number.parseInt(raw, 10);
  if (Number.isNaN(parsed) || parsed < 1) {
    return fallback;
  }
  return parsed;
}

/**
 * Parses standard list query parameters (search, sortBy, sortOrder, page, limit)
 * with safe bounds and allowlisted sort fields.
 */
export function parseListQuery<TSortField extends string>(
  query: Record<string, unknown>,
  options: ParseListQueryOptions<TSortField>
): ParsedListQuery<TSortField> {
  const maxLimit = options.maxLimit ?? 100;
  const defaultLimit = options.defaultLimit ?? 10;

  const rawSearch = asSingleString(query.search)?.trim();
  const search = rawSearch && rawSearch.length > 0 ? rawSearch : undefined;

  const rawSortBy = asSingleString(query.sortBy);
  const sortBy =
    rawSortBy && (options.allowedSortFields as readonly string[]).includes(rawSortBy)
      ? (rawSortBy as TSortField)
      : options.defaultSortBy;

  const rawSortOrder = asSingleString(query.sortOrder)?.toLowerCase();
  const sortOrder: SortOrder =
    rawSortOrder === 'asc' || rawSortOrder === 'desc'
      ? rawSortOrder
      : (options.defaultSortOrder ?? 'desc');

  const page = parsePositiveInt(query.page, 1);
  const requestedLimit = parsePositiveInt(query.limit, defaultLimit);
  const limit = Math.min(Math.max(requestedLimit, 1), maxLimit);
  const skip = (page - 1) * limit;

  return {
    search,
    sortBy,
    sortOrder,
    page,
    limit,
    skip,
  };
}

/**
 * Builds pagination metadata from total matching record count.
 */
export function buildPaginationMeta(
  total: number,
  page: number,
  limit: number
): PaginationMeta {
  const safeTotal = Math.max(0, total);
  const safeLimit = Math.max(1, limit);
  const totalPages = safeTotal === 0 ? 0 : Math.ceil(safeTotal / safeLimit);

  return {
    total: safeTotal,
    page,
    limit: safeLimit,
    totalPages,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1 && totalPages > 0,
  };
}
