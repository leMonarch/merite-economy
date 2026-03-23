<script setup>
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { useAuth } from '../composables/useAuth';

const router = useRouter();
const { user, apiFetch, fetchUser, isLoggedIn } = useAuth();
const searchQuery = ref('');
const searchResults = ref([]);
const searchLoading = ref(false);
const selectedUser = ref(null);
const selectedSkill = ref('');
const offerLoading = ref(false);
const offerError = ref('');
const receivedOffers = ref([]);
const receivedLoading = ref(false);
const sentOffers = ref([]);
const sentLoading = ref(false);
const acceptModal = ref(null);
const offerToAccept = ref(null);
const estimatedHours = ref(1);
const patchLoading = ref(false);
const patchError = ref('');

const mySkills = ref([]);

onMounted(async () => {
  await fetchUser();
  if (!isLoggedIn.value) {
    router.push('/connexion');
    return;
  }
  mySkills.value = user.value?.skills ?? [];
  loadReceived();
  loadSent();
});

async function searchUsers() {
  const q = searchQuery.value.trim();
  if (!q) {
    searchResults.value = [];
    return;
  }
  searchLoading.value = true;
  try {
    const r = await apiFetch(`/api/users?q=${encodeURIComponent(q)}`);
    const data = await r.json();
    searchResults.value = data.users ?? [];
  } catch (_) {
    searchResults.value = [];
  } finally {
    searchLoading.value = false;
  }
}

function selectUser(u) {
  selectedUser.value = u;
  selectedSkill.value = mySkills.value?.[0] ?? '';
  offerError.value = '';
}

function cancelOffer() {
  selectedUser.value = null;
  selectedSkill.value = '';
  offerError.value = '';
}

async function sendOffer() {
  if (!selectedUser.value || !selectedSkill.value) return;
  offerError.value = '';
  offerLoading.value = true;
  try {
    const r = await apiFetch('/api/offers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        to_user_id: selectedUser.value.id,
        skill_name: selectedSkill.value,
      }),
    });
    const data = await r.json();
    if (!r.ok) {
      offerError.value = data.error || 'Erreur';
      return;
    }
    cancelOffer();
    searchQuery.value = '';
    searchResults.value = [];
    loadReceived();
    loadSent();
  } catch (_) {
    offerError.value = 'Erreur réseau';
  } finally {
    offerLoading.value = false;
  }
}

async function loadReceived() {
  receivedLoading.value = true;
  try {
    const r = await apiFetch('/api/offers');
    const data = await r.json();
    receivedOffers.value = data.offers ?? [];
  } catch (_) {
    receivedOffers.value = [];
  } finally {
    receivedLoading.value = false;
  }
}

async function loadSent() {
  sentLoading.value = true;
  try {
    const r = await apiFetch('/api/offers?sent=1');
    const data = await r.json();
    sentOffers.value = data.offers ?? [];
  } catch (_) {
    sentOffers.value = [];
  } finally {
    sentLoading.value = false;
  }
}

function openAcceptModal(o) {
  offerToAccept.value = o;
  estimatedHours.value = 1;
  patchError.value = '';
  acceptModal.value?.showModal?.();
}

function closeAcceptModal() {
  acceptModal.value?.close?.();
  offerToAccept.value = null;
}

