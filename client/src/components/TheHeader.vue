<script setup>
import { ref, onMounted } from 'vue';
import { RouterLink } from 'vue-router';
import { useAuth } from '../composables/useAuth';

const { user, isLoggedIn, logout, apiFetch } = useAuth();
const unreadNotifications = ref(0);

onMounted(async () => {
  if (!isLoggedIn.value) return;
  try {
    const r = await apiFetch('/api/notifications');
    const data = await r.json();
    unreadNotifications.value = data.unreadCount ?? 0;
  } catch (_) {}
});
</script>

<template>
  <header class="site-header">
    <div class="header-inner">
      <RouterLink to="/" class="logo" aria-label="Mérite Economy accueil">
        <span class="logo-text">Mérite Economy</span>
      </RouterLink>
      <nav class="nav" aria-label="Navigation principale">
        <template v-if="isLoggedIn">
          <RouterLink to="/" class="nav-link">Accueil</RouterLink>
          <RouterLink to="/offres" class="nav-link">Offres de services</RouterLink>
          <RouterLink to="/demandes" class="nav-link">Demandes de services</RouterLink>
          <RouterLink v-if="user?.slug" :to="`/${user.slug}`" class="nav-link">Mon profil</RouterLink>
          <RouterLink to="/accords" class="nav-link">Mes accords</RouterLink>
          <RouterLink to="/notifications" class="nav-link nav-notifications">
            Notifications
            <span v-if="unreadNotifications" class="nav-badge">{{ unreadNotifications }}</span>
          </RouterLink>
          <span class="nav-user">{{ user?.name }}</span>
          <button type="button" class="nav-btn" @click="logout">Déconnexion</button>
        </template>
        <template v-else>
          <RouterLink to="/inscription" class="nav-link">S'inscrire</RouterLink>
          <RouterLink to="/connexion" class="nav-link nav-link-cta">Se connecter</RouterLink>
        </template>
      </nav>
    </div>
  </header>
</template>

<style scoped>
.site-header {
  position: sticky;
  top: 0;
  left: 0;
  right: 0;
  z-index: 100;
  width: 100%;
  margin: 0;
  padding: 0;
  background: var(--surface);
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
  box-sizing: border-box;
}

.header-inner {
  max-width: 1200px;
  margin: 0 auto;
  padding: max(var(--spacing-mobile), var(--safe-top)) max(var(--spacing-mobile), var(--safe-right)) var(--spacing-mobile) max(var(--spacing-mobile), var(--safe-left));
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  min-height: var(--touch-min);
  box-sizing: border-box;
}


.logo {
  text-decoration: none;
  color: var(--accent);
  font-weight: 700;
  font-size: 1.1rem;
  white-space: nowrap;
}

.logo:hover,
.logo:focus-visible {
  color: var(--text);
}

.nav {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  flex-wrap: wrap;
  justify-content: flex-end;
}

.nav-link {
  padding: 0.5rem 0.75rem;
  color: var(--muted);
  text-decoration: none;
  border-radius: 8px;
  font-size: 0.9rem;
  min-height: var(--touch-min);
  display: inline-flex;
  align-items: center;
}

.nav-link:hover,
.nav-link:focus-visible {
  color: var(--text);
  background: rgba(255, 255, 255, 0.06);
}

.nav-link-cta {
  color: var(--accent);
  font-weight: 600;
}

.nav-link-cta:hover,
.nav-link-cta:focus-visible {
  background: rgba(56, 189, 248, 0.15);
  color: var(--accent);
}

.nav-notifications {
  position: relative;
}

.nav-badge {
  position: absolute;
  top: -2px;
  right: -2px;
  min-width: 1.1rem;
  height: 1.1rem;
  padding: 0 4px;
  font-size: 0.7rem;
  font-weight: 700;
  color: var(--bg);
  background: var(--accent);
  border-radius: 999px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.nav-user {
  font-size: 0.875rem;
  color: var(--muted);
  padding: 0 0.25rem;
}

.nav-btn {
  padding: 0.5rem 0.75rem;
  font-size: 0.9rem;
  color: var(--muted);
  background: transparent;
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 8px;
  cursor: pointer;
  min-height: var(--touch-min);
}

.nav-btn:hover,
.nav-btn:focus-visible {
  color: var(--text);
  border-color: var(--muted);
}
</style>
