import { createRouter, createWebHistory } from 'vue-router';
import LandingView from '../views/LandingView.vue';
import RegisterView from '../views/RegisterView.vue';
import LoginView from '../views/LoginView.vue';
import OffresView from '../views/OffresView.vue';
import DemandesView from '../views/DemandesView.vue';
import ProfilView from '../views/ProfilView.vue';
import ProfilEditView from '../views/ProfilEditView.vue';
import NotificationsView from '../views/NotificationsView.vue';
import AgreementsView from '../views/AgreementsView.vue';

const reservedPaths = ['inscription', 'connexion', 'offres', 'demandes', 'profil', 'notifications', 'accords'];

const routes = [
  { path: '/', name: 'home', component: LandingView, meta: { title: 'Mérite Economy' } },
  { path: '/inscription', name: 'register', component: RegisterView, meta: { title: 'Inscription' } },
  { path: '/connexion', name: 'login', component: LoginView, meta: { title: 'Connexion' } },
  { path: '/offres', name: 'offres', component: OffresView, meta: { title: 'Offres de services' } },
  { path: '/demandes', name: 'demandes', component: DemandesView, meta: { title: 'Demandes de services' } },
  { path: '/profil/edit', name: 'profilEdit', component: ProfilEditView, meta: { title: 'Modifier mon profil' } },
  { path: '/notifications', name: 'notifications', component: NotificationsView, meta: { title: 'Notifications' } },
  { path: '/accords', name: 'accords', component: AgreementsView, meta: { title: 'Mes accords' } },
  {
    path: '/:slug',
    name: 'profil',
    component: ProfilView,
    meta: { title: 'Profil' },
    beforeEnter: (to, _from, next) => {
      const slug = (to.params.slug || '').toLowerCase();
      if (reservedPaths.includes(slug)) {
        next({ name: slug === 'inscription' ? 'register' : slug === 'connexion' ? 'login' : slug === 'profil' ? 'home' : slug === 'notifications' ? 'notifications' : slug === 'accords' ? 'accords' : slug });
      } else {
        next();
      }
    },
  },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
});

router.afterEach((to) => {
  if (to.meta?.title) {
    document.title = `${to.meta.title} · Mérite Economy`;
  }
});

export default router;
