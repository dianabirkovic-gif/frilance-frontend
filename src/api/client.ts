import type { AccessMatrix, Role } from "./auth";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;
const TOKEN_STORAGE_KEY = "frilanceos.accessToken";
const USER_STORAGE_KEY = "frilanceos.user";

export interface StoredUser {
  fullName: string;
  role: Role;
  access: AccessMatrix;
}

export function getStoredAccessToken(): string | null {
  return window.localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setStoredAccessToken(token: string | null): void {
  if (token) {
    window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

/**
 * A user stored before section grants existed has no `access` and nothing
 * sensible to fall back on — treating a missing matrix as "everything" would
 * flash tabs the member can't open, as "nothing" would flash an empty nav.
 * Discarding it lets `AuthProvider`'s `/auth/me` refresh fill it in from the
 * backend instead.
 */
export function getStoredUser(): StoredUser | null {
  const raw = window.localStorage.getItem(USER_STORAGE_KEY);
  if (!raw) return null;
  const parsed = JSON.parse(raw) as StoredUser;
  return parsed.access ? parsed : null;
}

export function setStoredUser(user: StoredUser | null): void {
  if (user) {
    window.localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
  } else {
    window.localStorage.removeItem(USER_STORAGE_KEY);
  }
}

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    /** The backend's English prose. For developers and logs — never render it raw. */
    message: string,
    /**
     * A stable machine-readable tag for errors the user is meant to read, so
     * the UI can say them in the user's own language. Null for the ones nobody
     * has needed to localize; see `i18n/apiErrorMessage.ts`.
     */
    public readonly code: string | null = null,
    /** Field-level validation messages, already localized by the backend's validator. */
    public readonly details: string[] = [],
  ) {
    super(message);
    this.name = "ApiError";
  }
}

interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  auth?: boolean;
}

/**
 * Thin fetch wrapper: injects the bearer token, parses JSON, and turns a
 * non-2xx response into an `ApiError` that TanStack Query surfaces as
 * `error`. Every API module (auth.ts, dashboard.ts, ...) should go through
 * this rather than calling `fetch` directly — see frontend CLAUDE.md
 * "Data fetching conventions".
 */
export async function apiRequest<TResponse>(path: string, options: RequestOptions = {}): Promise<TResponse> {
  const { method = "GET", body, auth = true } = options;

  const headers: Record<string, string> = {};
  // A FormData body is sent as-is: the browser must set the multipart boundary
  // itself, so a hand-written Content-Type here would break the upload.
  const isFormData = body instanceof FormData;
  if (body !== undefined && !isFormData) {
    headers["Content-Type"] = "application/json";
  }
  if (auth) {
    const token = getStoredAccessToken();
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : isFormData ? body : JSON.stringify(body),
  });

  if (!response.ok) {
    const errorBody = await response.json().catch(() => null);
    throw new ApiError(
      response.status,
      errorBody?.message ?? response.statusText,
      errorBody?.code ?? null,
      errorBody?.details ?? [],
    );
  }

  // 204, or any success the server sent with an explicitly empty body (a bare
  // `ResponseEntity.ok().build()`), has nothing to parse — `response.json()`
  // would throw on it and turn a success into an error.
  if (response.status === 204 || response.headers.get("Content-Length") === "0") {
    return undefined as TResponse;
  }

  return (await response.json()) as TResponse;
}

/**
 * A protected binary — a download behind the bearer token, which a plain
 * `<a href>` cannot send. Same error mapping as `apiRequest`.
 */
export async function apiRequestBlob(path: string): Promise<Blob> {
  const token = getStoredAccessToken();
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!response.ok) {
    const errorBody = await response.json().catch(() => null);
    throw new ApiError(
      response.status,
      errorBody?.message ?? response.statusText,
      errorBody?.code ?? null,
      errorBody?.details ?? [],
    );
  }
  return response.blob();
}
