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
import { OrderStatusBadge, ProductStatusBadge, getStockStatus, StockBadge } from '../components/Badges';
import ShopBuilder from '../components/ShopBuilder';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';

// Simple Spinner (originally in AppContext or elsewhere, let's just create a dummy one or import if it exists)
const Spinner = () => <div className="spinner">Loading...</div>;


export const ProductDetailPage: React.FC = () => {
  const navigate = useNavigate();
  const params = useParams();
  const [searchParams] = useSearchParams();
  const [product, setProduct] = useState<Product | null>(null);
  const [selectedAttrs, setSelectedAttrs] = useState<Record<string, string>>({});
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { t, formatPrice, addToast } = useApp();

  useEffect(() => { if (params.id) fetchProduct(params.id); }, [params]);

  useEffect(() => {
    if (!product?.variants) return;
    const match = product.variants.find(v =>
      Object.entries(selectedAttrs).every(([k, val]) => String(v.attributes?.[k]) === String(val))
    );
    setSelectedVariant(match || null);
  }, [selectedAttrs, product]);

  const fetchProduct = async (id: string) => {
    setLoading(true);
    try {
      const res = await productsApi.get(id);
      if (res.success) {
        setProduct(res.data);
        const init: Record<string, string> = {};
        res.data.options?.forEach(opt => { if (opt.values?.length) init[opt.name] = opt.values[0]; });
        setSelectedAttrs(init);
      }
    } catch (err: any) { setError(err.message); }
    finally { setLoading(false); }
  };

  const handleAddToCart = async () => {
    if (!selectedVariant) return;
    try {
      await cartApi.add({ variantId: selectedVariant.id, quantity });
      addToast('success', `เพิ่ม "${product?.name}" ลงตะกร้า ${quantity} ชิ้น`);
    } catch (err: any) { addToast('error', err.message || 'ไม่สามารถเพิ่มสินค้าได้'); }
  };

  if (loading) return <Spinner />;
  if (!product) return <div className="alert alert--error">{error || 'Product not found'}</div>;

  const stockStatus = selectedVariant ? getStockStatus(selectedVariant.stockQuantity, selectedVariant.lowStockThreshold) : null;

  return (
    <div>
      <button className="btn btn--ghost mb-6" onClick={() => navigate('/products')}>
        ← {t('common.back')}
      </button>

      {error && <div className="alert alert--error">{error}</div>}

      <div className="product-detail-grid">
        {/* Gallery */}
        <div className="product-gallery">🛍️</div>

        {/* Info */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', marginBottom: 'var(--space-2)' }}>
              <ProductStatusBadge status={product.status} />
              {product.categoryId && <span className="badge badge--draft">Cat #{product.categoryId}</span>}
            </div>
            <h1 style={{ fontSize: 'var(--text-3xl)', marginBottom: 'var(--space-2)' }}>{product.name}</h1>
          </div>

          {/* Price */}
          {selectedVariant && (
            <div>
              <div className="product-card__price">
                <span style={{ fontFamily: 'Outfit', fontSize: 'var(--text-4xl)', fontWeight: 800, color: 'var(--clr-primary-600)' }}>
                  {formatPrice(selectedVariant.price)}
                </span>
                {selectedVariant.compareAtPrice > selectedVariant.price && (
                  <span style={{ fontSize: 'var(--text-xl)', color: 'var(--text-muted)', textDecoration: 'line-through' }}>
                    {formatPrice(selectedVariant.compareAtPrice)}
                  </span>
                )}
              </div>
              <StockBadge qty={selectedVariant.stockQuantity} threshold={selectedVariant.lowStockThreshold} t={t} />
              <p style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', marginTop: 'var(--space-1)' }}>
                SKU: {selectedVariant.sku}
              </p>
            </div>
          )}

          {/* Description */}
          {product.description && (
            <div style={{ marginTop: 'var(--space-2)' }}>
              <h3 style={{ fontSize: 'var(--text-lg)', marginBottom: 'var(--space-2)' }}>{t('products.description') || 'รายละเอียดสินค้า'}</h3>
              <p style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)', lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>
                {product.description}
              </p>
            </div>
          )}

          {/* Options */}
          {product.options?.map(opt => (
            <div className="form-group" key={opt.name}>
              <label className="form-label" style={{ textTransform: 'capitalize' }}>{opt.name}</label>
              <div className="option-selector">
                {opt.values.map(val => (
                  <button
                    key={val}
                    className={`option-chip${selectedAttrs[opt.name] === val ? ' selected' : ''}`}
                    onClick={() => setSelectedAttrs(prev => ({ ...prev, [opt.name]: val }))}
                  >
                    {val}
                  </button>
                ))}
              </div>
            </div>
          ))}

          {/* Quantity + Add to Cart */}
          {selectedVariant && stockStatus !== 'out' && (
            <div className="form-group">
              <label className="form-label">จำนวน</label>
              <div className="flex items-center gap-4">
                <div className="qty-control">
                  <button onClick={() => setQuantity(q => Math.max(1, q - 1))}>−</button>
                  <span>{quantity}</span>
                  <button onClick={() => setQuantity(q => Math.min(selectedVariant.stockQuantity, q + 1))}>+</button>
                </div>
                <button className="btn btn--primary btn--lg" onClick={handleAddToCart} style={{ flex: 1 }}>
                  🛒 {t('products.add_to_cart')}
                </button>
              </div>
            </div>
          )}

          {stockStatus === 'out' && (
            <div className="alert alert--warning">สินค้าหมดสต๊อก — กรุณาเลือกตัวเลือกอื่น</div>
          )}

          {!selectedVariant && product.options?.length > 0 && (
            <div className="alert alert--info">กรุณาเลือกตัวเลือกสินค้าให้ครบก่อนเพิ่มลงตะกร้า</div>
          )}

          {/* Variant Summary */}
          <div className="card" style={{ borderRadius: 'var(--radius-lg)' }}>
            <div className="card-body">
              <h4 style={{ marginBottom: 'var(--space-4)', fontSize: 'var(--text-base)' }}>ตัวเลือกสินค้าทั้งหมด</h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
                {product.variants?.slice(0, 5).map(v => (
                  <div key={v.id} className="flex items-center justify-between" style={{ fontSize: 'var(--text-sm)' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>
                      {Object.entries(v.attributes || {}).filter(([,val]) => val).map(([k,val]) => `${k}: ${val}`).join(' / ') || v.sku}
                    </span>
                    <div className="flex items-center gap-4">
                      <span style={{ fontWeight: 700 }}>{formatPrice(v.price)}</span>
                      <StockBadge qty={v.stockQuantity} t={t} />
                    </div>
                  </div>
                ))}
                {(product.variants?.length || 0) > 5 && (
                  <p style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
                    +{product.variants.length - 5} ตัวเลือกเพิ่มเติม
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// ─── 4. CART & CHECKOUT PAGE ──────────────────────────────────────────────────
