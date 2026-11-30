import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { cancelAuctionBid, getAdminAuction, getAuctionBids, updateAdminAuction } from "../../services/auctionApi";
import { formatCurrency } from "../../utils/cartUtils";

const errorText = (error) =>
  Object.values(error.response?.data?.errors ?? {}).flat()[0] || error.response?.data?.message || error.message || "Something went wrong.";

/** ISO date -> value for <input type="datetime-local"> (local time) */
const toLocalInput = (iso) => {
  if (!iso) return "";
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};
const fmt = (iso) => (iso ? new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" }) : "—");

/** Read-only value with a Copy button (optionally hidden like a password) */
function CopyField({ label, value, secret = false, hint }) {
  const [shown, setShown] = useState(!secret);
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value ?? "");
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard blocked: the value can still be selected by hand */
    }
  };
  return (
    <div>
      <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-gray-500">{label}</p>
      <div className="flex items-stretch gap-2">
        <input
          readOnly
          type={shown ? "text" : "password"}
          value={value ?? ""}
          onFocus={(e) => e.target.select()}
          className="min-w-0 flex-1 rounded-lg border border-gray-300 bg-gray-50 px-3 py-2 font-mono text-xs text-gray-800"
        />
        {secret && (
          <button type="button" onClick={() => setShown((s) => !s)} className="rounded-lg border border-gray-300 px-3 text-xs font-medium text-gray-600 hover:bg-gray-50">
            {shown ? "Hide" : "Show"}
          </button>
        )}
        <button type="button" onClick={copy} disabled={!value} className="rounded-lg bg-gray-900 px-3 text-xs font-semibold text-white hover:bg-black disabled:opacity-40">
          {copied ? "Copied ✓" : "Copy"}
        </button>
      </div>
      {hint && <p className="mt-1 text-[11px] text-gray-500">{hint}</p>}
    </div>
  );
}

/**
 * Every bid of the auction (who, how much, when, from which IP), newest first.
 * A fake bid can be cancelled with a reason: the price and the leader go back
 * to the highest remaining bid; if the auction ended, the next bidder wins.
 */
