import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Copy,
  Check,
  Star,
  Instagram,
  Sparkles,
} from 'lucide-react';
import { apiRequest } from '../lib/api';
import { useStore } from '../context/StoreContext';
import { useScrollReveal } from '../hooks/useScrollReveal';
import { handleMagneticMove, handleMagneticLeave } from '../lib/magnetic';
import { prefersReducedMotion } from '../lib/flyToBag';
import ProductCard, { ProductSkeleton } from '../components/ProductCard';
import './Home.css';

const HERO_SLIDE_DURATION_MS = 6500;

const HERO_CAMPAIGNS = [
  {
    id: 1,
    eyebrow: 'AUTUMN / WINTER CAMPAIGN 2026',
    headline: 'STYLE IS AN ATTITUDE.',
    lines: ['STYLE IS AN', 'ATTITUDE.'],
    description:
      'Discover a new expression of fashion. Explore architectural pieces that define your identity.',
    imageBase: '/images/hero-campaign-1',
    fallbackImage: '/images/hero-campaign-1.jpg',
    primaryCta: { label: 'SHOP THE COLLECTION', to: '/shop' },
    secondaryCta: { label: 'EXPLORE NOW', to: '/shop?tag=new' },
  },
  {
    id: 2,
    eyebrow: 'ATELIER ARCHIVE — EDITION 04',
    headline: 'SCULPTED IN SILENCE.',
    lines: ['SCULPTED IN', 'SILENCE.'],
    description:
      'Double-faced cashmere, virgin melton wool, and effortless silhouettes tailored for modern permanence.',
    imageBase: '/images/hero-campaign-2',
    fallbackImage: '/images/hero-campaign-2.jpg',
    primaryCta: { label: 'SHOP WOMEN & MEN', to: '/shop/women' },
    secondaryCta: { label: 'VIEW NEW ARRIVALS', to: '/shop?tag=new' },
  },
  {
    id: 3,
    eyebrow: 'NOCTURNE CAPSULE DROP',
    headline: 'NOCTURNE TAILORING.',
    lines: ['NOCTURNE', 'TAILORING.'],
    description:
      'Velvet precision, luminous silk, and sculpted gold accents crafted for life after dusk.',
    imageBase: '/images/hero-campaign-3',
    fallbackImage: '/images/hero-campaign-3.jpg',
    primaryCta: { label: 'SHOP EVENING EDIT', to: '/shop?collection=urban-luxe' },
    secondaryCta: { label: 'DISCOVER BEAUTY', to: '/shop/beauty' },
  },
];

const TRENDING_FILTERS = [
  { key: 'all', label: 'All Pieces' },
  { key: 'women', label: 'Women' },
  { key: 'men', label: 'Men' },
  { key: 'kids', label: 'Kids' },
  { key: 'beauty', label: 'Beauty' },
  { key: 'new', label: 'New Arrivals' },
  { key: 'bestseller', label: 'Bestsellers' },
];

const IG_LOOKBOOK = [
  {
    image: 'https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=1000&q=80',
    handle: '@claire.laurent',
    caption: 'Obsidian Trench in Milan',
    to: '/shop/women',
  },
  {
    image: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=1000&q=80',
    handle: '@marcus.atelier',
    caption: 'Super 130s Charcoal Tailoring',
    to: '/shop/men',
  },
  {
    image: 'https://images.unsplash.com/photo-1571781926291-c477ebfd024b?auto=format&fit=crop&w=1000&q=80',
    handle: '@lumiere.paris',
    caption: 'Nocturne N°04 Extrait Ritual',
    to: '/shop/beauty',
  },
  {
    image: 'https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=1000&q=80',
    handle: '@vogueza.studio',
    caption: 'Urban Luxe Backstage Preview',
    to: '/shop?collection=urban-luxe',
  },
  {
    image: 'https://images.unsplash.com/photo-1551488831-00ddcb6c6bd3?auto=format&fit=crop&w=1000&q=80',
    handle: '@sora.stylist',
    caption: 'Summer Stories Linen Blazer',
    to: '/shop?collection=summer-stories',
  },
];

