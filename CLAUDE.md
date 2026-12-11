# CLAUDE.md — SEGMA Project Context

## What SEGMA is

SEGMA is a full-stack **luxury watch marketplace and community**. It's live at <https://segma.duckdns.org>. Users can:

- **Browse and buy** watches from a catalogue (brands, collections, case materials, straps, technical data, photos, video) and pay with Stripe.
- **Bid in live auctions**: an admin streams the watch from OBS, and viewers bid and chat in real time. Only PRO members can bid, and they must pass an identity check first. Admins can set per-user bidding limits.
- **Post in the community**: posts with up to 3 photos, likes, comments and threaded replies.
- **Ask the Watch Assistant**, an AI chat backed by a local Ollama model (default `qwen3:8b`).
- **Buy a PRO membership** (paid with Stripe), which shows as a badge.

Admins run everything from a dashboard: sales charts, order fulfilment, catalogue, straps, auctions and bids, users, bidding limits, identity checks, post moderation and an activity log. The owner also gets Telegram alerts for paid orders, new identity checks and auction winners.

The user-facing setup guide is [README.md](README.md). The database schema is in [segma_api/database/SEGMA_MCD_CREATOR.md](segma_api/database/SEGMA_MCD_CREATOR.md).

## Repository layout

```
SEGMA/
├── segma_api/        Laravel 12 REST API (PHP 8.2+, MySQL)
├── segma_front/      React 19 SPA (Vite)
├── stream_server/    MediaMTX config + PowerShell scripts (RTMP in, HLS out)
├── segma_maquettes/  Design mockups
├── UI&MLD/           UI and data-model design files
└── Segma_API.postman_collection.json
```

## Stack

| Part | Tech |
|---|---|
| Frontend | React 19, Vite, Redux Toolkit, React Router, Tailwind CSS 4, Framer Motion, GSAP, Lenis smooth scroll, HLS.js |
| Backend | Laravel 12, Sanctum (SPA cookie auth with XSRF), Socialite (Google, Facebook) |
| Database | MySQL |
| Real-time | Pusher + Laravel Echo |
| Payments | Stripe (Payment Element, webhooks, refunds) |
| Mail / alerts | Laravel Mail over SMTP and the Telegram Bot API, both sent by the queue worker |
| Streaming | MediaMTX |
| AI | Ollama (`config('services.ollama.*')`) |

## Backend (`segma_api/`)

**Routes**
- [routes/api.php](segma_api/routes/api.php) holds all REST endpoints.
  - Public: watches, categories, brands, case materials, auctions, posts, `/ask`, `/health`, `/stripe/webhook`.
  - `auth:sanctum`: bidding, identity verification, chat messages, posts/comments, checkout, payments, notifications, PRO.
  - The nested `admin` middleware group covers everything admin.
- [routes/web.php](segma_api/routes/web.php): OAuth redirects and callbacks, plus email verification.
- [routes/channels.php](segma_api/routes/channels.php): `auction.{id}` (auction viewers) and private `user.{id}` (notifications).
- [routes/console.php](segma_api/routes/console.php): `app:end-auctions` runs **every minute** to close expired auctions.

**Controllers** (`app/Http/Controllers/`): one per domain: `Watch`, `Auction`, `Message`, `Post`, `Order`, `Payment`, `ProMembership`, `IdentityVerification`, `Notification`, `User`, `AI`, `AdminDashboard`, `AdminActivity`, `Brand`, `Categorie`, `CaseMaterial`, `Strap`. Auth controllers are in `Auth/`.

**Services** (`app/Services/`): the business logic lives here. Reuse these; don't duplicate them in controllers.
- `CheckoutService`: server-side pricing (20% VAT, USD), pending orders, `markPaid` (idempotent, used by both the webhook and confirm), customer emails per fulfilment step, and Stripe refunds.
- `AuctionFinalizer`: **the only place an auction ends**, whether an admin ends it or the scheduler does. It's idempotent, and notifies the winner, the admins and Telegram.
- `NotificationService`: `send()` saves a `SegmaNotification` and broadcasts `NotificationSent`, respecting the user's per-type preferences (`wants()`).
- `TelegramNotifier` and the `SendTelegramMessage` job: owner alerts. They do nothing if `TELEGRAM_*` is empty.
- `ImageService`: converts every upload to WebP. Models expose the results as `*_url` accessors.
- `AdminActivityLogger`: writes to the admin activity log.

