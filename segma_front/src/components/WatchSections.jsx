import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { formatCurrency } from "../utils/cartUtils";
import {
  boxPapersLabel,
  conditionLabel,
  featureLabel,
  movementLabel,
  techLabel,
} from "../utils/watchLabels";
import { getWatchRatings, rateWatch } from "../services/ratingApi";
import { showToast } from "../utils/toast";

/* Extra sections of the watch page, under the photos and price. */

const reveal = {
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.2 },
  transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] },
};

const Eyebrow = ({ children, light = false }) => (
  <p className={`text-[11px] font-semibold uppercase tracking-[0.3em] ${light ? "text-white/60" : "text-[#C40D2E]"}`}>
    {children}
  </p>
);

const Heading = ({ children, className = "" }) => (
  <h2 className={`mt-3 text-3xl font-light tracking-tight text-gray-900 md:text-5xl ${className}`}>{children}</h2>
);

export const swissMade = (madeIn) =>
  /^swiss|switzerland$/i.test(String(madeIn || "").trim()) ? "Swiss made" : `Made in ${madeIn}`;

/* ---------------- Live auction banner ---------------- */

export function AuctionBanner({ auction }) {
  if (!auction) return null;
  const live = auction.stream_status === "live";
  const bid = Number(auction.current_bid) || Number(auction.starting_bid) || 0;
  return (
    <motion.section {...reveal} className="mx-auto max-w-7xl px-4 md:px-8">
      <div className="flex flex-col items-start justify-between gap-4 rounded-2xl bg-[#0b0b0b] px-6 py-6 text-white md:flex-row md:items-center md:px-10">
        <div className="flex items-center gap-4">
          <span className="relative flex h-3 w-3">
            {live && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#C40D2E] opacity-75" />}
            <span className={`relative inline-flex h-3 w-3 rounded-full ${live ? "bg-[#C40D2E]" : "bg-white/40"}`} />
          </span>
          <div>
            <p className="text-sm font-medium uppercase tracking-[0.2em]">
              {live ? "Live auction now" : "Coming to auction"}
            </p>
            <p className="mt-1 text-sm text-white/60">
              {bid > 0 ? `${live ? "Current bid" : "Starting bid"} ${formatCurrency(bid)}` : "Bid on this watch in our live auction."}
            </p>
          </div>
        </div>
        <Link
          to={`/auctions/${auction.id}`}
          className="inline-flex h-11 items-center rounded-full bg-[#C40D2E] px-6 text-xs font-semibold uppercase tracking-[0.18em] transition-colors hover:bg-[#a50b27]"
        >
          {live ? "Join the auction" : "See the auction"}
        </Link>
      </div>
    </motion.section>
  );
}

/* ---------------- Key numbers band ---------------- */

const shortWater = (v) => {
  const m = String(v).match(/(\d+)\s*(?:metres|meters|m)\b/i);
  return m ? `${m[1]} m` : v;
};

export function KeyNumbers({ watch }) {
  const t = watch?.technical_data ?? {};
  const items = [
    t.case_diameter && { value: t.case_diameter, label: "Case diameter" },
    t.water_resistance && { value: shortWater(t.water_resistance), label: "Water resistance" },
    t.battery_life && { value: t.battery_life, label: techLabel("battery_life") },
    watch?.calibre && { value: watch.calibre, label: "Calibre" },
    t.case_thickness && { value: t.case_thickness, label: "Thickness" },
    t.weight && { value: t.weight, label: "Weight" },
  ]
    .filter(Boolean)
    .slice(0, 4);
  if (items.length < 2) return null;

  return (
    <motion.section {...reveal} className="mx-auto max-w-7xl px-4 py-16 md:px-8 md:py-24">
      <div className="grid grid-cols-2 gap-y-10 border-y border-gray-200 py-10 md:grid-cols-4 md:py-14">
        {items.map((item, i) => (
          <div key={item.label} className={`px-4 text-center ${i > 0 ? "md:border-l md:border-gray-200" : ""}`}>
            <p className="text-2xl font-light tracking-tight text-gray-900 md:text-4xl">{item.value}</p>
            <p className="mt-2 text-[11px] uppercase tracking-[0.25em] text-gray-500">{item.label}</p>
          </div>
        ))}
      </div>
    </motion.section>
  );
}

/* ---------------- The story ---------------- */

export function StorySection({ watch, onOpenImage }) {
  if (!watch?.description) return null;
  const imgs = watch.watch_images || [];
  const photo = imgs[2] ?? imgs[imgs.length - 1] ?? watch.main_img;
  const paragraphs = String(watch.description).split(/\n\s*\n/).filter(Boolean);

  return (
    <section id="story" className="scroll-mt-20 bg-white py-20 md:py-28">
      <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 md:grid-cols-2 md:gap-20 md:px-8">
        <motion.button
          {...reveal}
          type="button"
          onClick={() => onOpenImage?.(photo)}
          className="group relative aspect-[4/5] w-full cursor-zoom-in overflow-hidden rounded-2xl bg-[#f5f5f5]"
          aria-label="Open photo"
        >
          <img
            src={photo}
            alt={watch.title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-[1.2s] ease-out group-hover:scale-105"
          />
        </motion.button>
        <motion.div {...reveal}>
          <Eyebrow>The story</Eyebrow>
          <Heading>{watch.title}</Heading>
          <div className="mt-8 space-y-5 text-base leading-relaxed text-gray-600 md:text-lg">
            {paragraphs.map((p, i) => (
              <p key={i} className={i === 0 ? "text-gray-800 first-letter:float-left first-letter:mr-3 first-letter:text-6xl first-letter:font-light first-letter:leading-none first-letter:text-[#C40D2E]" : ""}>
                {p}
              </p>
            ))}
          </div>
          {watch.brand && (
            <p className="mt-10 text-xs uppercase tracking-[0.3em] text-gray-400">
              {watch.brand}
              {watch.made_in ? ` · ${swissMade(watch.made_in)}` : ""}
            </p>
          )}
        </motion.div>
      </div>
    </section>
  );
}

/* ---------------- Photo gallery ---------------- */

export function PhotoMosaic({ watch, onOpenImage }) {
  const imgs = [watch?.main_img, ...(watch?.watch_images || [])].filter(Boolean).slice(0, 6);
  if (imgs.length < 3) return null;
  // Magazine layout: one tall photo, the rest in a grid
  const spans = ["md:col-span-2 md:row-span-2", "", "", "md:col-span-2", "", ""];

  return (
    <motion.section {...reveal} className="mx-auto max-w-7xl px-4 py-20 md:px-8 md:py-28">
      <div className="mb-10 flex items-end justify-between gap-6">
        <div>
          <Eyebrow>Gallery</Eyebrow>
          <Heading>Every angle</Heading>
        </div>
        <p className="hidden text-sm text-gray-500 md:block">Click a photo to see it full screen</p>
      </div>
      <div className="grid auto-rows-[160px] grid-cols-2 gap-3 md:auto-rows-[220px] md:grid-cols-4 md:gap-4">
        {imgs.map((src, i) => (
          <button
            key={`${src}-${i}`}
            type="button"
            onClick={() => onOpenImage?.(src)}
            className={`group relative cursor-zoom-in overflow-hidden rounded-2xl bg-[#f2f2f2] ${spans[i] || ""}`}
            aria-label={`Open photo ${i + 1}`}
          >
            <img
              src={src}
              alt={`${watch.title} ${i + 1}`}
              loading="lazy"
              className={`h-full w-full transition-transform duration-700 ease-out group-hover:scale-105 ${i === 0 ? "object-contain p-6" : "object-cover"}`}
            />
          </button>
        ))}
      </div>
    </motion.section>
  );
}

/* ---------------- Full specifications ---------------- */

export function SpecsSection({ watch, specRows }) {
  const features = (watch?.features || []).filter(Boolean);
  if (!specRows?.length && !features.length) return null;
  return (
    <section id="specifications" className="scroll-mt-20 bg-white py-20 md:py-28">
      <div className="mx-auto grid max-w-7xl gap-12 px-4 md:grid-cols-[1fr_2fr] md:gap-20 md:px-8">
        <motion.div {...reveal}>
          <Eyebrow>Technical details</Eyebrow>
          <Heading>Specifications</Heading>
          {watch?.technical_data?.reference && (
            <p className="mt-6 text-sm text-gray-500">
              Reference <span className="font-medium text-gray-900">{watch.technical_data.reference}</span>
            </p>
          )}
        </motion.div>
        <motion.div {...reveal}>
          <dl className="grid gap-x-12 sm:grid-cols-2">
            {specRows
              .filter(([label]) => label !== "Reference")
              .map(([label, value]) => (
                <div key={label} className="flex flex-col gap-1 border-b border-gray-100 py-4">
                  <dt className="text-[11px] uppercase tracking-[0.2em] text-gray-400">{label}</dt>
                  <dd className="text-base text-gray-900">{value}</dd>
                </div>
              ))}
          </dl>
          {features.length > 0 && (
            <div className="mt-10">
              <p className="text-[11px] uppercase tracking-[0.2em] text-gray-400">Features</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {features.map((f) => (
                  <span key={f} className="rounded-full border border-gray-200 px-4 py-2 text-sm text-gray-800">
                    {featureLabel(f)}
                  </span>
                ))}
              </div>
            </div>
          )}
        </motion.div>
      </div>
    </section>
  );
}

/* ---------------- What's included ---------------- */

const Icon = ({ d }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.4} className="h-7 w-7" aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d={d} />
  </svg>
);

export function IncludedSection({ watch }) {
  const items = [
    watch?.box_papers && {
      icon: "M20.25 7.5l-.625 10.632a2.25 2.25 0 01-2.247 2.118H6.622a2.25 2.25 0 01-2.247-2.118L3.75 7.5M10 11.25h4M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125z",
      title: boxPapersLabel(watch.box_papers),
      text: "Everything that comes with the watch.",
    },
    watch?.warranty && {
      icon: "M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z",
      title: `${watch.warranty}-year warranty`,
      text: "Covered from the day it reaches you.",
    },
    watch?.condition && {
      icon: "M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.563.563 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z",
      title: `Condition: ${conditionLabel(watch.condition)}`,
      text: watch.movement_type ? `${movementLabel(watch.movement_type)} movement.` : "Checked before it is listed.",
    },
    {
      icon: "M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z",
      title: "Secure payment",
      text: "Card payments encrypted and processed by Stripe.",
    },
  ].filter(Boolean);

  return (
    <motion.section {...reveal} className="mx-auto max-w-7xl px-4 py-20 md:px-8 md:py-28">
      <div className="text-center">
        <Eyebrow>With your watch</Eyebrow>
        <Heading>What's included</Heading>
      </div>
      <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((item) => (
          <div key={item.title} className="rounded-2xl bg-white p-7 ring-1 ring-black/5">
            <span className="text-[#C40D2E]">
              <Icon d={item.icon} />
            </span>
            <p className="mt-5 text-base font-medium text-gray-900">{item.title}</p>
            <p className="mt-2 text-sm leading-relaxed text-gray-500">{item.text}</p>
          </div>
        ))}
      </div>
    </motion.section>
  );
}

