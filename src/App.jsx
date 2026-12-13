import React, { Component, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation, Link } from 'react-router-dom';
import { StoreProvider } from './context/StoreContext';
import Navbar from './components/Navbar';
import BagDrawer from './components/BagDrawer';
import AuthModal from './components/AuthModal';
import Footer from './components/Footer';
import Home from './pages/Home';
import Shop from './pages/Shop';
import ProductDetail from './pages/ProductDetail';
import Wishlist from './pages/Wishlist';
import Checkout from './pages/Checkout';
import Account from './pages/Account';
import AdminStudio from './pages/AdminStudio';
import InfoPage from './pages/InfoPage';

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    console.error('VOGUEZA render error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          className="container"
          role="alert"
          style={{ padding: '7rem var(--gutter)', textAlign: 'center', maxWidth: '620px' }}
        >
          <span className="eyebrow">Atelier Recovery</span>
          <h1 className="display-heading" style={{ fontSize: '2.4rem', marginTop: '0.5rem' }}>
            Something went wrong
          </h1>
          <p style={{ color: 'var(--ink-muted)', marginTop: '0.85rem', marginBottom: '2rem' }}>
            We encountered an unexpected display interruption. Return to the shop or reload the page to continue.
          </p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem', flexWrap: 'wrap' }}>
            <Link
              to="/shop"
              className="btn btn-dark"
              onClick={() => this.setState({ hasError: false })}
            >
              Return to shop
            </Link>
            <button
              type="button"
              className="btn btn-outline-dark"
              onClick={() => window.location.reload()}
            >
              Reload page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function ScrollToTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) {
      const target = document.querySelector(hash);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
        return;
      }
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname, hash]);
  return null;
}

export default function App() {
  return (
    <BrowserRouter>
      <StoreProvider>
        <ScrollToTop />
        <Navbar />
        <main>
          <ErrorBoundary>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/shop" element={<Shop />} />
              <Route path="/shop/:category" element={<Shop />} />
              <Route path="/product/:idOrSlug" element={<ProductDetail />} />
              <Route path="/wishlist" element={<Wishlist />} />
              <Route path="/checkout" element={<Checkout />} />
              <Route path="/account" element={<Navigate to="/account/profile" replace />} />
              <Route path="/account/profile" element={<Account />} />
              <Route path="/account/orders" element={<Account />} />
              <Route path="/admin" element={<AdminStudio />} />
              <Route path="/info/:slug" element={<InfoPage />} />
              <Route path="*" element={<Home />} />
            </Routes>
          </ErrorBoundary>
        </main>
        <Footer />
        <BagDrawer />
        <AuthModal />
      </StoreProvider>
    </BrowserRouter>
  );
}
