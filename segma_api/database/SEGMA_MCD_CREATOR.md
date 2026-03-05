# SEGMA - Document pour MCD Creator

==================================================
# MIGRATIONS
==================================================

0001_01_01_000000_create_users_table.php
  - users (id, first_name, last_name, title, birth_date, country_region, language, email, email_verified_at, password, profile_img, remember_token, created_at, updated_at)
  - password_reset_tokens (email PK, token, created_at)
  - sessions (id PK, user_id, ip_address, user_agent, payload, last_activity)

0001_01_01_000001_create_cache_table.php
  - cache (key PK, value, expiration)
  - cache_locks (key PK, owner, expiration)

0001_01_01_000002_create_jobs_table.php
  - jobs (id, queue, payload, attempts, reserved_at, available_at, created_at)
  - job_batches (id PK, name, total_jobs, pending_jobs, failed_jobs, failed_job_ids, options, cancelled_at, created_at, finished_at)
  - failed_jobs (id, uuid, connection, queue, payload, exception, failed_at)

2025_04_27_213512_create_categories_table.php
  - categories (id, name, created_at, updated_at)

2025_04_27_213523_create_watches_table.php
  - watches (id, title, subTitle, price, review, color, made_in, warranty, stock, size, release_date, description, main_img, serial_number, gender, created_at, updated_at)

2025_04_27_213550_create_auctions_table.php
  - auctions (id, watch_id FK, current_bid, number_of_bids, hour_left, minute_left, verified, created_at, updated_at)

2025_04_27_214440_create_posts_table.php
  - posts (id, user_id FK, watch_img, title, likes, created_at, updated_at)

2025_04_27_214921_create_orders_table.php
  - orders (id, user_id FK, status, shipping_address, created_at, updated_at)

2025_04_27_215228_create_events_table.php
  - events (id, event_date, place, title, description, created_at, updated_at)

2025_04_27_215242_create_admins_table.php
  - admins (id, name, email, password, role, created_at, updated_at)

2025_04_27_220036_create_case_materials_table.php
  - case_materials (id, material, created_at, updated_at)

2025_04_27_220143_create_watch_images_table.php
  - watch_images (id, watch_id FK, image_path, created_at, updated_at)

2025_04_27_220545_create_watch_videos_table.php
  - watch_videos (id, watch_id FK, video_path, created_at, updated_at)

2025_04_27_220823_create_order_items_table.php
  - order_items (id, order_id FK, watch_id FK, quantity, price, created_at, updated_at)

2025_04_27_225502_create_technical_data_table.php
  - technical_data (id, watch_id FK, reference, case_diameter, case_thickness, water_resistance, movement, battery_life, crystal, weight, dial_color, features, created_at, updated_at)

2025_04_27_225808_create_post_comments_table.php
  - post_comments (id, user_id FK, post_id FK, comment, created_at, updated_at)

2025_04_27_225849_create_event_registrations_table.php
  - event_registrations (event_id FK, user_id FK, created_at, updated_at) PK(event_id, user_id)

2025_04_28_154301_create_category_watch_table.php
  - category_watch (category_id FK, watch_id FK, created_at, updated_at) PK(category_id, watch_id)

2025_04_28_170030_create_case_material_watch_table.php
  - case_material_watch (case_material_id FK, watch_id FK, created_at, updated_at) PK(case_material_id, watch_id)

2025_04_29_213940_create_personal_access_tokens_table.php
  - personal_access_tokens (id, tokenable_type, tokenable_id, name, token, abilities, last_used_at, expires_at, created_at, updated_at)

2025_05_03_205419_add_social_columns_to_users_table.php
  - users: + google_id, facebook_id

2025_05_12_173613_add_fields_to_case_materials_table.php
  - case_materials: + description, path

2025_05_19_194331_add_brand_to_watches_table.php
  - watches: + brand

2025_05_19_210155_update_auctions_table_for_timing.php
  - auctions: + start_at, ends_at, background_image, stream_url, stream_status ; - hour_left, minute_left

2025_05_21_170930_add_winner_to_auctions_table.php
  - auctions: + winner_id FK -> users

2025_05_24_123954_create_messages_table.php
  - messages (id, user_id FK, auction_id FK, content, created_at, updated_at)

2025_05_25_143404_create_payments_table.php
  - payments (id, user_id FK, order_id FK, stripe_id, amount, currency, status, email, billing_name, billing_address, data, created_at, updated_at)

2025_05_28_082157_add_stream_key_to_auction_table.php
  - auctions: + stream_key

2025_05_28_193109_change_status_column_type_in_orders_table.php
  - orders: status (integer -> string, default 'pending')

2025_05_28_205023_add_description_to_posts_table.php
  - posts: + description

2025_12_21_192300_add_is_pro_to_users_table.php
  - users: + is_pro (boolean, default false)


==================================================
# MODELS AVEC RELATIONS
==================================================

User (table: users)
  - hasMany Order
  - hasMany Post
  - hasMany PostComment (postcomments)
  - belongsToMany Event (event_registrations, user_id, event_id)
  - hasMany Auction (via winner_id: winner())
  - hasMany Message

Admin (table: admins)
  - (aucune relation définie)

Category (table: categories)
  - belongsToMany Watch (category_watch, category_id, watch_id)

CaseMaterial (table: case_materials)
  - belongsToMany Watch (case_material_watch, case_material_id, watch_id)

Watch (table: watches)
  - belongsToMany Category (category_watch, watch_id, category_id)
  - belongsToMany CaseMaterial (case_material_watch, watch_id, case_material_id)
  - hasMany Watch_image (watch_images)
  - hasMany Watch_video (watch_videos)
  - hasMany Auction
  - hasOne Technical_data (technical_data)
  - belongsToMany Order (order_items, watch_id, order_id)

