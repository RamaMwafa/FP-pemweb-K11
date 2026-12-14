'use client'

import {
    createContext,
    useContext,
    useEffect,
    useMemo,
    useState,
    type ReactNode,
} from 'react';

export interface CartItem {
    menuId: string;
    name: string;
    price: number;
    imageUrl: string;
    tenantId: string;
    tenantName: string;
    quantity: number;
    note?: string;
}

interface CartContextValue {
    items: CartItem[];
    totalItems: number;
    subtotal: number;
    addItem: (item: CartItem) => void;
    updateQuantity: (menuId: string, quantity: number, note?: string) => void;
    removeItem: (menuId: string, note?: string) => void;
    clearCart: () => void;
}

const CartContext = createContext<CartContextValue | undefined>(undefined);
const STORAGE_KEY = 'kanpus_cart_v1';
const getItemKey = (menuId: string, note?: string) => `${menuId}::${(note ?? '').trim().toLowerCase()}`;

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        setItems(JSON.parse(saved) as CartItem[]);
      }
    } catch {
      // Abaikan jika localStorage tidak tersedia / rusak
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Abaikan error quota
    }
  }, [items, hydrated]);

  const addItem = (newItem: CartItem) => {
    setItems((prev) => {
      const key = getItemKey(newItem.menuId, newItem.note);
      const existingIndex = prev.findIndex(
        (item) => getItemKey(item.menuId, item.note) === key
      );

      if (existingIndex > -1) {
        const updated = [...prev];
        updated[existingIndex] = {
          ...updated[existingIndex],
          quantity: updated[existingIndex].quantity + newItem.quantity,
        };
        return updated;
      }

      return [...prev, { ...newItem, note: newItem.note?.trim() || '' }];
    });
  };

  const updateQuantity = (menuId: string, quantity: number, note?: string) => {
    const key = getItemKey(menuId, note);
    if (quantity <= 0) {
      setItems((prev) =>
        prev.filter((item) => getItemKey(item.menuId, item.note) !== key)
      );
      return;
    }

    setItems((prev) =>
      prev.map((item) =>
        getItemKey(item.menuId, item.note) === key
          ? { ...item, quantity }
          : item
      )
    );
  };

  const removeItem = (menuId: string, note?: string) => {
    const key = getItemKey(menuId, note);
    setItems((prev) =>
      prev.filter((item) => getItemKey(item.menuId, item.note) !== key)
    );
  };

  const clearCart = () => setItems([]);

  const totalItems = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );

  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [items]
  );

  return (
    <CartContext.Provider
      value={{
        items,
        totalItems,
        subtotal,
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart harus digunakan di dalam CartProvider');
  }
  return ctx;
}
