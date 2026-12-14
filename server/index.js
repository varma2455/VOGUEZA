import express from 'express';
import cors from 'cors';
import { db, parseJson, ORDER_STAGES, TERMINAL_ORDER_STAGE } from './db.js';
import { seedDatabase } from './seed.js';
import {
  hashPassword,
  verifyPassword,
  signToken,
  optionalAuth,
  requireAuth,
  requireAdmin,
  getOwnerKey,
} from './auth.js';

seedDatabase();

const app = express();
const PORT = process.env.PORT || 5001;
const isProduction = process.env.NODE_ENV === 'production';

const devOrigins = ['http://localhost:5173', 'http://127.0.0.1:5173', 'http://localhost:4173'];
const defaultProdOrigins = ['https://vogueza.vercel.app'];
const configuredOrigins = `${process.env.CORS_ORIGIN || ''},${process.env.FRONTEND_URL || ''}`
  .split(',')
  .map((o) => o.trim().replace(/\/+$/, ''))
  .filter(Boolean);

const allowedOrigins = isProduction
  ? [...new Set([...defaultProdOrigins, ...configuredOrigins])]
  : [...new Set([...devOrigins, ...defaultProdOrigins, ...configuredOrigins])];

app.use(
  cors({
    origin(origin, callback) {
      // Allow server-to-server, curl, and same-origin requests without an Origin header
      if (!origin) return callback(null, true);
      const normalizedOrigin = origin.replace(/\/+$/, '');
      if (allowedOrigins.includes(normalizedOrigin)) {
        return callback(null, true);
      }
      return callback(new Error(`CORS policy blocked origin: ${origin}`));
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'x-session-id'],
  })
);
app.use(express.json());
app.use(optionalAuth);

function formatProduct(row) {
  if (!row) return null;
  return {
    id: row.id,
    slug: row.slug,
    brand: row.brand,
    name: row.name,
    categorySlug: row.category_slug,
    collectionSlug: row.collection_slug,
    price: row.price,
    originalPrice: row.original_price,
    discountPercent: row.discount_percent,
    badge: row.badge,
    isTrending: Boolean(row.is_trending),
    isNewArrival: Boolean(row.is_new_arrival),
    isBestseller: Boolean(row.is_bestseller),
    image: row.image,
    hoverImage: row.hover_image,
    gallery: parseJson(row.gallery_json, [row.image]),
    sizes: parseJson(row.sizes_json, ['S', 'M', 'L']),
    colors: parseJson(row.colors_json, ['Obsidian']),
    description: row.description,
    details: parseJson(row.details_json, []),
    stock: row.stock,
    rating: Number(row.rating?.toFixed(1) || 4.8),
    reviewCount: row.review_count || 0,
    createdAt: row.created_at,
  };
}

