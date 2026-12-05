import {cva, type VariantProps} from 'class-variance-authority';
import type {ComponentProps} from 'react';

import {Link} from '@/i18n/navigation';
import {cn} from '@/lib/utils';

/**
 * Buttons are rectangles with hairline borders and small radii — the same
 * language as the rest of the page. Amber is the only filled colour.
 */
export const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 rounded-sm border text-center font-medium transition-colors duration-300 ease-brand disabled:cursor-not-allowed disabled:opacity-45',
  {
    variants: {
      variant: {
        primary: 'border-amber bg-amber text-ink hover:border-ink hover:bg-ink hover:text-paper',
        secondary: 'border-stone bg-transparent text-ink hover:border-ink hover:bg-paper-2',
        ghost: 'border-transparent bg-transparent text-ink hover:bg-paper-2',
      },
      size: {
        sm: 'px-4 py-2 text-small',
        md: 'px-6 py-3 text-body',
        lg: 'px-7 py-4 text-lead',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  },
);

type ButtonProps = ComponentProps<'button'> & VariantProps<typeof buttonVariants>;

export function Button({className, variant, size, type = 'button', ...props}: ButtonProps) {
  return (
    <button type={type} className={cn(buttonVariants({variant, size}), className)} {...props} />
  );
}

type ButtonLinkProps = Omit<ComponentProps<typeof Link>, 'className'> &
  VariantProps<typeof buttonVariants> & {
    className?: string;
  };

/** The link form of a button: same variants, locale-aware navigation. */
export function ButtonLink({className, variant, size, ...props}: ButtonLinkProps) {
  return <Link className={cn(buttonVariants({variant, size}), className)} {...props} />;
}
