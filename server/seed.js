import { db } from './db.js';
import { hashPassword } from './auth.js';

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
  const categories = [
    {
      slug: 'women',
      name: 'WOMEN',
      subtitle: 'Architectural Tailoring & Silk',
      description: 'Sculptural outerwear, fluid silk separates, and quiet evening silhouettes.',
      image: 'https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=1000&q=80',
      editorial_image: 'https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=1000&q=80',
      featured_links_json: JSON.stringify([
        'Coats & Trench',
        'Dresses & Evening',
        'Cashmere Knitwear',
        'Tailored Trousers',
        'Leather Bags',
      ]),
      sort_order: 1,
    },
    {
      slug: 'men',
      name: 'MEN',
      subtitle: 'Monochrome Precision',
      description: 'Double-breasted suiting, Japanese selvedge denim, and structured knitwear.',
      image: 'https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=1000&q=80',
      editorial_image: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=1000&q=80',
      featured_links_json: JSON.stringify([
        'Structured Suiting',
        'Overcoats & Jackets',
        'Merino Essentials',
        'Relaxed Shirts',
        'Footwear & Leather',
      ]),
      sort_order: 2,
    },
    {
      slug: 'kids',
      name: 'KIDS',
      subtitle: 'Playful Refinement',
      description: 'Organic cotton tailoring and heirloom knits crafted for effortless movement.',
      image: 'https://images.unsplash.com/photo-1519238263530-99bdd11df2ea?auto=format&fit=crop&w=1000&q=80',
      editorial_image: 'https://images.unsplash.com/photo-1503919545889-aef636e10ad4?auto=format&fit=crop&w=1000&q=80',
      featured_links_json: JSON.stringify([
        'Junior Tailoring',
        'Organic Cotton Sets',
        'Knitwear & Cardigans',
        'Occasionwear',
        'Mini Accessories',
      ]),
      sort_order: 3,
    },
    {
      slug: 'beauty',
      name: 'BEAUTY',
      subtitle: 'Botanical Apothecary & Scent',
      description: 'Velvet matte pigments, cold-pressed serums, and signature extrait fragrances.',
      image: 'https://images.unsplash.com/photo-1616683693504-3ea7e9ad6fec?auto=format&fit=crop&w=1000&q=80',
      editorial_image: 'https://images.unsplash.com/photo-1571781926291-c477ebfd024b?auto=format&fit=crop&w=1000&q=80',
      featured_links_json: JSON.stringify([
        'Extrait de Parfum',
        'Botanical Skincare',
        'Velvet Lip Atelier',
        'Illuminating Serums',
        'Gift Coffrets',
      ]),
      sort_order: 4,
    },
  ];

  const insertCat = db.prepare(`
    INSERT INTO categories (slug, name, subtitle, description, image, editorial_image, featured_links_json, sort_order)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  for (const c of categories) {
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
  const collections = [
    {
      slug: 'the-essentials',
      name: 'THE ESSENTIALS',
      tagline: 'Foundations of Quiet Wardrobe Architecture',
      description: 'Timeless merino knitwear, crisp organic poplin, and fluid tailoring designed for year-round rotation.',
      season: 'PERMANENT ARCHIVE',
      image: 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=1000&q=80',
      sort_order: 1,
    },
    {
      slug: 'urban-luxe',
      name: 'URBAN LUXE',
      tagline: 'Metropolitan Poise After Dusk',
      description: 'Sharp double-faced wool coats, obsidian leather, and luminous satin constructed for city evenings.',
      season: 'AUTUMN / WINTER 26',
      image: 'https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=1000&q=80',
      sort_order: 2,
    },
    {
      slug: 'summer-stories',
      name: 'SUMMER STORIES',
      tagline: 'Sun-Washed Linen & Coastal Ivory',
      description: 'Breathable Italian linen drapes, woven raffia silhouettes, and sun-drenched neutral tonalities.',
      season: 'RESORT CAPSULE',
      image: 'https://images.unsplash.com/photo-1469334031218-e382a71b716b?auto=format&fit=crop&w=1000&q=80',
      sort_order: 3,
    },
    {
      slug: 'minimal-form',
      name: 'MINIMAL FORM',
      tagline: 'Reduction to Pure Line & Proportion',
      description: 'Monolithic silhouettes devoid of ornament—letting raw fabric weight and cut speak.',
      season: 'ATELIER SERIES 04',
      image: 'https://images.unsplash.com/photo-1445205170230-053b83016050?auto=format&fit=crop&w=1200&q=80',
      sort_order: 4,
    },
    {
      slug: 'street-culture',
      name: 'STREET CULTURE',
      tagline: 'Elevated Utility Meets Raw Edge',
      description: 'Heavyweight loopback jersey, technical outerwear, and sculptural footwear with contemporary proportion.',
      season: 'CAPSULE DROP 09',
      image: 'https://images.unsplash.com/photo-1552374196-1ab2a1c593e8?auto=format&fit=crop&w=1000&q=80',
      sort_order: 5,
    },
  ];

  const insertCol = db.prepare(`
    INSERT INTO collections (slug, name, tagline, description, season, image, sort_order)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  for (const col of collections) {
    insertCol.run(col.slug, col.name, col.tagline, col.description, col.season, col.image, col.sort_order);
  }

  // 4. 20 Realistic Fashion Products
  const products = [
    {
      slug: 'atelier-double-breasted-wool-trench',
      brand: 'VOGUEZA ATELIER',
      name: 'Double-Breasted Obsidian Wool Trench',
      category_slug: 'women',
      collection_slug: 'urban-luxe',
      price: 680,
      original_price: 850,
      discount_percent: 20,
      badge: 'NEW ARRIVAL',
      is_trending: 1,
      is_new_arrival: 1,
      is_bestseller: 1,
      image: 'https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=1000&q=80',
      hover_image: 'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=1000&q=80',
      gallery: [
        'https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=1000&q=80',
        'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=1000&q=80',
        'https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=1000&q=80',
      ],
      sizes: ['XS', 'S', 'M', 'L'],
      colors: ['Obsidian Black', 'Warm Sand'],
      description: 'Cut from double-faced virgin wool milled in Biella, featuring storm-flap tailoring, horn buttons, and an elongated tie waist.',
      details: ['100% Virgin Melton Wool', 'Cupro satin half-lining', 'Dry clean only', 'Made in Italy'],
      stock: 14,
      rating: 4.9,
      review_count: 34,
    },
    {
      slug: 'maison-noir-sculpted-silk-slip-dress',
      brand: 'MAISON NOIR',
      name: 'Bias-Cut Ivory Silk Charmeuse Dress',
      category_slug: 'women',
      collection_slug: 'minimal-form',
      price: 420,
      original_price: 495,
      discount_percent: 15,
      badge: 'BESTSELLER',
      is_trending: 1,
      is_new_arrival: 0,
      is_bestseller: 1,
      image: 'https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=1000&q=80',
      hover_image: 'https://images.unsplash.com/photo-1566174053879-31528523f8ae?auto=format&fit=crop&w=1000&q=80',
      gallery: [
        'https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=1000&q=80',
        'https://images.unsplash.com/photo-1566174053879-31528523f8ae?auto=format&fit=crop&w=1000&q=80',
      ],
      sizes: ['XS', 'S', 'M', 'L'],
      colors: ['Ivory Pearl', 'Espresso'],
      description: 'Fluid bias-cut silhouette in 30-momme mulberry silk charmeuse with delicate French seams and low sculptural back.',
      details: ['100% Mulberry Silk (30 momme)', 'Bias-cut drape', 'Invisible side zip', 'Specialist dry clean'],
      stock: 19,
      rating: 4.9,
      review_count: 28,
    },
    {
      slug: 'studio-ko-architectural-blazer-ivory',
      brand: 'STUDIO KŌ',
      name: 'Single-Breasted Architectural Linen Blazer',
      category_slug: 'women',
      collection_slug: 'summer-stories',
      price: 365,
      original_price: 450,
      discount_percent: 19,
      badge: 'NEW ARRIVAL',
      is_trending: 1,
      is_new_arrival: 1,
      is_bestseller: 0,
      image: 'https://images.unsplash.com/photo-1581044777550-4cfa60707c03?auto=format&fit=crop&w=1000&q=80',
      hover_image: 'https://images.unsplash.com/photo-1551488831-00ddcb6c6bd3?auto=format&fit=crop&w=1000&q=80',
      gallery: [
        'https://images.unsplash.com/photo-1581044777550-4cfa60707c03?auto=format&fit=crop&w=1000&q=80',
        'https://images.unsplash.com/photo-1551488831-00ddcb6c6bd3?auto=format&fit=crop&w=1000&q=80',
      ],
      sizes: ['XS', 'S', 'M', 'L', 'XL'],
      colors: ['Raw Oat', 'Chalk'],
      description: 'Relaxed dropped-shoulder tailoring in heavyweight Belgian linen with peak lapels and concealed internal pocket.',
      details: ['100% Belgian Flax Linen', 'Unstructured soft shoulder', 'Mother-of-pearl buttons', 'Tailored in Portugal'],
      stock: 22,
      rating: 4.8,
      review_count: 19,
    },
    {
      slug: 'vogueza-monolith-leather-tote',
      brand: 'VOGUEZA ATELIER',
      name: 'Monolith Calfskin Structured Tote',
      category_slug: 'women',
      collection_slug: 'the-essentials',
      price: 540,
      original_price: null,
      discount_percent: 0,
      badge: 'BESTSELLER',
      is_trending: 1,
      is_new_arrival: 0,
      is_bestseller: 1,
      image: 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=1000&q=80',
      hover_image: 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=1000&q=80',
      gallery: [
        'https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=1000&q=80',
        'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=1000&q=80',
      ],
      sizes: ['ONE SIZE'],
      colors: ['Noir', 'Warm Cognac'],
      description: 'Hand-stitched full-grain Tuscan calfskin tote with architectural gussets, suede interior, and brushed brass hardware.',
      details: ['Full-grain Tuscan calfskin', 'Micro-suede bonded lining', 'Fits 14-inch laptop', 'Includes cotton dust bag'],
      stock: 11,
      rating: 5.0,
      review_count: 41,
    },
    {
      slug: 'atelier-nord-charcoal-double-suit',
      brand: 'ATELIER NORD',
      name: 'Charcoal Super 130s Tailored Suit Jacket',
      category_slug: 'men',
      collection_slug: 'urban-luxe',
      price: 590,
      original_price: 740,
      discount_percent: 20,
      badge: 'NEW ARRIVAL',
      is_trending: 1,
      is_new_arrival: 1,
      is_bestseller: 1,
      image: 'https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=1000&q=80',
      hover_image: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=1000&q=80',
      gallery: [
        'https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=1000&q=80',
        'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=1000&q=80',
      ],
      sizes: ['46', '48', '50', '52', '54'],
      colors: ['Charcoal Slate', 'Midnight Ink'],
      description: 'Half-canvas Italian wool suiting with razor-sharp peak lapels, pick-stitched edges, and modern tapered drape.',
      details: ['100% Super 130s Merino Wool', 'Half-canvas construction', 'Functional surgeon cuffs', 'Made in Italy'],
      stock: 16,
      rating: 4.9,
      review_count: 27,
    },
    {
      slug: 'maison-noir-cashmere-overcoat-men',
      brand: 'MAISON NOIR',
      name: 'Camel Hair & Wool Belted Overcoat',
      category_slug: 'men',
      collection_slug: 'minimal-form',
      price: 760,
      original_price: 895,
      discount_percent: 15,
      badge: 'BESTSELLER',
      is_trending: 1,
      is_new_arrival: 0,
      is_bestseller: 1,
      image: 'https://images.unsplash.com/photo-1617137968427-85924c800a22?auto=format&fit=crop&w=1000&q=80',
      hover_image: 'https://images.unsplash.com/photo-1534030347209-467a5b0ad3e6?auto=format&fit=crop&w=1000&q=80',
      gallery: [
        'https://images.unsplash.com/photo-1617137968427-85924c800a22?auto=format&fit=crop&w=1000&q=80',
        'https://images.unsplash.com/photo-1534030347209-467a5b0ad3e6?auto=format&fit=crop&w=1000&q=80',
      ],
      sizes: ['S', 'M', 'L', 'XL'],
      colors: ['Dark Espresso', 'Camel'],
      description: 'Generous raglan-sleeve overcoat crafted in brushed camel hair and cashmere blend for effortless layered warmth.',
      details: ['70% Virgin Wool, 30% Cashmere', 'Welt pockets & rear vent', 'Horn buttons', 'Dry clean'],
      stock: 9,
      rating: 4.9,
      review_count: 22,
    },
    {
      slug: 'street-culture-heavyweight-boxy-overshirt',
      brand: 'STUDIO KŌ',
      name: 'Raw Twill Heavyweight Boxy Overshirt',
      category_slug: 'men',
      collection_slug: 'street-culture',
      price: 245,
      original_price: 290,
      discount_percent: 16,
      badge: 'NEW ARRIVAL',
      is_trending: 1,
      is_new_arrival: 1,
      is_bestseller: 0,
      image: 'https://images.unsplash.com/photo-1552374196-1ab2a1c593e8?auto=format&fit=crop&w=1000&q=80',
      hover_image: 'https://images.unsplash.com/photo-1488161628813-04466f872be2?auto=format&fit=crop&w=1000&q=80',
      gallery: [
        'https://images.unsplash.com/photo-1552374196-1ab2a1c593e8?auto=format&fit=crop&w=1000&q=80',
        'https://images.unsplash.com/photo-1488161628813-04466f872be2?auto=format&fit=crop&w=1000&q=80',
      ],
      sizes: ['S', 'M', 'L', 'XL'],
      colors: ['Washed Slate', 'Stone'],
      description: '420gsm Japanese organic cotton twill overshirt with concealed placket, chest utility pockets, and cropped architectural hem.',
      details: ['100% Organic Japanese Cotton', '420gsm bull denim twill', 'Corozo nut buttons', 'Machine wash cold'],
      stock: 30,
      rating: 4.7,
      review_count: 18,
    },
    {
      slug: 'vogueza-fine-merino-mockneck-knit',
      brand: 'VOGUEZA ATELIER',
      name: 'Extra-Fine Merino Mock-Neck Knit',
      category_slug: 'men',
      collection_slug: 'the-essentials',
      price: 195,
      original_price: null,
      discount_percent: 0,
      badge: 'BESTSELLER',
      is_trending: 0,
      is_new_arrival: 0,
      is_bestseller: 1,
      image: 'https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?auto=format&fit=crop&w=1000&q=80',
      hover_image: 'https://images.unsplash.com/photo-1593030761757-71fae45fa0e7?auto=format&fit=crop&w=1000&q=80',
      gallery: [
        'https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?auto=format&fit=crop&w=1000&q=80',
        'https://images.unsplash.com/photo-1593030761757-71fae45fa0e7?auto=format&fit=crop&w=1000&q=80',
      ],
      sizes: ['S', 'M', 'L', 'XL'],
      colors: ['Bone Ivory', 'Jet Black'],
      description: '16-gauge combed merino wool sweater engineered with seamless saddle shoulders for clean layering under suiting.',
      details: ['100% Zegna Baruffa Merino', '16-gauge fine rib trim', 'Breathable thermoregulating knit', 'Hand wash'],
      stock: 35,
      rating: 4.8,
      review_count: 46,
    },
    {
      slug: 'petite-vogueza-organic-linen-set',
      brand: 'PETITE VOGUEZA',
      name: 'Junior Heirloom Linen Two-Piece Set',
      category_slug: 'kids',
      collection_slug: 'summer-stories',
      price: 135,
      original_price: 165,
      discount_percent: 18,
      badge: 'NEW ARRIVAL',
      is_trending: 1,
      is_new_arrival: 1,
      is_bestseller: 0,
      image: 'https://images.unsplash.com/photo-1519238263530-99bdd11df2ea?auto=format&fit=crop&w=1000&q=80',
      hover_image: 'https://images.unsplash.com/photo-1503919545889-aef636e10ad4?auto=format&fit=crop&w=1000&q=80',
      gallery: [
        'https://images.unsplash.com/photo-1519238263530-99bdd11df2ea?auto=format&fit=crop&w=1000&q=80',
        'https://images.unsplash.com/photo-1503919545889-aef636e10ad4?auto=format&fit=crop&w=1000&q=80',
      ],
      sizes: ['4Y', '6Y', '8Y', '10Y', '12Y'],
      colors: ['Oatmeal', 'Warm Ivory'],
      description: 'Soft enzyme-washed linen mandarin shirt and elasticated drawstring trousers crafted for all-day comfort and poise.',
      details: ['100% GOTS Organic Linen-Cotton', 'Coconut shell buttons', 'Adjustable waist', 'Gentle wash'],
      stock: 24,
      rating: 4.9,
      review_count: 15,
    },
    {
      slug: 'petite-vogueza-cashmere-cardigan',
      brand: 'PETITE VOGUEZA',
      name: 'Junior Cable-Knit Organic Cotton Cardigan',
      category_slug: 'kids',
      collection_slug: 'the-essentials',
      price: 110,
      original_price: null,
      discount_percent: 0,
      badge: 'BESTSELLER',
      is_trending: 0,
      is_new_arrival: 1,
      is_bestseller: 1,
      image: 'https://images.unsplash.com/photo-1518831959646-742c3a14ebf7?auto=format&fit=crop&w=1000&q=80',
      hover_image: 'https://images.unsplash.com/photo-1622290291468-a28f7a7dc6a8?auto=format&fit=crop&w=1000&q=80',
      gallery: [
        'https://images.unsplash.com/photo-1518831959646-742c3a14ebf7?auto=format&fit=crop&w=1000&q=80',
        'https://images.unsplash.com/photo-1622290291468-a28f7a7dc6a8?auto=format&fit=crop&w=1000&q=80',
      ],
      sizes: ['4Y', '6Y', '8Y', '10Y'],
      colors: ['Cream', 'Sandstone'],
      description: 'Soft combed cotton knit cardigan with sculpted wooden buttons and relaxed raglan sleeves.',
      details: ['100% Combed Organic Cotton', 'Hypoallergenic yarn', 'Reinforced cuffs', 'Machine wash delicate'],
      stock: 20,
      rating: 4.8,
      review_count: 14,
    },
    {
      slug: 'lumiere-nocturne-extrait-de-parfum',
      brand: 'LUMIÈRE BOTANICA',
      name: 'Nocturne N°04 Extrait de Parfum (50ml)',
      category_slug: 'beauty',
      collection_slug: 'urban-luxe',
      price: 210,
      original_price: 250,
      discount_percent: 16,
      badge: 'BESTSELLER',
      is_trending: 1,
      is_new_arrival: 0,
      is_bestseller: 1,
      image: 'https://images.unsplash.com/photo-1571781926291-c477ebfd024b?auto=format&fit=crop&w=1000&q=80',
      hover_image: 'https://images.unsplash.com/photo-1616683693504-3ea7e9ad6fec?auto=format&fit=crop&w=1000&q=80',
      gallery: [
        'https://images.unsplash.com/photo-1571781926291-c477ebfd024b?auto=format&fit=crop&w=1000&q=80',
        'https://images.unsplash.com/photo-1616683693504-3ea7e9ad6fec?auto=format&fit=crop&w=1000&q=80',
      ],
      sizes: ['50ML', '100ML'],
      colors: ['Smoked Cedar & Iris'],
      description: 'High-concentration extrait blending smoky hinoki cedar, Florentine orris butter, black cardamom, and warm ambergris.',
      details: ['32% Parfum Oil Concentration', 'Hand-poured in Grasse', 'Refillable heavy flint glass', 'Cruelty-free'],
      stock: 40,
      rating: 5.0,
      review_count: 63,
    },
    {
      slug: 'lumiere-silk-barrier-facial-elixir',
      brand: 'LUMIÈRE BOTANICA',
      name: 'Cellular Silk Barrier Facial Serum',
      category_slug: 'beauty',
      collection_slug: 'the-essentials',
      price: 145,
      original_price: null,
      discount_percent: 0,
      badge: 'NEW ARRIVAL',
      is_trending: 1,
      is_new_arrival: 1,
      is_bestseller: 0,
      image: 'https://images.unsplash.com/photo-1616683693504-3ea7e9ad6fec?auto=format&fit=crop&w=1000&q=80',
      hover_image: 'https://images.unsplash.com/photo-1571781926291-c477ebfd024b?auto=format&fit=crop&w=1000&q=80',
      gallery: [
        'https://images.unsplash.com/photo-1616683693504-3ea7e9ad6fec?auto=format&fit=crop&w=1000&q=80',
        'https://images.unsplash.com/photo-1571781926291-c477ebfd024b?auto=format&fit=crop&w=1000&q=80',
      ],
      sizes: ['30ML', '50ML'],
      colors: ['Botanical Amber'],
      description: 'Cold-pressed sea buckthorn, fermented peptides, and niacinamide suspended in a weightless velvet emulsion.',
      details: ['Dermatologist tested', 'Vegan & fragrance-free', 'UV-protected apothecary glass', 'Made in Switzerland'],
      stock: 28,
      rating: 4.9,
      review_count: 37,
    },
    {
      slug: 'solaris-sculpted-matte-lip-wardrobe',
      brand: 'SOLARIS PARIS',
      name: 'Velvet Sculpt Matte Lip Couture Trio',
      category_slug: 'beauty',
      collection_slug: 'minimal-form',
      price: 98,
      original_price: 120,
      discount_percent: 18,
      badge: 'NEW ARRIVAL',
      is_trending: 0,
      is_new_arrival: 1,
      is_bestseller: 1,
      image: 'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?auto=format&fit=crop&w=1000&q=80',
      hover_image: 'https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&w=1000&q=80',
      gallery: [
        'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?auto=format&fit=crop&w=1000&q=80',
        'https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&w=1000&q=80',
      ],
      sizes: ['TRIO SET'],
      colors: ['Nude Sienna / Rouge Noir / Rosewood'],
      description: 'Three architectural brass-encased lipsticks delivering blurred cashmere-matte pigment infused with camellia oil.',
      details: ['Refillable brass cases', '8-hour weightless wear', 'Camellia & squalane infused', 'Made in France'],
      stock: 32,
      rating: 4.8,
      review_count: 29,
    },
    {
      slug: 'vogueza-pointed-calfskin-slingback',
      brand: 'VOGUEZA ATELIER',
      name: 'Architectural Pointed Leather Mule',
      category_slug: 'women',
      collection_slug: 'urban-luxe',
      price: 460,
      original_price: 520,
      discount_percent: 12,
      badge: 'NEW ARRIVAL',
      is_trending: 1,
      is_new_arrival: 1,
      is_bestseller: 0,
      image: 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=1000&q=80',
      hover_image: 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=1000&q=80',
      gallery: [
        'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=1000&q=80',
      ],
      sizes: ['36', '37', '38', '39', '40'],
      colors: ['Onyx Calf', 'Ecru'],
      description: 'Elongated knife-point toe resting on a 45mm sculpted architectural heel, lined in supple kidskin.',
      details: ['100% Nappa Calfskin', 'Leather sole with rubber inset', '45mm sculptural heel', 'Handcrafted in Milan'],
      stock: 15,
      rating: 4.9,
      review_count: 21,
    },
    {
      slug: 'maison-noir-acetate-sunglasses',
      brand: 'MAISON NOIR',
      name: 'Monolith Japanese Acetate Sunglasses',
      category_slug: 'men',
      collection_slug: 'street-culture',
      price: 295,
      original_price: null,
      discount_percent: 0,
      badge: 'BESTSELLER',
      is_trending: 0,
      is_new_arrival: 0,
      is_bestseller: 1,
      image: 'https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=1000&q=80',
      hover_image: 'https://images.unsplash.com/photo-1487222477894-8943e31ef7b2?auto=format&fit=crop&w=1000&q=80',
      gallery: [
        'https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=1000&q=80',
      ],
      sizes: ['ONE SIZE'],
      colors: ['Piano Black', 'Warm Tortoise'],
      description: 'Hand-beveled 8mm Takiron acetate frame fitted with Zeiss anti-reflective mineral glass lenses.',
      details: ['8mm Japanese Takiron Acetate', 'Carl Zeiss CR-39 UV400 lenses', '5-barrel titanium hinges', 'Leather case included'],
      stock: 26,
      rating: 4.9,
      review_count: 33,
    },
    {
      slug: 'solaris-draped-evening-gown-noir',
      brand: 'SOLARIS PARIS',
      name: 'Draped Matte Crepe Evening Gown',
      category_slug: 'women',
      collection_slug: 'urban-luxe',
      price: 890,
      original_price: 1120,
      discount_percent: 21,
      badge: 'LIMITED',
      is_trending: 1,
      is_new_arrival: 1,
      is_bestseller: 0,
      image: 'https://images.unsplash.com/photo-1496747611176-843222e1e57c?auto=format&fit=crop&w=1000&q=80',
      hover_image: 'https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=1000&q=80',
      gallery: [
        'https://images.unsplash.com/photo-1496747611176-843222e1e57c?auto=format&fit=crop&w=1000&q=80',
        'https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=1000&q=80',
      ],
      sizes: ['XS', 'S', 'M', 'L'],
      colors: ['Midnight Noir', 'Champagne'],
      description: 'Floor-skimming column gown sculpted in fluid viscose-silk crepe with asymmetrical collarbone pleating.',
      details: ['72% Acetate, 28% Silk Crepe', 'Full silk habotai lining', 'Concealed rear zip', 'Made in Paris'],
      stock: 7,
      rating: 5.0,
      review_count: 16,
    },
    {
      slug: 'vogueza-raw-selvedge-studio-tee',
      brand: 'VOGUEZA ATELIER',
      name: '300gsm Heavyweight Organic Jersey Tee',
      category_slug: 'men',
      collection_slug: 'the-essentials',
      price: 95,
      original_price: null,
      discount_percent: 0,
      badge: 'BESTSELLER',
      is_trending: 0,
      is_new_arrival: 0,
      is_bestseller: 1,
      image: 'https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&w=1000&q=80',
      hover_image: 'https://images.unsplash.com/photo-1488161628813-04466f872be2?auto=format&fit=crop&w=1000&q=80',
      gallery: [
        'https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&w=1000&q=80',
      ],
      sizes: ['S', 'M', 'L', 'XL'],
      colors: ['Chalk White', 'Obsidian', 'Warm Taupe'],
      description: 'Architectural boxy-fit T-shirt knitted from long-staple Supima cotton with dense ribbed mock collar.',
      details: ['100% Organic Supima Cotton', '300gsm interlock jersey', 'Pre-shrunk garment finish', 'Made in Portugal'],
      stock: 50,
      rating: 4.8,
      review_count: 84,
    },
    {
      slug: 'petite-vogueza-wool-peacoat',
      brand: 'PETITE VOGUEZA',
      name: 'Junior Tailored Wool Blend Peacoat',
      category_slug: 'kids',
      collection_slug: 'urban-luxe',
      price: 185,
      original_price: 225,
      discount_percent: 18,
      badge: 'NEW ARRIVAL',
      is_trending: 0,
      is_new_arrival: 1,
      is_bestseller: 0,
      image: 'https://images.unsplash.com/photo-1622290291468-a28f7a7dc6a8?auto=format&fit=crop&w=1000&q=80',
      hover_image: 'https://images.unsplash.com/photo-1519238263530-99bdd11df2ea?auto=format&fit=crop&w=1000&q=80',
      gallery: [
        'https://images.unsplash.com/photo-1622290291468-a28f7a7dc6a8?auto=format&fit=crop&w=1000&q=80',
      ],
      sizes: ['4Y', '6Y', '8Y', '10Y', '12Y'],
      colors: ['Camel', 'Navy'],
      description: 'Classic double-breasted junior peacoat with brushed cotton flannel lining and soft rounded collar.',
      details: ['80% Recycled Wool, 20% Polyamide', 'Brushed flannel interior', 'Side welt pockets', 'Dry clean'],
      stock: 18,
      rating: 4.9,
      review_count: 11,
    },
    {
      slug: 'atelier-nord-leather-biker-jacket',
      brand: 'ATELIER NORD',
      name: 'Supple Lambskin Minimalist Moto Jacket',
      category_slug: 'men',
      collection_slug: 'street-culture',
      price: 920,
      original_price: 1150,
      discount_percent: 20,
      badge: 'LIMITED',
      is_trending: 1,
      is_new_arrival: 1,
      is_bestseller: 0,
      image: 'https://images.unsplash.com/photo-1487222477894-8943e31ef7b2?auto=format&fit=crop&w=1000&q=80',
      hover_image: 'https://images.unsplash.com/photo-1552374196-1ab2a1c593e8?auto=format&fit=crop&w=1000&q=80',
      gallery: [
        'https://images.unsplash.com/photo-1487222477894-8943e31ef7b2?auto=format&fit=crop&w=1000&q=80',
      ],
      sizes: ['S', 'M', 'L', 'XL'],
      colors: ['Matte Black'],
      description: 'Vegetable-tanned lambskin blouson stripped of heavy hardware for a clean architectural profile and brushed gunmetal zips.',
      details: ['100% Vegetable-Tanned Lambskin', 'Excella gunmetal zippers', 'Viscose twill lining', 'Specialist clean'],
      stock: 8,
      rating: 5.0,
      review_count: 19,
    },
    {
      slug: 'studio-ko-pleated-wide-trouser',
      brand: 'STUDIO KŌ',
      name: 'High-Waist Double-Pleat Fluid Trouser',
      category_slug: 'women',
      collection_slug: 'minimal-form',
      price: 290,
      original_price: null,
      discount_percent: 0,
      badge: 'BESTSELLER',
      is_trending: 1,
      is_new_arrival: 0,
      is_bestseller: 1,
      image: 'https://images.unsplash.com/photo-1551488831-00ddcb6c6bd3?auto=format&fit=crop&w=1000&q=80',
      hover_image: 'https://images.unsplash.com/photo-1581044777550-4cfa60707c03?auto=format&fit=crop&w=1000&q=80',
      gallery: [
        'https://images.unsplash.com/photo-1551488831-00ddcb6c6bd3?auto=format&fit=crop&w=1000&q=80',
      ],
      sizes: ['XS', 'S', 'M', 'L'],
      colors: ['Ivory Chalk', 'Charcoal'],
      description: 'Elongating wide-leg silhouette with deep front pleats in crisp tropical wool gabardine.',
      details: ['100% Virgin Wool Gabardine', 'Extended waistband tab', 'Side slant pockets', 'Dry clean'],
      stock: 21,
      rating: 4.9,
      review_count: 31,
    },
  ];

  const insertProd = db.prepare(`
    INSERT INTO products (
      slug, brand, name, category_slug, collection_slug, price, original_price,
      discount_percent, badge, is_trending, is_new_arrival, is_bestseller,
      image, hover_image, gallery_json, sizes_json, colors_json, description,
      details_json, stock, rating, review_count
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const p of products) {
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
