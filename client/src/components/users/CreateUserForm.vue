<template>
  <div class="create-user-form">
    <!-- 基本信息 -->
    <div class="form-section">
      <div class="section-header">
        <div class="section-icon">
          <el-icon><User /></el-icon>
        </div>
        <div class="section-title">
          <h3>基本信息</h3>
          <p>填写用户的基本个人信息</p>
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
          <p>设置用户的角色和所属组织</p>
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
              <el-option label="超级管理员" value="super_admin">
                <div class="role-option">
                  <el-icon><Setting /></el-icon>
                  <div class="role-content">
                    <span class="role-name">超级管理员</span>
                    <span class="role-desc">拥有系统最高权限</span>
                  </div>
                </div>
              </el-option>
              <el-option label="系统管理员" value="admin">
                <div class="role-option">
                  <el-icon><Star /></el-icon>
                  <div class="role-content">
                    <span class="role-name">系统管理员</span>
                    <span class="role-desc">具备系统管理权限</span>
                  </div>
                </div>
              </el-option>
              <el-option label="管理者" value="manager">
                <div class="role-option">
                  <el-icon><UserFilled /></el-icon>
                  <div class="role-content">
                    <span class="role-name">管理者</span>
                    <span class="role-desc">拥有团队管理权限</span>
                  </div>
                </div>
              </el-option>
              <el-option label="普通成员" value="member">
                <div class="role-option">
                  <el-icon><User /></el-icon>
                  <div class="role-content">
                    <span class="role-name">普通成员</span>
                    <span class="role-desc">具备基础功能权限</span>
                  </div>
                </div>
              </el-option>
              <el-option label="普通用户" value="user">
                <div class="role-option">
                  <el-icon><User /></el-icon>
                  <div class="role-content">
                    <span class="role-name">普通用户</span>
                    <span class="role-desc">仅限个人账户操作</span>
                  </div>
                </div>
              </el-option>
              <el-option label="访客" value="guest">
                <div class="role-option">
                  <el-icon><View /></el-icon>
                  <div class="role-content">
                    <span class="role-name">访客</span>
                    <span class="role-desc">只读权限</span>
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
    
    <!-- 账户设置 -->
    <div class="form-section">
      <div class="section-header">
        <div class="section-icon">
          <el-icon><Setting /></el-icon>
        </div>
        <div class="section-title">
          <h3>账户设置</h3>
          <p>设置用户的登录密码</p>
        </div>
      </div>
      
      <el-form
        ref="passwordFormRef"
        :model="formData"
        :rules="passwordRules"
        label-position="top"
        class="form-content"
        hide-required-asterisk
      >
        <el-form-item prop="password" class="form-item full-width">
          <template #label>
            <div class="form-label">
              <el-icon><Lock /></el-icon>
              <span>初始密码</span>
              <span class="required">*</span>
            </div>
          </template>
          <el-input
            v-model="formData.password"
            type="password"
            placeholder="请输入初始密码"
            show-password
            size="large"
          />
          <div class="password-tip">
            <el-icon><InfoFilled /></el-icon>
            <span>密码长度至少6位，建议包含数字、字母和特殊字符</span>
          </div>
        </el-form-item>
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
        <el-icon v-if="!loading"><Plus /></el-icon>
        创建用户
      </el-button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, watch, onMounted, nextTick } from 'vue'
import {
  User,
  UserFilled,
  View,
  Avatar,
  Message,
  Phone,
  Briefcase,
  OfficeBuilding,
  Lock,
  Star,
  Setting,
  InfoFilled,
  Close,
  Plus
} from '@element-plus/icons-vue'
import type { FormInstance } from 'element-plus'
import type { UserForm } from '@/types'
// import type { Organization } from '@/types/organization'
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
  submit: [formData: UserForm]
  cancel: []
}

const props = defineProps<Props>()
const emit = defineEmits<Emits>()

