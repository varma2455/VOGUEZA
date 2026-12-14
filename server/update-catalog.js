import { db } from './db.js';
import { CATEGORIES, COLLECTIONS, PRODUCTS } from './catalog-data.js';

export function updateCatalog() {
  let updated = 0;
  let inserted = 0;
  let skipped = 0;
  let categoriesUpdated = 0;
  let collectionsUpdated = 0;

  db.exec('BEGIN IMMEDIATE');
  try {
    // 1. Upsert categories safely (never delete)
    const selectCat = db.prepare('SELECT * FROM categories WHERE slug = ?');
    const updateCat = db.prepare(`
      UPDATE categories
      SET name = ?, subtitle = ?, description = ?, image = ?, editorial_image = ?, featured_links_json = ?, sort_order = ?
      WHERE slug = ?
    `);
    const insertCat = db.prepare(`
      INSERT INTO categories (slug, name, subtitle, description, image, editorial_image, featured_links_json, sort_order)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const c of CATEGORIES) {
      const existing = selectCat.get(c.slug);
      if (!existing) {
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
        categoriesUpdated++;
      } else if (
        existing.image !== c.image ||
        existing.editorial_image !== c.editorial_image ||
        existing.name !== c.name ||
        existing.subtitle !== c.subtitle ||
        existing.description !== c.description ||
        existing.featured_links_json !== c.featured_links_json ||
        existing.sort_order !== c.sort_order
      ) {
        updateCat.run(
          c.name,
          c.subtitle,
          c.description,
          c.image,
          c.editorial_image,
          c.featured_links_json,
          c.sort_order,
          c.slug
        );
        categoriesUpdated++;
      }
    }

    // 2. Upsert collections safely (never delete)
    const selectCol = db.prepare('SELECT * FROM collections WHERE slug = ?');
    const updateCol = db.prepare(`
      UPDATE collections
      SET name = ?, tagline = ?, description = ?, season = ?, image = ?, sort_order = ?
      WHERE slug = ?
    `);
    const insertCol = db.prepare(`
      INSERT INTO collections (slug, name, tagline, description, season, image, sort_order)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    for (const col of COLLECTIONS) {
      const existing = selectCol.get(col.slug);
      if (!existing) {
        insertCol.run(
          col.slug,
          col.name,
          col.tagline,
          col.description,
          col.season,
          col.image,
          col.sort_order
        );
        collectionsUpdated++;
      } else if (
        existing.image !== col.image ||
        existing.name !== col.name ||
        existing.tagline !== col.tagline ||
        existing.description !== col.description ||
        existing.season !== col.season ||
        existing.sort_order !== col.sort_order
      ) {
        updateCol.run(
          col.name,
          col.tagline,
          col.description,
          col.season,
          col.image,
          col.sort_order,
          col.slug
        );
        collectionsUpdated++;
      }
    }

    // 3. Upsert products by slug cleanly; never overwrite stock or live review counts on existing items
    const selectProd = db.prepare('SELECT * FROM products WHERE slug = ?');
    const updateProd = db.prepare(`
      UPDATE products
      SET brand = ?, name = ?, category_slug = ?, collection_slug = ?,
          price = ?, original_price = ?, discount_percent = ?, badge = ?,
          is_trending = ?, is_new_arrival = ?, is_bestseller = ?,
          image = ?, hover_image = ?, gallery_json = ?,
          sizes_json = ?, colors_json = ?, description = ?, details_json = ?
      WHERE slug = ?
    `);
    const insertProd = db.prepare(`
      INSERT INTO products (
        slug, brand, name, category_slug, collection_slug, price, original_price,
        discount_percent, badge, is_trending, is_new_arrival, is_bestseller,
        image, hover_image, gallery_json, sizes_json, colors_json, description,
        details_json, stock, rating, review_count
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const p of PRODUCTS) {
      const galleryJson = JSON.stringify(p.gallery);
      const sizesJson = JSON.stringify(p.sizes);
      const colorsJson = JSON.stringify(p.colors);
      const detailsJson = JSON.stringify(p.details);

      const existing = selectProd.get(p.slug);
      if (!existing) {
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
          galleryJson,
          sizesJson,
          colorsJson,
          p.description,
          detailsJson,
          p.stock,
          p.rating,
          p.review_count
        );
        inserted++;
        continue;
      }

      const unchanged =
        existing.brand === p.brand &&
        existing.name === p.name &&
        existing.category_slug === p.category_slug &&
        existing.collection_slug === p.collection_slug &&
        Number(existing.price) === Number(p.price) &&
        (existing.original_price ?? null) === (p.original_price ?? null) &&
        Number(existing.discount_percent || 0) === Number(p.discount_percent || 0) &&
        (existing.badge ?? null) === (p.badge ?? null) &&
        Number(existing.is_trending) === Number(p.is_trending) &&
        Number(existing.is_new_arrival) === Number(p.is_new_arrival) &&
        Number(existing.is_bestseller) === Number(p.is_bestseller) &&
        existing.image === p.image &&
        existing.hover_image === p.hover_image &&
        existing.gallery_json === galleryJson &&
        existing.sizes_json === sizesJson &&
        existing.colors_json === colorsJson &&
        existing.description === p.description &&
        existing.details_json === detailsJson;

      if (unchanged) {
        skipped++;
      } else {
        updateProd.run(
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
          galleryJson,
          sizesJson,
          colorsJson,
          p.description,
          detailsJson,
          p.slug
        );
        updated++;
      }
    }

    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  return { updated, inserted, skipped, categoriesUpdated, collectionsUpdated };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const res = updateCatalog();
  console.log(
    `updated ${res.updated} / inserted ${res.inserted} / skipped ${res.skipped} (categories updated: ${res.categoriesUpdated}, collections updated: ${res.collectionsUpdated})`
  );
}
