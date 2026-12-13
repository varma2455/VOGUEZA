import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { useStore } from '../context/StoreContext';
import './Pages.css';

export default function Checkout() {
  const { cart, setCart, user, showToast } = useStore();

  const [customerName, setCustomerName] = useState(user?.name || '');
  const [customerEmail, setCustomerEmail] = useState(user?.email || '');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [country, setCountry] = useState('United States');
  const [postalCode, setPostalCode] = useState('');
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [placing, setPlacing] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState(null);

  const handleApplyCoupon = async (e) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    try {
      const res = await apiRequest('/cart/apply-coupon', {
        method: 'POST',
        body: JSON.stringify({ code: couponInput, subtotal: cart.subtotal }),
      });
      setAppliedCoupon(res);
      showToast(`Code ${res.code} applied (-${res.discountPercent}%)`);
    } catch (err) {
      setAppliedCoupon(null);
      showToast(err.message);
    }
  };

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    setPlacing(true);
    try {
      const order = await apiRequest('/orders', {
        method: 'POST',
        body: JSON.stringify({
          customerName,
          customerEmail,
          shippingAddress: { address, city, country, postalCode },
          couponCode: appliedCoupon?.code || null,
        }),
      });
      setConfirmedOrder(order);
      setCart({ items: [], subtotal: 0, count: 0 });
      showToast(`Order ${order.orderNumber} confirmed!`);
    } catch (err) {
      showToast(err.message);
    } finally {
      setPlacing(false);
    }
  };

  if (confirmedOrder) {
    return (
      <div className="container page-enter" style={{ padding: '6rem var(--gutter)', maxWidth: '720px', textAlign: 'center' }}>
        <CheckCircle2 size={46} strokeWidth={1.3} style={{ margin: '0 auto 1.25rem' }} />
        <span className="eyebrow">Atelier Order Confirmed</span>
        <h1 className="display-heading" style={{ fontSize: '3rem', marginTop: '0.5rem' }}>
          THANK YOU FOR YOUR SELECTION
        </h1>
        <p style={{ color: 'var(--ink-muted)', marginTop: '0.9rem' }}>
          Order Reference: <strong style={{ color: 'var(--ink)' }}>{confirmedOrder.orderNumber}</strong> · Status:{' '}
          {confirmedOrder.status}
        </p>

        <div className="summary-box" style={{ textAlign: 'left', marginTop: '2.5rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.6rem' }}>
            <span>Subtotal</span>
            <span>${confirmedOrder.subtotal.toLocaleString()}</span>
          </div>
          {confirmedOrder.discount > 0 && (
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.6rem', color: 'var(--accent-bronze)' }}>
              <span>Privilege ({confirmedOrder.couponCode})</span>
              <span>-${confirmedOrder.discount.toLocaleString()}</span>
            </div>
          )}
          <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid var(--border-hairline)', paddingTop: '0.75rem', fontWeight: 700 }}>
            <span>Total Paid</span>
            <span>${confirmedOrder.total.toLocaleString()}</span>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem', marginTop: '2rem', flexWrap: 'wrap' }}>
          <Link to="/account" className="btn btn-dark">
            View Orders
          </Link>
          <Link to="/shop" className="btn btn-outline-dark">
            Continue Exploring
          </Link>
        </div>
      </div>
    );
  }

  const discountAmount = appliedCoupon?.discountAmount || 0;
  const total = Math.max(0, cart.subtotal - discountAmount);

  return (
    <div className="page-enter">
      <div className="page-hero-band">
        <div className="container">
          <span className="eyebrow">VOGUEZA Private Dispatch</span>
          <h1 className="display-heading" style={{ fontSize: 'clamp(2.3rem, 4vw, 3.4rem)', marginTop: '0.4rem' }}>
            CHECKOUT
          </h1>
        </div>
      </div>

      <div className="container checkout-grid">
        <form onSubmit={handlePlaceOrder}>
          <h2 className="display-heading" style={{ fontSize: '1.8rem', marginBottom: '1.25rem' }}>
            Client & Shipping Details
          </h2>
          <div className="field-group">
            <label htmlFor="chk-name">Full Name</label>
            <input
              id="chk-name"
              type="text"
              className="field-input"
              required
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Claire Laurent"
            />
          </div>
          <div className="field-group">
            <label htmlFor="chk-email">Email Address</label>
            <input
              id="chk-email"
              type="email"
              className="field-input"
              required
              value={customerEmail}
              onChange={(e) => setCustomerEmail(e.target.value)}
              placeholder="claire@vogueza.com"
            />
          </div>
          <div className="field-group">
            <label htmlFor="chk-addr">Street Address</label>
            <input
              id="chk-addr"
              type="text"
              className="field-input"
              required
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="24 Rue Saint-Honoré"
            />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="field-group">
              <label htmlFor="chk-city">City</label>
              <input
                id="chk-city"
                type="text"
                className="field-input"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="New York"
              />
            </div>
            <div className="field-group">
              <label htmlFor="chk-zip">Postal Code</label>
              <input
                id="chk-zip"
                type="text"
                className="field-input"
                required
                value={postalCode}
                onChange={(e) => setPostalCode(e.target.value)}
                placeholder="10012"
              />
            </div>
          </div>
          <div className="field-group">
            <label htmlFor="chk-country">Country</label>
            <input
              id="chk-country"
              type="text"
              className="field-input"
              required
              value={country}
              onChange={(e) => setCountry(e.target.value)}
            />
          </div>

          <button
            type="submit"
            className="btn btn-dark"
            style={{ width: '100%', marginTop: '1rem' }}
            disabled={placing || cart.items.length === 0}
          >
            {placing ? 'Confirming Order...' : `Complete Order — $${total.toLocaleString()}`}
          </button>
        </form>

        <aside className="summary-box">
          <h2 className="display-heading" style={{ fontSize: '1.65rem', marginBottom: '1.2rem' }}>
            Order Summary ({cart.count})
          </h2>

          {cart.items.map((item) => (
            <div
              key={item.itemId}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                gap: '0.85rem',
                paddingBottom: '0.85rem',
                marginBottom: '0.85rem',
                borderBottom: '1px solid var(--border-hairline)',
              }}
            >
              <div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.05rem' }}>{item.product.name}</div>
                <div style={{ fontSize: '0.72rem', color: 'var(--ink-muted)' }}>
                  Size: {item.size} × {item.quantity}
                </div>
              </div>
              <strong style={{ fontSize: '0.88rem' }}>${(item.product.price * item.quantity).toLocaleString()}</strong>
            </div>
          ))}

          <form onSubmit={handleApplyCoupon} style={{ display: 'flex', gap: '0.5rem', margin: '1.25rem 0' }}>
            <input
              type="text"
              className="field-input"
              placeholder="Privilege code (VOGUEZA20)"
              value={couponInput}
              onChange={(e) => setCouponInput(e.target.value)}
            />
            <button type="submit" className="btn btn-outline-dark" style={{ padding: '0 1.2rem' }}>
              Apply
            </button>
          </form>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem', fontSize: '0.88rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Subtotal</span>
              <span>${cart.subtotal.toLocaleString()}</span>
            </div>
            {appliedCoupon && (
              <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--accent-bronze)' }}>
                <span>Privilege ({appliedCoupon.code})</span>
                <span>-${discountAmount.toLocaleString()}</span>
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Shipping</span>
              <span>{cart.subtotal >= 250 ? 'Complimentary' : '$18'}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid var(--border-hairline)', paddingTop: '0.75rem', fontWeight: 700, fontSize: '1.05rem' }}>
              <span>Total</span>
              <span>${(total + (cart.subtotal > 0 && cart.subtotal < 250 ? 18 : 0)).toLocaleString()}</span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
