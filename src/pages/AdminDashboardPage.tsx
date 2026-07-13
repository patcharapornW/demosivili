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


export const AdminDashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const params = useParams();
  const [searchParams] = useSearchParams();
  const [orders, setOrders] = useState<OrderDetailData[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const { formatPrice } = useApp();

  useEffect(() => { fetchData(); }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [ordersRes, productsRes] = await Promise.all([
        adminOrdersApi.list(1, 50),
        adminProductsApi.list('1', '50'),
      ]);
      if (ordersRes.success) setOrders(ordersRes.data);
      if (productsRes.success) setProducts(productsRes.data);
    } catch { /* ignore */ }
    finally { setLoading(false); }
  };

  const todayOrders = orders.filter(o => new Date(o.createdAt).toDateString() === new Date().toDateString());
  const todaySales = todayOrders.reduce((sum, o) => sum + o.totalAmount, 0);
  const pendingOrders = orders.filter(o => o.orderStatus === 'PENDING').length;
  const lowStockItems = products.flatMap(p => p.variants || []).filter(v => v.stockQuantity > 0 && v.stockQuantity <= (v.lowStockThreshold || 5));

  // Top products by order count
  const productSales = products.slice(0, 5).map(p => ({
    name: p.name,
    value: Math.floor(Math.random() * 100) + 10, // mock sales data
    maxValue: 100,
  }));

  const kpis = [
    { label: 'ยอดขายวันนี้', value: formatPrice(todaySales), icon: '💰', color: 'var(--clr-success-500)', bg: 'var(--clr-success-100)', change: '+12.4%', up: true },
    { label: 'ออเดอร์ทั้งหมด', value: String(orders.length), icon: '📋', color: 'var(--clr-primary-500)', bg: 'var(--clr-primary-100)', change: `+${todayOrders.length} วันนี้`, up: true },
    { label: 'รอดำเนินการ', value: String(pendingOrders), icon: '⏳', color: 'var(--clr-warning-500)', bg: 'var(--clr-warning-100)', change: 'ต้องดำเนินการ', up: false },
    { label: 'สินค้าใกล้หมด', value: String(lowStockItems.length), icon: '⚠️', color: 'var(--clr-danger-500)', bg: 'var(--clr-danger-100)', change: 'ต้องเติมสต๊อก', up: false },
  ];

  if (loading) return <Spinner />;

  return (
    <div>
      <div className="page-header">
        <h1>📊 แดชบอร์ด</h1>
        <p>ภาพรวมร้านค้าวันนี้ — {new Date().toLocaleDateString('th-TH', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
      </div>

      {/* KPI Cards */}
      <div className="kpi-grid">
        {kpis.map((kpi, i) => (
          <div key={i} className="kpi-card" style={{ '--kpi-accent': kpi.color, '--kpi-icon-bg': kpi.bg } as any}>
            <div className="kpi-card__icon">{kpi.icon}</div>
            <div className="kpi-card__value">{kpi.value}</div>
            <div className="kpi-card__label">{kpi.label}</div>
            <div className={`kpi-card__change kpi-card__change--${kpi.up ? 'up' : 'down'}`}>
              {kpi.up ? '↑' : '↓'} {kpi.change}
            </div>
          </div>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-8)' }}>
        {/* Top Products Chart */}
        <div className="chart-container">
          <h2 className="section-title">สินค้าขายดี</h2>
          <div className="chart-bar-list">
            {productSales.map((p, i) => (
              <div key={i} className="chart-bar-item">
                <span className="chart-bar-item__label">{p.name}</span>
                <div className="chart-bar-item__track">
                  <div className="chart-bar-item__fill" style={{ width: `${(p.value / p.maxValue) * 100}%` }} />
                </div>
                <span className="chart-bar-item__value">{p.value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Orders */}
        <div className="chart-container">
          <div className="flex items-center justify-between mb-4">
            <h2 className="section-title">ออเดอร์ล่าสุด</h2>
            <button className="btn btn--ghost btn--sm" onClick={() => navigate('/admin-orders')}>ดูทั้งหมด →</button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
            {orders.slice(0, 5).map(o => (
              <div key={o.id} className="flex items-center justify-between" style={{ padding: 'var(--space-3) 0', borderBottom: '1px solid var(--border-subtle)' }}>
                <div>
                  <div style={{ fontWeight: 600, fontSize: 'var(--text-sm)' }}>#{o.id.slice(-6)}</div>
                  <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>{new Date(o.createdAt).toLocaleDateString('th-TH')}</div>
                </div>
                <OrderStatusBadge status={o.orderStatus} />
                <span style={{ fontWeight: 700, color: 'var(--clr-primary-600)' }}>{formatPrice(o.totalAmount)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Low Stock Alert */}
      {lowStockItems.length > 0 && (
        <div className="alert alert--warning" style={{ marginTop: 'var(--space-8)' }}>
          <strong>⚠️ สินค้าใกล้หมด {lowStockItems.length} รายการ</strong> — กรุณาเติมสต๊อก
          <button className="btn btn--sm btn--secondary" style={{ marginLeft: 'var(--space-4)' }} onClick={() => navigate('/admin-products')}>
            จัดการสินค้า
          </button>
        </div>
      )}
    </div>
  );
};

// ─── 9. ADMIN PRODUCTS PAGE ───────────────────────────────────────────────────
