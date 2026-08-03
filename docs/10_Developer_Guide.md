# 10. Developer Onboarding & Maintenance Guide

## 1. Local Development Setup

### Prerequisites
- Node.js v20.0+ installed
- npm v10.0+

### Steps
```bash
# 1. Install dependencies
npm install

# 2. Start local development server (Express + Vite HMR)
npm run dev

# App runs on http://localhost:3000
```

---

## 2. Codebase Conventions & Standards
- **Strict TypeScript**: No `any` types permitted in core financial algorithms (`server/services/inventoryCosting.ts`).
- **Shared Types**: Always define data transfer types in `src/types.ts` before creating API routes or components.
- **Styling**: Use utility classes from Tailwind CSS. Primary brand color class is `bg-[#5d1123]` (Sacred Burgundy) and `border-[#e2e2d8]`.
- **Icons**: Import exclusively from `lucide-react`.

---

## 3. How to Add a New Database Table & REST API Endpoint

### Step A: Declare Table in `server/database.ts`
Add `CREATE TABLE IF NOT EXISTS my_table ...` in `initDb()`:

```typescript
db.run(`
  CREATE TABLE IF NOT EXISTS my_table (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    created_at TEXT NOT NULL
  )
`);
```

### Step B: Add Endpoint in `server/api.ts`
```typescript
router.post('/my-endpoint', authenticateToken, requireOwner, async (req, res) => {
  try {
    const db = await getDb();
    // Execute SQL
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
});
```

### Step C: Add API Call in Client (`src/lib/apiClient.ts`)
```typescript
export const createMyRecord = async (data: any) => {
  return apiFetch('/my-endpoint', {
    method: 'POST',
    body: JSON.stringify(data),
  });
};
```

---

## 4. Running System V-Model Integration Tests

```bash
# Run comprehensive accounting & API audit test suite
npm test
```

Expected Output:
```
================================================================
  V-MODEL SYSTEM TEST RESULTS: 19/19 TESTS PASSED (100%)
================================================================
SYSTEM STATUS: APPROVED FOR PRODUCTION DEPLOYMENT ✓
```
