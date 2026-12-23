"use client";

/*eslint-disable @next/next/no-img-element */
import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import BottomNav from "@/components/BottomNav";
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
} from "lucide-react";

interface Product {
  id: string;
  name: string;
  price: number;
  mrp: number;
  unit: string;
  categories?: { slug: string; name: string } | null;
  image_url: string;
  is_available: boolean;
}

interface CartItem extends Product {
  quantity: number;
}

const CATEGORIES_SECTIONS = [
  {
    title: "Grocery & kitchen essentials",
    items: [
      {
        id: "Vegetables",
        label: "Vegetables & Fruits",
        image:
          "/images/a-vibrant-assortment-of-fresh-fruits-and-vegetables-isolated-on-a-transparent-background-free-png.webp",
      },
      {
        id: "Dairy",
        label: "Dairy, Bread & Eggs",
        image: "/images/category-dairy.webp",
      },
      {
        id: "Dryfruits",
        label: "Dry Fruits & Cereals",
        image: "/images/dry fruits.webp",
      },
      {
        id: "Groceries",
        label: "Grocery & Staples",
        image: "/images/grocery & staples.webp",
      },
      {
        id: "Oil",
        label: "Cooking Oil & Ghee",
        image: "/images/cooking oil & ghee.jpg",
      },
      {
        id: "Bakery",
        label: "Bakery & Biscuits",
        image: "/images/Biscuits-and-Bakery.avif",
      },
    ],
  },
  {
    title: "Beverages & Snacks",
    items: [
      {
        id: "Beverages",
        label: "Tea, Coffee & Milk Drinks",
        image: "/images/Tea, Coffee and Milk Premix Collection.png",
      },
      {
        id: "Snacks",
        label: "Snacks & Namkeen",
        image: "/images/snacks & namkeen image.webp",
      },
      {
        id: "Chocolates",
        label: "Chocolates & Sweets",
        image: "/images/chocolates-sweets-candy-BG7J8A.jpg",
      },
      {
        id: "Juices",
        label: "Juices & Soft Drinks",
        image: "/images/soft drinks & juice.webp",
      },
    ],
  },
];
export default function Home() {
  const [products, setProducts] = useState<Product[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const router = useRouter();
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [sortBy, setSortBy] = useState<
    "default" | "low-to-high" | "high-to-low"
  >("default");
  const [userLocation, setUserLocation] = useState<string>("Pooja Mini Mart");

  useEffect(() => {
    if (!navigator.geolocation) return;

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`,
          );
          const data = await res.json();
          const area =
            data.address?.suburb ||
            data.address?.neighbourhood ||
            data.address?.village ||
            data.address?.town ||
            data.address?.city_district ||
            "";
          const city =
            data.address?.city ||
            data.address?.state_district ||
            data.address?.state ||
            "";

          const formatted = [area, city].filter(Boolean).join(", ");
          if (formatted) setUserLocation(formatted);
        } catch {
          setUserLocation("Location unavailable");
        }
      },
      () => {
        setUserLocation("Location permission denied");
      },
    );
  }, []);
  const allCategories = CATEGORIES_SECTIONS.flatMap((section) => section.items);
  const [activeBannerIndex, setActiveBannerIndex] = useState(0);

  useEffect(() => {
    if (allCategories.length === 0) return;

    const timer = setInterval(() => {
      setActiveBannerIndex((prev) => (prev + 1) % allCategories.length);
    }, 3000);

    return () => clearInterval(timer);
  }, [allCategories.length]);
  const [isStoreOpen, setIsStoreOpen] = useState<boolean>(true);
  const [mounted, setMounted] = useState(false);

  // Active live order tracking state
  const [activeOrderId, setActiveOrderId] = useState<string | null>(null);
  const [activeOrderStatus, setActiveOrderStatus] = useState<string>("");

  // Checkout modal states
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [specialNote, setSpecialNote] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("COD");

  const [isSubmitting, setIsSubmitting] = useState(false);

  // Cart state
  const [cart, setCart] = useState<CartItem[]>([]);

  useEffect(() => {
    const prefillUserDetails = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;
      if (user.user_metadata?.full_name) {
        setCustomerName(user.user_metadata.full_name);
      }
      if (user.user_metadata?.phone) {
        setCustomerPhone(user.user_metadata.phone);
      }
      const { data: lastOrder } = await supabase
        .from("orders")
        .select("delivery_address")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (lastOrder?.delivery_address) {
        setDeliveryAddress(lastOrder.delivery_address);
      }
    };
    prefillUserDetails();
  }, []);

  useEffect(() => {
    setTimeout(() => {
      setMounted(true);
    }, 0);

    // Fetch Products
    const fetchProducts = async () => {
      const { data } = await supabase
        .from("products")
        .select("*, categories(slug, name)")
        .eq("is_available", true)
        .order("created_at", { ascending: false });

      if (data) setProducts(data);
    };

    // Fetch Store Open/Close Status
    const fetchStoreStatus = async () => {
      const { data } = await supabase
        .from("store_settings")
        .select("is_open")
        .eq("id", 1)
        .single();

      if (data) setIsStoreOpen(data.is_open);
    };

    fetchProducts();
    fetchStoreStatus();

    // Realtime Store Status Updates
    const storeChannel = supabase
      .channel("home-store-settings")
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "store_settings",
          filter: "id=eq.1",
        },
        (payload) => {
          setIsStoreOpen((payload.new as { is_open: boolean }).is_open);
        },
      )
      .subscribe();

    // Realtime Active Order Status Updates
    const savedOrderId = localStorage.getItem("pooja_active_order_id");
    let orderChannel: ReturnType<typeof supabase.channel> | null = null;

    if (savedOrderId) {
      setTimeout(() => {
        setActiveOrderId(savedOrderId);
      }, 0);

      const fetchOrderStatus = async () => {
        const { data } = await supabase
          .from("orders")
          .select("status")
          .eq("id", savedOrderId)
          .single();

        if (data) setActiveOrderStatus(data.status || "pending");
      };

      fetchOrderStatus();

      orderChannel = supabase
        .channel(`home-order-${savedOrderId}`)
        .on(
          "postgres_changes",
          {
            event: "UPDATE",
            schema: "public",
            table: "orders",
            filter: `id=eq.${savedOrderId}`,
          },
          (payload) => {
            setActiveOrderStatus((payload.new as { status: string }).status);
          },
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
          item.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item,
        );
      }
      return [...prev, { ...product, quantity: 1 }];
    });
  };
  const updateQuantity = (productId: string | number, delta: number) => {
    setCart((prevCart) =>
      prevCart
        .map((item) =>
          item.id === productId
            ? { ...item, quantity: item.quantity + delta }
            : item,
        )
        .filter((item) => item.quantity > 0),
    );
  };
  const removeFromCart = (productId: string) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.id === productId);
      if (existing && existing.quantity > 1) {
        return prev.map((item) =>
          item.id === productId
            ? { ...item, quantity: item.quantity - 1 }
            : item,
        );
      }
      return prev.filter((item) => item.id !== productId);
    });
  };

  const getItemQuantity = (productId: string) => {
    return cart.find((item) => item.id === productId)?.quantity || 0;
  };

  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
  const totalAmount = cart.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0,
  );
  const FREE_DELIVERY_THRESHOLD = 199;
  const DELIVERY_FEE =
    totalAmount > 0 && totalAmount < FREE_DELIVERY_THRESHOLD ? 20 : 0;
  const HANDLING_FEE = totalAmount > 0 ? 5 : 0;
  const grandTotal = totalAmount + DELIVERY_FEE + HANDLING_FEE;

  // Filtered products
  const filteredProducts = products
    .filter((product) => {
      const matchesSearch = product.name
        .toLowerCase()
        .includes(searchTerm.toLowerCase());
      const matchesCategory =
        selectedCategory === "all" ||
        product.categories?.slug === selectedCategory;
      return matchesCategory && matchesSearch;
    })
    .sort((a, b) => {
      if (sortBy === "low-to-high") {
        return a.price - b.price;
      } else if (sortBy === "high-to-low") {
        return b.price - a.price;
      }
      return 0;
    });

  // Place Order Handler
  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      alert("Please login or create an account to place your order.");
      setIsCheckoutOpen(false);
      router.push("/login");
      return;
    }
    if (!isStoreOpen) {
      alert("Sorry! Store is currently closed.");
      return;
    }
    if (
      !customerName ||
      !customerPhone ||
      !deliveryAddress ||
      cart.length === 0
    ) {
      alert("Please fill all delivery details.");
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
      .from("orders")
      .insert([
        {
          customer_name: customerName,
          customer_phone: customerPhone,
          delivery_address: deliveryAddress,
          items: orderItems,
          total_amount: grandTotal,
          status: "pending",
          user_id: user.id,
          special_note: specialNote,
          payment_method: paymentMethod,
        },
      ])
      .select()
      .single();

    if (error || !data) {
      alert("Failed to place order: " + (error?.message || "Unknown error"));
      setIsSubmitting(false);
      return;
    }

    // Save active order ID for live status banner
    localStorage.setItem("pooja_active_order_id", data.id);
    setActiveOrderId(data.id);
    setActiveOrderStatus("pending");

    // Open WhatsApp message with live tracking link
    const trackingUrl = `${window.location.origin}/order/${data.id}`;
    const itemsText = orderItems
      .map(
        (i) =>
          `- ${i.name} (${i.unit}) x ${i.quantity} = ₹${i.price * i.quantity}`,
      )
      .join("\n");

    const message = `*New Order - Pooja Mini Mart*\n\n*Name:* ${customerName}\n*Phone:* ${customerPhone}\n*Address:* ${deliveryAddress}\n\n*Items:*\n${itemsText}\n\n*Total Amount:* ₹${totalAmount}\n\n*Track Order:* ${trackingUrl}`;
    const whatsappUrl = `https://wa.me/919635888288?text=${encodeURIComponent(message)}`;

    setCart([]);
    setIsCheckoutOpen(false);
    setIsSubmitting(false);
    window.open(whatsappUrl, "_blank");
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
              <p className="text-[11px] font-medium text-emerald-700 truncate max-w-[200px]">
                {userLocation}
              </p>
            </div>
            <span
              className={`text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1.5 border ${
                isStoreOpen
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                  : "bg-rose-50 text-rose-700 border-rose-200"
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  isStoreOpen ? "bg-emerald-500 animate-pulse" : "bg-rose-500"
                }`}
              />
              {isStoreOpen ? "Open Now" : "Closed"}
            </span>
          </div>

          {/* Search Bar */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search for products..."
              className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 border-slate-200 rounded-xl pl-9 pr-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition"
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
                {activeOrderStatus === "packing"
                  ? "📦 Packing your items..."
                  : activeOrderStatus === "out_for_delivery"
                    ? "🛵 Out for delivery!"
                    : activeOrderStatus === "delivered"
                      ? "✅ Order Delivered!"
                      : activeOrderStatus === "cancelled"
                        ? "❌ Order Cancelled"
                        : "⏳ Order Received (Pending)"}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <Link
                href={`/order/${activeOrderId}`}
                className="text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-3 py-1.5 rounded-xl"
              >
                Track →
              </Link>
              {(activeOrderStatus === "delivered" ||
                activeOrderStatus === "cancelled") && (
                <button
                  onClick={() => {
                    localStorage.removeItem("pooja_active_order_id");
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
            <span>
              Store is currently closed. You can browse items, and order once we
              reopen!
            </span>
          </div>
        )}
        {selectedCategory === "all" && (
          <>
            {/* Live Auto-Sliding Category Banner */}
            {allCategories.length > 0 &&
              (() => {
                const currentBanner = allCategories[activeBannerIndex];
                return (
                  <div
                    onClick={() => setSelectedCategory(currentBanner.id)}
                    className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-emerald-700 via-emerald-600 to-teal-600 text-white p-4 mb-5 cursor-pointer shadow-sm transition-all duration-500"
                  >
                    <div className="flex items-center justify-between gap-3">
                      {/* Left Text Content */}
                      <div className="min-w-0 flex-1">
                        <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider bg-white/20 px-2.5 py-0.5 rounded-full">
                          <span className="w-1.5 h-1.5 rounded-full bg-red-400 animate-pulse" />
                          Lowest Prices
                        </span>

                        <h2 className="text-lg font-extrabold mt-2 leading-tight truncate">
                          {currentBanner.label}
                        </h2>

                        <p className="text-xs text-emerald-100 mt-0.5">
                          Fast delivery right at your doorstep
                        </p>

                        <span className="inline-block mt-2.5 text-[11px] font-bold bg-white text-emerald-800 px-3 py-1 rounded-full">
                          Shop Now →
                        </span>
                      </div>

                      {/* Right Category Image */}
                      <div className="w-24 h-24 shrink-0 rounded-xl bg-white/95 p-2 flex items-center justify-center shadow-md">
                        <img
                          src={currentBanner.image}
                          alt={currentBanner.label}
                          className="w-full h-full object-contain"
                        />
                      </div>
                    </div>

                    {/* Bottom Slide Indicator Dots */}
                    <div
                      className="flex items-center justify-center gap-1.5 mt-3"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {allCategories.map((item, idx) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setActiveBannerIndex(idx)}
                          aria-label={`Show ${item.label}`}
                          className={`h-1.5 rounded-full transition-all duration-300 ${
                            idx === activeBannerIndex
                              ? "w-5 bg-white"
                              : "w-1.5 bg-white/40 hover:bg-white/70"
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                );
              })()}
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
                          document
                            .getElementById("products-section")
                            ?.scrollIntoView({ behavior: "smooth" });
                        }}
                        className="flex flex-col items-center text-center group"
                      >
                        <div
                          className={`w-full aspect-square rounded-2xl p-2 flex items-center justify-center transition ${
                            selectedCategory === item.id
                              ? "bg-emerald-100 ring-2 ring-emerald-600"
                              : "bg-[#e8f4f5] group-hover:bg-[#d6ecef]"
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
          </>
        )}
        {/* Products Grid */}
        <div id="products-section">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              {selectedCategory !== "all" && (
                <button
                  onClick={() => setSelectedCategory("all")}
                  className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200"
                >
                  ← Back
                </button>
              )}
              <h3 className="font-bold text-slate-800 text-sm">
                {selectedCategory === "all"
                  ? "Popular Grocery Items"
                  : selectedCategory}
              </h3>
            </div>
            <span className="text-xs text-slate-500 font-medium">
              {filteredProducts.length} items
            </span>
          </div>
          {filteredProducts.length === 0 ? (
            <div className="bg-white rounded-2xl p-10 text-center border border-slate-200">
              <p className="text-sm font-semibold text-slate-600">
                No products found
              </p>
              <p className="text-xs text-slate-400 mt-1">
                Try searching for something else.
              </p>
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
                      <p className="text-[10px] text-slate-400 font-semibold">
                        {product.unit}
                      </p>
                      <h4 className="text-xs font-bold text-slate-800 line-clamp-2 mt-0.5 min-h-[2rem]">
                        {product.name}
                      </h4>
                    </div>

                    <div className="flex items-center justify-between mt-3">
                      <div>
                        <p className="text-sm font-extrabold text-slate-900">
                          ₹{product.price}
                        </p>
                        {product.mrp > product.price && (
                          <p className="text-[10px] text-slate-400 line-through">
                            ₹{product.mrp}
                          </p>
                        )}
                      </div>

                      {qty === 0 ? (
                        <button
                          onClick={() => addToCart(product)}
                          disabled={!isStoreOpen}
                          className={`text-xs font-bold px-3.5 py-1.5 rounded-xl border transition ${
                            isStoreOpen
                              ? "bg-emerald-50 text-emerald-700 border-emerald-300 hover:bg-emerald-600 hover:text-white"
                              : "bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed"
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
                          <span className="text-xs font-bold min-w-[14px] text-center">
                            {qty}
                          </span>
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
      {/* Pooja Mini Mart - Split Category & Product View */}
      {selectedCategory !== "all" && (
        <div className="fixed inset-0 z-50 bg-white flex flex-col">
          {/* Top Header: Back button, Category Title & Live Location */}
          <header className="flex items-center justify-between px-3 py-2.5 border-b border-slate-200 bg-white shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <button
                onClick={() => {
                  setSelectedCategory("all");
                  setSortBy("default");
                }}
                className="w-8 h-8 shrink-0 flex items-center justify-center rounded-full bg-slate-100 text-slate-800 font-bold hover:bg-slate-200 transition"
                aria-label="Back to home"
              >
                ←
              </button>
              <div className="min-w-0">
                <h1 className="text-sm font-bold text-slate-900 leading-tight truncate">
                  {selectedCategory}
                </h1>
                <p className="text-[11px] text-emerald-700 font-medium truncate">
                  {userLocation}
                </p>
              </div>
            </div>
            <span className="text-xs text-slate-500 font-medium shrink-0 ml-2">
              {filteredProducts.length} items
            </span>
          </header>

          {/* Main Split Body */}
          <div className="flex flex-1 overflow-hidden">
            {/* Left Sidebar: Category Navigation */}
            <aside className="w-[84px] border-r border-slate-200 bg-slate-50 overflow-y-auto shrink-0 py-2 space-y-1.5">
              {CATEGORIES_SECTIONS.flatMap((s) => s.items).map((item) => {
                const isActive = selectedCategory === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setSelectedCategory(item.id)}
                    className={`w-full flex flex-col items-center px-1.5 py-2 relative transition ${
                      isActive ? "bg-white" : "hover:bg-slate-100"
                    }`}
                  >
                    {isActive && (
                      <span className="absolute right-0 top-2 bottom-2 w-1 bg-emerald-600 rounded-l-full" />
                    )}
                    <div
                      className={`w-12 h-12 rounded-xl overflow-hidden flex items-center justify-center p-1 border ${
                        isActive
                          ? "bg-emerald-50 border-emerald-500"
                          : "bg-white border-slate-200"
                      }`}
                    >
                      <img
                        src={item.image}
                        alt={item.label}
                        className="w-full h-full object-contain"
                      />
                    </div>
                    <span
                      className={`text-[10px] mt-1 leading-tight text-center ${
                        isActive
                          ? "font-bold text-emerald-700"
                          : "text-slate-600"
                      }`}
                    >
                      {item.label}
                    </span>
                  </button>
                );
              })}
            </aside>

            {/* Right Panel: Sort Bar & Product Grid */}
            <div className="flex-1 overflow-y-auto bg-white p-2.5">
              {/* Horizontal Sort Filter */}
              <div className="flex items-center gap-2 overflow-x-auto pb-2.5 mb-2.5 border-b border-slate-100">
                <button
                  onClick={() => setSortBy("default")}
                  className={`px-2.5 py-1 rounded-lg border text-xs font-medium whitespace-nowrap transition ${
                    sortBy === "default"
                      ? "bg-emerald-50 border-emerald-500 text-emerald-700"
                      : "border-slate-300 text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  All Items
                </button>
                <button
                  onClick={() => setSortBy("low-to-high")}
                  className={`px-2.5 py-1 rounded-lg border text-xs font-medium whitespace-nowrap transition ${
                    sortBy === "low-to-high"
                      ? "bg-emerald-50 border-emerald-500 text-emerald-700"
                      : "border-slate-300 text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  Price: Low to High
                </button>
                <button
                  onClick={() => setSortBy("high-to-low")}
                  className={`px-2.5 py-1 rounded-lg border text-xs font-medium whitespace-nowrap transition ${
                    sortBy === "high-to-low"
                      ? "bg-emerald-50 border-emerald-500 text-emerald-700"
                      : "border-slate-300 text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  Price: High to Low
                </button>
              </div>

              {/* 2-Column Product Grid */}
              {filteredProducts.length === 0 ? (
                <div className="text-center py-16 text-slate-500 text-sm">
                  No products available in this category yet.
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2.5 pb-20">
                  {filteredProducts.map((product) => (
                    <div
                      key={product.id}
                      className="border border-slate-200 rounded-xl p-2 flex flex-col justify-between bg-white shadow-sm"
                    >
                      <div className="aspect-square w-full bg-slate-50 rounded-lg overflow-hidden mb-2 flex items-center justify-center">
                        <img
                          src={product.image_url}
                          alt={product.name}
                          className="w-full h-full object-contain p-1"
                        />
                      </div>
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-[10px] font-semibold text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded">
                            {product.unit}
                          </span>
                          <button
                            onClick={() => addToCart(product)}
                            className="text-[11px] font-bold text-emerald-700 border border-emerald-600 bg-emerald-50 hover:bg-emerald-600 hover:text-white px-3 py-0.5 rounded-lg transition"
                          >
                            ADD
                          </button>
                        </div>
                        <div className="flex items-baseline gap-1.5">
                          <span className="text-xs font-bold text-slate-900">
                            ₹{product.price}
                          </span>
                          {product.mrp && (
                            <span className="text-[10px] text-slate-400 line-through">
                              ₹{product.mrp}
                            </span>
                          )}
                        </div>
                        <h4 className="text-[11px] font-medium text-slate-800 line-clamp-2 mt-0.5 leading-snug">
                          {product.name}
                        </h4>
                        <p className="text-[10px] text-emerald-700 font-medium mt-1">
                          Fast Delivery
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
      {/* Sticky Bottom Cart Bar */}
      {totalItems > 0 && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[60] w-[92%] max-w-md">
          <button
            onClick={() => setIsCheckoutOpen(true)}
            className="bg-[#0c831f] hover:bg-[#096b19] text-white rounded-full px-5 py-2.5 shadow-xl flex items-center gap-3 transition"
          >
            <div className="text-left leading-tight">
              <p className="text-sm font-extrabold">View Cart</p>
              <p className="text-[11px] text-emerald-100 font-medium">
                {totalItems} items • ₹{totalAmount}
              </p>
            </div>
            <span className="bg-white/20 rounded-full p-1 text-xs font-bold flex">
              Proceed to Order →
            </span>
          </button>
        </div>
      )}

      {/* Checkout Modal */}
      {isCheckoutOpen && (
        <div className="fixed inset-0 bg-black/50 z-70 items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl p-5 max-h-[90vh] overflow-y-auto shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <h3 className="font-extrabold text-base text-slate-800">
                Complete Your Order
              </h3>
              <button
                onClick={() => setIsCheckoutOpen(false)}
                className="p-1.5 hover:bg-slate-100 rounded-full text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-slate-50 rounded-2xl p-3 mb-4 space-y-1.5">
              <div className="space-y-3 max-h-56 overflow-y-auto pr-1 mb-4">
                {cart.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 bg-slate-50 border border-slate-200 rounded-xl p-2"
                  >
                    {/* Product Image */}
                    <div className="w-12 h-12 shrink-0 rounded-lg bg-white border border-slate-200 p-1 flex items-center justify-center overflow-hidden">
                      <img
                        src={item.image_url}
                        alt={item.name}
                        className="w-full h-full object-contain"
                      />
                    </div>

                    {/* Product Name & Unit */}
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-slate-900 truncate">
                        {item.name}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {item.unit} • ₹{item.price}
                      </p>
                    </div>

                    {/* Quantity - / + Controls */}
                    <div className="flex items-center gap-2 bg-emerald-600 text-white rounded-lg px-2 py-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.id, -1)}
                        className="w-5 h-5 flex items-center justify-center font-bold text-sm hover:bg-emerald-700 rounded transition"
                        aria-label="Decrease quantity"
                      >
                        -
                      </button>
                      <span className="text-xs font-bold min-w-[14px] text-center">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.id, 1)}
                        className="w-5 h-5 flex items-center justify-center font-bold text-sm hover:bg-emerald-700 rounded transition"
                        aria-label="Increase quantity"
                      >
                        +
                      </button>
                    </div>

                    {/* Item Total Price */}
                    <div className="text-xs font-bold text-slate-900 shrink-0 min-w-[44px] text-right">
                      ₹{item.price * item.quantity}
                    </div>
                  </div>
                ))}
              </div>
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 mt-2 space-y-1.5">
                <div className="flex items-center justify-between text-xs text-slate-600">
                  <span>Item Total</span>
                  <span>₹{totalAmount}</span>
                </div>
                <div className="flex items-center justify-between text-xs text-slate-600">
                  <span>Delivery Charge</span>
                  <span
                    className={
                      DELIVERY_FEE === 0 ? "font-bold text-emerald-700" : ""
                    }
                  >
                    {DELIVERY_FEE === 0 ? "FREE" : `₹${DELIVERY_FEE}`}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs text-slate-600">
                  <span>Handling Fee</span>
                  <span>₹{HANDLING_FEE}</span>
                </div>
                {DELIVERY_FEE > 0 && (
                  <p className="text-[11px] font-medium text-emerald-700 pt-1">
                    Add ₹{FREE_DELIVERY_THRESHOLD - totalAmount} more for FREE
                    Delivery
                  </p>
                )}
                <div className="flex items-center justify-between pt-2 border-t border-slate-200">
                  <span className="text-sm font-extrabold text-slate-900">
                    Grand Total
                  </span>
                  <span className="text-base font-extrabold text-emerald-700">
                    ₹{grandTotal}
                  </span>
                </div>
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
              <div>
                <label className="text-xs font-semibold text-slate-600">
                  Special Note (Optional)
                </label>
                <input
                  type="text"
                  placeholder="Special Note (e.g. fresh paneer, call before delivery)"
                  value={specialNote}
                  onChange={(e) => setSpecialNote(e.target.value)}
                  className="w-full mt-1 border border-slate-300 rounded-xl px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-600"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600">
                  Payment Method
                </label>
                <div className="grid grid-cols-1 gap-2 mt-1.5">
                  {[
                    { id: "COD", label: "Cash on Delivery (COD)" },
                    { id: "UPI", label: "UPI (GPay / PhonePe / Paytm)" },
                    { id: "CARD", label: "Credit / Debit Card" },
                  ].map((method) => (
                    <label
                      key={method.id}
                      className={`flex items-center gap-2.5 border rounded-xl px-3 py-2 text-xs font-semibold cursor-pointer transition ${
                        paymentMethod === method.id
                          ? "border-emerald-600 bg-emerald-50 text-emerald-800"
                          : "border-slate-200 bg-white text-slate-700"
                      }`}
                    >
                      <input
                        type="radio"
                        name="paymentMethod"
                        value={method.id}
                        checked={paymentMethod === method.id}
                        onChange={(e) => setPaymentMethod(e.target.value)}
                        className="accent-emerald-600"
                      />
                      <span>{method.label}</span>
                    </label>
                  ))}
                </div>
              </div>
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-400 text-white font-bold py-3 rounded-xl text-sm flex items-center justify-center gap-2 shadow-sm transition"
              >
                <CheckCircle2 className="w-4 h-4" />
                {isSubmitting
                  ? "Placing Order..."
                  : `Place Order (₹${grandTotal})`}
              </button>
            </form>
          </div>
        </div>
      )}
      <BottomNav />
    </div>
  );
}
