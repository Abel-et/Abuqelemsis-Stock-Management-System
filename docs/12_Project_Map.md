# 12. Complete Interactive Project Communication Map

## 1. Complete End-to-End Module Communication Map

```
[ USER / OPERATOR ]
       │
       ▼
[ FRONTEND LAYER: React 18 / Vite ]
 ├── Entry Point: src/main.tsx
 ├── Master Container: src/App.tsx
 ├── Global Contexts:
 │     ├── LanguageContext.tsx (Amharic / English State)
 │     └── AuthContext.tsx (Token, Current User State)
 └── Views & Components:
       ├── PosTerminal.tsx ──────────┐
       ├── ProductManagement.tsx ────┤
       ├── PurchaseManagement.tsx ───┼──> Calls API Client: src/lib/apiClient.ts
       ├── ExpenseTracker.tsx ───────┤    (Constructs HTTP Header with Bearer JWT)
       ├── CashFlowView.tsx ─────────┤
       └── ReportsView.tsx ──────────┘
                                     │
                                     │ HTTP REST Requests (JSON Payload)
                                     ▼
[ BACKEND API LAYER: Express Node Server ]
 ├── Entry Point: server.ts
 └── Master Router: server/api.ts
       │
       ├── Auth Middleware: authenticateToken (JWT Validation)
       ├── Role Middleware: requireOwner (OWNER Authorization Check)
       │
       ▼
[ CONTROLLERS & SERVICES LAYER ]
 ├── /api/auth/*        ──> Password Hash & Email Service (server/email.ts)
 ├── /api/products/*    ──> Catalog & Stock Adjustment Controllers
 ├── /api/sales/*       ──> POS Transaction Processor & COGS Logger
 ├── /api/purchases/*   ──> PO Approval Engine & Moving Average Costing
 │                            └─> server/services/inventoryCosting.ts
 ├── /api/expenses/*    ──> Expense Recorder
 ├── /api/reports/*     ──> P&L Accounting Engine
 └── /api/audit-logs/*  ──> Audit Logger (logAudit)
       │
       ▼
[ DATABASE PERSISTENCE LAYER: SQLite / sql.js ]
 ├── DB Module: server/database.ts
 ├── Tables: users, categories, suppliers, products, purchases,
 │          purchase_items, sales, sale_items, expenses,
 │          expense_categories, shop_settings, audit_logs
 └── File Storage: ./data/finot_elyas.sqlite (Synchronous Disk Sync)
       │
       ▼
[ RESPONSE & STATE PROPAGATION ]
 Database Result ──> Express JSON Response ──> React apiClient ──> React State Update ──> UI Re-render
```

---

## 2. Directory Path to Module Index

| Feature / Subsystem | Primary Frontend Component | Express Endpoint Route | Database Table |
| :--- | :--- | :--- | :--- |
| **Authentication & Tokens** | `src/components/LoginModal.tsx` | `/api/auth/login` | `users`, `password_resets` |
| **POS Checkout & Sales** | `src/components/POS/PosTerminal.tsx` | `/api/sales` | `sales`, `sale_items`, `products` |
| **Thermal Receipts** | `src/components/POS/ReceiptModal.tsx` | Front-end local print | `sales`, `shop_settings` |
| **Inventory & Products** | `src/components/Owner/ProductManagement.tsx` | `/api/products` | `products`, `categories`, `suppliers` |
| **Purchase Orders & Costing**| `src/components/Owner/PurchaseManagement.tsx` | `/api/purchases` | `purchases`, `purchase_items`, `products` |
| **Expenses** | `src/components/Owner/ExpenseTracker.tsx` | `/api/expenses` | `expenses`, `expense_categories` |
| **Cash Flow Accounts** | `src/components/Owner/CashFlowView.tsx` | `/api/reports/summary` | `sales`, `expenses` |
| **Profit & Loss Reports** | `src/components/Owner/ReportsView.tsx` | `/api/reports/summary` | `sales`, `sale_items`, `expenses` |
| **User & Backup Control** | `src/components/Owner/SettingsAndUsers.tsx` | `/api/users` | `users`, `shop_settings` |
| **System Security Logs** | `src/components/Owner/AuditLogView.tsx` | `/api/audit-logs` | `audit_logs` |
