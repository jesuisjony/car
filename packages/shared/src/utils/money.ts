const DEFAULT_ARS_LOCALE = 'es-AR';

export function centsToArs(cents: number, locale = DEFAULT_ARS_LOCALE): string {
  const ars = cents / 100;
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 2,
  }).format(ars);
}
