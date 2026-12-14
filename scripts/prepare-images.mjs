import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = path.resolve(import.meta.dirname, '..');
const MANIFEST_PATH = path.join(ROOT, 'scripts', 'catalog-images-manifest.json');
const PUBLIC_IMAGES = path.join(ROOT, 'public', 'images');
const CACHE_DIR = '/tmp/vogueza-src-cache';
const CREDITS_PATH = path.join(ROOT, 'CREDITS.md');

async function downloadSource(pid) {
  await fs.mkdir(CACHE_DIR, { recursive: true });
  const cacheFile = path.join(CACHE_DIR, `${pid}.jpg`);
  try {
    const stat = await fs.stat(cacheFile);
    if (stat.size > 5000) return cacheFile;
  } catch {
    // not cached yet
  }

  const url = `https://images.pexels.com/photos/${pid}/pexels-photo-${pid}.jpeg?auto=compress&cs=tinysrgb&w=1400`;
  const res = await fetch(url, {
    headers: { 'User-Agent': 'Mozilla/5.0' },
  });
  if (!res.ok) {
    throw new Error(`Failed downloading Pexels ID ${pid}: HTTP ${res.status}`);
  }
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < 5000) {
    throw new Error(`Downloaded buffer too small (${buf.length} bytes) for Pexels ID ${pid}`);
  }
  await fs.writeFile(cacheFile, buf);
  return cacheFile;
}

async function processEntry(entry) {
  const outPath = path.join(PUBLIC_IMAGES, entry.file);
  await fs.mkdir(path.dirname(outPath), { recursive: true });

  const srcPath = await downloadSource(entry.pid);
  const pos = entry.crop === 'centre' ? 'centre' : sharp.strategy.attention;

  const info = await sharp(srcPath)
    .rotate()
    .resize(1000, 1250, {
      fit: 'cover',
      position: pos,
    })
    .webp({ quality: 80, effort: 4 })
    .toFile(outPath);

  if (info.width !== 1000 || info.height !== 1250) {
    throw new Error(`Unexpected dimensions for ${entry.file}: ${info.width}x${info.height}`);
  }
  const kb = Math.round(info.size / 1024);
  return { file: entry.file, kb, width: info.width, height: info.height };
}

function buildCreditsMarkdown(manifest) {
  const lines = [
    '# VOGUEZA Image Credits',
    '',
    'All photography used in VOGUEZA is free for commercial use without mandatory attribution under the [Pexels License](https://www.pexels.com/license/).',
    'No watermarked or third-party branded images are used.',
    '',
    '| Item / Category Slug | File Name | Role | Source Page URL | Photographer | Licence |',
    '| --- | --- | --- | --- | --- | --- |',
  ];

  for (const item of manifest) {
    lines.push(
      `| \`${item.slug}\` | \`/images/${item.file}\` | ${item.role} | ${item.sourcePage} | ${item.photographer} | ${item.licence} |`
    );
  }
  lines.push('');
  return lines.join('\n');
}

async function main() {
  const manifest = JSON.parse(await fs.readFile(MANIFEST_PATH, 'utf8'));

  // Enforce uniqueness of source Pexels IDs and output file paths
  const seenPids = new Map();
  const seenFiles = new Set();
  for (const entry of manifest) {
    if (seenPids.has(entry.pid)) {
      throw new Error(`Duplicate Pexels photo ID ${entry.pid} in ${entry.file} and ${seenPids.get(entry.pid)}`);
    }
    if (seenFiles.has(entry.file)) {
      throw new Error(`Duplicate output file ${entry.file}`);
    }
    seenPids.set(entry.pid, entry.file);
    seenFiles.add(entry.file);
  }

  const results = [];
  const batchSize = 6;
  for (let i = 0; i < manifest.length; i += batchSize) {
    const batch = manifest.slice(i, i + batchSize);
    const done = await Promise.all(batch.map(processEntry));
    results.push(...done);
    for (const r of done) {
      console.log(`✓ ${r.file} (${r.width}x${r.height}, ${r.kb} KB)`);
    }
  }

  await fs.writeFile(CREDITS_PATH, buildCreditsMarkdown(manifest), 'utf8');
  console.log(`\nDone! Generated ${results.length} WebP images and updated CREDITS.md.`);
}

main().catch((err) => {
  console.error('Image preparation failed:', err);
  process.exit(1);
});
