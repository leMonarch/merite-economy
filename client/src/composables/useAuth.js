import { ref, computed } from 'vue';

const user = ref(null);
const token = ref(localStorage.getItem('merite_token') ?? '');

export function useAuth() {
  const isLoggedIn = computed(() => !!token.value);

  async function fetchUser() {
    if (!token.value) return;
    try {
      const r = await fetch('/api/auth/me', {
        headers: { Authorization: `Bearer ${token.value}` },
      });
      if (r.ok) {
        const data = await r.json();
        user.value = data.user;
      } else {
        logout();
      }
    } catch (_) {
      logout();
    }
  }

  function setAuth(newToken, newUser) {
    token.value = newToken;
    user.value = newUser;
    if (newToken) localStorage.setItem('merite_token', newToken);
  }

  function logout() {
    token.value = '';
    user.value = null;
    localStorage.removeItem('merite_token');
  }

  function apiFetch(url, options = {}) {
    const headers = { ...options.headers };
    if (token.value) headers.Authorization = `Bearer ${token.value}`;
    return fetch(url, { ...options, headers });
  }

  return {
    user,
    token,
    isLoggedIn,
    fetchUser,
    setAuth,
    logout,
    apiFetch,
  };
}
