/**
 * 优化的角色管理组合式API
 * 基于扁平化权限结构，提供高性能的角色管理功能
 */

import { ref, reactive, computed, toRefs, nextTick } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import type {
  Role,
  Permission,
  RoleFormData,
  RoleSearchParams,
  UserRoleAssociation,
  UserEffectivePermissions,
  PermissionCheckRequest,
  PaginationResponse,
  ApiResponse
} from '@/types/permission';
import {
  RoleType
} from '@/types/permission';
import {
  PermissionStatus,
  PermissionResource,
  PermissionAction
} from '@/types/permissionOptimized';
import type {
  OptimizedRole,
  FlatPermission,
  BatchPermissionCheckRequest
} from '@/types/permissionOptimized';
import {
  PERMISSION_CODES,
  SYSTEM_ROLES
} from '@/types/permissionOptimized';
import { permissionManagementApi } from '@/api/permissions';
import { usePermissionCache } from '@/composables/usePermissionCache';

/**
 * 优化的角色管理状态接口
 */
interface OptimizedRoleManagementState {
  // 角色数据
  roles: OptimizedRole[];
  selectedRole: OptimizedRole | null;
  selectedRoles: OptimizedRole[];
  
  // 权限数据
  allPermissions: FlatPermission[];
  permissionMap: Map<string, FlatPermission>;
  
  // 加载状态
  loading: boolean;
  permissionsLoading: boolean;
  saving: boolean;
  
  // 搜索和过滤
  searchParams: RoleSearchParams;
  filters: {
    status: PermissionStatus | '';
    resource: PermissionResource | '';
    is_system: boolean | null;
  };
  
  // 分页
  pagination: {
    page: number;
    limit: number;
    total: number;
  };
  
  // 排序
  sortConfig: {
    prop: string;
    order: 'ascending' | 'descending';
  };
}

/**
 * 优化的角色管理组合式API
 */
