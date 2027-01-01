# @comify.art/thuli

[![License](https://img.shields.io/badge/License-Apache_2.0-blue.svg)](https://opensource.org/licenses/Apache-2.0) [![npm version](https://img.shields.io/npm/v/@comify.art/thuli.svg)](https://www.npmjs.com/package/@comify.art/thuli)

A shared React, TypeScript, and Firebase toolkit built for Comify.art and partner web apps.

## Why Thuli Exists

Every time you spin up a new site, you end up rebuilding the same plumbing: dark-themed layout shells, accessible forms and tables, Firebase auth gates, a Markdown blog with search and sharing, media uploads, and email/calendar hooks.

`@comify.art/thuli` packages those pieces so you can install one library, override a few CSS variables to match your brand colors, and focus on the pages unique to your site.

### What You Get Out of the Box

- **Turnkey publishing:** Blog list (Card and List views, search, tag filters, per-post share), Markdown blog reader, media library, and `/p/admin` editor backed by Firestore and Cloud Storage.
- **Auth and admin gates:** `AdminGate`, `RoleGate`, and `LoginCard` for Firebase Auth.
- **Accessible UI primitives:** `DataTable`, `FormField`, `Alert`, `Modal`, `Drawer`, `StatusBadge`, `AppShell`, `Navbar`, and `Footer`.
- **Site-driven theming:** Import `@comify.art/thuli/style.css` once, then set `--accent-color`, `--card-bg`, and `--border-color` in your own CSS so every widget picks up your palette.
- **Integrations:** `TriggerEmailService`, `BaseAdminService`, `.ics` / calendar deep links, WhatsApp, and Zoom helpers.
- **Backend Companion:** Use [`@comify.art/thuli-link`](https://github.com/comify-art/thuli-link) for Firebase Cloud Functions v2 (anti-spam form gateways, queued SMTP mail worker, and dynamic OG metadata rendering).

---

## Quick Start

```bash
npm install @comify.art/thuli
```

```tsx
import '@comify.art/thuli/style.css';
import { formatCompactCurrency } from '@comify.art/thuli/core';
import { Alert, DataTable } from '@comify.art/thuli/ui/primitives';
import { Navbar, Footer } from '@comify.art/thuli/ui/layout';
```

Override theme tokens in your own CSS after importing `@comify.art/thuli/style.css`:

```css
:root {
  --color-primary: #ff6a00;
  --accent-color: var(--color-primary);
  --card-bg: rgba(28, 22, 18, 0.85);
  --border-color: rgba(120, 113, 108, 0.35);
  --card-border-hover: rgba(255, 106, 0, 0.55);
}
```

---

## Package Structure (4 Containers)

| Container | Import Path | Highlights |
| :--- | :--- | :--- |
| **1. Core** | `@comify.art/thuli/core` | `THULI_TOKENS`, currency & E.164 phone formatters, RFC 4180 CSV, cookies, image/share/`updateMetadata` helpers |
| **2. UI** | `@comify.art/thuli/ui` (`/primitives`, `/feedback`, `/layout`) | `Modal`, `ConfirmationModal`, `Alert`, `Drawer`, `DataTable`, `MetricStrip`, `ProgressMeter`, `StatusBadge`, `FormField`, `ComingSoon`, `FeaturesChangelog`, `MarkdownRenderer`, `AppShell`, `Navbar`, `Footer`, `Sidebar` |
| **3. Integrations** | `@comify.art/thuli/integrations` (`/calendar`, `/whatsapp`, `/zoom`, `/firebase`) | `.ics` & calendar deep links, `WhatsAppSyndicateCard`, `WhatsAppBroadcastConsole`, `ZoomSchedulePanel`, `ZoomRecordingPanel`, `BaseAdminService`, `TriggerEmailService` |
| **4. Features** | `@comify.art/thuli/features` (`/access`, `/publishing`, `/literature`, `/tracker`, `/documents`, `/email-templates`) | `AdminGate`, `RoleGate`, `AccessGateCard`, `LoginCard`, `UserProfileMenu`, `BlogList`/`BlogPost`/`BlogEditor`, `BookHome`/`VersePage`/`VerseAudioPlayer`/`AudioLibrary`, `TrackerApp`, `DocumentViewer`, `TemplateEditor`/`DualViewportPreview` |
| **Styles** | `@comify.art/thuli/style.css` | Precompiled Tailwind CSS v4 bundle with dark-first `:root` token fallbacks |

> Legacy v1 subpaths (`/layout`, `/blog`, `/verse-books`, `/services`, `/tracker`, `/auth`, `/ui`, `/utils`, `/router`) remain supported via thin re-export shims.

---

## Documentation & Samples

- **[Getting Started](./docs/getting-started.md)**: Installation, peer dependencies, and CSS theme tokens
- **[Module Reference](./docs/modules.md)**: Full API and subpath reference for all 4 containers and legacy shims
- **[Literature & Verse Books](./docs/literature-verse-books.md)**: Multi-book reader, audio, importer, and Firestore/Storage specs
- **[ChandaFlow Reader PRD](./docs/chandaflow-prd.md)**: Sanskrit/stotra reader (`pada-chheda`, chunked `v1.1.0` JSON, audio line-sync)
- **[Architecture & Design](./docs/architecture.md)**: 4-tier container topology, dependency flow, and token contracts
- **[Integration Guide](./docs/integration-guide.md)**: Host application wiring and usage patterns
- **[Firebase Backend Setup](./docs/setup-firebase.md)** & **[Analytics](./docs/setup-analytics.md)**: Backend collections, rules, and tracking
- **[Publishing & Governance](./docs/publishing-guide.md)**: Release workflow and CI/CD
- **[Sample Applications](./samples/README.md)**: `v1-classic-starter` (v1 compat) & `v2-modern-portal` (4-container showcase)
