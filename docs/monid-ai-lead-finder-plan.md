# Monid AI Lead Finder — research and implementation plan

Status: **Phase 0 pilot done (21 Dec 2026) — awaiting your decision** · Author: Claude (for the RunMyPG admin)

## Phase 0 pilot results (Gurgaon, 21 Dec 2026)

Everything below comes from real Monid API calls. Raw responses and the cost ledger are kept outside the repo, in the session scratchpad (`monid-pilot/out/`). Contact details of third-party businesses are masked in this document.

### Spend

| Item | Value |
|---|---|
| Balance before → after | $1.00 → **$0.9972** (`GET /v1/wallet/balance`) |
| **Actual spend** | **$0.0028** (Phase 0 cap $0.50) |
| Run calls | 16 (13 completed and billed or free, 3 rejected by input validation and **not billed**) |
| Hunter | Not used |

| Run | Calls | Actual cost each | Results |
|---|---|---|---|
| `crawl4ai /google/maps-places` (limit 20 / 100) | 5 | $0.00013 | 20–100 places per call |
| `litescrape /google/maps` | 1 | $0.00015 | 20 places |
| `dataforseo /serp/google-maps` (depth 100) | 1 (+3 rejected: body must be an object) | $0.002 | 14 places parsed |
| `tinyfish /free/fetch` (10 URLs per call, `links: true`) | 6 | $0 | 57 PG websites |

### Verified response schemas (from `inspect` and real outputs)

- **`crawl4ai /google/maps-places`**: `rows[]` with `name, category, categories, address, street, city, region, postal_code, country, phone, website, cid, place_id, rating, review_count, hours, latitude, longitude, url, business_status`.
  - Input body: `{query, location, limit ≤100, min_rating, timeout}`.
  - **Phone and the real website are returned.**
- **`litescrape /google/maps`**: `local_results[]` with `title, phone, website, address, place_id, data_id, data_cid, rating, reviews, type, types, gps_coordinates, business_status`.
  - Input `queryParams`: `{q, type:'search', location + z|m, gl, hl, start}` (20 per page).
- **`dataforseo /serp/google-maps`**: body `{keyword, location_coordinate|location_name, language_code, depth}`. The body must be an object, not an array. Billed per 100 results.
- **`tinyfish /free/fetch`**: `results[] {url, final_url, title, text (markdown), links[]}` plus `errors[]`. Free; up to 10 URLs per call; no anti-bot bypass.
- Run envelope: `{runId, status, output, providerResponse.httpStatus, cost {value, currency}}`.
- Prices come as `{type, amount:{value,currency}}`, and some tools use `TIERED` or `PER_UNIT_MATRIX` (prices are objects, not numbers).
- Validation errors return `400 {errorCode:"VALIDATION_FAILED"}` and are not charged.

### Capability checks (live `discover` queries)

| Need | Result |
|---|---|
| WhatsApp lookup | **None.** A search for "whatsapp" returns only WeChat tools. |
| Phone validation | `agentphone /lookup-numbers` ($0.006 per number) gives line type only (mobile or fixed), not WhatsApp. Not used. |
| Justdial / IndiaMART | **None.** |
| Maps with emails (`mapsdataai /jobs`) | Exists, but only for **US, CA, UK and AU**. Not usable for India. |
| Website fetch | `tinyfish /free/fetch` and `tilion /pages/fetch` are **free**. `litescrape /web/fetch` was in "outage" status. |
| Cheaper email verify than Hunter | `anymailfinder /verify-email` $0.0039 per definitive verdict (not run; needs approval). |

### Lead results

Pipeline:
1. 5 Maps searches ("PG", "boys hostel", "girls PG", "co living" in Gurugram).
2. Dedupe by `cid` / `place_id` / phone.
3. Keep listings inside Gurugram that look like a PG.
4. Fetch own websites, leaving out aggregators and social sites (magicpin, nobroker, facebook…).
5. Extract `mailto:` / text emails and WhatsApp evidence (`wa.me` / `api.whatsapp.com` links, or "WhatsApp" next to a number).

