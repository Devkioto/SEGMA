import { PaymentElement, useStripe, useElements } from "@stripe/react-stripe-js";
import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { createPaymentIntent, confirmPayment } from "../../services/PaymentApi";
import { useCart } from "../../hooks/useCart";
import BackButton from "../BackButton";
import StripeProvider from "./StripeProvider";

// The card form needs the amount when Stripe starts, so Elements is created here, not around the route.
export default function PaymentPage() {
  const { state } = useLocation();
  const amount = Number(state?.amount);
  const currency = String(state?.currency || "USD").toLowerCase();
  const amountInCents = Math.round(amount * 100);

  if (!Number.isFinite(amount) || amountInCents < 1) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
        <h1 className="text-2xl font-bold">Nothing to pay yet</h1>
        <p className="text-gray-600">Open your cart and click "Proceed to payment".</p>
        <Link to="/cart" className="bg-[#C40D2E] px-6 py-2 text-white">Go to cart</Link>
      </div>
    );
  }

  return (
    <StripeProvider options={{ mode: "payment", amount: amountInCents, currency, paymentMethodTypes: ["card"] }}>
      <PaymentForm amount={amount} amountInCents={amountInCents} currency={currency} />
    </StripeProvider>
  );
}

function PaymentForm({ amount, amountInCents, currency }) {
  const stripe = useStripe();
  const elements = useElements();
  const { clearAll } = useCart();

  const [email, setEmail] = useState("");
  const [billingName, setBillingName] = useState("");
  const [billingAddress, setBillingAddress] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!stripe || !elements) return;

    setLoading(true);
    setError("");

    try {
      // Checks the card fields before anything is charged
      const { error: submitError } = await elements.submit();
      if (submitError) throw submitError;

      const intent = await createPaymentIntent({ amount: amountInCents, currency, email });

      const { error: stripeError, paymentIntent } = await stripe.confirmPayment({
        elements,
        clientSecret: intent.data.client_secret,
        confirmParams: {
          payment_method_data: {
            billing_details: {
              email,
              name: billingName,
              address: { line1: billingAddress },
            },
          },
        },
        redirect: "if_required",
      });

      if (stripeError) throw stripeError;

      await confirmPayment({
        payment_id: paymentIntent.id,
        billing_name: billingName,
        billing_address: billingAddress,
      });

      clearAll();
      setSuccess(true);
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Payment failed");
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-green-100 text-2xl text-green-700">✓</div>
        <h1 className="text-2xl font-bold">Payment successful</h1>
        <p className="text-gray-600">Thank you. A receipt has been sent to {email}.</p>
        <div className="flex gap-3">
          <Link to="/catalogue" className="bg-[#C40D2E] px-6 py-2 text-white">Continue shopping</Link>
          <Link to="/" className="border border-gray-300 px-6 py-2 text-gray-800">Home</Link>
        </div>
      </div>
    );
  }

  return (
    <>
      <BackButton />

      <div className="fixed top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-[92%] max-w-md mx-auto p-4 bg-[#f5f5f5] shadow-md max-h-[92vh] overflow-y-auto">
        <h1 className="text-2xl font-bold mb-4">Complete Payment</h1>
        <p className="text-lg mb-6">
          Total: {currency.toUpperCase()} {amount.toFixed(2)}
        </p>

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
            placeholder="Billing Name"
            value={billingName}
            onChange={(e) => setBillingName(e.target.value)}
            className="w-full p-2 border rounded"
            required
          />

          <input
            type="text"
            placeholder="Billing Address"
            value={billingAddress}
            onChange={(e) => setBillingAddress(e.target.value)}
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
            {loading ? "Processing..." : "Pay Now"}
          </button>
        </form>
      </div>
    </>
  );
}
