<template>
  <PermissionGuard :requiredPermissions="['organization:read']">
    <div class="organization-page">
    <!-- 页面头部 -->
    <div class="page-header">
      <div class="header-content">
        <h1 class="ellipse-title">组织管理</h1>
        <p>高效管理您的组织架构和人员信息</p>
      </div>
    </div>

    <!-- 组织统计 -->
    <div class="organization-stats">
      <div class="stats-item" @click="handleStatsFilter('')">
        <div class="stats-number">{{ totalOrganizations }}</div>
        <div class="stats-label">
          <el-icon><OfficeBuilding /></el-icon>
          全部组织
        </div>
      </div>
      <div class="stats-item" @click="handleStatsFilter('active')">
        <div class="stats-number">{{ activeOrganizations }}</div>
        <div class="stats-label">
          <el-icon><Check /></el-icon>
          活跃组织
        </div>
      </div>
      <div class="stats-item" @click="handleStatsFilter('users')">
        <div class="stats-number">{{ totalUsers }}</div>
        <div class="stats-label">
          <el-icon><UserIcon /></el-icon>
          总人数
        </div>
      </div>
      <div class="stats-item" @click="handleStatsFilter('departments')">
        <div class="stats-number">{{ totalDepartments }}</div>
        <div class="stats-label">
          <el-icon><Grid /></el-icon>
          部门数
        </div>
      </div>
    </div>

    <!-- 搜索和筛选区域 -->
    <div class="search-bar">
      <OrganizationSearch
        :organizations="organizations"
        :managers="projectManagers"
        @search="handleSearch"
        @reset="handleSearchReset"
      />
    </div>

    <!-- 主要内容区域 -->
    <div class="organization-section">
      <div class="section-header">
        <h2 class="section-title">
          <el-icon><OfficeBuilding /></el-icon>
          组织架构
          <span class="organization-count">({{ filteredOrganizations.length }})</span>
        </h2>
        <div class="section-actions">
          <div class="view-toggle">
            <el-button-group>
              <el-button 
                :type="viewMode === 'tree' ? 'primary' : 'default'"
                @click="viewMode = 'tree'"
                size="default"
              >
                <el-icon><Grid /></el-icon>
                树形
              </el-button>
              <el-button 
                :type="viewMode === 'list' ? 'primary' : 'default'"
                @click="viewMode = 'list'"
                size="default"
              >
                <el-icon><List /></el-icon>
                列表
              </el-button>
            </el-button-group>
          </div>
        </div>
      </div>
      
      <div class="organization-content">
        <!-- 树形视图 -->
        <div v-if="viewMode === 'tree'" class="organization-tree-view">
          <div class="tree-container">
            <OrganizationTree
              :tree-data="organizationTreeData"
              @edit="editOrganization"
              @add-child="editOrganization"
              @delete="deleteOrganization"
            />
          </div>
        </div>
        
        <!-- 列表视图 -->
        <div v-else class="organization-list-view">
          <OrganizationList
            :organizations="filteredOrganizations"
            :loading="loading"
            :selected-node="selectedTreeNode"
            @add="openCreateDialog"
            @edit="editOrganization"
            @delete="deleteOrganization"
            @refresh="refreshData"
            @view-detail="viewOrganizationDetail"
            @batch-action="handleBatchAction"
          />
        </div>
      </div>
    </div>

    <!-- 新增/编辑组织对话框 -->
    <OrganizationForm
        v-model:visible="showCreateDialog"
        :editing-organization="editingOrganization"
        :organizations="organizations"
        :managers="projectManagers"
        :readonly="isReadonly"
        @success="refreshData"
      />

    <!-- 组织详情对话框 -->
    <OrganizationDetail
      v-model:show="showDetailDialog"
      :organization="viewingOrganization"
      :organizations="organizations"
      @edit="handleDetailDialogEdit"
    />
</div>
  </PermissionGuard>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import PermissionGuard from '@/components/PermissionGuard.vue';
