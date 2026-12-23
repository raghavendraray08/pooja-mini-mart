"use client";

/* eslint-disable @next/next/no-img-element */
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useCart } from "@/components/CartContext";
import BottomNav from "@/components/BottomNav";
import Link from "next/link";
import { Plus } from "lucide-react";

interface PastItem {
  id: string | number;
  name: string;
  price: number;
  unit?: string;
  image_url?: string;
}

interface OrderRow {
  items?: PastItem[];
}

export default function OrderAgainPage() {
  const { addToCart } = useCart();
  const [items, setItems] = useState<PastItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchPastItems = async () => {
      const { data } = await supabase
        .from("orders")
        .select("items")
        .order("created_at", { ascending: false });

      const uniqueMap = new Map<string, PastItem>();
      ((data as OrderRow[]) || []).forEach((order) => {
        if (Array.isArray(order.items)) {
          order.items.forEach((item) => {
            const key = String(item.id ?? item.name);
            if (!uniqueMap.has(key)) {
              uniqueMap.set(key, item);
            }
          });
        }
      });

      setItems(Array.from(uniqueMap.values()));
      setLoading(false);
    };

    fetchPastItems();
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 pb-24 p-4">
      <div className="max-w-md mx-auto">
        <h1 className="text-lg font-extrabold text-slate-900 mb-1">
          Order Again
        </h1>
        <p className="text-xs text-slate-500 mb-4">
          Quickly reorder your previously bought items
        </p>

        {loading ? (
          <p className="text-sm text-slate-500">Loading items...</p>
        ) : items.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-6 text-center">
            <p className="text-sm text-slate-600 mb-3">
              Your previously ordered products will appear here once you place
              an order.
            </p>
            <Link
              href="/"
              className="inline-block bg-emerald-600 text-white text-xs font-bold px-4 py-2 rounded-xl"
            >
              Browse Products
            </Link>
          </div>
        ) : (
          <div className="space-y-2.5">
            {items.map((item) => (
              <div
                key={String(item.id ?? item.name)}
                className="flex items-center justify-between gap-3 bg-white border border-slate-200 rounded-xl p-2.5 shadow-sm"
              >
                <div className="w-12 h-12 shrink-0 rounded-lg bg-slate-50 border border-slate-200 p-1 flex items-center justify-center overflow-hidden">
                  {item.image_url ? (
                    <img
                      src={item.image_url}
                      alt={item.name}
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <span className="text-[10px] text-slate-400">Item</span>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-slate-900 truncate">
                    {item.name}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {item.unit || ""} • ₹{item.price}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    addToCart({
                      id: item.id,
                      name: item.name,
                      price: item.price,
                      unit: item.unit || "1 pc",
                      image_url: item.image_url || "",
                    })
                  }
                  className="flex items-center gap-1 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-3 py-1.5 rounded-lg shrink-0 transition"
                >
                  <Plus className="w-3.5 h-3.5" />
                  ADD
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <BottomNav />
    </div>
  );
}
