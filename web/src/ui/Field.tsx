import type { ReactNode } from 'react';

export const CONTROL =
  'w-full rounded-control border border-line bg-surface px-2.5 py-2 text-base text-ink disabled:opacity-60';

interface FieldProps {
  label: string;
  hint?: ReactNode;
  children: ReactNode;
}

export const Field = ({ label, hint, children }: FieldProps) => (
  <label className="flex min-w-32 flex-1 flex-col gap-1 text-sm text-muted">
    <span className="flex justify-between gap-2">
      {label}
      {hint}
    </span>
    {children}
  </label>
);
