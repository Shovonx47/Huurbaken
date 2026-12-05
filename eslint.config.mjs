import {defineConfig, globalIgnores} from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';
import i18next from 'eslint-plugin-i18next';

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  globalIgnores([
    // Default ignores of eslint-config-next:
    '.next/**',
    'out/**',
    'build/**',
    'next-env.d.ts',
    'node_modules/**',
  ]),
  {
    files: ['src/**/*.{ts,tsx}'],
    plugins: {i18next},
    rules: {
      // Visible text in JSX must come from a messages file.
      'i18next/no-literal-string': [
        'error',
        {
          mode: 'jsx-text-only',
          message: 'Use next-intl: t("namespace.key") from messages/<locale>.json.',
          words: {exclude: ['Huurbaken']},
        },
      ],
      // Only the locale-aware navigation APIs may be used.
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: 'next/link',
              message: 'Import Link from "@/i18n/navigation": it applies the locale prefix.',
            },
            {
              name: 'next/navigation',
              message:
                'Import useRouter, usePathname, redirect and permanentRedirect from "@/i18n/navigation" instead.',
              importNames: ['useRouter', 'usePathname', 'redirect', 'permanentRedirect'],
            },
          ],
        },
      ],
    },
  },
]);

export default eslintConfig;
