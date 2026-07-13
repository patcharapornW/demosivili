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
import { OrderStatusBadge, ProductStatusBadge } from '../components/Badges';
import ShopBuilder from '../components/ShopBuilder';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';



export const AdminShopBuilderPage: React.FC = () => {
  const navigate = useNavigate();
  const params = useParams();
  const [searchParams] = useSearchParams();
  return <ShopBuilder />;
};

interface PageProps {
  navigate: (page: string, params?: any) => void;
  params?: any;
  setGlobalUser: (user: UserProfile | null) => void;
  globalUser: UserProfile | null;
}




function Spinner() {
  return <div className="loading-spinner"><div className="spinner" /> <span>กำลังโหลด...</span></div>;
}

// ─── 1. LOGIN PAGE ────────────────────────────────────────────────────────────