**Events** (`app/Events/`): `BidPlaced`, `AuctionUpdated`, `AuctionEnded`, `LiveAuctionStarted`, `MessageSent`, `NotificationSent`.

**Middleware**: `admin` (EnsureUserIsAdmin), `auth.custom`, `guest.custom`, `guest_or_google`, `watch.not.in.auction`, plus email verification.

**Main models**: `User`, `Admin`, `Watch` (+ `Watch_image`, `Watch_video`, `Technical_data`), `Brand`, `Category` (a collection, linked to a brand), `CaseMaterial`, `Strap`, `Auction`, `Bid`, `Message`, `Order`, `OrderItem`, `Payment`, `Post`, `PostComment` (`parent_id` for replies), `IdentityVerification`, `SegmaNotification`, `AdminActivity`, `Event`.

**Tests**: `segma_api/tests/Feature/` (run with `php artisan test`).

## Frontend (`segma_front/src/`)

- `App.jsx`: router. Public pages are `/`, `/catalogue`, `details/:id`, `/community`, `/auctions/:id`, `/mycart` and `/about_us`. `ProtectedRoute` / `AdminRoute` guard `/dashboard`, `/myprofile`, `/orders`, `/payment`, `/verification`, `/notifications` and the rest.
- `pages/`: route-level screens. The admin dashboard is in `pages/Admin/`.
- `components/`: UI pieces. There are subfolders for `AdminComponents`, `PaymentComponents` and `ProfileComponents`.
- `features/*/…Slice.js`: Redux Toolkit slices (auth, user, dashboard, watch, cart, auction, messages, notifications, post, feedback). The store is `app/store.js`.
- `services/*Api.js`: thin axios wrappers on `services/api.js`. That client uses `withCredentials` and the XSRF cookie, and clears the user on a 401.
- `hooks/`: data hooks (`useAuction`, `useCart`, `usePost`, …) and `useIsMobile(breakpoint)`.
- `utils/`: `echo.js` (Pusher/Echo setup), `toast.js` and `authGate.js` (global pub-sub UI), plus status/label helpers.

Env: `VITE_API_URL` and the `VITE_PUSHER_*` variables.

## Key flows

- **Checkout**: `POST /checkout/quote` → `POST /checkout` (creates a pending order and a Stripe PaymentIntent) → Stripe Payment Element → `/payment/confirm` and/or the webhook → `CheckoutService::markPaid`. **Never trust client amounts or statuses**: always re-fetch the PaymentIntent from Stripe.
- **Auction**:
  1. An admin creates the auction and verifies it.
  2. `/start` sets the stream live. OBS pushes RTMP to MediaMTX, and the frontend plays HLS.
  3. Bids broadcast `BidPlaced` on `auction.{id}`.
  4. The admin's `/end` or the scheduler calls `AuctionFinalizer`.
- **Notifications**: always go through `NotificationService::send()`, never by creating `SegmaNotification` directly. The frontend listens for `.NotificationSent` on `user.{id}`.

## Run locally

- Backend: `cd segma_api && php artisan serve` (port 8000). Run `php artisan queue:work` alongside it for mail and Telegram, and `php artisan schedule:work` to close auctions automatically.
- Frontend: `cd segma_front && npm run dev` (port 5173). Lint with `npm run lint`.
- Streaming: see [stream_server/README.md](stream_server/README.md).

## Production

The site is **live** at <https://segma.duckdns.org> with real users. The repo has no deployment config, so ask the user how a change reaches the server. Be careful with migrations, `.env` and config keys, Stripe, and anything that changes existing data.

## Recent work (keep this short, newest first)