/* ---------------- Ratings ---------------- */

const Star = ({ filled, className = "h-4 w-4" }) => (
  <svg viewBox="0 0 20 20" className={`${className} ${filled ? "text-gray-900" : "text-gray-300"}`} fill="currentColor" aria-hidden="true">
    <path d="M10.868 2.884c-.321-.772-1.415-.772-1.736 0l-1.83 4.401-4.753.381c-.833.067-1.171 1.107-.536 1.651l3.62 3.102-1.106 4.637c-.194.813.691 1.456 1.405 1.02L10 15.591l4.069 2.485c.713.436 1.598-.207 1.404-1.02l-1.106-4.637 3.62-3.102c.635-.544.297-1.584-.536-1.65l-4.752-.382-1.831-4.401z" />
  </svg>
);

export const Stars = ({ value = 0, className }) => (
  <span className="inline-flex gap-0.5" aria-label={`${value} out of 5`}>
    {[1, 2, 3, 4, 5].map((n) => (
      <Star key={n} filled={value >= n - 0.25} className={className} />
    ))}
  </span>
);

/** Loads the ratings of a watch; `reload` refreshes them after a new rating */
export function useWatchRatings(watchId) {
  const [data, setData] = useState(null);
  const [version, setVersion] = useState(0);
  useEffect(() => {
    if (!watchId) return undefined;
    let active = true;
    getWatchRatings(watchId)
      .then((res) => active && setData(res.data))
      .catch(() => active && setData({ average: null, count: 0, distribution: {}, ratings: [], can_rate: false }));
    return () => {
      active = false;
    };
  }, [watchId, version]);
  return { data, reload: () => setVersion((v) => v + 1) };
}

