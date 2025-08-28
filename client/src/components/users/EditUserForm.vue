<template>
  <div class="edit-user-form">
    <!-- 基本信息 -->
    <div class="form-section">
      <div class="section-header">
        <div class="section-icon">
          <el-icon><User /></el-icon>
        </div>
        <div class="section-title">
          <h3>基本信息</h3>
          <p>修改用户的基本个人信息</p>
        </div>
      </div>
      
      <el-form
        ref="basicFormRef"
        :model="formData"
        :rules="basicRules"
        label-position="top"
        class="form-content"
        hide-required-asterisk
      >
        <div class="form-grid">
          <el-form-item prop="username" class="form-item">
            <template #label>
              <div class="form-label">
                <el-icon><User /></el-icon>
                <span>用户名</span>
                <span class="required">*</span>
              </div>
            </template>
            <el-input
              v-model="formData.username"
              placeholder="请输入用户名"
              size="large"
              clearable
            />
          </el-form-item>
          
          <el-form-item prop="name" class="form-item">
            <template #label>
              <div class="form-label">
                <el-icon><Avatar /></el-icon>
                <span>真实姓名</span>
                <span class="required">*</span>
              </div>
            </template>
            <el-input
              v-model="formData.name"
              placeholder="请输入真实姓名"
              size="large"
              clearable
            />
          </el-form-item>
        </div>
        
        <div class="form-grid">
          <el-form-item prop="email" class="form-item">
            <template #label>
              <div class="form-label">
                <el-icon><Message /></el-icon>
                <span>邮箱地址</span>
              </div>
            </template>
            <el-input
              v-model="formData.email"
              placeholder="请输入邮箱地址"
              type="email"
              size="large"
              clearable
            />
          </el-form-item>
          
          <el-form-item prop="phone" class="form-item">
            <template #label>
              <div class="form-label">
                <el-icon><Phone /></el-icon>
                <span>联系电话</span>
              </div>
            </template>
            <el-input
              v-model="formData.phone"
              placeholder="请输入联系电话"
              size="large"
              clearable
            />
          </el-form-item>
        </div>
        
        <div class="form-grid">
          <el-form-item prop="position" class="form-item">
            <template #label>
              <div class="form-label">
                <el-icon><Briefcase /></el-icon>
                <span>职位</span>
              </div>
            </template>
            <el-select
              v-model="formData.position"
              placeholder="请选择职位"
              size="large"
              style="width: 100%"
              clearable
              filterable
              @change="handlePositionChange"
            >
              <el-option
                v-for="position in allPositions"
                :key="position"
                :label="position"
                :value="position"
              />
            </el-select>
          </el-form-item>
          
          <div class="form-item"></div>
        </div>
      </el-form>
    </div>
    
    <!-- 角色权限 -->
    <div class="form-section">
      <div class="section-header">
        <div class="section-icon">
          <el-icon><Lock /></el-icon>
        </div>
        <div class="section-title">
          <h3>角色权限</h3>
          <p>修改用户的角色和所属组织</p>
        </div>
      </div>
      
      <el-form
        ref="roleFormRef"
        :model="formData"
        :rules="roleRules"
        label-position="top"
        class="form-content"
        hide-required-asterisk
      >
        <div class="form-grid">
          <el-form-item prop="role" class="form-item">
            <template #label>
              <div class="form-label">
                <el-icon><Star /></el-icon>
                <span>用户角色</span>
                <span class="required">*</span>
              </div>
            </template>
            <el-select
              v-model="formData.role"
              placeholder="请选择用户角色"
              size="large"
              style="width: 100%"
            >
              <el-option label="管理员" value="admin">
                <div class="role-option">
                  <el-icon><Star /></el-icon>
                  <div class="role-content">
                    <span class="role-name">管理员</span>
                    <span class="role-desc">拥有系统所有权限</span>
                  </div>
                </div>
              </el-option>
              <el-option label="项目经理" value="manager">
                <div class="role-option">
                  <el-icon><UserFilled /></el-icon>
                  <div class="role-content">
                    <span class="role-name">项目经理</span>
                    <span class="role-desc">管理项目和团队成员</span>
                  </div>
                </div>
              </el-option>
              <el-option label="成员" value="member">
                <div class="role-option">
                  <el-icon><User /></el-icon>
                  <div class="role-content">
                    <span class="role-name">成员</span>
                    <span class="role-desc">参与项目任务</span>
                  </div>
                </div>
              </el-option>
              <el-option label="用户" value="user">
                <div class="role-option">
                  <el-icon><User /></el-icon>
                  <div class="role-content">
                    <span class="role-name">用户</span>
                    <span class="role-desc">基础用户权限</span>
                  </div>
                </div>
              </el-option>
            </el-select>
          </el-form-item>
          
          <el-form-item prop="department_id" class="form-item">
            <template #label>
              <div class="form-label">
                <el-icon><OfficeBuilding /></el-icon>
                <span>所属组织</span>
              </div>
            </template>
            <el-select
              v-model="formData.department_id"
              placeholder="请选择所属组织"
              size="large"
              style="width: 100%"
              clearable
            >
              <el-option
                v-for="org in organizations"
                :key="org.id"
                :label="org.name"
                :value="org.id"
              >
                <div class="org-option">
                  <el-icon><OfficeBuilding /></el-icon>
                  <span>{{ org.name }}</span>
                </div>
              </el-option>
            </el-select>
          </el-form-item>
        </div>
      </el-form>
    </div>
    
    <!-- 账户状态 -->
    <div class="form-section">
      <div class="section-header">
        <div class="section-icon">
          <el-icon><Setting /></el-icon>
        </div>
        <div class="section-title">
          <h3>账户状态</h3>
          <p>管理用户的账户状态和安全设置</p>
        </div>
      </div>
      
      <el-form
        ref="statusFormRef"
        :model="formData"
        :rules="statusRules"
        label-position="top"
        class="form-content"
        hide-required-asterisk
      >
        <div class="form-grid password-grid">
          <el-form-item prop="status" class="form-item status-item">
            <template #label>
              <div class="form-label">
                <el-icon><CircleCheck /></el-icon>
                <span>账户状态</span>
              </div>
            </template>
            <el-select
              v-model="formData.status"
              placeholder="请选择账户状态"
              size="large"
              style="width: 100%"
            >
              <el-option label="启用" value="active">
                <div class="status-option active">
                  <el-icon><CircleCheck /></el-icon>
                  <div class="status-content">
                    <span class="status-name">启用</span>
                    <span class="status-desc">用户可以正常登录使用</span>
                  </div>
                </div>
              </el-option>
              <el-option label="禁用" value="inactive">
                <div class="status-option inactive">
                  <el-icon><CircleClose /></el-icon>
                  <div class="status-content">
                    <span class="status-name">禁用</span>
                    <span class="status-desc">用户无法登录系统</span>
                  </div>
                </div>
              </el-option>
            </el-select>
          </el-form-item>
          
          <el-form-item prop="newPassword" class="form-item password-item">
            <template #label>
              <div class="form-label">
                <el-icon><Lock /></el-icon>
                <span>新密码</span>
              </div>
            </template>
            <div class="password-input-group">
              <el-input
                v-model="formData.newPassword"
                type="password"
                placeholder="请输入新密码（留空则不修改）"
                show-password
                size="large"
                clearable
                class="password-input"
              />
              <el-button
                type="primary"
                size="large"
                @click="generatePassword"
                class="generate-btn"
              >
                <el-icon><Key /></el-icon>
                生成密码
              </el-button>
            </div>
            <div class="password-tip" v-if="formData.newPassword">
              <el-icon><InfoFilled /></el-icon>
              <span>密码长度至少6位，建议包含数字、字母和特殊字符</span>
            </div>
          </el-form-item>
          

        </div>
      </el-form>
    </div>
    
    <!-- 操作按钮 -->
    <div class="form-actions">
      <el-button size="large" @click="handleCancel">
        <el-icon><Close /></el-icon>
        取消
      </el-button>
      <el-button
        type="primary"
        size="large"
        :loading="loading"
        @click="handleSubmit"
      >
        <el-icon v-if="!loading"><Edit /></el-icon>
        更新用户
      </el-button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, watch, computed, onMounted, nextTick } from 'vue'
