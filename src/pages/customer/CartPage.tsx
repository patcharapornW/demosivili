import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { cartApi } from '../../api';
import type { CartResponse } from '../../types';
import { useApp } from '../../context/AppContext';
import { Spinner } from '../../components/ui/Spinner';
import { EmptyState } from '../../components/ui/EmptyState';

export const CartPage: React.FC = () => {
  const navigate = useNavigate();
  const { t, formatPrice, addToast } = useApp();

  const [cart, setCart] = useState<CartResponse['data'] | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchCart();
  }, []);

  const fetchCart = async () => {
    setLoading(true);
    try {
      const res = await cartApi.get();
      if (res.success) setCart(res.data);
    } catch (err: any) {
      addToast('error', err.message || 'ไม่สามารถโหลดตะกร้าได้');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateQty = async (variantId: string, newQty: number) => {
    if (newQty < 1) return;
    try {
      const res = await cartApi.update({ variantId, quantity: newQty });
      if (res.success) setCart(res.data);
    } catch (err: any) {
      addToast('error', err.message || 'ไม่สามารถอัปเดตจำนวนได้');
    }
  };

  const handleRemove = async (variantId: string) => {
    try {
      const res = await cartApi.remove(variantId);
      if (res.success) {
        setCart(res.data);
        addToast('info', 'ลบสินค้าออกจากตะกร้าแล้ว');
      }
    } catch (err: any) {
      addToast('error', err.message);
    }
  };

  if (loading) return <Spinner label={t('common.loading')} />;

  if (!cart?.items.length) {
    return (
      <EmptyState
        icon="🛒"
        title={t('cart.empty')}
        description="เริ่มเลือกสินค้าที่คุณชอบได้เลย"
        actionLabel={t('cart.shop_now')}
        onAction={() => navigate('/products')}
      />
    );
  }

  return (
    <div className="customer-cart">
      <div className="page-header">
        <h1>{t('cart.title')}</h1>
        <span className="customer-cart__count">{cart.items.length} รายการ</span>
      </div>

      <div className="customer-cart__layout">
        {/* ── Cart Items ── */}
        <div className="customer-cart__items">
          {cart.items.map(item => (
            <div key={item.variantId} className={`cart-item ${item.isOutOfStock ? 'cart-item--oos' : ''}`}>
              {/* Image placeholder */}
              <div className="cart-item__image">
                {item.imageUrl ? (
                  <img src={item.imageUrl} alt={item.name} />
                ) : (
                  <div className="cart-item__image-placeholder">🛍️</div>
                )}
              </div>

              {/* Info */}
              <div className="cart-item__info">
                <h3 className="cart-item__name">{item.name}</h3>
                <div className="cart-item__pricing">
                  {item.promotionalPrice && item.promotionalPrice < item.price ? (
                    <>
                      <span className="cart-item__promo-price">{formatPrice(item.promotionalPrice)}</span>
                      <span className="cart-item__original-price">{formatPrice(item.price)}</span>
                    </>
                  ) : (
                    <span className="cart-item__promo-price">{formatPrice(item.price)}</span>
                  )}
                </div>
                {item.isOutOfStock && (
                  <span className="cart-item__oos-badge">สินค้าหมด</span>
                )}
              </div>

              {/* Quantity */}
              <div className="cart-item__quantity">
                <button
                  className="cart-item__qty-btn"
                  onClick={() => handleUpdateQty(item.variantId, item.quantity - 1)}
                  disabled={item.quantity <= 1}
                >
                  −
                </button>
                <span className="cart-item__qty-value">{item.quantity}</span>
                <button
                  className="cart-item__qty-btn"
                  onClick={() => handleUpdateQty(item.variantId, item.quantity + 1)}
                >
                  +
                </button>
              </div>

              {/* Line total */}
              <div className="cart-item__total">
                {formatPrice(item.totalPrice)}
              </div>

              {/* Remove */}
              <button
                className="cart-item__remove"
                onClick={() => handleRemove(item.variantId)}
                title="ลบสินค้า"
              >
                🗑️
              </button>
            </div>
          ))}
        </div>

        {/* ── Summary Sidebar ── */}
        <div className="customer-cart__summary">
          <div className="cart-summary-card">
            <h3 className="cart-summary-card__title">{t('cart.order_summary')}</h3>

            <div className="cart-summary-card__row">
              <span>{t('cart.subtotal')}</span>
              <span>{formatPrice(cart.summary.subtotal)}</span>
            </div>
            {cart.summary.discount > 0 && (
              <div className="cart-summary-card__row cart-summary-card__row--discount">
                <span>{t('cart.discount')}</span>
                <span>-{formatPrice(cart.summary.discount)}</span>
              </div>
            )}
            <div className="cart-summary-card__row">
              <span>{t('cart.shipping')}</span>
              <span>{cart.summary.shippingFee === 0 ? 'ฟรี' : formatPrice(cart.summary.shippingFee)}</span>
            </div>

            <div className="cart-summary-card__divider" />

            <div className="cart-summary-card__row cart-summary-card__row--total">
              <span>{t('cart.total')}</span>
              <span>{formatPrice(cart.summary.total)}</span>
            </div>

            <button
              className="btn btn--primary btn--lg cart-summary-card__checkout"
              onClick={() => navigate('/checkout')}
              disabled={cart.items.some(i => i.isOutOfStock)}
            >
              ดำเนินการสั่งซื้อ →
            </button>

            <button
              className="btn btn--ghost cart-summary-card__continue"
              onClick={() => navigate('/products')}
            >
              ← เลือกซื้อสินค้าเพิ่ม
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
