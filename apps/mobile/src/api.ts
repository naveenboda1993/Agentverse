// Type-only imports: the shared package is never bundled into the app.
import type {
  ApiError,
  AppConfigResponse,
  RegisterDeviceRequest,
  RegisterDeviceResponse,
  ContactRequest,
  ContactResponse,
  HomeResponse,
  PostResponse,
  PostsResponse,
  ServiceResponse,
  ServicesResponse,
} from "@agentverse/shared";
import { API_URL } from "./config";

/** Public API. The mobile app never signs in, so no tokens are sent. */

export class ApiRequestError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public fieldErrors?: Record<string, string>
  ) {
    super(message);
  }
}

const TIMEOUT_MS = 15_000;

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      ...init,
      signal: controller.signal,
      headers: {
        Accept: "application/json",
        ...(init.body ? { "Content-Type": "application/json" } : {}),
      },
    });
  } catch {
    throw new ApiRequestError(0, "network", "Check your internet connection and try again.");
  } finally {
    clearTimeout(timer);
  }

  const data: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const err = data as Partial<ApiError> | null;
    throw new ApiRequestError(
      response.status,
      err?.code ?? "server_error",
      err?.error ?? "Something went wrong. Please try again.",
      err?.fieldErrors
    );
  }
  return data as T;
}

export const api = {
  home: () => request<HomeResponse>("/api/v1/home"),
  services: () => request<ServicesResponse>("/api/v1/services"),
  service: (slug: string) => request<ServiceResponse>(`/api/v1/services/${encodeURIComponent(slug)}`),
  posts: (page = 1, pageSize = 10) =>
    request<PostsResponse>(`/api/v1/posts?page=${page}&pageSize=${pageSize}`),
  post: (slug: string) => request<PostResponse>(`/api/v1/posts/${encodeURIComponent(slug)}`),
  contact: (body: ContactRequest) =>
    request<ContactResponse>("/api/v1/contact", { method: "POST", body: JSON.stringify(body) }),
  config: () => request<AppConfigResponse>("/api/v1/config"),
  registerDevice: (body: RegisterDeviceRequest) =>
    request<RegisterDeviceResponse>("/api/v1/devices", { method: "POST", body: JSON.stringify(body) }),
};

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Something went wrong. Please try again.";
}
