'use client';

/*eslint-disable @next/next/no-img-element */
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import {
  Search,
  Plus,
  Minus,
  X,
  Zap,
  MapPin,
  Phone,
  User,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';

interface Product {
  id: string;
  name: string;
  price: number;
  mrp: number;
  unit: string;
  categories?:{ slug: string; name: string } | null;
  image_url: string;
  is_available: boolean;
}

interface CartItem extends Product {
  quantity: number;
}

const CATEGORIES_SECTIONS = [
  {
    title: 'Grocery & kitchen essentials',
    items: [
      { id: 'Vegetables', label: 'Vegetables & Fruits' , image:'/images/a-vibrant-assortment-of-fresh-fruits-and-vegetables-isolated-on-a-transparent-background-free-png.webp' },
      { id: 'Dairy', label: 'Dairy, Bread & Eggs' , image: '/images/category-dairy.webp' },
      { id: 'Dryfruits', label: 'Dry Fruits & Cereals' , image: '/images/dry fruits.webp' },
      { id: 'Groceries', label: 'Grocery & Staples' , image: '/images/grocery & staples.webp' },
      { id: 'Oil' , label: 'Cooking Oil & Ghee' , image: '/images/cooking oil & ghee.jpg' },
      { id: 'Bakery', label: 'Bakery & Biscuits' , image: '/images/Biscuits-and-Bakery.avif' },
    ]
  },
  {
    title: 'Beverages & Snacks',
    items: [
      { id: 'Beverages', label: 'Tea, Coffee & Milk Drinks' , image: '/images/Tea, Coffee and Milk Premix Collection.png' },
      { id: 'Snacks', label: 'Snacks & Namkeen' , image: '/images/snacks & namkeen image.webp' },
      { id: 'Chocolates', label: 'Chocolates & Sweets' , image: '/images/chocolates-sweets-candy-BG7J8A.jpg' },
      { id: 'Juices', label: 'Juices & Soft Drinks' , image: '/images/soft drinks & juice.webp' },
    ]
  },
];
export default function Home() {
  const [products, setProducts] = useState<Product[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [isStoreOpen, setIsStoreOpen] = useState<boolean>(true);
  const [mounted, setMounted] = useState(false);

  // Active live order tracking state
  const [activeOrderId, setActiveOrderId] = useState<string | null>(null);
  const [activeOrderStatus, setActiveOrderStatus] = useState<string>('');

  // Checkout modal states
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Cart state
  const [cart, setCart] = useState<CartItem[]>([]);

  useEffect(() => {
    setTimeout(() => {
    setMounted(true);
    }, 0);

    // Fetch Products
    const fetchProducts = async () => {
      const { data } = await supabase
        .from('products')
        .select('*, categories(slug, name)')
        .eq('is_available', true)
        .order('created_at', { ascending: false });

      if (data) setProducts(data);
    };

    // Fetch Store Open/Close Status
    const fetchStoreStatus = async () => {
      const { data } = await supabase
        .from('store_settings')
        .select('is_open')
        .eq('id', 1)
        .single();

      if (data) setIsStoreOpen(data.is_open);
    };

    fetchProducts();
    fetchStoreStatus();

    // Realtime Store Status Updates
    const storeChannel = supabase
      .channel('home-store-settings')
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'store_settings', filter: 'id=eq.1' },
        (payload) => {
          setIsStoreOpen((payload.new as { is_open: boolean }).is_open);
        }
      )
      .subscribe();

    // Realtime Active Order Status Updates
    const savedOrderId = localStorage.getItem('pooja_active_order_id');
    let orderChannel: ReturnType<typeof supabase.channel> | null = null;

    if (savedOrderId) {
      setTimeout(() => {
        setActiveOrderId(savedOrderId);
      }, 0);

      const fetchOrderStatus = async () => {
        const { data } = await supabase
          .from('orders')
          .select('status')
          .eq('id', savedOrderId)
          .single();

        if (data) setActiveOrderStatus(data.status || 'pending');
      };

      fetchOrderStatus();

      orderChannel = supabase
        .channel(`home-order-${savedOrderId}`)
        .on(
          'postgres_changes',
          {
            event: 'UPDATE',
            schema: 'public',
            table: 'orders',
            filter: `id=eq.${savedOrderId}`,
          },
          (payload) => {
            setActiveOrderStatus((payload.new as { status: string }).status);
          }
        )
        .subscribe();
    }

    return () => {
      supabase.removeChannel(storeChannel);
      if (orderChannel) supabase.removeChannel(orderChannel);
    };
  }, []);

  // Cart helper functions
  const addToCart = (product: Product) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...prev, { ...product, quantity: 1 }];
    });
  };

  const removeFromCart = (productId: string) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.id === productId);
      if (existing && existing.quantity > 1) {
        return prev.map((item) =>
          item.id === productId ? { ...item, quantity: item.quantity - 1 } : item
        );
      }
      return prev.filter((item) => item.id !== productId);
    });
  };

  const getItemQuantity = (productId: string) => {
    return cart.find((item) => item.id === productId)?.quantity || 0;
  };

  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
  const totalAmount = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

  // Filtered products
  const filteredProducts = products.filter((product) => {
    const matchesSearch = product.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory =
      selectedCategory === 'all' ||
      product.categories?.slug === selectedCategory;
    return matchesCategory && matchesSearch;
  });

  // Place Order Handler
  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isStoreOpen) {
      alert('Sorry! Store is currently closed.');
      return;
    }
    if (!customerName || !customerPhone || !deliveryAddress || cart.length === 0) {
      alert('Please fill all delivery details.');
      return;
    }

    setIsSubmitting(true);

    const orderItems = cart.map((item) => ({
      id: item.id,
      name: item.name,
      price: item.price,
      quantity: item.quantity,
      unit: item.unit,
    }));

    const { data, error } = await supabase
      .from('orders')
      .insert([
        {
          customer_name: customerName,
          customer_phone: customerPhone,
          delivery_address: deliveryAddress,
          items: orderItems,
          total_amount: totalAmount,
          status: 'pending',
        },
      ])
      .select()
      .single();

    if (error || !data) {
      alert('Failed to place order: ' + (error?.message || 'Unknown error'));
      setIsSubmitting(false);
      return;
    }

    // Save active order ID for live status banner
    localStorage.setItem('pooja_active_order_id', data.id);
    setActiveOrderId(data.id);
    setActiveOrderStatus('pending');

    // Open WhatsApp message with live tracking link
    const trackingUrl = `${window.location.origin}/order/${data.id}`;
    const itemsText = orderItems
      .map((i) => `- ${i.name} (${i.unit}) x ${i.quantity} = ₹${i.price * i.quantity}`)
      .join('\n');

    const message = `*New Order - Pooja Mini Mart*\n\n*Name:* ${customerName}\n*Phone:* ${customerPhone}\n*Address:* ${deliveryAddress}\n\n*Items:*\n${itemsText}\n\n*Total Amount:* ₹${totalAmount}\n\n*Track Order:* ${trackingUrl}`;
    const whatsappUrl = `https://wa.me/919635888288?text=${encodeURIComponent(message)}`;

    setCart([]);
    setIsCheckoutOpen(false);
    setIsSubmitting(false);
    window.open(whatsappUrl, '_blank');
  };

  if (!mounted) return null;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-28">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-sm">
        <div className="max-w-3xl mx-auto px-4 py-3 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="font-extrabold text-lg text-emerald-700 tracking-tight flex items-center gap-1">
                <Zap className="w-5 h-5 fill-emerald-600 text-emerald-600" />
                POOJA MINI MART
              </h1>
              <p className="text-[11px] text-slate-500 font-medium">Instant Delivery • 15 Mins</p>
            </div>
            <span
              className={`text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1.5 border ${
                isStoreOpen
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-rose-50 text-rose-700 border-rose-200'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  isStoreOpen ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'
                }`}
              />
              {isStoreOpen ? 'Open Now' : 'Closed'}
            </span>
          </div>

          {/* Search Bar */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search atta, dal, oil, tea..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-slate-100 border border-slate-200 rounded-xl pl-9 pr-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition"
            />
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 mt-4 space-y-4">
        {/* Live Auto-Updating Order Status Banner */}
        {activeOrderId && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-3.5 flex items-center justify-between shadow-sm">
            <div>
              <p className="text-[11px] font-bold text-emerald-700 uppercase tracking-wider flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                Live Order Status
              </p>
              <p className="text-sm font-extrabold text-slate-800 mt-0.5 capitalize">
                {activeOrderStatus === 'packing'
                  ? '📦 Packing your items...'
                  : activeOrderStatus === 'out_for_delivery'
                  ? '🛵 Out for delivery!'
                  : activeOrderStatus === 'delivered'
                  ? '✅ Order Delivered!'
                  : activeOrderStatus === 'cancelled'
                  ? '❌ Order Cancelled'
                  : '⏳ Order Received (Pending)'}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <Link
                href={`/order/${activeOrderId}`}
                className="text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-3 py-1.5 rounded-xl"
              >
                Track →
              </Link>
              {(activeOrderStatus === 'delivered' || activeOrderStatus === 'cancelled') && (
                <button
                  onClick={() => {
                    localStorage.removeItem('pooja_active_order_id');
                    setActiveOrderId(null);
                  }}
                  className="text-xs text-slate-500 hover:text-slate-700 font-semibold px-1.5 py-1"
                >
                  ✕
                </button>
              )}
            </div>
          </div>
        )}

        {/* Store Closed Notice */}
        {!isStoreOpen && (
          <div className="bg-rose-50 border border-rose-200 rounded-2xl p-3.5 flex items-center gap-2.5 text-rose-800 text-xs font-semibold">
            <AlertCircle className="w-5 h-5 shrink-0 text-rose-600" />
            <span>Store is currently closed. You can browse items, and order once we reopen!</span>
          </div>
        )}
        {selectedCategory === 'all' && (<>
        {/* Promo Banner */}
        <div className="bg-gradient-to-r from-emerald-700 to-teal-600 text-white rounded-2xl p-5 shadow-sm">
          <span className="text-[10px] font-bold uppercase tracking-wider bg-white/20 px-2.5 py-1 rounded-full">
            Lowest Prices
          </span>
          <h2 className="text-xl font-extrabold mt-2">Daily Grocery & Essentials</h2>
          <p className="text-xs text-emerald-100 mt-0.5">Fast delivery right at your doorstep</p>
        </div>
         {/* Category Pills */}
          <div className="space-y-6">
  {CATEGORIES_SECTIONS.map((section) => (
    <div key={section.title}>
      <h2 className="text-base font-extrabold text-slate-900 mb-3">
        {section.title}
      </h2>
      <div className="grid grid-cols-4 gap-2.5 sm:gap-4">
        {section.items.map((item) => (
          <button
            key={item.id}
            onClick={() => {
              setSelectedCategory(item.id);
              document.getElementById('products-section')?.scrollIntoView({ behavior: 'smooth' });
            }}
             className="flex flex-col items-center text-center group"
          >
            <div
              className={`w-full aspect-square rounded-2xl p-2 flex items-center justify-center transition ${
                selectedCategory === item.id
                  ? 'bg-emerald-100 ring-2 ring-emerald-600'
                  : 'bg-[#e8f4f5] group-hover:bg-[#d6ecef]'
              }`}
            >
              <img
                src={item.image}
                alt={item.label}
                className="w-full h-full object-contain"
              />
            </div>
            <span className="text-[11px] font-bold text-slate-800 leading-tight mt-1.5 line-clamp-2">
              {item.label}
            </span>
          </button>
        ))}
      </div>
    </div>
  ))}
</div>
</>)}
        {/* Products Grid */}
        <div id="products-section">
          <div className="flex items-center justify-between mb-3">
  <div className="flex items-center gap-2">
    {selectedCategory !== 'all' && (
      <button
        onClick={() => setSelectedCategory('all')}
        className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200"
      >
        ← Back
      </button>
    )}
    <h3 className="font-bold text-slate-800 text-sm">
      {selectedCategory === 'all' ? 'Popular Grocery Items' : selectedCategory}
    </h3>
  </div>
  <span className="text-xs text-slate-500 font-medium">
    {filteredProducts.length} items
  </span>
