/**
 * 任务工具函数
 * 提供任务相关的工具函数
 */
import { showSuccess } from './toast';
import { getCurrentUser } from './auth';
import { TaskStatus, TaskType } from '../types/task';
import { Priority, PRIORITY } from '../constants/priority';
import type { Task } from '../types/task';
import type { Project } from '../types/project';

/**
 * 获取任务状态显示文本
 * @param status 任务状态
 * @returns 状态显示文本
 */
export const getTaskStatusText = (status: TaskStatus): string => {
  const statusMap: Record<TaskStatus, string> = {
    [TaskStatus.ALL]: '全部',
    [TaskStatus.TODO]: '待处理',
    [TaskStatus.IN_PROGRESS]: '进行中',
    [TaskStatus.REVIEW]: '审核中',
    [TaskStatus.DONE]: '已完成',
    [TaskStatus.CANCELLED]: '已取消'

  };
  return statusMap[status] || '未知状态';
};

/**
 * 获取任务优先级显示文本
 * @param priority 任务优先级
 * @returns 优先级显示文本
 */
export const getTaskPriorityText = (priority: Priority): string => {
  const priorityMap: Record<string, string> = {
    [PRIORITY.LOW]: '低',
    [PRIORITY.MEDIUM]: '中',
    [PRIORITY.HIGH]: '高',
    [PRIORITY.URGENT]: '紧急'
  };
  return priorityMap[priority] || '未知优先级';
};

/**
 * 获取任务类型显示文本
 * @param type 任务类型
 * @returns 类型显示文本
 */
export const getTaskTypeText = (type: TaskType): string => {
  const typeMap: Record<TaskType, string> = {
    [TaskType.FEATURE]: '功能',
    [TaskType.BUG]: '缺陷',
    [TaskType.IMPROVEMENT]: '改进',
    [TaskType.DOCUMENTATION]: '文档',
    [TaskType.OTHER]: '其他'
  };
  return typeMap[type] || '未知类型';
};

/**
 * 检查当前用户是否是任务的当前责任人
 * @param task 任务对象
 * @returns 是否是当前责任人
 */
export const isTaskAssignee = async (task: Task): Promise<boolean> => {
  const currentUser = await getCurrentUser();
  return task.assignee?.id === currentUser.id;
};

/**
 * 检查当前用户是否是任务的报告人
 * @param task 任务对象
 * @returns 是否是报告人
 */
export const isTaskReporter = async (task: Task): Promise<boolean> => {
  const currentUser = await getCurrentUser();
  return task.reporter?.id === currentUser.id;

};

/**
 * 检查任务是否已过期
 * @param task 任务对象
 * @returns 是否已过期
 */
export const isTaskOverdue = (task: Task): boolean => {
  if (!task.due_date) return false;
  const due_date = new Date(task.due_date);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return due_date < today && task.status !== TaskStatus.DONE;
};

/**
 * 计算任务完成百分比
 * @param task 任务对象
 * @returns 完成百分比
 */
export const calculateTaskProgress = (task: Task): number => {
  switch (task.status) {
    case TaskStatus.TODO:
      return 0;
    case TaskStatus.IN_PROGRESS:
      return 50;
    case TaskStatus.REVIEW:
      return 80;
    case TaskStatus.DONE:
      return 100;
    default:
      return 0;
  }
};

/**
 * 显示任务操作成功消息
 * @param message 消息内容
 */
export const showTaskOperationSuccess = (message: string): void => {
  showSuccess(message);
};

/**
 * 格式化任务时间估算
 * @param hours 小时数
 * @returns 格式化后的时间字符串
 */
export const formatTaskHours = (hours?: number): string => {
  if (hours === undefined || hours === null) return '未设置';
  if (hours < 1) return `${Math.round(hours * 60)} 分钟`;
  return `${hours} 小时`;
};

/**
 * 获取项目中的任务统计信息
 * @param tasks 任务列表
 * @returns 任务统计信息
 */
export const getTaskStats = (tasks: Task[]): Record<string, number> => {
  const stats = {
    total: tasks.length,
    todo: 0,
    inProgress: 0,
    review: 0,
    done: 0
  };

  tasks.forEach(task => {
    switch (task.status) {
      case TaskStatus.TODO:
        stats.todo++;
        break;
      case TaskStatus.IN_PROGRESS:
        stats.inProgress++;
        break;
      case TaskStatus.REVIEW:
        stats.review++;
        break;
      case TaskStatus.DONE:
        stats.done++;
        break;
    }
  });

  return stats;
};

export default {
  getTaskStatusText,
  getTaskPriorityText,
  getTaskTypeText,
  isTaskAssignee,
  isTaskReporter,
  isTaskOverdue,
  calculateTaskProgress,
  showTaskOperationSuccess,
  formatTaskHours,
  getTaskStats
};