import type { ReactNode } from 'react';
import { Footer } from '@/components/customer/Footer';
import { Navbar } from '@/components/layout/Navbar';
import { CartProvider } from '@/context/CartContext';

export default function CustomerLayout({ children }: { children: ReactNode }) {
    return (
        <div className="flex min-h-screen flex-col bg-kanpus-ice">
            <CartProvider>
            <Navbar />
            <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">
                {children}
            </main>
            <Footer />
            </CartProvider>
        </div>
    );
}
