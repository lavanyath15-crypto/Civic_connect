const TOKEN_KEY = 'civic-token';

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: token => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY)
};

async function send(path, { method = 'GET', body } = {}) {
  const headers = {};
  const token = tokenStore.get();
  if (token) headers.Authorization = 'Bearer ' + token;
  const isForm = body instanceof FormData;
  if (body && !isForm) headers['Content-Type'] = 'application/json';
  try {
    return await fetch('/api/v1' + path, { method, headers, body: body && (isForm ? body : JSON.stringify(body)) });
  } catch {
    throw Object.assign(new Error('Cannot reach CivicConnect. Check your connection and try again.'), { status: 0 });
  }
}

export async function api(path, options) {
  const res = await send(path, options);
  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) throw Object.assign(new Error(data?.message || 'Something went wrong. Please try again.'), { status: res.status });
  return data;
}

// Protected files need the Authorization header, so they are fetched as blobs instead of plain <img src>.
export async function fetchFile(path) {
  const res = await send(path);
  if (!res.ok) throw Object.assign(new Error('This file could not be loaded'), { status: res.status });
  return res.blob();
}
