import React, { useState, useEffect } from 'react';
import { useParams, useSearchParams, useNavigate } from 'react-router-dom';
import { apiRequest } from '../lib/api';
import { useStore } from '../context/StoreContext';
import ProductCard, { ProductSkeleton } from '../components/ProductCard';
import './Pages.css';

export default function Shop() {
  const { category } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { categories, collections, catalogVersion } = useStore();

  const activeCategory = category || searchParams.get('category') || 'all';
  const activeCollection = searchParams.get('collection') || 'all';
  const activeTag = searchParams.get('tag') || 'all';
  const searchQuery = searchParams.get('search') || '';
  const sort = searchParams.get('sort') || 'featured';
  const activeSize = searchParams.get('size') || 'all';

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const params = new URLSearchParams();
        if (activeCategory !== 'all') params.set('category', activeCategory);
        if (activeCollection !== 'all') params.set('collection', activeCollection);
        if (activeTag !== 'all') params.set('tag', activeTag);
        if (searchQuery) params.set('search', searchQuery);
        if (activeSize !== 'all') params.set('size', activeSize);
        params.set('sort', sort);
        const data = await apiRequest(`/products?${params.toString()}`);
        if (!cancelled) setProducts(Array.isArray(data) ? data : []);
      } catch (err) {
        console.error('Shop load error:', err);
        if (!cancelled) setError(err.message || 'Unable to load archive pieces.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [activeCategory, activeCollection, activeTag, searchQuery, sort, activeSize, catalogVersion, reloadTick]);

  const updateParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === 'all') next.delete(key);
    else next.set(key, value);
    setSearchParams(next);
  };

  const currentCat = categories.find((c) => c.slug === activeCategory);
  const currentCol = collections.find((c) => c.slug === activeCollection);

  const pageTitle = searchQuery
    ? `SEARCH: "${searchQuery.toUpperCase()}"`
    : currentCol
    ? currentCol.name
    : currentCat
    ? currentCat.name
    : activeTag === 'new'
    ? 'THE NEW ARRIVALS'
    : activeTag === 'sale'
    ? 'SEASONAL PRIVILEGE ARCHIVE'
    : 'THE COMPLETE ARCHIVE';

  return (
    <div className="page-enter">
      <div className="page-hero-band">
        <div className="container">
          <span className="eyebrow">VOGUEZA Catalog</span>
          <h1 className="display-heading" style={{ fontSize: 'clamp(2.4rem, 4.5vw, 3.8rem)', marginTop: '0.4rem' }}>
            {pageTitle}
          </h1>
          <p style={{ color: 'var(--ink-muted)', marginTop: '0.6rem', maxWidth: '540px' }}>
            {currentCol?.description ||
              currentCat?.description ||
              'Explore architectural ready-to-wear, structured accessories, and botanical beauty.'}
          </p>
        </div>
      </div>

      <div className="container shop-layout">
        <aside className="filter-sidebar" aria-label="Catalog Filters">
          <div>
            <div className="filter-block-title">Department</div>
            <ul className="filter-list">
              <li>
                <button
                  type="button"
                  className={`filter-link ${activeCategory === 'all' ? 'active' : ''}`}
                  onClick={() => navigate('/shop')}
                >
                  All Departments
                </button>
              </li>
              {categories.map((cat) => (
                <li key={cat.slug}>
                  <button
                    type="button"
                    className={`filter-link ${activeCategory === cat.slug ? 'active' : ''}`}
                    onClick={() => navigate(`/shop/${cat.slug}`)}
                  >
                    {cat.name} ({cat.productCount})
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <div className="filter-block-title">Collections</div>
            <ul className="filter-list">
              <li>
                <button
                  type="button"
                  className={`filter-link ${activeCollection === 'all' ? 'active' : ''}`}
                  onClick={() => updateParam('collection', 'all')}
                >
                  All Capsules
                </button>
              </li>
              {collections.map((col) => (
                <li key={col.slug}>
                  <button
                    type="button"
                    className={`filter-link ${activeCollection === col.slug ? 'active' : ''}`}
                    onClick={() => updateParam('collection', col.slug)}
                  >
                    {col.name}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <div className="filter-block-title">Curated Edit</div>
            <ul className="filter-list">
              {[
                { key: 'all', label: 'All Editions' },
                { key: 'new', label: 'New Arrivals' },
                { key: 'bestseller', label: 'Bestsellers' },
                { key: 'sale', label: 'Seasonal Privilege' },
              ].map((t) => (
                <li key={t.key}>
                  <button
                    type="button"
                    className={`filter-link ${activeTag === t.key ? 'active' : ''}`}
                    onClick={() => updateParam('tag', t.key)}
                  >
                    {t.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <div className="filter-block-title">Size</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
              {['all', 'XS', 'S', 'M', 'L', 'XL'].map((s) => (
                <button
                  key={s}
                  type="button"
                  className={`quick-size-pill ${activeSize === s ? 'selected' : ''}`}
                  onClick={() => updateParam('size', s)}
                >
                  {s === 'all' ? 'All' : s}
                </button>
              ))}
            </div>
          </div>
        </aside>

        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', paddingBottom: '1rem', borderBottom: '1px solid var(--border-hairline)' }}>
            <span style={{ fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
              {loading ? 'Loading archive...' : `${products.length} silhouette${products.length === 1 ? '' : 's'}`}
            </span>
            <select
              className="sort-select"
              aria-label="Sort catalog"
              value={sort}
              onChange={(e) => updateParam('sort', e.target.value)}
            >
              <option value="featured">Sort: Featured</option>
              <option value="newest">Sort: Newest</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
            </select>
          </div>

          {loading ? (
            <div className="product-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
              {Array.from({ length: 6 }).map((_, i) => (
                <ProductSkeleton key={i} />
              ))}
            </div>
          ) : error ? (
            <div style={{ textAlign: 'center', padding: '5rem 1rem', border: '1px solid var(--border-hairline)' }}>
              <h2 className="display-heading" style={{ fontSize: '2rem' }}>
                Unable to load catalog pieces
              </h2>
              <p style={{ color: 'var(--ink-muted)', marginTop: '0.5rem' }}>{error}</p>
              <button
                type="button"
                className="btn btn-dark"
                style={{ marginTop: '1.25rem' }}
                onClick={() => setReloadTick((t) => t + 1)}
              >
                Retry Request
              </button>
            </div>
          ) : products.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '5rem 1rem', border: '1px solid var(--border-hairline)' }}>
              <h2 className="display-heading" style={{ fontSize: '2rem' }}>
                No pieces matched your selection
              </h2>
              <button type="button" className="btn btn-dark" style={{ marginTop: '1.25rem' }} onClick={() => navigate('/shop')}>
                Reset All Filters
              </button>
            </div>
          ) : (
            <div className="product-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))' }}>
              {products.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
