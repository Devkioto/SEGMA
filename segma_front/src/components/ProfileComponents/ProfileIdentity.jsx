import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router-dom";
import ProfileLayout from "./ProfileLayout";
import { getMyIdentity, submitIdentity } from "../../services/identityApi";
import { setUser } from "../../features/user/userSlice";
import { formatCurrency } from "../../utils/cartUtils";

const DOCUMENT_TYPES = [
  { value: "id_card", label: "National ID card" },
  { value: "passport", label: "Passport" },
  { value: "driver_license", label: "Driving licence" },
];

const EMPTY = {
  legal_first_name: "",
  legal_last_name: "",
  date_of_birth: "",
  nationality: "",
  phone: "",
  address_line: "",
  city: "",
  postal_code: "",
  country: "",
  document_type: "id_card",
  document_number: "",
  document_expiry: "",
};

const MAX_MB = 8;

const inputCls =
  "w-full h-11 rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-800 focus:border-[#C40D2E] focus:outline-none focus:ring-2 focus:ring-[#C40D2E]/10";

function Field({ label, error, children, hint }) {
  return (
    <label className="block">
      <span className="mb-1 block text-[12px] font-semibold uppercase tracking-wider text-gray-500">{label}</span>
      {children}
      {hint && !error && <span className="mt-1 block text-[11px] text-gray-400">{hint}</span>}
      {error && <span className="mt-1 block text-xs text-[#C40D2E]">{error}</span>}
    </label>
  );
}

/** One photo slot with a preview (images) or file name (PDF) */
function UploadSlot({ label, hint, file, onChange, error }) {
  const preview = useMemo(
    () => (file && file.type.startsWith("image/") ? URL.createObjectURL(file) : null),
    [file]
  );
  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview]);

  return (
    <div>
      <span className="mb-1 block text-[12px] font-semibold uppercase tracking-wider text-gray-500">{label}</span>
      <label
        className={`relative flex aspect-[4/3] cursor-pointer flex-col items-center justify-center overflow-hidden rounded-xl border-2 border-dashed bg-[#f5f5f5] text-center transition-colors hover:border-[#C40D2E] ${
          error ? "border-[#C40D2E]" : "border-gray-200"
        }`}>
        {preview ? (
          <img src={preview} alt={label} className="absolute inset-0 h-full w-full object-contain" />
        ) : file ? (
          <span className="px-3 text-sm font-medium text-gray-700">{file.name}</span>
        ) : (
          <span className="px-4 text-xs text-gray-500">
            <span className="mb-1 block text-2xl">📷</span>
            {hint}
          </span>
        )}
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp,application/pdf"
          className="sr-only"
          onChange={(e) => onChange(e.target.files?.[0] ?? null)}
        />
      </label>
      {file && (
        <button type="button" onClick={() => onChange(null)} className="mt-1 text-[11px] text-gray-500 underline hover:text-[#C40D2E]">
          Remove
        </button>
      )}
      {error && <span className="mt-1 block text-xs text-[#C40D2E]">{error}</span>}
    </div>
  );
}

