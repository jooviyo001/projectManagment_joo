<template>
  <div class="project-filters">
    <div class="filters-row">
      <!-- 搜索框 -->
      <div class="search-section">
        <el-input
          v-model="searchQuery"
          placeholder="搜索项目名称..."
          clearable
          @input="handleSearch"
          @clear="handleSearch"
        >
          <template #prefix>
            <el-icon><Search /></el-icon>
          </template>
        </el-input>
      </div>

      <!-- 筛选器 -->
      <div class="filter-section">
        <div class="filter-item">
          <span class="filter-label">状态:</span>
          <el-select
            v-model="statusFilter"
            placeholder="全部状态"
            clearable
            @change="handleFilter"
          >
            <el-option
              v-for="option in PROJECT_STATUS_OPTIONS"
              :key="option.value"
              :label="option.label"
              :value="option.value"
            />
          </el-select>
        </div>

        <div class="filter-item">
          <span class="filter-label">优先级:</span>
          <el-select
            v-model="priorityFilter"
            placeholder="全部优先级"
            clearable
            @change="handleFilter"
          >
            <el-option label="低" value="low" />
            <el-option label="中" value="medium" />
            <el-option label="高" value="high" />
            <el-option label="紧急" value="urgent" />
          </el-select>
        </div>
      </div>

      <!-- 操作按钮 -->
      <div class="action-section">
        <el-button
          type="primary"
          :icon="Plus"
          @click="$emit('create')"
        >
          创建项目
        </el-button>
        <el-button
          :icon="Refresh"
          @click="$emit('refresh')"
          :loading="loading"
        >
          刷新
        </el-button>
      </div>
    </div>

    <!-- 快速状态筛选 -->
    <div class="quick-filters" v-if="showQuickFilters">
      <span class="quick-filter-label">快速筛选:</span>
      <div class="quick-filter-buttons">
        <el-button
          size="small"
          :type="statusFilter === '' ? 'primary' : 'default'"
          @click="handleQuickFilter('')"
        >
          全部 ({{ totalCount }})
        </el-button>
        <el-button
          size="small"
          :type="statusFilter === PROJECT_STATUS.PLANNING ? 'primary' : 'default'"
          @click="handleQuickFilter(PROJECT_STATUS.PLANNING)"
        >
          计划中 ({{ planningCount }})
        </el-button>
        <el-button
          size="small"
          :type="statusFilter === PROJECT_STATUS.ACTIVE ? 'primary' : 'default'"
          @click="handleQuickFilter(PROJECT_STATUS.ACTIVE)"
        >
          进行中 ({{ activeCount }})
        </el-button>
        <el-button
          size="small"
          :type="statusFilter === PROJECT_STATUS.ON_HOLD ? 'primary' : 'default'"
          @click="handleQuickFilter(PROJECT_STATUS.ON_HOLD)"
        >
          暂停 ({{ onHoldCount }})
        </el-button>
        <el-button
          size="small"
          :type="statusFilter === PROJECT_STATUS.COMPLETED ? 'primary' : 'default'"
          @click="handleQuickFilter(PROJECT_STATUS.COMPLETED)"
        >
          已完成 ({{ completedCount }})
        </el-button>
        <el-button
          size="small"
          :type="statusFilter === PROJECT_STATUS.CANCELLED ? 'primary' : 'default'"
          @click="handleQuickFilter(PROJECT_STATUS.CANCELLED)"
        >
          已取消 ({{ cancelledCount }})
        </el-button>
        <el-button
          size="small"
          :type="statusFilter === PROJECT_STATUS.INACTIVE ? 'primary' : 'default'"
          @click="handleQuickFilter(PROJECT_STATUS.INACTIVE)"
        >
          已停用 ({{ inactiveCount }})
        </el-button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import {
  Plus,
  Refresh,
  Search,
} from '@element-plus/icons-vue';
import type { Project, ProjectStatus, Priority } from '@/types';
import { canCreateProject } from '@/utils/permissionUtils';
import { PROJECT_STATUS_OPTIONS, PROJECT_STATUS } from '@/constants';

interface Props {
  projects: Project[];
  loading?: boolean;
  showQuickFilters?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  loading: false,
  showQuickFilters: true,
});

const emit = defineEmits<{
  search: [query: string];
  filter: [filters: { status: ProjectStatus | ''; priority: Priority | '' }];
  'quick-filter': [status: ProjectStatus | ''];
  create: [];
  refresh: [];
}>();

const searchQuery = ref('');
const statusFilter = ref<ProjectStatus | ''>('');
const priorityFilter = ref<Priority | ''>('');

// 搜索防抖
let searchTimeout: number | null = null;

const handleSearch = () => {
  if (searchTimeout) {
    clearTimeout(searchTimeout);
  }
  
  searchTimeout = setTimeout(() => {
    emit('search', searchQuery.value);
  }, 500);
};

const handleFilter = () => {
  emit('filter', {
    status: statusFilter.value,
    priority: priorityFilter.value,
  });
};

const handleQuickFilter = (status: ProjectStatus | '') => {
  statusFilter.value = status;
  emit('quick-filter', status);
};

// 统计数据
const totalCount = computed(() => props.projects.length);

const planningCount = computed(() => 
  props.projects.filter(project => project.status === PROJECT_STATUS.PLANNING).length
);

const activeCount = computed(() => 
  props.projects.filter(project => project.status === PROJECT_STATUS.ACTIVE).length
);

const onHoldCount = computed(() => 
  props.projects.filter(project => project.status === PROJECT_STATUS.ON_HOLD).length
);

const completedCount = computed(() => 
  props.projects.filter(project => project.status === PROJECT_STATUS.COMPLETED).length
);

const cancelledCount = computed(() => 
  props.projects.filter(project => project.status === PROJECT_STATUS.CANCELLED).length
);

const inactiveCount = computed(() => 
  props.projects.filter(project => project.status === PROJECT_STATUS.INACTIVE).length
);

// 暴露方法供父组件调用
defineExpose({
  resetFilters: () => {
    searchQuery.value = '';
    statusFilter.value = '';
    priorityFilter.value = '';
  },
  setStatusFilter: (status: ProjectStatus | '') => {
    statusFilter.value = status;
  },
});
</script>

<style scoped lang="less">
@import '@/styles/projects/project-filters.less';
</style>