| Measure | Monid pilot |
|---|---|
| Unique businesses discovered | 307 (300 in Gurugram and PG-like) |
| Already in the existing scraper's Gurgaon data | 14 (13 of the scraper's 14 leads were found again) |
| **New businesses** | **286** |
| With a public phone | 215 (214 Indian mobiles) |
| With a website | 104; 57 distinct own-site hosts fetched → 44 read, 11 failed (blocked or timeout), 2 parked/for-sale domains |
| With an email on the PG's own site | 18 listings, 12 distinct emails |
| With public WhatsApp evidence | 37 listings (27 match the listing's mobile) |
| **Premium** (own-site email + public WhatsApp evidence) | 9 listings → **5 distinct PG businesses** (4 new, 1 existing upgraded). 2 more listings were false positives: "PG Cabs" and "PG Tours and Travels" are travel firms, not PGs. |
| **Potential** (email + mobile, WhatsApp not confirmed) | 9 listings → 5 distinct businesses (4 new) |
| **Basic** (mobile, no email) | 197 listings (188 new) |
| No usable contact | 85 |
| **Cost per unique new business** | $0.0028 / 286 ≈ **$0.00001** |
| **Cost per new Premium business** | $0.0028 / 4 ≈ **$0.0007** |

Sample Premium leads (masked; the evidence is the business's own website):

| Business | Email | WhatsApp evidence | Source |
|---|---|---|---|
| Aadvik Homes PG | a\*\*\*@gmail.com | `wa.me` link, matches the listing mobile | aadvikhomespg.in |
| PG Bloom for Girls | info@\*\*\* (own domain) | `wa.me` link, matches the listing mobile | pgbloom.com |
| Livstations Co-living (2 locations) | info@\*\*\* (own domain) | `wa.me` link, matches the listing mobile | livstations.com |
| Ravinder's Dreamz Co-Living | v\*\*\*@gmail.com | `wa.me` number **differs** from the listing mobile; keep both and say so | ravindersdreamz.in |
| Radhya Residency (already a scraper lead) | info@\*\*\* (own domain) | `wa.me` link, matches the scraper's phone | radhyaresidency.com |

### Comparison with the existing scraper (read-only, 14 Gurgaon leads)

| | Existing scraper | Monid pilot |
|---|---|---|
| Businesses | 14 | 300 (286 new) |
| Real website URL | 3 leads had only `google.com/goto?…` redirects | Real domains returned (e.g. Royal PG → royalpggurgaon.com) |
| PG-own emails | 3 distinct; plus 2 **wrong** aggregator emails (magicpin, cofynd) saved as the PG's email | 12 distinct, own-site only; aggregators excluded |
| WhatsApp evidence | Not tracked | Tracked with evidence URL (37 listings) |
| Premium / Potential / Basic | 0 / 2 / 9 | 9 / 9 / 197 listings |
| Cost | Serper credits per search (not measured here) | $0.0028 total |

Data-quality issues found in the existing scraper, **not fixed** (read-only):
- aggregator emails stored as PG emails;
- Google redirect links stored as websites;
- one business (one email, no phone) stored as 3 leads.

### Limitations seen in the pilot

- **Premium volume is small.** About 2% of new businesses had both an own-site email and public WhatsApp evidence. Basic (mobile only) is the bulk.
- **"PG" in a name is not enough.** Travel firms called "PG …" passed the filter. Use the Maps `category` field and an exclusion list.
- **Some own-site pages can't be read.** 11 of 57 failed (bot-blocked or timeout). A retry with `tilion /pages/fetch` (also free) could recover some. Only the home page was read; a contact page would raise the email rate.
- **Several listings share one site or email** (franchises, owner chains). Dedupe by email and domain as well as by place.
- **Website-listed WhatsApp numbers can differ** from the Maps phone. Show both and never merge them silently.
- **Basic leads are not WhatsApp-confirmed.** They stay a separate list.
- The `held` balance and async (`202`) runs did not occur in this pilot. They still need handling in code.

### Stage B final (after contact-page fetch, category filter and dedupe)

**Run controls**
- The exposed key was rotated through the API and the old key revoked (now returns 401).
- The new key `runmypg-pilot` has only `runs:create/get/list`, `wallet:read` and `usage:read`. It has **no top-up scope**, and it expires on 31 Mar 2027.
- No recharge; auto-reload not enabled.
- 20 run calls in total (cap 40): 4 more free `tinyfish` calls for 39 contact/about pages.
- **Spend is unchanged at $0.0028; balance $0.9972** (cap $0.01).
- `tilion /pages/fetch` was skipped: it needs a provisioned browser session, which is billed separately.

**Final counts**

| Measure | Count |
|---|---|
| PG-like Gurugram listings | 300 |
| Removed by category filter (cab, travel, hotel …) | 10 |
| **Unique businesses** after dedupe by place, email and mobile | **261** (249 not in the existing scraper) |
| With mobile | 185 |
| With own-site email | 14 (13 distinct emails) |
| Public WhatsApp evidence | 26 (15 match the Maps mobile) |
| **Premium** | **8** rows, 7 businesses, **5 new** |
| **Potential** | **6** rows, 4 businesses, **3 new** |
| **Basic** | **172** |
| No usable contact | 75 |
| Own sites | 52 read, 11 failed, 2 parked, 15 skipped as aggregators, 181 had no website |

**Tool-wise data quality (PG listings)**

| Tool | Listings | Phone | Website | Only this tool found |
|---|---|---|---|---|
| `crawl4ai` | 287 | 207 | 99 | 267 |
| `litescrape` | 20 | 16 | 10 | 3 |
| `dataforseo` | 13 | 8 | 5 | 10 |
| `tinyfish` (free) | 96 page reads | Source of all emails and WhatsApp evidence | | |

**Cost**
- Per qualified business (Premium + Potential, 11): **≈ $0.00025**.
- Per Premium business: **≈ $0.0004**.
- Per unique business: **≈ $0.00001**.

**Files** (kept outside the repo because they hold third-party contacts): `premium_leads.csv`, `potential_leads.csv`, `basic_leads.csv` in the pilot `out/` folder.
- Columns: name, category, email, mobile, WhatsApp status, WhatsApp number, whether it matches the listing, website, address, Maps URL, email/WhatsApp source URL, tool, in existing scraper, site status, cid, place_id.

**Notes**
- One Premium row has an email that looks like a typo on the business's own site; it is kept as published.
- WhatsApp numbers that differ from the Maps phone are flagged (`whatsapp_matches_listing = no`), not merged.

### Recommendation

**Proceed with the independent module, but build it around the cheap path:**
- `crawl4ai /google/maps-places` for discovery ($0.00013 per 100 places);
- `tinyfish /free/fetch` (with a `tilion` fallback) for own-site reading;
- our own extraction of emails and WhatsApp evidence.

This path:
- found 20× more Gurgaon businesses than the existing scraper's stored data, for a third of a cent;
- returned real websites;
- produced Premium leads with evidence.

Keep Hunter and paid verification off. They are not needed to find these leads. Turn on paid verification later only for Premium/Potential emails, and only with your approval (`anymailfinder /verify-email` ≈ $0.0039 each).

Honest caveat: the value comes from cheap discovery and free page fetching. The email and WhatsApp extraction is our own logic and could also improve the existing scraper, if you ever want that.

Proposed next step, needing your approval: Phase 1 (backend core + tables) with the pilot's settings, the category filter fix, the contact-page fetch, and dedupe by email/domain.

---

## 0. Summary (original research, before the pilot)

1. **Monid is a pay-per-call marketplace, not a data source.** One API key and one USD balance give access to ~4,600 third-party endpoints (Apify, DataForSEO, Litescrape, Hunter, Exa, Firecrawl and others). Discovery and price checks are free; only `run` is billed.
2. **Business discovery: yes.** Several Google Maps / Google Local endpoints exist, from $0.00015 per call.
3. **Public business email: partly.** Monid can fetch the PG's own website and run Hunter domain search plus SMTP-level verification. This only works when the PG has a website. Most Indian PGs do not.
4. **Confirmed WhatsApp: no.** Monid has no WhatsApp endpoint, no phone validation or carrier lookup, and no Indian directory (Justdial, IndiaMART or Sulekha). Its phone tools only rent US/Canada numbers and send SMS.
   - The only honest "confirmed WhatsApp" signal is **public evidence**: a `wa.me` / `api.whatsapp.com` link, or a number labelled "WhatsApp", on the business's own website or listing.
5. **Expect few qualified leads.** In our own scraper data (Gurgaon, 38 PGs), about 18% had a public email. Far fewer will also show public WhatsApp evidence. Planning assumption: **3–8% of discovered PGs will pass the strict "email + confirmed WhatsApp" rule.** A paid pilot is needed to measure the real rate.
6. **Recommendation.**
   - Build it as a separate module, as asked.
   - Start with a **$1–2 pilot** using the free $1 credit, before building the full dashboard.
   - Keep "email + confirmed WhatsApp" as the qualified rule. Show "email + unverified mobile" as its own clearly labelled incomplete group, because that group is where most real PG owners will be.

## 1. Existing system (what must not change)

| Area | Today |
|---|---|
| Stack | Next.js App Router (apps/web), Supabase Postgres + RLS, React Query, CSS modules, Vercel (function `maxDuration` 60 s) |
| Admin auth | `isPlatformAdminEmail()` (email allowlist `NEXT_PUBLIC_PLATFORM_ADMIN_EMAILS`) on every `/api/platform/*` route; SQL `is_platform_admin()` in RLS |
| Existing Lead Finder | `/platform/leads`. API `/api/platform/leads`, `/leads/scrape`, `/leads/find-email`, `/leads/send-email`. Tables `growth_leads`, `growth_lead_city_cursor`. Sources: Serper.dev Places + own SSRF-safe website crawler + RapidRouter LLM. |
| Existing dedupe keys | `growth_leads.phone_key` (last 10 digits, unique), `place_cid` (unique), `lower(email)` |
| Shared UI | `PlatformShell` sidebar, `platform.module.css` (`btnPrimary`, `btnSecondary`), card/table styles in `leads.module.css` |

The new module gets its own tables, routes, page and nav item. It only **reads** `growth_leads` for duplicate checks. It never writes to `growth_leads` and never changes scraper code.

"Super-admin": RunMyPG has one admin tier (platform admin allowlist). The module uses that tier. Optional: a second, narrower allowlist `MONID_ADMIN_EMAILS` if only some admins should spend money.

## 2. Verified Monid capabilities

Sources: [docs.monid.ai](https://docs.monid.ai/), [API run](https://docs.monid.ai/api/run.html), [runs](https://docs.monid.ai/api/runs.html), [wallet](https://docs.monid.ai/api/wallet.html), [inspect](https://docs.monid.ai/api/inspect.html), [discover](https://docs.monid.ai/api/discover.html), [pricing](https://docs.monid.ai/guide/pricing.html), [MCP quickstart](https://docs.monid.ai/guide/quickstart-mcp.html), [catalog](https://monid.ai/tools), [openapi.json](https://monid.ai/openapi.json).

### API

| Item | Verified detail |
|---|---|
| Base URL | `https://api.monid.ai` |
| Auth | `Authorization: Bearer monid_live_…`. Keys are created at app.monid.ai/access/api-keys. |
| Discover (free) | `POST /v1/discover` `{query, limit 1–20}` → `results[]` (provider, endpoint, description, price) |
| Inspect (free) | `POST /v1/inspect` `{provider, endpoint}` → `inputSchema`, `price {type, amount, flatFee}`, notes |
| Run (billed) | `POST /v1/run` `{provider, endpoint, input}`. Sync providers return **200** `COMPLETED` with `output`. Async providers (e.g. Apify) return **202** `RUNNING` + `runId`; poll `GET /v1/runs/:runId`. "Most runs complete within 1–120 seconds." |
| Run status | `READY`, `RUNNING`, `COMPLETED`, `FAILED` (Monid infra). Provider outcome is separate: `providerResponse.httpStatus` (200/400/404/429/500). |
| Cost per run | `price` and `billing.calculatedCost` (micro-dollars). "Provider errors are not charged." |
| Balance | `GET /v1/wallet/balance` → `{balance:{value, currency:"USD"}}`. While a run is in flight its estimated cost is held. |
| Run history | `GET /v1/runs?limit=&cursor=` |
| Errors | `{code, message, errorCode}` with `errorCode` values including `RATE_LIMITED`, `WALLET_INSUFFICIENT_FUNDS`, `MAX_COST_EXCEEDED`, `UNAUTHENTICATED`, `IDEMPOTENCY_KEY_REUSED`, `IDEMPOTENCY_KEY_IN_USE` |
| Pricing | `PER_CALL` or `PER_RESULT` (+ optional flat fee), USD, pay as you go, $1 free credit, top-up via Stripe |
| MCP | `https://mcp.monid.ai/v1` (Streamable HTTP, OAuth login). Useful for exploring, not for the server integration. |

**Not verified yet (Phase 0 will check):**
- the documented rate limit (openapi only shows an example like "30/min, 500/hour per workspace");
- the idempotency header name and the max-cost request field (enum values exist; the field names were not read);
- the **output fields** of each endpoint. Catalog pages show prices and descriptions only; `inspect` with a key shows the schema.

### Tools relevant to PG leads (catalog prices, USD)

| Step | Endpoint (provider /path) | Price | Notes |
|---|---|---|---|
| Discover businesses | `litescrape /google/maps` | $0.00015 / call | Cheapest. Output fields unverified. |
| | `litescrape /google/local` | $0.00015 / call | "listings with ratings and addresses" |
| | `dataforseo /serp/google-maps` | $0.0020 / call | "ranked business listings with ratings and contacts" |
| | `apify /damilo/google-maps-scraper` | $0.0030 / result | Async; keyword + location |
| | `serpapi /google/maps` | $0.0150 / call | Most expensive |
| | `dataforseo /business/listings` | $0.0120 + $0.00036 / result | Database search by category/area |
| Business profile | `dataforseo /google-business/info` | $0.0054 / call | "contacts, hours, rating, attributes" |
| Read PG website | `litescrape /web/fetch` | $0.00015 / call | Page as text/HTML: we extract emails and `wa.me` links ourselves |
| | `dataforseo /onpage/content-parsing` | $0.00015 / call | Alternative |
| Web search (snippets) | `litescrape /google/search` | $0.00015 / call | For "PG name + email" searches |
| | `firecrawl /search` | from $0.00020 / result | Search + optional scrape |
| | `exa /search`, `tavily /search` | ~$0.007–0.008 / call | Better for competitor / market research |
| Email from domain | `hunterio /domain-search` | $0.0245 / **result** | Needs a website domain; returns sources + confidence |
| | `hunterio /email-count` | Free | Check first, so we never pay for empty domains |
| Email verification | `hunterio /email-verifier` | $0.0123 / result | SMTP-level deliverability |
| WhatsApp check | — | **not available** | No WhatsApp, phone lookup or Indian directory endpoint found |

Monid offers no Indian-specific provider. Google Maps data covers India; Justdial, IndiaMART and Sulekha are not in the catalog (pages 404, nothing in the index).

## 3. Can Monid give both email and confirmed WhatsApp?

**Email: sometimes.**
- A PG with a website: fetch the home and contact pages ($0.00015 each) and extract addresses. If none are found, check `hunterio /email-count` (free), then `domain-search` only if the count > 0. Verify with `email-verifier`.
- A PG with no website: only Google-snippet search is possible, and that rarely finds anything.
- Our own data says ~18% of Maps PGs have a findable public email.

**WhatsApp: only as public evidence, never as a "registered on WhatsApp" check.**
- Meta does not offer a public "is this number on WhatsApp" lookup. Scraping WhatsApp to test numbers breaks its terms.
- What we *can* record honestly:
  - `confirmed_public`: a `wa.me/<number>` or `api.whatsapp.com/send?phone=` link, or a number explicitly labelled WhatsApp, on the business's own website, Google listing text or other public page. Store the evidence URL and snippet.
  - `mobile_unverified`: a valid Indian mobile (6–9, 10 digits) with no WhatsApp evidence. Shown as "Mobile (WhatsApp not confirmed)".
  - `landline` / `none`.
- Only `confirmed_public` counts for a qualified lead.

**Alternatives when the strict rule gives too few leads (for you to decide):**
- (a) Keep the strict rule and accept low volume.
- (b) Add an admin-visible "Email + mobile (WhatsApp unverified)" tier. It is never called qualified.
- (c) Confirm WhatsApp manually: the admin opens the chat (manual `wa.me` link). If WhatsApp shows the number, the admin marks it "WhatsApp confirmed by admin".

My recommendation: (b) + (c). Both stay honest and keep useful leads.

## 4. Cost estimate (assumptions stated)

Assumptions, to be replaced by pilot numbers:
- One Maps call returns about 20 places.
- 40% of PGs have a website.
- 18% get a public email.
- Strict qualified rate 5%.
- Hunter domain search runs on half the websites where crawling found nothing, and returns about 1 result.

Cost per 100 discovered PGs:

| Step | Calls | Cost |
|---|---|---|
| Maps search (litescrape) | 5 | $0.001 |
| Website fetch (2 pages × 40 sites) | 80 | $0.012 |
| Google snippet search (no-website PGs, capped at 20) | 20 | $0.003 |
| Hunter email-count | ~20 | free |
| Hunter domain-search (~10 domains × ~1 result) | 10 | $0.25 |
| Hunter verify (~18 emails) | 18 | $0.22 |
| **Total per 100 discovered** | | **≈ $0.49** |

| Qualified target | Discovered needed (at 5%) | Estimated cost | Per qualified lead |
|---|---|---|---|
| 10 | ~200 | ≈ $1.0 | ≈ $0.10 |
| 50 | ~1,000 | ≈ $5 | ≈ $0.10 |
| 100 | ~2,000 | ≈ $10 | ≈ $0.10 |

- **Hunter dominates the cost.** Turning Hunter off cuts the cost by ~90% and loses only the emails we could not find on the site.
- **A city can run out.** One city may not have 2,000 distinct PGs. A 100-lead target may need several cities.
- **If the real qualified rate is 2%,** multiply these costs by 2.5.
- The UI shows a pre-search estimate from live `inspect` prices and this formula, and the actual cost from `billing.calculatedCost` afterwards.

## 5. Workflow and job design

Vercel functions stop at 60 s, and some Monid runs take up to 120 s. So a search is a **job processed in small steps**, and the browser drives the steps. This gives real progress, cancellation and no runaway spending.

1. `POST /api/platform/monid/jobs` validates the filters, checks the limits (daily spend, per-search cap, a duplicate running job) and creates a `monid_search_jobs` row with `status=queued` and the estimate.
2. The page calls `POST /api/platform/monid/jobs/:id/step` in a loop. Each step does one bounded unit of work in under 50 s:
   - **discover**: one Maps call → normalise → dedupe against `monid_leads`, `growth_leads` (read-only) and the job's own set → insert candidates;
   - **enrich**: up to N candidates → website fetch → extract emails and WhatsApp evidence → snippet search if there is no site → Hunter only if allowed and under budget;
   - **verify**: Hunter verifier on new emails, if enabled;
   - **classify**: qualified, incomplete (with reason) or duplicate.
3. Every Monid call:
   - goes through one client with a timeout (20 s sync), at most 1 retry on `RATE_LIMITED` or 5xx with backoff, and never retries a billed success;
   - is logged in `monid_api_calls` with its cost;
   - is checked against the per-search and daily caps **before** it is sent.
4. The job stops when the qualified target is reached, a cap is hit, the city runs out, or the admin presses Cancel (the next step sees `status=cancelled`).
5. Async (202) runs: the step stores the `runId` and the next step polls it. The page never blocks on 120 s waits.
6. Caching:
   - a discover result (city + query + page) is reused for 7 days;
   - a website fetch per domain is reused for 30 days;
   - a verification per email is reused for 30 days.

### Normalisation and dedupe

- Phone: digits only, last 10 digits, `+91XXXXXXXXXX` for Indian mobiles (6–9). Landlines are kept as they are and marked.
- Email: lower-case, plus the existing junk filter and format check (reuse the `lead-contacts.ts` helpers read-only, by import).
- Business key: Google place id / cid, else normalised name + city (reuse `nameCityKey`).
- Unique indexes on the new table: `phone_key`, `lower(email)`, `place_id`. Before insert, a read-only check on `growth_leads` by the same keys marks the lead as "already in Growth & Leads".

## 6. Database (Supabase, new tables only)

```sql
monid_leads (
  id uuid pk, created_at, updated_at,
  business_name text not null, category text, city text not null, state text, locality text,
  address text, country text default 'IN',
  email text, email_source text, email_evidence_url text,
  email_verification text check (in ('unverified','deliverable','risky','undeliverable','unknown')),
  phone_e164 text, phone_key text generated (last 10 digits) stored,
  whatsapp_status text check (in ('confirmed_public','confirmed_by_admin','mobile_unverified','landline','none')),
  whatsapp_evidence_url text, whatsapp_evidence_text text,
  website text, maps_url text, place_id text, source_url text not null, source_provider text,
  rating numeric, review_count int, contact_person text,
  qualification text check (in ('qualified','incomplete')), incomplete_reason text,
  existing_growth_lead_id uuid null,      -- read-only reference, no FK cascade
  status text check (in ('new','contacted','interested','follow_up','demo_scheduled','signed_up','not_interested','invalid_contact')) default 'new',
  notes text, follow_up_on date, job_id uuid
)  -- unique: phone_key, lower(email), place_id (partial, where not null)

monid_search_jobs (
  id, created_by, created_at, filters jsonb, target int,
  status ('queued','running','completed','cancelled','failed','limit_reached'),
  phase text, progress jsonb,  -- real counters: searched, discovered, enriched, qualified, incomplete, duplicates
  estimated_cost_usd numeric, actual_cost_usd numeric, cap_usd numeric, max_calls int,
  cursor jsonb, error text, finished_at
)

monid_api_calls (
  id, job_id, created_at, provider, endpoint, run_id, monid_status, provider_http_status,
  cost_usd numeric, result_count int, duration_ms int, error_code text, cached boolean
)  -- no raw outputs with contact data in logs; input stored with emails/phones masked

monid_cache (key text pk, provider, endpoint, output jsonb, created_at, expires_at)

monid_settings (singleton: daily_cap_usd default 1, per_search_cap_usd default 0.5,
  max_calls_per_search default 40, request_timeout_ms 20000, hunter_enabled default false,
  verifier_enabled default true)
```

RLS: every table allows `is_platform_admin()` only. Writes go only through the server routes.

## 7. API routes (all under `/api/platform/monid/`, server-only, admin-checked)

| Route | Purpose |
|---|---|
| `POST estimate` | Filters → estimated calls and USD, from live `inspect` prices (cached 1 day) |
| `POST jobs` / `GET jobs` | Create a job (checks caps and duplicate running job) / search history |
| `POST jobs/:id/step` | Run one bounded step; returns real progress |
| `POST jobs/:id/cancel` | Cancel |
| `GET leads` / `PATCH leads/:id` / `DELETE leads/:id` | List and search; status, notes, follow-up, "WhatsApp confirmed by admin" |
| `GET leads/export?ids=` | CSV (Excel opens it) of the selected leads |
| `GET usage` | Totals from `monid_api_calls` + `monid_leads`, plus live `GET /v1/wallet/balance` |
| `GET/PUT settings` | Caps and toggles |

`MONID_API_KEY` is server-only: no `NEXT_PUBLIC_` prefix, never returned in responses. Logs mask emails and phones (`r***@gmail.com`, `+91 98•••••210`).

## 8. UI (native to the admin portal)

Sidebar item **AI Lead Finder** below "Growth & Leads". One page with three tabs:

1. **Find**
   - Filters: Country (India, fixed), State, City, Locality, Category (PG / boys hostel / girls hostel / student hostel / co-living / working professionals), keyword, target (10/25/50/100).
   - "Email required" and "WhatsApp required" show as locked-on checkboxes with a one-line explanation.
   - The estimate box shows "≈ $0.95 (≈ 200 PGs checked), cap $0.50 → will stop early", plus the live balance.
   - **Find Qualified Leads** button.
   - Progress panel shows real counters from the job (searched 3 pages · 58 PGs · 31 checked · 2 qualified · 19 incomplete · 6 duplicates · $0.12 spent), plus a Cancel button.
2. **Leads**
   - Table: Business, Category, Email (+ verification badge), WhatsApp (+ "public link" / "admin confirmed" / "mobile, not confirmed"), City, Locality, Source, Verification, Status, Actions.
   - Qualified / Incomplete toggle, search, status filter, row checkboxes, Export CSV.
   - Row actions:
     - details drawer: evidence URLs, notes, follow-up date;
     - open website, open source;
     - copy email, copy WhatsApp;
     - open WhatsApp chat (manual `wa.me`, one at a time);
     - set status; delete.
3. **Usage**
   - Totals: API calls, spend, discovered, qualified, incomplete, duplicates, cost per qualified lead, balance.
   - Search history list.
   - Settings: caps, toggles.

Same look as Growth & Leads: plain cards and tables, existing buttons, no gradients. Empty, loading, error and limit-reached states have plain sentences. There is no bulk messaging.

## 9. Security

- The admin email check sits on every route. RLS covers the tables. Ownership of a job is checked on step and cancel.
- Inputs are validated: length limits and allowed values for every filter, and a target from {10,25,50,100}.
- Spending:
  - caps are checked server-side before each paid call, and again atomically when the cost is recorded;
  - only one running job per admin (duplicate-request protection);
  - a Monid idempotency key per step once the header name is confirmed.
- No secrets reach the client. Monid inputs and outputs are not logged in raw form.
- Only business contact details from public pages are stored, with an evidence URL. No personal social profiles; LinkedIn and people-enrichment tools are not used. Respect any reply asking to stop, using the existing do-not-contact idea.

## 10. Phases

| Phase | Work | Spend |
|---|---|---|
| **0. Pilot (needs your key)** | Store the key; call `inspect` on the shortlisted endpoints to record their **real output fields**; run 1 city × 2 Maps calls + ~20 website fetches; measure email and WhatsApp-evidence rates. A short report updates sections 2–4. | ≈ $0.05–0.50 (free credit) |
| 1. Backend core | Monid client (timeouts, retry, cost logging, caps), tables + RLS, job and step engine, dedupe, extraction | — |
| 2. UI | Find, Leads and Usage tabs, export, lead actions | — |
| 3. Hardening | Tests (below), masking, settings, async 202 polling | — |
| 4. Later (optional, from the second list) | Competitor analysis and market analysis through `exa`/`tavily` search, reported as cited summaries | per use |

## 11. Testing

Unit tests run with a mocked Monid client:
- success;
- missing email;
- missing WhatsApp;
- invalid email or phone;
- duplicates (within the job, against `monid_leads`, against `growth_leads`);
- empty results;
- 401 bad key;
- `WALLET_INSUFFICIENT_FUNDS`;
- `RATE_LIMITED` with retry once, then stop;
- timeout;
- per-search and daily cap reached mid-job;
- cancel mid-job;
- async 202 → poll → completed;
- an unauthorised user gets 403 on every route;
- CSV export escaping.

Regression checks:
- the existing `lead-contacts` tests and the Growth & Leads routes stay untouched;
- add a test that the new module never writes to `growth_leads`.

A live integration is claimed only after the Phase 0 runs succeed with real responses.

## 12. Known limitations

- The confirmed-WhatsApp rate will be low. Monid cannot test WhatsApp registration, and no one should claim it can.
- Most Indian PGs have no website or public email, so volume will be low and costs per lead may be higher than estimated.
- No Indian directory data (Justdial/IndiaMART) is available through Monid.
- Prices are catalog list prices in USD and can change. Tiered endpoints may cost more. The estimate uses live `inspect` prices.
- Output schemas are unverified until Phase 0.
- This overlaps the existing scraper, which already does Maps + website emails. Monid mainly adds Hunter email search and verification, one balance for many providers, and a cheaper Maps source than Serper.

## 13. Decisions needed from you

1. Approve Phase 0 and add `MONID_API_KEY` (server-only) to `.env.local` and Vercel.
2. WhatsApp rule: strict only, or also show the "email + unverified mobile" tier and the "confirmed by admin" action (recommended)?
3. Hunter: off by default (cheapest), or on with a cap?
4. Starting caps: $1/day, $0.50 per search, 40 calls per search?
5. Should competitor and market analysis wait until the lead finder works (recommended)?
