import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Button from "../components/ui/Button";
import Alert from "../components/ui/Alert";
import { OverdueFlag } from "../components/ui/StatusBadge";
import ConfirmDialog from "../components/ui/ConfirmDialog";
import OrderDetailModal from "../components/orders/OrderDetailModal";
import { deleteOrder, getOrders, updateOrderStatus } from "../api/orders";
import { useAuth } from "../hooks/useAuth";
import { formatCalendarDate, getDaysOverdue } from "../utils/dates";

const STATUSES = ["Received", "Washing", "Ready", "Collected"];

export default function Orders() {
  const { isOwner } = useAuth();
  const [orders, setOrders] = useState([]);
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: 5,
    totalPages: 1,
  });
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [dateFilter, setDateFilter] = useState("");
  const [overdueOnly, setOverdueOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [selectedOrderId, setSelectedOrderId] = useState(null);

  const [pendingStatusChange, setPendingStatusChange] = useState(null);
  const [pendingDeleteOrder, setPendingDeleteOrder] = useState(null);

  const fetchOrders = useCallback(
    async (targetPage = page) => {
      try {
        const data = await getOrders({
          search,
          status: statusFilter,
          date: dateFilter,
          overdue: overdueOnly,
          page: targetPage,
          limit: 5,
        });
        setOrders(data.orders ?? []);
        setPagination(
          data.pagination ?? { total: 0, page: 1, limit: 5, totalPages: 1 },
        );
        setError("");
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    },
    [search, statusFilter, dateFilter, overdueOnly, page],
  );

  useEffect(() => {
    let active = true;
    getOrders({
      search,
      status: statusFilter,
      date: dateFilter,
      overdue: overdueOnly,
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
  }, [search, statusFilter, dateFilter, overdueOnly, page]);

  async function confirmStatusChange() {
    if (!pendingStatusChange) return;
    const { order, nextStatus } = pendingStatusChange;
    setBusyId(order.order_id);
    setError("");
    setNotice("");
    try {
      const res = await updateOrderStatus(order.order_id, nextStatus);
      setOrders((prev) =>
        prev.map((o) => (o.order_id === order.order_id ? res.order : o)),
      );
      setNotice(
        order.status === "Collected" && nextStatus !== "Collected"
          ? `Order ${order.order_code} moved to ${nextStatus} and actual collection date cleared.`
          : `Order ${order.order_code} status updated to ${nextStatus}.`,
      );
      setPendingStatusChange(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  async function confirmDeleteOrder() {
    if (!pendingDeleteOrder) return;
    const order = pendingDeleteOrder;
    setBusyId(order.order_id);
    setError("");
    setNotice("");
    try {
      await deleteOrder(order.order_id);
      const nextPage = orders.length === 1 && page > 1 ? page - 1 : page;
      setPendingDeleteOrder(null);
      setNotice(`Order ${order.order_code} deleted.`);
      if (nextPage !== page) {
        setPage(nextPage);
      } else {
        await fetchOrders(nextPage);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  function clearFilters() {
    setSearch("");
    setStatusFilter("All");
    setDateFilter("");
    setOverdueOnly(false);
    setPage(1);
  }

  const hasActiveFilters =
    Boolean(search.trim()) ||
    statusFilter !== "All" ||
    Boolean(dateFilter) ||
    overdueOnly;

  const startIdx =
    pagination.total === 0 ? 0 : (pagination.page - 1) * pagination.limit + 1;
  const endIdx = Math.min(pagination.page * pagination.limit, pagination.total);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
            Orders
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage and track customer laundry orders
          </p>
        </div>
        <Button as={Link} to="/orders/new">
          + New Order
        </Button>
      </div>

      <Alert>{error}</Alert>
      <Alert type="success">{notice}</Alert>

      <div className="rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 lg:flex-row lg:items-center lg:justify-between">
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search Order ID, Customer, or Phone..."
            className="min-h-10 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 text-sm outline-none focus:border-brand-600 focus:bg-white lg:max-w-xs"
          />

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by status"
              className="min-h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-700 outline-none focus:border-brand-600"
            >
              <option value="All">All Statuses</option>
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>

            <div className="flex flex-wrap items-center gap-1.5">
              <label
                htmlFor="orders-collection-date"
                className="text-xs font-medium text-slate-600"
              >
                Collection date
              </label>
              <input
                id="orders-collection-date"
                type="date"
                value={dateFilter}
                onChange={(e) => {
                  setDateFilter(e.target.value);
                  setPage(1);
                }}
                className="min-h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-700 outline-none focus:border-brand-600"
              />
              {dateFilter && (
                <button
                  type="button"
                  onClick={() => {
                    setDateFilter("");
                    setPage(1);
                  }}
                  aria-label="Clear collection date filter"
                  className="min-h-10 rounded-lg border border-slate-200 px-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Clear date
                </button>
              )}
            </div>

            <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={overdueOnly}
                onChange={(e) => {
                  setOverdueOnly(e.target.checked);
                  setPage(1);
                }}
                className="h-4 w-4 rounded border-slate-300 accent-brand-600"
              />
              <span>Overdue only</span>
            </label>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="min-h-10 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3">Order ID</th>
                <th className="px-5 py-3">Customer</th>
                <th className="px-5 py-3">Phone</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Collection Date</th>
                <th className="px-5 py-3 text-right">Total Price</th>
                <th className="px-5 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading && (
                <tr>
                  <td
                    colSpan={7}
                    className="px-5 py-8 text-center text-sm text-slate-500"
                  >
                    Loading orders...
                  </td>
                </tr>
              )}
              {!loading && orders.length === 0 && (
                <tr>
                  <td
                    colSpan={7}
                    className="px-5 py-8 text-center text-sm text-slate-500"
                  >
                    No orders found.
                  </td>
                </tr>
              )}
              {!loading &&
                orders.map((order) => {
                  const daysOverdue = getDaysOverdue(order);
                  return (
                    <tr key={order.order_id} className="hover:bg-slate-50">
                      <td className="whitespace-nowrap px-5 py-3.5 font-semibold text-brand-700">
                        {order.order_code}
                      </td>
                      <td className="px-5 py-3.5 font-medium text-slate-900">
                        {order.customer_name}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-slate-600">
                        {order.customer_phone}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <select
                            value={order.status}
                            disabled={busyId === order.order_id}
                            onChange={(e) => {
                              const nextStatus = e.target.value;
                              if (nextStatus !== order.status) {
                                setPendingStatusChange({ order, nextStatus });
                              }
                            }}
                            aria-label={`Change status for ${order.order_code}`}
                            className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-700 outline-none focus:border-brand-600"
                          >
                            {STATUSES.map((s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                          </select>
                          <OverdueFlag daysOverdue={daysOverdue} />
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-slate-700">
                        <p>{formatCalendarDate(order.collection_date)}</p>
                        {order.status === "Collected" && (
                          <p className="text-xs text-slate-500">
                            Actual:{" "}
                            {order.actual_collection_date
                              ? formatCalendarDate(order.actual_collection_date)
                              : "Not recorded"}
                          </p>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-right font-semibold text-slate-900">
                        Rs. {order.total_amount}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => setSelectedOrderId(order.order_id)}
                            className="text-sm font-semibold text-brand-700 hover:underline"
                          >
                            View
                          </button>
                          {isOwner && (
                            <button
                              type="button"
                              disabled={busyId === order.order_id}
                              onClick={() => setPendingDeleteOrder(order)}
                              className="text-sm font-semibold text-red-600 hover:underline disabled:opacity-40"
                            >
                              Delete
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>

        <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-200 px-5 py-3 text-xs text-slate-500 sm:flex-row">
          <span>
            Showing {startIdx} to {endIdx} of {pagination.total} orders
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={pagination.page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-lg border border-slate-200 px-3 py-1 font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-40"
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
              className="rounded-lg border border-slate-200 px-3 py-1 font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-40"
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

      <ConfirmDialog
        open={Boolean(pendingStatusChange)}
        title="Confirm Status Change"
        message={
          pendingStatusChange
            ? pendingStatusChange.order.status === "Collected" &&
              pendingStatusChange.nextStatus !== "Collected"
              ? `Order ${pendingStatusChange.order.order_code} is currently Collected. Moving it back to ${pendingStatusChange.nextStatus} will clear its recorded actual collection date. Continue?`
              : `Change order ${pendingStatusChange.order.order_code} status from ${pendingStatusChange.order.status} to ${pendingStatusChange.nextStatus}?`
            : ""
        }
        confirmLabel="Update Status"
        busy={Boolean(pendingStatusChange && busyId === pendingStatusChange.order.order_id)}
        onConfirm={confirmStatusChange}
        onCancel={() => setPendingStatusChange(null)}
      />

      <ConfirmDialog
        open={Boolean(pendingDeleteOrder)}
        title="Delete Order"
        message={
          pendingDeleteOrder
            ? `Are you sure you want to permanently delete order ${pendingDeleteOrder.order_code} for ${pendingDeleteOrder.customer_name}?`
            : ""
        }
        confirmLabel="Delete Order"
        confirmVariant="danger"
        busy={Boolean(pendingDeleteOrder && busyId === pendingDeleteOrder.order_id)}
        onConfirm={confirmDeleteOrder}
        onCancel={() => setPendingDeleteOrder(null)}
      />
    </div>
  );
}
