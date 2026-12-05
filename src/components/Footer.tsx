import {getFormatter, getTranslations} from 'next-intl/server';

import {Container} from '@/components/Container';
import {Logo} from '@/components/Logo';
import {COMPANY} from '@/content/company';
import {ROUTES} from '@/i18n/config';
import {Link} from '@/i18n/navigation';
import {NAV_ITEMS} from '@/lib/nav';

const linkClass =
  'text-small text-paper transition-colors duration-300 ease-brand hover:text-amber';

export async function Footer() {
  const t = await getTranslations('footer');
  const tCommon = await getTranslations('common');
  const tNav = await getTranslations('nav');
  const format = await getFormatter();
  const year = format.dateTime(new Date(), 'year');

  return (
    <footer className="bg-ink text-paper">
      <Container className="py-16 lg:py-20">
        <div className="grid gap-12 lg:grid-cols-12 lg:gap-8">
          <div className="lg:col-span-4">
            <Logo variant="dark" label={tCommon('brand', {name: COMPANY.name})} />
            <p className="mt-6 max-w-xs text-small text-stone">{t('tagline')}</p>
          </div>

          <nav aria-label={t('companyTitle')} className="lg:col-span-2">
            <h2 className="text-eyebrow text-stone uppercase">{t('companyTitle')}</h2>
            <ul className="mt-4 space-y-2">
              {NAV_ITEMS.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className={linkClass}>
                    {tNav(item.key)}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label={t('legalTitle')} className="lg:col-span-2">
            <h2 className="text-eyebrow text-stone uppercase">{t('legalTitle')}</h2>
            <ul className="mt-4 space-y-2">
              <li>
                <Link href={ROUTES.privacy} className={linkClass}>
                  {t('privacy')}
                </Link>
              </li>
              <li>
                <Link href={ROUTES.impressum} className={linkClass}>
                  {t('impressum')}
                </Link>
              </li>
            </ul>
          </nav>

          <div className="lg:col-span-4">
            <h2 className="text-eyebrow text-stone uppercase">{t('addressTitle')}</h2>
            <address className="mt-4 space-y-4 not-italic">
              <p className="text-small whitespace-pre-line text-paper">
                {t('address', {
                  legalName: COMPANY.legalName,
                  street: COMPANY.address.street,
                  postalCode: COMPANY.address.postalCode,
                })}
              </p>
              <div className="space-y-1">
                <p className="text-eyebrow text-stone uppercase">{t('phoneLabel')}</p>
                <a href={`tel:${COMPANY.phone.replace(/\s/g, '')}`} className={linkClass}>
                  {COMPANY.phone}
                </a>
              </div>
              <div className="space-y-1">
                <p className="text-eyebrow text-stone uppercase">{t('emailLabel')}</p>
                <a href={`mailto:${COMPANY.email}`} className={linkClass}>
                  {COMPANY.email}
                </a>
              </div>
            </address>
          </div>
        </div>

        <div className="mt-16 border-t border-paper/20 pt-6 text-small text-stone">
          <p>{t('copyright', {year, company: COMPANY.legalName})}</p>
        </div>
      </Container>
    </footer>
  );
}
