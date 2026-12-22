import { api } from "./client";

export function uploadAvatar(formData) {
  return api("/profile/avatar", { method: "PUT", body: formData });
}

export function removeAvatar() {
  return api("/profile/avatar", { method: "DELETE" });
}

export function uploadDocument(formData) {
  return api("/profile/document", { method: "PUT", body: formData });
}
