# Share-Ban Product Requirements Document (PRD)

**Version:** 1.0  
**Last Updated:** February 5, 2026  
**Status:** Development Build Planning

---

## 1. Executive Summary

### 1.1 Product Overview

Share-Ban is a third-party digital marketplace mobile application that enables users to buy and sell subscription keys for premium digital services. The platform focuses exclusively on subscription-type digital keys across four categories:

- **VOD (Video on Demand):** Netflix, Disney+, HBO Max, Amazon Prime Video
- **Gaming:** Xbox Game Pass, PlayStation Plus, Nintendo Online, EA Play
- **AI Services:** ChatGPT Plus, Claude Pro, Midjourney, Copilot Pro
- **Music:** Spotify Premium, Apple Music, YouTube Music, Tidal

### 1.2 Target Markets

| Region | Currency | Payment Methods |
|--------|----------|-----------------|
| Global | USD | Stripe (Cards, Apple Pay, Google Pay) |
| Cambodia | USD | ABA Pay, Stripe |

### 1.3 Business Model

- **Commission-based:** 10% platform fee on each transaction
- **Escrow system:** 48-hour hold before seller payout
- **Dispute resolution:** Post-sale dispute system within escrow window

---

## 2. Tech Stack

### 2.1 Frontend (Mobile App)

| Technology | Version | Purpose |
|------------|---------|---------|
| React Native | 0.81.5 | Cross-platform mobile framework |
| Expo SDK | 54 | Development and build tooling |
| React Navigation | 7.x | Navigation and routing |
| Expo Linear Gradient | - | UI gradient effects |
| @expo/vector-icons | - | Icon library (Ionicons) |
| @stripe/stripe-react-native | - | Payment processing |
| @supabase/supabase-js | 2.93.3 | Backend client |
| AsyncStorage | - | Local session persistence |
| Zustand (recommended) | - | State management for cart/wishlist |

### 2.2 Backend

| Technology | Purpose |
|------------|---------|
| Supabase | PostgreSQL database, authentication, storage, real-time subscriptions |
| Supabase Edge Functions | Serverless functions (Deno runtime) |
| Supabase Auth | User authentication with role-based access |
| Supabase Storage | KYC document and product image storage |
| Supabase Secrets | Encryption keys and API credentials |

### 2.3 Payment Processing

| Provider | Use Case | Mode |
|----------|----------|------|
| Stripe | Global payments, seller payouts | Test mode (development) |
| Stripe Connect | Marketplace seller onboarding | Express accounts |
| ABA Pay | Cambodia payments | Mocked (development), Real API (production) |

### 2.4 Background Jobs

| Technology | Purpose |
|------------|---------|
| Trigger.dev | Scheduled escrow release (48-hour delay) |

### 2.5 Admin Dashboard

| Technology | Purpose |
|------------|---------|
| Next.js 14+ | React framework with App Router |
| Supabase Client | Database and auth integration |
| Tailwind CSS | Styling |
| shadcn/ui | UI component library |
| Vercel | Deployment |

### 2.6 Development vs Production

| Aspect | Development | Production |
|--------|-------------|------------|
| Supabase Project | `share-ban-dev` | `share-ban-prod` |
| Supabase URL | Dev project URL | Prod project URL |
| Stripe Keys | `pk_test_...` / `sk_test_...` | `pk_live_...` / `sk_live_...` |
| ABA Pay | Mocked Edge Function | Real ABA PayWay API |
| Test Users | Seeded (admin/seller/buyer) | Real registrations |
| Payments | Test cards (4242...) | Real payment methods |
| KYC | Auto-approve toggle available | Real verification |
| App Distribution | EAS internal builds | App Store / Play Store |

---

## 3. User Roles & Permissions

### 3.1 Role Definitions

| Role | Description | Permissions |
|------|-------------|-------------|
| **Buyer** | Default role for new users | Browse, search, wishlist, cart, purchase, view orders, submit reviews, open disputes |
| **Seller** | Verified users who passed KYC | All buyer permissions + list products, manage listings, view earnings, receive payouts |
| **Admin** | Platform moderators | All permissions + KYC review, dispute resolution, user management, transaction monitoring |

### 3.2 Role Hierarchy

```
Admin
  └── Seller
        └── Buyer (default)
```

