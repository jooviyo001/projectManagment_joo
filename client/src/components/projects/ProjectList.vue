<template>
  <div class="project-list">
    <!-- 加载状态 -->
    <div v-if="loading" class="loading-container">
      <div class="loading-skeleton">
        <div v-for="i in 6" :key="i" class="skeleton-card">
          <el-skeleton animated>
            <template #template>
              <div class="skeleton-header">
                <el-skeleton-item variant="text" style="width: 60%" />
                <el-skeleton-item variant="circle" style="width: 24px; height: 24px" />
              </div>
              <el-skeleton-item variant="text" style="width: 40%; margin: 12px 0" />
              <el-skeleton-item variant="text" style="width: 100%; margin-bottom: 8px" />
              <el-skeleton-item variant="text" style="width: 80%; margin-bottom: 16px" />
              <el-skeleton-item variant="rect" style="width: 100%; height: 8px; margin-bottom: 16px" />
              <div class="skeleton-info">
                <el-skeleton-item variant="text" style="width: 50%" />
                <el-skeleton-item variant="text" style="width: 40%" />
              </div>
            </template>
          </el-skeleton>
        </div>
      </div>
    </div>

    <!-- 空状态 -->
    <div v-else-if="projects.length === 0" class="empty-state">
      <el-empty description="暂无项目数据">
        <template #image>
          <div class="empty-icon">
            <el-icon size="64"><FolderOpened /></el-icon>
          </div>
        </template>
        <template #description>
          <p>{{ emptyDescription }}</p>
        </template>
        <el-button
          v-if="!hasFilters"
          type="primary"
          @click="$emit('create')"
        >
          创建第一个项目
        </el-button>
        <el-button
          v-else-if="hasFilters"
          @click="$emit('clear-filters')"
        >
          清除筛选条件
        </el-button>
      </el-empty>
    </div>

    <!-- 项目网格 -->
    <div v-else class="projects-grid">
      <ProjectCard
        v-for="project in projects"
        :key="project.id"
        :project="project"
        :user-map="userMap"
        @click="$emit('project-click', project)"
        @edit="$emit('project-edit', project)"
        @delete="$emit('project-delete', project)"
        @status-change="$emit('project-status-change', $event[0], $event[1])"
      />
    </div>

    <!-- 分页 -->
    <div v-if="!loading && projects.length > 0" class="pagination">
      <el-pagination
        :current-page="currentPage"
        :page-size="limit"
        :total="total"
        :page-sizes="[10, 12, 24, 48]"
        layout="total, sizes, prev, pager, next, jumper"
        prev-text="上一页"
        next-text="下一页"
        sizes-text="条/页"
        jumper-text="前往"
        @size-change="handleSizeChange"
        @current-change="handleCurrentChange"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { FolderOpened } from '@element-plus/icons-vue';
import type { Project, User as UserType } from '@/types';
import ProjectCard from './ProjectCard.vue';
import { canCreateProject } from '@/utils/permissionUtils';

// 获取项目列表
interface Props {
  projects: Project[];
  userMap: Record<string, UserType>;
  loading?: boolean;
  currentPage: number;
  limit: number;
  total: number;
  searchQuery?: string;
  statusFilter?: string;
  priorityFilter?: string;
}

// 项目列表组件
const props = withDefaults(defineProps<Props>(), {
  loading: false,
  searchQuery: '',
  statusFilter: '',
  priorityFilter: '',
});

// 获取项目列表
const emit = defineEmits<{
  'project-click': [project: Project];
  'project-edit': [project: Project];
  'project-delete': [project: Project];
  'project-status-change': [project: Project, status: string];
  'size-change': [size: number];
  'current-change': [page: number];
  'create': [];
  'clear-filters': [];
}>();

// 检查是否有筛选条件
const hasFilters = computed(() => {
  return !!(props.searchQuery || props.statusFilter || props.priorityFilter);
});

// 空状态描述
const emptyDescription = computed(() => {
  if (hasFilters.value) {
    return '没有找到符合条件的项目，请尝试调整筛选条件';
  }
  return '还没有任何项目，点击下方按钮创建第一个项目';
});

const handleSizeChange = (size: number) => {
  emit('size-change', size);
};

const handleCurrentChange = (page: number) => {
  emit('current-change', page);
};
</script>

<style scoped lang="less">
@import '@/styles/projects/project-list.less';
</style>