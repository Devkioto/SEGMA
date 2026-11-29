/** Small red count badge (e.g. cart items). Shows "9+" above 9. */
const Badge = ({ num }) => {
  const label = num > 9 ? "9+" : num;
  return (
    <span
      className="pointer-events-none absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#C40D2E] px-1 text-[10px] font-bold leading-none text-white ring-2 ring-white"
      aria-hidden="true">
      {label}
    </span>
  );
};

export default Badge;
