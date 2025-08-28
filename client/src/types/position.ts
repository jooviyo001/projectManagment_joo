// 职位相关类型定义

// 职位基础信息
export interface Position {
  id: string | number;
  name: string;                    // 职位名称
  code?: string | null;            // 职位编码
  level?: string | null;           // 职位级别
  description?: string;            // 职位描述
  requirements?: string;           // 任职要求
  responsibilities?: string;       // 工作职责
  is_active: boolean;              // 状态（API返回字段）
  organization_id?: string | number | null; // 所属组织ID
  organization_name?: string | null; // 所属组织名称
  department_id?: string | number | null; // 所属部门ID（兼容后端字段）
  department?: string | null;      // 所属部门名称
  created_at: string;              // 创建时间（API返回字段）
  updated_at: string;              // 更新时间（API返回字段）
  user_count?: number;             // 用户数量
  createdBy?: string;             // 创建人
  updatedBy?: string;             // 更新人
  // 兼容性字段（用于组件显示）
  status?: 'active' | 'inactive';  // 状态（组件使用）
}

// 职位搜索参数
export interface PositionSearchParams {
  name?: string;                   // 职位名称
  department?: string;             // 部门
  level?: string;                  // 级别
  status?: string;                 // 状态
  page?: number;                   // 页码
  limit?: number;                  // 每页数量
}

// 职位创建/更新参数
export interface PositionFormData {
  name: string;
  code?: string;
  department_name?: string;
  organization_name?: string;
  level: string;
  description?: string;
  requirements?: string;
  responsibilities?: string;
  status: 'active' | 'inactive';
  department_id?: string | number;
  organization_id?: string | number;
}

// 职位级别选项
export const POSITION_LEVELS = [
  { label: '初级', value: 'junior' },
  { label: '中级', value: 'middle' },
  { label: '高级', value: 'senior' },
  { label: '专家', value: 'expert' },
  { label: '主管', value: 'supervisor' },
  { label: '经理', value: 'manager' },
  { label: '总监', value: 'director' }
];

// 职位状态选项
export const POSITION_STATUS = [
  { label: '启用', value: 'active' },
  { label: '禁用', value: 'inactive' }
];

// 部门选项（可以根据实际情况调整）
export const DEPARTMENTS = [
  { label: '技术部', value: 'tech' },
  { label: '产品部', value: 'product' },
  { label: '设计部', value: 'design' },
  { label: '运营部', value: 'operation' },
  { label: '市场部', value: 'marketing' },
  { label: '销售部', value: 'sales' },
  { label: '人事部', value: 'hr' },
  { label: '财务部', value: 'finance' },
  { label: '行政部', value: 'admin' }
];