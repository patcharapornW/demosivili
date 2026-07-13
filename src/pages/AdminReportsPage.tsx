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


export const AdminReportsPage: React.FC = () => {
  const navigate = useNavigate();
  const params = useParams();
  const [searchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState<'reports' | 'audit'>('reports');
  const [orders, setOrders] = useState<OrderDetailData[]>([]);
  const [loading, setLoading] = useState(true);
  const { formatPrice } = useApp();

  useEffect(() => { fetchData(); }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await adminOrdersApi.list(1, 100);
      if (res.success) setOrders(res.data);
    } catch { /* ignore */ }
    finally { setLoading(false); }
  };

  const paidOrders = orders.filter(o => o.paymentStatus === 'PAID');
  const totalRevenue = paidOrders.reduce((s, o) => s + o.totalAmount, 0);
  const totalDiscount = paidOrders.reduce((s, o) => s + o.discountAmount, 0);
  const totalShipping = paidOrders.reduce((s, o) => s + o.shippingFee, 0);

  // Audit log entries (simulated)
  const auditLogs = [
    { time: '02:30', admin: 'admin@sivili.com', action: 'อัปเดตสถานะออเดอร์ #A7F2B1 → SHIPPED', type: 'order' },
    { time: '01:45', admin: 'admin@sivili.com', action: 'เพิ่มสินค้าใหม่: Product XYZ', type: 'product' },
    { time: '01:20', admin: 'staff@sivili.com', action: 'สร้างคูปอง SUMMER25', type: 'coupon' },
    { time: '00:55', admin: 'admin@sivili.com', action: 'ยกเลิกออเดอร์ #B3C9A2', type: 'cancel' },
    { time: '00:10', admin: 'staff@sivili.com', action: 'Login เข้าระบบ', type: 'auth' },
  ];

  return (
    <div>
      <div className="page-header"><h1>📈 รายงานและบันทึก</h1></div>

      <div className="tab-bar">
        <button className={`tab-bar__item${activeTab === 'reports' ? ' active' : ''}`} onClick={() => setActiveTab('reports')}>📊 รายงานกำไร-ขาดทุน</button>
        <button className={`tab-bar__item${activeTab === 'audit' ? ' active' : ''}`} onClick={() => setActiveTab('audit')}>📜 Audit Log</button>
      </div>

      {loading ? <Spinner /> : activeTab === 'reports' ? (
        <div>
          {/* Summary KPIs */}
          <div className="kpi-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))' }}>
            {[
              { label: 'รายได้รวม', value: formatPrice(totalRevenue), icon: '💰', color: 'var(--clr-success-500)', bg: 'var(--clr-success-100)' },
              { label: 'ส่วนลดรวม', value: formatPrice(totalDiscount), icon: '🏷️', color: 'var(--clr-warning-500)', bg: 'var(--clr-warning-100)' },
              { label: 'ค่าจัดส่งรวม', value: formatPrice(totalShipping), icon: '📦', color: 'var(--clr-primary-500)', bg: 'var(--clr-primary-100)' },
              { label: 'ออเดอร์ที่ชำระแล้ว', value: String(paidOrders.length), icon: '✅', color: 'var(--clr-success-600)', bg: 'var(--clr-success-100)' },
            ].map((kpi, i) => (
              <div key={i} className="kpi-card" style={{ '--kpi-accent': kpi.color, '--kpi-icon-bg': kpi.bg } as any}>
                <div className="kpi-card__icon">{kpi.icon}</div>
                <div className="kpi-card__value">{kpi.value}</div>
                <div className="kpi-card__label">{kpi.label}</div>
              </div>
            ))}
          </div>

          {/* P&L per order */}
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Order ID</th>
                  <th>วันที่</th>
                  <th>ยอดขาย</th>
                  <th>ส่วนลด</th>
                  <th>ค่าส่ง</th>
                  <th>กำไรสุทธิ (est.)</th>
                </tr>
              </thead>
              <tbody>
                {paidOrders.slice(0, 20).map(o => {
                  const profit = o.totalAmount - o.discountAmount - o.shippingFee;
                  return (
                    <tr key={o.id}>
                      <td style={{ fontFamily: 'Outfit', fontWeight: 700, fontSize: 'var(--text-sm)' }}>#{o.id.slice(-8)}</td>
                      <td style={{ fontSize: 'var(--text-sm)', color: 'var(--text-muted)' }}>{new Date(o.createdAt).toLocaleDateString('th-TH')}</td>
                      <td style={{ fontWeight: 700 }}>{formatPrice(o.totalAmount)}</td>
                      <td style={{ color: 'var(--clr-warning-500)' }}>{o.discountAmount > 0 ? `-${formatPrice(o.discountAmount)}` : '—'}</td>
                      <td>{formatPrice(o.shippingFee)}</td>
                      <td style={{ fontWeight: 800, color: profit > 0 ? 'var(--clr-success-600)' : 'var(--clr-danger-500)' }}>
                        {formatPrice(profit)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Audit Log */
        <div className="card">
          <div className="card-body">
            <h2 className="section-title">บันทึกการทำงานของ Admin</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-1)' }}>
              {auditLogs.map((log, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 'var(--space-4)', padding: 'var(--space-4)', borderBottom: '1px solid var(--border-subtle)' }}>
                  <span style={{ fontFamily: 'monospace', fontSize: 'var(--text-xs)', color: 'var(--text-muted)', minWidth: '44px', paddingTop: '2px' }}>{log.time}</span>
                  <span style={{ fontSize: 'var(--text-sm)', fontWeight: 700, color: 'var(--clr-primary-600)', minWidth: '140px' }}>{log.admin}</span>
                  <span style={{ fontSize: 'var(--text-sm)', color: 'var(--text-primary)' }}>{log.action}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