### 3.3 Role Storage

Stored in `profiles.role` field with values: `'buyer'` | `'seller'` | `'admin'`

---

## 4. User Flows

### 4.1 Buyer Registration & Authentication

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│   Welcome   │────▶│  Sign Up    │────▶│   Email     │────▶│  Dashboard  │
│   Screen    │     │   Screen    │     │  Confirm    │     │   (Buyer)   │
└─────────────┘     └─────────────┘     └─────────────┘     └─────────────┘
       │
       │            ┌─────────────┐
       └───────────▶│  Sign In    │─────────────────────────▶ Dashboard
                    │   Screen    │
                    └─────────────┘
```

**Steps:**
1. User opens app → Welcome Screen
2. Tap "Get Started" → Create Account Screen
3. Enter full name, email, password
4. (Optional) Sign up with Google OAuth
5. Verify email (Supabase sends confirmation)
6. Auto-login → Dashboard Screen
7. Profile created with `role: 'buyer'`

### 4.2 Buyer Purchase Flow

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│  Dashboard  │────▶│  Product    │────▶│    Cart     │────▶│  Checkout   │
│  (Browse)   │     │   Detail    │     │   Screen    │     │   Screen    │
└─────────────┘     └─────────────┘     └─────────────┘     └─────────────┘
                                                                   │
       ┌───────────────────────────────────────────────────────────┘
       ▼
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│   Payment   │────▶│   Order     │────▶│  View Key   │
│  (Stripe/   │     │ Confirmation│     │  (Reveal)   │
│   ABA)      │     │             │     │             │
└─────────────┘     └─────────────┘     └─────────────┘
```

**Steps:**
1. Browse products on Dashboard or Search
2. Tap product → Product Detail Screen
3. View seller listings with prices, ratings
4. Tap "Add to Cart" → Item added to cart
5. Navigate to Cart → Review items
6. Tap "Checkout" → Checkout Screen
7. Select payment method (Stripe or ABA Pay)
8. **Stripe:** Enter card details in-app
9. **ABA Pay:** Redirect to ABA app/website
10. Payment success → Order created
11. Key reserved, escrow timer started (48h)
12. View order in Orders Screen
13. Tap "View Key" → Decrypted key displayed

### 4.3 Buyer Dispute Flow

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│   Orders    │────▶│   Order     │────▶│  Dispute    │────▶│  Dispute    │
│   Screen    │     │   Detail    │     │   Screen    │     │  Submitted  │
└─────────────┘     └─────────────┘     └─────────────┘     └─────────────┘
                                                                   │
                                                                   ▼
                    ┌─────────────────────────────────────────────────────┐
                    │ Admin reviews → Resolve in favor of Buyer or Seller │
                    └─────────────────────────────────────────────────────┘
                                               │
                          ┌────────────────────┴────────────────────┐
                          ▼                                         ▼
                    ┌───────────┐                             ┌───────────┐
                    │  Refund   │                             │  Release  │
                    │  to Buyer │                             │ to Seller │
                    └───────────┘                             └───────────┘
```

**Steps:**
1. Buyer finds issue with key (invalid, wrong region, already used)
2. Navigate to Orders → Select order (within 48h)
3. Tap "Report Issue" → Dispute Screen
4. Select reason: `invalid_key` | `wrong_region` | `already_used` | `other`
5. Enter description, upload evidence (optional)
6. Submit → Dispute created
7. Escrow release job cancelled
8. Admin notified in dashboard
9. Admin reviews evidence
10. **Resolution A:** Refund buyer → Stripe refund processed
11. **Resolution B:** Release to seller → Payout proceeds

### 4.4 Seller Onboarding Flow

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│   Profile   │────▶│  Seller     │────▶│    KYC      │────▶│   Stripe    │
│   Screen    │     │  Onboard    │     │   Upload    │     │   Connect   │
│             │     │  (Step 1)   │     │  (Step 2)   │     │  (Step 3)   │
└─────────────┘     └─────────────┘     └─────────────┘     └─────────────┘
                                                                   │
       ┌───────────────────────────────────────────────────────────┘
       ▼
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│   Pending   │────▶│    Admin    │────▶│   Seller    │
│   Review    │     │   Approves  │     │  Dashboard  │
└─────────────┘     └─────────────┘     └─────────────┘
```

