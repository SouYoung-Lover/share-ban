# Week 3: Seller System - Test Guide

## 📋 Overview
This guide covers comprehensive testing for the Seller System features implemented in Week 3.

---

## 🔧 Prerequisites

### Database Setup
Before testing, ensure you have test data:

#### **IMPORTANT: Add UPDATE Policy First (Required for KYC Resubmission)**
Run this SQL in Supabase SQL Editor before testing:

```sql
-- Add UPDATE policy for seller_kyc (allows resubmission after rejection)
CREATE POLICY "Users can update own KYC"
ON seller_kyc
FOR UPDATE
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);
```

#### Test Data Setup:

```sql
-- Create test user accounts (if needed)
-- Sign up through the app or restore test accounts

-- Check user role
SELECT id, email, role FROM profiles WHERE email = 'your-test-email@example.com';

-- Upgrade a user to seller (AFTER KYC approval testing)
UPDATE profiles 
SET role = 'seller' 
WHERE email = 'your-test-email@example.com';

-- Check KYC status
SELECT * FROM seller_kyc WHERE user_id = 'your-user-id';

-- Approve KYC (for admin testing)
UPDATE seller_kyc 
SET status = 'approved', 
    approved_at = NOW() 
WHERE user_id = 'your-user-id';

-- Reset KYC for retesting
DELETE FROM seller_kyc WHERE user_id = 'your-user-id';
UPDATE profiles SET role = 'buyer' WHERE id = 'your-user-id';
```

---

## 🧪 Test Scenarios

### **Test 1: Become a Seller (Buyer View)**

#### Prerequisites:
- Logged in as a buyer (role = 'buyer')
- No existing KYC application

#### Steps:
1. Navigate to **Profile** tab (bottom navigation)
2. Scroll down to **"BECOME A SELLER"** section
3. Verify promo card displays:
   - 🚀 Rocket icon in white circle
   - "Start Selling Today" title
   - Description text
   - "Become a Seller" button (cyan background)
4. Tap **"Become a Seller"** button
5. Verify SellerOnboardingScreen opens

**Expected Results:**
- Promo card visible and attractive
- Button responds to tap
- Navigates to onboarding screen

---

### **Test 2: Seller Onboarding - Step 1 (Business Info)**

#### Steps:
1. On SellerOnboardingScreen, verify:
   - Header: "Become a Seller" with back button
   - Step indicator shows 3 steps (Business Info → Verification → Review)
   - Step 1 is highlighted in cyan
2. Fill out Business Information:
   - **Business Name:** "Test Seller Store"
   - **Business Type:** Select "Individual" (tap radio button)
   - **Country:** "United States"
   - **Phone:** "+1 234-567-8900"
3. Tap **"Continue"** button

**Expected Results:**
- All fields accept input
- Radio buttons toggle correctly
- Validation prevents empty fields
- Moves to Step 2 when valid

#### Edge Cases:
- Try continuing with empty fields → Alert: "Please enter..."
- Switch between Individual/Company → Selection updates
- Long business names → Accepts and displays correctly

---

### **Test 3: Seller Onboarding - Step 2 (Verification)**

#### Steps:
1. On Step 2, verify:
   - Step 2 highlighted in indicator
   - Document type selection (National ID / Passport)
   - Three upload boxes visible
2. Select **"National ID"** as document type
3. Upload documents:
   - **Front of Document:** Tap upload box → Select image
   - **Back of Document:** Tap upload box → Select image
   - **Selfie with Document:** Tap upload box → Select image
4. Verify each uploaded image displays in box
5. Tap **"Continue"** button

**Expected Results:**
- Image picker opens for each box
- Selected images display as preview
- Can't continue without all 3 uploads
- Successfully moves to Step 3

#### Edge Cases:
- Try continuing without uploads → Alert: "Please upload..."
- Switch document type after uploading → Selection updates
- Large images → Accepted and displayed
- Cancel image picker → Returns without error

---

### **Test 4: Seller Onboarding - Step 3 (Review & Submit)**

#### Steps:
1. On Step 3 (Review), verify all information displayed:
   - Business Name: "Test Seller Store"
   - Business Type: "Individual"
   - Country: "United States"
   - Phone: "+1 234-567-8900"
   - Document Type: "National ID"
   - Documents: "✓ All uploaded"
2. Review terms box (cyan border):
   - 10% platform commission
   - 48-hour escrow period
   - Terms of Service agreement
