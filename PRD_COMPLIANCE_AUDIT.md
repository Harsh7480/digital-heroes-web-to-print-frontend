# PRD Compliance Audit

The workspace did not contain a standalone PRD. The status below is based on the customer-account and product-catalogue requirements provided in the implementation requests.

## Customer account workflow (Task 5)

| Requirement | Status | Evidence |
|---|---|---|
| Customer registration and field validation | Implemented | Registration form validates required fields; `POST /auth/register` validates and normalizes name, email, phone, company, and password. |
| Duplicate email and phone handling | Implemented with limitation | Email conflicts use the existing unique constraint. Phone conflicts are checked under a PostgreSQL transaction advisory lock for registration and profile updates. No schema migration or unique phone index was added. |
| Customer login and logout | Implemented | Existing login/logout APIs and form use HttpOnly cookies; successful registration/login updates the auth context. Admin login remains role-restricted and staff login behavior is unchanged. |
| Protected customer pages and APIs | Implemented | The dashboard shell redirects unauthenticated users to login and retains the requested customer path. Backend protected routes continue to verify the access token and active user. |
| Customer profile display and updates | Implemented | `/auth/me` hydrates the account context; the profile form loads and updates the current account via `/auth/profile`, and addresses use customer address APIs. Profile changes use the authenticated user ID rather than a client-supplied ID. |
| Password change | Implemented | Settings posts current and new passwords to authenticated `POST /auth/change-password`. The server validates the current password, hashes the new password, revokes refresh sessions, and issues a new cookie session for the current browser. |
| No authentication tokens in localStorage | Implemented | The frontend stores only a limited user-profile cache in localStorage. Access and refresh tokens remain in HttpOnly cookies. |
| Responsive account UI and request states | Implemented | Account forms use existing responsive layout styles and show validation, loading, success, and API error states. |
| Real APIs rather than mock account settings | Implemented for requested workflows | Registration, login/logout, profile, saved address, and password flows use backend APIs. Local-only notification/regional preference save controls and demo-only 2FA/account-deletion actions were removed rather than reporting false success. |

## Product catalogue workflow (Task 6)

| Requirement | Status | Evidence |
|---|---|---|
| Six product divisions | Implemented | The homepage and catalogue expose Labels & Stickers, Race & Event Numbers, MTB Boards, Stamps, Trophies, and Laser-Cut Work. Division counts and linked products are derived from active products returned by the backend catalogue API. |
| Product listings, search, filters, sorting, and pagination | Implemented | The customer listing loads all pages from the existing public products API, then supports search, category and starting-price filters, sorting, and 12-product pages. Loading, empty, error, and retry states are present. |
| Product cards and details | Implemented | Cards and details use active backend product data, including published images, descriptions, starting prices, ratings, options, and features. Additional option groups are rendered from the product response. |
| Product availability and print specifications | Implemented | Product detail and configure routes use the active-product API; unavailable or archived products use a product-specific not-found state. Print specifications are shown only when the backend marks them admin-confirmed; otherwise the page states that none have been published. |
| Pricing integration | Implemented | The existing configurator continues to request quotes from the backend pricing API and display server-calculated quantity discounts, tax, and totals. No frontend pricing formula was added. |
| Fixture catalogue and gallery content | Removed from customer-facing pages | Homepage product highlights now use active backend products. Fabricated gallery projects, statistics, and images were removed. |
| Dynamic gallery | Incomplete — backend support unavailable | No gallery API or managed gallery data source exists in the inspected backend. The page now shows an honest empty state instead of fabricated examples; approved dynamic projects require a gallery data source/API. |
| Admin catalogue management | Preserved | No admin catalogue, category, option, pricing, or backend implementation was changed. |

## Remaining limitations

- Phone uniqueness is enforced by application transactions, not a database unique constraint. Pre-existing duplicate phone values are not reconciled, and writes outside these service paths are not covered. A database constraint would require a separately reviewed migration.
- Password changes revoke refresh tokens, but already-issued stateless access tokens remain usable until they expire.
- Notification preferences, regional preferences, two-factor setup, and account deletion do not have backend APIs and remain unimplemented.
- The registration page's terms/privacy links are placeholders, and acceptance is not persisted by the backend.
- A managed gallery workflow remains unavailable until a backend gallery API and approved project data are provided.
- Catalogue divisions are the six PRD labels; their counts and products are sourced from the active product list. The frontend does not depend on category text or prices stored in fixtures.
- No production or live database verification was performed. Backend regression tests use isolated stubs where applicable. A local browser check showed the gallery empty state and exercised a controlled product response, but the local API at `localhost:5000` was not accessible to the browser because of CORS; live catalogue data, full browser pagination/filter flows, and pricing were not verified in-browser.

## Database and deployment impact

No schema changes, migrations, seeds, production data changes, or deployments were performed. There are no database changes requiring approval in this implementation.

## Automated and browser verification

- Frontend `npm test`: passed, 3/3 tests (existing template workflow suite).
- Frontend `npm run typecheck`: passed.
- Frontend `npm run build`: passed.
- Backend `npm test`: passed, including account, payment, upload-ownership, catalogue-admin, product-image, and existing regression scripts.
- Browser: gallery empty state rendered. A controlled catalogue API response rendered a product priced above the former fixed filter ceiling. Full browser interaction checks could not complete because of the browser/API CORS limitation described above.

Automated tests and controlled browser mocks are not evidence of live production behavior.
