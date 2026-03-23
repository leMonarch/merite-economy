<script setup>
import { ref, reactive, computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { useAuth } from '../composables/useAuth';

const router = useRouter();
const { user, fetchUser, apiFetch, isLoggedIn } = useAuth();

const loading = ref(true);
const saving = ref(false);
const error = ref('');
const avatarUploading = ref(false);
const avatarError = ref('');
const cvUploading = ref(false);
const cvError = ref('');

const form = reactive({
  name: '',
  slug: '',
  avatar_url: '',
  cv_url: '',
  address_line: '',
  city: '',
  postal_code: '',
  country: '',
  phone: '',
  skills: [''],
});

function normalizeSlugForDisplay(s) {
  if (!s || typeof s !== 'string') return '';
  return s
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]/g, '')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

const profileUrlIndicator = computed(() => {
  const base = typeof window !== 'undefined' ? window.location.origin : 'https://meriteconomy.com';
  const slug = normalizeSlugForDisplay(form.slug);
  return slug ? `${base}/${slug}` : `${base}/ton-slug`;
});

function addSkill() {
  form.skills.push('');
}

function removeSkill(i) {
  if (form.skills.length > 1) form.skills.splice(i, 1);
}

function triggerAvatarInput() {
  document.getElementById('avatar_file_edit')?.click();
}

function triggerCvInput() {
  document.getElementById('cv_file_edit')?.click();
}

async function onCvChange(e) {
  const file = e.target?.files?.[0];
  if (!file) return;
  const allowed = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
  if (!allowed.includes(file.type)) {
    cvError.value = 'Choisissez un fichier PDF ou Word (.doc, .docx).';
    return;
  }
  if (file.size > 10 * 1024 * 1024) {
    cvError.value = 'Fichier trop lourd (max 10 Mo).';
    return;
  }
  cvError.value = '';
  cvUploading.value = true;
  try {
    const fd = new FormData();
    fd.append('cv', file);
    const r = await apiFetch('/api/upload/cv', { method: 'POST', body: fd });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) {
      cvError.value = data.error || 'Erreur upload.';
      return;
    }
    form.cv_url = data.url ?? '';
  } catch (_) {
    cvError.value = 'Erreur réseau.';
  } finally {
    cvUploading.value = false;
    e.target.value = '';
  }
}

async function onAvatarChange(e) {
  const file = e.target?.files?.[0];
  if (!file) return;
  if (!/^image\/(jpeg|png|gif|webp)$/i.test(file.type)) {
    avatarError.value = 'Choisissez une image (JPG, PNG, GIF ou WebP).';
    return;
  }
  if (file.size > 5 * 1024 * 1024) {
    avatarError.value = 'Image trop lourde (max 5 Mo).';
    return;
  }
  avatarError.value = '';
  avatarUploading.value = true;
  try {
    const fd = new FormData();
    fd.append('avatar', file);
    const r = await apiFetch('/api/upload/avatar', { method: 'POST', body: fd });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) {
      avatarError.value = data.error || 'Erreur upload.';
      return;
    }
    form.avatar_url = data.url ?? '';
  } catch (_) {
    avatarError.value = 'Erreur réseau.';
  } finally {
    avatarUploading.value = false;
    e.target.value = '';
  }
}

async function loadMe() {
  loading.value = true;
  error.value = '';
  try {
    const r = await apiFetch('/api/auth/me');
    const data = await r.json().catch(() => ({}));
    if (!r.ok) {
      if (r.status === 401) {
        router.replace('/connexion');
        return;
      }
      error.value = data.error || 'Erreur chargement.';
      return;
    }
    const u = data.user;
    form.name = u.name ?? '';
    form.slug = u.slug ?? '';
    form.avatar_url = u.avatar_url ?? '';
    form.cv_url = u.cv_url ?? '';
    form.address_line = u.address_line ?? '';
    form.city = u.city ?? '';
    form.postal_code = u.postal_code ?? '';
    form.country = u.country ?? '';
    form.phone = u.phone ?? '';
    form.skills = Array.isArray(u.skills) && u.skills.length ? [...u.skills] : [''];
  } catch (_) {
    error.value = 'Erreur réseau.';
  } finally {
    loading.value = false;
  }
}

