"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { ShieldCheck, UploadCloud, CheckCircle2 } from "lucide-react";

export default function DeliveryRegisterPage() {
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [emergencyContact, setEmergencyContact] = useState("");
  const [address, setAddress] = useState("");
  const [vehicleType, setVehicleType] = useState("Bike / Scooter");
  const [vehicleNumber, setVehicleNumber] = useState("");
  const [aadhaarNumber, setAadhaarNumber] = useState("");
  const [panNumber, setPanNumber] = useState("");
  const [dlNumber, setDlNumber] = useState("");
  const [bankOrUpi, setBankOrUpi] = useState("");
  const [termsAccepted, setTermsAccepted] = useState(false);

  const [idDoc, setIdDoc] = useState<File | null>(null);
  const [dlDoc, setDlDoc] = useState<File | null>(null);
  const [rcDoc, setRcDoc] = useState<File | null>(null);
  const [selfie, setSelfie] = useState<File | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const uploadFile = async (
    userId: string,
    file: File | null,
    label: string,
  ) => {
    if (!file) return null;
    const ext = file.name.split(".").pop() || "jpg";
    const filePath = `${userId}/${label}-${Date.now()}.${ext}`;
    const { error } = await supabase.storage
      .from("partner-docs")
      .upload(filePath, file, { upsert: true });
    if (error) throw error;
    return filePath;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    if (!termsAccepted) {
      setErrorMsg("Please accept the terms and confidentiality policy.");
      return;
    }

    setSubmitting(true);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        setErrorMsg("Please login first before submitting your application.");
        setSubmitting(false);
        return;
      }

      const idDocPath = await uploadFile(user.id, idDoc, "id-proof");
      const dlDocPath = await uploadFile(user.id, dlDoc, "driving-license");
      const rcDocPath = await uploadFile(user.id, rcDoc, "vehicle-rc");
      const selfiePath = await uploadFile(user.id, selfie, "selfie");

      const { error } = await supabase.from("delivery_partners").insert([
        {
          user_id: user.id,
          full_name: fullName,
          phone,
          emergency_contact: emergencyContact,
          address,
          vehicle_type: vehicleType,
          vehicle_number: vehicleNumber,
          aadhaar_number: aadhaarNumber,
          pan_number: panNumber,
          dl_number: dlNumber,
          bank_account_or_upi: bankOrUpi,
          id_doc_path: idDocPath,
          dl_doc_path: dlDocPath,
          rc_doc_path: rcDocPath,
          selfie_path: selfiePath,
          terms_accepted: termsAccepted,
          status: "pending",
        },
      ]);

      if (error) {
        setErrorMsg(error.message);
      } else {
        setSubmitted(true);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-6 text-center space-y-3">
          <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
          <h1 className="text-lg font-extrabold text-slate-900">
            Application Submitted
          </h1>
          <p className="text-xs text-slate-600">
            Your KYC documents are under admin review. Once approved, you will
            get access to the Delivery Partner Panel.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 p-4 pb-12">
      <div className="max-w-lg mx-auto bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3 mb-4">
          <ShieldCheck className="w-6 h-6 text-emerald-600" />
          <div>
            <h1 className="text-base font-extrabold text-slate-900">
              Delivery Partner KYC Registration
            </h1>
            <p className="text-[11px] text-slate-500">
              Complete verification to deliver for Pooja Mini Mart
            </p>
          </div>
        </div>

        {errorMsg && (
          <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl p-2.5 mb-3">
            {errorMsg}
          </p>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="text-xs font-semibold text-slate-700">
              Full Name (As per Aadhaar)
            </label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full mt-1 border border-slate-300 rounded-xl px-3 py-2 text-xs"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-700">
                Mobile Number
              </label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full mt-1 border border-slate-300 rounded-xl px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700">
                Emergency Contact
              </label>
              <input
                type="tel"
                required
                value={emergencyContact}
                onChange={(e) => setEmergencyContact(e.target.value)}
                className="w-full mt-1 border border-slate-300 rounded-xl px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700">
              Current Residential Address
            </label>
            <textarea
              required
              rows={2}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full mt-1 border border-slate-300 rounded-xl px-3 py-2 text-xs"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-700">
                Vehicle Type
              </label>
              <select
                value={vehicleType}
                onChange={(e) => setVehicleType(e.target.value)}
                className="w-full mt-1 border border-slate-300 rounded-xl px-3 py-2 text-xs bg-white"
              >
                <option value="Bike / Scooter">Bike / Scooter</option>
                <option value="EV Scooter">EV Scooter</option>
                <option value="Bicycle">Bicycle</option>
                <option value="Walking">Walking</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700">
                Vehicle Number (RC)
              </label>
              <input
                type="text"
                value={vehicleNumber}
                onChange={(e) => setVehicleNumber(e.target.value)}
                placeholder="Optional for cycle"
                className="w-full mt-1 border border-slate-300 rounded-xl px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-700">
                Aadhaar / ID Number
              </label>
              <input
                type="text"
                required
                value={aadhaarNumber}
                onChange={(e) => setAadhaarNumber(e.target.value)}
                className="w-full mt-1 border border-slate-300 rounded-xl px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700">
                PAN Number
              </label>
              <input
                type="text"
                value={panNumber}
                onChange={(e) => setPanNumber(e.target.value)}
                className="w-full mt-1 border border-slate-300 rounded-xl px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-700">
                Driving License Number
              </label>
              <input
                type="text"
                value={dlNumber}
                onChange={(e) => setDlNumber(e.target.value)}
                className="w-full mt-1 border border-slate-300 rounded-xl px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700">
                UPI ID / Bank Account
              </label>
              <input
                type="text"
                required
                value={bankOrUpi}
                onChange={(e) => setBankOrUpi(e.target.value)}
                className="w-full mt-1 border border-slate-300 rounded-xl px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2.5">
            <p className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
              <UploadCloud className="w-4 h-4 text-emerald-600" />
              Upload Verification Documents
            </p>
            <div>
              <label className="text-[11px] font-semibold text-slate-600">
                Aadhaar / ID Proof (Photo/PDF)
              </label>
              <input
                type="file"
                required
                accept="image/*,.pdf"
                onChange={(e) => setIdDoc(e.target.files?.[0] || null)}
                className="w-full mt-1 text-xs"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-600">
                Driving License (If Motor Vehicle)
              </label>
              <input
                type="file"
                accept="image/*,.pdf"
                onChange={(e) => setDlDoc(e.target.files?.[0] || null)}
                className="w-full mt-1 text-xs"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-600">
                Vehicle RC / Insurance
              </label>
              <input
                type="file"
                accept="image/*,.pdf"
                onChange={(e) => setRcDoc(e.target.files?.[0] || null)}
                className="w-full mt-1 text-xs"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-600">
                Recent Selfie
              </label>
              <input
                type="file"
                required
                accept="image/*"
                onChange={(e) => setSelfie(e.target.files?.[0] || null)}
                className="w-full mt-1 text-xs"
              />
            </div>
          </div>

          <label className="flex items-start gap-2 text-[11px] text-slate-600 cursor-pointer">
            <input
              type="checkbox"
              checked={termsAccepted}
              onChange={(e) => setTermsAccepted(e.target.checked)}
              className="mt-0.5 accent-emerald-600"
            />
            <span>
              I confirm that all submitted documents are genuine and I agree to
              follow Pooja Mini Mart delivery safety and customer data privacy
              policies.
            </span>
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-bold py-2.5 rounded-xl transition"
          >
            {submitting
              ? "Uploading & Submitting..."
              : "Submit KYC Application"}
          </button>
        </form>
      </div>
    </div>
  );
}
