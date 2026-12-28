const API_BASE = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

export function apiUrl(path) {
  return `${API_BASE}/api/${path.replace(/^\//, "")}`;
}

export async function api(path, data) {
  const response = await fetch(
    apiUrl(path),
    data !== undefined
      ? {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json", "X-Kesari": "1" },
          body: JSON.stringify(data),
        }
      : {
          credentials: "include",
        },
  );
  if (response.status === 401) return null;

  let body = null;
  const contentType = response.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    try {
      body = await response.json();
    } catch {
      body = null;
    }
  }

  if (!response.ok) {
    const err = Error(body?.error || `Server error (${response.status})`);
    err.status = response.status;
    if (typeof body?.retryAfter === "number") {
      err.retryAfter = body.retryAfter;
    }
    throw err;
  }
  if (body === null) {
    const err = Error(`Server error (${response.status})`);
    err.status = response.status;
    throw err;
  }
  return body;
}

export function createStaffEvents() {
  return new EventSource(
    apiUrl("staff/events"),
    API_BASE ? { withCredentials: true } : undefined,
  );
}
