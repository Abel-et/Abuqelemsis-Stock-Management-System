# Deploying Frontend Single Page Application to Vercel

This guide provides step-by-step instructions for deploying the **Abuqelemsis ERP/POS React 18 SPA Frontend** to [Vercel](https://vercel.com).

---

## 📋 Prerequisites

* A Vercel account ([https://vercel.com](https://vercel.com)).
* GitHub repository connected to your Vercel account.
* Live backend API URL deployed on Render (e.g. `https://abuqelemsis-erp-api.onrender.com`).

---

## 🛠️ Vercel Project Setup

### Step 1: Import Project to Vercel
1. Log in to Vercel Dashboard and click **Add New...** -> **Project**.
2. Select your GitHub repository and click **Import**.

### Step 2: Configure Build & Framework Settings

| Setting Field | Configuration |
| :--- | :--- |
| **Framework Preset** | **Vite** |
| **Root Directory** | `./` |
| **Build Command** | `npm run build` |
| **Output Directory** | `dist` |
| **Install Command** | `npm install` |

---

## 🔐 Step 3: Configure Environment Variables

Add the following production environment variables in Vercel (**Settings** -> **Environment Variables**):

```env
VITE_API_URL=https://abuqelemsis-erp-api.onrender.com
VITE_CLOUDINARY_CLOUD_NAME=your-cloudinary-cloud-name
VITE_CLOUDINARY_UPLOAD_PRESET=abuqelemsis_preset
```

> **Note**: In Vite, variables exposed to the client browser MUST start with `VITE_`.

---

## 🔀 Step 4: SPA Route Rewrites (`vercel.json`)

To ensure single-page application routing (HTML5 History API / React Router paths) works seamlessly without 404 errors on browser page reloads, verify that `vercel.json` exists in the repository root:

```json
{
  "rewrites": [
    {
      "source": "/api/(.*)",
      "destination": "https://abuqelemsis-erp-api.onrender.com/api/$1"
    },
    {
      "source": "/(.*)",
      "destination": "/index.html"
    }
  ]
}
```

---

## 🚀 Step 5: Trigger Deployment

1. Click **Deploy**.
2. Vercel will build the production static bundle:
   ```bash
   Running "npm run build"
   vite v5.4.19 building for production...
   transforming...
   ✓ 142 modules transformed.
   dist/index.html                  0.85 kB
   dist/assets/index-Dk19s8a2.js  412.30 kB │ gzip: 118.40 kB
   ✓ built in 3.42s
   ```
3. Your app will be assigned a production URL (e.g., `https://abuqelemsis-pos.vercel.app`).

---

## 🌐 Step 6: Custom Domain Setup (Optional)

1. Go to **Project Settings** -> **Domains**.
2. Enter your custom store domain (e.g. `pos.abuqelemsis.com`).
3. Configure CNAME / A records in your domain DNS control panel as directed by Vercel.
4. SSL certificates will automatically be issued via Let's Encrypt.
