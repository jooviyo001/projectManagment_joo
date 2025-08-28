<template>
  <PermissionGuard :requiredPermissions="['project:read']">
    <div class="projects-page">
    <!-- 页面头部 -->
    <div class="page-header">
      <div class="header-content">
        <h1 class="ellipse-title">项目管理</h1>
        <p>管理和跟踪您的项目进度</p>
      </div>
    </div>

    <!-- 项目统计 -->
    <ProjectStats
      :projects="allProjects"
      :status-filter="statusFilter"
      @filter-change="handleStatsFilter"
    />

    <!-- 筛选器 -->
    <ProjectFilters
      ref="filtersRef"
      :projects="allProjects"
      :loading="loading"
      @search="handleSearch"
      @filter="handleFilter"
      @quick-filter="handleQuickFilter"
      @create="openCreateDialog"
      @refresh="handleForceRefresh"
    />

    <!-- 项目列表 -->
    <ProjectList
      :projects="filteredProjects"
      :user-map="userMap"
      :loading="loading"
      :current-page="currentPage"
      :limit="limit"
      :total="total"
      :search-query="searchQuery"
      :status-filter="statusFilter"
      :priority-filter="priorityFilter"
      @project-click="openProjectDetail"
      @project-edit="editProject"
      @project-delete="handleDeleteProject"
      @project-status-change="handleChangeProjectStatus"
      @size-change="handleSizeChange"
      @current-change="handleCurrentChange"
      @create="openCreateDialog"
      @clear-filters="clearFilters"
    />

    <!-- 项目表单对话框 -->
    <ProjectForm
      v-model:visible="showCreateDialog"
      :editing-project="editingProject"
      :users="users"
      :managers="managers"
      :recent-managers="recentManagers"
      :recent-members="recentMembers"
      :loading-users="loadingUsers"
      :organizations="organizations"
      :loading-organizations="loadingOrganizations"
      @submit="handleSubmitProject"
      @close="handleDialogClose"
    />
</div>
  </PermissionGuard>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, nextTick } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { useRouter, useRoute } from 'vue-router';
import PermissionGuard from '@/components/PermissionGuard.vue';
import type { Project, User as UserType, ProjectForm as ProjectFormType, ProjectStatus, Priority, Organization } from '@/types';
import ProjectStats from '@/components/projects/ProjectStats.vue';
import ProjectFilters from '@/components/projects/ProjectFilters.vue';
import ProjectList  from '@/components/projects/ProjectList.vue';
import ProjectForm from '@/components/projects/ProjectForm.vue';
import {
  getProjects,
  getProjectsPagination,
  updateProject,
  deleteProject,
  updateProjectStatus,
  createProject as createProjectAPI
} from '@/api/projects';
import { getUsers } from '@/api/users';
import { getOrganizations } from '@/api/organizations';
import { projectErrorHandler } from '@/utils/errorHandler';
import {
  // getRecentManagers,
  // getRecentMembers,
  addRecentManager,
  addRecentMembers,
  filterRecentUsers
} from '@/utils/recentUsers';
import {
  filterProjectManagers,
  canCreateProject,
  canEditProject,
  canDeleteProject,
} from '@/utils/permissionUtils';

// 响应式数据
const showCreateDialog = ref(false);
const searchQuery = ref('');
const statusFilter = ref<ProjectStatus | ''>('');
const priorityFilter = ref<Priority | ''>('');
const currentPage = ref(1);
const limit = ref(10);
const total = ref(0);
const loading = ref(false);
const loadingUsers = ref(false);
const loadingOrganizations = ref(false);
const allProjects = ref<Project[]>([]);
const users = ref<UserType[]>([]);
const managers = ref<UserType[]>([]);
const recentManagers = ref<UserType[]>([]);
const recentMembers = ref<UserType[]>([]);
const organizations = ref<Organization[]>([]);
const editingProject = ref<Project | null>(null);
const filtersRef = ref();

