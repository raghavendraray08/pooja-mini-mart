"use client";

/* eslint-disable @next/next/no-img-element */
import BottomNav from "@/components/BottomNav";
import { useCart } from "@/components/CartContext";
import Link from "next/link";
import { Truck } from "lucide-react";

const FREE_DELIVERY_THRESHOLD = 199;

export default function CartPage() {
  const { cart, updateQuantity, totalAmount, clearCart } = useCart();

  const remainingForFree = Math.max(0, FREE_DELIVERY_THRESHOLD - totalAmount);
  const progressPercent = Math.min(
    100,
    Math.round((totalAmount / FREE_DELIVERY_THRESHOLD) * 100),
  );

  return (
    <div className="min-h-screen bg-slate-50 pb-24 p-4">
      <div className="max-w-md mx-auto">
        <h1 className="text-lg font-extrabold text-slate-900 mb-3">
          Your Cart
        </h1>

        {cart.length > 0 && (
          <div className="bg-white border border-emerald-200 rounded-2xl p-3.5 mb-3 shadow-sm">
            <div className="flex items-center gap-2 mb-2">
              <Truck className="w-4 h-4 text-emerald-600 shrink-0" />
              <p className="text-xs font-bold text-slate-800">
                {remainingForFree === 0
                  ? "You unlocked FREE Delivery!"
                  : `Add ₹${remainingForFree} more for FREE Delivery`}
              </p>
            </div>
            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-600 transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        )}

        {cart.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-6 text-center">
            <p className="text-sm text-slate-600 mb-3">
              Your cart is currently empty.
            </p>
            <Link
              href="/"
              className="inline-block bg-emerald-600 text-white text-xs font-bold px-4 py-2 rounded-xl"
            >
              Browse Products
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {cart.map((item) => (
              <div
                key={item.id}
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
                    {item.unit} • ₹{item.price}
                  </p>
                </div>
                <div className="flex items-center gap-2 bg-emerald-600 text-white rounded-lg px-2 py-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => updateQuantity(item.id, -1)}
                    className="w-5 h-5 flex items-center justify-center font-bold text-sm"
                  >
                    -
                  </button>
                  <span className="text-xs font-bold min-w-[14px] text-center">
                    {item.quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => updateQuantity(item.id, 1)}
                    className="w-5 h-5 flex items-center justify-center font-bold text-sm"
                  >
                    +
                  </button>
                </div>
                <div className="text-xs font-bold text-slate-900 shrink-0 min-w-[44px] text-right">
                  ₹{item.price * item.quantity}
                </div>
              </div>
            ))}

            <div className="bg-white border border-slate-200 rounded-2xl p-4 mt-4 space-y-2">
              <div className="flex items-center justify-between text-xs text-slate-600">
                <span>Delivery Fee</span>
                <span className="font-bold text-emerald-700">
                  {remainingForFree === 0 ? "FREE" : "₹20"}
                </span>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                <span className="text-sm font-bold text-slate-700">
                  Total Amount
                </span>
                <span className="text-base font-extrabold text-emerald-700">
                  ₹{remainingForFree === 0 ? totalAmount : totalAmount + 20}
                </span>
              </div>
            </div>

            <button
              onClick={clearCart}
              className="w-full border border-red-300 text-red-600 text-xs font-bold py-2.5 rounded-xl hover:bg-red-50 transition"
            >
              Clear Cart
            </button>
          </div>
        )}
      </div>

      <BottomNav />
    </div>
  );
}