function mergeGuestDataToUser(guestSessionId, userId) {
  if (!guestSessionId) return;
  const guestKey = `guest:${String(guestSessionId).replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const userKey = `user:${userId}`;

  const guestWishlist = db.prepare('SELECT product_id FROM wishlist_items WHERE owner_key = ?').all(guestKey);
  const insertWish = db.prepare('INSERT OR IGNORE INTO wishlist_items (owner_key, product_id) VALUES (?, ?)');
  for (const w of guestWishlist) {
    insertWish.run(userKey, w.product_id);
  }
  db.prepare('DELETE FROM wishlist_items WHERE owner_key = ?').run(guestKey);

  const guestCart = db.prepare('SELECT product_id, size, quantity FROM cart_items WHERE owner_key = ?').all(guestKey);
  for (const c of guestCart) {
    const existing = db
      .prepare('SELECT id, quantity FROM cart_items WHERE owner_key = ? AND product_id = ? AND size = ?')
      .get(userKey, c.product_id, c.size);
    if (existing) {
      db.prepare('UPDATE cart_items SET quantity = ? WHERE id = ?').run(existing.quantity + c.quantity, existing.id);
    } else {
      db.prepare('INSERT INTO cart_items (owner_key, product_id, size, quantity) VALUES (?, ?, ?, ?)').run(
        userKey,
        c.product_id,
        c.size,
        c.quantity
      );
    }
  }
  db.prepare('DELETE FROM cart_items WHERE owner_key = ?').run(guestKey);
  db.prepare('UPDATE orders SET owner_key = ? WHERE owner_key = ?').run(userKey, guestKey);
}

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', brand: 'VOGUEZA', timestamp: new Date().toISOString() });
});

app.get('/api/categories', (_req, res) => {
  const rows = db
    .prepare(
      `SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.category_slug = c.slug) as product_count
       FROM categories c ORDER BY c.sort_order ASC`
    )
    .all();

  res.json(
    rows.map((c) => ({
      id: c.id,
      slug: c.slug,
      name: c.name,
      subtitle: c.subtitle,
      description: c.description,
      image: c.image,
      editorialImage: c.editorial_image,
      featuredLinks: parseJson(c.featured_links_json, []),
      productCount: c.product_count,
    }))
  );
});

app.get('/api/collections', (_req, res) => {
  const rows = db
    .prepare(
      `SELECT col.*, (SELECT COUNT(*) FROM products p WHERE p.collection_slug = col.slug) as product_count
       FROM collections col ORDER BY col.sort_order ASC`
    )
    .all();

  res.json(
    rows.map((col) => ({
      id: col.id,
      slug: col.slug,
      name: col.name,
      tagline: col.tagline,
      description: col.description,
      season: col.season,
      image: col.image,
      productCount: col.product_count,
    }))
  );
});

app.get('/api/products', (req, res) => {
  const { category, collection, search, tag, sort, minPrice, maxPrice, size, limit } = req.query;
  const conditions = [];
  const params = [];

  if (category && category !== 'all') {
    conditions.push('LOWER(category_slug) = LOWER(?)');
    params.push(category);
  }
  if (collection && collection !== 'all') {
    conditions.push('LOWER(collection_slug) = LOWER(?)');
    params.push(collection);
  }
  if (tag === 'trending') {
    conditions.push('is_trending = 1');
  } else if (tag === 'new' || tag === 'new-arrivals') {
    conditions.push('is_new_arrival = 1');
  } else if (tag === 'bestseller') {
    conditions.push('is_bestseller = 1');
  } else if (tag === 'sale') {
    conditions.push('discount_percent > 0');
  }
  if (search) {
    const q = `%${String(search).trim()}%`;
    conditions.push('(name LIKE ? OR brand LIKE ? OR category_slug LIKE ? OR description LIKE ?)');
    params.push(q, q, q, q);
  }
  if (minPrice) {
    conditions.push('price >= ?');
    params.push(Number(minPrice));
  }
  if (maxPrice) {
    conditions.push('price <= ?');
    params.push(Number(maxPrice));
  }

  let orderBy = 'ORDER BY is_trending DESC, id DESC';
  if (sort === 'price_asc') orderBy = 'ORDER BY price ASC';
  else if (sort === 'price_desc') orderBy = 'ORDER BY price DESC';
  else if (sort === 'newest') orderBy = 'ORDER BY is_new_arrival DESC, id DESC';
  else if (sort === 'rating') orderBy = 'ORDER BY rating DESC, review_count DESC';

  const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const rows = db.prepare(`SELECT * FROM products ${whereClause} ${orderBy}`).all(...params);

  let formatted = rows.map(formatProduct);
  if (size && size !== 'all') {
    formatted = formatted.filter((p) => p.sizes.some((s) => s.toLowerCase() === String(size).toLowerCase()));
  }
  if (limit) {
    formatted = formatted.slice(0, Number(limit));
  }
  res.json(formatted);
});

app.get('/api/products/recently-viewed', (req, res) => {
  const ownerKey = getOwnerKey(req);
  const rows = db
    .prepare(
      `SELECT p.* FROM recently_viewed rv
       JOIN products p ON p.id = rv.product_id
       WHERE rv.owner_key = ?
       ORDER BY rv.viewed_at DESC LIMIT 8`
    )
    .all(ownerKey);
  res.json(rows.map(formatProduct));
});

app.get('/api/products/recommendations', (req, res) => {
  const ownerKey = getOwnerKey(req);
  const preferredCats = db
    .prepare(
      `SELECT DISTINCT p.category_slug FROM (
         SELECT product_id FROM recently_viewed WHERE owner_key = ?
         UNION
         SELECT product_id FROM wishlist_items WHERE owner_key = ?
         UNION
         SELECT product_id FROM cart_items WHERE owner_key = ?
       ) u JOIN products p ON p.id = u.product_id`
    )
    .all(ownerKey, ownerKey, ownerKey)
    .map((r) => r.category_slug);

  let rows;
  if (preferredCats.length > 0) {
    const placeholders = preferredCats.map(() => '?').join(',');
    rows = db
      .prepare(
        `SELECT * FROM products
         WHERE category_slug IN (${placeholders})
         ORDER BY is_bestseller DESC, rating DESC LIMIT 8`
      )
      .all(...preferredCats);
  } else {
    rows = db
      .prepare('SELECT * FROM products ORDER BY is_bestseller DESC, rating DESC LIMIT 8')
      .all();
  }
  res.json(rows.map(formatProduct));
});

app.get('/api/products/:idOrSlug', (req, res) => {
  const { idOrSlug } = req.params;
  const row = /^\d+$/.test(idOrSlug)
    ? db.prepare('SELECT * FROM products WHERE id = ?').get(Number(idOrSlug))
    : db.prepare('SELECT * FROM products WHERE slug = ?').get(idOrSlug);

  if (!row) return res.status(404).json({ error: 'Piece not found in the VOGUEZA archive.' });

  const reviews = db
    .prepare('SELECT * FROM reviews WHERE product_id = ? ORDER BY id DESC')
    .all(row.id)
    .map((r) => ({
      id: r.id,
      authorName: r.author_name,
      authorTitle: r.author_title,
      rating: r.rating,
      comment: r.comment,
      verified: Boolean(r.verified),
      createdAt: r.created_at,
    }));

  const related = db
    .prepare('SELECT * FROM products WHERE category_slug = ? AND id != ? ORDER BY is_trending DESC LIMIT 4')
    .all(row.category_slug, row.id)
    .map(formatProduct);

  res.json({ ...formatProduct(row), reviews, related });
});

app.post('/api/products/:id/view', (req, res) => {
  const productId = Number(req.params.id);
  const ownerKey = getOwnerKey(req);
  const exists = db.prepare('SELECT id FROM products WHERE id = ?').get(productId);
  if (!exists) return res.status(404).json({ error: 'Product not found' });

  db.prepare(
    `INSERT INTO recently_viewed (owner_key, product_id, viewed_at)
     VALUES (?, ?, datetime('now'))
     ON CONFLICT(owner_key, product_id) DO UPDATE SET viewed_at = datetime('now')`
  ).run(ownerKey, productId);

  res.json({ ok: true });
});

app.post('/api/products/:id/reviews', (req, res) => {
  const productId = Number(req.params.id);
  const { authorName, authorTitle, rating, comment } = req.body;
  if (!authorName?.trim() || !comment?.trim()) {
    return res.status(400).json({ error: 'Name and review comment are required.' });
  }
  const prod = db.prepare('SELECT id FROM products WHERE id = ?').get(productId);
  if (!prod) return res.status(404).json({ error: 'Product not found.' });

  const cleanRating = Math.min(5, Math.max(1, Number(rating) || 5));
  const result = db
    .prepare(
      'INSERT INTO reviews (product_id, author_name, author_title, rating, comment, verified) VALUES (?, ?, ?, ?, ?, 1)'
    )
    .run(productId, authorName.trim(), (authorTitle || 'Verified Client').trim(), cleanRating, comment.trim());

  const stats = db
    .prepare('SELECT AVG(rating) as avg_rating, COUNT(*) as cnt FROM reviews WHERE product_id = ?')
    .get(productId);
  db.prepare('UPDATE products SET rating = ?, review_count = ? WHERE id = ?').run(
    Number(stats.avg_rating || 5),
    stats.cnt || 1,
    productId
  );

  res.status(201).json({
    id: result.lastInsertRowid,
    authorName: authorName.trim(),
    authorTitle: (authorTitle || 'Verified Client').trim(),
    rating: cleanRating,
    comment: comment.trim(),
    verified: true,
    createdAt: new Date().toISOString(),
  });
});

// Auth routes
app.post('/api/auth/register', (req, res) => {
  const { name, email, password } = req.body;
  if (!name?.trim() || !email?.trim() || !password || password.length < 6) {
    return res.status(400).json({ error: 'Please provide a valid name, email, and password (6+ characters).' });
  }
  const normalizedEmail = email.trim().toLowerCase();
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(normalizedEmail);
  if (existing) {
    return res.status(409).json({ error: 'An account with this email already exists.' });
  }

  const info = db
    .prepare('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)')
    .run(name.trim(), normalizedEmail, hashPassword(password), 'customer');

  const row = db
    .prepare('SELECT id, name, email, role, shipping_address_json, created_at FROM users WHERE id = ?')
    .get(Number(info.lastInsertRowid));
  const user = {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    createdAt: row.created_at,
    shippingAddress: null,
  };
  mergeGuestDataToUser(req.headers['x-session-id'], user.id);
  const token = signToken({ id: user.id, name: user.name, email: user.email, role: user.role });
  res.status(201).json({ token, user });
});

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  const normalizedEmail = String(email || '').trim().toLowerCase();
  const row = db.prepare('SELECT * FROM users WHERE email = ?').get(normalizedEmail);
  if (!row || !verifyPassword(String(password || ''), row.password_hash)) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }
  const user = {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    createdAt: row.created_at,
    shippingAddress: parseJson(row.shipping_address_json, null),
  };
  mergeGuestDataToUser(req.headers['x-session-id'], user.id);
  const token = signToken({ id: row.id, name: row.name, email: row.email, role: row.role });
  res.json({ token, user });
});

app.get('/api/auth/me', requireAuth, (req, res) => {
  const row = db
    .prepare('SELECT id, name, email, role, shipping_address_json, created_at FROM users WHERE id = ?')
    .get(req.user.id);
  if (!row) return res.status(404).json({ error: 'User not found' });
  res.json({
    user: {
      id: row.id,
      name: row.name,
      email: row.email,
      role: row.role,
      created_at: row.created_at,
      createdAt: row.created_at,
      shippingAddress: parseJson(row.shipping_address_json, null),
    },
  });
});

app.patch('/api/auth/me', requireAuth, (req, res) => {
  const body = req.body || {};
  if ('role' in body || 'email' in body || 'password' in body || 'password_hash' in body) {
    return res.status(400).json({ error: 'Only name and shippingAddress can be updated.' });
  }

  const row = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  if (!row) return res.status(404).json({ error: 'User not found.' });

  const nextName = body.name !== undefined ? String(body.name).trim() : row.name;
  if (!nextName) {
    return res.status(400).json({ error: 'Name cannot be empty.' });
  }

  let nextAddressJson = row.shipping_address_json;
  if (body.shippingAddress !== undefined) {
    if (body.shippingAddress === null) {
      nextAddressJson = null;
    } else if (typeof body.shippingAddress === 'object') {
      const a = body.shippingAddress;
      nextAddressJson = JSON.stringify({
        address: String(a.address || '').trim(),
        city: String(a.city || '').trim(),
        postalCode: String(a.postalCode || '').trim(),
        country: String(a.country || '').trim(),
      });
    }
  }

  db.prepare('UPDATE users SET name = ?, shipping_address_json = ? WHERE id = ?').run(
    nextName,
    nextAddressJson,
    row.id
  );

  const updated = db
    .prepare('SELECT id, name, email, role, shipping_address_json, created_at FROM users WHERE id = ?')
    .get(row.id);

  const user = {
    id: updated.id,
    name: updated.name,
    email: updated.email,
    role: updated.role,
    created_at: updated.created_at,
    createdAt: updated.created_at,
    shippingAddress: parseJson(updated.shipping_address_json, null),
  };
  const token = signToken({ id: user.id, name: user.name, email: user.email, role: user.role });
  res.json({ user, token });
});

// Wishlist routes
app.get('/api/wishlist', (req, res) => {
  const ownerKey = getOwnerKey(req);
  const rows = db
    .prepare(
      `SELECT p.* FROM wishlist_items w
       JOIN products p ON p.id = w.product_id
       WHERE w.owner_key = ?
       ORDER BY w.created_at DESC`
    )
    .all(ownerKey);
  res.json(rows.map(formatProduct));
});

app.post('/api/wishlist/toggle', (req, res) => {
  const ownerKey = getOwnerKey(req);
  const productId = Number(req.body.productId);
  const exists = db.prepare('SELECT id FROM products WHERE id = ?').get(productId);
  if (!exists) return res.status(404).json({ error: 'Product not found.' });

  const current = db
    .prepare('SELECT id FROM wishlist_items WHERE owner_key = ? AND product_id = ?')
    .get(ownerKey, productId);

  let wishlisted = false;
  if (current) {
    db.prepare('DELETE FROM wishlist_items WHERE id = ?').run(current.id);
    wishlisted = false;
  } else {
    db.prepare('INSERT INTO wishlist_items (owner_key, product_id) VALUES (?, ?)').run(ownerKey, productId);
    wishlisted = true;
  }

  const items = db
    .prepare(
      `SELECT p.* FROM wishlist_items w
       JOIN products p ON p.id = w.product_id
       WHERE w.owner_key = ? ORDER BY w.created_at DESC`
    )
    .all(ownerKey)
    .map(formatProduct);

  res.json({ wishlisted, items });
});

// Cart routes
function getFormattedCart(ownerKey) {
  const rows = db
    .prepare(
      `SELECT c.id as item_id, c.size, c.quantity, p.*
       FROM cart_items c
       JOIN products p ON p.id = c.product_id
       WHERE c.owner_key = ?
       ORDER BY c.created_at DESC`
    )
    .all(ownerKey);

  const items = rows.map((r) => ({
    itemId: r.item_id,
    size: r.size,
    quantity: r.quantity,
    product: formatProduct(r),
  }));
  const subtotal = items.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const count = items.reduce((sum, item) => sum + item.quantity, 0);
  return { items, subtotal, count };
}

app.get('/api/cart', (req, res) => {
  res.json(getFormattedCart(getOwnerKey(req)));
});

app.post('/api/cart', (req, res) => {
  const ownerKey = getOwnerKey(req);
  const productId = Number(req.body.productId);
  const quantity = Math.max(1, Number(req.body.quantity) || 1);
  const product = db.prepare('SELECT * FROM products WHERE id = ?').get(productId);
  if (!product) return res.status(404).json({ error: 'Product not found.' });

  const sizes = parseJson(product.sizes_json, ['M']);
  const size = String(req.body.size || sizes[0] || 'M');

  const existing = db
    .prepare('SELECT id, quantity FROM cart_items WHERE owner_key = ? AND product_id = ? AND size = ?')
    .get(ownerKey, productId, size);

  if (existing) {
    db.prepare('UPDATE cart_items SET quantity = ? WHERE id = ?').run(existing.quantity + quantity, existing.id);
  } else {
    db.prepare('INSERT INTO cart_items (owner_key, product_id, size, quantity) VALUES (?, ?, ?, ?)').run(
      ownerKey,
      productId,
      size,
      quantity
    );
  }

  res.status(201).json(getFormattedCart(ownerKey));
});

app.patch('/api/cart/:itemId', (req, res) => {
  const ownerKey = getOwnerKey(req);
  const itemId = Number(req.params.itemId);
  const quantity = Number(req.body.quantity);
  if (quantity <= 0) {
    db.prepare('DELETE FROM cart_items WHERE id = ? AND owner_key = ?').run(itemId, ownerKey);
  } else {
    db.prepare('UPDATE cart_items SET quantity = ? WHERE id = ? AND owner_key = ?').run(quantity, itemId, ownerKey);
  }
  res.json(getFormattedCart(ownerKey));
});

app.delete('/api/cart/:itemId', (req, res) => {
  const ownerKey = getOwnerKey(req);
  db.prepare('DELETE FROM cart_items WHERE id = ? AND owner_key = ?').run(Number(req.params.itemId), ownerKey);
  res.json(getFormattedCart(ownerKey));
});

app.post('/api/cart/apply-coupon', (req, res) => {
  const code = String(req.body.code || '').trim().toUpperCase();
  const subtotal = Number(req.body.subtotal) || 0;
  const coupon = db.prepare('SELECT * FROM coupons WHERE code = ? AND active = 1').get(code);
  if (!coupon) {
    return res.status(404).json({ error: 'Invalid or expired privilege code.' });
  }
  if (subtotal < coupon.min_spend) {
    return res.status(400).json({ error: `Minimum spend of $${coupon.min_spend} required for ${coupon.code}.` });
  }
  const discountAmount = Math.round((subtotal * coupon.discount_percent) / 100);
  res.json({
    code: coupon.code,
    discountPercent: coupon.discount_percent,
    discountAmount,
    description: coupon.description,
  });
});

// Orders & Checkout
function getOrderEvents(orderRow) {
  const events = db
    .prepare('SELECT id, order_id, stage, location, note, created_at FROM order_events WHERE order_id = ? ORDER BY id ASC')
    .all(orderRow.id);

  if (events.length === 0) {
    return [
      {
        id: 0,
        orderId: orderRow.id,
        stage: orderRow.status || 'Atelier Processing',
        location: 'VOGUEZA Atelier',
        note: 'Order status recorded.',
        createdAt: orderRow.created_at,
      },
    ];
  }

  return events.map((ev) => ({
    id: ev.id,
    orderId: ev.order_id,
    stage: ev.stage,
    location: ev.location,
    note: ev.note,
    createdAt: ev.created_at,
  }));
}

function formatOrder(o) {
  return {
    id: o.id,
    orderNumber: o.order_number,
    customerName: o.customer_name,
    customerEmail: o.customer_email,
    shippingAddress: parseJson(o.shipping_address_json, {}),
    items: parseJson(o.items_json, []),
    subtotal: o.subtotal,
    discount: o.discount,
    couponCode: o.coupon_code,
    total: o.total,
    status: o.status,
    courier: o.courier || null,
    trackingNumber: o.tracking_number || null,
    trackingUrl: o.tracking_url || null,
    estimatedDelivery: o.estimated_delivery || null,
    events: getOrderEvents(o),
    createdAt: o.created_at,
  };
}

app.post('/api/orders', (req, res) => {
  const ownerKey = getOwnerKey(req);
  const { customerName, customerEmail, shippingAddress, couponCode } = req.body;
  if (!customerName?.trim() || !customerEmail?.trim() || !shippingAddress?.address) {
    return res.status(400).json({ error: 'Please complete your name, email, and shipping address.' });
  }

  const cart = getFormattedCart(ownerKey);
  if (cart.items.length === 0) {
    return res.status(400).json({ error: 'Your shopping bag is currently empty.' });
  }

  let discount = 0;
  let appliedCode = null;
  if (couponCode) {
    const coupon = db.prepare('SELECT * FROM coupons WHERE code = ? AND active = 1').get(String(couponCode).toUpperCase());
    if (coupon && cart.subtotal >= coupon.min_spend) {
      discount = Math.round((cart.subtotal * coupon.discount_percent) / 100);
      appliedCode = coupon.code;
    }
  }

  const total = Math.max(0, cart.subtotal - discount);
  const orderNumber = `VGZ-${Date.now().toString().slice(-6)}`;
  const etaDate = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

  const info = db
    .prepare(
      `INSERT INTO orders (
        order_number, owner_key, customer_name, customer_email,
        shipping_address_json, items_json, subtotal, discount, coupon_code, total, status, estimated_delivery
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Atelier Processing', ?)`
    )
    .run(
      orderNumber,
      ownerKey,
      customerName.trim(),
      customerEmail.trim(),
      JSON.stringify(shippingAddress),
      JSON.stringify(cart.items),
      cart.subtotal,
      discount,
      appliedCode,
      total,
      etaDate
    );

  const orderId = Number(info.lastInsertRowid);
  const insertEvent = db.prepare(
    'INSERT INTO order_events (order_id, stage, location, note) VALUES (?, ?, ?, ?)'
  );
  insertEvent.run(orderId, 'Order Placed', 'VOGUEZA Online Atelier', 'Order confirmed and received.');
  insertEvent.run(orderId, 'Atelier Processing', 'Milan Atelier', 'Garment inspection and preparation in progress.');

  db.prepare('DELETE FROM cart_items WHERE owner_key = ?').run(ownerKey);

  const createdOrder = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
  res.status(201).json(formatOrder(createdOrder));
});

