# 07. Security & Role-Based Access Control (RBAC)

## 1. Authentication & JWT Tokens
- **Token Signing**: Issued on successful login via `jwt.sign({ id, username, role, name }, JWT_SECRET, { expiresIn: '24h' })`.
- **Default Secret**: `JWT_SECRET` environment variable (defaults to `finot-elyas-orthodox-pos-secret-key-2026` if not provided in `.env`).
- **Token Transport**: Client stores the token in `localStorage` under key `finot_pos_token` and includes it in all requests: `Authorization: Bearer <token>`.

---

## 2. Password Hashing Security
- **Algorithm**: `bcryptjs` salted password hashing with cost factor **10 salt rounds**.
- **Rule**: Plaintext passwords are never stored in the database or written to server logs.

---

## 3. Middleware & Protected Routes

### `authenticateToken` Middleware
Extracts the Bearer token from headers, verifies signature, and attaches `req.user` (`{ id, username, role, name }`). If invalid or expired, returns `401 Unauthorized`.

```typescript
function authenticateToken(req: any, res: any, next: any) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ message: 'Authentication token required.' });
  }

  jwt.verify(token, JWT_SECRET, (err: any, user: any) => {
    if (err) {
      return res.status(403).json({ message: 'Invalid or expired token.' });
    }
    req.user = user;
    next();
  });
}
```

---

### `requireOwner` Middleware
Ensures the authenticated user has `role === 'OWNER'`. If a Cashier attempts to access owner-only routes (e.g., Reports, User Management, Operational Reset), returns `403 Forbidden`.

```typescript
function requireOwner(req: any, res: any, next: any) {
  if (!req.user || req.user.role !== 'OWNER') {
    return res.status(403).json({ message: 'Access denied. Owner role required.' });
  }
  next();
}
```

---

## 4. SQL Injection Prevention
All database queries in `server/api.ts` and `server/database.ts` use parameterized SQL statements via `db.prepare()` or parameterized bindings:

```typescript
// SECURE: Parameterized bindings
const stmt = db.prepare('SELECT * FROM users WHERE username = ?');
stmt.bind([username]);
```

Direct string interpolation into SQL queries is strictly prohibited.

---

## 5. Dangerous Operational Action Safeguards

### System Operational Data Reset Safeguard
To prevent accidental data loss:
1. `POST /api/system/reset-operational-data` requires `requireOwner` middleware.
2. The request body must contain exact confirmation text: `{ "confirmText": "DELETE OPERATIONAL DATA" }`.
3. If text fails to match, the server aborts execution immediately.
4. The system logs an audit entry prior to executing table truncations.

---

## 6. Audit Trail & Non-Repudiation
Every security, inventory, and financial mutation creates an immutable audit log entry recording:
- User ID, Name, and Role
- Action Type (`LOGIN`, `PRODUCT_CREATE`, `STOCK_ADJUST`, `PURCHASE_APPROVE`, `SALE_CREATE`, `EXPENSE_CREATE`, `USER_CREATE`, `RESET_DATA`)
- Before & After State Strings
- ISO 8601 Timestamp
