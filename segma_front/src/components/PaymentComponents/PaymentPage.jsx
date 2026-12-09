import { PaymentElement, useStripe, useElements } from "@stripe/react-stripe-js";
import { useEffect, useMemo, useState } from "react";
import { useSelector } from "react-redux";
import { Link, useNavigate } from "react-router-dom";
import { checkout, checkoutQuote } from "../../services/OrderApi";
import { confirmPayment } from "../../services/PaymentApi";
import { useCart } from "../../hooks/useCart";
import { formatCurrency } from "../../utils/cartUtils";
import Loading from "../Loading";
import StripeProvider from "./StripeProvider";

const errorText = (err) => {
  const data = err?.response?.data;
  const firstFieldError = data?.errors && Object.values(data.errors).flat()[0];
  return firstFieldError || data?.message || err?.message || "Something went wrong";
};

// Stripe's card form lives in an iframe: these settings make it match the page
const stripeAppearance = {
  theme: "stripe",
  variables: {
    colorPrimary: "#111111",
    colorText: "#111111",
    colorTextSecondary: "#6b7280",
    colorDanger: "#C40D2E",
    colorBackground: "#ffffff",
    fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
    fontSizeBase: "15px",
    borderRadius: "6px",
    spacingUnit: "4px",
  },
  rules: {
    ".Input": { border: "1px solid #e5e7eb", boxShadow: "none", padding: "13px 14px" },
    ".Input:focus": { border: "1px solid #111111", boxShadow: "none" },
    ".Label": {
      fontSize: "11px",
      fontWeight: "500",
      textTransform: "uppercase",
      letterSpacing: "0.12em",
      color: "#6b7280",
      marginBottom: "8px",
    },
  },
};

/* ---------- small building blocks ---------- */

const LockIcon = ({ className = "h-4 w-4" }) => (
  <svg viewBox="0 0 20 20" fill="currentColor" className={className} aria-hidden="true">
    <path
      fillRule="evenodd"
      d="M10 1a4.5 4.5 0 00-4.5 4.5V9H5a2 2 0 00-2 2v6a2 2 0 002 2h10a2 2 0 002-2v-6a2 2 0 00-2-2h-.5V5.5A4.5 4.5 0 0010 1zm3 8V5.5a3 3 0 10-6 0V9h6z"
      clipRule="evenodd"
    />
  </svg>
);

const TopBar = ({ backTo = "/mycart", backLabel = "Back to cart" }) => {
  const navigate = useNavigate();
  return (
    <div className="border-b border-black/5 bg-white">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 md:px-8">
        <button
          type="button"
          onClick={() => navigate(backTo)}
          className="inline-flex cursor-pointer items-center gap-2 text-sm text-gray-600 transition-colors hover:text-black"
        >
          <svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4" aria-hidden="true">
            <path
              fillRule="evenodd"
              d="M9.707 16.707a1 1 0 01-1.414 0l-6-6a1 1 0 010-1.414l6-6a1 1 0 011.414 1.414L5.414 9H17a1 1 0 110 2H5.414l4.293 4.293a1 1 0 010 1.414z"
              clipRule="evenodd"
            />
          </svg>
          {backLabel}
        </button>
        <Link to="/" className="text-sm font-light uppercase tracking-[0.45em] text-black">
          Segma
        </Link>
        <span className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.15em] text-gray-500">
          <LockIcon className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Secure checkout</span>
        </span>
      </div>
    </div>
  );
};

const Section = ({ step, title, children }) => (
  <section className="rounded-xl bg-white p-6 ring-1 ring-black/5 md:p-8">
    <div className="mb-6 flex items-center gap-3">
      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-black text-xs font-medium text-white">
        {step}
      </span>
      <h2 className="text-sm font-medium uppercase tracking-[0.18em] text-gray-900">{title}</h2>
    </div>
    <div className="space-y-5">{children}</div>
  </section>
);

const Field = ({ label, ...props }) => (
  <label className="block">
    <span className="mb-2 block text-[11px] font-medium uppercase tracking-[0.12em] text-gray-500">
      {label}
    </span>
    <input
      {...props}
      className="h-12 w-full rounded-md border border-gray-200 bg-white px-3.5 text-[15px] text-gray-900 outline-none transition-colors placeholder:text-gray-400 focus:border-black"
    />
  </label>
);

/** Full-page message (empty cart, error, success) */
const Notice = ({ icon, title, children, actions }) => (
  <div className="min-h-screen bg-[#f5f5f5]">
    <TopBar />
    <div className="flex min-h-[calc(100vh-3.5rem)] items-center justify-center p-6">
      <div className="w-full max-w-md rounded-xl bg-white p-10 text-center ring-1 ring-black/5">
        {icon}
        <h1 className="text-2xl font-light tracking-tight text-gray-900">{title}</h1>
        <div className="mt-3 text-sm leading-relaxed text-gray-600">{children}</div>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">{actions}</div>
      </div>
    </div>
  </div>
);

