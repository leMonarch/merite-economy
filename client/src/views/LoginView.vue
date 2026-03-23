<script setup>
import { ref, reactive } from 'vue';
import { useRouter } from 'vue-router';
import { useAuth } from '../composables/useAuth';
import { RouterLink } from 'vue-router';

const router = useRouter();
const { setAuth } = useAuth();

const error = ref('');
const loading = ref(false);
const form = reactive({ email: '', password: '' });

async function onSubmit() {
  error.value = '';
  loading.value = true;
  try {
    const r = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: form.email.trim(), password: form.password }),
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) {
      error.value = data.error || 'Erreur lors de la connexion.';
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
    <h1>Connexion</h1>
    <p class="page-desc">Accédez à votre compte travailleur.</p>

    <form class="form" @submit.prevent="onSubmit">
      <p v-if="error" class="form-error" role="alert">{{ error }}</p>

      <div class="field">
        <label for="email">Email</label>
        <input id="email" v-model="form.email" type="email" required autocomplete="email" />
      </div>

      <div class="field">
        <label for="password">Mot de passe</label>
        <input id="password" v-model="form.password" type="password" required autocomplete="current-password" />
      </div>

      <button type="submit" class="btn btn-primary btn-block" :disabled="loading">
        {{ loading ? 'Connexion…' : 'Se connecter' }}
      </button>
    </form>

    <p class="form-footer">
      Pas encore de compte ? <RouterLink to="/inscription" class="link">S'inscrire</RouterLink>
    </p>
  </div>
</template>

<style scoped>
.page-form {
  width: 100%;
  max-width: 400px;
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

.field input {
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

.btn-block {
  width: 100%;
  margin-top: 0.5rem;
}

.form-footer {
  margin-top: 1.5rem;
  text-align: center;
  font-size: 0.9rem;
  color: var(--muted);
}

.link {
  color: var(--accent);
  text-decoration: none;
}

.link:hover {
  text-decoration: underline;
}
</style>
