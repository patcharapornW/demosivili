import React, { useState, useRef, useCallback, useEffect } from 'react';
import { productsApi, adminCouponsApi, adminCategoriesApi } from '../api';
import type { Product, AdminCoupon, AdminCategory } from '../types';
import { useApp } from '../context/AppContext';

// ─── Types ────────────────────────────────────────────────────────────────────

import { ShopWidgetRenderer } from './ShopWidgetsRenderer';
import type { ShopWidget, WidgetType, HeroBannerSlide } from './ShopWidgetsRenderer';

const WIDGET_PALETTE: { type: WidgetType; label: string; icon: string; desc: string }[] = [
  { type: 'hero_banner', label: 'Hero Banner', icon: '🖼️', desc: 'Carousel สไลด์แบนเนอร์' },
  { type: 'single_image', label: 'รูปภาพ', icon: '🖼', desc: 'รูปภาพเดี่ยวพร้อมลิงก์' },
  { type: 'product_highlights', label: 'สินค้าแนะนำ', icon: '⭐', desc: 'บล็อกสินค้าขายดี/ใหม่' },
  { type: 'shop_categories', label: 'หมวดหมู่', icon: '📂', desc: 'แสดงหมวดหมู่ร้านค้า' },
  { type: 'shop_vouchers', label: 'คูปองร้านค้า', icon: '🏷️', desc: 'บล็อกแจกคูปองส่วนลด' },
];

const DEFAULT_CONFIGS: Record<WidgetType, ShopWidget['config']> = {
  hero_banner: {
    autoPlay: true,
    slides: [
      { id: `slide-${Date.now()}`, imageUrl: '', title: 'Welcome to Our Shop', subtitle: 'สินค้าคุณภาพ ราคาดี', linkUrl: '', btnLabel: 'ดูสินค้า', bgColor: 'oklch(55% 0.27 268)' },
    ],
  },
  single_image: { imageUrl: '', linkUrl: '', altText: '' },
  product_highlights: { title: 'สินค้าแนะนำ', mode: 'auto', autoType: 'bestseller', maxDisplay: 6, productIds: [] },
  shop_categories: { categoryTitle: 'หมวดหมู่สินค้า', showCategoryCount: true },
  shop_vouchers: { voucherTitle: 'คูปองส่วนลด', maxVouchers: 4 },
};

const STORAGE_KEY = 'sivili_shop_layout';

