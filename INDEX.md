# PropMart — Project Index & Quick Start

**PropMart** is a full-stack Amazon-style Real Estate Storefront, Built-in CRM, and Admin Portal for Hyderabad residential & commercial properties.

## Quick Start

```powershell
# 1. Install dependencies (already installed)
npm.cmd install

# 2. Seed database (10 Hyderabad properties, 100+ units, staff, CRM leads)
npm.cmd run db:seed

# 3. Start development server
npm.cmd run dev
```

Open **http://localhost:3000** in your browser.

---

## Demo Credentials (`/login`)

| Role | Email | Password | Access Scope |
| :--- | :--- | :--- | :--- |
| **Super Admin** | `admin@propmart.in` | `PropMart@2026` | All leads, agents, property/media manager, unit matrix, analytics |
| **Sales Agent** | `suresh@propmart.in` | `PropMart@2026` | Assigned leads, Kanban pipeline, unit matrix |
| **Sales Agent** | `ananya@propmart.in` | `PropMart@2026` | Assigned leads, Kanban pipeline, unit matrix |

*(You can also use the one-click **Super Admin** / **Sales Agent** switcher buttons on `/login`.)*

---

## Application Routes

| Route | Purpose | File |
| :--- | :--- | :--- |
| `/` | Public Storefront (faceted filters, property cards, sticky comparison tray) | [page.tsx](src/app/page.tsx) |
| `/properties/[slug]` | Property Detail Page + Sticky Buy Box (Site Visit, OTP Brochure, EMI) | [page.tsx](src/app/properties/%5Bslug%5D/page.tsx) |
| `/compare/[code]` | Shareable Side-by-Side Property Comparison Matrix | [page.tsx](src/app/compare/%5Bcode%5D/page.tsx) |
| `/login` | RBAC Staff Login & Demo Role Switcher | [page.tsx](src/app/login/page.tsx) |
| `/crm` | Drag-and-Drop Kanban Sales Pipeline, Lead Drawer & Live Unit Monitor | [page.tsx](src/app/crm/page.tsx) |
| `/admin` | Real-Time Unit Matrix, Property & R2/S3 Media Manager, Analytics | [page.tsx](src/app/admin/page.tsx) |

---

## API Endpoints

| Endpoint | Methods | Purpose |
| :--- | :--- | :--- |
| `/api/properties` | `GET`, `POST` | List properties with media; create property (Super Admin) |
| `/api/properties/[slug]` | `GET`, `PATCH` | Property details + units; update flash deals & media |
| `/api/units/[id]` | `PATCH` | Toggle unit status (`available` / `blocked` / `sold`) + trigger storefront sync |
| `/api/leads` | `GET`, `POST` | RBAC-scoped CRM leads; automated callback/manual lead capture |
| `/api/leads/[id]` | `PATCH` | Update lead stage, follow-up date, or assignee |
| `/api/leads/[id]/activities` | `POST` | Log call notes, WhatsApp templates, and follow-ups |
| `/api/site-visits` | `POST` | Book site visit slot -> creates/updates CRM lead in `site_visit_scheduled` |
| `/api/otp/send` & `/api/otp/verify` | `POST` | Phone + OTP verification for gated PDF brochure download |
| `/api/compare` | `POST` | Save comparison cart (`/compare/[code]`) & log WhatsApp share to CRM |
| `/api/media/presign` | `POST` | Generate Cloudflare R2 / S3 presigned upload URL (with local fallback) |
| `/api/analytics` | `GET` | Pipeline KPIs, UTM/source attribution, agent conversion, top properties |
| `/api/brochure/[slug]` | `GET` | Dynamic PDF brochure download |
| `/api/floorplan/[slug]` | `GET` | Dynamic architectural SVG floor plan |

---

## Database & Architecture

- **Schema & RLS:** [supabase/migrations/001_initial_schema.sql](supabase/migrations/001_initial_schema.sql)
- **Drizzle ORM & PGlite/Postgres Client:** [src/db/index.ts](src/db/index.ts) & [src/db/schema.ts](src/db/schema.ts)
- **Seed Data (10 Hyderabad Properties):** [src/db/seed-data.ts](src/db/seed-data.ts)
- **Lead Capture Engine:** [src/lib/lead-engine.ts](src/lib/lead-engine.ts)
- **S3 / Cloudflare R2 Presigner:** [src/lib/s3.ts](src/lib/s3.ts)
