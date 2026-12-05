'use client';

import {MessageCircle} from 'lucide-react';
import {useTranslations} from 'next-intl';
import type {ReactNode} from 'react';

import {COMPANY} from '@/content/company';
import {trackEvent} from '@/lib/analytics';
import {clientEnv} from '@/lib/env-client';

export function formatWhatsAppDigits(raw: string): string {
  return raw.replace(/\D/g, '');
}

type TrackedPhoneLinkProps = {
  placement: string;
  className?: string;
  children?: ReactNode;
};

export function TrackedPhoneLink({placement, className, children}: TrackedPhoneLinkProps) {
  return (
    <a
      href={`tel:${COMPANY.phone.replace(/\s+/g, '')}`}
      onClick={() => trackEvent({event: 'phone_click', placement})}
      className={className}
    >
      {children ?? COMPANY.phone}
    </a>
  );
}

type WhatsAppLinkProps = {
  placement: string;
  className?: string;
};

/**
 * Renders the WhatsApp link only when `NEXT_PUBLIC_WHATSAPP_NUMBER` is set.
 * Uses a localized prefilled message and fires a consented `whatsapp_click` event.
 */
export function WhatsAppLink({placement, className}: WhatsAppLinkProps) {
  const t = useTranslations('common');
  const rawNumber = clientEnv.NEXT_PUBLIC_WHATSAPP_NUMBER;
  if (!rawNumber) {
    return null;
  }

  const digits = formatWhatsAppDigits(rawNumber);
  if (!digits) {
    return null;
  }

  const text = encodeURIComponent(t('whatsappPrefill', {name: COMPANY.brandName}));
  const href = `https://wa.me/${digits}?text=${text}`;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => trackEvent({event: 'whatsapp_click', placement})}
      className={className}
    >
      <MessageCircle aria-hidden="true" className="size-4 shrink-0" />
      <span>{t('whatsappAction')}</span>
    </a>
  );
}
