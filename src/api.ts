import type {
  PaginatedProductResponse,
  ProductResponse,
  CartResponse,
  CartItemRequest,
  CheckoutRequest,
  OrderResponse,
  OrderListResponse,
  OrderDetailResponse,
  OrderCancelResponse,
  AddressListResponse,
  SingleAddressResponse,
  AddressRequest,
  AddressUpdate,
  AddressDeleteResponse,
  AdminProductCreate,
  AdminProductUpdate,
  AdminCategory,
  AdminCategoryCreate,
  AdminCategoryUpdate,
  AdminCoupon,
  AdminCouponCreate,
  AdminCouponUpdate,
  AdminOrderUpdate,
  AdminCampaign,
  AdminCampaignCreate,
  AdminCampaignUpdate,
  AdminCampaignItemCreate,
  AdminCampaignItemUpdate,
  UserProfileResponse,
  UserProfileUpdate,
  GenerateUploadUrlResponse,
  GenerateUploadUrlBody,
  OrderDetailData
} from './types';

const BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000';

let isRefreshing = false;
let refreshSubscribers: ((token: string) => void)[] = [];

function subscribeTokenRefresh(cb: (token: string) => void) {
  refreshSubscribers.push(cb);
}

function onRefreshed(token: string) {
  refreshSubscribers.forEach((cb) => cb(token));
  refreshSubscribers = [];
}

async function request(path: string, options: RequestInit = {}): Promise<any> {
  const url = `${BASE_URL}${path}`;
  const token = localStorage.getItem('accessToken');

  const headers = new Headers(options.headers || {});
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const config: RequestInit = {
    ...options,
    headers,
  };

  try {
    const response = await fetch(url, config);

    if (response.status === 401 && !path.includes('/api/auth/google') && !path.includes('/api/auth/refresh')) {
      if (!isRefreshing) {
        isRefreshing = true;
        try {
          const refreshRes = await fetch(`${BASE_URL}/api/auth/refresh`, { method: 'POST', credentials: 'include' });
          if (refreshRes.ok) {
            const data = await refreshRes.json();
            const newAccessToken = data.data?.accessToken || data.accessToken;
            if (newAccessToken) {
              localStorage.setItem('accessToken', newAccessToken);
              onRefreshed(newAccessToken);
              isRefreshing = false;
            } else {
              throw new Error('Refresh failed');
            }
          } else {
            throw new Error('Refresh response not OK');
          }
        } catch (err) {
          isRefreshing = false;
          localStorage.removeItem('accessToken');
          window.dispatchEvent(new Event('auth-logout'));
          throw new Error('Session expired');
        }
      }

      return new Promise((resolve, reject) => {
        subscribeTokenRefresh((newToken) => {
          headers.set('Authorization', `Bearer ${newToken}`);
          fetch(url, config)
            .then((res) => {
              if (!res.ok) {
                return res.json().then((e) => { throw new Error(e.message || 'HTTP error'); });
              }
              return res.json();
            })
            .then(resolve)
            .catch(reject);
        });
      });
    }

    if (!response.ok) {
      const errBody = await response.json().catch(() => ({}));
      let errorMsg = errBody.message || `HTTP error! status: ${response.status}`;
      if (errBody.errors && Array.isArray(errBody.errors)) {
        errorMsg += ': ' + errBody.errors.map((e: any) => `${e.field} - ${e.message}`).join(', ');
      }
      throw new Error(errorMsg);
    }

    if (response.status === 204 || response.headers.get('content-length') === '0') {
      return { success: true };
    }

    const contentType = response.headers.get('content-type');
    if (contentType && contentType.includes('application/json')) {
      return await response.json();
    }
    return { success: true };
  } catch (error: any) {
    console.error('API request error:', error);
    throw error;
  }
}

