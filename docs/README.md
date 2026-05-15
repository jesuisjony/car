# Documentation Workflow

This directory keeps exported product screens and user-flow documentation in one
place so design changes from Paper stay easy to sync with the monorepo.

## What Lives Here

```text
docs/
  README.md
  user-flows.md
  screens/
    README.md
    app/
    web/
```

- `README.md`: workflow, export rules, maintenance checklist, and Git guidance.
- `user-flows.md`: the main index of product flows with Mermaid diagrams and
  links to exported screens.
- `screens/app/`: exported screens for the Expo product app.
- `screens/web/`: exported screens for the marketing site or any web-only flow.

Keep this directory focused on two things only: exported screen artifacts and the
documentation needed to explain how users move through the product. Visual-system
rules still belong in `DESIGN.md`.

## Naming Convention

Use one stable filename per product step:

```text
{surface}-{flow}-{stepNumber}-{screenSlug}.{ext}
```

Examples:

- `app-onboarding-01-welcome.png`
- `app-onboarding-02-phone-entry.png`
- `app-search-book-03-seat-selection.png`
- `app-payment-02-mercadopago-confirmation.png`
- `web-waitlist-01-hero-form.png`

### Naming Rules

- `surface`: `app` or `web`
- `flow`: short functional group such as `onboarding`, `home`, `publish-trip`,
  `search-book`, `verification`, `payment`, or `chat`
- `stepNumber`: two digits so lists sort correctly
- `screenSlug`: concise description of the screen's job
- `ext`: prefer `png`; use `jpg` only for photographic content or when the file
  stays visually acceptable after compression

Add suffixes only when the state materially changes the user path:

- `-empty`
- `-error`
- `-success`
- `-modal`
- `-dark`

Examples:

- `app-home-02-passenger-results-empty.png`
- `app-verification-04-selfie-review-error.png`

Do not create a new filename for a small copy, spacing, or color change when the
screen still represents the same step. Replace the existing file so markdown
links stay stable.

## Exporting Screens From Paper

Paper is the source for screen visuals. Export one screen per image and keep the
output consistent so diffs are easy to review.

### Best Practices

1. Finish the screen state before exporting. Avoid temporary comments, gesture
   arrows, or loose annotations in the final image.
2. Export one user-visible screen per file. Do not export a whole canvas unless
   the canvas itself is the artifact you want to document.
3. Keep export framing consistent. Use the same device size, zoom level, and
   crop rules across a flow.
4. Prefer PNG for interface screens. Use JPG only when image-heavy screens would
   otherwise create oversized files.
5. Exclude irrelevant editor chrome when possible. The screen content should be
   the focus, not the Paper workspace.
6. Keep text legible at normal GitHub markdown width. If the text cannot be read
   at review size, re-export at a clearer scale before optimizing.
7. Export meaningful states deliberately. If the flow includes empty, loading,
   blocked, or error states, export them as separate files only when they matter
   to navigation, logic, or implementation.

### Recommended Export Process

1. In Paper, organize screens by flow before exporting.
2. Export each screen with the naming convention above.
3. Save app screens into `docs/screens/app/` and marketing screens into
   `docs/screens/web/`.
4. Run `bun run docs:images` from the repo root.
5. Update `docs/user-flows.md` so the Mermaid diagram and linked assets reflect
   the latest design.
6. Preview the markdown before committing.

## Keeping Documentation Updated

Treat docs updates as part of the feature work, not a later cleanup task.

### When Screens Change

Use this checklist whenever a new screen is added or an existing screen changes:

1. Export the updated screen from Paper.
2. Replace the existing file if the screen still represents the same product
   step. Create a new file only when the route, meaning, or state is genuinely
   new.
3. Move the file into the correct `docs/screens/` folder.
4. Run `bun run docs:images`.
5. Update the relevant Mermaid diagram in `docs/user-flows.md`.
6. Update the linked screen references under that flow.
7. Add or revise developer notes if the implementation surface changed.
8. Preview the markdown in VS Code or GitHub.
9. Commit docs changes in the same branch as the feature change.

### Maintenance Rules

- Keep filenames stable whenever possible.
- Keep Mermaid nodes short enough to remain readable in GitHub.
- Do not duplicate design-system rules here; reference `DESIGN.md` instead.
- Prefer one source of truth per flow. If a flow is documented here, avoid
  restating the same step order in another markdown file.

## Git Workflow Recommendations

Use the repo workflow to keep designs, logic, and implementation aligned.

### Recommended PR Pattern

1. Create or update the feature branch.
2. Make the product change in code or design.
3. Export new or updated screens from Paper.
4. Update `docs/user-flows.md` in the same branch.
5. Commit the docs update either together with the feature commit or as a small
   follow-up commit in the same branch.
6. Open or update the PR with both implementation and documentation changes.

### Practical Rules

- Keep documentation changes in the same PR as navigation, screen, or flow
  logic changes.
- Prefer small, follow-up docs commits over a large delayed docs-only cleanup.
- Mention doc-impacting changes in the PR description when a flow changed.
- If a feature is still exploratory, commit draft docs early so the filenames
  and flow structure settle before the PR grows.

## Step-By-Step Setup From Scratch Today

Use this when setting the workflow up on a fresh checkout or when onboarding a
new contributor.

### 1. Install dependencies

```bash
bun install
```

This installs the root tooling, including the image optimization dependency used
for exported screens.

### 2. Confirm the docs structure exists

The repository should contain:

- `docs/README.md`
- `docs/user-flows.md`
- `docs/screens/app/`
- `docs/screens/web/`
- `scripts/optimize-doc-images.ts`

If you are setting this up in a new branch, keep any new screen assets inside
the `docs/screens/` tree from day one.

### 3. Export screens from Paper

1. Group the Paper canvases by product flow.
2. Export one screen per file.
3. Name the files using the convention from this guide.
4. Place the files in the right folder under `docs/screens/`.

### 4. Optimize exported images

```bash
bun run docs:images
```

This command scans `docs/screens/`, compresses PNG and JPEG exports, removes
metadata, and resizes very large images to a review-friendly width.

### 5. Update the flow document

Open `docs/user-flows.md` and update the relevant flow section:

1. Adjust the Mermaid diagram if steps or decisions changed.
2. Add, remove, or replace linked screen images.
3. Update the technical notes if routes, packages, or backend modules changed.

### 6. Preview the result

Preview both markdown files in VS Code or GitHub and check:

- Mermaid diagrams render correctly
- Screen image paths resolve
- The flow order matches the exported screens
- The text still reflects the current product behavior

### 7. Commit the change set

Commit code, screen exports, and flow docs in the same feature branch. If you
split commits, keep the docs commit small and clearly tied to the product change.

### Day-One Checklist

1. Export screens first.
2. Optimize images second.
3. Update Mermaid flow third.
4. Preview markdown fourth.
5. Commit everything in the same branch fifth.

## Developer Notes

- App flow docs should generally map to `app/app/` route files first.
- Shared copy, schemas, and contracts often live in `packages/shared/`.
- Reusable UI surfaces may belong in `packages/ui/`.
- Flow steps that depend on backend state or provider callbacks should mention
  the relevant module under `api/src/modules/`.
- If a flow change adds env or provider requirements, update the root README and
  any relevant integration doc as part of the same PR.
