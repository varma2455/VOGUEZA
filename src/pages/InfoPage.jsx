import React, { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { apiRequest } from '../lib/api';
import './Pages.css';

const INFO_CONTENT = {
  'our-story': {
    eyebrow: 'The House of VOGUEZA',
    title: 'OUR STORY',
    body: [
      'Founded on the conviction that enduring style is a quiet dialogue between architecture and identity, VOGUEZA crafts contemporary garments across Paris, Milan, and Tokyo.',
      'Every piece is conceived in limited editions using traceable European virgin wool, 30-momme mulberry silk, and organic Japanese cotton—stripped of passing excess.',
    ],
  },
  'contact-us': {
    eyebrow: 'Private Concierge',
    title: 'CONTACT US',
    body: [
      'Client Advisory: concierge@vogueza.com · +1 (212) 555-0194',
      'Flagship Salon: 24 Rue Saint-Honoré, 75001 Paris · Monday–Saturday, 10:00–19:00 CET.',
    ],
  },
  'help-center': {
    eyebrow: 'Client Care',
    title: 'HELP CENTER',
    body: [
      'Need sizing guidance, garment care notes, or private styling advice? Our Atelier advisors respond to all inquiries within 4 business hours.',
      'All garments include complimentary first-year tailoring adjustments at our partner salons.',
    ],
  },
  'shipping-information': {
    eyebrow: 'Global Dispatch',
    title: 'SHIPPING INFORMATION',
    body: [
      'Complimentary Express Courier Shipping is extended on all orders above $250 USD.',
      'Orders placed before 15:00 local atelier time ship same-day in protective garment packaging with carbon-neutral delivery.',
    ],
  },
  'returns-and-refunds': {
    eyebrow: 'Atelier Guarantee',
    title: 'RETURNS & REFUNDS',
    body: [
      'Unworn items with original security tags and garment bags may be returned or exchanged within 30 days of delivery with complimentary courier pickup.',
      'Refunds are credited to your original payment method within 48 hours of atelier inspection.',
    ],
  },
  'order-tracking': {
    eyebrow: 'Live Dispatch Lookup',
    title: 'ORDER TRACKING',
    body: ['Enter your VOGUEZA order reference (e.g., VGZ-123456) to view live dispatch status.'],
    isTracker: true,
  },
  careers: {
    eyebrow: 'Join the Atelier',
    title: 'CAREERS',
    body: [
      'We welcome pattern-makers, textile researchers, creative directors, and digital engineers who share an obsession with quiet precision.',
      'Submit portfolios to careers@vogueza.com.',
    ],
  },
  'privacy-policy': {
    eyebrow: 'Legal & Trust',
    title: 'PRIVACY POLICY',
    body: [
      'VOGUEZA respects your digital privacy. Client profiles, wishlist selections, and order details are encrypted and never sold or shared with third-party data brokers.',
    ],
  },
  'terms-and-conditions': {
    eyebrow: 'Legal & Trust',
    title: 'TERMS & CONDITIONS',
    body: [
      'All designs, editorial photography, and trademarks presented on VOGUEZA are proprietary intellectual property of VOGUEZA Atelier.',
    ],
  },
};

export default function InfoPage() {
  const { slug } = useParams();
  const content = INFO_CONTENT[slug] || INFO_CONTENT['our-story'];

  const [orderNum, setOrderNum] = useState('');
  const [foundOrders, setFoundOrders] = useState(null);

  const handleTrack = async (e) => {
    e.preventDefault();
    if (!orderNum.trim()) return;
    try {
      const data = await apiRequest(`/orders?orderNumber=${encodeURIComponent(orderNum.trim())}`);
      setFoundOrders(data);
    } catch {
      setFoundOrders([]);
    }
  };

  return (
    <div className="page-enter">
      <div className="page-hero-band">
        <div className="container">
          <span className="eyebrow">{content.eyebrow}</span>
          <h1 className="display-heading" style={{ fontSize: 'clamp(2.4rem, 4.5vw, 3.6rem)', marginTop: '0.4rem' }}>
            {content.title}
          </h1>
        </div>
      </div>

      <div className="container" style={{ padding: '4rem var(--gutter) 6rem', maxWidth: '820px' }}>
        {content.body.map((p, idx) => (
          <p key={idx} style={{ fontSize: '1.05rem', lineHeight: 1.85, color: 'var(--ink-secondary)', marginBottom: '1.25rem' }}>
            {p}
          </p>
        ))}

        {content.isTracker && (
          <div style={{ marginTop: '2rem' }}>
            <form onSubmit={handleTrack} style={{ display: 'flex', gap: '0.75rem', maxWidth: '480px' }}>
              <input
                type="text"
                className="field-input"
                placeholder="Order number (e.g. VGZ-842109)"
                value={orderNum}
                onChange={(e) => setOrderNum(e.target.value)}
              />
              <button type="submit" className="btn btn-dark">
                Track
              </button>
            </form>

            {foundOrders !== null && (
              <div style={{ marginTop: '1.5rem' }}>
                {foundOrders.length === 0 ? (
                  <p style={{ color: 'var(--ink-muted)' }}>No order found matching "{orderNum}".</p>
                ) : (
                  foundOrders.map((o) => (
                    <div key={o.id} className="summary-box">
                      <strong>{o.orderNumber}</strong> — Status: <strong>{o.status}</strong> — Total: ${o.total}
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        )}

        <div style={{ marginTop: '2.5rem' }}>
          <Link to="/shop" className="btn btn-outline-dark">
            Explore Collection
          </Link>
        </div>
      </div>
    </div>
  );
}
