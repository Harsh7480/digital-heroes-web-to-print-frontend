import type { User } from "./types";

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1"
).replace(/\/+$/, "");
const SESSION_KEY = "dh_api_session";

function apiEndpoint(path: string): string {
  let route = path.startsWith("/") ? path : `/${path}`;
  const prefix = new URL(API_BASE_URL).pathname.replace(/\/+$/, "");
  if (prefix && (route === prefix || route.startsWith(`${prefix}/`))) {
    route = route.slice(prefix.length) || "/";
  }
  return `${API_BASE_URL}${route}`;
}

export function apiUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path;
  return apiEndpoint(path);
}

export interface StoredAuthSession {
  user: User;
}

interface ApiEnvelope<T> {
  success: boolean;
  data?: T;
  meta?: unknown;
  message?: string;
}

export interface ApiResponse<T> {
  data: T;
  meta?: unknown;
}

interface RequestOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  authenticated?: boolean;
}

export class ApiResponseError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

class ApiStatusError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

function isStoredAuthSession(value: unknown): value is StoredAuthSession {
  if (!value || typeof value !== "object") return false;
  const session = value as Partial<StoredAuthSession> & {
    accessToken?: unknown;
    refreshToken?: unknown;
  };
  if (session.accessToken !== undefined || session.refreshToken !== undefined) return false;
  return Boolean(
    session.user &&
      typeof session.user.id === "string" &&
      typeof session.user.email === "string"
  );
}

export function readAuthSession(): StoredAuthSession | null {
  if (typeof window === "undefined") return null;
  const raw = window.localStorage.getItem(SESSION_KEY);
  if (!raw) return null;

  try {
    const parsed: unknown = JSON.parse(raw);
    if (isStoredAuthSession(parsed)) return parsed;
  } catch (error) {
    console.warn("Could not read the saved account profile.", error);
  }

  window.localStorage.removeItem(SESSION_KEY);
  return null;
}

export function storeAuthSession(session: StoredAuthSession): void {
  if (typeof window === "undefined") {
    throw new Error("Cannot save an account profile outside the browser.");
  }
  window.localStorage.setItem(SESSION_KEY, JSON.stringify({ user: session.user }));
}

export function clearAuthSession(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(SESSION_KEY);
  window.dispatchEvent(new Event("dh:auth-expired"));
}

async function readEnvelope<T>(response: Response): Promise<ApiResponse<T>> {
  let envelope: ApiEnvelope<T>;
  try {
    envelope = (await response.json()) as ApiEnvelope<T>;
  } catch {
    throw new Error(`The backend returned an unreadable response (${response.status}).`);
  }

  if (!response.ok || envelope.success !== true || envelope.data === undefined) {
    throw new ApiResponseError(
      envelope.message || `Request failed (${response.status}).`,
      response.status
    );
  }
  return { data: envelope.data, meta: envelope.meta };
}

let refreshRequest: Promise<boolean> | null = null;

function refreshAuthSession(): Promise<boolean> {
  if (!refreshRequest) {
    refreshRequest = (async () => {
      const response = await fetch(`${API_BASE_URL}/auth/refresh-token`, {
        method: "POST",
        headers: { Accept: "application/json", "Content-Type": "application/json" },
        credentials: "include",
        body: "{}",
      });

      if (!response.ok) {
        clearAuthSession();
        return false;
      }

      await readEnvelope<{ refreshed: boolean }>(response);
      return true;
    })()
      .catch((error: unknown) => {
        clearAuthSession();
        console.error("Could not refresh the sign-in session.", error);
        return false;
      })
      .finally(() => {
        refreshRequest = null;
      });
  }
  return refreshRequest;
}

async function requestApi<T>(
  path: string,
  options: RequestOptions = {}
): Promise<ApiResponse<T>> {
  const { body, authenticated = true, headers: requestHeaders, ...requestOptions } = options;
  const sessionAtStart = readAuthSession();
  const send = () => {
    const headers = new Headers(requestHeaders);
    headers.set("Accept", "application/json");
    if (body !== undefined) headers.set("Content-Type", "application/json");

    return fetch(apiEndpoint(path), {
      ...requestOptions,
      credentials: "include",
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  };

  let response = await send();
  if (authenticated && response.status === 401 && sessionAtStart) {
    if (await refreshAuthSession()) {
      response = await send();
    } else {
      clearAuthSession();
    }
  }
  return readEnvelope<T>(response);
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {}
): Promise<T> {
  const response = await requestApi<T>(path, options);
  return response.data;
}

export async function apiRequestWithMeta<T>(
  path: string,
  options: RequestOptions = {}
): Promise<ApiResponse<T>> {
  return requestApi<T>(path, options);
}

export async function uploadFile<T>(
  path: string,
  file: File,
  onProgress?: (percent: number) => void,
  fields: Record<string, string> = {}
): Promise<T> {
  const sessionAtStart = readAuthSession();
  const send = () =>
    new Promise<T>((resolve, reject) => {
      const request = new XMLHttpRequest();
      const formData = new FormData();
      for (const [name, value] of Object.entries(fields)) {
        formData.append(name, value);
      }
      formData.append("file", file);
      request.open("POST", apiEndpoint(path));
      request.withCredentials = true;
      request.setRequestHeader("Accept", "application/json");
      request.upload.onprogress = (event) => {
        if (event.lengthComputable) {
          onProgress?.(Math.round((event.loaded / event.total) * 100));
        }
      };
      request.onerror = () => reject(new Error("The upload could not reach the server."));
      request.onabort = () => reject(new Error("The upload was cancelled."));
      request.onload = () => {
        let envelope: ApiEnvelope<T>;
        try {
          envelope = JSON.parse(request.responseText) as ApiEnvelope<T>;
        } catch {
          reject(new Error(`The backend returned an unreadable response (${request.status}).`));
          return;
        }
        if (request.status < 200 || request.status >= 300 || envelope.success !== true || envelope.data === undefined) {
          reject(new ApiStatusError(envelope.message || `Upload failed (${request.status}).`, request.status));
          return;
        }
        resolve(envelope.data);
      };
      request.send(formData);
    });

  try {
    return await send();
  } catch (error) {
    if (error instanceof ApiStatusError && error.status === 401 && sessionAtStart) {
      if (await refreshAuthSession()) return send();
      clearAuthSession();
    }
    throw error;
  }
}

export async function fetchPrivateFile(path: string): Promise<Blob> {
  const sessionAtStart = readAuthSession();
  const send = () =>
    fetch(apiEndpoint(path), {
      credentials: "include",
      headers: { Accept: "*/*" },
    });
  let response = await send();
  if (response.status === 401 && sessionAtStart && (await refreshAuthSession())) {
    response = await send();
  }
  if (!response.ok) {
    let message = `File request failed (${response.status}).`;
    try {
      const envelope = (await response.json()) as ApiEnvelope<unknown>;
      if (envelope.message) message = envelope.message;
    } catch {
      // The server may return a non-JSON error body.
    }
    throw new Error(message);
  }
  return response.blob();
}

export async function downloadPrivateFile(path: string, fileName: string): Promise<void> {
  const blob = await fetchPrivateFile(path);
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
