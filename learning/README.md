# Learning

This folder is a small interactive learning site for becoming comfortable with full stack engineering using the real `car` project as the reference.

It assumes you are starting from zero. It explains basic words first, like app, website, server, database, code file, function, variable, JSON, feature, and bug.

It is not a product demo. It is a study tool.

You will learn:

- Plain-English meanings of core concepts like layers, routes, requests, models, contracts, services, state, and vertical slices.
- Beginner software words before the technical full stack words.
- How the monorepo is structured.
- How frontend screens call backend routes.
- How shared models and Zod contracts work.
- How routes, services, business logic, and storage should be separated.
- How frontend server state differs from local UI state.
- How to practice with realistic vertical slices.

## Run It

From this folder:

```bash
bun dev
```

Open:

```text
http://127.0.0.1:4110
```

Turbo runs both packages:

```text
learning-backend   http://127.0.0.1:4111
learning-frontend  http://127.0.0.1:4110
```

## Structure

```text
backend/src/models.ts       Lesson data types
backend/src/repository.ts   Lesson content based on the car project
backend/src/business.ts     Lesson query logic
backend/src/server.ts       Lesson API routes

frontend/src/index.html     Learning hub shell
frontend/src/styles.css     Responsive learning workspace
frontend/src/api.js         Lesson API client
frontend/src/app.js         Lesson navigation, examples, quizzes, glossary

docs/learning-path.md       Recommended study routine
docs/architecture.md        How this learning app maps to the car app
```

## Best Way To Use It

1. Open the site.
2. Pick one lesson.
3. Read the mental model first.
4. Click through the request or feature flow.
5. Read the code example and explanation.
6. Answer the quick check.
7. Search the glossary for any concept that is still unclear.
8. Do the practice exercise in the real `car` project.

The goal is not memorization. The goal is to understand how professional code is organized and how changes move through a real app.
