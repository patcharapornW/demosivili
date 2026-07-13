import React, { createContext, useContext, useState, useCallback } from 'react';

// ─── Types ─────────────────────────────────────────────────────────────────

export type Language = 'th' | 'en';
export type Currency = 'THB' | 'USD';

interface Toast {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  message: string;
}

interface AppContextValue {
  language: Language;
  setLanguage: (lang: Language) => void;
  currency: Currency;
  setCurrency: (cur: Currency) => void;
  toasts: Toast[];
  addToast: (type: Toast['type'], message: string) => void;
  removeToast: (id: string) => void;
  formatPrice: (amount: number) => string;
  t: (key: string) => string;
}

// ─── Translations ────────────────────────────────────────────────────────────

const translations: Record<Language, Record<string, string>> = {
  th: {
    // Navigation
    'nav.catalog': 'สินค้า',
    'nav.cart': 'ตะกร้า',
    'nav.orders': 'คำสั่งซื้อ',
    'nav.profile': 'โปรไฟล์',
    'nav.admin': 'แดชบอร์ด',
    'nav.logout': 'ออกจากระบบ',
    // Login
    'login.title': 'เข้าสู่ระบบ Sivili',
    'login.subtitle': 'ช้อปปิ้งออนไลน์ สินค้าคุณภาพ ราคาดี',
    'login.google': 'เข้าสู่ระบบด้วย Google',
    'login.demo': 'ทดสอบระบบ',
    'login.customer': 'ลูกค้า (Demo)',
    'login.admin': 'แอดมิน (Demo)',
    // Products
    'products.title': 'สินค้าทั้งหมด',
    'products.search': 'ค้นหาสินค้า...',
    'products.filter': 'กรองสินค้า',
    'products.price_range': 'ช่วงราคา',
    'products.category': 'หมวดหมู่',
    'products.color': 'สี',
    'products.size': 'ขนาด',
    'products.sku': 'รหัสสินค้า (SKU)',
    'products.view_detail': 'ดูรายละเอียด',
    'products.add_to_cart': 'เพิ่มลงตะกร้า',
    'products.out_of_stock': 'สินค้าหมด',
    'products.in_stock': 'มีสินค้า',
    'products.low_stock': 'ใกล้หมด',
    'products.all_categories': 'ทุกหมวดหมู่',
    'products.no_results': 'ไม่พบสินค้า',
    'products.previous': 'ก่อนหน้า',
    'products.next': 'ถัดไป',
    'products.page': 'หน้า',
    'products.of': 'จาก',
    // Cart
    'cart.title': 'ตะกร้าสินค้า',
    'cart.empty': 'ตะกร้าว่างเปล่า',
    'cart.shop_now': 'เลือกซื้อสินค้า',
    'cart.order_summary': 'สรุปคำสั่งซื้อ',
    'cart.subtotal': 'ราคารวม',
    'cart.discount': 'ส่วนลด',
    'cart.shipping': 'ค่าจัดส่ง',
    'cart.total': 'ยอดรวมสุทธิ',
    'cart.promo_code': 'รหัสส่วนลด',
    'cart.apply': 'ใช้งาน',
    'cart.address': 'ที่อยู่จัดส่ง',
    'cart.place_order': 'สั่งซื้อ',
    'cart.add_address': 'เพิ่มที่อยู่',
    'cart.payment_method': 'วิธีชำระเงิน',
    'cart.credit_card': 'บัตรเครดิต/เดบิต',
    'cart.installment': 'ผ่อนชำระ',
    'cart.shipping_flat': 'เหมาจ่าย',
    'cart.shipping_weight': 'ตามน้ำหนัก',
    // Orders
    'orders.title': 'คำสั่งซื้อของฉัน',
    'orders.status_pending': 'รอดำเนินการ',
    'orders.status_paid': 'ชำระแล้ว',
    'orders.status_shipped': 'จัดส่งแล้ว',
    'orders.status_delivered': 'ได้รับสินค้า',
    'orders.status_cancelled': 'ยกเลิกแล้ว',
    'orders.tracking': 'เลขติดตามพัสดุ',
    'orders.cancel': 'ยกเลิกคำสั่งซื้อ',
    'orders.view_detail': 'ดูรายละเอียด',
    'orders.back': 'กลับ',
    'orders.placed': 'วันที่สั่งซื้อ',
    'orders.total': 'ยอดรวม',
    // Admin
    'admin.dashboard': 'แดชบอร์ด',
    'admin.products': 'จัดการสินค้า',
    'admin.orders': 'จัดการออเดอร์',
    'admin.coupons': 'คูปอง',
    'admin.campaigns': 'แคมเปญ',
    'admin.reports': 'รายงาน',
    'admin.audit': 'ประวัติการทำงาน',
    'admin.today_sales': 'ยอดขายวันนี้',
    'admin.total_orders': 'ออเดอร์ทั้งหมด',
    'admin.pending_orders': 'รอดำเนินการ',
    'admin.low_stock': 'สินค้าใกล้หมด',
    // Common
    'common.loading': 'กำลังโหลด...',
    'common.error': 'เกิดข้อผิดพลาด',
    'common.save': 'บันทึก',
    'common.cancel': 'ยกเลิก',
    'common.delete': 'ลบ',
    'common.edit': 'แก้ไข',
    'common.add': 'เพิ่ม',
    'common.create': 'สร้าง',
    'common.search': 'ค้นหา',
    'common.filter': 'กรอง',
    'common.clear': 'ล้าง',
    'common.confirm': 'ยืนยัน',
    'common.back': 'กลับ',
    'common.actions': 'การดำเนินการ',
  },
  en: {
    // Navigation
    'nav.catalog': 'Catalog',
    'nav.cart': 'Cart',
    'nav.orders': 'Orders',
    'nav.profile': 'Profile',
    'nav.admin': 'Dashboard',
    'nav.logout': 'Log Out',
    // Login
    'login.title': 'Sign in to Sivili',
    'login.subtitle': 'Premium shopping, delivered fast',
    'login.google': 'Continue with Google',
    'login.demo': 'Demo Access',
    'login.customer': 'Customer (Demo)',
    'login.admin': 'Admin (Demo)',
    // Products
    'products.title': 'All Products',
    'products.search': 'Search products...',
    'products.filter': 'Filter',
    'products.price_range': 'Price Range',
    'products.category': 'Category',
    'products.color': 'Color',
    'products.size': 'Size',
    'products.sku': 'SKU',
    'products.view_detail': 'View Details',
    'products.add_to_cart': 'Add to Cart',
    'products.out_of_stock': 'Out of Stock',
    'products.in_stock': 'In Stock',
    'products.low_stock': 'Low Stock',
    'products.all_categories': 'All Categories',
    'products.no_results': 'No products found',
    'products.previous': 'Previous',
    'products.next': 'Next',
    'products.page': 'Page',
    'products.of': 'of',
    // Cart
    'cart.title': 'Shopping Cart',
    'cart.empty': 'Your cart is empty',
    'cart.shop_now': 'Shop Now',
    'cart.order_summary': 'Order Summary',
    'cart.subtotal': 'Subtotal',
    'cart.discount': 'Discount',
    'cart.shipping': 'Shipping',
    'cart.total': 'Total',
    'cart.promo_code': 'Promo Code',
    'cart.apply': 'Apply',
    'cart.address': 'Shipping Address',
    'cart.place_order': 'Place Order',
    'cart.add_address': 'Add Address',
    'cart.payment_method': 'Payment Method',
    'cart.credit_card': 'Credit / Debit Card',
    'cart.installment': 'Installment',
    'cart.shipping_flat': 'Flat Rate',
    'cart.shipping_weight': 'Weight-based',
    // Orders
    'orders.title': 'My Orders',
    'orders.status_pending': 'Pending',
    'orders.status_paid': 'Paid',
    'orders.status_shipped': 'Shipped',
    'orders.status_delivered': 'Delivered',
    'orders.status_cancelled': 'Cancelled',
    'orders.tracking': 'Tracking Number',
    'orders.cancel': 'Cancel Order',
    'orders.view_detail': 'View Details',
    'orders.back': 'Back',
    'orders.placed': 'Order Date',
    'orders.total': 'Total',
    // Admin
    'admin.dashboard': 'Dashboard',
    'admin.products': 'Products',
    'admin.orders': 'Orders',
    'admin.coupons': 'Coupons',
    'admin.campaigns': 'Campaigns',
    'admin.reports': 'Reports',
    'admin.audit': 'Audit Log',
    'admin.today_sales': "Today's Sales",
    'admin.total_orders': 'Total Orders',
    'admin.pending_orders': 'Pending Orders',
    'admin.low_stock': 'Low Stock Items',
    // Common
    'common.loading': 'Loading...',
    'common.error': 'An error occurred',
    'common.save': 'Save',
    'common.cancel': 'Cancel',
    'common.delete': 'Delete',
    'common.edit': 'Edit',
    'common.add': 'Add',
    'common.create': 'Create',
    'common.search': 'Search',
    'common.filter': 'Filter',
    'common.clear': 'Clear',
    'common.confirm': 'Confirm',
    'common.back': 'Back',
    'common.actions': 'Actions',
  },
};

// ─── Exchange rates (simplified) ────────────────────────────────────────────
const USD_RATE = 35.5; // 1 USD = 35.5 THB

// ─── Context ─────────────────────────────────────────────────────────────────

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguage] = useState<Language>('th');
  const [currency, setCurrency] = useState<Currency>('THB');
  const [toasts, setToasts] = useState<Toast[]>([]);

  const addToast = useCallback((type: Toast['type'], message: string) => {
    const id = `toast-${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const formatPrice = useCallback(
    (amount: number): string => {
      const safeAmount = amount || 0;
      if (currency === 'USD') {
        const usd = safeAmount / USD_RATE;
        return `$${usd.toFixed(2)}`;
      }
      return `฿${safeAmount.toLocaleString('th-TH', { minimumFractionDigits: 0 })}`;
    },
    [currency]
  );

  const t = useCallback(
    (key: string): string => {
      return translations[language][key] || key;
    },
    [language]
  );

  return (
    <AppContext.Provider
      value={{ language, setLanguage, currency, setCurrency, toasts, addToast, removeToast, formatPrice, t }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = (): AppContextValue => {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
};
