import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import ProfileLayout from "./ProfileLayout";
import Loading from "../Loading";
import { useDashboard } from "../../hooks/useDashboard";
import { useCart } from "../../hooks/useCart";
import { formatCurrency } from "../../utils/cartUtils";
import { showToast } from "../../utils/toast";

/* My favourites: the watches the user saved, with quick actions. */

const EASE = [0.22, 1, 0.36, 1];

const HeartIcon = ({ filled = true, className = "h-4 w-4" }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      d="M12 20.5s-7.5-4.6-9.3-9.4C1.5 7.8 3.6 4.5 7 4.5c2 0 3.6 1.1 5 2.9 1.4-1.8 3-2.9 5-2.9 3.4 0 5.5 3.3 4.3 6.6-1.8 4.8-9.3 9.4-9.3 9.4Z"
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
  </svg>
);

function FavoriteCard({ watch, index, onRemove, onAddToCart, inCart }) {
  const price = Number(watch.price) || 0;
  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.25 } }}
      transition={{ duration: 0.5, delay: Math.min(index, 8) * 0.05, ease: EASE }}
      className="group flex flex-col overflow-hidden rounded-3xl bg-white ring-1 ring-black/5 transition-shadow hover:shadow-[0_24px_60px_-30px_rgba(0,0,0,0.35)]"
    >
      <div className="relative">
        <Link to={`/details/${watch.id}`} className="block aspect-square bg-[#f5f5f5] p-8">
          {watch.main_img && (
            <img
              src={watch.main_img}
              alt={watch.title}
              loading="lazy"
              className="h-full w-full object-contain transition-transform duration-700 ease-out group-hover:scale-105"
            />
          )}
        </Link>
        <button
          type="button"
          onClick={() => onRemove(watch)}
          aria-label="Remove from favourites"
          title="Remove from favourites"
          className="absolute right-4 top-4 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-white text-[#C40D2E] shadow-sm ring-1 ring-black/5 transition hover:scale-110"
        >
          <HeartIcon />
        </button>
      </div>

      <div className="flex flex-1 flex-col p-5">
        {watch.brand && (
          <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-[#C40D2E]">{watch.brand}</p>
        )}
        <Link to={`/details/${watch.id}`} className="mt-1.5 line-clamp-2 text-lg font-light leading-snug text-neutral-900 hover:underline">
          {watch.title}
        </Link>
        <p className="mt-3 text-base text-neutral-900">{price ? formatCurrency(price) : "Price on request"}</p>

        <div className="mt-auto flex gap-2 pt-5">
          <button
            type="button"
            onClick={() => onAddToCart(watch)}
            disabled={inCart}
            className="flex-1 cursor-pointer rounded-full bg-neutral-900 px-4 py-2.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-white transition hover:bg-black disabled:cursor-default disabled:bg-neutral-100 disabled:text-neutral-500"
          >
            {inCart ? "In your cart" : "Add to cart"}
          </button>
          <Link
            to={`/details/${watch.id}`}
            className="rounded-full border border-neutral-200 px-4 py-2.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-neutral-700 transition hover:border-neutral-900 hover:text-neutral-900"
          >
            View
          </Link>
        </div>
      </div>
    </motion.article>
  );
}

function EmptyState() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: EASE }}
      className="flex flex-col items-center rounded-3xl bg-white px-6 py-20 text-center ring-1 ring-black/5"
    >
      <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[#C40D2E]/5 text-[#C40D2E]">
        <HeartIcon filled={false} className="h-7 w-7" />
      </span>
      <h2 className="mt-6 text-2xl font-light tracking-tight text-neutral-900">No favourites yet</h2>
      <p className="mt-2 max-w-sm text-sm text-neutral-500">
        Tap the heart on any watch to keep it here, so you can come back to it later.
      </p>
      <Link
        to="/catalogue"
        className="mt-8 rounded-full bg-[#C40D2E] px-8 py-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-white transition hover:bg-[#a50b27]"
      >
        Explore the catalogue
      </Link>
    </motion.div>
  );
}

function ProfileFavorites() {
  const { myFavorite, loading, error, removeItem } = useDashboard();
  const { items: cartItems, addItem } = useCart();
  const favorites = Array.isArray(myFavorite) ? myFavorite : [];
  const total = favorites.reduce((sum, w) => sum + (Number(w.price) || 0), 0);

  const remove = (watch) => {
    removeItem(watch.id);
    showToast({ icon: "🤍", title: "Removed from favourites", message: watch.title });
  };

  const addToCart = (watch) => {
    addItem(watch);
    showToast({ icon: "🛒", title: "Added to your cart", message: watch.title });
  };

  return (
    <ProfileLayout>
      <div className="min-h-full bg-[#f5f5f5] px-4 py-6 md:px-10 md:py-10">
        <div className="mx-auto max-w-6xl">
          <motion.header
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: EASE }}
            className="mb-8 flex flex-wrap items-end justify-between gap-4"
          >
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-[#C40D2E]">Saved for later</p>
              <h1 className="mt-2 text-3xl font-light tracking-tight text-neutral-900 md:text-4xl">My favourites</h1>
            </div>
            {favorites.length > 0 && (
              <p className="text-sm text-neutral-500">
                {favorites.length} {favorites.length === 1 ? "watch" : "watches"}
                {total > 0 && <> · <span className="text-neutral-900">{formatCurrency(total)}</span></>}
              </p>
            )}
          </motion.header>

          {loading ? (
            <Loading />
          ) : error ? (
            <div className="rounded-3xl bg-white px-6 py-16 text-center ring-1 ring-black/5">
              <p className="font-medium text-neutral-700">Could not load your favourites.</p>
              <p className="mt-1 text-sm text-neutral-400">Please try again later.</p>
            </div>
          ) : favorites.length === 0 ? (
            <EmptyState />
          ) : (
            <motion.div layout className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
              <AnimatePresence mode="popLayout">
                {favorites.map((watch, i) => (
                  <FavoriteCard
                    key={watch.id}
                    watch={watch}
                    index={i}
                    onRemove={remove}
                    onAddToCart={addToCart}
                    inCart={(cartItems || []).some((c) => c.id === watch.id)}
                  />
                ))}
              </AnimatePresence>
            </motion.div>
          )}
        </div>
      </div>
    </ProfileLayout>
  );
}

export default ProfileFavorites;
