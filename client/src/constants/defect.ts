/**
 * 缺陷管理相关常量定义
 */

import type { DefectStatus, DefectSeverity, DefectType, DefectSource } from '@/types/defect';
import { ExtendedPriority, EXTENDED_PRIORITY_OPTIONS, getExtendedPriorityLabel, getExtendedPriorityColor, getExtendedPriorityTagType } from '@/constants/priority';

// 使用统一的扩展优先级类型
export type DefectPriority = ExtendedPriority;

// 缺陷状态配置
export const DEFECT_STATUS_OPTIONS = [
  { label: '新建', value: 'new' as DefectStatus },
  { label: '已分配', value: 'assigned' as DefectStatus },
  { label: '处理中', value: 'in_progress' as DefectStatus },
  { label: '已解决', value: 'resolved' as DefectStatus },
  { label: '已验证', value: 'verified' as DefectStatus },
  { label: '已关闭', value: 'closed' as DefectStatus },
  { label: '重新打开', value: 'reopened' as DefectStatus }
];

// 缺陷状态映射
export const DEFECT_STATUS_MAP: Record<DefectStatus, string> = {
  new: '新建',
  assigned: '已分配',
  in_progress: '处理中',
  resolved: '已解决',
  verified: '已验证',
  closed: '已关闭',
  reopened: '重新打开'
};

// 缺陷状态颜色映射
export const DEFECT_STATUS_COLOR_MAP: Record<DefectStatus, string> = {
  new: '#909399', // 灰色
  assigned: '#E6A23C', // 橙色
  in_progress: '#409EFF', // 蓝色
  resolved: '#67C23A', // 绿色
  verified: '#67C23A', // 绿色
  closed: '#909399', // 灰色
  reopened: '#F56C6C' // 红色
};

// 缺陷状态标签类型映射
export const DEFECT_STATUS_TAG_TYPE_MAP: Record<DefectStatus, string> = {
  new: 'info',
  assigned: 'warning',
  in_progress: 'primary',
  resolved: 'success',
  verified: 'success',
  closed: 'info',
  reopened: 'danger'
};

// 使用统一的优先级配置
export const DEFECT_PRIORITY_OPTIONS = EXTENDED_PRIORITY_OPTIONS;
export const getDefectPriorityLabel = getExtendedPriorityLabel;
export const getDefectPriorityColor = getExtendedPriorityColor;
export const getDefectPriorityTagType = getExtendedPriorityTagType;

// 缺陷优先级常量（保持向后兼容）
export const DEFECT_PRIORITY = {
  LOWEST: 'lowest' as DefectPriority,
  LOW: 'low' as DefectPriority,
  MEDIUM: 'medium' as DefectPriority,
  HIGH: 'high' as DefectPriority,
  URGENT: 'urgent' as DefectPriority,
  CRITICAL: 'critical' as DefectPriority
} as const;

// 缺陷严重程度配置
export const DEFECT_SEVERITY_OPTIONS = [
  { label: '轻微', value: 'trivial' as DefectSeverity },
  { label: '次要', value: 'minor' as DefectSeverity },
  { label: '主要', value: 'major' as DefectSeverity },
  { label: '重要', value: 'important' as DefectSeverity },
  { label: '严重', value: 'critical' as DefectSeverity },
  { label: '紧急', value: 'urgent' as DefectSeverity },
  { label: '阻塞', value: 'blocker' as DefectSeverity }
];

export const DEFECT_SEVERITY_MAP: Record<DefectSeverity, string> = {
  trivial: '轻微',
  minor: '次要',
  major: '主要',
  important: '重要',
  critical: '严重',
  urgent: '紧急',
  blocker: '阻塞'
};

// 缺陷严重程度颜色映射
export const DEFECT_SEVERITY_COLOR_MAP: Record<DefectSeverity, string> = {
  trivial: '#909399', // 灰色
  minor: '#67C23A', // 绿色
  major: '#E6A23C', // 橙色
  important: '#409EFF', // 蓝色
  critical: '#F56C6C', // 红色
  urgent: '#F56C6C', // 红色
  blocker: '#F56C6C' // 红色
};

export const DEFECT_SEVERITY_TAG_TYPE_MAP: Record<DefectSeverity, string> = {
  trivial: 'info',
  minor: 'success',
  major: 'warning',
  important: 'primary',
  critical: 'danger',
  urgent: 'danger',
  blocker: 'danger'
}

// 缺陷类型配置
export const DEFECT_TYPE_OPTIONS = [
  { label: '功能缺陷', value: 'bug' as DefectType },
  { label: '界面缺陷', value: 'ui_bug' as DefectType },
  { label: '性能问题', value: 'performance' as DefectType },
  { label: '安全问题', value: 'security' as DefectType },
  { label: '兼容性问题', value: 'compatibility' as DefectType }
];