import OrganizationSearch from '@/components/organizations/OrganizationSearch.vue';
import OrganizationTree from '@/components/organizations/OrganizationTree.vue';
import OrganizationList from '@/components/organizations/OrganizationList.vue';
import OrganizationForm from '@/components/organizations/OrganizationForm.vue';
import OrganizationDetail from '@/components/organizations/OrganizationDetail.vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { organizationErrorHandler } from '@/utils/errorHandler';
import {
  OfficeBuilding,
  Check,
  User as UserIcon,
  Grid,
  List
} from '@element-plus/icons-vue';
import type { Organization, OrganizationForm as OrganizationFormType } from '@/types';
import type { User } from '@/api/users';
import {
  getOrganizations,
  createOrganization as createOrganizationApi,
  updateOrganization as updateOrganizationApi,
  deleteOrganization as deleteOrganizationApi,
  batchDeleteOrganizations,
  batchUpdateOrganizationStatus
} from '@/api/organizations';
import {
  getUsers
} from '@/api/users';
import { clearAuth } from '@/utils/auth';
import { useAuthGuard } from '@/composables/useAuthGuard';

// 响应式数据
const showCreateDialog = ref(false);
const showDetailDialog = ref(false);
const editingOrganization = ref<Organization | null>(null);
const viewingOrganization = ref<Organization | null>(null);
const submitting = ref(false);
const searchResults = ref<Organization[]>([]);
const isSearchActive = ref(false);
const searchQuery = ref('');
const statusFilter = ref('');
const typeFilter = ref('');
const selectedTreeNode = ref<Organization | null>(null);
const viewMode = ref<'tree' | 'list'>('list');


// 组织数据
const organizations = ref<Organization[]>([]);
const users = ref<User[]>([]);
const projectManagers = ref<User[]>([]);
const isDataLoaded = ref(false);
const loading = ref(false);

// 统计数据计算
const totalOrganizations = computed(() => organizations.value.length)

const activeOrganizations = computed(() => 
  organizations.value.filter(org => org.status === 'active').length
)

const totalUsers = computed(() => users.value.length)

const totalDepartments = computed(() => 
  organizations.value.filter(org => org.type === 'department').length
)

const filteredOrganizations = computed(() => {
  // 如果有搜索结果，优先使用搜索结果
  if (isSearchActive.value) {
    return searchResults.value;
  }
  
  // 否则使用原始数据进行筛选
  let filtered = organizations.value;

  if (searchQuery.value) {
    const query = searchQuery.value.toLowerCase();
    filtered = filtered.filter(org =>
      org.name.toLowerCase().includes(query) ||
      org.code?.toLowerCase().includes(query) ||
      org.description?.toLowerCase().includes(query)
    );
  }

  if (statusFilter.value) {
    filtered = filtered.filter(org => org.status === statusFilter.value);
  }

  if (typeFilter.value) {
    filtered = filtered.filter(org => org.type === typeFilter.value);
  }

  return filtered;
})

// 自定义验证器：检查组织名称是否重复（同级组织不能重名）
const validateNameUnique = (_rule: any, value: string, callback: any) => {
  try {
    if (!value) {
      callback();
      return;
    }

    // 确保数据已加载且 organizations 数组存在
    if (!isDataLoaded.value || !organizations.value || !Array.isArray(organizations.value)) {
      callback();
      return;
    }

    // 获取当前组织的父级ID（从编辑中的组织获取）
    const currentParentId = editingOrganization.value?.parentId;

    // 检查同级组织中是否有重名的
    const existingOrg = organizations.value.find(org => {
      // 编辑时排除自己
      if (editingOrganization.value && org.id === editingOrganization.value.id) {
        return false;
      }

      // 检查是否为同级组织（相同的父级ID）
      const isSameLevel = org.parentId === currentParentId;

      // 同级组织且名称相同
      return isSameLevel && org.name === value;
    });

    if (existingOrg) {
      callback(new Error('同级组织中已存在相同名称，请使用其他名称'));
    } else {
      callback();
    }
  } catch (error) {
    console.error('名称验证器错误:', error);
    // 出错时允许通过验证，避免阻塞用户操作
    callback();
  }
};

// 自定义验证器：检查组织编码是否重复（全局唯一）
const validateCodeUnique = (_rule: any, value: string, callback: any) => {
  try {
    if (!value) {
      callback();
      return;
    }

    // 确保数据已加载且 organizations 数组存在
    if (!isDataLoaded.value || !organizations.value || !Array.isArray(organizations.value)) {
      callback();
      return;
    }

    // 检查是否与现有组织编码重复
    const existingOrg = organizations.value.find(org => {
      // 编辑时排除自己
      if (editingOrganization.value && org.id === editingOrganization.value.id) {
        return false;
      }
      return org.code === value;
    });

    if (existingOrg) {
      callback(new Error('组织编码已存在，请使用其他编码'));
    } else {
      callback();
    }
  } catch (error) {
    console.error('编码验证器错误:', error);
    // 出错时允许通过验证，避免阻塞用户操作
    callback();
  }
};

