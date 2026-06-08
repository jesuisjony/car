import type { Concept, Lesson } from './models';

const lessons: Lesson[] = [
  {
    id: 'start-here',
    level: 'foundation',
    title: 'Start Here: What Software Is',
    goal: 'Understand the basic pieces before learning routes, models, and business logic.',
    mentalModel:
      'Software is instructions for a computer. In this ride-sharing app, the instructions help drivers publish trips, passengers search trips, payments move money, and the server remember what happened.',
    carFiles: ['app/src', 'api/src', 'packages/shared/src'],
    flow: [
      {
        label: 'User',
        file: 'driver or passenger',
        explanation:
          'A person wants something, like publishing a trip from Buenos Aires to La Plata.',
      },
      {
        label: 'Screen',
        file: 'app/src',
        explanation:
          'The screen is what the user sees. It has text, inputs, buttons, and trip cards.',
      },
      {
        label: 'Code',
        file: 'files ending in .ts or .tsx',
        explanation:
          'Code is the written instructions that say what should happen when the user taps a button.',
      },
      {
        label: 'Server',
        file: 'api/src',
        explanation:
          'The server is a program that answers the app. It checks rules and stores important data.',
      },
      {
        label: 'Data',
        file: 'database',
        explanation: 'Data is saved information, like users, trips, seats, reviews, and payments.',
      },
    ],
    codeExamples: [
      {
        title: 'Plain example',
        language: 'text',
        code: `Passenger opens the app
-> passenger searches for trips
-> app asks the server for nearby trips
-> server checks saved trips
-> server sends trip results back
-> app shows trip cards`,
        explanation: [
          'This is the whole idea of full stack development.',
          'Frontend means the app screen the user sees.',
          'Backend means the server that checks rules and gives answers.',
          'Data means the saved information the server uses.',
        ],
      },
      {
        title: 'Tiny code idea',
        language: 'ts',
        code: `const availableSeats = 3;

if (availableSeats > 0) {
  showRequestSeatButton();
}`,
        explanation: [
          'const availableSeats = 3 means we store the number 3 under a useful name.',
          'if means: only do the next thing when the condition is true.',
          'This example says: show the passenger a request button only if there are seats.',
        ],
      },
    ],
    exercise:
      'In your own words, write what happens when a passenger searches for a trip. Use this format: user -> screen -> server -> data -> screen.',
    quiz: {
      question: 'In the ride-sharing app, what is the server responsible for?',
      options: [
        'Only choosing colors',
        'Checking rules and answering the app',
        'Being the button the user taps',
        'Replacing the passenger',
      ],
      answerIndex: 1,
      explanation:
        'The server answers the app, checks rules, and works with saved data like trips, users, seats, and payments.',
    },
  },
  {
    id: 'map-the-project',
    level: 'foundation',
    title: 'Map The Project',
    goal: 'Learn what each folder does in the ride-sharing app.',
    mentalModel:
      'Think of the app like a team. The mobile app talks to the user, the API makes decisions, shared code defines the rules, and integrations talk to outside companies.',
    carFiles: [
      'app/src',
      'api/src/modules',
      'packages/shared/src',
      'packages/integrations/src',
      'packages/ui/src',
    ],
    flow: [
      {
        label: 'Mobile/Web App',
        file: 'app/src',
        explanation:
          'This is what the rider or driver sees: screens, buttons, forms, language text, and API calls.',
      },
      {
        label: 'API',
        file: 'api/src/modules',
        explanation:
          'This is the server. It checks who the user is, receives requests, applies rules, and talks to data.',
      },
      {
        label: 'Shared',
        file: 'packages/shared/src',
        explanation:
          'This is the common rulebook. Both the app and API use it to agree on data shapes.',
      },
      {
        label: 'Integrations',
        file: 'packages/integrations/src',
        explanation:
          'This is where outside services live, like payments, maps, routing, identity checks, or country-specific providers.',
      },
    ],
    codeExamples: [
      {
        title: 'Monorepo shape',
        language: 'text',
        code: `car/
  app/                  Expo app for mobile and web
  api/                  Elysia backend
  packages/shared/      contracts, schemas, types
  packages/ui/          reusable UI primitives
  packages/integrations/provider adapters`,
        explanation: [
          'Use app/ when the driver or passenger sees or taps something.',
          'Use api/ when the server needs to check rules, save data, or answer the app.',
          'Use packages/shared/ when both app and api need the same data rule.',
          'Use packages/integrations/ when code talks to an outside service like payments or routing.',
        ],
      },
    ],
    exercise:
      'Open one file from app, api, shared, and integrations. For each one, write: this file helps the ride-sharing app by...',
    quiz: {
      question: 'Where should a dLocal payout adapter belong?',
      options: ['app/src', 'api/src/modules/trips', 'packages/integrations', 'packages/ui'],
      answerIndex: 2,
      explanation:
        'Payment-provider code belongs in integrations because the app should not know dLocal details. The API can call a simple payment helper.',
    },
  },
  {
    id: 'request-lifecycle',
    level: 'architecture',
    title: 'Trace A Request',
    goal: 'Follow what happens when a driver publishes a trip.',
    mentalModel:
      'A feature is a chain. The driver taps a button, the app sends trip data, the API checks it, the server saves it, and the app shows the result.',
    carFiles: [
      'app/src/lib/trips.ts',
      'app/src/lib/api.ts',
      'api/src/modules/trips/routes.ts',
      'api/src/modules/trips/offers.service.ts',
      'packages/shared/src/schemas/trips.ts',
    ],
    flow: [
      {
        label: 'User action',
        file: 'app screen',
        explanation: 'A driver enters origin, destination, seats, price, and taps publish.',
      },
      {
        label: 'Frontend API function',
        file: 'app/src/lib/trips.ts',
        explanation: 'The app turns the form into JSON and sends it to the server.',
      },
      {
        label: 'API request helper',
        file: 'app/src/lib/api.ts',
        explanation:
          'This helper sends the request the same way every time, including login info and error handling.',
      },
      {
        label: 'Backend route',
        file: 'api/src/modules/trips/routes.ts',
        explanation:
          'The route is the server door. It receives the publish-trip request and sends it to the right code.',
      },
      {
        label: 'Business service',
        file: 'api/src/modules/trips/offers.service.ts',
        explanation:
          'The service checks the app rules, like whether the trip data is valid and can be saved.',
      },
      {
        label: 'Shared contract',
        file: 'packages/shared/src/schemas/trips.ts',
        explanation: 'The schema says what trip data must look like before the server accepts it.',
      },
    ],
    codeExamples: [
      {
        title: 'Frontend create function',
        language: 'ts',
        code: `export function createTrip(input: TripPublishInput): Promise<TripPublishResponse> {
  return apiRequest<TripPublishResponse>('/trips/offers', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}`,
        explanation: [
          'The screen does not save the trip directly. It asks the API to do it.',
          'The input is the trip form data: cities, seats, price, date, and preferences.',
          'The response tells the app what trip was created so the UI can show success.',
        ],
      },
      {
        title: 'Request helper responsibility',
        language: 'ts',
        code: `export async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(\`\${API_BASE_URL}\${path}\`, {
    ...init,
    credentials: 'include',
    headers,
  });

  if (!response.ok) {
    throw new ApiRequestError({ message, statusCode: response.status });
  }

  return (await response.json()) as T;
}`,
        explanation: [
          'Instead of writing fetch logic in every screen, the app uses one helper.',
          'If publishing fails, the helper turns the server error into one app error format.',
          'The <T> means the caller can say: I expect a TripPublishResponse back.',
        ],
      },
    ],
    exercise:
      'Pick one button in the ride-sharing app, like publish trip or search trips. Write the path from button -> app function -> API route -> service.',
    quiz: {
      question: 'Why should the frontend use apiRequest instead of raw fetch everywhere?',
      options: [
        'Because fetch is not allowed in Expo',
        'To centralize auth, errors, tracing, and response parsing',
        'To make the backend unnecessary',
        'To avoid TypeScript',
      ],
      answerIndex: 1,
      explanation:
        'Because every screen needs the same basics: send login info, parse JSON, and show useful errors when something fails.',
    },
  },
  {
    id: 'models-and-contracts',
    level: 'backend',
    title: 'Models And Contracts',
    goal: 'Learn how the app knows what trip data is allowed.',
    mentalModel:
      'A model is the shape of something in the app. A contract is the promise between app and API. A schema checks real data before trusting it.',
    carFiles: ['packages/shared/src/schemas/trips.ts', 'packages/shared/src/types/domain.ts'],
    flow: [
      {
        label: 'Raw input',
        file: 'HTTP request body',
        explanation:
          'The server receives trip data from the app, but it must check it before trusting it.',
      },
      {
        label: 'Zod schema',
        file: 'packages/shared/src/schemas/trips.ts',
        explanation:
          'The schema checks things like: seats must be 1 to 8, price must be positive, date must be valid.',
      },
      {
        label: 'TypeScript type',
        file: 'TripPublishInput',
        explanation:
          'The TypeScript type helps you while coding because your editor knows the trip fields.',
      },
      {
        label: 'Business logic',
        file: 'api/src/modules/trips',
        explanation:
          'After validation, the service can safely use the trip data to publish the ride.',
      },
    ],
    codeExamples: [
      {
        title: 'Trip publish schema',
        language: 'ts',
        code: `export const tripPublishSchema = z.object({
  originCity: z.string().min(2),
  destinationCity: z.string().min(2),
  departureAt: z.string().datetime(),
  seatPriceArsCents: z.number().int().positive(),
  availableSeats: z.number().int().min(1).max(8),
  tripPreferences: tripPreferencesSchema.default(defaultTripPreferences),
});

export type TripPublishInput = z.infer<typeof tripPublishSchema>;`,
        explanation: [
          'If seats is 0 or 100, the schema rejects it.',
          'The app and API share the same trip shape, so they do not disagree.',
          'Price is stored in cents, like 125000 cents for ARS 1,250, to avoid money rounding bugs.',
        ],
      },
    ],
    exercise:
      'Imagine drivers can set maxDetourMinutes. Decide: is it a number? What is the minimum? What is the maximum? Which form and API route need it?',
    quiz: {
      question: 'Why does this project keep schemas in packages/shared?',
      options: [
        'So frontend and backend can reuse the same contract',
        'So the API can skip validation',
        'So CSS can import schemas',
        'So database queries run faster',
      ],
      answerIndex: 0,
      explanation:
        'Because the app and API both need the same trip rules. If one side changes, the other side should know.',
    },
  },
  {
    id: 'routes-and-services',
    level: 'backend',
    title: 'Routes And Business Logic',
    goal: 'Learn the difference between a server door and the real app rules.',
    mentalModel:
      'A route is the door where a request enters. A service is the worker that does the real job, like publishing a trip or checking available seats.',
    carFiles: ['api/src/modules/trips/routes.ts', 'api/src/modules/trips/offers.service.ts'],
    flow: [
      {
        label: 'Route',
        file: 'routes.ts',
        explanation:
          'This says which URL the app can call, like GET /trips/upcoming or POST /trips/offers.',
      },
      {
        label: 'Auth',
        file: 'auth/session',
        explanation:
          'This checks which user is logged in. A driver should publish trips only as themselves.',
      },
      {
        label: 'Validation',
        file: '@car/shared schema',
        explanation: 'This rejects bad trip data before the app tries to save it.',
      },
      {
        label: 'Service',
        file: 'offers.service.ts',
        explanation:
          'This does the real work: checks rules, saves or reads data, and returns the result.',
      },
    ],
    codeExamples: [
      {
        title: 'Route shape',
        language: 'ts',
        code: `export const tripsRoutes = new Elysia({ prefix: '/trips' })
  .get('/upcoming', async ({ request }) => {
    const user = await getSessionUserFromRequest(request);
    return listProfileTrips(user.id, 'upcoming');
  })
  .post('/offers', async ({ body, request }) => {
    const user = await getSessionUserFromRequest(request);
    const input = tripPublishSchema.parse(body);
    return publishTripOffer(user.id, input);
  });`,
        explanation: [
          "GET /upcoming means: give me this user's upcoming trips.",
          'POST /offers means: publish a new trip offer.',
          'The route checks who the user is and validates the trip data.',
          'The service does the real publish-trip work.',
        ],
      },
    ],
    exercise:
      'Design cancel trip. Example: PATCH /trips/:id/cancel. What should the API check before canceling? Who is allowed to cancel?',
    quiz: {
      question: 'What is the biggest smell in a route file?',
      options: [
        'The route imports shared schemas',
        'The route has a prefix',
        'The route contains large business workflows and database details',
        'The route returns JSON',
      ],
      answerIndex: 2,
      explanation:
        'If the route has all the trip rules, it becomes messy. Put the rules in a service so they are easier to read and test.',
    },
  },
  {
    id: 'frontend-state',
    level: 'frontend',
    title: 'Frontend State And Data Fetching',
    goal: 'Understand how screens show trip data without becoming confusing.',
    mentalModel:
      'The screen has two kinds of changing data: data from the server, like nearby trips, and local screen data, like typed search text.',
    carFiles: ['app/src/lib/trips.ts', 'app/src/store', 'app/src/i18n'],
    flow: [
      {
        label: 'Screen',
        file: 'app/src',
        explanation:
          'The screen shows buttons, trip cards, forms, and reacts when the user taps or types.',
      },
      {
        label: 'Hook',
        file: 'useNearbyTrips',
        explanation:
          'The hook asks the API for trip data and tells the screen if it is loading or failed.',
      },
      {
        label: 'API helper',
        file: 'apiRequest',
        explanation: 'This helper sends the request to the API the same way every time.',
      },
      {
        label: 'Render',
        file: 'component tree',
        explanation:
          'The screen decides what to show: spinner, no trips, error message, or trip results.',
      },
    ],
    codeExamples: [
      {
        title: 'React Query hook',
        language: 'ts',
        code: `export function useNearbyTrips(params?: {
  latitude?: number;
  longitude?: number;
  radiusMeters?: number;
  enabled?: boolean;
}) {
  const latitude = params?.latitude ?? defaultNearbyTripsSearch.latitude;

  return useQuery({
    queryKey: ['trips', 'nearby', latitude, longitude, radiusMeters],
    queryFn: () => fetchNearbyTrips({ latitude, longitude, radiusMeters }),
    enabled,
    staleTime: queryStaleTimes.nearbyTrips,
  });
}`,
        explanation: [
          'queryKey is the label for cached data. Nearby trips for Palermo and nearby trips for La Plata are different cached data.',
          'queryFn is the function that actually asks the API for nearby trips.',
          'enabled means do not search yet if the screen does not have enough information.',
          'staleTime means how long the app can reuse old trip results before asking again.',
        ],
      },
    ],
    exercise:
      'Choose a trip search screen. Write two lists: data from API, like nearby trips; and local UI data, like search text or selected date.',
    quiz: {
      question: 'What belongs in server state?',
      options: [
        'Whether a dropdown is open',
        'The text currently typed in a search box',
        'Nearby trips returned by the backend',
        'The selected tab index only',
      ],
      answerIndex: 2,
      explanation:
        'Nearby trips come from the API. The app can show and cache them, but the server owns the real trip data.',
    },
  },
  {
    id: 'practice-like-a-job',
    level: 'practice',
    title: 'Practice Like A Job Task',
    goal: 'Practice like a real junior full stack engineer.',
    mentalModel:
      'A real task usually touches a few files. Start small: add the data rule, add the API route, add the app call, then show it in the UI.',
    carFiles: ['packages/shared', 'api/src/modules', 'app/src/lib', 'app/src'],
    flow: [
      {
        label: 'Define behavior',
        file: 'issue or notes',
        explanation:
          'Write the user action in simple words, like: passenger can request one seat on a trip.',
      },
      {
        label: 'Update contract',
        file: 'packages/shared',
        explanation: 'Decide what data the app sends to the API, like tripId and requestedSeats.',
      },
      {
        label: 'Implement backend',
        file: 'api/src/modules',
        explanation: 'Add the API URL and the server rule, like seats must be available.',
      },
      {
        label: 'Implement frontend',
        file: 'app/src',
        explanation: 'Add the button or form in the app, then show loading, success, or error.',
      },
      {
        label: 'Verify',
        file: 'tests/manual QA',
        explanation:
          'Try the feature and write what you checked, like successful request and not-enough-seats error.',
      },
    ],
    codeExamples: [
      {
        title: 'Vertical slice checklist',
        language: 'text',
        code: `Feature: Passenger requests a seat
1. Add request schema in packages/shared
2. Add POST /trips/:id/seat-requests in api
3. Add service rule: seats must be available
4. Add frontend api function
5. Add button and loading/error states
6. Add tests or manual verification notes`,
        explanation: [
          'This is one small feature from button to server rule.',
          'It feels like real work because you touch frontend, backend, and shared data.',
          'Small tasks are easier to finish and explain than huge rewrites.',
        ],
      },
    ],
    exercise:
      'Pick a small feature, like passenger requests a seat. Write the six-step plan first. Then only add the shared schema and API route.',
    quiz: {
      question: 'What is a vertical slice?',
      options: [
        'A CSS layout technique',
        'A small feature implemented across every needed layer',
        'A database-only migration',
        'A backend-only route',
      ],
      answerIndex: 1,
      explanation:
        'It is one small feature that goes through the app, API, shared data rules, and business rules.',
    },
  },
];

