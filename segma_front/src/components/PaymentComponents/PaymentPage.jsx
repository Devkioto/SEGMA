import { CardElement, useStripe, useElements } from "@stripe/react-stripe-js";
import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { createPaymentIntent, confirmPayment } from "../../services/PaymentApi";
import BackButton from "../BackButton";
export default function PaymentPage() {
  const stripe = useStripe();
  const elements = useElements();
  const navigate = useNavigate();
  const { state } = useLocation();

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
      // 1. Create Payment Intent on backend
      const intent = await createPaymentIntent({
        amount: Math.round(state.amount * 100), // in cents
        currency: state.currency,
        email,
      });

      // 2. Confirm payment with Stripe.js
      const { error: stripeError, paymentIntent } = await stripe.confirmCardPayment(
        intent.data.client_secret,
        {
          payment_method: {
            card: elements.getElement(CardElement),
            billing_details: {
              email,
              name: billingName,
              address: {
                line1: billingAddress, // simplification; for full address use object
              },
            },
          },
        }
      );

      if (stripeError) throw stripeError;

      // 3. Confirm payment on backend and save to DB
      await confirmPayment({
        payment_id: paymentIntent.id,
        amount: paymentIntent.amount,      // already in cents
        currency: paymentIntent.currency,
        email: paymentIntent.receipt_email || email,
        status: paymentIntent.status,
        billing_name: billingName,
        billing_address: billingAddress,
      });

      setSuccess(true);
      setTimeout(() => navigate("/order-confirmation"), 2000);
    } catch (err) {
      setError(err.message || "Payment failed");
    } finally {
      setLoading(false);
    }
  };

  if (success) return <div className="p-4 text-green-600">Payment Successful!</div>;

  return (
    <>
    <BackButton className="absolute top-2 left-2" />

    <div className="fixed top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 max-w-md mx-auto p-4  bg-[#f5f5f5] shadow-md">
      <h1 className="text-2xl font-bold mb-4">Complete Payment</h1>
      <p className="text-lg mb-6">
        Total: {state.currency} {state.amount.toFixed(2)}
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

        <div className="p-3 border rounded">
          <CardElement options={{ hidePostalCode: true }} />
        </div>

        {error && <p className="text-red-500">{error}</p>}

        <button
          type="submit"
          disabled={!stripe || loading}
          className="w-full bg-[#C40D2E] text-white p-2 rounded disabled:opacity-50"
        >
          {loading ? "Processing..." : "Pay Now"}
        </button>
      </form>
    </div></>
  );
}
