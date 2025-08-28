/**
 * Toast桥接工具
 * 连接 toast.ts 工具函数和 CustomToast 组件
 */

import { showSuccess, showError, showWarning, showInfo } from './toast';

// 为window添加$customToast属性的类型声明
declare global {
  interface Window {
    $customToast: any;
  }
}

// 全局 CustomToast 实例
let customToastInstance: any = null;

/**
 * 初始化 CustomToast 实例
 * @param instance CustomToast 组件实例
 */
export const initCustomToast = (instance: any) => {
  customToastInstance = instance;
};

/**
 * 获取 CustomToast 实例
 */
export const getCustomToast = () => {
  if (!customToastInstance) {
    console.warn('CustomToast 实例未初始化');
    return window.$customToast;
  }
  return customToastInstance;
};

/**
 * 显示成功消息
 * @param title 标题
 * @param description 描述（可选）
 * @param options 选项（可选）
 */
export const showSuccessToast = (title: string, description?: string, options = {}) => {
  const toast = getCustomToast();
  if (toast) {
    return toast.success(title, description, options);
  } else {
    showSuccess(title);
    return -1;
  }
};

/**
 * 显示错误消息
 * @param title 标题
 * @param description 描述（可选）
 * @param options 选项（可选）
 */
export const showErrorToast = (title: string, description?: string, options = {}) => {
  const toast = getCustomToast();
  if (toast) {
    return toast.error(title, description, options);
  } else {
    showError(title);
    return -1;
  }
};

/**
 * 显示警告消息
 * @param title 标题
 * @param description 描述（可选）
 * @param options 选项（可选）
 */
export const showWarningToast = (title: string, description?: string, options = {}) => {
  const toast = getCustomToast();
  if (toast) {
    return toast.warning(title, description, options);
  } else {
    showWarning(title);
    return -1;
  }
};

/**
 * 显示信息消息
 * @param title 标题
 * @param description 描述（可选）
 * @param options 选项（可选）
 */
export const showInfoToast = (title: string, description?: string, options = {}) => {
  const toast = getCustomToast();
  if (toast) {
    return toast.info(title, description, options);
  } else {
    showInfo(title);
    return -1;
  }
};

/**
 * 显示自定义消息
 * @param options 选项
 */
export const showCustomToast = (options: any) => {
  const toast = getCustomToast();
  if (toast) {
    return toast.custom(options);
  }
  return -1;
};

/**
 * 清除所有消息
 */
export const clearAllToasts = () => {
  const toast = getCustomToast();
  if (toast) {
    toast.clear();
  }
};

export default {
  initCustomToast,
  getCustomToast,
  showSuccessToast,
  showErrorToast,
  showWarningToast,
  showInfoToast,
  showCustomToast,
  clearAllToasts
};