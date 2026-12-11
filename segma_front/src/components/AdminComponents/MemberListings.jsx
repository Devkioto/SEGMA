import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { getAdminListings, markListingPaidOut, reviewListing } from "../../services/listingApi";
import { conditionLabel } from "../../utils/watchLabels";
import { formatCurrency } from "../../utils/cartUtils";
import { showToast } from "../../utils/toast";

/* Admin: watches members want to sell. Approve or reject new listings, and
   record the payout once a member's watch is sold. */

const TABS = [
  { id: "pending", label: "To review" },
  { id: "approved", label: "On sale" },
  { id: "payout_due", label: "Payout due" },
  { id: "sold", label: "Sold" },
  { id: "rejected", label: "Rejected" },
  { id: "withdrawn", label: "Withdrawn" },
];

const STATUS_STYLES = {
  pending: "bg-amber-100 text-amber-800",
  approved: "bg-green-100 text-green-800",
  rejected: "bg-red-100 text-[#C40D2E]",
  sold: "bg-gray-900 text-white",
  withdrawn: "bg-gray-100 text-gray-500",
};

const fmtDate = (d) => (d ? new Date(d).toLocaleDateString(undefined, { dateStyle: "medium" }) : "—");

function RejectBox({ busy, onCancel, onSubmit }) {
  const [note, setNote] = useState("");
  return (
    <motion.div
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: "auto" }}
      exit={{ opacity: 0, height: 0 }}
      className="overflow-hidden"
    >
      <div className="mt-4 rounded-xl bg-[#f5f5f5] p-4">
        <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-gray-500">What should the seller change?</label>
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={1000}
          placeholder="e.g. Please add a clear photo of the caseback and the papers."
          className="min-h-20 w-full resize-y rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-gray-900"
          autoFocus
        />
        <div className="mt-3 flex justify-end gap-2">
          <button type="button" onClick={onCancel} className="cursor-pointer rounded-lg px-4 py-2 text-sm text-gray-500 hover:text-gray-900">Cancel</button>
          <button
            type="button"
            disabled={busy || note.trim().length < 5}
            onClick={() => onSubmit(note.trim())}
            className="cursor-pointer rounded-lg bg-[#C40D2E] px-4 py-2 text-sm font-medium text-white hover:bg-[#a50b27] disabled:opacity-40"
          >
            Send to seller
          </button>
        </div>
      </div>
    </motion.div>
  );
}

