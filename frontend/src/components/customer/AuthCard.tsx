import Link from 'next/link';
import type { ReactNode } from 'react';

interface AuthCardProps {
    title?: string;
    maxWidth?: 'sm' | 'md';
    children: ReactNode;
}

export default function AuthCard({
  title,
  maxWidth = 'sm',
  children,
}: AuthCardProps) {
  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center px-4 py-10"
      style={{
        background:
          'radial-gradient(circle at center, #FFFFFF 0%, #F3F9FD 45%, #BCE0F4 100%)',
      }}
    >
      <Link href="/" className="-mt-16 -mb-20">
        <img
          src="/images/1.png"
          alt="Kanpus ITS"
          className="h-84 w-auto object-contain"
        />
      </Link>

      <div
        className={`w-full ${
          maxWidth === 'md' ? 'max-w-md' : 'max-w-sm'
        } rounded-xl bg-white p-7 shadow-md`}
      >
        {title && (
          <h1 className="mb-5 text-center text-lg font-bold text-kanpus-navy">
            {title}
          </h1>
        )}
        {children}
      </div>
    </div>
  );
}