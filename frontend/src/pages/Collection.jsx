import { useCallback, useEffect, useState } from "react";
import Alert from "../components/ui/Alert";
import StatusBadge, { OverdueFlag } from "../components/ui/StatusBadge";
import OrderDetailModal from "../components/orders/OrderDetailModal";
import { collectOrder, getCollectionQueue } from "../api/orders";
import {
  formatCalendarDate,
  getDaysOverdue,
  isKathmanduToday,
} from "../utils/dates";

export default function Collection() {
  const [orders, setOrders] = useState([]);
  const [counts, setCounts] = useState({ allReadyCount: 0, overdueReadyCount: 0 });
  const [overdueOnly, setOverdueOnly] = useState(false);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [collectingId, setCollectingId] = useState(null);
  const [selectedOrderId, setSelectedOrderId] = useState(null);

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

  async function handleMarkCollected(order) {
    setCollectingId(order.order_id);
    setError("");
    setNotice("");
    try {
      const res = await collectOrder(order.order_id);
      const updated = res.order;
      const dateStr = updated?.actual_collection_date
        ? formatCalendarDate(updated.actual_collection_date)
        : "today";
      setNotice(
        `Order ${order.order_code} (${order.customer_name}) marked as Collected on ${dateStr}.`,
      );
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
        <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
          Ready for Collection
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Orders ready for customer pickup, sorted by expected collection date
        </p>
      </div>

      <Alert>{error}</Alert>
      <Alert type="success">{notice}</Alert>

      <div className="rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setOverdueOnly(false)}
              className={`rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors ${
                !overdueOnly
                  ? "bg-brand-600 text-white"
                  : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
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
                  : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              Overdue Only ({counts.overdueReadyCount})
            </button>
          </div>

          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search customer, phone, or Order ID..."
            className="min-h-10 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 text-sm outline-none focus:border-brand-600 focus:bg-white sm:w-72"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3">Order ID</th>
                <th className="px-5 py-3">Customer</th>
                <th className="px-5 py-3">Phone</th>
                <th className="px-5 py-3">Expected Date</th>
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
                  const daysOverdue = getDaysOverdue(order);
                  const isOverdue = daysOverdue > 0;
                  const dueToday =
                    !isOverdue && isKathmanduToday(order.collection_date);
                  const rowBg = isOverdue
                    ? "bg-red-50/40 hover:bg-red-50/70"
                    : dueToday
                      ? "bg-brand-50/50 hover:bg-brand-50"
                      : "hover:bg-slate-50";

                  return (
                    <tr key={order.order_id} className={rowBg}>
                      <td className="whitespace-nowrap px-5 py-3.5">
                        <button
                          type="button"
                          onClick={() => setSelectedOrderId(order.order_id)}
                          className="font-semibold text-brand-700 hover:underline"
                        >
                          {order.order_code}
                        </button>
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
                            {order.total_pieces === 1 ? "" : "s"} &bull; Rs.{" "}
                            {order.total_amount}
                          </p>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-slate-700">
                        {order.customer_phone}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5">
                        <p className="text-slate-800">
                          {formatCalendarDate(order.collection_date)}
                        </p>
                        {isOverdue && (
                          <p className="text-xs font-medium text-red-600">
                            {daysOverdue} day{daysOverdue === 1 ? "" : "s"} ago
                          </p>
                        )}
                        {dueToday && (
                          <p className="text-xs font-semibold text-brand-700">
                            Due Today
                          </p>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <StatusBadge status={order.status} />
                          <OverdueFlag daysOverdue={daysOverdue} />
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-right">
                        <button
                          type="button"
                          disabled={collectingId === order.order_id}
                          onClick={() => handleMarkCollected(order)}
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

      {selectedOrderId && (
        <OrderDetailModal
          orderId={selectedOrderId}
          onClose={() => setSelectedOrderId(null)}
        />
      )}
    </div>
  );
}
