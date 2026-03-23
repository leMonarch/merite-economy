<script setup>
import { ref, onMounted, nextTick } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { useAuth } from '../composables/useAuth';

const router = useRouter();
const route = useRoute();
const { apiFetch, isLoggedIn } = useAuth();
const agreements = ref([]);
const loading = ref(true);
const modal = ref(null);
const currentAgreement = ref(null);
const modalType = ref('');
const scheduledAt = ref('');
const hoursActual = ref('');
const rating = ref(5);
const ratingComment = ref('');
const submitLoading = ref(false);
const error = ref('');

onMounted(async () => {
  if (!isLoggedIn.value) {
    router.push('/connexion');
    return;
  }
  await load();
  const agreementId = route.query.agreement;
  if (agreementId) {
    await nextTick();
    const el = document.getElementById(`agreement-${agreementId}`);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
});

async function load() {
  loading.value = true;
  try {
    const r = await apiFetch('/api/agreements');
    const data = await r.json();
    agreements.value = data.agreements ?? [];
  } catch (_) {
    agreements.value = [];
  } finally {
    loading.value = false;
  }
}

function openSchedule(a) {
  currentAgreement.value = a;
  modalType.value = 'schedule';
  scheduledAt.value = a.scheduled_at ? new Date(a.scheduled_at).toISOString().slice(0, 16) : '';
  error.value = '';
  modal.value?.showModal?.();
}

function openComplete(a) {
  currentAgreement.value = a;
  modalType.value = 'complete';
  hoursActual.value = a.estimated_hours || '';
  error.value = '';
  modal.value?.showModal?.();
}

function openRate(a) {
  currentAgreement.value = a;
  modalType.value = 'rate';
  rating.value = 5;
  ratingComment.value = '';
  error.value = '';
  modal.value?.showModal?.();
}

function closeModal() {
  modal.value?.close?.();
  currentAgreement.value = null;
}

async function submitSchedule() {
  if (!currentAgreement.value) return;
  submitLoading.value = true;
  error.value = '';
  try {
    const r = await apiFetch(`/api/agreements/${currentAgreement.value.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ scheduled_at: scheduledAt.value || null }),
    });
    if (!r.ok) {
      const d = await r.json();
      error.value = d.error || 'Erreur';
      return;
    }
    closeModal();
    load();
  } catch (_) {
    error.value = 'Erreur réseau';
  } finally {
    submitLoading.value = false;
  }
}

async function submitStart(a) {
  try {
    const r = await apiFetch(`/api/agreements/${a.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'in_progress' }),
    });
    if (r.ok) load();
  } catch (_) {}
}

async function submitComplete() {
  if (!currentAgreement.value) return;
  const hours = Math.max(0, Number(hoursActual.value));
  submitLoading.value = true;
  error.value = '';
  try {
    const r = await apiFetch(`/api/agreements/${currentAgreement.value.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'completed', hours_actual: hours }),
    });
    if (!r.ok) {
      const d = await r.json();
      error.value = d.error || 'Erreur';
      return;
    }
    closeModal();
    load();
  } catch (_) {
    error.value = 'Erreur réseau';
  } finally {
    submitLoading.value = false;
  }
}

async function submitRate() {
  if (!currentAgreement.value) return;
  submitLoading.value = true;
  error.value = '';
  try {
    const r = await apiFetch(`/api/agreements/${currentAgreement.value.id}/rate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ rating: rating.value, comment: ratingComment.value.trim() || undefined }),
    });
    if (!r.ok) {
      const d = await r.json();
      error.value = d.error || 'Erreur';
      return;
    }
    closeModal();
    load();
  } catch (_) {
    error.value = 'Erreur réseau';
  } finally {
    submitLoading.value = false;
  }
}

function statusLabel(s) {
  return s === 'agreed' ? 'Convenu' : s === 'in_progress' ? 'En cours' : 'Terminé';
}
</script>

