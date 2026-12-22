import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import Button from "../components/ui/Button";
import Alert from "../components/ui/Alert";
import OrderDetailModal from "../components/orders/OrderDetailModal";
import { deleteOrder, getOrders, updateOrderStatus } from "../api/orders";

const STATUSES = ["Received", "Washing", "Ready", "Collected"];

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

export default function Orders() {
  const [searchParams] = useSearchParams();
  const urlSearch = searchParams.get("search") ?? "";
  const [prevUrlSearch, setPrevUrlSearch] = useState(urlSearch);
  const [orders, setOrders] = useState([]);
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: 5,
    totalPages: 1,
  });
  const [search, setSearch] = useState(urlSearch);
  const [statusFilter, setStatusFilter] = useState("All");
  const [page, setPage] = useState(1);

  if (urlSearch !== prevUrlSearch) {
    setPrevUrlSearch(urlSearch);
    setSearch(urlSearch);
    setPage(1);
  }

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingId, setUpdatingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [selectedOrderId, setSelectedOrderId] = useState(null);

  useEffect(() => {
    let active = true;
    getOrders({
      search,
      status: statusFilter,
      page,
      limit: 5,
    })
      .then((data) => {
        if (!active) return;
        setOrders(data.orders ?? []);
        setPagination(
          data.pagination ?? { total: 0, page: 1, limit: 5, totalPages: 1 },
        );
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
  }, [search, statusFilter, page]);

  async function handleStatusChange(orderId, nextStatus) {
    setUpdatingId(orderId);
    setError("");
    try {
      await updateOrderStatus(orderId, nextStatus);
      setOrders((prev) =>
        prev.map((o) =>
          o.order_id === orderId ? { ...o, status: nextStatus } : o,
        ),
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setUpdatingId(null);
    }
  }

  async function handleDelete(orderId) {
    setDeletingId(orderId);
    setError("");
    try {
      await deleteOrder(orderId);
      setOrders((prev) => prev.filter((o) => o.order_id !== orderId));
      setPagination((prev) => ({
        ...prev,
        total: Math.max(0, prev.total - 1),
      }));
    } catch (err) {
      setError(err.message);
    } finally {
      setDeletingId(null);
    }
  }

  const startIdx =
    pagination.total === 0 ? 0 : (pagination.page - 1) * pagination.limit + 1;
  const endIdx = Math.min(pagination.page * pagination.limit, pagination.total);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white px-5 py-4 shadow-2xs">
        <div>
          <h1 className="text-lg font-bold text-slate-900">Orders</h1>
          <p className="text-xs text-slate-500">
            Manage, search, and update customer laundry orders
          </p>
        </div>
        <Button as={Link} to="/orders/new" className="min-h-9 px-4 text-sm">
          + New Order
        </Button>
      </div>

      <Alert>{error}</Alert>

      <div className="rounded-2xl border border-slate-200/90 bg-white shadow-2xs">
        <div className="flex flex-col gap-3 p-5 pb-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            {["All", ...STATUSES].map((s) => {
              const active = statusFilter === s;
              return (
                <button
                  key={s}
                  type="button"
                  onClick={() => {
                    setStatusFilter(s);
                    setPage(1);
                  }}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                    active
                      ? "bg-brand-600 text-white"
                      : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {s === "All" ? "All Statuses" : s}
                </button>
              );
            })}
          </div>

          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search Order ID or Customer..."
            className="min-h-9 w-full rounded-lg border border-slate-200 bg-[#f8fafc] px-3 text-sm outline-none focus:border-brand-500 focus:bg-white sm:w-64"
          />
        </div>

        <div className="overflow-x-auto px-5">
          <table className="w-full text-left text-sm">
            <thead className="rounded-lg bg-slate-50 text-xs font-semibold text-slate-500">
              <tr>
                <th className="rounded-l-lg px-4 py-3">Order ID</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Collection Date</th>
                <th className="px-4 py-3 text-right">Total Price</th>
                <th className="rounded-r-lg px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading && (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-8 text-center text-sm text-slate-500"
                  >
                    Loading orders...
                  </td>
                </tr>
              )}
              {!loading && orders.length === 0 && (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-8 text-center text-sm text-slate-500"
                  >
                    No orders found.
                  </td>
                </tr>
              )}
              {!loading &&
                orders.map((order) => (
                  <tr key={order.order_id} className="hover:bg-slate-50/70">
                    <td className="whitespace-nowrap px-4 py-3.5 font-semibold text-brand-700">
                      {order.order_code}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-50 text-[11px] font-bold text-brand-700">
                          {getInitials(order.customer_name)}
                        </span>
                        <span className="font-medium text-slate-900">
                          {order.customer_name}
                        </span>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-slate-600">
                      {order.customer_phone}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5">
                      <select
                        value={order.status}
                        disabled={updatingId === order.order_id}
                        onChange={(e) =>
                          handleStatusChange(order.order_id, e.target.value)
                        }
                        aria-label={`Status for ${order.order_code}`}
                        className="rounded-lg border border-slate-200 bg-[#f8fafc] px-2.5 py-1 text-xs font-semibold text-slate-800 outline-none focus:border-brand-500"
                      >
                        {STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-slate-700">
                      {formatDate(order.collection_date)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right font-semibold text-slate-900">
                      Rs. {order.total_amount}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => setSelectedOrderId(order.order_id)}
                          className="text-sm font-semibold text-brand-600 hover:underline"
                        >
                          View
                        </button>
                        <button
                          type="button"
                          disabled={deletingId === order.order_id}
                          onClick={() => handleDelete(order.order_id)}
                          className="text-sm font-semibold text-rose-600 hover:underline disabled:opacity-40"
                        >
                          {deletingId === order.order_id ? "..." : "Delete"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>

        <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-100 px-5 py-3 text-xs text-slate-500 sm:flex-row">
          <span>
            Showing {startIdx} to {endIdx} of {pagination.total} orders
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={pagination.page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-lg border border-slate-200 px-3 py-1 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
            >
              Prev
            </button>
            <span className="px-2 font-semibold text-slate-700">
              Page {pagination.page} of {pagination.totalPages}
            </span>
            <button
              type="button"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() =>
                setPage((p) => Math.min(pagination.totalPages, p + 1))
              }
              className="rounded-lg border border-slate-200 px-3 py-1 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
            >
              Next
            </button>
          </div>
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