3. Tap **"Submit Application"** button
4. Verify loading indicator appears
5. Wait for success alert: "Application Submitted!"
6. Tap **"OK"** on alert

**Expected Results:**
- All data correctly summarized
- Terms clearly visible
- Submit button shows loading state
- Success alert appears
- Returns to Profile screen after OK

---

### **Test 5: KYC Pending State**

#### Steps:
1. After submitting, try to access seller features again:
   - Go to Profile → "Become a Seller"
2. Verify **"Application Pending"** screen shows:
   - ⏰ Orange clock icon
   - "Application Pending" title
   - Message about 1-2 business days review
   - "Go Back" button
3. Tap "Go Back"

**Expected Results:**
- Can't submit duplicate application
- Status screen displays correctly
- User informed of timeline
- Returns to Profile when dismissed

---

### **Test 6: KYC Rejection & Resubmission**

#### Database Setup:
```sql
-- Manually reject the application
UPDATE seller_kyc 
SET status = 'rejected',
    rejection_reason = 'Documents are not clear. Please upload higher quality images.'
WHERE user_id = 'your-user-id';
```

#### Steps:
1. Go to Profile → "Become a Seller"
2. Verify onboarding opens with rejection banner:
   - Red warning icon
   - "Previous Application Rejected" title
   - Rejection reason displayed
3. Form should be pre-filled with previous data
4. Update documents or fix issue
5. Submit again

**Expected Results:**
- Rejection message clearly visible
- Can edit and resubmit
- Previous data pre-populated
- New submission updates existing KYC record

---

### **Test 7: KYC Approval & Role Upgrade**

#### Database Setup:
```sql
-- Approve the KYC application
UPDATE seller_kyc 
SET status = 'approved',
    approved_at = NOW()
WHERE user_id = 'your-user-id';

-- Upgrade user to seller
UPDATE profiles 
SET role = 'seller'
WHERE id = 'your-user-id';
```

#### Steps:
1. Kill and restart the app (to refresh auth context)
2. Go to Profile → "Become a Seller"
3. Verify **"Application Approved"** screen:
   - ✓ Green checkmark icon
   - "You're a Seller!" title
   - Success message
   - "Go to Seller Dashboard" button (green)
4. Tap "Go to Seller Dashboard"

**Expected Results:**
- Approved status displays
- Can access seller features
- Navigates to SellerDashboard

---

### **Test 8: Profile Screen - Seller View**

#### Prerequisites:
- Logged in as seller (role = 'seller')

#### Steps:
1. Navigate to Profile tab
2. Scroll down to "SELLING" section
3. Verify seller menu items:
   - 🏪 Seller Dashboard
   - 📦 My Inventory
   - ➕ Add Listing
4. Tap each menu item and verify navigation

**Expected Results:**
- "BECOME A SELLER" section is replaced with "SELLING"
- All three menu items visible
- Each navigates to correct screen
- Back button returns to Profile

---

### **Test 9: Seller Dashboard**

#### Steps:
1. From Profile → Tap "Seller Dashboard"
2. Verify header section:
   - Gradient background (dark → cyan)
   - "Seller Dashboard" title
   - Business name displayed
   - Settings icon (top right)
3. Verify stats cards show:
   - Total Revenue: $0.00
   - Orders: 0
   - Keys Sold: 0
4. Verify Quick Actions grid (4 buttons):
   - Add Listing (cyan icon)
   - Inventory (green icon)
   - Orders (yellow icon)
   - Earnings (purple icon)
5. Verify Performance section:
   - Rating: N/A
   - Completion: 0%
   - Avg. Delivery: < 1h
6. Verify Recent Orders section:
   - "No orders yet" empty state
7. Verify Your Listings section:
   - "No listings yet" empty state
   - "Create Your First Listing" button
8. Tap quick action buttons and verify navigation
9. Pull down to refresh

**Expected Results:**
- Dashboard displays all sections
- Stats show zero/empty state initially
- All buttons functional
- Pull-to-refresh works
- Navigation to other screens works

---

### **Test 10: Add Listing Screen - Product Selection**

#### Steps:
1. From Dashboard → Tap "Add Listing" quick action
2. Verify screen header:
   - Close icon (X) on left
   - "Add Listing" title
3. Tap **"Select a product"** dropdown
4. Verify modal opens with product list:
   - Modal slides up from bottom
   - Product images visible
   - Product names and categories shown
