# Cloudinary Setup & Asset Storage Guide

This guide details how to configure **Cloudinary** for uploading, optimizing, and serving product catalog images and receipt media assets in the Abuqelemsis ERP/POS system.

---

## 📋 Step 1: Create Cloudinary Account

1. Register for a free Cloudinary account at [https://cloudinary.com](https://cloudinary.com).
2. Once logged in, open the **Dashboard** ([https://console.cloudinary.com/console](https://console.cloudinary.com/console)).
3. Note your key account credentials from the dashboard summary card:
   * **Cloud Name**: (e.g. `abuqelemsis-media`)
   * **API Key**: (e.g. `123456789012345`)
   * **API Secret**: (e.g. `aBcDeFgHiJkLmNoPqRsTuVwXyZ`)

---

## ⚙️ Step 2: Configure Unsigned Upload Preset

An unsigned upload preset allows the React frontend POS interface to upload product images directly to Cloudinary without requiring backend signature calculation.

1. In the Cloudinary Console, click the **Settings Settings Icon (Gear)** in the bottom left -> **Upload**.
2. Scroll down to **Upload presets** and click **Add upload preset**.
3. Configure the preset parameters:

| Field Name | Setting Value |
| :--- | :--- |
| **Upload preset name** | `abuqelemsis_preset` (or your custom name) |
| **Signing Mode** | **Unsigned** |
| **Folder** | `products` |
| **Allowed Formats** | `jpg, png, webp, jpeg, gif, avif` |
| **Transformation / Mode** | Auto-quality (`q_auto`), Auto-format (`f_auto`), Resize Max Width `800px` |

4. Click **Save**.

---

## 💻 Step 3: Configure Codebase & Environment Variables

Add your Cloudinary configuration keys to `.env` on Render backend and Vercel frontend:

### Backend (`.env` / Render Settings)
```env
CLOUDINARY_CLOUD_NAME=abuqelemsis-media
CLOUDINARY_API_KEY=123456789012345
CLOUDINARY_API_SECRET=aBcDeFgHiJkLmNoPqRsTuVwXyZ
CLOUDINARY_UPLOAD_PRESET=abuqelemsis_preset
```

### Frontend (`.env` / Vercel Settings)
```env
VITE_CLOUDINARY_CLOUD_NAME=abuqelemsis-media
VITE_CLOUDINARY_UPLOAD_PRESET=abuqelemsis_preset
```

---

## 🧪 Step 4: Verify Upload Pipeline

1. Log into Abuqelemsis ERP as `OWNER` or `MANAGER`.
2. Navigate to **Products** -> **Add Product**.
3. Upload a sample product image file.
4. Verify that the image preview displays immediately and that the returned URL matches:
   `https://res.cloudinary.com/abuqelemsis-media/image/upload/v12345678/products/...`
5. Save product and verify rendering in POS POS grid and receipt layout.
