<template>
  <aside class="app-sidebar" :class="{ 'is-collapsed': collapsed }">
    <div class="sidebar-header">
      <div class="logo-container">
        <img src="@/assets/logo.png" alt="Logo" class="sidebar-logo" />
        <span v-if="!collapsed" class="sidebar-title">项目管理</span>
      </div>
    </div>
    
    <el-menu
      :default-active="route.path"
      :collapse="collapsed"
      :router="false"
      :unique-opened="true"
      background-color="transparent"
      @select="onMenuSelect"
    >
      <template v-for="item in records" :key="item.key">
        <div v-if="item.divider" class="menu-divider"></div>

        <el-sub-menu
          v-else-if="item.children && item.children.length"
          :index="item.key"
        >
          <template #title>
            <el-tooltip
              v-if="collapsed"
              :content="item.label"
              placement="right"
              :show-after="200"
              :hide-after="0"
            >
              <el-icon v-if="iconComp(item.icon)"><component :is="iconComp(item.icon)" /></el-icon>
            </el-tooltip>
            <el-icon v-else-if="iconComp(item.icon)"><component :is="iconComp(item.icon)" /></el-icon>
            <span>{{ item.label }}</span>
          </template>

          <el-menu-item
            v-for="child in item.children"
            :key="child.key"
            :index="child.path || ''"
            @click="pushTo(child.path)"
          >
            <el-tooltip
              v-if="collapsed"
              :content="child.label"
              placement="right"
              :show-after="200"
              :hide-after="0"
            >
              <el-icon v-if="iconComp(child.icon)"><component :is="iconComp(child.icon)" /></el-icon>
            </el-tooltip>
            <el-icon v-else-if="iconComp(child.icon)"><component :is="iconComp(child.icon)" /></el-icon>
            <span>{{ child.label }}</span>
          </el-menu-item>
        </el-sub-menu>

        <el-menu-item v-else :index="item.path || ''" @click="pushTo(item.path)">
          <el-tooltip
            v-if="collapsed"
            :content="item.label"
            placement="right"
            :show-after="200"
            :hide-after="0"
          >
            <el-icon v-if="iconComp(item.icon)"><component :is="iconComp(item.icon)" /></el-icon>
          </el-tooltip>
          <el-icon v-else-if="iconComp(item.icon)"><component :is="iconComp(item.icon)" /></el-icon>
          <span>{{ item.label }}</span>
        </el-menu-item>
      </template>
    </el-menu>
    
    <div class="sidebar-footer">
      <div v-if="!collapsed" class="sidebar-footer-info">
        <div class="version">v{{ appVersion }}</div>
        <div class="copyright">© {{ currentYear }} 项目管理系统</div>
      </div>
      <div v-else class="sidebar-footer-collapsed">
        <el-tooltip content="系统信息" placement="right">
          <el-icon><InfoFilled /></el-icon>
        </el-tooltip>
      </div>
    </div>
  </aside>
</template>

<style lang="scss">
@use '@/styles/layout/sidebar.scss';

.sidebar-header {
  padding: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 8px;
  
  .logo-container {
    display: flex;
    align-items: center;
    gap: 12px;
    
    .sidebar-logo {
      width: 32px;
      height: 32px;
      border-radius: 8px;
      object-fit: cover;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
    }
    
    .sidebar-title {
      font-size: 16px;
      font-weight: 600;
      color: var(--primary);
      white-space: nowrap;
    }
  }
}

.sidebar-footer {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  padding: 16px;
  border-top: 1px solid var(--border);
  background: var(--bg-sidebar);
  backdrop-filter: blur(10px);
  
  .sidebar-footer-info {
    text-align: center;
    
    .version {
      font-size: 12px;
      color: var(--text-2);
      margin-bottom: 4px;
    }
    
    .copyright {
      font-size: 11px;
      color: var(--text-2);
    }
  }
  
  .sidebar-footer-collapsed {
    display: flex;
    justify-content: center;
    
    .el-icon {
      font-size: 16px;
      color: var(--text-2);
    }
  }
}
</style>

<script setup lang="ts">
import { ref, computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import type { NavItem } from '@/config/navigation';
import * as EpIcons from '@element-plus/icons-vue';
import { InfoFilled } from '@element-plus/icons-vue';

defineProps<{
  records: NavItem[];
  collapsed: boolean;
}>();

const route = useRoute();
const router = useRouter();

// 应用版本号
const appVersion = ref('2.5.0');

// 当前年份
const currentYear = computed(() => new Date().getFullYear());

const toAbs = (p: string) => (p.startsWith('/') ? p : `/${p}`);

const pushTo = (path?: string) => {
  if (!path) return;
  const target = toAbs(path);
  const resolved = router.resolve(target);
  if (!resolved.matched.length) {
    console.warn('[Sidebar] 未匹配到路由：', target);
  }
  router.push(target);
};

const onMenuSelect = (index: string) => {
  pushTo(index);
};

// 动态解析图标组件
const iconComp = (name?: string) => {
  if (!name) return null;
  const comp = (EpIcons as any)[name];
  return comp || null;
};
</script>
