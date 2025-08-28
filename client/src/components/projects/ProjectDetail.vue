<template>
  <div class="project-detail">
    <div class="page-header">
      <el-button @click="goBack" link>
        <el-icon><ArrowLeft /></el-icon>
        返回项目列表
      </el-button>
      <h2>项目详情</h2>
    </div>

    <div v-if="loading" class="loading-container">
      <el-skeleton :rows="5" animated />
    </div>

    <div v-else-if="project" class="project-content">
      <el-card class="project-info">
        <template #header>
          <div class="card-header">
            <span>基本信息</span>
            <el-button type="primary" @click="editProject">编辑项目</el-button>
          </div>
        </template>

        <el-descriptions :column="2" border>
          <el-descriptions-item label="项目名称">{{ project?.name }}</el-descriptions-item>
          <el-descriptions-item label="状态">
            <el-tag :type="getStatusType(project?.status)">
              {{ getStatusText(project?.status) }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="优先级">
            <el-tag :type="getPriorityType(project?.priority)" size="default">
              {{ getPriorityText(project?.priority) }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="是否归档">
            <el-tag :type="project?.is_archived ? 'warning' : 'success'" size="default">
              {{ project?.is_archived ? '已归档' : '正常' }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="开始日期">
            {{ formatDateTime(project?.start_date) }}
          </el-descriptions-item>
          <el-descriptions-item label="结束日期">
            {{ formatDateTime(project?.end_date) }}
          </el-descriptions-item>
          <el-descriptions-item label="创建时间">
            {{ formatDateTime(project?.created_at) }}
          </el-descriptions-item>
          <el-descriptions-item label="更新时间">
            {{ formatDateTime(project?.updated_at) }}
          </el-descriptions-item>
          <el-descriptions-item label="工时预算">
            <span v-if="project?.budget" class="budget-info">
              {{ formatBudget(project.budget) }} 小时
            </span>
            <span v-else class="no-budget">未设工时预算</span>
          </el-descriptions-item>
          <el-descriptions-item label="项目标签">
            <div v-if="project?.tags && project.tags.length > 0" class="tags-info">
              <el-tag
                v-for="tag in project.tags"
                :key="tag"
                size="default"
                type="primary"
                class="tag-item"
              >
                {{ tag }}
              </el-tag>
            </div>
            <span v-else class="no-tags">暂无标签</span>
          </el-descriptions-item>
          <el-descriptions-item label="所属组织">
            <span v-if="project?.department_name" class="organization-info">
              {{ project.department_name }}
            </span>
            <span v-else class="no-organization">未分配组织</span>
          </el-descriptions-item>
          <el-descriptions-item label="项目经理">
            <div v-if="project?.manager_name || project?.manager" class="manager-info">
              <UserAvatar v-if="project?.manager" :user="project.manager" size="default" />
              <el-icon v-else><User /></el-icon>
              <span class="manager-username">{{ project?.manager_name || project?.manager?.username || project?.manager?.name }}</span>
            </div>
            <span v-else class="no-manager">未分配</span>
          </el-descriptions-item>
          <el-descriptions-item label="创建者">
            <div v-if="project?.creator" class="creator-info">
              <UserAvatar :user="project.creator" size="default" />
              <span class="creator-username">{{ project.creator.username }}</span>
            </div>
            <span v-else class="no-creator">未知</span>
          </el-descriptions-item>
          <el-descriptions-item label="团队成员">
            <div class="members-info">
              <div v-if="project?.members && project.members.length > 0" class="members-list">
                <div class="members-container">
                  <div v-for="member in project.members" :key="member.id" class="member-item">
                    <UserAvatar :user="member" size="default" />
                    <span class="member-name">{{ member.name }}</span>
                  </div>
                </div>
                <div class="member-count">
                  共 {{ project?.members?.length || 0 }} 人
                </div>
              </div>
              <span v-else class="no-members">暂无团队成员</span>
            </div>
          </el-descriptions-item>
          <el-descriptions-item label="项目描述" :span="2">
            <div class="description-content">
              {{ project?.description || '暂无描述' }}
            </div>
          </el-descriptions-item>
        </el-descriptions>
      </el-card>

      <!-- 项目任务列表 -->
      <el-card class="project-tasks" style="margin-top: 20px;">
        <template #header>
          <div class="card-header">
            <div class="header-left">
              <span>项目任务</span>
              <el-tag type="info" size="default">
                共 {{ project?.tasks?.length || 0 }} 个任务
              </el-tag>
            </div>
            <div class="header-right">
              <el-button 
                type="primary" 
                size="default" 
                @click="goToTaskList"
                :icon="ArrowRight"
              >
                查看全部任务
              </el-button>
            </div>
          </div>
        </template>
        
        <div v-if="project?.tasks && project.tasks.length > 0" class="tasks-list">
          <el-table :data="project.tasks" style="width: 100%" stripe>
            <el-table-column prop="id" label="任务ID" width="180">
              <template #default="{ row }">
                <el-tag type="info" size="default">{{ row.id }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="title" label="任务标题" min-width="160" max-width="180">
              <template #default="{ row }">
                <div class="task-title-wrapper">
                  <span class="task-title-text" :title="row.title || row.name || '-'">
                    {{ row.title || row.name || '-' }}
                  </span>
                </div>
              </template>
            </el-table-column>
            <el-table-column prop="status" label="状态" width="120">
              <template #default="{ row }">
                <el-tag :type="getTaskStatusType(row.status)" size="default">
                  {{ getTaskStatusText(row.status) }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="assignee_name" label="当前责任人" width="150">
              <template #default="{ row }">
                <span v-if="row.assignee_name">{{ row.assignee_name }}</span>
                <span v-else-if="row.assignee">{{ row.assignee }}</span>
                <span v-else class="no-assignee">未分配</span>
              </template>
            </el-table-column>
            <el-table-column prop="created_at" label="创建时间" width="180">
              <template #default="{ row }">
                {{ formatDateTime(row.created_at) }}
              </template>
            </el-table-column>
            <el-table-column prop="updated_at" label="更新时间" width="180">
              <template #default="{ row }">
                {{ formatDateTime(row.updated_at) }}
              </template>
            </el-table-column>
          </el-table>
        </div>
        
        <el-empty v-else description="暂无任务" />
      </el-card>
    </div>

    <div v-else class="error-state">
      <el-result
        icon="warning"
        title="项目不存在"
        sub-title="请检查项目ID是否正确"
      >
        <template #extra>
          <el-button type="primary" @click="goBack">返回项目列表</el-button>
        </template>
      </el-result>
    </div>

    <!-- 编辑项目对话框 -->
    <ProjectForm
      v-model:visible="showEditDialog"
      :editing-project="project"
      :users="users"
      :managers="managers"
      :recent-managers="recentManagers"
      :recent-members="recentMembers"
      :loading-users="loadingUsers"
      :organizations="organizations"
      :loading-organizations="loadingOrganizations"
      @submit="handleSubmitProject"
      @close="handleEditDialogClose"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { ArrowLeft, User, ArrowRight } from '@element-plus/icons-vue';
import type { User as UserType, Project, Organization } from '@/types';
import { getProjectById, updateProject } from '@/api/projects';
import { getUsers } from '@/api/users';
import { getOrganizations } from '@/api/organizations';
import UserAvatar from '@/components/users/UserAvatar.vue';
import ProjectForm from './ProjectForm.vue';

const route = useRoute();
const router = useRouter();

const loading = ref(true);
const project = ref<Project | null>(null);

const goBack = () => {
  router.push('/projects');
};

const goToTaskList = () => {
  if (project.value?.id) {
    router.push({
      path: '/tasks',
      query: {
        project_id: project.value.id
      }
    });
  } else {
    router.push('/tasks');
  }
};

const showEditDialog = ref(false);
const users = ref<any[]>([]);
const managers = ref<any[]>([]);
const recentManagers = ref<any[]>([]);
const recentMembers = ref<any[]>([]);
const loadingUsers = ref(false);
const organizations = ref<Organization[]>([]);
const loadingOrganizations = ref(false);

const editProject = async () => {
  if (!project.value) return;
  
  // 加载用户数据（如果还没有加载）
  if (users.value.length === 0 || managers.value.length === 0) {
    await loadUsers();
  }
  
  // 加载组织数据（如果还没有加载）
  if (organizations.value.length === 0) {
    await loadOrganizations();
  }
  
  showEditDialog.value = true;
};

const handleEditDialogClose = () => {
  showEditDialog.value = false;
};

const handleSubmitProject = async (formData: any, isEdit: boolean) => {
  try {
    if (isEdit && project.value) {
      await updateProjectData(formData);
    }
  } catch (error) {
    console.error('提交项目失败:', error);
  }
};

const updateProjectData = async (formData: any) => {
  try {
    if (!project.value) {
      ElMessage.error('编辑项目信息丢失');
      return;
    }
    // 项目请求数据
    const projectData = {
      name: formData.name,  
      description: formData.description,
      status: formData.status,
      priority: formData.priority,
      start_date: formData.start_date, // 后端期望的字段名
      end_date: formData.end_date, // 后端期望的字段名
      manager_id: formData.ownerId, // 后端期望的字段名
      department_id: formData.departmentId, // 所属部门ID
      budget: formData.budget, // 工时预算（小时）
      tags: formData.tags, // 项目标签
      is_archived: formData.isArchived, // 是否归档
      member_ids: formData.memberIds, // 团队成员ID数组
    };

    console.log('更新项目数据:', projectData);
    const response = await updateProject(String(project.value.id), projectData);
    console.log('更新项目响应:', response);

    ElMessage.success('项目更新成功');
    handleEditDialogClose();
    
    // 重新加载项目详情
    setTimeout(async () => {
      await loadProjectDetail();
    }, 100);
  } catch (error: any) {
    console.error('更新项目失败:', error);
    if (error.response?.status === 400) {
      const errorMessage = error.response?.data?.message || '请检查输入数据';
      ElMessage.error(errorMessage);
    } else if (error.response?.status === 401) {
      ElMessage.error('登录已过期，请重新登录');
    } else if (error.response?.status === 403) {
      ElMessage.error('权限不足');
    } else if (error.response?.status === 404) {
      ElMessage.error('项目不存在');
    } else if (error.response?.status >= 500) {
      ElMessage.error('服务器错误，请稍后再试');
    } else {
      const errorMessage = error.response?.data?.message || error.message || '项目更新失败';
      ElMessage.error(errorMessage);
    }
  }
};

const loadUsers = async () => {
  try {
    loadingUsers.value = true;
    console.log('加载用户数据...');

    const allUsersResponse = await getUsers({ status: 'active' });
    console.log('所有用户响应:', allUsersResponse);

    if (allUsersResponse && allUsersResponse.data) {
      if (Array.isArray(allUsersResponse.data)) {
        users.value = allUsersResponse.data;
      } else {
        console.warn('未识别的用户数据格式:', allUsersResponse.data);
        users.value = [];
      }
    } else {
      console.warn('用户API响应格式异常:', allUsersResponse);
      users.value = [];
    }

    managers.value = users.value.filter(user =>
      (user.role === 'manager' || user.role === 'admin')
    );

    // 简化的最近用户过滤逻辑
    recentManagers.value = managers.value.slice(0, 5);
    recentMembers.value = users.value.slice(0, 10);

    console.log(`用户数据加载完成: ${users.value.length} 个用户, ${managers.value.length} 个项目经理`);
  } catch (error: any) {
    console.error('加载用户数据失败:', error);
    users.value = [];
    managers.value = [];
    recentManagers.value = [];
    recentMembers.value = [];

    if (error.response?.status === 401) {
      ElMessage.warning('登录已过期，请重新登录');
    } else {
      ElMessage.warning('加载人员信息失败，请刷新页面重试');
    }
  } finally {
    loadingUsers.value = false;
  }
};

const loadOrganizations = async () => {
  try {
    loadingOrganizations.value = true;
    console.log('加载组织数据...');

    const organizationsResponse = await getOrganizations({ status: 'active' });
    console.log('组织响应:', organizationsResponse);

    if (organizationsResponse && organizationsResponse.data) {
      if (Array.isArray(organizationsResponse.data)) {
        // 数据转换以确保类型兼容性
        organizations.value = organizationsResponse.data.map(org => ({
          ...org,
          sort: org.sort ?? 0,
          id: String(org.id),
          parentId: org.parent_id ? String(org.parent_id) : undefined,
          managerId: org.manager_id ? String(org.manager_id) : undefined,
          memberCount: org.member_count ?? 0
        }));
      } else {
        console.warn('未识别的组织数据格式:', organizationsResponse.data);
        organizations.value = [];
      }
    } else {
      console.warn('组织API响应格式异常:', organizationsResponse);
      organizations.value = [];
    }

    console.log(`组织数据加载完成: ${organizations.value.length} 个组织`);
  } catch (error: any) {
    console.error('加载组织数据失败:', error);
    organizations.value = [];

    if (error.response?.status === 401) {
      ElMessage.warning('登录已过期，请重新登录');
    } else {
      ElMessage.warning('加载组织信息失败，请刷新页面重试');
    }
  } finally {
    loadingOrganizations.value = false;
  }
};

const getStatusType = (status: string) => {
  const types: Record<string, string> = {
    planning: 'info',
    active: 'warning',
    on_hold: 'warning',
    completed: 'success',
    cancelled: 'danger',
    inactive: 'info'
  };
  return types[status] || 'info';
};

const getStatusText = (status: string) => {
  const texts: Record<string, string> = {
    planning: '计划中',
    active: '进行中',
    on_hold: '已暂停',
    completed: '已完成',
    cancelled: '已取消',
    inactive: '未激活'
  };
  return texts[status] || status;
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

// 获取角色类型
const getRoleType = (role: string) => {
  const types: Record<string, string> = {
    admin: 'danger',
    manager: 'warning',
    member: 'primary',
    user: 'success',
    guest: 'info',
  };
  return types[role] || 'info';
};

// 获取角色文本
const getRoleText = (role: string) => {
  const texts: Record<string, string> = {
    super_admin: '超级管理员',
    admin: '管理员',
    manager: '项目经理',
    member: '普通成员',
    user: '注册用户',
    guest: '访客用户',
  };
  return texts[role] || role;
};

// 获取任务状态类型
const getTaskStatusType = (status: string) => {
  const types: Record<string, string> = {
    todo: 'info',
    in_progress: 'warning',
    testing: 'primary',
    done: 'success',
    cancelled: 'danger',
  };
  return types[status] || 'info';
};

// 获取任务状态文本
const getTaskStatusText = (status: string) => {
  const texts: Record<string, string> = {
    todo: '待办',
    in_progress: '进行中',
    testing: '测试中',
    done: '已完成',
    cancelled: '已取消',
  };
  return texts[status] || status;
};

// 格式化日期时间
const formatDateTime = (dateTime: string | null | undefined) => {
  if (!dateTime || dateTime === 'null' || dateTime === 'undefined') return '-';
  try {
    const date = new Date(dateTime);
    if (isNaN(date.getTime())) {
      return '-';
    }
    return date.toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  } catch (error) {
    console.warn('日期格式化失败:', dateTime, error);
    return '-';
  }
};

// 格式化工时预算
const formatBudget = (budget: number | string | null | undefined) => {
  if (!budget || budget === 'null' || budget === 'undefined') return '0.0';
  try {
    const num = typeof budget === 'string' ? parseFloat(budget) : budget;
    if (isNaN(num)) return '0.0';
    return num.toLocaleString('zh-CN', {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    });
  } catch (error) {
    console.warn('工时预算格式化失败:', budget, error);
    return '0.0';
  }
};

const loadProjectDetail = async () => {
  try {
    loading.value = true;
    const project_id = route.params.id as string;

    console.log('加载项目详情:', project_id);

    // 只需要加载项目详情，接口已返回完整数据
    const projectResponse = await getProjectById(project_id);

    console.log('项目详情响应:', projectResponse);

    // 处理项目数据
    if (projectResponse && projectResponse.data) {
      // 处理时间字段的多种可能格式
      const data = projectResponse.data as any; // 使用类型断言来处理API响应的动态字段
      
      // 提取时间字段的辅助函数
      const getCreatedTime = (data: any) => {
        return data.created_at || data.created_at || data.createTime || data.create_time || '';
      };
      
      const getUpdatedTime = (data: any) => {
        return data.updated_at || data.updated_at || data.updateTime || data.update_time || data.modifiedAt || '';
      };
      
      project.value = {
        ...data,
        // 处理创建时间字段的多种可能名称
        created_at: getCreatedTime(data),
        // 处理更新时间字段的多种可能名称
        updated_at: getUpdatedTime(data)
      };
      console.log('项目数据加载完成:', project.value);
      console.log('创建时间:', project.value?.created_at);
      console.log('更新时间:', project.value?.updated_at);
    } else {
      project.value = null;
      console.warn('项目数据为空');
    }

  } catch (error: any) {
    console.error('加载项目详情失败:', error);
    project.value = null;

    if (error.response?.status === 404) {
      ElMessage.error('项目不存在');
    } else {
      ElMessage.error('加载项目详情失败');
    }
  } finally {
    loading.value = false;
  }
};

onMounted(() => {
  loadProjectDetail();
});
</script>

<style scoped lang="less">
.project-detail {
  padding: 20px;

  .page-header {
    display: flex;
    align-items: center;
    gap: 16px;
    margin-bottom: 20px;

    h2 {
      margin: 0;
    }
  }

  .loading-container {
    padding: 20px;
  }

  .project-content {
    .card-header {
      display: flex;
      justify-content: space-between;
      align-items: center;

      .header-left {
        display: flex;
        align-items: center;
        gap: 12px;
      }

      .header-right {
        display: flex;
        align-items: center;
      }
    }

    .budget-info {
      color: #303133;
      font-weight: 500;
      font-size: 16px;
    }

    .no-budget {
      color: #909399;
      font-style: italic;
    }

    .tags-info {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;

      .tag-item {
        margin: 0;
      }
    }

    .no-tags {
      color: #909399;
      font-style: italic;
    }

    .organization-info {
      color: #303133;
      font-weight: 500;
    }

    .no-organization {
      color: #909399;
      font-style: italic;
    }

    .manager-info {
      display: flex;
      align-items: center;
      gap: 8px;

      .manager-username {
        color: #303133;
        font-weight: 500;
      }
    }

    .no-manager {
      color: #909399;
      font-style: italic;
    }

    .creator-info {
      display: flex;
      align-items: center;
      gap: 8px;

      .creator-username {
        color: #303133;
        font-weight: 500;
      }
    }

    .no-creator {
      color: #909399;
      font-style: italic;
    }

    .members-info {
      .members-list {
        display: flex;
        flex-direction: column;
        gap: 12px;

        .members-container {
          display: flex;
          flex-wrap: wrap;
          gap: 12px;
          align-items: flex-start;
        }

        .member-item {
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 6px 10px;
          background: #f8f9fa;
          border-radius: 6px;
          border: 1px solid #e9ecef;
          transition: all 0.2s ease;
          min-width: 100px;
          max-width: 160px;

          &:hover {
            background: #e9ecef;
            border-color: #dee2e6;
          }

          .member-name {
            font-weight: 500;
            font-size: 13px;
            color: #303133;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
            flex: 1;
          }
        }

        .member-count {
          margin-top: 4px;
          padding: 6px 12px;
          background: #f0f2f5;
          border-radius: 6px;
          font-size: 12px;
          color: #606266;
          text-align: center;
          align-self: flex-start;
        }
      }

      .no-members {
        color: #909399;
        font-style: italic;
      }
    }

    .description-content {
      line-height: 1.6;
      color: #606266;
      white-space: pre-wrap;
      word-break: break-word;
    }

    .tasks-list {
      .no-assignee {
        color: #909399;
        font-style: italic;
      }

      .task-title-wrapper {
        width: 100%;
        max-width: 250px;
        overflow: hidden;
      }

      .task-title-text {
        display: block;
        width: 100%;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        font-weight: 500;
        color: #303133;
        line-height: 1.4;
        cursor: default;

        &:hover {
          color: #409eff;
        }
      }
    }
  }

  .error-state {
    display: flex;
    justify-content: center;
    align-items: center;
    min-height: 400px;
  }
}
</style>