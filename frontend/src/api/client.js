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

export async function downloadFile(path, filename) {
  const response = await fetch(apiUrl(path), { credentials: "include" });
  if (response.status === 401) {
    throw Error("Session expired. Please sign in again.");
  }
  if (!response.ok) {
    let message = `Download failed (${response.status})`;
    const contentType = response.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
      try {
        const body = await response.json();
        if (body?.error) message = body.error;
      } catch {
        // Keep status-based message
      }
    }
    throw Error(message);
  }
  const contentType = response.headers.get("content-type") || "";
  if (contentType.includes("text/html")) {
    throw Error(
      "Backend API returned HTML instead of a file. Check VITE_API_URL in your deployment settings.",
    );
  }
  const blob = await response.blob();
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(objectUrl), 10_000);
}

export function createStaffEvents() {
  return new EventSource(
    apiUrl("staff/events"),
    API_BASE ? { withCredentials: true } : undefined,
  );
}
