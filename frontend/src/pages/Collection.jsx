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

function getInitials(name) {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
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
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white px-5 py-4 shadow-2xs">
        <div>
          <h1 className="text-lg font-bold text-slate-900">
            Ready for Collection
          </h1>
          <p className="text-xs text-slate-500">
            Orders ready for customer pickup, sorted by collection date
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <span className="rounded-full bg-emerald-50 px-3 py-1 font-semibold text-emerald-700">
            Ready: {counts.allReadyCount}
          </span>
          <span className="rounded-full bg-rose-50 px-3 py-1 font-semibold text-rose-600">
            Overdue: {counts.overdueReadyCount}
          </span>
        </div>
      </div>

      <Alert>{error}</Alert>

      <div className="rounded-2xl border border-slate-200/90 bg-white shadow-2xs">
        <div className="flex flex-col gap-3 p-5 pb-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setOverdueOnly(false)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                !overdueOnly
                  ? "bg-brand-600 text-white"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              <span>All Ready</span>
              <span
                className={`rounded-full px-1.5 text-[11px] ${
                  !overdueOnly ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600"
                }`}
              >
                {counts.allReadyCount}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setOverdueOnly(true)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                overdueOnly
                  ? "bg-rose-600 text-white"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              <span>Overdue Only</span>
              <span
                className={`rounded-full px-1.5 text-[11px] ${
                  overdueOnly ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600"
                }`}
              >
                {counts.overdueReadyCount}
              </span>
            </button>
          </div>

          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search customer, phone, or Order ID..."
            className="min-h-9 w-full rounded-lg border border-slate-200 bg-[#f8fafc] px-3 text-sm outline-none focus:border-brand-500 focus:bg-white sm:w-72"
          />
        </div>

        <div className="overflow-x-auto px-5 pb-5">
          <table className="w-full text-left text-sm">
            <thead className="rounded-lg bg-slate-50 text-xs font-semibold text-slate-500">
              <tr>
                <th className="rounded-l-lg px-4 py-3">Order ID</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3">Collection Date</th>
                <th className="px-4 py-3">Status</th>
                <th className="rounded-r-lg px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading && (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-8 text-center text-sm text-slate-500"
                  >
                    Loading collection queue...
                  </td>
                </tr>
              )}
              {!loading && orders.length === 0 && (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-8 text-center text-sm text-slate-500"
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
                      className={isOverdue ? "bg-rose-50/40" : "hover:bg-slate-50/70"}
                    >
                      <td className="whitespace-nowrap px-4 py-3.5">
                        <p className="font-semibold text-brand-700">
                          {order.order_code}
                        </p>
                        {order.rack_location && (
                          <p className="text-xs text-slate-500">
                            Rack: {order.rack_location}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2.5">
                          <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-50 text-[11px] font-bold text-brand-700">
                            {getInitials(order.customer_name)}
                          </span>
                          <div>
                            <p className="font-medium text-slate-900">
                              {order.customer_name}
                            </p>
                            {order.total_pieces !== undefined && (
                              <p className="text-xs text-slate-500">
                                {order.total_pieces} item
                                {order.total_pieces === 1 ? "" : "s"} &bull; Rs.{" "}
                                {order.total_amount}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-slate-700">
                        {order.customer_phone}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5">
                        <p className="text-slate-800">
                          {formatDate(order.collection_date)}
                        </p>
                        {isOverdue && (
                          <p className="text-xs font-medium text-rose-600">
                            {daysOverdue} day{daysOverdue === 1 ? "" : "s"} ago
                          </p>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5">
                        <StatusBadge
                          status={isOverdue ? "Overdue" : "Ready"}
                          label={
                            isOverdue
                              ? `Overdue (${daysOverdue}d late)`
                              : "Ready"
                          }
                        />
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-right">
                        <button
                          type="button"
                          disabled={collectingId === order.order_id}
                          onClick={() => handleMarkCollected(order.order_id)}
                          className="rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-brand-700 disabled:opacity-50"
                        >
                          {collectingId === order.order_id
                            ? "Updating..."
                            : "Mark as Collected"}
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
