/**
 * 消息提示工具函数
 */
import { ElMessage, ElMessageBox } from 'element-plus';
import { ComponentInternalInstance, getCurrentInstance } from 'vue';

// 获取当前组件实例
const useCurrentInstance = () => {
  const instance = getCurrentInstance();
  if (!instance) {
    console.warn('useCurrentInstance() 只能在 setup 函数中调用');
    return null;
  }
  return instance;
};

/**
 * 显示成功消息
 * @param message 消息内容
 * @param title 标题（可选）
 */
export const showSuccess = (message: string, title?: string) => {
  ElMessage({
    type: 'success',
    message: message,
    showClose: true,
    duration: 3000
  });
};

/**
 * 显示错误消息
 * @param message 消息内容
 * @param title 标题（可选）
 */
export const showError = (message: string, title?: string) => {
  ElMessage({
    type: 'error',
    message: message,
    showClose: true,
    duration: 5000
  });
};

/**
 * 显示警告消息
 * @param message 消息内容
 * @param title 标题（可选）
 */
export const showWarning = (message: string, title?: string) => {
  ElMessage({
    type: 'warning',
    message: message,
    showClose: true,
    duration: 4000
  });
};

/**
 * 显示信息消息
 * @param message 消息内容
 * @param title 标题（可选）
 */
export const showInfo = (message: string, title?: string) => {
  ElMessage({
    type: 'info',
    message: message,
    showClose: true,
    duration: 3000
  });
};

/**
 * 显示成功消息弹窗
 * @param message 消息内容
 * @param title 标题
 */
export const showSuccessAlert = (message: string, title = '成功') => {
  return ElMessageBox.alert(message, title, {
    type: 'success',
    confirmButtonText: '确定'
  });
};

/**
 * 显示错误消息弹窗
 * @param message 消息内容
 * @param title 标题
 */
export const showErrorAlert = (message: string, title = '错误') => {
  return ElMessageBox.alert(message, title, {
    type: 'error',
    confirmButtonText: '确定'
  });
};

/**
 * 显示警告消息弹窗
 * @param message 消息内容
 * @param title 标题
 */
export const showWarningAlert = (message: string, title = '警告') => {
  return ElMessageBox.alert(message, title, {
    type: 'warning',
    confirmButtonText: '确定'
  });
};

/**
 * 显示确认弹窗
 * @param message 消息内容
 * @param title 标题
 * @param confirmButtonText 确认按钮文本
 * @param cancelButtonText 取消按钮文本
 */
export const showConfirm = (
  message: string,
  title = '确认',
  confirmButtonText = '确定',
  cancelButtonText = '取消'
) => {
  return ElMessageBox.confirm(message, title, {
    confirmButtonText,
    cancelButtonText,
    type: 'warning'
  });
};

/**
 * 显示错误消息提示
 * @param message 消息内容
 * @param title 标题（可选）
 */
export const showErrorToast = (message: string, title?: string) => {
  showError(message);
};

/**
 * 显示成功消息提示
 * @param message 消息内容
 * @param title 标题（可选）
 */
export const showSuccessToast = (message: string, title?: string) => {
  showSuccess(message);
};

/**
 * 显示警告消息提示
 * @param message 消息内容
 * @param title 标题（可选）
 */
export const showWarningToast = (message: string, title?: string) => {
  showWarning(message);
};

/**
 * 显示信息消息提示
 * @param message 消息内容
 * @param title 标题（可选）
 */
export const showInfoToast = (message: string, title?: string) => {
  showInfo(message);
};

export default {
  showSuccess,
  showError,
  showWarning,
  showInfo,
  showSuccessAlert,
  showErrorAlert,
  showWarningAlert,
  showConfirm,
  showErrorToast,
  showSuccessToast,
  showWarningToast,
  showInfoToast
};