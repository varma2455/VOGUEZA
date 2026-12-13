import React, { useState } from 'react';
import { X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import './Drawers.css';

export default function AuthModal() {
  const { authModalOpen, setAuthModalOpen, login, register } = useStore();
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (!authModalOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (mode === 'login') {
        await login(email, password);
      } else {
        await register(name, email, password);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const quickDemoLogin = async (demoEmail, demoPassword) => {
    setError('');
    setLoading(true);
    try {
      await login(demoEmail, demoPassword);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div className="overlay-backdrop" onClick={() => setAuthModalOpen(false)} />
      <div className="auth-modal" role="dialog" aria-modal="true" aria-label="Account Access">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <span className="eyebrow">VOGUEZA Private Client</span>
            <h2 className="display-heading" style={{ fontSize: '2rem', marginTop: '0.25rem' }}>
              {mode === 'login' ? 'Welcome Back' : 'Create Identity'}
            </h2>
          </div>
          <button type="button" onClick={() => setAuthModalOpen(false)} aria-label="Close modal">
            <X size={20} />
          </button>
        </div>

        <div className="auth-tabs">
          <button
            type="button"
            className={`auth-tab ${mode === 'login' ? 'active' : ''}`}
            onClick={() => {
              setMode('login');
              setError('');
            }}
          >
            Sign In
          </button>
          <button
            type="button"
            className={`auth-tab ${mode === 'register' ? 'active' : ''}`}
            onClick={() => {
              setMode('register');
              setError('');
            }}
          >
            Register
          </button>
        </div>

        {error && (
          <div
            style={{
              padding: '0.75rem',
              background: '#FCECEB',
              color: 'var(--accent-crimson)',
              fontSize: '0.8rem',
              marginBottom: '1rem',
            }}
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {mode === 'register' && (
            <div className="field-group">
              <label htmlFor="auth-name">Full Name</label>
              <input
                id="auth-name"
                type="text"
                className="field-input"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Claire Laurent"
              />
            </div>
          )}

          <div className="field-group">
            <label htmlFor="auth-email">Email Address</label>
            <input
              id="auth-email"
              type="email"
              className="field-input"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="claire@vogueza.com"
            />
          </div>

          <div className="field-group">
            <label htmlFor="auth-pass">Password</label>
            <input
              id="auth-pass"
              type="password"
              className="field-input"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
            />
          </div>

          <button type="submit" className="btn btn-dark" style={{ width: '100%', marginTop: '0.5rem' }} disabled={loading}>
            {loading ? 'Authenticating...' : mode === 'login' ? 'Enter Atelier' : 'Create Account'}
          </button>
        </form>

        <div style={{ marginTop: '1.4rem', paddingTop: '1.1rem', borderTop: '1px solid var(--border-hairline)' }}>
          <div className="eyebrow" style={{ marginBottom: '0.6rem' }}>Quick Access Demo Profiles</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.6rem' }}>
            <button
              type="button"
              className="btn btn-outline-dark"
              style={{ padding: '0.6rem 0.5rem', fontSize: '0.65rem' }}
              onClick={() => quickDemoLogin('claire@vogueza.com', 'Vogueza2026!')}
            >
              Client Demo
            </button>
            <button
              type="button"
              className="btn btn-outline-dark"
              style={{ padding: '0.6rem 0.5rem', fontSize: '0.65rem' }}
              onClick={() => quickDemoLogin('admin@vogueza.com', 'AtelierAdmin2026!')}
            >
              Admin Studio
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
