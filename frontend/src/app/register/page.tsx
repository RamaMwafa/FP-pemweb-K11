'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import AuthCard from '@/components/customer/AuthCard';
import { ErrorBanner } from '@/components/ui/StateViews';
import { useAuth } from '@/context/AuthContext';
import { ApiError, getHomePathForRole } from '@/lib/api';

export default function RegisterPage() {
  const router = useRouter();
  const { register, user, isAuthenticated, loading } = useAuth();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const inputClass =
    'w-full rounded-md bg-[#E5E5E5] px-4 py-2.5 text-sm text-gray-900 placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-kanpus-blue';

  useEffect(() => {
    if (!loading && isAuthenticated && user) {
      router.replace(getHomePathForRole(user.role));
    }
  }, [loading, isAuthenticated, user, router]);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    if (!fullName.trim() || !email.trim() || !password) {
      setError('Semua kolom wajib diisi.');
      return;
    }

    if (password.length < 8) {
      setError('Password minimal 8 karakter.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Konfirmasi password tidak cocok.');
      return;
    }

    setIsSubmitting(true);
    try {
      await register({
        name: fullName.trim(),
        email: email.trim(),
        password,
      });
      router.push('/');
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Gagal mendaftar. Silakan coba lagi.'
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AuthCard maxWidth="sm">
      <form onSubmit={handleSubmit} className="space-y-3">
        {error && <ErrorBanner message={error} />}

        <p className="rounded-lg bg-kanpus-ice border border-kanpus-sky px-3 py-2 text-xs text-kanpus-navy">
          Pendaftaran publik membuat akun Pelanggan. Akun Pemilik Stan didaftarkan oleh Admin Kantin.
        </p>

        <input
          type="text"
          aria-label="Nama Lengkap"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          placeholder="Nama Lengkap"
          autoComplete="name"
          className={inputClass}
        />

        <input
          type="email"
          aria-label="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Email"
          autoComplete="email"
          className={inputClass}
        />

        <input
          type="password"
          aria-label="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Password (min. 8 karakter)"
          autoComplete="new-password"
          className={inputClass}
        />

        <input
          type="password"
          aria-label="Konfirmasi Password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          placeholder="Konfirmasi Password"
          autoComplete="new-password"
          className={inputClass}
        />

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full rounded-lg bg-kanpus-blue py-2.5 text-sm font-semibold tracking-wide text-white transition hover:bg-kanpus-navy disabled:opacity-60 cursor-pointer"
        >
          {isSubmitting ? 'MEMPROSES...' : 'DAFTAR'}
        </button>

        <p className="pt-1 text-center text-xs text-kanpus-muted">
          Sudah punya akun?{' '}
          <Link
            href="/login"
            className="font-semibold text-kanpus-blue hover:underline"
          >
            Masuk
          </Link>
        </p>
      </form>
    </AuthCard>
  );
}