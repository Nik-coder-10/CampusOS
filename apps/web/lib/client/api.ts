/** Browser helper that attaches the double-submit CSRF token to mutations. */
export async function apiFetch(url: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);
  const cookie = document.cookie
    .split("; ")
    .find((entry) => entry.startsWith("campusos_csrf="))
    ?.split("=")[1];
  if (cookie) headers.set("x-csrf-token", decodeURIComponent(cookie));
  if (init.body && !(init.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  return fetch(url, { ...init, headers, credentials: "same-origin" });
}
