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


export const AdminOrdersPage: React.FC = () => {
  const navigate = useNavigate();
  const params = useParams();
  const [searchParams] = useSearchParams();
  const [orders, setOrders] = useState<OrderDetailData[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('ALL');
  const [selectedOrder, setSelectedOrder] = useState<OrderDetailData | null>(null);
  const [tracking, setTracking] = useState('');
  const [carrier, setCarrier] = useState('Kerry');
  const { addToast, formatPrice } = useApp();

  const tabs = ['ALL', 'PENDING', 'PAID', 'SHIPPED', 'DELIVERED', 'CANCELLED'];

  useEffect(() => { fetchOrders(); }, [activeTab]);

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const res = await adminOrdersApi.list(1, 50, activeTab === 'ALL' ? undefined : activeTab);
      if (res.success) setOrders(res.data);
    } catch (err: any) { addToast('error', err.message); }
    finally { setLoading(false); }
  };

  const handleUpdateOrder = async (id: string, updates: any) => {
    try {
      await adminOrdersApi.update(id, updates);
      addToast('success', 'อัปเดตออเดอร์แล้ว');
      setSelectedOrder(null);
      fetchOrders();
    } catch (err: any) { addToast('error', err.message); }
  };

  const handleCancelOrder = async (id: string) => {
    if (!confirm('ต้องการยกเลิกออเดอร์?')) return;
    try {
      await adminOrdersApi.update(id, { orderStatus: 'CANCELLED' });
      addToast('success', 'ยกเลิกออเดอร์แล้ว');
      fetchOrders();
    } catch (err: any) { addToast('error', err.message); }
  };

  const handlePrintLabel = (order: OrderDetailData) => {
    addToast('info', `🖨️ กำลังพิมพ์ใบปะหน้า Order #${order.id.slice(-6)} — Kerry Express`);
  };

  const handleCallShipping = (carrier: string) => {
    addToast('info', `🚚 เรียก ${carrier} มารับสินค้า — กำลังเชื่อมต่อ API ขนส่ง`);
  };

  const filteredOrders = orders;

  return (
    <div>
      <div className="page-header"><h1>📋 จัดการออเดอร์</h1></div>

      {/* Status Tabs */}
      <div className="tab-bar">
        {tabs.map(tab => (
          <button
            key={tab}
            className={`tab-bar__item${activeTab === tab ? ' active' : ''}`}
            onClick={() => { setActiveTab(tab); }}
          >
            {tab === 'ALL' ? 'ทั้งหมด' :
             tab === 'PENDING' ? 'รอดำเนินการ' :
             tab === 'PAID' ? 'ชำระแล้ว' :
             tab === 'SHIPPED' ? 'จัดส่งแล้ว' :
             tab === 'DELIVERED' ? 'ได้รับสินค้า' : 'ยกเลิกแล้ว'}
            {' '}
            <span className={`badge badge--${tab.toLowerCase() === 'all' ? 'draft' : tab.toLowerCase()}`} style={{ marginLeft: 4 }}>
              {tab === 'ALL' ? orders.length : orders.filter(o => o.orderStatus === tab).length}
            </span>
          </button>
        ))}
      </div>

      {/* Carrier Buttons */}
      <div className="flex gap-3 mb-6" style={{ flexWrap: 'wrap' }}>
        {['Kerry', 'J&T', 'Flash', 'Lalamove'].map(c => (
          <button key={c} className="btn btn--secondary btn--sm" onClick={() => handleCallShipping(c)}>
            🚚 เรียก {c}
          </button>
        ))}
      </div>

      {loading ? <Spinner /> : (
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Order ID</th>
                <th>วันที่</th>
                <th>ที่อยู่จัดส่ง</th>
                <th>ยอดรวม</th>
                <th>สถานะ</th>
                <th>Tracking</th>
                <th>การดำเนินการ</th>
              </tr>
            </thead>
            <tbody>
              {filteredOrders.map(o => (
                <tr key={o.id}>
                  <td style={{ fontFamily: 'Outfit', fontWeight: 700 }}>#{o.id.slice(-8)}</td>
                  <td style={{ color: 'var(--text-secondary)', fontSize: 'var(--text-sm)' }}>
                    {new Date(o.createdAt).toLocaleDateString('th-TH')}
                  </td>
                  <td style={{ fontSize: 'var(--text-sm)' }}>
                    {o.address?.receiverName}<br/>
                    <span style={{ color: 'var(--text-muted)' }}>{o.address?.province}</span>
                  </td>
                  <td style={{ fontWeight: 700, color: 'var(--clr-primary-600)' }}>{formatPrice(o.totalAmount)}</td>
                  <td><OrderStatusBadge status={o.orderStatus} /></td>
                  <td style={{ fontFamily: 'monospace', fontSize: 'var(--text-xs)' }}>
                    {o.trackingNumber ? (
                      <span style={{ color: 'var(--clr-primary-600)', fontWeight: 700 }}>{o.trackingNumber}</span>
                    ) : <span style={{ color: 'var(--text-muted)' }}>—</span>}
                  </td>
                  <td>
                    <div className="flex gap-2">
                      <button className="btn btn--secondary btn--sm" onClick={() => { setSelectedOrder(o); setTracking(o.trackingNumber || ''); setCarrier(o.shippingCarrier || 'Kerry'); }}>✏️</button>
                      <button className="btn btn--secondary btn--sm" title="พิมพ์ใบปะหน้า" onClick={() => handlePrintLabel(o)}>🖨️</button>
                      {o.orderStatus !== 'CANCELLED' && (
                        <button className="btn btn--danger btn--sm" onClick={() => handleCancelOrder(o.id)}>✕</button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Update Modal */}
      {selectedOrder && (
        <div className="modal-overlay" onClick={() => setSelectedOrder(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal__header">
              <h2>อัปเดตออเดอร์ #{selectedOrder.id.slice(-8)}</h2>
              <button className="btn btn--ghost btn--icon-only" onClick={() => setSelectedOrder(null)}>✕</button>
            </div>
            <div className="modal__body">
              <div className="form-group mb-4">
                <label className="form-label">สถานะออเดอร์</label>
                <select className="form-control" defaultValue={selectedOrder.orderStatus}
                  onChange={e => setSelectedOrder(prev => prev ? { ...prev, orderStatus: e.target.value as any } : null)}>
                  {['PENDING','PAID','SHIPPED','DELIVERED','CANCELLED'].map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group mb-4">
                <label className="form-label">ขนส่ง</label>
                <select className="form-control" value={carrier} onChange={e => setCarrier(e.target.value)}>
                  {['Kerry', 'J&T Express', 'Flash Express', 'Thailand Post', 'Lalamove'].map(c => <option key={c}>{c}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">เลข Tracking</label>
                <input className="form-control" value={tracking} onChange={e => setTracking(e.target.value)} placeholder="TH123456789" />
                <p className="form-hint">กรอกเลข Tracking เพื่ออัปเดตสถานะเป็น "จัดส่งแล้ว" อัตโนมัติ</p>
              </div>
            </div>
            <div className="modal__footer">
              <button className="btn btn--secondary" onClick={() => setSelectedOrder(null)}>ยกเลิก</button>
              <button className="btn btn--primary" onClick={() => handleUpdateOrder(selectedOrder.id, {
                orderStatus: tracking ? 'SHIPPED' : selectedOrder.orderStatus,
                trackingNumber: tracking || null,
                shippingCarrier: carrier,
              })}>
                💾 บันทึก
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ─── 11. ADMIN COUPONS PAGE ────────────────────────────────────────────────────
