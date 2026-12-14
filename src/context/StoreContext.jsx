import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { apiRequest, getStoredToken, setStoredToken } from '../lib/api';

const StoreContext = createContext(null);

function normalizeCart(d) {
  return {
    items: Array.isArray(d?.items) ? d.items : [],
    subtotal: Number(d?.subtotal) || 0,
    count: Number(d?.count) || 0,
  };
}

export function StoreProvider({ children }) {
  const [user, setUser] = useState(null);
  const [categories, setCategories] = useState([]);
  const [collections, setCollections] = useState([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState('');
  const [cart, setCartState] = useState(() => normalizeCart(null));

  const setCart = useCallback((next) => {
    setCartState((prev) => {
      const value = typeof next === 'function' ? next(prev) : next;
      return normalizeCart(value);
    });
  }, []);
  const [wishlist, setWishlist] = useState([]);
  const [recentlyViewed, setRecentlyViewed] = useState([]);
  const [bagOpen, setBagOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [toasts, setToasts] = useState([]);
  const [catalogVersion, setCatalogVersion] = useState(0);

  const showToast = useCallback((message) => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  const syncUserState = useCallback(async () => {
    try {
      const [cartData, wishlistData, recentData] = await Promise.all([
        apiRequest('/cart'),
        apiRequest('/wishlist'),
        apiRequest('/products/recently-viewed'),
      ]);
      setCart(cartData);
      setWishlist(wishlistData);
      setRecentlyViewed(recentData);
    } catch (err) {
      console.error('Sync state error:', err);
    }
  }, []);

  const loadBootstrap = useCallback(async () => {
    setCatalogLoading(true);
    setCatalogError('');
    try {
      const [cats, cols] = await Promise.all([
        apiRequest('/categories'),
        apiRequest('/collections'),
      ]);
      setCategories(Array.isArray(cats) ? cats : []);
      setCollections(Array.isArray(cols) ? cols : []);

      if (getStoredToken()) {
        try {
          const { user: me } = await apiRequest('/auth/me');
          setUser(me);
        } catch {
          setStoredToken('');
          setUser(null);
        }
      }
      await syncUserState();
    } catch (err) {
      console.error('Bootstrap error:', err);
      setCatalogError(err.message || 'Unable to reach VOGUEZA Atelier API.');
    } finally {
      setCatalogLoading(false);
    }
  }, [syncUserState]);

  useEffect(() => {
    loadBootstrap();
  }, [loadBootstrap]);

  const isWishlisted = useCallback(
    (productId) => wishlist.some((p) => p.id === productId),
    [wishlist]
  );

  const toggleWishlist = useCallback(
    async (product) => {
      try {
        const res = await apiRequest('/wishlist/toggle', {
          method: 'POST',
          body: JSON.stringify({ productId: product.id }),
        });
        setWishlist(res.items);
        showToast(
          res.wishlisted
            ? `Saved "${product.name}" to Wishlist`
            : `Removed "${product.name}" from Wishlist`
        );
      } catch (err) {
        showToast(err.message);
      }
    },
    [showToast]
  );

  const addToCart = useCallback(
    async (product, size, quantity = 1, openDrawer = true) => {
      try {
        const chosenSize = size || product.sizes?.[0] || 'M';
        const data = await apiRequest('/cart', {
          method: 'POST',
          body: JSON.stringify({ productId: product.id, size: chosenSize, quantity }),
        });
        setCart(data);
        showToast(`Added ${product.name} (${chosenSize}) to Bag`);
        if (openDrawer) setBagOpen(true);
      } catch (err) {
        showToast(err.message);
      }
    },
    [showToast]
  );

  const updateCartQty = useCallback(async (itemId, quantity) => {
    try {
      const data = await apiRequest(`/cart/${itemId}`, {
        method: 'PATCH',
        body: JSON.stringify({ quantity }),
      });
      setCart(data);
    } catch (err) {
      showToast(err.message);
    }
  }, [showToast]);

  const removeCartItem = useCallback(async (itemId) => {
    try {
      const data = await apiRequest(`/cart/${itemId}`, { method: 'DELETE' });
      setCart(data);
      showToast('Item removed from bag');
    } catch (err) {
      showToast(err.message);
    }
  }, [showToast]);

  const recordView = useCallback(async (productId) => {
    try {
      await apiRequest(`/products/${productId}/view`, { method: 'POST' });
      const recent = await apiRequest('/products/recently-viewed');
      setRecentlyViewed(recent);
    } catch {
      // silent
    }
  }, []);

  const login = useCallback(
    async (email, password) => {
      const res = await apiRequest('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      setStoredToken(res.token);
      setUser(res.user);
      setAuthModalOpen(false);
      await syncUserState();
      showToast(`Welcome back, ${res.user.name}`);
      return res.user;
    },
    [syncUserState, showToast]
  );

  const register = useCallback(
    async (name, email, password) => {
      const res = await apiRequest('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ name, email, password }),
      });
      setStoredToken(res.token);
      setUser(res.user);
      setAuthModalOpen(false);
      await syncUserState();
      showToast(`Welcome to VOGUEZA, ${res.user.name}`);
      return res.user;
    },
    [syncUserState, showToast]
  );

  const logout = useCallback(async () => {
    setStoredToken('');
    setUser(null);
    await syncUserState();
    showToast('Signed out of VOGUEZA Atelier');
  }, [syncUserState, showToast]);

  const updateProfile = useCallback(
    async ({ name, shippingAddress }) => {
      const res = await apiRequest('/auth/me', {
        method: 'PATCH',
        body: JSON.stringify({ name, shippingAddress }),
      });
      if (res.token) setStoredToken(res.token);
      if (res.user) setUser(res.user);
      showToast('Profile saved');
      return res.user;
    },
    [showToast]
  );

  const bumpCatalogVersion = useCallback(() => {
    setCatalogVersion((v) => v + 1);
    loadBootstrap();
  }, [loadBootstrap]);

  return (
    <StoreContext.Provider
      value={{
        user,
        categories,
        collections,
        catalogLoading,
        catalogError,
        retryBootstrap: loadBootstrap,
        cart,
        setCart,
        wishlist,
        recentlyViewed,
        bagOpen,
        setBagOpen,
        authModalOpen,
        setAuthModalOpen,
        searchOpen,
        setSearchOpen,
        isWishlisted,
        toggleWishlist,
        addToCart,
        updateCartQty,
        removeCartItem,
        recordView,
        login,
        register,
        logout,
        updateProfile,
        showToast,
        syncUserState,
        catalogVersion,
        bumpCatalogVersion,
      }}
    >
      {children}
      <div className="toast-container" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className="toast-item">
            <span>{t.message}</span>
          </div>
        ))}
      </div>
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
