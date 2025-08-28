<template>
  <div class="user-list-container">
    <!-- 用户列表卡片 -->
    <el-card class="user-list-card">
      <template #header>
        <div class="card-header">
          <div class="header-left">
            <el-icon><User /></el-icon>
            <span>人员列表</span>
          </div>
          <div class="header-right">
            <el-text type="info" size="small">
              共 {{ total }} 人
            </el-text>
          </div>
        </div>
      </template>
      
      <!-- 空状态 -->
      <div v-if="!loading && users.length === 0" class="empty-state">
        <el-empty description="暂无用户数据">
          <template #image>
            <el-icon :size="60" color="#C0C4CC">
              <User />
            </el-icon>
          </template>
          <el-button type="primary" @click="$emit('create')">
            创建第一个用户
          </el-button>
        </el-empty>
      </div>

      <!-- 现代化用户卡片网格 -->
      <div v-else class="modern-card-container">
        <div class="user-grid">
          <div class="card-grid">
            <!-- 用户卡片 -->
            <div 
              v-for="user in users" 
              :key="user.id" 
              class="user-card-modern"
              @click="$emit('view', user)"
            >
              <!-- 卡片头部 -->
              <div class="card-header-modern">
                <div class="card-meta">
                  <UserAvatar :user="user" size="default" class="user-avatar" />
                  <div class="user-info">
                    <div class="user-name">{{ user.name }}</div>
                    <div class="user-username">@{{ user.username }}</div>
                  </div>
                </div>
                <div class="card-actions">
                  <el-dropdown trigger="click" @click.stop>
                    <el-icon class="action-trigger" @click.stop><MoreFilled /></el-icon>
                    <template #dropdown>
                      <el-dropdown-menu>
                        <el-dropdown-item @click="$emit('view', user)">
                          <el-icon><View /></el-icon>
                          查看详情
                        </el-dropdown-item>
                        <el-dropdown-item @click="$emit('edit', user)">
                          <el-icon><Edit /></el-icon>
                          编辑用户
                        </el-dropdown-item>
                        <el-dropdown-item 
                          @click="$emit('toggleStatus', user)"
                          :divided="true"
                        >
                          <el-icon><Switch /></el-icon>
                          {{ user.is_active ? '禁用' : '启用' }}
                        </el-dropdown-item>
                        <el-dropdown-item 
                          @click="$emit('delete', user)"
                          class="danger-item"
                        >
                          <el-icon><Delete /></el-icon>
                          删除用户
                        </el-dropdown-item>
                      </el-dropdown-menu>
                    </template>
                  </el-dropdown>
                </div>
              </div>
              
              <!-- 卡片内容 -->
              <div class="card-content-modern">
                <div class="user-email">
                  <el-icon><Message /></el-icon>
                  <span>{{ user.email }}</span>
                </div>
                
                <div class="user-tags-modern">
                  <el-tag 
                    :type="getRoleType(user.role)" 
                    effect="light"
                    round
                    size="small"
                    class="tag-modern"
                  >
                    {{ getRoleText(user.role) }}
                  </el-tag>
                  
                  <el-tag 
                    :type="getStatusType(user.is_active)"
                    effect="light"
                    round
                    size="small"
                    class="tag-modern"
                  >
                    {{ getStatusText(user.is_active) }}
                  </el-tag>
                </div>
              </div>
              
              <!-- 卡片状态栏 -->
              <div class="card-status-bar">
                <div class="status-info">
                  <div v-if="user.position" class="position-info">
                    <el-icon><Briefcase /></el-icon>
                    <span>{{ user.position }}</span>
                  </div>
                  <div v-if="user.phone" class="phone-info">
                    <el-icon><Phone /></el-icon>
                    <span>{{ user.phone }}</span>
                  </div>
                </div>
                <div class="time-info">
                  <div class="created-time">
                    {{ formatDateShort(user.created_at || user.created_at) }}
                  </div>
                </div>
              </div>
              
              <!-- 卡片底部 -->
              <div class="card-footer-modern">
                <div class="organization-info" v-if="user.department_name">
                  <el-icon class="org-icon"><OfficeBuilding /></el-icon>
                  <span>{{ user.department }}</span>
                </div>
                <div class="last-login" v-if="user.last_login">
                  <span class="login-text">最后登录: {{ formatDateShort(user.last_login) }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </el-card>

    <!-- 分页组件 -->
    <el-card v-if="users.length > 0" class="pagination-card">
      <div class="pagination-wrapper">
        <el-pagination
          :current-page="currentPage"
          :page-size="limit"
          :page-sizes="[10, 20, 50, 100]"
          :total="total"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="$emit('sizeChange', $event)"
          @current-change="$emit('currentChange', $event)"
        />
      </div>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { 
  User, 
  UserFilled, 
  Message, 
  Phone,
  Briefcase,
  OfficeBuilding, 
  CircleCheck, 
  CircleClose, 
  Calendar,
  Clock,
  View,
  Edit,
  Delete,
  Check,
  SwitchButton,
  MoreFilled,
  Switch
} from '@element-plus/icons-vue';
import UserAvatar from './UserAvatar.vue';
import type { User as UserType } from '@/types';
import { formatDate as formatDateTime } from '@/utils/date';

interface Props {
  users: UserType[];
  loading: boolean;
  total?: number;
  currentPage?: number;
  limit?: number;
}

interface Emits {
  view: [user: UserType];
  edit: [user: UserType];
  toggleStatus: [user: UserType];
  delete: [user: UserType];
  create: [];
  sizeChange: [size: number];
  currentChange: [page: number];
}

const props = withDefaults(defineProps<Props>(), {
  total: 0,
  currentPage: 1,
  limit: 20
});
defineEmits<Emits>();

// 计算表格最大高度，让表格充分利用可用空间
const tableMaxHeight = computed(() => {
  // 使用固定高度避免频繁的ResizeObserver触发
  // 计算可用高度：视窗高度 - 顶部导航(60px) - footer(60px) - 页面头部(70px) - 搜索栏(80px) - 分页(60px) - 边距(40px)
  const calculatedHeight = window.innerHeight - 60 - 60 - 70 - 80 - 60 - 40;
  // 确保最小高度为400px，最大高度为800px
  return Math.max(400, Math.min(800, calculatedHeight));
});

const getRoleType = (role: string) => {
  const types: Record<string, string> = {
    super_admin: 'danger',
    admin: 'danger',
    manager: 'warning',
    member: 'info',
    user: 'info',  // 添加user角色支持
  };
  return types[role] || 'info';  // 默认返回info而不是空字符串
};

const getRoleText = (role: string) => {
  const texts: Record<string, string> = {
    super_admin: '超级管理员',
    admin: '管理员',
    manager: '项目经理',
    member: '成员',
    user: '用户',  // 添加user角色文本
  };
  return texts[role] || role;
};

const getStatusType = (isActive: boolean) => {
  return isActive ? 'success' : 'danger';
};

const getStatusText = (isActive: boolean) => {
  return isActive ? '活跃' : '禁用';
};

const formatDate = (date: string | undefined) => {
  if (!date) return '';
  return formatDateTime(date, 'YYYY-MM-DD HH:mm:ss');
};

const formatDateShort = (date: string | undefined) => {
  if (!date) return '';
  return formatDateTime(date, 'YYYY-MM-DD HH:mm');
};
</script>

<style scoped lang="less">
@import '@/styles/users/user-list.less';
</style>