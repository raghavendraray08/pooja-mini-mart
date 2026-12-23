"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { supabase } from "@/lib/supabase";
import {
  CheckCircle2,
  Clock,
  Truck,
  PackageCheck,
  MapPin,
  ArrowLeft,
  Phone,
} from "lucide-react";
import Link from "next/link";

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
}

export default function OrderTrackingPage() {
  const params = useParams();
  const orderId = params?.id as string;

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!orderId) return;

    const fetchOrder = async () => {
      const { data, error } = await supabase
        .from("orders")
        .select("*")
        .eq("id", orderId)
        .single();

      if (!error && data) {
        setOrder(data);
      }
      setLoading(false);
    };

    fetchOrder();

    const channel = supabase
      .channel(`order-${orderId}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "orders",
          filter: `id=eq.${orderId}`,
        },
        (payload) => {
          setOrder(payload.new as Order);
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [orderId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <p className="text-sm font-semibold text-slate-500">
          Loading order status...
        </p>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4 text-center">
        <p className="text-base font-bold text-slate-800">Order not found!</p>
        <Link
          href="/"
          className="mt-3 text-xs bg-emerald-600 text-white font-semibold px-4 py-2 rounded-xl"
        >
          Back to Store
        </Link>
      </div>
    );
  }

  const steps = [
    {
      key: "pending",
      title: "Order Placed",
      desc: "We have received your order",
      icon: Clock,
    },
    {
      key: "packing",
      title: "Packing Items",
      desc: "Your groceries are being packed",
      icon: PackageCheck,
    },
    {
      key: "out_for_delivery",
      title: "Out for Delivery",
      desc: "Delivery partner is on the way",
      icon: Truck,
    },
    {
      key: "delivered",
      title: "Delivered",
      desc: "Order delivered at doorstep",
      icon: CheckCircle2,
    },
  ];

  const getStepIndex = (status: string) => {
    switch (status?.toLowerCase()) {
      case "packing":
        return 1;
      case "out_for_delivery":
        return 2;
      case "delivered":
        return 3;
      default:
        return 0;
    }
  };

  const currentStepIdx = getStepIndex(order.status || "pending");

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-16">
      <header className="bg-white border-b border-slate-200 px-4 py-3 sticky top-0 z-20">
        <div className="max-w-md mx-auto flex items-center justify-between">
          <Link
            href="/"
            className="p-1 hover:bg-slate-100 rounded-lg text-slate-600"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <h1 className="font-extrabold text-sm text-slate-800 tracking-tight">
            LIVE ORDER TRACKING
          </h1>
          <div className="w-5" />
        </div>
      </header>

      <main className="max-w-md mx-auto px-4 mt-4 space-y-4">
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full">
            Order #{order.id.slice(0, 8)}
          </span>
          <h2 className="text-lg font-extrabold text-slate-800 mt-2">
            {order.status === "delivered"
              ? "Order Delivered!"
              : "Arriving in ~15 Mins"}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Live tracking updates automatically
          </p>

          <div className="mt-6 space-y-5">
            {steps.map((step, idx) => {
              const Icon = step.icon;
              const isCompleted = idx <= currentStepIdx;
              const isCurrent = idx === currentStepIdx;

              return (
                <div key={step.key} className="flex items-start gap-3 relative">
                  {idx !== steps.length - 1 && (
                    <div
                      className={`absolute left-4 top-8 bottom-0 w-0.5 -ml-px ${
                        idx < currentStepIdx ? "bg-emerald-600" : "bg-slate-200"
                      }`}
                    />
                  )}
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 z-10 ${
                      isCompleted
                        ? "bg-emerald-600 text-white shadow-sm"
                        : "bg-slate-100 text-slate-400"
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div>
                    <h3
                      className={`text-xs font-bold ${
                        isCurrent
                          ? "text-emerald-700"
                          : isCompleted
                            ? "text-slate-800"
                            : "text-slate-400"
                      }`}
                    >
                      {step.title}
                    </h3>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      {step.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm">
          <h3 className="text-xs font-bold text-slate-700 flex items-center gap-1.5 mb-2">
            <MapPin className="w-4 h-4 text-emerald-600" /> Delivery Address
          </h3>
          <p className="text-xs font-semibold text-slate-800">
            {order.customer_name}
          </p>
          <p className="text-xs text-slate-500 mt-0.5">
            {order.delivery_address}
          </p>
          <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
            <Phone className="w-3.5 h-3.5" /> {order.customer_phone}
          </p>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm">
          <h3 className="text-xs font-bold text-slate-700 mb-2">Order Items</h3>
          <div className="divide-y divide-slate-100">
            {Array.isArray(order.items) &&
              order.items.map((item, idx) => (
                <div
                  key={idx}
                  className="py-2 flex justify-between text-xs text-slate-700"
                >
                  <span>
                    {item.name} ({item.unit}) × <strong>{item.quantity}</strong>
                  </span>
                  <span className="font-semibold">
                    ₹{item.price * item.quantity}
                  </span>
                </div>
              ))}
          </div>
          <div className="border-t border-slate-100 pt-3 mt-2 flex justify-between items-center text-xs">
            <span className="font-medium text-slate-600">
              Total Paid/Payable:
            </span>
            <span className="text-sm font-extrabold text-emerald-700">
              ₹{order.total_amount}
            </span>
          </div>
        </div>
      </main>
    </div>
  );
}
