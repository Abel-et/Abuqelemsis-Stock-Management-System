# 04. REST API Documentation

All API endpoints are hosted under the `/api` route prefix. All endpoints except public authentication routes require a valid JWT Bearer token passed in the `Authorization` HTTP header:

```
Authorization: Bearer <JWT_TOKEN>
```

---

## 1. Authentication Endpoints

### `POST /api/auth/login`
- **Purpose**: Authenticate user and issue JWT token.
- **Authentication**: None (Public).
- **Request Body**:
  ```json
  {
    "username": "owner",
    "password": "Password123!"
  }
  ```
- **Response (200 OK)**:
  ```json
  {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6...",
    "user": {
      "id": "u_owner",
      "username": "owner",
      "name": "Mathios Elias",
      "role": "OWNER",
      "email": "owner@finotelyas.com"
    }
  }
  ```

---

### `GET /api/auth/me`
- **Purpose**: Validate current token and fetch authenticated user details.
- **Authentication**: Required (`authenticateToken`).
- **Response (200 OK)**: Returns user object.

---

### `POST /api/auth/forgot-password`
- **Purpose**: Send a 6-digit password reset code to user's registered email.
- **Request Body**: `{ "identifier": "owner" }` or `{ "identifier": "owner@finotelyas.com" }`
- **Response (200 OK)**:
  ```json
  {
    "success": true,
    "message": "A 6-digit password reset verification code was sent to ow***@finotelyas.com",
    "email": "owner@finotelyas.com"
  }
  ```

---

### `POST /api/auth/verify-reset-code`
- **Purpose**: Verify code validity before presenting new password fields.
- **Request Body**: `{ "identifier": "owner", "otpCode": "849201" }`

---

### `POST /api/auth/reset-password`
- **Purpose**: Reset user password using verified OTP code.
- **Request Body**: `{ "identifier": "owner", "otpCode": "849201", "newPassword": "NewPassword123!" }`

---

## 2. Product Management Endpoints

### `GET /api/products`
- **Purpose**: Retrieve all products in catalog.
- **Authentication**: Required.
- **Response (200 OK)**: Array of product objects including `categoryName`, `supplierName`, `currentStock`, `averageCost`, `sellingPrice`.

---

### `POST /api/products`
- **Purpose**: Create a new product.
- **Authentication**: Owner Only (`requireOwner`).
- **Request Body**:
  ```json
  {
    "name": "Hand Cross Brass",
    "sku": "HC-BRASS-01",
    "barcode": "123456789",
    "categoryId": "cat_crosses",
    "supplierId": "sup_1",
    "initialStock": 10,
    "minStockAlert": 3,
    "unitCost": 250.00,
    "sellingPrice": 400.00
  }
  ```

---

### `PUT /api/products/:id`
- **Purpose**: Update product details (name, prices, category, supplier, min alert).
- **Authentication**: Owner Only.

---

### `POST /api/products/:id/stock-adjust`
- **Purpose**: Manually adjust product stock for inventory audits or damages.
- **Authentication**: Owner Only.
- **Request Body**: `{ "newStock": 15, "reason": "Physical count audit adjustment" }`

---

## 3. Point of Sale & Sales Endpoints

### `GET /api/sales`
- **Purpose**: Fetch sales history.
- **Authentication**: Required. (Cashiers see own sales; Owner sees all sales).

---

### `POST /api/sales`
- **Purpose**: Complete a POS transaction. Deducts stock & logs exact COGS.
- **Authentication**: Required.
- **Request Body**:
  ```json
  {
    "items": [
      {
        "productId": "prod_1",
        "quantity": 2,
        "unitPrice": 400.00
      }
    ],
    "subtotal": 800.00,
    "discount": 0.00,
    "tax": 0.00,
    "grandTotal": 800.00,
    "paymentMethod": "Cash"
  }
  ```
- **Response (201 Created)**: Returns completed sale record with generated `receiptNumber`.

---

## 4. Purchase Order Endpoints

### `GET /api/purchases`
- **Purpose**: List all Purchase Orders.
- **Authentication**: Owner Only.

---

### `POST /api/purchases`
- **Purpose**: Create a new Purchase Order (Status: PENDING).
- **Authentication**: Owner Only.
- **Request Body**: Includes `supplierId`, `items` (array of `productId`, `quantity`, `unitCost`), and `notes`.

---

### `POST /api/purchases/:id/approve`
- **Purpose**: Approve PO. Automatically updates stock & computes new Moving Average Costs.
- **Authentication**: Owner Only.

---

### `POST /api/purchases/:id/reject`
- **Purpose**: Reject PO (if PENDING).
- **Authentication**: Owner Only.

---

## 5. Expense Endpoints

### `GET /api/expenses`
- **Purpose**: Retrieve expense log.
- **Authentication**: Owner Only.

---

### `POST /api/expenses`
- **Purpose**: Record operational expense.
- **Authentication**: Owner Only.
- **Request Body**: `{ "categoryId": "exp_1", "amount": 1500, "paymentMethod": "Cash", "description": "Shop rent payment", "expenseDate": "2026-08-01" }`

---

## 6. Financial Reporting Endpoints

### `GET /api/reports/summary`
- **Purpose**: Calculate financial summary (Sales, COGS, Gross Profit, Expenses, Net Profit, Payment Method Balances).
- **Query Params**: `timeframe` (`today`, `week`, `month`, `year`, `custom`), `startDate`, `endDate`, `account` (`All`, `Cash`, `Telebirr / Mobile Pay`, `Bank Transfer`).
- **Authentication**: Owner Only.

---

### `GET /api/reports/dashboard`
- **Purpose**: Fetch executive dashboard metrics (Today Sales, Monthly Profit, Low Stock Alert Count, Recent Activity).
- **Authentication**: Owner Only.

---

### `GET /api/reports/breakdown`
- **Purpose**: Category-wise and payment-method breakdown for charts.
- **Authentication**: Owner Only.

---

## 7. System & User Management Endpoints

### `GET /api/users` & `POST /api/users` & `PUT /api/users/:id`
- **Purpose**: Manage system users (Add Cashiers, Edit Passwords, Toggle Active Status).
- **Authentication**: Owner Only.

---

### `GET /api/audit-logs`
- **Purpose**: View system audit trail.
- **Authentication**: Owner Only.

---

### `POST /api/system/reset-operational-data`
- **Purpose**: Factory reset sales, purchases, and expenses while preserving core product catalog and settings.
- **Authentication**: Owner Only (Requires typing "DELETE OPERATIONAL DATA" confirmation string).
