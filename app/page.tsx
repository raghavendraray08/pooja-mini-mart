'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import { ShoppingBag, Search, Plus, Minus, MapPin, Zap, X, CheckCircle2 } from 'lucide-react';
import { useCartStore } from '@/lib/cartstore';
import { supabase } from '@/lib/supabase';
import { useRouter } from 'next/navigation';

interface Product {
  id: string;
  name: string;
  price: number;
  mrp: number;
  unit: string;
  image_url: string;
  category?: string;
  is_available?: boolean;
}

const CATEGORIES = [
  { id: 'all', label: 'All Items' },
  { id: 'Groceries', label: 'Groceries' },
  { id: 'Dairy', label: 'Dairy & Milk' },
  { id: 'Vegetables', label: 'Vegetables' },
  { id: 'Beverages', label: 'Tea & Drinks' },
  { id: 'Snacks', label: 'Snacks & Munchies' },
];

export default function Home() {
  const router = useRouter();
  const [products, setProducts] = useState<Product[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [isStoreOpen, setIsStoreOpen] = useState<boolean>(true);
  const [mounted, setMounted] = useState(false);

  // Checkout modal states
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { items, addItem, removeItem, getTotalPrice, getTotalItems, clearCart } = useCartStore();

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true);

    async function fetchProducts() {
      try {
        const { data } = await supabase
          .from('products')
          .select('*')
          .eq('is_available', true);

        if (data && data.length > 0) {
          setProducts(data);
        }
      } catch (err) {
        console.log('Error fetching products:', err);
      }
    }

    async function fetchStoreStatus() {
      const { data } = await supabase
        .from('store_settings')
        .select('is_open')
        .eq('id', 1)
        .single();

      if (data) {
        setIsStoreOpen(data.is_open);
      }
    }

    fetchProducts();
    fetchStoreStatus();

    // Realtime listener for store Open/Close status
    const storeChannel = supabase
      .channel('store-status-channel')
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'store_settings', filter: 'id=eq.1' },
        (payload) => {
          setIsStoreOpen(payload.new.is_open);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(storeChannel);
    };
  }, []);

  const filteredProducts = products.filter((product) => {
    const matchesSearch = product.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory =
      selectedCategory === 'all' ||
      (product.category && product.category.toLowerCase() === selectedCategory.toLowerCase());
    return matchesSearch && matchesCategory;
  });

  const getItemQuantity = (id: string) => {
    if (!mounted) return 0;
    const item = items.find((i) => i.id === id);
    return item ? item.quantity : 0;
  };

  const handleFinalOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isStoreOpen) {
      alert('Sorry! Pooja Mini Mart is currently closed.');
      return;
    }
    if (!customerName || !customerPhone || !deliveryAddress) {
      alert('Please fill name, phone number, and address');
      return;
    }

    setIsSubmitting(true);

    try {
      const { data, error } = await supabase
        .from('orders')
        .insert([
          {
            customer_name: customerName,
            customer_phone: customerPhone,
            delivery_address: deliveryAddress,
            items: items,
            total_amount: getTotalPrice(),
            status: 'pending',
          },
        ])
        .select()
        .single();

      if (error || !data) {
        console.error('Order Insert Error:', error);
        alert('Failed to save order to database: ' + error?.message);
        setIsSubmitting(false);
        return;
      }

      const newOrderId = data.id;
      const trackingLink = `${window.location.origin}/order/${newOrderId}`;

      let message = `🛒 *NEW ORDER - POOJA MINI MART*\n`;
      message += `👤 *Customer:* ${customerName}\n`;
      message += `📞 *Phone:* ${customerPhone}\n`;
      message += `📍 *Address:* ${deliveryAddress}\n\n`;
      message += `*Items:*\n`;

      items.forEach((item, index) => {
        message += `${index + 1}. ${item.name} (${item.unit}) x ${item.quantity} = ₹${item.price * item.quantity}\n`;
      });

      message += `\n*Total Amount: ₹${getTotalPrice()}*`;
      message += `\n*Track Live Order:* ${trackingLink}`;
      message += `\n*Payment Mode:* Cash on Delivery / UPI`;

      const storeNumber = '919635888288';
      const whatsappUrl = `https://wa.me/${storeNumber}?text=${encodeURIComponent(message)}`;

      clearCart();
      setIsCheckoutOpen(false);
      setIsSubmitting(false);

      window.open(whatsappUrl, '_blank');
      router.push(`/order/${newOrderId}`);
    } catch (err: unknown) {
      console.error('Database sync error:', err);
      const message = err instanceof Error ? err.message : String(err);
      alert('Error: ' + message);
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-32">
      {/* Top Header */}
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-4 py-3 shadow-sm">
        <div className="max-w-md mx-auto flex items-center justify-between">
          <div>
            <div className="flex items-center gap-1 text-emerald-600 font-extrabold text-lg tracking-tight">
              <Zap className="w-5 h-5 fill-emerald-600" />
              <span>POOJA MINI MART</span>
            </div>
            <p className="text-xs text-slate-500 flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-slate-400" /> Instant Delivery • 15 Mins
            </p>
          </div>

          {/* Live Store Open/Closed Badge */}
          <span
            className={`px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1.5 ${
              isStoreOpen
                ? 'bg-emerald-100 text-emerald-700 border border-emerald-200'
                : 'bg-red-100 text-red-700 border border-red-200'
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                isStoreOpen ? 'bg-emerald-500 animate-pulse' : 'bg-red-500'
              }`}
            />
            {isStoreOpen ? 'Open Now' : 'Closed'}
          </span>
        </div>

        {/* Closed Banner Notice */}
        {!isStoreOpen && (
          <div className="max-w-md mx-auto mt-2.5 bg-red-50 border border-red-200 text-red-700 text-xs font-semibold px-3 py-2 rounded-xl text-center">
            Store is currently closed. Online orders will resume soon!
          </div>
        )}

        {/* Search Bar */}
        <div className="max-w-md mx-auto mt-2.5">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search atta, dal, oil, tea..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-slate-100 rounded-xl pl-9 pr-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
        </div>

        {/* Horizontal Category Filter */}
        <div className="max-w-md mx-auto mt-3 overflow-x-auto no-scrollbar flex gap-2 pb-1">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`whitespace-nowrap px-3.5 py-1.5 rounded-full text-xs font-bold transition shrink-0 ${
                selectedCategory === cat.id
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-md mx-auto px-4 mt-3">
        {/* Banner */}
        <div className="bg-gradient-to-r from-emerald-600 to-teal-700 text-white rounded-2xl p-4 shadow-sm">
          <span className="bg-white/20 text-white text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
            Lowest Prices
          </span>
          <h2 className="text-lg font-bold mt-1">Daily Grocery & Essentials</h2>
          <p className="text-xs text-emerald-100">Fast delivery right at your doorstep</p>
        </div>

        {/* Products Grid */}
        <div className="mt-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-bold text-slate-800 text-sm">
              {selectedCategory === 'all'
                ? 'Popular Grocery Items'
                : CATEGORIES.find((c) => c.id === selectedCategory)?.label}
            </h3>
            <span className="text-xs text-slate-400 font-semibold">{filteredProducts.length} items</span>
          </div>

          {filteredProducts.length === 0 ? (
            <div className="bg-white rounded-2xl p-8 text-center border border-slate-200 mt-2">
              <ShoppingBag className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              <p className="text-xs font-semibold text-slate-600">No items found in this category</p>
              <button
                onClick={() => setSelectedCategory('all')}
                className="mt-2 text-xs text-emerald-600 font-bold"
              >
                View all products
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              {filteredProducts.map((product) => {
                const qty = getItemQuantity(product.id);
                return (
                  <div
                    key={product.id}
                    className="bg-white rounded-xl border border-slate-200 p-2.5 flex flex-col justify-between shadow-sm"
                  >
                    <div className="relative aspect-square w-full rounded-lg bg-slate-50 overflow-hidden mb-2 flex items-center justify-center p-2">
                      <Image
                        src={product.image_url}
                        alt={product.name}
                        fill
                        sizes="(max-width: 640px) 50vw, 200px"
                        className="object-contain p-2"
                      />
                    </div>
                    <div>
                      <span className="text-[11px] text-slate-400 font-medium">{product.unit}</span>
                      <h4 className="text-xs font-semibold text-slate-800 line-clamp-2 leading-snug mt-0.5">
                        {product.name}
                      </h4>
                    </div>
                    <div className="mt-3 flex items-center justify-between pt-2 border-t border-slate-100">
                      <div>
                        <div className="text-sm font-bold text-slate-900">₹{product.price}</div>
                        <div className="text-[10px] text-slate-400 line-through">₹{product.mrp}</div>
                      </div>

                      {!isStoreOpen ? (
                        <span className="text-[10px] font-bold text-slate-400 bg-slate-100 px-2.5 py-1 rounded-lg">
                          Closed
                        </span>
                      ) : qty === 0 ? (
                        <button
                          onClick={() => addItem(product)}
                          className="bg-emerald-50 text-emerald-700 border border-emerald-600 px-3 py-1 rounded-lg text-xs font-bold hover:bg-emerald-600 hover:text-white transition"
                        >
                          ADD
                        </button>
                      ) : (
                        <div className="flex items-center bg-emerald-600 text-white rounded-lg">
                          <button onClick={() => removeItem(product.id)} className="p-1 hover:bg-emerald-700 rounded-l-lg">
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="px-2 text-xs font-bold">{qty}</span>
                          <button onClick={() => addItem(product)} className="p-1 hover:bg-emerald-700 rounded-r-lg">
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>

      {/* Floating Bottom Cart Bar */}
      {mounted && isStoreOpen && getTotalItems() > 0 && (
        <div className="fixed bottom-4 left-0 right-0 px-4 z-40">
          <div className="max-w-md mx-auto bg-emerald-600 text-white rounded-2xl p-3.5 shadow-xl flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="bg-emerald-700 p-2 rounded-xl">
                <ShoppingBag className="w-5 h-5 text-white" />
              </div>
              <div>
                <p className="text-xs font-medium text-emerald-100">{getTotalItems()} ITEMS</p>
                <p className="text-sm font-bold">₹{getTotalPrice()}</p>
              </div>
            </div>
            <button
              onClick={() => setIsCheckoutOpen(true)}
              className="bg-white text-emerald-700 font-bold text-xs px-4 py-2.5 rounded-xl shadow hover:bg-emerald-50 transition"
            >
              Checkout Now →
            </button>
          </div>
        </div>
      )}

      {/* Checkout Modal */}
      {isCheckoutOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-end sm:items-center justify-center p-0 sm:p-4 backdrop-blur-sm">
          <div className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-2xl p-5 shadow-2xl animate-in slide-in-from-bottom duration-200">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-bold text-slate-800 text-base">Delivery Details</h3>
              <button onClick={() => setIsCheckoutOpen(false)} className="p-1 text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleFinalOrder} className="mt-4 space-y-3">
              <div>
                <label className="text-xs font-semibold text-slate-600">Full Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Raghavendra Ray"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full mt-1 border border-slate-300 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-600">Phone Number (WhatsApp)</label>
                <input
                  type="tel"
                  required
                  placeholder="10-digit mobile number"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  className="w-full mt-1 border border-slate-300 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-600">Delivery Address</label>
                <textarea
                  required
                  rows={2}
                  placeholder="House No, Landmark, Area..."
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  className="w-full mt-1 border border-slate-300 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 flex justify-between items-center text-xs">
                <span className="text-slate-600">Total Bill Amount:</span>
                <span className="font-bold text-sm text-emerald-700">₹{getTotalPrice()}</span>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full bg-emerald-600 text-white font-bold py-3 rounded-xl text-sm hover:bg-emerald-700 transition flex items-center justify-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4" />
                {isSubmitting ? 'Placing Order...' : 'Send Order via WhatsApp'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}