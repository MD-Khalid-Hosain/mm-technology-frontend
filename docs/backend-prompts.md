# MM Technology: Laravel backend, step by step

Prompts for building the Laravel REST API that this Next.js frontend already expects.
Every endpoint, field name and error message below comes from the frontend code
(`src/lib/api/*.ts`, `src/types/*.ts`), so the backend matches the finished design.

## How to use this file

1. Create the Laravel project next to the frontend, e.g. `C:\laragon\www\mm-technology-backend`
   (Laragon serves it as `http://mm-technology-backend.test`).
2. In the backend repo, create `docs/frontend/` and copy into it:
   - this file;
   - the frontend folder `src/types/` (the exact JSON shapes);
   - the frontend folder `src/data/` (sample categories, products, PC parts, promo codes to seed from).
3. Run the **backend prompts** in order, in your AI assistant inside the backend repo.
   One prompt = one piece of work = one commit. Don't start the next one until its tests pass.
4. After a backend step, run its **frontend prompt** (marked "Frontend") in the frontend repo
   to switch that area from mock data to Laravel.

Order: B0 → F0 → B1 → B2 → F1 → B3 → F2 → B3.1 → F2.1 → B4 → B5 → B6 → F3 → B7 → F4 → B8 → F5 → B8.1 → F5.1 → B9 → B10 → B11.

---

## Ground rules (every backend prompt refers to these)

- **Stack:** current stable Laravel, PHP 8.3+, MySQL (Laragon), Laravel Sanctum personal access tokens, Pest tests.
- **Who calls the API:** only the Next.js server (Server Components, Server Actions, Route Handlers).
  The browser never calls Laravel directly, so there is no CORS or cookie auth. Auth is
  `Authorization: Bearer <token>`; every request sends `Accept: application/json`.
- **Request bodies:** snake_case keys, exactly as listed per endpoint.
- **Response bodies:** keys exactly as listed per endpoint. Objects that mirror a frontend type
  (`Product`, `Category`, `CartQuote`, `OrderSummary`, `OrderDetail`, `SavedBuild`, …) use the type's
  **camelCase** keys from `docs/frontend/types/`. A few wrapper keys are snake_case
  (`reward_points`, `recent_orders`, `payment_url`, `verification.code_length`, …): follow each endpoint.
  Always use API Resources; never return Eloquent models directly.
- **IDs are strings** in every response (`"12"`, not `12`). The frontend cart drops non-string ids.
- **Money** is whole Taka (integer BDT, no decimals). **Dates** are ISO 8601 strings.
- **Images** are absolute URLs (e.g. `http://mm-technology-backend.test/storage/products/x.webp`).
- **Errors:**
  - `401`: not signed in or invalid token.
  - `404`: not found.
  - `422`: `{ "message": "...", "errors": { "<request_key>": ["first message shown to the user"] } }`.
  - `429`: `{ "message": "..." }`.
  The frontend shows `message` and the first `errors` entry **verbatim**, so write them for customers.
- **Rich text** (product `description` and `seoContent`, category `description` and `seoContent`): HTML from the admin editor. Clean it on save with
  HTMLPurifier (`mews/purifier`) allowing only: p, br, h2, h3, h4, strong, em, u, s, ul, ol, li, blockquote,
  hr, and a[href] with http, https, mailto or tel links or a path starting with "/". Store and return it as a string.
- **Phone numbers:** stored normalised as `01XXXXXXXXX` (11 digits, `^01[3-9]\d{8}$`); accept
  `+8801…` / `8801…` / spaces / dashes on input.
- **Tests:** each step adds Pest feature tests that assert status codes, the exact JSON keys and the
  error messages listed here.

---

## B0 · Project setup

```text
You are setting up the Laravel REST API for "MM Technology", a computer shop in Bangladesh.
A finished Next.js frontend will call this API server-to-server. Read docs/frontend/backend-prompts.md
(section "Ground rules") and follow it in this and every later step.

Do now:
1. Configure MySQL (database mm_technology), APP_URL=http://mm-technology-backend.test, timezone Asia/Dhaka.
2. Install Laravel Sanctum (API tokens only) and Pest. Set the Sanctum token expiration to 30 days.
3. Make every /api route return JSON errors in the ground-rules format (401/403/404/422/429/500),
   including validation errors and model-not-found, also when Accept is missing.
4. Add a `GET /api/health` endpoint returning { "status": "ok" }.
5. Add a base API Resource convention: ids cast to strings, money as integers, dates as ISO 8601.
6. Add storage:link and a public disk for product images.
7. Add Pest tests for /api/health and for the JSON error format of a 404 and a 422.
Explain the folder structure you chose (Controllers/Api, Http/Requests, Http/Resources, Models,
Services, Enums) in the README.
```

## F0 · Frontend: switch each area to Laravel separately ✅ done

`src/lib/api/config.ts`: `apiBase(feature)` returns `API_BASE_URL` only for the features listed in
`API_FEATURES` (catalog, auth, cart, orders, pc-builder, admin; unset = all, the production default).
`auth` covers login, registration and My Account together because they share the session token.
Variables are documented in `.env.example`.

---

## B1 · Catalog database and seed data

```text
Follow docs/frontend/backend-prompts.md "Ground rules". Build the catalogue schema and seed it.

Shapes to support: Category, FeaturedCategory (docs/frontend/types/category.ts) and Product,
SpecGroup, ProductFaq, ContentSection (docs/frontend/types/product.ts).

Tables (adjust names if you have a better convention, keep the meaning):
- categories: id, parent_id, slug (unique across ALL categories), name, description (longtext, top SEO
  text: rich text HTML shown under the page title, nullable),
  icon (nullable, one of the CategoryIconName values), is_featured, featured_order, sort_order, is_active,
  seo_content (longtext, bottom SEO text: rich text HTML below the products, nullable), meta_title (varchar 120, nullable),
  meta_description (varchar 320, nullable), timestamps. At most 4 levels deep.
  The storefront URL is the slug path from the root, e.g. "components/ssd": store it as `path`
  and keep it updated when a category or its parent changes.
- brands: id, name (unique), slug (unique), timestamps.
  (No category_content_sections table: category SEO text is the seo_content column.)
- products: id, slug (unique), name, brand_id, category_id (most specific category), price, original_price,
  stock_status (in_stock | out_of_stock | pre_order | upcoming), stock_quantity, number (unsigned int,
  unique), code (varchar 20, unique: the Product ID), sku (varchar 60, unique), model, warranty,
  promo_label (offer badge text, varchar 40), highlights (json array of strings), rating_average, rating_count, is_active, timestamps.
- Product ID and SKU are automatic (same rules as docs/frontend/lib/product-codes.ts):
  - On create, give the product the next running `number`, starting at 1001, and set code = "MMT" + number
    (MMT1001, MMT1002, …). Take the number inside the insert transaction (e.g. lock a counter row or
    use max(number)+1 with a unique index and retry) so two admins saving at once never get the same one.
    Numbers are never reused, even after a delete, and code never changes on update.
  - sku: when the request leaves it empty, generate <CATEGORY>-<BRAND>-<number>: CATEGORY = first 3
    letters/digits of the product's top-level category slug, BRAND = first 4 letters/digits of the brand
    name, both upper case (non letters/digits removed), e.g. LAP-ASUS-1001, COM-GIGA-1003. A SKU typed
    by the admin is kept as entered. The seeder keeps the codes and SKUs in src/data/products.ts.
- product_images: product_id, path, sort_order (first image = main `image`, the rest = `gallery`).
- product_attributes: product_id, key (^[a-z][a-z0-9_]{0,30}$, e.g. processor, memory, storage,
  graphics, cores, threads, socket, chipset, memory_type, memory_support), value (display text,
  e.g. "Intel Core i5", "DDR5", "DDR4/DDR5"). These drive the listing filters and PC Builder compatibility.
- product_spec_groups + product_spec_rows (title; label, value; sort_order).
- products also has description (longtext, rich text HTML, nullable) and seo_content (longtext, rich text HTML,
  nullable): see "Rich text" in the ground rules. (Replaces the earlier product_description_sections table.)
- products also has meta_title (varchar 120, nullable) and meta_description (varchar 320, nullable): plain text
  for search results; may contain the same placeholders as seo_content.
- product_faqs (question, answer, sort_order).
- product_sections: product_id, section (flash | featured | latest | best-selling), sort_order.
- settings (key/value): flash_sale_ends_at.

Rules:
- A product slug must not equal a top-level category slug or a reserved word: search, api, login,
  register, forgot-password, account, pc-builder, user, cart, checkout, admin (validate on save).
- Seeders: port the sample data in docs/frontend/data/categories.ts, categoryContent.ts, products.ts
  and pcParts.ts so the site looks the same after switching. Keep the same slugs; product ids may change.
Add model tests for path generation and the slug rules.
```

## B2 · Catalog read API

