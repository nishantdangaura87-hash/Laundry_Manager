import { api } from "./client";

export function getClothingTypes() {
  return api("/clothing-types");
}

export function createClothingType(payload) {
  return api("/clothing-types", { method: "POST", body: payload });
}

export function updateClothingType(id, payload) {
  return api(`/clothing-types/${id}`, { method: "PUT", body: payload });
}

export function deleteClothingType(id) {
  return api(`/clothing-types/${id}`, { method: "DELETE" });
}