**Steps:**
1. User (buyer) navigates to Profile
2. Tap "Become a Seller" → Seller Onboarding Screen
3. **Step 1 - Business Info:**
   - Business name
   - Business type (individual/company)
   - Country
   - Phone number
4. **Step 2 - Identity Verification (KYC):**
   - Upload government ID (front)
   - Upload government ID (back)
   - Upload selfie holding ID
   - Documents stored encrypted in Supabase Storage
5. **Step 3 - Payout Setup:**
   - Redirect to Stripe Connect Express onboarding
   - User completes Stripe verification
   - Return to app with connected account ID
6. **Step 4 - Agreement:**
   - Accept seller terms
   - Acknowledge 10% commission
   - Acknowledge 48-hour escrow
7. Submit → KYC status: `pending`
8. Admin reviews in dashboard
9. **Approved:** User role updated to `seller`, access to Seller Dashboard
10. **Rejected:** User notified with reason, can resubmit

### 4.5 Seller Listing Flow

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│   Seller    │────▶│    Add      │────▶│   Upload    │────▶│  Listing    │
│  Dashboard  │     │   Listing   │     │    Keys     │     │   Active    │
└─────────────┘     └─────────────┘     └─────────────┘     └─────────────┘
```

**Steps:**
1. Seller opens Seller Dashboard
2. Tap "Add Listing" → Add Listing Screen
3. Select product from catalog (or request new product)
4. Set price per key
5. Set quantity
6. Select region (Global/Cambodia)
7. Upload keys:
   - **Single:** Enter key manually
   - **Bulk:** Upload CSV file with keys
8. Keys encrypted via Edge Function
9. Submit → Listing created
10. Listing appears in marketplace

### 4.6 Seller Order Fulfillment Flow

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│   Buyer     │────▶│    Order    │────▶│    Key      │────▶│   48-hour   │
│  Purchases  │     │   Created   │     │  Reserved   │     │   Escrow    │
└─────────────┘     └─────────────┘     └─────────────┘     └─────────────┘
                                                                   │
                                          ┌────────────────────────┘
                                          ▼
                    ┌─────────────────────────────────────────────────────┐
                    │ No Dispute                    Dispute Opened        │
                    └───────────────────┬─────────────────────────────────┘
                                        │
                          ┌─────────────┴─────────────┐
                          ▼                           ▼
                    ┌───────────┐               ┌───────────┐
                    │  Payout   │               │  Escrow   │
                    │  Released │               │  Paused   │
                    │  (90%)    │               │           │
                    └───────────┘               └───────────┘
```

**Steps:**
1. Buyer completes purchase
2. Order created with status `paid`
3. Key status changed to `reserved`
4. Trigger.dev job scheduled for 48 hours
5. Seller sees order in Seller Dashboard
6. **No dispute within 48h:**
   - Trigger.dev job fires
   - Stripe Transfer to seller (90% of amount)
   - Order status: `completed`
   - Key status: `sold`
7. **Dispute opened:**
   - Trigger.dev job cancelled
   - Awaits admin resolution

### 4.7 Admin Moderation Flow

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│   Admin     │────▶│    KYC      │────▶│  Approve/   │
│  Dashboard  │     │   Queue     │     │   Reject    │
└─────────────┘     └─────────────┘     └─────────────┘

┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│   Admin     │────▶│  Disputes   │────▶│  Refund/    │
│  Dashboard  │     │   Queue     │     │   Release   │
└─────────────┘     └─────────────┘     └─────────────┘
```

---

## 5. Frontend Architecture

### 5.1 Screen Structure

```
App.js
├── AuthContext.Provider
│   └── NavigationContainer
│       └── AppNavigator
│           ├── [Unauthenticated]
│           │   ├── WelcomeScreen
│           │   ├── SignInScreen
│           │   └── CreateAccScreen
│           │
│           └── [Authenticated]
│               ├── TabNavigator
│               │   ├── DashboardScreen (Home)
│               │   ├── SearchScreen
│               │   ├── WishlistScreen
│               │   ├── CartScreen
│               │   └── ProfileScreen
│               │
│               ├── [Buyer Screens]
│               │   ├── ProductDetailScreen
│               │   ├── CheckoutScreen
│               │   ├── OrdersScreen
│               │   ├── OrderDetailScreen
│               │   ├── DisputeScreen
│               │   └── RateTransactionScreen
│               │
│               └── [Seller Screens] (role === 'seller')
│                   ├── SellerOnboardingScreen
│                   ├── SellerDashboardScreen
│                   ├── AddListingScreen
│                   └── SellerOrdersScreen
```

### 5.2 State Management

| State | Storage | Scope |
|-------|---------|-------|
| Auth (user, session) | AuthContext + AsyncStorage | Global, persisted |
| Cart | CartContext + Supabase `cart_items` | Global, synced |
| Wishlist | Supabase `wishlists` | Per-user, synced |
| UI State | Local component state | Component |

### 5.3 Services Layer

```
src/services/
├── api.js           # Supabase queries
│   ├── products.getAll()
│   ├── products.getByCategory()
│   ├── products.search()
│   ├── listings.getByProduct()
│   ├── cart.get()
│   ├── cart.add()
│   ├── cart.remove()
│   ├── wishlist.get()
│   ├── wishlist.toggle()
│   ├── orders.getByUser()
│   ├── orders.getById()
│   └── reviews.submit()
│
├── payments.js      # Payment processing
│   ├── createStripePayment()
│   ├── createABAPayment()
│   └── handlePaymentCallback()
│
├── seller.js        # Seller operations
│   ├── submitKYC()
│   ├── getListings()
│   ├── createListing()
│   ├── uploadKeys()
│   └── getEarnings()
│
└── disputes.js      # Dispute handling
    ├── create()
    └── getByOrder()
```

### 5.4 Component Library

| Component | Purpose | Location |
|-----------|---------|----------|
| ProductCard | Display product in grid/list | `src/components/ProductCard.js` |
| ListingCard | Display seller listing with price | `src/components/ListingCard.js` |
| CartItem | Display item in cart | `src/components/CartItem.js` |
| OrderCard | Display order summary | `src/components/OrderCard.js` |
| KeyRevealModal | Show decrypted subscription key | `src/components/KeyRevealModal.js` |
| DisputeModal | Quick dispute form | `src/components/DisputeModal.js` |
| PaymentMethodSelector | Stripe/ABA selection | `src/components/PaymentMethodSelector.js` |
| KYCUploader | Document upload with preview | `src/components/KYCUploader.js` |
| RatingStars | Interactive star rating | `src/components/RatingStars.js` |

---

## 6. Backend Architecture

### 6.1 Database Schema (ERD)

```
┌─────────────────┐       ┌─────────────────┐       ┌─────────────────┐
│     profiles    │       │   seller_kyc    │       │    products     │
├─────────────────┤       ├─────────────────┤       ├─────────────────┤
│ id (PK, FK)     │──┐    │ id (PK)         │       │ id (PK)         │
│ email           │  │    │ user_id (FK)────│───────│ name            │
│ full_name       │  │    │ business_name   │       │ platform        │
│ role            │  │    │ status          │       │ category        │
│ region          │  │    │ stripe_account  │       │ image_url       │
│ created_at      │  │    │ reviewed_by(FK) │       │ is_active       │
└─────────────────┘  │    └─────────────────┘       └─────────────────┘
         │           │                                      │
         │           │    ┌─────────────────┐               │
         │           │    │    listings     │               │
         │           │    ├─────────────────┤               │
         │           └───▶│ id (PK)         │◀──────────────┘
         │                │ product_id (FK) │
         │                │ seller_id (FK)  │
         │                │ price           │
         │                │ quantity        │
         │                │ region          │
         │                └─────────────────┘
         │                        │
         │                        ▼
         │           ┌─────────────────────┐
         │           │  subscription_keys  │
         │           ├─────────────────────┤
         │           │ id (PK)             │
         │           │ listing_id (FK)     │
         │           │ encrypted_value     │
         │           │ status              │
         │           │ order_id (FK)       │
         │           └─────────────────────┘
         │                        │
         ▼                        ▼
