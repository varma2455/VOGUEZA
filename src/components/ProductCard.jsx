import React, { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { launchFlyToBag } from '../lib/flyToBag';
import { observeCardReveal } from '../lib/cardReveal';
import './ProductCard.css';

const BURST_ANGLES = [0, 45, 90, 135, 180, 225, 270, 315];

export function ProductSkeleton() {
  return (
    <div className="product-card is-revealed" aria-hidden="true">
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
  const [addState, setAddState] = useState('idle'); // 'idle' | 'loading' | 'added'
  const [bursting, setBursting] = useState(false);

  const cardRef = useRef(null);
  const primaryImgRef = useRef(null);

  useEffect(() => {
    return observeCardReveal(cardRef.current);
  }, []);

  const wishlisted = isWishlisted(product.id);
  const sizes = product.sizes || ['S', 'M', 'L'];

  const handleQuickAdd = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (addState === 'loading') return;

    setAddState('loading');
    launchFlyToBag(primaryImgRef.current);

    try {
      await addToCart(product, selectedSize, 1, false);
      setAddState('added');
      setTimeout(() => setAddState('idle'), 1600);
    } catch {
      setAddState('idle');
    }
  };

  const handleWishlistClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!wishlisted) {
      setBursting(false);
      requestAnimationFrame(() => setBursting(true));
      setTimeout(() => setBursting(false), 620);
    }
    toggleWishlist(product);
  };

  return (
    <article ref={cardRef} className="product-card card-reveal">
      <div className="product-media">
        <Link to={`/product/${product.slug}`} aria-label={product.name} className="product-media-link">
          <img
            ref={primaryImgRef}
            src={product.image}
            alt={product.name}
            width={1000}
            height={1250}
            loading="lazy"
            className="product-img-primary"
          />
          {product.hoverImage && product.hoverImage !== product.image && (
            <img
              src={product.hoverImage}
              alt={`${product.name} alternate view`}
              width={1000}
              height={1250}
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

        {/* Wishlist Toggle with 8-particle burst on add only */}
        <button
          type="button"
          className={`wishlist-btn ${wishlisted ? 'active' : ''}`}
          aria-label={wishlisted ? `Remove ${product.name} from wishlist` : `Add ${product.name} to wishlist`}
          aria-pressed={wishlisted}
          onClick={handleWishlistClick}
        >
          <Heart
            size={15}
            strokeWidth={1.7}
            fill={wishlisted ? '#111111' : 'none'}
            color="#111111"
          />
          {bursting && (
            <span className="wishlist-burst" aria-hidden="true">
              {BURST_ANGLES.map((angle) => (
                <i
                  key={angle}
                  className="wishlist-particle"
                  style={{ '--p-angle': `${angle}deg` }}
                />
              ))}
            </span>
          )}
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
          <button
            type="button"
            className={`quick-add-btn quick-add-btn--${addState}`}
            disabled={addState === 'loading'}
            onClick={handleQuickAdd}
          >
            {addState === 'loading' ? (
              <span className="quick-add-content">
                <span className="btn-spinner" aria-hidden="true" />
                Adding...
              </span>
            ) : addState === 'added' ? (
              <span className="quick-add-content">
                <svg className="check-morph-svg" viewBox="0 0 16 16" aria-hidden="true">
                  <path
                    className="check-morph-path"
                    d="M3 8.5L6.5 12L13 4.5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                Added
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
