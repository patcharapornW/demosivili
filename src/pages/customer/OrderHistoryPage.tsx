import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ordersApi } from '../../api';
import type { OrderCompactData } from '../../types';
import { useApp } from '../../context/AppContext';
import { OrderStatusBadge } from '../../components/Badges';
import { Spinner } from '../../components/ui/Spinner';
import { EmptyState } from '../../components/ui/EmptyState';

type StatusFilter = '' | 'PENDING' | 'PAID' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED';

export const OrderHistoryPage: React.FC = () => {
  const navigate = useNavigate();
  const { t, formatPrice } = useApp();

  const [orders, setOrders] = useState<OrderCompactData[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('');

  useEffect(() => {
    fetchOrders();
  }, []);

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const res = await ordersApi.list();
      if (res.success) setOrders(res.data);
    } catch { /* ignore */ }
    finally { setLoading(false); }
  };

  const filteredOrders = statusFilter
    ? orders.filter(o => o.orderStatus === statusFilter)
    : orders;

  const statusTabs: { value: StatusFilter; label: string; icon: string }[] = [
    { value: '', label: 'ทั้งหมด', icon: '📋' },
    { value: 'PENDING', label: t('orders.status_pending'), icon: '⏳' },
    { value: 'PAID', label: t('orders.status_paid'), icon: '✅' },
    { value: 'SHIPPED', label: t('orders.status_shipped'), icon: '🚚' },
    { value: 'DELIVERED', label: t('orders.status_delivered'), icon: '📦' },
    { value: 'CANCELLED', label: t('orders.status_cancelled'), icon: '❌' },
  ];

  if (loading) return <Spinner label={t('common.loading')} />;

  return (
    <div className="order-history">
      <div className="page-header">
        <h1>{t('orders.title')}</h1>
      </div>

      {/* ── Status Filter Tabs ── */}
      <div className="order-status-tabs">
        {statusTabs.map(tab => (
          <button
            key={tab.value}
            className={`order-status-tab ${statusFilter === tab.value ? 'active' : ''}`}
            onClick={() => setStatusFilter(tab.value)}
          >
            <span className="order-status-tab__icon">{tab.icon}</span>
            <span>{tab.label}</span>
            {tab.value === '' && <span className="order-status-tab__count">{orders.length}</span>}
            {tab.value !== '' && (
              <span className="order-status-tab__count">
                {orders.filter(o => o.orderStatus === tab.value).length}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* ── Order List ── */}
      {filteredOrders.length === 0 ? (
        <EmptyState
          icon="📦"
          title="ไม่มีคำสั่งซื้อ"
          description={statusFilter ? 'ไม่พบคำสั่งซื้อในสถานะนี้' : 'คุณยังไม่มีคำสั่งซื้อ เริ่มช้อปปิ้งเลย!'}
          actionLabel={statusFilter ? 'ดูทั้งหมด' : 'เริ่มช้อปปิ้ง'}
          onAction={() => statusFilter ? setStatusFilter('') : navigate('/products')}
        />
      ) : (
        <div className="order-list">
          {filteredOrders.map(order => (
            <div
              key={order.id}
              className="order-card"
              onClick={() => navigate(`/order/${order.id}`)}
            >
              <div className="order-card__header">
                <div className="order-card__id">
                  Order #{order.id.slice(-8).toUpperCase()}
                </div>
                <OrderStatusBadge status={order.orderStatus} />
              </div>

              <div className="order-card__body">
                <div className="order-card__date">
                  📅 {new Date(order.createdAt).toLocaleDateString('th-TH', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </div>
                <div className="order-card__payment">
                  {order.paymentStatus === 'PAID' ? '💚 ชำระแล้ว' :
                   order.paymentStatus === 'REFUNDED' ? '🔄 คืนเงินแล้ว' :
                   '🟡 รอชำระ'}
                </div>
              </div>

              <div className="order-card__footer">
                <div className="order-card__total">
                  {formatPrice(order.totalAmount)}
                </div>
                <span className="order-card__arrow">→</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