```text
Follow docs/frontend/backend-prompts.md "Ground rules". Public, read-only catalogue endpoints.
Use docs/frontend/types/{category,product,listing}.ts for every object shape (camelCase keys).

Product resource (full) = type Product: id, slug, name, brand (brand name), categorySlug, price,
originalPrice, image, stockStatus, highlights, attributes { key: value }, promoLabel, gallery, code,
sku, model, warranty, rating { average, count }, specifications [{ title, rows: [{ label, value }] }],
description (rich text HTML string), faqs [{ question, answer }], seoContent (rich text HTML string; may contain
the placeholders {name} {brand} {price} {regular_price} {warranty} {stock} {year}, which the frontend fills in:
return them unchanged), metaTitle and metaDescription (plain text, placeholders unchanged; used for the page
<title> and meta description). Omit optional keys that are empty.
Listing cards use the same resource; you may leave out specifications/description/faqs/gallery there.

Endpoints:
- GET /api/categories → { data: Category[] } full active tree (id, slug, path, name, children), every
  level in sort_order (the admin's order; the store's category bar and mobile menu show them in this
  order). Hidden
  categories (is_active = 0) and everything below them are left out here, in /featured and in /resolve.
- GET /api/categories/featured → { data: FeaturedCategory[] } (slug, path, name, icon), by featured_order.
- GET /api/products/sections/{section} → { data: Product[] } for featured | latest | best-selling | flash.
- GET /api/flash-sale → { endsAt, products: Product[] }.
- GET /api/resolve?path=monitor/gaming-monitor →
    { type: "category", category: Category (+ description (top SEO text) and seoContent (bottom SEO text),
      both rich text HTML strings, metaTitle,
      metaDescription; placeholders {name} {count} {min_price} {max_price} {year} returned unchanged),
      trail: Category[] (root → this category), stats: { count, minPrice, maxPrice } }
  | { type: "product", product: Product }   | 404.
  A full category path wins; a single segment that is not a category is looked up as a product slug.
- GET /api/products/{slug} → { data: Product } | 404.
- GET /api/categories/{slug}/products → ProductListing (see below). Includes products of all descendant categories.
- GET /api/products/search?q= → { data: Product[] } every word of q must appear in name or brand; max 60.
- GET /api/products/suggest?q=&limit=10 → { total, data: ProductSuggestion[] }
  (id, slug, name, image, price, originalPrice, stockStatus); total = all matches.
- GET /api/products/{slug}/related?limit=8 → { data: Product[] } same category first, then the rest of the
  parent category, then the rest of the top-level category, then other products.
- GET /api/storefront-paths → { data: string[] } every category path and product slug (for prerendering).

ProductListing (category page and PC Builder):
  query params: q, sort (default | price_asc | price_desc | name_asc), page (1-based), per_page (20 | 40 | 60,
  default 20), min_price, max_price, and any facet key with comma-separated values, e.g.
  ?brand=asus,msi&processor=intel-core-i5&availability=in-stock
  response: { products, total, page, perPage, pageCount, facets, priceBounds: { min, max } }
  - q: every word must appear in the product name.
  - page is clamped to 1..pageCount; pageCount is at least 1.
  - facets: [{ key, label, options: [{ value, label, count }] }] built from the WHOLE category
    (not the filtered result) so options never disappear while filtering.
    Facet order: availability, brand, then attribute keys. "availability" always lists all four
    statuses with labels "In Stock", "Out of Stock", "Pre-Order", "Up Coming" (count may be 0);
    other facets only show values that exist and are sorted naturally by label.
    option.value = label lower-cased, every run of non [a-z0-9] characters replaced by "-", trimmed
    ("Intel Core i5" → "intel-core-i5"). Filters compare against this value.
    Labels: brand "Brands", processor "Processor Model", graphics "Graphics Chipset", memory "Memory Size",
    storage "SSD Size", cores "Number of Cores", threads "Number of Threads", socket "Socket",
    chipset "Chipset", memory_type "Memory Type", memory_support "Memory Support"; others Title Case.
  - priceBounds: min/max price of the whole category.
Cache these responses (e.g. 10 minutes) and clear the cache when catalogue data changes.
Feature tests: resolve (category, product, 404), listing filters/sort/pagination/facet counts, suggest, related.
```

## F1 · Frontend: catalog from Laravel ✅ done

```text
Switch src/lib/api/catalog.ts to the Laravel catalogue API (feature "catalog") described in
docs/backend-prompts.md step B2, keeping every function signature and the "use cache" + cacheLife
setup. Map the responses to the existing types, add the Laravel image host to images.remotePatterns
in next.config.ts (uploads are webp; the seeded .svg placeholders are served unoptimized automatically,
so dangerouslyAllowSVG stays off), and keep the mock data as the fallback when the feature is off.
The cart, orders and PC Builder mocks look products up in src/data: make them read products through
the catalog layer (e.g. a getProductsByIds helper) so they keep working with Laravel product ids.
Then check home, category, product, search, live search and 404 pages in the browser.
```

---

## B3 · Customer registration (OTP), login, logout

```text
Follow docs/frontend/backend-prompts.md "Ground rules". Customer auth with Sanctum tokens.
Customer resource (docs/frontend/types/auth.ts → Customer): { id, name, email, phone }.

Registration happens in two steps: the account is created only after the one-time code is verified.
- POST /api/auth/register  { name, phone, email, password, password_confirmation }
  → 202 { verification: { id, phone, email, code_length, expires_in, resend_in } }
    id = uuid; phone and email MASKED ("017******78", "ra***@example.com");
    expires_in / resend_in = seconds remaining.
  → 422 errors keyed name | phone | email | password | password_confirmation, e.g.
    "An account with this mobile number already exists.", "An account with this email address already exists.",
    "Password must be 72 characters or fewer." (password 8–72 characters: bcrypt uses only the first 72 bytes).
  → 429 { message: "Too many codes were sent to this mobile number. Please try again in N minutes.", retry_after }
    at most 6 codes per mobile number per hour, first sends and resends together (per number, not per IP:
    every request comes from the Next.js server).
  Store a pending_registrations row: uuid, name, phone, email, password hash, code hash, expires_at (10 min),
  resend_available_at (30 s), attempts_left (5). Code: 4 random digits, sent by SMS and email.
- GET /api/auth/register/{id} → 200 { verification } | 404 (unknown) | 410 (expired or closed).
- POST /api/auth/register/{id}/verify  { code, device_name }
  → 201 { token, customer }  (creates the customer, deletes the pending row, issues a token)
  → 422 { message: "The code is incorrect. 2 attempts left." } (or "This code has expired. Please request a new code.")
  → 410 / 404 / 429 { message } when it can no longer be completed, e.g.
    "Too many incorrect attempts. Please start over." (the 5th wrong code; the pending row is closed and later
    calls get 410). 404 and 410 use "This verification has expired. Please start your registration again."
    A registration closes 1 hour after it starts. If the phone or email was registered by someone else in the
    meantime → 410 "An account with this mobile number already exists. Please sign in." (or "email address").
  → 422 errors.code "Enter the full code we sent you." when the code is not 4 digits.
- POST /api/auth/register/{id}/resend → 200 { verification } (new code, old one stops working)
  → 429 { message: "Please wait 25s before requesting a new code.", retry_after } | 404 / 410.
- POST /api/auth/login  { login, password, device_name }   login = email or 01XXXXXXXXX
  → 200 { token, customer } | 401 { message: "The phone number / email or password is incorrect." }
  Throttle: 5 attempts per minute per login + IP →
  429 { message: "Too many login attempts. Please wait a minute and try again." }
- GET /api/auth/me (Bearer) → { customer, reward_points, unread_notifications } | 401.
- POST /api/auth/logout (Bearer) → 204, revokes the current token only.

SMS: make an SmsSender interface with a "log" driver (writes the code to the log) for local work and a
placeholder driver for a Bangladeshi SMS gateway, chosen by env. Email the code with a simple Mailable.
Queue both. Feature tests for every path above (wrong code, attempts, expiry, resend wait, login throttle).
```

## F2 · Frontend: auth from Laravel

```text
Turn on the "auth" feature (login, registration and My Account) against the Laravel API from
docs/backend-prompts.md B3/B4.
Remove nothing; the dev mocks stay for when the features are off. Show the reward points history on
/user/reward-points from GET /api/account/reward-points. Test register → OTP → profile, login with phone
and with email, wrong password, profile/address/password forms, logout, and the header account menu.
```

## B3.1 · Forgot / reset password (SMS code) ✅ done

The frontend pages are built: `/forgot-password` (mobile number or email), then
`/forgot-password/{id}` (the code, then the new password on the same page). They call the endpoints
below from `src/lib/api/auth.ts`. The reset object reuses the registration verification shape plus `verified`
(`docs/frontend/types/auth.ts` → `PasswordReset`).

