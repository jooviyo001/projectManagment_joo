/**
 * 项目管理相关常量定义
 */

import { ProjectStatus } from '@/types/project';
import { PRIORITY_OPTIONS, PRIORITY_MAP, PRIORITY_COLOR_MAP, PRIORITY_TAG_TYPE_MAP, getPriorityLabel, getPriorityColor, getPriorityTagType } from '@/constants/priority';
import type { Priority } from '@/constants/priority';

// 项目状态配置
export const PROJECT_STATUS_OPTIONS = [
  { label: '计划中', value: 'planning' as ProjectStatus },
  { label: '进行中', value: 'active' as ProjectStatus },
  { label: '暂停', value: 'on_hold' as ProjectStatus },
  { label: '已完成', value: 'completed' as ProjectStatus },
  { label: '已取消', value: 'cancelled' as ProjectStatus },
  { label: '已停用', value: 'inactive' as ProjectStatus }
];

// 项目状态映射
export const PROJECT_STATUS_MAP: Record<ProjectStatus, string> = {
  planning: '计划中',
  active: '进行中',
  on_hold: '暂停',
  completed: '已完成',
  cancelled: '已取消',
  inactive: '已停用'
};

// 项目状态颜色映射
export const PROJECT_STATUS_COLOR_MAP: Record<ProjectStatus, string> = {
  planning: '#909399', // 灰色
  active: '#409EFF', // 蓝色
  on_hold: '#E6A23C', // 橙色
  completed: '#67C23A', // 绿色
  cancelled: '#F56C6C', // 红色
  inactive: '#C0C4CC' // 浅灰色
};

// 项目状态标签类型映射
export const PROJECT_STATUS_TAG_TYPE_MAP: Record<ProjectStatus, string> = {
  planning: 'info',
  active: 'primary',
  on_hold: 'warning',
  completed: 'success',
  cancelled: 'danger',
  inactive: 'info'
};

// 工具函数
export const getProjectStatusLabel = (status: ProjectStatus): string => {
  return PROJECT_STATUS_MAP[status] || status;
};

export const getProjectStatusColor = (status: ProjectStatus): string => {
  return PROJECT_STATUS_COLOR_MAP[status] || '#909399';
};

export const getProjectStatusTagType = (status: ProjectStatus): string => {
  return PROJECT_STATUS_TAG_TYPE_MAP[status] || 'info';
};

// 项目状态常量
export const PROJECT_STATUS = {
  PLANNING: 'planning' as ProjectStatus,
  ACTIVE: 'active' as ProjectStatus,
  ON_HOLD: 'on_hold' as ProjectStatus,
  COMPLETED: 'completed' as ProjectStatus,
  CANCELLED: 'cancelled' as ProjectStatus,
  INACTIVE: 'inactive' as ProjectStatus
} as const;

// 导出统一的优先级常量和工具函数
export {
  PRIORITY_OPTIONS as PROJECT_PRIORITY_OPTIONS,
  PRIORITY_MAP as PROJECT_PRIORITY_MAP,
  PRIORITY_COLOR_MAP as PROJECT_PRIORITY_COLOR_MAP,
  PRIORITY_TAG_TYPE_MAP as PROJECT_PRIORITY_TAG_TYPE_MAP,
  getPriorityLabel as getProjectPriorityLabel,
  getPriorityColor as getProjectPriorityColor,
  getPriorityTagType as getProjectPriorityTagType
};

// 导出Priority类型
export type { Priority as ProjectPriority };