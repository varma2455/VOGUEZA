import fs from 'node:fs/promises';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { CATEGORIES, COLLECTIONS, PRODUCTS } from '../server/catalog-data.js';

const ROOT = path.resolve(import.meta.dirname, '..');
const PUBLIC_DIR = path.join(ROOT, 'public');
const IMAGES_ROOT = path.join(PUBLIC_DIR, 'images');
const WOMEN_ONLY = process.argv.includes('--women-only');

async function walkFiles(dir) {
  const results = [];
  try {
    const entries = await fs.readdir(dir, { withFileTypes: true });
    for (const entry of entries) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        results.push(...(await walkFiles(full)));
      } else if (entry.isFile()) {
        results.push(full);
      }
    }
  } catch {
    // directory may not exist yet
  }
  return results;
}

async function main() {
  const errors = [];
  const dbPath = process.env.SQLITE_DB_PATH || path.join(ROOT, 'server', 'vogueza.db');

  const scopedCategories = WOMEN_ONLY
    ? CATEGORIES.filter((c) => c.slug === 'women')
    : CATEGORIES;
  const scopedCollections = WOMEN_ONLY ? [] : COLLECTIONS;
  const scopedProducts = WOMEN_ONLY
    ? PRODUCTS.filter((p) => p.category_slug === 'women')
    : PRODUCTS;

  // 1. Category counts check (12 per category in scope)
  const counts = {};
  for (const p of PRODUCTS) {
    counts[p.category_slug] = (counts[p.category_slug] || 0) + 1;
  }
  const requiredCats = WOMEN_ONLY ? ['women'] : ['women', 'men', 'kids', 'beauty'];
  for (const cat of requiredCats) {
    if ((counts[cat] || 0) !== 12) {
      errors.push(`Category "${cat}" has ${counts[cat] || 0} products in catalog-data.js (expected 12).`);
    }
  }

  // 2. Track referenced images & enforce zero reuse across products / categories / collections
  const globalOwnerByPath = new Map(); // imgPath -> ownerKey (e.g. "product:<slug>" or "category:<slug>:image")
  const allReferencedLocalFiles = new Set();

  function registerImage(imgPath, ownerGroup, label) {
    if (!imgPath || typeof imgPath !== 'string') {
      errors.push(`${label}: missing image path`);
      return;
    }
    if (!imgPath.startsWith('/images/')) {
      errors.push(`${label}: image path must be root-relative under /images/ (got "${imgPath}")`);
      return;
    }
    allReferencedLocalFiles.add(path.join(PUBLIC_DIR, imgPath));
    const existingOwner = globalOwnerByPath.get(imgPath);
    if (existingOwner && existingOwner !== ownerGroup) {
      errors.push(`${label}: duplicate image "${imgPath}" already used by ${existingOwner}`);
    } else {
      globalOwnerByPath.set(imgPath, ownerGroup);
    }
  }

  for (const c of scopedCategories) {
    registerImage(c.image, `category:${c.slug}:tile`, `Category ${c.slug} image`);
    registerImage(c.editorial_image, `category:${c.slug}:editorial`, `Category ${c.slug} editorial_image`);
  }

  for (const col of scopedCollections) {
    registerImage(col.image, `collection:${col.slug}`, `Collection ${col.slug} image`);
  }

  for (const p of scopedProducts) {
    if (!p.image) errors.push(`Product ${p.slug}: missing main image`);
    if (!p.hover_image) errors.push(`Product ${p.slug}: missing hover_image`);
    if (p.image && p.hover_image && p.image === p.hover_image) {
      errors.push(`Product ${p.slug}: hover_image must differ from main image`);
    }
    if (!Array.isArray(p.gallery) || p.gallery.length < 2) {
      errors.push(`Product ${p.slug}: gallery must have at least 2 images`);
    } else if (new Set(p.gallery).size !== p.gallery.length) {
      errors.push(`Product ${p.slug}: gallery contains duplicate paths`);
    }

    const owner = `product:${p.slug}`;
    registerImage(p.image, owner, `Product ${p.slug} image`);
    registerImage(p.hover_image, owner, `Product ${p.slug} hover_image`);
    for (let i = 0; i < (p.gallery || []).length; i++) {
      registerImage(p.gallery[i], owner, `Product ${p.slug} gallery[${i}]`);
    }
  }

  // 3. Verify every referenced file exists and is non-empty
  for (const absFile of allReferencedLocalFiles) {
    try {
      const stat = await fs.stat(absFile);
      if (stat.size < 1000) {
        errors.push(`Image file is suspiciously small (${stat.size} bytes): ${absFile}`);
      }
    } catch {
      errors.push(`Missing referenced image file on disk: ${absFile}`);
    }
  }

  // 4. Verify no unreferenced catalog image files sit in public/images/{products,categories,collections}/
  const diskFiles = [
    ...(await walkFiles(path.join(IMAGES_ROOT, 'products'))),
    ...(await walkFiles(path.join(IMAGES_ROOT, 'categories'))),
    ...(await walkFiles(path.join(IMAGES_ROOT, 'collections'))),
  ];
  for (const file of diskFiles) {
    if (!allReferencedLocalFiles.has(file)) {
      errors.push(`Unreferenced image file in public/images: ${path.relative(ROOT, file)}`);
    }
  }

  // 5. Verify SQLite DB matches scoped catalog data
  const db = new DatabaseSync(dbPath, { readOnly: true });
  const dbProducts = db.prepare('SELECT * FROM products').all();
  const dbBySlug = new Map(dbProducts.map((r) => [r.slug, r]));

  for (const cat of requiredCats) {
    const dbCount = dbProducts.filter((r) => r.category_slug === cat).length;
    if (dbCount !== 12) {
      errors.push(`Database (${dbPath}) category "${cat}" has ${dbCount} products (expected 12).`);
    }
  }

  for (const p of scopedProducts) {
    const row = dbBySlug.get(p.slug);
    if (!row) {
      errors.push(`Database (${dbPath}) missing product slug "${p.slug}".`);
      continue;
    }
    if (row.image !== p.image || row.hover_image !== p.hover_image || row.gallery_json !== JSON.stringify(p.gallery)) {
      errors.push(`Database (${dbPath}) images out of sync for product "${p.slug}".`);
    }
  }

  for (const c of scopedCategories) {
    const row = db.prepare('SELECT image, editorial_image FROM categories WHERE slug = ?').get(c.slug);
    if (!row || row.image !== c.image || row.editorial_image !== c.editorial_image) {
      errors.push(`Database (${dbPath}) category images out of sync for "${c.slug}".`);
    }
  }

  for (const col of scopedCollections) {
    const row = db.prepare('SELECT image FROM collections WHERE slug = ?').get(col.slug);
    if (!row || row.image !== col.image) {
      errors.push(`Database (${dbPath}) collection image out of sync for "${col.slug}".`);
    }
  }

  db.close();

  if (errors.length > 0) {
    console.error(`catalog:check FAILED (${errors.length} issue${errors.length === 1 ? '' : 's'}):`);
    for (const err of errors) {
      console.error(`  - ${err}`);
    }
    process.exit(1);
  }

  console.log(
    `catalog:check PASSED (${WOMEN_ONLY ? 'women-only scope' : 'full catalog'}: ${scopedProducts.length} products checked, ${allReferencedLocalFiles.size} unique local WebP files verified, 0 duplicates, 0 missing, 0 unreferenced).`
  );
}

main().catch((err) => {
  console.error('catalog:check errored:', err);
  process.exit(1);
});
