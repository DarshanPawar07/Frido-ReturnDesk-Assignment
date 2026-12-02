# ReturnDesk

A full-stack return request management application built for the Software Developer Intern take-home assignment. ReturnDesk enables support agents to raise, review, approve, reject and complete customer return requests while enforcing business rules and preserving historical records.

## Live Demo

- **Application:** https://frido-returndesk-olive.vercel.app/
- **Repository:** https://github.com/DarshanPawar07/Frido-ReturnDesk-Assignment

The application uses a persistent PostgreSQL database populated with synthetic demonstration data. Do not enter real customer information into the public demo.

## Features

- Create return requests with customer contact, order, item, quantity and reason details.
- Automatically generate unique, human-readable references.
- Search by customer name, email, order ID or reference; filter by status and reason; sort and paginate entirely on the server.
- Debounced search, status badges, loading, empty and error states.
- View request details and chronological, append-only notes.
- Enforce legal status transitions, approval resolutions and refund validation.
- Prevent duplicate live requests, restrict editing after a decision and support soft deletion.
- Responsive interface, inline validation, confirmation prompts and custom favicon.

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 15 App Router, React, Tailwind CSS |
| Backend | Node.js, Next.js Route Handlers |
| Language | TypeScript |
| Database | PostgreSQL (Neon) |
| Query layer | Drizzle ORM, node-postgres (pg) |
| Validation | Zod |
| Icons | Lucide React |
| Testing | Node.js Test Runner, tsx |
| Deployment | Vercel |

## Architecture

ReturnDesk uses a modular full-stack Next.js application. The frontend and backend share a repository and deployment but have separate responsibilities. The browser communicates with the backend over HTTP; it does not access PostgreSQL directly.

```text
React frontend
     | HTTP / JSON
     v
Next.js API route handlers
     v
Validation and request service layer
     v
Drizzle ORM / connection pool
     v
Neon PostgreSQL
```

## Project Structure

```text
.
├── drizzle/                    # Database migrations
├── src/
│   ├── app/
│   │   ├── api/requests/       # REST API endpoints
│   │   ├── requests/           # Create, detail and edit pages
│   │   ├── page.tsx            # Dashboard
│   │   ├── layout.tsx          # Root layout
│   │   ├── globals.css         # Global styles
│   │   └── icon.svg            # Favicon
│   ├── components/             # Reusable UI components
│   ├── db/
│   │   ├── index.ts            # Database connection
│   │   ├── schema.ts           # PostgreSQL schema
│   │   └── seed.ts             # Seed script
│   ├── services/
│   │   └── request.service.ts  # Business logic and queries
│   ├── lib/
│   │   ├── constants.ts        # Shared lifecycle rules
│   │   ├── validation.ts       # Zod schemas
│   │   ├── errors.ts           # Centralized error handling
│   │   └── api-client.ts       # Frontend API client
│   ├── types/                  # Shared TypeScript types
│   └── middleware.ts           # API method and route handling
├── tests/
│   ├── requests.test.ts        # API integration tests
│   └── errors.test.ts          # Error-handling unit tests
├── .env.example
├── drizzle.config.ts
├── package.json
└── README.md
```

## Getting Started

### Prerequisites

- Node.js 22 or another compatible Node.js version
- npm and Git
- PostgreSQL database (a Neon database is recommended)

### 1. Clone and install

```bash
git clone https://github.com/DarshanPawar07/Frido-ReturnDesk-Assignment.git
cd Frido-ReturnDesk-Assignment
npm ci
```

### 2. Configure the environment

Copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

On Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Set your own database connection string:

```env
DATABASE_URL=postgresql://username:password@hostname/database?sslmode=verify-full
```

For Neon, obtain the connection string from the Neon console. Use a pooled connection for the deployed application. The example above is a placeholder, not a usable credential. For local PostgreSQL, use the connection settings appropriate to that server. Never commit the real `.env` file.

### 3. Apply database migrations

```bash
npm run db:migrate
```

The committed migrations create the database tables, constraints, indexes and supporting database objects. The database role must have permission to create the required objects, including the `pg_trgm` extension. Generating new migrations is not required for a fresh setup.

### 4. Seed the database

```bash
npm run db:seed
```

On a clean database, the seed script creates 40 return requests and 100 notes, covering all five statuses and reasons, with examples of refunds, replacements and store credit. It uses predictable order identifiers to skip existing seed records and a transaction-level advisory lock to prevent concurrent seed executions from conflicting. All seeded customer data is fictional.

### 5. Start the application

```bash
npm run dev
```

Open http://localhost:3000.

### 6. Production build

```bash
npm run build
npm start
```

## Business Rules

All five mandatory rules are enforced by the backend. Frontend action restrictions are not the sole enforcement mechanism.

### 1. Controlled status transitions

```mermaid
flowchart TD
    A[Open] --> B[In Review]
    B --> C[Approved]
    B --> D[Rejected]
    C --> E[Completed]
```

Rejected and Completed are final. Invalid transitions return HTTP 409 Conflict.

