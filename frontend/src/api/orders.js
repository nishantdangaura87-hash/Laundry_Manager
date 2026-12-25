import { api } from "./client";

export function getDashboard() {
  return api("/dashboard");
}

export function getOrders({
  search = "",
  status = "",
  date = "",
  overdue = false,
  page = 1,
  limit = 5,
} = {}) {
  const params = new URLSearchParams();
  if (search.trim()) params.set("search", search.trim());
  if (status && status !== "All") params.set("status", status);
  if (date) params.set("date", date);
  if (overdue) params.set("overdue", "true");
  params.set("page", String(page));
  params.set("limit", String(limit));
  return api(`/orders?${params.toString()}`);
}

export function getCollectionQueue({ overdue = false, search = "" } = {}) {
  const params = new URLSearchParams();
  if (overdue) params.set("overdue", "true");
  if (search.trim()) params.set("search", search.trim());
  const qs = params.toString();
  return api(`/orders/collection${qs ? `?${qs}` : ""}`);
}

export function getOrderById(idOrCode) {
  return api(`/orders/${encodeURIComponent(idOrCode)}`);
}

export function createOrder(payload) {
  return api("/orders", { method: "POST", body: payload });
}

export function updateOrderStatus(idOrCode, status) {
  return api(`/orders/${encodeURIComponent(idOrCode)}/status`, {
    method: "PATCH",
    body: { status },
  });
}

export function collectOrder(idOrCode) {
  return api(`/orders/${encodeURIComponent(idOrCode)}/collect`, {
    method: "PATCH",
  });
}

export function deleteOrder(idOrCode) {
  return api(`/orders/${encodeURIComponent(idOrCode)}`, {
    method: "DELETE",
  });
}
