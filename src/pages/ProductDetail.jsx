import React, { useState, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Heart, Star, Check, ShieldCheck, Truck } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { useStore } from '../context/StoreContext';
import { launchFlyToBag } from '../lib/flyToBag';
import ProductCard from '../components/ProductCard';
import './Pages.css';

export default function ProductDetail() {
  const { idOrSlug } = useParams();
  const { addToCart, toggleWishlist, isWishlisted, recordView, showToast, user } = useStore();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeImage, setActiveImage] = useState('');
  const [selectedSize, setSelectedSize] = useState('');
  const [reviewName, setReviewName] = useState(user?.name || '');
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [stickyVisible, setStickyVisible] = useState(false);
  const [pdpAddState, setPdpAddState] = useState('idle');

  const mainAddWrapRef = useRef(null);
  const mainImgRef = useRef(null);

  useEffect(() => {
    const el = mainAddWrapRef.current;
    if (!el || !product) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setStickyVisible(!entry.isIntersecting && entry.boundingClientRect.top < 0);
      },
      { threshold: 0 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [product]);

  const handlePdpAdd = async (openDrawer = true) => {
    if (!product || pdpAddState === 'loading') return;
    setPdpAddState('loading');
    launchFlyToBag(mainImgRef.current);
    try {
      await addToCart(product, selectedSize, 1, openDrawer);
      setPdpAddState('added');
      setTimeout(() => setPdpAddState('idle'), 1500);
    } catch {
      setPdpAddState('idle');
    }
  };

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const data = await apiRequest(`/products/${idOrSlug}`);
        if (!cancelled) {
          setProduct(data);
          setActiveImage(data.gallery?.[0] || data.image);
          setSelectedSize(data.sizes?.[0] || 'M');
          recordView(data.id);
        }
      } catch (err) {
        console.error(err);
        if (!cancelled) setProduct(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [idOrSlug, recordView]);

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!product) return;
    setSubmittingReview(true);
    try {
      const created = await apiRequest(`/products/${product.id}/reviews`, {
        method: 'POST',
        body: JSON.stringify({
          authorName: reviewName,
          authorTitle: reviewTitle || 'Verified Client',
          rating: reviewRating,
          comment: reviewComment,
        }),
      });
      setProduct((prev) => ({
        ...prev,
        reviews: [created, ...(prev.reviews || [])],
        reviewCount: (prev.reviewCount || 0) + 1,
      }));
      setReviewComment('');
      setReviewTitle('');
      showToast('Thank you — your review is now published.');
    } catch (err) {
      showToast(err.message);
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) {
    return (
      <div className="container pdp-grid">
        <div className="skeleton" style={{ aspectRatio: '3 / 4' }} />
        <div>
          <div className="skeleton" style={{ height: '16px', width: '35%', marginBottom: '1rem' }} />
          <div className="skeleton" style={{ height: '48px', width: '80%', marginBottom: '1rem' }} />
          <div className="skeleton" style={{ height: '120px', width: '100%' }} />
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="container" style={{ padding: '7rem 0', textAlign: 'center' }}>
        <h1 className="display-heading" style={{ fontSize: '2.6rem' }}>
          Piece Not Found
        </h1>
        <Link to="/shop" className="btn btn-dark" style={{ marginTop: '1.5rem' }}>
          Return to Archive
        </Link>
      </div>
    );
  }

  const wishlisted = isWishlisted(product.id);
  const gallery = product.gallery?.length ? product.gallery : [product.image];

  return (
    <>
    <div className="page-enter">
      <div className="container" style={{ paddingTop: '1.5rem', fontSize: '0.72rem', letterSpacing: '0.16em', textTransform: 'uppercase', color: 'var(--ink-muted)' }}>
        <Link to="/">Home</Link> / <Link to={`/shop/${product.categorySlug}`}>{product.categorySlug}</Link> /{' '}
        <span style={{ color: 'var(--ink)' }}>{product.name}</span>
      </div>

      <div className="container pdp-grid">
        {/* Gallery */}
        <div className="pdp-gallery">
          <div className="pdp-thumbs">
            {gallery.map((img, i) => (
              <button
                key={i}
                type="button"
                className={`pdp-thumb-btn ${activeImage === img ? 'active' : ''}`}
                onClick={() => setActiveImage(img)}
                aria-label={`View angle ${i + 1}`}
              >
                <img src={img} alt={`${product.name} — view ${i + 1}`} width={1000} height={1250} />
              </button>
            ))}
          </div>
          <div className="pdp-main-frame">
            <img
              key={activeImage || product.image}
              ref={mainImgRef}
              src={activeImage || product.image}
              alt={product.name}
              width={1000}
              height={1250}
              className="pdp-main-img pdp-main-img--fade"
            />
          </div>
        </div>

        {/* Info */}
        <div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span className="eyebrow">{product.brand}</span>
            {product.badge && <span className="product-badge">{product.badge}</span>}
          </div>

          <h1 className="display-heading" style={{ fontSize: 'clamp(2.1rem, 3.6vw, 3rem)', marginTop: '0.5rem' }}>
            {product.name}
          </h1>

          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginTop: '0.9rem' }}>
            <strong style={{ fontSize: '1.35rem' }}>${product.price.toLocaleString()}</strong>
            {product.originalPrice && product.originalPrice > product.price && (
              <>
                <span style={{ textDecoration: 'line-through', color: 'var(--ink-subtle)' }}>
                  ${product.originalPrice.toLocaleString()}
                </span>
                <span className="product-badge discount">-{product.discountPercent}%</span>
              </>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', marginTop: '0.75rem', fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
            <Star size={14} fill="#111111" color="#111111" />
            <span>{product.rating}</span>
            <span>· {product.reviewCount} client reviews</span>
          </div>

          <p style={{ marginTop: '1.5rem', lineHeight: 1.75, color: 'var(--ink-secondary)' }}>
            {product.description}
          </p>

          {product.colors?.length > 0 && (
            <div style={{ marginTop: '1.5rem' }}>
              <span className="eyebrow">Colorway: </span>
              <span style={{ fontSize: '0.84rem', fontWeight: 500 }}>{product.colors.join(' / ')}</span>
            </div>
          )}

          {/* Sizes */}
          <div style={{ marginTop: '1.75rem' }}>
            <div className="eyebrow">Select Size</div>
            <div className="size-grid">
              {product.sizes.map((size) => (
                <button
                  key={size}
                  type="button"
                  className={`size-box ${selectedSize === size ? 'active' : ''}`}
                  onClick={() => setSelectedSize(size)}
                >
                  {size}
                </button>
              ))}
            </div>
          </div>

          {/* Actions */}
          <div ref={mainAddWrapRef} style={{ display: 'flex', gap: '0.9rem', marginTop: '2rem' }}>
            <button
              type="button"
              className="btn btn-dark"
              style={{ flex: 1 }}
              disabled={pdpAddState === 'loading'}
              onClick={() => handlePdpAdd(true)}
            >
              {pdpAddState === 'loading'
                ? 'Adding...'
                : pdpAddState === 'added'
                ? 'Added to Bag'
                : `Add to Bag — $${product.price.toLocaleString()}`}
            </button>
            <button
              type="button"
              className="btn btn-outline-dark"
              style={{ paddingInline: '1.2rem' }}
              aria-label="Toggle Wishlist"
              onClick={() => toggleWishlist(product)}
            >
              <Heart size={18} fill={wishlisted ? '#111111' : 'none'} />
            </button>
          </div>

          {/* Details */}
          <div style={{ marginTop: '2.25rem', paddingTop: '1.5rem', borderTop: '1px solid var(--border-hairline)' }}>
            <div className="eyebrow" style={{ marginBottom: '0.75rem' }}>Atelier Specifications</div>
            <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '0.45rem', fontSize: '0.86rem', color: 'var(--ink-secondary)' }}>
              {product.details.map((d, i) => (
                <li key={i} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Check size={14} /> {d}
                </li>
              ))}
            </ul>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginTop: '1.75rem', padding: '1.1rem', background: 'var(--bg-warm)', fontSize: '0.78rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
              <Truck size={16} /> Complimentary express delivery over $250
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
              <ShieldCheck size={16} /> 30-day complimentary atelier returns
            </div>
          </div>
        </div>
      </div>

      {/* Reviews Section */}
      <section style={{ background: 'var(--bg-warm)', padding: '4rem 0', borderTop: '1px solid var(--border-hairline)' }}>
        <div className="container" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '3rem' }}>
          <div>
            <span className="eyebrow">Client Feedback</span>
            <h2 className="display-heading" style={{ fontSize: '2.2rem', marginTop: '0.35rem', marginBottom: '1.5rem' }}>
              REVIEWS ({product.reviews?.length || 0})
            </h2>
            {product.reviews?.length === 0 ? (
              <p style={{ color: 'var(--ink-muted)' }}>Be the first client to share an impression of this piece.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
                {product.reviews.map((r) => (
                  <div key={r.id} style={{ background: 'var(--bg-pure)', padding: '1.35rem', border: '1px solid var(--border-hairline)' }}>
                    <div style={{ display: 'flex', gap: '0.2rem', marginBottom: '0.5rem' }}>
                      {Array.from({ length: r.rating }).map((_, idx) => (
                        <Star key={idx} size={12} fill="#111111" />
                      ))}
                    </div>
                    <p style={{ fontFamily: 'var(--font-display)', fontSize: '1.15rem', marginBottom: '0.6rem' }}>
                      “{r.comment}”
                    </p>
                    <div style={{ fontSize: '0.75rem', fontWeight: 600 }}>
                      {r.authorName} <span style={{ fontWeight: 400, color: 'var(--ink-muted)' }}>· {r.authorTitle}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <form onSubmit={handleReviewSubmit} style={{ background: 'var(--bg-pure)', padding: '2rem', border: '1px solid var(--border-hairline)', alignSelf: 'start' }}>
            <h3 className="display-heading" style={{ fontSize: '1.65rem', marginBottom: '1rem' }}>
              Share Your Impression
            </h3>
            <div className="field-group">
              <label htmlFor="rev-name">Your Name</label>
              <input
                id="rev-name"
                type="text"
                className="field-input"
                required
                value={reviewName}
                onChange={(e) => setReviewName(e.target.value)}
                placeholder="Elena Rostova"
              />
            </div>
            <div className="field-group">
              <label htmlFor="rev-title">City or Role (Optional)</label>
              <input
                id="rev-title"
                type="text"
                className="field-input"
                value={reviewTitle}
                onChange={(e) => setReviewTitle(e.target.value)}
                placeholder="Milan"
              />
            </div>
            <div className="field-group">
              <label htmlFor="rev-rating">Rating</label>
              <select
                id="rev-rating"
                className="field-input"
                value={reviewRating}
                onChange={(e) => setReviewRating(Number(e.target.value))}
              >
                <option value={5}>5 Stars — Exceptional</option>
                <option value={4}>4 Stars — Refined</option>
                <option value={3}>3 Stars — Good</option>
              </select>
            </div>
            <div className="field-group">
              <label htmlFor="rev-comment">Review</label>
              <textarea
                id="rev-comment"
                className="field-input"
                rows={3}
                required
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder="Share notes on fit, textile hand-feel, and tailoring..."
              />
            </div>
            <button type="submit" className="btn btn-dark" disabled={submittingReview}>
              {submittingReview ? 'Publishing...' : 'Publish Review'}
            </button>
          </form>
        </div>
      </section>

      {product.related?.length > 0 && (
        <section className="section-pad">
          <div className="container">
            <h2 className="display-heading" style={{ fontSize: '2.2rem', marginBottom: '2rem' }}>
              COMPLEMENTARY SILHOUETTES
            </h2>
            <div className="product-grid">
              {product.related.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </div>
        </section>
      )}
    </div>

    {/* Sticky Add-to-Bag Bar (outside .page-enter transform context) */}
    <div
      className={`pdp-sticky-bar ${stickyVisible ? 'visible' : ''}`}
      aria-hidden={!stickyVisible}
    >
      <div className="container pdp-sticky-inner">
        <div className="pdp-sticky-meta">
          <img src={product.image} alt="" className="pdp-sticky-thumb" />
          <div>
            <div className="pdp-sticky-brand">{product.brand}</div>
            <div className="pdp-sticky-name">{product.name}</div>
          </div>
        </div>
        <div className="pdp-sticky-actions">
          <span className="pdp-sticky-size">Size: {selectedSize}</span>
          <strong className="pdp-sticky-price">${product.price.toLocaleString()}</strong>
          <button
            type="button"
            className="btn btn-dark pdp-sticky-btn"
            tabIndex={stickyVisible ? 0 : -1}
            disabled={pdpAddState === 'loading'}
            onClick={() => handlePdpAdd(true)}
          >
            {pdpAddState === 'loading'
              ? 'Adding...'
              : pdpAddState === 'added'
              ? 'Added'
              : 'Add to Bag'}
          </button>
        </div>
      </div>
    </div>
    </>
  );
}
