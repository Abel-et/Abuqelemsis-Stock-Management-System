# 03. Database Documentation & Schema

## 1. Database Overview
The application uses an embedded SQLite database managed via `sql.js` in Node.js. All database mutations are written synchronously in memory and persisted to disk at `./data/finot_elyas.sqlite` using helper functions in `server/database.ts`.

---

## 2. Comprehensive Entity Relationship Diagram (ERD)

```
[users] ───────── (cashier_id) ────────> [sales] ────── (1:N) ──────> [sale_items]
   │                                        │                              │
   │                                        │                              │
(created_by)                             (payment_method)              (product_id)
   │                                        │                              │
   ▼                                        ▼                              ▼
[expenses] <────── (category_id) ──── [shop_settings]             [products]
                                                                       ▲   ▲
                                                                       │   │
                                                            (category_id) (supplier_id)
                                                                       │   │
[categories] ──────────────────────────────────────────────────────────┘   │
[suppliers]  ──────────────────────────────────────────────────────────────┘
     ▲
     │
 (supplier_id)
     │
[purchases] ────── (1:N) ──────> [purchase_items]
```

---

## 3. Table Schemas & Field Definitions

### Table 1: `users`
Stores user accounts for system access.
```sql
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  username TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  name TEXT NOT NULL,
  email TEXT,
  role TEXT NOT NULL CHECK (role IN ('OWNER', 'CASHIER')),
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  last_login TEXT
);
```
- **Primary Key**: `id` (`u_<timestamp>`)
- **Indexes**: `username` (UNIQUE)
- **Role Constraint**: Only `OWNER` or `CASHIER`.

---

### Table 2: `categories`
Product categorization (e.g., Crosses, Icons, Incense, Books, Vestments).
```sql
CREATE TABLE IF NOT EXISTS categories (
  id TEXT PRIMARY KEY,
  name TEXT UNIQUE NOT NULL,
  description TEXT,
  icon TEXT
);
```

---

### Table 3: `suppliers`
Suppliers providing religious inventory.
```sql
CREATE TABLE IF NOT EXISTS suppliers (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  contact_person TEXT,
  phone TEXT,
  email TEXT,
  address TEXT,
  notes TEXT
);
```

---

### Table 4: `products`
Master inventory records with moving average cost tracking.
```sql
CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  sku TEXT UNIQUE NOT NULL,
  barcode TEXT,
  category_id TEXT NOT NULL,
  supplier_id TEXT,
  current_stock INTEGER NOT NULL DEFAULT 0,
  min_stock_alert INTEGER NOT NULL DEFAULT 5,
  average_cost REAL NOT NULL DEFAULT 0.0,
  selling_price REAL NOT NULL DEFAULT 0.0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (category_id) REFERENCES categories(id),
  FOREIGN KEY (supplier_id) REFERENCES suppliers(id)
);
```
- **Key Field `average_cost`**: Stores the current Moving Weighted Average Cost per unit in ETB. Used for COGS calculations on sale.
- **Key Field `current_stock`**: Real-time available quantity on hand.

---

### Table 5: `purchases`
Purchase Orders sent to suppliers for inventory replenishment.
```sql
CREATE TABLE IF NOT EXISTS purchases (
  id TEXT PRIMARY KEY,
  purchase_number TEXT UNIQUE NOT NULL,
  supplier_id TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED', 'CANCELLED')),
  total_amount REAL NOT NULL DEFAULT 0.0,
  notes TEXT,
  created_at TEXT NOT NULL,
  approved_at TEXT,
  FOREIGN KEY (supplier_id) REFERENCES suppliers(id)
);
```

---

### Table 6: `purchase_items`
Line items belonging to a purchase order.
```sql
CREATE TABLE IF NOT EXISTS purchase_items (
  id TEXT PRIMARY KEY,
  purchase_id TEXT NOT NULL,
  product_id TEXT NOT NULL,
  quantity INTEGER NOT NULL,
  unit_cost REAL NOT NULL,
  total_cost REAL NOT NULL,
  FOREIGN KEY (purchase_id) REFERENCES purchases(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id)
);
```

