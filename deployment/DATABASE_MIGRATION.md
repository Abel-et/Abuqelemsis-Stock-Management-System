# Database Migration, Backup & Disaster Recovery Guide

This guide details database maintenance procedures for the Abuqelemsis ERP/POS system including schema migrations, automated backups, disaster recovery, and data resets.

---

## 🗄️ Database Architecture Summary

The Abuqelemsis ERP backend supports both **SQLite** (for single-container on-premise deployments) and **PostgreSQL** (for serverless cloud deployments like Neon or AWS RDS).

### Database Schema Tables
1. `users` - System staff user accounts with role permissions (`OWNER`, `MANAGER`, `CASHIER`).
2. `categories` - Merchandising classification categories.
3. `suppliers` - Merchandising suppliers and contact records.
4. `products` - Inventory catalog with SKU, barcodes, stock levels, selling prices, and Moving Average Unit Purchase Costs (`avg_purchase_cost`).
5. `purchases` & `purchase_items` - Supplier purchase order replenishment records with approval status workflows (`DRAFT`, `APPROVED`, `REJECTED`).
6. `sales` & `sale_items` - POS sales transactions recording subtotal, discounts, tax, payment method, cashier details, and COGS snapshot.
7. `expenses` & `expense_categories` - Operating expense logs categorized by expense type and payment account.
8. `audit_logs` - Immutable system activity audit history recording user ID, action type, IP address, and details.
9. `password_resets` - OTP tokens for password recovery.
10. `shop_settings` - Store configuration settings (shop name, address, tax rate, currency symbol `ETB`).

---

## 🔄 Schema Migration Execution

When upgrading software versions or extending tables:

```bash
# Apply schema changes to production database
npm run db:push

# Verify database table structure integrity
npx tsx server/tests/v_model_test.ts
```

---

## 💾 Automated Database Backup Procedures

### Method 1: JSON Backup via Admin Interface
1. Log into Abuqelemsis ERP as `OWNER`.
2. Navigate to **Settings & Users** -> **Reset System Data**.
3. Click **Download Complete Backup**.
4. The system outputs a complete timestamped JSON dump containing all products, categories, suppliers, sales, purchases, expenses, users, and audit logs.

### Method 2: Command Line Database Backup (SQLite)
```bash
# Backup SQLite database file on container host
cp ./abuqelemsis.db ./backups/abuqelemsis_backup_$(date +%Y%m%d_%H%M%S).db
```

### Method 3: Command Line Database Backup (PostgreSQL)
```bash
# Dump complete PostgreSQL database from Neon / RDS
pg_dump "$DATABASE_URL" -F c -b -v -f ./backups/abuqelemsis_pg_$(date +%Y%m%d_%H%M%S).dump
```

---

## 🔄 Database Restoration & Disaster Recovery

### Restoring from PostgreSQL Dump File
```bash
# Restore PostgreSQL database from binary dump
pg_restore --clean --no-acl --no-owner -d "$DATABASE_URL" ./backups/abuqelemsis_pg_20260803_120000.dump
```

---

## ⚠️ System Operational Reset Safeguard

The system provides an Owner-restricted transactional reset tool for clearing test sales or resetting operations before opening to production:

### Reset Security Controls
1. **Role Authorization**: Restricted strictly to users with `role = 'OWNER'`. Cashiers and Managers receive `403 Forbidden`.
2. **Confirmation Token Match**: Requires typing exact phrase `RESET MY ERP`.
3. **Re-authentication**: Requires verifying Owner account password via Bcrypt hash check.
4. **Data Isolation**: Deletes transactional business data (`sales`, `sale_items`, `purchases`, `purchase_items`, `products`, `categories`, `suppliers`, `expenses`, `audit_logs`), while **preserving user accounts** and **shop settings intact**.
