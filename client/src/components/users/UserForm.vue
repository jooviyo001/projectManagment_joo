<template>
  <!-- 创建用户对话框 -->
  <el-dialog
    v-model="showCreateDialog"
    width="1400px"
    @close="handleCreateClose"
    class="user-form-dialog"
    :close-on-click-modal="false"
    :close-on-press-escape="false"
    destroy-on-close
  >
    <template #header>
      <div class="dialog-header">
        <div class="header-icon">
          <el-icon><UserFilled /></el-icon>
        </div>
        <div class="header-content">
          <h2 class="header-title">创建用户</h2>
          <p class="header-subtitle">添加新的系统用户</p>
        </div>
      </div>
    </template>

    <CreateUserForm
      ref="createFormRef"
      v-model="userForm"
      :organizations="organizations"
      :loading="loading"
      @submit="handleCreate"
      @cancel="handleCreateClose"
    />
  </el-dialog>

  <!-- 编辑用户对话框 -->
  <el-dialog
    v-model="showEditDialog"
    width="1400px"
    @close="handleEditClose"
    class="user-form-dialog"
    :close-on-click-modal="false"
    :close-on-press-escape="false"
    destroy-on-close
  >
    <template #header>
      <div class="dialog-header">
        <div class="header-icon">
          <el-icon><Edit /></el-icon>
        </div>
        <div class="header-content">
          <h2 class="header-title">编辑用户</h2>
          <p class="header-subtitle">修改用户信息</p>
        </div>
      </div>
    </template>

    <EditUserForm
      ref="editFormRef"
      v-model="editForm"
      :organizations="organizations"
      :loading="loading"
      @submit="handleUpdate"
      @cancel="handleEditClose"
      @reset-password="handleResetPassword"
    />
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, reactive, watch } from 'vue'
import { UserFilled, Edit } from '@element-plus/icons-vue'
import type { User as UserType, UserForm } from '@/types'
import type { Organization } from '@/types/organization'
import CreateUserForm from './CreateUserForm.vue'
import EditUserForm from './EditUserForm.vue'

// 简化的组织类型，用于筛选功能
interface SimpleOrganization {
  id: string | number;
  name: string;
}

// 定义Props
interface Props {
  showCreate: boolean
  showEdit: boolean
  editUser: UserType | null
  organizations: SimpleOrganization[]
  loading: boolean
}

// 定义事件类型
interface Emits {
  'update:showCreate': [value: boolean]
  'update:showEdit': [value: boolean]
  create: [form: UserForm]
  update: [id: string, form: Partial<UserForm>]
  'reset-password': [userId: string]
  close: []
}

const props = defineProps<Props>()
const emit = defineEmits<Emits>()

const createFormRef = ref()
const editFormRef = ref()

const showCreateDialog = ref(false)
const showEditDialog = ref(false)

// 创建用户表单数据
const userForm = reactive<UserForm>({
  username: '',
  email: '',
  name: '',
  role: 'member',
  department: '',
  phone: '',
  position: '',
  password: ''
})

// 编辑用户表单数据
const editForm = reactive<UserForm>({
  username: '',
  email: '',
  name: '',
  role: 'member',
  department: '',
  phone: '',
  position: '',
  password: '',
  status: 'active'
})

// 监听props变化
watch(() => props.showCreate, (val) => {
  showCreateDialog.value = val
})

watch(() => props.showEdit, (val) => {
  showEditDialog.value = val
})

watch(() => props.editUser, (user) => {
  if (user) {
    Object.assign(editForm, {
      username: user.username,
      email: user.email || '',
      name: user.name,
      role: user.role || 'member',
      department: user.department_id || '',
      phone: user.phone || '',
      position: user.position || '',
      password: '',
      status: user.is_active ? 'active' : 'inactive'
    })
  }
}, { immediate: true })

// 重置表单
const resetCreateForm = () => {
  Object.assign(userForm, {
    username: '',
    email: '',
    name: '',
    role: 'member',
    department: '',
    phone: '',
    position: '',
    password: ''
  })
}

const resetEditForm = () => {
  Object.assign(editForm, {
    username: '',
    email: '',
    name: '',
    role: 'member',
    department: '',
    phone: '',
    position: '',
    password: '',
    status: 'active'
  })
}

// 事件处理
const handleCreateClose = () => {
  showCreateDialog.value = false
  emit('update:showCreate', false)
  emit('close')
  resetCreateForm()
}

const handleEditClose = () => {
  showEditDialog.value = false
  emit('update:showEdit', false)
  emit('close')
  resetEditForm()
}

const handleCreate = (formData: UserForm) => {
  emit('create', formData)
}

const handleUpdate = (formData: Partial<UserForm>) => {
  if (props.editUser) {
    emit('update', props.editUser.id, formData)
  }
}

const handleResetPassword = () => {
  if (props.editUser) {
    emit('reset-password', props.editUser.id)
  }
}
</script>

<style scoped lang="less">
.user-form-dialog {
  :deep(.el-dialog) {
    border-radius: 12px;
    box-shadow: 0 10px 40px rgba(0, 0, 0, 0.1);
    overflow: hidden;
    
    .el-dialog__header {
      padding: 0;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      border-bottom: none;
      
      .dialog-header {
        padding: 24px 32px;
        display: flex;
        align-items: center;
        gap: 16px;
        
        .header-icon {
          width: 48px;
          height: 48px;
          background: rgba(255, 255, 255, 0.2);
          border-radius: 12px;
          display: flex;
          align-items: center;
          justify-content: center;
          
          .el-icon {
            font-size: 24px;
            color: white;
          }
        }
        
        .header-content {
          .header-title {
            font-size: 20px;
            font-weight: 600;
            color: white;
            margin: 0 0 4px 0;
          }
          
          .header-subtitle {
            font-size: 14px;
            color: rgba(255, 255, 255, 0.8);
            margin: 0;
          }
        }
      }
    }
    
    .el-dialog__body {
      padding: 0;
      background: #f8f9fa;
    }
  }
}
</style>