const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:4000';

async function authFetch(path, options = {}) {
  const token = localStorage.getItem('auth_token');
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      ...(options.headers || {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });

  if (res.status === 401) {
    localStorage.removeItem('auth_token');
    localStorage.removeItem('auth_role');
    if (window.location.pathname !== '/login') {
      window.location.href = '/login';
    }
  }

  return res;
}

// auth helpers
export async function getCurrentUser() {
  const res = await authFetch('/api/auth/me', { method: 'GET' });
  const data = await res.json();
  if (!res.ok) throw data;
  return data;
}

// admin APIs
export async function getAdminStats() {
  const res = await authFetch('/api/admin/stats', { method: 'GET' });
  const data = await res.json();
  if (!res.ok) throw data;
  return data;
}

export async function getAdminPosts({ status = 'active', page = 1, limit = 10, search = '' } = {}) {
  const params = new URLSearchParams({
    status,
    page: String(page),
    limit: String(limit),
  });
  if (search.trim()) params.set('search', search.trim());

  const res = await authFetch(`/api/admin/posts?${params.toString()}`, {
    method: 'GET',
  });
  const data = await res.json();
  if (!res.ok) throw data;
  return data;
}

export async function deleteAdminPost(id) {
  const res = await authFetch(`/api/admin/posts/${id}`, {
    method: 'DELETE',
  });
  const data = await res.json();
  if (!res.ok) throw data;
  return data;
}

export async function restoreAdminPost(id) {
  const res = await authFetch(`/api/admin/posts/${id}/restore`, {
    method: 'POST',
  });
  const data = await res.json();
  if (!res.ok) throw data;
  return data;
}

export async function getAdminTags({ page = 1, limit = 10, search = '' } = {}) {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });
  if (search.trim()) params.set('search', search.trim());

  const res = await authFetch(`/api/admin/tags?${params.toString()}`, {
    method: 'GET',
  });
  const data = await res.json();
  if (!res.ok) throw data;
  return data;
}

export async function createAdminTags(tags) {
  const res = await authFetch('/api/admin/tags', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ tags }),
  });
  const data = await res.json();
  if (!res.ok) throw data;
  return data;
}

export async function deleteAdminTag(id) {
  const res = await authFetch(`/api/admin/tags/${id}`, {
    method: 'DELETE',
  });
  const data = await res.json();
  if (!res.ok) throw data;
  return data;
}

// Authentication APIs
export async function signin(email, password) {
  const res = await fetch(`${API_BASE}/api/auth/signin`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const data = await res.json();
  if (!res.ok) throw data;
  return data;
}

export async function register({ email, password, username, instituteId, firstName, lastName }) {
  const res = await fetch(`${API_BASE}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, username, instituteId, firstName, lastName }),
  });
  const data = await res.json();
  if (!res.ok) throw data;
  return data;
}

export async function requestOtp(email) {
  const res = await fetch(`${API_BASE}/api/auth/request-otp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email }),
  });
  const data = await res.json();
  if (!res.ok) throw data;
  return data;
}

export async function verifyOtp(email, code) {
  const res = await fetch(`${API_BASE}/api/auth/verify-otp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, code }),
  });
  const data = await res.json();
  if (!res.ok) throw data;
  return data;
}

export async function setPassword(email, password, verificationToken) {
  const res = await fetch(`${API_BASE}/api/auth/set-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, verificationToken }),
  });
  const data = await res.json();
  if (!res.ok) throw data;
  return data;
}

export async function resetPassword(email, password, verificationToken) {
  const res = await fetch(`${API_BASE}/api/auth/reset-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, verificationToken }),
  });
  const data = await res.json();
  if (!res.ok) throw data;
  return data;
}

export async function fetchReadme(githubUrl) {
  const res = await authFetch('/api/posts/fetch-readme', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ githubUrl }),
  });
  const json = await res.json();
  if (!res.ok) throw json;
  return json.data;
};

export async function uploadPost(formData){
  const resp = await authFetch('/api/posts', {
    method: 'POST',
    body: formData,
  });
  const data = await resp.json();
  if (!resp.ok) throw data;
  return data;
};

export async function uploadPostImage(file) {
  const formData = new FormData();
  formData.append('image', file);

  const res = await authFetch('/api/uploads/post-image', {
    method: 'POST',
    body: formData,
  });
  const data = await res.json();
  if (!res.ok) throw data;

  return data;
}

// feed page APIs

export async function getPosts(page) {
  const res = await authFetch(`/api/feed?page=${page}&limit=24`, {
    method: 'GET',
  });
  const data = await res.json();
  if (!res.ok) throw data;

  return data;
}

export async function viewpost(id){
  const res = await authFetch(`/api/posts/${id}`, {
    method: 'GET',
  });
  const data = await res.json();
  if (!res.ok) throw data;

  return data;
}

export async function viewbookmarks(page = 1){
  const res = await authFetch(`/api/bookmark/me/bookmarks?page=${page}&limit=24`, {
    method: 'GET',
  });
  const data = await res.json();
  if (!res.ok) throw data;

  return data;
}

export async function bookmarker(id){
  const res = await authFetch(`/api/bookmark/${id}/bookmark`, {
    method: 'POST',
  });
  const data = await res.json();
  if (!res.ok) throw data;

  return data;
}

export async function SearchPosts(q,page=1,limit=6) {
  const params = new URLSearchParams({
    q: query,
    page: page.toString(),
    limit: limit.toString()
  });
  const token = localStorage.getItem('auth_token');
  const res = await fetch(`${API_BASE}/api/searches/search?${params.toString()}`, {
    method: 'GET',
    headers: {
      ...(token ? {Authorization: `Bearer ${token}`} : {})
    }})}
// user profile APIs

export async function getUserPosts(username) {
  const params = new URLSearchParams({ author: username });
  const res = await authFetch(`/api/posts?${params.toString()}`, {
    method: 'GET',
  });
  const data = await res.json();
  if (!res.ok) throw data;

  return data;
}

export async function getMyProfile() {
  const res = await authFetch('/api/users/me', {
    method: 'GET',
  });
  const data = await res.json();
  if (!res.ok) throw data;

  return data;
}


export async function getUserProfile(username) {
  const res = await authFetch(`/api/users/${username}`, {
    method: 'GET',
  });
  const data = await res.json();
  if (!res.ok) throw data;

  return data;
}

export async function updateUsername(username, newUsername) {
  const res = await authFetch(`/api/users/${username}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ username: newUsername })
  });
  const data = await res.json();
  if (!res.ok) throw data;

  return data;
}

//filters
export async function getTags() {
  const res = await authFetch('/api/tags', {
    method: 'GET',
  });
  const data = await res.json();
  if (!res.ok) throw data;
  return data;
}

export async function SearchPostsByTags(selectedTags,page=1,limit=6) {
  const params = new URLSearchParams();
    params.append("page", page.toString());
    params.append("limit", limit.toString());
    if (selectedTags.length > 0) {
        params.append("tags", selectedTags.join(","));
    }
  const res = await authFetch(`/api/tags/tagz?${params.toString()}`, {
    method: 'GET',
  });
  const data = await res.json();
  if (!res.ok) throw data;

  return data;
}
