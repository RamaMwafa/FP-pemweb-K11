'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import AuthCard from '@/components/customer/AuthCard';
import { ErrorBanner } from '@/components/ui/StateViews';

type RegisterRole = 'CUSTOMER' | 'TENANT';

export default function RegisterPage() {
    const [role, setRole] = useState<RegisterRole>('CUSTOMER');
    const [fullName, setFullName] = useState('');
    const [username, setUsername] = useState('');
    const [email, setEmail] = useState('');
    const [phone, setPhone] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [tenantName, setTenantName] = useState('');
    const [tenantDescription, setTenantDescription] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [successMsg, setSuccessMsg] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const inputClass =
        'w-full rounded-md bg-[#E5E5E5] px-4 py-2.5 text-sm text-gray-900 placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-kanpus-blue';

    function handleRoleChange(nextRole: RegisterRole) {
        setRole(nextRole);
        setError(null);
        setSuccessMsg(null);
    }

    async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    if (!fullName.trim() || !username.trim() || !email.trim() || !password) {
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

    if (role === 'TENANT') {
      if (!phone.trim() || !tenantName.trim() || !tenantDescription.trim()) {
        setError('Data stan (No. HP/WA, Nama Tenant, dan Deskripsi) wajib diisi.');
        return;
      }
    }

    setIsSubmitting(true);
    try {
      const payload =
        role === 'CUSTOMER'
          ? {
              role,
              fullName: fullName.trim(),
              username: username.trim(),
              email: email.trim(),
              password,
            }
          : {
              role,
              fullName: fullName.trim(),
              username: username.trim(),
              email: email.trim(),
              phone: phone.trim(),
              password,
              tenantName: tenantName.trim(),
              tenantDescription: tenantDescription.trim(),
            };

      console.log('Register payload:', payload);
      setSuccessMsg(
        role === 'TENANT'
          ? 'Pendaftaran stan diterima (mode UI). Akun akan aktif setelah disetujui Admin Kantin.'
          : 'Pendaftaran berhasil (mode UI sementara).'
      );
    } catch {
      setError('Gagal mendaftar. Silakan coba lagi.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AuthCard maxWidth="sm">
      {/* Tab Pill Peran */}
      <div className="mb-4 grid grid-cols-2 rounded-full bg-kanpus-ice p-1 border border-kanpus-sky/60">
        <button
          type="button"
          onClick={() => handleRoleChange('CUSTOMER')}
          className={`rounded-full py-1.5 text-xs font-semibold transition cursor-pointer ${
            role === 'CUSTOMER'
              ? 'bg-kanpus-yellow text-kanpus-navy shadow-sm'
              : 'text-kanpus-muted hover:text-kanpus-navy'
          }`}
        >
          Pelanggan
        </button>
        <button
          type="button"
          onClick={() => handleRoleChange('TENANT')}
          className={`rounded-full py-1.5 text-xs font-semibold transition cursor-pointer ${
            role === 'TENANT'
              ? 'bg-kanpus-yellow text-kanpus-navy shadow-sm'
              : 'text-kanpus-muted hover:text-kanpus-navy'
          }`}
        >
          Pemilik Stan
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        {error && <ErrorBanner message={error} />}
        {successMsg && (
          <div className="rounded-lg bg-green-50 border border-green-200 px-3 py-2 text-xs text-green-700">
            {successMsg}
          </div>
        )}

        <input
          type="text"
          aria-label={role === 'CUSTOMER' ? 'Nama Lengkap' : 'Nama Pemilik'}
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          placeholder={role === 'CUSTOMER' ? 'Nama Lengkap' : 'Nama Pemilik'}
          className={inputClass}
        />

        <input
          type="text"
          aria-label="Username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          placeholder="Username"
          className={inputClass}
        />

        <input
          type="email"
          aria-label="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Email"
          className={inputClass}
        />

        {role === 'TENANT' && (
          <input
            type="tel"
            aria-label="No. HP / WhatsApp"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="No. HP / WhatsApp"
            className={inputClass}
          />
        )}

        <input
          type="password"
          aria-label="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Password (min. 8 karakter)"
          className={inputClass}
        />

        <input
          type="password"
          aria-label="Konfirmasi Password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          placeholder="Konfirmasi Password"
          className={inputClass}
        />

        {role === 'TENANT' && (
          <div className="space-y-3 pt-2 border-t border-gray-200">
            <input
              type="text"
              aria-label="Nama Tenant"
              value={tenantName}
              onChange={(e) => setTenantName(e.target.value)}
              placeholder="Nama Tenant / Stan"
              className={inputClass}
            />

            <textarea
              rows={2}
              aria-label="Deskripsi Singkat Stan"
              value={tenantDescription}
              onChange={(e) => setTenantDescription(e.target.value)}
              placeholder="Deskripsi singkat stan..."
              className={inputClass}
            />

            <p className="rounded-lg bg-kanpus-ice border border-kanpus-sky px-3 py-2 text-xs text-kanpus-navy">
              Akun akan aktif setelah disetujui Admin Kantin.
            </p>
          </div>
        )}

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