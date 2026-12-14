import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Trash2, Plus, ShieldAlert, X, Search } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { formatDate } from '../lib/date';
import { useStore } from '../context/StoreContext';
import OrderTimeline, { ORDER_STAGES, TERMINAL_STAGE, isSafeHttpUrl } from '../components/OrderTimeline';
import './Pages.css';
import './AdminStudio.css';

const SAMPLE_IMAGES = [
  'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=1000&q=80',
  'https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=1000&q=80',
  'https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=1000&q=80',
  'https://images.unsplash.com/photo-1541643600914-78b084683601?auto=format&fit=crop&w=1000&q=80',
];

const LOCATION_REQUIRED_STAGES = new Set(['Shipped', 'Out for Delivery', 'Delivered']);

function getAllowedNextStages(currentStatus) {
  if (currentStatus === 'Delivered' || currentStatus === TERMINAL_STAGE) {
    return [];
  }
  const idx = ORDER_STAGES.indexOf(currentStatus);
  const forward = idx === -1 ? ORDER_STAGES.slice(1) : ORDER_STAGES.slice(idx + 1);
  return [...forward, TERMINAL_STAGE];
}

export default function AdminStudio() {
  const {
    user,
    logout,
    setAuthModalOpen,
    categories,
    collections,
    showToast,
    bumpCatalogVersion,
  } = useStore();

  const isAdmin = user?.role === 'admin';

  const [activeTab, setActiveTab] = useState('catalog'); // 'catalog' | 'orders'
  const tabRefs = useRef([]);

  // Catalog state
  const [products, setProducts] = useState([]);
  const [form, setForm] = useState({
    brand: 'VOGUEZA ATELIER',
    name: '',
    categorySlug: 'women',
    collectionSlug: 'urban-luxe',
    price: '390',
    originalPrice: '480',
    badge: 'NEW ARRIVAL',
    image: SAMPLE_IMAGES[0],
    hoverImage: SAMPLE_IMAGES[2],
    description: 'Sculpted silhouette crafted in small batches inside the VOGUEZA Atelier.',
    isTrending: true,
    isNewArrival: true,
  });

  // Orders management state
  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersError, setOrdersError] = useState('');
  const [ordersReloadTick, setOrdersReloadTick] = useState(0);
  const [orderSearch, setOrderSearch] = useState('');
  const [stageFilter, setStageFilter] = useState('all');

  // Detail drawer + stage update form state
  const [selectedOrderId, setSelectedOrderId] = useState(null);
  const [stageInput, setStageInput] = useState('');
  const [locationInput, setLocationInput] = useState('');
  const [noteInput, setNoteInput] = useState('');
  const [courierInput, setCourierInput] = useState('');
  const [trackingNumberInput, setTrackingNumberInput] = useState('');
  const [trackingUrlInput, setTrackingUrlInput] = useState('');
  const [etaInput, setEtaInput] = useState('');
  const [stageError, setStageError] = useState('');
  const [savingStage, setSavingStage] = useState(false);
  const [confirmTerminal, setConfirmTerminal] = useState(false);

  const drawerRef = useRef(null);
  const confirmModalRef = useRef(null);
  const lastTriggerRef = useRef(null);
  const savingLockRef = useRef(false);

  const selectedOrder = orders.find((o) => o.id === selectedOrderId) || null;

  const loadProducts = useCallback(async () => {
    try {
      const data = await apiRequest('/products?sort=newest');
      setProducts(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Catalog load failed:', err.message);
    }
  }, []);

  const loadAdminOrders = useCallback(async () => {
    if (!isAdmin) {
      setOrders([]);
      return;
    }
    setOrdersLoading(true);
    setOrdersError('');
    try {
      const data = await apiRequest('/admin/orders');
      setOrders(Array.isArray(data) ? data : []);
    } catch (err) {
      setOrdersError(err.message || 'Unable to load orders.');
    } finally {
      setOrdersLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    if (isAdmin) {
      loadProducts();
      loadAdminOrders();
    }
  }, [isAdmin, loadProducts, loadAdminOrders, ordersReloadTick]);

  // Sync update form fields whenever selectedOrder changes
  useEffect(() => {
    if (!selectedOrder) return;
    const allowed = getAllowedNextStages(selectedOrder.status);
    setStageInput(allowed[0] || '');
    setLocationInput('');
    setNoteInput('');
    setCourierInput(selectedOrder.courier || '');
    setTrackingNumberInput(selectedOrder.trackingNumber || '');
    setTrackingUrlInput(selectedOrder.trackingUrl || '');
    setEtaInput(selectedOrder.estimatedDelivery || '');
    setStageError('');
    setConfirmTerminal(false);
  }, [selectedOrder?.id, selectedOrder?.status]);

  const closeDrawer = useCallback(() => {
    setSelectedOrderId(null);
    setConfirmTerminal(false);
    requestAnimationFrame(() => {
      lastTriggerRef.current?.focus();
    });
  }, []);

  // Accessible Escape + focus trapping inside drawer or confirmation modal
  useEffect(() => {
    if (!selectedOrder) return;

    const focusTarget = confirmTerminal ? confirmModalRef.current : drawerRef.current;
    const focusables = () => {
      if (!focusTarget) return [];
      return Array.from(
        focusTarget.querySelectorAll(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      );
    };

    requestAnimationFrame(() => {
      const els = focusables();
      els[0]?.focus();
    });

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (confirmTerminal) {
          setConfirmTerminal(false);
        } else {
          closeDrawer();
        }
        return;
      }

      if (e.key === 'Tab') {
        const els = focusables();
        if (!els.length) return;
        const first = els[0];
        const last = els[els.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [selectedOrder, confirmTerminal, closeDrawer]);

  const handleTabKeyDown = (e, idx) => {
    const tabs = ['catalog', 'orders'];
    let nextIdx = null;
    if (e.key === 'ArrowRight') nextIdx = (idx + 1) % tabs.length;
    else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + tabs.length) % tabs.length;
    else if (e.key === 'Home') nextIdx = 0;
    else if (e.key === 'End') nextIdx = tabs.length - 1;
    if (nextIdx !== null) {
      e.preventDefault();
      setActiveTab(tabs[nextIdx]);
      tabRefs.current[nextIdx]?.focus();
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await apiRequest('/admin/products', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          price: Number(form.price),
          originalPrice: form.originalPrice ? Number(form.originalPrice) : null,
        }),
      });
      showToast(`Published "${form.name}" — now live on homepage!`);
      setForm((prev) => ({ ...prev, name: '' }));
      await loadProducts();
      bumpCatalogVersion();
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleDelete = async (id, name) => {
    try {
      await apiRequest(`/admin/products/${id}`, { method: 'DELETE' });
      showToast(`Removed "${name}" from catalog`);
      await loadProducts();
      bumpCatalogVersion();
    } catch (err) {
      showToast(err.message);
    }
  };

  const openOrderDrawer = (orderId, triggerEl) => {
    lastTriggerRef.current = triggerEl || document.activeElement;
    setSelectedOrderId(orderId);
  };

  const validateStageUpdate = () => {
    if (!selectedOrder) return 'No order selected.';
    const allowed = getAllowedNextStages(selectedOrder.status);
    if (!allowed.includes(stageInput)) {
      return `Cannot transition from "${selectedOrder.status}" to "${stageInput}".`;
    }
    if (LOCATION_REQUIRED_STAGES.has(stageInput) && !locationInput.trim()) {
      return `Location is required when marking an order as ${stageInput}.`;
    }
    if (trackingUrlInput.trim() && !isSafeHttpUrl(trackingUrlInput)) {
      return 'Tracking URL must start with http:// or https://.';
    }
    return '';
  };

  const submitStageUpdate = async () => {
    if (!selectedOrder || savingLockRef.current) return;
    const validationErr = validateStageUpdate();
    if (validationErr) {
      setStageError(validationErr);
      setConfirmTerminal(false);
      return;
    }

    savingLockRef.current = true;
    setSavingStage(true);
    setStageError('');

    try {
      const updated = await apiRequest(`/admin/orders/${selectedOrder.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({
          stage: stageInput,
          location: locationInput.trim(),
          note: noteInput.trim(),
          courier: courierInput.trim() || null,
          trackingNumber: trackingNumberInput.trim() || null,
          trackingUrl: trackingUrlInput.trim() || null,
          estimatedDelivery: etaInput.trim() || null,
        }),
      });

      setOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
      setConfirmTerminal(false);
      showToast(`Order ${updated.orderNumber} updated to ${updated.status}`);
    } catch (err) {
      setStageError(err.message || 'Failed to update order stage.');
      setConfirmTerminal(false);
    } finally {
      savingLockRef.current = false;
      setSavingStage(false);
    }
  };

  const handleStageFormSubmit = (e) => {
    e.preventDefault();
    const validationErr = validateStageUpdate();
    if (validationErr) {
      setStageError(validationErr);
      return;
    }
    if (stageInput === 'Delivered' || stageInput === TERMINAL_STAGE) {
      setConfirmTerminal(true);
      return;
    }
    submitStageUpdate();
  };

  // Security Gate: Unauthenticated vs Non-Admin Access Denied
  if (!user) {
    return (
      <div className="container page-enter admin-denied-wrap">
        <ShieldAlert size={42} strokeWidth={1.3} className="admin-denied-icon" />
        <span className="eyebrow">Atelier Management</span>
        <h1 className="display-heading admin-denied-title">Admin Studio Access</h1>
        <p className="admin-denied-copy">
          Sign in with an Atelier Director account to manage catalog silhouettes and client dispatches.
        </p>
        <div className="admin-denied-actions">
          <button type="button" className="btn btn-dark" onClick={() => setAuthModalOpen(true)}>
            Sign In
          </button>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="container page-enter admin-denied-wrap" role="alert">
        <ShieldAlert size={42} strokeWidth={1.3} className="admin-denied-icon" />
        <span className="eyebrow">Access Restricted</span>
        <h1 className="display-heading admin-denied-title">Access Denied</h1>
        <p className="admin-denied-copy">
          Your current account ({user.email}) does not have Atelier Director privileges to view orders or catalog administration.
        </p>
        <div className="admin-denied-actions">
          <Link to="/shop" className="btn btn-dark">
            Return to Shop
          </Link>
          <button type="button" className="btn btn-outline-dark" onClick={logout}>
            Sign Out
          </button>
        </div>
      </div>
    );
  }

  // Stage counts & filtered orders
  const stageCounts = orders.reduce((acc, o) => {
    acc[o.status] = (acc[o.status] || 0) + 1;
    return acc;
  }, {});

  const query = orderSearch.trim().toLowerCase();
  const filteredOrders = orders.filter((o) => {
    if (stageFilter !== 'all' && o.status !== stageFilter) return false;
    if (!query) return true;
    return (
      String(o.orderNumber || '').toLowerCase().includes(query) ||
      String(o.customerName || '').toLowerCase().includes(query) ||
      String(o.customerEmail || '').toLowerCase().includes(query)
    );
  });

  const allowedNextStages = selectedOrder ? getAllowedNextStages(selectedOrder.status) : [];
  const isSelectedTerminal =
    selectedOrder?.status === 'Delivered' || selectedOrder?.status === TERMINAL_STAGE;
  const selectedShipAddr = selectedOrder?.shippingAddress || {};
  const selectedItems = Array.isArray(selectedOrder?.items) ? selectedOrder.items : [];

  return (
    <div className="page-enter">
      <div className="page-hero-band">
        <div className="container">
          <span className="eyebrow">Atelier Merchandising & Dispatch</span>
          <h1 className="display-heading admin-hero-title">VOGUEZA Admin Studio</h1>
          <p className="admin-hero-sub">
            Manage live catalog pieces and advance client orders through each atelier dispatch stage.
          </p>
        </div>
      </div>

      <div className="admin-tabs-bar">
        <div className="container">
          <div className="admin-tabs" role="tablist" aria-label="Admin Studio sections">
            <button
              ref={(el) => {
                tabRefs.current[0] = el;
              }}
              type="button"
              role="tab"
              id="admin-tab-catalog"
              aria-selected={activeTab === 'catalog'}
              aria-controls="admin-panel-catalog"
              tabIndex={activeTab === 'catalog' ? 0 : -1}
              className="admin-tab"
              onClick={() => setActiveTab('catalog')}
              onKeyDown={(e) => handleTabKeyDown(e, 0)}
            >
              Catalog ({products.length})
            </button>
            <button
              ref={(el) => {
                tabRefs.current[1] = el;
              }}
              type="button"
              role="tab"
              id="admin-tab-orders"
              aria-selected={activeTab === 'orders'}
              aria-controls="admin-panel-orders"
              tabIndex={activeTab === 'orders' ? 0 : -1}
              className="admin-tab"
              onClick={() => setActiveTab('orders')}
              onKeyDown={(e) => handleTabKeyDown(e, 1)}
            >
              Orders ({orders.length})
            </button>
            <span
              className={`admin-tab-indicator ${
                activeTab === 'orders' ? 'admin-tab-indicator--orders' : ''
              }`}
              aria-hidden="true"
            />
          </div>
        </div>
      </div>

      {activeTab === 'catalog' ? (
        <section
          id="admin-panel-catalog"
          role="tabpanel"
          aria-labelledby="admin-tab-catalog"
          className="container admin-grid"
        >
          <form onSubmit={handleCreate} className="summary-box">
            <h2 className="display-heading admin-form-title">Publish New Piece</h2>

            <div className="field-group">
              <label htmlFor="adm-brand">Brand</label>
              <input
                id="adm-brand"
                className="field-input"
                required
                value={form.brand}
                onChange={(e) => setForm({ ...form, brand: e.target.value })}
              />
            </div>

            <div className="field-group">
              <label htmlFor="adm-name">Product Name</label>
              <input
                id="adm-name"
                className="field-input"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g., Sculpted Cashmere Cape Coat"
              />
            </div>

            <div className="admin-form-row">
              <div className="field-group">
                <label htmlFor="adm-cat">Category</label>
                <select
                  id="adm-cat"
                  className="field-input"
                  value={form.categorySlug}
                  onChange={(e) => setForm({ ...form, categorySlug: e.target.value })}
                >
                  {categories.map((c) => (
                    <option key={c.slug} value={c.slug}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field-group">
                <label htmlFor="adm-col">Collection</label>
                <select
                  id="adm-col"
                  className="field-input"
                  value={form.collectionSlug}
                  onChange={(e) => setForm({ ...form, collectionSlug: e.target.value })}
                >
                  {collections.map((c) => (
                    <option key={c.slug} value={c.slug}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="admin-form-row">
              <div className="field-group">
                <label htmlFor="adm-price">Price ($)</label>
                <input
                  id="adm-price"
                  type="number"
                  className="field-input"
                  required
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                />
              </div>
              <div className="field-group">
                <label htmlFor="adm-orig">Original Price ($)</label>
                <input
                  id="adm-orig"
                  type="number"
                  className="field-input"
                  value={form.originalPrice}
                  onChange={(e) => setForm({ ...form, originalPrice: e.target.value })}
                />
              </div>
            </div>

            <div className="field-group">
              <label htmlFor="adm-img">Primary Image URL</label>
              <input
                id="adm-img"
                className="field-input"
                required
                value={form.image}
                onChange={(e) => setForm({ ...form, image: e.target.value })}
              />
            </div>

            <div className="field-group">
              <label htmlFor="adm-desc">Editorial Description</label>
              <textarea
                id="adm-desc"
                className="field-input"
                rows={3}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>

            <button type="submit" className="btn btn-dark admin-submit-btn">
              <Plus size={15} /> Publish to Live Homepage
            </button>
          </form>

          <div>
            <h2 className="display-heading admin-catalog-heading">
              Live Catalog ({products.length} Pieces)
            </h2>
            <div className="admin-catalog-list">
              {products.map((p) => (
                <div key={p.id} className="admin-catalog-row">
                  <div className="admin-catalog-item">
                    <img src={p.image} alt={p.name} className="admin-catalog-thumb" />
                    <div>
                      <div className="admin-catalog-meta">
                        {p.brand} · {p.categorySlug.toUpperCase()}
                      </div>
                      <div className="admin-catalog-name">{p.name}</div>
                      <div className="admin-catalog-price">${p.price}</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDelete(p.id, p.name)}
                    aria-label={`Delete ${p.name}`}
                    className="admin-delete-btn"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>
      ) : (
        <section
          id="admin-panel-orders"
          role="tabpanel"
          aria-labelledby="admin-tab-orders"
          className="container admin-orders-section"
        >
          <div className="account-section-head">
            <h2 className="display-heading account-section-title">
              Client Orders ({filteredOrders.length})
            </h2>
          </div>

          {/* Summary counts per stage */}
          <div className="admin-stage-summary" role="group" aria-label="Filter by stage counts">
            <button
              type="button"
              className={`admin-stage-pill ${stageFilter === 'all' ? 'active' : ''}`}
              onClick={() => setStageFilter('all')}
            >
              <span>All</span>
              <span className="admin-stage-count">{orders.length}</span>
            </button>
            {[...ORDER_STAGES, TERMINAL_STAGE].map((st) => (
              <button
                key={st}
                type="button"
                className={`admin-stage-pill ${stageFilter === st ? 'active' : ''}`}
                onClick={() => setStageFilter(st)}
              >
                <span>{st}</span>
                <span className="admin-stage-count">{stageCounts[st] || 0}</span>
              </button>
            ))}
          </div>

          {/* Search & Filter */}
          <div className="admin-orders-toolbar">
            <div className="admin-search-input">
              <label htmlFor="admin-order-search" className="sr-only">
                Search orders by order number, customer name, or email
              </label>
              <input
                id="admin-order-search"
                type="search"
                className="field-input"
                placeholder="Search order #, customer name, or email..."
                value={orderSearch}
                onChange={(e) => setOrderSearch(e.target.value)}
              />
            </div>

            <select
              aria-label="Filter orders by stage"
              className="field-input admin-stage-select"
              value={stageFilter}
              onChange={(e) => setStageFilter(e.target.value)}
            >
              <option value="all">All Stages</option>
              {[...ORDER_STAGES, TERMINAL_STAGE].map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          {ordersLoading ? (
            <div aria-busy="true">
              <div className="skeleton admin-orders-skeleton" />
              <div className="skeleton admin-orders-skeleton" />
              <div className="skeleton admin-orders-skeleton" />
            </div>
          ) : ordersError ? (
            <div className="account-error-card" role="alert">
              <h3 className="display-heading account-empty-title">Unable to load orders</h3>
              <p className="account-empty-copy">{ordersError}</p>
              <button
                type="button"
                className="btn btn-dark"
                onClick={() => setOrdersReloadTick((t) => t + 1)}
              >
                Retry
              </button>
            </div>
          ) : filteredOrders.length === 0 ? (
            <div className="account-empty-card">
              <Search size={30} strokeWidth={1.3} className="account-empty-icon" />
              <h3 className="display-heading account-empty-title">No orders matched</h3>
              <p className="account-empty-copy">
                Try clearing your search query or selecting All Stages.
              </p>
              {(orderSearch || stageFilter !== 'all') && (
                <button
                  type="button"
                  className="btn btn-outline-dark"
                  onClick={() => {
                    setOrderSearch('');
                    setStageFilter('all');
                  }}
                >
                  Reset Filters
                </button>
              )}
            </div>
          ) : (
            <>
              {/* Desktop Table */}
              <div className="admin-table-wrap">
                <table className="admin-orders-table">
                  <thead>
                    <tr>
                      <th scope="col">Order</th>
                      <th scope="col">Date</th>
                      <th scope="col">Customer</th>
                      <th scope="col">Items</th>
                      <th scope="col">Total</th>
                      <th scope="col">Stage</th>
                      <th scope="col">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredOrders.map((o) => {
                      const items = Array.isArray(o?.items) ? o.items : [];
                      const itemCount = items.reduce((s, it) => s + (Number(it?.quantity) || 1), 0);
                      const badgeMod =
                        o.status === 'Delivered'
                          ? 'order-stage-badge--delivered'
                          : o.status === TERMINAL_STAGE
                          ? 'order-stage-badge--cancelled'
                          : '';
                      return (
                        <tr key={o.id} className="admin-order-row">
                          <td>
                            <button
                              type="button"
                              className="admin-order-num-btn"
                              onClick={(e) => openOrderDrawer(o.id, e.currentTarget)}
                            >
                              {o.orderNumber}
                            </button>
                          </td>
                          <td>{formatDate(o.createdAt)}</td>
                          <td>
                            <div>{o.customerName}</div>
                            <div className="admin-customer-email">{o.customerEmail}</div>
                          </td>
                          <td>{itemCount}</td>
                          <td>
                            <strong>${Number(o.total || 0).toLocaleString()}</strong>
                          </td>
                          <td>
                            <span className={`order-stage-badge ${badgeMod}`}>{o.status}</span>
                          </td>
                          <td>
                            <button
                              type="button"
                              className="btn btn-outline-dark"
                              onClick={(e) => openOrderDrawer(o.id, e.currentTarget)}
                            >
                              Manage
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile Cards (<= 768px / 390px) */}
              <div className="admin-orders-cards">
                {filteredOrders.map((o) => {
                  const items = Array.isArray(o?.items) ? o.items : [];
                  const itemCount = items.reduce((s, it) => s + (Number(it?.quantity) || 1), 0);
                  const badgeMod =
                    o.status === 'Delivered'
                      ? 'order-stage-badge--delivered'
                      : o.status === TERMINAL_STAGE
                      ? 'order-stage-badge--cancelled'
                      : '';
                  return (
                    <button
                      key={o.id}
                      type="button"
                      className="admin-mobile-order-card"
                      onClick={(e) => openOrderDrawer(o.id, e.currentTarget)}
                    >
                      <div className="admin-mobile-card-top">
                        <strong className="order-number">{o.orderNumber}</strong>
                        <span className={`order-stage-badge ${badgeMod}`}>{o.status}</span>
                      </div>
                      <div className="admin-mobile-card-customer">
                        {o.customerName} · {o.customerEmail}
                      </div>
                      <div className="admin-mobile-card-bottom">
                        <span className="order-date">
                          {formatDate(o.createdAt)} · {itemCount} item{itemCount === 1 ? '' : 's'}
                        </span>
                        <strong>${Number(o.total || 0).toLocaleString()}</strong>
                      </div>
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </section>
      )}

      {/* Order Detail & Stage Update Drawer */}
      {selectedOrder && (
        <>
          <div className="overlay-backdrop" onClick={closeDrawer} />
          <aside
            ref={drawerRef}
            className="admin-drawer"
            role="dialog"
            aria-modal="true"
            aria-label={`Order ${selectedOrder.orderNumber} management`}
          >
            <div className="drawer-header">
              <div>
                <span className="eyebrow">Dispatch Management</span>
                <h2 className="drawer-title">{selectedOrder.orderNumber}</h2>
              </div>
              <button
                type="button"
                className="icon-btn"
                aria-label="Close order drawer"
                onClick={closeDrawer}
              >
                <X size={21} />
              </button>
            </div>

            <div className="admin-drawer-body">
              {/* Client & Shipping Details (plain text only) */}
              <div className="admin-detail-block">
                <div className="admin-detail-heading">Client & Destination</div>
                <div className="admin-detail-grid">
                  <div>
                    <span className="admin-detail-label">Client</span>
                    <strong>{selectedOrder.customerName}</strong>
                    <div className="admin-customer-email">{selectedOrder.customerEmail}</div>
                  </div>
                  <div>
                    <span className="admin-detail-label">Shipping Address</span>
                    <div>{selectedShipAddr.address || '—'}</div>
                    <div>
                      {[selectedShipAddr.city, selectedShipAddr.postalCode, selectedShipAddr.country]
                        .filter(Boolean)
                        .join(', ') || '—'}
                    </div>
                  </div>
                  <div>
                    <span className="admin-detail-label">Placed</span>
                    <span>{formatDate(selectedOrder.createdAt)}</span>
                  </div>
                  <div>
                    <span className="admin-detail-label">Total & Coupon</span>
                    <strong>${Number(selectedOrder.total || 0).toLocaleString()}</strong>
                    {selectedOrder.couponCode && (
                      <div className="admin-customer-email">
                        Coupon: {selectedOrder.couponCode} (-${selectedOrder.discount || 0})
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Ordered Items */}
              <div className="admin-detail-block">
                <div className="admin-detail-heading">Ordered Pieces ({selectedItems.length})</div>
                <div className="admin-detail-items">
                  {selectedItems.map((it, idx) => (
                    <div key={idx} className="admin-detail-item">
                      <span>
                        {it?.product?.name || 'VOGUEZA Piece'} ({it?.size || '—'})
                      </span>
                      <strong>Qty: {it?.quantity || 1}</strong>
                    </div>
                  ))}
                </div>
              </div>

              {/* Reused Timeline Component */}
              <div className="admin-detail-block">
                <div className="admin-detail-heading">Tracking History</div>
                <OrderTimeline order={selectedOrder} verticalOnly />
              </div>

              {/* Update Stage Form */}
              <div className="admin-detail-block">
                <div className="admin-detail-heading">Update Dispatch Stage</div>

                {isSelectedTerminal ? (
                  <div className="admin-terminal-notice" role="status">
                    This order is marked <strong>{selectedOrder.status}</strong> and is read-only.
                  </div>
                ) : (
                  <form className="admin-update-form" onSubmit={handleStageFormSubmit} noValidate>
                    {stageError && (
                      <div className="profile-feedback profile-feedback--error" role="alert">
                        {stageError}
                      </div>
                    )}

                    <div className="field-group">
                      <label htmlFor="upd-stage">Next Stage</label>
                      <select
                        id="upd-stage"
                        className="field-input"
                        value={stageInput}
                        onChange={(e) => {
                          setStageInput(e.target.value);
                          setStageError('');
                        }}
                      >
                        {allowedNextStages.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="field-group">
                      <label htmlFor="upd-location">
                        Location {LOCATION_REQUIRED_STAGES.has(stageInput) ? '(Required)' : '(Optional)'}
                      </label>
                      <input
                        id="upd-location"
                        type="text"
                        className="field-input"
                        required={LOCATION_REQUIRED_STAGES.has(stageInput)}
                        value={locationInput}
                        onChange={(e) => setLocationInput(e.target.value)}
                        placeholder="e.g., Milan Atelier or Hyderabad Hub"
                      />
                    </div>

                    <div className="field-group">
                      <label htmlFor="upd-note">Note (Optional)</label>
                      <textarea
                        id="upd-note"
                        className="field-input"
                        rows={2}
                        value={noteInput}
                        onChange={(e) => setNoteInput(e.target.value)}
                        placeholder="e.g., Dispatched via priority air courier."
                      />
                    </div>

                    <div className="admin-form-row">
                      <div className="field-group">
                        <label htmlFor="upd-courier">Courier (Optional)</label>
                        <input
                          id="upd-courier"
                          type="text"
                          className="field-input"
                          value={courierInput}
                          onChange={(e) => setCourierInput(e.target.value)}
                          placeholder="DHL Express"
                        />
                      </div>
                      <div className="field-group">
                        <label htmlFor="upd-track-num">Tracking Number</label>
                        <input
                          id="upd-track-num"
                          type="text"
                          className="field-input"
                          value={trackingNumberInput}
                          onChange={(e) => setTrackingNumberInput(e.target.value)}
                          placeholder="DHL-992817"
                        />
                      </div>
                    </div>

                    <div className="admin-form-row">
                      <div className="field-group">
                        <label htmlFor="upd-track-url">Tracking URL (http/https)</label>
                        <input
                          id="upd-track-url"
                          type="url"
                          className="field-input"
                          value={trackingUrlInput}
                          onChange={(e) => setTrackingUrlInput(e.target.value)}
                          placeholder="https://www.dhl.com/..."
                        />
                      </div>
                      <div className="field-group">
                        <label htmlFor="upd-eta">Estimated Delivery</label>
                        <input
                          id="upd-eta"
                          type="date"
                          className="field-input"
                          value={etaInput}
                          onChange={(e) => setEtaInput(e.target.value)}
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      className="btn btn-dark admin-update-btn"
                      disabled={savingStage}
                    >
                      {savingStage ? (
                        <span className="quick-add-content">
                          <span className="btn-spinner" aria-hidden="true" />
                          Updating Stage...
                        </span>
                      ) : (
                        `Update to ${stageInput}`
                      )}
                    </button>
                  </form>
                )}
              </div>
            </div>
          </aside>

          {/* In-app Confirmation Modal for Terminal Stages */}
          {confirmTerminal && (
            <>
              <div
                className="overlay-backdrop admin-confirm-backdrop"
                onClick={() => setConfirmTerminal(false)}
              />
              <div
                ref={confirmModalRef}
                className="admin-confirm-modal"
                role="dialog"
                aria-modal="true"
                aria-label="Confirm terminal order stage"
              >
                <span className="eyebrow">Terminal Action</span>
                <h3 className="display-heading admin-confirm-title">
                  Mark order as {stageInput}?
                </h3>
                <p className="admin-confirm-copy">
                  Marking {selectedOrder.orderNumber} as <strong>{stageInput}</strong> is final and makes the order read-only.
                </p>
                <div className="admin-confirm-actions">
                  <button
                    type="button"
                    className="btn btn-outline-dark"
                    onClick={() => setConfirmTerminal(false)}
                    disabled={savingStage}
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    className="btn btn-dark"
                    onClick={submitStageUpdate}
                    disabled={savingStage}
                  >
                    {savingStage ? 'Saving...' : `Confirm ${stageInput}`}
                  </button>
                </div>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
