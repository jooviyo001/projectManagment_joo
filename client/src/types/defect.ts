/**
 * 缺陷管理相关类型定义
 */

import type { ExtendedPriority } from '../constants/priority';

// 注意：DefectPriority 已移至统一的优先级定义中
// 请使用 constants/priority 中的 ExtendedPriority 类型


/**
 * 缺陷严重程度枚举
 */
export type DefectSeverity = 'trivial' | 'minor' | 'major' | 'important' | 'critical' | 'urgent' | 'blocker';

/**
 * 缺陷状态枚举
 */
export type DefectStatus = 'new' | 'assigned' | 'in_progress' | 'resolved' | 'verified' | 'closed' | 'reopened';

/**
 * 缺陷类型枚举
 */
export type DefectType = 'bug' | 'ui_bug' | 'performance' | 'security' | 'compatibility';

/**
 * 缺陷来源枚举
 */
export type DefectSource = 'testing' | 'production' | 'code_review' | 'user_feedback' | 'monitoring';

/**
 * 缺陷对象
 */
export interface Defect {
  id: string;
  title: string;
  description: string;
  type: DefectType;
  priority: ExtendedPriority;
  severity: DefectSeverity;
  status: DefectStatus;
  source: DefectSource;
  parent_id?: string;
  
  // 关联信息
  project_id?: string;
  project_name?: string;
  module_id?: string;
  module_name?: string;
  component_id?: string;
  component_name?: string;
  
  // 人员信息
  reporter_id: string;
  reporter_name: string;
  reporter_avatar?: string;
  assignee_id?: string;
  assignee_name?: string;
  assignee_avatar?: string;
  handler_id?: string;
  handler_name?: string;
  handler_avatar?: string;
  verifier_id?: string;
  verifier_name?: string;
  verifier_avatar?: string;
  
  // 环境信息
  environment?: string;
  version?: string;
  browser?: string;
  os?: string;
  
  // 复现信息
  steps_to_reproduce?: string[] | string;
  expected_result?: string;
  actual_result?: string;
  resolution?: string;
  
  // 附件信息
  attachments?: DefectAttachment[];
  
  // 时间信息
  reported_at: string;
  assigned_at?: string;
  resolved_at?: string;
  verified_at?: string;
  closed_at?: string;
  due_date?: string | null;
  
  // 统计信息
  estimated_hours?: number;
  actual_hours?: number;
  
  // 关联缺陷
  related_defects?: string[];
  duplicate_of?: string;
  
  // 标签
  tags?: string[];
  
  // 审计信息
  created_at: string;
  updated_at: string;
  creator_id: string;
  updater_id: string;
}

/**
 * 缺陷附件
 */
export interface DefectAttachment {
  id: string;
  defect_id: string;
  file_name: string;
  file_size: number;
  file_type: string;
  file_url: string;

  uploaded_by: string;
  uploaded_at: string;
}

/**
 * 缺陷评论
 */
export interface DefectComment {
  id: string;
  defect_id: string;
  content: string;
  author_id: string;
  author_name?: string; // 作者姓名，可选以兼容不同数据格式
  author_avatar?: string;
  created_at: string;
  updated_at?: string;
  is_internal: boolean; // 是否为内部评论
}

/**
 * 缺陷状态流转记录
 */
export interface DefectStatusHistory {
  id: string;
  defect_id: string;
  from_status: DefectStatus;
  to_status: DefectStatus;
  reason?: string;
  operator_id: string;
  operator_name: string;
  operator_avatar?: string;
  operated_at: string;
  comment?: string;
}

/**
 * 缺陷表单数据
 */
export interface DefectFormType {
  id?: string; // 可选，创建时由后端生成
  title: string;
  description: string;
  type: DefectType;
  priority: ExtendedPriority;
  severity: DefectSeverity;
  source: DefectSource;
  project_id?: string;
  module_id?: string;
  assignee_id?: string;
  reporter_id: string;
  reporter_name?: string;
  handler_id?: string | null;
  handler_name?: string;
  verifier_id?: string | null;
  environment?: string;
  version?: string;
  browser?: string;
  os?: string;
  steps_to_reproduce?: string[] | string;
  attachments?: DefectAttachment[];
  status?: DefectStatus;
  resolution?: string;
  expected_result?: string;
  actual_result?: string;
  due_date?: string | null;
  estimated_hours?: number;
  tags?: string[];
}

/**
 * 缺陷表单数据别名（用于API接口）
 */
export type DefectForm = DefectFormType;

/**
 * 创建缺陷请求类型
 */
export interface CreateDefectRequest {
  title: string;
  description: string;
  type: DefectType;
  priority: ExtendedPriority;
  severity: DefectSeverity;
  source: DefectSource;
  reporter_id: string;
  project_id?: string;
  module_id?: string;
  assignee_id?: string;
  handler_id?: string;
  handler_name?: string;
  verifier_id?: string;
  environment?: string;
  version?: string;
  browser?: string;
  os?: string;
  steps_to_reproduce?: string[] | string;
  expected_result?: string;
  actual_result?: string;
  due_date?: string | null;
  estimated_hours?: number;
  tags?: string[];
}

/**
 * 更新缺陷请求类型
 */
export interface UpdateDefectRequest {
  title?: string;
  description?: string;
  type?: DefectType;
  priority?: ExtendedPriority;
  severity?: DefectSeverity;
  source?: DefectSource;
  project_id?: string;
  module_id?: string;
  assignee_id?: string;
  reporter_id?: string;
  handler_id?: string | null;
  handler_name?: string;
  verifier_id?: string | null;
  environment?: string;
  version?: string;
  browser?: string;
  os?: string;
  steps_to_reproduce?: string[] | string;
  expected_result?: string;
  actual_result?: string;
  resolution?: string;
  status?: DefectStatus;
  due_date?: string | null;
  estimated_hours?: number;
  tags?: string[];
}

/**
 * 缺陷过滤条件
 */
export interface DefectFilter {
  keyword?: string;
  status?: DefectStatus | DefectStatus[]; // 支持单个状态值或状态数组
  priority?: ExtendedPriority[];
  severity?: DefectSeverity[];
  type?: DefectType[];
  source?: DefectSource[];
  project_id?: string;
  assignee_id?: string;
  reporterId?: string;
  handler_id?: string;
  verifier_id?: string;
  verifier_name?: string;
  dateRange?: [string, string];
  tags?: string[];
}

/**
 * 缺陷统计数据
 */
export interface DefectStatistics {
  total: number;
  byStatus: Record<DefectStatus, number>;
  byPriority: Record<ExtendedPriority, number>;
  bySeverity: Record<DefectSeverity, number>;
  byType: Record<DefectType, number>;
  bySource: Record<DefectSource, number>;
  openDefects: number;
  resolvedDefects: number;
  overdueDefects: number;
  myDefects: number;
  myReportedDefects: number;
  avgResolutionTime: number; // 平均解决时间（小时）
  resolutionRate: number; // 解决率（百分比）
}



/**
 * 缺陷趋势数据
 */
export interface DefectTrend {
  date: string;
  opened: number;
  resolved: number;
  closed: number;
  total: number;
}