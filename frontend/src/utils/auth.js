const ROLE_KEY = 'auth_role';

export function cacheAuthRole(role) {
  if (role === 'ADMIN' || role === 'USER') {
    localStorage.setItem(ROLE_KEY, role);
  }
}

export function getCachedRole() {
  return localStorage.getItem(ROLE_KEY);
}

export function isAdminCached() {
  return getCachedRole() === 'ADMIN';
}
