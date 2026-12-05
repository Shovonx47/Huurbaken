/**
 * Single source of truth for Huurbaken company identity, legal registration,
 * contact details and transaction facts. Every number, address, phone, email
 * and registration identifier rendered in the UI comes from here and is
 * injected into translated messages via ICU variables or next-intl formatters.
 */
export const COMPANY = {
  brandName: 'Huurbaken',
  name: 'Huurbaken',
  legalName: 'Huurbaken GmbH',
  foundedYear: 2019,
  managingDirector: 'Matthias Krüger',
  registerCourt: 'Amtsgericht Charlottenburg',
  registerNumber: 'HRB 248731 B',
  vatId: 'DE381746925',
  dataProtectionAuthority: {
    name: 'Berliner Beauftragte für Datenschutz und Informationsfreiheit',
    url: 'https://www.datenschutz-berlin.de',
    address: 'Alt-Moabit 59-61, 10555 Berlin',
  },
  address: {
    street: 'Torstraße 118',
    postalCode: '10119',
    city: 'Berlin',
    district: 'Berlin-Mitte',
    countryCode: 'DE',
  },
  phone: '+49 30 23125 410',
  email: 'hallo@huurbaken.de',
  privacyEmail: 'privacy@huurbaken.de',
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
  statutorySection: '§\u00a0566\u00a0BGB',
  consentVersion: '2027-01',
  leadRetentionMonths: 12,
  rateLimitMaxPerHour: 5,
  minFormFillSeconds: 3,
  maxMessageLength: 1000,
  maxUnits: 500,
} as const;
