export function uploadUrl(path) {
  const base = (
    import.meta.env.VITE_UPLOADS_URL || "http://localhost:8000/uploads"
  ).replace(/\/+$/, "");
  return `${base}/${path}`;
}
