/** Thin fetch wrapper around the Amerigam REST API (`/api`, same-origin, cookie session). */
export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details?: Record<string, string[]>,
  ) {
    super(message);
  }
  /** First validation message for a field, if the server sent one. */
  field(name: string) {
    return this.details?.[name]?.[0];
  }
}

const BASE = (import.meta.env.VITE_API_URL as string | undefined) ?? '/api';

type Body = Record<string, unknown> | FormData | undefined;

export interface Envelope<T> {
  data: T;
  meta?: { nextCursor?: string | null } & Record<string, unknown>;
}

async function request<T>(method: string, path: string, body?: Body, query?: Record<string, unknown>): Promise<Envelope<T>> {
  let url = BASE + path;
  if (query) {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(query)) if (v !== undefined && v !== null && v !== '') qs.set(k, String(v));
    const s = qs.toString();
    if (s) url += (url.includes('?') ? '&' : '?') + s;
  }
  const init: RequestInit = { method, credentials: 'include', headers: { Accept: 'application/json' } };
  if (body instanceof FormData) init.body = body;
  else if (body) {
    init.body = JSON.stringify(body);
    (init.headers as Record<string, string>)['Content-Type'] = 'application/json';
  }

  let res: Response;
  try {
    res = await fetch(url, init);
  } catch {
    throw new ApiError(0, 'NETWORK', 'Can’t reach Amerigam right now. Check your connection.');
  }
  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.success) {
    const err = json?.error;
    throw new ApiError(res.status, err?.code ?? 'ERROR', err?.message ?? `Request failed (${res.status})`, err?.details);
  }
  return { data: json.data as T, meta: json.meta };
}

export const http = {
  get: <T>(path: string, query?: Record<string, unknown>) => request<T>('GET', path, undefined, query),
  post: <T>(path: string, body?: Body) => request<T>('POST', path, body),
  patch: <T>(path: string, body?: Body) => request<T>('PATCH', path, body),
  del: <T>(path: string) => request<T>('DELETE', path),
};

/** Unwrap data only. */
export const api = {
  get: async <T>(path: string, query?: Record<string, unknown>) => (await http.get<T>(path, query)).data,
  post: async <T>(path: string, body?: Body) => (await http.post<T>(path, body)).data,
  patch: async <T>(path: string, body?: Body) => (await http.patch<T>(path, body)).data,
  del: async <T>(path: string) => (await http.del<T>(path)).data,
};

export function toFormData(values: Record<string, unknown>) {
  const fd = new FormData();
  for (const [k, v] of Object.entries(values)) {
    if (v === undefined || v === null) continue;
    if (v instanceof Blob) fd.append(k, v);
    else if (Array.isArray(v)) fd.append(k, JSON.stringify(v));
    else fd.append(k, String(v));
  }
  return fd;
}
