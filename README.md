# SEGMA — Luxury Watch Marketplace & Community

SEGMA is a full-stack platform for discovering, buying, bidding on and discussing luxury watches. It combines a watch catalogue with checkout, live-streamed auctions, a community feed and an AI watch assistant.

Live: <https://segma.duckdns.org>

## Features

- **Catalogue** — watches with brands, collections, case materials, straps, technical data, photos and video.
- **Checkout** — server-side pricing (20% VAT, USD) and Stripe payments. Customers follow each order (Confirmed → Processing → Shipped → Delivered) and get an email at every step. Cancelling a paid order refunds it through Stripe.
- **Auctions** — live-streamed auctions with real-time bidding and chat. Bidders verify their identity first, and admins can set bidding limits.
- **Community** — posts with up to 3 photos, likes, comments and threaded replies.
- **Accounts** — email sign-up or Google / Facebook login, real-time notifications with per-type preferences, and a paid PRO membership.
- **Admin dashboard** — sales charts, order fulfilment, catalogue, straps, auctions, users, identity checks, moderation and an activity log.
- **Owner phone alerts** — Telegram messages to the shop owner when an order is paid (total, customer, watches, shipping address), when someone submits an identity check to review, and when an auction ends with a winner. Each has a button to the admin.
- **Watch Assistant** — answers watch questions, powered locally by Ollama (Qwen3:8b by default).

## Technology

| Part | Stack |
|---|---|
| Frontend | React 19, Vite, Redux Toolkit, Tailwind CSS 4, Framer Motion, GSAP |
| Backend | Laravel 12, PHP 8.2+, REST API, Laravel Sanctum |
| Database | MySQL |
| Real-time | Pusher + Laravel Echo (private `user.{id}` and auction channels) |
| Payments | Stripe (Payment Element, webhooks, refunds) |
| Emails | Laravel Mail over SMTP, sent by the queue worker |
| Owner alerts | Telegram Bot API, sent by the queue worker |
| Streaming | MediaMTX (RTMP in from OBS, HLS out to HLS.js) |
| AI | Ollama |

## Repository structure

```
SEGMA/
├── segma_api/        Laravel API (database schema: segma_api/database/SEGMA_MCD_CREATOR.md)
├── segma_front/      React web app
├── stream_server/    MediaMTX setup for live auctions (see its README)
└── Segma_API.postman_collection.json
```

## Run locally

You need PHP 8.2+, Composer, Node.js and MySQL.

### Backend

```bash
cd segma_api
composer install
cp .env.example .env
php artisan key:generate
php artisan migrate
php artisan serve --host=127.0.0.1 --port=8000
```

Emails and other queued jobs need a worker running in a second terminal:

```bash
php artisan queue:work
```

### Frontend

```bash
cd segma_front
cp .env.example .env    # VITE_API_URL=http://localhost:8000 and your Pusher key
npm install
npm run dev
```

### Services

Fill these in `segma_api/.env` with your own credentials:

- **Stripe** — `STRIPE_SECRET`, `STRIPE_WEBHOOK_SECRET` (use test keys locally).
- **Pusher** — `PUSHER_APP_*` (and the matching `VITE_PUSHER_*` in the frontend).
- **Mail** — `MAIL_*` SMTP settings.
- **Telegram alerts** (optional, orders, identity checks, auction winners) — create a bot with @BotFather, send it one message, then set `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID` (your chat id, from `https://api.telegram.org/bot<token>/getUpdates`). Leave them empty to turn alerts off.
- **AI assistant** — install Ollama, run `ollama pull qwen3:8b`, and set `OLLAMA_BASE_URL` / `OLLAMA_MODEL` if yours differ.
- **Live streams** — see [stream_server/README.md](stream_server/README.md).

**Never commit real API keys or secrets.**

## API

Import `Segma_API.postman_collection.json` into Postman. Set `base_url`, run **Auth → Login** (the token is saved automatically) and every other request is ready to send. Admin requests need an admin account.
