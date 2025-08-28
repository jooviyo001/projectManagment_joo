// 集中式导航配置与类型定义
export interface NavItem {
  key: string;
  label: string;
  path?: string;
  icon?: string; // 对应 @element-plus/icons-vue 组件名
  permission?: string; // 与 store.getters.hasPermission 对应
  children?: NavItem[];
  divider?: boolean;
  guestAccess?: boolean; // 是否允许游客访问
}

export const navItems: NavItem[] = [
  { key: 'dashboard', label: '仪表盘', path: '/dashboard', icon: 'Grid', guestAccess: true },

  {
    key: 'projects',
    label: '项目管理',
    path: '/projects',
    icon: 'Folder',
    permission: 'project:read',
  },

  {
    key: 'tasks',
    label: '任务管理',
    icon: 'Document',
    permission: 'task:read',
    children: [
      { key: 'tasks-list', label: '任务列表', path: '/tasks', icon: 'Document' },
      { key: 'task-board', label: '个人任务', path: '/task-board', icon: 'Tickets' },
    ],
  },

  {
    key: 'defects',
    label: '缺陷管理',
    icon: 'Warning',
    permission: 'defect:read',
    children: [
      { key: 'defects-list', label: '缺陷列表', path: '/defects', icon: 'List' },
      { key: 'defects-personal', label: '个人缺陷', path: '/personal-defects', icon: 'User' },
    ],
  },

  {
    key: 'documents',
    label: '文档管理',
    path: '/documents',
    icon: 'Files',
    permission: 'document:read',
  },

  { key: 'divider-system', label: '', divider: true },

  {
    key: 'users',
    label: '用户管理',
    path: '/users',
    icon: 'User',
    permission: 'user:read',
  },
  {
    key: 'organization',
    label: '组织管理',
    path: '/organization',
    icon: 'OfficeBuilding',
    permission: 'organization:read',
  },
  {
    key: 'positions',
    label: '职位管理',
    path: '/positions',
    icon: 'Briefcase',
    permission: 'position:read',
  },
  {
    key: 'roles',
    label: '角色管理',
    path: '/roles',
    icon: 'Lock',
    permission: 'role:read',
  },
  {
    key: 'permissions',
    label: '权限管理',
    path: '/permissions',
    icon: 'Key',
    permission: 'permission:read',
  },

  { key: 'divider-other', label: '', divider: true },

  { key: 'about', label: '关于系统', path: '/about', icon: 'InfoFilled' },
];