<template>
  <div class="page-agreements">
    <h1>Mes accords</h1>
    <p class="page-desc">Calendrier commun, horodateur et satisfaction après réalisation.</p>
    <p v-if="loading" class="muted">Chargement…</p>
    <ul v-else-if="agreements.length" class="agreement-list">
      <li :id="`agreement-${a.id}`" v-for="a in agreements" :key="a.id" class="agreement-card card">
        <div class="agreement-main">
          <span class="other-name">{{ a.other_name }}</span>
          <span class="skill">{{ a.skill_name }}</span>
          <span class="hours">Estimé : {{ a.estimated_hours }} h</span>
          <span v-if="a.hours_actual != null" class="hours-actual">Réel : {{ a.hours_actual }} h</span>
          <span v-if="a.scheduled_at" class="scheduled">
            Prévu : {{ new Date(a.scheduled_at).toLocaleString('fr-FR') }}
          </span>
          <span class="status" :class="a.status">{{ statusLabel(a.status) }}</span>
        </div>
        <div class="agreement-actions">
          <template v-if="a.status === 'agreed'">
            <button type="button" class="btn btn-small btn-secondary" @click="openSchedule(a)">Planifier</button>
            <button type="button" class="btn btn-small btn-primary" @click="submitStart(a)">Démarrer</button>
          </template>
          <template v-else-if="a.status === 'in_progress'">
            <button type="button" class="btn btn-small btn-primary" @click="openComplete(a)">Terminer</button>
          </template>
          <template v-else-if="a.status === 'completed' && !a.i_am_provider">
            <button type="button" class="btn btn-small btn-primary" @click="openRate(a)">Noter la satisfaction</button>
          </template>
        </div>
      </li>
    </ul>
    <p v-else class="muted">Aucun accord. Acceptez une offre ou une demande pour en créer un.</p>

    <dialog ref="modal" class="modal" @cancel="closeModal">
      <template v-if="modalType === 'schedule'">
        <h3>Planifier le créneau</h3>
        <div class="field">
          <label for="scheduled_at">Date et heure</label>
          <input id="scheduled_at" v-model="scheduledAt" type="datetime-local" />
        </div>
        <p v-if="error" class="form-error">{{ error }}</p>
        <div class="modal-actions">
          <button type="button" class="btn btn-secondary" @click="closeModal">Annuler</button>
          <button type="button" class="btn btn-primary" :disabled="submitLoading" @click="submitSchedule">
            {{ submitLoading ? 'Envoi…' : 'Enregistrer' }}
          </button>
        </div>
      </template>
      <template v-else-if="modalType === 'complete'">
        <h3>Terminer et enregistrer les heures</h3>
        <div class="field">
          <label for="hours_actual">Heures réelles effectuées</label>
          <input id="hours_actual" v-model="hoursActual" type="number" min="0" step="0.25" />
        </div>
        <p v-if="error" class="form-error">{{ error }}</p>
        <div class="modal-actions">
          <button type="button" class="btn btn-secondary" @click="closeModal">Annuler</button>
          <button type="button" class="btn btn-primary" :disabled="submitLoading" @click="submitComplete">
            {{ submitLoading ? 'Envoi…' : 'Terminer' }}
          </button>
        </div>
      </template>
      <template v-else-if="modalType === 'rate'">
        <h3>Noter la satisfaction</h3>
        <p class="modal-desc">Votre note alimente le score de confiance du travailleur.</p>
        <div class="field">
          <label>Note (1 à 5)</label>
          <div class="rating-row">
            <button
              v-for="i in 5"
              :key="i"
              type="button"
              class="rating-btn"
              :class="{ active: rating >= i }"
              @click="rating = i"
            >
              {{ i }}
            </button>
          </div>
        </div>
        <div class="field">
          <label for="rating_comment">Commentaire (optionnel)</label>
          <textarea id="rating_comment" v-model="ratingComment" rows="2" placeholder="Comment s'est passé le travail ?" />
        </div>
        <p v-if="error" class="form-error">{{ error }}</p>
        <div class="modal-actions">
          <button type="button" class="btn btn-secondary" @click="closeModal">Annuler</button>
          <button type="button" class="btn btn-primary" :disabled="submitLoading" @click="submitRate">
            {{ submitLoading ? 'Envoi…' : 'Envoyer la note' }}
          </button>
        </div>
      </template>
    </dialog>
  </div>
</template>

<style scoped>
.page-agreements {
  max-width: 640px;
  margin: 0 auto;
  padding: 0 0 2rem;
}

.page-agreements h1 {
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

.agreement-list {
  list-style: none;
  padding: 0;
  margin: 0;
}

.agreement-card {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  padding: 1rem;
  margin-bottom: 0.75rem;
  border-radius: 10px;
  border: 1px solid rgba(255, 255, 255, 0.06);
  background: var(--surface);
}

.agreement-main {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem 1rem;
}

.other-name {
  font-weight: 600;
}

.skill {
  color: var(--accent);
  font-size: 0.9rem;
}

.hours, .hours-actual, .scheduled {
  font-size: 0.85rem;
  color: var(--muted);
}

.status {
  font-size: 0.85rem;
  padding: 0.2rem 0.5rem;
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.06);
}

.status.in_progress {
  background: rgba(56, 189, 248, 0.2);
  color: var(--accent);
}

.status.completed {
  background: rgba(34, 197, 94, 0.2);
  color: #86efac;
}

.agreement-actions {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
}

.btn-small {
  padding: 0.35rem 0.65rem;
  font-size: 0.85rem;
}

.modal {
  padding: 1.25rem;
  border-radius: 12px;
  border: 1px solid rgba(255, 255, 255, 0.15);
  background: var(--surface);
  max-width: 400px;
  color: var(--text);
}

.modal::backdrop {
  background: rgba(0, 0, 0, 0.5);
}

.modal h3 {
  margin-bottom: 0.5rem;
  font-size: 1.1rem;
  color: var(--text);
  font-weight: 600;
}

.modal-desc {
  color: #e2e8f0;
  font-size: 0.9rem;
  margin-bottom: 1rem;
}

.modal .field,
.field {
  margin-bottom: 1rem;
}

.modal .field label,
.field label {
  display: block;
  font-size: 0.9rem;
  color: #e2e8f0;
  margin-bottom: 0.35rem;
}

.modal .field input,
.modal .field textarea,
.field input,
.field textarea {
  width: 100%;
  padding: 0.5rem 0.75rem;
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.25);
  background: var(--bg);
  color: var(--text);
  font-size: 1rem;
}

.modal .field input::placeholder,
.modal .field textarea::placeholder,
.field input::placeholder,
.field textarea::placeholder {
  color: #94a3b8;
}

.field textarea,
.modal .field textarea {
  resize: vertical;
  min-height: 60px;
}

.rating-row {
  display: flex;
  gap: 0.5rem;
}

.rating-btn {
  width: 2.5rem;
  height: 2.5rem;
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.25);
  background: var(--bg);
  color: #e2e8f0;
  font-weight: 600;
  cursor: pointer;
}

.rating-btn.active {
  background: var(--accent);
  color: var(--bg);
  border-color: var(--accent);
}

.form-error {
  color: #fca5a5;
  font-size: 0.9rem;
  margin-bottom: 0.75rem;
}

.modal-actions {
  display: flex;
  gap: 0.75rem;
  justify-content: flex-end;
  margin-top: 1rem;
}

.modal .btn-secondary {
  color: #e2e8f0;
  border-color: rgba(255, 255, 255, 0.3);
}

.modal .btn-secondary:hover {
  color: var(--text);
}
</style>