</div>
          {filteredProducts.length === 0 ? (
            <div className="bg-white rounded-2xl p-10 text-center border border-slate-200">
              <p className="text-sm font-semibold text-slate-600">No products found</p>
              <p className="text-xs text-slate-400 mt-1">Try searching for something else.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {filteredProducts.map((product) => {
                const qty = getItemQuantity(product.id);
                return (
                  <div
                    key={product.id}
                    className="bg-white rounded-2xl p-3 border border-slate-200 shadow-sm flex flex-col justify-between"
                  >
                    <div>
                      <div className="relative aspect-square w-full rounded-xl bg-slate-50 overflow-hidden mb-2 p-2 flex items-center justify-center">
                        <img
                          src={product.image_url}
                          alt={product.name}
                          className="w-full h-full object-contain"
                          loading="lazy"
                        />
                      </div>
                      <p className="text-[10px] text-slate-400 font-semibold">{product.unit}</p>
                      <h4 className="text-xs font-bold text-slate-800 line-clamp-2 mt-0.5 min-h-[2rem]">
                        {product.name}
                      </h4>
                    </div>

                    <div className="flex items-center justify-between mt-3">
                      <div>
                        <p className="text-sm font-extrabold text-slate-900">₹{product.price}</p>
                        {product.mrp > product.price && (
                          <p className="text-[10px] text-slate-400 line-through">₹{product.mrp}</p>
                        )}
                      </div>

                      {qty === 0 ? (
                        <button
                          onClick={() => addToCart(product)}
                          disabled={!isStoreOpen}
                          className={`text-xs font-bold px-3.5 py-1.5 rounded-xl border transition ${
                            isStoreOpen
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-300 hover:bg-emerald-600 hover:text-white'
                              : 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
                          }`}
                        >
                          ADD
                        </button>
                      ) : (
                        <div className="flex items-center gap-1.5 bg-emerald-600 text-white rounded-xl px-1.5 py-1 shadow-sm">
                          <button
                            onClick={() => removeFromCart(product.id)}
                            className="p-0.5 hover:bg-emerald-700 rounded"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="text-xs font-bold min-w-[14px] text-center">{qty}</span>
                          <button
                            onClick={() => addToCart(product)}
                            className="p-0.5 hover:bg-emerald-700 rounded"
                          >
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

      {/* Sticky Bottom Cart Bar */}
      {totalItems > 0 && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-30">
          <button
            onClick={() => setIsCheckoutOpen(true)}
            className="bg-[#0c831f] hover:bg-[#096b19] text-white rounded-full px-5 py-2.5 shadow-xl flex items-center gap-3 transition"
          >
            <div className="text-left leading-tight">
              <p className="text-sm font-extrabold">View Cart</p>
              <p className="text-[11px] text-emerald-100 font-medium">{totalItems} items • ₹{totalAmount}</p>
            </div>
            <span className="bg-white/20 rounded-full p-1 text-xs font-bold flex">
              Proceed to Order →
            </span>
          </button>
        </div>
      )}

      {/* Checkout Modal */}
      {isCheckoutOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl p-5 max-h-[90vh] overflow-y-auto shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <h3 className="font-extrabold text-base text-slate-800">Complete Your Order</h3>
              <button
                onClick={() => setIsCheckoutOpen(false)}
                className="p-1.5 hover:bg-slate-100 rounded-full text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-slate-50 rounded-2xl p-3 mb-4 space-y-1.5">
              {cart.map((item) => (
                <div key={item.id} className="flex justify-between text-xs text-slate-700">
                  <span>
                    {item.name} ({item.unit}) × <strong>{item.quantity}</strong>
                  </span>
                  <span className="font-bold">₹{item.price * item.quantity}</span>
                </div>
              ))}
              <div className="border-t border-slate-200 pt-2 mt-2 flex justify-between text-sm font-extrabold text-emerald-700">
                <span>Total Amount</span>
                <span>₹{totalAmount}</span>
              </div>
            </div>

            <form onSubmit={handlePlaceOrder} className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-slate-600 flex items-center gap-1">
                  <User className="w-3.5 h-3.5" /> Full Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="Enter your name"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full mt-1 border border-slate-300 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-600 flex items-center gap-1">
                  <Phone className="w-3.5 h-3.5" /> Mobile Number
                </label>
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
                <label className="text-xs font-semibold text-slate-600 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" /> Delivery Address
                </label>
                <textarea
                  required
                  rows={2}
                  placeholder="House no., Landmark, Area"
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  className="w-full mt-1 border border-slate-300 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-400 text-white font-bold py-3 rounded-xl text-sm flex items-center justify-center gap-2 shadow-sm transition"
              >
                <CheckCircle2 className="w-4 h-4" />
                {isSubmitting ? 'Placing Order...' : `Place Order (₹${totalAmount})`}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}