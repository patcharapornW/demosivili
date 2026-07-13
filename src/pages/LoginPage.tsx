import React, { useState, useEffect, useRef } from 'react';
import {
  authApi,
  productsApi,
  cartApi,
  ordersApi,
  addressesApi,
  profileApi,
  adminProductsApi,
  adminCategoriesApi,
  adminCouponsApi,
  adminOrdersApi,
  adminCampaignsApi,
  categoriesApi,
} from '../api';
import type {
  Product,
  ProductVariant,
  CartResponse,
  AddressCore,
  UserProfile,
  OrderCompactData,
  OrderDetailData,
  AdminCategory,
  AdminCoupon,
  AdminCampaign,
} from '../types';
import { useApp } from '../context/AppContext';
import ShopBuilder from '../components/ShopBuilder';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';

// Simple Spinner (originally in AppContext or elsewhere, let's just create a dummy one or import if it exists)
const Spinner = () => <div className="spinner">Loading...</div>;


export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const params = useParams();
  const [searchParams] = useSearchParams();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { t } = useApp();

  useEffect(() => {
    const initGoogle = () => {
      if ((window as any).google?.accounts?.id) {
        (window as any).google.accounts.id.initialize({
          client_id: import.meta.env.VITE_GOOGLE_CLIENT_ID,
          callback: async (response: any) => {
            setLoading(true); setError('');
            try {
              const res = await authApi.loginGoogle(response.credential);
              if (res.success && res.data) {
                localStorage.setItem('accessToken', res.data.accessToken);
                window.location.href = res.data.user.role === 'ADMIN' ? '/admin' : '/products';
              }
            } catch (err: any) { setError(err.message || 'Login failed'); }
            finally { setLoading(false); }
          },
        });
        (window as any).google.accounts.id.renderButton(
          document.getElementById('googleSignInBtn'),
          { theme: 'outline', size: 'large', width: '320' }
        );
      }
    };
    initGoogle();
    let checks = 0;
    const interval = setInterval(() => {
      checks++;
      if ((window as any).google?.accounts?.id) { initGoogle(); clearInterval(interval); }
      else if (checks > 20) clearInterval(interval);
    }, 100);
    return () => clearInterval(interval);
  }, [navigate]);

  const loginMock = async (role: 'CUSTOMER' | 'ADMIN') => {
    setLoading(true); setError('');
    try {
      const res = await authApi.loginDemo(role);
      if (res.success && res.data) {
        localStorage.setItem('accessToken', res.data.accessToken);
        window.location.href = res.data.user.role === 'ADMIN' ? '/admin' : '/products';
      }
    } catch (err: any) {
      setError(err.message || 'Demo Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-card__logo">
          <div className="login-card__logo-mark">🛍️</div>
          <span className="login-card__logo-text">Sivili</span>
        </div>

        <h1 className="login-card__title">{t('login.title')}</h1>
        <p className="login-card__subtitle">{t('login.subtitle')}</p>

        {error && <div className="alert alert--error">{error}</div>}

        {/* Google Sign-In */}
        <div className="google-btn-wrapper" id="googleSignInBtn" />

        <div className="login-divider">
          <span>{t('login.demo')}</span>
        </div>

        <div className="login-demo-grid">
          <button className="login-demo-btn" onClick={() => loginMock('CUSTOMER')} disabled={loading}>
            <div className="login-demo-btn__icon">🛍️</div>
            <div className="login-demo-btn__label">Demo</div>
            <div className="login-demo-btn__role">{t('login.customer')}</div>
          </button>
          <button className="login-demo-btn" onClick={() => loginMock('ADMIN')} disabled={loading}>
            <div className="login-demo-btn__icon">⚙️</div>
            <div className="login-demo-btn__label">Demo</div>
            <div className="login-demo-btn__role">{t('login.admin')}</div>
          </button>
        </div>

        {loading && (
          <div style={{ textAlign: 'center', marginTop: '1rem', color: 'oklch(85% 0.02 270)' }}>
            <div className="spinner" style={{ margin: '0 auto', borderTopColor: 'var(--clr-primary-400)' }} />
          </div>
        )}
      </div>
    </div>
  );
};
