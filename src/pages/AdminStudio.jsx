import React, { useState, useEffect } from 'react';
import { Trash2, Plus, ShieldAlert } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { useStore } from '../context/StoreContext';
import './Pages.css';

const SAMPLE_IMAGES = [
  'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=1000&q=80',
  'https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=1000&q=80',
  'https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=1000&q=80',
  'https://images.unsplash.com/photo-1541643600914-78b084683601?auto=format&fit=crop&w=1000&q=80',
];

export default function AdminStudio() {
  const { user, login, categories, collections, showToast, bumpCatalogVersion } = useStore();
  const [products, setProducts] = useState([]);
  const [form, setForm] = useState({
    brand: 'VOGUEZA ATELIER',
    name: '',
    categorySlug: 'women',
    collectionSlug: 'urban-luxe',
    price: '390',
    originalPrice: '480',
    badge: 'NEW ARRIVAL',
    image: SAMPLE_IMAGES[0],
    hoverImage: SAMPLE_IMAGES[2],
    description: 'Sculpted silhouette crafted in small batches inside the VOGUEZA Atelier.',
    isTrending: true,
    isNewArrival: true,
  });

  const loadProducts = async () => {
    try {
      const data = await apiRequest('/products?sort=newest');
      setProducts(data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadProducts();
  }, []);

  const handleQuickAdminLogin = async () => {
    try {
      await login('admin@vogueza.com', 'AtelierAdmin2026!');
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await apiRequest('/admin/products', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          price: Number(form.price),
          originalPrice: form.originalPrice ? Number(form.originalPrice) : null,
        }),
      });
      showToast(`Published "${form.name}" — now live on homepage!`);
      setForm((prev) => ({ ...prev, name: '' }));
      await loadProducts();
      bumpCatalogVersion();
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleDelete = async (id, name) => {
    try {
      await apiRequest(`/admin/products/${id}`, { method: 'DELETE' });
      showToast(`Removed "${name}" from catalog`);
      await loadProducts();
      bumpCatalogVersion();
    } catch (err) {
      showToast(err.message);
    }
  };

  if (user?.role !== 'admin') {
    return (
      <div className="container page-enter" style={{ padding: '6rem var(--gutter)', maxWidth: '580px', textAlign: 'center' }}>
        <ShieldAlert size={42} strokeWidth={1.3} style={{ margin: '0 auto 1rem' }} />
        <span className="eyebrow">Atelier Management</span>
        <h1 className="display-heading" style={{ fontSize: '2.6rem', marginTop: '0.4rem' }}>
          ADMIN STUDIO ACCESS
        </h1>
        <p style={{ color: 'var(--ink-muted)', marginTop: '0.85rem', marginBottom: '1.75rem' }}>
          Sign in with the Atelier Director profile to publish new silhouettes directly to the VOGUEZA homepage.
        </p>
        <button type="button" className="btn btn-dark" onClick={handleQuickAdminLogin}>
          Sign In as Atelier Admin
        </button>
      </div>
    );
  }

  return (
    <div className="page-enter">
      <div className="page-hero-band">
        <div className="container">
          <span className="eyebrow">Atelier Merchandising</span>
          <h1 className="display-heading" style={{ fontSize: 'clamp(2.3rem, 4vw, 3.4rem)', marginTop: '0.4rem' }}>
            VOGUEZA ADMIN STUDIO
          </h1>
          <p style={{ color: 'var(--ink-muted)', marginTop: '0.5rem' }}>
            Any product published here immediately appears in Trending Now, New Arrivals, and Search on the homepage.
          </p>
        </div>
      </div>

      <div className="container admin-grid">
        <form onSubmit={handleCreate} className="summary-box">
          <h2 className="display-heading" style={{ fontSize: '1.7rem', marginBottom: '1.25rem' }}>
            Publish New Piece
          </h2>

          <div className="field-group">
            <label htmlFor="adm-brand">Brand</label>
            <input
              id="adm-brand"
              className="field-input"
              required
              value={form.brand}
              onChange={(e) => setForm({ ...form, brand: e.target.value })}
            />
          </div>

          <div className="field-group">
            <label htmlFor="adm-name">Product Name</label>
            <input
              id="adm-name"
              className="field-input"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g., Sculpted Cashmere Cape Coat"
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem' }}>
            <div className="field-group">
              <label htmlFor="adm-cat">Category</label>
              <select
                id="adm-cat"
                className="field-input"
                value={form.categorySlug}
                onChange={(e) => setForm({ ...form, categorySlug: e.target.value })}
              >
                {categories.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="field-group">
              <label htmlFor="adm-col">Collection</label>
              <select
                id="adm-col"
                className="field-input"
                value={form.collectionSlug}
                onChange={(e) => setForm({ ...form, collectionSlug: e.target.value })}
              >
                {collections.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem' }}>
            <div className="field-group">
              <label htmlFor="adm-price">Price ($)</label>
              <input
                id="adm-price"
                type="number"
                className="field-input"
                required
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
              />
            </div>
            <div className="field-group">
              <label htmlFor="adm-orig">Original Price ($)</label>
              <input
                id="adm-orig"
                type="number"
                className="field-input"
                value={form.originalPrice}
                onChange={(e) => setForm({ ...form, originalPrice: e.target.value })}
              />
            </div>
          </div>

          <div className="field-group">
            <label htmlFor="adm-img">Primary Image URL</label>
            <input
              id="adm-img"
              className="field-input"
              required
              value={form.image}
              onChange={(e) => setForm({ ...form, image: e.target.value })}
            />
          </div>

          <div className="field-group">
            <label htmlFor="adm-desc">Editorial Description</label>
            <textarea
              id="adm-desc"
              className="field-input"
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>

          <button type="submit" className="btn btn-dark" style={{ width: '100%' }}>
            <Plus size={15} /> Publish to Live Homepage
          </button>
        </form>

        <div>
          <h2 className="display-heading" style={{ fontSize: '1.8rem', marginBottom: '1.25rem' }}>
            Live Catalog ({products.length} Pieces)
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {products.map((p) => (
              <div
                key={p.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '1rem',
                  padding: '0.85rem 1rem',
                  border: '1px solid var(--border-hairline)',
                  background: 'var(--bg-pure)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                  <img src={p.image} alt={p.name} style={{ width: '48px', height: '62px', objectFit: 'cover' }} />
                  <div>
                    <div style={{ fontSize: '0.62rem', letterSpacing: '0.16em', color: 'var(--ink-muted)' }}>
                      {p.brand} · {p.categorySlug.toUpperCase()}
                    </div>
                    <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.15rem' }}>{p.name}</div>
                    <div style={{ fontSize: '0.82rem', fontWeight: 600 }}>${p.price}</div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(p.id, p.name)}
                  aria-label={`Delete ${p.name}`}
                  style={{ padding: '0.5rem', color: 'var(--accent-crimson)' }}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
