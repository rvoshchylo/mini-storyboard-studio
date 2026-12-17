import type { ButtonHTMLAttributes } from 'react';
import { cx } from './cx';

const VARIANTS = {
  default: 'border-line bg-surface enabled:hover:border-line-strong',
  ghost: 'border-line bg-transparent enabled:hover:border-line-strong',
  primary: 'border-accent-solid bg-accent-solid text-on-solid enabled:hover:opacity-90',
  approve: 'border-ok-solid bg-ok-solid text-on-solid enabled:hover:opacity-90',
};

interface ButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'className'> {
  variant?: keyof typeof VARIANTS;
  square?: boolean;
}

export const Button = ({ variant = 'default', square = false, ...props }: ButtonProps) => (
  <button
    type="button"
    className={cx(
      'inline-flex items-center justify-center gap-2 rounded-control border py-2 font-medium',
      'disabled:cursor-not-allowed disabled:opacity-45',
      square ? 'w-10' : 'px-3.5',
      VARIANTS[variant],
    )}
    {...props}
  />
);
