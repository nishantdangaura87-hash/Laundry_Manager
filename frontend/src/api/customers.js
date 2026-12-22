import { api } from "./client";

export function getCustomers(search = "") {
  const qs = search.trim() ? `?search=${encodeURIComponent(search.trim())}` : "";
  return api(`/customers${qs}`);
}

export function createCustomer(payload) {
  return api("/customers", { method: "POST", body: payload });
}

export function updateCustomer(id, payload) {
  return api(`/customers/${id}`, { method: "PUT", body: payload });
}

export function deleteCustomer(id) {
  return api(`/customers/${id}`, { method: "DELETE" });
}
