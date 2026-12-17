import type { ReactNode } from 'react';
import { cx } from './cx';

const TONES = {
  info: 'bg-accent-soft',
  ok: 'bg-ok-soft font-semibold text-ok',
  warn: 'bg-warn-soft text-warn',
  danger: 'bg-danger-soft text-danger',
};

interface AlertProps {
  tone: keyof typeof TONES;
  compact?: boolean;
  children: ReactNode;
}

export const Alert = ({ tone, compact = false, children }: AlertProps) => (
  <div
    role={tone === 'danger' ? 'alert' : undefined}
    className={cx(
      'rounded-control px-3 wrap-anywhere',
      compact ? 'min-w-36 flex-1 py-1.5 text-xs sm:min-w-56 sm:text-sm' : 'py-2.5 text-sm',
      TONES[tone],
    )}
  >
    {children}
  </div>
);
