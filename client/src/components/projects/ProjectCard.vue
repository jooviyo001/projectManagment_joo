<template>
  <el-card class="project-card" @click="handleCardClick">
    <div class="project-header">
      <div class="project-title">
        <h3>{{ project.name }}</h3>
        <el-tag
          :type="getPriorityType(project.priority)"
          size="small"
          effect="plain"
        >
          {{ getPriorityText(project.priority) }}
        </el-tag>
      </div>
      <div class="project-actions">
        <!-- 独立的编辑按钮 -->
        <el-button
          type="primary"
          size="small"
          plain
          @click.stop="handleEdit"
          title="编辑项目"
        >
          <el-icon><Edit /></el-icon>
          编辑
        </el-button>
        
        <!-- 更多操作下拉菜单 -->
        <el-dropdown
          v-if="canDeleteProject(project)"
          @command="handleCommand"
          trigger="click"
          @click.stop
        >
          <el-button link size="small">
            <el-icon><MoreFilled /></el-icon>
          </el-button>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item
                v-if="canDeleteProject(project)"
                command="delete"
              >
                <el-icon><Delete /></el-icon>
                删除项目
              </el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
      </div>
    </div>

    <div class="project-status">
      <div class="status-section">
        <!-- 有权限时显示状态下拉菜单 -->
        <template v-if="canEditProject(project)">
          <el-dropdown
            @command="(status) => $emit('status-change', project, status)"
            trigger="click"
            @click.stop
          >
            <el-button
              :type="getStatusButtonType(project.status)"
              size="small"
              plain
              @click.stop
            >
              <el-icon><component :is="getStatusIcon(project.status)" /></el-icon>
              {{ getStatusText(project.status) }}
              <el-icon class="el-icon--right"><ArrowDown /></el-icon>
            </el-button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item
                  :command="PROJECT_STATUS.PLANNING"
                  :disabled="project.status === PROJECT_STATUS.PLANNING"
                >
                  <el-icon><Clock /></el-icon>
                  {{ getProjectStatusLabel(PROJECT_STATUS.PLANNING) }}
                </el-dropdown-item>
                <el-dropdown-item
                  :command="PROJECT_STATUS.ACTIVE"
                  :disabled="project.status === PROJECT_STATUS.ACTIVE"
                >
                  <el-icon><VideoPlay /></el-icon>
                  {{ getProjectStatusLabel(PROJECT_STATUS.ACTIVE) }}
                </el-dropdown-item>
                <el-dropdown-item
                  :command="PROJECT_STATUS.COMPLETED"
                  :disabled="project.status === PROJECT_STATUS.COMPLETED"
                >
                  <el-icon><Check /></el-icon>
                  {{ getProjectStatusLabel(PROJECT_STATUS.COMPLETED) }}
                </el-dropdown-item>
                <el-dropdown-item
                  :command="PROJECT_STATUS.INACTIVE"
                  :disabled="project.status === PROJECT_STATUS.INACTIVE"
                >
                  <el-icon><VideoPause /></el-icon>
                  {{ getProjectStatusLabel(PROJECT_STATUS.INACTIVE) }}
                </el-dropdown-item>
                <el-dropdown-item
                  :command="PROJECT_STATUS.CANCELLED"
                  :disabled="project.status === PROJECT_STATUS.CANCELLED"
                  divided
                >
                  <el-icon><Close /></el-icon>
                  {{ getProjectStatusLabel(PROJECT_STATUS.CANCELLED) }}
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </template>
        <!-- 无权限时只显示状态 -->
        <template v-else>
          <el-tag
            :type="getStatusType(project.status)"
            size="small"
            effect="plain"
          >
            <el-icon><component :is="getStatusIcon(project.status)" /></el-icon>
            {{ getStatusText(project.status) }}
          </el-tag>
        </template>
      </div>
    </div>

    <div class="project-description">
      {{ project.description }}
    </div>

    <div class="project-progress">
      <div class="progress-label">
        <span>进度</span>
        <span>{{ project.progress }}%</span>
      </div>
      <el-progress :percentage="project.progress" :show-text="false" />
    </div>

    <div class="project-info">
      <div class="info-item date-info">
        <el-icon><Calendar /></el-icon>
        <span class="label">项目周期:</span>
        <span>{{ formatDateRange(project.start_date, project.end_date) }}</span>
      </div>
      <div class="info-item manager-info">
        <el-icon><User /></el-icon>
        <span class="label">项目当前责任人:</span>
        <div class="manager-display">
          <UserAvatar
            v-if="getProjectManager(project)"
            :user="getProjectManager(project)!"
            size="small"
          />
          <span class="manager-name">{{ getProjectManagerName(project) }}</span>
        </div>
      </div>
      <div class="info-item members-info">
        <el-icon><UserFilled /></el-icon>
        <span class="label">团队成员:</span>
        <span class="member-count">{{ getProjectMemberCount(project) }} 人</span>
      </div>
      <div class="info-item update-info" v-if="project.updated_at">
        <span class="update-time">更新于: {{ formatUpdateTime(project.updated_at) }}</span>
      </div>
    </div>
  </el-card>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import {
  MoreFilled,
  Edit,
  Delete,
  ArrowDown,
  Clock,
  VideoPlay,
  Check,
  VideoPause,
  Close,
  Calendar,
  User,
  UserFilled,
} from '@element-plus/icons-vue';
import type { Project, User as UserType } from '@/types';
import UserAvatar from '@/components/users/UserAvatar.vue';
import {
  canEditProject,
  canDeleteProject,
} from '@/utils/permissionUtils';
import { PROJECT_STATUS, getProjectStatusLabel } from '@/constants';

