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


export const OrderDetailPage: React.FC = () => {
  const navigate = useNavigate();
  const params = useParams();
  const [searchParams] = useSearchParams();
  const [order, setOrder] = useState<OrderDetailData | null>(null);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);
  const { t, formatPrice, addToast } = useApp();

  useEffect(() => { if (params.id) fetchOrder(params.id); }, [params]);

  const fetchOrder = async (id: string) => {
    setLoading(true);
    try {
      const res = await ordersApi.get(id);
      if (res.success) setOrder(res.data);
    } catch (err: any) { addToast('error', err.message); }
    finally { setLoading(false); }
  };

  const handleCancel = async () => {
    if (!order) return;
    if (!confirm('ต้องการยกเลิกคำสั่งซื้อนี้?')) return;
    setCancelling(true);
    try {
      await ordersApi.cancel(order.id);
      addToast('success', 'ยกเลิกคำสั่งซื้อแล้ว');
      fetchOrder(order.id);
    } catch (err: any) { addToast('error', err.message); }
    finally { setCancelling(false); }
  };

  if (loading) return <Spinner />;
  if (!order) return <div className="alert alert--error">ไม่พบคำสั่งซื้อ</div>;

  const canCancel = ['PENDING', 'PAID'].includes(order.orderStatus);

  return (
    <div>
      <button className="btn btn--ghost mb-6" onClick={() => navigate('/orders')}>← {t('orders.back')}</button>
      <div className="flex items-center justify-between mb-6" style={{ flexWrap: 'wrap', gap: 'var(--space-4)' }}>
        <div>
          <h1 style={{ fontSize: 'var(--text-3xl)' }}>Order #{order.id.slice(-8)}</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: 'var(--text-sm)' }}>
            {new Date(order.createdAt).toLocaleString('th-TH')}
          </p>
        </div>
        <div className="flex items-center gap-4">
          <OrderStatusBadge status={order.orderStatus} />
          {canCancel && (
            <button className="btn btn--danger btn--sm" onClick={handleCancel} disabled={cancelling}>
              {cancelling ? '...' : `✕ ${t('orders.cancel')}`}
            </button>
          )}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 360px', gap: 'var(--space-8)', alignItems: 'start' }}>
        <div>
          {/* Items */}
          <div className="card mb-6">
            <div className="card-body">
              <h2 className="section-title">รายการสินค้า</h2>
              {order.items.map(item => (
                <div key={item.id} className="cart-item">
                  <div className="cart-item__image">🛍️</div>
                  <div className="cart-item__info">
                    <div className="cart-item__name">{item.productName}</div>
                    <div className="cart-item__sku">SKU: {item.sku}</div>
                    {item.attributes && (
                      <div className="cart-item__attrs">
                        {Object.entries(item.attributes).filter(([,v]) => v).map(([k,v]) => (
                          <span key={k} className="cart-item__attr-chip">{k}: {v}</span>
                        ))}
                      </div>
                    )}
                  </div>
                  <span style={{ color: 'var(--text-secondary)' }}>×{item.quantity}</span>
                  <div className="cart-item__price">{formatPrice(item.price * item.quantity)}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Shipping Info */}
          {order.address && (
            <div className="card">
              <div className="card-body">
                <h2 className="section-title">ที่อยู่จัดส่ง</h2>
                <p style={{ lineHeight: 1.8 }}>
                  <strong>{order.address.receiverName}</strong> {order.address.receiverPhone}<br />
                  {order.address.addressLine1} {order.address.addressLine2}<br />
                  {order.address.subDistrict}, {order.address.district}, {order.address.province} {order.address.postalCode}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Summary sidebar */}
        <div>
          <div className="order-summary-card">
            <h3>สรุปคำสั่งซื้อ</h3>
            <div className="summary-row">
              <span className="summary-row__label">ราคารวม</span>
              <span className="summary-row__value">{formatPrice(order.totalAmount)}</span>
            </div>
            {order.discountAmount > 0 && (
              <div className="summary-row">
                <span className="summary-row__label" style={{ color: 'var(--clr-success-600)' }}>ส่วนลด</span>
                <span className="summary-row__value" style={{ color: 'var(--clr-success-600)' }}>-{formatPrice(order.discountAmount)}</span>
              </div>
            )}
            <div className="summary-row">
              <span className="summary-row__label">ค่าจัดส่ง</span>
              <span className="summary-row__value">{formatPrice(order.shippingCost)}</span>
            </div>
            <div className="summary-row summary-row--total">
              <span className="summary-row__label">ยอดรวมสุทธิ</span>
              <span className="summary-row__value">{formatPrice(order.netAmount)}</span>
            </div>

            {order.couponCode && (
              <div style={{ marginTop: 'var(--space-4)', padding: 'var(--space-3)', background: 'var(--clr-success-100)', borderRadius: 'var(--radius-md)' }}>
                <p style={{ fontSize: 'var(--text-sm)', color: 'var(--clr-success-600)', fontWeight: 600 }}>
                  🏷️ ใช้โค้ด: {order.couponCode}
                </p>
              </div>
            )}

            {order.trackingNumber && (
              <div style={{ marginTop: 'var(--space-4)', padding: 'var(--space-4)', background: 'var(--clr-primary-100)', borderRadius: 'var(--radius-md)' }}>
                <p style={{ fontSize: 'var(--text-xs)', fontWeight: 700, color: 'var(--clr-primary-600)', marginBottom: 'var(--space-1)' }}>
                  {t('orders.tracking')}
                </p>
                <p style={{ fontFamily: 'Outfit', fontSize: 'var(--text-lg)', fontWeight: 800, color: 'var(--clr-primary-700)', letterSpacing: '0.1em' }}>
                  {order.trackingNumber}
                </p>
                {order.shippingCarrier && (
                  <p style={{ fontSize: 'var(--text-sm)', color: 'var(--clr-primary-600)', marginTop: 'var(--space-1)' }}>
                    {order.shippingCarrier}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

// ─── 8. ADMIN DASHBOARD PAGE ──────────────────────────────────────────────────