┌─────────────────┐       ┌─────────────────┐       ┌─────────────────┐
│   cart_items    │       │     orders      │       │   transactions  │
├─────────────────┤       ├─────────────────┤       ├─────────────────┤
│ id (PK)         │       │ id (PK)         │──────▶│ id (PK)         │
│ user_id (FK)    │       │ buyer_id (FK)   │       │ order_id (FK)   │
│ listing_id (FK) │       │ seller_id (FK)  │       │ type            │
│ quantity        │       │ listing_id (FK) │       │ amount          │
└─────────────────┘       │ amount          │       │ stripe_id       │
                          │ status          │       └─────────────────┘
┌─────────────────┐       │ trigger_job_id  │
│    wishlists    │       └─────────────────┘       ┌─────────────────┐
├─────────────────┤               │                 │    disputes     │
│ id (PK)         │               │                 ├─────────────────┤
│ user_id (FK)    │               └────────────────▶│ id (PK)         │
│ product_id (FK) │                                 │ order_id (FK)   │
└─────────────────┘       ┌─────────────────┐       │ reason          │
                          │     reviews     │       │ status          │
                          ├─────────────────┤       │ resolution      │
                          │ id (PK)         │       └─────────────────┘
                          │ order_id (FK)   │
                          │ buyer_id (FK)   │
                          │ seller_id (FK)  │
                          │ rating          │
                          │ comment         │
                          └─────────────────┘
```

### 6.2 Row Level Security (RLS) Policies

```sql
-- Profiles: Users can read/update own profile, admins can read all
CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT
  USING (auth.uid() = id OR role = 'admin');

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  USING (auth.uid() = id);

-- Products: Everyone can read active products
CREATE POLICY "Anyone can view active products"
  ON products FOR SELECT
  USING (is_active = true);

-- Listings: Everyone can read active listings, sellers manage own
CREATE POLICY "Anyone can view active listings"
  ON listings FOR SELECT
  USING (is_active = true);

CREATE POLICY "Sellers can manage own listings"
  ON listings FOR ALL
  USING (auth.uid() = seller_id);

-- Cart: Users manage own cart
CREATE POLICY "Users manage own cart"
  ON cart_items FOR ALL
  USING (auth.uid() = user_id);

-- Orders: Buyers see own orders, sellers see orders for their listings
CREATE POLICY "Buyers view own orders"
  ON orders FOR SELECT
  USING (auth.uid() = buyer_id);

CREATE POLICY "Sellers view orders for their listings"
  ON orders FOR SELECT
  USING (auth.uid() = seller_id);

-- Admin override for all tables
CREATE POLICY "Admins have full access"
  ON [table] FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );
```

### 6.3 Edge Functions

| Function | Endpoint | Method | Purpose |
|----------|----------|--------|---------|
| create-payment | `/create-payment` | POST | Create Stripe PaymentIntent or ABA payment link |
| webhook-stripe | `/webhook-stripe` | POST | Handle Stripe webhook events |
| mock-aba-ui | `/mock-aba-ui` | GET | Render mock ABA payment interface (dev) |
| mock-aba-callback | `/mock-aba-callback` | POST | Process mock ABA payment result (dev) |
| encrypt-key | `/encrypt-key` | POST | AES-256 encrypt subscription key |
| decrypt-key | `/decrypt-key` | POST | Decrypt key for verified buyer |
| release-funds | `/release-funds` | POST | Transfer funds to seller (called by Trigger.dev) |
| open-dispute | `/open-dispute` | POST | Create dispute, cancel escrow job |
| resolve-dispute | `/resolve-dispute` | POST | Admin resolves dispute |

### 6.4 Edge Function Details

**`/create-payment`**

```typescript
// Input
{
  orderId: string,
  amount: number,
  currency: "USD",
  paymentMethod: "stripe" | "aba_pay",
  returnUrl: string
}

// Output (Stripe)
{
  clientSecret: string,
  paymentIntentId: string
}

// Output (ABA - Mock)
{
  paymentUrl: string,
  transactionRef: string
}
```

**`/encrypt-key`**

```typescript
// Input
{
  key: string,          // Plain text subscription key
  listingId: string
}

// Output
{
  encryptedKey: string  // AES-256 encrypted value
}
```

**`/decrypt-key`**

```typescript
// Input
{
  orderId: string       // Must be valid paid order for requesting user
}

// Output
{
  key: string           // Decrypted subscription key
}

