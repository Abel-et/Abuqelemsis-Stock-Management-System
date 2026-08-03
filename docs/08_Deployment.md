# 08. Configuration & Deployment Guide

## 1. Environment Variables Configuration

Create a `.env` file in the project root based on `.env.example`:

```env
# Server Port (Hardcoded to 3000 in Cloud Run container infrastructure)
PORT=3000

# Node Environment
NODE_ENV=production

# JWT Authentication Secret Key
JWT_SECRET=finot-elyas-orthodox-pos-secret-key-2026

# SMTP Email Configuration (Optional - falls back to Ethereal.email automatically)
SMTP_HOST=smtp.ethereal.email
SMTP_PORT=587
SMTP_USER=
SMTP_PASS=
SMTP_FROM="Finot Elyas Support" <no-reply@finotelyas.com>
```

---

## 2. Build Scripts in `package.json`

```json
{
  "scripts": {
    "dev": "tsx server.ts",
    "build": "vite build && esbuild server.ts --bundle --platform=node --format=cjs --packages=external --sourcemap --outfile=dist/server.cjs",
    "start": "node dist/server.cjs",
    "lint": "tsc --noEmit",
    "test": "npx tsx server/tests/v_model_test.ts"
  }
}
```

### Build Process Steps:
1. **Frontend Build**: `vite build` bundles the React frontend into static HTML/JS/CSS assets inside `./dist`.
2. **Backend Server Bundle**: `esbuild server.ts` bundles `server.ts` and all server modules into a single CommonJS file `./dist/server.cjs`.
3. **Execution**: `node dist/server.cjs` launches the server on `http://0.0.0.0:3000`.

---

## 3. Docker & Cloud Run Deployment

### Dockerfile Specification

```dockerfile
# Step 1: Base Image
FROM node:20-alpine AS builder
WORKDIR /app

# Step 2: Install dependencies
COPY package*.json bun.lock ./
RUN npm ci

# Step 3: Copy source and build
COPY . .
RUN npm run build

# Step 4: Production Runner
FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000

# Copy build output and package manifests
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/package*.json ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/data ./data

EXPOSE 3000

CMD ["node", "dist/server.cjs"]
```

---

## 4. SQLite Data Persistence Strategy

The SQLite database file is stored at `./data/finot_elyas.sqlite`.
- Ensure the `./data` directory exists with write permissions for the Node process.
- For Cloud Run / Container deployments, mount a persistent volume (e.g., Cloud Storage volume mount or persistent disk) at `/app/data` to retain database state across container restarts.
- The system includes a built-in Database Backup Export feature in the **Users & Settings** tab allowing Mathios Elias to download copies of `finot_elyas.sqlite` directly from the UI.
