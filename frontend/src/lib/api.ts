const DEFAULT_PROD_API_URL = 'https://flatmate-repo.onrender.com';

function isLocalHostname(hostname: string): boolean {
  return hostname === 'localhost' || hostname === '127.0.0.1';
}

function resolveApiBase(): string {
  const raw = (process.env.NEXT_PUBLIC_API_URL || '').trim();
  const isBrowser = typeof window !== 'undefined';
  const onRemoteHost = isBrowser && !isLocalHostname(window.location.hostname);

  if (raw) {
    const withProtocol = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
    const normalized = withProtocol.replace(/\/+$/, '');
    // Guard against accidentally deploying NEXT_PUBLIC_API_URL=http://localhost:5000 to Vercel
    if (onRemoteHost && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(normalized)) {
      return DEFAULT_PROD_API_URL;
    }
    return normalized;
  }

  return onRemoteHost ? DEFAULT_PROD_API_URL : 'http://localhost:5000';
}

export function getStoredToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('nestmate_token');
}

export function setStoredToken(token: string | null) {
  if (typeof window === 'undefined') return;
  if (token) localStorage.setItem('nestmate_token', token);
  else localStorage.removeItem('nestmate_token');
}

export async function apiFetch<T = unknown>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string>),
  };

  if (!(options.body instanceof FormData)) {
    headers['Content-Type'] = headers['Content-Type'] || 'application/json';
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const apiBase = resolveApiBase();
  let res: Response;
  try {
    res = await fetch(`${apiBase}${path}`, {
      ...options,
      headers,
    });
  } catch (err) {
    if (typeof window !== 'undefined') {
      const isLocalHostPage =
        window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
      if (!isLocalHostPage && apiBase.includes('localhost')) {
        throw new Error(
          `Backend URL is still pointing to ${apiBase}. Set NEXT_PUBLIC_API_URL in Vercel to your Render URL and redeploy.`
        );
      }
      throw new Error(
        `Cannot reach backend (${apiBase}). Ensure your Render service is awake/running and CLIENT_URL includes ${window.location.origin}.`
      );
    }
    throw err;
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.message || `Request failed (${res.status})`) as Error & {
      requiresVerification?: boolean;
      email?: string;
    };
    if (data.requiresVerification) err.requiresVerification = true;
    if (data.email) err.email = data.email;
    throw err;
  }
  return data as T;
}

export async function uploadImages(files: FileList | File[]): Promise<string[]> {
  const formData = new FormData();
  Array.from(files).forEach((file) => {
    formData.append('images', file);
  });

  const res = await apiFetch<{ urls: string[] }>('/api/upload', {
    method: 'POST',
    body: formData,
  });
  return res.urls;
}