```text
Follow docs/frontend/backend-prompts.md "Ground rules" and reuse the B3 OTP pieces (SmsSender, code mail,
4-digit code, hashing, timers). A password reset happens in three calls:

- POST /api/auth/password/forgot  { login }   login = email or 01XXXXXXXXX (normalise phones as in B3)
  → 202 { reset: { id, phone, email, code_length, expires_in, resend_in, verified: false } }
    id = uuid; phone and email MASKED as in B3 ("017******78", "ra***@example.com"); email "" (or null) when
    the account has none. Send the code by SMS to the account's phone, and by email when it has one.
  → 422 errors.login "We couldn't find an account with that mobile number or email address."
    (registration already reveals whether a number is taken, so there is nothing to hide here;
    a blocked or deleted account gets the same message).
  → 422 errors.login "Enter a valid email or an 11-digit mobile number (01XXXXXXXXX)." when it is neither.
  → 429 { message: "Too many codes were sent to this account. Please try again in N minutes.", retry_after }
    at most 6 codes per account per hour, first sends and resends together.
  Store a password_resets row (not Laravel's password_reset_tokens table): uuid, customer_id, code hash,
  expires_at (10 min), resend_available_at (30 s), attempts_left (5), verified_at (null).
  A new forgot request for the same account closes its earlier open resets.

- GET /api/auth/password/reset/{id} → 200 { reset } | 404 (unknown) | 410 (expired, used or closed).
  While not verified: expires_in = seconds until the code expires (an expired code is still 200, so the
  customer can resend). Once verified: expires_in = seconds left to choose the password; when that runs
  out → 410.

- POST /api/auth/password/reset/{id}/verify  { code }
  → 200 { reset } with verified: true and expires_in reset to 10 minutes (time to choose the password).
    Verifying an already verified reset returns the same 200.
  → 422 { message: "The code is incorrect. 2 attempts left." } (or "This code has expired. Please request a new code.")
  → 422 errors.code "Enter the full code we sent you." when the code is not 4 digits.
  → 410 / 404 / 429 { message } when it can no longer be completed: the 5th wrong code closes the reset with
    "Too many incorrect attempts. Please request a new code."; 404 and 410 use
    "This reset link has expired. Please request a new code."

- POST /api/auth/password/reset/{id}/resend → 200 { reset } (new code, old one stops working)
  → 429 { message: "Please wait 25s before requesting a new code.", retry_after } (30 s wait, plus the
    hourly limit above) | 409 { message: "This code has already been confirmed. Choose your new password." }
    | 404 / 410.

- POST /api/auth/password/reset/{id}  { password, password_confirmation, device_name }
  → 200 { token, customer }: saves the new password (8–72 characters, as in B3), closes the reset,
    REVOKES ALL the customer's existing tokens (signs out every other device), then issues a new token.
    Send an SMS "Your MM Technology password was changed. If this wasn't you, call 09609663284."
    (and the same by email when the account has one).
  → 422 errors.password / errors.password_confirmation (same messages as B3 registration).
  → 403 { message: "Please confirm the code first." } when the reset is not verified.
  → 404 / 410 { message: "This reset link has expired. Please request a new code." }

Feature tests for every path above: unknown account, phone and email login, masked fields, wrong code and
attempts, expiry, resend wait and hourly limit, verify then reset, reset without verify (403), reset after
the 10 minutes (410), old password stops working, new one logs in, other tokens revoked, used reset → 410.
```

## F2.1 · Frontend: forgot password from Laravel ✅ done

```text
Nothing to switch: the pages use the "auth" feature, which is already on Laravel. After B3.1, test
phone and email, wrong code, resend, the new password form errors, signing in with the new password,
and that the old password and other sessions stop working.
```

## B4 · Customer account

```text
Follow docs/frontend/backend-prompts.md "Ground rules". All endpoints need the customer's Bearer token.
Types: docs/frontend/types/account.ts (DeliveryAddress, OrderSummary).

- GET /api/account/overview → { customer, reward_points, unread_notifications,
    address: DeliveryAddress | null, recent_orders: OrderSummary[] (latest 5) }
  DeliveryAddress = { name, phone, district, area, address }.
  OrderSummary = { id, number, placedAt, total, paymentStatus (unpaid|partial|paid|refunded),
                   status (pending|processing|shipped|delivered|cancelled) }.
- GET /api/account/orders → { data: OrderSummary[] } newest first.
- PUT /api/account/profile { name, email } → { customer } | 422 (email unique: "An account with this
  email address already exists."). The phone number cannot be changed here.
- PUT /api/account/address { name, phone, district, area, address } → { address } | 422.
  name, district and area max 60 ("Name / District / Area must be 60 characters or fewer."), address max 200.
  One default delivery address per customer (customer_addresses table, ready for more later).
- PUT /api/account/password { current_password, password, password_confirmation } → 204 | 422
  ("Your current password is incorrect.", 8–72 characters, "Choose a password different from your current one.")
  | 429 { message: "Too many attempts. Please wait a minute and try again." } (5 tries per minute per customer).
  Revoke the customer's other tokens and keep the current one.
- GET /api/account/reward-points → { balance, data: [{ id, points (+ earned / − spent), reason, createdAt }] }
  Reward points live in a reward_point_transactions ledger; the balance is its sum.
Feature tests for each endpoint, including 401 without a token and another customer's data never leaking.
```

## B5 · Checkout settings, promo codes, cart quote

```text
Follow docs/frontend/backend-prompts.md "Ground rules". The browser only sends product ids and
quantities: the server decides every price, discount and fee. Type: docs/frontend/types/cart.ts.

Tables: promo_codes (code unique upper-case, label, type fixed|percent, amount, percent, max_discount,
min_subtotal, starts_at, ends_at, usage_limit, per_customer_limit, is_active), shipping_methods
(id slug, label, fee, eta, sort_order, is_active), payment_methods (id slug, label, description,
sort_order, is_active). Seed from docs/frontend/data/checkout.ts (MMTECH500, SAVE5, inside-dhaka 80,
outside-dhaka 150, pickup 0, cod, online). Setting: reward point value = 1 Taka per point.

- GET /api/checkout/options → { shipping_methods: [{ id, label, fee, eta }], payment_methods: [{ id, label, description }] }
- POST /api/cart/quote (Bearer optional)
  { items: [{ product_id, quantity }], promo_code, reward_points, shipping_method }
  → CartQuote with camelCase keys exactly as the TS type:
  { lines: [{ productId, slug, name, image, price, originalPrice, quantity, lineTotal, stockStatus,
              available, maxQuantity }],
    itemCount, subtotal, savings, promo: { code, label, discount } | null, promoError?,
    reward: { points, discount } | null, rewardError?, availablePoints (null for guests),
    shipping (null when no method chosen or no orderable lines), total, hasUnavailable }
  Rules (match the frontend mock in src/lib/api/cart.ts):
  - Merge duplicate ids, max 50 lines, quantity 1..10 (and not above stock for in_stock items).
  - Unknown/inactive products are left out of lines and make hasUnavailable true.
  - available = stockStatus is in_stock or pre_order. Only available lines count toward itemCount,
    subtotal and savings. savings = Σ (originalPrice − price) × quantity.
  - Promo: code is trimmed and upper-cased. Unknown/inactive → promoError "This promo code is not valid.";
    below min_subtotal → "Add ৳1,200 more to use SAVE5." (Taka sign, thousands commas);
    expired or used up → "This promo code has expired."; fixed = amount, percent = round(subtotal × % / 100)
    capped at max_discount; never more than the subtotal.
  - Reward points: guest asking for points → rewardError "Log in to use your reward points.";
    more than the balance → "You have 120 reward points." (singular "point" for 1);
    discount = min(points × value, subtotal − promo discount); points used = ceil(discount / value).
  - total = max(0, subtotal − promo − reward) + shipping.
Feature tests for every rule and message above, guest and signed-in.
```

## B6 · Orders

