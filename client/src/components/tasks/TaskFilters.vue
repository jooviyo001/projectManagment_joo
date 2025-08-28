<template>
  <div class="compact-task-filters">
    <!-- 紧凑型搜索和筛选栏 -->
    <div class="filter-toolbar">
      <!-- 搜索框 -->
      <div class="search-wrapper">
        <el-input
          v-model="searchQuery"
          placeholder="搜索任务..."
          class="compact-search"
          clearable
          @input="handleSearch"
        >
          <template #prefix>
            <el-icon><Search /></el-icon>
          </template>
        </el-input>
      </div>

      <!-- 快速筛选器 -->
      <div class="quick-filters">
        <el-select
          v-model="statusFilter"
          placeholder="状态"
          class="compact-select"
          clearable
          @change="handleFilter"
        >
          <el-option label="全部" value="" />
          <el-option label="待办" value="todo" />
          <el-option label="进行中" value="in_progress" />
          <el-option label="审核中" value="review" />
          <el-option label="已完成" value="done" />
          <el-option label="已取消" value="cancelled" />
        </el-select>

        <el-select
          v-model="priorityFilter"
          placeholder="优先级"
          class="compact-select"
          clearable
          @change="handleFilter"
        >
          <el-option label="全部" value="" />
          <el-option label="低" value="low" />
          <el-option label="中" value="medium" />
          <el-option label="高" value="high" />
          <el-option label="紧急" value="urgent" />
        </el-select>

        <el-select
          v-model="projectFilter"
          placeholder="项目"
          class="compact-select"
          clearable
          @change="handleFilter"
        >
          <el-option label="全部" value="" />
          <el-option
            v-for="project in projects"
            :key="project.id"
            :label="project.name"
            :value="project.id"
          />
        </el-select>

        <el-select
          v-model="assigneeFilter"
          placeholder="当前责任人"
          class="compact-select"
          clearable
          @change="handleFilter"
        >
          <el-option label="全部" value="" />
          <el-option
            v-for="user in users"
            :key="user.id"
            :label="user.name || user.username"
            :value="user.id"
          />
        </el-select>
      </div>

      <!-- 操作按钮 -->
      <div class="filter-actions">
        <el-button
          type="primary"
          size="default"
          class="more-filters-btn"
          @click="toggleAdvancedSearch"
        >
          <el-icon><Operation /></el-icon>
          更多
        </el-button>
        <el-button
          size="default"
          @click="resetFilters"
        >
          <el-icon><Refresh /></el-icon>
          重置
        </el-button>
      </div>
    </div>

    <!-- 快速筛选标签（紧凑设计） -->
    <div class="quick-tags-section">
      <div class="tag-groups">
        <div class="tag-group">
          <span class="tag-label">状态:</span>
          <el-tag
            :type="statusFilter === '' ? 'primary' : 'info'"
            :effect="statusFilter === '' ? 'dark' : 'plain'"
            class="filter-tag"
            size="default"
            @click="quickFilterStatus('')"
          >
            全部
          </el-tag>
          <el-tag
            :type="statusFilter === 'todo' ? 'warning' : 'info'"
            :effect="statusFilter === 'todo' ? 'dark' : 'plain'"
            class="filter-tag"
            size="default"
            @click="quickFilterStatus('todo')"
          >
            待办
          </el-tag>
          <el-tag
            :type="statusFilter === 'in_progress' ? 'primary' : 'info'"
            :effect="statusFilter === 'in_progress' ? 'dark' : 'plain'"
            class="filter-tag"
            size="default"
            @click="quickFilterStatus('in_progress')"
          >
            进行中
          </el-tag>
          <el-tag
            :type="statusFilter === 'review' ? 'primary' : 'info'"
            :effect="statusFilter === 'review' ? 'dark' : 'plain'"
            class="filter-tag"
            size="default"
            @click="quickFilterStatus('review')"
          >
            审核中
          </el-tag>
          <el-tag
            :type="statusFilter === 'done' ? 'success' : 'info'"
            :effect="statusFilter === 'done' ? 'dark' : 'plain'"
            class="filter-tag"
            size="default"
            @click="quickFilterStatus('done')"
          >
            已完成
          </el-tag>
          <el-tag
            :type="statusFilter === 'cancelled' ? 'danger' : 'info'"
            :effect="statusFilter === 'cancelled' ? 'dark' : 'plain'"
            class="filter-tag"
            size="default"
            @click="quickFilterStatus('cancelled')"
          >
            已取消
          </el-tag>
        </div>
        
        <div class="tag-group">
          <span class="tag-label">优先级:</span>
          <el-tag
            :type="priorityFilter === '' ? 'primary' : 'info'"
            :effect="priorityFilter === '' ? 'dark' : 'plain'"
            class="filter-tag"
            size="default"
            @click="quickFilterPriority('')"
          >
            全部
          </el-tag>
          <el-tag
            :type="priorityFilter === 'urgent' ? 'danger' : 'info'"
            :effect="priorityFilter === 'urgent' ? 'dark' : 'plain'"
            class="filter-tag urgent-tag"
            size="default"
            @click="quickFilterPriority('urgent')"
          >
            紧急
          </el-tag>
          <el-tag
            :type="priorityFilter === 'high' ? 'warning' : 'info'"
            :effect="priorityFilter === 'high' ? 'dark' : 'plain'"
            class="filter-tag"
            size="default"
            @click="quickFilterPriority('high')"
          >
            高
          </el-tag>
          <el-tag
            :type="priorityFilter === 'medium' ? 'primary' : 'info'"
            :effect="priorityFilter === 'medium' ? 'dark' : 'plain'"
            class="filter-tag"
            size="default"
            @click="quickFilterPriority('medium')"
          >
            中
          </el-tag>
          <el-tag
            :type="priorityFilter === 'low' ? 'success' : 'info'"
            :effect="priorityFilter === 'low' ? 'dark' : 'plain'"
            class="filter-tag"
            size="default"
            @click="quickFilterPriority('low')"
          >
            低
          </el-tag>
        </div>
      </div>
    </div>

    <!-- 高级搜索面板（紧凑设计） -->
    <el-collapse-transition>
      <div v-show="showAdvancedSearch" class="advanced-search-panel">
        <div class="advanced-panel-header">
          <div class="panel-title">
            <el-icon class="title-icon"><Setting /></el-icon>
            <span>高级筛选</span>
          </div>
          <div class="panel-actions">
            <el-button type="primary" size="default" @click="applyAdvancedSearch" class="apply-btn">
              应用
            </el-button>
            <el-button size="default" @click="resetAdvancedSearch" class="reset-btn">
              重置
            </el-button>
          </div>
        </div>
        
        <div class="advanced-filters-compact">
          <div class="filter-row">
            <div class="filter-item">
              <label><el-icon><UserIcon /></el-icon> 创建人:</label>
              <el-select
                v-model="advancedFilters.reporter_id"
                placeholder="选择创建人"
                size="default"
                clearable
                class="compact-select"
              >
                <el-option
                  v-for="user in users"
                  :key="user.id"
                  :label="user.name || user.username"
                  :value="user.id"
                />
              </el-select>
            </div>
            
            <div class="filter-item">
              <label>截止日期:</label>
              <el-date-picker
                v-model="advancedFilters.due_date_range"
                type="daterange"
                size="default"
                range-separator="至"
                start-placeholder="开始"
                end-placeholder="结束"
                format="MM-DD"
                value-format="YYYY-MM-DD"
                class="compact-date-picker"
              />
            </div>
            
            <div class="filter-item">
              <label>标签:</label>
              <el-select
                v-model="advancedFilters.tags"
                multiple
                placeholder="选择标签"
                size="default"
                clearable
                class="compact-select"
              >
                <el-option
                  v-for="tag in commonTags"
                  :key="tag"
                  :label="tag"
                  :value="tag"
                />
              </el-select>
            </div>
          </div>
          
          <div class="filter-row">
            <div class="filter-item">
              <label>创建时间:</label>
              <el-date-picker
                v-model="advancedFilters.created_date_range"
                type="daterange"
                size="default"
                range-separator="至"
                start-placeholder="开始"
                end-placeholder="结束"
                format="MM-DD"
                value-format="YYYY-MM-DD"
                class="compact-date-picker"
              />
            </div>
            
            <div class="filter-item">
              <label>工时范围:</label>
              <div class="hours-range-compact">
                <el-input-number
                  v-model="advancedFilters.min_estimated_hours"
                  :min="0"
                  :max="1000"
                  size="default"
                  placeholder="最小"
                  class="hours-input-compact"
                />
                <span>-</span>
                <el-input-number
                  v-model="advancedFilters.max_estimated_hours"
                  :min="0"
                  :max="1000"
                  size="default"
                  placeholder="最大"
                  class="hours-input-compact"
                />
              </div>
            </div>
            
            <div class="filter-item">
              <label>逾期状态:</label>
              <el-select 
                v-model="advancedFilters.is_overdue" 
                placeholder="状态" 
                size="default"
                clearable
                class="compact-select"
              >
                <el-option label="全部" value="" />
                <el-option label="已逾期" value="true" />
                <el-option label="未逾期" value="false" />
              </el-select>
            </div>
          </div>
        </div>
      </div>
    </el-collapse-transition>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, watch, computed } from 'vue';
