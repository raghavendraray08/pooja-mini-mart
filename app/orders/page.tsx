"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import BottomNav from "@/components/BottomNav";
import Link from "next/link";
import {
  CheckCircle2,
  Clock,
  Package,
  Truck,
  MessageCircle,
} from "lucide-react";

interface OrderItem {
  id?: string | number;
  name: string;
  quantity: number;
  price: number;
  unit?: string;
}

interface Order {
  id: string | number;
  customer_name?: string;
  customer_phone?: string;
  delivery_address?: string;
  total_amount?: number;
  status?: string;
  special_note?: string;
  items?: OrderItem[];
  created_at?: string;
  delivery_partner_name?: string | null;
  estimated_minutes?: number | null;
  delivery_lat?: number | null;
  delivery_lng?: number | null;
}

const STATUS_STEPS = ["pending", "packed", "out for delivery", "delivered"];

function getStepIndex(status?: string) {
  const normalized = (status || "pending").toLowerCase();
  if (normalized === "delivered") return 3;
  if (normalized === "out for delivery" || normalized === "shipped") return 2;
  if (normalized === "packed" || normalized === "confirmed") return 1;
  return 0;
}

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchOrders = async () => {
      const { data } = await supabase
        .from("orders")
        .select("*")
        .order("created_at", { ascending: false });
      setOrders((data as Order[]) || []);
      setLoading(false);
    };
    fetchOrders();
    const channel = supabase
      .channel("orders-live-tracking")
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "orders" },
        (payload) => {
          setOrders((prev) =>
            prev.map((order) =>
              order.id === payload.new.id
                ? { ...order, ...payload.new }
                : order,
            ),
          );
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const buildWhatsAppLink = (order: Order) => {
    const itemLines = Array.isArray(order.items)
      ? order.items
          .map(
            (item) =>
              `- ${item.name} x${item.quantity} (₹${item.price * item.quantity})`,
          )
          .join("\n")
      : "";
    const noteLine = order.special_note ? `\nNote: ${order.special_note}` : "";
    const message = `Pooja Mini Mart Order #${String(order.id).slice(0, 8)}\nName: ${order.customer_name || ""}\nAddress: ${order.delivery_address || ""}\n${itemLines}\nTotal: ₹${order.total_amount || 0}\nStatus: ${order.status || "pending"}${noteLine}`;
    return `https://wa.me/919635888288?text=${encodeURIComponent(message)}`;
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-24 p-4">
      <div className="max-w-md mx-auto">
        <h1 className="text-lg font-extrabold text-slate-900 mb-3">
          Your Orders
        </h1>

        {loading ? (
          <p className="text-sm text-slate-500">Loading orders...</p>
        ) : orders.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-6 text-center">
            <p className="text-sm text-slate-600 mb-3">No orders placed yet.</p>
            <Link
              href="/"
              className="inline-block bg-emerald-600 text-white text-xs font-bold px-4 py-2 rounded-xl"
            >
              Start Shopping
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => {
              const currentStep = getStepIndex(order.status);
              return (
                <div
                  key={order.id}
                  className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm"
                >
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-bold text-slate-900">
                      Order #{String(order.id).slice(0, 8)}
                    </span>
                    <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full capitalize">
                      {order.status || "pending"}
                    </span>
                  </div>

                  <div className="grid grid-cols-4 gap-1 mb-4 pt-1">
                    {STATUS_STEPS.map((step, index) => {
                      const active = index <= currentStep;
                      return (
                        <div
                          key={step}
                          className="flex flex-col items-center text-center"
                        >
                          <div
                            className={`w-7 h-7 rounded-full flex items-center justify-center mb-1 ${
                              active
                                ? "bg-emerald-600 text-white"
                                : "bg-slate-100 text-slate-400"
                            }`}
                          >
                            {index === 0 && <Clock className="w-3.5 h-3.5" />}
                            {index === 1 && <Package className="w-3.5 h-3.5" />}
                            {index === 2 && <Truck className="w-3.5 h-3.5" />}
                            {index === 3 && (
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            )}
                          </div>
                          <span
                            className={`text-[9px] font-semibold capitalize leading-tight ${
                              active ? "text-emerald-700" : "text-slate-400"
                            }`}
                          >
                            {step === "pending"
                              ? "Placed"
                              : step === "out for delivery"
                                ? "On Way"
                                : step}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  <p className="text-xs text-slate-600 mb-1">
                    {order.customer_name} • {order.customer_phone}
                  </p>
                  {order.special_note && (
                    <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5 mb-2">
                      Note: {order.special_note}
                    </p>
                  )}

                  <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                    <p className="text-sm font-extrabold text-slate-900">
                      Total: ₹{order.total_amount}
                    </p>
                    <a
                      href={buildWhatsAppLink(order)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1.5 bg-green-600 hover:bg-green-700 text-white text-[11px] font-bold px-3 py-1.5 rounded-lg transition"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      WhatsApp
                    </a>
                    {order.delivery_partner_name && (
                      <div className="mt-3 bg-emerald-50 border border-emerald-200 rounded-xl p-3 space-y-1.5">
                        <div className="flex items-center justify-between">
                          <p className="text-xs font-bold text-emerald-900">
                            Delivery Partner: {order.delivery_partner_name}
                          </p>
                          {order.estimated_minutes && (
                            <span className="text-[11px] font-bold bg-emerald-600 text-white px-2 py-0.5 rounded-full">
                              ETA: ~{order.estimated_minutes} mins
                            </span>
                          )}
                        </div>

                        {order.delivery_lat && order.delivery_lng ? (
                          <div className="flex items-center justify-between pt-1">
                            <span className="text-[11px] text-emerald-700 font-medium">
                              Live location updating...
                            </span>
                            <a
                              href={`https://www.google.com/maps?q=${order.delivery_lat},${order.delivery_lng}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[11px] font-bold text-blue-700 underline"
                            >
                              View Live on Map
                            </a>
                          </div>
                        ) : (
                          <p className="text-[11px] text-emerald-700">
                            Partner accepted your order. Waiting for GPS
                            signal...
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <BottomNav />
    </div>
  );
}
