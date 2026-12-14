'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type {
  CartItemLocal,
  CheckoutRequest,
  FulfillmentMethod,
  MenuItemDto,
  PaymentMethod,
  TenantSummaryDto,
} from '@/types/api';

const CART_STORAGE_KEY = 'kanpus_cart_v1';

export interface CartTenantGroup {
  tenant: TenantSummaryDto;
  items: CartItemLocal[];
  subtotal: number;
}

interface BuildCheckoutInput {
  fulfillmentMethod: FulfillmentMethod;
  deliveryLocation?: string;
  paymentMethod: PaymentMethod;
  notes?: string;
}

interface CartContextValue {
  items: CartItemLocal[];
  groupedByTenant: CartTenantGroup[];
  totalItems: number;
  totalAmount: number;
  isMultiTenant: boolean;
  hydrated: boolean;
  addItem: (menu: MenuItemDto, quantity?: number, notes?: string) => void;
  updateQuantity: (menuItemId: string, quantity: number) => void;
  updateNotes: (menuItemId: string, notes: string) => void;
  removeItem: (menuItemId: string) => void;
  clearCart: () => void;
  buildCheckoutRequest: (options: BuildCheckoutInput) => CheckoutRequest;
}

const CartContext = createContext<CartContextValue | undefined>(undefined);

function readStoredCart(): CartItemLocal[] {
  if (typeof window === 'undefined') {
    return [];
  }
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as CartItemLocal[]) : [];
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItemLocal[]>([]);
  const [hydrated, setHydrated] = useState<boolean>(false);

  useEffect(() => {
    let active = true;

    async function hydrateCart() {
      const stored = readStoredCart();
      await Promise.resolve();
      if (active) {
        setItems(stored);
        setHydrated(true);
      }
    }

    void hydrateCart();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!hydrated || typeof window === 'undefined') {
      return;
    }
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota errors
    }
  }, [items, hydrated]);

  const addItem = useCallback(
    (menu: MenuItemDto, quantity = 1, notes?: string) => {
      if (quantity < 1) {
        return;
      }

      setItems((prev) => {
        const existingIndex = prev.findIndex((entry) => entry.menu.id === menu.id);
        if (existingIndex === -1) {
          const cappedQty = menu.stock > 0 ? Math.min(quantity, menu.stock) : quantity;
          return [...prev, { menu, quantity: cappedQty, notes }];
        }

        return prev.map((entry, idx) => {
          if (idx !== existingIndex) {
            return entry;
          }
          const nextQty = entry.quantity + quantity;
          const cappedQty = menu.stock > 0 ? Math.min(nextQty, menu.stock) : nextQty;
          return {
            ...entry,
            menu,
            quantity: cappedQty,
            notes: notes !== undefined ? notes : entry.notes,
          };
        });
      });
    },
    []
  );

  const updateQuantity = useCallback((menuItemId: string, quantity: number) => {
    if (quantity <= 0) {
      setItems((prev) => prev.filter((entry) => entry.menu.id !== menuItemId));
      return;
    }

    setItems((prev) =>
      prev.map((entry) => {
        if (entry.menu.id !== menuItemId) {
          return entry;
        }
        const cappedQty =
          entry.menu.stock > 0 ? Math.min(quantity, entry.menu.stock) : quantity;
        return { ...entry, quantity: cappedQty };
      })
    );
  }, []);

  const updateNotes = useCallback((menuItemId: string, notes: string) => {
    setItems((prev) =>
      prev.map((entry) =>
        entry.menu.id === menuItemId ? { ...entry, notes } : entry
      )
    );
  }, []);

  const removeItem = useCallback((menuItemId: string) => {
    setItems((prev) => prev.filter((entry) => entry.menu.id !== menuItemId));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const groupedByTenant = useMemo<CartTenantGroup[]>(() => {
    const groups = new Map<string, CartTenantGroup>();
    for (const entry of items) {
      const existing = groups.get(entry.menu.tenantId);
      const lineTotal = entry.menu.price * entry.quantity;
      if (existing) {
        existing.items.push(entry);
        existing.subtotal += lineTotal;
      } else {
        groups.set(entry.menu.tenantId, {
          tenant: entry.menu.tenant,
          items: [entry],
          subtotal: lineTotal,
        });
      }
    }
    return Array.from(groups.values());
  }, [items]);

  const totalItems = useMemo(
    () => items.reduce((sum, entry) => sum + entry.quantity, 0),
    [items]
  );

  const totalAmount = useMemo(
    () => items.reduce((sum, entry) => sum + entry.menu.price * entry.quantity, 0),
    [items]
  );

  const isMultiTenant = groupedByTenant.length > 1;

  const buildCheckoutRequest = useCallback(
    (options: BuildCheckoutInput): CheckoutRequest => ({
      items: items.map((entry) => ({
        menuItemId: entry.menu.id,
        quantity: entry.quantity,
        ...(entry.notes?.trim() ? { notes: entry.notes.trim() } : {}),
      })),
      fulfillmentMethod: options.fulfillmentMethod,
      ...(options.deliveryLocation?.trim()
        ? { deliveryLocation: options.deliveryLocation.trim() }
        : {}),
      paymentMethod: options.paymentMethod,
      ...(options.notes?.trim() ? { notes: options.notes.trim() } : {}),
    }),
    [items]
  );

  return (
    <CartContext.Provider
      value={{
        items,
        groupedByTenant,
        totalItems,
        totalAmount,
        isMultiTenant,
        hydrated,
        addItem,
        updateQuantity,
        updateNotes,
        removeItem,
        clearCart,
        buildCheckoutRequest,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart harus digunakan di dalam CartProvider');
  }
  return ctx;
}
