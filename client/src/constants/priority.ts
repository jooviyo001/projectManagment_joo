/**
 * 通用优先级常量定义
 * 统一项目、任务、缺陷等模块的优先级定义
 */

// 基础优先级类型
export type Priority = 'low' | 'medium' | 'high' | 'urgent';

// 扩展优先级类型（包含缺陷的额外级别）
export type ExtendedPriority = Priority | 'lowest' | 'critical';

// 优先级选项配置
export const PRIORITY_OPTIONS = [
  { label: '低', value: 'low' as Priority },
  { label: '中', value: 'medium' as Priority },
  { label: '高', value: 'high' as Priority },
  { label: '紧急', value: 'urgent' as Priority }
];

// 扩展优先级选项（用于缺陷管理）
export const EXTENDED_PRIORITY_OPTIONS = [
  { label: '最低', value: 'lowest' as ExtendedPriority },
  { label: '低', value: 'low' as ExtendedPriority },
  { label: '中', value: 'medium' as ExtendedPriority },
  { label: '高', value: 'high' as ExtendedPriority },
  { label: '紧急', value: 'urgent' as ExtendedPriority },
  { label: '严重', value: 'critical' as ExtendedPriority }
];

// 优先级标签映射
export const PRIORITY_MAP: Record<Priority, string> = {
  low: '低',
  medium: '中',
  high: '高',
  urgent: '紧急'
};

// 扩展优先级标签映射
export const EXTENDED_PRIORITY_MAP: Record<ExtendedPriority, string> = {
  lowest: '最低',
  low: '低',
  medium: '中',
  high: '高',
  urgent: '紧急',
  critical: '严重'
};

// 优先级颜色映射
export const PRIORITY_COLOR_MAP: Record<Priority, string> = {
  low: '#67C23A', // 绿色
  medium: '#409EFF', // 蓝色
  high: '#E6A23C', // 橙色
  urgent: '#F56C6C' // 红色
};

// 扩展优先级颜色映射
export const EXTENDED_PRIORITY_COLOR_MAP: Record<ExtendedPriority, string> = {
  lowest: '#C0C4CC', // 浅灰色
  low: '#67C23A', // 绿色
  medium: '#409EFF', // 蓝色
  high: '#E6A23C', // 橙色
  urgent: '#F56C6C', // 红色
  critical: '#909399' // 深灰色
};

// 优先级标签类型映射
export const PRIORITY_TAG_TYPE_MAP: Record<Priority, string> = {
  low: 'success',
  medium: 'primary',
  high: 'warning',
  urgent: 'danger'
};

// 扩展优先级标签类型映射
export const EXTENDED_PRIORITY_TAG_TYPE_MAP: Record<ExtendedPriority, string> = {
  lowest: 'info',
  low: 'success',
  medium: 'primary',
  high: 'warning',
  urgent: 'danger',
  critical: 'danger'
};

// 优先级常量
export const PRIORITY = {
  LOW: 'low' as Priority,
  MEDIUM: 'medium' as Priority,
  HIGH: 'high' as Priority,
  URGENT: 'urgent' as Priority
} as const;

// 扩展优先级常量
export const EXTENDED_PRIORITY = {
  LOWEST: 'lowest' as ExtendedPriority,
  LOW: 'low' as ExtendedPriority,
  MEDIUM: 'medium' as ExtendedPriority,
  HIGH: 'high' as ExtendedPriority,
  URGENT: 'urgent' as ExtendedPriority,
  CRITICAL: 'critical' as ExtendedPriority
} as const;

// 工具函数
export const getPriorityLabel = (priority: Priority): string => {
  return PRIORITY_MAP[priority] || priority;
};

export const getExtendedPriorityLabel = (priority: ExtendedPriority): string => {
  return EXTENDED_PRIORITY_MAP[priority] || priority;
};

export const getPriorityColor = (priority: Priority): string => {
  return PRIORITY_COLOR_MAP[priority] || '#909399';
};

export const getExtendedPriorityColor = (priority: ExtendedPriority): string => {
  return EXTENDED_PRIORITY_COLOR_MAP[priority] || '#909399';
};

export const getPriorityTagType = (priority: Priority): string => {
  return PRIORITY_TAG_TYPE_MAP[priority] || 'info';
};

export const getExtendedPriorityTagType = (priority: ExtendedPriority): string => {
  return EXTENDED_PRIORITY_TAG_TYPE_MAP[priority] || 'info';
};

// 优先级排序权重（数值越大优先级越高）
export const PRIORITY_WEIGHT: Record<Priority, number> = {
  low: 1,
  medium: 2,
  high: 3,
  urgent: 4
};

export const EXTENDED_PRIORITY_WEIGHT: Record<ExtendedPriority, number> = {
  lowest: 0,
  low: 1,
  medium: 2,
  high: 3,
  urgent: 4,
  critical: 5
};

// 优先级比较函数
export const comparePriority = (a: Priority, b: Priority): number => {
  return PRIORITY_WEIGHT[b] - PRIORITY_WEIGHT[a]; // 降序排列
};

export const compareExtendedPriority = (a: ExtendedPriority, b: ExtendedPriority): number => {
  return EXTENDED_PRIORITY_WEIGHT[b] - EXTENDED_PRIORITY_WEIGHT[a]; // 降序排列
};