// 1. Auth API
export const authApi = {
  loginGoogle: (idToken: string): Promise<{ success: boolean; data: { accessToken: string; user: any } }> =>
    request('/api/auth/google', {
      method: 'POST',
      body: JSON.stringify({ idToken }),
    }),
  loginDemo: (role: 'CUSTOMER' | 'ADMIN'): Promise<{ success: boolean; data: { accessToken: string; user: any } }> =>
    request('/api/auth/demo', {
      method: 'POST',
      body: JSON.stringify({ role }),
    }),
  logout: (): Promise<{ success: boolean; message: string }> =>
    request('/api/auth/logout', {
      method: 'POST',
    }),
  refresh: (): Promise<any> =>
    request('/api/auth/refresh', {
      method: 'POST',
    }),
};

// 2. Products API
export const productsApi = {
  list: (paramsObj?: {
    page?: string;
    limit?: string;
    search?: string;
    categoryId?: string;
    minPrice?: string;
    maxPrice?: string;
  }): Promise<PaginatedProductResponse> => {
    const params = new URLSearchParams();
    if (paramsObj?.page) params.append('page', paramsObj.page);
    if (paramsObj?.limit) params.append('limit', paramsObj.limit);
    if (paramsObj?.search) params.append('search', paramsObj.search);
    if (paramsObj?.categoryId) params.append('categoryId', paramsObj.categoryId);
    if (paramsObj?.minPrice) params.append('minPrice', paramsObj.minPrice);
    if (paramsObj?.maxPrice) params.append('maxPrice', paramsObj.maxPrice);
    const query = params.toString() ? `?${params.toString()}` : '';
    return request(`/api/products${query}`);
  },
  get: (id: string): Promise<ProductResponse> =>
    request(`/api/products/${id}`),
};

// 2.5 Categories API (Public)
export const categoriesApi = {
  list: (): Promise<{ success: boolean; data: AdminCategory[] }> =>
    request('/api/categories'),
};