```text
Follow docs/frontend/backend-prompts.md "Ground rules". Types: OrderSummary and OrderDetail in
docs/frontend/types/account.ts; CartQuote in docs/frontend/types/cart.ts. Price orders with the existing
App\Services\Checkout\CartPricing (B5) so an order always totals exactly what the last quote showed.

Tables
- orders: customer_id, number (unique), status (pending|processing|shipped|delivered|cancelled),
  payment_status (unpaid|partial|paid|refunded), subtotal, promo_code, promo_discount, reward_points,
  reward_discount, shipping_fee, total; shipping_method (id) + shipping_method_label, payment_method (id)
  + payment_method_label (label snapshots, so renaming a method never changes old orders);
  address snapshot (receiver_name, receiver_phone, district, area, address), note (max 500), timestamps.
- order_lines: order_id, product_id (nullable, nullOnDelete), slug, name, image, price, original_price,
  quantity, line_total (snapshots: a later price change or product delete never changes the order).
- order_status_events: order_id, status, note, created_at (one row on create; the admin Orders
  screen uses it later).
- promo_code_usages: promo_code_id, customer_id, order_id (counts for usage_limit and per_customer_limit).
- Order number: "MM-" + running number, starting at MM-100101. Take it inside the insert transaction
  (counter row or max+1 with the unique index and retry), never reused.

POST /api/orders (Bearer, customer token)
  { items: [{ product_id, quantity }], promo_code, reward_points, shipping_method, payment_method,
    address: { name, phone, district, area, address }, note, save_address }
  → 201 { order: { number }, payment_url? }   (payment_url only for online payment, from B8)
  Validation (422; `message` = the first error itself, without Laravel's "(and 1 more error)"):
  - items empty → "Your cart is empty."
  - name min 2 / max 60 → "Enter the receiver's full name."; phone → ground rules normalising,
    "Enter a valid 11-digit mobile number (01XXXXXXXXX)."; district / area required, max 60 →
    "Enter your district or city." / "Enter your area or thana."; address min 5, max 200 →
    "Enter your house, road and block / village."
  - shipping_method not an active method → "Choose a delivery method."; payment_method not active →
    "Choose a payment method."
  - payment_method "online" until B8 → "Online payment is not available yet. Please choose Cash on Delivery."
  - note max 500.
  The frontend shows only `message` on this endpoint, so it must read well on its own.
  Then, in ONE DB transaction:
  1. Lock the products (lockForUpdate), the promo code row and the customer row (reward balance),
     then price with CartPricing.
  2. Refuse (422, nothing saved) when: hasUnavailable (unknown, inactive, out_of_stock or upcoming
     products) → "Some products in your cart are no longer available. Please review your cart.";
     an in_stock line asks for more than stock_quantity → "Only 2 left of <product name>. Please
     update your cart." (stock 0 counts as unavailable: the message above); promoError or rewardError → that exact message.
  3. Decrement stock_quantity for in_stock lines (pre_order lines don't touch stock). A product that
     reaches 0 becomes out_of_stock.
  4. Store the order, lines and first status event; record the promo usage; write a negative
     reward_point_transactions row ("Used on order MM-100101") when points were used.
  5. save_address true → save it as the customer's default address (B4).
  After commit: CatalogChanged::notify() when any stock changed (the store shows stock status),
  and queue the confirmation SMS (existing SMS service, under 160 characters, e.g.
  "MM Technology: Order MM-100101 placed. Total Tk 72,070. We will call you to confirm.") and an
  email when the customer has one.
  New orders: status pending, payment_status unpaid. Reward points are not earned here (later, when
  an order is delivered).
  429 { message: "Too many orders in a short time. Please wait a minute and try again." }
  (10 per minute per customer).

GET /api/orders/{number} (Bearer; the customer's own orders only, anything else 404) → OrderDetail:
  { id, number, placedAt, total, paymentStatus, status,
    lines: [{ productId, slug, name, image, price, quantity, lineTotal }],
    subtotal, discount (promo + reward), shipping, shippingMethod (label), paymentMethod (label),
    address: { name, phone, district, area, address }, note? (omit when empty) }
  productId of a deleted product: keep the stored id as a string.

Fill the B4 endpoints that were waiting for orders:
- GET /api/account/orders → { data: OrderSummary[] } newest first.
- GET /api/account/overview → recent_orders = the latest 5 OrderSummary.

Feature tests: order placed and totals equal the quote (with promo, points and shipping); the
422 cases and messages above; two customers racing for the last unit (one succeeds, the other gets
the unavailable message and nothing is saved); promo usage_limit and per_customer_limit;
reward balance after an order; the snapshots survive a price change; another customer's order is 404;
401 without a token; account orders and overview list the new order.
```

## F3 · Frontend: cart, checkout and orders from Laravel ✅ done

```text
Turn on the "cart" and "orders" features against Laravel (docs/backend-prompts.md B5/B6). Load shipping
and payment methods from GET /api/checkout/options instead of src/data/checkout.ts (cache them), and
remove the mock promo rules from the client bundle. Test the mini cart, cart page (promo valid/invalid,
reward points), checkout validation, placing an order, the success page and order history.
```

---

## B7 · PC Builder ✅ done

```text
Follow docs/frontend/backend-prompts.md "Ground rules". Types: docs/frontend/types/pc-builder.ts.

- GET /api/pc-builder/components → { data: BuilderGroup[] } groups "Core Components",
  "Peripherals & Others", "Accessories" with components { key, label, icon, required?, dependsOn?,
  categorySlugs } seeded from docs/frontend/data/pcBuilder.ts (keys: processor, motherboard, ram,
  storage, graphics-card, power-supply, cpu-cooler, casing, monitor, case-fan, ups, software, mouse,
  keyboard, headphone). Store them in tables so admins can change them later.
- GET /api/pc-builder/components/{key}/products?with_processor=&with_motherboard=&with_ram=&{listing params}
  → ProductListing (same as B2) + compatibleWith (string, e.g. "Intel Core i5-13400 (LGA1700)").
  Products come from the component's categories (and their descendants); available products first.
  Compatibility uses product attributes socket, memory_type, memory_support ("DDR4/DDR5"):
    processor ↔ motherboard: same socket;
    ram: memory_type equals the motherboard's memory_type and is in the processor's memory_support;
    motherboard: same socket as the processor and same memory_type as the chosen RAM.
  Peers: processor checks motherboard; motherboard checks processor and ram; ram checks processor and motherboard.
  Unknown with_* ids are ignored. 404 for an unknown component key.
- POST /api/pc-builds (Bearer) { items: [{ component, product_id }] } → 201 { id }
- GET /api/pc-builds (Bearer) → { data: SavedBuild[] } = [{ id, createdAt, total,
    items: [{ component (label, e.g. "Processor"), productId, name, price }] }] newest first.
  Store name and price snapshots so old builds still show what was chosen.
Feature tests for the compatibility filters and saved builds.
```

## F4 · Frontend: PC Builder from Laravel ✅ done

```text
Turn on the "pc-builder" feature (docs/backend-prompts.md B7). Test choosing each component with
compatibility filtering, saving a build and the Saved PC Builds page.
```

---

## B8 · Online payment ✅ done

```text
Follow docs/frontend/backend-prompts.md "Ground rules". Add online payment for payment_method "online"
with SSLCommerz (bKash, Nagad, Rocket, cards) behind a PaymentGateway interface so another gateway can
be added later. Use sandbox credentials from env.
- POST /api/orders returns payment_url (the gateway checkout page) for online orders.
- Success / fail / cancel callbacks and the IPN validate the transaction with the gateway, are idempotent,
  update paymentStatus (paid / unpaid) and store every gateway response in a payments table.
- After payment, redirect the customer to FRONTEND_URL/checkout/success/{number}?payment=success|failed|cancelled.
- Unpaid online orders are cancelled after 30 minutes by a scheduled job, which returns stock and reward points.
Feature tests with a faked gateway.
```

## F5 · Frontend: payment result ✅ done (apart from the retry buttons: B8.1 / F5.1)

```text
On /checkout/success/[number], read ?payment=success|failed|cancelled and show the right message.
The order's paymentStatus is the source of truth ("paid" shows "Payment received." whatever ?payment
says). Done. The "Try payment again" and "Pay with Cash on Delivery" buttons wait for B8.1 (F5.1).
```

---

## B8.1 · Retry payment / switch to Cash on Delivery

The result page (`/checkout/success/{number}?payment=failed|cancelled`, F5) will offer two buttons on an
online order that is still waiting for payment: **Try payment again** and **Pay with Cash on Delivery**.
They are designed but not built: they need these endpoints.

```text
Follow docs/frontend/backend-prompts.md "Ground rules". Builds on B6 (orders) and B8 (online payment).

Who may call: the customer who owns the order (Bearer, customer token). Another customer's order or an
unknown number → 404, no token → 401. Both actions are only for a "payable" order:
payment_method "online", status pending, payment_status unpaid, and its reservation not yet over.

OrderDetail (GET /api/orders/{number}) gains two keys, so the page knows when to show the buttons:
- paymentMethodId: the method id ("cod" | "online"); paymentMethod stays the label.
- payBefore: ISO date-time when the reservation ends; only on a payable order, omitted otherwise.

POST /api/orders/{number}/payment/retry (Bearer) → 200 { payment_url }
  Starts a new gateway session for the order total (B8's PaymentGateway); the customer is sent to
  payment_url and comes back to /checkout/success/{number}?payment=… as in B8.
  Each retry restarts the 30-minute reservation (the B8 cancel job uses the new payBefore).
  → 409 { message } when the order is not payable:
    "This order has already been paid."                (payment_status paid)
    "This order was cancelled. Please place a new order." (status cancelled, incl. after the 30 minutes)
    "This order is no longer waiting for online payment." (anything else)
  → 429 { message: "Too many payment attempts. Please call us on 09609663284." }
    at most 3 retries per order.
  → 503 { message: "Online payment is unavailable right now. Please try again shortly or pay with Cash on Delivery." }
    when the gateway cannot create a session.

POST /api/orders/{number}/payment/cash-on-delivery (Bearer) → 200 OrderDetail (the updated order)
  Switches the order to Cash on Delivery: payment_method "cod" with its current label snapshot,
  payBefore cleared (the cancel job skips it), the order stays pending / unpaid. Add an
  order_status_events row with note "Payment method changed to Cash on Delivery by the customer."
  (the admin timeline shows it), and send the same "order placed" SMS as B6.
  → 409 { message } as above when the order is not payable, or when Cash on Delivery is not an active
    payment method: "Cash on Delivery isn't available for this order. Please call us on 09609663284."

Late payments: if a gateway payment for an earlier session of the order succeeds after a retry or after the
switch to Cash on Delivery, still record it and set payment_status paid (payment_method back to "online"),
with an order_status_events note, so no money is lost; a second successful session for an already paid
order is recorded and flagged for refund in the admin note, never charged silently.

Feature tests: retry returns a payment_url and moves payBefore; the 409 cases and messages; the 4th
retry → 429; switching to Cash on Delivery (event row, SMS queued, cancel job skips it); another
customer's order → 404; late successful payment after the switch → paid.
```

