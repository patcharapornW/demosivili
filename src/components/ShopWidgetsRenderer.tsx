import React, { useState, useEffect } from 'react';
import type { Product, AdminCoupon, AdminCategory } from '../types';
import { useApp } from '../context/AppContext';

export type WidgetType =
  | 'hero_banner'
  | 'single_image'
  | 'product_highlights'
  | 'shop_categories'
  | 'shop_vouchers';

export interface HeroBannerSlide {
  id: string;
  imageUrl: string;
  title: string;
  subtitle: string;
  linkUrl: string;
  btnLabel: string;
  bgColor: string;
}

export interface ShopWidget {
  id: string;
  type: WidgetType;
  config: {
    // hero_banner
    slides?: HeroBannerSlide[];
    autoPlay?: boolean;
    // single_image
    imageUrl?: string;
    linkUrl?: string;
    altText?: string;
    // product_highlights
    title?: string;
    mode?: 'auto' | 'manual';
    autoType?: 'bestseller' | 'newest';
    productIds?: string[];
    maxDisplay?: number;
    // shop_categories
    showCategoryCount?: boolean;
    categoryTitle?: string;
    // shop_vouchers
    voucherTitle?: string;
    maxVouchers?: number;
  };
}

export function HeroBannerPreview({ widget, isMobile }: { widget: ShopWidget; isMobile: boolean }) {
  const [activeSlide, setActiveSlide] = useState(0);
  const slides = widget.config.slides || [];

  useEffect(() => {
    if (!widget.config.autoPlay || slides.length <= 1) return;
    const t = setInterval(() => setActiveSlide(i => (i + 1) % slides.length), 3000);
    return () => clearInterval(t);
  }, [slides.length, widget.config.autoPlay]);

  if (!slides.length) return (
    <div style={{ background: 'var(--clr-gray-100)', height: isMobile ? 160 : 280, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 'var(--radius-md)', color: 'var(--text-muted)' }}>
      ยังไม่มีสไลด์ — เพิ่มสไลด์ด้านขวา
    </div>
  );

  const s = slides[activeSlide];
  return (
    <div style={{ position: 'relative', borderRadius: 'var(--radius-md)', overflow: 'hidden', height: isMobile ? 180 : 300 }}>
      <div style={{ width: '100%', height: '100%', background: s.imageUrl ? `url(${s.imageUrl}) center/cover` : s.bgColor, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 8, padding: '2rem', textAlign: 'center', transition: 'all 0.5s ease' }}>
        {s.title && <h2 style={{ color: 'white', fontSize: isMobile ? '1.2rem' : '1.8rem', fontFamily: 'Outfit', fontWeight: 800, textShadow: '0 2px 8px rgba(0,0,0,0.4)', margin: 0 }}>{s.title}</h2>}
        {s.subtitle && <p style={{ color: 'rgba(255,255,255,0.9)', fontSize: isMobile ? '0.8rem' : '1rem', textShadow: '0 1px 4px rgba(0,0,0,0.3)', margin: 0 }}>{s.subtitle}</p>}
        {s.btnLabel && <button style={{ background: 'white', color: s.bgColor || 'var(--clr-primary-600)', border: 'none', borderRadius: 9999, padding: '8px 24px', fontWeight: 700, cursor: 'pointer', fontSize: isMobile ? '0.8rem' : '0.95rem', marginTop: 8 }}>{s.btnLabel}</button>}
      </div>
      {slides.length > 1 && (
        <div style={{ position: 'absolute', bottom: 12, left: '50%', transform: 'translateX(-50%)', display: 'flex', gap: 6 }}>
          {slides.map((_, i) => (
            <button key={i} onClick={() => setActiveSlide(i)} style={{ width: 8, height: 8, borderRadius: '50%', background: i === activeSlide ? 'white' : 'rgba(255,255,255,0.5)', border: 'none', cursor: 'pointer', padding: 0 }} />
          ))}
        </div>
      )}
    </div>
  );
}