const router = useRouter();
const route = useRoute();

// 计算属性
const filteredProjects = computed(() => {
  let filtered = allProjects.value;

  if (searchQuery.value) {
    filtered = filtered.filter(project =>
      project.name.toLowerCase().includes(searchQuery.value.toLowerCase())
    );
  }

  if (statusFilter.value) {
    filtered = filtered.filter(project => project.status === statusFilter.value);
  }

  if (priorityFilter.value) {
    filtered = filtered.filter(project => project.priority === priorityFilter.value);
  }

  return filtered;
});

const userMap = computed(() => {
  return users.value.reduce((map, user) => {
    map[user.id] = user;
    return map;
  }, {} as Record<string, UserType>);
});

// 事件处理函数
const handleStatsFilter = (status: ProjectStatus | '') => {
  statusFilter.value = status;
  filtersRef.value?.setStatusFilter(status);
  currentPage.value = 1;
  refreshProjects();
};

const handleSearch = (query: string) => {
  searchQuery.value = query;
  currentPage.value = 1;
  refreshProjects();
};

const handleFilter = (filters: { status: ProjectStatus | ''; priority: Priority | '' }) => {
  statusFilter.value = filters.status;
  priorityFilter.value = filters.priority;
  currentPage.value = 1;
  refreshProjects();
};

const handleQuickFilter = (status: ProjectStatus | '') => {
  statusFilter.value = status;
  currentPage.value = 1;
  refreshProjects();
};

const clearFilters = () => {
  searchQuery.value = '';
  statusFilter.value = '';
  priorityFilter.value = '';
  filtersRef.value?.resetFilters();
  currentPage.value = 1;
  refreshProjects();
};

const handleForceRefresh = async () => {
  try {
    await refreshProjects();
    ElMessage.success('项目列表已刷新');
  } catch (error) {
    console.error('刷新项目列表失败:', error);
    ElMessage.error(projectErrorHandler.list.getErrorMessage(error));
  }
};

const handleSizeChange = (size: number) => {
  limit.value = size;
  refreshProjects();
};

const handleCurrentChange = (page: number) => {
  currentPage.value = page;
  refreshProjects();
};

const openProjectDetail = (project: Project) => {
  router.push({ name: 'ProjectDetail', params: { id: project.id } });
};

const openCreateDialog = async () => {
  if (users.value.length === 0 || managers.value.length === 0) {
    await loadUsers();
  }
  if (organizations.value.length === 0) {
    await loadOrganizations();
  }
  showCreateDialog.value = true;
};

const editProject = async (project: Project) => {
  if (users.value.length === 0 || managers.value.length === 0) {
    await loadUsers();
  }
  if (organizations.value.length === 0) {
    await loadOrganizations();
  }
  editingProject.value = project;
  showCreateDialog.value = true;
};

const handleDialogClose = () => {
  showCreateDialog.value = false;
  editingProject.value = null;
};

const handleSubmitProject = async (formData: ProjectFormType, isEdit: boolean) => {
  try {
    if (isEdit && editingProject.value) {
      await updateProjectData(formData);
    } else {
      await createProjectData(formData);
    }
  } catch (error) {
    console.error('提交项目失败:', error);
  }
};

const createProjectData = async (formData: ProjectFormType) => {
  try {
    const projectData = {
      name: formData.name,
      description: formData.description,
      priority: formData.priority,
      start_date: formData.start_date, // 后端期望的字段名
      end_date: formData.end_date, // 后端期望的字段名
      manager_id: formData.ownerId, // 后端期望的字段名
      department_id: formData.departmentId, // 后端期望的字段名
      budget: formData.budget, // 工时预算（小时）
      tags: formData.tags, // 项目标签
      is_archived: formData.isArchived || false, // 后端期望的字段名
      member_ids: formData.memberIds, // 团队成员ID数组
    };

    console.log('创建项目数据:', projectData);
    const response = await createProjectAPI(projectData);
    console.log('创建项目响应:', response);

    ElMessage.success('项目创建成功');
    recordRecentUsers(formData);
    handleDialogClose();
    refreshProjects();
  } catch (error: any) {
    console.error('创建项目失败:', error);
    ElMessage.error(projectErrorHandler.createProject(error));
  }
};

