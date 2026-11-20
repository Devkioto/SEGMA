import React, { useState } from "react";
import { PaymentElement, useStripe, useElements } from "@stripe/react-stripe-js";
import { Elements } from "@stripe/react-stripe-js";
import { loadStripe } from "@stripe/stripe-js";
import { motion, AnimatePresence } from "framer-motion";
import ProfileLayout from "./ProfileLayout";
import { createProIntent, confirmProMembership } from "../../services/proApi";
import { useDispatch, useSelector } from "react-redux";
import { setUser } from "../../features/user/userSlice";
import { addNotification } from "../../features/notifications/notificationSlice";

const stripePromise = import.meta.env.VITE_STRIPE_PUBLIC_KEY
  ? loadStripe(import.meta.env.VITE_STRIPE_PUBLIC_KEY)
  : null;

const PRO_BENEFITS = [
  { icon: "⭐", text: "Gold PRO badge across the entire platform" },
  { icon: "🔔", text: "Real-time notifications for bids, auctions & orders" },
  { icon: "🚀", text: "Priority access to exclusive auction listings" },
  { icon: "🤝", text: "Dedicated customer support" },
  { icon: "🌟", text: "Early access to new features" },
];

// Inner form — rendered inside <Elements>
function ProPaymentForm({ plan, clientSecret, amount, onSuccess, onCancel }) {
  const stripe = useStripe();
  const elements = useElements();
  const dispatch = useDispatch();
  const user = useSelector((s) => s.user.user);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!stripe || !elements) return;
    setLoading(true);
    setError("");

    try {
      const { error: stripeError, paymentIntent } = await stripe.confirmPayment({
        elements,
        confirmParams: {
          payment_method_data: {
            billing_details: { email: user?.email ?? "" },
          },
        },
        redirect: "if_required",
      });

      if (stripeError) throw new Error(stripeError.message);
      if (paymentIntent?.status !== "succeeded") {
        throw new Error("Payment did not complete. Please try again.");
      }

      // Tell backend to activate pro
      const res = await confirmProMembership(paymentIntent.id);
      dispatch(setUser(res.data.user));
      dispatch(
        addNotification({
          id: Date.now(),
          type: "pro_activated",
          title: "⭐ Welcome to SEGMA Pro!",
          message: "Your Pro membership is now active.",
          read_at: null,
          created_at: new Date().toISOString(),
          data: { plan },
        })
      );
      onSuccess();
    } catch (err) {
      setError(err.message || "Payment failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <PaymentElement />
      {error && <p className="text-sm text-red-600">{error}</p>}
      <div className="flex gap-3 pt-2">
        <button
          type="submit"
          disabled={loading || !stripe}
          className="flex-1 py-3 bg-[#C40D2E] text-white font-semibold rounded-lg hover:bg-[#a00a26] disabled:opacity-50 transition-colors"
        >
          {loading ? "Processing…" : "Activate Pro"}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-3 border border-gray-300 text-gray-600 font-semibold rounded-lg hover:bg-gray-50 transition-colors"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}

export default function ProfileServices() {
  const user = useSelector((s) => s.user.user);
  const [selectedPlan, setSelectedPlan] = useState("yearly");
  const [step, setStep] = useState("select"); // select | pay | done
  const [clientSecret, setClientSecret] = useState(null);
  const [planLabel, setPlanLabel] = useState("");
  const [loadingIntent, setLoadingIntent] = useState(false);
  const [intentError, setIntentError] = useState("");

  const handleSubscribe = async () => {
    setLoadingIntent(true);
    setIntentError("");
    try {
      const res = await createProIntent(selectedPlan);
      setClientSecret(res.data.client_secret);
      setPlanLabel(res.data.label);
      setStep("pay");
    } catch (err) {
      setIntentError(
        err.response?.data?.message || "Could not start payment. Try again."
      );
    } finally {
      setLoadingIntent(false);
    }
  };

  if (user?.is_pro) {
    return (
      <ProfileLayout>
        <div className="max-w-2xl mx-auto px-6 py-16 text-center">
          <div className="text-6xl mb-6">⭐</div>
          <h1 className="text-3xl font-bold text-gray-800 mb-3">
            You're a SEGMA Pro Member!
          </h1>
          <p className="text-gray-500 mb-8">
            Enjoy all Pro benefits across the platform.
          </p>
          <ul className="text-left space-y-3 max-w-sm mx-auto">
            {PRO_BENEFITS.map((b, i) => (
              <li key={i} className="flex items-center gap-3 text-gray-700">
                <span className="text-xl">{b.icon}</span>
                <span className="text-sm">{b.text}</span>
              </li>
            ))}
          </ul>
        </div>
      </ProfileLayout>
    );
  }

  return (
    <ProfileLayout>
      <div className="max-w-2xl mx-auto px-6 py-12">
        {/* Header */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gradient-to-br from-yellow-400 to-yellow-600 mb-4 shadow-lg">
            <span className="text-3xl">⭐</span>
          </div>
          <h1 className="text-3xl font-bold text-gray-800 mb-2">
            Upgrade to SEGMA Pro
          </h1>
          <p className="text-gray-500 text-sm">
            Unlock the full SEGMA experience with exclusive perks.
          </p>
        </div>

        {/* Benefits */}
        <ul className="space-y-3 mb-10">
          {PRO_BENEFITS.map((b, i) => (
            <motion.li
              key={i}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.08 }}
              className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg"
            >
              <span className="text-xl">{b.icon}</span>
              <span className="text-sm text-gray-700">{b.text}</span>
            </motion.li>
          ))}
        </ul>

        <AnimatePresence mode="wait">
          {step === "select" && (
            <motion.div
              key="select"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
            >
              {/* Plan selector */}
              <div className="grid grid-cols-2 gap-4 mb-6">
                {[
                  { key: "monthly", label: "Monthly", price: "$19.99", sub: "per month" },
                  { key: "yearly", label: "Yearly", price: "$199.00", sub: "per year · save 17%" },
                ].map((plan) => (
                  <button
                    key={plan.key}
                    onClick={() => setSelectedPlan(plan.key)}
                    className={`p-4 border-2 rounded-xl text-left transition-all ${
                      selectedPlan === plan.key
                        ? "border-[#C40D2E] bg-red-50"
                        : "border-gray-200 bg-white hover:border-gray-300"
                    }`}
                  >
                    <div className="text-sm font-semibold text-gray-800 mb-1">
                      {plan.label}
                    </div>
                    <div className="text-2xl font-bold text-[#C40D2E]">
                      {plan.price}
                    </div>
                    <div className="text-xs text-gray-500 mt-0.5">{plan.sub}</div>
                    {plan.key === "yearly" && (
                      <span className="inline-block mt-2 text-[10px] font-bold bg-[#C40D2E] text-white px-2 py-0.5 rounded-full">
                        BEST VALUE
                      </span>
                    )}
                  </button>
                ))}
              </div>

              {intentError && (
                <p className="text-sm text-red-600 mb-3">{intentError}</p>
              )}

              <button
                onClick={handleSubscribe}
                disabled={loadingIntent}
                className="w-full py-4 bg-[#C40D2E] text-white font-semibold rounded-xl hover:bg-[#a00a26] disabled:opacity-50 transition-colors shadow-sm"
              >
                {loadingIntent
                  ? "Preparing payment…"
                  : `Continue with ${selectedPlan === "yearly" ? "Yearly" : "Monthly"} Plan`}
              </button>
            </motion.div>
          )}

          {step === "pay" && clientSecret && stripePromise && (
            <motion.div
              key="pay"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
            >
              <div className="mb-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg text-sm text-yellow-800">
                You're subscribing to the <strong>{planLabel}</strong> Pro plan.
              </div>
              <Elements
                stripe={stripePromise}
                options={{ clientSecret, appearance: { theme: "stripe" } }}
              >
                <ProPaymentForm
                  plan={selectedPlan}
                  clientSecret={clientSecret}
                  onSuccess={() => setStep("done")}
                  onCancel={() => setStep("select")}
                />
              </Elements>
            </motion.div>
          )}

          {step === "done" && (
            <motion.div
              key="done"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-center py-8"
            >
              <div className="text-5xl mb-4">🎉</div>
              <h2 className="text-2xl font-bold text-gray-800 mb-2">
                Welcome to Pro!
              </h2>
              <p className="text-gray-500 text-sm">
                Your membership is now active. Refresh to see your Pro badge.
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </ProfileLayout>
  );
}
