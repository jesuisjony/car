export const waitlistContent = {
  hero: {
    eyebrow: 'ACCESO ANTICIPADO · ARGENTINA',
    title: 'Compartí viajes urbanos con gente verificada',
    description:
      'Anotate en la lista de espera para recibir novedades cuando abramos los primeros viajes en Buenos Aires.',
    cityChip: 'Vista previa de la app',
  },
  faq: {
    eyebrow: 'FAQ',
    title: 'Preguntas frecuentes',
    description:
      'Lo esencial para sumarte al acceso anticipado y recibir novedades sin compromiso.',
    items: [
      {
        title: '¿Cuándo estará disponible?',
        description:
          'Estamos abriendo cupos por ciudad. Buenos Aires será la primera zona de pruebas.',
        expanded: true,
      },
      {
        title: '¿Para quién es Car?',
        description:
          'Para personas que ya hacen trayectos urbanos y quieren compartir asientos libres de forma ordenada.',
        expanded: true,
      },
      {
        title: '¿Cómo cuidan la seguridad?',
        description:
          'Con verificaciones manuales de identidad, teléfono, licencia y vehículo antes de habilitar viajes.',
        expanded: true,
      },
      {
        title: '¿Tiene costo anotarse?',
        description:
          'No. La lista de espera solo nos ayuda a priorizar ciudades, rutas y perfiles de uso.',
        expanded: true,
      },
    ],
  },
  contact: {
    eyebrow: 'Contacto',
    title: 'Hablemos de tu ciudad',
    description:
      'Escribinos si queres sumar tu comunidad, ofrecer viajes temprano o coordinar una alianza para el lanzamiento.',
    legalCopy:
      'Al enviar esta informacion estas de acuerdo que te contactemos por correo, WhatsApp o Telegram.',
  },
} as const;