export function useOptimizedRoleManagement() {
  // ==================== 权限缓存管理 ====================
  const { 
    getCachedPermissions, 
    setCachedPermissions, 
    clearPermissionCache,
    isCacheExpired 
  } = usePermissionCache();
  
  // ==================== 响应式状态 ====================
  const state = reactive<OptimizedRoleManagementState>({
    roles: [],
    selectedRole: null,
    selectedRoles: [],
    allPermissions: [],
    permissionMap: new Map(),
    loading: false,
    permissionsLoading: false,
    saving: false,
    searchParams: {
      page: 1,
      limit: 20
    },
    filters: {
      status: '',
      resource: '',
      is_system: null
    },
    pagination: {
      page: 1,
      limit: 20,
      total: 0
    },
    sortConfig: {
      prop: 'created_at',
      order: 'descending'
    }
  });
  
  // ==================== 计算属性 ====================
  
  /**
   * 过滤后的角色列表
   */
  const filteredRoles = computed(() => {
    let result = [...state.roles];
    
    // 搜索过滤
    if (state.searchParams.keyword) {
      const keyword = state.searchParams.keyword.toLowerCase();
      result = result.filter(role => 
        role.name.toLowerCase().includes(keyword) ||
        role.code.toLowerCase().includes(keyword) ||
        role.description?.toLowerCase().includes(keyword)
      );
    }
    
    // 状态过滤
    if (state.filters.status) {
      // 状态过滤比较
  const targetStatus = state.filters.status;
      result = result.filter(role => role.status === targetStatus);
    }
    
    // 系统角色过滤
    if (state.filters.is_system !== null) {
      result = result.filter(role => role.is_system === state.filters.is_system);
    }
    
    // 排序
    result.sort((a, b) => {
      const aVal = a[state.sortConfig.prop as keyof OptimizedRole] as any;
      const bVal = b[state.sortConfig.prop as keyof OptimizedRole] as any;
      
      if (state.sortConfig.order === 'ascending') {
        return aVal > bVal ? 1 : -1;
      } else {
        return aVal < bVal ? 1 : -1;
      }
    });
    
    return result;
  });
  
  /**
   * 分页后的角色列表
   */
  const paginatedRoles = computed(() => {
    const start = (state.pagination.page - 1) * state.pagination.limit;
    const end = start + state.pagination.limit;
    return filteredRoles.value.slice(start, end);
  });
  
  /**
   * 角色统计信息
   */
  const roleStatistics = computed(() => {
    const total = state.roles.length;
    const active = state.roles.filter(role => role.status === PermissionStatus.ACTIVE).length;
    const system = state.roles.filter(role => role.is_system).length;
    const custom = total - system;
    
    return {
      total,
      active,
      inactive: total - active,
      system,
      custom
    };
  });
  
  /**
   * 权限统计信息
   */
  const permissionStatistics = computed(() => {
    const total = state.allPermissions.length;
    const active = state.allPermissions.filter(p => p.status === PermissionStatus.ACTIVE).length;
    
    // 按资源类型分组统计
    const resourceDistribution: Record<string, number> = {};
    state.allPermissions.forEach(permission => {
      resourceDistribution[permission.resource] = (resourceDistribution[permission.resource] || 0) + 1;
    });
    
    // 按操作类型分组统计
    const actionDistribution: Record<string, number> = {};
    state.allPermissions.forEach(permission => {
      actionDistribution[permission.action] = (actionDistribution[permission.action] || 0) + 1;
    });
    
    return {
      total,
      active,
      inactive: total - active,
      resourceDistribution,
      actionDistribution
    };
  });
  
  // ==================== 权限管理方法 ====================
  
  /**
   * 加载所有权限
   */
  const loadAllPermissions = async (): Promise<void> => {
    if (state.allPermissions.length > 0) return; // 避免重复加载
    
    state.permissionsLoading = true;
    try {
      const response = await permissionManagementApi.getAllPermissions();
      if (response.success && response.data) {
        state.allPermissions = response.data;
        
        // 构建权限映射表，提升查询性能
        state.permissionMap.clear();
        state.allPermissions.forEach(permission => {
          state.permissionMap.set(permission.id, permission);
          state.permissionMap.set(permission.code, permission);
        });
      }
    } catch (error) {
      console.error('加载权限列表失败:', error);
      ElMessage.error('加载权限列表失败');
    } finally {
      state.permissionsLoading = false;
    }
  };
  
  /**
   * 根据权限ID获取权限信息
   */
  const getPermissionById = (id: string): FlatPermission | undefined => {
    return state.permissionMap.get(id);
  };
  
  /**
   * 根据权限编码获取权限信息
   */
  const getPermissionByCode = (code: string): FlatPermission | undefined => {
    return state.permissionMap.get(code);
  };
  
  /**
   * 批量获取权限信息
   */
  const getPermissionsByIds = (ids: string[]): FlatPermission[] => {
    return ids.map(id => state.permissionMap.get(id)).filter(Boolean) as FlatPermission[];
  };
  
  // ==================== 角色管理方法 ====================
  
  /**
   * 加载角色列表
   */
  const loadRoles = async (params?: Partial<RoleSearchParams>): Promise<void> => {
    state.loading = true;
    try {
      const searchParams = {
        ...state.searchParams,
        ...params,
        page: state.pagination.page,
        limit: state.pagination.limit
      };
      
      const response = await permissionManagementApi.getRoles(searchParams);
      if (response.success && response.data) {
        const paginatedData = response.data as PaginationResponse<OptimizedRole>;
        // 转换Role到OptimizedRole格式
        state.roles = paginatedData.records.map(role => ({
          id: role.id,
          name: role.name,
          code: role.code,
          description: role.description,
          type: role.type,
          status: role.status,
          is_system: role.is_system || false,
          is_default: role.is_default || false,
          priority: role.priority || 0,
          permission_ids: role.permission_ids || [],
          sort_order: 0, // 默认排序值
          created_at: role.created_at || new Date().toISOString(),
          updated_at: role.updated_at || new Date().toISOString()
        }));
        state.pagination.total = paginatedData.total;
        
        // 确保权限数据已加载
        await loadAllPermissions();
      }
    } catch (error) {
      console.error('加载角色列表失败:', error);
      ElMessage.error('加载角色列表失败');
    } finally {
      state.loading = false;
    }
  };
  
  /**
   * 创建角色
   */
  const createRole = async (roleData: import('@/types/permissionOptimized').RoleFormData): Promise<boolean> => {
    state.saving = true;
    try {
      // 转换为标准的RoleFormData格式
      const standardRoleData: RoleFormData = {
        name: roleData.name,
        code: roleData.code,
        description: roleData.description,
        type: RoleType.CUSTOM,
        status: PermissionStatus.ACTIVE,
        permission_ids: roleData.permission_ids
      };
      
      const response = await permissionManagementApi.createRole(standardRoleData);
      if (response.success) {
        ElMessage.success('角色创建成功');
        await loadRoles();
        return true;
      }
      return false;
    } catch (error) {
      console.error('创建角色失败:', error);
      ElMessage.error('创建角色失败');
      return false;
    } finally {
      state.saving = false;
    }
  };
  
  /**
   * 更新角色
   */
  const updateRole = async (id: string, roleData: Partial<import('@/types/permissionOptimized').RoleFormData>): Promise<boolean> => {
    state.saving = true;
    try {
      // 转换为标准的RoleFormData格式
      const standardRoleData: Partial<RoleFormData> = {
        ...roleData,
        ...(roleData.permission_ids && { permission_ids: roleData.permission_ids }),
        // 确保状态类型正确转换
        ...(roleData.status && { status: roleData.status })
      };
      
      const response = await permissionManagementApi.updateRole(id, standardRoleData);
      if (response.success) {
        ElMessage.success('角色更新成功');
        await loadRoles();
        
        // 清除相关用户的权限缓存
        clearPermissionCache();
        return true;
      }
      return false;
    } catch (error) {
      console.error('更新角色失败:', error);
      ElMessage.error('更新角色失败');
      return false;
    } finally {
      state.saving = false;
    }
  };
  
  /**
   * 删除角色
   */
  const deleteRole = async (id: string): Promise<boolean> => {
    try {
      const role = state.roles.find(r => r.id === id);
      if (role?.is_system) {
        ElMessage.warning('系统角色不能删除');
        return false;
      }
      
      await ElMessageBox.confirm(
        '删除角色将同时移除所有用户的该角色权限，确定要删除吗？',
        '确认删除',
        {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning'
        }
      );
      
      const response = await permissionManagementApi.deleteRole(id);
      if (response.success) {
        ElMessage.success('角色删除成功');
        await loadRoles();
        
        // 清除相关用户的权限缓存
        clearPermissionCache();
        return true;
      }
      return false;
    } catch (error) {
      if (error !== 'cancel') {
        console.error('删除角色失败:', error);
        ElMessage.error('删除角色失败');
      }
      return false;
    }
  };
  
  /**
   * 批量更新角色状态
   */
  const batchUpdateRoleStatus = async (roleIds: string[], status: PermissionStatus): Promise<boolean> => {
    if (roleIds.length === 0) {
      ElMessage.warning('请选择要操作的角色');
      return false;
    }
    
    // 过滤掉系统角色
    const validRoleIds = roleIds.filter(id => {
      const role = state.roles.find(r => r.id === id);
      return role && !role.is_system;
    });
    
    if (validRoleIds.length === 0) {
      ElMessage.warning('系统角色不能批量修改状态');
      return false;
    }
    
    state.saving = true;
    try {
      const response = await permissionManagementApi.batchUpdateRoles(validRoleIds, { status });
      if (response.success) {
        const action = status === PermissionStatus.ACTIVE ? '启用' : '禁用';
        ElMessage.success(`批量${action}角色成功`);
        await loadRoles();
        
        // 清除相关用户的权限缓存
        clearPermissionCache();
        return true;
      }
      return false;
    } catch (error) {
      console.error('批量更新角色状态失败:', error);
      ElMessage.error('批量更新角色状态失败');
      return false;
    } finally {
      state.saving = false;
    }
  };
  
  /**
   * 批量删除角色
   */
  const batchDeleteRoles = async (roleIds: string[]): Promise<boolean> => {
    if (roleIds.length === 0) {
      ElMessage.warning('请选择要删除的角色');
      return false;
    }
    
    // 过滤掉系统角色
    const validRoleIds = roleIds.filter(id => {
      const role = state.roles.find(r => r.id === id);
      return role && !role.is_system;
    });
    
    if (validRoleIds.length === 0) {
      ElMessage.warning('系统角色不能删除');
      return false;
    }
    
    try {
      await ElMessageBox.confirm(
        `确定要删除选中的 ${validRoleIds.length} 个角色吗？删除后将移除所有用户的相关权限。`,
        '确认批量删除',
        {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning'
        }
      );
      
      state.saving = true;
      const response = await permissionManagementApi.batchDeleteRoles(validRoleIds);
      if (response.success) {
        ElMessage.success('批量删除角色成功');
        await loadRoles();
        
        // 清除相关用户的权限缓存
        clearPermissionCache();
        return true;
      }
      return false;
    } catch (error) {
      if (error !== 'cancel') {
        console.error('批量删除角色失败:', error);
        ElMessage.error('批量删除角色失败');
      }
      return false;
    } finally {
      state.saving = false;
    }
  };
  
  /**
   * 复制角色
   */
  const copyRole = async (sourceRole: OptimizedRole, newName: string, newCode: string): Promise<boolean> => {
    const roleData: import('@/types/permissionOptimized').RoleFormData = {
      name: newName,
      code: newCode,
      description: `${sourceRole.description || ''} (复制)`,
      permission_ids: [...sourceRole.permission_ids],
      status: sourceRole.status,
      sort_order: sourceRole.sort_order + 1
    };
    
    return await createRole(roleData);
  };
  
  // ==================== 权限分配方法 ====================
  
  /**
   * 分配权限给角色
   */
  const assignPermissionsToRole = async (roleId: string, permission_ids: string[]): Promise<boolean> => {
    state.saving = true;
    try {
      const response = await permissionManagementApi.assignPermissionsToRole(roleId, permission_ids);
      if (response.success) {
        ElMessage.success('权限分配成功');
        await loadRoles();
        
        // 清除相关用户的权限缓存
        clearPermissionCache();
        return true;
      }
      return false;
    } catch (error) {
      console.error('分配权限失败:', error);
      ElMessage.error('分配权限失败');
      return false;
    } finally {
      state.saving = false;
    }
  };
  
  /**
   * 移除角色权限
   */
  const removePermissionsFromRole = async (roleId: string, permission_ids: string[]): Promise<boolean> => {
    state.saving = true;
    try {
      const response = await permissionManagementApi.removePermissionsFromRole(roleId, permission_ids);
      if (response.success) {
        ElMessage.success('权限移除成功');
        await loadRoles();
        
        // 清除相关用户的权限缓存
        clearPermissionCache();
        return true;
      }
      return false;
    } catch (error) {
      console.error('移除权限失败:', error);
      ElMessage.error('移除权限失败');
      return false;
    } finally {
      state.saving = false;
    }
  };
  
  /**
   * 一键分配预设权限
   */
  const assignPresetPermissions = async (roleId: string, presetType: keyof typeof SYSTEM_ROLES): Promise<boolean> => {
    const presetRole = SYSTEM_ROLES[presetType];
    if (!presetRole) {
      ElMessage.error('未找到预设角色配置');
      return false;
    }
    
    // 根据预设角色类型获取对应的权限编码
    const permissionCodes = getPresetPermissionCodes(presetType);
    const permission_ids = permissionCodes
      .map(code => getPermissionByCode(code)?.id)
      .filter(Boolean) as string[];
    
    if (permission_ids.length === 0) {
      ElMessage.warning('未找到匹配的权限');
      return false;
    }
    
    return await assignPermissionsToRole(roleId, permission_ids);
  };
  
  /**
   * 获取预设角色的权限编码
   */
  const getPresetPermissionCodes = (presetType: keyof typeof SYSTEM_ROLES): string[] => {
    const codeMap = {
      SUPER_ADMIN: Object.values(PERMISSION_CODES),
      ADMIN: [
        PERMISSION_CODES.USER_VIEW,
        PERMISSION_CODES.USER_CREATE,
        PERMISSION_CODES.USER_UPDATE,
        PERMISSION_CODES.ROLE_VIEW,
        PERMISSION_CODES.ROLE_CREATE,
        PERMISSION_CODES.ROLE_UPDATE,
        PERMISSION_CODES.PERMISSION_VIEW,
        PERMISSION_CODES.POSITION_VIEW,
        PERMISSION_CODES.POSITION_CREATE,
        PERMISSION_CODES.POSITION_UPDATE,
        PERMISSION_CODES.POSITION_DELETE,
        PERMISSION_CODES.POSITION_MANAGE,
        PERMISSION_CODES.ORGANIZATION_VIEW,
        PERMISSION_CODES.ORGANIZATION_CREATE,
        PERMISSION_CODES.ORGANIZATION_UPDATE,
        PERMISSION_CODES.PROJECT_VIEW,
        PERMISSION_CODES.PROJECT_CREATE,
        PERMISSION_CODES.PROJECT_UPDATE,
        PERMISSION_CODES.DASHBOARD_VIEW,
        PERMISSION_CODES.SYSTEM_SETTING_MANAGE
      ],
      MANAGER: [
        PERMISSION_CODES.PROJECT_VIEW,
        PERMISSION_CODES.PROJECT_CREATE,
        PERMISSION_CODES.PROJECT_UPDATE,
        PERMISSION_CODES.PROJECT_MEMBER_MANAGE,
        PERMISSION_CODES.TASK_VIEW,
        PERMISSION_CODES.TASK_CREATE,
        PERMISSION_CODES.TASK_UPDATE,
        PERMISSION_CODES.TASK_ASSIGN,
        PERMISSION_CODES.DEFECT_VIEW,
        PERMISSION_CODES.DEFECT_CREATE,
        PERMISSION_CODES.DEFECT_UPDATE,
        PERMISSION_CODES.DEFECT_ASSIGN,
        PERMISSION_CODES.DOCUMENT_VIEW,
        PERMISSION_CODES.DOCUMENT_CREATE,
        PERMISSION_CODES.DOCUMENT_UPDATE,
        PERMISSION_CODES.DASHBOARD_VIEW
      ],
      MEMBER: [
        PERMISSION_CODES.PROJECT_VIEW,
        PERMISSION_CODES.TASK_VIEW,
        PERMISSION_CODES.TASK_UPDATE,
        PERMISSION_CODES.DEFECT_VIEW,
        PERMISSION_CODES.DEFECT_UPDATE,
        PERMISSION_CODES.DOCUMENT_VIEW,
        PERMISSION_CODES.DOCUMENT_CREATE
      ],
      USER: [
        PERMISSION_CODES.PROJECT_VIEW,
        PERMISSION_CODES.TASK_VIEW,
        PERMISSION_CODES.DEFECT_VIEW,
        PERMISSION_CODES.DOCUMENT_VIEW
      ],
      GUEST: [
        PERMISSION_CODES.PROJECT_VIEW,
        PERMISSION_CODES.TASK_VIEW,
        PERMISSION_CODES.DEFECT_VIEW,
        PERMISSION_CODES.DOCUMENT_VIEW,
        PERMISSION_CODES.DASHBOARD_VIEW
      ]
    };
    
    return codeMap[presetType] || [];
  };
  
  // ==================== 搜索和过滤方法 ====================
  
  /**
   * 搜索角色
   */
  const searchRoles = async (keyword: string): Promise<void> => {
    state.searchParams.keyword = keyword;
    state.pagination.page = 1;
    await loadRoles();
  };
  
  /**
   * 重置搜索和过滤
   */
  const resetFilters = async (): Promise<void> => {
    state.searchParams = { page: 1, limit: state.pagination.limit };
    state.filters = {
      status: '',
      resource: '',
      is_system: null
    };
    state.pagination.page = 1;
    await loadRoles();
  };
  
  /**
   * 应用过滤条件
   */
  const applyFilters = async (): Promise<void> => {
    state.pagination.page = 1;
    await loadRoles();
  };
  
  /**
   * 排序变更
   */
  const handleSortChange = (sortConfig: { prop: string; order: 'ascending' | 'descending' }): void => {
    state.sortConfig = sortConfig;
  };
  
  // ==================== 分页方法 ====================
  
  /**
   * 页码变更
   */
  const handlePageChange = async (page: number): Promise<void> => {
    state.pagination.page = page;
    await loadRoles();
  };
  
  /**
   * 页大小变更
   */
  const handlePageSizeChange = async (size: number): Promise<void> => {
    state.pagination.limit = size;
    state.pagination.page = 1;
    await loadRoles();
  };
  
  // ==================== 选择管理方法 ====================
  
  /**
   * 选择角色
   */
  const selectRole = (role: OptimizedRole): void => {
    state.selectedRole = role;
  };
  
  /**
   * 批量选择角色
   */
  const selectRoles = (roles: OptimizedRole[]): void => {
    state.selectedRoles = roles;
  };
  
  /**
   * 清除选择
   */
  const clearSelection = (): void => {
    state.selectedRole = null;
    state.selectedRoles = [];
  };
  
  // ==================== 工具方法 ====================
  
  /**
   * 获取角色权限详情
   */
  const getRolePermissionDetails = (role: OptimizedRole): FlatPermission[] => {
    return getPermissionsByIds(role.permission_ids);
  };
  
  /**
   * 检查角色是否有指定权限
   */
  const roleHasPermission = (role: OptimizedRole, permissionCode: string): boolean => {
    const permission = getPermissionByCode(permissionCode);
    return permission ? role.permission_ids.includes(permission.id) : false;
  };
  
  /**
   * 获取角色权限统计
   */
  const getRolePermissionStats = (role: OptimizedRole) => {
    const permissions = getRolePermissionDetails(role);
    const stats = {
      total: permissions.length,
      active: permissions.filter(p => p.status === PermissionStatus.ACTIVE).length,
      byResource: {} as Record<string, number>,
      byAction: {} as Record<string, number>
    };
    
    permissions.forEach(permission => {
      stats.byResource[permission.resource] = (stats.byResource[permission.resource] || 0) + 1;
      stats.byAction[permission.action] = (stats.byAction[permission.action] || 0) + 1;
    });
    
    return stats;
  };
  
  /**
   * 导出角色数据
   */
  const exportRoles = async (format: 'excel' | 'csv' = 'excel'): Promise<boolean> => {
    try {
      const response = await permissionManagementApi.exportRoles({
        ...state.searchParams,
        format
      });
      
      if (response.success) {
        ElMessage.success('角色数据导出成功');
        return true;
      }
      return false;
    } catch (error) {
      console.error('导出角色数据失败:', error);
      ElMessage.error('导出角色数据失败');
      return false;
    }
  };
  
  // ==================== 初始化方法 ====================
  
  /**
   * 初始化角色管理
   */
  const initialize = async (): Promise<void> => {
    await Promise.all([
      loadAllPermissions(),
      loadRoles()
    ]);
  };
  
  /**
   * 刷新数据
   */
  const refresh = async (): Promise<void> => {
    state.allPermissions = [];
    state.permissionMap.clear();
    await initialize();
    ElMessage.success('数据刷新成功');
  };
  
  // ==================== 返回API ====================
  
  return {
    // 状态
    ...toRefs(state),
    
    // 计算属性
    filteredRoles,
    paginatedRoles,
    roleStatistics,
    permissionStatistics,
    
    // 权限管理方法
    loadAllPermissions,
    getPermissionById,
    getPermissionByCode,
    getPermissionsByIds,
    
    // 角色管理方法
    loadRoles,
    createRole,
    updateRole,
    deleteRole,
    batchUpdateRoleStatus,
    batchDeleteRoles,
    copyRole,
    
    // 权限分配方法
    assignPermissionsToRole,
    removePermissionsFromRole,
    assignPresetPermissions,
    
    // 搜索和过滤方法
    searchRoles,
    resetFilters,
    applyFilters,
    handleSortChange,
    
    // 分页方法
    handlePageChange,
    handlePageSizeChange,
    
    // 选择管理方法
    selectRole,
    selectRoles,
    clearSelection,
    
    // 工具方法
    getRolePermissionDetails,
    roleHasPermission,
    getRolePermissionStats,
    exportRoles,
    
    // 初始化方法
    initialize,
    refresh,
    
    // 缓存管理方法
    invalidateCache: async (): Promise<void> => {
      // 清除权限缓存
      const { clearCache } = usePermissionCache();
      await clearCache();
      
      // 重新加载数据
      await refresh();
      ElMessage.success('缓存已清除并重新加载数据');
    }
  };
}

