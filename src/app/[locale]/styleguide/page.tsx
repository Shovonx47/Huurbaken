import type {Metadata} from 'next';
import {notFound} from 'next/navigation';
import {hasLocale} from 'next-intl';
import {getFormatter, getTranslations} from 'next-intl/server';

import {Button} from '@/components/Button';
import {Container} from '@/components/Container';
import {Eyebrow} from '@/components/Eyebrow';
import {Heading} from '@/components/Heading';
import {Logo} from '@/components/Logo';
import {Section} from '@/components/Section';
import {COMPANY} from '@/content/company';
import {ROUTES, type Locale} from '@/i18n/config';
import {buildMetadata} from '@/i18n/metadata';
import {routing} from '@/i18n/routing';
import {AA_NORMAL_TEXT, contrastRatio} from '@/lib/color';
import {cn} from '@/lib/utils';

type StyleguidePageProps = {
  params: Promise<{locale: string}>;
};

type PaletteEntry = {
  token: string;
  swatch: string;
  hex: string;
  roleKey:
    | 'roleInk'
    | 'roleInk2'
    | 'rolePaper'
    | 'rolePaper2'
    | 'roleStone'
    | 'roleMuted'
    | 'roleAmber'
    | 'roleAmberDeep'
    | 'roleBrick';
};

const PAPER = '#F5F1E8';
const INK = '#10303A';

/**
 * Mirrors the @theme tokens in globals.css. The swatch uses the token class so
 * the colour always comes from CSS; the hex is printed for reference.
 */
const PALETTE: readonly PaletteEntry[] = [
  {token: 'ink', swatch: 'bg-ink', hex: INK, roleKey: 'roleInk'},
  {token: 'ink-2', swatch: 'bg-ink-2', hex: '#1C4452', roleKey: 'roleInk2'},
  {token: 'paper', swatch: 'bg-paper', hex: PAPER, roleKey: 'rolePaper'},
  {token: 'paper-2', swatch: 'bg-paper-2', hex: '#ECE6D8', roleKey: 'rolePaper2'},
  {token: 'stone', swatch: 'bg-stone', hex: '#CFC8B8', roleKey: 'roleStone'},
  {token: 'muted', swatch: 'bg-muted', hex: '#5B6B70', roleKey: 'roleMuted'},
  {token: 'amber', swatch: 'bg-amber', hex: '#E9A23B', roleKey: 'roleAmber'},
  {token: 'amber-deep', swatch: 'bg-amber-deep', hex: '#B97A14', roleKey: 'roleAmberDeep'},
  {token: 'brick', swatch: 'bg-brick', hex: '#B5543A', roleKey: 'roleBrick'},
];

const TYPE_ROWS = [
  {token: 'text-display', sample: 'sampleDisplay', className: 'font-display text-display'},
  {token: 'text-title', sample: 'sampleTitle', className: 'font-display text-title'},
  {token: 'text-heading', sample: 'sampleHeading', className: 'font-display text-heading'},
  {token: 'text-lead', sample: 'sampleLead', className: 'text-lead'},
  {token: 'text-body', sample: 'sampleBody', className: 'text-body'},
  {token: 'text-small', sample: 'sampleSmall', className: 'text-small'},
] as const;

const BUTTON_ROWS = [
  {key: 'primary', variant: 'primary'},
  {key: 'secondary', variant: 'secondary'},
  {key: 'ghost', variant: 'ghost'},
] as const;

export function generateStaticParams() {
  return routing.locales.map((locale) => ({locale}));
}

export async function generateMetadata({params}: StyleguidePageProps): Promise<Metadata> {
  const {locale} = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  const t = await getTranslations({locale, namespace: 'styleguide'});

  return buildMetadata({
    locale,
    path: ROUTES.styleguide,
    title: t('title'),
    description: t('intro'),
    noindex: true,
  });
}

