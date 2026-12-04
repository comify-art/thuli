# Changelog

## 3.0.0

- Separated backend Cloud Functions and Admin SDK utilities into `@comify.art/thuli-link`.
- Added `isValidEmail`, `isLikelyGibberishText`, `FormGuardPayload`, and `DEFAULT_SPAM_GUARD_CONFIG` to `@comify.art/thuli/core`.
- Marked `TriggerEmailService` with a deprecation notice for public unauthenticated forms (keep `mail` locked and use `@comify.art/thuli-link/forms`).
- Added `CONTRIBUTING.md`, `SECURITY.md`, and `main-approval-guard.yml`.