function Step({ done, title, text }) {
  return (
    <li className="flex items-start gap-3">
      <span
        className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
          done ? "bg-green-600 text-white" : "bg-gray-200 text-gray-500"
        }`}>
        {done ? "✓" : "•"}
      </span>
      <span>
        <span className="block text-sm font-semibold text-gray-800">{title}</span>
        <span className="block text-xs text-gray-500">{text}</span>
      </span>
    </li>
  );
}

function ProfileIdentity() {
  const dispatch = useDispatch();
  const user = useSelector((s) => s.user.user);
  const [info, setInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(EMPTY);
  const [files, setFiles] = useState({ document_front: null, document_back: null, selfie: null });
  const [accept, setAccept] = useState(false);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const load = () =>
    getMyIdentity()
      .then((res) => setInfo(res.data))
      .catch(() => setMessage("Could not load your verification status."))
      .finally(() => setLoading(false));

  useEffect(() => {
    load();
  }, []);

  const status = info?.status ?? "none";
  const canSubmit = status === "none" || status === "rejected";
  const needsBack = form.document_type !== "passport";

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const setFile = (key) => (file) => {
    if (file && file.size > MAX_MB * 1024 * 1024) {
      setErrors((er) => ({ ...er, [key]: `This file is too big (max ${MAX_MB} MB).` }));
      return;
    }
    setErrors((er) => ({ ...er, [key]: undefined }));
    setFiles((f) => ({ ...f, [key]: file }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");
    const local = {};
    if (!files.document_front) local.document_front = "Please add a photo of your document.";
    if (needsBack && !files.document_back) local.document_back = "Please add a photo of the back.";
    if (!files.selfie) local.selfie = "Please add a selfie holding your document.";
    if (!accept) local.accept_terms = "Please confirm to continue.";
    if (Object.keys(local).length) {
      setErrors(local);
      return;
    }

    const data = new FormData();
    Object.entries(form).forEach(([k, v]) => v !== "" && data.append(k, v));
    data.append("document_front", files.document_front);
    if (needsBack && files.document_back) data.append("document_back", files.document_back);
    data.append("selfie", files.selfie);
    data.append("accept_terms", "1");

    setSubmitting(true);
    try {
      const res = await submitIdentity(data);
      setErrors({});
      setMessage(res.data?.message ?? "Sent. We will review it soon.");
      if (user) dispatch(setUser({ ...user, identity_status: "pending" }));
      setForm(EMPTY);
      setFiles({ document_front: null, document_back: null, selfie: null });
      setAccept(false);
      await load();
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
      const fieldErrors = error.response?.data?.errors ?? {};
      setErrors(Object.fromEntries(Object.entries(fieldErrors).map(([k, v]) => [k, v[0]])));
      setMessage(
        error.response?.status === 413
          ? "Your photos are too big. Please use smaller images."
          : error.response?.data?.message || "Could not send your documents. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const verified = info?.verified;
  const limit = info?.bidding_limit;

  return (
    <ProfileLayout>
      <div className="mx-auto w-full max-w-5xl px-4 py-8 md:px-8">
        <div className="mb-6">
          <p className="text-[12px] uppercase tracking-[0.2em] text-gray-500">My SEGMA</p>
          <h1 className="text-2xl font-semibold uppercase tracking-[0.1em] text-[#555555] md:text-3xl">Identity Verification</h1>
          <p className="mt-2 max-w-2xl text-sm text-gray-500">
            To protect every buyer and seller, live auction bids are only open to members whose identity we have
            checked. Your documents are encrypted and only seen by the SEGMA team.
          </p>
        </div>

        {loading ? (
          <div className="flex h-40 items-center justify-center">
            <div className="h-10 w-10 animate-spin rounded-full border-b-2 border-[#C40D2E]" />
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start">
            <div className="space-y-6">
              {/* Status */}
              {status === "approved" && (
                <div className="rounded-xl bg-green-50 p-5 ring-1 ring-green-200">
                  <p className="text-sm font-semibold text-green-800">✓ Your identity is verified</p>
                  <p className="mt-1 text-sm text-green-700">
                    {limit
                      ? `You can bid up to ${formatCurrency(limit)} per auction.`
                      : "SEGMA will set your bidding limit shortly."}
                  </p>
                </div>
              )}
              {status === "pending" && (
                <div className="rounded-xl bg-amber-50 p-5 ring-1 ring-amber-200">
                  <p className="text-sm font-semibold text-amber-800">Under review</p>
                  <p className="mt-1 text-sm text-amber-700">
                    We received your documents and are checking them. You will get a notification when it is done.
                  </p>
                </div>
              )}
              {status === "rejected" && (
                <div className="rounded-xl bg-red-50 p-5 ring-1 ring-red-200">
                  <p className="text-sm font-semibold text-[#C40D2E]">We could not verify your identity</p>
                  {info?.verification?.rejection_reason && (
                    <p className="mt-1 text-sm text-red-700">Reason: {info.verification.rejection_reason}</p>
                  )}
                  <p className="mt-1 text-sm text-red-700">Please correct it and send your documents again below.</p>
                </div>
              )}
              {message && (
                <div className="rounded-lg bg-[#f5f5f5] px-4 py-3 text-sm text-gray-700 ring-1 ring-black/5">{message}</div>
              )}

              {canSubmit && (
                <form onSubmit={handleSubmit} className="space-y-6" noValidate>
                  {/* Personal details */}
                  <section className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-black/5">
                    <h2 className="mb-1 text-sm font-semibold uppercase tracking-wider text-gray-800">Your legal details</h2>
                    <p className="mb-4 text-xs text-gray-500">Exactly as written on your document.</p>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <Field label="First name(s)" error={errors.legal_first_name}>
                        <input className={inputCls} value={form.legal_first_name} onChange={set("legal_first_name")} required maxLength={100} />
                      </Field>
                      <Field label="Last name" error={errors.legal_last_name}>
                        <input className={inputCls} value={form.legal_last_name} onChange={set("legal_last_name")} required maxLength={100} />
                      </Field>
                      <Field label="Date of birth" error={errors.date_of_birth} hint="You must be 18 or older.">
                        <input type="date" className={inputCls} value={form.date_of_birth} onChange={set("date_of_birth")} required />
                      </Field>
                      <Field label="Nationality" error={errors.nationality}>
                        <input className={inputCls} value={form.nationality} onChange={set("nationality")} required maxLength={100} />
                      </Field>
                      <Field label="Phone number" error={errors.phone} hint="With country code, e.g. +44 20 1234 5678">
                        <input type="tel" className={inputCls} value={form.phone} onChange={set("phone")} required maxLength={40} />
                      </Field>
                    </div>
                  </section>

                  {/* Address */}
                  <section className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-black/5">
                    <h2 className="mb-4 text-sm font-semibold uppercase tracking-wider text-gray-800">Home address</h2>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="sm:col-span-2">
                        <Field label="Street address" error={errors.address_line}>
                          <input className={inputCls} value={form.address_line} onChange={set("address_line")} required maxLength={255} />
                        </Field>
                      </div>
                      <Field label="City" error={errors.city}>
                        <input className={inputCls} value={form.city} onChange={set("city")} required maxLength={100} />
                      </Field>
                      <Field label="Postal code" error={errors.postal_code}>
                        <input className={inputCls} value={form.postal_code} onChange={set("postal_code")} maxLength={20} />
                      </Field>
                      <Field label="Country" error={errors.country}>
                        <input className={inputCls} value={form.country} onChange={set("country")} required maxLength={100} />
                      </Field>
                    </div>
                  </section>

                  {/* Document */}
                  <section className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-black/5">
                    <h2 className="mb-4 text-sm font-semibold uppercase tracking-wider text-gray-800">Identity document</h2>
                    <div className="grid gap-4 sm:grid-cols-3">
                      <Field label="Document type" error={errors.document_type}>
                        <select className={inputCls} value={form.document_type} onChange={set("document_type")}>
                          {DOCUMENT_TYPES.map((d) => (
                            <option key={d.value} value={d.value}>{d.label}</option>
                          ))}
                        </select>
                      </Field>
                      <Field label="Document number" error={errors.document_number}>
                        <input className={inputCls} value={form.document_number} onChange={set("document_number")} required maxLength={50} />
                      </Field>
                      <Field label="Expiry date" error={errors.document_expiry}>
                        <input type="date" className={inputCls} value={form.document_expiry} onChange={set("document_expiry")} required />
                      </Field>
                    </div>

                    <div className={`mt-5 grid gap-4 ${needsBack ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}>
                      <UploadSlot
                        label={form.document_type === "passport" ? "Photo page" : "Front"}
                        hint={form.document_type === "passport" ? "The page with your photo" : "Front of the document"}
                        file={files.document_front}
                        onChange={setFile("document_front")}
                        error={errors.document_front}
                      />
                      {needsBack && (
                        <UploadSlot
                          label="Back"
                          hint="Back of the document"
                          file={files.document_back}
                          onChange={setFile("document_back")}
                          error={errors.document_back}
                        />
                      )}
                      <UploadSlot
                        label="Selfie with document"
                        hint="Your face and the document in the same photo"
                        file={files.selfie}
                        onChange={setFile("selfie")}
                        error={errors.selfie}
                      />
                    </div>
                    <p className="mt-3 text-[11px] text-gray-400">
                      JPG, PNG, WEBP or PDF, up to {MAX_MB} MB each. All text must be readable, with no glare or cut-off corners.
                    </p>
                  </section>

                  {/* Declaration */}
                  <section className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-black/5">
                    <label className="flex cursor-pointer items-start gap-3">
                      <input
                        type="checkbox"
                        checked={accept}
                        onChange={(e) => setAccept(e.target.checked)}
                        className="mt-1 h-4 w-4 accent-[#C40D2E]"
                      />
                      <span className="text-sm text-gray-700">
                        I confirm that the information and documents I provide are true and belong to me. I understand
                        that <strong>every bid I place is a binding commitment to buy</strong>: if I win an auction I must
                        pay the full amount. False information or bids I do not honour may lead to the closure of my
                        account and to legal action.
                      </span>
                    </label>
                    {errors.accept_terms && <p className="mt-2 text-xs text-[#C40D2E]">{errors.accept_terms}</p>}

                    <button
                      type="submit"
                      disabled={submitting}
                      className="mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-[#C40D2E] text-sm font-semibold uppercase tracking-wider text-white transition-colors hover:bg-red-700 disabled:opacity-60 sm:w-auto sm:px-10">
                      {submitting && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />}
                      {submitting ? "Sending securely…" : "Send for verification"}
                    </button>
                  </section>
                </form>
              )}
            </div>

            {/* What you need to bid */}
            <aside className="rounded-xl bg-[#f5f5f5] p-5 ring-1 ring-black/5 lg:sticky lg:top-24">
              <h2 className="mb-4 text-sm font-semibold uppercase tracking-wider text-gray-800">To bid in live auctions</h2>
              <ol className="space-y-4">
                <Step done={Boolean(info?.is_pro)} title="PRO membership" text={info?.is_pro ? "Active" : "Given by the SEGMA team."} />
                <Step
                  done={Boolean(verified)}
                  title="Verified identity"
                  text={verified ? "Done" : status === "pending" ? "Under review" : "Send your ID card or passport."}
                />
                <Step
                  done={Boolean(limit)}
                  title="Bidding limit"
                  text={limit ? `Up to ${formatCurrency(limit)}` : "Set by SEGMA after your review."}
                />
              </ol>
              {verified && info?.is_pro && limit ? (
                <Link
                  to="/auctions"
                  className="mt-5 block rounded-lg bg-[#C40D2E] py-2.5 text-center text-sm font-semibold text-white hover:bg-red-700">
                  Go to live auctions
                </Link>
              ) : null}
            </aside>
          </div>
        )}
      </div>
    </ProfileLayout>
  );
}

export default ProfileIdentity;
