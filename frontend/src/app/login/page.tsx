'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import AuthCard from '@/components/customer/AuthCard';
import { ErrorBanner } from '@/components/ui/StateViews';

export default function LoginPage() {
    const [identifier, setIdentifier] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [successMsg, setSuccessMsg] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    async function handleSubmit(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        setError(null);
        setSuccessMsg(null);

        if(!identifier.trim() || !password) {
            setError('Username/email dan password wajib diisi.');
            return;
        }

        setIsSubmitting(true);
        try {
            console.log('Login payload:', { identifier: identifier.trim(), password});
            setSuccessMsg('Validasi berhasil (mode UI sementara).');
        } catch {
            setError('Gagal masuk. Silakan coba lagi.');
        } finally {
            setIsSubmitting(false);
        }
    }

    return (
    <AuthCard>
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && <ErrorBanner message={error} />}
        {successMsg && (
          <div className="rounded-lg bg-green-50 border border-green-200 px-3 py-2 text-xs text-green-700">
            {successMsg}
          </div>
        )}

        <input
          type="text"
          aria-label="Username atau Email"
          value={identifier}
          onChange={(e) => setIdentifier(e.target.value)}
          placeholder="Username atau Email"
          className="w-full rounded-md bg-[#E5E5E5] px-4 py-2.5 text-sm text-gray-900 placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-kanpus-blue"
        />

        <input
          type="password"
          aria-label="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Password"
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

