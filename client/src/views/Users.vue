<template>
  <PermissionGuard :requiredPermissions="['user:read']">
    <div class="users-page">
      <!-- 页面头部 -->
      <div class="page-header">
        <div class="header-content">
          <h1 class="ellipse-title">用户管理</h1>
          <p>管理和跟踪系统中的所有用户信息</p>
        </div>
      </div>

      <!-- 人员统计 -->
      <UserStats
        :users="users"
        :status-filter="statusFilter"
        :total="total"
        @filter-change="handleStatsFilter"
      />

      <!-- 筛选器 -->
      <UserFilters
        ref="filtersRef"
        :organizations="organizations"
        :loading="loading"
        @search="handleFiltersChange"
        @reset="handleFiltersReset"
        @create="openCreateDialog"
        @refresh="handleForceRefresh"
      />

      <!-- 人员列表 -->
      <UserList
        :users="users"
        :loading="loading"
        :current-page="currentPage"
        :limit="limit"
        :total="total"
        :search-query="searchQuery"
        :status-filter="statusFilter"
        :role-filter="roleFilter"
        @view="openUserDetail"
        @edit="editUser"
        @toggle-status="toggleUserStatus"
        @delete="deleteUser"
        @size-change="handleSizeChange"
        @current-change="handleCurrentChange"
        @create="openCreateDialog"
        @clear-filters="clearFilters"
      />

      <!-- 用户表单对话框 -->
      <UserForm
        v-model:show-create="showCreateDialog"
        v-model:show-edit="showEditDialog"
        :edit-user="editingUser"
        :organizations="organizations"
        :loading="loading"
        @create="createUser"
        @update="updateUser"
        @close="handleDialogClose"
      />

      <!-- 用户详情对话框 -->
      <UserDetail
        v-model:show="showDetailDialog"
        :user="selectedUser"
      />
    </div>
  </PermissionGuard>
</template>

<script setup lang="ts">
import { ref, onMounted, watch, computed } from 'vue';
import PermissionGuard from '@/components/PermissionGuard.vue';
import UserStats from '@/components/users/UserStats.vue';
import UserFilters from '@/components/users/UserFilters.vue';
import UserList from '@/components/users/UserList.vue';
import UserForm from '@/components/users/UserForm.vue';
import UserDetail from '@/components/users/UserDetail.vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { userErrorHandler } from '@/utils/errorHandler';
// import {
//   Plus,
//   Refresh,
//   User,
//   Check,
//   CircleCheck,
//   UserFilled,
//   Warning,
// } from '@element-plus/icons-vue';
import type { User as UserType, UserForm as UserFormType } from '@/types';
// import type { Organization } from '@/types/organization';

// 简化的组织类型，用于筛选功能
interface SimpleOrganization {
  id: string | number;
  name: string;
}
import {
  getUsersPagination,
  createUser as createUserAPI,
  updateUser as updateUserAPI,
  deleteUser as deleteUserAPI,
  updateUserStatus as toggleUserStatusAPI,
  type UserFilter
} from '@/api/users';
import type { PaginationQuery } from '@/types/common';
import { getOrganizations as getDepartments } from '@/api/organizations';
import {
    parsePaginationResponse,
    handlePaginationError,
    standardizePaginationParams
  } from '@/utils/pagination';
import { loadPositionsFromAPI } from '@/utils/positionUtils';

const showCreateDialog = ref(false);
const showEditDialog = ref(false);
const showDetailDialog = ref(false);
const selectedUser = ref<UserType | null>(null);
const editingUser = ref<UserType | null>(null);
const searchQuery = ref('');
const roleFilter = ref('');
const statusFilter = ref('all');
const organizationFilter = ref('');
const positionFilter = ref('');
const currentPage = ref(1);
const limit = ref(10);
const total = ref(0);
const users = ref<UserType[]>([]);
const loading = ref(false);
const organizations = ref<SimpleOrganization[]>([]);
const filtersRef = ref();