// Error
{
  error: "Unauthorized" | "Order not found" | "Order not paid"
}
```

**`/release-funds`**

```typescript
// Input (from Trigger.dev)
{
  orderId: string,
  sellerId: string,
  amount: number
}

// Process
1. Verify no active dispute
2. Get seller's Stripe Connect account ID
3. Create Stripe Transfer (amount * 0.9)
4. Update order status to 'completed'
5. Update key status to 'sold'

// Output
{
  success: true,
  transferId: string
}
```

---

## 7. API Reference

### 7.1 Supabase Client Queries

**Products**

```javascript
// Get all products
const { data } = await supabase
  .from('products')
  .select('*')
  .eq('is_active', true);

// Get products by category
const { data } = await supabase
  .from('products')
  .select('*')
  .eq('category', 'gaming')
  .eq('is_active', true);

// Search products
const { data } = await supabase
  .from('products')
  .select('*')
  .ilike('name', `%${query}%`)
  .eq('is_active', true);
```

**Listings**

```javascript
// Get listings for a product with seller info
const { data } = await supabase
  .from('listings')
  .select(`
    *,
    seller:profiles(id, full_name),
    reviews:reviews(rating)
  `)
  .eq('product_id', productId)
  .eq('is_active', true)
  .gt('quantity', 0)
  .order('price', { ascending: true });
```

**Cart**

```javascript
// Get user's cart with listing and product details
const { data } = await supabase
  .from('cart_items')
  .select(`
    *,
    listing:listings(
      *,
      product:products(*)
    )
  `)
  .eq('user_id', userId);

// Add to cart
const { data } = await supabase
  .from('cart_items')
  .upsert({
    user_id: userId,
    listing_id: listingId,
    quantity: 1
  });
```

**Orders**

```javascript
// Get user's orders
const { data } = await supabase
  .from('orders')
  .select(`
    *,
    listing:listings(
      *,
      product:products(*)
    ),
    seller:profiles!seller_id(full_name),
    dispute:disputes(*)
  `)
  .eq('buyer_id', userId)
  .order('created_at', { ascending: false });
```

### 7.2 Stripe API Usage

**Create PaymentIntent**

```javascript
const stripe = require('stripe')(STRIPE_SECRET_KEY);

const paymentIntent = await stripe.paymentIntents.create({
  amount: Math.round(amount * 100), // cents
  currency: 'usd',
  payment_method_types: ['card'],
  metadata: {
    orderId: orderId,
    sellerId: sellerId
  },
  transfer_data: {
    destination: sellerStripeAccountId,
  },
  transfer_group: orderId,
});
```

**Create Transfer (Payout to Seller)**

```javascript
const transfer = await stripe.transfers.create({
  amount: Math.round(amount * 0.9 * 100), // 90% to seller
  currency: 'usd',
  destination: sellerStripeAccountId,
  transfer_group: orderId,
  metadata: {
    orderId: orderId
  }
});
```

**Create Refund**

```javascript
const refund = await stripe.refunds.create({
  payment_intent: paymentIntentId,
  reason: 'fraudulent', // or 'requested_by_customer'
  metadata: {
    disputeId: disputeId
  }
});
```

### 7.3 Trigger.dev API Usage

**Schedule Escrow Release**

```javascript
import { client } from "@trigger.dev/sdk";