function ListingRow({ listing, onChanged }) {
  const [busy, setBusy] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [confirmPayout, setConfirmPayout] = useState(false);

  const run = async (fn, success) => {
    setBusy(true);
    try {
      const res = await fn();
      onChanged(res.data.listing);
      showToast({ icon: "⌚", title: success, message: listing.title });
      setRejecting(false);
      setConfirmPayout(false);
    } catch (error) {
      showToast({ icon: "⚠️", title: "Could not save", message: error.response?.data?.message || error.message });
    } finally {
      setBusy(false);
    }
  };

  const canReview = ["pending", "rejected"].includes(listing.listing_status);
  const canUnpublish = listing.listing_status === "approved";

  return (
    <motion.li layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="rounded-2xl bg-white p-4 ring-1 ring-black/5 md:p-5">
      <div className="flex flex-col gap-4 md:flex-row md:items-center">
        <Link to={`/details/${listing.id}`} target="_blank" className="h-24 w-24 shrink-0 self-start rounded-xl bg-[#f5f5f5] p-2">
          {listing.main_img && <img src={listing.main_img} alt="" className="h-full w-full object-contain" />}
        </Link>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide ${STATUS_STYLES[listing.listing_status] ?? "bg-gray-100"}`}>
              {listing.listing_status}
            </span>
            {listing.payout_status && (
              <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide ${listing.payout_status === "due" ? "bg-amber-100 text-amber-800" : "bg-green-100 text-green-800"}`}>
                payout {listing.payout_status}
              </span>
            )}
            <span className="text-xs text-gray-400">Listed {fmtDate(listing.created_at)}</span>
          </div>
          <p className="mt-2 truncate font-semibold text-gray-900">
            {listing.brand && <span className="text-gray-500">{listing.brand} · </span>}
            {listing.title}
          </p>
          <p className="mt-0.5 text-sm text-gray-500">
            {formatCurrency(listing.price)} · seller gets {formatCurrency(listing.payout_amount)}
            {listing.condition && <> · {conditionLabel(listing.condition)}</>}
            {listing.serial_number && <> · Serial <span className="font-mono text-gray-700">{listing.serial_number}</span></>}
          </p>
          {listing.seller && (
            <p className="mt-0.5 truncate text-sm text-gray-500">
              Seller: <span className="text-gray-800">{listing.seller.name}</span> · {listing.seller.email}
            </p>
          )}
          {listing.listing_note && <p className="mt-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-[#8f0a22]">Asked to change: {listing.listing_note}</p>}
        </div>

        <div className="flex shrink-0 flex-wrap gap-2 md:flex-col">
          <Link to={`/details/${listing.id}`} target="_blank" className="rounded-lg border border-gray-200 px-4 py-2 text-center text-sm text-gray-700 hover:border-gray-900">
            Open page
          </Link>
          {canReview && (
            <>
              <button type="button" disabled={busy} onClick={() => run(() => reviewListing(listing.id, "approve"), "Listing approved")} className="cursor-pointer rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-black disabled:opacity-40">
                Approve
              </button>
              {listing.listing_status === "pending" && (
                <button type="button" disabled={busy} onClick={() => setRejecting((v) => !v)} className="cursor-pointer rounded-lg px-4 py-2 text-sm text-[#C40D2E] hover:bg-red-50">
                  Reject
                </button>
              )}
            </>
          )}
          {canUnpublish && (
            <button type="button" disabled={busy} onClick={() => setRejecting((v) => !v)} className="cursor-pointer rounded-lg px-4 py-2 text-sm text-[#C40D2E] hover:bg-red-50">
              Take off sale
            </button>
          )}
          {listing.payout_status === "due" && (
            <button type="button" disabled={busy} onClick={() => setConfirmPayout(true)} className="cursor-pointer rounded-lg bg-[#C40D2E] px-4 py-2 text-sm font-medium text-white hover:bg-[#a50b27] disabled:opacity-40">
              Mark as paid
            </button>
          )}
        </div>
      </div>

      <AnimatePresence>
        {rejecting && (
          <RejectBox busy={busy} onCancel={() => setRejecting(false)} onSubmit={(note) => run(() => reviewListing(listing.id, "reject", note), "Sent back to the seller")} />
        )}
        {confirmPayout && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
            <div className="mt-4 flex flex-col gap-3 rounded-xl bg-[#f5f5f5] p-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-gray-700">
                Did you send <span className="font-semibold">{formatCurrency(listing.payout_amount)}</span> to {listing.seller?.name || "the seller"}? They will be notified.
              </p>
              <div className="flex shrink-0 gap-2">
                <button type="button" onClick={() => setConfirmPayout(false)} className="cursor-pointer rounded-lg px-4 py-2 text-sm text-gray-500 hover:text-gray-900">Not yet</button>
                <button type="button" disabled={busy} onClick={() => run(() => markListingPaidOut(listing.id), "Seller marked as paid")} className="cursor-pointer rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-40">
                  Yes, paid
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.li>
  );
}

export default function MemberListings() {
  const [tab, setTab] = useState("pending");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback((status) => {
    setLoading(true);
    getAdminListings(status)
      .then((r) => setData(r.data))
      .catch((e) => showToast({ icon: "⚠️", title: "Could not load listings", message: e.response?.data?.message || e.message }))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => load(tab), [load, tab]);

  // A changed listing may leave the current tab: reload the list and counts
  const onChanged = () => load(tab);

  const counts = data?.counts ?? {};
  const listings = data?.listings ?? [];

  return (
    <div className="mx-auto max-w-6xl">
      <p className="mb-6 text-sm text-gray-500">
        Watches verified members sell through SEGMA. Buyers pay SEGMA; you pay the seller the price minus {data?.commission_percent ?? 10}%.
      </p>

      <nav className="mb-5 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`flex shrink-0 cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-sm transition ${
              tab === t.id ? "bg-gray-900 text-white" : "bg-white text-gray-600 ring-1 ring-black/5 hover:bg-gray-50"
            }`}
          >
            {t.label}
            {counts[t.id] > 0 && (
              <span className={`rounded-full px-2 text-xs ${tab === t.id ? "bg-white/20" : t.id === "pending" || t.id === "payout_due" ? "bg-[#C40D2E] text-white" : "bg-gray-100"}`}>
                {counts[t.id]}
              </span>
            )}
          </button>
        ))}
      </nav>

      {loading && !data ? (
        <div className="flex justify-center py-16"><span className="h-8 w-8 animate-spin rounded-full border-b-2 border-[#C40D2E]" /></div>
      ) : listings.length === 0 ? (
        <div className="rounded-2xl bg-white px-6 py-16 text-center text-sm text-gray-500 ring-1 ring-black/5">Nothing here.</div>
      ) : (
        <ul className={`space-y-3 transition-opacity ${loading ? "opacity-50" : ""}`}>
          <AnimatePresence initial={false}>
            {listings.map((l) => (
              <ListingRow key={l.id} listing={l} onChanged={onChanged} />
            ))}
          </AnimatePresence>
        </ul>
      )}
    </div>
  );
}
