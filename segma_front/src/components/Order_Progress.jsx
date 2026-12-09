import { motion } from "framer-motion";
import { ORDER_STEPS, stepIndex } from "../utils/orderStatus";

/**
 * Thin luxury progress track: Confirmed → Processing → Shipped → Delivered.
 * Pass onSelect to make the steps clickable (admin).
 */
function Order_Progress({ fulfillment, onSelect, disabled = false }) {
  const active = stepIndex(fulfillment);
  const progress = (active / (ORDER_STEPS.length - 1)) * 100;

  return (
    <div className="relative w-full pt-1">
      {/* Track */}
      <div className="absolute left-[12.5%] right-[12.5%] top-[9px] h-px bg-neutral-200">
        <motion.div
          className="h-px bg-[#C40D2E]"
          initial={{ width: 0 }}
          animate={{ width: `${progress}%` }}
          transition={{ duration: 0.8, ease: [0.65, 0, 0.35, 1] }}
        />
      </div>

      <ol className="relative grid grid-cols-4">
        {ORDER_STEPS.map((step, i) => {
          const done = i <= active;
          const current = i === active;
          const clickable = onSelect && !disabled && !current;
          const Dot = clickable ? "button" : "span";

          return (
            <li key={step.key} className="flex flex-col items-center text-center">
              <Dot
                {...(clickable
                  ? { type: "button", onClick: () => onSelect(step.key), title: `Set to ${step.label.toLowerCase()}` }
                  : {})}
                className={`relative flex h-[18px] w-[18px] items-center justify-center rounded-full border transition-all duration-300 ${
                  done ? "border-[#C40D2E] bg-[#C40D2E]" : "border-neutral-300 bg-white"
                } ${clickable ? "cursor-pointer hover:scale-125 hover:border-[#C40D2E]" : ""}`}
              >
                {current && (
                  <span className="absolute inset-[-5px] animate-pulse rounded-full border border-[#C40D2E]/40" />
                )}
                {done && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
              </Dot>
              <span
                className={`mt-2.5 text-[9px] uppercase tracking-[0.06em] sm:text-[10px] sm:tracking-[0.18em] ${
                  current ? "font-semibold text-neutral-900" : done ? "text-neutral-600" : "text-neutral-400"
                }`}
              >
                {step.label}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export default Order_Progress;