app.get('/api/orders', (req, res) => {
  const ownerKey = getOwnerKey(req);
  const { orderNumber, email } = req.query;
  let rows;
  if (orderNumber) {
    const cleanNum = String(orderNumber).trim();
    const candidate = db.prepare('SELECT * FROM orders WHERE UPPER(order_number) = UPPER(?)').get(cleanNum);
    if (!candidate) {
      return res.json([]);
    }
    const ownsOrder =
      candidate.owner_key === ownerKey ||
      (req.user?.id && candidate.owner_key === `user:${req.user.id}`) ||
      req.user?.role === 'admin';
    const matchesEmail =
      email &&
      String(email).trim().toLowerCase() === String(candidate.customer_email || '').trim().toLowerCase();

    if (!ownsOrder && !matchesEmail) {
      return res.json([]);
    }
    rows = [candidate];
  } else {
    rows = db.prepare('SELECT * FROM orders WHERE owner_key = ? ORDER BY id DESC').all(ownerKey);
  }
  res.json(rows.map(formatOrder));
});

// Admin Order Management
app.get('/api/admin/orders', requireAdmin, (_req, res) => {
  const rows = db.prepare('SELECT * FROM orders ORDER BY id DESC').all();
  res.json(rows.map(formatOrder));
});

app.patch('/api/admin/orders/:id/status', requireAdmin, (req, res) => {
  const orderId = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
  if (!existing) {
    return res.status(404).json({ error: 'Order not found.' });
  }

  const stage = String(req.body.stage || '').trim();
  const location = String(req.body.location || '').trim();
  const note = String(req.body.note || '').trim();
  const isAllowed = ORDER_STAGES.includes(stage) || stage === TERMINAL_ORDER_STAGE;
  if (!isAllowed) {
    return res.status(400).json({ error: `Invalid stage "${stage}".` });
  }

  if (existing.status === 'Delivered' || existing.status === TERMINAL_ORDER_STAGE) {
    return res.status(400).json({ error: `Cannot modify an order already marked ${existing.status}.` });
  }

  if (stage !== TERMINAL_ORDER_STAGE) {
    const currentIdx = ORDER_STAGES.indexOf(existing.status);
    const nextIdx = ORDER_STAGES.indexOf(stage);
    if (currentIdx !== -1 && nextIdx <= currentIdx) {
      return res.status(400).json({
        error: `Order stage can only move forward from "${existing.status}" (or to Cancelled).`,
      });
    }
  }

  db.prepare('INSERT INTO order_events (order_id, stage, location, note) VALUES (?, ?, ?, ?)').run(
    orderId,
    stage,
    location || 'VOGUEZA Atelier',
    note
  );

  const nextCourier = req.body.courier !== undefined ? String(req.body.courier || '').trim() || null : existing.courier;
  const nextTrackingNumber =
    req.body.trackingNumber !== undefined
      ? String(req.body.trackingNumber || '').trim() || null
      : existing.tracking_number;
  const nextTrackingUrl =
    req.body.trackingUrl !== undefined
      ? String(req.body.trackingUrl || '').trim() || null
      : existing.tracking_url;
  const nextEta =
    req.body.estimatedDelivery !== undefined
      ? String(req.body.estimatedDelivery || '').trim() || null
      : existing.estimated_delivery;

  db.prepare(
    `UPDATE orders SET status = ?, courier = ?, tracking_number = ?, tracking_url = ?, estimated_delivery = ? WHERE id = ?`
  ).run(stage, nextCourier, nextTrackingNumber, nextTrackingUrl, nextEta, orderId);

  const updated = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
  res.json(formatOrder(updated));
});

