"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { CustomBoxConfig } from "@/db/schema";

export interface CartItem {
  key: string; // "product:<id>" or "custom:<uid>"
  itemType: "product" | "custom_box";
  productId?: number;
  slug?: string;
  title: string;
  subtitle?: string;
  unitPrice: number;
  quantity: number;
  maxStock?: number;
  imageUrl: string;
  config?: CustomBoxConfig;
}

interface CartState {
  items: CartItem[];
  isOpen: boolean;
  hasHydrated: boolean;
  setHasHydrated: (v: boolean) => void;
  openCart: () => void;
  closeCart: () => void;
  toggleCart: () => void;
  addProduct: (product: {
    id: number;
    slug: string;
    name: string;
    price: number;
    stock: number;
    imageUrl: string;
    categoryName?: string;
    quantity?: number;
  }) => void;
  addCustomBox: (params: {
    title: string;
    unitPrice: number;
    imageUrl: string;
    config: CustomBoxConfig;
  }) => void;
  updateQuantity: (key: string, quantity: number) => void;
  removeItem: (key: string) => void;
  clearCart: () => void;
}

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      isOpen: false,
      hasHydrated: false,
      setHasHydrated: (v) => set({ hasHydrated: v }),
      openCart: () => set({ isOpen: true }),
      closeCart: () => set({ isOpen: false }),
      toggleCart: () => set((s) => ({ isOpen: !s.isOpen })),
      addProduct: (product) =>
        set((state) => {
          const key = `product:${product.id}`;
          const addQty = Math.max(1, product.quantity ?? 1);
          const existing = state.items.find((i) => i.key === key);
          if (existing) {
            const nextQty = Math.min(
              product.stock > 0 ? product.stock : 99,
              existing.quantity + addQty
            );
            return {
              isOpen: true,
              items: state.items.map((i) =>
                i.key === key
                  ? { ...i, quantity: nextQty, unitPrice: product.price, maxStock: product.stock }
                  : i
              ),
            };
          }
          return {
            isOpen: true,
            items: [
              ...state.items,
              {
                key,
                itemType: "product",
                productId: product.id,
                slug: product.slug,
                title: product.name,
                subtitle: product.categoryName,
                unitPrice: product.price,
                quantity: Math.min(product.stock > 0 ? product.stock : 99, addQty),
                maxStock: product.stock,
                imageUrl: product.imageUrl,
              },
            ],
          };
        }),
      addCustomBox: ({ title, unitPrice, imageUrl, config }) =>
        set((state) => {
          const key = `custom:${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
          return {
            isOpen: true,
            items: [
              ...state.items,
              {
                key,
                itemType: "custom_box",
                title,
                subtitle: `${config.baseName} · ${config.fillings.reduce((s, f) => s + f.quantity, 0)} порц.`,
                unitPrice,
                quantity: 1,
                imageUrl,
                config,
              },
            ],
          };
        }),
      updateQuantity: (key, quantity) =>
        set((state) => {
          if (quantity <= 0) {
            return { items: state.items.filter((i) => i.key !== key) };
          }
          return {
            items: state.items.map((i) => {
              if (i.key !== key) return i;
              const cap = i.maxStock && i.maxStock > 0 ? i.maxStock : 99;
              return { ...i, quantity: Math.min(cap, quantity) };
            }),
          };
        }),
      removeItem: (key) =>
        set((state) => ({
          items: state.items.filter((i) => i.key !== key),
        })),
      clearCart: () => set({ items: [] }),
    }),
    {
      name: "zookrym-cart-v1",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ items: state.items }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    }
  )
);

export function getCartTotals(items: CartItem[]) {
  const count = items.reduce((sum, i) => sum + i.quantity, 0);
  const amount = items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
  return { count, amount };
}
