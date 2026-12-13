import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { X, Minus, Plus, Trash2, ShoppingBag, ArrowRight, Sparkles } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import './Drawers.css';

export default function BagDrawer() {
  const { bagOpen, setBagOpen, cart, updateCartQty, removeCartItem } = useStore();
  const navigate = useNavigate();

  const [pulsedItemId, setPulsedItemId] = useState(null);
  const [celebrateShipping, setCelebrateShipping] = useState(false);
  const prevQtyRef = useRef(new Map());
  const prevUnlockedRef = useRef(false);

  const freeShippingThreshold = 250;
  const remaining = Math.max(0, freeShippingThreshold - cart.subtotal);
  const progress = Math.min(1, cart.subtotal / freeShippingThreshold);
  const unlocked = remaining === 0 && cart.items.length > 0;

  useEffect(() => {
    const prevMap = prevQtyRef.current;
    let newlyAddedId = null;

    for (const item of cart.items) {
      const prevQty = prevMap.get(item.itemId);
      if (prevQty === undefined || item.quantity > prevQty) {
        newlyAddedId = item.itemId;
      }
    }

    const nextMap = new Map();
    for (const item of cart.items) {
      nextMap.set(item.itemId, item.quantity);
    }
    prevQtyRef.current = nextMap;

    if (bagOpen && newlyAddedId) {
      setPulsedItemId(newlyAddedId);
      const t = setTimeout(() => setPulsedItemId(null), 1100);
      return () => clearTimeout(t);
    }
  }, [cart.items, bagOpen]);

  useEffect(() => {
    if (unlocked && !prevUnlockedRef.current) {
      setCelebrateShipping(true);
      const t = setTimeout(() => setCelebrateShipping(false), 1800);
      prevUnlockedRef.current = true;
      return () => clearTimeout(t);
    }
    if (!unlocked) {
      prevUnlockedRef.current = false;
    }
  }, [unlocked]);

  if (!bagOpen) return null;

  return (
    <>
      <div className="overlay-backdrop" onClick={() => setBagOpen(false)} />
      <aside className="bag-drawer" aria-label="Shopping Bag">
        <div className="drawer-header">
          <div>
            <h2 className="drawer-title">Your Bag ({cart.count})</h2>
          </div>
          <button type="button" className="icon-btn" onClick={() => setBagOpen(false)} aria-label="Close bag">
            <X size={21} />
          </button>
        </div>

        <div className={`shipping-meter ${celebrateShipping ? 'shipping-meter--celebrate' : ''}`}>
          {remaining === 0 ? (
            <span className="shipping-unlocked-row">
              <Sparkles size={13} className="shipping-sparkle" aria-hidden="true" />
              <span>Complimentary Express Atelier Shipping unlocked.</span>
            </span>
          ) : (
            <span>
              Add <strong>${remaining.toLocaleString()}</strong> more for complimentary express shipping.
            </span>
          )}
          <div className="shipping-track">
            <div
              className="shipping-fill"
              style={{ transform: `scaleX(${progress})` }}
            />
          </div>
        </div>

        <div className="drawer-body">
          {cart.items.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '4rem 1rem' }}>
              <ShoppingBag size={34} strokeWidth={1.2} style={{ margin: '0 auto 1rem', opacity: 0.45 }} />
              <p className="display-heading" style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>
                Your bag is empty
              </p>
              <p style={{ fontSize: '0.84rem', color: 'var(--ink-muted)', marginBottom: '1.75rem' }}>
                Explore curated silhouettes across Women, Men, Kids, and Beauty.
              </p>
              <button
                type="button"
                className="btn btn-dark"
                onClick={() => {
                  setBagOpen(false);
                  navigate('/shop');
                }}
              >
                Explore Collection
              </button>
            </div>
          ) : (
            cart.items.map((item, idx) => (
              <div
                key={item.itemId}
                className={`bag-item bag-item--stagger ${
                  pulsedItemId === item.itemId ? 'bag-item--pulse' : ''
                }`}
                style={{ '--bag-idx': Math.min(idx, 7) }}
              >
                <Link to={`/product/${item.product.slug}`} onClick={() => setBagOpen(false)}>
                  <img src={item.product.image} alt={item.product.name} className="bag-item-img" />
                </Link>
                <div className="bag-item-meta">
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem' }}>
                      <span className="product-brand">{item.product.brand}</span>
                      <button
                        type="button"
                        aria-label={`Remove ${item.product.name}`}
                        onClick={() => removeCartItem(item.itemId)}
                        style={{ opacity: 0.55 }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                    <Link
                      to={`/product/${item.product.slug}`}
                      onClick={() => setBagOpen(false)}
                      style={{ fontFamily: 'var(--font-display)', fontSize: '1.1rem', display: 'block' }}
                    >
                      {item.product.name}
                    </Link>
                    <div style={{ fontSize: '0.72rem', color: 'var(--ink-muted)', marginTop: '0.2rem' }}>
                      Size: {item.size}
                    </div>
                  </div>

                  <div className="bag-qty-row">
                    <div className="qty-control">
                      <button
                        type="button"
                        aria-label="Decrease quantity"
                        onClick={() => updateCartQty(item.itemId, item.quantity - 1)}
                      >
                        <Minus size={12} />
                      </button>
                      <span>{item.quantity}</span>
                      <button
                        type="button"
                        aria-label="Increase quantity"
                        onClick={() => updateCartQty(item.itemId, item.quantity + 1)}
                      >
                        <Plus size={12} />
                      </button>
                    </div>
                    <strong style={{ fontSize: '0.88rem' }}>
                      ${(item.product.price * item.quantity).toLocaleString()}
                    </strong>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {cart.items.length > 0 && (
          <div className="drawer-footer">
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.45rem' }}>
              <span className="eyebrow">Subtotal</span>
              <strong style={{ fontSize: '1.05rem' }}>${cart.subtotal.toLocaleString()}</strong>
            </div>
            <p style={{ fontSize: '0.72rem', color: 'var(--ink-muted)', marginBottom: '1rem' }}>
              Apply privilege codes like <strong>VOGUEZA20</strong> at checkout.
            </p>
            <button
              type="button"
              className="btn btn-dark"
              style={{ width: '100%' }}
              onClick={() => {
                setBagOpen(false);
                navigate('/checkout');
              }}
            >
              Proceed to Checkout <ArrowRight size={14} />
            </button>
          </div>
        )}
      </aside>
    </>
  );
}