5. Search through list and tap a product (e.g., "Spotify Premium")
6. Verify modal closes and product displays in selector:
   - Product image thumbnail
   - Product name
   - Category name

**Expected Results:**
- Product picker modal smooth
- All products load from database
- Selection updates in main screen
- Can change selection multiple times

---

### **Test 11: Add Listing Screen - Full Form**

#### Steps:
1. With product selected, fill out form:
   - **Price:** Enter "9.99"
   - **Region:** Tap dropdown → Select "United States 🇺🇸"
   - **Duration:** Tap dropdown → Select "12 Months"
   - **Keys:** Enter multiple keys (one per line):
     ```
     SPOT-1234-ABCD-5678
     SPOT-2345-BCDE-6789
     SPOT-3456-CDEF-7890
     ```
   - **Description:** "Premium subscription keys. Instant delivery."
2. Verify **Pricing Summary** card appears:
   - Your Price: $9.99
   - Platform Fee (10%): -$1.00
   - You Earn: $8.99
3. Verify key counter shows "3 keys"
4. Tap **"Create Listing"** button

**Expected Results:**
- All pickers open and work smoothly
- Price summary calculates correctly (90% of price)
- Key counter updates in real-time
- Loading indicator during submission
- Success alert: "Listing created with 3 subscription keys"
- Returns to previous screen

#### Edge Cases:
- Empty price → Alert: "Please enter a valid price"
- Price = 0 → Alert validation
- No keys entered → Alert: "Please add at least one subscription key"
- Keys separated by commas → Parses correctly
- Mix of newlines and commas → Parses all keys

---

### **Test 12: Seller Inventory Screen - View Listings**

#### Prerequisites:
- At least one listing created

#### Steps:
1. Navigate to Dashboard → "Inventory" or Profile → "My Inventory"
2. Verify header:
   - Back button
   - "My Inventory" title
   - Add button (+ icon)
3. Verify search bar and filter tabs:
   - Search placeholder visible
   - Tabs: All | Active | Inactive
   - Default: "All" selected
4. Verify listing card displays:
   - Product image (60x60)
   - Product name
   - Region + Duration (e.g., "US • 12 months")
   - Price in cyan
   - Status badge (Active/Inactive)
   - "3 keys available" stat
   - "0 sold" stat
5. Verify 4 action buttons on card:
   - ✏️ Edit (cyan)
   - 🔑 Keys (purple)
   - ⏸️ Pause (yellow) or ▶️ Activate (green)
   - 🗑️ Delete (red)

**Expected Results:**
- All listings display correctly
- Stats accurate (available keys, sold count)
- Status badge color-coded
- All UI elements properly styled

---

### **Test 13: Inventory - Edit Price**

#### Steps:
1. On an active listing card, tap **"Edit"** button
2. Verify edit modal opens:
   - Product name displayed
   - Current price shown in input
   - Input field focused
3. Change price to "12.99"
4. Tap **"Save Changes"** button
5. Verify loading indicator
6. Modal closes and listing updates

**Expected Results:**
- Modal animates smoothly
- Price input accepts decimal values
- Save button shows loading state
- Price updates in listing card
- No page refresh needed

---

### **Test 14: Inventory - View Keys**

#### Steps:
1. On a listing card, tap **"Keys"** button
2. Verify keys modal opens:
   - Title: "Keys - [Product Name]"
   - Header shows: "3 available / 3 total"
   - List of all keys displayed
3. Verify each key shows:
   - Status indicator: 🟢 Available or 🔴 Sold
   - Date added
   - Encrypted key preview (truncated)
4. For sold keys, verify key is masked (••••-••••-••••)
5. Close modal

**Expected Results:**
- All keys listed with correct status
- Available keys show encrypted preview
- Sold keys properly masked
- Count accurate in header

---

### **Test 15: Inventory - Toggle Active/Inactive**

#### Steps:
1. On an **Active** listing, tap **"Pause"** button
2. Verify listing immediately updates:
   - Status badge changes: Red "Inactive"
   - Button changes: ▶️ "Activate" (green)
3. Tap **"Activate"** button
4. Verify listing returns to active state:
   - Status badge: Green "Active"
   - Button changes: ⏸️ "Pause" (yellow)

**Expected Results:**
- Toggle happens instantly (no page reload)
- Status badge and button update together
- Listing remains visible (not filtered out)
- Database updated (verify by refreshing)