- **2026-12-11**:
  - Real profile: `AccountController` (`PATCH /user/profile`, `POST /user/avatar`, `PUT /user/password`), new nullable `users.phone`; `UserResource` exposes first/last name, phone, `has_password`, `signed_in_with`, `member_since`. `ProfileInfo` and `ProfileFavorites` redesigned. Tests in `AccountTest`.
  - Member selling: `MemberListingController` (`/my/listings` for sellers with an approved identity check, `/admin/listings` to approve/reject and mark payouts). A listing is a draft `Watch` with `seller_id` and `listing_status` (pending → approved → sold, or rejected/withdrawn) until approved. `CheckoutService::markPaid` sets sold + `payout_status=due` (price minus `services.marketplace.commission_percent`, default 10%). Catalogue "Sold by" filter (`?seller=members`), seller block on the watch page, admin page `MemberListings`. Tests in `MemberListingTest`.
  - 9 older tests (auth, webhook, dashboard counts, bid increment) already failed before this work.
  - Watch page: `ImageLightbox` full-screen zoom; long-form sections in `WatchSections.jsx` (auction banner, key numbers, story, gallery, specs, what's included, reviews, you may also like, recently viewed, sticky cart bar).
  - Verified-buyer ratings: `watch_ratings` table, `WatchRatingController` (GET public, POST only with a paid, non-cancelled order for that watch), tests in `WatchRatingTest`.
  - `WatchResource` now exposes the real active `auction` (`in_auction` was always true).
  - `KeyMaterials` redesign: wide dark card (material photos are 1600×700 banners, subject on the left), numbered index that auto-advances every 7s, "TM" shown as ™.
  - `WatchFilm`: the watch video as a dark "The film" section with custom controls (plays muted on screen, pauses off screen).
  - Watch-colour circle in `WatchDetails`: a quarter disc clipped just under the nav, top-right, only from 1400px wide.
  - Tests: no `.env.testing` exists, so run them with `DB_CONNECTION=sqlite DB_DATABASE=:memory:` or they wipe the local DB.
- **2026-12-09**:
  - Payment page redesigned (two-column checkout, styled Stripe form, prefilled email/name); custom cursor turned off on `/payment`.
  - Watch details: photo and strap strips use `ScrollStrip` (no scrollbar, edge fades, hover arrows).
  - Telegram owner alerts (paid orders, identity checks, auction winners).
  - Search overlay polish (spotlight hover, Show more, Lenis paused while open).
  - Scroll fixes inside Lenis pages.
  - Responsive admin pages and the mobile hero redesign.
  - Postman, README and MCD docs refreshed.
- **2026-12-08**:
  - Real orders created from Stripe payments, emails at every order step, refunds on cancel.
  - Redesigned dashboard (charts), admin sidebar, My Orders and admin Orders.
  - Cart and favorites moved to localStorage.
- **2026-12-07**: instant watch details page with a smoother transition.
- **2026-11-29 to 11-30**:
  - Auction rework: hide/delete, a Manage panel with OBS settings, winner details, ID verification, bidding limits, bid history, PRO-only bidding.
  - Strap library and strap selector.
  - Luxury Add/Edit Watch form with drafts.
  - Catalogue filters redesign.
  - Notification history and per-type settings.
- **2026-11-20 to 11-23**:
  - Comment replies, multi-image posts (up to 3), and the `Galerie_Card` / `AddPostForm` redesigns.
  - AuthGateModal and the full-page search overlay.
  - Security fixes: Stripe amounts verified server-side, post IDOR, CORS locked to `FRONTEND_URL`, XSS in ChatBox, `env()` replaced by `config()`, AI endpoint throttled.

When you finish a piece of work, add one line here.

## Coding conventions

- **Pub-sub for global UI**: a module-level `Set()` of listeners plus `show*()` / `subscribeTo*()` (see `toast.js`, `authGate.js`). Call `showAuthGate(reason)` when a guest tries to like, comment, post or bid.
- **Notifications**: `SegmaNotification` + the `NotificationSent` event on private `user.{id}`, through `NotificationService`.
- **Images**: WebP server-side via `ImageService`, served through `*_url` accessors (added to `$appends`, with the raw column in `$hidden`).
- **Config**: use `config(...)`, never `env(...)`, outside config files, because config is cached in production.
- **Security**:
  - Authorise ownership (`abort_unless(owner || admin, 403)`).
  - Gate error details behind `config('app.debug')`.
  - Never use `dangerouslySetInnerHTML`.
  - Throttle expensive or abusable endpoints.
- **Component naming**: PascalCase, with underscores for multi-word names (`Galerie_Card`, `Auction_Card`, `Header_Link`).
- **Styling**: Tailwind utility classes inline, no CSS modules. The brand red is `#C40D2E`.
- **Animation**: Framer Motion for modals and transitions, GSAP for hero and complex sequences.
- **Commits**: conventional style (`feat(scope):`, `fix(scope):`, `style(scope):`, `docs:`).

## User preferences

- Light themes (`#f5f5f5`) for content cards, not dark.
- Interactive actions (like, comment) grouped under the description, not spanning full width.
- Compact mobile headers with no wasted vertical space.
- A luxury, premium look throughout. Use custom modals instead of `window.confirm`.
