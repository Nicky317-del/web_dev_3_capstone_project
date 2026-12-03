const BASE = import.meta.env.VITE_API_URL || 'https://web-dev-3-capstone-project-r7gj.onrender.com/api';
const KEY = 'tubelite_auth';

export const store = {
  get: () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } },
  set: (v) => (v ? localStorage.setItem(KEY, JSON.stringify(v)) : localStorage.removeItem(KEY)),
};

let refreshing = null; // one shared refresh, because refresh tokens rotate

function refreshTokens(auth) {
  if (!refreshing) {
    refreshing = fetch(`${BASE}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: auth.refreshToken }),
    })
      .then(async (r) => {
        if (!r.ok) throw new Error('refresh failed');
        const t = await r.json();
        store.set({ ...store.get(), ...t });
        return t.accessToken;
      })
      .finally(() => { refreshing = null; });
  }
  return refreshing;
}

export async function api(path, { method = 'GET', body } = {}) {
  const send = (token) =>
    fetch(`${BASE}${path}`, {
      method,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });

  const auth = store.get();
  let res = await send(auth?.accessToken);

  if (res.status === 401 && auth?.refreshToken) {
    try {
      res = await send(await refreshTokens(auth));
    } catch {
      store.set(null);
      window.dispatchEvent(new Event('tubelite-logout'));
    }
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || 'Something went wrong');
  return data;
}

export const thumb = (youtubeId) => `https://i.ytimg.com/vi/${youtubeId}/mqdefault.jpg`;