---

### **Test 16: Inventory - Delete Listing**

#### Steps:
1. On a listing card, tap **"Delete"** button
2. Verify confirmation alert:
   - Title: "Delete Listing"
   - Message: "Are you sure you want to delete..."
   - Two buttons: "Cancel" | "Delete" (red)
3. Tap **"Cancel"** → Nothing happens
4. Tap **"Delete"** again
5. Tap **"Delete"** (red button)
6. Verify listing disappears from list

**Expected Results:**
- Confirmation prevents accidental deletion
- Cancel dismisses alert
- Delete removes from UI immediately
- Soft delete in database (verify `deleted_at IS NOT NULL`)

---

### **Test 17: Inventory - Search & Filter**

#### Prerequisites:
- Multiple listings with different names and statuses

#### Steps:
1. In search bar, type partial product name (e.g., "Spotify")
2. Verify only matching listings display
3. Clear search
4. Tap **"Active"** filter tab
5. Verify only active listings show
6. Tap **"Inactive"** filter tab
7. Verify only inactive listings show
8. Tap **"All"** tab
9. Verify all listings return

**Expected Results:**
- Search filters in real-time
- Filter tabs work correctly
- Tab styling updates (blue = active)
- No listings = empty state shown

---

### **Test 18: Empty States**

#### Test Empty Inventory:
1. Delete all listings
2. Navigate to Inventory
3. Verify empty state:
   - 📦 Large box icon
   - "No listings found" title
   - "Create your first listing to start selling" subtitle
   - "Create Listing" button (cyan)
4. Tap button → Navigates to AddListing

#### Test Empty Dashboard Orders:
1. Go to Seller Dashboard
2. Verify Recent Orders section shows:
   - 📄 Receipt icon
   - "No orders yet" text

#### Test Empty Keys:
1. Create listing without keys
2. Tap "Keys" button
3. Verify empty state:
   - 🔑 Key icon
   - "No keys found"
   - "Add Keys" button

**Expected Results:**
- All empty states user-friendly
- Clear call-to-action buttons
- Icons appropriate for context

---

### **Test 19: Pull-to-Refresh**

#### Steps:
1. On Seller Dashboard:
   - Pull down from top
   - Verify refresh indicator appears
   - Data reloads
2. On Inventory Screen:
   - Pull down from listing list
   - Verify refresh works
3. Make changes in database (add order, change stats)
4. Refresh and verify updates appear

**Expected Results:**
- Refresh indicator smooth
- Data fetches from API
- UI updates after refresh
- No crashes or errors

---

### **Test 20: Navigation Flow**

#### Complete Flow Test:
1. Profile → Become a Seller → KYC submission → Back to Profile
2. Profile → Seller Dashboard
3. Dashboard → Add Listing → Create listing → Back to Dashboard
4. Dashboard → Inventory
5. Inventory → Edit listing → Save → Close
6. Inventory → Keys → View → Close
7. Inventory → Back → Dashboard
8. Dashboard → Settings icon → Profile
9. Profile → Back to Dashboard tab

**Expected Results:**
- All navigation smooth
- Back buttons work correctly
- State preserved when returning
- No navigation loops or stuck screens

---

## 🐛 Edge Cases & Error Scenarios

### **Error 1: API Failures**

#### Simulate by:
- Turning off WiFi/data
- Using invalid Supabase URL

#### Test:
1. Try to submit KYC → Error alert should appear
2. Try to create listing → User-friendly error
3. Try to load dashboard → Error state or loading failure

**Expected:** Graceful error handling, informative messages

---

### **Error 2: Invalid Form Data**

#### Test:
- Negative price → Validation prevents
- Text in price field → Only numbers allowed
- SQL injection in business name → Sanitized
- XSS in description → Escaped

**Expected:** All inputs validated, no crashes

---

### **Error 3: Permission Issues**

#### Test:
- Try to edit another seller's listing (via database ID manipulation)
- Expected: Ownership verification should fail

---

### **Error 4: Concurrent Actions**

#### Test:
- Tap "Create Listing" button rapidly multiple times
- Expected: Button disabled during submission, only one listing created

---

## ✅ Regression Testing

### Check Week 1 & 2 Features Still Work:
- ✅ Sign In / Create Account
- ✅ Google OAuth
- ✅ Dashboard browsing
- ✅ Search functionality
- ✅ Product detail pages
- ✅ Wishlist add/remove
- ✅ Cart operations
- ✅ Profile settings