const basicFormRef = ref<FormInstance>()
const roleFormRef = ref<FormInstance>()
const passwordFormRef = ref<FormInstance>()

// 表单数据
const formData = reactive<UserForm>({ ...props.modelValue })

// 处理职位变化
const handlePositionChange = (value: string) => {
  // 职位变化处理，仅使用API职位数据
  console.log('[CreateUserForm] 职位选择:', value)
}

// 监听modelValue变化
watch(() => props.modelValue, (newVal) => {
  Object.assign(formData, newVal)
}, { deep: true })

// 监听formData变化，同步到父组件
watch(formData, (newVal) => {
  emit('update:modelValue', { ...newVal })
}, { deep: true })

// 表单验证规则
const basicRules = {
  username: [
    { required: true, message: '请输入用户名', trigger: 'blur' },
    { min: 3, max: 20, message: '用户名长度在 3 到 20 个字符', trigger: 'blur' }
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

const passwordRules = {
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 6, message: '密码长度至少6位', trigger: 'blur' }
  ]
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
      passwordFormRef.value?.validate()
    ])
    
    emit('submit', { ...formData })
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
.create-user-form {
  padding: 0;
  background: transparent;
  
  .form-section {
    background: white;
    border-radius: 16px;
    margin-bottom: 24px;
    overflow: hidden;
    box-shadow: 0 4px 20px rgba(0, 0, 0, 0.08);
    border: 1px solid rgba(0, 0, 0, 0.05);
    transition: all 0.3s ease;
    
    &:hover {
      box-shadow: 0 8px 30px rgba(0, 0, 0, 0.12);
      transform: translateY(-2px);
    }
    
    &:last-child {
      margin-bottom: 32px;
    }
    
    .section-header {
      padding: 24px 32px;
      background: linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%);
      border-bottom: 1px solid rgba(0, 0, 0, 0.06);
      display: flex;
      align-items: center;
      gap: 20px;
      position: relative;
      
      &::after {
        content: '';
        position: absolute;
        bottom: 0;
        left: 32px;
        right: 32px;
        height: 2px;
        background: linear-gradient(90deg, #667eea, #764ba2);
        border-radius: 1px;
      }
      
      .section-icon {
        width: 48px;
        height: 48px;
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        border-radius: 12px;
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow: 0 4px 12px rgba(102, 126, 234, 0.3);
        transition: all 0.3s ease;
        
        &:hover {
          transform: scale(1.05) rotate(3deg);
          box-shadow: 0 6px 20px rgba(102, 126, 234, 0.4);
        }
        
        .el-icon {
          font-size: 22px;
          color: white;
        }
      }
      
      .section-title {
        flex: 1;
        
        h3 {
          font-size: 18px;
          font-weight: 700;
          color: #1e293b;
          margin: 0 0 6px 0;
          letter-spacing: 0.3px;
        }
        
        p {
          font-size: 14px;
          color: #64748b;
          margin: 0;
          line-height: 1.5;
        }
      }
    }
    
    .form-content {
      padding: 32px;
      
      .form-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 24px;
        margin-bottom: 24px;
        
        &:last-child {
          margin-bottom: 0;
        }
        
        @media (max-width: 768px) {
          grid-template-columns: 1fr;
          gap: 20px;
        }
      }
      
      .form-item {
        &.full-width {
          grid-column: 1 / -1;
        }
        
        .form-label {
          display: flex;
          align-items: center;
          gap: 10px;
          margin-bottom: 12px;
          font-size: 15px;
          font-weight: 600;
          color: #374151;
          
          .el-icon {
            font-size: 18px;
            color: #667eea;
          }
          
          .required {
            color: #ef4444;
            font-weight: 700;
          }
        }
        
        :deep(.el-input) {
          .el-input__wrapper {
            border-radius: 12px;
            border: 2px solid #e2e8f0;
            box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
            transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
            background: #ffffff;
            
            &:hover {
              border-color: #cbd5e1;
              box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
              transform: translateY(-1px);
            }
            
            &.is-focus {
              border-color: #667eea;
              box-shadow: 0 0 0 4px rgba(102, 126, 234, 0.15), 0 4px 12px rgba(102, 126, 234, 0.2);
              transform: translateY(-1px);
            }
            
            .el-input__inner {
              font-size: 15px;
              font-weight: 500;
              color: #1e293b;
              
              &::placeholder {
                color: #94a3b8;
                font-weight: 400;
              }
            }
          }
        }
        
        :deep(.el-select) {
          .el-select__wrapper {
            border-radius: 12px;
            border: 2px solid #e2e8f0;
            box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
            transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
            background: #ffffff;
            
            &:hover {
              border-color: #cbd5e1;
              box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
              transform: translateY(-1px);
            }
            
            &.is-focus {
              border-color: #667eea;
              box-shadow: 0 0 0 4px rgba(102, 126, 234, 0.15), 0 4px 12px rgba(102, 126, 234, 0.2);
              transform: translateY(-1px);
            }
            
            .el-select__selected-item {
              font-size: 15px;
              font-weight: 500;
              color: #1e293b;
            }
            
            .el-select__placeholder {
              color: #94a3b8;
              font-weight: 400;
            }
          }
        }
        
        :deep(.el-cascader) {
          .el-cascader__tags {
            border-radius: 12px;
            border: 2px solid #e2e8f0;
            box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
            transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
            background: #ffffff;
            
            &:hover {
              border-color: #cbd5e1;
              box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
              transform: translateY(-1px);
            }
            
            &.is-focus {
              border-color: #667eea;
              box-shadow: 0 0 0 4px rgba(102, 126, 234, 0.15), 0 4px 12px rgba(102, 126, 234, 0.2);
              transform: translateY(-1px);
            }
          }
        }
      }
      
      .password-tip {
        display: flex;
        align-items: center;
        gap: 8px;
        margin-top: 12px;
        padding: 12px 16px;
        background: linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%);
        border: 1px solid #bae6fd;
        border-radius: 10px;
        font-size: 13px;
        color: #0369a1;
        
        .el-icon {
          font-size: 16px;
          color: #0284c7;
        }
      }
    }
  }
  
  .form-actions {
    display: flex;
    justify-content: center;
    gap: 20px;
    padding: 32px 0 0;
    margin-top: 8px;
    border-top: 1px solid #e2e8f0;
    
    .el-button {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 16px 32px;
      border-radius: 12px;
      font-weight: 600;
      font-size: 15px;
      transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
      position: relative;
      overflow: hidden;
      min-width: 140px;
      
      &::before {
        content: '';
        position: absolute;
        top: 0;
        left: -100%;
        width: 100%;
        height: 100%;
        background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.3), transparent);
        transition: left 0.6s;
      }
      
      &:hover {
        transform: translateY(-3px);
        box-shadow: 0 8px 25px rgba(0, 0, 0, 0.15);
        
        &::before {
          left: 100%;
        }
      }
      
      &:active {
        transform: translateY(-1px);
      }
      
      &.el-button--primary {
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        border: none;
        color: white;
        box-shadow: 0 4px 15px rgba(102, 126, 234, 0.3);
        
        &:hover {
          background: linear-gradient(135deg, #5a6fd8 0%, #6a4190 100%);
          box-shadow: 0 8px 25px rgba(102, 126, 234, 0.4);
        }
      }
      
      &:not(.el-button--primary) {
        background: #ffffff;
        border: 2px solid #e2e8f0;
        color: #64748b;
        
        &:hover {
          border-color: #667eea;
          color: #667eea;
          background: rgba(102, 126, 234, 0.05);
        }
      }
      
      .el-icon {
        font-size: 18px;
        transition: transform 0.3s ease;
      }
      
      &:hover .el-icon {
        transform: scale(1.1);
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
</style>