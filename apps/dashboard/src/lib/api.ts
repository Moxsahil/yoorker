/**
 * The Yoorker API, the only backend. In development Vite proxies /api to it (vite.config.ts), so
 * the session cookie stays same-origin; a deployed dashboard sets VITE_API_URL.
 */
export const API_BASE = import.meta.env.VITE_API_URL ?? "/api";

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly body?: unknown,
  ) {
    super(message);
  }
}

export function unreachableHint(error: unknown): string {
  if (import.meta.env.DEV) {
    const detail = error instanceof Error ? `${error.message.replace(/\.$/, "")}. ` : "";
    return `${detail}Check that the API on port 4000 and its database are running.`;
  }
  return error instanceof ApiError
    ? "Yoorker is having trouble right now. Try again in a minute."
    : "Check your internet connection and try again.";
}

function messageOf(body: unknown, status: number): string {
  if (body && typeof body === "object") {
    const { message, issues } = body as {
      message?: unknown;
      issues?: { path: string; message: string }[];
    };
    if (Array.isArray(issues) && issues.length > 0)
      return issues.map((issue) => issue.message).join(" · ");
    if (typeof message === "string") return message;
    if (Array.isArray(message)) return message.join(" · ");
  }
  return `Request failed (${status})`;
}

export async function api<T>(
  path: string,
  init: { method?: string; body?: unknown } = {},
): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    method: init.method ?? (init.body === undefined ? "GET" : "POST"),
    headers: init.body === undefined ? undefined : { "Content-Type": "application/json" },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
    credentials: "include",
  });
  if (response.status === 204) return undefined as T;
  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) throw new ApiError(response.status, messageOf(body, response.status), body);
  return body as T;
}