// Testimonials & Newsletter
app.get('/api/testimonials', (_req, res) => {
  const rows = db
    .prepare(
      `SELECT r.*, p.name as product_name, p.slug as product_slug
       FROM reviews r
       LEFT JOIN products p ON p.id = r.product_id
       WHERE r.featured = 1
       ORDER BY r.id DESC LIMIT 6`
    )
    .all();

  res.json(
    rows.map((r) => ({
      id: r.id,
      authorName: r.author_name,
      authorTitle: r.author_title,
      rating: r.rating,
      comment: r.comment,
      productName: r.product_name,
      productSlug: r.product_slug,
    }))
  );
});

app.post('/api/newsletter', (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }
  const existing = db.prepare('SELECT id FROM newsletter_subscribers WHERE email = ?').get(email);
  if (existing) {
    return res.json({ message: 'You are already inscribed in The VOGUEZA Edit.', alreadySubscribed: true });
  }
  db.prepare('INSERT INTO newsletter_subscribers (email) VALUES (?)').run(email);
  res.status(201).json({ message: 'Welcome to The VOGUEZA Edit. Use code FIRSTEDIT10 for 10% privilege.' });
});

// Admin Product Management (live sync with homepage!)
app.post('/api/admin/products', requireAdmin, (req, res) => {
  const {
    brand,
    name,
    categorySlug,
    collectionSlug,
    price,
    originalPrice,
    badge,
    isTrending,
    isNewArrival,
    isBestseller,
    image,
    hoverImage,
    sizes,
    colors,
    description,
    details,
  } = req.body;

  if (!name?.trim() || !brand?.trim() || !price || !image?.trim()) {
    return res.status(400).json({ error: 'Brand, product name, price, and primary image are required.' });
  }

  const slugBase = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  const slug = `${slugBase}-${Date.now().toString().slice(-4)}`;
  const numericPrice = Number(price);
  const numericOrig = originalPrice ? Number(originalPrice) : null;
  const discountPercent =
    numericOrig && numericOrig > numericPrice ? Math.round(((numericOrig - numericPrice) / numericOrig) * 100) : 0;

  const info = db
    .prepare(
      `INSERT INTO products (
        slug, brand, name, category_slug, collection_slug, price, original_price,
        discount_percent, badge, is_trending, is_new_arrival, is_bestseller,
        image, hover_image, gallery_json, sizes_json, colors_json, description,
        details_json, stock, rating, review_count
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 20, 5.0, 1)`
    )
    .run(
      slug,
      brand.trim().toUpperCase(),
      name.trim(),
      categorySlug || 'women',
      collectionSlug || 'the-essentials',
      numericPrice,
      numericOrig,
      discountPercent,
      badge || 'NEW ARRIVAL',
      isTrending !== false ? 1 : 0,
      isNewArrival !== false ? 1 : 0,
      isBestseller ? 1 : 0,
      image.trim(),
      (hoverImage || image).trim(),
      JSON.stringify([image.trim(), (hoverImage || image).trim()]),
      JSON.stringify(Array.isArray(sizes) && sizes.length ? sizes : ['XS', 'S', 'M', 'L']),
      JSON.stringify(Array.isArray(colors) && colors.length ? colors : ['Obsidian', 'Ivory']),
      description?.trim() || 'Crafted in the VOGUEZA Atelier with refined architectural proportions.',
      JSON.stringify(Array.isArray(details) && details.length ? details : ['VOGUEZA Atelier Signature Piece'])
    );

  const created = db.prepare('SELECT * FROM products WHERE id = ?').get(Number(info.lastInsertRowid));
  res.status(201).json(formatProduct(created));
});

