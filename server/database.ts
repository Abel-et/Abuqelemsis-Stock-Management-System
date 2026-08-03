import initSqlJs, { Database } from 'sql.js';
import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';

const DB_PATH = path.join(process.cwd(), 'data', 'app.db');

let dbInstance: Database | null = null;

export function patchDbRun(db: Database): void {
  if (!db || (db as any)._patchedRun) return;
  const originalRun = db.run.bind(db);
  (db as any)._inTransaction = false;
  (db as any)._patchedRun = true;

  db.run = function (sql: string, params?: any[]) {
    const trimmed = typeof sql === 'string' ? sql.trim().toUpperCase() : '';
    if (trimmed.startsWith('BEGIN')) {
      (db as any)._inTransaction = true;
    }
    const res = originalRun(sql, params);
    if (trimmed.startsWith('COMMIT') || trimmed.startsWith('ROLLBACK')) {
      (db as any)._inTransaction = false;
    }
    return res;
  };
}

export async function getDb(): Promise<Database> {
  if (dbInstance) {
    patchDbRun(dbInstance);
    return dbInstance;
  }

  const SQL = await initSqlJs();

  const dataDir = path.dirname(DB_PATH);
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }

  if (fs.existsSync(DB_PATH)) {
    const filebuffer = fs.readFileSync(DB_PATH);
    dbInstance = new SQL.Database(filebuffer);
    patchDbRun(dbInstance);
    // Ensure owner name is Mathios Elias and currency symbol is ETB, and add email column if missing
    try {
      dbInstance.run("UPDATE users SET name = 'Mathios Elias' WHERE username = 'owner' AND name LIKE '%Gebremedhin%'");
      dbInstance.run("UPDATE shop_settings SET currency_symbol = 'ETB' WHERE currency_symbol = '$'");
    } catch (_) {}

    try {
      dbInstance.run("ALTER TABLE users ADD COLUMN email TEXT");
    } catch (_) {}

    try {
      dbInstance.run("UPDATE users SET email = 'owner@finotelyas.com' WHERE username = 'owner' AND (email IS NULL OR email = '')");
      dbInstance.run("UPDATE users SET email = 'cashier@finotelyas.com' WHERE username = 'cashier' AND (email IS NULL OR email = '')");
    } catch (_) {}

    try {
      ensureExtendedTables(dbInstance);
      saveDbToDisk(dbInstance);
    } catch (e) {
      console.error('Extended tables migration notice:', e);
    }
  } else {
    dbInstance = new SQL.Database();
    patchDbRun(dbInstance);
    await initSchemaAndSeed(dbInstance);
    saveDbToDisk(dbInstance);
  }

  return dbInstance;
}

export function saveDbToDisk(db?: Database) {
  const targetDb = db || dbInstance;
  if (!targetDb) return;
  if ((targetDb as any)._inTransaction) {
    return; // Skip export while inside a transaction to prevent closing open transactions in sql.js
  }
  try {
    const data = targetDb.export();
    const buffer = Buffer.from(data);
    const dataDir = path.dirname(DB_PATH);
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
    fs.writeFileSync(DB_PATH, buffer);
  } catch (err) {
    console.error('Failed to save DB to disk:', err);
  }
}

// SQL Query helper functions
export function queryAll<T = any>(db: Database, sql: string, params: any[] = []): T[] {
  const stmt = db.prepare(sql);
  if (params.length > 0) stmt.bind(params);
  const results: T[] = [];
  while (stmt.step()) {
    results.push(stmt.getAsObject() as T);
  }
  stmt.free();
  return results;
}

export function queryOne<T = any>(db: Database, sql: string, params: any[] = []): T | null {
  const items = queryAll<T>(db, sql, params);
  return items.length > 0 ? items[0] : null;
}

export function executeSql(db: Database, sql: string, params: any[] = []): void {
  patchDbRun(db);
  db.run(sql, params);
  saveDbToDisk(db);
}