## F5.1 · Frontend: retry payment buttons

```text
After B8.1: on /checkout/success/{number} with ?payment=failed|cancelled, when the order has
paymentMethodId "online", status pending, paymentStatus unpaid and payBefore in the future, show
"Try payment again" (POST …/payment/retry, then send the browser to payment_url) and
"Pay with Cash on Delivery" (POST …/payment/cash-on-delivery, then show the normal confirmation).
Show the time left until payBefore, and the 409 / 429 / 503 messages as they come.
```

---

## B9 · Admin authentication and roles

```text
Follow docs/frontend/backend-prompts.md "Ground rules". Staff are a separate `admins` table and model
(not customers), using Sanctum tokens with the ability "admin". Customer tokens must never pass admin
routes. Roles and permissions with spatie/laravel-permission: super_admin, manager, staff.
Admin resource (docs/frontend/types/admin.ts): { id, name, email, role } (role = first role name).
Permissions: super_admin and manager can do everything in the catalogue; staff can view categories,
brands and products but not change them. A signed-in admin without the permission gets 403 { message }
(the frontend shows its own text for 403). Customer tokens on admin routes get 401; a disabled staff
account gets 403.

- POST /api/admin/auth/login { email, password, device_name }
  → 200 { token, admin } | 401 { message: "The email or password is incorrect." }
  → 429 { message: "Too many login attempts. Please wait a few minutes and try again." } (5 per minute per email + IP)
- GET /api/admin/auth/me (Bearer) → { admin } | 401 | 403 (inactive staff)
- POST /api/admin/auth/logout (Bearer) → 204
Log every admin login (success and failure: email, IP, user agent, time).
Seeder: one super admin from env (ADMIN_EMAIL, ADMIN_PASSWORD). Feature tests for all of the above.
```

## B10 · Admin management API

```text
Follow docs/frontend/backend-prompts.md "Ground rules". Admin endpoints under /api/admin, all requiring
an admin token and a permission per action. Build them one module at a time, each with tests:
1. Categories and brands: build exactly the contract in "B10.1 · Admin categories & brands API" below.
2. Products: build exactly the contract in "B10.2 · Admin products API" below (the admin screens use it).
3. Orders: build exactly the contract in "B10.3 · Admin orders API" below.
4. Customers: build exactly the contract in "B10.4 · Admin customers API" below.
5. Promo codes, delivery and payment methods: build exactly the contract in "B10.5 · Admin promo codes & store settings API" below.
   (The flash sale end time moves to the Flash Sale screen, designed later with Homepage.)
6. Staff and roles (super_admin only).
7. Dashboard stats: today's orders and sales, pending orders, low stock, new customers.
8. Invoices: build exactly the contract in "B10.8 · Invoices: line snapshots, amount paid, store details" below.
Whenever catalogue data changes, call the frontend revalidation webhook from a queued job:
POST {FRONTEND_URL}/api/revalidate, header x-revalidate-secret: {REVALIDATE_SECRET}, JSON { "tags": ["catalog"] }
→ 200 { revalidated: string[] } | 400 | 401 | 503. Send nothing while FRONTEND_URL or REVALIDATE_SECRET is empty.
The frontend has the same REVALIDATE_SECRET in its .env.local.
```

## B10.1 · Admin categories & brands API

The admin Categories and Brands screens (A2) are built against this contract. The frontend code is
`src/lib/api/admin-catalog.ts`; shapes are in `docs/frontend/types/admin-catalog.ts`.

```text
Follow docs/frontend/backend-prompts.md "Ground rules". Admin categories and brands API for the A2 screens.
Shapes: AdminCategoryNode, AdminCategory, AdminFeaturedCategory, AdminBrand in
docs/frontend/types/admin-catalog.ts (camelCase response keys). All routes need an admin token (B9) and
a catalog permission. Ids are strings.

Categories
- GET /api/admin/categories → { data: AdminCategoryNode[] } the whole tree, hidden categories included,
  children in sort_order. productCount = products assigned directly; totalProductCount = this category
  and all descendants (products in hidden sub-categories included, as in the store counts). The product form also uses this (its category list).
- GET /api/admin/categories/{id} → { data: AdminCategory } | 404. description, seoContent, metaTitle,
  metaDescription are "" when empty (never null); childCount = direct children; stats = { count, minPrice,
  maxPrice } of active products in the category and its descendants (same numbers as /api/resolve).
- POST /api/admin/categories (JSON) → 201 { data: AdminCategory } | 422
- PUT /api/admin/categories/{id} (JSON) → 200 { data: AdminCategory } | 404 | 422
  Fields: name (required, max 80), slug (required, max 120, ^[a-z0-9]+(?:-[a-z0-9]+)*$, unique across
  all categories), parent_id (null = top level; must exist; not the category itself or a descendant;
  the result may not be deeper than 4 levels), description (top SEO text: rich text, max 10000, cleaned
  as in "Rich text"; "" when empty), seo_content (bottom SEO text: rich text, max 30000, cleaned as in
  "Rich text"), meta_title (max 120, no < or >), meta_description (max 320,
  no < or >), is_active (bool), is_featured (bool), icon (CategoryIconName or null; required when
  is_featured). A new or moved category goes last among its new siblings; a newly featured one goes last
  among the home page tiles. When slug or parent changes, update `path` for it and all descendants.
  422 messages (use these wordings):
    slug taken → "Another category already uses this URL."
    top-level slug reserved (B1 list) → "This URL is reserved for a store page. Choose another."
    top-level slug equals a product slug → "A product already uses this URL. Choose another."
    parent_id doesn't exist → "Choose a parent category from the list."
    parent is itself / a descendant → "A category can't be moved inside itself or one of its sub-categories."
    too deep → "Categories can be at most 4 levels deep."
    featured without icon → "Choose an icon for the home page tile."
- DELETE /api/admin/categories/{id} → 204 | 404 | 409 { message } when it has sub-categories or products:
  "Move or delete its 3 sub-categories and 12 products first." (only the parts that apply, singular for 1).
- POST /api/admin/categories/reorder JSON { parent_id: string|null, ids: string[] } → 204. ids must be
  exactly the current children of parent_id (else 422); sets sort_order to the array order.
- GET /api/admin/categories/featured → { data: AdminFeaturedCategory[] } featured categories by
  featured_order (hidden ones included, with isActive false).
- PUT /api/admin/categories/featured JSON { ids: string[] } → 204. Sets featured_order to the array order;
  featured categories missing from ids get is_featured = 0.

Brands
- GET /api/admin/brands?q=&sort=name|-name|products|-products&page=&per_page=10|20|50|100
  → { data: AdminBrand[], meta: { total, page, perPage, pageCount } }. q: every word in name or slug.
  Default sort name. productCount = products with this brand. (?all=1 keeps returning [{ id, name }].)
- POST /api/admin/brands JSON { name, slug } → 201 { data: AdminBrand } | 422
- PUT /api/admin/brands/{id} JSON { name, slug } → 200 { data: AdminBrand } | 404 | 422
  name required, max 60, unique (case-insensitive) → "Another brand already has this name."
  slug required, same pattern as categories, unique → "Another brand already uses this URL name."
  The slug is the value in brand filter links (?brand=asus): keep it equal to what listing facets use.
- DELETE /api/admin/brands/{id} → 204 | 404 | 409 { message: "12 products use this brand. Move them to
  another brand first." } (for one: "1 product uses this brand. Move them to another brand first.")

After every change, queue the revalidation webhook with the tag "catalog".
Feature tests: tree shape and counts, create/update with every 422 message above, path update of
descendants on move, delete conflicts, reorder, featured order, brand list search/sort/pagination,
permission checks.
```

## B10.2 · Admin products API

The admin Products screens (A1) are built against this contract. The frontend code is
`src/lib/api/admin-products.ts`; shapes are in `docs/frontend/types/admin-product.ts`.

