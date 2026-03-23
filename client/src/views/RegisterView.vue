<script setup>
import { ref, reactive, computed } from 'vue';
import { useRouter } from 'vue-router';
import { useAuth } from '../composables/useAuth';

const router = useRouter();
const { setAuth } = useAuth();

const error = ref('');
const loading = ref(false);
const avatarUploading = ref(false);
const avatarError = ref('');
const cvUploading = ref(false);
const cvError = ref('');

const form = reactive({
  email: '',
  password: '',
  confirmPassword: '',
  name: '',
  slug: '',
  avatar_url: '',
  cv_url: '',
  address_line: '',
  city: '',
  postal_code: '',
  country: '',
  phone: '',
  plan: 'free',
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
  document.getElementById('avatar_file')?.click();
}

function triggerCvInput() {
  document.getElementById('cv_file')?.click();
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
    const r = await fetch('/api/upload/cv', { method: 'POST', body: fd });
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
    const r = await fetch('/api/upload/avatar', { method: 'POST', body: fd });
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

async function onSubmit() {
  error.value = '';
  if (form.password !== form.confirmPassword) {
    error.value = 'Les mots de passe ne correspondent pas.';
    return;
  }
  if (form.password.length < 8) {
    error.value = 'Le mot de passe doit faire au moins 8 caractères.';
    return;
  }
  const skills = form.skills.map((s) => s?.trim()).filter(Boolean);
  loading.value = true;
  try {
    const r = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: form.email.trim(),
        password: form.password,
        name: form.name.trim(),
        slug: form.slug.trim() || undefined,
        avatar_url: form.avatar_url.trim() || undefined,
        cv_url: form.cv_url.trim() || undefined,
        address_line: form.address_line.trim() || undefined,
        phone: form.phone.trim() || undefined,
        city: form.city.trim() || undefined,
        postal_code: form.postal_code.trim() || undefined,
        country: form.country.trim() || undefined,
        plan: form.plan,
        skills,
      }),
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) {
      error.value = data.error || 'Erreur lors de l\'inscription.';
      return;
    }
    setAuth(data.token, data.user);
    router.push('/');
  } catch (e) {
    error.value = 'Erreur réseau.';
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <div class="page-form">
    <h1>Inscription</h1>
    <p class="page-desc">Vous êtes un travailleur : indiquez vos compétences et votre adresse.</p>

    <form class="form" @submit.prevent="onSubmit">
      <p v-if="error" class="form-error" role="alert">{{ error }}</p>

      <div class="field">
        <label for="email">Email <span class="required">*</span></label>
        <input id="email" v-model="form.email" type="email" required autocomplete="email" />
      </div>

      <div class="field">
        <label for="password">Mot de passe <span class="required">*</span></label>
        <input id="password" v-model="form.password" type="password" required minlength="8" autocomplete="new-password" />
        <span class="hint">Minimum 8 caractères</span>
      </div>

      <div class="field">
        <label for="confirmPassword">Confirmer le mot de passe <span class="required">*</span></label>
        <input id="confirmPassword" v-model="form.confirmPassword" type="password" required autocomplete="new-password" />
      </div>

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
        <span class="hint">Lettres, chiffres et tirets uniquement. Visible par tous.</span>
      </div>

      <div class="field">
        <label>Avatar</label>
        <input
          id="avatar_file"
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
          id="cv_file"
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
        <span class="hint">PDF ou Word (.doc, .docx) — max 10 Mo. Permet de documenter votre parcours et vos compétences.</span>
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
        <label>Emplois / compétences où vous excellez</label>
        <div v-for="(skill, i) in form.skills" :key="i" class="skill-row">
          <input v-model="form.skills[i]" type="text" placeholder="Ex. Plomberie, Graphisme…" />
          <button type="button" class="btn-icon" :disabled="form.skills.length <= 1" @click="removeSkill(i)" aria-label="Retirer">−</button>
        </div>
        <button type="button" class="btn-text" @click="addSkill">+ Ajouter une compétence</button>
      </div>

      <fieldset class="fieldset">
        <legend>Forfait</legend>
        <label class="radio-label">
          <input v-model="form.plan" type="radio" value="free" />
          <span>Gratuit — 3 offres et 3 demandes / mois</span>
        </label>
        <label class="radio-label">
          <input v-model="form.plan" type="radio" value="paid" />
          <span>Payant — 9,99 $/mois, illimité</span>
        </label>
      </fieldset>

      <button type="submit" class="btn btn-primary btn-block" :disabled="loading">
        {{ loading ? 'Inscription…' : 'Créer mon compte' }}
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
  background: var(--surface);
  border: 1px solid rgba(255, 255, 255, 0.12);
}

.avatar-preview img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.btn-browse {
  padding: 0.5rem 1rem;
  font-size: 0.9rem;
  background: var(--surface);
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 8px;
  color: var(--text);
  cursor: pointer;
  min-height: var(--touch-min);
}

.btn-browse:hover:not(:disabled) {
  border-color: var(--accent);
  color: var(--accent);
}

.avatar-error {
  color: #fca5a5;
  font-size: 0.85rem;
  margin-top: 0.35rem;
}

.cv-filename {
  font-size: 0.9rem;
  color: var(--muted);
}

.field input[type="text"],
.field input[type="email"],
.field input[type="password"],
.field input[type="url"] {
  width: 100%;
  padding: 0.65rem 0.75rem;
  font-size: 1rem;
  background: var(--surface);
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 8px;
  color: var(--text);
  min-height: var(--touch-min);
}

.field input:focus {
  outline: none;
  border-color: var(--accent);
  box-shadow: 0 0 0 2px rgba(56, 189, 248, 0.25);
}

.url-indicator {
  font-size: 0.85rem;
  color: var(--accent);
  margin-top: 0.35rem;
  word-break: break-all;
}

.hint {
  font-size: 0.8rem;
  color: var(--muted);
  margin-top: 0.25rem;
}

.fieldset {
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 8px;
  padding: 1rem;
  margin-bottom: 1rem;
}

.fieldset legend {
  font-size: 0.9rem;
  color: var(--muted);
  padding: 0 0.5rem;
}

.field-row {
  display: grid;
  grid-template-columns: 1fr 2fr;
  gap: 0.75rem;
}

.skill-row {
  display: flex;
  gap: 0.5rem;
  margin-bottom: 0.5rem;
}

.skill-row input {
  flex: 1;
  padding: 0.65rem 0.75rem;
  font-size: 1rem;
  background: var(--surface);
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 8px;
  color: var(--text);
  min-height: var(--touch-min);
}

.btn-icon {
  width: var(--touch-min);
  min-width: var(--touch-min);
  height: var(--touch-min);
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: var(--surface);
  color: var(--muted);
  font-size: 1.25rem;
  cursor: pointer;
}

.btn-icon:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.btn-text {
  background: none;
  border: none;
  color: var(--accent);
  font-size: 0.9rem;
  cursor: pointer;
  padding: 0.25rem 0;
}

.radio-label {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 0.75rem;
  cursor: pointer;
  font-size: 0.9rem;
}

.radio-label input {
  width: 1.125rem;
  height: 1.125rem;
}

.btn-block {
  width: 100%;
  margin-top: 0.5rem;
}
</style>