export const DEFECT_TYPE_MAP: Record<DefectType, string> = {
  bug: '功能缺陷',
  ui_bug: '界面缺陷',
  performance: '性能问题',
  security: '安全问题',
  compatibility: '兼容性问题'
};

// 缺陷类型颜色映射
export const DEFECT_TYPE_COLOR_MAP: Record<DefectType, string> = {
  bug: '#F56C6C', // 红色
  ui_bug: '#E6A23C', // 橙色
  performance: '#409EFF', // 蓝色
  security: '#F56C6C', // 红色
  compatibility: '#67C23A' // 绿色
};

export const DEFECT_TYPE_TAG_TYPE_MAP: Record<DefectType, string> = {
  bug: 'danger',
  ui_bug: 'warning',
  performance: 'primary',
  security: 'danger',
  compatibility: 'success'
};

// 缺陷来源颜色映射
export const DEFECT_SOURCE_COLOR_MAP: Record<DefectSource, string> = {
  testing: '#409EFF', // 蓝色
  production: '#F56C6C', // 红色
  code_review: '#E6A23C', // 橙色
  user_feedback: '#909399', // 灰色
  monitoring: '#E6A23C' // 橙色
};

// 缺陷来源配置
export const DEFECT_SOURCE_OPTIONS = [
  { label: '测试发现', value: 'testing' as DefectSource },
  { label: '生产环境', value: 'production' as DefectSource },
  { label: '代码审查', value: 'code_review' as DefectSource },
  { label: '用户反馈', value: 'user_feedback' as DefectSource },
  { label: '监控告警', value: 'monitoring' as DefectSource }
];

export const DEFECT_SOURCE_MAP: Record<DefectSource, string> = {
  testing: '测试发现',
  production: '生产环境',
  code_review: '代码审查',
  user_feedback: '用户反馈',
  monitoring: '监控告警'
};

export const DEFECT_SOURCE_TAG_TYPE_MAP: Record<DefectSource, string> = {
  testing: 'primary',
  production: 'danger',
  code_review: 'warning',
  user_feedback: 'info',
  monitoring: 'warning'
};

// 工具函数
export const getDefectStatusLabel = (status: DefectStatus): string => {
  return DEFECT_STATUS_MAP[status] || status;
};

export const getDefectStatusColor = (status: DefectStatus): string => {
  return DEFECT_STATUS_COLOR_MAP[status] || '#909399';
};

export const getDefectStatusTagType = (status: DefectStatus): string => {
  return DEFECT_STATUS_TAG_TYPE_MAP[status] || 'info';
};

export const getDefectSeverityLabel = (severity: DefectSeverity): string => {
  return DEFECT_SEVERITY_MAP[severity] || severity;
};

export const getDefectSeverityColor = (severity: DefectSeverity): string => {
  return DEFECT_SEVERITY_COLOR_MAP[severity] || '#909399';
};

export const getDefectSeverityTagType = (severity: DefectSeverity): string => {
  return DEFECT_SEVERITY_TAG_TYPE_MAP[severity] || 'info';
};

export const getDefectTypeLabel = (type: DefectType): string => {
  return DEFECT_TYPE_MAP[type] || type;
};

export const getDefectTypeColor = (type: DefectType): string => {
  return DEFECT_TYPE_COLOR_MAP[type] || '#909399';
};

export const getDefectTypeTagType = (type: DefectType): string => {
  return DEFECT_TYPE_TAG_TYPE_MAP[type] || 'info';
};

export const getDefectSourceLabel = (source: DefectSource): string => {
  return DEFECT_SOURCE_MAP[source] || source;
};

export const getDefectSourceColor = (source: DefectSource): string => {
  return DEFECT_SOURCE_COLOR_MAP[source] || '#909399';
};

export const getDefectSourceTagType = (source: DefectSource): string => {
  return DEFECT_SOURCE_TAG_TYPE_MAP[source] || 'info';
};

// 严重程度权重（用于排序）
export const DEFECT_SEVERITY_WEIGHT: Record<DefectSeverity, number> = {
  trivial: 1,
  minor: 2,
  major: 3,
  important: 4,
  critical: 5,
  urgent: 6,
  blocker: 7
};

// 严重程度比较函数
export const compareDefectSeverity = (a: DefectSeverity, b: DefectSeverity): number => {
  return DEFECT_SEVERITY_WEIGHT[b] - DEFECT_SEVERITY_WEIGHT[a]; // 降序排列
};