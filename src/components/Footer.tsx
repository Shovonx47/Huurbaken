import { getFormatter, getTranslations } from 'next-intl/server';

import {ConsentReopenButton} from '@/components/ConsentManager';
import {Container} from '@/components/Container';
import {Logo} from '@/components/Logo';
import {ReduceMotionToggle} from '@/components/ReduceMotionToggle';
import {TrackedPhoneLink, WhatsAppLink} from '@/components/TrackedContactLink';
import {COMPANY} from '@/content/company';
import {ROUTES} from '@/i18n/config';
import {Link} from '@/i18n/navigation';
import {NAV_ITEMS} from '@/lib/nav';
import {cn} from '@/lib/utils';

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
      <Container className="pt-12 pb-[max(3rem,env(safe-area-inset-bottom))] lg:pt-16">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-12 lg:gap-8">
          <div className="sm:col-span-2 lg:col-span-4">
            <Logo variant="dark" label={tCommon('brand', { name: COMPANY.name })} />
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
                <Link href={ROUTES.legalNotice} className={linkClass}>
                  {t('legalNotice')}
                </Link>
              </li>
            </ul>
          </nav>

          <div className="sm:col-span-2 lg:col-span-4">
            <h2 className="text-eyebrow text-stone uppercase">{t('addressTitle')}</h2>
            <address className="mt-4 space-y-4 not-italic">
              <p className="text-small whitespace-pre-line text-paper">
                {t('address', {
                  name: COMPANY.brandName,
                  street: COMPANY.address.street,
                  postalCode: COMPANY.address.postalCode,
                })}
              </p>
              <div className="space-y-1">
                <p className="text-eyebrow text-stone uppercase">{t('phoneLabel')}</p>
                <TrackedPhoneLink placement="footer" className={linkClass} />
              </div>
              <div className="space-y-1">
                <p className="text-eyebrow text-stone uppercase">{t('emailLabel')}</p>
                <a href={`mailto:${COMPANY.email}`} className={linkClass}>
                  {COMPANY.email}
                </a>
              </div>
              <WhatsAppLink
                placement="footer"
                className={cn(linkClass, 'inline-flex items-center gap-2')}
              />
            </address>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-paper/20 pt-6 text-small text-stone sm:flex-row sm:items-center">
          <p className="text-pretty">{t('copyright', { year, company: COMPANY.brandName })}</p>
          <div className="flex flex-wrap items-center gap-x-6">
            <ConsentReopenButton className={linkClass} />
            <ReduceMotionToggle label={t('reduceMotion')} />
          </div>
        </div>
      </Container>
    </footer>
  );
}
