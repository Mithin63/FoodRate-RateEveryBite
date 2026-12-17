const API_BASE =
  import.meta.env.VITE_API_URL?.replace(/\/$/, '') || '/api';

export function resolveAssetUrl(pathOrUrl: string): string {
  if (!pathOrUrl) return '';
  if (pathOrUrl.startsWith('http://') || pathOrUrl.startsWith('https://')) {
    return pathOrUrl;
  }
  if (pathOrUrl.startsWith('/uploads')) {
    const origin = API_BASE.startsWith('http')
      ? new URL(API_BASE).origin
      : '';
    return `${origin}${pathOrUrl}`;
  }
  return pathOrUrl;
}

export class ApiError extends Error {
  status: number;
  details?: unknown;
  data?: Record<string, unknown>;

  constructor(
    message: string,
    status: number,
    data?: Record<string, unknown>
  ) {
    super(message);
    this.status = status;
    this.data = data;
    this.details = data?.details;
  }
}

export async function apiFetch<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const token = localStorage.getItem('foodrate_token');
  const headers = new Headers(options.headers);

  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const res = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  const text = await res.text();
  let json: Record<string, unknown> = {};
  try {
    json = text ? JSON.parse(text) : {};
  } catch {
    json = { error: text || 'Invalid server response' };
  }

  if (!res.ok) {
    throw new ApiError(
      (json.error as string) || `Request failed (${res.status})`,
      res.status,
      json
    );
  }

  return json as T;
}

export async function uploadImages(files: File[]): Promise<string[]> {
  const formData = new FormData();
  for (const file of files) {
    formData.append('images', file);
  }
  const res = await apiFetch<{ urls: string[] }>('/uploads', {
    method: 'POST',
    body: formData,
  });
  return res.urls;
}
