import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Shield,
  Package,
  ChevronDown,
  ChevronUp,
  ShoppingBag,
} from 'lucide-react';
import { apiRequest } from '../lib/api';
import { formatDate } from '../lib/date';
import { useStore } from '../context/StoreContext';
import OrderTimeline from '../components/OrderTimeline';
import './Pages.css';
import './Account.css';

export default function Account() {
  const { user, setAuthModalOpen, logout, updateProfile } = useStore();
  const location = useLocation();
  const navigate = useNavigate();

  const activeTab = location.pathname.endsWith('/orders') ? 'orders' : 'profile';
  const tabRefs = useRef([]);

  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersError, setOrdersError] = useState('');
  const [reloadTick, setReloadTick] = useState(0);
  const [expandedOrderId, setExpandedOrderId] = useState(null);

  // Profile form state
  const [profileName, setProfileName] = useState(user?.name || '');
  const [shipAddress, setShipAddress] = useState(user?.shippingAddress?.address || '');
  const [shipCity, setShipCity] = useState(user?.shippingAddress?.city || '');
  const [shipPostal, setShipPostal] = useState(user?.shippingAddress?.postalCode || '');
  const [shipCountry, setShipCountry] = useState(user?.shippingAddress?.country || '');
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileFeedback, setProfileFeedback] = useState({ type: '', text: '' });

  useEffect(() => {
    setProfileName(user?.name || '');
    setShipAddress(user?.shippingAddress?.address || '');
    setShipCity(user?.shippingAddress?.city || '');
    setShipPostal(user?.shippingAddress?.postalCode || '');
    setShipCountry(user?.shippingAddress?.country || '');
  }, [user]);

  useEffect(() => {
    setProfileFeedback({ type: '', text: '' });
  }, [user?.id]);

  const savedAddr = user?.shippingAddress || {};
  const isProfileDirty = Boolean(
    user &&
      (profileName.trim() !== (user?.name || '') ||
        shipAddress.trim() !== (savedAddr.address || '') ||
        shipCity.trim() !== (savedAddr.city || '') ||
        shipPostal.trim() !== (savedAddr.postalCode || '') ||
        shipCountry.trim() !== (savedAddr.country || ''))
  );

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setProfileFeedback({ type: '', text: '' });
    const trimmedName = profileName.trim();
    if (!trimmedName) {
      setProfileFeedback({ type: 'error', text: 'Full name is required.' });
      return;
    }

    const anyAddr = [shipAddress, shipCity, shipPostal, shipCountry].some((v) => v.trim());
    if (anyAddr && (!shipAddress.trim() || !shipCity.trim())) {
      setProfileFeedback({
        type: 'error',
        text: 'Please provide both street address and city to save a shipping address.',
      });
      return;
    }

    setProfileSaving(true);
    try {
      await updateProfile({
        name: trimmedName,
        shippingAddress: anyAddr
          ? {
              address: shipAddress.trim(),
              city: shipCity.trim(),
              postalCode: shipPostal.trim(),
              country: shipCountry.trim(),
            }
          : null,
      });
      setProfileFeedback({ type: 'success', text: 'Your client profile has been updated.' });
    } catch (err) {
      setProfileFeedback({ type: 'error', text: err.message || 'Unable to save profile.' });
    } finally {
      setProfileSaving(false);
    }
  };

  const loadOrders = useCallback(async () => {
    if (!user) {
      setOrders([]);
      setOrdersLoading(false);
      setOrdersError('');
      return;
    }
    setOrdersLoading(true);
    setOrdersError('');
    try {
      const data = await apiRequest('/orders');
      setOrders(Array.isArray(data) ? data : []);
    } catch (err) {
      setOrdersError(err.message || 'Unable to load your orders.');
    } finally {
      setOrdersLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders, reloadTick]);

  const switchTab = (tabKey) => {
    navigate(tabKey === 'orders' ? '/account/orders' : '/account/profile');
  };

  const handleTabKeyDown = (e, idx) => {
    const tabs = ['profile', 'orders'];
    let nextIdx = null;
    if (e.key === 'ArrowRight') nextIdx = (idx + 1) % tabs.length;
    else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + tabs.length) % tabs.length;
    else if (e.key === 'Home') nextIdx = 0;
    else if (e.key === 'End') nextIdx = tabs.length - 1;

    if (nextIdx !== null) {
      e.preventDefault();
      switchTab(tabs[nextIdx]);
      tabRefs.current[nextIdx]?.focus();
    }
  };

  return (
    <div className="page-enter">
      <div className="page-hero-band">
        <div className="container account-hero-row">
          <div>
            <span className="eyebrow">VOGUEZA Client Identity</span>
            <h1 className="display-heading account-title">
              {user ? user.name : 'Private Client'}
            </h1>
            {user && (
              <p className="account-subtitle">
                {user.email} · {user.role === 'admin' ? 'Atelier Director' : 'Member'}
              </p>
            )}
          </div>
          <div className="account-actions">
            {user?.role === 'admin' && (
              <Link to="/admin" className="btn btn-dark">
                <Shield size={14} /> Open Admin Studio
              </Link>
            )}
            {user ? (
              <button type="button" className="btn btn-outline-dark" onClick={logout}>
                Sign Out
              </button>
            ) : (
              <button type="button" className="btn btn-dark" onClick={() => setAuthModalOpen(true)}>
                Sign In / Register
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Tab Bar */}
      <div className="account-tabs-bar">
        <div className="container">
          <div className="account-tabs" role="tablist" aria-label="Account sections">
            <button
              ref={(el) => {
                tabRefs.current[0] = el;
              }}
              type="button"
              role="tab"
              id="tab-profile"
              aria-selected={activeTab === 'profile'}
              aria-controls="panel-profile"
              tabIndex={activeTab === 'profile' ? 0 : -1}
              className="account-tab"
              onClick={() => switchTab('profile')}
              onKeyDown={(e) => handleTabKeyDown(e, 0)}
            >
              Profile
            </button>
            <button
              ref={(el) => {
                tabRefs.current[1] = el;
              }}
              type="button"
              role="tab"
              id="tab-orders"
              aria-selected={activeTab === 'orders'}
              aria-controls="panel-orders"
              tabIndex={activeTab === 'orders' ? 0 : -1}
              className="account-tab"
              onClick={() => switchTab('orders')}
              onKeyDown={(e) => handleTabKeyDown(e, 1)}
            >
              Orders{user ? ` (${orders.length})` : ''}
            </button>
            <span
              className={`account-tab-indicator ${
                activeTab === 'orders' ? 'account-tab-indicator--orders' : ''
              }`}
              aria-hidden="true"
            />
          </div>
        </div>
      </div>

      <div className="container account-body">
        {!user ? (
          <div className="account-guest-card">
            <span className="eyebrow">Private Client Access</span>
            <h2 className="display-heading account-guest-title">
              Sign in to view your {activeTab === 'orders' ? 'orders and live tracking' : 'profile'}
            </h2>
            <p className="account-guest-copy">
              Access your personal atelier profile, saved delivery details, and real-time order milestones.
            </p>
            <button type="button" className="btn btn-dark" onClick={() => setAuthModalOpen(true)}>
              Sign In / Register
            </button>
          </div>
        ) : activeTab === 'profile' ? (
          <section id="panel-profile" role="tabpanel" aria-labelledby="tab-profile">
            <div className="account-section-head">
              <h2 className="display-heading account-section-title">Client Profile</h2>
            </div>

            <div className="profile-layout">
              <div className="profile-summary-card">
                <div className="profile-meta-list">
                  <span className="eyebrow">
                    {user.role === 'admin' ? 'Atelier Director' : 'Verified Member'}
                  </span>
                  <h3 className="display-heading profile-meta-name">{user.name}</h3>
                  <p className="profile-meta-email">{user.email}</p>
                  {(user.createdAt || user.created_at) && (
                    <p className="profile-member-since">
                      Member since {formatDate(user.createdAt || user.created_at)}
                    </p>
                  )}
                </div>

                <div className="profile-summary-actions">
                  {user.role === 'admin' && (
                    <Link to="/admin" className="btn btn-dark">
                      <Shield size={14} /> Admin Studio
                    </Link>
                  )}
                  <button type="button" className="btn btn-outline-dark" onClick={logout}>
                    Sign Out
                  </button>
                </div>
              </div>

              <form className="profile-form-card" onSubmit={handleProfileSave} noValidate>
                <div className="profile-form-head">
                  <span className="eyebrow">Personal Details & Dispatch</span>
                  <h3 className="display-heading profile-form-title">Edit Identity</h3>
                </div>

                {profileFeedback.text && (
                  <div
                    role="status"
                    className={`profile-feedback profile-feedback--${profileFeedback.type}`}
                  >
                    {profileFeedback.text}
                  </div>
                )}

                <div className="field-group">
                  <label htmlFor="prof-name">Full Name</label>
                  <input
                    id="prof-name"
                    type="text"
                    className="field-input"
                    required
                    value={profileName}
                    onChange={(e) => setProfileName(e.target.value)}
                    placeholder="Claire Laurent"
                  />
                </div>

                <div className="field-group">
                  <label htmlFor="prof-email">Email Address</label>
                  <input
                    id="prof-email"
                    type="email"
                    className="field-input field-input--readonly"
                    value={user.email}
                    disabled
                    readOnly
                  />
                </div>

                <div className="profile-address-divider">
                  <span className="eyebrow">Saved Shipping Address (Optional)</span>
                </div>

                <div className="field-group">
                  <label htmlFor="prof-addr">Street Address</label>
                  <input
                    id="prof-addr"
                    type="text"
                    className="field-input"
                    value={shipAddress}
                    onChange={(e) => setShipAddress(e.target.value)}
                    placeholder="24 Rue Saint-Honoré"
                  />
                </div>

                <div className="profile-form-row">
                  <div className="field-group">
                    <label htmlFor="prof-city">City</label>
                    <input
                      id="prof-city"
                      type="text"
                      className="field-input"
                      value={shipCity}
                      onChange={(e) => setShipCity(e.target.value)}
                      placeholder="Paris"
                    />
                  </div>
                  <div className="field-group">
                    <label htmlFor="prof-postal">Postal Code</label>
                    <input
                      id="prof-postal"
                      type="text"
                      className="field-input"
                      value={shipPostal}
                      onChange={(e) => setShipPostal(e.target.value)}
                      placeholder="75001"
                    />
                  </div>
                </div>

                <div className="field-group">
                  <label htmlFor="prof-country">Country</label>
                  <input
                    id="prof-country"
                    type="text"
                    className="field-input"
                    value={shipCountry}
                    onChange={(e) => setShipCountry(e.target.value)}
                    placeholder="France"
                  />
                </div>

                <div className="profile-form-footer">
                  <button
                    type="submit"
                    className="btn btn-dark"
                    disabled={!isProfileDirty || profileSaving}
                  >
                    {profileSaving ? 'Saving...' : 'Save Changes'}
                  </button>
                  {isProfileDirty && (
                    <span className="profile-dirty-hint">Unsaved changes</span>
                  )}
                </div>
              </form>
            </div>
          </section>
        ) : (
          <section id="panel-orders" role="tabpanel" aria-labelledby="tab-orders">
            <div className="account-section-head">
              <h2 className="display-heading account-section-title">
                Your Orders ({orders.length})
              </h2>
            </div>

            {ordersLoading ? (
              <div className="orders-stack" aria-busy="true">
                <div className="order-card order-skeleton-card skeleton" />
                <div className="order-card order-skeleton-card skeleton" />
              </div>
            ) : ordersError ? (
              <div className="account-error-card" role="alert">
                <h3 className="display-heading account-empty-title">Unable to load orders</h3>
                <p className="account-empty-copy">{ordersError}</p>
                <button
                  type="button"
                  className="btn btn-dark"
                  onClick={() => setReloadTick((t) => t + 1)}
                >
                  Retry
                </button>
              </div>
            ) : orders.length === 0 ? (
              <div className="account-empty-card">
                <ShoppingBag size={34} strokeWidth={1.2} className="account-empty-icon" />
                <h3 className="display-heading account-empty-title">No orders yet</h3>
                <p className="account-empty-copy">
                  Your past purchases and live atelier tracking milestones will appear here once you place an order.
                </p>
                <Link to="/shop" className="btn btn-dark">
                  Explore Silhouettes
                </Link>
              </div>
            ) : (
              <div className="orders-stack">
                {orders.map((order) => {
                  const isExpanded = expandedOrderId === order.id;
                  const items = Array.isArray(order?.items) ? order.items : [];
                  const badgeModifier =
                    order.status === 'Delivered'
                      ? 'order-stage-badge--delivered'
                      : order.status === 'Cancelled'
                      ? 'order-stage-badge--cancelled'
                      : '';
                  const shipAddr = order?.shippingAddress;

                  return (
                    <article key={order.id} className="order-card">
                      <div className="order-card-head">
                        <div className="order-card-meta">
                          <strong className="order-number">{order.orderNumber}</strong>
                          <span className="order-date">Placed {formatDate(order.createdAt)}</span>
                          {order.estimatedDelivery && order.status !== 'Delivered' && order.status !== 'Cancelled' && (
                            <span className="order-eta">
                              Est. delivery: {formatDate(order.estimatedDelivery)}
                            </span>
                          )}
                        </div>
                        <div className="order-card-right">
                          <span className={`order-stage-badge ${badgeModifier}`}>{order.status}</span>
                          <strong className="order-total">
                            ${Number(order.total || 0).toLocaleString()}
                          </strong>
                        </div>
                      </div>

                      <div className="order-items-strip">
                        {items.map((it, idx) => {
                          const prod = it?.product || {};
                          return (
                            <div key={idx} className="order-item-chip">
                              {prod.image ? (
                                <img
                                  src={prod.image}
                                  alt={prod.name || 'Ordered piece'}
                                  className="order-item-thumb"
                                  loading="lazy"
                                />
                              ) : (
                                <div className="order-item-thumb order-item-thumb-fallback" aria-hidden="true">
                                  <Package size={16} />
                                </div>
                              )}
                              <div>
                                <div className="order-item-name">{prod.name || 'VOGUEZA Piece'}</div>
                                <div className="order-item-sub">
                                  Size: {it?.size || '—'} · Qty: {it?.quantity || 1}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      <div className="order-card-footer">
                        <span className="order-ship-to">
                          {shipAddr?.city
                            ? `Destination: ${shipAddr.city}${shipAddr.country ? `, ${shipAddr.country}` : ''}`
                            : 'VOGUEZA Atelier Dispatch'}
                        </span>
                        <button
                          type="button"
                          className="track-toggle-btn"
                          aria-expanded={isExpanded}
                          aria-controls={`order-panel-${order.id}`}
                          onClick={() => setExpandedOrderId(isExpanded ? null : order.id)}
                        >
                          <span>{isExpanded ? 'Hide tracking' : 'Track order'}</span>
                          {isExpanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                        </button>
                      </div>

                      {isExpanded && (
                        <div
                          id={`order-panel-${order.id}`}
                          className="order-tracking-panel"
                          role="region"
                          aria-label={`Tracking timeline for ${order.orderNumber}`}
                        >
                          <OrderTimeline order={order} />
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
