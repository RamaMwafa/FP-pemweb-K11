import type { ReactNode } from 'react';
import type { ErrorDetails } from '@/lib/api';

interface LoadingStateProps {
  label?: string;
}

export function LoadingState({ label = 'Memuat data...' }: LoadingStateProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-center gap-3 rounded-lg border border-slate-200 bg-white p-6 text-sm text-slate-600 shadow-xs"
    >
      <span
        aria-hidden="true"
        className="h-5 w-5 animate-spin rounded-full border-2 border-slate-300 border-t-slate-800"
      />
      <span>{label}</span>
    </div>
  );
}

interface EmptyStateProps {
  title: string;
  description?: string;
  action?: ReactNode;
}

export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div className="rounded-lg border border-dashed border-slate-300 bg-white p-8 text-center">
      <h3 className="text-base font-semibold text-slate-900">{title}</h3>
      {description ? (
        <p className="mt-1 text-sm text-slate-600">{description}</p>
      ) : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

interface ErrorBannerProps {
  message: string;
  details?: ErrorDetails;
  onRetry?: () => void;
}

export function ErrorBanner({ message, details, onRetry }: ErrorBannerProps) {
  const detailEntries = details ? Object.entries(details) : [];

  return (
    <div
      role="alert"
      className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="font-semibold">Terjadi Kesalahan</p>
          <p className="mt-0.5">{message}</p>
          {detailEntries.length > 0 ? (
            <ul className="mt-2 list-disc space-y-0.5 pl-5 text-xs text-red-700">
              {detailEntries.map(([field, messages]) => (
                <li key={field}>
                  <span className="font-medium">{field}:</span> {messages.join(', ')}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
        {onRetry ? (
          <button
            type="button"
            onClick={onRetry}
            className="shrink-0 rounded-md border border-red-300 bg-white px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-100"
          >
            Coba Lagi
          </button>
        ) : null}
      </div>
    </div>
  );
}