// ─── Helpers ──────────────────────────────────────────────────────────────────
function newWidget(type: WidgetType): ShopWidget {
  return { id: `${type}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, type, config: { ...DEFAULT_CONFIGS[type], slides: type === 'hero_banner' ? [...(DEFAULT_CONFIGS.hero_banner.slides || [])] : undefined } };
}

// ─── Preview Renderers ────────────────────────────────────────────────────────



// ─── Canvas Widget Card ────────────────────────────────────────────────────────
function CanvasWidgetCard({ widget, index, isSelected, total, onSelect, onDelete, onMoveUp, onMoveDown, onDragStart, onDragOver, onDrop }: {
  widget: ShopWidget;
  index: number;
  isSelected: boolean;
  total: number;
  onSelect: () => void;
  onDelete: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onDragStart: (e: React.DragEvent) => void;
  onDragOver: (e: React.DragEvent) => void;
  onDrop: (e: React.DragEvent) => void;
}) {
  const palette = WIDGET_PALETTE.find(p => p.type === widget.type)!;

  return (
    <div
      className={`builder-canvas-item${isSelected ? ' selected' : ''}`}
      draggable
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDrop={onDrop}
      onClick={onSelect}
    >
      <div className="builder-canvas-item__header">
        <span className="builder-canvas-item__drag-handle" title="ลาก">⠿</span>
        <span className="builder-canvas-item__icon">{palette.icon}</span>
        <span className="builder-canvas-item__label">{palette.label}</span>
        <div className="builder-canvas-item__actions" onClick={e => e.stopPropagation()}>
          <button className="builder-btn builder-btn--icon" title="ขึ้น" disabled={index === 0} onClick={onMoveUp}>↑</button>
          <button className="builder-btn builder-btn--icon" title="ลง" disabled={index === total - 1} onClick={onMoveDown}>↓</button>
          <button className="builder-btn builder-btn--icon builder-btn--danger" title="ลบ" onClick={onDelete}>✕</button>
        </div>
      </div>
      <div className="builder-canvas-item__preview-hint">
        {widget.type === 'hero_banner' && `${widget.config.slides?.length || 0} สไลด์${widget.config.autoPlay ? ' · เล่นอัตโนมัติ' : ''}`}
        {widget.type === 'single_image' && (widget.config.imageUrl ? '📎 มีรูปภาพ' : '⚠️ ยังไม่มีรูปภาพ')}
        {widget.type === 'product_highlights' && `${widget.config.mode === 'auto' ? `อัตโนมัติ — ${widget.config.autoType === 'bestseller' ? 'ขายดี' : 'ใหม่ล่าสุด'}` : `เลือกเอง ${widget.config.productIds?.length || 0} ชิ้น`} · แสดง ${widget.config.maxDisplay} ชิ้น`}
        {widget.type === 'shop_categories' && (widget.config.categoryTitle || 'หมวดหมู่สินค้า')}
        {widget.type === 'shop_vouchers' && `แสดงสูงสุด ${widget.config.maxVouchers || 4} คูปอง`}
      </div>
    </div>
  );
}

// ─── Widget Property Editors ──────────────────────────────────────────────────

function HeroBannerEditor({ widget, onChange }: { widget: ShopWidget; onChange: (config: ShopWidget['config']) => void }) {
  const cfg = widget.config;
  const slides = cfg.slides || [];

  const addSlide = () => {
    const newSlide: HeroBannerSlide = { id: `slide-${Date.now()}`, imageUrl: '', title: '', subtitle: '', linkUrl: '', btnLabel: 'ดูเพิ่มเติม', bgColor: 'oklch(55% 0.27 268)' };
    onChange({ ...cfg, slides: [...slides, newSlide] });
  };

  const updateSlide = (idx: number, field: keyof HeroBannerSlide, val: string) => {
    const updated = slides.map((s, i) => i === idx ? { ...s, [field]: val } : s);
    onChange({ ...cfg, slides: updated });
  };

  const deleteSlide = (idx: number) => onChange({ ...cfg, slides: slides.filter((_, i) => i !== idx) });

  return (
    <div className="builder-editor">
      <div className="builder-editor__section">
        <label className="builder-editor__label">การตั้งค่า</label>
        <label className="builder-editor__checkbox-row">
          <input type="checkbox" checked={!!cfg.autoPlay} onChange={e => onChange({ ...cfg, autoPlay: e.target.checked })} />
          เล่นสไลด์อัตโนมัติ
        </label>
      </div>

      <div className="builder-editor__section">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
          <label className="builder-editor__label" style={{ margin: 0 }}>สไลด์ ({slides.length})</label>
          <button className="builder-btn builder-btn--sm builder-btn--primary" onClick={addSlide}>+ เพิ่มสไลด์</button>
        </div>

        {slides.map((slide, i) => (
          <div key={slide.id} className="builder-editor__slide-card">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
              <span style={{ fontWeight: 700, fontSize: '0.8rem', color: 'var(--text-secondary)' }}>สไลด์ {i + 1}</span>
              {slides.length > 1 && <button className="builder-btn builder-btn--icon builder-btn--danger" onClick={() => deleteSlide(i)}>✕</button>}
            </div>
            <div className="builder-editor__field">
              <label>URL รูปภาพ</label>
              <input className="builder-input" value={slide.imageUrl} onChange={e => updateSlide(i, 'imageUrl', e.target.value)} placeholder="https://..." />
            </div>
            <div className="builder-editor__field">
              <label>หัวข้อ</label>
              <input className="builder-input" value={slide.title} onChange={e => updateSlide(i, 'title', e.target.value)} placeholder="Welcome!" />
            </div>
            <div className="builder-editor__field">
              <label>คำบรรยาย</label>
              <input className="builder-input" value={slide.subtitle} onChange={e => updateSlide(i, 'subtitle', e.target.value)} placeholder="สินค้าคุณภาพ ราคาดี" />
            </div>
            <div className="builder-editor__field">
              <label>ข้อความปุ่ม</label>
              <input className="builder-input" value={slide.btnLabel} onChange={e => updateSlide(i, 'btnLabel', e.target.value)} placeholder="ดูสินค้า" />
            </div>
            <div className="builder-editor__field">
              <label>URL ลิงก์</label>
              <input className="builder-input" value={slide.linkUrl} onChange={e => updateSlide(i, 'linkUrl', e.target.value)} placeholder="/products" />
            </div>
            <div className="builder-editor__field">
              <label>สีพื้นหลัง (ถ้าไม่มีรูป)</label>
              <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                <input type="color" value={slide.bgColor.startsWith('#') ? slide.bgColor : '#7c3aed'} onChange={e => updateSlide(i, 'bgColor', e.target.value)} style={{ width: 36, height: 28, border: 'none', cursor: 'pointer', borderRadius: 4 }} />
                <input className="builder-input" style={{ flex: 1 }} value={slide.bgColor} onChange={e => updateSlide(i, 'bgColor', e.target.value)} />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function SingleImageEditor({ widget, onChange }: { widget: ShopWidget; onChange: (config: ShopWidget['config']) => void }) {
  const cfg = widget.config;
  return (
    <div className="builder-editor">
      <div className="builder-editor__field">
        <label>URL รูปภาพ</label>
        <input className="builder-input" value={cfg.imageUrl || ''} onChange={e => onChange({ ...cfg, imageUrl: e.target.value })} placeholder="https://example.com/banner.jpg" />
      </div>
      <div className="builder-editor__field">
        <label>URL ลิงก์เมื่อคลิก</label>
        <input className="builder-input" value={cfg.linkUrl || ''} onChange={e => onChange({ ...cfg, linkUrl: e.target.value })} placeholder="/products?category=..." />
      </div>
      <div className="builder-editor__field">
        <label>Alt Text (Accessibility)</label>
        <input className="builder-input" value={cfg.altText || ''} onChange={e => onChange({ ...cfg, altText: e.target.value })} placeholder="อธิบายรูปภาพ" />
      </div>
    </div>
  );
}

function ProductHighlightsEditor({ widget, allProducts, onChange }: { widget: ShopWidget; allProducts: Product[]; onChange: (config: ShopWidget['config']) => void }) {
  const cfg = widget.config;
  const selectedIds = cfg.productIds || [];

  const toggleProduct = (id: string) => {
    const next = selectedIds.includes(id) ? selectedIds.filter(x => x !== id) : [...selectedIds, id];
    onChange({ ...cfg, productIds: next });
  };

  return (
    <div className="builder-editor">
      <div className="builder-editor__field">
        <label>ชื่อหัวข้อ</label>
        <input className="builder-input" value={cfg.title || ''} onChange={e => onChange({ ...cfg, title: e.target.value })} placeholder="สินค้าแนะนำ" />
      </div>
      <div className="builder-editor__field">
        <label>จำนวนสินค้าสูงสุด</label>
        <input className="builder-input" type="number" min={1} max={12} value={cfg.maxDisplay || 6} onChange={e => onChange({ ...cfg, maxDisplay: parseInt(e.target.value) || 6 })} />
      </div>
      <div className="builder-editor__field">
        <label>โหมดการแสดงผล</label>
        <div style={{ display: 'flex', gap: 8 }}>
          {[['auto', '🤖 อัตโนมัติ'], ['manual', '✋ เลือกเอง']].map(([v, l]) => (
            <button key={v} className={`builder-btn ${cfg.mode === v ? 'builder-btn--primary' : 'builder-btn--outline'}`} style={{ flex: 1, fontSize: '0.8rem' }} onClick={() => onChange({ ...cfg, mode: v as 'auto' | 'manual' })}>
              {l}
            </button>
          ))}
        </div>
      </div>

      {cfg.mode === 'auto' && (
        <div className="builder-editor__field">
          <label>ประเภทอัตโนมัติ</label>
          <div style={{ display: 'flex', gap: 8 }}>
            {[['bestseller', '🔥 ขายดี'], ['newest', '✨ ใหม่ล่าสุด']].map(([v, l]) => (
              <button key={v} className={`builder-btn ${cfg.autoType === v ? 'builder-btn--primary' : 'builder-btn--outline'}`} style={{ flex: 1, fontSize: '0.8rem' }} onClick={() => onChange({ ...cfg, autoType: v as 'bestseller' | 'newest' })}>
                {l}
              </button>
            ))}
          </div>
        </div>
      )}

      {cfg.mode === 'manual' && (
        <div className="builder-editor__field">
          <label>เลือกสินค้า ({selectedIds.length} ชิ้น)</label>
          <div className="builder-product-picker">
            {allProducts.slice(0, 20).map(p => (
              <label key={p.id} className={`builder-product-chip${selectedIds.includes(p.id) ? ' selected' : ''}`}>
                <input type="checkbox" style={{ display: 'none' }} checked={selectedIds.includes(p.id)} onChange={() => toggleProduct(p.id)} />
                <span>🛍️ {p.name.slice(0, 24)}{p.name.length > 24 ? '…' : ''}</span>
              </label>
            ))}
            {allProducts.length === 0 && <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>กำลังโหลดสินค้า...</p>}
          </div>
        </div>
      )}
    </div>
  );
}

function ShopCategoriesEditor({ widget, onChange }: { widget: ShopWidget; onChange: (config: ShopWidget['config']) => void }) {
  const cfg = widget.config;
  return (
    <div className="builder-editor">
      <div className="builder-editor__field">
        <label>ชื่อหัวข้อ</label>
        <input className="builder-input" value={cfg.categoryTitle || ''} onChange={e => onChange({ ...cfg, categoryTitle: e.target.value })} placeholder="หมวดหมู่สินค้า" />
      </div>
      <div className="builder-editor__section">
        <label className="builder-editor__checkbox-row">
          <input type="checkbox" checked={!!cfg.showCategoryCount} onChange={e => onChange({ ...cfg, showCategoryCount: e.target.checked })} />
          แสดงจำนวนสินค้าในหมวดหมู่
        </label>
      </div>
    </div>
  );
}

function ShopVouchersEditor({ widget, onChange }: { widget: ShopWidget; onChange: (config: ShopWidget['config']) => void }) {
  const cfg = widget.config;
  return (
    <div className="builder-editor">
      <div className="builder-editor__field">
        <label>ชื่อหัวข้อ</label>
        <input className="builder-input" value={cfg.voucherTitle || ''} onChange={e => onChange({ ...cfg, voucherTitle: e.target.value })} placeholder="คูปองส่วนลด" />
      </div>
      <div className="builder-editor__field">
        <label>จำนวนคูปองสูงสุดที่แสดง</label>
        <input className="builder-input" type="number" min={1} max={8} value={cfg.maxVouchers || 4} onChange={e => onChange({ ...cfg, maxVouchers: parseInt(e.target.value) || 4 })} />
      </div>
    </div>
  );
}

// ─── Preview Modal ────────────────────────────────────────────────────────────

function PreviewModal({ widgets, products, coupons, categories, onClose }: {
  widgets: ShopWidget[];
  products: Product[];
  coupons: AdminCoupon[];
  categories: AdminCategory[];
  onClose: () => void;
}) {
  const [isMobile, setIsMobile] = useState(false);

  return (
    <div className="preview-overlay" onClick={onClose}>
      <div className="preview-modal" onClick={e => e.stopPropagation()}>
        {/* Preview header */}
        <div className="preview-modal__header">
          <div className="preview-modal__title">👁️ ดูตัวอย่าง</div>
          <div className="preview-toggle">
            <button className={`preview-toggle__btn${!isMobile ? ' active' : ''}`} onClick={() => setIsMobile(false)}>💻 Desktop</button>
            <button className={`preview-toggle__btn${isMobile ? ' active' : ''}`} onClick={() => setIsMobile(true)}>📱 Mobile</button>
          </div>
          <button className="builder-btn builder-btn--icon" onClick={onClose} title="ปิด">✕</button>
        </div>

        {/* Preview frame */}
        <div className="preview-modal__body">
          <div className={`preview-frame${isMobile ? ' preview-frame--mobile' : ''}`}>
            {/* Mock store header */}
            <div className="preview-store-header">
              <div className="preview-store-logo">🛍️</div>
              <div>
                <div style={{ fontWeight: 700, fontSize: isMobile ? '0.9rem' : '1rem' }}>Sivili Shop</div>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>ร้านค้าตัวอย่าง</div>
              </div>
            </div>

            {/* Rendered widgets */}
            <div style={{ padding: '12px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {widgets.length === 0 && (
                <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
                  ยังไม่มีวิดเจ็ต — ลากวิดเจ็ตมาที่ Canvas ก่อน
                </div>
              )}
              {widgets.map(w => (
                <div key={w.id}>
                  <ShopWidgetRenderer
                    widget={w}
                    products={w.config.mode === 'manual' && w.config.productIds?.length ? products.filter(p => w.config.productIds?.includes(p.id)) : products}
                    categories={categories}
                    coupons={coupons}
                    isMobile={isMobile}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Main Shop Builder Component ──────────────────────────────────────────────

const ShopBuilder: React.FC = () => {
  const [widgets, setWidgets] = useState<ShopWidget[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [allCoupons, setAllCoupons] = useState<AdminCoupon[]>([]);
  const [allCategories, setAllCategories] = useState<AdminCategory[]>([]);
  const [published, setPublished] = useState(false);
  const { addToast } = useApp();

  // Drag state
  const dragSourceIndex = useRef<number | null>(null);
  const dragSourceIsPalette = useRef(false);
  const dragPaletteType = useRef<WidgetType | null>(null);
  const [dropTargetIndex, setDropTargetIndex] = useState<number | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [pRes, cRes, catRes] = await Promise.all([
          productsApi.list({ page: '1', limit: '50' }),
          adminCouponsApi.list(),
          adminCategoriesApi.list(),
        ]);
        if (pRes.success) setAllProducts(pRes.data);
        if (cRes.success) setAllCoupons(cRes.data);
        if (catRes.success) setAllCategories(catRes.data);
      } catch { /* ignore */ }
    };
    fetchData();
  }, []);

  const selectedWidget = widgets.find(w => w.id === selectedId) || null;

  // ── DnD from palette ──
  const handlePaletteDragStart = (e: React.DragEvent, type: WidgetType) => {
    dragSourceIsPalette.current = true;
    dragPaletteType.current = type;
    dragSourceIndex.current = null;
    e.dataTransfer.effectAllowed = 'copy';
  };

  // ── DnD from canvas ──
  const handleCanvasDragStart = (e: React.DragEvent, index: number) => {
    dragSourceIsPalette.current = false;
    dragSourceIndex.current = index;
    dragPaletteType.current = null;
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleCanvasDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = dragSourceIsPalette.current ? 'copy' : 'move';
    setDropTargetIndex(index);
  };

  const handleCanvasDrop = (e: React.DragEvent, targetIndex: number) => {
    e.preventDefault();
    setDropTargetIndex(null);

    if (dragSourceIsPalette.current && dragPaletteType.current) {
      // Add new widget at target position
      const w = newWidget(dragPaletteType.current);
      setWidgets(prev => {
        const next = [...prev];
        next.splice(targetIndex, 0, w);
        return next;
      });
      setSelectedId(w.id);
    } else if (dragSourceIndex.current !== null && dragSourceIndex.current !== targetIndex) {
      // Reorder
      setWidgets(prev => {
        const next = [...prev];
        const [moved] = next.splice(dragSourceIndex.current!, 1);
        const insertAt = dragSourceIndex.current! < targetIndex ? targetIndex - 1 : targetIndex;
        next.splice(insertAt, 0, moved);
        return next;
      });
    }
  };

  // Drop on empty canvas
  const handleEmptyCanvasDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDropTargetIndex(null);
    if (dragSourceIsPalette.current && dragPaletteType.current) {
      const w = newWidget(dragPaletteType.current);
      setWidgets(prev => [...prev, w]);
      setSelectedId(w.id);
    }
  };

  const handleCanvasDragLeave = () => setDropTargetIndex(null);

  const updateWidget = useCallback((id: string, config: ShopWidget['config']) => {
    setWidgets(prev => prev.map(w => w.id === id ? { ...w, config } : w));
  }, []);

  const deleteWidget = (id: string) => {
    setWidgets(prev => prev.filter(w => w.id !== id));
    if (selectedId === id) setSelectedId(null);
  };

  const moveWidget = (index: number, dir: 'up' | 'down') => {
    setWidgets(prev => {
      const next = [...prev];
      const swap = dir === 'up' ? index - 1 : index + 1;
      if (swap < 0 || swap >= next.length) return prev;
      [next[index], next[swap]] = [next[swap], next[index]];
      return next;
    });
  };

  const handlePublish = () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(widgets));
    setPublished(true);
    addToast('success', '✅ บันทึกและเผยแพร่หน้าร้านแล้ว!');
    setTimeout(() => setPublished(false), 3000);
  };

  const handleReset = () => {
    if (!confirm('ล้างทั้งหมด? การกระทำนี้ไม่สามารถยกเลิกได้')) return;
    setWidgets([]);
    setSelectedId(null);
    localStorage.removeItem(STORAGE_KEY);
    addToast('info', 'ล้างการตกแต่งร้านแล้ว');
  };

  return (
    <div className="shop-builder">
      {/* ── Top Toolbar ── */}
      <div className="builder-toolbar">
        <div className="builder-toolbar__left">
          <span className="builder-toolbar__title">🎨 ตกแต่งหน้าร้าน</span>
          <span className="builder-toolbar__count">{widgets.length} วิดเจ็ต</span>
        </div>
        <div className="builder-toolbar__actions">
          <button className="builder-btn builder-btn--outline" onClick={handleReset} title="ล้างทั้งหมด">🗑 ล้าง</button>
          <button className="builder-btn builder-btn--outline" onClick={() => setShowPreview(true)}>
            👁️ ดูตัวอย่าง
          </button>
          <button className={`builder-btn builder-btn--publish${published ? ' published' : ''}`} onClick={handlePublish}>
            {published ? '✅ เผยแพร่แล้ว' : '🚀 บันทึกและเผยแพร่'}
          </button>
        </div>
      </div>

      {/* ── 3-Panel Layout ── */}
      <div className="builder-layout">
        {/* LEFT: Widget Palette */}
        <aside className="builder-palette">
          <div className="builder-panel-title">🧩 วิดเจ็ต</div>
          <p className="builder-palette__hint">ลากไปวางบน Canvas หรือคลิกเพื่อเพิ่ม</p>
          <div className="builder-palette__list">
            {WIDGET_PALETTE.map(p => (
              <div
                key={p.type}
                className="builder-palette-tile"
                draggable
                onDragStart={e => handlePaletteDragStart(e, p.type)}
                onClick={() => {
                  const w = newWidget(p.type);
                  setWidgets(prev => [...prev, w]);
                  setSelectedId(w.id);
                }}
                title={`คลิกหรือลากเพื่อเพิ่ม ${p.label}`}
              >
                <span className="builder-palette-tile__icon">{p.icon}</span>
                <div>
                  <div className="builder-palette-tile__label">{p.label}</div>
                  <div className="builder-palette-tile__desc">{p.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </aside>

        {/* CENTER: Canvas */}
        <main
          className={`builder-canvas${widgets.length === 0 ? ' builder-canvas--empty' : ''}`}
          onDragOver={e => { e.preventDefault(); }}
          onDrop={widgets.length === 0 ? handleEmptyCanvasDrop : undefined}
          onDragLeave={handleCanvasDragLeave}
        >
          <div className="builder-panel-title">📐 Canvas</div>
          {widgets.length === 0 ? (
            <div className="builder-canvas__empty-state">
              <div style={{ fontSize: '3rem' }}>🖼️</div>
              <div style={{ fontWeight: 700, fontSize: '1rem', marginTop: 8 }}>ยังไม่มีวิดเจ็ต</div>
              <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginTop: 4 }}>ลากวิดเจ็ตจากซ้ายมาวางที่นี่ หรือคลิกวิดเจ็ตเพื่อเพิ่ม</div>
            </div>
          ) : (
            <div className="builder-canvas__list">
              {/* Drop zone at top */}
              <div
                className={`builder-drop-zone${dropTargetIndex === 0 ? ' active' : ''}`}
                onDragOver={e => handleCanvasDragOver(e, 0)}
                onDrop={e => handleCanvasDrop(e, 0)}
              />
              {widgets.map((w, i) => (
                <React.Fragment key={w.id}>
                  <CanvasWidgetCard
                    widget={w}
                    index={i}
                    total={widgets.length}
                    isSelected={selectedId === w.id}
                    onSelect={() => setSelectedId(selectedId === w.id ? null : w.id)}
                    onDelete={() => deleteWidget(w.id)}
                    onMoveUp={() => moveWidget(i, 'up')}
                    onMoveDown={() => moveWidget(i, 'down')}
                    onDragStart={e => handleCanvasDragStart(e, i)}
                    onDragOver={e => handleCanvasDragOver(e, i + 1)}
                    onDrop={e => handleCanvasDrop(e, i + 1)}
                  />
                  <div
                    className={`builder-drop-zone${dropTargetIndex === i + 1 ? ' active' : ''}`}
                    onDragOver={e => handleCanvasDragOver(e, i + 1)}
                    onDrop={e => handleCanvasDrop(e, i + 1)}
                  />
                </React.Fragment>
              ))}
            </div>
          )}
        </main>

        {/* RIGHT: Properties Editor */}
        <aside className={`builder-editor-panel${selectedWidget ? ' has-selection' : ''}`}>
          <div className="builder-panel-title">⚙️ ตั้งค่าวิดเจ็ต</div>
          {!selectedWidget ? (
            <div className="builder-editor-panel__empty">
              <div style={{ fontSize: '2rem' }}>👆</div>
              <div style={{ fontWeight: 600, marginTop: 8, color: 'var(--text-secondary)' }}>เลือกวิดเจ็ต</div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 4 }}>คลิกวิดเจ็ตบน Canvas เพื่อแก้ไข</div>
            </div>
          ) : (
            <>
              <div className="builder-editor-panel__header">
                {WIDGET_PALETTE.find(p => p.type === selectedWidget.type)?.icon}{' '}
                {WIDGET_PALETTE.find(p => p.type === selectedWidget.type)?.label}
              </div>
              {selectedWidget.type === 'hero_banner' && (
                <HeroBannerEditor widget={selectedWidget} onChange={cfg => updateWidget(selectedWidget.id, cfg)} />
              )}
              {selectedWidget.type === 'single_image' && (
                <SingleImageEditor widget={selectedWidget} onChange={cfg => updateWidget(selectedWidget.id, cfg)} />
              )}
              {selectedWidget.type === 'product_highlights' && (
                <ProductHighlightsEditor widget={selectedWidget} allProducts={allProducts} onChange={cfg => updateWidget(selectedWidget.id, cfg)} />
              )}
              {selectedWidget.type === 'shop_categories' && (
                <ShopCategoriesEditor widget={selectedWidget} onChange={cfg => updateWidget(selectedWidget.id, cfg)} />
              )}
              {selectedWidget.type === 'shop_vouchers' && (
                <ShopVouchersEditor widget={selectedWidget} onChange={cfg => updateWidget(selectedWidget.id, cfg)} />
              )}
            </>
          )}
        </aside>
      </div>

      {/* Preview Modal */}
      {showPreview && (
        <PreviewModal
          widgets={widgets}
          products={allProducts}
          coupons={allCoupons}
          categories={allCategories}
          onClose={() => setShowPreview(false)}
        />
      )}
    </div>
  );
};

export default ShopBuilder;
