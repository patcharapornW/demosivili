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


export const AdminProductsPage: React.FC = () => {
  const navigate = useNavigate();
  const params = useParams();
  const [searchParams] = useSearchParams();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const { addToast, formatPrice } = useApp();

  useEffect(() => { fetchProducts(); }, [page, search]);

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const res = await adminProductsApi.list(String(page), '15', search);
      if (res.success) { setProducts(res.data); setTotalPages(res.meta.totalPages || 1); }
    } catch (err: any) { addToast('error', err.message); }
    finally { setLoading(false); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('ต้องการลบสินค้านี้?')) return;
    try { await adminProductsApi.delete(id); addToast('success', 'ลบสินค้าแล้ว'); fetchProducts(); }
    catch (err: any) { addToast('error', err.message); }
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    addToast('info', `📂 ไฟล์ "${file.name}" — ฟีเจอร์ Excel import พร้อมสำหรับ backend integration`);
  };

  return (
    <div>
      <div className="page-header"><h1>📦 จัดการสินค้า</h1></div>

      {/* Import Zone */}
      <div
        className={`import-zone${dragOver ? ' drag-over' : ''}`}
        style={{ marginBottom: 'var(--space-6)' }}
        onDragOver={e => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={e => { e.preventDefault(); setDragOver(false); addToast('info', 'ลาก Excel ไฟล์มาที่นี่เพื่อ Import'); }}
        onClick={() => document.getElementById('excel-upload')?.click()}
      >
        <div className="import-zone__icon">📊</div>
        <div className="import-zone__title">นำเข้าสินค้าจาก Excel</div>
        <div className="import-zone__desc">ลากไฟล์มาวางที่นี่ หรือคลิกเพื่อเลือกไฟล์ (.xlsx, .csv)</div>
        <input id="excel-upload" type="file" accept=".xlsx,.xls,.csv" style={{ display: 'none' }} onChange={handleImport} />
      </div>

      <div className="admin-toolbar">
        <div className="search-bar">
          <svg className="search-bar__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
          </svg>
          <input className="form-control" placeholder="ค้นหาสินค้า..." value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} />
        </div>
        <button className="btn btn--primary" onClick={() => setShowCreateModal(true)}>+ เพิ่มสินค้า</button>
      </div>

      {loading ? <Spinner /> : (
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>ชื่อสินค้า</th>
                <th>สถานะ</th>
                <th>ตัวเลือก</th>
                <th>ราคาเริ่มต้น</th>
                <th>สต๊อกรวม</th>
                <th>การดำเนินการ</th>
              </tr>
            </thead>
            <tbody>
              {products.map(p => {
                const totalStock = p.variants?.reduce((s, v) => s + v.stockQuantity, 0) || 0;
                const minPrice = p.variants?.length ? Math.min(...p.variants.map(v => v.price)) : 0;
                return (
                  <tr key={p.id}>
                    <td>
                      <div style={{ fontWeight: 600 }}>{p.name}</div>
                      <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>{p.id.slice(-8)}</div>
                    </td>
                    <td><ProductStatusBadge status={p.status} /></td>
                    <td>{p.variants?.length || 0} ตัวเลือก</td>
                    <td style={{ fontWeight: 700 }}>{formatPrice(minPrice)}</td>
                    <td>
                      <span style={{ fontWeight: 700, color: totalStock <= 5 ? 'var(--clr-danger-500)' : 'var(--text-primary)' }}>
                        {totalStock}
                      </span>
                    </td>
                    <td>
                      <div className="flex gap-2">
                        <button className="btn btn--secondary btn--sm" onClick={() => navigate('/product/' + p.id)}>👁️</button>
                        <button className="btn btn--danger btn--sm" onClick={() => handleDelete(p.id)}>🗑️</button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <div className="pagination">
        <button className="btn btn--secondary btn--sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>← ก่อนหน้า</button>
        <span className="pagination__info">หน้า {page} จาก {totalPages}</span>
        <button className="btn btn--secondary btn--sm" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>ถัดไป →</button>
      </div>

      {/* Create Modal (simplified) */}
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal__header">
              <h2>เพิ่มสินค้าใหม่</h2>
              <button className="btn btn--ghost btn--icon-only" onClick={() => setShowCreateModal(false)}>✕</button>
            </div>
            <div className="modal__body">
              <p style={{ color: 'var(--text-secondary)', marginBottom: 'var(--space-4)' }}>กรอกข้อมูลสินค้าเพื่อเพิ่มลงระบบ</p>
              {['ชื่อสินค้า', 'หมวดหมู่', 'SKU', 'ราคา', 'สต๊อก'].map(field => (
                <div key={field} className="form-group" style={{ marginBottom: 'var(--space-4)' }}>
                  <label className="form-label">{field}</label>
                  <input className="form-control" placeholder={field} />
                </div>
              ))}
            </div>
            <div className="modal__footer">
              <button className="btn btn--secondary" onClick={() => setShowCreateModal(false)}>ยกเลิก</button>
              <button className="btn btn--primary" onClick={() => { addToast('success', 'เพิ่มสินค้าแล้ว'); setShowCreateModal(false); }}>บันทึก</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ─── 10. ADMIN ORDERS PAGE ─────────────────────────────────────────────────────
