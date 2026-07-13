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
import { getStockStatus, StockBadge } from '../components/Badges';
import { ShopWidgetRenderer } from '../components/ShopWidgetsRenderer';
import type { ShopWidget } from '../components/ShopWidgetsRenderer';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';

// Simple Spinner (originally in AppContext or elsewhere, let's just create a dummy one or import if it exists)
const Spinner = () => <div className="spinner">Loading...</div>;


export const ProductListPage: React.FC = () => {
  const navigate = useNavigate();
  const params = useParams();
  const [searchParams] = useSearchParams();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [filterMinPrice, setFilterMinPrice] = useState('');
  const [filterMaxPrice, setFilterMaxPrice] = useState('');
  const [filterColor, setFilterColor] = useState('');
  const [filterSize, setFilterSize] = useState('');
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [coupons, setCoupons] = useState<AdminCoupon[]>([]);
  const [shopLayout, setShopLayout] = useState<ShopWidget[]>([]);
  const [showFilters, setShowFilters] = useState(false);
  const { t, formatPrice, addToast } = useApp();
  const searchTimeout = useRef<any>(null);
  
  // Mobile detection for rendering widgets
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 768);
  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth <= 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => { 
    fetchCategories(); 
    fetchCoupons();
    try {
      const saved = localStorage.getItem('sivili_shop_layout');
      if (saved) setShopLayout(JSON.parse(saved));
    } catch { /* ignore */ }
  }, []);
  useEffect(() => { fetchProducts(); }, [currentPage]);

  const fetchCategories = async () => {
    try {
      const res = await categoriesApi.list();
      if (res.success) setCategories(res.data);
    } catch { /* ignore */ }
  };

  const fetchCoupons = async () => {
    try {
      const res = await adminCouponsApi.list();
      if (res.success) setCoupons(res.data);
    } catch { /* ignore */ }
  };

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const params: any = { page: currentPage.toString(), limit: '12' };
      if (search) params.search = search;
      const res = await productsApi.list({ page: params.page, limit: params.limit, search: params.search });
      if (res.success) {
        let filtered = res.data;
        // Client-side filter for price/color/size/category (backend may not support all)
        if (filterMinPrice) filtered = filtered.filter(p => p.variants.some(v => v.price >= parseFloat(filterMinPrice)));
        if (filterMaxPrice) filtered = filtered.filter(p => p.variants.some(v => v.price <= parseFloat(filterMaxPrice)));
        if (filterColor) filtered = filtered.filter(p =>
          p.variants.some(v => Object.values(v.attributes || {}).some(a => String(a).toLowerCase().includes(filterColor.toLowerCase())))
        );
        if (filterSize) filtered = filtered.filter(p =>
          p.variants.some(v => Object.values(v.attributes || {}).some(a => String(a).toLowerCase().includes(filterSize.toLowerCase())))
        );
        if (filterCategory) filtered = filtered.filter(p => String(p.categoryId) === filterCategory);
        setProducts(filtered);
        setTotalPages(res.meta.totalPages || 1);
      }
    } catch (err: any) { setError(err.message || 'Failed to load products'); }
    finally { setLoading(false); }
  };

  const handleSearch = (val: string) => {
    setSearch(val);
    clearTimeout(searchTimeout.current);
    searchTimeout.current = setTimeout(() => {
      setCurrentPage(1);
      fetchProducts();
    }, 400);
  };

  const handleAddToCart = async (product: Product, e: React.MouseEvent) => {
    e.stopPropagation();
    const firstActive = product.variants.find(v => v.isActive && v.stockQuantity > 0);
    if (!firstActive) { addToast('error', 'สินค้าหมด'); return; }
    try {
      await cartApi.add({ variantId: firstActive.id, quantity: 1 });
      addToast('success', `เพิ่ม "${product.name}" ลงตะกร้าแล้ว`);
    } catch (err: any) { addToast('error', err.message || 'ไม่สามารถเพิ่มสินค้าได้'); }
  };

  return (
    <div>
      {/* ── CUSTOM STOREFRONT LAYOUT ── */}
      {shopLayout.length > 0 && !search && filterCategory === '' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)', marginBottom: 'var(--space-8)' }}>
          {shopLayout.map(w => (
            <ShopWidgetRenderer
              key={w.id}
              widget={w}
              products={w.config.mode === 'manual' && w.config.productIds?.length ? products.filter(p => w.config.productIds?.includes(p.id)) : products}
              categories={categories}
              coupons={coupons}
              isMobile={isMobile}
            />
          ))}
          <hr style={{ border: 'none', borderTop: '1px solid var(--border-subtle)', margin: 'var(--space-8) 0' }} />
        </div>
      )}

      <div className="page-header">
        <h1>{shopLayout.length > 0 ? 'สินค้าทั้งหมด' : t('products.title')}</h1>
        <p style={{ color: 'var(--text-secondary)', marginTop: 'var(--space-1)' }}>
          {totalPages * 12} รายการ
        </p>
      </div>

      {/* Toolbar */}
      <div className="flex items-center gap-4 mb-6" style={{ flexWrap: 'wrap' }}>
        <div className="search-bar" style={{ flex: '1', minWidth: '220px' }}>
          <svg className="search-bar__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
          </svg>
          <input
            className="form-control"
            placeholder={t('products.search')}
            value={search}
            onChange={e => handleSearch(e.target.value)}
          />
        </div>
        <button className="btn btn--secondary" onClick={() => setShowFilters(!showFilters)}>
          ⚙️ {t('products.filter')}
        </button>
      </div>

      {/* Filter Panel */}
      {showFilters && (
        <div className="filter-panel">
          <div className="filter-group">
            <label>{t('products.category')}</label>
            <select className="form-control" value={filterCategory} onChange={e => setFilterCategory(e.target.value)}>
              <option value="">{t('products.all_categories')}</option>
              {categories.map(c => <option key={c.id} value={String(c.id)}>{c.name}</option>)}
            </select>
          </div>
          <div className="filter-group">
            <label>{t('products.price_range')}</label>
            <div className="filter-range">
              <input className="form-control" type="number" placeholder="Min" value={filterMinPrice} onChange={e => setFilterMinPrice(e.target.value)} />
              <span style={{ color: 'var(--text-muted)' }}>—</span>
              <input className="form-control" type="number" placeholder="Max" value={filterMaxPrice} onChange={e => setFilterMaxPrice(e.target.value)} />
            </div>
          </div>
          <div className="filter-group">
            <label>{t('products.color')}</label>
            <input className="form-control" type="text" placeholder="เช่น แดง, ดำ" value={filterColor} onChange={e => setFilterColor(e.target.value)} />
          </div>
          <div className="filter-group">
            <label>{t('products.size')}</label>
            <input className="form-control" type="text" placeholder="เช่น S, M, L, XL" value={filterSize} onChange={e => setFilterSize(e.target.value)} />
          </div>
          <button className="btn btn--secondary btn--sm" onClick={() => {
            setFilterCategory(''); setFilterMinPrice(''); setFilterMaxPrice('');
            setFilterColor(''); setFilterSize(''); fetchProducts();
          }}>
            ล้างตัวกรอง
          </button>
          <button className="btn btn--primary btn--sm" onClick={() => { setCurrentPage(1); fetchProducts(); }}>
            ค้นหา
          </button>
        </div>
      )}

      {error && <div className="alert alert--error">{error}</div>}
      {loading ? <Spinner /> : (
        <>
          {products.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state__icon">🔍</div>
              <div className="empty-state__title">{t('products.no_results')}</div>
              <div className="empty-state__desc">ลองเปลี่ยนคำค้นหาหรือล้างตัวกรอง</div>
            </div>
          ) : (
            <div className="card-grid">
              {products.map(p => {
                const activeVariants = p.variants?.filter(v => v.isActive) || [];
                const minPrice = activeVariants.length ? Math.min(...activeVariants.map(v => v.price)) : 0;
                const maxStock = Math.max(...(activeVariants.map(v => v.stockQuantity) || [0]));
                const stockStatus = getStockStatus(maxStock);
                const hasDiscount = activeVariants.some(v => v.compareAtPrice > v.price);
                const comparePrice = hasDiscount ? Math.min(...activeVariants.filter(v => v.compareAtPrice > v.price).map(v => v.compareAtPrice)) : 0;

                return (
                  <div key={p.id} className="product-card card--interactive" onClick={() => navigate('/product/' + p.id)}>
                    <div className="product-card__image">
                      🛍️
                      {stockStatus === 'out' && <span className="product-card__badge badge--out-of-stock">{t('products.out_of_stock')}</span>}
                      {stockStatus === 'low' && <span className="product-card__badge badge--low-stock">{t('products.low_stock')}</span>}
                      {hasDiscount && stockStatus !== 'out' && <span className="product-card__badge badge--campaign">SALE</span>}
                    </div>
                    <div className="product-card__body">
                      <div className="product-card__name">{p.name}</div>
                      <div className="product-card__price">
                        <span className="product-card__price-current">{formatPrice(minPrice)}</span>
                        {hasDiscount && <span className="product-card__price-compare">{formatPrice(comparePrice)}</span>}
                      </div>
                      <StockBadge qty={maxStock} t={t} />
                      <button
                        className="btn btn--primary btn--sm"
                        style={{ marginTop: 'auto' }}
                        onClick={(e) => handleAddToCart(p, e)}
                        disabled={stockStatus === 'out'}
                      >
                        {stockStatus === 'out' ? t('products.out_of_stock') : t('products.add_to_cart')}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="pagination">
            <button className="btn btn--secondary btn--sm" disabled={currentPage <= 1} onClick={() => setCurrentPage(p => p - 1)}>
              ← {t('products.previous')}
            </button>
            <span className="pagination__info">{t('products.page')} {currentPage} {t('products.of')} {totalPages}</span>
            <button className="btn btn--secondary btn--sm" disabled={currentPage >= totalPages} onClick={() => setCurrentPage(p => p + 1)}>
              {t('products.next')} →
            </button>
          </div>
        </>
      )}
    </div>
  );
};

// ─── 3. PRODUCT DETAIL PAGE ───────────────────────────────────────────────────
