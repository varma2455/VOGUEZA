import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, Check } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import './ProductCard.css';

export function ProductSkeleton() {
  return (
    <div className="product-card" aria-hidden="true">
      <div className="product-media skeleton" />
      <div className="product-info">
        <div className="skeleton" style={{ height: '10px', width: '42%', marginBottom: '6px' }} />
        <div className="skeleton" style={{ height: '18px', width: '84%', marginBottom: '6px' }} />
        <div className="skeleton" style={{ height: '14px', width: '32%' }} />
      </div>
    </div>
  );
}

export default function ProductCard({ product }) {
  const { isWishlisted, toggleWishlist, addToCart } = useStore();
  const [selectedSize, setSelectedSize] = useState(product.sizes?.[0] || 'M');
  const [justAdded, setJustAdded] = useState(false);

  const wishlisted = isWishlisted(product.id);
  const sizes = product.sizes || ['S', 'M', 'L'];

  const handleQuickAdd = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    await addToCart(product, selectedSize, 1, false);
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1400);
  };

  return (
    <article className="product-card">
      <div className="product-media">
        <Link to={`/product/${product.slug}`} aria-label={product.name} style={{ display: 'block', height: '100%' }}>
          <img
            src={product.image}
            alt={product.name}
            loading="lazy"
            className="product-img-primary"
          />
          {product.hoverImage && product.hoverImage !== product.image && (
            <img
              src={product.hoverImage}
              alt={`${product.name} alternate view`}
              loading="lazy"
              className="product-img-secondary"
            />
          )}
        </Link>

        {/* Badges */}
        <div className="product-badges">
          {product.badge && <span className="product-badge">{product.badge}</span>}
          {product.discountPercent > 0 && (
            <span className="product-badge discount">-{product.discountPercent}%</span>
          )}
        </div>

        {/* Wishlist Toggle */}
        <button
          type="button"
          className={`wishlist-btn ${wishlisted ? 'active' : ''}`}
          aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            toggleWishlist(product);
          }}
        >
          <Heart
            size={15}
            strokeWidth={1.7}
            fill={wishlisted ? '#111111' : 'none'}
            color="#111111"
          />
        </button>

        {/* Size Picker & Quick Add */}
        <div className="product-quick-panel">
          <div className="quick-sizes" role="group" aria-label="Select size">
            {sizes.map((size) => (
              <button
                key={size}
                type="button"
                className={`quick-size-pill ${selectedSize === size ? 'selected' : ''}`}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setSelectedSize(size);
                }}
              >
                {size}
              </button>
            ))}
          </div>
          <button type="button" className="quick-add-btn" onClick={handleQuickAdd}>
            {justAdded ? (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                <Check size={13} /> Added ({selectedSize})
              </span>
            ) : (
              `Quick Add — ${selectedSize}`
            )}
          </button>
        </div>
      </div>

      <div className="product-info">
        <span className="product-brand">{product.brand}</span>
        <Link to={`/product/${product.slug}`} className="product-title">
          {product.name}
        </Link>
        <div className="product-price-row">
          <span className="product-price">${product.price.toLocaleString()}</span>
          {product.originalPrice && product.originalPrice > product.price && (
            <span className="product-original-price">${product.originalPrice.toLocaleString()}</span>
          )}
        </div>
        <div className="product-sizes-hint">Sizes: {sizes.join(' · ')}</div>
      </div>
    </article>
  );
}