const primaryBtn =
  "inline-flex h-12 items-center justify-center rounded-md bg-[#C40D2E] px-6 text-sm font-medium uppercase tracking-[0.12em] text-white transition-colors hover:bg-[#a50b27]";
const secondaryBtn =
  "inline-flex h-12 items-center justify-center rounded-md border border-gray-300 px-6 text-sm font-medium uppercase tracking-[0.12em] text-gray-800 transition-colors hover:border-black";

/* ---------- page ---------- */

// The total always comes from the server (database prices), never from the cart in the browser.
export default function PaymentPage() {
  const { items, loading: cartLoading } = useCart();
  const cartLines = useMemo(
    () =>
      items.map((item) => ({
        watch_id: Number(item.id),
        quantity: Number(item.quantity) || 1,
        strap_id: item.strap_id ?? item.selected_strap?.id ?? null,
      })),
    [items]
  );
  const cartKey = JSON.stringify(cartLines);

  const [quote, setQuote] = useState(null);
  const [quoteError, setQuoteError] = useState("");

  useEffect(() => {
    if (cartLoading || cartLines.length === 0) return undefined;
    let active = true;
    setQuoteError("");
    checkoutQuote(cartLines)
      .then((res) => active && setQuote(res.data))
      .catch((err) => active && setQuoteError(errorText(err)));
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cartKey, cartLoading]);

  if (!cartLoading && cartLines.length === 0 && !quote) {
    return (
      <Notice
        title="Your cart is empty"
        actions={<Link to="/catalogue" className={primaryBtn}>Browse watches</Link>}
      >
        Add a watch to your cart, then choose “Proceed to payment”.
      </Notice>
    );
  }

  if (quoteError) {
    return (
      <Notice
        title="We can't take this payment yet"
        actions={<Link to="/mycart" className={primaryBtn}>Back to cart</Link>}
      >
        {quoteError}
      </Notice>
    );
  }

  if (!quote) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f5f5f5]">
        <Loading />
      </div>
    );
  }

  return (
    <StripeProvider
      options={{
        mode: "payment",
        amount: quote.amount,
        currency: quote.currency,
        paymentMethodTypes: ["card"],
        appearance: stripeAppearance,
      }}
    >
      <PaymentForm quote={quote} cartLines={cartLines} items={items} />
    </StripeProvider>
  );
}

