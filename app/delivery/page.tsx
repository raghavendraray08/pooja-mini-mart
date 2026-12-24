"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { MapPin, Package, CheckCircle2, User, IndianRupee } from "lucide-react";
import { useRouter } from "next/navigation";

interface DeliveryItem {
  id?: string | number;
  name: string;
  quantity: number;
  unit?: string;
}

interface DeliveryOrder {
  id: string | number;
  customer_name?: string;
  delivery_address?: string;
  items?: DeliveryItem[];
  total_amount?: number;
  payment_method?: string;
  special_note?: string;
  status?: string;
  delivery_partner_id?: string | null;
  delivery_partner_name?: string | null;
  estimated_minutes?: number | null;
}

export default function DeliveryDashboardPage() {
  const router = useRouter();
  const [orders, setOrders] = useState<DeliveryOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | number | null>(null);
  const [partnerName, setPartnerName] = useState<string>("Delivery Partner");
  const [partnerUserId, setPartnerUserId] = useState<string | null>(null);
  const [trackingOrderId, setTrackingOrderId] = useState<
    string | number | null
  >(null);

  useEffect(() => {
    const fetchDeliveryOrders = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        router.push("/login");
        return;
      }

      const { data: partner } = await supabase
        .from("delivery_partners")
        .select("status, full_name, user_id")
        .eq("user_id", user.id)
        .maybeSingle();

      if (!partner || partner.status !== "approved") {
        router.push("/delivery/register");
        return;
      }

      setPartnerName(partner.full_name || "Delivery Partner");
      setPartnerUserId(partner.user_id);

      const { data } = await supabase
        .from("delivery_orders")
        .select("*")
        .order("created_at", { ascending: false });
      setOrders((data as DeliveryOrder[]) || []);
      setLoading(false);
    };

    fetchDeliveryOrders();
  }, [router]);

  const acceptAndTrackOrder = async (orderId: string | number) => {
    if (!partnerUserId) return;
    setUpdatingId(orderId);

    const { error } = await supabase
      .from("orders")
      .update({
        status: "out_for_delivery",
        delivery_partner_id: partnerUserId,
        delivery_partner_name: partnerName,
        estimated_minutes: 20,
        delivery_updated_at: new Date().toISOString(),
      })
      .eq("id", orderId);

    if (!error) {
      setOrders((prev) =>
        prev.map((o) =>
          o.id === orderId
            ? {
                ...o,
                status: "out_for_delivery",
                delivery_partner_id: partnerUserId,
                delivery_partner_name: partnerName,
                estimated_minutes: 20,
              }
            : o,
        ),
      );
      setTrackingOrderId(orderId);

      if (typeof window !== "undefined" && navigator.geolocation) {
        navigator.geolocation.watchPosition(
          async (position) => {
            await supabase
              .from("orders")
              .update({
                delivery_lat: position.coords.latitude,
                delivery_lng: position.coords.longitude,
                delivery_updated_at: new Date().toISOString(),
              })
              .eq("id", orderId);
          },
          () => {},
          { enableHighAccuracy: true, maximumAge: 5000, timeout: 10000 },
        );
      }
    }
    setUpdatingId(null);
  };
  const markAsDelivered = async (orderId: string | number) => {
    setUpdatingId(orderId);
    const { error } = await supabase
      .from("orders")
      .update({ status: "delivered" })
      .eq("id", orderId);

    if (!error) {
      setOrders((prev) => prev.filter((order) => order.id !== orderId));
    }
    setUpdatingId(null);
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 pb-10">
      <div className="max-w-md mx-auto">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-lg font-extrabold text-slate-900">
              Delivery Partner Panel
            </h1>
            <p className="text-xs text-slate-500">
              Active orders assigned for delivery
            </p>
          </div>
          <span className="text-xs font-bold bg-emerald-100 text-emerald-800 px-2.5 py-1 rounded-full">
            {orders.length} Active
          </span>
        </div>

        {loading ? (
          <p className="text-sm text-slate-500">Loading active deliveries...</p>
        ) : orders.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-6 text-center">
            <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto mb-2" />
            <p className="text-sm font-bold text-slate-800">
              No pending deliveries
            </p>
            <p className="text-xs text-slate-500 mt-1">
              All active orders have been delivered.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => (
              <div
                key={order.id}
                className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-3"
              >
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <span className="text-xs font-bold text-slate-900">
                    Order #{String(order.id).slice(0, 8)}
                  </span>
                  <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                    {order.payment_method || "COD"}
                  </span>
                </div>

                <div className="space-y-1.5">
                  <p className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    {order.customer_name || "Customer"}
                  </p>
                  <p className="text-xs text-slate-600 flex items-start gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                    <span>
                      {order.delivery_address || "Address not provided"}
                    </span>
                  </p>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-xl p-2.5">
                  <p className="text-[11px] font-bold text-slate-700 flex items-center gap-1 mb-1.5">
                    <Package className="w-3.5 h-3.5 text-slate-500" />
                    Items to Deliver
                  </p>
                  <ul className="space-y-1">
                    {Array.isArray(order.items) &&
                      order.items.map((item, idx) => (
                        <li
                          key={String(item.id ?? idx)}
                          className="text-xs text-slate-700 flex items-center justify-between"
                        >
                          <span>{item.name}</span>
                          <span className="font-bold text-slate-900">
                            x{item.quantity} {item.unit ? `(${item.unit})` : ""}
                          </span>
                        </li>
                      ))}
                  </ul>
                </div>

                {order.special_note && (
                  <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">
                    Note: {order.special_note}
                  </p>
                )}

                <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                  <div className="flex items-center gap-1 text-sm font-extrabold text-slate-900">
                    <IndianRupee className="w-3.5 h-3.5" />
                    <span>{order.total_amount || 0}</span>
                    {trackingOrderId === order.id && (
                      <span className="text-[11px] font-bold text-emerald-700">
                        Live GPS Sharing On
                      </span>
                    )}
                  </div>
                  {!order.delivery_partner_id ? (
                    <button
                      type="button"
                      disabled={updatingId === order.id}
                      onClick={() => acceptAndTrackOrder(order.id)}
                      className="bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-xs font-bold px-4 py-2 rounded-xl transition"
                    >
                      {updatingId === order.id
                        ? "Accepting..."
                        : "Accept Order"}
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={updatingId === order.id}
                      onClick={() => markAsDelivered(order.id)}
                      className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-bold px-4 py-2 rounded-xl transition"
                    >
                      {updatingId === order.id
                        ? "Updating..."
                        : "Mark Delivered"}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
