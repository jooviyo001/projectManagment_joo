/**
 * 通用类型定义
 * 基于OpenAPI规范的通用接口类型
 */

/**
 * API响应接口
 */
export interface ApiResponse<T = any> {
  code: number;
  data: T;
  message: string;
  success: boolean;
  timestamp?: string;
}

/**
 * 分页请求参数接口
 */
export interface PaginationQuery {
  page: number;
  limit: number;
  sort?: string;
  keyword?: string;
  department_name?: string;
  status?: string;
  is_active?: boolean;
  order?: 'asc' | 'desc';
}

/**
 * 分页响应接口
 */
export interface PaginationResult<T> {
  comments: import("@/types/comment").Comment[];
  records: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasMore: boolean;
  hasPrev: boolean;
}

/**
 * 兼容旧版本的分页数据类型
 * @deprecated 请使用 PaginationResult
 */
export interface PaginatedData<T> {
  records: T[];
  total: number;
  page: number;
  limit: number;
  totalPages?: number;
}

/**
 * 兼容旧版本的分页请求参数
 * @deprecated 请使用 PaginationQuery
 */
export interface PaginationParams {
  page?: number;
  limit?: number;
  keyword?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

/**
 * 错误响应接口
 */
export interface ErrorResponse {
  code: number;
  message: string;
  details?: string;
  timestamp: string;
  path?: string;
}

/**
 * 文件上传响应
 */
export interface FileUploadResponse {
  id: string;
  fileName: string;
  originalName: string;
  fileSize: number;
  fileType: string;
  fileUrl: string;
  uploadedAt: string;
}

/**
 * 批量操作请求
 */
export interface BatchRequest<T = string> {
  ids: T[];
}

/**
 * 批量操作响应
 */
export interface BatchResponse {
  success: number;
  failed: number;
  total: number;
  errors?: Array<{
    id: string;
    message: string;
  }>;
}

/**
 * 排序选项
 */
export interface SortOption {
  field: string;
  order: 'asc' | 'desc';
}

/**
 * 搜索参数
 */
export interface SearchParams {
  keyword?: string;
  fields?: string[];
  exact?: boolean;
}

/**
 * 日期范围
 */
export interface DateRange {
  start_date: string;
  end_date: string;
}



/**
 * 统计数据基础接口
 */
export interface BaseStatistics {
  total: number;
  active: number;
  inactive: number;
  createdToday: number;
  createdThisWeek: number;
  createdThisMonth: number;
}

/**
 * 选项接口
 */
export interface Option<T = string> {
  label: string;
  value: T;
  disabled?: boolean;
  description?: string;
}

/**
 * 兼容旧版本的选项类型
 * @deprecated 请使用 Option
 */
export interface SelectOption {
  label: string;
  value: string | number;
  disabled?: boolean;
}

/**
 * 树节点接口
 */
export interface TreeNode<T = any> {
  id: string;
  label: string;
  value?: T;
  children?: TreeNode<T>[];
  disabled?: boolean;
  expanded?: boolean;
  selected?: boolean;
}

/**
 * 兼容旧版本的树形选项类型
 * @deprecated 请使用 TreeNode
 */
export interface TreeOption {
  id: string | number;
  label: string;
  value: string | number;
  children?: TreeOption[];
  disabled?: boolean;
  isLeaf?: boolean;
}

/**
 * 表格列配置
 */
export interface TableColumn {
  key: string;
  title: string;
  dataIndex: string;
  width?: number;
  sortable?: boolean;
  filterable?: boolean;
  fixed?: 'left' | 'right';
  align?: 'left' | 'center' | 'right';
  render?: (value: any, record: any, index: number) => any;
}

/**
 * 表单字段配置
 */
export interface FormField {
  name: string;
  label: string;
  type: 'input' | 'textarea' | 'select' | 'date' | 'datetime' | 'number' | 'password' | 'email' | 'url';
  required?: boolean;
  placeholder?: string;
  options?: Option[];
  rules?: any[];
  disabled?: boolean;
  readonly?: boolean;
}

/**
 * 通知消息
 */
export interface NotificationMessage {
  id: string;
  type: 'info' | 'success' | 'warning' | 'error';
  title: string;
  content: string;
  duration?: number;
  closable?: boolean;
  created_at: string;
}

/**
 * 权限常量
 */
export const PERMISSIONS = {
  // 用户管理
  USER_VIEW: 'user:view',
  USER_CREATE: 'user:create',
  USER_UPDATE: 'user:update',
  USER_DELETE: 'user:delete',
  
  // 项目管理
  PROJECT_VIEW: 'project:view',
  PROJECT_CREATE: 'project:create',
  PROJECT_UPDATE: 'project:update',
  PROJECT_DELETE: 'project:delete',
  PROJECT_MEMBER_MANAGE: 'project:member:manage',
  
  // 任务管理
  TASK_VIEW: 'task:view',
  TASK_CREATE: 'task:create',
  TASK_UPDATE: 'task:update',
  TASK_DELETE: 'task:delete',
  TASK_ASSIGN: 'task:assign',
  
  // 组织管理
  ORG_VIEW: 'org:view',
  ORG_CREATE: 'org:create',
  ORG_UPDATE: 'org:update',
  ORG_DELETE: 'org:delete',
  ORG_MEMBER_MANAGE: 'org:member:manage',
  
  // 系统管理
  SYSTEM_CONFIG: 'system:config',
  SYSTEM_LOG: 'system:log',
  SYSTEM_BACKUP: 'system:backup'
} as const;

/**
 * 用户角色常量
 * @deprecated 角色定义已在 permission.ts 中统一管理
 */
export const USER_ROLES = {
  ADMIN: 'admin',
  MANAGER: 'manager',
  MEMBER: 'member',

} as const;

/**
 * 状态常量
 */
export const STATUS = {
  ACTIVE: 'active',
  INACTIVE: 'inactive',
  PENDING: 'pending',
  ARCHIVED: 'archived',
  DELETED: 'deleted'
} as const;

/**
 * HTTP状态码
 */
export const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  NO_CONTENT: 204,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  INTERNAL_SERVER_ERROR: 500
} as const;

/**
 * 日期时间格式
 */
export const DATE_FORMATS = {
  DATE: 'YYYY-MM-DD',
  DATETIME: 'YYYY-MM-DD HH:mm:ss',
  TIME: 'HH:mm:ss',
  MONTH: 'YYYY-MM',
  YEAR: 'YYYY'
} as const;

/**
 * 文件类型
 */
export const FILE_TYPES = {
  IMAGE: ['jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp'],
  DOCUMENT: ['pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'txt'],
  ARCHIVE: ['zip', 'rar', '7z', 'tar', 'gz'],
  VIDEO: ['mp4', 'avi', 'mov', 'wmv', 'flv', 'mkv'],
  AUDIO: ['mp3', 'wav', 'flac', 'aac', 'ogg']
} as const;

/**
 * 文件大小限制（字节）
 */
export const FILE_SIZE_LIMITS = {
  AVATAR: 2 * 1024 * 1024, // 2MB
  IMAGE: 5 * 1024 * 1024, // 5MB
  DOCUMENT: 10 * 1024 * 1024, // 10MB
  VIDEO: 100 * 1024 * 1024, // 100MB
  DEFAULT: 10 * 1024 * 1024 // 10MB
} as const;