import {
  User,
  UserFilled,
  Avatar,
  Message,
  Phone,
  Briefcase,
  OfficeBuilding,
  Lock,
  Star,
  Setting,
  CircleCheck,
  CircleClose,
  Key,
  Close,
  Edit,
  InfoFilled
} from '@element-plus/icons-vue'
import type { FormInstance } from 'element-plus'
import type { UserForm } from '@/types'
import type { Organization } from '@/types/organization'
import { 
  allPositions, 
  loadPositionsFromAPI
} from '@/utils/positionUtils'

// 简化的组织类型，用于筛选功能
interface SimpleOrganization {
  id: string | number;
  name: string;
}

// 定义Props
interface Props {
  modelValue: UserForm
  organizations: SimpleOrganization[]
  loading: boolean
}

// 定义事件
interface Emits {
  'update:modelValue': [value: UserForm]
  submit: [formData: Partial<UserForm>]
  cancel: []
  'reset-password': []
}

const props = defineProps<Props>()
const emit = defineEmits<Emits>()

const basicFormRef = ref<FormInstance>()
const roleFormRef = ref<FormInstance>()
const statusFormRef = ref<FormInstance>()

// 表单数据
const formData = reactive<UserForm>({ ...props.modelValue })

// 处理职位变化
const handlePositionChange = (value: string) => {
  // 职位变化处理，仅使用API职位数据
  console.log('[EditUserForm] 职位选择:', value)
}

