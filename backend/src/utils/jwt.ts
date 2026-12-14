import { Role } from '@prisma/client';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { AppError } from '../middleware/errorHandler';

export interface AccessTokenPayload {
  sub: string;
  role: Role;
}

const VALID_ROLES = new Set<string>(Object.values(Role));

function getJwtSecret(): string {
  if (!env.JWT_SECRET) {
    throw new AppError(500, 'Konfigurasi JWT_SECRET belum diatur', 'JWT_CONFIG_ERROR');
  }
  return env.JWT_SECRET;
}

/**
 * Signs a short-payload HS256 JWT access token for an authenticated user.
 */
export function signAccessToken(payload: AccessTokenPayload): string {
  return jwt.sign(payload, getJwtSecret(), {
    algorithm: 'HS256',
    expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'],
  });
}

/**
 * Verifies an HS256 JWT access token and returns its validated subject & role.
 */
export function verifyAccessToken(token: string): AccessTokenPayload {
  try {
    const decoded = jwt.verify(token, getJwtSecret(), {
      algorithms: ['HS256'],
    });

    if (
      !decoded ||
      typeof decoded !== 'object' ||
      typeof decoded.sub !== 'string' ||
      decoded.sub.length === 0 ||
      typeof decoded.role !== 'string' ||
      !VALID_ROLES.has(decoded.role)
    ) {
      throw new AppError(401, 'Token autentikasi tidak valid', 'INVALID_TOKEN');
    }

    return {
      sub: decoded.sub,
      role: decoded.role as Role,
    };
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }
    if (error instanceof jwt.TokenExpiredError) {
      throw new AppError(
        401,
        'Sesi login telah berakhir, silakan masuk kembali',
        'TOKEN_EXPIRED'
      );
    }
    throw new AppError(401, 'Token autentikasi tidak valid', 'INVALID_TOKEN');
  }
}
