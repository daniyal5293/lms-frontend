import { normalizeUser, type ApiErrorData } from "@/src/lib/types";

// The deployed Azure API; set NEXT_PUBLIC_API_BASE_URL (e.g. in .env.local) to use another, such as a local backend
const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "https://tcflmsapiv1-hmcfd9fgfxfafrcc.westus3-01.azurewebsites.net";

export class ApiError extends Error {
  status: number;
  details?: ApiErrorData;

  constructor(message: string, status: number, details?: ApiErrorData) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
  }
}

const AUTH_TOKEN_KEY = "lms_access_token";
const USER_KEY = "lms_user";
const SESSION_COOKIE = "lms_session";

export function getStoredAccessToken() {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(AUTH_TOKEN_KEY);
}

export function storeAuthSession(accessToken: string, user: unknown) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(AUTH_TOKEN_KEY, accessToken);
  window.localStorage.setItem(USER_KEY, JSON.stringify(user));
  document.cookie = `${SESSION_COOKIE}=1; Path=/; SameSite=Lax`;
}

export function clearAuthSession() {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(AUTH_TOKEN_KEY);
  window.localStorage.removeItem(USER_KEY);
  document.cookie = `${SESSION_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax`;
}

export function getStoredUser() {
  if (typeof window === "undefined") return null;

  const payload = window.localStorage.getItem(USER_KEY);
  if (!payload) return null;

  try {
    return normalizeUser(JSON.parse(payload));
  } catch {
    return null;
  }
}

export function buildApiUrl(path: string) {
  const base = API_BASE_URL.replace(/\/$/, "");
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${base}${normalizedPath}`;
}

function shortStatusMessage(status: number) {
  if (status === 400) return "The information could not be accepted.";
  if (status === 401) return "Invalid ID or password.";
  if (status === 403) return "You do not have permission to do that.";
  if (status === 404) return "That item was not found.";
  if (status === 409) return "This conflicts with something already saved.";
  if (status >= 500) return "Something went wrong. Please try again.";
  return "The request could not be completed.";
}

function payloadMessage(payload: unknown) {
  if (typeof payload === "string" && payload.trim()) return payload.trim();
  if (Array.isArray(payload)) {
    const first = payload.find((item) => typeof item === "string" && item.trim());
    return typeof first === "string" ? first.trim() : "";
  }
  if (!payload || typeof payload !== "object") return "";
  const details = payload as ApiErrorData;
  return (details.Message ?? details.message ?? "").trim();
}

function normalizeError(status: number, payload: unknown, fallback: string) {
  const details = (payload && typeof payload === "object" && !Array.isArray(payload) ? payload : {}) as ApiErrorData;
  const ownMessage = payloadMessage(payload);
  const message = ownMessage && !ownMessage.includes("traceId") ? ownMessage : fallback || shortStatusMessage(status);

  return new ApiError(message, status, details);
}

export async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredAccessToken();
  const isLoginRequest = path === "/api/auth/login";
  const isRegisterRequest = path === "/api/auth/register";
  const isPasswordResetRequest = path === "/api/auth/send-reset-code" || path === "/api/auth/verify-and-reset" || path === "/api/auth/send-reset-link" || path === "/api/auth/reset-password";
  const isLogoutRequest = path === "/api/auth/logout";
  const shouldAttachToken = !isLoginRequest && !isRegisterRequest && !isPasswordResetRequest;
  const shouldRefreshOnUnauthorized = !isLoginRequest && !isRegisterRequest && !isPasswordResetRequest && !isLogoutRequest;

  const headers = new Headers(options.headers ?? {});
  headers.set("Accept", "application/json");

  if (!(options.body instanceof FormData) && !headers.has("Content-Type") && options.body) {
    headers.set("Content-Type", "application/json");
  }

  if (token && shouldAttachToken && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const requestInit: RequestInit = {
    ...options,
    headers,
    credentials: options.credentials ?? "include",
  };

  let response = await fetch(buildApiUrl(path), requestInit);

  if (response.status === 401 && shouldRefreshOnUnauthorized && !headers.has("X-Refresh-Attempt")) {
    try {
      await refreshAccessToken();
      const retryHeaders = new Headers(headers);
      retryHeaders.set("Authorization", `Bearer ${getStoredAccessToken() ?? ""}`);
      retryHeaders.set("X-Refresh-Attempt", "true");
      response = await fetch(buildApiUrl(path), {
        ...requestInit,
        headers: retryHeaders,
      });
    } catch {
      throw new ApiError("Your session expired. Please sign in again.", 401);
    }
  }

  const contentType = response.headers.get("content-type") ?? "";
  const isJson = contentType.includes("json");
  const payload = isJson ? await response.json().catch(() => null) : await response.text();

  if (!response.ok) {
    const message =
      response.status === 401 && shouldRefreshOnUnauthorized
        ? "Your session expired. Please sign in again."
        : response.status === 401
          ? "Invalid ID or password."
        : response.status === 403
          ? "You do not have permission to perform this action."
          : response.status === 404
            ? "The requested resource was not found."
            : response.status >= 500
              ? "Something went wrong. Please try again."
              : "Request failed.";

    throw normalizeError(response.status, payload, message);
  }

  if (response.status === 204 || payload === "") {
    return undefined as T;
  }

  return payload as T;
}

export async function apiDownload(path: string) {
  const token = getStoredAccessToken();
  const headers = new Headers({ Accept: "application/octet-stream" });
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const response = await fetch(buildApiUrl(path), {
    method: "GET",
    headers,
    credentials: "include",
  });

  if (!response.ok) {
    throw new ApiError("Unable to export students.", response.status);
  }

  return {
    blob: await response.blob(),
    filename: response.headers.get("content-disposition")?.match(/filename\*?=(?:UTF-8''|\"?)([^\";]+)/i)?.[1] ?? "students.xlsx",
  };
}

export async function refreshAccessToken() {
  const response = await fetch(buildApiUrl("/api/auth/refresh"), {
    method: "POST",
    credentials: "include",
    headers: { Accept: "application/json" },
  });

  if (!response.ok) {
    clearAuthSession();
    throw new ApiError("Unable to refresh your session.", response.status);
  }

  const payload = (await response.json()) as {
    AccessToken?: string;
    accessToken?: string;
    User?: unknown;
    user?: unknown;
  };
  const accessToken = payload.AccessToken ?? payload.accessToken;

  if (!accessToken) {
    clearAuthSession();
    throw new ApiError("The server did not return a new access token.", 401);
  }

  storeAuthSession(accessToken, payload.User ?? payload.user ?? getStoredUser());
  return accessToken;
}

export function getApiBaseUrl() {
  return API_BASE_URL;
}
