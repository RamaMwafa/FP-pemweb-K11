'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import AuthCard from '@/components/customer/AuthCard';
import { ErrorBanner } from '@/components/ui/StateViews';
import { useAuth } from '@/context/AuthContext';
import { ApiError, getHomePathForRole } from '@/lib/api';

export default function LoginPage() {
  const router = useRouter();
  const { login, user, isAuthenticated, loading } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!loading && isAuthenticated && user) {
      router.replace(getHomePathForRole(user.role));
    }
  }, [loading, isAuthenticated, user, router]);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    if (!email.trim() || !password) {
      setError('Email dan password wajib diisi.');
      return;
    }

    setIsSubmitting(true);
    try {
      const loggedInUser = await login({
        email: email.trim(),
        password,
      });
      router.push(getHomePathForRole(loggedInUser.role));
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Gagal masuk. Silakan coba lagi.'
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AuthCard>
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && <ErrorBanner message={error} />}

        <input
          type="email"
          aria-label="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Email"
          autoComplete="email"
          className="w-full rounded-md bg-[#E5E5E5] px-4 py-2.5 text-sm text-gray-900 placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-kanpus-blue"
        />

        <input
          type="password"
          aria-label="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Password"
          autoComplete="current-password"
          className="w-full rounded-md bg-[#E5E5E5] px-4 py-2.5 text-sm text-gray-900 placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-kanpus-blue"
        />

        <button
          type="submit"
          disabled={isSubmitting}
          className="mt-2 w-full rounded-lg bg-kanpus-blue py-2.5 text-sm font-semibold tracking-wide text-white transition hover:bg-kanpus-navy disabled:opacity-60 cursor-pointer"
        >
          {isSubmitting ? 'MEMPROSES...' : 'MASUK'}
        </button>

        <p className="pt-1 text-center text-xs text-kanpus-muted">
          Belum punya akun?{' '}
          <Link
            href="/register"
            className="font-semibold text-kanpus-blue hover:underline"
          >
            Daftar
          </Link>
        </p>
      </form>
    </AuthCard>
  );
}

