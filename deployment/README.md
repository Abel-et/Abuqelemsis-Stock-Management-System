# Abuqelemsis ERP/POS Enterprise Deployment Guide

## 🚀 Overview

Welcome to the **Abuqelemsis ERP/POS Master Deployment Hub**. This repository contains production-ready configuration guidelines, database setup scripts, environment variable declarations, and multi-cloud deployment instructions designed to deploy the Abuqelemsis ERP/POS system to production cloud infrastructure.

---

## 🏗️ Architecture Blueprint

```
                                  +---------------------------------------+
                                  |            End User Clients           |
                                  | (Desktop POS / Cashier Mobile / Admin)|
                                  +-------------------+-------------------+
                                                      |
                                                      | HTTPS
                                                      v
                                  +-------------------+-------------------+
                                  |         Vercel Edge Network           |
                                  |      (React 18 + Vite SPA Client)    |
                                  +-------------------+-------------------+
                                                      |
                                                      | Secure REST API (Bearer JWT)
                                                      v
                                  +-------------------+-------------------+
                                  |        Render Web Service Container   |
                                  |    (Node.js / Express 4 / TypeScript) |
                                  +---------+-----------------+-----------+
                                            |                 |
                       +--------------------+                 +--------------------+
                       | SQL Queries                                               | HTTPS API
                       v                                                           v
+----------------------+----------------------+                   +----------------+----------------+
|        Neon Cloud PostgreSQL / SQLite       |                   |      Cloudinary Image Cloud    |
|   (ACID Relational Merchandising Store)     |                   |  (Product Catalog Media Assets) |
+---------------------------------------------+                   +---------------------------------+
```

---

## 📂 Deployment Documentation Index

| Guide | Target Service / Subject | Description |
| :--- | :--- | :--- |
| [**1. Render Deployment**](./DEPLOY_TO_RENDER.md) | **Render (Backend)** | Deploying the Express API server container with health checks and auto-deploys. |
| [**2. Vercel Deployment**](./DEPLOY_TO_VERCEL.md) | **Vercel (Frontend)** | Hosting the high-performance React 18 SPA with global CDN caching and routing rules. |
| [**3. Neon PostgreSQL Setup**](./DEPLOY_TO_NEON.md) | **Neon (Database)** | Provisioning serverless PostgreSQL, applying schemas, connection pooling, and SSL setup. |
| [**4. Environment Variables**](./ENVIRONMENT_VARIABLES.md) | **Configuration** | Exhaustive reference for all required and optional production keys, secrets, and URLs. |
| [**5. Cloudinary Media Cloud**](./CLOUDINARY_SETUP.md) | **Media Assets** | Setting up unsigned upload presets, image optimizations, and CDN delivery. |
| [**6. Database & Schema Migration**](./DATABASE_MIGRATION.md) | **Database Ops** | Running migrations, automated database backups, seed data restoration, and rollback plans. |
| [**7. Troubleshooting Guide**](./TROUBLESHOOTING.md) | **Diagnostics** | Step-by-step resolution of CORS errors, JWT issues, connection timeouts, and 500 errors. |
| [**8. Deployment Checklist**](./DEPLOYMENT_CHECKLIST.md) | **Pre-flight & Go-Live** | 30-point production readiness checklist before opening the system to real business operations. |
| [**9. Post-Deployment Testing**](./POST_DEPLOYMENT_TESTS.md) | **Verification** | Step-by-step test scripts for POS checkout, moving average costing, audit logs, and system resets. |

---

## 📦 Stack Breakdown & Rationale

* **Frontend**: React 18, Vite 5, Tailwind CSS, Lucide Icons, Framer Motion, HTML5 Web Print API.
* **Backend**: Node.js 20, Express 4, TypeScript, Bcrypt, JsonWebToken, Nodemailer.
* **Database**: SQLite (built-in file database with async disk sync) or PostgreSQL via Neon Cloud SQL.
* **Asset Cloud**: Cloudinary SDK for automatic image optimization and CDN caching.
* **Authentication**: Multi-tier Role-Based Access Control (RBAC) with JWT tokens (`OWNER`, `MANAGER`, `CASHIER`).

---

## ⚡ Quick Deployment Steps Summary

1. **Provision Database**: Create a Neon PostgreSQL instance or prepare persistent container disk storage.
2. **Configure Cloudinary**: Set up cloud name, API key, API secret, and unsigned upload preset `abuqelemsis_preset`.
3. **Deploy Backend Server (Render)**: Connect GitHub repository, configure environment variables (`JWT_SECRET`, `NODE_ENV=production`, `PORT=3000`), and run build.
4. **Deploy Frontend SPA (Vercel)**: Point Vercel to repository root, set `VITE_API_URL` to backend service endpoint, and execute build.
5. **Run Pre-Flight Audit**: Complete the [Deployment Checklist](./DEPLOYMENT_CHECKLIST.md) and execute [Post-Deployment Verification Tests](./POST_DEPLOYMENT_TESTS.md).