import {
    Search,
    Operation,
    Flag,
    Warning,
    Folder,
    User as UserIcon,
    Collection,
    Setting,
    Check,
    Refresh,
    Avatar,
    Calendar,
    Clock,
    PriceTag,
    Timer,
    AlarmClock
  } from '@element-plus/icons-vue';
import type { Project, User } from '@/types';

interface AdvancedFilters {
  reporter_id: string | number;
  due_date_range: [string, string] | null;
  created_date_range: [string, string] | null;
  tags: string[];
  min_estimated_hours: number | null;
  max_estimated_hours: number | null;
  is_overdue: string;
}

interface Props {
  projects: Project[];
  users: User[];
  commonTags: string[];
  loadingProjects: boolean;
  loadingUsers: boolean;
  searchQuery?: string;
  statusFilter?: string;
  priorityFilter?: string;
  projectFilter?: string | number;
  assigneeFilter?: string | number;
  showAdvancedSearch?: boolean;
  advancedFilters?: AdvancedFilters;
}

interface Emits {
  search: [query: string];
  filter: [filters: {
    status: string;
    priority: string;
    project: string | number;
    assignee: string | number;
  }];
  advancedFilter: [filters: AdvancedFilters];
  'reset-advanced-search': [];
  'update:searchQuery': [value: string];
  'update:statusFilter': [value: string];
  'update:priorityFilter': [value: string];
  'update:projectFilter': [value: string | number];
  'update:assigneeFilter': [value: string | number];
  'update:showAdvancedSearch': [value: boolean];
  'update:advancedFilters': [value: AdvancedFilters];
}

