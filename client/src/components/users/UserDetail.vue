<template>
  <el-dialog
    v-model="showDialog"
    width="800px"
    @close="handleClose"
    class="user-detail-dialog"
  >
    <template #header>
      <div class="dialog-header">
        <el-icon class="header-icon"><UserFilled /></el-icon>
        <span class="header-title">人员详情</span>
      </div>
    </template>

    <div v-if="user" class="user-detail">
      <!-- 用户基本信息卡片 -->
      <el-card class="user-info-card" shadow="hover">
        <div class="user-profile">
          <div class="avatar-section">
            <el-avatar :size="100" :src="getAvatarUrl(user.avatar || '', user.name)" class="user-avatar">
              {{ user.name?.charAt(0) }}
            </el-avatar>
          </div>
          <div class="info-section">
            <h2 class="user-name">
              <el-icon><User /></el-icon>
              {{ user.name }}
            </h2>
            <p class="user-email">
              <el-icon><Message /></el-icon>
              {{ user.email }}
            </p>
            <div class="user-tags">
              <el-tag 
                :type="getRoleType(user.role)" 
                size="large"
                class="role-tag"
              >
                <el-icon><Star /></el-icon>
                {{ getRoleText(user.role) }}
              </el-tag>
              <el-tag 
                :type="getStatusType(user.is_active)" 
                size="large"
                class="status-tag"
              >
                <el-icon v-if="user.is_active">
                  <CircleCheck />
                </el-icon>
                <el-icon v-else><CircleClose /></el-icon>
                {{ getStatusText(user.is_active) }}
              </el-tag>
            </div>
          </div>
        </div>
      </el-card>

      <!-- 详细信息卡片 -->
      <el-card class="user-details-card" shadow="hover">
        <template #header>
          <div class="card-header">
            <el-icon><InfoFilled /></el-icon>
            <span>详细信息</span>
          </div>
        </template>
        
        <el-row :gutter="24">
          <el-col :span="12">
            <div class="detail-item">
              <div class="detail-label">
                <el-icon><User /></el-icon>
                用户名
              </div>
              <div class="detail-value">{{ user.username }}</div>
            </div>
          </el-col>
          <el-col :span="12">
            <div class="detail-item">
              <div class="detail-label">
                <el-icon><CreditCard /></el-icon>
                用户ID
              </div>
              <div class="detail-value">{{ user.id }}</div>
            </div>
          </el-col>
          <el-col :span="12">
            <div class="detail-item">
              <div class="detail-label">
                <el-icon><Suitcase /></el-icon>
                职位
              </div>
              <div class="detail-value">{{ user.position || '未设置' }}</div>
            </div>
          </el-col>
          <el-col :span="12">
            <div class="detail-item">
              <div class="detail-label">
                <el-icon><OfficeBuilding /></el-icon>
                组织名称
              </div>
              <div class="detail-value">{{ user.department || user.department || '未设置' }}</div>
            </div>
          </el-col>
          <el-col :span="12">
            <div class="detail-item">
              <div class="detail-label">
                <el-icon><Phone /></el-icon>
                电话
              </div>
              <div class="detail-value">{{ user.phone || '未设置' }}</div>
            </div>
          </el-col>
          <el-col :span="12">
            <div class="detail-item">
              <div class="detail-label">
                <el-icon><Key /></el-icon>
                组织ID
              </div>
              <div class="detail-value">{{ user.department_id || '未设置' }}</div>
            </div>
          </el-col>
          <el-col :span="12">
            <div class="detail-item">
              <div class="detail-label">
                <el-icon><Lock /></el-icon>
                验证状态
              </div>
              <div class="detail-value">
                <el-tag :type="user.is_verified ? 'success' : 'warning'" size="small">
                  <el-icon>
                    <CircleCheck v-if="user.is_verified" />
                    <Warning v-else />
                  </el-icon>
                  {{ user.is_verified ? '已验证' : '未验证' }}
                </el-tag>
              </div>
            </div>
          </el-col>
          <el-col :span="12">
            <div class="detail-item">
              <div class="detail-label">
                <el-icon><Clock /></el-icon>
                最后登录
              </div>
              <div class="detail-value">{{ user.last_login ? formatDate(user.last_login) : '从未登录' }}</div>
            </div>
          </el-col>
          <el-col :span="12">
            <div class="detail-item">
              <div class="detail-label">
                <el-icon><Calendar /></el-icon>
                创建时间
              </div>
              <div class="detail-value">{{ formatDate(user.created_at || user.created_at) }}</div>
            </div>
          </el-col>
          <el-col :span="12">
            <div class="detail-item">
              <div class="detail-label">
                <el-icon><Edit /></el-icon>
                最后更新
              </div>
              <div class="detail-value">{{ formatDate(user.updated_at || user.updated_at) }}</div>
            </div>
          </el-col>
        </el-row>
      </el-card>

      <!-- 账户状态信息卡片 -->
      <el-card class="user-status-card" shadow="hover">
        <template #header>
          <div class="card-header">
            <el-icon><Setting /></el-icon>
            <span>账户状态</span>
          </div>
        </template>
        
        <el-row :gutter="24">
          <el-col :span="8">
            <div class="status-item">
              <div class="status-icon active" v-if="user.is_active">
                <el-icon><CircleCheck /></el-icon>
              </div>
              <div class="status-icon inactive" v-else>
                <el-icon><CircleClose /></el-icon>
              </div>
              <div class="status-content">
                <div class="status-label">账户状态</div>
                <div class="status-value">{{ user.is_active ? '活跃' : '已禁用' }}</div>
              </div>
            </div>
          </el-col>
          <el-col :span="8">
            <div class="status-item">
              <div class="status-icon verified" v-if="user.is_verified">
                <el-icon><Lock /></el-icon>
              </div>
              <div class="status-icon unverified" v-else>
                <el-icon><Warning /></el-icon>
              </div>
              <div class="status-content">
                <div class="status-label">验证状态</div>
                <div class="status-value">{{ user.is_verified ? '已验证' : '待验证' }}</div>
              </div>
            </div>
          </el-col>
          <el-col :span="8">
            <div class="status-item">
              <div class="status-icon role">
                <el-icon><Star /></el-icon>
              </div>
              <div class="status-content">
                <div class="status-label">用户角色</div>
                <div class="status-value">{{ getRoleText(user.role) }}</div>
              </div>
            </div>
          </el-col>
        </el-row>

        <!-- 额外状态信息 -->
        <el-divider />
        <div class="additional-info">
          <div class="info-item" v-if="user.status">
            <el-icon><InfoFilled /></el-icon>
            <span class="info-label">系统状态:</span>
            <el-tag :type="getSystemStatusType(user.status)" size="small">
              {{ getSystemStatusText(user.status) }}
            </el-tag>
          </div>
          <div class="info-item" v-if="user.deleted">
            <el-icon><Delete /></el-icon>
            <span class="info-label">删除标记:</span>
            <el-tag type="danger" size="small">已标记删除</el-tag>
          </div>
        </div>
      </el-card>
    </div>

    <template #footer>
      <div class="dialog-footer">
        <el-button @click="handleClose" size="large">
          <el-icon><Close /></el-icon>
          关闭
        </el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';
