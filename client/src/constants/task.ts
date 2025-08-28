/**
 * 任务管理相关常量定义
 */

import { TaskStatus, TaskType } from '@/types/task';
import { Priority, PRIORITY_OPTIONS, getPriorityLabel, getPriorityColor, getPriorityTagType } from '@/constants/priority';

// 使用统一的优先级类型
export type TaskPriority = Priority;

// 任务状态配置
export const TASK_STATUS_OPTIONS = [
  { label: '待办', value: TaskStatus.TODO },
  { label: '进行中', value: TaskStatus.IN_PROGRESS },
  { label: '审核中', value: TaskStatus.REVIEW },
  { label: '已完成', value: TaskStatus.DONE },
  { label: '已取消', value: TaskStatus.CANCELLED }
];

// 任务状态映射
export const TASK_STATUS_MAP: Record<TaskStatus, string> = {
  [TaskStatus.ALL]: '全部',
  [TaskStatus.TODO]: '待办',
  [TaskStatus.IN_PROGRESS]: '进行中',
  [TaskStatus.REVIEW]: '审核中',
  [TaskStatus.DONE]: '已完成',
  [TaskStatus.CANCELLED]: '已取消'
};

// 任务状态颜色映射
export const TASK_STATUS_COLOR_MAP: Record<TaskStatus, string> = {
  [TaskStatus.ALL]: '#909399',
  [TaskStatus.TODO]: '#909399', // 灰色
  [TaskStatus.IN_PROGRESS]: '#E6A23C', // 橙色
  [TaskStatus.REVIEW]: '#409EFF', // 蓝色
  [TaskStatus.DONE]: '#67C23A', // 绿色
  [TaskStatus.CANCELLED]: '#F56C6C' // 红色
};

// 任务状态标签类型映射
export const TASK_STATUS_TAG_TYPE_MAP: Record<TaskStatus, string> = {
  [TaskStatus.ALL]: 'info',
  [TaskStatus.TODO]: 'info',
  [TaskStatus.IN_PROGRESS]: 'warning',
  [TaskStatus.REVIEW]: 'primary',
  [TaskStatus.DONE]: 'success',
  [TaskStatus.CANCELLED]: 'danger'
};

// 工具函数
export const getTaskStatusLabel = (status: TaskStatus): string => {
  return TASK_STATUS_MAP[status] || status;
};

export const getTaskStatusColor = (status: TaskStatus): string => {
  return TASK_STATUS_COLOR_MAP[status] || '#909399';
};

export const getTaskStatusTagType = (status: TaskStatus): string => {
  return TASK_STATUS_TAG_TYPE_MAP[status] || 'info';
};

// 任务类型选项
export const TASK_TYPE_OPTIONS = [
  { label: '功能开发', value: TaskType.FEATURE },
  { label: '缺陷修复', value: TaskType.BUG },
  { label: '改进', value: TaskType.IMPROVEMENT },
  { label: '文档', value: TaskType.DOCUMENTATION },
  { label: '其他', value: TaskType.OTHER }
];

// 任务类型映射
export const TASK_TYPE_MAP: Record<TaskType, string> = {
  [TaskType.FEATURE]: '功能开发',
  [TaskType.BUG]: '缺陷修复',
  [TaskType.IMPROVEMENT]: '改进',
  [TaskType.DOCUMENTATION]: '文档',
  [TaskType.OTHER]: '其他'
};

// 任务类型颜色映射
export const TASK_TYPE_COLOR_MAP: Record<TaskType, string> = {
  [TaskType.FEATURE]: '#409EFF', // 蓝色
  [TaskType.BUG]: '#F56C6C', // 红色
  [TaskType.IMPROVEMENT]: '#67C23A', // 绿色
  [TaskType.DOCUMENTATION]: '#E6A23C', // 橙色
  [TaskType.OTHER]: '#909399' // 灰色
};

// 任务类型标签类型映射
export const TASK_TYPE_TAG_TYPE_MAP: Record<TaskType, string> = {
  [TaskType.FEATURE]: 'primary',
  [TaskType.BUG]: 'danger',
  [TaskType.IMPROVEMENT]: 'success',
  [TaskType.DOCUMENTATION]: 'warning',
  [TaskType.OTHER]: 'info'
};

// 任务类型工具函数
export const getTaskTypeLabel = (type: TaskType): string => {
  return TASK_TYPE_MAP[type] || type;
};

export const getTaskTypeColor = (type: TaskType): string => {
  return TASK_TYPE_COLOR_MAP[type] || '#909399';
};

export const getTaskTypeTagType = (type: TaskType): string => {
  return TASK_TYPE_TAG_TYPE_MAP[type] || 'info';
};

// 导出统一的优先级常量和工具函数
export {
  PRIORITY_OPTIONS as TASK_PRIORITY_OPTIONS,
  getPriorityLabel as getTaskPriorityLabel,
  getPriorityColor as getTaskPriorityColor,
  getPriorityTagType as getTaskPriorityTagType
};

// 任务优先级常量（保持向后兼容）
export const TASK_PRIORITY = {
  LOW: 'low' as TaskPriority,
  MEDIUM: 'medium' as TaskPriority,
  HIGH: 'high' as TaskPriority,
  URGENT: 'urgent' as TaskPriority
} as const;