async function initSchemaAndSeed(db: Database) {
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      name TEXT NOT NULL,
      email TEXT,
      role TEXT NOT NULL,
      active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      last_login TEXT
    );

    CREATE TABLE IF NOT EXISTS password_resets (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      email TEXT NOT NULL,
      otp_code TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      used INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY,
      name TEXT UNIQUE NOT NULL,
      description TEXT,
      icon TEXT
    );

    CREATE TABLE IF NOT EXISTS suppliers (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      contact_person TEXT,
      phone TEXT,
      email TEXT,
      address TEXT,
      notes TEXT
    );

    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      sku TEXT UNIQUE NOT NULL,
      barcode TEXT UNIQUE NOT NULL,
      category_id TEXT NOT NULL,
      description TEXT,
      purchase_cost REAL NOT NULL,
      selling_price REAL NOT NULL,
      current_quantity INTEGER NOT NULL DEFAULT 0,
      min_stock_level INTEGER NOT NULL DEFAULT 5,
      supplier_id TEXT,
      image_url TEXT,
      status TEXT NOT NULL DEFAULT 'ACTIVE',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (category_id) REFERENCES categories(id),
      FOREIGN KEY (supplier_id) REFERENCES suppliers(id)
    );

    CREATE TABLE IF NOT EXISTS purchases (
      id TEXT PRIMARY KEY,
      purchase_number TEXT UNIQUE NOT NULL,
      supplier_id TEXT NOT NULL,
      purchase_date TEXT NOT NULL,
      status TEXT NOT NULL,
      payment_method TEXT NOT NULL,
      invoice_number TEXT,
      notes TEXT,
      created_by_id TEXT NOT NULL,
      created_by_name TEXT NOT NULL,
      approved_by_id TEXT,
      approved_by_name TEXT,
      approved_at TEXT,
      total_cost REAL NOT NULL,
      FOREIGN KEY (supplier_id) REFERENCES suppliers(id),
      FOREIGN KEY (created_by_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS purchase_items (
      id TEXT PRIMARY KEY,
      purchase_id TEXT NOT NULL,
      product_id TEXT NOT NULL,
      product_name TEXT NOT NULL,
      quantity INTEGER NOT NULL,
      unit_cost REAL NOT NULL,
      total_cost REAL NOT NULL,
      FOREIGN KEY (purchase_id) REFERENCES purchases(id),
      FOREIGN KEY (product_id) REFERENCES products(id)
    );

    CREATE TABLE IF NOT EXISTS inventory_movements (
      id TEXT PRIMARY KEY,
      product_id TEXT NOT NULL,
      product_name TEXT NOT NULL,
      type TEXT NOT NULL,
      quantity_change INTEGER NOT NULL,
      previous_quantity INTEGER NOT NULL,
      new_quantity INTEGER NOT NULL,
      reason TEXT NOT NULL,
      reference_id TEXT,
      user_id TEXT NOT NULL,
      user_name TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (product_id) REFERENCES products(id),
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS sales (
      id TEXT PRIMARY KEY,
      sale_number TEXT UNIQUE NOT NULL,
      sale_date TEXT NOT NULL,
      cashier_id TEXT NOT NULL,
      cashier_name TEXT NOT NULL,
      subtotal REAL NOT NULL,
      discount REAL NOT NULL DEFAULT 0,
      total_amount REAL NOT NULL,
      cogs_amount REAL NOT NULL,
      gross_profit REAL NOT NULL,
      payment_method TEXT NOT NULL,
      payment_reference TEXT,
      status TEXT NOT NULL DEFAULT 'COMPLETED',
      notes TEXT,
      FOREIGN KEY (cashier_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS sale_items (
      id TEXT PRIMARY KEY,
      sale_id TEXT NOT NULL,
      product_id TEXT NOT NULL,
      product_name TEXT NOT NULL,
      quantity INTEGER NOT NULL,
      unit_selling_price REAL NOT NULL,
      unit_purchase_cost REAL NOT NULL,
      total_selling_price REAL NOT NULL,
      total_purchase_cost REAL NOT NULL,
      FOREIGN KEY (sale_id) REFERENCES sales(id),
      FOREIGN KEY (product_id) REFERENCES products(id)
    );

    CREATE TABLE IF NOT EXISTS expense_categories (
      id TEXT PRIMARY KEY,
      name TEXT UNIQUE NOT NULL,
      description TEXT
    );

    CREATE TABLE IF NOT EXISTS expenses (
      id TEXT PRIMARY KEY,
      expense_number TEXT UNIQUE NOT NULL,
      category_id TEXT NOT NULL,
      amount REAL NOT NULL,
      expense_date TEXT NOT NULL,
      payment_method TEXT NOT NULL,
      description TEXT NOT NULL,
      receipt_ref TEXT,
      created_by_id TEXT NOT NULL,
      created_by_name TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (category_id) REFERENCES expense_categories(id),
      FOREIGN KEY (created_by_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      user_name TEXT NOT NULL,
      user_role TEXT NOT NULL,
      action TEXT NOT NULL,
      entity TEXT NOT NULL,
      entity_id TEXT NOT NULL,
      previous_value TEXT,
      new_value TEXT,
      details TEXT,
      timestamp TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS shop_settings (
      id TEXT PRIMARY KEY,
      shop_name TEXT NOT NULL,
      tagline TEXT,
      phone TEXT,
      email TEXT,
      address TEXT,
      currency_symbol TEXT NOT NULL DEFAULT '$',
      default_min_stock INTEGER NOT NULL DEFAULT 5,
      payment_methods TEXT NOT NULL,
      receipt_header TEXT,
      receipt_footer TEXT
    );
  `);

  // Index creation for fast queries
  db.run(`
    CREATE INDEX IF NOT EXISTS idx_products_sku ON products(sku);
    CREATE INDEX IF NOT EXISTS idx_products_barcode ON products(barcode);
    CREATE INDEX IF NOT EXISTS idx_products_status ON products(status);
    CREATE INDEX IF NOT EXISTS idx_sales_date ON sales(sale_date);
    CREATE INDEX IF NOT EXISTS idx_purchases_date ON purchases(purchase_date);
    CREATE INDEX IF NOT EXISTS idx_expenses_date ON expenses(expense_date);
    CREATE INDEX IF NOT EXISTS idx_movements_date ON inventory_movements(created_at);
  `);

  // Seed Default Shop Settings
  db.run(
    `INSERT INTO shop_settings (id, shop_name, tagline, phone, email, address, currency_symbol, default_min_stock, payment_methods, receipt_header, receipt_footer)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      'set_1',
      'Debre Tsehay Ethiopian Orthodox Gift Shop',
      'Sacred Crosses, Icons, Prayer Books & Religious Treasures',
      '+1 (202) 555-0182',
      'info@debretsehaygifts.com',
      '1420 Church Street NW, Washington DC',
      'ETB',
      5,
      JSON.stringify(['Cash', 'Bank Transfer', 'Telebirr / Mobile Pay', 'Card']),
      'Debre Tsehay Ethiopian Orthodox Gift Shop\nMay the blessing of the Holy Trinity be with you.',
      'Thank you for supporting our parish gift shop!\nPeace & Blessings.'
    ]
  );

  // Seed Users
  const ownerHash = bcrypt.hashSync('owner123', 10);
  const cashierHash = bcrypt.hashSync('cashier123', 10);
  const now = new Date().toISOString();

  db.run(
    `INSERT INTO users (id, username, password_hash, name, email, role, active, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    ['u_owner', 'owner', ownerHash, 'Mathios Elias', 'owner@finotelyas.com', 'OWNER', 1, now]
  );
  db.run(
    `INSERT INTO users (id, username, password_hash, name, email, role, active, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    ['u_cashier', 'cashier', cashierHash, 'Selam Tesfaye (Cashier)', 'cashier@finotelyas.com', 'CASHIER', 1, now]
  );

  // Seed Categories
  const categories = [
    { id: 'cat_crosses', name: 'Processional & Hand Crosses', desc: 'Ethiopian traditional brass, wood, and silver crosses', icon: 'Cross' },
    { id: 'cat_icons', name: 'Icons & Sacred Imagery', desc: 'Hand-painted diptychs, triptychs, and framed icons', icon: 'Image' },
    { id: 'cat_books', name: 'Prayer & Spiritual Books', desc: 'Mezmur Dawit, Synaxarium, and Ge\'ez liturgy books', icon: 'Book' },
    { id: 'cat_rosaries', name: 'Prayer Beads (Mequteria)', desc: 'Handcrafted horn, wooden, and stone prayer beads', icon: 'Circle' },
    { id: 'cat_gifts', name: 'Sacramental & Home Gifts', desc: 'Incense, burners, Netela prayer shawls, baptism sets', icon: 'Gift' }
  ];

  for (const c of categories) {
    db.run(
      `INSERT INTO categories (id, name, description, icon) VALUES (?, ?, ?, ?)`,
      [c.id, c.name, c.desc, c.icon]
    );
  }

  // Seed Suppliers
  const suppliers = [
    { id: 'sup_1', name: 'Lalibela Artisans Guild', contact: 'Ato Yohannes', phone: '+251 91 122 3344', email: 'orders@lalibelaartisans.et', address: 'Lalibela, Amhara Region' },
    { id: 'sup_2', name: 'Axum Monastery Crafts', contact: 'Kesis Tewolde', phone: '+251 91 455 6677', email: 'sales@axumcrafts.org', address: 'Axum, Tigray Region' },
    { id: 'sup_3', name: 'St. Yared Religious Publishers', contact: 'Wro Almaz', phone: '+251 11 155 8899', email: 'books@styaredpub.et', address: 'Addis Ababa, Ethiopia' }
  ];

  for (const s of suppliers) {
    db.run(
      `INSERT INTO suppliers (id, name, contact_person, phone, email, address, notes) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [s.id, s.name, s.contact, s.phone, s.email, s.address, 'Primary authentic Ethiopian Orthodox supplier']
    );
  }

  // Seed Products
  const products = [
    {
      id: 'prod_1',
      name: 'Debre Damo Wooden Processional Cross',
      sku: 'CRS-001',
      barcode: '88010010001',
      categoryId: 'cat_crosses',
      desc: 'Authentic hand-carved olive wood processional cross featuring intricate Ethiopian geometric patterns.',
      purchaseCost: 25.00,
      sellingPrice: 48.00,
      qty: 20,
      minStock: 5,
      supplierId: 'sup_1',
      imageUrl: 'https://images.unsplash.com/photo-1548625149-fc4a29cf7092?w=400&auto=format&fit=crop&q=80',
      status: 'ACTIVE'
    },
    {
      id: 'prod_2',
      name: 'Lalibela Brass Hand Cross',
      sku: 'CRS-002',
      barcode: '88010010002',
      categoryId: 'cat_crosses',
      desc: 'Traditional cast brass priest hand cross with lattice filigree, handcrafted in Lalibela.',
      purchaseCost: 18.00,
      sellingPrice: 36.00,
      qty: 15,
      minStock: 5,
      supplierId: 'sup_1',
      imageUrl: 'https://images.unsplash.com/photo-1519817650390-64a93db51149?w=400&auto=format&fit=crop&q=80',
      status: 'ACTIVE'
    },
    {
      id: 'prod_3',
      name: 'Sterling Silver Ethiopian Neck Cross',
      sku: 'CRS-003',
      barcode: '88010010003',
      categoryId: 'cat_crosses',
      desc: 'Handmade 925 sterling silver neck pendant with traditional Axumite cross design.',
      purchaseCost: 12.00,
      sellingPrice: 24.00,
      qty: 30,
      minStock: 8,
      supplierId: 'sup_2',
      imageUrl: 'https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?w=400&auto=format&fit=crop&q=80',
      status: 'ACTIVE'
    },
    {
      id: 'prod_4',
      name: 'Holy Trinity (Sillase) Diptych Wooden Icon',
      sku: 'ICN-001',
      barcode: '88020010001',
      categoryId: 'cat_icons',
      desc: 'Folding two-panel wooden icon hand-painted with tempera pigments according to traditional canons.',
      purchaseCost: 35.00,
      sellingPrice: 70.00,
      qty: 8,
      minStock: 3,
      supplierId: 'sup_1',
      imageUrl: 'https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?w=400&auto=format&fit=crop&q=80',
      status: 'ACTIVE'
    },
    {
      id: 'prod_5',
      name: 'Virgin Mary & Child (Kidane Mehret) Icon',
      sku: 'ICN-002',
      barcode: '88020010002',
      categoryId: 'cat_icons',
      desc: 'Framed sacred icon of Our Lady Covenant of Mercy, high-quality gold leaf finish.',
      purchaseCost: 20.00,
      sellingPrice: 42.00,
      qty: 12,
      minStock: 4,
      supplierId: 'sup_2',
      imageUrl: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=400&auto=format&fit=crop&q=80',
      status: 'ACTIVE'
    },
    {
      id: 'prod_6',
      name: 'Saint George (Kedus Giorgis) Carved Icon',
      sku: 'ICN-003',
      barcode: '88020010003',
      categoryId: 'cat_icons',
      desc: 'Carved wood icon depicting St. George slaying the dragon with Ge\'ez inscriptions.',
      purchaseCost: 22.00,
      sellingPrice: 45.00,
      qty: 3, // Low stock on purpose to show alert
      minStock: 5,
      supplierId: 'sup_1',
      imageUrl: 'https://images.unsplash.com/photo-1582560475093-ba66accbc424?w=400&auto=format&fit=crop&q=80',
      status: 'ACTIVE'
    },
    {
      id: 'prod_7',
      name: 'Mezmur Dawit (Psalms of David) Amharic & Ge\'ez',
      sku: 'BOK-001',
      barcode: '88030010001',
      categoryId: 'cat_books',
      desc: 'Complete 150 Psalms with standard Ethiopian Orthodox commentary and daily prayer divisions.',
      purchaseCost: 14.00,
      sellingPrice: 28.00,
      qty: 25,
      minStock: 6,
      supplierId: 'sup_3',
      imageUrl: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=400&auto=format&fit=crop&q=80',
      status: 'ACTIVE'
    },
    {
      id: 'prod_8',
      name: 'Widdase Mariam (Praises of Mary) Leatherbound',
      sku: 'BOK-002',
      barcode: '88030010002',
      categoryId: 'cat_books',
      desc: 'Daily devotional prayer book dedicated to St. Mary, durable embossed faux leather cover.',
      purchaseCost: 10.00,
      sellingPrice: 20.00,
      qty: 18,
      minStock: 5,
      supplierId: 'sup_3',
      imageUrl: 'https://images.unsplash.com/photo-1512820790803-83ca734da794?w=400&auto=format&fit=crop&q=80',
      status: 'ACTIVE'
    },
    {
      id: 'prod_9',
      name: 'Traditional Horn Mequteria (Prayer Beads - 64)',
      sku: 'ROS-001',
      barcode: '88040010001',
      categoryId: 'cat_rosaries',
      desc: 'Carved zebu horn 64-bead Orthodox prayer mequteria with carved Ethiopian cross terminal.',
      purchaseCost: 4.50,
      sellingPrice: 12.00,
      qty: 40,
      minStock: 10,
      supplierId: 'sup_2',
      imageUrl: 'https://images.unsplash.com/photo-1601288496920-b6154fe3626a?w=400&auto=format&fit=crop&q=80',
      status: 'ACTIVE'
    },
    {
      id: 'prod_10',
      name: 'Pure Ethiopian Frankincense (Etan) - 250g Pack',
      sku: 'GFT-001',
      barcode: '88050010001',
      categoryId: 'cat_gifts',
      desc: 'Grade A natural Tigray frankincense resin for home prayer and altar burning.',
      purchaseCost: 5.00,
      sellingPrice: 12.50,
      qty: 35,
      minStock: 10,
      supplierId: 'sup_2',
      imageUrl: 'https://images.unsplash.com/photo-1608571423902-eed4a5ad8108?w=400&auto=format&fit=crop&q=80',
      status: 'ACTIVE'
    },
    {
      id: 'prod_11',
      name: 'Handcrafted Brass Incense Burner (Tsenatsil style)',
      sku: 'GFT-002',
      barcode: '88050010002',
      categoryId: 'cat_gifts',
      desc: 'Traditional hanging brass censer with three chains and chiming bells for home incense.',
      purchaseCost: 16.00,
      sellingPrice: 35.00,
      qty: 0, // Out of stock on purpose
      minStock: 4,
      supplierId: 'sup_1',
      imageUrl: 'https://images.unsplash.com/photo-1544816155-12df9643f363?w=400&auto=format&fit=crop&q=80',
      status: 'ACTIVE'
    },
    {
      id: 'prod_12',
      name: 'Handwoven Ethiopian Netela Prayer Shawl',
      sku: 'GFT-003',
      barcode: '88050010003',
      categoryId: 'cat_gifts',
      desc: '100% pure cotton handwoven white Netela with colorful Tibeb border pattern.',
      purchaseCost: 22.00,
      sellingPrice: 48.00,
      qty: 14,
      minStock: 5,
      supplierId: 'sup_3',
      imageUrl: 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=400&auto=format&fit=crop&q=80',
      status: 'ACTIVE'
    }
  ];

  for (const p of products) {
    db.run(
      `INSERT INTO products (id, name, sku, barcode, category_id, description, purchase_cost, selling_price, current_quantity, min_stock_level, supplier_id, image_url, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        p.id,
        p.name,
        p.sku,
        p.barcode,
        p.categoryId,
        p.desc,
        p.purchaseCost,
        p.sellingPrice,
        p.qty,
        p.minStock,
        p.supplierId,
        p.imageUrl,
        p.status,
        now,
        now
      ]
    );

    if (p.qty > 0) {
      db.run(
        `INSERT INTO inventory_movements (id, product_id, product_name, type, quantity_change, previous_quantity, new_quantity, reason, reference_id, user_id, user_name, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          `mov_init_${p.id}`,
          p.id,
          p.name,
          'PURCHASE_APPROVED',
          p.qty,
          0,
          p.qty,
          'Initial Approved Stock Setup',
          'INIT-001',
          'u_owner',
          'Abba Gebremedhin (Owner)',
          now
        ]
      );
    }
  }

  // Seed Expense Categories
  const expenseCategories = [
    { id: 'expcat_rent', name: 'Shop Rent & Lease', desc: 'Monthly store rental payments' },
    { id: 'expcat_util', name: 'Utilities (Electricity & Water)', desc: 'Power and water bills' },
    { id: 'expcat_trans', name: 'Freight & Transportation', desc: 'Import shipping and local haulage' },
    { id: 'expcat_pack', name: 'Packaging & Bags', desc: 'Custom gift bags, tissue paper, boxes' },
    { id: 'expcat_salary', name: 'Staff Salary & Stipends', desc: 'Cashier and attendant payroll' },
    { id: 'expcat_maint', name: 'Store Maintenance & Repairs', desc: 'Display shelving, lighting, fixtures' }
  ];

  for (const ec of expenseCategories) {
    db.run(
      `INSERT INTO expense_categories (id, name, description) VALUES (?, ?, ?)`,
      [ec.id, ec.name, ec.desc]
    );
  }

  // Seed Initial Expenses
  const initialExpenses = [
    {
      id: 'exp_1',
      expenseNumber: 'EXP-2026-001',
      categoryId: 'expcat_rent',
      amount: 450.00,
      date: new Date(Date.now() - 86400000 * 5).toISOString().split('T')[0],
      paymentMethod: 'Bank Transfer',
      desc: 'Monthly shop store lease installment',
      createdById: 'u_owner',
      createdByName: 'Abba Gebremedhin (Owner)'
    },
    {
      id: 'exp_2',
      expenseNumber: 'EXP-2026-002',
      categoryId: 'expcat_pack',
      amount: 65.00,
      date: new Date(Date.now() - 86400000 * 2).toISOString().split('T')[0],
      paymentMethod: 'Cash',
      desc: '500 count printed silk ribbon gift bags',
      createdById: 'u_owner',
      createdByName: 'Abba Gebremedhin (Owner)'
    }
  ];

  for (const ex of initialExpenses) {
    db.run(
      `INSERT INTO expenses (id, expense_number, category_id, amount, expense_date, payment_method, description, created_by_id, created_by_name, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        ex.id,
        ex.expenseNumber,
        ex.categoryId,
        ex.amount,
        ex.date,
        ex.paymentMethod,
        ex.desc,
        ex.createdById,
        ex.createdByName,
        now
      ]
    );
  }

  // Seed A Completed Purchase
  db.run(
    `INSERT INTO purchases (id, purchase_number, supplier_id, purchase_date, status, payment_method, invoice_number, notes, created_by_id, created_by_name, approved_by_id, approved_by_name, approved_at, total_cost)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      'pur_1',
      'PO-2026-001',
      'sup_1',
      new Date(Date.now() - 86400000 * 7).toISOString().split('T')[0],
      'APPROVED',
      'Bank Transfer',
      'INV-LAL-8821',
      'Direct shipment of handcrafted crosses and icons from Lalibela',
      'u_owner',
      'Abba Gebremedhin (Owner)',
      'u_owner',
      'Abba Gebremedhin (Owner)',
      now,
      1125.00
    ]
  );

  db.run(
    `INSERT INTO purchase_items (id, purchase_id, product_id, product_name, quantity, unit_cost, total_cost)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    ['puritem_1', 'pur_1', 'prod_1', 'Debre Damo Wooden Processional Cross', 20, 25.00, 500.00]
  );
  db.run(
    `INSERT INTO purchase_items (id, purchase_id, product_id, product_name, quantity, unit_cost, total_cost)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    ['puritem_2', 'pur_1', 'prod_2', 'Lalibela Brass Hand Cross', 15, 18.00, 270.00]
  );
  db.run(
    `INSERT INTO purchase_items (id, purchase_id, product_id, product_name, quantity, unit_cost, total_cost)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    ['puritem_3', 'pur_1', 'prod_4', 'Holy Trinity (Sillase) Diptych Wooden Icon', 10, 35.50, 355.00]
  );

  // Seed a Pending Purchase (to show the pending purchase approval workflow)
  db.run(
    `INSERT INTO purchases (id, purchase_number, supplier_id, purchase_date, status, payment_method, invoice_number, notes, created_by_id, created_by_name, total_cost)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      'pur_2_pending',
      'PO-2026-002',
      'sup_3',
      new Date().toISOString().split('T')[0],
      'PENDING',
      'Bank Transfer',
      'INV-SYP-9912',
      'New batch of Mezmur Dawit & Widdase Mariam books awaiting owner approval',
      'u_owner',
      'Abba Gebremedhin (Owner)',
      440.00
    ]
  );

  db.run(
    `INSERT INTO purchase_items (id, purchase_id, product_id, product_name, quantity, unit_cost, total_cost)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    ['puritem_4', 'pur_2_pending', 'prod_7', 'Mezmur Dawit (Psalms of David) Amharic & Ge\'ez', 20, 14.00, 280.00]
  );
  db.run(
    `INSERT INTO purchase_items (id, purchase_id, product_id, product_name, quantity, unit_cost, total_cost)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    ['puritem_5', 'pur_2_pending', 'prod_8', 'Widdase Mariam (Praises of Mary) Leatherbound', 16, 10.00, 160.00]
  );

  // Seed Initial Audit Log
  db.run(
    `INSERT INTO audit_logs (id, user_id, user_name, user_role, action, entity, entity_id, details, timestamp)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      'audit_1',
      'u_owner',
      'Abba Gebremedhin (Owner)',
      'OWNER',
      'PURCHASE_APPROVED',
      'Purchase',
      'pur_1',
      'Approved purchase PO-2026-001 from Lalibela Artisans Guild totaling $1,125.00',
      now
    ]
  );

  // Seed a Recent Sale for Demonstration
  const sale1Id = 'sale_1001';
  const sale1Date = new Date().toISOString();
  db.run(
    `INSERT INTO sales (id, sale_number, sale_date, cashier_id, cashier_name, subtotal, discount, total_amount, cogs_amount, gross_profit, payment_method, payment_reference, status, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      sale1Id,
      'SL-10001',
      sale1Date,
      'u_cashier',
      'Selam Tesfaye (Cashier)',
      108.00,
      0,
      108.00,
      54.00,
      54.00,
      'Cash',
      'CASH-EXACT',
      'COMPLETED',
      'Walk-in parishioner sale'
    ]
  );

  db.run(
    `INSERT INTO sale_items (id, sale_id, product_id, product_name, quantity, unit_selling_price, unit_purchase_cost, total_selling_price, total_purchase_cost)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ['sitem_1', sale1Id, 'prod_1', 'Debre Damo Wooden Processional Cross', 1, 48.00, 25.00, 48.00, 25.00]
  );
  db.run(
    `INSERT INTO sale_items (id, sale_id, product_id, product_name, quantity, unit_selling_price, unit_purchase_cost, total_selling_price, total_purchase_cost)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ['sitem_2', sale1Id, 'prod_3', 'Sterling Silver Ethiopian Neck Cross', 1, 24.00, 12.00, 24.00, 12.00]
  );
  db.run(
    `INSERT INTO sale_items (id, sale_id, product_id, product_name, quantity, unit_selling_price, unit_purchase_cost, total_selling_price, total_purchase_cost)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ['sitem_3', sale1Id, 'prod_2', 'Lalibela Brass Hand Cross', 1, 36.00, 18.00, 36.00, 18.00]
  );

  ensureExtendedTables(db);
}

export function ensureExtendedTables(db: Database) {
  const alterStatements = [
    'ALTER TABLE sales ADD COLUMN customer_id TEXT',
    'ALTER TABLE sales ADD COLUMN is_credit INTEGER DEFAULT 0',
    'ALTER TABLE sales ADD COLUMN amount_paid REAL DEFAULT 0',
    'ALTER TABLE sales ADD COLUMN balance_due REAL DEFAULT 0',
    'ALTER TABLE sales ADD COLUMN due_date TEXT',
    'ALTER TABLE sales ADD COLUMN tax_amount REAL DEFAULT 0',
    'ALTER TABLE sales ADD COLUMN branch_id TEXT',
    'ALTER TABLE purchases ADD COLUMN is_credit INTEGER DEFAULT 0',
    'ALTER TABLE purchases ADD COLUMN amount_paid REAL DEFAULT 0',
    'ALTER TABLE purchases ADD COLUMN balance_due REAL DEFAULT 0',
    'ALTER TABLE purchases ADD COLUMN due_date TEXT',
    'ALTER TABLE purchases ADD COLUMN tax_amount REAL DEFAULT 0',
    'ALTER TABLE purchases ADD COLUMN branch_id TEXT',
    'ALTER TABLE suppliers ADD COLUMN balance REAL DEFAULT 0'
  ];

  for (const stmt of alterStatements) {
    try { db.run(stmt); } catch (_) {}
  }

  db.run(`
    CREATE TABLE IF NOT EXISTS password_resets (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      email TEXT NOT NULL,
      otp_code TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      used INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS customers (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      phone TEXT,
      email TEXT,
      address TEXT,
      tin TEXT,
      loyalty_number TEXT,
      notes TEXT,
      balance REAL NOT NULL DEFAULT 0.0,
      active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS customer_payments (
      id TEXT PRIMARY KEY,
      customer_id TEXT NOT NULL,
      sale_id TEXT,
      amount REAL NOT NULL,
      payment_method TEXT NOT NULL,
      payment_date TEXT NOT NULL,
      reference TEXT,
      notes TEXT,
      created_by_id TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sales_returns (
      id TEXT PRIMARY KEY,
      return_number TEXT UNIQUE NOT NULL,
      sale_id TEXT NOT NULL,
      receipt_number TEXT NOT NULL,
      customer_id TEXT,
      cashier_id TEXT NOT NULL,
      cashier_name TEXT NOT NULL,
      total_refund_amount REAL NOT NULL,
      refund_method TEXT NOT NULL,
      reason TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'APPROVED',
      approved_by_id TEXT,
      approved_by_name TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sales_return_items (
      id TEXT PRIMARY KEY,
      return_id TEXT NOT NULL,
      sale_item_id TEXT NOT NULL,
      product_id TEXT NOT NULL,
      product_name TEXT NOT NULL,
      quantity INTEGER NOT NULL,
      unit_price REAL NOT NULL,
      unit_cost REAL NOT NULL,
      total_refund REAL NOT NULL
    );

    CREATE TABLE IF NOT EXISTS purchase_returns (
      id TEXT PRIMARY KEY,
      return_number TEXT UNIQUE NOT NULL,
      purchase_id TEXT NOT NULL,
      supplier_id TEXT NOT NULL,
      supplier_name TEXT NOT NULL,
      total_credit_amount REAL NOT NULL,
      reason TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'APPROVED',
      approved_by_id TEXT,
      approved_by_name TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS purchase_return_items (
      id TEXT PRIMARY KEY,
      return_id TEXT NOT NULL,
      purchase_item_id TEXT NOT NULL,
      product_id TEXT NOT NULL,
      product_name TEXT NOT NULL,
      quantity INTEGER NOT NULL,
      unit_cost REAL NOT NULL,
      total_credit REAL NOT NULL
    );

    CREATE TABLE IF NOT EXISTS supplier_payments (
      id TEXT PRIMARY KEY,
      supplier_id TEXT NOT NULL,
      purchase_id TEXT,
      amount REAL NOT NULL,
      payment_method TEXT NOT NULL,
      payment_date TEXT NOT NULL,
      reference TEXT,
      notes TEXT,
      created_by_id TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS accounts (
      id TEXT PRIMARY KEY,
      code TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      type TEXT NOT NULL,
      category TEXT NOT NULL,
      balance REAL NOT NULL DEFAULT 0.0,
      description TEXT,
      active INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS journal_entries (
      id TEXT PRIMARY KEY,
      entry_number TEXT UNIQUE NOT NULL,
      entry_date TEXT NOT NULL,
      description TEXT NOT NULL,
      reference_type TEXT,
      reference_id TEXT,
      created_by_id TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'POSTED',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS journal_line_items (
      id TEXT PRIMARY KEY,
      entry_id TEXT NOT NULL,
      account_id TEXT NOT NULL,
      account_code TEXT NOT NULL,
      account_name TEXT NOT NULL,
      debit REAL NOT NULL DEFAULT 0.0,
      credit REAL NOT NULL DEFAULT 0.0,
      description TEXT
    );

    CREATE TABLE IF NOT EXISTS taxes (
      id TEXT PRIMARY KEY,
      name TEXT UNIQUE NOT NULL,
      code TEXT UNIQUE NOT NULL,
      rate_percent REAL NOT NULL,
      is_inclusive INTEGER NOT NULL DEFAULT 0,
      active INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS shifts (
      id TEXT PRIMARY KEY,
      shift_number TEXT UNIQUE NOT NULL,
      cashier_id TEXT NOT NULL,
      cashier_name TEXT NOT NULL,
      start_time TEXT NOT NULL,
      end_time TEXT,
      opening_cash REAL NOT NULL DEFAULT 0.0,
      closing_cash_actual REAL,
      closing_cash_expected REAL,
      variance REAL,
      status TEXT NOT NULL DEFAULT 'OPEN',
      approved_by_id TEXT,
      approved_by_name TEXT,
      notes TEXT
    );

    CREATE TABLE IF NOT EXISTS end_of_day_reports (
      id TEXT PRIMARY KEY,
      report_date TEXT UNIQUE NOT NULL,
      total_sales REAL NOT NULL DEFAULT 0.0,
      total_returns REAL NOT NULL DEFAULT 0.0,
      total_expenses REAL NOT NULL DEFAULT 0.0,
      net_revenue REAL NOT NULL DEFAULT 0.0,
      cash_reconciliation REAL NOT NULL DEFAULT 0.0,
      bank_reconciliation REAL NOT NULL DEFAULT 0.0,
      telebirr_reconciliation REAL NOT NULL DEFAULT 0.0,
      status TEXT NOT NULL DEFAULT 'CLOSED',
      generated_by_id TEXT NOT NULL,
      generated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS fiscal_periods (
      id TEXT PRIMARY KEY,
      period_name TEXT UNIQUE NOT NULL,
      start_date TEXT NOT NULL,
      end_date TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'OPEN',
      closed_at TEXT,
      closed_by_id TEXT
    );

    CREATE TABLE IF NOT EXISTS branches (
      id TEXT PRIMARY KEY,
      code TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      address TEXT,
      phone TEXT,
      is_main INTEGER NOT NULL DEFAULT 0,
      active INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS stock_transfers (
      id TEXT PRIMARY KEY,
      transfer_number TEXT UNIQUE NOT NULL,
      source_branch_id TEXT NOT NULL,
      target_branch_id TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'PENDING',
      created_by_id TEXT NOT NULL,
      approved_by_id TEXT,
      notes TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS stock_transfer_items (
      id TEXT PRIMARY KEY,
      transfer_id TEXT NOT NULL,
      product_id TEXT NOT NULL,
      quantity INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS stock_counts (
      id TEXT PRIMARY KEY,
      count_number TEXT UNIQUE NOT NULL,
      branch_id TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'DRAFT',
      created_by_id TEXT NOT NULL,
      approved_by_id TEXT,
      count_date TEXT NOT NULL,
      notes TEXT
    );

    CREATE TABLE IF NOT EXISTS stock_count_items (
      id TEXT PRIMARY KEY,
      count_id TEXT NOT NULL,
      product_id TEXT NOT NULL,
      product_name TEXT NOT NULL,
      expected_qty INTEGER NOT NULL,
      counted_qty INTEGER NOT NULL,
      variance INTEGER NOT NULL,
      unit_cost REAL NOT NULL,
      total_variance_cost REAL NOT NULL
    );

    CREATE TABLE IF NOT EXISTS approvals (
      id TEXT PRIMARY KEY,
      workflow_type TEXT NOT NULL,
      entity_id TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      requested_by_id TEXT NOT NULL,
      requested_by_name TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'PENDING',
      approved_by_id TEXT,
      approved_by_name TEXT,
      comments TEXT,
      created_at TEXT NOT NULL,
      resolved_at TEXT
    );
  `);

  try {
    const accCount = queryOne<any>(db, 'SELECT COUNT(*) as c FROM accounts');
    if (!accCount || accCount.c === 0) {
      const defaultAccounts = [
        ['acc_1010', '1010', 'Cash Drawer', 'ASSET', 'Cash & Equivalent', 0],
        ['acc_1020', '1020', 'Bank Account (CBE)', 'ASSET', 'Cash & Equivalent', 0],
        ['acc_1030', '1030', 'Telebirr Account', 'ASSET', 'Cash & Equivalent', 0],
        ['acc_1100', '1100', 'Accounts Receivable', 'ASSET', 'Receivables', 0],
        ['acc_1200', '1200', 'Merchandise Inventory', 'ASSET', 'Inventory', 0],
        ['acc_2100', '2100', 'Accounts Payable', 'LIABILITY', 'Payables', 0],
        ['acc_2200', '2200', 'VAT Payable', 'LIABILITY', 'Taxes', 0],
        ['acc_3000', '3000', "Owner's Capital", 'EQUITY', 'Equity', 0],
        ['acc_4000', '4000', 'Sales Revenue', 'REVENUE', 'Operating Revenue', 0],
        ['acc_5000', '5000', 'Cost of Goods Sold (COGS)', 'EXPENSE', 'Direct Cost', 0],
        ['acc_6000', '6000', 'Operating Expenses', 'EXPENSE', 'Operating Expense', 0]
      ];
      for (const a of defaultAccounts) {
        db.run('INSERT INTO accounts (id, code, name, type, category, balance, description) VALUES (?, ?, ?, ?, ?, ?, ?)', [a[0], a[1], a[2], a[3], a[4], a[5], `Standard ${a[2]} GL Account`]);
      }
    }
  } catch (_) {}

  try {
    const taxCount = queryOne<any>(db, 'SELECT COUNT(*) as c FROM taxes');
    if (!taxCount || taxCount.c === 0) {
      db.run('INSERT INTO taxes (id, name, code, rate_percent, is_inclusive, active) VALUES (?, ?, ?, ?, ?, ?)', ['tax_vat15', 'Value Added Tax (15%)', 'VAT15', 15.0, 1, 1]);
    }
  } catch (_) {}

  try {
    const branchCount = queryOne<any>(db, 'SELECT COUNT(*) as c FROM branches');
    if (!branchCount || branchCount.c === 0) {
      db.run('INSERT INTO branches (id, code, name, address, phone, is_main, active) VALUES (?, ?, ?, ?, ?, ?, ?)', ['br_main', 'BR-MAIN', 'Finot Elyas Main Store', 'Piazza Church Square, Addis Ababa', '+251 91 111 2233', 1, 1]);
    }
  } catch (_) {}

  try {
    const custCount = queryOne<any>(db, 'SELECT COUNT(*) as c FROM customers');
    if (!custCount || custCount.c === 0) {
      db.run('INSERT INTO customers (id, name, phone, email, address, tin, loyalty_number, notes, balance, active, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        ['cust_1', 'Holy Trinity Cathedral Parish', '+251 91 100 2233', 'parish@cathedral.et', 'Arat Kilo, Addis Ababa', 'TIN-998811', 'LOY-001', 'Parish account for sacred goods', 0, 1, new Date().toISOString()]
      );
    }
  } catch (_) {}

  try {
    const fpCount = queryOne<any>(db, 'SELECT COUNT(*) as c FROM fiscal_periods');
    if (!fpCount || fpCount.c === 0) {
      db.run('INSERT INTO fiscal_periods (id, period_name, start_date, end_date, status) VALUES (?, ?, ?, ?, ?)',
        ['fp_2026', 'Fiscal Year 2026', '2026-01-01', '2026-12-31', 'OPEN']
      );
    }
  } catch (_) {}
}
