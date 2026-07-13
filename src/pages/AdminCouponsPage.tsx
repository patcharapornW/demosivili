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


export const AdminCouponsPage: React.FC = () => {
  const navigate = useNavigate();
  const params = useParams();
  const [searchParams] = useSearchParams();
  const [coupons, setCoupons] = useState<AdminCoupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ code: '', discountType: 'PERCENTAGE' as 'PERCENTAGE' | 'FIXED', discountValue: '', minOrderAmount: '', maxDiscountAmount: '', startDate: '', endDate: '', usageLimit: '', limitPerUser: '1' });
  const { addToast } = useApp();

  useEffect(() => { fetchCoupons(); }, []);

  const fetchCoupons = async () => {
    setLoading(true);
    try {
      const res = await adminCouponsApi.list();
      if (res.success) setCoupons(res.data);
    } catch (err: any) { addToast('error', err.message); }
    finally { setLoading(false); }
  };

  const handleCreate = async () => {
    try {
      await adminCouponsApi.create({
        code: form.code.toUpperCase(),
        discountType: form.discountType,
        discountValue: parseFloat(form.discountValue),
        minOrderAmount: parseFloat(form.minOrderAmount) || 0,
        maxDiscountAmount: form.maxDiscountAmount ? parseFloat(form.maxDiscountAmount) : null,
        startDate: form.startDate,
        endDate: form.endDate,
        usageLimit: form.usageLimit ? parseInt(form.usageLimit) : null,
        limitPerUser: parseInt(form.limitPerUser) || 1,
      });
      addToast('success', `สร้างคูปอง ${form.code.toUpperCase()} แล้ว`);
      setShowModal(false);
      fetchCoupons();
    } catch (err: any) { addToast('error', err.message); }
  };

  const handleDelete = async (id: string, code: string) => {
    if (!confirm(`ต้องการลบคูปอง "${code}"?`)) return;
    try { await adminCouponsApi.delete(id); addToast('success', 'ลบคูปองแล้ว'); fetchCoupons(); }
    catch (err: any) { addToast('error', err.message); }
  };

  return (
    <div>
      <div className="page-header"><h1>🏷️ คูปองส่วนลด</h1></div>
      <div className="admin-toolbar">
        <span style={{ color: 'var(--text-secondary)' }}>{coupons.length} คูปอง</span>
        <button className="btn btn--primary ml-auto" onClick={() => setShowModal(true)}>+ สร้างคูปอง</button>
      </div>

      {loading ? <Spinner /> : (
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>โค้ด</th>
                <th>ประเภท</th>
                <th>ส่วนลด</th>
                <th>ออเดอร์ขั้นต่ำ</th>
                <th>วันหมดอายุ</th>
                <th>สถานะ</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {coupons.map(c => {
                const now = new Date();
                const isActive = new Date(c.startDate) <= now && new Date(c.endDate) >= now;
                return (
                  <tr key={c.id}>
                    <td>
                      <span style={{ fontFamily: 'monospace', fontWeight: 800, fontSize: 'var(--text-base)', letterSpacing: '0.05em', color: 'var(--clr-primary-600)' }}>
                        {c.code}
                      </span>
                    </td>
                    <td>{c.discountType === 'PERCENTAGE' ? 'เปอร์เซ็นต์' : 'จำนวนเงิน'}</td>
                    <td style={{ fontWeight: 700 }}>
                      {c.discountType === 'PERCENTAGE' ? `${c.discountValue}%` : `฿${c.discountValue}`}
                    </td>
                    <td>{c.minOrderAmount > 0 ? `฿${c.minOrderAmount}` : '—'}</td>
                    <td style={{ fontSize: 'var(--text-sm)' }}>{new Date(c.endDate).toLocaleDateString('th-TH')}</td>
                    <td><span className={`badge badge--${isActive ? 'active' : 'cancelled'}`}>{isActive ? 'ใช้งาน' : 'หมดอายุ'}</span></td>
                    <td>
                      <button className="btn btn--danger btn--sm" onClick={() => handleDelete(c.id, c.code)}>🗑️</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal__header">
              <h2>สร้างคูปองใหม่</h2>
              <button className="btn btn--ghost btn--icon-only" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal__body">
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-4)' }}>
                <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                  <label className="form-label form-label--required">โค้ดคูปอง</label>
                  <input className="form-control" value={form.code} onChange={e => setForm(p => ({ ...p, code: e.target.value }))} placeholder="SUMMER2026" style={{ textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 700 }} />
                </div>
                <div className="form-group">
                  <label className="form-label">ประเภทส่วนลด</label>
                  <select className="form-control" value={form.discountType} onChange={e => setForm(p => ({ ...p, discountType: e.target.value as any }))}>
                    <option value="PERCENTAGE">เปอร์เซ็นต์ (%)</option>
                    <option value="FIXED">จำนวนเงิน (฿)</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label form-label--required">มูลค่าส่วนลด</label>
                  <input className="form-control" type="number" value={form.discountValue} onChange={e => setForm(p => ({ ...p, discountValue: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">ออเดอร์ขั้นต่ำ (฿)</label>
                  <input className="form-control" type="number" value={form.minOrderAmount} onChange={e => setForm(p => ({ ...p, minOrderAmount: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">ส่วนลดสูงสุด (฿)</label>
                  <input className="form-control" type="number" value={form.maxDiscountAmount} onChange={e => setForm(p => ({ ...p, maxDiscountAmount: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label form-label--required">วันเริ่มต้น</label>
                  <input className="form-control" type="datetime-local" value={form.startDate} onChange={e => setForm(p => ({ ...p, startDate: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label form-label--required">วันหมดอายุ</label>
                  <input className="form-control" type="datetime-local" value={form.endDate} onChange={e => setForm(p => ({ ...p, endDate: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">จำนวนการใช้ทั้งหมด</label>
                  <input className="form-control" type="number" placeholder="ไม่จำกัด" value={form.usageLimit} onChange={e => setForm(p => ({ ...p, usageLimit: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">ต่อ user</label>
                  <input className="form-control" type="number" value={form.limitPerUser} onChange={e => setForm(p => ({ ...p, limitPerUser: e.target.value }))} />
                </div>
              </div>
            </div>
            <div className="modal__footer">
              <button className="btn btn--secondary" onClick={() => setShowModal(false)}>ยกเลิก</button>
              <button className="btn btn--primary" onClick={handleCreate}>🏷️ สร้างคูปอง</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ─── 12. ADMIN CAMPAIGNS PAGE ──────────────────────────────────────────────────
