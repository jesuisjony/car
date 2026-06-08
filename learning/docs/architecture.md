# Architecture

The learning app has a simple backend and frontend so the concepts stay visible.

## Learning Backend

The backend serves lesson content through JSON:

```text
GET /health
GET /api/lessons
GET /api/lessons/:id
```

Its structure intentionally mirrors a production backend:

```text
models.ts       Data shapes
repository.ts   Stored lesson content
business.ts     Query behavior
server.ts       HTTP routes
```

This is the same separation you should look for in the real car API:

```text
routes.ts        HTTP boundary
*.service.ts     business logic
@car/shared      validation contracts
database layer   persistence
```

## Learning Frontend

The frontend is plain HTML, CSS, and JavaScript. That keeps the learning surface small.

It still demonstrates frontend ideas you need for React, Expo, and web apps:

- Fetch data from an API.
- Store UI state.
- Render from state.
- Handle user input.
- Show different content without refreshing the page.
- Make the layout work on mobile and desktop.

## How This Maps To The Car Project

The real car app has more tools, but the same mental model:

```text
User action
-> app screen or hook
-> app/src/lib/api.ts
-> api route
-> shared schema validation
-> service/business logic
-> database or integration
-> JSON response
-> UI render
```

Learn that flow and most full stack tasks become easier to reason about.