---

### Table 7: `sales`
Master completed sales transactions.
```sql
CREATE TABLE IF NOT EXISTS sales (
  id TEXT PRIMARY KEY,
  receipt_number TEXT UNIQUE NOT NULL,
  subtotal REAL NOT NULL,
  discount REAL NOT NULL DEFAULT 0.0,
  tax REAL NOT NULL DEFAULT 0.0,
  grand_total REAL NOT NULL,
  payment_method TEXT NOT NULL CHECK (payment_method IN ('Cash', 'Telebirr / Mobile Pay', 'Bank Transfer')),
  cashier_id TEXT NOT NULL,
  cashier_name TEXT NOT NULL,
  created_at TEXT NOT NULL,
  FOREIGN KEY (cashier_id) REFERENCES users(id)
);
```

---

### Table 8: `sale_items`
Individual line items sold in a transaction. Captures snapshot COGS at time of sale.
```sql
CREATE TABLE IF NOT EXISTS sale_items (
  id TEXT PRIMARY KEY,
  sale_id TEXT NOT NULL,
  product_id TEXT NOT NULL,
  product_name TEXT NOT NULL,
  quantity INTEGER NOT NULL,
  unit_price REAL NOT NULL,
  unit_purchase_cost REAL NOT NULL,
  total_price REAL NOT NULL,
  total_purchase_cost REAL NOT NULL,
  FOREIGN KEY (sale_id) REFERENCES sales(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id)
);
```
- **`unit_purchase_cost`**: The product's `average_cost` at the moment the sale took place.
- **`total_purchase_cost`**: `quantity * unit_purchase_cost` (exact COGS for this line item).

---

### Table 9: `expense_categories`
Classification categories for operating expenses (e.g., Rent, Utilities, Transport, Church Donations).
```sql
CREATE TABLE IF NOT EXISTS expense_categories (
  id TEXT PRIMARY KEY,
  name TEXT UNIQUE NOT NULL,
  description TEXT
);
```

---

### Table 10: `expenses`
Operational expenses recorded by the shop owner.
```sql
CREATE TABLE IF NOT EXISTS expenses (
  id TEXT PRIMARY KEY,
  category_id TEXT NOT NULL,
  amount REAL NOT NULL,
  payment_method TEXT NOT NULL CHECK (payment_method IN ('Cash', 'Telebirr / Mobile Pay', 'Bank Transfer')),
  reference_no TEXT,
  description TEXT NOT NULL,
  expense_date TEXT NOT NULL,
  created_by TEXT NOT NULL,
  FOREIGN KEY (category_id) REFERENCES expense_categories(id),
  FOREIGN KEY (created_by) REFERENCES users(id)
);
```

---

### Table 11: `shop_settings`
Global business profile parameters.
```sql
CREATE TABLE IF NOT EXISTS shop_settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  shop_name TEXT NOT NULL,
  owner_name TEXT NOT NULL,
  phone TEXT,
  email TEXT,
  address TEXT,
  currency_symbol TEXT NOT NULL DEFAULT 'ETB',
  tax_rate REAL NOT NULL DEFAULT 0.0,
  updated_at TEXT NOT NULL
);
```

---

### Table 12: `audit_logs`
Immutable system audit log tracking security, financial, and inventory actions.
```sql
CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  user_name TEXT NOT NULL,
  user_role TEXT NOT NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  old_value TEXT,
  new_value TEXT,
  details TEXT,
  created_at TEXT NOT NULL
);
```

---

### Table 13: `password_resets`
Stores verification codes for free email password resets.
```sql
CREATE TABLE IF NOT EXISTS password_resets (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  email TEXT NOT NULL,
  otp_code TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  used INTEGER NOT NULL DEFAULT 0,
  FOREIGN KEY (user_id) REFERENCES users(id)
);
```
