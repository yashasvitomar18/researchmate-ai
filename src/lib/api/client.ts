export const API_URL = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ?? "";
export const isMock = !API_URL;
export const delay = (ms = 500) => new Promise<void>((r) => setTimeout(r, ms));
const TOKEN = "researchmate_token";
// sessionStorage clears with the tab; an httpOnly cookie would be safer against XSS
export const setToken = (token: string) => sessionStorage.setItem(TOKEN, token);
export const clearToken = () => sessionStorage.removeItem(TOKEN);
export class ApiError extends Error {
  constructor(message: string, public status: number) { super(message); }
}
export async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  const token = sessionStorage.getItem(TOKEN);
  if (token) headers.set("Authorization", `Bearer ${token}`);
  const res = await fetch(`${API_URL}${path}`, { ...init, headers }).catch(() => { throw new ApiError("Cannot reach the server. Check that the API is running.", 0); });
  if (!res.ok) {
    const detail = (await res.json().catch(() => null))?.detail;
    // full reload on purpose: drops all in-memory user data
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    if (res.status === 401 && !path.startsWith("/auth/")) { clearToken(); window.location.assign("/auth"); }
    throw new ApiError(typeof detail === "string" ? detail : `Request failed (${res.status})`, res.status);
  }
  return (res.status === 204 ? undefined : await res.json()) as T;
}
export const json = (body: unknown): RequestInit => ({ method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