/**
 * 角色管理工具函数
 */
export const roleManagementUtils = {
  /**
   * 验证角色编码唯一性
   */
  validateRoleCode: (code: string, existingRoles: OptimizedRole[], excludeId?: string): boolean => {
    return !existingRoles.some(role => 
      role.code === code && role.id !== excludeId
    );
  },
  
  /**
   * 生成角色编码建议
   */
  generateRoleCodeSuggestion: (name: string): string => {
    return name
      .toLowerCase()
      .replace(/[^a-z0-9\u4e00-\u9fa5]/g, '_')
      .replace(/_+/g, '_')
      .replace(/^_|_$/g, '');
  },
  
  /**
   * 格式化权限数量显示
   */
  formatPermissionCount: (count: number): string => {
    if (count === 0) return '无权限';
    if (count === 1) return '1个权限';
    return `${count}个权限`;
  },
  
  /**
   * 获取角色类型显示文本
   */
  getRoleTypeText: (isSystem: boolean): string => {
    return isSystem ? '系统角色' : '自定义角色';
  },
  
  /**
   * 获取角色状态显示文本
   */
  getRoleStatusText: (status: PermissionStatus): string => {
    return status === PermissionStatus.ACTIVE ? '启用' : '禁用';
  }
};

export default useOptimizedRoleManagement;