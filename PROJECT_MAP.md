# SEGMA — Architectural Map & Technical Debt Registry

## TECH_STACK

| Layer | Technology | Version (Current) | Latest Stable | Status |
|-------|-----------|-------------------|---------------|--------|
| Backend Framework | Laravel | ^12.0 | 12.x | ✅ |
| PHP | PHP | ^8.2 | 8.4 | ⚠️ Minor behind |
| Frontend Framework | React | ^19.0.0 (19.2.6) | 19.2.6 | ✅ |
| Build Tool | Vite | ^8.0.13 | 8.0.13 | ✅ Updated |
| State Management | Redux Toolkit | ^2.7.0 | 2.12.0 | ⚠️ Minor behind |
| Routing | React Router DOM | ^7.15.1 | 7.15.1 | ✅ Updated |
| CSS | Tailwind CSS | ^4.3.0 | 4.3.0 | ✅ Updated |
| Payment | Stripe JS | ^9.6.0 | 9.6.0 | ✅ Updated (migrated CardElement→PaymentElement) |
| Payment React | Stripe React | ^6.4.0 | 6.4.0 | ✅ Updated |
| Real-time Client | Pusher JS | ^8.5.0 | 8.5.0 | ✅ Updated |
| Real-time Backend | Pusher PHP | ^7.2 | 7.2 | ✅ |
| Echo | Laravel Echo | ^2.1.4 | 2.3.4 | ⚠️ Minor behind |
| HTTP | Axios | ^1.16.1 | 1.16.1 | ✅ Updated |
| HLS | HLS.js | ^1.6.16 | 1.6.16 | ✅ Updated |
| 3D | WebGi | 0.10.4 | 0.10.4 | ✅ |
| Smooth Scroll | Lenis | ^1.3.23 | 1.3.23 | ✅ Updated (migrated from deprecated @studio-freight/lenis) |
| DB | MySQL | — | — | ✅ |
| Streaming | nginx-rtmp | — | — | ✅ |

## SYSTEM_FLOW

```
User (Browser)
  │
  ├── React SPA (Vite dev server :5173)
  │     ├── Axios ──HTTP──► Laravel API (:8000)
  │     │     ├── GET /api/watches, /api/auctions, /api/posts (public)
  │     │     ├── POST /api/auth/* (Sanctum SPA cookie auth)
  │     │     ├── POST /api/cart/verify (public)
  │     │     ├── POST /api/ask (AI assistant — public)
  │     │     └── Authenticated routes (auth:sanctum middleware)
  │     │           ├── CRUD watches, auctions, posts, categories
  │     │           ├── POST /api/orders, /api/payment/*
  │     │           └── POST /api/auctions/{id}/bid
  │     │
  │     ├── Laravel Echo ←──WebSocket (Pusher)──► Laravel Broadcasting
  │     │     └── Channels: auction.{auctionId}
  │     │           ├── BidPlaced
  │     │           ├── AuctionEnded
  │     │           ├── LiveAuctionStarted
  │     │           └── MessageSent
  │     │
  │     ├── HLS.js ←──HLS──► nginx-rtmp (:8080/hls/)
  │     │     └── Proxied via Vite dev server
  │     │
  │     └── WebGi ←──WebGL──► 3D model assets
  │
  └── Stripe.js ←──API──► Stripe (PaymentIntents)
```

## ARCHITECTURE

### Backend (Monolithic Laravel)
```
segma_api/
├── app/
│   ├── Console/Commands/       ← EndAuctions scheduler
│   ├── Events/                 ← 4 broadcast events (Pusher)
│   ├── Http/
│   │   ├── Controllers/        ← 14 controllers (fat controllers pattern)
│   │   ├── Middleware/         ← 4 custom middleware
│   │   ├── Requests/           ← Form request validation
│   │   └── Resources/          ← API resource transformers
│   ├── Mail/                   ← WelcomeMail
│   ├── Models/                 ← 16 Eloquent models
│   ├── Providers/              ← AppServiceProvider
│   └── Services/               ← ImageService (only 1 service class)
├── database/
│   ├── migrations/             ← 32 migrations
│   └── seeders/
└── routes/
    ├── api.php                 ← All API routes
    ├── auth.php                ← Auth routes (social + standard)
    ├── channels.php            ← Broadcast channels
    └── console.php             ← Schedule
```

