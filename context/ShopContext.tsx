'use client';

import React, { createContext, useContext, useState, useMemo } from 'react';
import type { CatalogProduct } from '@/lib/products';

export interface CartLine {
  id: number;
  title: string;
  meta: string;
  submeta?: string;
  price: number;
  image: string;
  quantity: number;
}

interface ShopContextType {
  cartLines: CartLine[];
  wishlistCount: number;
  setWishlistCount: React.Dispatch<React.SetStateAction<number>>;
  addToCart: (product: CatalogProduct, meta: string, submeta?: string, quantity?: number, image?: string) => void;
  removeFromCart: (id: number) => void;
  updateQuantity: (id: number, delta: number) => void;
  clearCart: () => void;
  cartCount: number;
  promoCode: string;
  setPromoCode: (code: string) => void;
}

const ShopContext = createContext<ShopContextType | undefined>(undefined);

export function ShopProvider({ children }: { children: React.ReactNode }) {
  const [cartLines, setCartLines] = useState<CartLine[]>([]);
  const [wishlistCount, setWishlistCount] = useState(0);
  const [promoCode, setPromoCode] = useState('');

  const cartCount = useMemo(() => cartLines.reduce((acc, line) => acc + line.quantity, 0), [cartLines]);

  const addToCart = (product: CatalogProduct, meta: string, submeta?: string, quantity = 1, image?: string) => {
    setCartLines((prev) => {
      const existing = prev.find((line) => line.id === product.id && line.submeta === submeta);
      if (existing) {
        return prev.map((line) =>
          line.id === product.id && line.submeta === submeta
            ? { ...line, quantity: line.quantity + quantity }
            : line
        );
      }
      return [
        ...prev,
        {
          id: product.id,
          title: product.title,
          meta,
          submeta,
          price: product.price,
          image: image || product.image,
          quantity,
        },
      ];
    });
  };

  const removeFromCart = (id: number) => {
    setCartLines((prev) => prev.filter((line) => line.id !== id));
  };

  const updateQuantity = (id: number, delta: number) => {
    setCartLines((prev) =>
      prev.map((line) =>
        line.id === id ? { ...line, quantity: Math.max(1, line.quantity + delta) } : line
      )
    );
  };

  const clearCart = () => {
    setCartLines([]);
    setPromoCode('');
  };

  const value = useMemo(() => ({
    cartLines,
    wishlistCount,
    setWishlistCount,
    addToCart,
    removeFromCart,
    updateQuantity,
    clearCart,
    cartCount,
    promoCode,
    setPromoCode,
  }), [cartLines, wishlistCount, cartCount, promoCode]);

  return <ShopContext.Provider value={value}>{children}</ShopContext.Provider>;
}

export function useShop() {
  const context = useContext(ShopContext);
  if (!context) throw new Error('useShop must be used within ShopProvider');
  return context;
}
