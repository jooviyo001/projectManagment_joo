<template>
  <div class="app-shell" :class="{ 'is-collapsed': isCollapsed, 'is-scrolled': isScrolled, 'is-mobile': isMobile }">
    <AppHeader @toggle="toggleSidebar" :pageTitle="pageTitle">
      <template #weather>
        <WeatherWidget :useGeolocation="true" unit="metric" :refreshMs="600000" />
      </template>
    </AppHeader>

    <AppSidebar :records="filteredNavItems" :collapsed="isCollapsed" />

    <div v-if="!isCollapsed && isMobile" class="app-overlay" @click="isCollapsed = true"></div>

    <main class="app-content">
      <router-view v-slot="{ Component, route }">
        <transition name="fade" mode="out-in">
          <div :key="route.fullPath" class="route-wrapper">
            <component :is="Component" />
          </div>
        </transition>
      </router-view>
    </main>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount, watch } from 'vue';
import { useStore } from 'vuex';
import { useRoute } from 'vue-router';
import AppHeader from '@/components/layout/AppHeader.vue';
import AppSidebar from '@/components/layout/AppSidebar.vue';
import WeatherWidget from '@/components/layout/WeatherWidget.vue';
import { navItems, type NavItem } from '@/config/navigation';

const store = useStore();
const route = useRoute();

const isCollapsed = ref(false);
const isMobile = ref(false);
const isScrolled = ref(false);
const isAuthenticated = computed(() => store.getters.isAuthenticated);

const setIsMobile = () => {
  isMobile.value = window.innerWidth < 992;
};

const loadCollapsed = () => {
  const saved = localStorage.getItem('app-sidebar-collapsed');
  if (saved !== null) {
    isCollapsed.value = saved === 'true';
  } else {
    // 默认：移动端折叠，桌面端展开
    isCollapsed.value = isMobile.value;
  }
};

const saveCollapsed = () => {
  localStorage.setItem('app-sidebar-collapsed', String(isCollapsed.value));
};

const updateBodyScrollLock = () => {
  if (isMobile.value && !isCollapsed.value) {
    document.body.style.overflow = 'hidden';
  } else {
    document.body.style.overflow = '';
  }
};

const toggleSidebar = () => {
  isCollapsed.value = !isCollapsed.value;
  saveCollapsed();
  updateBodyScrollLock();
};

const onScroll = () => {
  isScrolled.value = window.scrollY > 2;
};

const onKeydown = (e: KeyboardEvent) => {
  if (e.key === 'Escape' && isMobile.value && !isCollapsed.value) {
    isCollapsed.value = true;
    saveCollapsed();
    updateBodyScrollLock();
  }
};

onMounted(() => {
  setIsMobile();
  loadCollapsed();
  updateBodyScrollLock();
  window.addEventListener('resize', setIsMobile);
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('keydown', onKeydown);
  onScroll();
});

onBeforeUnmount(() => {
  window.removeEventListener('resize', setIsMobile);
  window.removeEventListener('scroll', onScroll);
  window.removeEventListener('keydown', onKeydown);
  document.body.style.overflow = '';
});

watch(isCollapsed, saveCollapsed);
watch([isCollapsed, isMobile], updateBodyScrollLock);
watch(() => route.fullPath, () => {
  if (isMobile.value) {
    isCollapsed.value = true;
    saveCollapsed();
    updateBodyScrollLock();
  }
});

const pageTitle = computed(() => {
  const matched = route.matched;
  const last = matched[matched.length - 1];
  return (last && (last.meta?.title as string)) || '';
});

const hasPermission = (perm?: string) => {
  if (!perm) return true;
  return !!store.getters.hasPermission?.(perm);
};

const filterItems = (records: NavItem[]): NavItem[] => {
  return records
    .map((item) => {
      // 如果用户未登录，只显示标记为guestAccess的菜单项
      if (!isAuthenticated.value && !item.guestAccess) {
        return null;
      }

      const children = item.children
        ? item.children.filter((c) => hasPermission(c.permission))
        : undefined;

      const allowed = hasPermission(item.permission) || (children && children.length > 0) || !!item.divider;

      if (!allowed) return null;

      return {
        ...item,
        children,
      } as NavItem;
    })
    .filter(Boolean) as NavItem[];
};

const filteredNavItems = computed(() => filterItems(navItems));
</script>

<style lang="scss">
/* 统一导航样式在 main.ts 中全局引入 app-nav.scss */
</style>
