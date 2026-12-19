// Small wrapper around fetch for the SmartPower Flask API.
const BASE = import.meta.env.VITE_API_URL || "";

async function request(path, method = "GET", body) {
  let response;
  try {
    response = await fetch(`${BASE}/api${path}`, {
      method,
      headers: { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new Error("Cannot reach the SmartPower server. Start it with: python api.py");
  }
  let data = null;
  try { data = await response.json(); } catch { /* empty body */ }
  if (!response.ok) {
    const error = new Error(data?.error || `Request failed (${response.status})`);
    error.conflict = Boolean(data?.conflict);
    throw error;
  }
  return data;
}

export const api = {
  get: (path) => request(path),
  post: (path, body = {}) => request(path, "POST", body),
  put: (path, body = {}) => request(path, "PUT", body),
  del: (path) => request(path, "DELETE"),
};
