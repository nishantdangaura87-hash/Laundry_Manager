import { api } from "./client";

export function getAdminUsers() {
  return api("/admin/users");
}

export function updateAdminUser(id, payload) {
  return api(`/admin/users/${id}`, { method: "PATCH", body: payload });
}

export function deleteAdminUser(id) {
  return api(`/admin/users/${id}`, { method: "DELETE" });
}
