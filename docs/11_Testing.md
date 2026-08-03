# 11. Quality Assurance & V-Model Test Suite

## 1. V-Model Verification Strategy

The system features an automated V-Model Integration and Accounting Audit test suite located at `server/tests/v_model_test.ts`.

It runs in an isolated in-memory SQLite database instance via `sql.js` to mathematically prove accounting accuracy and API safeguards without modifying production data.

---

## 2. Test Suite Execution Command

```bash
npx tsx server/tests/v_model_test.ts
```

---

## 3. Automated Test Coverage Matrix

| Test ID | Category | Test Name & Description | Status |
| :---: | :--- | :--- | :---: |
| **UT-1.1** | Unit Test | Moving Average Cost calculation for initial stock purchase | ✅ PASS |
| **UT-1.2** | Unit Test | Moving Weighted Average Cost recalculation on reorder | ✅ PASS |
| **UT-1.3** | Unit Test | Moving Average Cost decimal precision & 2-place rounding | ✅ PASS |
| **UT-1.4** | Security | Bcrypt password hashing & salt verification | ✅ PASS |
| **IT-2.1** | Integration | Supplier CRUD record creation & SQL query | ✅ PASS |
| **IT-2.2** | Integration | Supplier record modification | ✅ PASS |
| **IT-2.3** | Integration | Supplier record deletion | ✅ PASS |
| **IT-2.4** | Integration | Expense Category creation | ✅ PASS |
| **IT-2.5a**| Accounting | Cash Account filtered sales revenue aggregation | ✅ PASS |
| **IT-2.5b**| Accounting | Telebirr Account filtered sales revenue aggregation | ✅ PASS |
| **IT-2.5c**| Accounting | CBE Bank Transfer Account filtered revenue aggregation | ✅ PASS |
| **IT-2.6** | Safeguard | Purchase Order status safeguard (blocks modifying APPROVED POs) | ✅ PASS |
| **MT-3.1** | Inventory | Automated inventory stock deduction upon sale completion | ✅ PASS |
| **MT-3.2** | Accounting | Gross Sales Revenue aggregation | ✅ PASS |
| **MT-3.3** | Accounting | Cost of Goods Sold (COGS) historical snapshot capture | ✅ PASS |
| **MT-3.4** | Accounting | Gross Profit calculation (Revenue - COGS) | ✅ PASS |
| **ET-4.1** | Recovery | Password reset OTP code generation & storage | ✅ PASS |
| **ET-4.2** | Recovery | Password reset code verification & hash update | ✅ PASS |
| **ET-4.3** | Email | Ethereal / Nodemailer SMTP transport service test delivery | ✅ PASS |

---

## 4. Known Limitations & Future Enhancements
1. **Multi-Store Location Support**: Currently single-location optimized for Finot Elyas Gift Shop. Future version can introduce location ID tags.
2. **Offline Local Cache Sync**: Currently requires network access to the Node server. Web Service Workers can be added for offline cart caching.
