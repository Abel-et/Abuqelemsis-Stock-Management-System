# 01. Project Overview & Business Requirements

## 1. Executive Summary
**Finot Elyas Religious Merchandise POS & Accounting System** (ፊኖት ኤልያስ የቤተክርስቲያን እቃዎች መሸጫ POS እና የሒሳብ መቆጣጠሪያ) is a specialized full-stack enterprise Point of Sale (POS), Inventory Management, and Double-Entry Merchandising Accounting application designed for Ethiopian Orthodox Tewahedo Church gift shops and religious merchandise stores.

The system is configured specifically for store owner **Mathios Elias** and his cashier staff, operating with Ethiopian Birr (**ETB**) as its base currency, with native bilingual support (**Amharic / English**).

---

## 2. Business Problems Solved

1. **Inventory Stock Tracking & Costing Complexity**:
   - Religious gift shops handle diverse merchandise (crosses, icons, incense, vestments, books, candles) purchased from different suppliers at fluctuating prices.
   - The system implements **Moving Weighted Average Costing** to accurately compute Cost of Goods Sold (COGS) and true Gross Profit margins across inventory replenishment cycles.

2. **Multi-Payment Account Reconciliation**:
   - Modern Ethiopian retail requires handling Cash, Telebirr / Mobile Money, and Commercial Bank of Ethiopia (CBE) / Bank Transfers.
   - The system tracks financial balances per payment account, enabling exact cash drawer balancing and bank statement reconciliation.

3. **Purchase Order & Supplier Workflow**:
   - Prevents stockouts and unauthorized purchases through a structured Purchase Order (PO) creation, approval, and rejection pipeline.
   - Automatically updates inventory stock and recalculates moving average costs upon PO approval.

4. **Multi-Role Security & Auditability**:
   - Strict separation between **OWNER** (Mathios Elias - full admin, reporting, expense management, pricing, user controls) and **CASHIER** (Sales terminal, receipt generation, daily transaction view).
   - Immutable **Audit Logging** tracking every administrative, financial, and inventory action with user timestamps and state diffs.

5. **Cultural & Language Localization**:
   - Instant toggle between **Amharic (አማርኛ)** and **English** for all interfaces, thermal receipts, and reports.
   - Clean Ethiopian Orthodox aesthetic theme with deep burgundy (`#5d1123`), gold accents, and sacred iconography.

---

## 3. Target User Roles & Permissions Matrix

| Capability / Feature | OWNER (Mathios Elias) | CASHIER (Sales Staff) |
| :--- | :---: | :---: |
| **POS Checkout & Receipt Generation** | ✅ Yes | ✅ Yes |
| **Daily Sales Transaction View** | ✅ Full Access | ✅ Own Shift Sales |
| **Product Catalog Management** | ✅ Create / Edit / Adjust | ❌ Read Only |
| **Purchase Order Approvals** | ✅ Create / Approve / Reject | ❌ No Access |
| **Expense Recording & Categories** | ✅ Full Access | ❌ No Access |
| **Financial Reports & Analytics** | ✅ Full Access | ❌ No Access |
| **Cash Flow & Account Balances** | ✅ Full Access | ❌ No Access |
| **User Account Administration** | ✅ Full Access | ❌ No Access |
| **System Operational Data Reset** | ✅ Full Access (Protected) | ❌ No Access |
| **Audit Log Viewing** | ✅ Full Access | ❌ No Access |

---

## 4. Overall Technical Architecture

```
[ Browser Client / React 18 + Vite ]
         │
         │ (JSON / HTTP REST + JWT)
         ▼
[ Express Node.js Server (Port 3000) ]
   ├── Authentication & Middleware (JWT + Bcrypt)
   ├── Business Logic & Services (Moving Average Costing)
   ├── Ethereal / SMTP Email Services
   └── Persistence Layer (SQLite / sql.js + File Storage)
```

- **Frontend**: Single Page Application built with React 18, Vite, TypeScript, Tailwind CSS, Lucide React icons, and Recharts.
- **Backend**: Express.js server running in Node.js, providing REST APIs, JWT authentication, and file persistence.
- **Database**: SQLite embedded database managed via `sql.js` with direct disk synchronization to `./data/finot_elyas.sqlite`.
- **Bundling & Production**: Bundled into a single production server binary `dist/server.cjs` via `esbuild` and Vite SPA static production assets in `dist/`.

---

## 5. Technology Selection Rationale

1. **React 18 + Vite**:
   - Provides sub-second hot reloading during development and optimal build output for production.
   - Declarative component architecture ideal for real-time POS shopping cart updates.

2. **Express + TypeScript**:
   - Provides end-to-end type safety between client and server interfaces (`src/types.ts`).
   - Native support for middleware chaining (JWT auth, role protection, request validation).

3. **SQLite (`sql.js`)**:
   - Zero-configuration embedded relational database with zero external dependencies.
   - ACID compliance ensuring transactional integrity during sales checkout and stock updates.

4. **Tailwind CSS**:
   - Utility-first CSS framework enabling custom Ethiopian Orthodox aesthetic design without heavy bloated CSS frameworks.

5. **Moving Weighted Average Costing Engine**:
   - Standard GAAP / IFRS accounting method for retail inventory costing, ensuring precise profit reporting regardless of price volatility.