async function confirmAccept() {
  if (!offerToAccept.value) return;
  patchError.value = '';
  patchLoading.value = true;
  try {
    const r = await apiFetch(`/api/offers/${offerToAccept.value.id}`, {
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

async function declineOffer(o) {
  if (!confirm('Refuser cette offre ?')) return;
  try {
    const r = await apiFetch(`/api/offers/${o.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'decline' }),
    });
    if (r.ok) {
      loadReceived();
      loadSent();
    }
  } catch (_) {}
}
</script>

<template>
  <div class="page-offres">
    <h1>Offres de services</h1>
    <p class="page-desc">Proposez une de vos compétences à un membre. Il recevra une notification ici.</p>

    <section class="section">
      <h2>Proposer un service</h2>
      <p class="hint">Recherchez un utilisateur par nom ou email, puis choisissez la compétence à lui offrir.</p>
      <div class="search-row">
        <input
          v-model="searchQuery"
          type="search"
          placeholder="Nom ou email..."
          class="search-input"
          @input="searchUsers"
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
          <button type="button" class="btn btn-sm" @click="selectUser(u)">Offrir un service</button>
        </li>
      </ul>
      <p v-else-if="searchQuery.trim()" class="muted">Aucun résultat.</p>

      <div v-if="selectedUser" class="offer-form card">
        <h3>Offrir une compétence à {{ selectedUser.name }}</h3>
        <p v-if="offerError" class="form-error">{{ offerError }}</p>
        <div class="field">
          <label>Ma compétence à offrir</label>
          <select v-model="selectedSkill" class="select">
            <option v-for="s in mySkills" :key="s" :value="s">{{ s }}</option>
          </select>
        </div>
        <div class="form-actions">
          <button type="button" class="btn btn-secondary" @click="cancelOffer">Annuler</button>
          <button type="button" class="btn btn-primary" :disabled="!selectedSkill || offerLoading" @click="sendOffer">
            {{ offerLoading ? 'Envoi…' : 'Envoyer l\'offre' }}
          </button>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="section-head-row">
        <h2>Offres envoyées</h2>
        <RouterLink to="/accords" class="link-accords">Mes accords</RouterLink>
      </div>
      <p class="hint">Historique des offres que vous avez proposées. Une fois acceptée, convenez du calendrier et des heures dans Mes accords.</p>
      <p v-if="sentLoading" class="muted">Chargement…</p>
      <ul v-else-if="sentOffers.length" class="offer-list">
        <li v-for="o in sentOffers" :key="o.id" class="offer-card card">
          <div class="offer-from">
            <span class="name">À {{ o.to_name }}</span>
            <span class="skill">propose : {{ o.skill_name }}</span>
          </div>
          <div class="offer-actions">
            <span class="offer-status" :class="o.status">{{ o.status === 'pending' ? 'En attente' : o.status === 'accepted' ? 'Acceptée' : 'Refusée' }}</span>
            <RouterLink v-if="o.status === 'accepted' && o.agreement_id" :to="`/accords?agreement=${o.agreement_id}`" class="btn btn-small btn-primary">Voir l'accord</RouterLink>
          </div>
        </li>
      </ul>
      <p v-else class="muted">Aucune offre envoyée.</p>
    </section>

    <section class="section">
      <h2>Offres reçues</h2>
      <p class="hint">Les membres qui vous ont proposé un de leurs services.</p>
      <p v-if="receivedLoading" class="muted">Chargement…</p>
      <ul v-else-if="receivedOffers.length" class="offer-list">
        <li v-for="o in receivedOffers" :key="o.id" class="offer-card card">
          <div class="offer-from">
            <span class="name">{{ o.from_name }}</span>
            <span class="skill">propose : {{ o.skill_name }}</span>
          </div>
          <div class="offer-actions">
            <span class="offer-status" :class="o.status">{{ o.status === 'pending' ? 'En attente' : o.status === 'accepted' ? 'Acceptée' : 'Refusée' }}</span>
            <template v-if="o.status === 'pending'">
              <button type="button" class="btn btn-small btn-primary" @click="openAcceptModal(o)">Accepter</button>
              <button type="button" class="btn btn-small btn-secondary" @click="declineOffer(o)">Refuser</button>
            </template>
          </div>
        </li>
      </ul>
      <p v-else class="muted">Aucune offre reçue.</p>
      <dialog ref="acceptModal" class="modal" @cancel="closeAcceptModal">
        <h3>Accepter l'offre</h3>
        <p v-if="offerToAccept" class="modal-desc">{{ offerToAccept.from_name }} — {{ offerToAccept.skill_name }}</p>
        <div class="field">
          <label for="estimated_hours_offer">Nombre d'heures estimé</label>
          <input id="estimated_hours_offer" v-model.number="estimatedHours" type="number" min="0.5" step="0.5" />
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
.page-offres {
  width: 100%;
  max-width: 720px;
  margin: 0 auto;
  padding: 0 0 2rem;
}

.page-offres h1 {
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
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  padding: 0.75rem 0;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
}

.user-info {
  flex: 1;
  min-width: 0;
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

.card {
  background: var(--surface);
  border-radius: 12px;
  padding: 1rem;
  margin-top: 1rem;
}

.offer-form h3 {
  font-size: 1rem;
  margin-bottom: 1rem;
}

.form-error {
  color: #fca5a5;
  font-size: 0.9rem;
  margin-bottom: 0.75rem;
}

.field {
  margin-bottom: 1rem;
}

.field label {
  display: block;
  font-size: 0.9rem;
  color: var(--muted);
  margin-bottom: 0.35rem;
}

.select {
  width: 100%;
  padding: 0.65rem 0.75rem;
  font-size: 1rem;
  background: var(--bg);
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 8px;
  color: var(--text);
  min-height: var(--touch-min);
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

.offer-list {
  list-style: none;
  padding: 0;
  margin: 0;
}

.offer-card {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  margin-bottom: 0.5rem;
}

.offer-from .name {
  font-weight: 600;
}

.offer-from .skill {
  display: block;
  font-size: 0.9rem;
  color: var(--muted);
}

.offer-status {
  font-size: 0.85rem;
}

.offer-status.pending {
  color: var(--accent);
}

.offer-actions {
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

.offer-status.accepted {
  color: #86efac;
}

.offer-status.declined {
  color: var(--muted);
}
</style>
