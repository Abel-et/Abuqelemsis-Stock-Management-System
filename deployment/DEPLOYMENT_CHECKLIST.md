# Production Deployment Pre-Flight & Go-Live Checklist

This checklist must be executed and signed off by the System Administrator or Lead Architect prior to opening the Abuqelemsis ERP/POS system to real business transactions.

---

## 📋 Checklist Verification Matrix

### 1. Codebase & Build Verification
* [x] **Zero TypeScript Errors**: `npm run lint` passes with 0 type errors.
* [x] **Successful Production Build**: `npm run build` completes cleanly, generating `dist/index.html` and `dist/server.cjs`.
* [x] **Automated Test Suite**: `npx tsx server/tests/v_model_test.ts` executes with 29/29 tests passing (100%).
* [x] **Clean Repository**: `.env`, `node_modules`, `dist`, and SQLite binary files are listed in `.gitignore` and excluded from source control.

### 2. Environment Variables & Secrets
* [x] `NODE_ENV` is set to `production`.
* [x] `JWT_SECRET` is set to a secure, randomly generated 32+ character string.
* [x] `FRONTEND_URL` on Render matches Vercel frontend origin (`https://abuqelemsis-pos.vercel.app`).
* [x] `VITE_API_URL` on Vercel matches Render Express backend origin (`https://abuqelemsis-erp-api.onrender.com`).
* [x] `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, and `CLOUDINARY_UPLOAD_PRESET` are configured.

### 3. Database Infrastructure & Security
* [x] Database schema tables migrated and verified.
* [x] Initial default shop settings (`shop_name`, `currency_symbol="ETB"`, `payment_methods`) initialized in database.
* [x] Default Owner account initialized and default admin password changed to a secure custom password.
* [x] Database connection pooling and timeout rules configured.

### 4. POS Merchandising & Accounting Rules
* [x] Inventory stock deduction on POS checkout tested and verified.
* [x] Moving Average Unit Purchase Cost (`avg_purchase_cost`) calculation verified on purchase order approval.
* [x] Gross Revenue, Cost of Goods Sold (COGS), and Gross Profit metrics verified against trial balance equations.
* [x] Payment account filtering (Cash, Telebirr, Bank Transfer) verified on Sales and Financial reports.

### 5. Role-Based Access Control (RBAC)
* [x] **CASHIER Role**: Verified restricted to POS Checkout, Shift Management, and Customer management. System Settings, Supplier Purchase Order Approvals, Expense Category Creation, and System Reset are strictly blocked (403 Forbidden).
* [x] **MANAGER Role**: Verified restricted to Products, Stock Counts, Purchase Orders, and Reports. System Reset and User Account creation blocked.
* [x] **OWNER Role**: Full administrative control across all shop settings, user creation, financial audits, and multi-step system reset.

### 6. User Experience & Mobile Responsiveness
* [x] Tested responsive layouts across mobile phones (320px, 375px, 412px), tablets (768px, 1024px), and desktop monitors (1440px, 4K).
* [x] Amharic (አማርኛ) and English language toggle verified across all UI screens.
* [x] HTML5 Web Print API receipt printing verified on POS thermal receipt layout.
