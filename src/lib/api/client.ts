
export const API_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ?? "";

export const isMock = !API_URL;

export const delay = (ms = 500) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));

const TOKEN = "researchmate_token";

export const setToken = (token: string) =>
  sessionStorage.setItem(TOKEN, token);

export const clearToken = () =>
  sessionStorage.removeItem(TOKEN);

export class ApiError extends Error {
  constructor(message: string, public status: number) {
    super(message);
    this.name = "ApiError";
  }
}
export async function request<T>(path: string, init: RequestInit = {}, asBlob = false): Promise<T> {
  const headers = new Headers(init.headers);

  const token = sessionStorage.getItem(TOKEN);

  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  let res: Response;

  try {
    res = await fetch(`${API_URL}${path}`, {
      ...init,
      headers,
      credentials: "include",
    });
  } catch {
    throw new ApiError(
      "Cannot reach the server. Check that the API is running.",
      0
    );
  }

  if (!res.ok) {
    const detail = (await res.json().catch(() => null))?.detail;

    if (res.status === 401 && !path.startsWith("/auth/")) {
      clearToken();
      window.location.assign("/auth");
    }

    throw new ApiError(
      typeof detail === "string"
        ? detail
        : `Request failed (${res.status})`,
      res.status
    );
  }
  return (res.status === 204 ? undefined : asBlob ? await res.blob() : await res.json()) as T;
}

export const json = (body: unknown): RequestInit => ({
  method: "POST",
  headers: {
    "Content-Type": "application/json",
  },
  body: JSON.stringify(body),
});
