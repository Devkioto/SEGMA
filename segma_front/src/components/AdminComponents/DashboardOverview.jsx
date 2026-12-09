import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { getAdminDashboardStats } from "../../services/adminApi";
import { formatCurrency } from "../../utils/cartUtils";
import { formatOrderDate, orderState, orderTotals } from "../../utils/orderStatus";
import {
  BarList,
  STATUS,
  SegmentedBar,
  Sparkline,
  TimeAreaChart,
  compactMoney,
} from "./Dashboard_Charts";

const RANGES = [
  { days: 7, label: "7D" },
  { days: 30, label: "30D" },
  { days: 90, label: "90D" },
  { days: 365, label: "1Y" },
];

const METRICS = {
  revenue: { label: "Revenue", format: (v, axis) => (axis ? compactMoney(v) : formatCurrency(v)) },
  orders: { label: "Orders", format: (v) => `${Math.round(v)}` },
  users: { label: "New members", format: (v) => `${Math.round(v)}` },
};

const card = "bg-white ring-1 ring-black/5";
const eyebrow = "text-[10px] uppercase tracking-[0.25em] text-neutral-400";

function Delta({ value, previous }) {
  if (!previous) {
    return value > 0 ? <span className="text-xs text-neutral-400">New this period</span> : <span className="text-xs text-neutral-300">—</span>;
  }
  const pct = ((value - previous) / previous) * 100;
  const up = pct >= 0;
  return (
    <span className={`text-xs font-medium ${up ? "text-[#006c10]" : "text-[#C40D2E]"}`}>
      {up ? "▲" : "▼"} {Math.abs(pct).toFixed(0)}% <span className="font-normal text-neutral-400">vs previous</span>
    </span>
  );
}

function Kpi({ title, value, delta, spark, index }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: index * 0.06 }}
      className={`${card} flex min-w-0 flex-col justify-between p-5`}
    >
      <div>
        <p className={eyebrow}>{title}</p>
        <p className="mt-3 text-[28px] font-light leading-none tracking-tight text-neutral-900 tabular-nums">{value}</p>
        <div className="mt-2">{delta}</div>
      </div>
      <div className="mt-4">{spark}</div>
    </motion.div>
  );
}

function Panel({ title, action, children, className = "" }) {
  return (
    <section className={`${card} min-w-0 p-5 sm:p-6 ${className}`}>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-sm font-medium uppercase tracking-[0.15em] text-neutral-900">{title}</h3>
        {action}
      </div>
      {children}
    </section>
  );
}

