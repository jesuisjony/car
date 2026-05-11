import { Elysia, t } from 'elysia';

import { auth } from '../auth/better-auth';

async function resolveSessionUserId(request: Request): Promise<string | null> {
  const session = await auth.api.getSession({ headers: request.headers });
  return session?.user.id ?? null;
}

const mockUsers = new Map([
  [
    'user-cecilia',
    {
      id: 'user-cecilia',
      name: 'Cecilia Greirson',
      email: 'cecilia@example.com',
      phone: '+54 11 1234 5678',
      initials: 'CG',
      location: 'Palermo, Buenos Aires',
      rating: 4.9,
      tripCount: 27,
      bio: 'Viajo seguido hacia Retiro y Aeroparque. Coordino el punto de encuentro por mensaje antes de salir.',
      role: 'both',
      vehicle: { brand: 'Toyota', model: 'Corolla', year: 2019 },
    },
  ],
  [
    'user-manuel',
    {
      id: 'user-manuel',
      name: 'Manuel Belgrano',
      email: 'manuel@example.com',
      phone: '+54 11 8765 4321',
      initials: 'MB',
      location: 'Retiro, Buenos Aires',
      rating: 4.7,
      tripCount: 43,
      bio: 'Conductor responsable con más de 5 años de experiencia en viajes de larga distancia.',
      role: 'driver',
      vehicle: { brand: 'Volkswagen', model: 'Amarok', year: 2021 },
    },
  ],
  [
    'user-lucia',
    {
      id: 'user-lucia',
      name: 'Lucía Herrera',
      email: 'lucia@example.com',
      phone: '+54 11 5555 9999',
      initials: 'LH',
      location: 'La Plata, Buenos Aires',
      rating: 4.8,
      tripCount: 15,
      bio: 'Estudiante de medicina. Viajo seguido a Córdoba y Rosario.',
      role: 'driver',
      vehicle: { brand: 'Fiat', model: 'Cronos', year: 2020 },
    },
  ],
  [
    'user-marcos',
    {
      id: 'user-marcos',
      name: 'Marcos Díaz',
      email: 'marcos@example.com',
      phone: '+54 11 7777 3333',
      initials: 'MD',
      location: 'Rosario, Santa Fe',
      rating: 4.6,
      tripCount: 8,
      bio: 'Viajo seguido a la costa. Siempre puntual y con buena onda.',
      role: 'passenger',
    },
  ],
]);

const mockVerifications = new Map([
  [
    'user-cecilia',
    [
      { label: 'Identidad validada', done: true },
      { label: 'Teléfono verificado', done: true },
      { label: 'Licencia de conducir', done: true },
      { label: 'Vehículo verificado', done: false },
      { label: 'Antecedentes penales', done: false },
    ],
  ],
  [
    'user-manuel',
    [
      { label: 'Identidad validada', done: true },
      { label: 'Teléfono verificado', done: true },
      { label: 'Licencia de conducir', done: true },
      { label: 'Vehículo verificado', done: true },
      { label: 'Antecedentes penales', done: true },
    ],
  ],
]);

export const usersRoutes = new Elysia({ prefix: '/users' })
  .get('/me', async ({ request, status }) => {
    const userId = await resolveSessionUserId(request);

    if (!userId) {
      return status(401, { message: 'Unauthorized' });
    }

    const user = mockUsers.get(userId) ?? mockUsers.get('user-cecilia');
    return { user };
  })
  .get(
    '/:id',
    async ({ params, status }) => {
      const user = mockUsers.get(params.id);

      if (!user) {
        return status(404, { message: 'User not found' });
      }

      return { user };
    },
    {
      params: t.Object({
        id: t.String({ minLength: 1 }),
      }),
    },
  )
  .get(
    '/:id/verifications',
    async ({ params, status }) => {
      const user = mockUsers.get(params.id);

      if (!user) {
        return status(404, { message: 'User not found' });
      }

      const verifications = mockVerifications.get(params.id) ?? [
        { label: 'Identidad validada', done: false },
        { label: 'Teléfono verificado', done: false },
        { label: 'Licencia de conducir', done: false },
        { label: 'Vehículo verificado', done: false },
        { label: 'Antecedentes penales', done: false },
      ];

      return { verifications };
    },
    {
      params: t.Object({
        id: t.String({ minLength: 1 }),
      }),
    },
  );