await client.sendEvent({
  name: "escrow.release",
  payload: {
    orderId: order.id,
    sellerId: order.seller_id,
    amount: order.amount
  },
  // Schedule for 48 hours from now
  deliverAt: new Date(Date.now() + 48 * 60 * 60 * 1000)
});
```

**Cancel Escrow Job**

```javascript
await client.cancelEvent(order.trigger_job_id);
```

---

## 8. Security Considerations

### 8.1 Key Encryption

| Aspect | Implementation |
|--------|----------------|
| Algorithm | AES-256-GCM |
| Key Storage | Supabase Secrets |
| Encryption | Server-side only (Edge Function) |
| Decryption | Requires valid paid order ownership |

### 8.2 Payment Security

| Aspect | Implementation |
|--------|----------------|
| Card Handling | Stripe.js (PCI compliant) |
| Webhook Verification | Stripe signature validation |
| ABA Verification | HMAC signature (when real API) |

### 8.3 Authentication

| Aspect | Implementation |
|--------|----------------|
| Session Storage | Supabase Auth + AsyncStorage |
| Token Refresh | Automatic via Supabase client |
| Role Verification | Database check on protected actions |

### 8.4 Future Security Enhancements

- [ ] Admin 2FA via Supabase MFA
- [ ] IP allowlist for admin dashboard
- [ ] Rate limiting on Edge Functions
- [ ] Admin action audit logging

---

## 9. Testing Strategy

### 9.1 Test Accounts

| Email | Password | Role | Purpose |
|-------|----------|------|---------|
| `admin@test.shareban.dev` | `testpass123` | admin | KYC review, disputes |
| `seller@test.shareban.dev` | `testpass123` | seller | Listing management |
| `seller2@test.shareban.dev` | `testpass123` | seller | Cambodia region seller |
| `buyer@test.shareban.dev` | `testpass123` | buyer | Purchase flow |
| `buyer2@test.shareban.dev` | `testpass123` | buyer | Dispute testing |

### 9.2 Test Cards (Stripe)

| Card Number | Result |
|-------------|--------|
| 4242 4242 4242 4242 | Success |
| 4000 0000 0000 9995 | Declined |
| 4000 0000 0000 3220 | 3D Secure required |

### 9.3 Test Scenarios

| Scenario | Steps | Expected Result |
|----------|-------|-----------------|
| Complete purchase | Buyer adds to cart → Checkout → Pay | Order created, key reserved |
| View purchased key | Buyer opens order → Reveal key | Decrypted key shown |
| Open dispute | Buyer reports issue within 48h | Escrow paused, admin notified |
| Seller payout | Wait 48h, no dispute | Seller receives 90% |
| KYC approval | Admin approves seller | Seller role granted |

---

## 10. Deployment

### 10.1 Development Build

```bash
# Mobile App
npx expo start --dev-client
# or
eas build --profile development

# Supabase (local)
supabase start
supabase functions serve

# Admin Dashboard
cd admin-dashboard
npm run dev
```

### 10.2 Environment Variables

**Mobile App (`.env.development`)**
```
EXPO_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=eyJhbG...
EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...
```

**Supabase Edge Functions (Secrets)**
```
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
ENCRYPTION_KEY=your-32-byte-key
TRIGGER_API_KEY=tr_...
```

**Admin Dashboard (`.env.local`)**
```
NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
SUPABASE_SERVICE_ROLE_KEY=eyJhbG...
```

---

## 11. Milestones

| Week | Milestone | Deliverables |
|------|-----------|--------------|
| 1 | Foundation | Supabase schema, seed data, RLS, encryption functions |
| 2 | Buyer Core | Real data in Dashboard/Search, cart/wishlist persistence, Stripe checkout |
| 3 | Seller System | Seller onboarding, KYC upload, listing management |
| 4 | Escrow & Disputes | Trigger.dev integration, dispute flow, mock ABA |
| 5 | Admin Dashboard | Next.js app with KYC queue, disputes, transactions |
| 6 | Testing & Polish | End-to-end testing, bug fixes, UI refinement |

---

## 12. Appendix

### 12.1 Product Categories

| Category | Platforms |
|----------|-----------|
| VOD | Netflix, Disney+, HBO Max, Amazon Prime Video, Hulu, Apple TV+ |
| Gaming | Xbox Game Pass, PlayStation Plus, Nintendo Online, EA Play, Ubisoft+ |
| AI | ChatGPT Plus, Claude Pro, Midjourney, GitHub Copilot, Jasper |
| Music | Spotify Premium, Apple Music, YouTube Music, Tidal, Amazon Music |

### 12.2 Order Status Flow

```
pending → paid → completed
              ↘ disputed → resolved_buyer (refunded)
                        → resolved_seller (released)
```

### 12.3 Key Status Flow

```
available → reserved → sold
                    ↘ available (if dispute refunded)
