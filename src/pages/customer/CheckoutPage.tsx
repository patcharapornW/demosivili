import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { cartApi, addressesApi, ordersApi, profileApi } from '../../api';
import type { CartResponse, AddressCore, AddressRequest } from '../../types';
import { useApp } from '../../context/AppContext';
import { Spinner } from '../../components/ui/Spinner';

type PaymentMethod = 'stripe' | 'slip' | 'qr_promptpay' | 'mobile_banking';
type ShippingMethod = 'standard' | 'express';

export const CheckoutPage: React.FC = () => {
  const navigate = useNavigate();
  const { t, formatPrice, addToast } = useApp();

  const [cart, setCart] = useState<CartResponse['data'] | null>(null);
  const [addresses, setAddresses] = useState<AddressCore[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('credit_card');
  const [shippingMethod, setShippingMethod] = useState<ShippingMethod>('standard');
  const [couponCode, setCouponCode] = useState('');
  const [loading, setLoading] = useState(true);
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [showAddAddress, setShowAddAddress] = useState(false);
  const [slipFile, setSlipFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  // ── New address form ──
  const [newAddress, setNewAddress] = useState<AddressRequest>({
    receiverName: '',
    receiverPhone: '',
    addressLine1: '',
    subDistrict: '',
    district: '',
    province: '',
    postalCode: '',
    isDefault: false,
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [cartRes, addrRes] = await Promise.all([cartApi.get(), addressesApi.list()]);
      if (cartRes.success) setCart(cartRes.data);
      if (addrRes.success) {
        setAddresses(addrRes.data);
        const def = addrRes.data.find(a => a.isDefault);
        setSelectedAddressId(def?.id || addrRes.data[0]?.id || '');
      }
    } catch (err: any) {
      addToast('error', err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await addressesApi.create(newAddress);
      if (res.success) {
        setAddresses(prev => [...prev, res.data]);
        setSelectedAddressId(res.data.id);
        setShowAddAddress(false);
        setNewAddress({
          receiverName: '', receiverPhone: '', addressLine1: '',
          subDistrict: '', district: '', province: '', postalCode: '', isDefault: false,
        });
        addToast('success', 'เพิ่มที่อยู่แล้ว');
      }
    } catch (err: any) {
      addToast('error', err.message || 'ไม่สามารถเพิ่มที่อยู่ได้');
    }
  };

  const handleCheckout = async () => {
    if (!selectedAddressId) {
      addToast('error', 'กรุณาเลือกที่อยู่จัดส่ง');
      return;
    }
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
      const expectedItems = cart.items.map(i => ({
        variantId: i.variantId,
        expectedPrice: i.promotionalPrice ?? i.price,
      }));
      let pmStr = paymentMethod === 'stripe' ? 'STRIPE' : paymentMethod === 'slip' ? 'SLIP' : paymentMethod;
      const res = await ordersApi.checkout({
        addressId: selectedAddressId,
        couponCode: couponCode || undefined,
        expectedItems,
        paymentMethod: pmStr,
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
           setTimeout(() => navigate(`/order/${res.data.id}`), 1000);
        }
      }
    } catch (err: any) {
      addToast('error', err.message || 'ไม่สามารถสั่งซื้อได้');
    } finally {
      setCheckoutLoading(false);
    }
  };

  if (loading) return <Spinner label="กำลังโหลดข้อมูล..." />;

  if (!cart?.items.length) {
    navigate('/cart');
    return null;
  }

  const selectedAddress = addresses.find(a => a.id === selectedAddressId);

  return (
    <div className="checkout-page">
      <button className="btn btn--ghost" onClick={() => navigate('/cart')}>
        ← กลับไปตะกร้า
      </button>

      <h1 className="checkout-page__title">สั่งซื้อสินค้า</h1>

      <div className="checkout-page__layout">
        {/* ── Left Column ── */}
        <div className="checkout-page__main">
          {/* ── 1. Shipping Address ── */}
          <section className="checkout-section">
            <h2 className="checkout-section__title">📍 {t('cart.address')}</h2>

            {addresses.length > 0 ? (
              <div className="checkout-addresses">
                {addresses.map(addr => (
                  <label
                    key={addr.id}
                    className={`checkout-address-card ${selectedAddressId === addr.id ? 'active' : ''}`}
                  >
                    <input
                      type="radio"
                      name="address"
                      value={addr.id}
                      checked={selectedAddressId === addr.id}
                      onChange={() => setSelectedAddressId(addr.id)}
                    />
                    <div className="checkout-address-card__body">
                      <div className="checkout-address-card__name">
                        {addr.receiverName}
                        {addr.isDefault && <span className="checkout-address-card__default">Default</span>}
                      </div>
                      <div className="checkout-address-card__phone">{addr.receiverPhone}</div>
                      <div className="checkout-address-card__detail">
                        {addr.addressLine1}
                        {addr.addressLine2 && `, ${addr.addressLine2}`}
                        , {addr.subDistrict}, {addr.district}, {addr.province} {addr.postalCode}
                      </div>
                    </div>
                  </label>
                ))}
              </div>
            ) : (
              <p className="checkout-section__empty">ยังไม่มีที่อยู่จัดส่ง</p>
            )}

            <button
              className="btn btn--secondary btn--sm"
              onClick={() => setShowAddAddress(!showAddAddress)}
            >
              {showAddAddress ? '✕ ยกเลิก' : `+ ${t('cart.add_address')}`}
            </button>

            {/* ── Add Address Form ── */}
            {showAddAddress && (
              <form className="checkout-add-address" onSubmit={handleAddAddress}>
                <div className="checkout-add-address__grid">
                  <div className="form-group">
                    <label className="form-label">ชื่อผู้รับ *</label>
                    <input className="form-control" required value={newAddress.receiverName}
                      onChange={e => setNewAddress(p => ({ ...p, receiverName: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">เบอร์โทร *</label>
                    <input className="form-control" required value={newAddress.receiverPhone}
                      onChange={e => setNewAddress(p => ({ ...p, receiverPhone: e.target.value }))} />
                  </div>
                  <div className="form-group form-group--full">
                    <label className="form-label">ที่อยู่ *</label>
                    <input className="form-control" required value={newAddress.addressLine1}
                      onChange={e => setNewAddress(p => ({ ...p, addressLine1: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">แขวง/ตำบล *</label>
                    <input className="form-control" required value={newAddress.subDistrict}
                      onChange={e => setNewAddress(p => ({ ...p, subDistrict: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">เขต/อำเภอ *</label>
                    <input className="form-control" required value={newAddress.district}
                      onChange={e => setNewAddress(p => ({ ...p, district: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">จังหวัด *</label>
                    <input className="form-control" required value={newAddress.province}
                      onChange={e => setNewAddress(p => ({ ...p, province: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">รหัสไปรษณีย์ *</label>
                    <input className="form-control" required maxLength={5} value={newAddress.postalCode}
                      onChange={e => setNewAddress(p => ({ ...p, postalCode: e.target.value }))} />
                  </div>
                </div>
                <button type="submit" className="btn btn--primary btn--sm">
                  บันทึกที่อยู่
                </button>
              </form>
            )}
          </section>

          {/* ── 2. Shipping Method ── */}
          <section className="checkout-section">
            <h2 className="checkout-section__title">🚚 เลือกการจัดส่ง</h2>
            <div className="checkout-shipping-options">
              <label className={`checkout-option-card ${shippingMethod === 'standard' ? 'active' : ''}`}>
                <input type="radio" name="shipping" value="standard"
                  checked={shippingMethod === 'standard'}
                  onChange={() => setShippingMethod('standard')} />
                <div className="checkout-option-card__body">
                  <div className="checkout-option-card__icon">📦</div>
                  <div>
                    <div className="checkout-option-card__title">จัดส่งมาตรฐาน</div>
                    <div className="checkout-option-card__desc">3-5 วันทำการ</div>
                  </div>
                  <div className="checkout-option-card__price">ฟรี</div>
                </div>
              </label>
              <label className={`checkout-option-card ${shippingMethod === 'express' ? 'active' : ''}`}>
                <input type="radio" name="shipping" value="express"
                  checked={shippingMethod === 'express'}
                  onChange={() => setShippingMethod('express')} />
                <div className="checkout-option-card__body">
                  <div className="checkout-option-card__icon">⚡</div>
                  <div>
                    <div className="checkout-option-card__title">จัดส่งด่วน</div>
                    <div className="checkout-option-card__desc">1-2 วันทำการ</div>
                  </div>
                  <div className="checkout-option-card__price">฿59</div>
                </div>
              </label>
            </div>
          </section>

          {/* ── 3. Payment Method ── */}
          <section className="checkout-section">
            <h2 className="checkout-section__title">💳 {t('cart.payment_method')}</h2>
            <div className="checkout-payment-options">
              {/* Stripe */}
              <label className={`checkout-option-card ${paymentMethod === 'stripe' ? 'active' : ''}`}>
                <input type="radio" name="payment" value="stripe"
                  checked={paymentMethod === 'stripe'}
                  onChange={() => setPaymentMethod('stripe')} />
                <div className="checkout-option-card__body">
                  <div className="checkout-option-card__icon">💳</div>
                  <div>
                    <div className="checkout-option-card__title">Stripe (Credit/Debit Card)</div>
                    <div className="checkout-option-card__desc">ชำระผ่านบัตรเครดิต ปลอดภัยด้วย Stripe</div>
                  </div>
                </div>
              </label>

              {/* Slip */}
              <label className={`checkout-option-card ${paymentMethod === 'slip' ? 'active' : ''}`}>
                <input type="radio" name="payment" value="slip"
                  checked={paymentMethod === 'slip'}
                  onChange={() => setPaymentMethod('slip')} />
                <div className="checkout-option-card__body">
                  <div className="checkout-option-card__icon">📄</div>
                  <div>
                    <div className="checkout-option-card__title">โอนเงินผ่านธนาคาร (Slip)</div>
                    <div className="checkout-option-card__desc">แนบสลิปหลักฐานการโอนเงิน</div>
                  </div>
                </div>
              </label>
            </div>

            {paymentMethod === 'stripe' && (
              <div className="checkout-payment-detail">
                <p className="checkout-payment-note">🔒 ระบบจะพาคุณไปยังหน้าชำระเงินของ Stripe หลังจากกดยืนยันสั่งซื้อ</p>
              </div>
            )}

            {paymentMethod === 'slip' && (
              <div className="checkout-payment-detail">
                <p className="checkout-payment-note">กรุณาโอนเงินเข้าบัญชี: <strong>กสิกรไทย 123-4-56789-0</strong> ชื่อบัญชี: <strong>บริษัท เดโม่ จำกัด</strong></p>
                <input type="file" accept="image/png, image/jpeg, image/webp" onChange={e => setSlipFile(e.target.files?.[0] || null)} className="form-control" style={{marginTop: '12px'}} />
                {slipFile && <p style={{ fontSize: 'var(--text-xs)', color: 'var(--clr-success-600)', marginTop: '8px' }}>เลือกไฟล์: {slipFile.name}</p>}
              </div>
            )}
          </section>

          {/* ── 4. Coupon ── */}
          <section className="checkout-section">
            <h2 className="checkout-section__title">🏷️ {t('cart.promo_code')}</h2>
            <div className="checkout-coupon">
              <input
                className="form-control"
                placeholder="กรอกรหัสส่วนลด..."
                value={couponCode}
                onChange={e => setCouponCode(e.target.value)}
              />
              <button
                className="btn btn--secondary"
                onClick={() => addToast('info', 'ระบบจะใช้คูปองเมื่อยืนยันสั่งซื้อ')}
                disabled={!couponCode}
              >
                {t('cart.apply')}
              </button>
            </div>
          </section>
        </div>

        {/* ── Right Column: Order Summary ── */}
        <div className="checkout-page__sidebar">
          <div className="checkout-summary">
            <h3 className="checkout-summary__title">{t('cart.order_summary')}</h3>

            {/* Items */}
            <div className="checkout-summary__items">
              {cart.items.map(item => (
                <div key={item.variantId} className="checkout-summary__item">
                  <div className="checkout-summary__item-info">
                    <span className="checkout-summary__item-name">{item.name}</span>
                    <span className="checkout-summary__item-qty">×{item.quantity}</span>
                  </div>
                  <span className="checkout-summary__item-price">{formatPrice(item.totalPrice)}</span>
                </div>
              ))}
            </div>

            <div className="checkout-summary__divider" />

            {/* Totals */}
            <div className="checkout-summary__row">
              <span>{t('cart.subtotal')}</span>
              <span>{formatPrice(cart.summary.subtotal)}</span>
            </div>
            {cart.summary.discount > 0 && (
              <div className="checkout-summary__row checkout-summary__row--discount">
                <span>{t('cart.discount')}</span>
                <span>-{formatPrice(cart.summary.discount)}</span>
              </div>
            )}
            <div className="checkout-summary__row">
              <span>{t('cart.shipping')}</span>
              <span>{shippingMethod === 'express' ? '฿59' : 'ฟรี'}</span>
            </div>

            <div className="checkout-summary__divider" />

            <div className="checkout-summary__row checkout-summary__row--total">
              <span>{t('cart.total')}</span>
              <span>
                {formatPrice(cart.summary.total + (shippingMethod === 'express' ? 59 : 0))}
              </span>
            </div>

            {/* Shipping address preview */}
            {selectedAddress && (
              <div className="checkout-summary__address">
                <div className="checkout-summary__address-label">📍 จัดส่งถึง:</div>
                <div className="checkout-summary__address-name">{selectedAddress.receiverName}</div>
                <div className="checkout-summary__address-detail">
                  {selectedAddress.addressLine1}, {selectedAddress.subDistrict},
                  {selectedAddress.district}, {selectedAddress.province} {selectedAddress.postalCode}
                </div>
              </div>
            )}

            {/* Confirm Button */}
            <button
              className="btn btn--primary btn--lg checkout-summary__confirm"
              onClick={handleCheckout}
              disabled={checkoutLoading || uploading || !selectedAddressId || (paymentMethod === 'slip' && !slipFile)}
            >
              {checkoutLoading || uploading ? '⏳ กำลังดำเนินการ...' : '✅ ยืนยันสั่งซื้อ'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
