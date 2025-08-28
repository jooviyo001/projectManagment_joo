/**
 * 用户设置API服务
 * 管理用户的各种设置选项
 */
import { http } from '@/utils/http';
import type { ApiResponse } from '@/types/common';
import type { NotificationSettings, LanguageSettings, ExportOptions } from '@/types/settings';

/**
 * 获取通知设置
 * @returns 通知设置
 */
export async function getNotificationSettings(): Promise<ApiResponse<NotificationSettings>> {
  return await http.get('/users/notification-settings');
}

/**
 * 更新通知设置
 * @param settings 通知设置
 * @returns 更新结果
 */
export async function updateNotificationSettings(settings: NotificationSettings): Promise<ApiResponse<null>> {
  return await http.put('/users/notification-settings', settings);
}

/**
 * 获取语言设置
 * @returns 语言设置
 */
export async function getLanguageSettings(): Promise<ApiResponse<LanguageSettings>> {
  return await http.get('/users/language-settings');
}

/**
 * 更新语言设置
 * @param settings 语言设置
 * @returns 更新结果
 */
export async function updateLanguageSettings(settings: LanguageSettings): Promise<ApiResponse<null>> {
  return await http.put('/users/language-settings', settings);
}

/**
 * 导出用户数据
 */
export const exportUserData = (options: ExportOptions): Promise<ApiResponse<Blob>> => {
  return http.post('/api/settings/export', options, {
    responseType: 'blob'
  });
};

// 设置API对象
export const settingsApi = {
  getNotificationSettings,
  updateNotificationSettings,
  getLanguageSettings,
  updateLanguageSettings,
  exportUserData
};

export default settingsApi;