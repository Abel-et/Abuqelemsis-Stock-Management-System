# 06. Backend Architecture & Core Algorithms

## 1. Directory & File Blueprint

```
/server
  ├── server.ts                       # Main application entry point & Express bootstrap
  ├── api.ts                          # Master REST API router (controllers & endpoints)
  ├── database.ts                     # SQLite database initialization, tables, seed data
  ├── email.ts                        # Free Ethereal / Nodemailer SMTP transport service
  ├── services/
  │   └── inventoryCosting.ts         # Moving Weighted Average Costing calculation engine
  └── tests/
      └── v_model_test.ts             # V-Model comprehensive integration & accounting audit test suite
```

---

## 2. Server Entry Point (`server.ts`)

`server.ts` is responsible for initializing Express, configuring JSON body parsing middleware, registering API routes, and serving static Vite frontend assets in production.

```typescript
import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import apiRouter from './api';

const app = express();
const PORT = 3000;

app.use(express.json());

// API Routes
app.use('/api', apiRouter);

// Vite Middleware for Development / Static serving for Production
if (process.env.NODE_ENV !== 'production') {
  const vite = await createViteServer({
    server: { middlewareMode: true },
    appType: 'spa',
  });
  app.use(vite.middlewares);
} else {
  const distPath = path.join(process.cwd(), 'dist');
  app.use(express.static(distPath));
  app.get('*', (req, res) => {
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on http://0.0.0.0:${PORT}`);
});
```

---

## 3. Core Business Logic & Algorithms

### Algorithm 1: Moving Weighted Average Costing Engine (`server/services/inventoryCosting.ts`)

When stock is replenished via an approved Purchase Order, the new unit average cost is recalculated using the moving weighted average formula:

$$\text{New Average Cost} = \frac{(\text{Current Stock} \times \text{Current Avg Cost}) + (\text{New Quantity} \times \text{New Unit Cost})}{\text{Current Stock} + \text{New Quantity}}$$

#### Implementation Code:
```typescript
export function calculateMovingWeightedAverageCost(
  currentStock: number,
  currentAverageCost: number,
  newQuantity: number,
  newUnitCost: number
): number {
  if (currentStock <= 0) {
    return Math.round(newUnitCost * 100) / 100;
  }
  if (newQuantity <= 0) {
    return Math.round(currentAverageCost * 100) / 100;
  }

  const existingTotalValue = currentStock * currentAverageCost;
  const newPurchaseTotalValue = newQuantity * newUnitCost;
  const combinedTotalValue = existingTotalValue + newPurchaseTotalValue;
  const combinedTotalStock = currentStock + newQuantity;

  const rawAverageCost = combinedTotalValue / combinedTotalStock;
  return Math.round(rawAverageCost * 100) / 100;
}
```

---

### Algorithm 2: COGS & Profit Snapshotting on Sale (`server/api.ts`)

When a sale is executed:
1. The server reads the current `average_cost` of each product.
2. It writes `unit_purchase_cost = average_cost` and `total_purchase_cost = quantity * average_cost` into the `sale_items` table.
3. This snapshot guarantees that historical profit reports remain 100% accurate even if the product's average cost changes in future reorders.

$$\text{Gross Profit} = \sum \text{sale\_items.total\_price} - \sum \text{sale\_items.total\_purchase\_cost}$$

---

### Algorithm 3: Audit Logging System

Every sensitive mutation invokes `logAudit`:

```typescript
async function logAudit(
  userId: string,
  userName: string,
  userRole: string,
  action: string,
  entityType: string,
  entityId?: string,
  oldValue?: string,
  newValue?: string,
  details?: string
) {
  const db = await getDb();
  const id = `audit_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  const createdAt = new Date().toISOString();
  
  executeSql(
    db,
    `INSERT INTO audit_logs (id, user_id, user_name, user_role, action, entity_type, entity_id, old_value, new_value, details, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [id, userId, userName, userRole, action, entityType, entityId || null, oldValue || null, newValue || null, details || null, createdAt]
  );
}
```
