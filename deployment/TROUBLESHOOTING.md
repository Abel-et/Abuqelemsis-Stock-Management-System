# Comprehensive Troubleshooting Guide

This guide details common runtime issues, error codes, diagnostic techniques, and step-by-step resolutions for the Abuqelemsis ERP/POS system.

---

## 🛠️ Diagnostics Decision Matrix

| Symptoms / Error Message | Root Cause | Step-by-Step Resolution |
| :--- | :--- | :--- |
| **`Access to fetch at '...' from origin '...' has been blocked by CORS policy`** | `FRONTEND_URL` on Express backend does not match deployed Vercel domain exactly. | 1. Open Render Dashboard -> **Environment Variables**.<br>2. Set `FRONTEND_URL` to exact URL (e.g. `https://abuqelemsis-pos.vercel.app`) without trailing slash.<br>3. Restart Render service. |
| **`401 Unauthorized / Invalid Token` on API requests** | Client JWT token expired, tampered with, or `JWT_SECRET` changed on backend. | 1. Log out from top navbar.<br>2. Clear browser LocalStorage (`localStorage.clear()`).<br>3. Log in again as `OWNER` or `CASHIER`. |
| **`500 Internal Server Error: sqlite3_step / table not found`** | Database tables have not been created on the target production database. | Run schema migration script: `npm run db:push` or start server to invoke automatic auto-table migration logic in `server/database.ts`. |
| **Product image fails to upload / Cloudinary 400 Error** | `VITE_CLOUDINARY_UPLOAD_PRESET` mismatch or preset is set to Signed instead of Unsigned in Cloudinary Console. | 1. Go to Cloudinary Console -> **Upload Settings**.<br>2. Edit `abuqelemsis_preset` and ensure Signing Mode is set to **Unsigned**.<br>3. Ensure `VITE_CLOUDINARY_CLOUD_NAME` is configured on Vercel. |
| **`Email delivery failed / Invalid login` on Password Reset** | SMTP credentials invalid or Gmail App Password required. | If using Gmail, you cannot use your standard password. Generate an **App Password** via Google Account Security -> 2-Step Verification -> App Passwords and set `SMTP_PASS`. |
| **Page reload on Vercel gives `404 Not Found`** | Missing single-page app rewrite configuration. | Verify `vercel.json` exists in project root with route rewrite rule targeting `/index.html`. |
| **`Error: EADDRINUSE: address already in use :::3000`** | Another Node process is running on port 3000 during local dev. | Kill running process on port 3000 or restart dev server using the system tool. |
| **"Cannot approve purchase order: active transaction"** | Database driver busy lock due to nested sync transactions. | Ensure database transactions use top-level atomic locks (`BEGIN IMMEDIATE` / `COMMIT`) as configured in `server/routes/purchases.ts`. |

---

## 🔍 Log Inspection & Monitoring

### Viewing Render Service Logs
1. Go to [Render Dashboard](https://dashboard.render.com).
2. Click `abuqelemsis-erp-api` -> **Logs**.
3. Filter by error level or request endpoint (e.g. `/api/sales`).

### Viewing Vercel Client Build Logs
1. Go to [Vercel Dashboard](https://vercel.com).
2. Click `abuqelemsis-pos` -> **Deployments** -> Select active deployment -> **Building**.
3. Inspect Vite build output and TypeScript compilation messages.

---

## 🧪 Self-Diagnostic Health Verification

Run the automated integration test suite on the backend server to verify that database operations, calculations, JWT hashing, and email transports are 100% operational:

```bash
npx tsx server/tests/v_model_test.ts
```

Expected Output:
```
================================================================
  V-MODEL SYSTEM TEST RESULTS: 29/29 TESTS PASSED (100%)
================================================================
SYSTEM STATUS: APPROVED FOR PRODUCTION DEPLOYMENT ✓
```