/** Small line under the price: "★★★★★ 4.8 · 12 ratings" */
export function RatingSummary({ data }) {
  if (!data?.count) return null;
  return (
    <a href="#reviews" className="mt-3 inline-flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900">
      <Stars value={data.average} />
      <span className="font-medium text-gray-900">{data.average}</span>
      <span>· {data.count} {data.count === 1 ? "rating" : "ratings"}</span>
    </a>
  );
}

function RateForm({ watchId, mine, onSaved }) {
  const [rating, setRating] = useState(mine?.rating || 0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState(mine?.comment || "");
  const [saving, setSaving] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!rating) return;
    setSaving(true);
    try {
      await rateWatch(watchId, { rating, comment });
      showToast({ icon: "★", title: "Thank you for your rating", message: "It now shows on this watch." });
      onSaved();
    } catch (err) {
      showToast({ icon: "⚠️", title: "Rating not saved", message: err?.response?.data?.message || "Please try again." });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="rounded-2xl bg-white p-6 ring-1 ring-black/5 md:p-8">
      <p className="text-sm font-medium text-gray-900">{mine ? "Update your rating" : "You bought this watch — rate it"}</p>
      <div className="mt-4 flex gap-1" onMouseLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => setRating(n)}
            onMouseEnter={() => setHover(n)}
            aria-label={`${n} star${n > 1 ? "s" : ""}`}
            className="cursor-pointer p-0.5"
          >
            <Star filled={(hover || rating) >= n} className="h-8 w-8 transition-colors" />
          </button>
        ))}
      </div>
      <textarea
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        maxLength={1000}
        rows={3}
        placeholder="Tell others about your watch (optional)"
        className="mt-4 w-full resize-none rounded-lg border border-gray-200 px-4 py-3 text-sm outline-none focus:border-gray-900"
      />
      <button
        type="submit"
        disabled={!rating || saving}
        className="mt-4 inline-flex h-11 cursor-pointer items-center rounded-full bg-gray-900 px-6 text-xs font-semibold uppercase tracking-[0.18em] text-white transition-colors hover:bg-black disabled:cursor-not-allowed disabled:opacity-40"
      >
        {saving ? "Saving…" : mine ? "Update rating" : "Submit rating"}
      </button>
    </form>
  );
}

