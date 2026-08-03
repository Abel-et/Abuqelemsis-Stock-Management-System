# 05. Frontend Architecture & UI Documentation

## 1. Component Tree & Navigation Hierarchy

```
[ App.tsx ]
   ├── [ LanguageProvider ] (Amharic / English State)
   └── [ AuthProvider ] (JWT Token, User Role State)
          │
          ├── (Not Authenticated) ──> [ LoginModal.tsx ]
          │
          └── (Authenticated) ─────> [ Header.tsx ]
                                           │
       ┌───────────────────────────────────┴───────────────────────────────────┐
       ▼                                                                       ▼
[ CASHIER VIEW ]                                                        [ OWNER VIEW ]
 ├── PosTerminal.tsx (Cart, Scan, Checkout)                              ├── DashboardView.tsx (KPIs, Charts)
 ├── CashierSalesView.tsx (Shift Receipts)                               ├── ProductManagement.tsx (Catalog, Costing)
 └── ReceiptModal.tsx (Thermal Print Preview)                            ├── PurchaseManagement.tsx (PO Approvals)
                                                                         ├── ExpenseTracker.tsx (Operating Expenses)
                                                                         ├── CashFlowView.tsx (Account Balances)
                                                                         ├── ReportsView.tsx (P&L Statements)
                                                                         ├── SettingsAndUsers.tsx (Users & Backup)
                                                                         └── AuditLogView.tsx (Security Logs)
```

---

## 2. Page & View Descriptions

### 1. `LoginModal.tsx`
- **Purpose**: Secure access door for Cashiers and Owner Mathios Elias.
- **Key Features**:
  - Amharic / English toggle button.
  - Role badge indicators.
  - Quick credential help for password recovery.

### 2. `PosTerminal.tsx` (Cashier & Owner POS)
- **Purpose**: Core sales register for fast checkout.
- **Key Features**:
  - Visual category grid with icons.
  - Real-time product search by name, SKU, or barcode.
  - Shopping cart quantity increments/decrements with stock validation.
  - Payment method selector (`Cash`, `Telebirr / Mobile Pay`, `Bank Transfer`).
  - Change due calculator for cash payments.
  - Trigger for receipt generation.

### 3. `ReceiptModal.tsx`
- **Purpose**: Thermal paper receipt rendering and thermal printing.
- **Key Features**:
  - Clean branded receipt header featuring **Finot Elyas Religious Merchandise**.
  - Dual language item lists and totals in ETB.
  - One-click Browser `window.print()` formatting optimized for 80mm thermal printers.

### 4. `DashboardView.tsx` (Owner Executive Overview)
- **Purpose**: Business performance monitor for Mathios Elias.
- **Key Features**:
  - High-level metric cards: Today's Revenue, Monthly Net Profit, Low Stock Alert Count, Active Cashiers.
  - Recharts revenue trend graphs.
  - Low stock warning banners with quick-reorder links.

### 5. `ProductManagement.tsx`
- **Purpose**: Complete product inventory control.
- **Key Features**:
  - Add/Edit product modal with selling price vs. unit cost inputs.
  - Stock adjustment tool for physical audit reconcile.
  - Search & filter by category, stock level, or supplier.

### 6. `PurchaseManagement.tsx`
- **Purpose**: Vendor purchase order pipeline.
- **Key Features**:
  - Create Purchase Orders with multiple items and vendor selection.
  - Approval button that recalculates **Moving Weighted Average Costs** and increments inventory stock.
  - Status filters (`PENDING`, `APPROVED`, `REJECTED`).

### 7. `ExpenseTracker.tsx`
- **Purpose**: Store operating expenditure recorder.
- **Key Features**:
  - Add expense with amount, payment account, category, and date.
  - Manage custom expense categories (Rent, Utilities, Transport, Donations).

### 8. `CashFlowView.tsx`
- **Purpose**: Account-by-account liquid funds monitor.
- **Key Features**:
  - Account cards: **Cash Drawer**, **Telebirr / Mobile Pay**, **CBE Bank Transfer**.
  - Net inflows/outflows per account.

### 9. `ReportsView.tsx`
- **Purpose**: Comprehensive Profit & Loss (P&L) and Valuation reporting.
- **Key Features**:
  - P&L Statement breakdown: Gross Revenue, COGS, Gross Profit, Operating Expenses, Net Operating Profit.
  - Inventory valuation total at Cost vs. Retail Value.
  - Export to CSV/Excel functionality.

### 10. `SettingsAndUsers.tsx`
- **Purpose**: User access control and system backup.
- **Key Features**:
  - Add/Edit user accounts (Cashiers & Owners).
  - Backup database download (`.sqlite` export).
  - Protected Operational Data Reset button.

### 11. `AuditLogView.tsx`
- **Purpose**: Security audit trail reviewer.
- **Key Features**:
  - Filterable table showing user name, role, action, target entity, old vs. new values, and exact ISO timestamps.

---

## 3. UI/UX Design Token Specifications

- **Primary Brand Color**: Sacred Burgundy (`#5d1123`)
- **Secondary Accent**: Ethiopian Gold / Ochre (`#d4af37`, `#b45309`)
- **Canvas Neutrals**: Soft Warm Off-White (`#fcfcfb`), Stone (`#f5f5f0`), Dark Mahogany (`#2a1b18`)
- **Typography**:
  - Display / Headings: Serif (`Playfair Display`, `Georgia`)
  - Body / Controls: Sans-Serif (`Plus Jakarta Sans`, Amharic compatible fonts)
- **Controls & Buttons**:
  - Minimum touch target size: 44px x 44px.
  - Rounded corners: `rounded-xl` (12px) or `rounded-2xl` (16px).
