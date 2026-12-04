# Security Policy

## Reporting a Vulnerability

Please report security vulnerabilities privately using GitHub **Private Vulnerability Reporting** (Security Advisories) on this repository rather than opening a public issue.

## Security Expectations

- Never commit real credentials, API keys, or user/admin email addresses to this repository.
- For public forms backed by Firebase, pair `@comify.art/thuli` client helpers with `@comify.art/thuli-link` Cloud Functions and keep `mail` / `rate_limits` locked in `firestore.rules`.