```

---

## 13. Finalized Development Plan & Progress

### 13.1 Milestone Breakdown

| Week | Milestone | Deliverables | Status |
|------|-----------|--------------|--------|
| 1 | Foundation | Supabase schema, seed data, RLS, encryption functions | ✅ Complete |
| 2 | Buyer Core | Real data in Dashboard/Search, cart/wishlist persistence, Stripe checkout | ✅ Complete |
| 3 | Seller System | Seller onboarding, KYC upload, listing management | 🔜 Next |
| 4 | Escrow & Disputes | Trigger.dev integration, dispute flow, mock ABA | Planned |
| 5 | Admin Dashboard | Next.js app with KYC queue, disputes, transactions | Planned |
| 6 | Testing & Polish | End-to-end testing, bug fixes, UI refinement | Planned |

---

### 13.2 Current Progress (as of Feb 6, 2026)

#### ✅ Week 1: Foundation
- Supabase schema (PostgreSQL)
- RLS policies for all tables
- Seed data for products, users, listings
- Edge Functions for encryption/decryption
- API layer for mobile and admin

#### ✅ Week 2: Buyer Core
- **DashboardScreen:** Real product data, category sections, carousel bug fixed (memoization)
- **SearchScreen:** Advanced search with filters (category, platform, price), real-time results, filter modal
- **CartScreen:** Real cart API, quantity controls, remove/clear cart, suggested products, checkout UI
- **WishlistScreen:** Real wishlist API, add/remove, list/grid toggle, empty/loading states
- **Google Sign-In:** Integrated with Supabase Auth, working for account creation and login
- **Role System:** All new users default to `buyer`, profile auto-created via trigger

#### 🟡 Week 3: Seller System (Next)
- Seller onboarding flow (business info, KYC upload, Stripe Connect onboarding)
- Seller dashboard, listing management
- Role upgrade from buyer to seller after admin approval
- Integrate Stripe Connect for seller payouts

#### Planned Features
- Escrow & Dispute system (Trigger.dev, admin moderation)
- Admin dashboard (Next.js, KYC queue, dispute queue)
- Stripe/ABA payments, payout automation
- End-to-end testing, UI polish

---

### 13.6 Detailed Weekly Plans

#### Week 1: Foundation
- Design database schema (products, listings, profiles, cart, orders, disputes, reviews, etc.)
- Seed initial data for products, categories, and test users
- Implement Row Level Security (RLS) policies for all tables
- Create Edge Functions for key encryption/decryption
- Set up Supabase Auth triggers for profile creation
- Build API layer for mobile and admin dashboard

#### Week 2: Buyer Core
- Implement DashboardScreen with real product/category data and carousel
- Build SearchScreen with advanced filters (category, platform, price), filter modal, and real-time results
- Develop CartScreen with real cart API, quantity controls, remove/clear cart, suggested products, checkout UI
- Create WishlistScreen with real wishlist API, add/remove, list/grid toggle, empty/loading states
- Integrate Google Sign-In with Supabase Auth for account creation/login
- Ensure all new users default to `buyer` role, profile auto-created via trigger
- Polish buyer flows: registration, authentication, product discovery, cart/wishlist management, checkout UI

#### Week 3: Seller System
- Build SellerOnboardingScreen (business info, KYC upload, Stripe Connect onboarding)
- Implement KYC upload flow (ID front/back, selfie, encrypted storage)
- Develop SellerDashboardScreen for listing management, earnings, order tracking
- Add AddListingScreen for sellers to create new listings (product selection, price, quantity, region, key upload)
- Enable role upgrade from buyer to seller after admin approval
- Integrate Stripe Connect for seller payouts

#### Week 4: Escrow & Disputes
- Integrate Trigger.dev for scheduled escrow release (48-hour delay)
- Build DisputeScreen for buyers to report issues (invalid key, wrong region, already used, other)
- Implement admin moderation flow for dispute review and resolution
- Automate Stripe refunds and seller payouts based on dispute outcome
- Add escrow status tracking to orders and keys

#### Week 5: Admin Dashboard
- Develop Next.js admin dashboard with KYC queue, dispute queue, transaction monitoring
- Integrate Supabase client for database and auth access
- Build moderation tools for KYC review, dispute resolution, user management
- Add analytics and reporting features
- Polish admin UI with Tailwind CSS and shadcn/ui components

#### Week 6: Testing & Polish
- Conduct end-to-end testing of all user flows (buyer, seller, admin)
- Fix bugs and refine UI/UX across mobile and admin apps
- Finalize Stripe/ABA payment integration for production
- Prepare EAS builds for App Store/Play Store submission
- Review security (key encryption, payment, authentication)
- Complete documentation and deployment

---
