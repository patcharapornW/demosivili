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


export const AdminCampaignsPage: React.FC = () => {
  const navigate = useNavigate();
  const params = useParams();
  const [searchParams] = useSearchParams();
  const [campaigns, setCampaigns] = useState<AdminCampaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ name: '', startDate: '', endDate: '', isActive: true });
  const { addToast } = useApp();

  useEffect(() => { fetchCampaigns(); }, []);

  const fetchCampaigns = async () => {
    setLoading(true);
    try {
      const res = await adminCampaignsApi.list();
      if (res.success) setCampaigns(res.data);
    } catch (err: any) { addToast('error', err.message); }
    finally { setLoading(false); }
  };

  const handleCreate = async () => {
    try {
      await adminCampaignsApi.create({ name: form.name, startDate: form.startDate, endDate: form.endDate, isActive: form.isActive });
      addToast('success', `สร้างแคมเปญ "${form.name}" แล้ว`);
      setShowModal(false);
      fetchCampaigns();
    } catch (err: any) { addToast('error', err.message); }
  };

  const handleCancel = async (id: string, name: string) => {
    if (!confirm(`ต้องการยกเลิกแคมเปญ "${name}"?`)) return;
    try { await adminCampaignsApi.cancel(id); addToast('success', 'ยกเลิกแคมเปญแล้ว'); fetchCampaigns(); }
    catch (err: any) { addToast('error', err.message); }
  };

  return (
    <div>
      <div className="page-header"><h1>⚡ แคมเปญ Flash Sale</h1></div>
      <div className="admin-toolbar">
        <button className="btn btn--primary ml-auto" style={{ background: 'linear-gradient(135deg, oklch(72% 0.22 30), oklch(55% 0.25 268))' }} onClick={() => setShowModal(true)}>
          ⚡ สร้างแคมเปญ Flash Sale
        </button>
      </div>

      {loading ? <Spinner /> : (
        <div style={{ display: 'grid', gap: 'var(--space-4)' }}>
          {campaigns.map(c => {
            const now = new Date();
            const active = c.isActive && new Date(c.startDate) <= now && new Date(c.endDate) >= now;
            return (
              <div key={c.id} className="card">
                <div className="card-body" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--space-6)' }}>
                  <div>
                    <div className="flex items-center gap-3 mb-4">
                      {active ? <span className="badge badge--flash">⚡ FLASH SALE</span> : <span className="badge badge--draft">ไม่ได้ใช้งาน</span>}
                      <h3 style={{ fontSize: 'var(--text-lg)' }}>{c.name}</h3>
                    </div>
                    <p style={{ fontSize: 'var(--text-sm)', color: 'var(--text-muted)' }}>
                      {new Date(c.startDate).toLocaleString('th-TH')} — {new Date(c.endDate).toLocaleString('th-TH')}
                    </p>
                    <p style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)', marginTop: 'var(--space-1)' }}>
                      {c.items?.length || 0} สินค้า
                    </p>
                  </div>
                  {c.isActive && <button className="btn btn--danger btn--sm" onClick={() => handleCancel(c.id, c.name)}>ยกเลิก</button>}
                </div>
              </div>
            );
          })}
          {campaigns.length === 0 && (
            <div className="empty-state">
              <div className="empty-state__icon">⚡</div>
              <div className="empty-state__title">ยังไม่มีแคมเปญ</div>
            </div>
          )}
        </div>
      )}

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal__header">
              <h2>⚡ สร้าง Flash Sale</h2>
              <button className="btn btn--ghost btn--icon-only" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal__body">
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
                <div className="form-group">
                  <label className="form-label form-label--required">ชื่อแคมเปญ</label>
                  <input className="form-control" value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} placeholder="Summer Flash Sale 2026" />
                </div>
                <div className="form-group">
                  <label className="form-label form-label--required">เริ่มต้น</label>
                  <input className="form-control" type="datetime-local" value={form.startDate} onChange={e => setForm(p => ({ ...p, startDate: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label form-label--required">สิ้นสุด</label>
                  <input className="form-control" type="datetime-local" value={form.endDate} onChange={e => setForm(p => ({ ...p, endDate: e.target.value }))} />
                </div>
                <div className="flex items-center gap-3">
                  <input type="checkbox" id="isActive" checked={form.isActive} onChange={e => setForm(p => ({ ...p, isActive: e.target.checked })) } />
                  <label htmlFor="isActive" className="form-label" style={{ margin: 0 }}>เปิดใช้งานทันที</label>
                </div>
              </div>
            </div>
            <div className="modal__footer">
              <button className="btn btn--secondary" onClick={() => setShowModal(false)}>ยกเลิก</button>
              <button className="btn btn--primary" style={{ background: 'linear-gradient(135deg, oklch(72% 0.22 30), oklch(55% 0.25 268))' }} onClick={handleCreate}>
                ⚡ สร้าง Flash Sale
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ─── 13. ADMIN REPORTS & AUDIT PAGE ───────────────────────────────────────────
