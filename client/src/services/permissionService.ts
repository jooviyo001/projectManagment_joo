/**
 * 权限管理服务层
 * 提供权限管理的业务逻辑处理和数据转换
 */
import { permissionManagementApi } from '@/api/permissions';
import { PermissionValidator, PermissionTreeUtils } from '@/utils/permissionCore';
import PermissionCacheManager from '@/utils/permissionCore';
import type {
  Permission,
  PermissionTreeNode as PermissionNode,
  Role,
  UserEffectivePermissions,
  PermissionCheckRequest,
  PermissionValidationRequest,
  PermissionAuditLog,
  PermissionFormData,
  RoleFormData,
  UserRole as UserRoleAssociation,
  PermissionStatistics
} from '@/types/permission';
import {
  PermissionOperationType,
  PermissionAuditTargetType,
  PermissionStatus,
  PermissionModule,
  RoleStatus
} from '@/types/permission';
import { ElMessage } from 'element-plus';

/**
 * 权限管理服务类
 */
export class PermissionService {
  private validator: PermissionValidator;
  private cacheManager: any; // 临时使用 any 类型
  private treeUtils: PermissionTreeUtils;
  
  constructor() {
    this.validator = new PermissionValidator();
    this.cacheManager = PermissionCacheManager; // 临时直接赋值
    this.treeUtils = new PermissionTreeUtils();
  }
  
  // ==================== 权限管理 ====================
  
  /**
   * 获取权限树形结构
   */
  async getPermissionTree(options?: {
    module?: string;
    includeDisabled?: boolean;
    useCache?: boolean;
  }): Promise<PermissionNode[]> {
    try {
      const cacheKey = `permission_tree_${options?.module || 'all'}_${options?.includeDisabled || false}`;
      
      // 尝试从缓存获取
      if (options?.useCache !== false) {
        const cached = this.cacheManager.get(cacheKey);
        if (cached) {
          return cached as PermissionNode[];
        }
      }
      
      const response = await permissionManagementApi.getPermissionTree({
        module: options?.module as PermissionModule
      });
      
      if (response.data) {
        // 缓存结果
        this.cacheManager.set(cacheKey, response.data, 5 * 60 * 1000); // 5分钟缓存
        return response.data;
      }
      
      return [];
    } catch (error) {
      console.error('获取权限树失败:', error);
      ElMessage.error('获取权限树失败');
      return [];
    }
  }
  
  /**
   * 创建权限
   */
  async createPermission(data: PermissionFormData): Promise<Permission | null> {
    try {
      // 验证权限代码唯一性
      const codeValidation = await permissionManagementApi.validatePermissionCode(data.code);
      if (!codeValidation.data?.isValid) {
        ElMessage.error('权限代码已存在');
        return null;
      }
      
      const response = await permissionManagementApi.createPermission(data);
      if (response.data) {
        ElMessage.success('权限创建成功');
        // 清除相关缓存
        this.cacheManager.clearByPattern('permission_');
        
        // 记录审计日志
        await this.createAuditLog({
          operation_type: PermissionOperationType.CREATE,
          target_type: PermissionAuditTargetType.PERMISSION,
          target_id: response.data.id,
          operator_id: 'system', // 临时使用系统操作员ID
          operation_details: { permissionData: data }
        });
        
        return response.data;
      }
      
      return null;
    } catch (error) {
      console.error('创建权限失败:', error);
      ElMessage.error('创建权限失败');
      
      // 记录审计日志
      await this.createAuditLog({
        operation_type: PermissionOperationType.CREATE,
        target_type: PermissionAuditTargetType.PERMISSION,
        target_id: data.code,
        operator_id: 'system', // 临时使用系统操作员ID
        operation_details: { permissionData: data, error: error instanceof Error ? error.message : String(error) }
      });
      
      return null;
    }
  }
  