// 统计数据计算
const activeUsersCount = computed(() => {
  return users.value.filter(user => user.is_active).length;
});

const inactiveUsersCount = computed(() => {
  return users.value.filter(user => !user.is_active).length;
});

const adminUsersCount = computed(() => {
  return users.value.filter(user => user.role === 'admin' || user.role === 'super_admin').length;
});

// 处理统计卡片筛选
const handleStatsFilter = (filter: string) => {
  statusFilter.value = filter;
  currentPage.value = 1;
  refreshUsers('stats-filter');
};

// 打开创建对话框
const openCreateDialog = () => {
  showCreateDialog.value = true;
};

// 强制刷新
const handleForceRefresh = () => {
  refreshUsers('force-refresh', true);
};

// 清除筛选
const clearFilters = () => {
  if (filtersRef.value?.resetFilters) {
    filtersRef.value.resetFilters();
  }
  handleFiltersReset();
};

// 处理对话框关闭
const handleDialogClose = () => {
  showCreateDialog.value = false;
  showEditDialog.value = false;
  editingUser.value = null;
};

const handleSizeChange = (size: number) => {
  limit.value = size;
  // watch监听器会自动调用refreshUsers
};

const handleCurrentChange = (page: number) => {
  currentPage.value = page;
  // watch监听器会自动调用refreshUsers
};

const openUserDetail = (user: UserType) => {
  selectedUser.value = user;
  showDetailDialog.value = true;
};

const editUser = (user: UserType) => {
  editingUser.value = user;
  showEditDialog.value = true;
};

const updateUser = async (id: string, form: Partial<UserFormType>) => {
  try {
    loading.value = true;
    await updateUserAPI(id, form);
    ElMessage.success('用户信息更新成功');
    showEditDialog.value = false;
    editingUser.value = null;
    await refreshUsers('update');
  } catch (error: any) {
    console.error('更新用户失败:', error);
    ElMessage.error(userErrorHandler.update.getErrorMessage(error));
  } finally {
    loading.value = false;
  }
};

const toggleUserStatus = async (user: UserType) => {
  try {
    const action = user.is_active ? '禁用' : '启用';
    const newStatus = user.is_active ? 'inactive' : 'active';

    await ElMessageBox.confirm(
      `确定要${action}用户"${user.name || user.username}"吗？`,
      `确认${action}`,
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning',
      }
    );

    loading.value = true;

    // 调用统一的状态切换接口
    await toggleUserStatusAPI(user.id, newStatus);

    ElMessage.success(`用户${action}成功`);
    await refreshUsers('status');
  } catch (error: any) {
    if (error !== 'cancel') {
      console.error('切换用户状态失败:', error);
      ElMessage.error(userErrorHandler.toggleStatus.getErrorMessage(error));
    }
  } finally {
    loading.value = false;
  }
};

const deleteUser = async (user: UserType) => {
  try {
    await ElMessageBox.confirm(
      `确定要删除用户"${user.name || user.username}"吗？此操作不可恢复！`,
      '确认删除',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning',
      }
    );

    loading.value = true;
    await deleteUserAPI(user.id);
    ElMessage.success('用户删除成功');
    await refreshUsers();
  } catch (error: any) {
    if (error !== 'cancel') {
      console.error('删除用户失败:', error);
      ElMessage.error(userErrorHandler.delete.getErrorMessage(error));
    }
  } finally {
    loading.value = false;
  }
};

const createUser = async (form: UserFormType) => {
  try {
    loading.value = true;
    
    // 确保password字段存在
    if (!form.password) {
      ElMessage.error('密码不能为空');
      return;
    }
    
    // 构造CreateUserRequest对象
    const createRequest = {
      username: form.username,
      email: form.email,
      name: form.name,
      password: form.password,
      role: form.role,
      phone: form.phone,
      department_name: form.department,
      position: form.position,
      department_id: form.department_id
    };
    
    await createUserAPI(createRequest);
    ElMessage.success('用户创建成功');
    showCreateDialog.value = false;
    await refreshUsers('create');
  } catch (error: any) {
    console.error('创建用户失败:', error);
    ElMessage.error(userErrorHandler.create.getErrorMessage(error));
  } finally {
    loading.value = false;
  }
};