```text
Follow docs/frontend/backend-prompts.md "Ground rules". Admin products API for the A1 screens.
Shapes: AdminProductListItem, AdminProduct, AdminBrandOption, SpecTemplate in
docs/frontend/types/admin-product.ts (camelCase response keys). All routes need an admin token
(B9) and a products permission. Specifications stay in product_spec_groups + product_spec_rows (B1).

New table spec_templates: id, name, category_slugs (json array), groups (json:
[{ title, labels: string[] }]), sort_order. Seed it from docs/frontend/data/specTemplates.ts.

- GET /api/admin/products?q=&category_id=&brand_id=&stock_status=&status=published|draft
      &sort=name|-name|price|-price|updated|-updated&page=&per_page=10|20|50|100
  → { data: AdminProductListItem[], meta: { total, page, perPage, pageCount } }
  q: every word must appear in name, sku or code. category_id includes all sub-categories.
  Default sort -updated (updated_at desc). image = first image URL or null.
  categoryName = parent name + " › " + category name (just the name for a top-level category),
  e.g. "Headphone › Redragon". stockQuantity null when not tracked.
- GET /api/admin/products/{id} → { data: AdminProduct } | 404. images: [{ id, url }] in sort order,
  sections: home sections the product is in, attributes: { key: value }, inactive products included.
  description, seoContent, metaTitle, metaDescription: "" when empty (never null), placeholders unchanged.
- POST /api/admin/products (multipart/form-data) → 201 { data: AdminProduct } | 422
- POST /api/admin/products/{id} (multipart, _method=PUT) → 200 { data: AdminProduct } | 404 | 422
  Fields: name (required, max 200), slug (required, ^[a-z0-9]+(?:-[a-z0-9]+)*$, unique, not a
  top-level category slug or a reserved word from B1), brand_id, category_id (required, must exist),
  price (integer ≥ 1), original_price (integer ≥ price), stock_status (in_stock | out_of_stock |
  pre_order | upcoming), stock_quantity (empty = null, else integer ≥ 0), sku (max 60, unique; empty =
  generate as in B1 → "Another product already uses this SKU."), no `code` field (the Product ID is
  assigned on create and returned in AdminProduct.code; ignore a code sent by a client), model (max 120), warranty (max 60), promo_label (offer badge, max 40), is_active (1|0),
  description (rich text HTML, may be empty, max 60000 characters), seo_content (rich text HTML with
  placeholders, may be empty, max 20000 characters), both cleaned as in "Rich text" above,
  meta_title (plain text, may be empty, max 120, no < or >), meta_description (plain text, may be empty,
  max 320, no < or >; collapse whitespace to single spaces),
  and these as JSON strings:
    sections        ["featured","latest","best-selling","flash"] subset
    highlights      string[] (max 12, each max 200; empty strings dropped)
    attributes      { "<key>": "<value>" } object, key ^[a-z][a-z0-9_]{0,30}$, value max 60
                    (the same shape as AdminProduct.attributes; an array [{ key, value }] may also be accepted)
    specifications  [{ title, rows: [{ label, value }] }] label max 80, value max 500
    faqs            [{ question, answer }]
    image_order     [{ "existing": "<image id>" } | { "new": <index into new_images[]> }]
  new_images[]: jpg/png/webp, max 2 MB each, at most 8 images in total after image_order.
  Images not listed in image_order are deleted (files too). Store uploads as webp.
  A published product (is_active=1) needs at least one image.
  Replace the product's attributes, spec groups/rows, description sections, FAQs and section
  memberships with what was sent, in the order sent, inside one transaction.
  422 messages, shown verbatim beside the field (use these wordings):
    slug taken → "Another product already uses this URL."
    slug reserved → "This URL is reserved for a store page. Choose another."
    sku taken → "Another product already uses this SKU."
    generated sku already taken → "The generated SKU is already used by another product. Enter a SKU."
    brand_id doesn't exist → "Choose a brand from the list."
    category_id doesn't exist → "Choose a category from the list."
    promo_label too long → "Keep the offer badge under 40 characters."
    no image while published → "Add at least one image before publishing, or save as a draft."
  Nested errors may use dotted keys (specifications.0.rows.1.value); the frontend shows them on the
  section named before the first dot.
- POST /api/admin/products/bulk JSON { action: delete | publish | unpublish | stock, ids: string[]
  (max 200), stock_status? (required for stock) } → { updated: number }.
  publish skips products without images (they stay drafts and are not counted); the frontend shows
  "3 of 5 products published" with the reason when updated is lower than the number of ids.
  There is no single-product DELETE: the product form deletes through bulk with one id.
  Deleting keeps order history intact (order lines store their own name, price and image).
- GET /api/admin/brands?all=1 → { data: [{ id, name }] } sorted by name.
- GET /api/admin/categories → see B10.1 (AdminCategoryNode tree, inactive included).
- GET /api/admin/spec-templates → { data: SpecTemplate[] } (id as string, categorySlugs, groups).
After every create, update or bulk change, queue the revalidation webhook with the tag "catalog".
Feature tests: list filters/sort/pagination, create with images and specs, update with reordered
and removed images, every 422 message above, bulk actions, permission checks.
```

## B10.3 · Admin orders API ✅ done

```text
Follow docs/frontend/backend-prompts.md "Ground rules" and the B9/B10 admin rules (admin token,
permission per action, 403 "Your account doesn't have permission to do this."). Types: AdminOrderQuery,
AdminOrderListItem, AdminOrderList, AdminOrder, AdminOrderEvent, AdminOrderNote in
docs/frontend/types/admin-order.ts. Orders, order_lines and order_status_events come from B6.

Permissions: orders.view (super_admin, manager, staff) for the GETs; orders.manage (super_admin,
manager) for every change. Add them to AdminRoles and re-sync the roles.

New table: order_notes (order_id, admin_id nullable, body text, created_at). order_status_events gets
admin_id (nullable; null = placed by the customer or a system job) and notified (bool) if B6 lacks them.

- GET /api/admin/orders?q=&status=&payment_status=&period=&sort=&page=&per_page=
  → { data: AdminOrderListItem[], meta: { total, page, perPage, pageCount, statusCounts } }
  - q: order number contains q (case-insensitive), OR every word in the receiver name, OR (4+ digits)
    the receiver phone or account phone contains those digits.
  - status: pending|processing|shipped|delivered|cancelled; payment_status: unpaid|partial|paid|refunded.
  - period: today (since midnight Asia/Dhaka) | 7d | 30d (the last 7 / 30 × 24 hours).
  - sort: placed | -placed | total | -total, default -placed. per_page 10|20|50|100 (default 20);
    page clamped to 1..pageCount; pageCount at least 1.
  - statusCounts = { all, pending, processing, shipped, delivered, cancelled } with q, payment_status and
    period applied but NOT status (the tabs above the list show them).
  - AdminOrderListItem = { id, number, placedAt, customerName (receiver name), customerPhone (receiver
    phone), itemCount (units), total, paymentStatus, paymentMethod (label), status }.
- GET /api/admin/orders/{number} → { data: AdminOrder } | 404
  AdminOrder = { id, number, placedAt, updatedAt, status, paymentStatus,
    customer: { id, name, phone, email (null if none) } | null (account deleted),
    address: { name, phone, district, area, address }, lines: [{ productId (null once the product is
    deleted), slug, name, image, price, quantity, lineTotal }], subtotal,
    promo: { code, discount } | null, reward: { points, discount } | null, shipping, total,
    shippingMethod (label), paymentMethod (label), note? (customer's note; omit when empty),
    allowedStatuses (where it may go now, see below), events (oldest first), notes (newest first) }
  AdminOrderEvent = { id, status, note (null if none), by (admin name, or "Customer" for the placing
    event, "System" for jobs), notified, createdAt }. AdminOrderNote = { id, body, by, createdAt }.
- POST /api/admin/orders/{number}/status { status, note (nullable, max 500), notify_customer (bool) }
  → 200 { data: AdminOrder } | 404 | 422 errors.status
  Allowed moves (also returned as allowedStatuses, in this order):
    pending → processing, cancelled; processing → shipped, cancelled; shipped → delivered, cancelled;
    delivered and cancelled are final.
  Anything else → 422 "This order can't move from Delivered to Processing." (Title Case labels).
  In one transaction with the order row locked: set the status, add an order_status_events row
  (admin_id, note, notified).
  Cancelling also: puts the units back (stock_quantity += quantity for lines whose product still exists
  and has tracked stock; an out_of_stock product whose quantity is now above 0 becomes in_stock);
  returns used reward points (positive reward_point_transactions row "Returned from cancelled order
  MM-100102"); deletes the promo_code_usages row so the code counts as unused; then
  CatalogChanged::notify(). Payment status is not changed (staff set Refunded themselves).
  notify_customer true → queue an SMS (under 160 characters, Tk for the Taka sign):
    processing "MM Technology: Your order MM-100102 is confirmed and being prepared."
    shipped    "MM Technology: Your order MM-100102 is on the way."
    delivered  "MM Technology: Your order MM-100102 has been delivered. Thank you for shopping with us."
    cancelled  "MM Technology: Your order MM-100102 has been cancelled. Questions? Call 09609663284."
  Reward points are not earned on delivery yet (needs the earning rule; a later step).
- PUT /api/admin/orders/{number}/payment-status { payment_status } → 200 { data: AdminOrder } | 404 | 422
  Any status may be set. When it changes, also add an order note by the admin:
  "Payment status changed from Unpaid to Paid." (labels: Unpaid, Partially Paid, Paid, Refunded).
- POST /api/admin/orders/{number}/notes { body } → 201 { data: AdminOrder } | 404 | 422
  body required ("Write a note first."), max 1000 ("Keep the note to 1000 characters or fewer.").
The customer's own pages (GET /api/orders/{number}, /api/account/orders, overview) show the new status.
Feature tests: list q/status/payment/period/sort/pagination and statusCounts; detail shape; every
allowed and refused move; cancel returns stock, points and promo usage; SMS queued only when asked;
payment change writes the note; notes 422s; 403 for staff on changes; 404 for an unknown number.
```

