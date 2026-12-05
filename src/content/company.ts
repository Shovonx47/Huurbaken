/**
 * Single source of truth for Huurbaken company identity, legal registration,
 * contact details and transaction facts. Every number, address, phone, email
 * and registration identifier rendered in the UI comes from here and is
 * injected into translated messages via ICU variables or next-intl formatters.
 */
export const COMPANY = {
  brandName: 'Huurbaken',
  name: 'Huurbaken',
  legalName: 'Huurbaken B.V.',
  foundedYear: 2019,
  managingDirector: 'Hendrik Vermeer',
  registerCourt: 'Kamer van Koophandel, Amsterdam',
  registerNumber: 'KvK 74829104',
  vatId: 'NL860129481B01',
  address: {
    street: 'Keizersgracht 482',
    postalCode: '1017 EG',
    city: 'Amsterdam',
    district: 'Amsterdam-Centrum',
    countryCode: 'NL',
  },
  phone: '+31 20 894 3120',
  email: 'hallo@huurbaken.nl',
  privacyEmail: 'privacy@huurbaken.nl',
  officeHours: {
    open: '08:30',
    close: '18:00',
  },
  offerHours: 48,
  closingWeeks: {
    min: 4,
    max: 6,
  },
  marketWeeks: {
    min: 16,
    max: 28,
  },
  commission: 0,
  unitsAcquired: 1200,
  formMinutes: 3,
  statutorySection: 'art.\u00a07:226\u00a0BW',
  consentVersion: '2026-12',
  leadRetentionMonths: 12,
  rateLimitMaxPerHour: 5,
  minFormFillSeconds: 3,
  maxMessageLength: 1000,
  maxUnits: 500,
} as const;
