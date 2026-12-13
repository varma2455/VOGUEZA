import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Instagram, Youtube, Twitter, ArrowRight } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { useStore } from '../context/StoreContext';
import './Footer.css';

export default function Footer() {
  const { showToast } = useStore();
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubscribe = async (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitting(true);
    try {
      const res = await apiRequest('/newsletter', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
      showToast(res.message);
      setEmail('');
    } catch (err) {
      showToast(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-top-grid">
          <div>
            <div className="footer-brand-logo">VOGUEZA</div>
            <div className="footer-brand-tagline">YOUR STYLE. YOUR IDENTITY.</div>
            <p className="footer-brand-desc">
              Contemporary architectural fashion, quiet craftsmanship, and modern identity designed between Paris, Milan, and Tokyo.
            </p>
            <div className="footer-socials" aria-label="Social Media">
              <a href="#instagram" onClick={(e) => { e.preventDefault(); showToast('Following @VOGUEZA.OFFICIAL'); }} className="footer-social-link" aria-label="Instagram">
                <Instagram size={15} />
              </a>
              <a href="#youtube" onClick={(e) => { e.preventDefault(); showToast('VOGUEZA Runway Films'); }} className="footer-social-link" aria-label="YouTube">
                <Youtube size={15} />
              </a>
              <a href="#twitter" onClick={(e) => { e.preventDefault(); showToast('@VOGUEZA Atelier Journal'); }} className="footer-social-link" aria-label="X / Twitter">
                <Twitter size={15} />
              </a>
            </div>
          </div>

          <div>
            <h3 className="footer-col-title">SHOP</h3>
            <ul className="footer-links">
              <li><Link to="/shop/men">Men</Link></li>
              <li><Link to="/shop/women">Women</Link></li>
              <li><Link to="/shop/kids">Kids</Link></li>
              <li><Link to="/shop/beauty">Beauty</Link></li>
              <li><Link to="/shop?tag=new">New Arrivals</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="footer-col-title">CUSTOMER SERVICE</h3>
            <ul className="footer-links">
              <li><Link to="/info/contact-us">Contact Us</Link></li>
              <li><Link to="/info/help-center">Help Center</Link></li>
              <li><Link to="/info/shipping-information">Shipping Information</Link></li>
              <li><Link to="/info/returns-and-refunds">Returns and Refunds</Link></li>
              <li><Link to="/info/order-tracking">Order Tracking</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="footer-col-title">ABOUT VOGUEZA</h3>
            <ul className="footer-links">
              <li><Link to="/info/our-story">Our Story</Link></li>
              <li><Link to="/info/careers">Careers</Link></li>
              <li><Link to="/info/privacy-policy">Privacy Policy</Link></li>
              <li><Link to="/info/terms-and-conditions">Terms and Conditions</Link></li>
              <li><Link to="/admin">Atelier Admin Studio</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="footer-col-title">NEWSLETTER</h3>
            <div className="footer-newsletter-title">GET THE VOGUEZA EDIT</div>
            <p style={{ fontSize: '0.82rem', color: 'rgba(250, 248, 245, 0.68)', lineHeight: 1.6 }}>
              Receive private runway invitations, seasonal capsule previews, and 10% privilege on your first order.
            </p>
            <form className="footer-newsletter-form" onSubmit={handleSubscribe}>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email address"
                aria-label="Email for VOGUEZA newsletter"
              />
              <button type="submit" disabled={submitting} aria-label="Subscribe">
                {submitting ? '...' : <ArrowRight size={16} />}
              </button>
            </form>
          </div>
        </div>

        <div className="footer-bottom">
          <div>© {new Date().getFullYear()} VOGUEZA ATELIER. ALL RIGHTS RESERVED.</div>
          <div className="payment-methods" aria-label="Accepted Payment Methods">
            <span className="payment-pill">VISA</span>
            <span className="payment-pill">MASTERCARD</span>
            <span className="payment-pill">AMEX</span>
            <span className="payment-pill">APPLE PAY</span>
            <span className="payment-pill">PAYPAL</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
