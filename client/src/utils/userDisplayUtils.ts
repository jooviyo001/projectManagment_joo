import type { User } from '@/types/user';

/**
 * 用户显示相关的工具函数
 */

// 预定义的头像颜色
export const AVATAR_COLORS = [
  '#3b82f6', '#ef4444', '#10b981', '#f59e0b', '#8b5cf6',
  '#06b6d4', '#84cc16', '#f97316', '#ec4899', '#6366f1',
  '#14b8a6', '#eab308', '#dc2626', '#059669', '#7c3aed'
];

/**
 * 根据用户名生成头像颜色
 * @param name 用户名
 * @returns 颜色值
 */
export function generateAvatarColor(name: string): string {
  if (!name) return AVATAR_COLORS[0];
  
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

/**
 * 获取头像样式对象
 * @param name 用户名
 * @param hasRealAvatar 是否有真实头像
 * @returns 样式对象
 */
export function getAvatarStyle(name: string, hasRealAvatar: boolean = false) {
  if (hasRealAvatar) {
    return {};
  }
  
  return {
    '--avatar-bg-color': generateAvatarColor(name)
  };
}

/**
 * 获取用户显示名称
 * @param user 用户对象
 * @returns 显示名称
 */
export function getUserDisplayName(user: User | null | undefined): string {
  if (!user) return '';
  return user.name || user.username || '';
}

/**
 * 获取用户头像首字母
 * @param user 用户对象或名称
 * @returns 首字母
 */
export function getUserInitial(user: User | string | null | undefined): string {
  if (!user) return 'U';
  
  const name = typeof user === 'string' ? user : getUserDisplayName(user);
  return name.charAt(0).toUpperCase() || 'U';
}

/**
 * 角色标签映射
 */
export const ROLE_LABELS: Record<string, string> = {
  // 标准用户角色
  super_admin: '超级管理员',
  admin: '系统管理员',
  manager: '管理者',
  member: '普通成员',
  user: '普通用户',
  guest: '访客',

};

/**
 * 角色标签类型映射
 */
export const ROLE_TAG_TYPES: Record<string, string> = {
  // 标准用户角色
  super_admin: 'danger', // 超级管理员
  admin: 'danger', // 系统管理员
  manager: 'warning', // 管理者
  member: 'success', // 普通成员
  user: 'info', // 普通用户
  guest: 'info', // 访客

};

/**
 * 获取角色显示标签
 * @param role 角色代码
 * @returns 角色显示名称
 */
export function getRoleLabel(role: string): string {
  return ROLE_LABELS[role] || role;
}

/**
 * 获取角色标签类型
 * @param role 角色代码
 * @returns 标签类型
 */
export function getRoleTagType(role: string): string {
  return ROLE_TAG_TYPES[role] || 'info';
}

/**
 * 检查用户是否有真实头像
 * @param user 用户对象
 * @returns 是否有真实头像
 */
export function hasRealAvatar(user: User | null | undefined): boolean {
  return !!(user?.avatar && user.avatar.trim());
}

/**
 * 获取用户头像URL
 * @param user 用户对象
 * @returns 头像URL或空字符串
 */
export function getUserAvatarUrl(user: User | null | undefined): string {
  return user?.avatar || '';
}

/**
 * 用户显示配置接口
 */
export interface UserDisplayConfig {
  avatarSize?: number;
  showRole?: boolean;
  showDepartment?: boolean;
  compact?: boolean;
  vertical?: boolean;
  avatarOnly?: boolean;
  roleTagSize?: 'large' | 'default' | 'small';
  roleTagEffect?: 'dark' | 'light' | 'plain';
}

/**
 * 默认用户显示配置
 */
export const DEFAULT_USER_DISPLAY_CONFIG: UserDisplayConfig = {
  avatarSize: 32,
  showRole: true,
  showDepartment: false,
  compact: false,
  vertical: false,
  avatarOnly: false,
  roleTagSize: 'small',
  roleTagEffect: 'light'
};

/**
 * 合并用户显示配置
 * @param config 自定义配置
 * @returns 合并后的配置
 */
export function mergeUserDisplayConfig(config: Partial<UserDisplayConfig> = {}): UserDisplayConfig {
  return { ...DEFAULT_USER_DISPLAY_CONFIG, ...config };
}