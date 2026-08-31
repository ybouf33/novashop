'use client';

import React from 'react';
import { DealsProductCard } from '@/components/deals/DealsProductCard';
import { useShop } from '@/context/ShopContext';
import { useToast } from '@/context/ToastContext';
import type { CatalogProduct } from '@/lib/products';

interface CategoryProductGridProps {
  products: CatalogProduct[];
}

export function CategoryProductGrid({ products }: CategoryProductGridProps) {
  const { addToCart } = useShop();
  const { showBagToast } = useToast();

  const handleAddToBag = (product: CatalogProduct) => {
    addToCart(product, product.category);
    showBagToast({
      title: product.title,
      price: product.price,
      image: product.image,
      category: product.category,
    });
  };

  return (
    <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
      {products.map((product) => (
        <DealsProductCard
          key={product.id}
          product={product}
          onAddToBag={() => handleAddToBag(product)}
        />
      ))}
    </div>
  );
}