  /**
   * 更新权限
   */
  async updatePermission(id: string, data: Partial<PermissionFormData>): Promise<Permission | null> {
    try {
      // 如果更新代码，验证唯一性
      if (data.code) {
        const codeValidation = await permissionManagementApi.validatePermissionCode(data.code, id);
        if (!codeValidation.data?.isValid) {
          ElMessage.error('权限代码已存在');        
          return null;
        }
      }
      
      const response = await permissionManagementApi.updatePermission(id, data);
      if (response.data) {
        ElMessage.success('权限更新成功');
        // 清除相关缓存
        this.cacheManager.clearByPattern('permission_');
        this.cacheManager.clearByPattern(`user_permissions_`);
        
        // 记录审计日志
        await this.createAuditLog({
          operation_type: PermissionOperationType.UPDATE,
          target_type: PermissionAuditTargetType.PERMISSION,
          target_id: id,
          operator_id: 'system', // 临时使用系统操作员ID
          operation_details: { updated_data: data }
        });
        
        // 直接返回API响应数据
        return response.data;
      }
      
      return null;
    } catch (error) {
      console.error('更新权限失败:', error);
      ElMessage.error('更新权限失败');
      
      // 记录审计日志
      await this.createAuditLog({
        operation_type: PermissionOperationType.UPDATE,
        target_type: PermissionAuditTargetType.PERMISSION,
        target_id: id,
        operator_id: 'system', // 临时使用系统操作员ID
        operation_details: { updated_data: data, error: error instanceof Error ? error.message : String(error) }
      });
      
      return null;
    }
  }
  
  /**
   * 删除权限
   */
  async deletePermission(id: string): Promise<boolean> {
    try {
      await permissionManagementApi.deletePermission(id);
      ElMessage.success('权限删除成功');
      
      // 清除相关缓存
      this.cacheManager.clearByPattern('permission_');
      this.cacheManager.clearByPattern(`user_permissions_`);
      
      // 记录审计日志
      await this.createAuditLog({
        operation_type: PermissionOperationType.DELETE,
        target_type: PermissionAuditTargetType.PERMISSION,
        target_id: id,
        operator_id: 'system', // 临时使用系统操作员ID
        operation_details: {}
      });
      
      return true;
    } catch (error) {
      console.error('删除权限失败:', error);
      ElMessage.error('删除权限失败');
      
      // 记录审计日志
      await this.createAuditLog({
        operation_type: PermissionOperationType.DELETE,
        target_type: PermissionAuditTargetType.PERMISSION,
        target_id: id,
        operator_id: 'system', // 临时使用系统操作员ID
        operation_details: { error: error instanceof Error ? error.message : String(error) }
      });
      
      return false;
    }
  }
  
  // ==================== 角色管理 ====================
  
  /**
   * 创建角色
   */
  async createRole(data: RoleFormData): Promise<Role | null> {
    try {
      const response = await permissionManagementApi.createRole(data);
      if (response.data) {
        ElMessage.success('角色创建成功');
        
        // 清除相关缓存
        this.cacheManager.clearByPattern('role_');
        this.cacheManager.clearByPattern('user_roles_');
        
        // 记录审计日志
        await this.createAuditLog({
          operation_type: PermissionOperationType.CREATE,
          target_type: PermissionAuditTargetType.ROLE,
          target_id: response.data.id,
          operator_id: 'system', // 临时使用系统操作员ID
          operation_details: { roleData: data }
        });
        
        // 将OptimizedRole转换为Role类型
        const role: Role = {
          ...response.data,
          status: response.data.status === PermissionStatus.ACTIVE ? RoleStatus.ACTIVE : RoleStatus.INACTIVE,
          is_default: response.data.is_default || false,
          priority: response.data.priority || 0
        };
        return role;
      }
      
      return null;
    } catch (error) {
      console.error('创建角色失败:', error);
      ElMessage.error('创建角色失败');
      
      // 记录审计日志
      await this.createAuditLog({
        operation_type: PermissionOperationType.CREATE,
        target_type: PermissionAuditTargetType.ROLE,
        target_id: data.code,
        operator_id: 'system', // 临时使用系统操作员ID
        operation_details: { roleData: data, error: error instanceof Error ? error.message : String(error) }
      });
      
      return null;
    }
  }
  
  /**
   * 更新角色权限
   */
  async updateRolePermissions(roleId: string, permission_ids: string[]): Promise<boolean> {
    try {
      await permissionManagementApi.updateRolePermissions(roleId, permission_ids);
      ElMessage.success('角色权限更新成功');
      
      // 清除相关缓存
      this.cacheManager.clearByPattern(`role_permissions_${roleId}`);
      this.cacheManager.clearByPattern('user_permissions_');
      
      // 记录审计日志
      await this.createAuditLog({
        operation_type: PermissionOperationType.UPDATE,
        target_type: PermissionAuditTargetType.ROLE,
        target_id: roleId,
        operator_id: this.getCurrentUser()?.id || 'system',
        operation_details: { permission_ids }
      });
      
      return true;
    } catch (error) {
      console.error('更新角色权限失败:', error);
      ElMessage.error('更新角色权限失败');
      
      // 记录审计日志
      await this.createAuditLog({
        operation_type: PermissionOperationType.UPDATE,
        target_type: PermissionAuditTargetType.ROLE,
        target_id: roleId,
        operator_id: this.getCurrentUser()?.id || 'system',
        operation_details: { permission_ids, error: (error as Error).message }
      });
      
      return false;
    }
  }
  
