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
import { OrderStatusBadge, ProductStatusBadge } from '../components/Badges';
import ShopBuilder from '../components/ShopBuilder';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';

// Simple Spinner (originally in AppContext or elsewhere, let's just create a dummy one or import if it exists)
const Spinner = () => <div className="spinner">Loading...</div>;


export const OrderHistoryPage: React.FC = () => {
  const navigate = useNavigate();
  const params = useParams();
  const [searchParams] = useSearchParams();
  const [orders, setOrders] = useState<OrderCompactData[]>([]);
  const [loading, setLoading] = useState(true);
  const { t, formatPrice } = useApp();

  useEffect(() => { fetchOrders(); }, []);

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const res = await ordersApi.list();
      if (res.success) setOrders(res.data);
    } catch { /* ignore */ }
    finally { setLoading(false); }
  };

  if (loading) return <Spinner />;

  return (
    <div>
      <div className="page-header"><h1>{t('orders.title')}</h1></div>
      {orders.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state__icon">📦</div>
          <div className="empty-state__title">ยังไม่มีคำสั่งซื้อ</div>
          <button className="btn btn--primary" onClick={() => navigate('/products')}>เริ่มช้อปปิ้ง</button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
          {orders.map(order => (
            <div key={order.id} className="card card--interactive" style={{ cursor: 'pointer' }}
              onClick={() => navigate('/order/' + order.id)}>
              <div className="card-body">
                <div className="flex items-center justify-between">
                  <div>
                    <div style={{ fontWeight: 700, marginBottom: 'var(--space-1)' }}>Order #{order.id.slice(-8)}</div>
                    <div style={{ fontSize: 'var(--text-sm)', color: 'var(--text-muted)' }}>
                      {new Date(order.createdAt).toLocaleDateString('th-TH', { year: 'numeric', month: 'long', day: 'numeric' })}
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-4)' }}>
                    <OrderStatusBadge status={order.orderStatus} />
                    <span style={{ fontFamily: 'Outfit', fontWeight: 800, fontSize: 'var(--text-xl)', color: 'var(--clr-primary-600)' }}>
                      {formatPrice(order.totalAmount)}
                    </span>
                    <span style={{ color: 'var(--text-muted)', fontSize: 'var(--text-lg)' }}>→</span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// ─── 7. ORDER DETAIL PAGE ─────────────────────────────────────────────────────
