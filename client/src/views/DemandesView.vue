<script setup>
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { useAuth } from '../composables/useAuth';

const router = useRouter();
const { apiFetch, fetchUser, isLoggedIn } = useAuth();
const skillQuery = ref('');
const searchResults = ref([]);
const searchLoading = ref(false);
const selectedUser = ref(null);
const selectedSkill = ref('');
const requestLoading = ref(false);
const requestError = ref('');
const receivedRequests = ref([]);
const receivedLoading = ref(false);
const sentRequests = ref([]);
const sentLoading = ref(false);
const acceptModal = ref(null);
const requestToAccept = ref(null);
const estimatedHours = ref(1);
const patchLoading = ref(false);
const patchError = ref('');

onMounted(async () => {
  await fetchUser();
  if (!isLoggedIn.value) {
    router.push('/connexion');
    return;
  }
  loadReceived();
  loadSent();
});

async function searchBySkill() {
  const skill = skillQuery.value.trim();
  if (!skill) {
    searchResults.value = [];
    return;
  }
  searchLoading.value = true;
  try {
    const r = await apiFetch(`/api/users?skill=${encodeURIComponent(skill)}`);
    const data = await r.json();
    searchResults.value = data.users ?? [];
  } catch (_) {
    searchResults.value = [];
  } finally {
    searchLoading.value = false;
  }
}

function selectUser(u, skill) {
  selectedUser.value = u;
  selectedSkill.value = skill ?? (u.skills?.includes(skillQuery.value.trim()) ? skillQuery.value.trim() : u.skills?.[0]) ?? '';
  requestError.value = '';
}

function cancelRequest() {
  selectedUser.value = null;
  selectedSkill.value = '';
  requestError.value = '';
}

async function sendRequest() {
  if (!selectedUser.value || !selectedSkill.value) return;
  requestError.value = '';
  requestLoading.value = true;
  try {
    const r = await apiFetch('/api/requests', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        to_user_id: selectedUser.value.id,
        skill_name: selectedSkill.value,
      }),
    });
    const data = await r.json();
    if (!r.ok) {
      requestError.value = data.error || 'Erreur';
      return;
    }
    cancelRequest();
    skillQuery.value = '';
    searchResults.value = [];
    loadReceived();
    loadSent();
  } catch (_) {
    requestError.value = 'Erreur réseau';
  } finally {
    requestLoading.value = false;
  }
}

async function loadReceived() {
  receivedLoading.value = true;
  try {
    const r = await apiFetch('/api/requests');
    const data = await r.json();
    receivedRequests.value = data.requests ?? [];
  } catch (_) {
    receivedRequests.value = [];
  } finally {
    receivedLoading.value = false;
  }
}

async function loadSent() {
  sentLoading.value = true;
  try {
    const r = await apiFetch('/api/requests?sent=1');
    const data = await r.json();
    sentRequests.value = data.requests ?? [];
  } catch (_) {
    sentRequests.value = [];
  } finally {
    sentLoading.value = false;
  }
}

function openAcceptModal(r) {
  requestToAccept.value = r;
  estimatedHours.value = 1;
  patchError.value = '';
  acceptModal.value?.showModal?.();
}

function closeAcceptModal() {
  acceptModal.value?.close?.();
  requestToAccept.value = null;
}

async function confirmAccept() {
  if (!requestToAccept.value) return;
  patchError.value = '';
  patchLoading.value = true;
  try {
    const r = await apiFetch(`/api/requests/${requestToAccept.value.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'accept', estimated_hours: Number(estimatedHours.value) || 1 }),
    });
    const data = await r.json();
    if (!r.ok) {
      patchError.value = data.error || 'Erreur';
      return;
    }
    closeAcceptModal();
    loadReceived();
    loadSent();
  } catch (_) {
    patchError.value = 'Erreur réseau';
  } finally {
    patchLoading.value = false;
  }
}

async function declineRequest(r) {
  if (!confirm('Refuser cette demande ?')) return;
  try {
    const res = await apiFetch(`/api/requests/${r.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'decline' }),
    });
    if (res.ok) {
      loadReceived();
      loadSent();
    }
  } catch (_) {}
}
</script>

