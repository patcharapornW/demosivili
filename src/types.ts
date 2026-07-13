export interface ProductVariant {
  id: string;
  productId: string;
  sku: string;
  barcode: string | null;
  price: number;
  compareAtPrice: number;
  costPrice: number;
  stockQuantity: number;
  lowStockThreshold: number;
  attributes: Record<string, string | null>;
  isActive: boolean;
}

export interface ProductOption {
  name: string;
  values: string[];
}

export interface Product {
  id: string;
  name: string;
  description?: string;
  slug: string;
  sku: string;
  categoryId?: number;
  brandId?: number;
  status: 'DRAFT' | 'ACTIVE' | 'ARCHIVED';
  variants: ProductVariant[];
  options: ProductOption[];
  images?: { imageUrl: string; sortOrder: number }[];
}

export interface PaginatedProductResponse {
  success: boolean;
  data: Product[];
  meta: {
    totalItems: number;
    itemCount: number;
    itemsPerPage: number;
    totalPages: number;
    currentPage: number;
  };
}

export interface ProductResponse {
  success: boolean;
  data: Product;
}

export interface AddressCore {
  id: string;
  addressType: 'SHIPPING' | 'BILLING';
  receiverName: string;
  receiverPhone: string;
  addressLine1: string;
  addressLine2?: string | null;
  subDistrict: string;
  district: string;
  province: string;
  postalCode: string;
  isDefault: boolean;
}

export interface AddressListResponse {
  success: boolean;
  data: AddressCore[];
}

export interface SingleAddressResponse {
  success: boolean;
  data: AddressCore;
}

export interface AddressRequest {
  addressType?: 'SHIPPING' | 'BILLING';
  receiverName: string;
  receiverPhone: string;
  addressLine1: string;
  addressLine2?: string | null;
  subDistrict: string;
  district: string;
  province: string;
  postalCode: string;
  isDefault?: boolean;
}

export interface AddressUpdate extends Partial<AddressRequest> {}

export interface AddressDeleteResponse {
  success: boolean;
  message: string;
}

export interface CartItemData {
  variantId: string;
  name: string;
  imageUrl: string | null;
  price: number;
  promotionalPrice: number | null;
  quantity: number;
  totalPrice: number;
  isOutOfStock: boolean;
}

export interface CartSummary {
  subtotal: number;
  discount: number;
  shippingFee: number;
  total: number;
}

export interface CartResponse {
  success: boolean;
  data: {
    items: CartItemData[];
    summary: CartSummary;
  };
}

export interface CartItemRequest {
  variantId: string;
  quantity: number;
}

export interface CheckoutRequest {
  addressId: string;
  couponCode?: string;
  expectedItems?: Array<{
    variantId: string;
    expectedPrice: number;
  }>;
  paymentMethod?: string;
  paymentSlipUrl?: string;
}

export interface OrderCompactData {
  id: string;
  orderStatus: 'PENDING' | 'PAID' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED';
  paymentStatus: 'UNPAID' | 'PAID' | 'REFUNDED';
  totalAmount: number;
  createdAt: string;
}

export interface OrderListResponse {
  success: boolean;
  data: OrderCompactData[];
}

export interface OrderDetailData {
  id: string;
  addressId: string;
  address: AddressCore;
  couponCode?: string | null;
  orderStatus: 'PENDING' | 'PAID' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED';
  paymentStatus: 'UNPAID' | 'PAID' | 'REFUNDED';
  totalAmount: number;
  discountAmount: number;
  shippingCost: number;
  netAmount: number;
  trackingNumber?: string | null;
  shippingCarrier?: string | null;
  createdAt: string;
  items: Array<{
    id: string;
    variantId: string;
    quantity: number;
    price: number;
    productName: string;
    sku: string;
    attributes: Record<string, string | null>;
  }>;
}

export interface OrderDetailResponse {
  success: boolean;
  data: OrderDetailData;
}

export interface OrderData {
  id: string;
  totalAmount: number;
  orderStatus: string;
  paymentStatus: string;
  paymentUrl?: string;
}

export interface OrderResponse {
  success: boolean;
  data: OrderData;
}

export interface OrderCancelResponse {
  success: boolean;
  message: string;
}

export interface AdminProductCreate {
  name: string;
  categoryId?: number;
  brandId?: number;
  status?: 'DRAFT' | 'ACTIVE' | 'ARCHIVED';
  variants: Array<{
    sku: string;
    barcode?: string | null;
    price: number;
    compareAtPrice?: number;
    costPrice?: number;
    stockQuantity?: number;
    lowStockThreshold?: number;
    attributes: Record<string, any>;
    isActive?: boolean;
  }>;
  options?: Array<{
    name: string;
    values: string[];
  }>;
}

export interface AdminProductUpdate extends Partial<AdminProductCreate> {}

export interface AdminCategoryCreate {
  name: string;
  parentId?: number | null;
}

export interface AdminCategoryUpdate {
  name?: string;
  parentId?: number | null;
}

export interface AdminCategory {
  id: number;
  name: string;
  parentId: number | null;
  children?: AdminCategory[];
}

export interface AdminCoupon {
  id: string;
  code: string;
  discountType: 'PERCENTAGE' | 'FIXED';
  discountValue: number;
  minOrderAmount: number;
  minPurchaseAmount: number;
  maxDiscountAmount: number | null;
  startDate: string;
  endDate: string;
  usageLimit: number | null;
  limitPerUser: number;
}

export interface AdminCouponCreate {
  code: string;
  discountType: 'PERCENTAGE' | 'FIXED';
  discountValue: number;
  minOrderAmount?: number;
  minPurchaseAmount?: number;
  maxDiscountAmount?: number | null;
  startDate: string;
  endDate: string;
  usageLimit?: number | null;
  limitPerUser?: number;
}

export interface AdminCouponUpdate extends Partial<AdminCouponCreate> {}

export interface AdminOrderUpdate {
  orderStatus?: 'PENDING' | 'PAID' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED';
  paymentStatus?: 'UNPAID' | 'PAID' | 'REFUNDED';
  trackingNumber?: string | null;
  shippingCarrier?: string | null;
}

export interface AdminCampaign {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  isActive: boolean;
  items?: AdminCampaignItem[];
}

export interface AdminCampaignItem {
  id: string;
  campaignId: string;
  variantId: string;
  promotionalPrice: number;
  stockLimit: number | null;
  sku?: string;
  productName?: string;
}

export interface AdminCampaignCreate {
  name: string;
  startDate: string;
  endDate: string;
  isActive?: boolean;
}

export interface AdminCampaignUpdate extends Partial<AdminCampaignCreate> {}

export interface AdminCampaignItemCreate {
  variantId: string;
  promotionalPrice: number;
  stockLimit?: number | null;
}

export interface AdminCampaignItemUpdate {
  promotionalPrice?: number;
  stockLimit?: number | null;
}

export interface UserProfile {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  phone: string | null;
  role: 'CUSTOMER' | 'ADMIN';
  createdAt: string;
}

export interface UserProfileResponse {
  success: boolean;
  data: UserProfile;
}

export interface UserProfileUpdate {
  firstName?: string;
  lastName?: string;
  phone?: string;
}

export interface GenerateUploadUrlResponse {
  success: boolean;
  data: {
    presignedUrl: string;
    objectKey: string;
    publicUrl: string;
  };
}

export interface GenerateUploadUrlBody {
  contentType: 'image/jpeg' | 'image/png' | 'image/webp' | 'image/avif';
}
