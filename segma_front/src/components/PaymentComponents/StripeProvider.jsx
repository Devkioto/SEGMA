import { loadStripe } from "@stripe/stripe-js";
import { Elements } from "@stripe/react-stripe-js";

const publishableKey = import.meta.env.VITE_STRIPE_PUBLIC_KEY;
const stripePromise = publishableKey ? loadStripe(publishableKey) : null;

export default function StripeProvider({ children, options }) {
  if (!stripePromise) {
    return (
      <div role="alert" className="p-6 text-center text-red-700">
        Payments are unavailable. Configure VITE_STRIPE_PUBLIC_KEY in the frontend environment.
      </div>
    );
  }

  return (
    <Elements stripe={stripePromise} options={options}>{children}</Elements>
  );
}
