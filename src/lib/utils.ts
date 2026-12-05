import {clsx, type ClassValue} from 'clsx';
import {extendTailwindMerge} from 'tailwind-merge';

/**
 * tailwind-merge cannot tell our `text-*` size tokens (from `--text-*` in
 * @theme) from `text-*` colour tokens (from `--color-*`): both look like
 * `text-display` / `text-ink` to it, so a colour would silently drop the size.
 * Registering the tokens keeps `text-display text-ink` intact.
 */
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      'font-size': [
        'text-eyebrow',
        'text-small',
        'text-body',
        'text-lead',
        'text-heading',
        'text-title',
        'text-display',
      ],
      'font-family': ['font-display', 'font-sans', 'font-mono'],
    },
  },
});

/** Joins conditional class names and resolves Tailwind conflicts. */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
