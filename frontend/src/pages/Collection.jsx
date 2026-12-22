import { useCallback, useEffect, useState } from "react";
import Alert from "../components/ui/Alert";
import StatusBadge from "../components/ui/StatusBadge";
import { collectOrder, getCollectionQueue } from "../api/orders";

function formatDate(dateVal) {
  if (!dateVal) return "—";
  return new Date(dateVal).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default function Collection() {
  const [orders, setOrders] = useState([]);
  const [counts, setCounts] = useState({ allReadyCount: 0, overdueReadyCount: 0 });
  const [overdueOnly, setOverdueOnly] = useState(false);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [collectingId, setCollectingId] = useState(null);

  const loadQueue = useCallback(() => {
    return getCollectionQueue({ overdue: overdueOnly, search })
      .then((data) => {
        setOrders(data.orders ?? []);
        setCounts(data.counts ?? { allReadyCount: 0, overdueReadyCount: 0 });
        setError("");
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [overdueOnly, search]);

  useEffect(() => {
    let active = true;
    getCollectionQueue({ overdue: overdueOnly, search })
      .then((data) => {
        if (!active) return;
        setOrders(data.orders ?? []);
        setCounts(data.counts ?? { allReadyCount: 0, overdueReadyCount: 0 });
        setError("");
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [overdueOnly, search]);

  async function handleMarkCollected(orderId) {
    setCollectingId(orderId);
    setError("");
    try {
      await collectOrder(orderId);
      await loadQueue();
    } catch (err) {
      setError(err.message);
    } finally {
      setCollectingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <span className="inline-block rounded-md bg-brand-100 px-2.5 py-1 text-xs font-bold uppercase tracking-wide text-brand-700">
          Pickup Desk Operations
        </span>
        <h1 className="mt-2 text-2xl font-bold text-slate-900 sm:text-3xl">
          Ready for Collection
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Orders ready for customer pickup, sorted by collection date
        </p>
      </div>

      <Alert>{error}</Alert>

      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setOverdueOnly(false)}
              className={`rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors ${
                !overdueOnly
                  ? "bg-brand-600 text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              All Ready ({counts.allReadyCount})
            </button>
            <button
              type="button"
              onClick={() => setOverdueOnly(true)}
              className={`rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors ${
                overdueOnly
                  ? "bg-red-600 text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              Overdue Only ({counts.overdueReadyCount})
            </button>
          </div>

          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search customer name, phone or Order ID..."
            className="min-h-10 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 text-sm outline-none focus:border-brand-600 focus:bg-white sm:w-80"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3">Order ID</th>
                <th className="px-5 py-3">Customer</th>
                <th className="px-5 py-3">Phone Number</th>
                <th className="px-5 py-3">Collection Date</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading && (
                <tr>
                  <td
                    colSpan={6}
                    className="px-5 py-8 text-center text-sm text-slate-500"
                  >
                    Loading collection queue...
                  </td>
                </tr>
              )}
              {!loading && orders.length === 0 && (
                <tr>
                  <td
                    colSpan={6}
                    className="px-5 py-8 text-center text-sm text-slate-500"
                  >
                    No ready orders in this queue.
                  </td>
                </tr>
              )}
              {!loading &&
                orders.map((order) => {
                  const daysOverdue = order.days_overdue ?? 0;
                  const isOverdue = daysOverdue > 0;
                  return (
                    <tr
                      key={order.order_id}
                      className={isOverdue ? "bg-red-50/40" : "hover:bg-slate-50/70"}
                    >
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-brand-700">
                          {order.order_code}
                        </p>
                        {order.rack_location && (
                          <p className="text-xs text-slate-500">
                            Rack: {order.rack_location}
                          </p>
                        )}
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="font-medium text-slate-900">
                          {order.customer_name}
                        </p>
                        {order.total_pieces !== undefined && (
                          <p className="text-xs text-slate-500">
                            {order.total_pieces} item
                            {order.total_pieces === 1 ? "" : "s"} • Rs.{" "}
                            {order.total_amount}
                          </p>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-slate-700">
                        {order.customer_phone}
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="text-slate-800">
                          {formatDate(order.collection_date)}
                        </p>
                        {isOverdue && (
                          <p className="text-xs font-medium text-red-600">
                            {daysOverdue} day{daysOverdue === 1 ? "" : "s"} ago
                          </p>
                        )}
                      </td>
                      <td className="px-5 py-3.5">
                        <StatusBadge
                          status={isOverdue ? "Overdue" : "Ready"}
                          label={
                            isOverdue
                              ? `Overdue (${daysOverdue}d late)`
                              : "Ready"
                          }
                        />
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <button
                          type="button"
                          disabled={collectingId === order.order_id}
                          onClick={() => handleMarkCollected(order.order_id)}
                          className="rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-brand-700 disabled:opacity-50"
                        >
                          {collectingId === order.order_id
                            ? "Updating..."
                            : "✓ Mark as Collected"}
                        </button>
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