// 树形组件配置
const treeProps = {
  children: 'children',
  label: 'name'
};

// 计算属性
const organizationTreeData = computed(() => {
  try {
    const dataToUse = isSearchActive.value ? searchResults.value : filteredOrganizations.value;
    return buildTree(dataToUse);
  } catch (error) {
    console.error('构建组织树时出错:', error);
    return [];
  }
});

const displayOrganizations = computed(() => {
  return isSearchActive.value ? searchResults.value : organizations.value;
});

// 事件处理函数
const handleStatsFilter = (filter: string) => {
  switch (filter) {
    case 'active':
      statusFilter.value = 'active';
      break;
    case 'users':
    case 'departments':
      // 可以添加特定的筛选逻辑
      break;
    default:
      statusFilter.value = '';
      typeFilter.value = '';
      searchQuery.value = '';
  }
};

const handleSearch = (results: Organization[]) => {
  searchResults.value = results;
  isSearchActive.value = true;
};

// 兼容旧的方法名
const handleSearchResults = (results: Organization[]) => {
  handleSearch(results);
};

const handleFilter = (filters: { status: string; type: string }) => {
  statusFilter.value = filters.status;
  typeFilter.value = filters.type;
};

const handleTreeNodeClick = (data: Organization) => {
  selectedTreeNode.value = data;
};

const handleTreeNodeExpand = (data: Organization) => {
  // 处理节点展开逻辑
  console.log('节点展开:', data);
};

const openCreateDialog = () => {
  editingOrganization.value = null;
  showCreateDialog.value = true;
};

const editOrganization = (organization: Organization) => {
  editingOrganization.value = organization;
  showCreateDialog.value = true;
};

const deleteOrganization = async (organization: Organization) => {
  try {
    await ElMessageBox.confirm(
      `确定要删除组织 "${organization.name}" 吗？此操作不可撤销。`,
      '确认删除',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning',
      }
    );

    await deleteOrganizationApi(String(organization.id));
    ElMessage.success('删除成功');
    await refreshData();
  } catch (error: any) {
    if (error !== 'cancel') {
      console.error('删除组织失败:', error);
      ElMessage.error(organizationErrorHandler.delete.getErrorMessage(error));
    }
  }
};

const viewOrganizationDetail = (organization: Organization) => {
  // 查看组织详情 - 显示详情对话框
  console.log('查看组织详情:', organization);
  viewingOrganization.value = organization;
  showDetailDialog.value = true;
};

const handleSubmitOrganization = async (formData: OrganizationFormType) => {
  try {
    submitting.value = true;

    // 转换表单数据为API所需的格式
    const apiData = {
      name: formData.name,
      code: formData.code,
      type: formData.type,
      description: formData.description,
      parent_id: formData.parentId ? String(formData.parentId) : undefined,
      manager_id: formData.managerId ? String(formData.managerId) : undefined,
      status: formData.status,
      sort: formData.sort || 0,
      address: formData.address,
      phone: formData.phone,
      email: formData.email,
      website: formData.website
    };

    if (editingOrganization.value) {
      await updateOrganizationApi(String(editingOrganization.value.id), apiData);
      ElMessage.success('更新成功');
    } else {
      await createOrganizationApi(apiData);
      ElMessage.success('创建成功');
    }

    showCreateDialog.value = false;
    await refreshData();
  } catch (error) {
    console.error('提交失败:', error);
    const errorMessage = editingOrganization.value 
      ? organizationErrorHandler.update.getErrorMessage(error)
      : organizationErrorHandler.create.getErrorMessage(error);
    ElMessage.error(errorMessage);
  } finally {
    submitting.value = false;
  }
};

const handleDialogClose = () => {
  showCreateDialog.value = false;
  editingOrganization.value = null;
};

const refreshData = async () => {
  await Promise.all([
    refreshOrganizations(),
    loadUsers()
  ]);
};

