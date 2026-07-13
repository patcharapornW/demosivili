import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate, useLocation, Outlet } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { profileApi, authApi } from './api';
import type { UserProfile } from './types';

// Import pages — Customer
import { LoginPage } from './pages/LoginPage';
import { ProductSearchPage } from './pages/customer/ProductSearchPage';
import { ProductDetailPage } from './pages/customer/ProductDetailPage';
import { CartPage } from './pages/customer/CartPage';
import { CheckoutPage } from './pages/customer/CheckoutPage';
import { ProfilePage } from './pages/ProfilePage';
import { OrderHistoryPage } from './pages/customer/OrderHistoryPage';
import { OrderDetailPage } from './pages/customer/OrderDetailPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { AdminProductsPage } from './pages/AdminProductsPage';
import { AdminOrdersPage } from './pages/AdminOrdersPage';
import { AdminCouponsPage } from './pages/AdminCouponsPage';
import { AdminCampaignsPage } from './pages/AdminCampaignsPage';
import { AdminReportsPage } from './pages/AdminReportsPage';
import { AdminShopBuilderPage } from './pages/AdminShopBuilderPage';

// ─── Toast Container ─────────────────────────────────────────────────────────
const ToastContainer: React.FC = () => {
  const { toasts, removeToast } = useApp();
  return (
    <div className="toast-container">
      {toasts.map((t) => (
        <div key={t.id} className={`toast toast--${t.type}`}>
          <span>
            {t.type === 'success' && '✓ '}
            {t.type === 'error' && '✕ '}
            {t.type === 'warning' && '⚠ '}
            {t.type === 'info' && 'ℹ '}
            {t.message}
          </span>
          <button className="toast__close" onClick={() => removeToast(t.id)}>×</button>
        </div>
      ))}
    </div>
  );
};

// ─── App Shell ───────────────────────────────────────────────────────────────
const AppShell: React.FC<{
  user: UserProfile | null;
  loading: boolean;
  onLogout: () => void;
}> = ({ user, loading, onLogout }) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { t, language, setLanguage, currency, setCurrency } = useApp();
  const navigate = useNavigate();
  const location = useLocation();

  if (loading) {
    return (
      <div className="page-loading">
        <div className="spinner" />
        <p>กำลังโหลด...</p>
      </div>
    );
  }

  const isAuth = !!user;
  const isAdmin = user?.role === 'ADMIN';

  // If not authenticated and not on login page, redirect to login
  if (!isAuth && location.pathname !== '/login') {
    return <Navigate to="/login" replace />;
  }

  const navItems = isAdmin
    ? [
        { key: '/admin', icon: '📊', label: t('admin.dashboard') },
        { key: '/admin/products', icon: '📦', label: t('admin.products') },
        { key: '/admin/orders', icon: '📋', label: t('admin.orders') },
        { key: '/admin/coupons', icon: '🏷️', label: t('admin.coupons') },
        { key: '/admin/campaigns', icon: '⚡', label: t('admin.campaigns') },
        { key: '/admin/shop-builder', icon: '🎨', label: 'ตกแต่งร้านค้า' },
        { key: '/admin/reports', icon: '📈', label: t('admin.reports') },
      ]
    : [
        { key: '/products', icon: '🛍️', label: t('nav.catalog') },
        { key: '/cart', icon: '🛒', label: t('nav.cart') },
        { key: '/orders', icon: '📦', label: t('nav.orders') },
        { key: '/profile', icon: '👤', label: t('nav.profile') },
      ];

  const handleNavClick = (path: string) => {
    navigate(path);
    setSidebarOpen(false);
  };

  const initials = user ? `${user.firstName?.[0] || user.email[0]}`.toUpperCase() : '';

  // If on login page and unauthenticated, render only login
  if (location.pathname === '/login') {
    if (isAuth) {
      return <Navigate to={isAdmin ? '/admin' : '/products'} replace />;
    }
    return (
      <>
        <Outlet />
        <ToastContainer />
      </>
    );
  }

  return (
    <div className="app-container">
      <header className="app-header">
        <div className="flex items-center gap-4">
          <button
            className="btn btn--ghost btn--icon-only mobile-menu-btn"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            aria-label="Toggle menu"
          >
            ☰
          </button>
          <div className="app-header__brand" onClick={() => navigate(isAdmin ? '/admin' : '/products')} style={{ cursor: 'pointer' }}>
            <div className="app-header__logo">
              <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path d="M12 2L3 7l9 5 9-5-9-5zM3 17l9 5 9-5M3 12l9 5 9-5" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
              </svg>
            </div>
            <span className="app-header__title">Sivili</span>
          </div>
        </div>

        <div className="app-header__actions">
          <div className="lang-currency-switcher">
            <select value={language} onChange={(e) => setLanguage(e.target.value as 'th' | 'en')} aria-label="Language">
              <option value="th">🇹🇭 TH</option>
              <option value="en">🇺🇸 EN</option>
            </select>
            <select value={currency} onChange={(e) => setCurrency(e.target.value as 'THB' | 'USD')} aria-label="Currency">
              <option value="THB">฿ THB</option>
              <option value="USD">$ USD</option>
            </select>
          </div>
          <div className="header-user-info">
            <div className="header-avatar">{initials}</div>
            <span className="truncate" style={{ maxWidth: '160px' }}>
              {user?.firstName || user?.email}
            </span>
          </div>
          <button className="btn btn--secondary btn--sm" onClick={onLogout}>
            {t('nav.logout')}
          </button>
        </div>
      </header>

      <div className="main-layout">
        <>
          {sidebarOpen && (
            <div
              style={{ position: 'fixed', inset: 0, zIndex: 199, background: 'oklch(0% 0 0 / 0.4)' }}
              onClick={() => setSidebarOpen(false)}
            />
          )}
          <aside className={`sidebar${sidebarOpen ? ' mobile-open' : ''}`}>
            {isAdmin && <div className="sidebar__section-label">Admin Panel</div>}
            {navItems.map((item) => (
              <button
                key={item.key}
                className={`sidebar__item${location.pathname.startsWith(item.key) && item.key !== '/admin' || (location.pathname === '/admin' && item.key === '/admin') ? ' active' : ''}`}
                onClick={() => handleNavClick(item.key)}
              >
                <span className="sidebar__icon">{item.icon}</span>
                {item.label}
              </button>
            ))}
            {isAdmin && (
              <>
                <div className="divider" />
                <button
                  className={`sidebar__item${location.pathname.startsWith('/products') ? ' active' : ''}`}
                  onClick={() => handleNavClick('/products')}
                >
                  <span className="sidebar__icon">🛍️</span>
                  ดูหน้าร้านค้า
                </button>
              </>
            )}
          </aside>
        </>

        <main className="content-area">
          <ErrorBoundary>
            <Outlet />
          </ErrorBoundary>
        </main>
      </div>

      <ToastContainer />
    </div>
  );
};