---

## 📊 Performance Testing

### Test with Large Datasets:
1. Create 50+ listings
2. Verify inventory scroll performance
3. Check search responsiveness
4. Ensure dashboard loads fast

### Test Image Handling:
1. Upload very large images (>5MB)
2. Upload unusual formats
3. Verify compression/resizing if implemented

---

## 🎯 Acceptance Criteria

### ✅ Checklist for Sign-Off:

- [ ] Buyer can initiate seller onboarding
- [ ] Multi-step KYC form works completely
- [ ] All 3 document uploads functional
- [ ] KYC status states handled (pending/approved/rejected)
- [ ] Seller dashboard displays correctly
- [ ] Stats show accurate data (even if zero)
- [ ] Can create listing with product, price, keys
- [ ] Keys are parsed correctly (newline/comma separated)
- [ ] Inventory displays all listings
- [ ] Can edit listing price
- [ ] Can view listing keys
- [ ] Can toggle listing active/inactive
- [ ] Can delete listing with confirmation
- [ ] Search and filter work correctly
- [ ] All empty states user-friendly
- [ ] Pull-to-refresh works everywhere
- [ ] Navigation flows smoothly
- [ ] No crashes or console errors
- [ ] Responsive on different screen sizes
- [ ] Profile dynamically shows buyer vs seller content

---

## 🔒 Security Checklist

- [ ] KYC data stored securely
- [ ] Document uploads use proper permissions
- [ ] Can't access other sellers' data
- [ ] Can't bypass approval process
- [ ] SQL injection prevented
- [ ] XSS prevented in all text inputs
- [ ] API endpoints require authentication
- [ ] RLS policies enforced

---

## 📝 Test Results Template

```
Tester: _______________
Date: _______________
App Version: 1.0.0
Device: _______________
OS: _______________

Test Results:
- Test 1: Become a Seller       [ PASS / FAIL ] - Notes: _______
- Test 2: Onboarding Step 1     [ PASS / FAIL ] - Notes: _______
- Test 3: Onboarding Step 2     [ PASS / FAIL ] - Notes: _______
- Test 4: Onboarding Step 3     [ PASS / FAIL ] - Notes: _______
- Test 5: KYC Pending           [ PASS / FAIL ] - Notes: _______
- Test 6: KYC Rejection         [ PASS / FAIL ] - Notes: _______
- Test 7: KYC Approval          [ PASS / FAIL ] - Notes: _______
- Test 8: Seller Profile Menu   [ PASS / FAIL ] - Notes: _______
- Test 9: Seller Dashboard      [ PASS / FAIL ] - Notes: _______
- Test 10: Product Selection    [ PASS / FAIL ] - Notes: _______
- Test 11: Add Listing Form     [ PASS / FAIL ] - Notes: _______
- Test 12: View Inventory       [ PASS / FAIL ] - Notes: _______
- Test 13: Edit Price           [ PASS / FAIL ] - Notes: _______
- Test 14: View Keys            [ PASS / FAIL ] - Notes: _______
- Test 15: Toggle Active        [ PASS / FAIL ] - Notes: _______
- Test 16: Delete Listing       [ PASS / FAIL ] - Notes: _______
- Test 17: Search & Filter      [ PASS / FAIL ] - Notes: _______
- Test 18: Empty States         [ PASS / FAIL ] - Notes: _______
- Test 19: Pull-to-Refresh      [ PASS / FAIL ] - Notes: _______
- Test 20: Navigation Flow      [ PASS / FAIL ] - Notes: _______

Overall Status: [ PASS / FAIL ]
Bugs Found: _______________
Sign-Off: _______________
```

---

## 🚀 Next Steps After Testing

1. **Document all bugs** found during testing
2. **Prioritize** critical vs. minor issues
3. **Fix** blocking issues before proceeding
4. **Retest** after fixes
5. **Get approval** for Week 3 completion
6. **Proceed to Week 4:** Advanced Buyer Features (Checkout, Payments, Order Management)

---

## 📞 Support

If you encounter issues during testing:
1. Check console logs for errors
2. Verify database connection
3. Confirm Supabase RLS policies
4. Check API function implementations
5. Review if required packages installed (`expo-image-picker`)

---

**Happy Testing! 🎉**