// 方法
const buildTree = (flatData: Organization[]): Organization[] => {
  try {
    // 确保输入数据是数组
    if (!Array.isArray(flatData)) {
      return [];
    }

    const map = new Map();
    const roots: Organization[] = [];

    // 创建映射
    flatData.forEach(item => {
      if (item && item.id) {
        map.set(item.id, { ...item, children: [] });
      }
    });

    // 构建树结构
    flatData.forEach(item => {
      if (item && item.id) {
        const node = map.get(item.id);
        if (item.parentId && map.has(item.parentId)) {
          map.get(item.parentId).children.push(node);
        } else {
          roots.push(node);
        }
      }
    });

    return roots;
  } catch (error) {
    console.error('构建树结构时出错:', error);
    return [];
  }
};

const getChildrenIds = (org: Organization): (number | string)[] => {
  try {
    const ids: (number | string)[] = [];
    if (org && org.children && Array.isArray(org.children)) {
      org.children.forEach(child => {
        if (child && child.id) {
          ids.push(child.id);
          ids.push(...getChildrenIds(child));
        }
      });
    }
    return ids;
  } catch (error) {
    console.error('获取子级组织ID时出错:', error);
    return [];
  }
};

const getTypeText = (type: string) => {
  const typeMap = {
    company: '公司',
    department_name: '部门',
    team: '团队',
    group: '小组'
  };
  return typeMap[type] || type;
};

const getTypeTagType = (type: string) => {
  const typeMap = {
    company: 'primary',
    department_name: 'success',
    team: 'warning',
    group: 'info'
  };
  return typeMap[type] || '';
};

const getStatusText = (status: string) => {
  return status === 'active' ? '启用' : '禁用';
};

const getStatusTagType = (status: string) => {
  return status === 'active' ? 'success' : 'danger';
};

// 搜索处理已在上面定义

const handleSearchReset = () => {
  searchResults.value = [];
  isSearchActive.value = false;
};

// 节点点击处理
const handleNodeClick = (data: Organization) => {
  console.log('节点点击:', data);
};

// 查看组织详情
const viewOrganization = (organization: Organization) => {
  console.log('查看组织:', organization);
  // 设置当前查看的组织为编辑状态，但设置为只读模式
  editingOrganization.value = organization;
  isReadonly.value = true;
  showCreateDialog.value = true;
};

// 添加只读模式状态
const isReadonly = ref(false);

// 批量操作处理
const handleBatchAction = async (action: string, selectedOrganizations: Organization[]) => {
  try {
    if (!selectedOrganizations || selectedOrganizations.length === 0) {
      ElMessage.warning('请选择要操作的组织');
      return;
    }

    const organizationNames = selectedOrganizations.map(org => org.name).join('、');
    const department_ids = selectedOrganizations.map(org => String(org.id));

    switch (action) {
      case 'enable':
        await ElMessageBox.confirm(
          `确定要启用组织 "${organizationNames}" 吗？`,
          '确认启用',
          {
            confirmButtonText: '确定',
            cancelButtonText: '取消',
            type: 'info',
          }
        );
        // 调用批量更新状态接口
        await batchUpdateOrganizationStatus(department_ids, 'active');
        ElMessage.success('批量启用成功');
        break;

      case 'disable':
        await ElMessageBox.confirm(
          `确定要禁用组织 "${organizationNames}" 吗？`,
          '确认禁用',
          {
            confirmButtonText: '确定',
            cancelButtonText: '取消',
            type: 'warning',
          }
        );
        // 调用批量更新状态接口
        await batchUpdateOrganizationStatus(department_ids, 'inactive');
        ElMessage.success('批量禁用成功');
        break;

      case 'delete':
        await ElMessageBox.confirm(
          `确定要删除组织 "${organizationNames}" 吗？此操作不可恢复。`,
          '确认删除',
          {
            confirmButtonText: '确定',
            cancelButtonText: '取消',
            type: 'error',
          }
        );
        await batchDeleteOrganizations(department_ids);
        ElMessage.success('批量删除成功');
        break;

      default:
        ElMessage.warning('未知的批量操作类型');
        return;
    }

    await refreshOrganizations();
  } catch (error) {
    if (error !== 'cancel') {
      console.error('批量操作失败:', error);
      ElMessage.error(organizationErrorHandler.batchUpdate.getErrorMessage(error));
    }
  }
};

// 排序变化处理
const handleSortChange = (sortInfo: { prop: string; order: string }) => {
  console.log('排序变化:', sortInfo);
};

