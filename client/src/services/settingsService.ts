/**
 * 设置服务层
 * 处理设置相关的业务逻辑
 */

import type { 
  NotificationSettings, 
  LanguageSettings, 
  Settings,
  SettingsUpdateRequest,
  ExportOptions 
} from '@/types/settings';
import { 
  DEFAULT_SETTINGS, 
  DEFAULT_NOTIFICATION_SETTINGS, 
  DEFAULT_LANGUAGE_SETTINGS 
} from '@/constants/settings';
import { settingsApi } from '@/api/settings';

/**
 * 获取通知设置
 */
export async function getNotificationSettings(): Promise<NotificationSettings> {
  try {
    const response = await settingsApi.getNotificationSettings();
    return response.data ?? DEFAULT_NOTIFICATION_SETTINGS;
  } catch (error) {
    console.error('获取通知设置失败:', error);
    return DEFAULT_NOTIFICATION_SETTINGS;
  }
}

/**
 * 更新通知设置
 */
export async function updateNotificationSettings(
  settings: Partial<NotificationSettings>
): Promise<NotificationSettings> {
  try {
    // 获取当前设置并合并新设置
    const currentSettings = await getNotificationSettings();
    const mergedSettings: NotificationSettings = { ...currentSettings, ...settings };
    
    const response = await settingsApi.updateNotificationSettings(mergedSettings);
    // 更新成功后返回合并后的设置
    return mergedSettings;
  } catch (error) {
    console.error('更新通知设置失败:', error);
    throw error;
  }
}

/**
 * 获取语言设置
 */
export async function getLanguageSettings(): Promise<LanguageSettings> {
  try {
    const response = await settingsApi.getLanguageSettings();
    return response.data ?? DEFAULT_LANGUAGE_SETTINGS;
  } catch (error) {
    console.error('获取语言设置失败:', error);
    return DEFAULT_LANGUAGE_SETTINGS;
  }
}

/**
 * 更新语言设置
 */
export async function updateLanguageSettings(
  settings: Partial<LanguageSettings>
): Promise<LanguageSettings> {
  try {
    // 获取当前设置并合并新设置
    const currentSettings = await getLanguageSettings();
    const mergedSettings: LanguageSettings = { ...currentSettings, ...settings };
    
    const response = await settingsApi.updateLanguageSettings(mergedSettings);
    // 更新成功后返回合并后的设置
    return mergedSettings;
  } catch (error) {
    console.error('更新语言设置失败:', error);
    throw error;
  }
}

/**
 * 导出用户数据
 */
export async function exportUserData(options: ExportOptions): Promise<Blob> {
  try {
    const response = await settingsApi.exportUserData(options);
    return response.data;
  } catch (error) {
    console.error('导出用户数据失败:', error);
    throw error;
  }
}

/**
 * 获取完整设置
 */
export async function getAllSettings(): Promise<Settings> {
  try {
    const [notification, language] = await Promise.all([
      getNotificationSettings(),
      getLanguageSettings(),
    ]);

    return {
      ...DEFAULT_SETTINGS,
      notification,
      language,
    };
  } catch (error) {
    console.error('获取完整设置失败:', error);
    return DEFAULT_SETTINGS;
  }
}

/**
 * 批量更新设置
 */
export async function updateSettings(
  updates: SettingsUpdateRequest[]
): Promise<Settings> {
  try {
    const promises = updates.map(async (update) => {
      switch (update.section) {
        case 'notification':
          return updateNotificationSettings(update.data as Partial<NotificationSettings>);
        case 'language':
          return updateLanguageSettings(update.data as Partial<LanguageSettings>);
        default:
          throw new Error(`不支持的设置分组: ${update.section}`);
      }
    });

    await Promise.all(promises);
    return getAllSettings();
  } catch (error) {
    console.error('批量更新设置失败:', error);
    throw error;
  }
}

/**
 * 重置设置到默认值
 */
export async function resetSettings(sections?: Array<keyof Settings>): Promise<Settings> {
  try {
    const sectionsToReset = sections || ['notification', 'language'];
    const updates: SettingsUpdateRequest[] = sectionsToReset.map((section) => ({
      section,
      data: DEFAULT_SETTINGS[section],
    }));

    return updateSettings(updates);
  } catch (error) {
    console.error('重置设置失败:', error);
    throw error;
  }
}

/**
 * 验证设置数据
 */
export function validateSettings(settings: Partial<Settings>): boolean {
  try {
    // 验证通知设置
    if (settings.notification) {
      const required = ['system', 'email', 'sms', 'projectUpdates', 'taskAssignments', 'taskDeadlines', 'comments'];
      for (const key of required) {
        if (typeof settings.notification[key as keyof NotificationSettings] !== 'boolean') {
          return false;
        }
      }
    }

    // 验证语言设置
    if (settings.language) {
      if (typeof settings.language.language !== 'string' || !settings.language.language.trim()) {
        return false;
      }
    }

    return true;
  } catch (error) {
    console.error('验证设置数据失败:', error);
    return false;
  }
}

/**
 * 获取设置变更历史
 */
export async function getSettingsHistory(): Promise<any[]> {
  try {
    // 这里可以调用相应的API获取设置变更历史
    // 暂时返回空数组
    return [];
  } catch (error) {
    console.error('获取设置历史失败:', error);
    return [];
  }
}