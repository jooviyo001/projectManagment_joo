/**
 * 角色管理组合式API
 * 重新导出useOptimizedRoleManagement以保持向后兼容性
 */

export { 
  useOptimizedRoleManagement as useRoleManagement,
  roleManagementUtils
} from './useOptimizedRoleManagement';

// 默认导出
export { default } from './useOptimizedRoleManagement';