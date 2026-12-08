import { describe, expect, it } from 'vitest';
import { buildPaginationMeta, parseListQuery } from './pagination';

describe('pagination utility', () => {
  const options = {
    allowedSortFields: ['createdAt', 'name', 'price'] as const,
    defaultSortBy: 'createdAt' as const,
  };

  it('applies defaults for empty query', () => {
    const parsed = parseListQuery({}, options);
    expect(parsed).toEqual({
      search: undefined,
      sortBy: 'createdAt',
      sortOrder: 'desc',
      page: 1,
      limit: 10,
      skip: 0,
    });
  });

  it('trims search, validates sort fields, and clamps page/limit', () => {
    const parsed = parseListQuery(
      {
        search: '  nasi goreng  ',
        sortBy: 'price',
        sortOrder: 'ASC',
        page: '3',
        limit: '500',
      },
      options
    );

    expect(parsed).toEqual({
      search: 'nasi goreng',
      sortBy: 'price',
      sortOrder: 'asc',
      page: 3,
      limit: 100,
      skip: 200,
    });
  });

  it('falls back to defaultSortBy when sortBy is not allowlisted', () => {
    const parsed = parseListQuery(
      { sortBy: 'passwordHash', page: '-2', limit: '0', search: '   ' },
      options
    );

    expect(parsed.sortBy).toBe('createdAt');
    expect(parsed.page).toBe(1);
    expect(parsed.limit).toBe(10);
    expect(parsed.search).toBeUndefined();
  });

  it('builds pagination metadata accurately', () => {
    expect(buildPaginationMeta(25, 2, 10)).toEqual({
      total: 25,
      page: 2,
      limit: 10,
      totalPages: 3,
      hasNextPage: true,
      hasPrevPage: true,
    });

    expect(buildPaginationMeta(0, 1, 10)).toEqual({
      total: 0,
      page: 1,
      limit: 10,
      totalPages: 0,
      hasNextPage: false,
      hasPrevPage: false,
    });
  });
});