app.put('/api/admin/products/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Product not found.' });

  const price = req.body.price !== undefined ? Number(req.body.price) : existing.price;
  const originalPrice =
    req.body.originalPrice !== undefined
      ? req.body.originalPrice
        ? Number(req.body.originalPrice)
        : null
      : existing.original_price;
  const discountPercent =
    originalPrice && originalPrice > price ? Math.round(((originalPrice - price) / originalPrice) * 100) : 0;

  db.prepare(
    `UPDATE products SET
      brand = ?, name = ?, category_slug = ?, collection_slug = ?,
      price = ?, original_price = ?, discount_percent = ?, badge = ?,
      is_trending = ?, is_new_arrival = ?, is_bestseller = ?,
      image = ?, hover_image = ?, description = ?
     WHERE id = ?`
  ).run(
    (req.body.brand ?? existing.brand).toUpperCase(),
    req.body.name ?? existing.name,
    req.body.categorySlug ?? existing.category_slug,
    req.body.collectionSlug ?? existing.collection_slug,
    price,
    originalPrice,
    discountPercent,
    req.body.badge ?? existing.badge,
    req.body.isTrending !== undefined ? (req.body.isTrending ? 1 : 0) : existing.is_trending,
    req.body.isNewArrival !== undefined ? (req.body.isNewArrival ? 1 : 0) : existing.is_new_arrival,
    req.body.isBestseller !== undefined ? (req.body.isBestseller ? 1 : 0) : existing.is_bestseller,
    req.body.image ?? existing.image,
    req.body.hoverImage ?? existing.hover_image,
    req.body.description ?? existing.description,
    id
  );

  const updated = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
  res.json(formatProduct(updated));
});

app.delete('/api/admin/products/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  db.prepare('DELETE FROM products WHERE id = ?').run(id);
  res.json({ deleted: true, id });
});

app.listen(PORT, () => {
  console.log(`VOGUEZA Atelier API running at http://localhost:${PORT}`);
});
