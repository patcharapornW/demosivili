import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { productsApi, categoriesApi, cartApi } from '../../api';
import type { Product, AdminCategory } from '../../types';
import { useApp } from '../../context/AppContext';
import { getStockStatus, StockBadge } from '../../components/Badges';
import { Spinner } from '../../components/ui/Spinner';
import { EmptyState } from '../../components/ui/EmptyState';
import { BarcodeScanner } from '../../components/ui/BarcodeScanner';

export const ProductSearchPage: React.FC = () => {
  const navigate = useNavigate();
  const { t, formatPrice, addToast } = useApp();

  // ── Data state ──
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  // ── Filter state ──
  const [search, setSearch] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [filterMinPrice, setFilterMinPrice] = useState('');
  const [filterMaxPrice, setFilterMaxPrice] = useState('');
  const [filterColor, setFilterColor] = useState('');
  const [filterSize, setFilterSize] = useState('');
  const [searchMode, setSearchMode] = useState<'name' | 'sku' | 'barcode'>('name');
  const [showFilters, setShowFilters] = useState(false);
  const [showScanner, setShowScanner] = useState(false);

  const searchTimeout = useRef<ReturnType<typeof setTimeout>>();

  // ── Fetch categories on mount ──
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const res = await categoriesApi.list();
        if (res.success) setCategories(res.data);
      } catch { /* ignore */ }
    };
    fetchCategories();
  }, []);

  // ── Fetch products when page changes ──
  useEffect(() => {
    fetchProducts();
  }, [currentPage]);

  const fetchProducts = async (overrides?: {
    page?: number;
    search?: string;
    filterCategory?: string;
    filterMinPrice?: string;
    filterMaxPrice?: string;
  }) => {
    setLoading(true);
    try {
      const res = await productsApi.list({
        page: String(overrides?.page ?? currentPage),
        limit: '12',
        search: overrides && 'search' in overrides ? (overrides.search || undefined) : (search || undefined),
        categoryId: overrides && 'filterCategory' in overrides ? (overrides.filterCategory || undefined) : (filterCategory || undefined),
        minPrice: overrides && 'filterMinPrice' in overrides ? (overrides.filterMinPrice || undefined) : (filterMinPrice || undefined),
        maxPrice: overrides && 'filterMaxPrice' in overrides ? (overrides.filterMaxPrice || undefined) : (filterMaxPrice || undefined),
      });
      if (res.success) {
        setProducts(res.data);
        setTotalPages(res.meta.totalPages);
        setTotalItems(res.meta.totalItems);
      }
    } catch (err: any) {
      addToast('error', err.message || 'ไม่สามารถโหลดสินค้าได้');
    } finally {
      setLoading(false);
    }
  };

  const handleSearchClick = () => {
    setCurrentPage(1);
    fetchProducts({ page: 1 });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleSearchClick();
    }
  };

  const handleFilterChange = (setter: React.Dispatch<React.SetStateAction<string>>, value: string) => {
    setter(value);
    // Note: To avoid over-fetching while typing price, user can click Search button.
  };

  // ── Barcode detected ──
  const handleBarcodeDetected = (code: string) => {
    setShowScanner(false);
    setSearchMode('barcode');
    setSearch(code);
    setCurrentPage(1);
    fetchProducts({ page: 1, search: code });
  };

  // ── Filter products client-side for color & size ONLY ──
  const filteredProducts = products.filter(product => {
    // SKU filter (Server might filter by SKU string, but we also ensure strictly locally if mode=sku)
    if (searchMode === 'sku' && search) {
      const skuMatch = product.variants.some(v =>
        v.sku.toLowerCase().includes(search.toLowerCase())
      ) || product.sku?.toLowerCase().includes(search.toLowerCase());
      if (!skuMatch) return false;
    }

    // Barcode filter
    if (searchMode === 'barcode' && search) {
      const barcodeMatch = product.variants.some(v =>
        v.barcode?.toLowerCase().includes(search.toLowerCase())
      );
      if (!barcodeMatch) return false;
    }

    // Color filter (check variant attributes)
    if (filterColor) {
      const hasColor = product.variants.some(v =>
        Object.entries(v.attributes || {}).some(
          ([k, val]) => k.toLowerCase().includes('color') || k.toLowerCase().includes('สี')
            ? String(val).toLowerCase().includes(filterColor.toLowerCase())
            : false
        )
      );
      if (!hasColor) return false;
    }

    // Size filter
    if (filterSize) {
      const hasSize = product.variants.some(v =>
        Object.entries(v.attributes || {}).some(
          ([k, val]) => k.toLowerCase().includes('size') || k.toLowerCase().includes('ขนาด')
            ? String(val).toLowerCase().includes(filterSize.toLowerCase())
            : false
        )
      );
      if (!hasSize) return false;
    }

    return true;
  });

  // ── Get best price from variants ──
  const getBestPrice = (product: Product) => {
    if (!product.variants.length) return { price: 0, compareAt: 0 };
    const sorted = [...product.variants].sort((a, b) => a.price - b.price);
    return { price: sorted[0].price, compareAt: sorted[0].compareAtPrice };
  };

  // ── Get total stock ──
  const getTotalStock = (product: Product) =>
    product.variants.reduce((sum, v) => sum + v.stockQuantity, 0);

  // ── Get product image ──
  const getProductImage = (product: Product) => {
    if (product.images && product.images.length > 0) {
      const sorted = [...product.images].sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
      return sorted[0].imageUrl;
    }
    return null;
  };

  // ── Clear all filters ──
  const clearFilters = () => {
    setSearch('');
    setFilterCategory('');
    setFilterMinPrice('');
    setFilterMaxPrice('');
    setFilterColor('');
    setFilterSize('');
    setSearchMode('name');
    setCurrentPage(1);
    fetchProducts({
      page: 1,
      search: '',
      filterCategory: '',
      filterMinPrice: '',
      filterMaxPrice: '',
    });
  };

  // ── Extract available colors and sizes from all products ──
  const availableColors = new Set<string>();
  const availableSizes = new Set<string>();
  products.forEach(p => {
    p.options?.forEach(opt => {
      const name = opt.name.toLowerCase();
      if (name.includes('color') || name.includes('สี')) {
        opt.values.forEach(v => availableColors.add(v));
      }
      if (name.includes('size') || name.includes('ขนาด')) {
        opt.values.forEach(v => availableSizes.add(v));
      }
    });
  });

  const hasActiveFilters = filterCategory || filterMinPrice || filterMaxPrice || filterColor || filterSize;

  return (
    <div className="customer-products">
      {/* ── Search Header ── */}
      <div className="search-header">
        <h1 className="search-header__title">{t('products.title')}</h1>
        <p className="search-header__subtitle">
          {totalItems} {totalItems === 1 ? 'product' : 'สินค้า'}
        </p>
      </div>

      {/* ── Search Bar ── */}
      <div className="search-bar">
        <div className="search-bar__input-group">
          <div className="search-bar__mode-tabs">
            <button
              className={`search-bar__mode-tab ${searchMode === 'name' ? 'active' : ''}`}
              onClick={() => setSearchMode('name')}
            >
              🔍 ชื่อสินค้า
            </button>
            <button
              className={`search-bar__mode-tab ${searchMode === 'sku' ? 'active' : ''}`}
              onClick={() => setSearchMode('sku')}
            >
              📋 SKU
            </button>
            <button
              className={`search-bar__mode-tab ${searchMode === 'barcode' ? 'active' : ''}`}
              onClick={() => setSearchMode('barcode')}
            >
              📱 Barcode
            </button>
          </div>

          <div className="search-bar__row">
            <input
              type="text"
              className="form-control search-bar__input"
              placeholder={
                searchMode === 'sku' ? 'ค้นหาด้วยรหัส SKU...' :
                searchMode === 'barcode' ? 'ค้นหาด้วยรหัส Barcode...' :
                t('products.search')
              }
              value={search}
              onChange={e => setSearch(e.target.value)}
              onKeyDown={handleKeyDown}
            />
            {searchMode === 'barcode' && (
              <button
                className="btn btn--primary btn--icon search-bar__scan-btn"
                onClick={() => setShowScanner(true)}
                title="สแกน Barcode ด้วยกล้อง"
              >
                📷 สแกน
              </button>
            )}
            <button
              className="btn btn--primary search-bar__search-btn"
              onClick={handleSearchClick}
            >
              🔍 ค้นหา
            </button>
            <button
              className={`btn ${showFilters ? 'btn--primary' : 'btn--secondary'} search-bar__filter-btn`}
              onClick={() => setShowFilters(!showFilters)}
            >
              🎛️ {t('products.filter')}
              {hasActiveFilters && <span className="search-bar__filter-badge" />}
            </button>
          </div>
        </div>
      </div>

      {/* ── Filter Panel ── */}
      {showFilters && (
        <div className="filter-panel">
          <div className="filter-panel__grid">
            {/* Category */}
            <div className="filter-panel__group">
              <label className="filter-panel__label">{t('products.category')}</label>
              <select
                className="form-control"
                value={filterCategory}
                onChange={e => setFilterCategory(e.target.value)}
              >
                <option value="">{t('products.all_categories')}</option>
                {categories.map(cat => (
                  <option key={cat.id} value={cat.id}>{cat.name}</option>
                ))}
              </select>
            </div>

            {/* Price Range */}
            <div className="filter-panel__group">
              <label className="filter-panel__label">{t('products.price_range')}</label>
              <div className="filter-panel__price-range">
                <input
                  type="number"
                  className="form-control"
                  placeholder="ต่ำสุด"
                  value={filterMinPrice}
                  onChange={e => setFilterMinPrice(e.target.value)}
                  min="0"
                />
                <span className="filter-panel__price-sep">—</span>
                <input
                  type="number"
                  className="form-control"
                  placeholder="สูงสุด"
                  value={filterMaxPrice}
                  onChange={e => setFilterMaxPrice(e.target.value)}
                  min="0"
                />
              </div>
            </div>

            {/* Color */}
            {availableColors.size > 0 && (
              <div className="filter-panel__group">
                <label className="filter-panel__label">{t('products.color')}</label>
                <select
                  className="form-control"
                  value={filterColor}
                  onChange={e => setFilterColor(e.target.value)}
                >
                  <option value="">ทุกสี</option>
                  {[...availableColors].map(c => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
            )}

            {/* Size */}
            {availableSizes.size > 0 && (
              <div className="filter-panel__group">
                <label className="filter-panel__label">{t('products.size')}</label>
                <select
                  className="form-control"
                  value={filterSize}
                  onChange={e => setFilterSize(e.target.value)}
                >
                  <option value="">ทุกขนาด</option>
                  {[...availableSizes].map(s => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {hasActiveFilters && (
            <button className="btn btn--ghost filter-panel__clear" onClick={clearFilters}>
              ✕ ล้างตัวกรองทั้งหมด
            </button>
          )}
        </div>
      )}

      {/* ── Product Grid ── */}
      {loading ? (
        <Spinner label={t('common.loading')} />
      ) : filteredProducts.length === 0 ? (
        <EmptyState
          icon="🔍"
          title={t('products.no_results')}
          description="ลองเปลี่ยนคำค้นหาหรือตัวกรอง"
          actionLabel="ล้างตัวกรอง"
          onAction={clearFilters}
        />
      ) : (
        <>
          <div className="product-grid">
            {filteredProducts.map(product => {
              const { price, compareAt } = getBestPrice(product);
              const totalStock = getTotalStock(product);
              const discount = compareAt > price
                ? Math.round(((compareAt - price) / compareAt) * 100)
                : 0;

              return (
                <div
                  key={product.id}
                  className="product-card"
                  onClick={() => navigate(`/product/${product.id}`)}
                >
                  {/* Image / Placeholder */}
                  <div className="product-card__image">
                    {getProductImage(product) ? (
                      <img src={getProductImage(product)!} alt={product.name} />
                    ) : (
                      <div className="product-card__placeholder">🛍️</div>
                    )}
                    {discount > 0 && (
                      <div className="product-card__discount-badge">-{discount}%</div>
                    )}
                  </div>

                  {/* Info */}
                  <div className="product-card__body">
                    <h3 className="product-card__name">{product.name}</h3>

                    {/* SKU */}
                    <div className="product-card__sku">
                      SKU: {product.variants[0]?.sku || product.sku || '—'}
                    </div>

                    {/* Price */}
                    <div className="product-card__pricing">
                      <span className="product-card__price">{formatPrice(price)}</span>
                      {compareAt > price && (
                        <span className="product-card__compare-price">{formatPrice(compareAt)}</span>
                      )}
                    </div>

                    {/* Stock */}
                    <StockBadge qty={totalStock} t={t} />

                    {/* Variants count */}
                    {product.variants.length > 1 && (
                      <div className="product-card__variants">
                        {product.variants.length} ตัวเลือก
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* ── Pagination ── */}
          {totalPages > 1 && (
            <div className="pagination">
              <button
                className="btn btn--secondary btn--sm"
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage(p => p - 1)}
              >
                ← {t('products.previous')}
              </button>
              <span className="pagination__info">
                {t('products.page')} {currentPage} {t('products.of')} {totalPages}
              </span>
              <button
                className="btn btn--secondary btn--sm"
                disabled={currentPage >= totalPages}
                onClick={() => setCurrentPage(p => p + 1)}
              >
                {t('products.next')} →
              </button>
            </div>
          )}
        </>
      )}

      {/* ── Barcode Scanner Modal ── */}
      {showScanner && (
        <BarcodeScanner
          onDetected={handleBarcodeDetected}
          onClose={() => setShowScanner(false)}
        />
      )}
    </div>
  );
};