// 重置表单
const resetForm = () => {
  editingOrganization.value = null;
};



// 处理父级组织变更
const handleParentChange = () => {
  try {
    // 当父级组织变更时的处理逻辑
    console.log('父级组织已变更');
  } catch (error) {
    console.error('处理父级组织变更时出错:', error);
  }
};

// 生成组织编码建议
const generateCodeSuggestion = (name: string): string => {
  try {
    // 生成6位随机字母数字编码
    let code = '';
    
    // 确保数据已加载且 organizations 数组存在
    const existingCodes = new Set<string>();
    if (isDataLoaded.value && organizations.value && Array.isArray(organizations.value)) {
      organizations.value.forEach(org => {
        if (org.code && (!editingOrganization.value || org.id !== editingOrganization.value.id)) {
          existingCodes.add(org.code);
        }
      });
    }

    // 字母数字字符集（排除容易混淆的字符如0、O、1、I、l）
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    
    // 生成不重复的6位随机字母数字编码
    let attempts = 0;
    const maxAttempts = 1000; // 防止无限循环
    
    do {
      code = '';
      for (let i = 0; i < 6; i++) {
        const randomIndex = Math.floor(Math.random() * chars.length);
        code += chars[randomIndex];
      }
      attempts++;
    } while (existingCodes.has(code) && attempts < maxAttempts);

    // 如果尝试次数过多仍然重复，使用时间戳和字母组合确保唯一性
    if (attempts >= maxAttempts) {
      const timestamp = Date.now().toString();
      const timestampPart = timestamp.slice(-4); // 取时间戳后4位
      const randomChars = chars.substring(0, 26); // 只取字母部分
      const letterPart = randomChars[Math.floor(Math.random() * randomChars.length)] + 
                        randomChars[Math.floor(Math.random() * randomChars.length)];
      code = letterPart + timestampPart;
      
      // 如果仍然重复，添加随机字符
      let counter = 1;
      while (existingCodes.has(code)) {
        const baseCode = code.slice(0, 5);
        const lastChar = chars[counter % chars.length];
        code = baseCode + lastChar;
        counter++;
      }
    }

    return code;
  } catch (error) {
    console.error('生成编码建议时出错:', error);
    // 出错时返回基于时间戳的字母数字组合
    const timestamp = Date.now().toString();
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const timestampPart = timestamp.slice(-4);
    const randomChar1 = chars[Math.floor(Math.random() * 26)];
    const randomChar2 = chars[Math.floor(Math.random() * 26)];
    return randomChar1 + randomChar2 + timestampPart;
  }
};

// 处理组织名称输入
const handleNameInput = (value: string) => {
  try {
    // 如果是新建组织，自动生成编码建议
    if (!editingOrganization.value) {
      console.log('为新组织生成编码建议:', generateCodeSuggestion(value));
    }
  } catch (error) {
    console.error('处理名称输入时出错:', error);
  }
};

// 手动生成组织编码
const generateCode = (name: string) => {
  try {
    if (name) {
      return generateCodeSuggestion(name);
    }
    return '';
  } catch (error) {
    console.error('生成编码时出错:', error);
    return '';
  }
};

const handleEdit = (organization: Organization) => {
  editingOrganization.value = organization;
  isReadonly.value = false;
  showCreateDialog.value = true;
};

const handleAddChild = (parentOrganization: Organization) => {
  editingOrganization.value = null;
  isReadonly.value = false;
  showCreateDialog.value = true;
};

// 创建新组织
const handleCreate = () => {
  editingOrganization.value = null;
  isReadonly.value = false;
  showCreateDialog.value = true;
};

const handleDelete = async (organization: Organization) => {
  try {
    await ElMessageBox.confirm(
      `确定要删除组织 "${organization.name}" 吗？此操作不可恢复。`,
      '确认删除',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning',
      }
    );

    await deleteOrganizationApi(String(organization.id));
    ElMessage.success('删除成功');
    await refreshOrganizations();
  } catch (error) {
    if (error !== 'cancel') {
      console.error('删除组织失败:', error);
      ElMessage.error(organizationErrorHandler.delete.getErrorMessage(error));
    }
  }
};

