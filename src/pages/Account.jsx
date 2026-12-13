import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Shield,
  Package,
  Check,
  X,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  ShoppingBag,
} from 'lucide-react';
import { apiRequest } from '../lib/api';
import { formatDate, formatDateTime } from '../lib/date';
import { useStore } from '../context/StoreContext';
import './Pages.css';
import './Account.css';

const ORDER_STAGES = [
  'Order Placed',
  'Atelier Processing',
  'Quality Check',
  'Packed',
  'Shipped',
  'Out for Delivery',
  'Delivered',
];

function isSafeHttpUrl(url) {
  return typeof url === 'string' && /^https?:\/\//i.test(url.trim());
}

function buildTimelineSteps(order) {
  const events = Array.isArray(order?.events) ? order.events : [];
  const eventByStage = new Map();
  for (const ev of events) {
    if (ev?.stage) {
      eventByStage.set(String(ev.stage).trim(), ev);
    }
  }

  const isCancelled = order?.status === 'Cancelled' || eventByStage.has('Cancelled');

  if (isCancelled) {
    const reached = [];
    for (const stage of ORDER_STAGES) {
      const matched = eventByStage.get(stage);
      if (matched) {
        reached.push({
          stage,
          state: 'completed',
          statusText: 'Completed',
          event: matched,
        });
      }
    }
    if (reached.length === 0) {
      reached.push({
        stage: 'Order Placed',
        state: 'completed',
        statusText: 'Completed',
        event: { createdAt: order?.createdAt, location: 'VOGUEZA Atelier', note: '' },
      });
    }
    const cancelEv = eventByStage.get('Cancelled') || {
      createdAt: order?.createdAt,
      location: 'VOGUEZA Atelier',
      note: 'Order cancelled.',
    };
    reached.push({
      stage: 'Cancelled',
      state: 'cancelled',
      statusText: 'Cancelled',
      event: cancelEv,
    });
    return { steps: reached, progressRatio: 1 };
  }

  let currentIdx = ORDER_STAGES.indexOf(order?.status);
  if (currentIdx === -1) {
    for (let i = ORDER_STAGES.length - 1; i >= 0; i--) {
      if (eventByStage.has(ORDER_STAGES[i])) {
        currentIdx = i;
        break;
      }
    }
  }
  if (currentIdx === -1) currentIdx = 1; // default Atelier Processing

  const isDelivered = currentIdx === ORDER_STAGES.length - 1;

  const steps = ORDER_STAGES.map((stage, idx) => {
    const ev = eventByStage.get(stage) || null;
    if (idx < currentIdx || (isDelivered && idx === currentIdx)) {
      return {
        stage,
        state: 'completed',
        statusText: 'Completed',
        event: ev,
      };
    }
    if (idx === currentIdx) {
      return {
        stage,
        state: 'current',
        statusText: 'Current step',
        event: ev || {
          createdAt: order?.createdAt,
          location: 'VOGUEZA Atelier',
          note: '',
        },
      };
    }
    return {
      stage,
      state: 'upcoming',
      statusText: 'Upcoming',
      event: null,
    };
  });

  const progressRatio = ORDER_STAGES.length > 1 ? currentIdx / (ORDER_STAGES.length - 1) : 0;
  return { steps, progressRatio };
}

export default function Account() {
  const { user, setAuthModalOpen, logout } = useStore();
  const location = useLocation();
  const navigate = useNavigate();

  const activeTab = location.pathname.endsWith('/orders') ? 'orders' : 'profile';
  const tabRefs = useRef([]);

  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersError, setOrdersError] = useState('');
  const [reloadTick, setReloadTick] = useState(0);
  const [expandedOrderId, setExpandedOrderId] = useState(null);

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
            <div className="profile-placeholder-card">
              <div className="profile-meta-list">
                <span className="eyebrow">Verified Account</span>
                <h3 className="display-heading profile-meta-name">{user.name}</h3>
                <p className="profile-meta-email">{user.email}</p>
              </div>
              <div className="account-actions">
                <button
                  type="button"
                  className="btn btn-dark"
                  onClick={() => switchTab('orders')}
                >
                  View Orders ({orders.length})
                </button>
                <button type="button" className="btn btn-outline-dark" onClick={logout}>
                  Sign Out
                </button>
              </div>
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
                  const { steps, progressRatio } = buildTimelineSteps(order);
                  const badgeModifier =
                    order.status === 'Delivered'
                      ? 'order-stage-badge--delivered'
                      : order.status === 'Cancelled'
                      ? 'order-stage-badge--cancelled'
                      : '';
                  const shipAddr = order?.shippingAddress;
                  const safeTrackingLink = isSafeHttpUrl(order?.trackingUrl);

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
                          {(order.courier || order.trackingNumber || order.estimatedDelivery || safeTrackingLink) && (
                            <div className="tracking-courier-bar">
                              <div className="tracking-courier-meta">
                                {order.courier && (
                                  <span>
                                    Courier: <strong>{order.courier}</strong>
                                  </span>
                                )}
                                {order.trackingNumber && (
                                  <span>
                                    Tracking #: <strong>{order.trackingNumber}</strong>
                                  </span>
                                )}
                                {order.estimatedDelivery && (
                                  <span>
                                    Estimated delivery: <strong>{formatDate(order.estimatedDelivery)}</strong>
                                  </span>
                                )}
                              </div>
                              {safeTrackingLink && (
                                <a
                                  href={order.trackingUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="tracking-courier-link"
                                >
                                  Track with courier <ExternalLink size={12} />
                                </a>
                              )}
                            </div>
                          )}

                          <div
                            className="timeline-wrap"
                            style={{
                              '--progress-ratio': progressRatio,
                              '--stage-count': steps.length,
                            }}
                          >
                            <div className="timeline-track-bg" aria-hidden="true">
                              <div className="timeline-track-fill" />
                            </div>
                            <ol className="timeline-list">
                              {steps.map((step) => (
                                <li
                                  key={step.stage}
                                  className={`timeline-step timeline-step--${step.state}`}
                                >
                                  <span
                                    className={`timeline-dot timeline-dot--${step.state}`}
                                    aria-hidden="true"
                                  >
                                    {step.state === 'completed' && <Check size={13} strokeWidth={2.4} />}
                                    {step.state === 'cancelled' && <X size={13} strokeWidth={2.4} />}
                                  </span>
                                  <div className="timeline-step-body">
                                    <span className="sr-only">{step.statusText}: </span>
                                    <span className="timeline-stage-name">{step.stage}</span>
                                    {step.event?.createdAt && step.state !== 'upcoming' && (
                                      <span className="timeline-step-time">
                                        {formatDateTime(step.event.createdAt)}
                                      </span>
                                    )}
                                    {step.event?.location && step.state !== 'upcoming' && (
                                      <span className="timeline-step-location">
                                        {step.event.location}
                                      </span>
                                    )}
                                    {step.event?.note && step.state !== 'upcoming' && (
                                      <span className="timeline-step-note">{step.event.note}</span>
                                    )}
                                  </div>
                                </li>
                              ))}
                            </ol>
                          </div>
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