function OrderSummary({ items, quote }) {
  const count = items.reduce((n, i) => n + (Number(i.quantity) || 1), 0);
  return (
    <aside className="rounded-xl bg-white p-6 ring-1 ring-black/5 md:p-8 lg:sticky lg:top-8">
      <div className="mb-6 flex items-baseline justify-between">
        <h2 className="text-sm font-medium uppercase tracking-[0.18em] text-gray-900">Your order</h2>
        <span className="text-xs text-gray-500">
          {count} {count === 1 ? "item" : "items"}
        </span>
      </div>

      <ul className="divide-y divide-gray-100">
        {items.map((item) => {
          const qty = Number(item.quantity) || 1;
          const strap = item.selected_strap;
          return (
            <li key={item.id} className="flex gap-4 py-4 first:pt-0">
              <div className="relative h-20 w-20 flex-shrink-0 overflow-hidden rounded-lg bg-[#f5f5f5]">
                {item.main_img && (
                  <img
                    src={item.main_img}
                    alt={item.title}
                    onError={(e) => {
                      e.currentTarget.style.display = "none";
                    }}
                    className="h-full w-full object-contain p-1.5"
                  />
                )}
                {qty > 1 && (
                  <span className="absolute right-1 top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-black px-1 text-[10px] font-medium text-white">
                    {qty}
                  </span>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-gray-900">{item.title}</p>
                {item.technical_data?.reference && (
                  <p className="mt-0.5 text-xs text-gray-500">Ref. {item.technical_data.reference}</p>
                )}
                {strap && (
                  <p className="mt-0.5 truncate text-xs text-gray-500">
                    Strap: {strap.description || strap.name}
                  </p>
                )}
              </div>
              <p className="text-sm font-medium text-gray-900">
                {formatCurrency((Number(item.price) || 0) * qty)}
              </p>
            </li>
          );
        })}
      </ul>

      <dl className="mt-6 space-y-3 border-t border-gray-100 pt-6 text-sm">
        <div className="flex justify-between text-gray-600">
          <dt>Subtotal</dt>
          <dd>{formatCurrency(quote.subtotal)}</dd>
        </div>
        <div className="flex justify-between text-gray-600">
          <dt>VAT (20%)</dt>
          <dd>{formatCurrency(quote.vat)}</dd>
        </div>
        <div className="flex items-baseline justify-between border-t border-gray-100 pt-4">
          <dt className="text-sm font-medium uppercase tracking-[0.12em] text-gray-900">Total</dt>
          <dd className="text-2xl font-light tracking-tight text-gray-900">{formatCurrency(quote.total)}</dd>
        </div>
      </dl>
    </aside>
  );
}

function PaymentForm({ quote, cartLines, items }) {
  const stripe = useStripe();
  const elements = useElements();
  const { clearAll } = useCart();
  const user = useSelector((state) => state.user.user);

  const [email, setEmail] = useState(user?.email || "");
  const [billingName, setBillingName] = useState(
    [user?.first_name, user?.last_name].filter(Boolean).join(" ")
  );
  const [address, setAddress] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [paidOrderId, setPaidOrderId] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!stripe || !elements) return;

    setLoading(true);
    setError("");

    try {
      // Checks the card fields before anything is created or charged
      const { error: submitError } = await elements.submit();
      if (submitError) throw submitError;

      const { data } = await checkout({
        items: cartLines,
        shipping_address: address,
        billing_name: billingName,
        email,
      });

      const { error: stripeError, paymentIntent } = await stripe.confirmPayment({
        elements,
        clientSecret: data.client_secret,
        confirmParams: {
          payment_method_data: {
            billing_details: { email, name: billingName, address: { line1: address } },
          },
        },
        redirect: "if_required",
      });
      if (stripeError) throw stripeError;

      // If this call fails the Stripe webhook still completes the order
      await confirmPayment({ payment_id: paymentIntent.id, billing_name: billingName, billing_address: address }).catch(() => null);

      clearAll();
      setPaidOrderId(data.order_id);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setLoading(false);
    }
  };

  if (paidOrderId) {
    return (
      <Notice
        icon={
          <div className="mx-auto mb-6 flex h-14 w-14 items-center justify-center rounded-full bg-black text-white">
            <svg viewBox="0 0 20 20" fill="currentColor" className="h-6 w-6" aria-hidden="true">
              <path
                fillRule="evenodd"
                d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z"
                clipRule="evenodd"
              />
            </svg>
          </div>
        }
        title="Thank you for your order"
        actions={
          <>
            <Link to="/orders" className={primaryBtn}>View my orders</Link>
            <Link to="/catalogue" className={secondaryBtn}>Continue shopping</Link>
          </>
        }
      >
        Order <span className="font-medium text-gray-900">#{paidOrderId}</span> is confirmed. A receipt has
        been sent to <span className="font-medium text-gray-900">{email}</span>.
      </Notice>
    );
  }

  return (
    <div className="min-h-screen bg-[#f5f5f5]">
      <TopBar />

      <div className="mx-auto max-w-6xl px-4 py-8 md:px-8 md:py-12">
        <h1 className="mb-8 text-3xl font-light tracking-tight text-gray-900 md:mb-10 md:text-4xl">Checkout</h1>

        <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-10">
          {/* Summary first on mobile, on the right on desktop */}
          <div className="lg:order-2">
            <OrderSummary items={items} quote={quote} />
          </div>

          <form onSubmit={handleSubmit} className="space-y-6 lg:order-1">
            <Section step="1" title="Contact">
              <Field
                label="Email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </Section>

            <Section step="2" title="Delivery">
              <Field
                label="Full name"
                type="text"
                autoComplete="name"
                placeholder="First and last name"
                value={billingName}
                onChange={(e) => setBillingName(e.target.value)}
                required
              />
              <Field
                label="Shipping address"
                type="text"
                autoComplete="street-address"
                placeholder="Street, city, postcode, country"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                required
              />
            </Section>

            <Section step="3" title="Payment">
              <PaymentElement />
            </Section>

            {error && (
              <p role="alert" className="rounded-md border border-[#C40D2E]/20 bg-[#C40D2E]/5 px-4 py-3 text-sm text-[#C40D2E]">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={!stripe || loading}
              className="inline-flex h-14 w-full cursor-pointer items-center justify-center gap-2 rounded-md bg-[#C40D2E] text-sm font-medium uppercase tracking-[0.15em] text-white transition-colors hover:bg-[#a50b27] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                  Processing…
                </>
              ) : (
                <>
                  <LockIcon />
                  Pay {formatCurrency(quote.total)}
                </>
              )}
            </button>

            <p className="flex items-center justify-center gap-1.5 text-center text-xs text-gray-500">
              <LockIcon className="h-3 w-3" />
              Payments are encrypted and processed by Stripe. SEGMA never sees your card number.
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}
