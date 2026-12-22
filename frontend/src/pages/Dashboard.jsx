import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import Button from "../components/ui/Button";
import Alert from "../components/ui/Alert";
import StatusBadge from "../components/ui/StatusBadge";
import OrderDetailModal from "../components/orders/OrderDetailModal";
import { getDashboard } from "../api/orders";
import { useAuth } from "../hooks/useAuth";

function formatDate(dateVal) {
  if (!dateVal) return "—";
  return new Date(dateVal).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function isTodayDate(dateVal) {
  if (!dateVal) return false;
  const d = new Date(dateVal);
  const now = new Date();
  return (
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  );
}

function getInitials(name) {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function Dashboard() {
  const { user } = useAuth();
  const [summary, setSummary] = useState(null);
  const [batches, setBatches] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedOrderId, setSelectedOrderId] = useState(null);

  useEffect(() => {
    getDashboard()
      .then((data) => {
        setSummary(data.summary);
        setBatches(data.recentActiveBatches ?? []);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const filteredBatches = useMemo(() => {
    const q = search.trim().toLowerCase();
    return batches.filter((b) => {
      const isOverdue = (b.days_overdue ?? 0) > 0;
      const matchesStatus =
        statusFilter === "All" ||
        (statusFilter === "Overdue" ? isOverdue : b.status === statusFilter);
      const matchesQuery =
        !q ||
        b.order_code?.toLowerCase().includes(q) ||
        b.customer_name?.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [batches, search, statusFilter]);

  const cards = summary
    ? [
        {
          title: "TOTAL ORDERS",
          value: summary.totalActive,
          sub: "Active today",
          pill: "Active",
          pillClass: "bg-sky-50 text-sky-700",
          valueClass: "text-slate-900",
        },
        {
          title: "WASHING",
          value: summary.washing,
          sub: "In wash & spin cycle",
          pill: "Washing",
          pillClass: "bg-indigo-50 text-indigo-700",
          valueClass: "text-slate-900",
        },
        {
          title: "READY",
          value: summary.ready,
          sub: "Ready for pickup",
          pill: "Ready",
          pillClass: "bg-emerald-50 text-emerald-700",
          valueClass: "text-slate-900",
        },
        {
          title: "OVERDUE",
          value: summary.overdue,
          sub: "Past pickup date",
          pill: "Overdue",
          pillClass: "bg-red-50 text-red-700",
          valueClass: "text-red-600",
        },
      ]
    : [];

  const filterTabs = summary
    ? [
        { label: "All", count: batches.length },
        { label: "Received", count: summary.received },
        { label: "Washing", count: summary.washing },
        { label: "Ready", count: summary.ready },
        { label: "Overdue", count: summary.overdue },
      ]
    : [];

  const totalOrdersCount = summary
    ? summary.received + summary.washing + summary.ready + summary.collected
    : 0;

  const stageRows = summary
    ? [
        { label: "Received", count: summary.received, barClass: "bg-sky-600" },
        { label: "Washing", count: summary.washing, barClass: "bg-indigo-600" },
        { label: "Ready", count: summary.ready, barClass: "bg-emerald-600" },
        { label: "Collected", count: summary.collected, barClass: "bg-slate-400" },
      ]
    : [];

  return (
    <div className="space-y-6">
      {/* Header matching Proposal Figure 1 */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
            Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Overview of today&apos;s laundry operations &amp; workload
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button as={Link} to="/collection" variant="outline">
            Collection Queue
          </Button>
          <Button as={Link} to="/orders/new">
            + New Order
          </Button>
        </div>
      </div>

      {/* Staff/Owner account summary strip */}
      {user && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white px-5 py-3.5">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
            <span className="font-semibold text-slate-900">
              {user.name}
            </span>
            <span className="rounded-md bg-sky-50 px-2 py-0.5 text-xs font-semibold capitalize text-sky-700">
              {user.role}
            </span>
            {user.shift && (
              <span className="text-xs text-slate-500">
                Shift: {user.shift}
              </span>
            )}
          </div>
          {user.created_at && (
            <p className="text-xs text-slate-500">
              Account created:{" "}
              <span className="font-medium text-slate-700">
                {new Date(user.created_at).toLocaleString()}
              </span>
            </p>
          )}
        </div>
      )}

      {loading && <p className="text-sm text-slate-600">Loading dashboard...</p>}
      <Alert>{error}</Alert>

      {/* 4 KPI Summary Cards matching Proposal Figure 1 */}
      {summary && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {cards.map((card) => (
            <div
              key={card.title}
              className="rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-slate-300"
            >
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  {card.title}
                </p>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${card.pillClass}`}
                >
                  {card.pill}
                </span>
              </div>
              <p className={`mt-3 text-3xl font-bold ${card.valueClass}`}>
                {card.value}
              </p>
              <p className="mt-1 text-xs text-slate-500">{card.sub}</p>
            </div>
          ))}
        </div>
      )}

      {/* Main Content Grid: Proposal Table + Clean Reference-Inspired Workload Panel */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="xl:col-span-8 rounded-xl border border-slate-200 bg-white">
          <div className="flex flex-col gap-3 border-b border-slate-200 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                Recent Active Orders
              </h2>
              <p className="text-xs text-slate-500">
                Track active customer clothes and collection dates
              </p>
            </div>
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Quick search customer or order ID..."
              className="min-h-10 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 text-sm text-slate-900 outline-none focus:border-brand-600 focus:bg-white sm:w-64"
            />
          </div>

          {/* Status Filter Pills (inspired by reference screenshots) */}
          {summary && (
            <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 bg-slate-50/60 px-5 py-3">
              {filterTabs.map((tab) => {
                const active = statusFilter === tab.label;
                return (
                  <button
                    key={tab.label}
                    type="button"
                    onClick={() => setStatusFilter(tab.label)}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                      active
                        ? "bg-brand-600 text-white"
                        : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={`rounded-full px-1.5 py-0.2 text-[11px] ${
                        active ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3">Order ID</th>
                  <th className="px-5 py-3">Customer</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Collection Date</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {!loading && filteredBatches.length === 0 && (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-5 py-8 text-center text-sm text-slate-500"
                    >
                      No active orders match your filter.
                    </td>
                  </tr>
                )}
                {filteredBatches.map((batch) => {
                  const isOverdue = (batch.days_overdue ?? 0) > 0;
                  const displayStatus = isOverdue ? "Overdue" : batch.status;
                  const dueToday = !isOverdue && isTodayDate(batch.collection_date);
                  return (
                    <tr key={batch.order_id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5 font-semibold text-brand-700 whitespace-nowrap">
                        {batch.order_code}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-sky-50 text-xs font-bold text-brand-700">
                            {getInitials(batch.customer_name)}
                          </span>
                          <div>
                            <p className="font-medium text-slate-900">
                              {batch.customer_name}
                            </p>
                            {batch.customer_address && (
                              <p className="text-xs text-slate-500">
                                {batch.customer_address}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <StatusBadge status={displayStatus} />
                      </td>
                      <td className="px-5 py-3.5 text-slate-700 whitespace-nowrap">
                        <span>{formatDate(batch.collection_date)}</span>
                        {isOverdue && (
                          <span className="ml-2 rounded bg-red-50 px-1.5 py-0.5 text-xs font-semibold text-red-600">
                            {batch.days_overdue}d late
                          </span>
                        )}
                        {dueToday && (
                          <span className="ml-2 rounded bg-sky-50 px-1.5 py-0.5 text-xs font-semibold text-brand-700">
                            Today
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setSelectedOrderId(batch.order_id)}
                          className="text-sm font-semibold text-brand-700 hover:underline"
                        >
                          View →
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between border-t border-slate-200 px-5 py-3 text-xs text-slate-500">
            <span>
              Displaying {filteredBatches.length} of {batches.length} active order
              {batches.length === 1 ? "" : "s"}
            </span>
            <Link
              to="/orders"
              className="font-semibold text-brand-700 hover:underline"
            >
              View all orders →
            </Link>
          </div>
        </div>

        {/* Right Side Panel: Order Stage Breakdown & Daily Highlights (inspired by reference images) */}
        {summary && (
          <div className="xl:col-span-4 space-y-4">
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-slate-900">
                  Order Stage Breakdown
                </h2>
                <span className="text-xs font-medium text-slate-500">
                  {totalOrdersCount} total
                </span>
              </div>
              <div className="mt-4 space-y-3.5">
                {stageRows.map((row) => {
                  const pct =
                    totalOrdersCount > 0
                      ? Math.round((row.count / totalOrdersCount) * 100)
                      : 0;
                  return (
                    <div key={row.label}>
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-700">
                          {row.label}
                        </span>
                        <span className="font-semibold text-slate-900">
                          {row.count} ({pct}%)
                        </span>
                      </div>
                      <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={`h-full rounded-full ${row.barClass}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
              <h2 className="text-base font-semibold text-slate-900">
                Today&apos;s Summary
              </h2>
              <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3.5 py-2.5">
                <span className="text-xs font-medium text-slate-600">
                  Due for collection today
                </span>
                <span className="text-sm font-bold text-slate-900">
                  {summary.dueToday}
                </span>
              </div>
              <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3.5 py-2.5">
                <span className="text-xs font-medium text-slate-600">
                  Collected total
                </span>
                <span className="text-sm font-bold text-emerald-700">
                  Rs. {summary.collectedRevenue.toLocaleString()}
                </span>
              </div>
              <div className="pt-1 flex gap-2">
                <Button as={Link} to="/orders" variant="outline" className="w-full text-xs">
                  Manage Orders
                </Button>
                <Button as={Link} to="/customers" variant="outline" className="w-full text-xs">
                  Customers
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>

      {selectedOrderId && (
        <OrderDetailModal
          orderId={selectedOrderId}
          onClose={() => setSelectedOrderId(null)}
        />
      )}
    </div>
  );
}
