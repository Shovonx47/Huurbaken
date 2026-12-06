import type {Metadata} from 'next';
import {notFound} from 'next/navigation';
import {hasLocale} from 'next-intl';
import {getFormatter, getTranslations} from 'next-intl/server';

import {Accordion} from '@/components/Accordion';
import {Button} from '@/components/Button';
import {ComparisonTable} from '@/components/ComparisonTable';
import {Container} from '@/components/Container';
import {CtaBand} from '@/components/CtaBand';
import {DurationBars} from '@/components/DurationBars';
import {Eyebrow} from '@/components/Eyebrow';
import {Heading} from '@/components/Heading';
import {Logo} from '@/components/Logo';
import {Quote} from '@/components/Quote';
import {Section} from '@/components/Section';
import {StatStrip} from '@/components/StatStrip';
import {StyleguideMotionLab} from '@/components/StyleguideMotionLab';
import {COMPANY} from '@/content/company';
import {ROUTES, type Locale} from '@/i18n/config';
import {buildMetadata} from '@/i18n/metadata';
import {routing} from '@/i18n/routing';
import {AA_NORMAL_TEXT, contrastRatio} from '@/lib/color';
import {buildComparisonData} from '@/lib/comparison';
import {RICH_TEXT} from '@/lib/rich';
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

  const [t, tCommon, tHome, tTable] = await Promise.all([
    getTranslations({locale, namespace: 'styleguide'}),
    getTranslations({locale, namespace: 'common'}),
    getTranslations({locale, namespace: 'home'}),
    getTranslations({locale, namespace: 'home.comparison.table'}),
  ]);
  const format = await getFormatter({locale});
  const currentLocale: Locale = locale;

  const sampleStats = [
    {label: tHome('stats.offerLabel'), kind: 'integer' as const, value: COMPANY.offerHours},
    {label: tHome('stats.commissionLabel'), kind: 'percent' as const, value: COMPANY.commission},
    {
      label: tHome('stats.closingLabel'),
      kind: 'range' as const,
      value: COMPANY.closingWeeks.min,
      maxValue: COMPANY.closingWeeks.max,
    },
    {
      label: tHome('stats.unitsLabel', {year: String(COMPANY.foundedYear)}),
      kind: 'plus' as const,
      value: COMPANY.unitsAcquired,
    },
  ];

  const sampleBars = [
    {
      id: 'sg-market',
      label: tHome('comparison.bars.marketLabel'),
      valueLabel: tHome('comparison.bars.marketValue', {
        min: COMPANY.marketWeeks.min,
        max: COMPANY.marketWeeks.max,
      }),
      proportion: 1,
    },
    {
      id: 'sg-huurbaken',
      label: tHome('comparison.bars.huurbakenLabel', {name: COMPANY.name}),
      valueLabel: tHome('comparison.bars.huurbakenValue', {
        min: COMPANY.closingWeeks.min,
        max: COMPANY.closingWeeks.max,
      }),
      proportion: COMPANY.closingWeeks.max / COMPANY.marketWeeks.max,
      highlight: true,
    },
  ];

  const sampleTable = buildComparisonData(tTable);

  const sampleFaq = [
    {
      id: tHome('faq.items.q1.id'),
      question: tHome('faq.items.q1.question'),
      answer: tHome('faq.items.q1.answer', {hours: COMPANY.offerHours}),
    },
    {
      id: tHome('faq.items.q2.id'),
      question: tHome('faq.items.q2.question'),
      answer: tHome('faq.items.q2.answer', {
        name: COMPANY.name,
        section: COMPANY.statutorySection,
      }),
    },
  ];

  return (
    <>
      <Section pad="sm" className="border-b border-stone pt-[var(--spacing-page-top)]">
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

      <Section pad="sm">
        <Container>
          <StyleguideMotionLab />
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
                <p className="font-mono text-[0.6875rem] tracking-wide text-ink-2 uppercase lg:col-span-2">
                  {row.token}
                </p>
                <p className={cn('min-w-0 break-words text-ink lg:col-span-10', row.className)}>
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
          <div className="mt-8 grid gap-4 md:grid-cols-3">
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

      <Section pad="lg" className="border-t border-stone">
        <Container>
          <Heading as="h2" size="heading">
            {t('components.title')}
          </Heading>
          <p className="mt-3 max-w-[65ch] text-body text-ink-2">{t('components.description')}</p>

          <div className="mt-12 space-y-14">
            <div className="space-y-4">
              <h3 className="text-eyebrow text-muted uppercase">{t('components.statLabel')}</h3>
              <StatStrip items={sampleStats} />
            </div>

            <div className="space-y-4">
              <h3 className="text-eyebrow text-muted uppercase">{t('components.barsLabel')}</h3>
              <DurationBars items={sampleBars} className="max-w-[68ch]" />
            </div>

            <div className="space-y-4">
              <h3 className="text-eyebrow text-muted uppercase">{t('components.tableLabel')}</h3>
              <ComparisonTable
                caption={sampleTable.caption}
                headers={sampleTable.headers}
                rows={sampleTable.rows.slice(0, 3)}
              />
            </div>

            <div className="space-y-4">
              <h3 className="text-eyebrow text-muted uppercase">{t('components.quoteLabel')}</h3>
              <Quote
                quote={tHome('testimonials.items.q1.quote')}
                author={tHome('testimonials.items.q1.author')}
                meta={tHome('testimonials.items.q1.meta')}
                className="max-w-[52ch]"
              />
            </div>

            <div className="space-y-4">
              <h3 className="text-eyebrow text-muted uppercase">
                {t('components.accordionLabel')}
              </h3>
              <Accordion
                items={sampleFaq}
                defaultOpenIds={[sampleFaq[0].id]}
                className="max-w-[72ch]"
              />
            </div>

            <div className="space-y-4">
              <h3 className="text-eyebrow text-muted uppercase">{t('components.ctaLabel')}</h3>
              <div className="overflow-hidden rounded-sm border border-stone">
                <CtaBand
                  eyebrow={tHome('cta.eyebrow')}
                  heading={tHome.rich('cta.heading', RICH_TEXT)}
                  body={tHome('cta.body', {hours: COMPANY.offerHours})}
                  ctaLabel={tCommon('ctaOffer')}
                  phoneLabel={tHome('cta.phoneLabel')}
                  tone="ink"
                />
              </div>
            </div>
          </div>
        </Container>
      </Section>
    </>
  );
}