// ─── App Component ────────────────────────────────────────────────────────────
const App: React.FC = () => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    checkAuth();
    const handleLogoutEvent = () => {
      setUser(null);
      localStorage.removeItem('accessToken');
    };
    window.addEventListener('auth-logout', handleLogoutEvent);
    return () => window.removeEventListener('auth-logout', handleLogoutEvent);
  }, []);

  const checkAuth = async () => {
    const token = localStorage.getItem('accessToken');
    if (!token) { setUser(null); setLoading(false); return; }
    setLoading(true);
    try {
      const res = await profileApi.get();
      if (res.success && res.data) {
        setUser(res.data);
      } else {
        localStorage.removeItem('accessToken'); setUser(null);
      }
    } catch {
      localStorage.removeItem('accessToken'); setUser(null);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    try { await authApi.logout(); } catch { /* ignore */ }
    finally { localStorage.removeItem('accessToken'); setUser(null); }
  };

  const isAdmin = user?.role === 'ADMIN';

  return (
    <AppProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<AppShell user={user} loading={loading} onLogout={handleLogout} />}>
            <Route index element={<Navigate to={!!user ? (isAdmin ? '/admin' : '/products') : '/login'} replace />} />
            
            {/* Auth Route */}
            <Route path="login" element={<LoginPage />} />

            {/* Customer Routes */}
            <Route path="products" element={<ProductSearchPage />} />
            <Route path="product/:id" element={<ProductDetailPage />} />
            <Route path="cart" element={<CartPage />} />
            <Route path="checkout" element={<CheckoutPage />} />
            <Route path="orders" element={<OrderHistoryPage />} />
            <Route path="order/:id" element={<OrderDetailPage />} />
            <Route path="profile" element={<ProfilePage />} />

            {/* Admin Routes */}
            <Route path="admin">
              <Route index element={isAdmin ? <AdminDashboardPage /> : <Navigate to="/products" />} />
              <Route path="products" element={isAdmin ? <AdminProductsPage /> : <Navigate to="/products" />} />
              <Route path="orders" element={isAdmin ? <AdminOrdersPage /> : <Navigate to="/products" />} />
              <Route path="coupons" element={isAdmin ? <AdminCouponsPage /> : <Navigate to="/products" />} />
              <Route path="campaigns" element={isAdmin ? <AdminCampaignsPage /> : <Navigate to="/products" />} />
              <Route path="shop-builder" element={isAdmin ? <AdminShopBuilderPage /> : <Navigate to="/products" />} />
              <Route path="reports" element={isAdmin ? <AdminReportsPage /> : <Navigate to="/products" />} />
            </Route>
            
            {/* 404 */}
            <Route path="*" element={<div><h1>404 - Not Found</h1></div>} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AppProvider>
  );
};

export default App;