## B10.4 · Admin customers API ✅ done

The admin Customers screens are built (`/admin/customers`, `/admin/customers/{id}`) and call these endpoints
from `src/lib/api/admin-customers.ts`. Types: `docs/frontend/types/admin-customer.ts`.

```text
Follow docs/frontend/backend-prompts.md "Ground rules" and the B9/B10 admin rules (admin token,
permission per action, 403 "Your account doesn't have permission to do this."). Types: AdminCustomerQuery,
AdminCustomerListItem, AdminCustomerList, AdminCustomer, AdminCustomerOrder, AdminRewardEntry in
docs/frontend/types/admin-customer.ts. Customers are the `users` table (B3); orders from B6;
customer_addresses and reward_point_transactions from B4.

Permissions: customers.view (super_admin, manager, staff) for the GETs; customers.manage (super_admin,
manager) for block / unblock. Add them to AdminRoles and re-sync the roles.

users gets: blocked_at (nullable timestamp), blocked_reason (nullable, max 500), blocked_by (nullable
admin id, nullOnDelete).

Numbers used below:
- orderCount: every order of the account, cancelled ones included.
- totalSpent: sum of `total` of the account's orders whose status is not cancelled.
- averageOrder: totalSpent ÷ the number of those orders, rounded to whole Taka; 0 when none.
- lastOrderAt: placed date of the newest order (any status), null when none.
- rewardPoints: the balance (sum of reward_point_transactions.points).

- GET /api/admin/customers?q=&status=&period=&sort=&page=&per_page=
  → { data: AdminCustomerListItem[], meta: { total, page, perPage, pageCount, statusCounts } }
  - q: every word in the name, OR the email contains q (case-insensitive), OR (4+ digits) the phone
    contains those digits.
  - status: active | blocked (blocked = blocked_at not null).
  - period (joined = users.created_at): today (since midnight Asia/Dhaka) | 7d | 30d (the last 7 / 30 × 24 hours).
  - sort: joined | -joined | name | -name | orders | -orders | spent | -spent, default -joined
    (ties: newest joined first). per_page 10|20|50|100 (default 20); page clamped to 1..pageCount;
    pageCount at least 1. Compute orders / spent with subqueries (withCount / withSum), not per row.
  - statusCounts = { all, active, blocked } with q and period applied but NOT status (the tabs show them).
  - Unknown status / period / sort values are ignored (sort falls back to the default).
  - AdminCustomerListItem = { id, name, email (null if none), phone (null if none), orderCount,
    totalSpent, joinedAt, lastOrderAt, status }.
- GET /api/admin/customers/{id} → { data: AdminCustomer } | 404
  AdminCustomer = { id, name, email, phone, joinedAt, status,
    block: { reason, by (admin name, "Staff" if that admin was deleted), at } | null,
    address: the default customer_addresses row as { name, phone, district, area, address } | null,
    stats: { orderCount, totalSpent, averageOrder, lastOrderAt }, rewardPoints,
    recentOrders: latest 10 orders [{ number, placedAt, itemCount (units), total, paymentStatus, status }],
    rewardHistory: latest 10 transactions [{ id, points, reason, createdAt }] }
- POST /api/admin/customers/{id}/block { reason } → 200 { data: AdminCustomer } | 404 | 409 | 422
  reason required, 3–500 characters after trimming: 422 errors.reason "Write why you're blocking this
  customer." / "Keep the reason to 500 characters or fewer."
  Already blocked → 409 { message: "This customer is already blocked." }.
  Sets blocked_at / blocked_reason / blocked_by and DELETES ALL the customer's Sanctum tokens (signed out
  on every device). Orders already placed are not changed. No SMS.
- POST /api/admin/customers/{id}/unblock → 200 { data: AdminCustomer } | 404 | 409
  Not blocked → 409 { message: "This customer isn't blocked." }. Clears the three columns.

A blocked customer, on the store API (message exactly
"This account has been blocked. Please call us on 09609663284."):
- POST /api/auth/login → 403 { message } when the password is right (a wrong password still gets the
  normal 401, so the message never reveals a block to someone guessing).
- POST /api/auth/password/forgot (B3.1) → 403 { message }.
- Password resets started before the block: blocking CLOSES all the customer's open password_resets
  (GET /api/auth/password/reset/{id} → 410 afterwards), and POST …/reset/{id}/verify, …/resend and
  POST …/reset/{id} (the new password) also refuse a blocked customer with 403 { message } (covers a
  block that lands between two steps). A blocked customer must never get a new password or a token.
- Any Bearer customer route → 401 (the tokens are gone); a token that somehow survives → 403 { message }
  from a middleware on the customer routes.
- POST /api/orders → 403 { message } (covered by the middleware).
- Registering again with the same phone or email still gets B3's "already exists" errors.

Feature tests: list q (name words, email, phone digits), status, period, every sort, pagination and
statusCounts; detail numbers (cancelled orders excluded from spent and average; latest 10 orders and reward
entries); block 422 / 409 and unblock 409; tokens deleted on block; blocked login 403 only with the right
password, forgot 403, customer routes refused; a reset started before the block is closed (410) and its
verify / resend / new-password steps get 403 (password unchanged, no token); unblock lets them log in again; 403 for staff on block /
unblock; 404 for an unknown id.
```

## B10.5 · Admin promo codes & store settings API ✅ done

The admin Promo Codes screens (`/admin/promo-codes`, `/admin/promo-codes/new`, `/admin/promo-codes/{id}/edit`) and
Store Settings (`/admin/settings`) are built and call these endpoints from `src/lib/api/admin-promos.ts` and
`src/lib/api/admin-settings.ts`. Types: `docs/frontend/types/admin-promo.ts`, `docs/frontend/types/admin-settings.ts`.

