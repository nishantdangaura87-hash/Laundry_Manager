import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import Button from "../components/ui/Button";
import Alert from "../components/ui/Alert";
import StatusBadge, { OverdueFlag } from "../components/ui/StatusBadge";
import OrderDetailModal from "../components/orders/OrderDetailModal";
import { getDashboard } from "../api/orders";
import {
  formatCalendarDate,
  getDaysOverdue,
  isKathmanduToday,
} from "../utils/dates";

export default function Dashboard() {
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
        b.customer_name?.toLowerCase().includes(q) ||
        b.customer_phone?.toLowerCase().includes(q),
    );
  }, [batches, search]);

  const cards = summary
    ? [
        {
          title: "RECEIVED",
          value: summary.received,
          sub: "Intake & awaiting wash",
          valueClass: "text-slate-900",
        },
        {
          title: "WASHING",
          value: summary.washing,
          sub: "In wash & spin cycle",
          valueClass: "text-slate-900",
        },
        {
          title: "READY",
          value: summary.ready,
          sub: "Ready for pickup",
          valueClass: "text-emerald-700",
        },
        {
          title: "OVERDUE",
          value: summary.overdue,
          sub: "Past expected collection date",
          valueClass: "text-red-600",
        },
      ]
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
            Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Overview of today&apos;s laundry operations and active workload
          </p>
        </div>
        <Button as={Link} to="/orders/new">
          + New Order
        </Button>
      </div>

      {loading && <p className="text-sm text-slate-600">Loading dashboard...</p>}
      <Alert>{error}</Alert>

      {summary && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {cards.map((card) => (
            <div
              key={card.title}
              className="rounded-xl border border-slate-200 bg-white p-5"
            >
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                {card.title}
              </p>
              <p className={`mt-2.5 text-3xl font-bold ${card.valueClass}`}>
                {card.value}
              </p>
              <p className="mt-1 text-xs text-slate-500">{card.sub}</p>
            </div>
          ))}
        </div>
      )}

      {summary && (
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Today&apos;s Summary
              </h2>
              <p className="text-xs text-slate-500">
                Figures for today in Nepal Time (Asia/Kathmandu)
              </p>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5">
                <p className="text-xs text-slate-500">Expected Today</p>
                <p className="mt-0.5 text-lg font-bold text-slate-900">
                  {summary.dueToday}
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5">
                <p className="text-xs text-slate-500">Collected Today</p>
                <p className="mt-0.5 text-lg font-bold text-slate-900">
                  {summary.collectedTodayCount}
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5">
                <p className="text-xs text-slate-500">Collected Revenue Today</p>
                <p className="mt-0.5 text-lg font-bold text-emerald-700">
                  Rs. {summary.collectedTodayRevenue.toLocaleString()}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Recent Active Orders
            </h2>
            <p className="text-xs text-slate-500">
              Uncollected orders prioritized by collection date
            </p>
          </div>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search customer or order ID..."
            className="min-h-10 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 text-sm text-slate-900 outline-none focus:border-brand-600 focus:bg-white sm:w-64"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3">Order ID</th>
                <th className="px-5 py-3">Customer</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Expected Collection</th>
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
                    No active orders match your search.
                  </td>
                </tr>
              )}
              {filteredBatches.map((batch) => {
                const daysOverdue = getDaysOverdue(batch);
                const dueToday =
                  daysOverdue === 0 && isKathmanduToday(batch.collection_date);
                return (
                  <tr key={batch.order_id} className="hover:bg-slate-50">
                    <td className="whitespace-nowrap px-5 py-3.5 font-semibold text-brand-700">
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
                    <td className="whitespace-nowrap px-5 py-3.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <StatusBadge status={batch.status} />
                        <OverdueFlag daysOverdue={daysOverdue} />
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-slate-700">
                      <span>{formatCalendarDate(batch.collection_date)}</span>
                      {dueToday && (
                        <span className="ml-2 rounded bg-brand-50 px-1.5 py-0.5 text-xs font-semibold text-brand-700">
                          Today
                        </span>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-right">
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

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 px-5 py-3 text-xs text-slate-500">
          <span>
            Displaying {filteredBatches.length} of{" "}
            {summary ? summary.totalActive : batches.length} active order
            {(summary ? summary.totalActive : batches.length) === 1 ? "" : "s"}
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
