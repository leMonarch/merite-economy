<script setup>
import { RouterLink } from 'vue-router';
</script>

<template>
  <div class="landing">
    <section class="hero">
      <h1>Économie du mérite · Temps = temps</h1>
      <p class="hero-lead">
        Un <strong>crédit</strong> = 1 heure de travail de base. Votre revenu = les heures que vous faites,
        plus un <strong>bonus</strong> selon votre efficacité et la confiance que vous inspirez.
      </p>
      <div class="hero-actions">
        <RouterLink to="/inscription" class="btn btn-primary">Créer un compte</RouterLink>
        <RouterLink to="/connexion" class="btn btn-secondary">Se connecter</RouterLink>
      </div>
    </section>

    <section class="block">
      <h2>Unité de base</h2>
      <p>
        <strong>1 crédit-temps = 1 heure de travail de base.</strong> Les échanges se font en crédits.
        Tout nouvel inscrit reçoit <strong>1 crédit d'essai</strong> pour découvrir un service.
      </p>
    </section>

    <section class="block">
      <h2>Revenu</h2>
      <p class="formula formula-full">
        <strong>Bonus =</strong> efficacité × confiance &nbsp; | &nbsp; <strong>Production totale =</strong> heures × bonus
      </p>
      <p class="formula-example">
        Exemple : 40 h, efficacité 1,2, confiance 1,1 → bonus = 1,32 → production = 52,8.
      </p>
      <p class="formula-hint">
        L'efficacité reflète les compétences techniques ; la confiance reflète la capacité à les appliquer. Les deux scores sont typiquement entre <strong>0,5 et 1,5</strong>.
      </p>
      <ul class="param-list">
        <li><strong>Efficacité</strong> : score reflétant les compétences techniques.</li>
        <li><strong>Confiance</strong> : score reflétant la capacité à appliquer les compétences (évaluations).</li>
      </ul>
      <p>
        Le principe « temps = temps » : vous gagnez d'abord les heures que vous faites ; le bonus (efficacité × confiance) s'applique à ces heures.
      </p>
    </section>

    <section class="block">
      <h2>Objectifs du modèle</h2>
      <ul class="goals-list">
        <li>Conserver le principe temps = temps</li>
        <li>Valoriser l'efficacité</li>
        <li>Valoriser la confiance</li>
        <li>Garder un système simple et stable</li>
      </ul>
    </section>

    <section class="block plans">
      <h2>Forfaits</h2>
      <div class="plan-cards">
        <div class="plan-card">
          <h3>Gratuit</h3>
          <p class="plan-price">0 €</p>
          <p><strong>3 offres</strong> et <strong>3 demandes</strong> de services par mois.</p>
        </div>
        <div class="plan-card plan-card-featured">
          <h3>Illimité</h3>
          <p class="plan-price">9,99 $ <span class="plan-period">/ mois</span></p>
          <p>Offres et demandes de services <strong>illimitées</strong>.</p>
        </div>
      </div>
    </section>

    <section class="block cta">
      <RouterLink to="/inscription" class="btn btn-primary">S'inscrire</RouterLink>
    </section>
  </div>
</template>

<style scoped>
.landing {
  width: 100%;
  max-width: 720px;
  margin: 0 auto;
}

.hero {
  text-align: center;
  padding: 1.5rem 0 2rem;
}

.hero h1 {
  font-size: clamp(1.5rem, 5vw, 2rem);
  font-weight: 700;
  color: var(--text);
  line-height: 1.3;
  margin-bottom: 1rem;
}

.hero-lead {
  color: var(--muted);
  font-size: 1rem;
  line-height: 1.6;
  margin-bottom: 1.5rem;
}

.hero-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  justify-content: center;
}

.block {
  padding: 1.5rem 0;
  border-top: 1px solid rgba(255, 255, 255, 0.06);
}

.block h2 {
  font-size: 1.15rem;
  color: var(--accent);
  margin-bottom: 0.75rem;
}

.block p {
  color: var(--muted);
  font-size: 0.9375rem;
  line-height: 1.6;
}

.formula {
  font-size: 0.9rem;
  color: var(--text);
  margin-bottom: 1rem;
}

.formula sup {
  font-size: 0.75em;
}

.formula-full {
  font-size: 1rem;
}

.formula-example {
  font-size: 0.9rem;
  color: var(--muted);
  margin-top: 0.5rem;
}

.formula-hint {
  font-size: 0.85rem;
  color: var(--muted);
  margin-top: 0.25rem;
  margin-bottom: 1rem;
}

.param-list,
.goals-list {
  margin: 0.75rem 0 0;
  padding-left: 1.25rem;
  color: var(--muted);
  font-size: 0.9375rem;
  line-height: 1.7;
}

.param-list li,
.goals-list li {
  margin-bottom: 0.35rem;
}

.goals-list {
  list-style: none;
  padding-left: 0;
}

.goals-list li {
  padding-left: 1.25rem;
  position: relative;
}

.goals-list li::before {
  content: '✓';
  position: absolute;
  left: 0;
  color: var(--accent);
  font-weight: 700;
}

.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: var(--touch-min);
  padding: 0.6rem 1.25rem;
  border-radius: 10px;
  font-size: 0.9375rem;
  font-weight: 600;
  text-decoration: none;
  border: none;
  cursor: pointer;
}

.btn-primary {
  background: var(--accent);
  color: var(--bg);
}

.btn-primary:hover,
.btn-primary:focus-visible {
  filter: brightness(1.1);
}

.btn-secondary {
  background: transparent;
  color: var(--muted);
  border: 1px solid rgba(255, 255, 255, 0.2);
}

.btn-secondary:hover,
.btn-secondary:focus-visible {
  color: var(--text);
  border-color: var(--muted);
}

.plans .plan-cards {
  display: grid;
  gap: 1rem;
  margin-top: 1rem;
}

.plan-card {
  background: var(--surface);
  border-radius: 12px;
  padding: 1.25rem;
  border: 1px solid rgba(255, 255, 255, 0.06);
}

.plan-card-featured {
  border-color: var(--accent);
  box-shadow: 0 0 0 1px var(--accent);
}

.plan-card h3 {
  font-size: 1rem;
  color: var(--text);
  margin-bottom: 0.25rem;
}

.plan-price {
  font-size: 1.25rem;
  color: var(--accent);
  margin-bottom: 0.5rem;
}

.plan-period {
  font-size: 0.85rem;
  color: var(--muted);
  font-weight: 400;
}

.cta {
  text-align: center;
  padding-bottom: 2rem;
}
</style>