// 监听modelValue变化
watch(() => props.modelValue, (newVal) => {
  Object.assign(formData, newVal)
}, { deep: true, immediate: true })

// 监听formData变化，同步到父组件
watch(formData, (newVal) => {
  emit('update:modelValue', { ...newVal })
}, { deep: true })

// 表单验证规则
const basicRules = {
  username: [
    { required: true, message: '请输入用户名', trigger: 'blur' },
    { min: 3, max: 20, message: '用户名长度在 3 到 20 个字符', trigger: 'blur' },
    { pattern: /^[a-zA-Z0-9_]+$/, message: '用户名只能包含字母、数字和下划线', trigger: 'blur' }
  ],
  name: [
    { required: true, message: '请输入真实姓名', trigger: 'blur' },
    { min: 2, max: 10, message: '姓名长度在 2 到 10 个字符', trigger: 'blur' }
  ],
  email: [
    { type: 'email', message: '请输入正确的邮箱格式', trigger: 'blur' }
  ],
  phone: [
    {
      pattern: /^1[3-9]\d{9}$/,
      message: '请输入正确的手机号格式',
      trigger: 'blur'
    }
  ]
}

const roleRules = {
  role: [
    { required: true, message: '请选择用户角色', trigger: 'change' }
  ]
}

const statusRules = {
  newPassword: [
    { min: 6, message: '密码长度至少6位', trigger: 'blur' }
  ]
}

