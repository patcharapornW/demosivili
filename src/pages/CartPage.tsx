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


export const CartPage: React.FC = () => {
  const navigate = useNavigate();
  const params = useParams();
  const [searchParams] = useSearchParams();
  const [cart, setCart] = useState<CartResponse['data'] | null>(null);
  const [addresses, setAddresses] = useState<AddressCore[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState('');
  const [couponCode, setCouponCode] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'stripe' | 'slip'>('stripe');
  const [slipFile, setSlipFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [shippingType, setShippingType] = useState<'flat' | 'weight'>('flat');
  const [loading, setLoading] = useState(true);
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const { t, formatPrice, addToast } = useApp();

  useEffect(() => { fetchCartAndAddresses(); }, []);

  const fetchCartAndAddresses = async () => {
    setLoading(true);
    try {
      const [cartRes, addrRes] = await Promise.all([cartApi.get(), addressesApi.list()]);
      if (cartRes.success) setCart(cartRes.data);
      if (addrRes.success) {
        setAddresses(addrRes.data);
        const def = addrRes.data.find(a => a.isDefault);
        setSelectedAddressId(def?.id || addrRes.data[0]?.id || '');
      }
    } catch (err: any) { addToast('error', err.message); }
    finally { setLoading(false); }
  };

  const handleUpdateQty = async (variantId: string, newQty: number) => {
    if (newQty < 1) return;
    try {
      const res = await cartApi.update({ variantId, quantity: newQty });
      if (res.success) setCart(res.data);
    } catch (err: any) { addToast('error', err.message); }
  };

  const handleRemove = async (variantId: string) => {
    try {
      const res = await cartApi.remove(variantId);
      if (res.success) { setCart(res.data); addToast('info', 'ลบสินค้าออกจากตะกร้าแล้ว'); }
    } catch (err: any) { addToast('error', err.message); }
  };

  const handleCheckout = async () => {
    if (!selectedAddressId) { addToast('error', 'กรุณาเลือกที่อยู่จัดส่ง'); return; }
    if (!cart?.items.length) return;

    let paymentSlipUrl: string | undefined = undefined;
    if (paymentMethod === 'slip') {
      if (!slipFile) {
        addToast('error', 'กรุณาแนบรูปภาพหลักฐานการโอนเงิน (สลิป)');
        return;
      }
      setUploading(true);
      try {
        const ext = slipFile.name.split('.').pop()?.toLowerCase();
        let contentType: 'image/jpeg' | 'image/png' | 'image/webp' | 'image/avif' = 'image/jpeg';
        if (ext === 'png') contentType = 'image/png';
        else if (ext === 'webp') contentType = 'image/webp';
        else if (ext === 'avif') contentType = 'image/avif';

        const presignRes = await profileApi.uploadPresign({ contentType });
        if (presignRes.success) {
          const { presignedUrl, publicUrl } = presignRes.data;
          await fetch(presignedUrl, {
            method: 'PUT',
            headers: { 'Content-Type': contentType },
            body: slipFile
          });
          paymentSlipUrl = publicUrl;
        }
      } catch (err: any) {
        setUploading(false);
        addToast('error', 'อัพโหลดสลิปไม่สำเร็จ กรุณาลองใหม่');
        return;
      }
      setUploading(false);
    }

    setCheckoutLoading(true);
    try {
      const expectedItems = cart.items.map(i => ({ variantId: i.variantId, expectedPrice: i.promotionalPrice ?? i.price }));
      const res = await ordersApi.checkout({ 
        addressId: selectedAddressId, 
        couponCode: couponCode || undefined, 
        expectedItems,
        paymentMethod: paymentMethod === 'stripe' ? 'STRIPE' : 'SLIP',
        paymentSlipUrl
      });
      if (res.success && res.data) {
        if (paymentMethod === 'stripe' && (res.data as any).paymentUrl) {
           addToast('success', '✅ สร้างออเดอร์สำเร็จ! กำลังพาท่านไปหน้าชำระเงิน...');
           setTimeout(() => {
             window.location.href = (res.data as any).paymentUrl;
           }, 1000);
        } else {
           addToast('success', '✅ สั่งซื้อสำเร็จ! กำลังพาไปหน้าสถานะออเดอร์...');
           setTimeout(() => navigate(`/orders/${res.data.id}`), 1000);
        }
      }
    } catch (err: any) { addToast('error', err.message || 'Checkout failed'); }
    finally { setCheckoutLoading(false); }
  };

  if (loading) return <Spinner />;

  if (!cart?.items.length) {
    return (
      <div>
        <div className="page-header"><h1>{t('cart.title')}</h1></div>
        <div className="empty-state">
          <div className="empty-state__icon">🛒</div>
          <div className="empty-state__title">{t('cart.empty')}</div>
          <div className="empty-state__desc">เพิ่มสินค้าลงตะกร้าเพื่อเริ่มช้อปปิ้ง</div>
          <button className="btn btn--primary" onClick={() => navigate('/products')}>{t('cart.shop_now')}</button>
        </div>
      </div>
    );
  }

  const shippingFee = shippingType === 'flat' ? (cart.summary?.shippingFee || 50) : (cart.summary?.shippingFee || 0) + 20;

  return (
    <div>
      <div className="page-header"><h1>{t('cart.title')}</h1></div>
      <div className="cart-layout">
        {/* Items */}
        <div>
          <div className="card">
            {cart.items.map(item => (
              <div key={item.variantId} className="cart-item">
                <div className="cart-item__image">
                  {item.imageUrl ? <img src={item.imageUrl} alt={item.name} style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 'var(--radius-sm)' }} /> : '🛍️'}
                </div>
                <div className="cart-item__info">
                  <div className="cart-item__name">{item.name || 'Unknown Product'}</div>
                  <div className="cart-item__sku" style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>ID: {item.variantId.substring(0, 8)}...</div>
                  {item.promotionalPrice && (
                    <div className="cart-item__promo-tag" style={{ fontSize: 'var(--text-xs)', color: 'var(--clr-primary-600)', fontWeight: 600, marginTop: '2px' }}>
                      🔥 Flash Sale
                    </div>
                  )}
                </div>
                <div className="qty-control" style={{ transform: 'scale(0.85)' }}>
                  <button onClick={() => handleUpdateQty(item.variantId, item.quantity - 1)}>−</button>
                  <span>{item.quantity}</span>
                  <button onClick={() => handleUpdateQty(item.variantId, item.quantity + 1)}>+</button>
                </div>
                <div className="cart-item__price">
                  {item.promotionalPrice ? (
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
                      <span style={{ fontSize: 'var(--text-sm)', fontWeight: 700, color: 'var(--clr-primary-600)' }}>{formatPrice(item.totalPrice)}</span>
                      <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', textDecoration: 'line-through' }}>{formatPrice(item.price * item.quantity)}</span>
                    </div>
                  ) : (
                    formatPrice(item.totalPrice)
                  )}
                </div>
                <button className="btn btn--ghost btn--icon-only" onClick={() => handleRemove(item.variantId)} style={{ color: 'var(--clr-danger-500)' }}>🗑️</button>
              </div>
            ))}
          </div>
        </div>

        {/* Summary */}
        <div>
          <div className="order-summary-card">
            <h3>{t('cart.order_summary')}</h3>

            <div className="summary-row">
              <span className="summary-row__label">{t('cart.subtotal')}</span>
              <span className="summary-row__value">{formatPrice(cart.summary?.subtotal || 0)}</span>
            </div>
            {(cart.summary?.discount || 0) > 0 && (
              <div className="summary-row">
                <span className="summary-row__label" style={{ color: 'var(--clr-success-600)' }}>{t('cart.discount')}</span>
                <span className="summary-row__value" style={{ color: 'var(--clr-success-600)' }}>-{formatPrice(cart.summary?.discount || 0)}</span>
              </div>
            )}
            <div className="summary-row">
              <span className="summary-row__label">{t('cart.shipping')}</span>
              <span className="summary-row__value">{formatPrice(shippingFee)}</span>
            </div>
            <div className="summary-row summary-row--total">
              <span className="summary-row__label">{t('cart.total')}</span>
              <span className="summary-row__value">{formatPrice((cart.summary?.total || 0) + shippingFee - (cart.summary?.shippingFee || 0))}</span>
            </div>

            {/* Promo Code */}
            <div style={{ marginTop: 'var(--space-5)' }}>
              <label className="form-label">{t('cart.promo_code')}</label>
              <div className="promo-input-row">
                <input className="form-control" placeholder="SUMMER25" value={couponCode} onChange={e => setCouponCode(e.target.value)} />
                <button className="btn btn--secondary">{t('cart.apply')}</button>
              </div>
            </div>

            {/* Shipping Type */}
            <div style={{ margin: 'var(--space-4) 0' }}>
              <label className="form-label">{t('cart.shipping')}</label>
              <div className="flex gap-2 mt-4">
                {(['flat', 'weight'] as const).map(type => (
                  <button
                    key={type}
                    className={`btn btn--sm ${shippingType === type ? 'btn--primary' : 'btn--secondary'}`}
                    onClick={() => setShippingType(type)}
                    style={{ flex: 1 }}
                  >
                    {type === 'flat' ? `📦 ${t('cart.shipping_flat')}` : `⚖️ ${t('cart.shipping_weight')}`}
                  </button>
                ))}
              </div>
            </div>

            {/* Address */}
            <div className="form-group" style={{ marginBottom: 'var(--space-4)' }}>
              <label className="form-label">{t('cart.address')}</label>
              {addresses.length === 0 ? (
                <div className="alert alert--warning" style={{ marginBottom: 0 }}>
                  ไม่พบที่อยู่{' '}
                  <button className="btn btn--sm btn--secondary" onClick={() => navigate('/profile')}>
                    {t('cart.add_address')}
                  </button>
                </div>
              ) : (
                <select className="form-control" value={selectedAddressId} onChange={e => setSelectedAddressId(e.target.value)}>
                  {addresses.map(a => (
                    <option key={a.id} value={a.id}>
                      {a.receiverName} – {a.addressLine1}, {a.province} {a.isDefault ? '★' : ''}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {/* Payment */}
            <div style={{ marginBottom: 'var(--space-5)' }}>
              <label className="form-label">{t('cart.payment_method')}</label>
              <div className="payment-options">
                <div className={`payment-option${paymentMethod === 'stripe' ? ' selected' : ''}`} onClick={() => setPaymentMethod('stripe')}>
                  <span className="payment-option__icon">💳</span>
                  <div className="payment-option__text">
                    <div className="payment-option__title">Stripe (Credit/Debit Card)</div>
                    <div className="payment-option__desc">ชำระผ่านบัตรเครดิต ปลอดภัยด้วย Stripe</div>
                  </div>
                  <div className="payment-option__radio" />
                </div>
                <div className={`payment-option${paymentMethod === 'slip' ? ' selected' : ''}`} onClick={() => setPaymentMethod('slip')}>
                  <span className="payment-option__icon">📄</span>
                  <div className="payment-option__text">
                    <div className="payment-option__title">โอนเงินผ่านธนาคาร (Slip)</div>
                    <div className="payment-option__desc">แนบสลิปหลักฐานการโอนเงิน</div>
                  </div>
                  <div className="payment-option__radio" />
                </div>
              </div>
              
              {paymentMethod === 'slip' && (
                <div style={{ marginTop: 'var(--space-3)', padding: 'var(--space-3)', background: 'var(--clr-neutral-100)', borderRadius: 'var(--radius-md)' }}>
                   <p style={{ fontSize: 'var(--text-sm)', marginBottom: 'var(--space-2)' }}>กรุณาโอนเงินเข้าบัญชี: <strong>กสิกรไทย 123-4-56789-0</strong> ชื่อบัญชี: <strong>บริษัท เดโม่ จำกัด</strong></p>
                   <input type="file" accept="image/png, image/jpeg, image/webp" onChange={e => setSlipFile(e.target.files?.[0] || null)} className="form-control" />
                   {slipFile && <p style={{ fontSize: 'var(--text-xs)', color: 'var(--clr-success-600)', marginTop: 'var(--space-1)' }}>เลือกไฟล์: {slipFile.name}</p>}
                </div>
              )}
            </div>

            <button
              className="btn btn--primary btn--full btn--lg"
              onClick={handleCheckout}
              disabled={checkoutLoading || uploading || addresses.length === 0}
            >
              {checkoutLoading || uploading ? '⏳ กำลังดำเนินการ...' : `🔒 ${t('cart.place_order')}`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// ─── 5. PROFILE & ADDRESS PAGE ────────────────────────────────────────────────
