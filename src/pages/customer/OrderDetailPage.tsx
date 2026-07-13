import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ordersApi } from '../../api';
import type { OrderDetailData } from '../../types';
import { useApp } from '../../context/AppContext';
import { OrderStatusBadge } from '../../components/Badges';
import { Spinner } from '../../components/ui/Spinner';

const ORDER_STEPS = ['PENDING', 'PAID', 'SHIPPED', 'DELIVERED'] as const;
const STEP_LABELS: Record<string, string> = {
  PENDING: 'สั่งซื้อแล้ว',
  PAID: 'ชำระแล้ว',
  SHIPPED: 'จัดส่งแล้ว',
  DELIVERED: 'ได้รับสินค้า',
};

export const OrderDetailPage: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { t, formatPrice, addToast } = useApp();

  const [order, setOrder] = useState<OrderDetailData | null>(null);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);
  const [paying, setPaying] = useState(false);

  useEffect(() => {
    if (id) fetchOrder(id);
  }, [id]);

  const fetchOrder = async (orderId: string) => {
    setLoading(true);
    try {
      const res = await ordersApi.get(orderId);
      if (res.success) setOrder(res.data);
    } catch (err: any) {
      addToast('error', err.message || 'ไม่พบคำสั่งซื้อ');
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = async () => {
    if (!order) return;
    if (!confirm('ต้องการยกเลิกคำสั่งซื้อนี้หรือไม่?')) return;
    setCancelling(true);
    try {
      await ordersApi.cancel(order.id);
      addToast('success', 'ยกเลิกคำสั่งซื้อแล้ว');
      fetchOrder(order.id);
    } catch (err: any) {
      addToast('error', err.message || 'ไม่สามารถยกเลิกได้');
    } finally {
      setCancelling(false);
    }
  };

  const handlePayNow = async () => {
    if (!order) return;
    setPaying(true);
    try {
      const res = await ordersApi.pay(order.id);
      if (res.success && res.data?.paymentUrl) {
        addToast('success', 'กำลังพาท่านไปหน้าชำระเงิน...');
        setTimeout(() => {
          window.location.href = res.data.paymentUrl;
        }, 1000);
      }
    } catch (err: any) {
      addToast('error', err.message || 'ไม่สามารถชำระเงินได้');
      setPaying(false);
    }
  };

  if (loading) return <Spinner label={t('common.loading')} />;
  if (!order) {
    return (
      <div className="order-detail-error">
        <div className="alert alert--error">ไม่พบคำสั่งซื้อ</div>
        <button className="btn btn--secondary" onClick={() => navigate('/orders')}>
          ← กลับไปรายการออเดอร์
        </button>
      </div>
    );
  }

  const isCancelled = order.orderStatus === 'CANCELLED';
  const canCancel = ['PENDING', 'PAID'].includes(order.orderStatus);
  const currentStepIndex = ORDER_STEPS.indexOf(order.orderStatus as typeof ORDER_STEPS[number]);

  return (
    <div className="order-detail">
      <button className="btn btn--ghost" onClick={() => navigate('/orders')}>
        ← {t('orders.back')}
      </button>

      {/* ── Header ── */}
      <div className="order-detail__header">
        <div>
          <h1 className="order-detail__title">
            Order #{order.id.slice(-8).toUpperCase()}
          </h1>
          <p className="order-detail__date">
            {t('orders.placed')}: {new Date(order.createdAt).toLocaleDateString('th-TH', {
              year: 'numeric', month: 'long', day: 'numeric',
              hour: '2-digit', minute: '2-digit',
            })}
          </p>
        </div>
        <div className="order-detail__header-badges">
          <OrderStatusBadge status={order.orderStatus} />
          {canCancel && (
            <button
              className="btn btn--danger btn--sm"
              onClick={handleCancel}
              disabled={cancelling}
            >
              {cancelling ? '⏳ กำลังยกเลิก...' : `❌ ${t('orders.cancel')}`}
            </button>
          )}
        </div>
      </div>

      {/* ── Order Timeline ── */}
      {!isCancelled && (
        <div className="order-timeline">
          {ORDER_STEPS.map((step, idx) => {
            const isCompleted = currentStepIndex >= idx;
            const isCurrent = currentStepIndex === idx;
            return (
              <div
                key={step}
                className={`order-timeline__step ${isCompleted ? 'completed' : ''} ${isCurrent ? 'current' : ''}`}
              >
                <div className="order-timeline__dot">
                  {isCompleted ? '✓' : idx + 1}
                </div>
                {idx < ORDER_STEPS.length - 1 && (
                  <div className={`order-timeline__line ${isCompleted && currentStepIndex > idx ? 'completed' : ''}`} />
                )}
                <div className="order-timeline__label">{STEP_LABELS[step]}</div>
              </div>
            );
          })}
        </div>
      )}

      {isCancelled && (
        <div className="order-timeline-cancelled">
          <span className="order-timeline-cancelled__icon">❌</span>
          <span>คำสั่งซื้อนี้ถูกยกเลิกแล้ว</span>
        </div>
      )}

      <div className="order-detail__layout">
        {/* ── Order Items ── */}
        <div className="order-detail__main">
          <section className="order-detail-section">
            <h2 className="order-detail-section__title">📦 รายการสินค้า</h2>
            <div className="order-items-list">
              {order.items.map(item => (
                <div key={item.id} className="order-item">
                  <div className="order-item__info">
                    <h4 className="order-item__name">{item.productName}</h4>
                    <div className="order-item__meta">
                      <span>SKU: {item.sku}</span>
                      {Object.entries(item.attributes || {}).map(([k, v]) => (
                        v && <span key={k}>• {k}: {v}</span>
                      ))}
                    </div>
                  </div>
                  <div className="order-item__qty">×{item.quantity}</div>
                  <div className="order-item__price">{formatPrice(item.price * item.quantity)}</div>
                </div>
              ))}
            </div>
          </section>

          {/* ── Tracking ── */}
          {(order.trackingNumber || order.shippingCarrier) && (
            <section className="order-detail-section">
              <h2 className="order-detail-section__title">🚚 ข้อมูลการจัดส่ง</h2>
              <div className="order-tracking">
                {order.shippingCarrier && (
                  <div className="order-tracking__row">
                    <span className="order-tracking__label">ขนส่ง:</span>
                    <span className="order-tracking__value">{order.shippingCarrier}</span>
                  </div>
                )}
                {order.trackingNumber && (
                  <div className="order-tracking__row">
                    <span className="order-tracking__label">{t('orders.tracking')}:</span>
                    <span className="order-tracking__value order-tracking__value--mono">
                      {order.trackingNumber}
                    </span>
                  </div>
                )}
              </div>
            </section>
          )}
        </div>

        {/* ── Sidebar: Summary + Address ── */}
        <div className="order-detail__sidebar">
          {/* Price Summary */}
          <div className="order-summary-card">
            <h3 className="order-summary-card__title">💰 สรุปยอด</h3>
            <div className="order-summary-card__row">
              <span>ราคาสินค้า</span>
              <span>{formatPrice(order.totalAmount)}</span>
            </div>
            {order.discountAmount > 0 && (
              <div className="order-summary-card__row order-summary-card__row--discount">
                <span>ส่วนลด</span>
                <span>-{formatPrice(order.discountAmount)}</span>
              </div>
            )}
            <div className="order-summary-card__row">
              <span>ค่าจัดส่ง</span>
              <span>{order.shippingCost === 0 ? 'ฟรี' : formatPrice(order.shippingCost)}</span>
            </div>
            {order.couponCode && (
              <div className="order-summary-card__row">
                <span>คูปอง</span>
                <span className="order-summary-card__coupon">{order.couponCode}</span>
              </div>
            )}
            <div className="order-summary-card__divider" />
            <div className="order-summary-card__row order-summary-card__row--total">
              <span>ยอดรวมสุทธิ</span>
              <span>{formatPrice(order.netAmount)}</span>
            </div>
            {order.paymentStatus === 'UNPAID' && (
              <button
                className="btn btn--primary btn--lg"
                style={{ width: '100%', marginTop: '16px' }}
                onClick={handlePayNow}
                disabled={paying}
              >
                {paying ? '⏳ กำลังเตรียมการ...' : '💳 ชำระเงินทันที (Pay Now)'}
              </button>
            )}
          </div>

          {/* Shipping Address */}
          {order.address && (
            <div className="order-address-card">
              <h3 className="order-address-card__title">📍 ที่อยู่จัดส่ง</h3>
              <div className="order-address-card__name">{order.address.receiverName}</div>
              <div className="order-address-card__phone">{order.address.receiverPhone}</div>
              <div className="order-address-card__detail">
                {order.address.addressLine1}
                {order.address.addressLine2 && `, ${order.address.addressLine2}`}
                <br />
                {order.address.subDistrict}, {order.address.district},
                {order.address.province} {order.address.postalCode}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
