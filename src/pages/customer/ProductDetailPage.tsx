import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { productsApi, cartApi } from '../../api';
import type { Product, ProductVariant } from '../../types';
import { useApp } from '../../context/AppContext';
import { getStockStatus, StockBadge } from '../../components/Badges';
import { Spinner } from '../../components/ui/Spinner';

export const ProductDetailPage: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { t, formatPrice, addToast } = useApp();

  const [product, setProduct] = useState<Product | null>(null);
  const [selectedAttrs, setSelectedAttrs] = useState<Record<string, string>>({});
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [addingToCart, setAddingToCart] = useState(false);
  const [error, setError] = useState('');

  // ── Fetch product ──
  useEffect(() => {
    if (id) fetchProduct(id);
  }, [id]);

  // ── Auto-select variant when attributes change ──
  useEffect(() => {
    if (!product?.variants) return;
    const match = product.variants.find(v =>
      Object.entries(selectedAttrs).every(
        ([k, val]) => String(v.attributes?.[k]) === String(val)
      )
    );
    setSelectedVariant(match || null);
  }, [selectedAttrs, product]);

  const fetchProduct = async (productId: string) => {
    setLoading(true);
    setError('');
    try {
      const res = await productsApi.get(productId);
      if (res.success && res.data) {
        setProduct(res.data);
        // Initialize with first option values
        const init: Record<string, string> = {};
        res.data.options?.forEach(opt => {
          if (opt.values?.length) init[opt.name] = opt.values[0];
        });
        setSelectedAttrs(init);
      }
    } catch (err: any) {
      setError(err.message || 'ไม่พบสินค้า');
    } finally {
      setLoading(false);
    }
  };

  const handleAddToCart = async () => {
    if (!selectedVariant) {
      addToast('warning', 'กรุณาเลือกตัวเลือกสินค้า');
      return;
    }
    if (selectedVariant.stockQuantity < quantity) {
      addToast('error', 'สินค้าไม่เพียงพอ');
      return;
    }
    setAddingToCart(true);
    try {
      await cartApi.add({ variantId: selectedVariant.id, quantity });
      addToast('success', `เพิ่ม "${product?.name}" ลงตะกร้า ${quantity} ชิ้น`);
    } catch (err: any) {
      addToast('error', err.message || 'ไม่สามารถเพิ่มสินค้าได้');
    } finally {
      setAddingToCart(false);
    }
  };

  if (loading) return <Spinner label={t('common.loading')} />;
  if (error || !product) {
    return (
      <div className="product-detail-error">
        <div className="alert alert--error">{error || 'ไม่พบสินค้า'}</div>
        <button className="btn btn--secondary" onClick={() => navigate('/products')}>
          ← กลับไปหน้าสินค้า
        </button>
      </div>
    );
  }

  const discount = selectedVariant && selectedVariant.compareAtPrice > selectedVariant.price
    ? Math.round(((selectedVariant.compareAtPrice - selectedVariant.price) / selectedVariant.compareAtPrice) * 100)
    : 0;

  return (
    <div className="product-detail">
      {/* Back button */}
      <button className="btn btn--ghost product-detail__back" onClick={() => navigate('/products')}>
        ← กลับ
      </button>

      <div className="product-detail__layout">
        {/* ── Left: Image ── */}
        <div className="product-detail__image-section">
          <div className="product-detail__image">
            {product.images && product.images.length > 0 ? (
              <img src={product.images[0].imageUrl} alt={product.name} className="product-detail__img" />
            ) : (
              <div className="product-detail__image-placeholder">🛍️</div>
            )}
            {discount > 0 && (
              <div className="product-card__discount-badge">-{discount}%</div>
            )}
          </div>
        </div>

        {/* ── Right: Info ── */}
        <div className="product-detail__info-section">
          <h1 className="product-detail__name">{product.name}</h1>

          {/* Description */}
          {product.description && (
            <p className="product-detail__description">{product.description}</p>
          )}

          {/* Price */}
          <div className="product-detail__pricing">
            {selectedVariant ? (
              <>
                <span className="product-detail__price">
                  {formatPrice(selectedVariant.price)}
                </span>
                {selectedVariant.compareAtPrice > selectedVariant.price && (
                  <span className="product-detail__compare-price">
                    {formatPrice(selectedVariant.compareAtPrice)}
                  </span>
                )}
                {discount > 0 && (
                  <span className="product-detail__discount-tag">ลด {discount}%</span>
                )}
              </>
            ) : (
              <span className="product-detail__price-range">
                {formatPrice(Math.min(...product.variants.map(v => v.price)))}
                {product.variants.length > 1 && (
                  <> — {formatPrice(Math.max(...product.variants.map(v => v.price)))}</>
                )}
              </span>
            )}
          </div>

          {/* SKU & Barcode */}
          <div className="product-detail__meta">
            <div className="product-detail__meta-item">
              <span className="product-detail__meta-label">SKU:</span>
              <span className="product-detail__meta-value">
                {selectedVariant?.sku || product.sku || '—'}
              </span>
            </div>
            {selectedVariant?.barcode && (
              <div className="product-detail__meta-item">
                <span className="product-detail__meta-label">Barcode:</span>
                <span className="product-detail__meta-value">{selectedVariant.barcode}</span>
              </div>
            )}
          </div>

          {/* Options / Variant Selection */}
          {product.options?.map(option => (
            <div key={option.name} className="product-detail__option">
              <label className="product-detail__option-label">
                {option.name}
              </label>
              <div className="product-detail__option-values">
                {option.values.map(val => {
                  const isSelected = selectedAttrs[option.name] === val;
                  // Check if this value leads to an available variant
                  const testAttrs = { ...selectedAttrs, [option.name]: val };
                  const matchingVariant = product.variants.find(v =>
                    Object.entries(testAttrs).every(
                      ([k, attrVal]) => String(v.attributes?.[k]) === String(attrVal)
                    )
                  );
                  const isAvailable = !!matchingVariant && matchingVariant.stockQuantity > 0;

                  return (
                    <button
                      key={val}
                      className={`product-detail__option-btn ${isSelected ? 'active' : ''} ${!isAvailable ? 'disabled' : ''}`}
                      onClick={() => setSelectedAttrs(prev => ({ ...prev, [option.name]: val }))}
                    >
                      {val}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}

          {/* Stock Status */}
          {selectedVariant && (
            <div className="product-detail__stock">
              <StockBadge qty={selectedVariant.stockQuantity} threshold={selectedVariant.lowStockThreshold} t={t} />
            </div>
          )}

          {/* Quantity + Add to Cart */}
          <div className="product-detail__actions">
            <div className="product-detail__quantity">
              <button
                className="product-detail__qty-btn"
                onClick={() => setQuantity(q => Math.max(1, q - 1))}
                disabled={quantity <= 1}
              >
                −
              </button>
              <input
                type="number"
                className="product-detail__qty-input"
                value={quantity}
                onChange={e => setQuantity(Math.max(1, Number(e.target.value) || 1))}
                min={1}
                max={selectedVariant?.stockQuantity || 99}
              />
              <button
                className="product-detail__qty-btn"
                onClick={() => setQuantity(q => q + 1)}
                disabled={!selectedVariant || quantity >= selectedVariant.stockQuantity}
              >
                +
              </button>
            </div>

            <button
              className="btn btn--primary btn--lg product-detail__add-to-cart"
              onClick={handleAddToCart}
              disabled={!selectedVariant || selectedVariant.stockQuantity === 0 || addingToCart}
            >
              {addingToCart ? '⏳ กำลังเพิ่ม...' :
               !selectedVariant ? 'กรุณาเลือกตัวเลือก' :
               selectedVariant.stockQuantity === 0 ? t('products.out_of_stock') :
               `🛒 ${t('products.add_to_cart')}`}
            </button>
          </div>

          {/* Quick navigate to cart */}
          <button
            className="btn btn--secondary product-detail__go-cart"
            onClick={() => navigate('/cart')}
          >
            🛒 ไปหน้าตะกร้า
          </button>
        </div>
      </div>
    </div>
  );
};
