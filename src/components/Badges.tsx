import React from 'react';

export function OrderStatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    PENDING: 'pending', PAID: 'paid', SHIPPED: 'shipped',
    DELIVERED: 'delivered', CANCELLED: 'cancelled',
  };
  const labels: Record<string, string> = {
    PENDING: 'รอดำเนินการ', PAID: 'ชำระแล้ว', SHIPPED: 'จัดส่งแล้ว',
    DELIVERED: 'ได้รับสินค้า', CANCELLED: 'ยกเลิกแล้ว',
  };
  return <span className={`badge badge--${map[status] || 'draft'}`}>{labels[status] || status}</span>;
}

export function ProductStatusBadge({ status }: { status: string }) {
  const cls = status === 'ACTIVE' ? 'active' : status === 'DRAFT' ? 'draft' : 'archived';
  return <span className={`badge badge--${cls}`}>{status}</span>;
}

export function getStockStatus(qty: number, threshold: number = 5) {
  if (qty === 0) return 'out';
  if (qty <= threshold) return 'low';
  return 'in';
}

export function StockBadge({ qty, threshold = 5, t }: { qty: number; threshold?: number; t: (k: string) => string }) {
  const status = getStockStatus(qty, threshold);
  return (
    <div className="stock-indicator">
      <span className={`stock-dot stock-dot--${status}`} />
      <span className={`stock-text--${status}`}>
        {status === 'out' ? t('products.out_of_stock') :
         status === 'low' ? `${t('products.low_stock')} (${qty})` :
         `${t('products.in_stock')} (${qty})`}
      </span>
    </div>
  );
}