export function SingleImagePreview({ widget, isMobile }: { widget: ShopWidget; isMobile: boolean }) {
  return (
    <div style={{ borderRadius: 'var(--radius-md)', overflow: 'hidden', cursor: widget.config.linkUrl ? 'pointer' : 'default' }}>
      {widget.config.imageUrl ? (
        <img src={widget.config.imageUrl} alt={widget.config.altText || ''} style={{ width: '100%', height: isMobile ? 140 : 200, objectFit: 'cover', display: 'block' }} onError={e => { (e.target as any).style.display = 'none'; }} />
      ) : (
        <div style={{ background: 'linear-gradient(135deg, var(--clr-primary-100), var(--clr-primary-200))', height: isMobile ? 140 : 200, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', fontSize: '2rem', flexDirection: 'column', gap: 8 }}>
          🖼
          <span style={{ fontSize: '0.8rem' }}>ยังไม่มีรูปภาพ</span>
        </div>
      )}
    </div>
  );
}

export function ProductHighlightsPreview({ widget, products, isMobile }: { widget: ShopWidget; products: Product[]; isMobile: boolean }) {
  const { formatPrice } = useApp();
  const max = widget.config.maxDisplay || 6;
  const shown = products.slice(0, max);
  const cols = isMobile ? 2 : Math.min(max, 4);

  return (
    <div>
      <h3 style={{ fontFamily: 'Outfit', fontWeight: 700, margin: '0 0 12px', fontSize: isMobile ? '1rem' : '1.2rem' }}>{widget.config.title || 'สินค้าแนะนำ'}</h3>
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(${cols}, 1fr)`, gap: 12 }}>
        {shown.length ? shown.map(p => {
          const v = p.variants?.[0];
          return (
            <div key={p.id} style={{ background: 'var(--surface-card)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-md)', overflow: 'hidden', boxShadow: 'var(--shadow-xs)', cursor: 'pointer' }} onClick={() => window.location.href = `/product/${p.id}`}>
              <div style={{ background: 'linear-gradient(135deg, var(--clr-primary-100), var(--clr-primary-200))', height: isMobile ? 80 : 120, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '2rem' }}>🛍️</div>
              <div style={{ padding: '8px 10px' }}>
                <div style={{ fontSize: isMobile ? '0.7rem' : '0.8rem', fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.name}</div>
                {v && <div style={{ fontSize: isMobile ? '0.75rem' : '0.85rem', fontWeight: 800, color: 'var(--clr-primary-600)', fontFamily: 'Outfit' }}>{formatPrice(v.price)}</div>}
              </div>
            </div>
          );
        }) : Array.from({ length: Math.min(max, 4) }).map((_, i) => (
          <div key={i} style={{ background: 'var(--clr-gray-100)', borderRadius: 'var(--radius-md)', height: isMobile ? 100 : 150 }} />
        ))}
      </div>
    </div>
  );
}

export function ShopCategoriesPreview({ widget, categories, isMobile }: { widget: ShopWidget; categories: AdminCategory[]; isMobile: boolean }) {
  const cats = categories.slice(0, 8);
  return (
    <div>
      <h3 style={{ fontFamily: 'Outfit', fontWeight: 700, margin: '0 0 12px', fontSize: isMobile ? '1rem' : '1.2rem' }}>{widget.config.categoryTitle || 'หมวดหมู่สินค้า'}</h3>
      <div style={{ display: 'grid', gridTemplateColumns: isMobile ? 'repeat(3, 1fr)' : 'repeat(4, 1fr)', gap: 10 }}>
        {cats.length ? cats.map(c => (
          <div key={c.id} style={{ background: 'var(--clr-primary-100)', borderRadius: 'var(--radius-md)', padding: '12px 8px', textAlign: 'center', cursor: 'pointer', border: '1px solid var(--clr-primary-200)' }}>
            <div style={{ fontSize: '1.5rem', marginBottom: 4 }}>📂</div>
            <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--clr-primary-700)' }}>{c.name}</div>
          </div>
        )) : Array.from({ length: 6 }).map((_, i) => (
          <div key={i} style={{ background: 'var(--clr-gray-100)', borderRadius: 'var(--radius-md)', height: 72 }} />
        ))}
      </div>
    </div>
  );
}

export function ShopVouchersPreview({ widget, coupons, isMobile }: { widget: ShopWidget; coupons: AdminCoupon[]; isMobile: boolean }) {
  const max = widget.config.maxVouchers || 4;
  const shown = coupons.filter(c => new Date(c.endDate) > new Date()).slice(0, max);

  return (
    <div>
      <h3 style={{ fontFamily: 'Outfit', fontWeight: 700, margin: '0 0 12px', fontSize: isMobile ? '1rem' : '1.2rem' }}>{widget.config.voucherTitle || 'คูปองส่วนลด'}</h3>
      <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(2, 1fr)', gap: 10 }}>
        {shown.length ? shown.map(c => (
          <div key={c.id} style={{ display: 'flex', alignItems: 'center', gap: 12, background: 'linear-gradient(135deg, var(--clr-primary-500), var(--clr-primary-700))', color: 'white', borderRadius: 'var(--radius-md)', padding: '12px 16px', position: 'relative', overflow: 'hidden' }}>
            <div style={{ fontSize: '1.8rem' }}>🏷️</div>
            <div style={{ flex: 1 }}>
              <div style={{ fontFamily: 'Outfit', fontWeight: 800, letterSpacing: '0.06em', fontSize: '0.9rem' }}>{c.code}</div>
              <div style={{ fontSize: '0.75rem', opacity: 0.85 }}>
                {c.discountType === 'PERCENTAGE' ? `ลด ${c.discountValue}%` : `ลด ฿${c.discountValue}`}
              </div>
            </div>
            <button style={{ background: 'white', color: 'var(--clr-primary-600)', border: 'none', borderRadius: 'var(--radius-sm)', padding: '6px 12px', fontWeight: 700, fontSize: '0.75rem', cursor: 'pointer' }}>เก็บ</button>
          </div>
        )) : (
          <div style={{ background: 'var(--clr-gray-100)', borderRadius: 'var(--radius-md)', padding: '24px', textAlign: 'center', color: 'var(--text-muted)', gridColumn: '1 / -1' }}>
            ยังไม่มีคูปองที่ใช้งานได้
          </div>
        )}
      </div>
    </div>
  );
}

export function ShopWidgetRenderer({ widget, products, categories, coupons, isMobile }: { widget: ShopWidget; products: Product[]; categories: AdminCategory[]; coupons: AdminCoupon[]; isMobile: boolean }) {
  switch (widget.type) {
    case 'hero_banner': return <HeroBannerPreview widget={widget} isMobile={isMobile} />;
    case 'single_image': return <SingleImagePreview widget={widget} isMobile={isMobile} />;
    case 'product_highlights': return <ProductHighlightsPreview widget={widget} products={products} isMobile={isMobile} />;
    case 'shop_categories': return <ShopCategoriesPreview widget={widget} categories={categories} isMobile={isMobile} />;
    case 'shop_vouchers': return <ShopVouchersPreview widget={widget} coupons={coupons} isMobile={isMobile} />;
    default: return null;
  }
}