### 2. Approval requires a resolution

Approval requires Refund, Replacement or Store Credit. Refund requires a positive amount; other resolutions must not include an amount. Zod validation and database CHECK constraints protect these conditions.

### 3. One live request per order and item

Open, In Review and Approved requests are live. A partial unique index prevents duplicate live order/item combinations, including concurrent creation attempts. Rejected, Completed and soft-deleted requests do not block a new request. Conflicts return HTTP 409.

### 4. Locked once decided

Customer and item details are editable only in Open and In Review. Notes can be added in any status as long as the request has not been removed.

### 5. Soft deletion

Only Open and Rejected requests can be removed. Removal sets `deletedAt`, excludes the request from list results and makes it inaccessible through normal detail endpoints, while retaining the database record and its notes.

### Allowed actions

| Status | Edit | Add note | Remove | Next status |
|---|---|---|---|---|
| Open | Yes | Yes | Yes | In Review |
| In Review | Yes | Yes | No | Approved, Rejected |
| Approved | No | Yes | No | Completed |
| Rejected | No | Yes | Yes | None |
| Completed | No | Yes | No | None |

## Database Design

The two primary tables are `return_requests` and `request_notes`. The names below describe logical fields in the TypeScript schema.

| Request field | Purpose |
|---|---|
| id | UUID primary key |
| reference | Unique human-readable reference |
| customerName, customerEmail, customerPhone | Customer contact details |
| orderId, itemId, itemName | Order and product identifiers/details |
| quantity | Positive integer |
| reason, status, resolution | Controlled enum values |
| refundAmount | Exact decimal amount, nullable |
| createdAt, updatedAt, deletedAt | Lifecycle timestamps; deletion timestamp is nullable |

| Note field | Purpose |
|---|---|
| id | Integer primary key |
| requestId | Foreign key to return request |
| content | Non-empty note text |
| createdAt | Note creation timestamp |

```mermaid
erDiagram
    RETURN_REQUESTS ||--o{ REQUEST_NOTES : contains
    RETURN_REQUESTS {
        uuid id PK
        varchar reference UK
        varchar customerName
        varchar customerEmail
        varchar orderId
        varchar itemId
        integer quantity
        numeric refundAmount
        timestamp deletedAt
    }
    REQUEST_NOTES {
        integer id PK
        uuid requestId FK
        text content
        timestamp createdAt
    }
```

PostgreSQL enforces unique references, positive quantities, valid resolution/refund combinations, restricted soft deletion, unique live order/item combinations, foreign keys and non-empty notes. References are generated using a PostgreSQL sequence (for example, `RD-2026-00001`), rather than counting rows. Refund amounts use `NUMERIC` and are represented as decimal strings in the API to preserve precision.

