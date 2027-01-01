# Changelog

## 3.2.0

- Updated `Modal` (`@comify.art/thuli/ui/primitives`) to be viewport-safe on compact screens (`items-start`, `overflow-y-auto`, `my-auto`, and `max-h-[calc(100vh-2rem)]`).
- Updated `Sidebar` and `ActionItem` (`@comify.art/thuli/ui/layout`) to support collapsible `subGroup` and `subGroupIcon` nesting.
- Added `FeaturesChangelog` (`@comify.art/thuli/ui/feedback`) for interactive, filterable feature & changelog listings.
- Added `@comify.art/thuli/features/email-templates` (`TemplateEditor`, `DualViewportPreview`, `TemplateRevisionsPanel`, and template editor contracts) for side-by-side email template authoring with sandboxed Desktop/Mobile preview and revision history.

## 3.1.0

- Added `EventService`, `EventRecord`, `EventRegistrationRecord`, `EventStatus`, `AttendanceStatus`, and `RegistrantEmailDrawer` to `@comify.art/thuli/features` (`./events`).
- Added `downloadTextFile` helper to `@comify.art/thuli/core`.
- Added `.btn-primary`, `.btn-secondary`, and `.btn-danger` component classes to `src/index.css` (`dist/style.css`) for `ConfirmationModal`, `ComingSoon`, and `EmptyState`.
- Updated `FormField` to support `htmlFor` and auto-associate `<label>` with its form control via `useId()` when no explicit `id` is provided.
- Fixed `npm run dev` to run watch-mode builds (`tsc --watch` + `fix-esm-extensions.mjs` + `@tailwindcss/cli --watch`).
- Updated `samples/v2-modern-portal` and `samples/v1-classic-starter` to link local `thuli` via `file:../..` with React/peer `resolve.dedupe`, and showcased `EventRecord`, `RegistrantEmailDrawer`, `downloadTextFile`, tablist/tab ARIA roles, table sorting, confirmation modal hierarchy, and sign-out copy in `v2-modern-portal`.

## 3.0.0

- Separated backend Cloud Functions and Admin SDK utilities into `@comify.art/thuli-link`.
- Added `isValidEmail`, `isLikelyGibberishText`, `FormGuardPayload`, and `DEFAULT_SPAM_GUARD_CONFIG` to `@comify.art/thuli/core`.
- Marked `TriggerEmailService` with a deprecation notice for public unauthenticated forms (keep `mail` locked and use `@comify.art/thuli-link/forms`).
- Added `CONTRIBUTING.md`, `SECURITY.md`, and `main-approval-guard.yml`.
