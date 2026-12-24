const API_URL = (import.meta.env.VITE_API_URL ?? "")
  .replace(/\/+$/, "")
  .replace(/\/api$/, "");

export async function api(path, { method = "GET", body } = {}) {
  let response;
  const isFormData = body instanceof FormData;

  try {
    response = await fetch(`${API_URL}/api${path}`, {
      method,
      credentials: "include",
      headers:
        body && !isFormData ? { "Content-Type": "application/json" } : undefined,
      body: body ? (isFormData ? body : JSON.stringify(body)) : undefined,
    });
  } catch {
    throw new Error("Cannot reach the server. Is the backend running?");
  }

  let data;

  try {
    data = await response.json();
  } catch {
    // Response is not valid JSON
  }

  if (!response.ok) {
    const error = new Error(data?.message || "Something went wrong");
    error.status = response.status;
    error.data = data;
    if (data?.conflict) {
      error.conflict = data.conflict;
    }
    throw error;
  }

  return data;
}
