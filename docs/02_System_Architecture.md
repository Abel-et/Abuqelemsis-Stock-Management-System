# 02. System Architecture & Workflows

## 1. High-Level Architectural Layers

```
┌────────────────────────────────────────────────────────────────────────┐
│                          PRESENTATION LAYER                            │
│  React 18 + Vite | Tailwind CSS | Lucide Icons | Recharts | Contexts   │
│  ├── AuthContext (JWT & Session)                                       │
│  ├── LanguageContext (English / Amharic)                               │
│  └── Views: POS Terminal, Products, Purchases, Expenses, Reports, etc. │
└──────────────────────────────────┬─────────────────────────────────────┘
                                   │ HTTP / JSON API (JWT Bearer)
┌──────────────────────────────────▼─────────────────────────────────────┐
│                            SERVER / API LAYER                          │
│  Express.js Server (server.ts / server/api.ts)                         │
│  ├── Security Middleware: authenticateToken, requireOwner              │
│  ├── Controllers & Routers (/api/sales, /api/products, etc.)           │
│  └── Email Transport: server/email.ts (Ethereal / Nodemailer)          │
└──────────────────────────────────┬─────────────────────────────────────┘
                                   │ Business Logic Calls
┌──────────────────────────────────▼─────────────────────────────────────┐
│                           SERVICES & DOMAIN LAYER                      │
│  inventoryCosting.ts (Moving Weighted Average Cost Calculator)          │
│  auditLogger (System Event Diffing)                                    │
└──────────────────────────────────┬─────────────────────────────────────┘
                                   │ SQL Queries
┌──────────────────────────────────▼─────────────────────────────────────┐
│                           PERSISTENCE LAYER                            │
│  SQLite Database Engine (sql.js)                                       │
│  ├── File Disk Sync: ./data/finot_elyas.sqlite                         │
│  └── Seed & Migration Layer: server/database.ts                        │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 2. System Workflows

### Workflow A: User Authentication & Role Initialization

```
User enters credentials (Username & Password)
       │
       ▼
POST /api/auth/login
       │
       ▼
Express Query User from SQLite
       │
       ▼
Bcrypt Compare Password Hash
       │
  ┌────┴────────────────────────┐
  │ Pass                        │ Fail
  ▼                             ▼
Generate JWT Token           Return 401 Unauthorized
  │
  ▼
Return User Object + Token
  │
  ▼
React AuthContext Stores Token in localStorage
  │
  ▼
Redirect based on Role:
  ├── CASHIER -> POS Terminal View
  └── OWNER   -> Executive Dashboard View
```

---

### Workflow B: Point of Sale (POS) Checkout & Inventory Deduction

```
Cashier adds Items to Cart & selects Payment Method (Cash/Telebirr/Bank)
       │
       ▼
Clicks "Complete Order" -> POST /api/sales
       │
       ▼
Express Server Starts Transaction
       │
  ┌────┴────────────────────────────────────────┐
  │ For each item in sale:                      │
  │ 1. Read Product stock & average_cost        │
  │ 2. Check stock sufficiency                  │
  │ 3. Compute item_cogs = qty * average_cost   │
  │ 4. Deduct stock: current_stock - qty        │
  │ 5. Insert into sale_items table             │
  └───────────────────┬─────────────────────────┘
                      │
                      ▼
       Insert master record into `sales` table
                      │
                      ▼
       Log Action into `audit_logs`
                      │
                      ▼
       Save DB File to Disk (`saveDbToDisk`)
                      │
                      ▼
       Return Sale Payload + Thermal Receipt HTML Data
                      │
                      ▼
       React displays Printable / Downloadable Receipt Modal
```

---

### Workflow C: Purchase Order Creation, Approval & Moving Average Cost Recalculation

```
Owner creates Purchase Order (Status: PENDING)
       │
       ▼
POST /api/purchases -> Saved with line items
       │
       ▼
Owner reviews PO and clicks "Approve Purchase"
       │
       ▼
POST /api/purchases/:id/approve
       │
       ▼
For each line item in Purchase Order:
  ├── Fetch existing product: old_stock, old_avg_cost
  ├── Fetch purchase item: purchase_qty, purchase_unit_cost
  ├── Compute New Moving Weighted Average Cost:
  │     New Avg Cost = [(old_stock * old_avg_cost) + (purchase_qty * purchase_unit_cost)] 
  │                    / (old_stock + purchase_qty)
  ├── Update Product Record:
  │     current_stock = old_stock + purchase_qty
  │     average_cost  = New Avg Cost
  └───────────────────────────────────────────────
       │
       ▼
Update Purchase Status to 'APPROVED'
       │
       ▼
Log Audit Event & Commit DB to Disk
```

---

### Workflow D: Account-Filtered Cash Flow & Income Statement

```
Owner selects Financial Account Filter:
  [All Accounts | Cash Drawer | Telebirr / Mobile Money | CBE Bank Transfer]
       │
       ▼
GET /api/reports/summary?account=Cash
       │
       ▼
Express Controller Queries:
  ├── Sales Income: SELECT SUM(grand_total) FROM sales WHERE payment_method = ?
  ├── Expenses:     SELECT SUM(amount) FROM expenses WHERE payment_method = ?
  ├── Inventory COGS: SELECT SUM(total_purchase_cost) FROM sale_items ...
  └── Net Operating Cash Flow = Total Account Income - Total Account Expenses
       │
       ▼
Return JSON Breakdown -> Rendered in Recharts Cash Flow Dashboard
```
