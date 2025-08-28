<template>
  <div class="task-detail-page">
    <div class="page-header">
      <div class="header-content">
        <el-button @click="goBack" type="text" class="back-button">
          <el-icon><ArrowLeft /></el-icon>
          返回
        </el-button>
        <h1 class="page-title">任务详情</h1>
      </div>
    </div>
    
    <div class="page-content" v-loading="loading">
      <div v-if="task" class="task-detail-wrapper">
        <TaskDetail
          :visible="true"
          :task="task"
          :projects="projects"
          :users="users"
          :can-edit="true"
          @edit="handleEdit"
          @close="goBack"
        />
      </div>
      
      <div v-else-if="!loading" class="empty-state">
        <el-empty description="任务不存在或已被删除" />
      </div>
    </div>
    
    <!-- 编辑任务对话框 -->
    <el-dialog
      v-model="showEditDialog"
      title="编辑任务"
      width="800px"
      :close-on-click-modal="false"
      :close-on-press-escape="false"
    >
      <TaskForm
        :visible="showEditDialog"
        :loading="loading"
        :loading-projects="false"
        :loading-users="false"
        v-if="showEditDialog"
        :projects="projects"
        :users="users"
        :common-tags="commonTags"
        :editing-task="task ? convertTaskForForm(task) : undefined"
        @submit="handleTaskUpdate"
        @cancel="showEditDialog = false"
      />
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { ArrowLeft } from '@element-plus/icons-vue';
import type { Project, User } from '@/types';
import type { SimpleProject } from '@/api/projects';
import { getTaskById, updateTask, createTask, type Task } from '@/api/tasks';
import { getProjects } from '@/api/projects';
import { getUsers } from '@/api/users';
import TaskDetail from '@/components/tasks/TaskDetail.vue';
import TaskForm from '@/components/tasks/TaskForm.vue';
import { taskErrorHandler } from '@/utils/errorHandler';

const route = useRoute();
const router = useRouter();

const task = ref<Task | null>(null);
const projects = ref<SimpleProject[]>([]);
const users = ref<User[]>([]);
const commonTags = ref<string[]>([]);
const loading = ref(true);
const showEditDialog = ref(false);

const taskId = route.params.id as string;

// 加载任务详情
const loadTask = async () => {
  try {
    loading.value = true;
    const response = await getTaskById(taskId);
    const rawTask = response.data;

    // 直接使用API返回的Task数据
    task.value = rawTask || null;
    
    // 如果任务数据为空，设置一个默认值或提示
    if (!task.value) {
      ElMessage.warning('任务数据为空');
    }
  } catch (error) {
    console.error('加载任务详情失败:', error);
    ElMessage.error(taskErrorHandler.load.getErrorMessage(error));
    task.value = null;
  } finally {
    loading.value = false;
  }
};

// 加载项目列表
const loadProjects = async () => {
  try {
    const response = await getProjects();
    projects.value = response.data || [];
  } catch (error) {
    console.error('加载项目失败:', error);
    projects.value = [];
  }
};

// 加载用户列表
const loadUsers = async () => {
  try {
    const response = await getUsers({ page: 1, limit: 100 });
    users.value = response.data || [];
  } catch (error) {
    console.error('加载用户失败:', error);
    users.value = [];
  }
};

// 返回上一页
const goBack = () => {
  router.back();
};

// 处理编辑任务
const handleEdit = () => {
  showEditDialog.value = true;
};

// 转换任务数据以适配表单
const convertTaskForForm = (rawTask: any) => {
  return {
    ...rawTask,
    project_id: rawTask.project_id,
    reporter_id: rawTask.reporterId,
    estimated_hours: rawTask.estimatedHours,
    actual_hours: rawTask.actual_hours,
    due_date: rawTask.due_date,
    start_date: rawTask.start_date,
    created_at: rawTask.created_at,
    updated_at: rawTask.updated_at
  };
};

// 处理任务更新
const handleTaskUpdate = async (taskData: any) => {
  try {
    // 转换表单数据格式以匹配API要求的格式
    const apiTaskData = {
      ...taskData,
      project_id: taskData.project_id,
      reporterId: taskData.reporter_id,
      assignee_id: taskData.assignee_id,
      estimatedHours: taskData.estimated_hours,
      actual_hours: taskData.actual_hours,
      due_date: taskData.due_date,
      start_date: taskData.start_date,
      created_at: taskData.created_at,
      updated_at: taskData.updated_at
    };
    
    // 删除转换后的重复字段
    delete apiTaskData.project_id;
    delete apiTaskData.reporter_id;
    delete apiTaskData.estimated_hours;
    delete apiTaskData.actual_hours;
    delete apiTaskData.due_date;
    delete apiTaskData.start_date;
    delete apiTaskData.created_at;
    delete apiTaskData.updated_at;
    
    await updateTask(taskId, apiTaskData);
    ElMessage.success('任务更新成功');
    showEditDialog.value = false;
    await loadTask(); // 重新加载任务详情
  } catch (error) {
    console.error('更新任务失败:', error);
    ElMessage.error(taskErrorHandler.update.getErrorMessage(error));
  }
};

// 页面初始化
onMounted(async () => {
  await Promise.all([
    loadTask(),
    loadProjects(),
    loadUsers()
  ]).catch((error) => {
    console.error('初始化页面数据失败', error);
    ElMessage.error('初始化页面数据失败');
  });
});
</script>

<style scoped lang="less">
@import '@/styles/views/TaskDetailPage.less';
</style>