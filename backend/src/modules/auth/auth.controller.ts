import type { RequestHandler } from 'express';
import { AppError } from '../../middleware/errorHandler';
import { loginUser, registerCustomer } from './auth.service';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function asRecord(body: unknown): Record<string, unknown> {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new AppError(400, 'Data permintaan tidak valid', 'VALIDATION_ERROR');
  }
  return body as Record<string, unknown>;
}

export const registerHandler: RequestHandler = async (req, res) => {
  const body = asRecord(req.body);
  const details: Record<string, string[]> = {};

  const name = typeof body.name === 'string' ? body.name.trim() : '';
  if (name.length < 2 || name.length > 100) {
    details.name = ['Nama wajib diisi (2–100 karakter)'];
  }

  const email = typeof body.email === 'string' ? body.email.trim() : '';
  if (!EMAIL_PATTERN.test(email)) {
    details.email = ['Format email tidak valid'];
  }

  const password = typeof body.password === 'string' ? body.password : '';
  if (password.length < 8 || password.length > 72) {
    details.password = ['Password harus antara 8 hingga 72 karakter'];
  }

  if (Object.keys(details).length > 0) {
    throw new AppError(400, 'Data permintaan tidak valid', 'VALIDATION_ERROR', details);
  }

  const result = await registerCustomer({ name, email, password });
  res.status(201).json(result);
};

export const loginHandler: RequestHandler = async (req, res) => {
  const body = asRecord(req.body);
  const details: Record<string, string[]> = {};

  const email = typeof body.email === 'string' ? body.email.trim() : '';
  if (!EMAIL_PATTERN.test(email)) {
    details.email = ['Format email tidak valid'];
  }

  const password = typeof body.password === 'string' ? body.password : '';
  if (password.length === 0) {
    details.password = ['Password wajib diisi'];
  }

  if (Object.keys(details).length > 0) {
    throw new AppError(400, 'Data permintaan tidak valid', 'VALIDATION_ERROR', details);
  }

  const result = await loginUser({ email, password });
  res.status(200).json(result);
};

export const meHandler: RequestHandler = (req, res) => {
  if (!req.user) {
    throw new AppError(401, 'Token autentikasi diperlukan', 'UNAUTHORIZED');
  }

  res.status(200).json({ user: req.user });
};
