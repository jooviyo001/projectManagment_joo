/**
 * 组织相关类型定义
 */
import type { User } from './user';

/**
 * 组织类型
 */
export type OrganizationType = 'company' | 'department' | 'team' | 'group';

/**
 * 组织状态
 */
export type OrganizationStatus = 'active' | 'inactive' | 'archived';

/**
 * 组织基本信息
 */
export interface Organization {
  id: number | string;
  name: string;
  code: string; // 组织编码
  type: OrganizationType; // 组织类型
  parentId?: number | string; // 父级组织ID
  parent?: Organization; // 父级组织
  parentName?: string; // 父级组织名称
  children?: Organization[]; // 子级组织
  managerId?: number | string; // 当前责任人ID
  manager?: User; // 当前责任人
  managerName?: string; // 当前责任人姓名
  description?: string; // 描述
  level: number; // 层级，从1开始
  path?: string; // 组织路径
  sort: number; // 排序
  status: OrganizationStatus; // 状态
  memberCount: number; // 成员数量
  childCount?: number; // 子组织数量
  isRoot?: boolean; // 是否为根组织
  address?: string; // 地址
  phone?: string; // 电话
  email?: string; // 邮箱
  website?: string; // 网站
  created_at: string;
  updated_at: string;
  parent_id?: number | string;
  parent_name?: string;
  manager_id?: number | string;
  manager_name?: string;
  member_count?: number;
  child_count?: number;
  is_active?: boolean;
}

/**
 * 组织表单数据
 */
export interface OrganizationForm {
  name: string;
  code: string;
  type: OrganizationType;
  parentId?: string | null;
  managerId?: string | null;
  description?: string;
  sort: number;
  status: OrganizationStatus;
  address?: string;
  phone?: string;
  email?: string;
  website?: string;
  establishedDate?: string;
  legalRepresentative?: string;
  businessLicense?: string;
  taxNumber?: string;
  bankAccount?: string;
  bankName?: string;
}

/**
 * 组织树节点
 */
export interface OrganizationTreeNode extends Organization {
  children: OrganizationTreeNode[];
  isLeaf?: boolean;
}