### Frontend (React SPA)
```
segma_front/src/
├── app/store.js                ← Redux store (8 slices)
├── components/                 ← ~30 components (mixed concerns)
├── features/                   ← 8 Redux slices (domain-organized)
│   ├── auction/
│   ├── auth/                   ← authSlice.js is EMPTY
│   ├── cart/
│   ├── feedback/
│   ├── messages/
│   ├── post/
│   ├── user/                   ← 2 slices (user + dashboard)
│   └── watch/
├── hooks/                      ← 9 custom hooks
├── pages/                      ← ~13 pages (some oversized)
├── services/                   ← ~10 API service modules
└── utils/                      ← Utilities
```

### Streaming Server
```
stream_server/nginx-rtmp-win32/  ← RTMP → HLS transcoding
```

## ORPHANS & PENDING

### ✅ Resolved in M1
| ID | Item | Status |
|----|------|--------|
| TD-01 | `react-scripts` removed (CRA leftover) | ✅ **198 vulns eliminated** (7 critical, 46 high) |
| TD-03 | Axios ^1.9.0 → ^1.16.1 | ✅ **CVEs fixed** |
| TD-06 | Stripe packages updated + migrated API | ✅ `@stripe/stripe-js` v7→v9, `@stripe/react-stripe-js` v3→v6, CardElement→PaymentElement |
| TD-07 | Vite v6→v8 + `@vitejs/plugin-react` v4→v5 | ✅ **Build passes in 1.68s** |
| TD-15 | react-router-dom ^7.5.0 → ^7.15.1 | ✅ **CVEs patched** |
| TD-18 | locomotive-scroll removed (unused) | ✅ **Only Lenis kept** |
| TD-19 | react-qr-code + qrcode.react removed | ✅ **Both unused, removed** |
| TD-20 | Commented import cleaned in store.js | ✅ Done |

### ✅ Resolved in M2
| ID | Item | Status |
|----|------|--------|
| TD-02 | authSlice.js implemented | ✅ **loginUser/registerUser/logoutUser thunks** with Redux state |
| TD-04 | Axios interceptor enhanced | ✅ **Dispatches clearUser() on 401** via storeInjector |
| TD-05 | ErrorBoundary added | ✅ **Wrapping entire app** inside BrowserRouter |
| TD-08 | watchSlice thunks consolidated | ✅ **fetchExclusiveWatches + fetchNewWatches + fetchAllWatches → single fetchWatches({type})** |
| TD-09 | loggingService created + deployed | ✅ **logger.error replaces console.error in slices/hooks** |
| TD-12 | watchSlice refactored | ✅ **3 thunks → 1 thunk with type param** |
| TD-13 | authSlice filled | ✅ **loginUser/registerUser/logoutUser + error/loading state** |

### ✅ Resolved in M3+M4
| ID | Item | Status |
|----|------|--------|
| TD-10 | Monolog channels configured | ✅ **auction (90d) + payment (365d)** channels added |
| TD-11 | JSON exception handler | ✅ **5 exception types** in `bootstrap/app.php` |
| TD-17 | Stripe webhook endpoint | ✅ **`POST /api/stripe/webhook`** with signature verification |
| TD-14 | PHP feature tests (10) | ✅ **10 tests, 15 assertions** — auctions, watches, webhook, health, posts, AI, case materials |
| — | Health endpoint | ✅ **`GET /api/health`** — DB check, version, timestamp |
| — | Auction scheduler logging | ✅ **`app:end-auctions`** logs via `Log::channel('auction')` |
| — | Stripe keys documented | ✅ **`STRIPE_SECRET` + `STRIPE_WEBHOOK_SECRET`** added to `.env.example` |
| TD-20 | Dead code cleaned | ✅ Commented imports removed from `store.js` |

