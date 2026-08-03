# Complete Environment Variables Reference

This document describes all environment variables used by the Abuqelemsis ERP/POS system across backend API services, client applications, image clouds, and transactional email integrations.

---

## 🔑 Backend Server Environment Variables

| Variable Name | Required? | Default / Example Value | Description |
| :--- | :--- | :--- | :--- |
| `NODE_ENV` | **Required** | `production` | Defines runtime environment mode (`development`, `production`, or `test`). |
| `PORT` | **Required** | `3000` | Port on which Express server listens (Hardcoded ingress port 3000 on cloud runtime). |
| `JWT_SECRET` | **Required** | `a8f9c73d91e...` | Cryptographic secret used for signing and verifying JWT authentication tokens. Must be minimum 32 random characters. |
| `GEMINI_API_KEY` | Optional | `AIzaSyD...` | Google Gemini API key used for intelligent inventory forecasting and automated insights. |
| `DATABASE_URL` | Optional | `postgres://user:pass@host/db` | Connection string for cloud database instance (e.g., Neon Cloud PostgreSQL). |
| `DATABASE_PATH` | Optional | `./abuqelemsis.db` | File path for SQLite database when running in single-file container mode. |
| `FRONTEND_URL` | **Required** | `https://abuqelemsis-pos.vercel.app` | Base URL of deployed frontend app. Configures CORS whitelist origins. |
| `CLOUDINARY_CLOUD_NAME` | **Required** | `abuqelemsis-cloud` | Cloudinary Cloud Name for storing product images. |
| `CLOUDINARY_API_KEY` | **Required** | `123456789012345` | API Key for authenticating backend Cloudinary admin calls. |
| `CLOUDINARY_API_SECRET` | **Required** | `AbCdEfGhIjKlMnOpQrStUvWxYz` | API Secret for authenticating backend Cloudinary calls. |
| `CLOUDINARY_UPLOAD_PRESET` | **Required** | `abuqelemsis_preset` | Unsigned upload preset configured in Cloudinary console. |
| `SMTP_HOST` | Optional | `smtp.gmail.com` | Hostname of SMTP email server for password recovery. |
| `SMTP_PORT` | Optional | `587` | SMTP port (587 for TLS, 465 for SSL). |
| `SMTP_USER` | Optional | `admin@store.com` | Username for SMTP account authentication. |
| `SMTP_PASS` | Optional | `abcd efgh ijkl mnop` | Password or App Password for SMTP server authentication. |
| `SMTP_FROM` | Optional | `"Store POS" <admin@store.com>` | Sender address and display name for outbound emails. |

---

## 🌐 Frontend Client Environment Variables

These variables are bundled into client-side JS at build time and MUST be prefixed with `VITE_`.

| Variable Name | Required? | Example Value | Description |
| :--- | :--- | :--- | :--- |
| `VITE_API_URL` | **Required** | `https://abuqelemsis-erp-api.onrender.com` | Base URL of deployed backend Express REST API server. |
| `VITE_CLOUDINARY_CLOUD_NAME` | **Required** | `abuqelemsis-cloud` | Public Cloudinary Cloud Name for client direct image uploads. |
| `VITE_CLOUDINARY_UPLOAD_PRESET` | **Required** | `abuqelemsis_preset` | Public Unsigned Upload Preset name for client image uploads. |

---

## 📝 `.env.example` Template File

A master `.env.example` template is provided in the repository root:

```env
# Server Runtime
NODE_ENV=production
PORT=3000
JWT_SECRET=your-random-32-character-secret-key-here
FRONTEND_URL=https://abuqelemsis-pos.vercel.app

# Database
# DATABASE_URL=postgres://user:password@host:5432/abuqelemsis_db?sslmode=require
DATABASE_PATH=./abuqelemsis.db

# Cloud Image Storage (Cloudinary)
CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-api-key
CLOUDINARY_API_SECRET=your-api-secret
CLOUDINARY_UPLOAD_PRESET=abuqelemsis_preset

# Client Exposure Variables
VITE_API_URL=https://abuqelemsis-erp-api.onrender.com
VITE_CLOUDINARY_CLOUD_NAME=your-cloud-name
VITE_CLOUDINARY_UPLOAD_PRESET=abuqelemsis_preset

# Email / Password Reset (SMTP)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
SMTP_FROM="Abuqelemsis ERP <your-email@gmail.com>"
```