const updateProjectData = async (formData: ProjectFormType) => {
  try {
    if (!editingProject.value) {
      ElMessage.error('编辑项目信息丢失');
      return;
    }

    const projectData = {
      name: formData.name,
      description: formData.description,
      status: formData.status,
      priority: formData.priority,
      start_date: formData.start_date, // 后端期望的字段名
      end_date: formData.end_date, // 后端期望的字段名
      manager_id: formData.ownerId, // 后端期望的字段名
      department_id: formData.departmentId, // 后端期望的字段名
      budget: formData.budget, // 工时预算（小时）
      tags: formData.tags, // 项目标签
      is_archived: formData.isArchived, // 后端期望的字段名
      member_ids: formData.memberIds, // 团队成员ID数组
    };

    console.log('更新项目数据:', projectData);
    const response = await updateProject(String(editingProject.value.id), projectData);
    console.log('更新项目响应:', response);

    ElMessage.success('项目更新成功');
    recordRecentUsers(formData);
    handleDialogClose();
    
    setTimeout(async () => {
      await refreshProjects();
    }, 100);
  } catch (error: any) {
    console.error('更新项目失败:', error);
    ElMessage.error(projectErrorHandler.updateProject(error));
  }
};

const handleChangeProjectStatus = async (project: Project, newStatus: string) => {
  try {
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

    const currentStatusText = getStatusText(project.status);
    const newStatusText = getStatusText(newStatus);

    await ElMessageBox.confirm(
      `确定要将项目"${project.name}"的状态从"${currentStatusText}"更改为"${newStatusText}"吗？`,
      '更改项目状态',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning',
      }
    );

    console.log('更改项目状态:', project.id, '从', project.status, '到', newStatus);
    await updateProjectStatus(String(project.id), newStatus as ProjectStatus);
    ElMessage.success(`项目状态已更改为"${newStatusText}"`);
    refreshProjects();
  } catch (error: any) {
    if (error === 'cancel') {
      return;
    }
    console.error('更改项目状态失败:', error);
    ElMessage.error(projectErrorHandler.updateProject(error));
  }
};

const handleDeleteProject = async (project: Project) => {
  try {
    await ElMessageBox.confirm(
      `确定要删除项目"${project.name}"吗？此操作不可恢复。`,
      '删除项目',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning',
      }
    );

    console.log('删除项目:', project.id);
    await deleteProject(String(project.id));
    ElMessage.success('项目删除成功');
    refreshProjects();
  } catch (error: any) {
    if (error === 'cancel') {
      return;
    }
    console.error('删除项目失败:', error);
    ElMessage.error(projectErrorHandler.deleteProject(error));
  }
};

const recordRecentUsers = (formData: ProjectFormType) => {
  try {
    if (formData.ownerId) {
      const ownerId = Number(formData.ownerId);
      if (!isNaN(ownerId)) {
        addRecentManager(ownerId);
      }
    }

    if (formData.memberIds && formData.memberIds.length > 0) {
      const memberIds = formData.memberIds.map(id => Number(id)).filter(id => !isNaN(id));
      if (memberIds.length > 0) {
        addRecentMembers(memberIds);
      }
    }

    const { recentManagers: filteredManagers, recentMembers: filteredMembers } = filterRecentUsers(users.value);
    recentManagers.value = filteredManagers;
    recentMembers.value = filteredMembers;
  } catch (error) {
    console.error('记录最近使用用户失败:', error);
  }
};



