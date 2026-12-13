import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Shield } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { useStore } from '../context/StoreContext';
import './Pages.css';

export default function Account() {
  const { user, setAuthModalOpen, logout } = useStore();
  const [orders, setOrders] = useState([]);

  useEffect(() => {
    apiRequest('/orders')
      .then(setOrders)
      .catch(() => setOrders([]));
  }, [user]);

  return (
    <div className="page-enter">
      <div className="page-hero-band">
        <div className="container" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <span className="eyebrow">VOGUEZA Client Identity</span>
            <h1 className="display-heading" style={{ fontSize: 'clamp(2.4rem, 4.5vw, 3.6rem)', marginTop: '0.4rem' }}>
              {user ? user.name.toUpperCase() : 'PRIVATE CLIENT'}
            </h1>
            {user && <p style={{ color: 'var(--ink-muted)', marginTop: '0.35rem' }}>{user.email} · Role: {user.role}</p>}
          </div>
          <div style={{ display: 'flex', gap: '0.75rem' }}>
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

      <div className="container" style={{ padding: '4rem var(--gutter) 6rem' }}>
        <h2 className="display-heading" style={{ fontSize: '2rem', marginBottom: '1.5rem' }}>
          Order Archive ({orders.length})
        </h2>

        {orders.length === 0 ? (
          <div style={{ padding: '3.5rem', border: '1px solid var(--border-hairline)', textAlign: 'center' }}>
            <p style={{ color: 'var(--ink-muted)', marginBottom: '1.25rem' }}>
              No orders recorded in this session yet.
            </p>
            <Link to="/shop" className="btn btn-dark">
              Explore Silhouettes
            </Link>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            {orders.map((order) => (
              <div key={order.id} style={{ border: '1px solid var(--border-hairline)', padding: '1.5rem', background: 'var(--bg-pure)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem', paddingBottom: '0.9rem', borderBottom: '1px solid var(--border-hairline)' }}>
                  <div>
                    <strong style={{ letterSpacing: '0.12em' }}>{order.orderNumber}</strong>
                    <span style={{ marginLeft: '1rem', fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
                      {new Date(order.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                    <span className="product-badge">{order.status}</span>
                    <strong>${order.total.toLocaleString()}</strong>
                  </div>
                </div>
                <div style={{ marginTop: '0.9rem', display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                  {order.items.map((it, idx) => (
                    <div key={idx} style={{ fontSize: '0.84rem', color: 'var(--ink-secondary)' }}>
                      {it.product?.name} ({it.size}) × {it.quantity}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
