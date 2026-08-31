'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { useCustomerAuth } from '@/context/CustomerAuthContext';
import { useLocale } from '@/context/LocaleContext';
import { useToast } from '@/context/ToastContext';
import { getProduct, type CatalogProduct } from '@/lib/products';

interface WishlistProduct {
  id: number;
  title: string;
  category: string;
  price: number;
  originalPrice?: number | null;
  discount?: string | null;
  rating: number;
  reviews: number;
  image: string;
  slug?: string;
  [key: string]: any;
}

interface WishlistContextType {
  wishlistItems: WishlistProduct[];
  wishlistIds: Set<number>;
  wishlistCount: number;
  loading: boolean;
  isWishlisted: (productId: number) => boolean;
  toggleWishlist: (product: WishlistProduct | { id: number; title: string; price?: number; image?: string; category?: string }) => Promise<boolean>;
  addToWishlist: (product: WishlistProduct | { id: number; title: string; price?: number; image?: string; category?: string }) => Promise<void>;
  removeFromWishlist: (productId: number) => Promise<void>;
  clearWishlist: () => Promise<void>;
  moveAllToBag: (addToCart: (product: CatalogProduct, meta: string, submeta?: string, qty?: number, image?: string) => void) => number;
  refreshWishlist: () => Promise<void>;
}

const GUEST_STORAGE_KEY = 'novashop_guest_wishlist';

const WishlistContext = createContext<WishlistContextType | undefined>(undefined);