// 实际的API请求函数
const executeUserRequest = async (params: any) => {
  console.log(`[executeUserRequest] 开始执行，参数:`, params);
  console.log(`[executeUserRequest] 组织筛选参数:`, params.department);
  console.log(`[executeUserRequest] 调用 getUsers 前参数:`, params);
  loading.value = true;
  try {
    const response = await getUsersPagination(params);
    console.log(`[executeUserRequest] API响应:`, response);
    console.log(`[executeUserRequest] API响应类型:`, typeof response);
    console.log(`[executeUserRequest] API响应结构:`, Object.keys(response));
    
    // 处理后端响应数据
    // 后端返回格式: { code: "200", message: "...", data: { records: [], total: number, ... } }
    if (response && typeof response === 'object') {
      console.log(`[executeUserRequest] 响应数据结构检查:`, {
        hasCode: 'code' in response,
        hasData: 'data' in response,
        hasRecords: response.data && 'records' in response.data,
        hasTotal: response.data && 'total' in response.data
      });

      // 检查是否是标准的后端响应格式
      if ('code' in response && 'data' in response && response.data) {
        const responseData = response.data as any;
        
        // 检查data中是否有records字段（分页数据）
        if ('records' in responseData && Array.isArray(responseData.records)) {
          console.log(`[executeUserRequest] 发现分页数据，records长度:`, responseData.records.length);
          console.log(`[executeUserRequest] 分页信息:`, {
            total: responseData.total,
            page: responseData.page,
            size: responseData.size,
            totalPages: responseData.totalPages
          });
          
          users.value = responseData.records as UserType[];
          total.value = responseData.total || responseData.records.length;
          
          // 更新当前页码和页面大小
          const responsePage = responseData.page || responseData.current || currentPage.value;
          const responseSize = responseData.size || responseData.limit || limit.value;
          
          if (responsePage !== currentPage.value) {
            console.log(`[executeUserRequest] 页码更新: ${currentPage.value} -> ${responsePage}`);
            currentPage.value = responsePage;
          }
          
          if (responseSize !== limit.value) {
            console.log(`[executeUserRequest] 页面大小更新: ${limit.value} -> ${responseSize}`);
            limit.value = responseSize;
          }
        } else if (Array.isArray(responseData)) {
          // data直接是数组
          console.log(`[executeUserRequest] data是数组，长度:`, responseData.length);
          users.value = responseData as UserType[];
          total.value = responseData.length;
        } else {
          console.warn(`[executeUserRequest] 未知的data格式:`, responseData);
          users.value = [];
          total.value = 0;
        }
      } else if ('records' in response && Array.isArray(response.records)) {
        // 直接是分页数据格式（HTTP拦截器已处理）
        console.log(`[executeUserRequest] 直接分页格式，records长度:`, response.records.length);
        console.log(`[executeUserRequest] 直接分页信息:`, {
          total: (response as any).total,
          page: (response as any).page,
          size: (response as any).size,
          totalPages: (response as any).totalPages
        });
        
        users.value = response.records as UserType[];
        total.value = (response as any).total || response.records.length;
        
        const responsePage = (response as any).page || currentPage.value;
        const responseSize = (response as any).size || (response as any).limit || limit.value;
        
        if (responsePage !== currentPage.value) {
          console.log(`[executeUserRequest] 页码更新: ${currentPage.value} -> ${responsePage}`);
          currentPage.value = responsePage;
        }
        
        if (responseSize !== limit.value) {
          console.log(`[executeUserRequest] 页面大小更新: ${limit.value} -> ${responseSize}`);
          limit.value = responseSize;
        }
      } else if (Array.isArray(response)) {
        // 直接是数组
        console.log(`[executeUserRequest] 直接数组格式，长度:`, response.length);
        users.value = response as UserType[];
        total.value = response.length;
      } else {
        console.warn(`[executeUserRequest] 无法识别的响应格式:`, response);
        users.value = [];
        total.value = 0;
      }
    } else {
      console.error(`[executeUserRequest] 响应格式不正确:`, response);
      users.value = [];
      total.value = 0;
    }

    console.log(`[executeUserRequest] 最终状态: users=${users.value.length}, total=${total.value}, page=${currentPage.value}`);
    
    return {
      data: users.value,
      total: total.value,
      page: currentPage.value,
      limit: limit.value,
      hasMore: currentPage.value * limit.value < total.value
    };
  } catch (error: any) {
    console.error(`[executeUserRequest] 请求失败:`, error);
    // 使用用户错误处理器处理错误
    ElMessage.error(userErrorHandler.list.getErrorMessage(error));

    // 错误时重置数据
    users.value = [];
    total.value = 0;
    throw error;
  } finally {
    loading.value = false;
  }
};

