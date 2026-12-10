export type MenuCategory = 'Drinks' | 'Indonesian' | 'International' | 'Desserts' | 'Snacks';
export type OrderStatus = 
| 'WAITING_PAYMENT' | 'PENDING' | 'PREPARING' |
'READY_FOR_PICKUP' | 'ON_DELIVERY' | 'COMPLETED' | 'CANCELLED';
export type PickupMethod = 'SELF_PICKUP' | 'DELIVERY';
export type PaymentMethod = 'QRIS' | 'CASH';

export interface Tenant {
    id: string;
    name: string;
    description: string;
    rating: number;
    reviewCount : number;
    isOpen: boolean;
    imageUrl: string;
}

export interface MenuItem {
    id: string;
    tenantId: string;
    tenantName: string;
    name: string;
    category: MenuCategory;
    tags: string[];
    price: number;
    stock: number;
    rating: number;
    reviewCount: number;
    description: string;
    isAvailable: boolean;
    tenantIsOpen: boolean;
    imageUrl: string;
}

export interface CartItem {
    menu: MenuItem;
    quantity: number;
    notes?: string;
}

export interface CustomerOrder {
    id: string;
    orderCode: string;
    createdAt: string;
    status: OrderStatus;
    pickupMethod: PickupMethod;
    deliveryLocation?: string;
    paymentMethod: PaymentMethod;
    estimatedMinutes: string;
    items: CartItem[];
    serviceFee: number;
    totalAmount: number;
}