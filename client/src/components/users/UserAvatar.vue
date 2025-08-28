<template>
  <div class="user-avatar" :class="{ [`size-${size}`]: true }">
    <el-avatar
      :src="avatarSrc"
      :size="avatarSize"
      :alt="user?.name || '用户'"
      :style="{ backgroundColor: getAvatarColor(user?.name || '用户') }"
      @error="onAvatarError"
    >
      {{ getInitials(user?.name || '用户') }}
    </el-avatar>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import type { User as UserType } from '@/types';
import { resolveAvatarUrl } from '@/utils/avatar';


interface Props {
  user?: UserType | null;
  size?: 'small' | 'default' | 'large';
}

const props = withDefaults(defineProps<Props>(), {
  user: null,
  size: 'default'
});

// 根据尺寸计算头像大小
const avatarSize = computed(() => {
  const sizeMap = {
    small: 24,
    default: 32,
    large: 40
  };
  return sizeMap[props.size];
});

// 获取用户姓名首字母
const getInitials = (name: string): string => {
  if (!name) return '?';
  
  // 处理中文姓名
  if (/[\u4e00-\u9fa5]/.test(name)) {
    return name.slice(-1); // 取最后一个字符（通常是名）
  }
  
  // 处理英文姓名
  const words = name.trim().split(/\s+/);
  if (words.length >= 2) {
    return (words[0][0] + words[1][0]).toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
};

// 根据姓名生成头像颜色 - 优化为白色背景配色
const getAvatarColor = (name: string): string => {
  if (!name) return '#f5f5f5';
  
  const colors = [
    '#f0f0f0', // 浅灰色
    '#e8e8e8', // 更浅的灰色
    '#f5f5f5', // 非常浅的灰色
    '#eeeeee', // 浅灰色
    '#f8f8f8', // 接近白色的灰色
    '#ededed', // 浅灰色
    '#f2f2f2', // 浅灰色
    '#f6f6f6', // 浅灰色
    '#efefef', // 浅灰色
    '#f3f3f3', // 浅灰色
  ];
  
  // 根据姓名计算哈希值
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  
  return colors[Math.abs(hash) % colors.length];
};

/* 头像解析与缓存处理 */
const computeAvatar = (): string => {
  if (!props.user) return '';
  const url = resolveAvatarUrl(props.user as any);
  return url || '';
};

const avatarSrc = ref<string>(computeAvatar());

watch(() => props.user, () => {
  avatarSrc.value = computeAvatar();
}, { deep: true });

const onAvatarError = () => {
  avatarSrc.value = '';
};
</script>

<style scoped lang="less">
.user-avatar {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  position: relative;
  
  // 椭圆背景效果 - 白色背景优化
  &::before {
    content: '';
    position: absolute;
    width: calc(100% + 8px);
    height: calc(100% + 8px);
    border-radius: 50%;
    background: rgba(255, 255, 255, 0.9);
    border: 1px solid rgba(0, 0, 0, 0.1);
    z-index: -1;
    transition: all 0.3s ease;
  }
  
  &:hover::before {
    background: rgba(255, 255, 255, 1);
    border: 1px solid rgba(0, 0, 0, 0.15);
    transform: scale(1.1);
    box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
  }
  
  .el-avatar {
    position: relative;
    z-index: 1;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
    transition: all 0.3s ease;
    color: #000000 !important; // 确保字体为黑色
    
    &:hover {
      transform: translateY(-1px);
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.12);
    }
  }
  
  &.size-small {
    .el-avatar {
      font-size: 12px;
    }
    
    &::before {
      width: calc(100% + 6px);
      height: calc(100% + 6px);
    }
  }
  
  &.size-default {
    .el-avatar {
      font-size: 14px;
    }
  }
  
  &.size-large {
    .el-avatar {
      font-size: 16px;
    }
    
    &::before {
      width: calc(100% + 10px);
      height: calc(100% + 10px);
    }
  }
}
</style>