import { 
  User, 
  UserFilled, 
  Message, 
  OfficeBuilding, 
  Phone, 
  Calendar, 
  Star, 
  CircleCheck, 
  CircleClose, 
  InfoFilled, 
  Close,
  CreditCard,
  Suitcase,
  Key,
  Lock,
  Clock,
  Edit,
  Warning,
  Setting,
  Delete} from '@element-plus/icons-vue';
import type { User as UserType } from '@/types';
import { getAvatarUrl } from '@/utils/avatarUtils';
import { formatDate as formatDateTime } from '@/utils/date';

interface Props {
  show: boolean;
  user: UserType | null;
}

interface Emits {
  'update:show': [value: boolean];
  close: [];
}

const props = defineProps<Props>();
const emit = defineEmits<Emits>();

const showDialog = ref(false);

// 监听props变化
watch(() => props.show, (val) => {
  showDialog.value = val;
});

const handleClose = () => {
  showDialog.value = false;
  emit('update:show', false);
};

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
  return isActive ? 'success' : 'info';
};

const getStatusText = (isActive: boolean) => {
  return isActive ? '活跃' : '非活跃';
};

const getSystemStatusType = (status: string) => {
  const types: Record<string, string> = {
    active: 'success',
    inactive: 'info',
    pending: 'warning',
  };
  return types[status] || 'info';
};

const getSystemStatusText = (status: string) => {
  const texts: Record<string, string> = {
    active: '正常',
    inactive: '非活跃',
    pending: '待处理',
  };
  return texts[status] || status;
};

const formatDate = (date: string | undefined) => {
  if (!date) return '';
  return formatDateTime(date as string, 'YYYY-MM-DD HH:mm:ss');
};
</script>

<style scoped>
@import '@/styles/users/user-detail.less';
</style>