import { API_URL } from "./config";

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

type Schema<T> = { parse: (data: unknown) => T };
type Init = { method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE"; body?: unknown };

const OFFLINE = "Can't reach Yoorker. Check your internet and try again.";

let token: string | null = null;
let onSignedOut: (() => void) | null = null;
let markLoaded: () => void = () => undefined;
const loaded = new Promise<void>((resolve) => {
  markLoaded = resolve;
});

export const setToken = (next: string | null) => {
  token = next;
  markLoaded();
};

export const whenSignedOut = (handler: () => void) => {
  onSignedOut = handler;
  return () => {
    if (onSignedOut === handler) onSignedOut = null;
  };
};

export const query = (params: Record<string, string | number | undefined>) =>
  Object.entries(params)
    .filter(([, value]) => value !== undefined)
    .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`)
    .join("&");

async function call(path: string, init: Init): Promise<unknown> {
  if (!API_URL) throw new ApiError(0, "This build has no API address. Set EXPO_PUBLIC_API_URL.");
  await loaded;
  const sentToken = token;
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method: init.method ?? "GET",
      headers: {
        Accept: "application/json",
        ...(init.body !== undefined && { "Content-Type": "application/json" }),
        ...(sentToken && { Authorization: `Bearer ${sentToken}` }),
      },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
    });
  } catch {
    throw new ApiError(0, OFFLINE);
  }
  const text = await res.text();
  let body: unknown = null;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = null;
  }
  if (!res.ok) {
    if (res.status === 401 && sentToken && sentToken === token) onSignedOut?.();
    const message =
      body && typeof body === "object" && "message" in body && typeof body.message === "string"
        ? body.message
        : "Something went wrong on our side. Try again.";
    throw new ApiError(res.status, message);
  }
  return body;
}

export async function api<T>(path: string, schema: Schema<T>, init: Init = {}): Promise<T> {
  return schema.parse(await call(path, init));
}

export async function send(path: string, init: Init = {}): Promise<void> {
  await call(path, init);
}

export const messageOf = (error: unknown) =>
  error instanceof ApiError ? error.message : "Something went wrong. Try again.";
