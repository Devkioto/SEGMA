import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  getIdentityDocument,
  getIdentityVerification,
  getIdentityVerifications,
  reviewIdentity,
} from "../../services/identityApi";
import { showToast } from "../../utils/toast";
import { formatCurrency } from "../../utils/cartUtils";
import AdminPagination from "./AdminPagination";

const DOC_LABELS = { id_card: "National ID card", passport: "Passport", driver_license: "Driving licence" };
const STATUS_STYLES = {
  pending: "bg-amber-100 text-amber-800",
  approved: "bg-green-100 text-green-800",
  rejected: "bg-red-100 text-[#C40D2E]",
};

const fmtDate = (d) => (d ? new Date(d).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" }) : "—");

function StatusBadge({ status }) {
  return (
    <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide ${STATUS_STYLES[status] ?? "bg-gray-100 text-gray-600"}`}>
      {status}
    </span>
  );
}

/** Loads a private document image through the API (never a public URL) */
function DocumentImage({ id, file, label }) {
  const [url, setUrl] = useState(null);
  const [type, setType] = useState("");
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let objectUrl = null;
    let active = true;
    getIdentityDocument(id, file)
      .then((res) => {
        if (!active) return;
        objectUrl = URL.createObjectURL(res.data);
        setType(res.data.type);
        setUrl(objectUrl);
      })
      .catch(() => active && setFailed(true));
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [id, file]);

  return (
    <figure className="rounded-xl bg-[#f5f5f5] p-2 ring-1 ring-black/5">
      <figcaption className="mb-1.5 px-1 text-[11px] font-semibold uppercase tracking-wider text-gray-500">{label}</figcaption>
      <div className="flex aspect-[4/3] items-center justify-center overflow-hidden rounded-lg bg-white">
        {failed ? (
          <span className="text-xs text-gray-400">Could not load</span>
        ) : !url ? (
          <span className="h-6 w-6 animate-spin rounded-full border-b-2 border-[#C40D2E]" />
        ) : type === "application/pdf" ? (
          <a href={url} target="_blank" rel="noreferrer" className="text-sm font-semibold text-[#C40D2E] underline">
            Open PDF
          </a>
        ) : (
          <a href={url} target="_blank" rel="noreferrer" className="h-full w-full" title="Open full size">
            <img src={url} alt={label} className="h-full w-full object-contain" />
          </a>
        )}
      </div>
    </figure>
  );
}

function Row({ label, children }) {
  return (
    <div className="flex justify-between gap-4 border-b border-gray-100 py-1.5 text-sm last:border-0">
      <span className="shrink-0 text-gray-500">{label}</span>
      <span className="text-right font-medium text-gray-800 break-all">{children || "—"}</span>
    </div>
  );
}

function ReviewModal({ id, onClose, onReviewed }) {
  const [v, setV] = useState(null);
  const [error, setError] = useState("");
  const [limit, setLimit] = useState("");
  const [grantPro, setGrantPro] = useState(true);
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getIdentityVerification(id)
      .then((res) => {
        setV(res.data);
        setLimit(res.data?.user?.bidding_limit ? String(res.data.user.bidding_limit) : "");
        setGrantPro(!res.data?.user?.is_pro);
      })
      .catch((e) => setError(e.response?.data?.message || "Could not load this verification."));
  }, [id]);

  const submit = async (status) => {
    setSaving(true);
    try {
      const payload =
        status === "approved"
          ? { status, bidding_limit: limit === "" ? null : Number(limit), grant_pro: grantPro }
          : { status, rejection_reason: reason.trim() };
      const res = await reviewIdentity(id, payload);
      setV(res.data);
      onReviewed?.(res.data);
      showToast({
        icon: status === "approved" ? "✅" : "🪪",
        title: status === "approved" ? "Identity approved" : "Identity rejected",
        message: `${res.data.legal_first_name} ${res.data.legal_last_name}`,
      });
      onClose();
    } catch (e) {
      const errs = e.response?.data?.errors;
      showToast({
        icon: "⚠️",
        title: "Could not save",
        message: errs ? Object.values(errs)[0][0] : e.response?.data?.message || e.message,
      });
    } finally {
      setSaving(false);
    }
  };

  const age = v?.date_of_birth
    ? Math.floor((Date.now() - new Date(v.date_of_birth).getTime()) / (365.25 * 24 * 3600 * 1000))
    : null;

  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 px-3 py-6"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}>
      <motion.div
        className="relative max-h-[94vh] w-full max-w-5xl overflow-y-auto rounded-2xl bg-white p-5 shadow-xl md:p-7"
        initial={{ scale: 0.96, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.96, opacity: 0 }}
        onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-4 top-4 rounded-full bg-gray-100 px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-200">
          ✕
        </button>

        {error ? (
          <p className="py-10 text-center text-sm text-[#C40D2E]">{error}</p>
        ) : !v ? (
          <div className="flex h-60 items-center justify-center">
            <div className="h-10 w-10 animate-spin rounded-full border-b-2 border-[#C40D2E]" />
          </div>
        ) : (
          <>
            <div className="mb-5 flex flex-wrap items-center gap-3 pr-10">
              <h2 className="text-xl font-bold text-gray-800">
                {v.legal_first_name} {v.legal_last_name}
              </h2>
              <StatusBadge status={v.status} />
              {v.history_count > 1 && (
                <span className="text-xs text-gray-500">Attempt {v.history_count} for this account</span>
              )}
            </div>

            {/* Documents */}
            <div className={`mb-6 grid gap-3 ${v.has_back ? "md:grid-cols-3" : "md:grid-cols-2"}`}>
              <DocumentImage id={v.id} file="front" label={v.document_type === "passport" ? "Photo page" : "Front"} />
              {v.has_back && <DocumentImage id={v.id} file="back" label="Back" />}
              <DocumentImage id={v.id} file="selfie" label="Selfie with document" />
            </div>

            <div className="grid gap-5 md:grid-cols-2">
              <section className="rounded-xl bg-[#f5f5f5] p-4 ring-1 ring-black/5">
                <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-gray-500">Identity</h3>
                <Row label="Legal name">{v.legal_first_name} {v.legal_last_name}</Row>
                <Row label="Date of birth">{v.date_of_birth}{age != null ? ` (${age} years)` : ""}</Row>
                <Row label="Nationality">{v.nationality}</Row>
                <Row label="Document">{DOC_LABELS[v.document_type] ?? v.document_type}</Row>
                <Row label="Document number">{v.document_number}</Row>
                <Row label="Expires">{v.document_expiry}</Row>
              </section>
              <section className="rounded-xl bg-[#f5f5f5] p-4 ring-1 ring-black/5">
                <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-gray-500">Contact & account</h3>
                <Row label="Phone">{v.phone}</Row>
                <Row label="Address">
                  {[v.address_line, `${v.postal_code ?? ""} ${v.city}`.trim(), v.country].filter(Boolean).join(", ")}
                </Row>
                <Row label="Account">{v.user?.name} · {v.user?.email}</Row>
                <Row label="PRO">{v.user?.is_pro ? "Yes" : "No"}</Row>
                <Row label="Bidding limit">{v.user?.bidding_limit ? formatCurrency(v.user.bidding_limit) : "Not set"}</Row>
                <Row label="Submitted">{fmtDate(v.submitted_at)} · IP {v.submitted_ip}</Row>
                <Row label="Accepted terms">{fmtDate(v.terms_accepted_at)}</Row>
                {v.reviewed_at && <Row label="Reviewed">{fmtDate(v.reviewed_at)}{v.reviewed_by ? ` by ${v.reviewed_by}` : ""}</Row>}
                {v.rejection_reason && <Row label="Rejection reason">{v.rejection_reason}</Row>}
              </section>
            </div>

            <div className="mt-4 rounded-lg bg-amber-50 px-4 py-3 text-xs text-amber-800 ring-1 ring-amber-200">
              Check that the name and date of birth match the document, that the document is not expired, and that the
              face in the selfie is the same person holding the same document.
            </div>

            {/* Decision */}
            <section className="mt-5 rounded-xl p-4 ring-1 ring-black/10">
              {!rejecting ? (
                <div className="flex flex-wrap items-end gap-4">
                  <label className="block">
                    <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                      Bidding limit (USD)
                    </span>
                    <input
                      type="number"
                      min="0"
                      step="100"
                      value={limit}
                      onChange={(e) => setLimit(e.target.value)}
                      placeholder="e.g. 20000"
                      className="h-10 w-44 rounded-lg border border-gray-200 px-3 text-sm focus:border-[#C40D2E] focus:outline-none"
                    />
                  </label>
                  {!v.user?.is_pro && (
                    <label className="flex h-10 items-center gap-2 text-sm text-gray-700">
                      <input type="checkbox" checked={grantPro} onChange={(e) => setGrantPro(e.target.checked)} className="h-4 w-4 accent-[#C40D2E]" />
                      Also give PRO
                    </label>
                  )}
                  <div className="ml-auto flex gap-2">
                    <button
                      type="button"
                      onClick={() => setRejecting(true)}
                      disabled={saving}
                      className="h-10 rounded-lg bg-gray-100 px-4 text-sm font-semibold text-gray-700 hover:bg-gray-200">
                      Reject…
                    </button>
                    <button
                      type="button"
                      onClick={() => submit("approved")}
                      disabled={saving}
                      className="flex h-10 items-center gap-2 rounded-lg bg-green-600 px-5 text-sm font-bold text-white hover:bg-green-700 disabled:opacity-60">
                      {saving && <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white" />}
                      {v.status === "approved" ? "Save" : "Approve"}
                    </button>
                  </div>
                  {limit === "" && (
                    <p className="w-full text-xs text-gray-500">
                      Without a bidding limit the user stays verified but still cannot bid. You can set it later in Users.
                    </p>
                  )}
                </div>
              ) : (
                <div>
                  <label className="block">
                    <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                      Reason (the user will see it)
                    </span>
                    <textarea
                      rows={2}
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      maxLength={500}
                      placeholder="e.g. The photo of the back is blurry. Please send a clearer picture."
                      className="w-full rounded-lg border border-gray-200 p-3 text-sm focus:border-[#C40D2E] focus:outline-none"
                    />
                  </label>
                  <div className="mt-3 flex justify-end gap-2">
                    <button type="button" onClick={() => setRejecting(false)} className="h-10 rounded-lg bg-gray-100 px-4 text-sm font-semibold text-gray-700 hover:bg-gray-200">
                      Back
                    </button>
                    <button
                      type="button"
                      onClick={() => submit("rejected")}
                      disabled={saving || reason.trim().length < 3}
                      className="h-10 rounded-lg bg-[#C40D2E] px-5 text-sm font-bold text-white hover:bg-red-700 disabled:opacity-50">
                      Reject
                    </button>
                  </div>
                </div>
              )}
            </section>
          </>
        )}
      </motion.div>
    </motion.div>
  );
}

function IdentityVerifications() {
  const [items, setItems] = useState([]);
  const [status, setStatus] = useState("pending");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [pendingCount, setPendingCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [openId, setOpenId] = useState(null);

  const load = useCallback(() => {
    setLoading(true);
    getIdentityVerifications({ status, search: search.trim(), page })
      .then((res) => {
        setItems(res.data?.data ?? []);
        setLastPage(res.data?.last_page ?? 1);
        setPendingCount(res.data?.pending_count ?? 0);
      })
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  }, [status, search, page]);

  useEffect(() => {
    const t = setTimeout(load, search ? 300 : 0);
    return () => clearTimeout(t);
  }, [load, search]);

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-800">Identity Verifications</h1>
        <p className="mt-1 text-sm text-gray-500">
          Users must be verified, PRO and have a bidding limit before they can bid.
          {pendingCount > 0 && <span className="ml-1 font-semibold text-amber-700">{pendingCount} waiting for review.</span>}
        </p>
      </div>

      <div className="mb-5 flex flex-wrap items-center gap-3">
        <div className="flex rounded-lg bg-white p-1 text-sm shadow-sm ring-1 ring-black/5">
          {[
            { value: "pending", label: `Pending${pendingCount ? ` (${pendingCount})` : ""}` },
            { value: "approved", label: "Approved" },
            { value: "rejected", label: "Rejected" },
            { value: "", label: "All" },
          ].map((tab) => (
            <button
              key={tab.value || "all"}
              type="button"
              onClick={() => {
                setStatus(tab.value);
                setPage(1);
              }}
              className={`rounded-md px-3 py-1.5 font-medium transition-colors ${
                status === tab.value ? "bg-[#C40D2E] text-white" : "text-gray-600 hover:text-gray-900"
              }`}>
              {tab.label}
            </button>
          ))}
        </div>
        <input
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          placeholder="Search name or email"
          className="h-10 w-full max-w-xs rounded-lg border border-gray-200 bg-white px-3 text-sm focus:border-[#C40D2E] focus:outline-none"
        />
      </div>

      <div className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-black/5">
        {loading ? (
          <div className="flex h-40 items-center justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-[#C40D2E]" />
          </div>
        ) : items.length === 0 ? (
          <p className="py-12 text-center text-sm text-gray-500">Nothing here.</p>
        ) : (
          <ul className="divide-y divide-gray-100">
            {items.map((v) => (
              <li key={v.id} className="flex flex-wrap items-center gap-4 px-4 py-3 hover:bg-gray-50">
                {v.user?.avatar ? (
                  <img src={v.user.avatar} alt="" className="h-10 w-10 rounded-full object-cover" />
                ) : (
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-200 text-sm font-bold text-gray-600">
                    {v.legal_first_name?.[0]}
                    {v.legal_last_name?.[0]}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-gray-800">
                    {v.legal_first_name} {v.legal_last_name}
                  </p>
                  <p className="truncate text-xs text-gray-500">
                    {v.user?.email} · {DOC_LABELS[v.document_type] ?? v.document_type} · sent {fmtDate(v.submitted_at)}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  {v.user?.is_pro && <span className="text-[11px] font-bold text-yellow-600">PRO</span>}
                  {v.user?.bidding_limit ? (
                    <span className="text-xs text-gray-500">Limit {formatCurrency(v.user.bidding_limit)}</span>
                  ) : null}
                  <StatusBadge status={v.status} />
                  <button
                    type="button"
                    onClick={() => setOpenId(v.id)}
                    className="rounded-lg bg-gray-100 px-3 py-1.5 text-sm font-semibold text-gray-800 hover:bg-gray-200">
                    {v.status === "pending" ? "Review" : "View"}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <AdminPagination page={page} lastPage={lastPage} onPageChange={setPage} loading={loading} />

      <AnimatePresence>
        {openId && <ReviewModal id={openId} onClose={() => setOpenId(null)} onReviewed={load} />}
      </AnimatePresence>
    </div>
  );
}

export default IdentityVerifications;
