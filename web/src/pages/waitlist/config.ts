export const WAITLIST_SECTION_IDS = ['inicio', 'contacto'] as const;

export type WaitlistSectionId = (typeof WAITLIST_SECTION_IDS)[number];

export const WAITLIST_SECTION_LABELS: Record<WaitlistSectionId, string> = {
  inicio: 'Inicio',
  contacto: 'Contacto',
};

export function isWaitlistSectionId(value: string): value is WaitlistSectionId {
  return WAITLIST_SECTION_IDS.includes(value as WaitlistSectionId);
}
