# Deploying PostgreSQL Database to Neon Cloud SQL

This guide details how to provision and configure a **Neon Serverless PostgreSQL Database** for the Abuqelemsis ERP/POS application.

---

## 📋 Why Neon Cloud PostgreSQL?

* **Instant Provisioning**: Serverless PostgreSQL with near-instant setup.
* **Auto-scaling & Scale-to-Zero**: Highly cost-effective for retail point-of-sale environments.
* **ACID Compliance**: Ensures exact double-entry merchandising balances and inventory consistency.
* **Automated Point-in-Time Restore**: Multi-layer database backup protection against data loss.

---

## 🛠️ Step-by-Step Neon Provisioning

### Step 1: Create a Neon Account & Project
1. Register at [https://neon.tech](https://neon.tech).
2. Click **Create Project**.
3. **Project Name**: `abuqelemsis-erp-db`
4. **Postgres Version**: `PostgreSQL 16` (Default)
5. **Region**: Select region matching your Render API backend (e.g., Frankfurt `eu-central-1` or N. Virginia `us-east-1`).

### Step 2: Retrieve Database Connection Strings
In the Neon Dashboard project summary, locate your connection string under **Connection Details**:

```env
# Pooled connection string (For production app backend queries)
DATABASE_URL="postgres://alex:secretpass@ep-cool-cloud-123456-pooler.us-east-1.aws.neon.tech/abuqelemsis_db?sslmode=require"

# Direct non-pooled connection string (For running DDL migrations)
DIRECT_URL="postgres://alex:secretpass@ep-cool-cloud-123456.us-east-1.aws.neon.tech/abuqelemsis_db?sslmode=require"
```

---

## 🗄️ Step 3: Schema Migration to Neon

Execute schema creation and initial seeding against your Neon instance from your local CLI or CI/CD deployment pipeline:

```bash
# 1. Set environment variable in local environment or terminal session
export DATABASE_URL="postgres://alex:secretpass@ep-cool-cloud-123456-pooler.us-east-1.aws.neon.tech/abuqelemsis_db?sslmode=require"

# 2. Run schema deployment migration
npm run db:push

# 3. Initialize default shop settings and initial admin account
npm run db:seed
```

---

## 🔒 Step 4: Security & Connection Pooling Rules

1. **SSL Required**: Always enforce `sslmode=require` in `DATABASE_URL` strings.
2. **Connection Timeout**: Set `connection_limit=10` or use Neon's built-in PgBouncer pooler (`-pooler` hostname) to prevent running out of connection slots during high POS transaction bursts.
3. **IP Whitelisting**: If utilizing Neon Enterprise, whitelist your Render Web Service outbound IP addresses.
