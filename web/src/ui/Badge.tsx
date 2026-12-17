import type { ReactNode } from 'react';
import { cx } from './cx';

const TONES = {
  outline: 'border-line bg-surface font-normal text-muted',
  neutral: 'border-transparent bg-soft text-muted',
  accent: 'border-transparent bg-accent-soft text-accent',
  ok: 'border-transparent bg-ok-soft text-ok',
  okSolid: 'border-transparent bg-ok-solid text-on-solid',
  warn: 'border-transparent bg-warn-soft text-warn',
  danger: 'border-transparent bg-danger-soft text-danger',
};

export type BadgeTone = keyof typeof TONES;

interface BadgeProps {
  tone: BadgeTone;
  href?: string;
  children: ReactNode;
}

export function Badge({ tone, href, children }: BadgeProps) {
  const className = cx('rounded-full border px-2.5 py-0.5 text-xs font-semibold', TONES[tone]);
  return href ? (
    <a className={cx(className, 'hover:underline')} href={href}>
      {children}
    </a>
  ) : (
    <span className={className}>{children}</span>
  );
}