export default function Home() {
  const {
    categories,
    collections,
    catalogLoading,
    catalogError,
    retryBootstrap,
    recentlyViewed,
    showToast,
    catalogVersion,
  } = useStore();

  const [heroIdx, setHeroIdx] = useState(0);
  const [heroCycleKey, setHeroCycleKey] = useState(0);
  const [hasInteractedSlide, setHasInteractedSlide] = useState(false);
  const [userPaused, setUserPaused] = useState(() => prefersReducedMotion());
  const [heroHovered, setHeroHovered] = useState(false);
  const [heroFocused, setHeroFocused] = useState(false);
  const [tabHidden, setTabHidden] = useState(() =>
    typeof document !== 'undefined' ? document.hidden : false
  );
  const [kenDoneIdx, setKenDoneIdx] = useState(null);
  const [scrollCueHidden, setScrollCueHidden] = useState(false);

  const remainingMsRef = useRef(HERO_SLIDE_DURATION_MS);
  const timerStartedAtRef = useRef(Date.now());
  const slideTimerRef = useRef(null);

  const [activeFilter, setActiveFilter] = useState('all');
  const [sortBy, setSortBy] = useState('featured');
  const [products, setProducts] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [productsError, setProductsError] = useState('');
  const [reloadTick, setReloadTick] = useState(0);
  const [newArrivals, setNewArrivals] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [testimonials, setTestimonials] = useState([]);
  const [copiedCode, setCopiedCode] = useState('');
  const [newsletterEmail, setNewsletterEmail] = useState('');

  useScrollReveal([
    loadingProducts,
    products.length,
    categories.length,
    collections.length,
    testimonials.length,
  ]);

  const reducedMotion = prefersReducedMotion();
  const isHeroPaused = userPaused || heroHovered || heroFocused || tabHidden || reducedMotion;

  const goToSlide = useCallback((targetIdx) => {
    const next = (targetIdx + HERO_CAMPAIGNS.length) % HERO_CAMPAIGNS.length;
    remainingMsRef.current = HERO_SLIDE_DURATION_MS;
    setHasInteractedSlide(true);
    setKenDoneIdx(null);
    setHeroIdx(next);
    setHeroCycleKey((k) => k + 1);
  }, []);

  // Pause when browser tab becomes hidden
  useEffect(() => {
    const onVisibility = () => setTabHidden(document.hidden);
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  // Fade out scroll cue after ~80px scroll
  useEffect(() => {
    const onScroll = () => setScrollCueHidden(window.scrollY > 80);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Single-source-of-truth hero timer synced with CSS progress bar
  useEffect(() => {
    clearTimeout(slideTimerRef.current);

    if (isHeroPaused) {
      return;
    }

    timerStartedAtRef.current = Date.now();
    slideTimerRef.current = setTimeout(() => {
      goToSlide(heroIdx + 1);
    }, Math.max(50, remainingMsRef.current));

    return () => {
      clearTimeout(slideTimerRef.current);
      if (timerStartedAtRef.current) {
        const elapsed = Date.now() - timerStartedAtRef.current;
        remainingMsRef.current = Math.max(0, remainingMsRef.current - elapsed);
      }
    };
  }, [heroIdx, heroCycleKey, isHeroPaused, goToSlide]);

  useEffect(() => {
    let cancelled = false;
    async function fetchTrending() {
      setLoadingProducts(true);
      setProductsError('');
      try {
        const params = new URLSearchParams();
        if (['women', 'men', 'kids', 'beauty'].includes(activeFilter)) {
          params.set('category', activeFilter);
        } else if (activeFilter === 'new') {
          params.set('tag', 'new');
        } else if (activeFilter === 'bestseller') {
          params.set('tag', 'bestseller');
        }
        params.set('sort', sortBy);
        params.set('limit', '8');
        const data = await apiRequest(`/products?${params.toString()}`);
        if (!cancelled) setProducts(Array.isArray(data) ? data : []);
      } catch (err) {
        console.error('Trending fetch error:', err);
        if (!cancelled) setProductsError(err.message || 'Unable to load trending pieces.');
      } finally {
        if (!cancelled) setLoadingProducts(false);
      }
    }
    fetchTrending();
    return () => {
      cancelled = true;
    };
  }, [activeFilter, sortBy, catalogVersion, reloadTick]);

  useEffect(() => {
    async function loadEditorialData() {
      try {
        const [newItems, recs, revs] = await Promise.all([
          apiRequest('/products?tag=new&limit=3'),
          apiRequest('/products/recommendations'),
          apiRequest('/testimonials'),
        ]);
        setNewArrivals(newItems);
        setRecommendations(recs.slice(0, 4));
        setTestimonials(revs.slice(0, 4));
      } catch (err) {
        console.error(err);
      }
    }
    loadEditorialData();
  }, [catalogVersion, recentlyViewed.length]);

  const handleCopyCoupon = (code) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopiedCode(code);
    showToast(`Privilege code ${code} copied — apply at checkout`);
    setTimeout(() => setCopiedCode(''), 2500);
  };

  const handleNewsletter = async (e) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    try {
      const res = await apiRequest('/newsletter', {
        method: 'POST',
        body: JSON.stringify({ email: newsletterEmail }),
      });
      showToast(res.message);
      setNewsletterEmail('');
    } catch (err) {
      showToast(err.message);
    }
  };

  return (
    <div className="page-enter">
      {/* 1. CINEMATIC HERO CAMPAIGN SLIDER */}
      <section
        className="hero-section"
        style={{ '--slide-duration': `${HERO_SLIDE_DURATION_MS}ms` }}
        aria-label="Featured Fashion Campaigns"
        aria-roledescription="carousel"
        onMouseEnter={() => setHeroHovered(true)}
        onMouseLeave={() => setHeroHovered(false)}
        onFocus={() => setHeroFocused(true)}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) {
            setHeroFocused(false);
          }
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') {
            e.preventDefault();
            goToSlide(heroIdx - 1);
          } else if (e.key === 'ArrowRight') {
            e.preventDefault();
            goToSlide(heroIdx + 1);
          }
        }}
      >
        {HERO_CAMPAIGNS.map((slide, idx) => {
          const isActive = idx === heroIdx;
          const isFirst = idx === 0;
          const shouldAnimateCopy = isActive && (hasInteractedSlide || !isFirst);
          return (
            <div
              key={slide.id}
              className={`hero-slide ${isActive ? 'active' : ''}`}
              aria-hidden={!isActive}
            >
              <picture>
                <source
                  type="image/avif"
                  srcSet={`${slide.imageBase}-800.avif 800w, ${slide.imageBase}-1344.avif 1344w`}
                  sizes="100vw"
                />
                <source
                  type="image/webp"
                  srcSet={`${slide.imageBase}-800.webp 800w, ${slide.imageBase}-1344.webp 1344w`}
                  sizes="100vw"
                />
                <img
                  src={slide.fallbackImage}
                  alt={slide.headline}
                  width={1344}
                  height={756}
                  loading={isFirst ? 'eager' : 'lazy'}
                  fetchPriority={isFirst ? 'high' : 'auto'}
                  decoding={isFirst ? 'sync' : 'async'}
                  onAnimationEnd={() => {
                    if (isActive) setKenDoneIdx(idx);
                  }}
                  style={{
                    animationPlayState: isHeroPaused ? 'paused' : 'running',
                  }}
                  className={`hero-bg-img ${isActive && kenDoneIdx !== idx ? 'ken-active' : ''}`}
                />
              </picture>
              <div className="hero-scrim" />
              <div className="container hero-content-wrap">
                <div
                  key={shouldAnimateCopy ? `copy-${slide.id}-${heroCycleKey}` : `copy-${slide.id}`}
                  className={`hero-copy ${shouldAnimateCopy ? 'hero-copy--animate' : ''}`}
                >
                  <span className="hero-eyebrow">{slide.eyebrow}</span>
                  <h1 className="hero-headline" aria-label={slide.headline}>
                    {slide.lines.map((line, lineIdx) => (
                      <span key={lineIdx} className="hero-line-mask" aria-hidden="true">
                        <span
                          className="hero-line-inner"
                          style={{ '--line-idx': lineIdx }}
                        >
                          {line}
                        </span>
                      </span>
                    ))}
                  </h1>
                  <p className="hero-subcopy">{slide.description}</p>
                  <div className="hero-ctas">
                    <Link
                      to={slide.primaryCta.to}
                      className="btn btn-ivory hero-primary-cta"
                      tabIndex={isActive ? 0 : -1}
                    >
                      <span>{slide.primaryCta.label}</span>
                      <ArrowRight size={14} className="hero-cta-arrow" aria-hidden="true" />
                    </Link>
                    <Link
                      to={slide.secondaryCta.to}
                      className="btn btn-outline-light"
                      tabIndex={isActive ? 0 : -1}
                    >
                      {slide.secondaryCta.label}
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          );
        })}

        <div className="hero-controls">
          <div className="container hero-controls-inner">
            <div className="hero-dots" role="tablist" aria-label="Campaign Slides">
              {HERO_CAMPAIGNS.map((s, idx) => {
                const activeDot = idx === heroIdx;
                return (
                  <button
                    key={s.id}
                    type="button"
                    role="tab"
                    aria-label={`Slide 0${idx + 1}: ${s.headline}`}
                    aria-selected={activeDot}
                    className={`hero-dot-btn ${activeDot ? 'active' : ''}`}
                    onClick={() => goToSlide(idx)}
                  >
                    <span>0{idx + 1}</span>
                    <span className="hero-dot-bar">
                      {activeDot && (
                        <span
                          key={`${heroIdx}-${heroCycleKey}`}
                          className="hero-dot-fill"
                          style={{
                            animationPlayState: isHeroPaused ? 'paused' : 'running',
                          }}
                        />
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="hero-arrows">
              <button
                type="button"
                className="hero-arrow-btn"
                aria-label={userPaused ? 'Play campaign slideshow' : 'Pause campaign slideshow'}
                aria-pressed={userPaused}
                onClick={() => setUserPaused((p) => !p)}
              >
                {userPaused ? <Play size={15} /> : <Pause size={15} />}
              </button>
              <button
                type="button"
                className="hero-arrow-btn"
                aria-label="Previous campaign"
                onClick={() => goToSlide(heroIdx - 1)}
              >
                <ChevronLeft size={18} />
              </button>
              <button
                type="button"
                className="hero-arrow-btn"
                aria-label="Next campaign"
                onClick={() => goToSlide(heroIdx + 1)}
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>
        </div>

        <div
          className={`hero-scroll-cue ${scrollCueHidden ? 'is-hidden' : ''}`}
          aria-hidden="true"
        >
          <span className="hero-scroll-line" />
        </div>
      </section>

      {/* EDITORIAL MARQUEE */}
      <div className="editorial-marquee" aria-hidden="true">
        <div className="marquee-track">
          <span>VOGUEZA ATELIER — YOUR STYLE. YOUR IDENTITY.</span>
          <span>·</span>
          <span>PARIS · MILAN · TOKYO</span>
          <span>·</span>
          <span>COMPLIMENTARY EXPRESS SHIPPING OVER $250</span>
          <span>·</span>
          <span>AUTUMN / WINTER ARCHIVE LIVE NOW</span>
          <span>·</span>
          <span>VOGUEZA ATELIER — YOUR STYLE. YOUR IDENTITY.</span>
          <span>·</span>
          <span>PARIS · MILAN · TOKYO</span>
          <span>·</span>
          <span>COMPLIMENTARY EXPRESS SHIPPING OVER $250</span>
        </div>
      </div>

      {/* 2. SHOP BY CATEGORY — ASYMMETRIC EDITORIAL GRID */}
      <section className="section-pad" aria-labelledby="cat-heading">
        <div className="container">
          <div className="section-header reveal">
            <div>
              <span className="eyebrow">Curated Departments</span>
              <h2 id="cat-heading" className="section-title">
                SHOP BY CATEGORY
              </h2>
            </div>
            <Link to="/shop" className="btn btn-outline-dark">
              View All Pieces <ArrowRight size={14} />
            </Link>
          </div>

          {catalogLoading && categories.length === 0 ? (
            <div className="category-asymmetric-grid" aria-busy="true">
              <div className="cat-tile cat-tile-0 skeleton" />
              <div className="cat-tile cat-tile-1 skeleton" />
              <div className="cat-tile cat-tile-2 skeleton" />
              <div className="cat-tile cat-tile-3 skeleton" />
            </div>
          ) : catalogError && categories.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '3.5rem 1rem', border: '1px solid var(--border-hairline)' }}>
              <p className="display-heading" style={{ fontSize: '1.65rem' }}>
                Unable to load categories from the Atelier API.
              </p>
              <p style={{ color: 'var(--ink-muted)', fontSize: '0.88rem', marginTop: '0.45rem' }}>
                {catalogError}
              </p>
              <button
                type="button"
                className="btn btn-outline-dark"
                style={{ marginTop: '1.1rem' }}
                onClick={retryBootstrap}
              >
                Retry Loading Categories
              </button>
            </div>
          ) : categories.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '3.5rem 1rem', border: '1px solid var(--border-hairline)' }}>
              <p className="display-heading" style={{ fontSize: '1.65rem' }}>
                No departments currently published.
              </p>
            </div>
          ) : (
            <div className="category-asymmetric-grid">
              {categories.map((cat, idx) => (
                <Link
                  key={cat.slug}
                  to={`/shop/${cat.slug}`}
                  className={`cat-tile cat-tile-${idx}`}
                  onMouseMove={handleMagneticMove}
                  onMouseLeave={handleMagneticLeave}
                >
                  <img src={cat.image} alt={cat.name} loading="lazy" />
                  <div className="cat-overlay">
                    <div className="tile-overlay-content">
                      <span className="tile-eyebrow">
                        {cat.subtitle.toUpperCase()} · {cat.productCount} PIECES
                      </span>
                      <h3 className="cat-name">{cat.name}</h3>
                    </div>
                    <span className="cat-link">
                      Explore Collection <ArrowRight size={13} />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 3. TRENDING NOW — DYNAMIC PRODUCT SHOWCASE */}
      <section className="section-pad" style={{ paddingTop: '1rem' }} aria-labelledby="trending-heading">
        <div className="container">
          <div className="section-header reveal">
            <div>
              <span className="eyebrow">Most Coveted</span>
              <h2 id="trending-heading" className="section-title">
                TRENDING NOW
              </h2>
              <p className="section-subtitle">Pieces everyone is talking about.</p>
            </div>
            <Link to="/shop" className="btn btn-dark">
              Shop Full Archive <ArrowRight size={14} />
            </Link>
          </div>

          <div className="trending-toolbar reveal">
            <div className="filter-pills" role="tablist" aria-label="Filter trending products">
              {TRENDING_FILTERS.map((f) => (
                <button
                  key={f.key}
                  type="button"
                  role="tab"
                  aria-selected={activeFilter === f.key}
                  className={`filter-pill ${activeFilter === f.key ? 'active' : ''}`}
                  onClick={() => setActiveFilter(f.key)}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <select
              className="sort-select"
              aria-label="Sort products"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            >
              <option value="featured">Sort: Featured</option>
              <option value="newest">Sort: Newest</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
            </select>
          </div>

          {loadingProducts ? (
            <div className="product-grid">
              {Array.from({ length: 8 }).map((_, i) => (
                <ProductSkeleton key={i} />
              ))}
            </div>
          ) : productsError ? (
            <div style={{ textAlign: 'center', padding: '4rem 1rem', border: '1px solid var(--border-hairline)' }}>
              <p className="display-heading" style={{ fontSize: '1.8rem' }}>
                Unable to load trending pieces.
              </p>
              <p style={{ color: 'var(--ink-muted)', fontSize: '0.88rem', marginTop: '0.45rem' }}>
                {productsError}
              </p>
              <button
                type="button"
                className="btn btn-outline-dark"
                style={{ marginTop: '1.1rem' }}
                onClick={() => setReloadTick((t) => t + 1)}
              >
                Retry Request
              </button>
            </div>
          ) : products.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '4rem 1rem', border: '1px solid var(--border-hairline)' }}>
              <p className="display-heading" style={{ fontSize: '1.8rem' }}>
                No silhouettes matched this filter.
              </p>
              <button
                type="button"
                className="btn btn-outline-dark"
                style={{ marginTop: '1rem' }}
                onClick={() => setActiveFilter('all')}
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="product-grid">
              {products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 4. NEW ARRIVALS — MAGAZINE EDITORIAL SECTION */}
      <section className="new-edit-section" aria-labelledby="new-edit-heading">
        <div className="container new-edit-grid">
          <div className="new-edit-visual reveal">
            <img
              src="https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=1000&q=80"
              alt="The New Edit Editorial Lookbook"
              loading="lazy"
              className="new-edit-main-img"
            />
            <div className="new-edit-float-card">
              <img
                src="https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=1000&q=80"
                alt="Sculptural Leather Detail"
                loading="lazy"
              />
              <div style={{ paddingTop: '0.5rem', fontSize: '0.62rem', letterSpacing: '0.18em', textTransform: 'uppercase' }}>
                EDITION 04 / AUTUMN–WINTER
              </div>
            </div>
          </div>

          <div className="reveal">
            <span className="eyebrow">Editorial Journal · Issue N°04</span>
            <h2 id="new-edit-heading" className="section-title" style={{ fontSize: 'clamp(2.8rem, 5vw, 4.3rem)', fontStyle: 'italic' }}>
              THE NEW EDIT
            </h2>
            <p style={{ fontSize: '1rem', lineHeight: 1.8, color: 'var(--ink-secondary)', marginTop: '1.1rem' }}>
              Anchored in clean architectural volume and tactile natural textiles, this season's Edit balances razor-sharp menswear tailoring with fluid bias-cut silk and understated botanical scent.
            </p>

            {newArrivals.length > 0 && (
              <div className="new-edit-strip">
                {newArrivals.map((item) => (
                  <Link key={item.id} to={`/product/${item.slug}`} className="new-edit-mini">
                    <img src={item.image} alt={item.name} loading="lazy" />
                    <div className="new-edit-mini-name">{item.name}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>${item.price}</div>
                  </Link>
                ))}
              </div>
            )}

            <Link to="/shop?tag=new" className="btn btn-dark">
              Discover the Edit <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </section>

      {/* 5. EXCLUSIVE COLLECTIONS */}
      <section id="collections" className="section-pad" aria-labelledby="collections-heading">
        <div className="container">
          <div className="section-header reveal">
            <div>
              <span className="eyebrow">Signature Capsules</span>
              <h2 id="collections-heading" className="section-title">
                EXCLUSIVE COLLECTIONS
              </h2>
              <p className="section-subtitle">
                Five distinct worlds of form, texture, and modern elegance.
              </p>
            </div>
          </div>

          <div className="collections-showcase reveal">
            {collections.map((col, idx) => (
              <Link
                key={col.slug}
                to={`/shop?collection=${col.slug}`}
                className={`col-card col-card-${idx}`}
                onMouseMove={handleMagneticMove}
                onMouseLeave={handleMagneticLeave}
              >
                <img src={col.image} alt={col.name} loading="lazy" />
                <div className="col-card-overlay">
                  <div className="tile-overlay-content">
                    <span style={{ fontSize: '0.65rem', letterSpacing: '0.22em', color: 'var(--bg-sand)', marginBottom: '0.4rem', display: 'block' }}>
                      {col.season} · {col.productCount} PIECES
                    </span>
                    <h3 className="display-heading" style={{ fontSize: idx < 2 ? '2.4rem' : '1.9rem' }}>
                      {col.name}
                    </h3>
                    <p style={{ fontSize: '0.84rem', opacity: 0.82, marginTop: '0.45rem', maxWidth: '340px' }}>
                      {col.tagline}
                    </p>
                  </div>
                  <span className="cat-link">
                    Explore Capsule <ArrowRight size={13} />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 6. LIMITED-TIME OFFERS */}
      <section className="offers-section" aria-labelledby="offers-heading">
        <div className="container offers-grid">
          <div className="reveal">
            <span className="eyebrow" style={{ color: 'var(--bg-sand)' }}>
              Seasonal Privilege · Limited Release
            </span>
            <h2 id="offers-heading" className="section-title" style={{ color: 'var(--ink-ivory)' }}>
              PRIVATE SEASONAL ARCHIVE
            </h2>
            <p style={{ color: 'rgba(250, 248, 245, 0.76)', lineHeight: 1.75, marginTop: '1rem', maxWidth: '490px' }}>
              Enjoy privileged access to selected Autumn/Winter coats, silk essentials, and botanical apothecary editions for a limited window.
            </p>

            <div className="coupon-cards">
              <div className="coupon-card">
                <div>
                  <div style={{ fontSize: '0.65rem', letterSpacing: '0.18em', color: 'var(--bg-sand)' }}>
                    20% PRIVILEGE OVER $250
                  </div>
                  <div className="display-heading" style={{ fontSize: '1.5rem', marginTop: '0.3rem' }}>
                    Private Archive Edit
                  </div>
                </div>
                <button
                  type="button"
                  className="coupon-code-btn"
                  onClick={() => handleCopyCoupon('VOGUEZA20')}
                >
                  <span>VOGUEZA20</span>
                  {copiedCode === 'VOGUEZA20' ? <Check size={14} /> : <Copy size={14} />}
                </button>
              </div>

              <div className="coupon-card">
                <div>
                  <div style={{ fontSize: '0.65rem', letterSpacing: '0.18em', color: 'var(--bg-sand)' }}>
                    15% SITEWIDE ATELIER
                  </div>
                  <div className="display-heading" style={{ fontSize: '1.5rem', marginTop: '0.3rem' }}>
                    Atelier & Beauty
                  </div>
                </div>
                <button
                  type="button"
                  className="coupon-code-btn"
                  onClick={() => handleCopyCoupon('ATELIER15')}
                >
                  <span>ATELIER15</span>
                  {copiedCode === 'ATELIER15' ? <Check size={14} /> : <Copy size={14} />}
                </button>
              </div>
            </div>

            <div style={{ marginTop: '2rem' }}>
              <Link to="/shop?tag=sale" className="btn btn-ivory">
                Shop Seasonal Offers <ArrowRight size={14} />
              </Link>
            </div>
          </div>

          <div className="offers-visual-pair reveal">
            <img
              src="https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=1000&q=80"
              alt="Wool Coat Private Archive"
              loading="lazy"
            />
            <img
              src="https://images.unsplash.com/photo-1616683693504-3ea7e9ad6fec?auto=format&fit=crop&w=1000&q=80"
              alt="Lumiere Beauty Privilege"
              loading="lazy"
              style={{ marginTop: '2.5rem' }}
            />
          </div>
        </div>
      </section>

      {/* 7. BRAND EXPERIENCE SECTION */}
      <section className="brand-story-section" aria-labelledby="brand-heading">
        <div className="container brand-story-grid">
          <div className="reveal">
            <span className="eyebrow">The House of VOGUEZA</span>
            <h2 id="brand-heading" className="section-title">
              MORE THAN FASHION. IT'S YOUR IDENTITY.
            </h2>
            <p style={{ fontSize: '1.05rem', lineHeight: 1.8, color: 'var(--ink-secondary)', marginTop: '1.25rem' }}>
              VOGUEZA brings together contemporary design, individual expression and timeless style. Discover fashion that speaks without saying a word.
            </p>
            <div className="brand-pillars">
              <div>
                <div className="pillar-num">01</div>
                <div className="pillar-title">Architectural Craft</div>
                <p style={{ fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
                  Precision pattern-making milled in small European & Japanese ateliers.
                </p>
              </div>
              <div>
                <div className="pillar-num">02</div>
                <div className="pillar-title">Pure Textiles</div>
                <p style={{ fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
                  Traceable virgin wool, 30-momme mulberry silk, and organic flax linen.
                </p>
              </div>
              <div>
                <div className="pillar-num">03</div>
                <div className="pillar-title">Timeless Form</div>
                <p style={{ fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
                  Silhouettes engineered to outlast fleeting seasonal noise.
                </p>
              </div>
            </div>
          </div>

          <div className="reveal">
            <img
              src="https://images.unsplash.com/photo-1441984904996-e0b6ba687e04?auto=format&fit=crop&w=1200&q=80"
              alt="VOGUEZA Flagship Atelier Interior"
              loading="lazy"
              style={{ width: '100%', aspectRatio: '5 / 4', objectFit: 'cover' }}
            />
          </div>
        </div>
      </section>

      {/* 8. CUSTOMER EXPERIENCE: RECENTLY VIEWED & PERSONALIZED */}
      {recentlyViewed.length > 0 && (
        <section className="section-pad" style={{ background: 'var(--bg-warm)', paddingBlock: '4.5rem' }}>
          <div className="container">
            <div className="section-header">
              <div>
                <span className="eyebrow">Your Private Selection</span>
                <h2 className="section-title" style={{ fontSize: '2.2rem' }}>
                  RECENTLY VIEWED
                </h2>
              </div>
            </div>
            <div className="product-grid">
              {recentlyViewed.slice(0, 4).map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </div>
        </section>
      )}

      {recommendations.length > 0 && (
        <section className="section-pad" style={{ borderTop: '1px solid var(--border-hairline)' }}>
          <div className="container">
            <div className="section-header reveal">
              <div>
                <span className="eyebrow">
                  <Sparkles size={11} style={{ display: 'inline', marginRight: '5px' }} />
                  Tailored To Your Taste
                </span>
                <h2 className="section-title">CURATED FOR YOU</h2>
              </div>
              <Link to="/shop" className="btn btn-outline-dark">
                Refine Recommendations
              </Link>
            </div>
            <div className="product-grid reveal">
              {recommendations.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* CUSTOMER REVIEWS & TESTIMONIALS */}
      {testimonials.length > 0 && (
        <section className="section-pad" style={{ background: 'var(--bg-warm)', borderTop: '1px solid var(--border-hairline)' }}>
          <div className="container">
            <div className="section-header reveal">
              <div>
                <span className="eyebrow">Client Perspectives</span>
                <h2 className="section-title">VOICES OF IDENTITY</h2>
              </div>
            </div>
            <div className="testimonials-grid reveal">
              {testimonials.map((t) => (
                <div key={t.id} className="testimonial-card">
                  <div>
                    <div style={{ display: 'flex', gap: '0.2rem', marginBottom: '1rem' }} aria-label={`${t.rating} out of 5 stars`}>
                      {Array.from({ length: t.rating }).map((_, i) => (
                        <Star key={i} size={13} fill="#111111" color="#111111" />
                      ))}
                    </div>
                    <p className="testimonial-quote">“{t.comment}”</p>
                  </div>
                  <div style={{ borderTop: '1px solid var(--border-hairline)', paddingTop: '0.9rem' }}>
                    <div style={{ fontSize: '0.78rem', fontWeight: 600 }}>{t.authorName}</div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--ink-muted)' }}>{t.authorTitle}</div>
                    {t.productSlug && (
                      <Link
                        to={`/product/${t.productSlug}`}
                        style={{ display: 'inline-block', marginTop: '0.4rem', fontSize: '0.68rem', letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--accent-bronze)' }}
                      >
                        Shop {t.productName} →
                      </Link>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* INSTAGRAM-STYLE INSPIRATION GALLERY */}
      <section className="section-pad">
        <div className="container">
          <div className="section-header reveal">
            <div>
              <span className="eyebrow">@VOGUEZA.OFFICIAL</span>
              <h2 className="section-title">WORN BY YOU</h2>
            </div>
            <span style={{ fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
              Tag #VOGUEZAIdentity to appear in our seasonal gallery
            </span>
          </div>
          <div className="ig-gallery-grid reveal">
            {IG_LOOKBOOK.map((look, idx) => (
              <Link key={idx} to={look.to} className="ig-tile">
                <img src={look.image} alt={look.caption} loading="lazy" />
                <div className="ig-hover-tag">
                  <Instagram size={18} />
                  <span style={{ fontSize: '0.72rem', fontWeight: 600, letterSpacing: '0.14em' }}>
                    {look.handle}
                  </span>
                  <span style={{ fontSize: '0.75rem', opacity: 0.88 }}>{look.caption}</span>
                  <span style={{ fontSize: '0.62rem', letterSpacing: '0.2em', textTransform: 'uppercase', marginTop: '0.4rem', textDecoration: 'underline' }}>
                    Shop Look
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* NEWSLETTER SUBSCRIPTION BAND */}
      <section className="newsletter-band" aria-labelledby="newsletter-heading">
        <div className="container reveal">
          <span className="eyebrow">Private Dispatch</span>
          <h2 id="newsletter-heading" className="section-title" style={{ marginTop: '0.5rem' }}>
            JOIN THE VOGUEZA INNER CIRCLE
          </h2>
          <p className="section-subtitle" style={{ marginInline: 'auto' }}>
            Early access to limited capsule drops, editorial dispatches, and private archive invitations.
          </p>
          <form className="newsletter-band-form" onSubmit={handleNewsletter}>
            <input
              type="email"
              required
              value={newsletterEmail}
              onChange={(e) => setNewsletterEmail(e.target.value)}
              placeholder="Your email address"
              aria-label="Newsletter email address"
            />
            <button type="submit" className="btn btn-dark">
              Subscribe
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
