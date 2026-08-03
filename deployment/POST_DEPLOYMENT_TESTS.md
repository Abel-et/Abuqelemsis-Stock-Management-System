# Post-Deployment Functional & End-to-End Test Suite

This document outlines manual and automated verification test scripts to execute immediately following production deployment.

---

## 🧪 Test Suite Execution Matrix

### Test Case 1: Initial Login & JWT Token Issuance
1. Navigate to live Vercel frontend app URL: `https://abuqelemsis-pos.vercel.app`.
2. Enter Owner username (`admin`) and password.
3. Verify successful redirect to **Executive Dashboard**.
4. Inspect browser DevTools -> **Application** -> **Local Storage** to confirm JWT token is stored.

---

### Test Case 2: Product Creation & Cloudinary Image Upload
1. Navigate to **Products** -> **Add Product**.
2. Enter Name (`Sample Coffee Beans 1kg`), SKU (`COF-001`), Barcode (`600123456789`), Category (`Beverages`), Price (`500 ETB`), Initial Stock (`10`).
3. Upload product image file.
4. Verify image preview renders instantly via Cloudinary CDN URL (`https://res.cloudinary.com/...`).
5. Click **Save Product**. Confirm product appears in Products inventory list.

---

### Test Case 3: Supplier Purchase Order & Weighted Average Cost Calculation
1. Navigate to **Suppliers** -> **Add Supplier** (`Abyssinia Supplies`, Phone `0911223344`).
2. Navigate to **Purchases** -> **New Purchase Order**.
3. Select Supplier (`Abyssinia Supplies`) and add product `COF-001` (Quantity: `10`, Unit Purchase Cost: `300 ETB`).
4. Save as Draft, then click **Approve Purchase Order**.
5. Verify product stock increases from `10` to `20`.
6. Verify Moving Average Cost updates accurately based on weighted formula:
   $$\text{New Cost} = \frac{(10 \times 0) + (10 \times 300)}{20} = 150 \text{ ETB}$$

---

### Test Case 4: POS Fast Checkout & Accounting COGS Snapshot
1. Navigate to **POS Register**.
2. Scan barcode `600123456789` or search `Sample Coffee Beans`.
3. Add `2` items to cart (Subtotal: `1,000 ETB`).
4. Select Payment Method (`Telebirr`).
5. Click **Complete Sale & Print Receipt**.
6. Verify stock for `COF-001` decreases from `20` to `18`.
7. Navigate to **Financial Reports** -> **Income Statement**:
   * **Gross Sales Revenue**: `1,000 ETB`
   * **Cost of Goods Sold (COGS)**: $2 \times 150 = 300 \text{ ETB}$
   * **Gross Profit**: $1,000 - 300 = 700 \text{ ETB}$

---

### Test Case 5: Role Security Enforcements
1. Log out as `OWNER`.
2. Log in as a Cashier user (`cashier1`).
3. Attempt to access `/settings` or `/purchases`.
4. Verify Cashier is redirected or shown permission warning ("Access Denied / Unauthorized").
5. Verify Cashier cannot access System Reset or user account editing controls.

---

### Test Case 6: System Operational Reset & Safeguard Audit
1. Log in as `OWNER`.
2. Navigate to **Settings & Users** -> **Reset System Data**.
3. Verify record inventory counts display current total products, sales, purchases, and expenses.
4. Click **Download Complete Backup**. Confirm JSON file downloads to local disk.
5. Check the agreement checkbox.
6. Type exact phrase `RESET MY ERP`.
7. Enter Owner password and click **Execute Reset**.
8. Verify system reset completes cleanly: transactional records cleared, user accounts and shop settings preserved intact.
