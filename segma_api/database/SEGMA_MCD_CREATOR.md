# SEGMA — Document pour MCD Creator

Schéma de la base de données MySQL de SEGMA, généré à partir de la base en production le 2026-12-09.
Il reflète l'état réel après toutes les migrations (`segma_api/database/migrations`).

Légende : **PK** clé primaire · **FK → table** clé étrangère · **UQ** unique · `?` colonne facultative (NULL autorisé).

## Entités

### admin_activity_logs

| Colonne | Type | Clé |
|---|---|---|
| id | bigint unsigned | PK |
| actor_id? | bigint unsigned | FK → users |
| action | varchar(100) |  |
| subject_type | varchar(50) |  |
| subject_id | bigint unsigned |  |
| subject_label? | varchar(255) |  |
| description | text |  |
| properties? | json |  |
| created_at? | timestamp |  |
| updated_at? | timestamp |  |

### admins

| Colonne | Type | Clé |
|---|---|---|
| id | bigint unsigned | PK |
| name | varchar(100) |  |
| email | varchar(100) | UQ |
| password | varchar(255) |  |
| role | varchar(50) |  |
| created_at? | timestamp |  |
| updated_at? | timestamp |  |

### auctions

| Colonne | Type | Clé |
|---|---|---|
| id | bigint unsigned | PK |
| watch_id | bigint unsigned | FK → watches |
| current_bid | double |  |
| number_of_bids | int |  |
| verified | tinyint(1) |  |
| created_at? | timestamp |  |
| updated_at? | timestamp |  |
| start_at? | timestamp |  |
| ends_at? | timestamp |  |
| background_image? | varchar(255) |  |
| stream_url? | varchar(255) |  |
| stream_key? | varchar(255) | UQ |
| stream_status | enum('live','scheduled','ended') |  |
| winner_id? | bigint unsigned | FK → users |
| starting_bid | decimal(12,2) |  |
| min_bid_increment | decimal(12,2) |  |

### bids

| Colonne | Type | Clé |
|---|---|---|
| id | bigint unsigned | PK |
| auction_id | bigint unsigned | FK → auctions |
| user_id | bigint unsigned | FK → users |
| amount | decimal(12,2) |  |
| previous_amount | decimal(12,2) |  |
| ip? | varchar(45) |  |
| user_agent? | varchar(255) |  |
| status | varchar(20) |  |
| cancelled_by? | bigint unsigned | FK → users |
| cancelled_at? | timestamp |  |
| cancel_reason? | varchar(500) |  |
| created_at? | timestamp |  |
| updated_at? | timestamp |  |

### brands

| Colonne | Type | Clé |
|---|---|---|
| id | bigint unsigned | PK |
| name | varchar(100) | UQ |
| created_at? | timestamp |  |
| updated_at? | timestamp |  |

### case_materials

| Colonne | Type | Clé |
|---|---|---|
| id | bigint unsigned | PK |
| material | varchar(255) |  |
| description? | text |  |
| path? | varchar(255) |  |
| created_at? | timestamp |  |
| updated_at? | timestamp |  |

### categories

| Colonne | Type | Clé |
|---|---|---|
| id | bigint unsigned | PK |
| name | varchar(255) |  |
| brand_id? | bigint unsigned | FK → brands |
| created_at? | timestamp |  |
| updated_at? | timestamp |  |

### events

| Colonne | Type | Clé |
|---|---|---|
| id | bigint unsigned | PK |
| event_date | date |  |
| place | varchar(100) |  |
| title | varchar(200) |  |
| description | text |  |
| created_at? | timestamp |  |
| updated_at? | timestamp |  |

### identity_verifications

| Colonne | Type | Clé |
|---|---|---|
| id | bigint unsigned | PK |
| user_id | bigint unsigned | FK → users |
| status | varchar(20) |  |
| legal_first_name | varchar(100) |  |
| legal_last_name | varchar(100) |  |
| date_of_birth | date |  |
| nationality | varchar(100) |  |
| phone | varchar(40) |  |
| address_line | varchar(255) |  |
| city | varchar(100) |  |
| postal_code? | varchar(20) |  |
| country | varchar(100) |  |
| document_type | varchar(20) |  |
| document_number | text |  |
| document_expiry? | date |  |
| document_front_path | varchar(255) |  |
| document_back_path? | varchar(255) |  |
| selfie_path | varchar(255) |  |
| terms_accepted_at | timestamp |  |
| submitted_ip? | varchar(45) |  |
| submitted_user_agent? | varchar(255) |  |
| reviewed_by? | bigint unsigned | FK → users |
| reviewed_at? | timestamp |  |
| rejection_reason? | varchar(500) |  |
| created_at? | timestamp |  |
| updated_at? | timestamp |  |