## REST API

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/requests` | List and search requests |
| POST | `/api/requests` | Create a request |
| GET | `/api/requests/:id` | Fetch details and notes |
| PATCH | `/api/requests/:id` | Update editable details |
| DELETE | `/api/requests/:id` | Soft-delete a request |
| PATCH | `/api/requests/:id/status` | Change status |
| POST | `/api/requests/:id/notes` | Append a note |

### List query parameters

| Parameter | Description |
|---|---|
| search | Customer, order or reference search |
| status | Filter by status |
| reason | Filter by reason |
| sort | Sort order: newest, oldest, customer_asc, customer_desc |
| page | Page number (default 1) |
| limit | Page size (default 10, maximum 50) |

Example:

```http
GET /api/requests?search=SEED&status=OPEN&reason=DAMAGED&sort=newest&page=1&limit=10
```

Search, filtering, sorting and pagination are executed together in PostgreSQL. List responses contain the requested page in `data` and pagination metadata in `pagination`. Detail and mutation responses use a `data` envelope, except successful deletion which returns no body.

### Create a request

`POST /api/requests` with `Content-Type: application/json`:

```json
{
  "customerName": "Example Customer",
  "customerEmail": "customer@example.com",
  "customerPhone": null,
  "orderId": "ORD-1001",
  "itemId": "SKU-001",
  "itemName": "Running Shoes",
  "quantity": 1,
  "reason": "DAMAGED"
}
```

The system generates the reference and initial `OPEN` status.

### Approve a request

`PATCH /api/requests/:id/status` (the request must be In Review):

```json
{
  "status": "APPROVED",
  "resolution": "REFUND",
  "refundAmount": "499.99"
}
```

### Error handling

Errors use a consistent machine-readable structure:

```json
{
  "error": {
    "code": "DUPLICATE_REQUEST",
    "message": "A live return request already exists for this order and item.",
    "details": null
  }
}
```

Validation errors may include field-specific messages in `details`.

| Status | Meaning |
|---|---|
| 200 | Successful retrieval or update |
| 201 | Resource created |
| 204 | Successful removal |
| 400 | Invalid JSON, identifier or query |
| 404 | Resource or endpoint not found |
| 405 | Method not allowed |
| 409 | Business-rule conflict |
| 422 | Validation failure |
| 500 | Unexpected server error |
| 503 | Database temporarily unavailable |

Middleware handles unknown API endpoints and unsupported methods with JSON responses. Recognized DNS, network and PostgreSQL availability errors return HTTP 503 with a safe, user-friendly message rather than exposing connection information to the client.

## Testing

### API integration tests

Start the development server in one terminal (`npm run dev`), then run in another:

```bash
npm test
```

Tests cover creation, generated references, duplicates, invalid inputs, combined list operations, status transitions, approval and refund rules, edit restrictions, chronological notes, soft deletion and HTTP errors.

Use a separate test database when possible. Integration tests create unique test records that persist in PostgreSQL, including soft-deleted records.

### Error-handling unit tests

```bash
npm run test:unit
```

These tests simulate DNS failures, timeouts, refused connections, wrapped and aggregate errors, PostgreSQL shutdowns and existing error mappings. No live database is needed. Expected warning/error logs are printed during simulated failures.

### Recorded results

| Suite | Passed | Failed |
|---|---:|---:|
| API integration tests (including parent test) | 34 | 0 |
| Error-handling unit tests | 16 | 0 |
| Total reported by test runner | 50 | 0 |

Both suites passed in separate development runs. The latest production build passed TypeScript checks and compilation. No dedicated ESLint configuration was detected by the build. These results are not a code coverage measurement.

## Design Decisions

1. **Full-stack Next.js instead of Express:** A single application reduces deployment and cross-origin configuration complexity within the assignment deadline. A dedicated service layer separates business logic from HTTP routing.
2. **PostgreSQL as the source of truth:** Transactions, foreign keys, unique indexes and CHECK constraints protect data integrity independently of UI behavior.
3. **Drizzle ORM:** Typed, SQL-oriented queries and explicit schema definitions keep database access transparent and maintainable.
4. **Partial unique index:** Application-only duplicate checks can race. Database-level uniqueness provides atomic enforcement of the one-live-request rule.
5. **Transactions and row locks:** State-dependent operations lock the relevant request before checking and updating it, reducing conflicting concurrent updates.
6. **Centralized Zod validation:** Shared schemas and lifecycle constants reduce duplication while keeping the backend authoritative.
7. **Server-side list operations:** SQL search, filters, deterministic ordering and pagination avoid downloading all rows. Search indexes and a 350 ms frontend debounce improve efficiency. A consistent transaction snapshot keeps list counts and results aligned.
8. **Soft deletion and append-only notes:** Historical records are preserved without cluttering the active desk. The application exposes no note-edit or note-delete endpoint.
9. **Monetary precision:** Exact decimal storage and string amounts avoid floating-point rounding issues.
10. **Error handling:** Expected business conflicts, invalid inputs and availability failures have distinct HTTP statuses and machine-readable codes.
11. **Vercel and Neon:** The frontend and Node.js API deploy together, while the database remains independent of deployments. Credentials are supplied via environment variables.

## Assumptions

- New requests start in Open. Email is required; phone is optional.
- Agents supply order and item identifiers, which are normalized for duplicate checking. There is no external order or inventory integration.
- Refund amounts are recorded in INR. The application records resolutions, not actual payment transactions or shipments.
- Removed requests are unavailable through normal API endpoints.
- Authentication and agent-specific permissions are outside the mandatory brief. The public demo is for synthetic data only.

## Deployment

Import the GitHub repository into Vercel as a Next.js project with the root directory set to `./`. Set `DATABASE_URL` as a server-side production environment variable. Apply migrations and seed the target database before using the deployed app. The existing deployment uses Neon PostgreSQL.

## Additional Improvements

Beyond the core requirements, development focused on reliability: automated API and unit tests, HTTP 503 connectivity handling, transaction-based concurrency protection, search indexes, repeatable seeding, mobile form overflow fixes, accessible validation messages and custom branding.

## Current Limitations and Future Work

The mandatory product functionality has been implemented. This is a standalone demonstration rather than a production service for real customer data. Authentication, role-based permissions, agent attribution on notes, a complete status-change audit trail, payment/order integrations, automated browser end-to-end tests, CI, dedicated ESLint configuration, rate limiting and production monitoring remain future improvements. Full browser coverage and independent clean-machine setup verification are not represented by the recorded automated test results.

## Development Time

Most development effort went into database design, schema constraints, backend business rules and API correctness. Frontend work received comparatively less time, with substantial effort reserved for testing, debugging, deployment and documentation.

| Activity | Approximate hours |
|---|---:|
| Planning and architecture | 1 |
| Database schema and migrations | 2 |
| Backend services and API | 3 |
| Seed data | 1 |
| Frontend development | 2.5 |
| Testing and debugging | 2.5 |
| Deployment and documentation | 1 |
| **Total** | **13** |

## Conclusion

ReturnDesk prioritizes data integrity, server-enforced lifecycle rules, predictable API behavior and persistent storage over basic CRUD functionality. The project includes a public deployment, database migrations, demonstration data, automated tests and setup documentation.
