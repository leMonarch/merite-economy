<script setup>
import { onMounted } from 'vue';
import TheHeader from './components/TheHeader.vue';
import { useAuth } from './composables/useAuth';
import { useRouter } from 'vue-router';

const { fetchUser, isLoggedIn } = useAuth();
const router = useRouter();

onMounted(() => {
  fetchUser();
});
</script>

<template>
  <div class="app">
    <TheHeader />
    <main class="main">
      <router-view v-slot="{ Component }">
        <transition name="fade" mode="out-in">
          <component :is="Component" />
        </transition>
      </router-view>
    </main>
  </div>
</template>

<style scoped>
.app {
  min-height: 100vh;
  min-height: 100dvh;
  display: flex;
  flex-direction: column;
  width: 100%;
  max-width: 100vw;
  margin: 0;
  padding: 0;
}

.main {
  flex: 1;
  width: 100%;
  margin: 0;
  padding: var(--spacing-mobile-lg) max(var(--spacing-mobile), var(--safe-right)) max(var(--spacing-mobile-lg), var(--safe-bottom)) max(var(--spacing-mobile), var(--safe-left));
  min-width: 0;
  box-sizing: border-box;
}
</style>

<style>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.15s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