function BidHistory({ auctionId, refreshKey, onChanged }) {
  const [bids, setBids] = useState([]);
  const [unrecorded, setUnrecorded] = useState(0);
  const [loading, setLoading] = useState(true);
  const [cancelId, setCancelId] = useState(null);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    getAuctionBids(auctionId)
      .then((res) => {
        if (!active) return;
        setBids(res.data?.data ?? []);
        setUnrecorded(res.data?.unrecorded_bids ?? 0);
      })
      .catch((e) => active && setErr(errorText(e)))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [auctionId, refreshKey]);

  const confirmCancel = async () => {
    setBusy(true);
    setErr("");
    try {
      const res = await cancelAuctionBid(auctionId, cancelId, reason.trim());
      setCancelId(null);
      setReason("");
      onChanged?.(res.data);
    } catch (e) {
      setErr(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  const leaderId = bids.find((b) => b.status === "active")?.id;

  return (
    <section className="rounded-xl border border-gray-200 p-4">
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <h4 className="text-sm font-semibold uppercase tracking-[0.15em] text-gray-900">Bid history</h4>
        <span className="text-xs text-gray-500">{bids.length} recorded{unrecorded ? ` · ${unrecorded} older bid(s) not recorded` : ""}</span>
      </div>
      {err && <p className="mb-2 rounded-lg bg-red-50 p-2 text-xs text-red-700">{err}</p>}
      {loading ? (
        <div className="flex justify-center py-6"><div className="h-6 w-6 animate-spin rounded-full border-2 border-[#C40D2E] border-t-transparent" /></div>
      ) : bids.length === 0 ? (
        <p className="text-sm text-gray-500">No recorded bids yet.</p>
      ) : (
        <ul className="max-h-80 divide-y divide-gray-100 overflow-y-auto">
          {bids.map((b) => (
            <li key={b.id} className={`py-2.5 ${b.status === "cancelled" ? "opacity-60" : ""}`}>
              <div className="flex flex-wrap items-center gap-3">
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 text-sm">
                    <strong className={`tabular-nums ${b.status === "cancelled" ? "line-through text-gray-500" : "text-gray-900"}`}>
                      {formatCurrency(b.amount)}
                    </strong>
                    {b.id === leaderId && <span className="rounded-full bg-green-100 px-2 py-0.5 text-[10px] font-bold text-green-700">LEADING</span>}
                    {b.status === "cancelled" && <span className="rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-bold text-[#C40D2E]">CANCELLED</span>}
                    <span className="truncate text-gray-700">{b.user?.name ?? "Deleted user"}</span>
                    {b.user?.identity_status !== "approved" && (
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">ID not verified</span>
                    )}
                  </p>
                  <p className="text-[11px] text-gray-500">
                    {fmt(b.created_at)} · {b.user?.email} · IP {b.ip ?? "—"} · +{formatCurrency(b.amount - b.previous_amount)}
                  </p>
                  {b.status === "cancelled" && (
                    <p className="text-[11px] text-gray-500">
                      Cancelled {fmt(b.cancelled_at)}{b.cancelled_by ? ` by ${b.cancelled_by}` : ""}: {b.cancel_reason}
                    </p>
                  )}
                </div>
                {b.status === "active" && cancelId !== b.id && (
                  <button
                    type="button"
                    onClick={() => { setCancelId(b.id); setReason(""); setErr(""); }}
                    className="rounded-lg border border-gray-300 px-3 py-1 text-xs font-semibold text-gray-700 hover:border-[#C40D2E] hover:text-[#C40D2E]">
                    Cancel bid
                  </button>
                )}
              </div>
              {cancelId === b.id && (
                <div className="mt-2 rounded-lg bg-red-50 p-3">
                  <p className="mb-2 text-xs text-red-800">
                    Cancel this bid of {formatCurrency(b.amount)}? The price goes back to the previous real bid
                    {b.id === leaderId ? " and the previous bidder becomes the leader" : ""}. The bidder is notified.
                  </p>
                  <input
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    maxLength={500}
                    placeholder="Reason (required), e.g. fake bid, buyer could not pay"
                    className="mb-2 w-full rounded-lg border border-red-200 bg-white px-3 py-2 text-sm focus:border-[#C40D2E] focus:outline-none"
                  />
                  <div className="flex justify-end gap-2">
                    <button type="button" onClick={() => setCancelId(null)} disabled={busy} className="rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 ring-1 ring-gray-200">
                      Keep
                    </button>
                    <button
                      type="button"
                      onClick={confirmCancel}
                      disabled={busy || reason.trim().length < 3}
                      className="rounded-lg bg-[#C40D2E] px-3 py-1.5 text-xs font-bold text-white disabled:opacity-50">
                      {busy ? "Cancelling…" : "Cancel this bid"}
                    </button>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/**
 * Admin panel for one auction: details, OBS settings (always retrievable,
 * not only right after creation) and safe editing (extend end time, etc.).
 */
export default function AuctionManagePanel({ auctionId, onClose, onUpdated }) {
  const [auction, setAuction] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [form, setForm] = useState({ ends_at: "", start_at: "", starting_bid: "", min_bid_increment: "" });
  const [background, setBackground] = useState(null);
  const [bidsKey, setBidsKey] = useState(0);

  const fill = (a) => {
    setAuction(a);
    setForm({
      ends_at: toLocalInput(a.ends_at),
      start_at: toLocalInput(a.start_at),
      starting_bid: a.starting_bid ?? "",
      min_bid_increment: a.min_bid_increment ?? "",
    });
  };

  useEffect(() => {
    let active = true;
    getAdminAuction(auctionId)
      .then((res) => active && fill(res.data))
      .catch((e) => active && setError(errorText(e)))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [auctionId]);

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && !saving && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, saving]);

  const apply = async (data, successText) => {
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const res = await updateAdminAuction(auctionId, data);
      fill(res.data);
      setBackground(null);
      setNotice(successText);
      onUpdated?.(res.data);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setSaving(false);
    }
  };

  const extend = (minutes, label) => apply({ extend_minutes: minutes }, `Extended by ${label}.`);

  const saveEdits = (e) => {
    e.preventDefault();
    const changed = {};
    if (form.ends_at && form.ends_at !== toLocalInput(auction.ends_at)) changed.ends_at = new Date(form.ends_at).toISOString();
    if (auction.stream_status === "scheduled" && form.start_at && form.start_at !== toLocalInput(auction.start_at)) changed.start_at = new Date(form.start_at).toISOString();
    if (String(form.starting_bid) !== String(auction.starting_bid)) changed.starting_bid = form.starting_bid;
    if (String(form.min_bid_increment) !== String(auction.min_bid_increment)) changed.min_bid_increment = form.min_bid_increment;
    if (!Object.keys(changed).length && !background) {
      setNotice("Nothing to save.");
      return;
    }
    if (background) {
      const fd = new FormData();
      Object.entries(changed).forEach(([k, v]) => fd.append(k, v));
      fd.append("background_image", background);
      return apply(fd, "Auction updated.");
    }
    return apply(changed, "Auction updated.");
  };

  const status = auction?.is_ended ? "Ended" : auction?.is_live ? "Live" : "Scheduled";
  const statusClass = auction?.is_ended ? "bg-gray-200 text-gray-700" : auction?.is_live ? "bg-[#C40D2E] text-white" : "bg-amber-100 text-amber-800";
  const canEditTimes = auction && !auction.is_ended;
  const hasBids = Number(auction?.number_of_bids) > 0;
  const inputClass = "w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-[#C40D2E] focus:outline-none focus:ring-2 focus:ring-[#C40D2E]/15 disabled:bg-gray-100 disabled:text-gray-400";

  return (
    <motion.div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onMouseDown={(e) => e.target === e.currentTarget && !saving && onClose()}>
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label="Manage auction"
        className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
        initial={{ scale: 0.97, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.97, opacity: 0 }}>
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-gray-100 px-6 py-4">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#C40D2E]">Auction #{auctionId}</p>
            <h3 className="truncate text-lg font-semibold text-gray-900">{auction?.watch?.title ?? (loading ? "Loading…" : "Auction")}</h3>
          </div>
          <div className="flex items-center gap-2">
            {auction && <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider ${statusClass}`}>{status}</span>}
            {auction && !auction.verified && <span className="rounded-full bg-gray-200 px-2.5 py-1 text-[11px] font-semibold uppercase text-gray-600">Hidden</span>}
            <button type="button" onClick={onClose} className="ml-1 flex h-9 w-9 items-center justify-center rounded-full text-gray-500 hover:bg-gray-100" aria-label="Close">✕</button>
          </div>
        </div>

        <div className="space-y-6 overflow-y-auto p-6">
          {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
          {notice && <p role="status" className="rounded-lg bg-green-50 p-3 text-sm text-green-700">{notice}</p>}

          {loading ? (
            <div className="flex justify-center py-12"><div className="h-8 w-8 animate-spin rounded-full border-2 border-[#C40D2E] border-t-transparent" /></div>
          ) : auction && (
            <>
              {/* Overview */}
              <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  ["Current bid", formatCurrency(Number(auction.current_bid))],
                  ["Bids", auction.number_of_bids ?? 0],
                  ["Starting bid", formatCurrency(Number(auction.starting_bid))],
                  ["Min. increment", formatCurrency(Number(auction.min_bid_increment))],
                  ["Starts", fmt(auction.start_at)],
                  ["Ends", fmt(auction.ends_at)],
                  [auction.is_ended ? "Winner" : "Leading bidder", auction.winner_details?.full_name || "—"],
                  ["Chat messages", auction.messages_count ?? 0],
                ].map(([label, value]) => (
                  <div key={label} className="rounded-xl bg-gray-50 p-3">
                    <p className="text-[11px] uppercase tracking-wider text-gray-500">{label}</p>
                    <p className="mt-0.5 truncate text-sm font-semibold text-gray-900" title={String(value)}>{value}</p>
                  </div>
                ))}
              </section>

              {/* Winner (ended) or leading bidder (live) */}
              <section className={`rounded-xl border p-4 ${auction.is_ended && auction.winner_details ? "border-amber-200 bg-amber-50/60" : "border-gray-200"}`}>
                <h4 className="text-sm font-semibold uppercase tracking-[0.15em] text-gray-900">
                  {auction.is_ended ? (auction.winner_details ? "🏆 Winner" : "Result") : "Leading bidder"}
                </h4>
                {!auction.winner_details ? (
                  <p className="mt-2 text-sm text-gray-500">
                    {auction.is_ended ? "This auction ended with no bids: the watch was not sold." : "No bids yet."}
                  </p>
                ) : (
                  (() => {
                    const w = auction.winner_details;
                    return (
                      <div className="mt-3 space-y-4">
                        <div className="flex items-center gap-3">
                          {w.avatar ? (
                            <img src={w.avatar} alt="" referrerPolicy="no-referrer" className="h-12 w-12 rounded-full object-cover ring-2 ring-white" />
                          ) : (
                            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#C40D2E] font-semibold uppercase text-white">{(w.first_name || "?").charAt(0)}</span>
                          )}
                          <div className="min-w-0">
                            <p className="flex flex-wrap items-center gap-2 font-semibold text-gray-900">
                              {w.full_name || "—"}
                              {w.is_pro && <span className="rounded-full bg-gradient-to-r from-yellow-400 to-yellow-600 px-2 py-0.5 text-[10px] font-bold text-white">★ PRO</span>}
                              {w.email_verified && <span className="rounded-full bg-green-100 px-2 py-0.5 text-[10px] font-semibold text-green-700">Verified</span>}
                            </p>
                            <p className="text-xs text-gray-500">
                              {auction.is_ended ? "Won" : "Leading"} at <strong className="text-gray-800">{formatCurrency(Number(auction.current_bid))}</strong> · user #{w.id}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <div className="min-w-0 flex-1">
                            <CopyField label="Email" value={w.email} />
                          </div>
                          <a href={`mailto:${w.email}?subject=${encodeURIComponent(`Your SEGMA auction: ${auction.watch?.title ?? ""}`)}`}
                            className="mt-5 rounded-lg bg-[#C40D2E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#a30e0e]">
                            Email the {auction.is_ended ? "winner" : "bidder"}
                          </a>
                        </div>

                        <dl className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm sm:grid-cols-3">
                          {[
                            ["Country", w.country],
                            ["Language", w.language],
                            ["Member since", w.member_since],
                            ["Birth date", w.birth_date],
                            ["Signs in with", w.login_method],
                            ["Auctions won", w.auctions_won],
                            ["Orders", w.orders_count],
                          ].map(([label, value]) => (
                            <div key={label}>
                              <dt className="text-[11px] uppercase tracking-wider text-gray-500">{label}</dt>
                              <dd className="font-medium text-gray-900">{value ?? value === 0 ? value : "—"}</dd>
                            </div>
                          ))}
                          <div>
                            <dt className="text-[11px] uppercase tracking-wider text-gray-500">Bidding limit</dt>
                            <dd className="font-medium text-gray-900">{w.bidding_limit ? formatCurrency(w.bidding_limit) : "—"}</dd>
                          </div>
                          <div className="col-span-2 sm:col-span-3 rounded-lg bg-white/70 p-3 ring-1 ring-black/5">
                            <dt className="text-[11px] uppercase tracking-wider text-gray-500">Verified identity (from ID document)</dt>
                            {w.identity ? (
                              <dd className="mt-1 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
                                <span><span className="text-gray-500">Legal name:</span> <strong>{w.identity.legal_name}</strong></span>
                                <span><span className="text-gray-500">Born:</span> {w.identity.date_of_birth} · {w.identity.nationality}</span>
                                <span><span className="text-gray-500">Phone:</span> {w.identity.phone}</span>
                                <span><span className="text-gray-500">Document:</span> {w.identity.document_type?.replace("_", " ")} (see Verifications)</span>
                                <span className="sm:col-span-2"><span className="text-gray-500">Address:</span> {w.identity.address}</span>
                              </dd>
                            ) : (
                              <dd className="mt-1 text-sm font-medium text-amber-700">Not verified (bid placed before verification was required)</dd>
                            )}
                          </div>
                          <div className="col-span-2 sm:col-span-3">
                            <dt className="text-[11px] uppercase tracking-wider text-gray-500">Last shipping address</dt>
                            <dd className="font-medium text-gray-900">{w.last_shipping_address || "— (no orders yet)"}</dd>
                          </div>
                        </dl>
                      </div>
                    );
                  })()
                )}
              </section>

              <BidHistory
                auctionId={auctionId}
                refreshKey={`${bidsKey}-${auction.number_of_bids}`}
                onChanged={(updated) => {
                  fill(updated);
                  setBidsKey((k) => k + 1);
                  setNotice("Bid cancelled. The bidder was notified.");
                  onUpdated?.(updated);
                }}
              />

              {/* OBS / stream settings */}
              <section className="space-y-3 rounded-xl border border-gray-200 p-4">
                <div>
                  <h4 className="text-sm font-semibold uppercase tracking-[0.15em] text-gray-900">OBS settings</h4>
                  <p className="text-xs text-gray-500">In OBS: Settings → Stream → Service "Custom", then paste these. Keep them private.</p>
                </div>
                <CopyField label="Server" value={auction.rtmp_url} />
                <CopyField
                  label="Stream key"
                  value={auction.obs_stream_key}
                  secret
                  hint={
                    auction.publish_credentials_configured
                      ? "Includes the publish login (?user=…&pass=…). Paste it as-is."
                      : "The publish login is not configured on this server: add the ?user=obs&pass=… part yourself."
                  }
                />
                {auction.stream_url && <CopyField label="Viewer stream (HLS)" value={auction.stream_url} hint="What the site plays; useful to test the stream." />}
              </section>

              {/* Edit */}
              <form onSubmit={saveEdits} className="space-y-4 rounded-xl border border-gray-200 p-4">
                <h4 className="text-sm font-semibold uppercase tracking-[0.15em] text-gray-900">Edit</h4>

                {canEditTimes ? (
                  <div>
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-500">Extend the end time</p>
                    <div className="flex flex-wrap gap-2">
                      {[[15, "15 minutes"], [60, "1 hour"], [1440, "1 day"]].map(([min, label]) => (
                        <button key={min} type="button" disabled={saving} onClick={() => extend(min, label)}
                          className="rounded-full border border-gray-300 px-4 py-1.5 text-sm font-medium text-gray-700 hover:border-[#C40D2E] hover:text-[#C40D2E] disabled:opacity-50">
                          + {label}
                        </button>
                      ))}
                    </div>
                    {auction.is_live && <p className="mt-1 text-[11px] text-gray-500">Viewers' countdown updates immediately.</p>}
                  </div>
                ) : (
                  <p className="rounded-lg bg-gray-50 p-3 text-sm text-gray-600">This auction is over: its times can no longer be changed.</p>
                )}

                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-gray-500">Start time</span>
                    <input type="datetime-local" value={form.start_at} disabled={auction.stream_status !== "scheduled"}
                      onChange={(e) => setForm((f) => ({ ...f, start_at: e.target.value }))} className={inputClass} />
                    {auction.stream_status !== "scheduled" && <span className="mt-1 block text-[11px] text-gray-400">Only before the auction goes live.</span>}
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-gray-500">End time</span>
                    <input type="datetime-local" value={form.ends_at} disabled={!canEditTimes}
                      onChange={(e) => setForm((f) => ({ ...f, ends_at: e.target.value }))} className={inputClass} />
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-gray-500">Starting bid (USD)</span>
                    <input type="number" min="0.01" step="0.01" value={form.starting_bid} disabled={hasBids}
                      onChange={(e) => setForm((f) => ({ ...f, starting_bid: e.target.value }))} className={inputClass} />
                    {hasBids && <span className="mt-1 block text-[11px] text-gray-400">Bids were placed; it can no longer change.</span>}
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-gray-500">Minimum increment (USD)</span>
                    <input type="number" min="0.01" step="0.01" value={form.min_bid_increment}
                      onChange={(e) => setForm((f) => ({ ...f, min_bid_increment: e.target.value }))} className={inputClass} />
                  </label>
                  <label className="block sm:col-span-2">
                    <span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-gray-500">Background image (16:9, optional)</span>
                    <input type="file" accept="image/*" onChange={(e) => setBackground(e.target.files?.[0] ?? null)}
                      className="block w-full text-sm text-gray-600 file:mr-3 file:rounded-full file:border-0 file:bg-gray-100 file:px-4 file:py-1.5 file:text-sm file:font-medium hover:file:bg-gray-200" />
                  </label>
                </div>

                <div className="flex justify-end">
                  <button type="submit" disabled={saving}
                    className="flex items-center gap-2 rounded-lg bg-[#C40D2E] px-5 py-2 text-sm font-semibold text-white hover:bg-[#a30e0e] disabled:opacity-60">
                    {saving && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />}
                    Save changes
                  </button>
                </div>
              </form>
            </>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
