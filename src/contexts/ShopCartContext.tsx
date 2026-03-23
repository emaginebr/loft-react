import React, { createContext, useContext, useState, useCallback, useMemo, useEffect } from 'react';
import { useLofnClient } from './LofnContext';
import { ShopCartService } from '../services/shopCartService';
import type { ShopCartInfo, ShopCartItemInfo, ProductInfo } from '../types';

const STORAGE_KEY = 'lofn_shopcart';

interface ShopCartContextType {
  isLoading: boolean;
  items: ShopCartItemInfo[];
  itemCount: number;
  addItem: (product: ProductInfo, quantity?: number) => void;
  removeItem: (productId: number) => void;
  updateQuantity: (productId: number, quantity: number) => void;
  clearCart: () => void;
  insert: (data: ShopCartInfo) => Promise<ShopCartInfo>;
}

const ShopCartContext = createContext<ShopCartContextType | undefined>(undefined);

function loadCartFromStorage(): ShopCartItemInfo[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch { /* ignore */ }
  return [];
}

function saveCartToStorage(items: ShopCartItemInfo[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch { /* ignore */ }
}

export const ShopCartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const client = useLofnClient();
  const service = useMemo(() => new ShopCartService(client), [client]);

  const [isLoading, setIsLoading] = useState(false);
  const [items, setItems] = useState<ShopCartItemInfo[]>(loadCartFromStorage);

  useEffect(() => {
    saveCartToStorage(items);
  }, [items]);

  const itemCount = useMemo(() => items.reduce((sum, i) => sum + i.quantity, 0), [items]);

  const addItem = useCallback((product: ProductInfo, quantity = 1) => {
    setItems((prev) => {
      const existing = prev.find((i) => i.product.productId === product.productId);
      if (existing) {
        return prev.map((i) =>
          i.product.productId === product.productId
            ? { ...i, quantity: i.quantity + quantity }
            : i
        );
      }
      return [...prev, { product, quantity }];
    });
  }, []);

  const removeItem = useCallback((productId: number) => {
    setItems((prev) => prev.filter((i) => i.product.productId !== productId));
  }, []);

  const updateQuantity = useCallback((productId: number, quantity: number) => {
    if (quantity <= 0) {
      setItems((prev) => prev.filter((i) => i.product.productId !== productId));
      return;
    }
    setItems((prev) =>
      prev.map((i) =>
        i.product.productId === productId ? { ...i, quantity } : i
      )
    );
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const insert = useCallback(async (data: ShopCartInfo): Promise<ShopCartInfo> => {
    setIsLoading(true);
    try {
      const result = await service.insert(data);
      setItems([]);
      return result;
    } finally {
      setIsLoading(false);
    }
  }, [service]);

  const value: ShopCartContextType = {
    isLoading,
    items,
    itemCount,
    addItem,
    removeItem,
    updateQuantity,
    clearCart,
    insert,
  };

  return <ShopCartContext.Provider value={value}>{children}</ShopCartContext.Provider>;
};

// eslint-disable-next-line react-refresh/only-export-components
export const useShopCart = (): ShopCartContextType => {
  const context = useContext(ShopCartContext);
  if (context === undefined) {
    throw new Error('useShopCart must be used within a ShopCartProvider');
  }
  return context;
};