function DashboardOverview() {
  const [range, setRange] = useState(30);
  const [metric, setMetric] = useState("revenue");
  const [showTable, setShowTable] = useState(false);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    getAdminDashboardStats(range)
      .then((response) => active && (setStats(response.data), setErrorMessage("")))
      .catch((error) => {
        if (active) {
          setErrorMessage(error.response?.data?.message || error.message || "Unable to load dashboard statistics.");
        }
      })
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [range]);

  const header = (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="text-[10px] uppercase tracking-[0.3em] text-[#C40D2E]">Admin</p>
        <h2 className="mt-1 text-3xl font-light tracking-wide text-neutral-900">Overview</h2>
        <p className="mt-1 text-sm text-neutral-500">How SEGMA is doing, at a glance.</p>
      </div>
      <div className="flex bg-white p-1 ring-1 ring-black/5" role="group" aria-label="Time range">
        {RANGES.map((r) => (
          <button
            key={r.days}
            type="button"
            onClick={() => setRange(r.days)}
            aria-pressed={range === r.days}
            className={`h-8 px-4 text-xs tracking-[0.12em] transition-colors ${
              range === r.days ? "bg-neutral-900 text-white" : "text-neutral-500 hover:text-neutral-900"
            }`}
          >
            {r.label}
          </button>
        ))}
      </div>
    </div>
  );

  if (!stats) {
    return (
      <div className="space-y-6">
        {header}
        {errorMessage ? (
          <p role="alert" className="border-l-2 border-[#C40D2E] bg-white px-4 py-3 text-sm text-[#C40D2E] ring-1 ring-black/5">
            {errorMessage}
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
            {[1, 2, 3, 4].map((i) => <div key={i} className={`${card} h-40 animate-pulse`} />)}
            <div className={`${card} h-80 animate-pulse md:col-span-2 xl:col-span-4`} />
          </div>
        )}
      </div>
    );
  }

  const { kpis, series, pipeline, stock } = stats;
  const rangeLabel = RANGES.find((r) => r.days === range)?.label ?? "";
  const m = METRICS[metric];
  const pipelineTotal = pipeline.unfulfilled + pipeline.processing + pipeline.shipped + pipeline.delivered;

  return (
    <div className={`space-y-6 transition-opacity ${loading ? "opacity-60" : ""}`}>
      {header}

      {/* KPI tiles */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Kpi
          index={0}
          title={`Revenue · ${rangeLabel}`}
          value={formatCurrency(kpis.revenue.value)}
          delta={<Delta {...kpis.revenue} />}
          spark={<Sparkline values={series.map((d) => d.revenue)} />}
        />
        <Kpi
          index={1}
          title={`Paid orders · ${rangeLabel}`}
          value={kpis.orders.value}
          delta={<Delta {...kpis.orders} />}
          spark={<Sparkline values={series.map((d) => d.orders)} />}
        />
        <Kpi
          index={2}
          title="Average order"
          value={formatCurrency(kpis.average_order.value)}
          delta={<Delta {...kpis.average_order} />}
          spark={<Sparkline values={series.map((d) => (d.orders ? d.revenue / d.orders : 0))} />}
        />
        <Kpi
          index={3}
          title={`New members · ${rangeLabel}`}
          value={kpis.new_users.value}
          delta={<Delta {...kpis.new_users} />}
          spark={<Sparkline values={series.map((d) => d.users)} />}
        />
      </div>

      {/* Trend + pipeline */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Panel
          title="Performance"
          className="xl:col-span-2"
          action={
            <div className="flex flex-wrap items-center gap-1">
              {Object.entries(METRICS).map(([key, def]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setMetric(key)}
                  aria-pressed={metric === key}
                  className={`px-3 py-1.5 text-xs transition-colors ${
                    metric === key ? "bg-[#f5f5f5] text-neutral-900" : "text-neutral-400 hover:text-neutral-900"
                  }`}
                >
                  {def.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setShowTable((v) => !v)}
                className="ml-2 border-l border-neutral-200 pl-3 text-xs text-neutral-400 underline-offset-4 hover:text-neutral-900 hover:underline"
              >
                {showTable ? "Chart" : "Table"}
              </button>
            </div>
          }
        >
          {showTable ? (
            <div className="max-h-[280px] overflow-y-auto">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-white text-left text-[10px] uppercase tracking-[0.2em] text-neutral-400">
                  <tr>
                    <th className="py-2 font-normal">Date</th>
                    <th className="py-2 text-right font-normal">Revenue</th>
                    <th className="py-2 text-right font-normal">Orders</th>
                    <th className="py-2 text-right font-normal">New members</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100 tabular-nums">
                  {[...series].reverse().map((d) => (
                    <tr key={d.date}>
                      <td className="py-2 text-neutral-600">{formatOrderDate(d.date)}</td>
                      <td className="py-2 text-right">{formatCurrency(d.revenue)}</td>
                      <td className="py-2 text-right">{d.orders}</td>
                      <td className="py-2 text-right">{d.users}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <TimeAreaChart data={series} valueKey={metric} format={m.format} label={m.label} />
          )}
        </Panel>

        <Panel title="Order pipeline">
          <p className="-mt-3 mb-6 text-sm text-neutral-500">
            <span className="text-2xl font-light text-neutral-900">{pipelineTotal}</span> paid orders
          </p>
          <BarList
            rows={[
              { key: "unfulfilled", label: "To prepare", value: pipeline.unfulfilled, color: "#C40D2E" },
              { key: "processing", label: "Processing", value: pipeline.processing, color: "#9a0b25" },
              { key: "shipped", label: "Shipped", value: pipeline.shipped, color: "#72081c" },
              { key: "delivered", label: "Delivered", value: pipeline.delivered, color: "#4a0512" },
            ]}
          />
          <div className="mt-6 flex flex-wrap justify-between gap-x-4 gap-y-1 border-t border-neutral-100 pt-4 text-xs text-neutral-500">
            <span>Refunded · {pipeline.refunded}</span>
            <span>Awaiting payment (24h) · {pipeline.awaiting_payment}</span>
          </div>
        </Panel>
      </div>

      {/* Best sellers, inventory, stock */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-3">
        <Panel title="Best sellers">
          <BarList
            rows={(stats.top_watches ?? []).map((w) => ({
              key: w.id,
              label: `${w.title}${w.units > 1 ? ` × ${w.units}` : ""}`,
              value: w.revenue,
              color: "#C40D2E",
              prefix: (
                <span className="flex h-8 w-8 shrink-0 items-center justify-center bg-[#f5f5f5]">
                  {w.main_img && <img src={w.main_img} alt="" className="h-7 w-7 object-contain" />}
                </span>
              ),
            }))}
            format={formatCurrency}
            empty="No sales yet."
          />
        </Panel>

        <Panel title="Catalogue by category">
          <BarList
            rows={(stats.category_counts ?? []).map((c) => ({ key: c.id, label: c.name, value: c.watches_count }))}
            format={(v) => `${v} ${v === 1 ? "watch" : "watches"}`}
            empty="No categories yet."
          />
        </Panel>

        <Panel title="Stock health">
          <div className="mb-6 grid grid-cols-2 gap-4">
            <div>
              <p className={eyebrow}>Units in stock</p>
              <p className="mt-2 text-2xl font-light tabular-nums">{stock.units}</p>
            </div>
            <div>
              <p className={eyebrow}>Stock value</p>
              <p className="mt-2 text-2xl font-light tabular-nums">{compactMoney(stock.value)}</p>
            </div>
          </div>
          <SegmentedBar
            parts={[
              { key: "healthy", label: "In stock (4+)", value: stock.healthy, color: STATUS.good, icon: "✓" },
              { key: "low", label: "Low (1–3)", value: stock.low, color: STATUS.warning, icon: "!" },
              { key: "out", label: "Sold out", value: stock.out, color: STATUS.critical, icon: "✕" },
            ]}
            format={(v) => `${v} ${v === 1 ? "watch" : "watches"}`}
          />
        </Panel>
      </div>

      {/* Recent orders + restock */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Panel title="Recent orders" className="xl:col-span-2">
          {stats.recent_orders?.length ? (
            <>
            {/* Phones: one compact row per order */}
            <ul className="divide-y divide-neutral-100 sm:hidden">
              {stats.recent_orders.map((o) => {
                const state = orderState(o);
                const first = o.items?.[0];
                return (
                  <li key={o.id} className="flex items-center gap-3 py-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center bg-[#f5f5f5]">
                      {first?.main_img && <img src={first.main_img} alt="" className="h-9 w-9 object-contain" />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm text-neutral-900">
                        <span className="font-medium">#{o.id}</span>
                        <span className="text-neutral-500"> · {o.user?.full_name?.trim() || o.user?.email || "Customer"}</span>
                      </p>
                      <p className="mt-0.5 flex items-center gap-2 text-xs text-neutral-400">
                        {formatOrderDate(o.created_at)}
                        <span className={`px-1.5 py-px text-[9px] uppercase tracking-[0.12em] ${state.tone}`}>
                          {state.key === "paid" ? (o.fulfillment_status === "unfulfilled" || !o.fulfillment_status ? "To prepare" : o.fulfillment_status) : state.label}
                        </span>
                      </p>
                    </div>
                    <span className="shrink-0 text-sm tabular-nums text-neutral-900">{compactMoney(orderTotals(o).total)}</span>
                  </li>
                );
              })}
            </ul>
            <div className="-mx-6 hidden overflow-x-auto sm:block">
              <table className="w-full min-w-[560px] text-sm">
                <thead className="text-left text-[10px] uppercase tracking-[0.2em] text-neutral-400">
                  <tr>
                    <th className="px-6 pb-3 font-normal">Order</th>
                    <th className="pb-3 font-normal">Customer</th>
                    <th className="pb-3 font-normal">Watches</th>
                    <th className="pb-3 font-normal">Status</th>
                    <th className="px-6 pb-3 text-right font-normal">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {stats.recent_orders.map((o) => {
                    const state = orderState(o);
                    return (
                      <tr key={o.id} className="transition-colors hover:bg-[#fafafa]">
                        <td className="px-6 py-3">
                          <p className="font-medium text-neutral-900">#{o.id}</p>
                          <p className="text-xs text-neutral-400">{formatOrderDate(o.created_at)}</p>
                        </td>
                        <td className="py-3 text-neutral-700">{o.user?.full_name?.trim() || o.user?.email || "Customer"}</td>
                        <td className="py-3">
                          <div className="flex -space-x-2">
                            {(o.items ?? []).slice(0, 3).map((it) => (
                              <span key={it.id} title={it.title} className="flex h-8 w-8 items-center justify-center bg-[#f5f5f5] ring-2 ring-white">
                                {it.main_img && <img src={it.main_img} alt="" className="h-7 w-7 object-contain" />}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="py-3">
                          <span className={`px-2 py-0.5 text-[10px] uppercase tracking-[0.15em] ${state.tone}`}>
                            {state.key === "paid" ? (o.fulfillment_status === "unfulfilled" || !o.fulfillment_status ? "To prepare" : o.fulfillment_status) : state.label}
                          </span>
                        </td>
                        <td className="px-6 py-3 text-right tabular-nums text-neutral-900">{formatCurrency(orderTotals(o).total)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            </>
          ) : (
            <p className="py-10 text-center text-sm text-neutral-400">No orders yet.</p>
          )}
        </Panel>

        <Panel title="Restock soon">
          {stats.low_stock_watches?.length ? (
            <ul className="divide-y divide-neutral-100">
              {stats.low_stock_watches.map((w) => (
                <li key={w.id} className="flex items-center gap-3 py-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center bg-[#f5f5f5]">
                    {w.main_img && <img src={w.main_img} alt="" className="h-9 w-9 object-contain" />}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-sm text-neutral-700">{w.title}</span>
                  <span
                    className={`shrink-0 px-2 py-0.5 text-[10px] uppercase tracking-[0.15em] ${
                      w.stock <= 0 ? "bg-red-50 text-[#b4232a]" : "bg-amber-50 text-amber-800"
                    }`}
                  >
                    {w.stock <= 0 ? "✕ Sold out" : `! ${w.stock} left`}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="py-10 text-center text-sm text-neutral-400">Everything is well stocked.</p>
          )}
          <div className="mt-4 grid grid-cols-3 gap-2 border-t border-neutral-100 pt-4 text-center">
            <div>
              <p className={eyebrow}>Watches</p>
              <p className="mt-1 text-lg font-light">{stats.total_watches}</p>
            </div>
            <div>
              <p className={eyebrow}>Members</p>
              <p className="mt-1 text-lg font-light">{stats.total_users}</p>
            </div>
            <div>
              <p className={eyebrow}>Live</p>
              <p className="mt-1 text-lg font-light">{stats.live_auctions}</p>
            </div>
          </div>
        </Panel>
      </div>
    </div>
  );
}

export default DashboardOverview;