  // ==================== 用户权限管理 ====================
  
  /**
   * 分配用户角色
   */
  async assignUserRoles(userId: string, roleIds: string[]): Promise<boolean> {
    try {
      await permissionManagementApi.assignUserRoles(userId, roleIds);
      ElMessage.success('用户角色分配成功');
      
      // 清除用户权限缓存
      this.cacheManager.clearByPattern(`user_permissions_${userId}`);
      this.cacheManager.clearByPattern(`user_roles_${userId}`);
      
      // 记录审计日志
      await this.createAuditLog({
        operation_type: PermissionOperationType.GRANT,
        target_type: PermissionAuditTargetType.USER,
        target_id: userId,
        operator_id: this.getCurrentUser()?.id || 'system',
        operation_details: { roleIds }
      });
      
      return true;
    } catch (error) {
      console.error('分配用户角色失败:', error);
      ElMessage.error('分配用户角色失败');
      
      // 记录审计日志
      await this.createAuditLog({
        operation_type: PermissionOperationType.GRANT,
        target_type: PermissionAuditTargetType.USER,
        target_id: userId,
        operator_id: this.getCurrentUser()?.id || 'system',
        operation_details: { roleIds, error: (error as Error).message }
      });
      
      return false;
    }
  }
  
  /**
   * 撤销用户角色
   */
  async revokeUserRole(userId: string, roleId: string): Promise<boolean> {
    try {
      await permissionManagementApi.removeUserRole(userId, roleId);
      ElMessage.success('用户角色撤销成功');
      
      // 清除用户权限缓存
      this.cacheManager.clearByPattern(`user_permissions_${userId}`);
      this.cacheManager.clearByPattern(`user_roles_${userId}`);
      
      // 记录审计日志
      await this.createAuditLog({
        operation_type: PermissionOperationType.REVOKE,
        target_type: PermissionAuditTargetType.USER,
        target_id: userId,
        operator_id: this.getCurrentUser()?.id || 'system',
        operation_details: { roleId }
      });
      
      return true;
    } catch (error) {
      console.error('撤销用户角色失败:', error);
      ElMessage.error('撤销用户角色失败');
      
      // 记录审计日志
      await this.createAuditLog({
        operation_type: PermissionOperationType.REVOKE,
        target_type: PermissionAuditTargetType.USER,
        target_id: userId,
        operator_id: this.getCurrentUser()?.id || 'system',
        operation_details: { roleId, error: (error as Error).message }
      });
      
      return false;
    }
  }
  
  /**
   * 获取用户有效权限（包含缓存）
   */
  async getUserEffectivePermissions(userId: string, useCache: boolean = true): Promise<UserEffectivePermissions | null> {
    try {
      const cacheKey = `user_permissions_${userId}`;
      
      // 尝试从缓存获取
      if (useCache) {
        const cached = this.cacheManager.get(cacheKey);
        if (cached) {
          return cached as UserEffectivePermissions;
        }
      }
      
      const response = await permissionManagementApi.getUserEffectivePermissions(userId);
      if (response.data) {
        // 缓存结果
        this.cacheManager.set(cacheKey, response.data, 10 * 60 * 1000); // 10分钟缓存
        return response.data;
      }
      
      return null;
    } catch (error) {
      console.error('获取用户有效权限失败:', error);
      return null;
    }
  }
  
  /**
   * 检查用户权限（带缓存）
   */
  async checkUserPermission(
    userId: string,
    permissionCode: string,
    resource?: string,
    useCache: boolean = true
  ): Promise<boolean> {
    try {
      const cacheKey = `user_permission_check_${userId}_${permissionCode}_${resource || 'default'}`;
      
      // 尝试从缓存获取
      if (useCache) {
        const cached = this.cacheManager.get(cacheKey);
        if (cached !== undefined) {
          return cached as boolean;
        }
      }
      
      const response = await permissionManagementApi.checkUserPermission(userId, permissionCode, resource);
      const hasPermission = response.data?.permissions?.[permissionCode] || false;
      
      // 缓存结果（较短时间）
      this.cacheManager.set(cacheKey, hasPermission, 2 * 60 * 1000); // 2分钟缓存
      
      return hasPermission;
    } catch (error) {
      console.error('检查用户权限失败:', error);
      return false;
    }
  }
  
  // ==================== 权限验证 ====================
  
