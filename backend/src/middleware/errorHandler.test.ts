import type { NextFunction, Request, Response } from 'express';
import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { AppError, errorHandler } from './errorHandler';

function createMockResponse() {
  const json = vi.fn();
  const status = vi.fn(() => ({ json }));
  return {
    res: { status } as unknown as Response,
    status,
    json,
  };
}

describe('errorHandler middleware', () => {
  const req = {} as Request;
  const next = vi.fn() as NextFunction;

  it('formats AppError with statusCode, code, message, and details', () => {
    const { res, status, json } = createMockResponse();
    const err = new AppError(409, 'Transisi status tidak valid', 'INVALID_TRANSITION', {
      from: 'DITOLAK',
      to: 'DISETUJUI',
    });

    errorHandler(err, req, res, next);

    expect(status).toHaveBeenCalledWith(409);
    expect(json).toHaveBeenCalledWith({
      error: {
        code: 'INVALID_TRANSITION',
        message: 'Transisi status tidak valid',
        details: { from: 'DITOLAK', to: 'DISETUJUI' },
      },
    });
  });

  it('formats ZodError as 400 VALIDATION_ERROR', () => {
    const { res, status, json } = createMockResponse();
    const schema = z.object({ quantity: z.number().int().positive() });
    const parsed = schema.safeParse({ quantity: -1 });
    if (parsed.success) {
      throw new Error('Expected validation failure');
    }

    errorHandler(parsed.error, req, res, next);

    expect(status).toHaveBeenCalledWith(400);
    expect(json).toHaveBeenCalledWith({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Data permintaan tidak valid',
        details: parsed.error.flatten().fieldErrors,
      },
    });
  });

  it('formats unexpected Error as 500 INTERNAL_SERVER_ERROR', () => {
    const { res, status, json } = createMockResponse();
    errorHandler(new Error('unexpected failure'), req, res, next);

    expect(status).toHaveBeenCalledWith(500);
    expect(json).toHaveBeenCalledWith({
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Terjadi kesalahan pada server',
      },
    });
  });
});
