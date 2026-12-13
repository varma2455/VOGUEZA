import React from 'react';
import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import ProductCard from '../components/ProductCard';
import './Pages.css';

export default function Wishlist() {
  const { wishlist } = useStore();

  return (
    <div className="page-enter">
      <div className="page-hero-band">
        <div className="container">
          <span className="eyebrow">Saved Silhouettes</span>
          <h1 className="display-heading" style={{ fontSize: 'clamp(2.4rem, 4.5vw, 3.6rem)', marginTop: '0.4rem' }}>
            YOUR WISHLIST ({wishlist.length})
          </h1>
        </div>
      </div>

      <div className="container" style={{ padding: '4rem var(--gutter) 6rem' }}>
        {wishlist.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '5rem 1rem', border: '1px solid var(--border-hairline)' }}>
            <Heart size={36} strokeWidth={1.2} style={{ margin: '0 auto 1rem', opacity: 0.4 }} />
            <h2 className="display-heading" style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>
              No pieces saved yet
            </h2>
            <p style={{ color: 'var(--ink-muted)', marginBottom: '1.75rem' }}>
              Curate your personal wardrobe edit by selecting the heart icon on any silhouette.
            </p>
            <Link to="/shop" className="btn btn-dark">
              Discover Collection
            </Link>
          </div>
        ) : (
          <div className="product-grid">
            {wishlist.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