export function WishlistProvider({ children }: { children: React.ReactNode }) {
  const { user } = useCustomerAuth();
  const { locale } = useLocale();
  const { showWishlistToast } = useToast();

  const [wishlistItems, setWishlistItems] = useState<WishlistProduct[]>([]);
  const [wishlistIds, setWishlistIds] = useState<Set<number>>(new Set());
  const [loading, setLoading] = useState(true);

  // Load guest items from localStorage
  const getGuestIds = (): number[] => {
    if (typeof window === 'undefined') return [];
    try {
      const stored = localStorage.getItem(GUEST_STORAGE_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  };

  const setGuestIds = (ids: number[]) => {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(ids));
    } catch {}
  };

  const resolveGuestProducts = useCallback((ids: number[]): WishlistProduct[] => {
    return ids
      .map((id) => getProduct(id))
      .filter((p): p is CatalogProduct => p != null);
  }, []);

  // Fetch or sync wishlist
  const loadWishlist = useCallback(async () => {
    setLoading(true);
    try {
      if (user) {
        // Authenticated customer: sync guest items first if any exist
        const guestIds = getGuestIds();
        if (guestIds.length > 0) {
          const syncRes = await fetch('/api/wishlist', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'sync', productIds: guestIds, locale }),
          });
          const syncData = await syncRes.json();
          if (syncData.ok) {
            setGuestIds([]); // Clear guest storage after syncing
            setWishlistItems(syncData.items || []);
            setWishlistIds(new Set(syncData.ids || []));
            return;
          }
        }

        // Fetch user's wishlist from DB
        const res = await fetch(`/api/wishlist?locale=${encodeURIComponent(locale)}`);
        const data = await res.json();
        if (data.authenticated) {
          setWishlistItems(data.items || []);
          setWishlistIds(new Set(data.ids || []));
        }
      } else {
        // Guest user: read from local storage
        const ids = getGuestIds();
        const items = resolveGuestProducts(ids);
        setWishlistIds(new Set(ids));
        setWishlistItems(items);
      }
    } catch (err) {
      console.error('Failed to load wishlist:', err);
    } finally {
      setLoading(false);
    }
  }, [user, locale, resolveGuestProducts]);

  useEffect(() => {
    void loadWishlist();
  }, [loadWishlist]);

  const isWishlisted = useCallback(
    (productId: number): boolean => {
      return wishlistIds.has(Number(productId));
    },
    [wishlistIds]
  );

  const toggleWishlist = useCallback(
    async (product: WishlistProduct | { id: number; title: string; price?: number; image?: string; category?: string }): Promise<boolean> => {
      const pid = Number(product.id);
      const currentlyWishlisted = wishlistIds.has(pid);
      const nextState = !currentlyWishlisted;

      // Optimistic update
      setWishlistIds((prev) => {
        const next = new Set(prev);
        if (nextState) next.add(pid);
        else next.delete(pid);
        return next;
      });

      if (nextState) {
        const fullProduct = (product as WishlistProduct).category ? (product as WishlistProduct) : getProduct(pid) || (product as WishlistProduct);
        setWishlistItems((prev) => [fullProduct, ...prev.filter((p) => p.id !== pid)]);
      } else {
        setWishlistItems((prev) => prev.filter((p) => p.id !== pid));
      }

      showWishlistToast(
        { title: product.title, price: product.price, image: product.image },
        nextState
      );

      if (user) {
        try {
          const res = await fetch('/api/wishlist', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'toggle', productId: pid, locale }),
          });
          const data = await res.json();
          if (data.ok) {
            setWishlistIds(new Set(data.ids || []));
            if (data.items) setWishlistItems(data.items);
          }
        } catch (err) {
          console.error('Failed to toggle wishlist on server:', err);
          // Rollback on error
          void loadWishlist();
        }
      } else {
        const guestIds = getGuestIds();
        const nextGuestIds = nextState
          ? [pid, ...guestIds.filter((id) => id !== pid)]
          : guestIds.filter((id) => id !== pid);
        setGuestIds(nextGuestIds);
      }

      return nextState;
    },
    [user, wishlistIds, locale, showWishlistToast, loadWishlist]
  );

  const addToWishlist = useCallback(
    async (product: WishlistProduct | { id: number; title: string; price?: number; image?: string; category?: string }) => {
      if (!isWishlisted(product.id)) {
        await toggleWishlist(product);
      }
    },
    [isWishlisted, toggleWishlist]
  );

  const removeFromWishlist = useCallback(
    async (productId: number) => {
      const pid = Number(productId);
      const product = wishlistItems.find((p) => p.id === pid) || {
        id: pid,
        title: 'Item',
        price: 0,
        image: '',
        category: '',
      };

      // Optimistic update
      setWishlistIds((prev) => {
        const next = new Set(prev);
        next.delete(pid);
        return next;
      });
      setWishlistItems((prev) => prev.filter((p) => p.id !== pid));

      showWishlistToast(
        { title: product.title, price: product.price, image: product.image },
        false
      );

      if (user) {
        try {
          const res = await fetch('/api/wishlist', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'remove', productId: pid, locale }),
          });
          const data = await res.json();
          if (data.ok) {
            setWishlistIds(new Set(data.ids || []));
            if (data.items) setWishlistItems(data.items);
          }
        } catch (err) {
          console.error('Failed to remove from wishlist on server:', err);
          void loadWishlist();
        }
      } else {
        const guestIds = getGuestIds();
        const nextGuestIds = guestIds.filter((id) => id !== pid);
        setGuestIds(nextGuestIds);
      }
    },
    [user, wishlistItems, locale, showWishlistToast, loadWishlist]
  );

  const clearWishlist = useCallback(async () => {
    setWishlistIds(new Set());
    setWishlistItems([]);

    if (user) {
      try {
        await fetch('/api/wishlist', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'clear' }),
        });
      } catch (err) {
        console.error('Failed to clear wishlist on server:', err);
      }
    } else {
      setGuestIds([]);
    }
  }, [user]);

  const moveAllToBag = useCallback(
    (addToCart: (product: CatalogProduct, meta: string, submeta?: string, qty?: number, image?: string) => void): number => {
      let count = 0;
      for (const item of wishlistItems) {
        const catProd = getProduct(item.id) || (item as unknown as CatalogProduct);
        if (catProd) {
          addToCart(catProd, catProd.category || item.category || '', undefined, 1, item.image);
          count++;
        }
      }
      return count;
    },
    [wishlistItems]
  );

  const value = useMemo(
    () => ({
      wishlistItems,
      wishlistIds,
      wishlistCount: wishlistIds.size,
      loading,
      isWishlisted,
      toggleWishlist,
      addToWishlist,
      removeFromWishlist,
      clearWishlist,
      moveAllToBag,
      refreshWishlist: loadWishlist,
    }),
    [
      wishlistItems,
      wishlistIds,
      loading,
      isWishlisted,
      toggleWishlist,
      addToWishlist,
      removeFromWishlist,
      clearWishlist,
      moveAllToBag,
      loadWishlist,
    ]
  );

  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
}

export function useWishlist() {
  const context = useContext(WishlistContext);
  if (!context) {
    throw new Error('useWishlist must be used within a WishlistProvider');
  }
  return context;
}
