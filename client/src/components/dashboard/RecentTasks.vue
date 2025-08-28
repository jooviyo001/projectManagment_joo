<template>
  <div class="modern-recent-tasks">
    <div class="tasks-header">
      <div class="header-title">
        <el-icon class="title-icon"><Clock /></el-icon>
        <span>{{ isAuthenticated ? '我的最近任务' : '系统任务概览' }}</span>
      </div>
      <div class="header-actions">
        <el-button 
          v-if="isAuthenticated" 
          link 
          size="small" 
          @click="$router.push('/tasks')"
        >
          <el-icon><ArrowRight /></el-icon>
          查看全部
        </el-button>
        <el-button 
          v-else 
          link 
          size="small" 
          @click="$router.push('/login')"
        >
          <el-icon><ArrowRight /></el-icon>
          登录查看更多
        </el-button>
      </div>
    </div>
    
    <div class="tasks-content">
      <!-- 已登录用户显示个人任务 -->
      <div v-if="isAuthenticated && recentTasks && recentTasks.length > 0" class="tasks-list">
        <div 
          v-for="task in recentTasks.slice(0, 5)" 
          :key="task.id"
          class="task-item"
          @click="viewTask(task)"
        >
          <div class="task-main">
            <div class="task-priority" :class="`priority-${task.priority || 'medium'}`"></div>
            <div class="task-content">
              <div class="task-title">{{ task.title }}</div>
              <div class="task-meta">
                <span class="task-project">
                  <el-icon><Folder /></el-icon>
                  {{ task.project?.name || '未分配项目' }}
                </span>
                <span class="task-assignee" v-if="task.assignee">
                  <el-icon><User /></el-icon>
                  {{ task.assignee.username }}
                </span>
              </div>
            </div>
          </div>
          
          <div class="task-status">
            <el-tag 
              :type="getStatusType(task.status)"
              size="small"
              effect="light"
            >
              {{ getStatusText(task.status) }}
            </el-tag>
            <div class="task-times">
              <div v-if="task.start_date || task.start_date" class="task-start">
                <el-icon><Clock /></el-icon>
                {{ formatDateTime(task.start_date || task.start_date) }}
              </div>
              <div class="task-due" :class="{ 'overdue': isOverdue(task.due_date || task.due_date) }">
                <el-icon><Calendar /></el-icon>
                {{ formatDateTime(task.due_date || task.due_date) }}
              </div>
            </div>
          </div>
        </div>
      </div>
      
      <!-- 已登录但无任务 -->
      <div v-else-if="isAuthenticated" class="empty-state">
        <div class="empty-icon">
          <el-icon><DocumentCopy /></el-icon>
        </div>
        <div class="empty-text">
          <h4>暂无最近任务</h4>
          <p>您还没有任何任务，开始创建第一个任务吧！</p>
        </div>
        
      </div>
      
      <!-- 访客显示提示信息 -->
      <div v-else class="guest-prompt">
        <div class="guest-content">
           <el-icon :size="48" color="#909399"><Document /></el-icon>
           <h3>任务管理功能</h3>
           <p>登录后可以查看和管理您的个人任务</p>
         </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useStore } from 'vuex';
import { useRouter } from 'vue-router';
import type { Task } from '@/types';
import { TaskStatus } from '@/types/task';
import { Priority, PRIORITY } from '@/constants/priority';
import { 
  Document, 
  Clock, 
  ArrowRight, 
  Folder, 
  User, 
  Calendar, 
  DocumentCopy 
} from '@element-plus/icons-vue';

const store = useStore();
const router = useRouter();

// 计算是否已认证
const isAuthenticated = computed(() => store.getters.isAuthenticated);

interface Props {
  recentTasks?: Task[];
}

const props = defineProps<Props>();

// 方法
const viewTask = (task: Task) => {
  router.push(`/tasks/${task.id}`);
};



const formatDateTime = (date: string | Date | undefined) => {
  if (!date) return '-';
  const d = new Date(date);
  return d.toLocaleString('zh-CN', { 
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });
};

const isOverdue = (date: string | Date | undefined) => {
  if (!date) return false;
  return new Date(date) < new Date();
};

const getPriorityType = (priority: Priority) => {
  const types: Record<string, string> = {
    [PRIORITY.LOW]: '',
    [PRIORITY.MEDIUM]: 'warning',
    [PRIORITY.HIGH]: 'danger',
    [PRIORITY.URGENT]: 'danger',
  };
  return types[priority] || '';
};

const getPriorityText = (priority: Priority) => {
  const texts: Record<string, string> = {
    [PRIORITY.LOW]: '低',
    [PRIORITY.MEDIUM]: '中',
    [PRIORITY.HIGH]: '高',
    [PRIORITY.URGENT]: '紧急',
  };
  return texts[priority] || priority;
};

const getStatusType = (status: TaskStatus) => {
  const types: Record<string, string> = {
    [TaskStatus.TODO]: 'info',
    [TaskStatus.IN_PROGRESS]: 'warning',
    [TaskStatus.REVIEW]: 'primary',
    [TaskStatus.DONE]: 'success',
    [TaskStatus.CANCELLED]: 'danger',
  };
  return types[status] || '';
};

const getStatusText = (status: TaskStatus) => {
  const texts: Record<string, string> = {
    [TaskStatus.TODO]: '待办',
    [TaskStatus.IN_PROGRESS]: '进行中',
    [TaskStatus.REVIEW]: '审核中',
    [TaskStatus.DONE]: '已完成',
    [TaskStatus.CANCELLED]: '已取消',
  };
  return texts[status] || status;
};
</script>

<style scoped lang="less">
@import '@/styles/dashboard/recent-tasks.less';
</style>