<template>
  <div class="page-demandes">
    <h1>Demandes de services</h1>
    <p class="page-desc">Recherchez par compétence : affiche qui peut faire la tâche. En sélectionnant quelqu’un, il reçoit une notification dans ses Demandes de services.</p>

    <section class="section">
      <h2>Demander un service</h2>
      <p class="hint">Recherchez une compétence pour voir les membres qui la proposent.</p>
      <div class="search-row">
        <input
          v-model="skillQuery"
          type="search"
          placeholder="Ex. Plomberie, Graphisme..."
          class="search-input"
          @input="searchBySkill"
        />
      </div>
      <p v-if="searchLoading" class="muted">Recherche…</p>
      <ul v-else-if="searchResults.length" class="user-list">
        <li v-for="u in searchResults" :key="u.id" class="user-card">
          <div class="user-info">
            <span class="user-name">{{ u.name }}</span>
            <span v-if="u.city || u.country" class="user-meta">{{ [u.city, u.country].filter(Boolean).join(', ') }}</span>
            <span v-if="u.skills?.length" class="user-skills">{{ u.skills.join(', ') }}</span>
          </div>
          <div class="user-actions">
            <button
              v-for="s in (u.skills || []).filter(s => skillQuery.trim() === '' || s.toLowerCase().includes(skillQuery.trim().toLowerCase()))"
              :key="s"
              type="button"
              class="btn btn-sm"
              @click="selectUser(u, s)"
            >
              Demander {{ s }}
            </button>
            <button
              v-if="!u.skills?.length"
              type="button"
              class="btn btn-sm"
              @click="selectUser(u)"
            >
              Demander un service
            </button>
          </div>
        </li>
      </ul>
      <p v-else-if="skillQuery.trim()" class="muted">Aucun résultat pour cette compétence.</p>

      <div v-if="selectedUser" class="request-form card">
        <h3>Demander un service à {{ selectedUser.name }}</h3>
        <p v-if="requestError" class="form-error">{{ requestError }}</p>
        <p class="confirm-skill"><strong>Compétence :</strong> {{ selectedSkill }}</p>
        <div class="form-actions">
          <button type="button" class="btn btn-secondary" @click="cancelRequest">Annuler</button>
          <button type="button" class="btn btn-primary" :disabled="requestLoading" @click="sendRequest">
            {{ requestLoading ? 'Envoi…' : 'Envoyer la demande' }}
          </button>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="section-head-row">
        <h2>Demandes envoyées</h2>
        <RouterLink to="/accords" class="link-accords">Mes accords</RouterLink>
      </div>
      <p class="hint">Historique des demandes que vous avez faites. Une fois acceptée, convenez du calendrier et des heures dans Mes accords.</p>
      <p v-if="sentLoading" class="muted">Chargement…</p>
      <ul v-else-if="sentRequests.length" class="request-list">
        <li v-for="r in sentRequests" :key="r.id" class="request-card card">
          <div class="request-from">
            <span class="name">À {{ r.to_name }}</span>
            <span class="skill">demande : {{ r.skill_name }}</span>
          </div>
          <div class="request-actions">
            <span class="request-status" :class="r.status">{{ r.status === 'pending' ? 'En attente' : r.status === 'accepted' ? 'Acceptée' : 'Refusée' }}</span>
            <RouterLink v-if="r.status === 'accepted' && r.agreement_id" :to="`/accords?agreement=${r.agreement_id}`" class="btn btn-small btn-primary">Voir l'accord</RouterLink>
          </div>
        </li>
      </ul>
      <p v-else class="muted">Aucune demande envoyée.</p>
    </section>

    <section class="section">
      <h2>Demandes reçues</h2>
      <p class="hint">Les membres qui vous ont demandé un de vos services.</p>
      <p v-if="receivedLoading" class="muted">Chargement…</p>
      <ul v-else-if="receivedRequests.length" class="request-list">
        <li v-for="r in receivedRequests" :key="r.id" class="request-card card">
          <div class="request-from">
            <span class="name">{{ r.from_name }}</span>
            <span class="skill">demande : {{ r.skill_name }}</span>
          </div>
          <div class="request-actions">
            <span class="request-status" :class="r.status">{{ r.status === 'pending' ? 'En attente' : r.status === 'accepted' ? 'Acceptée' : 'Refusée' }}</span>
            <template v-if="r.status === 'pending'">
              <button type="button" class="btn btn-small btn-primary" @click="openAcceptModal(r)">Accepter</button>
              <button type="button" class="btn btn-small btn-secondary" @click="declineRequest(r)">Refuser</button>
            </template>
          </div>
        </li>
      </ul>
      <p v-else class="muted">Aucune demande reçue.</p>
      <dialog ref="acceptModal" class="modal" @cancel="closeAcceptModal">
        <h3>Accepter la demande</h3>
        <p v-if="requestToAccept" class="modal-desc">{{ requestToAccept.from_name }} — {{ requestToAccept.skill_name }}</p>
        <div class="field">
          <label for="estimated_hours_request">Nombre d'heures estimé</label>
          <input id="estimated_hours_request" v-model.number="estimatedHours" type="number" min="0.5" step="0.5" />
        </div>
        <p v-if="patchError" class="form-error">{{ patchError }}</p>
        <div class="modal-actions">
          <button type="button" class="btn btn-secondary" @click="closeAcceptModal">Annuler</button>
          <button type="button" class="btn btn-primary" :disabled="patchLoading" @click="confirmAccept">
            {{ patchLoading ? 'Envoi…' : 'Accepter' }}
          </button>
        </div>
      </dialog>
    </section>
  </div>
