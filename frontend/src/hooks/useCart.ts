import { useState } from 'react';
import { API_URL } from '../constants';
import type { CartItem, Product } from '../types';

export interface UseCartReturn {
  cart: CartItem[];
  productCache: Product[];
  fetchProducts: () => Promise<Product[]>;
  addToCart: (product: Product) => number;
  removeFromCart: (removeId: string) => CartItem | null;
  clearCart: () => void;
  cartTotal: () => number;
  cartItemCount: () => number;
}

/**
 * Manages shopping cart state + product cache.
 */
export default function useCart(): UseCartReturn {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [productCache, setProductCache] = useState<Product[]>([]);

  const fetchProducts = async (): Promise<Product[]> => {
    try {
      const res = await fetch(`${API_URL}/products`);
      const data = await res.json();
      if (res.ok && data.products) {
        setProductCache(data.products);
        return data.products;
      }
    } catch {
      /* ignore */
    }
    return productCache;
  };

  const addToCart = (product: Product): number => {
    const existingIdx = cart.findIndex((c) => c.id === product.id);
    if (existingIdx >= 0) {
      setCart((prev) =>
        prev.map((item, i) =>
          i === existingIdx ? { ...item, qty: item.qty + 1 } : item
        )
      );
    } else {
      setCart((prev) => [
        ...prev,
        { id: product.id, name: product.name, price: product.price, qty: 1 },
      ]);
    }
    return existingIdx;
  };

  const removeFromCart = (removeId: string): CartItem | null => {
    const itemIdx = cart.findIndex((c) => String(c.id) === removeId);
    if (itemIdx < 0) return null;
    const removed = cart[itemIdx]!;
    setCart((prev) => prev.filter((_, i) => i !== itemIdx));
    return removed;
  };

  const clearCart = (): void => setCart([]);

  const cartTotal = (): number =>
    cart.reduce((sum, item) => sum + item.price * item.qty, 0);

  const cartItemCount = (): number =>
    cart.reduce((s, i) => s + i.qty, 0);

  return {
    cart,
    productCache,
    fetchProducts,
    addToCart,
    removeFromCart,
    clearCart,
    cartTotal,
    cartItemCount,
  };
}
