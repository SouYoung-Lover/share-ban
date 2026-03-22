# Share-Ban

### The Trusted Marketplace for Premium Subscription Keys

---

> **A mobile-first platform where users buy and sell subscription keys for services like Netflix, Spotify, Xbox Game Pass, and ChatGPT — with built-in escrow protection, seller verification, and dispute resolution.**

---

## Table of Contents

1. [Executive Summary](#1-executive-summary)
2. [The Problem](#2-the-problem)
3. [Our Solution](#3-our-solution)
4. [How It Works](#4-how-it-works)
5. [Key Features](#5-key-features)
6. [Revenue Model](#6-revenue-model)
7. [Market Opportunity](#7-market-opportunity)
8. [Trust & Safety](#8-trust--safety)
9. [Platform Architecture (Technical)](#9-platform-architecture-technical)
10. [Database Design](#10-database-design)
11. [Security Implementation](#11-security-implementation)
12. [API & Services Layer](#12-api--services-layer)
13. [Admin Dashboard](#13-admin-dashboard)
14. [Current Progress & Milestones](#14-current-progress--milestones)
15. [Competitive Advantages](#15-competitive-advantages)
16. [Future Roadmap](#16-future-roadmap)
17. [Team](#17-team)

---

## 1. Executive Summary

Share-Ban is a mobile marketplace that connects sellers of premium subscription keys (Netflix, Spotify, Xbox Game Pass, ChatGPT, etc.) with buyers looking for these services at competitive prices. The platform earns a **10% commission** on every transaction.

Every transaction is protected by a **48-hour escrow period**: the buyer's payment is held securely until they confirm the key works. If something goes wrong, a built-in dispute resolution system allows the admin team to investigate and issue a refund. Sellers must pass identity verification (KYC) before listing any keys, ensuring that only trusted individuals can sell on the platform.

Think of it as **"eBay for digital subscription keys, with built-in buyer protection like PayPal."**

---

## 2. The Problem

**For Consumers:**
- Premium subscriptions (Netflix, Spotify, ChatGPT Plus) are expensive, especially in developing markets
- There is no trusted, centralized marketplace to buy subscription keys at lower prices
- Buying from random online sellers is risky — keys may be invalid, already used, or for the wrong region

**For Sellers:**
- Millions of subscription keys go unused — bulk purchases, promotional bundles, regional deals
- No easy, trustworthy platform to resell surplus subscription keys
- Existing resale methods (forums, social media, messaging apps) offer zero buyer or seller protection

**The Trust Gap:**
- Buyers don't trust anonymous sellers online
- Sellers hesitate to list keys without guaranteed payment
- There is no neutral third party to mediate disputes

---

## 3. Our Solution

Share-Ban eliminates the trust gap by providing:

| Problem | Share-Ban Solution |
|---|---|
| Risky purchases | **48-hour escrow** — funds held until buyer verifies the key |
| Anonymous sellers | **KYC verification** — sellers verify identity with government ID + selfie |
| Invalid keys | **Dispute resolution** — admin team reviews evidence and issues refunds |
| No secure delivery | **AES-256 encryption** — keys are encrypted in transit and at rest |
| Overpriced subscriptions | **Open marketplace** — competitive pricing driven by supply and demand |
| Regional barriers | **Multi-currency support** — USD and Cambodian Riel (៛) |

**Simple analogy:** Share-Ban is like a secure "second-hand store" for digital subscriptions — except every seller shows their ID at the door, every item has a money-back guarantee, and a store manager is always available to resolve complaints.

---

## 4. How It Works

### For Buyers

```
1. BROWSE        → Explore subscriptions by category (Streaming, Gaming, AI, Music)
       ↓
2. SEARCH        → Filter by platform, region, price range, and duration
       ↓
3. ADD TO CART   → Select a listing and add it to your shopping cart
       ↓
4. CHECKOUT      → Pay securely via Stripe (credit/debit card)
       ↓
5. RECEIVE KEY   → Subscription key is instantly decrypted and revealed
       ↓
6. VERIFY        → 48-hour protection window to test the key
       ↓
7. DONE          → If it works, seller gets paid. If not, open a dispute.
```

### For Sellers

```
1. SIGN UP       → Create an account on the app
       ↓
2. VERIFY (KYC)  → Submit business info + government ID + selfie for verification
       ↓
3. GET APPROVED  → Admin reviews documents and approves your seller account
       ↓
4. LIST KEYS     → Choose a product, set your price, and upload encrypted keys
       ↓
5. SELL          → Buyers purchase your keys through the marketplace
       ↓
6. GET PAID      → After the 48-hour escrow window, funds are released to you
       ↓
7. TRACK         → Monitor sales, earnings, and inventory from your dashboard
```

### For Admins

```
1. REVIEW KYC    → Verify seller identity documents (ID front/back + selfie)
       ↓
2. RESOLVE       → Handle buyer-seller disputes with evidence review
       ↓
3. MANAGE        → Oversee users, products, transactions, and platform content
       ↓
4. MONITOR       → Track platform revenue, escrow balances, and user growth
```

---

## 5. Key Features

### Buyer Features
- **Smart Search & Browsing** — Browse by category (Streaming, Gaming, AI, Music) or search with filters (platform, region, price, duration)
- **Shopping Cart & Wishlist** — Add items to cart, save favorites for later with the cheapest price auto-displayed
- **Secure Checkout** — Stripe-powered payment processing (credit/debit cards)
- **Instant Key Delivery** — Subscription key decrypted and displayed immediately after payment
- **48-Hour Buyer Protection** — Escrow window to test the key before the seller gets paid
- **Dispute System** — Report issues (invalid key, wrong region, already used) with photo evidence
- **Order Tracking** — View all past and current orders with real-time status updates
- **Seller Ratings & Reviews** — Rate sellers after a purchase to build community trust
- **Push Notifications** — Real-time alerts for order updates, disputes, and more

### Seller Features
- **Seller Onboarding** — 3-step KYC process: business info → document upload → review & submit
- **Seller Dashboard** — Stats overview: total sales, revenue, pending orders, active listings
- **Inventory Management** — View, edit, pause, or delete listings with live key counts
- **Key Management** — Upload subscription keys (auto-encrypted), track available vs. sold keys
- **Earnings Tracking** — Monitor earnings, pending escrow, and completed payouts
- **Shop Branding** — Custom shop name and avatar for seller profile
- **Order Management** — View incoming orders, track fulfillment status

### Platform Features
- **Multi-Currency Display** — Prices shown in USD ($) or Cambodian Riel (៛) with toggle
- **Google Sign-In** — One-tap authentication via Google OAuth
- **Deep Link Support** — Direct links for password recovery and OAuth callbacks
- **Real-Time Notifications** — Powered by Supabase real-time listeners with unread badge counts
- **Responsive Dark Theme** — Modern dark UI with cyan accent color throughout

---

## 6. Revenue Model

### Primary Revenue: 10% Platform Commission

Every transaction generates revenue for Share-Ban:

```
Example Transaction:
────────────────────────────────────
  Buyer pays:           $10.00
  Seller receives:      $ 9.00  (90%)
  Share-Ban keeps:      $ 1.00  (10%)
────────────────────────────────────
```

### Revenue Scaling

| Monthly Transactions | Avg. Price | Gross Revenue | Platform Revenue (10%) |
|---|---|---|---|
| 100 | $8.00 | $800 | $80 |
| 1,000 | $8.00 | $8,000 | $800 |
| 10,000 | $8.00 | $80,000 | $8,000 |
| 100,000 | $8.00 | $800,000 | $80,000 |

Revenue scales linearly with transaction volume — no additional cost per transaction beyond payment processing fees.

### Future Revenue Streams

| Stream | Description |
|---|---|
| **Premium Seller Tiers** | Lower commission rates (e.g., 7%) for high-volume sellers who pay a monthly subscription |
| **Featured Listings** | Sellers pay to have their listings highlighted in search results and the homepage |
| **Carousel Ads** | Brands or sellers pay for banner ad placements on the app's homepage carousel |
| **Regional Expansion Fees** | Localized payment method integrations for new markets |

---

## 7. Market Opportunity

### The Subscription Economy

- The global subscription economy is valued at **$275+ billion** and continues to grow rapidly
- Consumers increasingly subscribe to multiple services (streaming, gaming, productivity, AI tools)
- The average household spends **$200+/month** on digital subscriptions
- Subscription fatigue is real — people want premium services but not at full price

### The Secondary Market Gap

- There is **no dominant marketplace** for secondary subscription keys
- Current alternatives are fragmented: forums, Discord servers, social media groups, messaging apps
- These alternatives offer **zero buyer protection**, no identity verification, and no dispute mediation
- Share-Ban fills this gap with a purpose-built, trust-first platform

### Regional Opportunity: Cambodia

- Cambodia has a rapidly growing digital economy with high mobile penetration
- Share-Ban integrates **ABA Pay** — Cambodia's most popular local payment method
- Multi-currency support (USD/Riel) addresses the country's dual-currency environment
- First-mover advantage in a market with limited competition

---

## 8. Trust & Safety

Share-Ban's core competitive advantage is **trust**. Every feature is designed to make buyers and sellers feel safe.

### 48-Hour Escrow Protection
When a buyer makes a purchase, their payment is **held in escrow for 48 hours**. The seller does not receive the funds until this window expires. If the buyer reports an issue within the 48 hours, the funds remain held until an admin resolves the dispute.

```
Payment Flow:
  Buyer Pays → Funds Held in Escrow → 48-Hour Window
                                         │
                              ┌──────────┴──────────┐
                              │                      │
                        Key Works ✓              Key Doesn't Work ✗
                              │                      │
                     Funds Released            Dispute Opened
                      to Seller                      │
                                            Admin Reviews Evidence
                                                     │
                                          ┌──────────┴──────────┐
                                          │                      │
                                    Buyer Refunded        Seller Paid
```

### KYC (Know Your Customer) Verification
Before a user can sell on Share-Ban, they must complete a 3-step verification process:
1. **Business Information** — Legal name, business type, country, phone number
2. **Document Upload** — Government-issued ID (front + back) and a selfie holding the ID
3. **Admin Review** — A human admin reviews the documents and approves or rejects (with reason)

### Encrypted Key Delivery
- Subscription keys are encrypted with **AES-256-GCM** (the same encryption standard used by banks and governments)
- Keys are encrypted on the server before storage — they are **never stored in plain text**
- Only the verified buyer of a paid order can request decryption of their purchased key

### Dispute Resolution
Buyers can file a dispute for the following reasons:
- **Invalid Key** — The key doesn't work at all
- **Wrong Region** — The key is for a different geographic region
- **Already Used** — The key has already been redeemed by someone else
- **Other** — Any other issue with the purchase

Each dispute includes a description and photo evidence. An admin reviews both sides and resolves the dispute by either refunding the buyer or releasing the payment to the seller.

### Community Ratings
After a completed transaction, buyers can rate sellers (1–5 stars) and leave a comment. Seller ratings are aggregated and publicly displayed, creating a feedback loop that rewards trustworthy sellers.

---

## 9. Platform Architecture (Technical)

### System Overview

```
┌──────────────────────────────────────────────────────────────────┐
│                        SHARE-BAN PLATFORM                        │
│                                                                  │
│  ┌─────────────────┐       ┌─────────────────┐                  │
│  │   Mobile App     │       │ Admin Dashboard  │                 │
│  │  (React Native)  │       │   (Next.js 16)   │                 │
│  │   Expo SDK 54    │       │  Tailwind CSS    │                 │
│  │   iOS + Android  │       │  Web Browser     │                 │
│  └────────┬─────────┘       └────────┬─────────┘                │
│           │                          │                           │
│           └──────────┬───────────────┘                           │
│                      │                                           │
│           ┌──────────▼──────────┐                                │
│           │     Supabase        │                                │
│           │  (Backend-as-a-     │                                │
│           │    Service)         │                                │
│           │                     │                                │
│           │  ┌───────────────┐  │         ┌──────────────────┐  │
│           │  │  PostgreSQL   │  │         │  Stripe Payments │  │
│           │  │  Database     │◄─┼────────►│  (Credit/Debit)  │  │
│           │  └───────────────┘  │         └──────────────────┘  │
│           │  ┌───────────────┐  │                                │
│           │  │  Auth Service │  │         ┌──────────────────┐  │
│           │  │  (JWT + OAuth)│  │         │    ABA Pay       │  │
│           │  └───────────────┘  │         │  (Cambodia)      │  │
│           │  ┌───────────────┐  │         └──────────────────┘  │
│           │  │ Edge Functions│  │                                │
│           │  │ (Deno Runtime)│  │         ┌──────────────────┐  │
│           │  └───────────────┘  │         │   Expo Push      │  │
│           │  ┌───────────────┐  │         │  Notifications   │  │
│           │  │ File Storage  │  │         └──────────────────┘  │
│           │  │ (Buckets)     │  │                                │
│           │  └───────────────┘  │                                │
│           │  ┌───────────────┐  │                                │
│           │  │ Real-time     │  │                                │
│           │  │ Subscriptions │  │                                │
│           │  └───────────────┘  │                                │
│           └─────────────────────┘                                │
│                                                                  │
└──────────────────────────────────────────────────────────────────┘
```

### Technology Stack

| Layer | Technology | Version | Purpose |
|---|---|---|---|
| **Mobile App** | React Native | 0.81.5 | Cross-platform iOS & Android app framework |
| **Mobile Tooling** | Expo SDK | 54 | Build tools, OTA updates, native module management |
| **Navigation** | React Navigation | 7.x | In-app screen routing with tabs and stack navigation |
| **State Management** | React Context API | — | Global state for auth, currency, and app settings |
| **Admin Dashboard** | Next.js | 16.1.6 | Server-rendered React web app for admin portal |
| **Admin UI** | Tailwind CSS + shadcn/ui | 4.x | Utility-first CSS framework with component library |
| **Backend** | Supabase | — | Auth, database, storage, edge functions, real-time |
| **Database** | PostgreSQL | 15+ | Relational database with Row Level Security (RLS) |
| **Serverless Functions** | Supabase Edge Functions | Deno | Server-side logic for encryption, payments, webhooks |
| **Payments (Global)** | Stripe | — | Credit/debit card processing, escrow management |
| **Payments (Cambodia)** | ABA Pay | — | Local Cambodian payment method integration |
| **Push Notifications** | Expo Notifications | — | Cross-platform push notification delivery |
| **Encryption** | AES-256-GCM | — | Military-grade encryption for subscription keys |
| **Auth** | Supabase Auth + Google OAuth | — | Email/password + social login with JWT tokens |
| **Scheduled Jobs** | pg_cron + Trigger.dev | — | Automated escrow release after 48 hours |

### Mobile App Navigation Structure

```
App
├── [Unauthenticated]
│   ├── Welcome Screen
│   ├── Sign In Screen (Email/Password + Google OAuth)
│   ├── Create Account Screen
│   └── Reset Password Screen
│
└── [Authenticated]
    ├── Tab Navigator (Bottom Tabs)
    │   ├── 🏠 Dashboard        — Featured products, carousel ads, category browsing
    │   ├── 🔍 Search           — Advanced search with filters
    │   ├── ❤️ Wishlist         — Saved products with cheapest price
    │   ├── 🛒 Cart             — Shopping cart with checkout
    │   └── 👤 Profile          — Settings, notifications, seller menu
    │
    ├── Buyer Screens (Stack)
    │   ├── Product Detail      — View product with listing options
    │   ├── Listing Detail      — View specific seller's listing
    │   ├── Checkout            — Payment processing via Stripe
    │   ├── Orders              — Order history with status tracking
    │   ├── Order Detail        — Single order with key reveal
    │   ├── Dispute             — File a dispute with evidence
    │   ├── Rate Transaction    — 5-star rating + comment
    │   └── Notifications       — Notification center
    │
    └── Seller Screens (Stack)
        ├── Seller Onboarding   — 3-step KYC process
        ├── Seller Dashboard    — Sales stats, quick actions
        ├── Add Listing         — Create new product listing
        ├── Seller Inventory    — Manage existing listings & keys
        ├── Seller Earnings     — Revenue tracking & withdrawals
        ├── Seller Orders       — Incoming order management
        └── Seller Product Orders — Orders for a specific product
```

---

## 10. Database Design

### Entity Relationship Overview

The database consists of **14 core tables** in PostgreSQL with Row Level Security (RLS) enforced on every table.

```
┌──────────┐       ┌──────────┐       ┌────────────────┐
│ profiles │◄──────│  orders  │──────►│subscription_keys│
│(users)   │       │          │       │  (encrypted)    │
└────┬─────┘       └────┬─────┘       └───────┬─────────┘
     │                  │                     │
     │            ┌─────▼─────┐        ┌──────▼──────┐
     │            │ disputes  │        │  listings   │
     │            └───────────┘        └──────┬──────┘
     │            ┌───────────┐               │
     │            │  reviews  │        ┌──────▼──────┐
     │            └───────────┘        │  products   │
     │                                 └─────────────┘
     │
     ├──►┌────────────┐    ┌──────────────┐
     │   │ cart_items  │    │  wishlists   │
     │   └────────────┘    └──────────────┘
     │
     ├──►┌────────────┐    ┌──────────────┐
     │   │ seller_kyc │    │ withdrawals  │
     │   └────────────┘    └──────────────┘
     │
     └──►┌────────────────┐
         │ notifications  │
         └────────────────┘

Admin Content Tables:
┌────────────────┐  ┌─────────────────────┐  ┌───────────────────┐
│ carousel_ads   │  │ discover_categories │  │ homepage_sections  │
└────────────────┘  └─────────────────────┘  └───────────────────┘
```

### Core Tables

#### `profiles` — User Accounts
| Column | Type | Description |
|---|---|---|
| id | UUID (PK) | Links to Supabase auth.users |
| email | TEXT | User email address |
| full_name | TEXT | Display name |
| role | TEXT | `buyer`, `seller`, or `admin` |
| avatar_url | TEXT | Profile picture URL |
| shop_name | VARCHAR(100) | Seller's shop branding name |
| shop_avatar_url | TEXT | Seller's shop avatar |
| preferred_currency | TEXT | `USD` or `RIEL` |
| region | TEXT | `global` or `cambodia` |
| push_token | TEXT | Expo push notification token |
| notifications_enabled | BOOLEAN | Notification preference toggle |

#### `products` — Subscription Products (Catalog)
| Column | Type | Description |
|---|---|---|
| id | UUID (PK) | Product identifier |
| name | TEXT | e.g., "Netflix Premium", "ChatGPT Plus" |
| platform | TEXT | e.g., "Netflix", "OpenAI", "Xbox" |
| category | TEXT | `vod`, `gaming`, `ai`, or `music` |
| image_url | TEXT | Product image |
| description | TEXT | Product description |
| is_active | BOOLEAN | Visibility toggle |

#### `listings` — Seller Offerings
| Column | Type | Description |
|---|---|---|
| id | UUID (PK) | Listing identifier |
| product_id | UUID (FK) | References products table |
| seller_id | UUID (FK) | References profiles table |
| price | DECIMAL(10,2) | Price in USD (must be > 0) |
| quantity | INTEGER | Available keys (auto-calculated) |
| region | TEXT | `global` or `cambodia` |
| duration | VARCHAR(20) | `1_month`, `3_months`, `6_months`, `12_months`, `lifetime` |
| is_active | BOOLEAN | Listing visible to buyers |
| deleted_at | TIMESTAMPTZ | Soft delete timestamp |

#### `subscription_keys` — Encrypted Credentials
| Column | Type | Description |
|---|---|---|
| id | UUID (PK) | Key identifier |
| listing_id | UUID (FK) | References listings table |
| encrypted_value | TEXT | AES-256-GCM encrypted key value |
| status | TEXT | `available`, `reserved`, or `sold` |
| reserved_at | TIMESTAMPTZ | When key was reserved for checkout |
| sold_at | TIMESTAMPTZ | When key was sold |
| order_id | UUID (FK) | References orders table (after purchase) |

#### `orders` — Transactions
| Column | Type | Description |
|---|---|---|
| id | UUID (PK) | Order identifier |
| buyer_id | UUID (FK) | The buyer |
| seller_id | UUID (FK) | The seller |
| listing_id | UUID (FK) | The listing purchased |
| key_id | UUID (FK) | The specific key assigned |
| amount | DECIMAL(10,2) | Transaction amount |
| payment_method | TEXT | `stripe` or `aba_pay` |
| payment_intent_id | TEXT | Stripe payment reference |
| status | TEXT | `pending`, `paid`, `completed`, `refunded`, `disputed` |
| dispute_status | TEXT | `open`, `resolved_buyer`, `resolved_seller` |
| escrow_release_at | TIMESTAMPTZ | When escrow expires (48h after payment) |

#### `disputes` — Transaction Conflicts
| Column | Type | Description |
|---|---|---|
| id | UUID (PK) | Dispute identifier |
| order_id | UUID (FK) | The disputed order |
| buyer_id / seller_id | UUID (FK) | Both parties |
| reason | TEXT | `invalid_key`, `wrong_region`, `already_used`, `other` |
| description | TEXT | Buyer's detailed explanation |
| evidence_urls | TEXT[] | Array of uploaded evidence images |
| status | TEXT | `open` or `resolved` |
| resolution | TEXT | `refund_buyer` or `release_seller` |
| admin_notes | TEXT | Admin's resolution notes |

#### `reviews` — Seller Ratings
| Column | Type | Description |
|---|---|---|
| id | UUID (PK) | Review identifier |
| order_id | UUID (FK, UNIQUE) | One review per order |
| buyer_id / seller_id | UUID (FK) | Reviewer and reviewed |
| rating | INTEGER | 1 to 5 stars |
| comment | TEXT | Written feedback |

#### `seller_kyc` — Seller Verification Records
| Column | Type | Description |
|---|---|---|
| id | UUID (PK) | KYC record identifier |
| user_id | UUID (FK) | The applicant |
| business_name | TEXT | Legal/business name |
| business_type | TEXT | `individual` or `company` |
| country | TEXT | Country of registration |
| document_type | TEXT | `national_id`, `passport`, or `business_reg` |
| document_front_url / back_url | TEXT | ID document images |
| selfie_url | TEXT | Selfie with ID |
| status | TEXT | `pending`, `approved`, or `rejected` |
| rejection_reason | TEXT | Why application was denied |

#### Additional Tables

| Table | Purpose |
|---|---|
| `cart_items` | Shopping cart (user_id + listing_id + quantity) |
| `wishlists` | Saved products with region/duration variant tracking |
| `transactions` | Financial transaction log (payment, refund, payout) |
| `notifications` | Push notification history (title, body, type, read status) |
| `withdrawals` | Seller payout requests (amount, status, bank info) |
| `carousel_ads` | Homepage banner ads managed by admin |
| `discover_categories` | Category display configuration |
| `homepage_sections` | Homepage layout configuration |

### Database Triggers & Automated Functions

| Trigger | Purpose |
|---|---|
| `handle_new_user()` | Auto-creates a profile when a user signs up (supports email + Google OAuth) |
| `update_listing_quantity()` | Auto-adjusts listing quantity when key status changes (available ↔ reserved/sold) |
| `increment_listing_on_key_insert()` | Auto-increments listing quantity when a new key is added |
| `update_updated_at_column()` | Auto-updates timestamps on all table modifications |
| `process_escrow_releases()` | Scheduled job: auto-completes orders when 48h escrow window expires |

### Row Level Security (RLS) Policies

Every table has RLS enabled. Access is controlled at the database level:

| Table | Read Access | Write Access |
|---|---|---|
| profiles | Users read own; public reads seller info | Users update own profile |
| products | Anyone reads active products | Admin only |
| listings | Anyone reads active listings | Sellers manage own; admin manages all |
| subscription_keys | Sellers read own keys; buyers read purchased | Sellers manage own |
| orders | Buyers read own; sellers read theirs | System creates; admin updates |
| disputes | Parties read own disputes | Buyers create; admin resolves |
| reviews | Public reads all reviews | Buyers create own |
| cart_items | Users read own cart | Users manage own |
| wishlists | Users read own wishlist | Users manage own |
| notifications | Users read own | Service role inserts |
| Admin content tables | Public reads active | Admin only |

### Storage Buckets

| Bucket | Contents | Access |
|---|---|---|
| `avatars` | User profile pictures, shop avatars | Public read; users upload to own folder |
| `kyc-documents` | Seller verification documents (ID photos, selfies) | Public read (admin review); users upload to own folder |
| `dispute-evidence` | Dispute proof images/screenshots | Public read (admin review); authenticated users upload |
| `ad-images` | Homepage carousel banner images | Public read; admin upload |

---

## 11. Security Implementation

### Encryption Architecture

```
Seller uploads key: "NETFLIX-ABC-123-XYZ"
            │
            ▼
┌─────────────────────────────┐
│  Edge Function: encrypt-key │
│  Algorithm: AES-256-GCM     │
│  Random 12-byte IV per key  │
│  Key stored in Supabase     │
│  Secrets (server-side only) │
└──────────────┬──────────────┘
               │
               ▼
Stored in DB: "dGhpcyBpcyBhIG....:aW52YWxpZCBiY..."
              (base64_IV : base64_encrypted_data)
               │
               │  Buyer purchases & requests key
               ▼
┌─────────────────────────────┐
│  Edge Function: decrypt-key │
│  1. Verify JWT token        │
│  2. Verify buyer owns order │
│  3. Verify order is 'paid'  │
│  4. Decrypt with AES-256    │
│  5. Return plaintext key    │
└──────────────┬──────────────┘
               │
               ▼
Buyer sees: "NETFLIX-ABC-123-XYZ"
```

### Key Reservation System (Race Condition Prevention)

When multiple buyers try to purchase the same key simultaneously:

```sql
-- Atomic key reservation with row-level locking
SELECT id INTO v_key_id
FROM subscription_keys
WHERE listing_id = p_listing_id
  AND status = 'available'
ORDER BY created_at ASC      -- FIFO: first uploaded, first sold
LIMIT 1
FOR UPDATE SKIP LOCKED;      -- Skip if another transaction is locking this row
```

- `FOR UPDATE SKIP LOCKED` ensures **no two buyers can reserve the same key**
- If a key is already being processed by another checkout, it's silently skipped
- The next available key is selected instead — zero race conditions

### Authentication Flow

```
┌──────────────────┐     ┌──────────────────┐
│  Email/Password  │     │  Google OAuth     │
│  Sign In         │     │  Sign In          │
└────────┬─────────┘     └────────┬──────────┘
         │                        │
         │    ┌───────────────────┘
         │    │  (WebBrowser redirect)
         │    │  (shareban://auth/callback)
         ▼    ▼
┌─────────────────────────────┐
│   Supabase Auth Service     │
│   - JWT token issued        │
│   - Session stored in       │
│     AsyncStorage (device)   │
│   - Auto token refresh      │
└──────────────┬──────────────┘
               │
               ▼
┌─────────────────────────────┐
│   Profile Auto-Created      │
│   - DB trigger fires        │
│   - role = 'buyer' (default)│
│   - Name/avatar from OAuth  │
│     metadata if available   │
└─────────────────────────────┘
```

### Payment Security

| Layer | Implementation |
|---|---|
| Card data handling | Stripe SDK handles card input — **no card numbers touch our servers** (PCI compliant) |
| Webhook verification | Stripe signature validation on all incoming webhook events |
| Escrow enforcement | `escrow_release_at` timestamp set on order confirmation; auto-released by scheduled job |
| Double-payment prevention | `confirm_order_payment()` checks order status is `pending` before processing |
| Key reservation rollback | If order creation fails, reserved keys are automatically released back to available |

### Row Level Security (RLS)

All database access is enforced at the PostgreSQL level — not in application code. Even if the API is bypassed, the database itself enforces access rules:

```sql
-- Example: Buyers can only read their own orders
CREATE POLICY "Buyers can view own orders"
  ON orders FOR SELECT
  USING (auth.uid() = buyer_id);

-- Example: Only sellers can manage their own listings
CREATE POLICY "Sellers manage own listings"
  ON listings FOR ALL
  USING (auth.uid() = seller_id);

-- Example: Admins have full access
CREATE POLICY "Admins can manage all"
  ON orders FOR ALL
  USING (is_admin());
```

---

## 12. API & Services Layer

### Edge Functions (Server-Side)

| Function | Trigger | Purpose |
|---|---|---|
| `encrypt-key` | Seller uploads key | AES-256-GCM encryption before database storage |
| `decrypt-key` | Buyer reveals key | Decrypt for verified order owner only |
| `create-payment-intent` | Buyer checkout | Create Stripe PaymentIntent (planned) |
| `stripe-webhook` | Stripe events | Handle payment confirmations/failures (planned) |

### Database Functions (SQL)

| Function | Security | Purpose |
|---|---|---|
| `reserve_subscription_key()` | SECURITY DEFINER | Atomically reserve a key with row-level locking |
| `release_reserved_key()` | SECURITY DEFINER | Rollback key reservation on failed orders |
| `confirm_order_payment()` | SECURITY DEFINER | Mark order as paid, set escrow window, mark key as sold |
| `create_dispute()` | SECURITY DEFINER | Create dispute within escrow window (validates buyer, prevents duplicates) |
| `process_escrow_releases()` | SECURITY DEFINER | Auto-complete orders after escrow expires (scheduled) |
| `refund_order()` | SECURITY DEFINER | Dispute resolution: refund buyer |
| `release_to_seller()` | SECURITY DEFINER | Dispute resolution: release funds to seller |
| `handle_new_user()` | SECURITY DEFINER | Auto-create profile on user registration (UPSERT) |

### Client-Side API (38 Functions)

| Category | Functions | Key Operations |
|---|---|---|
| **Products** | 6 | getProducts, searchProducts, advancedSearchProducts, getProductById, getUniquePlatforms, getPlatformsByCategory |
| **Listings** | 6 | getListingsForProduct, getListingById, getFeaturedListings, getMyListings, createListing, updateListing |
| **Keys** | 4 | getSubscriptionKeys, addSubscriptionKey, getDecryptedKey, getKeyCount |
| **Cart** | 5 | getCart, addToCart, updateCartItem, removeFromCart, clearCart |
| **Wishlist** | 4 | getWishlist, addToWishlist, removeFromWishlist, isInWishlist |
| **Orders** | 3 | getMyOrders, getSellerOrders, getOrderById |
| **Checkout** | 4 | reserveKey, createOrdersFromCart, confirmOrdersPayment, checkout (orchestrator) |
| **Disputes** | 2 | createDispute, getMyDisputes |
| **Reviews** | 3 | createReview, getSellerReviews, getSellerRating |
| **Notifications** | 7 | registerForPushNotifications, getNotifications, markNotificationRead, markAllNotificationsRead, sendLocalNotification, getNotificationsEnabled, setNotificationsEnabled |

### Checkout Flow (Technical)

```
checkout(cartItems, paymentMethod)
│
├── 1. reserveKey(listingId) × N items
│   └── Calls reserve_subscription_key() SQL function
│       └── FOR UPDATE SKIP LOCKED (prevents overselling)
│
├── 2. createOrdersFromCart(cartItems, reservedKeys, paymentMethod)
│   └── Creates 1 order per quantity unit (1 key = 1 order)
│       └── Links order to reserved key_id
│
├── 3. confirmOrdersPayment(orderIds, paymentIntentId)
│   └── Calls confirm_order_payment() SQL function for each order
│       ├── Order status: pending → paid
│       ├── Key status: reserved → sold
│       └── Sets escrow_release_at = NOW() + 48 hours
│
├── 4. clearCart()
│   └── Removes all cart items for this user
│
└── ON FAILURE at any step:
    └── releaseReservedKey(keyId) × N
        └── Key status: reserved → available (rollback)
```

---

## 13. Admin Dashboard

The admin dashboard is a web application built with **Next.js 16** and **Tailwind CSS**, designed for platform managers to oversee all operations.

### Dashboard Sections

#### Overview (Home)
- **Total Users** — Count of all registered users
- **Active Sellers** — Count of users with seller role
- **Total Revenue** — Sum of all completed transactions
- **Active Listings** — Count of live listings
- **Pending KYC** — Alert badge for seller applications awaiting review
- **Open Disputes** — Alert badge for unresolved disputes
- **Escrow Balance** — Total funds currently held in escrow
- **Platform Fee** — Calculated 10% commission earned
- **Recent Orders Table** — Latest transactions with buyer/seller details

#### KYC Review Queue
- Filter applications by status: Pending, Approved, Rejected
- View applicant details: name, email, phone, business type, country
- View uploaded documents: ID front/back + selfie (with zoom viewer)
- **Approve** — Updates user role to `seller`, sends push notification
- **Reject** — Requires rejection reason, notifies applicant

#### Dispute Resolution
- Filter disputes by status: Open, Resolved
- View full dispute context: listing, amount, buyer/seller info, reason, evidence
- **Refund Buyer** — Calls `refund_order()`, returns funds to buyer
- **Release to Seller** — Calls `release_to_seller()`, completes the order
- Add admin notes to document resolution reasoning

#### User Management
- Search users by name, email, or shop name
- Filter by role: All, Buyers, Sellers, Admins (with count badges)
- View user table: avatar, name, email, role, shop name, join date
- **Change user role** — Promote/demote users (buyer ↔ seller ↔ admin)

#### Product Catalog
- **Categories** — Create, edit, toggle visibility, reorder, delete categories
- **Products** — Create, edit, upload images, assign to category, toggle visibility, delete

#### Ads Management
- Upload carousel banner images (PNG, JPG, WebP)
- Preview images in app format (1200×1050px ratio)
- Toggle ad visibility (Active/Hidden)
- Set display order
- Delete ads

#### Transaction Monitor
- Filter by status: Pending, Paid, Completed, Disputed, Refunded
- Search by order ID, buyer/seller name, listing name
- Sort by date (ascending/descending)
- Summary stats: total count, total revenue, escrow held, refunds issued

---

## 14. Current Progress & Milestones

### Completed

| Phase | Deliverables | Status |
|---|---|---|
| **Week 1 — Core Marketplace** | Product browsing, category pages, product detail screens, basic UI theme | ✅ Complete |
| **Week 2 — Buyer Experience** | Shopping cart, wishlist, secure checkout (Stripe), order tracking, Google Sign-In, push notifications | ✅ Complete |
| **Week 3 — Seller System** | Seller onboarding (3-step KYC), seller dashboard with analytics, inventory management, key upload & encryption, listing CRUD, seller orders & earnings | ✅ Complete |
| **Admin Dashboard** | Overview stats, KYC review queue, dispute resolution, user management, product catalog, ads management, transaction monitoring | ✅ Complete |

### In Progress

| Feature | Details |
|---|---|
| **Production Payment Processing** | Stripe live mode integration and ABA Pay production API |
| **App Store Submission** | iOS App Store and Google Play Store review process |
| **Escrow Production Timing** | Switch from 2-minute dev escrow to 48-hour production escrow |

### Database Migrations Applied

Over **30 migrations** have been applied to evolve the database schema, including:
- Initial schema with all core tables, triggers, and RLS policies
- Seed data: 20 subscription products across 4 categories
- KYC document storage, dispute evidence storage, avatar storage buckets
- Notification system with push token management
- Seller withdrawal tracking
- Admin content management (carousel, categories, homepage sections)
- Multiple RLS policy refinements and security hardening
- Soft delete support for listings
- Duration and region support for listing variants
- Google OAuth profile handling fixes

---

## 15. Competitive Advantages

| Advantage | Share-Ban | Typical Competitors |
|---|---|---|
| **Escrow Protection** | ✅ 48-hour hold with automated release | ❌ Rarely offered; direct payments |
| **Seller Verification (KYC)** | ✅ Government ID + selfie required | ❌ No identity check |
| **Encrypted Key Storage** | ✅ AES-256-GCM encryption | ❌ Plain text in databases |
| **Dispute Resolution** | ✅ Admin reviews evidence, issues refund or release | ❌ No mediation available |
| **Regional Payments** | ✅ Stripe (global) + ABA Pay (Cambodia) | ❌ Usually one payment method |
| **Community Ratings** | ✅ 5-star reviews on sellers | ❌ Limited or no feedback |
| **Mobile-First Design** | ✅ Native iOS + Android app | ❌ Web-only or low-quality apps |
| **Admin Dashboard** | ✅ Full platform management portal | ❌ Manual or no admin tools |
| **Race Condition Prevention** | ✅ Row-level database locking | ❌ Overselling common |
| **Real-Time Notifications** | ✅ Push + in-app notifications | ❌ Email only |

---

## 16. Future Roadmap

### Short-Term (Next 1–3 Months)

- **Production Launch** — Go live with Stripe live payments and app store distribution
- **ABA Pay Production Integration** — Connect to ABA PayWay API for Cambodia market
- **48-Hour Escrow Switch** — Move from development mode to production 48-hour windows
- **Performance Optimization** — Image caching, query optimization, offline support

### Medium-Term (3–6 Months)

- **Web Marketplace** — Browser-based version for desktop users
- **Premium Seller Tiers** — Monthly plans with lower commission rates (7%, 5%)
- **Featured Listings** — Paid listing promotion in search and homepage
- **Analytics Dashboard for Sellers** — Advanced sales insights and trend analysis
- **Multi-Language Support** — Khmer, English, and additional languages

### Long-Term (6–12 Months)

- **Auto Key Validation** — Automated verification of subscription key validity before and after sale
- **International Expansion** — Localized payment methods for new markets (GCash, GrabPay, etc.)
- **Subscription Bundles** — Allow sellers to package multiple keys at a discount
- **Affiliate Program** — Referral commissions for users who bring new buyers/sellers
- **API for Bulk Sellers** — REST API for programmatic listing management

---

## 17. Team

> *[Add your team members, roles, and brief bios here]*

| Name | Role | Contribution |
|---|---|---|
| | Project Lead | |
| | Mobile Developer | |
| | Backend Developer | |
| | UI/UX Designer | |

---

## Appendix A: Supported Subscription Products (At Launch)

### Video on Demand (VOD)
Netflix Premium, Disney+ Premium, HBO Max, Amazon Prime Video, Hulu Premium

### Gaming
Xbox Game Pass Ultimate, PlayStation Plus Premium, Nintendo Switch Online, EA Play Pro, Steam Gift Cards

### AI & Productivity
ChatGPT Plus, GitHub Copilot, Midjourney, Adobe Creative Cloud, Microsoft 365

### Music
Spotify Premium, Apple Music, YouTube Music Premium, Tidal HiFi, Deezer Premium

---

## Appendix B: Environment & Deployment Configuration

### Environment Variables

**Mobile App**
| Variable | Purpose |
|---|---|
| `EXPO_PUBLIC_SUPABASE_URL` | Supabase project endpoint |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY` | Public API key for client |
| `EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY` | Stripe public key for payment UI |
| `EXPO_PUBLIC_ENV` | Environment flag (development/staging/production) |

**Supabase Edge Functions (Secrets)**
| Variable | Purpose |
|---|---|
| `STRIPE_SECRET_KEY` | Stripe server-side API key |
| `STRIPE_WEBHOOK_SECRET` | Webhook signature verification |
| `SHAREBAN_ENCRYPTION_KEY` | AES-256 key for subscription key encryption |
| `TRIGGER_API_KEY` | Trigger.dev API key for scheduled jobs |

**Admin Dashboard**
| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project endpoint |
| `SUPABASE_SERVICE_ROLE_KEY` | Admin-level API key (server-only) |

### Development vs. Production

| Aspect | Development | Production |
|---|---|---|
| Supabase | Development project | Production project |
| Stripe | Test keys (`pk_test_`, `sk_test_`) | Live keys (`pk_live_`, `sk_live_`) |
| ABA Pay | Mocked via Edge Function | Real ABA PayWay API |
| Escrow Window | 2 minutes (for testing) | 48 hours |
| KYC | Manual admin review | Manual admin review |
| Test Users | Seeded accounts available | Real registrations only |
| Test Cards | `4242 4242 4242 4242` | Real payment methods |
| App Distribution | EAS internal builds | App Store / Play Store |

---

*Document generated for Share-Ban — March 2026*