</template>

<style scoped>
.page-demandes {
  width: 100%;
  max-width: 720px;
  margin: 0 auto;
  padding: 0 0 2rem;
}

.page-demandes h1 {
  font-size: 1.5rem;
  margin-bottom: 0.5rem;
}

.page-desc {
  color: var(--muted);
  font-size: 0.9rem;
  margin-bottom: 1.5rem;
}

.section {
  margin-bottom: 2rem;
}

.section-head-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-bottom: 0.5rem;
}

.section-head-row h2 {
  margin-bottom: 0;
}

.link-accords {
  font-size: 0.9rem;
  color: var(--accent);
  text-decoration: none;
  font-weight: 600;
}

.link-accords:hover {
  text-decoration: underline;
}

.section h2 {
  font-size: 1.1rem;
  color: var(--accent);
  margin-bottom: 0.5rem;
}

.hint {
  font-size: 0.85rem;
  color: var(--muted);
  margin-bottom: 0.75rem;
}

.search-row {
  margin-bottom: 1rem;
}

.search-input {
  width: 100%;
  padding: 0.65rem 0.75rem;
  font-size: 1rem;
  background: var(--surface);
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 8px;
  color: var(--text);
  min-height: var(--touch-min);
}

.user-list {
  list-style: none;
  padding: 0;
  margin: 0 0 1rem;
}

.user-card {
  padding: 0.75rem 0;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
}

.user-info {
  margin-bottom: 0.5rem;
}

.user-name {
  font-weight: 600;
  display: block;
}

.user-meta,
.user-skills {
  font-size: 0.85rem;
  color: var(--muted);
  display: block;
  margin-top: 0.25rem;
}

.user-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.card {
  background: var(--surface);
  border-radius: 12px;
  padding: 1rem;
  margin-top: 1rem;
}

.request-form h3 {
  font-size: 1rem;
  margin-bottom: 1rem;
}

.confirm-skill {
  margin-bottom: 1rem;
  font-size: 0.95rem;
}

.form-error {
  color: #fca5a5;
  font-size: 0.9rem;
  margin-bottom: 0.75rem;
}

.form-actions {
  display: flex;
  gap: 0.75rem;
  margin-top: 1rem;
}

.btn {
  padding: 0.5rem 1rem;
  border-radius: 8px;
  font-size: 0.9rem;
  cursor: pointer;
  border: none;
  min-height: var(--touch-min);
}

.btn-sm {
  padding: 0.4rem 0.75rem;
  font-size: 0.85rem;
}

.btn-primary {
  background: var(--accent);
  color: var(--bg);
}

.btn-secondary {
  background: transparent;
  color: var(--muted);
  border: 1px solid rgba(255, 255, 255, 0.2);
}

.muted {
  color: var(--muted);
  font-size: 0.9rem;
}

.request-list {
  list-style: none;
  padding: 0;
  margin: 0;
}

.request-card {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  margin-bottom: 0.5rem;
}

.request-from .name {
  font-weight: 600;
}

.request-from .skill {
  display: block;
  font-size: 0.9rem;
  color: var(--muted);
}

.request-status {
  font-size: 0.85rem;
}

.request-status.pending {
  color: var(--accent);
}

.request-actions {
  display: flex;
  align-items: center;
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
  max-width: 360px;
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

.modal .field {
  margin-bottom: 1rem;
}

.modal .field label {
  display: block;
  font-size: 0.9rem;
  color: #e2e8f0;
  margin-bottom: 0.35rem;
}

.modal .field input {
  width: 100%;
  padding: 0.5rem 0.75rem;
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.25);
  background: var(--bg);
  color: var(--text);
  font-size: 1rem;
}

.modal .field input::placeholder {
  color: #94a3b8;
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

.request-status.accepted {
  color: #86efac;
}

.request-status.declined {
  color: var(--muted);
}
</style>