Watch_image (table: watch_images)
  - belongsTo Watch

Watch_video (table: watch_videos)
  - belongsTo Watch

Technical_data (table: technical_data)
  - belongsTo Watch

Auction (table: auctions)
  - belongsTo Watch (watch)
  - belongsTo User (winner, winner_id)
  - hasMany Message

Post (table: posts)
  - belongsTo User
  - hasMany PostComment (comments)

PostComment (table: post_comments)
  - belongsTo User
  - belongsTo Post

Order (table: orders)
  - belongsTo User
  - belongsToMany Watch (order_items, order_id, watch_id)
  - hasOne Payment

OrderItem (table: order_items)
  - belongsTo Order
  - belongsTo Watch

Payment (table: payments)
  - belongsTo User
  - belongsTo Order

Event (table: events)
  - belongsToMany User (event_registrations, event_id, user_id)

Message (table: messages)
  - belongsTo User
  - belongsTo Auction


==================================================
# CONTROLLERS API
==================================================

AIController
  - ask (POST /ask)

AuctionController
  - index (GET /auctions)
  - top_auctions (GET /auctions/top)
  - show (GET /auctions/{id})
  - store (POST /auctions)
  - update (PUT /auctions/{id})
  - bid (POST /auctions/{id}/bid)
  - verify (POST /auctions/{id}/verify)
  - setAuctionStreamLive (POST /auctions/{id}/start)

CartController
  - verify (POST /cart/verify)

CaseMaterialController
  - index (GET /case_materials)
  - store (POST /case_materials)

CategorieController
  - index (GET /categories)
  - store (POST /categories)

MessageController
  - index (GET /auctions/{auction}/messages)
  - store (POST /messages)

OrderController
  - createOrder (POST /orders)
  - completeOrder (PUT /orders/{order}/complete)
  - getUserOrders (GET /user/orders)

PaymentController
  - createIntent (POST /payment/intent)
  - confirmPayment (POST /payment/confirm)

PostController
  - index (GET /posts)
  - store (POST /posts)
  - userPosts (GET /user/posts)
  - destroy (DELETE /posts/{post})
  - like (POST /posts/{post}/like)
  - addComment (POST /posts/{post}/comments)

UserController
  - destroy (DELETE /users/{user})

WatchController
  - index (GET /watches)
  - show (GET /watches/{id})
  - store (POST /watches)
  - update (PUT /watches/{id})
  - destroy (DELETE /watches/{id})

Auth (inclus dans api via require auth.php)
  - AuthenticatedSessionController: store (login), destroy (logout)
  - RegisteredUserController: store (register)
  - PasswordResetLinkController: store (forgot-password)
  - NewPasswordController: store (reset-password)
  - SocialAuthController: redirectToGoogle, handleGoogleCallback, redirectToFacebook, handleFacebookCallback
  - VerifyEmailController, EmailVerificationNotificationController


==================================================
# ROUTES API (routes/api.php)
==================================================

# Sans middleware auth (publiques)
GET  /user                    -> auth:sanctum -> UserResource (current user)
GET  /watches                 -> WatchController@index
GET  /watches/{id}            -> WatchController@show
POST /ask                     -> AIController@ask
POST /cart/verify             -> CartController@verify
GET  /categories              -> CategorieController@index
GET  /case_materials          -> CaseMaterialController@index
GET  /auctions                -> AuctionController@index
GET  /auctions/top            -> AuctionController@top_auctions
GET  /posts                   -> PostController@index

# Avec middleware auth:sanctum
POST /categories              -> CategorieController@store
POST /case_materials          -> CaseMaterialController@store
POST /watches                 -> WatchController@store
PUT  /watches/{id}            -> WatchController@update
DELETE /watches/{id}          -> WatchController@destroy
DELETE /users/{user}          -> UserController@destroy

POST /auctions                -> AuctionController@store (middleware: watch.not.in.auction)
POST /auctions/{id}/bid       -> AuctionController@bid
POST /auctions/{id}/verify    -> AuctionController@verify
GET  /auctions/{id}           -> AuctionController@show
POST /auctions/{id}/start     -> AuctionController@setAuctionStreamLive
PUT  /auctions/{id}           -> AuctionController@update

GET  /auctions/{auction}/messages -> MessageController@index
POST /messages                -> MessageController@store

POST /posts                   -> PostController@store
POST /posts/{post}/like       -> PostController@like
GET  /user/posts              -> PostController@userPosts
DELETE /posts/{post}          -> PostController@destroy
POST /posts/{post}/comments   -> PostController@addComment

POST /orders                  -> OrderController@createOrder
PUT  /orders/{order}/complete -> OrderController@completeOrder
GET  /user/orders             -> OrderController@getUserOrders

POST /payment/intent          -> PaymentController@createIntent
POST /payment/confirm        -> PaymentController@confirmPayment


# Routes auth (routes/auth.php - préfixe selon config)
# Préfixe /auth pour Laravel Breeze standard:
POST /auth/register          -> RegisteredUserController@store
POST /auth/login             -> AuthenticatedSessionController@store
POST /auth/logout            -> AuthenticatedSessionController@destroy
POST /auth/forgot-password   -> PasswordResetLinkController@store
POST /auth/reset-password    -> NewPasswordController@store
GET  /auth/verify-email/...  -> VerifyEmailController
POST /auth/email/verification-notification -> EmailVerificationNotificationController@store

# Social (sans préfixe /auth):
GET  /login/google           -> SocialAuthController@redirectToGoogle
GET  /login/google/callback  -> SocialAuthController@handleGoogleCallback
GET  /login/facebook         -> SocialAuthController@redirectToFacebook
GET  /login/facebook/callback -> SocialAuthController@handleFacebookCallback