### ♻️ Pre-existing (not introduced by us)
| ID | Item | Impact |
|----|------|--------|
| — | 8 Breeze auth tests fail | Need `DB_CONNECTION=sqlite` in `phpunit.xml` — pre-existing, not caused by changes |
| — | WebGi `eval` warnings | Third-party library, not fixable |
| — | Chunk size >500KB | Performance optimization only |

## MILESTONES (Verifiable Goals)

### M1 — Dependency Sanitization (Week 1)
- [ ] **TD-01**: Remove `react-scripts` from package.json; run `npm install` — verify `node_modules` size drops and `npm audit` reports <10 vulns
- [ ] **TD-06**: Update `@stripe/stripe-js` → ^9.6, `@stripe/react-stripe-js` → ^6.4 — verify Stripe Elements render and PaymentIntent flow works end-to-end
- [ ] **TD-03**: Update Axios → ^1.16 — verify all API calls succeed
- [ ] **TD-07**: Update Vite → ^8.0 with `@vitejs/plugin-react` v5 — verify `npm run dev` and `npm run build` succeed
- [ ] **TD-18/19**: Deduplicate scroll/QR libs — verify UI scroll behavior and QR rendering

### M2 — Frontend Resilience (Week 2)
- [ ] **TD-04**: Add Axios response interceptor for 401 → redirect login, error normalization — verify via network tab
- [ ] **TD-05**: Add React Error Boundary at Layout level — verify by throwing test error in component
- [ ] **TD-02/TD-13**: Implement `authSlice` with `user`, `isAuthenticated`, `loading` state — verify login/out flow updates Redux store
- [ ] **TD-09**: Create `loggingService.js` (wraps `console` with levels) — verify all `console.error` in slices replaced
- [ ] **TD-08**: Extract reusable `createAsyncThunk` factory for CRUD patterns — verify slice code reduces by ~40%
- [ ] **TD-12**: Refactor `watchSlice` to single `fetchWatches(type)` thunk — verify all watch views render

### M3 — Backend Hardening (Week 3)
- [ ] **TD-10**: Implement `app/Logging/` with Monolog channels (daily + auction + payment) — verify log files created with correct levels
- [ ] **TD-11**: Add `App\Exceptions\Handler` custom `render()` for JSON API errors — verify 422/401/403 return consistent `{error, message}` shape
- [ ] **TD-17**: Add Stripe webhook endpoint — verify via Stripe CLI test webhook
- [ ] **TD-16**: Merge `dashboardSlice` into `userSlice` — verify profile dashboard renders
- [ ] Add `php artisan test` coverage for 3 critical flows (auth, auction bid, payment)

### M4 — Monitoring & Docs (Week 4)
- [ ] **TD-14**: Set up PHPUnit + Laravel tests for API endpoints (min 10 feature tests)
- [ ] **TD-20/21**: Clean dead code comments; add EventServiceProvider for broadcast events
- [ ] Create `.env.example` variables documented
- [ ] Enable Laravel Horizon / queue monitoring for auction scheduler

## LOGGING DESIGN (Protocol 4)

```php
// config/logging.php — Async queue-backed logger
'channels' => [
    'stack' => [
        'driver' => 'stack',
        'channels' => ['daily', 'auction', 'payment'],
    ],
    'daily' => [
        'driver' => 'daily',
        'path' => storage_path('logs/laravel.log'),
        'level' => 'debug',
        'days' => 30,
    ],
    'auction' => [
        'driver' => 'daily',
        'path' => storage_path('logs/auction.log'),
        'level' => 'info',
        'days' => 90,
    ],
    'payment' => [
        'driver' => 'daily',
        'path' => storage_path('logs/payment.log'),
        'level' => 'info',
        'days' => 365,  // PCI retention
    ],
];
```

- Levels: `debug`, `info`, `notice`, `warning`, `error`, `critical`
- Heavy operations (bid placement, payment) dispatched via `Log::shouldDispatchToQueue()`
- Frontend: `loggingService.js` with `{ level, message, context }` — silent in production for non-errors
