import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Search,
  Heart,
  User,
  ShoppingBag,
  Menu,
  X,
  ChevronRight,
  Sparkles,
  Shield,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { apiRequest } from '../lib/api';
import './Navbar.css';

const ANNOUNCEMENTS = [
  'COMPLIMENTARY EXPRESS SHIPPING ON ORDERS OVER $250',
  'PRIVATE SEASONAL EDIT — PRIVILEGE CODE: VOGUEZA20',
  'AUTUMN / WINTER ATELIER COLLECTION NOW AVAILABLE',
];

const NAV_ITEMS = [
  { key: 'men', label: 'MEN', to: '/shop/men' },
  { key: 'women', label: 'WOMEN', to: '/shop/women' },
  { key: 'kids', label: 'KIDS', to: '/shop/kids' },
  { key: 'beauty', label: 'BEAUTY', to: '/shop/beauty' },
  { key: 'new-arrivals', label: 'NEW ARRIVALS', to: '/shop?tag=new' },
  { key: 'collections', label: 'COLLECTIONS', to: '/#collections' },
];

export default function Navbar() {
  const {
    user,
    categories,
    collections,
    cart,
    wishlist,
    setBagOpen,
    setAuthModalOpen,
    searchOpen,
    setSearchOpen,
  } = useStore();

  const location = useLocation();
  const navigate = useNavigate();
  const isHome = location.pathname === '/';

  const [scrolled, setScrolled] = useState(false);
  const [announcementIdx, setAnnouncementIdx] = useState(0);
  const [activeMega, setActiveMega] = useState(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [bagBumping, setBagBumping] = useState(false);
  const searchWrapRef = useRef(null);
  const userMenuWrapRef = useRef(null);
  const userBtnRef = useRef(null);
  const userMenuItemRefs = useRef([]);
  const closeTimeoutRef = useRef(null);

  useEffect(() => {
    let bumpTimer;
    const onBump = () => {
      setBagBumping(false);
      requestAnimationFrame(() => {
        setBagBumping(true);
      });
      clearTimeout(bumpTimer);
      bumpTimer = setTimeout(() => setBagBumping(false), 550);
    };
    window.addEventListener('vogueza:bag-bump', onBump);
    return () => {
      window.removeEventListener('vogueza:bag-bump', onBump);
      clearTimeout(bumpTimer);
    };
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setAnnouncementIdx((i) => (i + 1) % ANNOUNCEMENTS.length);
    }, 4500);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    setActiveMega(null);
    setMobileMenuOpen(false);
    setShowSuggestions(false);
    setUserMenuOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    const handleDocClick = (e) => {
      if (userMenuWrapRef.current && !userMenuWrapRef.current.contains(e.target)) {
        setUserMenuOpen(false);
      }
    };
    const handleDocKey = (e) => {
      if (e.key === 'Escape' && userMenuOpen) {
        setUserMenuOpen(false);
        userBtnRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', handleDocClick);
    document.addEventListener('keydown', handleDocKey);
    return () => {
      document.removeEventListener('mousedown', handleDocClick);
      document.removeEventListener('keydown', handleDocKey);
    };
  }, [userMenuOpen]);

  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (trimmed.length < 2) {
      setSuggestions([]);
      return;
    }
    const handle = setTimeout(async () => {
      try {
        const res = await apiRequest(`/products?search=${encodeURIComponent(trimmed)}&limit=5`);
        setSuggestions(res);
        setShowSuggestions(true);
      } catch {
        setSuggestions([]);
      }
    }, 220);
    return () => clearTimeout(handle);
  }, [searchQuery]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    setShowSuggestions(false);
    setSearchOpen(false);
    if (q) navigate(`/shop?search=${encodeURIComponent(q)}`);
    else navigate('/shop');
  };

  const openMega = (key) => {
    if (closeTimeoutRef.current) clearTimeout(closeTimeoutRef.current);
    setActiveMega(key);
  };

  const scheduleCloseMega = () => {
    closeTimeoutRef.current = setTimeout(() => setActiveMega(null), 160);
  };

  const getMegaData = () => {
    if (!activeMega) return null;
    const matchedCat = categories.find((c) => c.slug === activeMega);
    if (matchedCat) {
      return {
        title: matchedCat.name,
        subtitle: matchedCat.subtitle,
        links: matchedCat.featuredLinks.map((label) => ({
          label,
          to: `/shop/${matchedCat.slug}`,
        })),
        sideTitle: 'CURATED CAPSULES',
        sideLinks: collections.slice(0, 4).map((col) => ({
          label: col.name,
          to: `/shop?collection=${col.slug}`,
        })),
        cards: [
          {
            image: matchedCat.image,
            eyebrow: matchedCat.subtitle,
            title: `${matchedCat.name} Ready-to-Wear`,
            to: `/shop/${matchedCat.slug}`,
          },
          {
            image: matchedCat.editorialImage,
            eyebrow: 'NEW SEASON',
            title: `Explore ${matchedCat.name} Edit`,
            to: `/shop/${matchedCat.slug}?tag=new`,
          },
        ],
      };
    }

    if (activeMega === 'new-arrivals') {
      return {
        title: 'NEW ARRIVALS',
        subtitle: 'Fresh Atelier Releases',
        links: [
          { label: 'All New Arrivals', to: '/shop?tag=new' },
          { label: 'Women New In', to: '/shop/women?tag=new' },
          { label: 'Men New In', to: '/shop/men?tag=new' },
          { label: 'Beauty & Fragrance', to: '/shop/beauty?tag=new' },
          { label: 'Limited Editions', to: '/shop?tag=trending' },
        ],
        sideTitle: 'HIGHLIGHTED DROPS',
        sideLinks: collections.map((col) => ({
          label: col.name,
          to: `/shop?collection=${col.slug}`,
        })),
        cards: [
          {
            image: 'https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=1000&q=80',
            eyebrow: 'EDITION 04',
            title: 'The New Edit — Women',
            to: '/shop/women?tag=new',
          },
          {
            image: 'https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=1000&q=80',
            eyebrow: 'TAILORED FORM',
            title: 'Nocturne Menswear',
            to: '/shop/men?tag=new',
          },
        ],
      };
    }

    return {
      title: 'COLLECTIONS',
      subtitle: 'Signature Capsules',
      links: collections.map((col) => ({
        label: col.name,
        to: `/shop?collection=${col.slug}`,
      })),
      sideTitle: 'SHOP BY DEPARTMENT',
      sideLinks: categories.map((cat) => ({
        label: cat.name,
        to: `/shop/${cat.slug}`,
      })),
      cards: collections.slice(0, 2).map((col) => ({
        image: col.image,
        eyebrow: col.season,
        title: col.name,
        to: `/shop?collection=${col.slug}`,
      })),
    };
  };

  const megaData = getMegaData();

  return (
    <>
      <div className="announcement-bar" role="region" aria-label="Atelier Announcements">
        <span>{ANNOUNCEMENTS[announcementIdx]}</span>
      </div>

      <header
        className={`site-header ${isHome ? 'over-hero' : ''} ${scrolled ? 'scrolled' : ''} ${
          activeMega ? 'mega-open' : ''
        }`}
        onMouseLeave={scheduleCloseMega}
      >
        <div className="container nav-inner">
          {/* Mobile Hamburger */}
          <button
            type="button"
            className="icon-btn mobile-only"
            aria-label="Open menu"
            onClick={() => setMobileMenuOpen(true)}
          >
            <Menu size={21} strokeWidth={1.6} />
          </button>

          {/* Brand Logo */}
          <Link to="/" className="nav-brand" aria-label="VOGUEZA Home">
            <span className="nav-logo">VOGUEZA</span>
            <span className="nav-tagline">YOUR STYLE. YOUR IDENTITY.</span>
          </Link>

          {/* Desktop Navigation */}
          <nav className="desktop-only" aria-label="Primary Navigation">
            <ul className="nav-links">
              {NAV_ITEMS.map((item) => (
                <li key={item.key} onMouseEnter={() => openMega(item.key)}>
                  <Link
                    to={item.to}
                    className={`nav-link-btn ${activeMega === item.key ? 'active' : ''}`}
                    onClick={() => setActiveMega(null)}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* Right Utility Actions */}
          <div className="nav-actions">
            {/* Desktop Inline Search */}
            <div className="nav-search-wrap desktop-only" ref={searchWrapRef}>
              <form onSubmit={handleSearchSubmit} className="nav-search-form">
                <input
                  type="search"
                  className="nav-search-input"
                  placeholder="Search pieces..."
                  aria-label="Search products"
                  value={searchQuery}
                  onFocus={() => suggestions.length > 0 && setShowSuggestions(true)}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                <button type="submit" aria-label="Submit search">
                  <Search size={16} strokeWidth={1.6} />
                </button>
              </form>

              {showSuggestions && (
                <div className="search-suggestions" role="listbox">
                  {suggestions.length === 0 ? (
                    <div style={{ padding: '1rem', fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
                      No pieces matched "{searchQuery}"
                    </div>
                  ) : (
                    <>
                      {suggestions.map((p) => (
                        <Link
                          key={p.id}
                          to={`/product/${p.slug}`}
                          className="search-suggestion-item"
                          onClick={() => setShowSuggestions(false)}
                        >
                          <img src={p.image} alt={p.name} />
                          <div className="search-suggestion-meta">
                            <div className="search-suggestion-brand">{p.brand}</div>
                            <div className="search-suggestion-name">{p.name}</div>
                          </div>
                          <div className="search-suggestion-price">${p.price}</div>
                        </Link>
                      ))}
                      <button
                        type="button"
                        onClick={handleSearchSubmit}
                        style={{
                          width: '100%',
                          padding: '0.75rem',
                          fontSize: '0.7rem',
                          letterSpacing: '0.18em',
                          textTransform: 'uppercase',
                          fontWeight: 600,
                          background: 'var(--bg-ivory)',
                        }}
                      >
                        View All Results →
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>

            {/* Mobile Search Icon */}
            <button
              type="button"
              className="icon-btn mobile-only"
              aria-label="Search"
              onClick={() => setSearchOpen(true)}
            >
              <Search size={20} strokeWidth={1.6} />
            </button>

            {/* Wishlist */}
            <Link to="/wishlist" className="icon-btn" aria-label="Wishlist">
              <Heart size={20} strokeWidth={1.6} />
              {wishlist.length > 0 && <span className="count-badge">{wishlist.length}</span>}
            </Link>

            {/* Account Dropdown / Auth Trigger */}
            <div className="nav-user-wrap" ref={userMenuWrapRef}>
              <button
                ref={userBtnRef}
                type="button"
                className="icon-btn"
                aria-label={user ? 'Account menu' : 'Sign in'}
                aria-haspopup={user ? 'menu' : 'dialog'}
                aria-expanded={user ? userMenuOpen : undefined}
                aria-controls={user ? 'nav-user-menu' : undefined}
                onClick={() => {
                  if (!user) {
                    setAuthModalOpen(true);
                  } else {
                    setUserMenuOpen((prev) => !prev);
                  }
                }}
                onKeyDown={(e) => {
                  if (!user) return;
                  if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') {
                    if (!userMenuOpen) {
                      e.preventDefault();
                      setUserMenuOpen(true);
                      requestAnimationFrame(() => userMenuItemRefs.current[0]?.focus());
                    }
                  }
                }}
                title={user ? `${user.name}` : 'Sign In / Register'}
              >
                <User size={20} strokeWidth={1.6} />
              </button>

              {user && userMenuOpen && (
                <div
                  id="nav-user-menu"
                  className="nav-user-dropdown"
                  role="menu"
                  aria-label="Client account options"
                  onKeyDown={(e) => {
                    const items = userMenuItemRefs.current.filter(Boolean);
                    if (!items.length) return;
                    const idx = items.indexOf(document.activeElement);
                    if (e.key === 'ArrowDown') {
                      e.preventDefault();
                      items[(idx + 1) % items.length]?.focus();
                    } else if (e.key === 'ArrowUp') {
                      e.preventDefault();
                      items[(idx - 1 + items.length) % items.length]?.focus();
                    } else if (e.key === 'Home') {
                      e.preventDefault();
                      items[0]?.focus();
                    } else if (e.key === 'End') {
                      e.preventDefault();
                      items[items.length - 1]?.focus();
                    }
                  }}
                >
                  <div className="nav-user-header">
                    <div className="nav-user-name">{user.name}</div>
                    <div className="nav-user-email">{user.email}</div>
                  </div>
                  <Link
                    ref={(el) => {
                      userMenuItemRefs.current[0] = el;
                    }}
                    to="/account/profile"
                    role="menuitem"
                    className="nav-user-item"
                    onClick={() => setUserMenuOpen(false)}
                  >
                    Profile
                  </Link>
                  <Link
                    ref={(el) => {
                      userMenuItemRefs.current[1] = el;
                    }}
                    to="/account/orders"
                    role="menuitem"
                    className="nav-user-item"
                    onClick={() => setUserMenuOpen(false)}
                  >
                    Orders
                  </Link>
                  {user.role === 'admin' && (
                    <Link
                      ref={(el) => {
                        userMenuItemRefs.current[2] = el;
                      }}
                      to="/admin"
                      role="menuitem"
                      className="nav-user-item"
                      onClick={() => setUserMenuOpen(false)}
                    >
                      Admin Studio
                    </Link>
                  )}
                  <button
                    ref={(el) => {
                      userMenuItemRefs.current[user.role === 'admin' ? 3 : 2] = el;
                    }}
                    type="button"
                    role="menuitem"
                    className="nav-user-item nav-user-signout"
                    onClick={() => {
                      setUserMenuOpen(false);
                      logout();
                    }}
                  >
                    Sign out
                  </button>
                </div>
              )}
            </div>

            {/* Shopping Bag */}
            <button
              type="button"
              data-bag-target="true"
              className={`icon-btn ${bagBumping ? 'bag-bouncing' : ''}`}
              aria-label="Shopping Bag"
              onClick={() => setBagOpen(true)}
            >
              <ShoppingBag size={20} strokeWidth={1.6} />
              {cart.count > 0 && <span className="count-badge">{cart.count}</span>}
            </button>
          </div>
        </div>

        {/* Desktop Mega Menu */}
        {activeMega && megaData && (
          <div
            className="mega-menu desktop-only"
            onMouseEnter={() => openMega(activeMega)}
            onMouseLeave={scheduleCloseMega}
          >
            <div className="container mega-grid">
              <div>
                <div className="mega-col-title">{megaData.title} — CATEGORIES</div>
                <ul className="mega-list">
                  {megaData.links.map((item) => (
                    <li key={item.label}>
                      <Link to={item.to} onClick={() => setActiveMega(null)}>
                        {item.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <div className="mega-col-title">{megaData.sideTitle}</div>
                <ul className="mega-list">
                  {megaData.sideLinks.map((item) => (
                    <li key={item.label}>
                      <Link to={item.to} onClick={() => setActiveMega(null)}>
                        {item.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="mega-editorial-pair">
                {megaData.cards.map((card, idx) => (
                  <Link
                    key={idx}
                    to={card.to}
                    className="mega-editorial-card"
                    onClick={() => setActiveMega(null)}
                  >
                    <img src={card.image} alt={card.title} />
                    <div className="mega-editorial-caption">
                      <span>{card.eyebrow}</span>
                      <strong>{card.title}</strong>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <>
          <div className="overlay-backdrop" onClick={() => setMobileMenuOpen(false)} />
          <aside className="mobile-drawer" aria-label="Mobile Navigation">
            <div className="mobile-drawer-head">
              <div>
                <div className="nav-logo" style={{ fontSize: '1.35rem' }}>VOGUEZA</div>
                <div style={{ fontSize: '0.58rem', letterSpacing: '0.2em', color: 'var(--ink-muted)' }}>
                  YOUR STYLE. YOUR IDENTITY.
                </div>
              </div>
              <button type="button" onClick={() => setMobileMenuOpen(false)} aria-label="Close menu">
                <X size={22} />
              </button>
            </div>

            <ul className="mobile-drawer-links">
              {NAV_ITEMS.map((item) => (
                <li key={item.key}>
                  <Link to={item.to} onClick={() => setMobileMenuOpen(false)}>
                    <span>{item.label}</span>
                    <ChevronRight size={18} strokeWidth={1.4} />
                  </Link>
                </li>
              ))}
              <li>
                <Link to="/wishlist" onClick={() => setMobileMenuOpen(false)}>
                  <span>Wishlist ({wishlist.length})</span>
                  <ChevronRight size={18} strokeWidth={1.4} />
                </Link>
              </li>
              {user ? (
                <>
                  <li>
                    <Link to="/account/profile" onClick={() => setMobileMenuOpen(false)}>
                      <span>Profile ({user.name})</span>
                      <ChevronRight size={18} strokeWidth={1.4} />
                    </Link>
                  </li>
                  <li>
                    <Link to="/account/orders" onClick={() => setMobileMenuOpen(false)}>
                      <span>Orders</span>
                      <ChevronRight size={18} strokeWidth={1.4} />
                    </Link>
                  </li>
                  {user.role === 'admin' && (
                    <li>
                      <Link to="/admin" onClick={() => setMobileMenuOpen(false)}>
                        <span>Admin Studio</span>
                        <Sparkles size={16} strokeWidth={1.4} />
                      </Link>
                    </li>
                  )}
                  <li>
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        logout();
                      }}
                    >
                      <span>Sign Out</span>
                      <ChevronRight size={18} strokeWidth={1.4} />
                    </button>
                  </li>
                </>
              ) : (
                <li>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      setAuthModalOpen(true);
                    }}
                  >
                    <span>Sign In / Register</span>
                    <ChevronRight size={18} strokeWidth={1.4} />
                  </button>
                </li>
              )}
            </ul>
          </aside>
        </>
      )}

      {/* Mobile Search Overlay */}
      {searchOpen && (
        <>
          <div className="overlay-backdrop" onClick={() => setSearchOpen(false)} />
          <div className="mobile-search-modal">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <span className="eyebrow">Search the VOGUEZA Archive</span>
              <button type="button" onClick={() => setSearchOpen(false)} aria-label="Close search">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleSearchSubmit} style={{ display: 'flex', borderBottom: '1px solid var(--ink)', paddingBottom: '0.5rem' }}>
              <input
                type="search"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search coats, silk, parfum, brands..."
                style={{ flex: 1, border: 'none', outline: 'none', background: 'transparent', fontSize: '1rem' }}
              />
              <button type="submit" className="btn btn-dark" style={{ padding: '0.5rem 1.2rem' }}>
                Search
              </button>
            </form>
            {suggestions.length > 0 && (
              <div style={{ marginTop: '1rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {suggestions.map((p) => (
                  <Link
                    key={p.id}
                    to={`/product/${p.slug}`}
                    className="search-suggestion-item"
                    onClick={() => setSearchOpen(false)}
                  >
                    <img src={p.image} alt={p.name} />
                    <div className="search-suggestion-meta">
                      <div className="search-suggestion-brand">{p.brand}</div>
                      <div className="search-suggestion-name">{p.name}</div>
                    </div>
                    <div className="search-suggestion-price">${p.price}</div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </>
  );
}