const refreshProjects = async () => {
  try {
    loading.value = true;

    const params = {
      page: currentPage.value,
      limit: limit.value,
      search: searchQuery.value?.trim(),
      status: statusFilter.value || undefined,
      priority: priorityFilter.value || undefined,
    };

    Object.keys(params).forEach(key => {
      if (params[key] === undefined || params[key] === null || params[key] === '') {
        delete params[key];
      }
    });

    console.log('发送项目查询请求，参数:', params);
    const response = await getProjectsPagination(params);
    console.log('项目列表API响应:', response);

    // 修复数据结构解析问题
    let rawProjects: any[] = [];
    
    if (response && response.records) {
      // API返回格式: { records: [...], total: number, page: number, size: number }
      rawProjects = response.records;
      total.value = response.total || response.records.length;
    } else if (response && (response as any).data && (response as any).data.records) {
      // 备用格式: { data: { records: [...], total: number, page: number, size: number } }
      rawProjects = (response as any).data.records;
      total.value = (response as any).data.total || (response as any).data.records.length;
    } else if (response && Array.isArray((response as any).data)) {
      // 备用格式: { data: [...] }
      rawProjects = (response as any).data;
      total.value = (response as any).data.length;
    } else if (Array.isArray(response)) {
      // 直接数组格式: [...] 
      rawProjects = response;
      total.value = response.length;
    } else {
      console.warn('未识别的项目数据格式:', response);
      allProjects.value = [];
      total.value = 0;
      return;
    }

    if (rawProjects && rawProjects.length > 0) {

        allProjects.value = rawProjects.map(rawProject => {
          // 计算项目进度
          const calculateProgress = (tasks: any[]) => {
            if (!tasks || tasks.length === 0) return 0;
            const completedTasks = tasks.filter(task => task.status === 'done').length;
            return Math.round((completedTasks / tasks.length) * 100);
          };

          const convertedProject: Project = {
            id: String(rawProject.id), // 确保ID始终为字符串，避免大数精度问题
            name: rawProject.name,
            description: rawProject.description,
            status: rawProject.status,
            priority: rawProject.priority,
            progress: rawProject.progress || calculateProgress(rawProject.tasks || []),
            start_date: rawProject.start_date || rawProject.start_date || '',
            end_date: rawProject.end_date || rawProject.end_date || '',
            ownerId: rawProject.creator_id ? String(rawProject.creator_id) : (rawProject.owner_id ? String(rawProject.owner_id) : (rawProject.ownerId ? String(rawProject.ownerId) : '')),
            ownerName: rawProject.creator_name || rawProject.owner_name || rawProject.ownerName || (rawProject.creator ? rawProject.creator.name : ''),
            memberCount: rawProject.members ? rawProject.members.length : (rawProject.member_count || rawProject.memberCount || 0),
            manager: undefined,
            members: rawProject.members ? rawProject.members.map((member: any) => ({
              ...member,
              name: member.name || member.userName || member.username || '', // 确保name字段存在
            })) : [],
            created_at: rawProject.created_at || rawProject.created_at || '', // 必需字段
            updated_at: rawProject.updated_at || rawProject.updated_at || '', // 必需字段
            departmentId: rawProject.department_id || rawProject.departmentId || '',
            departmentName: rawProject.department_name || rawProject.department || rawProject.departmentName || '',
            budget: rawProject.budget || 0,
            tags: rawProject.tags || [],
            isArchived: rawProject.is_archived || rawProject.isArchived || false, // 归档状态
            taskCount: rawProject.tasks ? rawProject.tasks.length : (rawProject.taskCount || 0),
            completedTaskCount: rawProject.tasks ? rawProject.tasks.filter((task: any) => task.status === 'done').length : (rawProject.completedTaskCount || 0)
          };

        // 处理项目经理信息
        if (rawProject.manager && typeof rawProject.manager === 'object') {
          // 优先使用完整的manager对象
          convertedProject.manager = {
            ...rawProject.manager,
            name: rawProject.manager.name || rawProject.manager.username || '', // 确保name字段存在
          };
        } else if (rawProject.manager_id && rawProject.manager_name) {
          // 使用API返回的manager_id和manager_name字段
          convertedProject.manager = {
            id: String(rawProject.manager_id),
            name: rawProject.manager_name,
            username: rawProject.manager_name,
            email: '', // 默认值
            role: 'manager', // 默认角色
            avatar: '', // 默认头像
            status: 'active', // 默认状态
            is_active: true, // 必需属性
            is_verified: true, // 必需属性
            created_at: '',
            updated_at: ''
          };
        } else if (rawProject.creator && typeof rawProject.creator === 'object') {
          // 如果没有专门的manager信息，使用creator作为manager
          convertedProject.manager = {
            ...rawProject.creator,
            name: rawProject.creator.name || rawProject.creator.username || '', // 确保name字段存在
          };
        }
        // 注意：移除了使用ownerId查找userMap的逻辑，避免所有项目显示同一个经理

          return convertedProject;
        });
        
        console.log('处理后的项目数据:', allProjects.value);
      } else {
        console.warn('没有项目数据');
        allProjects.value = [];
        total.value = 0;
      }
  } catch (error: any) {
    console.error('加载项目失败:', error);
    ElMessage.error(projectErrorHandler.list.getErrorMessage(error));
    allProjects.value = [];
    total.value = 0;
  } finally {
    loading.value = false;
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
      (user.role === 'manager' || user.role === 'admin' || user.role === 'super_admin')
    );

    await nextTick();

    const { recentManagers: filteredManagers, recentMembers: filteredMembers } = filterRecentUsers(users.value);
    recentManagers.value = filteredManagers;
    recentMembers.value = filteredMembers;

    console.log(`用户数据加载完成: ${users.value.length} 个用户, ${managers.value.length} 个项目经理`);
  } catch (error: any) {
    console.error('加载用户数据失败:', error);
    users.value = [];
    managers.value = [];
    recentManagers.value = [];
    recentMembers.value = [];
    ElMessage.error(projectErrorHandler.loadUsers.getErrorMessage(error));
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
        // 处理API返回的组织数据，确保类型兼容性
        organizations.value = organizationsResponse.data.map(org => ({
          ...org,
          sort: org.sort || 0, // 确保sort字段存在
          id: String(org.id), // 确保ID为字符串
          parentId: org.parent_id ? String(org.parent_id) : undefined,
          managerId: org.manager_id ? String(org.manager_id) : undefined,
          memberCount: org.member_count,
          created_at: org.created_at,
          updated_at: org.updated_at
        }));
      } else {
        console.warn('未识别的组织数据格式:', organizationsResponse.data);
        organizations.value = [];
      }
    } else {
      console.warn('组织API响应格式异常:', organizationsResponse);
      organizations.value = [];
    }
  } catch (error: any) {
    console.error('加载组织失败:', error);
    ElMessage.error(projectErrorHandler.loadOrganizations.getErrorMessage(error));
    organizations.value = [];
  } finally {
    loadingOrganizations.value = false;
  }
};

onMounted(async () => {
  await Promise.all([
    refreshProjects(),
    loadUsers()
  ]);

  // 检查是否有编辑查询参数
  const editProjectId = route.query.edit as string;
  if (editProjectId) {
    // 等待项目数据加载完成后，查找要编辑的项目
    await nextTick();
    const projectToEdit = allProjects.value.find(p => p.id === editProjectId);
    if (projectToEdit) {
      await editProject(projectToEdit);
    } else {
      ElMessage.warning('未找到要编辑的项目');
    }
    // 清除查询参数，避免重复触发
    router.replace({ name: 'Projects' });
  }
});
</script>

<style scoped lang="less">
@import '@/styles/projects/Projects.less';
</style>