export function RatingsSection({ watchId, data, reload }) {
  const user = useSelector((state) => state.user.user);
  if (!data) return null;
  const { average, count, distribution = {}, ratings = [], can_rate, my_rating } = data;

  return (
    <section id="reviews" className="scroll-mt-20 bg-white py-20 md:py-28">
      <div className="mx-auto max-w-7xl px-4 md:px-8">
        <motion.div {...reveal}>
          <Eyebrow>Verified owners</Eyebrow>
          <Heading>Ratings &amp; reviews</Heading>
        </motion.div>

        <div className="mt-12 grid gap-12 md:grid-cols-[320px_1fr] md:gap-20">
          {/* Summary */}
          <motion.div {...reveal}>
            {count > 0 ? (
              <>
                <p className="text-6xl font-light tracking-tight text-gray-900">{average}</p>
                <div className="mt-3"><Stars value={average} className="h-5 w-5" /></div>
                <p className="mt-2 text-sm text-gray-500">
                  From {count} verified {count === 1 ? "buyer" : "buyers"}
                </p>
                <div className="mt-8 space-y-2">
                  {[5, 4, 3, 2, 1].map((n) => {
                    const c = Number(distribution[n] || 0);
                    return (
                      <div key={n} className="flex items-center gap-3 text-xs text-gray-500">
                        <span className="w-3">{n}</span>
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-gray-100">
                          <div className="h-full rounded-full bg-gray-900" style={{ width: `${count ? (c / count) * 100 : 0}%` }} />
                        </div>
                        <span className="w-6 text-right">{c}</span>
                      </div>
                    );
                  })}
                </div>
              </>
            ) : (
              <p className="text-base text-gray-500">No ratings yet.</p>
            )}
            {!can_rate && (
              <p className="mt-8 text-xs leading-relaxed text-gray-400">
                Only customers who bought this watch on SEGMA can rate it.
                {!user && " If you bought it, log in to leave your rating."}
              </p>
            )}
          </motion.div>

          {/* Form + list */}
          <div className="space-y-6">
            {can_rate && <RateForm key={my_rating?.rating ?? "new"} watchId={watchId} mine={my_rating} onSaved={reload} />}
            {ratings.length > 0 && (
              <ul className="divide-y divide-gray-100">
                {ratings.map((r) => (
                  <li key={r.id} className="py-6 first:pt-0">
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <span className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full bg-gray-100 text-sm font-medium text-gray-600">
                          {r.author_img ? <img src={r.author_img} alt="" className="h-full w-full object-cover" /> : r.author?.[0]}
                        </span>
                        <div>
                          <p className="text-sm font-medium text-gray-900">
                            {r.author} {r.is_mine && <span className="font-normal text-gray-400">(you)</span>}
                          </p>
                          <p className="text-[11px] uppercase tracking-[0.15em] text-[#C40D2E]">Verified buyer</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <Stars value={r.rating} />
                        {r.date && (
                          <p className="mt-1 text-xs text-gray-400">
                            {new Date(r.date).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}
                          </p>
                        )}
                      </div>
                    </div>
                    {r.comment && <p className="mt-4 text-sm leading-relaxed text-gray-700">{r.comment}</p>}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------------- Watch rows (you may also like / recently viewed) ---------------- */

export function WatchRow({ eyebrow, title, items }) {
  const navigate = useNavigate();
  if (!items?.length) return null;
  return (
    <motion.section {...reveal} className="mx-auto max-w-7xl px-4 py-20 md:px-8 md:py-24">
      <Eyebrow>{eyebrow}</Eyebrow>
      <Heading>{title}</Heading>
      <div className="mt-10 grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-6">
        {items.slice(0, 4).map((w) => (
          <button
            key={w.id}
            type="button"
            onClick={(e) => {
              const img = e.currentTarget.querySelector("img");
              const rect = img?.getBoundingClientRect();
              navigate(`/details/${w.id}`, {
                state: rect
                  ? { rect: { top: rect.top, left: rect.left, width: rect.width, height: rect.height }, src: w.main_img, name: w.title, price: w.price }
                  : undefined,
              });
            }}
            className="group cursor-pointer text-left"
          >
            <div className="flex aspect-square items-center justify-center overflow-hidden rounded-2xl bg-[#f2f2f2]">
              <img src={w.main_img} alt={w.title} loading="lazy" className="max-h-[85%] max-w-[85%] object-contain transition-transform duration-500 group-hover:scale-105" />
            </div>
            {w.brand && <p className="mt-4 text-[10px] uppercase tracking-[0.25em] text-gray-400">{w.brand}</p>}
            <p className="mt-1 truncate text-sm font-medium text-gray-900 group-hover:text-[#C40D2E]">{w.title}</p>
            <p className="mt-1 text-sm text-gray-600">{formatCurrency(Number(w.price))}</p>
          </button>
        ))}
      </div>
    </motion.section>
  );
}

/* ---------------- Sticky add-to-cart bar ---------------- */

export function StickyCartBar({ watch, visible, onAdd }) {
  return (
    <motion.div
      initial={false}
      animate={{ y: visible ? 0 : 120, opacity: visible ? 1 : 0 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className="fixed inset-x-0 bottom-0 z-40 border-t border-black/5 bg-white/95 backdrop-blur"
      style={{ pointerEvents: visible ? "auto" : "none" }}
      aria-hidden={!visible}
    >
      {/* Right padding keeps clear of the floating chat button */}
      <div className="mx-auto flex max-w-7xl items-center gap-4 py-3 pl-4 pr-16 md:pl-8 md:pr-28">
        <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-lg bg-[#f2f2f2]">
          {watch?.main_img && <img src={watch.main_img} alt="" className="max-h-[85%] max-w-[85%] object-contain" />}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-gray-900">{watch?.title}</p>
          <p className="text-sm text-[#C40D2E]">{formatCurrency(Number(watch?.price || 0))}</p>
        </div>
        <button
          type="button"
          onClick={onAdd}
          tabIndex={visible ? 0 : -1}
          className="inline-flex h-11 flex-shrink-0 cursor-pointer items-center rounded-full bg-[#C40D2E] px-5 text-xs font-semibold uppercase tracking-[0.15em] text-white transition-colors hover:bg-[#a50b27] md:px-8"
        >
          Add to cart
        </button>
      </div>
    </motion.div>
  );
}
