const API_BASE = '/api';

function getToken() {
  return localStorage.getItem('marginalia_token');
}

export function setToken(token) {
  if (token) {
    localStorage.setItem('marginalia_token', token);
  } else {
    localStorage.removeItem('marginalia_token');
  }
}

async function request(path, { method = 'GET', body, auth = true } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  const token = getToken();
  if (auth && token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined
  });

  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (!res.ok) {
    const message = data?.error || `Request failed with status ${res.status}`;
    const err = new Error(message);
    err.status = res.status;
    err.details = data;
    throw err;
  }

  return data;
}

// ---------- Auth ----------
export const authApi = {
  register: (payload) => request('/auth/register', { method: 'POST', body: payload, auth: false }),
  login: (payload) => request('/auth/login', { method: 'POST', body: payload, auth: false }),
  me: () => request('/auth/me'),
  updateProfile: (payload) => request('/auth/profile', { method: 'PUT', body: payload })
};

// ---------- Posts ----------
export const postsApi = {
  list: ({ page = 1, limit = 10, search = '', tag = '' } = {}) => {
    const params = new URLSearchParams({ page, limit });
    if (search) params.set('search', search);
    if (tag) params.set('tag', tag);
    return request(`/posts?${params.toString()}`, { auth: false });
  },
  mine: ({ page = 1, limit = 10 } = {}) => {
    const params = new URLSearchParams({ page, limit });
    return request(`/posts/mine?${params.toString()}`);
  },
  getBySlug: (slug) => request(`/posts/${slug}`, { auth: false }),
  create: (payload) => request('/posts', { method: 'POST', body: payload }),
  update: (id, payload) => request(`/posts/${id}`, { method: 'PUT', body: payload }),
  remove: (id) => request(`/posts/${id}`, { method: 'DELETE' }),
  toggleLike: (id) => request(`/posts/${id}/like`, { method: 'POST' })
};

// ---------- Comments ----------
export const commentsApi = {
  list: (postId) => request(`/posts/${postId}/comments`, { auth: false }),
  create: (postId, payload) => request(`/posts/${postId}/comments`, { method: 'POST', body: payload }),
  update: (commentId, content) => request(`/posts/comments/${commentId}`, { method: 'PUT', body: { content } }),
  remove: (commentId) => request(`/posts/comments/${commentId}`, { method: 'DELETE' })
};
