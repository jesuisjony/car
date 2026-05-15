export const waitlistContent = {
  hero: {
    eyebrow: 'Acceso anticipado',
    title: 'Obten acceso anticipado a la app',
    description:
      'Te avisamos cuando la app este lista para que puedas ofrecer o buscar viajes en toda Argentina.',
    cityChip: 'Buenos Aires, Pinamar, Santa Fe, entre otros.',
  },
  faq: {
    eyebrow: 'FAQ',
    title: 'Preguntas frecuentes',
    description:
      'Lo esencial para sumarte al acceso anticipado y recibir novedades cuando abramos nuevas ciudades.',
    items: [
      {
        title: 'Que es Car?',
        description:
          'Car es una app para compartir viajes entre ciudades de Argentina. Podes buscar un asiento disponible o publicar los lugares libres de tu viaje.',
        expanded: true,
      },
      {
        title: 'Por que Car?',
        description:
          'Porque los viajes pueden salir mas baratos para pasajeros y mas convenientes para conductores: cobras por los asientos disponibles en un viaje que ya ibas a hacer.',
        expanded: true,
      },
      {
        title: 'Es seguro Car?',
        description:
          'Vamos a usar verificacion manual de DNI, selfie, vehiculo y patente, perfiles revisados, datos de viaje visibles y canales de soporte para reportar cualquier problema.',
        expanded: true,
      },
      {
        title: 'Por que pedimos tu ciudad?',
        description:
          'Usamos tu ciudad para priorizar las primeras rutas y avisarte cuando abramos demanda cerca tuyo.',
        expanded: false,
      },
      {
        title: 'Sirve para conductores y pasajeros?',
        description:
          'Si. Car esta pensado para personas que buscan un asiento y para conductores que quieren aprovechar lugares libres.',
        expanded: false,
      },
      {
        title: 'Anotarme tiene costo?',
        description: 'No. La lista de acceso anticipado es gratuita.',
        expanded: false,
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
