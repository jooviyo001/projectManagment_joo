import { reactive, computed, watch } from 'vue';
import type { ComputedRef, WatchStopHandle } from 'vue';

/**
 * 表单验证工具
 * 提供表单验证相关的功能
 */

// 验证规则类型
export interface ValidationRule {
  required?: boolean;
  message?: string;
  trigger?: 'blur' | 'change' | ['blur', 'change'];
  min?: number;
  max?: number;
  pattern?: RegExp;
  validator?: (rule: any, value: any, callback: (error?: Error) => void) => void;
}

// 验证状态
export type ValidationStatus = 'success' | 'error' | 'validating' | '';

// 验证结果
export interface ValidationResult {
  valid: boolean;
  message?: string;
  field?: string;
}

// 表单字段验证状态
export interface FieldValidationState {
  status: ValidationStatus;
  message: string;
}

// 表单验证状态
export interface FormValidationState {
  [field: string]: FieldValidationState;
}

/**
 * 创建响应式表单验证状态
 * @returns 表单验证状态对象
 */
export function createFormValidation() {
  // 创建响应式表单验证状态
  const validationState = reactive<FormValidationState>({});

  // 表单是否有效的计算属性
  const isValid = computed(() => {
    return Object.values(validationState).every(
      (field) => field.status !== 'error' && field.status !== 'validating'
    );
  });

  /**
   * 设置字段验证状态
   * @param field 字段名
   * @param status 验证状态
   * @param message 验证消息
   */
  function setFieldValidation(
    field: string,
    status: ValidationStatus,
    message: string = ''
  ) {
    if (!validationState[field]) {
      validationState[field] = { status: '', message: '' };
    }
    validationState[field].status = status;
    validationState[field].message = message;
  }

  /**
   * 重置表单验证状态
   */
  function resetValidation() {
    Object.keys(validationState).forEach((field) => {
      setFieldValidation(field, '', '');
    });
  }

  /**
   * 验证表单字段
   * @param field 字段名
   * @param value 字段值
   * @param rules 验证规则
   * @returns 验证结果
   */
  function validateField(
    field: string,
    value: any,
    rules: ValidationRule[]
  ): Promise<ValidationResult> {
    setFieldValidation(field, 'validating', '');

    return new Promise((resolve) => {
      // 如果没有规则，则验证通过
      if (!rules || rules.length === 0) {
        setFieldValidation(field, 'success', '');
        resolve({ valid: true, field });
        return;
      }

      // 执行验证
      for (const rule of rules) {
        // 必填验证
        if (rule.required && (value === undefined || value === null || value === '')) {
          const message = rule.message || `${field} 是必填项`;
          setFieldValidation(field, 'error', message);
          resolve({ valid: false, message, field });
          return;
        }

        // 最小长度验证
        if (rule.min !== undefined && value && value.length < rule.min) {
          const message = rule.message || `${field} 长度不能小于 ${rule.min}`;
          setFieldValidation(field, 'error', message);
          resolve({ valid: false, message, field });
          return;
        }

        // 最大长度验证
        if (rule.max !== undefined && value && value.length > rule.max) {
          const message = rule.message || `${field} 长度不能大于 ${rule.max}`;
          setFieldValidation(field, 'error', message);
          resolve({ valid: false, message, field });
          return;
        }

        // 正则表达式验证
        if (rule.pattern && value && !rule.pattern.test(value)) {
          const message = rule.message || `${field} 格式不正确`;
          setFieldValidation(field, 'error', message);
          resolve({ valid: false, message, field });
          return;
        }

        // 自定义验证器
        if (rule.validator) {
          try {
            rule.validator(rule, value, (error?: Error) => {
              if (error) {
                setFieldValidation(field, 'error', error.message);
                resolve({ valid: false, message: error.message, field });
              } else {
                setFieldValidation(field, 'success', '');
                resolve({ valid: true, field });
              }
            });
            return; // 等待异步验证器完成
          } catch (error) {
            const message = error instanceof Error ? error.message : '验证失败';
            setFieldValidation(field, 'error', message);
            resolve({ valid: false, message, field });
            return;
          }
        }
      }

      // 所有规则验证通过
      setFieldValidation(field, 'success', '');
      resolve({ valid: true, field });
    });
  }

  /**
   * 验证整个表单
   * @param formData 表单数据
   * @param rules 验证规则
   * @returns 验证结果
   */
  async function validateForm(
    formData: Record<string, any>,
    rules: Record<string, ValidationRule[]>
  ): Promise<ValidationResult[]> {
    const results: ValidationResult[] = [];

    for (const field in rules) {
      if (Object.prototype.hasOwnProperty.call(rules, field)) {
        const result = await validateField(field, formData[field], rules[field]);
        results.push(result);

        if (!result.valid) {
          // 如果有字段验证失败，可以选择是否继续验证其他字段
          // 这里选择继续验证所有字段
        }
      }
    }

    return results;
  }

  /**
   * 监听表单数据变化自动验证
   * @param formData 表单数据
   * @param rules 验证规则
   * @param options 选项
   * @returns 停止监听函数
   */
  function watchFormValidation(
    formData: Record<string, any>,
    rules: Record<string, ValidationRule[]>,
    options: { immediate?: boolean; deep?: boolean } = {}
  ): WatchStopHandle {
    return watch(
      formData,
      async (newValue) => {
        for (const field in rules) {
          if (Object.prototype.hasOwnProperty.call(rules, field)) {
            // 找出触发条件为 change 的规则
            const changeRules = rules[field].filter(
              (rule) =>
                rule.trigger === 'change' ||
                (Array.isArray(rule.trigger) && rule.trigger.includes('change'))
            );

            if (changeRules.length > 0) {
              await validateField(field, newValue[field], changeRules);
            }
          }
        }
      },
      { immediate: options.immediate || false, deep: options.deep || true }
    );
  }

  return {
    validationState,
    isValid,
    validateField,
    validateForm,
    setFieldValidation,
    resetValidation,
    watchFormValidation,
  };
}

// 常用验证规则
export const validationRules = {
  required: (message = '此项为必填项'): ValidationRule => ({
    required: true,
    message,
    trigger: ['blur', 'change'],
  }),
  email: (message = '请输入有效的电子邮箱'): ValidationRule => ({
    pattern: /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/,
    message,
    trigger: 'blur',
  }),
  phone: (message = '请输入有效的手机号码'): ValidationRule => ({
    pattern: /^1[3-9]\d{9}$/,
    message,
    trigger: 'blur',
  }),
  url: (message = '请输入有效的URL'): ValidationRule => ({
    pattern: /^(https?:\/\/)?([\da-z.-]+)\.([a-z.]{2,6})([/\w .-]*)*\/?$/,
    message,
    trigger: 'blur',
  }),
  minLength: (min: number, message?: string): ValidationRule => ({
    min,
    message: message || `长度不能小于 ${min} 个字符`,
    trigger: 'blur',
  }),
  maxLength: (max: number, message?: string): ValidationRule => ({
    max,
    message: message || `长度不能超过 ${max} 个字符`,
    trigger: 'blur',
  }),
};

// 导出默认对象
export default {
  createFormValidation,
  validationRules,
};