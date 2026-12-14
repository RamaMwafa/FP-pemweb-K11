import { Role } from '@prisma/client';
import type { Request, RequestHandler } from 'express';
import { prisma } from '../lib/prisma';
import { verifyAccessToken } from '../utils/jwt';
import { AppError } from './errorHandler';

export interface AuthenticatedUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  isActive: boolean;
  tenantId: string | null;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header) {
    return null;
  }

  const [scheme, ...rest] = header.trim().split(/\s+/);
  if (!scheme || scheme.toLowerCase() !== 'bearer' || rest.length !== 1 || !rest[0]) {
    return null;
  }

  return rest[0];
}

async function loadActiveUser(userId: string): Promise<AuthenticatedUser> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
      tenant: {
        select: { id: true },
      },
    },
  });

  if (!user) {
    throw new AppError(401, 'Akun tidak ditemukan', 'UNAUTHORIZED');
  }

  if (!user.isActive) {
    throw new AppError(403, 'Akun Anda dinonaktifkan oleh admin', 'ACCOUNT_DISABLED');
  }

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    isActive: user.isActive,
    tenantId: user.tenant?.id ?? null,
  };
}

/**
 * Requires a valid Bearer JWT access token and attaches req.user.
 */
export const requireAuth: RequestHandler = async (req, _res, next) => {
  const token = extractBearerToken(req);
  if (!token) {
    throw new AppError(401, 'Token autentikasi diperlukan', 'UNAUTHORIZED');
  }

  const payload = verifyAccessToken(token);
  req.user = await loadActiveUser(payload.sub);
  next();
};

/**
 * Attaches req.user when an Authorization header is present; skips if absent.
 */
export const optionalAuth: RequestHandler = async (req, _res, next) => {
  if (!req.headers.authorization) {
    next();
    return;
  }

  const token = extractBearerToken(req);
  if (!token) {
    throw new AppError(401, 'Format token autentikasi tidak valid', 'INVALID_TOKEN');
  }

  const payload = verifyAccessToken(token);
  req.user = await loadActiveUser(payload.sub);
  next();
};

/**
 * Restricts route access to users matching one of the allowed roles.
 */
export function requireRole(...allowedRoles: Role[]): RequestHandler {
  return (req, _res, next) => {
    if (!req.user) {
      throw new AppError(401, 'Token autentikasi diperlukan', 'UNAUTHORIZED');
    }

    if (!allowedRoles.includes(req.user.role)) {
      throw new AppError(403, 'Anda tidak memiliki akses ke fitur ini', 'FORBIDDEN');
    }

    next();
  };
}

/**
 * Ensures the authenticated TENANT user owns an assigned Tenant stall.
 */
export const requireTenantOwner: RequestHandler = (req, _res, next) => {
  if (!req.user) {
    throw new AppError(401, 'Token autentikasi diperlukan', 'UNAUTHORIZED');
  }

  if (req.user.role !== Role.TENANT || !req.user.tenantId) {
    throw new AppError(
      403,
      'Akun tenant belum terhubung ke stan manapun',
      'TENANT_NOT_ASSIGNED'
    );
  }

  next();
};