### messages

| Colonne | Type | Clé |
|---|---|---|
| id | bigint unsigned | PK |
| user_id | bigint unsigned | FK → users |
| auction_id | bigint unsigned | FK → auctions |
| content | text |  |
| created_at? | timestamp |  |
| updated_at? | timestamp |  |

### order_items

| Colonne | Type | Clé |
|---|---|---|
| id | bigint unsigned | PK |
| order_id | bigint unsigned | FK → orders |
| watch_id | bigint unsigned | FK → watches |
| strap_id? | bigint unsigned | FK → straps |
| quantity | int |  |
| price | decimal(10,2) |  |
| created_at? | timestamp |  |
| updated_at? | timestamp |  |

### orders

| Colonne | Type | Clé |
|---|---|---|
| id | bigint unsigned | PK |
| user_id | bigint unsigned | FK → users |
| status | varchar(255) |  |
| shipping_address | text |  |
| created_at? | timestamp |  |
| updated_at? | timestamp |  |
| fulfillment_status | varchar(32) |  |

### payments

| Colonne | Type | Clé |
|---|---|---|
| id | bigint unsigned | PK |
| user_id? | bigint unsigned | FK → users |
| stripe_id | varchar(255) | UQ |
| amount | int |  |
| currency | varchar(3) |  |
| status | varchar(255) |  |
| email | varchar(255) |  |
| billing_name? | varchar(255) |  |
| billing_address? | text |  |
| data? | json |  |
| order_id? | bigint unsigned | FK → orders |
| created_at? | timestamp |  |
| updated_at? | timestamp |  |

### post_comments

| Colonne | Type | Clé |
|---|---|---|
| id | bigint unsigned | PK |
| user_id | bigint unsigned | FK → users |
| post_id | bigint unsigned | FK → posts |
| parent_id? | bigint unsigned | FK → post_comments |
| comment | text |  |
| created_at? | timestamp |  |
| updated_at? | timestamp |  |

### posts

| Colonne | Type | Clé |
|---|---|---|
| id | bigint unsigned | PK |
| user_id | bigint unsigned | FK → users |
| watch_img | varchar(255) |  |
| watch_img_2? | varchar(255) |  |
| watch_img_3? | varchar(255) |  |
| title | varchar(200) |  |
| brand? | varchar(100) |  |
| likes | int |  |
| created_at? | timestamp |  |
| updated_at? | timestamp |  |
| description | text |  |

### segma_notifications

| Colonne | Type | Clé |
|---|---|---|
| id | bigint unsigned | PK |
| user_id | bigint unsigned | FK → users |
| type | varchar(255) |  |
| title | varchar(255) |  |
| message | text |  |
| data? | json |  |
| read_at? | timestamp |  |
| created_at? | timestamp |  |
| updated_at? | timestamp |  |

### straps

| Colonne | Type | Clé |
|---|---|---|
| id | bigint unsigned | PK |
| name | varchar(100) |  |
| description? | varchar(255) |  |
| reference? | varchar(100) |  |
| material | varchar(30) |  |
| color_name? | varchar(50) |  |
| color_hex? | varchar(7) |  |
| clasp? | varchar(30) |  |
| image? | varchar(255) |  |
| image_upper? | varchar(255) |  |
| image_lower? | varchar(255) |  |
| created_at? | timestamp |  |
| updated_at? | timestamp |  |

### technical_data

| Colonne | Type | Clé |
|---|---|---|
| id | bigint unsigned | PK |
| watch_id | bigint unsigned | FK → watches |
| reference? | varchar(255) | UQ |
| case_diameter? | varchar(100) |  |
| case_thickness? | varchar(100) |  |
| water_resistance? | varchar(100) |  |
| movement? | varchar(100) |  |
| battery_life? | varchar(100) |  |
| crystal? | varchar(100) |  |
| weight? | varchar(100) |  |
| dial_color | varchar(100) |  |
| features? | varchar(1000) |  |
| created_at? | timestamp |  |
| updated_at? | timestamp |  |

### users

| Colonne | Type | Clé |
|---|---|---|
| id | bigint unsigned | PK |
| first_name | varchar(255) |  |
| last_name? | varchar(255) |  |
| title? | enum('Mr','Mrs','Ms','Dr') |  |
| birth_date? | date |  |
| country_region? | varchar(255) |  |
| language | varchar(255) |  |
| email | varchar(255) | UQ |
| email_verified_at? | timestamp |  |
| password? | varchar(255) |  |
| profile_img | varchar(255) |  |
| is_pro | tinyint(1) |  |
| bidding_limit? | decimal(12,2) |  |
| remember_token? | varchar(100) |  |
| created_at? | timestamp |  |
| updated_at? | timestamp |  |
| google_id? | varchar(255) |  |
| facebook_id? | varchar(255) |  |
| notification_preferences? | json |  |

