<script setup>
import { ref, computed, onMounted, watch } from 'vue';
import { useRoute, RouterLink } from 'vue-router';
import { useAuth } from '../composables/useAuth';

const route = useRoute();
const { user, fetchUser, isLoggedIn } = useAuth();
const profile = ref(null);
const loading = ref(true);
const error = ref('');

const slug = computed(() => route.params.slug || '');

const isOwner = computed(() => isLoggedIn.value && user.value?.slug && profile.value?.slug && user.value.slug === profile.value.slug);

async function loadProfile() {
  if (!slug.value) return;
  loading.value = true;
  error.value = '';
  try {
    const r = await fetch(`/api/profile/${encodeURIComponent(slug.value)}`);
    const data = await r.json().catch(() => ({}));
    if (!r.ok) {
      error.value = data.error || 'Profil non trouvé.';
      profile.value = null;
      return;
    }
    profile.value = data.profile;
  } catch (_) {
    error.value = 'Erreur réseau.';
    profile.value = null;
  } finally {
    loading.value = false;
  }
}

onMounted(loadProfile);
watch(slug, loadProfile);
watch(profile, (p) => {
  if (p?.name) document.title = `${p.name} · Mérite Economy`;
}, { immediate: true });

const addressParts = computed(() => {
  if (!profile.value) return [];
  const { address_line, postal_code, city, country } = profile.value;
  return [address_line, [postal_code, city].filter(Boolean).join(' '), country].filter(Boolean);
});
const hasCoords = computed(() => addressParts.value.length > 0 || (profile.value && profile.value.phone));

function isPdf(url) {
  return url && (url.toLowerCase().endsWith('.pdf') || url.includes('.pdf'));
}
</script>

<template>
  <div class="page-profil">
    <p v-if="loading" class="muted">Chargement…</p>
    <p v-else-if="error" class="error-msg">{{ error }}</p>
    <template v-else-if="profile">
      <header class="profil-header">
        <div class="avatar-wrap">
          <img v-if="profile.avatar_url" :src="profile.avatar_url" :alt="profile.name" class="avatar" />
          <div v-else class="avatar-placeholder">{{ profile.name?.charAt(0)?.toUpperCase() || '?' }}</div>
        </div>
        <h1 class="profil-name">{{ profile.name }}</h1>
        <p v-if="profile.slug" class="profil-slug">meriteconomy.com/{{ profile.slug }}</p>
        <RouterLink v-if="isOwner" to="/profil/edit" class="btn-edit">Modifier le profil</RouterLink>
      </header>

      <section v-if="profile.skills?.length" class="block">
        <h2>Compétences</h2>
        <ul class="skills-list">
          <li v-for="s in profile.skills" :key="s" class="skill-tag">{{ s }}</li>
        </ul>
      </section>

      <section v-if="profile.cv_url" class="block">
        <h2>CV / Cursus</h2>
        <a :href="profile.cv_url" target="_blank" rel="noopener" class="cv-link">Voir le CV</a>
        <iframe
          v-if="isPdf(profile.cv_url)"
          :src="profile.cv_url"
          class="cv-embed"
          title="CV"
        />
      </section>

      <section v-if="hasCoords" class="block">
        <h2>Coordonnées</h2>
        <address class="address">
          <template v-if="addressParts.length">{{ addressParts.join(' · ') }}</template>
          <template v-if="addressParts.length && profile.phone"> · </template>
          <template v-if="profile.phone">{{ profile.phone }}</template>
        </address>
      </section>
    </template>
  </div>
</template>

<style scoped>
.page-profil {
  width: 100%;
  max-width: 560px;
  margin: 0 auto;
  padding: 0 0 2rem;
}

.muted {
  color: var(--muted);
}

.error-msg {
  color: #fca5a5;
}

.profil-header {
  text-align: center;
  margin-bottom: 2rem;
}

.avatar-wrap {
  margin-bottom: 1rem;
}

.avatar,
.avatar-placeholder {
  width: 120px;
  height: 120px;
  border-radius: 50%;
  object-fit: cover;
  margin: 0 auto;
}

.avatar-placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--surface);
  border: 2px solid rgba(255, 255, 255, 0.1);
  font-size: 2.5rem;
  font-weight: 700;
  color: var(--accent);
}

.profil-name {
  font-size: 1.5rem;
  font-weight: 700;
  margin-bottom: 0.25rem;
}

.profil-slug {
  font-size: 0.9rem;
  color: var(--muted);
}

.btn-edit {
  display: inline-block;
  margin-top: 1rem;
  padding: 0.5rem 1rem;
  font-size: 0.9rem;
  color: var(--accent);
  border: 1px solid var(--accent);
  border-radius: 8px;
  text-decoration: none;
}

.btn-edit:hover {
  background: rgba(56, 189, 248, 0.15);
}

.block {
  margin-bottom: 1.5rem;
}

.block h2 {
  font-size: 1rem;
  color: var(--accent);
  margin-bottom: 0.75rem;
}

.skills-list {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.skill-tag {
  background: var(--surface);
  padding: 0.4rem 0.75rem;
  border-radius: 8px;
  font-size: 0.9rem;
}

.address {
  font-style: normal;
  color: var(--muted);
  font-size: 0.95rem;
  line-height: 1.5;
}

.cv-link {
  display: inline-block;
  color: var(--accent);
  font-size: 0.95rem;
  margin-bottom: 0.75rem;
}

.cv-link:hover {
  text-decoration: underline;
}

.cv-embed {
  width: 100%;
  height: 480px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 8px;
  background: var(--surface);
}
</style>
