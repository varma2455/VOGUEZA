import { db } from './db.js';
import { hashPassword } from './auth.js';
import { CATEGORIES, COLLECTIONS, PRODUCTS } from './catalog-data.js';

export function seedDatabase() {
  // Create the production administrator from private environment variables.
  // Never reset an existing administrator's password during server restarts.
  if (process.env.NODE_ENV === 'production') {
    const adminName = process.env.ADMIN_NAME?.trim();
    const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const adminPassword = process.env.ADMIN_PASSWORD;

    if (!adminName || !adminEmail || !adminPassword || adminPassword.length < 12) {
      throw new Error(
        'Production requires ADMIN_NAME, ADMIN_EMAIL, and ADMIN_PASSWORD (minimum 12 characters).'
      );
    }

    const existingAdmin = db
      .prepare('SELECT id, role FROM users WHERE email = ?')
      .get(adminEmail);

    if (!existingAdmin) {
      db.prepare(
        'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)'
      ).run(adminName, adminEmail, hashPassword(adminPassword), 'admin');

      console.log('Production administrator account created.');
    } else if (existingAdmin.role !== 'admin') {
      throw new Error('ADMIN_EMAIL already belongs to a non-admin account.');
    } else {
      console.log('Production administrator account already exists.');
    }
  }

  const existingCategories = db.prepare('SELECT COUNT(*) as count FROM categories').get();
  if (existingCategories.count > 0) return;

  // 1. Demo accounts (development only; never create public demo credentials)
  if (process.env.NODE_ENV !== 'production') {
    const insertUser = db.prepare(
      'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)'
    );
    insertUser.run('Claire Laurent', 'claire@vogueza.com', hashPassword('Vogueza2026!'), 'customer');
    insertUser.run('Atelier Director', 'admin@vogueza.com', hashPassword('AtelierAdmin2026!'), 'admin');
  }

  // 2. Categories (MEN, WOMEN, KIDS, BEAUTY)
  const insertCat = db.prepare(`
    INSERT INTO categories (slug, name, subtitle, description, image, editorial_image, featured_links_json, sort_order)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  for (const c of CATEGORIES) {
    insertCat.run(
      c.slug,
      c.name,
      c.subtitle,
      c.description,
      c.image,
      c.editorial_image,
      c.featured_links_json,
      c.sort_order
    );
  }

  // 3. Exclusive Collections
  const insertCol = db.prepare(`
    INSERT INTO collections (slug, name, tagline, description, season, image, sort_order)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  for (const col of COLLECTIONS) {
    insertCol.run(col.slug, col.name, col.tagline, col.description, col.season, col.image, col.sort_order);
  }

  // 4. Products (synced from server/catalog-data.js)
  const insertProd = db.prepare(`
    INSERT INTO products (
      slug, brand, name, category_slug, collection_slug, price, original_price,
      discount_percent, badge, is_trending, is_new_arrival, is_bestseller,
      image, hover_image, gallery_json, sizes_json, colors_json, description,
      details_json, stock, rating, review_count
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const p of PRODUCTS) {
    insertProd.run(
      p.slug,
      p.brand,
      p.name,
      p.category_slug,
      p.collection_slug,
      p.price,
      p.original_price,
      p.discount_percent,
      p.badge,
      p.is_trending,
      p.is_new_arrival,
      p.is_bestseller,
      p.image,
      p.hover_image,
      JSON.stringify(p.gallery),
      JSON.stringify(p.sizes),
      JSON.stringify(p.colors),
      p.description,
      JSON.stringify(p.details),
      p.stock,
      p.rating,
      p.review_count
    );
  }

  // 5. Coupons
  const insertCoupon = db.prepare(
    'INSERT INTO coupons (code, discount_percent, min_spend, description, active) VALUES (?, ?, ?, ?, 1)'
  );
  insertCoupon.run('VOGUEZA20', 20, 250, '20% off orders above $250 during the Seasonal Private Edit');
  insertCoupon.run('ATELIER15', 15, 0, '15% privilege across all VOGUEZA Atelier & Beauty pieces');
  insertCoupon.run('FIRSTEDIT10', 10, 0, '10% welcome invitation on your first VOGUEZA order');

  // 6. Featured Customer Reviews & Testimonials
  const firstProd = db.prepare('SELECT id FROM products LIMIT 1').get();
  const secondProd = db.prepare('SELECT id FROM products LIMIT 1 OFFSET 1').get();
  const fifthProd = db.prepare('SELECT id FROM products LIMIT 1 OFFSET 4').get();
  const beautyProd = db.prepare("SELECT id FROM products WHERE category_slug = 'beauty' LIMIT 1").get();

  const reviews = [
    {
      product_id: firstProd?.id,
      author_name: 'Elena Rostova',
      author_title: 'Creative Architect, Milan',
      rating: 5,
      comment: 'The drape on the Double-Breasted Obsidian Trench feels sculptural yet weightless. Every stitch holds its architectural line from morning gallery visits into evening.',
      featured: 1,
    },
    {
      product_id: secondProd?.id,
      author_name: 'Sora Takahashi',
      author_title: 'Editorial Stylist, Tokyo',
      rating: 5,
      comment: 'VOGUEZA nails proportion without noise. The 30-momme silk slip moves like liquid light and arrived packaged like a collector edition.',
      featured: 1,
    },
    {
      product_id: fifthProd?.id,
      author_name: 'Marcus Vance',
      author_title: 'Art Director, London',
      rating: 5,
      comment: 'Rarely does online tailoring fit right out of the garment bag. The Super 130s Charcoal Jacket has the cleanest shoulder line I own.',
      featured: 1,
    },
    {
      product_id: beautyProd?.id,
      author_name: 'Camille Moreau',
      author_title: 'Collector, Paris',
      rating: 5,
      comment: 'Nocturne N°04 lingers on cashmere scarves for days—warm hinoki and iris without ever feeling overpowering. Truly signature.',
      featured: 1,
    },
  ];

  const insertRev = db.prepare(`
    INSERT INTO reviews (product_id, author_name, author_title, rating, comment, verified, featured)
    VALUES (?, ?, ?, ?, ?, 1, ?)
  `);
  for (const r of reviews) {
    insertRev.run(r.product_id, r.author_name, r.author_title, r.rating, r.comment, r.featured);
  }
}
