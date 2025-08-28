/**
 * 模拟权限服务
 * 用于开发环境中提供权限数据
 */
import { 
  Permission, 
  FlatPermission, 
  PermissionTreeNode, 
  PermissionGroup,
  PermissionModule,
  PermissionAction,
  PermissionType,
  PermissionStatus
} from '../types/permission';
import { FlatPermission as OptimizedFlatPermission } from '../types/permissionOptimized';
import { PaginatedResponse } from '../types/permission';

// 直接定义权限数据，避免JSON导入问题
const permissionsData = {
  "user": {
    "name": "用户管理",
    "permissions": [
      {
        "id": "user_view",
        "name": "查看用户",
        "code": "user:user:view",
        "description": "查看用户列表和详细信息",
        "module": PermissionModule.USER,
        "resource": "user",
        "action": PermissionAction.VIEW,
        "type": PermissionType.PAGE,
        "status": PermissionStatus.ACTIVE,
        "is_system": true,
        "level": 1,
        "sort_order": 1,
        "created_at": "2024-01-01T00:00:00Z",
        "updated_at": "2024-01-01T00:00:00Z"
      },
      {
        "id": "user_create",
         "name": "创建用户",
         "code": "user:user:create",
         "description": "创建新用户账户",
         "module": PermissionModule.USER,
         "resource": "user",
         "action": PermissionAction.CREATE,
         "type": PermissionType.BUTTON,
         "status": PermissionStatus.ACTIVE,
         "is_system": true,
         "level": 1,
         "sort_order": 2,
         "parent_id": undefined,
         "created_at": "2024-01-01T00:00:00Z",
         "updated_at": "2024-01-01T00:00:00Z"
       }
    ]
  },
  "project": {
    "name": "项目管理",
    "permissions": [
      {
        "id": "project_view",
         "name": "查看项目",
         "code": "project:project:view",
         "description": "查看项目列表和详细信息",
         "module": PermissionModule.PROJECT,
         "resource": "project",
         "action": PermissionAction.VIEW,
         "type": PermissionType.PAGE,
         "status": PermissionStatus.ACTIVE,
         "is_system": true,
         "level": 1,
         "sort_order": 1,
         "parent_id": undefined,
         "created_at": "2024-01-01T00:00:00Z",
         "updated_at": "2024-01-01T00:00:00Z"
       }
    ]
  }
};

const flatPermissionsData: FlatPermission[] = [
  {
    "id": "user_view",
    "name": "查看用户",
    "code": "user:user:view",
    "description": "查看用户列表和详细信息",
    "module": PermissionModule.USER,
    "resource": "user",
    "action": PermissionAction.VIEW,
    "type": PermissionType.PAGE,
    "status": PermissionStatus.ACTIVE,
    "is_system": true,
    "level": 1,
    "sort_order": 1,
    "parent_id": undefined,
    "created_at": "2024-01-01T00:00:00Z",
    "updated_at": "2024-01-01T00:00:00Z"
  },
  {
    "id": "user_create",
    "name": "创建用户",
    "code": "user:user:create",
    "description": "创建新用户账户",
    "module": PermissionModule.USER,
    "resource": "user",
    "action": PermissionAction.CREATE,
    "type": PermissionType.BUTTON,
    "status": PermissionStatus.ACTIVE,
    "is_system": true,
    "level": 1,
    "sort_order": 2,
    "parent_id": undefined,
    "created_at": "2024-01-01T00:00:00Z",
    "updated_at": "2024-01-01T00:00:00Z"
  },
  {
    "id": "project_view",
    "name": "查看项目",
    "code": "project:project:view",
    "description": "查看项目列表和详细信息",
    "module": PermissionModule.PROJECT,
    "resource": "project",
    "action": PermissionAction.VIEW,
    "type": PermissionType.PAGE,
    "status": PermissionStatus.ACTIVE,
    "is_system": true,
    "level": 1,
    "sort_order": 1,
    "parent_id": undefined,
    "created_at": "2024-01-01T00:00:00Z",
    "updated_at": "2024-01-01T00:00:00Z"
  }
];

/**
 * 获取完整权限列表
 */
export const getPermissions = async (): Promise<Permission[]> => {
  // 模拟API延迟
  await new Promise(resolve => setTimeout(resolve, 300))
  
  // 转换为Permission数组
  const permissions: Permission[] = Object.values(permissionsData).flatMap(module => 
    module.permissions.map(p => ({
      ...p,
      parent_id: p.parent_id || undefined,
      creator_id: undefined,
      updater_id: undefined
    }))
  );
  
  return permissions
}

/**
 * 获取扁平化权限列表
 */
export const getFlatPermissions = async (): Promise<FlatPermission[]> => {
  // 模拟API延迟
  await new Promise(resolve => setTimeout(resolve, 300))
  
  return flatPermissionsData as FlatPermission[]
}

