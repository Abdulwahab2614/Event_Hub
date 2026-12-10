# EventHub: Event Management & Registration Platform

Organizations sign up, create events, design a public landing page with a no-code builder, define a dynamic registration form, set free ticket categories with capacity limits, publish a readable public link, and manage participants from a dashboard.

## Tech stack (MERN) and why

| Layer | Choice | Reason |
|---|---|---|
| Database | **MongoDB + Mongoose** | Landing-page sections and form fields are flexible, ordered, nested documents; participant answers vary per event. Document storage fits this naturally. Ticket categories and registrations are separate collections so seat counts can be updated atomically. |
| API | **Node.js + Express** | Small, explicit REST API. `helmet`, `cors`, `express-rate-limit`, `bcryptjs`, `jsonwebtoken`, `multer`, `nodemailer`, `qrcode`. |
| Frontend | **React 18 + Vite + React Router** | Fast dev loop; plain CSS (no UI framework) keeps the code easy to read and explain. |

## Setup

Requirements: Node 18+, a running MongoDB (local, or a free MongoDB Atlas URI).

```bash
# 1. Install
npm run install:all

# 2. Configure the server
cp server/.env.example server/.env      # edit MONGO_URI and JWT_SECRET

# 3. Seed the admin + demo organization + a sample published event
npm run seed

# 4. Run (two terminals)
npm --prefix server run dev             # API on http://localhost:5000
npm --prefix client run dev             # App on http://localhost:5173 (proxies /api and /uploads)
```

Production / single deployment (e.g. Render or Railway): build command `npm run build` (after `npm --prefix server install`), start command `npm start`. Express serves the built React app, so one service is enough. Set the env vars from `server/.env.example` (`APP_URL` = your public URL).

If `SMTP_HOST` is empty, confirmation emails are printed to the server console instead of sent. For real sending use any SMTP provider (Mailtrap sandbox, Gmail SMTP, Resend SMTP, SendGrid).

### Test credentials (after `npm run seed`)
| Role | Email | Password |
|---|---|---|
| Organization | `demo@eventhub.local` | `Demo@12345` |
| Admin | `admin@eventhub.local` | `Admin@12345` |

Sample public page: `/event/techfest-2027`

## Database schema (MongoDB collections)

```
Organization 1 ──< Event 1 ──< TicketCategory
                     │
                     └──< Registration >── 1 TicketCategory

Organization  name, email(unique), phone, passwordHash, logo, description, role(org|admin), active
Event         org→Organization, name, slug(unique), description, category, date, startTime, endTime,
              mode(online|offline), venue, onlineLink, organizerName, contactEmail, contactPhone,
              banner, logo, videoUrl, status(draft|published|unpublished|cancelled|taken_down),
              registrationsClosed, regStart, regEnd, maxRegistrations(0=no limit), regCount,
              formFields[ {key,label,type,required,options,minLength,maxLength,min,max} ],
              page{ template, heading, tagline, highlights[], theme{primary,background,text,font},
                    sections[ {id,type,title,content,items[{title,subtitle,text}],enabled} ] }
TicketCategory event→Event, name, quantity, registered
Registration  event→Event, ticket→TicketCategory, ticketName, registrationId(unique, e.g. REG-7K2M9QXA),
              name, email, phone, answers{ <fieldKey>: value }, createdAt
              unique index (event, email)
```
Section order = array order; form field order = array order.

## Security and data handling
- Passwords hashed with bcrypt (cost 12); JWT (7 days) sent as a Bearer token; login/signup/register are rate limited.
- **Server-side tenant isolation:** every organization route loads events with `{ _id, org: req.org._id }`. Another organization's event id returns 404. Admin routes require `role: admin`. Deactivated organizations cannot log in and their events disappear from the public site.
- Every input is re-validated on the server (event details, form definitions, landing-page content, participant answers incl. min/max/options/email/phone). Client validation only improves feedback.
- **No overselling:** seats are reserved with atomic conditional updates (`findOneAndUpdate` with `$expr registered < quantity`, then the same for the event-wide limit) and rolled back if saving fails.
- Uploads: images only (PNG/JPG/WEBP/GIF), 3 MB, random file names. CSV export neutralizes spreadsheet formula injection. Output is rendered by React (escaped); email HTML is escaped.
- Secrets live in `.env` (git-ignored); `server/.env.example` is committed.

## Features completed
All Core modules 1-9 and module 11, plus these bonus items: admin panel (module 10), QR code ticket (downloadable PNG + print), registrations-over-time chart, two landing page templates, promo video link, search/filter/pagination on participants.

- Org sign-up (with logo)/login/logout, per-org dashboard (totals, upcoming, past, recent registrations, quick create)
- Event creation (all required fields, banner, logo) with a step-by-step flow and a setup checklist
- Landing page builder: 2 templates, headings, highlights, 7 section types (About, Schedule, Speakers/Guests, Sponsors, Venue, FAQs, Contact), add/remove/enable/reorder sections and items (up/down), colors and fonts, in-app preview
- Dynamic form builder: 9 field types, custom options, mandatory/optional, required/email/phone validation, min/max length and number range, quick-add presets, reorder
- Ticket categories with seats per category, event-wide cap, registration start/end, remaining seats shown publicly, automatic stop when sold out or the end date passes
- Publish / unpublish / close & reopen registrations / cancel / delete, editable readable URL (`/event/techfest-2027`)
- Registration: all answers stored, unique registration ID, confirmation page, confirmation email
- Per-event stats, participant list with details, search (name/email/phone/ID), filter (ticket, date range), CSV export

## Features skipped
- Drag-and-drop reordering (up/down buttons used), file-upload form fields, multiple event images, automated tests.

## Known issues / limitations
- Uploaded files are stored on local disk (`server/uploads`). On hosts with ephemeral disks (Render free tier) they are lost on redeploy; swap `lib/upload.js` for Cloudinary/S3 for production.
- Event date/time are stored as plain strings and compared in server time (UTC) for upcoming/past; no time-zone selection.
- JWT is stored in localStorage (simple, but exposed to XSS); httpOnly cookies would be stronger.
- No password reset or email verification flow.

## Assumptions
- One registration per email address per event (one person, one seat); the form must contain a required Email field because it is used for confirmation.
- "Active events" on the dashboard = published and not yet past.
- A new event starts with a default form (name, email, phone) and one "General" ticket category (100 seats).
- Ticket categories with registrations cannot be deleted, and seats cannot drop below the registered count.
- Cancelled events and events taken down by the admin cannot be edited or republished by the organizer.
- The public confirmation page is reachable by registration ID (random 8 characters from a 32-letter alphabet) and only shows a masked email.

## API overview
`POST /api/auth/signup|login`, `GET /api/auth/me` · `GET /api/dashboard` · `GET|POST /api/events`, `GET|PUT|DELETE /api/events/:id`, `PUT /:id/page|form|tickets`, `POST /:id/status`, `GET /:id/stats|registrations|registrations/export` · `GET /api/public/events/:slug`, `POST /api/public/events/:slug/register`, `GET /api/public/registrations/:registrationId` · `GET|PATCH /api/admin/...`

## Project structure
```
server/src  models/ routes/ middleware/ lib/ (validation, mailer, upload, helpers)  index.js seed.js
client/src  pages/ (public, dashboard, manage/ tabs) components/ lib/ auth.jsx styles.css
```
