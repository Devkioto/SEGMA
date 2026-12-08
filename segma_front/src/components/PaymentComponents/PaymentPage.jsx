import { PaymentElement, useStripe, useElements } from "@stripe/react-stripe-js";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { checkout, checkoutQuote } from "../../services/OrderApi";
import { confirmPayment } from "../../services/PaymentApi";
import { useCart } from "../../hooks/useCart";
import { formatCurrency } from "../../utils/cartUtils";
import BackButton from "../BackButton";
import Loading from "../Loading";
import StripeProvider from "./StripeProvider";

const errorText = (err) => {
  const data = err?.response?.data;
  const firstFieldError = data?.errors && Object.values(data.errors).flat()[0];
  return firstFieldError || data?.message || err?.message || "Something went wrong";
};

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
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
        <h1 className="text-2xl font-bold">Your cart is empty</h1>
        <p className="text-gray-600">Add a watch to your cart, then click "Proceed to payment".</p>
        <Link to="/catalogue" className="bg-[#C40D2E] px-6 py-2 text-white">Browse watches</Link>
      </div>
    );
  }

  if (quoteError) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
        <h1 className="text-2xl font-bold">We can't take this payment yet</h1>
        <p className="max-w-md text-gray-600">{quoteError}</p>
        <Link to="/cart" className="bg-[#C40D2E] px-6 py-2 text-white">Back to cart</Link>
      </div>
    );
  }

  if (!quote) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loading />
      </div>
    );
  }

  return (
    <StripeProvider options={{ mode: "payment", amount: quote.amount, currency: quote.currency, paymentMethodTypes: ["card"] }}>
      <PaymentForm quote={quote} cartLines={cartLines} items={items} />
    </StripeProvider>
  );
}

function PaymentForm({ quote, cartLines, items }) {
  const stripe = useStripe();
  const elements = useElements();
  const { clearAll } = useCart();

  const [email, setEmail] = useState("");
  const [billingName, setBillingName] = useState("");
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
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-green-100 text-2xl text-green-700">✓</div>
        <h1 className="text-2xl font-bold">Payment successful</h1>
        <p className="text-gray-600">
          Thank you. Order #{paidOrderId} is confirmed and a receipt has been sent to {email}.
        </p>
        <div className="flex gap-3">
          <Link to="/orders" className="bg-[#C40D2E] px-6 py-2 text-white">View my orders</Link>
          <Link to="/catalogue" className="border border-gray-300 px-6 py-2 text-gray-800">Continue shopping</Link>
        </div>
      </div>
    );
  }

  return (
    <>
      <BackButton />

      <div className="fixed top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-[92%] max-w-md mx-auto p-4 bg-[#f5f5f5] shadow-md max-h-[92vh] overflow-y-auto">
        <h1 className="text-2xl font-bold mb-4">Complete Payment</h1>

        <ul className="mb-3 space-y-1 text-sm text-gray-700">
          {items.map((item) => (
            <li key={item.id} className="flex justify-between gap-3">
              <span className="truncate">
                {item.quantity > 1 ? `${item.quantity} × ` : ""}
                {item.title}
              </span>
            </li>
          ))}
        </ul>
        <div className="mb-6 space-y-1 border-t border-gray-300 pt-3 text-sm">
          <p className="flex justify-between"><span>Subtotal</span><span>{formatCurrency(quote.subtotal)}</span></p>
          <p className="flex justify-between"><span>VAT (20%)</span><span>{formatCurrency(quote.vat)}</span></p>
          <p className="flex justify-between text-lg font-semibold"><span>Total</span><span>{formatCurrency(quote.total)}</span></p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full p-2 border rounded"
            required
          />

          <input
            type="text"
            placeholder="Full name"
            value={billingName}
            onChange={(e) => setBillingName(e.target.value)}
            className="w-full p-2 border rounded"
            required
          />

          <input
            type="text"
            placeholder="Shipping address"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className="w-full p-2 border rounded"
            required
          />

          <PaymentElement />

          {error && <p className="text-red-500">{error}</p>}

          <button
            type="submit"
            disabled={!stripe || loading}
            className="w-full bg-[#C40D2E] text-white p-2 rounded disabled:opacity-50"
          >
            {loading ? "Processing..." : `Pay ${formatCurrency(quote.total)}`}
          </button>
        </form>
      </div>
    </>
  );
}