const props = defineProps<Props>();
const emit = defineEmits<Emits>();

// 响应式数据 - 使用computed来支持v-model
const searchQuery = computed({
  get: () => props.searchQuery || '',
  set: (value) => emit('update:searchQuery', value)
});

const statusFilter = computed({
  get: () => props.statusFilter || '',
  set: (value) => emit('update:statusFilter', value)
});

const priorityFilter = computed({
  get: () => props.priorityFilter || '',
  set: (value) => emit('update:priorityFilter', value)
});

const projectFilter = computed({
  get: () => props.projectFilter || '',
  set: (value) => emit('update:projectFilter', value)
});

const assigneeFilter = computed({
  get: () => props.assigneeFilter || '',
  set: (value) => emit('update:assigneeFilter', value)
});

const showAdvancedSearch = computed({
  get: () => props.showAdvancedSearch || false,
  set: (value) => emit('update:showAdvancedSearch', value)
});

// 高级筛选条件
const advancedFilters = computed({
  get: () => props.advancedFilters || {
    reporter_id: '',
    due_date_range: null,
    created_date_range: null,
    tags: [],
    min_estimated_hours: null,
    max_estimated_hours: null,
    is_overdue: ''
  },
  set: (value) => emit('update:advancedFilters', value)
});

// 事件处理
const handleSearch = () => {
  emit('search', searchQuery.value);
};

const handleFilter = () => {
  emit('filter', {
    status: statusFilter.value,
    priority: priorityFilter.value,
    project: projectFilter.value,
    assignee: assigneeFilter.value
  });
};

const quickFilterStatus = (status: string) => {
  statusFilter.value = status;
  handleFilter();
};

const quickFilterPriority = (priority: string) => {
  priorityFilter.value = priority;
  handleFilter();
};

const toggleAdvancedSearch = () => {
  showAdvancedSearch.value = !showAdvancedSearch.value;
};

const applyAdvancedSearch = () => {
  emit('advancedFilter', { ...advancedFilters.value });
};

const resetAdvancedSearch = () => {
  const resetFilters = {
    reporter_id: '',
    due_date_range: null,
    created_date_range: null,
    tags: [],
    min_estimated_hours: null,
    max_estimated_hours: null,
    is_overdue: ''
  };
  advancedFilters.value = resetFilters;
  emit('reset-advanced-search');
};

const resetFilters = () => {
  searchQuery.value = '';
  statusFilter.value = '';
  priorityFilter.value = '';
  projectFilter.value = '';
  assigneeFilter.value = '';
  resetAdvancedSearch();
};

// 暴露方法给父组件
defineExpose({
  resetFilters
});
</script>

<style scoped lang="less">
@import '@/styles/tasks/task-filters.less';
</style>