const RAW_API_BASE = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '');

export function apiUrl(path: string): string {
  if (!RAW_API_BASE) return path;
  return path.startsWith('/') ? `${RAW_API_BASE}${path}` : `${RAW_API_BASE}/${path}`;
}

export function apiFetch(path: string, init?: RequestInit): Promise<Response> {
  return fetch(apiUrl(path), init);
}
