import { Router, Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import multer from 'multer';
import { getDb, queryAll, queryOne, executeSql, saveDbToDisk } from './database';
import { calculateAndUpdateMovingAverageCost } from './services/inventoryCosting';
import { sendPasswordResetEmail, sendForgotUsernameEmail } from './email';
import { User, Role } from '../src/types';

const JWT_SECRET = process.env.JWT_SECRET || 'ethiopian_orthodox_gift_shop_secret_2026';

export interface AuthenticatedRequest extends Request {
  user?: User;
}

// Authentication Middleware
export async function authenticateToken(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Authentication required. Please log in.' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as any;
    const db = await getDb();
    const user = queryOne<any>(db, 'SELECT id, username, name, role, active, created_at FROM users WHERE id = ?', [decoded.id]);

    if (!user || !user.active) {
      return res.status(403).json({ error: 'User account inactive or invalid.' });
    }

    req.user = {
      id: user.id,
      username: user.username,
      name: user.name,
      role: user.role as Role,
      active: Boolean(user.active),
      createdAt: user.created_at || new Date().toISOString()
    };
    next();
  } catch (err) {
    return res.status(403).json({ error: 'Invalid or expired session. Please log in again.' });
  }
}

// Owner / Admin Role Enforcement Middleware
export function requireOwner(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  if (!req.user || req.user.role !== 'OWNER') {
    return res.status(403).json({ error: 'Permission denied. Owner access required for this operation.' });
  }
  next();
}

/**
 * Server-side privacy filter ensuring sensitive financial metrics
 * (purchase cost, gross profit, COGS, supplier information) are stripped
 * recursively from all API payloads before sending responses to CASHIER role users.
 */
export function sanitizeCashierData(data: any): any {
  if (data === null || data === undefined) return data;
  if (Array.isArray(data)) {
    return data.map(item => sanitizeCashierData(item));
  }
  if (typeof data === 'object' && !(data instanceof Date)) {
    const sensitiveKeys = new Set([
      'purchaseCost',
      'purchase_cost',
      'unitPurchaseCost',
      'unit_purchase_cost',
      'totalPurchaseCost',
      'total_purchase_cost',
      'cogsAmount',
      'cogs_amount',
      'grossProfit',
      'gross_profit',
      'profitMargin',
      'profit_margin',
      'supplierCost',
      'supplier_cost',
      'supplierId',
      'supplier_id'
    ]);
    const cleaned: Record<string, any> = {};
    for (const [key, value] of Object.entries(data)) {
      if (!sensitiveKeys.has(key)) {
        cleaned[key] = sanitizeCashierData(value);
      }
    }
    return cleaned;
  }
  return data;
}

export function enforceCashierPrivacyMiddleware(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const originalJson = res.json.bind(res);
  res.json = function (body: any) {
    if (req.user && req.user.role === 'CASHIER') {
      body = sanitizeCashierData(body);
    }
    return originalJson(body);
  };
  next();
}

// Audit Logging Helper
async function logAudit(
  userId: string,
  userName: string,
  userRole: Role,
  action: string,
  entity: string,
  entityId: string,
  prevVal?: string,
  newVal?: string,
  details?: string
) {
  const db = await getDb();
  const id = `audit_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
  const timestamp = new Date().toISOString();
  executeSql(
    db,
    `INSERT INTO audit_logs (id, user_id, user_name, user_role, action, entity, entity_id, previous_value, new_value, details, timestamp)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [id, userId, userName, userRole, action, entity, entityId, prevVal || null, newVal || null, details || null, timestamp]
  );
}

// Process mutex lock for POS sales transactions
let saleProcessingLock: Promise<void> = Promise.resolve();

function withSaleLock<T>(fn: () => Promise<T>): Promise<T> {
  const next = saleProcessingLock.then(fn, fn);
  saleProcessingLock = next.then(() => {}, () => {});
  return next;
}

