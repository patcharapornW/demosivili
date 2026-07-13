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


export const ProfilePage: React.FC = () => {
  const navigate = useNavigate();
  const params = useParams();
  const [searchParams] = useSearchParams();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [addresses, setAddresses] = useState<AddressCore[]>([]);
  const [loading, setLoading] = useState(true);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [addrForm, setAddrForm] = useState({ receiverName: '', receiverPhone: '', addressLine1: '', addressLine2: '', subDistrict: '', district: '', province: '', postalCode: '', isDefault: false });
  const { addToast } = useApp();

  useEffect(() => { fetchAll(); }, []);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [profRes, addrRes] = await Promise.all([profileApi.get(), addressesApi.list()]);
      if (profRes.success) {
        setProfile(profRes.data);
        setFirstName(profRes.data.firstName || '');
        setLastName(profRes.data.lastName || '');
        setPhone(profRes.data.phone || '');
      }
      if (addrRes.success) setAddresses(addrRes.data);
    } catch (err: any) { addToast('error', err.message); }
    finally { setLoading(false); }
  };

  const handleSaveProfile = async () => {
    try {
      await profileApi.update({ firstName, lastName, phone });
      addToast('success', 'บันทึกข้อมูลสำเร็จ');
    } catch (err: any) { addToast('error', err.message); }
  };

  const handleAddAddress = async () => {
    try {
      await addressesApi.create({ ...addrForm, addressType: 'SHIPPING' });
      addToast('success', 'เพิ่มที่อยู่สำเร็จ');
      setShowAddressForm(false);
      fetchAll();
    } catch (err: any) { addToast('error', err.message); }
  };

  const handleDeleteAddress = async (id: string) => {
    try { await addressesApi.delete(id); addToast('info', 'ลบที่อยู่แล้ว'); fetchAll(); }
    catch (err: any) { addToast('error', err.message); }
  };

  if (loading) return <Spinner />;

  return (
    <div>
      <div className="page-header"><h1>โปรไฟล์และที่อยู่</h1></div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-8)', alignItems: 'start' }}>
        {/* Profile */}
        <div className="card">
          <div className="card-body">
            <h2 className="section-title">ข้อมูลส่วนตัว</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
              <div className="form-group">
                <label className="form-label">อีเมล</label>
                <input className="form-control" value={profile?.email || ''} disabled />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-4)' }}>
                <div className="form-group">
                  <label className="form-label">ชื่อ</label>
                  <input className="form-control" value={firstName} onChange={e => setFirstName(e.target.value)} />
                </div>
                <div className="form-group">
                  <label className="form-label">นามสกุล</label>
                  <input className="form-control" value={lastName} onChange={e => setLastName(e.target.value)} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">เบอร์โทรศัพท์</label>
                <input className="form-control" value={phone} onChange={e => setPhone(e.target.value)} placeholder="0812345678" />
              </div>
              <button className="btn btn--primary" onClick={handleSaveProfile}>💾 บันทึกข้อมูล</button>
            </div>
          </div>
        </div>

        {/* Addresses */}
        <div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--space-4)' }}>
            <h2 className="section-title">ที่อยู่จัดส่ง</h2>
            <button className="btn btn--primary btn--sm" onClick={() => setShowAddressForm(!showAddressForm)}>
              + เพิ่มที่อยู่
            </button>
          </div>

          {showAddressForm && (
            <div className="card" style={{ marginBottom: 'var(--space-5)' }}>
              <div className="card-body">
                <h3 style={{ fontSize: 'var(--text-base)', marginBottom: 'var(--space-4)' }}>ที่อยู่ใหม่</h3>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-3)' }}>
                  {[['receiverName', 'ชื่อผู้รับ'], ['receiverPhone', 'เบอร์โทร'], ['addressLine1', 'ที่อยู่ 1'], ['addressLine2', 'ที่อยู่ 2'], ['subDistrict', 'ตำบล/แขวง'], ['district', 'อำเภอ/เขต'], ['province', 'จังหวัด'], ['postalCode', 'รหัสไปรษณีย์']].map(([field, label]) => (
                    <div key={field} className="form-group" style={{ gridColumn: ['addressLine1', 'addressLine2'].includes(field) ? '1 / -1' : undefined }}>
                      <label className="form-label">{label}</label>
                      <input className="form-control" value={(addrForm as any)[field]} onChange={e => setAddrForm(p => ({ ...p, [field]: e.target.value }))} />
                    </div>
                  ))}
                </div>
                <div className="flex gap-4 mt-4">
                  <button className="btn btn--primary" onClick={handleAddAddress}>บันทึก</button>
                  <button className="btn btn--secondary" onClick={() => setShowAddressForm(false)}>ยกเลิก</button>
                </div>
              </div>
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
            {addresses.map(addr => (
              <div key={addr.id} className="card">
                <div className="card-body" style={{ padding: 'var(--space-5)' }}>
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                      <span style={{ fontWeight: 700 }}>{addr.receiverName}</span>
                      {addr.isDefault && <span className="badge badge--active">Default</span>}
                    </div>
                    <button className="btn btn--ghost btn--sm btn--icon-only" onClick={() => handleDeleteAddress(addr.id)} style={{ color: 'var(--clr-danger-500)' }}>🗑️</button>
                  </div>
                  <p style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}>
                    {addr.receiverPhone}<br />
                    {addr.addressLine1} {addr.addressLine2}<br />
                    {addr.subDistrict}, {addr.district}, {addr.province} {addr.postalCode}
                  </p>
                </div>
              </div>
            ))}
            {addresses.length === 0 && (
              <div className="empty-state" style={{ padding: 'var(--space-10)' }}>
                <div className="empty-state__icon">📍</div>
                <div className="empty-state__title">ยังไม่มีที่อยู่</div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

// ─── 6. ORDER HISTORY PAGE ────────────────────────────────────────────────────
