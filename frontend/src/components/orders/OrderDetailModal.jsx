import { useEffect, useState } from "react";
import { getOrderById } from "../../api/orders";
import StatusBadge, { OverdueFlag } from "../ui/StatusBadge";
import Alert from "../ui/Alert";
import { formatCalendarDate, getDaysOverdue } from "../../utils/dates";

export default function OrderDetailModal({ orderId, onClose }) {
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!orderId) return;
    let cancelled = false;
    getOrderById(orderId)
      .then((data) => {
        if (!cancelled) setOrder(data.order);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [orderId]);

  if (!orderId) return null;

  const daysOverdue = order ? getDaysOverdue(order) : 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-slate-200 bg-white p-6 shadow-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-slate-200 pb-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-brand-700">
              Order Details
            </p>
            <h2 className="mt-1 text-xl font-bold text-slate-900">
              {order ? order.order_code : `Order #${orderId}`}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-3 py-1 text-sm font-semibold text-slate-600 hover:bg-slate-100"
          >
            Close
          </button>
        </div>

        <div className="mt-4">
          {loading && <p className="text-sm text-slate-600">Loading order...</p>}
          <Alert>{error}</Alert>

          {order && (
            <div className="space-y-5">
              <div className="grid gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2">
                <div>
                  <p className="text-xs text-slate-500">Customer</p>
                  <p className="font-semibold text-slate-900">
                    {order.customer_name}
                  </p>
                  <p className="text-sm text-slate-600">{order.customer_phone}</p>
                  {order.customer_address && (
                    <p className="mt-0.5 text-xs text-slate-500">
                      {order.customer_address}
                    </p>
                  )}
                </div>
                <div className="space-y-1 sm:text-right">
                  <div className="flex flex-wrap items-center gap-1.5 sm:justify-end">
                    <StatusBadge status={order.status} />
                    <OverdueFlag daysOverdue={daysOverdue} />
                  </div>
                  <p className="pt-1 text-xs text-slate-600">
                    Order Date: {formatCalendarDate(order.order_date)}
                  </p>
                  <p className="text-xs text-slate-600">
                    Expected Collection Date:{" "}
                    {formatCalendarDate(order.collection_date)}
                  </p>
                  {order.status === "Collected" && (
                    <p className="text-xs font-medium text-emerald-700">
                      Actual Collection Date:{" "}
                      {order.actual_collection_date
                        ? formatCalendarDate(order.actual_collection_date)
                        : "Not recorded"}
                    </p>
                  )}
                  {order.rack_location && (
                    <p className="text-xs text-slate-500">
                      Rack: {order.rack_location}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Clothing Items
                </h3>
                <div className="mt-2 overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                      <tr>
                        <th className="px-3 py-2">Type</th>
                        <th className="px-3 py-2">Qty</th>
                        <th className="px-3 py-2">Colour</th>
                        <th className="px-3 py-2">Notes</th>
                        <th className="px-3 py-2 text-right">Price (Rs.)</th>
                        <th className="px-3 py-2 text-right">Subtotal</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(order.items ?? []).map((item) => (
                        <tr key={item.item_id}>
                          <td className="px-3 py-2 font-medium text-slate-900">
                            {item.type_name}
                          </td>
                          <td className="px-3 py-2 text-slate-700">
                            {item.quantity}
                          </td>
                          <td className="px-3 py-2 text-slate-600">
                            {item.colour || "—"}
                          </td>
                          <td className="px-3 py-2 text-slate-600">
                            {item.notes || "—"}
                          </td>
                          <td className="px-3 py-2 text-right text-slate-600">
                            {item.unit_price}
                          </td>
                          <td className="px-3 py-2 text-right font-semibold text-slate-900">
                            Rs. {item.subtotal}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-slate-200 pt-4">
                <span className="text-sm text-slate-600">Total Amount</span>
                <span className="text-xl font-bold text-slate-900">
                  Rs. {order.total_amount}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