interface Props {
  project: Project;
  userMap: Record<string, UserType>;
}

const props = defineProps<Props>();

const emit = defineEmits<{
  click: [project: Project];
  edit: [project: Project];
  delete: [project: Project];
  'status-change': [project: Project, status: string];
}>();

const getStatusType = (status: string) => {
  const types: Record<string, string> = {
    planning: 'info',
    active: 'warning',
    completed: 'success',
    cancelled: 'danger',
    inactive: 'info',
    pending: 'info',
    paused: 'warning',
  };
  return types[status] || 'info';
};

const getStatusText = (status: string) => {
  const texts: Record<string, string> = {
    planning: '计划中',
    active: '进行中',
    completed: '已完成',
    cancelled: '已取消',
    inactive: '已停用',
  };
  return texts[status] || status;
};

const getStatusIcon = (status: string) => {
  const icons: Record<string, any> = {
    planning: Clock,
    active: VideoPlay,
    completed: Check,
    cancelled: Close,
    inactive: VideoPause,
  };
  return icons[status] || Clock;
};

const getStatusButtonType = (status: string) => {
  const types: Record<string, string> = {
    planning: 'info',
    active: 'success',
    completed: 'primary',
    cancelled: 'danger',
    inactive: 'warning',
  };
  return types[status] || 'default';
};

const getPriorityType = (priority: string) => {
  const types: Record<string, string> = {
    low: 'info',
    medium: 'warning',
    high: 'danger',
    urgent: 'danger',
  };
  return types[priority] || 'info';
};

const getPriorityText = (priority: string) => {
  const texts: Record<string, string> = {
    low: '低',
    medium: '中',
    high: '高',
    urgent: '紧急',
  };
  return texts[priority] || priority;
};

const formatDateRange = (start_date?: string, end_date?: string) => {
  if (!start_date || !end_date) return '未设置';
  const start = new Date(start_date).toLocaleDateString('zh-CN');
  const end = new Date(end_date).toLocaleDateString('zh-CN');
  return `${start} - ${end}`;
};

const formatUpdateTime = (updateTime: string) => {
  if (!updateTime) return '';

  const now = new Date();
  const updated_ate = new Date(updateTime);
  const diffMs = now.getTime() - updated_ate.getTime();
  const diffMinutes = Math.floor(diffMs / (1000 * 60));
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffMinutes < 1) {
    return '刚刚';
  } else if (diffMinutes < 60) {
    return `${diffMinutes}分钟前`;
  } else if (diffHours < 24) {
    return `${diffHours}小时前`;
  } else if (diffDays < 7) {
    return `${diffDays}天前`;
  } else {
    return updated_ate.toLocaleDateString('zh-CN');
  }
};

const getProjectManager = (project: Project) => {
  if (project.manager) {
    return project.manager;
  }
  if (project.ownerId && props.userMap[project.ownerId]) {
    return props.userMap[project.ownerId];
  }
  return null;
};

const getProjectManagerName = (project: Project) => {
  const manager = getProjectManager(project);
  return manager ? manager.name : '未分配';
};

const getProjectMemberCount = (project: Project) => {
  if (project.members && Array.isArray(project.members)) {
    return project.members.length;
  }
  return 0;
};

const handleEdit = () => {
  emit('edit', props.project);
};

const handleCommand = (command: string) => {
  if (command === 'delete') {
    emit('delete', props.project);
  }
};

const handleCardClick = () => {
  emit('click', props.project);
};
</script>

<style scoped lang="less">
@import '@/styles/projects/project-card.less';
</style>