// 3. Cart API
export const cartApi = {
  get: (): Promise<CartResponse> =>
    request('/api/cart'),
  add: (body: CartItemRequest): Promise<CartResponse> =>
    request('/api/cart/add', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  update: (body: CartItemRequest): Promise<CartResponse> =>
    request('/api/cart/update', {
      method: 'PUT',
      body: JSON.stringify(body),
    }),
  remove: (variantId: string): Promise<CartResponse> =>
    request(`/api/cart/${variantId}`, {
      method: 'DELETE',
    }),
};

// 4. Checkout & Orders API
export const ordersApi = {
  checkout: (body: CheckoutRequest): Promise<OrderResponse> =>
    request('/api/order/checkout', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  list: (): Promise<OrderListResponse> =>
    request('/api/order'),
  get: (id: string): Promise<OrderDetailResponse> =>
    request(`/api/order/${id}`),
  cancel: (id: string): Promise<OrderCancelResponse> =>
    request(`/api/order/${id}/cancel`, {
      method: 'POST',
    }),
  pay: (id: string): Promise<{ success: boolean; data: { paymentUrl: string } }> =>
    request(`/api/order/${id}/pay`, {
      method: 'POST',
    }),
};

// 5. Addresses API
export const addressesApi = {
  list: (): Promise<AddressListResponse> =>
    request('/api/addresses'),
  create: (body: AddressRequest): Promise<SingleAddressResponse> =>
    request('/api/addresses', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  update: (id: string, body: AddressUpdate): Promise<SingleAddressResponse> =>
    request(`/api/addresses/${id}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),
  delete: (id: string): Promise<AddressDeleteResponse> =>
    request(`/api/addresses/${id}`, {
      method: 'DELETE',
    }),
  setDefault: (id: string): Promise<SingleAddressResponse> =>
    request(`/api/addresses/${id}/default`, {
      method: 'PATCH',
    }),
};

// 6. User Profile API
export const profileApi = {
  get: (): Promise<UserProfileResponse> =>
    request('/api/users/me'),
  update: (body: UserProfileUpdate): Promise<UserProfileResponse> =>
    request('/api/users/me', {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),
  uploadPresign: (body: GenerateUploadUrlBody): Promise<GenerateUploadUrlResponse> =>
    request('/api/upload/presign', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
};

// 7. Admin Products API
export const adminProductsApi = {
  list: (page?: string, limit?: string, search?: string): Promise<PaginatedProductResponse> => {
    const params = new URLSearchParams();
    if (page) params.append('page', page);
    if (limit) params.append('limit', limit);
    if (search) params.append('search', search);
    const query = params.toString() ? `?${params.toString()}` : '';
    return request(`/api/admin/products${query}`);
  },
  create: (body: AdminProductCreate): Promise<any> =>
    request('/api/admin/products', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  update: (id: string, body: AdminProductUpdate): Promise<any> =>
    request(`/api/admin/products/${id}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),
  delete: (id: string): Promise<any> =>
    request(`/api/admin/products/${id}`, {
      method: 'DELETE',
    }),
};

// 8. Admin Categories API
export const adminCategoriesApi = {
  list: (): Promise<{ success: boolean; data: AdminCategory[] }> =>
    request('/api/admin/categories'),
  create: (body: AdminCategoryCreate): Promise<any> =>
    request('/api/admin/categories', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  update: (id: number, body: AdminCategoryUpdate): Promise<any> =>
    request(`/api/admin/categories/${id}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),
  delete: (id: number): Promise<any> =>
    request(`/api/admin/categories/${id}`, {
      method: 'DELETE',
    }),
};

// 9. Admin Coupons API
export const adminCouponsApi = {
  list: (): Promise<{ success: boolean; data: AdminCoupon[] }> =>
    request('/api/admin/coupons'),
  create: (body: AdminCouponCreate): Promise<any> =>
    request('/api/admin/coupons', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  update: (id: string, body: AdminCouponUpdate): Promise<any> =>
    request(`/api/admin/coupons/${id}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),
  delete: (id: string): Promise<any> =>
    request(`/api/admin/coupons/${id}`, {
      method: 'DELETE',
    }),
};

// 10. Admin Orders API
export const adminOrdersApi = {
  list: (page?: number, limit?: number, status?: string): Promise<{ success: boolean; data: OrderDetailData[] }> => {
    const params = new URLSearchParams();
    if (page) params.append('page', page.toString());
    if (limit) params.append('limit', limit.toString());
    if (status) params.append('status', status);
    const query = params.toString() ? `?${params.toString()}` : '';
    return request(`/api/admin/orders${query}`);
  },
  get: (id: string): Promise<{ success: boolean; data: OrderDetailData }> =>
    request(`/api/admin/orders/${id}`),
  update: (id: string, body: AdminOrderUpdate): Promise<any> =>
    request(`/api/admin/orders/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),
};

// 11. Admin Campaigns API
export const adminCampaignsApi = {
  list: (page?: string, limit?: string, search?: string): Promise<{ success: boolean; data: AdminCampaign[] }> => {
    const params = new URLSearchParams();
    if (page) params.append('page', page);
    if (limit) params.append('limit', limit);
    if (search) params.append('search', search);
    const query = params.toString() ? `?${params.toString()}` : '';
    return request(`/api/admin/campaigns${query}`);
  },
  create: (body: AdminCampaignCreate): Promise<any> =>
    request('/api/admin/campaigns', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  get: (id: string): Promise<{ success: boolean; data: AdminCampaign }> =>
    request(`/api/admin/campaigns/${id}`),
  update: (id: string, body: AdminCampaignUpdate): Promise<any> =>
    request(`/api/admin/campaigns/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),
  cancel: (id: string): Promise<any> =>
    request(`/api/admin/campaigns/${id}/cancel`, {
      method: 'PATCH',
    }),
  addItem: (id: string, body: AdminCampaignItemCreate): Promise<any> =>
    request(`/api/admin/campaigns/${id}/items`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  updateItem: (id: string, itemId: string, body: AdminCampaignItemUpdate): Promise<any> =>
    request(`/api/admin/campaigns/${id}/items/${itemId}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),
  removeItem: (id: string, itemId: string): Promise<any> =>
    request(`/api/admin/campaigns/${id}/items/${itemId}`, {
      method: 'DELETE',
    }),
};