export function createApiRouter(): Router {
  const router = Router();

  // Attach cashier privacy enforcement middleware to strip sensitive fields for Cashier role
  router.use(enforceCashierPrivacyMiddleware);

  // ==========================================
  // AUTHENTICATION
  // ==========================================

  router.post('/auth/login', async (req: Request, res: Response) => {
    const { username, password } = req.body;
    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password are required.' });
    }

    const db = await getDb();
    const user = queryOne<any>(db, 'SELECT * FROM users WHERE username = ?', [username.trim()]);

    if (!user || !user.active) {
      return res.status(401).json({ error: 'Invalid username or password.' });
    }

    const match = bcrypt.compareSync(password, user.password_hash);
    if (!match) {
      return res.status(401).json({ error: 'Invalid username or password.' });
    }

    const token = jwt.sign({ id: user.id, username: user.username, role: user.role }, JWT_SECRET, { expiresIn: '24h' });

    const lastLogin = new Date().toISOString();
    executeSql(db, 'UPDATE users SET last_login = ? WHERE id = ?', [lastLogin, user.id]);

    return res.json({
      token,
      user: {
        id: user.id,
        username: user.username,
        name: user.name,
        role: user.role,
        active: Boolean(user.active),
        lastLogin
      }
    });
  });

  router.get('/auth/me', authenticateToken, (req: AuthenticatedRequest, res: Response) => {
    return res.json({ user: req.user });
  });

  // ==========================================
  // PASSWORD & USERNAME RECOVERY (FREE EMAIL)
  // ==========================================

  router.post('/auth/forgot-password', async (req: Request, res: Response) => {
    const { identifier } = req.body;
    if (!identifier || typeof identifier !== 'string' || !identifier.trim()) {
      return res.status(400).json({ error: 'Please enter your account email address or username.' });
    }

    const cleanId = identifier.trim().toLowerCase();
    const db = await getDb();
    const user = queryOne<any>(
      db,
      'SELECT * FROM users WHERE LOWER(username) = ? OR LOWER(email) = ?',
      [cleanId, cleanId]
    );

    if (!user || !user.active) {
      return res.status(404).json({ error: 'No active user account found matching that email or username.' });
    }

    const email = user.email || `${user.username}@finotelyas.com`;
    const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
    const resetId = `pr_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString(); // 15 minutes

    executeSql(
      db,
      'INSERT INTO password_resets (id, user_id, email, otp_code, expires_at, used) VALUES (?, ?, ?, ?, ?, 0)',
      [resetId, user.id, email, otpCode, expiresAt]
    );

    const emailRes = await sendPasswordResetEmail(email, otpCode, user.username);

    // Mask email for display
    const maskedEmail = email.replace(/(.{2})(.*)(?=@)/, '$1***');

    return res.json({
      success: true,
      message: `A 6-digit password reset verification code was sent to ${maskedEmail}`,
      email,
      username: user.username,
      // Provide OTP code in response for demo preview environment testing
      devOtpCode: otpCode,
      previewUrl: emailRes.previewUrl
    });
  });

  router.post('/auth/verify-reset-code', async (req: Request, res: Response) => {
    const { identifier, otpCode } = req.body;
    if (!identifier || !otpCode) {
      return res.status(400).json({ error: 'Username/email and verification code are required.' });
    }

    const cleanId = identifier.trim().toLowerCase();
    const db = await getDb();
    const user = queryOne<any>(
      db,
      'SELECT * FROM users WHERE LOWER(username) = ? OR LOWER(email) = ?',
      [cleanId, cleanId]
    );

    if (!user) {
      return res.status(404).json({ error: 'Account not found.' });
    }

    const now = new Date().toISOString();
    const resetRecord = queryOne<any>(
      db,
      'SELECT * FROM password_resets WHERE user_id = ? AND otp_code = ? AND used = 0 AND expires_at > ? ORDER BY expires_at DESC',
      [user.id, otpCode.trim(), now]
    );

    if (!resetRecord) {
      return res.status(400).json({ error: 'Invalid or expired 6-digit verification code.' });
    }

    return res.json({ success: true, message: 'Verification code confirmed.' });
  });

  router.post('/auth/reset-password', async (req: Request, res: Response) => {
    const { identifier, otpCode, newPassword } = req.body;
    if (!identifier || !otpCode || !newPassword) {
      return res.status(400).json({ error: 'All fields (email/username, code, new password) are required.' });
    }

    if (typeof newPassword !== 'string' || newPassword.trim().length < 6) {
      return res.status(400).json({ error: 'New password must be at least 6 characters long.' });
    }

    const cleanId = identifier.trim().toLowerCase();
    const db = await getDb();
    const user = queryOne<any>(
      db,
      'SELECT * FROM users WHERE LOWER(username) = ? OR LOWER(email) = ?',
      [cleanId, cleanId]
    );

    if (!user) {
      return res.status(404).json({ error: 'Account not found.' });
    }

    const now = new Date().toISOString();
    const resetRecord = queryOne<any>(
      db,
      'SELECT * FROM password_resets WHERE user_id = ? AND otp_code = ? AND used = 0 AND expires_at > ? ORDER BY expires_at DESC',
      [user.id, otpCode.trim(), now]
    );

    if (!resetRecord) {
      return res.status(400).json({ error: 'Invalid or expired 6-digit verification code.' });
    }

    const newHash = bcrypt.hashSync(newPassword.trim(), 10);
    executeSql(db, 'UPDATE users SET password_hash = ? WHERE id = ?', [newHash, user.id]);
    executeSql(db, 'UPDATE password_resets SET used = 1 WHERE id = ?', [resetRecord.id]);

    await logAudit(
      user.id,
      user.name,
      user.role,
      'PASSWORD_RESET',
      'User',
      user.id,
      undefined,
      undefined,
      `User ${user.name} (${user.username}) reset password via email verification code`
    );

    return res.json({ success: true, message: 'Password reset successfully! You can now log in with your new password.' });
  });

  router.post('/auth/forgot-username', async (req: Request, res: Response) => {
    const { email } = req.body;
    if (!email || typeof email !== 'string' || !email.trim()) {
      return res.status(400).json({ error: 'Please enter your registered email address.' });
    }

    const cleanEmail = email.trim().toLowerCase();
    const db = await getDb();
    const user = queryOne<any>(
      db,
      'SELECT * FROM users WHERE LOWER(email) = ? OR LOWER(username) = ?',
      [cleanEmail, cleanEmail]
    );

    if (!user || !user.active) {
      return res.status(404).json({ error: 'No active account found matching that email address.' });
    }

    const userEmail = user.email || `${user.username}@finotelyas.com`;
    const emailRes = await sendForgotUsernameEmail(userEmail, user.username, user.name);

    return res.json({
      success: true,
      message: `An email with your account username (${user.username}) has been sent to ${userEmail}`,
      username: user.username,
      previewUrl: emailRes.previewUrl
    });
  });

  // ==========================================
  // USER MANAGEMENT (OWNER ONLY)
  // ==========================================

  router.get('/users', authenticateToken, requireOwner, async (req: AuthenticatedRequest, res: Response) => {
    const db = await getDb();
    const users = queryAll<any>(db, 'SELECT id, username, name, email, role, active, created_at, last_login FROM users ORDER BY name ASC');
    return res.json(users.map(u => ({
      ...u,
      active: Boolean(u.active),
      createdAt: u.created_at,
      lastLogin: u.last_login
    })));
  });

  router.post('/users', authenticateToken, requireOwner, async (req: AuthenticatedRequest, res: Response) => {
    const { username, name, email, role, password } = req.body;
    if (!username || !name || !role || !password) {
      return res.status(400).json({ error: 'All fields (username, name, role, password) are required.' });
    }

    const db = await getDb();
    const existing = queryOne<any>(db, 'SELECT id FROM users WHERE username = ?', [username.trim()]);
    if (existing) {
      return res.status(400).json({ error: 'Username is already taken.' });
    }

    const id = `u_${Date.now()}`;
    const passwordHash = bcrypt.hashSync(password, 10);
    const createdAt = new Date().toISOString();
    const userEmail = email && typeof email === 'string' ? email.trim() : `${username.trim()}@finotelyas.com`;

    executeSql(
      db,
      'INSERT INTO users (id, username, password_hash, name, email, role, active, created_at) VALUES (?, ?, ?, ?, ?, ?, 1, ?)',
      [id, username.trim(), passwordHash, name.trim(), userEmail, role, createdAt]
    );

    await logAudit(
      req.user!.id,
      req.user!.name,
      req.user!.role,
      'USER_CREATED',
      'User',
      id,
      undefined,
      JSON.stringify({ username, name, email: userEmail, role }),
      `Created new ${role} user: ${name} (${username}) with email ${userEmail}`
    );

    return res.status(201).json({ id, username, name, email: userEmail, role, active: true, createdAt });
  });

  router.put('/users/:id', authenticateToken, requireOwner, async (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;
    const { username, name, email, role, password } = req.body;

    if (!username || !name) {
      return res.status(400).json({ error: 'Username and name are required.' });
    }

    const db = await getDb();
    const existing = queryOne<any>(db, 'SELECT * FROM users WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ error: 'User not found.' });
    }

    // Check duplicate username if changed
    const dup = queryOne<any>(db, 'SELECT id FROM users WHERE username = ? AND id != ?', [username.trim(), id]);
    if (dup) {
      return res.status(400).json({ error: 'Username is already taken by another account.' });
    }

    let passwordHash = existing.password_hash;
    if (password && typeof password === 'string' && password.trim().length > 0) {
      passwordHash = bcrypt.hashSync(password.trim(), 10);
    }

    const updatedRole = role || existing.role;
    const updatedEmail = email && typeof email === 'string' ? email.trim() : existing.email || `${username.trim()}@finotelyas.com`;

    executeSql(
      db,
      'UPDATE users SET username = ?, name = ?, email = ?, role = ?, password_hash = ? WHERE id = ?',
      [username.trim(), name.trim(), updatedEmail, updatedRole, passwordHash, id]
    );

    await logAudit(
      req.user!.id,
      req.user!.name,
      req.user!.role,
      'USER_UPDATED',
      'User',
      id,
      JSON.stringify({ username: existing.username, name: existing.name, email: existing.email }),
      JSON.stringify({ username: username.trim(), name: name.trim(), email: updatedEmail, role: updatedRole }),
      `Updated user account ${name.trim()} (${username.trim()})${password ? ' - Password reset' : ''}`
    );

    return res.json({
      id,
      username: username.trim(),
      name: name.trim(),
      role: updatedRole,
      active: Boolean(existing.active)
    });
  });

  router.patch('/users/:id/toggle', authenticateToken, requireOwner, async (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;
    if (id === req.user!.id) {
      return res.status(400).json({ error: 'You cannot deactivate your own owner account.' });
    }

    const db = await getDb();
    const user = queryOne<any>(db, 'SELECT * FROM users WHERE id = ?', [id]);
    if (!user) {
      return res.status(404).json({ error: 'User not found.' });
    }

    const newActive = user.active ? 0 : 1;
    executeSql(db, 'UPDATE users SET active = ? WHERE id = ?', [newActive, id]);

    await logAudit(
      req.user!.id,
      req.user!.name,
      req.user!.role,
      'USER_STATUS_TOGGLED',
      'User',
      id,
      String(user.active),
      String(newActive),
      `Toggled user ${user.name} active status to ${newActive ? 'Active' : 'Inactive'}`
    );

    return res.json({ id, active: Boolean(newActive) });
  });

  // ==========================================
  // SHOP SETTINGS
  // ==========================================

  router.get('/settings', async (req: Request, res: Response) => {
    const db = await getDb();
    const settings = queryOne<any>(db, 'SELECT * FROM shop_settings LIMIT 1');
    if (!settings) {
      return res.status(404).json({ error: 'Settings not configured.' });
    }
    return res.json({
      shopName: settings.shop_name,
      tagline: settings.tagline,
      phone: settings.phone,
      email: settings.email,
      address: settings.address,
      currencySymbol: settings.currency_symbol,
      defaultMinStock: settings.default_min_stock,
      paymentMethods: JSON.parse(settings.payment_methods || '["Cash", "Bank Transfer"]'),
      receiptHeader: settings.receipt_header,
      receiptFooter: settings.receipt_footer
    });
  });

  router.put('/settings', authenticateToken, requireOwner, async (req: AuthenticatedRequest, res: Response) => {
    const { shopName, tagline, phone, email, address, currencySymbol, defaultMinStock, paymentMethods, receiptHeader, receiptFooter } = req.body;

    const db = await getDb();
    executeSql(
      db,
      `UPDATE shop_settings SET
        shop_name = ?, tagline = ?, phone = ?, email = ?, address = ?, currency_symbol = ?,
        default_min_stock = ?, payment_methods = ?, receipt_header = ?, receipt_footer = ?
       WHERE id = 'set_1'`,
      [
        shopName || 'Debre Tsehay Ethiopian Orthodox Gift Shop',
        tagline || '',
        phone || '',
        email || '',
        address || '',
        currencySymbol || '$',
        defaultMinStock || 5,
        JSON.stringify(paymentMethods || ['Cash', 'Bank Transfer', 'Mobile Pay', 'Card']),
        receiptHeader || '',
        receiptFooter || ''
      ]
    );

    await logAudit(
      req.user!.id,
      req.user!.name,
      req.user!.role,
      'SETTINGS_UPDATED',
      'Settings',
      'set_1',
      undefined,
      JSON.stringify(req.body),
      'Updated shop settings'
    );

    return res.json({ success: true, message: 'Settings updated successfully.' });
  });

  // ==========================================
  // CATEGORIES & SUPPLIERS
  // ==========================================

  router.get('/categories', authenticateToken, async (req: Request, res: Response) => {
    const db = await getDb();
    const categories = queryAll<any>(db, 'SELECT * FROM categories ORDER BY name ASC');
    return res.json(categories);
  });

  router.post('/categories', authenticateToken, requireOwner, async (req: AuthenticatedRequest, res: Response) => {
    const { name, description, icon } = req.body;
    if (!name) return res.status(400).json({ error: 'Category name is required.' });

    const db = await getDb();
    const id = `cat_${Date.now()}`;
    executeSql(db, 'INSERT INTO categories (id, name, description, icon) VALUES (?, ?, ?, ?)', [id, name.trim(), description || '', icon || 'Tag']);

    return res.status(201).json({ id, name, description, icon });
  });

  router.delete('/categories/:id', authenticateToken, requireOwner, async (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;
    const db = await getDb();
    executeSql(db, 'DELETE FROM categories WHERE id = ?', [id]);
    return res.json({ success: true });
  });

  router.get('/suppliers', authenticateToken, requireOwner, async (req: Request, res: Response) => {
    const db = await getDb();
    const suppliers = queryAll<any>(db, 'SELECT * FROM suppliers ORDER BY name ASC');
    return res.json(suppliers.map(s => ({
      id: s.id,
      name: s.name,
      contactPerson: s.contact_person,
      phone: s.phone,
      email: s.email,
      address: s.address,
      notes: s.notes
    })));
  });

  router.post('/suppliers', authenticateToken, requireOwner, async (req: AuthenticatedRequest, res: Response) => {
    const { name, contactPerson, phone, email, address, notes } = req.body;
    if (!name) return res.status(400).json({ error: 'Supplier name is required.' });

    const db = await getDb();
    const id = `sup_${Date.now()}`;
    executeSql(
      db,
      'INSERT INTO suppliers (id, name, contact_person, phone, email, address, notes) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [id, name.trim(), contactPerson || '', phone || '', email || '', address || '', notes || '']
    );

    return res.status(201).json({ id, name, contactPerson, phone, email, address, notes });
  });

  router.put('/suppliers/:id', authenticateToken, requireOwner, async (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;
    const { name, contactPerson, phone, email, address, notes } = req.body;
    if (!name) return res.status(400).json({ error: 'Supplier name is required.' });

    const db = await getDb();
    executeSql(
      db,
      'UPDATE suppliers SET name = ?, contact_person = ?, phone = ?, email = ?, address = ?, notes = ? WHERE id = ?',
      [name.trim(), contactPerson || '', phone || '', email || '', address || '', notes || '', id]
    );

    return res.json({ id, name, contactPerson, phone, email, address, notes });
  });

  router.delete('/suppliers/:id', authenticateToken, requireOwner, async (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;
    const db = await getDb();
    executeSql(db, 'UPDATE products SET supplier_id = NULL WHERE supplier_id = ?', [id]);
    executeSql(db, 'UPDATE purchases SET supplier_id = NULL WHERE supplier_id = ?', [id]);
    executeSql(db, 'DELETE FROM suppliers WHERE id = ?', [id]);
    return res.json({ success: true, message: 'Supplier deleted successfully.' });
  });

  // ==========================================
  // IMAGE UPLOAD & CLOUD STORAGE
  // ==========================================

  const uploadMem = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 10 * 1024 * 1024 } // 10MB
  });

  router.get('/upload-status', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME || process.env.VITE_CLOUDINARY_CLOUD_NAME || '';
    const uploadPreset = process.env.CLOUDINARY_UPLOAD_PRESET || process.env.VITE_CLOUDINARY_UPLOAD_PRESET || '';
    const hasApiKey = !!(process.env.CLOUDINARY_API_KEY || process.env.CLOUDINARY_API_SECRET);

    let cloudinaryStatus = 'NOT_CONFIGURED';
    let message = 'Cloudinary credentials not set in environment. App is using lightweight zero-filesystem fallback for product images.';

    if (cloudName && uploadPreset) {
      cloudinaryStatus = 'CONFIGURED';
      message = `Cloudinary is configured for Cloud Name "${cloudName}" with preset "${uploadPreset}". Direct client & server uploads enabled.`;
    } else if (cloudName) {
      cloudinaryStatus = 'PARTIAL';
      message = `Cloud Name "${cloudName}" is present, but CLOUDINARY_UPLOAD_PRESET is missing. Please set CLOUDINARY_UPLOAD_PRESET in environment variables.`;
    }

    return res.json({
      configured: cloudinaryStatus === 'CONFIGURED',
      status: cloudinaryStatus,
      cloudName: cloudName ? `${cloudName.substring(0, 3)}***` : null,
      uploadPresetConfigured: !!uploadPreset,
      hasApiKey,
      message,
      supportedModes: ['Camera Snapshot', 'Gallery Upload', 'Desktop Drag & Drop', 'Cloudinary Unsigned Upload', 'Fallback Data URL']
    });
  });

  router.post('/upload-signature', authenticateToken, (req: AuthenticatedRequest, res: Response) => {
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME || process.env.VITE_CLOUDINARY_CLOUD_NAME || '';
    const uploadPreset = process.env.CLOUDINARY_UPLOAD_PRESET || process.env.VITE_CLOUDINARY_UPLOAD_PRESET || '';

    return res.json({
      cloudName,
      uploadPreset,
      timestamp: Math.floor(Date.now() / 1000)
    });
  });

  router.post('/upload-image', authenticateToken, uploadMem.single('image'), async (req: AuthenticatedRequest, res: Response) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: 'No image file provided.' });
      }

      const cloudName = process.env.CLOUDINARY_CLOUD_NAME || process.env.VITE_CLOUDINARY_CLOUD_NAME;
      const uploadPreset = process.env.CLOUDINARY_UPLOAD_PRESET || process.env.VITE_CLOUDINARY_UPLOAD_PRESET;

      if (cloudName && uploadPreset) {
        const formData = new FormData();
        const blob = new Blob([req.file.buffer], { type: req.file.mimetype });
        formData.append('file', blob, req.file.originalname);
        formData.append('upload_preset', uploadPreset);

        const cloudRes = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
          method: 'POST',
          body: formData
        });

        if (cloudRes.ok) {
          const cloudData = await cloudRes.json();
          return res.json({
            url: cloudData.secure_url || cloudData.url,
            publicId: cloudData.public_id
          });
        }
      }

      // Fallback: Return light data URL without saving to filesystem or SQL DB binary
      const base64 = req.file.buffer.toString('base64');
      const mime = req.file.mimetype || 'image/jpeg';
      const dataUrl = `data:${mime};base64,${base64}`;

      return res.json({
        url: dataUrl,
        publicId: `img_${Date.now()}`
      });
    } catch (err: any) {
      console.error('Image upload error:', err);
      return res.status(500).json({ error: err.message || 'Failed to upload image.' });
    }
  });

  router.post('/delete-cloud-asset', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
    const { imageUrl } = req.body;
    if (!imageUrl) {
      return res.json({ success: true });
    }

    // Safely log/retire old cloud storage asset
    console.log(`[Cloud Storage] Retired asset URL: ${imageUrl.substring(0, 80)}...`);
    return res.json({ success: true, retiredUrl: imageUrl });
  });

  // ==========================================
  // PRODUCTS
  // ==========================================

  router.get('/products', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
    const db = await getDb();
    const rawProducts = queryAll<any>(
      db,
      `SELECT p.*, c.name as category_name, s.name as supplier_name
       FROM products p
       LEFT JOIN categories c ON p.category_id = c.id
       LEFT JOIN suppliers s ON p.supplier_id = s.id
       ORDER BY p.name ASC`
    );

    const isOwner = req.user?.role === 'OWNER';

    const products = rawProducts.map(p => {
      const baseProduct = {
        id: p.id,
        name: p.name,
        sku: p.sku,
        barcode: p.barcode,
        categoryId: p.category_id,
        categoryName: p.category_name,
        description: p.description,
        sellingPrice: p.selling_price,
        currentQuantity: p.current_quantity,
        minStockLevel: p.min_stock_level,
        imageUrl: p.image_url,
        status: p.status,
        createdAt: p.created_at,
        updatedAt: p.updated_at
      };

      if (isOwner) {
        return {
          ...baseProduct,
          purchaseCost: p.purchase_cost,
          supplierId: p.supplier_id,
          supplierName: p.supplier_name
        };
      }

      // CASHIERS MUST NEVER SEE PURCHASE COST OR SUPPLIER PRIVILEGED INFO
      return baseProduct;
    });

    return res.json(products);
  });

  router.post('/products', authenticateToken, requireOwner, async (req: AuthenticatedRequest, res: Response) => {
    const { name, sku, barcode, categoryId, description, purchaseCost, sellingPrice, minStockLevel, supplierId, imageUrl, initialQuantity, currentQuantity } = req.body;

    if (!name || !sku || !barcode || !categoryId || purchaseCost === undefined || sellingPrice === undefined) {
      return res.status(400).json({ error: 'Name, SKU, barcode, category, purchase cost, and selling price are required.' });
    }

    const initQty = Math.max(0, parseInt(initialQuantity ?? currentQuantity ?? 0, 10) || 0);

    const db = await getDb();

    // Check SKU or Barcode duplicate
    const dup = queryOne<any>(db, 'SELECT id FROM products WHERE sku = ? OR barcode = ?', [sku.trim(), barcode.trim()]);
    if (dup) {
      return res.status(400).json({ error: 'A product with this SKU or Barcode already exists.' });
    }

    const id = `prod_${Date.now()}`;
    const now = new Date().toISOString();

    executeSql(
      db,
      `INSERT INTO products (id, name, sku, barcode, category_id, description, purchase_cost, selling_price, current_quantity, min_stock_level, supplier_id, image_url, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'ACTIVE', ?, ?)`,
      [
        id,
        name.trim(),
        sku.trim(),
        barcode.trim(),
        categoryId,
        description || '',
        Number(purchaseCost),
        Number(sellingPrice),
        initQty,
        Number(minStockLevel) || 5,
        supplierId || null,
        imageUrl || '',
        now,
        now
      ]
    );

    // If initial quantity was specified, record inventory movement
    if (initQty > 0) {
      const movId = `mov_init_${Date.now()}`;
      executeSql(
        db,
        `INSERT INTO inventory_movements (id, product_id, product_name, type, quantity_change, previous_quantity, new_quantity, reason, reference_id, user_id, user_name, created_at)
         VALUES (?, ?, ?, 'INITIAL_STOCK', ?, 0, ?, 'Initial catalog stock entry', ?, ?, ?, ?)`,
        [
          movId,
          id,
          name.trim(),
          initQty,
          initQty,
          `INIT-${Date.now().toString().slice(-6)}`,
          req.user!.id,
          req.user!.name,
          now
        ]
      );
    }

    await logAudit(
      req.user!.id,
      req.user!.name,
      req.user!.role,
      'PRODUCT_CREATED',
      'Product',
      id,
      undefined,
      JSON.stringify({ name, sku, barcode, purchaseCost, sellingPrice, initialQuantity: initQty }),
      `Created product: ${name} (SKU: ${sku}, Initial Stock: ${initQty})`
    );

    return res.status(201).json({ id, name, sku, barcode, currentQuantity: initQty, status: 'ACTIVE' });
  });

  router.put('/products/:id', authenticateToken, requireOwner, async (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;
    const { name, sku, barcode, categoryId, description, purchaseCost, sellingPrice, minStockLevel, supplierId, imageUrl, status } = req.body;

    const db = await getDb();
    const existing = queryOne<any>(db, 'SELECT * FROM products WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ error: 'Product not found.' });
    }

    const now = new Date().toISOString();
    executeSql(
      db,
      `UPDATE products SET
        name = ?, sku = ?, barcode = ?, category_id = ?, description = ?,
        purchase_cost = ?, selling_price = ?, min_stock_level = ?, supplier_id = ?,
        image_url = ?, status = ?, updated_at = ?
       WHERE id = ?`,
      [
        name,
        sku,
        barcode,
        categoryId,
        description || '',
        Number(purchaseCost),
        Number(sellingPrice),
        Number(minStockLevel),
        supplierId || null,
        imageUrl || '',
        status || 'ACTIVE',
        now,
        id
      ]
    );

    await logAudit(
      req.user!.id,
      req.user!.name,
      req.user!.role,
      'PRODUCT_UPDATED',
      'Product',
      id,
      JSON.stringify({ sellingPrice: existing.selling_price, purchaseCost: existing.purchase_cost, status: existing.status }),
      JSON.stringify({ sellingPrice, purchaseCost, status }),
      `Updated product: ${name}`
    );

    return res.json({ success: true });
  });

  // Controlled Stock Adjustment with Reason (Owner Only)
  router.patch('/products/:id/stock-adjust', authenticateToken, requireOwner, async (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;
    const { newQuantity, reason, adjustmentType } = req.body; // type: STOCK_ADJUSTMENT | DAMAGED | LOST | CORRECTION

    if (newQuantity === undefined || !reason || !reason.trim()) {
      return res.status(400).json({ error: 'Target quantity and explicit adjustment reason are required.' });
    }

    const db = await getDb();
    const product = queryOne<any>(db, 'SELECT * FROM products WHERE id = ?', [id]);
    if (!product) {
      return res.status(404).json({ error: 'Product not found.' });
    }

    const prevQty = product.current_quantity;
    const targetQty = Math.max(0, parseInt(newQuantity, 10));
    const qtyChange = targetQty - prevQty;

    if (qtyChange === 0) {
      return res.status(400).json({ error: 'New quantity is identical to current stock level.' });
    }

    const now = new Date().toISOString();
    executeSql(db, 'UPDATE products SET current_quantity = ?, updated_at = ? WHERE id = ?', [targetQty, now, id]);

    // Record Inventory Movement
    const movId = `mov_adj_${Date.now()}`;
    executeSql(
      db,
      `INSERT INTO inventory_movements (id, product_id, product_name, type, quantity_change, previous_quantity, new_quantity, reason, reference_id, user_id, user_name, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        movId,
        id,
        product.name,
        adjustmentType || 'STOCK_ADJUSTMENT',
        qtyChange,
        prevQty,
        targetQty,
        reason.trim(),
        `ADJ-${Date.now().toString().slice(-6)}`,
        req.user!.id,
        req.user!.name,
        now
      ]
    );

    await logAudit(
      req.user!.id,
      req.user!.name,
      req.user!.role,
      'STOCK_ADJUSTMENT',
      'Product',
      id,
      String(prevQty),
      String(targetQty),
      `Adjusted stock for ${product.name} from ${prevQty} to ${targetQty}. Reason: ${reason}`
    );

    return res.json({ id, currentQuantity: targetQty, quantityChange: qtyChange });
  });

  // ==========================================
  // PURCHASES & APPROVAL WORKFLOW
  // ==========================================

  router.get('/purchases', authenticateToken, requireOwner, async (req: Request, res: Response) => {
    const db = await getDb();
    const purchases = queryAll<any>(
      db,
      `SELECT p.*, s.name as supplier_name
       FROM purchases p
       LEFT JOIN suppliers s ON p.supplier_id = s.id
       ORDER BY p.purchase_date DESC, p.id DESC`
    );

    const result = [];
    for (const pur of purchases) {
      const items = queryAll<any>(
        db,
        'SELECT * FROM purchase_items WHERE purchase_id = ?',
        [pur.id]
      );
      result.push({
        id: pur.id,
        purchaseNumber: pur.purchase_number,
        supplierId: pur.supplier_id,
        supplierName: pur.supplier_name,
        purchaseDate: pur.purchase_date,
        status: pur.status,
        paymentMethod: pur.payment_method,
        invoiceNumber: pur.invoice_number,
        notes: pur.notes,
        createdById: pur.created_by_id,
        createdByName: pur.created_by_name,
        approvedById: pur.approved_by_id,
        approvedByName: pur.approved_by_name,
        approvedAt: pur.approved_at,
        totalCost: pur.total_cost,
        items: items.map(i => ({
          id: i.id,
          purchaseId: i.purchase_id,
          productId: i.product_id,
          productName: i.product_name,
          quantity: i.quantity,
          unitCost: i.unit_cost,
          totalCost: i.total_cost
        }))
      });
    }

    return res.json(result);
  });

  // Register New Purchase (Status = PENDING). DOES NOT INCREASE SELLABLE STOCK YET!
  router.post('/purchases', authenticateToken, requireOwner, async (req: AuthenticatedRequest, res: Response) => {
    const { supplierId, purchaseDate, paymentMethod, invoiceNumber, notes, items } = req.body;

    if (!supplierId || !items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Supplier and at least one purchase item are required.' });
    }

    const db = await getDb();
    const purchaseId = `pur_${Date.now()}`;
    const purchaseNumber = `PO-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

    let calculatedTotal = 0;
    const parsedItems: any[] = [];

    for (const item of items) {
      const qty = parseInt(item.quantity, 10);
      const unitCost = parseFloat(item.unitCost);
      if (isNaN(qty) || qty <= 0 || isNaN(unitCost) || unitCost < 0) {
        return res.status(400).json({ error: 'Invalid item quantity or unit cost.' });
      }

      const product = queryOne<any>(db, 'SELECT id, name FROM products WHERE id = ?', [item.productId]);
      if (!product) {
        return res.status(400).json({ error: `Product ID ${item.productId} not found.` });
      }

      const totalItemCost = qty * unitCost;
      calculatedTotal += totalItemCost;

      parsedItems.push({
        id: `puritem_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
        productId: product.id,
        productName: product.name,
        quantity: qty,
        unitCost,
        totalCost: totalItemCost
      });
    }

    const pDate = purchaseDate || new Date().toISOString().split('T')[0];

    // Insert Purchase in PENDING state
    executeSql(
      db,
      `INSERT INTO purchases (id, purchase_number, supplier_id, purchase_date, status, payment_method, invoice_number, notes, created_by_id, created_by_name, total_cost)
       VALUES (?, ?, ?, ?, 'PENDING', ?, ?, ?, ?, ?, ?)`,
      [
        purchaseId,
        purchaseNumber,
        supplierId,
        pDate,
        paymentMethod || 'Bank Transfer',
        invoiceNumber || '',
        notes || '',
        req.user!.id,
        req.user!.name,
        calculatedTotal
      ]
    );

    for (const item of parsedItems) {
      executeSql(
        db,
        `INSERT INTO purchase_items (id, purchase_id, product_id, product_name, quantity, unit_cost, total_cost)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [item.id, purchaseId, item.productId, item.productName, item.quantity, item.unitCost, item.totalCost]
      );
    }

    await logAudit(
      req.user!.id,
      req.user!.name,
      req.user!.role,
      'PURCHASE_REGISTERED',
      'Purchase',
      purchaseId,
      undefined,
      'PENDING',
      `Registered purchase order ${purchaseNumber} totaling $${calculatedTotal.toFixed(2)} (Awaiting Owner Approval)`
    );

    return res.status(201).json({
      id: purchaseId,
      purchaseNumber,
      status: 'PENDING',
      totalCost: calculatedTotal,
      message: 'Purchase order registered successfully as PENDING. Owner approval is required before stock is updated.'
    });
  });

  // APPROVE Purchase Order -> INCREASES STOCK & MAKES AVAILABLE TO POS
  router.post('/purchases/:id/approve', authenticateToken, requireOwner, async (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;
    const db = await getDb();

    const purchase = queryOne<any>(db, 'SELECT * FROM purchases WHERE id = ?', [id]);
    if (!purchase) {
      return res.status(404).json({ error: 'Purchase order not found.' });
    }

    if (purchase.status !== 'PENDING') {
      return res.status(400).json({ error: `Cannot approve purchase with status '${purchase.status}'.` });
    }

    const items = queryAll<any>(db, 'SELECT * FROM purchase_items WHERE purchase_id = ?', [id]);
    const now = new Date().toISOString();

    try {
      db.run('BEGIN TRANSACTION;');

      // Perform Stock Increase and Moving Weighted Average Cost calculation for each approved product
      for (const item of items) {
        const product = queryOne<any>(db, 'SELECT * FROM products WHERE id = ?', [item.product_id]);
        if (product) {
          // Calculate and update the moving weighted average cost and stock quantity
          const costingResult = calculateAndUpdateMovingAverageCost(
            db,
            product.id,
            item.quantity,
            item.unit_cost,
            now
          );

          if (costingResult) {
            // Record Inventory Movement
            executeSql(
              db,
              `INSERT INTO inventory_movements (id, product_id, product_name, type, quantity_change, previous_quantity, new_quantity, reason, reference_id, user_id, user_name, created_at)
               VALUES (?, ?, ?, 'PURCHASE_APPROVED', ?, ?, ?, ?, ?, ?, ?, ?)`,
              [
                `mov_pur_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
                product.id,
                product.name,
                item.quantity,
                costingResult.previousQuantity,
                costingResult.newQuantity,
                `Approved Purchase ${purchase.purchase_number}`,
                purchase.purchase_number,
                req.user!.id,
                req.user!.name,
                now
              ]
            );
          }
        }
      }

      // Update Purchase status
      executeSql(
        db,
        `UPDATE purchases SET status = 'APPROVED', approved_by_id = ?, approved_by_name = ?, approved_at = ? WHERE id = ?`,
        [req.user!.id, req.user!.name, now, id]
      );

      db.run('COMMIT;');
      saveDbToDisk(db);
    } catch (err) {
      try { db.run('ROLLBACK;'); } catch (_) {}
      console.error('Purchase Approval Transaction Error:', err);
      return res.status(500).json({ error: 'Failed to approve purchase order. Transaction rolled back.' });
    }

    await logAudit(
      req.user!.id,
      req.user!.name,
      req.user!.role,
      'PURCHASE_APPROVED',
      'Purchase',
      id,
      'PENDING',
      'APPROVED',
      `Approved purchase ${purchase.purchase_number}. Stock increased and goods made available for POS sale.`
    );

    return res.json({
      success: true,
      message: `Purchase order ${purchase.purchase_number} approved! Stock has been updated and items are now available for sale.`
    });
  });

  // REJECT or CANCEL Purchase
  router.post('/purchases/:id/reject', authenticateToken, requireOwner, async (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;
    const db = await getDb();
    const purchase = queryOne<any>(db, 'SELECT * FROM purchases WHERE id = ?', [id]);
    if (!purchase) return res.status(404).json({ error: 'Purchase order not found.' });

    if (purchase.status === 'REJECTED' || purchase.status === 'CANCELLED') {
      return res.status(400).json({ error: `Purchase order ${purchase.purchase_number} is already rejected or cancelled.` });
    }

    const previousStatus = purchase.status;
    const now = new Date().toISOString();

    if (previousStatus === 'APPROVED') {
      // Safely reverse stock additions from the approved purchase
      const items = queryAll<any>(db, 'SELECT * FROM purchase_items WHERE purchase_id = ?', [id]);
      try {
        db.run('BEGIN TRANSACTION;');

        for (const item of items) {
          const product = queryOne<any>(db, 'SELECT * FROM products WHERE id = ?', [item.product_id]);
          if (product) {
            const currentQty = product.current_quantity || 0;
            const newQty = Math.max(0, currentQty - item.quantity);
            const change = newQty - currentQty; // negative or 0

            executeSql(
              db,
              'UPDATE products SET current_quantity = ?, updated_at = ? WHERE id = ?',
              [newQty, now, product.id]
            );

            // Record stock reversal inventory movement
            const movId = `mov_cancel_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
            executeSql(
              db,
              `INSERT INTO inventory_movements (id, product_id, product_name, type, quantity_change, previous_quantity, new_quantity, reason, reference_id, user_id, user_name, created_at)
               VALUES (?, ?, ?, 'CORRECTION', ?, ?, ?, ?, ?, ?, ?, ?)`,
              [
                movId,
                product.id,
                product.name,
                change,
                currentQty,
                newQty,
                `Purchase ${purchase.purchase_number} cancelled/rejected after approval`,
                purchase.purchase_number,
                req.user!.id,
                req.user!.name,
                now
              ]
            );
          }
        }

        executeSql(db, "UPDATE purchases SET status = 'REJECTED' WHERE id = ?", [id]);
        db.run('COMMIT;');
        saveDbToDisk(db);
      } catch (err: any) {
        try { db.run('ROLLBACK;'); } catch (_) {}
        console.error('Error rejecting approved purchase:', err);
        return res.status(500).json({ error: 'Failed to reject approved purchase: ' + err.message });
      }
    } else {
      // PENDING status
      executeSql(db, "UPDATE purchases SET status = 'REJECTED' WHERE id = ?", [id]);
    }

    await logAudit(
      req.user!.id,
      req.user!.name,
      req.user!.role,
      'PURCHASE_REJECTED',
      'Purchase',
      id,
      previousStatus,
      'REJECTED',
      `Rejected purchase order ${purchase.purchase_number}${previousStatus === 'APPROVED' ? ' (Stock reversed)' : ''}`
    );

    return res.json({
      success: true,
      message: previousStatus === 'APPROVED'
        ? `Approved purchase order ${purchase.purchase_number} has been rejected and product stock has been reversed.`
        : `Purchase order ${purchase.purchase_number} rejected.`
    });
  });

  // ==========================================
  // INVENTORY MOVEMENTS (OWNER ONLY)
  // ==========================================

  router.get('/inventory/movements', authenticateToken, requireOwner, async (req: Request, res: Response) => {
    const db = await getDb();
    const movements = queryAll<any>(
      db,
      `SELECT * FROM inventory_movements ORDER BY created_at DESC LIMIT 300`
    );
    return res.json(movements.map(m => ({
      id: m.id,
      productId: m.product_id,
      productName: m.product_name,
      type: m.type,
      quantityChange: m.quantity_change,
      previousQuantity: m.previous_quantity,
      newQuantity: m.new_quantity,
      reason: m.reason,
      referenceId: m.reference_id,
      userId: m.user_id,
      userName: m.user_name,
      createdAt: m.created_at
    })));
  });

  // ==========================================
  // POS & SALES (ATOMIC TRANSACTIONS)
  // ==========================================

  router.post('/sales', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
    const { items, paymentMethod, paymentReference, discount, notes } = req.body;

    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Cart is empty. Please add items before completing sale.' });
    }

    return withSaleLock(async () => {
      const db = await getDb();
      const now = new Date().toISOString();
      const saleId = `sale_${Date.now()}`;
      const saleNumber = `SL-${Date.now().toString().slice(-6)}`;

      let calculatedSubtotal = 0;
      let totalCogs = 0;
      const saleItemsToInsert: any[] = [];
      const stockUpdates: { productId: string; productName: string; prevQty: number; newQty: number; change: number }[] = [];

      try {
        db.run('BEGIN TRANSACTION;');

        // Backend validation of price, stock, active status inside atomic lock transaction
        for (const item of items) {
          const requestedQty = parseInt(item.quantity, 10);
          if (isNaN(requestedQty) || requestedQty <= 0) {
            db.run('ROLLBACK;');
            return res.status(400).json({ error: 'Invalid item quantity.' });
          }

          const product = queryOne<any>(db, 'SELECT * FROM products WHERE id = ?', [item.productId]);
          if (!product) {
            db.run('ROLLBACK;');
            return res.status(404).json({ error: `Product "${item.productName || item.productId}" not found.` });
          }

          if (product.status !== 'ACTIVE') {
            db.run('ROLLBACK;');
            return res.status(400).json({ error: `Product "${product.name}" is inactive and cannot be sold.` });
          }

          if (product.current_quantity < requestedQty) {
            db.run('ROLLBACK;');
            return res.status(400).json({
              error: `Insufficient stock for "${product.name}". Available: ${product.current_quantity}, Requested: ${requestedQty}`
            });
          }

          const sellingPrice = product.selling_price;
          const purchaseCost = product.purchase_cost;
          const lineSubtotal = requestedQty * sellingPrice;
          const lineCogs = requestedQty * purchaseCost;

          calculatedSubtotal += lineSubtotal;
          totalCogs += lineCogs;

          stockUpdates.push({
            productId: product.id,
            productName: product.name,
            prevQty: product.current_quantity,
            newQty: product.current_quantity - requestedQty,
            change: -requestedQty
          });

          saleItemsToInsert.push({
            id: `sitem_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
            saleId,
            productId: product.id,
            productName: product.name,
            quantity: requestedQty,
            unitSellingPrice: sellingPrice,
            unitPurchaseCost: purchaseCost,
            totalSellingPrice: lineSubtotal,
            totalPurchaseCost: lineCogs
          });
        }

        const discountAmount = Math.max(0, parseFloat(discount) || 0);
        const totalAmount = Math.max(0, calculatedSubtotal - discountAmount);
        const grossProfit = totalAmount - totalCogs;

        // 1. Insert Sale record
        db.run(
          `INSERT INTO sales (id, sale_number, sale_date, cashier_id, cashier_name, subtotal, discount, total_amount, cogs_amount, gross_profit, payment_method, payment_reference, status, notes)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'COMPLETED', ?)`,
          [
            saleId,
            saleNumber,
            now,
            req.user!.id,
            req.user!.name,
            calculatedSubtotal,
            discountAmount,
            totalAmount,
            totalCogs,
            grossProfit,
            paymentMethod || 'Cash',
            paymentReference || '',
            notes || ''
          ]
        );

        // 2. Insert Sale Items
        for (const si of saleItemsToInsert) {
          db.run(
            `INSERT INTO sale_items (id, sale_id, product_id, product_name, quantity, unit_selling_price, unit_purchase_cost, total_selling_price, total_purchase_cost)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              si.id,
              si.saleId,
              si.productId,
              si.productName,
              si.quantity,
              si.unitSellingPrice,
              si.unitPurchaseCost,
              si.totalSellingPrice,
              si.totalPurchaseCost
            ]
          );
        }

        // 3. Update Inventory Stock and record Movements
        for (const su of stockUpdates) {
          db.run('UPDATE products SET current_quantity = ?, updated_at = ? WHERE id = ?', [su.newQty, now, su.productId]);

          db.run(
            `INSERT INTO inventory_movements (id, product_id, product_name, type, quantity_change, previous_quantity, new_quantity, reason, reference_id, user_id, user_name, created_at)
             VALUES (?, ?, ?, 'SALE', ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              `mov_sale_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
              su.productId,
              su.productName,
              su.change,
              su.prevQty,
              su.newQty,
              `POS Sale ${saleNumber}`,
              saleNumber,
              req.user!.id,
              req.user!.name,
              now
            ]
          );
        }

        db.run('COMMIT;');
        saveDbToDisk(db);

        // 4. Audit Log
        await logAudit(
          req.user!.id,
          req.user!.name,
          req.user!.role,
          'SALE_COMPLETED',
          'Sale',
          saleId,
          undefined,
          String(totalAmount),
          `Completed POS sale ${saleNumber} totaling $${totalAmount.toFixed(2)} (${paymentMethod})`
        );

        return res.status(201).json({
          id: saleId,
          saleNumber,
          saleDate: now,
          cashierName: req.user!.name,
          subtotal: calculatedSubtotal,
          discount: discountAmount,
          totalAmount,
          paymentMethod,
          items: saleItemsToInsert.map(i => ({
            productId: i.productId,
            productName: i.productName,
            quantity: i.quantity,
            unitSellingPrice: i.unitSellingPrice,
            totalSellingPrice: i.totalSellingPrice
          }))
        });
      } catch (err: any) {
        try { db.run('ROLLBACK;'); } catch (_) {}
        console.error('POS Sale Transaction Error:', err);
        return res.status(500).json({
          error: 'Something went wrong while completing the sale. The sale was not completed. Please try again.'
        });
      }
    });
  });

  router.get('/sales', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
    const db = await getDb();
    const isOwner = req.user!.role === 'OWNER';
    const { paymentMethod, startDate, endDate } = req.query;

    let conditions: string[] = [];
    let params: any[] = [];

    if (!isOwner) {
      conditions.push('cashier_id = ?');
      params.push(req.user!.id);
    }

    if (paymentMethod && paymentMethod !== 'ALL') {
      conditions.push('payment_method = ?');
      params.push(paymentMethod);
    }

    if (startDate) {
      conditions.push('sale_date >= ?');
      params.push(`${startDate}T00:00:00.000Z`);
    }

    if (endDate) {
      conditions.push('sale_date <= ?');
      params.push(`${endDate}T23:59:59.999Z`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const query = `SELECT * FROM sales ${whereClause} ORDER BY sale_date DESC LIMIT 300`;

    const rawSales = queryAll<any>(db, query, params);

    const result = [];
    for (const s of rawSales) {
      const items = queryAll<any>(db, 'SELECT * FROM sale_items WHERE sale_id = ?', [s.id]);

      const baseSale = {
        id: s.id,
        saleNumber: s.sale_number,
        saleDate: s.sale_date,
        cashierId: s.cashier_id,
        cashierName: s.cashier_name,
        subtotal: s.subtotal,
        discount: s.discount,
        totalAmount: s.total_amount,
        paymentMethod: s.payment_method,
        paymentReference: s.payment_reference,
        status: s.status,
        notes: s.notes,
        items: items.map(i => ({
          id: i.id,
          productId: i.product_id,
          productName: i.product_name,
          quantity: i.quantity,
          unitSellingPrice: i.unit_selling_price,
          totalSellingPrice: i.total_selling_price
        }))
      };

      if (isOwner) {
        result.push({
          ...baseSale,
          cogsAmount: s.cogs_amount,
          grossProfit: s.gross_profit
        });
      } else {
        result.push(baseSale);
      }
    }

    return res.json(result);
  });

  // REFUND / VOID SALE (OWNER ONLY)
  router.post('/sales/:id/refund', authenticateToken, requireOwner, async (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;
    const { reason } = req.body;

    if (!reason || !reason.trim()) {
      return res.status(400).json({ error: 'Reason for refund or void is required.' });
    }

    const db = await getDb();
    const sale = queryOne<any>(db, 'SELECT * FROM sales WHERE id = ?', [id]);
    if (!sale) return res.status(404).json({ error: 'Sale record not found.' });

    if (sale.status === 'REFUNDED') {
      return res.status(400).json({ error: 'This sale has already been refunded.' });
    }

    const items = queryAll<any>(db, 'SELECT * FROM sale_items WHERE sale_id = ?', [id]);
    const now = new Date().toISOString();

    // Restore inventory stock
    for (const item of items) {
      const product = queryOne<any>(db, 'SELECT * FROM products WHERE id = ?', [item.product_id]);
      if (product) {
        const prevQty = product.current_quantity;
        const newQty = prevQty + item.quantity;

        executeSql(db, 'UPDATE products SET current_quantity = ?, updated_at = ? WHERE id = ?', [newQty, now, product.id]);

        executeSql(
          db,
          `INSERT INTO inventory_movements (id, product_id, product_name, type, quantity_change, previous_quantity, new_quantity, reason, reference_id, user_id, user_name, created_at)
           VALUES (?, ?, ?, 'REFUND', ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            `mov_ref_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
            product.id,
            product.name,
            item.quantity,
            prevQty,
            newQty,
            `Refund Sale ${sale.sale_number}: ${reason.trim()}`,
            sale.sale_number,
            req.user!.id,
            req.user!.name,
            now
          ]
        );
      }
    }

    executeSql(db, "UPDATE sales SET status = 'REFUNDED' WHERE id = ?", [id]);

    await logAudit(
      req.user!.id,
      req.user!.name,
      req.user!.role,
      'SALE_REFUNDED',
      'Sale',
      id,
      'COMPLETED',
      'REFUNDED',
      `Refunded sale ${sale.sale_number} ($${sale.total_amount.toFixed(2)}). Reason: ${reason}`
    );

    return res.json({ success: true, message: `Sale ${sale.sale_number} has been refunded and items restored to inventory.` });
  });

  // ==========================================
  // EXPENSES (OWNER ONLY)
  // ==========================================

  router.get('/expenses', authenticateToken, requireOwner, async (req: Request, res: Response) => {
    const db = await getDb();
    const expenses = queryAll<any>(
      db,
      `SELECT e.*, c.name as category_name
       FROM expenses e
       LEFT JOIN expense_categories c ON e.category_id = c.id
       ORDER BY e.expense_date DESC, e.id DESC`
    );

    return res.json(expenses.map(e => ({
      id: e.id,
      expenseNumber: e.expense_number,
      categoryId: e.category_id,
      categoryName: e.category_name,
      amount: e.amount,
      expenseDate: e.expense_date,
      paymentMethod: e.payment_method,
      description: e.description,
      receiptRef: e.receipt_ref,
      createdById: e.created_by_id,
      createdByName: e.created_by_name,
      createdAt: e.created_at
    })));
  });

  router.post('/expenses', authenticateToken, requireOwner, async (req: AuthenticatedRequest, res: Response) => {
    const { categoryId, amount, expenseDate, paymentMethod, description, receiptRef } = req.body;

    if (!categoryId || amount === undefined || !description) {
      return res.status(400).json({ error: 'Expense category, amount, and description are required.' });
    }

    const parsedAmount = parseFloat(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      return res.status(400).json({ error: 'Valid positive expense amount is required.' });
    }

    const db = await getDb();
    const id = `exp_${Date.now()}`;
    const expenseNumber = `EXP-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const eDate = expenseDate || new Date().toISOString().split('T')[0];
    const createdAt = new Date().toISOString();

    executeSql(
      db,
      `INSERT INTO expenses (id, expense_number, category_id, amount, expense_date, payment_method, description, receipt_ref, created_by_id, created_by_name, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        expenseNumber,
        categoryId,
        parsedAmount,
        eDate,
        paymentMethod || 'Cash',
        description.trim(),
        receiptRef || '',
        req.user!.id,
        req.user!.name,
        createdAt
      ]
    );

    await logAudit(
      req.user!.id,
      req.user!.name,
      req.user!.role,
      'EXPENSE_CREATED',
      'Expense',
      id,
      undefined,
      String(parsedAmount),
      `Recorded operating expense ${expenseNumber}: ${description} ($${parsedAmount.toFixed(2)})`
    );

    return res.status(201).json({ id, expenseNumber, amount: parsedAmount, expenseDate: eDate });
  });

  router.get('/expense-categories', authenticateToken, requireOwner, async (req: Request, res: Response) => {
    const db = await getDb();
    const categories = queryAll<any>(db, 'SELECT * FROM expense_categories ORDER BY name ASC');
    return res.json(categories);
  });

  router.post('/expense-categories', authenticateToken, requireOwner, async (req: AuthenticatedRequest, res: Response) => {
    const { name, description } = req.body;
    if (!name) return res.status(400).json({ error: 'Category name is required.' });

    const db = await getDb();
    const id = `expcat_${Date.now()}`;
    executeSql(db, 'INSERT INTO expense_categories (id, name, description) VALUES (?, ?, ?)', [id, name.trim(), description || '']);

    return res.status(201).json({ id, name, description });
  });

  router.put('/expense-categories/:id', authenticateToken, requireOwner, async (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;
    const { name, description } = req.body;
    if (!name) return res.status(400).json({ error: 'Category name is required.' });

    const db = await getDb();
    executeSql(
      db,
      'UPDATE expense_categories SET name = ?, description = ? WHERE id = ?',
      [name.trim(), description || '', id]
    );

    return res.json({ id, name, description });
  });

  router.delete('/expense-categories/:id', authenticateToken, requireOwner, async (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;
    const db = await getDb();
    executeSql(db, 'UPDATE expenses SET category_id = NULL WHERE category_id = ?', [id]);
    executeSql(db, 'DELETE FROM expense_categories WHERE id = ?', [id]);
    return res.json({ success: true, message: 'Expense category deleted.' });
  });

  // ==========================================
  // DASHBOARD & FINANCIAL REPORTS (OWNER ONLY)
  // ==========================================

  router.get('/reports/dashboard', authenticateToken, requireOwner, async (req: Request, res: Response) => {
    const db = await getDb();
    const todayStr = new Date().toISOString().split('T')[0];

    // Today's completed sales
    const todaySalesData = queryAll<any>(
      db,
      "SELECT total_amount, cogs_amount, gross_profit FROM sales WHERE status = 'COMPLETED' AND sale_date LIKE ?",
      [`${todayStr}%`]
    );

    let todaySales = 0;
    let todayCogs = 0;
    let todayGrossProfit = 0;

    for (const s of todaySalesData) {
      todaySales += s.total_amount;
      todayCogs += s.cogs_amount;
      todayGrossProfit += s.gross_profit;
    }

    // Today's total items sold
    const todayItemsSoldData = queryOne<any>(
      db,
      `SELECT SUM(si.quantity) as total_qty
       FROM sale_items si
       JOIN sales s ON si.sale_id = s.id
       WHERE s.status = 'COMPLETED' AND s.sale_date LIKE ?`,
      [`${todayStr}%`]
    );
    const todayProductsSold = todayItemsSoldData?.total_qty || 0;

    // Today's operating expenses
    const todayExpensesData = queryOne<any>(
      db,
      'SELECT SUM(amount) as total_exp FROM expenses WHERE expense_date = ?',
      [todayStr]
    );
    const todayExpenses = todayExpensesData?.total_exp || 0;
    const todayNetProfit = todayGrossProfit - todayExpenses;

    // Stock alerts
    const lowStockCountData = queryOne<any>(
      db,
      "SELECT COUNT(*) as cnt FROM products WHERE current_quantity <= min_stock_level AND current_quantity > 0 AND status = 'ACTIVE'"
    );
    const outOfStockCountData = queryOne<any>(
      db,
      "SELECT COUNT(*) as cnt FROM products WHERE current_quantity = 0 AND status = 'ACTIVE'"
    );

    // Pending Purchases count
    const pendingPurchasesCountData = queryOne<any>(
      db,
      "SELECT COUNT(*) as cnt FROM purchases WHERE status = 'PENDING'"
    );

    // Recent Sales
    const recentSales = queryAll<any>(db, 'SELECT * FROM sales ORDER BY sale_date DESC LIMIT 5');

    // Recent Expenses
    const recentExpenses = queryAll<any>(
      db,
      `SELECT e.*, c.name as category_name
       FROM expenses e
       LEFT JOIN expense_categories c ON e.category_id = c.id
       ORDER BY e.expense_date DESC LIMIT 5`
    );

    // Top Products by sales
    const topProductsRaw = queryAll<any>(
      db,
      `SELECT si.product_id, si.product_name, SUM(si.quantity) as units_sold, SUM(si.total_selling_price) as revenue, SUM(si.total_selling_price - si.total_purchase_cost) as gross_profit
       FROM sale_items si
       JOIN sales s ON si.sale_id = s.id
       WHERE s.status = 'COMPLETED'
       GROUP BY si.product_id
       ORDER BY units_sold DESC LIMIT 5`
    );

    return res.json({
      todaySales,
      todayProductsSold,
      todayGrossProfit,
      todayExpenses,
      todayNetProfit,
      lowStockCount: lowStockCountData?.cnt || 0,
      outOfStockCount: outOfStockCountData?.cnt || 0,
      pendingPurchasesCount: pendingPurchasesCountData?.cnt || 0,
      recentSales: recentSales.map(s => ({
        id: s.id,
        saleNumber: s.sale_number,
        saleDate: s.sale_date,
        totalAmount: s.total_amount,
        paymentMethod: s.payment_method,
        cashierName: s.cashier_name
      })),
      recentExpenses: recentExpenses.map(e => ({
        id: e.id,
        expenseNumber: e.expense_number,
        amount: e.amount,
        expenseDate: e.expense_date,
        categoryName: e.category_name,
        description: e.description
      })),
      topProducts: topProductsRaw.map(tp => ({
        productId: tp.product_id,
        productName: tp.product_name,
        unitsSold: tp.units_sold,
        revenue: tp.revenue,
        grossProfit: tp.gross_profit
      }))
    });
  });

  router.get('/reports/summary', authenticateToken, requireOwner, async (req: Request, res: Response) => {
    const { startDate, endDate, paymentMethod } = req.query;

    const db = await getDb();

    let salesWhere = "WHERE status = 'COMPLETED'";
    let expenseWhere = "WHERE 1=1";
    let purchaseWhere = "WHERE status = 'APPROVED'";
    const salesParams: any[] = [];
    const expParams: any[] = [];
    const purParams: any[] = [];

    if (paymentMethod && paymentMethod !== 'ALL') {
      salesWhere += " AND payment_method = ?";
      salesParams.push(paymentMethod);
    }

    if (startDate && endDate) {
      salesWhere += " AND sale_date >= ? AND sale_date <= ?";
      salesParams.push(`${startDate}T00:00:00.000Z`, `${endDate}T23:59:59.999Z`);

      expenseWhere += " AND expense_date >= ? AND expense_date <= ?";
      expParams.push(startDate, endDate);

      purchaseWhere += " AND purchase_date >= ? AND purchase_date <= ?";
      purParams.push(startDate, endDate);
    }

    // Unfiltered breakdown by payment account
    let accountWhere = "WHERE status = 'COMPLETED'";
    const accountParams: any[] = [];
    if (startDate && endDate) {
      accountWhere += " AND sale_date >= ? AND sale_date <= ?";
      accountParams.push(`${startDate}T00:00:00.000Z`, `${endDate}T23:59:59.999Z`);
    }

    const accountIncomeRaw = queryAll<any>(
      db,
      `SELECT payment_method, SUM(total_amount) as amount, COUNT(*) as count FROM sales ${accountWhere} GROUP BY payment_method`,
      accountParams
    );

    const accountIncome = accountIncomeRaw.map(row => ({
      paymentMethod: row.payment_method || 'Cash',
      amount: row.amount || 0,
      count: row.count || 0
    }));

    const salesStats = queryOne<any>(
      db,
      `SELECT SUM(total_amount) as total_rev, SUM(cogs_amount) as total_cogs, SUM(gross_profit) as total_gp FROM sales ${salesWhere}`,
      salesParams
    );

    const unitsSoldData = queryOne<any>(
      db,
      `SELECT SUM(si.quantity) as total_qty FROM sale_items si JOIN sales s ON si.sale_id = s.id ${salesWhere}`,
      salesParams
    );

    const expStats = queryOne<any>(
      db,
      `SELECT SUM(amount) as total_exp FROM expenses ${expenseWhere}`,
      expParams
    );

    const purStats = queryOne<any>(
      db,
      `SELECT SUM(total_cost) as total_pur FROM purchases ${purchaseWhere}`,
      purParams
    );

    const totalSalesRevenue = salesStats?.total_rev || 0;
    const cogsAmount = salesStats?.total_cogs || 0;
    const grossProfit = salesStats?.total_gp || 0;
    const operatingExpenses = expStats?.total_exp || 0;
    const netProfit = grossProfit - operatingExpenses;
    const totalPurchasesCost = purStats?.total_pur || 0;

    const grossMarginPercent = totalSalesRevenue > 0 ? (grossProfit / totalSalesRevenue) * 100 : 0;
    const netMarginPercent = totalSalesRevenue > 0 ? (netProfit / totalSalesRevenue) * 100 : 0;

    // CASH FLOW CALCULATIONS
    const cashInflow = totalSalesRevenue;
    const cashOutflow = totalPurchasesCost + operatingExpenses;
    const netCashMovement = cashInflow - cashOutflow;

    return res.json({
      period: 'Selected Period',
      startDate: (startDate as string) || 'Beginning',
      endDate: (endDate as string) || 'Current',
      selectedAccount: (paymentMethod as string) || 'ALL',
      totalSalesRevenue,
      totalUnitsSold: unitsSoldData?.total_qty || 0,
      cogsAmount,
      grossProfit,
      grossMarginPercent,
      operatingExpenses,
      netProfit,
      netMarginPercent,
      totalPurchasesCost,
      cashInflow,
      cashOutflow,
      netCashMovement,
      accountIncome
    });
  });

  // SYSTEM RESET & BACKUP (OWNER ONLY)
  router.get('/system/reset-stats', authenticateToken, requireOwner, async (req: AuthenticatedRequest, res: Response) => {
    const db = await getDb();
    try {
      const getCount = (tbl: string) => {
        try {
          const r = queryOne<{ count: number }>(db, `SELECT COUNT(*) as count FROM ${tbl}`);
          return r ? r.count : 0;
        } catch (_) {
          return 0;
        }
      };

      return res.json({
        products: getCount('products'),
        categories: getCount('categories'),
        sales: getCount('sales'),
        purchases: getCount('purchases'),
        expenses: getCount('expenses'),
        suppliers: getCount('suppliers'),
        inventoryMovements: getCount('inventory_movements'),
        auditLogs: getCount('audit_logs')
      });
    } catch (err: any) {
      return res.status(500).json({ error: 'Failed to retrieve database record counts.' });
    }
  });

  router.get('/system/download-backup', authenticateToken, requireOwner, async (req: AuthenticatedRequest, res: Response) => {
    const db = await getDb();
    try {
      const tables = ['users', 'categories', 'suppliers', 'products', 'purchases', 'purchase_items', 'inventory_movements', 'sales', 'sale_items', 'expense_categories', 'expenses', 'audit_logs', 'shop_settings'];
      const backupData: Record<string, any[]> = {};

      for (const table of tables) {
        try {
          backupData[table] = queryAll(db, `SELECT * FROM ${table}`);
        } catch (_) {
          backupData[table] = [];
        }
      }

      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const filename = `abuqelemsis_erp_backup_${timestamp}.json`;

      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);

      await logAudit(
        req.user!.id,
        req.user!.name,
        req.user!.role,
        'SYSTEM_BACKUP_CREATED',
        'System',
        'GLOBAL',
        undefined,
        undefined,
        `System database backup generated and downloaded by owner ${req.user!.name}.`
      );

      return res.send(JSON.stringify({
        exportedAt: new Date().toISOString(),
        exportedBy: req.user!.name,
        system: 'Abuqelemsis ERP System',
        data: backupData
      }, null, 2));
    } catch (err: any) {
      return res.status(500).json({ error: 'Failed to generate system backup: ' + err.message });
    }
  });

  router.post('/system/reset-operational-data', authenticateToken, requireOwner, async (req: AuthenticatedRequest, res: Response) => {
    const { confirmPhrase, password, reason, backupCreated } = req.body;

    if (confirmPhrase !== 'RESET MY ERP' && confirmPhrase !== 'RESET') {
      return res.status(400).json({ error: 'Invalid confirmation phrase. Please type "RESET MY ERP" to confirm.' });
    }

    if (!password) {
      return res.status(400).json({ error: 'Owner password re-verification is required to reset system data.' });
    }

    const db = await getDb();
    const ownerUser = queryOne<any>(db, 'SELECT * FROM users WHERE id = ?', [req.user!.id]);

    if (!ownerUser || !ownerUser.password_hash) {
      return res.status(403).json({ error: 'Owner user account not found.' });
    }

    const passwordValid = bcrypt.compareSync(password, ownerUser.password_hash);
    if (!passwordValid) {
      return res.status(400).json({ error: 'Invalid owner password. System reset aborted.' });
    }

    try {
      const getCount = (tbl: string) => {
        try {
          const r = queryOne<{ count: number }>(db, `SELECT COUNT(*) as count FROM ${tbl}`);
          return r ? r.count : 0;
        } catch (_) { return 0; }
      };

      const totalDeletedRecords =
        getCount('sale_items') +
        getCount('sales') +
        getCount('purchase_items') +
        getCount('purchases') +
        getCount('inventory_movements') +
        getCount('expenses') +
        getCount('expense_categories') +
        getCount('products') +
        getCount('categories') +
        getCount('suppliers');

      db.run('BEGIN TRANSACTION;');

      db.run('DELETE FROM sale_items;');
      db.run('DELETE FROM sales;');
      db.run('DELETE FROM purchase_items;');
      db.run('DELETE FROM purchases;');
      db.run('DELETE FROM inventory_movements;');
      db.run('DELETE FROM expenses;');
      db.run('DELETE FROM expense_categories;');
      db.run('DELETE FROM products;');
      db.run('DELETE FROM categories;');
      db.run('DELETE FROM suppliers;');
      db.run('DELETE FROM password_resets;');
      db.run('DELETE FROM audit_logs;');

      db.run('COMMIT;');
      saveDbToDisk(db);

      const clientIp = req.ip || req.socket?.remoteAddress || '127.0.0.1';
      const userAgent = req.headers['user-agent'] || 'Unknown';

      await logAudit(
        req.user!.id,
        req.user!.name,
        req.user!.role,
        'SYSTEM_RESET',
        'System',
        'GLOBAL',
        undefined,
        undefined,
        `Full System Data Reset executed by Owner ${req.user!.name} (${req.user!.username}). Total business records deleted: ${totalDeletedRecords}. Backup Created: ${backupCreated ? 'Yes' : 'No'}. Reason: ${reason || 'System Reset'}. Client IP: ${clientIp}, User-Agent: ${userAgent}`
      );

      return res.json({
        success: true,
        message: 'System reset completed successfully. Business data has been removed while owner accounts and settings remain intact.'
      });
    } catch (err: any) {
      try { db.run('ROLLBACK;'); } catch (_) {}
      console.error('System reset error:', err);
      return res.status(500).json({ error: 'Failed to reset system data: ' + err.message });
    }
  });

  router.get('/reports/breakdown', authenticateToken, requireOwner, async (req: Request, res: Response) => {
    const { timeframe } = req.query; // 'weekly' | 'monthly' | 'custom'
    const db = await getDb();

    let days = 30; // default monthly
    if (timeframe === 'weekly') days = 7;
    if (timeframe === 'monthly') days = 30;

    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);
    const cutoffIso = cutoffDate.toISOString();
    const cutoffDateStr = cutoffIso.split('T')[0];

    // Sales breakdown
    const salesStats = queryOne<any>(
      db,
      "SELECT SUM(total_amount) as total_rev, SUM(cogs_amount) as total_cogs, SUM(gross_profit) as total_gp FROM sales WHERE status = 'COMPLETED' AND sale_date >= ?",
      [cutoffIso]
    );

    const soldItemsList = queryAll<any>(
      db,
      `SELECT si.product_id, si.product_name, SUM(si.quantity) as quantity_sold, SUM(si.total_selling_price) as total_revenue
       FROM sale_items si
       JOIN sales s ON si.sale_id = s.id
       WHERE s.status = 'COMPLETED' AND s.sale_date >= ?
       GROUP BY si.product_id
       ORDER BY quantity_sold DESC`,
      [cutoffIso]
    );

    // Purchases breakdown
    const purchasesList = queryAll<any>(
      db,
      `SELECT p.*, s.name as supplier_name
       FROM purchases p
       LEFT JOIN suppliers s ON p.supplier_id = s.id
       WHERE p.purchase_date >= ?
       ORDER BY p.purchase_date DESC`,
      [cutoffDateStr]
    );

    const totalPurchasesCost = purchasesList
      .filter((p: any) => p.status === 'APPROVED')
      .reduce((sum: number, p: any) => sum + Number(p.total_cost || 0), 0);

    // Expenses breakdown
    const expensesList = queryAll<any>(
      db,
      `SELECT e.*, c.name as category_name
       FROM expenses e
       LEFT JOIN expense_categories c ON e.category_id = c.id
       WHERE e.expense_date >= ?
       ORDER BY e.expense_date DESC`,
      [cutoffDateStr]
    );

    const totalExpenses = expensesList.reduce((sum: number, e: any) => sum + Number(e.amount || 0), 0);

    const salesRevenue = salesStats?.total_rev || 0;
    const cogs = salesStats?.total_cogs || 0;
    const grossProfit = salesStats?.total_gp || 0;
    const netProfit = grossProfit - totalExpenses;

    return res.json({
      timeframe: timeframe || 'monthly',
      days,
      cutoffDateStr,
      sales: {
        totalRevenue: salesRevenue,
        cogs,
        grossProfit,
        soldItems: soldItemsList.map((i: any) => ({
          productId: i.product_id,
          productName: i.product_name,
          quantitySold: i.quantity_sold,
          totalRevenue: i.total_revenue
        }))
      },
      purchases: {
        totalCost: totalPurchasesCost,
        ordersCount: purchasesList.length,
        items: purchasesList.map((p: any) => ({
          id: p.id,
          purchaseNumber: p.purchase_number,
          supplierName: p.supplier_name || 'N/A',
          purchaseDate: p.purchase_date,
          status: p.status,
          totalCost: p.total_cost
        }))
      },
      expenses: {
        totalAmount: totalExpenses,
        items: expensesList.map((e: any) => ({
          id: e.id,
          expenseNumber: e.expense_number,
          categoryName: e.category_name || 'General',
          amount: e.amount,
          expenseDate: e.expense_date,
          description: e.description
        }))
      },
      summary: {
        salesRevenue,
        cogs,
        grossProfit,
        totalPurchasesCost,
        totalExpenses,
        netProfit,
        netCashFlow: salesRevenue - (totalPurchasesCost + totalExpenses)
      }
    });
  });

  router.get('/reports/inventory-valuation', authenticateToken, requireOwner, async (req: Request, res: Response) => {
    const db = await getDb();
    const products = queryAll<any>(
      db,
      `SELECT p.*, c.name as category_name, s.name as supplier_name
       FROM products p
       LEFT JOIN categories c ON p.category_id = c.id
       LEFT JOIN suppliers s ON p.supplier_id = s.id
       ORDER BY p.name ASC`
    );

    let totalQuantity = 0;
    let totalValueCost = 0;
    let totalValueRetail = 0;
    let lowStockCount = 0;
    let outOfStockCount = 0;

    const items = products.map(p => {
      totalQuantity += p.current_quantity;
      const valCost = p.current_quantity * p.purchase_cost;
      const valRetail = p.current_quantity * p.selling_price;
      totalValueCost += valCost;
      totalValueRetail += valRetail;

      if (p.current_quantity === 0) outOfStockCount++;
      else if (p.current_quantity <= p.min_stock_level) lowStockCount++;

      return {
        id: p.id,
        name: p.name,
        sku: p.sku,
        categoryName: p.category_name,
        currentQuantity: p.current_quantity,
        minStockLevel: p.min_stock_level,
        purchaseCost: p.purchase_cost,
        sellingPrice: p.selling_price,
        totalValuationCost: valCost,
        totalValuationRetail: valRetail,
        isLowStock: p.current_quantity <= p.min_stock_level && p.current_quantity > 0,
        isOutOfStock: p.current_quantity === 0
      };
    });

    return res.json({
      totalProductsCount: products.length,
      totalQuantity,
      totalValueCost,
      totalValueRetail,
      potentialProfit: totalValueRetail - totalValueCost,
      lowStockCount,
      outOfStockCount,
      items
    });
  });

  // ==========================================
  // AUDIT LOGS (OWNER ONLY)
  // ==========================================

  router.get('/audit-logs', authenticateToken, requireOwner, async (req: Request, res: Response) => {
    const db = await getDb();
    const logs = queryAll<any>(db, 'SELECT * FROM audit_logs ORDER BY timestamp DESC LIMIT 250');
    return res.json(logs.map(l => ({
      id: l.id,
      userId: l.user_id,
      userName: l.user_name,
      userRole: l.user_role,
      action: l.action,
      entity: l.entity,
      entityId: l.entity_id,
      previousValue: l.previous_value,
      newValue: l.new_value,
      details: l.details,
      timestamp: l.timestamp
    })));
  });

  return router;
}