export function listLessons(): Lesson[] {
  return lessons;
}

export function findLessonById(id: string): Lesson | undefined {
  return lessons.find((lesson) => lesson.id === id);
}

const concepts: Concept[] = [
  {
    term: 'Software',
    plainEnglish: 'Software is instructions for a computer.',
    whyItMatters:
      'Every app is made of instructions. The instructions say what to show, what to save, and what to do when the user taps something.',
    carExample:
      'The ride-sharing software tells the app how to show trips, how to publish trips, and how to request seats.',
    tinyExample: 'If passenger taps Search -> show matching trips.',
  },
  {
    term: 'App',
    plainEnglish: 'An app is software the user opens and uses.',
    whyItMatters: 'The app is the part people judge first because it is what they see and touch.',
    carExample: 'The car app lets a passenger search trips and lets a driver publish trips.',
    tinyExample: 'Open app -> choose origin -> choose destination -> search.',
  },
  {
    term: 'Website',
    plainEnglish: 'A website is an app that runs in a browser like Chrome or Safari.',
    whyItMatters: 'Web development means building screens people use through a browser.',
    carExample:
      'The car project has web experiences for marketing and can run the Expo app on web too.',
    tinyExample: 'Browser opens http://127.0.0.1:4110 and shows this learning site.',
  },
  {
    term: 'UI',
    plainEnglish: 'UI means user interface. It is everything the user sees and touches.',
    whyItMatters: 'If the UI is confusing, users cannot use the app even if the backend works.',
    carExample:
      'Trip cards, publish buttons, search inputs, profile settings, and loading messages are UI.',
    tinyExample: 'A blue Search button is UI.',
  },
  {
    term: 'Code File',
    plainEnglish: 'A code file is a document with instructions for the app.',
    whyItMatters: 'A project is split into files so humans can find and change one part at a time.',
    carExample: '`app/src/lib/trips.ts` contains trip-related frontend instructions.',
    tinyExample: 'trips.ts = code about trips.',
  },
  {
    term: 'Function',
    plainEnglish: 'A function is a named set of instructions you can reuse.',
    whyItMatters:
      'Functions keep code organized. Instead of repeating steps, you give the steps a name.',
    carExample: '`createTrip(input)` is a function that asks the API to publish a trip.',
    tinyExample: 'createTrip(formData) means run the publish-trip steps.',
  },
  {
    term: 'Variable',
    plainEnglish: 'A variable is a name for a value.',
    whyItMatters: 'Variables let code remember useful things while it runs.',
    carExample: '`availableSeats` can hold the number of seats left in a trip.',
    tinyExample: 'const availableSeats = 3;',
  },
  {
    term: 'JSON',
    plainEnglish: 'JSON is a simple text format apps use to send data.',
    whyItMatters: 'Frontend and backend often talk by sending JSON to each other.',
    carExample:
      'When publishing a trip, the app can send JSON with originCity, destinationCity, date, seats, and price.',
    tinyExample: `{ "originCity": "Buenos Aires", "availableSeats": 3 }`,
  },
  {
    term: 'Server',
    plainEnglish: 'A server is a program that waits for requests and sends answers.',
    whyItMatters:
      'Important rules should live on the server because users should not be able to bypass them.',
    carExample: 'The API server checks if a driver is logged in before publishing a trip.',
    tinyExample: 'App asks -> server checks -> server answers.',
  },
  {
    term: 'Database',
    plainEnglish: 'A database is where important information is saved.',
    whyItMatters: 'Without saved data, the app would forget users, trips, payments, and reviews.',
    carExample: 'The database stores trips, users, seat requests, reviews, and payment records.',
    tinyExample: 'Save trip now -> find the same trip later.',
  },
  {
    term: 'Feature',
    plainEnglish: 'A feature is something useful the user can do.',
    whyItMatters: 'Most software jobs are about adding, fixing, or improving features.',
    carExample:
      'Search trips, publish a trip, request a seat, verify identity, and leave a review are features.',
    tinyExample: 'Feature: passenger requests one seat.',
  },
  {
    term: 'Bug',
    plainEnglish: 'A bug is when the software does the wrong thing.',
    whyItMatters:
      'Developers spend a lot of time finding why something is wrong and fixing it safely.',
    carExample: 'A bug could be showing a trip as available even when there are no seats left.',
    tinyExample: 'Expected: no seats. Actual: Request button still shows.',
  },
  {
    term: 'Layer',
    plainEnglish: 'A layer is one part of the app that has its own job.',
    whyItMatters:
      'Layers help you know where to put code. A screen change goes in the app. A trip rule goes in the API.',
    carExample:
      'When a driver publishes a trip, the app layer shows the form, the API layer checks the request, and the data layer saves it.',
    tinyExample: 'screen -> API route -> service -> database',
  },
  {
    term: 'Job / Responsibility',
    plainEnglish: 'A job is what one file or function is responsible for doing.',
    whyItMatters:
      'If one file does too many things, it becomes hard to understand and easy to break.',
    carExample:
      '`app/src/lib/api.ts` sends requests. It should not decide if a driver is allowed to publish a trip.',
    tinyExample: 'UI job: show form. API job: check request. Service job: apply rule.',
  },
  {
    term: 'Request',
    plainEnglish: 'A request is when the app asks the server for something.',
    whyItMatters:
      'Most full stack work starts with this question: what is the app asking the server to do?',
    carExample:
      'When a driver taps Publish, the app sends a request with origin, destination, date, seats, and price.',
    tinyExample:
      'POST /trips/offers with JSON body { originCity, destinationCity, availableSeats }.',
  },
  {
    term: 'Response',
    plainEnglish: "A response is the server's answer to the app.",
    whyItMatters: 'The app needs the answer so it can show success, an error, or new trip data.',
    carExample:
      'After publishing a trip, the server can answer with the created trip or an error like invalid seats.',
    tinyExample: "201 Created -> { trip: {...} }. 400 Bad Request -> { error: 'Invalid input' }.",
  },
  {
    term: 'Route',
    plainEnglish: 'A route is a server path the app can call.',
    whyItMatters:
      'When a button does not work, finding the route helps you find the server code that answers it.',
    carExample:
      '`api/src/modules/trips/routes.ts` contains trip routes like upcoming trips and publish trip.',
    tinyExample: 'GET /trips/upcoming runs code that returns upcoming trips.',
  },
  {
    term: 'Endpoint',
    plainEnglish: 'An endpoint is one exact API action.',
    whyItMatters:
      'The app and server must agree on the endpoint name, data sent, and data returned.',
    carExample: '`POST /trips/offers` means create a new trip offer.',
    tinyExample: 'Method: POST. Path: /trips/offers. Body: trip data. Response: created trip.',
  },
  {
    term: 'Model',
    plainEnglish: 'A model is the shape of an important thing in the app.',
    whyItMatters:
      'If you understand the model, you understand what information the app cares about.',
    carExample: 'A Trip has origin, destination, departure time, seats, preferences, and price.',
    tinyExample: 'type Trip = { id: string; origin: string; destination: string; seats: number }.',
  },
  {
    term: 'Contract',
    plainEnglish: 'A contract is an agreement between the app and server about data.',
    whyItMatters: 'It prevents the app from sending fields the server does not understand.',
    carExample:
      'The publish-trip contract says the app must send origin, destination, date, seats, price, and preferences.',
    tinyExample: 'TripPublishInput says what fields are required to publish a trip.',
  },
  {
    term: 'Schema',
    plainEnglish: 'A schema is a data checker.',
    whyItMatters: 'It checks real data when the app is running, not just while you are coding.',
    carExample: '`tripPublishSchema` checks that seats are between 1 and 8 and price is positive.',
    tinyExample: 'z.object({ availableSeats: z.number().int().min(1).max(8) })',
  },
  {
    term: 'Validation',
    plainEnglish: 'Validation means checking if data is allowed.',
    whyItMatters:
      'Users can type wrong data. Apps can have bugs. The server must check before saving.',
    carExample: 'The server rejects a trip with 0 seats, 100 seats, or a negative price.',
    tinyExample: 'If seats is 0 -> reject. If seats is 3 -> accept.',
  },
  {
    term: 'Business Logic',
    plainEnglish: "Business logic is the app's real-world rules.",
    whyItMatters:
      'This is what makes the app behave like a ride-sharing product, not just forms and buttons.',
    carExample:
      'A passenger cannot request a seat if the trip is full. A driver may need verification before publishing trips.',
    tinyExample: "if (availableSeats < requestedSeats) throw new Error('Not enough seats')",
  },
  {
    term: 'Service',
    plainEnglish: 'A service is backend code that does a real app task.',
    whyItMatters:
      'It keeps the route simple. The route receives the request, then the service does the work.',
    carExample: '`offers.service.ts` can own the logic for publishing a trip offer.',
    tinyExample: 'route -> publishTripOffer(userId, input) -> service applies rules.',
  },
  {
    term: 'Repository / Data Access',
    plainEnglish: 'Data access code reads and writes saved information.',
    whyItMatters: 'Screens should not know SQL. Routes should not be full of storage details.',
    carExample: 'The API reads saved trips from the database, then sends them to the app.',
    tinyExample: 'findTripById(id), saveTrip(trip), listUpcomingTrips(userId).',
  },
  {
    term: 'Frontend',
    plainEnglish: 'The frontend is the part the driver or passenger sees and touches.',
    whyItMatters:
      'It turns app rules into a usable experience: forms, buttons, lists, errors, loading, and success.',
    carExample:
      '`app/src` contains the mobile/web app screens for searching trips, publishing trips, and profile settings.',
    tinyExample: 'A form collects trip info, calls createTrip, then shows success or error.',
  },
  {
    term: 'Backend',
    plainEnglish: 'The backend is the server side of the app.',
    whyItMatters: 'It protects important rules and data. The app can ask, but the backend decides.',
    carExample:
      '`api/src/modules` handles trips, login, users, payments, verification, and notifications.',
    tinyExample: 'The backend decides whether a user is allowed to publish a trip.',
  },
  {
    term: 'Shared Package',
    plainEnglish: 'A shared package is code used by both the app and the API.',
    whyItMatters: 'It stops you from writing the same trip rules twice in different places.',
    carExample: '`@car/shared` gives both sides the same TripPublishInput and trip schemas.',
    tinyExample: 'Frontend imports TripPublishInput. Backend imports tripPublishSchema.',
  },
  {
    term: 'Integration',
    plainEnglish: 'An integration is code that talks to an outside company or service.',
    whyItMatters: 'If dLocal or a routing provider changes, you want that change isolated.',
    carExample:
      '`packages/integrations` is the place for payment, routing, maps, identity, or country-specific provider code.',
    tinyExample: 'dLocal payout adapter, Valhalla routing client, identity verification provider.',
  },
  {
    term: 'State',
    plainEnglish: 'State is information that can change while the user uses the app.',
    whyItMatters:
      'Screens change because state changes. Loading, form text, selected trip, and errors are all state.',
    carExample:
      'The app may store selected pickup city, typed destination, login session, or selected language.',
    tinyExample: 'isLoading, selectedTripId, formValues, currentUser.',
  },
  {
    term: 'Server State',
    plainEnglish: 'Server state is data that belongs to the backend but is shown in the app.',
    whyItMatters: 'The app can show a copy, but the backend owns the real version.',
    carExample: 'Nearby trips, active trip, trip history, and user profile are server state.',
    tinyExample: 'useNearbyTrips() fetches and caches trips from the API.',
  },
  {
    term: 'Local UI State',
    plainEnglish: 'Local UI state is temporary screen information.',
    whyItMatters:
      'It helps you separate what the server owns from what the screen is just doing right now.',
    carExample:
      'Typed search text, selected tab, open modal, and current form step are local UI state.',
    tinyExample: 'const [isModalOpen, setModalOpen] = useState(false).',
  },
  {
    term: 'Vertical Slice',
    plainEnglish: 'A vertical slice is one small feature built through all the layers it needs.',
    whyItMatters:
      'This is the best practice for learning job skills because it feels like real product work.',
    carExample:
      'Passenger requests a seat: shared schema, API route, service rule, app API function, button, loading, success, and error.',
    tinyExample: 'One narrow feature from button click to database write.',
  },
];

export function listConcepts(): Concept[] {
  return concepts;
}