```text
Follow docs/frontend/backend-prompts.md "Ground rules" and the B9/B10 admin rules (admin token,
permission per action, 403 "Your account doesn't have permission to do this."). Types: AdminPromoQuery,
AdminPromoCode, AdminPromoList, PromoStatusCounts in docs/frontend/types/admin-promo.ts; AdminStoreSettings,
AdminShippingMethod, AdminPaymentMethod in docs/frontend/types/admin-settings.ts. Tables from B5
(promo_codes, shipping_methods, payment_methods) and B6 (orders.promo_code, promo_code_usages). No new tables.

Permissions: promos.view and settings.view (super_admin, manager, staff) for the GETs; promos.manage and
settings.manage (super_admin, manager) for every change. Add them to AdminRoles and re-sync the roles.

PROMO CODES
AdminPromoCode = { id, code, label, type, amount, percent, maxDiscount, minSubtotal, startsAt, endsAt,
  usageLimit, perCustomerLimit, isActive, status, usedCount, discountGiven, orderCount, lastUsedAt,
  createdAt, updatedAt }  (dates ISO 8601; amount null for percent codes; percent and maxDiscount null for
  fixed codes)
- status, worked out at request time in this order: "off" (is_active false) → "expired" (ends_at passed)
  → "used_up" (usage_limit reached) → "scheduled" (starts_at in the future) → "active". Same rules as
  PromoCode::isUsable / isExpired in the cart quote.
- usedCount = promo_code_usages rows (cancelled orders already give theirs back).
- discountGiven = sum of orders.promo_discount for orders with this code that aren't cancelled.
- orderCount = orders of ANY status with orders.promo_code = this code. lastUsedAt = newest such order's
  created_at, null when none.
Compute the counts with subqueries (withCount / withSum), not per row.

- GET /api/admin/promo-codes?q=&status=&sort=&page=&per_page=
  → { data: AdminPromoCode[], meta: { total, page, perPage, pageCount, statusCounts } }
  - q: code or label contains q (case-insensitive).
  - status: active | scheduled | ended (= expired or used_up) | off.
  - sort: created | -created | code | -code | used | -used, default -created (ties: newest first).
    per_page 10|20|50|100 (default 20); page clamped to 1..pageCount; pageCount at least 1.
  - statusCounts = { all, active, scheduled, ended, off } with q applied but NOT status.
  - Unknown status / sort values are ignored (sort falls back to the default).
- GET /api/admin/promo-codes/{id} → { data: AdminPromoCode } | 404
- POST /api/admin/promo-codes → 201 { data: AdminPromoCode } | 422
- PUT /api/admin/promo-codes/{id} → 200 { data: AdminPromoCode } | 404 | 422
  Body (both): { code, label, type, amount, percent, max_discount, min_subtotal, starts_at, ends_at,
  usage_limit, per_customer_limit, is_active }. starts_at / ends_at are ISO 8601 with offset
  (e.g. "2026-12-31T23:59:00+06:00") or null. Rules, first message per field (422 errors.<field>):
  - code: trimmed, upper-cased, 3–40 of A–Z 0–9 "-" → "Use 3–40 letters, numbers or dashes, with no spaces."
    Unique → "This code already exists." On PUT, when orderCount > 0 and the code changes →
    "This code is on orders already, so it can't be changed. Turn it off and add a new code instead."
  - label: required → "Write what the code gives, e.g. ৳500 off orders over ৳5,000."; max 120 →
    "Keep it to 120 characters or fewer."
  - type: fixed | percent → "Choose a fixed amount or a percentage."
  - Fields of the other type are ignored and stored as null (a fixed code's percent / max_discount,
    a percent code's amount).
  - fixed: amount required, integer 1..1,000,000 → "Enter how many Taka to take off."; store percent and
    max_discount as null.
  - percent: percent required, integer 1..100 → "Enter a percentage from 1 to 100."; max_discount null or
    integer 1..1,000,000 → "Enter the most Taka it can take off, or leave it empty."; store amount as null.
  - min_subtotal: null (store 0) or integer 0..1,000,000 → "Enter the smallest order in Taka, or leave it empty."
  - starts_at / ends_at: null or a valid date → "Enter a valid date and time."; ends_at after starts_at →
    "The end must be after the start."
  - usage_limit / per_customer_limit: null or integer 1..1,000,000 →
    "Enter a whole number of 1 or more, or leave it empty."; per_customer_limit ≤ usage_limit →
    "This can't be more than the total uses."; on PUT, usage_limit below usedCount →
    "Already used 37 times. Set 37 or more, or leave it empty."
  - is_active: boolean → "Choose whether the code is on or off."
- PATCH /api/admin/promo-codes/{id} { is_active } → 200 { data: AdminPromoCode } | 404 | 422
  (is_active not a boolean → "Choose whether the code is on or off.")
- DELETE /api/admin/promo-codes/{id} → 204 | 404 | 409 { message: "This code is on orders, so it can't be
  deleted. Turn it off instead." } when orderCount > 0.

STORE SETTINGS (delivery and payment methods)
AdminStoreSettings = { shippingMethods: [{ id, label, fee, eta, isActive }],
                       paymentMethods: [{ id, label, description, isActive }] }  (each list in sort_order)
- GET /api/admin/settings → { data: AdminStoreSettings }
- PUT /api/admin/settings/shipping-methods { methods: [{ id | null, label, fee, eta, is_active }] }
  → 200 { data: AdminStoreSettings } | 422
  Saves the whole list in one transaction; array order = sort_order (0, 1, 2…).
  - id null = a new method: id = slug of the label (Str::slug), at most 40 characters, made unique with
    -2, -3…; "delivery" when the slug is empty (Str::slug transliterates, so "১২৩" becomes "123"). An id
    never changes.
  - A known id missing from the list is DELETED (orders keep their shipping_method_label, so old orders
    still read correctly). An id that isn't in the table → 422 errors."methods.{i}.label"
    "This delivery method no longer exists. Reload the page."
  - methods: 1–10 items → "Add at least one delivery method." / "Keep it to 10 delivery methods or fewer.";
    at least one is_active → errors.methods "Keep at least one delivery method turned on."
  - methods.{i}.label: required → "Enter a name."; max 80 → "Keep it to 80 characters or fewer.";
    unique in the list (case-insensitive) → "Two delivery methods have this name." (on the later row only).
    The same id twice → the later row gets "This delivery method no longer exists. Reload the page."
  - methods.{i}.fee: integer 0..100,000 → "Enter the fee in Taka (0 for free)."
  - methods.{i}.eta: required → "Write when it arrives, e.g. 1–2 working days."; max 80 →
    "Keep it to 80 characters or fewer."
  - methods.{i}.is_active: boolean → "Choose whether this delivery method is on or off."
- PUT /api/admin/settings/payment-methods { methods: [{ id, label, description, is_active }] }
  → 200 { data: AdminStoreSettings } | 422
  The ids must be exactly the existing ones (cod, online; the checkout code depends on them; none added or
  removed here) → errors.methods "The payment methods have changed. Reload the page."
  Array order = sort_order. At least one is_active → errors.methods "Keep at least one payment method turned on."
  - methods.{i}.label: required "Enter a name." / max 80 "Keep it to 80 characters or fewer."
  - methods.{i}.description: required "Write a short line for checkout." / max 200
    "Keep it to 200 characters or fewer."
  - methods.{i}.is_active: boolean → "Choose whether this payment method is on or off."
  - The same id twice → errors.methods "The payment methods have changed. Reload the page."
Errors for list rows use the full key ("methods.2.fee"); the frontend shows each next to its field.

Checkout after a change (B5/B6 already behave like this; keep it so): GET /api/checkout/options lists only
the active methods in sort_order (Online Payment only while the gateway has credentials, B8); POST /api/cart/quote treats a turned-off or deleted shipping method as none
chosen (shipping null); POST /api/orders refuses it with its usual 422. The frontend clears its cached
checkout options when it saves.

Feature tests: promo list q, every status and sort, statusCounts, pagination; the status order (off beats
expired, expired beats used_up, used_up beats scheduled); usedCount / discountGiven / orderCount with a
cancelled order (gives its use back but still counts in orderCount); create and update with every 422
above; renaming a used code refused, renaming an unused one allowed; usage_limit below usedCount refused;
PATCH on / off; DELETE 204 for an unused code and 409 for a used one; settings GET order; shipping PUT
adds (slug id, unique suffix), renames, reorders, deletes, and every 422; payment PUT reorders and turns off,
refuses changed ids and all-off; a turned-off method disappears from /api/checkout/options and the quote
gives shipping null for it; 403 for staff on every change; 404 for an unknown promo id.
```

## B10.8 · Invoices: line snapshots, amount paid, store details

The frontend prints invoices and packing slips itself (A4 pages, "Save as PDF" from the browser), so Laravel
only adds the data they need. Admin: `/admin/print/orders?numbers=…&doc=invoice|packing` (one or up to 50
orders), opened from the order page, the orders row menu and bulk selection. Customers: `/user/orders/{number}`
(new account order page) and `/user/orders/{number}/invoice`. Types: StoreDetails in
`docs/frontend/types/invoice.ts`; the new fields in `docs/frontend/types/admin-order.ts` (AdminOrderLine,
AdminOrder) and `docs/frontend/types/account.ts` (OrderLine, OrderDetail). No VAT / Mushak for now.

```text
Follow docs/frontend/backend-prompts.md "Ground rules" and the B9/B10 admin rules.

1. Line snapshots. order_lines gets sku (nullable string 60) and warranty (nullable string 60), the same sizes as products, copied from
   the product when the order is placed (POST /api/orders), like name and price already are. A migration
   fills them for existing lines from the product when it still exists (null otherwise).
   Add { sku, warranty } (null when empty) to every order line in GET /api/admin/orders/{number}
   (AdminOrderLine) and GET /api/orders/{number} (OrderLine).

2. Amount paid. Add amountPaid (whole Taka) to AdminOrder and to the customer OrderDetail:
   - paid → total; unpaid and refunded → 0;
   - partial → sum of successful payments (B8 payments table) for the order, capped at total
     (0 when the status was set to partial by hand with no payment recorded).

3. Store details (the seller block on every invoice). Setting keys: store_name, store_address, store_phone,
   store_email, store_trade_licence, invoice_note. Seed: "MM Technology", "Dhaka, Bangladesh",
   "09609663284", "info@mmtechnology.com.bd", null, "Please keep this invoice for warranty claims."
   StoreDetails = { name, address, phone, email, tradeLicence (null when empty), invoiceNote (null when empty) }
   - GET /api/admin/settings → AdminStoreSettings gains storeDetails: StoreDetails.
   - PUT /api/admin/settings/store-details { name, address, phone, email, trade_licence, invoice_note }
     → 200 { data: AdminStoreSettings } | 422 (settings.manage). Trim every field; address and invoice_note
     keep line breaks (\r\n → \n). Rules, first message per field:
     - name: 2–120 → "Enter the business name." / "Keep it to 120 characters or fewer."
     - address: 5–300 → "Enter the store address." / "Keep it to 300 characters or fewer."
     - phone: 6–20 of digits, spaces, + - ( ) → "Enter a phone number."
     - email: valid, max 120 → "Enter a valid email address."
     - trade_licence: nullable, max 60 → "Keep it to 60 characters or fewer."
     - invoice_note: nullable, max 500 → "Keep it to 500 characters or fewer."
   - GET /api/store/details (public, no token) → { data: StoreDetails }. Cache it (clear on save); the
     frontend caches it too and clears its copy when an admin saves.

Feature tests: sku / warranty copied at placement and unchanged after the product is edited; the backfill;
amountPaid for each payment status (partial with and without payments); store details GET (admin and public),
PUT with every 422 and line breaks kept; 403 for staff on the PUT.
```

## B11 · Production hardening

```text
Review the whole API for production: rate limits on public endpoints, queued mail/SMS with retries,
caching of catalogue endpoints, N+1 queries (add eager loading and indexes), database backups,
error logging, .env.example complete, HTTPS only, a deployment checklist in the README, and
`php artisan test` green. List anything the frontend still uses mock data for.
```

---

## Still to design in the frontend (not in these prompts)

These are linked or planned but not designed yet, so their backend steps are not included:
notifications and
service requests (empty placeholder pages today), product reviews,
wishlist and compare sync to the account, and the admin screens after Products, Orders, Customers, Promo Codes and Store Settings (Flash Sale, Homepage, PC Builder, Staff & Roles). Design each one first,
then write its backend prompt in the same style.