// 生成随机密码
const generatePassword = () => {
  const lowercase = 'abcdefghijklmnopqrstuvwxyz'
  const uppercase = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
  const numbers = '0123456789'
  const symbols = '!@#$%^&*()_+-=[]{}|;:,.<>?'
  
  // 确保密码包含每种字符类型
  let password = ''
  password += lowercase[Math.floor(Math.random() * lowercase.length)]
  password += uppercase[Math.floor(Math.random() * uppercase.length)]
  password += numbers[Math.floor(Math.random() * numbers.length)]
  password += symbols[Math.floor(Math.random() * symbols.length)]
  
  // 填充剩余长度（总长度12位）
  const allChars = lowercase + uppercase + numbers + symbols
  for (let i = password.length; i < 12; i++) {
    password += allChars[Math.floor(Math.random() * allChars.length)]
  }
  
  // 打乱密码字符顺序
  password = password.split('').sort(() => Math.random() - 0.5).join('')
  
  formData.newPassword = password
  // 不自动填充确认密码，让用户手动输入确认
}

// 事件处理
const handleCancel = () => {
  emit('cancel')
}

const handleSubmit = async () => {
  try {
    // 验证所有表单
    await Promise.all([
      basicFormRef.value?.validate(),
      roleFormRef.value?.validate(),
      statusFormRef.value?.validate()
    ])
    
    // 构建更新数据
    const updated_ata = { ...formData }
    
    // 如果有输入新密码，则包含在更新数据中
    if (formData.newPassword) {
      updated_ata.password = formData.newPassword
    }
    
    // 清理不需要的字段
    delete updated_ata.newPassword
    
    emit('submit', updated_ata)
  } catch (error) {
    console.error('表单验证失败:', error)
    // 自动滚动到第一个错误字段
    scrollToFirstError()
  }
}

// 滚动到第一个错误字段
const scrollToFirstError = () => {
  nextTick(() => {
    const errorElement = document.querySelector('.el-form-item.is-error')
    if (errorElement) {
      errorElement.scrollIntoView({
        behavior: 'smooth',
        block: 'center'
      })
      
      // 聚焦到错误字段的输入框
       const inputElement = errorElement.querySelector('input, textarea, .el-select__wrapper') as HTMLElement
       if (inputElement && typeof inputElement.focus === 'function') {
         setTimeout(() => {
           (inputElement as HTMLInputElement).focus()
         }, 300)
       }
    }
  })
}

// 组件挂载时加载职位数据
onMounted(async () => {
  await loadPositionsFromAPI()
})

// 暴露验证方法给父组件
defineExpose({
  validate: handleSubmit
})
</script>