const handleFormSubmit = async (formData: OrganizationFormType) => {
  try {
    submitting.value = true;

    // 转换表单数据为API所需的格式
    const apiData = {
      name: formData.name,
      code: formData.code,
      type: formData.type,
      description: formData.description,
      parentId: formData.parentId ? String(formData.parentId) : undefined,
      managerId: formData.managerId ? String(formData.managerId) : undefined,
      status: formData.status,
      sort: formData.sort || 0,
      address: formData.address,
      phone: formData.phone,
      email: formData.email,
      website: formData.website
    };

    if (editingOrganization.value) {
      await updateOrganizationApi(String(editingOrganization.value.id), apiData);
      ElMessage.success('更新成功');
    } else {
      await createOrganizationApi(apiData);
      ElMessage.success('创建成功');
    }

    showCreateDialog.value = false;
    await refreshOrganizations();
  } catch (error) {
    console.error('提交失败:', error);
    const errorMessage = editingOrganization.value 
      ? organizationErrorHandler.update.getErrorMessage(error)
      : organizationErrorHandler.create.getErrorMessage(error);
    ElMessage.error(errorMessage);
  } finally {
    submitting.value = false;
  }
};

// 详情对话框事件处理
const handleDetailDialogClose = () => {
  showDetailDialog.value = false;
  viewingOrganization.value = null;
};

const handleDetailDialogEdit = () => {
  if (viewingOrganization.value) {
    // 关闭详情对话框，打开编辑表单
    showDetailDialog.value = false;
    editingOrganization.value = viewingOrganization.value;
    isReadonly.value = false;
    showCreateDialog.value = true;
    viewingOrganization.value = null;
  }
};

const refreshOrganizations = async () => {
  try {
    loading.value = true;
    console.log('刷新组织列表');

    if (!checkAuthStatus()) {
      throw new Error('认证状态无效');
    }

    const response = await getOrganizations({});
    console.log('组织列表响应:', response);

    // 处理响应数据，确保符合Organization类型
    if (response && typeof response === 'object' && 'code' in response && response.code === 200 && Array.isArray(response.data)) {
      organizations.value = response.data.map((org: any) => ({
        id: String(org.id), // 确保ID始终为字符串，避免大数精度问题
        name: org.name,
        code: org.code,
        type: org.type,
        parentId: org.parent_id ? String(org.parent_id) : (org.parentId ? String(org.parentId) : undefined),
        parent: org.parent,
        parentName: org.parent_name || org.parentName,
        children: [],
        managerId: org.manager_id ? String(org.manager_id) : (org.managerId ? String(org.managerId) : undefined),
        manager: org.manager,
        managerName: org.manager_name || org.managerName,
        description: org.description,
        level: org.level || 1,
        path: org.path,
        sort: org.sort || 0,
        status: org.status,
        memberCount: org.member_count || org.memberCount || 0,
        childCount: org.child_count || org.childCount || 0,
        address: org.address,
        phone: org.phone,
        email: org.email,
        website: org.website,
        created_at: org.created_at || org.created_at,
        updated_at: org.updated_at || org.updated_at
      }));
    } else if (Array.isArray(response)) {
      organizations.value = response.map((org: any) => ({
        id: String(org.id), // 确保ID始终为字符串，避免大数精度问题
        name: org.name,
        code: org.code,
        type: org.type,
        parentId: org.parent_id ? String(org.parent_id) : (org.parentId ? String(org.parentId) : undefined),
        parent: org.parent,
        parentName: org.parent_name || org.parentName,
        children: [],
        managerId: org.manager_id ? String(org.manager_id) : (org.managerId ? String(org.managerId) : undefined),
        manager: org.manager,
        managerName: org.manager_name || org.managerName,
        description: org.description,
        level: org.level || 1,
        path: org.path,
        sort: org.sort || 0,
        status: org.status,
        memberCount: org.member_count || org.memberCount || 0,
        childCount: org.child_count || org.childCount || 0,
        address: org.address,
        phone: org.phone,
        email: org.email,
        website: org.website,
        created_at: org.created_at || org.created_at,
        updated_at: org.updated_at || org.updated_at
      }));
    } else if (response && typeof response === 'object' && 'data' in response && Array.isArray(response.data)) {
      organizations.value = response.data.map((org: any) => ({
        id: String(org.id), // 确保ID始终为字符串，避免大数精度问题
        name: org.name,
        code: org.code,
        type: org.type,
        parentId: org.parent_id ? String(org.parent_id) : (org.parentId ? String(org.parentId) : undefined),
        parent: org.parent,
        parentName: org.parent_name || org.parentName,
        children: [],
        managerId: org.manager_id ? String(org.manager_id) : (org.managerId ? String(org.managerId) : undefined),
        manager: org.manager,
        managerName: org.manager_name || org.managerName,
        description: org.description,
        level: org.level || 1,
        path: org.path,
        sort: org.sort || 0,
        status: org.status,
        memberCount: org.member_count || org.memberCount || 0,
        childCount: org.child_count || org.childCount || 0,
        address: org.address,
        phone: org.phone,
        email: org.email,
        website: org.website,
        created_at: org.created_at || org.created_at,
        updated_at: org.updated_at || org.updated_at
      }));
    } else {
      console.warn('未识别的组织数据格式:', response);
      organizations.value = [];
    }

    isDataLoaded.value = true;
  } catch (error: any) {
    console.error('获取组织列表失败:', error);

    ElMessage.error(organizationErrorHandler.list.getErrorMessage(error));
    if (error.response?.status === 401) {
      clearAuth();
    }

    organizations.value = [];
    isDataLoaded.value = true;
  } finally {
    loading.value = false;
  }
};