### watch_images

| Colonne | Type | Clé |
|---|---|---|
| id | bigint unsigned | PK |
| watch_id | bigint unsigned | FK → watches |
| image_path | varchar(255) |  |
| created_at? | timestamp |  |
| updated_at? | timestamp |  |

### watch_strap

| Colonne | Type | Clé |
|---|---|---|
| id | bigint unsigned | PK |
| watch_id | bigint unsigned | FK → watches |
| strap_id | bigint unsigned | FK → straps |
| is_default | tinyint(1) |  |
| worn_image? | varchar(255) |  |
| sort_order | smallint unsigned |  |
| created_at? | timestamp |  |
| updated_at? | timestamp |  |

Unique sur : (watch_id, strap_id)

### watch_videos

| Colonne | Type | Clé |
|---|---|---|
| id | bigint unsigned | PK |
| watch_id | bigint unsigned | FK → watches |
| video_path | varchar(255) |  |
| created_at? | timestamp |  |
| updated_at? | timestamp |  |

### watches

| Colonne | Type | Clé |
|---|---|---|
| id | bigint unsigned | PK |
| title | varchar(200) |  |
| subTitle | varchar(200) |  |
| brand? | varchar(255) |  |
| price | decimal(12,2) |  |
| retail_price? | decimal(12,2) |  |
| review? | double |  |
| color | varchar(255) |  |
| made_in | varchar(100) |  |
| warranty | varchar(100) |  |
| stock | int |  |
| condition? | varchar(20) |  |
| box_papers? | varchar(20) |  |
| size | varchar(45) |  |
| release_date | date |  |
| production_year? | smallint unsigned |  |
| movement_type? | varchar(20) |  |
| calibre? | varchar(100) |  |
| limited_edition? | varchar(50) |  |
| description | text |  |
| main_img | varchar(255) |  |
| head_img? | varchar(255) |  |
| serial_number | varchar(255) |  |
| gender | tinyint |  |
| created_at? | timestamp |  |
| updated_at? | timestamp |  |
| is_exclusive | tinyint(1) |  |
| is_new_arrival | tinyint(1) |  |
| status | varchar(20) |  |

## Tables d'association (N:N)

| Table | Relie | Colonnes en plus |
|---|---|---|
| case_material_watch | case_materials ⟷ watches | — |
| category_watch | categories ⟷ watches | — |
| event_registrations | events ⟷ users | — |
| post_likes | posts ⟷ users | — |

## Relations (1:N)

Chaque ligne se lit : *une ligne de la table de droite peut avoir plusieurs lignes de la table de gauche*.

| Table (N) | Colonne | Table (1) | Cardinalité côté N |
|---|---|---|---|
| admin_activity_logs | actor_id | users | 0,1 |
| auctions | watch_id | watches | 1,1 |
| auctions | winner_id | users | 0,1 |
| bids | auction_id | auctions | 1,1 |
| bids | cancelled_by | users | 0,1 |
| bids | user_id | users | 1,1 |
| categories | brand_id | brands | 0,1 |
| identity_verifications | reviewed_by | users | 0,1 |
| identity_verifications | user_id | users | 1,1 |
| messages | auction_id | auctions | 1,1 |
| messages | user_id | users | 1,1 |
| order_items | order_id | orders | 1,1 |
| order_items | watch_id | watches | 1,1 |
| order_items | strap_id | straps | 0,1 |
| orders | user_id | users | 1,1 |
| payments | order_id | orders | 0,1 |
| payments | user_id | users | 0,1 |
| post_comments | parent_id | post_comments | 0,1 |
| post_comments | post_id | posts | 1,1 |
| post_comments | user_id | users | 1,1 |
| posts | user_id | users | 1,1 |
| segma_notifications | user_id | users | 1,1 |
| technical_data | watch_id | watches | 1,1 |
| watch_images | watch_id | watches | 1,1 |
| watch_strap | strap_id | straps | 1,1 |
| watch_strap | watch_id | watches | 1,1 |
| watch_videos | watch_id | watches | 1,1 |

## Tables techniques de Laravel (hors MCD)

`cache`, `cache_locks`, `failed_jobs`, `job_batches`, `jobs`, `migrations`, `sessions`, `password_reset_tokens`, `personal_access_tokens` : cache, files d'attente (envoi des emails), sessions, réinitialisation de mot de passe et jetons Sanctum. Elles ne font pas partie du modèle métier.

## Pour aller plus loin

- Les routes de l'API sont documentées dans la collection Postman à la racine du dépôt : `Segma_API.postman_collection.json`.