/**
 * 获取优化的扁平化权限列表
 */
export const getOptimizedFlatPermissions = async (): Promise<OptimizedFlatPermission[]> => {
  // 模拟API延迟
  await new Promise(resolve => setTimeout(resolve, 300))
  
  return flatPermissionsData as OptimizedFlatPermission[]
}

/**
 * 根据模块获取权限
 */
export const getPermissionsByModule = async (module: string): Promise<Permission[]> => {
  await new Promise(resolve => setTimeout(resolve, 200))
  
  const permissions = await getPermissions()
  return permissions.filter(p => p.module === module)
}

/**
 * 根据资源类型获取权限
 */
export const getPermissionsByResource = async (resource: string): Promise<Permission[]> => {
  await new Promise(resolve => setTimeout(resolve, 200))
  
  const permissions = await getPermissions()
  return permissions.filter(p => p.resource === resource)
}

/**
 * 搜索权限
 */
export const searchPermissions = async (query: string): Promise<Permission[]> => {
  await new Promise(resolve => setTimeout(resolve, 200))
  
  const permissions = await getPermissions()
  const lowerQuery = query.toLowerCase()
  return permissions.filter(p => 
    p.name.toLowerCase().includes(lowerQuery) ||
    p.code.toLowerCase().includes(lowerQuery) ||
    (p.description && p.description.toLowerCase().includes(lowerQuery))
  )
}

/**
 * 获取权限树结构
 */
export const getPermissionTree = async (): Promise<any[]> => {
  await new Promise(resolve => setTimeout(resolve, 300))
  
  const permissions = await getPermissions()
  
  // 按模块分组权限
  const groupedPermissions = permissions.reduce((acc, permission) => {
    const module = permission.module
    if (!acc[module]) {
      acc[module] = []
    }
    acc[module].push(permission)
    return acc
  }, {} as Record<string, any[]>)
  
  // 转换为树结构
  return Object.entries(groupedPermissions).map(([module, permissions]) => ({
    id: module,
    label: getModuleDisplayName(module),
    children: permissions.map(p => ({
      id: p.id,
      label: p.name,
      code: p.code,
      resource: p.resource,
      action: p.action,
      is_system: p.is_system,
      disabled: p.is_system
    }))
  }))
}

/**
 * 获取模块显示名称
 */
function getModuleDisplayName(module: string): string {
  const moduleNames: Record<string, string> = {
    'user_management': '用户管理',
    'role_management': '角色管理',
    'project_management': '项目管理',
    'task_management': '任务管理',
    'defect_management': '缺陷管理',
    'document_management': '文档管理',
    'organization_management': '组织管理',
    'system_management': '系统管理',
    'permission_management': '权限管理',
    'report_management': '报表管理'
  }
  
  return moduleNames[module] || module
}

/**
 * 获取用户权限
 */
export const getUserPermissions = async (userId: string): Promise<Permission[]> => {
  await new Promise(resolve => setTimeout(resolve, 200))
  
  const permissions = await getPermissions()
  
  // 模拟根据用户角色返回不同权限
  // 这里返回基础权限作为示例
  return permissions.filter(p => 
    p.resource !== 'system' && 
    p.resource !== 'permission' && 
    p.action !== 'delete'
  )
}

/**
 * 检查用户是否有指定权限
 */
export const checkUserPermission = async (userId: string, permissionCode: string): Promise<boolean> => {
  await new Promise(resolve => setTimeout(resolve, 100))
  
  const userPermissions = await getUserPermissions(userId)
  return userPermissions.some(p => p.code === permissionCode)
}

/**
 * 获取角色权限
 */
export const getRolePermissions = async (roleId: string): Promise<Permission[]> => {
  await new Promise(resolve => setTimeout(resolve, 200))
  
  const permissions = await getPermissions()
  
  // 模拟不同角色的权限
  const rolePermissionMap: Record<string, string[]> = {
    'admin': permissions.map(p => p.code),
    'manager': permissions.filter(p => p.resource !== 'system' && p.action !== 'manage').map(p => p.code),
    'member': permissions.filter(p => 
      ['project', 'task', 'defect', 'document'].includes(p.resource) && 
      p.action !== 'delete'
    ).map(p => p.code),
    'guest': permissions.filter(p => p.action === 'view').map(p => p.code)
  }
  
  const allowedCodes = rolePermissionMap[roleId] || []
  return permissions.filter(p => allowedCodes.includes(p.code))
}

export default {
  getPermissions,
  getFlatPermissions,
  getOptimizedFlatPermissions,
  getPermissionsByModule,
  getPermissionsByResource,
  searchPermissions,
  getPermissionTree,
  getUserPermissions,
  checkUserPermission,
  getRolePermissions
}