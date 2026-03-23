<script setup>
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { useAuth } from '../composables/useAuth';

const router = useRouter();
const { apiFetch, isLoggedIn } = useAuth();
const notifications = ref([]);
const unreadCount = ref(0);
const loading = ref(true);

onMounted(async () => {
  if (!isLoggedIn.value) {
    router.push('/connexion');
    return;
  }
  await load();
});

async function load() {
  loading.value = true;
  try {
    const r = await apiFetch('/api/notifications');
    const data = await r.json();
    notifications.value = data.notifications ?? [];
    unreadCount.value = data.unreadCount ?? 0;
  } catch (_) {
    notifications.value = [];
  } finally {
    loading.value = false;
  }
}

async function markRead(n) {
  if (n.read_at) return;
  try {
    await apiFetch(`/api/notifications/${n.id}/read`, { method: 'PATCH' });
    n.read_at = new Date().toISOString();
    unreadCount.value = Math.max(0, unreadCount.value - 1);
  } catch (_) {}
}

async function markAllRead() {
  try {
    await apiFetch('/api/notifications/read-all', { method: 'PATCH' });
    notifications.value.forEach((n) => { n.read_at = n.read_at || new Date().toISOString(); });
    unreadCount.value = 0;
  } catch (_) {}
}

function go(n) {
  if (n.link) router.push(n.link);
  markRead(n);
}
</script>

<template>
  <div class="page-notifications">
    <h1>Notifications</h1>
    <p class="page-desc">Acceptations d'offres et de demandes.</p>
    <div v-if="!loading && notifications.length && unreadCount" class="toolbar">
      <button type="button" class="btn btn-secondary btn-small" @click="markAllRead">Tout marquer lu</button>
    </div>
    <p v-if="loading" class="muted">Chargement…</p>
    <ul v-else-if="notifications.length" class="notif-list">
      <li
        v-for="n in notifications"
        :key="n.id"
        class="notif-card"
        :class="{ unread: !n.read_at }"
        @click="go(n)"
      >
        <div class="notif-content">
          <strong>{{ n.title }}</strong>
          <p v-if="n.body" class="notif-body">{{ n.body }}</p>
          <span class="notif-date">{{ new Date(n.created_at).toLocaleString('fr-FR') }}</span>
        </div>
      </li>
    </ul>
    <p v-else class="muted">Aucune notification.</p>
  </div>
</template>

<style scoped>
.page-notifications {
  max-width: 560px;
  margin: 0 auto;
  padding: 0 0 2rem;
}

.page-notifications h1 {
  font-size: 1.5rem;
  margin-bottom: 0.5rem;
}

.page-desc {
  color: var(--muted);
  font-size: 0.9rem;
  margin-bottom: 1rem;
}

.toolbar {
  margin-bottom: 1rem;
}

.muted {
  color: var(--muted);
}

.notif-list {
  list-style: none;
  padding: 0;
  margin: 0;
}

.notif-card {
  padding: 1rem;
  border-radius: 10px;
  border: 1px solid rgba(255, 255, 255, 0.06);
  background: var(--surface);
  margin-bottom: 0.5rem;
  cursor: pointer;
}

.notif-card.unread {
  border-left: 3px solid var(--accent);
}

.notif-content strong {
  display: block;
  margin-bottom: 0.25rem;
}

.notif-body {
  font-size: 0.9rem;
  color: var(--muted);
  margin: 0.5rem 0;
  line-height: 1.4;
}

.notif-date {
  font-size: 0.8rem;
  color: var(--muted);
}

.btn-small {
  padding: 0.35rem 0.65rem;
  font-size: 0.85rem;
}
</style>
