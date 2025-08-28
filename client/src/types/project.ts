/**
 * 项目相关类型定义
 */
import type { User } from './user';
import type { Task } from './task';
import type { Priority } from '@/constants/priority';

/**
 * 项目状态
 */
export type ProjectStatus = 'planning' | 'active' | 'on_hold' | 'completed' | 'cancelled' | 'inactive';

// 导出Priority类型以保持向后兼容
export type { Priority };

/**
 * 项目基本信息
 */
export interface Project {

  id: string; // 统一使用字符串类型，避免大数精度问题
  name: string; // 项目名称
  category?: string; // 项目分类
  description?: string; // 项目描述
  status: ProjectStatus; // 项目状态
  priority: Priority; // 项目优先级
  start_date?: string; // 项目开始时间
  end_date?: string; // 项目结束时间
  is_archived?: boolean; // 项目是否已归档
  department_id?: string; // 项目所属组织ID
  department_name?: string; // 项目所属组织名称
  manager_id?: string; // 项目当前责任人ID
  manager_name?: string; // 项目当前责任人名称
  creator?: User; // 创建者完整信息
  members?: User[]; // 团队成员列表
  tasks?: Task[]; // 任务列表
  created_at: string; // 项目创建时间
  updated_at: string; // 项目更新时间
  version?: number; // 版本号，用于并发控制
  progress?: number;
  budget?: number; // 工时预算（小时）
  ownerId?: string;
  ownerName?: string;
  departmentId?: string;
  departmentName?: string;
  tags?: string[];
  isArchived?: boolean; // 归档状态（兼容字段）
  memberCount?: number;
  taskCount?: number;
  completedTaskCount?: number;
  manager?: User;
}

/**
 * 项目表单数据
 */
export interface ProjectForm {
  name: string;
  description?: string;
  status: ProjectStatus;
  priority: Priority;
  start_date?: string;
  end_date?: string;
  budget?: number; // 工时预算（小时）
  departmentId?: string;
  tags?: string[];
  ownerId?: string; // 项目所有者ID，用于创建和编辑项目时指定项目经理
  memberIds?: string[]; // 成员ID数组，用于创建项目时指定成员
  isArchived?: boolean; // 是否归档
}

/**
 * 项目统计数据
 */
export interface ProjectStats {
  total: number;
  planning: number;
  active: number;
  on_hold: number;
  completed: number;
  cancelled: number;
  inactive: number;
}