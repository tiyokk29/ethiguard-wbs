# EthiGuard WBS Design

## Intent

Build a local-first, full-stack whistleblowing-system demonstration for academic research. The application must show that reporter identity and report content are encrypted at rest with Node.js AES-256-GCM, while authenticated investigators can review and respond to reports. The benchmark provides reproducible timing, byte-size, and tamper-detection results.

## Goals

- Provide public landing, report submission, and ticket-based status-tracking pages.
- Provide admin login, an investigator dashboard, report details, status updates, and encrypted replies.
- Keep all encryption keys and plaintext decryption on the server.
- Persist data in SQLite through Prisma, with only the requested `Admin` and `Report` models.
- Validate API inputs with Zod, handle failures explicitly, and ship runnable setup/benchmark documentation.
- Verify build and types, and perform a focused security review.

## Non-goals

- Production deployment, multi-organization tenancy, file uploads, email notifications, or account creation for reporters.
- A production-grade distributed rate limiter or external session store.
- Claiming that this local demo alone provides anonymity against network, browser, or infrastructure-level observation.

## Constraints and security calls

- Use Next.js App Router, TypeScript, Tailwind CSS, Prisma with SQLite, Zod, and `bcryptjs`, matching the requested stack.
- Use Route Handlers for API operations and server-rendered pages by default; add client components only for interactions such as forms, copying ticket codes, and tabs.
- Seed the `admin` investigator account with a password supplied through `ADMIN_INITIAL_PASSWORD`; reject missing values, passwords shorter than 16 characters, and values longer than bcrypt's 72-byte UTF-8 limit, then hash with `bcryptjs`.
- Categories are `Penyalahgunaan Akses Sistem`, `Pelanggaran Kode Etik`, `Kebocoran Data/Privasi`, `Konflik Kepentingan`, and `Lainnya`. Statuses are `PENDING`, `INVESTIGATING`, `RESOLVED`, and `REJECTED`; any status may be changed to any other allowed status.
- Confidential identity consists of independently optional name and email fields; when either is provided, encrypt a JSON object in `encryptedIdentity`. Anonymous mode never accepts or stores identity.
- Set explicit Zod limits: title 160 characters, description 20,000 characters, evidence note 2,000 characters, name 120 characters, and email 254 characters. Trim text fields and reject empty required fields.
- Implement `src/lib/crypto.ts` with Node.js `crypto`, a 32-byte hex key from `ENCRYPTION_MASTER_KEY`, a fresh 12-byte IV for each encryption, and `ivHex:authTagHex:cipherTextHex` storage. Bind each report field to its immutable report ID and field name with AES-GCM additional authenticated data. Decryption must authenticate the tag and surface the exact `TAMPER_DETECTED` error.
- Read the encryption key only in server-only modules; never pass it to client components or serialize it into page props.
- Use a signed, HTTP-only session cookie with `SameSite=Lax`, `Secure` in production, expiry, and server-side validation. Mutating admin routes must verify the session and use same-origin/CSRF protections appropriate for cookie authentication.
- Sign sessions with a separate `SESSION_SECRET` environment variable (64 hex characters / 32 bytes), never reuse `ENCRYPTION_MASTER_KEY`.
- A ticket code is a bearer credential for tracking a report. Generate unpredictable codes in the requested `WBS-XXXX-XXXX` format, compare exact normalized values, and avoid returning report data for invalid codes. As this is a local research demo, document that public deployment additionally needs durable rate limiting, TLS, secret rotation, and operational controls.
- Document that the initial admin password is environment-provisioned and must be unique in every shared deployment.
- The two-model schema is kept as requested. Authentication session state is represented by a signed cookie rather than a third database model.
- The admin inspector may show raw ciphertext and decrypted values only to an authenticated investigator. It reports the stored encryption duration and computes byte sizes from decrypted field values and ciphertext payloads; it must not imply that a stored aggregate duration is per-field if it is not.

## Approaches considered

1. **Route Handlers (selected):** Centralizes Zod validation, server-only crypto, authorization, and explicit HTTP responses in API endpoints. This directly fits the request for validated API routes and supports a clear client/server boundary.
2. **Server Actions:** Reduces endpoint boilerplate but does not fit the explicit API-route requirement as closely and makes the research-facing API behavior less visible.
3. **Hybrid actions and routes:** Can be appropriate when independent browser and server clients exist, but creates duplicate mutation paths and authorization surfaces without a need in this local demo.

Route Handlers are selected because they satisfy the stated API-validation requirement while keeping encryption and access checks on the server.

## Data model

- `Admin`: UUID id, unique username, bcrypt password hash, display name, creation timestamp.
- `Report`: UUID id, unique ticket code, category, anonymous flag, nullable encrypted identity, encrypted title and description, nullable encrypted evidence note, status constrained to the four requested values by Zod/TypeScript, nullable encrypted admin note, total encryption duration, and creation/update timestamps. SQLite persists the status as a string because the Prisma SQLite connector does not provide a portable native enum field.
- The category and status remain queryable metadata; report identity/content and investigator note are encrypted as specified.

## Application structure and flows

- `/`: dark-charcoal landing page describing the protection model and linking to reporting and tracking.
- `/lapor`: anonymous/ confidential mode toggle, category and report fields. Zod validates submissions; the server encrypts each sensitive value before inserting the report and returns the ticket only after successful persistence.
- `/lacak`: accepts a ticket code; the server fetches the matching report and decrypts only the investigator note needed for the response. It returns status, category, creation/update timestamps, and investigator note, while never exposing identity, report title/description, or raw database fields.
- `/admin/login`: validates credentials, compares the bcrypt hash, then issues the signed session cookie.
- `/admin`: requires a valid server-checked session and shows status totals and a filterable report list without exposing plaintext in public responses.
- `/admin/reports/[id]`: requires the same authorization, decrypts report fields server-side, displays status/edit controls, encrypts investigator notes before storing, and includes an authenticated cryptography-inspector tab.
- API Route Handlers cover report creation, tracking lookup, login/logout, admin report listing/detail, and status/note updates. Every request body and route parameter is validated with Zod; errors use explicit, non-sensitive responses.

## Benchmark and documentation

- `scripts/benchmark-aes.ts` runs ten encryption/decryption iterations for generated 100-, 500-, 1,000-, and 2,500-word inputs and prints average plaintext/ciphertext bytes and timings as a Markdown table.
- A tamper scenario changes ciphertext and verifies the exact integrity error.
- `README.md` documents Node/package setup, environment configuration and secure key generation, Prisma schema/seed commands, benchmark execution, local development, and demo credential caveats.
- `.env.example` contains placeholders and instructions only, never a real secret.

## Verification

- Add focused tests for crypto format, authenticated decryption, malformed payload/key handling, and tamper rejection, plus relevant validation/auth behavior where practical.
- Run the repository's available typecheck and production build. Run focused tests and benchmark after setting a valid local test key.
- Review that secret-bearing modules are server-only, session cookies are HTTP-only and same-site, public tracking responses are minimal, and request inputs are validated.

## Open implementation calls

- Use the simplest existing-compatible UI primitives and styling setup if the repository has no established convention; keep the interface responsive and keyboard accessible.
- Implement the requested demo scope without representing it as production hardened; call out its deployment limits in the README.