<style scoped lang="less">
.edit-user-form {
  padding: 24px;
  background: #f8f9fa;
  
  .form-section {
    background: white;
    border-radius: 12px;
    margin-bottom: 20px;
    overflow: hidden;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
    
    .section-header {
      padding: 20px 24px;
      background: linear-gradient(135deg, #f6f8fc 0%, #eef2f7 100%);
      border-bottom: 1px solid #e8ecef;
      display: flex;
      align-items: center;
      gap: 16px;
      
      .section-icon {
        width: 40px;
        height: 40px;
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        border-radius: 10px;
        display: flex;
        align-items: center;
        justify-content: center;
        
        .el-icon {
          font-size: 20px;
          color: white;
        }
      }
      
      .section-title {
        h3 {
          font-size: 16px;
          font-weight: 600;
          color: #2c3e50;
          margin: 0 0 4px 0;
        }
        
        p {
          font-size: 13px;
          color: #6c757d;
          margin: 0;
        }
      }
    }
    
    .form-content {
      padding: 24px;
      
      .form-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 20px;
        margin-bottom: 20px;
        
        &:last-child {
          margin-bottom: 0;
        }
      }
      
      .form-item {
        &.full-width {
          grid-column: 1 / -1;
        }
        
        .form-label {
          display: flex;
          align-items: center;
          gap: 8px;
          margin-bottom: 8px;
          font-size: 14px;
          font-weight: 500;
          color: #374151;
          
          .el-icon {
            font-size: 16px;
            color: #667eea;
          }
          
          .required {
            color: #ef4444;
          }
          
          .el-tag {
            margin-left: auto;
          }
        }
        
        :deep(.el-input) {
          .el-input__wrapper {
            border-radius: 8px;
            box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
            transition: all 0.3s ease;
            
            &:hover:not(.is-disabled) {
              box-shadow: 0 2px 6px rgba(0, 0, 0, 0.15);
            }
            
            &.is-focus {
              box-shadow: 0 0 0 2px rgba(102, 126, 234, 0.2);
            }
            
            &.is-disabled {
              background-color: #f5f7fa;
              border-color: #e4e7ed;
            }
          }
        }
        
        :deep(.el-select) {
          .el-select__wrapper {
            border-radius: 8px;
            box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
            transition: all 0.3s ease;
            
            &:hover {
              box-shadow: 0 2px 6px rgba(0, 0, 0, 0.15);
            }
            
            &.is-focus {
              box-shadow: 0 0 0 2px rgba(102, 126, 234, 0.2);
            }
          }
        }
        
        :deep(.el-cascader) {
          .el-cascader__tags {
            border-radius: 8px;
            box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
            transition: all 0.3s ease;
            
            &:hover {
              box-shadow: 0 2px 6px rgba(0, 0, 0, 0.15);
            }
            
            &.is-focus {
              box-shadow: 0 0 0 2px rgba(102, 126, 234, 0.2);
            }
          }
        }
        
        .password-input-group {
          display: flex;
          gap: 12px;
          align-items: center;
        }
        
        .password-input {
          flex: 1;
        }
        
        .generate-btn {
          flex-shrink: 0;
          white-space: nowrap;
        }
        
        .password-tip {
          display: flex;
          align-items: center;
          gap: 6px;
          margin-top: 8px;
          padding: 8px 12px;
          background: #f0f9ff;
          border: 1px solid #e0f2fe;
          border-radius: 6px;
          font-size: 12px;
          color: #0369a1;
          
          .el-icon {
            font-size: 14px;
            color: #0284c7;
          }
        }
      }
    }
  }
  
  .form-actions {
    display: flex;
    justify-content: flex-end;
    gap: 16px;
    padding: 20px 0;
    
    .el-button {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 12px 24px;
      border-radius: 8px;
      font-weight: 500;
      transition: all 0.3s ease;
      
      &:hover {
        transform: translateY(-1px);
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
      }
      
      &.el-button--primary {
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        border: none;
        
        &:hover {
          background: linear-gradient(135deg, #5a6fd8 0%, #6a4190 100%);
        }
      }
      
      &.el-button--warning {
        background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%);
        border: none;
        color: white;
        
        &:hover {
          background: linear-gradient(135deg, #d97706 0%, #b45309 100%);
        }
      }
    }
  }
}

.role-option {
  display: flex;
  align-items: center;
  gap: 8px;
  
  .role-content {
    display: flex;
    flex-direction: column;
    
    .role-name {
      font-size: 14px;
      font-weight: 500;
      color: #2c3e50;
    }
    
    .role-desc {
      font-size: 12px;
      color: #6c757d;
    }
  }
}

.org-option {
  display: flex;
  align-items: center;
  gap: 8px;
  
  .el-icon {
    color: #667eea;
    font-size: 14px;
  }
}

.position-option {
  display: flex;
  align-items: center;
  gap: 8px;
  
  .el-icon {
    color: #667eea;
    font-size: 14px;
  }
  
  span {
    font-size: 14px;
    font-weight: 500;
    color: #2c3e50;
  }
}

.status-option {
  display: flex;
  align-items: center;
  gap: 8px;
  
  .status-content {
    display: flex;
    flex-direction: column;
    
    .status-name {
      font-size: 14px;
      font-weight: 500;
    }
    
    .status-desc {
      font-size: 12px;
      color: #6c757d;
    }
  }
  
  &.active {
    .status-name {
      color: #059669;
    }
    
    .el-icon {
      color: #10b981;
    }
  }
  
  &.inactive {
    .status-name {
      color: #dc2626;
    }
    
    .el-icon {
      color: #ef4444;
    }
  }
}
</style>