const loadUsers = async () => {
  try {
    // 获取所有团队成员
    // console.log('加载所有团队成员');
    const allUsersResponse = await getUsers();
    // console.log('所有团队成员响应:', allUsersResponse);

    // 处理 ApiResponse<User[]> 格式的响应
    if (allUsersResponse && typeof allUsersResponse === 'object') {
      if ('success' in allUsersResponse && allUsersResponse.success && 'data' in allUsersResponse && Array.isArray(allUsersResponse.data)) {
        users.value = allUsersResponse.data as User[];
      } else if ('data' in allUsersResponse && Array.isArray(allUsersResponse.data)) {
        users.value = allUsersResponse.data as User[];
      } else if (Array.isArray(allUsersResponse)) {
        users.value = allUsersResponse as User[];
      } else {
        console.warn('未识别的用户数据格式:', allUsersResponse);
        users.value = [];
      }
    } else if (Array.isArray(allUsersResponse)) {
      users.value = allUsersResponse as User[];
    } else {
      console.warn('未识别的用户数据格式:', allUsersResponse);
      users.value = [];
    }

    // console.log('用户数据加载完成，用户数量:', users.value.length);

    // 获取角色是项目经理的用户
    // console.log('加载项目经理列表');
    const pmResponse = await getUsers({ role: 'manager' });
    // console.log('项目经理列表响应:', pmResponse);

    // 处理 ApiResponse<User[]> 格式的响应
    if (pmResponse && typeof pmResponse === 'object') {
      if ('success' in pmResponse && pmResponse.success && 'data' in pmResponse && Array.isArray(pmResponse.data)) {
        projectManagers.value = pmResponse.data as User[];
      } else if ('data' in pmResponse && Array.isArray(pmResponse.data)) {
        projectManagers.value = pmResponse.data as User[];
      } else if (Array.isArray(pmResponse)) {
        projectManagers.value = pmResponse as User[];
      } else {
        console.warn('未识别的项目经理数据格式:', pmResponse);
        projectManagers.value = [];
      }
    } else if (Array.isArray(pmResponse)) {
      projectManagers.value = pmResponse as User[];
    } else {
      console.warn('未识别的项目经理数据格式:', pmResponse);
      projectManagers.value = [];
    }

    // 如果项目经理数据为空，从用户列表中筛选
    if (projectManagers.value.length === 0) {
      projectManagers.value = users.value.filter(user => user.role === 'manager' || user.role === 'admin');
    }

    console.log('用户数据加载完成:', {
      totalUsers: users.value.length,
      projectManagers: projectManagers.value.length
    });
  } catch (error) {
    console.error('获取用户列表失败:', error);
    ElMessage.error(organizationErrorHandler.loadUsers.getErrorMessage(error));
    users.value = [];
    projectManagers.value = [];
  }
};





const { checkAuthStatus } = useAuthGuard();


// 生命周期
onMounted(async () => {
  // 先检查认证状态
  if (!checkAuthStatus()) {
    console.warn('认证检查失败，跳过数据加载');
    return;
  }

  await refreshData();
});
</script>

<style scoped lang="less">
@import '@/styles/organization/OrganizationPage.less';
</style>
