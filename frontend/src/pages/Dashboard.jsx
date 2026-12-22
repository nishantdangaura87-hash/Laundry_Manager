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

export default function Dashboard() {
  const { user } = useAuth();
  const [summary, setSummary] = useState(null);
  const [batches, setBatches] = useState([]);
  const [search, setSearch] = useState("");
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
    if (!q) return batches;
    return batches.filter(
      (b) =>
        b.order_code?.toLowerCase().includes(q) ||
        b.customer_name?.toLowerCase().includes(q),
    );
  }, [batches, search]);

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
          pill: "Cycle 2",
          pillClass: "bg-indigo-50 text-indigo-700",
          valueClass: "text-slate-900",
        },
        {
          title: "READY",
          value: summary.ready,
          sub: "Packed for pickup",
          pill: "Packaged",
          pillClass: "bg-emerald-50 text-emerald-700",
          valueClass: "text-slate-900",
        },
        {
          title: "OVERDUE",
          value: summary.overdue,
          sub: "Past pickup date",
          pill: "Alert",
          pillClass: "bg-red-50 text-red-700",
          valueClass: "text-red-600",
        },
      ]
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
            Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Overview of today&apos;s laundry operations &amp; workload
          </p>
        </div>
        <Button as={Link} to="/orders/new">
          + New Order
        </Button>
      </div>

      {user && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-xs">
          <div>
            <p className="text-sm font-semibold text-slate-900">
              Signed in as {user.name}
            </p>
            <p className="text-xs text-slate-500">
              Role:{" "}
              <span className="font-medium capitalize text-slate-700">
                {user.role}
              </span>
              {user.shift ? ` • Shift: ${user.shift}` : ""}
            </p>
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

      {summary && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {cards.map((card) => (
            <div
              key={card.title}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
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

      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Recent Active Batches
            </h2>
            <p className="text-xs text-slate-500">
              Manage customer garments and direct status modifications
            </p>
          </div>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Quick search customer or order ID..."
            className="min-h-10 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 text-sm text-slate-900 outline-none focus:border-brand-600 focus:bg-white sm:w-72"
          />
        </div>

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
                    No active batches match your search.
                  </td>
                </tr>
              )}
              {filteredBatches.map((batch) => {
                const isOverdue = (batch.days_overdue ?? 0) > 0;
                const displayStatus = isOverdue ? "Overdue" : batch.status;
                return (
                  <tr key={batch.order_id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5 font-semibold text-brand-700">
                      {batch.order_code}
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-slate-900">
                        {batch.customer_name}
                      </p>
                      {batch.customer_address && (
                        <p className="text-xs text-slate-500">
                          {batch.customer_address}
                        </p>
                      )}
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={displayStatus} />
                    </td>
                    <td className="px-5 py-3.5 text-slate-700">
                      <span>{formatDate(batch.collection_date)}</span>
                      {isOverdue && (
                        <span className="ml-2 rounded bg-red-50 px-1.5 py-0.5 text-xs font-semibold text-red-600">
                          {batch.days_overdue}d late
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-right">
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
            Displaying {filteredBatches.length} active batch ticket
            {filteredBatches.length === 1 ? "" : "s"}
          </span>
          <Link
            to="/orders"
            className="font-semibold text-brand-700 hover:underline"
          >
            View all orders →
          </Link>
        </div>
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