  /**
   * 批量验证权限
   */
  async batchValidatePermissions(requests: PermissionValidationRequest[]): Promise<Map<string, boolean>> {
    const results = new Map<string, boolean>();
    
    try {
      // 转换请求格式
      const validationRequests: PermissionValidationRequest[] = requests.map(req => ({
        user_id: req.user_id,
        permission_codes: req.permission_codes || [],
        context: req.context
      }));
      
      const response = await permissionManagementApi.batchValidateUserPermissions(validationRequests);
      if (response.data) {
        response.data.forEach((result, index) => {
          const originalRequest = requests[index];
          const key = `${originalRequest.user_id}_${originalRequest.permission_codes?.[0]}_${originalRequest.resource_id || 'default'}`;
          // 如果result.permissions是Record<string, boolean>，取第一个权限的值
          const hasPermission = typeof result.permissions === 'boolean' 
            ? result.permissions 
            : Object.values(result.permissions)[0] || false;
          results.set(key, hasPermission);
        });
      }
    } catch (error) {
      console.error('批量验证权限失败:', error);
    }
    
    return results;
  }
  
  // ==================== 缓存管理 ====================
  
  /**
   * 刷新用户权限缓存
   */
  async refreshUserPermissionCache(userId: string): Promise<void> {
    try {
      await permissionManagementApi.refreshPermissionCache(userId);
      // 清除本地缓存
      this.cacheManager.clearByPattern(`user_permissions_${userId}`);
      this.cacheManager.clearByPattern(`user_permission_check_${userId}`);
      this.cacheManager.clearByPattern(`user_roles_${userId}`);
    } catch (error) {
      console.error('刷新用户权限缓存失败:', error);
    }
  }
  
  /**
   * 清除所有权限缓存
   */
  async clearAllPermissionCache(): Promise<void> {
    try {
      await permissionManagementApi.clearPermissionCache();
      // 清除本地缓存
      this.cacheManager.clear();
    } catch (error) {
      console.error('清除权限缓存失败:', error);
    }
  }
  
  // ==================== 统计和分析 ====================
  
  /**
   * 获取权限统计信息
   */
  async getPermissionStatistics(): Promise<PermissionStatistics | null> {
    try {
      const response = await permissionManagementApi.getPermissionStatistics();
      return response.data || null;
    } catch (error) {
      console.error('获取权限统计失败:', error);
      return null;
    }
  }
  
  // ==================== 审计日志 ====================
  
  /**
   * 创建审计日志
   */
  private async createAuditLog(log: Omit<PermissionAuditLog, 'id' | 'created_at'>): Promise<void> {
    try {
      // 获取当前用户信息
      const currentUser = this.getCurrentUser();
      
      // 构建审计日志数据
      const auditLogData = {
        ...log,
        user_id: currentUser?.id || 'system',
        user_agent: navigator.userAgent,
        ip_address: await this.getClientIP(),
        created_at: new Date().toISOString()
      };
      
      // 检查API方法是否存在，如果不存在则直接返回
      if (typeof permissionManagementApi.createPermissionAuditLog === 'function') {
        await permissionManagementApi.createPermissionAuditLog(auditLogData);
      }
    } catch (error: any) {
      console.error('创建审计日志失败:', error);
    }
  }
  
  // ==================== 辅助方法 ====================
  
  /**
   * 获取当前用户信息
   */
  private getCurrentUser(): { id: string; name: string } | null {
    // 这里应该从用户状态管理中获取当前用户信息
    // 暂时返回null，实际项目中需要实现
    return null;
  }
  
  /**
   * 获取客户端IP地址
   */
  private async getClientIP(): Promise<string> {
    try {
      // 这里可以调用API获取客户端IP
      // 暂时返回默认值
      return 'unknown';
    } catch {
      return 'unknown';
    }
  }
  
  /**
   * 格式化权限树
   */
  formatPermissionTree(permissions: Permission[]): PermissionNode[] {
    return PermissionTreeUtils.buildPermissionTree(permissions) as PermissionNode[];
  }
  
  /**
   * 搜索权限树
   */
  searchPermissionTree(tree: PermissionNode[], keyword: string): PermissionNode[] {
    return PermissionTreeUtils.filterPermissionTree(tree, (permission) => 
      permission.name.includes(keyword) || permission.code.includes(keyword)
    );
  }
  
  /**
   * 获取权限路径
   */
  getPermissionPath(tree: PermissionNode[], permissionId: string): Permission[] {
    return PermissionTreeUtils.getPermissionPath(tree, permissionId);
  }
}

// 创建单例实例
export const permissionService = new PermissionService();

export default permissionService;