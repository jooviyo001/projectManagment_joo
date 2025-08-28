<template>
  <div class="user-display" :class="{ compact: compact, vertical: vertical }">
    <el-avatar 
      :size="avatarSize" 
      :src="avatarSrc" 
      :style="avatarStyle"
      class="user-avatar"
      @error="onAvatarError"
    >
      {{ displayName?.charAt(0) || 'U' }}
    </el-avatar>
    
    <div class="user-info" v-if="!avatarOnly">
      <div class="user-name" :title="displayName">{{ displayName }}</div>
      <div class="user-role" v-if="showRole && userRole">
        <el-tag 
          :type="getRoleTagType(userRole)" 
          :size="roleTagSize"
          :effect="roleTagEffect"
        >
          {{ getRoleLabel(userRole) }}
        </el-tag>
      </div>
      <div class="user-department_name" v-if="showDepartment && department_name">
        {{ department_name }}
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import type { User } from '@/types/user';
import { resolveAvatarUrl } from '@/utils/avatar';

// Props 瀹氫箟
interface Props {
  user?: User | null;
  name?: string;
  avatar?: string;
  role?: string;
  department_name?: string;
  avatarSize?: number;
  compact?: boolean;
  vertical?: boolean;
  avatarOnly?: boolean;
  showRole?: boolean;
  showDepartment?: boolean;
  roleTagSize?: 'large' | 'default' | 'small';
  roleTagEffect?: 'dark' | 'light' | 'plain';
}

const props = withDefaults(defineProps<Props>(), {
  avatarSize: 32,
  compact: false,
  vertical: false,
  avatarOnly: false,
  showRole: true,
  showDepartment: false,
  roleTagSize: 'small',
  roleTagEffect: 'light'
});

// 璁＄畻灞炴€?
const displayName = computed(() => {
  if (props.user) {
    return props.user.name || props.user.username;
  }
  return props.name || '';
});

const realAvatar = computed(() => {
  // 浼樺厛浠?user 瑙ｆ瀽锛屽甫缂撳瓨鐮村潖鍙傛暟锛涘叾娆′娇鐢ㄦ樉寮?avatar 瀛楁
  const userResolved = resolveAvatarUrl((props.user as any) || null);
  if (userResolved) return userResolved;
  if (props.avatar) {
    return resolveAvatarUrl({ avatar: props.avatar } as any);
  }
  return "";
});

const avatarSrc = ref<string>(realAvatar.value);
watch(realAvatar, (val) => { avatarSrc.value = val; }, { immediate: true });
const onAvatarError = () => { avatarSrc.value = ''; };

const userRole = computed(() => {
  if (props.user?.role) {
    return props.user.role;
  }
  return props.role || '';
});

const department_name = computed(() => {
  if (props.user?.department_name) {
    return props.user.department_name;
  }
  return props.department_name || '';
});

// 获取用户头像颜色
const getAvatarColor = (name: string) => {
  if (!name) return '#3b82f6';
  
  const colors = [
    '#3b82f6', '#ef4444', '#10b981', '#f59e0b', '#8b5cf6',
    '#06b6d4', '#84cc16', '#f97316', '#ec4899', '#6366f1',
    '#14b8a6', '#eab308', '#dc2626', '#059669', '#7c3aed'
  ];
  
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  
  return colors[Math.abs(hash) % colors.length];
};

// 澶村儚鏍峰紡
const avatarStyle = computed(() => {
  // 
  if (realAvatar.value) {
    return {};
  }
  
  return {
    '--avatar-bg-color': getAvatarColor(displayName.value)
  };
});

// 角色标签文本
const getRoleLabel = (role: string) => {
  const roleMap: Record<string, string> = {
    super_admin: '超级管理员',
    admin: '系统管理员',
    manager: '团队管理者',
    member: '普通成员',
    user: '注册用户',
    guest: '访客用户',
  };
  return roleMap[role] || role;
};

// 角色标签类型
const getRoleTagType = (role: string) => {
  const typeMap: Record<string, string> = {
    super_admin: 'danger',
    admin: 'danger',
    manager: 'danger',
    member: 'success',
    user: 'primary',
    guest: 'warning',
  };
  return typeMap[role] || 'info';
};
</script>

<style scoped lang="less">
.user-display {
  display: flex;
  align-items: center;
  gap: 12px;
  
  &.compact {
    gap: 2px;
    
    .user-info {
      .user-name {
        font-size: 13px;
      }
    }
  }
  
  &.vertical {
    flex-direction: column;
    align-items: center;
    text-align: center;
    gap: 8px;
    
    .user-info {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 4px;
    }
  }
}

.user-avatar {
  flex-shrink: 0;
  background-color: var(--avatar-bg-color, #3b82f6) !important;
  transition: all 0.3s ease;
  
  &:hover {
    transform: scale(1.05);
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  }
}

.user-info {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.user-name {
  font-size: 14px;
  font-weight: 500;
  color: #303133;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  line-height: 1.2;
}

.user-role {
  display: flex;
  align-items: center;
}

.user-department {
  font-size: 12px;
  color: #909399;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

// 鍝嶅簲寮忚璁?
@media (max-width: 768px) {
  .user-display {
    gap: 8px;
    
    .user-name {
      font-size: 13px;
    }
    
    .user-department {
      font-size: 11px;
    }
  }
}
</style>
