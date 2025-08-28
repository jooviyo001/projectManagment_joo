<template>
  <div class="project-stats">
    <div class="stats-grid">
      <div 
        class="stats-item" 
        :class="{ active: !statusFilter }"
        @click="$emit('filter-change', '')"
      >
        <div class="stats-icon total">
          <el-icon><Folder /></el-icon>
        </div>
        <div class="stats-content">
          <div class="stats-number">{{ totalCount }}</div>
          <div class="stats-label">全部项目</div>
        </div>
      </div>

      <div 
        class="stats-item" 
        :class="{ active: statusFilter === PROJECT_STATUS.PLANNING }"
        @click="$emit('filter-change', PROJECT_STATUS.PLANNING)"
      >
        <div class="stats-icon planning">
          <el-icon><Clock /></el-icon>
        </div>
        <div class="stats-content">
          <div class="stats-number">{{ planningCount }}</div>
          <div class="stats-label">计划中</div>
        </div>
      </div>

      <div 
        class="stats-item" 
        :class="{ active: statusFilter === PROJECT_STATUS.ACTIVE }"
        @click="$emit('filter-change', PROJECT_STATUS.ACTIVE)"
      >
        <div class="stats-icon active">
          <el-icon><VideoPlay /></el-icon>
        </div>
        <div class="stats-content">
          <div class="stats-number">{{ activeCount }}</div>
          <div class="stats-label">进行中</div>
        </div>
      </div>

      <div 
        class="stats-item" 
        :class="{ active: statusFilter === PROJECT_STATUS.COMPLETED }"
        @click="$emit('filter-change', PROJECT_STATUS.COMPLETED)"
      >
        <div class="stats-icon completed">
          <el-icon><Check /></el-icon>
        </div>
        <div class="stats-content">
          <div class="stats-number">{{ completedCount }}</div>
          <div class="stats-label">已完成</div>
        </div>
      </div>

      <div 
        class="stats-item" 
        :class="{ active: statusFilter === PROJECT_STATUS.CANCELLED }"
        @click="$emit('filter-change', PROJECT_STATUS.CANCELLED)"
      >
        <div class="stats-icon cancelled">
          <el-icon><Close /></el-icon>
        </div>
        <div class="stats-content">
          <div class="stats-number">{{ cancelledCount }}</div>
          <div class="stats-label">已取消</div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import {
  Folder,
  Clock,
  VideoPlay,
  Check,
  Close,
} from '@element-plus/icons-vue';
import type { Project, ProjectStatus } from '@/types';
import { PROJECT_STATUS } from '@/constants';

interface Props {
  projects: Project[];
  statusFilter: string;
}

const props = defineProps<Props>();

const emit = defineEmits<{
  'filter-change': [status: ProjectStatus | ''];
}>();

const totalCount = computed(() => props.projects.length);

const planningCount = computed(() => 
  props.projects.filter(project => project.status === PROJECT_STATUS.PLANNING).length
);

const activeCount = computed(() => 
  props.projects.filter(project => project.status === PROJECT_STATUS.ACTIVE).length
);

const completedCount = computed(() => 
  props.projects.filter(project => project.status === PROJECT_STATUS.COMPLETED).length
);

const cancelledCount = computed(() => 
  props.projects.filter(project => project.status === PROJECT_STATUS.CANCELLED).length
);
</script>

<style scoped lang="less">
@import '@/styles/projects/project-stats.less';
</style>