# Deploying Backend Express Service to Render

This guide provides step-by-step instructions for deploying the **Abuqelemsis ERP/POS Express Backend Web Service** to [Render](https://render.com).

---

## 📋 Prerequisites

* A Render account ([https://dashboard.render.com](https://dashboard.render.com)).
* GitHub repository connected to your Render account.
* Configured Cloudinary credentials (`CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`).
* Strong JWT secret string (`JWT_SECRET`).

---

## 🛠️ Render Web Service Step-by-Step Setup

### Step 1: Create a New Web Service
1. Log in to your Render Dashboard and click **New +** -> **Web Service**.
2. Select **Build and deploy from a Git repository** and connect your repository.

### Step 2: Configure Service Settings

| Setting Field | Value |
| :--- | :--- |
| **Name** | `abuqelemsis-erp-api` (or preferred custom name) |
| **Region** | Choose region closest to your target store location (e.g., Frankfurt, Oregon) |
| **Branch** | `main` |
| **Root Directory** | `.` (Leave blank or set to root directory) |
| **Runtime** | `Node` |
| **Build Command** | `npm run build` |
| **Start Command** | `npm start` |
| **Instance Type** | `Starter` or `Standard` (Minimum 512 MB RAM recommended) |

---

## 🔐 Step 3: Configure Environment Variables

Navigate to the **Environment** tab on Render and add the following keys:

```env
NODE_ENV=production
PORT=3000
JWT_SECRET=super-secret-random-32-character-key-here
GEMINI_API_KEY=your-google-gemini-api-key
CLOUDINARY_CLOUD_NAME=your-cloudinary-cloud-name
CLOUDINARY_API_KEY=your-cloudinary-api-key
CLOUDINARY_API_SECRET=your-cloudinary-api-secret
CLOUDINARY_UPLOAD_PRESET=abuqelemsis_preset
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-gmail-app-password
SMTP_FROM="Abuqelemsis Shop <your-email@gmail.com>"
FRONTEND_URL=https://abuqelemsis-pos.vercel.app
```

---

## 🩺 Step 4: Health Check Configuration

Render automatically pings your service to ensure zero-downtime rolling deploys.

* **Health Check Path**: `/api/health`
* **Expected Status Code**: `200 OK`
* **Expected Response Body**: `{"status":"ok"}`

---

## ⚡ Step 5: Execute Deployment

1. Click **Create Web Service**.
2. Render will trigger the initial build:
   ```bash
   ==> Running build command 'npm run build'...
   > vite build && esbuild server.ts --bundle --platform=node --format=cjs --packages=external --sourcemap --outfile=dist/server.cjs
   ==> Build successful 🎉
   ==> Starting service with 'npm start'...
   > node dist/server.cjs
   Server running on port 3000
   ```
3. Once live, note down your Render Web Service URL (e.g., `https://abuqelemsis-erp-api.onrender.com`).

---

## 🛡️ Production Best Practices on Render

1. **Auto-Deployments**: Keep **Auto-Deploy** turned **ON** for automated deployments on every `main` branch git push.
2. **Persistent Disk (Optional)**: If using local SQLite persistent database storage on Render without external Postgres, attach a **Render Disk** mounted at `/app/data` and configure `DATABASE_PATH=/app/data/abuqelemsis.db`.
3. **CORS Headers**: Ensure `FRONTEND_URL` matches your deployed Vercel domain exactly so CORS headers permit production API authorization headers.
