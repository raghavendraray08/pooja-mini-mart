"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { CheckCircle2, XCircle, FileText, ShieldAlert } from "lucide-react";

interface PartnerRecord {
  id: string;
  user_id: string;
  full_name: string;
  phone: string;
  vehicle_type: string;
  vehicle_number: string | null;
  aadhaar_number: string;
  pan_number: string | null;
  dl_number: string | null;
  bank_account_or_upi: string;
  id_doc_path: string | null;
  dl_doc_path: string | null;
  rc_doc_path: string | null;
  selfie_path: string | null;
  status: "pending" | "approved" | "rejected";
  created_at: string;
}

export default function PartnerApprovals() {
  const [partners, setPartners] = useState<PartnerRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  useEffect(() => {
    const fetchPartners = async () => {
      const { data } = await supabase
        .from("delivery_partners")
        .select("*")
        .order("created_at", { ascending: false });
      setPartners((data as PartnerRecord[]) || []);
      setLoading(false);
    };

    fetchPartners();
  }, []);

  const updateStatus = async (
    id: string,
    newStatus: "approved" | "rejected",
  ) => {
    setUpdatingId(id);
    const { error } = await supabase
      .from("delivery_partners")
      .update({ status: newStatus })
      .eq("id", id);

    if (!error) {
      setPartners((prev) =>
        prev.map((p) => (p.id === id ? { ...p, status: newStatus } : p)),
      );
    }
    setUpdatingId(null);
  };

  const openDocument = async (path: string | null) => {
    if (!path) return;
    const { data, error } = await supabase.storage
      .from("partner-docs")
      .createSignedUrl(path, 120);

    if (!error && data?.signedUrl) {
      window.open(data.signedUrl, "_blank", "noopener,noreferrer");
    }
  };

  if (loading) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-4 text-xs text-slate-500">
        Loading delivery partner applications...
      </div>
    );
  }

  return (
    <section className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3 mt-6">
      <div className="flex items-center justify-between border-b border-slate-100 pb-2">
        <div className="flex items-center gap-2">
          <ShieldAlert className="w-5 h-5 text-emerald-600" />
          <h2 className="text-sm font-extrabold text-slate-900">
            Delivery Partner Approvals ({partners.length})
          </h2>
        </div>
      </div>

      {partners.length === 0 ? (
        <p className="text-xs text-slate-500">No partner applications yet.</p>
      ) : (
        <div className="space-y-3">
          {partners.map((partner) => (
            <div
              key={partner.id}
              className="border border-slate-200 rounded-xl p-3 space-y-2 bg-slate-50"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-bold text-slate-900">
                    {partner.full_name}
                  </p>
                  <p className="text-[11px] text-slate-600">
                    Phone: {partner.phone} | {partner.vehicle_type}{" "}
                    {partner.vehicle_number
                      ? `(${partner.vehicle_number})`
                      : ""}
                  </p>
                  <p className="text-[11px] text-slate-600">
                    Aadhaar: {partner.aadhaar_number}{" "}
                    {partner.dl_number ? `| DL: ${partner.dl_number}` : ""}
                  </p>
                  <p className="text-[11px] text-slate-600">
                    Payout: {partner.bank_account_or_upi}
                  </p>
                </div>

                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                    partner.status === "approved"
                      ? "bg-emerald-100 text-emerald-800"
                      : partner.status === "rejected"
                        ? "bg-rose-100 text-rose-800"
                        : "bg-amber-100 text-amber-800"
                  }`}
                >
                  {partner.status}
                </span>
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                {partner.id_doc_path && (
                  <button
                    type="button"
                    onClick={() => openDocument(partner.id_doc_path)}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold bg-white border border-slate-300 px-2.5 py-1 rounded-lg hover:bg-slate-100"
                  >
                    <FileText className="w-3.5 h-3.5 text-blue-600" />
                    ID Proof
                  </button>
                )}
                {partner.dl_doc_path && (
                  <button
                    type="button"
                    onClick={() => openDocument(partner.dl_doc_path)}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold bg-white border border-slate-300 px-2.5 py-1 rounded-lg hover:bg-slate-100"
                  >
                    <FileText className="w-3.5 h-3.5 text-blue-600" />
                    DL
                  </button>
                )}
                {partner.rc_doc_path && (
                  <button
                    type="button"
                    onClick={() => openDocument(partner.rc_doc_path)}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold bg-white border border-slate-300 px-2.5 py-1 rounded-lg hover:bg-slate-100"
                  >
                    <FileText className="w-3.5 h-3.5 text-blue-600" />
                    RC
                  </button>
                )}
                {partner.selfie_path && (
                  <button
                    type="button"
                    onClick={() => openDocument(partner.selfie_path)}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold bg-white border border-slate-300 px-2.5 py-1 rounded-lg hover:bg-slate-100"
                  >
                    <FileText className="w-3.5 h-3.5 text-blue-600" />
                    Selfie
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  disabled={
                    updatingId === partner.id || partner.status === "approved"
                  }
                  onClick={() => updateStatus(partner.id, "approved")}
                  className="inline-flex items-center gap-1 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-[11px] font-bold px-3 py-1.5 rounded-lg"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Approve
                </button>
                <button
                  type="button"
                  disabled={
                    updatingId === partner.id || partner.status === "rejected"
                  }
                  onClick={() => updateStatus(partner.id, "rejected")}
                  className="inline-flex items-center gap-1 bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white text-[11px] font-bold px-3 py-1.5 rounded-lg"
                >
                  <XCircle className="w-3.5 h-3.5" />
                  Reject
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
