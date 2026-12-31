"use client";
import { useRouter } from "next/navigation";
import React, { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import PartnerApprovals from "./PartnerApprovals";
import {
  PlusCircle,
  Package,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  ShoppingBag,
  Phone,
  MapPin,
  Clock,
  RefreshCw,
  Power,
  Users,
} from "lucide-react";
import Link from "next/link";

interface Product {
  id: string;
  name: string;
  price: number;
  mrp: number;
  unit: string;
  category?: string;
  image_url: string;
  is_available: boolean;
}

interface OrderItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
  unit: string;
}

interface Order {
  id: string;
  customer_name: string;
  customer_phone: string;
  delivery_address: string;
  items: OrderItem[];
  total_amount: number;
  status: string;
  created_at: string;
  payment_method?: string;
  special_note?: string;
}

export default function AdminPage() {
  const ADMIN_EMAIL = "raghavendraray5104@gmail.com";
  const router = useRouter();
  const [isAuthorized, setIsAuthorized] = useState(false);

  const [activeTab, setActiveTab] = useState<
    "orders" | "products" | "partners"
  >("orders");

  // Store Open/Close state
  const [isStoreOpen, setIsStoreOpen] = useState<boolean>(true);
  const [updatingStore, setUpdatingStore] = useState<boolean>(false);

  // Product states
  const [products, setProducts] = useState<Product[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [msg, setMsg] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Form states
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [mrp, setMrp] = useState("");
  const [unit, setUnit] = useState("1 kg");
  const [category, setCategory] = useState("Groceries");
  const [imageUrl, setImageUrl] = useState("");

  // Orders states
  const [orders, setOrders] = useState<Order[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);

  useEffect(() => {
    const checkAdmin = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.push("/login");
        return;
      }

      if (user.email !== ADMIN_EMAIL) {
        router.push("/");
        return;
      }

      setIsAuthorized(true);
    };

    checkAdmin();
  }, [router]);

  const fetchStoreStatus = async () => {
    const { data } = await supabase
      .from("store_settings")
      .select("is_open")
      .eq("id", 1)
      .single();

    if (data) {
      setIsStoreOpen(data.is_open);
    }
  };

  const toggleStoreStatus = async () => {
    setUpdatingStore(true);
    const nextStatus = !isStoreOpen;
    const { error } = await supabase
      .from("store_settings")
      .update({ is_open: nextStatus })
      .eq("id", 1);

    if (!error) {
      setIsStoreOpen(nextStatus);
    } else {
      alert("Failed to update store status: " + error.message);
    }
    setUpdatingStore(false);
  };

  const fetchProducts = async () => {
    setLoadingProducts(true);
    const { data } = await supabase
      .from("products")
      .select("*")
      .order("created_at", { ascending: false });

    if (data) setProducts(data);
    setLoadingProducts(false);
  };

  const fetchOrders = async () => {
    setLoadingOrders(true);
    const { data, error } = await supabase
      .from("orders")
      .select("*")
      .order("created_at", { ascending: false });

    if (!error && data) {
      setOrders(data);
    }
    setLoadingOrders(false);
  };

  useEffect(() => {
    const initialFetchTimer = window.setTimeout(() => {
      void fetchStoreStatus();
      void fetchProducts();
      void fetchOrders();
    }, 0);

    // Live order updates in Admin dashboard
    const ordersChannel = supabase
      .channel("admin-orders-realtime")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "orders" },
        () => {
          fetchOrders();
        },
      )
      .subscribe();

    return () => {
      window.clearTimeout(initialFetchTimer);
      void supabase.removeChannel(ordersChannel);
    };
  }, []);

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);

    if (!name || !price || !mrp) {
      setMsg({
        type: "error",
        text: "Please fill Product Name, Selling Price, and MRP.",
      });
      return;
    }

    const { error } = await supabase.from("products").insert([
      {
        name,
        price: parseFloat(price),
        mrp: parseFloat(mrp),
        unit,
        category,
        image_url:
          imageUrl ||
          "https://images.unsplash.com/photo-1542838132-92c53300491e?w=300",
        is_available: true,
      },
    ]);

    if (error) {
      setMsg({ type: "error", text: "Error: " + error.message });
    } else {
      setMsg({ type: "success", text: "Product added successfully!" });
      setName("");
      setPrice("");
      setMrp("");
      setImageUrl("");
      fetchProducts();
    }
  };

  const toggleAvailability = async (id: string, currentStatus: boolean) => {
    await supabase
      .from("products")
      .update({ is_available: !currentStatus })
      .eq("id", id);
    fetchProducts();
  };

  const updateOrderStatus = async (orderId: string, newStatus: string) => {
    await supabase
      .from("orders")
      .update({ status: newStatus })
      .eq("id", orderId);
    fetchOrders();
  };

  if (!isAuthorized) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm font-semibold text-slate-600">
        Checking access...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-20">
      {/* Admin Header */}
      <header className="bg-slate-900 text-white px-4 py-4 sticky top-0 z-30 shadow-md">
        <div className="max-w-3xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="p-1 hover:bg-slate-800 rounded-lg text-slate-300 hover:text-white"
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div>
              <h1 className="font-extrabold text-base tracking-tight text-emerald-400">
                POOJA MINI MART - ADMIN
              </h1>
              <p className="text-[11px] text-slate-400">
                Store Control Dashboard
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Store Open/Close Master Switch */}
            <button
              onClick={toggleStoreStatus}
              disabled={updatingStore}
              className={`text-xs font-bold px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition shadow-sm ${
                isStoreOpen
                  ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 hover:bg-emerald-500/30"
                  : "bg-rose-500/20 text-rose-300 border border-rose-500/40 hover:bg-rose-500/30"
              }`}
            >
              <Power className="w-3.5 h-3.5" />
              {updatingStore
                ? "Updating..."
                : isStoreOpen
                  ? "Store: OPEN"
                  : "Store: CLOSED"}
            </button>

            <Link
              href="/"
              className="text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-semibold px-3 py-1.5 rounded-lg"
            >
              View Store →
            </Link>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="max-w-3xl mx-auto flex flex-wrap gap-2 mt-4">
          <button
            onClick={() => setActiveTab("orders")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
              activeTab === "orders"
                ? "bg-emerald-600 text-white shadow"
                : "bg-slate-800 text-slate-400 hover:text-white"
            }`}
          >
            <ShoppingBag className="w-4 h-4" />
            Customer Orders ({orders.length})
          </button>
          <button
            onClick={() => setActiveTab("products")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
              activeTab === "products"
                ? "bg-emerald-600 text-white shadow"
                : "bg-slate-800 text-slate-400 hover:text-white"
            }`}
          >
            <Package className="w-4 h-4" />
            Products Inventory ({products.length})
          </button>
          <button
            onClick={() => setActiveTab("partners")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
              activeTab === "partners"
                ? "bg-emerald-600 text-white shadow"
                : "bg-slate-800 text-slate-400 hover:text-white"
            }`}
          >
            <Users className="w-4 h-4" />
            Delivery Partners
          </button>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 mt-6">
        {/* ===================== ORDERS TAB ===================== */}
        {activeTab === "orders" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-slate-800 text-base flex items-center gap-2">
                <ShoppingBag className="w-5 h-5 text-emerald-600" />
                Recent Orders
              </h2>
              <button
                onClick={fetchOrders}
                className="text-xs bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 px-3 py-1.5 rounded-lg font-semibold shadow-sm flex items-center gap-1"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Refresh
              </button>
            </div>

            {loadingOrders ? (
              <p className="text-xs text-slate-400 text-center py-10">
                Loading orders...
              </p>
            ) : orders.length === 0 ? (
              <div className="bg-white rounded-2xl p-10 text-center border border-slate-200">
                <ShoppingBag className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                <p className="text-sm font-semibold text-slate-700">
                  No orders received yet
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  Place a test order from the storefront!
                </p>
              </div>
            ) : (
              <div className="space-y-3.5">
                {orders.map((order) => (
                  <div
                    key={order.id}
                    className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm space-y-3"
                  >
                    <div className="flex items-start justify-between border-b border-slate-100 pb-3">
                      <div>
                        <h3 className="font-bold text-sm text-slate-900">
                          {order.customer_name}
                        </h3>
                        <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                          <Phone className="w-3.5 h-3.5 text-slate-400" />{" "}
                          {order.customer_phone}
                        </p>
                        <div className="flex flex-wrap items-center gap-2 mt-2">
                          <span
                            className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                              order.payment_method === "UPI"
                                ? "bg-purple-50 text-purple-700 border border-purple-200"
                                : order.payment_method === "CARD"
                                  ? "bg-blue-50 text-blue-700 border border-blue-200"
                                  : "bg-amber-50 text-amber-800 border border-amber-200"
                            }`}
                          >
                            {order.payment_method || "COD"}
                          </span>
                          {order.special_note && (
                            <span className="text-[11px] text-slate-700 bg-slate-100 border border-slate-200 px-2.5 py-0.5 rounded-full">
                              Note: {order.special_note}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`text-[11px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider ${
                            order.status === "delivered"
                              ? "bg-emerald-100 text-emerald-800"
                              : order.status === "out_for_delivery"
                                ? "bg-blue-100 text-blue-800"
                                : order.status === "packing"
                                  ? "bg-purple-100 text-purple-800"
                                  : order.status === "cancelled"
                                    ? "bg-rose-100 text-rose-800"
                                    : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {order.status === "out_for_delivery"
                            ? "Out For Delivery"
                            : order.status || "Pending"}
                        </span>
                        <select
                          value={order.status || "pending"}
                          onChange={(e) =>
                            updateOrderStatus(order.id, e.target.value)
                          }
                          className="text-xs font-semibold border border-slate-300 rounded-lg px-2.5 py-1 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer shadow-sm"
                        >
                          <option value="pending">Pending (Received)</option>
                          <option value="packing">Packing Items</option>
                          <option value="out_for_delivery">
                            Out for Delivery
                          </option>
                          <option value="delivered">Delivered</option>
                          <option value="cancelled">Cancelled</option>
                        </select>
                      </div>
                    </div>

                    <div className="text-xs text-slate-600 bg-slate-50 p-2.5 rounded-xl flex items-start gap-2">
                      <MapPin className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                      <span>{order.delivery_address}</span>
                    </div>

                    <div>
                      <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                        Order Items:
                      </p>
                      <div className="space-y-1">
                        {Array.isArray(order.items) &&
                          order.items.map((item, idx) => (
                            <div
                              key={idx}
                              className="flex justify-between text-xs text-slate-700"
                            >
                              <span>
                                {item.name} ({item.unit}) ×{" "}
                                <strong>{item.quantity}</strong>
                              </span>
                              <span className="font-semibold">
                                ₹{item.price * item.quantity}
                              </span>
                            </div>
                          ))}
                      </div>
                    </div>

                    <div className="border-t border-slate-100 pt-3 flex justify-between items-center text-xs">
                      <span className="text-slate-400 flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        {new Date(order.created_at).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}{" "}
                        • {new Date(order.created_at).toLocaleDateString()}
                      </span>
                      <div className="flex items-center gap-3">
                        <Link
                          href={`https://wa.me/${order.customer_phone}?text=Hello ${order.customer_name}, regarding your order from Pooja Mini Mart.`}
                          target="_blank"
                          className="text-xs font-bold text-emerald-600 hover:text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-1 rounded-lg"
                        >
                          WhatsApp
                        </Link>
                      </div>
                      <div className="text-sm font-bold text-emerald-700">
                        Total Amount: ₹{order.total_amount}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ===================== PRODUCTS TAB ===================== */}
        {activeTab === "products" && (
          <div className="space-y-6">
            {msg && (
              <div
                className={`p-3 rounded-xl flex items-center gap-2 text-xs font-semibold ${
                  msg.type === "success"
                    ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                    : "bg-rose-100 text-rose-800 border border-rose-300"
                }`}
              >
                {msg.type === "success" ? (
                  <CheckCircle2 className="w-4 h-4" />
                ) : (
                  <AlertCircle className="w-4 h-4" />
                )}
                {msg.text}
              </div>
            )}

            <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-3 mb-4">
                <PlusCircle className="w-5 h-5 text-emerald-600" />
                <h2 className="font-bold text-slate-800 text-sm">
                  Add New Product
                </h2>
              </div>

              <form onSubmit={handleAddProduct} className="space-y-3.5">
                <div>
                  <label className="text-xs font-semibold text-slate-600">
                    Product Name
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Fortune Refined Sunflower Oil"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full mt-1 border border-slate-300 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div>
                    <label className="text-xs font-semibold text-slate-600">
                      Selling Price (₹)
                    </label>
                    <input
                      type="number"
                      required
                      placeholder="135"
                      value={price}
                      onChange={(e) => setPrice(e.target.value)}
                      className="w-full mt-1 border border-slate-300 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-600">
                      MRP (₹)
                    </label>
                    <input
                      type="number"
                      required
                      placeholder="165"
                      value={mrp}
                      onChange={(e) => setMrp(e.target.value)}
                      className="w-full mt-1 border border-slate-300 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-600">
                      Unit / Pack
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="1 Ltr / 500g"
                      value={unit}
                      onChange={(e) => setUnit(e.target.value)}
                      className="w-full mt-1 border border-slate-300 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-600">
                      Category
                    </label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full mt-1 border border-slate-300 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
                    >
                      <option value="Groceries">Groceries</option>
                      <option value="Dairy">Dairy & Milk</option>
                      <option value="Vegetables">Vegetables</option>
                      <option value="Beverages">Tea & Drinks</option>
                      <option value="Snacks">Snacks</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-600">
                    Image Web Link
                  </label>
                  <input
                    type="url"
                    placeholder="https://..."
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    className="w-full mt-1 border border-slate-300 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 rounded-xl text-sm transition shadow-sm"
                >
                  + Save to Store
                </button>
              </form>
            </div>

            <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
                <div className="flex items-center gap-2">
                  <Package className="w-5 h-5 text-emerald-600" />
                  <h2 className="font-bold text-slate-800 text-sm">
                    Store Products ({products.length})
                  </h2>
                </div>
                <button
                  onClick={fetchProducts}
                  className="text-xs text-slate-500 hover:text-emerald-600 font-semibold"
                >
                  Refresh ⟳
                </button>
              </div>

              {loadingProducts ? (
                <p className="text-xs text-slate-400 text-center py-4">
                  Loading products...
                </p>
              ) : products.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-6">
                  No products found in store.
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {products.map((item) => (
                    <div
                      key={item.id}
                      className="py-3 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={item.image_url}
                          alt={item.name}
                          className="w-12 h-12 object-contain rounded-lg bg-slate-50"
                          loading="lazy"
                        />
                        <div>
                          <h4 className="text-xs font-bold text-slate-800">
                            {item.name}
                          </h4>
                          <p className="text-[11px] text-slate-500">
                            <span className="text-emerald-600 font-medium mr-1.5">
                              [{item.category || "Groceries"}]
                            </span>
                            {item.unit} • ₹{item.price}{" "}
                            <span className="line-through text-slate-400">
                              ₹{item.mrp}
                            </span>
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() =>
                            toggleAvailability(item.id, item.is_available)
                          }
                          className={`text-[11px] font-bold px-2.5 py-1 rounded-full border ${
                            item.is_available
                              ? "bg-emerald-50 text-emerald-700 border-emerald-300"
                              : "bg-rose-50 text-rose-700 border-rose-300"
                          }`}
                        >
                          {item.is_available ? "In Stock" : "Out of Stock"}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ===================== DELIVERY PARTNERS TAB ===================== */}
        {activeTab === "partners" && <PartnerApprovals />}
      </main>
    </div>
  );
}
