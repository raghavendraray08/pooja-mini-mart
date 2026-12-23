"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, RotateCcw, Package, ShoppingCart, User } from "lucide-react";
import { useCart } from "./CartContext";

export default function BottomNav() {
  const pathname = usePathname();
  const { totalItems } = useCart();

  const navItems = [
    { href: "/", label: "Home", icon: Home },
    { href: "/order-again", label: "Order Again", icon: RotateCcw },
    { href: "/orders", label: "Orders", icon: Package },
    { href: "/cart", label: "Cart", icon: ShoppingCart, badge: totalItems },
    { href: "/login", label: "Account", icon: User },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-[55] bg-white border-t border-slate-200 flex items-center justify-around py-2 px-1">
      {navItems.map((item) => {
        const Icon = item.icon;
        const isActive = pathname === item.href;
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`relative flex flex-col items-center gap-0.5 text-[10px] font-medium px-2 py-1 rounded-lg transition ${
              isActive
                ? "text-emerald-700"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            <Icon className="w-5 h-5" />
            <span>{item.label}</span>
            {item.badge && item.badge > 0 ? (
              <span className="absolute -top-0.5 right-1 bg-emerald-600 text-white text-[9px] font-bold rounded-full min-w-[16px] h-4 flex items-center justify-center px-1">
                {item.badge}
              </span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}
