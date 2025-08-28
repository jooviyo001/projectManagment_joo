<template>
  <PermissionGuard :requiredPermissions="['task:read']">
    <TaskManagement
    :mode="mode"
    :task-id="taskId"
    :can-edit="canEdit"
    @task-created="handleTaskCreated"
    @task-updated="handleTaskUpdated"
    @mode-changed="handleModeChanged"
  />
  </PermissionGuard>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import TaskManagement from '@/components/tasks/TaskManagement.vue';
import type { Task } from '@/api/tasks';

const route = useRoute();
const router = useRouter();

// 计算属性
const mode = computed((): 'create' | 'view' | 'edit' => {
  // 从路由查询参数获取模式，默认为根据路径判断
  if (route.query.mode) {
    const queryMode = route.query.mode as string;
    if (queryMode === 'edit' || queryMode === 'view' || queryMode === 'create') {
      return queryMode;
    }
  }
  
  // 根据路径判断模式
  if (route.path === '/task/create') {
    return 'create';
  } else if (route.params.id) {
    return 'view';
  }
  
  return 'create';
});

const taskId = computed(() => {
  return route.params.id as string;
});

const canEdit = computed(() => {
  // 这里可以根据用户权限来判断是否可以编辑
  // 暂时默认为true
  return true;
});

// 事件处理
const handleTaskCreated = (task: Task) => {
  ElMessage.success('任务创建成功');
  // 任务创建成功后返回任务列表页面
  router.push({ name: 'Tasks' });
};

const handleTaskUpdated = (task: Task) => {
  ElMessage.success('任务更新成功');
  // 任务更新成功后返回任务列表页面
  router.push({ name: 'Tasks' });
};

const handleModeChanged = (newMode: string) => {
  // 处理模式变化
  console.log('模式变化:', newMode);
};
</script>

<style scoped lang="less">
/* 这个页面组件不需要额外的样式，所有样式都在TaskManagement组件中 */
@import 'src\styles\tasks\taskManagementPage.less';
</style>