export default async function StyleguidePage({params}: StyleguidePageProps) {
  const {locale} = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  const t = await getTranslations({locale, namespace: 'styleguide'});
  const tCommon = await getTranslations({locale, namespace: 'common'});
  const format = await getFormatter({locale});
  const currentLocale: Locale = locale;

  return (
    <>
      <Section pad="sm" className="border-b border-stone">
        <Container>
          <Eyebrow>{tCommon('brand', {name: COMPANY.name})}</Eyebrow>
          <Heading as="h1" size="title" className="mt-4">
            {t('title')}
          </Heading>
          <p className="mt-4 max-w-[60ch] text-lead text-ink-2">{t('intro')}</p>
          <p className="mt-2 flex items-center gap-2 font-mono text-small text-muted">
            <span>{tCommon('brand', {name: COMPANY.name})}</span>
            <span aria-hidden className="h-3 w-px bg-stone" />
            <span>{currentLocale}</span>
          </p>
        </Container>
      </Section>

      <Section pad="md">
        <Container>
          <Heading as="h2" size="heading">
            {t('palette.title')}
          </Heading>
          <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {PALETTE.map((color) => {
              const candidates: Array<{
                background: string;
                labelKey: 'contrastOnPaper' | 'contrastOnInk';
                ratio: number;
              }> = [
                {
                  background: 'paper',
                  labelKey: 'contrastOnPaper',
                  ratio: contrastRatio(color.hex, PAPER),
                },
                {
                  background: 'ink',
                  labelKey: 'contrastOnInk',
                  ratio: contrastRatio(color.hex, INK),
                },
              ];

              // A colour against its own background is always 1:1; skip that row.
              const pairs = candidates.filter((pair) => pair.background !== color.token);

              return (
                <li key={color.token} className="overflow-hidden rounded-sm border border-stone">
                  <div
                    className={cn(
                      'h-24 border-b border-stone ring-1 ring-stone/50 ring-inset',
                      color.swatch,
                    )}
                  />
                  <div className="p-4">
                    <p className="font-mono text-small font-medium text-ink">{color.token}</p>
                    <p className="font-mono text-[0.6875rem] tracking-wide text-muted uppercase">
                      {color.hex}
                    </p>
                    <p className="mt-2 text-small text-ink-2">{t(`palette.${color.roleKey}`)}</p>
                    <dl className="mt-4 space-y-1 text-[0.6875rem]">
                      {pairs.map((pair) => (
                        <div key={pair.background} className="flex justify-between gap-2">
                          <dt className="text-muted">{t(`palette.${pair.labelKey}`)}</dt>
                          <dd className="font-mono text-ink">
                            {t('palette.ratio', {ratio: format.number(pair.ratio, 'ratio')})}{' '}
                            <span
                              className={cn(
                                'rounded-xs px-1 py-0.5',
                                pair.ratio >= AA_NORMAL_TEXT
                                  ? 'bg-paper-2 text-ink'
                                  : 'border border-brick text-ink',
                              )}
                            >
                              {pair.ratio >= AA_NORMAL_TEXT
                                ? t('palette.passAA')
                                : t('palette.failAA')}
                            </span>
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                </li>
              );
            })}
          </ul>
        </Container>
      </Section>

      <Section pad="md" tone="paper2" className="border-y border-stone">
        <Container>
          <Heading as="h2" size="heading">
            {t('type.title')}
          </Heading>
          <p className="mt-3 max-w-[60ch] text-body text-ink-2">{t('type.description')}</p>
          <div className="mt-8 border-t border-stone">
            {TYPE_ROWS.map((row) => (
              <div
                key={row.token}
                className="grid gap-3 border-b border-stone py-6 lg:grid-cols-12 lg:gap-8"
              >
                <p className="font-mono text-[0.6875rem] tracking-wide text-muted uppercase lg:col-span-2">
                  {row.token}
                </p>
                <p className={cn('text-ink lg:col-span-10', row.className)}>
                  {t(`type.${row.sample}`)}
                </p>
              </div>
            ))}
          </div>
        </Container>
      </Section>

      <Section pad="md">
        <Container>
          <Heading as="h2" size="heading">
            {t('buttons.title')}
          </Heading>
          <p className="mt-3 max-w-[60ch] text-body text-ink-2">{t('buttons.description')}</p>
          <div className="mt-8 border-t border-stone">
            {BUTTON_ROWS.map((row) => (
              <div
                key={row.key}
                className="grid gap-4 border-b border-stone py-6 lg:grid-cols-12 lg:items-center lg:gap-8"
              >
                <p className="font-mono text-[0.6875rem] tracking-wide text-muted uppercase lg:col-span-2">
                  {t(`buttons.${row.key}`)}
                </p>
                <div className="flex flex-wrap items-center gap-3 lg:col-span-10">
                  <Button variant={row.variant}>{tCommon('ctaOffer')}</Button>
                  <Button variant={row.variant} disabled>
                    {t('buttons.disabled')}
                  </Button>
                </div>
              </div>
            ))}
          </div>
          <p className="mt-4 max-w-[70ch] text-small text-muted">{t('buttons.statesNote')}</p>
        </Container>
      </Section>

      <Section pad="md" tone="paper2" className="border-t border-stone">
        <Container>
          <Heading as="h2" size="heading">
            {t('logo.title')}
          </Heading>
          <p className="mt-3 max-w-[60ch] text-body text-ink-2">{t('logo.description')}</p>
          <div className="mt-8 grid gap-4 lg:grid-cols-3">
            <div className="rounded-sm border border-stone bg-paper p-8">
              <p className="text-eyebrow text-muted uppercase">{t('logo.onPaper')}</p>
              <div className="mt-6">
                <Logo label={tCommon('brand', {name: COMPANY.name})} />
              </div>
            </div>
            <div className="rounded-sm border border-stone bg-ink p-8">
              <p className="text-eyebrow text-stone uppercase">{t('logo.onInk')}</p>
              <div className="mt-6">
                <Logo variant="dark" label={tCommon('brand', {name: COMPANY.name})} />
              </div>
            </div>
            <div className="flex flex-col rounded-sm border border-stone bg-paper p-8">
              <p className="text-eyebrow text-muted uppercase">{t('logo.symbolOnly')}</p>
              <div className="mt-6 flex items-center gap-6">
                <Logo
                  symbolOnly
                  label={tCommon('brand', {name: COMPANY.name})}
                  className="h-8 w-8"
                />
                <Logo
                  symbolOnly
                  label={tCommon('brand', {name: COMPANY.name})}
                  className="h-16 w-16"
                />
              </div>
            </div>
          </div>
        </Container>
      </Section>
    </>
  );
}
