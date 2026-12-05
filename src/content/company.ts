/**
 * Single source of truth for Huurbaken company identity, contact details
 * and transaction facts. Header, footer and hero facts inject these values
 * into translated messages via ICU variables.
 */
export const COMPANY = {
  name: 'Huurbaken',
  legalName: 'Huurbaken GmbH',
  address: {
    street: 'Linienstraße 128',
    postalCode: '10115',
    city: 'Berlin',
    district: 'Berlin-Mitte',
  },
  phone: '+49 30 23125 410',
  email: 'hallo@huurbaken.de',
  offerHours: 48,
  closingWeeks: {
    min: 4,
    max: 6,
  },
  commission: 0,
} as const;
