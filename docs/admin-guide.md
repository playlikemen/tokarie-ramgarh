# Ramgarh की Tokrie — Store Owner & Admin Handbook

Welcome to **Ramgarh की Tokrie** (*Ramgarh ka apna local bazaar*). This plain-language guide explains how to set up your live marketplace, manage local sellers and products, configure Ramgarh delivery PIN codes, and fulfill customer orders day to day.

---

## 1. Logging In & Setting Up Staff Accounts

1. Visit `/login?next=/admin` and sign in with the email and password created for you via:
   ```bash
   pnpm admin:create --email yourname@yourdomain.com --role super_admin
   ```
2. Inside **Admin → Users & Staff** (`/admin/users`), you can invite/promote additional team members and assign one of three built-in roles (or create custom permission sets under **Admin → Roles**):
   - **Super Admin**: Full control over store settings, staff roles, audit logs, refunds, and catalog.
   - **Admin**: Manages products, categories, inventory, orders, customers, sellers, coupons, reviews, and storefront content.
   - **Operations Manager**: Focuses on order fulfillment, packing/shipping updates, inventory restocks, and review moderation.

> **Password Resets (When Email Isn't Connected):**
> If Resend email keys aren't active yet, open a customer's profile in **Admin → Customers → [Customer]** and generate a single-use password reset link to share with them securely.

---

## 2. Launching Without Demo Data (Before Opening to Real Customers)

Every sample item created during setup is marked as demo (`is_demo`) and displays `(Demo)`. Before taking real orders:

1. **Preview demo cleanup (safe dry run):**
   ```bash
   pnpm demo:purge
   ```
2. **Apply demo cleanup:**
   ```bash
   pnpm demo:purge -- --apply
   ```
   - Unused demo products, demo sellers, demo localities, and demo testimonials are removed cleanly.
   - Any demo product already tied to test orders is automatically **archived** (hidden from shoppers while keeping order records intact).
3. **Update Policy Pages (`/admin/content`):**
   Look for the warning `[[REPLACE BEFORE LAUNCH]]` across **About Us**, **Shipping Policy**, **Returns & Refunds**, **Privacy Policy**, **Terms of Use**, and **Contact Page**, and replace each section with your real business address, GST/registration details (if applicable), support phone number, and return terms.
4. **Update Support & Banner Settings (`/admin/settings` & `/admin/banners`):**
   Set your store's real support phone number, email address, announcement bar message, free-shipping threshold, and homepage hero banners.

---

## 3. Adding Real Ramgarh Sellers & Localities

Ramgarh की Tokrie never guesses origin labels or delivery coverage automatically. Customers only see origin badges ("From …") and PIN availability for records you explicitly verify.

### Verify Delivery PIN Codes (`/admin/localities`)
1. Go to **Admin → Localities & Delivery PINs**.
2. Create localities (towns, blocks, or villages across Ramgarh district).
3. Under **Delivery Zones**, add each 6-digit PIN code you deliver to, specifying:
   - **Serviceable**: Toggle ON when ready to accept orders for this PIN.
   - **COD Allowed**: Toggle ON to allow Cash on Delivery (or OFF for prepaid-only PINs).
   - **Estimated Delivery Window**: Min and Max delivery days shown on product pages.
   - **Zone Shipping Fee**: Leave blank to use the global flat shipping rate from **Admin → Settings**, or set a custom rupee amount for remote PINs.

### Manage Sellers (`/admin/sellers` & `/admin/submissions`)
- Shoppers who submit the public **Sell With Us** form appear in **Admin → Seller Submissions** (`/admin/submissions`). Review their details and click **Approve & Create Seller** (or record notes/reject).
- Verified sellers with active status show on `/sellers` and receive **Verified Ramgarh Seller** badges on their storefronts and product cards.

---

## 4. Managing Products, Variants & Stock

### Creating a Product (`/admin/products/new`)
1. Enter the **Product Name**, clean URL slug (auto-generated), **Short Description**, and optional rich **Description Markdown** (ingredients, craft notes, storage tips).
2. Choose **Category**, **Seller**, and set **Visibility Status**:
   - `Draft` (hidden while preparing)
   - `Active` (live in storefront once at least one active variant exists)
   - `Archived` (removed from storefront search/browse cleanly)
3. **Variants & Pricing**: Add one or more pack sizes or variants (e.g., `250 g Jar`, `500 g Jar`). Enter **MRP** and **Selling Price** in rupees (`₹`), **SKU**, initial stock count, and low-stock alert threshold.
4. **Ramgarh Origin (Optional)**: Select an **Origin Locality** and optional **Origin Note** *only if* verified with the seller.
5. **Product Gallery**: Upload PNG/JPG/WEBP images (up to 5 MB each) and provide clear descriptive alt text for screen readers. Reorder images so the sharpest image sits first.

### Restocking Inventory (`/admin/inventory`)
- Stock decreases safely during checkout (`Reserved` → `Committed` when shipped).
- Never edit live stock from a customer order—always visit **Admin → Inventory** to restock, correct damage, or log adjustments. Every change writes an immutable row in the **Stock Movement Ledger** (with actor, delta, and reason).
- Low-stock and out-of-stock alerts appear automatically in the admin sidebar badge and dashboard cards.

---

## 5. Processing & Fulfilling Orders (`/admin/orders`)

Orders move strictly along verified stages so customer tracking stays trustworthy:

1. **Placed**: Order received (COD or Razorpay capture verified).
2. **Confirmed → Processing → Packed**: Verify items, pack parcel, then open **Shipping & Tracking** on `/admin/orders/[id]` to save the **Courier Name**, **Tracking Number**, optional tracking link, and **Expected Delivery Date**.
3. **Shipped → Out for Delivery → Delivered**: Every status change appends a timestamped entry to the customer's tracking timeline (`/account/orders/[id]`), triggers an in-app notification (plus email when Resend is connected), and writes an entry to **Admin → Audit Logs**.
4. **Printable Invoices**: Click **Print Invoice** on any order detail page to open a clean print layout (`/admin/orders/[id]/invoice`).
5. **CSV Export**: Use filters on `/admin/orders` and click **Export CSV** for accounting or dispatch sheets.
6. **Cancellations, Returns & Refunds**:
   - If a customer requests cancellation (before shipment) or return (after delivery), review the request in **Update Status** to approve or reject with a clear customer-facing note.
   - Cancelling releases reserved/committed stock cleanly back into inventory.
   - Razorpay refunds or offline COD refund confirmations are recorded via the **Record Refund** panel (requires `orders.refund` permission).

---

## 6. Coupons, Reviews & Daily Checks

- **Coupons (`/admin/coupons`)**: Create percentage or flat-rupee promo codes, optional max discount caps, minimum order values, category restrictions, expiry dates, and per-user or total usage caps.
- **Reviews (`/admin/reviews`)**: Reviews submitted by buyers arrive in `Pending` status so you can approve authentic feedback or reject spam before it appears on product pages or updates product ratings.
- **Settings (`/admin/settings`)**: Toggle Cash on Delivery, Razorpay online payments (once keys are configured), announcement bar text, homepage section visibility, and shipping thresholds without deploying code.
- **Audit Logs (`/admin/audit-logs`)**: Read-only log of staff role changes, order status transitions, refunds, inventory changes, and sensitive settings edits.

---

## 7. Quick Pre-Launch Checklist

- [ ] `pnpm demo:purge -- --apply` run cleanly (no stray `(Demo)` catalog rows).
- [ ] All `[[REPLACE BEFORE LAUNCH]]` policy pages updated in `/admin/content`.
- [ ] Real Ramgarh localities and serviceable PIN codes added in `/admin/localities`.
- [ ] Store phone, support email, and shipping rates reviewed in `/admin/settings`.
- [ ] Payment (`RAZORPAY_*`), email (`RESEND_API_KEY`, `EMAIL_FROM`), blob (`BLOB_READ_WRITE_TOKEN`), and `CRON_SECRET` secrets set in production environment before opening live traffic.
- [ ] At least one full end-to-end test order placed, packed, marked shipped, delivered, and verified.