// 刷新用户列表的统一入口
const refreshUsers = async (source = 'unknown', force = false) => {
  // 构建符合 PaginationQuery & UserFilter 格式的参数
  const params: PaginationQuery & UserFilter = {
    // PaginationQuery 参数
    page: currentPage.value,
    limit: limit.value, // 使用 limit 匹配 PaginationQuery 接口
    // UserFilter 参数
    keyword: searchQuery.value?.trim() || undefined,  // 搜索关键词
    role: roleFilter.value as UserFilter['role'] || undefined,
    status: statusFilter.value as UserFilter['status'] || undefined,
    department_name: organizationFilter.value || undefined,
    position: positionFilter.value || undefined
  };

  try {
    const result = await executeUserRequest(params);
    
    if (result) {
      const totalPages = Math.ceil(total.value / limit.value) || 1;
    } else {
      console.warn(`[${source}] 请求被忽略或返回空结果`);
    }
  } catch (error: any) {
    console.error(`[${source}] 加载用户失败:`, error);
  }
};

// 处理筛选条件变化
const handleFiltersChange = (filters: {
  searchQuery: string;
  roleFilter: string;
  statusFilter: string;
  organizationFilter: string;
  positionFilter: string;
}) => {
  searchQuery.value = filters.searchQuery;
  roleFilter.value = filters.roleFilter;
  statusFilter.value = filters.statusFilter;
  organizationFilter.value = filters.organizationFilter;
  positionFilter.value = filters.positionFilter;
  currentPage.value = 1; // 重置到第一页
  refreshUsers('search');
};

// 处理筛选重置
const handleFiltersReset = () => {
  searchQuery.value = '';
  roleFilter.value = '';
  statusFilter.value = '';
  organizationFilter.value = '';
  positionFilter.value = '';
  currentPage.value = 1;
  refreshUsers('search');
};

// 加载组织列表
const loadOrganizations = async () => {
  try {
    const response = await getDepartments();
    console.log('[loadOrganizations] API响应:', response);
    
    // 确保organizations始终是一个有效的数组
    if (response && response.data && Array.isArray(response.data)) {
      organizations.value = response.data.map(org => ({
        id: org.id,
        name: org.name
      }));
      console.log('[loadOrganizations] 成功加载组织:', organizations.value.length);
    } else {
      console.warn('[loadOrganizations] 响应数据格式不正确:', response);
      organizations.value = [];
    }
  } catch (error: any) {
    console.error('加载组织列表失败:', error);
    organizations.value = [];
    // 组织列表加载失败不影响主要功能，只记录错误
  }
};

// 监听分页变化
watch([currentPage, limit], () => {
  refreshUsers('pagination');
});

onMounted(async () => {
  // 确保初始化时organizations是空数组而不是undefined
  if (!organizations.value) {
    organizations.value = [];
  }
  
  await refreshUsers('mount');
  await loadOrganizations();
  // 加载职位数据
  await loadPositionsFromAPI();
});
</script>

<style scoped lang="less">
@import '@/styles/users/users.less';
</style>
