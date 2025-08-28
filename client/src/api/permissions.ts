/**
 * 权限管理API
 * 提供权限和角色管理的API接口
 */

import { http } from '@/utils/http';
import type {
  Permission,
  Role,
  PermissionFormData,
  RoleFormData,
  PermissionSearchParams,
  RoleSearchParams,
  UserEffectivePermissions,
  PermissionCheckRequest,
  PermissionCheckResponse,
  PaginationResponse,
  ApiResponse
} from '@/types/permission';
import type {
  OptimizedRole,
  FlatPermission,
  BatchPermissionCheckRequest
} from '@/types/permissionOptimized';

/**
 * 权限管理API类
 */
class PermissionManagementApi {
  // ==================== 权限管理 ====================

  /**
   * 获取所有权限
   */
  async getAllPermissions(): Promise<ApiResponse<FlatPermission[]>> {
    return await http.get('/permissions/');
  }

  /**
   * 获取权限树
   */
  async getPermissionTree(params?: PermissionSearchParams): Promise<ApiResponse<Permission[]>> {
    return await http.get('/permissions/tree', params );
  }

  /**
   * 创建权限
   */
  async createPermission(data: PermissionFormData): Promise<ApiResponse<Permission>> {
    return await http.post('/permissions/', data);
  }

  /**
   * 更新权限
   */
  async updatePermission(id: string, data: Partial<PermissionFormData>): Promise<ApiResponse<Permission>> {
    return await http.put(`/permissions/${id}`, data);
  }

  /**
   * 删除权限
   */
  async deletePermission(id: string): Promise<ApiResponse<void>> {
    return await http.delete(`/permissions/${id}`);
  }

  /**
   * 批量更新权限
   */
  async batchUpdatePermissions(ids: string[], data: Partial<PermissionFormData>): Promise<ApiResponse<void>> {
    return await http.put('/permissions/batch', { ids, data });
  }

  /**
   * 批量删除权限
   */
  async batchDeletePermissions(ids: string[]): Promise<ApiResponse<void>> {
    return await http.delete('/permissions/batch', { data: { ids } });
  }

  /**
   * 验证权限代码唯一性
   */
  async validatePermissionCode(code: string, excludeId?: string): Promise<ApiResponse<{ isValid: boolean }>> {
    const params = excludeId ? { code, exclude_id: excludeId } : { code };
    return await http.get('/permissions/validate-code',  params );
  }

  // ==================== 角色管理 ====================

  /**
   * 获取角色列表
   */
  async getRoles(params?: RoleSearchParams): Promise<ApiResponse<PaginationResponse<OptimizedRole>>> {
    return await http.get('/roles/', params);
  }

  /**
   * 创建角色
   */
  async createRole(data: RoleFormData): Promise<ApiResponse<OptimizedRole>> {
    return await http.post('/roles/', data);
  }

  /**
   * 更新角色
   */
  async updateRole(id: string, data: Partial<RoleFormData>): Promise<ApiResponse<OptimizedRole>> {
    return await http.put(`/roles/${id}`, data);
  }

  /**
   * 删除角色
   */
  async deleteRole(id: string): Promise<ApiResponse<void>> {
    return await http.delete(`/roles/${id}`);
  }

  /**
   * 批量更新角色状态
   */
  async batchUpdateRoles(ids: string[], data: { status?: string }): Promise<ApiResponse<void>> {
    return await http.put('/roles/batch', { ids, data });
  }

  /**
   * 批量删除角色
   */
  async batchDeleteRoles(ids: string[]): Promise<ApiResponse<void>> {
    return await http.delete('/roles/batch', { data: { ids } });
  }

  /**
   * 为角色分配权限
   */
  async assignPermissionsToRole(roleId: string, permissionIds: string[]): Promise<ApiResponse<void>> {
    return await http.post(`/roles/${roleId}/permissions`, { permission_ids: permissionIds });
  }

  /**
   * 移除角色权限
   */
  async removePermissionsFromRole(roleId: string, permissionIds: string[]): Promise<ApiResponse<void>> {
    return await http.delete(`/roles/${roleId}/permissions`, { data: { permission_ids: permissionIds } });
  }

  /**
   * 获取角色权限
   */
  async getRolePermissions(roleId: string): Promise<ApiResponse<FlatPermission[]>> {
    return await http.get(`/roles/${roleId}/permissions`);
  }

  /**
   * 更新角色权限
   */
  async updateRolePermissions(roleId: string, permissionIds: string[]): Promise<ApiResponse<void>> {
    return await http.put(`/roles/${roleId}/permissions`, { permission_ids: permissionIds });
  }

  // ==================== 用户权限管理 ====================

  /**
   * 为用户分配角色
   */
  async assignUserRoles(userId: string, roleIds: string[]): Promise<ApiResponse<void>> {
    return await http.post(`/users/${userId}/roles`, { role_ids: roleIds });
  }

  /**
   * 移除用户角色
   */
  async removeUserRole(userId: string, roleId: string): Promise<ApiResponse<void>> {
    return await http.delete(`/users/${userId}/roles/${roleId}`);
  }

  /**
   * 获取用户有效权限
   */
  async getUserEffectivePermissions(userId: string): Promise<ApiResponse<UserEffectivePermissions>> {
    return await http.get(`/users/${userId}/permissions`);
  }

  /**
   * 检查用户权限
   */
  async checkUserPermission(userId: string, permissionCode: string, resource?: string): Promise<ApiResponse<PermissionCheckResponse>> {
    const params = resource ? { permission_code: permissionCode, resource } : { permission_code: permissionCode };
    return await http.get(`/users/${userId}/check-permission`, { params });
  }

  /**
   * 批量验证用户权限
   */
  async batchValidateUserPermissions(requests: BatchPermissionCheckRequest[]): Promise<ApiResponse<PermissionCheckResponse[]>> {
    return await http.post('/permissions/batch-check', { requests });
  }

  // ==================== 缓存管理 ====================

  /**
   * 刷新用户权限缓存
   */
  async refreshPermissionCache(userId?: string): Promise<ApiResponse<void>> {
    const data = userId ? { user_id: userId } : {};
    return await http.post('/permissions/refresh-cache', data);
  }

  /**
   * 清空权限缓存
   */
  async clearPermissionCache(): Promise<ApiResponse<void>> {
    return await http.post('/permissions/clear-cache');
  }

  // ==================== 统计和导出 ====================

  /**
   * 获取权限统计信息
   */
  async getPermissionStatistics(): Promise<ApiResponse<any>> {
    return await http.get('/permissions/stats');
  }

  /**
   * 导出角色数据
   */
  async exportRoles(params: { format?: 'excel' | 'csv' } & RoleSearchParams): Promise<ApiResponse<any>> {
    return await http.get('/roles/export', params);
  }

  /**
   * 创建权限审计日志
   */
  async createPermissionAuditLog(data: any): Promise<ApiResponse<void>> {
    return await http.post('/permissions/audit-log', data);
  }
}

// 创建API实例
export const permissionManagementApi = new PermissionManagementApi();
export default permissionManagementApi;