async function onSubmit() {
  error.value = '';
  const skills = form.skills.map((s) => s?.trim()).filter(Boolean);
  saving.value = true;
  try {
    const r = await apiFetch('/api/auth/me', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: form.name.trim(),
        slug: form.slug.trim() || undefined,
        avatar_url: form.avatar_url.trim() || undefined,
        cv_url: form.cv_url.trim() || undefined,
        address_line: form.address_line.trim() || undefined,
        city: form.city.trim() || undefined,
        postal_code: form.postal_code.trim() || undefined,
        country: form.country.trim() || undefined,
        phone: form.phone.trim() || undefined,
        skills,
      }),
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) {
      error.value = data.error || 'Erreur lors de la mise à jour.';
      return;
    }
    await fetchUser();
    const slug = data.user?.slug || user.value?.slug || form.slug?.trim();
    if (slug) {
      router.push(`/${encodeURIComponent(slug)}`);
    } else {
      router.push('/');
    }
  } catch (_) {
    error.value = 'Erreur réseau.';
  } finally {
    saving.value = false;
  }
}

onMounted(() => {
  if (!isLoggedIn.value) {
    router.replace('/connexion');
    return;
  }
  loadMe();
});
</script>

<template>
  <div class="page-form">
    <h1>Modifier mon profil</h1>
    <p class="page-desc">Mettez à jour vos informations et votre page publique.</p>

    <p v-if="loading" class="muted">Chargement…</p>
    <form v-else class="form" @submit.prevent="onSubmit">
      <p v-if="error" class="form-error" role="alert">{{ error }}</p>

      <div class="field">
        <label for="name">Nom complet <span class="required">*</span></label>
        <input id="name" v-model="form.name" type="text" required autocomplete="name" />
      </div>

      <div class="field">
        <label for="slug">Slug de votre page profil <span class="required">*</span></label>
        <input
          id="slug"
          v-model="form.slug"
          type="text"
          required
          placeholder="ex: jean-dupont"
          autocomplete="off"
          class="slug-input"
        />
        <p class="url-indicator">{{ profileUrlIndicator }}</p>
        <span class="hint">Lettres, chiffres et tirets uniquement.</span>
      </div>

      <div class="field">
        <label>Avatar</label>
        <input
          id="avatar_file_edit"
          type="file"
          accept="image/jpeg,image/png,image/gif,image/webp"
          class="input-file-hidden"
          @change="onAvatarChange"
        />
        <div class="avatar-row">
          <div v-if="form.avatar_url" class="avatar-preview">
            <img :src="form.avatar_url" alt="Aperçu avatar" />
          </div>
          <button type="button" class="btn btn-browse" :disabled="avatarUploading" @click="triggerAvatarInput">
            {{ avatarUploading ? 'Envoi…' : 'Parcourir' }}
          </button>
        </div>
        <p v-if="avatarError" class="avatar-error">{{ avatarError }}</p>
        <span class="hint">JPG, PNG, GIF ou WebP — max 5 Mo</span>
      </div>

      <div class="field">
        <label>CV / Cursus</label>
        <input
          id="cv_file_edit"
          type="file"
          accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          class="input-file-hidden"
          @change="onCvChange"
        />
        <div class="avatar-row">
          <span v-if="form.cv_url" class="cv-filename">CV déposé</span>
          <button type="button" class="btn btn-browse" :disabled="cvUploading" @click="triggerCvInput">
            {{ cvUploading ? 'Envoi…' : 'Parcourir' }}
          </button>
        </div>
        <p v-if="cvError" class="avatar-error">{{ cvError }}</p>
        <span class="hint">PDF ou Word — max 10 Mo</span>
      </div>

      <fieldset class="fieldset">
        <legend>Adresse</legend>
        <div class="field">
          <label for="address_line">Rue, numéro</label>
          <input id="address_line" v-model="form.address_line" type="text" autocomplete="street-address" />
        </div>
        <div class="field-row">
          <div class="field">
            <label for="postal_code">Code postal</label>
            <input id="postal_code" v-model="form.postal_code" type="text" autocomplete="postal-code" />
          </div>
          <div class="field">
            <label for="city">Ville</label>
            <input id="city" v-model="form.city" type="text" autocomplete="address-level2" />
          </div>
        </div>
        <div class="field">
          <label for="country">Pays</label>
          <input id="country" v-model="form.country" type="text" autocomplete="country-name" />
        </div>
        <div class="field">
          <label for="phone">Téléphone</label>
          <input id="phone" v-model="form.phone" type="tel" autocomplete="tel" placeholder="+33 6 12 34 56 78" />
        </div>
      </fieldset>

      <div class="field">
        <label>Emplois / compétences</label>
        <div v-for="(skill, i) in form.skills" :key="i" class="skill-row">
          <input v-model="form.skills[i]" type="text" placeholder="Ex. Plomberie, Graphisme…" />
          <button type="button" class="btn-icon" :disabled="form.skills.length <= 1" @click="removeSkill(i)" aria-label="Retirer">−</button>
        </div>
        <button type="button" class="btn-text" @click="addSkill">+ Ajouter une compétence</button>
      </div>

      <button type="submit" class="btn btn-primary btn-block" :disabled="saving">
        {{ saving ? 'Enregistrement…' : 'Enregistrer' }}
      </button>
    </form>
  </div>
