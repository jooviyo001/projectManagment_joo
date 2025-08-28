/**
 * 评论相关类型定义
 */

/**
 * 评论作者信息
 */
export interface CommentAuthor {
  id: string;
  username: string;
  name: string;
  avatar?: string;
}

/**
 * 评论对象
 */
export interface Comment {
  id: string;
  content: string;
  author_id: string;
  author_name?: string; // 兼容旧格式
  author_avatar?: string; // 兼容旧格式
  author?: CommentAuthor; // 新的嵌套author对象
  created_at: string;
  updated_at?: string;
  is_internal?: boolean; // 是否为内部评论
  // 关联对象信息
  target_type: 'defect' | 'task' | 'project'; // 评论目标类型
  target_id: string; // 目标对象ID
  parent_id?: string | null; // 父评论ID，用于回复
  replies?: Comment[]; // 回复列表
}

/**
 * 创建评论请求
 */
export interface CreateCommentRequest {
  content: string;
  target_type: 'defect' | 'task' | 'project';
  target_id: string;
  is_internal?: boolean;
}

/**
 * 更新评论请求
 */
export interface UpdateCommentRequest {
  content: string;
}

/**
 * 评论列表查询参数
 */
export interface CommentListQuery {
  target_type?: 'defect' | 'task' | 'project';
  target_id?: string;
  author_id?: string;
  page?: number;
  limit?: number;
  sort?: 'created_at' | 'updated_at';
  order?: 'asc' | 'desc';
}

/**
 * 评论表单数据
 */
export interface CommentForm {
  content: string;
  is_internal?: boolean;
}