</template>

<style scoped>
.page-form {
  width: 100%;
  max-width: 480px;
  margin: 0 auto;
  padding: 1rem 0 2rem;
}

.page-form h1 {
  font-size: 1.5rem;
  margin-bottom: 0.5rem;
}

.page-desc {
  color: var(--muted);
  font-size: 0.9rem;
  margin-bottom: 1.5rem;
}

.muted {
  color: var(--muted);
}

.form-error {
  background: rgba(248, 113, 113, 0.15);
  color: #fca5a5;
  padding: 0.75rem;
  border-radius: 8px;
  font-size: 0.9rem;
  margin-bottom: 1rem;
}

.field {
  margin-bottom: 1rem;
}

.field label {
  display: block;
  font-size: 0.9rem;
  margin-bottom: 0.35rem;
  color: var(--muted);
}

.required {
  color: var(--accent);
}

.input-file-hidden {
  position: absolute;
  width: 0;
  height: 0;
  opacity: 0;
  overflow: hidden;
}

.avatar-row {
  display: flex;
  align-items: center;
  gap: 1rem;
  flex-wrap: wrap;
}

.avatar-preview {
  width: 64px;
  height: 64px;
  border-radius: 50%;
  overflow: hidden;
}

.avatar-preview img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.btn-browse {
  padding: 0.5rem 1rem;
  font-size: 0.9rem;
}

.avatar-error {
  color: #fca5a5;
  font-size: 0.85rem;
  margin-top: 0.25rem;
}

.hint {
  display: block;
  font-size: 0.8rem;
  color: var(--muted);
  margin-top: 0.25rem;
}

.cv-filename {
  font-size: 0.9rem;
  color: var(--muted);
}

.fieldset {
  border: none;
  padding: 0;
  margin: 0 0 1rem;
}

.fieldset legend {
  font-size: 0.9rem;
  color: var(--muted);
  margin-bottom: 0.5rem;
}

.field-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1rem;
}

.slug-input,
input[type="text"],
input[type="tel"],
input[type="email"] {
  width: 100%;
  padding: 0.5rem 0.75rem;
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 8px;
  background: var(--surface);
  color: inherit;
  font-size: 1rem;
}

.url-indicator {
  font-size: 0.85rem;
  color: var(--accent);
  margin-top: 0.25rem;
}

.skill-row {
  display: flex;
  gap: 0.5rem;
  margin-bottom: 0.5rem;
}

.skill-row input {
  flex: 1;
}

.btn-icon {
  width: 2.5rem;
  flex-shrink: 0;
  padding: 0.5rem;
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.2);
  background: var(--surface);
  color: inherit;
  font-size: 1.2rem;
  cursor: pointer;
}

.btn-text {
  background: none;
  border: none;
  color: var(--accent);
  font-size: 0.9rem;
  cursor: pointer;
  padding: 0.25rem 0;
}

.btn-primary {
  padding: 0.75rem 1.5rem;
  border-radius: 8px;
  border: none;
  background: var(--accent);
  color: #0f172a;
  font-weight: 600;
  cursor: pointer;
}

.btn-block {
  width: 100%;
  margin-top: 1rem;
}

.btn-primary:disabled {
  opacity: 0.7;
  cursor: not-allowed;
}
</style>
